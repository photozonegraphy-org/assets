/* admin-cert-awards.js - Awards queue, Award rules, new certificate list and dashboard "needs attention" for admin_certificates.php.
   Needs admin/cert_awards_api.php. */
(function () {
  'use strict';
  var API = '/admin/cert_awards_api.php', csrf = null;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function qs(o) { return Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function ago(ts) { if (!ts) return 'never'; var s = Math.max(0, Math.round(Date.now() / 1000 - ts)); if (s < 90) return 'just now'; if (s < 5400) return Math.round(s / 60) + ' min ago'; if (s < 129600) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' days ago'; }
  function dshort(s) { return s ? String(s).slice(0, 10) : ''; }
  function toast(m) { if (window.showToast) window.showToast(m); }

  function get(a, p) { return fetch(API + '?' + qs(Object.assign({ a: a }, p || {})), { credentials: 'same-origin' }).then(function (r) { return r.json(); }); }
  function post(a, p) {
    var go = function () {
      var fd = new FormData(); fd.append('csrf', csrf);
      Object.keys(p || {}).forEach(function (k) { fd.append(k, p[k]); });
      return fetch(API + '?a=' + a, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); });
    };
    if (csrf) return go();
    return get('token').then(function (t) { csrf = t.csrf; return go(); });
  }

  /* ---------------------------------------------------------------- awards */
  var aw = { status: 'pending', rule: '', q: '', page: 1, rows: {}, sel: {}, busy: false, counts: {} };
  var rootA = $('awRoot');

  function chips() {
    var c = aw.counts, defs = [['pending', 'Waiting for you'], ['issued', 'Issued'], ['declined', 'Declined'], ['', 'All']];
    return defs.map(function (d) {
      var n = d[0] === '' ? (c.pending + c.issued + c.declined) : c[d[0]];
      return '<button type="button" class="ca-chip' + (aw.status === d[0] ? ' on' : '') + '" data-st="' + d[0] + '">' + d[1] + ' <b>' + (n || 0) + '</b></button>';
    }).join('');
  }
  function drawAwardsShell() {
    rootA.innerHTML = '<div class="ca-top"><div class="ca-chips" id="awChips"></div><div class="ca-sp"></div><span class="ca-soft" id="awScanned"></span><button type="button" class="btn bs sm" id="awScan">Scan now</button></div>'
      + '<div class="ca-tools"><input type="search" id="awQ" placeholder="Search by name, username or certificate ID" autocomplete="off"><select id="awRule"><option value="">All rules</option></select>'
      + '<span class="ca-sp"></span><label class="ca-chk"><input type="checkbox" id="awAll"> Select this page</label>'
      + '<button type="button" class="btn bd sm" id="awDeclineSel" disabled>Decline selected</button></div>'
      + '<div id="awList"></div><div class="ca-foot"><button type="button" class="btn bs sm" id="awMore" hidden>Show more</button></div>';
    $('awChips').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b) return; aw.status = b.getAttribute('data-st'); aw.sel = {}; loadAwards(true); });
    var t = null;
    $('awQ').addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { aw.q = $('awQ').value.trim(); loadAwards(true); }, 300); });
    $('awRule').addEventListener('change', function () { aw.rule = this.value; loadAwards(true); });
    $('awScan').addEventListener('click', function () {
      var b = this; b.disabled = true; b.textContent = 'Scanning...';
      post('scan').then(function (d) { b.disabled = false; b.textContent = 'Scan now'; toast(d.ok ? (d.added ? d.added + ' new member(s) are waiting.' : 'Nobody new is eligible.') : d.error); loadStats(); loadAwards(true); });
    });
    $('awMore').addEventListener('click', function () { aw.page++; loadAwards(false); });
    $('awAll').addEventListener('change', function () {
      var on = this.checked; document.querySelectorAll('#awList .ca-pick').forEach(function (cb) { cb.checked = on; aw.sel[cb.getAttribute('data-id')] = on; }); syncSel();
    });
    $('awDeclineSel').addEventListener('click', function () { bulkDecline(selIds().filter(function (id) { var r = aw.rows[id]; return r && r.status === 'pending'; })); });
    $('awList').addEventListener('click', onRowClick);
    $('awList').addEventListener('change', function (e) { if (e.target.classList.contains('ca-pick')) { aw.sel[e.target.getAttribute('data-id')] = e.target.checked; syncSel(); } });
    get('rules').then(function (d) { if (d.ok) $('awRule').insertAdjacentHTML('beforeend', d.rules.map(function (r) { return '<option value="' + r.id + '">' + esc(r.label) + '</option>'; }).join('')); });
  }
  function selIds() { return Object.keys(aw.sel).filter(function (k) { return aw.sel[k]; }); }
  function syncSel() {
    var ids = selIds(), d = ids.filter(function (id) { var r = aw.rows[id]; return r && r.status === 'pending'; }).length;
    $('awDeclineSel').disabled = !d;
    $('awDeclineSel').textContent = d ? 'Decline ' + d + ' selected' : 'Decline selected';
  }
  function earnedNote(r) {
    var when = ' · found ' + esc(dshort(r.detected_at));
    if (r.kind === 'each' && r.image_id > 0) return '<div class="ca-photo">' + (r.photo_thumb ? '<img src="' + esc(r.photo_thumb) + '" alt="" loading="lazy">' : '') + '<span>' + esc(r.photo_title || 'Photo ' + r.image_id) + '<span class="ca-soft"> #' + esc(r.image_id) + when + '</span></span></div>';
    if (r.source === 'anniversary') return '<div class="ca-soft">' + esc(r.count_at_detect) + ' year(s) as a member' + when + '</div>';
    return '<div class="ca-soft">' + esc(r.count_at_detect) + ' ' + (r.source === 'curated' ? 'curated' : 'gallery') + ' photo(s) when found' + when + '</div>';
  }
  function rowHtml(r) {
    var st = { pending: ['Waiting', 'bgold'], approved: ['Certificate saved, no picture', 'bcyan'], issued: ['Issued', 'bact'], declined: ['Declined', 'binact'] }[r.status] || [r.status, 'binact'];
    var act = '';
    if (r.status === 'pending') act = '<a class="btn bp xs" href="?_panel=certificates&award=' + r.id + '#certFormCard">Create certificate</a><button type="button" class="btn bd xs" data-act="decline">Decline</button>';
    else if (r.status === 'approved') act = r.cert_row ? '<a class="btn bp xs" href="?edit_cert=' + r.cert_row + '&_panel=certificates#certFormCard">Add the picture</a>' : '<button type="button" class="btn bs xs" data-act="reset">Certificate was deleted: decide again</button>';
    else if (r.status === 'issued') act = r.cert_row ? '<a class="btn bc xs" target="_blank" href="/certificates/verify/' + encodeURIComponent(r.certificate_id) + '">View</a><a class="btn bs xs" href="?edit_cert=' + r.cert_row + '&_panel=certificates#certFormCard">Edit</a>' : '<button type="button" class="btn bs xs" data-act="reset">Certificate was deleted: decide again</button>';
    else if (r.status === 'declined') act = '<button type="button" class="btn bs xs" data-act="restore">Restore</button>';
    return '<tr data-id="' + r.id + '"><td><input type="checkbox" class="ca-pick" data-id="' + r.id + '"' + (aw.sel[r.id] ? ' checked' : '') + '></td>'
      + '<td><b>' + esc(r.full_name) + '</b><div class="ca-soft"><a href="/@' + encodeURIComponent(r.username) + '" target="_blank" rel="noopener">@' + esc(r.username) + '</a>' + (r.country ? ' · ' + esc(r.country) : '') + '</div></td>'
      + '<td>' + esc(r.label) + earnedNote(r) + '</td>'
      + '<td><span class="badge ' + st[1] + '">' + st[0] + '</span>' + (r.decided_by ? '<div class="ca-soft">by ' + esc(r.decided_by) + ' · ' + esc(dshort(r.decided_at)) + '</div>' : '') + (r.note ? '<div class="ca-soft">* ' + esc(r.note) + '</div>' : '') + (r.certificate_id ? '<div class="ca-soft mono">' + esc(r.certificate_id) + '</div>' : '') + '</td>'
      + '<td><div class="ac">' + act + '</div></td></tr>';
  }
  function loadAwards(reset) {
    if (reset) { aw.page = 1; aw.rows = {}; $('awList').innerHTML = '<p class="ca-empty">Loading...</p>'; }
    get('list', { status: aw.status, rule_id: aw.rule, q: aw.q, page: aw.page }).then(function (d) {
      if (!d.ok) { $('awList').innerHTML = '<p class="ca-empty">' + esc(d.error || 'Could not load.') + '</p>'; return; }
      d.rows.forEach(function (r) { aw.rows[r.id] = r; });
      var html = d.rows.map(rowHtml).join('');
      if (reset) {
        $('awList').innerHTML = d.rows.length ? '<div class="tw"><table><thead><tr><th></th><th>Member</th><th>Earned for</th><th>Status</th><th>Actions</th></tr></thead><tbody id="awBody">' + html + '</tbody></table></div>'
          : '<p class="ca-empty">' + (aw.status === 'pending' ? 'Nobody is waiting. New eligible members appear here by themselves, or press "Scan now".' : 'Nothing here.') + '</p>';
      } else if ($('awBody')) $('awBody').insertAdjacentHTML('beforeend', html);
      $('awMore').hidden = !d.more; syncSel();
    });
  }
  function loadStats() {
    get('stats').then(function (d) {
      if (!d.ok) return;
      aw.counts = d.counts;
      if ($('awChips')) $('awChips').innerHTML = chips();
      if ($('awScanned')) $('awScanned').textContent = 'Last scan ' + ago(d.last_scan);
      var nav = $('navAwardsCnt'); if (nav) { nav.textContent = d.counts.pending; nav.style.display = d.counts.pending ? '' : 'none'; }
      var dh = $('dhNeeds'); if (dh) {
        var items = [];
        if (d.counts.pending) items.push('<a href="#" data-go="awards"><b>' + d.counts.pending + '</b> member(s) earned a certificate and wait for your decision</a>');
        if (d.no_picture) items.push('<a href="#" data-go="certificates" data-f="nopic"><b>' + d.no_picture + '</b> certificate(s) have no picture yet</a>');
        dh.innerHTML = items.length ? items.map(function (x) { return '<li>' + x + '</li>'; }).join('') : '<li class="ca-soft">Nothing needs attention.</li>';
      }
    });
  }

  function bulkDecline(ids) {
    if (!ids.length) return;
    var note = prompt('Decline ' + ids.length + ' member(s). Reason, only you see it (optional):', ''); if (note === null) return;
    ids.reduce(function (p, id) { return p.then(function () { return post('decline', { id: id, note: note }); }); }, Promise.resolve()).then(function () { aw.sel = {}; loadStats(); loadAwards(true); });
  }
  function onRowClick(e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var tr = b.closest('tr'), id = tr.getAttribute('data-id'), act = b.getAttribute('data-act');
    if (act === 'decline') bulkDecline([id]);
    else if (act === 'restore') post('restore', { id: id }).then(function () { loadStats(); loadAwards(true); });
    else if (act === 'reset') post('reset', { id: id }).then(function (d) { toast(d.changed ? 'Back to waiting.' : 'Nothing changed.'); loadStats(); loadAwards(true); });
  }

  /* ---------------------------------------------------------------- rules */
  var rootR = $('ruRoot'), ru = { data: null };
  function opt(list, val, k, v) { return list.map(function (x) { return '<option value="' + x[k] + '"' + (String(x[k]) === String(val) ? ' selected' : '') + '>' + esc(x[v]) + '</option>'; }).join(''); }
  function ruleForm(r, meta) {
    r = r || { id: 0, source: 'curated', kind: 'count', threshold: 1, label: '', cert_type: 'Achievement', body: '', issuer_id: '', template_id: '', enabled: 0, notify: 1, start_date: '' };
    var srcs = Object.keys(meta.sources).map(function (k) { return { k: k, v: meta.sources[k] }; });
    var kinds = [{ k: 'count', v: 'Milestone: when a member reaches the number' }, { k: 'each', v: 'Every photo: one certificate per photo' }];
    return '<form class="ca-form" data-id="' + r.id + '" onsubmit="return false">'
      + '<label>Title on the certificate<input name="label" maxlength="160" value="' + esc(r.label) + '" placeholder="First Curated Photograph"></label>'
      + '<label>Kind of certificate<input name="cert_type" maxlength="80" value="' + esc(r.cert_type) + '" placeholder="Achievement"></label>'
      + '<label>Counted from<select name="source">' + opt(srcs, r.source, 'k', 'v') + '</select></label>'
      + '<label>Type<select name="kind">' + opt(kinds, r.kind || 'count', 'k', 'v') + '</select></label>'
      + '<label>Number needed (photos, or years)<input name="threshold" type="number" min="1" max="100000" value="' + esc(r.threshold) + '"></label>'
      + '<label>Only count photos from this date<input name="start_date" type="date" value="' + esc(r.start_date || '') + '"></label>'
      + '<label class="ca-wide">Wording for the certificate (a guide for you when you make it)<textarea name="body" rows="2" maxlength="400">' + esc(r.body) + '</textarea></label>'
      + '<label>Issuer<select name="issuer_id"><option value="">PhotoZone Graphy</option>' + opt(meta.issuers, r.issuer_id, 'id', 'name') + '</select></label>'
      + '<label>Page template<select name="template_id"><option value="">Default</option>' + opt(meta.templates, r.template_id, 'id', 'label') + '</select></label>'
      + '<label class="ca-chk"><input type="checkbox" name="enabled"' + (+r.enabled ? ' checked' : '') + '> On: members are found for this rule</label>'
      + '<label class="ca-chk"><input type="checkbox" name="notify"' + (+r.notify ? ' checked' : '') + '> Tell the member when the certificate is made</label>'
      + '<p class="ca-star ca-wide">* {name}, {count} and {photo} in the wording become the member\'s name, the number reached and the photo title. The start date only counts photos curated or shared on or after it, so an old backlog does not appear. It is not used for years as a member. For "Every photo" the number does not matter.</p>'
      + '<div class="ca-wide ac"><button type="button" class="btn bp sm" data-r="save">Save rule</button><button type="button" class="btn bs sm" data-r="cancel">Cancel</button></div></form>';
  }
  function loadRules() {
    get('rules').then(function (d) {
      if (!d.ok) { rootR.innerHTML = '<p class="ca-empty">' + esc(d.error) + '</p>'; return; }
      ru.data = d;
      rootR.innerHTML = '<div class="ca-top"><span class="ca-soft">Each rule says how many photos earn which certificate.</span><span class="ca-sp"></span><button type="button" class="btn bp sm" id="ruAdd">Add a rule</button></div><div id="ruNew"></div>'
        + d.rules.map(function (r) {
          return '<div class="ca-rule' + (+r.enabled ? '' : ' off') + '" data-id="' + r.id + '"><div class="ca-rule-h"><div><b>' + esc(r.label) + '</b> <span class="badge ' + (+r.enabled ? 'bact' : 'binact') + '">' + (+r.enabled ? 'On' : 'Off') + '</span>'
            + '<div class="ca-soft">' + esc(d.sources[r.source] || r.source) + ' · ' + (r.kind === 'each' ? 'one per photo' : esc(r.threshold) + ' ' + esc((d.units || {})[r.source] || '') + ' needed') + ' · ' + esc(r.cert_type) + (r.start_date ? ' · from ' + esc(r.start_date) : '') + (+r.notify ? '' : ' · member not notified') + '</div></div>'
            + '<div class="ca-nums"><span><b>' + (+r.n_pending || 0) + '</b> waiting</span><span><b>' + (+r.n_issued || 0) + '</b> issued</span><span><b>' + (+r.n_declined || 0) + '</b> declined</span></div>'
            + '<div class="ac"><button type="button" class="btn bs xs" data-r="edit">Edit</button><button type="button" class="btn bs xs" data-r="toggle">' + (+r.enabled ? 'Turn off' : 'Turn on') + '</button><button type="button" class="btn bd xs" data-r="del">Delete</button></div></div><div class="ca-edit"></div></div>';
        }).join('');
    });
  }
  function saveRule(form, extra) {
    var f = {}; form.querySelectorAll('input,select,textarea').forEach(function (el) { if (el.name) f[el.name] = el.type === 'checkbox' ? (el.checked ? 1 : '') : el.value; });
    return post('rule_save', Object.assign({ id: form.getAttribute('data-id') }, f, extra || {}));
  }
  if (rootR) rootR.addEventListener('click', function (e) {
    if (e.target.id === 'ruAdd') { $('ruNew').innerHTML = ruleForm(null, ru.data); return; }
    var b = e.target.closest('[data-r]'); if (!b) return;
    var act = b.getAttribute('data-r'), card = b.closest('.ca-rule'), form = b.closest('form');
    if (act === 'cancel') { if (form) form.remove(); return; }
    if (act === 'save') { saveRule(form).then(function (d) { if (d.ok) { toast('Saved.'); loadRules(); loadStats(); } else alert(d.error); }); return; }
    if (!card) return;
    var id = card.getAttribute('data-id'), r = ru.data.rules.filter(function (x) { return String(x.id) === id; })[0];
    if (act === 'edit') card.querySelector('.ca-edit').innerHTML = ruleForm(r, ru.data);
    else if (act === 'toggle') { post('rule_save', { id: id, source: r.source, kind: r.kind || 'count', threshold: r.threshold, label: r.label, cert_type: r.cert_type, body: r.body, issuer_id: r.issuer_id || '', template_id: r.template_id || '', enabled: +r.enabled ? '' : 1, notify: +r.notify ? 1 : '', start_date: r.start_date || '' }).then(function () { loadRules(); loadStats(); }); }
    else if (act === 'del') { if (confirm('Delete this rule?')) post('rule_delete', { id: id }).then(function (d) { if (d.ok) loadRules(); else alert(d.error); }); }
  });

  /* ---------------------------------------------------------------- certificate list (newest first, filters, no typing needed) */
  var cl = { f: '', q: '', page: 1 }, clInit = false;
  function certRow(c) {
    var d = c.event_date ? String(c.event_date).split(' ')[0].split('T')[0] : '';
    return '<tr><td><span class="mono">' + esc(c.certificate_id) + '</span></td><td class="ct"><b>' + esc(c.name) + '</b></td><td class="ct">' + esc(c.event_name) + '</td><td class="ct">' + esc(c.certificate_type) + '</td><td>' + esc(d) + '</td>'
      + '<td>' + (+c.image_ver > 0 ? '<span class="badge bact">Picture</span>' : '<span class="badge bgold">No picture</span>') + '</td>'
      + '<td>' + (c.username ? '<span class="badge bcyan">@' + esc(c.username) + '</span> <span class="ca-soft">UID ' + esc(c.user_id) + (+c.follow_account ? ' · follows account' : '') + '</span>' : '<span class="badge binact">Not linked</span>') + (+c.from_award ? ' <span class="badge bgold">Award</span>' : '') + '</td>'
      + '<td><div class="ac"><a href="?edit_cert=' + encodeURIComponent(c.id) + '&_panel=certificates#certFormCard" class="btn bs xs">Edit</a><a href="/certificates/verify/' + encodeURIComponent(c.certificate_id) + '" target="_blank" class="btn bc xs">View</a>'
      + '<button class="btn bd xs" onclick="deleteCert(' + c.id + ',\'' + esc(c.certificate_id) + '\')">Delete</button></div></td></tr>';
  }
  function loadCerts(reset) {
    var wrapEl = $('certTableWrap'); if (!wrapEl) return;
    if (reset) { cl.page = 1; wrapEl.innerHTML = '<p class="search-hint">Loading...</p>'; }
    get('certs', { q: cl.q, f: cl.f, page: cl.page }).then(function (d) {
      if (!d.ok) { wrapEl.innerHTML = '<p class="search-hint" style="color:var(--red)">' + esc(d.error) + '</p>'; return; }
      if ($('certCountBadge')) $('certCountBadge').textContent = d.total;
      var html = d.rows.map(certRow).join('');
      if (reset) wrapEl.innerHTML = d.rows.length ? '<div class="tw"><table><thead><tr><th>Cert ID</th><th>Name</th><th>Event</th><th>Type</th><th>Date</th><th>Picture</th><th>Member</th><th>Actions</th></tr></thead><tbody id="clBody">' + html + '</tbody></table></div><div class="ca-foot"><button type="button" class="btn bs sm" id="clMore"' + (d.more ? '' : ' hidden') + '>Show more</button></div>' : '<div class="empty"><p>No certificates match.</p></div>';
      else { $('clBody').insertAdjacentHTML('beforeend', html); $('clMore').hidden = !d.more; }
      var m = $('clMore'); if (m) m.onclick = function () { cl.page++; loadCerts(false); };
    });
  }
  function initCertList() {
    if (clInit || !$('certTableWrap')) return; clInit = true;
    var bar = document.querySelector('#panel-certificates .search-bar'); if (!bar) return;
    var chipsEl = document.createElement('div'); chipsEl.className = 'ca-chips'; chipsEl.style.marginBottom = '12px';
    chipsEl.innerHTML = [['', 'All'], ['nopic', 'No picture'], ['nolink', 'Not linked to a member'], ['awards', 'From awards'], ['manual', 'Added by hand']].map(function (x) { return '<button type="button" class="ca-chip' + (x[0] === cl.f ? ' on' : '') + '" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    bar.parentNode.insertBefore(chipsEl, bar.nextSibling);
    chipsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; setCertFilter(b.getAttribute('data-f')); });
    var t = null; $('certSearch').placeholder = 'Search by certificate ID, name, event or issuer';
    $('certSearch').addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { cl.q = $('certSearch').value.trim(); loadCerts(true); }, 300); });
    $('certSearch').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cl.q = this.value.trim(); loadCerts(true); } });
    window.searchCerts = function () { cl.q = $('certSearch').value.trim(); loadCerts(true); };
    loadCerts(true);
  }
  function setCertFilter(f) {
    cl.f = f; document.querySelectorAll('#panel-certificates .ca-chip').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === f); }); loadCerts(true);
  }

  /* ---------------------------------------------------------------- panels */
  var started = {};
  function onPanel(name) {
    if (name === 'awards' && !started.awards) { started.awards = true; drawAwardsShell(); loadStats(); loadAwards(true); }
    if (name === 'rules' && !started.rules) { started.rules = true; loadRules(); }
    if (name === 'certificates') initCertList();
    if (name === 'dashboard') loadStats();
  }
  if (Array.isArray(window.PANELS)) window.PANELS.push('awards', 'rules');
  var baseGo = window.go;
  window.go = function (name) { if (typeof baseGo === 'function') baseGo(name); onPanel(name); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault(); var st = a.getAttribute('data-st'), f = a.getAttribute('data-f');
    window.go(a.getAttribute('data-go'));
    if (st && started.awards) { aw.status = st; loadStats(); loadAwards(true); }
    if (f) { initCertList(); setCertFilter(f); }
  });
  var cur = (new URLSearchParams(location.search)).get('_panel') || 'dashboard';
  if (document.querySelector('#panel-certificates.on') && !$('panel-requests')) cur = 'certificates';
  onPanel(cur); loadStats();
})();
