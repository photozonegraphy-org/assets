/**
 * PhotoZone Cloud — the share window.  Tabs: Email (opens first) · Link · Settings · Design.
 * The link is only created when you first send, copy or save, using the settings on screen — so closing the window leaves nothing behind.
 * PZCShare.open(ids, opts, ctx)  — new share.      PZCShare.show(share, ctx) — an existing share from the Shared list.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h;
const HOURS = [[1, '1 hour'], [24, '1 day'], [168, '7 days'], [720, '30 days'], [4320, '6 months'], [8760, '1 year']];
const TEMPLATES = [[1, 'Clean'], [2, 'Dark'], [3, 'Glass'], [4, 'Studio']];
const ACCENTS = ['#2855a0', '#4f46e5', '#0f766e', '#15803d', '#be123c', '#b45309', '#111827'];
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const EMAIL = /[^\s<>,;"']+@[^\s<>,;"']+\.[^\s<>,;"']+/;
const enc = encodeURIComponent;

async function collage(urls) {                       // the picture that appears with the link in WhatsApp, iMessage, Facebook…
  const imgs = [];
  for (const u of urls.slice(0, 6)) { try { const r = await fetch(u); if (r.ok) imgs.push(await createImageBitmap(await r.blob())); } catch (_) {} }
  if (!imgs.length) return null;
  const W = 1200, H = 630, g = 6, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.fillStyle = '#f2efe9'; x.fillRect(0, 0, W, H);
  const cell = (im, cx, cy, cw, ch) => { const s = Math.max(cw / im.width, ch / im.height), sw = cw / s, sh = ch / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, cx, cy, cw, ch); };
  const n = imgs.length;
  if (n === 1) cell(imgs[0], 0, 0, W, H);
  else if (n === 2) { cell(imgs[0], 0, 0, W / 2 - g / 2, H); cell(imgs[1], W / 2 + g / 2, 0, W / 2 - g / 2, H); }
  else if (n === 3) { cell(imgs[0], 0, 0, W * 0.62 - g / 2, H); cell(imgs[1], W * 0.62 + g / 2, 0, W * 0.38 - g / 2, H / 2 - g / 2); cell(imgs[2], W * 0.62 + g / 2, H / 2 + g / 2, W * 0.38 - g / 2, H / 2 - g / 2); }
  else { const cols = n === 4 ? 2 : 3, rows = n === 4 ? 2 : 2, cw = (W - g * (cols - 1)) / cols, ch = (H - g * (rows - 1)) / rows; imgs.forEach((im, i) => cell(im, (i % cols) * (cw + g), Math.floor(i / cols) * (ch + g), cw, ch)); }
  imgs.forEach((im) => im.close && im.close());
  for (const q of [0.85, 0.7, 0.55]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 260000) return d; }
  return c.toDataURL('image/jpeg', 0.4);
}
const smallLogo = (file) => new Promise((res, rej) => {          // any picture -> max 320 px wide, PNG, under the server limit
  const im = new Image(); im.onload = () => { const s = Math.min(1, 320 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); };
  im.onerror = () => rej(new Error('That file is not a picture.')); im.src = URL.createObjectURL(file);
});

function build(init, ctx) {
  const st = ctx.settings(), d0 = Object.assign({ hours: 168, allow: true, open: true, short: false, remember: true }, st.shareDefaults || {});
  const S = { share: init.share || null, items: init.ids || [], opts: init.opts || {}, tab: 'email', lim: null, design: { tpl: 1, accent: '#2855a0', title: '', message: '', logo: 'keep' } };
  const body = h('div', { class: 'pzs-m' });
  const el = {};
  const field = (type, ph, extra) => h('input', Object.assign({ class: 'pzs-in', type, placeholder: ph }, extra || {}));

  /* ----- settings controls ----- */
  const hoursBar = h('div', { class: 'pzs-seg' }), allow = h('input', { type: 'checkbox' }), openT = h('input', { type: 'checkbox' }), shortT = h('input', { type: 'checkbox' }), remember = h('input', { type: 'checkbox' });
  let hours = d0.hours; allow.checked = !!d0.allow; openT.checked = d0.open !== false; shortT.checked = !!d0.short; remember.checked = d0.remember !== false;
  const pass = field('password', 'Optional password', { autocomplete: 'new-password', maxlength: '128' }), max = field('number', 'No limit', { min: '1' }), label = field('text', 'Only you see this', { maxlength: '120' });
  if (S.opts.name && S.opts.folderId) label.value = S.opts.name;
  const drawHours = () => hoursBar.replaceChildren(...HOURS.map(([v, t]) => h('button', { type: 'button', class: v === hours ? 'on' : '', text: t, onclick: () => { if (S.share) return; hours = v; drawHours(); } })));
  drawHours();

  async function ensure() {
    if (S.share) return S.share;
    const r = await PZC.api('shares.php', { body: Object.assign({ action: 'create', hours, allow_download: allow.checked, password: pass.value, max_downloads: max.value || null, label: label.value }, S.opts.folderId ? { folder_id: S.opts.folderId } : { file_ids: S.items }) });
    S.share = r; S.hasPass = !!pass.value;
    st.shareDefaults = remember.checked ? { hours, allow: allow.checked, open: openT.checked, short: shortT.checked, remember: true } : { remember: false }; ctx.save();
    if (!openT.checked) { try { await PZC.api('share-options.php', { body: { url: r.url, allow_open: false } }); } catch (_) {} }
    const urls = ctx.previews ? ctx.previews(S.items) : [];
    if (urls.length && !S.hasPass) collage(urls).then((img) => img && PZC.api('share-design.php', { body: { url: r.url, preview: img } })).catch(() => {});
    if (shortT.checked) shortLink();
    drawTabs(); return r;
  }
  async function shortLink() { try { const s = await PZC.api('share-email.php', { body: { action: 'short', url: S.share.url } }); S.short = s.short; if (el.linkIn) el.linkIn.value = S.short; } catch (_) {} }
  const link = () => S.short || (S.share && S.share.url) || '';

  /* ----- EMAIL ----- */
  const rows = []; let msg;
  const personRow = () => {
    const name = field('text', 'Name (optional)', { maxlength: '60', autocomplete: 'off' }), email = field('email', 'name@example.com', { autocomplete: 'off', inputmode: 'email' });
    const av = h('span', { class: 'pzs-av', text: '+' }); email.addEventListener('input', () => { av.textContent = (name.value || email.value || '+').trim().charAt(0).toUpperCase() || '+'; });
    const rm = h('button', { type: 'button', class: 'pzs-x', 'aria-label': 'Remove', text: '×', onclick: () => { if (rows.length > 1) { rows.splice(rows.indexOf(r), 1); r.node.remove(); count(); } else { name.value = email.value = ''; } } });
    const r = { name, email, node: h('div', { class: 'pzs-person' }, av, h('div', { class: 'pzs-pf' }, name, email), rm) };
    rows.push(r); return r;
  };
  const addBtn = h('button', { type: 'button', class: 'pzs-add', text: '+ Add another person', onclick: () => { if (rows.length >= (S.lim ? S.lim.max_recipients : 2)) return PZC.toast('You can email up to ' + S.lim.max_recipients + ' people at a time.'); el.people.append(personRow().node); count(); } });
  const count = () => { addBtn.hidden = !S.lim || rows.length >= S.lim.max_recipients; };
  const sendBtn = h('button', { type: 'button', class: 'pzs-primary', text: 'Send email' }), out = h('div', { class: 'pzs-out' }), quota = h('p', { class: 'pzs-quota', text: ' ' });
  const tabEmail = () => {
    el.people = h('div', { class: 'pzs-people' }); rows.length = 0; el.people.append(personRow().node);
    msg = h('textarea', { class: 'pzs-in', rows: 2, maxlength: '300', placeholder: 'Add a message (optional)' });
    const paintQuota = () => { if (S.lim) { quota.textContent = S.lim.left_today + ' of ' + S.lim.per_day + ' emails left today · up to ' + S.lim.max_recipients + ' people at a time'; count(); } };
    if (!S.lim) PZC.api('share-email.php', { body: { action: 'limits' } }).then((l) => { S.lim = l; paintQuota(); }).catch(() => {}); else paintQuota();
    sendBtn.onclick = async () => {
      const rec = rows.map((r) => ({ email: (r.email.value.match(EMAIL) || [''])[0], name: r.name.value.trim() })).filter((r) => r.email);
      if (!rec.length) return PZC.toast('Enter an email address.', 'err');
      sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
      try {
        const sh = await ensure(), res = await PZC.api('share-email.php', { body: { action: 'send', url: sh.url, recipients: rec, message: msg.value } });
        out.replaceChildren(...res.results.map((x) => h('div', { class: x.ok ? 'pzs-ok' : 'pzs-bad', text: (x.ok ? 'Sent to ' : 'Not sent to ') + x.email + (x.ok ? '' : ' — ' + x.error) })));
        if (S.lim) { S.lim.left_today = res.left_today; paintQuota(); }
        if (res.results.some((x) => x.ok)) { rows.forEach((r) => { r.email.value = ''; r.name.value = ''; }); }
      } catch (e) { out.replaceChildren(h('div', { class: 'pzs-bad', text: e.message })); }
      sendBtn.disabled = false; sendBtn.textContent = 'Send email';
    };
    return h('div', null, el.people, addBtn, msg, quota, h('div', { class: 'pzs-actions' }, sendBtn), out);
  };

  /* ----- LINK ----- */
  const go = (u) => window.open(u, '_blank', 'noopener');
  const tabLink = () => {
    el.linkIn = h('input', { class: 'pzs-in', readonly: true, value: link(), placeholder: 'Your link appears here', 'aria-label': 'Share link' });
    const copy = h('button', { type: 'button', class: 'pzs-primary', text: 'Copy link', onclick: async (e) => { try { await ensure(); el.linkIn.value = link(); if (await PZC.copyText(link())) { e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy link'; }, 1600); } } catch (x) { PZC.toast(x.message, 'err'); } } });
    const sh = (name, color, fn) => h('button', { type: 'button', class: 'pzs-soc', style: '--c:' + color, onclick: async () => { try { await ensure(); fn(link()); } catch (x) { PZC.toast(x.message, 'err'); } } }, h('i', { text: name[0] }), h('span', { text: name }));
    const t = 'Files shared with you on PhotoZone Cloud';
    return h('div', null, h('div', { class: 'pzs-linkrow' }, el.linkIn, copy),
      h('label', { class: 'pzs-sw' }, (() => { const i = h('input', { type: 'checkbox' }); i.checked = !!S.short; i.addEventListener('change', async () => { if (i.checked) { await ensure(); await shortLink(); } else { S.short = ''; el.linkIn.value = link(); } }); return i; })(), h('span', { text: 'Short link' })),
      h('div', { class: 'pzs-socials' }, sh('WhatsApp', '#25d366', (u) => go('https://wa.me/?text=' + enc(t + ' ' + u))), sh('Telegram', '#229ed9', (u) => go('https://t.me/share/url?url=' + enc(u) + '&text=' + enc(t))), sh('Facebook', '#1877f2', (u) => go('https://www.facebook.com/sharer/sharer.php?u=' + enc(u))),
        sh('X', '#111111', (u) => go('https://twitter.com/intent/tweet?url=' + enc(u) + '&text=' + enc(t))), sh('LinkedIn', '#0a66c2', (u) => go('https://www.linkedin.com/sharing/share-offsite/?url=' + enc(u))), sh('Messenger', '#0084ff', (u) => go('https://www.facebook.com/dialog/send?link=' + enc(u) + '&redirect_uri=' + enc(location.href))),
        sh('Instagram', '#d62976', async (u) => { await PZC.copyText(u); PZC.toast('Link copied — paste it in an Instagram message'); go('https://www.instagram.com/direct/inbox/'); }), sh('More', '#667085', async (u) => { if (navigator.share) { try { await navigator.share({ title: t, url: u }); } catch (_) {} } else { await PZC.copyText(u); PZC.toast('Link copied'); } })));
  };

  /* ----- SETTINGS ----- */
  const tabSettings = () => {
    const locked = !!S.share, ext = h('select', { class: 'pzs-in' }, [[24, '1 day'], [168, '7 days'], [720, '30 days'], [4320, '6 months'], [8760, '1 year']].map(([v, t]) => h('option', { value: v, text: t })));
    [allow, openT, shortT, pass, max, label].forEach((c) => { c.disabled = locked; });
    return h('div', null, h('div', { class: 'pzs-l', text: 'Link works for' }), hoursBar,
      locked ? h('div', { class: 'pzs-extend' }, h('span', { text: 'Needs more time?' }), ext, h('button', { type: 'button', class: 'pzs-ghost', text: 'Extend', onclick: async () => { try { const r = await PZC.api('share-extend.php', { body: Object.assign({ hours: +ext.value }, S.share.id ? { share_id: S.share.id } : { url: S.share.url }) }); S.share.expires_ts = r.expires_ts; PZC.toast('Now available until ' + PZC.fmtTs(r.expires_ts), 'ok'); drawTabs(); } catch (e) { PZC.toast(e.message, 'err'); } } })) : null,
      h('label', { class: 'pzs-sw' }, allow, h('span', { text: 'Allow downloads' })), h('label', { class: 'pzs-sw' }, openT, h('span', { text: 'Let people open, play and preview files on the page' })),
      h('div', { class: 'pzs-l', text: 'Password' }), pass, h('details', { class: 'pzs-more' }, h('summary', { text: 'More options' }), h('div', { class: 'pzs-l', text: 'Download limit' }), max, h('div', { class: 'pzs-l', text: 'Name' }), label, h('label', { class: 'pzs-sw' }, shortT, h('span', { text: 'Make a short link' }))),
      locked ? h('p', { class: 'pzs-hint', text: 'These choices are fixed once the link exists. Make a new link to change them.' }) : h('label', { class: 'pzs-sw' }, remember, h('span', { text: 'Use these choices next time' })));
  };

  /* ----- DESIGN ----- */
  const tabDesign = () => {
    const D = S.design, title = field('text', 'Title (optional)', { maxlength: '80' }), note = h('textarea', { class: 'pzs-in', rows: 2, maxlength: '300', placeholder: 'A welcome message (optional)' });
    title.value = D.title; note.value = D.message;
    const tpl = h('div', { class: 'pzs-tpls' }, TEMPLATES.map(([v, t]) => h('button', { type: 'button', class: 'pzs-tpl t' + v + (D.tpl === v ? ' on' : ''), onclick: () => { D.tpl = v; drawTabs(); } }, h('i'), h('span', { text: t }))));
    const sw = h('div', { class: 'pzs-swatches' }, ACCENTS.map((c) => h('button', { type: 'button', class: 'pzs-sw-c' + (D.accent === c ? ' on' : ''), style: 'background:' + c, 'aria-label': c, onclick: () => { D.accent = c; drawTabs(); } })));
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    file.addEventListener('change', async () => { if (file.files[0]) { try { D.logo = await smallLogo(file.files[0]); drawTabs(); } catch (e) { PZC.toast(e.message, 'err'); } } });
    return h('div', null, h('div', { class: 'pzs-l', text: 'Look of the page people open' }), tpl, h('div', { class: 'pzs-l', text: 'Accent colour' }), sw,
      h('div', { class: 'pzs-l', text: 'Your logo (shown next to PhotoZone)' }), h('div', { class: 'pzs-logo' }, D.logo && D.logo !== 'keep' ? h('img', { src: D.logo, alt: '' }) : null, h('button', { type: 'button', class: 'pzs-ghost', text: D.logo && D.logo !== 'keep' ? 'Change logo' : 'Upload logo', onclick: () => file.click() }), D.logo && D.logo !== 'keep' ? h('button', { type: 'button', class: 'pzs-ghost', text: 'Remove', onclick: () => { D.logo = null; drawTabs(); } }) : null, file),
      h('div', { class: 'pzs-l', text: 'Title' }), title, h('div', { class: 'pzs-l', text: 'Message' }), note,
      h('div', { class: 'pzs-actions' }, h('button', { type: 'button', class: 'pzs-primary', text: 'Save design', onclick: async () => { try { D.title = title.value; D.message = note.value; const sh = await ensure(); await PZC.api('share-design.php', { body: { url: sh.url, design: D } }); PZC.toast('Design saved', 'ok'); } catch (e) { PZC.toast(e.message, 'err'); } } })));
  };

  function drawTabs() {
    const tabs = [['email', 'Email'], ['link', 'Link'], ['settings', 'Settings'], ['design', 'Design']];
    const head = h('div', { class: 'pzs-head' }, h('div', null, h('h3', { text: S.opts.folderId ? 'Share “' + S.opts.name + '”' : (S.share ? 'Share link' : 'Share ' + plural(S.items.length, 'item')) }),
      h('p', { class: 'pzs-sub', text: S.share ? 'Available until ' + PZC.fmtTs(S.share.expires_ts) + (S.hasPass ? ' · password protected' : '') : 'Nothing is created until you send or copy.' })));
    const nav = h('div', { class: 'pzs-tabs', role: 'tablist' }, tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', class: k === S.tab ? 'on' : '', text: t, onclick: () => { S.tab = k; drawTabs(); } })));
    const panel = h('div', { class: 'pzs-panel' }, S.tab === 'email' ? tabEmail() : S.tab === 'link' ? tabLink() : S.tab === 'settings' ? tabSettings() : tabDesign());
    body.replaceChildren(head, nav, panel);
  }
  drawTabs();
  if (S.share && !S.share.url) S.share = null;
  return body;
}

function open(ids, opts, ctx) { PZC.modal({ title: ' ', wide: false, body: build({ ids, opts }, ctx), actions: [{ label: 'Done', primary: true }] }); }
function show(share, ctx) { PZC.modal({ title: ' ', body: build({ share, ids: [], opts: {} }, ctx), actions: [{ label: 'Done', primary: true }] }); }
window.PZCShare = { open, show };
})();
