/**
 * PhotoZone Cloud — the share window.  Tabs: Email · Link · Settings · Design.   Every tab stays alive, so nothing you type is lost when you switch.
 * The link is made as soon as the window opens (with your saved choices) and is removed again if you close the window without using it.
 * PZCShare.open(ids, opts, ctx) — new share      PZCShare.show(share, ctx) — an existing share from the Shared list
 * Social icons come from Font Awesome, which cloud/index.php loads.
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h;
  const HOURS = [[1, '1 hour'], [24, '1 day'], [168, '7 days'], [720, '30 days'], [4320, '6 months'], [8760, '1 year']];
  const EXTEND = [[24, '1 day'], [168, '7 days'], [720, '30 days'], [4320, '6 months'], [8760, '1 year']];
  const TEMPLATES = [[1, 'Clean'], [2, 'Dark'], [3, 'Glass'], [4, 'Studio']];
  const ACCENTS = ['#2855a0', '#4f46e5', '#0f766e', '#15803d', '#be123c', '#b45309', '#111827'];
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const EMAIL = /[^\s<>,;"']+@[^\s<>,;"']+\.[^\s<>,;"']+/;
  const enc = encodeURIComponent;

  async function collage(urls) {
    const imgs = [];
    for (const u of urls.slice(0, 6)) { try { const r = await fetch(u); if (r.ok) imgs.push(await createImageBitmap(await r.blob())); } catch (_) { } }
    if (!imgs.length) return null;
    const W = 1200, H = 630, g = 6, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.fillStyle = '#f2efe9'; x.fillRect(0, 0, W, H);
    const cell = (im, cx, cy, cw, ch) => { const s = Math.max(cw / im.width, ch / im.height), sw = cw / s, sh = ch / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, cx, cy, cw, ch); };
    const n = imgs.length;
    if (n === 1) cell(imgs[0], 0, 0, W, H);
    else if (n === 2) { cell(imgs[0], 0, 0, W / 2 - g / 2, H); cell(imgs[1], W / 2 + g / 2, 0, W / 2 - g / 2, H); }
    else if (n === 3) { cell(imgs[0], 0, 0, W * 0.62 - g / 2, H); cell(imgs[1], W * 0.62 + g / 2, 0, W * 0.38 - g / 2, H / 2 - g / 2); cell(imgs[2], W * 0.62 + g / 2, H / 2 + g / 2, W * 0.38 - g / 2, H / 2 - g / 2); }
    else { const cols = n === 4 ? 2 : 3, cw = (W - g * (cols - 1)) / cols, ch = (H - g) / 2; imgs.forEach((im, i) => cell(im, (i % cols) * (cw + g), Math.floor(i / cols) * (ch + g), cw, ch)); }
    imgs.forEach((im) => im.close && im.close());
    for (const q of [0.85, 0.7, 0.55]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 260000) return d; }
    return c.toDataURL('image/jpeg', 0.4);
  }
  const smallLogo = (file) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { const s = Math.min(1, 320 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); };
    im.onerror = () => rej(new Error('That file is not a picture.')); im.src = URL.createObjectURL(file);
  });

  function build(init, ctx) {
    const st = ctx.settings(), d0 = Object.assign({ hours: 168, allow: true, open: true, short: false, remember: true }, st.shareDefaults || {});
    const S = { share: init.share || null, existing: !!init.share, items: init.ids || [], opts: init.opts || {}, tab: 'link', lim: null, short: '', used: false, busy: false, hasPass: !!(init.share && init.share.has_password), design: { tpl: 1, accent: '#2855a0', title: '', message: '', logo: 'keep' } };
    const root = h('div', { class: 'pzs-m' });
    const title = h('h3'), sub = h('p', { class: 'pzs-sub' });
    const in_ = (type, ph, extra) => h('input', Object.assign({ class: 'pzs-in', type, placeholder: ph }, extra || {}));
    const link = () => S.short || (S.share && S.share.url) || '';

    /* ===== Settings controls (created once) ===== */
    let hours = d0.hours;
    const hoursBar = h('div', { class: 'pzs-seg' }), allow = h('input', { type: 'checkbox' }), openT = h('input', { type: 'checkbox' }), remember = h('input', { type: 'checkbox' });
    allow.checked = !!d0.allow; openT.checked = d0.open !== false; remember.checked = d0.remember !== false;
    const pass = in_('password', 'Optional password', { autocomplete: 'new-password', maxlength: '128' }), max = in_('number', 'No limit', { min: '1' }), label = in_('text', 'Only you see this', { maxlength: '120' });
    if (S.opts.name && S.opts.folderId) label.value = S.opts.name;
    const applyBtn = h('button', { type: 'button', class: 'pzs-primary', text: 'Apply changes', hidden: true });
    const markDirty = () => { if (!S.existing && S.share) { applyBtn.hidden = false; } };
    const drawHours = () => hoursBar.replaceChildren(...HOURS.map(([v, t]) => h('button', { type: 'button', class: v === hours ? 'on' : '', text: t, onclick: () => { if (S.existing) return; hours = v; drawHours(); markDirty(); } })));
    [allow, openT, pass, max, label].forEach((c) => c.addEventListener('input', markDirty));[allow, openT].forEach((c) => c.addEventListener('change', markDirty));
    drawHours();

    const createBody = () => Object.assign({ action: 'create', hours, allow_download: allow.checked, password: pass.value, max_downloads: max.value || null, label: label.value }, S.opts.folderId ? { folder_id: S.opts.folderId } : { file_ids: S.items });
    const cutNote = h('p', { class: 'pzs-hint', hidden: true });
    const showCut = (r) => {
      const cut = r.folder_total > r.item_count;
      cutNote.hidden = !cut;
      if (!cut) return;
      cutNote.textContent = 'This folder has ' + r.folder_total.toLocaleString() + ' files. This link includes the newest ' + r.item_count.toLocaleString() + ', the most your plan allows in one link. To share the rest, select them and make another link, or upgrade your plan.';
      PZC.toast('Only ' + r.item_count.toLocaleString() + ' of ' + r.folder_total.toLocaleString() + ' files are in this link.');
    };
    async function create() {
      S.busy = true; paint();
      try {
        const r = await PZC.api('shares.php', { body: createBody() });
        S.share = r; showCut(r); S.hasPass = !!pass.value; S.short = ''; S.busy = false; applyBtn.hidden = true;
        st.shareDefaults = remember.checked ? { hours, allow: allow.checked, open: openT.checked, short: shortT.checked, remember: true } : { remember: false }; ctx.save();
        if (!openT.checked) { try { await PZC.api('share-options.php', { body: { url: r.url, allow_open: false } }); } catch (_) { } }
        const urls = ctx.previews ? ctx.previews(S.items) : [];
        if (urls.length && !S.hasPass) collage(urls).then((img) => img && PZC.api('share-design.php', { body: { url: r.url, preview: img } })).catch(() => { });
        if (shortT.checked) await shortLink();
      } catch (e) { S.busy = false; PZC.toast(e.message, 'err'); }
      paint();
    }
    async function recreate() { if (S.share && !S.existing) { try { await PZC.api('shares.php', { body: { action: 'delete', share_id: S.share.id } }); } catch (_) { } S.share = null; S.short = ''; } await create(); }
    applyBtn.addEventListener('click', recreate);
    async function shortLink() { try { const s = await PZC.api('share-email.php', { body: { action: 'short', url: S.share.url } }); S.short = s.short; } catch (_) { } paint(); }

    /* ===== EMAIL ===== */
    const rows = [], people = h('div', { class: 'pzs-people' }), msg = h('textarea', { class: 'pzs-in', rows: 2, maxlength: '300', placeholder: 'Add a message (optional)' });
    const quota = h('p', { class: 'pzs-quota', text: ' ' }), out = h('div', { class: 'pzs-out' }), sendBtn = h('button', { type: 'button', class: 'pzs-primary', text: 'Send email' });
    const addBtn = h('button', { type: 'button', class: 'pzs-add', text: '+ Add another person' });
    const maxPeople = () => (S.lim ? S.lim.max_recipients : 2);
    const addRow = () => {
      const name = in_('text', 'Name (optional)', { maxlength: '60', autocomplete: 'off' }), email = in_('email', 'name@example.com', { autocomplete: 'off', inputmode: 'email' });
      const av = h('span', { class: 'pzs-av', text: '+' }), upd = () => { av.textContent = (name.value || email.value || '+').trim().charAt(0).toUpperCase() || '+'; }; name.addEventListener('input', upd); email.addEventListener('input', upd);
      const row = { name, email }; const rm = h('button', { type: 'button', class: 'pzs-x', 'aria-label': 'Remove', text: '×', onclick: () => { if (rows.length > 1) { rows.splice(rows.indexOf(row), 1); row.node.remove(); addBtn.hidden = false; } else { name.value = email.value = ''; upd(); } } });
      row.node = h('div', { class: 'pzs-person' }, av, h('div', { class: 'pzs-pf' }, name, email), rm); rows.push(row); people.append(row.node);
    };
    addRow();
    addBtn.addEventListener('click', () => { if (rows.length >= maxPeople()) return PZC.toast('You can email up to ' + maxPeople() + ' people at a time.'); addRow(); addBtn.hidden = rows.length >= maxPeople(); });
    const paintQuota = () => { if (S.lim) { quota.textContent = S.lim.left_today + ' of ' + S.lim.per_day + ' emails left today · up to ' + S.lim.max_recipients + ' people at a time'; addBtn.hidden = rows.length >= S.lim.max_recipients; } };
    PZC.api('share-email.php', { body: { action: 'limits' } }).then((l) => { S.lim = l; paintQuota(); }).catch(() => { });
    sendBtn.addEventListener('click', async () => {
      const rec = rows.map((r) => ({ email: (r.email.value.match(EMAIL) || [''])[0], name: r.name.value.trim() })).filter((r) => r.email);
      if (!rec.length) return PZC.toast('Enter an email address.', 'err');
      if (!S.share) return PZC.toast('The link is still being created — try again in a moment.');
      sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
      try {
        const res = await PZC.api('share-email.php', { body: { action: 'send', url: S.share.url, recipients: rec, message: msg.value } });
        out.replaceChildren(...res.results.map((x) => h('div', { class: x.ok ? 'pzs-ok' : 'pzs-bad', text: (x.ok ? 'Sent to ' : 'Not sent to ') + x.email + (x.ok ? '' : ' — ' + x.error) })));
        if (S.lim) { S.lim.left_today = res.left_today; paintQuota(); }
        if (res.results.some((x) => x.ok)) { S.used = true; rows.forEach((r) => { r.email.value = ''; r.name.value = ''; }); }
      } catch (e) { out.replaceChildren(h('div', { class: 'pzs-bad', text: e.message })); }
      sendBtn.disabled = false; sendBtn.textContent = 'Send email';
    });
    const pEmail = h('div', { class: 'pzs-panel' }, people, addBtn, msg, quota, h('div', { class: 'pzs-actions' }, sendBtn), out);

    /* ===== LINK ===== */
    const linkIn = h('input', { class: 'pzs-in', readonly: true, value: '', placeholder: 'Creating your link…', 'aria-label': 'Share link' });
    const shortT = h('input', { type: 'checkbox' }); shortT.checked = !!d0.short;
    const copy = h('button', { type: 'button', class: 'pzs-primary', text: 'Copy link', onclick: async (e) => { if (!link()) return; if (await PZC.copyText(link())) { S.used = true; e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy link'; }, 1600); } } });
    shortT.addEventListener('change', async () => { if (shortT.checked) { if (S.share) await shortLink(); } else { S.short = ''; paint(); } });
    const t = 'Files shared with you on PhotoZone Cloud', go = (u) => window.open(u, '_blank', 'noopener');
    const soc = (name, icon, color, fn) => h('button', { type: 'button', class: 'pzs-soc', onclick: () => { if (!link()) return; S.used = true; fn(link()); } }, h('span', { class: 'pzs-ico', style: '--c:' + color }, h('i', { class: icon, 'aria-hidden': 'true' })), h('span', { text: name }));
    const socials = h('div', { class: 'pzs-socials' },
      soc('WhatsApp', 'fa-brands fa-whatsapp', '#128c4b', (u) => go('https://wa.me/?text=' + enc(t + ' ' + u))), soc('Telegram', 'fa-brands fa-telegram', '#1c87c4', (u) => go('https://t.me/share/url?url=' + enc(u) + '&text=' + enc(t))),
      soc('Facebook', 'fa-brands fa-facebook-f', '#1565d8', (u) => go('https://www.facebook.com/sharer/sharer.php?u=' + enc(u))), soc('X', 'fa-brands fa-x-twitter', '#111418', (u) => go('https://twitter.com/intent/tweet?url=' + enc(u) + '&text=' + enc(t))),
      soc('LinkedIn', 'fa-brands fa-linkedin-in', '#0a5fad', (u) => go('https://www.linkedin.com/sharing/share-offsite/?url=' + enc(u))), soc('Instagram', 'fa-brands fa-instagram', '#b8307a', async (u) => { await PZC.copyText(u); PZC.toast('Link copied — paste it in an Instagram message'); go('https://www.instagram.com/direct/inbox/'); }),
      soc('SMS', 'fa-solid fa-comment-sms', '#47705a', (u) => { location.href = 'sms:?&body=' + enc(t + ' ' + u); }), soc('More', 'fa-solid fa-ellipsis', '#5b6168', async (u) => { if (navigator.share) { try { await navigator.share({ title: t, url: u }); } catch (_) { } } else { await PZC.copyText(u); PZC.toast('Link copied'); } }));
    const qr = h('canvas', { class: 'pzs-qr', role: 'img', 'aria-label': 'QR code of the share link', hidden: true });
    const openBtn = h('button', { type: 'button', class: 'pzs-ghost', text: 'Open page', onclick: () => { if (link()) { S.used = true; go(link()); } } });
    const qrBtn = h('button', {
      type: 'button', class: 'pzs-ghost', text: 'QR code', hidden: !ctx.qr, onclick: async () => {
        if (!qr.hidden) { qr.hidden = true; return; }
        if (!link()) return;
        try { await ctx.qr(link(), qr); S.used = true; qr.hidden = false; } catch (_) { PZC.toast('Could not make the QR code.', 'err'); }
      }
    });
    shortT.addEventListener('change', () => { qr.hidden = true; });
    const pLink = h('div', { class: 'pzs-panel' }, h('div', { class: 'pzs-linkrow' }, linkIn, copy),
      h('div', { class: 'pzs-linkopts' }, h('label', { class: 'pzs-sw' }, shortT, h('span', { text: 'Short link' })), h('span', null, openBtn, ' ', qrBtn)), qr, cutNote,
      h('div', { class: 'pzs-l', text: 'Share to' }), socials);

    /* ===== SETTINGS ===== */
    const extSel = h('select', { class: 'pzs-in' }, EXTEND.map(([v, t2]) => h('option', { value: v, text: t2 })));
    const extRow = h('div', { class: 'pzs-extend', hidden: true }, h('span', { text: 'Needs more time?' }), extSel, h('button', {
      type: 'button', class: 'pzs-ghost', text: 'Extend', onclick: async () => {
        try { const r = await PZC.api('share-extend.php', { body: Object.assign({ hours: +extSel.value }, S.share.id ? { share_id: S.share.id } : { url: S.share.url }) }); S.share.expires_ts = r.expires_ts; S.used = true; PZC.toast('Now available until ' + PZC.fmtTs(r.expires_ts), 'ok'); paint(); } catch (e) { PZC.toast(e.message, 'err'); }
      }
    }));
    const fixedNote = h('p', { class: 'pzs-hint', text: 'Settings of an existing link cannot change. Extend it, or make a new link.', hidden: true });
    const pSettings = h('div', { class: 'pzs-panel' }, h('div', { class: 'pzs-l', text: 'Link works for' }), hoursBar, extRow,
      h('label', { class: 'pzs-sw' }, allow, h('span', { text: 'Allow downloads' })), h('label', { class: 'pzs-sw' }, openT, h('span', { text: 'Let people open, play and preview files on the page' })),
      h('div', { class: 'pzs-l', text: 'Password' }), pass,
      h('details', { class: 'pzs-more' }, h('summary', { text: 'More options' }), h('div', { class: 'pzs-l', text: 'Download limit' }), max, h('div', { class: 'pzs-l', text: 'Name' }), label),
      fixedNote, h('label', { class: 'pzs-sw' }, remember, h('span', { text: 'Use these choices next time' })), h('div', { class: 'pzs-actions' }, applyBtn));

    /* ===== DESIGN ===== */
    const D = S.design, dTitle = in_('text', 'Title (optional)', { maxlength: '80' }), dNote = h('textarea', { class: 'pzs-in', rows: 2, maxlength: '300', placeholder: 'A welcome message (optional)' });
    const tplBox = h('div', { class: 'pzs-tpls' }), swBox = h('div', { class: 'pzs-swatches' }), logoBox = h('div', { class: 'pzs-logo-row' }), file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    const drawDesign = () => {
      tplBox.replaceChildren(...TEMPLATES.map(([v, n]) => h('button', { type: 'button', class: 'pzs-tpl t' + v + (D.tpl === v ? ' on' : ''), onclick: () => { D.tpl = v; drawDesign(); } }, h('i'), h('span', { text: n }))));
      swBox.replaceChildren(...ACCENTS.map((c) => h('button', { type: 'button', class: 'pzs-sw-c' + (D.accent === c ? ' on' : ''), style: 'background:' + c, 'aria-label': c, onclick: () => { D.accent = c; drawDesign(); } })));
      const has = D.logo && D.logo !== 'keep';
      logoBox.replaceChildren(...[has ? h('img', { src: D.logo, alt: '' }) : null, h('button', { type: 'button', class: 'pzs-ghost', text: has ? 'Change logo' : 'Upload logo', onclick: () => file.click() }), has ? h('button', { type: 'button', class: 'pzs-ghost', text: 'Remove', onclick: () => { D.logo = null; drawDesign(); } }) : null, file].filter(Boolean));
    };
    file.addEventListener('change', async () => { if (file.files[0]) { try { D.logo = await smallLogo(file.files[0]); drawDesign(); } catch (e) { PZC.toast(e.message, 'err'); } } });
    drawDesign();
    const pDesign = h('div', { class: 'pzs-panel' }, h('div', { class: 'pzs-l', text: 'Look of the page people open' }), tplBox, h('div', { class: 'pzs-l', text: 'Accent colour' }), swBox, h('div', { class: 'pzs-l', text: 'Your logo (shown next to PhotoZone)' }), logoBox,
      h('div', { class: 'pzs-l', text: 'Title' }), dTitle, h('div', { class: 'pzs-l', text: 'Message' }), dNote,
      h('div', { class: 'pzs-actions' }, h('button', {
        type: 'button', class: 'pzs-primary', text: 'Save design', onclick: async () => {
          if (!S.share) return PZC.toast('The link is still being created — try again in a moment.');
          try { D.title = dTitle.value; D.message = dNote.value; await PZC.api('share-design.php', { body: { url: S.share.url, design: D } }); S.used = true; PZC.toast('Design saved', 'ok'); } catch (e) { PZC.toast(e.message, 'err'); }
        }
      })));

    /* ===== tabs ===== */
    const P = { email: pEmail, link: pLink, settings: pSettings, design: pDesign }, labels = [['link', 'Link'], ['email', 'Email'], ['settings', 'Settings'], ['design', 'Design']], nav = h('div', { class: 'pzs-tabs', role: 'tablist' }), btns = {};
    labels.forEach(([k, n]) => { btns[k] = h('button', { type: 'button', role: 'tab', text: n, onclick: () => show(k) }); nav.append(btns[k]); });
    const show = (k) => { S.tab = k; labels.forEach(([key]) => { P[key].hidden = key !== k; btns[key].classList.toggle('on', key === k); }); };
    function paint() {
      title.textContent = S.opts.folderId ? 'Share “' + S.opts.name + '”' : (S.existing ? 'Share link' : 'Share ' + plural(S.items.length, 'item'));
      sub.textContent = S.share ? 'Available until ' + PZC.fmtTs(S.share.expires_ts) + (S.hasPass ? ' · password protected' : '') : (S.busy ? 'Creating your link…' : ' ');
      linkIn.value = link(); shortT.checked = !!S.short || (shortT.checked && !S.share);
      extRow.hidden = !S.share; fixedNote.hidden = !S.existing;
      if (S.existing) { [allow, openT, pass, max, label].forEach((c) => { c.disabled = true; }); }
      sendBtn.disabled = !S.share; copy.disabled = !S.share;
    }
    const pics = !S.opts.folderId && ctx.previews ? ctx.previews(S.items).slice(0, 4) : [];
    const strip = pics.length ? h('div', { class: 'pzs-strip' }, pics.map((u) => h('img', { src: u, alt: '' })), S.items.length > pics.length ? h('span', { text: '+' + (S.items.length - pics.length) }) : null) : null;
    root.append(h('div', { class: 'pzs-head' }, strip, h('div', null, title, sub)), nav, pLink, pEmail, pSettings, pDesign);
    show('link'); paint();
    root._onClose = async () => { if (!S.existing && S.share && !S.used) { try { await PZC.api('shares.php', { body: { action: 'delete', share_id: S.share.id } }); } catch (_) { } } };
    if (!S.existing) create();
    return root;
  }

  function open(ids, opts, ctx) { const body = build({ ids, opts }, ctx); PZC.modal({ title: '', body, onClose: () => body._onClose && body._onClose(), actions: [{ label: 'Done', primary: true }] }); }
  function show(share, ctx) { const body = build({ share, ids: [], opts: {} }, ctx); PZC.modal({ title: '', body, actions: [{ label: 'Done', primary: true }] }); }
  window.PZCShare = { open, show };
})();
