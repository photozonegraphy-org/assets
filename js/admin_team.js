/* admin_team: loads a page of people, one person or one page of history only when asked. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var page = 0, current = 0, histPage = 0, timer;
  var LABELS = {
    jurors: 'Juror profile', profiles_staff_member: 'Staff profile', ambassadors: 'Ambassador profile', team_jury_current: 'Current jury',
    team_jury_past: 'Past jury', team_ambassadors: 'Team page ambassador', cert_jurors: 'Certificate panel'
  };
  var ADDABLE = ['team_jury_current', 'team_jury_past', 'team_ambassadors', 'cert_jurors'];

  function el(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { if (k !== 'style' && k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); });
    (kids || []).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function say(t) { $('msg').textContent = t; clearTimeout(say.t); if (t) say.t = setTimeout(function () { $('msg').textContent = ''; }, 5000); }
  function fail(e) { say(e.message); }
  async function get(api, params) {
    var r = await fetch('/admin/admin_team?' + new URLSearchParams(Object.assign({ api: api }, params || {})), { credentials: 'same-origin' });
    var j = await r.json(); if (!j.ok) throw new Error(j.error || 'Request failed.'); return j;
  }
  async function post(api, data) {
    var fd = new FormData(); fd.append('csrf', window.PZP.csrf);
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    var j = await (await fetch('/admin/admin_team?api=' + api, { method: 'POST', body: fd, credentials: 'same-origin' })).json();
    if (!j.ok) throw new Error(j.error || 'Request failed.'); return j;
  }
  function act(button, fn) {
    button.addEventListener('click', async function () {
      button.disabled = true;
      try { await fn(); } catch (e) { say(e.message); alert(e.message); } finally { button.disabled = false; }
    });
    return button;
  }
  function btn(text, fn) { return act(el('button', { type: 'button', textContent: text }), fn); }

  async function list(reset) {
    if (reset) page = 0;
    var j = await get('list', { q: $('q').value.trim(), role: $('role').value, page: page });
    if (reset) $('list').replaceChildren();
    j.rows.forEach(function (p) {
      var roles = (p.roles || '').split(',').filter(Boolean).map(function (r) { return LABELS[r] || r; });
      var img = el('img', { alt: '', loading: 'lazy' }); if (p.img_sm) img.src = p.img_sm;
      var li = el('li', { tabIndex: 0 }, [img, el('div', {}, [el('div', { textContent: p.name + (+p.is_active ? '' : ' (inactive)') }),
      el('div', { className: 'muted', textContent: [p.username ? '@' + p.username : '', p.country].concat(roles).filter(Boolean).join(', ') })])]);
      li.dataset.id = p.id;
      li.onclick = function () { open(+p.id).catch(fail); };
      li.onkeydown = function (e) { if (e.key === 'Enter') li.onclick(); };
      $('list').append(li);
    });
    $('count').textContent = j.total + ' people';
    $('more').hidden = $('list').children.length >= j.total;
  }

  function field(label, input) { return el('label', {}, [label, input]); }
  function check(label, on) { var i = el('input', { type: 'checkbox', checked: !!on }); return [el('label', { className: 'inline' }, [i, label]), i]; }

  async function open(id) {
    current = id;
    document.querySelectorAll('#list li').forEach(function (li) { li.classList.toggle('on', +li.dataset.id === id); });
    var j = await get('person', { id: id }), p = j.person, box = $('detail');
    if (current !== id) return;
    var name = el('input', { value: p.name, maxLength: 190 }), country = el('input', { value: p.country, maxLength: 100 }), active = check('Active', +p.is_active);
    var file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    var face = el('img', { className: 'face big', alt: '' }); if (p.img_sm) face.src = p.img_sm;
    async function again(text) { say(text); await open(id); await list(true); }
    file.onchange = async function () {
      if (!file.files[0]) return;
      try { await publish(id, file.files[0], say); await again('Picture saved on all pages.'); } catch (e) { say(e.message); }
    };
    box.replaceChildren(
      j.mixed ? repair(id, j.mixed, j.pictures) : '',
      el('div', { className: 'row' }, [face, el('div', {}, [el('h2', { textContent: p.name }), field('New picture (JPG, PNG or WebP)', file)])]),
      el('div', { className: 'row' }, [field('Name', name), field('Country', country), active[0],
      btn('Save', async function () { await post('save', { id: id, name: name.value, country: country.value, active: active[1].checked ? 1 : '' }); await again('Saved on all pages.'); })]),
      el('p', { className: 'note', textContent: '* Name, country and picture are the same everywhere. Titles can differ for each role.' }),
      el('h3', { textContent: 'PhotoZone account' }),
      account(id, p, j.account, again),
      el('h3', { textContent: 'Roles and pages' })
    );
    j.links.forEach(function (l) {
      var title = l.title === null ? null : el('input', { value: l.title });
      var order = el('input', { type: 'number', value: l.order }), shown = check('Shown', l.active);
      var base = { id: id, tbl: l.tbl, row_id: l.row_id };
      var pick = el('input', { type: 'checkbox', className: 'pick', title: 'Tick to separate this page' }); pick.value = JSON.stringify([l.tbl, l.row_id]);
      var thumb = el('img', { className: 'face', alt: '' }); if (l.img) thumb.src = l.img;
      var who = el('div', { style: 'min-width:170px' }, [el('div', { textContent: l.label }), el('div', { className: l.differs ? 'warn' : 'muted', textContent: (l.differs ? '* Different name: ' : '') + l.name })]);
      var kids = [pick, thumb, who, title && field('Title', title), field('Order', order), shown[0],
      btn('Save', async function () {
        var d = Object.assign({ order: order.value, active: shown[1].checked ? 1 : '' }, base); if (title) d.title = title.value;
        await post('link_save', d); say('Saved.');
      })];
      if (l.tbl === 'team_jury_current' || l.tbl === 'team_jury_past') kids.push(btn(l.tbl === 'team_jury_current' ? 'Move to past jury' : 'Move to current jury', async function () { await post('move', base); await again('Moved.'); }));
      var del = btn('Delete', async function () {
        if (!confirm('Delete the ' + l.label.toLowerCase() + ' of "' + l.name + '"? It leaves the website. You can restore it from History.')) return;
        await post('remove', base); await again('Deleted. Restore it from History if needed.');
      }); del.className = 'danger'; kids.push(del);
      if (l.edit) kids.push(el('a', { href: l.edit, textContent: 'Edit page content' }));
      box.append(el('div', { className: 'link row' }, kids));
    });
    if (j.links.length) {
      var sName = el('input', { maxLength: 190 }), sCountry = el('input', { maxLength: 100 }), sPic = el('input', { placeholder: 'https://img.photozonegraphy.com/...' });
      var old = el('div', { className: 'row' }, (j.pictures || []).map(function (u) {
        var b = el('button', { type: 'button', className: 'pic', title: u }, [el('img', { className: 'face', alt: 'Earlier picture', src: u })]);
        b.onclick = function () { sPic.value = u; }; return b;
      }));
      box.append(el('h3', { textContent: 'A page belongs to someone else?' }),
        el('p', { className: 'note', textContent: '* Tick those pages above, write the correct person\'s details and separate them. Only the ticked pages change.' }),
        el('div', { className: 'row' }, [field('Correct name', sName), field('Country', sCountry), field('Correct picture address (optional)', sPic)]), old,
        el('div', { className: 'row' }, [btn('Separate ticked pages', async function () {
          var rows = Array.prototype.map.call(box.querySelectorAll('.pick:checked'), function (c) { return JSON.parse(c.value); });
          if (!rows.length) { say('Tick at least one page.'); return; }
          if (!sName.value.trim()) { say('Write the correct name.'); return; }
          if (!confirm('Write "' + sName.value.trim() + '" on ' + rows.length + ' ticked page(s) and make them a separate person?')) return;
          var r = await post('separate', { id: id, rows: JSON.stringify(rows), name: sName.value, country: sCountry.value, picture: sPic.value });
          say('Separated.'); await list(true); await open(+r.id);
        })]));
    }
    var have = j.links.map(function (l) { return l.tbl; });
    var add = el('select', {}, ADDABLE.filter(function (t) { return have.indexOf(t) < 0; }).map(function (t) { return el('option', { value: t, textContent: LABELS[t] }); }));
    var addTitle = el('input', { placeholder: 'Title, for example Juror' });
    if (add.options.length) box.append(el('div', { className: 'row', style: 'margin-top:12px' }, [add, addTitle, btn('Add role', async function () { await post('add_role', { id: id, tbl: add.value, title: addTitle.value }); await again('Role added.'); })]));
    box.append(el('p', { className: 'muted' }, ['New profile pages are created in ', el('a', { href: '/admin/admin_jurors', textContent: 'Jurors' }), ', ', el('a', { href: '/admin/admin_staff', textContent: 'Staff' }),
      ' or ', el('a', { href: '/admin/admin_ambassadors', textContent: 'Ambassadors' }), '. They join the matching person here by account or by name and country.']));
    var mq = el('input', { placeholder: 'Search the duplicate by name' }), found = el('div');
    box.append(el('h3', { textContent: 'Same person twice?' }), el('div', { className: 'row' }, [mq, btn('Find', async function () {
      var r = await get('list', { q: mq.value.trim() });
      found.replaceChildren.apply(found, r.rows.filter(function (x) { return +x.id !== id; }).slice(0, 8).map(function (x) {
        return el('div', { className: 'row' }, [x.name + ' (' + (x.country || 'no country') + ')', btn('Merge into ' + p.name, async function () {
          if (!confirm('Merge "' + x.name + '" into "' + p.name + '"? This cannot be undone.')) return;
          await post('merge', { id: id, from: x.id }); await again('Merged.');
        })]);
      }));
    })]), found, el('h3', { textContent: 'Send again' }), btn('Write these details to all linked pages', async function () {
      var other = j.links.filter(function (l) { return l.differs; }).map(function (l) { return l.name; });
      if (!confirm((other.length ? 'Warning: this replaces the name and picture on pages of ' + other.join(', ') + '. ' : '') + 'Write "' + p.name + '" to all linked pages?')) return;
      await post('push', { id: id }); await again('Done.');
    }),
      el('h3', { textContent: 'Delete' }), el('p', {}, [delPerson()]),
      el('h3', { textContent: 'History' }));
    function delPerson() {
      var b = btn('Delete this person and all their pages', async function () {
        if (prompt('This takes ' + j.links.length + ' page(s) of ' + p.name + ' off the website. Type DELETE to continue.') !== 'DELETE') return;
        await post('delete_person', { id: id }); current = 0; await list(true);
        $('detail').replaceChildren(el('p', { className: 'muted', textContent: 'Deleted. Restore pages from History if needed.' }));
      });
      b.className = 'danger'; return b;
    }
    var h = el('div'); box.append(h);
    h.append(btn('Show history', async function () { var r = await get('history', { id: id }); h.replaceChildren(r.rows.length ? table(r.rows) : el('p', { className: 'muted', textContent: 'No changes recorded yet.' })); }));
  }

  /* one panel that puts a mixed record right */
  function repair(id, m, pictures) {
    var name = el('input', { value: m.mine.name }), country = el('input', { value: m.mine.country });
    var pic = el('input', { placeholder: 'Click your picture below' });
    var theirName = el('input', { value: m.theirs.name }), theirCountry = el('input', { value: m.theirs.country, placeholder: 'Their country' });
    var shots = el('div', { className: 'row' });
    [m.mine.picture_guess].concat(pictures || []).filter(function (u, i, all) { return u && all.indexOf(u) === i; }).forEach(function (u) {
      var img = el('img', { className: 'face big', alt: 'Choose this picture', src: u });
      var b = el('button', { type: 'button', className: 'pic' }, [img]);
      img.onerror = function () { b.remove(); };
      b.onclick = function () { pic.value = u; shots.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); };
      shots.append(b);
    });
    var picks = m.rows.map(function (r) {
      var c = check(r.label + (r.title ? ' (' + r.title + ')' : ''), r.yours);
      return { box: c[1], label: c[0], value: [r.tbl, r.row_id] };
    });
    return el('div', { className: 'repair' }, [
      el('h3', { textContent: 'Repair this mixed record' }),
      el('p', { className: 'note', textContent: '* This record is named ' + m.theirs.name + ' but is connected to the account of ' + m.mine.name + '. Check the three parts, then press Repair.' }),
      el('p', { textContent: '1. Pages that belong to ' + m.mine.name + ' (@' + m.mine.username + ')' }),
      el('div', { className: 'row' }, picks.map(function (x) { return x.label; })),
      el('p', { textContent: '2. Details for those pages. Click the correct picture.' }),
      el('div', { className: 'row' }, [field('Name', name), field('Country', country), field('Picture address', pic)]), shots,
      el('p', { textContent: '3. The unticked pages go back to ' + m.theirs.name + (m.theirs.username ? ' (@' + m.theirs.username + ')' : '') + (m.theirs.twin ? ' and join their other record.' : '.') }),
      el('div', { className: 'row' }, [field('Name', theirName), field('Country', theirCountry)]),
      el('div', { className: 'row' }, [btn('Repair', async function () {
        var rows = picks.filter(function (x) { return x.box.checked; }).map(function (x) { return x.value; });
        if (!rows.length) throw new Error('Tick the pages that are yours.');
        if (!pic.value.trim()) throw new Error('Click your picture first.');
        if (!theirCountry.value.trim()) throw new Error('Write the country of ' + theirName.value + '.');
        if (!confirm('Repair now? ' + rows.length + ' page(s) go to ' + name.value + ', the rest to ' + theirName.value + '.')) return;
        await post('repair', { id: id, rows: JSON.stringify(rows), name: name.value, country: country.value, picture: pic.value, their_name: theirName.value, their_country: theirCountry.value });
        say('Repaired.'); current = 0; $('detail').replaceChildren(el('p', { className: 'muted', textContent: 'Repaired. Open each person to check.' })); await list(true); await mixed();
      })])
    ]);
  }
  async function mixed() {
    var r = await get('mixed'), box = $('mixed');
    if (!box) { box = el('p', { id: 'mixed', className: 'warn' }); $('count').before(box); }
    box.replaceChildren.apply(box, r.rows.length ? ['* Mixed up, press to repair: '].concat(r.rows.map(function (x) {
      return btn(x.name, async function () { await open(+x.id); $('detail').scrollIntoView(); });
    })) : []);
  }

  function account(id, p, acc, again) {
    var box = el('div', { className: 'account' });
    if (acc) box.append(el('div', { className: 'row' }, [el('a', { href: '/@' + encodeURIComponent(acc.username), target: '_blank', textContent: '@' + acc.username }),
      el('span', { className: 'muted', textContent: [acc.full_name, acc.email].filter(Boolean).join(', ') }),
      btn('Disconnect', async function () {
        if (!confirm('Disconnect @' + acc.username + '? That account will no longer be able to edit ' + p.name + "'s pages.")) return;
        await post('account', { id: id, user_id: 0 }); await again('Account disconnected.');
      })]));
    var q = el('input', { placeholder: 'Username, name or email', autocomplete: 'off' }), found = el('div'), t;
    q.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(async function () {
        try {
          var asked = q.value.trim(), r = await get('users', { q: asked });
          if (asked !== q.value.trim()) return;
          found.replaceChildren.apply(found, r.rows.map(function (u) {
            return el('div', { className: 'row found' }, [el('b', { textContent: '@' + u.username }), el('span', { className: 'muted', textContent: [u.full_name, u.email].filter(Boolean).join(', ') }),
              btn('Connect', async function () {
                if (!confirm('Connect @' + u.username + ' to ' + p.name + '? The account will be able to edit all of this person\'s profile pages.')) return;
                await post('account', { id: id, user_id: u.id }); await again('Account connected.');
              })]);
          }));
          if (asked.length >= 2 && !r.rows.length) found.replaceChildren(el('p', { className: 'muted', textContent: 'No account found.' }));
        } catch (e) { say(e.message); }
      }, 300);
    });
    box.append(el('div', { className: 'row' }, [field(acc ? 'Connect a different account' : 'Connect an account', q)]), found,
      el('p', { className: 'note', textContent: '* The username shows on the juror, staff and ambassador pages of this person.' }));
    return box;
  }

  function table(rows) {
    var body = el('tbody');
    rows.forEach(function (r) {
      var changes = {}; try { changes = JSON.parse(r.changes || '{}'); } catch (e) { /* shortened entry */ }
      var what = el('td', {}, [r.action + (r.tbl ? ' (' + (LABELS[r.tbl] || r.tbl) + ')' : '')]);
      Object.keys(changes).forEach(function (k) { what.append(el('div', { className: 'muted', textContent: k + ': ' + (changes[k][0] || 'empty') + ' → ' + (changes[k][1] || 'empty') })); });
      if (r.restore) what.append(btn('Restore', async function () { await post('restore', { history_id: r.id }); say('Restored.'); await list(true); if (current) await open(current).catch(function () { }); }));
      body.append(el('tr', {}, [el('td', { textContent: r.created_at }), el('td', { textContent: r.name || '' }), el('td', { textContent: r.actor || '' }), what]));
    });
    return el('table', {}, [el('thead', {}, [el('tr', {}, ['When', 'Person', 'By', 'Change'].map(function (t) { return el('th', { textContent: t }); }))]), body]);
  }
  async function history(reset) {
    if (reset) { histPage = 0; $('hist').replaceChildren(); }
    var j = await get('history', { id: 0, page: histPage });
    $('hist').append(table(j.rows)); $('histMore').hidden = !j.more;
  }

  /* ---------- pictures: one photo in, two WebP files out ---------- */
  function load(blob) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(blob);
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('Could not read this image.')); };
      img.src = url;
    });
  }
  function draw(img, edge) {
    var r = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r));
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
  }
  function webp(c, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (!b || b.type !== 'image/webp') no(new Error('Use Chrome, Edge or Firefox to make WebP.')); else ok(b); }, 'image/webp', q); }); }
  async function fit(img, edge, max) {
    for (var i = 0; i < 8; i++, edge = Math.round(edge * 0.85)) {
      var c = draw(img, edge);
      for (var q = 0.94; q >= 0.5; q -= 0.06) { var b = await webp(c, q); if (b.size <= max) return b; }
    }
    throw new Error('Could not make the picture small enough.');
  }
  function upload(blob, key) {
    return new Promise(function (ok, no) {
      var fd = new FormData(); fd.append('file', blob, key.split('/').pop()); fd.append('type', 'profile'); fd.append('key', key);
      var x = new XMLHttpRequest(); x.open('POST', 'https://img.photozonegraphy.com/', true);
      x.onload = function () { if (x.status >= 200 && x.status < 300) ok(); else no(new Error('Upload failed: HTTP ' + x.status)); };
      x.onerror = function () { no(new Error('Could not reach the image server.')); };
      x.send(fd);
    });
  }
  async function publish(id, blob, report) {
    if (!/^image\/(jpeg|png|webp)$/.test(blob.type)) throw new Error('Choose a JPG, PNG or WebP picture.');
    if (blob.size > 30 * 1048576) throw new Error('The picture is larger than 30 MB.');
    var img = await load(blob), ver = Math.floor(Date.now() / 1000);
    report('Making both sizes...');
    var full = await fit(img, 2400, 1000 * 1024), sm = await fit(img, 640, 100 * 1024);
    report('Uploading...');
    await upload(full, 'people/' + id + '/' + ver + '-full.webp');
    await upload(sm, 'people/' + id + '/' + ver + '-sm.webp');
    await post('image', { id: id, ver: ver });
    return Math.round(full.size / 1024) + ' KB and ' + Math.round(sm.size / 1024) + ' KB';
  }
  var failed = new Set();
  act($('convert'), async function () {
    var r = await get('pictures'), todo = r.rows.filter(function (x) { return !failed.has(x.id); }), n = parseInt($('howMany').value, 10) || 1, done = 0;
    if (!todo.length) { say('Nothing to convert.'); return; }
    for (var i = 0; i < todo.length && done < n; i++) {
      var p = todo[i], li = el('li', { textContent: p.name + ': reading...' }); $('convLog').append(li);
      try {
        var res = await fetch(p.img_full, { cache: 'no-store' });
        if (!res.ok) throw new Error('No picture on the image server (HTTP ' + res.status + ')');
        li.textContent = p.name + ': ' + await publish(+p.id, await res.blob(), function (t) { li.textContent = p.name + ': ' + t; });
        done++;
      } catch (e) { failed.add(p.id); li.textContent = p.name + ': ' + e.message; }
    }
    say('Finished. ' + done + ' converted.');
  });

  document.querySelectorAll('nav button').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('nav button').forEach(function (x) { x.classList.toggle('on', x === b); });
      ['people', 'history', 'pictures'].forEach(function (v) { $('v-' + v).hidden = v !== b.dataset.view; });
      if (b.dataset.view === 'history') history(true).catch(fail);
    };
  });
  $('q').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { list(true).catch(fail); }, 300); });
  $('role').addEventListener('change', function () { list(true).catch(fail); });
  act($('more'), async function () { page++; await list(false); });
  act($('histMore'), async function () { histPage++; await history(false); });
  act($('new'), async function () {
    var name = prompt('Full name of the new person'); if (!name) return;
    var j = await post('create', { name: name, country: prompt('Country') || '' });
    $('q').value = name; await list(true); await open(+j.id);
  });
  mixed().catch(fail);
  list(true).then(function () { var id = +new URLSearchParams(location.search).get('id'); if (id) return open(id); }).catch(fail);
})();
