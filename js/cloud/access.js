/* PhotoZone Cloud — API & access page: API tokens, sharing a Cloud with other accounts by email invitation, Clouds shared with me, and the access log.
   All checks are made on the server. This page only shows and asks. */
(function () {
  'use strict';
  const PZC = window.PZC; if (!PZC) return;
  const h = PZC.h;
  const SCOPE_NAMES = { 'files:read': 'See and download files', 'files:write': 'Create folders, move files to the trash', 'shares:manage': 'See your share links and turn them off', 'shares:create': 'Make share links for files', 'files:upload': 'Upload files (up to the single-upload size)', 'hosting:read': 'See the list of websites', 'hosting:deploy': 'Publish a website again', 'hosting:files': 'Hosted files: short-lived links for my own website' };
  const ROLE_TEXT = { viewer: 'Viewer: see and download', editor: 'Editor: also add folders and move files to the trash', manager: 'Manager: also manage share links' };
  const when = (t) => (t ? new Date(t * 1000).toLocaleString() : 'never');
  const sec = (title, note, ...kids) => h('section', { class: 'pzc-hcard', style: 'margin-bottom:16px' }, h('h4', { text: title }), note ? h('small', { class: 'pzc-hint', text: note }) : null, ...kids);
  const btn = (text, fn, cls) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (cls || ''), text, onclick: async (e) => { e.currentTarget.disabled = true; try { await fn(); } catch (err) { PZC.toast(err.message || 'Something went wrong.', 'err'); } finally { e.currentTarget.disabled = false; } } });
  const table = (head, rows, empty) => rows.length ? h('div', { style: 'overflow-x:auto' }, h('table', { class: 'pzc-table' }, h('thead', null, h('tr', null, head.map((x) => h('th', { text: x })))), h('tbody', null, rows))) : h('p', { class: 'pzc-hint', text: empty });
  const td = (...k) => h('td', null, ...k);
  let folders = null, beat = 0;
  const stopBeat = () => { clearInterval(beat); beat = 0; };
  /** While someone works in a Cloud shared with them, ask the server every 45 seconds. When the owner switched the access off, they are taken out. */
  function startBeat(box, g) {
    stopBeat();
    const tick = async () => {
      if (!/^#\/access/.test(location.hash)) return stopBeat();
      try { await PZC.api('access.php', { body: { action: 'check', id: g.id } }); }
      catch (e) { if (e.network) return; stopBeat(); PZC.toast('Your access to ' + g.owner + '’s Cloud was turned off.', 'err'); render(box); }
    };
    beat = setInterval(tick, 45000);
  }
  const folderPath = async () => {
    if (!folders) folders = (await PZC.api('folders.php', { method: 'GET', query: { mode: 'tree' } })).folders;
    const by = new Map(folders.map((f) => [f.id, f])), name = (f) => { const out = []; for (let x = f, i = 0; x && i < 12; i++, x = by.get(x.parent_id)) out.unshift(x.name); return out.join(' / '); };
    return folders.map((f) => [f.id, name(f)]).sort((a, b) => a[1].localeCompare(b[1]));
  };
  const folderSelect = async (any) => h('select', { class: 'pzc-select' }, h('option', { value: '', text: any }), (await folderPath()).map(([id, n]) => h('option', { value: id, text: n })));

  /* ---------------- invitation opened from the email link ---------------- */
  async function invitePage(box, token) {
    PZC.fill(box, h('p', { class: 'pzc-hint', text: 'Checking the invitation…' }));
    let info; try { info = await PZC.api('access.php', { body: { action: 'invite_info', token } }); } catch (e) { return PZC.fill(box, sec('Invitation', null, h('p', { text: e.message }), btn('Go to my Cloud', () => { location.hash = '#/access'; }))); }
    PZC.fill(box, sec('Invitation to a Cloud', null,
      h('p', { text: info.owner + ' invited you to a ' + (info.whole ? 'whole Cloud' : 'folder (' + info.folder + ')') + '.' }), h('p', { class: 'pzc-hint', text: ROLE_TEXT[info.role] || info.role }),
      h('div', { class: 'pzc-row' }, btn('Accept', async () => { await PZC.api('access.php', { body: { action: 'accept', token } }); PZC.toast('You now have access.', 'ok'); location.hash = '#/access'; }, ' pzc-btn-primary'), btn('Not now', () => { location.hash = '#/access'; }))));
  }

  /* ---------------- browsing a Cloud that was shared with me ---------------- */
  async function browse(box, g, folder) {
    const r = await PZC.api('access.php', { body: { action: 'browse', id: g.id, folder: folder || 0 } }); startBeat(box, g);
    const res = h('div');
    const crumbs = h('div', { class: 'pzc-row', style: 'flex-wrap:wrap' }, btn('‹ Back', () => render(box)), h('b', { text: g.owner + (g.whole ? '' : ' · ' + g.folder) }), ...r.path.slice(g.whole ? 0 : 1).map((c) => btn(c.name, () => browse(box, g, c.id))));
    const rows = [...r.folders.map((f) => h('tr', null, td(h('button', { type: 'button', class: 'pzc-link-btn', text: '📁 ' + f.name, onclick: () => browse(box, g, f.id).catch((e) => PZC.toast(e.message, 'err')) })), td('Folder'), td(''))),
      ...r.files.map((f) => h('tr', null, td(f.name), td(PZC.fmtBytes(f.size)), td(btn('Download', async () => { const d = await PZC.api('access.php', { body: { action: 'download', id: g.id, ids: [f.id] } }); if (d.files[0]) { const a = h('a', { href: d.files[0].url, rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); } }), r.can_write ? btn('Move to trash', async () => { if (await PZC.confirm('Move ' + f.name + ' to the trash? The owner can bring it back.', { ok: 'Move to trash', danger: true })) { await PZC.api('access.php', { body: { action: 'trash', id: g.id, ids: [f.id] } }); browse(box, g, r.folder); } }, ' pzc-btn-danger') : null)))];
    PZC.fill(box, sec('Shared Cloud', ROLE_TEXT[g.role], crumbs, r.can_write ? h('div', { class: 'pzc-row', style: 'margin:8px 0' }, btn('New folder', async () => { const n = await PZC.prompt('New folder', '', { label: 'Folder name', ok: 'Create' }); if (n) { await PZC.api('access.php', { body: { action: 'mkdir', id: g.id, parent: r.folder || 0, name: n } }); browse(box, g, r.folder); } })) : null,
      table(['Name', 'Size', ''], rows.slice(0, 100), 'This folder is empty.'), rows.length > 100 ? h('p', { class: 'pzc-hint', text: 'Showing the first 100 of ' + rows.length + '. Use search to find the rest.' }) : null,
      h('div', { class: 'pzc-row', style: 'margin-top:8px' }, (() => { const q = h('input', { class: 'pzc-input', placeholder: 'Search by name', maxlength: 80 }); return [q, btn('Search', async () => { const s = await PZC.api('access.php', { body: { action: 'search', id: g.id, q: q.value } }); PZC.fill(res, table(['Name', 'Size', ''], s.files.map((f) => h('tr', null, td(f.name), td(PZC.fmtBytes(f.size)), td(btn('Download', async () => { const d = await PZC.api('access.php', { body: { action: 'download', id: g.id, ids: [f.id] } }); if (d.files[0]) window.open(d.files[0].url, '_blank', 'noopener'); })))), 'Nothing found.')); })]; })()), res));
  }

  function showToken(token) {
    PZC.modal({ title: 'Copy your token now', wide: true, body: h('div', null, h('p', { text: 'It is shown only once. If you lose it, rotate or switch it off and make a new one. Keep it in a file on your server that visitors cannot open (like secrets.php). Never put it in a web page, an app or a public repository.' }), h('input', { class: 'pzc-input', readonly: true, value: token, onfocus: (e) => e.target.select() })), actions: [{ label: 'Copy', primary: true, onClick: async () => { await PZC.copyText(token); PZC.toast('Copied.', 'ok'); return false; } }, { label: 'Done' }] });
  }
  const SNIPPET = `<?php
// secrets.php  (keep it outside the public folder, or block it with .htaccess)
define('PZG_TOKEN', 'PASTE-YOUR-TOKEN-HERE');

// pzg.php  (include it where you show your hosted files)
require_once __DIR__ . '/secrets.php';
function pzg(string $r, array $data = null, string $query = '') {
    $ch = curl_init('${location.origin}/cloud/api/v1.php' . ($data === null ? '?r=' . $r . $query : ''));
    $opt = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . PZG_TOKEN, 'Content-Type: application/json']];
    if ($data !== null) { $opt[CURLOPT_POST] = true; $opt[CURLOPT_POSTFIELDS] = json_encode(['r' => $r] + $data); }
    curl_setopt_array($ch, $opt); $out = json_decode((string) curl_exec($ch), true); curl_close($ch); return $out;
}

// Example: a page that shows a hosted picture. The link works for about 3 hours,
// so another website that copies it will soon show nothing. Keep the answer for an hour to save requests.
$files = pzg('hosted_urls', ['ids' => [123]])['files'] ?? [];
foreach ($files as $f) { echo '<img src="' . htmlspecialchars($f['url']) . '" alt="">'; }`;
  function snippetModal() {
    PZC.modal({ title: 'Use a token on your own website (PHP)', wide: true, body: h('div', null, h('p', { class: 'pzc-hint', text: 'Make a token that can only do "Hosted files". Your server asks for short-lived links, so files can be shown on your website, and links copied to other websites stop working after a few hours.' }), h('pre', { style: 'white-space:pre-wrap;word-break:break-word;max-height:360px;overflow:auto;font-size:12px', text: SNIPPET })),
      actions: [{ label: 'Copy code', primary: true, onClick: async () => { await PZC.copyText(SNIPPET); PZC.toast('Copied.', 'ok'); return false; } }, { label: 'Close' }] });
  }

  /* ---------------- webhooks ---------------- */
  function addHook(done) {
    const url = h('input', { class: 'pzc-input', placeholder: 'https://example.com/pzg-hook.php', maxlength: 300 }), pw = h('input', { class: 'pzc-input', type: 'password', autocomplete: 'current-password' });
    PZC.modal({ title: 'New webhook', wide: true, body: h('div', null, h('p', { class: 'pzc-hint', text: 'We send a short message to this address when something happens on your Cloud access (a token used from a new address, an invitation accepted, a link made, and so on). Only https addresses on public domains work. Every message is signed, so your server can check it came from PhotoZone.' }), h('label', { text: 'Address' }), url, h('label', { text: 'Your password', style: 'display:block;margin-top:10px' }), pw),
      actions: [{ label: 'Cancel' }, { label: 'Add webhook', primary: true, onClick: async () => {
        const r = await PZC.api('tokens.php', { body: { action: 'hook_save', url: url.value.trim(), password: pw.value, events: [] } });
        PZC.modal({ title: 'Your signing secret', wide: true, body: h('div', null, h('p', { text: 'Shown once. Your server computes HMAC-SHA256 of (timestamp + "." + body) with this secret and compares it with the X-PZG-Signature header. Ignore messages older than 5 minutes.' }), h('input', { class: 'pzc-input', readonly: true, value: r.secret, onfocus: (e) => e.target.select() })), actions: [{ label: 'Copy', primary: true, onClick: async () => { await PZC.copyText(r.secret); PZC.toast('Copied.', 'ok'); return false; } }, { label: 'Done' }] });
        done();
      } }] });
  }
  async function hooksPanel(box, again) {
    const r = await PZC.api('tokens.php', { body: { action: 'hook_list' } });
    box.append(h('div', { class: 'pzc-row', style: 'margin:8px 0' }, btn('Add webhook', () => addHook(again), ' pzc-btn-primary')),
      table(['Address', 'Last answer', ''], r.hooks.map((k) => h('tr', null, td(k.url, k.off ? h('small', { class: 'pzc-hint', text: ' (switched off after repeated failures)' }) : null), td(k.status === null ? 'Not sent yet' : k.status + ' · ' + when(k.at)),
        td(btn('Send test', async () => { const t = await PZC.api('tokens.php', { body: { action: 'hook_test', id: k.id } }); PZC.toast(t.status ? 'Your server answered ' + t.status + '.' : 'Could not reach your server.', t.status >= 200 && t.status < 300 ? 'ok' : 'err'); again(); }), btn('Delete', async () => { await PZC.api('tokens.php', { body: { action: 'hook_delete', id: k.id } }); again(); }, ' pzc-btn-danger')))), 'No webhooks.'));
  }

  async function hostedPanel(box) {
    const r = await PZC.api('tokens.php', { body: { action: 'hosted_list' } });
    box.append(r.files.length ? table(['Hosted file', 'Only through my API token'], r.files.slice(0, 100).map((f) => { const c = h('input', { type: 'checkbox', checked: f.api_only, onchange: async (e) => { try { await PZC.api('tokens.php', { body: { action: 'hosted_apionly', id: f.id, on: e.target.checked ? 1 : 0 } }); PZC.toast(e.target.checked ? 'The plain address stops working within about 5 minutes.' : 'The plain address works again.', 'ok'); } catch (er) { e.target.checked = !e.target.checked; PZC.toast(er.message, 'err'); } } }); return h('tr', null, td(f.name), td(c)); }), '') : h('p', { class: 'pzc-hint', text: 'You have no hosted files.' }));
  }

  /* ---------------- make a token ---------------- */
  async function makeToken(done) {
    const name = h('input', { class: 'pzc-input', maxlength: 60, placeholder: 'For example: Backup script' }), pw = h('input', { class: 'pzc-input', type: 'password', autocomplete: 'current-password' });
    const boxes = Object.entries(SCOPE_NAMES).map(([k, t]) => h('label', { style: 'display:flex;gap:8px;align-items:center;margin:4px 0' }, h('input', { type: 'checkbox', value: k, checked: k === 'files:read' }), h('span', { text: t })));
    const sel = await folderSelect('The whole Cloud'), days = h('select', { class: 'pzc-select' }, [[30, '30 days'], [90, '90 days'], [365, '1 year'], [0, 'No end (not recommended)']].map(([v, t]) => h('option', { value: v, text: t, selected: v === 90 })));
    const ips = h('input', { class: 'pzc-input', placeholder: 'Optional: only these IP addresses, separated by commas' }), rate = h('select', { class: 'pzc-select' }, [[30, '30 a minute'], [120, '120 a minute'], [300, '300 a minute'], [600, '600 a minute']].map(([v, t]) => h('option', { value: v, text: t, selected: v === 120 })));
    PZC.modal({ title: 'New API token', wide: true, body: h('div', null, h('label', { text: 'Name' }), name, h('label', { text: 'What may it do?', style: 'display:block;margin-top:10px' }), ...boxes, h('label', { text: 'Which folder?', style: 'display:block;margin-top:10px' }), sel, h('label', { text: 'Works for', style: 'display:block;margin-top:10px' }), days, h('label', { text: 'IP addresses (the safest option: only your server)', style: 'display:block;margin-top:10px' }), ips, h('label', { text: 'Requests allowed', style: 'display:block;margin-top:10px' }), rate,
      h('label', { text: 'Your password (to make sure it is you)', style: 'display:block;margin-top:10px' }), pw),
      actions: [{ label: 'Cancel' }, { label: 'Make token', primary: true, onClick: async (m) => {
        const r = await PZC.api('tokens.php', { body: { action: 'create', name: name.value, scopes: boxes.map((b) => b.querySelector('input')).filter((i) => i.checked).map((i) => i.value), folder_id: sel.value || 0, days: +days.value, ips: ips.value, rate: +rate.value, password: pw.value } });
        m.close(true); showToken(r.token); done(); return false;
      } }] });
  }

  /* ---------------- invite someone ---------------- */
  async function invite(done) {
    const email = h('input', { class: 'pzc-input', type: 'email', maxlength: 190, placeholder: 'name@example.com', autocomplete: 'off' });
    const role = h('select', { class: 'pzc-select' }, Object.entries(ROLE_TEXT).map(([k, t]) => h('option', { value: k, text: t })));
    const sel = await folderSelect('The whole Cloud'), days = h('select', { class: 'pzc-select' }, [[0, 'Until I remove it'], [7, '7 days'], [30, '30 days'], [90, '90 days']].map(([v, t]) => h('option', { value: v, text: t })));
    PZC.modal({ title: 'Share my Cloud', wide: true, body: h('div', null, h('p', { class: 'pzc-hint', text: 'To work together live in your Codespace, choose the folder "htdocs" and "Editor". The other person then sees an "Open Codespace" button. ' }), h('p', { class: 'pzc-hint', text: 'We email a link to this address. The person logs in with the PhotoZone account that uses this email and accepts. You will not be told whether the address has an account.' }),
      h('label', { text: 'Email address' }), email, h('label', { text: 'Allow', style: 'display:block;margin-top:10px' }), role, h('label', { text: 'Which part?', style: 'display:block;margin-top:10px' }), sel, h('label', { text: 'Access lasts', style: 'display:block;margin-top:10px' }), days),
      actions: [{ label: 'Cancel' }, { label: 'Send invitation', primary: true, onClick: async () => { const r = await PZC.api('access.php', { body: { action: 'invite', email: email.value, role: role.value, folder_id: sel.value || 0, days: +days.value } }); PZC.toast(r.message, 'ok'); done(); } }] });
  }

  /* ---------------- the log ---------------- */
  async function logPanel(box) {
    let last = 0; const body = h('tbody'), more = btn('Older', () => load());
    async function load() { const r = await PZC.api('tokens.php', { body: { action: 'log', before: last } }); r.rows.forEach((x) => { last = x.id; body.append(h('tr', null, td(when(x.at)), td(h('span', { class: x.ok ? '' : 'pzc-bad', text: x.action.replace(/_/g, ' ') })), td(x.token ? 'Token: ' + x.token : x.who || 'You'), td(x.detail), td(x.ip))); }); more.hidden = r.rows.length < 60; }
    await load();
    box.append(h('div', { style: 'overflow-x:auto' }, h('table', { class: 'pzc-table' }, h('thead', null, h('tr', null, ['Time', 'What', 'By', 'Details', 'IP'].map((x) => h('th', { text: x })))), body)), more);
  }

  async function render(box) {
    stopBeat();
    const m = /^#\/access\/invite\/([A-Za-z0-9_-]{43})/.exec(location.hash || ''); if (m) return invitePage(box, m[1]);
    PZC.fill(box, h('p', { class: 'pzc-hint', text: 'Loading…' }));
    const [t, a] = await Promise.all([PZC.api('tokens.php', { body: { action: 'list' } }), PZC.api('access.php', { body: { action: 'overview' } })]);
    const again = () => render(box).catch((e) => PZC.toast(e.message, 'err'));
    const logBox = h('div'), hookBox = h('div'), hostedBox = h('div');
    PZC.fill(box,
      sec('Shared with me', 'Clouds other people shared with this account.', table(['From', 'Covers', 'Allowed', ''], a.got.map((g) => h('tr', null, td(g.owner), td(g.whole ? 'Whole Cloud' : g.folder), td(g.role), td(btn('Open', () => browse(box, g, 0).catch((e) => PZC.toast(e.message, 'err'))), btn('Open Codespace', () => { PZC.csGrant = { id: g.id, owner: g.owner, t: Date.now() }; location.hash = '#/codespace/editor'; }), btn('Leave', async () => { if (await PZC.confirm('Stop using this shared Cloud?', { ok: 'Leave', danger: true })) { await PZC.api('access.php', { body: { action: 'leave', id: g.id } }); again(); } }, ' pzc-btn-danger')))), 'Nothing is shared with you.')),
      sec('People I share with', 'Only you can add or remove people. You can switch any access off at once.', h('div', { class: 'pzc-row', style: 'margin:8px 0' }, btn('Share my Cloud', () => invite(again), ' pzc-btn-primary')),
        table(['Person', 'Covers', 'Allowed', 'Status', ''], a.given.map((g) => h('tr', null, td(g.who || '—'), td(g.whole ? 'Whole Cloud' : g.folder || 'One folder'), td(h('select', { class: 'pzc-select', onchange: (e) => PZC.api('access.php', { body: { action: 'role', id: g.id, role: e.target.value } }).then(() => PZC.toast('Saved.', 'ok')).catch((er) => PZC.toast(er.message, 'err')) }, a.roles.map((r) => h('option', { value: r, text: r, selected: r === g.role })))), td(g.status === 'paused' ? 'Paused' : g.status === 'pending' ? 'Waiting for them to accept' : g.status === 'expired' ? 'Invitation ended' : g.expires ? 'Until ' + when(g.expires) : 'Active'),
          td(g.status === 'active' || g.status === 'paused' ? btn(g.status === 'paused' ? 'Resume' : 'Pause', async () => { await PZC.api('access.php', { body: { action: g.status === 'paused' ? 'resume' : 'pause', id: g.id } }); again(); }) : null, btn('Remove', async () => { if (await PZC.confirm('Remove this access now?', { ok: 'Remove', danger: true })) { await PZC.api('access.php', { body: { action: 'revoke', id: g.id } }); again(); } }, ' pzc-btn-danger')))), 'You have not shared your Cloud with anyone.')),
      sec('API tokens', 'For your own programs and scripts. A token acts like you, but only for what you allow. Address: ' + location.origin + '/cloud/api/v1.php (header "Authorization: Bearer 12345-pzg-…"). A token is 64 characters long.',
        h('div', { class: 'pzc-row', style: 'margin:8px 0' }, btn('New token', () => makeToken(again).catch((e) => PZC.toast(e.message, 'err')), ' pzc-btn-primary'), btn('Use on my website (PHP)', async () => snippetModal())),
        table(['Name', 'Allowed', 'Last used', 'Ends', ''], t.tokens.map((k) => h('tr', null, td(k.name, h('br'), h('small', { class: 'pzc-hint', text: k.prefix })), td(k.scopes.map((s) => SCOPE_NAMES[s] || s).join(', ') + (k.folder ? ' · only ' + k.folder : '') + (k.ips ? ' · IP ' + k.ips : '') + ' · ' + k.rate + ' a minute'), td(when(k.used) + (k.last_ip ? ' (' + k.last_ip + ')' : '')), td(k.revoked ? 'Switched off' : k.expires ? when(k.expires) : 'No end'),
          td(...(k.revoked ? [] : [btn('Rotate', async () => { const pw = await PZC.prompt('Make a new secret for this token', '', { label: 'Your password', ok: 'Rotate' }); if (pw === null || pw === undefined) return; const r = await PZC.api('tokens.php', { body: { action: 'rotate', id: k.id, password: pw } }); showToken(r.token); again(); }), btn('Switch off', async () => { if (await PZC.confirm('Switch this token off? Programs using it stop working at once.', { ok: 'Switch off', danger: true })) { await PZC.api('tokens.php', { body: { action: 'revoke', id: k.id } }); again(); } }, ' pzc-btn-danger')])))), 'No tokens yet.')),
      sec('Hosted files for my own website', 'Tick a file to stop its plain address from working. It is then shown only through short-lived links that your own server asks for with a token (permission: Hosted files). Copies of the link on other websites stop working after a few hours.', hostedBox),
      sec('Webhooks', 'Your own server hears about events as they happen.', hookBox),
      sec('Access log', 'Every token use, invitation and shared-access action on your Cloud. Passwords and file contents are never written here.', logBox));
    await hostedPanel(hostedBox).catch(() => { });
    await hooksPanel(hookBox, again).catch(() => { });
    await logPanel(logBox);
  }
  window.PZCAccess = { render: (box) => render(box).catch((e) => PZC.fill(box, h('p', { text: e.message || 'Could not load this page.' }))) };
})();
