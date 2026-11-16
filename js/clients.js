/**
 * clients.js  (PhotoZone Graphy)   v1
 * Upload to: https://cdn.photozonegraphy.com/js/clients.js        (styles: css/clients.css)
 * Draws /clients/ : summary cards, analytics, the list of delivered requests, a detail panel with the sender's safe details,
 * and the photographer's own stage, star and private note. Data: /clients/api.php (window.CL is set by clients/index.php).
 */
(function () {
  'use strict';
  var C = window.CL; if (!C) return;
  var S = { tab: 'all', page: 1, q: '', stage: '', kind: '', star: 0, rows: [], pages: 1, total: 0, per: 20, sel: 0, sum: null, now: 0, cur: null };
  var $ = function (i) { return document.getElementById(i); };
  var STAGES = { new: 'New', replied: 'Replied', booked: 'Booked', done: 'Done', passed: 'Passed' };
  var KINDS = { hire: 'Hiring request', meeting: 'Meeting request', message: 'Message' };
  var MT = { online: 'Online meeting', call: 'Phone call', offline: 'In person' };
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(action, params, body) {
    var o = { credentials: 'same-origin', headers: { 'X-CSRF-Token': C.csrf }, cache: 'no-store' };
    if (body) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch(C.api + '?action=' + action + (params || ''), o).then(function (r) { return r.json(); });
  }
  function fmt(ts, tz, long) {
    try { return new Intl.DateTimeFormat(undefined, long ? { dateStyle: 'full', timeStyle: 'short', timeZone: tz || undefined, timeZoneName: 'short' } : { dateStyle: 'medium', timeStyle: 'short', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return new Date(ts * 1000).toLocaleString(); }
  }
  function ago(ts) { var d = Math.max(0, S.now - ts); return d < 3600 ? Math.max(1, Math.floor(d / 60)) + 'm ago' : d < 86400 ? Math.floor(d / 3600) + 'h ago' : Math.floor(d / 86400) + 'd ago'; }
  function av(url, name, cls) { return '<span class="cl-av ' + (cls || '') + '"' + (url ? ' style="background-image:url(\'' + esc(url) + '\')"' : '') + '>' + (url ? '' : esc((name || '?').trim().charAt(0).toUpperCase())) + '</span>'; }
  function badge(sv, sp, sl) { return (+sv ? '<span class="cl-pill ok">Verified</span>' : '') + (+sl ? '<span class="cl-pill ok">Lifetime</span>' : (+sp ? '<span class="cl-pill ok">Pro</span>' : '')); }

  /* ---------------- summary + analytics ---------------- */
  function loadSummary() {
    api('summary').then(function (r) {
      if (!r.success) return;
      S.sum = r; S.now = r.now; C.csrf = r.csrf || C.csrf;
      var c = r.counts;
      $('clCards').innerHTML = [['Received', c.total], ['Last 7 days', c.d7], ['Last 30 days', c.d30], ['Upcoming meetings', c.upcoming], ['Hiring requests', c.hires], ['Starred', r.starred]]
        .map(function (x) { return '<div class="cl-card"><b>' + x[1] + '</b><span>' + esc(x[0]) + '</span></div>'; }).join('');
      var n = $('clNotice'), msg = '';
      if (!r.eligible) msg = 'Contact and booking is a Pro and Verified feature. You can still see anything that was delivered to you before.';
      else if (!r.form_on) msg = 'Your contact form is switched off, so visitors cannot write to you. Turn it on in form settings.';
      else if (c.total === 0) msg = 'Nothing has been delivered yet. Make sure your form is on and, if you take hires, switch on Open for hiring in form settings.';
      n.hidden = !msg; n.textContent = msg;
      if (S.tab === 'analytics') drawAnalytics();
    });
  }
  function bars(rows, labelFn) {
    var max = Math.max.apply(null, rows.map(function (x) { return +x.c; }).concat([1]));
    if (!rows.length) return '<p class="cl-muted">Nothing yet.</p>';
    return '<div class="cl-bars">' + rows.map(function (x) { return '<div><span>' + esc(labelFn ? labelFn(x.k) : x.k) + '</span><i style="width:' + Math.max(3, Math.round(x.c / max * 100)) + '%"></i><b>' + x.c + '</b></div>'; }).join('') + '</div>';
  }
  function drawAnalytics() {
    var r = S.sum; if (!r) return;
    // fill the last 12 months so gaps show as empty bars
    var map = {}; r.months.forEach(function (m) { map[m.m] = +m.c; });
    var cols = [], d = new Date(); d.setDate(1);
    for (var i = 11; i >= 0; i--) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1), k = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); cols.push([k, map[k] || 0, x]); }
    var mx = Math.max.apply(null, cols.map(function (c) { return c[1]; }).concat([1]));
    var chart = '<div class="cl-chart">' + cols.map(function (c) {
      var lab = ''; try { lab = new Intl.DateTimeFormat(undefined, { month: 'short' }).format(c[2]); } catch (e) { lab = c[0].slice(5); }
      return '<div title="' + esc(c[0]) + ': ' + c[1] + '"><em>' + (c[1] || '') + '</em><i style="height:' + Math.round(c[1] / mx * 100) + '%"></i><span>' + esc(lab) + '</span></div>';
    }).join('') + '</div>';
    var dows = [1, 2, 3, 4, 5, 6, 7].map(function (n) { var f = r.dows.filter(function (x) { return +x.k === n; })[0]; return { k: DOW[n - 1], c: f ? +f.c : 0 }; });
    var cnt = r.counts, total = cnt.total || 0;
    $('clAnalytics').innerHTML = '<div class="cl-panel"><h3>Requests delivered per month</h3>' + chart + '</div>' +
      '<div class="cl-two"><div class="cl-panel"><h3>Top topics and services</h3>' + bars(r.topics) + '</div>' +
      '<div class="cl-panel"><h3>Where they are from</h3>' + bars(r.countries) + '</div>' +
      '<div class="cl-panel"><h3>Type of request</h3>' + bars(r.kinds, function (k) { return KINDS[k] || k; }) + '</div>' +
      '<div class="cl-panel"><h3>Meeting types</h3>' + bars(r.types, function (k) { return MT[k] || k; }) + '</div>' +
      '<div class="cl-panel"><h3>Your follow-up</h3>' + bars(r.stages, function (k) { return STAGES[k] || k; }) + '</div>' +
      '<div class="cl-panel"><h3>Busiest days</h3>' + bars(dows) + '</div></div>' +
      '<div class="cl-panel"><h3>At a glance</h3><dl class="cl-kv"><dt>Delivered in total</dt><dd>' + total + '</dd><dt>Custom messages</dt><dd>' + cnt.custom + ' of ' + total + '</dd><dt>Sent after the review window</dt><dd>' + cnt.auto_sent + '</dd><dt>Last 24 hours</dt><dd>' + cnt.d1 + '</dd><dt>Your timezone</dt><dd>' + esc(r.tz) + '</dd></dl></div>';
  }

  /* ---------------- list ---------------- */
  function loadList() {
    $('clList').innerHTML = '<div class="cl-empty">Loading...</div>';
    api('list', '&tab=' + S.tab + '&page=' + S.page + '&q=' + encodeURIComponent(S.q) + '&stage=' + S.stage + '&kind=' + S.kind + '&star=' + S.star).then(function (r) {
      if (!r.success) { $('clList').innerHTML = '<div class="cl-empty">' + esc(r.error || 'Could not load.') + '</div>'; return; }
      S.now = r.now; S.rows = r.rows; S.pages = r.pages; S.total = r.total; S.page = r.page; S.per = r.per;
      drawList(); drawPager();
    }).catch(function () { $('clList').innerHTML = '<div class="cl-empty">Network error. Please try again.</div>'; });
  }
  function drawList() {
    if (!S.rows.length) { $('clList').innerHTML = '<div class="cl-empty">' + (S.q || S.stage || S.kind || S.star ? 'Nothing matches these filters.' : S.tab === 'upcoming' ? 'No upcoming meetings.' : S.tab === 'past' ? 'No past meetings yet.' : 'No client requests yet.') + '</div>'; return; }
    $('clList').innerHTML = S.rows.map(function (x) {
      var meet = x.meeting_type !== 'none' && x.meeting_ts ? '<span class="cl-pill blue">' + esc(fmt(x.meeting_ts, x.photographer_tz)) + '</span>' : '';
      return '<button type="button" class="cl-item' + (x.id == S.sel ? ' sel' : '') + '" data-id="' + x.id + '">' + av(x.sa, x.sn) +
        '<span class="cl-t"><b>' + esc(x.sn) + ' ' + badge(x.sv, x.sp, x.sl) + '</b><small>@' + esc(x.su) + (x.scity || x.sc ? ' &middot; ' + esc([x.scity, x.sc].filter(Boolean).join(', ')) : '') + '</small>' +
        '<small class="cl-snip">' + esc(x.snippet) + '</small><span>' + '<span class="cl-pill">' + esc(KINDS[x.kind] || x.kind) + '</span><span class="cl-pill">' + esc(x.topic) + '</span>' + meet + (+x.edited ? '<span class="cl-pill">Edited by our team</span>' : '') + '</span></span>' +
        '<span class="cl-r"><span class="cl-pill st-' + esc(x.stage) + '">' + esc(STAGES[x.stage] || x.stage) + '</span>' + (+x.starred ? '<span class="cl-star on" aria-label="Starred">&#9733;</span>' : '') + '<small>' + ago(x.sent_ts) + '</small></span></button>';
    }).join('');
  }
  function drawPager() {
    var p = S.page, n = S.pages, h = '';
    if (n > 1) {
      h += '<button type="button" data-p="1"' + (p === 1 ? ' disabled' : '') + '>&laquo;</button><button type="button" data-p="' + (p - 1) + '"' + (p === 1 ? ' disabled' : '') + '>&lsaquo;</button>';
      var a = Math.max(1, p - 2), b = Math.min(n, p + 2);
      if (a > 1) h += '<button type="button" data-p="1">1</button>' + (a > 2 ? '<span>&hellip;</span>' : '');
      for (var i = a; i <= b; i++) h += '<button type="button" class="' + (i === p ? 'on' : '') + '" data-p="' + i + '">' + i + '</button>';
      if (b < n) h += (b < n - 1 ? '<span>&hellip;</span>' : '') + '<button type="button" data-p="' + n + '">' + n + '</button>';
      h += '<button type="button" data-p="' + (p + 1) + '"' + (p === n ? ' disabled' : '') + '>&rsaquo;</button><button type="button" data-p="' + n + '"' + (p === n ? ' disabled' : '') + '>&raquo;</button>';
    }
    $('clPager').innerHTML = h;
    $('clInfo').textContent = S.total ? 'Showing ' + ((p - 1) * S.per + 1) + ' to ' + Math.min(p * S.per, S.total) + ' of ' + S.total : '';
  }

  /* ---------------- detail ---------------- */
  function kv(k, v) { return v === '' || v == null ? '' : '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>'; }
  function ics(r, s) {
    var st = r.meeting_ts, en = st + (r.duration || 30) * 60;
    function d(t) { return new Date(t * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function e(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
    var text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PhotoZone Graphy//Clients//EN', 'BEGIN:VEVENT', 'UID:' + r.ref + '@photozonegraphy.com', 'DTSTAMP:' + d(S.now || Math.floor(Date.now() / 1000)), 'DTSTART:' + d(st), 'DTEND:' + d(en),
      'SUMMARY:' + e('Meeting with ' + s.name), 'DESCRIPTION:' + e('Reference ' + r.ref + '. ' + r.topic + (r.platform ? '. Platform: ' + r.platform : '') + (r.location_note ? '. Place: ' + r.location_note : '')),
      r.location_note ? 'LOCATION:' + e([r.location_note, r.location_city].filter(Boolean).join(', ')) : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = r.ref + '.ics'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function openReq(id) {
    S.sel = id; drawList();
    var el = $('clDetail'); el.classList.add('open'); el.innerHTML = '<div class="cl-empty">Loading...</div>';
    api('detail', '&id=' + id).then(function (r) {
      if (!r.success) { el.innerHTML = '<div class="cl-empty">' + esc(r.error || 'Not found.') + '</div>'; return; }
      S.cur = r; renderDetail(r);
    });
  }
  function renderDetail(r) {
    var q = r.req, s = r.sender, l = r.lead, h = '';
    h += '<div class="cl-dhead"><button type="button" class="btn cl-back2" data-a="close">&larr; List</button>' + av(s.avatar, s.name, 'lg') +
      '<div><h2>' + esc(s.name) + '</h2><p>@' + esc(s.username) + ' &middot; <a href="/profile/' + encodeURIComponent(s.username) + '" target="_blank" rel="noopener">View profile</a></p>' +
      '<div>' + (s.membership || []).map(function (m) { return '<span class="cl-pill ok">' + esc(m) + '</span>'; }).join('') + '<span class="cl-pill">' + esc(KINDS[q.kind] || q.kind) + '</span><span class="cl-pill mono">' + esc(q.ref) + '</span></div></div></div>';
    h += '<div class="cl-act"><a class="btn btn-primary" href="mailto:' + esc(s.email) + '?subject=' + encodeURIComponent('Re: ' + q.topic + ' (' + q.ref + ')') + '">Email ' + esc(s.name.split(' ')[0]) + '</a><button type="button" class="btn" data-a="copy">Copy email</button>' +
      (q.meeting_ts ? '<button type="button" class="btn" data-a="ics">Add to calendar</button>' : '') + '</div>';
    h += '<div class="cl-sec"><h3>Contact</h3><dl class="cl-kv">' + kv('Email', '<a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a>') + kv('Phone', s.phone ? '<a href="tel:' + esc(s.phone.replace(/[^\d+]/g, '')) + '">' + esc(s.phone) + '</a>' : '') +
      kv('Location', s.location ? esc([s.location.city, s.location.country].filter(Boolean).join(', ')) : '') + '</dl></div>';
    h += '<div class="cl-sec"><h3>' + (q.kind === 'hire' ? 'Hiring request' : 'Request') + '</h3><dl class="cl-kv">' + kv(q.kind === 'hire' ? 'Service' : 'Topic', esc(q.topic)) + kv('Received', esc(fmt(q.sent_ts))) + kv('Budget', esc(q.budget));
    if (q.hire) h += kv('Needed by', esc(q.hire.deadline)) + kv('Project location', esc(q.hire.location)) + kv('Can be done remotely', q.hire.remote ? 'Yes' : 'No');
    if (q.meeting_ts) h += kv('Meeting', esc(MT[q.meeting_type] || q.meeting_type) + (q.platform ? ' (' + esc(q.platform) + ')' : '') + (q.duration ? ', ' + q.duration + ' min' : '') + (q.time_custom ? ' <span class="cl-pill blue">Their own suggested time</span>' : '')) +
      kv('Your time', esc(fmt(q.meeting_ts, q.photographer_tz, true)) + '<br><small>' + esc(q.photographer_tz) + '</small>') + kv('Their time', esc(fmt(q.meeting_ts, q.sender_tz, true)) + '<br><small>' + esc(q.sender_tz) + '</small>') +
      kv('Meeting city', esc(q.location_city)) + kv('Exact place', esc(q.location_note));
    h += kv('Shared files', q.attach ? '<a href="' + esc(q.attach) + '" target="_blank" rel="noopener noreferrer">' + esc(q.attach) + '</a>' : '') + '</dl>';
    h += '<div class="cl-msg">' + esc(q.message) + '</div>' + (q.edited ? '<p class="cl-muted">Our team lightly edited this message for clarity.</p>' : '');
    if (q.links && q.links.length) h += '<p class="cl-muted">Links in the message: ' + q.links.map(function (x) { return esc(x.url) + ' (' + esc(x.level) + ')'; }).join(', ') + '. Only open links you trust.</p>';
    h += '</div>';
    h += '<div class="cl-sec"><h3>About ' + esc(s.name.split(' ')[0]) + '</h3><dl class="cl-kv">' + kv('Member since', s.since ? esc(new Date(s.since.replace(' ', 'T')).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) : '') +
      kv('Public photos', s.photos != null ? s.photos : '') + kv('Followers', s.followers != null ? s.followers : '') + kv('Camera', esc(s.camera)) + kv('Style', esc(s.style)) + kv('Tags', s.tags && s.tags.length ? esc(s.tags.join(', ')) : '') +
      kv('Website', s.website ? '<a href="' + esc(s.website) + '" target="_blank" rel="noopener noreferrer">' + esc(s.website) + '</a>' : '') +
      kv('Public links', s.socials && s.socials.length ? s.socials.map(function (x) { return x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.label) + '</a>' : esc(x.label + ': ' + x.value); }).join(' &middot; ') : '') + kv('Bio', esc(s.bio)) + '</dl></div>';
    if (r.previous.length) h += '<div class="cl-sec"><h3>Earlier requests from ' + esc(s.name.split(' ')[0]) + '</h3>' + r.previous.map(function (p) { return '<button type="button" class="cl-link" data-id="' + p.id + '">' + esc(p.ref) + ' &middot; ' + esc(p.topic) + ' &middot; ' + esc(fmt(p.sent_ts)) + '</button>'; }).join('') + '</div>';
    h += '<div class="cl-sec"><h3>Your follow-up <small class="cl-muted">only you see this</small></h3><div class="cl-row"><select id="clLStage">' + Object.keys(STAGES).map(function (k) { return '<option value="' + k + '"' + (l.stage === k ? ' selected' : '') + '>' + STAGES[k] + '</option>'; }).join('') + '</select>' +
      '<label class="cl-chk"><input type="checkbox" id="clLStar"' + (+l.starred ? ' checked' : '') + '> Star</label></div><textarea id="clLNote" maxlength="2000" placeholder="Private notes: what you agreed, rates quoted, next steps...">' + esc(l.note) + '</textarea>' +
      '<div class="cl-row"><button type="button" class="btn btn-primary" data-a="save">Save</button><small class="cl-muted" id="clSaved"></small></div></div>';
    h += '<p class="cl-muted">Something wrong with this message? <a href="mailto:' + esc(r.support) + '?subject=' + encodeURIComponent('Problem with ' + q.ref) + '">Write to ' + esc(r.support) + '</a> and include ' + esc(q.ref) + '.</p>';
    $('clDetail').innerHTML = h;
    $('clDetail').scrollTop = 0;
  }

  /* ---------------- events ---------------- */
  $('clList').addEventListener('click', function (e) { var b = e.target.closest('.cl-item'); if (b) openReq(+b.getAttribute('data-id')); });
  $('clPager').addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b || b.disabled) return; S.page = +b.getAttribute('data-p'); loadList(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('clDetail').addEventListener('click', function (e) {
    var lk = e.target.closest('.cl-link'); if (lk) { openReq(+lk.getAttribute('data-id')); return; }
    var b = e.target.closest('[data-a]'); if (!b || !S.cur) return;
    var a = b.getAttribute('data-a'), r = S.cur;
    if (a === 'close') { $('clDetail').classList.remove('open'); S.sel = 0; drawList(); }
    else if (a === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(r.sender.email) : Promise.reject()).then(function () { b.textContent = 'Copied'; }).catch(function () { window.prompt('Copy this address', r.sender.email); }); }
    else if (a === 'ics') ics(r.req, r.sender);
    else if (a === 'save') {
      b.disabled = true;
      api('lead_save', '', { id: r.req.id, stage: $('clLStage').value, starred: $('clLStar').checked ? 1 : 0, note: $('clLNote').value }).then(function (j) {
        b.disabled = false; $('clSaved').textContent = j.success ? 'Saved' : (j.error || 'Could not save');
        if (j.success) { r.lead = { stage: $('clLStage').value, starred: $('clLStar').checked ? 1 : 0, note: $('clLNote').value }; loadList(); loadSummary(); }
      }).catch(function () { b.disabled = false; $('clSaved').textContent = 'Network error'; });
    }
  });
  $('clTabs').addEventListener('click', function (e) {
    var t = e.target.closest('button[data-tab]'); if (!t) return;
    [].forEach.call($('clTabs').children, function (x) { x.classList.toggle('on', x === t); });
    S.tab = t.getAttribute('data-tab'); S.page = 1;
    var an = S.tab === 'analytics'; $('clAnalytics').hidden = !an; $('clListWrap').hidden = an;
    if (an) drawAnalytics(); else loadList();
  });
  var tm; $('clQ').addEventListener('input', function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { S.q = v.trim(); S.page = 1; loadList(); }, 350); });
  $('clStage').addEventListener('change', function () { S.stage = this.value; S.page = 1; loadList(); });
  $('clKind').addEventListener('change', function () { S.kind = this.value; S.page = 1; loadList(); });
  $('clStar').addEventListener('change', function () { S.star = this.checked ? 1 : 0; S.page = 1; loadList(); });

  loadSummary(); loadList();
})();
