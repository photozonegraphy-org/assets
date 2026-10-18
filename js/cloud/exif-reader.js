/**
 * PhotoZone Cloud — EXIF reader (runs in the browser; the server re-validates everything it receives).
 * Handles: JPEG (APP1), TIFF-based RAW (CR2 NEF NRW ARW SR2 DNG PEF ORF RW2 3FR …), WebP, PNG,
 * and ISO-BMFF containers (CR3, HEIC, AVIF) by locating their embedded TIFF blocks. Also reads MP4/MOV creation time.
 */
(function (root) {
'use strict';
const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
const SKIP = new Set([0x927c, 0x9286, 0x02bc, 0x8649, 0x83bb, 0x8773]);   // MakerNote, UserComment, XMP, Photoshop, IPTC, ICC

function readValue(dv, type, count, p, le) {
  const n = type === 2 ? Math.min(count, 160) : Math.min(count, 8);
  if (type === 2) {
    let s = '';
    for (let i = 0; i < n; i++) { const c = dv.getUint8(p + i); if (c === 0) break; s += String.fromCharCode(c); }
    return s.trim();
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    switch (type) {
      case 1: case 7: out.push(dv.getUint8(p + i)); break;
      case 3: out.push(dv.getUint16(p + i * 2, le)); break;
      case 4: out.push(dv.getUint32(p + i * 4, le)); break;
      case 9: out.push(dv.getInt32(p + i * 4, le)); break;
      case 5: { const d = dv.getUint32(p + i * 8 + 4, le); out.push(d ? dv.getUint32(p + i * 8, le) / d : 0); break; }
      case 10: { const d = dv.getInt32(p + i * 8 + 4, le); out.push(d ? dv.getInt32(p + i * 8, le) / d : 0); break; }
    }
  }
  return out.length === 1 ? out[0] : out;
}

function readIfd(dv, base, off, le, dict, depth, out, isGps) {
  let p = base + off;
  if (p < base || p + 2 > dv.byteLength) return;
  const n = dv.getUint16(p, le);
  if (n > 400) return;
  p += 2;
  for (let i = 0; i < n; i++, p += 12) {
    if (p + 12 > dv.byteLength) break;
    const tag = dv.getUint16(p, le), type = dv.getUint16(p + 2, le), count = dv.getUint32(p + 4, le);
    const sz = SIZE[type];
    if (!sz || count > 1e7) continue;
    if (!isGps && depth < 2 && (tag === 0x8769 || tag === 0x8825) && type === 4) {
      const sub = dv.getUint32(p + 8, le);
      if (tag === 0x8769) readIfd(dv, base, sub, le, dict, depth + 1, out, false);
      else readIfd(dv, base, sub, le, out.gps, depth + 1, out, true);
      continue;
    }
    if (SKIP.has(tag) || tag === 0xa005) continue;
    const total = sz * count;
    const vp = total <= 4 ? p + 8 : base + dv.getUint32(p + 8, le);
    if (vp < 0 || vp + Math.min(total, 160) > dv.byteLength) continue;
    try { dict[tag] = readValue(dv, type, count, vp, le); } catch (_) { /* truncated */ }
  }
}

function parseTiff(dv, base) {
  if (base < 0 || base + 8 > dv.byteLength) return null;
  const a = dv.getUint8(base), b = dv.getUint8(base + 1);
  const le = a === 0x49 && b === 0x49 ? true : a === 0x4d && b === 0x4d ? false : null;
  if (le === null) return null;
  const out = { t: {}, gps: {} };
  readIfd(dv, base, dv.getUint32(base + 4, le), le, out.t, 0, out, false);
  return Object.keys(out.t).length || Object.keys(out.gps).length ? out : null;
}

function fromJpeg(dv) {
  let o = 2;
  while (o + 4 <= dv.byteLength) {
    if (dv.getUint8(o) !== 0xff) break;
    const m = dv.getUint8(o + 1);
    if (m === 0xda || m === 0xd9) break;
    const len = dv.getUint16(o + 2);
    if (m === 0xe1 && o + 10 <= dv.byteLength && dv.getUint32(o + 4) === 0x45786966 && dv.getUint16(o + 8) === 0) {
      return parseTiff(dv, o + 10);
    }
    o += 2 + len;
  }
  return null;
}

function fromWebp(dv) {
  let o = 12;
  while (o + 8 <= dv.byteLength) {
    const id = dv.getUint32(o), size = dv.getUint32(o + 4, true);
    if (id === 0x45584946) {                          // 'EXIF'
      let s = o + 8;
      if (dv.getUint32(s) === 0x45786966) s += 6;
      return parseTiff(dv, s);
    }
    o += 8 + size + (size & 1);
  }
  return null;
}

function fromPng(dv) {
  let o = 8;
  while (o + 8 <= dv.byteLength) {
    const len = dv.getUint32(o), id = dv.getUint32(o + 4);
    if (id === 0x65584966) return parseTiff(dv, o + 8);   // 'eXIf'
    o += 12 + len;
  }
  return null;
}

function merge(a, b) {
  if (!a) return b;
  if (!b) return a;
  for (const k of Object.keys(b.t)) if (!(k in a.t)) a.t[k] = b.t[k];
  for (const k of Object.keys(b.gps)) if (!(k in a.gps)) a.gps[k] = b.gps[k];
  return a;
}

/** CR3 / HEIC / AVIF / odd containers: find embedded TIFF headers and merge what each yields. */
function fromScan(dv) {
  const end = Math.min(dv.byteLength - 8, 2 * 1024 * 1024);
  let acc = null, tries = 0;
  for (let i = 0; i < end && tries < 8; i++) {
    const w = dv.getUint32(i);
    if (w === 0x49492a00 || w === 0x4d4d002a) {
      tries++;
      acc = merge(acc, parseTiff(dv, i));
    }
  }
  return acc;
}

function exifDate(s) {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(typeof s === 'string' ? s : '');
  if (!m || +m[1] < 1971 || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31 || +m[4] > 23) return null;
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]}`;
}
const num = (v) => (Array.isArray(v) ? v[0] : v);
const isNum = (v) => typeof v === 'number' && isFinite(v);
function dms(arr, ref, neg) {
  if (!Array.isArray(arr) || arr.length < 3 || !arr.every(isNum)) return null;
  const v = arr[0] + arr[1] / 60 + arr[2] / 3600;
  return Math.round((ref === neg ? -v : v) * 1e6) / 1e6;
}

function normalize(raw) {
  const res = {};
  if (!raw) return res;
  const t = raw.t, g = raw.gps;
  const str = (k) => (typeof t[k] === 'string' && t[k].trim() ? t[k].trim() : null);
  const put = (k, v) => { if (v !== null && v !== undefined && v !== '' && !(typeof v === 'number' && !isFinite(v))) res[k] = v; };
  put('make', str(0x010f)); put('model', str(0x0110)); put('lens', str(0xa434)); put('software', str(0x0131));
  const iso = num(t[0x8827]); if (isNum(iso) && iso > 0) put('iso', iso);
  const f = num(t[0x829d]); if (isNum(f) && f > 0) put('f_number', Math.round(f * 10) / 10);
  const et = num(t[0x829a]);
  if (isNum(et) && et > 0) put('exposure', et < 1 ? '1/' + Math.round(1 / et) : (Math.round(et * 10) / 10) + 's');
  const fl = num(t[0x920a]); if (isNum(fl) && fl > 0) put('focal_length', Math.round(fl * 10) / 10);
  const f35 = num(t[0xa405]); if (isNum(f35) && f35 > 0) put('focal_35', f35);
  const eb = num(t[0x9204]); if (isNum(eb)) put('exposure_bias', Math.round(eb * 100) / 100);
  const or = num(t[0x0112]); if (isNum(or) && or >= 1 && or <= 8) put('orientation', or);
  const fh = num(t[0x9209]); if (isNum(fh)) put('flash', fh & 1 ? 'Flash fired' : 'No flash');
  put('date_original', exifDate(t[0x9003]) || exifDate(t[0x9004]) || exifDate(t[0x0132]));
  const w = num(t[0xa002]), hh = num(t[0xa003]);
  if (isNum(w) && isNum(hh) && w > 0 && hh > 0) { put('width', w); put('height', hh); }
  const lat = dms(g[2], g[1], 'S'), lng = dms(g[4], g[3], 'W');
  if (lat !== null && lng !== null && !(lat === 0 && lng === 0) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    put('gps_lat', lat); put('gps_lng', lng);
    const alt = num(g[6]); if (isNum(alt)) put('gps_alt', Math.round((num(g[5]) === 1 ? -alt : alt) * 10) / 10);
  }
  ['software', 'flash', 'exposure_bias', 'focal_35', 'gps_lat', 'gps_lng', 'gps_alt'].forEach((k) => { delete res[k]; });   // privacy: never collected
  return res;
}

function fromBuffer(buf) {
  const dv = new DataView(buf);
  if (dv.byteLength < 12) return {};
  let raw = null;
  try {
    const w = dv.getUint32(0);
    if (dv.getUint16(0) === 0xffd8) raw = fromJpeg(dv);
    else if (w === 0x52494646 && dv.getUint32(8) === 0x57454250) raw = fromWebp(dv);
    else if (w === 0x89504e47) raw = fromPng(dv);
    else if (dv.getUint16(0) === 0x4949 || dv.getUint16(0) === 0x4d4d) raw = parseTiff(dv, 0);
    if (!raw) raw = fromScan(dv);
  } catch (_) { raw = null; }
  return normalize(raw);
}

function mp4Date(dv) {
  const u = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  for (let i = 4; i < u.length - 24; i++) {
    if (u[i] === 0x6d && u[i + 1] === 0x76 && u[i + 2] === 0x68 && u[i + 3] === 0x64) {            // 'mvhd'
      const ver = u[i + 4];
      const secs = ver === 1 ? Number(dv.getBigUint64(i + 8)) : dv.getUint32(i + 8);
      const ms = (secs - 2082844800) * 1000;
      return ms > 31536000000 && ms < Date.now() + 86400000 ? new Date(ms) : null;
    }
  }
  return null;
}

const pad = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** @returns {Promise<{exif:Object, takenAt:string}>} takenAt is always set: EXIF → video header → file date. */
async function read(file) {
  let exif = {}, takenAt = null;
  try {
    const buf = await file.slice(0, 4 * 1024 * 1024).arrayBuffer();
    exif = fromBuffer(buf);
    if (!exif.date_original && /\.(mp4|m4v|mov|3gp)$/i.test(file.name || '')) {
      const d = mp4Date(new DataView(buf));
      if (d) takenAt = local(d);
    }
  } catch (_) { /* unreadable metadata is never fatal */ }
  takenAt = exif.date_original || takenAt || local(new Date(file.lastModified || Date.now()));
  return { exif, takenAt };
}

/** Fill gaps in `a` from `b` (used to complete RAW metadata from the embedded JPEG). */
function mergeNormalized(a, b) {
  const out = Object.assign({}, b || {}, a || {});
  return out;
}

const api = { read, fromBuffer, mergeNormalized };
root.PZCExif = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
