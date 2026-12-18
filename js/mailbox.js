/**
 * mailbox.js   (PhotoZone Graphy, v4)   the Clients mailbox
 * Upload to: https://cdn.photozonegraphy.com/js/mailbox.js   (css/mailbox.css next to the other CSS)
 * Loaded by /clients/index.php. Talks only to /clients/api.php.
 *
 * Folders:  /clients/inbox  /starred  /sent  /meetings  /archive  /bin  /analytics  /blocked      /clients/<folder>/<id> opens one message.
 * Loading:  the page is a shell. Counts load first, then ONE page of 50 light rows, then a message only when it is opened.
 * Keys:     j / k move, Enter opens, e archives, # deletes, s stars, u marks unread, / searches, Esc goes back.
 */
(function () {
  'use strict';
  var C = window.MB, root = document.getElementById('mb');
  if (!C || !root) return;

  var FOLD = [['inbox', 'Inbox', 'inbox'], ['starred', 'Starred', 'star'], ['sent', 'Sent', 'send'], ['meetings', 'Meetings', 'cal'], ['pipeline', 'Pipeline', 'brief'], ['drafts', 'Drafts', 'edit'], ['snoozed', 'Snoozed', 'clock'], ['archive', 'Archive', 'archive'], ['spam', 'Spam', 'shield'], ['bin', 'Bin', 'trash']];
  var NAMES = { inbox: 'Inbox', starred: 'Starred', sent: 'Sent', meetings: 'Meetings', archive: 'Archive', snoozed: 'Snoozed', drafts: 'Drafts', pipeline: 'Pipeline', compose: 'Compose', settings: 'Settings', spam: 'Spam and suspicious', bin: 'Bin', analytics: 'Analytics', blocked: 'Blocked senders' };
  var KIND = { hire: 'Hiring request', meeting: 'Meeting request', message: 'Message' };
  var MT = { online: 'Online meeting', call: 'Phone call', offline: 'In person' };
  var STAGES = [['new', 'New'], ['replied', 'Replied'], ['booked', 'Booked'], ['done', 'Done'], ['passed', 'Passed']];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var S = { f: C.folder || 'inbox', page: 1, q: '', filter: '', past: 0, rows: [], total: 0, pages: 1, per: 50, sel: {}, open: C.open || 0, cur: null, counts: {}, loading: false, plan: 'free', eligible: !!C.eligible, pane: C.open ? 'view' : 'list', menu: false, drawer: false, limits: null };
  var reqSeq = 0, t_search = null, CACHE = {};
  function cget(k) { var v = CACHE[k]; return v && Date.now() - v.t < 300000 ? v.d : null; }       // kept 5 minutes, dropped on every change
  function cput(k, d) { CACHE[k] = { t: Date.now(), d: d }; }
  function cclear() { CACHE = {}; }

  /* ---------------- helpers ---------------- */
  function $(s, el) { return (el || root).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(action, params, body) {
    var qs = Object.keys(params || {}).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    var o = { credentials: 'same-origin', cache: 'no-store' };
    if (body) { o.method = 'POST'; o.headers = { 'Content-Type': 'application/json', 'X-CSRF-Token': C.csrf }; o.body = JSON.stringify(body); }
    return fetch(C.api + '?action=' + action + (qs ? '&' + qs : ''), o).then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); });
  }
  var IC = {
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
    block: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    back: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>', first: '<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>', last: '<path d="m13 17 5-5-5-5M6 17l5-5-5-5"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>', reply: '<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>', clip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', check: '<path d="M20 6 9 17l-5-5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  function ic(n, c) { return '<svg class="mb-ic ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
  var LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#0b6e5c"/><path d="M9 14.5A2.5 2.5 0 0 1 11.5 12h17a2.5 2.5 0 0 1 2.5 2.5v11a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 9 25.5z" fill="#fff" opacity=".16"/><path d="m10 15 10 7 10-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="12" r="4.4" fill="#fff"/><circle cx="30" cy="12" r="1.8" fill="#0b6e5c"/></svg>';
  var ART = '<svg viewBox="0 0 240 170" aria-hidden="true"><ellipse cx="120" cy="150" rx="82" ry="9" fill="#0b6e5c" opacity=".08"/><rect x="42" y="46" width="130" height="92" rx="14" fill="#e6f2ef"/><rect x="62" y="30" width="132" height="92" rx="14" fill="#fff" stroke="#cfe3dd" stroke-width="2"/><path d="m76 54 52 36 52-36" fill="none" stroke="#0b6e5c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="82" y="96" width="62" height="6" rx="3" fill="#e3ebe8"/><rect x="82" y="108" width="40" height="6" rx="3" fill="#edf3f1"/><circle cx="186" cy="42" r="17" fill="#0b6e5c"/><circle cx="186" cy="42" r="7" fill="#fff"/></svg>';

  function tshort(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000), n = new Date();
    if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (d.getFullYear() === n.getFullYear()) return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return d.toLocaleDateString([], { year: '2-digit', month: 'short', day: 'numeric' });
  }
  function tlong(ts, tz) {
    try { return new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return new Date(ts * 1000).toLocaleString(); }
  }
  function initial(n) { return (n || '?').trim().charAt(0).toUpperCase(); }
  function av(o, cls) { return '<span class="mb-av ' + (cls || '') + '">' + (o && o.avatar ? '<img src="' + esc(o.avatar) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') + '<i>' + esc(initial(o && o.name)) + '</i></span>'; }
  function toast(msg, undo) {
    var t = $('#mbToast'); if (!t) return;
    t.innerHTML = esc(msg) + (undo ? ' <button type="button" data-undo="1">Undo</button>' : '');
    t.className = 'mb-toast on'; t._undo = undo || null; clearTimeout(t._t); t._t = setTimeout(function () { t.className = 'mb-toast'; }, undo ? 7000 : 3200);
  }
  function tierChip(t) { return t === 'max' ? '<span class="mb-chip mb-max">Max</span>' : t === 'pro' ? '<span class="mb-chip mb-pro">Pro</span>' : ''; }

  /* ---------------- shell ---------------- */
  function shell() {
    root.innerHTML =
      '<div class="mb-app" id="mbApp" data-pane="list" data-wide="0">' +
      '<aside class="mb-side" id="mbSide"><div class="mb-brand">' + LOGO + '<div><b>Clients</b><small>Requests and hiring</small></div></div>' +
      '<a class="mb-cta" href="/clients/compose" data-go="compose">' + ic('edit') + 'Compose</a><nav id="mbNav" aria-label="Folders"></nav>' +
      '<div id="mbLim"></div><div class="mb-sidefoot"><a href="/clients/settings" data-go="settings">' + ic('gear') + 'Mailbox settings</a><a href="/photographers">' + ic('search') + 'Find photographers</a><a href="' + esc(C.settingsUrl) + '">' + ic('gear') + 'Form and hiring settings</a><a href="/@' + encodeURIComponent(C.username) + '">' + ic('user') + 'My profile</a></div></aside>' +
      '<section class="mb-list" id="mbListPane"><header class="mb-lh"><button type="button" class="mb-ibtn mb-only-m" data-act="drawer" aria-label="Folders">' + ic('menu') + '</button><h1 id="mbTitle">Inbox</h1><span class="mb-sub" id="mbSub"></span></header>' +
      '<div class="mb-search">' + ic('search') + '<input id="mbQ" type="search" placeholder="Search name, email, subject, message or reference" autocomplete="off" aria-label="Search"><select id="mbFilter" aria-label="Filter"><option value="">All</option><option value="unread">Unread</option><option value="hire">Hiring requests</option><option value="meeting">With a meeting</option><option value="starred">Starred</option></select></div>' +
      '<div class="mb-tools" id="mbTools"></div><div class="mb-banner" id="mbBanner" hidden></div><div class="mb-rows" id="mbRows" role="list"></div><footer class="mb-pager" id="mbPager"></footer></section>' +
      '<main class="mb-view" id="mbView"><div class="mb-empty">' + ART + '<h2>Select a message</h2><p>Pick a message on the left to read it here.</p></div></main>' +
      '<div class="mb-scrim" data-act="drawer"></div></div><div class="mb-toast" id="mbToast" role="status"></div>';
    $('#mbQ').addEventListener('input', function (e) { clearTimeout(t_search); var v = e.target.value; t_search = setTimeout(function () { S.q = v.trim(); S.page = 1; loadList(); }, 350); });
    $('#mbFilter').addEventListener('change', function (e) { S.filter = e.target.value; S.page = 1; loadList(); });
  }
  function topbar(t) { return '<div class="mb-vbar"><button type="button" class="mb-ibtn mb-only-m" data-act="drawer" aria-label="Folders">' + ic('menu') + '</button><b>' + esc(t) + '</b></div>'; }
  function drawBanner() {
    var b = $('#mbBanner'); if (!b) return;
    if (S.f === 'spam') { b.hidden = false; b.innerHTML = '<b>These requests were rejected because they looked suspicious.</b> Further contact with these senders is outside PhotoZone Graphy\u2019s policies and is entirely up to you. You were not notified about them. They stay here until you delete them.'; }
    else b.hidden = true;
  }
  function special() { return ['analytics', 'blocked', 'compose', 'drafts', 'settings', 'pipeline'].indexOf(S.f) > -1; }
  function setPane(p) { S.pane = p; var a = $('#mbApp'); a.dataset.pane = p; a.dataset.wide = special() ? '1' : '0'; a.classList.toggle('drawer', S.drawer); }

  function drawNav() {
    var c = S.counts, h = '';
    FOLD.forEach(function (f) {
      var n = f[0] === 'inbox' ? c.unread : f[0] === 'drafts' ? c.drafts : (f[0] === 'bin' || f[0] === 'archive' || f[0] === 'snoozed' || f[0] === 'spam') ? c[f[0]] : 0;
      h += '<a class="mb-nav ' + (S.f === f[0] ? 'on' : '') + '" href="/clients/' + f[0] + '" data-go="' + f[0] + '">' + ic(f[2]) + '<span>' + f[1] + '</span>' + (n ? '<em class="' + (f[0] === 'inbox' ? 'hot' : '') + '">' + n + '</em>' : '') + '</a>';
    });
    h += '<div class="mb-sep"></div>' +
      '<a class="mb-nav ' + (S.f === 'analytics' ? 'on' : '') + '" href="/clients/analytics" data-go="analytics">' + ic('chart') + '<span>Analytics</span></a>' +
      '<a class="mb-nav ' + (S.f === 'blocked' ? 'on' : '') + '" href="/clients/blocked" data-go="blocked">' + ic('block') + '<span>Blocked senders</span>' + (c.blocked ? '<em>' + c.blocked + '</em>' : '') + '</a>';
    $('#mbNav').innerHTML = h;
    var u = c.unread ? '(' + c.unread + ') ' : '';
    document.title = u + (NAMES[S.f] || 'Clients') + ' - Clients - PhotoZone Graphy';
  }

  /* ---------------- routing ---------------- */
  function go(f, id, push) {
    S.f = f; S.open = id || 0; S.drawer = false;
    if (push !== false) { try { history.pushState({ f: f, m: S.open }, '', '/clients/' + f + (id ? '/' + id : '')); } catch (e) { /* ignore */ } }
    if (!id) { S.cur = null; }
    S.sel = {};
    drawNav(); drawBanner(); $('#mbTitle').textContent = NAMES[f] || 'Clients';
    $('#mbQ').parentNode.style.display = special() ? 'none' : '';
    if (f === 'analytics') { setPane('view'); loadAnalytics(); return; }
    if (f === 'blocked') { setPane('view'); loadBlocked(); return; }
    if (f === 'compose' || f === 'drafts' || f === 'settings' || f === 'pipeline') { setPane('view'); var tries = 0, go2 = function () { if (window.MBX) window.MBX.show(f, id); else if (++tries < 40) setTimeout(go2, 60); else $('#mbView').innerHTML = topbar(NAMES[f] || 'Clients') + '<div class="mb-empty"><h2>Not installed yet</h2><p>Upload mailbox-extra.js to the CDN to turn this on.</p></div>'; }; go2(); return; }
    if (!id) { $('#mbView').innerHTML = '<div class="mb-empty">' + ART + '<h2>Select a message</h2><p>Pick a message on the left to read it here.</p></div>'; }
    setPane(id ? 'view' : 'list');
    var changed = S.listFolder !== f;
    if (changed) { S.listFolder = f; S.page = 1; S.rows = []; S.q = ''; S.filter = ''; S.past = 0; $('#mbQ').value = ''; $('#mbFilter').value = ''; }
    if (changed || (!id && !S.rows.length)) loadList();
    if (id) openMsg(id);
  }
  window.addEventListener('popstate', function (e) {
    var st = e.state || {}; var m = location.pathname.match(/\/clients\/([a-z]+)(?:\/(\d+))?/);
    go(st.f || (m && m[1]) || 'inbox', st.m || (m && m[2] ? +m[2] : 0), false);
  });

  /* ---------------- counts ---------------- */
  function drawLimits() {
    var el = $('#mbLim'), L = S.limits; if (!el || !L) return;
    var big = function (n) { return n >= 1000000; }, fmtN = function (n) { return big(n) ? 'Unlimited' : n.toLocaleString(); };
    var snd = L.send, rcv = L.receive, on = rcv.on;
    var pS = big(snd.max) ? 0 : Math.min(1, snd.used / Math.max(1, snd.max)), pR = (!on || big(rcv.max)) ? 0 : Math.min(1, rcv.used / Math.max(1, rcv.max));
    function ring(r, p, col) { var c = 2 * Math.PI * r; return '<circle cx="39" cy="39" r="' + r + '" fill="none" stroke="#e6ebf0" stroke-width="7"/><circle cx="39" cy="39" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 39 39)"/>'; }
    var cR = pR > .9 ? '#c0392b' : '#0b6e5c', cS = pS > .9 ? '#c0392b' : '#3b6ea5';
    el.innerHTML = '<div class="mb-lim"><h4>Today\u2019s limits</h4><div class="mb-lim-row"><svg viewBox="0 0 78 78" role="img" aria-label="Daily limits">' + ring(33, pR, cR) + ring(22, pS, cS) + '</svg><ul>' +
      '<li><i style="background:' + cS + '"></i><b>Send ' + (big(snd.max) ? 'unlimited' : Math.max(0, snd.max - snd.used).toLocaleString() + ' left') + '</b><span>' + snd.used.toLocaleString() + ' of ' + fmtN(snd.max) + ' new people today</span></li>' +
      (on ? '<li><i style="background:' + cR + '"></i><b>Receive ' + (big(rcv.max) ? 'unlimited' : Math.max(0, rcv.max - rcv.used).toLocaleString() + ' left') + '</b><span>' + rcv.used.toLocaleString() + ' of ' + fmtN(rcv.max) + ' requests today</span></li>' : '<li><i style="background:#c5ccd6"></i><b>Receive off</b><span>Pro, Max or Verified only</span></li>') + '</ul></div>' +
      (L.plan === 'max' ? '' : '<p>' + (L.plan === 'pro' ? 'Max raises these limits further.' : 'Pro and Max send and receive far more.') + ' <a href="/membership">See plans</a></p>') + '</div>';
  }
  var Poll = { id: Math.random().toString(36).slice(2), last: Date.now(), t: null, errs: 0, rev: null, unread: null, at: 0 };
  ['click', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(function (ev) { window.addEventListener(ev, function () { Poll.last = Date.now(); }, { passive: true }); });
  function pollDelay() {          // 30 s while you are active, 60 s after 3 idle minutes, 2 min after 10, longer after errors. Hidden tabs do not ask at all.
    var idle = Date.now() - Poll.last, base = idle < 180000 ? 30000 : (idle < 600000 ? 60000 : 120000);
    if (C.prefs && C.prefs.refresh_sec) base = C.prefs.refresh_sec * 1000;
    if (navigator.connection && navigator.connection.saveData) base *= 2;
    base *= 0.85 + Math.random() * 0.3;
    return Math.min(300000, base * Math.pow(2, Math.min(Poll.errs, 3)));
  }
  function leader() {              // with several tabs open only one asks the server; the others hear about it
    var now = Date.now();
    try { var v = JSON.parse(localStorage.getItem('pzb_lead') || 'null'); if (!v || v.id === Poll.id || now - v.t > 100000) { localStorage.setItem('pzb_lead', JSON.stringify({ id: Poll.id, t: now })); return true; } return false; } catch (e) { return true; }
  }
  function applyCounts(r, live) {
    var c = r.counts || {}; S.counts = c; if (r.limits) S.limits = r.limits; if (r.plan) S.plan = r.plan; S.eligible = !!r.eligible; if (r.csrf) C.csrf = r.csrf;
    drawNav(); drawLimits();
    if (live && Poll.rev !== null && c.rev !== Poll.rev) {
      cclear();
      if ((c.unread || 0) > (Poll.unread || 0)) toast('New message');
      if (!special() && S.page === 1 && !S.q && !S.filter && !selIds().length) loadList(true);   // quietly, no flicker, scroll position kept
    }
    Poll.rev = c.rev; Poll.unread = c.unread;
  }
  function pollTick() {
    clearTimeout(Poll.t);
    if (!document.hidden && leader() && !(C.prefs && C.prefs.auto_refresh === false)) {
      api('counts').then(function (r) {
        if (!r.success) { Poll.errs++; return; }
        Poll.errs = 0; Poll.at = Date.now();
        try { localStorage.setItem('pzb_poll', JSON.stringify({ t: Date.now(), r: r })); } catch (e) { /* ignore */ }
        applyCounts(r, true);
      }).catch(function () { Poll.errs++; }).then(function () { Poll.t = setTimeout(pollTick, pollDelay()); });
    } else Poll.t = setTimeout(pollTick, pollDelay());
  }
  window.addEventListener('storage', function (e) { if (e.key === 'pzb_poll' && e.newValue) { try { applyCounts(JSON.parse(e.newValue).r, true); } catch (x) { /* ignore */ } } });
  function loadCounts() { return api('counts').then(function (r) { if (r.success) applyCounts(r, false); }); }

  /* ---------------- list ---------------- */
  function loadList(silent) {
    var my = ++reqSeq, keep = $('#mbRows') ? $('#mbRows').scrollTop : 0, ck = 'L|' + S.f + '|' + S.page + '|' + S.q + '|' + S.filter + '|' + S.past, hit = silent ? null : cget(ck);
    if (hit) { S.rows = hit.rows; S.total = hit.total; S.pages = hit.pages; S.page = hit.page; S.per = hit.per; S.loading = false; drawRows(); drawPager(); drawTools(); }
    else if (!silent) { S.loading = true; drawRows(); }
    api('list', { folder: S.f, page: S.page, q: S.q, filter: S.filter, past: S.past }).then(function (r) {
      if (my !== reqSeq) return; S.loading = false;
      if (!r.success) { if (!hit) $('#mbRows').innerHTML = '<div class="mb-none"><p>' + esc(r.error || 'Could not load.') + '</p></div>'; return; }
      cput(ck, r); S.rows = r.rows; S.total = r.total; S.pages = r.pages; S.page = r.page; S.per = r.per; drawRows(); drawPager(); drawTools(); if (silent || hit) $('#mbRows').scrollTop = keep;
    }).catch(function () { S.loading = false; if (!hit) $('#mbRows').innerHTML = '<div class="mb-none"><p>Network error. <button class="mb-link" data-act="refresh">Try again</button></p></div>'; });
  }
  function rowHtml(r) {
    var o = r.other || {}, out = r.side === 'out', t = S.f === 'meetings' && r.meeting_ts ? r.meeting_ts : (r.ts || r.created_ts);
    var chips = '';
    if (r.kind === 'hire') chips += '<span class="mb-chip mb-hire">' + ic('brief') + 'Hire</span>';
    if (r.meeting_type && r.meeting_type !== 'none') chips += '<span class="mb-chip mb-cal">' + ic('cal') + esc(S.f === 'meetings' && r.meeting_ts ? tlong(r.meeting_ts).replace(/, \d{4}/, '') : MT[r.meeting_type] || 'Meeting') + '</span>';
    if (r.has_attach) chips += '<span class="mb-chip">' + ic('clip') + 'Files</span>';
    if (r.muted) chips += '<span class="mb-chip">Muted</span>';
    if (r.spam) chips += '<span class="mb-chip mb-st-bad">Suspicious</span>';
    if (out) chips += '<span class="mb-chip mb-st-' + esc(r.status_class) + '">' + esc(r.status_label) + '</span>';
    if (r.folder === 'archive' && S.f === 'starred') chips += '<span class="mb-chip">Archived</span>';
    return '<div class="mb-row' + (r.unread ? ' unread' : '') + (S.open === r.id ? ' on' : '') + (S.sel[r.id] ? ' sel' : '') + '" data-id="' + r.id + '" role="listitem" tabindex="0">' +
      '<label class="mb-ck"><input type="checkbox" data-ck="' + r.id + '"' + (S.sel[r.id] ? ' checked' : '') + ' aria-label="Select"></label>' +
      '<button type="button" class="mb-star' + (r.starred ? ' on' : '') + '" data-star="' + r.id + '" aria-label="' + (r.starred ? 'Unstar' : 'Star') + '">' + ic('star') + '</button>' + av(o) +
      '<div class="mb-rb"><div class="mb-r1"><span class="mb-name">' + (out && !r.replies ? '<small>To</small> ' : '') + esc(o.name || 'Member') + (r.replies ? ' <span class="mb-ctag">' + (r.replies + 1) + '</span>' : '') + '</span>' + (!out && o.email ? '<span class="mb-mail">' + esc(o.email) + '</span>' : (o.username ? '<span class="mb-mail">@' + esc(o.username) + '</span>' : '')) + tierChip(o.tier) + '<time>' + esc(tshort(t)) + '</time></div>' +
      '<div class="mb-r2"><span class="mb-subj">' + esc(r.subject || r.topic) + '</span></div>' +
      '<div class="mb-r3"><span class="mb-snip">' + (r.last_mine ? '<span class="mb-you">You: </span>' : '') + esc(r.snippet || '') + '</span>' + (chips ? '<span class="mb-chips">' + chips + '</span>' : '') + '</div></div></div>';
  }
  function drawRows() {
    var el = $('#mbRows');
    if (S.loading && !S.rows.length) { var sk = ''; for (var i = 0; i < 8; i++) sk += '<div class="mb-row sk"><span class="mb-av"></span><div class="mb-rb"><div class="sk-l w40"></div><div class="sk-l w70"></div><div class="sk-l w55"></div></div></div>'; el.innerHTML = sk; return; }
    if (!S.rows.length) {
      var msg = { inbox: S.eligible ? 'Nothing here yet. Requests that reach you show up in this inbox.' : 'The inbox is for Pro, Max and Verified members. You can still follow everything you sent in Sent.', sent: 'You have not sent anything yet. Open a photographer\'s profile and use Contact or Hire.', starred: 'Star a message to keep it close.', meetings: S.past ? 'No past meetings.' : 'No upcoming meetings.', archive: 'Archived messages are kept here.', snoozed: 'Snoozed conversations are hidden until the time you chose, then they return to the inbox.', spam: 'Nothing suspicious. Requests that looked unsafe would appear here, without any email or notification.', bin: 'The bin is empty. Deleted messages stay here for 30 days.' }[S.f] || 'Nothing here.';
      if (S.q || S.filter) msg = 'No messages match your search.';
      el.innerHTML = '<div class="mb-none">' + ART + '<p>' + esc(msg) + '</p>' + (S.f === 'inbox' && !S.eligible ? '<a class="mb-btn pri" href="/membership">View plans</a>' : '') + '</div>'; return;
    }
    el.style.opacity = S.loading ? .55 : 1;
    el.innerHTML = S.rows.map(rowHtml).join('');
  }
  function drawPager() {
    var a = (S.page - 1) * S.per + 1, b = Math.min(S.total, S.page * S.per);
    $('#mbSub').textContent = S.total ? S.total + (S.total === 1 ? ' message' : ' messages') : '';
    if (S.pages <= 1) { $('#mbPager').innerHTML = S.total ? '<span class="mb-pinfo">Showing all ' + S.total + '</span>' : ''; return; }
    $('#mbPager').innerHTML = '<span class="mb-pinfo">' + a + ' to ' + b + ' of ' + S.total + '</span><span class="mb-pg">' +
      '<button class="mb-ibtn" data-page="1"' + (S.page <= 1 ? ' disabled' : '') + ' aria-label="First page">' + ic('first') + '</button>' +
      '<button class="mb-ibtn" data-page="' + (S.page - 1) + '"' + (S.page <= 1 ? ' disabled' : '') + ' aria-label="Previous page">' + ic('back') + '</button>' +
      '<span class="mb-pnum">' + S.page + ' / ' + S.pages + '</span>' +
      '<button class="mb-ibtn" data-page="' + (S.page + 1) + '"' + (S.page >= S.pages ? ' disabled' : '') + ' aria-label="Next page">' + ic('next') + '</button>' +
      '<button class="mb-ibtn" data-page="' + S.pages + '"' + (S.page >= S.pages ? ' disabled' : '') + ' aria-label="Last page">' + ic('last') + '</button></span>';
  }
  function selIds() { return Object.keys(S.sel).filter(function (k) { return S.sel[k]; }).map(Number); }
  function drawTools() {
    var ids = selIds(), h = '';
    if (special()) { $('#mbTools').innerHTML = ''; return; }
    h += '<label class="mb-ck all"><input type="checkbox" id="mbAll"' + (ids.length && ids.length === S.rows.length ? ' checked' : '') + ' aria-label="Select all on this page"></label>';
    if (!ids.length) {
      h += '<button class="mb-ibtn" data-act="refresh" aria-label="Refresh" title="Refresh">' + ic('refresh') + '</button>';
      if (S.f === 'inbox' && S.counts.unread) h += '<button class="mb-link" data-act="readall">Mark all as read</button>';
      if (S.f === 'meetings') h += '<button class="mb-link" data-act="past">' + (S.past ? 'Show upcoming' : 'Show past meetings') + '</button>';
      if (S.f === 'bin' && S.total) h += '<button class="mb-link bad" data-act="emptybin">Empty the bin</button>';
    } else {
      h += '<span class="mb-selc">' + ids.length + ' selected</span>';
      if (S.f === 'bin') h += '<button class="mb-btn sm" data-bulk="restore">' + ic('undo') + 'Restore</button><button class="mb-btn sm bad" data-bulk="purge">' + ic('trash') + 'Delete forever</button>';
      else {
        h += (S.f === 'archive' || S.f === 'snoozed') ? '<button class="mb-btn sm" data-bulk="unarchive">' + ic('inbox') + 'Move back</button>' : '<button class="mb-btn sm" data-bulk="archive">' + ic('archive') + 'Archive</button>';
        h += '<button class="mb-btn sm" data-bulk="delete">' + ic('trash') + 'Delete</button><button class="mb-btn sm" data-bulk="star">' + ic('star') + 'Star</button>';
        if (S.f === 'inbox') h += '<button class="mb-btn sm" data-bulk="unread">' + ic('mail') + 'Unread</button>';
      }
    }
    $('#mbTools').innerHTML = h;
  }

  /* ---------------- actions ---------------- */
  var WORD = { archive: 'Archived', unarchive: 'Moved back', delete: 'Moved to the bin (kept 30 days)', restore: 'Restored', purge: 'Deleted for good', star: 'Starred', unstar: 'Star removed', mute: 'Conversation muted', unmute: 'Conversation unmuted', snooze: 'Snoozed', unsnooze: 'Back in the inbox', read: 'Marked as read', unread: 'Marked as unread', cancel: 'Request withdrawn', block: 'Sender blocked', unblock: 'Sender unblocked' };
  var UNDO = { archive: 'unarchive', delete: 'restore', star: 'unstar', unstar: 'star', read: 'unread', unread: 'read' };
  function act(op, ids, quiet) {
    if (!ids.length) return Promise.resolve();
    return api('act', {}, { op: op, ids: ids }).then(function (r) {
      if (!r.success) { toast(r.error || 'Could not do that.'); return; }
      if (!quiet) toast(WORD[op] + (ids.length > 1 ? ' (' + ids.length + ')' : ''), UNDO[op] ? function () { act(UNDO[op], ids, true).then(refreshAll); } : null);
      var leaves = (['archive', 'unarchive', 'delete', 'restore', 'purge', 'snooze', 'unsnooze'].indexOf(op) > -1 && !(S.f === 'starred' && (op === 'archive' || op === 'unarchive'))) || (op === 'unstar' && S.f === 'starred');
      if (S.open && ids.indexOf(S.open) > -1 && leaves) { go(S.f, 0); } else { S.sel = {}; }
      refreshAll();
    });
  }
  function refreshAll() { cclear(); loadCounts(); if (!special()) loadList(); }

  /* ---------------- message view ---------------- */
  /* ---- files sent with a message: pictures, videos and PDFs show as cards (the server reads the Cloud share), anything else stays a link ---- */
  function fsz(n) { return n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function attachHtml(u, f) {
    var link = '<a class="mb-attach" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + ic('clip') + '<span>Shared files</span><small>' + esc(String(u).replace(/^https?:\/\//, '').slice(0, 60)) + '</small></a>';
    if (!f) return link;
    if (f.state !== 'open' || !f.items || !f.items.length) return '<div class="mb-files">' + ic('clip') + ' <small class="mb-fnote">These files are no longer available. The link ' + (f.state === 'gone' ? 'was removed.' : 'has ended.') + '</small></div>';
    var h = f.items.map(function (x) {
      var ext = (String(x.name).split('.').pop() || '').toUpperCase().slice(0, 4);
      return '<a class="mb-fc" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" title="' + esc(x.name) + '"><span class="mb-fth">' + (x.thumb ? '<img src="' + esc(x.thumb) + '" alt="" loading="lazy" decoding="async">' : '<em>' + esc(x.type === 'pdf' ? 'PDF' : ext || 'FILE') + '</em>') +
        (x.type === 'video' ? '<i class="mb-play" aria-hidden="true"></i>' : '') + (x.type === 'pdf' && x.thumb ? '<i class="mb-tagpdf">PDF</i>' : '') + '</span><b>' + esc(x.name) + '</b><small>' + fsz(x.size || 0) + '</small></a>';
    }).join('');
    var more = f.total - f.items.length;
    return '<div class="mb-files"><div class="mb-fh">' + ic('clip') + '<b>' + f.total + (f.total === 1 ? ' file' : ' files') + '</b><small>' + fsz(f.bytes || 0) + '</small>' + (f.exp ? '<small>open until ' + esc(new Date(f.exp * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) + '</small>' : '') + '</div>' +
      '<div class="mb-fgrid">' + h + '</div><a class="mb-fall" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + (more > 0 ? 'Open all files (+' + more + ' more)' : 'Open and download') + '</a></div>';
  }
  function fillFiles() { /* the server draws the cards now; kept so older callers do not break */ }
  /* ---- review of a photographer I hired (shown under my sent hiring request once they have answered) ---- */
  function starsTxt(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="' + (i <= n ? 'on' : '') + '">\u2605</span>'; return s; }
  function reviewCard(d) {
    var v = d.review; if (!v) return '';
    var nm = esc(d.other.name.split(' ')[0]);
    if (!v.due) return '<section class="mb-card mb-rev"><h3>' + ic('star') + 'Your review of ' + nm + '</h3><div class="mb-stars">' + starsTxt(v.rating) + '</div>' + (v.text ? '<p>' + esc(v.text) + '</p>' : '') +
      (v.status === 'pending' ? '<small class="mb-hint">Our team is checking your comment before it appears on their profile.</small>' : '<small class="mb-hint">Shown on ' + nm + '\u2019s profile.</small>') + '<button class="mb-link" data-act="reved">Change my review</button></section>';
    return '<section class="mb-card mb-rev due"><h3>' + ic('star') + 'How was working with ' + nm + '?</h3><p>Your review is shown on their profile and helps others choose. It takes a minute.</p>' +
      '<div class="mb-starpick" id="mbRate" role="radiogroup" aria-label="Rating">' + [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" class="' + (v.rating >= i ? 'on' : '') + '" data-act="rate" data-v="' + i + '" role="radio" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '">\u2605</button>'; }).join('') + '</div>' +
      '<textarea id="mbRevT" maxlength="700" rows="3" placeholder="What went well? (optional, no links or contact details)">' + esc(v.text || '') + '</textarea>' +
      '<div class="mb-lrow"><button class="mb-btn pri" data-act="revsave">Post review</button><button class="mb-btn" data-act="revfix" title="Fixes spelling and hides strong words. Your meaning stays.">Improve my writing</button><span class="mb-hint" id="mbRevSt"></span></div></section>';
  }
  function paintMsg(r) {
    S.cur = r; $('#mbView').innerHTML = r.side === 'in' ? viewIn(r) : viewOut(r); fillFiles($('#mbView'));
    var st = $('#mbStage'); if (st) st.value = r.lead.stage;
    if (window.MBX && window.MBX.afterOpen) window.MBX.afterOpen(r);
  }
  function openMsg(id) {
    S.open = id; setPane('view');
    Array.prototype.forEach.call(root.querySelectorAll('.mb-row.on'), function (e) { e.classList.remove('on'); });
    var row = root.querySelector('.mb-row[data-id="' + id + '"]'); if (row) { row.classList.add('on'); row.classList.remove('unread'); }
    var hit = cget('M|' + id);
    if (hit) { paintMsg(hit); } else $('#mbView').innerHTML = '<div class="mb-vload"><div class="sk-l w40"></div><div class="sk-l w70"></div><div class="sk-l w55"></div></div>';
    api('message', { id: id }).then(function (r) {
      if (S.open !== id) return;
      if (!r.success) { $('#mbView').innerHTML = '<div class="mb-empty">' + ART + '<h2>Not available</h2><p>' + esc(r.error || 'This message could not be opened.') + '</p><button class="mb-btn" data-act="back">Back to the list</button></div>'; return; }
      cput('M|' + id, r);
      var typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('.mb-composer');
      if (!hit || !typing) { var y = $('#mbView').scrollTop; paintMsg(r); $('#mbView').scrollTop = hit ? y : 0; }
      if (r.side === 'in' && !r.mb.read_ts) loadCounts();
    }).catch(function () { if (!hit) $('#mbView').innerHTML = '<div class="mb-empty"><h2>Network error</h2><button class="mb-btn" data-act="reopen">Try again</button></div>'; });
  }
  function bar(r, extra) {
    var mbx = r.mb, bin = mbx.folder === 'bin', arc = mbx.folder === 'archive', id = r.req.id;
    return '<div class="mb-vbar"><button class="mb-ibtn mb-only-m" data-act="back" aria-label="Back">' + ic('back') + '</button>' + (extra || '') +
      (bin ? '<button class="mb-btn sm" data-one="restore">' + ic('undo') + 'Restore</button><button class="mb-btn sm bad" data-one="purge">' + ic('trash') + 'Delete forever</button>' :
        '<button class="mb-btn sm" data-one="' + (arc ? 'unarchive' : 'archive') + '">' + ic(arc ? 'inbox' : 'archive') + (arc ? 'Move back' : 'Archive') + '</button><button class="mb-btn sm" data-one="delete">' + ic('trash') + 'Delete</button>') +
      '<button class="mb-ibtn' + (mbx.starred ? ' on star' : '') + '" data-one="' + (mbx.starred ? 'unstar' : 'star') + '" aria-label="Star" title="Star">' + ic('star') + '</button></div>';
  }
  function kvs(rows) { return '<dl class="mb-kv">' + rows.filter(function (x) { return x[1] !== null && x[1] !== undefined && x[1] !== ''; }).map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; }
  function linkify(text, levels) {
    var map = {}; (levels || []).forEach(function (l) { map[l.url] = l.level; });
    return esc(text).replace(/((?:https?:\/\/|www\.)[^\s<]+)/gi, function (m) {
      var raw = m.replace(/&amp;/g, '&'), trail = (raw.match(/[.,;:!?)\]]+$/) || [''])[0], u = raw.slice(0, raw.length - trail.length);
      var href = /^https?:/i.test(u) ? u : 'https://' + u;
      return map[u] === 'trusted' ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(u) + '</a>' + esc(trail) : esc(u) + ' <em class="mb-nolink">link not clickable</em>' + esc(trail);
    });
  }
  function meetingCard(q, mine, theirs, theirName) {
    if (!q.meeting_ts) return '';
    var h = '<section class="mb-card"><h3>' + ic('cal') + (MT[q.meeting_type] || 'Meeting') + '</h3>' + kvs([
      ['Your time', esc(tlong(q.meeting_ts, mine))], [esc(theirName) + '\u2019s time', mine === theirs ? null : esc(tlong(q.meeting_ts, theirs))],
      ['Length', q.duration ? q.duration + ' minutes' : ''], ['Platform', esc(q.platform || '')], ['City', esc(q.location_city || '')], ['Exact place', esc(q.location_note || '')]]);
    if (q.time_custom) h += '<p class="mb-warn">They suggested this time themselves. It may be outside the usual hours.</p>';
    return h + '<button class="mb-btn sm" data-act="ics">' + ic('cal') + 'Add to calendar</button></section>';
  }
  function dleft(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return '';
    var p = d.split('-'), t = Date.UTC(+p[0], +p[1] - 1, +p[2]), n = new Date(), td = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()), k = Math.round((t - td) / 864e5);
    return k < 0 ? ' <span class="mb-due late">' + (-k) + (k === -1 ? ' day' : ' days') + ' ago</span>' : k === 0 ? ' <span class="mb-due soon">today</span>' : ' <span class="mb-due' + (k <= 3 ? ' soon' : '') + '">' + k + (k === 1 ? ' day' : ' days') + ' left</span>';
  }
  function hireCard(q) {
    var x = q.hire; if (q.kind !== 'hire' || !x) return '';
    return '<section class="mb-card"><h3>' + ic('brief') + 'About the job</h3>' + kvs([['Service', esc(q.topic)], ['Needed by', x.deadline ? esc(x.deadline) + dleft(x.deadline) : ''], ['Where', esc(x.location || '')], ['Remote work', x.remote === undefined ? '' : (x.remote ? 'Yes' : 'No')], ['Budget', esc(q.budget || '')]]) + '</section>';
  }
  function chipsFor(q, extra) {
    return '<div class="mb-chips big"><span class="mb-chip">' + esc(KIND[q.kind] || 'Message') + '</span><span class="mb-chip mono">' + esc(q.ref) + '</span>' + (q.edited ? '<span class="mb-chip mb-edit">Edited for clarity</span>' : '') + (extra || '') + '</div>';
  }

  function viewIn(d) {
    var q = d.req, o = d.other, loc = o.location ? [o.location.city, o.location.country].filter(Boolean).join(', ') : '';
    var h = bar(d, q.spam ? '' : '<a class="mb-btn sm pri" href="mailto:' + esc(o.email) + '?subject=' + encodeURIComponent('Re: ' + q.subject) + '">' + ic('reply') + 'Reply by email</a>');
    if (q.spam) h += '<div class="mb-vb" style="padding-bottom:0"><div class="mb-spamnote"><b>Rejected as suspicious.</b> This request was stopped before reaching your inbox, and you were not notified. Further contact with this sender is outside PhotoZone Graphy\u2019s policies and is entirely up to you. Links and extra details are removed.</div></div>';
    h += '<div class="mb-vb"><h2 class="mb-vsub">' + esc(q.subject) + '</h2>' + chipsFor(q);
    h += '<div class="mb-from">' + av(o, 'lg') + '<div><b>' + esc(o.name) + '</b> <span class="mb-mail">&lt;' + esc(o.email) + '&gt;</span><small>@' + esc(o.username) + (loc ? ' &middot; ' + esc(loc) : '') + ' &middot; ' + esc(tlong(q.sent_ts)) + '</small></div></div>';
    h += q.spam ? '<details class="mb-card"><summary style="cursor:pointer;font-weight:650">Show the message</summary><div class="mb-body" style="margin:10px 0 0">' + linkify(q.message, []).replace(/\n/g, '<br>') + '</div></details>' : '<div class="mb-body">' + linkify(q.message, q.links).replace(/\n/g, '<br>') + '</div>';
    if (q.attach) h += attachHtml(q.attach, q.attach_files);
    h += hireCard(q) + meetingCard(q, q.photographer_tz, q.sender_tz || q.photographer_tz, o.name);
    h += '<section class="mb-card"><h3>' + ic('user') + 'About ' + esc(o.name.split(' ')[0]) + '</h3>' + kvs([
      ['Username', '<a href="/@' + encodeURIComponent(o.username) + '" target="_blank" rel="noopener">@' + esc(o.username) + '</a>'], ['Email', '<a href="mailto:' + esc(o.email) + '">' + esc(o.email) + '</a>'], ['Phone', esc(o.phone || '')],
      ['Location', esc(loc)], ['Member since', o.since ? esc(new Date(o.since.replace(' ', 'T')).toLocaleDateString([], { month: 'long', year: 'numeric' })) : ''], ['Membership', o.membership ? esc(o.membership.join(', ')) : ''],
      ['Camera', esc(o.camera || '')], ['Style', esc(o.style || '')], ['Tags', o.tags && o.tags.length ? esc(o.tags.join(', ')) : ''], ['Photos', o.photos != null ? o.photos + ' public, ' + (o.followers || 0) + ' followers' : ''],
      ['Website', o.website ? '<a href="' + esc(o.website) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(o.website.replace(/^https?:\/\//, '')) + '</a>' : ''],
      ['Links', (o.socials || []).map(function (s) { return s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(s.label) + '</a>' : esc(s.label + ': ' + s.value); }).join(' &middot; ')]]) +
      (o.bio ? '<p class="mb-bio">' + esc(o.bio) + '</p>' : '') + '</section>';
    h += '<section class="mb-card"><h3>Your notes</h3><div class="mb-row2"><label>Stage<select id="mbStage">' + STAGES.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<textarea id="mbNote" maxlength="2000" placeholder="Private notes. Only you can see them.">' + esc(d.lead.note || '') + '</textarea><div class="mb-inl"><button class="mb-btn sm" data-act="note">Save notes</button><span class="mb-hint" id="mbNoteSt"></span></div></section>';
    if (d.previous && d.previous.length) h += '<section class="mb-card"><h3>Earlier messages from ' + esc(o.name.split(' ')[0]) + '</h3><ul class="mb-prev">' + d.previous.map(function (p) { return '<li><a href="/clients/inbox/' + p.id + '" data-go="inbox" data-id="' + p.id + '">' + esc(p.subject) + '</a><small>' + esc(tshort(p.sent_ts)) + ' &middot; ' + esc(p.ref) + '</small></li>'; }).join('') + '</ul></section>';
    h += '<div class="mb-foot"><button class="mb-link" data-act="' + (d.blocked ? 'unblock' : 'block') + '">' + ic('block') + (d.blocked ? 'Unblock this sender' : 'Block this sender') + '</button><button class="mb-link" data-act="report">Report a problem</button></div></div>';
    return h;
  }

  /* word-level comparison of what the sender wrote and what was sent */
  function diff(a, b) {
    var A = a.split(/(\s+)/), B = b.split(/(\s+)/);
    if (A.length * B.length > 4000000) return [esc(a), esc(b)];
    var n = A.length, m = B.length, L = [], i, j;
    for (i = 0; i <= n; i++) { L[i] = new Uint16Array(m + 1); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var oa = '', ob = ''; i = 0; j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { oa += esc(A[i]); ob += esc(B[j]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { oa += '<del>' + esc(A[i]) + '</del>'; i++; }
      else { ob += '<ins>' + esc(B[j]) + '</ins>'; j++; }
    }
    while (i < n) oa += '<del>' + esc(A[i++]) + '</del>';
    while (j < m) ob += '<ins>' + esc(B[j++]) + '</ins>';
    return [oa, ob];
  }
  function compareCard(q) {
    var subj = q.subject_original && q.subject_original !== q.subject, msg = !!q.message_original;
    if (!subj && !msg) return '';
    var h = '<section class="mb-card"><h3>' + ic('check') + 'What you wrote and what was sent</h3><p class="mb-hint">Our team made small edits for clarity (grammar, translation or removal of unrelated details). Both versions are saved. Removed words are crossed out, added words are highlighted.</p>';
    if (subj) { var s = diff(q.subject_original, q.subject); h += '<div class="mb-cmp"><div><small>Subject you wrote</small><p>' + s[0] + '</p></div><div><small>Subject sent</small><p>' + s[1] + '</p></div></div>'; }
    if (msg) { var m = diff(q.message_original, q.message); h += '<div class="mb-cmp"><div><small>What you wrote</small><p>' + m[0].replace(/\n/g, '<br>') + '</p></div><div><small>What was sent</small><p>' + m[1].replace(/\n/g, '<br>') + '</p></div></div>'; }
    return h + '</section>';
  }
  function viewOut(d) {
    var q = d.req, o = d.other;
    var h = bar(d, q.can_cancel ? '<button class="mb-btn sm" data-act="cancel">' + ic('x') + 'Withdraw</button>' : '');
    h += '<div class="mb-vb"><h2 class="mb-vsub">' + esc(q.subject) + '</h2>' + chipsFor(q, '<span class="mb-chip mb-st-' + esc(q.status_class) + '">' + esc(q.status_label) + '</span>');
    h += '<div class="mb-from">' + av(o, 'lg') + '<div><small>To</small><b>' + esc(o.name) + '</b><small><a href="/@' + encodeURIComponent(o.username) + '" target="_blank" rel="noopener">@' + esc(o.username) + '</a>' + (o.country ? ' &middot; ' + esc(o.country) : '') + ' &middot; sent ' + esc(tlong(q.created_ts)) + '</small></div></div>';
    if (q.status === 'rejected') h += '<div class="mb-alert bad"><b>Not sent.</b> ' + esc(q.reject_reason || 'It did not meet our guidelines.') + ' You are welcome to write a new message that follows our guidelines.</div>';
    else if (q.status === 'scanning') h += '<div class="mb-alert">We are checking the links in your message. This usually takes a minute or two, then it is sent automatically.</div>';
    else if (q.status === 'pending') h += '<div class="mb-alert">Our team is checking your message. You will get an email and a notification when it is sent, usually within a few hours.</div>';
    else if (q.status === 'sent') h += '<div class="mb-alert ok"><b>Delivered.</b> ' + esc(o.name.split(' ')[0]) + ' can answer you directly at your account email. Replies can take a few days, so check your spam folder too.</div>';
    if (d.seen) h += '<div class="mb-seen">' + ic('check') + 'Seen by ' + esc(o.name.split(' ')[0]) + ' &middot; ' + esc(tlong(d.seen)) + '</div>';
    h += reviewCard(d);
    h += '<section class="mb-card"><h3>' + ic('clock') + 'Status</h3><ol class="mb-tl">' + d.timeline.map(function (t, i) { return '<li class="' + (i === d.timeline.length - 1 ? 'now' : '') + '"><span></span><div>' + esc(t[0]) + '<small>' + esc(tlong(t[1])) + '</small></div></li>'; }).join('') + '</ol></section>';
    h += '<div class="mb-body">' + esc(q.message).replace(/\n/g, '<br>') + '</div>';
    if (q.attach) h += attachHtml(q.attach, q.attach_files);
    h += compareCard(q) + hireCard(q) + meetingCard(q, q.sender_tz || q.photographer_tz, q.photographer_tz, o.name);
    h += '<div class="mb-foot"><button class="mb-link" data-act="report">Contact the team about this message</button></div></div>';
    return h;
  }
  var RSN = {
    'in': [['spam', 'Spam or unwanted promotion'], ['scam', 'Scam or phishing'], ['adult', 'Adult or inappropriate content'], ['harassment', 'Harassment or threats'], ['impersonation', 'Pretending to be someone else'], ['other', 'Something else']],
    out: [['delivery', 'My message was not delivered'], ['edit', 'I disagree with an edit by the team'], ['question', 'I have a question about this message'], ['other', 'Something else']]
  };
  function helpModal() {
    if (document.querySelector('.mb-modal.mb-help')) return;
    var rows = [['j / k', 'Next / previous message'], ['Enter', 'Open the selected message'], ['Esc', 'Close the message'], ['c', 'Write a new message'], ['/', 'Search'], ['e', 'Archive (or move back)'], ['#', 'Delete'], ['s', 'Star'], ['u', 'Mark as unread'], ['Ctrl + Enter', 'Send a reply'], ['?', 'This help']];
    var el = document.createElement('div'); el.className = 'mb-modal mb-help';
    el.innerHTML = '<div class="mb-mcard" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts"><h3>Keyboard shortcuts</h3><dl class="mb-kv">' + rows.map(function (r) { return '<dt><kbd>' + esc(r[0]) + '</kbd></dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl><div class="mb-mact"><button type="button" class="mb-btn pri" data-r="x">Close</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-r="x"]')) el.remove(); });
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { el.remove(); document.removeEventListener('keydown', esc2); } });
  }
  function reportModal() {
    var d = S.cur; if (!d) return; var side = d.side === 'in' ? 'in' : 'out', el = document.createElement('div'); el.className = 'mb-modal';
    el.innerHTML = '<div class="mb-mcard" role="dialog" aria-modal="true" aria-labelledby="mbRt"><h3 id="mbRt">' + (side === 'in' ? 'Report this sender' : 'Contact the team about this message') + '</h3><p class="mb-hint">Your report goes straight to our team. We never open your mailbox or your email.</p><div class="mb-radios">' +
      RSN[side].map(function (x) { return '<label><input type="radio" name="mbRr" value="' + x[0] + '"> ' + esc(x[1]) + '</label>'; }).join('') + '</div><textarea id="mbRn" maxlength="600" placeholder="Add details (optional)"></textarea>' +
      (side === 'in' ? '<label class="mb-chk"><input type="checkbox" id="mbRb"> Also block this sender</label>' : '') + '<div class="mb-mact"><button type="button" class="mb-btn" data-r="x">Cancel</button><button type="button" class="mb-btn pri" data-r="go" disabled>Send report</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('change', function (e) { if (e.target.name === 'mbRr') el.querySelector('[data-r="go"]').disabled = false; });
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('[data-r="x"]')) { el.remove(); return; }
      if (e.target.closest('[data-r="go"]')) {
        var rs = el.querySelector('input[name="mbRr"]:checked'); if (!rs) return; var btn = e.target.closest('button'); btn.disabled = true; btn.textContent = 'Sending...';
        api('report', {}, { id: d.req.id, reason: rs.value, note: el.querySelector('#mbRn').value, block: !!(el.querySelector('#mbRb') && el.querySelector('#mbRb').checked) }).then(function (r) {
          el.remove(); toast(r.success ? 'Report sent to our team' : (r.error || 'Could not send the report')); if (r.success) { loadCounts(); if (d.side === 'in') openMsg(S.open); }
        }).catch(function () { el.remove(); toast('Network error'); });
      }
    });
  }
  function ics(d) {
    var q = d.req, s = q.meeting_ts, e = s + (q.duration || 30) * 60;
    function f(t) { return new Date(t * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PhotoZone Graphy//Clients//EN', 'BEGIN:VEVENT', 'UID:' + q.ref + '@photozonegraphy.com', 'DTSTAMP:' + f(Math.floor(Date.now() / 1000)), 'DTSTART:' + f(s), 'DTEND:' + f(e),
      'SUMMARY:' + (q.subject || 'Meeting').replace(/[\r\n,;]/g, ' '), 'DESCRIPTION:Reference ' + q.ref + (q.platform ? '\\nPlatform: ' + q.platform : ''), 'LOCATION:' + [q.location_note, q.location_city].filter(Boolean).join(', ').replace(/[\r\n,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR'];
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); a.download = q.ref + '.ics'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------------- analytics and blocked ---------------- */
  function loadAnalytics() {
    $('#mbView').innerHTML = '<div class="mb-vload"><div class="sk-l w40"></div><div class="sk-l w70"></div><div class="sk-l w55"></div></div>';
    Promise.all([api('summary'), api('protection')]).then(function (both) {
      var r = both[0], pr = both[1] && both[1].success ? both[1].p : null;
      if (!r.success) { $('#mbView').innerHTML = topbar('Analytics') + '<div class="mb-empty"><h2>Could not load</h2><p>' + esc(r.error || 'Please try again.') + '</p></div>'; return; }
      ['months', 'topics', 'countries', 'kinds', 'types', 'stages', 'dows'].forEach(function (k) { r[k] = r[k] || []; });
      var c = r.counts || {}, max = function (a) { return Math.max.apply(null, a.map(function (x) { return +x.c; }).concat([1])); };
      function bars(a, label) { var m = max(a); return a.length ? '<ul class="mb-bars">' + a.map(function (x) { return '<li><span>' + esc(label ? label(x.k) : x.k) + '</span><div><i style="width:' + Math.max(4, Math.round(+x.c / m * 100)) + '%"></i></div><b>' + x.c + '</b></li>'; }).join('') + '</ul>' : '<p class="mb-hint">Nothing yet.</p>'; }
      var mm = max(r.months), cards = [['Delivered to you', c.total || 0], ['Last 7 days', c.d7 || 0], ['Last 30 days', c.d30 || 0], ['Hiring requests', c.hires || 0], ['Upcoming meetings', c.upcoming || 0], ['Starred', r.starred || 0]];
      $('#mbView').innerHTML = topbar('Analytics') + '<div class="mb-vb wide"><h2 class="mb-vsub">Analytics</h2><p class="mb-hint">Only requests that were really delivered to you are counted.' + (r.form_on ? '' : ' Your contact form is currently off.') + '</p>' +
        protectCard(pr) + '<div class="mb-cards">' + cards.map(function (x) { return '<div class="mb-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
        '<section class="mb-card"><h3>Requests per month</h3>' + (r.months.length ? '<div class="mb-cols">' + r.months.map(function (x) { return '<div title="' + x.c + '"><i style="height:' + Math.max(6, Math.round(+x.c / mm * 100)) + '%"></i><b>' + x.c + '</b><span>' + esc(x.m.slice(2)) + '</span></div>'; }).join('') + '</div>' : '<p class="mb-hint">Nothing yet.</p>') + '</section>' +
        '<div class="mb-grid2"><section class="mb-card"><h3>Topics</h3>' + bars(r.topics) + '</section><section class="mb-card"><h3>Where senders are from</h3>' + bars(r.countries) + '</section>' +
        '<section class="mb-card"><h3>Kind of request</h3>' + bars(r.kinds, function (k) { return KIND[k] || k; }) + '</section><section class="mb-card"><h3>Meeting types</h3>' + bars(r.types, function (k) { return MT[k] || k; }) + '</section>' +
        '<section class="mb-card"><h3>Your pipeline</h3>' + bars(r.stages, function (k) { return (STAGES.filter(function (s) { return s[0] === k; })[0] || [0, k])[1]; }) + '</section><section class="mb-card"><h3>Busiest days</h3>' + bars(r.dows, function (k) { return DOW[(+k) - 1]; }) + '</section></div>' +
        '<div class="mb-foot"><a class="mb-link" href="' + C.api + '?action=export">Download everything as CSV</a></div></div>';
    });
  }
  function protectCard(p) {
    if (!p) return '';
    var rows = [['Flagged words', p.r_words], ['Unsafe links', p.r_links], ['New account check', p.r_new], ['Team review', p.r_other]].filter(function (x) { return x[1] > 0; }), m = Math.max.apply(null, rows.map(function (x) { return x[1]; }).concat([1]));
    return '<section class="mb-card"><h3>' + ic('shield') + 'How we protected you</h3><p><b>' + p.rejected + '</b> suspicious request' + (p.rejected === 1 ? ' was' : 's were') + ' kept out of your inbox (' + p.rejected30 + ' in the last 30 days). <b>' + p.cleared + '</b> more got through only after a safety check, and we scanned the links or text of <b>' + p.scanned + '</b> request' + (p.scanned === 1 ? '' : 's') + '. You were never emailed or notified about the suspicious ones; they wait in <a href="/clients/spam" data-go="spam">Spam</a>.</p>' +
      (rows.length ? '<ul class="mb-bars">' + rows.map(function (x) { return '<li><span>' + esc(x[0]) + '</span><div><i style="width:' + Math.max(4, Math.round(x[1] / m * 100)) + '%"></i></div><b>' + x[1] + '</b></li>'; }).join('') + '</ul>' : '') + '</section>';
  }
  function loadBlocked() {
    $('#mbView').innerHTML = '<div class="mb-vload"><div class="sk-l w40"></div><div class="sk-l w70"></div></div>';
    api('blocked').then(function (r) {
      var rows = r.rows || [];
      $('#mbView').innerHTML = topbar('Blocked senders') + '<div class="mb-vb wide"><h2 class="mb-vsub">Blocked senders</h2><p class="mb-hint">Members you block cannot send you contact or hiring requests. You can unblock them any time.</p>' +
        (rows.length ? '<ul class="mb-blk">' + rows.map(function (b) { return '<li>' + av({ name: b.full_name, avatar: b.profile_image }) + '<div><b>' + esc(b.full_name) + '</b><small>@' + esc(b.username) + ' &middot; blocked ' + esc(tshort(b.created_ts)) + '</small></div><button class="mb-btn sm" data-unb="' + b.user_id + '">Unblock</button></li>'; }).join('') + '</ul>' : '<div class="mb-none">' + ART + '<p>You have not blocked anyone.</p></div>') + '</div>';
    });
  }

  /* ---------------- events ---------------- */
  root.addEventListener('click', function (e) {
    var t = e.target;
    var u = t.closest('[data-undo]'); if (u) { var T = $('#mbToast'); if (T._undo) T._undo(); T.className = 'mb-toast'; return; }
    var nv = t.closest('[data-go]');
    if (nv) { e.preventDefault(); var id = nv.getAttribute('data-id'); go(nv.getAttribute('data-go'), id ? +id : 0); return; }
    var pg = t.closest('[data-page]'); if (pg && !pg.disabled) { S.page = +pg.getAttribute('data-page'); S.sel = {}; loadList(); $('#mbRows').scrollTop = 0; return; }
    var st = t.closest('[data-star]'); if (st) { e.stopPropagation(); var rid = +st.getAttribute('data-star'), row = S.rows.filter(function (x) { return x.id === rid; })[0]; if (row) { row.starred = row.starred ? 0 : 1; st.classList.toggle('on', !!row.starred); act(row.starred ? 'star' : 'unstar', [rid], true).then(loadCounts); } return; }
    if (t.closest('.mb-ck')) { var cb = t.closest('input[data-ck]'); if (cb) { S.sel[cb.getAttribute('data-ck')] = cb.checked; var rr = cb.closest('.mb-row'); if (rr) rr.classList.toggle('sel', cb.checked); drawTools(); } else if (t.id === 'mbAll') { S.rows.forEach(function (r) { S.sel[r.id] = t.checked; }); drawRows(); drawTools(); } return; }
    var bk = t.closest('[data-bulk]'); if (bk) { var op = bk.getAttribute('data-bulk'); var ids = selIds(); if (op === 'purge' && !confirm('Delete ' + ids.length + ' message(s) for good? This cannot be undone.')) return; act(op, ids); return; }
    var on = t.closest('[data-one]'); if (on && S.cur) { var o1 = on.getAttribute('data-one'); if (o1 === 'purge' && !confirm('Delete this message for good? This cannot be undone.')) return; act(o1, [S.cur.req.id]).then(function () { if (S.open && ['star', 'unstar'].indexOf(o1) > -1) openMsg(S.open); }); return; }
    var ub = t.closest('[data-unb]'); if (ub) { api('unblock_user', {}, { user_id: +ub.getAttribute('data-unb') }).then(function () { toast('Sender unblocked'); loadBlocked(); loadCounts(); }); return; }
    var row2 = t.closest('.mb-row'); if (row2 && !row2.classList.contains('sk')) { go(S.f, +row2.getAttribute('data-id')); return; }
    var a = t.closest('[data-act]'); if (!a) return; var A = a.getAttribute('data-act');
    if (A === 'drawer') { S.drawer = !S.drawer; setPane(S.pane); }
    else if (A === 'back') { if (S.cur || S.open) go(S.f, 0); else setPane('list'); }
    else if (A === 'refresh') refreshAll();
    else if (A === 'reopen') openMsg(S.open);
    else if (A === 'rate' && S.cur && S.cur.review) { S.cur.review.rating = +a.getAttribute('data-v'); Array.prototype.forEach.call(root.querySelectorAll('#mbRate button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-v') <= S.cur.review.rating); }); }
    else if (A === 'reved' && S.cur && S.cur.review) { S.cur.review.due = true; var y0 = $('#mbView').scrollTop; paintMsg(S.cur); if (window.MBX && window.MBX.afterOpen) { /* thread is redrawn by paintMsg */ } $('#mbView').scrollTop = y0; }
    else if (A === 'revfix' && S.cur && S.cur.review) {
      var ta = $('#mbRevT'), st1 = $('#mbRevSt'); if (!ta || !ta.value.trim()) { if (st1) st1.textContent = 'Write a few words first.'; return; }
      if (st1) st1.textContent = 'Checking...';
      api('review_check', {}, { text: ta.value }).then(function (r) { var s3 = $('#mbRevSt'); if (!r.success) { if (s3) s3.textContent = r.error || 'Could not check this.'; return; } ta.value = r.text; if (s3) s3.textContent = r.held ? 'Some words need a person to look at them, so your review may appear a little later.' : (r.changed ? (r.note || 'Improved. Read it once more, then post.') : 'Looks good.'); }).catch(function () { var s4 = $('#mbRevSt'); if (s4) s4.textContent = 'Network error. Try again.'; });
    }
    else if (A === 'revsave' && S.cur && S.cur.review) {
      var rv = S.cur.review, tx = $('#mbRevT') ? $('#mbRevT').value : '', st0 = $('#mbRevSt'); if (!rv.rating) { if (st0) st0.textContent = 'Please choose a star rating first.'; return; }
      if (st0) st0.textContent = 'Saving...';
      api('review_save', {}, { id: S.cur.req.id, rating: rv.rating, text: tx }).then(function (r) {
        if (!r.success) { var s1 = $('#mbRevSt'); if (s1) s1.textContent = r.error || 'Could not save your review.'; return; }
        S.cur.review = { due: false, rating: rv.rating, text: (r.text || tx).trim(), status: r.status }; cclear(); toast((r.status === 'pending' ? 'Thanks. Your review will appear after a quick check.' : 'Thanks. Your review is on their profile.') + (r.note ? ' ' + r.note : '')); paintMsg(S.cur);
      }).catch(function () { var s2 = $('#mbRevSt'); if (s2) s2.textContent = 'Network error. Try again.'; });
    }
    else if (A === 'readall') api('act', {}, { op: 'read_all' }).then(function () { toast('All marked as read'); refreshAll(); });
    else if (A === 'past') { S.past = S.past ? 0 : 1; S.page = 1; loadList(); }
    else if (A === 'emptybin') { if (confirm('Empty the bin? Everything in it will be deleted for good.')) api('act', {}, { op: 'empty_bin' }).then(function () { toast('Bin emptied'); refreshAll(); }); }
    else if (A === 'ics' && S.cur) ics(S.cur);
    else if (A === 'report' && S.cur) reportModal();
    else if (A === 'cancel' && S.cur) { if (confirm('Withdraw this request? It will not be sent.')) act('cancel', [S.cur.req.id]).then(function () { openMsg(S.open); }); }
    else if ((A === 'block' || A === 'unblock') && S.cur) { if (A === 'unblock' || confirm('Block this sender? They will not be able to contact you again.')) act(A, [S.cur.req.id], true).then(function () { toast(WORD[A]); openMsg(S.open); }); }
    else if (A === 'note' && S.cur) {
      var stg = $('#mbStage').value, note = $('#mbNote').value; $('#mbNoteSt').textContent = 'Saving...';
      api('lead_save', {}, { id: S.cur.req.id, stage: stg, starred: S.cur.lead.starred, note: note }).then(function (r) { $('#mbNoteSt').textContent = r.success ? 'Saved' : 'Could not save'; if (r.success) { S.cur.lead.stage = stg; S.cur.lead.note = note; } });
    }
  });
  root.addEventListener('keydown', function (e) {
    var tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) { if (e.key === 'Escape' && tg === 'INPUT') e.target.blur(); return; }
    var k = e.key, i = S.rows.findIndex(function (r) { return r.id === S.open; });
    if (k === 'j' || k === 'k') { var n = S.rows[i + (k === 'j' ? 1 : -1)] || (i < 0 ? S.rows[0] : null); if (n) { go(S.f, n.id); var el = root.querySelector('.mb-row[data-id="' + n.id + '"]'); if (el) el.scrollIntoView({ block: 'nearest' }); } }
    else if (k === 'Enter' && document.activeElement && document.activeElement.classList.contains('mb-row')) go(S.f, +document.activeElement.getAttribute('data-id'));
    else if (k === 'Escape') { if (S.open) go(S.f, 0); }
    else if (k === 'c') { go('compose'); }
    else if (k === '?') { helpModal(); }
    else if (k === '/') { e.preventDefault(); var q = $('#mbQ'); if (q) q.focus(); }
    else if (S.cur && !special()) {
      var id = S.cur.req.id;
      if (k === 'e') act(S.cur.mb.folder === 'archive' ? 'unarchive' : 'archive', [id]); else if (k === '#') act('delete', [id]); else if (k === 's') act(S.cur.mb.starred ? 'unstar' : 'star', [id]).then(function () { openMsg(id); });
      else if (k === 'u' && S.cur.side === 'in') { act('unread', [id], true).then(function () { toast('Marked as unread'); go(S.f, 0); refreshAll(); }); }
    }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - Poll.at > 15000) pollTick(); });
  Poll.t = setTimeout(pollTick, pollDelay());

  /* ---------------- start ---------------- */
  window.MBH = { attachHtml: attachHtml, fillFiles: fillFiles, S: S, C: C, api: api, esc: esc, ic: ic, toast: toast, go: go, loadCounts: loadCounts, drawNav: drawNav, topbar: topbar, av: av, tshort: tshort, tlong: tlong, cclear: cclear, refreshAll: refreshAll, openMsg: openMsg, setPane: setPane, ART: ART, act: act, drawLimits: drawLimits };
  shell();
  loadCounts().then(function () { go(S.f, S.open, false); try { history.replaceState({ f: S.f, m: S.open }, '', location.pathname + location.search); } catch (e) { /* ignore */ } });
})();