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
    draw(); loadFlags(items);
  } catch (e) { gone(e.status === 404 ? null : e.message); }
}

function expiresText() {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(meta.expires_at || ''); return m ? 'Link available until ' + PZC.fmtDateTime(meta.expires_at) + ' (server time)' : '';
}
function draw() {
  const grid = h('div', { class: 'pzc-flat-grid d-m', id: 'pzcShareGrid' });
  const bar = h('div', { class: 'pzc-share-bar' }, h('div', null, h('h1', { text: meta.label || 'Shared with you' }), h('small', { text: PZC.fmtBytes(items.reduce((a, i) => a + i.size_bytes, 0)) + ' shown · ' + meta.total + (meta.total === 1 ? ' item' : ' items') + ' · ' + expiresText() + (meta.remaining_downloads != null ? ' · ' + meta.remaining_downloads + ' downloads left' : '') })));
  if (meta.allow_download) {
    const tools = h('div', { class: 'pzc-row' });
    tools.append(h('button', { class: 'pzc-btn', id: 'pzcShareSel', text: 'Select all', onclick: selectAll }),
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
  const b = document.getElementById('pzcShareDl'); if (b) b.lastChild.textContent = sel.size ? 'Download ' + sel.size : 'Download all loaded';
}
function more() {
  const box = document.getElementById('pzcShareMore'); if (!box) return;
  box.replaceChildren(hasMore ? h('button', { class: 'pzc-btn', text: 'Load more', onclick: async () => {
    if (loading) return; loading = true;
    try { const r = await call({ action: 'open', offset: nextOffset }); r.items.forEach((i) => { items.push(i); document.getElementById('pzcShareGrid').append(tile(i)); }); loadFlags(r.items); nextOffset = r.next_offset; hasMore = r.has_more; more(); sync(); }
    catch (e) { PZC.toast(e.message, 'err'); } finally { loading = false; }
  } }) : '');
}

/* ---------- open files inside the page: view, play, read, run (the owner can switch this off per link) ---------- */
const callOpen = (body) => PZC.api('share-open.php', { body: Object.assign({ token, unlock }, body) });
let flags = {}, allowOpen = false, vi = -1, vroot = null, vseq = 0;
const RUN_EXT = ['html', 'htm', 'svg', 'js'], IMG = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp'], VID = ['mp4', 'webm', 'mov', 'm4v', 'ogv'], AUD = ['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac', 'opus'];
const extOf = (n) => (String(n).split('.').pop() || '').toLowerCase();
async function loadFlags(list) {
  const need = list.map((i) => i.id).filter((id) => !(id in flags));
  for (let i = 0; i < need.length; i += 100) {
    const part = need.slice(i, i + 100);
    try { const r = await callOpen({ action: 'meta', file_ids: part }); allowOpen = !!r.allow_open; if (!design) applyDesign(r); part.forEach((id) => { flags[id] = r.flags[id] || {}; }); } catch (_) { /* older server: previews only */ }
  }
  document.querySelectorAll('#pzcShareGrid .pzc-tile').forEach((t) => { const f = flags[+t.dataset.id]; t.classList.toggle('pzs-open', !!(allowOpen && f && (f.v || f.t))); });
}
let design = null;
function applyDesign(r) {
  design = r.design || { tpl: 1, accent: '#2855a0' };
  document.body.dataset.tpl = String(design.tpl || 1); document.documentElement.style.setProperty('--accent', design.accent || '#2855a0');
  const top = document.querySelector('.pzc-share-top');
  if (top && +design.has_logo && !top.querySelector('.pzs-logo2')) { const i = h('img', { class: 'pzs-logo2', alt: '', src: (PZC.config.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'og.php?t=' + encodeURIComponent(token) + '&logo=1' }); top.prepend(i); }
  const root = document.getElementById('pzcShareRoot');
  if (root && !root.querySelector('.pzs-by')) root.prepend(h('div', { class: 'pzs-by' }, h('span', { class: 'pzs-av2', text: (r.owner_first || '?').charAt(0).toUpperCase() }), h('b', { text: design.title || (r.owner_first ? r.owner_first + ' shared files with you' : 'Files shared with you') }), design.message ? h('p', { text: design.message }) : null));
  const promo = document.getElementById('pzcPromo'); if (promo) promo.hidden = false;
}
async function textOf(id) { const r = await callOpen({ action: 'text', file_id: id }); const res = await fetch(r.url); if (!res.ok) throw new Error('Could not load the file.'); return res.text(); }
async function runDoc(it, code) {
  const ext = extOf(it.name);
  if (ext === 'svg') return '<!doctype html><meta charset="utf-8"><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#fff">' + code + '</body>';
  if (ext === 'js') return '<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;margin:16px"><pre id="o" style="white-space:pre-wrap"></pre><script>const o=document.getElementById("o");for(const k of ["log","info","warn","error"])console[k]=(...a)=>{o.textContent+=a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" ")+"\\n"};addEventListener("error",e=>{o.textContent+="Error: "+e.message+"\\n"});<\/script><script>' + code.replace(/<\/script/gi, '<\\/script') + '<\/script></body>';
  const doc = new DOMParser().parseFromString(code, 'text/html');
  const pick = (u) => { const n = String(u).split(/[?#]/)[0].split('/').pop().toLowerCase(); return items.find((x) => x.name.toLowerCase() === n && flags[x.id] && flags[x.id].t); };
  for (const l of [...doc.querySelectorAll('link[rel~=stylesheet][href]')]) { if (/^(https?:)?\/\//i.test(l.getAttribute('href'))) continue; const m = pick(l.getAttribute('href')); if (m) { const s = doc.createElement('style'); s.textContent = await textOf(m.id); l.replaceWith(s); } }
  for (const s of [...doc.querySelectorAll('script[src]')]) { if (/^(https?:)?\/\//i.test(s.getAttribute('src'))) continue; const m = pick(s.getAttribute('src')); if (m) { s.removeAttribute('src'); s.textContent = (await textOf(m.id)).replace(/<\/script/gi, '<\\/script'); } }
  return '<!doctype html>' + doc.documentElement.outerHTML;
}
async function runFile(it) {
  try {
    const html = await runDoc(it, await textOf(it.id));
    const frame = h('iframe', { class: 'pzc-runframe', sandbox: 'allow-scripts allow-forms allow-modals allow-popups', src: (PZC.config.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'run.php', title: 'Preview' });
    const onMsg = (e) => { if (e.source === frame.contentWindow && e.data && e.data.pzcRunReady) frame.contentWindow.postMessage({ html }, '*'); };
    window.addEventListener('message', onMsg);
    PZC.modal({ title: 'Running · ' + it.name, wide: true, body: h('div', null, frame, h('p', { class: 'pzc-hint', text: 'Runs in an isolated frame. It cannot see anyone’s account or other files.' })), onClose: () => window.removeEventListener('message', onMsg), actions: [{ label: 'Close', primary: true }] });
  } catch (e) { PZC.toast(e.message, 'err'); }
}
function view(it) {
  const f = flags[it.id];
  if (allowOpen && f && (f.v || f.t)) return openViewer(items.indexOf(it));
  return previewOnly(it);
}
function openViewer(i) {
  vi = i;
  if (!vroot) {
    const title = h('b', { class: 'pzs-t' }), count = h('span', { class: 'pzs-c' }), stage = h('div', { class: 'pzs-stage' });
    const mk = (cls, label, txt, fn) => h('button', { type: 'button', class: cls, 'aria-label': label, onclick: fn }, txt);
    const dl = mk('pzs-btn', 'Download', 'Download', () => downloadIds([items[vi].id], 'each')), run = mk('pzs-btn pzs-run', 'Run this file', '▶ Run', () => runFile(items[vi]));
    vroot = h('div', { class: 'pzs-v', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'pzs-bar' }, title, count, run, dl, mk('pzs-btn', 'Close', '✕', closeViewer)), stage,
      mk('pzs-nav pzs-prev', 'Previous', '‹', () => go(-1)), mk('pzs-nav pzs-next', 'Next', '›', () => go(1)));
    vroot._t = title; vroot._c = count; vroot._s = stage; vroot._run = run; vroot._dl = dl;
    let sx = 0; stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 70 && !(e.target.closest && e.target.closest('.zoom'))) go(dx < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', (e) => { if (!vroot.isConnected || document.querySelector('.pzc-modal')) return; if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
  }
  document.body.append(vroot); document.documentElement.style.overflow = 'hidden'; paint();
}
function closeViewer() { if (vroot) vroot.remove(); document.documentElement.style.overflow = ''; vseq++; }
function go(d) { if (vi + d < 0 || vi + d >= items.length) return; vi += d; paint(); }
async function paint() {
  const it = items[vi], f = flags[it.id] || {}, my = ++vseq, ext = extOf(it.name), stage = vroot._s;
  vroot._t.textContent = it.title || it.name; vroot._c.textContent = (vi + 1) + ' / ' + items.length;
  vroot._run.hidden = true; vroot._dl.hidden = !meta.allow_download;
  stage.replaceChildren(h('div', { class: 'pzs-msg', text: 'Loading…' }));
  try {
    if (f.v && (IMG.includes(ext) || it.file_type === 'image')) {
      const img = h('img', { class: 'pzs-img', alt: it.name, src: it.preview_url || '' }); img.style.filter = 'blur(6px)'; img.style.transition = 'filter .3s'; stage.replaceChildren(img);
      img.addEventListener('click', () => img.classList.toggle('zoom'));
      const key = new Request(location.origin + '/__pzs/' + token + '/' + it.id), cache = window.caches ? await caches.open('pzs-img').catch(() => null) : null;
      const hit = cache ? await cache.match(key) : null;
      if (hit) { img.style.filter = ''; img.src = URL.createObjectURL(await hit.blob()); return; }                      // seen before: instant
      const r = await callOpen({ action: 'view', file_id: it.id }); if (my !== vseq) return;
      const res = await fetch(r.url); if (!res.ok) throw new Error('Could not load the photo.');
      if (cache) { cache.put(key, res.clone()).then(async () => { const ks = await cache.keys(); if (ks.length > 80) await cache.delete(ks[0]); }).catch(() => {}); }
      const u = URL.createObjectURL(await res.blob()); if (my === vseq) { img.onload = () => { img.style.filter = ''; }; img.src = u; }
    } else if (f.v && (VID.includes(ext) || AUD.includes(ext))) {
      const r = await callOpen({ action: 'view', file_id: it.id }); if (my !== vseq) return;
      stage.replaceChildren(h(VID.includes(ext) ? 'video' : 'audio', { class: 'pzs-media', controls: '', autoplay: '', playsinline: '', src: r.url }));
    } else if (f.v && ext === 'pdf') {
      const r = await callOpen({ action: 'view', file_id: it.id }); if (my !== vseq) return;
      if (window.PZCPdfView) PZCPdfView.mount(stage, r.url); else stage.replaceChildren(h('iframe', { class: 'pzs-pdf', src: r.url, title: it.name }));
    } else if (f.t) {
      const code = await textOf(it.id); if (my !== vseq) return;
      const codeEl = h('pre', { class: 'pzs-code' }, code.length > 400000 ? code.slice(0, 400000) + '\n… (shortened — download the file to see all of it)' : code);
      if (!RUN_EXT.includes(ext)) stage.replaceChildren(codeEl);
      else {                                                                                     // pages, SVG and scripts show live — no Run button
        const html = await runDoc(it, code); if (my !== vseq) return;
        const frame = h('iframe', { class: 'pzs-live', sandbox: 'allow-scripts allow-forms allow-modals allow-popups', title: 'Preview', src: (PZC.config.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'run.php' });
        const onMsg = (e) => { if (!frame.isConnected) return window.removeEventListener('message', onMsg); if (e.source === frame.contentWindow && e.data && e.data.pzcRunReady) frame.contentWindow.postMessage({ html }, '*'); };
        window.addEventListener('message', onMsg);
        const bP = h('button', { type: 'button', class: 'on', text: 'Preview' }), bC = h('button', { type: 'button', text: 'Code' });
        bP.onclick = () => { frame.hidden = false; codeEl.hidden = true; bP.className = 'on'; bC.className = ''; }; bC.onclick = () => { frame.hidden = true; codeEl.hidden = false; bC.className = 'on'; bP.className = ''; };
        codeEl.hidden = true; stage.replaceChildren(h('div', { class: 'pzs-toggle' }, bP, bC), frame, codeEl);
      }
    } else stage.replaceChildren(h('div', { class: 'pzs-msg', text: 'No in-page view for this file.' }));
  } catch (e) { if (my === vseq) stage.replaceChildren(h('div', { class: 'pzs-msg', text: e.message })); }
}
async function selectAll() {
  const everything = sel.size >= (meta.total || items.length) && items.every((i) => sel.has(i.id));
  if (everything) { sel.clear(); return sync(); }
  try { const r = await call({ action: 'ids' }); (r.items || r.ids || []).forEach((x) => sel.add(typeof x === 'object' ? x.id : x)); } catch (_) { /* fall back to loaded files */ }
  items.forEach((i) => sel.add(i.id)); sync(); PZC.toast(sel.size + ' selected');
}

/* simple viewer (preview image only — originals are only available through Download) */
function previewOnly(it) {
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
    const total = items.filter((i) => ids.includes(i.id)).reduce((a, i) => a + i.size_bytes, 0);
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Choose where to save the file…' }), ctl = new AbortController();
    const m = PZC.modal({ title: 'Building your ZIP', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), onClose: () => ctl.abort(), actions: [{ label: 'Cancel' }] });
    try {
      const r = await D.downloadZip(() => getItems(ids), 'PhotoZone-shared.zip', { signal: ctl.signal, onProgress: (d, t) => { fill.style.width = (t ? (d / t) * 100 : 0) + '%'; txt.textContent = PZC.fmtBytes(d) + ' of ' + PZC.fmtBytes(t || total); } });
      m.close(); PZC.toast('ZIP ready · ' + r.count + ' files', 'ok');
    } catch (e) { m.close(); if (!e.aborted) PZC.toast(e.message, 'err', 7000); }
  } catch (e) { if (!e.aborted) PZC.toast(e.message, 'err', 7000); }
}
async function downloadSelected() {
  const ids = sel.size ? [...sel] : items.map((i) => i.id);
  if (ids.length > 1) {
    const choice = await new Promise((res) => { let d = false; PZC.modal({ title: 'Download ' + ids.length + ' files', body: 'Get them as one ZIP, or as separate files?', onClose: () => { if (!d) res(null); },
      actions: [{ label: 'Separate files', onClick: () => { d = true; res('each'); } }, { label: 'One ZIP', primary: true, onClick: () => { d = true; res('zip'); } }] }); });
    if (!choice) return;
    return downloadIds(ids, choice);
  }
  return downloadIds(ids, 'each');
}

PZC.hydrateIcons();
if (token) open();
})();
(function () { document.addEventListener('contextmenu', (e) => e.preventDefault(), true); document.addEventListener('keydown', (e) => { const k = (e.key || '').toLowerCase(); if (e.key === 'F12' || (e.ctrlKey && (k === 'u' || (e.shiftKey && ['i', 'j', 'c'].includes(k))))) e.preventDefault(); }); })();
