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
const T = (() => {
  const t = [new Uint32Array(256)];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[0][n] = c >>> 0; }
  for (let k = 1; k < 8; k++) { t.push(new Uint32Array(256)); for (let n = 0; n < 256; n++) { const p = t[k - 1][n]; t[k][n] = ((p >>> 8) ^ t[0][p & 255]) >>> 0; } }
  return t;
})();
const T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3], T4 = T[4], T5 = T[5], T6 = T[6], T7 = T[7];
/* slice-by-8: about 3 times faster than one byte at a time, which matters when gigabytes pass through */
function crcUpdate(crc, buf) {
  let c = crc | 0, i = 0; const n = buf.length, n8 = n - 8;
  while (i <= n8) {
    const a = c ^ (buf[i] | (buf[i + 1] << 8) | (buf[i + 2] << 16) | (buf[i + 3] << 24));
    c = T7[a & 255] ^ T6[(a >>> 8) & 255] ^ T5[(a >>> 16) & 255] ^ T4[a >>> 24] ^ T3[buf[i + 4]] ^ T2[buf[i + 5]] ^ T1[buf[i + 6]] ^ T0[buf[i + 7]];
    i += 8;
  }
  while (i < n) c = T0[(c ^ buf[i++]) & 255] ^ (c >>> 8);
  return c >>> 0;
}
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SMALL = 6 * 1024 * 1024;            // files up to this size are downloaded whole, many at once
const BUDGET = 128 * 1024 * 1024;         // most bytes that may wait in memory for their turn in the ZIP
const WINDOW = 24;                        // most files in flight at the same time
const FLUSH = 1024 * 1024;                // many tiny writes (headers, small files) are joined into 1 MB writes

/** Joins small writes. Thousands of 30-byte headers written one by one were a big part of the slowness. */
function bufferedSink(sink) {
  let buf = new Uint8Array(FLUSH), n = 0;
  const api = {
    async write(u8) {
      if (u8.length >= FLUSH) { await api.flush(); await sink(u8); return; }
      if (n + u8.length > FLUSH) await api.flush();
      buf.set(u8, n); n += u8.length;
    },
    async flush() { if (n) { const out = buf.subarray(0, n); buf = new Uint8Array(FLUSH); n = 0; await sink(out); } }
  };
  return api;
}

/**
 * @param getItems async () => [{id?,name,size,url}]  — called after the save dialog (it needs the user's click first)
 * @param opts {onProgress(done,total), signal, refresh?(ids) -> [{id,url}], limit32?}
 *   refresh: signs fresh links; used when a link expires during a long ZIP (thousands of files take a long time).
 * How it stays fast and does not stop:
 *   - up to 24 files download at once; small ones are read whole, big ones stream, and everything is written in order;
 *   - a dropped connection is resumed from the byte where it stopped (Range), not restarted and not fatal;
 *   - an expired link is re-signed and the file retried;
 *   - the screen is kept awake, and closing the tab asks first.
 */
async function downloadZip(getItems, zipName, opts) {
  const o = opts || {}, base = (zipName || 'photozone-cloud.zip').replace(/[\\/:*?"<>|]/g, '_').replace(/\.zip$/i, '');
  const mobile = /Android|iPhone|iPad|iPod/i.test((root.navigator && root.navigator.userAgent) || '');
  const memLimit = Math.min((root.PZC_CONFIG && root.PZC_CONFIG.zipMemoryBytes) || 1024 * 1024 * 1024, mobile ? 256 * 1024 * 1024 : 700 * 1024 * 1024);
  let mode = 'memory', handle = null;
  if (root.showSaveFilePicker) {
    try { handle = await root.showSaveFilePicker({ suggestedName: base + '.zip', types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }] }); mode = 'file'; }
    catch (e) { if (e && e.name === 'AbortError') throw aborted(); }
  }
  const items = await getItems();
  const total = items.reduce((a, i) => a + (i.size || 0), 0), names = uniqueNames(items), skipped = [];
  let doneBytes = 0, partNo = 0, count = 0, i = 0, lastP = 0;
  const progress = (n, force) => { doneBytes += n; const t = Date.now(); if (o.onProgress && (force || t - lastP > 120)) { lastP = t; o.onProgress(doneBytes, total); } };

  /* keep the computer awake and warn before the tab is closed while the ZIP is being built */
  let wl = null; const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
  const wake = async () => { try { if (root.navigator && root.navigator.wakeLock && !document.hidden) wl = await root.navigator.wakeLock.request('screen'); } catch (_) { } };
  const onVis = () => { if (!document.hidden && !wl) wake(); };
  if (root.addEventListener) { root.addEventListener('beforeunload', warn); document.addEventListener('visibilitychange', onVis); }
  await wake();

  /* one refresh at a time: sign again the files that are still to come */
  let resigning = null;
  const resign = () => {
    if (!o.refresh) return sleep(600);
    if (!resigning) resigning = (async () => {
      try {
        const ids = items.slice(i, i + 400).map((x) => x.id).filter((x) => x != null);
        if (ids.length) { const fresh = await o.refresh(ids), m = new Map(fresh.map((x) => [x.id, x.url])); items.forEach((x) => { if (m.has(x.id)) x.url = m.get(x.id); }); }
      } catch (_) { /* the retry below decides */ }
      finally { setTimeout(() => { resigning = null; }, 4000); }
    })();
    return resigning;
  };
  async function getResponse(j, headers) {
    for (let a = 0; a < 5; a++) {
      if (o.signal && o.signal.aborted) throw aborted();
      try {
        const res = await fetch(items[j].url, { signal: o.signal, headers: headers || undefined });
        if (res.ok) return res;
        if (res.status === 401 || res.status === 403 || res.status === 410) { await resign(); continue; }
        if (res.status === 404) return null;
        await sleep(500 * 2 ** a);
      } catch (e) { if (e && e.name === 'AbortError') throw aborted(); await sleep(500 * 2 ** a); }
    }
    return null;
  }
  /* a streamed file: if the connection drops half way, carry on from the same byte */
  async function* body(j, res) {
    let got = 0, tries = 0, r = res;
    for (;;) {
      try {
        if (!r.body || !r.body.getReader) { const u = new Uint8Array(await r.arrayBuffer()); progress(u.length); yield u; return; }
        const reader = r.body.getReader();
        for (;;) {
          if (o.signal && o.signal.aborted) { reader.cancel(); throw aborted(); }
          const { done, value } = await reader.read();
          if (done) return;
          got += value.length; progress(value.length); yield value;
        }
      } catch (e) {
        if (e && e.aborted) throw e;
        if (++tries > 6) throw new Error('The connection to storage kept dropping. Please try again.');
        await sleep(Math.min(8000, 500 * 2 ** tries));
        r = await getResponse(j, got ? { Range: 'bytes=' + got + '-' } : null);
        if (!r || (got && r.status !== 206)) throw new Error('The connection dropped and the download could not be resumed. Please try again.');
      }
    }
  }
  async function fetchItem(j) {
    const sz = items[j].size || 0;
    if (sz > SMALL) { const res = await getResponse(j); return res ? { res } : { fail: true }; }
    for (let a = 0; a < 3; a++) {
      const res = await getResponse(j); if (!res) return { fail: true };
      try { return { data: new Uint8Array(await res.arrayBuffer()) }; }
      catch (e) { if (e && e.name === 'AbortError') throw aborted(); await sleep(400 * (a + 1)); }
    }
    return { fail: true };
  }
  /* the scheduler: starts files ahead of the writer, within the window, the memory budget and 2 big files at a time */
  const jobs = new Map(); let started = 0, buffered = 0, bigOut = 0;
  const pump = () => {
    while (started < items.length && started - i < WINDOW) {
      const sz = items[started].size || 0, small = sz <= SMALL;
      if (small) { if (buffered + sz > BUDGET && started > i) break; buffered += sz; }
      else { if (bigOut >= 2 && started > i) break; bigOut++; }
      const j = started++; jobs.set(j, fetchItem(j).catch((e) => ({ error: e })));
    }
  };
  const flushBlob = (parts, n) => { const url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' })); const a = document.createElement('a'); a.href = url; a.download = base + (n > 1 || (items.length > 1 && total > memLimit) ? '-part' + n : '') + '.zip'; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };

  try {
    while (i < items.length) {
      partNo++;
      let bs, closeSink, memParts = null, partBytes = 0;
      if (mode === 'file') { const w = await handle.createWritable(); bs = bufferedSink((u8) => w.write(u8)); closeSink = async () => { await bs.flush(); await w.close(); }; }
      else { memParts = []; bs = bufferedSink(async (u8) => { memParts.push(u8); }); closeSink = async () => { await bs.flush(); }; }
      const zip = new ZipWriter((u8) => bs.write(u8), { limit32: o.limit32 });
      try {
        while (i < items.length && (mode === 'file' || partBytes === 0 || partBytes + (items[i].size || 0) <= memLimit)) {
          if (o.signal && o.signal.aborted) throw aborted();
          pump();
          const r = await jobs.get(i); jobs.delete(i);
          const sz = items[i].size || 0;
          if (r.error) throw r.error;
          if (sz <= SMALL) buffered -= sz; else bigOut--;
          if (r.fail) { skipped.push(items[i].name); i++; continue; }                // nothing written for this entry yet: safe to skip
          if (r.data) { await zip.addFile(names[i], (async function* (d) { yield d; })(r.data), new Date(), r.data.length); progress(r.data.length); }
          else await zip.addFile(names[i], body(i, r.res), new Date(), sz);
          partBytes += sz; count++; i++;
        }
        if (!zip.entries.length) throw new Error('None of the files could be downloaded.');
        await zip.finish(); await closeSink();
      } catch (e) { try { if (mode === 'file') await closeSink(); } catch (_) { } throw e; }
      if (memParts) { flushBlob(memParts, partNo); memParts = null; await sleep(400); }
    }
    progress(0, true);
    return { skipped, count, parts: partNo, bytes: doneBytes };
  } finally {
    // stop whatever was started ahead, and tidy up
    for (const p of jobs.values()) p.then((r) => { if (r && r.res && r.res.body) { try { r.res.body.cancel(); } catch (_) { } } });
    if (root.removeEventListener) { root.removeEventListener('beforeunload', warn); document.removeEventListener('visibilitychange', onVis); }
    try { if (wl) await wl.release(); } catch (_) { }
  }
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
