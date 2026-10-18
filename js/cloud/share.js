/**
 * PhotoZone Cloud — public temporary-share page. Talks only to api/share-public.php; no cookies, no account.
 * Shows previews (never EXIF/GPS), optional password gate, download / ZIP when the owner allowed it.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h, D = window.PZCDownload;
const root = document.getElementById('pzcShareRoot');
const token = document.getElementById('pzcShare').dataset.token;
let unlock = '', items = [], nextOffset = 0, hasMore = false, meta = null, loading = false;
const sel = new Set();
const call = (body) => PZC.api('share-public.php', { body: Object.assign({ token, unlock }, body) });
const gone = (msg) => root.replaceChildren(h('div', { class: 'pzc-empty' }, h('h2', { text: 'Link unavailable' }), h('p', { text: msg || 'This link is invalid or has expired.' })));

function passwordGate(label) {
  const input = h('input', { class: 'pzc-input', type: 'password', placeholder: 'Password', autocomplete: 'off', maxlength: '128' });
  const err = h('p', { class: 'pzc-hint', style: 'color:var(--warn);min-height:1.2em' });
  const go = async () => {
    err.textContent = '';
    try { const r = await call({ action: 'unlock', password: input.value }); unlock = r.unlock; open(); }
    catch (e) { err.textContent = e.message; input.select(); }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  root.replaceChildren(h('div', { class: 'pzc-share-card' }, PZC.icon('lock', 32), h('h2', { text: label || 'Password required' }), h('p', { class: 'pzc-hint', text: 'Enter the password you were given to view these files.' }), input, err,
    h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Unlock', onclick: go })));
  input.focus();
}

async function open() {
  items = []; nextOffset = 0; hasMore = false; sel.clear();
  try {
    const r = await call({ action: 'open', offset: 0 });
    if (r.requires_password) return passwordGate(r.label);
    meta = r; items = r.items; nextOffset = r.next_offset; hasMore = r.has_more;
    draw();
  } catch (e) { gone(e.status === 404 ? null : e.message); }
}

function expiresText() {
  return meta.expires_ts ? 'Link available until ' + PZC.fmtTs(meta.expires_ts) : '';
}
function draw() {
  const grid = h('div', { class: 'pzc-flat-grid d-m', id: 'pzcShareGrid' });
  const sub = PZC.fmtBytes(items.reduce((a, i) => a + i.size_bytes, 0)) + ' shown · ' + meta.total + (meta.total === 1 ? ' item' : ' items') + ' · ' + expiresText()
    + (meta.remaining_downloads != null ? ' · ' + meta.remaining_downloads + ' downloads left' : '');
  const bar = h('div', { class: 'pzc-share-bar' }, h('div', null, h('h1', { text: meta.label || 'Shared with you' }), h('small', { text: sub })));
  if (meta.allow_download) {
    const tools = h('div', { class: 'pzc-row' });
    tools.append(h('button', { class: 'pzc-btn', id: 'pzcShareSel', text: 'Select all', onclick: async () => { try { const all = await ensureIds(); const every = all.every((x) => sel.has(x.id)); all.forEach((x) => (every ? sel.delete(x.id) : sel.add(x.id))); sync(); } catch (e) { PZC.toast(e.message, 'err'); } } }),
      h('button', { class: 'pzc-btn pzc-btn-primary', id: 'pzcShareDl', onclick: downloadSelected }, PZC.icon('download', 16), 'Download'));
    bar.append(tools);
  }
  root.replaceChildren(bar, grid, h('div', { id: 'pzcShareMore', style: 'text-align:center;margin-top:20px' }));
  items.forEach((it) => grid.append(tile(it)));
  sync(); more();
}
function tile(it) {
  const t = h('div', { class: 'pzc-tile' + (it.preview_url ? '' : ' nopreview') + (sel.has(it.id) ? ' sel' : ''), 'data-id': it.id, tabindex: '0', role: 'button', 'aria-label': it.title || it.name });
  if (it.preview_url) { const img = h('img', { class: 'pzc-tile-media', src: it.preview_url, alt: '', loading: 'lazy', decoding: 'async' }); img.addEventListener('load', () => img.classList.add('ok')); t.append(img); }
  else t.append(PZC.extBadge(it));
  t.append(h('div', { class: 'pzc-tile-shade' }), h('div', { class: 'pzc-tile-cap', text: it.title || it.name }));
  if (meta.allow_download) t.append(h('button', { type: 'button', class: 'pzc-tile-check', 'aria-label': 'Select', onclick: (e) => { e.stopPropagation(); toggle(it.id); } }, PZC.icon('check')));
  t.addEventListener('click', () => { if (sel.size) toggle(it.id); else view(it); });
  t.addEventListener('keydown', (e) => { if (e.key === 'Enter') view(it); });
  return t;
}
function toggle(id) { if (sel.has(id)) sel.delete(id); else sel.add(id); sync(); }
function sync() {
  document.querySelectorAll('#pzcShareGrid .pzc-tile').forEach((t) => t.classList.toggle('sel', sel.has(+t.dataset.id)));
  const grid = document.getElementById('pzcShareGrid'); if (grid) grid.classList.toggle('pzc-selecting', sel.size > 0);
  const b = document.getElementById('pzcShareDl'); if (b) b.lastChild.textContent = sel.size ? 'Download ' + sel.size : 'Download all (' + meta.total + ')';
}
function more() {
  const box = document.getElementById('pzcShareMore'); if (!box) return;
  box.replaceChildren(hasMore ? h('button', { class: 'pzc-btn', text: 'Load more', onclick: async () => {
    if (loading) return; loading = true;
    try { const r = await call({ action: 'open', offset: nextOffset }); r.items.forEach((i) => { items.push(i); document.getElementById('pzcShareGrid').append(tile(i)); }); nextOffset = r.next_offset; hasMore = r.has_more; more(); sync(); }
    catch (e) { PZC.toast(e.message, 'err'); } finally { loading = false; }
  } }) : '');
}

/* simple viewer (preview image only — originals are only available through Download) */
function view(it) {
  if (!it.preview_url) return meta.allow_download ? downloadIds([it.id], 'each') : PZC.toast('No preview available for this file.');
  const img = h('img', { src: it.preview_url, alt: it.title || it.name, style: 'max-width:100%;max-height:70vh;display:block;margin:0 auto;border-radius:8px' });
  PZC.modal({ title: it.title || it.name, wide: true, body: h('div', null, img, h('p', { class: 'pzc-hint', style: 'text-align:center', text: PZC.fmtBytes(it.size_bytes) + (meta.allow_download ? '' : ' · view only') })),
    actions: [{ label: 'Close' }].concat(meta.allow_download ? [{ label: 'Download', primary: true, onClick: () => { downloadIds([it.id], 'each'); } }] : []) });
}

async function getItems(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) out.push(...(await call({ action: 'download', file_ids: ids.slice(i, i + 50) })).items);
  return out;
}
async function downloadIds(ids, mode) {
  try {
    if (mode === 'each' || ids.length === 1) { const its = await getItems(ids); await D.downloadIndividually(its); return; }
    const size = Object.fromEntries((await ensureIds()).map((x) => [x.id, x.size])), total = ids.reduce((a, id) => a + (size[id] || 0), 0);
    if (total > (PZC.config.zipMaxBytes || 3.5e9)) return PZC.toast('That is ' + PZC.fmtBytes(total) + ' — too large for one ZIP. Download as separate files instead.', 'err', 7000);
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Choose where to save the file…' }), ctl = new AbortController();
    const m = PZC.modal({ title: 'Building your ZIP', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), onClose: () => ctl.abort(), actions: [{ label: 'Cancel' }] });
    try {
      const r = await D.downloadZip(() => getItems(ids), 'PhotoZone-shared.zip', { signal: ctl.signal, onProgress: (d, t) => { fill.style.width = (t ? (d / t) * 100 : 0) + '%'; txt.textContent = PZC.fmtBytes(d) + ' of ' + PZC.fmtBytes(t || total); } });
      m.close(); PZC.toast('ZIP ready · ' + r.count + ' files', 'ok');
    } catch (e) { m.close(); if (!e.aborted) PZC.toast(e.message, 'err', 7000); }
  } catch (e) { if (!e.aborted) PZC.toast(e.message, 'err', 7000); }
}
let allIds = null;
async function ensureIds() { if (!allIds) allIds = (await call({ action: 'ids' })).ids; return allIds; }
async function downloadSelected() {
  const btn = document.getElementById('pzcShareDl');
  if (btn) btn.disabled = true;
  let ids;
  try { ids = sel.size ? [...sel] : (await ensureIds()).map((x) => x.id); } catch (e) { PZC.toast(e.message, 'err'); if (btn) btn.disabled = false; return; }
  if (btn) btn.disabled = false;
  if (ids.length > 1) {
    const choice = await new Promise((res) => { let d = false; PZC.modal({ title: 'Download ' + ids.length + ' files', body: 'One ZIP is the fastest. “Separate files” downloads them one after another — allow multiple downloads if your browser asks.', onClose: () => { if (!d) res(null); },
      actions: [{ label: 'Separate files', onClick: () => { d = true; res('each'); } }, { label: 'One ZIP', primary: true, onClick: () => { d = true; res('zip'); } }] }); });
    if (!choice) return;
    return downloadIds(ids, choice);
  }
  return downloadIds(ids, 'each');
}

PZC.hydrateIcons();
if (token) open();
})();
