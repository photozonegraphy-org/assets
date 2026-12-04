/**
 * PhotoZone Cloud — client gallery page (what your clients see). No account needed.
 * Browse, react with emojis, comment, choose favourites, submit the selection, download when the photographer allows it.
 * Every permission is also enforced on the server; this file only hides what is switched off.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h, D = window.PZCDownload;
const root = document.getElementById('pzcGal'), token = root.dataset.token;
const vid = (() => { let v = null; try { v = localStorage.getItem('pzc_vid'); } catch (_) {} if (!/^[a-f0-9]{32}$/.test(v || '')) { v = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('pzc_vid', v); } catch (_) {} } return v; })();
let unlock = '', meta = null, items = [], byId = new Map(), nextOffset = 0, hasMore = false, loading = false, mine = new Set(), grid = null, counter = null, cur = -1, lbRoot = null, ctl = null, allIds = null;
let filter = '', generation = 0, cols = [], playing = false, slideTimer = 0;
const call = (body) => PZC.api('gallery-public.php', { body: Object.assign({ token, visitor: vid, unlock }, body) });
const act = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { PZC.toast(e.message || 'Something went wrong.', 'err'); } };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const gone = (title, msg) => PZC.fill(root, h('div', { class: 'pzc-empty' }, h('h2', { text: title }), h('p', { text: msg })));
const brand = (c) => { if (c && /^#[0-9a-f]{6}$/i.test(c)) { document.documentElement.style.setProperty('--accent', c); document.documentElement.style.setProperty('--accent-ink', c); document.documentElement.style.setProperty('--accent-tint-2', c + '26'); } };

async function open() {
  try {
    const r = await call({ action: 'open', offset: 0 });
    if (r.requires_password) { brand(r.brand_color); return gate(r.title); }
    if (r.requires_name) { look(r.theme, r.brand_color); return signIn(r); }
    meta = r.meta; items = r.items; items.forEach((i) => byId.set(i.id, i)); nextOffset = r.next_offset; hasMore = r.has_more; mine = new Set(meta.my_selected);
    document.title = meta.title + ' · PhotoZone'; look(design().theme, meta.brand_color); draw();
    if (design().protect) document.addEventListener('contextmenu', (e) => { if (e.target.closest('.pzg, .pzg-lb')) e.preventDefault(); });
  } catch (e) { gone(e.status === 410 ? 'This gallery has expired' : 'This gallery is not available', e.message); }
}
function gate(title) {
  const input = h('input', { class: 'pzc-input', type: 'password', placeholder: 'Password', maxlength: '128', autocomplete: 'off' }), err = h('p', { class: 'pzc-hint', style: 'color:var(--warn);min-height:1.2em' });
  const go = async () => { err.textContent = ''; try { unlock = (await call({ action: 'unlock', password: input.value })).unlock; open(); } catch (e) { err.textContent = e.message; input.select(); } };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  PZC.fill(root, h('div', { class: 'pzc-share-card' }, PZC.icon('lock', 32), h('h2', { text: title || 'Private gallery' }), h('p', { class: 'pzc-hint', text: 'Enter the password your photographer gave you.' }), input, err, h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Open gallery', onclick: go })));
  input.focus();
}

function signIn(r) {
  const name = h('input', { class: 'pzc-input', maxlength: '80', placeholder: 'Your name', autocomplete: 'name' }), email = r.ask_email ? h('input', { class: 'pzc-input', type: 'email', maxlength: '160', placeholder: 'Your email', autocomplete: 'email' }) : null;
  const err = h('p', { class: 'pzc-hint', style: 'color:var(--warn);min-height:1.2em' });
  const go = async () => { err.textContent = ''; try { await call({ action: 'identify', name: name.value, email: email ? email.value : '' }); open(); } catch (e) { err.textContent = e.message; } };
  [name, email].forEach((x) => x && x.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
  PZC.fill(root, h('div', { class: 'pzc-share-card' }, h('h2', { text: r.title }), h('p', { class: 'pzc-hint', text: 'Your photographer asks who is viewing. They will see what you write here.' }), name, email, err, h('button', { class: 'pzc-btn pzc-btn-primary', text: 'View gallery', onclick: go })));
  name.focus();
}

/* ---------------- page ---------------- */
const design = () => meta.design || {};
function look(theme, color) {
  const r = document.documentElement;
  if (theme === 'light' || theme === 'sand') r.dataset.pzcTheme = 'light'; else if (theme === 'dark') r.dataset.pzcTheme = 'dark'; else delete r.dataset.pzcTheme;
  document.body.classList.toggle('pzg-sand', theme === 'sand');
  brand(color);
}
const daysLeft = () => (meta.expires_ts ? Math.ceil((meta.expires_ts - Date.now() / 1000) / 86400) : null);

function header() {
  const d = design(), left = daysLeft();
  const sub = [d.subtitle, meta.owner && !d.studio ? 'By ' + meta.owner : '', plural(meta.total, 'photo')].filter(Boolean).join(' · ');
  const words = h('div', { class: 'pzg-words' }, d.studio ? h('p', { class: 'pzg-studio', text: d.studio }) : null, h('h1', { text: meta.title }), h('p', { class: 'pzg-sub', text: sub }));
  const hasCover = d.cover !== 'none' && meta.cover_url;
  const head = h('header', { class: 'pzg-head' + (hasCover ? ' cover ' + d.cover : '') });
  if (hasCover) {
    head.append(h('img', { class: 'pzg-cover', src: meta.cover_url, alt: '', draggable: 'false', style: 'object-position:center ' + d.cover_pos }), words);
    if (d.cover === 'full') words.append(h('button', { type: 'button', class: 'pzg-enter', text: 'View photos', onclick: () => document.getElementById('pzgTop').scrollIntoView({ behavior: 'smooth' }) }));
  } else head.append(words);
  const intro = h('div', { class: 'pzg-intro' }, meta.message ? h('p', { class: 'pzg-msg', text: meta.message }) : null,
    left !== null && left <= 30 ? h('p', { class: 'pzg-left', text: '* ' + (left <= 1 ? 'This gallery closes today.' : 'This gallery is available for ' + left + ' more days.') }) : null,
    meta.submitted ? h('p', { class: 'pzg-done', text: '✓ ' + (meta.thank_you || 'Your selection has been sent to your photographer. Thank you!') }) : null);
  return [head, intro];
}

function toolbar() {
  const d = design(), tabs = h('div', { class: 'pzg-tabs', role: 'tablist' });
  const tab = (key, label) => h('button', { type: 'button', class: 'pzg-tab' + (filter === key ? ' on' : ''), text: label, onclick: act(() => setFilter(key)) });
  const list = [['', 'All']];
  (d.sections || []).forEach((x, n) => list.push(['s' + n, x.name]));
  if (d.filters) { if (meta.allow.select) list.push(['chosen', 'My choices']); if (meta.allow.favorite) list.push(['liked', 'Liked']); if (meta.allow.comment) list.push(['noted', 'Commented']); }
  if (list.length > 1) tabs.append(...list.map(([k, l]) => tab(k, l)));
  counter = h('span', { class: 'pzc-gcount' });
  const tools = h('div', { class: 'pzg-tools' });
  if (d.slideshow) tools.append(h('button', { type: 'button', class: 'pzc-btn', onclick: () => { if (!items.length) return; view(0); play(true); } }, 'Slideshow'));
  if (d.share) tools.append(h('button', { type: 'button', class: 'pzc-btn', onclick: act(share) }, 'Share'));
  if (meta.allow.download) tools.append(h('button', { type: 'button', class: 'pzc-btn', onclick: (e) => PZC.menu(e.currentTarget, [{ label: 'Download my choices', icon: 'download', onClick: () => downloadFlow('selected') }, { label: 'Download everything', icon: 'zip', onClick: () => downloadFlow('all') }]) }, PZC.icon('download', 16), 'Download'));
  if (meta.allow.select) tools.append(counter, h('button', { type: 'button', class: 'pzc-btn pzc-btn-primary', id: 'pzcSubmitSel', onclick: act(submitSelection) }, PZC.icon('check', 16), 'Send my choices'));
  return h('nav', { class: 'pzg-bar', id: 'pzgTop' }, tabs, tools);
}
async function share() {
  const url = location.href;
  if (navigator.share) { try { await navigator.share({ title: meta.title, url }); } catch (_) {} return; }
  await PZC.copyText(url); PZC.toast('Link copied', 'ok');
}
function footer() {
  const d = design(), links = [];
  if (d.website) links.push(h('a', { href: d.website, target: '_blank', rel: 'noopener nofollow', text: d.website.replace(/^https?:\/\//, '').replace(/\/$/, '') }));
  if (d.email) links.push(h('a', { href: 'mailto:' + d.email, text: d.email }));
  return h('footer', { class: 'pzg-foot' }, d.studio ? h('b', { text: d.studio }) : null, d.footer ? h('p', { text: d.footer }) : null, links.length ? h('p', { class: 'pzg-links' }, links) : null,
    d.powered ? h('small', { text: 'Gallery by PhotoZone Graphy' }) : null);
}
function draw() {
  const d = design();
  root.className = 'pzg layout-' + d.layout + ' size-' + d.size + ' gap-' + d.gap + ' corners-' + d.corners + ' font-' + d.font + ' align-' + d.align + (d.protect ? ' protect' : '');
  grid = h('div', { class: 'pzg-grid' });
  PZC.fill(root, header(), toolbar(), grid, h('div', { id: 'pzcGMore', class: 'pzg-more' }), footer());
  cols = []; place(items); counts(); more();
}
/* Masonry keeps the photographer's order: each photo goes to the column that is shortest so far. */
function columnCount() { const w = grid.clientWidth || window.innerWidth, min = { s: 170, m: 250, l: 360 }[design().size] || 250; return Math.max(w < 520 ? 2 : 1, Math.floor(w / min)); }
function place(list) {
  if (design().layout !== 'masonry') { list.forEach((i) => grid.append(tile(i))); }
  else {
    if (!cols.length) { cols = Array.from({ length: columnCount() }, () => ({ el: h('div', { class: 'pzg-col' }), h: 0 })); PZC.fill(grid, cols.map((c) => c.el)); }
    list.forEach((i) => { const c = cols.reduce((a, b) => (b.h < a.h ? b : a)); c.el.append(tile(i)); c.h += 1 / ratio(i); });
  }
  if (!items.length) PZC.fill(grid, h('p', { class: 'pzg-empty', text: filter ? 'Nothing here yet.' : 'No photos yet.' }));
}
let resizeTimer = 0;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (grid && meta && design().layout === 'masonry' && cols.length !== columnCount()) { cols = []; PZC.fill(grid); place(items); } }, 200); });
async function setFilter(key) {
  filter = key; const gen = ++generation;
  const r = await call({ action: 'open', offset: 0, filter });
  if (gen !== generation) return;
  items = r.items; byId = new Map(items.map((i) => [i.id, i])); nextOffset = r.next_offset; hasMore = r.has_more; cols = [];
  draw(); document.getElementById('pzgTop').scrollIntoView();
}
function counts() {
  if (!counter) return;
  counter.textContent = mine.size + (meta.selection_limit ? ' of ' + meta.selection_limit : '') + ' chosen';
  const b = document.getElementById('pzcSubmitSel'); if (b) b.disabled = meta.submitted || !mine.size;
}
function reactTotal(i) { return Object.values(i.reactions || {}).reduce((a, r) => a + r.n, 0); }
const ratio = (i) => (i.width && i.height ? Math.min(3, Math.max(0.4, i.width / i.height)) : 1.4);
function tile(i) {
  const d = design(), r = ratio(i);
  const t = h('figure', { class: 'pzg-tile' + (mine.has(i.id) ? ' sel' : ''), tabindex: '0', role: 'button', 'aria-label': i.title || i.name, 'data-id': i.id, style: d.layout === 'rows' ? '--r:' + r.toFixed(3) : '' });
  const box = h('div', { class: 'pzg-pic', style: d.layout === 'grid' ? '' : 'aspect-ratio:' + r.toFixed(3) });
  if (i.preview_url) { const img = h('img', { src: i.preview_url, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }); img.addEventListener('load', () => img.classList.add('ok')); box.append(img); } else box.append(h('span', { class: 'pzg-file', text: i.name }));
  if (meta.allow.select) box.append(h('button', { type: 'button', class: 'pzg-check', 'aria-label': 'Choose this photo', 'aria-pressed': mine.has(i.id) ? 'true' : 'false', onclick: (e) => { e.stopPropagation(); toggleSelect(i); } }, PZC.icon('check', 16)));
  const info = [reactTotal(i) ? '♥ ' + reactTotal(i) : '', i.comments ? plural(i.comments, 'note') : '', i.file_type === 'video' ? 'Video' : ''].filter(Boolean).join(' · ');
  if (info) box.append(h('span', { class: 'pzg-info', text: info }));
  t.append(box);
  if (d.show_names) t.append(h('figcaption', { text: i.title || i.name }));
  t.addEventListener('click', () => view(items.indexOf(i)));
  t.addEventListener('keydown', (e) => { if (e.key === 'Enter') view(items.indexOf(i)); });
  i._el = t; return t;
}
const refreshTile = (i) => { if (i._el) { const n = tile(i); i._el.replaceWith(n); } };
function more() {
  const box = document.getElementById('pzcGMore'); if (!box) return;
  PZC.fill(box, hasMore ? h('button', { class: 'pzc-btn', text: 'Show more photos', onclick: act(loadMore) }) : null);
  if (hasMore && 'IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); act(loadMore)(); } }, { rootMargin: '900px' }); io.observe(box); }
}
async function loadMore() {
  if (loading || !hasMore) return; loading = true; const gen = generation;
  try {
    const r = await call({ action: 'open', offset: nextOffset, filter }); if (gen !== generation) return;
    r.items.forEach((i) => { items.push(i); byId.set(i.id, i); }); place(r.items); nextOffset = r.next_offset; hasMore = r.has_more; more();
  } finally { loading = false; }
}

/* ---------------- choosing + submitting ---------------- */
const toggleSelect = act(async (i) => {
  if (meta.submitted) return PZC.toast('Your selection was already submitted.');
  const on = !mine.has(i.id);
  if (on && meta.selection_limit && mine.size >= meta.selection_limit) return PZC.toast('You can choose up to ' + meta.selection_limit + ' photos.', 'err');
  if (on) mine.add(i.id); else mine.delete(i.id);
  counts(); refreshTile(i); syncLb();
  try { await call({ action: 'select', file_id: i.id, on }); } catch (e) { if (on) mine.delete(i.id); else mine.add(i.id); counts(); refreshTile(i); syncLb(); throw e; }
});
async function submitSelection() {
  const note = h('textarea', { class: 'pzc-textarea', maxlength: '1000', placeholder: 'Anything your photographer should know? (optional)' });
  PZC.modal({ title: 'Send your choices?', body: h('div', null, h('p', { class: 'pzc-hint', text: 'You are sending ' + plural(mine.size, 'photo') + '. You cannot change this unless your photographer reopens the gallery.' }), note),
    actions: [{ label: 'Cancel' }, { label: 'Send', primary: true, onClick: async () => { await call({ action: 'submit', note: note.value }); meta.submitted = true; closeLb(); cols = []; draw(); PZC.toast('Sent. Thank you!', 'ok'); } }] });
}

/* ---------------- viewer ---------------- */
let lbBar = null, lbStage = null, lbTitle = null;
function view(idx) {
  if (idx < 0) return; cur = idx;
  if (!lbRoot) {
    lbStage = h('div', { class: 'pzc-lb-mediabox' }); lbTitle = h('div', { class: 'pzc-lb-title' }); lbBar = h('div', { class: 'pzc-gactions' });
    lbRoot = h('div', { class: 'pzc-lb pzc-glb pzg-lb' + (design().protect ? ' protect' : ''), role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'pzc-lb-main' },
      h('div', { class: 'pzc-lb-bar' }, h('button', { class: 'pzc-icon-btn', 'aria-label': 'Close', onclick: closeLb }, PZC.icon('x')), lbTitle, design().slideshow ? h('button', { type: 'button', class: 'pzg-play', text: 'Play', onclick: () => play(!playing) }) : null),
      h('div', { class: 'pzc-lb-stage' }, h('button', { class: 'pzc-lb-nav prev', 'aria-label': 'Previous', onclick: () => go(-1) }, PZC.icon('chevL', 24)), lbStage, design().watermark ? h('div', { class: 'pzg-water', 'aria-hidden': 'true', text: design().watermark }) : null, h('button', { class: 'pzc-lb-nav next', 'aria-label': 'Next', onclick: () => go(1) }, PZC.icon('chevR', 24))), lbBar));
    document.body.append(lbRoot); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key, true);
  }
  show();
}
function key(e) { if (document.querySelector('.pzc-modal-back') || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'Escape') closeLb(); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); }
function play(on) {
  playing = on && !!lbRoot; clearTimeout(slideTimer);
  const b = lbRoot && lbRoot.querySelector('.pzg-play'); if (b) b.textContent = playing ? 'Pause' : 'Play';
  if (playing) slideTimer = setTimeout(async () => { if (!playing) return; if (cur >= items.length - 1 && !hasMore) cur = -1; await go(1); play(true); }, (design().slide_seconds || 4) * 1000);
}
function closeLb() { playing = false; clearTimeout(slideTimer); if (ctl) { ctl.destroy(); ctl = null; } if (lbRoot) { lbRoot.remove(); lbRoot = null; document.body.style.overflow = ''; document.removeEventListener('keydown', key, true); } }
async function go(d) { const n = cur + d; if (n < 0) return; if (n >= items.length && hasMore) await loadMore(); if (n >= items.length) return; cur = n; show(); }
const urlFor = async (i) => (await call({ action: 'view', file_id: i.id })).url;
function show() {
  const i = items[cur]; if (ctl) { ctl.destroy(); ctl = null; }
  lbTitle.textContent = design().show_names ? i.title || i.name : (cur + 1) + ' of ' + (filter ? items.length : meta.total);
  lbRoot.querySelector('.prev').hidden = cur === 0; lbRoot.querySelector('.next').hidden = cur >= items.length - 1 && !hasMore;
  if (i.file_type === 'video' && i.can_view) ctl = PZCViewer.video(lbStage, { getUrl: () => urlFor(i), poster: i.preview_url, prefs: { autoplay: true, endAction: 'loop' }, onNext: () => go(1) });
  else ctl = PZCViewer.image(lbStage, { previewUrl: i.preview_url, alt: i.name, cacheKey: i.can_view ? 'g' + i.id : null, getUrl: () => (i.can_view ? urlFor(i) : Promise.reject(new Error('preview only'))), onNav: go, onSwipeDown: closeLb });
  barFor(i);
  const nx = items[cur + 1]; if (nx && nx.can_view && nx.file_type === 'image') setTimeout(() => PZCViewer.prefetch('g' + nx.id, () => urlFor(nx)), 800);
}
function barFor(i) {
  const kids = [];
  if (meta.allow.favorite) meta.emojis.forEach((em) => { const r = (i.reactions || {})[em]; kids.push(h('button', { type: 'button', class: 'pzc-emo' + (r && r.mine ? ' on' : ''), 'aria-label': 'React ' + em, onclick: act(() => react(i, em)) }, em, r && r.n ? h('small', { text: String(r.n) }) : null)); });
  if (meta.allow.select) kids.push(h('button', { type: 'button', class: 'pzc-btn' + (mine.has(i.id) ? ' pzc-btn-primary' : ''), onclick: () => toggleSelect(i) }, PZC.icon('check', 16), mine.has(i.id) ? 'Chosen' : 'Choose'));
  if (meta.allow.comment) kids.push(h('button', { type: 'button', class: 'pzc-btn', onclick: act(() => comments(i)) }, PZC.icon('info', 16), i.comments ? plural(i.comments, 'comment') : 'Comment'));
  if (meta.allow.download) kids.push(h('button', { type: 'button', class: 'pzc-btn', onclick: act(() => downloadIds([i.id], 'each')) }, PZC.icon('download', 16), 'Download'));
  PZC.fill(lbBar, kids);
}
const syncLb = () => { if (lbRoot && items[cur]) barFor(items[cur]); };
async function react(i, em) {
  const r = (i.reactions = i.reactions && !Array.isArray(i.reactions) ? i.reactions : {}); const on = !(r[em] && r[em].mine);
  r[em] = { n: Math.max(0, ((r[em] && r[em].n) || 0) + (on ? 1 : -1)), mine: on }; if (!r[em].n) delete r[em];
  barFor(i); refreshTile(i);
  try { await call({ action: 'react', file_id: i.id, emoji: em, on }); } catch (e) { r[em] = { n: Math.max(0, ((r[em] && r[em].n) || 0) + (on ? -1 : 1)), mine: !on }; barFor(i); throw e; }
}
async function comments(i) {
  const list = h('div', { class: 'pzc-comments' }), body = h('textarea', { class: 'pzc-textarea', maxlength: '1000', placeholder: 'Write a note about this photo…' });
  let nm = meta.visitor_name || ''; try { nm = nm || localStorage.getItem('pzc_vname') || ''; } catch (_) {}
  const name = h('input', { class: 'pzc-input', maxlength: '60', placeholder: 'Your name', value: nm });
  const paint = async () => { const r = await call({ action: 'comments', file_id: i.id }); PZC.fill(list, r.comments.length ? r.comments.map((c) => h('div', { class: 'pzc-cmt' }, h('b', { text: c.mine ? 'You' : c.name }), h('small', { text: ' · ' + PZC.fmtTs(c.ts) }), h('p', { text: c.body }))) : h('p', { class: 'pzc-hint', text: 'No comments yet — be the first.' })); list.scrollTop = list.scrollHeight; };
  play(false);
  PZC.modal({ title: 'Comments · ' + (i.title || i.name), body: h('div', null, list, h('label', { class: 'pzc-label', text: 'Your name' }), name, h('label', { class: 'pzc-label', text: 'Comment' }), body),
    actions: [{ label: 'Close' }, { label: 'Post comment', primary: true, onClick: async () => {
      await call({ action: 'comment', file_id: i.id, name: name.value, body: body.value }); try { localStorage.setItem('pzc_vname', name.value); } catch (_) {}
      body.value = ''; i.comments = (i.comments || 0) + 1; barFor(i); refreshTile(i); await paint(); return false; } }] });
  await paint();
}

/* ---------------- downloads (every id comes from the server, never from what is scrolled into view) ---------------- */
async function allItems() { if (!allIds) allIds = (await call({ action: 'ids' })).ids; return allIds; }
async function getItems(ids, mode) { const out = []; for (let k = 0; k < ids.length; k += 50) out.push(...(await call({ action: 'download', file_ids: ids.slice(k, k + 50), mode })).items); return out; }
async function downloadFlow(which) {
  const ids = which === 'selected' ? [...mine] : (await allItems()).map((x) => x.id);
  if (!ids.length) return PZC.toast(which === 'selected' ? 'Choose some photos first.' : 'Nothing to download.');
  if (ids.length === 1) return downloadIds(ids, 'each');
  const choice = await new Promise((res) => { let d = false; const acts = [{ label: 'Separate files', onClick: () => { d = true; res('each'); } }]; if (meta.allow.zip) acts.push({ label: 'One ZIP', primary: true, onClick: () => { d = true; res('zip'); } });
    PZC.modal({ title: 'Download ' + plural(ids.length, 'photo'), body: meta.allow.zip ? 'One ZIP is the fastest. “Separate files” downloads them one after another — allow multiple downloads if your browser asks.' : 'The photos download one after another. Allow multiple downloads if your browser asks.', onClose: () => { if (!d) res(null); }, actions: acts }); });
  if (choice) await downloadIds(ids, choice);
}
async function downloadIds(ids, mode) {
  if (mode === 'each') { const its = await getItems(ids, 'each'); PZC.toast('Downloading ' + plural(its.length, 'file') + '…'); return D.downloadIndividually(its); }
  const meters = (await allItems()), size = Object.fromEntries(meters.map((x) => [x.id, x.size]));
  const total = ids.reduce((a, id) => a + (size[id] || 0), 0);
  const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Choose where to save the file…' }), ctlr = new AbortController();
  const m = PZC.modal({ title: 'Building your ZIP', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), onClose: () => ctlr.abort(), actions: [{ label: 'Cancel' }] });
  try { const r = await D.downloadZip(() => getItems(ids, 'zip'), (meta.title || 'gallery').replace(/[^\w -]+/g, '') + '.zip', { signal: ctlr.signal, onProgress: (d, t) => { fill.style.width = (t ? (d / t) * 100 : 0) + '%'; txt.textContent = PZC.fmtBytes(d) + ' of ' + PZC.fmtBytes(t || total); } }); m.close(true); PZC.toast('ZIP ready · ' + plural(r.count, 'file'), 'ok'); }
  catch (e) { m.close(true); if (!e.aborted) PZC.toast(e.message, 'err', 7000); }
}

PZC.hydrateIcons();
if (token) open();
})();
