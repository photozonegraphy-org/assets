/* admin_analytics.js - PhotoZone Graphy analytics console.
   Each section is fetched only when opened (#summary, #visitors, #geo ...). No libraries. */
(function () {
  'use strict';

  const CFG = window.PZG_AN || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = n => Number(n || 0).toLocaleString('en-US');
  const K = n => { n = Number(n || 0); if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (n >= 1e4) return Math.round(n / 1e3) + 'k'; if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'; return String(Math.round(n * 10) / 10); };
  const DUR = s => { s = Math.round(Number(s || 0)); if (s < 60) return s + 's'; const m = Math.floor(s / 60); if (m < 60) return m + 'm ' + (s % 60) + 's'; return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const bd = t => new Date(String(t).replace(' ', 'T') + '+06:00');          // all stored times are Bangladesh time
  const AGO = t => { let d = (Date.now() - bd(t).getTime()) / 1000; if (d < 0) d = 0; if (d < 60) return Math.floor(d) + 's ago'; if (d < 3600) return Math.floor(d / 60) + 'm ago'; if (d < 86400) return Math.floor(d / 3600) + 'h ago'; if (d < 2592000) return Math.floor(d / 86400) + 'd ago'; return stamp(t) + ' ' + String(t).slice(0, 4); };
  const stamp = t => { const p = String(t).slice(5, 10).split('-'); return (+p[1]) + ' ' + MON[+p[0] - 1] + ' ' + String(t).slice(11, 16); };
  const WHEN = t => { const y = String(t).slice(0, 4); return stamp(t) + ', ' + y + ' (BD time)'; };
  const FLAG = cc => (cc && cc.length === 2) ? String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0))) : '\uD83C\uDF10';
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',');

  /* ------------------------------------------------------------- icons */
  const IC = {
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    cursor: '<path d="M5 3l14 7-6 2-2 6z"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 14l2 2 4-4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1-.8-1.4-.8-2.4 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>';

  const SECS = [['summary', 'Summary', 'chart'], ['realtime', 'Real-time', 'pulse'], ['visitors', 'Visitors', 'users'], ['pages', 'Pages', 'file'], ['sources', 'Sources', 'link'],
    ['geo', 'Locations', 'globe'], ['tech', 'Technology', 'cpu'], ['behavior', 'Behavior', 'cursor'], ['bots', 'Bots', 'shield'], ['insights', 'Insights', 'bulb'], ['reports', 'Reports', 'doc']];

  /* ------------------------------------------------------------ state */
  const S = { range: '7d', from: '', to: '', tf: 'humans' };
  try {
    const sv = JSON.parse(localStorage.getItem('pzg_an_f') || '{}');
    if (['today', 'yesterday', '7d', '30d', '90d', '12m', 'all', 'custom'].includes(sv.range)) S.range = sv.range;
    if (['humans', 'bots', 'all'].includes(sv.tf)) S.tf = sv.tf;
    if (/^\d{4}-\d{2}-\d{2}$/.test(sv.from || '')) S.from = sv.from;
    if (/^\d{4}-\d{2}-\d{2}$/.test(sv.to || '')) S.to = sv.to;
  } catch (e) { /* ignore */ }
  const saveS = () => { try { localStorage.setItem('pzg_an_f', JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const tfLabel = () => ({ humans: 'people only', bots: 'bots only', all: 'all traffic' }[S.tf]);

  let cur = '', maxId = CFG.maxId || 0, timers = [], redraw = [], sigCtl = null;
  const VQ = { q: '', flt: '', open: '' };

  /* -------------------------------------------------------------- api */
  function qs(extra) {
    const p = new URLSearchParams();
    p.set('range', S.range);
    if (S.range === 'custom') { p.set('from', S.from); p.set('to', S.to); }
    p.set('tf', S.tf);
    Object.keys(extra || {}).forEach(k => { const v = extra[k]; if (v !== undefined && v !== null && v !== '') p.set(k, v); });
    return p.toString();
  }
  function api(a, extra, signal) {
    return fetch(location.pathname + '?a=' + a + '&' + qs(extra), { credentials: 'same-origin', cache: 'no-store', signal })
      .then(r => r.json().catch(() => ({ error: 'Unexpected response (' + r.status + ')' })).then(j => { if (!r.ok || j.error) throw new Error(j.error || 'Request failed'); return j; }));
  }

  /* ------------------------------------------------------ tiny helpers */
  const head = (t, sub, actions) => '<div class="head"><div><h2>' + t + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div>' + (actions || '') + '</div></div>';
  const card = (t, body, note, cls) => '<div class="card ' + (cls || '') + '"><div class="card-h"><h3>' + t + '</h3>' + (note ? '<span>' + note + '</span>' : '') + '</div>' + body + '</div>';
  const empty = t => '<div class="empty">' + (t || 'No data in this range yet.') + '</div>';
  const skeleton = () => '<div class="grid g4">' + '<div class="skel" style="height:98px"></div>'.repeat(4) + '</div><div class="skel" style="height:300px"></div>';
  function delta(c, p, inv) {
    if (p == null || !(p > 0)) return '<span class="k-d">No earlier data</span>';
    const d = (c - p) / p * 100, up = d >= 0, good = inv ? !up : up;
    const cls = Math.abs(d) < 0.5 ? '' : (good ? 'up' : 'down');
    return '<span class="k-d ' + cls + '">' + (up ? '+' : '') + d.toFixed(1) + '% vs previous period</span>';
  }
  const kpi = (l, v, sub) => '<div class="card kpi"><div class="k-l">' + l + '</div><div class="k-v">' + v + '</div>' + (sub || '') + '</div>';
  function table(cols, rows, o) {
    if (!rows || !rows.length) return empty();
    let h = '<div class="tw"><table class="t stack"><thead><tr>' + cols.map(c => '<th class="' + (c.r ? 'r' : '') + '">' + c.h + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach(r => { h += '<tr>' + cols.map(c => '<td class="' + (c.r ? 'r ' : '') + (c.c || '') + '" data-l="' + esc(c.h) + '">' + (c.f ? c.f(r) : esc(r[c.k])) + '</td>').join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  function bl(items, o) {
    o = o || {};
    if (!items || !items.length) return empty('No data yet');
    const val = it => +(o.n ? o.n(it) : it.c) || 0;
    const max = Math.max.apply(null, items.map(val).concat([1]));
    return '<div class="bl">' + items.map(it => '<div class="bl-r"><span class="l" title="' + esc(o.t ? o.t(it) : it.k) + '">' + (o.l ? o.l(it) : esc(it.k)) + '</span><span class="v">' + (o.v ? o.v(it) : N(val(it))) + '</span><span class="bar"><i style="width:' + Math.max(2, val(it) / max * 100) + '%"></i></span></div>').join('') + '</div>';
  }
  const PAL = ['var(--ac)', '#5aa9ff', '#a78bfa', '#3ecf8e', '#e9b44c', '#f472b6', '#94a3b8', '#fb7185', '#22d3ee'];
  function donut(items, label) {
    const tot = (items || []).reduce((a, b) => a + (+b.c || 0), 0);
    if (!tot) return empty('No data yet');
    let off = 0, segs = '';
    items.forEach((it, i) => { const p = it.c / tot * 100; segs += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:' + PAL[i % PAL.length] + '" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + (25 - off) + '"/>'; off += p; });
    return '<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="' + esc(label || 'Share') + '"><circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:var(--card2)"/>' + segs +
      '<text x="21" y="22.6" text-anchor="middle" style="fill:var(--tx);font-size:6px;font-weight:600">' + K(tot) + '</text></svg><div class="dl">' +
      items.map((it, i) => '<div><i style="background:' + PAL[i % PAL.length] + '"></i><span style="margin:0;color:var(--tx)">' + esc(it.k) + '</span><span>' + Math.round(it.c / tot * 100) + '%</span></div>').join('') + '</div></div>';
  }
  function heat(m) {
    let max = 1; m.forEach(r => r.forEach(v => { if (v > max) max = v; }));
    const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    let h = '<div class="hm-wrap"><div class="hm"><span></span>';
    for (let i = 0; i < 24; i++) h += '<span class="h">' + (i % 3 === 0 ? i : '') + '</span>';
    m.forEach((r, d) => { h += '<span>' + D[d] + '</span>'; r.forEach((v, i) => { h += '<span class="c" data-tip="' + D[d] + ' ' + ('0' + i).slice(-2) + ':00|' + N(v) + ' page views" style="background:rgba(var(--ac-rgb),' + (v ? (0.14 + 0.86 * v / max).toFixed(2) : '0.06') + ')"></span>'; }); });
    return h + '</div></div>';
  }
  const lbl = (s, b) => { if (b === 'hour') return s.slice(11, 16); const p = s.split('-'); return b === 'month' ? MON[+p[1] - 1] + ' ' + p[0].slice(2) : (+p[2]) + ' ' + MON[+p[1] - 1]; };
  const lblFull = (s, b) => { const p = s.slice(0, 10).split('-'); if (b === 'hour') return (+p[2]) + ' ' + MON[+p[1] - 1] + ', ' + s.slice(11, 16); return b === 'month' ? MON[+p[1] - 1] + ' ' + p[0] : (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0]; };

  /* ------------------------------------------------------------- tooltip */
  const tipEl = $('#tip');
  function showTip(html, x, y) {
    tipEl.innerHTML = html; tipEl.classList.add('on');
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let l = x + 14, t = y - h - 10;
    if (l + w > innerWidth - 8) l = x - w - 14;
    if (l < 8) l = 8;
    if (t < 8) t = y + 16;
    tipEl.style.left = l + 'px'; tipEl.style.top = t + 'px';
  }
  const hideTip = () => tipEl.classList.remove('on');

  /* --------------------------------------------------------- line chart */
  function scale(max) {
    if (max <= 0) return { top: 4, step: 1 };
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p);
    return { top: Math.ceil(max / step) * step, step };
  }
  let gid = 0;
  function lineChart(host, o) {
    const W = Math.max(300, host.clientWidth || 600), H = o.h || 250, pl = 42, pr = 12, pt = 12, pb = 26;
    const n = o.labels.length;
    if (!n) { host.innerHTML = empty(); return; }
    let mx = 0; o.series.forEach(s => s.data.forEach(v => { if (v > mx) mx = v; }));
    const sc = scale(mx), iw = W - pl - pr, ih = H - pt - pb;
    const X = i => pl + (n < 2 ? iw / 2 : i * iw / (n - 1)), Y = v => pt + ih * (1 - v / sc.top);
    const id = 'ga' + (++gid);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.aria || 'Chart') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + o.series[0].color + ';stop-opacity:.32"/><stop offset="1" style="stop-color:' + o.series[0].color + ';stop-opacity:0"/></linearGradient></defs>';
    for (let v = 0; v <= sc.top + 1e-9; v += sc.step) { const y = Y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--grid)"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" style="fill:var(--mu);font-size:11px">' + K(v) + '</text>'; }
    const per = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 72))));
    for (let i = 0; i < n; i += per) s += '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle" style="fill:var(--mu);font-size:11px">' + esc(lbl(o.labels[i], o.bucket)) + '</text>';
    const path = data => {
      const pts = data.map((v, i) => [X(i), Y(v)]);
      let d = 'M' + pts[0][0] + ',' + pts[0][1];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
        const c1y = Math.min(Math.max(p1[1] + (p2[1] - p0[1]) * t, pt), pt + ih), c2y = Math.min(Math.max(p2[1] - (p3[1] - p1[1]) * t, pt), pt + ih);
        d += ' C' + (p1[0] + (p2[0] - p0[0]) * t) + ',' + c1y + ' ' + (p2[0] - (p3[0] - p1[0]) * t) + ',' + c2y + ' ' + p2[0] + ',' + p2[1];
      }
      return d;
    };
    if (n > 1) s += '<path d="' + path(o.series[0].data) + ' L' + X(n - 1) + ',' + (pt + ih) + ' L' + X(0) + ',' + (pt + ih) + ' Z" fill="url(#' + id + ')"/>';
    o.series.forEach(se => { s += n > 1 ? '<path d="' + path(se.data) + '" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" style="stroke:' + se.color + '"/>' : '<circle cx="' + X(0) + '" cy="' + Y(se.data[0]) + '" r="4" style="fill:' + se.color + '"/>'; });
    s += '<g class="hv" style="display:none"><line class="vl" y1="' + pt + '" y2="' + (pt + ih) + '" style="stroke:var(--bd2)"/>' + o.series.map(se => '<circle r="4" stroke-width="2" style="fill:var(--card);stroke:' + se.color + '"/>').join('') + '</g><rect class="hit" x="' + pl + '" y="' + pt + '" width="' + iw + '" height="' + ih + '" fill="transparent"/></svg>';
    host.innerHTML = (o.legend === false ? '' : '<div class="legend">' + o.series.map(se => '<span><i style="background:' + se.color + '"></i>' + esc(se.name) + '</span>').join('') + '</div>') + s;
    const svg = $('svg', host), hv = $('.hv', svg), vl = $('.vl', svg), dots = $$('circle', hv);
    const move = ev => {
      const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * (W / r.width);
      const i = Math.max(0, Math.min(n - 1, n < 2 ? 0 : Math.round((x - pl) / (iw / (n - 1)))));
      hv.style.display = ''; vl.setAttribute('x1', X(i)); vl.setAttribute('x2', X(i));
      o.series.forEach((se, k) => { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(se.data[i])); });
      showTip('<b>' + esc(lblFull(o.labels[i], o.bucket)) + '</b>' + o.series.map(se => '<div><i style="background:' + se.color + '"></i>' + esc(se.name) + ': ' + N(se.data[i]) + '</div>').join(''), ev.clientX, ev.clientY);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { hv.style.display = 'none'; hideTip(); });
  }
  function chart(host, o) { const draw = () => lineChart(host, o); draw(); redraw.push(draw); }

  /* ------------------------------------------------------------- places */
  const place = d => [d.city, d.region, d.country_name].filter(Boolean).join(', ') || 'Unknown location';
  const devName = d => (((d.device_brand || '') + ' ' + (d.device_model || '')).trim()) || ({ mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer', tv: 'TV', console: 'Console', bot: 'Bot' }[d.device_type] || 'Device');
  const goVisitor = did => { VQ.q = 'id:' + did; VQ.open = did; if (location.hash === '#visitors') load('visitors', false); else location.hash = '#visitors'; };
  const csvUrl = (type, extra) => location.pathname + '?a=csv&type=' + type + '&' + qs(extra);
  const dl = (type, extra) => '<a class="btn sm" href="' + csvUrl(type, extra) + '">Export CSV</a>';

  /* ============================================================ sections */
  const V = {};

  V.summary = (v, d) => {
    const k = d.kpis, p = d.prev, rr = k.visitors ? Math.round(k.returning / k.visitors * 100) : 0, prr = p && p.visitors ? Math.round(p.returning / p.visitors * 100) : null;
    v.innerHTML = head('Summary', esc(d.win.label) + ' (' + tfLabel() + ')', '<span class="badge b-good"><span class="live" style="margin-right:6px;width:7px;height:7px"></span>' + N(d.active) + ' active now</span>') +
      '<div class="grid g4">' +
      kpi('Page views', N(k.views), delta(k.views, p && p.views)) + kpi('Unique visitors', N(k.visitors), delta(k.visitors, p && p.visitors)) +
      kpi('Sessions', N(k.sessions), delta(k.sessions, p && p.sessions)) + kpi('New visitors', N(k.new), delta(k.new, p && p.new)) + '</div><div class="grid g4">' +
      kpi('Returning visitors', rr + '%', delta(rr, prr)) + kpi('Avg time on page', k.avg_dur ? DUR(k.avg_dur) : 'No data', delta(k.avg_dur, p && p.avg_dur)) +
      kpi('Bounce rate', k.bounce + '%', delta(k.bounce, p && p.bounce, true)) + kpi('Pages per session', k.pps || '0', delta(k.pps, p && p.pps)) + '</div>' +
      card('Traffic', '<div class="chart" id="trend"></div>', 'Hover or tap for exact numbers', 'span') +
      '<div class="grid g2" style="margin-top:14px">' + card('Where visitors come from', donut(d.channels, 'Channels')) + card('Devices', donut(d.devices, 'Devices')) + '</div>' +
      '<div class="grid g2">' + card('Top pages', bl(d.pages, { v: it => N(it.c) + ' views' }), '<a href="#pages">See all</a>') +
      card('Top countries', bl(d.countries, { l: it => FLAG(it.cc) + ' ' + esc(it.k) }), '<a href="#geo">See all</a>') + '</div>' +
      card('Busiest hours (Bangladesh time)', heat(d.heat));
    chart($('#trend'), { labels: d.trend.labels, bucket: d.trend.bucket, aria: 'Page views and visitors over time', series: [{ name: 'Page views', color: 'var(--ac)', data: d.trend.views }, { name: 'Visitors', color: '#5aa9ff', data: d.trend.visitors }] });
  };

  V.realtime = (v, d) => {
    v.innerHTML = head('Real-time', 'Updates every 10 seconds while this tab is open.', '') +
      '<div class="grid g21"><div class="card"><div class="k-l"><span class="live"></span>Active in the last 5 minutes</div><div class="bignum" id="rtNum">0</div><div class="legend" style="margin-top:14px"><span>Page views per minute, last 30 minutes</span></div><div class="spark" id="rtSpark"></div></div>' +
      card('Pages being viewed', '<div id="rtPages"></div>') + '</div>' + card('Live feed', '<div id="rtFeed"></div>', 'Click a row to open the visitor', 'flush');
    const paint = j => {
      $('#rtNum').textContent = N(j.active);
      const m = Math.max.apply(null, j.spark.map(x => x.n).concat([1]));
      $('#rtSpark').innerHTML = j.spark.map(x => '<i data-tip="' + x.t + '|' + x.n + ' views" style="height:' + Math.max(4, x.n / m * 100) + '%"></i>').join('');
      $('#rtPages').innerHTML = bl(j.pages, { v: it => N(it.v) + ' now' });
      $('#rtFeed').innerHTML = table([
        { h: 'When', f: r => '<span class="muted">' + esc(AGO(r.t)) + '</span>' },
        { h: 'Visitor', f: r => (r.is_bot == 1 ? '<span class="badge b-bad">Bot</span> ' : '') + esc(r.u ? '@' + r.u : (r.bot_name || 'Guest')) },
        { h: 'Page', c: 'tr', f: r => esc(r.p) },
        { h: 'Place', f: r => FLAG(r.cc) + ' ' + esc(r.city || r.cn || 'Unknown') },
        { h: 'Device', f: r => esc(((r.br || '') + ' ' + (r.md || '')).trim() || r.dt || '') + ' <span class="muted">' + esc(r.b || '') + '</span>' },
        { h: 'Source', f: r => '<span class="badge">' + esc(r.ch || 'Direct') + '</span>' }
      ], j.feed).replace(/<tr>/g, '<tr>').replace('<tbody>', '<tbody>');
      $$('#rtFeed tbody tr').forEach((tr, i) => { tr.style.cursor = 'pointer'; tr.addEventListener('click', () => goVisitor(j.feed[i].did)); });
      if (j.feed[0]) maxId = Math.max(maxId, +j.feed[0].id); hidePill();
    };
    paint(d);
    timers.push(setInterval(() => { if (document.hidden) return; api('realtime', {}).then(j => { if (cur === 'realtime') paint(j); }).catch(() => { }); }, 10000));
  };

  /* ---- visitors ---- */
  const BASIS = { session: 'Signed in on this visit', device_cookie: 'Same browser was signed in before', ip_device_match: 'Same IP, browser and OS as a recent login' };
  function kv(rows) { let h = '<dl class="kv">'; rows.forEach(r => { if (r[1] === null || r[1] === undefined || r[1] === '') return; h += '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>'; }); return h + '</dl>'; }
  const yn = x => x === null || x === undefined ? '' : (+x ? 'Yes' : 'No');
  function vrow(r) {
    const bot = +r.is_bot === 1, nm = r.username ? '@' + r.username : (bot ? (r.bot_name || 'Bot') : 'Guest');
    const ini = r.username ? r.username.charAt(0).toUpperCase() : (bot ? 'B' : 'G');
    let b = '';
    if (bot) b += '<span class="badge b-bad">Bot ' + r.bot_score + '</span>'; else if (+r.bot_score >= 30) b += '<span class="badge b-warn">Suspicious ' + r.bot_score + '</span>';
    if (r.username) b += '<span class="badge ' + (r.match_confidence === 'confirmed' ? 'b-good' : 'b-info') + '">' + (r.match_confidence === 'confirmed' ? 'Signed in' : 'Likely') + '</span>';
    if (+r.is_proxy === 1 || +r.is_hosting === 1) b += '<span class="badge b-warn">VPN or hosting</span>';
    if (Date.now() - bd(r.first_seen).getTime() < 86400000) b += '<span class="badge b-ac">New</span>';
    return '<div class="vrow" data-did="' + esc(r.did) + '"><button type="button" class="vhead" aria-expanded="false"><span class="av ' + (bot ? 'bot' : (r.username ? '' : 'guest')) + '">' + esc(ini) + '</span>' +
      '<span style="min-width:0"><span class="vn">' + esc(nm) + b + '</span><span class="vs" style="display:block">' + FLAG(r.country_code) + ' ' + esc(place(r)) + ' &middot; ' + esc(devName(r)) + ' &middot; ' + esc(r.browser || '') + ' &middot; ' + esc(r.os || '') + '</span></span>' +
      '<span class="vr"><b>' + esc(AGO(r.last_seen)) + '</b>' + N(r.page_views) + ' views &middot; ' + esc(r.last_ip || '') + '</span></button><div class="vdet" hidden></div></div>';
  }
  function actRow(a) {
    const src = +a.ld ? '<span class="badge b-ac">Entry</span>' : '';
    const from = a.rh ? '<span class="badge">from ' + esc(a.rh) + '</span>' : '';
    return '<div class="act" data-id="' + a.id + '"><button type="button" class="ah" aria-expanded="false"><span class="tm">' + esc(stamp(a.t)) + '</span><span class="pp">' + esc(a.p) + (a.ti ? '<small>' + esc(a.ti) + '</small>' : '') + '</span>' +
      '<span class="st">' + src + from + (a.dur > 0 ? '<span class="badge">' + DUR(a.dur) + '</span>' : '') + (a.sc > 0 ? '<span class="badge">' + a.sc + '% scrolled</span>' : '') + (a.cc > 0 ? '<span class="badge">' + a.cc + ' clicks</span>' : '') + '</span></button><div class="adet" hidden></div></div>';
  }
  function renderDevice(box, j, did) {
    const d = j.d, st = j.stats || {};
    const utc = d.tz_offset !== null && d.tz_offset !== undefined ? 'UTC' + (-d.tz_offset >= 0 ? '+' : '-') + Math.abs(-d.tz_offset / 60) : '';
    const tzDiff = d.ip_timezone && d.client_timezone && d.ip_timezone !== d.client_timezone;
    const coords = (d.latitude !== null && d.longitude !== null) ? '<a href="https://www.openstreetmap.org/?mlat=' + esc(d.latitude) + '&mlon=' + esc(d.longitude) + '#map=11/' + esc(d.latitude) + '/' + esc(d.longitude) + '" target="_blank" rel="noopener">' + esc(d.latitude) + ', ' + esc(d.longitude) + '</a>' : '';
    const acc = { city: 'City level (approximate, can be off by several km)', region: 'Region level (approximate)', country: 'Country level only' }[d.geo_accuracy] || '';
    const ips = (j.ips || []).map(i => '<div>' + esc(i.ip) + ' <span class="muted">(' + N(i.c) + ' views, ' + esc(AGO(i.last)) + ')</span></div>').join('');
    const cards = [
      ['Identity', kv([
        ['User', d.username ? '@' + esc(d.username) + ' <span class="badge ' + (d.match_confidence === 'confirmed' ? 'b-good' : 'b-info') + '">' + esc(d.match_confidence || '') + '</span>' : 'Guest (not signed in)'],
        ['How we know', BASIS[d.match_basis] ? esc(BASIS[d.match_basis]) : ''], ['Visitor ID', '<span class="mono">' + esc(d.did.slice(0, 12)) + '</span>'],
        ['First visit', esc(WHEN(d.first_seen)) + ' <span class="muted">(' + esc(AGO(d.first_seen)) + ')</span>'], ['Last visit', esc(WHEN(d.last_seen)) + ' <span class="muted">(' + esc(AGO(d.last_seen)) + ')</span>'],
        ['Page views', N(st.pv || d.page_views)], ['Sessions', N(st.s || d.sessions)], ['Days active', N(st.days)], ['Time on site', st.dur > 0 ? DUR(st.dur) : ''], ['Clicks', st.clicks > 0 ? N(st.clicks) : ''],
        ['First source', d.first_channel ? esc(d.first_channel) + (d.first_referrer ? ' <span class="muted">' + esc(d.first_referrer.replace(/^https?:\/\//, '').slice(0, 60)) + '</span>' : '') : ''],
        ['First page', d.first_landing ? esc(d.first_landing) : ''], ['Campaign', d.first_utm ? esc(d.first_utm) : ''],
        ['Bot check', +d.is_bot ? '<span class="badge b-bad">Bot: ' + esc(d.bot_name || 'detected') + ' (' + d.bot_score + ')</span>' : 'Looks human (score ' + d.bot_score + ')']])],
      ['Location (approximate)', kv([
        ['Place', FLAG(d.country_code) + ' ' + esc(place(d))], ['Postal code', esc(d.postal || '')], ['Coordinates', coords], ['Accuracy', esc(acc)],
        ['IP time zone', esc(d.ip_timezone || '')], ['Device time zone', esc((d.client_timezone || '') + (utc ? ' (' + utc + ')' : '')) + (tzDiff ? ' <span class="badge b-warn">differs from IP</span>' : '')]])],
      ['Network', kv([
        ['IP address', '<span class="mono">' + esc(d.last_ip || '') + '</span>'], ['Other IPs', ips && (j.ips || []).length > 1 ? ips : ''], ['Provider (ISP)', esc(d.isp || '')], ['ASN', esc(d.asn || '')],
        ['Connection', esc({ wifi: 'Wi-Fi', cellular: 'Mobile data', ethernet: 'Ethernet', broadband: 'Broadband', unknown: '' }[d.net_type] || d.net_type || '')],
        ['Speed class', esc(d.conn_effective || '') + (d.conn_downlink ? ' &middot; ' + esc(d.conn_downlink) + ' Mbps' : '') + (d.conn_rtt ? ' &middot; ' + esc(d.conn_rtt) + ' ms' : '')],
        ['VPN or proxy', +d.is_proxy ? '<span class="badge b-warn">Likely</span>' : (d.is_proxy === null ? '' : 'No')], ['Data center', +d.is_hosting ? '<span class="badge b-warn">Yes</span>' : (d.is_hosting === null ? '' : 'No')]])],
      ['Device', kv([
        ['Type', esc(d.device_type || '')], ['Model', esc(devName(d))], ['Operating system', esc(((d.os || '') + ' ' + (d.os_version || '')).trim())], ['Browser', esc(((d.browser || '') + ' ' + (d.browser_version || '')).trim())],
        ['Architecture', esc(d.arch || '')], ['Screen', d.screen_w ? esc(d.screen_w + ' x ' + d.screen_h) + (d.pixel_ratio ? ' @' + esc(d.pixel_ratio) + 'x' : '') : ''], ['Touch points', d.touch_points !== null ? esc(d.touch_points) : ''],
        ['CPU cores', d.cpu_cores ? esc(d.cpu_cores) : ''], ['Memory', d.device_memory ? esc(d.device_memory) + ' GB (approx)' : ''], ['Graphics', esc(d.gpu || '')],
        ['Battery', d.battery_level !== null ? esc(d.battery_level) + '%' + (+d.battery_charging ? ' (charging)' : '') : ''], ['Platform', esc(d.platform || '')]])],
      ['Preferences', kv([
        ['Languages', esc(d.languages || '')], ['Colour scheme', esc(d.color_scheme || '')], ['Reduced motion', yn(d.reduced_motion)], ['Data saver', yn(d.save_data)], ['Do Not Track', yn(d.dnt)], ['Cookies enabled', yn(d.cookies_on)]])],
      ['Most viewed pages', bl(j.top, { v: it => N(it.c) })]
    ];
    const act = j.activity || { rows: [], next: null };
    box.innerHTML = '<div class="kvs">' + cards.map(c => '<div class="ks"><h4>' + c[0] + '</h4>' + c[1] + '</div>').join('') + '</div>' +
      '<div class="sub-h"><h4>Recent activity</h4><span class="muted">Newest first. Open a page to see what they did there.</span></div><div class="acts">' + (act.rows.length ? act.rows.map(actRow).join('') : empty('No page views recorded for this device.')) + '</div>' +
      (act.next ? '<div class="more"><button type="button" class="btn sm" data-more="' + act.next + '">Show 20 more</button></div>' : '');
    box.dataset.did = did;
  }
  const EVT = {
    click: e => 'Clicked <b>' + esc(e.l || e.tag || 'an element') + '</b>' + (e.h ? ' <span class="muted">' + esc(e.h) + '</span>' : ''),
    scroll_depth: e => 'Scrolled to ' + e.sp + '% of the page', outbound: e => 'Left the site to <b>' + esc(e.h || '') + '</b>', download: e => 'Downloaded <b>' + esc(e.l || e.h || 'a file') + '</b>',
    rage: e => '<span class="badge b-warn">Rage click</span> repeated clicks on ' + esc(e.l || 'the page'), js_error: e => '<span class="badge b-bad">Script error</span> ' + esc(e.l || '') + ' <span class="muted">' + esc(e.h || '') + '</span>'
  };
  function renderPv(box, j) {
    const p = j.pv, utm = [p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(' / ');
    const lcp = p.lcp_ms > 0 ? '<span class="badge ' + (p.lcp_ms < 2500 ? 'b-good' : p.lcp_ms < 4000 ? 'b-warn' : 'b-bad') + '">LCP ' + (p.lcp_ms / 1000).toFixed(1) + 's</span>' : '';
    const facts = kv([
      ['Time', esc(WHEN(p.visited_at_bd))], ['Came from', esc(p.channel || 'Direct') + (p.referrer ? ' <span class="muted">' + esc(p.referrer.replace(/^https?:\/\//, '').slice(0, 90)) + '</span>' : '')], ['Campaign', esc(utm)],
      ['Time on page', p.duration_s > 0 ? DUR(p.duration_s) : 'Not reported'], ['Scrolled', p.max_scroll > 0 ? p.max_scroll + '%' : ''], ['Clicks', p.click_count > 0 ? N(p.click_count) : ''],
      ['Loading', (p.ttfb_ms ? 'Server ' + p.ttfb_ms + ' ms' : '') + (p.load_ms ? ' &middot; Loaded ' + p.load_ms + ' ms' : '') + ' ' + lcp],
      ['Window', p.viewport_width ? esc(p.viewport_width + ' x ' + p.viewport_height) + (p.screen_w ? ' <span class="muted">(screen ' + esc(p.screen_w + ' x ' + p.screen_h) + ')</span>' : '') : ''],
      ['IP and ISP', esc(p.ip_address) + (p.isp ? ' <span class="muted">' + esc(p.isp) + '</span>' : '')], ['Bot score', p.bot_score > 0 ? esc(p.bot_score) + (p.bot_reason ? ' <span class="muted">' + esc(p.bot_reason) + '</span>' : '') : '']]);
    const ev = j.events || [];
    const tl = ev.length ? '<ul class="tl">' + ev.map(e => '<li><span class="t0">' + esc(String(e.ts).slice(11, 19)) + '</span>' + (EVT[e.t] ? EVT[e.t](e) : esc(e.t)) + '</li>').join('') + '</ul>' : '<p class="muted" style="margin:8px 0 0">No clicks or scrolling were recorded on this page view.</p>';
    box.innerHTML = facts + '<div class="sub-h" style="margin-top:10px"><h4>What they did on this page</h4></div>' + tl;
  }
  V.visitors = v => {
    v.innerHTML = head('Visitors', 'Every device that visited, newest first. Open a row for the full profile and recent activity.', dl('visitors', { q: VQ.q, flt: VQ.flt })) +
      '<div class="bar-tools"><input class="grow" id="vq" type="search" placeholder="Search user, country, city, IP, ISP, device. Try ip:103.  page:/gallery  user:rahim" value="' + esc(VQ.q) + '" autocomplete="off" spellcheck="false" aria-label="Search visitors">' +
      '<select id="vflt" aria-label="Filter"><option value="">Everyone</option><option value="logged">Signed-in users</option><option value="confirmed">Confirmed sign-in</option><option value="new">New in range</option><option value="returning">Returning</option><option value="proxy">VPN or hosting</option></select>' +
      '<span class="muted" id="vcount"></span></div><div class="vlist" id="vl"></div><div class="more" id="vmore" hidden><button type="button" class="btn" id="vmoreBtn">Load more visitors</button></div>';
    $('#vflt').value = VQ.flt;
    let cursor = null, busy = false, seq = 0, tm = null;
    const vl = $('#vl');
    function fetchPage(reset) {
      if (busy && !reset) return;
      if (reset) { cursor = null; seq++; vl.innerHTML = '<div class="skel" style="height:66px"></div>'.repeat(4); $('#vmore').hidden = true; }
      const my = seq; busy = true;
      api('visitors', { q: VQ.q, flt: VQ.flt, cursor }).then(j => {
        if (my !== seq) return;
        busy = false; maxId = Math.max(maxId, j.max_id || 0); hidePill();
        if (reset) vl.innerHTML = '';
        if (!j.rows.length && reset) vl.innerHTML = empty(VQ.q ? 'No visitors match that search in this date range.' : 'No visitors in this date range.');
        vl.insertAdjacentHTML('beforeend', j.rows.map(vrow).join(''));
        cursor = j.next; $('#vmore').hidden = !j.next;
        if (j.total !== null) $('#vcount').textContent = j.total >= 10000 ? '10,000+ visitors' : N(j.total) + ' visitors';
        if (VQ.open) { const row = $('.vrow[data-did="' + VQ.open + '"]', vl); VQ.open = ''; if (row) { toggleRow(row); row.scrollIntoView({ block: 'nearest' }); } }
      }).catch(e => { if (my !== seq) return; busy = false; if (reset) vl.innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
    }
    function toggleRow(row) {
      const open = !row.classList.contains('open'), det = $('.vdet', row);
      row.classList.toggle('open', open); $('.vhead', row).setAttribute('aria-expanded', String(open)); det.hidden = !open;
      if (open && !det.dataset.did) {
        det.innerHTML = '<div class="skel" style="height:160px"></div>';
        api('device', { did: row.dataset.did }).then(j => renderDevice(det, j, row.dataset.did)).catch(e => { det.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
      }
    }
    vl.addEventListener('click', ev => {
      const head = ev.target.closest('.vhead'); if (head) { toggleRow(head.parentNode); return; }
      const more = ev.target.closest('[data-more]');
      if (more) {
        const det = more.closest('.vdet'), did = det.dataset.did; more.disabled = true;
        api('activity', { did, before: more.dataset.more }).then(j => {
          $('.acts', det).insertAdjacentHTML('beforeend', j.rows.map(actRow).join(''));
          if (j.next) { more.dataset.more = j.next; more.disabled = false; } else more.parentNode.remove();
        }).catch(() => { more.disabled = false; });
        return;
      }
      const ah = ev.target.closest('.ah');
      if (ah) {
        const a = ah.parentNode, open = !a.classList.contains('open'), det = $('.adet', a);
        a.classList.toggle('open', open); ah.setAttribute('aria-expanded', String(open)); det.hidden = !open;
        if (open && !det.dataset.ok) {
          det.innerHTML = '<div class="skel" style="height:90px;margin-top:10px"></div>';
          api('pv', { id: a.dataset.id }).then(j => { det.dataset.ok = '1'; renderPv(det, j); }).catch(e => { det.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
        }
      }
    });
    $('#vmoreBtn').addEventListener('click', () => fetchPage(false));
    $('#vq').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { VQ.q = e.target.value.trim(); fetchPage(true); }, 320); });
    $('#vflt').addEventListener('change', e => { VQ.flt = e.target.value; fetchPage(true); });
    fetchPage(true);
  };

  /* ---- pages ---- */
  V.pages = (v, d) => {
    const lcp = r => r.lcp > 0 ? '<span class="badge ' + (r.lcp < 2500 ? 'b-good' : r.lcp < 4000 ? 'b-warn' : 'b-bad') + '">' + (r.lcp / 1000).toFixed(1) + 's</span>' : '<span class="muted">-</span>';
    v.innerHTML = head('Pages', esc(d.win.label) + ' (' + tfLabel() + ')', dl('pages')) +
      '<div class="grid g21">' + card('All pages', table([
        { h: 'Page', c: 'tr', f: r => esc(r.k) }, { h: 'Views', r: 1, f: r => N(r.c) }, { h: 'Visitors', r: 1, f: r => N(r.v) }, { h: 'Avg time', r: 1, f: r => r.dur > 0 ? DUR(r.dur) : '-' },
        { h: 'Scroll', r: 1, f: r => r.sc > 0 ? Math.round(r.sc) + '%' : '-' }, { h: 'Clicks', r: 1, f: r => N(r.cl) }, { h: 'Entries', r: 1, f: r => N(r.en) }, { h: 'Speed (LCP)', r: 1, f: lcp }], d.pages), '', 'flush') +
      card('Entry pages', bl(d.entries, { v: it => N(it.c) + ' visits' }), 'Where sessions start') + '</div>';
  };

  /* ---- sources ---- */
  V.sources = (v, d) => {
    v.innerHTML = head('Sources', esc(d.win.label) + ' (' + tfLabel() + ')', '') +
      '<div class="grid g2">' + card('Channels (page views)', donut(d.channels, 'Channels')) + card('Channels (unique visitors)', bl(d.channel_v, { v: it => N(it.c) })) + '</div>' +
      '<div class="grid g2">' + card('Referring sites', table([{ h: 'Site', c: 'tr', f: r => esc(r.k) }, { h: 'Views', r: 1, f: r => N(r.c) }, { h: 'Visitors', r: 1, f: r => N(r.v) }], d.referrers), '', 'flush') +
      card('Campaigns (UTM)', d.campaigns.length ? table([{ h: 'Campaign', f: r => esc(r.k) }, { h: 'Source / medium', f: r => esc(r.s + ' / ' + r.m) }, { h: 'Views', r: 1, f: r => N(r.c) }, { h: 'Visitors', r: 1, f: r => N(r.v) }, { h: 'Entries', r: 1, f: r => N(r.l) }], d.campaigns) : empty('No tagged links yet. Add ?utm_source=&utm_medium=&utm_campaign= to links you share.'), '', 'flush') + '</div>';
  };

  /* ---- geo ---- */
  V.geo = (v, d) => {
    const max = Math.max.apply(null, d.countries.map(c => +c.c).concat([1]));
    v.innerHTML = head('Locations', esc(d.win.label) + ' (' + tfLabel() + ')', dl('countries')) +
      '<div class="grid g21">' + card('Countries', table([{ h: 'Country', f: r => FLAG(r.cc) + ' ' + esc(r.k) }, { h: 'Views', r: 1, f: r => N(r.c) }, { h: 'Visitors', r: 1, f: r => N(r.v) },
        { h: 'Share', f: r => '<div class="bl-r" style="min-width:110px"><span class="bar"><i style="width:' + Math.max(2, r.c / max * 100) + '%"></i></span></div>' }], d.countries), '', 'flush') +
      '<div>' + card('Continents', donut(d.continents, 'Continents')) + '<div style="height:14px"></div>' + card('How precise is location?', donut(d.accuracy, 'Accuracy'), 'City is best') + '</div></div>' +
      '<div class="grid g2">' + card('Cities', bl(d.cities, { l: it => FLAG(it.cc) + ' ' + esc(it.k) + ' <span class="muted">' + esc(it.cn || '') + '</span>', t: it => it.k })) +
      card('Internet providers', bl(d.isps, { v: it => N(it.c) })) + '</div>' + card('Connection type', donut(d.net, 'Connection type'));
  };

  /* ---- tech ---- */
  V.tech = (v, d) => {
    const pv = d.privacy || {}, pc = x => d.total ? Math.round((+x || 0) / d.total * 100) + '%' : '0%';
    v.innerHTML = head('Technology', N(d.total) + ' devices seen in this range (' + tfLabel() + ')', '') +
      '<div class="grid g3">' + card('Device type', donut(d.types, 'Device type')) + card('Browsers', donut(d.browsers, 'Browsers')) + card('Operating systems', donut(d.os, 'Operating systems')) + '</div>' +
      '<div class="grid g3">' + card('Phone and computer models', bl(d.models)) + card('Brands', bl(d.brands)) + card('OS versions', bl(d.os_ver)) + '</div>' +
      '<div class="grid g3">' + card('Screen sizes', bl(d.screens)) + card('Languages', bl(d.langs)) + card('Time zones', bl(d.tz)) + '</div>' +
      '<div class="grid g3">' + card('Connection speed class', bl(d.conn)) + card('Network type', bl(d.net)) + card('Colour scheme', donut(d.scheme, 'Colour scheme')) + '</div>' +
      '<div class="grid g3">' + card('CPU cores', bl(d.cores)) + card('Memory', bl(d.memory)) + card('Graphics hardware', bl(d.gpu, { l: it => esc(String(it.k).slice(0, 44)), t: it => it.k })) + '</div>' +
      '<div class="grid g4">' + kpi('Touch screens', pc(pv.touch)) + kpi('Data saver on', pc(pv.sd)) + kpi('Do Not Track', pc(pv.dnt)) + kpi('VPN or hosting', pc((+pv.px || 0) + (+pv.host || 0))) + '</div>';
  };

  /* ---- behavior ---- */
  V.behavior = (v, d) => {
    const f = d.funnel || {}, tr = +f.tracked || 0, fp = x => tr ? Math.round((+x || 0) / tr * 100) : 0;
    const steps = [['Reached 25%', f.s25], ['Reached 50%', f.s50], ['Reached 75%', f.s75], ['Reached the bottom', f.s100]].map(s => ({ k: s[0], c: fp(s[1]) }));
    v.innerHTML = head('Behavior', 'What people do on the site.', '') +
      '<div class="grid g4">' + kpi('Page views measured', N(tr), '<span class="k-d">of ' + N(f.n) + ' total</span>') + kpi('Interacted', fp(f.inter) + '%', '<span class="k-d">clicked, scrolled or typed</span>') +
      kpi('Avg time on page', f.dur > 0 ? DUR(f.dur) : 'No data', '') + kpi('Click events', N((d.types.find(t => t.k === 'click') || {}).c || 0), '') + '</div>' +
      '<div class="grid g2">' + card('Scroll depth', bl(steps, { v: it => it.c + '%', n: it => it.c }), 'Share of measured page views') + card('Event types', donut(d.types, 'Events')) + '</div>' +
      '<div class="grid g2">' + card('Most clicked', table([{ h: 'Element', c: 'tr', f: r => '<span class="badge">' + esc(r.t || 'el') + '</span> ' + esc(r.l || '(no label)') }, { h: 'Target', c: 'tr', f: r => esc(r.h || '') }, { h: 'Clicks', r: 1, f: r => N(r.c) }], d.clicks), '', 'flush') +
      '<div>' + card('Outbound links', bl(d.outbound), 'Where people leave to') + '<div style="height:14px"></div>' + card('Downloads', d.downloads.length ? table([{ h: 'File', c: 'tr', f: r => esc(r.l || r.h) }, { h: 'Count', r: 1, f: r => N(r.c) }], d.downloads) : empty('No downloads tracked.'), '', 'flush') + '</div></div>' +
      '<div class="grid g2">' + card('Rage clicks', d.rage.length ? table([{ h: 'Page', c: 'tr', f: r => esc(r.p) }, { h: 'Element', c: 'tr', f: r => esc(r.l || '') }, { h: 'Times', r: 1, f: r => N(r.c) }], d.rage) : empty('No rage clicks. Nothing is frustrating visitors.'), 'Repeated fast clicks in one spot', 'flush') +
      card('Script errors', d.errors.length ? table([{ h: 'Message', c: 'tr', f: r => esc(r.l) }, { h: 'Where', c: 'tr', f: r => esc(r.h) }, { h: 'Times', r: 1, f: r => N(r.c) }], d.errors) : empty('No script errors reported.'), 'Seen by real visitors', 'flush') + '</div>';
  };

  /* ---- bots ---- */
  const RS = { wd: 'Browser says it is automated', ph: 'PhantomJS markers', sel: 'Selenium markers', hl: 'Headless Chrome', nochrome: 'Chrome without window.chrome', nolang: 'No browser languages', zero: 'Zero-size window', swgl: 'Software graphics (SwiftShader)', noplug: 'Desktop Chrome with no plugins', touchmm: 'Phone user agent without touch', platmm: 'Platform does not match user agent', datacenter_ip: 'Data center IP address', no_accept_language: 'No Accept-Language header', no_sec_fetch: 'Missing browser security headers', burst_20: '20+ requests in a minute', burst_40: '40+ requests in a minute', ua_keyword: 'Bot word in user agent', empty_ua: 'Empty user agent' };
  V.bots = (v, d) => {
    const t = d.totals || {}, b = +t.b || 0, h = +t.h || 0, share = b + h ? Math.round(b / (b + h) * 100) : 0;
    v.innerHTML = head('Bots', esc(d.win.label) + '. Bots are excluded from every other section by default.', '') +
      '<div class="grid g4">' + kpi('Bot requests', N(b), '') + kpi('Human page views', N(h), '') + kpi('Bot share', share + '%', '') + kpi('Your own visits', N(t.i), '<span class="k-d">excluded</span>') + '</div>' +
      card('Bots vs people', '<div class="chart" id="botTrend"></div>') +
      '<div class="grid g2" style="margin-top:14px">' + card('Which bots visit', bl(d.names)) + card('Why they were flagged', bl(d.reasons, { l: it => esc(it.k.indexOf('known:') === 0 ? 'Known bot: ' + it.k.slice(6) : (RS[it.k] || it.k)), t: it => it.k })) + '</div>' +
      '<div class="grid g2">' + card('Busiest bot IPs', table([{ h: 'IP', f: r => '<span class="mono">' + esc(r.k) + '</span>' }, { h: 'Bot', f: r => esc(r.n || '') }, { h: 'Network', c: 'tr', f: r => esc(r.isp || '') }, { h: 'Requests', r: 1, f: r => N(r.c) }, { h: 'Last seen', f: r => esc(AGO(r.last)) }], d.ips), '', 'flush') +
      card('Suspicious but counted as people', d.suspects.length ? table([{ h: 'Score', f: r => '<span class="badge b-warn">' + r.s + '</span>' }, { h: 'IP', f: r => '<span class="mono">' + esc(r.ip) + '</span>' }, { h: 'Page', c: 'tr', f: r => esc(r.p) }, { h: 'Signals', c: 'tr', f: r => esc((r.r || '').split(',').map(x => RS[x] || x).join(', ')) }], d.suspects) : empty('Nothing borderline in this range.'), 'Score 30 to 59', 'flush') + '</div>';
    chart($('#botTrend'), { labels: d.trend.labels, bucket: d.trend.bucket, aria: 'Bot and human traffic', series: [{ name: 'People', color: 'var(--ac)', data: d.trend.humans }, { name: 'Bots', color: '#f0616d', data: d.trend.bots }] });
  };

  /* ---- insights ---- */
  V.insights = (v, d) => {
    const L = { good: ['Good news', 'b-good'], warn: ['Worth a look', 'b-warn'], bad: ['Needs attention', 'b-bad'], info: ['Good to know', 'b-info'] };
    const nm = Object.fromEntries(SECS.map(s => [s[0], s[1]]));
    v.innerHTML = head('Insights', 'Plain-language findings for ' + esc(d.win.label) + ' (' + tfLabel() + ').', '') +
      d.items.map(i => '<div class="ins ' + i.lvl + '"><div><span class="badge ' + L[i.lvl][1] + '">' + L[i.lvl][0] + '</span></div><div><h3>' + esc(i.title) + '</h3><p>' + esc(i.text) + '</p><a class="btn sm" href="#' + i.sec + '">Open ' + esc(nm[i.sec] || i.sec) + '</a></div></div>').join('');
  };

  /* ---- reports ---- */
  V.reports = v => {
    const today = CFG.today || new Date().toISOString().slice(0, 10);
    const chk = (name, val, text, on) => '<label><input type="checkbox" name="' + name + '[]" value="' + val + '"' + (on ? ' checked' : '') + '> ' + text + '</label>';
    v.innerHTML = head('Reports', 'Create a printable certificate or export raw data.', '') +
      '<form method="post" action="' + esc(location.pathname) + '" target="_blank" id="certForm"><input type="hidden" name="action" value="certificate"><input type="hidden" name="csrf" value="' + esc(CFG.csrf) + '"><input type="hidden" name="tf" id="cTf" value="' + esc(S.tf) + '">' +
      '<div class="grid g2">' + card('Period', '<div class="form"><label class="fld"><span>Type</span><select name="period_type" id="cType"><option value="daily">Daily</option><option value="weekly">Weekly (Monday to Sunday)</option><option value="monthly">Monthly</option><option value="custom">Custom range</option></select></label>' +
        '<label class="fld" id="cDateW"><span>Date inside the period</span><input type="date" name="period_date" value="' + today + '" max="' + today + '"></label>' +
        '<label class="fld" id="cFromW" hidden><span>From</span><input type="date" name="from" value="' + today + '"></label><label class="fld" id="cToW" hidden><span>To</span><input type="date" name="to" value="' + today + '"></label></div>' +
        '<p class="muted" style="margin:12px 0 0">Uses the traffic filter at the top (' + esc(tfLabel()) + ').</p>') +
      card('Document', '<div class="form"><label class="fld wide"><span>Title</span><input type="text" name="title" maxlength="70" value="Analytics Certificate"></label>' +
        '<label class="fld wide"><span>Subtitle (optional, up to 260 characters)</span><textarea name="subtitle" rows="2" maxlength="260" placeholder="A short description shown under the title"></textarea></label>' +
        '<label class="fld"><span>Issued to</span><input type="text" name="issued_to" maxlength="120" placeholder="Person or company"></label><label class="fld"><span>Organisation</span><input type="text" name="org" maxlength="80" value="PhotoZone Graphy"></label>' +
        '<label class="fld"><span>Signed by</span><input type="text" name="signer" maxlength="80" placeholder="Name"></label><label class="fld"><span>Signer title</span><input type="text" name="signer_title" maxlength="80" placeholder="e.g. Founder"></label>' +
        '<label class="fld"><span>Accent colour</span><input type="color" name="accent" value="' + esc(getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#f6821f') + '"></label>' +
        '<label class="fld"><span>Paper size</span><select name="paper"><option value="A4">A4</option><option value="LETTER">US Letter</option></select></label></div>') + '</div>' +
      card('What to include', '<div class="fld"><span>Numbers</span><div class="chk">' + chk('kpis', 'views', 'Page views', 1) + chk('kpis', 'visitors', 'Unique visitors', 1) + chk('kpis', 'sessions', 'Sessions', 1) + chk('kpis', 'new', 'New visitors', 0) + chk('kpis', 'returning', 'Returning visitors', 0) + chk('kpis', 'avg_dur', 'Avg time on page', 1) + chk('kpis', 'bounce', 'Bounce rate', 1) + chk('kpis', 'clicks', 'Clicks', 1) + chk('kpis', 'pps', 'Pages per session', 0) + '</div></div>' +
        '<div class="fld" style="margin-top:14px"><span>Sections</span><div class="chk">' + chk('sections', 'chart', 'Traffic chart', 1) + chk('sections', 'pages', 'Top pages', 1) + chk('sections', 'countries', 'Top countries', 1) + chk('sections', 'channels', 'Traffic sources', 1) + chk('sections', 'devices', 'Devices', 0) + chk('sections', 'browsers', 'Browsers and systems', 0) + '</div></div>' +
        '<label class="fld" style="margin-top:14px"><span>Note (optional, wraps automatically)</span><textarea name="note" rows="3" maxlength="900" placeholder="Anything you want printed on the certificate"></textarea></label>' +
        '<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn pri" type="submit">Generate PDF</button></div>') + '</form>' +
      '<div style="height:14px"></div>' + card('Export data (CSV)', '<p class="muted" style="margin-top:0">Exports follow the date range and traffic filter at the top. Opens in Excel or Google Sheets.</p><div style="display:flex;gap:8px;flex-wrap:wrap">' +
        ['daily|Daily totals', 'pages|Pages', 'countries|Countries', 'visitors|Visitors', 'pageviews|Every page view'].map(x => { const p = x.split('|'); return '<a class="btn" href="' + csvUrl(p[0]) + '">' + p[1] + '</a>'; }).join('') + '</div>');
    const sync = () => { const t = $('#cType').value; $('#cDateW').hidden = t === 'custom'; $('#cFromW').hidden = $('#cToW').hidden = t !== 'custom'; };
    $('#cType').addEventListener('change', sync); sync();
    $('#certForm').addEventListener('submit', () => { $('#cTf').value = S.tf; });
  };

  /* ============================================================ routing */
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; redraw = []; };
  function markNav() {
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.s === cur));
    const s = SECS.find(x => x[0] === cur); $('#pageTitle').textContent = s ? s[1] : 'Analytics'; document.title = (s ? s[1] + ' | ' : '') + 'Analytics | PhotoZone Graphy Admin';
  }
  function load(sec, nc) {
    clearTimers(); cur = sec; markNav(); hideTip();
    if (sigCtl) sigCtl.abort(); sigCtl = new AbortController();
    const v = $('#view');
    if (sec === 'reports' || sec === 'visitors') { V[sec](v); return; }
    v.innerHTML = skeleton();
    const sig = sigCtl.signal;
    api(sec, nc ? { nc: 1 } : {}, sig).then(d => { if (sig.aborted) return; maxId = Math.max(maxId, d.max_id || 0); hidePill(); V[sec](v, d); })
      .catch(e => { if (e.name === 'AbortError') return; v.innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
  }
  const route = () => { let h = (location.hash || '#summary').slice(1).split('?')[0]; if (!V[h]) h = 'summary'; $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); load(h, false); $('#view').scrollTop = 0; window.scrollTo(0, 0); };

  /* ---- "new visits" pill: counts people only, so it never fires for bots or you ---- */
  const pill = $('#newPill');
  function hidePill() { pill.hidden = true; }
  function pulse() {
    if (document.hidden || cur === 'realtime') return;
    fetch(location.pathname + '?a=pulse&since=' + maxId + '&tf=' + (S.tf === 'bots' ? 'bots' : 'humans'), { credentials: 'same-origin', cache: 'no-store' }).then(r => r.json()).then(j => {
      if (j && j.n > 0) { pill.textContent = j.n + (j.n === 1 ? ' new visit' : ' new visits') + ' - refresh'; pill.hidden = false; }
    }).catch(() => { });
  }
  setInterval(pulse, 25000);
  pill.addEventListener('click', () => { hidePill(); load(cur, true); });

  /* ============================================================ chrome */
  $('#nav').innerHTML = SECS.map(s => '<a href="#' + s[0] + '" data-s="' + s[0] + '">' + ic(s[2]) + '<span>' + s[1] + '</span></a>').join('');
  $('#menuBtn').innerHTML = ic('menu'); $('#refreshBtn').innerHTML = ic('refresh'); $('#themeBtn').innerHTML = ic('palette'); $('#popX').innerHTML = ic('x');
  $('#menuBtn').addEventListener('click', () => { $('#side').classList.add('on'); $('#scrim').classList.add('on'); });
  $('#scrim').addEventListener('click', () => { $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); });
  $('#refreshBtn').addEventListener('click', () => { const b = $('#refreshBtn'); b.classList.add('spin'); setTimeout(() => b.classList.remove('spin'), 900); load(cur, true); });

  const rangeSel = $('#rangeSel'), tfSel = $('#tfSel'), cust = $('#cust'), dFrom = $('#dFrom'), dTo = $('#dTo');
  function syncCtl() {
    rangeSel.value = S.range; tfSel.value = S.tf; cust.hidden = S.range !== 'custom';
    if (S.range === 'custom') {
      if (!S.to) S.to = CFG.today; if (!S.from) { const d = new Date(S.to + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 6); S.from = d.toISOString().slice(0, 10); }
      dFrom.value = S.from; dTo.value = S.to;
    }
  }
  const changed = () => { saveS(); syncCtl(); load(cur, false); };
  rangeSel.addEventListener('change', () => { S.range = rangeSel.value; changed(); });
  tfSel.addEventListener('change', () => { S.tf = tfSel.value; changed(); });
  dFrom.addEventListener('change', () => { if (dFrom.value) { S.from = dFrom.value; if (S.to < S.from) S.to = S.from; changed(); } });
  dTo.addEventListener('change', () => { if (dTo.value) { S.to = dTo.value; if (S.from > S.to) S.from = S.to; changed(); } });
  syncCtl();

  /* ---- global search ---- */
  const gs = $('#gs'), gr = $('#gsRes'); let gt = null, gSeq = 0;
  gs.addEventListener('input', () => {
    clearTimeout(gt); const q = gs.value.trim();
    if (q.length < 2) { gr.hidden = true; return; }
    gt = setTimeout(() => {
      const my = ++gSeq;
      api('search', { q }).then(j => {
        if (my !== gSeq) return;
        gr.innerHTML = j.rows.length ? j.rows.map(r => '<button type="button" class="res" data-did="' + esc(r.did) + '"><span class="av ' + (+r.is_bot ? 'bot' : (r.username ? '' : 'guest')) + '" style="width:32px;height:32px;font-size:13px">' + esc(r.username ? r.username.charAt(0).toUpperCase() : 'G') + '</span><span><b>' + esc(r.username ? '@' + r.username : 'Guest') + '</b><small>' + FLAG(r.country_code) + ' ' + esc(place(r)) + ' &middot; ' + esc(devName(r)) + ' &middot; ' + esc(r.last_ip || '') + '</small></span></button>').join('') + '<button type="button" class="res" data-all="1"><span>See all matches in Visitors</span></button>' : '<div class="empty" style="padding:14px">No visitors match.</div>';
        gr.hidden = false;
      }).catch(() => { });
    }, 260);
  });
  gs.addEventListener('keydown', e => { if (e.key === 'Enter') { VQ.q = gs.value.trim(); VQ.open = ''; gr.hidden = true; if (location.hash === '#visitors') load('visitors', false); else location.hash = '#visitors'; } if (e.key === 'Escape') gr.hidden = true; });
  gr.addEventListener('click', e => {
    const b = e.target.closest('.res'); if (!b) return; gr.hidden = true;
    if (b.dataset.all) { VQ.q = gs.value.trim(); VQ.open = ''; if (location.hash === '#visitors') load('visitors', false); else location.hash = '#visitors'; } else goVisitor(b.dataset.did);
  });
  document.addEventListener('click', e => { if (!$('#searchBox').contains(e.target)) gr.hidden = true; });

  /* ---- appearance: theme + accent only ---- */
  const pop = $('#pop'), ACC = ['#f6821f', '#3b82f6', '#22c55e', '#a78bfa', '#ec4899', '#14b8a6', '#ef4444'];
  $('#accSw').innerHTML = ACC.map(c => '<button type="button" data-c="' + c + '" style="background:' + c + '" aria-label="Accent ' + c + '"></button>').join('');
  function applyTheme() {
    const t = localStorage.getItem('pzg_an_theme') || 'system', a = localStorage.getItem('pzg_an_accent') || '#f6821f';
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches), r = document.documentElement;
    r.setAttribute('data-theme', dark ? 'dark' : 'light'); r.style.setProperty('--ac', a); r.style.setProperty('--ac-rgb', hexRgb(a));
    const lum = (parseInt(a.substr(1, 2), 16) * 299 + parseInt(a.substr(3, 2), 16) * 587 + parseInt(a.substr(5, 2), 16) * 114) / 1000;
    r.style.setProperty('--onac', lum > 150 ? '#111' : '#fff');
    $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $$('#accSw button').forEach(b => b.classList.toggle('on', b.dataset.c === a)); $('#accIn').value = a;
  }
  $('#themeBtn').addEventListener('click', () => { pop.hidden = !pop.hidden; });
  $('#popX').addEventListener('click', () => { pop.hidden = true; });
  $('#themeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { localStorage.setItem('pzg_an_theme', b.dataset.t); applyTheme(); } });
  $('#accSw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { localStorage.setItem('pzg_an_accent', b.dataset.c); applyTheme(); } });
  $('#accIn').addEventListener('input', e => { localStorage.setItem('pzg_an_accent', e.target.value); applyTheme(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { pop.hidden = true; gr.hidden = true; } });
  applyTheme();

  /* ---- global listeners ---- */
  const view = $('#view');
  const tipAt = e => { const t = e.target.closest ? e.target.closest('[data-tip]') : null; if (!t) { hideTip(); return; } const p = t.getAttribute('data-tip').split('|'); showTip('<b>' + esc(p[0]) + '</b>' + esc(p[1] || ''), e.clientX, e.clientY); };
  view.addEventListener('mousemove', tipAt); view.addEventListener('click', tipAt); view.addEventListener('mouseleave', hideTip);
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => redraw.forEach(f => f()), 150); });
  window.addEventListener('hashchange', route);
  route();
})();
