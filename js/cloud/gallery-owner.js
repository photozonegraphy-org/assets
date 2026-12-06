/**
 * PhotoZone Cloud — Client Galleries, photographer side (dashboard, settings, review, analytics).
 * Galleries reference Cloud files; nothing is copied or re-uploaded.
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h;
  const STATUS = { draft: 'Draft', published: 'Live', expired: 'Expired', archived: 'Archived', disabled: 'Disabled' };
  const call = (body) => PZC.api('galleries.php', { body });
  const act = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { PZC.toast(e.message || 'Something went wrong.', 'err'); } };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  let root = null, after = null;

  async function render(container) {
    root = container; after = null;
    PZC.fill(container, h('div', { class: 'pzc-empty' }, h('p', { text: 'Loading galleries…' })));
    const r = await PZC.api('galleries.php', { method: 'GET' });
    const head = h('div', { class: 'pzc-gal-bar' },
      h('p', { class: 'pzc-hint', text: 'Pick photos in Photos or Folders, press Gallery, and share the link with your client. Your originals are never copied.' }),
      h('button', { class: 'pzc-btn pzc-btn-primary', onclick: act(() => createDialog([])) }, PZC.icon('plus', 16), 'New gallery'));
    if (!r.galleries.length) return PZC.fill(container, head, h('div', { class: 'pzc-empty' }, h('h2', { text: 'No client galleries yet' }), h('p', { text: 'Create one, add photos from your Cloud, then share the private link.' })));
    PZC.fill(container, head, h('div', { class: 'pzc-gal-grid' }, r.galleries.map(card)));
  }
  const reload = () => (after ? after() : root && render(root));

  function stat(icon, n, title) { return h('span', { class: 'pzc-gstat', title }, PZC.icon(icon, 14), String(n)); }
  function card(g) {
    const cover = g.cover_url ? h('img', { src: g.cover_url, alt: '', loading: 'lazy' }) : h('div', { class: 'pzc-gcover-empty' }, PZC.icon('gallery', 30));
    const menu = (e) => PZC.menu(e.currentTarget, [
      { label: 'Design & branding', icon: 'image', onClick: () => designDialog(g) }, { label: 'Sections', icon: 'folder', onClick: act(() => sectionsDialog(g)) }, { label: 'Settings', icon: 'gear', onClick: () => settingsDialog(g) }, { label: 'Arrange photos & cover', icon: 'image', onClick: () => arrangeDialog(g) }, { label: 'Review selections & comments', icon: 'check', onClick: () => reviewDialog(g) }, { label: 'Analytics', icon: 'clock', onClick: () => analyticsDialog(g) },
      { label: 'Preview as client', icon: 'image', onClick: () => window.open(g.url, '_blank', 'noopener') }, '-',
      g.status === 'published' || g.status === 'expired' ? { label: 'Unpublish (back to draft)', icon: 'lock', onClick: () => setStatus(g, 'draft') } : { label: 'Publish', icon: 'upload', onClick: () => setStatus(g, 'published') },
      { label: 'Extend expiry by 7 days', icon: 'clock', onClick: act(async () => { await call({ action: 'extend', id: g.id, days: 7 }); PZC.toast('Extended', 'ok'); reload(); }) },
      { label: 'Make a new link (old one stops working)', icon: 'link', onClick: act(async () => { if (!(await PZC.confirm('The current link stops working immediately.', { title: 'Make a new link?', ok: 'Make new link' }))) return; const r = await call({ action: 'regenerate', id: g.id }); await PZC.copyText(r.url); PZC.toast('New link copied', 'ok'); reload(); }) },
      { label: 'Duplicate', icon: 'copy', onClick: act(async () => { await call({ action: 'duplicate', id: g.id }); PZC.toast('Duplicated as a draft', 'ok'); reload(); }) },
      { label: g.status === 'archived' ? 'Unarchive' : 'Archive', icon: 'folder', onClick: () => setStatus(g, g.status === 'archived' ? 'draft' : 'archived') },
      { label: 'Disable access', icon: 'lock', onClick: () => setStatus(g, 'disabled') }, '-',
      { label: 'Delete gallery', icon: 'trash', danger: true, onClick: act(async () => { if (!(await PZC.confirm('The gallery, its comments, reactions and selections are deleted. Your photos stay in your Cloud.', { title: 'Delete “' + g.title + '”?', ok: 'Delete', danger: true }))) return; await call({ action: 'delete', id: g.id }); reload(); }) }]);
    return h('article', { class: 'pzc-gcard' }, h('div', { class: 'pzc-gcover' }, cover, h('span', { class: 'pzc-badge ' + (g.status === 'published' ? 'active' : g.status === 'draft' ? 'draft' : 'expired'), text: STATUS[g.status] || g.status }),
      g.new_comments ? h('span', { class: 'pzc-gnew', text: g.new_comments + ' new' }) : null, g.submitted_ts ? h('span', { class: 'pzc-gsub', text: 'Selection submitted' }) : null),
      h('div', { class: 'pzc-gbody' }, h('h3', { text: g.title }), h('p', { class: 'pzc-hint', text: plural(g.items, 'photo') + (g.expires_ts ? ' · expires ' + PZC.fmtTs(g.expires_ts) : ' · no expiry') + (g.has_password ? ' · password' : '') }),
        h('div', { class: 'pzc-gstats' }, stat('image', g.view_count, 'Views'), stat('team', g.visitors, 'Visitors'), stat('star', g.reactions, 'Reactions'), stat('info', g.comments, 'Comments'), stat('check', g.selected + (g.selection_limit ? '/' + g.selection_limit : ''), 'Selected'), stat('download', g.download_count, 'Downloads')),
        h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', onclick: async (e) => { if (await PZC.copyText(g.url)) { e.currentTarget.textContent = 'Copied ✓'; } } }, PZC.icon('link', 14), 'Copy link'),
          h('button', { class: 'pzc-btn pzc-btn-sm', onclick: () => designDialog(g) }, 'Design'), h('button', { class: 'pzc-btn pzc-btn-sm', onclick: () => reviewDialog(g) }, 'Review'), h('button', { class: 'pzc-icon-btn', 'aria-label': 'More', onclick: menu }, PZC.icon('dots')))));
  }
  const setStatus = act(async (g, status) => { await call({ action: 'status', id: g.id, status }); PZC.toast(status === 'published' ? 'Gallery is live — copy the link and send it.' : 'Updated', 'ok'); reload(); });

  /* ---- create / add photos ---- */
  async function createDialog(ids) {
    const title = h('input', { class: 'pzc-input', maxlength: '160', placeholder: 'e.g. Aisha & Rafi — Wedding' });
    PZC.modal({
      title: 'New client gallery', body: h('div', null, h('label', { class: 'pzc-label', text: 'Gallery title' }), title, ids.length ? h('p', { class: 'pzc-hint', text: plural(ids.length, 'selected photo') + ' will be added.' }) : h('p', { class: 'pzc-hint', text: 'You can add photos afterwards: select them and press Gallery.' })),
      actions: [{ label: 'Cancel' }, { label: 'Create', primary: true, onClick: async () => { const r = await call({ action: 'create', title: title.value, file_ids: ids.length ? ids : undefined }); PZC.toast('Gallery created as a draft', 'ok'); location.hash = '#/galleries'; if (root) reload(); return r && undefined; } }]
    });
  }
  async function addTo(ids) {
    const r = await PZC.api('galleries.php', { method: 'GET' });
    if (!r.galleries.length) return createDialog(ids);
    const pick = h('select', { class: 'pzc-select', style: 'width:100%' }, [h('option', { value: '0', text: '＋ New gallery…' })].concat(r.galleries.map((g) => h('option', { value: String(g.id), text: g.title + ' (' + g.items + ')' }))));
    PZC.modal({
      title: 'Add ' + plural(ids.length, 'photo') + ' to a gallery', body: h('div', null, h('label', { class: 'pzc-label', text: 'Gallery' }), pick),
      actions: [{ label: 'Cancel' }, { label: 'Continue', primary: true, onClick: () => { if (pick.value === '0') { setTimeout(() => createDialog(ids), 0); return; } return act(async () => { const x = await call({ action: 'add_items', id: Number(pick.value), file_ids: ids }); PZC.toast('Added ' + plural(x.added, 'photo'), 'ok'); })(); } }]
    });
  }

  /* ---- settings ---- */
  function settingsDialog(g) {
    const title = h('input', { class: 'pzc-input', value: g.title, maxlength: '160' }), msg = h('textarea', { class: 'pzc-textarea', maxlength: '2000', placeholder: 'A personal note your client sees at the top' }); msg.value = g.message || '';
    const sw = (key, label) => { const i = h('input', { type: 'checkbox' }); i.checked = !!g[key]; i.dataset.k = key; return h('label', { class: 'pzc-switch' }, i, label); };
    const sws = [sw('allow_favorite', 'Clients can react with emojis'), sw('allow_comment', 'Clients can comment'), sw('allow_select', 'Clients can choose their favourites and submit a selection'), sw('allow_download', 'Clients can download originals'), sw('allow_zip', 'Allow “download all as ZIP”'), sw('show_owner', 'Show my name on the gallery')];
    const quality = h('select', { class: 'pzc-select', style: 'width:100%' }, [['full', 'Full quality in the viewer'], ['preview', 'Small previews only (protects your originals)']].map(([v, t]) => h('option', { value: v, text: t }))); quality.value = g.view_quality;
    const thanks = h('textarea', { class: 'pzc-textarea', maxlength: '1000', placeholder: 'Shown to your client after they submit their selection' }); thanks.value = g.thank_you || '';
    const sortSel = h('select', { class: 'pzc-select', style: 'width:100%' }, [['manual', 'The order I added them'], ['date', 'By date taken'], ['name', 'By file name']].map(([v, t]) => h('option', { value: v, text: t }))); sortSel.value = g.sort_mode || 'manual';
    const sel = h('input', { class: 'pzc-input', type: 'number', min: '1', placeholder: 'No limit', value: g.selection_limit || '' }), dl = h('input', { class: 'pzc-input', type: 'number', min: '1', placeholder: 'No limit', value: g.download_limit || '' });
    const pw = h('input', { class: 'pzc-input', type: 'password', autocomplete: 'new-password', placeholder: g.has_password ? 'Leave empty to keep the current password' : 'Optional password' }), pwOff = h('input', { type: 'checkbox' });
    const exp = h('select', { class: 'pzc-select', style: 'width:100%' }, [['keep', g.expires_ts ? 'Keep current expiry (' + PZC.fmtTs(g.expires_ts) + ')' : 'No expiry (permanent)'], ['', 'Never expires'], ['7', 'In 7 days'], ['14', 'In 14 days'], ['30', 'In 30 days'], ['90', 'In 90 days'], ['365', 'In 1 year']].map(([v, t]) => h('option', { value: v, text: t })));
    const color = h('input', { type: 'color', value: g.brand_color || '#2855a0' }), colorOff = h('input', { type: 'checkbox' }); colorOff.checked = !g.brand_color;
    PZC.modal({
      title: 'Gallery settings', wide: true, body: h('div', { class: 'pzc-set-form' },
        h('label', { class: 'pzc-label', text: 'Title' }), title, h('label', { class: 'pzc-label', text: 'Message to your client' }), msg, h('label', { class: 'pzc-label', text: 'What clients can do' }), ...sws,
        h('label', { class: 'pzc-label', text: 'Viewing quality' }), quality, h('label', { class: 'pzc-label', text: 'Photo order' }), sortSel, h('label', { class: 'pzc-label', text: 'Thank-you message' }), thanks, h('div', { class: 'pzc-grid2' }, h('div', null, h('label', { class: 'pzc-label', text: 'Selection limit (photos)' }), sel), h('div', null, h('label', { class: 'pzc-label', text: 'Download limit (files)' }), dl)),
        h('label', { class: 'pzc-label', text: 'Password' }), pw, h('label', { class: 'pzc-switch' }, pwOff, 'Remove the password'), h('label', { class: 'pzc-label', text: 'Link expiry' }), exp,
        h('label', { class: 'pzc-label', text: 'Brand colour' }), h('div', { class: 'pzc-row' }, color, h('label', { class: 'pzc-switch', style: 'margin:0' }, colorOff, 'Use the default colour')),
        h('p', { class: 'pzc-hint', text: 'Link: ' + g.url })),
      actions: [{ label: 'Cancel' }, {
        label: 'Save', primary: true, onClick: async () => {
          const body = { action: 'update', id: g.id, title: title.value, message: msg.value, view_quality: quality.value, thank_you: thanks.value, sort_mode: sortSel.value, selection_limit: sel.value || null, download_limit: dl.value || null, brand_color: colorOff.checked ? '' : color.value };
          sws.forEach((l) => { const i = l.querySelector('input'); body[i.dataset.k] = i.checked; });
          if (pwOff.checked) body.password = ''; else if (pw.value) body.password = pw.value;
          if (exp.value !== 'keep') body.expires_days = exp.value === '' ? null : Number(exp.value);
          await call(body); PZC.toast('Saved', 'ok'); reload();
        }
      }]
    });
  }

  /* ---- design: how the gallery looks and behaves for clients ---- */
  const PRESETS = {
    'Clean': { theme: 'light', layout: 'masonry', font: 'sans', gap: 'small', corners: 'soft', cover: 'banner', align: 'center' },
    'Dark studio': { theme: 'dark', layout: 'rows', font: 'sans', gap: 'small', corners: 'square', cover: 'full', align: 'left' },
    'Wedding': { theme: 'sand', layout: 'masonry', font: 'serif', gap: 'large', corners: 'square', cover: 'full', align: 'center' },
    'Contact sheet': { theme: 'light', layout: 'grid', font: 'mono', gap: 'small', corners: 'square', cover: 'none', align: 'left', show_names: true, size: 's' },
  };
  function designDialog(g) {
    const d = Object.assign({}, g.design), fields = {};
    const select = (key, label, options) => { const s = h('select', { class: 'pzc-select', style: 'width:100%' }, options.map(([v, t]) => h('option', { value: v, text: t }))); s.value = String(d[key]); fields[key] = () => s.value; s.dataset.k = key; return h('div', null, h('label', { class: 'pzc-label', text: label }), s); };
    const input = (key, label, placeholder, max) => { const i = h('input', { class: 'pzc-input', maxlength: String(max), placeholder, value: d[key] || '' }); fields[key] = () => i.value; return h('div', null, h('label', { class: 'pzc-label', text: label }), i); };
    const check = (key, label) => { const i = h('input', { type: 'checkbox' }); i.checked = !!d[key]; i.dataset.k = key; fields[key] = () => i.checked; return h('label', { class: 'pzc-switch' }, i, label); };
    const form = h('div', { class: 'pzc-set-form' },
      h('label', { class: 'pzc-label', text: 'Start from a style' }),
      h('div', { class: 'pzc-row' }, Object.keys(PRESETS).map((name) => h('button', {
        type: 'button', class: 'pzc-btn pzc-btn-sm', text: name, onclick: () => {
          for (const [k, v] of Object.entries(PRESETS[name])) { const el = form.querySelector('[data-k="' + k + '"]'); if (el) { if (el.type === 'checkbox') el.checked = v; else el.value = v; } }
          PZC.toast(name + ' applied. Press Save to keep it.');
        }
      }))),
      h('h4', { class: 'pzc-sec', text: 'Layout' }),
      h('div', { class: 'pzc-grid2' },
        select('theme', 'Theme', [['auto', 'Follow the client’s device'], ['light', 'Light'], ['dark', 'Dark'], ['sand', 'Warm paper']]),
        select('layout', 'Photo layout', [['masonry', 'Columns'], ['rows', 'Even rows'], ['grid', 'Square grid']]),
        select('size', 'Photo size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]),
        select('gap', 'Spacing', [['none', 'None'], ['small', 'Small'], ['large', 'Wide']]),
        select('corners', 'Corners', [['soft', 'Rounded'], ['square', 'Square']]),
        select('font', 'Font', [['sans', 'Modern'], ['serif', 'Classic serif'], ['mono', 'Typewriter']]),
        select('cover', 'Cover', [['banner', 'Banner'], ['full', 'Full screen'], ['none', 'No cover']]),
        select('cover_pos', 'Cover focus', [['center', 'Middle'], ['top', 'Top'], ['bottom', 'Bottom']]),
        select('align', 'Titles', [['center', 'Centred'], ['left', 'Left']]),
        select('slide_seconds', 'Slideshow speed', [['3', '3 seconds'], ['4', '4 seconds'], ['6', '6 seconds'], ['10', '10 seconds']])),
      h('p', { class: 'pzc-hint', text: 'The cover is the first photo. Change it under “Arrange photos & cover”.' }),
      h('h4', { class: 'pzc-sec', text: 'Your studio' }),
      h('div', { class: 'pzc-grid2' }, input('studio', 'Studio name', 'e.g. Noor Studio', 80), input('subtitle', 'Date or subtitle', 'e.g. 12 December 2026', 80), input('website', 'Website', 'yourstudio.com', 200), input('email', 'Contact email', 'hello@yourstudio.com', 120)),
      input('footer', 'Footer text', 'Thank you for choosing us', 200),
      h('h4', { class: 'pzc-sec', text: 'What clients see' }),
      check('slideshow', 'Slideshow button'), check('filters', 'Filters: my choices, liked, commented'), check('share', 'Share button'), check('show_names', 'File names under photos'), check('powered', 'Show “Gallery by PhotoZone Graphy”'),
      h('h4', { class: 'pzc-sec', text: 'Privacy and proofing' }),
      check('require_name', 'Ask for the client’s name before showing the photos'), check('ask_email', 'Also ask for their email'), check('protect', 'Make saving photos harder (blocks right-click and long-press)'),
      input('watermark', 'Watermark over the large view', 'e.g. © Elena Studio (empty = none)', 40),
      h('p', { class: 'pzc-hint', text: '* These two only discourage copying; a screenshot is always possible. For real protection also choose “Small previews only” and turn downloads off in Settings.' }));
    PZC.modal({
      title: 'Design · ' + g.title, wide: true, body: form, actions: [{ label: 'Cancel' }, { label: 'Preview', onClick: () => { window.open(g.url, '_blank', 'noopener'); return false; } }, {
        label: 'Save', primary: true, onClick: async () => {
          const out = Object.assign({}, d); for (const [k, get] of Object.entries(fields)) out[k] = get();
          await call({ action: 'update', id: g.id, design: out }); PZC.toast('Design saved', 'ok'); reload();
        }
      }]
    });
  }

  /* ---- sections: group photos into parts such as Ceremony, Reception ---- */
  async function sectionsDialog(g) {
    const r = await PZC.api('gallery-order.php', { method: 'GET', query: { gallery_id: g.id } });
    const sections = (g.design.sections || []).map((s) => ({ name: s.name, ids: new Set(s.ids) }));
    let cur = 0;
    const box = h('div');
    const draw = () => {
      const s = sections[cur];
      PZC.fill(box, h('p', { class: 'pzc-hint', text: 'Add a section, then tap the photos that belong in it. Clients see one tab per section.' }),
        h('div', { class: 'pzc-row' }, sections.map((x, n) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (n === cur ? ' pzc-btn-primary' : ''), text: x.name + ' (' + x.ids.size + ')', onclick: () => { cur = n; draw(); } })),
          h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: '+ Section', onclick: act(async () => { if (sections.length >= 20) return PZC.toast('20 sections at most.'); const n = await PZC.prompt('New section', '', { label: 'Name', ok: 'Add', maxlength: 40 }); if (n && n.trim()) { sections.push({ name: n.trim(), ids: new Set() }); cur = sections.length - 1; draw(); } }) })),
        s ? h('div', { class: 'pzc-row', style: 'margin:10px 0' }, h('button', { type: 'button', class: 'pzc-link-btn', text: 'Rename', onclick: act(async () => { const n = await PZC.prompt('Rename section', s.name, { label: 'Name', ok: 'Save', maxlength: 40 }); if (n && n.trim()) { s.name = n.trim(); draw(); } }) }), h('button', { type: 'button', class: 'pzc-link-btn', text: 'Delete section', onclick: () => { sections.splice(cur, 1); cur = 0; draw(); } })) : null,
        s ? h('div', { class: 'pzc-pickgrid' }, r.items.map((it) => {
          const b = h('button', { type: 'button', class: s.ids.has(it.id) ? 'on' : '', 'aria-pressed': s.ids.has(it.id) ? 'true' : 'false', title: it.name }, it.preview ? h('img', { src: it.preview, alt: it.name, loading: 'lazy' }) : h('span', { text: it.name }));
          b.addEventListener('click', () => { const on = !s.ids.has(it.id); if (on) s.ids.add(it.id); else s.ids.delete(it.id); b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); }); return b;
        })) : null);
    };
    draw();
    PZC.modal({
      title: 'Sections · ' + g.title, wide: true, body: box, actions: [{ label: 'Cancel' }, {
        label: 'Save', primary: true, onClick: async () => {
          await call({ action: 'update', id: g.id, design: Object.assign({}, g.design, { sections: sections.map((s) => ({ name: s.name, ids: [...s.ids] })) }) }); PZC.toast('Sections saved', 'ok'); reload();
        }
      }]
    });
  }

  /* ---- review ---- */
  function printReview(g, r) {
    const w = window.open('', '_blank'); if (!w) return PZC.toast('Allow pop-ups to print or save as PDF.', 'err');
    const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const rows = (r.selections || []).map((s, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td>' + esc(s.votes != null ? s.votes : '') + '</td></tr>').join('');
    const com = (r.comments || []).map((c) => '<li><b>' + esc(c.name || c.file || '') + '</b> — ' + esc(c.text || c.body || '') + '</li>').join('');
    w.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(g.title) + ' — selection</title><style>body{font:14px system-ui;margin:32px;color:#111}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px 8px;text-align:left}h1{font-size:20px}</style><h1>' + esc(g.title) + '</h1><p>' + (r.selections || []).length + ' photos selected</p><table><tr><th>#</th><th>File</th><th>Votes</th></tr>' + rows + '</table>' + (com ? '<h2>Comments</h2><ul>' + com + '</ul>' : '') + '<script>window.onload=function(){print()}<\/script>');
    w.document.close();
  }
  async function arrangeDialog(g) {
    const r = await PZC.api('gallery-order.php', { method: 'GET', query: { gallery_id: g.id } });
    let order = r.items.slice(), from = null;
    const grid = h('div', { class: 'pzc-arr' }), draw = () => {
      grid.replaceChildren(...order.map((it, i) => {
        const t = h('div', { class: 'pzc-arr-t' + (i === 0 ? ' cover' : ''), draggable: 'true', 'data-i': i }, it.preview ? h('img', { src: it.preview, alt: '', loading: 'lazy' }) : h('span', { text: it.name }),
          i === 0 ? h('b', { class: 'pzc-arr-badge', text: 'Cover' }) : h('button', { type: 'button', class: 'pzc-arr-cov', text: 'Make cover', onclick: () => { order.unshift(order.splice(i, 1)[0]); draw(); } }),
          h('span', { class: 'pzc-arr-mv' }, h('button', { type: 'button', 'aria-label': 'Move earlier', text: '‹', onclick: () => { if (i > 0) { order.splice(i - 1, 0, order.splice(i, 1)[0]); draw(); } } }), h('button', { type: 'button', 'aria-label': 'Move later', text: '›', onclick: () => { if (i < order.length - 1) { order.splice(i + 1, 0, order.splice(i, 1)[0]); draw(); } } })));
        t.addEventListener('dragstart', () => { from = i; t.classList.add('drag'); }); t.addEventListener('dragend', () => t.classList.remove('drag'));
        t.addEventListener('dragover', (e) => e.preventDefault()); t.addEventListener('drop', (e) => { e.preventDefault(); if (from === null || from === i) return; order.splice(i, 0, order.splice(from, 1)[0]); from = null; draw(); });
        return t;
      }));
    };
    draw();
    PZC.modal({
      title: 'Arrange photos', wide: true, body: h('div', null, h('p', { class: 'pzc-hint', text: 'Drag photos, or use the arrows. The first photo is the cover.' }), grid),
      actions: [{ label: 'Cancel' }, { label: 'Save order', primary: true, onClick: async () => { await PZC.api('gallery-order.php', { body: { gallery_id: g.id, ids: order.map((x) => x.id) } }); PZC.toast('Order saved', 'ok'); reload(); } }]
    });
  }

  async function reviewDialog(g) {
    const r = await call({ action: 'review', id: g.id });
    const names = r.selections.map((s) => s.name);
    const body = h('div', null,
      (r.people || []).length ? [h('h4', { class: 'pzc-sec', text: 'Visitors and their notes' }), h('div', { class: 'pzc-comments' }, r.people.map((p) => h('div', { class: 'pzc-cmt' }, h('b', { text: p.name || 'Guest' }), h('small', { text: (p.email ? ' · ' + p.email : '') + ' · ' + PZC.fmtTs(p.ts) }), p.note ? h('p', { text: p.note }) : null)))] : null,
      h('h4', { class: 'pzc-sec', text: 'Selected photos (' + r.selections.length + ')' }),
      r.selections.length ? h('div', { class: 'pzc-thumbs' }, r.selections.slice(0, 200).map((s) => h('figure', { title: s.name }, s.url ? h('img', { src: s.url, alt: '', loading: 'lazy' }) : h('div', { class: 'pzc-gcover-empty' }), h('figcaption', { text: s.name })))) : h('p', { class: 'pzc-hint', text: 'Nothing selected yet.' }),
      r.favorites.length ? [h('h4', { class: 'pzc-sec', text: 'Most loved' }), h('p', { class: 'pzc-hint', text: r.favorites.slice(0, 8).map((f) => f.name + ' (' + f.n + ')').join(' · ') })] : null,
      h('h4', { class: 'pzc-sec', text: 'Comments (' + r.comments.length + ')' }),
      r.comments.length ? h('div', { class: 'pzc-comments' }, r.comments.map((c) => h('div', { class: 'pzc-cmt' }, h('b', { text: c.name }), h('small', { text: (c.file ? ' on ' + c.file : ' (general)') + ' · ' + PZC.fmtTs(c.ts) }), h('p', { text: c.body })))) : h('p', { class: 'pzc-hint', text: 'No comments yet.' }));
    const download = (name, text, type) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); };
    PZC.modal({
      title: g.title + (r.submitted_ts ? ' · submitted ' + PZC.fmtTs(r.submitted_ts) : ''), wide: true, body,
      actions: [{ label: 'Close' }, r.submitted_ts ? { label: 'Reopen selection', onClick: async () => { await call({ action: 'reopen', id: g.id }); PZC.toast('Clients can change their selection again', 'ok'); reload(); } } : null,
      { label: 'Copy file names', onClick: async () => { await PZC.copyText(names.join('\n')); PZC.toast('Copied ' + names.length + ' names', 'ok'); return false; } },
      { label: 'Print / PDF', onClick: () => printReview(g, r) },
      { label: 'Download CSV', onClick: () => { download(g.title.replace(/[^\w-]+/g, '_') + '-selection.csv', 'file,votes\n' + r.selections.map((s) => '"' + s.name.replace(/"/g, '""') + '",' + s.votes).join('\n'), 'text/csv'); return false; } },
      {
        label: 'Move selected to a folder', primary: true, onClick: async () => {
          const name = await PZC.prompt('Folder for the selected photos', g.title + ' — selected', { label: 'New folder name', ok: 'Move' });
          if (!name) return false;
          const m = await call({ action: 'move_selected', id: g.id, folder_name: name }); PZC.toast('Moved ' + plural(m.moved, 'photo') + ' into “' + name + '”', 'ok');
        }
      }].filter(Boolean)
    });
  }

  /* ---- analytics ---- */
  async function analyticsDialog(g) {
    const r = await call({ action: 'analytics', id: g.id });
    const t = {}; r.totals.forEach((x) => { t[x.type] = x; });
    const n = (k) => (t[k] ? Number(t[k].n) : 0), u = (k) => (t[k] ? Number(t[k].u) : 0);
    const days = [], today = new Date(); for (let i = 13; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); days.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
    const per = (type) => days.map((d) => { const x = r.daily.find((y) => y.d === d && y.type === type); return x ? Number(x.n) : 0; });
    const views = per('view'), max = Math.max(1, ...views);
    const tile = (label, val, sub) => h('div', { class: 'pzc-an' }, h('b', { text: String(val) }), h('span', { text: label }), sub ? h('small', { text: sub }) : null);
    PZC.modal({
      title: 'Analytics · ' + g.title, wide: true, body: h('div', null,
        h('div', { class: 'pzc-an-grid' }, tile('Visits', n('view')), tile('Visitors', u('view'), 'per browser'), tile('Photos opened', n('img')), tile('Reactions', n('fav')), tile('Comments', n('comment')), tile('Selected', n('select')), tile('Downloads', n('download')), tile('Submitted', n('submit'))),
        h('h4', { class: 'pzc-sec', text: 'Visits, last 14 days' }), h('div', { class: 'pzc-bars' }, views.map((v, i) => h('i', { title: days[i] + ': ' + v, style: 'height:' + Math.max(3, (v / max) * 100) + '%' }))),
        r.first_view_ts ? h('p', { class: 'pzc-hint', text: 'First opened ' + PZC.fmtTs(r.first_view_ts) + ' · last opened ' + PZC.fmtTs(r.last_view_ts) }) : h('p', { class: 'pzc-hint', text: 'Nobody has opened this gallery yet.' }),
        r.top.length ? [h('h4', { class: 'pzc-sec', text: 'Most viewed photos' }), h('p', { class: 'pzc-hint', text: r.top.map((x) => x.name + ' (' + x.n + ')').join(' · ') })] : null,
        h('p', { class: 'pzc-hint', text: r.note + ' Day buckets follow the server clock.' })), actions: [{ label: 'Close', primary: true }]
    });
  }

  async function openSettings(id, done) {
    const r = await PZC.api('galleries.php', { method: 'GET' });
    const g = r.galleries.find((x) => x.id === id);
    if (!g) return PZC.toast('Gallery not found.', 'err');
    root = null; after = done || null;
    settingsDialog(g);
  }
  PZC.galleries = { render: act(render), addTo: act(addTo), openSettings: act(openSettings) };
})();
