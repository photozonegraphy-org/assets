/**
 * PhotoZone Cloud — downloads that cost the server nothing.
 *   downloadIndividually(items) : one browser download per file
 *   downloadZip(getItems, name) : streaming, store-only ZIP built in the browser straight from the signed R2 URLs
 * Files in a ZIP are photos/videos that are already compressed, so entries are STORED (no CPU, no memory blow-up).
 * With the File System Access API (Chrome/Edge) the archive streams to disk; elsewhere it is assembled in memory (≤1 GB).
 * Limits (no zip64): archive ≤ ~3.5 GB, each file < 4 GB.
 */
(function (root) {
'use strict';
const MEM_FALLBACK_MAX = 1024 * 1024 * 1024;
const enc = new TextEncoder();

/* ---------- CRC32 ---------- */
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crcUpdate(crc, buf) { let c = crc; for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return c; }

/* ---------- ZIP writer (sink = async function(Uint8Array)) ---------- */
class ZipWriter {
  constructor(write) { this.write = write; this.offset = 0; this.entries = []; }
  async _out(u8) { await this.write(u8); this.offset += u8.length; }
  static dos(d) {
    return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
  }
  /** Stream one file in. `chunks` is an async iterable of Uint8Array. */
  async addFile(name, chunks, when) {
    const nameBytes = enc.encode(name);
    const { time, date } = ZipWriter.dos(when || new Date());
    const offset = this.offset;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0808, true);   // data descriptor + UTF-8 names
    lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    lh.setUint16(26, nameBytes.length, true);
    await this._out(new Uint8Array(lh.buffer));
    await this._out(nameBytes);
    let crc = 0xffffffff, size = 0;
    for await (const chunk of chunks) { crc = crcUpdate(crc, chunk); size += chunk.length; await this._out(chunk); }
    crc = (crc ^ 0xffffffff) >>> 0;
    if (size >= 0xffffffff || this.offset >= 0xffffffff) throw new Error('This selection is too large for a ZIP. Download in smaller groups.');
    const dd = new DataView(new ArrayBuffer(16));
    dd.setUint32(0, 0x08074b50, true); dd.setUint32(4, crc, true); dd.setUint32(8, size, true); dd.setUint32(12, size, true);
    await this._out(new Uint8Array(dd.buffer));
    this.entries.push({ nameBytes, crc, size, offset, time, date });
  }
  async finish() {
    const start = this.offset;
    for (const e of this.entries) {
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0808, true);
      c.setUint16(10, 0, true); c.setUint16(12, e.time, true); c.setUint16(14, e.date, true);
      c.setUint32(16, e.crc, true); c.setUint32(20, e.size, true); c.setUint32(24, e.size, true);
      c.setUint16(28, e.nameBytes.length, true); c.setUint32(42, e.offset, true);
      await this._out(new Uint8Array(c.buffer)); await this._out(e.nameBytes);
    }
    const cdSize = this.offset - start;
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, this.entries.length, true); end.setUint16(10, this.entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, start, true);
    await this._out(new Uint8Array(end.buffer));
  }
}

function uniqueNames(items) {
  const seen = new Map();
  return items.map((it) => {
    let name = String(it.name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') || 'file';
    const k = name.toLowerCase();
    if (seen.has(k)) {
      const n = seen.get(k) + 1; seen.set(k, n);
      const dot = name.lastIndexOf('.');
      name = dot > 0 ? name.slice(0, dot) + ' (' + n + ')' + name.slice(dot) : name + ' (' + n + ')';
    } else seen.set(k, 1);
    return name;
  });
}

async function* streamResponse(res, onBytes, signal) {
  if (!res.body || !res.body.getReader) { const b = new Uint8Array(await res.arrayBuffer()); onBytes(b.length); yield b; return; }
  const reader = res.body.getReader();
  for (;;) {
    if (signal && signal.aborted) { reader.cancel(); throw Object.assign(new Error('Canceled'), { aborted: true }); }
    const { done, value } = await reader.read();
    if (done) return;
    onBytes(value.length);
    yield value;
  }
}

/**
 * @param getItems async () => [{name,size,url}]  — called AFTER the save dialog (needs the user gesture first)
 * @param opts {onProgress(done,total), signal}
 */
async function downloadZip(getItems, zipName, opts) {
  const o = opts || {};
  const maxBytes = (root.PZC_CONFIG && root.PZC_CONFIG.zipMaxBytes) || 3.5 * 1024 ** 3;
  const filename = (zipName || 'photozone-cloud.zip').replace(/[\\/:*?"<>|]/g, '_');
  let sink, closeSink, memParts = null, picked = false;
  if (root.showSaveFilePicker) {
    try {
      const handle = await root.showSaveFilePicker({ suggestedName: filename, types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }] });
      const w = await handle.createWritable();
      sink = (u8) => w.write(u8); closeSink = () => w.close(); picked = true;
    } catch (e) { if (e && e.name === 'AbortError') throw Object.assign(new Error('Canceled'), { aborted: true }); }
  }
  const items = await getItems();
  const total = items.reduce((a, i) => a + (i.size || 0), 0);
  if (total > maxBytes) throw new Error('This selection is ' + (total / 1024 ** 3).toFixed(1) + ' GB — too large for one ZIP. Select fewer files or download them individually.');
  if (items.some((i) => i.size >= 0xffffffff)) throw new Error('A file over 4 GB cannot go into a ZIP. Download it individually.');
  if (!picked) {
    if (total > MEM_FALLBACK_MAX) throw new Error('Your browser cannot stream large ZIPs. Use Chrome or Edge, select fewer files, or download individually.');
    memParts = [];
    sink = async (u8) => { memParts.push(u8.slice()); };
    closeSink = async () => {};
  }
  const names = uniqueNames(items);
  const zip = new ZipWriter(sink);
  let doneBytes = 0;
  const skipped = [];
  try {
    const ahead = new Map(), AHEAD = 4;                       // keep 4 downloads in flight while writing in order
    const kick = (j) => { if (j < items.length && !ahead.has(j)) ahead.set(j, fetch(items[j].url, { signal: o.signal }).catch((e) => (e && e.name === 'AbortError' ? 'abort' : null))); };
    for (let j = 0; j < AHEAD; j++) kick(j);
    for (let i = 0; i < items.length; i++) {
      if (o.signal && o.signal.aborted) throw Object.assign(new Error('Canceled'), { aborted: true });
      kick(i + AHEAD);
      let res = await ahead.get(i); ahead.delete(i);
      if (res === 'abort') throw Object.assign(new Error('Canceled'), { aborted: true });
      if (!res || !res.ok) { skipped.push(items[i].name); continue; }          // nothing written yet for this entry: safe to skip
      await zip.addFile(names[i], streamResponse(res, (n) => { doneBytes += n; if (o.onProgress) o.onProgress(doneBytes, total); }, o.signal));
    }
    if (!zip.entries.length) throw new Error('None of the files could be downloaded.');
    await zip.finish();
    await closeSink();
  } catch (e) {
    try { if (picked) await closeSink(); } catch (_) {}
    throw e;
  }
  if (memParts) {
    const url = URL.createObjectURL(new Blob(memParts, { type: 'application/zip' }));
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return { skipped, count: zip.entries.length };
}

/** Plain browser downloads, spaced out so browsers do not block them as a burst. */
async function downloadIndividually(items, onEach) {
  for (let i = 0; i < items.length; i++) {
    const a = document.createElement('a');
    a.href = items[i].url; a.download = items[i].name || ''; a.rel = 'noopener'; a.style.display = 'none';
    document.body.append(a); a.click(); a.remove();
    if (onEach) onEach(i + 1, items.length);
    await new Promise((r) => setTimeout(r, 450));
  }
}

const api = { downloadZip, downloadIndividually, ZipWriter, crcUpdate };
root.PZCDownload = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
