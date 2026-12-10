/**
 * home_hub.js  (PhotoZone Graphy)   The member Home page: /home
 * Draws the sections that home_api.php returns, in the order the member prefers, and the Customize drawer.
 * Config comes from window.HOME (set by home.php): csrf, user, prefs, order, flags.
 */
(function () {
  'use strict';
  var H = window.HOME; if (!H) return;
  var P = H.prefs, DATA = {}, LAYOUT = (H.order || []).slice(), SEC = {}, LOADED1 = false, LOADED2 = false;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var wide = window.matchMedia('(min-width: 1040px)');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { n = Number(n) || 0; if (n >= 10000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.0', '') + 'k'; return n.toLocaleString(); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function ago(ts) { var s = Math.max(1, Math.floor(Date.now() / 1000 - ts)); if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; var d = Math.round(s / 86400); return d === 1 ? 'yesterday' : d + ' days ago'; }
  function dshort(ts) { return new Date(ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  function api(action, body) {
    var opt = body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': H.csrf }, body: JSON.stringify(Object.assign({ action: action }, body)) } : { credentials: 'same-origin' };
    return fetch('/home_api.php?action=' + action + (body ? '' : ''), opt).then(function (r) { return r.json(); }).catch(function () { return { success: false }; });
  }

  /* ------------------------------------------------------------ what exists */
  var SECTIONS = {
    attention: { t: 'Needs your attention', col: 'main', color: '#c2410c' },
    contests: { t: 'Contests', col: 'main', color: '#0b7a4c', more: ['All contests', '/contests'] },
    since: { t: 'Since your last visit', col: 'main', color: '#2563eb' },
    numbers: { t: 'Your numbers', col: 'main', color: '#7c3aed', more: ['Full analytics', '/profile-analytics'] },
    work: { t: 'Your recent photos', col: 'main', color: '#b45309', more: ['Your profile', '/profile'] },
    picks: { t: 'Picked for you', col: 'main', color: '#0e7490', more: ['Open the gallery', '/gallery'] },
    community: { t: 'People and posts', col: 'main', color: '#be185d', more: ['Find photographers', '/photographers'] },
    cloud: { t: 'Cloud and Transfer', col: 'side', color: '#c2570c', more: ['Open Cloud', '/cloud'] },
    clients: { t: 'Clients', col: 'side', color: '#15803d', more: ['Open Clients', '/clients/inbox'] },
    certs: { t: 'Certificates', col: 'side', color: '#a16207', more: ['All certificates', '/certificates/my_certificates'] },
    health: { t: 'Your account', col: 'side', color: '#475569' },
    roles: { t: 'Staff and jurors', col: 'side', color: '#334155' }
  };
  var SHORT = {
    upload: ['Upload photo', '/upload_image', 'fa-arrow-up-from-bracket'], cloud: ['Cloud', '/cloud', 'fa-cloud'], transfer: ['Transfer', '/transfer', 'fa-paper-plane'],
    contests: ['Contests', '/contests', 'fa-trophy'], clients: ['Clients', '/clients/inbox', 'fa-briefcase'], analytics: ['Analytics', '/profile-analytics', 'fa-chart-line'],
    gallery: ['Gallery', '/gallery', 'fa-images'], feed: ['Feed', '/feed', 'fa-table-cells-large'], certificates: ['Certificates', '/certificates/my_certificates', 'fa-award'],
    photographers: ['Photographers', '/photographers', 'fa-users'], liked: ['Liked photos', '/liked_images', 'fa-heart'], curated: ['Curated', '/curated', 'fa-star'],
    store: ['Points store', '/user/store', 'fa-store'], settings: ['Settings', '/user/settings', 'fa-gear'], help: ['Help', '/help', 'fa-circle-question']
  };
  var NUMLAB = { photo_views: 'Photo views', impressions: 'Impressions', likes: 'Likes', followers: 'New followers', profile_views: 'Profile visits', photos: 'Photos', storage: 'Cloud storage', transfer_dl: 'Transfer downloads', leads: 'New requests' };
  var DEFAULT_SHORT = ['upload', 'cloud', 'transfer', 'contests', 'clients', 'analytics'];

  /* ------------------------------------------------------------ greeting and shortcuts */
  function greet() {
    var h = new Date().getHours(), g = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : h >= 17 && h < 22 ? 'Good evening' : 'Hello';
    $('#hhGreet').textContent = g + ', ' + H.user.name;
  }
  function sub() {
    var a = DATA.attention && DATA.attention.items ? DATA.attention.items.length : 0, c = DATA.contests ? DATA.contests.open_new : 0, parts = [];
    if (a) parts.push(plural(a, 'thing needs', 'things need') + ' your attention');
    if (c) parts.push(plural(c, 'contest is', 'contests are') + ' open for you');
    var el = $('#hhSub'); el.textContent = parts.length ? parts.join(' · ') : '@' + H.user.username + ' · ' + H.user.plan + ' plan';
  }
  function shortcuts() {
    var uses = P.uses || {}, list = (P.shortcuts && P.shortcuts.length ? P.shortcuts : DEFAULT_SHORT).slice();
    list = list.filter(function (k) { return SHORT[k] && (k !== 'clients' || P.shortcuts && P.shortcuts.indexOf('clients') > -1 || DATA.clients); });
    if (P.smart) list.sort(function (a, b) { return (uses['sc:' + b] || 0) - (uses['sc:' + a] || 0); });
    $('#hhShort').innerHTML = list.map(function (k) { var s = SHORT[k]; return '<a class="hh-sc" data-sc="' + k + '" href="' + s[1] + '"><i class="fa-solid ' + s[2] + '"></i><span>' + esc(s[0]) + '</span></a>'; }).join('');
  }

  /* ------------------------------------------------------------ section renderers */
  function head(id, extra) {
    var m = SECTIONS[id], more = m.more ? '<a class="hh-more" href="' + m.more[1] + '">' + esc(m.more[0]) + '</a>' : '';
    return '<h2 class="hh-h"><i class="hh-dot" style="background:' + m.color + '"></i>' + esc(extra || m.t) + more + '</h2>';
  }
  function cd(ts, prefix) { return '<span class="hh-cd" data-ts="' + ts + '" data-p="' + esc(prefix) + '"></span>'; }
  function cdText(ts, prefix) {
    var s = ts - Math.floor(Date.now() / 1000); if (s <= 0) return 'Closed';
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return prefix + ' ' + (d >= 1 ? d + 'd ' + h + 'h' : h >= 1 ? h + 'h ' + m + 'm' : Math.max(1, m) + 'm');
  }
  var R = {
    attention: function (d) {
      var it = d && d.items || [];
      if (!it.length) return head('attention') + '<p class="hh-ok"><i class="fa-solid fa-check"></i> Nothing needs your attention right now.</p>';
      return head('attention') + '<ul class="hh-list">' + it.map(function (x) { return '<li class="hh-row ' + (x.tone === 'urgent' ? 'urgent' : '') + '"><span class="hh-rt">' + esc(x.text) + '</span><a class="hh-act" href="' + esc(x.url) + '">' + esc(x.btn) + '</a></li>'; }).join('') + '</ul>';
    },
    contests: function (d) {
      if (!d) return '';
      var rows = d.open.map(function (o) {
        return '<li class="hh-row"><span class="hh-rt"><b>' + esc(o.name) + '</b><small>' + (o.deadline_ts ? cd(o.deadline_ts, 'Closes in') : 'Open now') + (o.entered ? ' · You have entered' : '') + '</small></span>' +
          '<a class="hh-act' + (o.entered ? '' : ' pri') + '" href="' + esc(o.url) + '">' + (o.entered ? 'View' : 'Enter now') + '</a></li>';
      }).join('') + d.soon.map(function (o) { return '<li class="hh-row"><span class="hh-rt"><b>' + esc(o.name) + '</b><small>' + (o.opens_ts ? cd(o.opens_ts, 'Opens in') : 'Opening soon') + '</small></span><a class="hh-act" href="' + esc(o.url) + '">Details</a></li>'; }).join('');
      return head('contests', d.open_new ? plural(d.open_new, 'contest is', 'contests are') + ' open for you' : 'Contests') + '<ul class="hh-list">' + rows + '</ul>';
    },
    since: function (d) {
      if (!d || !d.items || !d.items.length) return '';
      return head('since', 'Since your last visit (' + ago(d.since_ts) + ')') + '<div class="hh-since">' + d.items.map(function (x) { return '<a href="' + esc(x.url) + '"><b>' + num(x.n) + '</b><span>' + esc(x.n === 1 ? x.one : x.many) + '</span></a>'; }).join('') + '</div>';
    },
    numbers: function (d) {
      if (!d || !d.items || !d.items.length) return '';
      return head('numbers') + '<div class="hh-nums">' + d.items.map(function (x) {
        var dl = x.delta == null ? '' : x.delta > 0 ? '<em class="up">▲ ' + num(x.delta) + ' more than the week before</em>' : x.delta < 0 ? '<em class="down">▼ ' + num(-x.delta) + ' fewer than the week before</em>' : '<em>Same as the week before</em>';
        return '<a class="hh-num" href="' + esc(x.url) + '"><span class="hh-nl">' + esc(x.label) + '</span><b>' + (x.text != null ? esc(x.text) : num(x.value)) + '</b><small>' + esc(x.sub || '') + '</small>' + dl + '</a>';
      }).join('') + '</div><p class="hh-star">* Numbers are for your own photos and pages. Change which ones show in Customize.</p>';
    },
    work: function (d) {
      if (!d || !d.items) return '';
      return head('work') + '<div class="hh-photos">' + d.items.map(function (x) {
        var st = x.status === 'pending' ? '<i class="hh-tag">In review</i>' : x.status === 'rejected' ? '<i class="hh-tag bad">Needs attention</i>' : x.best ? '<i class="hh-tag good">Doing best</i>' : '';
        return '<a class="hh-ph" href="' + esc(x.url) + '"><span class="hh-img"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt="">' + st + '</span><span class="hh-pt">' + esc(x.title || 'Untitled') + '</span><span class="hh-ps"><i class="fa-solid fa-heart"></i> ' + num(x.likes) + ' · ' + num(x.views) + ' views' + (x.imps ? ' · ' + num(x.imps) + ' shown' : '') + '</span></a>';
      }).join('') + '</div>';
    },
    picks: function (d) {
      if (!d || !d.items) return '';
      var personal = d.items.some(function (x) { return x.personal; });
      return head('picks', personal ? 'Picked for you' : 'Recent in the gallery') + '<div class="hh-photos small">' + d.items.map(function (x) {
        return '<a class="hh-ph" href="' + esc(x.url) + '"><span class="hh-img"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt=""></span><span class="hh-pt">' + esc(x.title || 'Untitled') + '</span><span class="hh-ps">by ' + esc(x.by) + '</span></a>';
      }).join('') + '</div>' + (personal ? '<p class="hh-star">* These follow what you look at, like and follow. Open the feed for more.</p>' : '');
    },
    community: function (d) {
      if (!d) return '';
      var h = head('community');
      if (d.strip && d.strip.length) h += '<h3 class="hh-h3">New from people you follow</h3><div class="hh-strip">' + d.strip.map(function (x) { return '<a href="' + esc(x.url) + '" title="' + esc(x.title) + '"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt=""><span>' + esc(x.by) + '</span></a>'; }).join('') + '</div>';
      else if (!d.following) h += '<p class="hh-sub">Follow photographers and their new photos will show here.</p>';
      if (d.suggested && d.suggested.length) h += '<h3 class="hh-h3">People you may like</h3><ul class="hh-list">' + d.suggested.map(function (p) {
        return '<li class="hh-row"><a class="hh-who" href="/@' + encodeURIComponent(p.user) + '">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" width="36" height="36" loading="lazy">' : '<span class="hh-av"><i class="fa-solid fa-user"></i></span>') + '<span><b>' + esc(p.name) + (p.verified ? ' <i class="fa-solid fa-circle-check hh-v"></i>' : '') + '</b><small>' + esc(p.near ? 'Near you' : p.country) + (p.followers ? ' · ' + num(p.followers) + ' followers' : '') + '</small></span></a><button type="button" class="hh-act" data-follow="' + p.id + '">Follow</button></li>';
      }).join('') + '</ul>';
      return h;
    },
    cloud: function (d) {
      if (!d) return '';
      var h = head('cloud');
      if (!d.used_any && !d.used) return h + '<p class="hh-sub">Store photos, send big files and share client galleries from one place.</p><div class="hh-btns"><a class="hh-act pri" href="/cloud">Try Cloud</a><a class="hh-act" href="/transfer">Send a Transfer</a></div>';
      if (d.total) { var pc = Math.min(100, Math.round(d.used * 100 / d.total)); h += '<div class="hh-bar' + (pc >= 90 ? ' full' : '') + '"><i style="width:' + pc + '%"></i></div><p class="hh-bl"><b>' + esc(d.used_text) + '</b> of ' + esc(d.total_text) + ' used</p>'; }
      else if (d.used_text) h += '<p class="hh-bl"><b>' + esc(d.used_text) + '</b> used</p>';
      var l = [];
      if (d.files) l.push(plural(num(d.files), 'file', 'files') + ' in Cloud');
      if (d.galleries) l.push(plural(d.galleries, 'client gallery', 'client galleries') + ' published');
      if (d.transfers) l.push(plural(d.transfers, 'active Transfer', 'active Transfers') + ': ' + num(d.opens) + ' opened, ' + num(d.downloads) + ' downloaded');
      return h + (l.length ? '<ul class="hh-mini">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '<div class="hh-btns"><a class="hh-act" href="/cloud">Upload to Cloud</a><a class="hh-act" href="/transfer">Send a Transfer</a></div>';
    },
    clients: function (d) {
      if (!d) return '';
      var s = d.stages, l = [];
      if (d.unread) l.push('<b>' + plural(d.unread, 'unread message', 'unread messages') + '</b>');
      l.push('New ' + s['new'] + ' · Replied ' + s.replied + ' · Booked ' + s.booked + ' · Done ' + s.done);
      if (d.quotes_open) l.push(plural(d.quotes_open, 'quote', 'quotes') + ' waiting for a client');
      if (d.quotes_for_me) l.push('<b>' + plural(d.quotes_for_me, 'quote', 'quotes') + ' waiting for you</b>');
      if (d.next_reminder) l.push('Next reminder: ' + dshort(d.next_reminder.ts) + (d.next_reminder.note ? ' (' + esc(d.next_reminder.note) + ')' : ''));
      l.push('Open for hire: ' + (d.hiring ? 'on' : 'off'));
      return head('clients') + '<ul class="hh-mini">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><div class="hh-btns"><a class="hh-act" href="/clients/inbox">Inbox</a><a class="hh-act" href="/clients/pipeline">Pipeline</a></div>';
    },
    certs: function (d) {
      if (!d || !d.items) return '';
      return head('certs') + '<ul class="hh-list">' + d.items.map(function (x) { return '<li class="hh-row"><span class="hh-rt"><b>' + esc(x.event_name || 'Certificate') + '</b><small>' + esc(x.certificate_type || '') + (x.event_date ? ' · ' + esc(String(x.event_date).slice(0, 10)) : '') + '</small></span><a class="hh-act" href="' + esc(x.verify_url) + '">View</a></li>'; }).join('') + '</ul>';
    },
    health: function (d) {
      if (!d) return '';
      var left = d.steps.filter(function (s) { return !s.done; }), pc = Math.round(d.done * 100 / d.total);
      var h = head('health') + '<p class="hh-bl"><b>' + esc(d.plan) + ' plan</b>' + (d.verified ? ' · Verified' : '') + (d.plan_ends ? ' · until ' + dshort(d.plan_ends) : '') + '</p>';
      if (left.length) h += '<p class="hh-bl">Profile setup: ' + d.done + ' of ' + d.total + '</p><div class="hh-bar"><i style="width:' + pc + '%"></i></div><ul class="hh-list">' + left.slice(0, 3).map(function (s) { return '<li class="hh-row"><span class="hh-rt">' + esc(s.t) + '</span><a class="hh-act" href="' + esc(s.url) + '">Do it</a></li>'; }).join('') + '</ul>';
      return h + '<div class="hh-btns"><a class="hh-act" href="/achievements">Achievements</a><a class="hh-act" href="/user/store">Points store</a>' + (d.plan === 'Free' ? '<a class="hh-act pri" href="/membership">See plans</a>' : '') + '</div>';
    },
    roles: function (d) {
      if (!d || !d.items) return '';
      return head('roles') + '<ul class="hh-list">' + d.items.map(function (x) { return '<li class="hh-row"><span class="hh-rt">' + esc(x.label) + (x.n != null ? ' <b>' + num(x.n) + '</b>' : '') + '</span><a class="hh-act" href="' + esc(x.url) + '">Open</a></li>'; }).join('') + '</ul>';
    }
  };

  /* ------------------------------------------------------------ placing and filling */
  function ensure() {
    Object.keys(SECTIONS).forEach(function (id) {
      if (SEC[id]) return;
      var el = document.createElement('section'); el.className = 'hh-sec'; el.id = 'sec-' + id; el.setAttribute('data-sec', id);
      el.innerHTML = '<div class="hh-skl"><i></i><i></i><i></i></div>'; SEC[id] = el;
    });
  }
  function place() {
    ensure();
    var main = $('#hhMain'), side = $('#hhSide'); main.innerHTML = ''; side.innerHTML = '';
    var hide = P.hidden || [];
    LAYOUT.forEach(function (id) {
      if (!SECTIONS[id] || hide.indexOf(id) > -1) return;
      var col = wide.matches && SECTIONS[id].col === 'side' ? side : main;
      if (id === 'contests' && wide.matches) col = main;
      col.appendChild(SEC[id]);
    });
    side.hidden = !wide.matches;
  }
  function fill(id) {
    var el = SEC[id]; if (!el) return;
    var part1 = ['attention', 'contests', 'since', 'numbers', 'cloud', 'clients', 'health', 'roles'].indexOf(id) > -1;
    if (part1 ? !LOADED1 : !LOADED2) return;
    var html = ''; try { html = R[id](DATA[id]); } catch (e) { html = ''; }
    el.innerHTML = html; el.hidden = !html;
  }
  function fillAll() { Object.keys(SECTIONS).forEach(fill); tick(); }
  function tick() { document.querySelectorAll('.hh-cd').forEach(function (e) { e.textContent = cdText(+e.getAttribute('data-ts'), e.getAttribute('data-p')); }); }
  setInterval(tick, 30000);
  wide.addEventListener ? wide.addEventListener('change', place) : wide.addListener(place);

  function load() {
    LOADED1 = LOADED2 = false;
    api('board&part=1').then(function (j) {
      if (j.success) { Object.keys(j.sections).forEach(function (k) { DATA[k] = j.sections[k]; }); LAYOUT = j.layout || LAYOUT; }
      LOADED1 = true; place(); fillAll(); sub(); shortcuts();
    });
    api('board&part=2').then(function (j) {
      if (j.success) Object.keys(j.sections).forEach(function (k) { DATA[k] = j.sections[k]; });
      LOADED2 = true; fillAll(); fixWork();
    });
  }
  function fixWork() { /* keep the contest countdowns ticking after late sections are drawn */ tick(); }

  /* ------------------------------------------------------------ clicks: usage, follow */
  function use(key) { try { fetch('/home_api.php?action=use', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': H.csrf }, body: JSON.stringify({ action: 'use', key: key }) }); } catch (e) { } }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-follow]');
    if (f) {
      var id = +f.getAttribute('data-follow'); f.disabled = true;
      fetch('/follow_action.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: id, action: 'follow' }) }).then(function (r) { return r.json(); }).then(function (j) { f.textContent = j.success || j.error === 'Already following' ? 'Following' : 'Try again'; f.disabled = !!(j.success || j.error === 'Already following'); }).catch(function () { f.disabled = false; });
      return;
    }
    var sc = e.target.closest('a[data-sc]'); if (sc) { use('sc:' + sc.getAttribute('data-sc')); return; }
    var sec = e.target.closest('[data-sec]'), a = e.target.closest('a'); if (sec && a && $('#hh').contains(sec)) use(sec.getAttribute('data-sec'));
  });

  /* ------------------------------------------------------------ customize drawer */
  var dr = $('#hhDrawer'), scrim = $('#hhScrim'), saveT = null;
  function drawer() {
    var hid = P.hidden || [];
    var secs = P.order.map(function (id, i) {
      var locked = id === 'attention';
      return '<li data-id="' + id + '"><label><input type="checkbox" data-show="' + id + '"' + (hid.indexOf(id) > -1 ? '' : ' checked') + (locked ? ' disabled' : '') + '> ' + esc(SECTIONS[id].t) + '</label>' +
        '<span class="hh-mv"><button type="button" data-mv="-1" aria-label="Move up"' + (P.smart || i === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-mv="1" aria-label="Move down"' + (P.smart || i === P.order.length - 1 ? ' disabled' : '') + '>↓</button></span></li>';
    }).join('');
    var nums = Object.keys(NUMLAB).map(function (k) { return '<label><input type="checkbox" data-num="' + k + '"' + (P.numbers.indexOf(k) > -1 ? ' checked' : '') + '> ' + esc(NUMLAB[k]) + '</label>'; }).join('');
    var shs = Object.keys(SHORT).map(function (k) { return '<label><input type="checkbox" data-shc="' + k + '"' + ((P.shortcuts && P.shortcuts.length ? P.shortcuts : DEFAULT_SHORT).indexOf(k) > -1 ? ' checked' : '') + '> ' + esc(SHORT[k][0]) + '</label>'; }).join('');
    dr.innerHTML = '<div class="hh-dh"><h2>Customize Home</h2><button type="button" id="hhClose" aria-label="Close">×</button></div><div class="hh-db">' +
      '<label class="hh-opt"><input type="checkbox" id="hhSmart"' + (P.smart ? ' checked' : '') + '> Arrange sections by what I use most</label><p class="hh-star">* Needs your attention and open contests stay on top. Turn this off to set the order yourself.</p>' +
      '<h3>Sections</h3><ul class="hh-ol">' + secs + '</ul>' +
      '<h3>Numbers to show</h3><div class="hh-chk">' + nums + '</div><p class="hh-star">* Up to 6.</p>' +
      '<h3>Shortcuts</h3><div class="hh-chk">' + shs + '</div><p class="hh-star">* Up to 8. The ones you use most come first.</p>' +
      '<h3>Spacing</h3><label class="hh-opt"><input type="radio" name="hhd" value="cozy"' + (P.density === 'compact' ? '' : ' checked') + '> Comfortable</label><label class="hh-opt"><input type="radio" name="hhd" value="compact"' + (P.density === 'compact' ? ' checked' : '') + '> Compact</label>' +
      '<h3>When I open photozonegraphy.com</h3><select id="hhStart" class="hh-sel"><option value="home">Go to Home</option><option value="feed">Go to the feed</option><option value="index">Show the public homepage</option></select>' +
      '<p class="hh-star">* The public homepage is always at /index.</p><button type="button" class="hh-act" id="hhReset">Reset to the default layout</button></div>';
    $('#hhStart').value = P.start || 'home';
  }
  function openDr() { drawer(); dr.classList.add('on'); dr.setAttribute('aria-hidden', 'false'); scrim.hidden = false; var c = $('#hhClose'); if (c) c.focus(); }
  function closeDr() { dr.classList.remove('on'); dr.setAttribute('aria-hidden', 'true'); scrim.hidden = true; var b = $('#hhCustomize'); if (b) b.focus(); }
  $('#hhCustomize').addEventListener('click', openDr);
  scrim.addEventListener('click', closeDr);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dr.classList.contains('on')) closeDr(); });
  function collect() {
    var q = function (s) { return Array.prototype.slice.call(dr.querySelectorAll(s)); };
    var hidden = q('[data-show]').filter(function (x) { return !x.checked; }).map(function (x) { return x.getAttribute('data-show'); });
    var nums = q('[data-num]').filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-num'); }).slice(0, 6);
    var shs = q('[data-shc]').filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-shc'); }).slice(0, 8);
    var den = dr.querySelector('input[name=hhd]:checked');
    return { smart: $('#hhSmart').checked, order: P.order, hidden: hidden, numbers: nums.length ? nums : P.numbers, shortcuts: shs, density: den ? den.value : 'cozy', start: $('#hhStart').value };
  }
  function save(p) {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      api('prefs_save', { prefs: p }).then(function (j) { if (j.success) { P = j.prefs; $('#hh').setAttribute('data-density', P.density); load(); } });
    }, 350);
  }
  dr.addEventListener('change', function (e) { var p = collect(); P = Object.assign({}, P, p, { uses: P.uses }); save(p); if (e.target && e.target.id === 'hhSmart') drawer(); });
  dr.addEventListener('click', function (e) {
    if (e.target.id === 'hhClose') { closeDr(); return; }
    if (e.target.id === 'hhReset') { api('prefs_reset', {}).then(function (j) { if (j.success) { P = j.prefs; $('#hh').setAttribute('data-density', P.density); drawer(); load(); } }); return; }
    var mv = e.target.closest('[data-mv]'); if (!mv || mv.disabled) return;
    var li = mv.closest('li'), id = li.getAttribute('data-id'), i = P.order.indexOf(id), j = i + (+mv.getAttribute('data-mv'));
    if (j < 0 || j >= P.order.length) return;
    P.order.splice(j, 0, P.order.splice(i, 1)[0]); drawer(); var p = collect(); p.order = P.order; save(p);
  });

  /* ------------------------------------------------------------ go */
  $('#hh').setAttribute('data-density', P.density || 'cozy');
  greet(); shortcuts(); place(); load();
})();
