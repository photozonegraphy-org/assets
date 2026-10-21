/**
 * PhotoZone Cloud — downloads that cost the server nothing.
 *   downloadIndividually(items) : one browser download per file, one after another
 *   downloadZip(getItems, name) : streaming ZIP64 built in the browser straight from the signed links
 * ZIP64 means no 4 GB limits: archives of 50-60 GB work. Chrome/Edge stream to disk (one big file, or a folder of several if you choose).
 * Browsers that cannot stream (Firefox/Safari) build ZIPs in memory, so big selections are split automatically into ~1 GB ZIPs.
 * Entries are STORED (photos/videos are already compressed): no CPU burn, no memory growth.
 */
(function (root) {
'use strict';
const enc = new TextEncoder();
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crcUpdate(crc, buf) { let c = crc; for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return c; }
const big = (dv, o, n) => dv.setBigUint64(o, BigInt(n), true);

/* ---------- ZIP64 writer (sink = async function(Uint8Array)); limit32 is only lowered by tests ---------- */
class ZipWriter {
  constructor(write, o) { this.write = write; this.offset = 0; this.entries = []; this.LIM = (o && o.limit32) || 0xffffffff; }
  async _out(u8) { await this.write(u8); this.offset += u8.length; }
  static dos(d) { return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  /** chunks: async iterable of Uint8Array. sizeHint: the file's size if known (decides whether the entry needs ZIP64 sizes). */
  async addFile(name, chunks, when, sizeHint) {
    const nameBytes = enc.encode(name), { time, date } = ZipWriter.dos(when || new Date());
    const offset = this.offset, z64 = (sizeHint || 0) >= this.LIM - 1;
    const extra = new Uint8Array(z64 ? 20 : 0);
    if (z64) { const ev = new DataView(extra.buffer); ev.setUint16(0, 1, true); ev.setUint16(2, 16, true); }       // sizes are patched in the data descriptor
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, z64 ? 45 : 20, true); lh.setUint16(6, 0x0808, true); lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    if (z64) { lh.setUint32(18, 0xffffffff, true); lh.setUint32(22, 0xffffffff, true); }
    lh.setUint16(26, nameBytes.length, true); lh.setUint16(28, extra.length, true);
    await this._out(new Uint8Array(lh.buffer)); await this._out(nameBytes); if (extra.length) await this._out(extra);
    let crc = 0xffffffff, size = 0;
    for await (const chunk of chunks) { crc = crcUpdate(crc, chunk); size += chunk.length; await this._out(chunk); }
    crc = (crc ^ 0xffffffff) >>> 0;
    const needs64 = z64 || size >= this.LIM;
    if (needs64 && !z64) throw new Error('A file grew past 4 GB while downloading; please try again.');
    const dd = new DataView(new ArrayBuffer(z64 ? 24 : 16));
    dd.setUint32(0, 0x08074b50, true); dd.setUint32(4, crc, true);
    if (z64) { big(dd, 8, size); big(dd, 16, size); } else { dd.setUint32(8, size, true); dd.setUint32(12, size, true); }
    await this._out(new Uint8Array(dd.buffer));
    this.entries.push({ nameBytes, crc, size, offset, time, date, z64 });
  }
  async finish() {
    const start = this.offset, LIM = this.LIM;
    for (const e of this.entries) {
      const sz64 = e.z64 || e.size >= LIM, off64 = e.offset >= LIM, any64 = sz64 || off64;
      const extra = [];
      if (sz64) { extra.push(e.size, e.size); }
      if (off64) extra.push(e.offset);
      const ex = new DataView(new ArrayBuffer(any64 ? 4 + extra.length * 8 : 0));
      if (any64) { ex.setUint16(0, 1, true); ex.setUint16(2, extra.length * 8, true); extra.forEach((v, i) => big(ex, 4 + i * 8, v)); }
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, any64 ? 45 : 20, true); c.setUint16(6, any64 ? 45 : 20, true); c.setUint16(8, 0x0808, true);
      c.setUint16(10, 0, true); c.setUint16(12, e.time, true); c.setUint16(14, e.date, true); c.setUint32(16, e.crc, true);
      c.setUint32(20, sz64 ? 0xffffffff : e.size, true); c.setUint32(24, sz64 ? 0xffffffff : e.size, true);
      c.setUint16(28, e.nameBytes.length, true); c.setUint16(30, ex.byteLength, true); c.setUint32(42, off64 ? 0xffffffff : e.offset, true);
      await this._out(new Uint8Array(c.buffer)); await this._out(e.nameBytes); if (ex.byteLength) await this._out(new Uint8Array(ex.buffer));
    }
    const cdSize = this.offset - start, n = this.entries.length, need64 = n >= 0xffff || start >= LIM || cdSize >= LIM;
    if (need64) {
      const z = new DataView(new ArrayBuffer(56 + 20)), pos = this.offset;
      z.setUint32(0, 0x06064b50, true); big(z, 4, 44); z.setUint16(12, 45, true); z.setUint16(14, 45, true); z.setUint32(16, 0, true); z.setUint32(20, 0, true);
      big(z, 24, n); big(z, 32, n); big(z, 40, cdSize); big(z, 48, start);
      z.setUint32(56, 0x07064b50, true); z.setUint32(60, 0, true); big(z, 64, pos); z.setUint32(72, 1, true);
      await this._out(new Uint8Array(z.buffer));
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, need64 ? 0xffff : n, true); end.setUint16(10, need64 ? 0xffff : n, true);
    end.setUint32(12, need64 ? 0xffffffff : cdSize, true); end.setUint32(16, need64 ? 0xffffffff : start, true);
    await this._out(new Uint8Array(end.buffer));
  }
}

function uniqueNames(items) {
  const seen = new Map();
  return items.map((it) => {
    let name = String(it.name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') || 'file';
    const k = name.toLowerCase();
    if (seen.has(k)) { const n = seen.get(k) + 1; seen.set(k, n); const dot = name.lastIndexOf('.'); name = dot > 0 ? name.slice(0, dot) + ' (' + n + ')' + name.slice(dot) : name + ' (' + n + ')'; }
    else seen.set(k, 1);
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
    onBytes(value.length); yield value;
  }
}
const aborted = () => Object.assign(new Error('Canceled'), { aborted: true });

/**
 * @param getItems async () => [{name,size,url}]  — called after the save dialog (it needs the user's click first)
 * @param opts {onProgress(done,total), signal, totalBytes?, limit32?}
 */
async function downloadZip(getItems, zipName, opts) {
  const o = opts || {}, base = (zipName || 'photozone-cloud.zip').replace(/[\\/:*?"<>|]/g, '_').replace(/\.zip$/i, '');
  const memLimit = (root.PZC_CONFIG && root.PZC_CONFIG.zipMemoryBytes) || 1024 * 1024 * 1024;
  let mode = 'memory', handle = null, dir = null;
  if (root.showSaveFilePicker) {
    try { handle = await root.showSaveFilePicker({ suggestedName: base + '.zip', types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }] }); mode = 'file'; }
    catch (e) { if (e && e.name === 'AbortError') throw aborted(); }
  }
  const items = await getItems();
  const total = items.reduce((a, i) => a + (i.size || 0), 0), names = uniqueNames(items), skipped = [];
  const ahead = new Map(), AHEAD = 6;                                           // keep 6 downloads in flight while writing in order
  const kick = (j) => { if (j < items.length && !ahead.has(j)) ahead.set(j, fetch(items[j].url, { signal: o.signal }).catch((e) => (e && e.name === 'AbortError' ? 'abort' : null))); };
  for (let j = 0; j < AHEAD; j++) kick(j);
  let doneBytes = 0, partNo = 0, count = 0, i = 0;
  const flushBlob = (parts, n) => { const url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' })); const a = document.createElement('a'); a.href = url; a.download = base + (n > 1 || items.length > 1 && total > memLimit ? '-part' + n : '') + '.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000); };

  while (i < items.length) {
    partNo++;
    let sink, closeSink, memParts = null, partBytes = 0;
    if (mode === 'file') { const w = await handle.createWritable(); sink = (u8) => w.write(u8); closeSink = () => w.close(); }
    else { memParts = []; sink = async (u8) => { memParts.push(u8.slice()); }; closeSink = async () => {}; }
    const zip = new ZipWriter(sink, { limit32: o.limit32 });
    try {
      while (i < items.length && (mode === 'file' || partBytes === 0 || partBytes + (items[i].size || 0) <= memLimit)) {
        if (o.signal && o.signal.aborted) throw aborted();
        kick(i + AHEAD);
        const res = await ahead.get(i); ahead.delete(i);
        if (res === 'abort') throw aborted();
        if (!res || !res.ok) { skipped.push(items[i].name); i++; continue; }      // nothing written for this entry yet: safe to skip
        await zip.addFile(names[i], streamResponse(res, (n) => { doneBytes += n; if (o.onProgress) o.onProgress(doneBytes, total); }, o.signal), new Date(), items[i].size || 0);
        partBytes += items[i].size || 0; count++; i++;
      }
      if (!zip.entries.length) throw new Error('None of the files could be downloaded.');
      await zip.finish(); await closeSink();
    } catch (e) { try { if (mode === 'file') await closeSink(); } catch (_) {} throw e; }
    if (memParts) { flushBlob(memParts, partNo); memParts = null; await new Promise((r) => setTimeout(r, 400)); }
  }
  return { skipped, count, parts: partNo };
}

async function downloadIndividually(items, onEach) {
  for (let i = 0; i < items.length; i++) {
    const a = document.createElement('a');
    a.href = items[i].url; a.download = items[i].name || ''; a.rel = 'noopener'; a.style.display = 'none';
    document.body.append(a); a.click(); a.remove();
    if (onEach) onEach(i + 1, items.length);
    await new Promise((r) => setTimeout(r, 260));
  }
}

const api = { downloadZip, downloadIndividually, ZipWriter, crcUpdate };
root.PZCDownload = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
