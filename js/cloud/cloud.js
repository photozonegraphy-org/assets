/**
 * PhotoZone Cloud — the app (timeline, folders, selection, lightbox, shares, trash, upload tray).
 * All pages are loaded lazily (40 at a time, keyset cursor, IntersectionObserver); nothing is ever loaded "all at once".
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h, C = PZC.config, U = window.PZCUploader, D = window.PZCDownload;
  const $ = (id) => document.getElementById(id);
  const el = {
    content: $('pzcContent'), head: $('pzcHead'), sel: $('pzcSelBar'), mem: $('pzcMemories'), grace: $('pzcGrace'), sentinel: $('pzcSentinel'),
    search: $('pzcSearch'), clear: $('pzcSearchClear'), side: $('pzcSide'), tray: $('pzcTray'), veil: $('pzcDropVeil'), overlays: $('pzcOverlays')
  };

  /* =========================================================== state */
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('pzc_prefs') || '{}') || {}; } catch (_) { }
  const prefs = Object.assign({ density: 'm', group: true, sort: 'added', dir: 'desc', types: { photos: 'media' } }, saved);
  const savePrefs = () => { try { localStorage.setItem('pzc_prefs', JSON.stringify(prefs)); } catch (_) { } };
  prefs.settings = Object.assign({ autoplay: true, endAction: 'loop', muted: false, volume: 1, rate: 1, showCamera: true, theme: 'auto', accent: 'blue', round: 'soft', fit: 'cover', gap: 'normal', motion: 'full', showNames: false, confirmTrash: true, codeColors: true, vision: false, visionAuto: false, visionPaused: false, visionStrict: 'balanced', visionTag: true, review: 'off', visionLevel: 'best', showHosting: false, startPage: 'photos' }, prefs.settings || {});
  // Background work is opt-in. Devices that saved the old "on" defaults are switched off once; people can turn it on again in Settings.
  if (!prefs.settings.optInV2) { prefs.settings.optInV2 = true; prefs.settings.visionAuto = false; prefs.settings.review = 'off'; }
  const settings = () => prefs.settings;
  const S = {
    view: 'photos', folderId: null, q: '', to: '', files: [], byId: new Map(), folders: [], crumbs: [], cursor: null, hasMore: false,
    loading: false, token: 0, grouped: false, total: null, sel: new Set(), anchor: -1, groups: new Map(), tiles: new Map(), searching: false, tree: null, quota: null, dirty: false, dayCounts: {}, dayIds: {}, only: null, onlyNext: null
  };
  const VIEW_TITLES = { photos: 'Photos', folders: 'Folders', favorites: 'Favorites', shares: 'Shared access', trash: 'Trash', galleries: 'Client galleries', settings: 'Settings', duplicates: 'Duplicate photos', people: 'People & pets', archive: 'Archive', codespace: 'Codespace', hosting: 'Hosting', activity: 'Activity', access: 'API & access' };
  const NOBROWSE = ['shares', 'galleries', 'settings', 'duplicates', 'people', 'codespace', 'hosting', 'activity', 'access'];
  const TYPE_CHIPS = [['', 'Everything'], ['media', 'Photos & videos'], ['image', 'Images'], ['raw', 'RAW'], ['video', 'Videos'], ['document', 'Documents'], ['code', 'Code'], ['archive', 'Archives'], ['audio', 'Audio']];
  const typeOf = () => (prefs.types[S.view] !== undefined ? prefs.types[S.view] : '');
  const act = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { if (e && /Cloud is locked/.test(e.message || '')) return location.reload(); if (!(e && e.aborted)) PZC.toast(e.message || 'Something went wrong.', 'err'); } };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const uploadFolder = () => (S.view === 'folders' ? S.folderId : null);
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  /* =========================================================== routing */
  function parseHash() {
    const m = /^#\/(photos|folders|favorites|shares|trash|galleries|settings|duplicates|people|archive|codespace|hosting|activity|access)(?:\/(\d+))?/.exec(location.hash || '');
    return { view: m ? m[1] : 'photos', folderId: m && m[2] ? +m[2] : null };
  }
  function route() {
    const r = parseHash();
    if (r.view === 'archive') { S.onlyNext = { archived: 1, title: 'Archive' }; r.view = 'photos'; history.replaceState(null, '', '#/photos'); }
    S.view = r.view; S.folderId = r.view === 'folders' ? r.folderId : null; S.to = ''; S.only = r.view === 'photos' ? S.onlyNext : null; S.onlyNext = null;
    document.querySelectorAll('#pzcSide [data-view], .pzc-tabbar [data-view]').forEach((a) => a.classList.toggle('active', a.dataset.view === S.view));
    const more = document.querySelector('.pzc-tabbar [data-more]'); if (more) more.classList.toggle('active', ['shares', 'trash', 'settings'].includes(S.view));
    reload();
  }
  window.addEventListener('hashchange', route);

  /* =========================================================== loading */
  function browseQuery() {
    const scope = S.view === 'photos' ? 'all' : S.view === 'favorites' ? 'favorites' : S.view === 'trash' ? 'trash' : 'folder';
    return { scope, folder_id: scope === 'folder' ? S.folderId : '', q: S.q, type: typeOf(), to: S.to, sort: prefs.sort, dir: prefs.dir, limit: C.browseLimit || 40, cursor: S.cursor || '', tz: new Date().getTimezoneOffset(), only: S.only && S.only.ids ? S.only.ids.slice(0, 500).join(',') : '', person: (S.only && S.only.person) || '', archived: S.only && S.only.archived ? 1 : '', pet: (S.only && S.only.pet) || '' };
  }

  function reload() {
    hideNewChip();
    S.token++; S.loading = false; S.fails = 0; clearTimeout(S.retry); S.files = []; S.byId = new Map(); S.folders = []; S.crumbs = []; S.cursor = null; S.hasMore = false;
    S.groups = new Map(); S.tiles = new Map(); S.pos = new Map(); S.dayCounts = {}; S.dayIds = {}; S.total = null; S.sel.clear(); S.anchor = -1; S.dirty = false;
    el.content.replaceChildren(); el.mem.replaceChildren(); updateSelUI();
    el.content.className = 'd-' + prefs.density + (settings().showNames ? ' names-on' : '');
    renderHead();
    if (NOBROWSE.includes(S.view)) { el.sentinel.hidden = true; return ({ shares: renderShares, galleries: () => PZC.galleries.render(el.content), settings: renderSettings, duplicates: renderDuplicates, people: renderPeople, codespace: renderCodespace, hosting: renderHosting, activity: renderActivity, access: () => window.PZCAccess.render(el.content) })[S.view](); }
    el.sentinel.hidden = false;
    el.content.append(skeleton());
    loadMore(true);
    if (S.view === 'photos' && !S.q && !S.to && typeOf() === 'media') loadMemories();
  }
  const skeleton = () => h('div', { class: 'pzc-skel', id: 'pzcSkel' }, Array.from({ length: 18 }, () => h('i')));

  async function loadMore(first) {
    if (S.loading || (!first && !S.hasMore)) return;
    S.loading = true;
    clearTimeout(S.retry);
    const tok = S.token, stop = new AbortController(), limit = setTimeout(() => stop.abort(), 30000);      // a request that never answers must not block the next ones
    let failed = false;
    try {
      const r = await PZC.api('browse.php', { method: 'GET', query: browseQuery(), signal: stop.signal });
      if (tok !== S.token) return;
      S.fails = 0; const again = $('pzcMoreFail'); if (again) again.remove();
      if (first) { const sk = $('pzcSkel'); if (sk) sk.remove(); S.folders = r.folders || []; S.crumbs = r.breadcrumbs || []; S.total = r.total; renderHead(); }
      S.grouped = !!r.grouped && prefs.group; S.groupField = r.group_field; S.searching = !!r.searching;
      S.cursor = r.next_cursor; S.hasMore = !!r.has_more;
      if (first) renderFolders();
      Object.assign(S.dayCounts, r.day_counts || {});
      appendFiles(r.files);
      if (first && !r.files.length && !S.folders.length) renderEmpty();
    } catch (e) {
      if (tok !== S.token) return;
      failed = true;
      const sk = $('pzcSkel'); if (sk) sk.remove();
      const message = e.name === 'AbortError' ? 'The server took too long to answer.' : e.message;
      if (first) el.content.append(h('div', { class: 'pzc-empty' }, h('h2', { text: 'Could not load' }), h('p', { text: message }), h('button', { class: 'pzc-btn', text: 'Try again', onclick: () => reload() })));
      else {
        S.fails = (S.fails || 0) + 1;
        if (S.fails <= 3) S.retry = setTimeout(() => { if (tok === S.token) loadMore(); }, [2000, 5000, 12000][S.fails - 1]);      // try again by itself
        else if (!$('pzcMoreFail')) el.content.append(h('p', { class: 'pzc-morefail', id: 'pzcMoreFail' }, 'More files could not be loaded: ' + message + ' ', h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Try again', onclick: () => { S.fails = 0; loadMore(); } })));
      }
    } finally { clearTimeout(limit); if (tok === S.token) S.loading = false; }
    if (!failed && tok === S.token && S.hasMore && sentinelVisible()) loadMore();
  }
  /* One distance for the watcher and the check: with two different ones the list could stop in the gap between them. */
  const AHEAD = 900;
  const sentinelVisible = () => !el.sentinel.hidden && el.sentinel.getBoundingClientRect().top < window.innerHeight + AHEAD;
  const moreIfNear = () => { if (S.hasMore && !S.loading && !S.fails && sentinelVisible()) loadMore(); };
  new IntersectionObserver((es) => { if (es[0].isIntersecting && !S.fails) loadMore(); }, { rootMargin: AHEAD + 'px' }).observe(el.sentinel);
  let scrollWait = 0;
  document.addEventListener('scroll', () => { if (!scrollWait) scrollWait = setTimeout(() => { scrollWait = 0; moreIfNear(); }, 200); }, { capture: true, passive: true });
  window.addEventListener('online', () => { S.fails = 0; moreIfNear(); });

  /* =========================================================== head, filters */
  function renderHead() {
    const left = h('div');
    if (S.only) left.append(h('div', { class: 'pzc-title' }, S.only.title, S.total != null ? h('small', { text: plural(S.total, 'item') }) : null, h('button', { type: 'button', class: 'pzc-chip', style: 'margin-left:12px', text: 'Show all photos', onclick: () => { S.only = null; reload(); } })));
    else if (S.q) left.append(h('div', { class: 'pzc-title' }, 'Results for “' + S.q + '”', S.total != null ? h('small', { text: plural(S.total, 'item') }) : null));
    else if (S.view === 'folders') {
      const crumbs = h('div', { class: 'pzc-crumbs pzc-title' }, S.crumbs.length || S.folderId ? h('a', { href: '#/folders', text: 'Folders' }) : h('span', { class: 'cur', text: 'Folders' }));
      S.crumbs.forEach((c, i) => { crumbs.append(h('i', { text: '›' }), i === S.crumbs.length - 1 ? h('span', { class: 'cur', text: c.name }) : h('a', { href: '#/folders/' + c.id, text: c.name })); });
      left.append(crumbs);
    } else left.append(h('div', { class: 'pzc-title' }, VIEW_TITLES[S.view], S.total != null && !NOBROWSE.includes(S.view) ? h('small', { text: plural(S.total, 'item') }) : null));

    const tools = h('div', { class: 'pzc-tools' });
    if (S.view === 'folders' && !S.q) tools.append(h('button', { class: 'pzc-btn pzc-btn-sm', onclick: act(createFolder) }, PZC.icon('plus', 16), 'New folder'),
      h('button', { class: 'pzc-btn pzc-btn-sm', onclick: act(() => openNotepad(null)) }, PZC.icon('edit', 16), 'New file'));
    if (S.view === 'trash') {
      tools.append(h('span', { class: 'pzc-hint', text: 'Items are deleted forever after ' + C.trashDays + ' days.' }),
        h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-danger', text: 'Empty trash', onclick: act(emptyTrash) }));
    }
    if (!NOBROWSE.includes(S.view)) {
      const sort = h('select', { class: 'pzc-select', 'aria-label': 'Sort' },
        [['taken:desc', 'Date taken · newest'], ['taken:asc', 'Date taken · oldest'], ['added:desc', 'Date added · newest'], ['added:asc', 'Date added · oldest'],
        ['name:asc', 'Name A–Z'], ['name:desc', 'Name Z–A'], ['size:desc', 'Largest first'], ['size:asc', 'Smallest first']].map(([v, t]) => h('option', { value: v, text: t })));
      sort.value = prefs.sort + ':' + prefs.dir;
      sort.addEventListener('change', () => { [prefs.sort, prefs.dir] = sort.value.split(':'); savePrefs(); reload(); });
      tools.append(sort);
      const dens = h('div', { class: 'pzc-density', role: 'group', 'aria-label': 'Thumbnail size' },
        [['s', 'S'], ['m', 'M'], ['l', 'L']].map(([k, t]) => h('button', { type: 'button', class: prefs.density === k ? 'on' : '', text: t, title: 'Thumbnail size ' + t, onclick: () => { prefs.density = k; savePrefs();['s', 'm', 'l'].forEach((x) => el.content.classList.remove('d-' + x)); el.content.classList.add('d-' + k); renderHead(); } })));
      tools.append(dens);
      if (S.view !== 'trash') {
        const date = h('input', { type: 'date', class: 'pzc-select', 'aria-label': 'Jump to date', title: 'Show items up to this date' });
        date.value = S.to; date.max = new Date().toISOString().slice(0, 10);
        date.addEventListener('change', () => { S.to = date.value; reload(); });
        tools.append(date);
      }
    }
    const row = h('div', { class: 'pzc-head' }, left, tools);
    const chips = h('div', { class: 'pzc-tools', style: 'width:100%' });
    if (!NOBROWSE.includes(S.view)) {
      TYPE_CHIPS.forEach(([v, t]) => chips.append(h('button', { type: 'button', class: 'pzc-chip' + (typeOf() === v ? ' on' : ''), text: t, onclick: () => { prefs.types[S.view] = v; savePrefs(); reload(); } })));
      if (S.view === 'photos') chips.append(h('button', { type: 'button', class: 'pzc-chip' + (prefs.group ? ' on' : ''), text: 'Group by day', onclick: () => { prefs.group = !prefs.group; savePrefs(); reload(); } }));
    }
    el.head.replaceChildren(row, chips);
  }

  /* =========================================================== empty states, folders */
  function renderEmpty() {
    const m = {
      photos: ['No photos yet', 'Upload photos, RAW files or videos and they appear here, grouped by day.'],
      folders: ['This folder is empty', 'Drop files here, or create a folder to organise your library.'],
      favorites: ['No favorites yet', 'Tap the star on any photo to keep it here.'],
      trash: ['Trash is empty', 'Deleted items stay here for ' + C.trashDays + ' days before they are removed for good.'],
    }[S.view] || ['Nothing here', ''];
    const box = h('div', { class: 'pzc-empty' }, h('h2', { text: S.q ? 'Nothing matches “' + S.q + '”' : m[0] }), h('p', { text: S.q ? 'Try fewer words, or something like videos last month, june 2025, over 20mb or a person’s name.' : m[1] }));
    if (!S.q && (S.view === 'photos' || S.view === 'folders')) box.append(h('button', { class: 'pzc-btn pzc-btn-primary', onclick: () => openUploadDialog() }, PZC.icon('upload', 18), 'Upload files'));
    el.content.append(box);
  }

  function renderFolders() {
    if (!S.folders.length) return;
    const grid = h('div', { class: 'pzc-folders', id: 'pzcFolders' });
    S.folders.forEach((f) => grid.append(h('div', { class: 'pzc-folder', tabindex: '0', role: 'link', 'data-folder': f.id, 'data-name': f.name, 'aria-label': 'Folder ' + f.name },
      PZC.icon('folder'), h('span', { text: f.name }), h('button', { type: 'button', class: 'pzc-icon-btn', 'data-more': '1', 'aria-label': 'Folder actions' }, PZC.icon('dots')))));
    el.content.prepend(grid);
  }

  const invalidateTree = () => { S.tree = null; };
  async function loadTree() {
    if (!S.tree) S.tree = (await PZC.api('folders.php', { method: 'GET', query: { mode: 'tree' } })).folders;
    return S.tree;
  }
  async function createFolder() {
    const name = await PZC.prompt('New folder', '', { label: 'Folder name', ok: 'Create', placeholder: 'e.g. Wedding 2025' });
    if (!name) return;
    await PZC.api('folders.php', { body: { action: 'create', name, parent_id: S.folderId } });
    invalidateTree(); PZC.toast('Folder created', 'ok'); reload();
  }
  const folderAct = act(async (id, name, action) => {
    if (action === 'rename') {
      const n = await PZC.prompt('Rename folder', name, { label: 'Folder name', ok: 'Rename' });
      if (!n || n === name) return;
      await PZC.api('folders.php', { body: { action: 'rename', folder_id: id, name: n } }); invalidateTree(); reload();
    } else if (action === 'move') {
      const dest = await pickFolder({ title: 'Move “' + name + '” to', exclude: id });
      if (dest === undefined) return;
      await PZC.api('folders.php', { body: { action: 'move', folder_id: id, new_parent_id: dest } }); invalidateTree(); PZC.toast('Folder moved', 'ok'); reload();
    } else if (action === 'trash') {
      if (!(await PZC.confirm('“' + name + '” and everything inside it will move to the trash.', { title: 'Move folder to trash?', ok: 'Move to trash', danger: true }))) return;
      await PZC.api('folders.php', { body: { action: 'trash', folder_id: id } }); invalidateTree(); PZC.toast('Folder moved to trash', null, 8000, { label: 'Undo', onClick: act(async () => { await PZC.api('folders.php', { body: { action: 'restore', folder_id: id } }); invalidateTree(); reload(); refreshQuota(); }) }); reload(); refreshQuota();
    } else if (action === 'restore') {
      await PZC.api('folders.php', { body: { action: 'restore', folder_id: id } }); invalidateTree(); PZC.toast('Folder restored', 'ok'); reload();
    } else if (action === 'delete') {
      if (!(await PZC.confirm('“' + name + '” and all files inside it will be deleted forever. This cannot be undone.', { title: 'Delete forever?', ok: 'Delete forever', danger: true }))) return;
      PZC.toast('Deleting…');
      for (let i = 0; i < 40; i++) { const r = await PZC.api('folders.php', { body: { action: 'delete_permanently', folder_id: id } }); if (r.done) break; }
      invalidateTree(); PZC.toast('Folder deleted', 'ok'); reload(); refreshQuota();
    }
  });
  function folderMenu(id, name, anchor) {
    const items = S.view === 'trash'
      ? [{ label: 'Restore', icon: 'restore', onClick: () => folderAct(id, name, 'restore') }, { label: 'Delete forever', icon: 'trash', danger: true, onClick: () => folderAct(id, name, 'delete') }]
      : [{ label: 'Open', icon: 'folder', onClick: () => { location.hash = '#/folders/' + id; } }, { label: 'Share folder…', icon: 'share', onClick: () => doShare([], { folderId: id, name }) }, { label: 'Export copies with a preset…', icon: 'sliders', onClick: act(() => PZCPhotoTools.exportCopies({ folderId: id, name }, toolCtx())) }, { label: 'Rename', icon: 'edit', onClick: () => folderAct(id, name, 'rename') },
      { label: 'Move to…', icon: 'move', onClick: () => folderAct(id, name, 'move') }, '-', { label: 'Move to trash', icon: 'trash', danger: true, onClick: () => folderAct(id, name, 'trash') }];
    PZC.menu(anchor, items);
  }

  /** Folder picker. Resolves to a folder id, null (root) or undefined (cancelled). */
  async function pickFolder({ title, exclude, ok }) {
    const tree = await loadTree();
    return new Promise((resolve) => {
      let chosen = null, finished = false;
      const box = h('div', { class: 'pzc-folder-pick' });
      const kids = new Map();
      tree.forEach((f) => { const k = f.parent_id === null ? 0 : +f.parent_id; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(f); });
      const draw = () => {
        box.replaceChildren();
        const row = (label, id, depth) => { const b = h('button', { type: 'button', class: chosen === id ? 'on' : '', style: 'padding-left:' + (10 + depth * 18) + 'px', onclick: () => { chosen = id; draw(); } }, PZC.icon('folder', 18), label); box.append(b); };
        row('Library (top level)', null, 0);
        (function walk(parent, depth) { (kids.get(parent) || []).forEach((f) => { if (+f.id === exclude) return; row(f.name, +f.id, depth); walk(+f.id, depth + 1); }); })(0, 1);
      };
      draw();
      const newBtn = h('button', {
        type: 'button', class: 'pzc-btn pzc-btn-sm', style: 'margin-top:10px', onclick: act(async () => {
          const name = await PZC.prompt('New folder', '', { label: 'Folder name', ok: 'Create' });
          if (!name) return;
          const r = await PZC.api('folders.php', { body: { action: 'create', name, parent_id: chosen } });
          tree.push({ id: r.id, parent_id: r.parent_id, name: r.name }); const k = r.parent_id === null ? 0 : +r.parent_id; if (!kids.has(k)) kids.set(k, []); kids.get(k).push({ id: r.id, parent_id: r.parent_id, name: r.name });
          chosen = +r.id; draw();
        })
      }, PZC.icon('plus', 16), 'New folder here');
      PZC.modal({
        title, body: h('div', null, box, newBtn), onClose: () => { if (!finished) resolve(undefined); },
        actions: [{ label: 'Cancel' }, { label: ok || 'Move here', primary: true, onClick: () => { finished = true; resolve(chosen); } }]
      });
    });
  }

  /* =========================================================== tiles, day groups */
  function appendFiles(files) {
    if (!files.length) return;
    for (const f of files) { S.byId.set(f.id, f); S.pos.set(f.id, S.files.length); S.files.push(f); }
    if (S.grouped) {
      const byDay = new Map();
      for (const f of files) { const k = S.groupField === 'created_at' ? PZC.dayOfTs(f.created_ts) : PZC.dayKey(f.sort_at); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(f); }
      for (const [day, list] of byDay) {
        let g = S.groups.get(day);
        if (!g) { g = createGroup(day); g.hero = pickHero(list); S.groups.set(day, g); el.content.append(g.sec); }
        g.files.push(...list);
        list.forEach((f) => g.grid.append(makeTile(f, g.hero === f)));
        g.count.textContent = plural(Math.max(S.dayCounts[day] || 0, g.files.length), 'item');
      }
    } else {
      let grid = $('pzcFlat');
      if (!grid) { grid = h('div', { class: 'pzc-flat-grid', id: 'pzcFlat' }); el.content.append(grid); }
      files.forEach((f) => grid.append(makeTile(f, false)));
    }
  }
  S.pos = new Map();

  /** Day spotlight: highest-scoring photo/video of that day (score computed server-side, see meta_helpers.php). */
  function pickHero(list) {
    const c = list.filter((f) => f.preview_url && ['image', 'raw', 'video'].includes(f.file_type));
    if (c.length < 5) return null;
    return c.reduce((a, b) => (b.score > a.score ? b : a));
  }
  function createGroup(day) {
    const check = h('button', { type: 'button', class: 'pzc-day-check', 'data-dayselect': day, 'aria-label': 'Select all from this day' }, PZC.icon('check'));
    const count = h('small');
    const grid = h('div', { class: 'pzc-day-grid' });
    const sec = h('section', { class: 'pzc-day', 'data-day': day }, h('div', { class: 'pzc-day-head' }, check, h('h3', { text: PZC.fmtDayHeading(day) }), count), grid);
    return { sec, grid, count, check, files: [], hero: null };
  }
  function makeTile(f, hero) {
    const trash = S.view === 'trash';
    const t = h('div', {
      class: 'pzc-tile' + (hero ? ' hero' : '') + (f.preview_url ? '' : ' nopreview') + (S.sel.has(f.id) ? ' sel' : ''), 'data-id': f.id, tabindex: '0', role: 'button',
      'aria-label': f.title || f.name, draggable: trash ? null : 'true'
    });
    if (f.preview_url) {
      const img = h('img', { class: 'pzc-tile-media', src: f.preview_url, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });
      img.addEventListener('load', () => img.classList.add('ok'));
      img.addEventListener('error', () => refreshPreview(f.id));
      t.append(img);
    } else t.append(PZC.extBadge(f));
    t.append(h('div', { class: 'pzc-tile-shade' }), h('button', { type: 'button', class: 'pzc-tile-check', 'data-act': 'check', 'aria-label': 'Select' }, PZC.icon('check')));
    if (!trash) t.append(h('button', { type: 'button', class: 'pzc-tile-star' + (f.is_favorite ? ' on' : ''), 'data-act': 'star', 'aria-label': 'Favorite' }, PZC.icon('star', 18)));
    const badges = h('div', { class: 'pzc-tile-badge' });
    if (hero) badges.append(h('span', { class: 'pzc-spot', title: 'Pick of the day', role: 'img', 'aria-label': 'Pick of the day' }, PZC.icon('star', 14)));
    if (f.file_type === 'video') badges.append(h('span', { class: 'pzc-tag' }, 'Video'));
    if (f.file_type === 'raw') badges.append(h('span', { class: 'pzc-tag', text: 'RAW' }));
    t.append(badges, h('div', { class: 'pzc-tile-cap', text: f.title || f.name }), h('button', { type: 'button', class: 'pzc-tile-more', 'data-act': 'more', 'aria-label': 'More options' }, PZC.icon('dots', 18)));
    S.tiles.set(f.id, t);
    return t;
  }

  /* ---------- open any code file in Codespace (files outside htdocs are copied there first) ---------- */
  async function openInCodespace(file) {
    const tree = () => PZC.api('codespace.php', { method: 'GET', query: { mode: 'tree' } });
    let t = await tree();
    if (t.exists === false) { PZC.toast('Create your Codespace first, then open the file again.'); location.hash = '#/codespace'; return; }
    let found = t.files.find((x) => x.id === file.id);
    if (!found) {
      if (!(await PZC.confirm('Codespace works with the files in your htdocs folder. Copy “' + file.name + '” there and open the copy? The original stays where it is.', { title: 'Edit in Codespace', ok: 'Copy and open' }))) return;
      const had = new Set(t.files.map((x) => x.id));
      await bulk('copy', [file.id], { folder_id: t.root });
      t = await tree(); found = t.files.find((x) => !had.has(x.id) && x.folder_id === t.root);
      if (!found) throw new Error('The copy could not be found. Open Codespace and look in htdocs.');
    }
    closeLightbox();
    PZCCodespace.want(found.path); location.hash = '#/codespace/editor';
  }

  /* ---------- QR code: open this file on your own phone (5 minutes, same account only) ---------- */
  let qrLib = null;
  const loadQr = () => qrLib || (qrLib = new Promise((res, rej) => {
    if (window.QRCode) return res(window.QRCode);
    const me = document.querySelector('script[src*="/cloud/cloud.js"]');
    const s = h('script', { src: me.src.replace(/cloud\/cloud\.js.*$/, 'qrcode-1.5.1.js') });
    s.onload = () => res(window.QRCode); s.onerror = () => { qrLib = null; rej(new Error('Could not load the QR code maker.')); };
    document.head.append(s);
  }));
  async function showQr(file) {
    const lib = await loadQr();
    const canvas = h('canvas', { class: 'pzc-qr', role: 'img', 'aria-label': 'QR code' }), left = h('p', { class: 'pzc-qr-left' }), again = h('button', { type: 'button', class: 'pzc-btn', text: 'Make a new code', hidden: true });
    let timer = 0;
    const make = async () => {
      const r = await PZC.api('qr-link.php', { body: { file_id: file.id } });
      await lib.toCanvas(canvas, r.url, { width: 240, margin: 2 });
      const end = Date.now() + r.seconds * 1000;
      canvas.hidden = false; again.hidden = true; clearInterval(timer);
      const tick = () => {
        const s = Math.max(0, Math.round((end - Date.now()) / 1000));
        left.textContent = s ? 'Works for ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : 'This code has expired.';
        if (!s) { clearInterval(timer); canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); canvas.hidden = true; again.hidden = false; }
      };
      tick(); timer = setInterval(tick, 1000);
    };
    again.addEventListener('click', act(make));
    await make();
    PZC.modal({
      title: 'Open on your phone', body: h('div', { class: 'pzc-qrbox' }, h('b', { text: file.name }), canvas, left, again,
        h('p', { class: 'pzc-hint', text: 'Scan with your phone camera. The phone must be signed in to this same account. Nobody else can open it, and the file does not become public.' })),
      onClose: () => clearInterval(timer), actions: [{ label: 'Close', primary: true }]
    });
  }

  /* ---------- small information card when the mouse rests on a file ---------- */
  let peek = null, peekWait = 0, peekId = 0;
  const hidePeek = () => { clearTimeout(peekWait); peekId = 0; if (peek) { peek.remove(); peek = null; } };
  function showPeek(id, tile) {
    const f = S.byId.get(id); if (!f || !tile.isConnected || document.querySelector('.pzc-modal-back,.pzc-menu')) return;
    const row = (k, v) => (v ? [h('dt', { text: k }), h('dd', { text: v })] : []);
    peek = h('div', { class: 'pzc-peek', role: 'tooltip' },
      f.preview_url ? h('img', { src: f.preview_url, alt: '' }) : null,
      h('b', { text: f.name }), f.title && f.title !== f.name ? h('span', { text: f.title }) : null,
      h('dl', null, ...row('Type', (PZC.extOf(f.name) || f.file_type || '').toUpperCase()), ...row('Size', PZC.fmtBytes(f.size_bytes)),
        ...row('Dimensions', f.width && f.height ? f.width + ' × ' + f.height : ''), ...row('Date', f.sort_at ? PZC.fmtDateTime(f.sort_at) : ''),
        ...row('Uploaded', f.created_ts ? PZC.fmtTs(f.created_ts) : ''), ...row('Tags', (f.tags || []).slice(0, 6).join(', ')), ...row('Favorite', f.is_favorite ? 'Yes' : '')));
    document.body.append(peek);
    const a = tile.getBoundingClientRect(), w = peek.offsetWidth, ht = peek.offsetHeight;
    const left = a.right + 10 + w <= innerWidth ? a.right + 10 : a.left - 10 - w >= 0 ? a.left - 10 - w : Math.max(8, Math.min(innerWidth - w - 8, a.left));
    peek.style.left = left + 'px'; peek.style.top = Math.max(8, Math.min(innerHeight - ht - 8, a.top)) + 'px';
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    el.content.addEventListener('mouseover', (e) => {
      const tile = e.target.closest('.pzc-tile'), id = tile ? +tile.dataset.id : 0;
      if (id === peekId) return;
      hidePeek(); peekId = id;
      if (id) peekWait = setTimeout(() => showPeek(id, tile), 650);
    });
    el.content.addEventListener('mouseleave', hidePeek);
    ['mousedown', 'keydown', 'scroll', 'contextmenu', 'dragstart', 'wheel'].forEach((ev) => document.addEventListener(ev, hidePeek, { capture: true, passive: true }));
    window.addEventListener('hashchange', hidePeek);
  }

  /* ---------- missing thumbnails are made quietly in the background, one file at a time ---------- */
  const NOPV = 'pzc_nopreview_v1';
  let backfilling = false;
  async function backfillPreviews() {
    const net = navigator.connection;
    if (backfilling || !window.PZCPreview || (net && net.saveData) || (navigator.deviceMemory && navigator.deviceMemory < 2)) return;
    backfilling = true;
    let skip; try { skip = new Set(JSON.parse(localStorage.getItem(NOPV) || '[]')); } catch (_) { skip = new Set(); }
    const giveUp = (id) => { skip.add(id); try { localStorage.setItem(NOPV, JSON.stringify([...skip].slice(-2000))); } catch (_) { } };
    let cursor = 0, count = 40, bytes = 250 * 1048576;                    // a modest amount per visit; the rest follows next time
    try {
      while (count > 0 && bytes > 0) {
        const r = await PZC.api('set-preview.php', { method: 'GET', query: { cursor } });
        for (const f of r.files) {
          if (count <= 0 || bytes <= 0) break;
          if (skip.has(f.id)) continue;
          while (U.isBusy() || document.hidden) await sleep(10000);       // uploads and the page you are looking at come first
          count--;
          let source;
          if (f.file_type === 'video') source = { name: f.name, url: f.url, size: f.size };
          else {
            if (f.size > bytes) continue;
            const res = await fetch(f.url); if (!res.ok) continue;
            source = new File([await res.blob()], f.name); bytes -= f.size;
          }
          let out = await PZCPreview.generate(source, f.file_type, 1);
          if (!out && f.file_type === 'video' && f.size <= Math.min(bytes, 120 * 1048576)) {     // some .mov files only play from a local copy
            const res = await fetch(f.url);
            if (res.ok) { bytes -= f.size; out = await PZCPreview.generate(new File([await res.blob()], f.name), 'video', 1); }
          }
          if (!out) { giveUp(f.id); continue; }                            // this browser cannot read it
          try {
            const p = await PZC.api('set-preview.php', { body: { action: 'prepare', file_id: f.id, size: out.blob.size, mime: out.mime } });
            const put = await fetch(p.upload_url, { method: 'PUT', headers: { 'Content-Type': out.mime }, body: out.blob });
            if (!put.ok) continue;
            await PZC.api('set-preview.php', { body: { action: 'commit', file_id: f.id, key: p.key, token: p.token, mime: out.mime } });
          } catch (e) { if (e.status === 429) return; continue; }
          const mine = S.byId.get(f.id), old = S.tiles.get(f.id);
          if (mine) { mine.preview_url = URL.createObjectURL(out.blob); mine.has_preview = true; if (old && old.isConnected) old.replaceWith(makeTile(mine, old.classList.contains('hero'))); }
          await sleep(400);
        }
        if (!r.next) break;
        cursor = r.next;
      }
    } catch (_) { /* tried again on the next visit */ } finally { backfilling = false; }
  }
  setTimeout(backfillPreviews, 6000);
  let backfillSoon = 0;
  window.addEventListener('pzc:uploads-done', () => { clearTimeout(backfillSoon); backfillSoon = setTimeout(backfillPreviews, 8000); });

  /* signed URLs expire: refresh previews that failed to load, once, in one batch */
  const refreshQ = new Set(), refreshed = new Set();
  const flushRefresh = PZC.debounce(act(async () => {
    const ids = [...refreshQ].slice(0, 100); ids.forEach((i) => refreshQ.delete(i));
    if (!ids.length) return;
    const r = await PZC.api('download.php', { body: { file_ids: ids, mode: 'preview' } });
    r.items.forEach((it) => { const f = S.byId.get(it.id); if (f) f.preview_url = it.url; const t = S.tiles.get(it.id); const img = t && t.querySelector('img.pzc-tile-media'); if (img) img.src = it.url; });
  }), 250);
  function refreshPreview(id) { if (refreshed.has(id)) return; refreshed.add(id); refreshQ.add(id); flushRefresh(); }

  async function loadMemories() {
    const tok = S.token, now = new Date(), p = (n) => String(n).padStart(2, '0');
    try {
      const r = await PZC.api('spotlight.php', { method: 'GET', query: { md: p(now.getMonth() + 1) + '-' + p(now.getDate()), y: now.getFullYear() } });
      if (tok !== S.token) return;
      const blocks = [];
      if (r.memories.length) {
        const list = r.memories.map((m) => m.file), row = h('div', { class: 'pzc-mem-row' });
        r.memories.forEach((m, i) => row.append(h('div', { class: 'pzc-mem', tabindex: '0', role: 'button', 'aria-label': m.years_ago + ' years ago', onclick: () => openLightbox(list, i), onkeydown: (e) => { if (e.key === 'Enter') openLightbox(list, i); } },
          h('img', { src: m.file.preview_url, alt: '', loading: 'lazy' }), h('div', null, m.years_ago === 1 ? 'Remember this day? 1 year ago' : 'Remember this day? ' + m.years_ago + ' years ago', h('small', { text: m.count > 1 ? plural(m.count, 'photo') + ' that day' : String(m.year) })))));
        blocks.push(h('div', { class: 'pzc-memories' }, h('h3', null, PZC.icon('sparkle', 18), 'On this day'), row));
      }
      if ((r.highlights || []).length >= 4) {
        const list = r.highlights, row = h('div', { class: 'pzc-mem-row' });
        list.forEach((f, i) => row.append(h('div', { class: 'pzc-mem wide', tabindex: '0', role: 'button', onclick: () => openLightbox(list, i), onkeydown: (e) => { if (e.key === 'Enter') openLightbox(list, i); } },
          h('img', { src: f.preview_url, alt: '', loading: 'lazy' }), h('div', null, f.title || PZC.fmtDayHeading(PZC.dayKey(f.sort_at)).replace(/^.* · /, '')))));
        blocks.push(h('div', { class: 'pzc-memories' }, h('h3', null, PZC.icon('star', 18), 'Recent highlights'), row));
      }
      PZC.fill(el.mem, blocks);
    } catch (_) { /* a bonus, never an error */ }
  }

  /* =========================================================== selection */
  function applySel(ids, on) {
    ids.forEach((id) => { if (on) S.sel.add(id); else S.sel.delete(id); const t = S.tiles.get(id); if (t) t.classList.toggle('sel', on); });
    updateSelUI();
  }
  function toggleSel(id, shift) {
    const idx = S.pos.get(id);
    if (shift && S.anchor >= 0 && idx !== undefined) {
      const [a, b] = [Math.min(S.anchor, idx), Math.max(S.anchor, idx)];
      applySel(S.files.slice(a, b + 1).map((f) => f.id), true);
    } else { applySel([id], !S.sel.has(id)); S.anchor = idx === undefined ? -1 : idx; }
  }
  /** Every id that matches the current view (and optionally one day) — straight from the server, so it never depends on what has been scrolled into view. */
  const fetchIds = (extra) => { const q = browseQuery(); delete q.cursor; delete q.limit; q.ids = '1'; return PZC.api('browse.php', { method: 'GET', query: Object.assign(q, extra) }); };
  const dayIsSelected = (day) => {
    const g = S.groups.get(day); if (!g || !g.files.length) return false;
    const ids = S.dayIds[day] || g.files.map((f) => f.id), total = S.dayCounts[day] || g.files.length;
    return ids.every((i) => S.sel.has(i)) && (!!S.dayIds[day] || g.files.length >= total);
  };
  const selectDay = act(async (day) => {
    const g = S.groups.get(day); if (!g) return;
    if (dayIsSelected(day)) return applySel(S.dayIds[day] || g.files.map((f) => f.id), false);
    let ids = g.files.map((f) => f.id);
    if ((S.dayCounts[day] || 0) > ids.length) { const r = await fetchIds({ day }); ids = r.ids; S.dayIds[day] = ids; }
    applySel(ids, true);
  });
  const selectAllMatching = act(async () => {
    const r = await fetchIds({}); applySel(r.ids, true);
    PZC.toast(r.truncated ? 'Selected the first 5,000 items.' : 'Selected ' + plural(r.ids.length, 'item'));
  });
  const selIds = () => [...S.sel];
  function updateSelUI() {
    el.content.classList.toggle('pzc-selecting', S.sel.size > 0);
    for (const [day, g] of S.groups) g.check.classList.toggle('on', dayIsSelected(day));
    renderSelBar();
  }
  function selButton(icon, label, fn, cls) {
    return h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (cls ? ' ' + cls : ''), title: label, onclick: (e) => act(fn)(e) }, PZC.icon(icon, 16), h('span', { class: 'pzc-hide-sm', text: label }));
  }
  function renderSelBar() {
    const n = S.sel.size;
    el.sel.hidden = n === 0;
    if (!n) return;
    const bar = [h('b', { text: n + ' selected' })];
    if (S.total != null && S.total > n && !NOBROWSE.includes(S.view)) bar.push(h('button', { type: 'button', class: 'pzc-link-btn', text: 'Select all ' + S.total.toLocaleString(), onclick: () => selectAllMatching() }));
    if (S.view === 'trash') {
      bar.push(selButton('restore', 'Restore', () => doRestore(selIds())), selButton('trash', 'Delete forever', () => doDelete(selIds()), 'pzc-btn-danger'));
    } else {
      bar.push(
        selButton('download', 'Download', (e) => PZC.menu(e.currentTarget, [{ label: 'Download as ZIP', icon: 'zip', onClick: () => doDownload(selIds(), 'zip') }, { label: 'Download individually', icon: 'download', onClick: () => doDownload(selIds(), 'each') }])),
        selButton('share', 'Share', () => doShare(selIds())), selButton('gallery', 'Gallery', () => PZC.galleries.addTo(selIds())), selButton('move', 'Move', () => doMove(selIds())), selButton('copy', 'Copy', () => doCopy(selIds())),
        selButton('star', 'Favorite', () => doFavorite(selIds(), !selIds().every((i) => (S.byId.get(i) || {}).is_favorite))), selButton('tag', 'Tags', () => doTags(selIds())), selButton('sliders', 'PDF and export', (e) => PZC.menu(e.currentTarget, toolItems(selIds()))), selButton('image', 'Watermark', () => watermarkDialog(selIds())),
        (S.only && S.only.archived ? selButton('archive', 'Unarchive', () => doArchive(selIds(), false)) : selButton('archive', 'Archive', () => doArchive(selIds(), true))),
        ...(S.only && S.only.person ? [selButton('users', 'Move to…', () => movePerson(selIds())), selButton('x', 'Not them', () => notThem(selIds()))] : []),
        selButton('trash', 'Trash', () => doTrash(selIds())));
    }
    bar.push(h('button', { type: 'button', class: 'pzc-icon-btn pzc-selx', 'aria-label': 'Clear selection', onclick: () => applySel(selIds(), false) }, PZC.icon('x')));
    el.sel.replaceChildren(...bar);
  }

  /* =========================================================== delegated events */
  let longPress = null, suppressClick = false;
  el.content.addEventListener('click', (e) => {
    if (suppressClick) { suppressClick = false; return; }
    const day = e.target.closest('[data-dayselect]');
    if (day) return selectDay(day.dataset.dayselect);
    const fc = e.target.closest('.pzc-folder');
    if (fc) {
      const id = +fc.dataset.folder;
      if (e.target.closest('[data-more]')) return folderMenu(id, fc.dataset.name, e.target.closest('[data-more]'));
      if (S.view !== 'trash') location.hash = '#/folders/' + id;
      return;
    }
    const tile = e.target.closest('.pzc-tile');
    if (!tile) return;
    const id = +tile.dataset.id, a = e.target.closest('[data-act]'), what = a && a.dataset.act;
    if (what === 'check') return toggleSel(id, e.shiftKey);
    if (what === 'star') return act(() => doFavorite([id], !(S.byId.get(id) || {}).is_favorite))();
    if (what === 'more') return tileMenu(id, a);
    if (e.shiftKey || e.ctrlKey || e.metaKey || S.sel.size > 0) return toggleSel(id, e.shiftKey);
    openItem(id);
  });
  el.content.addEventListener('contextmenu', (e) => {
    const folder = e.target.closest('.pzc-folder');
    if (folder) { e.preventDefault(); return folderMenu(+folder.dataset.folder, folder.dataset.name, { x: e.clientX, y: e.clientY }); }
    const tile = e.target.closest('.pzc-tile'); if (!tile) return;
    e.preventDefault(); if (matchMedia('(hover: none)').matches) return;          // on touch, press and hold selects; the menu is on the selection bar
    tileMenu(+tile.dataset.id, { x: e.clientX, y: e.clientY });
  });
  el.content.addEventListener('keydown', (e) => {
    const tile = e.target.closest && e.target.closest('.pzc-tile');
    const fc = e.target.closest && e.target.closest('.pzc-folder');
    if (e.key === 'Enter' && fc && e.target === fc && S.view !== 'trash') location.hash = '#/folders/' + fc.dataset.folder;
    if (!tile || e.target !== tile) return;
    const id = +tile.dataset.id;
    if (e.key === 'Enter') { e.preventDefault(); if (S.sel.size) toggleSel(id, false); else openItem(id); }
    if (e.key === ' ') { e.preventDefault(); toggleSel(id, e.shiftKey); }
  });
  el.content.addEventListener('touchstart', (e) => {
    const tile = e.target.closest('.pzc-tile'); if (!tile) return;
    longPress = setTimeout(() => { suppressClick = true; toggleSel(+tile.dataset.id, false); if (navigator.vibrate) navigator.vibrate(15); }, 480);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => el.content.addEventListener(ev, () => clearTimeout(longPress), { passive: true }));

  /* drag tiles onto folders to move them */
  el.content.addEventListener('dragstart', (e) => {
    const tile = e.target.closest && e.target.closest('.pzc-tile'); if (!tile) return;
    const id = +tile.dataset.id, ids = S.sel.has(id) ? selIds() : [id];
    e.dataTransfer.setData('application/x-pzc-files', JSON.stringify(ids)); e.dataTransfer.effectAllowed = 'move';
    ids.forEach((i) => { const t = S.tiles.get(i); if (t) t.classList.add('dragging'); });
  });
  el.content.addEventListener('dragend', () => document.querySelectorAll('.pzc-tile.dragging').forEach((t) => t.classList.remove('dragging')));
  const hasPzc = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('application/x-pzc-files');
  el.content.addEventListener('dragover', (e) => { const f = e.target.closest('.pzc-folder'); if (f && hasPzc(e)) { e.preventDefault(); f.classList.add('dragover'); } });
  el.content.addEventListener('dragleave', (e) => { const f = e.target.closest('.pzc-folder'); if (f) f.classList.remove('dragover'); });
  el.content.addEventListener('drop', act(async (e) => {
    const f = e.target.closest('.pzc-folder'); if (!f || !hasPzc(e)) return;
    e.preventDefault(); f.classList.remove('dragover');
    const ids = JSON.parse(e.dataTransfer.getData('application/x-pzc-files') || '[]');
    if (ids.length) await moveTo(ids, +f.dataset.folder);
  }));

  function tileMenu(id, anchor) {
    const f = S.byId.get(id) || (lb.list && lb.list.find((x) => x.id === id)); if (!f) return;
    const ids = S.sel.has(id) && S.sel.size > 1 ? selIds() : [id];
    if (S.view === 'trash') return PZC.menu(anchor, [{ label: 'Restore', icon: 'restore', onClick: () => doRestore(ids) }, { label: 'Delete forever', icon: 'trash', danger: true, onClick: () => doDelete(ids) }]);
    PZC.menu(anchor, [
      { label: 'Open', icon: 'image', onClick: () => openItem(id) },
      { label: ids.length > 1 ? 'Download as ZIP' : 'Download', icon: 'download', onClick: () => doDownload(ids, ids.length > 1 ? 'zip' : 'each') },
      { label: 'Share link…', icon: 'share', onClick: () => doShare(ids) },
      { label: 'Details & edit', icon: 'info', onClick: () => openLightbox(S.files, S.pos.get(id), true) }, '-',
      { label: f.is_favorite ? 'Remove favorite' : 'Add to favorites', icon: 'star', onClick: () => doFavorite(ids, !f.is_favorite) },
      { label: 'Move to…', icon: 'move', onClick: () => doMove(ids) }, { label: 'Copy to…', icon: 'copy', onClick: () => doCopy(ids) }, { label: 'Add tags…', icon: 'tag', onClick: () => doTags(ids) }, '-',
      { label: 'Export to…', icon: 'download', onClick: () => PZCIntegrations.hub('export', { ids }) },
      ...toolItems(ids),
      ...(ids.length === 1 && S.view !== 'trash' ? [{ label: 'Open on phone (QR code)', icon: 'qr', onClick: act(() => showQr(f)) }] : []),
      ...(ids.length === 1 && isEditable(f) ? [{ label: 'Edit in Codespace', icon: 'code', onClick: act(() => openInCodespace(f)) }] : []),
      ...(settings().showHosting ? [{ label: 'Host publicly…', icon: 'link', onClick: () => hostSelected(ids) }] : []),
      ...(ids.length === 1 && /\.(mp4|mov|m4v|webm|3gp|mkv|avi)$/i.test((S.byId.get(ids[0]) || {}).name || '') ? [{ label: 'Set thumbnail…', icon: 'image', onClick: () => pickThumb(ids[0]) }] : []),
      ...(ids.length === 1 && /\.(jpe?g|png|webp|bmp|avif|pdf)$/i.test((S.byId.get(ids[0]) || {}).name || '') ? [{ label: 'Compress / convert…', icon: 'sliders', onClick: () => PZCTransform.open(S.byId.get(ids[0]), { getUrl: async (f) => { const x = await PZC.api('download.php', { body: { file_id: f.id, mode: 'view' } }); return x.url || (x.items && x.items[0].url); }, upload: (files) => startUploads(files) }) }] : []),
      { label: S.only && S.only.archived ? 'Unarchive' : 'Archive', icon: 'archive', onClick: () => doArchive(ids, !(S.only && S.only.archived)) },
      { label: 'Move to trash', icon: 'trash', danger: true, onClick: () => doTrash(ids) }]);
  }

  /* what the photo tools (create PDF, extract pages, export copies) may use */
  const toolCtx = () => ({
    file: (id) => S.byId.get(id),
    pickFolder, loadTree, invalidateTree,
    url: async (id) => { const x = await PZC.api('download.php', { body: { file_id: id, mode: 'view' } }); return x.url || (x.items && x.items[0].url); },
    fetchItems: (ids) => fetchDownloadItems(ids),
    upload: async (files, folderId) => { const r = await U.enqueue(files, folderId); el.tray.classList.remove('min'); renderTray(); if (r.rejected) throw new Error('The file was not accepted.'); },
    pending: () => U.items.filter((i) => !['done', 'error', 'canceled'].includes(i.status)).length,
  });
  const nameOf = (id) => (S.byId.get(id) || {}).name || '';
  function toolItems(ids) {
    const T = window.PZCPhotoTools; if (!T) return [];
    const out = [];
    if (ids.every((id) => !nameOf(id) || T.PDF_IMG.test(nameOf(id)))) out.push({ label: 'Create PDF', icon: 'copy', onClick: act(() => T.createPdf(ids, toolCtx())) });
    if (ids.length === 1 && /\.pdf$/i.test(nameOf(ids[0]))) out.push({ label: 'Extract pages as images…', icon: 'image', onClick: act(() => T.extractPages(S.byId.get(ids[0]), toolCtx())) });
    if (ids.some((id) => !nameOf(id) || T.EXPORTABLE.test(nameOf(id)))) out.push({ label: 'Export copies with a preset…', icon: 'sliders', onClick: act(() => T.exportCopies({ ids }, toolCtx())) });
    return out;
  }

  /* =========================================================== actions */
  const chunks = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  async function bulk(action, ids, extra) {
    if ((action === 'trash' || action === 'delete_permanently') && !(await hostedWarn(ids))) return;
    let affected = 0, last = null;
    for (const part of chunks(ids, action === 'copy' ? 20 : 200)) { last = await PZC.api('bulk.php', { body: Object.assign({ action, file_ids: part }, extra) }); affected += last.affected || 0; }
    return Object.assign({}, last, { affected });
  }
  function removeFromView(ids) { if (ids.length > 10) _removeFromView(ids); else flip(() => _removeFromView(ids)); }
  function _removeFromView(ids) {
    const set = new Set(ids);
    ids.forEach((id) => { const t = S.tiles.get(id); if (t) t.remove(); S.tiles.delete(id); S.sel.delete(id); S.byId.delete(id); });
    S.files = S.files.filter((f) => !set.has(f.id)); S.pos = new Map(S.files.map((f, i) => [f.id, i])); S.anchor = -1;
    for (const [day, g] of S.groups) {
      const before = g.files.length; g.files = g.files.filter((f) => !set.has(f.id));
      if (S.dayCounts[day]) S.dayCounts[day] = Math.max(g.files.length, S.dayCounts[day] - (before - g.files.length));
      delete S.dayIds[day];
      if (!g.files.length && !(S.dayCounts[day] > 0)) { g.sec.remove(); S.groups.delete(day); } else g.count.textContent = plural(Math.max(S.dayCounts[day] || 0, g.files.length), 'item');
    }
    if (S.total != null) S.total = Math.max(0, S.total - ids.length);
    updateSelUI(); renderHead();
    if (!el.content.querySelector('.pzc-tile,.pzc-folder,.pzc-empty') && !S.hasMore) renderEmpty();
    if (S.hasMore && sentinelVisible()) loadMore();
  }
  const TYPE_LABELS = { image: 'Photos', raw: 'RAW photos', video: 'Videos', audio: 'Audio', document: 'Documents', code: 'Code & text', archive: 'Archives', design: 'Design files', font: 'Fonts' };
  async function loadQuota() {
    const q = await PZC.api('quota-status.php', { method: 'GET' }); S.quota = q;
    const pct = q.total_bytes ? Math.min(100, (q.used_bytes / q.total_bytes) * 100) : 0, hot = q.is_over_quota || pct > 92;
    const fill = $('pzcMeterFill'); fill.style.width = pct + '%'; fill.classList.toggle('over', hot);
    $('pzcStorageLabel').textContent = PZC.fmtBytes(q.used_bytes) + ' of ' + PZC.fmtBytes(q.total_bytes) + ' used';
    const pf = $('pzcPillFill'); pf.style.width = pct + '%'; pf.classList.toggle('over', hot);
    $('pzcPillText').textContent = PZC.fmtBytes(q.used_bytes) + ' / ' + PZC.fmtBytes(q.total_bytes);
    el.grace.hidden = !q.is_over_quota;
    if (q.is_over_quota) el.grace.textContent = 'Your storage is over its limit. Newer files are hidden and uploads are paused' + (q.grace_days_remaining != null ? ' — free up space or add storage within ' + plural(q.grace_days_remaining, 'day') + ' to keep them.' : '.');
    return q;
  }
  // the storage number is recounted from the files themselves first, so it can never drift
  const refreshQuota = PZC.debounce(act(async () => { try { hubNudge(await PZC.api('storage-recount.php', { body: {} })); } catch (_) { } return loadQuota(); }), 400);
  const showStorage = act(async () => {
    const q = await loadQuota(), types = Object.entries(q.by_type || {}).sort((a, b) => b[1].bytes - a[1].bytes), max = types.length ? types[0][1].bytes : 1;
    const rows = types.map(([k, v]) => h('div', { class: 'pzc-usage' }, h('span', { text: TYPE_LABELS[k] || k }), h('div', { class: 'pzc-bar' }, h('div', { class: 'pzc-bar-fill', style: 'width:' + Math.max(2, (v.bytes / max) * 100) + '%' })), h('small', { text: PZC.fmtBytes(v.bytes) + ' · ' + v.count })));
    PZC.modal({
      title: 'Storage', body: h('div', null, h('p', null, h('b', { text: PZC.fmtBytes(q.used_bytes) }), ' of ' + PZC.fmtBytes(q.total_bytes) + ' used · ' + PZC.fmtBytes(q.remaining_bytes) + ' free'),
        h('div', { class: 'pzc-meter', style: 'margin:10px 0 16px' }, h('div', { class: 'pzc-meter-fill' + (q.is_over_quota ? ' over' : ''), style: 'width:' + Math.min(100, (q.used_bytes / q.total_bytes) * 100) + '%' })),
        ...rows, q.trash_bytes > 0 ? h('p', { class: 'pzc-hint', style: 'margin-top:12px', text: PZC.fmtBytes(q.trash_bytes) + ' of this is in the trash. Emptying the trash frees that space.' }) : null,
        h('p', { class: 'pzc-hint', text: 'Largest single file you can upload: ' + PZC.fmtBytes(q.max_file_bytes) + '.' })),
      actions: [{ label: 'Close' }, q.trash_bytes > 0 ? { label: 'Open trash', onClick: () => { location.hash = '#/trash'; } } : null, { label: 'Get more storage', primary: true, onClick: () => { buyStorage(); } }].filter(Boolean)
    });
  });
  $('pzcStoragePill').addEventListener('click', showStorage);

  const doTrash = act(async (ids) => {
    if (settings().confirmTrash !== false && !(await PZC.confirm('These ' + (ids.length > 1 ? plural(ids.length, 'file') : 'file') + ' will be moved to the trash. If you do not restore them within ' + C.trashDays + ' days they are deleted permanently. Files in the trash still count toward your storage.', { title: 'Move to trash?', ok: 'Move to trash', danger: true }))) return;
    await snapAway(ids); await bulk('trash', ids); removeFromView(ids); refreshQuota();
    PZC.toast(plural(ids.length, 'item') + ' moved to trash', null, 8000, { label: 'Undo', onClick: act(async () => { await bulk('restore', ids); reload(); refreshQuota(); }) });
  });
  const doRestore = act(async (ids) => { await bulk('restore', ids); removeFromView(ids); refreshQuota(); PZC.toast('Restored ' + plural(ids.length, 'item'), 'ok'); });
  const doDelete = act(async (ids) => {
    if (!(await PZC.confirm('Delete ' + plural(ids.length, 'item') + ' forever? This cannot be undone.', { title: 'Delete forever?', ok: 'Delete forever', danger: true }))) return;
    await snapAway(ids); await bulk('delete_permanently', ids); removeFromView(ids); refreshQuota(); PZC.toast('Deleted', 'ok');
  });
  const emptyTrash = act(async () => {
    if (!(await PZC.confirm('Everything in the trash will be deleted forever.', { title: 'Empty trash?', ok: 'Empty trash', danger: true }))) return;
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), total0 = S.total || 0;
    const m = PZC.modal({ title: 'Emptying trash', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt, h('p', { class: 'pzc-hint', text: 'Please keep this tab open until it finishes.' })), canClose: () => false, actions: [] });
    let deleted = 0;
    try {
      for (let i = 0; i < 400; i++) {
        const r = await PZC.api('bulk.php', { body: { action: 'empty_trash' } });
        deleted += r.deleted || 0;
        const t = Math.max(total0, deleted + (r.remaining || 0));
        fill.style.width = (t ? (deleted / t) * 100 : 100) + '%'; txt.textContent = deleted + ' deleted' + (r.remaining ? ' · ' + r.remaining + ' left' : '');
        if (!r.remaining) break;
        if (!r.deleted) throw new Error('Some items could not be deleted. Please try again.');
      }
    } finally { m.close(true); }
    invalidateTree(); reload(); refreshQuota(); PZC.toast('Trash emptied', 'ok');
  });
  const doFavorite = act(async (ids, value) => {
    await bulk('favorite', ids, { value });
    ids.forEach((id) => { const f = S.byId.get(id); if (f) f.is_favorite = value; if (lb.list) { const x = lb.list.find((y) => y.id === id); if (x) x.is_favorite = value; } const t = S.tiles.get(id); const s = t && t.querySelector('.pzc-tile-star'); if (s) s.classList.toggle('on', value); });
    if (S.view === 'favorites' && !value) removeFromView(ids);
    syncLbFav();
  });
  async function moveTo(ids, folderId) {
    await bulk('move', ids, { folder_id: folderId });
    if (S.view === 'folders' && folderId !== S.folderId) removeFromView(ids);
    PZC.toast('Moved ' + plural(ids.length, 'item'), 'ok');
  }
  const doMove = act(async (ids) => { const dest = await pickFolder({ title: 'Move ' + plural(ids.length, 'item') + ' to' }); if (dest === undefined) return; await moveTo(ids, dest); });
  const doCopy = act(async (ids) => {
    const dest = await pickFolder({ title: 'Copy ' + plural(ids.length, 'item') + ' to' }); if (dest === undefined) return;
    PZC.toast('Copying…');
    const r = await bulk('copy', ids, { folder_id: dest });
    PZC.toast('Copied ' + plural(r.affected, 'item'), 'ok'); refreshQuota();
    if (S.view === 'folders' && dest === S.folderId) reload();
  });

  /* tags */
  function tagInput(initial) {
    const tags = [...(initial || [])];
    const box = h('div', { class: 'pzc-tagbox' });
    const input = h('input', { type: 'text', maxlength: '40', placeholder: tags.length ? '' : 'Add a tag, press Enter', 'aria-label': 'Add tag' });
    const draw = () => { box.replaceChildren(...tags.map((t, i) => h('span', { class: 'pzc-tagpill' }, t, h('button', { type: 'button', 'aria-label': 'Remove ' + t, text: '×', onclick: () => { tags.splice(i, 1); draw(); } }))), input); };
    const commit = () => { const v = input.value.replace(/,/g, ' ').trim().toLowerCase().replace(/^#/, ''); input.value = ''; if (v && !tags.includes(v) && tags.length < 20) { tags.push(v); draw(); input.focus(); } };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); } else if (e.key === 'Backspace' && !input.value && tags.length) { tags.pop(); draw(); input.focus(); } });
    input.addEventListener('blur', commit);
    draw();
    return { el: box, get: () => { commit(); return tags.slice(); } };
  }
  const doTags = (ids) => {
    const ti = tagInput([]);
    const apply = (action) => async () => {
      const tags = ti.get(); if (!tags.length) { PZC.toast('Type at least one tag.', 'err'); return false; }
      await bulk(action, ids, { tags });
      ids.forEach((id) => { const f = S.byId.get(id); if (f) f.tags = action === 'add_tags' ? [...new Set([...(f.tags || []), ...tags])] : (f.tags || []).filter((t) => !tags.includes(t)); });
      PZC.toast(action === 'add_tags' ? 'Tags added' : 'Tags removed', 'ok');
    };
    PZC.modal({
      title: 'Tags for ' + plural(ids.length, 'item'), body: h('div', null, h('label', { class: 'pzc-label', text: 'Tags' }), ti.el, h('p', { class: 'pzc-hint', text: 'Search them later with tag:name.' })),
      actions: [{ label: 'Cancel' }, { label: 'Remove tags', onClick: apply('remove_tags') }, { label: 'Add tags', primary: true, onClick: apply('add_tags') }]
    });
  };

  /* share */
  const shareCtx = () => ({
    settings, save: savePrefs, previews: (ids) => ids.map((id) => (S.byId.get(id) || {}).preview_url).filter(Boolean).slice(0, 6),
    qr: async (url, canvas) => (await loadQr()).toCanvas(canvas, url, { width: 200, margin: 2 })
  });
  function doShare(ids, opts) { return PZCShare.open(ids, opts, shareCtx()); }

  /* downloads */
  async function fetchDownloadItems(ids) {
    const out = [];
    for (const part of chunks(ids, 100)) out.push(...(await PZC.api('download.php', { body: { file_ids: part, mode: 'download' } })).items);
    return out;
  }
  async function doDownload(ids, mode) {
    try {
      if (mode === 'each' || ids.length === 1) {
        const items = await fetchDownloadItems(ids);
        PZC.toast(items.length > 1 ? 'Starting ' + items.length + ' downloads — allow multiple downloads if your browser asks.' : 'Download started');
        return D.downloadIndividually(items);
      }
      const ctl = new AbortController(), fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Choose where to save the file…' });
      const m = PZC.modal({
        title: 'Building your ZIP', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt, h('p', { class: 'pzc-hint', text: 'Files stream straight from storage into the ZIP on your device.' })),
        onClose: () => ctl.abort(), actions: [{ label: 'Cancel' }]
      });
      try {
        const d = new Date(), name = 'PhotoZone-Cloud-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.zip';
        const r = await D.downloadZip(() => fetchDownloadItems(ids), name, { signal: ctl.signal, onProgress: (done, total) => { fill.style.width = (total ? (done / total) * 100 : 0) + '%'; txt.textContent = PZC.fmtBytes(done) + ' of ' + PZC.fmtBytes(total); } });
        fill.classList.add('done'); ctl.signal.aborted || m.close();
        PZC.toast('ZIP ready · ' + plural(r.count, 'file') + (r.skipped.length ? ' (' + r.skipped.length + ' skipped)' : ''), 'ok');
      } catch (e) { m.close(); if (!e.aborted) PZC.toast(e.message, 'err', 8000); }
    } catch (e) { if (!e.aborted) PZC.toast(e.message || 'Download failed.', 'err'); }
  }

  /* =========================================================== drag-select (like a file explorer) */
  (function marquee() {
    const area = $('pzcMain');
    let box = null, sx = 0, sy = 0, base = null, moved = false, raf = 0, last = null;
    const skip = '.pzc-tile,.pzc-folder,button,a,input,select,textarea,.pzc-selbar,.pzc-head,.pzc-memories,.pzc-day-head,.pzc-table-wrap,.pzc-empty';
    area.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || NOBROWSE.includes(S.view) || e.target.closest(skip)) return;
      e.preventDefault();
      sx = e.pageX; sy = e.pageY; moved = false; last = e;
      base = e.ctrlKey || e.metaKey || e.shiftKey ? new Set(S.sel) : new Set();
      document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp, { once: true });
    });
    function onMove(e) {
      last = e;
      if (!moved && Math.abs(e.pageX - sx) + Math.abs(e.pageY - sy) < 6) return;
      if (!box) { moved = true; box = h('div', { class: 'pzc-marquee' }); document.body.append(box); }
      if (e.clientY > window.innerHeight - 50) window.scrollBy(0, 18); else if (e.clientY < 130) window.scrollBy(0, -18);
      if (!raf) raf = requestAnimationFrame(update);
    }
    function update() {
      raf = 0;
      if (!box || !last) return;
      const x1 = Math.min(sx, last.pageX), y1 = Math.min(sy, last.pageY), x2 = Math.max(sx, last.pageX), y2 = Math.max(sy, last.pageY);
      box.style.left = x1 + 'px'; box.style.top = y1 + 'px'; box.style.width = (x2 - x1) + 'px'; box.style.height = (y2 - y1) + 'px';
      const want = new Set(base), ox = window.scrollX, oy = window.scrollY;
      for (const [id, t] of S.tiles) {
        const r = t.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        if (r.left + ox < x2 && r.right + ox > x1 && r.top + oy < y2 && r.bottom + oy > y1) want.add(id);
      }
      const add = [...want].filter((i) => !S.sel.has(i)), del = [...S.sel].filter((i) => !want.has(i) && S.tiles.has(i) && isVisibleId(i));
      if (add.length) applySel(add, true);
      if (del.length) applySel(del, false);
    }
    const isVisibleId = (id) => { const r = S.tiles.get(id).getBoundingClientRect(); return !(r.bottom < 0 || r.top > window.innerHeight); };
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      if (box) { box.remove(); box = null; } else if (!moved && S.sel.size && !base.size) applySel(selIds(), false);
      cancelAnimationFrame(raf); raf = 0;
    }
  })();

  /* =========================================================== notepad */
  const isEditable = (f) => !!f && (C.editableExt || []).includes(PZC.extOf(f.name)) && (f.size_bytes || 0) <= (C.textMax || 0);
  let openingNow = false;
  function openItem(id) {
    const f = S.byId.get(id); if (!f || openingNow || document.querySelector('.pzc-modal-back')) return;      // repeated clicks never stack windows
    if (S.view !== 'trash' && isEditable(f)) { openingNow = true; return act(() => openNotepad(f))().finally(() => { openingNow = false; }); }
    openLightbox(S.files, S.pos.get(id));
  }
  /* ---- code colours (small tokenizer; everything is escaped before it becomes HTML) ---- */
  const hlEsc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HL = {
    js: [['c', /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y], ['s', /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?/y], ['n', /\b\d[\d_.]*\b/y],
    ['k', /\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|void|delete|static|public|private|echo|foreach|as|use|namespace)\b/y], ['f', /[A-Za-z_$][\w$]*(?=\()/y]],
    json: [['k', /"(?:\\.|[^"\\\n])*"(?=\s*:)/y], ['s', /"(?:\\.|[^"\\\n])*"?/y], ['n', /-?\d[\d.eE+-]*/y], ['kw', /\b(?:true|false|null)\b/y]],
    css: [['c', /\/\*[\s\S]*?(?:\*\/|$)/y], ['s', /"[^"\n]*"?|'[^'\n]*'?/y], ['n', /#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\b/y], ['k', /@[\w-]+/y], ['f', /[\w-]+(?=\s*:)/y], ['kw', /[.#][\w-]+/y]],
    html: [['c', /<!--[\s\S]*?(?:-->|$)/y], ['k', /<\/?[A-Za-z][\w:-]*|\/?>/y], ['s', /"[^"\n]*"?|'[^'\n]*'?/y], ['f', /[\w:-]+(?==)/y]],
    py: [['c', /#[^\n]*/y], ['s', /"{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/y], ['n', /\b\d[\d_.]*\b/y], ['k', /\b(?:def|class|return|if|elif|else|for|while|import|from|as|in|not|and|or|is|None|True|False|try|except|finally|with|lambda|pass|raise|yield|break|continue)\b/y], ['f', /[A-Za-z_]\w*(?=\()/y]],
    md: [['k', /(?<![^\n])#{1,6}[^\n]*/y], ['f', /\*\*[^*\n]+\*\*/y], ['s', /`[^`\n]+`/y], ['kw', /\[[^\]\n]*\]\([^)\n]*\)/y]],
  };
  const HL_LANG = { js: 'js', mjs: 'js', jsx: 'js', ts: 'js', tsx: 'js', php: 'js', java: 'js', c: 'js', cpp: 'js', cs: 'js', go: 'js', rs: 'js', swift: 'js', kt: 'js', json: 'json', css: 'css', html: 'html', htm: 'html', xml: 'html', svg: 'html', vue: 'html', svelte: 'html', py: 'py', rb: 'py', md: 'md' };
  function highlight(text, ext) {
    const rules = HL[HL_LANG[ext]];
    if (!rules || text.length > 300000) return hlEsc(text);
    let out = '', i = 0;
    while (i < text.length) {
      let hit = false;
      for (const [cls, re] of rules) { re.lastIndex = i; const m = re.exec(text); if (m && m[0].length) { out += '<span class="hl-' + cls + '">' + hlEsc(m[0]) + '</span>'; i += m[0].length; hit = true; break; } }
      if (!hit) { const c = text[i]; out += c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c; i++; }
    }
    return out;
  }

  /* ---- Run: HTML (its sibling .css/.js are inlined), SVG and plain JS (with a console) in an isolated, cookie-less frame ---- */
  const RUNNABLE = ['html', 'htm', 'svg', 'js', 'mjs'];
  async function buildRunDoc(ext, name, code, fileId) {
    if (ext === 'svg') return '<!doctype html><meta charset="utf-8"><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#fff">' + code;
    if (ext === 'js' || ext === 'mjs') {
      return '<!doctype html><meta charset="utf-8"><body style="font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;margin:0;padding:12px;background:#10131a;color:#d4d7de"><div id="o"></div><script>'
        + "const o=document.getElementById('o');function p(c,a){const d=document.createElement('div');d.style.cssText='white-space:pre-wrap;color:'+c;d.textContent=a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ');o.append(d)}"
        + "['log','info','warn','error'].forEach(k=>{const c={log:'#d4d7de',info:'#7aa7ff',warn:'#e5c07b',error:'#f47067'}[k];console[k]=(...a)=>p(c,a)});window.onerror=(m,s,l)=>{p('#f47067',[m+' (line '+l+')'])};"
        + '<\/script><script>' + code.replace(/<\/script/gi, '<\\/script') + '<\/script>';
    }
    const doc = new DOMParser().parseFromString(code, 'text/html');
    if (window.PZCCode && window.PZCCode.base !== null) { await window.PZCCode.inline(doc); return '<!doctype html>' + doc.documentElement.outerHTML; }
    const local = (u) => u && !/^([a-z]+:)?\/\//i.test(u) && !u.startsWith('/') && !u.startsWith('data:') && !u.includes('/');
    const links = [...doc.querySelectorAll('link[rel~="stylesheet"][href]')].filter((n) => local(n.getAttribute('href')));
    const scripts = [...doc.querySelectorAll('script[src]')].filter((n) => local(n.getAttribute('src')));
    const names = [...new Set([...links.map((n) => n.getAttribute('href')), ...scripts.map((n) => n.getAttribute('src'))].map((u) => u.replace(/^\.\//, '').split(/[?#]/)[0]))];
    if (names.length) {
      const q = fileId ? { file_id: fileId } : { folder_id: uploadFolder() == null ? '' : uploadFolder() };
      const r = await PZC.api('folder-files.php', { method: 'GET', query: Object.assign(q, { names: names.join(',') }) });
      const texts = {};
      await Promise.all(r.items.map(async (it) => { try { texts[it.name.toLowerCase()] = await (await fetch(it.url)).text(); } catch (_) { } }));
      const get = (u) => texts[u.replace(/^\.\//, '').split(/[?#]/)[0].toLowerCase()];
      links.forEach((n) => { const t = get(n.getAttribute('href')); if (t !== undefined) { const st = doc.createElement('style'); st.textContent = t; n.replaceWith(st); } });
      scripts.forEach((n) => { const t = get(n.getAttribute('src')); if (t !== undefined) { const sc = doc.createElement('script'); sc.textContent = t.replace(/<\/script/gi, '<\\/script'); n.replaceWith(sc); } });
    }
    return '<!doctype html>\n' + doc.documentElement.outerHTML;
  }
  function showRun(title, html) {
    const frame = h('iframe', { class: 'pzc-runframe', sandbox: 'allow-scripts allow-forms allow-modals allow-popups', src: (C.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'run.php', title: 'Preview' });
    const onMsg = (e) => { if (e.source === frame.contentWindow && e.data && e.data.pzcRunReady) frame.contentWindow.postMessage({ html }, '*'); };
    window.addEventListener('message', onMsg);
    PZC.modal({
      title: 'Preview · ' + title, wide: true, body: h('div', null, frame, h('p', { class: 'pzc-hint', text: 'This preview runs in an isolated frame: it cannot see your account or your other files. Hosting real sites will come later.' })),
      onClose: () => window.removeEventListener('message', onMsg), actions: [{ label: 'Close', primary: true }]
    });
  }

  async function openNotepad(file) {
    window.PZCCode.base = file && file._codeBase !== undefined ? file._codeBase : null;
    let text = '';
    if (file) {
      const r = await PZC.api('download.php', { body: { file_id: file.id, mode: 'text' } });
      const res = await fetch(r.items[0].url);
      if (!res.ok) throw new Error('Could not open this file.');
      text = await res.text();
    }
    let saved = text, curId = file ? file.id : null, listChanged = false, curName = file ? file.name : '';
    const nameIn = h('input', { class: 'pzc-input pzc-np-name', value: file ? file.name : 'untitled.txt', maxlength: '150', 'aria-label': 'File name' });
    const ta = h('textarea', { class: 'pzc-notepad', spellcheck: 'false', wrap: 'off', 'aria-label': 'Text editor', autocapitalize: 'off', autocomplete: 'off' });
    ta.value = text;
    const codeEl = h('code'), pre = h('pre', { class: 'pzc-hl', 'aria-hidden': 'true' }, codeEl);
    const status = h('span', { class: 'pzc-np-status' });
    const box = h('div', { class: 'pzc-code' }, pre, ta);
    let colorsOn = settings().codeColors !== false, okCheck = null;
    const colorBtn = h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Colours', title: 'Turn code colours on or off' });
    const extNow = () => PZC.extOf(nameIn.value);
    const dirty = () => ta.value !== saved;
    let raf = 0;
    // The text box ALWAYS shows its own text. Colours are an extra layer that is only used after it is checked
    // (enough contrast, same line height as the text box); if anything looks wrong it falls back to plain, visible text.
    const contrastOk = () => {
      const nums = (x) => (String(x).match(/[\d.]+/g) || []).map(Number);
      const lum = ([r, g, bl]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
      const cs = getComputedStyle(pre), fg = nums(cs.color); let bg = nums(cs.backgroundColor);
      if (bg.length < 3 || (bg.length > 3 && bg[3] === 0)) bg = nums(getComputedStyle(box.closest('.pzc-modal') || document.body).backgroundColor);
      if (fg.length < 3 || bg.length < 3) return false;
      const x = lum(fg), y = lum(bg);
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= 3;
    };
    const paint = () => {
      raf = 0;
      let colored = false;
      try {
        if (colorsOn) {
          box.classList.add('np-colored');
          codeEl.innerHTML = highlight(ta.value, extNow()) + '\n'; pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft;
          if (okCheck === null) okCheck = contrastOk();
          colored = okCheck && Math.abs(pre.scrollHeight - ta.scrollHeight) <= 6;
        }
      } catch (_) { colored = false; }
      box.classList.toggle('np-colored', colored);
    };
    colorBtn.addEventListener('click', () => { colorsOn = !colorsOn; settings().codeColors = colorsOn; savePrefs(); okCheck = null; paint(); PZC.toast(colorsOn ? 'Colours on' : 'Colours off'); });
    const upd = () => { status.textContent = ta.value.split('\n').length + ' lines · ' + new Blob([ta.value]).size.toLocaleString() + ' bytes · ' + (dirty() ? 'unsaved changes' : 'saved'); if (!raf) raf = requestAnimationFrame(paint); };
    const save = async () => {
      const content = ta.value;
      if (new Blob([content]).size > C.textMax) throw new Error('This is larger than ' + PZC.fmtBytes(C.textMax) + '. Upload it as a file instead.');
      if (curId && nameIn.value.trim() !== curName) {                                   // rename (same extension is enforced by the server)
        const rn = await PZC.api('update-file.php', { body: { file_id: curId, name: nameIn.value.trim() } });
        curName = rn.file.name; nameIn.value = curName; listChanged = true;
        const f0 = S.byId.get(curId); if (f0) { f0.name = curName; const cap = S.tiles.get(curId) && S.tiles.get(curId).querySelector('.pzc-tile-cap'); if (cap) cap.textContent = f0.title || curName; }
      }
      const body = curId ? { file_id: curId, content } : { name: nameIn.value.trim(), content, folder_id: uploadFolder(), local_time: PZC.localDateTime(new Date()) };
      const r = await PZC.api('save-text.php', { body });
      saved = content; upd();
      if (!curId) { curId = r.id; curName = r.name; nameIn.value = r.name; listChanged = true; }
      const f = S.byId.get(curId); if (f) f.size_bytes = r.size;
      PZC.toast('Saved', 'ok'); refreshQuota();
    };
    const livable = () => RUNNABLE.includes(extNow());
    let liveOn = settings().livePreview !== false, liveHtml = '', frame = null, liveT = 0;
    const pane = h('div', { class: 'pzc-live', hidden: true }), runUrl = (C.apiBase || '/cloud/api/').replace(/api\/$/, '') + 'run.php';
    const msgH = (e) => { if (frame && e.source === frame.contentWindow && e.data && e.data.pzcRunReady) frame.contentWindow.postMessage({ html: liveHtml }, '*'); };
    window.addEventListener('message', msgH);
    const liveBtn = h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Live preview', onclick: () => { liveOn = !liveOn; settings().livePreview = liveOn; savePrefs(); syncLive(); } });
    async function refreshLive() {
      if (!liveOn || !livable()) return;
      try { liveHtml = await buildRunDoc(extNow(), nameIn.value, ta.value, curId); } catch (e) { liveHtml = '<pre style="font:13px monospace;padding:12px">' + String(e.message).replace(/</g, '&lt;') + '</pre>'; }
      if (!frame) { frame = h('iframe', { class: 'pzc-runframe', sandbox: 'allow-scripts allow-forms allow-modals allow-popups', src: runUrl, title: 'Live preview' }); pane.replaceChildren(frame); } else frame.src = runUrl;
    }
    function syncLive() { const on = liveOn && livable(); pane.hidden = !on; liveBtn.hidden = !livable(); const np = pane.closest('.pzc-np'); if (np) np.classList.toggle('split', on); if (on) refreshLive(); }
    ta.addEventListener('input', () => { clearTimeout(liveT); liveT = setTimeout(() => { if (livable()) refreshLive(); }, 700); });
    const run = async () => {
      const ext = extNow();
      if (!RUNNABLE.includes(ext)) throw new Error('Run works for HTML, SVG and JavaScript files.');
      showRun(nameIn.value.trim() || 'untitled', await buildRunDoc(ext, nameIn.value, ta.value, curId));
    };
    ta.addEventListener('input', upd);
    ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; });
    nameIn.addEventListener('input', upd);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); upd(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); act(save)(); }
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); act(run)(); }
    });
    const acts = [{ label: 'Close' }];
    if (file) acts.push({ label: 'QR code', onClick: async () => { await showQr({ id: curId, name: curName }); return false; } });
    if (file) acts.push({ label: 'Edit in Codespace', onClick: async () => { if (dirty()) await save(); await openInCodespace({ id: curId, name: curName }); } });
    acts.push({ label: 'Save', primary: true, onClick: async () => { await save(); return false; } });
    PZC.modal({
      title: file ? 'Edit file' : 'New text file', wide: true,
      body: h('div', { class: 'pzc-np' }, h('div', { class: 'pzc-np-bar' }, nameIn, status, liveBtn, colorBtn), h('div', { class: 'pzc-np-split' }, box, pane), h('p', { class: 'pzc-hint', text: 'Ctrl+S saves' })),
      canClose: async () => !dirty() || PZC.confirm('You have unsaved changes. Close without saving?', { title: 'Discard changes?', ok: 'Discard', danger: true }),
      onClose: () => { window.removeEventListener('message', msgH); if (listChanged && ['photos', 'folders', 'codespace'].includes(S.view)) { if (S.view === 'codespace') renderCodespace(); else reload(); } }, actions: acts
    });
    syncLive(); nameIn.addEventListener('input', syncLive);
    upd(); setTimeout(() => (file ? ta : nameIn).focus(), 60);
  }

  /* =========================================================== lightbox */
  const lb = { root: null, list: null, i: 0, tok: 0, info: true, isMain: false, cache: new Map(), media: null, panel: null, title: null, favBtn: null };
  const BIG_VIEW = 40 * 1024 * 1024;
  const lbFile = () => lb.list && lb.list[lb.i];
  const isMobile = () => matchMedia('(max-width: 900px)').matches;
  function setSheet(v) { lb.sheet = !!v; if (lb.panel) lb.panel.classList.toggle('sheet-open', lb.sheet); }
  function toggleInfo() { if (isMobile()) setSheet(!lb.sheet); else { lb.info = !lb.info; lb.panel.hidden = !lb.info; } }
  const videoPrefs = () => { const st = settings(); return { autoplay: st.autoplay, endAction: st.endAction, muted: st.muted, volume: st.volume, rate: st.rate }; };
  function syncLbFav() { const f = lbFile(); if (lb.favBtn && f) lb.favBtn.classList.toggle('on', !!f.is_favorite); }

  function openLightbox(list, index, showInfo) {
    if (!list || index == null || index < 0 || !list[index]) return;
    closeLightbox(true);
    Object.assign(lb, { list, i: index, isMain: list === S.files, info: showInfo !== undefined ? showInfo : window.innerWidth > 900 });
    const btn = (icon, label, fn) => h('button', { type: 'button', class: 'pzc-icon-btn', title: label, 'aria-label': label, onclick: act(fn) }, PZC.icon(icon));
    lb.title = h('div', { class: 'pzc-lb-title' });
    lb.favBtn = btn('star', 'Favorite', () => { const f = lbFile(); return doFavorite([f.id], !f.is_favorite); });
    lb.media = h('div', { class: 'pzc-lb-mediabox' });
    lb.panel = h('aside', { class: 'pzc-lb-panel', 'aria-label': 'Details' });
    const stage = h('div', { class: 'pzc-lb-stage' }, h('button', { type: 'button', class: 'pzc-lb-nav prev', 'aria-label': 'Previous', onclick: () => lbGo(-1) }, PZC.icon('chevL', 24)),
      lb.media, h('button', { type: 'button', class: 'pzc-lb-nav next', 'aria-label': 'Next', onclick: () => lbGo(1) }, PZC.icon('chevR', 24)));
    lb.root = h('div', { class: 'pzc-lb', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Viewer' },
      h('div', { class: 'pzc-lb-main' }, h('div', { class: 'pzc-lb-bar' }, btn('x', 'Close', () => closeLightbox()), lb.title, lb.favBtn, btn('share', 'Share link', () => doShare([lbFile().id])),
        btn('download', 'Download', () => doDownload([lbFile().id], 'each')), btn('edit', 'Edit photo', () => editCurrent()), btn('info', 'Details', () => toggleInfo()),
        btn('qr', 'Generate QR code', () => showQr(lbFile())), btn('trash', S.view === 'trash' ? 'Delete forever' : 'Move to trash', async () => { const f = lbFile(); await (S.view === 'trash' ? doDelete([f.id]) : doTrash([f.id])); afterLbRemoval(f.id); })), stage), lb.panel);
    if (isMobile()) { lb.panel.classList.add('sheet'); lb.panel.hidden = false; lb.sheet = false; } else lb.panel.hidden = !lb.info;
    document.body.append(lb.root); document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', lbKey, true);
    lbShow();
  }
  function afterLbRemoval(id) {
    if (!lb.root) return;
    if (!lb.isMain) { const f = lbFile(); if (f && f.id === id) closeLightbox(); return; }
    if (S.byId.has(id)) return;                          // nothing was removed (e.g. confirmation cancelled)
    lb.list = S.files;
    if (!lb.list.length) return closeLightbox();
    lb.i = Math.min(lb.i, lb.list.length - 1); lbShow();
  }
  function closeLightbox(silent) {
    if (!lb.root) return;
    if (lb.ctl) { lb.ctl.destroy(); lb.ctl = null; }
    lb.root.remove(); lb.root = null; lb.tok++;
    document.body.style.overflow = ''; document.removeEventListener('keydown', lbKey, true);
    if (!silent && S.dirty) { S.dirty = false; reload(); }
  }
  async function lbGo(d) {
    let n = lb.i + d;
    if (n < 0) return;
    if (n >= lb.list.length) { if (lb.isMain && S.hasMore) { await loadMore(); } if (n >= lb.list.length) return; }
    lb.i = n; lbShow();
  }
  function lbKey(e) {
    if (document.querySelector('.pzc-modal-back') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Escape') { e.stopPropagation(); closeLightbox(); }
    else if (e.key === 'ArrowLeft') lbGo(-1);
    else if (e.key === 'ArrowRight') lbGo(1);
    else if (e.key === 'i') toggleInfo();
    else if ((e.key === '+' || e.key === '=') && lb.ctl && lb.ctl.zoomIn) lb.ctl.zoomIn();
    else if (e.key === '-' && lb.ctl && lb.ctl.zoomOut) lb.ctl.zoomOut();
    else if (e.key === '0' && lb.ctl && lb.ctl.reset) lb.ctl.reset();
  }
  async function viewUrl(f) {
    const c = lb.cache.get(f.id);
    if (c && Date.now() - c.t < 240000) return c.url;
    const r = await PZC.api('download.php', { body: { file_id: f.id, mode: 'view' } });
    lb.cache.set(f.id, { url: r.items[0].url, t: Date.now() });
    return r.items[0].url;
  }
  function lbShow() {
    const f = lbFile(), tok = ++lb.tok;
    lb.title.textContent = f.title || f.name; syncLbFav();
    lb.root.querySelector('.prev').hidden = lb.i === 0;
    lb.root.querySelector('.next').hidden = lb.i >= lb.list.length - 1 && !(lb.isMain && S.hasMore);
    if (lb.ctl) { lb.ctl.destroy(); lb.ctl = null; }
    const m = lb.media; m.replaceChildren();
    const alt = f.title || f.name, prev = f.preview_url ? h('img', { src: f.preview_url, alt }) : null;
    const note = (text, btn) => h('div', { class: 'pzc-lb-nofile' }, prev ? null : PZC.extBadge(f), h('p', { text, style: 'margin-top:10px' }), btn || null);
    const dlBtn = h('button', { class: 'pzc-btn', style: 'margin-top:12px', onclick: () => doDownload([f.id], 'each') }, PZC.icon('download', 16), 'Download');
    const fullLoad = () => viewUrl(f).then((url) => {
      if (tok !== lb.tok) return;
      const im = new Image();
      im.onload = () => { if (tok === lb.tok) m.replaceChildren(h('img', { src: url, alt })); };
      im.onerror = () => { if (prev) prev.classList.remove('blur'); };
      im.src = url;
    }).catch(() => { if (prev) prev.classList.remove('blur'); });
    if (isEditable(f) && S.view !== 'trash') {
      m.append(note(PZC.fmtBytes(f.size_bytes) + ' · text file', h('button', { class: 'pzc-btn pzc-btn-primary', style: 'margin-top:12px', onclick: act(() => openNotepad(f)) }, PZC.icon('edit', 16), 'Open in notepad')));
    } else if (f.file_type === 'image' && f.can_view) {
      lb.ctl = PZCViewer.image(m, {
        previewUrl: f.preview_url, alt, cacheKey: 'v' + f.id + '-' + f.size_bytes, getUrl: () => viewUrl(f), big: f.size_bytes > BIG_VIEW, size: f.size_bytes,
        onNav: lbGo, onSwipeUp: () => setSheet(true), onSwipeDown: () => (lb.sheet ? setSheet(false) : closeLightbox())
      });
      setTimeout(() => { const nf = lb.list[lb.i + 1]; if (tok === lb.tok && nf && nf.file_type === 'image' && nf.can_view && nf.size_bytes <= BIG_VIEW) PZCViewer.prefetch('v' + nf.id + '-' + nf.size_bytes, () => viewUrl(nf)); }, 700);
    } else if (f.file_type === 'video' && f.can_view) {
      lb.ctl = PZCViewer.video(m, { getUrl: () => viewUrl(f), poster: f.preview_url, prefs: videoPrefs(), save: (k, v) => { settings()[k] = v; savePrefs(); }, onNext: () => lbGo(1) });
    } else if (f.file_type === 'audio' && f.can_view) {
      viewUrl(f).then((url) => { if (tok === lb.tok) m.replaceChildren(h('audio', { controls: true, autoplay: true, src: url })); }).catch(() => m.replaceChildren(note('This file cannot be played here.', dlBtn)));
    } else if (f.file_type === 'document' && f.can_view) {
      m.append(h('p', { text: 'Loading document…', style: 'color:#bbb' }));
      viewUrl(f).then((url) => { if (tok !== lb.tok) return; if (/\.pdf$/i.test(f.name || f.original_name || '') && window.PZCPdfView) { m.classList.add('pzc-lb-pdf'); PZCPdfView.mount(m, url); } else m.replaceChildren(h('iframe', { class: 'pzc-lb-frame', src: url, title: alt })); })
        .catch(() => { if (tok === lb.tok) m.replaceChildren(note('This document cannot be shown here.', dlBtn)); });
    } else if (prev) {
      lb.ctl = PZCViewer.image(m, { previewUrl: f.preview_url, alt, getUrl: () => Promise.reject(new Error('preview only')), onNav: lbGo, onSwipeUp: () => setSheet(true), onSwipeDown: () => (lb.sheet ? setSheet(false) : closeLightbox()) });
      m.append(h('div', { class: 'pzc-lb-note' }, f.file_type === 'raw' ? 'RAW preview — download the original to edit' : 'Preview only', dlBtn));
    } else m.append(note(PZC.fmtBytes(f.size_bytes) + ' · no preview available', dlBtn));
    renderPanel(f, tok);
  }

  const exifRows = (x) => [['Camera', null], ['Lens', x.lens], ['ISO', x.iso], ['Aperture', x.f_number ? 'ƒ/' + x.f_number : null], ['Shutter', x.exposure ? x.exposure + (x.exposure.endsWith('s') ? '' : ' s') : null], ['Focal length', x.focal_length ? x.focal_length + ' mm' : null]];
  function renderPanel(f, tok) {
    lb.panel.replaceChildren(h('p', { class: 'pzc-hint', text: 'Loading details…' }));
    PZC.api('file-details.php', { method: 'GET', query: { id: f.id } }).then((r) => { if (tok === lb.tok) drawPanel(r.file, f); }).catch((e) => { if (tok === lb.tok) lb.panel.replaceChildren(h('p', { class: 'pzc-hint', text: e.message })); });
  }
  function drawPanel(d, f) {
    const ext = PZC.extOf(d.name), base = ext ? d.name.slice(0, -(ext.length + 1)) : d.name;
    const title = h('input', { class: 'pzc-input', maxlength: '120', placeholder: 'Add a title', value: d.title || '' });
    const desc = h('textarea', { class: 'pzc-textarea', maxlength: '1000', placeholder: 'Add a description' }); desc.value = d.description || '';
    const ti = tagInput(d.tags || []);
    const nameIn = h('input', { class: 'pzc-input', maxlength: '200', value: base });
    const summary = h('div', { class: 'pzc-det-sum' }), toggle = h('button', { type: 'button', class: 'pzc-link-btn' });
    const form = h('div', { class: 'pzc-det-form', hidden: true });
    const drawSummary = () => {
      PZC.fill(summary, h('div', { class: 'pzc-det-title', text: d.title || d.name }), d.description ? h('p', { class: 'pzc-det-desc', text: d.description }) : null,
        (d.tags || []).length ? h('div', { class: 'pzc-det-tags' }, d.tags.map((t) => h('span', { class: 'pzc-tagpill pzc-tagpill-ro', text: t }))) : null);
      toggle.textContent = form.hidden ? ((d.title || d.description || (d.tags || []).length) ? 'Edit details' : 'Add details') : 'Hide editor';
    };
    const save = h('button', {
      class: 'pzc-btn pzc-btn-primary', text: 'Save', onclick: act(async () => {
        const body = { file_id: d.id };
        if (title.value.trim() !== (d.title || '')) body.title = title.value;
        if (desc.value.trim() !== (d.description || '')) body.description = desc.value;
        const tags = ti.get(); if (tags.join('|') !== (d.tags || []).join('|')) body.tags = tags;
        const nm = nameIn.value.trim() + (ext ? '.' + ext : ''); if (nm !== d.name) body.name = nm;
        if (Object.keys(body).length === 1) { form.hidden = true; return drawSummary(); }
        save.disabled = true;
        try {
          const r = await PZC.api('update-file.php', { body });
          Object.assign(f, { title: r.file.title, name: r.file.name, tags: r.file.tags });
          const s2 = S.byId.get(f.id); if (s2 && s2 !== f) Object.assign(s2, { title: r.file.title, name: r.file.name, tags: r.file.tags });
          const cap = S.tiles.get(f.id) && S.tiles.get(f.id).querySelector('.pzc-tile-cap'); if (cap) cap.textContent = f.title || f.name;
          lb.title.textContent = f.title || f.name;
          d.title = r.file.title; d.description = body.description !== undefined ? body.description : d.description; d.tags = r.file.tags; d.name = r.file.name;
          form.hidden = true; drawSummary(); PZC.toast('Saved', 'ok');
        } finally { save.disabled = false; }
      })
    });
    PZC.fill(form, h('label', { class: 'pzc-label', text: 'Title' }), title, h('label', { class: 'pzc-label', text: 'Description' }), desc, h('label', { class: 'pzc-label', text: 'Tags' }), ti.el,
      h('label', { class: 'pzc-label', text: 'File name' }), h('div', { class: 'pzc-row', style: 'flex-wrap:nowrap' }, nameIn, h('span', { text: ext ? '.' + ext : '' })), save);
    toggle.addEventListener('click', () => { form.hidden = !form.hidden; drawSummary(); });
    drawSummary();
    const kv = (rows) => { const r = rows.filter(([, v]) => v !== null && v !== undefined && v !== ''); return r.length ? h('dl', { class: 'pzc-kv' }, r.map(([k, v]) => [h('dt', { text: k }), h('dd', null, v)])) : null; };
    const x = d.exif || {}, cam = d.camera || [x.make, x.model].filter(Boolean).join(' '), rows = exifRows(x); rows[0][1] = cam || null;
    const gps = null;
    const exifBlock = settings().showCamera ? kv(rows) : null;
    PZC.fill(lb.panel, h('h4', { text: 'Details' }), summary, toggle, form,
      isEditable(d) ? h('button', { class: 'pzc-btn', onclick: act(() => openNotepad(d)) }, PZC.icon('edit', 16), 'Open in notepad') : null,
      isEditable(d) ? h('button', { class: 'pzc-btn', onclick: act(() => openInCodespace(d)) }, PZC.icon('code', 16), 'Edit in Codespace') : null,
      h('label', { class: 'pzc-label', text: 'File' }),
      kv([['Type', d.mime_type], ['Size', PZC.fmtBytes(d.size_bytes)], ['Dimensions', d.width ? d.width + ' × ' + d.height + ' px' : null],
      ['Taken', d.sort_at ? PZC.fmtDateTime(d.sort_at) : null], ['Uploaded', PZC.fmtTs(d.created_ts)], ['Folder', d.folder_path && d.folder_path.length ? d.folder_path.map((p) => p.name).join(' › ') : 'Library']]),
      exifBlock || gps ? h('label', { class: 'pzc-label', text: 'Camera data' }) : null, exifBlock, gps ? kv([['Location', gps]]) : null);
  }

  /* =========================================================== appearance (themes) */
  const ACCENTS = [['blue', '#2855a0'], ['indigo', '#4f46e5'], ['teal', '#0f766e'], ['green', '#15803d'], ['rose', '#be123c'], ['amber', '#b45309'], ['graphite', '#374151']];
  const hexRgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function applyAppearance() {
    const st = settings(), de = document.documentElement;
    de.dataset.pzcTheme = st.theme || 'auto'; de.dataset.pzcRound = st.round || 'soft'; de.dataset.pzcFit = st.fit || 'cover'; de.dataset.pzcGap = st.gap || 'normal'; de.dataset.pzcMotion = st.motion || 'full';
    const dark = st.theme === 'dark' || (st.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    let hex = (ACCENTS.find((a) => a[0] === st.accent) || ACCENTS[0])[1];
    if (dark) hex = mixHex(hex, '#ffffff', 0.38);
    const [r, g, b] = hexRgb(hex), set = (k, v) => de.style.setProperty(k, v);
    set('--accent-solid', (ACCENTS.find((a) => a[0] === st.accent) || ACCENTS[0])[1]); set('--accent', hex); set('--accent-ink', dark ? mixHex(hex, '#ffffff', 0.2) : mixHex(hex, '#000000', 0.22)); set('--accent-tint', 'rgba(' + r + ',' + g + ',' + b + ',.09)'); set('--accent-tint-2', 'rgba(' + r + ',' + g + ',' + b + ',.18)');
    if (el.content) el.content.classList.toggle('names-on', !!st.showNames);
    const hn = document.querySelector('[data-view="hosting"]'); if (hn) hn.hidden = !st.showHosting;
  }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyAppearance); } catch (_) { }

  function appearanceCard(row, toggle, select) {
    const st = settings();
    const sw = h('div', { class: 'pzc-swatches' }, ACCENTS.map(([k, hex]) => h('button', { type: 'button', class: 'pzc-sw' + ((st.accent || 'blue') === k ? ' on' : ''), style: 'background:' + hex, title: k, 'aria-label': k + ' accent', onclick: () => { st.accent = k; savePrefs(); applyAppearance(); renderSettings(); } })));
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Appearance' }),
      row('Theme', 'Auto follows your device.', select(st, 'theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])), row('Accent colour', '', sw),
      row('Corners', '', select(st, 'round', [['soft', 'Soft'], ['square', 'Square'], ['round', 'Round']])), row('Thumbnails', 'Fill the tile, or show the whole photo.', select(st, 'fit', [['cover', 'Fill the tile'], ['contain', 'Show the whole photo']])),
      row('Spacing', '', select(st, 'gap', [['tight', 'Tight'], ['normal', 'Normal'], ['airy', 'Airy']])), row('Show file names under thumbnails', '', toggle(st, 'showNames')),
      row('Reduce motion', 'Turns off animations.', select(st, 'motion', [['full', 'Normal'], ['reduced', 'Reduced']])), row('Ask before moving to the trash', 'Shows the 30-day warning every time.', toggle(st, 'confirmTrash')));
  }
  function duplicatesCard(row) {
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Duplicate photos' }),
      row('Find look-alike photos', 'Opens look-alikes on your device and compares them area by area, so changed text is caught. You choose what to remove.', h('a', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', href: '#/duplicates', text: 'Scan & review' })));
  }

  /* =========================================================== duplicates */
  const renderDuplicates = act(async () => {
    const tok = S.token, dist = Number(sessionStorage.getItem('pzc_dup_d') || 4);
    const get = () => PZC.api('duplicates.php', { method: 'GET', query: { mode: 'groups', distance: dist } });
    PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('p', { text: 'Looking for duplicates…' })));
    let r = await get();
    if (tok !== S.token) return;
    if (r.unscanned > 0) {
      const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), total0 = r.unscanned;
      PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Scanning your library' }), h('div', { class: 'pzc-bar', style: 'max-width:360px;margin:14px auto' }, fill), txt,
        h('p', { class: 'pzc-hint', text: 'Runs on your device. Only a short fingerprint of each photo is saved.' })));
      await scanHashes((done) => { if (tok !== S.token) throw Object.assign(new Error('left'), { aborted: true }); fill.style.width = Math.min(100, (done / total0) * 100) + '%'; txt.textContent = done + ' of ' + total0 + ' scanned'; });
      if (tok !== S.token) return;
      r = await get();
    }
    const level = h('select', { class: 'pzc-select', 'aria-label': 'How widely to look' }, [[0, 'Exact copies only'], [4, 'Normal search'], [8, 'Wide search']].map(([v, t]) => h('option', { value: v, text: t })));
    level.value = String(dist); level.addEventListener('change', () => { sessionStorage.setItem('pzc_dup_d', level.value); renderDuplicates(); });
    const head = h('div', { class: 'pzc-gal-bar' }, h('p', { class: 'pzc-hint', text: r.total_groups ? plural(r.total_groups, 'group') + ' of look-alikes' : 'No look-alike photos found.' }), level);
    if (!r.groups.length || !window.PZCDedupe) return PZC.fill(el.content, head, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Nothing to clean up' }), h('p', { text: 'Try “Wide search” to catch edited or resized copies.' })));
    await PZCDedupe.show(el.content, head, r.groups, {
      alive: () => tok === S.token,
      usage: async (ids) => {
        const out = {};
        for (let i = 0; i < ids.length; i += 300) Object.assign(out, (await PZC.api('duplicates.php', { body: { action: 'usage', ids: ids.slice(i, i + 300) } })).usage);
        return out;
      },
      openAccess: (kind, id) => { SA.focus = { kind, id }; location.hash = '#/shares'; },
      trash: async (ids, checked) => {
        if (!checked && settings().confirmTrash !== false && !(await PZC.confirm('These ' + plural(ids.length, 'file') + ' will be moved to the trash. If you do not restore them within ' + C.trashDays + ' days they are deleted permanently. Files in the trash still count toward your storage.', { title: 'Move to trash?', ok: 'Move to trash', danger: true }))) return false;
        await bulk('trash', ids); refreshQuota(); return true;
      },
    });
  });

  /* =========================================================== people & pets (opt-in; results are saved to your account so every device shows them) */
  const PET_LABEL = { dog: 'Dogs', cat: 'Cats', bird: 'Birds', horse: 'Horses', sheep: 'Sheep', cow: 'Cows', elephant: 'Elephants', bear: 'Bears', zebra: 'Zebras', giraffe: 'Giraffes' };
  function showOnly(spec, title) { S.onlyNext = Object.assign({ title }, spec); if (location.hash === '#/photos') route(); else location.hash = '#/photos'; }
  async function enableVision() {
    const ok = await PZC.confirm('Cloud will look for faces and pets in your photos using small open-source models that run on YOUR device. Face fingerprints stay on this device and are never uploaded. Scanning only runs when you press “Scan my photos”, unless you switch on automatic scanning in Settings. Your account keeps only the results (which photos each person is in, the names you give, and labels like “dog”) so all your devices match. You can switch this off and delete everything at any time.', { title: 'Turn on People & pets?', ok: 'Turn on' });
    if (!ok) return false;
    settings().vision = true; savePrefs(); return true;
  }
  function visionCard(row, toggle, select) {
    const st = settings(), status = h('small', { text: 'Checking…' });
    st.visionModels = Object.assign({ centernet: true, nanodet: true, faceapi: true }, st.visionModels || {});
    PZCVision.info().then((i) => { status.textContent = st.vision ? plural(i.scanned, 'photo') + ' analysed' : 'Off'; });
    const sw = h('input', { type: 'checkbox' }); sw.checked = !!st.vision;
    sw.addEventListener('change', async () => {
      if (sw.checked) { if (!(await enableVision())) { sw.checked = false; return; } location.hash = '#/people'; }
      else { st.vision = false; savePrefs(); PZCVision.stop(); renderSettings(); }
    });
    const models = h('div', { class: 'pzc-models' }, PZCVision.ORDER.map((n) => h('label', { class: 'pzc-switch' }, (() => { const i = h('input', { type: 'checkbox' }); i.checked = st.visionModels[n] !== false; i.addEventListener('change', () => { st.visionModels[n] = i.checked; savePrefs(); }); return i; })(), PZCVision.LABELS[n])));
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'People & pets' }),
      row('Find faces and pets in my photos', 'Runs on your device. Face fingerprints never leave it.', h('label', { class: 'pzc-tgl' }, sw, h('span'))),
      row('Scan new photos in the background', 'Off by default. It can make slower phones and computers lag. Not on mobile data.', toggle(st, 'visionAuto')),
      row('Accuracy', 'Best checks every photo with all PhotoZone models. Fast is quicker.', select(st, 'visionLevel', [['best', 'Best'], ['balanced', 'Balanced'], ['fast', 'Fast']])),
      row('How strict is “same person”', 'Strict mixes people up less; loose merges more.', select(st, 'visionStrict', [['strict', 'Strict'], ['balanced', 'Balanced'], ['loose', 'Loose']])),
      row('Add tags like “dog” to photos', 'Normal tags you can search (tag:dog) and remove.', toggle(st, 'visionTag')), row('Status', null, status),
      row('Your face data', 'Removes the saved results. Your photos are not touched.', h('button', {
        class: 'pzc-btn pzc-btn-sm pzc-btn-danger', text: 'Delete', onclick: act(async () => {
          if (!(await PZC.confirm('Delete all saved face and pet results (this device and your account)?', { title: 'Delete face data?', ok: 'Delete', danger: true }))) return;
          await PZCVision.clearAll(); PZC.toast('Deleted', 'ok'); renderSettings();
        })
      })));
  }
  const renderPeople = act(async () => {
    const tok = S.token, st = settings();
    if (!PZCVision.supported()) return PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Not available here' }), h('p', { text: 'This browser cannot run face and pet detection.' })));
    if (!st.vision) return PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('h2', { text: 'People & pets' }), h('p', { text: 'Group photos by who is in them and find your pets. It runs on your device and stays off until you turn it on.' }),
      h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Turn on…', onclick: act(async () => { if (await enableVision()) renderPeople(); }) })));
    const msg = h('p', { class: 'pzc-hint', style: 'margin:0' }), fill = h('div', { class: 'pzc-bar-fill' }), prog = h('div', { class: 'pzc-bar', style: 'max-width:340px;display:none;margin-top:8px' }, fill);
    const scanned = h('div', { class: 'pzc-scanned' });
    async function paintScanned(count) {
      const r = await PZCVision.recent(count); if (!r.total) return PZC.fill(scanned);
      const urls = {};
      for (const part of chunks(r.items.map((x) => x.id), 100)) { try { (await PZC.api('download.php', { body: { file_ids: part, mode: 'preview' } })).items.forEach((x) => { urls[x.id] = x.url; }); } catch (_) { } }
      if (tok !== S.token) return;
      PZC.fill(scanned, h('h4', { class: 'pzc-sec', text: 'Already scanned (' + r.total + ')' }),
        h('div', { class: 'pzc-scan-grid' }, r.items.filter((x) => urls[x.id]).map((x) => h('figure', { title: x.name }, h('img', { src: urls[x.id], alt: x.name, loading: 'lazy' }),
          h('figcaption', { text: [x.faces ? plural(x.faces, 'face') : '', x.pets ? plural(x.pets, 'pet') : ''].filter(Boolean).join(' · ') || 'No faces' })))),
        r.total > count ? h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Show more', onclick: act(() => paintScanned(count + 60)) }) : null);
    }
    const btn = h('button', { class: 'pzc-btn pzc-btn-primary' }), regroup = h('button', { class: 'pzc-btn', text: 'Re-group' });
    const paintBtn = () => { btn.textContent = PZCVision.state.running ? 'Pause scanning' : 'Scan my photos'; };
    btn.addEventListener('click', act(async () => {
      if (PZCVision.state.running) { st.visionPaused = true; savePrefs(); PZCVision.stop(); btn.textContent = 'Pausing…'; return; }
      st.visionPaused = false; savePrefs();
      prog.style.display = ''; paintBtn();
      try { await PZCVision.scanLibrary({ autoTag: st.visionTag !== false, strict: st.visionStrict, models: levelModels(st.visionLevel), onProgress: (d, t) => { fill.style.width = (t ? (d / t) * 100 : 0) + '%'; msg.textContent = 'Scanning… ' + d + ' of ' + t; paintBtn(); } }); }
      catch (e) { PZC.toast(e.message, 'err', 10000); }
      prog.style.display = 'none'; paintBtn(); if (PZCVision.state.stop) PZC.toast('Paused. Everything scanned so far is saved.', 'ok'); if (tok === S.token) renderPeople();
    }));
    regroup.addEventListener('click', act(async () => { await PZCVision.syncPeople(st.visionStrict); PZC.toast('Re-grouped', 'ok'); renderPeople(); }));
    paintBtn();
    if (PZCVision.state.running) {                                                   // a background scan is going: show how far it is
      prog.style.display = '';
      const watch = setInterval(() => {
        if (tok !== S.token || !PZCVision.state.running) { clearInterval(watch); prog.style.display = 'none'; paintBtn(); return; }
        const v = PZCVision.state; fill.style.width = (v.total ? (v.done / v.total) * 100 : 0) + '%';
      }, 700);
    }
    let sum = await PZCVision.summary();
    if (!sum.people.length && (await PZCVision.info()).scanned) { try { await PZCVision.syncPeople(st.visionStrict); sum = await PZCVision.summary(); } catch (_) { } }
    if (tok !== S.token) return;
    msg.textContent = sum.scanned ? sum.scanned + ' photos analysed · ' + plural(sum.people.length, 'person') + ' and ' + plural(sum.pets.length, 'kind of pet') + ' found' : 'Nothing scanned yet. Press “Scan my photos”. The first scan takes a while.';
    const people = h('div', { class: 'pzc-people' });
    sum.people.forEach((p) => {
      const img = h('img', { alt: '', class: 'pzc-pimg' });
      const cap = h('button', { type: 'button', class: 'pzc-link-btn', text: p.name || 'Add a name', onclick: act(async () => { const n = await PZC.prompt('Who is this?', p.name, { label: 'Name', ok: 'Save', maxlength: 60 }); if (n === null) return; await PZC.api('vision.php', { body: { action: 'rename', person_id: p.id, name: n } }); await PZCVision.setName(p.key, n); renderPeople(); }) });
      people.append(h('figure', { class: 'pzc-person' }, h('button', { type: 'button', class: 'pzc-pbtn', 'aria-label': 'Show photos of ' + (p.name || 'this person'), onclick: () => showOnly({ person: p.id, key: p.key }, p.name || 'Photos of this person') }, img), cap, h('button', { type: 'button', class: 'pzc-link-btn pzc-faint', text: 'Merge…', onclick: act(() => mergeInto(p)) }), h('small', { text: plural(p.count, 'photo') })));
      if (p.url) PZCVision.crop(p.url, p.box).then((d) => { img.src = d; }).catch(() => { });
    });
    const pets = h('div', { class: 'pzc-pets' }, sum.pets.map((p) => h('button', { type: 'button', class: 'pzc-pet', onclick: () => showOnly({ pet: p.label }, PET_LABEL[p.label] || p.label) }, h('b', { text: PET_LABEL[p.label] || p.label }), h('small', { text: plural(p.count, 'photo') }))));
    PZC.fill(el.content, h('div', { class: 'pzc-gal-bar' }, h('div', null, msg, prog), h('div', { class: 'pzc-row' }, regroup, btn)),
      sum.people.length ? [h('h4', { class: 'pzc-sec', text: 'People' }), people] : null, sum.pets.length ? [h('h4', { class: 'pzc-sec', text: 'Pets & animals' }), pets] : null,
      !sum.people.length && !sum.pets.length && sum.scanned ? h('div', { class: 'pzc-empty' }, h('p', { text: 'No repeated faces or pets found yet. People appear once they show up in at least two photos.' })) : null, scanned);
    paintScanned(60).catch(() => { });
  });

  /* =========================================================== photo editor hook */
  async function editCurrent() {
    const f = lbFile();
    if (!f || !/\.(jpe?g|png|webp)$/i.test(f.name)) return PZC.toast('Photos (JPG, PNG or WebP) can be edited.');
    PZCEditor.open({ name: f.name, source: async () => { const r = await PZC.api('download.php', { body: { file_id: f.id, mode: 'view' } }); const res = await fetch(r.url || (r.items && r.items[0].url)); if (!res.ok) throw new Error('Could not load the photo.'); return res.blob(); }, onSave: (file) => startUploads([file]) });
  }

  /* =========================================================== archive, watermarked copies, people corrections */
  async function doArchive(ids, on) {
    try { for (const part of chunks(ids, 200)) await PZC.api('archive.php', { body: { file_ids: part, archive: on } }); PZC.toast(on ? 'Archived — find it under More → Archive' : 'Back in your photos', 'ok'); applySel(selIds(), false); reload(); refreshQuota(); } catch (e) { PZC.toast(e.message, 'err'); }
  }
  function watermarkDialog(ids) {
    const st = settings(), wm = st.watermark = Object.assign({ text: '© Your name', position: 'br', opacity: 0.6, size: 4, maxSide: 2400, folder: 'Proofs' }, st.watermark || {});
    const text = h('input', { class: 'pzc-input', maxlength: '60', value: wm.text }), folder = h('input', { class: 'pzc-input', maxlength: '60', value: wm.folder });
    const pos = h('select', { class: 'pzc-select', style: 'width:100%' }, [['br', 'Bottom right'], ['bl', 'Bottom left'], ['tr', 'Top right'], ['tl', 'Top left'], ['center', 'Centre'], ['tile', 'Repeated across the photo']].map(([v, t]) => h('option', { value: v, text: t }))); pos.value = wm.position;
    const op = h('input', { type: 'range', min: '15', max: '100', value: String(Math.round(wm.opacity * 100)) }), size = h('input', { type: 'range', min: '2', max: '12', value: String(wm.size) });
    const side = h('select', { class: 'pzc-select', style: 'width:100%' }, [[0, 'Keep original size'], [3000, 'Up to 3000 px'], [2400, 'Up to 2400 px (proofs)'], [1600, 'Up to 1600 px (web)']].map(([v, t]) => h('option', { value: v, text: t }))); side.value = String(wm.maxSide);
    PZC.modal({
      title: 'Watermarked copies of ' + plural(ids.length, 'photo'), body: h('div', null, h('label', { class: 'pzc-label', text: 'Watermark text' }), text, h('label', { class: 'pzc-label', text: 'Position' }), pos,
        h('label', { class: 'pzc-label', text: 'Strength' }), op, h('label', { class: 'pzc-label', text: 'Size' }), size, h('label', { class: 'pzc-label', text: 'Copy size' }), side, h('label', { class: 'pzc-label', text: 'Save into folder' }), folder,
        h('p', { class: 'pzc-hint', text: 'Your originals are not changed. Copies are made on this device — keep this page open.' })),
      actions: [{ label: 'Cancel' }, {
        label: 'Create copies', primary: true, onClick: async () => {
          Object.assign(wm, { text: text.value.trim() || '©', position: pos.value, opacity: op.value / 100, size: +size.value, maxSide: +side.value, folder: folder.value.trim() || 'Proofs' }); savePrefs();
          const files = ids.map((id) => S.byId.get(id)).filter((f) => f && /\.(jpe?g|png|webp)$/i.test(f.name));
          if (!files.length) return PZC.toast('Select JPG, PNG or WebP photos.', 'err');
          let fid = null; try { fid = (await PZC.api('folders.php', { body: { action: 'create', name: wm.folder, parent_id: null } })).id; } catch (_) { }
          const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), ctl = { stop: false }, t0 = Date.now(), out = [];
          PZC.modal({ title: 'Making copies', body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), onClose: () => { ctl.stop = true; }, actions: [{ label: 'Stop' }] });
          try {
            for (let i = 0; i < files.length && !ctl.stop; i += 10) {
              const items = await fetchDownloadItems(files.slice(i, i + 10).map((f) => f.id));
              for (const it of items) {
                if (ctl.stop) break;
                const res = await fetch(it.url); if (!res.ok) continue;
                const blob = await PZCEditor.watermark(await res.blob(), wm); out.push(new File([blob], it.name.replace(/\.[^.]+$/, '') + '-wm.jpg', { type: 'image/jpeg' }));
                const n = out.length, left = Math.round(((Date.now() - t0) / n) * (files.length - n) / 60000);
                fill.style.width = (n / files.length) * 100 + '%'; txt.textContent = n + ' of ' + files.length + (left >= 1 ? ' · about ' + left + ' min left' : '');
              }
            }
            if (out.length) { await U.enqueue(out, fid); PZC.toast(plural(out.length, 'copy') + ' uploading to “' + wm.folder + '”', 'ok'); }
          } catch (e) { PZC.toast(e.message, 'err'); }
          document.querySelectorAll('.pzc-modal-back').forEach((m) => { if (/Making copies/.test(m.textContent)) m.remove(); });
        }
      }]
    });
  }
  async function pickPerson(title, hint, exceptKey) {
    const sum = await PZCVision.summary(), others = sum.people.filter((p) => p.key !== exceptKey);
    if (!others.length) { PZC.toast('There is no other person yet.'); return null; }
    const sel = h('select', { class: 'pzc-select', style: 'width:100%' }, others.map((p) => h('option', { value: p.key, text: (p.name || 'Unnamed person') + ' · ' + plural(p.count, 'photo') })));
    return new Promise((resolve) => { let done = false; PZC.modal({ title, body: h('div', null, h('p', { class: 'pzc-hint', text: hint }), sel), onClose: () => { if (!done) resolve(null); }, actions: [{ label: 'Cancel' }, { label: 'Continue', primary: true, onClick: () => { done = true; resolve(sel.value); } }] }); });
  }
  const afterPeopleFix = async () => { await PZCVision.syncPeople(settings().visionStrict); location.hash = '#/people'; if (S.view === 'people') renderPeople(); };
  async function movePerson(ids) {
    if (!ids.length) return PZC.toast('Select photos first.');
    const to = await pickPerson('Move to another person', 'The selected photos will show under the person you choose.', S.only && S.only.key); if (!to) return;
    await PZCVision.moveFiles(ids, S.only.key, to); PZC.toast('Moved', 'ok'); await afterPeopleFix();
  }
  async function notThem(ids) {
    if (!ids.length) return PZC.toast('Select photos first.');
    if (!(await PZC.confirm('Remove ' + plural(ids.length, 'photo') + ' from this person? The photos themselves are not deleted.', { title: 'Not this person?', ok: 'Remove' }))) return;
    await PZCVision.dropFiles(ids, S.only.key); PZC.toast('Removed', 'ok'); await afterPeopleFix();
  }
  async function mergeInto(p) {
    const to = await pickPerson('Merge with another person', 'Use this when two people are really the same person.', p.key); if (!to) return;
    await PZCVision.mergePeople(p.key, to); PZC.toast('Merged', 'ok'); await PZCVision.syncPeople(settings().visionStrict); renderPeople();
  }

  /* =========================================================== Cloud PIN lock */
  async function lockGate() {
    let s; try { s = await PZC.api('pin.php', { method: 'GET' }); } catch (_) { return; }
    S.lockMin = s.auto_lock || 0;
    if (!s.enabled || s.unlocked) return;
    await new Promise((resolve) => {
      const len = s.len || 0;                                   // 0 = older PIN of unknown length: shows an Unlock button instead
      let val = '', busy = false;
      const dots = h('div', { class: 'pzc-lk-dots', 'aria-hidden': 'true' }), err = h('p', { class: 'pzc-lk-err', role: 'alert' }), box = h('div', { class: 'pzc-lock' });
      const drawDots = () => dots.replaceChildren(...Array.from({ length: len || Math.max(4, val.length) }, (_, i) => h('i', { class: i < val.length ? 'on' : '' })));
      const submit = async () => {
        if (busy || val.length < 4) return; busy = true;
        try { await PZC.api('pin.php', { body: { action: 'verify', pin: val } }); box.classList.add('out'); setTimeout(() => { box.remove(); resolve(); }, 220); }
        catch (e) { err.textContent = e.message; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); val = ''; drawDots(); busy = false; }
      };
      const press = (d) => { if (busy) return; err.textContent = ''; if (d === 'x') val = val.slice(0, -1); else if (val.length < 6 && (!len || val.length < len)) val += d; drawDots(); if (len && val.length === len) submit(); };
      const key = (t, d, cls) => h('button', { type: 'button', class: 'pzc-lk-key' + (cls ? ' ' + cls : ''), 'aria-label': d === 'x' ? 'Delete' : t, onclick: () => press(d) }, t);
      const pad = h('div', { class: 'pzc-lk-pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => key(n, n)), h('span'), key('0', '0'), key('Delete', 'x', 'small'));
      window.addEventListener('keydown', function onKey(e) { if (!box.isConnected) return window.removeEventListener('keydown', onKey); if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('x'); else if (e.key === 'Enter') submit(); });
      box.append(h('div', { class: 'pzc-lock-card' }, h('div', { class: 'pzc-lk-logo', text: 'PhotoZone Cloud' }), h('h2', { text: 'Enter your PIN' }), dots, err, pad, len ? null : h('button', { type: 'button', class: 'pzc-btn pzc-btn-primary', style: 'width:100%;margin-top:8px', text: 'Unlock', onclick: submit })));
      drawDots(); document.body.append(box);
    });
  }
  function startIdleLock() {
    if (!S.lockMin) return;
    let t; const arm = () => { clearTimeout(t); t = setTimeout(async () => { try { await PZC.api('pin.php', { body: { action: 'lock' } }); } catch (_) { } location.reload(); }, S.lockMin * 60000); };
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) => window.addEventListener(ev, arm, { passive: true })); arm();
  }
  function pinDialog(enabled) {
    const cur = h('input', { class: 'pzc-input', type: 'password', inputmode: 'numeric', maxlength: '6', placeholder: 'Current PIN' }), n1 = h('input', { class: 'pzc-input', type: 'password', inputmode: 'numeric', maxlength: '6', placeholder: 'New PIN (4 or 6 digits)' }), n2 = h('input', { class: 'pzc-input', type: 'password', inputmode: 'numeric', maxlength: '6', placeholder: 'Repeat new PIN' });
    PZC.modal({
      title: enabled ? 'Change PIN' : 'Set a PIN', body: h('div', null, enabled ? cur : null, n1, n2, h('p', { class: 'pzc-hint', text: 'Anyone who opens Cloud on this account will need this PIN. If you forget it, contact support.' })),
      actions: [{ label: 'Cancel' }, { label: 'Save', primary: true, onClick: async () => { if (!/^(\d{4}|\d{6})$/.test(n1.value)) throw new Error('Use exactly 4 or 6 digits.'); if (n1.value !== n2.value) throw new Error('The two PINs do not match.'); await PZC.api('pin.php', { body: { action: 'set', pin: n1.value, current: cur.value } }); PZC.toast('PIN saved', 'ok'); renderSettings(); } }]
    });
  }
  function removePinDialog() {
    const cur = h('input', { class: 'pzc-input', type: 'password', inputmode: 'numeric', maxlength: '6', placeholder: 'Current PIN' });
    PZC.modal({ title: 'Turn off PIN lock', body: h('div', null, cur), actions: [{ label: 'Cancel' }, { label: 'Turn off', primary: true, onClick: async () => { await PZC.api('pin.php', { body: { action: 'remove', current: cur.value } }); PZC.toast('PIN lock is off', 'ok'); renderSettings(); } }] });
  }
  function securityCard(row, select) {
    const status = h('small', { text: 'Checking…' }), box = h('div', { class: 'pzc-row' }), auto = h('select', { class: 'pzc-select' }, [[0, 'Never'], [5, 'After 5 minutes'], [15, 'After 15 minutes'], [30, 'After 30 minutes'], [60, 'After 1 hour']].map(([v, t]) => h('option', { value: v, text: t })));
    PZC.api('pin.php', { method: 'GET' }).then((s) => {
      status.textContent = s.enabled ? 'PIN lock is on' : 'PIN lock is off'; auto.value = String(s.auto_lock || 0); auto.disabled = !s.enabled;
      box.replaceChildren(h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: s.enabled ? 'Change PIN' : 'Set a PIN', onclick: () => pinDialog(s.enabled) }),
        ...(s.enabled ? [h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Lock now', onclick: act(async () => { await PZC.api('pin.php', { body: { action: 'lock' } }); location.reload(); }) }), h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-danger', text: 'Turn off', onclick: removePinDialog })] : []));
    }).catch(() => { status.textContent = ''; });
    auto.addEventListener('change', act(async () => { await PZC.api('pin.php', { body: { action: 'autolock', minutes: +auto.value } }); PZC.toast('Saved', 'ok'); }));
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Lock' }), row('PIN lock', null, h('div', null, status, box)), row('Lock when idle', null, auto));
  }
  function storageCard(row) {
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Storage' }),
      row('Recount my storage', 'Use this if the number in the sidebar looks wrong.', h('button', {
        class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Recount', onclick: act(async () => {
          const r = await PZC.api('storage-recount.php', { body: {} });
          if (r.skipped) return PZC.toast('Please wait a minute and try again.');
          await loadQuota(); PZC.toast(r.changed ? 'Fixed: ' + PZC.fmtBytes(r.before) + ' → ' + PZC.fmtBytes(r.used) : 'Your storage count is correct (' + PZC.fmtBytes(r.used) + ')', 'ok');
        })
      })));
  }
  function reviewCard(row, select) { return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Quick review' }), row('How often', 'A short check for duplicates and people. Off by default, because it can slow down weaker devices.', select(settings(), 'review', [['always', 'Every time I open Cloud'], ['twice_daily', 'Twice a day'], ['daily', 'Once a day'], ['twice_weekly', 'Twice a week'], ['weekly', 'Once a week'], ['monthly', 'Once a month'], ['off', 'Never']])), row('Show it now', null, h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Open quick review', onclick: act(() => dailyReview(true)) }))); }

  /* =========================================================== quick review (duplicates + people), at most once a day */
  async function dailyReview(force) {
    const st = settings();
    if (!force) {
      if (st.review === 'off' || document.querySelector('.pzc-modal-back')) return;
      const gap = ({ always: 0, twice_daily: 12 * 36e5, daily: 20 * 36e5, twice_weekly: 84 * 36e5, weekly: 6 * 864e5, monthly: 28 * 864e5 })[st.review]; if (Date.now() - (+localStorage.getItem('pzc_review_ts') || 0) < (gap === undefined ? 20 * 36e5 : gap)) return;
    }
    let dup = 0, pairs = [], unnamed = [];
    try { dup = (await PZC.api('duplicates.php', { method: 'GET', query: { mode: 'groups', distance: 4 } })).total_groups; } catch (_) { }
    if (st.vision && PZCVision.supported()) { try { pairs = await PZCVision.suggestMerges(st.visionStrict, 3); unnamed = (await PZCVision.summary()).people.filter((p) => !p.name).slice(0, 3); } catch (_) { } }
    localStorage.setItem('pzc_review_ts', String(Date.now()));
    if (!dup && !pairs.length && !unnamed.length) { if (force) PZC.toast('Nothing to review right now.'); return; }
    const urls = {}, need = [...new Set(pairs.flatMap((x) => [x.a.rep.fid, x.b.rep.fid]))];
    if (need.length) { try { (await PZC.api('download.php', { body: { file_ids: need, mode: 'preview' } })).items.forEach((x) => { urls[x.id] = x.url; }); } catch (_) { } }
    const face = (url, box) => { const i = h('img', { class: 'pzc-pimg', alt: '' }); if (url && box) PZCVision.crop(url, box).then((d) => { i.src = d; }).catch(() => { }); return i; };
    const body = h('div', { class: 'pzc-review' }), names = [];
    if (dup) body.append(h('div', { class: 'pzc-rv-row' }, h('span', { text: plural(dup, 'group') + ' of look-alike photos' }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Review', onclick: () => { document.querySelectorAll('.pzc-modal-back').forEach((m) => m.remove()); location.hash = '#/duplicates'; } })));
    pairs.forEach((x) => {
      const row = h('div', { class: 'pzc-rv-row' }); row.append(face(urls[x.a.rep.fid], x.a.rep.b), face(urls[x.b.rep.fid], x.b.rep.b), h('span', { text: 'Same person?' }),
        h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Yes', onclick: act(async () => { await PZCVision.answerSame(x.a, x.b, true); row.remove(); }) }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'No', onclick: act(async () => { await PZCVision.answerSame(x.a, x.b, false); row.remove(); }) })); body.append(row);
    });
    unnamed.forEach((p) => { const inp = h('input', { class: 'pzc-input', maxlength: '60', placeholder: 'Who is this?' }); names.push([p, inp]); const row = h('div', { class: 'pzc-rv-row' }, face(p.url, p.box), inp); body.append(row); });
    PZC.modal({
      title: 'Quick review', body, actions: [{ label: 'Don’t show again', onClick: () => { st.review = 'off'; savePrefs(); } }, {
        label: 'Done', primary: true, onClick: async () => {
          for (const [p, inp] of names) if (inp.value.trim()) { await PZC.api('vision.php', { body: { action: 'rename', person_id: p.id, name: inp.value.trim() } }); await PZCVision.setName(p.key, inp.value.trim()); }
          if (pairs.length) { try { await PZCVision.syncPeople(st.visionStrict); } catch (_) { } }
        }
      }]
    });
  }

  /* =========================================================== duplicates: fingerprints from the full-size photo */
  async function hashBitmap(bmp) {
    const grab = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, hh); return x.getImageData(0, 0, w, hh).data; };
    const bits = (d, w, hh) => { const g = (px, py) => { const i = (py * w + px) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; }; let hex = '', nib = 0, n = 0; for (let r = 0; r < hh; r++) for (let c = 0; c < w - 1; c++) { nib = (nib << 1) | (g(c, r) > g(c + 1, r) ? 1 : 0); if (++n === 4) { hex += nib.toString(16); nib = 0; n = 0; } } return hex; };
    return { phash: bits(grab(9, 8), 9, 8), phash2: bits(grab(17, 16), 17, 16) };
  }
  async function scanHashes(progress) {
    let after = 0, done = 0;
    for (; ;) {
      const r = await PZC.api('duplicates.php', { method: 'GET', query: { mode: 'missing', after } });
      if (!r.items.length) break;
      const out = [];
      for (let i = 0; i < r.items.length; i += 4) {
        await Promise.all(r.items.slice(i, i + 4).map(async (it) => {
          after = Math.max(after, it.id);
          try {
            const res = await fetch(it.url);
            if (res.ok) {
              let bmp = await createImageBitmap(await res.blob()); const sc = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
              if (sc < 1) { const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close(); bmp = await createImageBitmap(c); }
              const hh = await hashBitmap(bmp); if (bmp.close) bmp.close(); out.push({ id: it.id, phash: hh.phash, phash2: hh.phash2 });
            }
          } catch (_) { }
          done++; progress(done, r.remaining);
        }));
      }
      if (out.length) await PZC.api('duplicates.php', { body: { action: 'hashes', items: out } });
    }
  }

  /* =========================================================== delete animation: the tile turns to dust and drifts away */
  function snapAway(ids) {
    if (ids.length > 10 || settings().motion === 'reduced' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return Promise.resolve();
    const tiles = ids.map((id) => S.tiles.get(id)).filter((t) => t && t.isConnected).slice(0, 10), parts = [];
    const cv = document.createElement('canvas'), W = (cv.width = innerWidth), H = (cv.height = innerHeight);
    cv.style.cssText = 'position:fixed;inset:0;z-index:3000;pointer-events:none'; const x = cv.getContext('2d');
    for (const t of tiles) {
      const r = t.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || r.width < 20) continue;
      const src = document.createElement('canvas'); src.width = Math.round(r.width); src.height = Math.round(r.height); const sx = src.getContext('2d'), img = t.querySelector('img');
      try { if (img && img.complete && img.naturalWidth) sx.drawImage(img, 0, 0, src.width, src.height); else { sx.fillStyle = '#9aa0ae'; sx.fillRect(0, 0, src.width, src.height); } } catch (_) { sx.fillStyle = '#9aa0ae'; sx.fillRect(0, 0, src.width, src.height); }
      const cs = Math.max(6, Math.round(r.width / 22));
      for (let py = 0; py < src.height; py += cs) for (let px = 0; px < src.width; px += cs) parts.push({ src, sx: px, sy: py, cs, x: r.left + px, y: r.top + py, delay: (px / src.width) * 380 + Math.random() * 220, vx: 30 + Math.random() * 90, vy: -50 - Math.random() * 120, rot: (Math.random() - 0.5) * 6 });
      t.style.visibility = 'hidden';
    }
    if (!parts.length) return Promise.resolve();
    document.body.append(cv);
    return new Promise((done) => {
      const t0 = performance.now(), life = 760;
      const frame = (now) => {
        const t = now - t0; x.clearRect(0, 0, W, H); let alive = false;
        for (const p of parts) {
          const k = (t - p.delay) / life; if (k >= 1) continue; alive = true;
          if (k <= 0) { x.drawImage(p.src, p.sx, p.sy, p.cs, p.cs, p.x, p.y, p.cs, p.cs); continue; }
          const e = k * k, s = p.cs * (1 - 0.5 * k);
          x.save(); x.globalAlpha = 1 - e; x.translate(p.x + p.vx * e + s / 2, p.y + p.vy * e + s / 2); x.rotate(p.rot * k); x.drawImage(p.src, p.sx, p.sy, p.cs, p.cs, -s / 2, -s / 2, s, s); x.restore();
        }
        if (alive && t < 1500) requestAnimationFrame(frame); else { cv.remove(); done(); }
      };
      requestAnimationFrame(frame);
    });
  }

  /* =========================================================== PhotoZone Codespace (htdocs): files that link to each other, live preview */
  const CS_TEMPLATES = {
    html: ['index.html', '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My page</title>\n  <style>\n    body {\n      font-family: system-ui, sans-serif;\n      margin: 40px auto;\n      max-width: 640px;\n      padding: 0 16px;\n      line-height: 1.6;\n    }\n    h1 { color: #2855a0; }\n  </style>\n</head>\n<body>\n  <h1>Hello</h1>\n  <p>Write your page here. CSS and JavaScript can stay in this one file.</p>\n  <script>\n    console.log(\'The page is running\');\n  </script>\n</body>\n</html>\n'],
    css: ['style.css', 'body {\n  font-family: system-ui, sans-serif;\n  margin: 40px auto;\n  max-width: 640px;\n  line-height: 1.6;\n}\n\nh1 { color: #2855a0; }\n'],
    js: ['app.js', "// Runs on the page that links to this file.\nconsole.log('app.js is running');\ndocument.querySelector('h1')?.addEventListener('click', () => alert('Hello!'));\n"],
    md: ['notes.md', '# Notes\n\nWrite here.\n'], blank: ['untitled.txt', '']
  };
  window.PZCCode = {
    base: null,                                   // folder (inside htdocs) of the file being edited; null = ordinary Cloud file
    norm(u) {                                     // "/css/a.css" -> "css/a.css" · "../js/a.js" from "pages" -> "js/a.js" · web addresses stay as they are
      const p = String(u || '').split(/[?#]/)[0]; if (!p || /^([a-z][a-z0-9+.-]*:)?\/\//i.test(p) || /^(data|blob|mailto|tel|javascript):/i.test(p) || p.startsWith('#')) return null;
      const parts = (p.startsWith('/') ? p.replace(/^\/(htdocs\/)?/, '') : ((this.base ? this.base + '/' : '') + p)).split('/'), out = [];
      for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
      return out.join('/');
    },
    async inline(doc) {                           // swaps local references for the real files from htdocs
      const want = [];
      const grab = (sel, attr, kind) => [...doc.querySelectorAll(sel)].forEach((n) => { const p = this.norm(n.getAttribute(attr)); if (p) want.push({ n, p, kind, attr }); });
      grab('link[rel~="stylesheet"][href]', 'href', 'css'); grab('script[src]', 'src', 'js'); grab('img[src], source[src], video[src], audio[src]', 'src', 'media'); grab('link[rel~="icon"][href]', 'href', 'media');
      if (!want.length) return;
      const paths = [...new Set(want.map((w) => w.p))].slice(0, 40), missing = [], texts = {};
      const r = await PZC.api('codespace.php', { method: 'GET', query: { mode: 'resolve', paths: paths.join('|') } });
      await Promise.all(paths.map(async (p) => { const it = r.items[p]; if (!it) { missing.push('/' + p); return; } if (/\.(css|js|mjs)$/i.test(p) && it.size < 2e6) { try { texts[p] = await (await fetch(it.url)).text(); } catch (_) { } } }));
      for (const w of want) {
        const it = r.items[w.p]; if (!it) continue;
        if (w.kind === 'css' && texts[w.p] !== undefined) { const s = doc.createElement('style'); s.textContent = texts[w.p]; w.n.replaceWith(s); }
        else if (w.kind === 'js' && texts[w.p] !== undefined) { const s = doc.createElement('script'); s.textContent = texts[w.p].replace(/<\/script/gi, '<\\/script'); w.n.replaceWith(s); }
        else if (w.kind === 'media') w.n.setAttribute(w.attr, it.url);
      }
      if (missing.length && doc.body) { const d = doc.createElement('div'); d.setAttribute('style', 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;padding:8px 12px;border-radius:8px;background:#fff4f2;color:#9b1c1c;font:12px system-ui;box-shadow:0 2px 10px #0003'); d.textContent = 'Not found in your htdocs folder: ' + missing.join(', '); doc.body.append(d); }
    }
  };
  const renderCodespace = act(async () => {                       // #/codespace is the overview; #/codespace/editor is the editor (codespace.js)
    const tok = S.token, editor = /^#\/codespace\/editor/.test(location.hash);
    if (!window.PZCCodespace) return PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Codespace' }), h('p', { text: 'The editor did not load. Reload the page.' })));
    if (editor) { const ready = await window.PZCCodespace.open(); if (tok === S.token && !ready) location.hash = '#/codespace'; return; }
    PZC.csGrant = null;                                            // the overview is always your own project
    const t = await PZC.api('codespace.php', { method: 'GET', query: { mode: 'tree' } });
    if (tok !== S.token) return;
    if (t.exists === false) return PZC.fill(el.content, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Codespace' }), h('p', { text: 'Build web pages with HTML, CSS and JavaScript.' }),
      h('button', {
        class: 'pzc-btn pzc-btn-primary', text: 'Create workspace', onclick: act(async (e) => {
          e.target.disabled = true; e.target.textContent = 'Setting up…';
          const ids = await PZC.api('codespace.php', { body: { action: 'init' } });
          await PZC.api('save-text.php', { body: { name: CS_TEMPLATES.html[0], content: CS_TEMPLATES.html[1], folder_id: ids.root } }).catch(() => { });
          renderCodespace();
        })
      })));
    const sites = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'sites' } }).then((r) => r.sites || []).catch(() => []);
    if (tok !== S.token) return;
    const files = [...t.files].sort((a, b) => a.path.localeCompare(b.path)), total = files.reduce((n, f) => n + f.size, 0);
    const dirs = new Map([[t.root, ''], ...t.folders.map((f) => [f.id, f.path])]), mine = sites.filter((s) => dirs.has(s.folder_id));
    const kinds = {}; files.forEach((f) => { const k = f.path.includes('.') ? f.path.split('.').pop().toLowerCase() : 'other'; kinds[k] = kinds[k] || { n: 0, size: 0 }; kinds[k].n++; kinds[k].size += f.size; });
    const edit = (path) => { if (path) window.PZCCodespace.want(path); location.hash = '#/codespace/editor'; };
    const table = (heads, rows) => h('div', { class: 'pzc-table-wrap' }, h('table', { class: 'pzc-table' }, h('thead', null, h('tr', null, ...heads.map((x) => h('th', { text: x })))), h('tbody', null, ...rows)));
    PZC.fill(el.content,
      h('div', { class: 'pzc-gal-bar' }, h('div', null, h('div', { class: 'pzc-title', text: 'Codespace' }), h('small', { class: 'pzc-hint', text: 'Your htdocs folder' })),
        h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Open code editor', onclick: () => edit() }), h('button', { class: 'pzc-btn', text: 'Download .zip', onclick: act(() => window.PZCCodespace.download()) }))),
      h('div', { class: 'pzc-kpis' }, kpi('Files', String(files.length)), kpi('Folders', String(t.folders.length)), kpi('Total size', PZC.fmtBytes(total)), kpi('Websites from here', String(mine.length))),
      mine.length ? h('h4', { text: 'Websites', style: 'margin:22px 0 8px' }) : null,
      mine.length ? table(['Website', 'Folder', 'Status', ''], mine.map((s) => h('tr', null, h('td', { text: s.slug }), h('td', { text: 'htdocs' + (dirs.get(s.folder_id) ? '/' + dirs.get(s.folder_id) : '') }), h('td', { text: s.status === 'live' ? 'Live' : s.status === 'pending' ? 'Waiting for approval' : s.status.charAt(0).toUpperCase() + s.status.slice(1) }),
        h('td', null, h('button', { class: 'pzc-link-btn', text: 'Manage', onclick: () => { location.hash = '#/hosting/websites/' + s.id; } }))))) : null,
      files.length ? h('h4', { text: 'File types', style: 'margin:22px 0 8px' }) : null,
      files.length ? table(['Type', 'Files', 'Size'], Object.entries(kinds).sort((a, b) => b[1].size - a[1].size).map(([k, v]) => h('tr', null, h('td', { text: k.toUpperCase() }), h('td', { text: String(v.n) }), h('td', { text: PZC.fmtBytes(v.size) })))) : null,
      h('h4', { text: 'Files', style: 'margin:22px 0 8px' }),
      files.length ? table(['Name', 'Size'], files.slice(0, 500).map((f) => h('tr', null, h('td', { style: 'overflow-wrap:anywhere' }, h('button', { class: 'pzc-link-btn', text: f.path, onclick: () => edit(f.path) })), h('td', { text: PZC.fmtBytes(f.size), style: 'white-space:nowrap' })))) : h('p', { class: 'pzc-hint', text: 'No files yet. Open the code editor to create one.' }),
      files.length > 500 ? h('p', { class: 'pzc-hint', text: '* Showing the first 500 files. The editor shows all of them.' }) : null);
  });

  /* =========================================================== motion: files glide into place, uploads fly into the grid */
  function flip(change) {
    if (settings().motion === 'reduced') return change();
    const vh = innerHeight, tiles = [...document.querySelectorAll('.pzc-tile')].filter((t) => { const r = t.getBoundingClientRect(); return r.bottom > -200 && r.top < vh + 200; }).slice(0, 500);
    const first = tiles.map((t) => [t, t.getBoundingClientRect()]);
    change();
    requestAnimationFrame(() => {
      for (const [t, a] of first) {
        if (!t.isConnected) continue; const b = t.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) t.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    });
  }
  const flyQ = []; let flyTimer = 0;
  function flyThumb(from) {
    if (settings().motion === 'reduced') return;
    if (flyQ.length < 12) flyQ.push(from);
    if (!flyTimer) flyTimer = setInterval(() => { const f = flyQ.shift(); if (!f) { clearInterval(flyTimer); flyTimer = 0; return; } flyOne(f); }, 230);
  }
  function flyOne(from) {
    const img = from.querySelector('img'), a = from.getBoundingClientRect(); if (!img || !a.width || a.bottom < 0 || a.top > innerHeight) return;
    const dest = (document.querySelector('.pzc-tile') || el.content).getBoundingClientRect(), c = document.createElement('img'), tx = dest.left + dest.width / 2 - (a.left + a.width / 2), ty = dest.top + dest.height / 2 - (a.top + a.height / 2);
    c.src = img.src; c.alt = ''; c.style.cssText = 'position:fixed;left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px;object-fit:cover;border-radius:12px;z-index:3000;pointer-events:none;box-shadow:0 12px 32px rgba(0,0,0,.3);will-change:transform,opacity';
    document.body.append(c);
    c.animate([{ transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 }, { transform: 'translate(' + tx * 0.5 + 'px,' + (ty * 0.5 - 90) + 'px) scale(1.1) rotate(-5deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.45) rotate(0)', opacity: 0.1 }], { duration: 520, easing: 'cubic-bezier(.35,.6,.25,1)' }).onfinish = () => {
      c.remove(); const ring = document.createElement('i'); ring.style.cssText = 'position:fixed;left:' + (dest.left + dest.width / 2 - 24) + 'px;top:' + (dest.top + dest.height / 2 - 24) + 'px;width:48px;height:48px;border-radius:50%;border:2px solid var(--accent);z-index:3000;pointer-events:none';
      document.body.append(ring); ring.animate([{ transform: 'scale(.4)', opacity: 0.7 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => ring.remove();
    };
  }

  /* =========================================================== settings: general, archive, import / export */
  function generalCard(row, select, toggle) {
    const st = settings();
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'General' }),
      row('Open Cloud on', null, select(st, 'startPage', [['photos', 'Photos'], ['folders', 'Folders'], ['favorites', 'Favorites'], ['shares', 'Shared'], ['codespace', 'Codespace']])),
      row('Show newest first', 'How new photos are ordered by default.', select(prefs, 'sort', [['added', 'Date added'], ['taken', 'Date taken'], ['name', 'Name'], ['size', 'Size']])),
      row('Enable PhotoZone Hosting', 'Public links, folders and analytics. Details: photozonegraphy.com/pricing/hosting', st.showHosting
        ? h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Turn off', onclick: act(async () => { if (await PZC.confirm('This turns off every public link and hides Hosting. You can turn it on again later.', { title: 'Turn off Hosting?', ok: 'Turn off' })) { await PZC.api('hosting.php', { body: { action: 'pause_all' } }); st.showHosting = false; savePrefs(); applyAppearance(); route(); } }) })
        : h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Turn on', onclick: act(async () => { if (await hostEnsure()) { st.showHosting = true; savePrefs(); applyAppearance(); route(); } }) })),
      window.PZCPwa && !PZCPwa.installed() ? row('Install as app', 'Open Cloud from your home screen or desktop.', h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Install', onclick: act(() => PZCPwa.install()) })) : null,
      row('Activity', 'Uploads, imports, exports and hosting changes.', h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Open activity', onclick: () => { location.hash = '#/activity'; } })),
      row('Archive', 'Items you moved out of your timeline.', h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Open archive', onclick: () => { location.hash = '#/archive'; } })),
      row('Import and export', 'Move files in from, or out to, this device, Google Drive, Google Photos and Dropbox.', h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Import', onclick: () => PZCIntegrations.hub('import') }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Export', onclick: () => PZCIntegrations.hub('export') }))));
  }
  /* =========================================================== import everything from this device (photos, videos, whole folders) */
  const impDb = () => new Promise((res, rej) => { const r = indexedDB.open('pzc_import', 1); r.onupgradeneeded = () => r.result.createObjectStore('seen'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const fkey = (f) => (f._relPath || f.name) + '|' + f.size + '|' + f.lastModified;
  window.PZCImportDevice = () => importDevice();
  async function importDevice() {
    const known = new Set();
    try { const db = await impDb(); await new Promise((ok) => { const q = db.transaction('seen').objectStore('seen').getAllKeys(); q.onsuccess = () => { q.result.forEach((k) => known.add(k)); ok(); }; q.onerror = ok; }); } catch (_) { }
    const run = async (files) => {
      const media = files.filter((f) => /^(image|video)\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|tiff?|mp4|mov|m4v|webm|3gp|cr2|cr3|nef|arw|dng|orf|raf|rw2)$/i.test(f.name));
      const fresh = media.filter((f) => !known.has(fkey(f)));
      if (!fresh.length) return PZC.toast(media.length ? 'Everything you picked was already imported.' : 'No photos or videos found.');
      let fid = null; try { fid = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths: ['Imported from device'] } })).map['Imported from device']; } catch (_) { }
      try { const db = await impDb(), tx = db.transaction('seen', 'readwrite'); fresh.forEach((f) => tx.objectStore('seen').put(1, fkey(f))); } catch (_) { }
      await U.enqueue(fresh, fid); PZC.toast(plural(fresh.length, 'file') + ' added to your uploads' + (media.length > fresh.length ? ' (' + (media.length - fresh.length) + ' already imported were skipped)' : ''), 'ok');
    };
    const walk = async (dirHandle, base, out) => { for await (const [name, h2] of dirHandle.entries()) { if (h2.kind === 'file') { const f = await h2.getFile(); f._relPath = base + name; out.push(f); } else await walk(h2, base + name + '/', out); } };
    const picker = h('input', { type: 'file', multiple: true, accept: 'image/*,video/*', hidden: true }), dirPicker = h('input', { type: 'file', multiple: true, hidden: true });
    dirPicker.setAttribute('webkitdirectory', ''); document.body.append(picker, dirPicker);
    picker.addEventListener('change', () => { run([...picker.files]); picker.remove(); }); dirPicker.addEventListener('change', () => { const l = [...dirPicker.files]; l.forEach((f) => { f._relPath = f.webkitRelativePath || f.name; }); run(l); dirPicker.remove(); });
    PZC.modal({
      title: 'Import from this device', body: h('div', { class: 'pzs-m' }, h('p', { class: 'pzc-hint', text: 'Your browser asks permission to read the photos you choose. Files already imported before are skipped.' }),
        h('button', { class: 'pzc-btn pzc-btn-primary', style: 'width:100%', text: 'Choose photos and videos', onclick: () => picker.click() }),
        h('button', { class: 'pzc-btn', style: 'width:100%;margin-top:8px', text: 'Choose a folder', onclick: async () => { if (window.showDirectoryPicker) { try { const d = await window.showDirectoryPicker({ mode: 'read' }), out = []; await walk(d, '', out); run(out); } catch (_) { } } else dirPicker.click(); } }),
        h('p', { class: 'pzc-hint', text: 'On a phone, select as many photos as you like in the picker, then keep this page open while they upload.' })), actions: [{ label: 'Close' }]
    });
  }
  const levelModels = (l) => l === 'fast' ? { centernet: true, nanodet: false, faceapi: false } : l === 'balanced' ? { centernet: true, nanodet: false, faceapi: true } : { centernet: true, nanodet: true, faceapi: true };

  /* =========================================================== hosting: public links, optimization and analytics */
  const abbr = (n) => { n = +n || 0; if (n < 1000) return String(n); for (const [s, v] of [['B', 1e9], ['M', 1e6], ['k', 1e3]]) if (n >= v) { const x = n / v; return (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10) + s; } return String(n); };
  const chg = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  const RN = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch (_) { return null; } })();
  const cname = (c) => { if (c === '--') return 'Unknown'; try { return RN ? RN.of(c) : c; } catch (_) { return c; } };
  const GEO = {}; 'US:39,-98;CA:56,-106;MX:23,-102;BR:-10,-52;AR:-34,-64;CL:-30,-71;CO:4,-72;PE:-9,-75;VE:7,-66;GB:54,-2;IE:53,-8;FR:46,2;DE:51,10;ES:40,-4;PT:39,-8;IT:42,12;NL:52,5;BE:50,4;CH:47,8;AT:47,14;SE:62,15;NO:61,9;DK:56,10;FI:64,26;PL:52,19;CZ:50,15;RO:46,25;HU:47,19;GR:39,22;TR:39,35;UA:49,32;RU:61,100;BY:53,28;EG:27,30;ZA:-29,24;NG:9,8;KE:0,38;ET:9,40;MA:32,-6;DZ:28,3;GH:8,-1;TZ:-6,35;SA:24,45;AE:24,54;IL:31,35;IR:32,53;IQ:33,44;PK:30,70;IN:21,78;BD:24,90;LK:8,81;NP:28,84;CN:35,104;JP:36,138;KR:36,128;TW:24,121;HK:22,114;TH:15,101;VN:16,108;MY:4,102;SG:1,104;ID:-2,118;PH:12,122;AU:-25,134;NZ:-41,174;KZ:48,67;UZ:41,64;AF:34,66;MM:21,96;KH:12,105'.split(';').forEach((x) => { const [c, p] = x.split(':'); GEO[c] = p.split(',').map(Number); });
  const box = (html, cls) => { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = html; return d; };
  const lineSvg = (v, color) => { const W = 600, H = 140, m = Math.max(1, ...v), p = v.map((x, i) => [(i / Math.max(1, v.length - 1)) * W, H - 6 - (x / m) * (H - 16)]), d = 'M' + p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' L'); return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="pzc-chart"><path d="' + d + ' L' + W + ',' + H + ' L0,' + H + ' Z" fill="' + color + '" opacity=".13"/><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'; };
  const barSvg = (v, color) => { const W = 600, H = 100, m = Math.max(1, ...v), w = W / Math.max(1, v.length); return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="pzc-chart">' + v.map((x, i) => '<rect x="' + (i * w + 1) + '" y="' + (H - (x / m) * (H - 6)) + '" width="' + Math.max(1, w - 2) + '" height="' + (x / m) * (H - 6) + '" rx="2" fill="' + color + '" opacity=".85"/>').join('') + '</svg>'; };
  const stackBar = (parts) => '<div class="pzc-stack">' + parts.map(([l, v, c]) => '<i style="flex:' + (v || 0.0001) + ';background:' + c + '" title="' + l + ': ' + abbr(v) + '"></i>').join('') + '</div><div class="pzc-legend">' + parts.map(([l, v, c]) => '<span><i style="background:' + c + '"></i>' + l + ' ' + abbr(v) + '</span>').join('') + '</div>';
  const geoMap = (rows) => {
    const m = Math.max(1, ...rows.map((r) => +r.views)); let g = ''; for (let x = 0; x <= 360; x += 30) g += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="180"/>'; for (let y = 0; y <= 180; y += 30) g += '<line x1="0" y1="' + y + '" x2="360" y2="' + y + '"/>';
    const dots = rows.filter((r) => GEO[r.cc]).map((r) => { const [la, lo] = GEO[r.cc], rad = 2.5 + Math.sqrt(r.views / m) * 11; return '<circle cx="' + (lo + 180) + '" cy="' + (90 - la) + '" r="' + rad.toFixed(1) + '" fill="var(--accent)" fill-opacity=".45" stroke="var(--accent)"><title>' + cname(r.cc) + ': ' + abbr(r.views) + ' views</title></circle>'; }).join('');
    return '<svg viewBox="0 0 360 180" class="pzc-geo"><g stroke="currentColor" stroke-opacity=".1" stroke-width=".4">' + g + '</g>' + dots + '</svg>';
  };
  const GEO_KEY = 'pzc_geo_coords_v1', GEO_ALIAS = { US: 'United States', GB: 'United Kingdom', CZ: 'Czech Republic', CI: 'Ivory Coast', CD: 'DR Congo', CG: 'Republic of the Congo', MK: 'North Macedonia', TL: 'Timor-Leste', CV: 'Cape Verde', SZ: 'Eswatini', MM: 'Myanmar', RU: 'Russia', KR: 'South Korea', KP: 'North Korea', LA: 'Laos', SY: 'Syria', IR: 'Iran', BO: 'Bolivia', VE: 'Venezuela', TZ: 'Tanzania', MD: 'Moldova', BN: 'Brunei', FM: 'Micronesia', ST: 'Sao Tome and Principe', TR: 'Turkey', VN: 'Vietnam' };
  const normC = (v) => String(v).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  async function geoCoords() { try { const c = JSON.parse(localStorage.getItem(GEO_KEY) || 'null'); if (c && Date.now() - c.t < 7 * 864e5) return c.d; } catch (_) { } const d = await (await fetch('https://cdn.photozonegraphy.com/data/country_coordinates.json')).json(); try { localStorage.setItem(GEO_KEY, JSON.stringify({ t: Date.now(), d })); } catch (_) { } return d; }
  let mapLibP = null; const loadMapLib = () => (window.maplibregl ? Promise.resolve() : (mapLibP = mapLibP || new Promise((res, rej) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css'; document.head.append(l); const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js'; sc.onload = res; sc.onerror = () => rej(new Error('map library blocked')); document.head.append(sc); })));
  let GL = null;                                                              // ONE live map for the whole session: it is moved between screens, never rebuilt
  function geoLive(rows) {
    if (!GL) { GL = { node: h('div', { class: 'pzc-geo-live' }), map: null, ready: false, rows: [] }; GL.node.append(box(geoMap(rows), 'pzc-geowrap')); geoInit(); }
    GL.rows = rows; if (GL.ready) geoPaint(); setTimeout(() => { if (GL.map) GL.map.resize(); }, 60); return GL.node;
  }
  async function geoInit() {
    try {
      await loadMapLib(); GL.coords = await geoCoords(); const lk = {}; Object.keys(GL.coords).forEach((k) => { lk[normC(k)] = GL.coords[k]; });
      const RNm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch (_) { return null; } })();
      GL.where = (cc) => lk[normC(GEO_ALIAS[cc] || (RNm ? RNm.of(cc) : cc))] || null;
      const m = GL.map = new maplibregl.Map({ container: GL.node, style: 'https://tiles.openfreemap.org/styles/liberty', center: [15, 22], zoom: 1.15, attributionControl: { compact: true }, cooperativeGestures: true });
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right'); m.dragRotate.disable(); m.touchZoomRotate.disableRotation();
      m.on('load', () => {
        const old = GL.node.querySelector('.pzc-geowrap'); if (old) old.remove(); m.addSource('pz', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        m.addLayer({ id: 'pz-dots', type: 'circle', source: 'pz', paint: { 'circle-radius': ['get', 'r'], 'circle-color': '#2855a0', 'circle-opacity': 0.55, 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
        const pop = new maplibregl.Popup({ closeButton: false, offset: 10 }); m.on('mousemove', 'pz-dots', (e) => { const f = e.features[0]; m.getCanvas().style.cursor = 'pointer'; pop.setLngLat(f.geometry.coordinates).setHTML('<b>' + f.properties.name + '</b><br>' + abbr(+f.properties.views) + ' views · ' + PZC.fmtBytes(+f.properties.bytes)).addTo(m); }); m.on('mouseleave', 'pz-dots', () => { m.getCanvas().style.cursor = ''; pop.remove(); });
        GL.ready = true; geoPaint();
      });
    } catch (_) { /* the simple bubble map stays */ }
  }
  function geoPaint() {
    const max = Math.max(1, ...GL.rows.map((r) => +r.views)), fs = [];
    GL.rows.forEach((r) => { const p = GL.where(r.cc); if (p) fs.push({ type: 'Feature', properties: { name: cname(r.cc), views: +r.views, bytes: +r.bytes || 0, r: 5 + Math.sqrt((+r.views) / max) * 20 }, geometry: { type: 'Point', coordinates: [p[0], p[1]] } }); });
    const src = GL.map && GL.map.getSource('pz'); if (src) src.setData({ type: 'FeatureCollection', features: fs });
  }
  const dayVals = (series, n, key) => { const map = {}; series.forEach((r) => { map[r.day] = +r[key]; }); const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); out.push(map[k] || 0); } return out; };
  const kpi = (label, value, sub, ch) => h('div', { class: 'pzc-kpi' }, h('small', { text: label }), h('b', { text: value }), sub ? h('span', { text: sub }) : null, ch != null ? h('em', { class: ch >= 0 ? 'up' : 'down', text: (ch >= 0 ? '+' : '') + ch + '%' }) : null);
  const meter = (label, used, max, fmt) => { const pc = Math.min(100, max ? (used / max) * 100 : 0); return h('div', { class: 'pzc-meter' }, h('span', { text: label }), h('b', { text: fmt(used) + ' of ' + fmt(max) }), h('div', { class: 'pzc-bar' }, h('div', { class: 'pzc-bar-fill' + (pc > 85 ? ' warn' : ''), style: 'width:' + pc + '%' }))); };
  const topList = (rows, label, val) => h('div', { class: 'pzc-toplist' }, rows.length ? rows.map((r) => h('div', null, h('span', { text: label(r) }), h('b', { text: val(r) }))) : h('small', { text: 'Nothing yet' }));
  const ago = (ts) => { if (!ts) return 'never'; const m = Math.round((Date.now() / 1000 - ts) / 60); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const hbars = (rows, label, val, fmt) => { const m = Math.max(1, ...rows.map(val)); return h('div', { class: 'pzc-hbars' }, rows.length ? rows.map((r) => h('div', { class: 'pzc-hb' }, h('span', { class: 'pzc-hb-l', title: label(r), text: label(r) }), h('span', { class: 'pzc-hb-t' }, h('i', { style: 'width:' + Math.max(2, (val(r) / m) * 100) + '%' })), h('b', { text: (fmt || abbr)(val(r)) }))) : h('small', { text: 'Nothing yet' })); };
  const donut = (parts, fmt) => {
    const rows = parts.filter((x) => +x[1] > 0), tot = rows.reduce((a, x) => a + +x[1], 0), NS = 'http://www.w3.org/2000/svg';
    if (!tot) return h('small', { class: 'pzc-hint', text: 'Nothing yet' });
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-50 -50 100 100'); svg.setAttribute('class', 'pzc-donut'); svg.setAttribute('role', 'img');
    let a0 = -Math.PI / 2;
    rows.forEach((x) => {
      const f = +x[1] / tot, a1 = a0 + Math.min(f, 0.9999) * 2 * Math.PI, R = 44, r = 26, big = f > 0.5 ? 1 : 0, p = (R0, a) => (R0 * Math.cos(a)).toFixed(2) + ' ' + (R0 * Math.sin(a)).toFixed(2);
      const path = document.createElementNS(NS, 'path'); path.setAttribute('d', 'M' + p(R, a0) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + p(R, a1) + ' L' + p(r, a1) + ' A' + r + ' ' + r + ' 0 ' + big + ' 0 ' + p(r, a0) + ' Z'); path.setAttribute('fill', x[2]);
      const t = document.createElementNS(NS, 'title'); t.textContent = x[0] + ': ' + (fmt || abbr)(+x[1]) + ' (' + Math.round(f * 100) + '%)'; path.appendChild(t); svg.appendChild(path); a0 = a1;
    });
    return h('div', { class: 'pzc-donut-w' }, svg, h('div', { class: 'pzc-donut-l' }, rows.map((x) => h('div', null, h('i', { style: 'background:' + x[2] }), h('span', { text: x[0] }), h('b', { text: Math.round(+x[1] / tot * 100) + '%' })))));
  };
  const weekdays = (series, n) => { const out = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const d = new Date(Date.now() - i * 864e5), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), r = series.find((x) => x.day === k); if (r) out[d.getDay()] += +r.views; } return [1, 2, 3, 4, 5, 6, 0].map((i, j) => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][j] ? [['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][j], out[i]] : null); };
  const running = (v) => { let t = 0; return v.map((x) => (t += x)); };
  const more = (rows, draw, step) => { let n = step || 8; const wrap = h('div'), btn = h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Show more' }); const paint = () => { wrap.replaceChildren(draw(rows.slice(0, n))); btn.hidden = n >= rows.length; }; btn.onclick = () => { n += step || 8; paint(); }; paint(); return h('div', null, wrap, btn); };
  const card2 = (title, ...k) => h('section', { class: 'pzc-hcard' }, h('h4', { text: title }), ...k);
  const recentList = (rows) => topList(rows.map((r) => r), (r) => (r.name ? r.name + ' · ' : '') + cname(r.cc) + (r.ref ? ' · ' + r.ref : r.embed ? ' · embedded' : ' · direct'), (r) => (r.kind === 'fail' ? 'error ' + r.status : r.kind) + ' · ' + (r.ts || '').slice(11, 16));

  async function hostConsent() {
    return new Promise((resolve) => {
      const cb = h('input', { type: 'checkbox' });
      PZC.modal({
        title: 'Hosting agreement', body: h('div', null, h('p', { class: 'pzc-hint', text: 'Before turning on PhotoZone Hosting, please confirm:' }), h('label', { class: 'pzn-opt' }, cb, h('span', null, 'I have read and agree to PhotoZone Graphy’s ', h('a', { href: '/legal/terms', target: '_blank', rel: 'noopener', text: 'Terms and Conditions' }), ' and ', h('a', { href: '/legal/privacy-policy', target: '_blank', rel: 'noopener', text: 'Privacy Policy' }),
          '. I understand that I am responsible for the files I host, and that hosting illegal, adult, abusive or otherwise prohibited content will result in my account being banned and all my files being deleted, regardless of my membership status.'))),
        actions: [{ label: 'Cancel', onClick: () => resolve(false) }, { label: 'Accept and continue', primary: true, onClick: async () => { if (!cb.checked) throw new Error('Please tick the box to continue.'); await PZC.api('hosting.php', { body: { action: 'consent', accept: 1 } }); S.hostOv = null; resolve(true); } }]
      });
    });
  }
  async function hostEnsure() { const o = S.hostOv || (S.hostOv = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'overview', days: 7 } })); return o.consent ? true : hostConsent(); }
  async function webpUnder(blob, maxEdge, cap) {
    const bmp = await createImageBitmap(blob); let edge = maxEdge;
    for (let t = 0; t < 6; t++) {
      const s = Math.min(1, edge / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      for (const q of [0.82, 0.7, 0.58, 0.46, 0.36]) { const b = await new Promise((r) => c.toBlob(r, 'image/webp', q)); if (b && b.type === 'image/webp' && b.size <= cap) { if (bmp.close) bmp.close(); return b; } } edge = Math.round(edge * 0.78);
    }
    if (bmp.close) bmp.close(); return null;
  }
  async function setPoster(fileId, webp) {
    const p = await PZC.api('set-thumb.php', { body: { action: 'prepare', file_id: fileId, size: webp.size } });
    const up = await fetch(p.upload_url, { method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: webp }); if (!up.ok) throw new Error('The thumbnail did not upload.');
    await PZC.api('set-thumb.php', { body: { action: 'commit', file_id: fileId, key: p.key, token: p.token } });
  }
  async function pickThumb(fileId) {                                          // video: use any picture as its thumbnail (≈500 KB WebP, 1 MB at most)
    const inp = h('input', { type: 'file', accept: 'image/*', hidden: true }); document.body.append(inp);
    inp.addEventListener('change', act(async () => {
      const f = inp.files[0]; inp.remove(); if (!f) return; PZC.toast('Preparing the thumbnail…');
      const w = (await webpUnder(f, 1600, 500000)) || (await webpUnder(f, 1600, 1000000)); if (!w) throw new Error('That picture could not be made small enough.');
      await setPoster(fileId, w); PZC.toast('Thumbnail updated', 'ok'); refreshQuota(); reload();
    })); inp.click();
  }
  async function optimizeOne(id) {
    const x = await PZC.api('download.php', { body: { file_id: id, mode: 'view' } }), url = x.url || (x.items && x.items[0] && x.items[0].url); if (!url) throw new Error('no link for the file');
    const r = await fetch(url); if (!r.ok) throw new Error('could not read the file (' + r.status + ')'); const w = await webpUnder(await r.blob(), 2400, 900000); if (!w) throw new Error('could not make it small enough');
    await setPoster(id, w); return true;
  }
  async function optimizeForHosting(items) {                                  // a web-sized WebP copy (≤ 900 KB); accepts ids or {id, name}; the original stays untouched
    const list = items.map((x) => (typeof x === 'object' ? x : { id: x, name: (S.byId.get(x) || {}).name || '' })), todo = list.filter((x) => !x.name || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(x.name)), errors = []; let i = 0, ok = 0;
    const lane = async () => { while (i < todo.length) { const it = todo[i++]; try { if (await optimizeOne(it.id)) ok++; } catch (e) { errors.push((it.name || 'File') + ': ' + e.message); } } };
    await Promise.all([lane(), lane()]); S.optErrors = errors;
    if (ok) { try { await PZC.api('hosting.php', { body: { action: 'sync_opt', file_ids: todo.map((x) => x.id) } }); } catch (_) { } refreshQuota(); } return ok;
  }
  function logActivity(type, text) { try { PZC.api('activity.php', { body: { type, text } }).catch(() => { }); } catch (_) { } }
  window.PZCLog = logActivity;
  async function hostSelected(ids, hostFolder) {
    if (!(await hostEnsure())) return;
    const r = await PZC.api('hosting.php', { body: { action: 'create', file_ids: ids, host_folder: hostFolder || 0 } });
    if (r.limit_reached) PZC.toast('Hosting limit reached (' + abbr(r.limit) + ' files). Remove some or add storage.', 'err');
    else if (!r.created) PZC.toast(r.refused.length ? 'Only photos, videos, audio and PDFs within your size limit can be hosted.' : 'Already hosted.', r.refused.length ? 'err' : '');
    else { PZC.toast(plural(r.created, 'file') + ' hosted. Optimizing…', 'ok'); S.hostOv = null; location.hash = '#/hosting/files'; logActivity('hosting', plural(r.created, 'file') + ' hosted'); optimizeForHosting(r.file_ids).then((n) => { if (S.view === 'hosting') renderHosting(); }); }
  }
  async function uploadAndHost() {                                            // one button: upload to Cloud and prepare for hosting
    if (!(await hostEnsure())) return;
    const inp = h('input', { type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,.pdf', hidden: true }); document.body.append(inp);
    inp.addEventListener('change', async () => {
      const files = [...inp.files]; inp.remove(); if (!files.length) return; let fid = null; try { fid = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths: ['Hosting'] } })).map.Hosting; } catch (_) { }
      const start = U.items.length; await U.enqueue(files, fid); const mine = U.items.slice(start); PZC.toast('Uploading ' + plural(files.length, 'file') + '…');
      while (mine.some((i) => !['done', 'error', 'canceled'].includes(i.status))) await new Promise((r) => setTimeout(r, 700));
      const ids = mine.filter((i) => i.status === 'done').map((i) => i.fileId); if (ids.length) hostSelected(ids, (S.hf || {}).folder || 0);
    }); inp.click();
  }
  function goHostTab(k) { const to = k === 'overview' ? '#/hosting' : '#/hosting/' + k; if (location.hash === to) renderHosting(); else location.hash = to; }
  window.PZCHostEnsure = () => hostEnsure();                                // Codespace asks for the hosting agreement too
  async function hostSite() {                                                // host a website from Codespace: the person picks which folder
    if (!(await hostEnsure())) return;
    if (!(await window.PZCSites.guard())) return;
    try {
      const root = await PZC.api('codespace.php', { method: 'GET', query: { mode: 'list', path: '' } }); if (!root.exists) return PZC.toast('Open Codespace and create your workspace first.');
      const opts = [h('option', { value: root.folder_id, text: 'htdocs (the whole workspace)' }), ...root.folders.map((f) => h('option', { value: f.id, text: 'htdocs/' + f.name }))], sel = h('select', { class: 'pzc-select', style: 'width:100%' }, ...opts);
      PZC.modal({
        title: 'Publish from Codespace', body: h('div', null, h('p', { class: 'pzc-hint', text: 'Choose the folder that holds your index.html. HTML, CSS, JavaScript, images and fonts inside it are served together, so your links between files keep working. PHP and server code are not run.' }), sel),
        actions: [{ label: 'Cancel' }, { label: 'Continue', primary: true, onClick: () => { const o = sel.options[sel.selectedIndex].text.replace(/^htdocs\/?| \(.*\)$/g, ''); setTimeout(() => window.PZCSites.publish(+sel.value, o, () => goHostTab('websites')).catch((e) => PZC.toast(e.message, 'err')), 0); } }]
      });
    } catch (e) { PZC.toast(e.message, 'err'); }
  }
  const itemSettings = (it) => {
    const exp = h('input', { class: 'pzc-input', type: 'datetime-local', value: it.exp_ts ? new Date(it.exp_ts * 1000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '' }), doms = h('input', { class: 'pzc-input', placeholder: 'example.com, mysite.org (leave empty for any website)', value: it.domains || '' });
    PZC.modal({ title: 'Settings · ' + it.name, body: h('div', null, h('label', { class: 'pzc-label', text: 'Link expires (optional)' }), exp, h('label', { class: 'pzc-label', text: 'Only these websites may embed it (optional)' }), doms), actions: [{ label: 'Cancel' }, { label: 'Save', primary: true, onClick: async () => { await PZC.api('hosting.php', { body: { action: 'update', id: it.id, expires_at: exp.value ? new Date(exp.value).toISOString() : '', allowed_domains: doms.value } }); renderHosting(); } }] });
  };
  const embedCode = (it) => it.type === 'video' ? '<video src="' + it.url + '" poster="' + it.url + '" controls preload="none"></video>' : it.type === 'image' || it.type === 'raw' ? '<img src="' + it.url + '" alt="" loading="lazy" decoding="async">' : it.type === 'site' ? '<iframe src="' + it.url + '" loading="lazy"></iframe>' : '<a href="' + it.url + '">' + it.name + '</a>';

  function hostCard(it, refresh) {
    const sw = h('input', { type: 'checkbox' }); sw.checked = it.enabled; sw.addEventListener('change', act(async () => { if (sw.checked && !(await hostEnsure())) { sw.checked = false; return; } await PZC.api('hosting.php', { body: { action: 'toggle', id: it.id, enabled: sw.checked } }); PZC.toast(sw.checked ? 'Link is on' : 'Link is off', 'ok'); }));
    const op = h('input', { type: 'checkbox' }); op.checked = it.optimize; op.addEventListener('change', act(async () => { await PZC.api('hosting.php', { body: { action: 'optimize', ids: [it.id], optimize: op.checked } }); }));
    const isImg = /image|raw/.test(it.type), ready = it.opt_bytes > 0;
    const optLine = it.kind === 'file' && /image|video|raw/.test(it.type) ? h('div', { class: 'pzn-opt' }, op, h('span', null, 'Smart optimization ', isImg && !ready ? h('em', { text: '(not prepared) ' }) : null, ready ? h('small', { text: PZC.fmtBytes(it.opt_bytes) + ' web copy · original ' + PZC.fmtBytes(it.size) }) : null,
      isImg && !ready ? h('button', { class: 'pzc-link-btn', text: 'Prepare now', onclick: act(async () => { PZC.toast('Preparing…'); const n = await optimizeForHosting([it.file_id]); PZC.toast(n ? 'Optimized copy ready' : 'Could not prepare this file. Try again.', n ? 'ok' : 'err'); refresh(); }) }) : null)) : null;
    const link = it.pretty || it.url;
    return h('div', { class: 'pzc-host-card' }, h('div', { class: 'pzc-host-top' }, it.preview ? h('img', { src: it.preview, alt: '' }) : h('i', { class: 'pzc-cs-badge', text: it.kind === 'site' ? 'SITE' : 'FILE' }), h('div', { class: 'pzc-host-name' }, h('b', { text: it.name }), h('small', { text: abbr(it.views) + ' views · ' + PZC.fmtBytes(it.bytes) + ' served · last ' + ago(it.last_ts) })), h('label', { class: 'pzc-tgl' }, sw, h('span'))),
      h('div', { class: 'pzs-linkrow' }, h('input', { class: 'pzs-in', readonly: true, value: link }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Copy link', onclick: async () => { await PZC.copyText(link); PZC.toast('Copied', 'ok'); } }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Embed', onclick: async () => { await PZC.copyText(embedCode({ type: it.type, url: link, name: it.name })); PZC.toast('Copied', 'ok'); } })), optLine,
      h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Analytics', onclick: () => { location.hash = '#/hosting/' + it.id; } }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Settings', onclick: () => itemSettings(it) }), h('button', { class: 'pzc-link-btn', text: 'Remove', onclick: act(async () => { if (await PZC.confirm('Remove this public link? Websites using it will stop showing the file. Your original stays in Cloud.', { title: 'Remove link?', ok: 'Remove', danger: true })) { await PZC.api('hosting.php', { body: { action: 'delete', id: it.id } }); refresh(); } }) })));
  }
  function popMenu(anchor, items) {
    document.querySelectorAll('.pzc-pop').forEach((x) => x.remove());
    const m = h('div', { class: 'pzc-pop', role: 'menu' }, items.map((it) => (it === '-' ? h('hr') : h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : '', text: it.label, onclick: () => { m.remove(); it.fn(); } }))));
    document.body.append(m); const r = anchor.getBoundingClientRect(); m.style.top = Math.max(8, Math.min(innerHeight - m.offsetHeight - 8, r.bottom + 4)) + 'px'; m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
    setTimeout(() => document.addEventListener('click', function f(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', f); } }), 0);
  }
  async function hostFolderPicker(title, ok, exclude) {                       // choose a hosting folder (or the top level)
    const all = (await PZC.api('hosting.php', { method: 'GET', query: { mode: 'folders_all' } })).folders, kids = {}; all.forEach((f) => { (kids[f.parent_id || 0] = kids[f.parent_id || 0] || []).push(f); });
    const opts = [h('option', { value: 0, text: 'Hosting (top level)' })]; const walk = (p, d) => (kids[p] || []).forEach((f) => { if (!exclude || !exclude.has(f.id)) { opts.push(h('option', { value: f.id, text: '\u00A0\u00A0'.repeat(d + 1) + f.name })); walk(f.id, d + 1); } }); walk(0, 0);
    return new Promise((resolve) => { const sel = h('select', { class: 'pzc-select', style: 'width:100%' }, ...opts); PZC.modal({ title, body: sel, actions: [{ label: 'Cancel', onClick: () => resolve(null) }, { label: ok, primary: true, onClick: async () => resolve(+sel.value) }] }); });
  }
  async function renderHostFiles(head) {                                      // like the Cloudflare R2 browser: folders first, search by prefix, sortable table, bulk actions, rows per page
    const st = S.hf = S.hf || { folder: 0, page: 1, q: '', sort: 'name', dir: 'asc', per: 20, sel: new Map() }, refresh = () => renderHosting();
    const [u, r] = await Promise.all([PZC.api('hosting.php', { method: 'GET', query: { mode: 'usage' } }), PZC.api('hosting.php', { method: 'GET', query: { mode: 'browse', folder: st.folder, page: st.page, per: st.per, q: st.q, sort: st.sort, dir: st.dir } })]), L = u.limits;
    const go = (id) => { st.folder = id; st.page = 1; st.q = ''; refresh(); }, addr = u.host + (r.handle || u.handle || '') + '/', sel = st.sel;
    const meters = h('div', { class: 'pzc-hmeters' }, meter('Bandwidth this month', u.usage.bytes, L.bandwidth_bytes, PZC.fmtBytes), meter('Hosted files', u.files, L.files, abbr), meter('Requests', u.usage.requests, L.requests, abbr));
    const search = h('input', { class: 'pzc-input', type: 'search', placeholder: 'Search objects by prefix', value: st.q, 'aria-label': 'Search by prefix', style: 'max-width:300px' }); search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { st.q = search.value.trim(); st.page = 1; refresh(); } });
    const bar = h('div', { class: 'pzc-hrow' }, search, h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Search', onclick: () => { st.q = search.value.trim(); st.page = 1; refresh(); } }), h('span', { style: 'flex:1' }),
      h('button', {
        class: 'pzc-btn pzc-btn-sm', text: 'Host a Cloud folder', onclick: act(async () => {
          if (!(await hostEnsure())) return; const fl = (await PZC.api('export-list.php', { method: 'GET' })).folders, kids = {}; fl.forEach((f) => { (kids[f.parent_id || 0] = kids[f.parent_id || 0] || []).push(f); }); const opts = []; const walk = (p, d) => (kids[p] || []).forEach((f) => { opts.push(h('option', { value: f.id, text: '\u00A0\u00A0'.repeat(d) + f.name + (f.n ? ' (' + f.n + ')' : '') })); walk(f.id, d + 1); }); walk(0, 0); if (!opts.length) return PZC.toast('You have no Cloud folders yet.'); const sl = h('select', { class: 'pzc-select', style: 'width:100%' }, ...opts);
          PZC.modal({ title: 'Host a Cloud folder', body: h('div', null, h('p', { class: 'pzc-hint', text: 'Every photo, video and PDF inside is hosted with the same folder structure, inside the folder you are viewing. Your Cloud folders stay as they are.' }), sl), actions: [{ label: 'Cancel' }, { label: 'Host it', primary: true, onClick: async () => { const x = await PZC.api('hosting.php', { body: { action: 'mirror', cloud_folder_id: +sl.value, parent: st.folder } }); PZC.toast(plural(x.created, 'file') + ' hosted' + (x.limit_reached ? ' (limit reached)' : ''), 'ok'); logActivity('hosting', 'Hosted a Cloud folder (' + plural(x.created, 'file') + ')'); if (x.file_ids.length) optimizeForHosting(x.file_ids).then(refresh); refresh(); } }] });
        })
      }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Add folder', onclick: act(async () => { if (!(await hostEnsure())) return; const n = await PZC.prompt('New folder', '', { label: 'Folder name', ok: 'Create' }); if (!n) return; await PZC.api('hosting.php', { body: { action: 'folder_create', name: n, parent: st.folder } }); refresh(); }) }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Refresh', onclick: refresh }));
    const crumbs = h('div', { class: 'pzc-cs-crumbs' }, ...(st.folder ? [h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: '← Back', onclick: () => go(r.path.length > 1 ? r.path[r.path.length - 2].id : 0) })] : []), h('button', { type: 'button', text: 'Hosting', onclick: () => go(0) }), ...r.path.map((p) => [h('span', { text: '/' }), h('button', { type: 'button', text: p.name, onclick: () => go(p.id) })]).flat(), h('span', { style: 'flex:1' }), h('small', { class: 'pzc-hint', text: addr }), h('button', { class: 'pzc-link-btn', text: 'Copy', onclick: async () => { await PZC.copyText('https://' + addr); PZC.toast('Copied', 'ok'); } }));
    const sortTh = (key, label, cls) => h('th', { class: cls || '', onclick: () => { if (st.sort === key) st.dir = st.dir === 'asc' ? 'desc' : 'asc'; else { st.sort = key; st.dir = 'asc'; } refresh(); } }, label + (st.sort === key ? (st.dir === 'asc' ? ' ▲' : ' ▼') : ''));
    const all = h('input', { type: 'checkbox', 'aria-label': 'Select all on this page' }); all.checked = r.items.length > 0 && r.items.every((it) => sel.has(it.id)); all.addEventListener('change', () => { r.items.forEach((it) => (all.checked ? sel.set(it.id, it) : sel.delete(it.id))); refresh(); });
    const date = (t) => (t ? new Date(t * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
    const folderRows = r.folders.map((f) => h('tr', { class: 'pzc-rt-folder' }, h('td'), h('td', null, h('div', { class: 'nm' }, h('i', { class: 'pzc-cs-badge', text: 'DIR' }), h('button', { type: 'button', text: f.name + '/', onclick: () => go(f.id) }))), h('td', { class: 'hide-m', text: 'Folder' }), h('td', { text: plural(+f.n, 'file') }), h('td'), h('td', { class: 'hide-m' }), h('td', { class: 'hide-m', text: date(f.ts) }), h('td'),
      h('td', null, h('button', { class: 'pzc-btn pzc-btn-sm', 'aria-label': 'Folder actions', text: '⋯', onclick: (e) => popMenu(e.currentTarget, [{ label: 'Open', fn: () => go(f.id) }, { label: 'Rename', fn: act(async () => { const n = await PZC.prompt('Rename folder', f.name, { label: 'Name', ok: 'Rename' }); if (n) { await PZC.api('hosting.php', { body: { action: 'folder_rename', id: f.id, name: n } }); refresh(); } }) }, '-', { label: 'Delete', danger: true, fn: act(async () => { if (await PZC.confirm('Delete the empty folder “' + f.name + '”?', { title: 'Delete folder?', ok: 'Delete', danger: true })) { await PZC.api('hosting.php', { body: { action: 'folder_delete', id: f.id } }); refresh(); } }) }]) }))));
    const fileRows = r.items.map((it) => {
      const cb = h('input', { type: 'checkbox', 'aria-label': 'Select ' + it.name }); cb.checked = sel.has(it.id); cb.addEventListener('change', () => { cb.checked ? sel.set(it.id, it) : sel.delete(it.id); refresh(); });
      const sw = h('input', { type: 'checkbox', 'aria-label': 'Link on' }); sw.checked = it.enabled; sw.addEventListener('change', act(async () => { if (sw.checked && !(await hostEnsure())) { sw.checked = false; return; } await PZC.api('hosting.php', { body: { action: 'toggle', id: it.id, enabled: sw.checked } }); PZC.toast(sw.checked ? 'Link is on' : 'Link is off', 'ok'); }));
      const img = /image|raw/.test(it.type), ready = it.opt_bytes > 0, prep = act(async () => { PZC.toast('Preparing…'); const n = await optimizeForHosting([{ id: it.file_id, name: it.name }]); PZC.toast(n ? 'Optimized copy ready' : 'Could not prepare: ' + ((S.optErrors || [])[0] || 'try again'), n ? 'ok' : 'err'); refresh(); });
      const opt = it.kind === 'site' ? '—' : img ? (ready ? h('span', { class: it.optimize ? 'pzc-ok' : '', text: (it.optimize ? 'On · ' : 'Off · ') + PZC.fmtBytes(it.opt_bytes) }) : h('button', { class: 'pzc-link-btn', text: 'Not prepared', onclick: prep })) : /video/.test(it.type) ? 'Video poster' : '—';
      return h('tr', null, h('td', null, cb), h('td', null, h('div', { class: 'nm' }, it.preview ? h('img', { class: 'th', src: it.preview, alt: '' }) : h('i', { class: 'pzc-cs-badge', text: it.kind === 'site' ? 'SITE' : 'FILE' }), h('button', { type: 'button', text: it.name, onclick: () => { location.hash = '#/hosting/' + it.id; } }))),
        h('td', { class: 'hide-m', text: it.kind === 'site' ? 'Website' : (it.name.split('.').pop() || it.type).toLowerCase() }), h('td', { text: it.kind === 'site' ? '—' : PZC.fmtBytes(it.size) }), h('td', { text: abbr(it.views) }), h('td', { class: 'hide-m' }, opt), h('td', { class: 'hide-m', text: date(it.created_ts) }), h('td', null, h('label', { class: 'pzc-tgl' }, sw, h('span'))),
        h('td', null, h('button', { class: 'pzc-btn pzc-btn-sm', 'aria-label': 'Actions', text: '⋯', onclick: (e) => popMenu(e.currentTarget, [{ label: 'Copy link', fn: async () => { await PZC.copyText(it.pretty || it.url); PZC.toast('Copied', 'ok'); } }, { label: 'Copy short link', fn: async () => { await PZC.copyText(it.url); PZC.toast('Copied', 'ok'); } }, { label: 'Copy embed code', fn: async () => { await PZC.copyText(embedCode({ type: it.type, url: it.pretty || it.url, name: it.name })); PZC.toast('Copied', 'ok'); } }, { label: 'Open link', fn: () => window.open(it.pretty || it.url, '_blank', 'noopener') }, '-', { label: 'Analytics', fn: () => { location.hash = '#/hosting/' + it.id; } }, { label: 'Settings', fn: () => itemSettings(it) }, ...(img ? [{ label: ready ? 'Re-prepare optimized copy' : 'Prepare optimized copy', fn: prep }, { label: it.optimize ? 'Turn smart optimization off' : 'Turn smart optimization on', fn: act(async () => { await PZC.api('hosting.php', { body: { action: 'optimize', ids: [it.id], optimize: !it.optimize } }); refresh(); }) }] : []), { label: 'Move to…', fn: act(async () => { const to = await hostFolderPicker('Move “' + it.name + '”', 'Move'); if (to !== null) { await PZC.api('hosting.php', { body: { action: 'move', ids: [it.id], folder: to } }); refresh(); } }) }, '-', { label: 'Remove', danger: true, fn: act(async () => { if (await PZC.confirm('Remove this public link? Websites using it will stop showing the file. Your original stays in Cloud.', { title: 'Remove link?', ok: 'Remove', danger: true })) { await PZC.api('hosting.php', { body: { action: 'delete', id: it.id } }); sel.delete(it.id); logActivity('hosting', 'Removed the link for ' + it.name); refresh(); } }) }]) })));
    });
    const files = [...sel.values()], bulk = sel.size ? h('div', { class: 'pzc-bulk' }, h('b', { text: plural(sel.size, 'file') + ' selected' }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Prepare optimized copies', onclick: act(async () => { const todo = files.filter((x) => /image|raw/.test(x.type)).map((x) => ({ id: x.file_id, name: x.name })); PZC.toast('Preparing ' + todo.length + '…'); const n = await optimizeForHosting(todo); PZC.toast(n + ' ready' + (S.optErrors.length ? ' · ' + S.optErrors.length + ' failed: ' + S.optErrors[0] : ''), S.optErrors.length ? 'err' : 'ok'); refresh(); }) }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Turn on', onclick: act(async () => { if (!(await hostEnsure())) return; for (const x of files) await PZC.api('hosting.php', { body: { action: 'toggle', id: x.id, enabled: true } }); refresh(); }) }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Turn off', onclick: act(async () => { for (const x of files) await PZC.api('hosting.php', { body: { action: 'toggle', id: x.id, enabled: false } }); refresh(); }) }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Move to…', onclick: act(async () => { const to = await hostFolderPicker('Move ' + plural(files.length, 'file'), 'Move'); if (to !== null) { await PZC.api('hosting.php', { body: { action: 'move', ids: files.map((x) => x.id), folder: to } }); sel.clear(); refresh(); } }) }),
      h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Remove links', onclick: act(async () => { if (await PZC.confirm('Remove the public links of ' + plural(files.length, 'file') + '? Your originals stay in Cloud.', { title: 'Remove links?', ok: 'Remove', danger: true })) { for (const x of files) await PZC.api('hosting.php', { body: { action: 'delete', id: x.id } }); logActivity('hosting', 'Removed ' + plural(files.length, 'link')); sel.clear(); refresh(); } }) }),
      h('button', { class: 'pzc-link-btn', text: 'Clear', onclick: () => { sel.clear(); refresh(); } })) : null;
    const from = r.total ? (st.page - 1) * st.per + 1 : 0, to = Math.min(r.total, st.page * st.per), per = h('select', { class: 'pzc-select', 'aria-label': 'Rows per page', onchange: (e) => { st.per = +e.target.value; st.page = 1; refresh(); } }, [20, 50, 100].map((n) => h('option', { value: n, text: n + ' rows', selected: n === st.per })));
    const foot = h('div', { class: 'pzc-rt-foot' }, h('small', { text: r.total ? 'Showing ' + from + '–' + to + ' of ' + r.total : 'No objects' }), h('span', { style: 'flex:1' }), per, h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Previous', disabled: st.page < 2, onclick: () => { st.page--; refresh(); } }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Next', disabled: to >= r.total, onclick: () => { st.page++; refresh(); } }));
    const notPrepared = r.items.filter((it) => /image|raw/.test(it.type) && it.optimize && !it.opt_bytes), banner = notPrepared.length ? h('div', { class: 'pzc-hnote' }, h('span', { text: plural(notPrepared.length, 'image') + ' on this page ' + (notPrepared.length === 1 ? 'has' : 'have') + ' no optimized copy yet.' }), h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Prepare them now', onclick: act(async () => { PZC.toast('Preparing…'); const n = await optimizeForHosting(notPrepared.map((x) => ({ id: x.file_id, name: x.name }))); PZC.toast(n + ' ready' + (S.optErrors.length ? ' · failed: ' + S.optErrors[0] : ''), S.optErrors.length ? 'err' : 'ok'); refresh(); }) })) : null;
    const empty = !r.total ? h('div', { class: 'pzc-empty' }, h('p', { text: st.q ? 'Nothing starts with “' + st.q + '”.' : st.folder ? 'This folder is empty.' : 'Nothing hosted yet.' }), h('p', { class: 'pzc-hint', text: 'Use “Upload and host”, “Host a Cloud folder”, or right-click a file in Cloud and choose “Host publicly”.' })) : null;
    PZC.fill(el.content, head, meters, banner, bar, crumbs, bulk, h('div', { class: 'pzc-rt-wrap' }, h('table', { class: 'pzc-rt' }, h('thead', null, h('tr', null, h('th', null, all), sortTh('name', 'Name'), sortTh('type', 'Type', 'hide-m'), sortTh('size', 'Size'), sortTh('views', 'Views'), h('th', { class: 'hide-m', text: 'Smart optimization' }), sortTh('modified', 'Added', 'hide-m'), h('th', { text: 'Link' }), h('th'))), h('tbody', null, ...folderRows, ...fileRows))), empty, foot);
  }
  async function renderHostDomains(head) {
    const [d, fl] = await Promise.all([PZC.api('hosting.php', { method: 'GET', query: { mode: 'domains' } }), PZC.api('hosting.php', { method: 'GET', query: { mode: 'folders_all' } })]), refresh = () => renderHosting(), names = {}; fl.folders.forEach((f) => { names[f.id] = f.name; });
    const copy = window.PZCPublish.copyButton;
    const siteSelect = (value) => { const s = h('select', { class: 'pzc-select' }, h('option', { value: 0, text: 'My hosted files (no website)' }), ...d.sites.map((x) => h('option', { value: x.id, text: 'Website: ' + x.name }))); s.value = String(value || 0); return s; };
    const dom = h('input', { class: 'pzc-input', placeholder: 'www.yourdomain.com', autocapitalize: 'none', spellcheck: 'false' }), site = siteSelect(d.sites.length ? d.sites[0].id : 0);
    const add = h('div', { class: 'pzc-hcard' }, h('h4', { text: 'Connect your own domain' }), d.limit ? h('div', { class: 'pzc-dom-add' }, h('label', { class: 'pzc-label', text: 'Domain' }), dom, h('label', { class: 'pzc-label', text: 'What should it show?' }), site,
      h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Add domain', onclick: act(async () => { if (!(await hostEnsure())) return; await PZC.api('hosting.php', { body: { action: 'domain_add', domain: dom.value, site: +site.value } }); logActivity('hosting', 'Added the domain ' + dom.value); refresh(); }) })),
      h('small', { class: 'pzc-hint', text: 'Your plan allows ' + d.limit + ' domain' + (d.limit === 1 ? '' : 's') + '. Use a name like www.yourdomain.com; a bare yourdomain.com only works if your DNS provider supports “CNAME flattening”.' }))
      : h('p', { class: 'pzc-hint', text: 'Custom domains are included with Verified, Pro, Max and add-on storage plans.' }));
    // "www.example.com.bd" -> name "www" under "example.com.bd": most DNS providers ask only for the first part.
    const split = (full) => { const p = full.split('.'), n = p.length > 2 && p[p.length - 1].length === 2 && ['com', 'co', 'net', 'org', 'gov', 'edu', 'ac'].includes(p[p.length - 2]) ? 3 : 2; return { name: p.slice(0, -n).join('.') || '@', zone: p.slice(-n).join('.') }; };
    const record = (type, full, value) => {
      const s = split(full);
      return h('div', { class: 'pzc-dns-rec' }, h('b', { text: type + ' record' }),
        h('div', { class: 'pzc-dns-row' }, h('span', { text: 'Type' }), h('code', { text: type })),
        h('div', { class: 'pzc-dns-row' }, h('span', { text: 'Name' }), h('code', { text: s.name }), copy(s.name)),
        h('div', { class: 'pzc-dns-row' }, h('span', { text: type === 'TXT' ? 'Value' : 'Target' }), h('code', { text: value }), copy(value)),
        h('small', { class: 'pzc-hint', text: 'Full name: ' + full + ' · TTL: Auto' + (type === 'CNAME' ? ' · If your DNS is on Cloudflare, set it to “DNS only”' : '') }));
    };
    const card = (x) => {
      const status = h('ol', { class: 'pzc-dom-steps' }), note = h('div', { class: 'pzc-dns-status' }), badge = h('small', { class: x.verified ? 'pzc-ok' : 'pzc-hint', text: x.verified ? 'Ownership proven' : 'Waiting for DNS' }), pick = siteSelect(x.site_id);
      pick.addEventListener('change', act(async () => { await PZC.api('hosting.php', { body: { action: 'domain_site', domain: x.domain, site: +pick.value } }); PZC.toast('Saved. It can take 5 minutes to show.', 'ok'); }));
      // state: 'done' | 'now' (being set up or needs you) | 'wait' (starts after the step before it)
      const step = (state, title, text) => h('li', { class: state }, h('i', { text: state === 'done' ? '✓' : state === 'now' ? '…' : '' }), h('div', null, h('b', { text: title }), h('small', { text })));
      const draw = (r) => {
        const t = !!(r && r.txt), c = !!(r && r.cname), auto = r ? r.auto : d.auto_https, reg = t && !!(r && r.registered && r.registered !== 'error'), https = !!(r && r.ssl === 'active');
        PZC.fill(status,
          step(t ? 'done' : 'now', 'Prove the domain is yours', t ? 'TXT record found.' : 'Add the TXT record below.'),
          step(c ? 'done' : 'now', 'Point the domain here', c ? 'CNAME record found.' : r && r.seen ? 'It points to ' + r.seen + '. Change the target to ' + d.host + '.' : 'Add the CNAME record below.'),
          step(reg ? 'done' : t ? 'now' : 'wait', 'Register the domain', reg ? 'Registered.' : !t ? 'Starts after step 1.' : !auto ? 'PhotoZone support does this. Contact us after steps 1 and 2.' : 'Could not register yet. We will try again at the next check.'),
          step(https ? 'done' : reg && c ? 'now' : 'wait', 'Secure it with HTTPS', https ? 'Certificate is active.' : reg && c ? 'Certificate is being made' + (r.ssl ? ' (' + r.ssl.replace(/_/g, ' ') + ')' : '') + '. This usually takes a few minutes.' : 'Starts after steps 2 and 3.'));
        if (t) { badge.className = https && c ? 'pzc-ok' : 'pzc-warntext'; badge.textContent = https && c ? 'Live' : 'Setting up'; }
        return t && c && https;
      };
      let tries = 0, timer = 0, busy = false;
      const run = async () => {
        clearTimeout(timer); if (busy) return; busy = true;
        PZC.fill(note, h('p', { class: 'pzc-hint', text: 'Checking…' }));
        try {
          const r = await PZC.api('hosting.php', { body: { action: 'domain_verify', domain: x.domain } }), done = draw(r);
          const again = !done && ++tries < 10 && (r.auto || !r.txt || !r.cname);
          PZC.fill(note, ...(r.errors || []).map((m) => h('p', { class: 'pzc-warntext', text: '* ' + m })),
            h('p', { class: done ? 'pzc-ok' : 'pzc-hint', text: done ? '✓ Your domain is live.' : 'Last checked ' + new Date().toLocaleTimeString() + '. ' + (again ? 'Checking again in 45 seconds.' : 'Press “Check now” to look again.') + ' DNS changes can take a few hours.' }));
          if (again) timer = setTimeout(() => { if (status.isConnected && !document.hidden) run().catch(() => { }); }, 45000);
        } catch (e) { PZC.fill(note); throw e; } finally { busy = false; }
      };
      draw(null);
      setTimeout(() => { if (status.isConnected) run().catch(() => { }); }, 300);
      const s = split(x.domain);
      return h('section', { class: 'pzc-hcard pzc-dom' }, h('div', { class: 'pzc-dom-head' }, h('h4', { text: x.domain }), badge),
        h('label', { class: 'pzc-label', text: 'Shows' }), pick, x.root_folder_id && !x.site_id ? h('small', { class: 'pzc-hint', text: 'Files from the folder ' + (names[x.root_folder_id] || '') }) : null,
        status, note,
        h('p', { class: 'pzc-hint', text: 'Open the DNS settings where you bought ' + s.zone + ' and add these two records:' }),
        s.name === '@' ? h('p', { class: 'pzc-warntext', text: '* A bare domain only works if your DNS provider supports “CNAME flattening”. Using www.' + x.domain + ' is easier.' }) : null,
        record('TXT', '_pzhosting.' + x.domain, 'pzhosting=' + x.token), record('CNAME', x.domain, d.host),
        h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Check now', onclick: act(async () => { tries = 0; await run(); }) }),
          h('a', { class: 'pzc-btn pzc-btn-sm', href: 'https://' + x.domain + '/', target: '_blank', rel: 'noopener', text: 'Open' }),
          h('button', { class: 'pzc-link-btn', text: 'Remove', onclick: act(async () => { if (!(await PZC.confirm(x.domain + ' will stop working.', { title: 'Remove domain?', ok: 'Remove', danger: true }))) return; clearTimeout(timer); await PZC.api('hosting.php', { body: { action: 'domain_remove', domain: x.domain } }); refresh(); }) })));
    };
    PZC.fill(el.content, head, add, h('div', { class: 'pzc-hgrid' }, d.domains.map(card)),
      h('p', { class: 'pzc-hint', text: '* Your websites get no trackers, cookies or visitor statistics from us. We only count total bandwidth and requests for your plan limit.' }));
  }
  const renderActivity = act(async () => {
    const page = S.actPage || 1, r = await PZC.api('activity.php', { method: 'GET', query: { page } }), ic = { upload: 'UP', import: 'IN', export: 'OUT', hosting: 'HOST', share: 'LINK', delete: 'DEL' };
    PZC.fill(el.content, h('div', { class: 'pzc-gal-bar' }, h('div', { class: 'pzc-title', text: 'Activity' }), h('small', { class: 'pzc-hint', text: 'Uploads, imports, exports and hosting changes. Entries are kept 90 days.' })),
      h('div', { class: 'pzc-cs-list' }, r.items.length ? r.items.map((x) => h('div', { class: 'pzc-cs-row' }, h('i', { class: 'pzc-cs-badge', text: ic[x.type] || 'LOG' }), h('span', { text: x.text }), h('small', { text: new Date(x.ts * 1000).toLocaleString() }))) : h('p', { class: 'pzc-hint', text: 'Nothing here yet.' })),
      h('div', { class: 'pzc-row', style: 'justify-content:center;margin:14px 0' }, h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Newer', disabled: page < 2, onclick: () => { S.actPage = page - 1; renderActivity(); } }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Older', disabled: !r.more, onclick: () => { S.actPage = page + 1; renderActivity(); } })));
  });
  const renderHosting = act(async () => {
    const mFile = location.hash.match(/^#\/hosting\/(\d+)/); if (mFile) return renderHostFile(+mFile[1]);
    const mSite = location.hash.match(/^#\/hosting\/websites\/(\d+)/);
    const mTab = location.hash.match(/^#\/hosting\/(files|websites|domains)/), tab = mTab ? mTab[1] : 'overview', days = S.hostDays || 30;   // each section has its own address, so a reload stays there
    const tabs = h('div', { class: 'pzn-tabs pzc-htabs' }, [['overview', 'Overview'], ['files', 'Files'], ['websites', 'Websites'], ['domains', 'Domains']].map(([k, l]) => h('button', { type: 'button', class: k === tab ? 'on' : '', text: l, onclick: () => goHostTab(k) })));
    const actions = h('div', { class: 'pzc-row' }, h('button', { class: 'pzc-btn pzc-btn-primary', text: 'Upload and host', onclick: act(uploadAndHost) }), h('button', { class: 'pzc-btn', text: 'Publish a website', onclick: act(async () => { if (!(await hostEnsure())) return; if (!(await window.PZCSites.guard())) return; window.PZCPublish.open(() => { S.hostOv = null; goHostTab('websites'); }); }) }), h('button', { class: 'pzc-btn', text: 'From Codespace', onclick: act(hostSite) }));
    const head = h('div', { class: 'pzc-gal-bar' }, h('div', null, h('div', { class: 'pzc-title', text: 'Hosting' }), tabs), actions);
    if (tab === 'files') return renderHostFiles(head);
    if (tab === 'domains') return renderHostDomains(head);
    if (mSite) return window.PZCSites.manage(el.content, head, +mSite[1]);
    if (tab === 'websites') return window.PZCSites.render(el.content, head, () => renderHosting(), hostSite);
    const o = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'overview', days } }); S.hostOv = o; const L = o.limits, N = o.now, B = o.before;
    const per = h('select', { class: 'pzc-select', onchange: (e) => { S.hostDays = +e.target.value; renderHosting(); } }, [7, 30, 90].map((d) => h('option', { value: d, text: 'Last ' + d + ' days', selected: d === days })));
    const warn = !o.consent ? h('div', { class: 'pzc-hnote' }, h('span', { text: 'Hosting is off until you accept the agreement.' }), h('button', { class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Review and turn on', onclick: act(async () => { if (await hostConsent()) renderHosting(); }) })) : null;
    const vals = (k) => dayVals(o.series, days, k), hrs = (() => { const m = {}; o.hours.forEach((x) => { m[x.hr.slice(0, 13)] = +x.v; }); return Array.from({ length: 24 }, (_, i) => { const d = new Date(Date.now() - (23 - i) * 36e5), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0'); return m[k] || 0; }); })();
    PZC.fill(el.content, head, warn, h('div', { class: 'pzc-hrow' }, per, h('small', { class: 'pzc-hint', text: 'Plan: ' + L.tier.charAt(0).toUpperCase() + L.tier.slice(1) + (L.addon_gb ? ' + ' + L.addon_gb + ' GB add-on' : '') + ' · numbers update every minute · bandwidth is an estimate' })),
      h('div', { class: 'pzc-kpis' }, kpi('Views', abbr(N.views), PZC.fmtBytes(N.bytes) + ' served', chg(N.views, B.views)), kpi('Downloads', abbr(N.downloads), null, chg(N.downloads, B.downloads)), kpi('Visitors (7 days, est.)', abbr(o.uv7)), kpi('Requests', abbr(N.requests), null, chg(N.requests, B.requests)), kpi('Errors', abbr(N.fails), N.requests ? Math.round((N.fails / (N.requests + N.fails)) * 100) + '% of requests' : null), kpi('Hosted', abbr(o.files) + ' files', o.sites + ' code projects')),
      h('div', { class: 'pzc-hgrid' },
        card2('This month’s allowance', meter('Bandwidth (resets on the 1st)', o.usage.bytes, L.bandwidth_bytes, PZC.fmtBytes), meter('Requests', o.usage.requests, L.requests, abbr), meter('Files', o.files, L.files, abbr), meter('Code projects', o.sites, L.sites, abbr), h('small', { class: 'pzc-hint', text: 'Projected this month: ' + PZC.fmtBytes(o.projected_bytes) + ' · biggest hosted file: ' + L.max_file_mb + ' MB' })),
        card2('Views per day', box(lineSvg(vals('views'), 'var(--accent)')), h('small', { class: 'pzc-hint', text: 'Total this period: ' + abbr(N.views) + ' (before: ' + abbr(B.views) + ')' })),
        card2('Bandwidth per day', box(barSvg(vals('bytes'), 'var(--accent)')), h('small', { class: 'pzc-hint', text: PZC.fmtBytes(N.bytes) + ' this period' })),
        card2('Last 24 hours', box(barSvg(hrs, 'var(--accent)')), h('small', { class: 'pzc-hint', text: abbr(hrs.reduce((a, b) => a + b, 0)) + ' views' })),
        card2('Total views, adding up', box(lineSvg(running(vals('views')), 'var(--accent)')), h('small', { class: 'pzc-hint', text: 'Busiest day: ' + abbr(Math.max(0, ...vals('views'))) + ' views · average ' + abbr(Math.round(N.views / days)) + ' a day' + (N.views ? ' · about ' + PZC.fmtBytes(N.bytes / N.views) + ' per view' : '') })),
        card2('Busiest weekday', box(barSvg(weekdays(o.series, days).map((x) => x[1]), 'var(--accent)')), h('small', { class: 'pzc-hint', text: 'Mon to Sun, over the last ' + days + ' days' })),
        card2('Where it is opened', geoLive(o.countries), hbars(o.countries.slice(0, 8), (r) => cname(r.cc), (r) => +r.views, (n) => abbr(n) + ' views')),
        card2('Bandwidth by country', hbars(o.countries.slice().sort((a, b) => b.bytes - a.bytes).slice(0, 8), (r) => cname(r.cc), (r) => +r.bytes, (n) => PZC.fmtBytes(n))),
        card2('Embedded or direct', donut([['Embedded', N.embeds, 'var(--accent)'], ['Direct', N.direct, '#7a8494']])),
        card2('Photos, video, other', donut([['Images', N.v_image, '#2f7dd1'], ['Video', N.v_video, '#d1782f'], ['Other', N.v_doc, '#7a8494']])),
        card2('Share of views by country', donut(o.countries.slice(0, 5).map((r, i) => [cname(r.cc), +r.views, ['#2f7dd1', '#d1782f', '#3a9d6a', '#8a5cc7', '#c24d6b'][i]]).concat(o.countries.length > 5 ? [['Other', o.countries.slice(5).reduce((a, r) => a + +r.views, 0), '#7a8494']] : []))),
        card2('Share of views by file', donut(o.top.slice(0, 5).map((r, i) => [r.name, +r.views, ['#2f7dd1', '#d1782f', '#3a9d6a', '#8a5cc7', '#c24d6b'][i]]))),
        card2('Views and downloads', donut([['Views', N.views, 'var(--accent)'], ['Downloads', N.downloads, '#d1782f']])),
        card2('Top files', hbars(o.top, (r) => r.name, (r) => +r.views, (n) => abbr(n) + ' views')), card2('Top websites', hbars(o.refs, (r) => r.host, (r) => +r.v)),
        card2('Smart optimization', h('b', { class: 'pzc-big', text: PZC.fmtBytes(o.saved_bytes) }), h('small', { class: 'pzc-hint', text: 'saved so far across ' + plural(o.optimized, 'optimized file') + ' (original size minus web copy, per view).' })),
        card2('Recent activity', more(o.recent, recentList, 8))));
  });
  const renderHostFile = async (id) => {
    const d = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'file', id, days: S.hostDays || 30 } }), it = d.item, n = d.period, ser = (k) => dayVals(d.series, n, k);
    const hrs = (() => { const m = {}; d.hours.forEach((x) => { m[x.hr.slice(0, 13)] = +x.v; }); return Array.from({ length: 48 }, (_, i) => { const t = new Date(Date.now() - (47 - i) * 36e5), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0') + ' ' + String(t.getHours()).padStart(2, '0'); return m[k] || 0; }); })();
    PZC.fill(el.content, h('div', { class: 'pzc-gal-bar' }, h('div', null, h('div', { class: 'pzc-title', text: it.name }), h('small', { class: 'pzc-hint', text: it.status === 'live' ? 'Live' : it.status === 'off' ? 'Turned off' : 'Expired' })), h('button', { class: 'pzc-btn', text: 'Back to Hosting', onclick: () => { location.hash = '#/hosting'; } })),
      h('div', { class: 'pzc-kpis' }, kpi('Views', abbr(it.views)), kpi('Downloads', abbr(it.downloads)), kpi('Bandwidth served', PZC.fmtBytes(it.bytes)), kpi('Visitors (est.)', abbr(d.uv), 'last ' + n + ' days'), kpi('Countries', String(d.countries.length)), kpi('Last accessed', ago(it.last_ts)), kpi('Average delivery', PZC.fmtBytes(it.views + it.downloads ? it.bytes / (it.views + it.downloads) : 0)), kpi('Errors', abbr(d.fails))),
      h('div', { class: 'pzc-hgrid' }, card2('Views per day', box(lineSvg(ser('views'), 'var(--accent)'))), card2('Bandwidth per day', box(barSvg(ser('bytes'), 'var(--accent)'))), card2('Last 48 hours', box(barSvg(hrs, 'var(--accent)'))),
        card2('Where it is opened', geoLive(d.countries), topList(d.countries.slice(0, 10), (r) => cname(r.cc), (r) => abbr(r.views))), card2('Embedded or direct', box(stackBar([['Embedded', d.embeds, 'var(--accent)'], ['Direct', d.direct, 'var(--ink-4)']]))),
        card2('Websites', topList(d.refs, (r) => r.host, (r) => abbr(r.v))), card2('File', h('small', { class: 'pzc-hint', text: 'Original ' + PZC.fmtBytes(it.size) + (it.opt_bytes ? ' · web copy ' + PZC.fmtBytes(it.opt_bytes) : '') + (it.optimize ? ' · smart optimization on' : '') }), h('div', { class: 'pzs-linkrow' }, h('input', { class: 'pzs-in', readonly: true, value: it.url }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Copy', onclick: async () => { await PZC.copyText(it.url); PZC.toast('Copied', 'ok'); } }))), card2('Recent activity', recentList(d.recent))));
  };

  async function hostedWarn(ids) {
    try {
      const r = await PZC.api('hosting.php', { method: 'GET', query: { mode: 'check', ids: ids.slice(0, 200).join(',') } }); if (!r.hosted) return true;
      return await PZC.confirm((r.hosted === 1 ? 'This file is' : r.hosted + ' of these files are') + ' being hosted (' + r.names.slice(0, 3).join(', ') + '). Deleting ' + (r.hosted === 1 ? 'it' : 'them') + ' may make the public link stop working. Continue?', { title: 'Hosted file', ok: 'Delete anyway', danger: true });
    } catch (_) { return true; }
  }
  let hubShown = false;
  function hubNudge(rc) {                                                    // once a day, when the Cloud holds less than 200 MB: offer Import
    try {
      const day = new Date().toDateString(); if (hubShown || !rc || rc.skipped || rc.used >= 200 * 1048576 || localStorage.getItem('pzc_hub_day') === day || document.querySelector('.pzn-overlay,.pzc-modal-back')) return;
      hubShown = true; localStorage.setItem('pzc_hub_day', day); setTimeout(() => window.PZCIntegrations && !document.querySelector('.pzn-overlay,.pzc-modal-back') && PZCIntegrations.hub('import'), 900); /* never on top of something already open */
    } catch (_) { }
  }
  function helpCard() {
    return h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Help' }), h('p', { class: 'pzc-hint', style: 'margin:6px 0 0' }, 'Having trouble? Visit our ', h('a', { href: '/help', target: '_blank', rel: 'noopener', text: 'Help Centre' }), ' or ', h('a', { href: '/contact', target: '_blank', rel: 'noopener', text: 'contact PhotoZone Graphy' }), '.'));
  }

  /* =========================================================== settings page */
  function renderSettings() {
    const st = settings(), q = S.quota || {};
    const row = (label, hint, ctl) => h('div', { class: 'pzc-set-row' }, h('div', null, h('b', { text: label }), hint ? h('small', { text: hint }) : null), ctl);
    const toggle = (obj, key) => { const i = h('input', { type: 'checkbox' }); i.checked = !!obj[key]; i.addEventListener('change', () => { obj[key] = i.checked; savePrefs(); applyAppearance(); }); return h('label', { class: 'pzc-tgl' }, i, h('span')); };
    const select = (obj, key, opts) => { const sel = h('select', { class: 'pzc-select' }, opts.map(([v, t]) => h('option', { value: v, text: t }))); sel.value = String(obj[key]); sel.addEventListener('change', () => { obj[key] = typeof obj[key] === 'number' ? Number(sel.value) : sel.value; savePrefs(); applyAppearance(); }); return sel; };
    const sort = h('select', { class: 'pzc-select' }, [['taken:desc', 'Date taken · newest'], ['taken:asc', 'Date taken · oldest'], ['added:desc', 'Date added · newest'], ['name:asc', 'Name A–Z'], ['size:desc', 'Largest first']].map(([v, t]) => h('option', { value: v, text: t })));
    sort.value = prefs.sort + ':' + prefs.dir; sort.addEventListener('change', () => { [prefs.sort, prefs.dir] = sort.value.split(':'); savePrefs(); });
    const cacheLbl = h('small', { text: '' }), paintCache = () => { cacheLbl.textContent = 'Using ' + PZC.fmtBytes(PZCViewer.cache.size()) + ' on this device.'; };
    paintCache();
    const cacheLimit = h('select', { class: 'pzc-select' }, [[100, '100 MB'], [250, '250 MB'], [500, '500 MB'], [1000, '1 GB']].map(([v, t]) => h('option', { value: v, text: t })));
    cacheLimit.value = String(Number(localStorage.getItem('pzc_cache_mb')) || 250); cacheLimit.addEventListener('change', () => { try { localStorage.setItem('pzc_cache_mb', cacheLimit.value); } catch (_) { } });
    const shortcuts = [['Space / K', 'Play or pause'], ['J / L', 'Back / forward 10 s'], ['M', 'Mute'], ['F', 'Fullscreen'], ['< / >', 'Speed'], ['R', 'Change what happens when a video ends'], ['← / →', 'Previous / next'],
    ['+ / − / 0', 'Zoom in / out / reset'], ['I', 'Details'], ['Esc', 'Close'], ['Ctrl+A', 'Select everything in this view'], ['Ctrl+S', 'Save in the notepad'], ['Ctrl+Enter', 'Run in the notepad'], ['/', 'Search'], ['[', 'Hide / show the site sidebar']];
    PZC.fill(el.content, h('div', { class: 'pzc-set' },
      generalCard(row, select, toggle),
      appearanceCard(row, toggle, select),
      h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Browsing' }), row('Default sort', '', sort), row('Thumbnail size', '', select(prefs, 'density', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])), row('Group photos by day', '', toggle(prefs, 'group'))),
      h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Viewer & video' }), row('Play videos automatically', 'Videos start as soon as you open them.', toggle(st, 'autoplay')),
        row('When a video ends', '', select(st, 'endAction', [['loop', 'Replay it'], ['stop', 'Stop'], ['next', 'Play the next one']])), row('Start videos muted', '', toggle(st, 'muted')),
        row('Default speed', '', select(st, 'rate', [[0.5, '0.5×'], [0.75, '0.75×'], [1, 'Normal'], [1.25, '1.25×'], [1.5, '1.5×'], [2, '2×']]))),
      h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Privacy' }), row('Show camera details', 'Camera, lens, ISO, aperture and shutter in the viewer. Your location is never collected or stored.', toggle(st, 'showCamera'))),
      storageCard(row),
      helpCard(),
      securityCard(row, select),
      reviewCard(row, select),
      visionCard(row, toggle, select),
      duplicatesCard(row),
      h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Recently viewed images' }), row('Keep on this device', 'So photos you opened recently load instantly.', cacheLimit),
        row('Saved images', null, h('div', { class: 'pzc-row' }, cacheLbl, h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Clear', onclick: async () => { await PZCViewer.cache.clear(); paintCache(); PZC.toast('Cleared', 'ok'); } })))),
      h('section', { class: 'pzc-set-card' }, h('h3', { text: 'Keyboard shortcuts' }), h('div', { class: 'pzc-keys' }, shortcuts.map(([k, d]) => h('div', null, h('kbd', { text: k }), h('span', { text: d })))))));
  }

  /* =========================================================== shared links view */
  const linkLine = (s) => s.url
    ? h('div', { class: 'pzc-linkline' }, h('input', { class: 'pzc-input', readonly: true, value: s.url, 'aria-label': 'Share link', onfocus: (e) => e.target.select() }), h('button', { class: 'pzc-btn pzc-btn-sm', text: 'Copy', onclick: async (e) => { if (await PZC.copyText(s.url)) e.target.textContent = 'Copied ✓'; } }))
    : h('div', { class: 'pzc-hint', text: 'This link was made before links were stored.' });
  /* Shared access: Cloud share links, client galleries and Transfers in one place */
  const SA = { show: 'live', kind: '', page: 0, focus: null };
  const SA_KIND = { share: 'Cloud Share', gallery: 'Client gallery', transfer: 'Transfer' };
  const SA_STATUS = { active: 'Active', soon: 'Expiring soon', expired: 'Expired', off: 'Turned off' };
  const SA_PER_PAGE = 15;
  const saExpiry = (s) => (s.expires_ts ? (s.status === 'expired' ? 'Expired ' : 'Expires ') + PZC.fmtTs(s.expires_ts) : 'No expiry date');
  const saDownloads = (s) => (!s.download ? 'Downloads not allowed' : 'Downloads allowed' + (s.download_limit ? ' (limit ' + s.download_limit + (s.kind === 'transfer' ? ' per file)' : ')') : ''));

  async function saRevoke(s) {
    const what = s.kind === 'gallery' ? 'Clients can no longer open this gallery. You can publish it again later.' : 'Anyone with this link will lose access immediately.';
    if (!(await PZC.confirm(what, { title: 'Turn off “' + s.title + '”?', ok: 'Turn off', danger: true }))) return false;
    if (s.kind === 'share') await PZC.api('shares.php', { body: { action: 'revoke', share_id: s.id } });
    else if (s.kind === 'gallery') await PZC.api('galleries.php', { body: { action: 'status', id: s.id, status: 'disabled' } });
    else {                                                    // Transfer's own endpoint: same sign-in, same CSRF token
      const res = await fetch('/transfer/api/manage-transfer.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: C.csrf, transfer_id: s.id, action: 'revoke' }) });
      const d = await res.json().catch(() => null);
      if (!res.ok) throw new Error((d && d.error) || 'The transfer could not be turned off.');
    }
    logActivity('share', 'Turned off ' + SA_KIND[s.kind].toLowerCase() + ' “' + s.title + '”');
    PZC.toast('Turned off', 'ok');
    return true;
  }

  function saContents(s) {
    const box = h('div', { class: 'pzc-sa-files' }, h('p', { class: 'pzc-hint', text: 'Loading…' }));
    PZC.modal({ title: s.title, body: box, actions: [{ label: 'Close', primary: true }] });
    PZC.api('shared-access.php', { method: 'GET', query: { contents: s.kind, id: s.id } }).then((r) => {
      if (!r.files.length) return box.replaceChildren(h('p', { class: 'pzc-hint', text: 'No files.' }));
      box.replaceChildren(h('ul', null, r.files.map((f) => h('li', null, h('span', { text: f.name }), h('small', { text: (f.trashed ? 'In trash · ' : '') + PZC.fmtBytes(f.size) })))),
        r.more ? h('p', { class: 'pzc-hint', text: 'The first 100 files are listed.' }) : null);
    }).catch((e) => box.replaceChildren(h('p', { class: 'pzc-hint', text: e.message })));
  }

  const renderShares = act(async () => {
    const tok = S.token;
    const [r, openRes] = await Promise.all([PZC.api('shared-access.php', { method: 'GET' }), PZC.api('share-options.php', { method: 'GET' }).catch(() => ({ open: {} }))]);
    if (tok !== S.token) return;
    const openMap = openRes.open || {};
    const live = (s) => s.status === 'active' || s.status === 'soon';
    const test = { live, soon: (s) => s.status === 'soon', expired: (s) => !live(s), all: () => true };
    const list = h('div', { class: 'pzc-sa-list' }), bar = h('div', { class: 'pzc-sa-bar' }), pager = h('div', { class: 'pzc-sa-pager' });
    const kind = h('select', { class: 'pzc-select', 'aria-label': 'Service' }, [['', 'All services'], ['share', 'Cloud Share'], ['gallery', 'Client galleries'], ['transfer', 'Transfers']].map(([v, t]) => h('option', { value: v, text: t })));
    kind.value = SA.kind;
    kind.addEventListener('change', () => { SA.kind = kind.value; SA.page = 0; paint(); });
    const focus = SA.focus; SA.focus = null;
    if (focus) { SA.show = 'all'; SA.kind = kind.value = ''; const i = r.items.findIndex((s) => s.kind === focus.kind && s.id === focus.id); SA.page = i < 0 ? 0 : Math.floor(i / SA_PER_PAGE); }

    function card(s) {
      const act2 = (label, fn, cls) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm' + (cls || ''), text: label, onclick: act(fn) });
      const buttons = [act2('Contents', async () => saContents(s))];
      if (s.kind === 'share') {
        if (live(s)) {
          buttons.push(act2('Settings and email', async () => PZCShare.show({ id: s.id, url: s.url, expires_ts: s.expires_ts, item_count: s.count }, shareCtx())));
          const open = act2(openMap[s.id] === false ? 'Opening: off' : 'Opening: on', async () => { const on = openMap[s.id] === false; await PZC.api('share-options.php', { body: { share_id: s.id, allow_open: on } }); openMap[s.id] = on; open.textContent = on ? 'Opening: on' : 'Opening: off'; });
          open.title = 'Let visitors open, play and run files in the page';
          buttons.push(open);
        }
      } else if (s.kind === 'gallery') buttons.push(act2('Gallery settings', async () => PZC.galleries.openSettings(s.id, renderShares)));
      else buttons.push(act2(r.analytics ? 'Open analytics' : 'Open in Transfer', async () => window.open(r.analytics ? '/transfer/analytics.php?id=' + s.id : '/transfer/create', '_blank', 'noopener')));
      if (live(s)) buttons.push(act2('Turn off', async () => { if (await saRevoke(s)) renderShares(); }, ' pzc-btn-danger'));
      else if (s.kind === 'share') buttons.push(act2('Remove from list', async () => { await PZC.api('shares.php', { body: { action: 'delete', share_id: s.id } }); renderShares(); }));
      const meta = [plural(s.count, 'file'), saExpiry(s), saDownloads(s)];
      if (s.password) meta.push('Password');
      if (s.views !== null) meta.push(plural(s.views, 'view'));
      if (s.downloads) meta.push(plural(s.downloads, 'download'));
      return h('article', { class: 'pzc-sa-item' + (focus && focus.kind === s.kind && focus.id === s.id ? ' focus' : '') },
        h('div', { class: 'pzc-sa-top' }, h('b', { text: s.title }), h('span', { class: 'pzc-sa-kind', text: SA_KIND[s.kind] }), h('span', { class: 'pzc-sa-status ' + s.status, text: SA_STATUS[s.status] })),
        h('p', { class: 'pzc-sa-meta', text: meta.join(' · ') }),
        s.url && live(s) ? linkLine(s) : (live(s) ? h('p', { class: 'pzc-hint', text: s.kind === 'transfer' ? 'The full link was shown when this transfer was created.' : 'This link was made before links were stored.' }) : null),
        h('div', { class: 'pzc-sa-actions' }, buttons));
    }

    function paint() {
      const pool = r.items.filter((s) => !SA.kind || s.kind === SA.kind);
      bar.replaceChildren(...[['live', 'Active'], ['soon', 'Expiring soon'], ['expired', 'Expired or off'], ['all', 'All']].map(([k, t]) =>
        h('button', { type: 'button', class: 'pzc-chip' + (SA.show === k ? ' on' : ''), 'aria-pressed': String(SA.show === k), text: t + ' (' + pool.filter(test[k]).length + ')', onclick: () => { SA.show = k; SA.page = 0; paint(); } })), kind);
      const rows = pool.filter(test[SA.show]), pages = Math.max(1, Math.ceil(rows.length / SA_PER_PAGE));
      SA.page = Math.min(SA.page, pages - 1);
      list.replaceChildren(...rows.slice(SA.page * SA_PER_PAGE, (SA.page + 1) * SA_PER_PAGE).map(card));
      if (!rows.length) list.replaceChildren(h('div', { class: 'pzc-empty' }, h('h2', { text: r.items.length ? 'Nothing in this filter' : 'Nothing is shared' }),
        h('p', { text: r.items.length ? 'Choose another filter above.' : 'Share links, client galleries and transfers you create appear here.' })));
      pager.hidden = pages < 2;
      pager.replaceChildren(h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Previous', disabled: SA.page === 0, onclick: () => { SA.page--; paint(); } }),
        h('span', { class: 'pzc-hint', text: 'Page ' + (SA.page + 1) + ' of ' + pages }), h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Next', disabled: SA.page >= pages - 1, onclick: () => { SA.page++; paint(); } }));
    }
    paint();
    PZC.fill(el.content, bar, list, pager);
    const f = list.querySelector('.focus'); if (f) f.scrollIntoView({ block: 'center' });
  });

  /* =========================================================== buy storage */
  const buyStorage = () => { location.href = C.membershipUrl || 'https://photozonegraphy.com/membership/#cloud'; };
  $('pzcBuyStorage').addEventListener('click', buyStorage);

  /* =========================================================== upload tray */
  const rows = new Map();
  let trayHide = null, announced = 0;
  function stateText(it) {
    const t = it.size + (it.previewBlob ? it.previewBlob.size : 0), pct = t ? Math.min(99, Math.round(((it.origLoaded + it.prevLoaded) / t) * 100)) : 0;
    switch (it.status) {
      case 'queued': return 'Waiting…'; case 'preparing': return 'Preparing preview…'; case 'ready': case 'registering': return 'Starting…';
      case 'uploading': return 'Uploading ' + pct + '% · ' + PZC.fmtBytes(Math.min(it.size, it.origLoaded)) + ' of ' + PZC.fmtBytes(it.size);
      case 'finalizing': return 'Verifying…'; case 'done': return 'Uploaded · ' + PZC.fmtBytes(it.size);
      case 'canceled': return 'Canceled'; default: return it.error || 'Failed';
    }
  }
  function renderTray() {
    const s = U.summary(), items = U.items;
    el.tray.hidden = !items.length;
    if (!items.length) { rows.clear(); el.tray.replaceChildren(); return; }
    clearTimeout(trayHide);
    const busy = s.active > 0;
    let head = $('pzcTrayHead');
    if (!head) {
      el.tray.replaceChildren(h('div', { class: 'pzc-tray-head', id: 'pzcTrayHead' }, h('div', { class: 'pzc-tray-top' }, h('b', { id: 'pzcTrayTitle' }),
        h('button', { type: 'button', class: 'pzc-icon-btn', id: 'pzcTrayMin', 'aria-label': 'Minimise', onclick: () => el.tray.classList.toggle('min') }, PZC.icon('minus')),
        h('button', { type: 'button', class: 'pzc-icon-btn', id: 'pzcTrayX', onclick: () => { if (U.isBusy()) { PZC.confirm('Cancel the uploads that are still running?', { title: 'Cancel uploads?', ok: 'Cancel uploads', danger: true }).then((y) => y && U.cancelAll()); } else { U.clearFinished(); } } }, PZC.icon('x'))),
        h('div', { class: 'pzc-bar' }, h('div', { class: 'pzc-bar-fill', id: 'pzcTrayBar' })), h('div', { class: 'pzc-tray-sub' }, h('span', { id: 'pzcTrayL' }), h('span', { id: 'pzcTrayR' }))),
        h('div', { class: 'pzc-tray-list', id: 'pzcTrayList' }));
    }
    $('pzcTrayTitle').textContent = busy ? 'Uploading ' + (s.done + 1 > s.count ? s.count : s.done + 1) + ' of ' + s.count : s.failed ? s.done + ' uploaded · ' + s.failed + ' failed' : 'Upload complete';
    $('pzcTrayX').setAttribute('aria-label', busy ? 'Cancel all uploads' : 'Close');
    const bar = $('pzcTrayBar'); bar.style.width = s.percent + '%'; bar.classList.toggle('done', !busy && !s.failed); bar.classList.toggle('err', !busy && s.failed > 0);
    $('pzcTrayL').textContent = busy ? PZC.fmtBytes(s.loaded) + ' of ' + PZC.fmtBytes(s.total) : (s.rejected ? s.rejected + ' skipped' : '');
    $('pzcTrayR').textContent = busy ? (s.speed > 1024 ? PZC.fmtBytes(s.speed) + '/s · ' + PZC.fmtDuration(s.eta) + ' left' : 'Starting…') : s.failed ? 'Retry failed ones below' : '';
    const list = $('pzcTrayList'), ids = new Set();
    const order = items.slice().sort((a, b) => (['done', 'canceled'].includes(a.status) ? 1 : 0) - (['done', 'canceled'].includes(b.status) ? 1 : 0)).slice(0, 80);
    order.forEach((it, idx) => {
      ids.add(it.id);
      let r = rows.get(it.id);
      if (!r) {
        r = { root: h('div', { class: 'pzc-up-row' }), thumb: h('div', { class: 'pzc-up-thumb', text: PZC.extOf(it.name).slice(0, 4) }), name: h('div', { class: 'pzc-up-name', title: it.name, text: it.name }), state: h('span'), pct: h('span'), fill: h('div', { class: 'pzc-bar-fill' }), btn: h('button', { type: 'button', class: 'pzc-icon-btn' }), img: null };
        r.btn.addEventListener('click', () => { if (it.status === 'error') U.retry(it.id); else U.cancel(it.id); });
        r.stateRow = h('div', { class: 'pzc-up-state' }, r.state);
        r.root.append(r.thumb, h('div', { class: 'pzc-up-main' }, r.name, r.stateRow, h('div', { class: 'pzc-bar' }, r.fill)), r.btn);
        rows.set(it.id, r);
      }
      if (it.thumbUrl && !r.img) { r.img = h('img', { src: it.thumbUrl, alt: '' }); r.thumb.replaceChildren(r.img); }
      r.state.textContent = stateText(it);
      r.stateRow.classList.toggle('err', it.status === 'error');
      const t = it.size + (it.previewBlob ? it.previewBlob.size : 0);
      r.fill.style.width = (it.status === 'done' ? 100 : t ? Math.min(99, ((it.origLoaded + it.prevLoaded) / t) * 100) : 0) + '%';
      if (it.status === 'done' && !it._flown && r.img) { it._flown = true; flyThumb(r.thumb); }
      r.fill.classList.toggle('done', it.status === 'done'); r.fill.classList.toggle('err', it.status === 'error');
      const showBtn = !['done', 'canceled'].includes(it.status) && !(it.status === 'error' && it.rejected);
      r.btn.hidden = !showBtn;
      if (showBtn) { const k = it.status === 'error' ? 'retry' : 'x'; if (r.btn.dataset.k !== k) { r.btn.dataset.k = k; r.btn.replaceChildren(PZC.icon(k)); r.btn.setAttribute('aria-label', k === 'retry' ? 'Retry' : 'Cancel upload'); } }
      if (list.children[idx] !== r.root) list.insertBefore(r.root, list.children[idx] || null);
    });
    for (const [id, r] of rows) if (!ids.has(id)) { r.root.remove(); rows.delete(id); }
    if (!busy && s.done > announced && !s.failed) { PZC.toast(plural(s.done, 'file') + ' uploaded', 'ok'); announced = s.done; trayHide = setTimeout(() => { if (!U.isBusy() && !U.items.some((i) => i.status === 'error')) U.clearFinished(); }, 9000); }
    if (busy) announced = 0;
    if (wasBusy && !busy) maybeRefresh(true);
    wasBusy = busy;
  }
  U.onChange = renderTray;
  /* The list is refreshed calmly: after at least 6 files are verified and 12 s apart, plus once when everything finished. */
  let committedSince = 0, lastRefresh = 0, lastQuota = 0, chip = null, wasBusy = false;
  function hideNewChip() { if (chip) { chip.remove(); chip = null; } }
  function showNewChip(message) {
    if (!chip) { chip = h('button', { type: 'button', class: 'pzc-newchip', onclick: () => { window.scrollTo({ top: 0 }); reloadFresh(); } }); document.body.append(chip); }
    chip.textContent = message || plural(committedSince, 'new file') + ' added · Show';
  }
  function reloadFresh() { committedSince = 0; lastRefresh = Date.now(); hideNewChip(); reload(); }
  function maybeRefresh(final) {
    if (!committedSince) return;
    if (!final && !(committedSince >= 6 && Date.now() - lastRefresh > 12000)) return;
    if (!['photos', 'folders', 'favorites'].includes(S.view)) return;
    if (lb.root || S.sel.size || document.querySelector('.pzc-modal-back') || window.scrollY >= 400) return showNewChip();
    reloadFresh();
  }
  /* ---------- device sync: pick up changes made on your other devices ---------- */
  const SYNCED = ['photos', 'folders', 'favorites', 'trash', 'shares', 'galleries'];
  let syncRev = null, syncBusy = false, lastTouch = Date.now(), lastSync = 0;
  async function checkSync() {
    if (syncBusy || document.hidden || Date.now() - lastTouch > 30 * 60000 || Date.now() - lastSync < 8000) return;
    syncBusy = true; lastSync = Date.now();
    try {
      const r = await PZC.api('sync.php', { method: 'GET', query: { device: PZC.deviceId } });
      if (r.locked) return;
      const changed = syncRev !== null && r.rev !== syncRev;
      syncRev = r.rev;
      if (!changed) return;
      refreshQuota();
      if (!SYNCED.includes(S.view)) return;
      if (lb.root || S.sel.size || U.isBusy() || document.querySelector('.pzc-modal-back,.pzn-overlay') || window.scrollY >= 400) return showNewChip('Changed on another device · Show');
      reloadFresh();
    } catch (_) { /* offline or signed out: tried again later */ } finally { syncBusy = false; }
  }
  setInterval(checkSync, 30000);
  ['focus', 'online', 'visibilitychange'].forEach((ev) => window.addEventListener(ev, () => { lastTouch = Date.now(); checkSync(); }));
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { lastTouch = Date.now(); }, { capture: true, passive: true }));
  setTimeout(checkSync, 2000);

  U.onCommitted = (n) => {
    committedSince += n || 0;
    if (Date.now() - lastQuota > 10000) { lastQuota = Date.now(); refreshQuota(); }
    maybeRefresh(false);
  };

  async function startUploads(files) {
    if (!files.length) return;
    let q = S.quota;
    try { q = await loadQuota(); } catch (_) { /* fall back to the last known numbers */ }
    const hint = q && q.trash_bytes > 0 ? ' Emptying the trash would free ' + PZC.fmtBytes(q.trash_bytes) + '.' : '';
    if (q && (q.is_over_quota || q.remaining_bytes <= 0)) return PZC.toast('Your storage is full.' + hint, 'err', 7000);
    let left = q ? q.remaining_bytes : Infinity, fit = [], skipped = 0;
    for (const f of files) { const need = f.size + 45000; if (need <= left) { fit.push(f); left -= need; } else skipped++; }
    if (skipped) PZC.toast(skipped + ' of ' + files.length + ' files do not fit in your free space and were skipped.' + hint, 'err', 8000);
    if (!fit.length) return;
    // Dropped / chosen FOLDERS: create the folder tree first, then upload every file into its own folder
    const dirOf = (f) => { const r = f.webkitRelativePath || f._relPath || '', i = r.lastIndexOf('/'); return i > 0 ? r.slice(0, i) : ''; };
    const dirs = [...new Set(fit.map(dirOf).filter(Boolean))], map = {};
    if (dirs.length) {
      try { for (const part of chunks(dirs, 100)) Object.assign(map, (await PZC.api('folders.php', { body: { action: 'ensure_paths', parent_id: uploadFolder(), paths: part } })).map); invalidateTree(); }
      catch (e) { return PZC.toast(e.message, 'err'); }
    }
    const groups = new Map();
    fit.forEach((f) => { const d = dirOf(f), fid = d ? map[d] : uploadFolder(); if (!groups.has(fid)) groups.set(fid, []); groups.get(fid).push(f); });
    let rejected = 0;
    for (const [fid, list] of groups) rejected += (await U.enqueue(list, fid)).rejected;
    const r = { rejected };
    if (dirs.length) PZC.toast('Uploading ' + plural(dirs.length, 'folder') + ' with their files…');
    if (r.rejected) PZC.toast(plural(r.rejected, 'file') + ' skipped — see the upload panel for why.', 'err');
    el.tray.classList.remove('min'); renderTray();
  }
  let uploadDlg = null;
  function openUploadDialog() {
    if (uploadDlg) return;
    const zone = h('div', { class: 'pzc-dz', tabindex: '0', role: 'button', 'aria-label': 'Drop files here' }, PZC.icon('upload', 36), h('b', { text: 'Drag & drop files or folders here' }), h('span', { text: 'or choose them from your device' }),
      h('div', { class: 'pzc-row', style: 'justify-content:center' }, h('button', { type: 'button', class: 'pzc-btn pzc-btn-primary', onclick: () => $('pzcFileInput').click() }, 'Choose files'), h('button', { type: 'button', class: 'pzc-btn', onclick: () => $('pzcFolderInput').click() }, 'Choose folder')));
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', act(async (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.remove('over'); const files = await U.collectFromDataTransfer(e.dataTransfer); closeUploadDialog(); await startUploads(files); }));
    uploadDlg = PZC.modal({
      title: 'Upload to ' + (S.view === 'folders' && S.crumbs.length ? S.crumbs[S.crumbs.length - 1].name : 'your Cloud'), body: h('div', null, zone, h('p', { class: 'pzc-hint', style: 'text-align:center', text: 'Folders keep their structure. You can also drop files anywhere on the page.' })),
      onClose: () => { uploadDlg = null; }, actions: [{ label: 'Close' }]
    });
  }
  function closeUploadDialog() { if (uploadDlg) uploadDlg.close(true); }
  $('pzcUploadBtn').addEventListener('click', openUploadDialog);
  const picked = (e) => { const f = Array.from(e.target.files || []); e.target.value = ''; closeUploadDialog(); act(startUploads)(f); };
  $('pzcFileInput').addEventListener('change', picked);
  $('pzcFolderInput').addEventListener('change', picked);

  /* drag files / folders from the desktop anywhere on the page */
  let dragDepth = 0;
  const fileDrag = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  window.addEventListener('dragenter', (e) => { if (fileDrag(e) && !document.querySelector('.pzc-dz')) { dragDepth++; el.veil.hidden = false; } });
  window.addEventListener('dragleave', (e) => { if (fileDrag(e) && --dragDepth <= 0) { dragDepth = 0; el.veil.hidden = true; } });
  window.addEventListener('dragover', (e) => { if (fileDrag(e)) e.preventDefault(); });
  window.addEventListener('drop', act(async (e) => {
    if (!fileDrag(e)) return;
    e.preventDefault(); dragDepth = 0; el.veil.hidden = true;
    await startUploads(await U.collectFromDataTransfer(e.dataTransfer));
  }));

  /* =========================================================== search, nav, keyboard, boot */
  const runSearch = () => { const v = el.search.value.trim(); el.clear.hidden = !el.search.value; if (v === S.q) return; S.q = v; if (NOBROWSE.includes(S.view)) location.hash = '#/photos'; else reload(); };
  el.search.addEventListener('input', PZC.debounce(runSearch, 380));
  $('pzcSearchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });
  el.clear.addEventListener('click', () => { el.search.value = ''; runSearch(); el.search.focus(); });

  document.addEventListener('keydown', (e) => {
    if (lb.root || document.querySelector('.pzc-modal-back') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || (e.target || {}).isContentEditable || document.documentElement.classList.contains('cs-open')) { return; }      // never while typing, or in Codespace
    if (e.key === 'Escape' && S.sel.size) applySel(selIds(), false);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && S.files.length && !NOBROWSE.includes(S.view)) { e.preventDefault(); selectAllMatching(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel.size) { e.preventDefault(); (S.view === 'trash' ? doDelete : doTrash)(selIds()); }
    else if (e.key === '/') { e.preventDefault(); el.search.focus(); }
  });

  const moreBtn = document.querySelector('.pzc-tabbar [data-more]');
  if (moreBtn) moreBtn.addEventListener('click', (e) => {
    e.preventDefault(); PZC.menu(moreBtn, [{ label: 'Galleries', icon: 'gallery', onClick: () => { location.hash = '#/galleries'; } }, { label: 'Shared access', icon: 'share', onClick: () => { location.hash = '#/shares'; } }, { label: 'Trash', icon: 'trash', onClick: () => { location.hash = '#/trash'; } },
    { label: 'Import from this device', icon: 'upload', onClick: () => importDevice() }, ...(window.PZCPwa && !PZCPwa.installed() ? [{ label: 'Install as app', icon: 'download', onClick: () => PZCPwa.install() }] : []), ...(settings().showHosting ? [{ label: 'Hosting', icon: 'link', onClick: () => { location.hash = '#/hosting'; } }] : []), { label: 'Codespace', icon: 'code', onClick: () => { location.hash = '#/codespace'; } }, { label: 'People & pets', icon: 'people', onClick: () => { location.hash = '#/people'; } }, { label: 'Duplicates', icon: 'dup', onClick: () => { location.hash = '#/duplicates'; } }, { label: 'Settings', icon: 'gear', onClick: () => { location.hash = '#/settings'; } }, { label: 'Storage', icon: 'cloud', onClick: () => showStorage() }]);
  });
  PZC.hydrateIcons();
  applyAppearance();
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest || !e.target.closest('.pzc-tile,.pzc-folder,.pzc-cs-row,[data-ctx]')) e.preventDefault(); }, true);   // only Cloud's own menus open
  document.addEventListener('keydown', (e) => { const k = (e.key || '').toLowerCase(); if (e.key === 'F12' || (e.ctrlKey && !e.altKey && (k === 'u' || k === 's' && false)) || (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(k))) e.preventDefault(); });
  if (!location.hash && settings().startPage && settings().startPage !== 'photos') location.hash = '#/' + settings().startPage;
  if (prefs.sortV !== 2) { prefs.sort = 'added'; prefs.dir = 'desc'; prefs.sortV = 2; savePrefs(); }
  lockGate().then(() => { refreshQuota(); route(); startIdleLock(); setTimeout(dailyReview, 3000); });
  /* People & pets: after you turn it on once, new photos are scanned by themselves while Cloud is open. */
  async function autoScan(force) {
    const st = settings();
    if (!st.vision || st.visionAuto !== true || st.visionPaused || !window.PZCVision || !PZCVision.supported() || PZCVision.state.running || document.hidden) return;
    const net = navigator.connection;
    if (net && (net.saveData || net.type === 'cellular')) return;                      // never spend mobile data on its own
    let last = 0; try { last = +localStorage.getItem('pzc_scan_at') || 0; } catch (_) { }
    if (!force && Date.now() - last < 2 * 3600000) return;
    try { if (navigator.getBattery) { const b = await navigator.getBattery(); if (!b.charging && b.level < 0.3) return; } } catch (_) { }
    try {
      await PZCVision.scanLibrary({ background: true, autoTag: st.visionTag !== false, strict: st.visionStrict, models: levelModels(st.visionLevel) });
      if (!PZCVision.state.stop) localStorage.setItem('pzc_scan_at', String(Date.now()));
      if (S.view === 'people') renderPeople();
    } catch (e) { console.warn('[PZC] background scan:', e.message); }
  }
  setTimeout(() => autoScan(false), 12000);
  setInterval(() => autoScan(false), 15 * 60000);
  let scanAfterUpload;
  setTimeout(() => { if (window.PZCUploader) { const o2 = PZCUploader.onCommitted; PZCUploader.onCommitted = function () { clearTimeout(scanAfterUpload); scanAfterUpload = setTimeout(() => autoScan(true), 30000); if (o2) o2.apply(this, arguments); }; } }, 0);
  setTimeout(() => { if (window.PZCUploader) { const oc = PZCUploader.onCommitted; PZCUploader.onCommitted = function (n) { logActivity('upload', plural(n, 'file') + ' uploaded'); if (oc) oc.apply(this, arguments); }; } }, 0);
})();
