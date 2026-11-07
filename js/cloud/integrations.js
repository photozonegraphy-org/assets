/**
 * PhotoZone Cloud — other cloud services (Google Drive, Dropbox, OneDrive): connect, import, send.
 * File bytes go straight between the browser and the other service and then through Cloud's normal upload pipeline, so quota, safety checks and
 * duplicate handling are the same as any upload and the PHP server never carries file data. Progress, failures and duplicates are saved per file.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h, U = window.PZCUploader;
const api = (p, file, body) => PZC.api('../integrations/' + p + '/' + file, { body: body || {} });
const BASE = () => (PZC.config.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'integrations/';
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const close = (el) => document.querySelectorAll('.pzc-modal-back').forEach((m) => { if (m.contains(el)) m.remove(); });

async function open() {
  let st; try { st = (await PZC.api('../integrations/status.php', { method: 'GET' })).services; } catch (e) { return PZC.toast(e.message, 'err'); }
  const body = h('div', { class: 'pzs-m' }, ...Object.entries(st).map(([p, s]) => h('div', { class: 'pzc-int' }, h('div', { class: 'pzc-int-name' }, h('b', { text: s.name }), h('small', { text: s.connected ? s.label : (s.ready ? 'Not connected' : 'Not available yet') })),
    s.connected ? h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Import', onclick: () => { close(body); importFrom(p, s.name); } }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Disconnect', onclick: async () => { if (await PZC.confirm('Disconnect ' + s.name + '? Files already imported stay in your Cloud.', { title: 'Disconnect?', ok: 'Disconnect' })) { await api(p, 'disconnect.php'); close(body); open(); } } }))
      : h('button', { class: 'pzc-btn pzc-btn-sm' + (s.ready ? ' pzc-btn-primary' : ''), text: 'Connect', disabled: !s.ready, onclick: () => { location.href = BASE() + p + '/connect.php?mode=import'; } }))),
    h('p', { class: 'pzc-hint', text: 'You approve access on the service’s own page. Cloud can only read what you allow, and you can disconnect at any time.' }));
  PZC.modal({ title: 'Connect other services', body, actions: [{ label: 'Close' }] });
}

async function walk(p, folder, out, cap) {
  let cursor = '';
  do {
    const r = await api(p, 'import.php', { action: 'list', folder, cursor });
    for (const it of r.items) { if (out.length >= cap) return; if (it.dir) await walk(p, it.id, out, cap); else if (PZC.categoryOf(it.name)) out.push(it); }
    cursor = r.next;
  } while (cursor && out.length < cap);
}

async function importFrom(p, name) {
  const stack = [{ id: '', name }], sel = new Map(); let cursor = '';
  const crumb = h('div', { class: 'pzc-cs-crumbs' }), list = h('div', { class: 'pzc-int-list' }), more = h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Load more', hidden: true }), count = h('span', { class: 'pzc-hint' });
  const draw = (items, append) => {
    if (!append) list.replaceChildren();
    items.forEach((it) => {
      if (it.dir) list.append(h('button', { type: 'button', class: 'pzc-cs-row', onclick: () => { stack.push({ id: it.id, name: it.name }); load(); } }, h('i', { class: 'pzc-cs-badge', text: 'DIR' }), h('span', { text: it.name })));
      else if (PZC.categoryOf(it.name)) { const cb = h('input', { type: 'checkbox' }); cb.checked = sel.has(it.id); cb.addEventListener('change', () => { cb.checked ? sel.set(it.id, it) : sel.delete(it.id); count.textContent = plural(sel.size, 'file') + ' selected'; }); list.append(h('label', { class: 'pzc-cs-row' }, cb, h('span', { text: it.name }), h('small', { text: PZC.fmtBytes(it.size) }))); }
    });
    if (!list.children.length) list.append(h('p', { class: 'pzc-hint', text: 'Nothing to import here.' }));
  };
  async function load(more2) {
    if (!more2) { cursor = ''; crumb.replaceChildren(...stack.map((s, i) => h('button', { type: 'button', text: s.name, onclick: () => { stack.length = i + 1; load(); } }))); }
    try { const r = await api(p, 'import.php', { action: 'list', folder: stack[stack.length - 1].id, cursor }); cursor = r.next; more.hidden = !cursor; draw(r.items, more2); } catch (e) { PZC.toast(e.message, 'err'); }
  }
  more.addEventListener('click', () => load(true));
  const modalBody = h('div', null, crumb, list, more, count);
  PZC.modal({ title: 'Import from ' + name, wide: true, body: modalBody, actions: [{ label: 'Cancel' },
    { label: 'Import this folder', onClick: async () => { const out = []; await walk(p, stack[stack.length - 1].id, out, 5000); if (!out.length) throw new Error('No supported files in this folder.'); start(p, name, out); } },
    { label: 'Import selected', primary: true, onClick: async () => { if (!sel.size) throw new Error('Tick the files you want first.'); start(p, name, [...sel.values()]); } }] });
  load();
}

async function start(p, name, items) {
  const jobs = []; let already = 0, dups = 0;
  for (let i = 0; i < items.length; i += 500) { const r = await api(p, 'import.php', { action: 'queue', items: items.slice(i, i + 500).map((x) => ({ id: x.id, name: x.name, size: x.size })) }); if (r.queued) jobs.push(r.job_id); already += r.already_imported; dups += r.duplicates; }
  if (!jobs.length) return PZC.toast(already + dups ? 'Everything was already in your Cloud.' : 'Nothing to import.');
  let dest = null; try { const n = 'Imported from ' + name; dest = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths: [n] } })).map[n]; } catch (_) {}
  const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), bad = h('div', { class: 'pzs-out' }), box = h('div', null, h('div', { class: 'pzc-bar' }, fill), txt, bad);
  PZC.modal({ title: 'Importing from ' + name, body: box, actions: [{ label: 'Hide', primary: true }] });
  const total = jobs.length ? items.length - already - dups : 0; let done = 0, failed = 0, tok = (await api(p, 'import.php', { action: 'token' })).access, tokAt = Date.now();
  const paint = () => { fill.style.width = (total ? ((done + failed) / total) * 100 : 100) + '%'; txt.textContent = done + ' of ' + total + ' imported' + (failed ? ' · ' + failed + ' failed' : '') + (already + dups ? ' · ' + (already + dups) + ' skipped (already in Cloud)' : ''); };
  const fetchBlob = async (it) => {
    let r;
    if (p === 'google') r = await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(it.provider_file_id) + '?alt=media', { headers: { Authorization: 'Bearer ' + tok } });
    else if (p === 'dropbox') r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Dropbox-API-Arg': JSON.stringify({ path: it.provider_file_id }) } });
    else r = await fetch(it.dl);
    if (!r.ok) throw new Error('The service refused the download (' + r.status + ').');
    return r.blob();
  };
  const one = async (jobId, it) => {
    try {
      const blob = await fetchBlob(it), file = new File([blob], it.name, { type: blob.type });
      const rej = (await U.enqueue([file], dest)).rejected; const item = U.items[U.items.length - 1];
      if (rej) throw new Error(item.error || 'This file type is not allowed.');
      while (!['done', 'error', 'canceled'].includes(item.status)) await sleep(500);
      if (item.status !== 'done') throw new Error(item.error || 'Upload failed.');
      await api(p, 'import.php', { action: 'mark', job_id: jobId, item_id: it.id, status: 'done', cloud_file_id: item.fileId }); done++;
    } catch (e) { failed++; bad.append(h('div', { class: 'pzs-bad', text: it.name + ' — ' + e.message })); try { await api(p, 'import.php', { action: 'mark', job_id: jobId, item_id: it.id, status: 'failed', error: e.message }); } catch (_) {} }
    paint();
  };
  for (const jobId of jobs) for (;;) {
    if (Date.now() - tokAt > 40 * 60000) { tok = (await api(p, 'import.php', { action: 'token' })).access; tokAt = Date.now(); }
    const r = await api(p, 'import.php', { action: 'next', job_id: jobId, n: 3 }); if (!r.items.length) break;
    await Promise.all(r.items.map((it) => one(jobId, it)));
  }
  PZC.toast('Import finished: ' + done + ' imported' + (failed ? ', ' + failed + ' failed' : ''), failed ? 'err' : 'ok'); paint();
}

/* ---------- send selected files to another service (or this device) ---------- */
async function send(ids) {
  let st; try { st = (await PZC.api('../integrations/status.php', { method: 'GET' })).services; } catch (e) { return PZC.toast(e.message, 'err'); }
  const body = h('div', { class: 'pzs-m' }, ...Object.entries(st).filter(([, s]) => s.connected).map(([p, s]) => h('button', { class: 'pzc-btn', style: 'width:100%', text: 'Send to ' + s.name, onclick: () => { close(body); exportTo(p, s.name, ids); } })),
    h('button', { class: 'pzc-btn', style: 'width:100%', text: 'Download to this device', onclick: () => { close(body); window.PZCDownload && PZC.api('download.php', { body: { file_ids: ids.slice(0, 100), mode: 'download' } }).then((r) => PZCDownload.downloadIndividually(r.items)); } }),
    Object.values(st).some((s) => s.connected) ? null : h('p', { class: 'pzc-hint', text: 'Connect Google Drive, Dropbox or OneDrive in Settings → Import to send files there.' }));
  PZC.modal({ title: 'Send ' + plural(ids.length, 'file') + ' to…', body, actions: [{ label: 'Close' }] });
}
async function exportTo(p, name, ids) {
  const g = await api(p, 'export.php');
  if (g.needs_reconnect) { if (await PZC.confirm('To send files to ' + name + ', Cloud needs your permission to add files there. It can only see the files it creates.', { title: 'Allow adding files?', ok: 'Continue' })) location.href = g.url; return; }
  const dl = await PZC.api('download.php', { body: { file_ids: ids.slice(0, 100), mode: 'download' } }), out = h('div', { class: 'pzs-out' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' });
  PZC.modal({ title: 'Sending to ' + name, body: h('div', null, txt, out), actions: [{ label: 'Hide', primary: true }] });
  let n = 0;
  for (const it of dl.items) {
    try {
      txt.textContent = 'Sending ' + (++n) + ' of ' + dl.items.length + '…'; const blob = await (await fetch(it.url)).blob(), A = { Authorization: 'Bearer ' + g.access };
      if (p === 'google') {
        const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type || 'application/octet-stream' }, A), body: JSON.stringify({ name: it.name }) });
        const loc = init.headers.get('Location'); if (!init.ok || !loc) throw new Error('Google refused the upload.');
        const up = await fetch(loc, { method: 'PUT', body: blob }); if (!up.ok) throw new Error('Upload failed (' + up.status + ').');
      } else if (p === 'dropbox') {
        if (blob.size > 150 * 1048576) throw new Error('Too large to send in one step (limit 150 MB).');
        const up = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': JSON.stringify({ path: '/PhotoZone/' + it.name, mode: 'add', autorename: true }) }, A), body: blob }); if (!up.ok) throw new Error('Upload failed (' + up.status + ').');
      } else {
        const sess = await fetch('https://graph.microsoft.com/v1.0/me/drive/special/approot:/' + encodeURIComponent(it.name) + ':/createUploadSession', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, A), body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'rename' } }) });
        const u = (await sess.json()).uploadUrl; if (!u) throw new Error('OneDrive refused the upload.');
        for (let o = 0; o < blob.size; o += 10485760) { const e = Math.min(blob.size, o + 10485760), r = await fetch(u, { method: 'PUT', headers: { 'Content-Range': 'bytes ' + o + '-' + (e - 1) + '/' + blob.size }, body: blob.slice(o, e) }); if (!r.ok && r.status !== 202) throw new Error('Upload failed (' + r.status + ').'); }
      }
      out.append(h('div', { class: 'pzs-ok', text: 'Sent ' + it.name }));
    } catch (e) { out.append(h('div', { class: 'pzs-bad', text: it.name + ' — ' + e.message })); }
  }
  txt.textContent = 'Done.';
}
window.PZCIntegrations = { open, send, importFrom };
})();
