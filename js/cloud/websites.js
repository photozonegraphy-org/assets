/* PhotoZone Hosting: websites (Pro and Max), the questions before a first website, and the Websites tab. */
(function () {
  'use strict';
  const { h } = PZC;
  const MEMBERSHIP = 'https://photozonegraphy.com/membership/';
  const state = () => PZC.api('hosting.php', { method: 'GET', query: { mode: 'sites' } });
  const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/, '');
  const copy = (text) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Copy', onclick: async () => { await PZC.copyText(text); PZC.toast('Copied', 'ok'); } });
  const link = (url) => h('div', { class: 'pzc-dns-row' }, h('code', { text: url }), copy(url));
  const open = (url) => window.open(url, '_blank', 'noopener');
  const STATUS = { live: 'Live', pending: 'Waiting for approval', rejected: 'Not approved', off: 'Turned off', blocked: 'Taken offline by PhotoZone', quarantine: 'Taken offline by PhotoZone', new: 'Not published' };

  function upgrade() {
    PZC.modal({
      title: 'Websites are for Pro and Max', body: h('p', { class: 'pzc-hint', text: 'Website hosting is part of the Pro and Max plans at the moment. You can still keep and edit your website files in Codespace.' }),
      actions: [{ label: 'Close' }, { label: 'See plans', primary: true, onClick: () => { location.href = MEMBERSHIP; } }]
    });
  }
  /** Returns the website state, or null (after telling the person) when websites are not part of their plan. */
  async function guard() { const s = await state(); if (s.allowed) return s; upgrade(); return null; }

  function result(x) {
    const waiting = x.status === 'pending';
    PZC.modal({
      title: waiting ? 'Sent for approval' : 'Your website is live',
      body: h('div', null,
        h('p', { class: 'pzc-hint', text: waiting ? 'We look at every first website before it goes public. You will get an email. Its address will be:' : 'It can take a few minutes to appear the first time.' }),
        link(x.url), x.sub_url ? link(x.sub_url) : null,
        x.index === false ? h('p', { class: 'pzc-hint pzc-warntext', text: '* There is no index.html in this folder, so the home address will show “Not found”.' }) : null),
      actions: [{ label: 'Close' }, { label: waiting ? 'Preview it' : 'Open website', primary: true, onClick: () => open(waiting ? x.preview : x.url) }]
    });
  }

  /** Publishes a Cloud folder as a website, asking for an address name and (the first time) the questions. */
  async function publish(folderId, name, done) {
    const s = await guard(); if (!s) return;
    const have = s.sites.find((w) => w.folder_id === folderId);
    const send = async (extra) => {
      const x = await PZC.api('hosting.php', { body: Object.assign({ action: 'create_site', folder_id: folderId }, extra) });
      if (x.need_application) throw new Error('Please answer the questions.');
      result(x); if (done) done(); return x;
    };
    const ask = s.application === 'none' || s.application === 'rejected';
    if (have && have.slug && !ask) return send({});                                  // publishing the same folder again updates it

    const slug = h('input', { class: 'pzc-input', maxlength: '30', value: (have && have.slug) || slugify(name), placeholder: 'imozumder', autocapitalize: 'none', spellcheck: 'false' });
    const where = h('p', { class: 'pzc-hint' });
    const paint = () => { const v = slugify(slug.value) || 'your-name'; where.textContent = 'Address: ' + s.web_host + '/' + v + '/' + (s.subdomains ? ' and ' + v + '.' + s.root : ''); };
    slug.addEventListener('input', paint); paint();
    const field = (label, el) => h('div', null, h('label', { class: 'pzc-label', text: label }), el);
    let q = null, parts = [field('Address name', slug), where];
    if (ask) {
      const kind = h('select', { class: 'pzc-select', style: 'width:100%' }, h('option', { value: '', text: 'Choose…' }), ...Object.entries(s.kinds).map(([v, t]) => h('option', { value: v, text: t })));
      const about = h('textarea', { class: 'pzc-input', rows: '3', maxlength: '800', placeholder: 'Who it is for and what will be on it' });
      const files = Object.entries(s.filetypes).map(([v, t]) => { const c = h('input', { type: 'checkbox', value: v }); return [c, h('label', { class: 'pzn-opt' }, c, h('span', null, t))]; });
      const visitors = h('select', { class: 'pzc-select', style: 'width:100%' }, ['Under 100 a month', '100 to 1,000 a month', '1,000 to 10,000 a month', 'More than 10,000 a month'].map((t) => h('option', { value: t, text: t })));
      const forms = h('input', { type: 'checkbox' }), rules = h('input', { type: 'checkbox' });
      const domain = h('input', { class: 'pzc-input', maxlength: '120', placeholder: 'Leave empty if none' }), work = h('input', { class: 'pzc-input', maxlength: '200', placeholder: 'Leave empty if none' });
      q = () => ({ kind: kind.value, about: about.value, files: files.filter(([c]) => c.checked).map(([c]) => c.value), visitors: visitors.value, forms: forms.checked ? 1 : 0, domain: domain.value, link: work.value, rules: rules.checked ? 1 : 0 });
      parts = parts.concat([
        h('p', { class: 'pzc-hint', text: 'This is your first website, so tell us about it. We check it before it goes public.' }),
        s.note ? h('p', { class: 'pzc-hint pzc-warntext', text: '* Last time: ' + s.note }) : null,
        field('What kind of website is it?', kind), field('What will be on it?', about),
        h('label', { class: 'pzc-label', text: 'Which files will you host?' }), ...files.map(([, el]) => el),
        field('How many visitors do you expect?', visitors),
        h('label', { class: 'pzn-opt' }, forms, h('span', null, 'It has a form that collects information from visitors')),
        field('Your own domain (optional)', domain), field('A link to your work or social page (optional)', work),
        h('label', { class: 'pzn-opt' }, rules, h('span', null, 'The content is mine or I may use it, and it has no adult, illegal, abusive or misleading material. Breaking this gets the account banned and the files deleted.'))]);
    }
    PZC.modal({
      title: 'Publish website', body: h('div', null, ...parts.filter(Boolean)),
      actions: [{ label: 'Cancel' }, {
        label: ask ? 'Send for approval' : 'Publish', primary: true, onClick: async () => {
          const v = slugify(slug.value); if (v.length < 3) throw new Error('The address name needs at least 3 letters.');
          await send(q ? { slug: v, answers: q() } : { slug: v });
        }
      }]
    });
  }

  /** The Websites tab. head = the Hosting title and tabs built by cloud.js. */
  async function render(content, head, again, fromFolder) {
    const s = await state();
    const note = (text) => h('p', { class: 'pzc-hint', text });
    const top = [head];
    if (!s.allowed) top.push(h('div', { class: 'pzc-hnote' }, h('span', { text: 'Website hosting is for Pro and Max.' }), h('a', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', href: MEMBERSHIP, text: 'See plans' })));
    else if (s.application === 'pending') top.push(note('* Your first website is waiting for approval. We will email you.'));
    else if (s.application === 'rejected') top.push(h('p', { class: 'pzc-hint pzc-warntext', text: '* Not approved: ' + (s.note || 'see your email') + ' Change your files and publish again.' }));
    const rows = s.sites.map((w) => {
      const live = w.status === 'live';
      return h('div', { class: 'pzc-site-row' },
        h('div', null, h('b', { text: w.slug || w.name }), h('small', { class: 'pzc-hint', text: ' · ' + (STATUS[w.status] || w.status) + (w.reason && w.status !== 'live' ? ': ' + w.reason : '') })),
        w.url ? link(w.url) : null, w.sub_url ? link(w.sub_url) : null,
        h('div', { class: 'pzc-row' },
          h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: live ? 'Open' : 'Preview', onclick: () => open(live ? w.url : w.preview) }),
          w.slug ? h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Manage', onclick: () => { location.hash = '#/hosting/websites/' + w.id; } }) : null,
          h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Analytics', onclick: () => { location.hash = '#/hosting/' + w.id; } }),
          (live || w.status === 'off') ? h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: live ? 'Turn off' : 'Turn on', onclick: async () => { try { await PZC.api('hosting.php', { body: { action: 'toggle', id: w.id, enabled: live ? 0 : 1 } }); again(); } catch (e) { PZC.toast(e.message, 'err'); } } }) : null,
          s.allowed && (live || w.status === 'rejected' || w.status === 'new') ? h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Publish again', onclick: () => publish(w.folder_id, w.name, again).catch((e) => PZC.toast(e.message, 'err')) }) : null,
          (w.status !== 'blocked' && w.status !== 'quarantine') ? h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm pzc-btn-danger', text: 'Remove', onclick: () => PZC.modal({ title: 'Remove website', body: 'The public address stops working. Your files stay in your Cloud.', actions: [{ label: 'Cancel' }, { label: 'Remove', danger: true, onClick: async () => { await PZC.api('hosting.php', { body: { action: 'delete', id: w.id } }); again(); } }] }) }) : null));
    });
    PZC.fill(content, ...top, rows.length ? h('div', null, ...rows) : note(s.allowed ? 'No websites yet. Use “Publish a website” to upload a ZIP or folder, or publish from Codespace.' : ''),
      note('Websites on PhotoZone addresses run in a protected box: scripts work, but cookies and local storage do not. On your own domain everything works. Use relative links like “style.css”, not “/style.css”.'),
      h('p', { class: 'pzc-hint' }, h('a', { href: '/cloud/report-hosting.php', target: '_blank', rel: 'noopener', text: 'Report abuse' })));
  }

  /* ---------- one website: publish, versions and backups, maintenance, passwords, redirects (#/hosting/websites/<id>) ---------- */
  const when = (ts) => new Date(ts * 1000).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  async function backup(siteName, id, v) {
    PZC.toast('Preparing the backup…');
    const x = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'version_files', id, version: v.id } });
    const parts = [], zip = new window.PZCDownload.ZipWriter(async (u8) => { parts.push(u8.slice()); });
    for (const f of x.files) {
      const r = await fetch(f.url); if (!r.ok) throw new Error('Could not read ' + f.path);
      const buf = new Uint8Array(await r.arrayBuffer()); await zip.addFile(f.path, (async function* () { yield buf; })(), new Date(), buf.length);
    }
    await zip.finish();
    const a = h('a', { href: URL.createObjectURL(new Blob(parts, { type: 'application/zip' })), download: siteName + '-version-' + v.n + '.zip' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  async function manage(content, head, id) {
    const d = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'site', id } }), w = d.site;
    const again = () => manage(content, head, id).catch((e) => PZC.toast(e.message, 'err'));
    const held = w.status === 'blocked' || w.status === 'quarantine';
    const btn = (text, fn, cls) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (cls ? ' ' + cls : ''), text, onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await fn(); } catch (x) { PZC.toast(x.message, 'err'); } b.disabled = false; } });
    const act = async (body, msg) => { await PZC.api('hosting.php', { body: Object.assign({ id }, body) }); if (msg) PZC.toast(msg, 'ok'); again(); };
    const hint = (text, warn) => h('p', { class: 'pzc-hint' + (warn ? ' pzc-warntext' : ''), text });
    const title = (text) => h('h3', { class: 'pzc-site-h', text });

    const top = [head, h('p', null, h('a', { href: '#/hosting/websites', text: 'All websites' })),
      h('div', null, h('b', { text: w.slug }), h('small', { class: 'pzc-hint', text: ' · ' + (STATUS[w.status] || w.status) + (w.reason && w.status !== 'live' ? ': ' + w.reason : '') })),
      link(w.url), w.sub_url ? link(w.sub_url) : null,
      hint('* PhotoZone addresses are not listed in search engines and cannot be verified as your property. Connect your own domain for that.'),
      h('div', { class: 'pzc-row' }, btn(w.status === 'live' ? 'Open website' : 'Preview', () => open(w.status === 'live' ? w.url : w.preview)))];
    if (held || !d.allowed) return PZC.fill(content, ...top.filter(Boolean), hint(held ? '* This website was taken offline by PhotoZone. Please contact support.' : '* Website hosting is for Pro and Max, so this website is offline.', true));

    const publishRow = [title('Publish'),
    hint(d.folder === null ? 'The website folder is gone from your Cloud. The published version stays online. Upload the website again to change it.' : 'Visitors see the version you published. Changes in the folder “' + d.folder + '” go online only when you publish.'),
    d.changed ? hint('* You changed files since the last publish.', true) : null,
    h('div', { class: 'pzc-row' },
      d.folder !== null && w.status !== 'rejected' ? btn(d.changed === false ? 'Publish again' : 'Publish changes', () => act({ action: 'site_publish' }, 'Published. It can take a few minutes to appear.'), d.changed ? 'pzc-btn-primary' : '') : null,
      w.status === 'rejected' ? btn('Send for approval again', () => publish(w.folder_id, w.name, again), 'pzc-btn-primary') : btn('Upload a new ZIP or folder', () => window.PZCPublish.open(again, { id, name: w.slug })),
      d.folder !== null ? btn('Save a backup now', () => act({ action: 'site_backup' }, 'Backup saved')) : null)];

    const history = h('input', {
      type: 'checkbox', checked: d.history, onchange: async (e) => {
        const box = e.currentTarget, on = box.checked, set = () => act({ action: 'site_history', on: on ? 1 : 0 }, on ? 'Longer history is on' : 'Only the latest 2 versions are kept');
        if (!on && d.versions.length > 2) { box.checked = true; PZC.modal({ title: 'Keep only 2 versions?', body: 'Older versions are deleted now and cannot be brought back.', actions: [{ label: 'Cancel' }, { label: 'Delete older versions', danger: true, onClick: set }] }); return; }
        try { await set(); } catch (x) { box.checked = !on; PZC.toast(x.message, 'err'); }
      }
    });
    const versions = [title('Versions and backups'),
    h('label', { class: 'pzn-opt' }, history, h('span', null, 'Keep longer history (up to ' + d.history_max + ' versions)')),
    hint((d.history ? 'Up to ' + d.keep + ' versions are kept.' : 'The latest 2 versions are always kept; older ones are deleted automatically.') + ' Old copies of edited files count towards your storage' + (d.kept_bytes ? ' (now ' + PZC.fmtBytes(d.kept_bytes) + ' across your websites)' : '') + '.'),
    hint('* A file you move to the trash goes offline, and deleting it for good removes it from every version too.', true),
    ...d.versions.map((v) => {
      const live = v.id === d.live_version;
      return h('div', { class: 'pzc-site-row' },
        h('div', null, h('b', { text: 'Version ' + v.n }), h('small', { class: 'pzc-hint', text: ' · ' + when(v.ts) + ' · ' + v.files + ' files · ' + PZC.fmtBytes(v.bytes) + ' · ' + v.note + (live ? ' · Live now' : '') })),
        h('div', { class: 'pzc-row' }, live ? null : btn('Make live', () => act({ action: 'site_rollback', version: v.id }, 'Version ' + v.n + ' is live again')),
          btn('Download ZIP', () => backup(w.slug, id, v)),
          live ? null : btn('Delete', () => PZC.modal({ title: 'Delete version ' + v.n + '?', body: 'It cannot be brought back.', actions: [{ label: 'Cancel' }, { label: 'Delete', danger: true, onClick: () => act({ action: 'site_version_delete', version: v.id }) }] }), 'pzc-btn-danger')));
    }),
    d.versions.length ? null : hint('No versions yet. Publish once to start the history.')];

    /* settings: one Save button for the three */
    const maint = h('input', { type: 'checkbox', checked: d.maintenance }), message = h('textarea', { class: 'pzc-input', rows: '2', maxlength: '300', placeholder: 'This website is being updated. Please come back soon.' }); message.value = d.message;
    const protect = h('div', { class: 'pzc-rules' }), redirects = h('div', { class: 'pzc-rules' });
    const remover = (row) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Remove', onclick: () => row.remove() });
    const addProtect = (path, existing) => {
      const f = h('input', { class: 'pzc-input', placeholder: 'Folder, e.g. clients (empty = whole website)', value: path ? path.replace(/\/$/, '') : '', readOnly: !!existing, 'aria-label': 'Folder' });
      const p = h('input', { class: 'pzc-input', type: 'password', autocomplete: 'new-password', placeholder: existing ? 'Password unchanged' : 'Password (8 or more)', 'aria-label': 'Password' });
      const row = h('div', { class: 'pzc-rule' }, f, p); row.append(remover(row)); row.get = () => ({ path: f.value, password: p.value }); protect.append(row);
    };
    const addRedirect = (r) => {
      const from = h('input', { class: 'pzc-input', placeholder: '/old-page', value: (r && r.from) || '', 'aria-label': 'Old address' }), to = h('input', { class: 'pzc-input', placeholder: '/new-page', value: (r && r.to) || '', 'aria-label': 'New address' });
      const code = h('select', { class: 'pzc-select', 'aria-label': 'Kind' }, h('option', { value: 302, text: 'Temporary', selected: !r || r.code === 302 }), h('option', { value: 301, text: 'Permanent', selected: !!r && r.code === 301 }));
      const row = h('div', { class: 'pzc-rule' }, from, to, code); row.append(remover(row)); row.get = () => ({ from: from.value, to: to.value, code: +code.value }); redirects.append(row);
    };
    d.protect.forEach((p) => addProtect(p, true)); d.redirects.forEach(addRedirect);
    const save = () => act({ action: 'site_config', maintenance: maint.checked ? 1 : 0, message: message.value, protect: [...protect.children].map((r) => r.get()), redirects: [...redirects.children].map((r) => r.get()) }, 'Saved. Visitors see it in about a minute.');
    maint.addEventListener('change', save);          // switching maintenance mode saves at once
    const settings = !d.live_version ? [title('Settings'), hint('Publish the website once more to use maintenance mode, passwords and redirects.')] : [
      title('Maintenance mode'), h('label', { class: 'pzn-opt' }, maint, h('span', null, 'Show a “back soon” page instead of the website')), message,
      title('Password protection'), hint('Visitors are asked for the password by their browser; any user name works. On PhotoZone addresses, JavaScript modules and fetch() do not work inside a protected folder.'), protect,
      h('div', { class: 'pzc-row' }, btn('Add a protected folder', () => addProtect('', false))),
      title('Redirects'), hint('Old address: starts with /, and may end with * (for example /blog/*). New address: a page of this website, or an https address on your own connected domain or PhotoZone website' + (d.targets.length ? ' (' + d.targets.join(', ') + ')' : '') + '.'), redirects,
      h('div', { class: 'pzc-row' }, btn('Add a redirect', () => addRedirect(null))),
      h('div', { class: 'pzc-row pzc-site-save' }, btn('Save settings', save, 'pzc-btn-primary'))];

    PZC.fill(content, ...[...top, ...publishRow, ...versions, ...settings].filter(Boolean));
  }

  window.PZCSites = { guard, publish, render, manage };
})();
