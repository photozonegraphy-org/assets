/**
 * PhotoZone Cloud — the share window.
 * Step 1: the few options that matter (how long, downloads, password) + "More options" for the rest. Choices can be remembered.
 * Step 2: the link (short or full), share buttons for WhatsApp, Telegram, Facebook, X, LinkedIn, Instagram, more, and email.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h;
const HOURS = [[1, '1 hour'], [6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days'], [720, '30 days'], [2160, '90 days'], [4320, '6 months'], [8760, '1 year']];
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const EMAIL = /[^\s<>,;"']+@[^\s<>,;"']+\.[^\s<>,;"']+/;
let tsLoaded = null;
const loadTurnstile = () => tsLoaded || (tsLoaded = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = res; s.onerror = () => rej(new Error('Could not load the security check.')); document.head.append(s); }));

function open(ids, opts, ctx) {
  const st = ctx.settings(), d = Object.assign({ hours: 168, allow: true, open: true, short: true, remember: true }, st.shareDefaults || {});
  const hours = h('select', { class: 'pzc-select', style: 'width:100%' }, HOURS.map(([v, t]) => h('option', { value: v, text: t }))); hours.value = String(d.hours);
  const allow = h('input', { type: 'checkbox' }); allow.checked = !!d.allow;
  const pass = h('input', { class: 'pzc-input', type: 'password', maxlength: '128', autocomplete: 'new-password', placeholder: 'Optional password' });
  const max = h('input', { class: 'pzc-input', type: 'number', min: '1', max: '100000', placeholder: 'No limit' });
  const openT = h('input', { type: 'checkbox' }); openT.checked = d.open !== false;
  const shortT = h('input', { type: 'checkbox' }); shortT.checked = d.short !== false;
  const label = h('input', { class: 'pzc-input', maxlength: '120', placeholder: 'Only you see this' }); if (opts && opts.name) label.value = opts.name;
  const remember = h('input', { type: 'checkbox' }); remember.checked = d.remember !== false;
  const more = h('details', { class: 'pzs-more' }, h('summary', { text: 'More options' }),
    h('label', { class: 'pzc-label', text: 'Download limit' }), max,
    h('label', { class: 'pzc-switch' }, openT, 'Let people open, play and run files on the page'),
    h('label', { class: 'pzc-switch' }, shortT, 'Make a short link'),
    h('label', { class: 'pzc-label', text: 'Name' }), label);
  PZC.modal({ title: opts && opts.folderId ? 'Share “' + opts.name + '”' : 'Share ' + plural(ids.length, 'item'),
    body: h('div', null, h('label', { class: 'pzc-label', text: 'Link works for' }), hours, h('label', { class: 'pzc-switch' }, allow, 'Allow downloads'),
      h('label', { class: 'pzc-label', text: 'Password' }), pass, more, h('label', { class: 'pzc-switch', style: 'margin-top:12px' }, remember, 'Use these choices next time')),
    actions: [{ label: 'Cancel' }, { label: 'Create link', primary: true, onClick: async () => {
      const r = await PZC.api('shares.php', { body: Object.assign({ action: 'create', hours: +hours.value, allow_download: allow.checked, password: pass.value, max_downloads: max.value || null, label: label.value }, opts && opts.folderId ? { folder_id: opts.folderId } : { file_ids: ids }) });
      st.shareDefaults = remember.checked ? { hours: +hours.value, allow: allow.checked, open: openT.checked, short: shortT.checked, remember: true } : { remember: false }; ctx.save();
      if (!openT.checked) { try { await PZC.api('share-options.php', { body: { url: r.url, allow_open: false } }); } catch (_) {} }
      ready(r, shortT.checked, !!pass.value);
    } }] });
}

function ready(r, wantShort, hasPass) {
  let link = r.url;
  const input = h('input', { class: 'pzc-input', readonly: true, value: link, 'aria-label': 'Share link' });
  const setLink = (u) => { link = u; input.value = u; };
  if (wantShort) PZC.api('share-email.php', { body: { action: 'short', url: r.url } }).then((s) => setLink(s.short)).catch(() => {});
  const copy = h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Copy', onclick: async (e) => { if (await PZC.copyText(link)) { e.target.textContent = 'Copied ✓'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1800); } } });
  const msg = () => 'Files shared with you on PhotoZone Cloud';
  const go = (u) => window.open(u, '_blank', 'noopener');
  const enc = encodeURIComponent;
  const S = (name, color, fn) => h('button', { type: 'button', class: 'pzs-soc', style: '--c:' + color, onclick: fn }, h('i', { text: name[0] }), h('span', { text: name }));
  const social = h('div', { class: 'pzs-socials' },
    S('WhatsApp', '#25d366', () => go('https://wa.me/?text=' + enc(msg() + ' ' + link))), S('Telegram', '#229ed9', () => go('https://t.me/share/url?url=' + enc(link) + '&text=' + enc(msg()))),
    S('Facebook', '#1877f2', () => go('https://www.facebook.com/sharer/sharer.php?u=' + enc(link))), S('X', '#111111', () => go('https://twitter.com/intent/tweet?url=' + enc(link) + '&text=' + enc(msg()))),
    S('LinkedIn', '#0a66c2', () => go('https://www.linkedin.com/sharing/share-offsite/?url=' + enc(link))),
    S('Instagram', '#d62976', async () => { await PZC.copyText(link); PZC.toast('Link copied — paste it into an Instagram message'); go('https://www.instagram.com/direct/inbox/'); }),
    S('Email', '#8a5c17', () => emailPanel()),
    S('More', '#667085', async () => { if (navigator.share) { try { await navigator.share({ title: msg(), url: link }); } catch (_) {} } else { await PZC.copyText(link); PZC.toast('Link copied'); } }));
  const panel = h('div', { class: 'pzs-email', hidden: true });
  let emailOpen = false;
  async function emailPanel() {
    if (emailOpen) { panel.hidden = !panel.hidden; return; }
    emailOpen = true; panel.hidden = false; panel.append(h('p', { class: 'pzc-hint', text: 'Loading…' }));
    let lim; try { lim = await PZC.api('share-email.php', { body: { action: 'limits' } }); } catch (e) { panel.replaceChildren(h('p', { class: 'pzc-hint', text: e.message })); emailOpen = false; return; }
    const to = h('textarea', { class: 'pzc-textarea', rows: 3, placeholder: lim.max_recipients > 2 ? 'name@example.com\nJane Doe, jane@example.com' : 'name@example.com' });
    const note = h('textarea', { class: 'pzc-textarea', rows: 2, maxlength: '300', placeholder: 'Add a short message (optional)' });
    const ts = h('div', { class: 'pzs-ts' }), out = h('div', { class: 'pzs-out' });
    let tsId = null, tsToken = '';
    const send = h('button', { type: 'button', class: 'pzc-btn pzc-btn-primary', text: 'Send email' });
    panel.replaceChildren(h('label', { class: 'pzc-label', text: 'Send to (up to ' + lim.max_recipients + ' people)' }), to, h('p', { class: 'pzc-hint', text: 'Optional name first: “Jane Doe, jane@example.com”' }), note, ts, h('div', { class: 'pzc-row', style: 'margin-top:8px' }, send), out);
    if (lim.turnstile && lim.sitekey) loadTurnstile().then(() => { tsId = window.turnstile.render(ts, { sitekey: lim.sitekey, callback: (t) => { tsToken = t; }, 'expired-callback': () => { tsToken = ''; } }); }).catch((e) => { out.textContent = e.message; });
    send.addEventListener('click', async () => {
      const rec = to.value.split(/\n|;/).map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(EMAIL); return m ? { email: m[0], name: l.replace(m[0], '').replace(/[<>,]/g, ' ').trim() } : null; }).filter(Boolean);
      if (!rec.length) return PZC.toast('Enter at least one email address.', 'err');
      if (lim.turnstile && !tsToken) return PZC.toast('Please complete the security check first.', 'err');
      send.disabled = true; send.textContent = 'Sending…';
      try {
        const r2 = await PZC.api('share-email.php', { body: { action: 'send', url: r.url, recipients: rec, message: note.value, cf_token: tsToken } });
        out.replaceChildren(...r2.results.map((x) => h('div', { class: x.ok ? 'pzs-ok' : 'pzs-bad', text: (x.ok ? '✓ Sent to ' : '✕ ') + x.email + (x.ok ? '' : ' — ' + x.error) })));
        if (r2.results.some((x) => x.ok)) to.value = '';
      } catch (e) { out.replaceChildren(h('div', { class: 'pzs-bad', text: e.message })); }
      tsToken = ''; if (tsId !== null && window.turnstile) { try { window.turnstile.reset(tsId); } catch (_) {} }
      send.disabled = false; send.textContent = 'Send email';
    });
  }
  PZC.modal({ title: 'Your link is ready', body: h('div', null,
    h('p', { class: 'pzc-hint', text: 'Works until ' + PZC.fmtTs(r.expires_ts) + ' · ' + plural(r.item_count, 'item') + (hasPass ? ' · password protected' : '') }),
    h('div', { class: 'pzc-linkbox' }, input, copy), social, panel,
    h('p', { class: 'pzc-hint', text: 'Anyone with the link can open it until it expires. You can turn it off any time under Shared links.' })), actions: [{ label: 'Done', primary: true }] });
  setTimeout(() => input.select(), 60);
}
window.PZCShare = { open };
})();
