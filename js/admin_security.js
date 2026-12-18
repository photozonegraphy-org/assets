/*! admin_security.js - PhotoZone Graphy security console (loaded by admin/admin_security.php).
 *  Sections are fetched only when opened. Uses the classes of admin_analytics.css. */
(function () {
  'use strict';
  var CFG = window.PZG_SEC || {};
  var view = document.getElementById('view');
  var navEl = document.getElementById('nav');
  var titleEl = document.getElementById('pageTitle');
  var rangeSel = document.getElementById('rangeSel');
  var toastEl = document.getElementById('toast');
  var timer = null, cur = 'home', curArg = '', reqId = 0;

  /* ---------------------------------------------------------- small helpers */
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return Number(v || 0).toLocaleString('en-US'); }
  function ago(s) {
    s = Number(s);
    if (isNaN(s)) return '';
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return Math.floor(s / 86400) + ' d ago';
  }
  function toast(msg, bad) {
    toastEl.textContent = msg; toastEl.hidden = false; toastEl.style.borderColor = bad ? 'var(--bad)' : '';
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }
  function api(action, params) {
    var q = new URLSearchParams(params || {}); q.set('a', action);
    return fetch(CFG.api + '?' + q.toString(), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); });
  }
  function post(action, body) {
    return fetch(CFG.api + '?a=' + action, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': CFG.csrf }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); });
  }
  function flag(cc) {
    if (!cc || cc.length !== 2) return '';
    return String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); })) + ' ';
  }
  var EVT = {
    acct_notme: ['This was not me', 'bad'], logout: ['Signed out', 'info'], password_change: ['Password changed', 'warn'], login_new: ['New device', 'warn'], cloud_use: ['Cloud opened', 'info'], cloud_act: ['Cloud action', ''], cloud_sync: ['Cloud sync', ''], transfer_use: ['Transfer opened', 'info'], transfer_act: ['Transfer action', ''],
    login_ok: ['Signed in', 'good'], login_fail: ['Wrong password', 'bad'], login_blocked: ['Blocked', 'bad'], login_denied: ['Denied', 'warn'], login_2fa_step: ['Password ok, 2FA next', 'info'],
    '2fa_fail': ['Wrong 2FA code', 'bad'], signup_ok: ['Signed up', 'good'], signup_fail: ['Sign-up failed', 'warn'], signup_throttled: ['Sign-up slowed', 'warn'],
    reset_request: ['Reset started', 'info'], reset_ok: ['Password reset', 'good'], reset_fail: ['Reset failed', 'warn'], reset_throttled: ['Reset slowed', 'warn'],
    turnstile_fail: ['Captcha failed', 'warn'], user_warned: ['Owner warned', 'info'], admin_block: ['Admin block', 'info'], admin_unblock: ['Admin unblock', 'info'], admin_signout: ['Admin sign-out', 'info']
  };
  function evBadge(ev) { var x = EVT[ev] || [ev, '']; return '<span class="badge' + (x[1] ? ' b-' + x[1] : '') + '">' + e(x[0]) + '</span>'; }
  function loading() { view.innerHTML = '<div class="empty">Loading...</div>'; }
  function fail(msg) { view.innerHTML = '<div class="err">' + e(msg || 'Could not load this section.') + '</div>'; }
  function head(h, p, extra) { return '<div class="head"><div><h2>' + e(h) + '</h2>' + (p ? '<p>' + e(p) + '</p>' : '') + '</div>' + (extra || '') + '</div>'; }
  function kpi(label, val, sub, tone) { return '<div class="card kpi"><div class="k-l">' + e(label) + '</div><div class="k-v"' + (tone ? ' style="color:var(--' + tone + ')"' : '') + '>' + n(val) + '</div><div class="k-s">' + e(sub || '') + '</div></div>'; }
  function barList(rows, labelKey, valKey, fmt) {
    var max = 0; rows.forEach(function (r) { max = Math.max(max, Number(r[valKey]) || 0); });
    if (!rows.length) return '<div class="empty" style="padding:18px">Nothing in this range.</div>';
    return '<div class="bl">' + rows.map(function (r) {
      var v = Number(r[valKey]) || 0;
      return '<div class="bl-r"><span class="l">' + (fmt ? fmt(r) : e(r[labelKey])) + '</span><span class="v">' + n(v) + '</span><span class="bar"><i style="width:' + (max ? Math.max(2, v / max * 100) : 0) + '%"></i></span></div>';
    }).join('') + '</div>';
  }

  /* ---------------------------------------------------------- charts (plain SVG) */
  function lineChart(rows, keys, colors, names, bucket) {
    if (!rows.length) return '<div class="empty">No data in this range.</div>';
    var W = 720, H = 230, L = 38, R = 8, T = 10, B = 26, max = 1;
    rows.forEach(function (r) { keys.forEach(function (k) { max = Math.max(max, Number(r[k]) || 0); }); });
    var step = (W - L - R) / Math.max(1, rows.length - 1);
    function X(i) { return L + (rows.length === 1 ? (W - L - R) / 2 : i * step); }
    function Y(v) { return T + (H - T - B) * (1 - (Number(v) || 0) / max); }
    var g = '';
    for (var i = 0; i <= 4; i++) {
      var y = T + (H - T - B) * i / 4;
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="var(--grid)"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10.5" fill="var(--mu)">' + n(Math.round(max * (1 - i / 4))) + '</text>';
    }
    var every = Math.ceil(rows.length / 8);
    rows.forEach(function (r, i2) {
      if (i2 % every === 0) {
        var lab = String(r.b || '').slice(bucket === 'hour' ? 5 : 5);
        g += '<text x="' + X(i2) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="10.5" fill="var(--mu)">' + e(lab) + '</text>';
      }
    });
    keys.forEach(function (k, ki) {
      var pts = rows.map(function (r, i3) { return X(i3).toFixed(1) + ',' + Y(r[k]).toFixed(1); }).join(' ');
      g += '<polyline fill="none" stroke="' + colors[ki] + '" stroke-width="2" stroke-linejoin="round" points="' + pts + '"/>';
      rows.forEach(function (r, i4) { g += '<circle cx="' + X(i4).toFixed(1) + '" cy="' + Y(r[k]).toFixed(1) + '" r="' + (rows.length > 40 ? 1.5 : 3) + '" fill="' + colors[ki] + '"><title>' + e(names[ki]) + ' ' + e(r.b) + ': ' + n(r[k]) + '</title></circle>'; });
    });
    var legend = '<div class="legend">' + names.map(function (nm, i5) { return '<span><i style="background:' + colors[i5] + '"></i>' + e(nm) + '</span>'; }).join('') + '</div>';
    return legend + '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img">' + g + '</svg></div>';
  }
  function heat(rows, key) {
    var m = {}, max = 1; rows.forEach(function (r) { m[r.h] = Number(r[key]) || 0; max = Math.max(max, m[r.h]); });
    var s = '<div class="hm-wrap"><div class="hm"><span></span>';
    for (var h = 0; h < 24; h++) s += '<span class="h">' + h + '</span>';
    s += '<span>' + e(key === 'fail' ? 'Fail' : 'OK') + '</span>';
    for (var h2 = 0; h2 < 24; h2++) { var v = m[h2] || 0; s += '<span class="c" title="' + h2 + ':00 - ' + n(v) + '" style="background:rgba(var(--ac-rgb),' + (v ? 0.12 + 0.88 * v / max : 0.05).toFixed(2) + ')"></span>'; }
    return s + '</div></div>';
  }
  function devLabel(r) { return e((r.browser || '?') + ' / ' + (r.os || '?') + (r.device_type ? ' / ' + r.device_type : '')); }
  function where(r) { return flag(r.country) + e(((r.city ? r.city + ', ' : '') + (r.country || '')) || 'Unknown'); }

  /* ---------------------------------------------------------- online status (live) */
  function statusBadge(st) {
    return st === 'online' ? '<span class="badge b-good"><span class="live" style="margin:0"></span>Online</span>' : (st === 'away' ? '<span class="badge b-warn">Away</span>' : '<span class="badge">Offline</span>');
  }
  function agoS(s) { s = Number(s); if (isNaN(s)) return ''; if (s < 5) return 'just now'; if (s < 60) return s + ' s ago'; return ago(s); }
  function stateText(st) { st = Number(st); return st === 1 ? 'tab active' : (st === 2 ? 'tab open, no activity' : 'tab hidden'); }
  function statCard(u) {
    return '<div class="card kpi" id="uStat"><div class="k-l">Status</div><div class="k-v" style="font-size:20px">' + (u.status === 'online' ? '<span class="live"></span>Online now' : (u.status === 'away' ? 'Away' : 'Offline')) + '</div><div class="k-s">'
      + (u.ping ? 'Last ping ' + agoS(u.ping.ping_ago) + ' (' + e(u.ping.last_ping) + '), ' + stateText(u.ping.state) + ', on ' + e(u.ping.page || '/') + (u.ping.ip ? ', ' + e(u.ping.ip) : '') + '. ' : 'No recent ping. ')
      + 'Last active ' + (u.last_active ? ago(u.ago) + ' (' + e(u.last_active) + ')' : 'never') + '</div></div>';
  }
  var liveUser = null;          // the member shown in the detail view, for in-place status updates
  var CMD_NAME = { remote: 'Remote help asked', signout: 'Sign out everywhere', block: 'Block sign-in', notice: 'Notice shown', banner: 'Banner shown', refresh: 'Page refresh', hardrefresh: 'Hard refresh', clearsite: 'Site data cleared', 'goto': 'Opened a page', diag: 'Device check' };
  var DIAG_NAME = { page: 'Page', vp: 'Window', screen: 'Screen', dpr: 'Pixel ratio', lang: 'Language', tz: 'Time zone', online: 'Online', net: 'Network', cores: 'CPU cores', mem: 'Memory (GB)', vis: 'Tab', idle: 'Idle for', ls: 'Saved items', ua: 'Browser', load: 'Open for', battery: 'Battery', caches: 'Saved copies', sw: 'Service workers', store: 'Site storage', pwa: 'Installed app' };
  var cmdShown = {};            // how many rows each list shows (3 to start, 10 more with every press), kept while the list refreshes
  function cmdState(c) {
    var rev = Number(c.revoke_flag) === 1;
    if (c.state === 'done') return '<span class="badge b-good">Done</span> ' + (rev ? n(c.hits) + ' session' + (Number(c.hits) === 1 ? '' : 's') + ' signed out ' + agoS(c.applied_ago) : 'the browser confirmed ' + agoS(c.applied_ago));
    if (c.state === 'delivered') return '<span class="badge b-warn">Delivered</span> waiting for the browser to confirm';
    return '<span class="badge">Waiting</span> ' + (rev ? 'no open session answered yet. It applies when the member next opens the site.' : 'the member\'s browser has not asked yet.');
  }
  function cmdDetail(c) {
    if (c.msg && (c.kind === 'notice' || c.kind === 'banner' || c.kind === 'goto')) return '<br><small class="muted">' + e(c.msg) + '</small>';
    if (c.kind === 'diag' && c.result) {
      return '<br><small class="muted">' + Object.keys(c.result).map(function (k) { return e(DIAG_NAME[k] || k) + ': ' + e(c.result[k]); }).join(' · ') + '</small>';
    }
    return '';
  }
  function cmdTable(cmds, withMember, key) {
    if (!cmds || !cmds.length) return '<div class="empty" style="padding:14px">No admin actions yet.</div>';
    key = key || 'x';
    var show = Math.max(3, cmdShown[key] || 3), rows = cmds.slice(0, show);
    return '<div class="tw"><table class="t"><thead><tr><th>Action</th>' + (withMember ? '<th>Member</th>' : '') + '<th>Status</th><th>Sent</th></tr></thead><tbody>'
      + rows.map(function (c) {
        return '<tr><td>' + e(CMD_NAME[c.kind] || c.kind) + cmdDetail(c) + '</td>'
          + (withMember ? '<td><a href="#users/' + c.user_id + '">' + e(c.username || ('#' + c.user_id)) + '</a></td>' : '')
          + '<td>' + cmdState(c) + '</td><td class="muted">' + agoS(c.created_ago) + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      + (cmds.length > show ? '<div style="padding:10px 14px"><button class="btn sm" data-cmdmore="' + key + '">Load more (' + (cmds.length - show) + ' older)</button></div>' : '');
  }

  /* ---------------------------------------------------------- sections */
  var SECTIONS = [
    ['home', 'Security home', 'M3 11l9-8 9 8M5 10v10h14V10'],
    ['overview', 'Overview', 'M3 12h4l3-8 4 16 3-8h4'],
    ['alerts', 'Alerts', 'M12 3l9 16H3L12 3zM12 10v4M12 17h.01'],
    ['reports', 'Not me reports', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM12 8v5M12 16h.01'],
    ['alts', 'Picture alt texts', 'M4 5h16v14H4zM8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4 17l5-5 4 4 3-3 4 4'],
    ['links', 'Links', 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1'],
    ['emails', 'Emails', 'M3 6h18v12H3zM3 7l9 6 9-6'],
    ['domains', 'Verified domains', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
    ['imps', 'Look-alike names', 'M16 11a4 4 0 1 0-8 0M4 20c0-3 4-5 8-5s8 2 8 5M18 4l3 3'],
    ['recov', 'Recovery requests', 'M5 11V8a7 7 0 0 1 14 0v3M5 11h14v9H5z'],
    ['remote', 'Remote help', 'M4 5h16v11H4zM9 20h6M12 16v4'],
    ['events', 'Sign-in log', 'M4 6h16M4 12h16M4 18h10'],
    ['users', 'Members', 'M16 11a4 4 0 1 0-8 0M4 20c0-3 4-5 8-5s8 2 8 5'],
    ['aimod', 'AI moderation', 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 17v4M17 19h4'],
    ['blocks', 'Blocks', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8'],
    ['access', 'Country and watch lists', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
    ['csp', 'CSP reports', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4'],
    ['audit', 'Admin actions', 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3'],
    ['traffic', 'Site traffic', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
    ['settings', 'Rules', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-1V5h-4v2l-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4-2-1z']
  ];
  function buildNav(unseen) {
    navEl.innerHTML = SECTIONS.map(function (s) {
      var b = (s[0] === 'alerts' && unseen) ? ' <span class="badge b-bad" style="margin-left:auto">' + n(unseen) + '</span>' : '';
      return '<a href="#' + s[0] + '" data-s="' + s[0] + '" class="' + (s[0] === cur ? 'on' : '') + '"><svg viewBox="0 0 24 24"><path d="' + s[2] + '"/></svg><span>' + e(s[1]) + '</span>' + b + '</a>';
    }).join('');
  }

  function overview() {
    var my = ++reqId;
    api('overview', { range: rangeSel.value }).then(function (d) {
      if (my !== reqId) return;
      var k = d.kpi, rate = (k.ok + k.fail) ? Math.round(k.fail / (k.ok + k.fail) * 100) : 0;
      buildNav(k.unseen);
      var h = head('Security overview', 'Sign-ins, attacks and members for the chosen range. Times are server time.');
      if (k.unseen) h += '<div class="banner warn"><b>' + n(k.unseen) + ' new alert' + (k.unseen === 1 ? '' : 's') + '.</b> <a href="#alerts">Open alerts</a></div>';
      h += '<div class="grid g4">' + kpi('Successful sign-ins', k.ok, n(k.new_dev) + ' from a new device', 'good') + kpi('Wrong passwords', k.fail, rate + '% of all sign-in tries', k.fail ? 'warn' : '')
        + kpi('Blocked attempts', k.blocked, n(k.blocks) + ' blocks active now', k.blocked ? 'bad' : '') + kpi('New members', k.signup, n(k.signup_fail) + ' sign-up tries stopped') + '</div>';
      h += '<div class="grid g4">' + kpi('Active now', k.online, (Number(k.away) ? n(k.away) + ' away, ' : '') + n(k.day) + ' in the last 24 hours' + (k.ping_ago !== null && k.ping_ago !== undefined ? ', last ping ' + ago(k.ping_ago) : ', no pings yet')) + kpi('IPs with failures', k.fail_ips, n(k.auto) + ' look automated')
        + kpi('Password resets', k.reset_ok, n(k.reset) + ' started') + kpi('Wrong 2FA codes', k.fa_fail, n(k.turnstile) + ' captcha failures') + '</div>';
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Sign-ins over time</h3><span>' + (d.bucket === 'hour' ? 'per hour' : 'per day') + '</span></div>'
        + lineChart(d.series, ['ok', 'fail', 'blk', 'su'], ['#3ecf8e', '#e9b44c', '#f0616d', '#5aa9ff'], ['Signed in', 'Wrong password', 'Blocked', 'Sign-ups'], d.bucket) + '</div>';
      h += '<div class="grid g2"><div class="card"><div class="card-h"><h3>Failures by hour of day</h3><span>server time</span></div>' + heat(d.hours, 'fail') + '<div style="height:10px"></div>' + heat(d.hours, 'ok') + '</div>'
        + '<div class="card"><div class="card-h"><h3>What happened</h3></div>' + barList(d.reasons, 'reason', 'n', function (r) { return evBadge(r.event) + ' <span class="muted">' + e(r.reason || '') + '</span>'; }) + '</div></div>';
      h += '<div class="grid g2"><div class="card flush"><div class="card-h"><h3>IPs with the most failures</h3></div><div class="tw"><table class="t"><thead><tr><th>IP</th><th>Place</th><th class="r">Tries</th><th class="r">Accounts</th><th></th></tr></thead><tbody>'
        + (d.top_ips.map(function (r) { return '<tr><td class="mono"><a href="#events" data-f="ip=' + e(r.ip) + '">' + e(r.ip) + '</a></td><td>' + where(r) + '</td><td class="r">' + n(r.n) + '</td><td class="r">' + n(r.idents) + '</td><td class="r"><button class="btn sm danger" data-blockip="' + e(r.ip) + '">Block</button></td></tr>'; }).join('') || '<tr><td colspan="5" class="muted">None.</td></tr>')
        + '</tbody></table></div></div>'
        + '<div class="card flush"><div class="card-h"><h3>Most targeted accounts</h3></div><div class="tw"><table class="t"><thead><tr><th>Name</th><th class="r">Tries</th><th class="r">IPs</th><th>Last</th></tr></thead><tbody>'
        + (d.top_targets.map(function (r) { return '<tr><td>' + (r.uid ? '<a href="#users/' + e(r.uid) + '">' + e(r.ident) + '</a>' : '<span class="muted">' + e(r.ident || 'unknown name') + '</span>') + '</td><td class="r">' + n(r.n) + '</td><td class="r">' + n(r.ips) + '</td><td class="muted">' + e(r.last) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">None.</td></tr>')
        + '</tbody></table></div></div></div>';
      h += '<div class="grid g3"><div class="card"><div class="card-h"><h3>Countries</h3><span>failures</span></div>' + barList(d.countries, 'country', 'fail', function (r) { return flag(r.country) + e(r.country) + ' <span class="muted">(' + n(r.ok) + ' ok)</span>'; }) + '</div>'
        + '<div class="card"><div class="card-h"><h3>Devices</h3></div>' + barList(d.devices.map(function (r) { r.t = Number(r.fail) + Number(r.ok); return r; }), 'browser', 't', function (r) { return devLabel(r) + ' <span class="muted">(' + n(r.fail) + ' failed)</span>'; }) + '</div>'
        + '<div class="card"><div class="card-h"><h3>Connections and batteries</h3><span>successful sign-ins</span></div>' + barList(d.networks, 'network', 'n')
        + '<p class="muted" style="margin:12px 0 0;font-size:12.5px">Battery known for ' + n(d.battery.known) + ' of ' + n(d.battery.total) + ' sign-ins' + (d.battery.known ? ', average ' + Math.round(d.battery.avg_level) + '%, ' + n(d.battery.charging) + ' charging' : '') + '. Only Chrome-based browsers share it.</p></div></div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  function alerts() {
    api('alerts').then(function (d) {
      buildNav(d.unseen);
      var h = head('Alerts', 'Attacks the system caught. Each one also went to your web notifications and email.', d.unseen ? '<button class="btn sm" id="seenAll">Mark all as seen</button>' : '');
      if (!d.items.length) h += '<div class="card"><div class="empty">No alerts yet. That is good news.</div></div>';
      d.items.forEach(function (a) {
        h += '<div class="card" style="margin-bottom:12px' + (a.seen === '0' || a.seen === 0 ? ';border-color:var(--bad)' : '') + '"><div class="card-h"><h3>' + e(a.title) + '</h3><span>' + e(a.created_at) + ' (' + ago(a.ago) + ')' + (Number(a.emailed) ? ' - emailed' : '') + '</span></div>'
          + '<pre class="mono" style="white-space:pre-wrap;margin:0 0 10px;color:var(--mu)">' + e(a.body) + '</pre>'
          + (Number(a.seen) ? '<span class="badge">Seen</span>' : '<button class="btn sm" data-seen="' + a.id + '">Mark as seen</button>') + '</div>';
      });
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  /* sign-in log */
  var logF = { event: '', q: '', ip: '', country: '', auto: '', uid: '', device: '', page: 1 };
  function logQuery(extra) { var p = { range: rangeSel.value }; Object.keys(logF).forEach(function (k) { if (logF[k] !== '' && logF[k] != null) p[k] = logF[k]; }); if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; }); return p; }
  var WHY = { new_device: 'Device never seen on this account', device_not_exact: 'Familiar device, not the same one', new_country: 'First sign-in from this country', impossible_travel: 'Different country within 3 hours', odd_hour: 'An hour this member never signs in', automated_browser: 'Automated browser', many_names_from_ip: 'Many account names tried from this IP', many_wrong_passwords: 'Many wrong passwords in the last hour' };
  function riskOf(r) { var x = {}; try { x = JSON.parse(r.extra || '{}') || {}; } catch (z) {} return x; }
  function riskBadge(r) {
    var x = riskOf(r); if (x.risk == null) return '';
    var t = Number(x.risk) >= 60 ? 'bad' : Number(x.risk) >= 30 ? 'warn' : 'good';
    return ' <span class="badge b-' + t + '" title="' + e((x.why || []).map(function (w) { return WHY[w] || w; }).join('; ')) + '">Risk ' + e(x.risk) + '</span>';
  }
  function eventRow(r) {
    var det = '<dl class="kvs" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px 18px;margin:0">'
      + [['Time', r.created_at], ['Screen', r.screen], ['Language', r.lang], ['Timezone', r.tz], ['Device time', r.local_time], ['Connection', r.network],
        ['Battery', r.battery != null ? r.battery + '%' + (r.charging === '1' || r.charging === 1 ? ' (charging)' : r.charging === '0' || r.charging === 0 ? ' (not charging)' : '') : ''],
        ['Risk score', riskOf(r).risk != null ? riskOf(r).risk + ' out of 100' : ''], ['Risk because', (riskOf(r).why || []).map(function (w) { return WHY[w] || w; }).join('; ')], ['Came from', r.referrer], ['Method', r.method], ['Reason', r.reason], ['Known device', Number(r.trusted) ? 'Yes' : 'No'], ['Looks automated', Number(r.automated) ? 'Yes' : 'No'], ['Network', r.net], ['Device id', r.dev_hash ? r.dev_hash.slice(0, 12) : '']]
        .filter(function (x) { return x[1] !== '' && x[1] != null; }).map(function (x) { return '<div><dt class="muted" style="font-size:12px">' + e(x[0]) + '</dt><dd style="margin:0">' + e(x[1]) + '</dd></div>'; }).join('')
      + '</dl><p class="mono muted" style="margin:10px 0 0;word-break:break-all">' + e(r.ua) + '</p>'
      + '<div class="btnrow" style="margin-top:10px">' + (r.ip ? '<button class="btn sm" data-f="ip=' + e(r.ip) + '">All from this IP</button><button class="btn sm danger" data-blockip="' + e(r.ip) + '">Block IP</button>' : '')
      + (r.dev_hash ? '<button class="btn sm" data-f="device=' + e(r.dev_hash) + '">All from this device</button><button class="btn sm danger" data-blockdev="' + e(r.dev_hash) + '">Block device</button>' : '')
      + (r.user_id ? '<a class="btn sm" href="#users/' + e(r.user_id) + '">Open member</a>' : '') + '</div>';
    return '<tr class="evr" style="cursor:pointer"><td class="muted" style="white-space:nowrap">' + e(r.created_at) + '<br><small>' + ago(r.ago) + '</small></td><td>' + evBadge(r.event) + (Number(r.automated) ? ' <span class="badge b-warn">bot?</span>' : '') + riskBadge(r) + '</td>'
      + '<td>' + (r.user_id ? '<a href="#users/' + e(r.user_id) + '">' + e(r.ident || 'member') + '</a>' : '<span class="muted">' + e(r.ident || '-') + '</span>') + '</td>'
      + '<td class="mono">' + e(r.ip) + '<br><small class="muted" style="font-family:inherit">' + where(r) + '</small></td><td>' + devLabel(r) + '<br><small class="muted">' + e(r.screen || '') + '</small></td>'
      + '<td class="muted">' + e(r.reason || r.method || '') + (Number(r.trusted) ? '<br><small>known device</small>' : '') + '</td></tr>'
      + '<tr hidden class="evd"><td colspan="6" style="background:var(--card2)">' + det + '</td></tr>';
  }
  function events() {
    var my = ++reqId;
    var qs = logQuery({ page: logF.page });
    api('events', qs).then(function (d) {
      if (my !== reqId) return;
      var csv = CFG.api + '?' + new URLSearchParams(Object.assign({ a: 'export' }, logQuery())).toString();
      var pages = Math.max(1, Math.ceil(d.total / d.per));
      var h = head('Sign-in log', n(d.total) + ' records. Click a row for every device detail we captured.', '<a class="btn sm" href="' + e(csv) + '">Export CSV</a>');
      h += '<div class="fbar"><select id="fEvent"><option value="">All events</option><option value="fail">All failures</option><option value="ok">All successes</option><option value="blocked">Blocked or denied</option><option value="signup">Sign-ups</option><option value="reset">Password resets</option>'
        + Object.keys(EVT).map(function (k) { return '<option value="' + k + '">' + e(EVT[k][0]) + '</option>'; }).join('') + '</select>'
        + '<input id="fQ" class="grow" type="search" placeholder="Search name, IP, city, browser, reason" value="' + e(logF.q) + '">'
        + '<input id="fCountry" type="text" maxlength="2" placeholder="Country" style="width:90px" value="' + e(logF.country) + '">'
        + '<label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="fAuto"' + (logF.auto === '1' ? ' checked' : '') + '> Looks automated</label>'
        + '<button class="btn sm pri" id="fGo">Filter</button><button class="btn sm" id="fClear">Clear</button></div>';
      if (logF.ip || logF.uid || logF.device) h += '<div class="chips" style="margin-bottom:10px">' + (logF.ip ? '<span class="chip ac">IP ' + e(logF.ip) + '</span>' : '') + (logF.uid ? '<span class="chip ac">Member ' + e(logF.uid) + '</span>' : '') + (logF.device ? '<span class="chip ac">Device ' + e(logF.device.slice(0, 10)) + '</span>' : '') + '</div>';
      h += '<div class="card flush"><div class="tw"><table class="t"><thead><tr><th>Time</th><th>Event</th><th>Name</th><th>IP and place</th><th>Device</th><th>Details</th></tr></thead><tbody>'
        + (d.rows.map(eventRow).join('') || '<tr><td colspan="6" class="empty">No records match.</td></tr>') + '</tbody></table></div></div>';
      h += '<div class="pager"><button class="btn sm" id="pPrev"' + (d.page <= 1 ? ' disabled' : '') + '>Previous</button><span class="muted">Page ' + d.page + ' of ' + pages + '</span><button class="btn sm" id="pNext"' + (d.page >= pages ? ' disabled' : '') + '>Next</button></div>';
      view.innerHTML = h;
      document.getElementById('fEvent').value = logF.event;
    }).catch(function (x) { fail(x.message); });
  }

  /* members */
  function scoreBadge(v) { if (v == null) return '<span class="muted">-</span>'; v = Number(v); return '<span class="badge b-' + (v >= 70 ? 'good' : v >= 40 ? 'warn' : 'bad') + '">' + v + '</span>'; }
  var usrF = { q: '', sort: 'active', page: 1 };
  function users() {
    var my = ++reqId;
    api('users', usrF).then(function (d) {
      if (my !== reqId) return;
      var pages = Math.max(1, Math.ceil(d.total / d.per));
      var h = head('Members', n(d.total) + ' accounts. Open one for devices, sessions, attackers and full history.');
      h += '<div class="fbar"><input id="uQ" class="grow" type="search" placeholder="Search username, name, email, id or last IP" value="' + e(usrF.q) + '"><select id="uSort"><option value="active">Last active</option><option value="new">Newest</option><option value="fails">Most failures (24 h)</option><option value="name">Username</option><option value="score">Weakest security score</option></select><button class="btn sm pri" id="uGo">Search</button></div>';
      h += '<div class="card flush"><div class="tw"><table class="t"><thead><tr><th>Member</th><th>Status</th><th>Last active</th><th>Last IP</th><th class="r">Failed (24 h)</th><th class="r">Sign-ins (30 d)</th><th class="r">Devices</th><th class="r">Score</th></tr></thead><tbody>'
        + (d.rows.map(function (r) {
          return '<tr data-uid="' + r.id + '"><td><a href="#users/' + r.id + '"><b>' + e(r.username) + '</b></a><br><small class="muted">' + e(r.full_name) + ' - ' + e(r.email) + '</small></td>'
            + '<td><span class="pr-st">' + statusBadge(r.status) + '</span>' + (r.account_status && r.account_status !== 'active' ? ' <span class="badge b-bad">' + e(r.account_status) + '</span>' : '') + (r.role && r.role !== 'user' && r.role !== 'member' ? ' <span class="badge b-ac">' + e(r.role) + '</span>' : '') + (Number(r.two_factor_enabled) ? ' <span class="badge b-info">2FA</span>' : '') + '</td>'
            + '<td class="muted pr-ls" data-orig="' + e(r.last_active ? ago(r.ago) + '<br><small>' + e(r.last_active) + '</small>' : 'Never') + '">' + (r.last_ping && r.status !== 'offline' ? 'Ping ' + agoS(r.ping_ago) + '<br><small>' + e(r.ping_page || '') + '</small>' : (r.last_active ? ago(r.ago) + '<br><small>' + e(r.last_active) + '</small>' : 'Never')) + '</td><td class="mono">' + e(r.last_login_ip || '-') + '</td>'
            + '<td class="r">' + (Number(r.fails) ? '<span style="color:var(--warn)">' + n(r.fails) + '</span>' : '0') + '</td><td class="r">' + n(r.ok30) + '</td><td class="r">' + n(r.devices) + '</td><td class="r">' + scoreBadge(r.score) + '</td></tr>';
        }).join('') || '<tr><td colspan="8" class="empty">No members found.</td></tr>') + '</tbody></table></div></div>';
      h += '<div class="pager"><button class="btn sm" id="upPrev"' + (d.page <= 1 ? ' disabled' : '') + '>Previous</button><span class="muted">Page ' + d.page + ' of ' + pages + '</span><button class="btn sm" id="upNext"' + (d.page >= pages ? ' disabled' : '') + '>Next</button></div>';
      view.innerHTML = h;
      document.getElementById('uSort').value = usrF.sort;
    }).catch(function (x) { fail(x.message); });
  }

  function userDetail(id) {
    var my = ++reqId;
    api('user', { id: id }).then(function (d) {
      if (my !== reqId) return;
      var u = d.user; liveUser = u;
      var h = '<p><a href="#users">&larr; All members</a></p>' + head('@' + u.username, u.full_name + ' - ' + u.email,
        '<div class="btnrow"><button class="btn sm" data-signout="' + u.id + '">Sign out everywhere</button>'
        + (d.blocked.length ? d.blocked.map(function (b) { return '<button class="btn sm pri" data-unblock="' + b.id + '">Unblock sign-in</button>'; }).join('') : '<button class="btn sm danger" data-blockacct="' + e(u.username) + '">Block sign-in</button>')
        + '<a class="btn sm" href="#events" data-f="uid=' + u.id + '">Full log</a></div>');
      if (d.blocked.length) h += '<div class="banner warn"><b>Sign-in to this account is blocked.</b> ' + e(d.blocked[0].reason) + (d.blocked[0].until ? ' Until ' + e(d.blocked[0].until) + '.' : ' Until you lift it.') + '</div>';
      h += '<div class="grid g4">' + statCard(u)
        + '<div class="card kpi"><div class="k-l">Account</div><div class="k-v" style="font-size:20px">' + e(u.account_status) + '</div><div class="k-s">Joined ' + e(u.created_at) + (Number(u.two_factor_enabled) ? ' - 2FA on' : ' - 2FA off') + '</div></div>'
        + '<div class="card kpi"><div class="k-l">Last sign-in</div><div class="k-v mono" style="font-size:18px">' + e(u.last_login_ip || '-') + '</div><div class="k-s">' + e((u.last_login_user_agent || '').slice(0, 70)) + '</div></div>'
        + '<div class="card kpi"><div class="k-l">Signup place</div><div class="k-v" style="font-size:20px">' + e(u.city || '-') + ' ' + e(u.country || '') + '</div><div class="k-s">Signup IP ' + e(u.registration_ip || '-') + '</div></div></div>';
      var dBtn = function (k, t, tip) { return '<button class="btn sm" data-lcmd="' + k + '" data-uid="' + u.id + '" title="' + e(tip) + '">' + t + '</button>'; };
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>On their device</h3><span>reaches any page the member has open, within seconds</span></div><div class="btnrow">'
        + dBtn('notice', 'Send a notice', 'A window the member has to close') + dBtn('banner', 'Show a banner', 'A small bar at the bottom of the page that goes away by itself')
        + dBtn('refresh', 'Refresh the page', 'Reloads the open page') + dBtn('hardrefresh', 'Hard refresh', 'Clears the browser\'s saved copies of the site, then reloads')
        + dBtn('clearsite', 'Clear site data', 'Clears saved copies, local and session storage and local databases, then reloads. Cookies and the sign-in stay')
        + dBtn('goto', 'Open a page', 'Sends the open tab to a page of this site') + dBtn('diag', 'Check device', 'The browser reports its window size, network, battery, memory and saved data')
        + '</div></div>'
        + '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Remote help</h3><span>the member sees a window and decides; 15 minutes, only this tab, main site only</span></div><div class="btnrow">'
        + '<button class="btn sm pri" data-rcstart="view|' + u.id + '|' + e(u.username) + '">Ask to look at their tab</button>'
        + '<button class="btn sm" data-rcstart="control|' + u.id + '|' + e(u.username) + '">Ask to look and control</button>'
        + '<a class="btn sm" href="#remote">Past sessions</a></div></div>';
      h += amMemberCard(u.id);
      h += '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>Live actions</h3><span>updates live. Done means the member\'s browser carried it out</span></div><div id="uCmds">' + cmdTable(u.cmds, false, 'uCmds') + '</div></div>';
      h += '<div class="grid g2"><div class="card"><div class="card-h"><h3>Counts</h3></div>' + (d.counts.map(function (c) { return '<div class="hc" style="display:flex;gap:10px;justify-content:space-between;padding:4px 0">' + evBadge(c.event) + '<span class="muted">' + n(c.n) + ' - last ' + e(c.last) + '</span></div>'; }).join('') || '<div class="empty">No records.</div>')
        + '<div class="card-h" style="margin-top:14px"><h3>Countries</h3></div><div class="chips">' + (d.countries.map(function (c) { return '<span class="chip">' + flag(c.country) + e(c.country) + ' ' + n(c.n) + '</span>'; }).join('') || '<span class="muted">None</span>') + '</div></div>'
        + '<div class="card flush"><div class="card-h"><h3>Who tried to get in (7 days)</h3></div><div class="tw"><table class="t"><thead><tr><th>IP</th><th>Place</th><th>Device</th><th class="r">Tries</th><th></th></tr></thead><tbody>'
        + (d.attackers.map(function (a) { return '<tr><td class="mono">' + e(a.ip) + '</td><td>' + where(a) + '</td><td>' + e(a.browser + ' / ' + a.os) + '</td><td class="r">' + n(a.n) + '</td><td class="r"><button class="btn sm danger" data-blockip="' + e(a.ip) + '">Block</button></td></tr>'; }).join('') || '<tr><td colspan="5" class="muted">No failed tries.</td></tr>') + '</tbody></table></div></div></div>';
      h += '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>Known devices</h3><span>a device is added after a successful sign-in</span></div><div class="tw"><table class="t"><thead><tr><th>Device</th><th>IP and place</th><th>First seen</th><th>Last seen</th><th class="r">Sign-ins</th><th></th></tr></thead><tbody>'
        + (d.devices.map(function (x) { return '<tr><td>' + devLabel(x) + '<br><small class="muted mono">' + e(x.dev_hash.slice(0, 12)) + '</small></td><td class="mono">' + e(x.ip) + '<br><small class="muted" style="font-family:inherit">' + where(x) + '</small></td><td class="muted">' + e(x.first_seen) + '</td><td class="muted">' + e(x.last_seen) + '</td><td class="r">' + n(x.success_count) + '</td><td class="r"><button class="btn sm" data-rmdev="' + x.id + '">Forget</button></td></tr>'; }).join('') || '<tr><td colspan="6" class="muted">None yet.</td></tr>') + '</tbody></table></div></div>';
      h += '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>Signed-in sessions</h3><span>' + n(d.sessions.length) + ' devices stay signed in</span></div><div class="tw"><table class="t"><thead><tr><th>Device</th><th>IP</th><th>Last used</th><th>Expires</th></tr></thead><tbody>'
        + (d.sessions.map(function (s) { return '<tr><td class="muted" style="max-width:380px;overflow:hidden;text-overflow:ellipsis">' + e(s.user_agent) + '</td><td class="mono">' + e(s.ip_address) + '</td><td class="muted">' + e(s.last_used_at) + '</td><td class="muted">' + e(s.expires_at) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">No saved sessions.</td></tr>') + '</tbody></table></div></div>';
      h += '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>Recent activity</h3><span>last 100 records. Click a row for details</span></div><div class="tw"><table class="t"><thead><tr><th>Time</th><th>Event</th><th>Name</th><th>IP and place</th><th>Device</th><th>Details</th></tr></thead><tbody>'
        + (d.events.map(eventRow).join('') || '<tr><td colspan="6" class="muted">No records.</td></tr>') + '</tbody></table></div></div>';
      if (d.history.length) {
        var cols = Object.keys(d.history[0]).filter(function (c) { return c !== 'id' && c !== 'user_id' && c !== 'user_agent'; });
        h += '<div class="card flush"><div class="card-h"><h3>Older sign-in history</h3></div><div class="tw"><table class="t"><thead><tr>' + cols.map(function (c) { return '<th>' + e(c.replace(/_/g, ' ')) + '</th>'; }).join('') + '</tr></thead><tbody>'
          + d.history.map(function (r) { return '<tr>' + cols.map(function (c) { return '<td class="muted">' + e(r[c]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
      }
      h += userMore(d);
      view.innerHTML = h;
      amMemberFill(u.id, u.username);
    }).catch(function (x) { fail(x.message); });
  }

  /* One compact table card. rows = array of arrays of ready HTML cells. */
  function tcard(title, sub, cols, rows, empty) {
    return '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>' + e(title) + '</h3><span>' + e(sub || '') + '</span></div><div class="tw"><table class="t"><thead><tr>'
      + cols.map(function (c) { return '<th>' + e(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + (rows.length ? rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + cols.length + '" class="muted">' + e(empty || 'Nothing recorded.') + '</td></tr>')
      + '</tbody></table></div></div>';
  }
  function bytesF(v) { v = Number(v || 0); if (v >= 1073741824) return (v / 1073741824).toFixed(2) + ' GB'; if (v >= 1048576) return (v / 1048576).toFixed(1) + ' MB'; if (v >= 1024) return Math.round(v / 1024) + ' KB'; return v + ' B'; }
  function mono(v) { return '<span class="mono">' + e(v) + '</span>'; }
  function muted(v) { return '<span class="muted">' + e(v) + '</span>'; }
  function exDetail(x) { try { var j = JSON.parse(x || '{}'); return j.detail || ''; } catch (z) { return ''; } }

  function userMore(d) {
    var h = '', v = d.vstats || {}, sc = d.score || {}, uid = d.user.id;
    h += '<h2 style="margin:22px 0 10px;font-size:16px">Security</h2>';
    h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Account security score: ' + scoreBadge(sc.score) + ' out of 100</h3><span>the member sees only the number and tips</span></div>'
      + '<div class="btnrow" style="margin-bottom:10px"><a class="btn sm" href="' + e(CFG.api) + '?a=export_user&id=' + e(uid) + '">Export this member (CSV)</a>'
      + (d.watched ? '<span class="badge b-warn">On the watch list</span>' : '<button class="btn sm" data-watchadd="' + e(d.user.username) + '">Watch this member</button>')
      + (d.forced ? ' <span class="badge b-bad">New password needed at next sign-in</span>' : '') + '</div>'
      + '<div class="tw"><table class="t"><thead><tr><th>Factor</th><th class="r">Points</th><th>State</th></tr></thead><tbody>'
      + ((sc.items || []).map(function (i) { return '<tr><td>' + e(i[0]) + '</td><td class="r">' + e(i[1]) + ' / ' + e(i[2]) + '</td><td class="muted">' + e(i[3]) + '</td></tr>'; }).join('')) + '</tbody></table></div>'
      + ((sc.tips || []).length ? '<p class="muted" style="margin:10px 0 0">Tips the member sees: ' + (sc.tips || []).map(e).join(' ') + '</p>' : '') + '</div>';
    if ((d.reports || []).length) h += tcard('"This wasn\'t me" reports', '', ['When', 'From', 'Status', 'Note'], d.reports.map(function (r) { return [muted(r.created_at), where(r) + ' ' + mono(r.ip), e(r.status), e(r.note || r.admin_note || '')]; }));
    h += '<h2 style="margin:22px 0 10px;font-size:16px">Page record</h2>';
    h += '<div class="grid g4" style="margin-bottom:14px">' + kpi('Page views', v.views || 0, 'all time, bots left out') + kpi('Days active', v.days || 0, 'first ' + (v.first || '-'))
      + kpi('Average time on a page', v.avg_s || 0, 'seconds. Last seen ' + (v.last || '-')) + kpi('Clicks', v.clicks || 0, 'recorded on pages') + '</div>';
    h += '<div class="grid g2" style="margin-bottom:14px"><div class="card"><div class="card-h"><h3>Page views, last 30 days</h3></div>'
      + lineChart((d.vdays || []).map(function (r) { return { b: r.d, views: r.views }; }), ['views'], ['#5aa9ff'], ['Page views'], 'day') + '</div>'
      + '<div class="card flush"><div class="card-h"><h3>Most visited pages</h3></div><div class="tw"><table class="t"><thead><tr><th>Page</th><th class="r">Views</th><th class="r">Avg sec</th></tr></thead><tbody>'
      + ((d.vpages || []).map(function (r) { return '<tr><td class="mono">' + e(r.k) + '</td><td class="r">' + n(r.c) + '</td><td class="r">' + n(r.avg_s) + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="muted">No page views matched to this member.</td></tr>') + '</tbody></table></div></div></div>';
    h += tcard('Recent page visits', 'last 150', ['Time (BD)', 'Page', 'IP', 'Place', 'Device', 'From', 'Sec', 'Scroll', 'Clicks'],
      (d.visits || []).map(function (r) { return [muted(r.t), mono(r.page_path), mono(r.ip), where(r), devLabel(r), e(r.channel || r.referrer_host || ''), n(r.duration_s), e(r.max_scroll || 0) + '%', n(r.click_count)]; }));
    h += tcard('Devices seen by analytics', 'one row per browser on this account', ['Device', 'Browser', 'Last IP', 'Last seen', 'Page views'],
      (d.adev || []).map(function (r) { return [e(((r.device_brand || '') + ' ' + (r.device_model || '')).trim() || 'Unknown'), e((r.browser || '?') + ' / ' + (r.os || '?')), mono(r.last_ip), muted(r.last_seen), n(r.page_views)]; }));

    h += '<h2 style="margin:22px 0 10px;font-size:16px">Account history</h2>';
    var p0 = (d.pwd || [])[0], uu = d.user || {};
    h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Password</h3><span>last change, and from where</span></div><div style="padding:4px 2px">'
      + '<div>Last changed: <b>' + e(uu.last_password_change || 'never recorded') + '</b></div>'
      + (p0 ? '<div class="muted" style="margin-top:4px">From ' + mono(p0.ip) + ' - ' + where(p0) + ' - ' + devLabel(p0) + ' - by ' + e(p0.reason === 'reset' ? 'forgot-password reset' : 'settings page') + '</div>'
        : '<div class="muted" style="margin-top:4px">Changes made before this record started have no device details.</div>') + '</div></div>';
    h += tcard('Password changes', 'kept for two years', ['When', 'IP', 'Place', 'Device', 'How'],
      (d.pwd || []).map(function (r) { return [muted(r.created_at), mono(r.ip), where(r), devLabel(r), e(r.reason === 'reset' ? 'Reset by email' : 'Settings page')]; }), 'No password change recorded yet.');
    h += tcard('Sign-ins, sign-outs and account changes', 'kept for two years. Failed tries are cleared after 90 days', ['When', 'What', 'IP', 'Place', 'Device', 'How'],
      (d.account || []).map(function (r) { return [muted(r.created_at), evBadge(r.event), mono(r.ip), where(r), devLabel(r), e((r.method || '') + (r.reason ? ' ' + r.reason : ''))]; }), 'Nothing recorded.');

    h += '<h2 style="margin:22px 0 10px;font-size:16px">Cloud and Transfer</h2>';
    h += tcard('Devices that used Cloud or Transfer', 'sync id is the id the app sends with every change', ['Area', 'Device', 'IP', 'Place', 'Sync ids', 'Calls', 'First', 'Last'],
      (d.areadev || []).map(function (r) { return [e(r.area), devLabel(r) + '<br><small class="muted mono">' + e(String(r.dev_hash || '').slice(0, 12)) + '</small>', mono(r.ip), where(r), mono(r.sync || '-'), n(r.n), muted(r.first), muted(r.last)]; }));
    h += tcard('Cloud use, last 30 days', 'per day', ['Day', 'Uploads', 'Uploaded', 'Downloads', 'Downloaded', 'Deletes', 'Class A', 'Class B'],
      (d.cusage || []).map(function (r) { return [muted(r.day), n(r.uploads), bytesF(r.upload_bytes), n(r.downloads), bytesF(r.download_bytes), n(r.deletes), n(r.class_a), n(r.class_b)]; }));
    h += tcard('Sync revisions per device', 'how many synced changes each device made', ['Sync id', 'Changes'], (d.csync || []).map(function (r) { return [mono(r.device || '(browser)'), n(r.rev)]; }));
    h += tcard('Cloud and Transfer actions', 'last 150', ['When', 'What', 'Detail', 'IP', 'Device', 'Sync id'],
      (d.areaact || []).map(function (r) { return [muted(r.created_at), evBadge(r.event), e(r.detail || ''), mono(r.ip), devLabel(r), mono(r.sync || '')]; }));
    h += tcard('Cloud activity feed', 'what the member sees in Cloud (cleared after 90 days there)', ['When', 'Type', 'Text'], (d.cfeed || []).map(function (r) { return [muted(r.created_at), e(r.type), e(r.text)]; }));
    h += tcard('Transfers', 'last 30', ['Created', 'Title', 'Type', 'Status', 'Files', 'Size', 'Views', 'Downloads', 'Expires'],
      (d.xfers || []).map(function (r) { return [muted(r.created_at), e(r.title || '(no title)'), e(r.kind), e(r.deleted_at ? 'deleted' : r.status), n(r.file_count), bytesF(r.total_bytes), n(r.view_count), n(r.download_count), muted(r.expires_at || '')]; }));
    return h;
  }

  var showAllBlocks = false;
  function blocks() {
    var my = ++reqId;
    api('blocks', { all: showAllBlocks ? '1' : '' }).then(function (d) {
      if (my !== reqId) return;
      var KIND = { acct: 'Account', ip: 'IP', device: 'Device', net: 'Network', fp: 'Device profile' };
      var h = head('Blocks', 'Blocked accounts, IPs, devices and networks. Automatic blocks end by themselves, admin blocks stay until you lift them.',
        '<label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="allBlocks"' + (showAllBlocks ? ' checked' : '') + '> Show ended blocks</label>');
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Block something</h3></div><div class="fbar" style="margin:0"><select id="bKind"><option value="ip">IP address</option><option value="acct">Account (username or email)</option><option value="net">Network (203.0.113)</option><option value="device">Device id</option></select>'
        + '<input id="bVal" class="grow" type="text" placeholder="Value"><input id="bHours" type="number" min="0" max="8760" placeholder="Hours (0 = until lifted)" style="width:200px"><input id="bNote" type="text" maxlength="100" placeholder="Note (optional)" style="width:200px"><button class="btn sm danger" id="bGo">Block</button></div></div>';
      h += '<div class="card flush"><div class="tw"><table class="t"><thead><tr><th>What</th><th>Why</th><th>Started</th><th>Ends</th><th class="r">Hits</th><th class="r">Times</th><th></th></tr></thead><tbody>'
        + (d.rows.map(function (r) {
          var on = Number(r.active) && (!r.until || new Date(r.until.replace(' ', 'T')) > new Date(0));
          var snap = ''; try { var s = r.snapshot ? JSON.parse(r.snapshot) : null; if (s && s.country) snap = ' ' + flag(s.country) + e(s.city || ''); } catch (x) {}
          return '<tr><td><span class="badge' + (Number(r.manual) ? ' b-ac' : '') + '">' + e(KIND[r.kind] || r.kind) + '</span> ' + e(r.label) + snap + '</td><td class="muted">' + e(r.reason) + (Number(r.manual) ? ' (admin)' : '') + '</td><td class="muted">' + e(r.created_at) + '</td><td class="muted">' + (r.until ? e(r.until) : 'Until lifted') + '</td><td class="r">' + n(r.hits) + '</td><td class="r">' + n(r.times) + '</td><td class="r">' + (Number(r.active) ? '<button class="btn sm pri" data-unblock="' + r.id + '">Unblock</button>' : '<span class="muted">Ended</span>') + '</td></tr>';
        }).join('') || '<tr><td colspan="7" class="empty">Nothing is blocked.</td></tr>') + '</tbody></table></div></div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  function traffic() {
    var my = ++reqId;
    api('traffic', { range: rangeSel.value }).then(function (d) {
      if (my !== reqId) return;
      var k = d.kpi || {};
      var h = head('Site traffic', 'People only (bots and your team are left out). The full report is on the analytics page.', '<a class="btn sm" href="/admin/admin_analytics">Open analytics</a>');
      h += '<div class="grid g4">' + kpi('Page views', k.views) + kpi('Visitors', k.visitors) + kpi('Signed-in members seen', k.members) + kpi('Active in the last 5 minutes', k.active) + '</div>';
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Views and visitors</h3></div>' + lineChart(d.series, ['views', 'visitors'], ['#5aa9ff', '#3ecf8e'], ['Page views', 'Visitors'], d.bucket) + '</div>';
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>New members per day</h3></div>' + lineChart(d.signups, ['n'], ['#f6821f'], ['New members'], 'day') + '</div>';
      h += '<div class="grid g3"><div class="card"><div class="card-h"><h3>Top pages</h3></div>' + barList(d.pages, 'k', 'c') + '</div><div class="card"><div class="card-h"><h3>Countries</h3></div>' + barList(d.countries, 'k', 'c', function (r) { return flag(r.k) + e(r.name || r.k); }) + '</div><div class="card"><div class="card-h"><h3>Where they came from</h3></div>' + barList(d.channels, 'k', 'c') + '</div></div>';
      h += '<div class="grid g2"><div class="card"><div class="card-h"><h3>Devices</h3></div>' + barList(d.devices, 'k', 'c') + '</div><div class="card"><div class="card-h"><h3>Browsers</h3></div>' + barList(d.browsers, 'k', 'c') + '</div></div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  function settings() {
    api('settings').then(function (d) {
      var h = head('Rules', 'The limits the system uses today. They live at the top of auth/auth_guard.php.');
      h += '<div class="card flush" style="margin-bottom:14px"><div class="tw"><table class="t"><tbody>' + d.limits.map(function (r) { return '<tr><td>' + e(r[0]) + '</td><td class="r"><b>' + n(r[1]) + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>';
      h += '<div class="card"><div class="card-h"><h3>How it works</h3></div><div class="muted" style="line-height:1.7">'
        + '<p style="margin:0 0 8px">Nobody sees how many tries they have left. Wrong passwords always say the same thing. When a limit is reached, that account, IP, device or network is blocked quietly.</p>'
        + '<p style="margin:0 0 8px">If an account is blocked, a device that has signed in to it before (same device cookie, same fingerprint on the same network, or same IP with the same browser and system) gets ' + n(d.limits[1][1]) + ' more tries. An attacker has none of that history.</p>'
        + '<p style="margin:0 0 8px">Every sign-in and sign-up stores the device, network, battery, time and place details. Records older than ' + n(d.limits[9][1]) + ' days are deleted automatically.</p>'
        + '<p style="margin:0">Alert emails go to: <b>' + d.recipients.map(e).join(', ') + '</b>. They come from mail@admin.photozonegraphy.com. To add moderators later, add their role to pzg_staff_recipients() in includes/pzg_mail.php.</p></div></div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  /* ---------------------------------------------------------- home, reports, access, audit */
  function home() {
    var my = ++reqId;
    api('home').then(function (d) {
      if (my !== reqId) return;
      var k = d.kpi;
      var h = head('Security home', 'What needs you today. Updates live.', '');
      h += '<div class="card flush" style="margin-bottom:14px"><div class="card-h"><h3>Live actions</h3><span>sign-outs, blocks, notices and refreshes, and whether they arrived</span></div><div id="liveCmds"><div class="empty" style="padding:14px">Loading...</div></div></div>';
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Online now</h3><span id="liveCount"></span></div><div id="liveWho" class="chips" style="padding:4px 14px 12px"><span class="muted">Loading...</span></div></div>';
      h += '<div class="grid g4" style="margin-bottom:14px">'
        + kpi('Open "not me" reports', k.reports, 'members who pressed the button', k.reports ? 'bad' : '') + kpi('Risky sign-ins (24 h)', k.risky, 'risk ' + 60 + ' or more', k.risky ? 'warn' : '')
        + kpi('Accounts under attack (24 h)', k.attacked, '3 or more wrong passwords', k.attacked ? 'warn' : '') + kpi('Impossible travel (24 h)', k.travel, 'different country within 3 hours', k.travel ? 'warn' : '') + '</div>';
      h += '<div class="grid g4" style="margin-bottom:14px">'
        + kpi('Active blocks', k.blocks, 'right now') + kpi('Weak accounts', k.weak, 'score under 40') + kpi('Average account score', k.avg, 'out of 100') + kpi('Members scored', k.scored, 'of ' + n(k.members) + ' members. The rest are scored when somebody opens them') + '</div>';
      h += tcard('Not me reports waiting', 'newest first', ['Member', 'When', 'From', ''], (d.reports || []).map(function (r) { return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username || r.user_id) + '</b></a>', muted(r.created_at), where(r) + ' ' + mono(r.ip), '<a class="btn sm" href="#reports">Open</a>']; }), 'None. Nobody has pressed "This wasn\'t me".');
      h += tcard('Risky sign-ins (24 h)', 'the sign-in worked, the system did not like it', ['Member', 'When', 'From', 'Risk', 'Because'], (d.risky || []).map(function (r) {
        var w = []; try { w = JSON.parse(r.why || '[]') || []; } catch (z) {}
        return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username || r.user_id) + '</b></a>', muted(r.created_at), where(r) + ' ' + mono(r.ip), '<span class="badge b-bad">' + e(r.risk) + '</span>', e(w.map(function (x) { return WHY[x] || x; }).join('; '))]; }), 'None.');
      h += tcard('Accounts under attack (24 h)', 'wrong passwords on a real account', ['Member', 'Wrong passwords', 'Different IPs', 'Last'], (d.attacked || []).map(function (r) { return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username) + '</b></a>', n(r.fails), n(r.ips), muted(r.last)]; }), 'None.');
      h += '<div class="grid g2" style="margin-bottom:14px">'
        + '<div class="card flush"><div class="card-h"><h3>Top attacking countries (7 days)</h3></div><div class="tw"><table class="t"><thead><tr><th>Country</th><th class="r">Tries</th><th class="r">IPs</th></tr></thead><tbody>'
        + ((d.countries || []).map(function (r) { return '<tr><td>' + flag(r.country) + e(r.country) + '</td><td class="r">' + n(r.n) + '</td><td class="r">' + n(r.ips) + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="muted">None.</td></tr>') + '</tbody></table></div></div>'
        + '<div class="card flush"><div class="card-h"><h3>Top attacking networks (7 days)</h3></div><div class="tw"><table class="t"><thead><tr><th>Network</th><th class="r">Tries</th><th class="r">IPs</th><th class="r">Names</th></tr></thead><tbody>'
        + ((d.nets || []).map(function (r) { return '<tr><td class="mono">' + e(r.net) + ' ' + flag(r.country) + '</td><td class="r">' + n(r.n) + '</td><td class="r">' + n(r.ips) + '</td><td class="r">' + n(r.names) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">None.</td></tr>') + '</tbody></table></div></div></div>';
      var labels = ['0-19', '20-39', '40-59', '60-79', '80-100'], dist = [0, 0, 0, 0, 0];
      (d.dist || []).forEach(function (r) { dist[Math.min(4, Number(r.b))] = Number(r.n); });
      h += '<div class="grid g2" style="margin-bottom:14px"><div class="card"><div class="card-h"><h3>Account score spread</h3><span>scored members</span></div>'
        + barList(labels.map(function (l, i) { return { k: l, c: dist[i] }; }), 'k', 'c') + '</div>'
        + '<div class="card"><div class="card-h"><h3>Sign-ins and risky sign-ins, 14 days</h3></div>'
        + lineChart((d.rdays || []).map(function (r) { return { b: r.b, logins: Number(r.logins), risky: Number(r.risky) }; }), ['logins', 'risky'], ['#5aa9ff', '#f0616d'], ['Sign-ins', 'Risky'], 'day') + '</div></div>';
      h += tcard('Weakest accounts', 'score under 40', ['Member', 'Score', 'Last active'], (d.weak || []).map(function (r) { return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username) + '</b></a>', scoreBadge(r.score), muted(r.last_active || '')]; }), 'No weak accounts among the scored members.');
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  /* The one device or sign-in the member said was not them, with everything that could still be found about it. */
  function reportTarget(sn) {
    var t = sn.target; if (!t || !t.login_id) return '<div class="muted" style="margin-bottom:8px">General report, no single device picked.</div>';
    var h = '<div class="card" style="background:transparent;margin-bottom:10px"><div class="card-h"><h3>Reported sign-in</h3><span>' + (sn.mode === 'strict' ? '<span class="badge b-bad">strict: all devices signed out, new password needed</span>' : '<span class="badge b-warn">soft: old and unused, only that device removed</span>') + '</span></div>'
      + '<div style="margin-bottom:6px"><b>' + e(t.label) + '</b> - ' + e(t.method) + ' - ' + e(t.time) + ' (' + e(t.age_days == null ? '?' : t.age_days) + ' days ago)</div>'
      + '<div style="margin-bottom:6px">' + where(t) + ' ' + mono(t.ip) + '</div>'
      + '<div class="muted" style="margin-bottom:6px">This device signed in ' + n(t.group_count) + ' times, first ' + e(t.group_first) + ', last ' + e(t.group_last) + ' (' + e(t.inactive_days == null ? '?' : t.inactive_days) + ' days without a sign-in). Saved sign-ins still working: ' + n(t.tokens_active) + '. Later records from this IP: ' + n(t.events_since_from_ip) + '. Password changes since: ' + n(t.password_changes_since) + '.</div>'
      + '<div class="muted" style="margin-bottom:6px;word-break:break-all">' + e(t.ua || '') + '</div>';
    if (t.event) { var x = {}; try { x = JSON.parse(t.event.extra || '{}') || {}; } catch (z) {}
      h += '<div style="margin-bottom:6px">Recorded sign-in event: ' + e(t.event.created_at) + ', device id ' + mono(String(t.event.dev_hash || '').slice(0, 12)) + (x.risk != null ? ', risk ' + e(x.risk) + ' (' + e((x.why || []).map(function (w) { return WHY[w] || w; }).join('; ')) + ')' : '') + '</div>'; }
    else h += '<div class="muted" style="margin-bottom:6px">No detailed event is stored for this sign-in. It is older than the detailed log, so only the history row is known.</div>';
    h += tcard('What that device did', 'Cloud, Transfer and account events by its device id', ['Event', 'Times', 'First', 'Last'], (t.activity || []).map(function (r) { return [evBadge(r.event), n(r.n), muted(r.first), muted(r.last)]; }), 'Nothing recorded for that device.');
    h += tcard('Stored device records', '', ['Device', 'IP', 'Place', 'First seen', 'Last seen', 'Sign-ins'], (t.devices || []).map(function (r) { return [devLabel(r), mono(r.ip), where(r), muted(r.first_seen), muted(r.last_seen), n(r.success_count)]; }), 'No stored record (already forgotten or never kept).');
    if (t.visits && Number(t.visits.n)) h += '<div class="muted">Page visits from this IP while signed in: ' + n(t.visits.n) + ', ' + e(t.visits.first) + ' to ' + e(t.visits.last) + '</div>';
    return h + '</div>';
  }


  /* ---------------------------------------------------------- member items: alt texts, domains, look-alikes, recovery */
  var altQ = { f: 'missing', q: '', s: 'new', o: 0 };
  function altBadge(src, cur) {
    if (!cur) return '<span class="badge b-bad">Missing</span>';
    return '<span class="badge b-' + (src === 'manual' ? 'good' : 'warn') + '">' + (src === 'manual' ? 'Member or admin' : src === 'ai' ? 'AI' : 'Automatic') + '</span>';
  }
  function alts() {
    var my = ++reqId;
    api('alts', altQ).then(function (d) {
      if (my !== reqId) return;
      var sel = function (id, cur, opts) { return '<select id="' + id + '" class="btn sm">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
      var h = head('Picture alt texts', 'Banner and profile picture descriptions of every member. The member can write their own in Settings. Empty means the automatic text is used.', '')
        + '<div class="card" style="margin-bottom:14px"><div class="btnrow">'
        + sel('altF', altQ.f, [['missing', 'Missing banner text (' + (d.missing || 0) + ')'], ['all', 'All'], ['ai', 'AI written'], ['manual', 'Written by hand'], ['fail', 'AI failed']])
        + sel('altS', altQ.s, [['new', 'Newest members'], ['old', 'Oldest members'], ['name', 'Username A-Z'], ['upd', 'Recently changed']])
        + '<input id="altSearch" class="btn sm" placeholder="Search name" value="' + e(altQ.q) + '"><button class="btn sm" id="altGo">Search</button></div></div>';
      h += tcard('Members', (d.rows || []).length + ' shown', ['Member', 'Profile picture text', 'Banner text', ''], (d.rows || []).map(function (r) {
        var pf = r.pfp_src === 'manual' ? r.pfp_alt : '';
        return ['<a href="#users/' + e(r.user_id || r.id) + '"><b>@' + e(r.username) + '</b></a><div class="muted">' + e(r.full_name || '') + '</div>',
          '<input class="btn sm" style="width:100%" id="ap' + e(r.id) + '" maxlength="160" value="' + e(pf) + '" placeholder="' + e(r.auto_pfp) + '"> <button class="btn sm" data-altsave="pfp|' + e(r.id) + '">Save</button>',
          (r.banner_image ? altBadge(r.banner_src, r.banner_alt) + '<br>' : '<span class="muted">No banner</span><br>')
            + (r.banner_image ? '<input class="btn sm" style="width:100%" id="ab' + e(r.id) + '" maxlength="400" value="' + e(r.banner_alt || '') + '" placeholder="' + e(r.auto_banner) + '"> <button class="btn sm" data-altsave="banner|' + e(r.id) + '">Save</button>' : ''),
          r.banner_image ? '<button class="btn sm pri" data-altgen="' + e(r.id) + '">Generate with AI</button>' : ''];
      }), 'Nothing matches.');
      h += '<div class="btnrow">' + (altQ.o > 0 ? '<button class="btn sm" id="altPrev">Previous</button>' : '') + (d.more ? '<button class="btn sm" id="altNext">Next</button>' : '') + '</div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }
  function mailLink(id, label) { return '<a href="#" data-mail="' + e(id) + '">' + e(label) + '</a>'; }
  function mailOpen(id) {
    var old = document.getElementById('mailDrawer'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'mailDrawer';
    w.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(16,19,17,.45);display:flex;justify-content:flex-end';
    w.innerHTML = '<div style="background:#fff;width:min(640px,100%);height:100%;overflow:auto;padding:20px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px"><h2 id="mailT" style="margin:0;font-size:1.1rem">Email</h2><button class="btn sm" id="mailX">Close</button></div><div id="mailB" class="muted">Loading...</div></div>';
    document.body.appendChild(w);
    var close = function () { w.remove(); document.removeEventListener('keydown', esc); }, esc = function (ev) { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    w.addEventListener('click', function (ev) { if (ev.target === w || ev.target.id === 'mailX') close(); });
    api('email', { id: id }).then(function (d) {
      var r = d.row, b = document.getElementById('mailB'); if (!b) return;
      document.getElementById('mailT').textContent = r.subject || 'Email';
      var rows = [['Status', r.status], ['Sent', r.created_at + ' UTC'], ['To', r.to_email + (r.to_name ? ' (' + r.to_name + ')' : '')], ['All recipients', r.all_to], ['From', r.from_email], ['Why', r.reason], ['Sent from page', r.page], ['Source', r.source], ['Provider', r.driver], ['Error', r.error], ['Bounce type', r.bounce_type], ['Delivered', r.delivered_at], ['First opened', r.first_open_at], ['Opens', r.open_count], ['Clicks', r.click_count], ['IP', r.ip], ['Message ID', r.message_id]];
      var h = '<table class="t"><tbody>' + rows.filter(function (x) { return x[1] !== '' && x[1] != null; }).map(function (x) { return '<tr><td class="muted" style="width:140px">' + e(x[0]) + '</td><td>' + e(x[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
      h += '<h3 style="margin:16px 0 8px;font-size:.95rem">Timeline</h3><ul style="margin:0;padding-left:18px"><li>Sent, ' + e(r.created_at) + '</li>' + (d.events || []).map(function (x) { return '<li>' + e(x.event) + ', ' + e(x.created_at) + (x.detail ? ', ' + e(x.detail) : '') + (x.ip ? ', ' + e(x.ip) : '') + '</li>'; }).join('') + '</ul>';
      h += '<h3 style="margin:16px 0 8px;font-size:.95rem">Message</h3>' + ((Number(r.has_body) || Number(r.body_purged)) ? '<iframe sandbox="" title="Email body" src="/admin/admin_email_track?body=' + encodeURIComponent(r.id) + '" style="width:100%;height:480px;border:1px solid #d5dbd8;border-radius:4px;background:#fff"></iframe>' : '<p class="muted">No body was saved for this email.</p>');
      b.innerHTML = h;
    }).catch(function () { var b = document.getElementById('mailB'); if (b) b.textContent = 'Could not load this email.'; });
  }
  var mailQ = { q: '' };
  function emails() {
    var my = ++reqId;
    api('emails', mailQ).then(function (d) {
      if (my !== reqId) return;
      var S = d.sum || {}, n = function (k) { return Number(S[k] || 0); };
      var bad = n('failed') + n('bounced') + n('complained') + n('rejected');
      var h = head('Emails', 'Every email the site sends, and what Amazon SES reported afterwards (last 30 days, times in UTC). The full tracking page has bodies, events and CSV export.', '<a class="btn sm" href="/admin/admin_email_track">Open full email tracking</a>');
      if (d.missing) { view.innerHTML = h + '<div class="empty">Email tracking has not started yet.</div>'; return; }
      var tile = function (v, l, red) { return '<div class="card" style="flex:1;min-width:130px"><div style="font-size:1.5rem;font-weight:700;' + (red && v ? 'color:#b91c1c' : '') + '">' + e(v) + '</div><div class="muted">' + e(l) + '</div></div>'; };
      h += '<div class="btnrow" style="gap:10px;margin-bottom:14px;flex-wrap:wrap">' + tile(n('d1'), 'Last 24 hours') + tile(n('d7'), 'Last 7 days') + tile(n('total'), 'Last 30 days') + tile(n('delivered'), 'Delivered') + tile(n('opened'), 'Opened') + tile(n('clicked'), 'Clicked a link') + tile(bad, 'Problems', true) + '</div>';
      h += tcard('Recent problems', (d.problems || []).length ? '' : 'None', ['When', 'To', 'Subject', 'Status', 'Why'], (d.problems || []).map(function (r) { return [muted(r.created_at), mailLink(r.id, r.to_email), e(r.subject), '<span class="badge b-bad">' + e(r.status) + '</span>', muted(r.error || r.bounce_type || '')]; }), 'No problems. Good.');
      h += '<div class="card" style="margin:14px 0"><div class="btnrow"><input id="mailSearch" class="btn sm" placeholder="Search recipient, subject or page" value="' + e(mailQ.q) + '"><button class="btn sm" id="mailGo">Search</button></div></div>';
      h += tcard('All emails', (d.rows || []).length + ' shown', ['When', 'To', 'Subject', 'Status', 'Sent from', 'Opens'], (d.rows || []).map(function (r) { return [muted(r.created_at), mailLink(r.id, r.to_email), e(r.subject), '<span class="badge b-' + (r.status === 'delivered' ? 'good' : r.status === 'sent' ? 'warn' : 'bad') + '">' + e(r.status) + '</span>', muted(r.page || ''), muted(r.open_count || 0)]; }), 'Nothing matches.');
      h += tcard('Top recipients', 'Last 30 days', ['Address', 'Emails', 'Problems', 'Opened', 'Last'], (d.recips || []).map(function (r) { return [e(r.to_email), e(r.c), Number(r.bad) ? '<span class="badge b-bad">' + e(r.bad) + '</span>' : muted('0'), muted(r.opened || 0), muted(r.last_at)]; }), 'No emails yet.');
      h += tcard('Why emails were sent', 'Last 30 days', ['Reason', 'Emails'], (d.reasons || []).map(function (r) { return [e(r.k || '(none)'), e(r.c)]; }), 'Nothing yet.');
      h += tcard('Pages that sent them', 'Last 30 days', ['Page', 'Emails'], (d.pages || []).map(function (r) { return [e(r.k || '(none)'), e(r.c)]; }), 'Nothing yet.');
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }
  var linkQ = { f: 'broken', q: '', o: 0 };
  function links() {
    var my = ++reqId;
    api('links', linkQ).then(function (d) {
      if (my !== reqId) return;
      var C = d.counts || {}, tabs = [['broken', 'Not working'], ['unverifiable', 'Cannot be checked'], ['pending', 'Waiting'], ['ok', 'Working'], ['dismissed', 'Dismissed']];
      var h = head('Links', 'Every link members and admins save. Members never see these results; they get a notification and an email when one of their links stops working. Open a link yourself, then press Mark verified: it is then treated as fine and the job never checks it again unless the address changes.', '')
        + '<div class="card" style="margin-bottom:14px"><div class="btnrow">' + tabs.map(function (t) { return '<button class="btn sm' + (linkQ.f === t[0] ? ' pri' : '') + '" data-lf="' + t[0] + '">' + t[1] + ' (' + (C[t[0]] || 0) + ')</button>'; }).join('')
        + '<input id="lnkSearch" class="btn sm" placeholder="Search address, name or username" value="' + e(linkQ.q) + '"><button class="btn sm" id="lnkGo">Search</button>'
        + ((linkQ.f === 'unverifiable' || linkQ.f === 'pending') && (d.rows || []).length ? '<button class="btn sm" id="lnkAll">Mark all shown as verified</button>' : '') + '</div></div>';
      h += tcard('Links', (d.rows || []).length + ' shown', ['Owner', 'Where', 'Address', 'Result', 'Checked', ''], (d.rows || []).map(function (r) {
        return [(r.username ? '<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username) + '</b></a>' : '') + '<div class="muted">' + e(r.owner_name || '') + '</div>',
          e(r.page || r.src_table) + '<div class="muted">' + e(r.label || '') + '</div>',
          '<a href="' + e(r.url) + '" target="_blank" rel="noopener noreferrer nofollow" style="word-break:break-all">' + e(r.url) + '</a><div class="btnrow" style="margin-top:6px"><input class="btn sm" style="min-width:180px;flex:1" id="lu' + e(r.id) + '" value="' + e(r.url) + '" aria-label="New address"><button class="btn sm" data-lact="edit|' + e(r.id) + '">Save address</button></div>',
          '<span class="badge b-' + (r.status === 'ok' ? 'good' : r.status === 'broken' ? 'bad' : 'warn') + '">' + e(Number(r.manual) ? 'verified by admin' : r.status) + '</span>' + (r.http_code ? ' <span class="muted">HTTP ' + e(r.http_code) + '</span>' : '') + (r.error ? '<div class="muted">' + e(r.error) + '</div>' : '') + (Number(r.notify_count) ? '<div class="muted">Owner told ' + e(r.notify_count) + 'x</div>' : ''),
          muted(r.last_checked || 'not yet'),
          '<div class="btnrow"><button class="btn sm pri" data-lact="verify|' + e(r.id) + '">Mark verified</button><button class="btn sm" data-lact="recheck|' + e(r.id) + '">Check now</button><button class="btn sm" data-lact="' + (Number(r.dismissed) ? 'restore' : 'dismiss') + '|' + e(r.id) + '">' + (Number(r.dismissed) ? 'Restore' : 'Dismiss') + '</button></div>'];
      }), 'Nothing here.');
      h += '<div class="btnrow">' + (linkQ.o > 0 ? '<button class="btn sm" id="lnkPrev">Previous</button>' : '') + (d.more ? '<button class="btn sm" id="lnkNext">Next</button>' : '') + '</div>';
      h += tcard('Recent runs of the link check job', '', ['Started', 'Seconds', 'Checked', 'Working', 'Broken', 'Cannot be checked', 'Note'], (d.runs || []).map(function (r) {
        return [muted(r.started_at), muted(r.seconds), e(r.checked), e(r.ok_n), e(r.broken_n), e(r.unverifiable_n), muted(r.note || '')];
      }), 'The job has not run yet. Cron: php cron/cli.php account-link-check, every 5 minutes.');
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }
  function domains() {
    var my = ++reqId;
    api('domains').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = head('Verified domains', 'Members who proved a website with a DNS record. Checked every month; lost after two misses.', '')
        + tcard('Domains', '', ['Member', 'Domain', 'Status', 'Verified', 'Last check', ''], (d.rows || []).map(function (r) {
          return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username || r.user_id) + '</b></a>', mono(r.domain),
            '<span class="badge b-' + (r.status === 'verified' ? 'good' : r.status === 'lost' ? 'bad' : 'warn') + '">' + e(r.status) + '</span>',
            muted(r.verified_at || ''), muted(r.last_check || ''), r.status === 'verified' ? '<button class="btn sm" data-domrev="' + e(r.id) + '">Revoke</button>' : ''];
        }), 'No domains yet.');
    }).catch(function (x) { fail(x.message); });
  }
  function imps() {
    var my = ++reqId;
    api('imps').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = head('Look-alike names', 'A new or renamed account looks like a Verified, Pro or Max member. Check, then mark it fine or confirm it. Score is 0 to 100.', '')
        + tcard('Flags', '', ['Account', 'Looks like', 'Match', 'Score', 'Status', ''], (d.rows || []).map(function (r) {
          return ['<a href="#users/' + e(r.user_id) + '"><b>@' + e(r.username || r.user_id) + '</b></a><div class="muted">' + e(r.full_name || '') + '</div>',
            '<a href="#users/' + e(r.target_id) + '"><b>@' + e(r.tname || r.target_id) + '</b></a>' + (r.tverified == 1 ? ' <span class="badge b-good">Verified</span>' : '') + '<div class="muted">' + e(r.tfull || '') + '</div>',
            e(r.kind) + ' ' + mono(r.value), e(r.score),
            '<span class="badge b-' + (r.status === 'open' ? 'warn' : r.status === 'confirmed' ? 'bad' : 'good') + '">' + e(r.status) + '</span>',
            (r.status !== 'ok' ? '<button class="btn sm" data-impset="' + e(r.id) + '|ok">Fine</button> ' : '') + (r.status !== 'confirmed' ? '<button class="btn sm" data-impset="' + e(r.id) + '|confirmed">Confirm</button>' : '')];
        }), 'No flags.');
    }).catch(function (x) { fail(x.message); });
  }
  function recov() {
    var my = ++reqId;
    api('recov').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = head('Recovery requests', 'People who lost access. Max accounts first (priority 2), then Pro (1), then older first.', '')
        + ((d.rows || []).map(function (r) {
          return '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>' + (r.username ? '<a href="#users/' + e(r.user_id) + '">@' + e(r.username) + '</a>' : e(r.ident)) + ' <span class="badge b-' + (r.priority >= 2 ? 'bad' : r.priority == 1 ? 'warn' : 'good') + '">' + (r.priority >= 2 ? 'Max' : r.priority == 1 ? 'Pro' : 'Standard') + '</span> <span class="badge">' + e(r.status) + '</span></h3><span>' + muted(r.created_at) + '</span></div>'
            + '<div style="margin-bottom:6px">Contact: ' + e(r.contact_email) + ' ' + mono(r.ip) + '</div><div style="white-space:pre-wrap;margin-bottom:8px">' + e(r.story) + '</div>'
            + (r.note ? '<div class="muted" style="margin-bottom:8px">Note: ' + e(r.note) + '</div>' : '')
            + '<div class="btnrow">' + ['working', 'done', 'rejected'].filter(function (x) { return x !== r.status; }).map(function (x) { return '<button class="btn sm" data-recov="' + e(r.id) + '|' + x + '">Mark ' + x + '</button>'; }).join('') + '</div></div>';
        }).join('') || '<div class="card"><div class="empty">No requests yet.</div></div>');
    }).catch(function (x) { fail(x.message); });
  }
  function reports() {
    var my = ++reqId;
    api('reports').then(function (d) {
      if (my !== reqId) return;
      var h = head('Not me reports', 'A member pressed "This wasn\'t me". Their saved sign-ins were ended and a new password is needed at the next sign-in.', '');
      h += (d.rows || []).map(function (r) {
        var sn = {}; try { sn = JSON.parse(r.snapshot || '{}') || {}; } catch (z) {}
        return '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3><a href="#users/' + e(r.user_id) + '">@' + e(r.username || r.user_id) + '</a> <span class="badge b-' + (r.status === 'new' ? 'bad' : r.status === 'seen' ? 'warn' : 'good') + '">' + e(r.status) + '</span></h3><span>' + e(r.created_at) + ' - report #' + e(r.id) + ' - score then ' + e(sn.score == null ? '-' : sn.score) + '</span></div>'
          + '<div style="margin-bottom:8px">Pressed from ' + where(r) + ' ' + mono(r.ip) + ' - ' + devLabel(r) + (r.email ? ' - ' + e(r.email) : '') + '</div>'
          + reportTarget(sn)
          + (r.note ? '<div style="margin-bottom:8px">Their note: ' + e(r.note) + '</div>' : '') + (r.admin_note ? '<div class="muted" style="margin-bottom:8px">Your note: ' + e(r.admin_note) + '</div>' : '')
          + tcard('Latest records before the report', '', ['When', 'What', 'IP', 'Place', 'Device'], (sn.recent_logins || []).map(function (x) { return [muted(x.created_at), evBadge(x.event), mono(x.ip), where(x), devLabel(x)]; }))
          + tcard('Devices on the account', '', ['Device', 'IP', 'Place', 'First seen', 'Last seen'], (sn.devices || []).map(function (x) { return [devLabel(x), mono(x.ip), where(x), muted(x.first_seen), muted(x.last_seen)]; }))
          + '<div class="btnrow">' + (r.status === 'new' ? '<button class="btn sm" data-rep="' + e(r.id) + '" data-st="seen">Mark as seen</button>' : '') + (r.status !== 'done' ? '<button class="btn sm pri" data-rep="' + e(r.id) + '" data-st="done">Mark as done</button>' : '')
          + '<a class="btn sm" href="#users/' + e(r.user_id) + '">Open member</a></div></div>';
      }).join('') || '<div class="card"><div class="empty">No reports yet.</div></div>';
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  function access() {
    var my = ++reqId;
    api('access').then(function (d) {
      if (my !== reqId) return;
      var cr = (d.rules || []).filter(function (r) { return r.kind === 'country'; }), wr = (d.rules || []).filter(function (r) { return r.kind === 'watch'; });
      var h = head('Country and watch lists', 'Country list: devices an account does not know cannot sign in from these countries. Known devices still can. Watch list: you are alerted for every sign-in and wrong password.', '');
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Block sign-in from a country</h3></div><div class="fbar"><input id="rv_country" type="text" maxlength="2" placeholder="Code, like RU" style="width:120px"><input id="rn_country" class="grow" type="text" maxlength="200" placeholder="Note (optional)"><button class="btn sm pri" data-ruleadd="country">Add</button></div></div>';
      h += tcard('Blocked countries', 'sign-in only. The site itself stays open', ['Country', 'Note', 'By', 'Added', ''], cr.map(function (r) { return [flag(r.value) + e(r.value), e(r.note), e(r.created_by), muted(r.created_at), '<button class="btn sm danger" data-ruledel="' + e(r.id) + '">Remove</button>']; }), 'No country is blocked.');
      h += tcard('Where tries come from (30 days)', 'to help you decide', ['Country', 'Wrong or blocked tries', 'Good sign-ins', ''], (d.fails || []).map(function (r) { return [flag(r.country) + e(r.country), n(r.bad), n(r.ok), '<button class="btn sm" data-quick="country|' + e(r.country) + '">Block</button>']; }));
      h += '<div class="card" style="margin:14px 0"><div class="card-h"><h3>Watch a member</h3></div><div class="fbar"><input id="rv_watch" type="text" placeholder="Username" style="width:200px"><input id="rn_watch" class="grow" type="text" maxlength="200" placeholder="Why (optional)"><button class="btn sm pri" data-ruleadd="watch">Add</button></div></div>';
      h += tcard('Watched members', '', ['Member', 'Note', 'By', 'Added', ''], wr.map(function (r) { return ['@' + e(r.value), e(r.note), e(r.created_by), muted(r.created_at), '<button class="btn sm danger" data-ruledel="' + e(r.id) + '">Stop watching</button>']; }), 'Nobody is watched.');
      view.innerHTML = h;
    }).catch(function (x) { fail(x.message); });
  }

  function csp() {
    var my = ++reqId;
    api('csp').then(function (d) {
      if (my !== reqId) return;
      var rows = d.rows || [];
      var mode = d.mode === 'enforce' ? 'Blocking is ON.' : (d.mode === 'report' ? 'Report only: nothing is blocked, the browsers just tell us.' : 'Off.');
      view.innerHTML = head('CSP reports', mode + ' Each row is something the script rule would block: an inline handler such as onclick, an inline script, or a host that is not on the list. Same page and item are counted together.', '<button class="btn sm" id="cspClear">Clear list</button>')
        + tcard('', '', ['Page', 'Rule', 'Blocked', 'Where', 'Times', 'Last seen'], rows.map(function (r) { return ['<b>' + e(r.page) + '</b>', '<span class="badge">' + e(r.directive) + '</span>', mono(r.blocked) + (r.sample ? '<div class="muted" style="font-size:12px">' + e(r.sample) + '</div>' : ''), r.source ? mono(r.source + (r.line ? ':' + r.line : '')) : muted('page'), n(r.hits), muted(r.last_seen)]; }), 'No reports yet. Open some public pages, then come back.');
      var b = document.getElementById('cspClear');
      if (b) b.onclick = function () { if (confirm('Clear all CSP reports?')) post('csp_clear').then(csp).catch(function (x) { fail(x.message); }); };
    }).catch(function (x) { fail(x.message); });
  }

  function audit() {
    var my = ++reqId;
    api('audit').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = head('Admin actions', 'Everything an admin did on this page: blocks, sign-outs, lists, exports. Last 300.', '')
        + tcard('', '', ['When', 'Admin', 'Action', 'Target', 'Detail', 'IP'], (d.rows || []).map(function (r) { return [muted(r.created_at), e(r.admin_name), '<span class="badge">' + e(r.action) + '</span>', e(r.target), e(r.detail), mono(r.ip)]; }), 'Nothing yet.');
    }).catch(function (x) { fail(x.message); });
  }

  /* ---------------------------------------------------------- routing */
  function route() {
    var hash = (location.hash || '#home').slice(1).split('/');
    cur = hash[0] || 'home'; curArg = hash[1] || '';
    if (!SECTIONS.some(function (s) { return s[0] === cur; })) cur = 'home';
    var s = SECTIONS.filter(function (x) { return x[0] === cur; })[0];
    titleEl.textContent = (cur === 'users' && curArg) ? 'Member' : s[1];
    document.title = titleEl.textContent + ' | Security | PhotoZone Graphy Admin';
    buildNav();
    document.getElementById('side').classList.remove('on');
    document.getElementById('scrim').classList.remove('on');
    rangeSel.style.display = (cur === 'overview' || cur === 'events' || cur === 'traffic' || cur === 'aimod') ? '' : 'none';
    clearInterval(timer);
    loading();
    var run = { home: home, remote: function () { var my = ++reqId; view.innerHTML = '<div class="empty">Loading...</div>'; if (window.PZGRc) window.PZGRc.list(view, head); else fail('Remote help script not loaded.'); }, reports: reports, alts: alts, domains: domains, links: links, emails: emails, imps: imps, recov: recov, access: access, csp: csp, audit: audit, overview: overview, alerts: alerts, aimod: aimod, events: events, users: function () { curArg ? userDetail(curArg) : users(); }, blocks: blocks, traffic: traffic, settings: settings }[cur];
    liveRun = run; liveSig = null; liveUser = null;
    run();
    if (cur === 'home' || cur === 'overview' || cur === 'alerts' || cur === 'blocks' || cur === 'reports') timer = setInterval(function () { if (!document.hidden) run(); }, 60000);
  }
  /* ---------------------------------------------------------- live updates */
  var liveRun = null, liveSig = null, liveBusy = false, liveFail = 0, liveChip = null, LIVE_EVERY = 5000;
  var RELOAD = { home: 1, overview: 1, alerts: 1, reports: 1, blocks: 1, events: 1 };   // lists that reload by themselves when their counter moves
  function typing() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && view.contains(a)); }
  function liveApply(d) {
    liveFail = 0;
    if (liveChip) { liveChip.innerHTML = '<span class="live" style="margin:0 6px 0 0"></span>' + n(d.online) + ' online' + (d.away ? ', ' + n(d.away) + ' away' : ''); liveChip.title = d.ping_ago == null ? 'No pings yet' : 'Last ping ' + agoS(d.ping_ago); }
    var who = document.getElementById('liveWho');
    if (who) {
      document.getElementById('liveCount').textContent = n(d.online) + ' online, ' + n(d.away) + ' away';
      who.innerHTML = (d.who || []).map(function (w) {
        return '<a class="chip" href="#users/' + w.id + '" title="' + e(stateText(w.state)) + ', ' + agoS(w.ping_ago) + '">' + (w.status === 'online' ? '<span class="live" style="margin:0 6px 0 0"></span>' : '<span class="muted" style="margin-right:6px">away</span>') + e(w.username) + ' <small class="muted">' + e(w.page || '/') + '</small></a>';
      }).join('') || '<span class="muted">Nobody has pinged in the last 5 minutes.</span>';
    }
    if (d.rows) Object.keys(d.rows).forEach(function (id) {
      var tr = view.querySelector('tr[data-uid="' + id + '"]'); if (!tr) return;
      var r = d.rows[id], st = tr.querySelector('.pr-st'), ls = tr.querySelector('.pr-ls');
      if (st) st.innerHTML = statusBadge(r.status);
      if (ls) ls.innerHTML = (r.status !== 'offline' && r.ping_ago != null) ? 'Ping ' + agoS(r.ping_ago) + '<br><small>' + e(r.page || '') + '</small>' : (ls.getAttribute('data-orig') || '');
    });
    if (d.user && liveUser && document.getElementById('uStat')) {
      liveUser.ping = d.user.ping; liveUser.status = d.user.status;
      var old = document.getElementById('uStat'), t = document.createElement('div'); t.innerHTML = statCard(liveUser); old.replaceWith(t.firstChild);
    }
    var lc = document.getElementById('liveCmds'); if (lc && d.cmds) lc.innerHTML = cmdTable(d.cmds, true, 'liveCmds');
    var uc = document.getElementById('uCmds'); if (uc && d.ucmds) uc.innerHTML = cmdTable(d.ucmds, false, 'uCmds');
    var sg = JSON.stringify(d.sig || {});
    if (liveSig !== null && sg !== liveSig && RELOAD[cur] && !curArg && liveRun && !typing()) liveRun();      // new sign-in records, alerts, reports or blocks: show them now
    if (d.sig && d.sig.al !== undefined) { var un = String(d.sig.al).split(':')[1]; if (un !== undefined && liveSig !== null && sg !== liveSig) buildNav(Number(un)); }
    liveSig = sg;
  }
  function liveTick() {
    if (document.hidden || liveBusy) return;
    liveBusy = true;
    var p = {};
    if (cur === 'users' && !curArg) { var ids = [].map.call(view.querySelectorAll('tr[data-uid]'), function (t) { return t.getAttribute('data-uid'); }); if (ids.length) p.ids = ids.join(','); }
    if (cur === 'users' && curArg) p.uid = curArg;
    api('live', p).then(liveApply).catch(function () { liveFail++; if (liveChip && liveFail > 2) liveChip.textContent = 'Live updates paused'; })
      .then(function () { liveBusy = false; });
  }
  (function () {
    var rb = document.getElementById('refreshBtn');
    if (rb && rb.parentNode) { liveChip = document.createElement('span'); liveChip.className = 'badge b-good'; liveChip.style.cssText = 'margin-right:10px;white-space:nowrap'; liveChip.textContent = 'Live...'; rb.parentNode.insertBefore(liveChip, rb); }
    setInterval(liveTick, LIVE_EVERY);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) liveTick(); });
    setTimeout(liveTick, 800);
  })();

  window.addEventListener('hashchange', route);
  rangeSel.addEventListener('change', route);
  document.getElementById('refreshBtn').addEventListener('click', route);
  document.getElementById('refreshBtn').innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>';
  var mb = document.getElementById('menuBtn');
  mb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  mb.addEventListener('click', function () { document.getElementById('side').classList.toggle('on'); document.getElementById('scrim').classList.toggle('on'); });
  document.getElementById('scrim').addEventListener('click', function () { document.getElementById('side').classList.remove('on'); this.classList.remove('on'); });

  /* ---------------------------------------------------------- AI moderation (includes/ai_moderation.php) */
  var amQ = { tab: 'overview', page: 1, feature: '', verdict: '', source: '', user: '', flagged: '' };
  var AM_MODE = { off: ['Off', ''], shadow: ['Shadow', 'warn'], live: ['Live', 'good'] };
  var AM_VERDICT = { approve: ['Approved', 'good'], fix: ['Fixed', 'info'], hold: ['Held', 'warn'], edit: ['Refused', 'bad'] };
  var AM_SRC = { ai: 'AI', cache: 'Same text seen before', proof: 'AI wrote it, unchanged', local: 'Local rule', budget: 'Cost cap reached', error: 'AI unavailable' };
  var AM_REF = { comment: '/admin/admin_reports', review: '/admin/admin_reviews', reply: '/admin/admin_reviews' };
  function usd(v) { v = Number(v || 0); return '$' + (v >= 1 ? v.toFixed(2) : v.toFixed(4)); }
  function pillB(txt, tone) { return '<span class="badge' + (tone ? ' b-' + tone : '') + '">' + e(txt) + '</span>'; }
  function amTabs() {
    var t = [['overview', 'Overview'], ['log', 'Decisions'], ['held', 'Held for review'], ['pauses', 'Pauses'], ['settings', 'Settings']];
    return '<div class="btnrow" style="margin-bottom:14px">' + t.map(function (x) { return '<button class="btn sm' + (amQ.tab === x[0] ? ' pri' : '') + '" data-amtab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function amTile(label, val, sub, tone) { return '<div class="card kpi"><div class="k-l">' + e(label) + '</div><div class="k-v"' + (tone ? ' style="color:var(--' + tone + ')"' : '') + '>' + e(val) + '</div><div class="k-s">' + e(sub || '') + '</div></div>'; }
  function aimod() {
    var my = ++reqId;
    var hd = head('AI moderation', 'Checks text only at the moment a member submits it: comments, photo titles, captions and alt text, reviews, replies, usernames and bios. It never runs on its own.');
    if (amQ.tab === 'log') return amLog(my, hd);
    if (amQ.tab === 'held') return amHeld(my, hd);
    if (amQ.tab === 'pauses') return amPauses(my, hd);
    api('aimod', { range: rangeSel.value }).then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = hd + amTabs() + (amQ.tab === 'settings' ? amSettings(d) : amOverview(d));
    }).catch(function (x) { fail(x.message); });
  }
  function amOverview(d) {
    var t = d.tot || {}, c = d.cfg || {};
    var modes = d.features.map(function (f) { var m = c['f.' + f.key + '.mode'] || 'off'; return e(f.label) + ' ' + pillB(AM_MODE[m][0], AM_MODE[m][1]); }).join(' &nbsp; ');
    var h = '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Where it is switched on</h3><span>change this on the Settings tab</span></div><div style="line-height:2.1">' + modes + '</div>'
      + (c['g.kill'] === '1' ? '<div class="banner bad" style="margin-top:10px"><b>The master switch is OFF. The AI is not checking anything. The plain word check still runs for reviews and replies.</b></div>' : '') + '</div>';
    var capD = Number(c['g.cap_day']), capM = Number(c['g.cap_month']);
    h += '<div class="grid g4">' + amTile('Checks', n(t.checks), n(t.shadow) + ' in shadow mode')
      + amTile('Cost (this range)', usd(t.cost), 'today ' + usd(d.spend.day) + ' of ' + usd(capD) + ' / month ' + usd(d.spend.month) + ' of ' + usd(capM), (d.spend.day >= capD || d.spend.month >= capM) ? 'bad' : (d.spend.day >= capD * 0.8 || d.spend.month >= capM * 0.8) ? 'warn' : 'good')
      + amTile('Tokens', n(Number(t.tin) + Number(t.tout)), n(t.tin) + ' in, ' + n(t.tout) + ' out')
      + amTile('Average speed', Math.round(t.ms) + ' ms', n(t.ai) + ' AI calls, ' + n(t.fb) + ' used the backup model') + '</div>';
    h += '<div class="grid g4">' + amTile('Approved', n(t.approve), n(t.fixed) + ' with spelling fixed', 'good')
      + amTile('Held for review', n(t.hold), n(d.held) + ' waiting now (bios)', Number(t.hold) ? 'warn' : '')
      + amTile('Asked to change', n(t.edit), 'unusable text')
      + amTile('Skipped the AI', n(Number(t.cache) + Number(t.proof) + Number(t.local)), n(t.cache) + ' same text, ' + n(t.proof) + ' AI-written, ' + n(t.local) + ' local rules') + '</div>';
    h += '<div class="grid g4">' + amTile('Errors', n(t.errors), 'both models failed, so a person decides', Number(t.errors) ? 'bad' : '')
      + amTile('Cost cap reached', n(t.budget), 'sent to a person instead', Number(t.budget) ? 'warn' : '')
      + amTile('Strikes', n(t.strikes), 'rule breaks counted against members', Number(t.strikes) ? 'warn' : '')
      + amTile('Active pauses', n(d.blocks), 'members paused right now', Number(d.blocks) ? 'warn' : '') + '</div>';
    h += '<div class="grid g4">' + amTile('Admin said right', n(t.agree), 'decisions you marked correct', 'good')
      + amTile('Admin said too strict', n(t.fp), 'false rejections', Number(t.fp) ? 'warn' : '') + amTile('Admin said it missed', n(t.fn), 'bad text that got through', Number(t.fn) ? 'bad' : '') + '<div></div></div>';
    h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Checks and cost over time</h3><span>' + (rangeSel.value === 'today' || rangeSel.value === '24h' ? 'per hour' : 'per day') + '</span></div>'
      + lineChart(d.series, ['checks', 'ai', 'hold'], ['#5aa9ff', '#3ecf8e', '#e9b44c'], ['Checks', 'AI calls', 'Held'], (rangeSel.value === 'today' || rangeSel.value === '24h') ? 'hour' : 'day') + '</div>';
    h += tcard('By feature', 'what each part of the site sent', ['Feature', 'Mode', 'Checks', 'AI calls', 'Approved', 'Fixed', 'Held', 'Refused', 'Tokens in', 'Tokens out', 'Cost', 'Marked wrong'],
      d.features.map(function (f) {
        var r = (d.feat || []).filter(function (x) { return x.feature === f.key; })[0] || {}, m = c['f.' + f.key + '.mode'] || 'off';
        return [e(f.label), pillB(AM_MODE[m][0], AM_MODE[m][1]), n(r.checks), n(r.ai), n(r.approve), n(r.fixed), n(r.hold), n(r.edit), n(r.tin), n(r.tout), usd(r.cost), n(Number(r.fp || 0) + Number(r.fn || 0))];
      }), 'No features.');
    h += tcard('By model', 'real tokens reported by Cloudflare, cost estimated from the prices on the Settings tab', ['Model', 'Calls', 'Errors', 'Tokens in', 'Tokens out', 'Cost', 'Average speed'],
      (d.models || []).map(function (r) { return [mono(r.model), n(r.calls), n(r.errors), n(r.tin), n(r.tout), usd(r.cost), Math.round(r.ms) + ' ms']; }), 'No AI calls yet.');
    h += '<div class="grid g2"><div class="card"><div class="card-h"><h3>What was flagged</h3><span>categories</span></div>' + barList(d.cats || [], 'k', 'n') + '</div>'
      + '<div class="card flush"><div class="card-h"><h3>Members with the most flagged text</h3></div><div class="tw"><table class="t"><thead><tr><th>Member</th><th class="r">Checks</th><th class="r">Flagged</th><th class="r">Strikes</th><th class="r">Tokens</th><th></th></tr></thead><tbody>'
      + ((d.top || []).length ? d.top.map(function (r) { return '<tr><td><a href="#users/' + e(r.user_id) + '">' + e(r.username || ('#' + r.user_id)) + '</a></td><td class="r">' + n(r.checks) + '</td><td class="r">' + n(r.flagged) + '</td><td class="r">' + n(r.strikes) + '</td><td class="r">' + n(r.tokens)
        + '</td><td><button class="btn sm" data-ampause="' + e(r.user_id) + '|' + e(r.username || '') + '">Pause</button></td></tr>'; }).join('') : '<tr><td colspan="6" class="muted">Nothing yet.</td></tr>') + '</tbody></table></div></div></div>';
    return h;
  }
  function amFilterBar() {
    var o = function (v, cur, t) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + t + '</option>'; };
    return '<div class="fbar"><input id="amUser" class="grow" type="search" placeholder="Member name or id" value="' + e(amQ.user) + '">'
      + '<select id="amFeature">' + o('', amQ.feature, 'All features') + ['comment', 'caption', 'alt_text', 'review', 'review_reply', 'username', 'bio', 'client_msg'].map(function (k) { return o(k, amQ.feature, k.replace('_', ' ')); }).join('') + '</select>'
      + '<select id="amVerdict">' + o('', amQ.verdict, 'Any result') + o('approve', amQ.verdict, 'Approved') + o('fix', amQ.verdict, 'Fixed') + o('hold', amQ.verdict, 'Held') + o('edit', amQ.verdict, 'Refused') + '</select>'
      + '<select id="amSource">' + o('', amQ.source, 'Any source') + o('ai', amQ.source, 'AI') + o('cache', amQ.source, 'Same text') + o('proof', amQ.source, 'AI-written') + o('local', amQ.source, 'Local rule') + o('error', amQ.source, 'Errors') + o('budget', amQ.source, 'Cost cap') + '</select>'
      + '<button class="btn sm pri" id="amGo">Filter</button></div>';
  }
  function amLog(my, hd) {
    var p = { page: amQ.page, feature: amQ.feature, verdict: amQ.verdict, source: amQ.source, user: amQ.user };
    api('aimod_log', p).then(function (d) {
      if (my !== reqId) return;
      var pages = Math.max(1, Math.ceil(d.total / d.per));
      var rows = d.rows.map(function (r) {
        var v = AM_VERDICT[r.verdict] || [r.verdict, ''];
        var act = ['agree|Right', 'false_positive|Too strict', 'false_negative|Missed it'].map(function (a) { var x = a.split('|'); return '<button class="btn sm' + (r.label === x[0] ? ' pri' : '') + '" data-amlab="' + r.id + '|' + x[0] + '">' + x[1] + '</button>'; }).join(' ');
        var ref = r.ref_id > 0 && AM_REF[r.ref_type] ? ' <a href="' + AM_REF[r.ref_type] + '" target="_blank" rel="noopener">open</a>' : '';
        if (r.ref_id > 0 && r.cur) {   // the item is published (or was): the admin can still take it down, or bring it back
          var cb = function (d, t, c) { return ' <button class="btn sm' + (c ? ' bad' : '') + '" data-amcont="' + r.ref_type + '|' + r.ref_id + '|' + d + '">' + t + '</button>'; };
          var gone = ['hidden', 'deleted', 'removed'].indexOf(r.cur) >= 0, ok = r.cur === 'visible' || r.cur === 'approved';
          ref += '<div style="margin-top:6px">' + pillB(gone ? 'taken down' : (ok ? 'published' : r.cur), gone ? 'bad' : (ok ? 'good' : 'warn')) + (gone ? cb('restore', 'Restore') : (r.ref_type === 'comment' ? cb('hide', 'Hide') + cb('delete', 'Delete', 1) : cb('hide', 'Remove', 1))) + '</div>';
        }
        return ['<span class="muted">' + e(r.created_at) + '</span>', '<a href="#users/' + e(r.user_id) + '">' + e(r.username || ('#' + r.user_id)) + '</a>', e(r.feature.replace('_', ' ')) + (Number(r.is_edit) ? ' <span class="muted">(edit)</span>' : ''),
          pillB(v[0], v[1]) + (r.mode === 'shadow' ? ' ' + pillB('shadow', 'warn') : '') + (Number(r.strike) ? ' ' + pillB('strike', 'bad') : ''),
          '<span class="muted">' + e(AM_SRC[r.source] || r.source) + '</span>', e(r.categories || '-') + (r.reason ? '<div class="muted">' + e(r.reason) + '</div>' : ''),
          Number(r.confidence) ? e(r.confidence) + '%' : '-', n(r.in_tokens) + ' / ' + n(r.out_tokens), usd(r.cost_usd) + (r.latency_ms ? '<div class="muted">' + n(r.latency_ms) + ' ms</div>' : ''),
          '<div style="max-width:340px;white-space:pre-wrap;word-break:break-word">' + e(r.excerpt) + '</div>' + (r.fixed_text ? '<div style="margin-top:4px;color:var(--good)">&rarr; ' + e(r.fixed_text) + '</div>' : '') + ref,
          act + (r.label_note ? '<div class="muted">' + e(r.label_note) + '</div>' : '')];
      });
      view.innerHTML = hd + amTabs() + amFilterBar() + tcard('Decisions', n(d.total) + ' found. Mark each one right or wrong: it is saved to improve the rules later.',
        ['When', 'Member', 'Feature', 'Result', 'Decided by', 'Flags', 'Sure', 'Tokens in / out', 'Cost', 'Text', 'Your verdict'], rows, 'No decisions yet.')
        + '<div class="btnrow"><button class="btn sm" id="amPrev"' + (amQ.page <= 1 ? ' disabled' : '') + '>Previous</button><span class="muted">Page ' + amQ.page + ' of ' + pages + '</span><button class="btn sm" id="amNext"' + (amQ.page >= pages ? ' disabled' : '') + '>Next</button></div>';
    }).catch(function (x) { fail(x.message); });
  }
  function amHeld(my, hd) {
    api('aimod_held').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = hd + amTabs() + tcard('Held for review', 'New profile bios wait here. The member\'s current bio stays until you decide.', ['Member', 'Since', 'New bio', 'Current bio', ''],
        d.rows.map(function (r) {
          return ['<a href="#users/' + e(r.user_id) + '">' + e(r.username || ('#' + r.user_id)) + '</a>', '<span class="muted">' + e(r.created_at) + '</span>', '<div style="max-width:300px;white-space:pre-wrap;word-break:break-word">' + e(r.body) + '</div>',
            '<div class="muted" style="max-width:260px;white-space:pre-wrap;word-break:break-word">' + e(r.current_bio || '(empty)') + '</div>',
            '<button class="btn sm pri" data-amheld="' + r.id + '|approve">Approve</button> <button class="btn sm danger" data-amheld="' + r.id + '|reject">Reject</button>'];
        }), 'Nothing is waiting. Held comments, reviews and replies are in their usual admin panels.');
    }).catch(function (x) { fail(x.message); });
  }
  function amPauseForm(scopes, who) {
    return '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Pause a member</h3><span>works at once, even if the AI checks are off. The member also sees a notice on any page they have open.</span></div>'
      + '<div class="fbar"><input id="amWho" class="grow" placeholder="Username or member id" value="' + e(who || '') + '">'
      + '<select id="amScope">' + Object.keys(scopes).map(function (k) { return '<option value="' + e(k) + '">' + e(scopes[k]) + '</option>'; }).join('') + '</select>'
      + '<select id="amMins"><option value="60">1 hour</option><option value="1440" selected>24 hours</option><option value="10080">7 days</option><option value="43200">30 days</option><option value="0">Until I lift it</option></select>'
      + '<input id="amWhy" class="grow" placeholder="Reason (only admins see it)"><button class="btn sm danger" id="amPause">Pause</button></div></div>';
  }
  function amPauses(my, hd) {
    api('aimod_blocks').then(function (d) {
      if (my !== reqId) return;
      view.innerHTML = hd + amTabs() + amPauseForm(d.scopes, amQ.who) + tcard('Active pauses and the last 7 days', 'A pause blocks only the chosen kind of content. Sign-in and everything else keep working.',
        ['Member', 'Paused', 'Until', 'By', 'Reason', 'Status', ''], d.rows.map(function (r) {
          return ['<a href="#users/' + e(r.user_id) + '">' + e(r.username || ('#' + r.user_id)) + '</a>', e(d.scopes[r.scope] || r.scope), r.until_at ? e(r.until_at) : 'Until lifted', Number(r.auto) ? pillB('Automatic', 'warn') : e(r.admin_name || 'admin'), e(r.reason),
            Number(r.active) ? pillB('Active', 'bad') : pillB(r.ended_at ? 'Lifted' : 'Expired', ''), Number(r.active) ? '<button class="btn sm" data-amunblock="' + r.id + '">Lift</button>' : ''];
        }), 'No pauses.');
      amQ.who = '';
    }).catch(function (x) { fail(x.message); });
  }
  function amNum(k, v, w) { return '<input class="btn sm" style="width:' + (w || 78) + 'px" data-amk="' + k + '" value="' + e(v) + '" inputmode="decimal">'; }
  function amSel(k, v, opts) { return '<select class="btn sm" data-amk="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(v) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
  function amSettings(d) {
    var c = d.cfg;
    var h = '<div class="banner warn"><div><b>Start in Shadow mode.</b><span>Shadow checks real submissions and records what the AI would have done, but changes nothing for members. Compare it with your own decisions on the Decisions tab, then switch a feature to Live.</span></div></div>';
    h += tcard('Per feature', 'limits are per member account. Edits count as checks too. "30 days" is a rolling month.', ['Feature', 'Mode', 'Strictness', 'Per hour', 'Per day', 'Per 30 days'],
      d.features.map(function (f) {
        var k = 'f.' + f.key + '.';
        return [e(f.label) + '<div class="muted">' + (f.fix ? 'fixes spelling' : 'never rewritten') + '; if held: ' + (f.hold === 'queue' ? 'waits for a person' : f.hold === 'image' ? 'photo queue reviews it' : 'member must change it') + '</div>',
          amSel(k + 'mode', c[k + 'mode'], [['off', 'Off'], ['shadow', 'Shadow (log only)'], ['live', 'Live']]), amSel(k + 'strict', c[k + 'strict'], [['1', '1 Lenient'], ['2', '2 Balanced'], ['3', '3 Strict']]),
          amNum(k + 'hour', c[k + 'hour']), amNum(k + 'day', c[k + 'day']), amNum(k + 'month', c[k + 'month'])];
      }), '');
    h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Models and cost</h3><span>prices are US$ per million tokens; they only affect the cost shown here, not what Cloudflare charges</span></div><div class="fbar">'
      + '<label class="muted">Master switch ' + amSel('g.kill', c['g.kill'], [['0', 'On'], ['1', 'OFF: the AI checks nothing']]) + '</label>'
      + '<label class="muted">When the AI is not deciding (off, shadow, cap reached, error) ' + amSel('g.local_auto', c['g.local_auto'], [['1', 'publish reviews and replies that pass the word check'], ['0', 'send everything to a person']]) + '</label></div><div class="fbar">'
      + '<label class="muted">Main model <input class="btn sm" style="width:300px" data-amk="g.model1" value="' + e(c['g.model1']) + '"></label>'
      + '<label class="muted">in ' + amNum('g.price1_in', c['g.price1_in'], 64) + '</label><label class="muted">out ' + amNum('g.price1_out', c['g.price1_out'], 64) + '</label></div><div class="fbar">'
      + '<label class="muted">Backup model <input class="btn sm" style="width:300px" data-amk="g.model2" value="' + e(c['g.model2']) + '"></label>'
      + '<label class="muted">in ' + amNum('g.price2_in', c['g.price2_in'], 64) + '</label><label class="muted">out ' + amNum('g.price2_out', c['g.price2_out'], 64) + '</label></div><div class="fbar">'
      + '<label class="muted">Spend cap per day US$ ' + amNum('g.cap_day', c['g.cap_day'], 64) + '</label><label class="muted">per month US$ ' + amNum('g.cap_month', c['g.cap_month'], 64) + '</label>'
      + '<span class="muted">When a cap is reached, new text goes to a person instead of the AI. Today: ' + usd(d.spend.day) + ', this month: ' + usd(d.spend.month) + '.</span></div></div>';
    h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Abuse rules and housekeeping</h3></div><div class="fbar">'
      + '<label class="muted">Pause automatically after ' + amNum('g.strikes', c['g.strikes'], 54) + ' strikes</label><label class="muted">within ' + amNum('g.strike_hours', c['g.strike_hours'], 54) + ' hours</label>'
      + '<label class="muted">for ' + amNum('g.block_minutes', c['g.block_minutes'], 70) + ' minutes</label></div><div class="fbar">'
      + '<label class="muted">Keep the log for ' + amNum('g.retention_days', c['g.retention_days'], 60) + ' days</label><label class="muted">Reuse a decision for the same text for ' + amNum('g.cache_hours', c['g.cache_hours'], 54) + ' hours (0 = never)</label>'
      + '<label class="muted">AI time limit ' + amNum('g.timeout', c['g.timeout'], 50) + ' s</label></div></div>';
    h += '<div class="btnrow"><button class="btn pri" id="amSave">Save settings</button><span class="muted">Changes apply to the next submission.</span></div>';
    return h;
  }
  function amMemberCard(uid) {
    return '<div class="card" style="margin-bottom:14px" id="amMem"><div class="card-h"><h3>AI moderation</h3><span>pause comments, reviews, AI tools and more for this member</span></div><div class="muted">Loading...</div></div>';
  }
  function amMemberFill(uid, uname) {
    var box = document.getElementById('amMem'); if (!box) return;
    api('aimod_blocks', { uid: uid }).then(function (d) {
      var act = d.rows.filter(function (r) { return Number(r.active); });
      var h = '<div class="card-h"><h3>AI moderation</h3><span>pausing works at once and the member gets a notice on any open page</span></div>';
      h += act.length ? act.map(function (r) { return '<div class="banner bad"><div><b>Paused: ' + e(d.scopes[r.scope] || r.scope) + '</b><span>' + (r.until_at ? 'until ' + e(r.until_at) : 'until you lift it') + (r.reason ? '. ' + e(r.reason) : '') + '</span></div><button class="btn sm" data-amunblock="' + r.id + '">Lift</button></div>'; }).join('') : '<p class="muted" style="margin:0 0 10px">Nothing is paused for this member.</p>';
      h += '<div class="fbar"><select id="amScope">' + Object.keys(d.scopes).map(function (k) { return '<option value="' + e(k) + '">' + e(d.scopes[k]) + '</option>'; }).join('') + '</select>'
        + '<select id="amMins"><option value="60">1 hour</option><option value="1440" selected>24 hours</option><option value="10080">7 days</option><option value="43200">30 days</option><option value="0">Until I lift it</option></select>'
        + '<input id="amWhy" class="grow" placeholder="Reason (only admins see it)"><input id="amWho" type="hidden" value="' + e(uid) + '"><button class="btn sm danger" id="amPause" data-amhere="1">Pause</button></div>';
      h += '<div class="muted">Last 30 days: ' + ((d.member || []).length ? d.member.map(function (m) { return e(m.feature.replace('_', ' ')) + ' ' + n(m.n) + ' (' + n(m.flagged) + ' flagged, ' + n(m.tokens) + ' tokens)'; }).join(' &middot; ') : 'no checks') + '. <a href="#aimod" data-amuser="' + e(uname) + '">See all decisions</a></div>';
      box.innerHTML = h;
    }).catch(function () { box.innerHTML = '<div class="muted">Could not load.</div>'; });
  }

  /* ---------------------------------------------------------- clicks */
  function applyFilter(str) {
    var p = new URLSearchParams(str); logF = { event: '', q: '', ip: '', country: '', auto: '', uid: '', device: '', page: 1 };
    p.forEach(function (v, k) { logF[k] = v; });
  }
  function act(promise, okMsg, again) {
    promise.then(function () { toast(okMsg); (again || route)(); }).catch(function (x) { toast(x.message, true); });
  }
  view.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-f],[data-blockip],[data-blockdev],[data-blockacct],[data-unblock],[data-signout],[data-lcmd],[data-cmdmore],[data-rmdev],[data-seen],[data-mail],[data-amuser],button,tr.evr');
    if (!t) return;
    if (t.matches('tr.evr')) { var nx = t.nextElementSibling; if (nx) nx.hidden = !nx.hidden; return; }
    if (t.dataset.altsave) { var as = t.dataset.altsave.split('|'); var ai = document.getElementById((as[0] === 'pfp' ? 'ap' : 'ab') + as[1]); act(post('alt_save', { user_id: Number(as[1]), kind: as[0], alt: ai ? ai.value : '' }), 'Saved', alts); return; }
    if (t.dataset.altgen) { t.disabled = true; t.textContent = 'Working...'; post('alt_gen', { user_id: Number(t.dataset.altgen) }).then(function () { toast('Generated'); alts(); }).catch(function (x) { toast(x.message, true); t.disabled = false; t.textContent = 'Generate with AI'; }); return; }
    if (t.dataset && t.dataset.mail) { ev.preventDefault(); mailOpen(t.dataset.mail); return; }
    if (t.id === 'mailGo') { mailQ.q = document.getElementById('mailSearch').value; emails(); return; }
    if (t.dataset.lf) { linkQ.f = t.dataset.lf; linkQ.o = 0; links(); return; }
    if (t.id === 'lnkGo' || t.id === 'lnkPrev' || t.id === 'lnkNext') { linkQ.q = document.getElementById('lnkSearch').value; linkQ.o = t.id === 'lnkGo' ? 0 : Math.max(0, linkQ.o + (t.id === 'lnkNext' ? 60 : -60)); links(); return; }
    if (t.id === 'lnkAll') { if (!confirm('Mark every link shown here as verified? They will not be checked again.')) return; var ids = Array.prototype.map.call(view.querySelectorAll('[data-lact^="verify|"]'), function (b) { return Number(b.dataset.lact.split('|')[1]); }); t.disabled = true; ids.reduce(function (p, id) { return p.then(function () { return post('link_act', { id: id, do: 'verify' }); }); }, Promise.resolve()).then(function () { toast(ids.length + ' marked as verified'); links(); }).catch(function (x) { toast(x.message, true); links(); }); return; }
    if (t.dataset.lact) { var la = t.dataset.lact.split('|'), body = { id: Number(la[1]), do: la[0] }; if (la[0] === 'edit') body.url = document.getElementById('lu' + la[1]).value; act(post('link_act', body), la[0] === 'verify' ? 'Marked as verified' : la[0] === 'edit' ? 'Address saved' : 'Done', links); return; }
    if (t.dataset.domrev) { if (!confirm('Remove the Verified Domain badge from this member?')) return; act(post('domain_revoke', { id: Number(t.dataset.domrev) }), 'Revoked', domains); return; }
    if (t.dataset.impset) { var im = t.dataset.impset.split('|'); act(post('imp_set', { id: Number(im[0]), status: im[1] }), 'Saved', imps); return; }
    if (t.dataset.recov) { var rc = t.dataset.recov.split('|'); var rnote = prompt('Note (optional)', ''); if (rnote === null) return; act(post('recov_set', { id: Number(rc[0]), status: rc[1], note: rnote }), 'Saved', recov); return; }
    if (t.id === 'altGo' || t.id === 'altPrev' || t.id === 'altNext') { altQ.f = document.getElementById('altF').value; altQ.s = document.getElementById('altS').value; altQ.q = document.getElementById('altSearch').value; altQ.o = t.id === 'altGo' ? 0 : Math.max(0, altQ.o + (t.id === 'altNext' ? 50 : -50)); alts(); return; }
    if (t.dataset.f) { applyFilter(t.dataset.f); if (location.hash !== '#events') location.hash = '#events'; else route(); ev.preventDefault(); return; }
    if (t.dataset.blockip) { var hrs = prompt('Block ' + t.dataset.blockip + ' for how many hours? (0 = until you lift it)', '0'); if (hrs === null) return; act(post('block', { kind: 'ip', value: t.dataset.blockip, hours: Number(hrs) || 0 }), 'IP blocked'); return; }
    if (t.dataset.blockdev) { if (!confirm('Block this device everywhere?')) return; act(post('block', { kind: 'device', value: t.dataset.blockdev, hours: 0 }), 'Device blocked'); return; }
    if (t.dataset.blockacct) { if (!confirm('Block all sign-in to this account until you lift it? The owner will not be able to get in.')) return; act(post('block', { kind: 'acct', value: t.dataset.blockacct, hours: 0, note: 'from member page' }), 'Sign-in blocked'); return; }
    if (t.dataset.unblock) { act(post('unblock', { id: Number(t.dataset.unblock) }), 'Unblocked'); return; }
    if (t.dataset.cmdmore) { var ck = t.dataset.cmdmore; cmdShown[ck] = Math.max(3, cmdShown[ck] || 3) + 10; liveTick(); return; }
    if (t.dataset.lcmd) {
      var lk = t.dataset.lcmd, lm = '';
      if (lk === 'notice') { lm = prompt('Write the notice. The member sees it in a window on any page they have open.', ''); if (!lm || !lm.trim()) return; }
      else if (lk === 'banner') { lm = prompt('Write the banner text. It shows at the bottom of the page for a few seconds.', ''); if (!lm || !lm.trim()) return; }
      else if (lk === 'goto') { lm = prompt('Which page of the site? For example /pricing or /user/settings/security', '/'); if (!lm || !lm.trim()) return; }
      else if (lk === 'refresh') { if (!confirm('Refresh the page the member has open now? Unsaved work on that page is lost.')) return; }
      else if (lk === 'hardrefresh') { if (!confirm('Hard refresh: clear the saved copies of the site in their browser and reload the open page? Unsaved work on that page is lost.')) return; }
      else if (lk === 'clearsite') { if (!confirm('Clear the site data in their browser (saved copies, local and session storage, local databases) and reload? They stay signed in, but local choices like the cookie banner and saved drafts are lost.')) return; }
      act(post('live_cmd', { id: Number(t.dataset.uid), kind: lk, msg: lm || '' }), 'Sent. Watch the status below', function () { liveTick(); });
      return;
    }
    if (t.dataset.signout) { if (!confirm('Sign this member out of every device?')) return; act(post('signout_user', { id: Number(t.dataset.signout) }), 'Sign-out sent. Watch the status below'); return; }
    if (t.dataset.rmdev) { act(post('remove_device', { id: Number(t.dataset.rmdev) }), 'Device forgotten'); return; }
    if (t.dataset.seen) { act(post('seen', { id: Number(t.dataset.seen) }), 'Marked as seen'); return; }
    if (t.dataset.rep) { var rn = ''; if (t.dataset.st === 'done') { rn = prompt('Note for the record (optional)', ''); if (rn === null) return; } act(post('report_set', { id: Number(t.dataset.rep), status: t.dataset.st, note: rn || '' }), 'Saved', reports); return; }
    if (t.dataset.ruleadd) { var rk = t.dataset.ruleadd; act(post('rule_add', { kind: rk, value: document.getElementById('rv_' + rk).value, note: document.getElementById('rn_' + rk).value }), 'Saved', access); return; }
    if (t.dataset.quick) { var pq = t.dataset.quick.split('|'); if (!confirm('Stop sign-in from ' + pq[1] + ' on devices the account does not know? Known devices can still sign in.')) return; act(post('rule_add', { kind: pq[0], value: pq[1], note: 'added from the country table' }), 'Saved', access); return; }
    if (t.dataset.ruledel) { act(post('rule_del', { id: Number(t.dataset.ruledel) }), 'Removed', route); return; }
    if (t.dataset.watchadd) { act(post('rule_add', { kind: 'watch', value: t.dataset.watchadd, note: 'from member page' }), 'Member is on the watch list', route); return; }
    if (t.dataset.amtab) { amQ.tab = t.dataset.amtab; amQ.page = 1; aimod(); return; }
    if (t.dataset.amcont) { var ac = t.dataset.amcont.split('|'); if (ac[2] !== 'restore' && !confirm((ac[2] === 'delete' ? 'Delete' : 'Take down') + ' this ' + ac[0] + '? You can restore it from this list.')) return; act(post('aimod_content', { type: ac[0], id: Number(ac[1]), do: ac[2] }), 'Done', aimod); return; }
    if (t.dataset.amlab) { var al = t.dataset.amlab.split('|'), anote = ''; if (al[1] !== 'agree') { anote = prompt('What was wrong? (optional)', ''); if (anote === null) return; } act(post('aimod_label', { id: Number(al[0]), label: al[1], note: anote }), 'Saved', aimod); return; }
    if (t.dataset.ampause) { var ap = t.dataset.ampause.split('|'); amQ.tab = 'pauses'; amQ.who = ap[1] || ap[0]; if (location.hash !== '#aimod') location.hash = '#aimod'; else aimod(); return; }
    if (t.dataset.amunblock) { act(post('aimod_unblock', { id: Number(t.dataset.amunblock) }), 'Lifted', function () { if (cur === 'aimod') aimod(); else if (liveUser) amMemberFill(liveUser.id, liveUser.username); }); return; }
    if (t.dataset.amheld) { var ah = t.dataset.amheld.split('|'); if (ah[1] === 'reject' && !confirm('Reject this bio? The member keeps their current bio.')) return; act(post('aimod_held_do', { id: Number(ah[0]), do: ah[1] }), ah[1] === 'approve' ? 'Bio published' : 'Rejected', aimod); return; }
    if (t.dataset.amuser !== undefined) { ev.preventDefault(); amQ.tab = 'log'; amQ.user = t.dataset.amuser; amQ.page = 1; if (location.hash !== '#aimod') location.hash = '#aimod'; else aimod(); return; }
    switch (t.id) {
      case 'amGo': amQ.user = document.getElementById('amUser').value.trim(); amQ.feature = document.getElementById('amFeature').value; amQ.verdict = document.getElementById('amVerdict').value; amQ.source = document.getElementById('amSource').value; amQ.page = 1; aimod(); break;
      case 'amPrev': amQ.page = Math.max(1, amQ.page - 1); aimod(); break;
      case 'amNext': amQ.page += 1; aimod(); break;
      case 'amSave': { var sv = {}; [].forEach.call(view.querySelectorAll('[data-amk]'), function (i) { sv[i.getAttribute('data-amk')] = i.value; }); act(post('aimod_set', { settings: sv }), 'Saved. It applies to the next submission.', aimod); break; }
      case 'amPause': {
        var who = document.getElementById('amWho').value.trim(); if (!who) { toast('Enter a username or member id first.', true); break; }
        var mins = Number(document.getElementById('amMins').value), sc = document.getElementById('amScope').value;
        if (!confirm('Pause ' + sc + ' for this member' + (mins ? '' : ' until you lift it') + '? They get a notice right away.')) break;
        act(post('aimod_block', { user: who, scope: sc, minutes: mins, reason: document.getElementById('amWhy').value }), 'Paused. The member was told.', function () { if (cur === 'aimod') aimod(); else if (liveUser) amMemberFill(liveUser.id, liveUser.username); });
        break;
      }
      case 'seenAll': act(post('seen', { all: true }), 'All marked as seen'); break;
      case 'fGo': logF.event = document.getElementById('fEvent').value; logF.q = document.getElementById('fQ').value.trim(); logF.country = document.getElementById('fCountry').value.trim(); logF.auto = document.getElementById('fAuto').checked ? '1' : ''; logF.page = 1; events(); break;
      case 'fClear': applyFilter(''); events(); break;
      case 'pPrev': logF.page = Math.max(1, logF.page - 1); events(); break;
      case 'pNext': logF.page += 1; events(); break;
      case 'uGo': usrF.q = document.getElementById('uQ').value.trim(); usrF.sort = document.getElementById('uSort').value; usrF.page = 1; users(); break;
      case 'upPrev': usrF.page = Math.max(1, usrF.page - 1); users(); break;
      case 'upNext': usrF.page += 1; users(); break;
      case 'bGo': act(post('block', { kind: document.getElementById('bKind').value, value: document.getElementById('bVal').value, hours: Number(document.getElementById('bHours').value) || 0, note: document.getElementById('bNote').value }), 'Blocked'); break;
    }
  });
  view.addEventListener('change', function (ev) { if (ev.target.id === 'allBlocks') { showAllBlocks = ev.target.checked; blocks(); } });
  view.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter') return;
    if (ev.target.id === 'fQ' || ev.target.id === 'fCountry') document.getElementById('fGo').click();
    if (ev.target.id === 'uQ') document.getElementById('uGo').click();
  });

  buildNav();
  route();
  api('alerts').then(function (d) { buildNav(d.unseen); }).catch(function () {});
})();
