/**
 * PhotoZone Cloud — Import / Export window (nudge design): this device, Google Drive, Google Photos, Dropbox.
 * Files travel between the browser and the service, then through Cloud's normal upload pipeline, so quota, safety checks and duplicate handling are the same as any upload and PHP carries no file data.
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h, U = window.PZCUploader;
  const api = (p, file, body) => PZC.api('../integrations/' + p + '/' + file, { body: body || {} });
  const BASE = () => (PZC.config.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'integrations/';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const SERVICES = { google: 'Google Drive', gphotos: 'Google Photos', dropbox: 'Dropbox' };

  /* ---------- the nudge-style card ---------- */
  function card(tab, ctx) {
    const ov = h('div', { class: 'pzn-overlay', role: 'presentation' }), box = h('div', { class: 'pzn-card', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
    const body = h('div', { class: 'pzn-body' }), tabs = h('div', { class: 'pzn-tabs', role: 'tablist' });
    const close = () => { ov.classList.remove('in'); document.removeEventListener('keydown', esc, true); setTimeout(() => ov.remove(), 220); };
    const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('.pzc-modal-back')) close(); };      // a window opened on top closes first
    const side = h('aside', { class: 'pzn-visual' }, h('div', { class: 'pzn-logo', text: 'PhotoZone Cloud' }), h('div', { class: 'pzn-perks' }, h('p', { text: 'Move your files, your way' }), h('ul', null, ...['Import from this device, Google Drive, Google Photos and Dropbox', 'Export whole folders or just what you pick', 'Folders and file names stay as they are', 'You approve access on each service’s own page'].map((t) => h('li', { text: t })))));
    box.append(h('button', { class: 'pzn-x', 'aria-label': 'Close', onclick: close, text: '×' }), side, h('div', { class: 'pzn-main' }, tabs, body));
    ov.append(box); ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); }); document.body.append(ov); document.addEventListener('keydown', esc, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('in'); box.focus(); }));
    const set = (t) => { tabs.replaceChildren(...[['import', 'Import'], ['export', 'Export']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === t), class: k === t ? 'on' : '', text: l, onclick: () => set(k) }))); (t === 'import' ? importTab : exportTab)(body, close, ctx || {}); };
    set(tab === 'export' ? 'export' : 'import'); return close;
  }
  const section = (title, ...kids) => h('section', { class: 'pzn-sec' }, h('h4', { text: title }), ...kids);
  const row = (name, sub, ...btns) => h('div', { class: 'pzn-row' }, h('div', { class: 'pzn-rname' }, h('b', { text: name }), sub ? h('small', { text: sub }) : null), h('div', { class: 'pzn-racts' }, ...btns));
  const btn = (t, fn, cls) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (cls ? ' ' + cls : ''), text: t, onclick: fn });
  async function status() { try { return (await PZC.api('../integrations/status.php', { method: 'GET' })).services; } catch (_) { return {}; } }

  /* ---------- Import tab ---------- */
  async function importTab(body, close) {
    body.replaceChildren(h('p', { class: 'pzc-hint', text: 'Loading…' })); const st = await status();
    const svc = (k) => {
      const s = st[k] || {}; return row(SERVICES[k], s.connected ? s.label : (s.ready ? 'Not connected' : 'Not available yet'),
        s.connected ? btn('Import', () => { close(); k === 'gphotos' ? importPhotos() : browse(k, SERVICES[k]); }, 'pzc-btn-primary') : btn('Connect', () => { location.href = BASE() + k + '/connect.php?mode=import'; }, s.ready ? 'pzc-btn-primary' : ''),
        s.connected ? btn('Disconnect', async () => { if (await PZC.confirm('Disconnect ' + SERVICES[k] + '? Files already imported stay in your Cloud.', { title: 'Disconnect?', ok: 'Disconnect' })) { await api(k, 'disconnect.php'); importTab(body, close); } }) : null);
    };
    body.replaceChildren(section('Local', row('This device', 'Photos, videos and whole folders', btn('Choose', () => { close(); window.PZCImportDevice && window.PZCImportDevice(); }, 'pzc-btn-primary'))),
      section('Cloud services', svc('gphotos'), svc('google'), svc('dropbox')), h('p', { class: 'pzc-hint', text: 'More services are on the way. You approve access on each service’s own page and can disconnect at any time.' }));
  }

  /* ---------- Export tab ---------- */
  async function exportTab(body, close, ctx) {
    body.replaceChildren(h('p', { class: 'pzc-hint', text: 'Loading…' })); const st = await status(); let fl = { folders: [], root_files: 0 };
    try { fl = await PZC.api('export-list.php', { method: 'GET' }); } catch (_) { }
    const sel = new Set(), kids = {}; fl.folders.forEach((f) => { (kids[f.parent_id || 0] = kids[f.parent_id || 0] || []).push(f); });
    const nSel = (ctx.ids || []).length; let what = nSel ? 'selected' : 'folders', dest = 'device';
    const tree = h('div', { class: 'pzn-tree' }), count = h('p', { class: 'pzc-hint' });
    const walk = (pid, depth) => (kids[pid] || []).forEach((f) => {
      const cb = h('input', { type: 'checkbox' }); cb.addEventListener('change', () => { cb.checked ? sel.add(f.id) : sel.delete(f.id); count.textContent = sel.size ? plural(sel.size, 'folder') + ' chosen (with everything inside)' : ''; });
      tree.append(h('label', { class: 'pzn-tr', style: 'padding-left:' + (depth * 18 + 8) + 'px' }, cb, h('span', { text: f.name }), h('small', { text: f.n ? plural(+f.n, 'file') : '' }))); walk(f.id, depth + 1);
    });
    walk(0, 0); const rootCb = h('input', { type: 'checkbox' });
    tree.prepend(h('label', { class: 'pzn-tr' }, rootCb, h('span', { text: 'Files not in a folder' }), h('small', { text: fl.root_files ? plural(+fl.root_files, 'file') : '' })));
    const radio = (name, val, label, cur, fn) => h('label', { class: 'pzn-opt' }, h('input', { type: 'radio', name, checked: val === cur, onchange: () => fn(val) }), h('span', { text: label }));
    const treeBox = h('div', { class: 'pzn-treebox' }, tree, count); treeBox.hidden = what !== 'folders';
    const goal = [['device', 'This device (.zip)']].concat(Object.keys(SERVICES).filter((k) => st[k] && st[k].connected).map((k) => [k, SERVICES[k]]));
    const go = btn('Export', async () => { go.disabled = true; try { await runExport({ what, ids: ctx.ids || [], folders: [...sel], root: rootCb.checked, dest, close }); } finally { go.disabled = false; } }, 'pzc-btn-primary');
    body.replaceChildren(section('What to export', nSel ? radio('w', 'selected', 'Selected items (' + nSel + ')', what, (v) => { what = v; treeBox.hidden = true; }) : null, radio('w', 'folders', 'Choose folders', what, (v) => { what = v; treeBox.hidden = false; }), radio('w', 'all', 'Everything in my Cloud', what, (v) => { what = v; treeBox.hidden = true; }), treeBox),
      section('Where to', ...goal.map(([k, l]) => radio('d', k, l, dest, (v) => { dest = v; })), Object.keys(SERVICES).every((k) => st[k] && st[k].connected) ? null : h('p', { class: 'pzc-hint', text: 'Connect a service in the Import tab first.' })), h('div', { class: 'pzn-foot' }, go));
  }

  async function runExport(o) {
    let list; const t = PZC.toast;
    try {
      if (o.what === 'selected') list = await PZC.api('export-list.php', { body: { file_ids: o.ids } });
      else if (o.what === 'all') { const all = (await PZC.api('export-list.php', { method: 'GET' })).folders.filter((f) => !f.parent_id).map((f) => f.id); list = await PZC.api('export-list.php', { body: { folder_ids: all, include_root: 1 } }); }
      else { if (!o.folders.length && !o.root) return t('Choose at least one folder.'); list = await PZC.api('export-list.php', { body: { folder_ids: o.folders, include_root: o.root ? 1 : 0 } }); }
    } catch (e) { return t(e.message, 'err'); }
    const files = list.files; if (!files.length) return t('Nothing to export.');
    let tok = null; if (o.dest !== 'device') { const g = await api(o.dest, 'export.php'); if (g.needs_reconnect) { if (await PZC.confirm('To export to ' + SERVICES[o.dest] + ', Cloud needs your permission to add files there. It can only see what it creates.', { title: 'Allow adding files?', ok: 'Continue' })) location.href = g.url; return; } tok = g.access; }
    o.close();
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Preparing…' }), bad = h('div', { class: 'pzs-out' }); let stop = false;
    const done = PZC.modal({ title: 'Exporting ' + plural(files.length, 'file') + ' (' + PZC.fmtBytes(list.bytes) + ')', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt, bad), actions: [{ label: 'Stop', onClick: () => { stop = true; } }, { label: 'Hide', primary: true }] });
    const urls = new Map(); for (let i = 0; i < files.length; i += 100) { const r = await PZC.api('download.php', { body: { file_ids: files.slice(i, i + 100).map((f) => f.id), mode: 'download' } }); r.items.forEach((x) => urls.set(x.id, x.url)); }
    let n = 0, bytes = 0, fails = 0; const t0 = performance.now();
    const paint = () => { fill.style.width = (n / files.length) * 100 + '%'; const sp = bytes / Math.max(1, (performance.now() - t0) / 1000); txt.textContent = n + ' of ' + files.length + ' · ' + PZC.fmtBytes(sp) + '/s' + (fails ? ' · ' + fails + ' failed' : ''); };
    const fail = (f, e) => { fails++; bad.append(h('div', { class: 'pzs-bad', text: f.name + ' — ' + e.message })); };
    try {
      if (o.dest === 'device') await exportZip(files, urls, () => stop, (f, b) => { n++; bytes += b; paint(); }, fail);
      else await exportCloud(o.dest, tok, files, urls, () => stop, (f, b) => { n++; bytes += b; paint(); }, fail);
    } catch (e) { bad.append(h('div', { class: 'pzs-bad', text: e.message })); }
    txt.textContent = stop ? 'Stopped.' : 'Done: ' + (n - fails) + ' exported' + (fails ? ', ' + fails + ' failed' : '') + '.'; fill.style.width = '100%';
  }
  async function* chunks(resp) { const r = resp.body.getReader(); for (; ;) { const { done, value } = await r.read(); if (done) return; yield value; } }
  async function exportZip(files, urls, stopped, ok, fail) {
    let writer = null, parts = [];
    if (window.showSaveFilePicker) { try { const fh = await window.showSaveFilePicker({ suggestedName: 'PhotoZone-export.zip', types: [{ accept: { 'application/zip': ['.zip'] } }] }); writer = await fh.createWritable(); } catch (e) { if (e.name === 'AbortError') return; } }
    const zw = new PZCDownload.ZipWriter(async (u8) => { if (writer) await writer.write(u8); else parts.push(u8.slice()); }), used = new Set();
    for (const f of files) {
      if (stopped()) break; try {
        const r = await fetch(urls.get(f.id)); if (!r.ok) throw new Error('Could not read the file.'); let p = (f.path ? f.path + '/' : '') + f.name; for (let i = 1; used.has(p); i++) p = (f.path ? f.path + '/' : '') + f.name.replace(/(\.[^.]*)?$/, ' (' + i + ')$1'); used.add(p);
        await zw.addFile(p, chunks(r), new Date(), f.size); ok(f, f.size);
      } catch (e) { fail(f, e); }
    }
    await zw.finish(); if (writer) await writer.close(); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: 'application/zip' })); a.download = 'PhotoZone-export.zip'; document.body.append(a); a.click(); a.remove(); }
  }
  async function exportCloud(p, tok, files, urls, stopped, ok, fail) {
    const A = { Authorization: 'Bearer ' + tok }, dirs = new Map(), photos = []; let idx = 0;
    const ensure = async (path) => {                                                    // Drive: create the folder chain once
      if (!path || p !== 'google') return null; if (dirs.has(path)) return dirs.get(path);
      const parts = path.split('/'), up = await ensure(parts.slice(0, -1).join('/')); const pr = (async () => { const r = await fetch('https://www.googleapis.com/drive/v3/files', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, A), body: JSON.stringify({ name: parts[parts.length - 1], mimeType: 'application/vnd.google-apps.folder', parents: up ? [up] : undefined }) }); return (await r.json()).id; })();
      dirs.set(path, pr); return pr;
    };
    const send = async (f) => {
      const blob = await (await fetch(urls.get(f.id))).blob();
      if (p === 'google') {
        const parent = await ensure(f.path), meta = { name: f.name, parents: parent ? [parent] : undefined };
        const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type || 'application/octet-stream' }, A), body: JSON.stringify(meta) });
        const loc = init.headers.get('Location'); if (!init.ok || !loc) throw new Error('Google refused the upload.'); const up = await fetch(loc, { method: 'PUT', body: blob }); if (!up.ok) throw new Error('Upload failed (' + up.status + ').');
      }
      else if (p === 'dropbox') {
        const path = '/PhotoZone/' + (f.path ? f.path + '/' : '') + f.name;
        if (blob.size <= 150 * 1048576) { const up = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': JSON.stringify({ path, mode: 'add', autorename: true }) }, A), body: blob }); if (!up.ok) throw new Error('Upload failed (' + up.status + ').'); }
        else {
          const CH = 16 * 1048576; let sid = null; for (let o = 0; o < blob.size; o += CH) {
            const end = Math.min(blob.size, o + CH), last = end >= blob.size, arg = sid === null ? {} : { cursor: { session_id: sid, offset: o }, close: false };
            const url = sid === null ? 'start' : last ? 'finish' : 'append_v2'; if (last && sid !== null) { arg.commit = { path, mode: 'add', autorename: true }; delete arg.close; }
            const r = await fetch('https://content.dropboxapi.com/2/files/upload_session/' + url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': JSON.stringify(arg) }, A), body: blob.slice(o, end) }); if (!r.ok) throw new Error('Upload failed (' + r.status + ').'); if (sid === null) sid = (await r.json()).session_id;
          }
        }
      }
      else {
        if (!/^(image|video)\//.test(blob.type || '') && !/\.(jpe?g|png|gif|webp|heic|avif|mp4|mov|webm|m4v)$/i.test(f.name)) throw new Error('Google Photos takes photos and videos only.');
        const up = await fetch('https://photoslibrary.googleapis.com/v1/uploads', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/octet-stream', 'X-Goog-Upload-Content-Type': blob.type || 'image/jpeg', 'X-Goog-Upload-Protocol': 'raw' }, A), body: blob }); if (!up.ok) throw new Error('Upload failed (' + up.status + ').');
        photos.push({ description: '', simpleMediaItem: { fileName: f.name, uploadToken: await up.text() } }); if (photos.length >= 40) await flush();
      }
    };
    const flush = async () => { const batch = photos.splice(0, 50); if (batch.length) await fetch('https://photoslibrary.googleapis.com/v1/mediaItems:batchCreate', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, A), body: JSON.stringify({ newMediaItems: batch }) }); };
    const lane = async () => { while (!stopped() && idx < files.length) { const f = files[idx++]; try { await send(f); ok(f, f.size); } catch (e) { fail(f, e); ok(f, 0); } } };
    await Promise.all(Array.from({ length: p === 'dropbox' ? 3 : 4 }, lane)); if (p === 'gphotos') await flush();     // several files at once: much faster than one by one
  }

  /* ---------- Drive / Dropbox browser ---------- */
  async function browse(p, name) {
    const stack = [{ id: '', name }], sel = new Map(); let cursor = '';
    const crumb = h('div', { class: 'pzc-cs-crumbs' }), list = h('div', { class: 'pzc-int-list' }), more = h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Load more', hidden: true }), count = h('span', { class: 'pzc-hint' });
    const draw = (items, append) => {
      if (!append) list.replaceChildren();
      const files = items.filter((it) => !it.dir && PZC.categoryOf(it.name)); if (!append && files.length) { const all = h('input', { type: 'checkbox' }); all.addEventListener('change', () => list.querySelectorAll('input[data-f]').forEach((c) => { c.checked = all.checked; c.dispatchEvent(new Event('change')); })); list.append(h('label', { class: 'pzc-cs-row' }, all, h('span', { text: 'Select all files here' }))); }
      items.forEach((it) => {
        if (it.dir) list.append(h('button', { type: 'button', class: 'pzc-cs-row', onclick: () => { stack.push({ id: it.id, name: it.name }); load(); } }, h('i', { class: 'pzc-cs-badge', text: 'DIR' }), h('span', { text: it.name })));
        else if (PZC.categoryOf(it.name)) { const cb = h('input', { type: 'checkbox', 'data-f': '1' }); cb.checked = sel.has(it.id); cb.addEventListener('change', () => { cb.checked ? sel.set(it.id, it) : sel.delete(it.id); count.textContent = plural(sel.size, 'file') + ' selected'; }); list.append(h('label', { class: 'pzc-cs-row' }, cb, h('span', { text: it.name }), h('small', { text: PZC.fmtBytes(it.size) }))); }
      });
      if (!list.children.length) list.append(h('p', { class: 'pzc-hint', text: 'Nothing to import here.' }));
    };
    async function load(m) { if (!m) { cursor = ''; crumb.replaceChildren(...(stack.length > 1 ? [h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: '← Back', onclick: () => { stack.pop(); load(); } })] : []), ...stack.map((s, i) => h('button', { type: 'button', text: s.name, onclick: () => { stack.length = i + 1; load(); } }))); } try { const r = await api(p, 'import.php', { action: 'list', folder: stack[stack.length - 1].id, cursor }); cursor = r.next; more.hidden = !cursor; draw(r.items, m); } catch (e) { PZC.toast(e.message, 'err'); } }
    more.addEventListener('click', () => load(true));
    PZC.modal({
      title: 'Import from ' + name, wide: true, body: h('div', null, crumb, list, more, count), actions: [{ label: 'Cancel' },
      { label: 'Import this folder', onClick: () => scanFolder(p, name, stack[stack.length - 1].id) },
      { label: 'Import selected', primary: true, onClick: async () => { if (!sel.size) throw new Error('Tick the files you want first.'); await start(p, name, [...sel.values()]); } }]
    });
    load();
  }
  async function scanFolder(p, name, folder) {                                   // the server walks the whole folder tree in short slices; the browser only shows progress
    const txt = h('p', { class: 'pzc-hint', text: 'Scanning…' }); PZC.modal({ title: 'Scanning ' + name, body: txt, actions: [{ label: 'Hide', primary: true }] });
    let jobId = 0, stack = null, found = 0, skipped = 0, unsup = 0; const jobs = [];
    for (; ;) { const r = await api(p, 'import.php', { action: 'queue_folder', folder, stack, job_id: jobId }); jobId = r.job_id; stack = r.stack; found += r.queued; skipped += r.already_imported + r.duplicates; unsup += r.unsupported || 0; txt.textContent = found + ' to import' + (skipped ? ' · ' + skipped + ' already in your Cloud' : '') + (unsup ? ' · ' + unsup + ' unsupported file types skipped' : '') + (r.done ? '' : ' · still scanning…'); if (r.done) break; }
    if (!found) { txt.textContent = skipped ? 'Nothing new: ' + skipped + ' file' + (skipped === 1 ? ' is' : 's are') + ' already in your Cloud.' + (unsup ? ' ' + unsup + ' unsupported types skipped.' : '') : unsup ? 'This folder only has file types Cloud does not accept (' + unsup + ').' : 'This folder has no files.'; return; }
    await transfer(p, name, jobId, found, (skipped ? skipped + ' already in your Cloud' : '') + (skipped && unsup ? ' · ' : '') + (unsup ? unsup + ' unsupported skipped' : ''));
  }
  async function start(p, name, items) {
    let jobId = 0, found = 0; for (let i = 0; i < items.length; i += 500) { const r = await api(p, 'import.php', { action: 'queue', job_id: jobId, items: items.slice(i, i + 500).map((x) => ({ id: x.id, name: x.name, size: x.size })) }); jobId = r.job_id; found += r.queued; }
    if (!found) return PZC.toast(items.length ? 'Nothing new to import (already in your Cloud, or file types Cloud does not accept).' : 'Nothing selected.'); await transfer(p, name, jobId, found);
  }
  async function transfer(p, name, jobId, total, note) {
    let dest = null; try { const n = 'Imported from ' + name; dest = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths: [n] } })).map[n]; } catch (_) { }
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), bad = h('div', { class: 'pzs-out' }); PZC.modal({ title: 'Importing from ' + name, body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt, bad), actions: [{ label: 'Hide', primary: true }] });
    let done = 0, failed = 0, tok = (await api(p, 'import.php', { action: 'token' })).access, tokAt = Date.now();
    const paint = () => { fill.style.width = ((done + failed) / total) * 100 + '%'; txt.textContent = done + ' of ' + total + ' imported' + (failed ? ' · ' + failed + ' failed' : '') + (note ? ' · ' + note : ''); };
    const fetchBlob = async (it) => {
      const r = p === 'google' ? await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(it.provider_file_id) + '?alt=media', { headers: { Authorization: 'Bearer ' + tok } })
        : await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Dropbox-API-Arg': JSON.stringify({ path: it.provider_file_id }) } }); if (!r.ok) throw new Error('The service refused the download (' + r.status + ').'); return r.blob();
    };
    const one = async (it) => {
      try {
        const blob = await fetchBlob(it), file = new File([blob], it.name, { type: blob.type }); const rej = (await U.enqueue([file], dest)).rejected, item = U.items[U.items.length - 1]; if (rej) throw new Error(item.error || 'This file type is not allowed.');
        while (!['done', 'error', 'canceled'].includes(item.status)) await sleep(500); if (item.status !== 'done') throw new Error(item.error || 'Upload failed.'); await api(p, 'import.php', { action: 'mark', job_id: jobId, item_id: it.id, status: 'done', cloud_file_id: item.fileId }); done++;
      }
      catch (e) { failed++; bad.append(h('div', { class: 'pzs-bad', text: it.name + ' — ' + e.message })); try { await api(p, 'import.php', { action: 'mark', job_id: jobId, item_id: it.id, status: 'failed', error: e.message }); } catch (_) { } } paint();
    };
    for (; ;) { if (Date.now() - tokAt > 40 * 60000) { tok = (await api(p, 'import.php', { action: 'token' })).access; tokAt = Date.now(); } const r = await api(p, 'import.php', { action: 'next', job_id: jobId, n: 8 }); if (!r.items.length) break; await Promise.all(r.items.map(one)); }
    PZC.toast('Import finished: ' + done + ' of ' + total + ' imported' + (failed ? ', ' + failed + ' failed' : ''), failed ? 'err' : 'ok'); if (window.PZCLog) PZCLog('import', done + ' of ' + total + ' files imported from ' + name); paint();
  }
  async function importPhotos() {                                                  // Google Photos: pick inside Google's own screen, then the pictures come across
    const s = await api('gphotos', 'import.php', { action: 'picker_start' }); window.open(s.uri, '_blank', 'noopener');
    const txt = h('p', { class: 'pzc-hint', text: 'Choose your photos in the Google Photos window, then come back here…' }), fill = h('div', { class: 'pzc-bar-fill' });
    PZC.modal({ title: 'Import from Google Photos', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), actions: [{ label: 'Hide', primary: true }] });
    for (let i = 0; i < 200; i++) { await sleep(s.interval * 1000); if ((await api('gphotos', 'import.php', { action: 'picker_poll', session: s.session })).ready) break; }
    const items = []; let cursor = ''; do { const r = await api('gphotos', 'import.php', { action: 'picker_items', session: s.session, cursor }); items.push(...r.items); cursor = r.next; } while (cursor && items.length < 5000);
    if (!items.length) { txt.textContent = 'No photos were chosen.'; return; }
    let dest = null; try { dest = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths: ['Imported from Google Photos'] } })).map['Imported from Google Photos']; } catch (_) { }
    const tok = (await api('gphotos', 'import.php', { action: 'token' })).access; let n = 0, bad = 0, idx = 0;
    const lane = async () => { while (idx < items.length) { const it = items[idx++]; try { const r = await fetch(it.dl + (it.video ? '=dv' : '=d'), { headers: { Authorization: 'Bearer ' + tok } }); if (!r.ok) throw new Error('refused'); const b = await r.blob(); await U.enqueue([new File([b], it.name, { type: b.type })], dest); n++; } catch (_) { bad++; } fill.style.width = ((n + bad) / items.length) * 100 + '%'; txt.textContent = n + ' of ' + items.length + ' added to your uploads' + (bad ? ' · ' + bad + ' failed' : ''); } };
    await Promise.all([lane(), lane(), lane(), lane(), lane()]);
  }
  /* files made on this device (for example a compressed copy) -> Google Drive, Dropbox or Google Photos */
  async function sendFiles(list) {
    const st = await status(), ready = Object.keys(SERVICES).filter((k) => st[k] && st[k].connected);
    if (!ready.length) { if (await PZC.confirm('Connect Google Drive, Dropbox or Google Photos first.', { title: 'No cloud connected', ok: 'Connect' })) card('import'); return; }
    const pick = h('select', { class: 'pzc-select', style: 'width:100%' }, ready.map((k) => h('option', { value: k, text: SERVICES[k] })));
    const dest = await new Promise((res) => PZC.modal({ title: 'Send ' + plural(list.length, 'file') + ' to', body: pick, onClose: () => res(null), actions: [{ label: 'Cancel' }, { label: 'Send', primary: true, onClick: () => res(pick.value) }] }));
    if (!dest) return;
    const g = await api(dest, 'export.php');
    if (g.needs_reconnect) { if (await PZC.confirm('To send files to ' + SERVICES[dest] + ', Cloud needs your permission to add files there. It can only see what it creates.', { title: 'Allow adding files?', ok: 'Continue' })) location.href = g.url; return; }
    const urls = new Map(list.map((f, i) => [i, URL.createObjectURL(f)])), items = list.map((f, i) => ({ id: i, name: f.name, size: f.size, path: '' }));
    let ok = 0, problem = '';
    PZC.toast('Sending to ' + SERVICES[dest] + '…');
    try { await exportCloud(dest, g.access, items, urls, () => false, (f, b) => { if (b) ok++; }, (f, e) => { problem = e.message; }); }
    catch (e) { problem = e.message; }
    urls.forEach((u) => URL.revokeObjectURL(u));
    PZC.toast(problem ? 'Could not send everything: ' + problem : plural(ok, 'file') + ' sent to ' + SERVICES[dest], problem ? 'err' : 'ok');
  }
  window.PZCIntegrations = { hub: card, open: () => card('import'), send: (ids) => card('export', { ids }), sendFiles };
})();
