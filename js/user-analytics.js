/* user-analytics.js -> https://cdn.photozonegraphy.com/js/user-analytics.js   (user/analytics.php)
   Member analytics page, written from scratch. Charts are plain SVG: no chart library.
   Data comes from /user/analytics_api (summary, overview, images, photos, photo, content, reach, audience, schedule, where, geo, people, review, insights). */
(function () {
  'use strict';
  var B = window.PZA_BOOT || {};
  if (!B.loggedIn) return;

  var API = '/user/analytics_api';
  var COLORS = ['#2f6fed', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#dc2626', '#64748b'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var TABS = [['overview', 'Overview'], ['photos', 'Photographs'], ['audience', 'Audience'], ['reach', 'Reach'], ['content', 'Content'], ['review', 'Review times'], ['insights', 'Insights'], ['pages', 'Your pages']];
  var KEY = 'pzg_ana_v5';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { n = +n || 0; var a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M'; if (a >= 1e4) return (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K'; return n.toLocaleString('en-US'); };
  var full = function (n) { return (+n || 0).toLocaleString('en-US'); };
  var pct = function (a, b) { return b > 0 ? Math.round((a - b) / b * 1000) / 10 : (a > 0 ? 100 : 0); };
  var dshort = function (s) { var p = String(s).split('-'); return p.length === 3 ? (+p[2]) + ' ' + MONTHS[+p[1] - 1] : s; };
  var hrs = function (h) { if (h == null) return 'No data'; if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min'; if (h < 48) return (Math.round(h * 10) / 10) + ' h'; return (Math.round(h / 24 * 10) / 10) + ' days'; };
  var sum = function (a) { return (a || []).reduce(function (x, y) { return x + (+y || 0); }, 0); };
  var uid = 0;

  var st = { range: 30, tab: 'overview', cache: {}, token: 0 };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || '{}'); if ([7, 30, 90, 365].indexOf(sv.range) > -1) st.range = sv.range; if (sv.tab) st.tab = sv.tab; } catch (e) {}
  (function () {
    var q = new URLSearchParams(location.search), s = q.get('section'), r = +q.get('range');
    var map = { schedule: 'audience', people: 'audience' };
    if (s) st.tab = map[s] || s;
    if ([7, 30, 90, 365].indexOf(r) > -1) st.range = r;
    if (!TABS.some(function (t) { return t[0] === st.tab; })) st.tab = 'overview';
    if (!B.pro && st.range > 30) st.range = 30;
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ range: st.range, tab: st.tab })); } catch (e) {} }

  /* ------------------------------------------------------------ data */
  function api(action, p) {
    var q = new URLSearchParams({ action: action, range: st.range });
    Object.keys(p || {}).forEach(function (k) { q.set(k, p[k]); });
    var key = q.toString();
    if (st.cache[key]) return st.cache[key];
    var pr = fetch(API + '?' + key, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return { success: false, error: 'network' }; });
    st.cache[key] = pr;
    pr.then(function (d) { if (!d || !d.success) delete st.cache[key]; });
    return pr;
  }

  /* ------------------------------------------------------------ small parts */
  function lock() { return '<div class="az-note"><b>Pro feature.</b> This section is part of Pro and Verified accounts. <a href="/plans">See plans</a></div>'; }
  function fail(d) { return d && d.error === 'pro_required' ? lock() : '<div class="az-note">This section could not load. ' + (d && d.error === 'network' ? 'Check your connection and try again.' : 'Please try again in a moment.') + '</div>'; }
  function card(title, body, o) { o = o || {}; return '<section class="az-card ' + (o.cls || '') + '"><header class="az-ch"><h2>' + esc(title) + '</h2>' + (o.right || '') + '</header><div class="az-cb">' + body + '</div></section>'; }
  function delta(cur, prev) {
    if (prev == null) return '';
    var p = pct(cur, prev), c = p > 0 ? 'up' : p < 0 ? 'down' : 'flat';
    return '<small class="az-d ' + c + '">' + (p > 0 ? '+' : '') + p + '% <i>vs previous ' + st.range + ' days</i></small>';
  }
  function kpi(label, val, d, hint) { var t = typeof val === 'string'; return '<div class="az-kpi"><span>' + esc(label) + '</span><strong' + (t ? '' : ' title="' + esc(full(val)) + '"') + '>' + (t ? esc(val) : num(val)) + '</strong>' + (d || '') + (hint ? '<em>' + esc(hint) + '</em>' : '') + '</div>'; }
  function empty(t) { return '<p class="az-empty">' + esc(t) + '</p>'; }
  function thumbFig(im, sub) {
    return '<figure class="az-fig" data-photo="' + im.id + '" tabindex="0"><img src="' + esc(im.thumb) + '" alt="' + esc(im.title) + '" loading="lazy"><figcaption><b>' + esc(im.title || 'Untitled') + '</b><span>' + sub + '</span></figcaption></figure>';
  }
  function hbars(items, o) {
    o = o || {}; var max = Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1]));
    return '<ul class="az-hb">' + items.map(function (i, k) {
      return '<li><span class="az-hl" title="' + esc(i.n) + '">' + esc(i.n) + '</span><span class="az-hbar"><i style="width:' + Math.max(2, i.v / max * 100) + '%;background:' + (i.c || o.color || COLORS[0]) + '"></i></span><b>' + (o.fmt ? o.fmt(i.v) : num(i.v)) + '</b></li>';
    }).join('') + '</ul>';
  }

  /* ------------------------------------------------------------ charts (SVG) */
  var CH = {};
  function nice(m) { if (m <= 0) return 4; var p = Math.pow(10, Math.floor(Math.log(m) / Math.LN10)), f = m / p; return Math.max(4, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p); }
  function line(o) {
    var W = 640, H = o.h || 230, pl = 38, pr = 10, pt = 10, pb = 26, n = o.labels.length, id = 'c' + (++uid);
    var mx = 0; o.series.forEach(function (s) { s.d.forEach(function (v) { if (v > mx) mx = v; }); });
    var top = nice(mx), X = function (i) { return pl + (W - pl - pr) * (n <= 1 ? 0.5 : i / (n - 1)); }, Y = function (v) { return pt + (H - pt - pb) * (1 - v / top); };
    var g = '';
    for (var k = 0; k <= 4; k++) { var v = top * k / 4, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + num(Math.round(v * 10) / 10) + '</text>'; }
    var step = Math.max(1, Math.ceil(n / 6));
    for (var i = 0; i < n; i += step) g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.xfmt ? o.xfmt(o.labels[i]) : dshort(o.labels[i])) + '</text>';
    var p = '';
    o.series.forEach(function (s, si) {
      var c = s.c || COLORS[si % COLORS.length], d = '', pen = false; s.d.forEach(function (v, i) { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
      if (s.area && n > 1 && s.d.indexOf(null) < 0) p += '<path d="' + d + 'L' + X(n - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z" fill="' + c + '" opacity=".08"/>';
      p += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (s.dash ? 1.6 : 2.2) + '"' + (s.dash ? ' stroke-dasharray="5 4" opacity=".7"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>';
      if (n === 1) p += '<circle cx="' + X(0) + '" cy="' + Y(s.d[0]) + '" r="3.5" fill="' + c + '"/>';
    });
    CH[id] = { o: o, W: W, pl: pl, pr: pr, n: n, X: X };
    return '<div class="az-chart" data-chart="' + id + '"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Chart') + '">' + g + p + '<line class="cur" y1="' + pt + '" y2="' + (H - pb) + '" x1="0" x2="0" style="display:none"/></svg><div class="az-tt" hidden></div>' +
      (o.series.length > 1 ? '<div class="az-leg">' + o.series.map(function (s, si) { return '<span><i style="background:' + (s.c || COLORS[si % COLORS.length]) + (s.dash ? ';opacity:.5' : '') + '"></i>' + esc(s.n) + '</span>'; }).join('') + '</div>' : '') + '</div>';
  }
  function bars(o) {
    var W = 640, H = o.h || 200, pl = 38, pr = 8, pt = 10, pb = 26, n = o.data.length, mx = Math.max.apply(null, o.data.concat([0])), top = nice(mx), bw = (W - pl - pr) / n, g = '', b = '';
    for (var k = 0; k <= 4; k++) { var y = pt + (H - pt - pb) * (1 - k / 4); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + num(top * k / 4) + '</text>'; }
    o.data.forEach(function (v, i) { var h = (H - pt - pb) * v / top, x = pl + i * bw + bw * 0.18; b += '<rect x="' + x.toFixed(1) + '" y="' + (H - pb - h).toFixed(1) + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + Math.max(h, v ? 1 : 0).toFixed(1) + '" rx="2" fill="' + (o.color || COLORS[0]) + '"><title>' + esc(o.labels[i]) + ': ' + full(v) + '</title></rect>'; if (n <= 14 || i % Math.ceil(n / 12) === 0) g += '<text x="' + (pl + i * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.labels[i]) + '</text>'; });
    return '<div class="az-chart"><svg viewBox="0 0 ' + W + ' ' + H + '">' + g + b + '</svg></div>';
  }
  function donut(items, centre) {
    var t = sum(items.map(function (i) { return i.v; })); if (!t) return empty('Nothing to show yet.');
    var off = 0, seg = items.map(function (i, k) { var p = i.v / t * 100, s = '<circle r="15.9155" cx="20" cy="20" fill="none" stroke="' + (i.c || COLORS[k % COLORS.length]) + '" stroke-width="5.5" stroke-dasharray="' + p.toFixed(3) + ' ' + (100 - p).toFixed(3) + '" stroke-dashoffset="' + (-off).toFixed(3) + '"/>'; off += p; return s; }).join('');
    return '<div class="az-donut"><svg viewBox="0 0 40 40"><g transform="rotate(-90 20 20)">' + seg + '</g><text x="20" y="20.8" text-anchor="middle" class="dt">' + esc(centre != null ? centre : num(t)) + '</text></svg><ul>' + items.map(function (i, k) { return '<li><i style="background:' + (i.c || COLORS[k % COLORS.length]) + '"></i>' + esc(i.n) + '<b>' + num(i.v) + ' <small>' + Math.round(i.v / t * 100) + '%</small></b></li>'; }).join('') + '</ul></div>';
  }
  function heat(m) {
    var mx = 0; m.forEach(function (r) { r.forEach(function (v) { if (v > mx) mx = v; }); });
    var off = Math.round(new Date().getTimezoneOffset() / 60), days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var h = '<div class="az-heat"><div class="hh"><span></span>' + [0, 3, 6, 9, 12, 15, 18, 21].map(function (x) { return '<span style="grid-column:' + (x + 2) + ' / span 3">' + ('0' + x).slice(-2) + '</span>'; }).join('') + '</div>';
    m.forEach(function (row, d) { h += '<div class="hr"><b>' + days[d] + '</b>'; for (var x = 0; x < 24; x++) { var u = (x + off + 24) % 24; var v = row[u] || 0; h += '<i style="opacity:' + (v ? (0.15 + 0.85 * v / mx).toFixed(2) : 0.05) + '" title="' + days[d] + ' ' + ('0' + x).slice(-2) + ':00, ' + v + ' likes"></i>'; } h += '</div>'; });
    return h + '</div><p class="az-star">* Times are in your own time zone. The darker the square, the more likes arrived in that hour in the last 90 days.</p>';
  }
  function bindCharts(root) {
    $$('.az-chart[data-chart]', root).forEach(function (el) {
      var c = CH[el.getAttribute('data-chart')]; if (!c) return;
      var svg = $('svg', el), cur = $('.cur', svg), tt = $('.az-tt', el);
      function mv(ev) {
        var r = svg.getBoundingClientRect(), t = ev.touches ? ev.touches[0] : ev, fx = (t.clientX - r.left) / r.width * c.W;
        var i = Math.round((fx - c.pl) / (c.W - c.pl - c.pr) * (c.n - 1)); i = Math.max(0, Math.min(c.n - 1, i));
        var x = c.X(i); cur.setAttribute('x1', x); cur.setAttribute('x2', x); cur.style.display = '';
        tt.hidden = false;
        tt.innerHTML = '<b>' + esc(c.o.xfmt ? c.o.xfmt(c.o.labels[i]) : dshort(c.o.labels[i])) + '</b>' + c.o.series.map(function (s, k) { return '<span><i style="background:' + (s.c || COLORS[k % COLORS.length]) + '"></i>' + esc(s.n) + ' <b>' + (s.d[i] == null ? '-' : full(s.d[i])) + '</b></span>'; }).join('');
        var left = x / c.W * r.width; tt.style.left = Math.min(Math.max(left, 70), r.width - 70) + 'px';
      }
      function out() { cur.style.display = 'none'; tt.hidden = true; }
      svg.addEventListener('mousemove', mv); svg.addEventListener('mouseleave', out); svg.addEventListener('touchstart', mv, { passive: true }); svg.addEventListener('touchmove', mv, { passive: true }); svg.addEventListener('touchend', out);
    });
  }

  /* ------------------------------------------------------------ map: circles on countries (MapLibre, same base map as the About page) */
  var coordsP = null;
  function coords() { return coordsP || (coordsP = fetch('https://cdn.photozonegraphy.com/data/country_coordinates.json', { credentials: 'omit' }).then(function (r) { return r.json(); }).catch(function () { return {}; })); }
  var norm = function (v) { return String(v).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var dn = null; try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {}
  function cname(v) { v = String(v || ''); if (/^[A-Za-z]{2}$/.test(v) && dn) { try { return dn.of(v.toUpperCase()) || v; } catch (e) {} } return v; }
  var mapObj = null;
  function drawMap(el, rows, metric) {
    if (mapObj) { try { mapObj.remove(); } catch (e) {} mapObj = null; }
    coords().then(function (co) {
      var look = {}; Object.keys(co || {}).forEach(function (k) { look[norm(k)] = co[k]; });
      var mx = Math.max.apply(null, rows.map(function (r) { return r[metric]; }).concat([1])), feats = [];
      rows.forEach(function (r) {
        var p = look[norm(cname(r.name))] || look[norm(r.name)]; if (!Array.isArray(p) || !r[metric]) return;
        feats.push({ type: 'Feature', properties: { name: cname(r.name), v: r[metric], imp: r.impressions, vw: r.views, r: Math.round(9 + 46 * Math.sqrt(r[metric] / mx)) }, geometry: { type: 'Point', coordinates: [p[0], p[1]] } });
      });
      if (!window.maplibregl) { el.innerHTML = '<div class="az-empty">The map could not load. The list next to it has the same numbers.</div>'; return; }
      try {
        mapObj = new maplibregl.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/liberty', center: [15, 22], zoom: 1.15, minZoom: 0.6, attributionControl: { compact: true }, cooperativeGestures: true });
        mapObj.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        mapObj.dragRotate.disable(); mapObj.touchZoomRotate.disableRotation();
        mapObj.on('load', function () {
          mapObj.addSource('az', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
          mapObj.addLayer({ id: 'az-c', type: 'circle', source: 'az', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['*', ['get', 'r'], 0.7], 5, ['*', ['get', 'r'], 2.4]], 'circle-color': '#2f6fed', 'circle-opacity': 0.32, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#2f6fed', 'circle-stroke-opacity': 0.8 } });
          var pop = new maplibregl.Popup({ closeButton: false, offset: 10 });
          mapObj.on('mousemove', 'az-c', function (e) { var f = e.features[0]; mapObj.getCanvas().style.cursor = 'pointer'; pop.setLngLat(f.geometry.coordinates).setHTML('<b>' + esc(f.properties.name) + '</b><br>' + full(f.properties.imp) + ' impressions<br>' + full(f.properties.vw) + ' photo views').addTo(mapObj); });
          mapObj.on('mouseleave', 'az-c', function () { mapObj.getCanvas().style.cursor = ''; pop.remove(); });
        });
      } catch (e) { el.innerHTML = '<div class="az-empty">The map could not load.</div>'; }
    });
  }

  /* ------------------------------------------------------------ tabs */
  var T = {};

  /* ---- Overview: a compact dashboard. Small cards, every card fills in on its own, "View all" opens the full tab. ---- */
  T.overview = function (root, tk) {
    var CARDS = [
      ['ovK', null], ['ovT', 'span8'], ['ovP', 'span4'],
      ['ovM', 'span6'], ['ovC', 'span3'], ['ovD', 'span3'],
      ['ovH', 'span4'], ['ovW', 'span4'], ['ovV', 'span4'],
      ['ovR', 'span4'], ['ovRv', 'span4'], ['ovL', 'span4'],
      ['ovB', 'span8'], ['ovS', 'span4'],
      ['ovF', 'span12']
    ];
    root.innerHTML = '<div class="az-ov"><div class="az-kpis sm" id="ovK"><div class="az-load">Loading</div></div><div class="az-ovg">' +
      CARDS.slice(1).map(function (c) { return '<div class="' + c[1] + '" id="' + c[0] + '"></div>'; }).join('') + '</div></div>';
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]'); if (!b) return;
      st.tab = b.getAttribute('data-go'); show(); window.scrollTo({ top: 0 });
    });
    var ok = function (d) { return d && d.success; };
    var soft = function (d, f) { return ok(d) ? f(d) : '<p class="az-empty">' + (d && d.error === 'pro_required' ? 'Part of Pro and Verified accounts.' : 'Could not load this part.') + '</p>'; };
    var oc = function (title, body, go, label) { return card(title, body, { cls: 'sm', right: go ? '<button type="button" class="az-more" data-go="' + go + '">' + (label || 'View all') + ' <span aria-hidden="true">›</span></button>' : '' }); };
    var put = function (id, html) { if (tk !== st.token) return; var el = $('#' + id); if (el) el.innerHTML = html; };
    var mini = function (rows) { return '<div class="az-mini">' + rows.map(function (r) { return '<div><b>' + r[1] + '</b><span>' + esc(r[0]) + '</span></div>'; }).join('') + '</div>'; };
    var nm = { personalized: 'Personalised feed', following: 'Followers', popular: 'Popular lists', recommended: 'Recommended', other: 'Other places' };

    var pOv = api('overview'), pSm = api('summary'), pGeo = api('geo'), pWh = api('where'), pAu = api('audience'), pRe = api('reach'), pRv = api('review'), pIm = api('images'), pIn = api('insights'), pSc = api('schedule');

    /* numbers and trend */
    Promise.all([pOv, pSm]).then(function (r) {
      var ov = r[0], sm = r[1];
      if (!ok(ov)) { put('ovK', fail(ov)); return; }
      var k = ov.kpi, t = ok(sm) ? sm.totals : ov.totals;
      put('ovK', kpi('Photo impressions', k.impressions.cur, delta(k.impressions.cur, k.impressions.prev)) + kpi('Photo views', k.photo_views.cur, delta(k.photo_views.cur, k.photo_views.prev)) +
        kpi('Likes', k.likes.cur, delta(k.likes.cur, k.likes.prev)) + kpi('New followers', k.followers.cur, delta(k.followers.cur, k.followers.prev)) +
        kpi('Profile views', k.views.cur, delta(k.views.cur, k.views.prev)) + kpi('Photos approved', k.uploads ? k.uploads.cur : (ok(sm) ? sm.status.approved : 0), k.uploads ? delta(k.uploads.cur, k.uploads.prev) : ''));
      if (!ov.series) { put('ovT', oc('Trend', lock(), 'reach')); }
      else {
        var chips = [['impressions', 'Impressions'], ['photo_views', 'Views'], ['likes', 'Likes'], ['followers', 'Followers'], ['views', 'Profile']], cur = 'impressions';
        put('ovT', oc('Trend, last ' + st.range + ' days', '<div class="az-chips">' + chips.map(function (c) { return '<button type="button" class="az-chip" data-k="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div id="ovTc"></div>', 'reach', 'Reach'));
        var draw = function () {
          var s = ov.series[cur];
          $('#ovTc').innerHTML = line({ labels: ov.labels, h: 150, series: [{ n: 'This period', d: s.cur, area: true }, { n: 'Previous period', d: s.prev, dash: true, c: '#94a3b8' }], label: 'Daily trend' }); bindCharts($('#ovTc'));
          $$('#ovT .az-chip').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === cur); });
        };
        $('#ovT').addEventListener('click', function (e) { var b = e.target.closest('.az-chip'); if (b) { cur = b.getAttribute('data-k'); draw(); } });
        draw();
      }
      if (ok(sm)) {
        var s = sm.status, imp = k.impressions.cur, vw = k.photo_views.cur, lk = k.likes.cur;
        put('ovP', oc('Your photographs', donut([{ n: 'Approved', v: s.approved, c: '#16a34a' }, { n: 'In review', v: s.pending, c: '#d97706' }, { n: 'Rejected', v: s.rejected, c: '#dc2626' }]) +
          '<div class="az-funnel"><div><span>Seen</span><i style="width:100%"></i><b>' + num(imp) + '</b></div><div><span>Opened</span><i style="width:' + (imp ? Math.max(3, vw / imp * 100) : 0) + '%"></i><b>' + num(vw) + '</b></div><div><span>Liked</span><i style="width:' + (imp ? Math.max(2, lk / imp * 100) : 0) + '%"></i><b>' + num(lk) + '</b></div></div>', 'photos', 'Photographs'));
        var L = sm.lifetime;
        put('ovL', oc('Lifetime', mini([['Impressions', num(L.impressions)], ['Photo views', num(L.views)], ['Likes', num(t.likes)], ['Followers', num(t.followers)], ['Open rate', L.view_rate == null ? 'No data' : L.view_rate + '%'], ['Time viewing', L.avg_view_s == null ? 'No data' : L.avg_view_s + ' s']])));
        if (sm.forecast) {
          var f = sm.forecast, nmf = { views: 'Photo views', impressions: 'Impressions', likes: 'Likes', followers: 'Followers' }, eta = sm.eta || {}, ek = Object.keys(eta)[0];
          put('ovF', oc('What to expect, next 30 days', '<div class="az-kpis sm">' + Object.keys(nmf).map(function (kx) { var x = f[kx]; return '<div class="az-kpi"><span>' + nmf[kx] + '</span><strong>' + num(x.next30) + '</strong>' + (x.change_pct == null ? '' : '<small class="az-d ' + (x.change_pct >= 0 ? 'up' : 'down') + '">' + (x.change_pct > 0 ? '+' : '') + x.change_pct + '% <i>vs last 30 days</i></small>') + '</div>'; }).join('') + '</div>' +
            (ek ? '<p class="az-p">At your recent pace you reach <b>' + full(eta[ek].target) + ' ' + esc(ek) + '</b> in about <b>' + eta[ek].days + ' days</b>.</p>' : '') + '<p class="az-star">* A simple straight-line estimate from your last 30 days. It is a guide, not a promise.</p>', 'insights', 'Insights'));
        }
      }
    });

    /* where viewers are: a small map, top countries, devices */
    pGeo.then(function (geo) {
      if (tk !== st.token) return;
      if (!ok(geo)) { put('ovM', oc('Where your viewers are', soft(geo), 'audience')); put('ovC', oc('Top countries', soft(geo), 'audience')); return; }
      put('ovM', oc('Where your viewers are', '<div class="az-map sm" id="ovMap"></div>', 'audience', 'Audience'));
      drawMap($('#ovMap'), geo.countries, 'impressions');
      var rows = geo.countries.slice().sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 5);
      put('ovC', oc('Top countries', (rows.length ? hbars(rows.map(function (x) { return { n: cname(x.name), v: x.impressions }; })) : empty('No location data yet.')) + (geo.cities.length ? '<h3 class="az-h3">Top city</h3><p class="az-p" style="margin:0">' + esc(geo.cities[0].name) + '</p>' : ''), 'audience'));
    });
    pWh.then(function (wh) {
      if (tk !== st.token) return;
      put('ovD', oc('Devices', soft(wh, function () { return donut(wh.devices.map(function (x) { return { n: x.name, v: x.impressions + x.views }; })); }), 'audience'));
      put('ovW', oc('How people find you', soft(wh, function () { return wh.channels.length ? hbars(wh.channels.slice(0, 5).map(function (x) { return { n: x.name, v: x.impressions + x.views, c: COLORS[4] }; })) : empty('No data yet.'); }), 'audience'));
      var off = Math.round(new Date().getTimezoneOffset() / 60), hh = Array(24).fill(0);
      if (ok(wh)) (wh.hours_utc || []).forEach(function (v, u) { hh[(u - off + 24) % 24] = v; });
      put('ovH', oc('Busiest hours', soft(wh, function () { return bars({ labels: hh.map(function (_, i) { return ('0' + i).slice(-2); }), data: hh, color: COLORS[3], h: 130 }) + '<p class="az-star">* Your local time, last 7 days.</p>'; }), 'audience'));
      ovHigh.wh = wh; fillHigh();
    });
    Promise.all([pAu, pWh]).then(function (r) {
      if (tk !== st.token) return;
      var au = r[0], wh = r[1];
      put('ovV', oc('Followers and viewers', (ok(wh) ? '<h3 class="az-h3" style="margin-top:0">New and returning viewers</h3>' + donut([{ n: 'New', v: wh.visitors['new'], c: COLORS[0] }, { n: 'Returning', v: wh.visitors.returning, c: COLORS[1] }]) : '') +
        (ok(au) ? mini([['Follow each other', num(au.mutual)], ['Verified followers', num(au.verified)]]) : ''), 'audience'));
    });

    /* reach, review times */
    pRe.then(function (d) {
      put('ovR', oc('Where impressions came from', soft(d, function () { var ks = Object.keys(nm); return donut(ks.map(function (k, i) { return { n: nm[k], v: d.totals[k], c: COLORS[i] }; })); }), 'reach', 'Reach'));
    });
    pRv.then(function (d) {
      put('ovRv', oc('Review times', soft(d, function () {
        if (!d.decided && !d.pending_count) return empty('Nothing has been through review yet.');
        return mini([['Average wait', hrs(d.avg_h)], ['Approval rate', d.approval_rate == null ? 'No data' : d.approval_rate + '%'], ['In review now', num(d.pending_count)]]) +
          (d.site_avg_h != null && d.avg_h != null ? '<p class="az-p">Site average: <b>' + hrs(d.site_avg_h) + '</b>. ' + (d.avg_h <= d.site_avg_h ? 'You are faster than average.' : 'You are a little slower than average.') + '</p>' : '');
      }), 'review', 'Review times'));
    });

    /* best photographs and suggestions */
    pIm.then(function (d) {
      put('ovB', oc('Best photographs, this period', soft(d, function () {
        if (!d.count) return empty('No approved photographs yet.');
        return '<div class="az-figs sm">' + d.best_views.slice(0, 5).map(function (i) { return thumbFig(i, num(i.views) + ' opened, ' + num(i.impressions) + ' seen'); }).join('') + '</div>';
      }), 'photos', 'Photographs'));
      ovHigh.im = d; fillHigh();
    });
    pIn.then(function (d) {
      put('ovS', oc('Suggestions for you', soft(d, function () {
        return d.tips.length ? '<ul class="az-tips sm">' + d.tips.slice(0, 3).map(function (t) { return '<li class="' + esc(t.kind) + '"><b>' + esc(t.title) + '</b><p>' + esc(t.text) + '</p></li>'; }).join('') + '</ul>' : empty('No suggestions right now. Keep uploading.');
      }), 'insights', 'All suggestions'));
    });

    /* highlights: worked out from the numbers above */
    var ovHigh = {};
    function fillHigh() {
      if (!ovHigh.wh || !ovHigh.im) return;
      Promise.all([pOv, pGeo]).then(function (r) {
        var ov = r[0], geo = r[1], li = [];
        if (ok(ov) && ov.series) {
          var s = ov.series.impressions.cur, mx = Math.max.apply(null, s.concat([0]));
          if (mx > 0) li.push('Best day: <b>' + esc(dshort(ov.labels[s.indexOf(mx)])) + '</b> with ' + num(mx) + ' impressions.');
        }
        if (ok(geo) && geo.countries.length) { var tc = geo.countries.slice().sort(function (a, b) { return b.impressions - a.impressions; })[0]; if (tc && tc.impressions) li.push('Top country: <b>' + esc(cname(tc.name)) + '</b>.'); }
        if (ok(ovHigh.wh)) {
          var off = Math.round(new Date().getTimezoneOffset() / 60), hh = Array(24).fill(0);
          (ovHigh.wh.hours_utc || []).forEach(function (v, u) { hh[(u - off + 24) % 24] = v; });
          var mh = Math.max.apply(null, hh); if (mh > 0) li.push('Busiest hour: <b>' + ('0' + hh.indexOf(mh)).slice(-2) + ':00</b>, your time.');
        }
        if (ok(ovHigh.im) && ovHigh.im.best_views && ovHigh.im.best_views[0]) li.push('Top photograph: <b>' + esc(ovHigh.im.best_views[0].title || 'Untitled') + '</b>.');
        if (ok(ovHigh.im) && ovHigh.im.overall_rate != null) li.push('Overall open rate: <b>' + ovHigh.im.overall_rate + '%</b>.');
        if (tk !== st.token) return;
        var el = $('#ovS'); if (!el || !li.length || $('#ovHi')) return;
        el.insertAdjacentHTML('beforeend', '<div class="az-card sm" id="ovHi"><header class="az-ch"><h2>Highlights</h2></header><div class="az-cb"><ul class="az-hl">' + li.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div></div>');
      });
    }
  };

  T.photos = function (root, tk) {
    root.innerHTML = '<div id="phT"></div><div id="phL"></div>';
    api('images').then(function (d) {
      if (tk !== st.token) return;
      if (!d.success) { $('#phT').innerHTML = fail(d); return; }
      if (!d.count) { $('#phT').innerHTML = card('Your photographs', empty('No approved photographs yet.')); return; }
      var rate = function (x) { return x.rate == null ? 'no impressions' : x.rate + '% opened'; };
      var set = function (title, list, sub, note) { return list.length ? card(title, '<div class="az-figs">' + list.map(function (i) { return thumbFig(i, sub(i)); }).join('') + '</div>' + (note ? '<p class="az-star">* ' + note + '</p>' : '')) : ''; };
      $('#phT').innerHTML =
        set('Best photographs, this period', d.best_views, function (i) { return num(i.views) + ' opened, ' + num(i.impressions) + ' seen'; }, 'Ranked by how many times people opened the photograph in the last ' + st.range + ' days.') +
        set('Most liked', d.best_likes, function (i) { return num(i.likes) + ' likes'; }) +
        set('Best of all time', d.best_lifetime, function (i) { return num(i.life_views) + ' opened in total'; }) +
        set('Opened most often when seen', d.best_rate, function (i) { return rate(i) + ', ' + num(i.impressions) + ' seen'; }, 'Needs at least 50 impressions. Overall open rate: ' + (d.overall_rate == null ? 'no data' : d.overall_rate + '%') + '.') +
        set('Seen but rarely opened', d.weak_rate, function (i) { return rate(i) + ', ' + num(i.impressions) + ' seen'; }, 'These get impressions but few opens. A clearer subject, a tighter crop or a more specific title usually helps.') +
        set('Least seen photographs', d.least_seen, function (i) { return num(i.impressions) + ' seen, ' + i.age_days + ' days old'; }, 'Photographs older than 7 days. Check their title, tags and categories.');
    });
    var q = { sort: 'likes', dir: 'desc', off: 0, term: '' };
    $('#phL').innerHTML = card('All photographs', '<div class="az-bar"><input type="search" id="phQ" placeholder="Search by title" aria-label="Search your photographs"><select id="phS" aria-label="Sort"><option value="likes">Most liked</option><option value="views">Most opened</option><option value="impressions">Most seen</option><option value="new">Newest</option><option value="title">Title</option></select></div><div class="az-tw"><table class="az-tbl"><thead><tr><th>Photograph</th><th>Seen</th><th>Opened</th><th>Open rate</th><th>Likes</th><th>Avg view</th></tr></thead><tbody id="phB"></tbody></table></div><p><button type="button" class="az-btn" id="phM" hidden>Show more</button></p>');
    function load(more) {
      if (!more) { q.off = 0; $('#phB').innerHTML = ''; }
      api('photos', { sort: q.sort, dir: q.dir, offset: q.off, q: q.term }).then(function (d) {
        if (tk !== st.token) return;
        if (!d.success) { $('#phB').innerHTML = '<tr><td colspan="6">' + fail(d) + '</td></tr>'; return; }
        $('#phB').insertAdjacentHTML('beforeend', d.photos.map(function (p) { return '<tr data-photo="' + p.id + '" tabindex="0"><td><span class="az-th"><img src="' + esc(p.image_url) + '" alt="" loading="lazy"><b>' + esc(p.title || 'Untitled') + '</b></span></td><td>' + num(p.impressions) + '</td><td>' + num(p.views) + '</td><td>' + (p.view_rate == null ? 'No data' : p.view_rate + '%') + '</td><td>' + num(p.likes) + '</td><td>' + (p.avg_view_s == null ? 'No data' : p.avg_view_s + ' s') + '</td></tr>'; }).join('') || '<tr><td colspan="6">' + empty('No photographs found.') + '</td></tr>');
        q.off = d.next_offset; $('#phM').hidden = !d.has_more;
      });
    }
    var tm; $('#phQ').addEventListener('input', function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { q.term = v; load(false); }, 350); });
    $('#phS').addEventListener('change', function () { q.sort = this.value; load(false); });
    $('#phM').addEventListener('click', function () { load(true); });
    load(false);
  };

  T.audience = function (root, tk) {
    root.innerHTML = '<div class="az-grid2"><div id="auM"></div><div id="auC"></div></div><div class="az-grid" id="auG"></div><div id="auH"></div><div id="auP"></div>';
    Promise.all([api('geo'), api('where'), api('audience'), api('schedule'), api('people')]).then(function (r) {
      if (tk !== st.token) return;
      var geo = r[0], wh = r[1], au = r[2], sc = r[3], pe = r[4];
      if (!geo.success) { root.innerHTML = fail(geo); return; }
      var metric = 'impressions';
      $('#auM').innerHTML = card('Where your viewers are', '<div class="az-bar"><select id="auMs" aria-label="Map measure"><option value="impressions">Photo impressions</option><option value="views">Photo views</option></select></div><div class="az-map" id="azMap"></div><p class="az-star">* Circles show countries only. They are drawn from totals, so no single viewer can be identified.</p>');
      var list = function () { var rows = geo.countries.slice().sort(function (a, b) { return b[metric] - a[metric]; }).slice(0, 12); return rows.length ? hbars(rows.map(function (x) { return { n: cname(x.name), v: x[metric] }; })) : empty('No location data in this period yet.'); };
      $('#auC').innerHTML = card('Top countries', '<div id="auL">' + list() + '</div>' + (geo.cities.length ? '<h3 class="az-h3">Top cities</h3>' + hbars(geo.cities.slice(0, 8).map(function (x) { return { n: x.name, v: x.impressions + x.views, c: COLORS[1] }; })) : ''));
      drawMap($('#azMap'), geo.countries, metric);
      $('#auMs').addEventListener('change', function () { metric = this.value; $('#auL').innerHTML = list(); drawMap($('#azMap'), geo.countries, metric); });
      var g = '';
      if (wh.success) {
        g += card('Devices', donut(wh.devices.map(function (x) { return { n: x.name, v: x.impressions + x.views }; })));
        g += card('How people find you', wh.channels.length ? hbars(wh.channels.map(function (x) { return { n: x.name, v: x.impressions + x.views, c: COLORS[4] }; })) : empty('No data yet.'));
        g += card('New and returning viewers', donut([{ n: 'New', v: wh.visitors['new'], c: COLORS[0] }, { n: 'Returning', v: wh.visitors.returning, c: COLORS[1] }]));
        var off = Math.round(new Date().getTimezoneOffset() / 60), hh = Array(24).fill(0);
        (wh.hours_utc || []).forEach(function (v, u) { hh[(u - off + 24) % 24] = v; });
        g += card('Busiest hours', bars({ labels: hh.map(function (_, i) { return ('0' + i).slice(-2); }), data: hh, color: COLORS[3], h: 170 }) + '<p class="az-star">* Your local time, last 7 days.</p>');
      }
      if (au.success) g += card('Followers', '<div class="az-mini"><div><b>' + num(au.mutual) + '</b><span>Follow each other</span></div><div><b>' + num(au.verified) + '</b><span>Verified followers</span></div></div>' + (au.countries.length ? '<h3 class="az-h3">Followers by country</h3>' + hbars(au.countries.slice(0, 8).map(function (x) { return { n: x.name, v: x.count, c: COLORS[2] }; })) : ''));
      $('#auG').innerHTML = g;
      if (sc.success) { $('#auH').innerHTML = card('When your audience likes your photographs', heat(sc.heat)); }
      if (pe.success) {
        var li = function (a) { return '<li><a href="/@' + encodeURIComponent(a.username) + '">' + esc(a.name || a.username) + '</a><small>@' + esc(a.username) + (a.verified ? ', verified' : '') + '</small><time>' + esc(String(a.at).slice(0, 10)) + '</time></li>'; };
        $('#auP').innerHTML = '<div class="az-grid">' + card('Recent likes', pe.likes.length ? '<ul class="az-ppl">' + pe.likes.map(function (a) { return li(a).replace('</time>', ' on ' + esc(a.title || 'a photo') + '</time>'); }).join('') + '</ul>' : empty('No likes yet.')) + card('New followers', pe.followers.length ? '<ul class="az-ppl">' + pe.followers.map(li).join('') + '</ul>' : empty('No followers yet.')) + card('Top supporters', pe.top_supporters.length ? '<ul class="az-ppl">' + pe.top_supporters.map(function (a) { return '<li><a href="/@' + encodeURIComponent(a.username) + '">' + esc(a.name || a.username) + '</a><small>@' + esc(a.username) + '</small><time>' + num(a.likes) + ' likes</time></li>'; }).join('') + '</ul>' : empty('No supporters yet.')) + '</div>';
      }
    });
  };

  T.reach = function (root, tk) {
    root.innerHTML = '<div class="az-note">Loading</div>';
    api('reach').then(function (d) {
      if (tk !== st.token) return;
      if (!d.success) { root.innerHTML = fail(d); return; }
      var nm = { personalized: 'Personalised feed', following: 'People who follow you', popular: 'Popular lists', recommended: 'Recommended', other: 'Other places' }, ks = Object.keys(nm);
      var o = '<div class="az-kpis">' + kpi('Impressions', d.total) + kpi('Photos opened', d.clicks || 0, '', 'From those impressions') + kpi('Open rate', d.total ? Math.round((d.clicks || 0) / d.total * 1000) / 10 : 0, '', 'Percent') + '</div>';
      o += card('Where impressions came from', line({ labels: d.labels, series: ks.map(function (k, i) { return { n: nm[k], d: d.series[k], c: COLORS[i] }; }), label: 'Impressions by source' }));
      o += card('Share by source', donut(ks.map(function (k, i) { return { n: nm[k], v: d.totals[k], c: COLORS[i] }; })));
      root.innerHTML = o; bindCharts(root);
    });
  };

  T.content = function (root, tk) {
    root.innerHTML = '<div class="az-note">Loading</div>';
    Promise.all([api('content'), api('schedule')]).then(function (r) {
      if (tk !== st.token) return;
      var d = r[0], sc = r[1];
      if (!d.success) { root.innerHTML = fail(d); return; }
      var o = '<div class="az-grid">';
      o += card('Categories by likes', d.categories.length ? hbars(d.categories.map(function (c) { return { n: c.name + ' (' + c.photos + ')', v: c.likes }; })) + '<p class="az-star">* The number in brackets is how many photographs you have in the category.</p>' : empty('No categories yet.'));
      o += card('Average likes per photograph', d.categories.length ? hbars(d.categories.slice().sort(function (a, b) { return b.avg - a.avg; }).map(function (c) { return { n: c.name, v: c.avg, c: COLORS[1] }; }), { fmt: function (v) { return v; } }) : empty('No categories yet.'));
      o += card('Tags that work', d.tags.length ? '<div class="az-tags">' + d.tags.map(function (t) { return '<span title="' + t.photos + ' photographs, ' + t.likes + ' likes">' + esc(t.name) + ' <b>' + num(t.likes) + '</b></span>'; }).join('') + '</div><p class="az-star">* The number is the likes on photographs with that tag.</p>' : empty('No tags yet.'));
      o += '</div>';
      if (sc.success) o += card('Uploads per month', bars({ labels: sc.months.map(function (m) { return MONTHS[+m.m.slice(5) - 1]; }), data: sc.months.map(function (m) { return m.c; }), color: COLORS[0] }));
      root.innerHTML = o;
    });
  };

  T.review = function (root, tk) {
    root.innerHTML = '<div class="az-note">Loading</div>';
    api('review').then(function (d) {
      if (tk !== st.token) return;
      if (!d.success) { root.innerHTML = fail(d); return; }
      if (!d.decided && !d.pending_count) { root.innerHTML = card('Review times', empty('Nothing has been through review yet.')); return; }
      var o = '<div class="az-kpis">' + kpi('Average wait', hrs(d.avg_h)) + kpi('Median wait', hrs(d.median_h), '', 'Half of your photographs were faster') + kpi('Fastest', hrs(d.fastest_h)) + kpi('Slowest', hrs(d.slowest_h)) +
        kpi('Approval rate', d.approval_rate == null ? 'No data' : d.approval_rate + '%', '', d.approved + ' approved, ' + d.rejected + ' rejected') + kpi('In review now', d.pending_count) + '</div>';
      if (d.site_avg_h != null && d.avg_h != null) o += '<p class="az-p">Across PhotoZone the average wait in the last 30 days was <b>' + hrs(d.site_avg_h) + '</b>. ' + (d.avg_h <= d.site_avg_h ? 'Your photographs are reviewed faster than average.' : 'Your photographs wait a little longer than average.') + '</p>';
      var b = d.buckets;
      o += '<div class="az-grid">' + card('How fast photographs are decided', hbars([{ n: 'Under 1 hour', v: b.u1 }, { n: '1 to 6 hours', v: b.u6 }, { n: '6 to 24 hours', v: b.u24 }, { n: '1 to 3 days', v: b.u72 }, { n: 'Over 3 days', v: b.over }])) +
        card('Approved and rejected', donut([{ n: 'Approved', v: d.approved, c: '#16a34a' }, { n: 'Rejected', v: d.rejected, c: '#dc2626' }])) + '</div>';
      if (d.months.length > 1) o += card('Wait time and approval by upload month', line({ labels: d.months.map(function (m) { return m.m; }), xfmt: function (s) { return MONTHS[+s.slice(5) - 1] + ' ' + s.slice(2, 4); }, series: [{ n: 'Average wait, hours', d: d.months.map(function (m) { return m.avg_h; }), c: COLORS[0], area: true }, { n: 'Approval rate, %', d: d.months.map(function (m) { return m.approval; }), c: COLORS[1] }], label: 'Review history' }));
      var row = function (x, last) { return '<li><img src="' + esc(x.thumb) + '" alt="" loading="lazy"><div><b>' + esc(x.title || 'Untitled') + '</b><small>' + last + '</small></div></li>'; };
      o += '<div class="az-grid">' + card('Waiting in review', d.pending.length ? '<ul class="az-rv">' + d.pending.map(function (x) { return row(x, 'Waiting ' + hrs(x.waiting_h)); }).join('') + '</ul>' : empty('Nothing is waiting right now.')) +
        card('Latest decisions', d.recent.length ? '<ul class="az-rv">' + d.recent.map(function (x) { return row(x, '<span class="az-st ' + x.status + '">' + (x.status === 'approved' ? 'Approved' : 'Rejected') + '</span> after ' + hrs(x.hours) + ' (' + esc(String(x.decided).slice(0, 10)) + ')'); }).join('') + '</ul>' : empty('No decisions yet.')) + '</div>';
      o += '<p class="az-star">* Wait time is counted from the upload to the approve or reject decision. Waits can be longer during contests, holidays or when many photographs arrive together.</p>';
      root.innerHTML = o; bindCharts(root);
    });
  };

  T.insights = function (root, tk) {
    root.innerHTML = '<div class="az-note">Loading</div>';
    Promise.all([api('insights'), api('summary')]).then(function (r) {
      if (tk !== st.token) return;
      var d = r[0]; if (!d.success) { root.innerHTML = fail(d); return; }
      var o = card('Suggestions for you', '<ul class="az-tips">' + d.tips.map(function (t) { return '<li class="' + esc(t.kind) + '"><b>' + esc(t.title) + '</b><p>' + esc(t.text) + '</p></li>'; }).join('') + '</ul><p class="az-star">* These are worked out from your own numbers in the last ' + st.range + ' days. They change as your photographs get more visitors.</p>');
      var sm = r[1]; if (sm.success && sm.forecast) { var f = sm.forecast; o += card('What to expect', '<ul class="az-tips"><li class="tip"><b>Photo views: about ' + num(f.views.next30) + ' in the next 30 days</b><p>' + (f.views.change_pct == null ? 'Not enough data yet.' : 'That is ' + (f.views.change_pct >= 0 ? 'up ' : 'down ') + Math.abs(f.views.change_pct) + '% compared with the last 30 days.') + '</p></li><li class="tip"><b>Followers: about ' + num(f.followers.next30) + ' new in the next 30 days</b><p>Your recent pace is ' + f.followers.avg_per_day + ' new followers a day.</p></li></ul>'); }
      root.innerHTML = o;
    });
  };

  T.pages = function (root) {
    var src = $('#azPagesSrc'), html = src ? src.innerHTML.trim() : '';
    root.innerHTML = html && /az-card/.test(html) ? html : card('Your pages', empty('No juror, staff or ambassador pages are linked to your profile.'));
  };

  /* ------------------------------------------------------------ photo detail (modal) */
  function openPhoto(id) {
    var m = document.createElement('div'); m.className = 'az-modal'; m.innerHTML = '<div class="az-mb" role="dialog" aria-modal="true" aria-label="Photograph analytics"><button type="button" class="az-x" aria-label="Close">&times;</button><div class="az-mc"><div class="az-note">Loading</div></div></div>';
    document.body.appendChild(m); document.body.classList.add('az-lock');
    var close = function () { m.remove(); document.body.classList.remove('az-lock'); document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key); m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.az-x')) close(); });
    api('photo', { image_id: id }).then(function (d) {
      var c = $('.az-mc', m);
      if (!d.success) { c.innerHTML = fail(d); return; }
      var p = d.photo, s = d.stats, r = s.range, L = s.lifetime;
      var o = '<div class="az-ph"><img src="' + esc(p.image_url) + '" alt="' + esc(p.title) + '"><div><h2>' + esc(p.title || 'Untitled') + '</h2><p class="az-sub">Uploaded ' + esc(String(p.created_at).slice(0, 10)) + '</p></div></div>';
      o += '<div class="az-kpis">' + kpi('Impressions', r.impressions, '', 'Last ' + d.range + ' days') + kpi('Opened', r.views) + kpi('Open rate', r.view_rate == null ? 'No data' : r.view_rate + '%') + kpi('Likes', p.lifetime_likes || 0, '', 'All time') + kpi('Lifetime opened', L.views) + kpi('Avg view', L.avg_view_s == null ? 'No data' : L.avg_view_s + ' s') + '</div>';
      o += card('Daily activity', line({ labels: d.labels, series: [{ n: 'Impressions', d: d.impressions, area: true }, { n: 'Opened', d: d.clicks, c: COLORS[1] }, { n: 'Likes', d: d.likes, c: COLORS[2] }], h: 200 }));
      var sr = d.sources, pl = d.places, g = '<div class="az-grid">';
      g += card('Where it was seen', donut([{ n: 'Personalised', v: sr.personalized }, { n: 'Followers', v: sr.following }, { n: 'Popular', v: sr.popular }, { n: 'Recommended', v: sr.recommended }, { n: 'Other', v: sr.other }].filter(function (x) { return x.v > 0; })));
      g += card('Countries', pl.countries.length ? hbars(pl.countries.slice(0, 6).map(function (x) { return { n: cname(x.name), v: x.impressions + x.views }; })) : empty('No data yet.'));
      g += card('Devices', pl.devices.length ? hbars(pl.devices.slice(0, 5).map(function (x) { return { n: x.name, v: x.impressions + x.views, c: COLORS[3] }; })) : empty('No data yet.'));
      c.innerHTML = o + g + '</div>'; bindCharts(c);
    });
  }

  /* ------------------------------------------------------------ shell */
  function renderTabs() {
    $('#azTabs').innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" class="' + (t[0] === st.tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
  }
  function show() {
    save(); renderTabs(); var tk = ++st.token, body = $('#azBody');
    body.className = 'az-tab az-t-' + st.tab; body.innerHTML = '';
    (T[st.tab] || T.overview)(body, tk); bindCharts(body);
    var on = $('#azTabs .on'); if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
  }
  function tools() {
    $('#azTools').innerHTML = '<label class="az-sel">Period <select id="azR">' + [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last year']].map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === st.range ? ' selected' : '') + (!B.pro && r[0] > 30 ? ' disabled' : '') + '>' + r[1] + (!B.pro && r[0] > 30 ? ' (Pro)' : '') + '</option>'; }).join('') + '</select></label><button type="button" class="az-btn" id="azRf">Refresh</button><a class="az-btn" href="/@' + encodeURIComponent(B.username) + '">My profile</a>';
    $('#azR').addEventListener('change', function () { st.range = +this.value; show(); });
    $('#azRf').addEventListener('click', function () { st.cache = {}; show(); });
  }
  function init() {
    tools();
    $('#azTabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (b) { st.tab = b.getAttribute('data-t'); show(); window.scrollTo({ top: 0 }); } });
    document.addEventListener('click', function (e) { var p = e.target.closest('[data-photo]'); if (p) openPhoto(p.getAttribute('data-photo')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var p = e.target.closest && e.target.closest('[data-photo]'); if (p) openPhoto(p.getAttribute('data-photo')); } });
    show();
    var ph = new URLSearchParams(location.search).get('photo'); if (ph) openPhoto(ph);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
