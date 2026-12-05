/**
 * PhotoZone Cloud — preview generator (entirely in the browser; PHP never touches image bytes).
 *
 *  • Normal images  → decode, honour EXIF orientation.
 *  • RAW (CR2 CR3 NEF ARW DNG ORF RW2 RAF …) → locate the camera's embedded full-size JPEG inside the file
 *    (proper JPEG marker walk, largest candidate first), decode that, rotate using the RAW's orientation.
 *  • Video → poster frame.
 *  • Everything is encoded as WebP (JPEG only if the browser cannot encode WebP) with a size search:
 *      try ≤20 KB at good quality → else ≤30 KB → else ≤40 KB → else shrink the picture and repeat.
 *    It never exceeds 40 KB, and only goes as low as 20 KB when quality stays good.
 */
(function (root) {
'use strict';
const cfg = () => (root.PZC_CONFIG && root.PZC_CONFIG.preview) || { min: 20480, ideal: 30720, max: 40960, width: 480 };
const MAX_RAW_BYTES = 512 * 1024 * 1024;
let webpOk = null;

function webpSupported() {
  if (webpOk === null) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      webpOk = c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch (_) { webpOk = false; }
  }
  return webpOk;
}

/* ---------- JPEG walking ---------- */
/** End offset (exclusive) of the JPEG starting at s, or -1 if it is not a complete, well-formed JPEG. */
function jpegEnd(u, s) {
  const n = u.length;
  let i = s + 2;
  while (i + 3 < n) {
    if (u[i] !== 0xff) return -1;
    const m = u[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd9) return i + 2;
    if (m === 0x00 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    const len = (u[i + 2] << 8) | u[i + 3];
    if (len < 2) return -1;
    if (m === 0xda) {                                   // start of scan: skip entropy-coded data
      i += 2 + len;
      while (i + 1 < n) {
        if (u[i] === 0xff) {
          const b = u[i + 1];
          if (b === 0x00 || (b >= 0xd0 && b <= 0xd7)) { i += 2; continue; }
          if (b === 0xff) { i++; continue; }
          break;
        }
        i++;
      }
      continue;
    }
    i += 2 + len;
  }
  return -1;
}

function extractJpegCandidates(u) {
  const out = [];
  const n = u.length;
  let i = 0;
  while (i < n - 3) {
    i = u.indexOf(0xff, i);
    if (i < 0 || i > n - 4) break;
    if (u[i + 1] === 0xd8 && u[i + 2] === 0xff) {
      const e = jpegEnd(u, i);
      if (e > 0 && e - i > 20000) { out.push([i, e]); i = e; continue; }   // skip nested thumbnails
    }
    i++;
  }
  out.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  return out.slice(0, 4);
}

/* ---------- sources ---------- */
async function bitmapFrom(blobOrFile, orient) {
  try { return await createImageBitmap(blobOrFile, { imageOrientation: orient }); }
  catch (e) { return createImageBitmap(blobOrFile); }
}

async function loadRaw(file, rawOrientation) {
  if (file.size > MAX_RAW_BYTES) return null;
  const u = new Uint8Array(await file.arrayBuffer());
  for (const [s, e] of extractJpegCandidates(u)) {
    try {
      const bytes = u.subarray(s, e);
      const bmp = await bitmapFrom(new Blob([bytes], { type: 'image/jpeg' }), 'none');
      const head = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + Math.min(bytes.byteLength, 262144));
      const exif = root.PZCExif ? root.PZCExif.fromBuffer(head) : {};
      return { src: bmp, w: bmp.width, h: bmp.height, o: exif.orientation || rawOrientation || 1, exif, close: () => bmp.close() };
    } catch (_) { /* try next candidate (e.g. lossless-JPEG raw data) */ }
  }
  return null;
}

function loadVideoFrame(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata'; video.muted = true; video.playsInline = true;
    // Many .mov files play when the browser is told they are MP4. A server file arrives as {url} instead of a File.
    const url = file.url || URL.createObjectURL(/\.(mov|m4v|qt)$/i.test(file.name) ? file.slice(0, file.size, 'video/mp4') : file);
    if (file.url) video.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (v) => { if (settled) return; settled = true; clearTimeout(timer); if (!file.url) URL.revokeObjectURL(url); video.removeAttribute('src'); video.load(); resolve(v); };
    const timer = setTimeout(() => finish(null), 20000);
    video.addEventListener('loadedmetadata', () => { video.currentTime = isFinite(video.duration) ? Math.min(1, video.duration / 2) : 0.1; });
    video.addEventListener('seeked', () => {
      try {
        const vw = video.videoWidth, vh = video.videoHeight;
        if (!vw || !vh) return finish(null);
        const s = Math.min(1, 960 / Math.max(vw, vh));
        const c = document.createElement('canvas');
        c.width = Math.round(vw * s); c.height = Math.round(vh * s);
        c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
        finish({ src: c, w: c.width, h: c.height, o: 1, exif: null, close() {}, srcW: vw, srcH: vh });
      } catch (_) { finish(null); }
    });
    video.addEventListener('error', () => finish(null));
    video.src = url;
  });
}

async function loadSource(file, category, rawOrientation) {
  if (category === 'video') return loadVideoFrame(file);
  if (category === 'raw') return loadRaw(file, rawOrientation);
  const bmp = await bitmapFrom(file, 'from-image');
  return { src: bmp, w: bmp.width, h: bmp.height, o: 1, exif: null, close: () => bmp.close() };
}

/* ---------- drawing + encoding ---------- */
function drawOriented(src, sw, sh, o, maxEdge) {
  const swap = o >= 5;
  const ow = swap ? sh : sw, oh = swap ? sw : sh;
  const k = Math.min(1, maxEdge / Math.max(ow, oh));
  const cw = Math.max(1, Math.round(ow * k)), ch = Math.max(1, Math.round(oh * k));
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  if (!webpSupported()) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch); }
  switch (o) {
    case 2: ctx.transform(-1, 0, 0, 1, cw, 0); break;
    case 3: ctx.transform(-1, 0, 0, -1, cw, ch); break;
    case 4: ctx.transform(1, 0, 0, -1, 0, ch); break;
    case 5: ctx.transform(0, 1, 1, 0, 0, 0); break;
    case 6: ctx.transform(0, 1, -1, 0, cw, 0); break;
    case 7: ctx.transform(0, -1, -1, 0, cw, ch); break;
    case 8: ctx.transform(0, -1, 1, 0, 0, ch); break;
    default: break;
  }
  ctx.drawImage(src, 0, 0, swap ? ch : cw, swap ? cw : ch);
  return c;
}

const toBlob = (canvas, type, q) => new Promise((r) => canvas.toBlob((b) => r(b), type, q));

/** Highest quality in [qMin,qMax] whose size is <= cap; null if even qMin is too big. */
async function encodeUnder(canvas, type, cap, qMin, qMax) {
  const lo = await toBlob(canvas, type, qMin);
  if (!lo || lo.type !== type || lo.size > cap) return null;
  const top = await toBlob(canvas, type, qMax);
  if (top && top.type === type && top.size <= cap) return top;
  let best = lo, a = qMin, b = qMax;
  for (let i = 0; i < 5; i++) {
    const m = (a + b) / 2;
    const bl = await toBlob(canvas, type, m);
    if (bl && bl.size <= cap) { best = bl; a = m; } else b = m;
  }
  return best;
}

async function encodeSmart(info) {
  const c = cfg();
  const type = webpSupported() ? 'image/webp' : 'image/jpeg';
  const tiers = [{ cap: c.min, q: 0.55 }, { cap: c.ideal, q: 0.5 }, { cap: c.max, q: 0.4 }];
  const widths = [c.width, 440, 400, 360, 320, 280, 240, 200, 160, 120];
  for (const w of widths) {
    const canvas = drawOriented(info.src, info.w, info.h, info.o, w);
    for (const t of tiers) {
      const blob = await encodeUnder(canvas, type, t.cap, t.q, 0.82);
      if (blob) return { blob, width: canvas.width, height: canvas.height, mime: type };
    }
  }
  return null;     // could not fit under the hard 40 KB ceiling: upload the file without a preview
}

/**
 * @returns {Promise<null|{blob,mime,width,height,srcWidth,srcHeight,embeddedExif}>}
 * null just means "no preview"; the original always uploads regardless.
 */
/** Code / text files get a real thumbnail: the first lines of the file, drawn like an editor. */
async function textInfo(file) {
  const text = await file.slice(0, 6000).text();
  if (text.indexOf('\u0000') !== -1) return null;
  const dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  const W = 480, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = dark ? '#16181d' : '#fbfbfd'; x.fillRect(0, 0, W, H);
  x.fillStyle = dark ? '#1f232a' : '#eef0f5'; x.fillRect(0, 0, W, 30);
  x.fillStyle = dark ? '#8b93a3' : '#6b7280'; x.font = '600 13px system-ui,sans-serif'; x.fillText(file.name.slice(0, 48), 14, 20);
  x.font = '13px ui-monospace,Menlo,Consolas,monospace';
  const lines = text.split(/\r?\n/).slice(0, 17);
  lines.forEach((ln, i) => {
    const y = 56 + i * 17.5, t = ln.replace(/\t/g, '  ').slice(0, 56);
    x.fillStyle = dark ? '#5b6270' : '#a3a9b8'; x.fillText(String(i + 1).padStart(2, ' '), 10, y);
    x.fillStyle = /^\s*(\/\/|#|\/\*|\*|<!--)/.test(t) ? '#6a9955' : /["'`]/.test(t) ? (dark ? '#ce9178' : '#a31515') : /\b(function|const|let|var|return|import|class|def|if|else|for|while)\b|^\s*[<.#@]/.test(t) ? (dark ? '#569cd6' : '#0b5cad') : (dark ? '#d4d7de' : '#2b2f38');
    x.fillText(t, 38, y);
  });
  return { src: c, w: W, h: H, o: 1, exif: null, close() {} };
}

/** PDF: the first page. The reader is loaded only when a PDF actually needs a thumbnail. */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
let pdfReady = null;
function pdfReader() {
  return pdfReady || (pdfReady = (async () => {
    if (!root.pdfjsLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('PDF reader blocked')); document.head.append(s); });
    if (!root.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      const code = await (await fetch(PDFJS + 'pdf.worker.min.js')).text();
      root.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    }
    return root.pdfjsLib;
  })().catch((e) => { pdfReady = null; throw e; }));
}
async function pdfInfo(file) {
  if (file.size > 60 * 1048576) return null;
  const lib = await pdfReader();
  const task = lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const page = await (await task.promise).getPage(1);
    const base = page.getViewport({ scale: 1 });
    const view = page.getViewport({ scale: Math.min(3, 960 / Math.max(base.width, base.height)) });
    const c = document.createElement('canvas'); c.width = Math.round(view.width); c.height = Math.round(view.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: view }).promise;
    return { src: c, w: c.width, h: c.height, o: 1, exif: null, close() {} };
  } finally { task.destroy(); }
}

async function generate(file, category, rawOrientation) {
  let info = null;
  try {
    if (category === 'document' && /\.pdf$/i.test(file.name)) {
      info = await pdfInfo(file);
      const enc = info && await encodeSmart(info);
      return enc ? { blob: enc.blob, mime: enc.mime, width: enc.width, height: enc.height, srcWidth: null, srcHeight: null, embeddedExif: null } : null;
    }
    if (category === 'document' && !/\.(txt|md|csv|tsv|log|rtf|tex|srt|vtt)$/i.test(file.name)) return null;      // office files are not text
    if (category === 'code' || category === 'document') {
      info = await textInfo(file);
      if (!info) return null;
      const enc = await encodeSmart(info);
      return enc ? { blob: enc.blob, mime: enc.mime, width: enc.width, height: enc.height, srcWidth: null, srcHeight: null, embeddedExif: null } : null;
    }
    info = await loadSource(file, category, rawOrientation);
    if (!info) return null;
    const enc = await encodeSmart(info);
    if (!enc) return null;
    const swap = info.o >= 5;
    return {
      blob: enc.blob, mime: enc.mime, width: enc.width, height: enc.height,
      srcWidth: info.srcW || (swap ? info.h : info.w), srcHeight: info.srcH || (swap ? info.w : info.h),
      embeddedExif: info.exif || null,
    };
  } catch (e) {
    console.warn('Preview generation failed for', file.name, e);
    return null;
  } finally {
    if (info && info.close) { try { info.close(); } catch (_) {} }
  }
}

/** 64-bit "difference hash" of a picture (16 hex chars). Look-alike photos produce hashes that differ by only a few bits. */
async function dhash(blob) {
  try {
    const bmp = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = 9; c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, 9, 8); if (bmp.close) bmp.close();
    const d = x.getImageData(0, 0, 9, 8).data, g = (px, py) => { const i = (py * 9 + px) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; };
    let hex = '';
    for (let row = 0; row < 8; row++) { let byte = 0; for (let col = 0; col < 8; col++) byte = (byte << 1) | (g(col, row) > g(col + 1, row) ? 1 : 0); hex += byte.toString(16).padStart(2, '0'); }
    return hex;
  } catch (_) { return null; }
}

const api = { dhash, generate, jpegEnd, extractJpegCandidates, supportsWebP: webpSupported };
root.PZCPreview = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
