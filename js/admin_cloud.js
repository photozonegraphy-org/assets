/* admin_cloud.js - PhotoZone Cloud admin console. Shares its helpers and look with the analytics console. No libraries. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = n => Number(n || 0).toLocaleString('en-US');
  const K = n => { n = Number(n || 0); if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (n >= 1e4) return Math.round(n / 1e3) + 'k'; if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k'; return String(Math.round(n * 10) / 10); };
  const DUR = s => { s = Math.round(Number(s || 0)); if (s < 60) return s + 's'; const m = Math.floor(s / 60); if (m < 60) return m + 'm ' + (s % 60) + 's'; return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };
  const MS = v => { v = Number(v || 0); return v >= 1000 ? (v / 1000).toFixed(2).replace(/0$/, '') + ' s' : Math.round(v) + ' ms'; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const bd = t => new Date(String(t).replace(' ', 'T') + '+06:00');          // all stored times are Bangladesh time
  const stamp = t => { const p = String(t).slice(5, 10).split('-'); return (+p[1]) + ' ' + MON[+p[0] - 1] + ' ' + String(t).slice(11, 16); };
  const AGO = t => { let d = (Date.now() - bd(t).getTime()) / 1000; if (d < 0) d = 0; if (d < 60) return Math.floor(d) + 's ago'; if (d < 3600) return Math.floor(d / 60) + 'm ago'; if (d < 86400) return Math.floor(d / 3600) + 'h ago'; if (d < 2592000) return Math.floor(d / 86400) + 'd ago'; return stamp(t) + ' ' + String(t).slice(0, 4); };
  const WHEN = t => stamp(t) + ', ' + String(t).slice(0, 4) + ' (BD time)';
  const FLAG = cc => (cc && cc.length === 2) ? String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0))) : '\uD83C\uDF10';
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',');
  const head = (t, sub, actions) => '<div class="head"><div><h2>' + t + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="head-a">' + (actions || '') + '</div></div>';
  const card = (t, body, note, cls) => '<div class="card ' + (cls || '') + '"><div class="card-h"><h3>' + t + '</h3>' + (note ? '<span>' + note + '</span>' : '') + '</div>' + body + '</div>';
  const empty = t => '<div class="empty">' + (t || 'No data in this range yet.') + '</div>';
  const skeleton = () => '<div class="grid g4">' + '<div class="skel" style="height:98px"></div>'.repeat(4) + '</div><div class="skel" style="height:300px"></div>';
  const kpi = (l, v, sub) => '<div class="card kpi"><div class="k-l">' + l + '</div><div class="k-v">' + v + '</div>' + (sub || '') + '</div>';
  function table(cols, rows) {
    if (!rows || !rows.length) return empty();
    let h = '<div class="tw"><table class="t stack"><thead><tr>' + cols.map(c => '<th class="' + (c.r ? 'r' : '') + '">' + c.h + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach(r => { h += '<tr>' + cols.map(c => '<td class="' + (c.r ? 'r ' : '') + (c.c || '') + '" data-l="' + esc(c.h) + '">' + (c.f ? c.f(r) : esc(r[c.k])) + '</td>').join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  function bl(items, o) {
    o = o || {};
    if (!items || !items.length) return empty('No data yet');
    const val = it => +(o.n ? o.n(it) : it.c) || 0, max = Math.max.apply(null, items.map(val).concat([1]));
    return '<div class="bl">' + items.map(it => '<div class="bl-r"><span class="l" title="' + esc(o.t ? o.t(it) : it.k) + '">' + (o.l ? o.l(it) : esc(it.k)) + '</span><span class="v">' + (o.v ? o.v(it) : N(val(it))) + '</span><span class="bar"><i style="width:' + Math.max(2, val(it) / max * 100) + '%"></i></span></div>').join('') + '</div>';
  }
  const PAL = ['var(--ac)', '#5aa9ff', '#a78bfa', '#3ecf8e', '#e9b44c', '#f472b6', '#94a3b8', '#fb7185', '#22d3ee'];
  function donut(items, label, colors) {
    const tot = (items || []).reduce((a, b) => a + (+b.c || 0), 0);
    if (!tot) return empty('No data yet');
    let off = 0, segs = '';
    const col = i => (colors && colors[i]) || PAL[i % PAL.length];
    items.forEach((it, i) => { const p = it.c / tot * 100; segs += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:' + col(i) + '" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + (25 - off) + '"/>'; off += p; });
    return '<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="' + esc(label || 'Share') + '"><circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:var(--card2)"/>' + segs +
      '<text x="21" y="22.6" text-anchor="middle" style="fill:var(--tx);font-size:6px;font-weight:600">' + K(tot) + '</text></svg><div class="dl">' +
      items.map((it, i) => '<div><i style="background:' + col(i) + '"></i><span style="margin:0;color:var(--tx)">' + esc(it.k) + '</span><span>' + Math.round(it.c / tot * 100) + '%</span></div>').join('') + '</div></div>';
  }
  let toastT = null;
  function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.style.borderColor = bad ? 'var(--bad)' : ''; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200); }
  function modal(html) {
    const el = document.createElement('div'); el.className = 'modal';
    el.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(el);
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
    document.addEventListener('keydown', onKey);
    el.addEventListener('mousedown', e => { if (e.target === el) close(); });
    return { el, box: $('.modal-box', el), close };
  }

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
  function scale(max, frac) {
    if (max <= 0) return { top: 4, step: 1 };
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = Math.max(frac ? 1e-6 : 1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p);
    return { top: Math.ceil(max / step) * step, step };
  }
  let gid = 0;
  function lineChart(host, o) {
    const W = Math.max(300, host.clientWidth || 600), H = o.h || 250, pl = 44, pr = 12, pt = 12, pb = 26, fmt = o.fmt || N;
    const n = o.labels.length;
    if (!n) { host.innerHTML = empty(); return; }
    let mx = 0; o.series.forEach(s => s.data.forEach(v => { if (v > mx) mx = v; }));
    const sc = scale(mx, o.frac), iw = W - pl - pr, ih = H - pt - pb;
    const X = i => pl + (n < 2 ? iw / 2 : i * iw / (n - 1)), Y = v => pt + ih * (1 - v / sc.top), id = 'ga' + (++gid);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.aria || 'Chart') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + o.series[0].color + ';stop-opacity:.32"/><stop offset="1" style="stop-color:' + o.series[0].color + ';stop-opacity:0"/></linearGradient></defs>';
    for (let v = 0; v <= sc.top + 1e-9; v += sc.step) { const y = Y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--grid)"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" style="fill:var(--mu);font-size:11px">' + (o.fmt ? esc(fmt(v)) : K(v)) + '</text>'; }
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
    s += '<g class="hv" style="display:none;pointer-events:none"><line class="vl" y1="' + pt + '" y2="' + (pt + ih) + '" style="stroke:var(--bd2)"/>' + o.series.map(se => '<circle r="4" stroke-width="2" style="fill:var(--card);stroke:' + se.color + '"/>').join('') + '</g><rect class="hit" x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/></svg>';
    host.innerHTML = (o.legend === false ? '' : '<div class="legend">' + o.series.map(se => '<span><i style="background:' + se.color + '"></i>' + esc(se.name) + '</span>').join('') + '</div>') + s;
    const svg = $('svg', host), hv = $('.hv', svg), vl = $('.vl', svg), dots = $$('circle', hv);
    const move = ev => {
      const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * (W / r.width);
      const i = Math.max(0, Math.min(n - 1, n < 2 ? 0 : Math.round((x - pl) / (iw / (n - 1)))));
      hv.style.display = ''; vl.setAttribute('x1', X(i)); vl.setAttribute('x2', X(i));
      o.series.forEach((se, k) => { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(se.data[i])); });
      showTip('<b>' + esc(lblFull(o.labels[i], o.bucket)) + '</b>' + o.series.map(se => '<div><i style="background:' + se.color + '"></i>' + esc(se.name) + ': ' + esc(fmt(se.data[i])) + '</div>').join(''), ev.clientX, ev.clientY);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { hv.style.display = 'none'; hideTip(); });
  }
  function chart(host, o) { const draw = () => lineChart(host, o); draw(); redraw.push(draw); }
  const lbl = (s) => { const p = s.split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1]; };

  /* ================= admin_cloud.js: the part that is specific to Cloud ================= */
  const CFG = window.PZC_ADM || {};
  const IC = {
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1-.8-1.4-.8-2.4 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>';
  const SECS = [['overview', 'Overview and costs', 'chart'], ['users', 'People', 'users'], ['deleted', 'Deleted files', 'trash'], ['hosting', 'Hosting analytics', 'globe'], ['hostctl', 'Hosting controls', 'server'],
    ['access', 'Access and API', 'key'], ['activity', 'Admin activity', 'list'], ['settings', 'Cost settings', 'gear']];
  const WINS = ['today', '3d', '7d', '30d', 'month', 'lastmonth', 'all'];
  const S = { w: '30d' };
  try { const sv = localStorage.getItem('pzc_adm_w'); if (WINS.includes(sv)) S.w = sv; } catch (e) { }
  let cur = '', redraw = [], ctl = null, RATE = 122;
  const B = n => { n = +n || 0; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return (i ? n.toFixed(n >= 100 ? 0 : 1) : Math.round(n)) + ' ' + u[i]; };
  const SP = v => v == null ? '<span class="soft">No data</span>' : B(v) + '/s';
  const USD = n => { n = +n || 0; return '$' + (n === 0 ? '0.00' : n < 0.01 ? n.toFixed(4) : n < 100 ? n.toFixed(2) : N(Math.round(n))); };
  const BDT = n => '৳' + N(Math.round((+n || 0) * RATE));
  const MONEY = n => '<b>' + USD(n) + '</b> <span class="soft">' + BDT(n) + '</span>';
  const OPS = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : N(n); };
  const star = t => '<p class="star">* ' + t + '</p>';
  const qs = extra => { const p = new URLSearchParams(); p.set('w', S.w); Object.keys(extra || {}).forEach(k => { const v = extra[k]; if (v !== undefined && v !== null && v !== '') p.set(k, v); }); return p.toString(); };
  const parse = r => r.json().catch(() => ({ error: 'Unexpected response (' + r.status + ')' })).then(j => { if (!r.ok || j.error) throw new Error(j.error || 'Request failed'); return j; });
  const api = (a, extra, signal) => fetch(location.pathname + '?a=' + a + '&' + qs(extra), { credentials: 'same-origin', cache: 'no-store', signal }).then(parse);
  const post = (a, data) => { const b = new URLSearchParams(data); b.set('a', a); b.set('csrf', CFG.csrf); b.set('w', S.w); return fetch(location.pathname, { method: 'POST', credentials: 'same-origin', body: b }).then(parse); };
  const lblFull = (s) => { const p = s.slice(0, 10).split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0]; };
  const days = (a, b) => { const out = []; const d = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'); while (d <= e && out.length < 400) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); } return out; };
  const fill = (rows, from, to, key) => { const m = {}; (rows || []).forEach(r => { m[String(r.day).slice(0, 10)] = r; }); let ds = days(from, to); if (ds.length > 120) ds = ds.slice(-120); return { labels: ds, get: f => ds.map(d => +((m[d] || {})[f] || 0)) }; };
  const btn = (t, attrs, cls) => '<button type="button" class="btn ' + (cls || '') + '" ' + (attrs || '') + '>' + t + '</button>';
  const winSub = d => esc(d.label || (d.win && d.win.label) || '') + ', times in Bangladesh time';

  /* ------------------------------------------------------------ overview */
  const V = {};
  V.overview = (v, d) => {
    RATE = d.settings.usd_bdt || RATE; const c = d.cur, k = c.cost, u = c.usage, st = d.stored, win = d.win;
    const spd = d.speed;
    const rows = d.rows.map(r => ({ label: r.label, cost: r.cost.total, a: r.a, b: r.b, up: r.uploads, dl: r.downloads, de: r.deletes }));
    const ser = fill(d.series, win.from, win.to);
    v.innerHTML = head('Cloud overview', winSub(win), btn('Export per-person CSV', 'data-act="csv"', 'sm')) +
      '<div class="grid g4">' + kpi('Estimated cost, ' + esc(win.label.toLowerCase()), MONEY(k.total), '<span class="k-d">After the monthly free tier</span>') +
      kpi('This month so far', MONEY(d.month.total), '<span class="k-d">Projected for the month: ' + USD(d.projected.total) + '</span>') +
      kpi('Stored in R2', B(st.bytes), '<span class="k-d">' + N(st.files) + ' files, ' + N(st.users) + ' people</span>') +
      kpi('In the trash', B(st.trash_bytes), '<span class="k-d">' + N(st.trashed) + ' files, still billed until deleted</span>') + '</div>' +
      '<div class="grid g4">' + kpi('Class A operations', OPS(u.class_a), '<span class="k-d">Writes and lists. ' + USD(k.a) + ' after free tier</span>') +
      kpi('Class B operations', OPS(+u.class_b + (d.cur.host.requests || 0) * (1 - (d.settings.hosting_cache_hit || 0) / 100)), '<span class="k-d">Reads. ' + USD(k.b) + ' after free tier</span>') +
      kpi('Uploads / downloads', N(u.uploads) + ' / ' + N(u.downloads), '<span class="k-d">' + B(u.upload_bytes) + ' in, ' + B(u.download_bytes) + ' out</span>') +
      kpi('Deleted for good', N(u.deletes), '<span class="k-d">' + B(u.delete_bytes) + ' freed</span>') + '</div>' +
      '<div class="grid g2">' + card('Cost per day', '<div id="chCost" class="chart"></div>', 'Storage share plus operations, before the free tier') + card('Uploads and downloads', '<div id="chUse" class="chart"></div>') + '</div>' +
      '<div class="grid g21">' + card('Costs by period', table([
        { h: 'Period', f: r => esc(r.label) }, { h: 'Estimated cost', r: 1, f: r => MONEY(r.cost) }, { h: 'Class A', r: 1, f: r => OPS(r.a) }, { h: 'Class B', r: 1, f: r => OPS(r.b) },
        { h: 'Uploads', r: 1, f: r => N(r.up) }, { h: 'Downloads', r: 1, f: r => N(r.dl) }, { h: 'Deleted', r: 1, f: r => N(r.de) }].map(x => x), rows.concat([{ label: 'Projected, full month', cost: d.projected.total, a: null, b: null, up: 0, dl: 0, de: 0 }]).map(r => Object.assign({}, r, { a: r.a == null ? 0 : r.a }))), 'Net of free tier') +
      card('Where the money goes', bl([{ k: 'Storage', c: k.storage }, { k: 'Class A (writes)', c: k.a }, { k: 'Class B (reads)', c: k.b }, { k: 'Workers requests', c: k.workers }], { v: it => USD(it.c), n: it => +it.c }), esc(win.label)) + '</div>' +
      '<div class="grid g3">' + card('Biggest accounts', bl(d.top, { l: it => '<a href="#user/' + it.id + '">' + esc(it.username) + '</a>', v: it => B(it.bytes) + ' · ' + USD(it.cost), n: it => +it.bytes })) +
      card('By file type', donut(d.types.map(t => ({ k: t.k, c: +t.b })), 'File types by size')) +
      card('Speeds and housekeeping', '<dl class="kv"><dt>Average upload speed</dt><dd>' + SP(spd.up) + '</dd><dt>Average download speed</dt><dd>' + SP(spd.down) + '</dd><dt>Deleted files remembered</dt><dd>' + N(d.deleted.n || 0) + ' (' + B(d.deleted.b || 0) + '), kept ' + CFG.keepDays + ' days</dd><dt>Hosted</dt><dd>' + N((d.hosted || {}).f || 0) + ' files, ' + N((d.hosted || {}).w || 0) + ' websites</dd></dl>' + star('Speeds are reported by each person\'s browser, because files go straight between the browser and R2.')) + '</div>' +
      star('Cost is an estimate from Cloudflare R2 Standard prices, using the current stored size and the operations counted since this version went live. Egress is free. Deleting, aborting uploads and the bucket itself add nothing. Change prices and the free tier in Cost settings.');
    chart($('#chCost'), { labels: ser.labels, series: [{ name: 'Estimated cost', color: 'var(--ac)', data: fill(d.series, win.from, win.to).get('cost') }], fmt: x => USD(x), frac: true, aria: 'Cost per day' });
    chart($('#chUse'), { labels: ser.labels, series: [{ name: 'Uploads', color: 'var(--ac)', data: ser.get('uploads') }, { name: 'Downloads', color: '#5aa9ff', data: ser.get('downloads') }, { name: 'Deleted', color: '#f0616d', data: ser.get('deletes') }], aria: 'Uploads and downloads per day' });
  };

  /* -------------------------------------------------------------- people */
  const UQ = { q: '', sort: 'used', page: 1 };
  V.users = (v) => {
    v.innerHTML = head('People', 'Everyone with files in Cloud. Open a person to see files, speeds, costs and controls.', '') +
      '<div class="bar-tools"><input class="grow" id="uq" type="search" placeholder="Name, email or id" value="' + esc(UQ.q) + '"><select id="us">' +
      [['used', 'Most stored'], ['files', 'Most files'], ['uploads', 'Most uploads'], ['downloads', 'Most downloads'], ['deletes', 'Most deleted'], ['ops', 'Most operations'], ['new', 'Newest'], ['name', 'Name']].map(o => '<option value="' + o[0] + '"' + (UQ.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div><div id="ul">' + skeleton() + '</div>';
    let t; const run = () => api('users', { q: UQ.q, sort: UQ.sort, page: UQ.page }).then(d => {
      $('#ul').innerHTML = card('', table([
        { h: 'Person', f: r => '<a href="#user/' + r.id + '"><b>' + esc(r.username) + '</b></a><div class="soft">' + esc(r.email) + '</div>' }, { h: 'Stored', r: 1, f: r => B(r.bytes) + '<div class="soft">' + N(r.files) + ' files' + (+r.trashed ? ', ' + N(r.trashed) + ' in trash' : '') + '</div>' },
        { h: 'Uploads', r: 1, f: r => N(r.uploads) + '<div class="soft">' + B(r.upload_bytes) + '</div>' }, { h: 'Downloads', r: 1, f: r => N(r.downloads) + '<div class="soft">' + B(r.download_bytes) + '</div>' },
        { h: 'Deleted', r: 1, f: r => N(r.deletes) }, { h: 'Class A / B', r: 1, f: r => OPS(r.class_a) + ' / ' + OPS(r.class_b) },
        { h: 'Up speed', r: 1, f: r => SP(r.up_speed) }, { h: 'Down speed', r: 1, f: r => SP(r.down_speed) }, { h: 'Est. cost', r: 1, f: r => USD(r.cost) }], d.rows), d.win.label) +
        '<div class="pager">' + (UQ.page > 1 ? btn('Previous', 'data-pg="-1"', 'sm') : '') + '<span class="soft">Page ' + UQ.page + '</span>' + (d.more ? btn('Next', 'data-pg="1"', 'sm') : '') + '</div>' +
        star('Cost per person is the gross figure (before the free tier), so the rows add up to more than the real bill. Speeds are browser-reported averages in the chosen window.');
      $$('#ul [data-pg]').forEach(b => b.addEventListener('click', () => { UQ.page += +b.dataset.pg; run(); }));
    }).catch(e => { $('#ul').innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
    $('#uq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { UQ.q = e.target.value.trim(); UQ.page = 1; run(); }, 280); });
    $('#us').addEventListener('change', e => { UQ.sort = e.target.value; UQ.page = 1; run(); });
    run();
  };

  /* ---------------------------------------------------------- one person */
  V.user = (v, d, id) => {
    const u = d.user, q = d.quota || {}, us = d.usage, st = d.stored, c = d.cost, win = d.win, ser = fill(d.series, (d.series[0] || {}).day || CFG.today, CFG.today);
    v.innerHTML = head(esc(u.username), esc(u.email) + ' · joined ' + esc(String(u.created_at).slice(0, 10)),
      '<a class="btn sm" href="#files/' + id + '">Files</a>' + btn('Download everything (ZIP)', 'data-act="zipall"', 'sm') + btn('Bonus storage', 'data-act="grant"', 'sm') + btn('Delete…', 'data-act="delmenu"', 'sm danger')) +
      '<div class="grid g4">' + kpi('Stored', B(st.bytes), '<span class="k-d">' + N(st.files) + ' files, ' + B(st.trash_bytes) + ' in trash</span>') +
      kpi('Plan allowance', q.total_bytes ? B(q.total_bytes) : 'Unknown', '<span class="k-d">Admin bonus: ' + B(d.bonus) + '</span>') +
      kpi('Estimated cost, ' + esc(win.label.toLowerCase()), MONEY(c.total), '<span class="k-d">Gross, before the free tier</span>') +
      kpi('Class A / B', OPS(us.class_a) + ' / ' + OPS(us.class_b), '<span class="k-d">' + esc(win.label) + '</span>') + '</div>' +
      '<div class="grid g4">' + kpi('Uploads', N(us.uploads), '<span class="k-d">' + B(us.upload_bytes) + ' · ' + (SP(d.speed.up)) + '</span>') + kpi('Downloads', N(us.downloads), '<span class="k-d">' + B(us.download_bytes) + ' · ' + SP(d.speed.down) + '</span>') +
      kpi('Deleted for good', N(us.deletes), '<span class="k-d">' + B(us.delete_bytes) + '</span>') + kpi('Hosting', N((d.hosted || {}).f || 0) + ' files, ' + N((d.hosted || {}).w || 0) + ' sites', '<span class="k-d">' + N((d.host || {}).requests || 0) + ' requests in window</span>') + '</div>' +
      '<div class="grid g2">' + card('Activity per day', '<div id="chU" class="chart"></div>') + card('By file type', donut(d.types.map(t => ({ k: t.k, c: +t.b })), 'File types')) + '</div>' +
      '<div class="grid g3">' + card('Security', '<dl class="kv"><dt>PIN lock</dt><dd>' + (d.lock.pin ? 'On' : 'Off') + '</dd><dt>Passkey</dt><dd>' + (d.lock.passkey ? (d.lock.only ? 'On, passkey only' : 'On') : 'Off') + '</dd><dt>API tokens</dt><dd>' + N(d.tokens) + ' active</dd></dl>') +
      card('Gave access to', table([{ h: 'Person', f: r => esc(r.grantee || r.invite_email || '') }, { h: 'Role', f: r => esc(r.role) }, { h: 'Status', f: r => '<span class="badge">' + esc(r.status) + '</span>' }], d.grants)) +
      card('Has access to', table([{ h: 'Owner', f: r => esc(r.owner) }, { h: 'Role', f: r => esc(r.role) }, { h: 'Status', f: r => '<span class="badge">' + esc(r.status) + '</span>' }], d.given)) + '</div>' +
      '<div class="grid g2">' + card('Cost breakdown', bl([{ k: 'Storage', c: c.storage }, { k: 'Class A', c: c.a }, { k: 'Class B', c: c.b }], { v: it => USD(it.c), n: it => +it.c }), esc(win.label)) +
      card('Deleted recently', '<a class="btn sm" href="#deleted/' + id + '">Show this person\'s deleted files</a>') + '</div>';
    chart($('#chU'), { labels: ser.labels, series: [{ name: 'Uploads', color: 'var(--ac)', data: ser.get('uploads') }, { name: 'Downloads', color: '#5aa9ff', data: ser.get('downloads') }, { name: 'Deleted', color: '#f0616d', data: ser.get('deletes') }], aria: 'Activity per day' });
    v.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
      if (a === 'grant') grantDialog(id, d.bonus, u.username);
      else if (a === 'zipall') zipRun(id, {}, u.username + '-cloud');
      else if (a === 'delmenu') deleteMenu(id, u.username, st);
    };
  };
  function grantDialog(id, bonus, name) {
    const m = modal('<h3>Bonus storage for ' + esc(name) + '</h3><p class="soft">Extra space on top of the plan. Set 0 to remove it. Currently ' + B(bonus) + '.</p><div class="form"><label class="fld"><span>Bonus in GB</span><input id="gbIn" inputmode="decimal" value="' + (bonus / 1073741824).toFixed(2).replace(/\.?0+$/, '') + '"></label></div><div class="mf">' + btn('Cancel', 'data-x', 'sm') + btn('Save', 'data-ok', 'pri sm') + '</div>');
    $('[data-x]', m.box).onclick = m.close;
    $('[data-ok]', m.box).onclick = () => post('grant', { user: id, gb: $('#gbIn', m.box).value }).then(() => { m.close(); toast('Bonus storage saved.'); load(cur, true); }).catch(e => toast(e.message, true));
  }
  /* every permanent delete asks for DELETE to be typed; the server checks it again */
  function deleteDialog(id, what, scope, ids, done) {
    const m = modal('<h3>Delete for good</h3><p>You are about to delete <b>' + esc(what) + '</b> permanently. The files leave R2 and cannot be brought back. Their names and sizes are remembered for ' + CFG.keepDays + ' days in Deleted files, and the action is written to the admin log.</p><label class="fld"><span>Type DELETE to confirm</span><input id="dlIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="DELETE"></label><div class="mf">' + btn('Cancel', 'data-x', 'sm') + btn('Delete for good', 'data-ok disabled', 'danger sm') + '</div>');
    const ok = $('[data-ok]', m.box), inp = $('#dlIn', m.box); ok.disabled = true; $('[data-x]', m.box).onclick = m.close; inp.focus();
    inp.addEventListener('input', () => { ok.disabled = inp.value.trim() !== 'DELETE'; });
    ok.onclick = () => { ok.disabled = true; ok.textContent = 'Deleting…'; post('delete', { user: id, scope, ids: (ids || []).join(','), confirm: inp.value.trim() }).then(r => { m.close(); toast(N(r.deleted) + ' files deleted' + (r.left ? '. ' + N(r.left) + ' are held as evidence or still running.' : '.')); if (done) done(); else load(cur, true); }).catch(e => { ok.disabled = false; ok.textContent = 'Delete for good'; toast(e.message, true); }); };
  }
  function deleteMenu(id, name, st) {
    const m = modal('<h3>Delete files of ' + esc(name) + '</h3><p class="soft">Choose what to remove. You will be asked to type DELETE next.</p><div class="stackbtn">' +
      btn('Empty the trash (' + N(st.trashed) + ' files, ' + B(st.trash_bytes) + ')', 'data-s="trash"', '') + btn('Delete everything (' + N(st.files) + ' files, ' + B(st.bytes) + ')', 'data-s="all"', 'danger') + btn('Cancel', 'data-x', 'sm') + '</div>');
    $('[data-x]', m.box).onclick = m.close;
    $$('[data-s]', m.box).forEach(b => b.onclick = () => { m.close(); deleteDialog(id, b.dataset.s === 'all' ? 'all ' + N(st.files) + ' files of ' + name : 'the trash of ' + name, b.dataset.s); });
  }
  /* ZIP: same streaming tool the Cloud uses, so big archives work and the server only signs links */
  function zipRun(id, extra, name) {
    if (!window.PZCDownload) { toast('The ZIP tool did not load. Reload the page.', true); return; }
    let ctlr = new AbortController(), t0 = Date.now();
    toast('Choose where to save the ZIP…');
    window.PZCDownload.downloadZip(() => api('zip_list', Object.assign({ user: id }, extra)).then(j => { if (!j.items.length) throw new Error('Nothing to download.'); toast('Packing ' + N(j.items.length) + ' files…'); return j.items; }), name + '.zip', {
      signal: ctlr.signal, refresh: ids => api('zip_list', { user: id, ids: ids.join(','), refresh: 1 }).then(j => j.items), onProgress: (done, total) => { const p = total ? Math.round(done / total * 100) : 0, sp = done / Math.max(1, (Date.now() - t0) / 1000); $('#toast').textContent = 'ZIP ' + p + '% · ' + B(done) + ' of ' + B(total) + ' · ' + B(sp) + '/s'; $('#toast').hidden = false; }
    }).then(() => toast('ZIP finished.')).catch(e => { if (e && e.aborted) toast('ZIP cancelled.'); else toast(e.message || 'ZIP failed.', true); });
  }

  /* --------------------------------------------------------------- files */
  const pgInfo = { more: false };
  const FQ = { q: '', type: '', state: '', sort: 'new', page: 1 }; let selected = new Set(), curRows = [];
    /* how the files are shown: names only, list with small previews, or a grid of big previews. The choice is remembered. */
  const FV = { mode: 'list' };
  try { const m = localStorage.getItem('pzc_adm_fv'); if (['names', 'list', 'grid'].includes(m)) FV.mode = m; } catch (e) { }
  const thumbImg = (r, cls) => r.thumb ? '<img class="' + cls + '" src="' + esc(r.thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'' + cls + ' none\',textContent:\'No preview\'}))">' : '<span class="' + cls + ' none">' + esc((r.file_type || 'file').toUpperCase()) + '</span>';
  const rowActs = r => '<button type="button" class="btn sm" data-view="' + r.id + '">View</button> <button type="button" class="btn sm" data-dl="' + r.id + '">Download</button> <button type="button" class="btn sm danger" data-del="' + r.id + '">Delete</button>';
  const fileCols = withThumb => [
    { h: '<input type="checkbox" id="fall" aria-label="Select all on this page">', f: r => '<input type="checkbox" class="fcb" data-id="' + r.id + '"' + (selected.has(+r.id) ? ' checked' : '') + ' aria-label="Select">' }]
    .concat(withThumb ? [{ h: 'Preview', f: r => '<a href="#" data-view="' + r.id + '" class="thl" aria-label="View">' + thumbImg(r, 'th') + '</a>' }] : [])
    .concat([{ h: 'Name', c: 'tr', f: r => '<a href="#" data-view="' + r.id + '"><b>' + esc(r.original_name) + '</b></a>' + (+r.is_trashed ? ' <span class="badge b-warn">Trash</span>' : '') }, { h: 'Type', f: r => esc(r.file_type || '') },
      { h: 'Size', r: 1, f: r => B(r.size) }, { h: 'Added', f: r => esc(String(r.sort_at || '').slice(0, 16)) }, { h: '', r: 1, f: rowActs }]);
  const gridView = rows => rows.length ? '<div class="fgrid">' + rows.map(r => '<div class="fcard' + (selected.has(+r.id) ? ' sel' : '') + '"><label class="fck"><input type="checkbox" class="fcb" data-id="' + r.id + '"' + (selected.has(+r.id) ? ' checked' : '') + ' aria-label="Select ' + esc(r.original_name) + '"></label>' +
    '<a href="#" data-view="' + r.id + '" class="fth" aria-label="View ' + esc(r.original_name) + '">' + thumbImg(r, 'fi') + (+r.is_trashed ? '<span class="badge b-warn fb">Trash</span>' : '') + '</a>' +
    '<div class="fmeta"><div class="fn" title="' + esc(r.original_name) + '">' + esc(r.original_name) + '</div><div class="soft">' + esc(r.file_type || '') + ' · ' + B(r.size) + '</div><div class="fa">' + rowActs(r) + '</div></div></div>').join('') + '</div>' : empty();
V.files = (v, _d, id) => { FQ.uid = id;
    selected = new Set();
    v.innerHTML = head('Files', '<span id="fSub"></span>', '<a class="btn sm" href="#user/' + id + '">Back to person</a>') +
      '<div class="bar-tools"><input class="grow" id="fq" type="search" placeholder="Search by file name" value="' + esc(FQ.q) + '">' +
      '<select id="ft"><option value="">All types</option>' + ['image', 'video', 'audio', 'pdf', 'document', 'code', 'raw', 'archive', 'other'].map(x => '<option' + (FQ.type === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<select id="fs2"><option value="">Files and trash</option><option value="live"' + (FQ.state === 'live' ? ' selected' : '') + '>Not in trash</option><option value="trash"' + (FQ.state === 'trash' ? ' selected' : '') + '>Only trash</option></select>' +
      '<select id="fo">' + [['new', 'Newest'], ['old', 'Oldest'], ['big', 'Largest'], ['name', 'Name']].map(o => '<option value="' + o[0] + '"' + (FQ.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      '<div class="bar-tools" id="fa"></div><div id="fl">' + skeleton() + '</div>';
    const act = () => {
      const n = selected.size; $('#fa').innerHTML = (n ? '<span class="badge b-ac">' + n + ' selected</span>' + btn('Download selected (ZIP)', 'data-a="zipsel"', 'sm') + btn('Delete selected…', 'data-a="delsel"', 'sm danger') + btn('Clear', 'data-a="clr"', 'sm') :
        btn('Download this list (ZIP)', 'data-a="ziplist"', 'sm')) + '<span class="grow"></span><div class="seg fv" role="group" aria-label="How to show files">' + [['names', 'Names'], ['list', 'List with previews'], ['grid', 'Grid']].map(m => '<button type="button" data-fv="' + m[0] + '" class="' + (FV.mode === m[0] ? 'on' : '') + '" aria-pressed="' + (FV.mode === m[0]) + '">' + m[1] + '</button>').join('') + '</div>';
    };
    const run = () => api('files', { user: id, q: FQ.q, type: FQ.type, state: FQ.state, sort: FQ.sort, page: FQ.page }).then(d => {
      curRows = d.rows; pgInfo.more = d.more; $('#fSub').textContent = d.user + ' · ' + N(d.total.n) + ' files, ' + B(d.total.b);
      $('#fl').innerHTML = (FV.mode === 'grid' ? gridView(d.rows) : card('', table(fileCols(FV.mode === 'list'), d.rows))) +
        '<div class="pager">' + (FQ.page > 1 ? btn('Previous', 'data-pg="-1"', 'sm') : '') + '<span class="soft">Page ' + FQ.page + '</span>' + (d.more ? btn('Next', 'data-pg="1"', 'sm') : '') + '</div>';
      act();
    }).catch(e => { $('#fl').innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
    const byId = x => curRows.find(r => +r.id === +x);
    v.onchange = e => {
      if (e.target.id === 'fall') { $$('.fcb').forEach(cb => { cb.checked = e.target.checked; e.target.checked ? selected.add(+cb.dataset.id) : selected.delete(+cb.dataset.id); }); act(); }
      else if (e.target.classList.contains('fcb')) { e.target.checked ? selected.add(+e.target.dataset.id) : selected.delete(+e.target.dataset.id); act(); }
    };
    v.onclick = e => {
      const t = e.target.closest('button,a'); if (!t) return;
      if (t.dataset.fv) { FV.mode = t.dataset.fv; try { localStorage.setItem('pzc_adm_fv', FV.mode); } catch (er) { } run(); return; }
      if (t.dataset.view) { e.preventDefault(); viewFile(+t.dataset.view, () => curRows, () => { if (!pgInfo.more) return null; FQ.page++; return run().then(() => curRows); }, () => { if (FQ.page <= 1) return null; FQ.page--; return run().then(() => curRows); }); }
      else if (t.dataset.dl) api('download', { id: t.dataset.dl }).then(j => { const a = document.createElement('a'); a.href = j.url; a.rel = 'noopener'; a.click(); }).catch(er => toast(er.message, true));
      else if (t.dataset.del) { const r = byId(t.dataset.del); deleteDialog(id, '"' + r.original_name + '" (' + B(r.size) + ')', 'ids', [r.id], run); }
      else if (t.dataset.pg) { FQ.page += +t.dataset.pg; run(); }
      else if (t.dataset.a === 'zipsel') zipRun(id, { ids: Array.from(selected).join(',') }, 'selected-files');
      else if (t.dataset.a === 'ziplist') zipRun(id, { state: FQ.state }, 'cloud-files');
      else if (t.dataset.a === 'delsel') deleteDialog(id, N(selected.size) + ' selected files', 'ids', Array.from(selected), () => { selected = new Set(); run(); });
      else if (t.dataset.a === 'clr') { selected = new Set(); $$('.fcb,#fall').forEach(cb => cb.checked = false); act(); }
    };
    let t; $('#fq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { FQ.q = e.target.value.trim(); FQ.page = 1; run(); }, 280); });
    $('#ft').addEventListener('change', e => { FQ.type = e.target.value; FQ.page = 1; run(); }); $('#fs2').addEventListener('change', e => { FQ.state = e.target.value; FQ.page = 1; run(); }); $('#fo').addEventListener('change', e => { FQ.sort = e.target.value; FQ.page = 1; run(); });
    run();
  };
  /* viewer with previous / next (buttons, arrow keys and swipe); crosses to the next page of the list at the end */
  function viewFile(id, getRows, nextPage, prevPage) {
    let rows = getRows(), i = rows.findIndex(r => +r.id === +id), m = null, tok = 0;
    const show = () => {
      const r = rows[i], my = ++tok; if (!r) return;
      const pos = (FQ.page - 1) * 60 + i + 1;
      api('view', { id: r.id }).then(j => {
        if (my !== tok) return;
        const ty = (j.mime || '').split('/')[0], u = esc(j.url); let body;
        if (ty === 'image' && !/svg|html/.test(j.mime)) body = '<img class="pv" src="' + u + '" alt="">';
        else if (ty === 'video') body = '<video class="pv" src="' + u + '" controls playsinline></video>';
        else if (ty === 'audio') body = '<audio src="' + u + '" controls></audio>';
        else if (j.mime === 'application/pdf') body = '<iframe class="pvf" src="' + u + '" sandbox></iframe>';
        else body = '<p class="soft">This type has no preview here. Download it to open it.</p>';
        const html = '<h3 class="tr">' + esc(j.name) + '</h3><p class="soft">' + esc(j.mime || '') + ' · ' + B(j.size) + ' · file ' + N(pos) + '</p><div class="pvwrap"><button type="button" class="pvn prev" data-go="-1" aria-label="Previous file">&#8249;</button><div class="pvbox">' + body + '</div><button type="button" class="pvn next" data-go="1" aria-label="Next file">&#8250;</button></div>' +
          '<div class="mf"><a class="btn sm" href="' + u + '" target="_blank" rel="noopener">Open in a tab</a>' + btn('Download', 'data-dl', 'sm') + btn('Delete', 'data-del', 'sm danger') + btn('Close', 'data-x', 'sm') + '</div>';
        if (!m) { m = modal(html); const old = m.close; m.close = () => { document.removeEventListener('keydown', key, true); old(); }; document.addEventListener('keydown', key, true); } else $('.modal-box', m.el).innerHTML = html;
        const bx = m.box; $('[data-x]', bx).onclick = m.close;
        $('[data-dl]', bx).onclick = () => api('download', { id: r.id }).then(d => { const a = document.createElement('a'); a.href = d.url; a.rel = 'noopener'; a.click(); }).catch(er => toast(er.message, true));
        $('[data-del]', bx).onclick = () => { m.close(); deleteDialog(+FQ.uid || r.user_id || 0, '"' + r.original_name + '" (' + B(r.size) + ')', 'ids', [r.id], () => $('#fq') && $('#fq').dispatchEvent(new Event('input'))); };
        $$('[data-go]', bx).forEach(x => x.onclick = () => go(+x.dataset.go));
        let sx = null; const wrap = $('.pvwrap', bx); wrap.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); wrap.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }, { passive: true });
        $('.prev', bx).disabled = i === 0 && FQ.page <= 1; $('.next', bx).disabled = i >= rows.length - 1 && !pgInfo.more;
        const nr = rows[i + 1]; if (nr && nr.thumb) { const im = new Image(); im.src = nr.thumb; }
      }).catch(e => toast(e.message, true));
    };
    const go = d => {
      const n = i + d;
      if (n >= 0 && n < rows.length) { i = n; show(); return; }
      const p = d > 0 ? nextPage() : prevPage(); if (!p) return;
      p.then(rs => { if (!rs || !rs.length) return; rows = rs; i = d > 0 ? 0 : rs.length - 1; show(); });
    };
    const key = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
    show();
  }

  /* ------------------------------------------------------------- deleted */
  const DQ = { q: '', page: 1 };
  V.deleted = (v, _d, id) => {
    v.innerHTML = head('Deleted files', 'Files removed from Cloud. The files are gone from R2; only the name, type and size are remembered for ' + CFG.keepDays + ' days.', id ? '<a class="btn sm" href="#deleted">Show everyone</a>' : '') +
      '<div class="bar-tools"><input class="grow" id="dq" type="search" placeholder="Search by file name" value="' + esc(DQ.q) + '"></div><div id="dl">' + skeleton() + '</div>';
    const run = () => api('deleted', { user: id || '', q: DQ.q, page: DQ.page }).then(d => {
      $('#dl').innerHTML = '<div class="chips" style="margin-bottom:12px">' + d.by.map(b => '<span class="badge">' + esc({ user: 'By the person', admin: 'By an admin', system: 'By cleanup' }[b.k] || b.k) + ': ' + N(b.c) + ' · ' + B(b.b) + '</span>').join('') + '</div>' +
        card('', table([{ h: 'When', f: r => esc(String(r.deleted_at).slice(0, 16)) }, { h: 'Person', f: r => '<a href="#user/' + r.user_id + '">' + esc(r.username || r.user_id) + '</a>' }, { h: 'File', c: 'tr', f: r => esc(r.original_name) },
          { h: 'Type', f: r => esc(r.file_type || '') }, { h: 'Size', r: 1, f: r => B(r.size_bytes) }, { h: 'Deleted by', f: r => '<span class="badge ' + (r.deleted_by === 'admin' ? 'b-warn' : '') + '">' + esc({ user: 'Person', admin: 'Admin', system: 'Cleanup' }[r.deleted_by] || r.deleted_by) + '</span>' }], d.rows)) +
        '<div class="pager">' + (DQ.page > 1 ? btn('Previous', 'data-pg="-1"', 'sm') : '') + '<span class="soft">Page ' + DQ.page + '</span>' + (d.more ? btn('Next', 'data-pg="1"', 'sm') : '') + '</div>';
      $$('#dl [data-pg]').forEach(b => b.addEventListener('click', () => { DQ.page += +b.dataset.pg; run(); }));
    }).catch(e => { $('#dl').innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
    let t; $('#dq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { DQ.q = e.target.value.trim(); DQ.page = 1; run(); }, 280); }); run();
  };

  /* ------------------------------------------------------------- hosting */
  V.hosting = (v, d) => {
    const h = d.sum, win = d.win, ser = fill(d.series, win.from, win.to);
    v.innerHTML = head('Hosting analytics', winSub(win), '<a class="btn sm" href="#hostctl">Open hosting controls</a>') +
      '<div class="grid g4">' + kpi('Page views', N(h.views || 0)) + kpi('Requests', OPS(h.requests || 0), '<span class="k-d">Served through the Worker</span>') + kpi('Traffic out', B(h.bytes || 0), '<span class="k-d">Egress from R2 is free</span>') +
      kpi('Hosting cost, ' + esc(win.label.toLowerCase()), MONEY(d.cost.total), '<span class="k-d">Reads and Worker requests, estimated</span>') + '</div>' +
      '<div class="grid g4">' + kpi('Hosted files', N(d.tot.f || 0)) + kpi('Websites', N(d.tot.w || 0)) + kpi('Accounts hosting', N(d.tot.u || 0)) + kpi('Hosted size served, all time', B(d.tot.b || 0)) + '</div>' +
      '<div class="grid g2">' + card('Requests per day', '<div id="chH" class="chart"></div>') + card('Traffic per day', '<div id="chHb" class="chart"></div>') + '</div>' +
      card('Per person', table([{ h: 'Person', f: r => '<a href="#user/' + r.user_id + '">' + esc(r.username) + '</a>' }, { h: 'Views', r: 1, f: r => N(r.views) }, { h: 'Requests', r: 1, f: r => OPS(r.requests) }, { h: 'Downloads', r: 1, f: r => N(r.downloads) },
        { h: 'Traffic', r: 1, f: r => B(r.bytes) }, { h: 'Est. cost', r: 1, f: r => USD(r.cost) }], d.per)) +
      card('Biggest hosted items', table([{ h: 'Name', c: 'tr', f: r => esc(r.name) }, { h: 'Kind', f: r => esc(r.kind) }, { h: 'Owner', f: r => '<a href="#user/' + r.user_id + '">' + esc(r.username) + '</a>' }, { h: 'Views', r: 1, f: r => N(r.views) }, { h: 'Traffic', r: 1, f: r => B(r.bytes) }, { h: 'State', f: r => +r.enabled ? '<span class="badge b-good">On</span>' : '<span class="badge">Off</span>' }], d.items)) +
      star('Hosting reads count as Class B only for the part the Cloudflare cache does not answer (set the cache hit share in Cost settings). Approvals, blocks and reports are in Hosting controls.');
    chart($('#chH'), { labels: ser.labels, series: [{ name: 'Requests', color: 'var(--ac)', data: ser.get('requests') }, { name: 'Views', color: '#5aa9ff', data: ser.get('views') }], aria: 'Hosting requests per day' });
    chart($('#chHb'), { labels: ser.labels, series: [{ name: 'Traffic', color: 'var(--ac)', data: ser.get('bytes') }], fmt: B, aria: 'Hosting traffic per day' });
  };
  V.hostctl = (v) => { v.innerHTML = head('Hosting controls', 'Approvals, websites, reports, domains, blocks and switches.', '<a class="btn sm" href="/admin/admin_hosting" target="_blank" rel="noopener">Open in a tab</a>') + '<iframe class="hostframe" src="/admin/admin_hosting" title="Hosting controls"></iframe>'; };

  /* -------------------------------------------------------------- access */
  V.access = (v, d) => {
    v.innerHTML = head('Access and API', 'Every shared Cloud and every active API token.', '') +
      card('Shared access', table([{ h: 'Owner', f: r => '<a href="#user/' + r.owner_id + '">' + esc(r.owner) + '</a>' }, { h: 'Given to', f: r => esc(r.grantee || r.invite_email || '') }, { h: 'Role', f: r => esc(r.role) }, { h: 'Status', f: r => '<span class="badge">' + esc(r.status) + '</span>' }], d.grants), 'Latest 100') +
      card('API tokens', table([{ h: 'Owner', f: r => '<a href="#user/' + r.user_id + '">' + esc(r.username) + '</a>' }, { h: 'Name', f: r => esc(r.name) }, { h: 'Created', f: r => esc(String(r.created_at).slice(0, 16)) }, { h: 'Last used', f: r => r.last_used_at ? esc(String(r.last_used_at).slice(0, 16)) : 'Never' },
        { h: '', r: 1, f: r => '<button type="button" class="btn sm danger" data-rev="' + r.id + '">Switch off</button>' }], d.tokens), 'Latest 100') + star('Switching a token off tells its owner by email and notification.');
    v.onclick = e => { const b = e.target.closest('[data-rev]'); if (!b) return; if (!confirm('Switch this token off? Its owner is told.')) return; post('revoke_token', { id: b.dataset.rev }).then(() => { toast('Token switched off.'); load(cur, true); }).catch(er => toast(er.message, true)); };
  };
  V.activity = (v, d) => {
    v.innerHTML = head('Admin activity', 'What admins did in Cloud: downloads, deletes, bonuses and setting changes.', '') +
      card('Actions', table([{ h: 'When', f: r => esc(String(r.created_at).slice(0, 16)) }, { h: 'Admin', f: r => esc(r.admin || r.admin_id) }, { h: 'Person', f: r => r.target ? '<a href="#user/' + r.user_id + '">' + esc(r.target) + '</a>' : '' }, { h: 'Action', f: r => esc(r.action) }, { h: 'Detail', c: 'tr', f: r => esc(r.detail) }], d.rows)) +
      (d.old && d.old.length ? card('Older storage-admin log', table([{ h: 'When', f: r => esc(String(r.created_at).slice(0, 16)) }, { h: 'Admin', f: r => esc(r.admin || r.admin_id) }, { h: 'Action', f: r => esc(r.action) }, { h: 'Target', c: 'tr', f: r => esc(r.detail) }], d.old)) : '');
  };

  /* ------------------------------------------------------------ settings */
  const FIELDS = [['usd_bdt', 'Dollar to Taka rate', 'Shown next to every dollar figure'], ['p_storage', 'Storage, $ per GB-month', 'R2 Standard: 0.015'], ['p_a', 'Class A, $ per million', 'Writes, lists, multipart. R2: 4.50'], ['p_b', 'Class B, $ per million', 'Reads and checks. R2: 0.36'],
    ['free_gb', 'Free storage, GB-month', 'R2: 10'], ['free_a', 'Free Class A, millions', 'R2: 1'], ['free_b', 'Free Class B, millions', 'R2: 10'], ['apply_free', 'Apply the free tier (1 yes, 0 no)', 'Off shows the gross cost'],
    ['workers_on', 'Count Workers requests (1 yes, 0 no)', 'Hosting traffic runs through a Worker'], ['p_workers', 'Workers, $ per million requests', 'Paid plan: 0.30'], ['free_workers', 'Free Workers requests, millions', 'Paid plan: 10'], ['workers_base', 'Workers plan, $ per month', 'Paid plan: 5'],
    ['hosting_cache_hit', 'Hosting cache hit share, %', 'The part of hosting reads Cloudflare\'s cache answers, so R2 is not read']];
  V.settings = (v, d) => {
    const s = d.settings; RATE = s.usd_bdt || RATE;
    v.innerHTML = head('Cost settings', 'Prices and assumptions behind every estimate. Defaults are Cloudflare\'s published R2 Standard prices.', '') +
      card('', '<form id="cf" class="form">' + FIELDS.map(f => '<label class="fld"><span>' + f[1] + '</span><input name="' + f[0] + '" inputmode="decimal" value="' + esc(String(s[f[0]])) + '"><small class="soft">' + f[2] + '</small></label>').join('') + '</form><div class="mf" style="justify-content:flex-start;margin-top:14px">' + btn('Save settings', 'data-ok', 'pri') + btn('Reset to Cloudflare prices', 'data-reset', '') + '</div>') +
      star('Prices were checked against Cloudflare\'s R2 pricing page. Storage uses the current stored size for every window, and the free tier is shared by the whole account, so it is prorated by the number of days in the window.');
    $('[data-ok]').onclick = () => { const o = {}; new FormData($('#cf')).forEach((val, k) => { o[k] = val; }); post('save_settings', o).then(() => { toast('Saved.'); load('settings', true); }).catch(e => toast(e.message, true)); };
    $('[data-reset]').onclick = () => { const o = {}; Object.keys(d.defaults).forEach(k => { o[k] = d.defaults[k]; }); o.usd_bdt = s.usd_bdt; post('save_settings', o).then(() => { toast('Back to Cloudflare prices.'); load('settings', true); }).catch(e => toast(e.message, true)); };
  };

  /* ============================================================ routing */
  const clearTimers = () => { redraw = []; };
  function parseHash() { const h = (location.hash || '#overview').slice(1).split('?')[0].split('/'); return { sec: h[0] || 'overview', id: +(h[1] || 0) || 0 }; }
  function markNav(sec, id) {
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.s === sec || (a.dataset.s === 'users' && (sec === 'user' || sec === 'files'))));
    const s = SECS.find(x => x[0] === sec); const t = s ? s[1] : (sec === 'user' ? 'Person' : sec === 'files' ? 'Files' : 'Cloud'); $('#pageTitle').textContent = t; document.title = t + ' | Cloud | PhotoZone Graphy Admin';
  }
  function load(sec, nc) {
    clearTimers(); const p = parseHash(); const id = p.id; cur = sec === undefined ? p.sec : sec; markNav(cur, id); hideTip();
    if (ctl) ctl.abort(); ctl = new AbortController(); const sig = ctl.signal, v = $('#view'); v.onclick = null; v.onchange = null;
    if (cur === 'users' || cur === 'files' || cur === 'deleted' || cur === 'hostctl') { if (cur === 'files' && !id) { location.hash = '#users'; return; } V[cur](v, null, id); return; }
    v.innerHTML = skeleton();
    const map = { overview: 'overview', user: 'user', hosting: 'hosting', access: 'access', activity: 'activity', settings: 'settings' };
    if (!map[cur]) { location.hash = '#overview'; return; }
    api(map[cur], cur === 'user' ? { user: id } : {}, sig).then(d => { if (!sig.aborted) V[cur](v, d, id); }).catch(e => { if (e.name !== 'AbortError') v.innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
  }
  const route = () => { $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); load(undefined, false); window.scrollTo(0, 0); };

  $('#nav').innerHTML = SECS.map(s => '<a href="#' + s[0] + '" data-s="' + s[0] + '">' + ic(s[2]) + '<span>' + s[1] + '</span></a>').join('');
  $('#menuBtn').innerHTML = ic('menu'); $('#refreshBtn').innerHTML = ic('refresh'); $('#themeBtn').innerHTML = ic('palette'); $('#popX').innerHTML = ic('x');
  $('#menuBtn').addEventListener('click', () => { $('#side').classList.add('on'); $('#scrim').classList.add('on'); });
  $('#scrim').addEventListener('click', () => { $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); });
  $('#refreshBtn').addEventListener('click', () => { const b = $('#refreshBtn'); b.classList.add('spin'); setTimeout(() => b.classList.remove('spin'), 900); load(undefined, true); });
  const rangeSel = $('#rangeSel'); rangeSel.value = S.w;
  rangeSel.addEventListener('change', () => { S.w = rangeSel.value; try { localStorage.setItem('pzc_adm_w', S.w); } catch (e) { } load(undefined, false); });
  /* person finder: a short list, then straight to the person */
  const gs = $('#gs'); let gt = null;
  gs.addEventListener('keydown', e => { if (e.key === 'Enter') { UQ.q = gs.value.trim(); UQ.page = 1; if (location.hash === '#users') load('users'); else location.hash = '#users'; } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-act="csv"]'); if (!b) return; api('users', { sort: 'used', page: 1 }).then(d => { const rows = [['id', 'username', 'email', 'stored_bytes', 'files', 'uploads', 'downloads', 'deletes', 'class_a', 'class_b', 'up_bytes_per_s', 'down_bytes_per_s', 'est_cost_usd']].concat(d.rows.map(r => [r.id, r.username, r.email, r.bytes, r.files, r.uploads, r.downloads, r.deletes, r.class_a, r.class_b, r.up_speed || '', r.down_speed || '', r.cost.toFixed(4)]));
    const csv = rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'cloud-people.csv'; a.click(); }).catch(er => toast(er.message, true)); });

  /* ---- appearance ---- */
  const pop = $('#pop'), ACC = ['#f6821f', '#3b82f6', '#22c55e', '#a78bfa', '#ec4899', '#14b8a6', '#ef4444'];
  $('#accSw').innerHTML = ACC.map(c => '<button type="button" data-c="' + c + '" style="background:' + c + '" aria-label="Accent ' + c + '"></button>').join('');
  function applyTheme() {
    const t = localStorage.getItem('pzg_an_theme') || 'system', a = localStorage.getItem('pzg_an_accent') || '#f6821f';
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches), r = document.documentElement;
    r.setAttribute('data-theme', dark ? 'dark' : 'light'); r.style.setProperty('--ac', a); r.style.setProperty('--ac-rgb', hexRgb(a));
    const lum = (parseInt(a.substr(1, 2), 16) * 299 + parseInt(a.substr(3, 2), 16) * 587 + parseInt(a.substr(5, 2), 16) * 114) / 1000; r.style.setProperty('--onac', lum > 150 ? '#111' : '#fff');
    $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $$('#accSw button').forEach(b => b.classList.toggle('on', b.dataset.c === a)); $('#accIn').value = a;
  }
  $('#themeBtn').addEventListener('click', () => { pop.hidden = !pop.hidden; }); $('#popX').addEventListener('click', () => { pop.hidden = true; });
  $('#themeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { localStorage.setItem('pzg_an_theme', b.dataset.t); applyTheme(); } });
  $('#accSw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { localStorage.setItem('pzg_an_accent', b.dataset.c); applyTheme(); } });
  $('#accIn').addEventListener('input', e => { localStorage.setItem('pzg_an_accent', e.target.value); applyTheme(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
  applyTheme();
  const view = $('#view'); const tipAt = e => { if (e.target.closest && e.target.closest('.chart')) return; hideTip(); };
  view.addEventListener('mousemove', tipAt); view.addEventListener('mouseleave', hideTip);
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => redraw.forEach(f => f()), 150); });
  window.addEventListener('hashchange', route);
  route();
})();
