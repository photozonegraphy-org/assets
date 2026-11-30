/**
 * analytics.js  ->  https://cdn.photozonegraphy.com/js/profile-user-analytics.js   (user/analytics.php, logged-in only)
 * Sections are panels, not a long scroll. The address bar follows the sidebar: /user/analytics?section=growth&range=90&photo=123
 * Free: Overview (key stats, 7/30 days) + Customize. Pro / Verified: everything, every chart, every customization.
 * Settings are saved on this device (localStorage "pzg_ana_v4"); the background image is saved to the account.
 */
(function () {
  'use strict';
  var B = window.PZA_BOOT;
  if (!B || !B.loggedIn) return;
  var PRO = !!B.pro, UID = B.uid, T0 = B.totals || {};
  var LS = 'pzg_ana_v4', BASE = '/user/analytics';

  var FONTS = { system: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif', serif: 'Georgia,"Times New Roman",serif', rounded: 'ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,sans-serif', mono: 'ui-monospace,"SF Mono",Menlo,Consolas,monospace' };
  var THEMES = { light: ['Light', '#ffffff'], dark: ['Dark', '#151a23'], dim: ['Dim', '#1b2232'], forest: ['Forest', '#111d15'], ocean: ['Ocean', '#0d1d2e'], rose: ['Rose', '#22121a'] };
  var FREE_THEMES = ['light', 'dark'], FREE_ACC = ['#2f6fed', '#dc2626'];
  var ACCENTS = ['#2f6fed', '#dc2626', '#16a34a', '#0891b2', '#b8872c', '#d97706', '#db2777', '#7c3aed'];
  var KPIS = { followers: 'Followers', likes: 'Likes', views: 'Profile views', impressions: 'Impressions', photos: 'Photos', engagement: 'Engagement rate', avglikes: 'Avg likes per photo', approval: 'Approval rate', following: 'Following' };
  var DEF = {
    theme: 'light', accent: '#2f6fed', card: 'solid', density: 'comfortable', radius: 12, font: 'system', fs: 14, chart: 'area', smooth: true, grid: true, palette: 'accent', compare: false, range: 30,
    numfmt: 'compact', kpis: ['followers', 'likes', 'views', 'photos'], sbOrder: [], sbHidden: [], sbRail: false, bgOp: 70, bgBlur: 0, bgDim: 35
  };
  var SECS = [
    { id: 'overview', l: 'Overview', i: 'grid', pro: false, rng: true, d: 'Your key numbers at a glance.' },
    { id: 'growth', l: 'Followers', i: 'users', pro: true, rng: true, d: 'How your audience is growing.' },
    { id: 'engagement', l: 'Engagement', i: 'heart', pro: true, rng: true, d: 'Likes over time and the best moments to post.' },
    { id: 'views', l: 'Profile views', i: 'eye', pro: true, rng: true, d: 'Who is visiting your profile.' },
    { id: 'photos', l: 'Photos', i: 'image', pro: true, rng: true, d: 'Every photo ranked, with a deep dive on each.' },
    { id: 'content', l: 'Content', i: 'layers', pro: true, d: 'Which categories and tags work best for you.' },
    { id: 'reach', l: 'Reach', i: 'route', pro: true, rng: true, d: 'Where your photos are being seen.' },
    { id: 'audience', l: 'Audience', i: 'globe', pro: true, d: 'Who your followers are and where they are from.' },
    { id: 'customize', l: 'Customize', i: 'sliders', pro: false, d: 'Make this dashboard yours.' }
  ];
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/>',
    pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }

  /* ---------------- small utils ---------------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hexRgb(h) { var n = parseInt(String(h).replace('#', ''), 16) || 0; return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function rgba(h, a) { return 'rgba(' + hexRgb(h) + ',' + a + ')'; }
  function mix(h, t) { var n = parseInt(h.replace('#', ''), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, f = function (c) { return Math.round(c + (255 - c) * t); }; return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
  function debounce(fn, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a); }, ms); }; }
  function sum(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }
  function timeAgo(iso) {
    if (!iso) return '';
    var d = new Date(iso.indexOf('T') > -1 || /Z$/.test(iso) ? iso : iso.replace(' ', 'T') + 'Z'), s = Math.floor((Date.now() - d) / 1000);
    if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 604800) return Math.floor(s / 86400) + 'd ago';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  var toastT;
  function toast(html) {
    var c = $('#pzaToasts'); if (!c) return; c.innerHTML = '<div class="toast">' + html + '</div>';
    clearTimeout(toastT); toastT = setTimeout(function () { c.innerHTML = ''; }, 3600);
  }
  var UPGRADE = ' <a href="/membership">See plans</a>';

  /* ---------------- settings ---------------- */
  function sanitize(s) {
    var o = Object.assign({}, DEF, s || {});
    if (!THEMES[o.theme]) o.theme = 'light';
    if (!/^#[0-9a-f]{6}$/i.test(o.accent)) o.accent = DEF.accent;
    o.kpis = (Array.isArray(o.kpis) ? o.kpis : DEF.kpis).slice();
    o.sbOrder = (Array.isArray(o.sbOrder) ? o.sbOrder : []).slice(); o.sbHidden = (Array.isArray(o.sbHidden) ? o.sbHidden : []).slice();
    o.kpis = o.kpis.filter(function (k) { return KPIS[k]; });
    if (![7, 30, 90, 365].includes(+o.range)) o.range = 30; o.range = +o.range;
    ['radius', 'fs', 'bgOp', 'bgBlur', 'bgDim'].forEach(function (k) { o[k] = +o[k] || DEF[k]; });
    o.radius = Math.max(4, Math.min(24, o.radius)); o.fs = Math.max(12, Math.min(18, o.fs));
    if (!PRO) {
      if (FREE_THEMES.indexOf(o.theme) < 0) o.theme = 'light';
      if (FREE_ACC.indexOf(o.accent) < 0) o.accent = DEF.accent;
      o.card = 'solid'; o.density = 'comfortable'; o.radius = 12; o.font = 'system'; o.fs = 14; o.chart = 'area'; o.smooth = true; o.grid = true; o.palette = 'accent';
      o.compare = false; o.kpis = DEF.kpis.slice(); o.sbOrder = []; o.sbHidden = []; o.range = Math.min(o.range, 30);
    }
    return o;
  }
  var S;
  try { S = sanitize(JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { S = sanitize({}); }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  var bgUrl = B.bg || '';
  function apply() {
    var r = document.documentElement, st = r.style;
    r.setAttribute('data-theme', S.theme); r.setAttribute('data-card', S.card); r.setAttribute('data-density', S.density);
    st.setProperty('--accent', S.accent); st.setProperty('--accent-rgb', hexRgb(S.accent)); st.setProperty('--radius', S.radius + 'px');
    st.setProperty('--fs', S.fs + 'px'); st.setProperty('--ff', FONTS[S.font] || FONTS.system);
    st.setProperty('--bg-op', S.bgOp / 100); st.setProperty('--bg-blur', S.bgBlur + 'px'); st.setProperty('--bg-dim', S.bgDim / 100);
    var bg = $('#pzaBg'); if (bg) bg.style.backgroundImage = (PRO && bgUrl) ? 'url("' + bgUrl.replace(/"/g, '%22') + '")' : '';
    r.setAttribute('data-bg', (PRO && bgUrl) ? '1' : '');
    var lay = $('#pzaLayout'); if (lay) lay.classList.toggle('rail', !!S.sbRail);
    var tc = $('meta[name=theme-color]'); if (tc) tc.setAttribute('content', S.theme === 'light' ? '#ffffff' : '#111111');
  }

  /* ---------------- router ---------------- */
  var side = $('#pzaSide'), main = $('#pzaMain'), cur = 'overview', range = S.range, photoId = 0, rid = 0, editing = false, metric = 'followers', lastCsv = null;
  function secById(id) { return SECS.filter(function (s) { return s.id === id; })[0]; }
  function readUrl() {
    var p = new URLSearchParams(location.search), s = p.get('section'), r = +p.get('range');
    cur = secById(s) ? s : 'overview';
    range = [7, 30, 90, 365].includes(r) ? r : S.range; if (!PRO && range > 30) range = 30;
    photoId = +p.get('photo') || 0;
  }
  function urlFor(sec, o) {
    o = o || {}; var q = new URLSearchParams(), sc = secById(sec);
    if (sec !== 'overview') q.set('section', sec);
    if (sc.rng && (o.range || range) !== S.range) q.set('range', o.range || range);
    if (sec === 'photos' && (o.photo !== undefined ? o.photo : photoId)) q.set('photo', o.photo !== undefined ? o.photo : photoId);
    var s = q.toString(); return BASE + (s ? '?' + s : '');
  }
  function go(sec, push) {
    cur = sec; photoId = 0; closeDrawer(true);
    if (push !== false) history.pushState({}, '', urlFor(sec));
    render(); if (window.innerWidth <= 900) { var t = side.getBoundingClientRect().top + window.scrollY - 70; if (window.scrollY > t) window.scrollTo({ top: Math.max(0, t), behavior: 'smooth' }); }
  }
  window.addEventListener('popstate', function () { readUrl(); closeDrawer(true); render(); });

  /* ---------------- sidebar ---------------- */
  function orderedSecs() {
    var base = SECS.filter(function (s) { return s.id !== 'customize'; }), ord = S.sbOrder || [];
    base.sort(function (a, b) { var x = ord.indexOf(a.id), y = ord.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    return base;
  }
  function itemHtml(s, i, n) {
    var hid = (S.sbHidden || []).indexOf(s.id) > -1, locked = s.pro && !PRO;
    if (editing && s.id !== 'customize') {
      return '<div class="sb-item' + (hid ? ' hid' : '') + '">' + ic(s.i) + '<span class="sb-label">' + s.l + '</span><span class="sb-ed">' +
        '<button type="button" data-mv="' + s.id + '" data-d="-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + ic('up') + '</button>' +
        '<button type="button" data-mv="' + s.id + '" data-d="1" aria-label="Move down"' + (i === n - 1 ? ' disabled' : '') + '>' + ic('down') + '</button>' +
        '<button type="button" data-eye="' + s.id + '" aria-label="' + (hid ? 'Show' : 'Hide') + '">' + ic(hid ? 'eyeoff' : 'eye') + '</button></span></div>';
    }
    return '<a class="sb-item" href="' + urlFor(s.id, { photo: 0 }) + '" data-sec="' + s.id + '"' + (cur === s.id ? ' aria-current="page"' : '') + ' title="' + s.l + '">' + ic(s.i) +
      '<span class="sb-label">' + s.l + '</span>' + (locked ? '<span class="sb-lock" title="Pro / Verified">' + ic('lock') + '</span>' : '') + '</a>';
  }
  function renderSide() {
    var list = orderedSecs(), vis = editing ? list : list.filter(function (s) { return (S.sbHidden || []).indexOf(s.id) < 0 || s.id === cur; });
    side.className = 'pza-side' + (editing ? ' editing' : '');
    side.innerHTML = vis.map(function (s, i) { return itemHtml(s, i, vis.length); }).join('') + '<div class="sb-sep"></div>' + itemHtml(secById('customize')) +
      '<div class="sb-sep"></div><div class="sb-tools">' + (PRO ? '<button type="button" id="sbEdit" aria-pressed="' + editing + '" title="Reorder or hide sections">' + ic('pencil') + '<span>' + (editing ? 'Done' : 'Edit') + '</span></button>' : '') +
      '<button type="button" id="sbRail" aria-pressed="' + !!S.sbRail + '" title="Collapse sidebar">' + ic('panel') + '<span>Collapse</span></button></div>';
  }
  side.addEventListener('click', function (e) {
    var t = e.target;
    var mv = t.closest('[data-mv]'), eye = t.closest('[data-eye]');
    if (mv) { var l = orderedSecs().map(function (s) { return s.id; }), i = l.indexOf(mv.dataset.mv), j = i + (+mv.dataset.d); if (j >= 0 && j < l.length) { l.splice(j, 0, l.splice(i, 1)[0]); S.sbOrder = l; save(); renderSide(); } return; }
    if (eye) { var h = S.sbHidden || [], k = h.indexOf(eye.dataset.eye); if (k > -1) h.splice(k, 1); else h.push(eye.dataset.eye); S.sbHidden = h; save(); renderSide(); return; }
    if (t.closest('#sbEdit')) { editing = !editing; renderSide(); return; }
    if (t.closest('#sbRail')) { S.sbRail = !S.sbRail; save(); apply(); renderSide(); return; }
    var a = t.closest('a[data-sec]');
    if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button)) { e.preventDefault(); if (a.dataset.sec !== cur) go(a.dataset.sec); }
  });

  /* ---------------- data ---------------- */
  var cache = {};
  function get(action, p) {
    var q = new URLSearchParams(Object.assign({ action: action }, p || {})).toString(), c = cache[q];
    if (c && Date.now() - c.t < 120000) return c.p;
    var pr = fetch('/user/analytics_api?' + q, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return { success: false, error: 'network' }; })
      .then(function (d) { if (!d || !d.success) delete cache[q]; return d || { success: false }; });
    cache[q] = { t: Date.now(), p: pr }; return pr;
  }
  function stale(id) { return id !== rid; }

  /* ---------------- charts ---------------- */
  var charts = [], dCharts = [], chartP = null;
  function chartReady() {
    if (window.Chart) return Promise.resolve(true);
    if (!chartP) chartP = new Promise(function (res) {
      var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
      s.onload = function () { res(true); }; s.onerror = function () { res(false); }; document.head.appendChild(s);
    });
    return chartP;
  }
  function destroyCharts(list) { (list || charts).forEach(function (c) { try { c.destroy(); } catch (e) { /* ignore */ } }); if (list) list.length = 0; else charts = []; }
  function cv() { var cs = getComputedStyle(document.documentElement), g = function (n) { return cs.getPropertyValue(n).trim(); }; return { t2: g('--text-2'), t3: g('--text-3'), line: g('--line'), surf: g('--surface'), text: g('--text') }; }
  function pal() {
    var a = S.accent;
    if (S.palette === 'vivid') return ['#2f6fed', '#16a34a', '#dc2626', '#d97706', '#0891b2', '#7c3aed'];
    if (S.palette === 'mono') return [a, mix(a, .35), mix(a, .55), mix(a, .7), mix(a, .8)];
    return [a, '#16a34a', '#d97706', '#0891b2', '#dc2626', '#7c3aed'];
  }
  function fmtN(n) { n = +n || 0; if (S.numfmt === 'full' || Math.abs(n) < 1000) return n.toLocaleString(); return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n); }
  function fd(d, long) {
    var x = new Date(d + 'T00:00:00');
    return x.toLocaleDateString(undefined, long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : (range > 120 ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' }));
  }
  function seriesChart(el, labels, sets, o, reg) {
    o = o || {}; if (!el) return Promise.resolve();
    return chartReady().then(function (ok) {
      if (!ok || !document.body.contains(el)) return;
      var c = cv(), P = pal(), type = o.type || S.chart, bar = type === 'bar';
      var ds = sets.map(function (s, i) {
        var col = s.color || P[i % P.length], isBar = (s.type || (bar ? 'bar' : 'line')) === 'bar';
        return {
          type: s.type || (bar ? 'bar' : 'line'), label: s.label, data: s.data, borderColor: col, borderWidth: isBar ? 0 : 2, borderDash: s.dash ? [5, 4] : undefined, pointRadius: 0, pointHoverRadius: 4,
          tension: S.smooth ? .35 : 0, borderRadius: 3, order: s.dash ? 0 : 1, stack: o.stacked ? 'a' : undefined,
          fill: !isBar && !s.dash && (type === 'area' || o.stacked) ? (o.stacked ? true : 'origin') : false,
          backgroundColor: isBar ? col : function (ctx) { var ch = ctx.chart; if (!ch.chartArea) return rgba(col, .15); var g = ch.ctx.createLinearGradient(0, ch.chartArea.top, 0, ch.chartArea.bottom); g.addColorStop(0, rgba(col, o.stacked ? .55 : .28)); g.addColorStop(1, rgba(col, o.stacked ? .25 : 0)); return g; }
        };
      });
      var ch = new window.Chart(el.getContext('2d'), {
        type: bar ? 'bar' : 'line', data: { labels: labels, datasets: ds }, options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, animation: { duration: 500 },
          plugins: {
            legend: { display: sets.length > 1, position: 'top', align: 'end', labels: { color: c.t2, boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 11 } } },
            tooltip: { backgroundColor: c.surf, titleColor: c.text, bodyColor: c.t2, borderColor: c.line, borderWidth: 1, padding: 10, cornerRadius: 8, callbacks: { title: function (it) { var l = labels[it[0].dataIndex]; return /^\d{4}-\d\d-\d\d$/.test(l) ? fd(l, true) : l; }, label: function (it) { return ' ' + it.dataset.label + ': ' + (+it.parsed.y).toLocaleString(); } } }
          },
          scales: {
            x: { stacked: !!o.stacked, grid: { display: false }, border: { display: false }, ticks: { color: c.t3, maxTicksLimit: 7, maxRotation: 0, callback: function (v) { var l = labels[v]; return /^\d{4}-\d\d-\d\d$/.test(l) ? fd(l) : l; } } },
            y: { stacked: !!o.stacked, beginAtZero: true, grid: { display: S.grid, color: c.line }, border: { display: false }, ticks: { color: c.t3, precision: 0, maxTicksLimit: 5, callback: function (v) { return fmtN(v); } } }
          }
        }
      });
      (reg || charts).push(ch);
    });
  }
  function donut(el, labels, data, cols, reg) {
    if (!el) return Promise.resolve();
    return chartReady().then(function (ok) {
      if (!ok || !document.body.contains(el)) return;
      var c = cv();
      (reg || charts).push(new window.Chart(el.getContext('2d'), {
        type: 'doughnut', data: { labels: labels, datasets: [{ data: data, backgroundColor: cols, borderColor: c.surf, borderWidth: 2, hoverOffset: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '68%', animation: { duration: 500 }, plugins: { legend: { display: false }, tooltip: { backgroundColor: c.surf, titleColor: c.text, bodyColor: c.t2, borderColor: c.line, borderWidth: 1, padding: 8 } } }
      }));
    });
  }
  function spark(a, col) {
    if (!a || a.length < 2) return '';
    var mx = Math.max.apply(null, a), mn = Math.min.apply(null, a), pts = a.map(function (v, i) { return (i / (a.length - 1) * 100).toFixed(1) + ',' + (28 - ((v - mn) / ((mx - mn) || 1)) * 24).toFixed(1); }).join(' ');
    return '<svg class="sp" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }

  /* ---------------- shared view bits ---------------- */
  function rangeLabel() { return range === 365 ? '12 months' : range + ' days'; }
  function delta(c, p) {
    if (!p && !c) return '<span class="dl">0%</span>'; if (!p) return '<span class="dl up">New</span>';
    var v = Math.round((c - p) / p * 100); return '<span class="dl ' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '+' : '') + v + '%</span>';
  }
  function head(sec, extra) {
    var s = secById(sec), seg = '';
    if (s.rng) {
      seg = '<div class="seg" role="group" aria-label="Date range">' + [[7, '7D'], [30, '30D'], [90, '90D'], [365, '1Y']].map(function (r) {
        var off = !PRO && r[0] > 30; return '<button type="button" data-act="range" data-r="' + r[0] + '" aria-pressed="' + (range === r[0]) + '"' + (off ? ' disabled title="Pro / Verified"' : '') + '>' + r[1] + '</button>';
      }).join('') + '</div>';
    }
    return '<div class="sec-head"><div><h2>' + s.l + '</h2><p>' + s.d + '</p></div><div class="sec-tools">' + (extra || '') + seg + '</div></div>';
  }
  var cmpToggle = function () { return PRO ? '<label class="switch"><input type="checkbox" data-set="compare"' + (S.compare ? ' checked' : '') + '> Compare to previous period</label>' : ''; };
  var csvBtn = function () { return PRO ? '<button type="button" class="btn btn-sm" data-act="export">' + ic('download') + ' CSV</button>' : ''; };
  function tile(v, l) { return '<div class="card tile"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function bars(items, key, sub) {
    var mx = Math.max.apply(null, items.map(function (i) { return i[key]; }).concat([1]));
    return '<div class="bars">' + items.map(function (i) { return '<div class="bar" title="' + esc(sub ? sub(i) : '') + '"><span class="bar-l">' + esc(i.name) + '</span><span class="bar-t"><i data-w="' + Math.round(i[key] / mx * 100) + '"></i></span><span class="bar-v">' + fmtN(i[key]) + '</span></div>'; }).join('') + '</div>';
  }
  function growBars() { requestAnimationFrame(function () { document.querySelectorAll('.bar-t i[data-w]').forEach(function (e) { e.style.width = e.dataset.w + '%'; }); }); }
  function emptyNote(t) { return '<p class="note">' + t + '</p>'; }
  function errView(d, retry) {
    if (d && d.error === 'pro_required') return lockView(secById(cur));
    var msg = d && d.error === 'login_required' ? 'Your session expired. Please sign in again.' : 'We couldn\u2019t load this right now.';
    main.innerHTML = head(cur) + '<div class="card lock"><h3>' + msg + '</h3><p>Check your connection and try again.</p><button class="btn btn-primary" data-act="' + (d && d.error === 'login_required' ? 'reload' : 'retry') + '">' + (d && d.error === 'login_required' ? 'Reload' : 'Try again') + '</button></div>';
  }
  function lockView(s) {
    main.innerHTML = head(s.id) + '<div class="card lock"><div class="lock-prev" aria-hidden="true">' + [30, 55, 40, 70, 50, 85, 60, 95, 75, 100].map(function (h) { return '<i style="height:' + h + '%"></i>'; }).join('') + '</div>' +
      '<h3>' + s.l + ' is for Pro and Verified members</h3><p>' + s.d + ' Upgrade to unlock every chart, longer date ranges, comparisons, CSV export and full customization.</p><a class="btn btn-primary" href="/membership">See plans</a></div>';
  }
  function pager(box, fetchPage, row, empty) {
    var off = 0, busy = false;
    box.innerHTML = '<div class="people"></div><div class="more"></div>';
    var list = $('.people', box), more = $('.more', box);
    function load() {
      if (busy) return; busy = true; more.innerHTML = '';
      fetchPage(off).then(function (r) {
        busy = false;
        if (!r) { if (!off) list.innerHTML = emptyNote('Could not load this list.'); return; }
        if (r.note) { list.innerHTML = emptyNote(r.note); return; }
        if (!r.items.length && !off) { list.innerHTML = emptyNote(empty); return; }
        list.insertAdjacentHTML('beforeend', r.items.map(row).join(''));
        off = r.next; if (r.more) { more.innerHTML = '<button class="btn" type="button">Load more</button>'; $('button', more).onclick = load; }
      });
    }
    load();
  }
  var personRow = function (u) {
    return '<a class="person" href="/profile/' + encodeURIComponent(u.username) + '"><span class="ava">' + (u.img ? '<img src="' + esc(u.img) + '" alt="" loading="lazy">' : ic('user')) + '</span><span><b>' + esc(u.name) + '</b><small>' + esc(u.sub) + '</small></span><time>' + esc(u.time) + '</time></a>';
  };
  function followersPage(off) {
    return fetch('/get_analytics_followers?uid=' + UID + '&offset=' + off + '&limit=8', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.success) return null;
      return { items: d.followers.map(function (u) { return { username: u.username, name: u.full_name, img: u.profile_image, sub: '@' + u.username, time: timeAgo(u.followed_at) }; }), more: !!d.has_more, next: off + d.followers.length };
    }).catch(function () { return null; });
  }
  function viewersPage(off) {
    return fetch('/get_profile_views?user_id=' + UID + '&offset=' + off, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.success) return null;
      if (d.is_owner_verified === false) return { note: 'Seeing individual visitors needs a Verified profile.' };
      return { items: d.views.map(function (v) { return v.is_registered ? { username: v.viewer_username, name: v.viewer_name, img: v.viewer_avatar, sub: '@' + v.viewer_username, time: timeAgo(v.viewed_at) } : { username: '', name: 'Guest visitor', img: '', sub: v.viewer_country || 'Not signed in', time: timeAgo(v.viewed_at) }; }), more: !!d.has_more, next: d.next_offset != null ? d.next_offset : off + d.views.length };
    }).catch(function () { return null; });
  }
  function exportCsv() {
    if (!lastCsv) return; var rows = [['Date'].concat(lastCsv.cols.map(function (c) { return c.h; }))];
    lastCsv.labels.forEach(function (l, i) { rows.push([l].concat(lastCsv.cols.map(function (c) { return c.data[i] == null ? '' : c.data[i]; }))); });
    var blob = new Blob([rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n')], { type: 'text/csv' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'photozone-' + lastCsv.name + '-' + range + 'd.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------------- sections ---------------- */
  var VIEWS = {}, lastOv = null, ph = { sort: 'likes', dir: 'desc', q: '', off: 0 };
  var MET = { followers: 'Followers', likes: 'Likes', views: 'Profile views', impressions: 'Impressions' };
  var pctTxt = function (c, p) { if (!p) return ''; var v = Math.round((c - p) / p * 100); return ' (' + (v > 0 ? '+' : '') + v + '% vs the previous period)'; };

  function kpiDefs(d) {
    var k = d.kpi, t = d.totals || T0, sr = d.series, rl = rangeLabel(), a = S.accent;
    var ratio = function (x, y) { return y ? Math.round(x / y * 1000) / 10 : 0; };
    var tot = (t.photos || 0) + (t.pending || 0) + (t.rejected || 0);
    return {
      followers: { v: fmtN(t.followers), c: k.followers.cur, p: k.followers.prev, sub: '+' + fmtN(k.followers.cur) + ' in ' + rl, sp: sr && sr.followers.cur },
      likes: { v: fmtN(t.likes), c: k.likes.cur, p: k.likes.prev, sub: '+' + fmtN(k.likes.cur) + ' in ' + rl, sp: sr && sr.likes.cur },
      views: { v: fmtN(t.views), c: k.views.cur, p: k.views.prev, sub: '+' + fmtN(k.views.cur) + ' in ' + rl, sp: sr && sr.views.cur },
      impressions: { v: fmtN(k.impressions.cur), c: k.impressions.cur, p: k.impressions.prev, sub: 'in ' + rl, sp: sr && sr.impressions.cur },
      photos: { v: fmtN(t.photos), c: k.uploads.cur, p: k.uploads.prev, sub: '+' + k.uploads.cur + ' uploaded in ' + rl },
      engagement: { v: ratio(k.likes.cur, k.views.cur) + '%', c: ratio(k.likes.cur, k.views.cur), p: ratio(k.likes.prev, k.views.prev), sub: 'likes per 100 views' },
      avglikes: { v: t.photos ? (t.likes / t.photos).toFixed(1) : '0', sub: 'across ' + fmtN(t.photos) + ' photos' },
      approval: { v: tot ? Math.round(t.photos / tot * 100) + '%' : '0%', sub: (t.pending || 0) + ' pending, ' + (t.rejected || 0) + ' rejected' },
      following: { v: fmtN(t.following), sub: 'accounts you follow' },
      _a: a
    };
  }
  function kpiCard(x, label) {
    return '<div class="card kpi"><span class="kpi-l">' + label + '</span><span class="kpi-v">' + x.v + '</span><span class="kpi-s">' + (x.c != null ? delta(x.c, x.p) : '') + '<span>' + x.sub + '</span></span>' + (x.sp ? spark(x.sp, S.accent) : '') + '</div>';
  }
  function insights(d) {
    var k = d.kpi, s = d.series, o = [], rl = rangeLabel();
    o.push('<strong>' + fmtN(k.followers.cur) + '</strong> new follower' + (k.followers.cur === 1 ? '' : 's') + ' in the last ' + rl + pctTxt(k.followers.cur, k.followers.prev) + '.');
    var lk = s.likes.cur, mx = Math.max.apply(null, lk.concat([0]));
    if (mx > 0) o.push('Your best day for likes was <strong>' + fd(d.labels[lk.indexOf(mx)], true) + '</strong> with <strong>' + mx + '</strong>.');
    if (k.views.cur > 0) o.push('Roughly <strong>' + (k.likes.cur / k.views.cur * 100).toFixed(1) + '</strong> likes for every 100 profile views.');
    if (k.impressions.cur > 0) o.push('Your photos were shown <strong>' + fmtN(k.impressions.cur) + '</strong> times' + pctTxt(k.impressions.cur, k.impressions.prev) + '.');
    return '<ul class="insights">' + o.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
  }
  function drawMain() {
    if (!lastOv || !lastOv.series) return;
    var sr = lastOv.series[metric], sets = [{ label: MET[metric], data: sr.cur }];
    if (S.compare) sets.push({ label: 'Previous period', data: sr.prev, dash: true, color: cv().t3, type: 'line' });
    seriesChart($('#cMain'), lastOv.labels, sets);
  }

  VIEWS.overview = function (id) {
    get('overview', { range: range }).then(function (d) {
      if (stale(id)) return; if (!d.success) return errView(d);
      lastOv = d; var K = kpiDefs(d), keys = PRO ? S.kpis : DEF.kpis;
      var h = head('overview', PRO ? cmpToggle() + csvBtn() : '');
      h += keys.length ? '<div class="kpis">' + keys.map(function (k) { return kpiCard(K[k], KPIS[k]); }).join('') + '</div>' : emptyNote('No cards selected. Pick some in Customize.');
      if (PRO && d.series) {
        h += '<div class="card"><div class="tabs" role="group" aria-label="Metric">' + Object.keys(MET).map(function (m) { return '<button type="button" data-act="metric" data-m="' + m + '" aria-pressed="' + (metric === m) + '">' + MET[m] + '</button>'; }).join('') + '</div><div class="chart lg"><canvas id="cMain"></canvas></div></div>' +
          '<div class="card" style="margin-top:var(--gap)"><h3>Highlights</h3>' + insights(d) + '</div>';
        lastCsv = { name: 'overview', labels: d.labels, cols: Object.keys(MET).map(function (m) { return { h: MET[m], data: d.series[m].cur }; }) };
      } else {
        h += '<div class="card lock"><h3>See the full picture</h3><p>Daily charts, previous-period comparison, per-photo stats, reach, audience, CSV export and complete customization are included with Pro and Verified.</p><a class="btn btn-primary" href="/membership">See plans</a></div>';
      }
      main.innerHTML = h; drawMain();
    });
  };

  VIEWS.growth = function (id) {
    get('overview', { range: range }).then(function (d) {
      if (stale(id)) return; if (!d.success) return errView(d);
      var s = d.series, cur = s.followers.cur, prev = s.followers.prev, n = sum(cur), mx = Math.max.apply(null, cur.concat([0]));
      main.innerHTML = head('growth', cmpToggle() + csvBtn()) + '<div class="tiles">' + tile(fmtN(d.totals.followers), 'Total followers') + tile('+' + fmtN(n), 'New in ' + rangeLabel()) + tile((n / range).toFixed(1), 'Average per day') +
        tile(mx ? fd(d.labels[cur.indexOf(mx)]) + ' (' + mx + ')' : '\u2013', 'Best day') + tile(delta(n, sum(prev)), 'vs previous period') + '</div>' +
        '<div class="grid g2"><div class="card"><h3>New followers per day</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card"><h3>Total followers</h3><div class="chart"><canvas id="c2"></canvas></div></div></div>' +
        '<div class="card" style="margin-top:var(--gap)"><h3>Recent followers</h3><div id="fl"></div></div>';
      lastCsv = { name: 'followers', labels: d.labels, cols: [{ h: 'New followers', data: cur }, { h: 'Total followers', data: s.followers_total }] };
      var sets = [{ label: 'New followers', data: cur, type: S.chart === 'bar' ? 'bar' : undefined }];
      if (S.compare) sets.push({ label: 'Previous period', data: prev, dash: true, color: cv().t3, type: 'line' });
      seriesChart($('#c1'), d.labels, sets, { type: 'bar' }); seriesChart($('#c2'), d.labels, [{ label: 'Total followers', data: s.followers_total }], { type: S.chart === 'bar' ? 'line' : S.chart });
      pager($('#fl'), followersPage, personRow, 'No followers yet. Keep sharing your work.');
    });
  };

  function heatHtml(heat) {
    var off = Math.round(-new Date().getTimezoneOffset() / 60), g = [], d, h, days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (d = 0; d < 7; d++) g.push(new Array(24).fill(0));
    for (d = 0; d < 7; d++) for (h = 0; h < 24; h++) { var t = h + off, ld = (((d + Math.floor(t / 24)) % 7) + 7) % 7, lh = ((t % 24) + 24) % 24; g[ld][lh] += (heat[d] && heat[d][h]) || 0; }
    var mx = 0, bd = 0, bh = 0; g.forEach(function (r, i) { r.forEach(function (v, j) { if (v > mx) { mx = v; bd = i; bh = j; } }); });
    var cells = '<span></span>' + Array.apply(null, Array(24)).map(function (_, i) { return '<span class="h">' + (i % 6 === 0 ? i : '') + '</span>'; }).join('');
    g.forEach(function (r, i) { cells += '<span>' + days[i] + '</span>' + r.map(function (v, j) { return '<i title="' + days[i] + ' ' + j + ':00, ' + v + ' like' + (v === 1 ? '' : 's') + '" style="background:rgba(var(--accent-rgb),' + (mx ? (.07 + .93 * v / mx).toFixed(2) : .07) + ')"></i>'; }).join(''); });
    return { html: '<div class="hm-scroll"><div class="hm">' + cells + '</div></div>', best: mx ? 'Your photos got the most likes on <strong>' + days[bd] + 's around ' + bh + ':00</strong> (your local time, last 90 days).' : 'Not enough likes yet to find your best time.' };
  }

  VIEWS.engagement = function (id) {
    Promise.all([get('overview', { range: range }), get('schedule')]).then(function (r) {
      if (stale(id)) return; var d = r[0], sc = r[1]; if (!d.success) return errView(d);
      var lk = d.series.likes.cur, n = sum(lk), mx = Math.max.apply(null, lk.concat([0])), t = d.totals, hm = sc && sc.success ? heatHtml(sc.heat) : null;
      main.innerHTML = head('engagement', cmpToggle() + csvBtn()) + '<div class="tiles">' + tile(fmtN(t.likes), 'Total likes') + tile('+' + fmtN(n), 'Likes in ' + rangeLabel()) + tile((n / range).toFixed(1), 'Average per day') +
        tile(mx ? fd(d.labels[lk.indexOf(mx)]) + ' (' + mx + ')' : '\u2013', 'Best day') + tile(delta(n, sum(d.series.likes.prev)), 'vs previous period') + '</div>' +
        '<div class="grid g3"><div class="card"><h3>Likes per day</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card"><h3>Photo status</h3><div class="donut"><div class="chart"><canvas id="c2"></canvas></div><div class="legend" id="lg"></div></div></div></div>' +
        '<div class="card" style="margin-top:var(--gap)"><h3>Best time to post <small>when your photos get liked</small></h3>' + (hm ? hm.html + '<p class="note" style="margin-top:10px">' + hm.best + '</p>' : emptyNote('Not available right now.')) + '</div>';
      lastCsv = { name: 'likes', labels: d.labels, cols: [{ h: 'Likes', data: lk }] };
      var sets = [{ label: 'Likes', data: lk, type: S.chart === 'bar' ? 'bar' : undefined }];
      if (S.compare) sets.push({ label: 'Previous period', data: d.series.likes.prev, dash: true, color: cv().t3, type: 'line' });
      seriesChart($('#c1'), d.labels, sets);
      var P = pal(), st = [['Approved', t.photos], ['Pending', t.pending], ['Rejected', t.rejected]];
      $('#lg').innerHTML = st.map(function (x, i) { return '<div><i style="background:' + P[i] + '"></i>' + x[0] + '<b>' + x[1] + '</b></div>'; }).join('');
      donut($('#c2'), st.map(function (x) { return x[0]; }), st.map(function (x) { return x[1]; }), P);
    });
  };

  VIEWS.views = function (id) {
    get('overview', { range: range }).then(function (d) {
      if (stale(id)) return; if (!d.success) return errView(d);
      var impressions = d.series.profile_impressions.cur;
      var v = d.series.views.cur, n = sum(v), mx = Math.max.apply(null, v.concat([0]));
      main.innerHTML = head('views', cmpToggle() + csvBtn()) + '<div class="tiles">' + tile(fmtN(sum(impressions)), 'Profile impressions') + tile('+' + fmtN(n), 'Views in ' + rangeLabel()) + tile((n / range).toFixed(1), 'Average per day') +
        tile(mx ? fd(d.labels[v.indexOf(mx)]) + ' (' + mx + ')' : '\u2013', 'Best day') + tile(delta(n, sum(d.series.views.prev)), 'vs previous period') + '</div>' +
        '<div class="card"><h3>Profile reach per day</h3><div class="chart lg"><canvas id="c1"></canvas></div></div><div class="card" style="margin-top:var(--gap)"><h3>Recent visitors</h3><div id="vl"></div></div>';
      lastCsv = { name: 'profile-views', labels: d.labels, cols: [{ h: 'Views', data: v }, { h: 'Profile impressions', data: impressions }] };
      var sets = [{ label: 'Views', data: v }, { label: 'Profile impressions', data: impressions, color: cv().t3 }]; if (S.compare) sets.push({ label: 'Previous period', data: d.series.views.prev, dash: true, color: cv().t3, type: 'line' });
      seriesChart($('#c1'), d.labels, sets); pager($('#vl'), viewersPage, personRow, 'No profile views recorded yet.');
    });
  };

  /* photos */
  VIEWS.photos = function (id) {
    main.innerHTML = head('photos') + '<div class="toolbar"><input class="input" id="phQ" type="search" placeholder="Search your photos" value="' + esc(ph.q) + '" aria-label="Search photos">' +
      '<select class="select" id="phS" aria-label="Sort">' + [['likes', 'Most liked'], ['impressions', 'Most seen'], ['new', 'Newest'], ['title', 'Title']].map(function (o) { return '<option value="' + o[0] + '"' + (ph.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<button class="btn" type="button" id="phD" aria-label="Toggle sort direction">' + (ph.dir === 'desc' ? 'High to low' : 'Low to high') + '</button></div>' +
      '<div class="card"><div class="prow hd"><span></span><span>Photo</span><span class="n">Likes</span><span class="n imp">Seen (' + rangeLabel() + ')</span><span class="n dt">Uploaded</span></div><div id="phList"></div><div class="more" id="phMore"></div></div>';
    loadPhotos(id, true); if (photoId) openPhoto(photoId);
  };
  function loadPhotos(id, reset) {
    if (reset) { ph.off = 0; $('#phList').innerHTML = ''; $('#phMore').innerHTML = ''; }
    get('photos', { sort: ph.sort, dir: ph.dir, q: ph.q, offset: ph.off, range: range }).then(function (d) {
      if (stale(id) || !$('#phList')) return; if (!d.success) { $('#phList').innerHTML = emptyNote('Could not load your photos.'); return; }
      if (!d.photos.length && !ph.off) { $('#phList').innerHTML = emptyNote(ph.q ? 'No photos match your search.' : 'No approved photos yet.'); return; }
      $('#phList').insertAdjacentHTML('beforeend', d.photos.map(function (p) {
        return '<div class="prow" data-act="photo" data-id="' + p.id + '" tabindex="0" role="button"><img src="' + esc(p.image_url) + '" alt="" loading="lazy"><span class="t">' + esc(p.title || 'Untitled') + '</span><span class="n">' + fmtN(p.likes) + '</span><span class="n imp">' + fmtN(p.impressions) + '</span><span class="n dt">' + new Date(p.created_at.replace(' ', 'T') + 'Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' }) + '</span></div>';
      }).join(''));
      ph.off = d.next_offset; var m = $('#phMore'); m.innerHTML = d.has_more ? '<button class="btn" type="button">Load more</button>' : '';
      if (d.has_more) $('button', m).onclick = function () { loadPhotos(id, false); };
    });
  }
  var drawer, ov;
  function ensureDrawer() {
    if (drawer) return;
    ov = document.createElement('div'); ov.className = 'ov'; drawer = document.createElement('aside'); drawer.className = 'drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-label', 'Photo details');
    document.body.appendChild(ov); document.body.appendChild(drawer);
    ov.onclick = function () { closeDrawer(); };
    drawer.addEventListener('click', function (e) { if (e.target.closest('[data-act=close]')) closeDrawer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('on')) closeDrawer(); });
  }
  function openPhoto(pid) {
    ensureDrawer(); photoId = pid; history.replaceState({}, '', urlFor('photos'));
    drawer.innerHTML = '<div class="sk sk-c"></div>'; drawer.classList.add('on'); ov.classList.add('on'); document.documentElement.style.overflow = 'hidden'; destroyCharts(dCharts);
    get('photo', { image_id: pid, range: range }).then(function (d) {
      if (photoId !== pid) return;
      if (!d.success) { drawer.innerHTML = '<button class="x" data-act="close" aria-label="Close">' + ic('x') + '</button><p class="note">We couldn\u2019t load this photo\u2019s stats.</p>'; return; }
      var p = d.photo, imp = sum(d.impressions), clk = sum(d.clicks), P = pal(), src = d.sources, names = { personalized: 'For You', following: 'Following', popular: 'Popular', recommended: 'More like this', other: 'Other' };
      var slug = String(p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').substring(0, 50);
      drawer.innerHTML = '<div class="drawer-top"><img src="' + esc(p.image_url) + '" alt=""><div style="min-width:0"><h3>' + esc(p.title || 'Untitled') + '</h3><small>Uploaded ' + new Date(p.created_at.replace(' ', 'T') + 'Z').toLocaleDateString() + ' \u00b7 <a href="/view_image/' + encodeURIComponent(B.username) + '/' + slug + '-' + p.id + '" style="color:var(--accent)">Open photo</a></small></div><button class="x" data-act="close" aria-label="Close">' + ic('x') + '</button></div>' +
        '<div class="tiles">' + tile(fmtN(p.lifetime_likes), 'Lifetime likes') + tile(fmtN(imp), 'Seen, ' + rangeLabel()) + tile(fmtN(clk), 'Clicks') + tile(imp ? (clk / imp * 100).toFixed(1) + '%' : '\u2013', 'Click rate') + '</div>' +
        '<div class="card"><h3>Daily activity</h3><div class="chart"><canvas id="dp"></canvas></div></div>' +
        '<div class="card" style="margin-top:var(--gap)"><h3>Where it was discovered</h3>' + (sum(Object.keys(src).map(function (k) { return src[k]; })) ? bars(Object.keys(src).map(function (k) { return { name: names[k], v: src[k] }; }), 'v') : emptyNote('Not enough impressions yet.')) + '</div>';
      growBars();
      seriesChart($('#dp'), d.labels, [{ label: 'Seen', data: d.impressions }, { label: 'Clicks', data: d.clicks, color: P[1] }, { label: 'Likes', data: d.likes, color: P[4] }], {}, dCharts);
    });
  }
  function closeDrawer(silent) {
    if (!drawer) return; drawer.classList.remove('on'); ov.classList.remove('on'); document.documentElement.style.overflow = ''; destroyCharts(dCharts);
    if (!silent && photoId) { photoId = 0; history.replaceState({}, '', urlFor(cur)); }
  }

  VIEWS.content = function (id) {
    Promise.all([get('content'), get('schedule')]).then(function (r) {
      if (stale(id)) return; var c = r[0], s = r[1]; if (!c.success) return errView(c);
      var cats = c.categories, ins = '';
      if (cats.length > 1 && cats[1].avg > 0 && cats[0].avg / cats[1].avg >= 1.3) ins = '<p class="note" style="margin-bottom:var(--gap)">Your <strong>' + esc(cats[0].name) + '</strong> photos get <strong>' + (cats[0].avg / cats[1].avg).toFixed(1) + 'x</strong> more likes on average than your ' + esc(cats[1].name) + ' photos.</p>';
      main.innerHTML = head('content') + ins + '<div class="grid g2"><div class="card"><h3>Likes by category <small>hover for photo count</small></h3>' +
        (cats.length ? bars(cats, 'likes', function (i) { return i.photos + ' photos, ' + i.avg + ' likes each'; }) : emptyNote('Not enough data yet.')) + '</div>' +
        '<div class="card"><h3>Top tags</h3>' + (c.tags.length ? '<div class="chips">' + c.tags.map(function (t) { return '<span class="chip" title="' + t.photos + ' photos, ' + t.avg + ' likes each">#' + esc(t.name) + ' <b>' + fmtN(t.likes) + '</b></span>'; }).join('') + '</div>' : emptyNote('No tag data yet.')) + '</div></div>' +
        '<div class="card" style="margin-top:var(--gap)"><h3>Uploads per month</h3><div class="chart sm"><canvas id="c1"></canvas></div></div>';
      growBars();
      if (s && s.success) seriesChart($('#c1'), s.months.map(function (m) { return new Date(m.m + '-01T00:00:00').toLocaleDateString(undefined, { month: 'short', year: '2-digit' }); }), [{ label: 'Photos', data: s.months.map(function (m) { return m.c; }) }], { type: 'bar' });
    });
  };

  VIEWS.reach = function (id) {
    get('reach', { range: range }).then(function (d) {
      if (stale(id)) return; if (!d.success) return errView(d);
      var names = { personalized: 'For You', following: 'Following feed', popular: 'Popular feed', recommended: 'More like this', other: 'Search, direct and other' }, keys = Object.keys(names), P = pal(), top = keys.slice().sort(function (a, b) { return d.totals[b] - d.totals[a]; })[0];
      main.innerHTML = head('reach', csvBtn()) + '<div class="tiles">' + tile(fmtN(d.total), 'Times seen') + tile(d.clicks == null ? '\u2013' : fmtN(d.clicks), 'Clicks') + tile(d.total && d.clicks != null ? (d.clicks / d.total * 100).toFixed(1) + '%' : '\u2013', 'Click rate') + tile(d.total ? names[top] : '\u2013', 'Top source') + '</div>' +
        (d.total ? '' : '<p class="note" style="margin-bottom:var(--gap)">No impressions recorded in this period yet.</p>') +
        '<div class="grid g3"><div class="card"><h3>Impressions by source</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card"><h3>Share</h3><div class="donut"><div class="chart"><canvas id="c2"></canvas></div><div class="legend" id="lg"></div></div></div></div>';
      lastCsv = { name: 'reach', labels: d.labels, cols: keys.map(function (k) { return { h: names[k], data: d.series[k] }; }) };
      $('#lg').innerHTML = keys.map(function (k, i) { return '<div><i style="background:' + P[i % P.length] + '"></i>' + names[k] + '<b>' + (d.total ? Math.round(d.totals[k] / d.total * 100) : 0) + '%</b></div>'; }).join('');
      seriesChart($('#c1'), d.labels, keys.map(function (k) { return { label: names[k], data: d.series[k] }; }), { stacked: true });
      donut($('#c2'), keys.map(function (k) { return names[k]; }), keys.map(function (k) { return d.totals[k]; }), keys.map(function (k, i) { return P[i % P.length]; }));
    });
  };

  VIEWS.audience = function (id) {
    get('audience').then(function (d) {
      if (stale(id)) return; if (!d.success) return errView(d);
      var P = pal(), cs = d.countries, tot = sum(cs.map(function (c) { return c.count; }));
      main.innerHTML = head('audience') + '<div class="tiles">' + tile(fmtN(T0.followers), 'Followers') + tile(fmtN(d.mutual), 'Follow you back') + tile(fmtN(d.verified), 'Verified followers') + tile(cs.length, 'Countries') + '</div>' +
        '<div class="grid g2"><div class="card"><h3>Followers by country</h3>' + (cs.length ? bars(cs.map(function (c) { return { name: c.name, count: c.count }; }), 'count') : emptyNote('No location data yet.')) + '</div>' +
        '<div class="card"><h3>Country share</h3>' + (cs.length ? '<div class="donut"><div class="chart"><canvas id="c1"></canvas></div><div class="legend" id="lg"></div></div>' : emptyNote('No location data yet.')) + '</div></div>' +
        '<div class="card" style="margin-top:var(--gap)"><h3>Recent followers</h3><div id="fl"></div></div>';
      growBars();
      if (cs.length) { $('#lg').innerHTML = cs.slice(0, 6).map(function (c, i) { return '<div><i style="background:' + P[i % P.length] + '"></i>' + esc(c.name) + '<b>' + Math.round(c.count / tot * 100) + '%</b></div>'; }).join(''); donut($('#c1'), cs.slice(0, 6).map(function (c) { return c.name; }), cs.slice(0, 6).map(function (c) { return c.count; }), cs.map(function (c, i) { return P[i % P.length]; })); }
      pager($('#fl'), followersPage, personRow, 'No followers yet.');
    });
  };

  /* customize */
  function opt(t, d, ctrl, pro) { var lk = pro && !PRO; return '<div class="opt' + (lk ? ' locked' : '') + '"' + (lk ? ' data-lock="1"' : '') + '><div class="opt-t"><b>' + t + '</b>' + (d ? '<span>' + d + '</span>' : '') + '</div><div class="opt-c">' + ctrl + '</div></div>'; }
  function segc(k, vals, labels) { return '<div class="seg">' + vals.map(function (v, i) { return '<button type="button" data-set="' + k + '" data-val="' + v + '" aria-pressed="' + (String(S[k]) === String(v)) + '">' + labels[i] + '</button>'; }).join('') + '</div>'; }
  function chk(k, label) { return '<label class="switch"><input type="checkbox" data-set="' + k + '"' + (S[k] ? ' checked' : '') + '> ' + label + '</label>'; }
  function rng(k, min, max, step, unit) { return '<input type="range" data-set="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + S[k] + '"><span id="v-' + k + '" style="min-width:42px;text-align:right;color:var(--text-3)">' + S[k] + unit + '</span>'; }
  VIEWS.customize = function () {
    var kp = S.kpis.concat(Object.keys(KPIS).filter(function (k) { return S.kpis.indexOf(k) < 0; }));
    var h = head('customize', '<button type="button" class="btn btn-sm" data-act="reset">Reset all</button>') +
      (PRO ? '' : '<p class="note" style="margin-bottom:var(--gap)">Free accounts can switch between light and dark and pick two accent colors. <a href="/membership" style="color:var(--accent);font-weight:600">Go Pro or get Verified</a> to unlock everything marked Pro.</p>') + '<div class="stack">';
    h += '<div class="card"><h3>Appearance</h3>' +
      opt('Theme', 'Light and Dark are free', Object.keys(THEMES).map(function (k) { return '<button type="button" class="th" data-set="theme" data-val="' + k + '" aria-pressed="' + (S.theme === k) + '"' + (!PRO && FREE_THEMES.indexOf(k) < 0 ? ' style="opacity:.5"' : '') + '><i style="background:' + THEMES[k][1] + '"></i>' + THEMES[k][0] + '</button>'; }).join('')) +
      opt('Accent color', 'Buttons, charts and highlights', ACCENTS.map(function (a) { return '<button type="button" class="sw" data-set="accent" data-val="' + a + '" style="background:' + a + (!PRO && FREE_ACC.indexOf(a) < 0 ? ';opacity:.4' : '') + '" aria-pressed="' + (S.accent.toLowerCase() === a) + '" aria-label="' + a + '"></button>'; }).join('') + (PRO ? '<input type="color" data-set="accent" value="' + S.accent + '" aria-label="Custom accent">' : '')) +
      opt('Card style', 'Glass looks best with a background image', segc('card', ['solid', 'glass', 'outline'], ['Solid', 'Glass', 'Outline']), true) +
      opt('Density', 'How much breathing room cards get', segc('density', ['comfortable', 'compact'], ['Comfortable', 'Compact']), true) +
      opt('Corner radius', '', rng('radius', 4, 24, 2, 'px'), true) +
      opt('Font', 'System fonts only, so nothing extra to download', segc('font', ['system', 'serif', 'rounded', 'mono'], ['System', 'Serif', 'Rounded', 'Mono']), true) +
      opt('Text size', '', rng('fs', 12, 18, 1, 'px'), true) +
      opt('Number format', '1.2K or 1,234', segc('numfmt', ['compact', 'full'], ['Compact', 'Full'])) + '</div>';
    h += '<div class="card"><h3>Charts</h3>' +
      opt('Chart style', '', segc('chart', ['area', 'line', 'bar'], ['Area', 'Line', 'Bars']), true) + opt('Smooth curves', '', chk('smooth', 'On'), true) + opt('Grid lines', '', chk('grid', 'On'), true) +
      opt('Color palette', '', segc('palette', ['accent', 'vivid', 'mono'], ['Accent', 'Vivid', 'Mono']), true) + opt('Compare to previous period', 'Dashed line on every chart', chk('compare', 'On by default'), true) +
      opt('Default date range', '', segc('range', [7, 30, 90, 365], ['7D', '30D', '90D', '1Y'])) + '</div>';
    h += '<div class="card"><h3>Overview cards</h3>' + opt('Show and order', 'Pick which numbers appear at the top of Overview', '<div class="klist">' + kp.map(function (k, i) {
      var on = S.kpis.indexOf(k) > -1; return '<div class="krow"><label><input type="checkbox" data-kpi="' + k + '"' + (on ? ' checked' : '') + '> ' + KPIS[k] + '</label>' + (on ? '<button type="button" data-kmove="' + k + '" data-d="-1" aria-label="Move up">' + ic('up') + '</button><button type="button" data-kmove="' + k + '" data-d="1" aria-label="Move down">' + ic('down') + '</button>' : '') + '</div>';
    }).join('') + '</div>', true) + '</div>';
    h += '<div class="card"><h3>Sidebar</h3>' + opt('Layout', 'Collapse to icons on desktop', segc('sbRail', [false, true], ['Expanded', 'Collapsed'])) +
      opt('Sections', 'Use Edit at the bottom of the sidebar to reorder or hide sections', '<button type="button" class="btn btn-sm" data-act="resetsb">Reset order</button>', true) + '</div>';
    h += '<div class="card"><h3>Background image</h3>' + opt('Image', 'JPG, PNG or HEIC, up to 30 MB. Saved to your account.', '<input type="file" id="bgIn" accept="image/png,image/jpeg,image/heic,image/heif" hidden><button type="button" class="btn btn-sm" data-act="bgup">Upload</button>' + (bgUrl ? '<button type="button" class="btn btn-sm" data-act="bgrm">Remove</button>' : '') + '<span id="bgSt" style="color:var(--text-3)"></span>', true) +
      opt('Opacity', '', rng('bgOp', 10, 100, 5, '%'), true) + opt('Blur', '', rng('bgBlur', 0, 20, 2, 'px'), true) + opt('Dim', 'Keeps text readable over busy images', rng('bgDim', 0, 90, 5, '%'), true) + '</div></div>';
    main.innerHTML = h;
  };
  function setOpt(k, v, live) {
    var raw = v; if (typeof DEF[k] === 'number') v = +v; else if (typeof DEF[k] === 'boolean') v = (v === true || v === 'true');
    if (!PRO) { var ok = (k === 'theme' && FREE_THEMES.indexOf(v) > -1) || (k === 'accent' && FREE_ACC.indexOf(String(v).toLowerCase()) > -1) || k === 'numfmt' || k === 'sbRail' || (k === 'range' && v <= 30); if (!ok) { toast('That one is for Pro and Verified members.' + UPGRADE); return; } }
    S[k] = v; S = sanitize(S); save(); apply();
    if (k === 'range') range = S.range;
    if (live) { var el = $('#v-' + k); if (el) el.textContent = raw + (k === 'radius' || k === 'fs' || k === 'bgBlur' ? 'px' : '%'); } else render();
  }
  function toCanvas(file) {
    return (window.createImageBitmap ? createImageBitmap(file) : Promise.reject()).catch(function () {
      return new Promise(function (res, rej) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); res(i); }; i.onerror = rej; i.src = u; });
    }).then(function (src) {
      var sc = Math.min(1, 2560 / Math.max(src.width, src.height)), w = Math.round(src.width * sc), h = Math.round(src.height * sc), c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); if (src.close) src.close(); return c;
    });
  }
  function toWebp(c, max) {
    return new Promise(function (res, rej) { var q = .88, n = 0; (function s() { c.toBlob(function (b) { if (!b) { rej(new Error('Could not process the image')); return; } if (b.size > max && q > .5 && n++ < 14) { q -= .07; s(); return; } res(b); }, 'image/webp', q); })(); });
  }
  function saveBg(url) {
    return fetch('/update_profile_analytics_bg', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bg_url: url }) }).then(function (r) { return r.json(); }).then(function (j) { if (!j.success) throw new Error(j.error || 'Could not save'); });
  }
  function handleBg(f) {
    if (!f) return; var st = $('#bgSt');
    if (!/^image\/(png|jpe?g|heic|heif)$/i.test(f.type) && !/\.(png|jpe?g|heic|heif)$/i.test(f.name)) { toast('Please choose a JPG, PNG or HEIC image.'); return; }
    if (f.size > 30 * 1048576) { toast('That file is too large. The maximum is 30 MB.'); return; }
    st.textContent = 'Processing\u2026';
    toCanvas(f).then(function (c) { st.textContent = 'Uploading\u2026'; return toWebp(c, 3 * 1048576); }).then(function (blob) {
      var fd = new FormData(); fd.append('file', blob, 'bg.webp'); fd.append('type', 'analytics_bg'); fd.append('key', 'premium-users/analytics-background/' + B.username + '_analytics_bg_' + B.bgSuffix + '.webp');
      return fetch('https://img.photozonegraphy.com/', { method: 'POST', body: fd }).then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return r.json(); });
    }).then(function (res) { if (!res.url) throw new Error('No URL returned'); var u = res.url + '?v=' + Date.now(); return saveBg(u).then(function () { bgUrl = u; apply(); toast('Background updated'); render(); }); })
      .catch(function (e) { if (st) st.textContent = ''; toast('Upload failed: ' + esc(e.message)); });
  }

  /* ---------------- events ---------------- */
  main.addEventListener('click', function (e) {
    var t = e.target, lk = t.closest('[data-lock]'); if (lk) { toast('That one is for Pro and Verified members.' + UPGRADE); return; }
    var s = t.closest('button[data-set]'); if (s) { setOpt(s.dataset.set, s.dataset.val); return; }
    var km = t.closest('[data-kmove]'); if (km) { var l = S.kpis, i = l.indexOf(km.dataset.kmove), j = i + (+km.dataset.d); if (j >= 0 && j < l.length) { l.splice(j, 0, l.splice(i, 1)[0]); save(); render(); } return; }
    var a = t.closest('[data-act]'); if (!a) return; var act = a.dataset.act;
    if (act === 'range') { range = +a.dataset.r; history.replaceState({}, '', urlFor(cur)); render(); }
    else if (act === 'metric') { metric = a.dataset.m; document.querySelectorAll('[data-act=metric]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === metric ? 'true' : 'false'); }); destroyCharts(); drawMain(); }
    else if (act === 'retry') render(); else if (act === 'reload') location.reload(); else if (act === 'export') exportCsv();
    else if (act === 'photo') openPhoto(+a.dataset.id);
    else if (act === 'reset') { try { localStorage.removeItem(LS); } catch (x) { /* ignore */ } S = sanitize({}); range = S.range; apply(); render(); toast('Back to defaults'); }
    else if (act === 'resetsb') { S.sbOrder = []; S.sbHidden = []; save(); renderSide(); toast('Sidebar order reset'); }
    else if (act === 'bgup') $('#bgIn').click();
    else if (act === 'bgrm') { if (confirm('Remove the background image?')) saveBg('').then(function () { bgUrl = ''; apply(); render(); }).catch(function (x) { toast(esc(x.message)); }); }
  });
  main.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('.prow')) openPhoto(+e.target.dataset.id); });
  main.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'phQ') { clearTimeout(t._t); t._t = setTimeout(function () { ph.q = t.value.trim(); loadPhotos(rid, true); }, 300); return; }
    if (t.dataset && t.dataset.set && (t.type === 'range' || t.type === 'color')) setOpt(t.dataset.set, t.value, true);
  });
  main.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'phS') { ph.sort = t.value; loadPhotos(rid, true); }
    else if (t.id === 'bgIn') { var f = t.files && t.files[0]; t.value = ''; handleBg(f); }
    else if (t.dataset && t.dataset.kpi) {
      var k = t.dataset.kpi, i = S.kpis.indexOf(k);
      if (t.checked && i < 0) S.kpis.push(k); else if (!t.checked && i > -1) { if (S.kpis.length < 2) { t.checked = true; toast('Keep at least one card.'); return; } S.kpis.splice(i, 1); }
      save(); render();
    } else if (t.dataset && t.dataset.set && t.type === 'checkbox') { setOpt(t.dataset.set, t.checked); if (t.dataset.set === 'compare' && /^(overview|growth|engagement|views)$/.test(cur)) { /* render() already ran */ } }
  });
  main.addEventListener('click', function (e) { if (e.target.id === 'phD') { ph.dir = ph.dir === 'desc' ? 'asc' : 'desc'; e.target.textContent = ph.dir === 'desc' ? 'High to low' : 'Low to high'; loadPhotos(rid, true); } });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]'); if (g && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); go(g.dataset.go); }
  });

  /* ---------------- render + boot ---------------- */
  function render() {
    rid++; var id = rid; destroyCharts(); renderSide(); lastCsv = null;
    var s = secById(cur); document.title = s.l + ' \u00b7 Analytics \u2014 PhotoZone Graphy';
    if (s.pro && !PRO) { lockView(s); return; }
    if (cur !== 'customize') main.innerHTML = '<div class="sk sk-h"></div><div class="kpis"><div class="sk sk-k"></div><div class="sk sk-k"></div><div class="sk sk-k"></div><div class="sk sk-k"></div></div><div class="sk sk-c"></div>';
    VIEWS[cur](id);
  }
  function navOffset() {
    var best = 0;
    document.querySelectorAll('#navbar,.navbar,header,nav,#header,.site-header').forEach(function (el) {
      if (el.closest('#pza')) return; var cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.position === 'sticky') { var r = el.getBoundingClientRect(); if (r.top <= 2 && r.height > 0 && r.height < 200) best = Math.max(best, r.bottom); }
    });
    document.documentElement.style.setProperty('--top', Math.round(best) + 'px');
  }
  var ht = $('#pzaHeadTools'); if (ht) ht.innerHTML = '<a class="btn" href="' + urlFor('customize', { photo: 0 }) + '" data-go="customize">' + ic('sliders') + ' Customize</a>';
  readUrl(); apply(); render();
  navOffset(); setTimeout(navOffset, 600); setTimeout(navOffset, 1800); window.addEventListener('resize', debounce(navOffset, 150));
})();
