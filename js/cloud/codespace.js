/*
 * PhotoZone Codespace: an editor for the htdocs workspace (file tree, tabs, autocomplete, format, search in all files,
 * live preview with screen sizes and a console, autosave, publish). Uses the editor bundle in vendor/codemirror.js (CodeMirror, MIT).
 * Preview runs in /cloud/run.php, a sandboxed frame that cannot reach the account or the Cloud API.
 */
(function () {
  'use strict';
  const PZC = window.PZC; if (!PZC) return;
  const h = PZC.h, C = PZC.config;
  const SELF = document.currentScript ? document.currentScript.src : '';
  const BUNDLE = SELF.replace(/codespace\.js/, 'vendor/codemirror.js');
  const TOOLS = SELF.replace(/codespace\.js/, 'codespace-tools.js');
  const RUN = String(C.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'run.php';
  const TEXT = new Set(C.editableExt || []), MAX = C.textMax || 5 * 1048576;
  const IMG = /\.(png|jpe?g|gif|webp|avif|bmp|ico|svg)$/i;
  const store = { get(k, d) { try { const v = localStorage.getItem('pzc_cs_' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('pzc_cs_' + k, JSON.stringify(v)); } catch (_) { } }, del(k) { try { localStorage.removeItem('pzc_cs_' + k); } catch (_) { } } };
  const extOf = (p) => { const n = p.split('/').pop(); return n.includes('.') ? n.split('.').pop().toLowerCase() : ''; };
  const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
  const nameOf = (p) => p.split('/').pop();
  const editable = (f) => TEXT.has(extOf(f.path)) && f.size <= MAX;
  const toast = (m, k) => PZC.toast(m, k);
  const safe = (fn) => (...a) => Promise.resolve().then(() => fn(...a)).catch((e) => toast(e.message || 'Something went wrong.', 'err'));
  const darkNow = () => { const t = document.documentElement.getAttribute('data-pzc-theme') || document.documentElement.getAttribute('data-theme'); if (t === 'dark') return true; if (t === 'light') return false; const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(document.body).backgroundColor); if (m && !/rgba\(.*,\s*0\)/.test(getComputedStyle(document.body).backgroundColor)) return (+m[1] + +m[2] + +m[3]) < 300; return matchMedia('(prefers-color-scheme: dark)').matches; };

  let bundle = null;
  const script = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('The editor could not be loaded. Check your connection and try again.')); }; document.head.append(s); });
  function loadBundle() {
    if (window.PZCCodeEditor && window.PZCTools) return Promise.resolve();
    return bundle || (bundle = Promise.all([window.PZCCodeEditor || script(BUNDLE), window.PZCTools || script(TOOLS)]).catch((e) => { bundle = null; throw e; }));
  }
  /* ---------------------------------------------------------- settings and built-in extensions */
  const DEFAULTS = { theme: 'auto', font: 13, family: '', tab: 2, numbers: true };
  const settings = () => Object.assign({}, DEFAULTS, store.get('set', {}));
  const extOn = (id) => { const own = store.get('ext', {}); if (id in own) return !!own[id]; const row = window.PZCTools.LIST.find((x) => x[0] === id); return !!row && row[3]; };

  const S = { root: 0, files: new Map(), folders: new Map(), open: [], cur: null, docs: new Map(), openDirs: new Set(store.get('dirs', ['css', 'js'])), el: null, ed: null, side: 'files', previewOn: false, page: 'index.html', size: 'full', logs: 0 };

  /* ---------------------------------------------------------- tree and contents */
  /** In a shared Codespace every request carries the access it works under; the server checks it again each time. */
  const gq = (o) => (S.grant ? Object.assign({}, o, { grant: S.grant.id }) : o);
  async function loadTree() {
    const t = await PZC.api('codespace.php', { method: 'GET', query: gq({ mode: 'tree' }) });
    S.root = t.root || 0; S.files = new Map(t.files.map((f) => [f.path, f])); S.folders = new Map(t.folders.map((f) => [f.path, f]));
    return t.exists !== false;
  }
  const byId = (id) => [...S.files.values()].find((f) => f.id === id);
  async function fetchText(file) {
    const r = await PZC.api('download.php', { body: gq({ file_id: file.id, mode: 'text' }) });
    const res = await fetch(r.items[0].url); if (!res.ok) throw new Error('Could not open ' + nameOf(file.path) + '.');
    return res.text();
  }
  /** Current text of a file: the open editor if there is one, otherwise the saved copy (cached). */
  const cache = new Map();
  async function textOf(path) {
    const f = S.files.get(path); if (!f) return null;
    const d = S.docs.get(f.id); if (d) return d.text;
    if (!cache.has(f.id)) cache.set(f.id, await fetchText(f));
    return cache.get(f.id);
  }

  /* ---------------------------------------------------------- open, tabs, save */
  const dirty = (d) => d.text !== d.saved;
  const anyDirty = () => [...S.docs.values()].some(dirty);

  async function openFile(path, line) {
    const f = S.files.get(path); if (!f) return;
    closeDrawers();
    if (!editable(f)) { showMedia(f); return; }
    let d = S.docs.get(f.id);
    if (!d) {
      status('Opening ' + nameOf(path) + '…');
      const text = cache.has(f.id) ? cache.get(f.id) : await fetchText(f);
      d = S.docs.get(f.id);                                       // opened twice quickly
      if (!d) {
        d = { id: f.id, text, saved: text, state: null, timer: 0, saving: null };
        const draft = store.get('draft_' + f.id, null);
        if (draft !== null && draft !== text && await PZC.confirm('“' + nameOf(path) + '” has changes on this device that were never saved. Bring them back?', { title: 'Unsaved changes found', ok: 'Bring back' })) d.text = draft; else store.del('draft_' + f.id);
        d.state = newState(d, extOf(path));
        S.docs.set(f.id, d); cache.delete(f.id);
        if (!S.open.includes(f.id)) S.open.push(f.id);
      }
    }
    show(f.id);
    if (line) S.ed.goto(line.line, line.col, line.len);
  }
  function newState(d, ext) {
    return S.ed.state(d.text, ext, {
      onChange: (st) => { d.text = st.doc.toString(); d.state = st; changed(d); },
      onCursor: (st) => { d.state = st; const sel = st.selection.main, l = st.doc.lineAt(sel.head); S.el.pos.textContent = 'Ln ' + l.number + ', Col ' + (sel.head - l.from + 1) + (sel.empty ? '' : ' (' + Math.abs(sel.to - sel.from) + ' selected)'); },
      completions: pathComplete,
      keys: [{ key: 'Mod-s', run: () => { safe(saveCurrent)(); return true; }, preventDefault: true }, { key: 'Shift-Alt-f', run: () => { safe(formatCurrent)(); return true; } }, { key: 'Mod-p', run: () => { quickOpen(); return true; }, preventDefault: true }, { key: 'Mod-Shift-f', run: () => { setSide('search'); return true; }, preventDefault: true }, { key: 'Mod-Enter', run: () => { togglePreview(true); return true; } }]
    });
  }
  /* suggests your own files inside src="…", href="…" and url(…) */
  function relative(from, to) {
    const a = from ? from.split('/') : [], b = to.split('/');
    while (a.length && b.length > 1 && a[0] === b[0]) { a.shift(); b.shift(); }
    return '../'.repeat(a.length) + b.join('/');
  }
  function pathComplete(ctx) {
    const m = ctx.matchBefore(/(?:src|href|poster)\s*=\s*["'][^"']*|url\(\s*["']?[^"')]*|(?:from|import)\s+["'][^"']*/); if (!m) return null;
    const at = m.text.search(/[^"'(\s=]*$/), from = m.from + (at < 0 ? m.text.length : at);
    const cur = byId(S.cur), dir = cur ? dirOf(cur.path) : '';
    const options = [...S.files.keys()].slice(0, 500).map((p) => ({ label: relative(dir, p), type: 'text' }));
    return { from, options, validFor: /^[^"'()\s]*$/ };
  }
  function show(id) {
    const d = S.docs.get(id); if (!d) { S.cur = null; S.el.edit.hidden = true; S.el.welcome.hidden = false; S.el.media.hidden = true; paintTabs(); paintTree(); status(); return; }
    const prev = S.docs.get(S.cur); if (prev && S.cur !== id) prev.state = S.ed.view.state;        // keeps folds and cursor
    S.cur = id; S.el.welcome.hidden = true; S.el.media.hidden = true; S.el.edit.hidden = false;
    S.ed.show(d.state, extOf((byId(id) || { path: '' }).path)); paintTabs(); paintTree(); status(); if (S.side === 'tools') toolsSoon();
    if (!matchMedia('(pointer: coarse)').matches) S.ed.view.focus();
    const f = byId(id); if (f) { S.el.lang.textContent = (extOf(f.path) || 'text').toUpperCase(); if (/\.html?$/i.test(f.path)) { S.page = f.path; if (S.previewOn) runSoon(0); } }
  }
  function showMedia(f) {
    S.cur = null; S.el.welcome.hidden = true; S.el.edit.hidden = true; S.el.media.hidden = false;
    PZC.fill(S.el.media, h('b', { text: f.path }), h('small', { text: PZC.fmtBytes(f.size) }),
      IMG.test(f.path) ? h('img', { src: f.url, alt: nameOf(f.path) }) : h('p', { text: TEXT.has(extOf(f.path)) ? 'This file is too large to edit here.' : 'This kind of file cannot be edited here.' }),
      h('div', { class: 'cs-row' }, h('button', { type: 'button', class: 'cs-btn', text: 'Copy path', onclick: async () => { await PZC.copyText(f.path); toast('Copied ' + f.path, 'ok'); } })));
    paintTabs(); paintTree(); status();
  }
  function status(msg) {
    const d = S.docs.get(S.cur);
    S.el.state.textContent = msg || (d ? (d.saving ? 'Saving…' : dirty(d) ? 'Unsaved changes' : 'Saved') : 'Ready');
    S.el.save.disabled = !d || !dirty(d);
  }
  function changed(d) {
    paintTabs(); status();
    if (dirty(d)) store.set('draft_' + d.id, d.text.length < 500000 ? d.text : null); else store.del('draft_' + d.id);
    clearTimeout(d.timer);
    // Autosave waits for a pause, and saves one file at most every 15 seconds (10 with live sync).
    if (store.get('autosave', true) && dirty(d)) d.timer = setTimeout(() => safe(save)(d), (Y.sites.some((x) => x.status === 'live' && liveOn(x)) ? Math.max(2500, 10000 - (Date.now() - (d.at || 0))) : Math.max(4000, 15000 - (Date.now() - (d.at || 0)))));
    if (S.previewOn) runSoon(700);
    paintSync(); if (S.side === 'tools') toolsSoon();
  }
  async function save(d) {
    clearTimeout(d.timer);
    if (d.saving) { await d.saving.catch(() => { }); }
    if (!dirty(d)) return;
    const text = d.text, before = d.saved;
    if (new Blob([text]).size > MAX) throw new Error('This file is larger than ' + PZC.fmtBytes(MAX) + '.');
    d.saving = (async () => {
      const r = await PZC.api('save-text.php', { body: gq({ file_id: d.id, content: text }) });
      d.saved = text; d.at = Date.now(); const f = byId(d.id); if (f) f.size = r.size;
      remember(d.id, before);
      if (!dirty(d)) store.del('draft_' + d.id);
      S.changedSincePublish = true;
    })();
    status();
    try { await d.saving; } finally { d.saving = null; paintTabs(); status(); }
    scheduleSync(2500);
    if (dirty(d)) changed(d);
  }
  const saveCurrent = async () => {
    const d = S.docs.get(S.cur); if (!d) return;
    if (extOn('formatsave')) { const f = byId(d.id); try { const out = f && window.PZCCodeEditor.format(d.text, extOf(f.path)); if (out && out !== d.text) S.ed.replaceAll(out); } catch (_) { } }     // a file with a mistake is saved as it is
    await save(d); status();
  };
  async function saveAll() { for (const d of [...S.docs.values()]) if (dirty(d)) await save(d); }
  async function closeTab(id) {
    const d = S.docs.get(id); if (!d) return;
    if (dirty(d)) {
      const f = byId(id);
      if (store.get('autosave', true)) await save(d);
      else if (!(await PZC.confirm('Close “' + (f ? nameOf(f.path) : 'this file') + '” without saving your changes?', { title: 'Discard changes?', ok: 'Discard', danger: true }))) return;
    }
    clearTimeout(d.timer); store.del('draft_' + id); S.docs.delete(id);
    const i = S.open.indexOf(id); S.open.splice(i, 1);
    if (S.cur === id) show(S.open[Math.min(i, S.open.length - 1)]); else paintTabs();
  }
  function paintTabs() {
    PZC.fill(S.el.tabs, ...S.open.map((id) => {
      const f = byId(id), d = S.docs.get(id); if (!f || !d) return null;
      return h('div', { class: 'cs-tab' + (id === S.cur ? ' on' : ''), title: f.path },
        h('button', { type: 'button', class: 'cs-tab-name', text: nameOf(f.path), onclick: () => show(id) }),
        h('button', { type: 'button', class: 'cs-tab-x' + (dirty(d) ? ' dirty' : ''), 'aria-label': 'Close ' + nameOf(f.path), text: dirty(d) ? '●' : '×', onclick: safe(() => closeTab(id)) }));
    }).filter(Boolean));
  }
  async function formatCurrent() {
    const d = S.docs.get(S.cur), f = d && byId(d.id); if (!f) return;
    let out; try { out = window.PZCCodeEditor.format(d.text, extOf(f.path)); } catch (_) { throw new Error('This file has a mistake, so it cannot be formatted yet.'); }
    if (out === null) return toast('Formatting works for HTML, CSS, JavaScript and JSON.');
    if (out !== d.text) S.ed.replaceAll(out);
  }

  /* ---------------------------------------------------------- explorer */
  function paintTree() {
    const kids = new Map(); const add = (dir, item) => { if (!kids.has(dir)) kids.set(dir, []); kids.get(dir).push(item); };
    for (const p of S.folders.keys()) add(dirOf(p), { dir: true, path: p });
    for (const p of S.files.keys()) add(dirOf(p), { dir: false, path: p });
    const curFile = S.cur && byId(S.cur), out = [];
    const walk = (dir, depth) => {
      (kids.get(dir) || []).sort((a, b) => (b.dir - a.dir) || a.path.localeCompare(b.path)).forEach((it) => {
        const isOpen = S.openDirs.has(it.path);
        const more = h('button', { type: 'button', class: 'cs-more', 'aria-label': 'Actions for ' + nameOf(it.path), text: '⋯', onclick: (e) => { e.stopPropagation(); itemMenu(it); } });
        out.push(h('div', { class: 'cs-node' + (curFile && curFile.path === it.path ? ' on' : ''), style: 'padding-left:' + (8 + depth * 14) + 'px', oncontextmenu: (e) => { e.preventDefault(); itemMenu(it); } },
          h('button', { type: 'button', class: 'cs-node-main', onclick: () => { if (it.dir) { if (isOpen) S.openDirs.delete(it.path); else S.openDirs.add(it.path); store.set('dirs', [...S.openDirs]); paintTree(); } else safe(openFile)(it.path); } },
            h('i', { class: 'cs-ic', text: it.dir ? (isOpen ? '▾' : '▸') : '' }), it.dir ? null : h('i', { class: 'cs-badge e-' + extOf(it.path).replace(/[^a-z0-9]/g, ''), text: (extOf(it.path) || '·').slice(0, 4) }), h('span', { text: nameOf(it.path) })), more));
        if (it.dir && isOpen) walk(it.path, depth + 1);
      });
    };
    walk('', 0);
    PZC.fill(S.el.tree, ...(out.length ? out : [h('p', { class: 'cs-note', text: 'No files yet.' })]));
  }
  const folderId = (path) => (path ? S.folders.get(path).id : S.root);
  async function refreshTree() {
    await loadTree(); cache.clear();
    for (const id of [...S.open]) if (!byId(id)) { const d = S.docs.get(id); clearTimeout(d.timer); S.docs.delete(id); S.open.splice(S.open.indexOf(id), 1); if (S.cur === id) S.cur = null; }
    paintTree(); if (!S.docs.has(S.cur)) show(S.open[0]); else paintTabs();
    scheduleSync(1500);
  }
  const TEMPLATES = {          // a new page is complete on its own: it never points at files that may not exist
    html: (n) => '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>' + n.replace(/\.\w+$/, '').replace(/[<>&"]/g, '') + '</title>\n  <style>\n    body {\n      font-family: system-ui, sans-serif;\n      margin: 40px auto;\n      max-width: 640px;\n      padding: 0 16px;\n      line-height: 1.6;\n    }\n  </style>\n</head>\n<body>\n  <h1>Hello</h1>\n  <script>\n    console.log(\'The page is running\');\n  </script>\n</body>\n</html>\n',
    css: () => 'body {\n  font-family: system-ui, sans-serif;\n  margin: 40px auto;\n  max-width: 640px;\n  line-height: 1.6;\n}\n',
    js: () => "console.log('Hello');\n"
  };
  async function newFile(dir) {
    const name = await PZC.prompt('New file' + (dir ? ' in ' + dir : ''), '', { label: 'File name, for example about.html', ok: 'Create' }); if (!name) return;
    const clean = name.trim(), ext = extOf(clean);
    if (!TEXT.has(ext)) throw new Error('Use a text file name such as page.html, style.css or app.js.');
    if (S.files.has((dir ? dir + '/' : '') + clean)) throw new Error('A file with that name is already here.');
    const r = await PZC.api('save-text.php', { body: { name: clean, content: TEMPLATES[ext] ? TEMPLATES[ext](clean) : '\n', folder_id: folderId(dir) } });
    if (dir) S.openDirs.add(dir);
    await refreshTree(); const made = byId(r.id); if (made) await openFile(made.path);
  }
  async function newFolder(dir) {
    const name = await PZC.prompt('New folder' + (dir ? ' in ' + dir : ''), '', { label: 'Folder name', ok: 'Create' }); if (!name) return;
    await PZC.api('folders.php', { body: { action: 'create', name: name.trim(), parent_id: folderId(dir) } });
    if (dir) S.openDirs.add(dir); await refreshTree();
  }
  async function renameItem(it) {
    const name = await PZC.prompt('Rename', nameOf(it.path), { label: 'New name', ok: 'Rename' }); if (!name || name === nameOf(it.path)) return;
    if (it.dir) await PZC.api('folders.php', { body: { action: 'rename', folder_id: S.folders.get(it.path).id, name } });
    else { await saveAll(); await PZC.api('update-file.php', { body: { file_id: S.files.get(it.path).id, name } }); }
    await refreshTree();
  }
  async function deleteItem(it) {
    if (!(await PZC.confirm('Move “' + nameOf(it.path) + '”' + (it.dir ? ' and everything in it' : '') + ' to the trash? A published website stops showing it.', { title: 'Delete?', ok: 'Delete', danger: true }))) return;
    const ids = it.dir ? [...S.files.values()].filter((f) => f.path.startsWith(it.path + '/')).map((f) => f.id) : [S.files.get(it.path).id];
    for (const id of ids) if (S.docs.has(id)) clearTimeout(S.docs.get(id).timer);      // no autosave into a file being deleted
    try {
      if (it.dir) await PZC.api('folders.php', { body: { action: 'trash', folder_id: S.folders.get(it.path).id } });
      else await PZC.api('bulk.php', { body: { action: 'trash', file_ids: ids } });
      for (const id of ids) { const d = S.docs.get(id); if (d) { d.saved = d.text; store.del('draft_' + id); } }
    } finally { await refreshTree(); }                      // the list always shows what is really there
  }
  function itemMenu(it) {
    const acts = it.dir ? [['New file here', () => newFile(it.path)], ['New folder here', () => newFolder(it.path)]] : [['Open', () => openFile(it.path)], ['Copy path', async () => { await PZC.copyText(it.path); toast('Copied ' + it.path, 'ok'); }]];
    menu(nameOf(it.path), [...acts, ['Rename', () => renameItem(it)], ['Delete', () => deleteItem(it)]]);
  }
  /** A small list of actions; also the command palette and quick open. */
  function menu(title, items, withFilter) {
    const old = S.el.wrap.querySelector('.cs-pal'); if (old) old.remove();
    const list = h('div', { class: 'cs-pal-list', role: 'menu' });
    const filter = withFilter ? h('input', { class: 'cs-in', type: 'text', placeholder: title, 'aria-label': title, autocomplete: 'off' }) : null;
    const pal = h('div', { class: 'cs-pal', onclick: (e) => { if (e.target === pal) pal.remove(); } }, h('div', { class: 'cs-pal-box' }, filter || h('div', { class: 'cs-pal-title', text: title }), list));
    const paint = () => {
      const q = filter ? filter.value.trim().toLowerCase() : '';
      PZC.fill(list, ...items.filter(([label]) => !q || label.toLowerCase().includes(q)).slice(0, 60).map(([label, fn]) => h('button', { type: 'button', role: 'menuitem', text: label, onclick: () => { pal.remove(); safe(fn)(); } })));
    };
    pal.addEventListener('keydown', (e) => {
      const b = [...list.children], i = b.indexOf(document.activeElement);
      if (e.key === 'Escape') { pal.remove(); e.stopPropagation(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (b[i + 1] || b[0] || filter).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? b[i - 1] : filter || b[b.length - 1]).focus(); }
      else if (e.key === 'Enter' && document.activeElement === filter && b[0]) b[0].click();
    });
    if (filter) filter.addEventListener('input', paint);
    S.el.wrap.append(pal); paint(); (filter || list.firstChild || pal).focus();
  }
  const quickOpen = () => menu('Open a file', [...S.files.keys()].sort().map((p) => [p, () => openFile(p)]), true);
  const palette = () => menu('Type a command', [
    ['Save', saveCurrent], ['Save all', saveAll], ['Format document', formatCurrent], ['Find and replace in this file', () => S.cur && S.ed.find()], ['Search in all files', () => setSide('search')], ['Open a file', quickOpen],
    ['New file', () => newFile('')], ['New folder', () => newFolder('')], ['Toggle comment', () => S.cur && S.ed.comment()], ['Show or hide preview', () => togglePreview()],
    [(store.get('wrap', false) ? 'Turn word wrap off' : 'Turn word wrap on'), () => { store.set('wrap', !store.get('wrap', false)); S.ed.setWrap(store.get('wrap', false)); }],
    [(store.get('autosave', true) ? 'Turn autosave off' : 'Turn autosave on'), () => { store.set('autosave', !store.get('autosave', true)); paintAuto(); }],
    ['Sync the website now', () => runSync(true)], ['Tools', () => setSide('tools')], ['Settings and extensions', () => setSide('settings')], ['Pick a colour', pickColour], ['Insert a snippet', snippetMenu], ['File history', showHistory],
    ['Reload file list', refreshTree], ['Download .zip', downloadZip], ['Publish website', publish], ['Close the editor', leave]], true);

  /* ---------------------------------------------------------- live sync with the website */
  const Y = { sites: [], allowed: true, loaded: false, busy: false, error: '', held: '', timer: 0, last: 0, okSecrets: new Set() };
  const folderPaths = () => new Map([[S.root, ''], ...[...S.folders.values()].map((f) => [f.id, f.path])]);
  const liveOn = () => false;                                  // syncing only happens when the person clicks Sync
  async function loadSync() {
    const paths = folderPaths();
    const r = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'sync', folders: [...paths.keys()].filter(Boolean).slice(0, 300).join(',') } });
    Y.allowed = r.allowed; Y.loaded = true;
    Y.sites = r.sites.filter((s) => paths.has(s.folder_id)).map((s) => { const base = paths.get(s.folder_id); return Object.assign({}, s, { base, changed: s.changed.map((p) => (base ? base + '/' : '') + p) }); });
  }
  /** Files that are changed here but not yet on a website. */
  function pendingFiles() {
    const out = new Set(); Y.sites.forEach((s) => s.changed.forEach((p) => out.add(p)));
    for (const [id, d] of S.docs) { const f = byId(id); if (f && dirty(d) && (!Y.sites.length || Y.sites.some((s) => !s.base || f.path.startsWith(s.base + '/')))) out.add(f.path); }
    return [...out];
  }
  function paintSync() {
    if (!S.el || !S.el.sync) return;
    const n = pendingFiles().length, b = S.el.sync, live = Y.sites.filter((s) => s.status === 'live');
    const text = Y.busy ? 'Syncing…' : Y.error ? 'Sync failed' : Y.held ? 'Sync paused' : !Y.loaded ? 'Checking…' : !Y.sites.length ? 'No website yet' : n ? (live.some(liveOn) ? 'Waiting to sync' : 'Not synced') : live.length ? 'Synced' : 'Not online yet';
    b.classList.toggle('busy', Y.busy); b.classList.toggle('bad', !!(Y.error || Y.held));
    S.el.syncText.textContent = text; S.el.syncCount.textContent = String(n); S.el.syncCount.hidden = !n;
    b.title = Y.error || Y.held || (n ? n + (n === 1 ? ' file' : ' files') + ' not on the website yet' : text);
    b.setAttribute('aria-label', 'Website sync: ' + b.title);
  }
  function scheduleSync(ms) { clearTimeout(Y.timer); Y.timer = setTimeout(() => runSync(false).catch(() => { }), ms); }
  /** The first possible secret in the files that are about to go online. */
  async function secretIn(paths) {
    if (!extOn('secrets')) return null;
    for (const p of paths) {
      const f = S.files.get(p); if (!f || !editable(f) || f.size > 600000) continue;
      cache.delete(f.id);
      const hit = window.PZCTools.secrets(await textOf(p))[0];
      if (hit && !Y.okSecrets.has(p + '|' + hit.what)) return Object.assign({ path: p, key: p + '|' + hit.what }, hit);
    }
    return null;
  }
  /** Sends saved changes to the website. By hand it syncs every site; by itself only sites with live sync on. */
  async function runSync(byHand) {
    clearTimeout(Y.timer);
    if (Y.busy) { scheduleSync(3000); return; }
    if (byHand) await saveAll();
    try {
      await loadSync(); Y.held = '';
      const due = Y.sites.filter((s) => s.changed.length && s.status === 'live' && (byHand || liveOn(s)));
      if (!due.length || !Y.allowed) { Y.error = ''; return; }
      if (!byHand && Date.now() - Y.last < 15000) { scheduleSync(15000 - (Date.now() - Y.last)); return; }      // at most one update every 15 seconds
      for (const s of due) {
        const hit = await secretIn(s.changed);
        if (hit) {
          const msg = hit.path + ', line ' + hit.line + ', looks like it has ' + hit.what + '. Anyone can read files on a website.';
          if (!byHand) { Y.held = msg; toast('Sync paused. ' + msg, 'err'); return; }
          if (!(await PZC.confirm(msg + ' Publish it anyway?', { title: 'Possible secret', ok: 'Publish anyway', danger: true }))) { Y.held = msg; return; }
          Y.okSecrets.add(hit.key);
        }
        Y.busy = true; paintSync(); Y.last = Date.now();
        await PZC.api('hosting.php', { body: { action: 'site_publish', id: s.id, live_sync: 1 } });
      }
      await loadSync(); Y.error = '';
      if (byHand) toast('Synced. The website is live with the new files.', 'ok');
    } catch (e) {
      Y.error = e.message || 'Could not reach the website.'; if (byHand) throw e;
    } finally { Y.busy = false; paintSync(); }
  }
  /* ---------- live device sync: only when switched on here. Two devices on the same account see each other's saved files within seconds. ---------- */
  const D = { on: false, timer: 0, sig: null, warned: new Set(), busy: false };
  const devOn = () => !!S.grant || store.get('devsync', false);
  async function devPulse() {
    if (D.busy || document.hidden || !devOn() || !S.el) return;
    D.busy = true;
    try {
      const r = await PZC.api('codespace.php', { method: 'GET', query: gq({ mode: 'pulse' }) }), now = r.sig || {}, was = D.sig; D.sig = now;
      if (!was) return;
      const added = Object.keys(now).some((k) => !(k in was)), gone = Object.keys(was).some((k) => !(k in now)), changedIds = Object.keys(now).filter((k) => k in was && was[k] !== now[k]).map(Number);
      if (added || gone) { await loadTree(); paintTree(); paintSync(); toast('Files were added or removed on another device.', 'ok'); }
      for (const id of changedIds) {
        const f = byId(id); if (!f) continue; cache.delete(id);
        const d = S.docs.get(id); if (!d) continue;
        const text = await fetchText(f); if (text === d.text) { d.saved = text; continue; }
        if (dirty(d)) { if (!D.warned.has(id + ':' + now[id])) { D.warned.add(id + ':' + now[id]); toast(nameOf(f.path) + ' was changed on another device, and you have unsaved changes here. Save to keep yours, or reload the file.', 'err'); } continue; }
        d.text = d.saved = text; d.state = newState(d, extOf(f.path)); if (S.cur === id) S.ed.show(d.state, extOf(f.path));
        paintTabs(); toast(nameOf(f.path) + ' was updated from another device.', 'ok');
      }
    } catch (e) { /* the next check tries again */ } finally { D.busy = false; }
  }
  function devStart() { clearInterval(D.timer); D.sig = null; if (devOn()) { devPulse(); D.timer = setInterval(devPulse, 6000); } }
  const devItem = () => [devOn() ? 'Live device sync is on (turn off)' : 'Turn on live device sync', () => { store.set('devsync', !devOn()); devStart(); toast(devOn() ? 'Live device sync is on for this device. Turn it on on the other device too.' : 'Live device sync is off.', 'ok'); }];
  devStart();
  function syncMenu() {
    if (!Y.sites.length) return menu('Website sync', [['Publish a website from these files', publish], ['Check again', () => runSync(false)], devItem()]);
    const items = [['Sync now', () => runSync(true)], devItem()];
    Y.sites.forEach((s) => {
      if (s.status === 'live') {
        items.push(['Open ' + s.slug, () => window.open(s.url, '_blank', 'noopener')]);
      }
    });
    const waiting = pendingFiles();
    menu(Y.error || Y.held || (waiting.length ? 'Not on the website yet: ' + waiting.slice(0, 6).join(', ') + (waiting.length > 6 ? '…' : '') : 'Everything is on the website'), items);
  }

  /* ---------------------------------------------------------- file history (kept on this device) */
  function remember(id, text) {
    if (!extOn('history') || !text || text.length > 100000) return;
    const list = store.get('hist_' + id, []);
    if (list.length && (Date.now() - list[0].t < 60000 || list[0].text === text)) return;
    list.unshift({ t: Date.now(), text }); store.set('hist_' + id, list.slice(0, 8));
  }
  /** Text tools work on the selected text, or on the whole file when nothing is selected. Undo (Ctrl+Z) brings the text back. */
  function textTools() {
    if (!S.cur) return toast('Open a file first.');
    const T = window.PZCTools, sel = S.ed.view.state.selection.main, any = sel.from !== sel.to, from = any ? sel.from : 0, to = any ? sel.to : S.ed.view.state.doc.length, text = S.ed.view.state.sliceDoc(from, to);
    const apply = (fn) => () => { let out; try { out = fn(text); } catch (e) { return toast('This text cannot be changed that way (' + (e.message || 'wrong format') + ').', 'err'); } if (out !== text) S.ed.replaceRange(from, to, out); };
    menu(any ? 'Text tools (selected text)' : 'Text tools (whole file)', [
      ...T.TEXT.map(([name, fn]) => [name, apply(fn)]),
      ['Count words and characters', () => toast(T.counts(text), 'ok')],
      ['Show the SHA-256 fingerprint', async () => toast(await T.sha256(text), 'ok')],
      ['Insert sample text (Lorem ipsum)', () => S.ed.insert(T.LOREM)], ['Insert a unique ID', () => S.ed.insert(T.uuid())],
      ['Insert today’s date', () => S.ed.insert(new Date().toISOString().slice(0, 10))]
    ], true);
  }
  function sizeReport() {
    const rows = [...S.files.values()].filter((f) => f.size).sort((a, b) => b.size - a.size).slice(0, 25), total = [...S.files.values()].reduce((a, f) => a + (f.size || 0), 0);
    menu('Project size: ' + PZC.fmtBytes(total) + ' in ' + S.files.size + ' files', rows.map((f) => [PZC.fmtBytes(f.size) + (/\.(jpe?g|png|webp|gif|avif)$/i.test(f.path) && f.size > 500000 ? ' (large picture, make it smaller)' : '') + ' · ' + f.path, () => openFile(f.path)]), true);
  }
  function showHistory() {
    const id = S.cur; if (!id) return toast('Open a file first.');
    const list = store.get('hist_' + id, []); if (!list.length) return toast('No earlier saves of this file on this device yet.');
    menu('Bring back an earlier save (you can undo it)', list.map((v) => [new Date(v.t).toLocaleString() + ' · ' + PZC.fmtBytes(new Blob([v.text]).size), () => { if (S.cur === id) S.ed.replaceAll(v.text); }]));
  }

  /* ---------------------------------------------------------- tools panel */
  let toolsTimer = 0;
  const toolsSoon = () => { clearTimeout(toolsTimer); toolsTimer = setTimeout(safe(paintTools), 600); };
  function pickColour() {
    if (!S.cur) return toast('Open a file first.');
    const at = S.ed.colorAt(), input = h('input', { type: 'color', class: 'cs-hidden-color' });
    if (at && at.text.length === 7) input.value = at.text.toLowerCase();
    input.addEventListener('change', () => { if (at) S.ed.replaceRange(at.from, at.to, input.value); else S.ed.insert(input.value); input.remove(); });
    S.el.wrap.append(input); input.click();
  }
  function snippetMenu() {
    if (!S.cur) return toast('Open a file first.');
    const own = store.get('snips', []);
    menu('Insert a snippet', [...own.map((x) => ['Mine: ' + x.name, () => S.ed.insert(x.text)]), ...window.PZCTools.snippets.map(([name, text]) => [name, () => S.ed.insert(text)])], true);
  }
  async function saveSnippet() {
    if (!S.cur) return toast('Open a file first.');
    const sel = S.ed.view.state.selection.main, text = S.ed.view.state.sliceDoc(sel.from, sel.to);
    if (!text || text.length > 5000) return toast('Select some code first (up to 5000 characters).');
    const name = await PZC.prompt('Save as my snippet', '', { label: 'Name', ok: 'Save' }); if (!name) return;
    const own = store.get('snips', []).filter((x) => x.name !== name.trim()); own.unshift({ name: name.trim().slice(0, 60), text }); store.set('snips', own.slice(0, 30)); paintTools();
  }
  async function paintTools() {
    const box = S.el && S.el.toolsBody; if (!box || S.el.tools.hidden) return;
    const run = (S.toolsRun = (S.toolsRun || 0) + 1), out = [], T = window.PZCTools;
    const action = (text, fn) => h('button', { type: 'button', class: 'cs-btn cs-row-btn', text, onclick: safe(fn) });
    const head = (text) => h('div', { class: 'cs-sub', text });
    const hit = (path, line, msg) => h('button', { type: 'button', class: 'cs-hit', onclick: safe(() => openFile(path, { line, col: 0, len: 0 })) }, h('i', { text: String(line) }), h('span', { text: msg }));
    if (extOn('colour')) out.push(action('Pick a colour', pickColour));
    if (extOn('snippets')) { out.push(action('Insert a snippet', snippetMenu), action('Save selection as my snippet', saveSnippet)); if (store.get('snips', []).length) out.push(action('Delete one of my snippets', () => menu('Delete which snippet?', store.get('snips', []).map((x) => [x.name, () => { store.set('snips', store.get('snips', []).filter((y) => y.name !== x.name)); paintTools(); }])))); }
    if (extOn('history')) out.push(action('File history', showHistory));
    if (extOn('texttools')) out.push(action('Text tools', textTools));
    if (extOn('sizes')) out.push(action('Size report', sizeReport));
    const f = S.cur && byId(S.cur), d = f && S.docs.get(f.id);
    if (extOn('check') || extOn('secrets')) {
      out.push(head(f ? 'Problems in ' + nameOf(f.path) : 'Problems'));
      if (!d) out.push(h('p', { class: 'cs-note', text: 'Open a file to check it.' }));
      else {
        const found = [...(extOn('secrets') ? T.secrets(d.text).map((x) => ({ line: x.line, msg: 'This looks like ' + x.what + '. Do not put it on a website.' })) : []),
        ...(extOn('check') ? T.check(f.path, d.text, (u) => !!resolve(f.path, u)) : [])];
        out.push(...(found.length ? found.map((x) => hit(f.path, x.line, x.msg)) : [h('p', { class: 'cs-note', text: 'No problems found.' })]));
      }
    }
    if (extOn('todo')) {
      const rows = [];
      for (const file of [...S.files.values()].filter(editable).slice(0, 80)) { if (file.size > 200000) continue; let text; try { text = await textOf(file.path); } catch (_) { continue; } if (run !== S.toolsRun) return; rows.push(...T.todos(file.path, text)); }
      out.push(head('TODO'), ...(rows.length ? rows.slice(0, 80).map((x) => hit(x.path, x.line, x.path + ': ' + x.msg)) : [h('p', { class: 'cs-note', text: 'No TODO or FIXME notes.' })]));
    }
    if (run === S.toolsRun) PZC.fill(box, ...out);
  }

  /* ---------------------------------------------------------- settings panel */
  function applySettings() {
    const s = settings(), w = S.el.wrap;
    w.style.setProperty('--cs-font', Math.min(24, Math.max(11, +s.font || 13)) + 'px');
    w.style.setProperty('--cs-mono', s.family ? s.family + ', monospace' : 'ui-monospace, "Cascadia Code", Consolas, Menlo, monospace');
    S.ed.setPrefs({ theme: ['midnight', 'contrast', 'sepia'].includes(s.theme) ? s.theme : '', tab: +s.tab === 4 ? 4 : 2, numbers: !!s.numbers, emmet: extOn('emmet') });
    applyTheme();
  }
  function paintSettings() {
    const s = settings(), set = (k, v) => { store.set('set', Object.assign(settings(), { [k]: v })); applySettings(); };
    const pick = (label, key, options) => h('label', { class: 'cs-field' }, h('span', { text: label }), h('select', { class: 'cs-in', onchange: (e) => set(key, e.target.value) }, ...options.map(([v, text]) => h('option', { value: v, text, selected: String(s[key]) === String(v) }))));
    const tick = (label, on, fn, note) => h('label', { class: 'cs-tick' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => fn(e.target.checked) }), h('span', null, label, note ? h('small', { text: note }) : null));
    PZC.fill(S.el.settingsBody,
      h('div', { class: 'cs-sub', text: 'Editor' }),
      pick('Theme', 'theme', [['auto', 'Same as the site'], ['light', 'Light'], ['dark', 'Dark'], ['midnight', 'Midnight blue'], ['contrast', 'High contrast'], ['sepia', 'Sepia']]),
      pick('Text size', 'font', [11, 12, 13, 14, 15, 16, 18, 20, 24].map((n) => [n, n + ' px'])),
      pick('Font', 'family', [['', 'Standard'], ['Consolas', 'Consolas'], ['"Courier New"', 'Courier New'], ['Menlo', 'Menlo'], ['"Cascadia Code"', 'Cascadia Code']]),
      pick('Indent', 'tab', [[2, '2 spaces'], [4, '4 spaces']]),
      tick('Line numbers', !!s.numbers, (v) => set('numbers', v)),
      tick('Word wrap', store.get('wrap', false), (v) => { store.set('wrap', v); S.ed.setWrap(v); }),
      tick('Autosave', store.get('autosave', true), (v) => { store.set('autosave', v); paintAuto(); const d = S.docs.get(S.cur); if (d) changed(d); }),
      h('div', { class: 'cs-sub', text: 'Built-in extensions' }),
      ...window.PZCTools.LIST.map(([id, name, note]) => tick(name, extOn(id), (v) => { store.set('ext', Object.assign(store.get('ext', {}), { [id]: v })); applySettings(); }, note)),
      h('p', { class: 'cs-note', text: '* Extensions are part of PhotoZone. Nothing is downloaded from other people. Settings are kept on this device.' }));
  }

  /* ---------------------------------------------------------- search in all files */
  async function searchAll(q, caseSensitive, box) {
    const run = (S.searchRun = (S.searchRun || 0) + 1);
    if (q.length < 2) return PZC.fill(box, h('p', { class: 'cs-note', text: 'Type at least 2 characters.' }));
    PZC.fill(box, h('p', { class: 'cs-note', text: 'Searching…' }));
    const needle = caseSensitive ? q : q.toLowerCase(), out = []; let hits = 0, skipped = 0;
    const list = [...S.files.values()].filter(editable).sort((a, b) => a.path.localeCompare(b.path));
    for (const f of list.slice(0, 200)) {
      if (f.size > 600000) { skipped++; continue; }
      let text; try { text = await textOf(f.path); } catch (_) { skipped++; continue; }
      if (run !== S.searchRun) return;
      const rows = [];
      text.split('\n').forEach((line, i) => {
        const col = (caseSensitive ? line : line.toLowerCase()).indexOf(needle); if (col < 0 || hits >= 300) return;
        hits++; const from = Math.max(0, col - 20);
        rows.push(h('button', { type: 'button', class: 'cs-hit', onclick: safe(() => openFile(f.path, { line: i + 1, col, len: q.length })) }, h('i', { text: String(i + 1) }), h('span', null, line.slice(from, col), h('mark', { text: line.slice(col, col + q.length) }), line.slice(col + q.length, col + 80))));
      });
      if (rows.length) out.push(h('div', { class: 'cs-hit-file', text: f.path }), ...rows);
    }
    skipped += Math.max(0, list.length - 200);
    PZC.fill(box, h('p', { class: 'cs-note', text: hits ? hits + (hits >= 300 ? '+' : '') + ' matches' : 'No matches.' }), ...out, skipped ? h('p', { class: 'cs-note', text: '* ' + skipped + ' large or unreadable files were not searched.' }) : null);
  }

  /* ---------------------------------------------------------- preview and console */
  function resolve(from, url) {
    const p = String(url || '').split(/[?#]/)[0];
    if (!p || /^([a-z][a-z0-9+.-]*:)?\/\//i.test(p) || /^[a-z][a-z0-9+.-]*:/i.test(p)) return null;
    const parts = (p.startsWith('/') ? p.slice(1).replace(/^htdocs\//, '') : (dirOf(from) ? dirOf(from) + '/' : '') + p).split('/'), out = [];
    for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else { try { out.push(decodeURIComponent(s)); } catch (_) { out.push(s); } } }
    const joined = out.join('/');
    if (S.files.has(joined)) return joined;
    const index = (joined ? joined + '/' : '') + 'index.html';
    if (S.files.has(index)) return index;
    const low = joined.toLowerCase(); return [...S.files.keys()].find((k) => k.toLowerCase() === low) || null;
  }
  const isLocal = (u) => !!u && !u.startsWith('#') && !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
  /* a missing file becomes an empty data: address, so the preview never asks photozonegraphy.com for it */
  const cssUrls = (css, from) => css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => { const p = resolve(from, u); return p ? 'url("' + S.files.get(p).url + '")' : isLocal(u) ? 'url("data:,")' : m; });
  const BRIDGE = "(function(){function send(k,a){try{parent.postMessage({pzcLog:k,text:Array.prototype.map.call(a,function(x){if(x instanceof Error)return x.stack||x.message;if(typeof x==='object'){try{return JSON.stringify(x)}catch(e){}}return String(x)}).join(' ').slice(0,2000)},'*')}catch(e){}}"
    + "['log','info','warn','error','debug'].forEach(function(k){var o=console[k];console[k]=function(){send(k,arguments);if(o)o.apply(console,arguments)}});"
    + "addEventListener('error',function(e){if(e.message)send('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')]);else if(e.target&&(e.target.src||e.target.href))send('error',['Could not load '+(e.target.src||e.target.href).slice(0,120)])},true);"
    + "addEventListener('unhandledrejection',function(e){send('error',['Unhandled: '+(e.reason&&e.reason.message||e.reason)])});"
    + "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-pz-page]');if(a){e.preventDefault();parent.postMessage({pzcPage:a.getAttribute('data-pz-page')},'*')}},true)})();";
  async function buildPage(path) {
    const doc = new DOMParser().parseFromString(await textOf(path), 'text/html'), missing = [], rooted = [];
    const need = (n, attr) => { const raw = n.getAttribute(attr); if (raw && /^\/(?!\/)/.test(raw)) rooted.push(raw); if (!raw || raw.startsWith('#') || raw.startsWith('?') || /^([a-z][a-z0-9+.-]*:)?\/\//i.test(raw) || /^[a-z][a-z0-9+.-]*:/i.test(raw)) return null; const p = resolve(path, raw); if (!p) { missing.push(raw); n.removeAttribute(attr); } return p; };
    for (const n of [...doc.querySelectorAll('link[rel~="stylesheet"][href]')]) { const p = need(n, 'href'); if (p) { const s = doc.createElement('style'); s.textContent = cssUrls(await textOf(p), p); n.replaceWith(s); } }
    for (const n of [...doc.querySelectorAll('script[src]')]) { const p = need(n, 'src'); if (p) { const s = doc.createElement('script'); if (n.type) s.type = n.type; s.textContent = (await textOf(p)).replace(/<\/script/gi, '<\\/script'); if (n.hasAttribute('defer')) doc.body.append(s); else n.replaceWith(s); if (n.hasAttribute('defer')) n.remove(); } }
    for (const n of doc.querySelectorAll('style')) n.textContent = cssUrls(n.textContent, path);
    for (const n of doc.querySelectorAll('img[src],source[src],video[src],audio[src],track[src]')) { const p = need(n, 'src'); if (p) n.setAttribute('src', S.files.get(p).url); }
    for (const n of doc.querySelectorAll('video[poster]')) { const p = need(n, 'poster'); if (p) n.setAttribute('poster', S.files.get(p).url); }
    for (const n of doc.querySelectorAll('img[srcset],source[srcset]')) n.setAttribute('srcset', n.getAttribute('srcset').split(',').map((part) => { const [u, ...rest] = part.trim().split(/\s+/); const p = resolve(path, u); return (p ? S.files.get(p).url : isLocal(u) ? 'data:,' : u) + ' ' + rest.join(' '); }).join(', '));
    for (const n of doc.querySelectorAll('link[rel~="icon"][href]')) { const p = need(n, 'href'); if (p) n.setAttribute('href', S.files.get(p).url); }
    for (const n of doc.querySelectorAll('a[href]')) { const p = need(n, 'href'); if (!p) continue; if (/\.html?$/i.test(p)) n.setAttribute('data-pz-page', p); else { n.setAttribute('href', S.files.get(p).url); n.setAttribute('target', '_blank'); } }
    for (const n of doc.querySelectorAll('[style*="url("]')) n.setAttribute('style', cssUrls(n.getAttribute('style'), path));
    for (const n of doc.querySelectorAll('iframe[src],embed[src],input[type="image"][src]')) { const p = need(n, 'src'); if (p) n.setAttribute('src', S.files.get(p).url); }
    for (const n of doc.querySelectorAll('link[href]:not([rel~="stylesheet"]):not([rel~="icon"]):not([rel~="canonical"])')) { const p = need(n, 'href'); if (p) n.setAttribute('href', S.files.get(p).url); }
    const bridge = doc.createElement('script'); bridge.textContent = BRIDGE; doc.head.prepend(bridge);
    return { html: '<!doctype html>\n' + doc.documentElement.outerHTML, missing, rooted };
  }
  let runT = 0, runSeq = 0, pending = null;
  const runSoon = (ms) => { clearTimeout(runT); runT = setTimeout(safe(runPreview), ms); };
  async function runPreview() {
    if (!S.previewOn) return;
    if (!S.files.has(S.page)) S.page = S.files.has('index.html') ? 'index.html' : [...S.files.keys()].find((p) => /\.html?$/i.test(p)) || '';
    const sel = S.el.page, pages = [...S.files.keys()].filter((p) => /\.html?$/i.test(p)).sort();
    PZC.fill(sel, ...pages.map((p) => h('option', { value: p, text: '/' + p, selected: p === S.page })));
    clearLog();
    if (!S.page) { S.el.stage.replaceChildren(h('p', { class: 'cs-note', text: 'Add an index.html to see a preview.' })); S.frame = null; return; }
    const seq = ++runSeq, built = await buildPage(S.page); if (seq !== runSeq) return;
    built.missing.forEach((m) => log('warn', 'File not found: ' + m + ' (create it, or remove the line that uses it)'));
    if (built.rooted.length) log('warn', 'Paths starting with / (such as ' + built.rooted[0] + ') do not work on websites.photozonegraphy.com addresses. Remove the first slash.');
    pending = built.html;
    if (!S.frame || !S.frame.isConnected) { S.frame = h('iframe', { sandbox: 'allow-scripts allow-forms allow-modals allow-popups', title: 'Preview', src: RUN }); S.el.stage.replaceChildren(S.frame); sizeFrame(); }
    else S.frame.src = RUN;
  }
  window.addEventListener('message', (e) => {
    if (!S.frame || e.source !== S.frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.pzcRunReady && pending !== null) { S.frame.contentWindow.postMessage({ html: pending }, '*'); pending = null; }      // sent once, to our own empty frame
    else if (typeof e.data.pzcLog === 'string') log(['warn', 'error'].includes(e.data.pzcLog) ? e.data.pzcLog : 'log', String(e.data.text).slice(0, 2000));
    else if (typeof e.data.pzcPage === 'string' && S.files.has(e.data.pzcPage)) { S.page = e.data.pzcPage; safe(runPreview)(); }
  });
  function log(kind, text) {
    if (S.logs++ > 200) return;
    S.el.log.append(h('div', { class: 'cs-log ' + kind, text })); S.el.log.scrollTop = S.el.log.scrollHeight;
    if (kind === 'error') { S.errors = (S.errors || 0) + 1; S.el.errors.textContent = S.errors + (S.errors === 1 ? ' error' : ' errors'); }
  }
  function clearLog() { S.logs = 0; S.errors = 0; S.el.log.replaceChildren(); S.el.errors.textContent = ''; }
  const SIZES = { full: 0, phone: 390, tablet: 768, laptop: 1280 };
  function sizeFrame() {
    const fr = S.frame, stage = S.el.stage; if (!fr) return;
    const w = SIZES[S.size], room = stage.clientWidth, tall = stage.clientHeight;
    if (!w) { fr.style.cssText = 'width:100%;height:100%'; return; }
    const scale = Math.min(1, room / w);              // a laptop screen is shown smaller, never cut off
    fr.style.cssText = 'width:' + w + 'px;height:' + Math.floor(tall / scale) + 'px;transform:scale(' + scale + ');margin-left:' + Math.max(0, (room - w * scale) / 2) + 'px';
  }
  function togglePreview(force) {
    S.previewOn = force === true ? true : !S.previewOn;
    S.el.wrap.classList.toggle('preview', S.previewOn); S.el.wrap.classList.remove('side-open');
    if (S.previewOn) safe(runPreview)(); else { S.frame = null; S.el.stage.replaceChildren(); }
    paintAct();
  }

  /* ---------------------------------------------------------- publish, download */
  async function publish() {
    await saveAll();
    const state = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'sites' } });
    const paths = new Map([[S.root, ''], ...[...S.folders.values()].map((f) => [f.id, f.path])]);
    const sites = state.sites.filter((s) => paths.has(s.folder_id));
    const label = (id) => 'htdocs' + (paths.get(id) ? '/' + paths.get(id) : '');
    const first = async (id, name) => {
      if (window.PZCHostEnsure && !(await window.PZCHostEnsure())) return;
      if (await window.PZCSites.guard()) await window.PZCSites.publish(id, name, () => { location.hash = '#/hosting/websites'; });
    };
    const again = async (s) => {
      if (s.status === 'rejected') return window.PZCSites.publish(s.folder_id, s.slug, () => { });
      const hit = await secretIn([...S.files.keys()].filter((p) => !paths.get(s.folder_id) || p.startsWith(paths.get(s.folder_id) + '/')).slice(0, 200));
      if (hit && !(await PZC.confirm(hit.path + ', line ' + hit.line + ', looks like it has ' + hit.what + '. Anyone can read files on a website. Publish it anyway?', { title: 'Possible secret', ok: 'Publish anyway', danger: true }))) return;
      await PZC.api('hosting.php', { body: { action: 'site_publish', id: s.id } });
      scheduleSync(500);
      toast((s.status === 'pending' ? 'Updated. It goes online after approval.' : 'Published. It shows in about a minute.'), 'ok');
    };
    const folders = [[S.root, ''], ...[...S.folders.values()].map((f) => [f.id, f.path])].filter(([id, p]) => [...S.files.values()].some((f) => f.folder_id === id && /^index\.html?$/i.test(nameOf(f.path))) && !sites.some((s) => s.folder_id === id));
    const items = [...sites.map((s) => ['Update ' + s.slug + ' (' + label(s.folder_id) + ')', () => again(s)]), ...folders.map(([id, p]) => ['New website from ' + label(id), () => first(id, p ? nameOf(p) : '')])];
    if (!items.length) return toast('Add an index.html first, then publish.');
    menu('Publish', items);
  }
  async function downloadZip() {
    await saveAll(); await loadTree();
    if (!S.files.size) return toast('Nothing to download yet.');
    toast('Preparing the ZIP…');
    const parts = [], zip = new window.PZCDownload.ZipWriter(async (u8) => { parts.push(u8.slice()); });
    for (const f of S.files.values()) { const r = await fetch(f.url); if (!r.ok) throw new Error('Could not read ' + f.path); const buf = new Uint8Array(await r.arrayBuffer()); await zip.addFile(f.path, (async function* () { yield buf; })(), new Date(), buf.length); }
    await zip.finish(); const a = h('a', { href: URL.createObjectURL(new Blob(parts, { type: 'application/zip' })), download: 'htdocs.zip' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  /* ---------------------------------------------------------- shell */
  function setSide(which) {
    S.side = which; const w = S.el.wrap; w.classList.add('side-open'); w.classList.remove('side-off');
    S.el.files.hidden = which !== 'files'; S.el.search.hidden = which !== 'search'; S.el.tools.hidden = which !== 'tools'; S.el.settings.hidden = which !== 'settings';
    if (which === 'search') S.el.query.focus();
    if (which === 'tools') safe(paintTools)();
    if (which === 'settings') paintSettings();
    paintAct();
  }
  const narrowNow = () => matchMedia('(max-width: 800px)').matches;
  /* the bar highlights what is on the screen now */
  function paintAct() {
    const w = S.el.wrap, shown = narrowNow() ? w.classList.contains('side-open') : !w.classList.contains('side-off');
    w.querySelectorAll('[data-side]').forEach((b) => b.classList.toggle('on', b.dataset.side === 'preview' ? S.previewOn : shown && b.dataset.side === S.side && !(narrowNow() && S.previewOn)));
  }
  function sideButton(which) {
    const w = S.el.wrap, narrow = narrowNow();
    const shown = narrow ? w.classList.contains('side-open') : !w.classList.contains('side-off');
    if (narrow && S.previewOn) { togglePreview(); setSide(which); return; }
    if (shown && S.side === which) { w.classList.remove('side-open'); if (!narrow) w.classList.add('side-off'); paintAct(); } else setSide(which);
  }
  const closeDrawers = () => { if (narrowNow()) { S.el.wrap.classList.remove('side-open'); if (S.previewOn) togglePreview(); paintAct(); } };
  const paintAuto = () => { S.el.auto.textContent = 'Autosave: ' + (store.get('autosave', true) ? 'on' : 'off'); };
  const leave = () => { location.hash = '#/codespace'; };

  function build() {
    const btn = (text, fn, extra) => h('button', Object.assign({ type: 'button', class: 'cs-btn', text, onclick: safe(fn) }, extra || {}));
    const el = {};
    el.tree = h('div', { class: 'cs-tree' });
    el.files = h('div', { class: 'cs-panel' }, h('div', { class: 'cs-head' }, h('span', { text: 'htdocs' }), h('span', null, btn('+ File', () => newFile('')), btn('+ Folder', () => newFolder('')), btn('↻', refreshTree, { 'aria-label': 'Reload file list', title: 'Reload' }))), el.tree);
    const results = h('div', { class: 'cs-tree' }), caseBox = h('input', { type: 'checkbox' });
    el.query = h('input', { class: 'cs-in', type: 'search', placeholder: 'Search in all files', 'aria-label': 'Search in all files' });
    let st = 0; const go = () => { clearTimeout(st); st = setTimeout(safe(() => searchAll(el.query.value, caseBox.checked, results)), 300); };
    el.query.addEventListener('input', go); caseBox.addEventListener('change', go);
    el.search = h('div', { class: 'cs-panel', hidden: true }, h('div', { class: 'cs-head' }, h('span', { text: 'Search' })), el.query, h('label', { class: 'cs-check' }, caseBox, ' Match case'), results);
    el.toolsBody = h('div', { class: 'cs-tree' }); el.settingsBody = h('div', { class: 'cs-tree' });
    el.tools = h('div', { class: 'cs-panel', hidden: true }, h('div', { class: 'cs-head' }, h('span', { text: 'Tools' }), btn('↻', paintTools, { 'aria-label': 'Check again', title: 'Check again' })), el.toolsBody);
    el.settings = h('div', { class: 'cs-panel', hidden: true }, h('div', { class: 'cs-head' }, h('span', { text: 'Settings' })), el.settingsBody);
    const bar = h('nav', { class: 'cs-activity', 'aria-label': 'Editor panels' },
      btn('Files', () => sideButton('files'), { 'data-side': 'files', class: 'cs-act on' }), btn('Search', () => sideButton('search'), { 'data-side': 'search', class: 'cs-act' }), btn('Tools', () => sideButton('tools'), { 'data-side': 'tools', class: 'cs-act' }), btn('Settings', () => sideButton('settings'), { 'data-side': 'settings', class: 'cs-act' }),
      btn('Preview', () => togglePreview(), { 'data-side': 'preview', class: 'cs-act' }), btn('Menu', palette, { class: 'cs-act' }));
    el.tabs = h('div', { class: 'cs-tabs' });
    el.save = btn('Save', saveCurrent, { title: 'Save (Ctrl+S)' });
    el.syncText = h('span', { class: 'cs-sync-text' }); el.syncCount = h('b', { class: 'cs-sync-count', hidden: true });
    const icon = h('i', { class: 'cs-sync-ic', 'aria-hidden': 'true' });          // two arrows in a circle; turns while syncing
    icon.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5"/><path d="M5 2.5v4.2h4.2M19 21.5v-4.2h-4.2"/></svg>';
    el.sync = h('button', { type: 'button', class: 'cs-btn cs-sync', onclick: safe(syncMenu) }, icon, el.syncText, el.syncCount);
    const tools = h('div', { class: 'cs-tools' }, btn('‹ Back', leave, { title: 'Back to the Codespace page' }), h('b', { class: 'cs-title', text: 'Codespace' }), h('span', { class: 'cs-grow' }),
      el.sync, el.save, btn('Format', formatCurrent, { title: 'Format (Shift+Alt+F)', class: 'cs-btn cs-wide' }), btn('Find', () => S.cur && S.ed.find(), { title: 'Find and replace (Ctrl+F)', class: 'cs-btn cs-wide' }), btn('Run', () => togglePreview(), { title: 'Preview (Ctrl+Enter)' }), btn('Publish', publish, { class: 'cs-btn cs-primary' }));
    el.edit = h('div', { class: 'cs-edit', hidden: true });
    el.welcome = h('div', { class: 'cs-welcome' }, h('b', { text: 'Codespace' }), h('p', { text: 'Open a file from the list, or create one.' }),
      h('ul', null, h('li', { text: 'Ctrl+P opens a file by name' }), h('li', { text: 'Ctrl+Shift+F searches all files' }), h('li', { text: 'Shift+Alt+F formats' }), h('li', { text: 'Link files without a leading slash: css/style.css' })));
    el.media = h('div', { class: 'cs-media', hidden: true });
    /* extra keys for touch screens, where symbols are hard to reach */
    const keys = h('div', { class: 'cs-keys' }, ...[['Tab', '  ', 0], ['<', '<', 0], ['>', '>', 0], ['/', '/', 0], ['{ }', '{}', 1], ['( )', '()', 1], ['[ ]', '[]', 1], ['" "', '""', 1], ["' '", "''", 1], ['=', '=', 0], [';', ';', 0], [':', ':', 0], ['-', '-', 0], ['#', '#', 0], ['.', '.', 0]].map(([label, text, back]) => h('button', { type: 'button', text: label, onmousedown: (e) => e.preventDefault(), onclick: () => S.cur && S.ed.insert(text, back) })),
      h('button', { type: 'button', text: 'Undo', onclick: () => S.cur && S.ed.undo() }), h('button', { type: 'button', text: 'Redo', onclick: () => S.cur && S.ed.redo() }));
    el.state = h('span'); el.pos = h('span'); el.lang = h('span');
    el.auto = btn('', () => { store.set('autosave', !store.get('autosave', true)); paintAuto(); const d = S.docs.get(S.cur); if (d) changed(d); }, { class: 'cs-link' });
    const foot = h('footer', { class: 'cs-status' }, el.state, el.auto, h('span', { class: 'cs-grow' }), el.pos, el.lang);
    el.page = h('select', { class: 'cs-in', 'aria-label': 'Page to preview', onchange: () => { S.page = el.page.value; safe(runPreview)(); } });
    const sizes = h('div', { class: 'cs-sizes' }, ...[['full', 'Fit'], ['phone', 'Phone'], ['tablet', 'Tablet'], ['laptop', 'Laptop']].map(([k, label]) => h('button', { type: 'button', class: 'cs-btn' + (S.size === k ? ' on' : ''), text: label, onclick: (e) => { S.size = k; sizes.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); sizeFrame(); } })));
    el.stage = h('div', { class: 'cs-stage' }); el.log = h('div', { class: 'cs-console', role: 'log' }); el.errors = h('span', { class: 'cs-errors' });
    const preview = h('section', { class: 'cs-preview' }, h('div', { class: 'cs-head' }, el.page, sizes, btn('×', () => togglePreview(), { 'aria-label': 'Close preview' })), el.stage,
      h('div', { class: 'cs-head' }, h('span', null, 'Console ', el.errors), btn('Clear', clearLog)), el.log);
    el.wrap = h('div', { class: 'cs', role: 'application', 'aria-label': 'Codespace editor' }, tools,
      h('div', { class: 'cs-body' }, bar, h('aside', { class: 'cs-side' }, el.files, el.search, el.tools, el.settings), h('main', { class: 'cs-main' }, el.tabs, el.edit, el.welcome, el.media, keys), preview), foot);
    S.el = el; paintAuto();
    S.ed = window.PZCCodeEditor.create(el.edit); S.ed.setWrap(store.get('wrap', false)); applySettings();
    new ResizeObserver(sizeFrame).observe(el.stage);
  }

  function applyTheme() {
    if (!S.el || !S.ed) return;
    const t = settings().theme, d = ['dark', 'midnight', 'contrast'].includes(t) ? true : ['light', 'sepia'].includes(t) ? false : darkNow();
    S.el.wrap.classList.toggle('dark', d); S.ed.setDark(d);
  }
  const here = () => /^#\/codespace\/editor/.test(location.hash);
  let wanted = null;                 // file picked on the overview page
  function hide() {
    if (!S.el || !S.el.wrap.isConnected) return;
    if (store.get('autosave', true)) safe(saveAll)(); else if (anyDirty()) toast('You have unsaved changes in Codespace. Open it again to save them.');
    S.el.wrap.remove(); document.documentElement.classList.remove('cs-open'); if (S.previewOn) togglePreview();
  }
  window.addEventListener('hashchange', () => { if (!here()) hide(); });
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey || !S.el || !S.el.wrap.isConnected) return;
    const k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); safe(saveCurrent)(); } else if (k === 'p') { e.preventDefault(); if (e.shiftKey) palette(); else quickOpen(); } else if (k === 'f' && e.shiftKey) { e.preventDefault(); setSide('search'); }
  });
  window.addEventListener('beforeunload', (e) => { if (anyDirty()) { e.preventDefault(); e.returnValue = ''; } });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-pzc-theme', 'class', 'style'] });

  /* Files may have changed elsewhere while the editor was closed: reload the ones with nothing unsaved. */
  async function catchUp() {
    cache.clear();
    if (S.open.some((id) => !byId(id))) await refreshTree();
    for (const [id, d] of S.docs) {
      const f = byId(id); if (!f || dirty(d) || d.saving) continue;
      const text = await fetchText(f).catch(() => null);
      if (text === null || dirty(d) || text === d.saved) continue;
      d.text = d.saved = text; d.state = newState(d, extOf(f.path)); if (S.cur === id) S.ed.show(d.state, extOf(f.path));
    }
  }
  /** Opens the editor over the app. Open files and unsaved text stay while you visit other pages. */
  async function open() {
    await loadBundle();
    const g = window.PZC.csGrant || null;                        // set by the "API & access" page when someone opens a Cloud shared with them
    if ((g ? g.id : 0) !== (S.grant ? S.grant.id : 0)) {         // another project: start clean
      S.grant = g; S.docs.clear(); S.open = []; S.cur = null; cache.clear(); D.sig = null;
      if (S.el) { S.el.wrap.remove(); S.el = null; S.ed = null; }
      if (g) setTimeout(() => toast('You are working in ' + g.owner + '’s Codespace. Saved changes show on both sides within seconds.', 'ok'), 800);
    }
    devStart();
    if (!(await loadTree())) return false;
    if (!here()) return true;
    const first = !S.el; if (first) build();
    if (!S.el.wrap.isConnected) document.body.append(S.el.wrap);
    document.documentElement.classList.add('cs-open');
    applyTheme(); paintTree(); paintTabs(); status(); paintAct();
    if (first) { const start = S.files.get('index.html'); if (start && !narrowNow()) await openFile('index.html'); else if (narrowNow()) setSide('files'); }
    else await catchUp();
    if (wanted) { const p = wanted; wanted = null; if (S.files.has(p)) await openFile(p); }
    paintSync(); scheduleSync(800);
    return true;
  }

  window.PZCCodespace = { open, want: (path) => { wanted = path; }, download: downloadZip };
})();
