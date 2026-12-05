/* Team Admin: cards, individual pages, visits and page text. All text from the server is put in with textContent. */
(function () {
  'use strict';
  var CFG = window.TA || {}, BASE = '/admin/admin_team_page';
  var $ = function (id) { return document.getElementById(id); };
  var TABS = {
    jury: { label: 'Current jury', page: 'juror page', path: '/Juror/', title: 'Juror', card: true },
    past: { label: 'Past jury', page: 'juror page', path: '/Juror/', title: 'Juror', card: true },
    team: { label: 'Team', page: 'staff page', path: '/staff/', title: '', card: false },
    amb: { label: 'Ambassadors', page: 'ambassador page', path: '/amb/', title: 'Ambassador', card: true }
  };
  var state = { tab: 'jury', rows: [], id: null, pages: [], dirty: false, token: 0 };

  function el(tag, props, kids) {
    var n = document.createElement(tag), p = props || {};
    Object.keys(p).forEach(function (k) {
      if (k === 'text') n.textContent = p[k];
      else if (k === 'on') Object.keys(p[k]).forEach(function (e) { n.addEventListener(e, p[k][e]); });
      else if (k in n && k !== 'list') n[k] = p[k];
      else n.setAttribute(k, p[k]);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.append(c); });
    return n;
  }
  var msgTimer;
  function say(text, bad) {
    var m = $('msg'); m.textContent = text; m.classList.toggle('bad', !!bad); clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(function () { m.textContent = ''; }, bad ? 12000 : 6000);
  }
  function fail(e) { say(e && e.message ? e.message : 'Something went wrong.', true); }
  async function read(r) {
    var j;
    try { j = await r.json(); } catch (e) { throw new Error('The server did not answer properly (HTTP ' + r.status + '). Reload the page.'); }
    if (!j.ok) throw new Error(j.error || 'Request failed.');
    return j;
  }
  function get(api, params) { return fetch(BASE + '?' + new URLSearchParams(Object.assign({ api: api }, params || {})), { credentials: 'same-origin' }).then(read); }
  function post(api, data) { return fetch(BASE + '?api=' + api, { method: 'POST', credentials: 'same-origin', body: new URLSearchParams(Object.assign({ csrf: CFG.csrf }, data || {})) }).then(read); }
  /* one action at a time per button, so a double click cannot make two entries */
  function busy(btn, fn) {
    return async function (e) {
      if (e) e.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true;
      try { await fn(); } catch (x) { fail(x); }
      btn.disabled = false;
    };
  }
  function button(text, fn, cls) { var b = el('button', { type: 'button', text: text, className: cls || '' }); b.addEventListener('click', busy(b, fn)); return b; }
  function face(src) { return src ? el('img', { src: src, alt: '', className: 'face', loading: 'lazy' }) : el('span', { className: 'face', text: '?' }); }
  function leave() { return !state.dirty || window.confirm('Leave without saving your changes?'); }
  var num = function (n) { return Number(n || 0).toLocaleString('en-US'); };

  /* ───────── tabs ───────── */
  async function show(tab) {
    state.tab = tab; state.id = null; state.dirty = false;
    document.querySelectorAll('nav button[data-tab]').forEach(function (b) { var on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    $('v-list').hidden = !TABS[tab]; $('v-pages').hidden = tab !== 'pages'; $('v-texts').hidden = tab !== 'texts';
    $('heading').textContent = TABS[tab] ? TABS[tab].label : (tab === 'pages' ? 'All pages and visits' : 'Page text');
    history.replaceState(null, '', '#' + tab);
    if (TABS[tab]) {
      $('q').value = ''; $('editor').replaceChildren(el('p', { className: 'muted', text: 'Choose an entry, or press Add.' }));
      $('list').replaceChildren(el('li', { className: 'muted', text: 'Loading...' })); $('oldTeam').hidden = true;
      await loadList();
    } else if (tab === 'pages') await loadPages();
    else await loadTexts();
  }

  async function loadList() {
    var tab = state.tab, j = await get('list', { tab: tab });
    if (tab !== state.tab) return;
    state.rows = j.rows;
    Object.keys(j.counts).forEach(function (k) { var s = document.querySelector('[data-count="' + k + '"]'); if (s) s.textContent = j.counts[k]; });
    drawList();
    var old = $('oldTeam');
    old.replaceChildren(); old.hidden = !j.old.length;
    if (j.old.length) {
      old.append(el('h3', { text: 'Names in the older team list' }), el('p', { className: 'muted', text: 'The Team page does not show these. Make a staff page for the ones who should appear.' }));
      j.old.forEach(function (o) { old.append(el('div', { className: 'actions' }, [el('span', { text: o.name + (o.title ? ', ' + o.title : '') }), button('Make a staff page', async function () { await editor(0, o); })])); });
    }
  }

  function drawList() {
    var q = $('q').value.trim().toLowerCase(), list = $('list');
    var rows = state.rows.filter(function (r) { return !q || (r.name + ' ' + r.title + ' ' + r.country).toLowerCase().indexOf(q) >= 0; });
    list.replaceChildren();
    var note = $('listNote'), bad = state.rows.filter(function (r) { return r.warn.length; }).length;
    note.hidden = !bad; note.textContent = bad ? '* ' + bad + (bad === 1 ? ' entry needs' : ' entries need') + ' attention. The reason is written under the name.' : '';
    if (!rows.length) { list.append(el('li', { className: 'muted', text: state.rows.length ? 'Nothing matches.' : 'This list is empty. Press Add.' })); return; }
    rows.forEach(function (r) {
      var i = state.rows.indexOf(r);
      var info = el('span', {}, [
        el('span', { text: r.name }),
        el('span', { className: 'muted', text: [r.title, r.country, r.active ? '' : 'Hidden'].filter(Boolean).join(', ') }),
        el('span', { className: 'muted', text: r.page ? r.page.url + (r.account ? ', @' + r.account : '') + (r.visits ? ', ' + num(r.visits.v30) + ' visits in 30 days' : '') : '' })
      ].concat(r.warn.map(function (w) { return el('span', { className: 'warn', text: w }); })));
      var who = el('button', { type: 'button', className: 'who', on: { click: function () { if (leave()) editor(r.id).catch(fail); } } }, [face(r.image), info]);
      var up = button('↑', function () { return reorder(i, -1); }), down = button('↓', function () { return reorder(i, 1); });
      up.setAttribute('aria-label', 'Move ' + r.name + ' up'); down.setAttribute('aria-label', 'Move ' + r.name + ' down');
      up.disabled = i === 0 || !!q; down.disabled = i === state.rows.length - 1 || !!q;
      list.append(el('li', { className: (r.active ? '' : 'off') + (state.id === r.id ? ' on' : '') }, [who, el('div', { className: 'move' }, [up, down])]));
    });
  }
  async function reorder(i, step) {
    var j = i + step, rows = state.rows;
    if (j < 0 || j >= rows.length) return;
    var t = rows[i]; rows[i] = rows[j]; rows[j] = t;
    drawList();
    try { await post('order', { tab: state.tab, ids: rows.map(function (r) { return r.id; }).join(',') }); say('Order saved.'); }
    catch (e) { await loadList(); throw e; }
  }

  /* ───────── pictures: one photo in, two WebP files out ───────── */
  function load(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('Could not read this image.')); };
      img.src = url;
    });
  }
  async function fit(img, edge, max) {
    for (var i = 0; i < 8; i++, edge = Math.round(edge * 0.85)) {
      var r = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r));
      var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      for (var q = 0.94; q >= 0.5; q -= 0.06) {
        var b = await new Promise(function (ok) { c.toBlob(ok, 'image/webp', q); });
        if (!b || b.type !== 'image/webp') throw new Error('Use Chrome, Edge or Firefox to make WebP.');
        if (b.size <= max) return b;
      }
    }
    throw new Error('Could not make the picture small enough.');
  }
  function send(blob, key) {
    return new Promise(function (ok, no) {
      var fd = new FormData(); fd.append('file', blob, key.split('/').pop()); fd.append('type', 'profile'); fd.append('key', key);
      var x = new XMLHttpRequest(); x.open('POST', 'https://img.photozonegraphy.com/', true);
      x.onload = function () { if (x.status >= 200 && x.status < 300) ok(); else no(new Error('Upload failed: HTTP ' + x.status)); };
      x.onerror = function () { no(new Error('Could not reach the image server.')); };
      x.send(fd);
    });
  }
  async function publish(file, folder, report) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choose a JPG, PNG or WebP picture.');
    if (file.size > 30 * 1048576) throw new Error('The picture is larger than 30 MB.');
    var img = await load(file), ver = Math.floor(Date.now() / 1000);
    report('Making both sizes...');
    var full = await fit(img, 2400, 1000 * 1024), sm = await fit(img, 640, 100 * 1024);
    report('Uploading...');
    var path = 'people/' + (folder || ver) + '/' + ver;
    await send(full, path + '-full.webp'); await send(sm, path + '-sm.webp');
    return 'https://img.photozonegraphy.com/' + path + '-full.webp';
  }

  /* ───────── the edit form ───────── */
  function field(form, label, name, value, opts) {
    var o = opts || {}, input = o.long ? el('textarea', { name: name, value: value || '', maxLength: o.max || 6000 })
      : el('input', { type: o.type || 'text', name: name, value: value || '', maxLength: o.max || 480, autocomplete: 'off', placeholder: o.hint || '' });
    form[name] = input;
    return el('label', { className: o.wide || o.long ? 'wide' : '' }, [label, input]);
  }
  function tick(form, label, name, on) {
    var input = el('input', { type: 'checkbox', name: name, checked: !!on });
    form[name] = input;
    return el('label', { className: 'tick' }, [input, label]);
  }
  function finder(kind, label, hint, pick) {
    var box = el('div', { className: 'results' }), input = el('input', { type: 'text', placeholder: hint, autocomplete: 'off', 'aria-label': label }), timer, seq = 0;
    input.addEventListener('input', function (e) {
      e.stopPropagation(); clearTimeout(timer);
      var q = input.value.trim(), mine = ++seq;
      if (q.length < 2) { box.replaceChildren(); return; }
      timer = setTimeout(function () {
        get('find', { kind: kind, q: q, tab: state.tab }).then(function (j) {
          if (mine !== seq) return;
          box.replaceChildren();
          if (!j.rows.length) box.append(el('p', { className: 'muted', text: 'Nothing found.' }));
          j.rows.forEach(function (r) {
            box.append(el('button', { type: 'button', on: { click: function () { input.value = ''; box.replaceChildren(); pick(r); } } },
              [r.image ? el('img', { src: r.image, alt: '' }) : null, el('span', {}, [r.label + ' ', el('span', { className: 'muted', text: r.sub })])]));
          });
        }).catch(fail);
      }, 250);
    });
    return el('div', {}, [input, box]);
  }
  function numbers(title, v) {
    if (!v) return null;
    return el('div', {}, [el('p', { className: 'muted', text: title }), el('div', { className: 'nums' }, [['7 days', v.v7], ['30 days', v.v30], ['All time', v.vall], ['Seen on cards, 30 days', v.i30]].map(function (x) { return el('div', {}, [el('b', { text: num(x[1]) }), el('span', { text: x[0] })]); }))]);
  }

  async function editor(id, preset) {
    var tab = state.tab, T = TABS[tab], token = ++state.token;
    var j = await get('entry', { tab: tab, id: id });
    if (token !== state.token || tab !== state.tab) return;
    var d = j.form, form = {}, isNew = !id, hasPage = !!j.page;
    state.id = id || null; state.dirty = false; drawList();
    var chosen = { mode: hasPage ? '' : (isNew ? 'new' : ''), page_id: 0, person_id: 0, uid: d.uid, account: j.account };
    var root = el('form', { autocomplete: 'off', noValidate: true });
    root.addEventListener('input', function () { state.dirty = true; });
    root.append(el('h2', { text: isNew ? 'Add to ' + T.label : d.name }));
    if (hasPage) {
      root.append(el('p', {}, [el('a', { href: j.page.url, target: '_blank', rel: 'noopener', text: 'View ' + j.page.url }), '  ',
        el('a', { href: j.page.edit, text: 'Gallery, awards and everything else on the full editor' })]));
    }
    if (j.visits) root.append(numbers('Visits to the ' + T.page, j.visits));
    if (j.profile) root.append(numbers('Visits to the PhotoZone profile @' + j.account.username, j.profile));

    /* how to get a page */
    var pageBox = el('div'), modeHolder = el('div'), choose = null;
    if (!hasPage) {
      var options = isNew ? [['new', 'Make a new ' + T.page], ['connect', 'Use an existing ' + T.page]] : [['', 'Leave as it is'], ['new', 'Make a ' + T.page + ' for this card'], ['connect', 'Connect an existing ' + T.page]];
      if (isNew && T.card) options.push(['card', 'Card only, no page']);
      choose = el('fieldset', {}, [el('legend', { text: 'Individual page' }), el('div', { className: 'choices' }, options.map(function (o) {
        return el('label', { className: 'tick' }, [el('input', { type: 'radio', name: 'mode', value: o[0], checked: chosen.mode === o[0], on: { change: function () { chosen.mode = o[0]; chosen.page_id = 0; pageParts(); } } }), o[1]]);
      })), modeHolder]);
      root.append(choose);
    }
    if (isNew) {
      root.append(el('fieldset', {}, [el('legend', { text: 'Already in People?' }), el('p', { className: 'muted', text: 'Optional. Search first so that the same person is not entered twice.' }),
        finder('person', 'Search people', 'Search by name', function (r) { chosen.person_id = r.id; fill(r.fill); say('Filled in from ' + r.label + '.'); })]));
    }

    /* picture */
    var preview = el('div'), picInput;
    function drawFace() { preview.replaceChildren(face(picInput.value.trim().replace(/(\/people\/\d+\/\d+)-full\.webp/, '$1-sm.webp'))); preview.firstChild.classList.add('big'); }
    var picLabel = field(form, 'Picture address', 'image_url', d.image_url, { wide: true, hint: 'Choose a file below, or paste an address' });
    picInput = form.image_url;
    picInput.addEventListener('change', drawFace);
    var status = el('p', { className: 'muted' });
    var file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Choose a picture' });
    var uploading = false;
    file.addEventListener('change', async function () {
      if (!file.files[0]) return;
      uploading = true;
      try {
        picInput.value = await publish(file.files[0], j.person, function (t) { status.textContent = t; });
        state.dirty = true; status.textContent = 'Uploaded. Press Save to use it.'; drawFace();
      } catch (e) { status.textContent = ''; fail(e); }
      uploading = false; file.value = '';
    });

    var main = el('div', { className: 'fields' }, [
      field(form, 'Name', 'name', d.name, { max: 150 }),
      field(form, 'Country', 'country', d.country, { max: 90 }),
      field(form, T.card ? 'Role on the card' : 'Role', 'title', d.title, { max: 150 }),
      field(form, 'Public email', 'email', d.email, { type: 'email', max: 150 }),
      T.card ? field(form, 'Short line under the role', 'subtitle', d.subtitle, { max: 200, wide: true }) : null,
      tab === 'jury' || tab === 'past' ? field(form, 'Evaluated contest', 'evaluated_contest', d.evaluated_contest, { max: 150, wide: true }) : null
    ]);
    root.append(el('fieldset', {}, [el('legend', { text: 'Details' }), main,
      el('div', { className: 'picture' }, [preview, el('div', {}, [picLabel, file, status])]),
      tick(form, T.card ? 'Shown on the Team page' : 'Shown on the Team page (unticked also hides the staff page)', 'is_active', d.is_active)]));
    drawFace();
    root.append(pageBox);

    /* slug suggestion follows the name until the admin types their own */
    var slugTouched = false, slugTimer, slugNote = el('p', { className: 'muted' });
    function suggest() {
      if (chosen.mode !== 'new' || !form.slug) return;
      clearTimeout(slugTimer);
      slugTimer = setTimeout(function () {
        var typed = form.slug.value.trim();
        get('slug', { tab: tab, name: form.name.value, slug: slugTouched ? typed : '' }).then(function (r) {
          if (!form.slug) return;
          if (!slugTouched) { form.slug.value = r.free; slugNote.textContent = r.free ? 'Address: ' + T.path + r.free : ''; }
          else slugNote.textContent = r.taken ? 'Already used. Free: ' + r.free : 'Address: ' + T.path + typed;
        }).catch(fail);
      }, 300);
    }
    form.name.addEventListener('input', suggest);

    function pageParts() {
      modeHolder.replaceChildren(); pageBox.replaceChildren();
      ['slug', 'tagline', 'bio', 'website_url', 'instagram_url', 'department', 'page_active'].forEach(function (k) { delete form[k]; });
      var mode = chosen.mode;
      if (mode === 'connect') {
        var picked = el('p', { className: 'note', text: chosen.page_id ? '' : '* Search and choose the page below.' });
        modeHolder.append(finder('page', 'Search pages', 'Search the ' + T.page + 's by name or address', function (r) {
          chosen.page_id = r.id; state.dirty = true; picked.textContent = '* Chosen: ' + r.label + ' (' + r.sub + '). Press Save to connect it.';
          if (!T.card) { fill(r.fill); chosen.uid = r.fill.uid; pageFields(r.fill); drawAccount(); }
          else fill(r.fill, true);
        }), picked);
      }
      if (hasPage || mode === 'new') pageFields(d);
      drawAccount();
    }
    function pageFields(v) {
      pageBox.replaceChildren();
      var slugLabel = field(form, 'URL name', 'slug', v.slug, { max: 60 });
      form.slug.addEventListener('input', function () { slugTouched = true; if (chosen.mode === 'new') suggest(); });
      var set = el('fieldset', {}, [el('legend', { text: hasPage || chosen.mode === 'connect' ? 'The ' + T.page : 'The new ' + T.page }),
        el('div', { className: 'fields' }, [slugLabel,
          tab === 'team' ? field(form, 'Department', 'department', v.department, { max: 120 }) : null,
          field(form, 'Tagline', 'tagline', v.tagline, { max: 200, wide: true }),
          field(form, 'About', 'bio', v.bio, { long: true }),
          field(form, 'Website', 'website_url', v.website_url, { hint: 'https://' }),
          field(form, 'Instagram address', 'instagram_url', v.instagram_url, { hint: 'https://' })]), slugNote,
        hasPage && T.card ? tick(form, 'Page is public', 'page_active', v.page_active) : null]);
      pageBox.append(set);
      slugNote.textContent = hasPage ? 'Changing the URL name breaks old links to this page.' : '';
      suggest();
    }

    /* PhotoZone account */
    var accountBox = el('div');
    function drawAccount() {
      accountBox.replaceChildren();
      if (T.card && chosen.mode === 'connect') { accountBox.append(el('p', { className: 'muted', text: 'Save the connection first, then the account can be changed.' })); return; }
      if (chosen.uid) {
        accountBox.append(el('div', { className: 'actions' }, [el('span', { text: chosen.account ? '@' + chosen.account.username + ', ' + chosen.account.full_name : 'Account number ' + chosen.uid }),
          button('Disconnect account', async function () { chosen.uid = 0; chosen.account = null; state.dirty = true; drawAccount(); })]));
      } else {
        accountBox.append(finder('user', 'Search PhotoZone accounts', 'Username, name or email', function (r) {
          chosen.uid = r.id; chosen.account = { username: r.sub.split(',')[0].replace('@', ''), full_name: r.label }; state.dirty = true; drawAccount();
        }));
      }
    }
    root.append(el('fieldset', {}, [el('legend', { text: 'PhotoZone account' }), el('p', { className: 'muted', text: 'The connected account can edit its own page, and sees its visits in analytics.' }), accountBox]));

    if (T.card) root.append(el('fieldset', {}, [el('legend', { text: 'Other address' }), el('div', { className: 'fields' }, [field(form, 'Used only when the card has no page', 'profile_url', d.profile_url, { wide: true, hint: 'https://' })])]));

    /* keep what the admin has typed unless it is empty */
    function fill(values, onlyEmpty) {
      Object.keys(values || {}).forEach(function (k) {
        if (k === 'uid') { if (values.uid && !chosen.uid && !(T.card && chosen.mode === 'connect')) { chosen.uid = values.uid; chosen.account = null; drawAccount(); } return; }
        var f = form[k];
        if (!f || f.type === 'checkbox' || !values[k]) return;
        if (!onlyEmpty || !f.value || (k === 'title' && f.value === T.title)) f.value = values[k];
      });
      drawFace(); suggest(); state.dirty = true;
    }

    pageParts();
    if (preset) { fill(preset); }

    var save = el('button', { type: 'submit', className: 'main', text: 'Save' });
    var actions = el('div', { className: 'actions' }, [save]);
    root.addEventListener('submit', busy(save, async function () {
      if (uploading) throw new Error('Wait until the picture has finished uploading.');
      var data = { tab: tab, id: id, mode: chosen.mode, page_id: chosen.page_id, person_id: chosen.person_id };
      Object.keys(form).forEach(function (k) { data[k] = form[k].type === 'checkbox' ? (form[k].checked ? 1 : 0) : form[k].value; });
      if (!(T.card && chosen.mode === 'connect')) data.uid = chosen.uid;
      if (chosen.mode === 'connect' && !chosen.page_id) throw new Error('Choose the page to connect first.');
      var r = await post('save', data);
      state.dirty = false;
      await loadList();
      await editor(r.id);
      say([r.made_page ? 'Saved. The new page was made.' : 'Saved.'].concat(r.warnings).join(' '));
    }));
    if (!isNew) {
      if (tab === 'jury' || tab === 'past') actions.append(button(tab === 'jury' ? 'Move to past jury' : 'Move to current jury', async function () {
        if (!leave()) return;
        await post('move', { tab: tab, id: id }); state.dirty = false;
        await show(tab); say('Moved.');
      }));
      if (hasPage && T.card) actions.append(button('Disconnect page', async function () {
        if (!window.confirm('Disconnect this card from ' + j.page.url + '? The card and the page both stay.')) return;
        await post('disconnect', { tab: tab, id: id }); state.dirty = false; await loadList(); await editor(id); say('Disconnected.');
      }));
      var remove = async function (alsoPage) {
        var what = !T.card ? 'Delete the staff page of ' + d.name + ', with its gallery and other page content? To only take it off the site, untick "Shown on the Team page" instead.'
          : (alsoPage ? 'Delete this card AND the page ' + j.page.url + ' with everything on it?' : 'Remove this card from ' + T.label + '?' + (hasPage ? ' The page itself stays.' : ''));
        if (!window.confirm(what + '\n\nA copy is kept in People, History.')) return;
        await post('delete', { tab: tab, id: id, page: alsoPage ? 1 : '' }); state.dirty = false; await show(tab); say('Deleted.');
      };
      actions.append(button(T.card ? 'Remove card' : 'Delete page', function () { return remove(false); }, 'danger'));
      if (hasPage && T.card) actions.append(button('Delete card and page', function () { return remove(true); }, 'danger'));
    }
    root.append(actions);
    $('editor').replaceChildren(root);
    if (window.matchMedia('(max-width: 820px)').matches) $('editor').scrollIntoView();
    if (isNew) form.name.focus();
  }

  /* ───────── all pages and visits ───────── */
  async function loadPages() {
    $('pages').replaceChildren(el('caption', { className: 'muted', text: 'Loading...' }));
    state.pages = (await get('pages')).rows;
    drawPages();
  }
  function drawPages() {
    var q = $('pq').value.trim().toLowerCase(), kind = $('pkind').value, sort = $('psort').value;
    var rows = state.pages.filter(function (p) { return (!kind || p.table === kind) && (!q || (p.name + ' ' + p.url + ' ' + (p.account || '')).toLowerCase().indexOf(q) >= 0); });
    rows.sort(function (a, b) { return sort === 'name' ? a.name.localeCompare(b.name) : (b.visits[sort] - a.visits[sort]) || a.name.localeCompare(b.name); });
    var sum = function (k) { return rows.reduce(function (n, p) { return n + p.visits[k]; }, 0); };
    $('totals').textContent = rows.length + (rows.length === 1 ? ' page. ' : ' pages. ') + num(sum('v7')) + ' visits in 7 days, ' + num(sum('v30')) + ' in 30 days, ' + num(sum('vall')) + ' in all.';
    var head = el('thead', {}, [el('tr', {}, [['Person'], ['Page'], ['On the Team page'], ['7 days', 'n'], ['30 days', 'n'], ['All time', 'n'], ['Profile, 30 days', 'n'], ['']].map(function (h) { return el('th', { text: h[0], className: h[1] || '' }); }))]);
    var body = el('tbody', {}, rows.map(function (p) {
      var where = p.cards.map(function (c) { return el('button', { type: 'button', text: c.label, on: { click: function () { show(c.tab).then(function () { return editor(c.id); }).catch(fail); } } }); });
      var addTab = p.table === 'jurors' ? ['jury', 'past'] : (p.table === 'ambassadors' ? ['amb'] : []);
      if (!where.length) {
        if (!addTab.length) where = [el('span', { className: 'muted', text: 'Hidden' })];
        else where = addTab.map(function (t) {
          return button('Add to ' + TABS[t].label.toLowerCase(), async function () {
            await post('save', { tab: t, id: 0, mode: 'connect', page_id: p.id, name: p.name, country: p.country, title: TABS[t].title, image_url: p.image.replace(/-sm\.webp$/, '-full.webp'), is_active: 1 });
            await loadPages(); say(p.name + ' was added to ' + TABS[t].label.toLowerCase() + '.');
          });
        });
      }
      var tools = [el('a', { href: p.edit, text: 'Full editor' }), ' ', button('Delete', async function () {
        if (!window.confirm('Delete the page ' + p.url + ' with everything on it? Cards stay but lose the connection. A copy is kept in People, History.')) return;
        await post('delete_page', { table: p.table, id: p.id }); await loadPages(); say('Page deleted.');
      }, 'danger')];
      return el('tr', {}, [
        el('td', {}, [face(p.image), p.name, p.account ? el('span', { className: 'muted', text: ' @' + p.account }) : null]),
        el('td', {}, [el('a', { href: p.url, target: '_blank', rel: 'noopener', text: p.url }), p.active ? null : el('span', { className: 'warn', text: ' Hidden' })]),
        el('td', {}, where),
        el('td', { className: 'n', text: num(p.visits.v7) }), el('td', { className: 'n', text: num(p.visits.v30) }), el('td', { className: 'n', text: num(p.visits.vall) }),
        el('td', { className: 'n', text: p.profile ? num(p.profile.v30) : '' }),
        el('td', {}, tools)]);
    }));
    $('pages').replaceChildren(head, body);
  }

  /* ───────── page text ───────── */
  async function loadTexts() {
    var form = $('texts'); form.replaceChildren(el('p', { className: 'muted', text: 'Loading...' }));
    var rows = (await get('texts')).rows;
    var save = el('button', { type: 'submit', className: 'main', text: 'Save text' });
    form.replaceChildren.apply(form, rows.map(function (r) {
      var input = r.long ? el('textarea', { name: r.key, value: r.value, placeholder: r.standard }) : el('input', { type: 'text', name: r.key, value: r.value, placeholder: r.standard });
      return el('label', {}, [r.label, input]);
    }).concat([save]));
    form.onsubmit = busy(save, async function () { await post('texts', Object.fromEntries(new FormData(form))); state.dirty = false; say('Saved.'); });
    form.oninput = function () { state.dirty = true; };
  }

  document.querySelectorAll('nav button[data-tab]').forEach(function (b) { b.addEventListener('click', function () { if (leave()) show(b.dataset.tab).catch(fail); }); });
  $('q').addEventListener('input', drawList);
  $('add').addEventListener('click', function () { if (leave()) editor(0).catch(fail); });
  ['pq', 'pkind', 'psort'].forEach(function (id) { $(id).addEventListener('input', drawPages); });
  window.addEventListener('beforeunload', function (e) { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });
  var start = location.hash.slice(1);
  show(TABS[start] || start === 'pages' || start === 'texts' ? start : 'jury').catch(fail);
})();
