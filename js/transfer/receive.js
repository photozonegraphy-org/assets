/* PhotoZone Transfer - the receiver page (/transfer/{code}) and the request page where guests send files in (/transfer/c/{code}). */
(function () {
  'use strict';
  const P = PZT, { h, $, $$, clear, icon, fmtBytes, fmtDate, timeLeft, plural, api, toast, modal, confirmBox, copyText } = P;
  const C = P.cfg, root = $('#pztRecv');
  const star = (t) => h('p', { class: 'pzt-star' }, '* ' + t);
  let T = null, FILES = [], view = localStorage.getItem('pztView') || 'grid'; const sel = new Set();

  /* The sender's PhotoZone profile as a header: full-width banner, picture on the left, name and @username. Name, username and picture open the profile. */
  function profileHead() {
    const P = T && T.profile; if (!P) return null;
    const ban = T.banner, open = 'Open ' + P.name + ' on PhotoZone';
    const first = (P.name || P.username || '?').trim().charAt(0).toUpperCase();
    const tick = h('span', { class: 'pzt-pver', title: 'Verified', html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1d9bf0"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
    return h('section', { class: 'pzt-prof' + (ban ? ' hasban' : '') },
      ban ? h('div', { class: 'pzt-pban' }, h('img', { src: ban, alt: '' })) : null,
      h('div', { class: 'pzt-pin' },
        h('a', { class: 'pzt-ppfp', href: P.url, 'aria-label': open }, P.pfp ? h('img', { src: P.pfp, alt: '' }) : h('span', { class: 'pzt-pini' }, first)),
        h('div', { class: 'pzt-pwho' },
          h('h2', { class: 'pzt-pname' }, h('a', { href: P.url }, P.name), P.verified ? tick : null),
          h('a', { class: 'pzt-puser', href: P.url }, '@' + P.username),
          P.uid ? h('span', { class: 'pzt-pid' }, h('b', null, 'ID'), P.uid) : null),
        T.logo ? h('img', { class: 'pzt-plogo', src: T.logo, alt: '' }) : null));
  }
  function shell(inner) {
    clear(root);
    const prof = profileHead();
    if (prof) root.append(prof);
    root.append(h('div', { class: 'pzt-rwrap' },
      !prof && T && T.banner ? h('div', { class: 'pzt-banner' }, h('img', { src: T.banner, alt: '' })) : null,
      prof ? null : h('header', { class: 'pzt-rhead' }, T && T.logo ? h('img', { class: 'pzt-rlogo', src: T.logo, alt: '' }) : h('img', { class: 'pzt-rlogo pz', src: 'https://img.photozonegraphy.com/assets/light_logo.png', alt: 'PhotoZone Graphy' }), T ? h('span', { class: 'pzt-rsender' }, T.sender) : null),
      h('main', { class: 'pzt-rmain' }, inner),
      h('footer', { class: 'pzt-rfoot' }, h('span', null, 'Sent with ', h('a', { href: C.app + '/', rel: 'noopener' }, 'PhotoZone Transfer')), T ? h('button', { type: 'button', class: 'pzt-link', onclick: report }, 'Report this') : null)));
  }
  const GONE = {
    expired: ['This link has expired', 'The files were removed after the sender\u2019s time limit. Ask the sender to send them again.'],
    revoked: ['The sender turned this link off', 'You cannot get these files any more. Ask the sender if you need them again.'],
    limit: ['Download limit reached', 'This link was set to work a limited number of times, and that number was reached.'],
    blocked: ['This transfer was removed', 'It broke our rules and is no longer available.'],
    missing: ['This transfer is gone', 'The sender closed it, or the link is not right. Ask the sender for a new one.'],
  };
  function gone(kind, msg) {
    stopPing(); $$('.pzt-modal').forEach((x) => { if (x.parentElement && x.parentElement !== document.body) x.parentElement.remove(); }); document.body.classList.remove('pzt-noscroll'); const m = GONE[kind] || ['This link does not work', msg || 'Please ask the sender for a new link.'];
    const keep = T; T = keep && { sender: keep.sender, logo: keep.logo, banner: keep.banner, profile: keep.profile }; shell(h('div', { class: 'pzt-gone' }, h('span', { class: 'pzt-done-ic mute' }, icon(kind === 'expired' ? 'clock' : kind === 'revoked' ? 'pause' : 'x', 28)), h('h1', null, m[0]), h('p', { class: 'pzt-sub' }, m[1]), h('a', { class: 'pzt-btn', href: C.app + '/' }, 'Send your own files')));
    const rf = $('.pzt-rfoot button'); if (rf) rf.remove(); T = null;
  }
  /* The page asks every 7 seconds whether it still has access. If the sender closed, turned off or deleted it, or it expired, the message appears at once. */
  let pingT = null, lastFiles = -1;
  function stopPing() { if (pingT) { clearInterval(pingT); pingT = null; } }
  function startPing(onChange) {
    stopPing();
    pingT = setInterval(async () => {
      if (document.hidden) return;
      try {
        const r = await api(C.mode === 'request' ? 'col_info' : 'pub_ping', { slug: C.slug });
        const x = r.transfer || r; if (T) { T.expires_at = x.expires_at || T.expires_at; }
        if (C.mode === 'request') return;
        if (x.allow_download !== undefined && T && x.allow_download !== T.allow_download) { T.allow_download = x.allow_download; onChange && onChange('flags'); }
        if (T && lastFiles >= 0 && x.files !== lastFiles) { lastFiles = x.files; onChange && onChange('files'); }
      } catch (e) { if (e.data && e.data.gone) gone(e.data.gone, e.message); }
    }, 7000);
  }
  async function report() {
    const why = h('select', { class: 'pzt-input' }, [['illegal', 'Illegal content'], ['malware', 'Virus or harmful files'], ['copyright', 'Copyright'], ['private', 'Private information'], ['other', 'Something else']].map(([v, l]) => h('option', { value: v }, l)));
    const note = h('textarea', { class: 'pzt-input', rows: 3, maxlength: 500, placeholder: 'Tell us more (optional)' });
    modal({ title: 'Report this transfer', body: h('div', { class: 'pzt-form' }, h('label', { class: 'pzt-field' }, h('span', { class: 'pzt-label' }, 'Reason'), why), h('label', { class: 'pzt-field' }, h('span', { class: 'pzt-label' }, 'Details'), note)),
      actions: [{ label: 'Cancel' }, { label: 'Send report', primary: true, onClick: async () => { await api('pub_report', { slug: C.slug, reason: why.value, note: note.value }); toast('Thank you. We will look at it.', 'ok'); } }] });
  }
  function unlockView() {
    const pw = h('input', { class: 'pzt-input', type: 'password', autocomplete: 'current-password', placeholder: 'Password', 'aria-label': 'Password' });
    const go = async () => { try { await api('pub_unlock', { slug: C.slug, password: pw.value }); boot(); } catch (e) { toast(e.message, 'err'); pw.select(); } };
    pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    shell(h('div', { class: 'pzt-gone' }, h('span', { class: 'pzt-done-ic mute' }, icon('lock', 26)), h('h1', null, T.sender + ' protected this ' + (C.mode === 'request' ? 'request' : 'transfer')), h('p', { class: 'pzt-sub' }, 'Enter the password to continue.'),
      h('div', { class: 'pzt-linkrow narrow' }, pw, h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: go }, 'Continue'))));
    setTimeout(() => pw.focus(), 50);
  }
  function loginCard() {
    return h('div', { class: 'pzt-signin' }, h('div', null, h('b', null, 'Sign in to PhotoZone to continue'), h('p', { class: 'pzt-muted' }, 'The sender asked that receivers sign in. It is free and takes a minute.')),
      h('div', { class: 'pzt-actions' }, h('a', { class: 'pzt-btn pzt-primary', href: C.login }, 'Sign in'), h('a', { class: 'pzt-btn', href: C.signup }, 'Create an account')));
  }
  function phoneQr() { modal({ title: 'Open on another device', body: h('div', { class: 'pzt-share' }, P.qrCard(location.origin + location.pathname, 'Scan to open'), h('p', { class: 'pzt-muted center' }, 'Scan this with your phone or tablet camera to open the files there.')), actions: [{ label: 'Done' }] }); }

  /* ---------- receive ---------- */
  const RP = 24;
  function receiveView() {
    let page = 0, q = '', count = RP, io = null;
    const mode = () => ({ needLogin: T.needs_login, canDl: T.allow_download && !T.needs_login });
    const list = h('div'), bar = h('div', { class: 'pzt-bulk', hidden: true }), head = h('div'), actions = h('div', { class: 'pzt-ractions' }), tool = h('div', { class: 'pzt-ltool' });
    const shown = () => FILES.filter((f) => !q || (f.dir + '/' + f.name).toLowerCase().includes(q));
    const total = () => Math.max(T.total_bytes || 0, FILES.reduce((a, f) => a + f.size, 0));
    const count_n = () => Math.max(T.file_count || 0, FILES.length);
    const dl = (ids) => { const all = ids.length === FILES.length; return ids.length === 1 && FILES.length > 1 ? P.fileDownload({ slug: C.slug, r: C.r }, FILES.find((f) => f.id === ids[0])) : P.zipDownload({ slug: C.slug, r: C.r, fileIds: all ? [] : ids, name: T.title || 'photozone-transfer' }); };
    const sv = (ids) => (C.uid ? P.saveToCloud({ slug: C.slug, r: C.r, fileIds: ids.length === FILES.length ? [] : ids }) : (location.href = C.login));
    function drawBar() {
      clear(bar); bar.hidden = !sel.size; if (!sel.size) return; const ids = [...sel], m = mode();
      P.add(bar, [h('b', null, sel.size + ' selected'), m.canDl ? h('button', { type: 'button', class: 'pzt-btn pzt-sm pzt-primary', onclick: () => dl(ids) }, icon('download', 15), 'Download') : null,
        T.allow_cloud && m.canDl ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => sv(ids) }, icon('cloud', 15), 'Save to my Cloud') : null, h('button', { type: 'button', class: 'pzt-link', onclick: () => { sel.clear(); drawList(); } }, 'Clear')]);
    }
    function viewer(i) {
      const f = FILES[i], box = h('div', { class: 'pzt-view' }), m = mode(); const nav = (d) => { a2.close(); setTimeout(() => viewer((i + d + FILES.length) % FILES.length), 0); };
      const a2 = modal({ title: f.name, wide: true, body: box, actions: [m.canDl ? { label: 'Download', primary: true, onClick: async () => { P.fileDownload({ slug: C.slug, r: C.r }, f); return false; } } : null, { label: 'Close' }].filter(Boolean) });
      box.append(h('div', { class: 'pzt-vnav' }, h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Previous file', onclick: () => nav(-1) }, icon('left', 20)), h('span', { class: 'pzt-muted' }, (i + 1) + ' of ' + FILES.length + ' · ' + fmtBytes(f.size)), h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Next file', onclick: () => nav(1) }, icon('right', 20))));
      if (!f.inline) return P.add(box, [h('div', { class: 'pzt-empty' }, f.thumb ? h('img', { src: f.thumb, alt: '' }) : icon(P.kindIcon(f.kind), 36), h('p', null, 'This type cannot be previewed here.' + (m.canDl ? ' You can download it.' : '')))]);
      api('pub_file', { slug: C.slug, file_id: f.id, inline: true }).then((r) => P.add(box, [h('div', { class: 'pzt-vmedia' }, f.kind === 'video' ? h('video', { src: r.url, controls: true, playsinline: true, preload: 'metadata', controlsList: m.canDl ? '' : 'nodownload' }) : f.kind === 'audio' ? h('audio', { src: r.url, controls: true, controlsList: m.canDl ? '' : 'nodownload' }) : f.kind === 'pdf' ? h('iframe', { src: r.url, title: f.name, class: 'pdf' }) : h('img', { src: r.url, alt: f.name }))])).catch((e) => { if (e.data && e.data.gone) { a2.close(); gone(e.data.gone, e.message); } else box.append(h('p', { class: 'pzt-err' }, e.message)); });
      const onk = (e) => { if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1); }; document.addEventListener('keydown', onk); const oc = a2.close; a2.close = (v) => { document.removeEventListener('keydown', onk); oc(v); };
    }
    function drawList() {
      clear(list); drawBar(); const fs = shown(), m = mode(); if (io) { io.disconnect(); io = null; } count = Math.max(count, RP);
      if (!fs.length) return P.add(list, [h('div', { class: 'pzt-empty' }, h('p', null, FILES.length ? 'No file matches.' : 'There are no files in this transfer.'))]);
      const wrap = h('div', { class: view === 'grid' ? 'pzt-fgrid' : 'pzt-fl' });
      const addCard = (f) => {
        const i = FILES.indexOf(f);
        const cb = m.canDl ? h('input', { type: 'checkbox', checked: sel.has(f.id), 'aria-label': 'Select ' + f.name, onchange: (e) => { e.target.checked ? sel.add(f.id) : sel.delete(f.id); drawBar(); } }) : null;
        const dlb = m.canDl ? h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Download ' + f.name, onclick: () => P.fileDownload({ slug: C.slug, r: C.r }, f) }, icon('download', 16)) : null;
        const sub = fmtBytes(f.size) + (f.dir ? ' · ' + f.dir : '');
        if (view === 'grid') P.add(wrap, [h('div', { class: 'pzt-fcard' + (sel.has(f.id) ? ' on' : '') }, cb ? h('label', { class: 'pzt-fsel' }, cb) : null, h('button', { type: 'button', class: 'pzt-fimg', onclick: () => viewer(i), 'aria-label': 'Open ' + f.name }, f.thumb ? h('img', { src: f.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ic' }, icon(P.kindIcon(f.kind), 30))), h('div', { class: 'pzt-fcap' }, h('span', { class: 'n', title: f.name }, f.name), h('span', { class: 'm' }, sub), dlb))]);
        else P.add(wrap, [h('div', { class: 'pzt-frow' }, cb, f.thumb ? h('img', { class: 'pzt-th', src: f.thumb, alt: '' }) : h('span', { class: 'pzt-th ic' }, icon(P.kindIcon(f.kind), 18)), h('button', { type: 'button', class: 'pzt-fn link', onclick: () => viewer(i) }, (f.dir ? f.dir + '/' : '') + f.name), h('span', { class: 'pzt-fs' }, fmtBytes(f.size)), dlb)]);
      };
      fs.slice(0, count).forEach(addCard); list.append(wrap);
      if (count < fs.length) {   // endless scroll: the next files are added a moment before the end of the list comes into view
        const end = h('div', { class: 'pzt-muted center', style: 'padding:18px' }, 'Loading more…'); list.append(end);
        if ('IntersectionObserver' in window) { io = new IntersectionObserver((en) => { if (!en.some((x) => x.isIntersecting)) return; const from = count; count += RP * 2; fs.slice(from, count).forEach(addCard); if (count >= fs.length) { io.disconnect(); io = null; end.remove(); } }, { rootMargin: '900px 0px' }); io.observe(end); }
        else { count = fs.length; fs.slice(RP).forEach(addCard); end.remove(); }
      }
    }
    function drawHead() {
      clear(head); clear(actions); clear(tool); const m = mode(), n = count_n();
      P.add(head, [h('div', { class: 'pzt-rtitle' }, h('h1', null, T.title || ((T.profile && T.profile.name) || T.sender) + ' sent you ' + plural(n, 'file')), h('p', { class: 'pzt-sub' }, plural(n, 'file') + ' · ' + fmtBytes(total()) + ' · ' + timeLeft(T.expires_at) + (T.downloads_left !== null && T.downloads_left !== undefined ? ' · ' + plural(T.downloads_left, 'download') + ' left' : ''))),
        T.message ? h('p', { class: 'pzt-msg' }, T.message) : null, (T.links || []).length ? h('div', { class: 'pzt-ilinks' }, T.links.map((l) => h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer nofollow' }, l.label, icon('external', 13)))) : null,
        m.needLogin ? loginCard() : null, !T.allow_download && !m.needLogin ? star('The sender turned off downloads for this link. You can preview the files here.') : null]);
      if (m.needLogin) return;
      if (m.canDl) P.add(actions, [h('button', { type: 'button', class: 'pzt-btn pzt-primary pzt-lg', onclick: () => dl(FILES.map((f) => f.id)) }, icon('download', 18), n === 1 ? 'Download' : 'Download all'), T.allow_cloud ? h('button', { type: 'button', class: 'pzt-btn', onclick: () => sv([]) }, icon('cloud', 16), 'Save to my Cloud') : null]);
      P.add(actions, [h('button', { type: 'button', class: 'pzt-btn', onclick: phoneQr }, icon('phone', 16), 'Open on another device')]);
      P.add(tool, [h('span', { class: 'pzt-tlabel' }, plural(n, 'file')),
        FILES.length > RP ? h('input', { class: 'pzt-input sm', type: 'search', placeholder: 'Find a file', 'aria-label': 'Find a file', oninput: debounce((e) => { q = e.target.value.trim().toLowerCase(); page = 0; count = RP; drawList(); }, 200) }) : null,
        h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': view === 'grid' ? 'Show as list' : 'Show as grid', onclick: () => { view = view === 'grid' ? 'list' : 'grid'; localStorage.setItem('pztView', view); drawList(); } }, icon(view === 'grid' ? 'list' : 'grid', 18))]);
    }
    shell(h('div', { class: 'pzt-recv-card' }, head, actions, T.allow_cloud && !C.uid && !T.needs_login && T.allow_download ? star('Sign in to save these files straight to your PhotoZone Cloud.') : null, tool, bar, list));
    drawHead(); if (!T.needs_login) drawList(); lastFiles = T.needs_login ? -1 : FILES.length;
    startPing(async (what) => {
      if (what === 'files') { try { const r = await api('pub_view', { slug: C.slug, r: C.r }); T = Object.assign(T, r.transfer); FILES = r.files || FILES; sel.clear(); lastFiles = FILES.length; drawHead(); drawList(); } catch (e) { if (e.data && e.data.gone) gone(e.data.gone, e.message); } }
      else { sel.clear(); drawHead(); drawList(); }
    });
    setInterval(() => { const s = $('.pzt-rtitle .pzt-sub'); if (s && T) s.textContent = plural(count_n(), 'file') + ' · ' + fmtBytes(total()) + ' · ' + timeLeft(T.expires_at) + (T.downloads_left !== null && T.downloads_left !== undefined ? ' · ' + plural(T.downloads_left, 'download') + ' left' : ''); }, 30000);
  }

  /* ---------- request: guests send files to the owner ---------- */
  function requestView() {
    const f = { name: '', email: '' }; let up = null, S = { files: [] };
    const needLogin = T.needs_login;
    const name = h('input', { class: 'pzt-input', maxlength: 80, placeholder: 'Your name', autocomplete: 'name', 'aria-label': 'Your name', oninput: () => (f.name = name.value.trim()) });
    const email = h('input', { class: 'pzt-input', type: 'email', maxlength: 190, placeholder: 'Your email (optional)', autocomplete: 'email', 'aria-label': 'Your email', oninput: () => (f.email = email.value.trim()) });
    const list = h('div', { class: 'pzt-flist' }), btn = h('button', { type: 'button', class: 'pzt-btn pzt-primary pzt-lg', disabled: true }, icon('send', 18), 'Send files'), out = h('div');
    const fin = h('input', { type: 'file', multiple: true, hidden: true }), din = h('input', { type: 'file', multiple: true, webkitdirectory: true, hidden: true });
    const room = T.room;
    const add = (arr) => { S.files.push(...arr); draw(); };
    const fromIn = (i) => Array.from(i.files).map((x) => { const rp = x.webkitRelativePath || ''; return { file: x, dir: rp.includes('/') ? rp.slice(0, rp.lastIndexOf('/')) : '' }; });
    fin.onchange = () => { add(fromIn(fin)); fin.value = ''; }; din.onchange = () => { add(fromIn(din)); din.value = ''; };
    function draw() {
      clear(list); const tot = S.files.reduce((a, x) => a + x.file.size, 0), over = room !== null && tot > room;
      S.files.slice(0, 100).forEach((x, i) => P.add(list, [h('div', { class: 'pzt-frow' }, h('span', { class: 'pzt-th ic' }, icon('file', 18)), h('span', { class: 'pzt-fn' }, (x.dir ? x.dir + '/' : '') + x.file.name), h('span', { class: 'pzt-fs' }, fmtBytes(x.file.size)), h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Remove', onclick: () => { S.files.splice(i, 1); draw(); } }, icon('x', 16)))]));
      if (S.files.length) P.add(list, [h('div', { class: 'pzt-sum-r' }, h('b', null, plural(S.files.length, 'file')), h('span', null, fmtBytes(tot) + (room !== null ? ' of ' + fmtBytes(room) + ' allowed' : ''))), over ? h('p', { class: 'pzt-err' }, 'That is more than ' + T.sender + ' can receive in this request.') : null]);
      btn.disabled = !S.files.length || over || needLogin;
    }
    const drop = h('div', { class: 'pzt-drop', tabindex: 0, role: 'button', 'aria-label': 'Add files', onclick: (e) => { if (!e.target.closest('button')) fin.click(); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin.click(); } } },
      h('span', { class: 'pzt-drop-ic' }, icon('upload', 28)), h('h2', null, 'Drop files here'), h('p', null, room !== null ? 'Up to ' + fmtBytes(room) + ' can still be sent.' : 'Photos, videos, documents and folders.'),
      h('div', { class: 'pzt-drop-btns' }, h('button', { type: 'button', class: 'pzt-btn pzt-primary', onclick: () => fin.click() }, icon('plus', 16), 'Add files'), h('button', { type: 'button', class: 'pzt-btn', onclick: () => din.click() }, icon('folder', 16), 'Add folder')), fin, din);
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); })); ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', async (e) => { const items = Array.from(e.dataTransfer.items || []).map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean); const outA = [];
      const walk = async (en, p) => { if (en.isFile) { const x = await new Promise((r) => en.file(r, () => r(null))); if (x) outA.push({ file: x, dir: p }); } else if (en.isDirectory) { const rd = en.createReader(), np = p ? p + '/' + en.name : en.name; let b; do { b = await new Promise((r) => rd.readEntries(r, () => r([]))); for (const c of b) await walk(c, np); } while (b.length); } };
      if (items.length) for (const en of items) await walk(en, ''); else for (const x of e.dataTransfer.files) outA.push({ file: x, dir: '' }); add(outA); });
    btn.onclick = async () => {
      if (!f.name) { toast('Please enter your name first.', 'err'); name.focus(); return; }
      btn.disabled = true; const prog = h('div', { class: 'pzt-pbox' }); clear(out); out.append(prog);
      up = new P.Uploader({ mode: 'collect', ctx: { slug: C.slug, name: f.name, email: f.email }, thumbMax: 262144, onUpdate: (u) => { const s = u.stats(), pct = Math.min(100, (s.bytesDone / Math.max(1, s.bytesTotal)) * 100); clear(prog); prog.append(h('div', { class: 'pzt-prow' }, h('b', null, Math.floor(pct) + '%'), h('span', null, fmtBytes(s.bytesDone) + ' of ' + fmtBytes(s.bytesTotal)), h('span', { class: 'pzt-muted' }, u.running ? P.fmtSpeed(s.speed) : '')), h('div', { class: 'pzt-bar lg' }, h('i', { style: { width: pct + '%' } })), h('p', { class: 'pzt-muted' }, plural(s.done, 'file') + ' sent' + (s.failed ? ', ' + s.failed + ' failed' : '') + '. Keep this page open.')); } });
      up.add(S.files); await up.run(); const s = up.stats(); const errs = up.items.filter((i) => i.state === 'error'); const ok = s.done; up.destroy();
      clear(out); P.add(out, [h('div', { class: 'pzt-done' }, h('span', { class: 'pzt-done-ic' }, icon(ok ? 'check' : 'x', 28)), h('h1', null, ok ? 'Sent' : 'Nothing was sent'), h('p', { class: 'pzt-sub' }, ok ? plural(ok, 'file') + ' sent to ' + T.sender + '.' : errs[0] ? errs[0].error : ''), errs.length && ok ? h('p', { class: 'pzt-err' }, errs.length + ' could not be sent: ' + errs[0].error) : null,
        h('button', { type: 'button', class: 'pzt-btn', onclick: () => { S.files = []; clear(out); btn.disabled = true; draw(); } }, 'Send more'))]);
    };
    shell(h('div', { class: 'pzt-recv-card' }, h('div', { class: 'pzt-rtitle' }, h('h1', null, T.title || T.sender + ' asked for your files'), h('p', { class: 'pzt-sub' }, 'Open until ' + fmtDate(T.expires_at) + ' · ' + timeLeft(T.expires_at))),
      T.message ? h('p', { class: 'pzt-msg' }, T.message) : null, needLogin ? loginCard() : null,
      h('div', { class: 'pzt-two' }, name, email), drop, list, h('div', { class: 'pzt-send left' }, btn), out,
      h('p', { class: 'pzt-star' }, '* Your name goes to ' + T.sender + ' with the files. You do not need an account.')));
    draw();
  }

  async function boot() {
    try {
      if (C.mode === 'request') { const r = await api('col_info', { slug: C.slug }); T = r.transfer; startPing(); if (T.locked) return unlockView(); return requestView(); }
      const r = await api('pub_view', { slug: C.slug, r: C.r }); T = r.transfer; if (T.locked) return unlockView(); FILES = r.files || []; sel.clear(); return receiveView();
    } catch (e) { gone((e.data && e.data.gone) || 'other', e.message); }
  }
  boot();
})();
