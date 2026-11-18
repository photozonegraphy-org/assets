/*! img_analytics_admin.js v1.0 - admin image analytics UI (host on https://cdn.photozonegraphy.com/js/img_analytics_admin.js) */
(function () {
  'use strict';
  var CFG = window.IMGA || {}, VIEW = document.getElementById('view'), TABS = document.getElementById('tabs');
  var S = { tab: 'overview', sort: 'views', imageQ: '', visitor: '', topItems: [], topOff: 0 };
  var NF = new Intl.NumberFormat('en-US');

  /* ------------------------------------------------------------------------------------------ helpers */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return NF.format(+v || 0); }
  function pct(v) { return v == null ? '-' : v + '%'; }
  function sec(v) { return v == null ? '-' : (v >= 60 ? Math.floor(v / 60) + 'm ' + Math.round(v % 60) + 's' : v + 's'); }
  /* the public abbreviation (same rule as img_track.js / img_track_fmt in PHP): rounds down, 1259 -> 1.25k, 52823 -> 52.8k */
  function fmtPub(v) {
    v = Math.floor(Math.max(0, +v || 0)); if (v < 1000) return String(v);
    var U = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
    for (var i = 0; i < U.length; i++) {
      var u = U[i][0]; if (v < u) continue;
      var whole = Math.floor(v / u), dec = whole < 10 ? 2 : (whole < 100 ? 1 : 0), p = Math.pow(10, dec), sc = Math.floor(v * p / u), s = String(Math.floor(sc / p));
      if (dec) { var f = String(sc % p); while (f.length < dec) f = '0' + f; f = f.replace(/0+$/, ''); if (f) s += '.' + f; }
      return s + U[i][1];
    }
    return String(v);
  }
  function $(id) { return document.getElementById(id); }
  function params(extra) {
    var q = new URLSearchParams(extra || {});
    var d = $('days').value;
    if (d === 'custom') { if ($('dFrom').value && $('dTo').value) { q.set('from', $('dFrom').value); q.set('to', $('dTo').value); } }
    else q.set('days', d);
    var e = $('ent').value; if (e !== 'all') q.set('ent', e);
    return q;
  }
  function get(a, extra) {
    return fetch('?a=' + a + '&' + params(extra).toString(), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); });
  }
  function post(data) {
    var b = new URLSearchParams(data); b.set('csrf', CFG.csrf);
    return fetch('', { method: 'POST', credentials: 'same-origin', body: b }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); });
  }
  function loading() { VIEW.innerHTML = '<div class="ia-load">Loading&hellip;</div>'; }
  function fail(e) { VIEW.innerHTML = '<div class="ia-err">' + esc(e.message || e) + '</div>'; }

  /* ------------------------------------------------------------------------------------------ pieces */
  function kpi(label, value, sub, tip) { return '<div class="ia-kpi"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><span>' + esc(label) + '</span><b>' + value + '</b><small>' + (sub || '') + '</small></div>'; }
  function kpis(t, shown) {
    return '<div class="ia-kpis">' +
      kpi('Impressions', n(t.imp_valid), 'total ' + n(t.imp_total) + ' &middot; qualified ' + n(t.imp_qual) + '<br>public shows <i>' + fmtPub(t.imp_valid) + '</i>', 'Valid = not a bot, not a repeat inside 30 minutes, quality score 40+. Qualified = valid + score 70+ + not the owner or team.') +
      kpi('Views', n(t.view_valid), 'total ' + n(t.view_total) + ' &middot; qualified ' + n(t.view_qual) + '<br>public shows <i>' + fmtPub(t.view_valid) + '</i>', 'Qualified views also need 3 seconds of active viewing.') +
      kpi('View rate', pct(t.ctr), 'views per 100 impressions') +
      kpi('Avg view time', sec(t.avg_s), 'active viewing only') +
      kpi('Interactions', n(t.act_n), pct(t.eng) + ' of views') +
      kpi('Flagged', pct(t.susp_pct), n(t.susp_n) + ' events not counted as valid') + '</div>';
  }
  function chart(tr) {
    var L = tr.labels || [], W = 860, H = 190, P = { l: 38, r: 8, t: 10, b: 22 };
    if (!L.length) return '';
    var max = 1, i; for (i = 0; i < L.length; i++) max = Math.max(max, tr.imp[i], tr.view[i]);
    var step = Math.pow(10, Math.floor(Math.log10(max))); max = Math.ceil(max / step) * step;
    var bw = (W - P.l - P.r) / L.length;
    function y(v) { return P.t + (H - P.t - P.b) * (1 - v / max); }
    function line(a, cls) { var d = ''; for (var k = 0; k < a.length; k++) d += (k ? 'L' : 'M') + (P.l + bw * (k + .5)).toFixed(1) + ' ' + y(a[k]).toFixed(1); return '<path class="' + cls + '" d="' + d + '"/>'; }
    var grid = '', g; for (g = 0; g <= 4; g++) { var gv = max * g / 4; grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(gv) + '" y2="' + y(gv) + '"/><text x="' + (P.l - 6) + '" y="' + (y(gv) + 3) + '" text-anchor="end">' + fmtPub(gv) + '</text>'; }
    var xs = '', every = Math.ceil(L.length / 8); for (i = 0; i < L.length; i += every) xs += '<text x="' + (P.l + bw * (i + .5)) + '" y="' + (H - 6) + '" text-anchor="middle">' + L[i].slice(5) + '</text>';
    var hits = ''; for (i = 0; i < L.length; i++) hits += '<rect x="' + (P.l + bw * i) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"><title>' + L[i] + ' | impressions ' + n(tr.imp[i]) + ' | views ' + n(tr.view[i]) + ' | flagged ' + n(tr.susp[i]) + '</title></rect>';
    return '<div class="ia-card"><h3>Trend <span class="ia-leg"><i class="a"></i>Impressions <i class="b"></i>Views (valid)</span></h3><svg class="ia-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Daily impressions and views">' + '<g class="grid">' + grid + '</g><g class="x">' + xs + '</g>' + line(tr.imp, 'la') + line(tr.view, 'lb') + hits + '</svg></div>';
  }
  function table(head, rows, cls) {
    if (!rows.length) return '<div class="ia-empty">Nothing yet for this period.</div>';
    return '<div class="ia-tw"><table class="ia-t ' + (cls || '') + '"><thead><tr>' + head.map(function (h) { return '<th' + (h[1] ? ' class="r"' : '') + '>' + esc(h[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  var DIMN = { country: 'Country', dev: 'Device', browser: 'Browser', os: 'Operating system', channel: 'Channel', src: 'Discovery source', vis: 'New vs returning', ref: 'Referrer', nav: 'How views started', act: 'Interactions' };
  function dims(d) {
    var out = '';
    Object.keys(DIMN).forEach(function (k) {
      var rows = (d[k] || []).map(function (r) { return '<tr><td>' + esc(r.val) + '</td><td class="r">' + n(r.imp) + '</td><td class="r">' + n(r.view) + '</td>' + (k === 'act' ? '<td class="r">' + n(r.act) + '</td>' : '') + '</tr>'; });
      var head = k === 'act' ? [['', 0], ['Imp', 1], ['Views', 1], ['Count', 1]] : [['', 0], ['Impressions', 1], ['Views', 1]];
      if (k === 'nav') head = [['', 0], ['Imp', 1], ['Views', 1]];
      out += '<div class="ia-card"><h3>' + DIMN[k] + '</h3>' + table(head, rows, 'sm') + '</div>';
    });
    return '<div class="ia-grid">' + out + '</div>';
  }
  function surfaces(rows) {
    return '<div class="ia-card"><h3>Where images were shown</h3>' + table([['Surface', 0], ['Image', 0], ['Impressions', 1], ['Views', 1], ['Avg view time', 1]], rows.map(function (r) {
      return '<tr><td>' + esc(r.surface || '(none)') + '</td><td>' + esc(r.variant) + '</td><td class="r">' + n(r.imp_valid) + '</td><td class="r">' + n(r.view_valid) + '</td><td class="r">' + (+r.dur_n ? sec(Math.round(r.dur_ms / r.dur_n / 100) / 10) : '-') + '</td></tr>';
    }), 'sm') + '<p class="ia-note">thumb = list thumbnail, main = full image.</p></div>';
  }
  function csvLink(type, q) { return '?a=csv&type=' + type + '&' + params(q ? { q: q } : {}).toString(); }
  function thumb(info) { return info && info.thumb ? '<img class="ia-th" loading="lazy" referrerpolicy="no-referrer" src="' + esc(info.thumb) + '" alt="">' : '<span class="ia-th none"></span>'; }
  function imgLabel(it) {
    var i = it.info || {};
    return '<div class="ia-il">' + thumb(i) + '<div><a href="#image=' + it.id + (it.ent ? '&e=' + it.ent : '') + '" data-open="' + (it.ent ? 'j:' : '') + it.id + '">' + esc(i.title || ('Image #' + it.id)) + '</a><small>' + (CFG.ents && CFG.ents[it.ent] ? esc(CFG.ents[it.ent]) + ' ' : '') + '#' + it.id + (i.code ? ' &middot; ' + esc(i.code) : '') + (i.status && i.status !== 'approved' ? ' &middot; ' + esc(i.status) : '') + '</small></div></div>';
  }

  /* -------------------------------------------------------------------------------------------- tabs */
  function overview() {
    loading();
    get('overview').then(function (d) {
      var t = d.totals;
      VIEW.innerHTML = '<div class="ia-bar"><span>' + esc(d.win.from) + ' to ' + esc(d.win.to) + '</span><a class="ia-btn" href="' + csvLink('daily') + '">Download CSV</a></div>' + kpis(t) +
        (d.pending ? '<p class="ia-note">' + n(d.pending) + ' recent events are waiting to be counted (they are counted a few minutes after they happen). ' + n(d.raw_rows) + ' raw events stored.</p>' : '') +
        chart(d.trend) + surfaces(d.surfaces) + dims(d.dims);
    }).catch(fail);
  }
  function images(more) {
    if (!more) { S.topItems = []; S.topOff = 0; loading(); }
    get('top', { sort: S.sort, off: S.topOff }).then(function (d) {
      S.topItems = S.topItems.concat(d.items); S.topOff += d.items.length;
      var opts = [['views', 'Most views'], ['imps', 'Most impressions'], ['ctr', 'Best view rate (20+ impressions)'], ['dur', 'Longest view time (3+ views)'], ['qual', 'Most qualified views'], ['susp', 'Most flagged']];
      var rows = S.topItems.map(function (it, i) {
        return '<tr><td class="r mut">' + (i + 1) + '</td><td>' + imgLabel(it) + '</td><td class="r">' + n(it.imp_valid) + '<small>' + n(it.imp_total) + ' total</small></td><td class="r">' + n(it.view_valid) + '<small>' + n(it.view_qual) + ' qualified</small></td><td class="r">' + pct(it.ctr) + '</td><td class="r">' + sec(it.avg_s) + '</td><td class="r">' + n(it.act_n) + '</td><td class="r' + (it.susp_pct >= 30 ? ' warn' : '') + '">' + pct(it.susp_pct) + '</td></tr>';
      });
      VIEW.innerHTML = '<div class="ia-bar"><select id="sortSel">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === S.sort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><a class="ia-btn" href="' + csvLink('top') + '">Download CSV (top 5000)</a></div>' +
        table([['#', 1], ['Image', 0], ['Impressions', 1], ['Views', 1], ['View rate', 1], ['Avg time', 1], ['Actions', 1], ['Flagged', 1]], rows, 'top') + (d.more ? '<div class="ia-more"><button class="ia-btn" id="moreBtn" type="button">Show more</button></div>' : '');
      $('sortSel').onchange = function () { S.sort = this.value; images(false); };
      if ($('moreBtn')) $('moreBtn').onclick = function () { images(true); };
    }).catch(fail);
  }
  function imageTab() {
    VIEW.innerHTML = '<form class="ia-bar" id="imgForm"><input id="imgQ" type="search" placeholder="Image id, short code, /gallery/CODE link, image URL, or j:12 for a juror image" value="' + esc(S.imageQ) + '" autocomplete="off"><button class="ia-btn pri" type="submit">Show</button></form><div id="imgOut"></div>';
    $('imgForm').onsubmit = function (e) { e.preventDefault(); S.imageQ = $('imgQ').value.trim(); loadImage(); };
    if (S.imageQ) loadImage();
  }
  function loadImage() {
    var out = $('imgOut'); out.innerHTML = '<div class="ia-load">Loading&hellip;</div>';
    get('image', { q: S.imageQ }).then(function (d) {
      var i = d.info || {}, w = d.sums, L = d.life;
      var nav = function (list) { return list.length ? table([['Image', 0], ['Views', 1]], list.map(function (r) { return '<tr><td><a href="#image=' + r.id + '" data-open="' + r.id + '">' + esc(r.title || ('#' + r.id)) + '</a></td><td class="r">' + n(r.n) + '</td></tr>'; }), 'sm') : '<div class="ia-empty">No data yet.</div>'; };
      out.innerHTML = '<div class="ia-card head"><div class="ia-il big">' + thumb(i) + '<div><b>' + esc(i.title || ('Image #' + d.id)) + '</b><small>' + (CFG.ents[d.ent] || '') + ' #' + d.id + (i.code ? ' &middot; ' + esc(i.code) : '') + (i.status ? ' &middot; ' + esc(i.status) : '') + (i.owner ? ' &middot; owner user #' + i.owner : '') + '</small></div></div><a class="ia-btn" href="' + csvLink('image', S.imageQ) + '">Download CSV</a></div>' +
        '<h4 class="ia-h">Selected period <small>' + esc(d.win.from) + ' to ' + esc(d.win.to) + '</small></h4>' + kpis(w) +
        '<h4 class="ia-h">Lifetime <small>since tracking started</small></h4>' + kpis(L) +
        '<p class="ia-note">Unique visitors in the last ' + d.uniq.days + ' days: <b>' + n(d.uniq.imp) + '</b> saw it in a list, <b>' + n(d.uniq.view) + '</b> opened it (valid events only).</p>' +
        chart(d.trend) + surfaces(d.surfaces) +
        '<div class="ia-grid"><div class="ia-card"><h3>Viewed right after</h3>' + nav(d.came_from) + '</div><div class="ia-card"><h3>Visitors went on to</h3>' + nav(d.went_to) + '</div></div>' + dims(d.dims) +
        (d.flags.length ? '<div class="ia-card"><h3>Fraud findings</h3>' + flagTable(d.flags, false) + '</div>' : '') +
        '<div class="ia-card"><h3>Latest 40 events</h3>' + eventsTable(d.events) + '</div>';
    }).catch(function (e) { out.innerHTML = '<div class="ia-err">' + esc(e.message) + '</div>'; });
  }
  var KIND = { 1: 'impression', 2: 'view', 3: 'interaction' };
  function eventsTable(ev) {
    return table([['Time (BD)', 0], ['Type', 0], ['Image', 0], ['Where', 0], ['Time on image', 1], ['Score', 1], ['Visitor', 0], ['Notes', 0]], ev.map(function (r) {
      var bad = (+r.is_bot || +r.is_dup || r.score < 40);
      return '<tr class="' + (bad ? 'bad' : '') + '"><td>' + esc(r.time) + '</td><td>' + (KIND[r.kind] || r.kind) + (r.act ? ' (' + esc(r.act) + ')' : '') + '</td><td>' + esc(r.variant) + '</td><td>' + esc([r.surface, r.src, r.nav].filter(Boolean).join(' / ')) + '</td><td class="r">' + (+r.kind === 2 ? sec(Math.round(r.dur_ms / 100) / 10) : '-') + '</td><td class="r">' + r.score + '</td><td><a href="#visitor=' + esc(r.pid) + '" data-visitor="' + esc(r.pid) + '">' + esc(r.pid) + '</a> <small>' + esc((r.country || '') + ' ' + (r.dev_type || '') + ' ' + (r.browser || '')) + '</small></td><td>' + (+r.is_bot ? 'bot ' : '') + (+r.is_dup ? 'repeat ' : '') + (+r.is_owner ? 'owner ' : '') + (+r.is_int ? 'team ' : '') + esc(r.flags || '') + '</td></tr>';
    }), 'sm');
  }
  var FLAGWHY = {
    bot: 'Known bot or automation (browser signals, user agent, data-center network)', susp_ua: 'Suspicious browser signals (not clearly a bot)', burst: 'Far too many events per minute from one visitor',
    no_input: 'Image opened with no real mouse, touch or keyboard activity', dup: 'Same person, same image, inside the 30 minute window (counted in total, not in valid)', owner: 'The photographer looking at their own image',
    team: 'Admin or team traffic', ip_cluster: 'Many different visitors viewing one image from one network address', view_burst: 'One visitor opened dozens of images within 10 minutes', same_dur: 'Many visitors with an identical viewing time (scripted)'
  };
  function flagTable(fl, withImg) {
    return table([['When', 0], ['What', 0], ['Severity', 1], ['Events', 1], ['Detail', 0], ['Status', 0]], fl.map(function (f) {
      return '<tr><td>' + esc(f.time) + '</td><td>' + esc(f.kind) + (withImg && f.image_id > 0 ? '<br><a href="#image=' + f.image_id + '" data-open="' + (f.ent ? 'j:' : '') + f.image_id + '">' + esc(f.title || '#' + f.image_id) + '</a>' : '') + '</td><td class="r">' + ['', 'low', 'medium', 'high'][f.severity] + '</td><td class="r">' + n(f.ev_count) + '</td><td>' + esc(f.detail) + (f.ip_h ? ' <small>ip ' + esc(f.ip_h.slice(0, 8)) + '</small>' : '') + '</td><td><select data-flag="' + f.id + '">' + ['open', 'reviewed', 'dismissed'].map(function (s) { return '<option' + (s === f.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td></tr>';
    }), 'sm');
  }
  function fraud() {
    loading();
    get('fraud').then(function (d) {
      var s = d.sum || {}, tot = +s.total || 0, bands = ['0-19', '20-39', '40-59', '60-79', '80-100'], bmax = 1, bm = {};
      (d.bands || []).forEach(function (b) { bm[b.b] = +b.n; bmax = Math.max(bmax, +b.n); });
      var codes = Object.keys(d.codes || {});
      VIEW.innerHTML = '<p class="ia-note">Last 7 days. Nothing here is deleted: suspicious events are kept, marked, and simply not counted as valid.</p><div class="ia-kpis">' +
        kpi('Events received', n(tot), 'all kinds') + kpi('Bots', n(s.bots), tot ? Math.round(s.bots / tot * 1000) / 10 + '%' : '') + kpi('Repeats', n(s.dups), 'inside 30 min window') +
        kpi('Low quality', n(s.low), 'score under 40') + kpi('Owner views', n(s.owner), 'excluded from qualified') + kpi('Team traffic', n(s.team), 'excluded from qualified') + '</div>' +
        '<div class="ia-grid"><div class="ia-card"><h3>Quality score (people only)</h3>' + bands.map(function (b, i) { var v = bm[i] || 0; return '<div class="ia-bandrow"><span>' + b + '</span><div><i class="s' + i + '" style="width:' + Math.round(v / bmax * 100) + '%"></i></div><b>' + n(v) + '</b></div>'; }).join('') + '<p class="ia-note">40+ = valid, 70+ = can be qualified.</p></div>' +
        '<div class="ia-card"><h3>Why events lost points</h3>' + (codes.length ? table([['Reason', 0], ['Events', 1]], codes.map(function (k) { return '<tr><td><b>' + esc(k) + '</b><small>' + esc(FLAGWHY[k] || '') + '</small></td><td class="r">' + n(d.codes[k]) + '</td></tr>'; }), 'sm') : '<div class="ia-empty">No flagged events.</div>') + '</div></div>' +
        '<div class="ia-card"><h3>Findings to review</h3>' + (d.flags.length ? flagTable(d.flags, true) : '<div class="ia-empty">No findings. The fraud scan runs with every cron tick.</div>') + '</div>' +
        '<div class="ia-card"><h3>Busiest networks, last 24 hours</h3>' + table([['Network (hashed)', 0], ['People', 1], ['Events', 1], ['Views', 1], ['Lowest score', 1]], d.ips.map(function (r) { return '<tr><td><code>' + esc(r.ip_h.slice(0, 10)) + '</code></td><td class="r">' + n(r.people) + '</td><td class="r">' + n(r.events) + '</td><td class="r">' + n(r.views) + '</td><td class="r">' + r.min_score + '</td></tr>'; }), 'sm') + '<p class="ia-note">Many people on one address is normal for schools, offices and mobile carriers; it only matters when they all open the same image. VPNs are not penalised.</p></div>';
      VIEW.querySelectorAll('select[data-flag]').forEach(function (sel) { sel.onchange = function () { post({ do: 'flag', id: sel.getAttribute('data-flag'), status: sel.value }).catch(function (e) { alert(e.message); }); }; });
    }).catch(fail);
  }
  function visitorTab() {
    VIEW.innerHTML = '<form class="ia-bar" id="vForm"><input id="vQ" type="search" placeholder="Visitor id (first 8 or more characters, shown in the event lists)" value="' + esc(S.visitor) + '" autocomplete="off"><button class="ia-btn pri" type="submit">Show</button></form><div id="vOut"></div>';
    $('vForm').onsubmit = function (e) { e.preventDefault(); S.visitor = $('vQ').value.trim(); loadVisitor(); };
    if (S.visitor) loadVisitor();
  }
  function loadVisitor() {
    var out = $('vOut'); out.innerHTML = '<div class="ia-load">Loading&hellip;</div>';
    get('visitor', { pid: S.visitor }).then(function (d) {
      out.innerHTML = '<div class="ia-card"><h3>Devices linked to this person</h3>' + (d.devices.length ? table([['Device id', 0], ['Person id', 0], ['Link', 0], ['Confidence', 1], ['First seen', 0], ['Last seen', 0], ['Country', 0], ['Device', 0], ['Images seen', 1], ['Views', 1], ['Flagged', 1], ['Bot score', 1]], d.devices.map(function (r) {
        return '<tr><td><code>' + esc(r.did.slice(0, 10)) + '</code></td><td><code>' + esc(r.pid.slice(0, 10)) + '</code></td><td>' + esc(r.link_basis || '') + '</td><td class="r">' + r.conf + '%</td><td>' + esc(r.first) + '</td><td>' + esc(r.last) + '</td><td>' + esc(r.country || '') + '</td><td>' + esc(r.dev_type + ' ' + r.browser + ' ' + r.os) + '</td><td class="r">' + n(r.imps) + '</td><td class="r">' + n(r.views) + '</td><td class="r">' + n(r.susp) + '</td><td class="r">' + r.bot_score + '</td></tr>';
      }), 'sm') : '<div class="ia-empty">No visitor found.</div>') + '<p class="ia-note">Confidence: 100 = this device id; 95 = same signed-in account; 75 = same network + same device details as one earlier person; 30 = several different people share that network and device model, so they are kept apart.</p></div>' +
        (d.events.length ? '<div class="ia-card"><h3>Latest events of this person</h3>' + table([['Time (BD)', 0], ['Type', 0], ['Image', 0], ['Where', 0], ['Time', 1], ['Score', 1], ['Notes', 0]], d.events.map(function (r) { return '<tr><td>' + esc(r.time) + '</td><td>' + (KIND[r.kind] || r.kind) + '</td><td><a href="#image=' + r.image_id + '" data-open="' + (r.ent ? 'j:' : '') + r.image_id + '">#' + r.image_id + '</a> ' + esc(r.variant) + '</td><td>' + esc([r.surface, r.nav].filter(Boolean).join(' / ')) + '</td><td class="r">' + (+r.kind === 2 ? sec(Math.round(r.dur_ms / 100) / 10) : '-') + '</td><td class="r">' + r.score + '</td><td>' + esc(r.flags || '') + '</td></tr>'; }), 'sm') + '</div>' : '');
    }).catch(function (e) { out.innerHTML = '<div class="ia-err">' + esc(e.message) + '</div>'; });
  }
  function settings() {
    loading();
    get('settings').then(function (d) {
      var st = function (k, label) { var s = d.state[k]; return '<tr><td>' + label + '</td><td>' + (s ? esc(s.at) + ' <small>' + Math.round(s.ago / 60) + ' min ago</small>' : '<span class="warn">never</span>') + '</td></tr>'; };
      var copy = function (id, v) { return '<div class="ia-copy"><input id="' + id + '" readonly value="' + esc(v) + '"><button class="ia-btn" type="button" data-copy="' + id + '">Copy</button></div>'; };
      VIEW.innerHTML = '<div class="ia-grid"><div class="ia-card"><h3>Background jobs</h3><table class="ia-t sm"><tbody>' + st('last_scan', 'Fraud scan') + st('last_rollup', 'Rollup (counts)') + st('last_purge', 'Purge') +
        '<tr><td>Events waiting to be counted</td><td>' + n(d.waiting) + '</td></tr><tr><td>Raw events stored</td><td>' + n(d.total) + (d.oldest ? ' <small>oldest ' + esc(d.oldest) + '</small>' : '') + '</td></tr><tr><td>Last collector error</td><td>' + (d.last_err ? '<span class="warn">' + esc(d.last_err) + '</span>' : 'none') + '</td></tr></tbody></table>' +
        '<div class="ia-bar"><button class="ia-btn pri" type="button" data-run="all">Run everything now</button><button class="ia-btn" type="button" data-run="rollup">Rollup</button><button class="ia-btn" type="button" data-run="scan">Fraud scan</button><button class="ia-btn" type="button" data-run="purge">Purge</button></div><pre class="ia-pre" id="runOut" hidden></pre></div>' +
        '<div class="ia-card"><h3>Counting rules</h3><table class="ia-t sm"><tbody><tr><td>Repeat window</td><td>' + d.cfg.dedup_min + ' minutes</td></tr><tr><td>Counted into totals after</td><td>' + d.cfg.settle_min + ' minutes</td></tr><tr><td>Raw events kept</td><td>' + d.cfg.retention_days + ' days <small>counted events</small></td></tr><tr><td>Flagged events kept</td><td>' + d.cfg.flagged_hours + ' hours <small>never counted, then deleted</small></td></tr><tr><td>Valid needs score</td><td>' + d.cfg.valid_min + '+</td></tr><tr><td>Qualified needs score</td><td>' + d.cfg.qual_min + '+ and, for views, ' + d.cfg.qual_dur_s + ' s active time</td></tr></tbody></table></div></div>' +
        '<div class="ia-card"><h3>Cron: three ways, use any or all</h3>' +
        '<h5>1. Direct (hosting cron, command)</h5>' + copy('c1', d.cli) +
        '<h5>2. API key (hosting cron URL job / pinger)</h5>' + copy('c2', d.urls.key) + '<p class="ia-note">' + (d.key_in_secrets ? 'The key comes from <code>IMG_TRACK_CRON_KEY</code> in private_config/secrets.php.' : 'This key was generated automatically and is stored in the database. Add <code>define(\'IMG_TRACK_CRON_KEY\', \'...\');</code> to private_config/secrets.php to manage it yourself.') + (d.key_in_secrets ? '' : ' <button class="ia-btn" type="button" id="rotate">Generate a new key</button>') + '</p>' +
        '<h5>3. Browser / lazy (no key)</h5>' + copy('c3', d.urls.lazy) + '<p class="ia-note">Also runs by itself on about 1 in 30 batches that visitors send. It only does work that is due.</p>' +
        '<p class="ia-note">Suggested: one cron job every 5 minutes (way 1 or 2). Keep way 3 as a safety net.</p></div>' +
        '<div class="ia-card"><h3>Tables</h3>' + table([['Table', 0], ['Rows (approx.)', 1]], d.tables.map(function (t) { return '<tr><td><code>' + esc(t.n) + '</code></td><td class="r">' + n(t.r) + '</td></tr>'; }), 'sm') + '</div>';
      VIEW.querySelectorAll('[data-run]').forEach(function (b) { b.onclick = function () { b.disabled = true; var o = $('runOut'); o.hidden = false; o.textContent = 'Running...'; post({ do: 'run', job: b.getAttribute('data-run') }).then(function (r) { o.textContent = JSON.stringify(r.ran, null, 2); }).catch(function (e) { o.textContent = e.message; }).then(function () { b.disabled = false; }); }; });
      VIEW.querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function () { var i = $(b.getAttribute('data-copy')); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); }; });
      if ($('rotate')) $('rotate').onclick = function () { if (confirm('Existing cron jobs that use the old key will stop working until you update them. Continue?')) post({ do: 'rotate_key' }).then(settings).catch(function (e) { alert(e.message); }); };
    }).catch(fail);
  }

  /* ------------------------------------------------------------------------------------------ routing */
  var TAB = { overview: overview, images: function () { images(false); }, image: imageTab, fraud: fraud, visitor: visitorTab, settings: settings };
  function show(t) {
    S.tab = t;
    TABS.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    (TAB[t] || overview)();
  }
  TABS.onclick = function (e) { var b = e.target.closest('button[data-t]'); if (b) { history.replaceState(null, '', '#' + b.getAttribute('data-t')); show(b.getAttribute('data-t')); } };
  VIEW.addEventListener('click', function (e) {
    var a = e.target.closest('[data-open]'); if (a) { e.preventDefault(); S.imageQ = a.getAttribute('data-open'); history.replaceState(null, '', '#image=' + S.imageQ); show('image'); window.scrollTo(0, 0); return; }
    var v = e.target.closest('[data-visitor]'); if (v) { e.preventDefault(); S.visitor = v.getAttribute('data-visitor'); history.replaceState(null, '', '#visitor=' + S.visitor); show('visitor'); window.scrollTo(0, 0); }
  });
  (CFG.ents ? Object.keys(CFG.ents) : []).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = CFG.ents[k] + 's'; $('ent').appendChild(o); });
  $('days').onchange = function () { $('cust').hidden = this.value !== 'custom'; if (this.value !== 'custom') show(S.tab); };
  $('dFrom').max = $('dTo').max = CFG.today; $('dTo').value = CFG.today;
  $('dFrom').onchange = $('dTo').onchange = function () { if ($('dFrom').value && $('dTo').value) show(S.tab); };
  $('ent').onchange = function () { show(S.tab); };
  $('refresh').onclick = function () { show(S.tab); };

  var h = location.hash.replace(/^#/, ''), t0 = 'overview';
  if (/^image=/.test(h)) { S.imageQ = decodeURIComponent(h.slice(6).split('&')[0]); t0 = 'image'; }
  else if (/^visitor=/.test(h)) { S.visitor = decodeURIComponent(h.slice(8)); t0 = 'visitor'; }
  else if (TAB[h]) t0 = h;
  show(t0);
})();
