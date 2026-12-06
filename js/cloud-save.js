/**
 * cloud-save.js — "Save to PhotoZone Cloud" for tool pages (PDF to Image, compressor, QR, converters …).
 *   PZCCloudSave.attach({ toolbar: '#resultsToolbar', results: '#results', folder: 'Tools/PDF to Image' })   adds a button that saves the shown results
 *   PZCCloudSave.save([{ blob, name }], { folder: 'Tools/QR Codes' })                                          save anything from your own code
 * Signed-out visitors are asked to sign in first. Files go through Cloud's normal checks and quota. Each file is uploaded straight to storage.
 */
(function () {
  'use strict';
  if (window.PZCCloudSave) return;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let tok = null;
  function toast(msg, kind) { let t = document.getElementById('pzcsToast'); if (!t) { t = document.createElement('div'); t.id = 'pzcsToast'; t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;max-width:92vw;padding:12px 18px;border-radius:12px;font:600 14px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);color:#fff;transition:opacity .3s'; document.body.append(t); } t.textContent = msg; t.style.background = kind === 'err' ? '#b3261e' : kind === 'ok' ? '#1d6b43' : '#1f2937'; t.style.opacity = '1'; clearTimeout(t._t); t._t = setTimeout(() => { t.style.opacity = '0'; }, kind ? 5000 : 2500); }
  async function loggedIn() { try { const s = await (await fetch('/auth/status.php', { credentials: 'same-origin', cache: 'no-store' })).json(); if (s.loggedIn) return true; } catch (_) { } if (window.PZGLoginNudge) PZGLoginNudge.show('default'); else location.href = '/auth/login'; return false; }
  async function api(path, body) {
    if (!tok) tok = (await (await fetch('/cloud/api/tool-csrf.php', { credentials: 'same-origin' })).json()).token;
    const r = await fetch('/cloud/api/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: tok }, body)) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.success === false || j.error) { const e = new Error(j.error || 'Request failed'); e.data = j; throw e; } return j;
  }
  const put = (url, blob, type) => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('PUT', url); if (type) x.setRequestHeader('Content-Type', type); x.onload = () => (x.status < 300 ? res(x.getResponseHeader('ETag')) : rej(new Error('Upload failed (' + x.status + ')'))); x.onerror = () => rej(new Error('Network error during upload')); x.send(blob); });
  async function multipart(fileId, o, blob) {                      // large files go up in parts
    const parts = [];
    for (let n = 1; n <= o.total_parts; n++) {
      let etag = null;
      for (let attempt = 0; !etag; attempt++) {
        try { const url = (await api('sign-parts.php', { file_id: fileId, part_numbers: [n] })).urls[String(n)]; etag = await put(url, blob.slice((n - 1) * o.part_size, Math.min(blob.size, n * o.part_size)), null); if (!etag) throw new Error('Upload failed.'); }
        catch (e) { if (attempt >= 2) throw e; await sleep(1200 * (attempt + 1)); }
      }
      parts.push({ part_number: n, etag });
    }
    await api('complete-multipart.php', { file_id: fileId, parts });
  }
  const blobOf = (c, q) => new Promise((r) => c.toBlob(r, 'image/webp', q));
  async function preview(blob) {
    if (!/^image\/(png|jpe?g|webp|gif|bmp|avif)/.test(blob.type)) return null; try {
      const bmp = await createImageBitmap(blob); let w = 480;
      for (let t = 0; t < 6; t++) {
        const s = Math.min(1, w / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        for (const q of [0.6, 0.5, 0.4, 0.3]) { const b = await blobOf(c, q); if (b && b.type === 'image/webp' && b.size <= 38000) { if (bmp.close) bmp.close(); return b; } } w = Math.round(w * 0.8);
      } if (bmp.close) bmp.close();
    } catch (_) { } return null;
  }
  const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'application/pdf': 'pdf', 'image/svg+xml': 'svg', 'application/zip': 'zip', 'image/gif': 'gif', 'image/avif': 'avif' };
  async function save(items, opts) {
    opts = opts || {}; items = (items || []).filter((x) => x && x.blob && x.blob.size); if (!items.length) return toast('Nothing to save yet.'); if (!(await loggedIn())) return;
    toast('Saving ' + items.length + ' file' + (items.length === 1 ? '' : 's') + ' to your Cloud…');
    try {
      const beside = job && job.dest !== undefined;              // started from the Cloud: save next to the originals
      let path = (opts.folder || 'Tools') + '/' + new Date().toISOString().slice(0, 10), fid;
      if (beside) { fid = job.dest; path = 'beside your originals'; } else fid = (await api('folders.php', { action: 'ensure_paths', paths: [path] })).map[path];
      const base = Date.now(); let done = 0;
      for (let i = 0; i < items.length; i += 20) {
        const batch = items.slice(i, i + 20), pv = await Promise.all(batch.map((x) => preview(x.blob)));
        const res = await api('create-upload.php', { folder_id: fid, files: batch.map((x, k) => ({ name: /\.[a-z0-9]{2,5}$/i.test(x.name) ? x.name : x.name + '.' + (EXT[x.blob.type] || 'bin'), size: x.blob.size, taken_at: new Date(base - (i + k) * 1000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' '), preview_size: pv[k] ? pv[k].size : 0, preview_mime: 'image/webp' })) });
        const ids = [];
        let next = 0;                                                      // several files at once instead of one by one
        const lane = async () => { while (next < res.upload_plan.length) { const p = res.upload_plan[next++], x = batch[p.index]; if (p.original.mode === 'multipart') await multipart(p.file_id, p.original, x.blob); else await put(p.original.upload_url, x.blob, p.original.content_type); if (p.preview && pv[p.index]) await put(p.preview.upload_url, pv[p.index], p.preview.content_type); ids.push(p.file_id); } };
        await Promise.all(Array.from({ length: 5 }, lane));
        if (ids.length) { const f = await api('finalize-upload.php', { file_ids: ids }); done += (f.succeeded || []).length; }
        if ((res.rejected || []).length && !done) { const r = res.rejected[0]; throw new Error(r.reason === 'quota' ? 'Not enough space left in your Cloud.' : r.reason === 'type_not_allowed' ? 'This file type is not allowed.' : 'Some files could not be saved.'); }
      }
      toast(done ? 'Saved ' + done + ' file' + (done === 1 ? '' : 's') + ' to your Cloud (' + path + ').' : 'Nothing was saved.', done ? 'ok' : 'err');
    } catch (e) { toast(e.message || 'Could not save to Cloud.', 'err'); }
  }
  async function collect(sel) {
    const root = document.querySelector(sel); if (!root) return []; let imgs = [...root.querySelectorAll('img')].filter((i) => /^(data:|blob:|https?:)/.test(i.src));
    const checked = [...root.querySelectorAll('input[type=checkbox]:checked')]; if (checked.length) imgs = imgs.filter((i) => { const b = i.closest('div,li,article,tr'); const c = b && b.querySelector('input[type=checkbox]'); return c && c.checked; });
    const out = []; let n = 0; for (const i of imgs) { try { const blob = await (await fetch(i.src)).blob(), b = i.closest('div,li,article,tr'), a = b && b.querySelector('a[download]'); out.push({ blob, name: (a && a.getAttribute('download')) || i.alt || 'page-' + (++n) }); } catch (_) { } } return out;
  }
  function attach(o) {
    const bar = document.querySelector(o.toolbar); if (!bar || bar.querySelector('.pzcs-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pzcs-btn'; b.textContent = o.label || 'Save to Cloud'; b.style.cssText = 'margin-left:8px;padding:8px 14px;border:0;border-radius:10px;background:#2855a0;color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer';
    b.addEventListener('click', async () => { b.disabled = true; try { await save(o.collect ? await o.collect() : await collect(o.results), { folder: o.folder }); } finally { b.disabled = false; } }); bar.append(b);
  }
  /* ---------- photos sent from the Cloud ("Create PDF"): load them in the chosen order, save the result beside them ---------- */
  let job = null;
  const jobId = new URLSearchParams(location.search).get('cloudjob');
  if (jobId && /^[a-z0-9]{8,40}$/.test(jobId)) { try { const j = JSON.parse(localStorage.getItem('pzc_pdfjob_' + jobId)); if (j && Date.now() - j.at < 86400000 && Array.isArray(j.files)) job = j; } catch (_) { } }

  function jobBar(text, back) {
    let bar = document.getElementById('pzcsJob');
    if (!bar) { bar = document.createElement('div'); bar.id = 'pzcsJob'; bar.setAttribute('role', 'status'); bar.style.cssText = 'position:sticky;top:0;z-index:9998;padding:10px 16px;font:14px/1.5 system-ui,sans-serif;background:#fff;color:#17181a;border-bottom:1px solid #d9dbdf;text-align:center'; const main = document.querySelector('main') || document.body; main.parentNode.insertBefore(bar, main); }
    bar.textContent = '';
    bar.append(document.createTextNode(text + ' '));
    if (back !== undefined) { const a = document.createElement('a'); a.href = '/cloud/#/' + (back === null ? 'photos' : 'folders/' + back); a.textContent = 'Open the folder in Cloud'; a.style.color = '#2855a0'; bar.append(a); }
  }
  async function runJob() {
    const input = document.getElementById('fileInput');
    if (!input) return;
    try {
      jobBar('Loading ' + job.files.length + ' photo' + (job.files.length === 1 ? '' : 's') + ' from your Cloud…');
      const urls = new Map();
      for (let i = 0; i < job.files.length; i += 50) (await api('download.php', { file_ids: job.files.slice(i, i + 50).map((f) => f.id), mode: 'view' })).items.forEach((x) => urls.set(x.id, x.url));
      const out = new Array(job.files.length); let next = 0;
      const lane = async () => {
        while (next < job.files.length) {
          const i = next++, f = job.files[i], res = await fetch(urls.get(f.id));
          if (!res.ok) throw new Error('Could not read ' + f.name + '.');
          const blob = await res.blob();
          out[i] = new File([blob], f.name, { type: /^image\//.test(blob.type) ? blob.type : 'image/' + (/\.png$/i.test(f.name) ? 'png' : /\.webp$/i.test(f.name) ? 'webp' : 'jpeg') });
        }
      };
      await Promise.all([lane(), lane(), lane(), lane()]);
      const details = await (await fetch('/cloud/api/file-details.php?id=' + encodeURIComponent(job.files[0].id), { credentials: 'same-origin' })).json();
      if (!details.file) throw new Error(details.error || 'Open your Cloud first, then try again.');
      job.dest = details.file.folder_id;
      const dt = new DataTransfer(); out.forEach((f) => dt.items.add(f));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      const button = document.getElementById('saveCloud'); if (button) button.textContent = 'Save beside originals';
      jobBar('Your photos are loaded in the order you selected. Arrange the pages, create the PDF, then press “Save beside originals”.', job.dest);
    } catch (e) { jobBar(e.message || 'Could not load the photos from your Cloud.', null); }
  }
  if (job) { if (document.readyState === 'complete') setTimeout(runJob, 50); else window.addEventListener('load', () => setTimeout(runJob, 50), { once: true }); }
  window.PZCCloudSave = { save, attach };
})();
