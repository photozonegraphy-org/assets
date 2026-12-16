/* PhotoZone Transfer - the send app (send, transfers, requests, received, settings). */
(function () {
  'use strict';
  const P = PZT, { h, $, $$, clear, icon, fmtBytes, fmtDate, timeLeft, ago, plural, api, toast, modal, menu, copyText, confirmBox, debounce } = P;
  const root = $('#pztApp');
  const PAGE = 20;                                // files shown per page while composing
  let B = null;                                   // boot data: limits, brand, folders, usage
  let up = null;                                  // the running uploader
  let poll = null;                                // the live refresh timer of the page that is open
  const star = (t) => h('p', { class: 'pzt-star' }, '* ' + t);
  const plan = () => B.limits;
  const field = (label, input, hint) => h('label', { class: 'pzt-field' }, h('span', { class: 'pzt-label' }, label), input, hint ? h('span', { class: 'pzt-hint' }, hint) : null);
  const statusOf = (t) => ((t.status === 'active' || t.status === 'revoked') && t.expires_at && P.utc(t.expires_at) < Date.now() ? 'expired' : t.status);
  const pill = (s) => h('span', { class: 'pzt-pill ' + s }, { active: 'Active', expired: 'Expired', draft: 'Draft', blocked: 'Removed', revoked: 'Turned off' }[s] || s);
  const dayChoices = () => { const m = plan().days, base = [1, 3, 7, 14, 21, 30, 45, 60].filter((d) => d < m); base.push(m); return base; };
  const dayLabel = (d) => (d === 1 ? '1 day' : d + ' days');
  const upgradeNote = (msg) => modal({ title: 'Upgrade for more', body: h('div', null, h('p', { class: 'pzt-p' }, msg), h('p', { class: 'pzt-p' }, 'Pro and Max give you larger transfers, longer links, passwords, your own logo and banner, recovery of expired files and more.')), actions: [{ label: 'Not now' }, { label: 'See plans', primary: true, onClick: async () => { location.href = P.cfg.membership; return false; } }] });
  let pollFn = null;
  const pollNow = () => { if (pollFn && !document.hidden) pollFn().catch(() => {}); };
  function startPoll(fn, ms) { stopPoll(); pollFn = fn; poll = setInterval(pollNow, ms || 5000); }
  function stopPoll() { if (poll) { clearInterval(poll); poll = null; } pollFn = null; }
  document.addEventListener('visibilitychange', pollNow); addEventListener('focus', pollNow); addEventListener('online', pollNow);

  /* ---------- shell and router ---------- */
  async function init() {
    try { B = await api('boot'); } catch (e) { clear(root).append(h('div', { class: 'pzt-empty' }, h('p', null, e.message))); return; }
    clear(root);
    const nav = [['#/', 'Send', 'send'], ['#/transfers', 'Transfers', 'folder'], ['#/requests', 'Requests', 'inbox'], ['#/received', 'Received', 'download'], ['#/settings', 'Settings', 'sliders']];
    const side = h('aside', { class: 'pzt-side', 'aria-label': 'Transfer menu' },
      h('a', { class: 'pzt-sbrand', href: '#/' }, h('span', { class: 'pzt-sbadge' }, icon('send', 18)), h('span', null, h('b', null, 'Transfer'), h('small', null, 'PhotoZone Graphy'))),
      h('a', { class: 'pzt-newbtn', href: '#/', 'data-nav': '#/' }, icon('plus', 17), 'New transfer'),
      h('nav', { class: 'pzt-nav', 'aria-label': 'Transfer' }, nav.slice(1).map(([href, label, ic]) => h('a', { href, 'data-nav': href }, icon(ic, 18), h('span', null, label)))),
      h('div', { class: 'pzt-lim', id: 'pztUsage' }));
    root.append(h('div', { class: 'pzt-shell' }, side, h('main', { class: 'pzt-main', id: 'pztMain' })));
    usage(); addEventListener('hashchange', route); route();
  }
  function ring(pct, big, small, tone) {
    const r = 26, c = 2 * Math.PI * r, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('width', 64); s.setAttribute('height', 64); s.setAttribute('class', 'pzt-ringsvg'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<circle cx="32" cy="32" r="' + r + '" class="t"/><circle cx="32" cy="32" r="' + r + '" class="v ' + (tone || '') + '" stroke-dasharray="' + (c * Math.min(100, pct) / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/>';
    return h('div', { class: 'pzt-ring', role: 'img', 'aria-label': big + ' ' + small }, s, h('div', null, h('b', null, big), h('span', null, small)));
  }
  function usage() {
    const u = $('#pztUsage'); if (!u) return; clear(u);
    const L = plan(), lim = L.month_bytes, tone = (p) => (p >= 100 ? 'bad' : p > 85 ? 'warn' : '');
    u.append(h('div', { class: 'pzt-limh' }, 'Your limits'));
    if (lim === null) u.append(ring(0, fmtBytes(B.used_month), 'Sent this month'));
    else { const pct = Math.min(100, (B.used_month / lim) * 100); u.append(ring(pct, Math.round(pct) + '%', fmtBytes(B.used_month) + ' of ' + fmtBytes(lim), tone(pct))); }
    if (L.active_links) { const pa = Math.min(100, ((B.active || 0) / L.active_links) * 100); u.append(ring(pa, (B.active || 0) + '/' + L.active_links, 'Active links', tone(pa))); }
    u.append(h('p', { class: 'pzt-limn' }, 'Up to ' + (L.bytes === null ? 'no limit' : fmtBytes(L.bytes)) + ' per transfer. Links last up to ' + dayLabel(L.days) + '.'));
  }
  function route() {
    stopPoll();
    const hs = location.hash.replace(/^#/, '') || '/', seg = hs.split('/').filter(Boolean);
    $$('.pzt-nav a, .pzt-newbtn').forEach((a) => a.classList.toggle('on', (a.dataset.nav === '#/' && !seg.length) || (seg.length && a.dataset.nav === '#/' + (seg[0] === 't' ? 'transfers' : seg[0] === 'c' ? 'requests' : seg[0]))));
    const main = clear($('#pztMain')); window.scrollTo(0, 0);
    const go = { '': vSend, transfers: vList, requests: vList, received: vReceived, settings: vSettings, t: vDetail, c: vDetail }[seg[0] || ''] || vSend;
    Promise.resolve(go(main, seg)).catch((e) => main.append(h('div', { class: 'pzt-empty' }, h('p', null, e.message))));
  }
  async function refreshBoot() { try { B = await api('boot'); usage(); } catch (e) { /* ignore */ } }

  /* ---------- files helpers ---------- */
  async function readDrop(dt) {
    const out = [];
    const walk = async (entry, path) => {
      if (entry.isFile) { const f = await new Promise((res) => entry.file(res, () => res(null))); if (f) out.push({ file: f, dir: path }); }
      else if (entry.isDirectory) {
        const rd = entry.createReader(), np = path ? path + '/' + entry.name : entry.name; let batch;
        do { batch = await new Promise((res) => rd.readEntries(res, () => res([]))); for (const e of batch) await walk(e, np); } while (batch.length);
      }
    };
    const items = Array.from(dt.items || []).map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
    if (items.length) { for (const e of items) await walk(e, ''); } else for (const f of dt.files) out.push({ file: f, dir: '' });
    return out;
  }
  const fromInput = (inp) => Array.from(inp.files).map((f) => { const rp = f.webkitRelativePath || ''; return { file: f, dir: rp.includes('/') ? rp.slice(0, rp.lastIndexOf('/')) : '' }; });
  const thumbEl = (f, size) => f.thumb ? h('img', { class: 'pzt-th', src: f.thumb, alt: '', loading: 'lazy', width: size || 40, height: size || 40 }) : h('span', { class: 'pzt-th ic' }, icon(P.kindIcon(f.kind), 20));
  const blockedExt = (n) => B.blocked.includes((n.split('.').pop() || '').toLowerCase());
  const kindName = (n) => P.kindOf(n) || ((/\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(n)) ? 'audio' : 'file');

  /* Previews of the files being added: made in the browser, two at a time, only for the page that is showing. */
  const pvQ = []; let pvBusy = 0;
  function preview(it, holder) {
    if (it.pv) { holder.replaceChildren(h('img', { class: 'pzt-th', src: it.pv, alt: '' })); return; }
    if (it.pv === null || it.t !== 'file' || !P.kindOf(it.name)) return;
    pvQ.push({ it, holder }); pump();
  }
  function pump() {
    while (pvBusy < 2 && pvQ.length) {
      const { it, holder } = pvQ.shift(); if (it.pv !== undefined || it.gone) continue; pvBusy++;
      P.makeThumb(it.file, P.kindOf(it.name), B.thumb_max).then((r) => { it.pv = r && r.blob ? URL.createObjectURL(r.blob) : null; if (it.pv && holder.isConnected) holder.replaceChildren(h('img', { class: 'pzt-th', src: it.pv, alt: '' })); }).catch(() => { it.pv = null; }).finally(() => { pvBusy--; pump(); });
    }
  }
  function pager(total, page, go) {
    const pages = Math.ceil(total / PAGE); if (pages <= 1) return null;
    return h('div', { class: 'pzt-pager' }, h('button', { type: 'button', class: 'pzt-btn pzt-sm', disabled: page === 0, onclick: () => go(page - 1) }, icon('left', 15), 'Previous'),
      h('span', { class: 'pzt-muted' }, 'Page ' + (page + 1) + ' of ' + pages), h('button', { type: 'button', class: 'pzt-btn pzt-sm', disabled: page >= pages - 1, onclick: () => go(page + 1) }, 'Next', icon('right', 15)));
  }

  /* ---------- other services (Google Drive, Dropbox, Google Photos) use the connection made in Cloud ---------- */
  async function toolCloudFetch(path,options){
 const {cloudFetch}=await import(location.origin+'/cloud/tool-access.js?v=1');
 return cloudFetch(path,options);
}
  async function ext(p, action, data) {
    let r; try { r = await toolCloudFetch('/cloud/integrations/' + p + '/import.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action, csrf_token: P.cfg.csrf }, data || {})) }); } catch (e) { throw e.name==='TypeError'?new Error('Could not reach the service.'):e; }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not reach the service.'); return j;
  }
  async function extBlob(it, token) {
    let r;
    if (it.prov === 'google') r = await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(it.id) + '?alt=media', { headers: { Authorization: 'Bearer ' + token } });
    else if (it.prov === 'dropbox') r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Dropbox-API-Arg': JSON.stringify({ path: it.id }) } });
    else r = await fetch(it.dl + (it.video ? '=dv' : '=d'), { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) throw new Error('The service refused "' + it.name + '".');
    const b = await r.blob(); return new File([b], it.name, { type: b.type });
  }
  function extPicker(p, done) {
    const info = B.sources[p], sel = new Map();
    if (!info.connected) return modal({ title: 'Add from ' + info.name, body: h('div', null, h('p', { class: 'pzt-p' }, info.name + ' is not connected yet. You connect it once in PhotoZone Cloud, and it works here too.'), star('Nothing is copied into Cloud when you only connect it.')), actions: [{ label: 'Close' }, { label: 'Open Cloud settings', primary: true, onClick: async () => { window.open(P.cfg.cloudUrl + '#/settings', '_blank', 'noopener'); return false; } }] });
    if (p === 'gphotos') return photosPicker(info, done);
    const crumbs = [{ id: '', name: info.name }]; let cursor = '';
    const list = h('div', { class: 'pzt-xlist' }), cr = h('div', { class: 'pzt-crumbs' }), more = h('button', { type: 'button', class: 'pzt-btn', hidden: true }, 'Load more'), count = h('span', { class: 'pzt-muted' });
    const allBtn = h('button', { type: 'button', class: 'pzt-btn pzt-sm' }, 'Select all in this folder');
    let shown = [];
    async function load(append) {
      if (!append) { cursor = ''; clear(list); shown = []; }
      clear(cr); crumbs.forEach((c, i) => { cr.append(i ? ' / ' : '', h('button', { type: 'button', class: 'pzt-link', onclick: () => { crumbs.length = i + 1; load(); } }, c.name)); });
      let r; try { r = await ext(p, 'list', { folder: crumbs[crumbs.length - 1].id, cursor }); } catch (e) { return toast(e.message, 'err'); }
      cursor = r.next || ''; more.hidden = !cursor;
      r.items.forEach((x) => {
        if (x.dir) return list.append(h('button', { type: 'button', class: 'pzt-xrow', onclick: () => { crumbs.push({ id: x.id, name: x.name }); load(); } }, icon('folder', 18), h('span', { class: 'n' }, x.name), icon('right', 15)));
        if (blockedExt(x.name)) return;
        shown.push(x);
        const cb = h('input', { type: 'checkbox', checked: sel.has(x.id), onchange: () => { cb.checked ? sel.set(x.id, { t: 'ext', prov: p, id: x.id, name: x.name, size: x.size || 0 }) : sel.delete(x.id); count.textContent = sel.size + ' selected'; } });
        list.append(h('label', { class: 'pzt-xrow' }, cb, icon(P.kindIcon(kindName(x.name)), 18), h('span', { class: 'n' }, x.name), h('span', { class: 'pzt-muted' }, fmtBytes(x.size))));
        x.cb = cb;
      });
      if (!list.children.length) list.append(h('p', { class: 'pzt-muted pzt-pad' }, 'Nothing to send here.'));
    }
    allBtn.onclick = () => { shown.forEach((x) => { if (x.cb) { x.cb.checked = true; sel.set(x.id, { t: 'ext', prov: p, id: x.id, name: x.name, size: x.size || 0 }); } }); count.textContent = sel.size + ' selected'; };
    more.onclick = () => load(true);
    modal({ title: 'Add from ' + info.name, wide: true, body: h('div', null, h('div', { class: 'pzt-xhead' }, cr, allBtn), list, h('div', { class: 'pzt-center' }, more), count, star('The files are downloaded to your device first and then sent, so keep this page open.')),
      actions: [{ label: 'Cancel' }, { label: 'Add files', primary: true, onClick: async () => { if (!sel.size) { toast('Choose at least one file.', 'err'); return false; } done(Array.from(sel.values())); } }] });
    load();
  }
  async function photosPicker(info, done) {
    const status = h('p', { class: 'pzt-p' }, 'Opening Google Photos…');
    const m = modal({ title: 'Add from Google Photos', body: h('div', null, status, star('You choose the photos inside Google\'s own window. Nothing else is shared.')), actions: [{ label: 'Cancel' }] });
    try {
      const s = await ext('gphotos', 'picker_start'); window.open(s.uri, '_blank', 'noopener');
      status.textContent = 'Choose your photos in the Google window, then come back here.';
      for (let i = 0; i < 200; i++) {
        await new Promise((r) => setTimeout(r, Math.max(2, s.interval || 3) * 1000)); if (!document.body.contains(m.el)) return;
        const r = await ext('gphotos', 'picker_poll', { session: s.session });
        if (r.ready) {
          const items = []; let cur = '';
          do { const pg = await ext('gphotos', 'picker_items', { session: s.session, cursor: cur }); pg.items.forEach((x) => items.push({ t: 'ext', prov: 'gphotos', id: x.id, name: x.name, size: 0, dl: x.dl, video: x.video })); cur = pg.next; } while (cur && items.length < 500);
          m.close(); if (items.length) done(items); else toast('No photos were chosen.', 'err'); return;
        }
      }
      status.textContent = 'This took too long. Please try again.';
    } catch (e) { status.textContent = e.message; }
  }

  /* ---------- SEND (the composer) ---------- */
  function vSend(main) {
    if (up && up.running) return progressView(main);
    const L = plan(), D = B.brand.defaults || {};
    const S = { items: [], rec: [], page: 0 };
    const o = { title: '', message: '', days: Math.min(L.days, D.days || L.days), password: '', max: '', req: false, cloud: D.allow_cloud !== false, strip: !!D.strip_exif, folder: 0 };
    const list = h('div', { class: 'pzt-flist' }), pg = h('div'), sum = h('div', { class: 'pzt-sum' }), sendBtn = h('button', { type: 'button', class: 'pzt-btn pzt-primary pzt-lg', disabled: true }, icon('send', 18), 'Send');
    const filesIn = h('input', { type: 'file', multiple: true, hidden: true }), dirIn = h('input', { type: 'file', multiple: true, webkitdirectory: true, hidden: true });
    const totalBytes = () => S.items.reduce((a, f) => a + (f.t === 'file' ? f.file.size : f.size || 0), 0);
    function remove(it) { it.gone = true; if (it.pv) URL.revokeObjectURL(it.pv); S.items.splice(S.items.indexOf(it), 1); draw(); }
    function draw() {
      clear(list); clear(pg); clear(sum);
      const tot = totalBytes(), cap = L.bytes, over = cap !== null && tot > cap, n = S.items.length;
      if (S.page > 0 && S.page * PAGE >= n) S.page = Math.max(0, Math.ceil(n / PAGE) - 1);
      S.items.slice(S.page * PAGE, S.page * PAGE + PAGE).forEach((it) => {
        const bad = it.t === 'file' && blockedExt(it.name), holder = h('span', { class: 'pzt-th ic' }, icon(P.kindIcon(kindName(it.name)), 18));
        if (it.t === 'cloud') holder.replaceChildren(thumbEl(it)); else preview(it, holder);
        list.append(h('div', { class: 'pzt-frow' + (bad ? ' bad' : '') }, holder, h('span', { class: 'pzt-fn' }, (it.dir ? it.dir + '/' : '') + it.name, it.t === 'cloud' ? h('em', { class: 'pzt-tag' }, 'From Cloud') : it.t === 'ext' ? h('em', { class: 'pzt-tag' }, B.sources[it.prov].name) : null),
          h('span', { class: 'pzt-fs' }, bad ? 'Not allowed' : it.size || (it.t === 'file' && it.file.size) ? fmtBytes(it.t === 'file' ? it.file.size : it.size) : ''),
          h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Remove ' + it.name, onclick: () => remove(it) }, icon('x', 16))));
      });
      const pgr = pager(n, S.page, (p) => { S.page = p; draw(); }); if (pgr) pg.append(pgr);
      if (n) sum.append(h('div', { class: 'pzt-sum-r' }, h('b', null, plural(n, 'file')), h('span', null, fmtBytes(tot) + (cap !== null ? ' of ' + fmtBytes(cap) : '')), h('button', { type: 'button', class: 'pzt-link', onclick: () => { S.items.forEach((x) => { x.gone = true; if (x.pv) URL.revokeObjectURL(x.pv); }); S.items = []; draw(); } }, 'Clear all')),
        cap !== null ? h('div', { class: 'pzt-bar sm' + (over ? ' bad' : tot / cap > 0.9 ? ' warn' : '') }, h('i', { style: { width: Math.min(100, (tot / cap) * 100) + '%' } })) : null,
        over ? h('p', { class: 'pzt-err' }, 'This is more than your plan allows for one transfer (' + fmtBytes(cap) + '). Remove some files' + (L.plan === 'max' ? '.' : ' or upgrade.')) : null);
      const bad = S.items.some((f) => f.t === 'file' && blockedExt(f.name));
      sendBtn.disabled = !n || over || bad;
      if (bad) sum.append(h('p', { class: 'pzt-err' }, 'Remove the files marked "Not allowed". Programs and scripts cannot be sent.'));
    }
    const addFiles = (arr) => { arr.filter((x) => x.file).forEach((x) => S.items.push({ t: 'file', file: x.file, dir: x.dir, name: x.file.name })); S.page = Math.max(0, Math.ceil(S.items.length / PAGE) - 1); draw(); };
    filesIn.onchange = () => { addFiles(fromInput(filesIn)); filesIn.value = ''; }; dirIn.onchange = () => { addFiles(fromInput(dirIn)); dirIn.value = ''; };
    const sourceBtn = (p, label) => B.sources[p] ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => extPicker(p, (sel) => { const have = new Set(S.items.filter((x) => x.t === 'ext').map((x) => x.prov + x.id)); sel.forEach((s) => { if (!have.has(s.prov + s.id)) S.items.push(s); }); draw(); }) }, (P.brandIcon || (() => null))(p, 17), label) : null;
    const drop = h('div', { class: 'pzt-drop', tabindex: 0, role: 'button', 'aria-label': 'Add files', onclick: (e) => { if (!e.target.closest('button')) filesIn.click(); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); filesIn.click(); } } },
      h('span', { class: 'pzt-drop-ic' }, icon('upload', 28)), h('h2', null, 'Drop files or a folder here'), h('p', null, 'Photos, videos, RAW files, documents. Up to ' + (L.bytes === null ? 'any size' : fmtBytes(L.bytes)) + ' in one transfer.'),
      h('div', { class: 'pzt-drop-btns' }, h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => filesIn.click() }, icon('plus', 16), 'Add files'), h('button', { type: 'button', class: 'pzt-btn', onclick: () => dirIn.click() }, icon('folder', 16), 'Add folder'),
        L.cloud_pick && B.has_cloud ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => cloudPicker((sel) => { const have = new Set(S.items.filter((x) => x.t === 'cloud').map((p) => p.id)); sel.forEach((s) => { if (!have.has(s.id)) S.items.push(Object.assign({ t: 'cloud' }, s)); }); draw(); }) }, icon('cloud', 16), 'PhotoZone Cloud') : null),
      L.cloud_pick ? h('div', { class: 'pzt-drop-btns sec' }, sourceBtn('google', 'Google Drive'), sourceBtn('dropbox', 'Dropbox'), sourceBtn('gphotos', 'Google Photos')) : null, filesIn, dirIn);
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', async (e) => addFiles(await readDrop(e.dataTransfer)));
    document.onpaste = (e) => { if (location.hash && location.hash !== '#/') return; const fs = Array.from(e.clipboardData && e.clipboardData.files || []); if (fs.length) addFiles(fs.map((f) => ({ file: f, dir: '' }))); };

    /* options */
    const title = h('input', { class: 'pzt-input', maxlength: 160, placeholder: 'Wedding photos, final edit', oninput: () => (o.title = title.value) });
    const msg = h('textarea', { class: 'pzt-input', rows: 3, maxlength: L.message_chars, placeholder: 'Add a message for the receiver (optional)', oninput: () => { o.message = msg.value; cnt.textContent = msg.value.length + ' / ' + L.message_chars; } });
    const cnt = h('span', { class: 'pzt-hint r' }, '0 / ' + L.message_chars);
    const chips = h('div', { class: 'pzt-chips' }), recIn = h('input', { class: 'pzt-chip-in', type: 'email', placeholder: 'name@example.com', 'aria-label': 'Receiver email', autocomplete: 'off' });
    const drawChips = () => { $$('.pzt-chip', chips).forEach((c) => c.remove()); S.rec.forEach((e, i) => chips.insertBefore(h('span', { class: 'pzt-chip' }, e, h('button', { type: 'button', 'aria-label': 'Remove ' + e, onclick: () => { S.rec.splice(i, 1); drawChips(); } }, icon('x', 12))), recIn)); recIn.placeholder = S.rec.length ? '' : 'name@example.com'; };
    const addRec = () => { const v = recIn.value.trim().replace(/,$/, ''); if (!v) return; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toast('That email address does not look right.', 'err'); if (S.rec.length >= L.recipients) return toast('Your plan allows up to ' + L.recipients + ' emails per transfer.', 'err'); if (!S.rec.includes(v.toLowerCase())) S.rec.push(v.toLowerCase()); recIn.value = ''; drawChips(); };
    recIn.addEventListener('keydown', (e) => { if (['Enter', ',', ' '].includes(e.key) && recIn.value.trim()) { e.preventDefault(); addRec(); } else if (e.key === 'Backspace' && !recIn.value && S.rec.length) { S.rec.pop(); drawChips(); } });
    recIn.addEventListener('blur', addRec); chips.append(recIn); chips.addEventListener('click', () => recIn.focus());
    const days = h('select', { class: 'pzt-input', onchange: () => (o.days = Number(days.value)) }, dayChoices().map((d) => h('option', { value: d, selected: d === o.days }, dayLabel(d))));
    const pw = h('input', { class: 'pzt-input', type: 'password', autocomplete: 'new-password', placeholder: 'No password', disabled: !L.password, oninput: () => (o.password = pw.value) });
    const max = h('input', { class: 'pzt-input', type: 'number', min: 1, placeholder: 'Unlimited', disabled: !L.download_limit, oninput: () => (o.max = max.value) });
    const chk = (label, key, hint) => h('label', { class: 'pzt-check' }, h('input', { type: 'checkbox', checked: !!o[key], onchange: (e) => (o[key] = e.target.checked) }), h('span', null, label, hint ? h('em', null, hint) : null));
    const folderSel = L.folders && B.folders.length ? h('select', { class: 'pzt-input', onchange: (e) => (o.folder = Number(e.target.value)) }, h('option', { value: 0 }, 'No folder'), B.folders.map((f) => h('option', { value: f.id }, f.name))) : null;
    const opts = h('section', { class: 'pzt-opts', 'aria-label': 'Transfer options' },
      field('Title', title), field('Message', msg), cnt, h('div', { class: 'pzt-field' }, h('span', { class: 'pzt-label' }, 'Email the link to'), chips, h('span', { class: 'pzt-hint' }, 'Optional. You always get a link and a QR code too. Up to ' + L.recipients + ' emails.')),
      h('div', { class: 'pzt-two' }, field('Link stays active for', days), field('Password', pw)),
      L.download_limit ? field('Download limit', max, 'One visit counts as one download, however many files are taken.') : null, folderSel ? field('Save in folder', folderSel) : null,
      chk('Receivers must sign in to PhotoZone', 'req'), star('Turning this on makes your files more secure.'),
      chk('Let receivers save to their PhotoZone Cloud', 'cloud'), chk('Remove location and camera data from JPEG photos', 'strip'),
      !L.password ? star('Passwords are included in Pro and Max.') : null, !L.download_limit ? star('Download limits are included in Pro and Max.') : null);
    sendBtn.onclick = async () => {
      sendBtn.disabled = true;
      try {
        const t = await api('create', { kind: 'send', title: o.title, message: o.message, days: o.days, password: o.password, max_downloads: o.max, require_account: o.req, allow_cloud: o.cloud, folder_id: o.folder, recipients: S.rec });
        B.active++; await beginUpload(main, t.transfer, S, o);
      } catch (e) { toast(e.message, 'err'); if (e.data && e.data.upgrade) upgradeNote(e.message); draw(); }
    };
    main.append(h('div', { class: 'pzt-h' }, h('h1', null, 'Send files'), h('p', { class: 'pzt-sub' }, 'Get a link and a QR code. Receivers can download, or save straight to their PhotoZone Cloud.')),
      h('div', { class: 'pzt-compose' }, h('div', { class: 'pzt-col' }, drop, list, pg, sum), h('div', { class: 'pzt-col' }, opts, h('div', { class: 'pzt-send' }, sendBtn))));
    draw(); drawChips();
  }

  /* ---------- upload progress ---------- */
  async function beginUpload(main, t, S, o) {
    const L = plan();
    up = new P.Uploader({ mode: 'owner', ctx: { id: t.id }, stripExif: !!o.strip, thumbMax: B.thumb_max, onUpdate: () => paint() });
    up.add(S.items.filter((x) => x.t === 'file').map((x) => ({ file: x.file, dir: x.dir })));
    up.meta = { t, days: o.days, picks: S.items.filter((x) => x.t === 'cloud'), ext: S.items.filter((x) => x.t === 'ext'), cloudDone: 0, cloudFail: 0, phase: 'upload', rec: S.rec.length, extDone: 0, extFail: 0 };
    S.items.forEach((x) => { if (x.pv) URL.revokeObjectURL(x.pv); });
    progressView(main); runAll();
  }
  async function runAll() {
    const m = up.meta;
    if (m.ext.length && !m.extRan) { m.phase = 'fetch'; paint(); await fetchExternal(m); m.extRan = true; }
    m.phase = 'upload'; await up.run();
    if (up.paused || up.aborted) return paint();
    if (m.picks.length && !m.cloudRan) { m.phase = 'cloud'; paint(); await importCloud(m); m.cloudRan = true; }
    m.phase = 'done'; paint();
  }
  async function fetchExternal(m) {
    const tokens = {};
    for (const it of m.ext) {
      if (up.aborted) return;
      try {
        if (!tokens[it.prov]) tokens[it.prov] = (await ext(it.prov, 'token')).access;
        const f = await extBlob(it, tokens[it.prov]); up.add([{ file: f, dir: '' }]); m.extDone++;
      } catch (e) { m.extFail++; m.extErr = e.message; }
      m.extPct = ((m.extDone + m.extFail) / m.ext.length) * 100; paint();
    }
  }
  async function importCloud(m) {
    const picks = m.picks.slice();
    for (let k = 0; k < picks.length; k += 40) {
      const grp = picks.slice(k, k + 40);
      try {
        const prep = await api('import_prepare', { id: m.t.id, cloud_ids: grp.map((g) => g.id) });
        m.cloudFail += prep.rejected.length;
        const res = await P.runCopy(prep.jobs, { onProgress: (d, t) => { m.cloudPct = ((k / picks.length) + (d / t) / Math.ceil(picks.length / 40)) * 100; paint(); } });
        const ids = [];
        for (const r of res) {
          if (r.error) { m.cloudFail++; continue; }
          try { if (r.job.mode === 'multi') await api('complete', { file_id: r.job.id, parts: r.parts }); ids.push(r.job.id); } catch (e) { m.cloudFail++; }
        }
        if (ids.length) { const f = await api('finish', { id: m.t.id, file_ids: ids }); m.cloudDone += f.ok.length; m.cloudFail += f.failed.length; }
      } catch (e) { m.cloudFail += grp.length; m.cloudErr = e.message; }
    }
  }
  function progressView(main) { clear(main); const el = h('div', { class: 'pzt-prog', id: 'pztProg' }); main.append(el); paint(); }
  function paint() {
    const el = $('#pztProg'); if (!el || !up) return;
    const s = up.stats(), m = up.meta, running = up.running, paused = up.paused;
    const total = s.bytesTotal || 1, pct = m.phase === 'cloud' ? m.cloudPct || 0 : m.phase === 'fetch' ? m.extPct || 0 : Math.min(100, (s.bytesDone / total) * 100);
    const okFiles = s.done + m.cloudDone, failed = s.failed + m.cloudFail + m.extFail;
    const finished = m.phase === 'done' && !running;
    if (finished && okFiles > 0 && !failed && !m.activated) { m.activated = 'working'; activate(el); }
    if (m.activated === 'working') return;
    clear(el);
    el.append(h('div', { class: 'pzt-h' }, h('h1', null, finished ? (failed && !okFiles ? 'The upload failed' : 'Upload finished') : paused ? 'Upload paused' : m.phase === 'cloud' ? 'Copying from your Cloud' : m.phase === 'fetch' ? 'Getting your files' : 'Uploading'),
      h('p', { class: 'pzt-sub' }, finished ? '' : paused ? 'Resume when you are ready. Nothing is lost.' : 'Keep this page open until it finishes.')));
    el.append(h('div', { class: 'pzt-pbox' }, h('div', { class: 'pzt-prow' }, h('b', null, Math.floor(pct) + '%'), m.phase === 'fetch' ? h('span', null, 'Downloading from ' + plural(m.ext.length, 'file') + ' from other services') : h('span', null, fmtBytes(s.bytesDone) + ' of ' + fmtBytes(s.bytesTotal)), running && !paused && m.phase === 'upload' ? h('span', { class: 'pzt-muted' }, P.fmtSpeed(s.speed) + (isFinite(s.eta) ? ' · ' + P.fmtEta(s.eta) : '')) : null),
      h('div', { class: 'pzt-bar lg' + (failed ? ' warn' : '') }, h('i', { style: { width: pct + '%' } })), h('p', { class: 'pzt-muted' }, plural(okFiles, 'file') + ' done' + (failed ? ', ' + failed + ' failed' : '') + (m.picks.length ? ', ' + m.picks.length + ' from Cloud' : '')),
      h('div', { class: 'pzt-pbtn' },
        running && !paused ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => { up.pause(); paint(); } }, icon('pause', 16), 'Pause') : null,
        paused && !running ? h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => runAll() }, icon('play', 16), 'Resume') : null,
        finished && failed ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => { up.retryFailed(); m.phase = 'upload'; m.cloudFail = 0; runAll(); } }, icon('refresh', 16), 'Retry failed') : null,
        finished && okFiles ? h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => { m.activated = null; m.phase = 'done'; activate(el); m.activated = 'working'; } }, 'Send what uploaded') : null,
        !finished || !okFiles ? h('button', { type: 'button', class: 'pzt-btn pzt-danger', onclick: cancelUpload }, 'Cancel') : null)));
    const rows = up.items.filter((i) => i.state === 'uploading' || i.state === 'error').concat(up.items.filter((i) => i.state === 'planned' || i.state === 'queued' || i.state === 'preparing')).slice(0, 20);
    if (rows.length) el.append(h('div', { class: 'pzt-flist' }, rows.map((i) => h('div', { class: 'pzt-frow' + (i.state === 'error' ? ' bad' : '') }, h('span', { class: 'pzt-th ic' }, icon('file', 18)), h('span', { class: 'pzt-fn' }, (i.dir ? i.dir + '/' : '') + i.name),
      h('span', { class: 'pzt-fs' }, i.state === 'error' ? i.error : i.state === 'uploading' ? Math.floor((i.loaded / Math.max(1, i.size)) * 100) + '%' : 'Waiting'), i.state === 'error' ? h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Remove', onclick: () => up.remove(i) }, icon('x', 16)) : null))));
    if (m.cloudErr || m.extErr) el.append(h('p', { class: 'pzt-err' }, m.cloudErr || m.extErr));
  }
  async function cancelUpload() {
    if (!(await confirmBox('Cancel this upload?', 'The files uploaded so far will be removed and no link will be made.', 'Cancel upload', true))) return;
    const id = up.meta.t.id; up.cancel(); up.destroy(); up = null;
    try { await api('delete', { id }); B.active = Math.max(0, B.active - 1); } catch (e) { /* the cleanup removes it */ }
    location.hash = '#/'; route();
  }
  async function activate(el) {
    const m = up.meta;
    try {
      const r = await api('finish', { id: m.t.id, file_ids: [], activate: true, days: m.days });
      const bytes = up.stats().bytesTotal; await refreshBoot(); if (!B.used_month && bytes) { B.used_month = bytes; usage(); } up.destroy(); const t = r.transfer; up = null;
      success(el, t, r.mail);
    } catch (e) { m.activated = null; toast(e.message, 'err'); paint(); }
  }
  const SOCIAL = (url, text) => [['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url)], ['Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)],
    ['Messenger', 'https://www.facebook.com/dialog/send?link=' + encodeURIComponent(url) + '&redirect_uri=' + encodeURIComponent(url) + '&app_id=0'], ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)],
    ['X', 'https://twitter.com/intent/tweet?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)], ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url)],
    ['Email', 'mailto:?subject=' + encodeURIComponent(text) + '&body=' + encodeURIComponent(url)]];
  function socialRow(link, title) {
    const text = title || 'Files for you on PhotoZone Transfer';
    return h('div', { class: 'pzt-social' }, h('span', { class: 'pzt-muted' }, 'Share on'), SOCIAL(link, text).filter((s) => s[0] !== 'Messenger').map(([n, u]) => h('a', { class: 'pzt-chipbtn', href: u, target: '_blank', rel: 'noopener' }, n)),
      navigator.share ? h('button', { type: 'button', class: 'pzt-chipbtn', onclick: () => navigator.share({ title: text, url: link }).catch(() => {}) }, 'More') : null);
  }
  function success(el, t, mail) {
    clear(el); const L = plan();
    el.append(h('div', { class: 'pzt-done' }, h('span', { class: 'pzt-done-ic' }, icon('check', 30)), h('h1', null, 'Your transfer is ready'), h('p', { class: 'pzt-sub' }, plural(t.files, 'file') + ' · ' + fmtBytes(t.bytes) + ' · ' + timeLeft(t.expires_at)),
      h('div', { class: 'pzt-linkrow' }, h('input', { class: 'pzt-input', readonly: true, value: t.link, 'aria-label': 'Transfer link', onfocus: (e) => e.target.select() }), h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => copyText(t.link) }, icon('copy', 16), 'Copy link')),
      socialRow(t.link, t.title),
      mail && (mail.sent || mail.failed) ? h('p', { class: 'pzt-muted' }, mail.sent ? 'Emailed ' + plural(mail.sent, 'receiver') + '.' : '', mail.failed ? ' ' + mail.failed + ' could not be emailed.' : '', mail.skipped ? ' ' + mail.skipped + ' skipped because of the email limit.' : '') : null,
      L.short_qr ? h('div', { class: 'pzt-qrwrap' }, P.qrCard(t.link, 'Scan to get the files')) : star('QR codes and short links are included in Pro and Max.'),
      h('div', { class: 'pzt-pbtn c' }, h('a', { class: 'pzt-btn pzt-primary', href: '#/t/' + t.id }, 'View transfer'), h('a', { class: 'pzt-btn', href: t.link, target: '_blank', rel: 'noopener' }, icon('external', 16), 'Open the receiver page'),
        h('button', { type: 'button', class: 'pzt-btn', onclick: () => { location.hash = '#/'; route(); } }, 'Send more'))));
  }

  /* ---------- PhotoZone Cloud picker: filters, search, whole days, many files ---------- */
  function cloudPicker(done) {
    const sel = new Map(); const V = { view: 'folders', folder: null, q: '', day: '', off: 0 };
    const grid = h('div', { class: 'pzt-cgrid' }), crumbs = h('div', { class: 'pzt-crumbs' }), more = h('button', { type: 'button', class: 'pzt-btn', hidden: true }, 'Load more'), count = h('span', { class: 'pzt-muted' });
    const views = [['folders', 'Folders'], ['recent', 'Recently added'], ['uploaded', 'Uploaded'], ['taken', 'Date taken'], ['photos', 'Photos'], ['videos', 'Videos'], ['documents', 'Documents']];
    const tabs = h('div', { class: 'pzt-chiprow', role: 'tablist' }, views.map(([v, l]) => h('button', { type: 'button', role: 'tab', class: 'pzt-fchip' + (V.view === v ? ' on' : ''), 'data-v': v, onclick: () => { V.view = v; V.folder = null; V.off = 0; $$('.pzt-fchip', tabs).forEach((b) => b.classList.toggle('on', b.dataset.v === v)); load(true); } }, l)));
    const search = h('input', { class: 'pzt-input', type: 'search', placeholder: 'Search by name', 'aria-label': 'Search your Cloud', oninput: debounce(() => { V.q = search.value.trim(); V.off = 0; load(true); }, 300) });
    const day = h('input', { class: 'pzt-input sm', type: 'date', 'aria-label': 'Show one day', onchange: () => { V.day = day.value; V.off = 0; load(true); } });
    const allBtn = h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => { $$('.pzt-cfile', grid).forEach((b) => { if (b._f && !sel.has(b._f.id)) { sel.set(b._f.id, b._f); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } }); count.textContent = sel.size + ' selected'; } }, 'Select all shown');
    const clearBtn = h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => { sel.clear(); $$('.pzt-cfile', grid).forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); count.textContent = ''; } }, 'Clear');
    const toggle = (b, f) => { if (sel.has(f.id)) sel.delete(f.id); else sel.set(f.id, f); b.classList.toggle('on', sel.has(f.id)); b.setAttribute('aria-pressed', sel.has(f.id)); count.textContent = sel.size ? sel.size + ' selected' : ''; };
    let lastDay = '', dayGrid = null;
    async function load(reset) {
      if (reset) { clear(grid); lastDay = ''; }
      let r; try { r = await api('cloud_list', { view: V.view, folder_id: V.folder && V.folder.id, q: V.q, day: V.day, offset: V.off }); } catch (e) { toast(e.message, 'err'); return; }
      clear(crumbs); if (V.folder) crumbs.append(h('button', { type: 'button', class: 'pzt-link', onclick: () => { V.folder = null; V.off = 0; load(true); } }, 'All files'), ' / ', V.folder.name);
      if (reset) r.folders.forEach((f) => grid.append(h('button', { type: 'button', class: 'pzt-cf', onclick: () => { V.folder = f; V.off = 0; load(true); } }, icon('folder', 28), h('span', null, f.name))));
      const grouped = V.view !== 'folders' || V.q;
      r.files.forEach((f) => {
        if (grouped && f.day !== lastDay) {
          lastDay = f.day; const label = f.day ? fmtDate(f.day + ' 00:00:00') : 'No date'; const hd = h('div', { class: 'pzt-dayhead' }, h('b', null, label)); const dg = [];
          hd.append(h('button', { type: 'button', class: 'pzt-link', onclick: () => { $$('.pzt-cfile', grid).filter((b) => b._f && b._f.day === f.day).forEach((b) => { sel.set(b._f.id, b._f); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }); count.textContent = sel.size + ' selected'; } }, 'Select this day')); grid.append(hd);
        }
        const b = h('button', { type: 'button', class: 'pzt-cfile' + (sel.has(f.id) ? ' on' : ''), 'aria-pressed': sel.has(f.id), title: f.name, onclick: () => toggle(b, f) },
          f.thumb ? h('img', { src: f.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ic' }, icon(P.kindIcon(f.kind), 26)), h('span', { class: 'n' }, f.name), h('span', { class: 'chk' }, icon('check', 14))); b._f = f; grid.append(b);
      });
      if (reset && !r.folders.length && !r.files.length) grid.append(h('p', { class: 'pzt-muted pzt-pad' }, 'Nothing here.'));
      more.hidden = !r.more; V.off += 120;
    }
    more.onclick = () => load(false);
    modal({ title: 'Add from PhotoZone Cloud', wide: true, body: h('div', null, tabs, h('div', { class: 'pzt-xhead' }, search, day), crumbs, h('div', { class: 'pzt-xhead' }, allBtn, clearBtn, count), grid, h('div', { class: 'pzt-center' }, more)),
      actions: [{ label: 'Cancel' }, { label: 'Add files', primary: true, onClick: async () => { if (!sel.size) { toast('Choose at least one file.', 'err'); return false; } done(Array.from(sel.values())); } }] });
    load(true);
  }

  /* ---------- Transfers and Requests (the lists) ---------- */
  async function vList(main, seg) {
    const kind = seg[0] === 'requests' ? 'collect' : 'send', L = plan();
    const Q = { status: '', q: '', folder: '', offset: 0 }; const sel = new Set(); let sigs = {}, total = 0, lastN = null;
    const listEl = h('div', { class: 'pzt-tlist' }), bulk = h('div', { class: 'pzt-bulk', hidden: true }), moreBtn = h('button', { type: 'button', class: 'pzt-btn', hidden: true }, 'Load more'), tot = h('p', { class: 'pzt-muted' });
    const search = h('input', { class: 'pzt-input', type: 'search', placeholder: kind === 'send' ? 'Search by title, file name or email' : 'Search requests', 'aria-label': 'Search', oninput: debounce(() => { Q.q = search.value.trim(); Q.offset = 0; load(true); }, 300) });
    const tabs = h('div', { class: 'pzt-tabs', role: 'tablist' }, [['', 'All'], ['active', 'Active'], ['revoked', 'Turned off'], ['expired', 'Expired'], ...(kind === 'send' ? [['draft', 'Drafts']] : [])].map(([v, l]) => h('button', { type: 'button', role: 'tab', class: v === Q.status ? 'on' : '', onclick: (e) => { Q.status = v; Q.offset = 0; $$('button', tabs).forEach((b) => b.classList.toggle('on', b === e.currentTarget)); load(true); } }, l)));
    const folderSel = kind === 'send' && L.folders ? h('select', { class: 'pzt-input sm', 'aria-label': 'Folder', onchange: (e) => { Q.folder = e.target.value; Q.offset = 0; load(true); } }, h('option', { value: '' }, 'All folders'), h('option', { value: 0 }, 'No folder'), B.folders.map((f) => h('option', { value: f.id }, f.name))) : null;
    function bulkBar() { clear(bulk); bulk.hidden = !sel.size; if (!sel.size) return; bulk.append(h('b', null, sel.size + ' selected'),
      L.folders && kind === 'send' ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: (e) => menu(e.currentTarget, [{ label: 'No folder', onClick: () => moveTo(0) }, ...B.folders.map((f) => ({ label: f.name, icon: 'folder', onClick: () => moveTo(f.id) }))]) }, icon('folder', 15), 'Move to') : null,
      h('button', { type: 'button', class: 'pzt-btn pzt-sm pzt-danger', onclick: async () => { if (!(await confirmBox('Delete ' + plural(sel.size, kind === 'send' ? 'transfer' : 'request') + '?', 'The files are removed for good and the links stop working.', 'Delete', true))) return; try { await api('delete', { ids: [...sel] }); sel.clear(); toast('Deleted.', 'ok'); refreshBoot(); load(true); } catch (e) { toast(e.message, 'err'); } } }, icon('trash', 15), 'Delete'),
      h('button', { type: 'button', class: 'pzt-link', onclick: () => { sel.clear(); $$('.pzt-trow input', listEl).forEach((i) => (i.checked = false)); bulkBar(); } }, 'Clear')); }
    async function moveTo(f) { try { await api('move', { ids: [...sel], folder_id: f }); sel.clear(); toast('Moved.', 'ok'); load(true); } catch (e) { toast(e.message, 'err'); } }
    async function load(reset) {
      if (reset) { clear(listEl); Q.offset = 0; sel.clear(); bulkBar(); sigs = {}; }
      let r; try { r = await api('list', { kind, status: Q.status, q: Q.q, folder_id: Q.folder, offset: Q.offset }); } catch (e) { return toast(e.message, 'err'); }
      r.items.forEach((t) => { sigs[t.id] = [statusOf(t), t.files, t.bytes, t.views, t.downloads].join('|'); listEl.append(row(t)); });
      if (reset && !r.items.length) listEl.append(h('div', { class: 'pzt-empty' }, icon(kind === 'send' ? 'send' : 'inbox', 32), h('p', null, Q.q || Q.status ? 'Nothing matches.' : kind === 'send' ? 'You have not sent anything yet.' : 'You have no requests yet.'),
        !Q.q && !Q.status ? (kind === 'send' ? h('a', { class: 'pzt-btn pzt-primary', href: '#/' }, 'Send files') : h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: newRequest }, 'Create a request')) : null));
      Q.offset += 60; moreBtn.hidden = !r.more; total = r.totals.transfers; tot.textContent = plural(r.totals.transfers, kind === 'send' ? 'transfer' : 'request') + ' · ' + plural(r.totals.views, 'view') + ' · ' + plural(r.totals.downloads, 'download');
    }
    /* every few seconds: one small request. The list only reloads when something really changed (new files, views, downloads). */
    async function tick() {
      if (Q.offset > 60 || document.querySelector('.pzt-overlay')) return;
      const ids = Object.keys(sigs).map(Number); const r = await api('live', { ids, kind });
      const changed = ids.some((id) => r.sig[String(id)] !== sigs[id]) || (lastN !== null && r.count !== lastN);
      lastN = r.count; if (changed) await load(true);
    }
    moreBtn.onclick = () => load(false);
    function row(t) {
      const st = statusOf(t), href = (kind === 'send' ? '#/t/' : '#/c/') + t.id, items = [];
      if (st === 'active') items.push({ label: 'Copy link', icon: 'copy', onClick: () => copyText(t.link) }, { label: 'Open page', icon: 'external', onClick: () => window.open(t.link, '_blank', 'noopener') }, { label: 'Turn link off', icon: 'pause', onClick: () => revoke(t) });
      if (st === 'revoked') items.push({ label: 'Turn link on', icon: 'play', onClick: () => restore(t) });
      if (t.recoverable) items.push({ label: 'Recover files', icon: 'refresh', onClick: () => recoverModal(t, () => load(true)) });
      return h('div', { class: 'pzt-trow' }, h('input', { type: 'checkbox', 'aria-label': 'Select', onchange: (e) => { e.target.checked ? sel.add(t.id) : sel.delete(t.id); bulkBar(); } }),
        h('a', { class: 'pzt-tmain', href }, t.cover ? h('img', { class: 'pzt-th lg', src: t.cover, alt: '', loading: 'lazy' }) : h('span', { class: 'pzt-th lg ic' }, icon(kind === 'send' ? 'send' : 'inbox', 22)),
          h('span', { class: 'pzt-ttext' }, h('b', null, t.title || (kind === 'send' ? 'Untitled transfer' : 'Untitled request')), h('span', { class: 'pzt-tmeta' }, pill(st), plural(t.files, 'file') + ' · ' + fmtBytes(t.bytes),
            st === 'active' || st === 'revoked' ? ' · ' + timeLeft(t.expires_at) : st === 'expired' ? ' · Expired ' + ago(t.expires_at) + (t.recoverable ? ' · Recoverable' : '') : ''))),
        h('span', { class: 'pzt-tstat' }, h('span', { title: 'Views' }, icon('eye', 14), t.views), kind === 'send' ? h('span', { title: 'Downloads' }, icon('download', 14), t.downloads) : null, t.password ? h('span', { title: 'Password protected' }, icon('lock', 14)) : null),
        h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'More', onclick: (e) => menu(e.currentTarget, [...items, { label: 'Details', icon: 'list', onClick: () => (location.hash = href) }, '-',
          { label: 'Delete', icon: 'trash', danger: true, onClick: async () => { if (await confirmBox('Delete this ' + (kind === 'send' ? 'transfer' : 'request') + '?', 'The files are removed for good and the link stops working.', 'Delete', true)) { try { await api('delete', { id: t.id }); toast('Deleted.', 'ok'); refreshBoot(); load(true); } catch (er) { toast(er.message, 'err'); } } } }]) }, icon('more', 18)));
    }
    async function revoke(t) { if (!(await confirmBox('Turn this link off?', 'Anyone who has it sees that access is gone, even if they have the page open. You can turn it back on later.', 'Turn off', true))) return; try { await api('revoke', { id: t.id }); toast('The link is off.', 'ok'); load(true); } catch (e) { toast(e.message, 'err'); } }
    async function restore(t) { try { await api('restore', { id: t.id }); toast('The link is on again.', 'ok'); load(true); } catch (e) { toast(e.message, 'err'); } }
    main.append(h('div', { class: 'pzt-h row' }, h('div', null, h('h1', null, kind === 'send' ? 'Transfers' : 'Requests'), h('p', { class: 'pzt-sub' }, kind === 'send' ? 'Everything you sent.' : 'Share a link or QR code and people send files to you. New files appear here by themselves.')),
      kind === 'send' ? h('a', { class: 'pzt-btn pzt-primary', href: '#/' }, icon('plus', 16), 'New transfer') : h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: newRequest }, icon('plus', 16), 'New request')),
      h('div', { class: 'pzt-toolbar' }, tabs, search, folderSel), bulk, listEl, h('div', { class: 'pzt-center' }, moreBtn), tot);
    await load(true); startPoll(tick, 5000);
  }
  function recoverModal(t, after) {
    const sel = h('select', { class: 'pzt-input' }, dayChoices().filter((d) => d <= 14).map((d) => h('option', { value: d }, dayLabel(d))));
    modal({ title: 'Recover these files', body: h('div', null, h('p', { class: 'pzt-p' }, 'The link works again and the files come back exactly as they were. You can recover a transfer once.'), field('Keep it active for', sel),
      star('Recovering does not use your monthly allowance again. The files are kept until ' + (t.keep_until ? fmtDate(t.keep_until, true) : 'a few days after they expire') + '.')),
      actions: [{ label: 'Cancel' }, { label: 'Recover', primary: true, onClick: async () => { await api('recover', { id: t.id, days: Number(sel.value) }); toast('The files are back.', 'ok'); if (after) after(); } }] });
  }
  function newRequest() {
    const L = plan(); const f = { title: '', message: '', days: L.days, password: '', cap: '' };
    const title = h('input', { class: 'pzt-input', maxlength: 160, placeholder: 'Photos from the shoot', oninput: () => (f.title = title.value) });
    const msg = h('textarea', { class: 'pzt-input', rows: 3, maxlength: L.message_chars, placeholder: 'Tell people what to send', oninput: () => (f.message = msg.value) });
    const days = h('select', { class: 'pzt-input', onchange: () => (f.days = Number(days.value)) }, dayChoices().map((d) => h('option', { value: d, selected: d === f.days }, dayLabel(d))));
    const pw = h('input', { class: 'pzt-input', type: 'password', autocomplete: 'new-password', disabled: !L.password, placeholder: 'No password', oninput: () => (f.password = pw.value) });
    const cap = h('input', { class: 'pzt-input', type: 'number', min: 1, placeholder: L.collect_bytes === null ? 'No limit' : 'Up to ' + fmtBytes(L.collect_bytes), oninput: () => (f.cap = cap.value) });
    modal({ title: 'New request', body: h('div', { class: 'pzt-form' }, field('What are you asking for?', title), field('Message', msg), h('div', { class: 'pzt-two' }, field('Link stays active for', days), field('Password', pw)), field('Most files you will accept (GB)', cap, 'Optional.'),
      !L.password ? star('Passwords are included in Pro and Max.') : null, h('p', { class: 'pzt-p sm' }, 'People do not need an account to send you files. Everything they send counts toward your monthly Transfer allowance.')),
      actions: [{ label: 'Cancel' }, { label: 'Create request', primary: true, onClick: async () => {
        try { const r = await api('create', { kind: 'collect', title: f.title, message: f.message, days: f.days, password: f.password, cap_bytes: f.cap ? Math.round(Number(f.cap) * 1073741824) : 0 }); location.hash = '#/c/' + r.transfer.id; }
        catch (e) { if (e.data && e.data.upgrade) { upgradeNote(e.message); return; } throw e; } } }] });
  }

  /* ---------- one transfer or request ---------- */
  async function vDetail(main, seg) {
    const id = Number(seg[1]); let D = await api('get', { id }); let view = localStorage.getItem('pztView') || 'grid'; const sel = new Set(); let page = 0; let lastSig = '';
    const L = plan(), t = () => D.transfer, st = () => statusOf(t()), isReq = () => t().kind === 'collect';
    const filesEl = h('div'), bulk = h('div', { class: 'pzt-bulk', hidden: true }), headEl = h('div');
    const FP = 48, files = () => D.files.filter((f) => f.status === 'ready');
    async function reload() { D = await api('get', { id }); head(); drawFiles(); }
    const sigOf = (T) => [statusOf(T), T.files, T.bytes, T.views, T.downloads].join('|'); lastSig = sigOf(t());
    async function tick() { if (document.querySelector('.pzt-overlay')) return; const r = await api('live', { ids: [id] }); if (r.sig[String(id)] && r.sig[String(id)] !== lastSig) { const was = lastSig; await reload(); lastSig = sigOf(t()); if (was.split('|')[1] !== lastSig.split('|')[1] && isReq()) toast('New files received.', 'ok'); } }
    function head() {
      clear(headEl); const T = t(), s = st(); lastSig = sigOf(T);
      headEl.append(h('a', { class: 'pzt-back', href: isReq() ? '#/requests' : '#/transfers' }, icon('back', 16), isReq() ? 'Requests' : 'Transfers'),
        h('div', { class: 'pzt-h row' }, h('div', null, h('h1', null, T.title || (isReq() ? 'Untitled request' : 'Untitled transfer')), h('p', { class: 'pzt-sub' }, pill(s), ' ', plural(T.files, 'file') + ' · ' + fmtBytes(T.bytes) + (s === 'active' || s === 'revoked' ? ' · ' + timeLeft(T.expires_at) + ' (until ' + fmtDate(T.expires_at, true) + ')' : s === 'expired' ? ' · Expired ' + ago(T.expires_at) : ''))),
          h('div', { class: 'pzt-actions' }, s === 'active' ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => shareModal(T) }, icon('qr', 16), 'Share') : null,
            s === 'active' ? h('button', { type: 'button', class: 'pzt-btn', onclick: async () => { if (await confirmBox('Turn this link off?', 'Anyone who has it sees that access is gone, even if they have the page open. You can turn it back on later.', 'Turn off', true)) { try { await api('revoke', { id }); toast('The link is off.', 'ok'); await reload(); } catch (e) { toast(e.message, 'err'); } } } }, icon('pause', 16), 'Turn off') : null,
            s === 'revoked' ? h('button', { type: 'button', class: 'pzt-btn', onclick: async () => { try { await api('restore', { id }); toast('The link is on again.', 'ok'); await reload(); } catch (e) { toast(e.message, 'err'); } } }, icon('play', 16), 'Turn on') : null,
            T.recoverable ? h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => recoverModal(T, reload) }, icon('refresh', 16), 'Recover files') : null,
            s !== 'expired' && s !== 'blocked' ? h('button', { type: 'button', class: 'pzt-btn', onclick: editModal }, icon('edit', 16), 'Edit') : null,
            h('button', { type: 'button', class: 'pzt-btn pzt-danger', onclick: async () => { if (await confirmBox('Delete this?', 'The files are removed for good and the link stops working.', 'Delete', true)) { try { await api('delete', { id }); toast('Deleted.', 'ok'); refreshBoot(); location.hash = isReq() ? '#/requests' : '#/transfers'; } catch (e) { toast(e.message, 'err'); } } } }, icon('trash', 16), 'Delete'))));
      if (s === 'expired' && T.recoverable) headEl.append(star('These files are kept until ' + fmtDate(T.keep_until, true) + '. Recover them before then, or they are deleted for good.'));
      if (s === 'expired' && !T.recoverable && L.plan === 'free') headEl.append(star('Files are deleted when a link expires. Recovering expired files is included in Pro and Max.'));
      if (s === 'active') headEl.append(h('div', { class: 'pzt-linkrow' }, h('input', { class: 'pzt-input', readonly: true, value: T.link, 'aria-label': 'Link', onfocus: (e) => e.target.select() }), h('button', { type: 'button', class: 'pzt-btn', onclick: () => copyText(T.link) }, icon('copy', 16), 'Copy'), h('a', { class: 'pzt-btn', href: T.link, target: '_blank', rel: 'noopener' }, icon('external', 16), 'Open')));
      headEl.append(h('div', { class: 'pzt-stats' }, [['Views', T.views, 'eye'], isReq() ? ['Files received', T.files, 'inbox'] : ['Downloads', T.downloads, 'download'], D.stats ? ['Saved to Cloud', D.stats.saves, 'cloud'] : null, T.max_downloads ? ['Downloads left', Math.max(0, T.max_downloads - T.downloads), 'clock'] : null].filter(Boolean).map(([l, v, ic]) => h('div', { class: 'pzt-stat' }, icon(ic, 18), h('b', null, v), h('span', null, l)))));
      if (D.stats) headEl.append(statsBlock()); else headEl.append(star('Charts of views, countries and devices are included in Pro and Max.'));
      if (!isReq() && D.recipients.length) headEl.append(h('div', { class: 'pzt-rec' }, h('h3', null, 'Emailed to'), D.recipients.map((r) => h('div', { class: 'pzt-rrow' }, h('span', null, r.email), h('span', { class: 'pzt-muted' }, r.downloaded_at ? 'Downloaded ' + ago(r.downloaded_at) : r.opened_at ? 'Opened ' + ago(r.opened_at) : r.sent_at ? 'Sent ' + ago(r.sent_at) : 'Not sent yet'),
        s === 'active' ? h('button', { type: 'button', class: 'pzt-link', onclick: async () => { try { const m = await api('resend', { id, recipient_ids: [r.id] }); toast(m.mail.sent ? 'Email sent.' : m.mail.skipped ? 'Email limit reached. Try again later.' : 'Could not send.', m.mail.sent ? 'ok' : 'err'); reload(); } catch (e) { toast(e.message, 'err'); } } }, r.sent_at ? 'Send again' : 'Send') : null))));
      if (D.recent.length) headEl.append(h('div', { class: 'pzt-rec' }, h('h3', null, 'Recent activity'), D.recent.slice(0, 10).map((e) => h('div', { class: 'pzt-rrow' }, h('span', null, { view: 'Opened the page', open: 'Opened a file', download: 'Downloaded', zip: 'Downloaded as ZIP', save: 'Saved to a Cloud', upload: 'Files received' }[e.type] || e.type, e.country ? ' · ' + e.country : '', e.bytes ? ' · ' + fmtBytes(e.bytes) : ''), h('span', { class: 'pzt-muted' }, ago(e.created_at))))));
    }
    function statsBlock() {
      const d = D.stats.days, mx = Math.max(1, ...d.map((x) => Number(x.v) + Number(x.dl)));
      return h('div', { class: 'pzt-chart' }, h('h3', null, 'Last 30 days'), d.length ? h('div', { class: 'pzt-bars' }, d.map((x) => h('span', { class: 'pzt-b', title: x.d + ': ' + x.v + ' views, ' + x.dl + ' downloads' }, h('i', { style: { height: Math.max(3, (Number(x.v) / mx) * 100) + '%' } }), h('i', { class: 'dl', style: { height: Math.max(0, (Number(x.dl) / mx) * 100) + '%' } })))) : h('p', { class: 'pzt-muted' }, 'No visits yet.'),
        D.stats.countries.length ? h('p', { class: 'pzt-muted' }, 'Top countries: ' + D.stats.countries.map((c) => c.k + ' (' + c.n + ')').join(', ')) : null, D.stats.devices.length ? h('p', { class: 'pzt-muted' }, 'Devices: ' + D.stats.devices.map((c) => c.k + ' (' + c.n + ')').join(', ')) : null);
    }
    function bulkBar() {
      clear(bulk); bulk.hidden = !sel.size; if (!sel.size) return; const T = t(), ids = [...sel];
      bulk.append(h('b', null, sel.size + ' selected'), h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => P.zipDownload({ owner: true, id, fileIds: ids, name: T.title || 'photozone-transfer' }) }, icon('download', 15), 'Download ZIP'),
        h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => P.saveToCloud({ slug: T.slug, fileIds: ids }) }, icon('cloud', 15), 'Save to my Cloud'),
        h('button', { type: 'button', class: 'pzt-btn pzt-sm pzt-danger', onclick: async () => { if (!(await confirmBox('Remove ' + plural(ids.length, 'file') + '?', 'They are deleted from this ' + (isReq() ? 'request' : 'transfer') + ' for good.', 'Remove', true))) return; try { await api('remove_file', { id, file_ids: ids }); sel.clear(); toast('Removed.', 'ok'); await reload(); } catch (e) { toast(e.message, 'err'); } } }, icon('trash', 15), 'Remove'),
        h('button', { type: 'button', class: 'pzt-link', onclick: () => { sel.clear(); drawFiles(); } }, 'Clear'));
    }
    function drawFiles() {
      clear(filesEl); bulkBar(); const fs = files(), T = t();
      filesEl.append(h('div', { class: 'pzt-fhead' }, h('h3', null, plural(fs.length, 'file')), h('div', { class: 'pzt-actions' },
        fs.length ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => { if (sel.size === fs.length) sel.clear(); else fs.forEach((f) => sel.add(f.id)); drawFiles(); } }, sel.size === fs.length ? 'Select none' : 'Select all') : null,
        fs.length ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => P.zipDownload({ owner: true, id, fileIds: [], name: T.title || 'photozone-transfer' }) }, icon('download', 15), 'Download all') : null,
        fs.length && T.status !== 'expired' ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => P.saveToCloud({ slug: T.slug, fileIds: [] }) }, icon('cloud', 15), 'Save all to Cloud') : null,
        h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': view === 'grid' ? 'Show as list' : 'Show as grid', onclick: () => { view = view === 'grid' ? 'list' : 'grid'; localStorage.setItem('pztView', view); drawFiles(); } }, icon(view === 'grid' ? 'list' : 'grid', 18)))));
      if (!fs.length) return filesEl.append(h('div', { class: 'pzt-empty' }, icon('inbox', 30), h('p', null, isReq() ? 'No files yet. Share the link or QR code to start receiving.' : 'No files.')));
      if (page * FP >= fs.length) page = 0;
      const wrap = h('div', { class: view === 'grid' ? 'pzt-fgrid' : 'pzt-fl' });
      fs.slice(page * FP, page * FP + FP).forEach((f, k) => {
        const idx = page * FP + k;
        const cb = h('input', { type: 'checkbox', checked: sel.has(f.id), 'aria-label': 'Select ' + f.name, onchange: (e) => { e.target.checked ? sel.add(f.id) : sel.delete(f.id); bulkBar(); } });
        const open = () => viewer(fs, idx);
        const more = h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'More', onclick: (e) => menu(e.currentTarget, [{ label: 'Open', icon: 'eye', onClick: open }, { label: 'Download', icon: 'download', onClick: () => P.fileDownload({ owner: true }, f) }, { label: 'Save to my Cloud', icon: 'cloud', onClick: () => P.saveToCloud({ slug: T.slug, fileIds: [f.id] }) }, '-',
          { label: 'Remove', icon: 'trash', danger: true, onClick: async () => { if (await confirmBox('Remove this file?', f.name, 'Remove', true)) { try { await api('remove_file', { id, file_ids: [f.id] }); await reload(); } catch (e) { toast(e.message, 'err'); } } } }]) }, icon('more', 16));
        if (view === 'grid') wrap.append(h('div', { class: 'pzt-fcard' + (sel.has(f.id) ? ' on' : '') }, h('label', { class: 'pzt-fsel' }, cb), h('button', { type: 'button', class: 'pzt-fimg', onclick: open, 'aria-label': 'Open ' + f.name }, f.thumb ? h('img', { src: f.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ic' }, icon(P.kindIcon(f.kind), 30))),
          h('div', { class: 'pzt-fcap' }, h('span', { class: 'n', title: f.name }, f.name), h('span', { class: 'm' }, fmtBytes(f.size) + (f.by ? ' · ' + f.by : '') + (f.dir ? ' · ' + f.dir : '')), more)));
        else wrap.append(h('div', { class: 'pzt-frow' }, cb, thumbEl(f), h('button', { type: 'button', class: 'pzt-fn link', onclick: open }, (f.dir ? f.dir + '/' : '') + f.name), h('span', { class: 'pzt-fs' }, fmtBytes(f.size) + (f.by ? ' · ' + f.by : '')), more));
      });
      filesEl.append(wrap); const pgr = (() => { const pages = Math.ceil(fs.length / FP); if (pages <= 1) return null; return h('div', { class: 'pzt-pager' }, h('button', { type: 'button', class: 'pzt-btn pzt-sm', disabled: page === 0, onclick: () => { page--; drawFiles(); } }, icon('left', 15), 'Previous'), h('span', { class: 'pzt-muted' }, 'Page ' + (page + 1) + ' of ' + pages), h('button', { type: 'button', class: 'pzt-btn pzt-sm', disabled: page >= pages - 1, onclick: () => { page++; drawFiles(); } }, 'Next', icon('right', 15))); })(); if (pgr) filesEl.append(pgr);
    }
    function viewer(fs, i) {
      const f = fs[i], box = h('div', { class: 'pzt-view' }); const nav = (d) => { api2.close(); setTimeout(() => viewer(fs, (i + d + fs.length) % fs.length), 0); };
      const api2 = modal({ title: f.name, wide: true, body: box, actions: [{ label: 'Download', onClick: async () => { P.fileDownload({ owner: true }, f); return false; } }, { label: 'Close' }] });
      box.append(h('div', { class: 'pzt-vnav' }, h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Previous file', onclick: () => nav(-1) }, icon('left', 20)), h('span', { class: 'pzt-muted' }, (i + 1) + ' of ' + fs.length + ' · ' + fmtBytes(f.size)), h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Next file', onclick: () => nav(1) }, icon('right', 20))));
      if (!['image', 'video', 'audio', 'pdf'].includes(f.kind)) return box.append(h('div', { class: 'pzt-empty' }, icon(P.kindIcon(f.kind), 36), h('p', null, 'This file type cannot be previewed. You can download it.')));
      api('file_url', { file_id: f.id, inline: true }).then((r) => {
        const el = f.kind === 'video' ? h('video', { src: r.url, controls: true, playsinline: true, preload: 'metadata' }) : f.kind === 'audio' ? h('audio', { src: r.url, controls: true }) : f.kind === 'pdf' ? h('iframe', { src: r.url, title: f.name, class: 'pdf' }) : h('img', { src: r.url, alt: f.name });
        box.append(h('div', { class: 'pzt-vmedia' }, el));
      }).catch((e) => box.append(h('p', { class: 'pzt-err' }, e.message)));
      const onk = (e) => { if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1); }; document.addEventListener('keydown', onk); const oc = api2.close; api2.close = (v) => { document.removeEventListener('keydown', onk); oc(v); };
    }
    function shareModal(T) {
      const rec = h('input', { class: 'pzt-input', type: 'text', placeholder: 'name@example.com, other@example.com', 'aria-label': 'Emails' });
      modal({ title: 'Share', body: h('div', { class: 'pzt-share' }, h('div', { class: 'pzt-linkrow' }, h('input', { class: 'pzt-input', readonly: true, value: T.link, onfocus: (e) => e.target.select() }), h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => copyText(T.link) }, icon('copy', 16), 'Copy')),
        socialRow(T.link, T.title), L.short_qr ? P.qrCard(T.link, T.title || 'Scan to open') : star('QR codes and short links are included in Pro and Max.'),
        !isReq() ? field('Email this link', rec, 'Separate emails with commas. Up to ' + L.recipients + ' per transfer.') : null), actions: [{ label: 'Close' }, !isReq() ? { label: 'Send emails', primary: true, onClick: async () => {
          const list = rec.value.split(/[,\s;]+/).filter(Boolean); if (!list.length) { toast('Enter an email first.', 'err'); return false; }
          await api('update', { id, recipients: list }); const m = await api('resend', { id }); toast(m.mail.sent ? 'Emailed ' + plural(m.mail.sent, 'receiver') + '.' : m.mail.skipped ? 'Email limit reached. Try again later.' : 'Could not send the email.', m.mail.sent ? 'ok' : 'err'); reload(); } } : null].filter(Boolean) });
    }
    function editModal() {
      const T = t(), locked = T.status === 'active' && !L.edit_after, f = { title: T.title, message: T.message || '', days: 0, password: '', max: T.max_downloads || '', cloud: T.allow_cloud, dl: T.allow_download, nd: T.notify_download, nv: T.notify_view, links: (T.links || []).slice(), req: T.require_account };
      const title = h('input', { class: 'pzt-input', maxlength: 160, value: f.title, disabled: locked, oninput: () => (f.title = title.value) });
      const msg = h('textarea', { class: 'pzt-input', rows: 3, maxlength: L.message_chars, disabled: locked, oninput: () => (f.message = msg.value) }); msg.value = f.message;
      const days = h('select', { class: 'pzt-input', disabled: locked, onchange: () => (f.days = Number(days.value)) }, h('option', { value: 0 }, 'Keep as it is'), dayChoices().map((d) => h('option', { value: d }, 'From today: ' + dayLabel(d))));
      const pw = h('input', { class: 'pzt-input', type: 'password', autocomplete: 'new-password', placeholder: T.password ? 'Leave empty to keep it' : 'No password', disabled: !L.password || locked, oninput: () => (f.password = pw.value) });
      const max = h('input', { class: 'pzt-input', type: 'number', min: 0, value: f.max, placeholder: 'Unlimited', disabled: !L.download_limit || locked, oninput: () => (f.max = max.value) });
      const chk = (l, k) => h('label', { class: 'pzt-check' }, h('input', { type: 'checkbox', checked: !!f[k], disabled: locked, onchange: (e) => (f[k] = e.target.checked) }), h('span', null, l));
      const links = L.intro_links ? h('div', { class: 'pzt-field' }, h('span', { class: 'pzt-label' }, 'Links shown above the files (up to 3)'), [0, 1, 2].map((i) => { const a = f.links[i] || { label: '', url: '' }; return h('div', { class: 'pzt-two' }, h('input', { class: 'pzt-input', placeholder: 'Label', value: a.label, maxlength: 40, disabled: locked, oninput: (e) => { f.links[i] = Object.assign(f.links[i] || { url: '' }, { label: e.target.value }); } }), h('input', { class: 'pzt-input', placeholder: 'https://', value: a.url, disabled: locked, oninput: (e) => { f.links[i] = Object.assign(f.links[i] || { label: '' }, { url: e.target.value }); } })); })) : null;
      const cover = !isReq() && L.logo_cover && D.files.some((x) => x.thumb) ? field('Cover picture', h('select', { class: 'pzt-input', disabled: locked, onchange: (e) => (f.cover = Number(e.target.value)) }, h('option', { value: 0 }, 'First picture'), D.files.filter((x) => x.thumb).slice(0, 200).map((x) => h('option', { value: x.id, selected: x.id === T.cover_file_id }, x.name)))) : null;
      modal({ title: 'Edit', wide: true, body: h('div', { class: 'pzt-form' }, locked ? star('Editing a sent transfer is included in Pro and Max. You can still delete it.') : null, field('Title', title), field('Message', msg), h('div', { class: 'pzt-two' }, field('Link stays active for', days), field('Password', pw)),
        L.download_limit ? field('Download limit', max, 'One visit counts as one download, however many files are taken.') : null,
        chk('Receivers must sign in to PhotoZone', 'req'), star('Turning this on makes your files more secure.'), chk('Receivers can download the files', 'dl'), star('When this is off, receivers can only preview the files.'),
        chk('Let receivers save to their PhotoZone Cloud', 'cloud'), chk('Tell me when someone opens it', 'nv'), chk('Tell me when files are downloaded', 'nd'), cover, links),
        actions: [{ label: 'Cancel' }, locked ? null : { label: 'Save', primary: true, onClick: async () => {
          const body = { id, title: f.title, message: f.message, allow_cloud: f.cloud, allow_download: f.dl, notify_download: f.nd, notify_view: f.nv, require_account: f.req, max_downloads: f.max, links: f.links.filter((l) => l && l.url) };
          if (f.days) body.days = f.days; if (f.password) body.password = f.password; if (f.cover !== undefined) body.cover_file_id = f.cover; await api('update', body); toast('Saved.', 'ok'); await reload(); } }, T.password && L.password && !locked ? { label: 'Remove password', onClick: async () => { await api('update', { id, password: '' }); toast('Password removed.', 'ok'); await reload(); } } : null].filter(Boolean) });
    }
    main.append(headEl, bulk, filesEl);
    const more = h('div', { class: 'pzt-more-actions' });
    if (st() === 'active' || st() === 'revoked' || st() === 'draft') {
      const fi = h('input', { type: 'file', multiple: true, hidden: true });
      more.append(h('button', { type: 'button', class: 'pzt-btn', onclick: () => fi.click() }, icon('plus', 16), 'Add more files'), fi);
      fi.onchange = async () => { const arr = Array.from(fi.files).map((x) => ({ file: x, dir: '' })); fi.value = ''; if (!arr.length) return; const u = new P.Uploader({ mode: 'owner', ctx: { id }, thumbMax: B.thumb_max, onUpdate: () => {} }); u.add(arr); const card = P.progressCard('Uploading'); const iv = setInterval(() => { const s = u.stats(); card.set((s.bytesDone / Math.max(1, s.bytesTotal)) * 100, s.done + ' of ' + s.total + ' files'); }, 400); await u.run(); clearInterval(iv); const s = u.stats(); u.destroy(); card.done(s.failed ? s.failed + ' failed.' : 'Added.'); if (s.failed) toast(u.items.find((x) => x.state === 'error').error, 'err'); await reload(); refreshBoot(); };
    }
    main.append(more); head(); drawFiles(); startPoll(tick, 5000);
  }

  /* ---------- Received ---------- */
  async function vReceived(main) {
    const r = await api('received');
    main.append(h('div', { class: 'pzt-h' }, h('h1', null, 'Received'), h('p', { class: 'pzt-sub' }, 'Transfers you opened while signed in. You can open them again until they expire.')),
      r.items.length ? h('div', { class: 'pzt-tlist' }, r.items.map((t) => h('a', { class: 'pzt-trow link', href: t.link }, t.cover ? h('img', { class: 'pzt-th lg', src: t.cover, alt: '' }) : h('span', { class: 'pzt-th lg ic' }, icon('download', 22)),
        h('span', { class: 'pzt-ttext' }, h('b', null, t.title || 'Files from ' + t.from), h('span', { class: 'pzt-tmeta' }, 'From ' + t.from + ' · ' + plural(t.files, 'file') + ' · ' + fmtBytes(t.bytes) + ' · ' + (t.expired ? 'Expired' : timeLeft(t.expires_at)) + (t.saved ? ' · Saved to Cloud' : ''))))))
        : h('div', { class: 'pzt-empty' }, icon('download', 32), h('p', null, 'Nothing here yet. When someone sends you a PhotoZone Transfer link and you open it while signed in, it shows up here.')));
  }

  /* ---------- Settings ---------- */
  /** Turns any picture into WebP under 1 MB in the browser. The result is saved once and reused for every transfer. */
  async function toWebp(file, side) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    let sc = Math.min(1, side / Math.max(bmp.width, bmp.height));
    for (let tries = 0; tries < 6; tries++) {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bmp.width * sc)); cv.height = Math.max(1, Math.round(bmp.height * sc)); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      for (const q of [0.9, 0.8, 0.7, 0.55]) { const b = await new Promise((r) => cv.toBlob(r, 'image/webp', q)); if (b && b.type === 'image/webp' && b.size <= 1000000) return b; }
      sc *= 0.75;
    }
    throw new Error('This picture could not be made small enough.');
  }
  async function vSettings(main) {
    const L = plan(), b = B.brand, D = b.defaults || {}; const f = { name: b.name, days: D.days || L.days, nd: D.notify_download !== false, nv: D.notify_view !== false, cloud: D.allow_cloud !== false, dl: D.allow_download !== false, strip: !!D.strip_exif };
    const name = h('input', { class: 'pzt-input', maxlength: 80, value: f.name, disabled: !L.logo_cover, placeholder: 'Shown to receivers instead of your username', oninput: () => (f.name = name.value) });
    const days = h('select', { class: 'pzt-input', onchange: () => (f.days = Number(days.value)) }, dayChoices().map((d) => h('option', { value: d, selected: d === f.days }, dayLabel(d))));
    const chk = (l, k, hint) => h('label', { class: 'pzt-check' }, h('input', { type: 'checkbox', checked: !!f[k], onchange: (e) => (f[k] = e.target.checked) }), h('span', null, l, hint ? h('em', null, hint) : null));
    const logoBox = h('div', { class: 'pzt-brandbox' });
    function pick(which) {
      const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true }); document.body.append(inp);
      inp.onchange = async () => {
        try {
          const f0 = inp.files[0]; if (!f0) return; toast('Optimising the picture…');
          const blob = await toWebp(f0, which === 'banner' ? 1600 : 512);
          const data = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] || ''); fr.onerror = () => no(new Error('The picture did not upload.')); fr.readAsDataURL(blob); });
          const d = await api('brand_logo', { which, data }); b[which] = d.url; drawBrand(); toast((which === 'banner' ? 'Banner' : 'Logo') + ' saved.', 'ok');
        } catch (e) { toast(e.message, 'err'); } finally { inp.remove(); }
      }; inp.click();
    }
    const drawBrand = () => {
      clear(logoBox);
      if (!L.brand_logo) return logoBox.append(star('Your own logo and banner on the receiver page are included in Pro and Max.'));
      ['logo', 'banner'].forEach((w) => logoBox.append(h('div', { class: 'pzt-brandrow' }, h('div', { class: 'pzt-brandprev ' + w }, b[w] ? h('img', { src: b[w], alt: 'Your ' + w }) : h('span', { class: 'pzt-muted' }, 'No ' + w)),
        h('div', null, h('b', null, w === 'logo' ? 'Logo' : 'Banner'), h('p', { class: 'pzt-muted' }, w === 'logo' ? 'Shown beside your name on every receiver page.' : 'Shown across the top of every receiver page.'),
          h('div', { class: 'pzt-actions' }, h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => pick(w) }, b[w] ? 'Change' : 'Upload'), b[w] ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: async () => { try { await api('brand_logo', { which: w, remove: true, size: 1 }); b[w] = null; drawBrand(); toast('Removed.', 'ok'); } catch (e) { toast(e.message, 'err'); } } }, 'Remove') : null)))));
      logoBox.append(star('You upload them once. They are saved as WebP under 1 MB and used for all your transfers.'));
    };
    const fl = h('div', { class: 'pzt-flds' });
    const drawFolders = () => { clear(fl); if (!L.folders) return fl.append(star('Folders for your transfers are included in Pro and Max.')); B.folders.forEach((x) => fl.append(h('div', { class: 'pzt-rrow' }, h('span', null, icon('folder', 16), ' ', x.name), h('span', { class: 'pzt-actions' },
      h('button', { type: 'button', class: 'pzt-link', onclick: async () => { const n = prompt('Rename folder', x.name); if (n && n.trim()) { await api('folder', { op: 'rename', folder_id: x.id, name: n }); x.name = n.trim(); drawFolders(); } } }, 'Rename'),
      h('button', { type: 'button', class: 'pzt-link danger', onclick: async () => { if (await confirmBox('Delete the folder "' + x.name + '"?', 'The transfers inside are kept and move to "No folder".', 'Delete', true)) { await api('folder', { op: 'delete', folder_id: x.id }); B.folders = B.folders.filter((y) => y !== x); drawFolders(); } } }, 'Delete')))));
      fl.append(h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: async () => { const n = prompt('Folder name'); if (n && n.trim()) { try { const r = await api('folder', { op: 'create', name: n }); B.folders.push({ id: r.id, name: r.name }); drawFolders(); } catch (e) { toast(e.message, 'err'); } } } }, icon('plus', 15), 'New folder')); };
    const rows = [['Size of one transfer', L.bytes === null ? 'No limit' : fmtBytes(L.bytes)], ['Sent per month', L.month_bytes === null ? 'No limit' : fmtBytes(L.month_bytes)], ['Links stay active up to', dayLabel(L.days)], ['Files in one transfer', L.files_per_transfer.toLocaleString()], ['Active transfers at once', L.active_links], ['Request links at once', L.collect_links], ['Emails per day', L.mail_per_day], ['Recover expired files', L.recover ? 'Included' : 'Not included']];
    const svc = h('div', null, Object.keys(B.sources).map((p) => h('div', { class: 'pzt-rrow' }, h('span', null, B.sources[p].name), h('span', { class: 'pzt-muted' }, B.sources[p].connected ? 'Connected' + (B.sources[p].label ? ' · ' + B.sources[p].label : '') : 'Not connected'))),
      h('p', { class: 'pzt-p sm' }, 'These are the same connections you use in PhotoZone Cloud. ', h('a', { href: P.cfg.cloudUrl + '#/settings' }, 'Manage them in Cloud settings'), '.'));
    main.append(h('div', { class: 'pzt-h' }, h('h1', null, 'Settings'), h('p', { class: 'pzt-sub' }, 'Your brand, your defaults and your plan limits.')),
      h('div', { class: 'pzt-set' }, h('section', null, h('h2', null, 'Your brand'), field('Name shown to receivers', name), !L.logo_cover ? star('A display name and cover picture are included in Pro and Max.') : null, logoBox),
        h('section', null, h('h2', null, 'Defaults for new transfers'), field('Link stays active for', days), chk('Let receivers save to their PhotoZone Cloud', 'cloud'), chk('Receivers can download the files', 'dl', 'When this is off they can only preview.'), chk('Remove location and camera data from JPEG photos', 'strip')),
        h('section', null, h('h2', null, 'Alerts'), chk('Tell me when someone opens a transfer', 'nv'), chk('Tell me when files are downloaded', 'nd'), star('Alerts arrive as a notification and an email. They are on by default, for your security.')),
        h('section', null, h('h2', null, 'Connected services'), svc), h('section', null, h('h2', null, 'Folders'), fl),
        h('section', null, h('h2', null, 'Your plan'), h('div', { class: 'pzt-kv' }, rows.map(([k, v]) => h('div', { class: 'pzt-rrow' }, h('span', null, k), h('b', null, String(v))))), L.plan !== 'max' ? h('a', { class: 'pzt-link', href: P.cfg.membership }, 'See what Pro and Max add') : null),
        h('div', { class: 'pzt-send' }, h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: async (e) => { const btn = e.currentTarget; btn.disabled = true; const defs = { days: f.days, notify_download: f.nd, notify_view: f.nv, allow_cloud: f.cloud, allow_download: f.dl, strip_exif: f.strip }; try { await api('brand_save', { name: f.name, defaults: defs }); Object.assign(B.brand, { name: L.logo_cover ? f.name : '', defaults: defs }); toast('Saved.', 'ok'); } catch (er) { toast(er.message, 'err'); } btn.disabled = false; } }, 'Save settings'))));
    drawBrand(); drawFolders();
  }

  addEventListener('beforeunload', (e) => { if (up && up.running && !up.paused) { e.preventDefault(); e.returnValue = ''; } });
  init();
})();
