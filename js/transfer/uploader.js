/* PhotoZone Transfer - upload engine. Parallel parts, retries, pause and resume, preview pictures, optional photo-data removal. */
(function () {
  'use strict';
  const { api, fmtBytes } = PZT;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const SLOTS = 8;                 // requests in flight at once
  const FILE_WORKERS = 5;          // files handled at once
  const PART_WORKERS = 4;          // parts of one big file at once
  const REASONS = { empty: 'This file is empty.', type: 'This file type is not allowed.', count: 'Too many files in one transfer for your plan.', file_size: 'This file is bigger than your plan allows.',
    transfer_size: 'This would go over the size limit of one transfer.', month: 'This would go over your monthly Transfer limit.', storage: 'Storage is not available right now. Please try again.' };

  /* ---------- pictures ---------- */
  function drawScaled(src, sw, sh, side) {
    const sc = Math.min(1, side / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * sc)), h = Math.max(1, Math.round(sh * sc));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
    return cv;
  }
  const toBlob = (cv, q) => new Promise((r) => cv.toBlob((b) => r(b), 'image/webp', q));
  async function fit(src, sw, sh, max) {
    for (const [side, q] of [[480, 0.72], [480, 0.5], [320, 0.5], [240, 0.4]]) {
      const b = await toBlob(drawScaled(src, sw, sh, side), q);
      if (b && b.type === 'image/webp' && b.size > 0 && b.size <= max) return b;
    }
    return null;
  }
  /* The PDF reader is loaded only when a PDF is added (same pinned version Cloud uses). */
  let pdfP;
  const PDFJS = 'https://cdn.photozonegraphy.com/vendor/pdfjs/3.11.174/build/';
  const loadPdf = () => pdfP || (pdfP = new Promise((res, rej) => {
    if (window.pdfjsLib) return res(window.pdfjsLib);
    const sc = document.createElement('script'); sc.src = PDFJS + 'pdf.min.js';
    sc.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob(["importScripts('" + PDFJS + "pdf.worker.min.js');"], { type: 'text/javascript' })); } catch (e) { /* falls back to the main thread */ } res(window.pdfjsLib); };
    sc.onerror = () => { pdfP = null; rej(new Error('pdf')); }; document.head.append(sc);
  }));
  async function makeThumb(file, kind, max) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    try {
      if (kind === 'image' && ext !== 'svg' && file.size < 150 * 1048576 && !/^(heic|heif|tif|tiff)$/.test(ext)) {
        const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const b = await fit(bmp, bmp.width, bmp.height, max); const out = { blob: b, w: bmp.width, h: bmp.height }; bmp.close && bmp.close(); return out;
      }
      if (kind === 'pdf' && file.size < 80 * 1048576) {
        const lib = await loadPdf(), doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, page = await doc.getPage(1), vp = page.getViewport({ scale: 1 }), sc = 480 / Math.max(vp.width, vp.height), v2 = page.getViewport({ scale: sc });
        const cv = document.createElement('canvas'); cv.width = Math.round(v2.width); cv.height = Math.round(v2.height); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: g, viewport: v2 }).promise; try { doc.destroy(); } catch (e) { /* done */ }
        return { blob: await fit(cv, cv.width, cv.height, max), w: cv.width, h: cv.height };
      }
      if (kind === 'video') {
        return await new Promise((res) => {
          const v = document.createElement('video'), url = URL.createObjectURL(file); let done = false;
          const end = (r) => { if (done) return; done = true; URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); res(r); };
          v.muted = true; v.preload = 'auto'; v.playsInline = true; setTimeout(() => end({ blob: null }), 7000);
          v.onerror = () => end({ blob: null });
          v.onloadeddata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) * 0.1); } catch (e) { end({ blob: null }); } };
          v.onseeked = async () => { try { const w = v.videoWidth, h = v.videoHeight; end({ blob: w ? await fit(v, w, h, max) : null, w, h }); } catch (e) { end({ blob: null }); } };
          v.src = url;
        });
      }
    } catch (e) { /* the picture is optional */ }
    return { blob: null };
  }

  const kindOf = (n) => (/\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(n) ? 'image' : /\.(mp4|mov|m4v|webm|mkv)$/i.test(n) ? 'video' : /\.pdf$/i.test(n) ? 'pdf' : '');

  /* ---------- remove photo data (location, camera) from a JPEG, keep the picture turned the right way ---------- */
  async function stripJpeg(file) {
    const head = new Uint8Array(await file.slice(0, 3 * 1048576).arrayBuffer());
    if (head[0] !== 0xff || head[1] !== 0xd8) return file;
    let i = 2, orientation = 1; const keep = [head.subarray(0, 2)]; let cut = false;
    while (i + 4 <= head.length) {
      if (head[i] !== 0xff) return file;
      const type = head[i + 1];
      if (type === 0xda) break;
      if (type === 0xd8 || (type >= 0xd0 && type <= 0xd7) || type === 0x01) { keep.push(head.subarray(i, i + 2)); i += 2; continue; }
      const len = (head[i + 2] << 8) | head[i + 3], end = i + 2 + len;
      if (len < 2 || end > head.length) return file;
      if (type === 0xe1 || type === 0xed || type === 0xfe) {
        cut = true;
        if (type === 0xe1 && head[i + 4] === 0x45 && head[i + 5] === 0x78) {   // "Ex": read the turn of the picture
          const t = i + 10, le = head[t] === 0x49, u16 = (p) => (le ? head[p] | (head[p + 1] << 8) : (head[p] << 8) | head[p + 1]), u32 = (p) => (le ? (head[p] | (head[p + 1] << 8) | (head[p + 2] << 16) | (head[p + 3] << 24)) >>> 0 : ((head[p] << 24) | (head[p + 1] << 16) | (head[p + 2] << 8) | head[p + 3]) >>> 0);
          const ifd = t + u32(t + 4), n = u16(ifd);
          for (let k = 0; k < n && ifd + 2 + k * 12 + 12 <= end; k++) { const e = ifd + 2 + k * 12; if (u16(e) === 0x0112) { const v = u16(e + 8); if (v >= 1 && v <= 8) orientation = v; } }
        }
      } else keep.push(head.subarray(i, end));
      i = end;
    }
    if (!cut || i + 2 > head.length) return file;
    if (orientation !== 1) keep.splice(1, 0, new Uint8Array([0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]));
    return new Blob([...keep, file.slice(i)], { type: 'image/jpeg' });
  }

  /* ---------- the uploader ---------- */
  class Uploader {
    constructor(o) {
      this.mode = o.mode || 'owner'; this.ctx = o.ctx || {}; this.onUpdate = o.onUpdate || (() => {}); this.stripExif = !!o.stripExif; this.thumbMax = o.thumbMax || 262144;
      this.items = []; this.running = false; this.paused = false; this.aborted = false; this.used = 0; this.waiters = []; this.live = new Set();
      this.bytes = 0; this.samples = []; this.uid = 0; this._fin = Promise.resolve();
      this._tick = setInterval(() => this._sample(), 500);
    }
    destroy() { clearInterval(this._tick); this.abortAll(); }
    add(list) {
      for (const f of list) { if (!f.file || !f.file.size && f.file.size !== 0) continue; this.items.push({ uid: ++this.uid, file: f.file, name: f.file.name, dir: f.dir || '', size: f.file.size, state: 'queued', loaded: 0, error: '', fileId: null, plan: null, etags: new Map(), partBytes: {}, urls: new Map(), thumb: null, blob: f.file, w: 0, h: 0 }); }
      this.onUpdate(this);
    }
    stats() {
      let total = 0, done = 0, failed = 0, bytesTotal = 0, bytesDone = 0, up = 0;
      for (const i of this.items) { total++; bytesTotal += i.size; bytesDone += i.state === 'done' || i.state === 'uploaded' ? i.size : Math.min(i.size, i.loaded);
        if (i.state === 'done' || i.state === 'uploaded') done++; else if (i.state === 'error') failed++; if (i.state === 'uploading') up++; }
      const speed = this.samples.length > 1 ? Math.max(0, (this.samples[this.samples.length - 1].b - this.samples[0].b) / ((this.samples[this.samples.length - 1].t - this.samples[0].t) / 1000)) : 0;
      return { total, done, failed, bytesTotal, bytesDone, speed, eta: speed > 0 ? (bytesTotal - bytesDone) / speed : Infinity, uploading: up };
    }
    _sample() { if (!this.running) { this.samples = []; return; } this.samples.push({ t: Date.now(), b: this.bytes }); if (this.samples.length > 8) this.samples.shift(); this.onUpdate(this); }
    _addBytes(n) { this.bytes += n; }
    pause() { this.paused = true; this.abortAll(); }
    abortAll() { for (const x of this.live) { try { x.abort(); } catch (e) { /* done */ } } this.live.clear(); }
    cancel() { this.aborted = true; this.abortAll(); }
    async remove(item) {
      for (const x of item.xhrs || []) { try { x.abort(); } catch (e) { /* done */ } }
      if (item.fileId && this.mode === 'owner') { try { await api('remove_file', { id: this.ctx.id, file_ids: [item.fileId] }); } catch (e) { /* the daily cleanup removes it */ } }
      item.state = 'removed'; this.items = this.items.filter((i) => i !== item); this.onUpdate(this);
    }
    retryFailed() { for (const i of this.items) if (i.state === 'error' && !i.fileId) { i.state = 'queued'; i.error = ''; i.loaded = 0; } else if (i.state === 'error') { i.state = 'planned'; i.error = ''; i.loaded = 0; } this.onUpdate(this); }

    async _slot() { if (this.used < SLOTS) { this.used++; return; } await new Promise((r) => this.waiters.push(r)); this.used++; }
    _free() { this.used--; const w = this.waiters.shift(); if (w) w(); }

    async run() {
      if (this.running) return;
      this.running = true; this.paused = false; this.aborted = false; this._prodDone = false;
      const producer = (async () => {
        while (!this.paused && !this.aborted) {
          const b = this.items.filter((i) => i.state === 'queued').slice(0, 30);
          if (!b.length) break;
          await this._prepPlan(b);
        }
        this._prodDone = true;
      })();
      const workers = Array.from({ length: FILE_WORKERS }, async () => {
        while (!this.paused && !this.aborted) {
          const it = this.items.find((i) => i.state === 'planned');
          if (!it) { if (this._prodDone && !this.items.some((i) => i.state === 'planned' || i.state === 'queued')) break; await sleep(120); continue; }
          it.state = 'uploading'; await this._upload(it);
          if (this.items.filter((i) => i.state === 'uploaded').length >= 60) await this._flush();
        }
      });
      await Promise.all([producer, ...workers]);
      await this._flush();
      this.running = false; this.onUpdate(this);
    }

    async _prepPlan(batch) {
      for (const it of batch) it.state = 'preparing';
      this.onUpdate(this);
      const q = batch.slice(); const pool = Array.from({ length: 3 }, async () => {
        while (q.length) {
          const it = q.shift(); if (this.paused || this.aborted) return;
          try {
            if (this.stripExif && /\.(jpe?g)$/i.test(it.name)) { it.blob = await stripJpeg(it.file); it.size = it.blob.size; }
            const kind = kindOf(it.name);
            if (kind) { const t = await makeThumb(it.file, kind, this.thumbMax); it.thumb = t.blob; it.w = t.w || 0; it.h = t.h || 0; }
          } catch (e) { /* optional */ }
        }
      });
      await Promise.all(pool);
      if (this.paused || this.aborted) { for (const it of batch) if (it.state === 'preparing') it.state = 'queued'; return; }
      const files = batch.map((it) => ({ name: it.name, size: it.size, dir: it.dir, thumb_size: it.thumb ? it.thumb.size : 0, w: it.w, h: it.h }));
      let res;
      try {
        res = this.mode === 'owner' ? await api('add_files', { id: this.ctx.id, files }) : await api('col_add', { slug: this.ctx.slug, name: this.ctx.name, email: this.ctx.email || '', files });
      } catch (e) { for (const it of batch) { it.state = 'error'; it.error = e.message; } this.onUpdate(this); return; }
      const by = new Map(); for (const p of res.plan) by.set(p.index, p);
      batch.forEach((it, idx) => {
        const p = by.get(idx);
        if (p) { it.plan = p; it.fileId = p.id; it.state = 'planned'; }
        else { const r = (res.rejected || []).find((x) => x.index === idx); it.state = 'error'; it.error = REASONS[r && r.reason] || 'This file could not be added.'; }
      });
      this.onUpdate(this);
    }

    _xhr(it, method, url, body, onProg) {
      return new Promise(async (resolve, reject) => {
        await this._slot();
        const x = new XMLHttpRequest(); this.live.add(x); (it.xhrs = it.xhrs || new Set()).add(x);
        const done = () => { this.live.delete(x); it.xhrs.delete(x); this._free(); };
        x.open(method, url);
        let last = 0;
        x.upload.onprogress = (e) => { const d = e.loaded - last; last = e.loaded; this._addBytes(d); if (onProg) onProg(e.loaded); };
        x.onload = () => { done(); if (x.status >= 200 && x.status < 300) { let etag = x.getResponseHeader('ETag'); if (!etag) { try { etag = JSON.parse(x.responseText).etag; } catch (e) { /* none */ } } resolve({ etag }); } else { const er = new Error('Upload failed (' + x.status + ').'); er.status = x.status; this._addBytes(-last); reject(er); } };
        x.onerror = () => { done(); this._addBytes(-last); reject(new Error('Network error.')); };
        x.onabort = () => { done(); this._addBytes(-last); const er = new Error('paused'); er.paused = true; reject(er); };
        x.send(body);
      });
    }
    async _retry(it, fn, onExpired) {
      let err;
      for (let a = 0; a < 5; a++) {
        if (this.paused || this.aborted) { const e = new Error('paused'); e.paused = true; throw e; }
        try { return await fn(); } catch (e) {
          err = e; if (e.paused) throw e;
          if (e.status === 403 && onExpired) { try { await onExpired(); } catch (x) { throw e; } }
          else if (e.status && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) throw e;
          await sleep(600 * Math.pow(2, a));
        }
      }
      throw err;
    }
    async _upload(it) {
      const p = it.plan;
      try {
        if (p.mode === 'single') {
          await this._retry(it, () => this._xhr(it, 'PUT', p.put, it.blob, (l) => { it.loaded = l; }));
          it.loaded = it.size;
        } else {
          const total = p.parts, ps = p.part_size;
          const todo = []; for (let n = 1; n <= total; n++) if (!it.etags.has(n)) todo.push(n);
          const sign = async (n) => {
            if (it.urls.has(n)) return it.urls.get(n);
            const grp = []; for (const m of todo) { if (!it.urls.has(m) && !it.etags.has(m) && grp.length < 8 && m >= n) grp.push(m); }
            const r = this.mode === 'owner' ? await api('sign_parts', { file_id: it.fileId, parts: grp }) : await api('col_sign', { slug: this.ctx.slug, file_id: it.fileId, ut: p.ut, parts: grp });
            for (const k in r.urls) it.urls.set(Number(k), r.urls[k]);
            return it.urls.get(n);
          };
          const q = todo.slice(); let failure = null;
          const upd = () => { let s = 0; for (const k in it.partBytes) s += it.partBytes[k]; it.loaded = Math.min(it.size, s + it.etags.size * 0); };
          const pool = Array.from({ length: Math.min(PART_WORKERS, q.length) }, async () => {
            while (q.length && !failure && !this.paused && !this.aborted) {
              const n = q.shift();
              try {
                const blob = it.blob.slice((n - 1) * ps, Math.min(it.size, n * ps));
                const r = await this._retry(it, async () => { const url = await sign(n); it.partBytes[n] = 0; return this._xhr(it, 'PUT', url, blob, (l) => { it.partBytes[n] = l; upd(); }); }, () => { it.urls.clear(); });
                if (!r.etag) throw new Error('The storage did not return a part receipt. Please try again.');
                it.etags.set(n, r.etag); it.partBytes[n] = blob.size; upd();
              } catch (e) { if (!e.paused) failure = failure || e; else { q.length = 0; } }
            }
          });
          await Promise.all(pool);
          if (failure) throw failure;
          if (this.paused || this.aborted || it.etags.size < total) { const e = new Error('paused'); e.paused = true; throw e; }
          const parts = []; for (let n = 1; n <= total; n++) parts.push({ n, etag: it.etags.get(n) });
          if (this.mode === 'owner') await api('complete', { file_id: it.fileId, parts }); else await api('col_complete', { slug: this.ctx.slug, file_id: it.fileId, ut: p.ut, parts });
        }
        if (p.thumb_put && it.thumb) { try { await this._xhr(it, 'PUT', p.thumb_put, it.thumb); } catch (e) { if (e.paused) throw e; } }
        it.state = 'uploaded'; it.loaded = it.size;
      } catch (e) {
        if (e.paused) { it.state = 'planned'; it.loaded = 0; it.partBytes = {}; } else { it.state = 'error'; it.error = e.message || 'Upload failed.'; }
      }
      this.onUpdate(this);
    }
    _flush() {
      this._fin = this._fin.then(async () => {
        const up = this.items.filter((i) => i.state === 'uploaded');
        for (let k = 0; k < up.length; k += 100) {
          const grp = up.slice(k, k + 100);
          try {
            const r = this.mode === 'owner' ? await api('finish', { id: this.ctx.id, file_ids: grp.map((i) => i.fileId) })
              : await api('col_finish', { slug: this.ctx.slug, name: this.ctx.name, items: grp.map((i) => ({ id: i.fileId, ut: i.plan.ut })) });
            const ok = new Set(r.ok);
            for (const i of grp) { if (ok.has(i.fileId)) i.state = 'done'; else { i.state = 'error'; i.error = 'The file did not arrive complete. Please add it again.'; i.fileId = null; } }
          } catch (e) { for (const i of grp) { i.state = 'error'; i.error = e.message; } }
        }
        this.onUpdate(this);
      });
      return this._fin;
    }
  }

  /* ---------- copy jobs (Save to Cloud, Add from Cloud): the browser only starts them, the bytes move inside Cloudflare ---------- */
  async function runCopy(jobs, o) {
    o = o || {}; const results = []; let doneBytes = 0; const queue = [];
    for (const j of jobs) for (const p of j.parts) queue.push({ j, p });
    const etags = new Map(); const errs = new Map(); let idx = 0;
    const worker = async () => {
      while (idx < queue.length && !(o.signal && o.signal.aborted)) {
        const { j, p } = queue[idx++];
        if (errs.has(j)) continue;
        let ok = false, last;
        for (let a = 0; a < 4 && !ok; a++) {
          try { const r = await fetch(p.url, { method: 'POST', credentials: 'omit', signal: o.signal }); const d = await r.json().catch(() => ({})); if (!r.ok) { const er = new Error(d.error || 'Copy failed.'); er.status = r.status; throw er; }
            (etags.get(j) || etags.set(j, []).get(j)).push({ n: p.n, etag: d.etag }); ok = true; }
          catch (e) { last = e; if (e.status === 501 || e.status === 403 || e.status === 404) break; await sleep(500 * Math.pow(2, a)); }
        }
        if (!ok) errs.set(j, last || new Error('Copy failed.'));
        if (o.onProgress) o.onProgress(++doneBytes, queue.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
    for (const j of jobs) {
      if (errs.has(j)) { results.push({ job: j, error: errs.get(j).message }); continue; }
      if (j.thumb) { try { await fetch(j.thumb, { method: 'POST', credentials: 'omit' }); } catch (e) { /* optional */ } }
      results.push({ job: j, parts: (etags.get(j) || []).sort((a, b) => a.n - b.n) });
    }
    return results;
  }

  /* ---------- a small progress card (bottom right) ---------- */
  function progressCard(title, big) {   // big: a long download (ZIP). It gets a Cancel link, a still-working line and a calm note.
    const { h, $, icon } = PZT;
    const bar = h('i'), txt = h('span', { class: 'pzt-pc-t' }, 'Starting…'), still = h('span', { class: 'pzt-pc-t', style: 'display:none;color:#b45309' }), ctl = new AbortController();
    const extra = big ? [still, h('span', { class: 'pzt-pc-t', style: 'display:block;margin-top:8px;color:#b45309;line-height:1.5' }, '* Big downloads can look stuck for a minute while large files are prepared. Please do not worry: it continues by itself, even if your internet drops for a while. Keep this tab open until it finishes. If something is really wrong, ', h('a', { href: 'https://photozonegraphy.com/contact', target: '_blank', rel: 'noopener' }, 'tell us on the contact page'), '.'), h('button', { type: 'button', class: 'pzt-link', style: 'margin-top:8px', onclick: () => ctl.abort() }, 'Cancel')] : [];
    const el = h('div', { class: 'pzt-pcard', role: 'status' }, h('b', null, title), h('div', { class: 'pzt-bar' }, bar), txt, ...extra);
    document.body.append(el);
    return { signal: ctl.signal, stall(on) { still.style.display = on ? 'block' : 'none'; still.textContent = on ? 'Still working. Waiting for storage or your connection. It will carry on.' : ''; }, set(p, t) { bar.style.width = Math.max(0, Math.min(100, p)) + '%'; if (t) txt.textContent = t; }, done(t) { bar.style.width = '100%'; txt.textContent = t || 'Done.'; setTimeout(() => el.remove(), 4000); }, close() { el.remove(); } };
  }

  /* ---------- ZIP or single downloads (receiver and owner) ---------- */
  async function zipDownload(o) {   // o: {slug, r, owner, id, fileIds, name}
    const fetchPage = async (offset, ids) => (o.owner ? PZT.api('zip_items', { id: o.id, file_ids: ids || o.fileIds || [], offset }) : PZT.api('pub_zip', { slug: o.slug, r: o.r || '', file_ids: ids || o.fileIds || [], offset }));
    const zipName = (o.name || 'photozone-transfer').slice(0, 80) + '.zip';
    let handle = null;   // asked first, straight from the click, so the browser lets the save dialog open and one ZIP can be written to disk
    if (window.showSaveFilePicker) { try { handle = await window.showSaveFilePicker({ suggestedName: zipName, types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }] }); } catch (e) { if (e && e.name === 'AbortError') return; } }
    const card = progressCard('Building your ZIP', true);
    try {
      const Z = await PZT.loadZip();
      await Z.downloadZip(async () => { const all = []; let off = 0, more = true; while (more) { const p = await fetchPage(off); all.push(...p.items); off += 1000; more = p.more; } return all; },
        zipName,
        { signal: card.signal, handle: handle || undefined, onProgress: (d, t, st) => { card.set(t ? (d / t) * 100 : 0, Z.statusLine ? Z.statusLine(d, t, st, PZT.fmtBytes) : PZT.fmtBytes(d) + (t ? ' of ' + PZT.fmtBytes(t) : '')); card.stall(!!(st && st.stalled)); },
          refresh: async (ids) => { const out = []; for (let k = 0; k < ids.length; k += 500) { const p = await fetchPage(1, ids.slice(k, k + 500)); out.push(...p.items); } return out; } });
      card.done('Your ZIP is ready.');
    } catch (e) { card.close(); if (!/abort|cancel/i.test(e.name + e.message)) PZT.toast(e.message || 'The download stopped.', 'err'); }
  }
  async function fileDownload(o, f) {   // o: {slug, r, owner}
    try {
      const r = o.owner ? await PZT.api('file_url', { file_id: f.id }) : await PZT.api('pub_file', { slug: o.slug, file_id: f.id, r: o.r || '' });
      const a = PZT.h('a', { href: r.url, download: r.name || f.name, rel: 'noopener', style: { display: 'none' } }); document.body.append(a); a.click(); a.remove();
    } catch (e) { if (e.data && e.data.login) return (location.href = PZT.cfg.login); PZT.toast(e.message, 'err'); }
  }

  /* ---------- Save to my Cloud ---------- */
  async function saveToCloud(o) {   // o: {slug, r, fileIds, count}
    const { h, icon } = PZT;
    if (!PZT.cfg.uid && PZT.cfg.uid !== undefined) { location.href = PZT.cfg.login; return; }
    let folders = [];
    try { folders = (await PZT.api('cloud_folders')).folders; } catch (e) { if (e.status === 401) { location.href = PZT.cfg.login; return; } }
    const sel = h('select', { class: 'pzt-input', 'aria-label': 'Cloud folder' }, h('option', { value: 0 }, 'Main library'),
      folders.map((f) => h('option', { value: f.id }, f.name)));
    const picked = await new Promise((res) => PZT.modal({ title: 'Save to my Cloud', onClose: (v) => res(v),
      body: h('div', null, h('p', { class: 'pzt-p' }, 'The files are copied inside PhotoZone, so this is fast and uses none of your internet data. They count toward your Cloud storage.'),
        h('label', { class: 'pzt-label' }, 'Save into', sel)),
      actions: [{ label: 'Cancel', value: null }, { label: 'Save to Cloud', primary: true, onClick: async () => Number(sel.value) }] }));
    if (picked === null || picked === undefined) return;
    const card = progressCard('Saving to your Cloud');
    try {
      const prep = await PZT.api('cloud_prepare', { slug: o.slug, r: o.r || '', file_ids: o.fileIds || [], folder_id: picked });
      if (!prep.jobs.length) { card.close(); PZT.toast(prep.skipped && prep.skipped.length ? 'None of these files could be saved to Cloud (' + (prep.skipped[0].reason === 'quota' ? 'not enough storage' : 'type not supported') + ').' : 'Nothing to save.', 'err'); return; }
      const res = await runCopy(prep.jobs, { onProgress: (d, t) => card.set((d / t) * 90, 'Copying…') });
      let ok = 0, bad = 0; const abort = [];
      for (const r of res) {
        if (r.error) { bad++; abort.push(r.job.cloud_id); continue; }
        try { await PZT.api('cloud_finish', { cloud_id: r.job.cloud_id, parts: r.job.parts.length > 1 || r.job.size >= 50 * 1048576 ? r.parts : [] }); ok++; } catch (e) { bad++; abort.push(r.job.cloud_id); }
      }
      if (abort.length) { try { await PZT.api('cloud_abort', { cloud_ids: abort }); } catch (e) { /* cleaned later */ } }
      card.done(ok ? 'Saved ' + PZT.plural(ok, 'file') + ' to your Cloud.' : 'Nothing was saved.');
      const sk = (prep.skipped || []).length;
      if (ok) PZT.toast('Saved ' + PZT.plural(ok, 'file') + ' to your Cloud.' + (sk ? ' ' + sk + ' skipped (type not supported or not enough storage).' : '') + (bad ? ' ' + bad + ' failed.' : ''), 'ok');
      else PZT.toast(bad ? 'The copy failed. Please try again.' : 'Nothing was saved.', 'err');
    } catch (e) { card.close(); if (e.data && e.data.login) { location.href = PZT.cfg.login; return; } PZT.toast(e.message, 'err'); }
  }

  window.PZT.makeThumb = makeThumb; window.PZT.kindOf = kindOf; window.PZT.Uploader = Uploader; window.PZT.runCopy = runCopy; window.PZT.REASONS = REASONS; window.PZT.progressCard = progressCard;
  window.PZT.zipDownload = zipDownload; window.PZT.fileDownload = fileDownload; window.PZT.saveToCloud = saveToCloud;
})();
