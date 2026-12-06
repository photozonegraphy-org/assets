/* PhotoZone Transfer - the receiver page (/transfer/{code}) and the request page where guests send files in (/transfer/c/{code}). */
(function () {
  'use strict';
  const P = PZT, { h, $, $$, clear, icon, fmtBytes, fmtDate, timeLeft, plural, api, toast, modal, confirmBox, copyText } = P;
  const C = P.cfg, root = $('#pztRecv');
  const star = (t) => h('p', { class: 'pzt-star' }, '* ' + t);
  let T = null, FILES = [], view = localStorage.getItem('pztView') || 'grid'; const sel = new Set();

  function shell(inner) {
    clear(root); root.dataset.tpl = (T && T.template) || 'clean';
    if (T && T.accent) root.style.setProperty('--pzt-accent', T.accent);
    root.append(h('div', { class: 'pzt-rwrap' },
      h('header', { class: 'pzt-rhead' }, T && T.logo ? h('img', { class: 'pzt-rlogo', src: T.logo, alt: '' }) : h('img', { class: 'pzt-rlogo pz', src: 'https://img.photozonegraphy.com/assets/light_logo.png', alt: 'PhotoZone Graphy' }), T ? h('span', { class: 'pzt-rsender' }, T.sender) : null),
      h('main', { class: 'pzt-rmain' }, inner),
      h('footer', { class: 'pzt-rfoot' }, h('span', null, 'Sent with ', h('a', { href: C.app + '/', rel: 'noopener' }, 'PhotoZone Transfer')), T ? h('button', { type: 'button', class: 'pzt-link', onclick: report }, 'Report this') : null)));
  }
  function gone(kind, msg) {
    const m = { expired: ['This link has expired', 'The files were removed after the sender’s time limit. Ask the sender to send them again.'], limit: ['Download limit reached', 'This link was set to work a limited number of times, and that number was reached.'], blocked: ['This transfer was removed', 'It broke our rules and is no longer available.'], missing: ['We could not find this transfer', 'The link may be wrong, or the sender deleted it.'] }[kind] || ['Not available', msg || ''];
    T = null; shell(h('div', { class: 'pzt-gone' }, h('span', { class: 'pzt-done-ic mute' }, icon(kind === 'expired' ? 'clock' : 'x', 28)), h('h1', null, m[0]), h('p', { class: 'pzt-sub' }, m[1]), h('a', { class: 'pzt-btn', href: C.app + '/' }, 'Send your own files')));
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
  function phoneQr() { modal({ title: 'Open on your phone', body: h('div', { class: 'pzt-share' }, P.qrCard(location.origin + location.pathname, 'Scan to open'), h('p', { class: 'pzt-muted center' }, 'Scan this with your phone camera to get the files there.')), actions: [{ label: 'Done' }] }); }

  /* ---------- receive ---------- */
  function receiveView() {
    const needLogin = T.needs_login, count = FILES.length, total = FILES.reduce((a, f) => a + f.size, 0);
    const list = h('div'), bar = h('div', { class: 'pzt-bulk', hidden: true });
    const dl = (ids) => (ids.length === 1 && FILES.length ? P.fileDownload({ slug: C.slug, r: C.r }, FILES.find((f) => f.id === ids[0])) : P.zipDownload({ slug: C.slug, r: C.r, fileIds: ids.length === count ? [] : ids, name: T.title || 'photozone-transfer' }));
    const sv = (ids) => (C.uid ? P.saveToCloud({ slug: C.slug, r: C.r, fileIds: ids.length === count ? [] : ids }) : (location.href = C.login));
    function drawBar() { clear(bar); bar.hidden = !sel.size; if (!sel.size) return; const ids = [...sel]; bar.append(h('b', null, sel.size + ' selected'), h('button', { type: 'button', class: 'pzt-btn pzt-sm pzt-primary', onclick: () => dl(ids), disabled: needLogin }, icon('download', 15), 'Download'),
      T.allow_cloud ? h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => sv(ids), disabled: needLogin }, icon('cloud', 15), 'Save to my Cloud') : null, h('button', { type: 'button', class: 'pzt-link', onclick: () => { sel.clear(); drawList(); } }, 'Clear')); }
    function viewer(i) {
      const f = FILES[i], box = h('div', { class: 'pzt-view' }); const nav = (d) => { a2.close(); setTimeout(() => viewer((i + d + FILES.length) % FILES.length), 0); };
      const a2 = modal({ title: f.name, wide: true, body: box, actions: [{ label: 'Download', primary: true, onClick: async () => { if (needLogin) { location.href = C.login; return false; } P.fileDownload({ slug: C.slug, r: C.r }, f); return false; } }, { label: 'Close' }] });
      box.append(h('div', { class: 'pzt-vnav' }, h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Previous file', onclick: () => nav(-1) }, icon('left', 20)), h('span', { class: 'pzt-muted' }, (i + 1) + ' of ' + FILES.length + ' · ' + fmtBytes(f.size)), h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Next file', onclick: () => nav(1) }, icon('right', 20))));
      if (!f.inline || needLogin) return box.append(h('div', { class: 'pzt-empty' }, f.thumb && !needLogin ? h('img', { src: f.thumb, alt: '' }) : icon(P.kindIcon(f.kind), 36), h('p', null, needLogin ? 'Sign in to open this file.' : 'This type cannot be previewed here. You can download it.')));
      api('pub_file', { slug: C.slug, file_id: f.id, inline: true }).then((r) => box.append(h('div', { class: 'pzt-vmedia' }, f.kind === 'video' ? h('video', { src: r.url, controls: true, playsinline: true, preload: 'metadata' }) : f.kind === 'audio' ? h('audio', { src: r.url, controls: true }) : f.kind === 'pdf' ? h('iframe', { src: r.url, title: f.name, class: 'pdf' }) : h('img', { src: r.url, alt: f.name })))).catch((e) => box.append(h('p', { class: 'pzt-err' }, e.message)));
      const onk = (e) => { if (e.key === 'ArrowRight') nav(1); else if (e.key === 'ArrowLeft') nav(-1); }; document.addEventListener('keydown', onk); const oc = a2.close; a2.close = (v) => { document.removeEventListener('keydown', onk); oc(v); };
    }
    function drawList() {
      clear(list); drawBar();
      const dirs = new Map(); FILES.forEach((f, i) => { const d = f.dir || ''; if (!dirs.has(d)) dirs.set(d, []); dirs.get(d).push([f, i]); });
      for (const [d, arr] of dirs) {
        if (dirs.size > 1 || d) list.append(h('h3', { class: 'pzt-dir' }, icon('folder', 16), d || 'Files'));
        const wrap = h('div', { class: view === 'grid' ? 'pzt-fgrid' : 'pzt-fl' });
        arr.slice(0, 800).forEach(([f, i]) => {
          const cb = h('input', { type: 'checkbox', checked: sel.has(f.id), 'aria-label': 'Select ' + f.name, onchange: (e) => { e.target.checked ? sel.add(f.id) : sel.delete(f.id); drawBar(); } });
          const dlb = h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Download ' + f.name, onclick: () => (needLogin ? (location.href = C.login) : P.fileDownload({ slug: C.slug, r: C.r }, f)) }, icon('download', 16));
          if (view === 'grid') wrap.append(h('div', { class: 'pzt-fcard' + (sel.has(f.id) ? ' on' : '') }, h('label', { class: 'pzt-fsel' }, cb), h('button', { type: 'button', class: 'pzt-fimg', onclick: () => viewer(i), 'aria-label': 'Open ' + f.name }, f.thumb ? h('img', { src: f.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ic' }, icon(P.kindIcon(f.kind), 30))), h('div', { class: 'pzt-fcap' }, h('span', { class: 'n', title: f.name }, f.name), h('span', { class: 'm' }, fmtBytes(f.size)), dlb)));
          else wrap.append(h('div', { class: 'pzt-frow' }, cb, f.thumb ? h('img', { class: 'pzt-th', src: f.thumb, alt: '' }) : h('span', { class: 'pzt-th ic' }, icon(P.kindIcon(f.kind), 18)), h('button', { type: 'button', class: 'pzt-fn link', onclick: () => viewer(i) }, f.name), h('span', { class: 'pzt-fs' }, fmtBytes(f.size)), dlb));
        });
        list.append(wrap);
      }
    }
    const savedBtn = T.allow_cloud ? h('button', { type: 'button', class: 'pzt-btn', disabled: needLogin, onclick: () => sv([]) }, icon('cloud', 16), 'Save all to my Cloud') : null;
    const links = (T.links || []).length ? h('div', { class: 'pzt-ilinks' }, T.links.map((l) => h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer nofollow' }, l.label, icon('external', 13)))) : null;
    shell(h('div', { class: 'pzt-recv-card' },
      T.template === 'photo' && T.cover ? h('div', { class: 'pzt-cover', style: { backgroundImage: 'url("' + T.cover + '")' }, role: 'img', 'aria-label': 'Cover picture' }) : null,
      h('div', { class: 'pzt-rtitle' }, h('h1', null, T.title || T.sender + ' sent you ' + plural(count, 'file')), h('p', { class: 'pzt-sub' }, plural(count, 'file') + ' · ' + fmtBytes(total) + ' · ' + timeLeft(T.expires_at) + (T.downloads_left !== null ? ' · ' + plural(T.downloads_left, 'download') + ' left' : ''))),
      T.message ? h('p', { class: 'pzt-msg' }, T.message) : null, links, needLogin ? loginCard() : null,
      h('div', { class: 'pzt-ractions' }, h('button', { type: 'button', class: 'pzt-btn pzt-primary pzt-lg', disabled: needLogin, onclick: () => dl(FILES.map((f) => f.id)) }, icon('download', 18), count === 1 ? 'Download' : 'Download all'), savedBtn,
        h('button', { type: 'button', class: 'pzt-btn', onclick: phoneQr }, icon('phone', 16), 'Open on my phone'),
        h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': view === 'grid' ? 'Show as list' : 'Show as grid', onclick: () => { view = view === 'grid' ? 'list' : 'grid'; localStorage.setItem('pztView', view); drawList(); } }, icon(view === 'grid' ? 'list' : 'grid', 18))),
      T.allow_cloud && !C.uid && !needLogin ? star('Sign in to save these files straight to your PhotoZone Cloud.') : null, bar, list));
    drawList();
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
      S.files.slice(0, 100).forEach((x, i) => list.append(h('div', { class: 'pzt-frow' }, h('span', { class: 'pzt-th ic' }, icon('file', 18)), h('span', { class: 'pzt-fn' }, (x.dir ? x.dir + '/' : '') + x.file.name), h('span', { class: 'pzt-fs' }, fmtBytes(x.file.size)), h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Remove', onclick: () => { S.files.splice(i, 1); draw(); } }, icon('x', 16)))));
      if (S.files.length) list.append(h('div', { class: 'pzt-sum-r' }, h('b', null, plural(S.files.length, 'file')), h('span', null, fmtBytes(tot) + (room !== null ? ' of ' + fmtBytes(room) + ' allowed' : ''))), over ? h('p', { class: 'pzt-err' }, 'That is more than ' + T.sender + ' can receive in this request.') : null);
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
      clear(out); out.append(h('div', { class: 'pzt-done' }, h('span', { class: 'pzt-done-ic' }, icon(ok ? 'check' : 'x', 28)), h('h1', null, ok ? 'Sent' : 'Nothing was sent'), h('p', { class: 'pzt-sub' }, ok ? plural(ok, 'file') + ' sent to ' + T.sender + '.' : errs[0] ? errs[0].error : ''), errs.length && ok ? h('p', { class: 'pzt-err' }, errs.length + ' could not be sent: ' + errs[0].error) : null,
        h('button', { type: 'button', class: 'pzt-btn', onclick: () => { S.files = []; clear(out); btn.disabled = true; draw(); } }, 'Send more')));
    };
    shell(h('div', { class: 'pzt-recv-card' }, h('div', { class: 'pzt-rtitle' }, h('h1', null, T.title || T.sender + ' asked for your files'), h('p', { class: 'pzt-sub' }, 'Open until ' + fmtDate(T.expires_at) + ' · ' + timeLeft(T.expires_at))),
      T.message ? h('p', { class: 'pzt-msg' }, T.message) : null, needLogin ? loginCard() : null,
      h('div', { class: 'pzt-two' }, name, email), drop, list, h('div', { class: 'pzt-send left' }, btn), out,
      h('p', { class: 'pzt-star' }, '* Your name goes to ' + T.sender + ' with the files. You do not need an account.')));
    draw();
  }

  async function boot() {
    try {
      if (C.mode === 'request') { const r = await api('col_info', { slug: C.slug }); T = r.transfer; if (T.locked) return unlockView(); return requestView(); }
      const r = await api('pub_view', { slug: C.slug, r: C.r }); T = r.transfer; if (T.locked) return unlockView(); FILES = r.files; sel.clear(); return receiveView();
    } catch (e) { gone(e.data && e.data.gone || 'missing', e.message); }
  }
  boot();
})();
