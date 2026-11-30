/* img_analytics_admin.js v2 - PhotoZone Graphy image analytics console.
   host on https://cdn.photozonegraphy.com/js/img_analytics_admin.js
   Same look and behaviour as admin_analytics.js. Every section is fetched only when opened. No libraries. */
(function () {
  'use strict';
  const CFG = window.IMGA || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = n => Number(n || 0).toLocaleString('en-US');
  /* public number style: 1259 -> 1.25k, 52823 -> 52.8k (always rounded down, same rule as the site) */
  function F(n) {
    n = Math.max(0, Math.floor(Number(n) || 0));
    if (n < 1000) return String(n);
    for (const [u, s] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']]) {
      if (n < u) continue;
      const whole = Math.floor(n / u), dec = whole < 10 ? 2 : (whole < 100 ? 1 : 0), p = Math.pow(10, dec), sc = Math.floor(n * p / u);
      let r = String(Math.floor(sc / p));
      if (dec) { const f = String(sc % p).padStart(dec, '0').replace(/0+$/, ''); if (f) r += '.' + f; }
      return r + s;
    }
    return String(n);
  }
  const PCT = v => v == null ? '-' : (Math.round(v * 10) / 10) + '%';
  const SEC = v => v == null ? '-' : (v >= 60 ? Math.floor(v / 60) + 'm ' + Math.round(v % 60) + 's' : (Math.round(v * 10) / 10) + 's');
  const AGO = s => { s = Math.max(0, Math.round(s)); return s < 60 ? s + 's ago' : (s < 3600 ? Math.floor(s / 60) + 'm ago' : (s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago')); };
  const FLAG = cc => (cc && cc.length === 2 && /^[A-Za-z]{2}$/.test(cc)) ? String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0))) : '🌐';
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayLbl = s => { const p = String(s).split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1]; };
  const KIND = { 1: 'Impression', 2: 'View', 3: 'Interaction' };
  const KICON = { 1: 'I', 2: 'V', 3: 'A' };

  const IC = {
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    focus: '<circle cx="12" cy="12" r="3"/><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', cursor: '<path d="M5 3l14 7-6 2-2 6z"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1-.8-1.4-.8-2.4 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>';
  const SECS = [['overview', 'Overview', 'chart'], ['live', 'Live feed', 'pulse'], ['images', 'Images', 'image'], ['detail', 'Image detail', 'focus'], ['owners', 'Photographers', 'camera'], ['people', 'People', 'users'],
  ['audience', 'Audience', 'globe'], ['fraud', 'Fraud & quality', 'shield'], ['rules', 'Counting rules', 'sliders'], ['visitor', 'Visitor lookup', 'cursor'], ['settings', 'Health & cron', 'cog']];

  /* ------------------------------------------------------------ state */
  const S = { days: '30', from: '', to: '', ent: 'all' };
  try {
    const sv = JSON.parse(localStorage.getItem('pzg_ia_f') || '{}');
    if (['1', '7', '14', '30', '90', '180', '365', 'custom'].includes(sv.days)) S.days = sv.days;
    if (/^\d{4}-\d{2}-\d{2}$/.test(sv.from || '')) S.from = sv.from;
    if (/^\d{4}-\d{2}-\d{2}$/.test(sv.to || '')) S.to = sv.to;
    if (/^\d$/.test(sv.ent || '')) S.ent = sv.ent;
  } catch (e) { /* ignore */ }
  const saveS = () => { try { localStorage.setItem('pzg_ia_f', JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const IF = { q: '', owner: 0, ownerName: '', cat: '', sort: 'views' };       // Images-tab filters
  const D = { e: 0, id: 0 };                                                    // image on the detail tab
  let cur = 'overview', timers = [], redraw = [], sigCtl = null, toastT = null;

  function qs(x) {
    const p = new URLSearchParams();
    if (S.days === 'custom' && S.from && S.to) { p.set('from', S.from); p.set('to', S.to); } else p.set('days', S.days === 'custom' ? '30' : S.days);
    if (S.ent !== 'all') p.set('ent', S.ent);
    Object.keys(x || {}).forEach(k => { if (x[k] !== '' && x[k] != null) p.set(k, x[k]); });
    return p.toString();
  }
  const api = (a, x, sig) => fetch(location.pathname + '?a=' + a + '&' + qs(x), { credentials: 'same-origin', cache: 'no-store', signal: sig }).then(async r => {
    let j = null; try { j = await r.json(); } catch (e) { /* not json */ }
    if (!r.ok || !j || j.error) throw new Error((j && j.error) || 'Request failed (' + r.status + ')');
    if (j._r) RULES = j._r;
    return j;
  });
  const post = o => fetch(location.pathname, { method: 'POST', credentials: 'same-origin', body: new URLSearchParams(Object.assign({ csrf: CFG.csrf }, o)) }).then(r => r.json()).then(j => { if (j.error) throw new Error(j.error); return j; });
  const csvUrl = (type, x) => location.pathname + '?a=csv&type=' + type + '&' + qs(x);

  /* ------------------------------------------------------------ building blocks */
  const empty = m => '<div class="empty">' + esc(m || 'Nothing here yet.') + '</div>';
  const head = (t, sub, actions) => '<div class="head"><div><h2>' + t + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="head-a">' + (actions || '') + '</div></div>';
  const card = (t, body, note, cls) => '<div class="card ' + (cls || '') + '"><div class="card-h"><h3>' + t + '</h3>' + (note ? '<span>' + note + '</span>' : '') + '</div>' + body + '</div>';
  const skeleton = () => '<div class="grid g4">' + '<div class="skel" style="height:98px"></div>'.repeat(4) + '</div><div class="skel" style="height:300px;margin-bottom:14px"></div><div class="grid g2"><div class="skel" style="height:220px"></div><div class="skel" style="height:220px"></div></div>';
  function delta(c, p) {
    c = +c || 0; p = +p || 0;
    if (!p && !c) return '<span class="k-d">no change</span>';
    if (!p) return '<span class="k-d up">new activity</span>';
    const d = (c - p) / p * 100;
    return '<span class="k-d ' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '+' : '') + (Math.abs(d) >= 100 ? Math.round(d) : d.toFixed(1)) + '% vs previous period</span>';
  }
  const kpi = (l, v, sub, d, cls) => '<div class="card kpi ' + (cls || '') + '"><div class="k-l">' + l + '</div><div class="k-v">' + v + '</div>' + (sub ? '<div class="k-s">' + sub + '</div>' : '') + (d || '') + '</div>';
  const badge = (t, c) => '<span class="badge ' + (c || '') + '">' + esc(t) + '</span>';
  function table(cols, rows, cls) {
    if (!rows || !rows.length) return empty();
    let h = '<div class="tw"><table class="t ' + (cls || 'stack') + '"><thead><tr>' + cols.map(c => '<th class="' + (c.r ? 'r' : '') + '">' + c.h + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach(r => { h += '<tr>' + cols.map(c => '<td class="' + (c.r ? 'r ' : '') + (c.c || '') + '" data-l="' + esc(c.h) + '">' + c.f(r) + '</td>').join('') + '</tr>'; });
    return h + '</tbody></table></div>';
  }
  function bl(items, o) {
    o = o || {};
    if (!items || !items.length) return empty('No data yet');
    const val = it => +(o.n ? o.n(it) : it.c) || 0, max = Math.max.apply(null, items.map(val).concat([1]));
    return '<div class="bl">' + items.map(it => '<div class="bl-r"><span class="l">' + (o.l ? o.l(it) : esc(it.k)) + '</span><span class="v">' + (o.v ? o.v(it) : N(val(it))) + '</span><span class="bar"><i style="width:' + Math.max(2, val(it) / max * 100).toFixed(1) + '%"></i></span></div>').join('') + '</div>';
  }
  const PAL = ['var(--ac)', '#5aa9ff', '#a78bfa', '#3ecf8e', '#e9b44c', '#f472b6', '#94a3b8', '#fb7185', '#22d3ee'];
  function donut(items, label) {
    const tot = (items || []).reduce((a, b) => a + (+b.c || 0), 0);
    if (!tot) return empty('No data yet');
    let off = 0, segs = '';
    items.forEach((it, i) => { const p = it.c / tot * 100; segs += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:' + PAL[i % PAL.length] + '" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + (25 - off) + '"/>'; off += p; });
    return '<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="' + esc(label || 'Share') + '"><circle cx="21" cy="21" r="15.9155" fill="none" stroke-width="5" style="stroke:var(--card2)"/>' + segs +
      '<text x="21" y="22.6" text-anchor="middle" style="fill:var(--tx);font-size:6px;font-weight:600">' + F(tot) + '</text></svg><div class="dl">' +
      items.map((it, i) => '<div><i style="background:' + PAL[i % PAL.length] + '"></i><span style="margin:0;color:var(--tx)">' + esc(it.k) + '</span><span>' + Math.round(it.c / tot * 100) + '%</span></div>').join('') + '</div></div>';
  }
  /* dim rows from the API -> {k,c} for donut / bars. key = which number to use */
  const dimItems = (rows, key, nameFn) => (rows || []).map(r => ({ k: nameFn ? nameFn(r.val) : (r.val === '' || r.val == null ? 'unknown' : r.val), c: +r[key] || 0 })).filter(x => x.c > 0);
  const dimBoth = rows => (rows || []).map(r => ({ k: r.val === '' || r.val == null ? 'unknown' : r.val, c: (+r.imp || 0) + (+r.view || 0) })).filter(x => x.c > 0);
  const COUNTRY = cc => (cc && cc !== '--' ? FLAG(cc) + ' ' + cc : 'Unknown');
  /* "Dhaka, BD" -> flag + text */
  const CITY = v => { const m = /, ([A-Z]{2})$/.exec(String(v || '')); return v && v !== 'unknown' ? (m ? FLAG(m[1]) + ' ' : '') + esc(v) : 'Unknown'; };
  const place = r => { const c = r.city ? esc(r.city) + (r.country ? ', ' + esc(r.country) : '') : esc(r.country || ''); return (r.country ? FLAG(r.country) + ' ' : '') + (c || 'unknown place'); };
  /* who: the signed-in username when there is one, otherwise a guest with a short id */
  const who = r => r.username ? '<a href="#visitor" data-pid="' + esc(r.username) + '" class="wh"><span class="wn">@' + esc(r.username) + '</span></a>' + (r.uname ? ' <span class="muted">' + esc(r.uname) + '</span>' : '') : '<a href="#visitor" data-pid="' + esc(r.pid) + '" class="muted">Guest ' + esc(r.pid) + '</a>';
  let RULES = { bot_count: 0, valid_min: 40, qual_min: 70 };
  /* page / lane names: surface "about", src "about_mq_pro" -> "About page, marquee (pro and verified)" */
  const SURF = { home: 'Home page', gallery: 'Gallery', curated: 'Curated gallery', about: 'About page', team: 'Team page', contests: 'Contests page', profile: 'Profile page', juror: 'Juror page', search: 'Search', image: 'Image page', lightbox: 'Image viewer' };
  const LANE = { pro: 'pro and verified', gal: 'gallery', cur: 'curated', mix: 'mixed' };
  const surf = v => { v = String(v || ''); if (!v) return 'unknown'; if (SURF[v]) return SURF[v]; let m = /^contests_(.+)$/.exec(v); if (m) return 'Contests page, ' + m[1].replace(/_/g, ' '); return v.replace(/_/g, ' '); };
  const lane = v => { const m = /^(\w+?)_mq_(\w+)$/.exec(String(v || '')); return m ? (SURF[m[1]] || m[1]) + ' marquee (' + (LANE[m[2]] || m[2]) + ')' : null; };
  const NICE = { src: { personalized: 'For you', following: 'Following', popular: 'Popular', recommended: 'Recommended', latest: 'Latest', search: 'Search', direct: 'Direct link', profile: 'Profile' } };
  const nice = (dim, v) => (NICE[dim] && NICE[dim][v]) || (v === '' || v == null ? 'unknown' : v);
  const lowerRound = v => Math.floor(v);

  const ith = i => i && i.thumb ? '<img class="ith" loading="lazy" alt="" src="' + esc(i.thumb) + '">' : '<span class="ith none"></span>';
  const hrefD = (e, id) => '#detail:' + (e || 0) + ':' + id;
  const imgCell = r => {
    const i = r.info || {}, who = i.owner_name || i.username || '';
    return '<div class="il">' + ith(i) + '<div class="tx"><a href="' + hrefD(r.ent, r.id) + '">' + esc(i.title || ('Image #' + r.id)) + '</a><small>' + esc((who ? who + ' · ' : '') + (Number(r.ent) === 2 ? 'Profile #' : (Number(r.ent) === 1 ? 'Juror #' : '#')) + r.id + (i.code ? ' · ' + i.code : '')) + '</small></div></div>';
  };

  /* ------------------------------------------------------------ chrome helpers */
  function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.style.borderColor = bad ? 'var(--bad)' : ''; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200); }
  function modal(html) {
    const el = document.createElement('div'); el.className = 'modal';
    el.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(el);
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
    document.addEventListener('keydown', onKey); el.addEventListener('mousedown', e => { if (e.target === el) close(); });
    return { el, box: $('.modal-box', el), close };
  }
  const tipEl = $('#tip');
  function showTip(html, x, y) {
    tipEl.innerHTML = html; tipEl.classList.add('on');
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight; let l = x + 14, t = y - h - 10;
    if (l + w > innerWidth - 8) l = x - w - 14; if (l < 8) l = 8; if (t < 8) t = y + 16;
    tipEl.style.left = l + 'px'; tipEl.style.top = t + 'px';
  }
  const hideTip = () => tipEl.classList.remove('on');
  document.addEventListener('pointerover', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) { const p = t.dataset.tip.split('|'); showTip('<b>' + esc(p[0]) + '</b>' + esc(p[1] || ''), e.clientX, e.clientY); } });
  document.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });

  /* line chart (same as the page analytics charts) */
  function scale(max) {
    if (max <= 0) return { top: 4, step: 1 };
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p);
    return { top: Math.ceil(max / step) * step, step };
  }
  let gid = 0;
  function lineChart(host, o) {
    const W = Math.max(300, host.clientWidth || 600), H = o.h || 250, pl = 44, pr = 12, pt = 12, pb = 26, n = o.labels.length;
    if (!n) { host.innerHTML = empty(); return; }
    let mx = 0; o.series.forEach(s => s.data.forEach(v => { if (v > mx) mx = v; }));
    const sc = scale(mx), iw = W - pl - pr, ih = H - pt - pb, X = i => pl + (n < 2 ? iw / 2 : i * iw / (n - 1)), Y = v => pt + ih * (1 - v / sc.top), id = 'ia' + (++gid);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.aria || 'Chart') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + o.series[0].color + ';stop-opacity:.28"/><stop offset="1" style="stop-color:' + o.series[0].color + ';stop-opacity:0"/></linearGradient></defs>';
    for (let v = 0; v <= sc.top + 1e-9; v += sc.step) { const y = Y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--grid)"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" style="fill:var(--mu);font-size:11px">' + F(v) + '</text>'; }
    const per = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 72))));
    for (let i = 0; i < n; i += per) s += '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle" style="fill:var(--mu);font-size:11px">' + esc(dayLbl(o.labels[i])) + '</text>';
    const path = data => {
      const pts = data.map((v, i) => [X(i), Y(v)]); let d = 'M' + pts[0][0] + ',' + pts[0][1];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
        const c1y = Math.min(Math.max(p1[1] + (p2[1] - p0[1]) * t, pt), pt + ih), c2y = Math.min(Math.max(p2[1] - (p3[1] - p1[1]) * t, pt), pt + ih);
        d += ' C' + (p1[0] + (p2[0] - p0[0]) * t) + ',' + c1y + ' ' + (p2[0] - (p3[0] - p1[0]) * t) + ',' + c2y + ' ' + p2[0] + ',' + p2[1];
      }
      return d;
    };
    if (n > 1) s += '<path d="' + path(o.series[0].data) + ' L' + X(n - 1) + ',' + (pt + ih) + ' L' + X(0) + ',' + (pt + ih) + ' Z" fill="url(#' + id + ')"/>';
    o.series.forEach(se => { s += n > 1 ? '<path d="' + path(se.data) + '" fill="none" stroke-width="' + (se.dash ? 1.5 : 2) + '" stroke-linejoin="round" stroke-linecap="round"' + (se.dash ? ' stroke-dasharray="5 4" opacity=".75"' : '') + ' style="stroke:' + se.color + '"/>' : '<circle cx="' + X(0) + '" cy="' + Y(se.data[0]) + '" r="4" style="fill:' + se.color + '"/>'; });
    s += '<g class="hv" style="display:none;pointer-events:none"><line class="vl" y1="' + pt + '" y2="' + (pt + ih) + '" style="stroke:var(--bd2)"/>' + o.series.map(se => '<circle r="4" stroke-width="2" style="fill:var(--card);stroke:' + se.color + '"/>').join('') + '</g></svg>';
    host.innerHTML = '<div class="legend">' + o.series.map(se => '<span><i style="background:' + se.color + '"></i>' + esc(se.name) + '</span>').join('') + '</div>' + s;
    const svg = $('svg', host), hv = $('.hv', svg), vl = $('.vl', svg), dots = $$('circle', hv);
    const move = ev => {
      const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * (W / r.width), i = Math.max(0, Math.min(n - 1, n < 2 ? 0 : Math.round((x - pl) / (iw / (n - 1)))));
      hv.style.display = ''; vl.setAttribute('x1', X(i)); vl.setAttribute('x2', X(i));
      o.series.forEach((se, k) => { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(se.data[i])); });
      showTip('<b>' + esc(dayLbl(o.labels[i])) + ' ' + esc(String(o.labels[i]).slice(0, 4)) + '</b>' + o.series.map(se => '<div><i style="background:' + se.color + '"></i>' + esc(se.name) + ': ' + N(se.data[i]) + '</div>').join(''), ev.clientX, ev.clientY);
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', () => { hv.style.display = 'none'; hideTip(); });
  }
  function chart(host, o) { const draw = () => lineChart(host, o); draw(); redraw.push(draw); }
  let rzT = null; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => redraw.forEach(f => f()), 150); });

  /* ============================================================ sections */
  const V = {};
  const trendChart = (t, h) => '<div class="chart" data-trend></div>';
  function mountTrend(host, t) {
    const s = [{ name: 'Impressions (valid)', color: 'var(--mu)', data: t.imp }, { name: 'Views (valid)', color: 'var(--ac)', data: t.view }];
    if (t.rep && t.rep.some(x => x > 0)) s.push({ name: 'Repeat views (included in views)', color: 'var(--info)', data: t.rep });
    if (t.prev) s.push({ name: 'Views, previous period', color: 'var(--ac)', data: t.prev.view, dash: 1 });
    chart($('[data-trend]', host), { labels: t.labels, h: 250, aria: 'Impressions and views per day', series: s });
  }

  function healthBanner(h) {
    const bad = h.checks.filter(c => c.status === 'bad'), warn = h.checks.filter(c => c.status === 'warn');
    const cls = bad.length ? 'bad' : (warn.length ? 'warn' : '');
    const msg = bad.length ? 'Needs attention: ' + bad.map(c => c.label).join(', ') : (warn.length ? 'Working, with a note: ' + warn[0].label + ' - ' + warn[0].detail : 'Everything is working.');
    return '<div class="banner ' + cls + '"><div><b>' + (bad.length ? 'Something is not working' : (warn.length ? 'Mostly working' : 'All systems working')) + '</b><span>' + esc(msg) + '</span></div><div class="btnrow"><span class="badge">' + N(h.rate.m10) + ' events in 10 min</span><a class="btn sm" href="#settings">Health details</a></div></div>';
  }
  function insightsHtml(items) {
    if (!items || !items.length) return '';
    return '<h3 class="ia-h" style="margin:4px 2px 10px">What stands out <small class="muted" style="display:inline;margin-left:8px">compared with the previous period</small></h3><div class="grid g2">' + items.map(it => '<div class="ins ' + esc(it.tone) + '"><div style="min-width:0;flex:1"><h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p>' +
      (it.items && it.items.length ? '<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">' + it.items.map(x => '<div class="il">' + ith(x) + '<div class="tx"><a href="' + hrefD(x.ent, x.id) + '">' + esc(x.title || ('#' + x.id)) + '</a><small>' + esc(x.note) + '</small></div></div>').join('') + '</div>' : '') + '</div></div>').join('') + '</div>';
  }
  V.overview = (v, d) => {
    const t = d.totals, p = d.prev;
    let h = '<div id="hbanner"></div>';
    h += '<div class="grid g3 stack">' +
      kpi('Impressions', F(t.imp_valid), 'total <b>' + N(t.imp_total) + '</b> · qualified <b>' + N(t.imp_qual) + '</b>', delta(t.imp_valid, p.imp_valid)) +
      kpi('Views', F(t.view_valid), 'total <b>' + N(t.view_total) + '</b> · qualified <b>' + N(t.view_qual) + '</b> · repeat <b>' + N(t.view_rep) + '</b>', delta(t.view_valid, p.view_valid)) +
      kpi('View rate', PCT(t.ctr), 'views per 100 impressions', t.ctr != null && p.ctr != null ? '<span class="k-d ' + (t.ctr >= p.ctr ? 'up' : 'down') + '">' + (t.ctr >= p.ctr ? '+' : '') + (t.ctr - p.ctr).toFixed(1) + ' pts vs previous</span>' : '') + '</div>';
    h += '<div class="grid g3 stack">' +
      kpi('Avg view time', SEC(t.avg_s), 'active viewing only', t.avg_s != null && p.avg_s != null ? '<span class="k-d ' + (t.avg_s >= p.avg_s ? 'up' : 'down') + '">' + (t.avg_s >= p.avg_s ? '+' : '') + (t.avg_s - p.avg_s).toFixed(1) + ' s vs previous</span>' : '') +
      kpi('Interactions', N(t.act_n), 'likes, shares and more · ' + PCT(t.eng) + ' of views', delta(t.act_n, p.act_n)) +
      kpi('Flagged', PCT(t.susp_pct), N(t.susp_n) + ' events kept apart, never counted as valid') + '</div>';
    h += '<p class="muted" style="margin:-4px 2px 14px">' + (d.pending ? N(d.pending) + ' recent events are waiting to be counted (they count a few minutes after they happen). ' : '') + N(d.raw_rows) + ' raw events stored. Public pages show the <b>valid</b> numbers, shortened like 1.25k.</p>';
    h += card('Trend', trendChart(), 'valid impressions and views per day, dashed = previous period');
    h += protectCard(d.protect);
    const fun = [['Shown in a list', t.imp_valid, 'valid impressions'], ['Opened', t.view_valid, PCT(t.ctr) + ' of impressions'], ['Qualified views', t.view_qual, t.view_valid ? PCT(t.view_qual / t.view_valid * 100) + ' of views' : '-'], ['Interactions', t.act_n, PCT(t.eng) + ' of views']];
    const mx = d.mix || {}, vt = (mx.v_in || 0) + (mx.v_guest || 0);
    h += '<div class="grid g2">' + card('From impression to action', bl(fun.map(f => ({ k: f[0], c: f[1], s: f[2] })), { l: x => esc(x.k) + ' <small class="muted">' + esc(x.s) + '</small>', v: x => N(x.c) }), 'how far people go') +
      card('Members and guests', vt ? donut([{ k: 'Signed-in members', c: mx.v_in }, { k: 'Guests', c: mx.v_guest }], 'Views by members and guests') + '<p class="muted" style="margin:12px 0 0">Last ' + mx.days + ' days, valid views: ' + N(mx.users) + ' members and ' + N(mx.guests) + ' guests. Members made ' + N(mx.a_in) + ' interactions, guests ' + N(mx.a_guest) + '.</p>' : empty('No views in the last ' + (mx.days || 7) + ' days.'), 'valid views') + '</div>';
    h += '<div id="insights"></div>';
    h += '<div class="grid g2">' +
      card('Top images', table([{ h: 'Image', f: r => imgCell(r) }, { h: 'Impr.', r: 1, f: r => F(r.imp_valid) }, { h: 'Views', r: 1, f: r => F(r.view_valid) }, { h: 'Rate', r: 1, f: r => PCT(r.ctr) }], d.top), '<a href="#images">All images</a>', 'flush') +
      card('Top photographers', table([{ h: 'Photographer', f: r => '<div class="il"><div class="tx"><a href="#images" data-owner="' + r.uid + '" data-oname="' + esc(r.name || r.username) + '">' + esc(r.name || r.username || ('User #' + r.uid)) + '</a><small>@' + esc(r.username) + ' · ' + r.imgs + ' image' + (r.imgs === 1 ? '' : 's') + '</small></div></div>' }, { h: 'Impr.', r: 1, f: r => F(r.imp_valid) }, { h: 'Views', r: 1, f: r => F(r.view_valid) }, { h: 'Rate', r: 1, f: r => PCT(r.ctr) }], d.owners), '<a href="#owners">All photographers</a>', 'flush') + '</div>';
    h += '<div class="grid g2">' +
      card('Where images were shown', table([{ h: 'Page / surface', f: r => esc(surf(r.surface)) }, { h: 'Image', f: r => badge(r.variant) }, { h: 'Impr.', r: 1, f: r => N(r.imp_valid) }, { h: 'Views', r: 1, f: r => N(r.view_valid) }, { h: 'Avg time', r: 1, f: r => r.dur_n > 0 ? SEC(r.dur_ms / r.dur_n / 1000) : '-' }], d.surfaces), 'thumbnail vs main image', 'flush') +
      card('How people found the images', donut(dimItems(d.dims.src, 'imp', v => nice('src', v)), 'Discovery source'), 'by impressions') + '</div>';
    h += '<div class="grid g3 stack">' + card('Devices', donut(dimBoth(d.dims.dev), 'Devices')) + card('Countries', bl(dimBoth(d.dims.country).slice(0, 8), { l: x => esc(COUNTRY(x.k)) })) + card('Cities', bl(dimBoth(d.dims.city).filter(x => x.k !== 'unknown').slice(0, 8), { l: x => CITY(x.k) })) + '</div>';
    v.innerHTML = h; mountTrend(v, d.trend);
    api('insights').then(j => { const b = $('#insights'); if (b) b.innerHTML = insightsHtml(j.items); }).catch(() => { });
    api('health').then(hh => { const b = $('#hbanner'); if (b) b.innerHTML = healthBanner(hh); }).catch(() => { });
  };

  /* ---------- protection (findings, repeat views, block list, layers) ---------- */
  const LAYER = ['', 'Live', 'Scan', 'Hourly', 'Daily'];
  function protectCard(p) {
    if (!p) return '';
    const rp = p.view_total ? PCT(p.rep_total / p.view_total * 100) : '-';
    const dp = p.deep ? AGO(Math.max(0, Date.now() / 1000 - p.deep.t)) : 'not yet';
    return card('Protection', '<div class="grid g4 stack">' + kpi('Waiting for review', N(p.open), N(p.open_hi) + ' high severity', '', 'sm') + kpi('Removed (30 days)', N(p.removed_30d), p.auto ? 'automatic removal is ON' : 'by you or by the rules', '', 'sm') +
      kpi('Blocked', N(p.blocked), 'people, addresses, networks', '', 'sm') + kpi('Repeat views', rp, N(p.rep_total) + ' of ' + N(p.view_total) + ' valid views (all time)', '', 'sm') + '</div><p class="muted" style="margin:10px 0 0">Daily deep scan last ran: ' + esc(dp) + '. ' + (p.open ? (cur === 'fraud' ? 'Findings are listed below.' : '<a href="#fraud">Review findings</a>') : 'Nothing needs review.') + '</p>', cur === 'fraud' ? '' : 'four detection layers, see Fraud &amp; quality');
  }
  function layersCard(ls) {
    return card('Detection layers', table([{ h: 'Layer', f: r => '<b>' + esc(r.label) + '</b><small>' + esc(r.text) + '</small>' }, { h: 'Runs', f: r => r.every ? (r.every >= 86400 ? 'daily' : (r.every >= 3600 ? 'hourly' : 'every ' + Math.round(r.every / 60) + ' min')) : 'always' }, { h: 'Last run', f: r => r.layer === 1 ? '<span class="badge b-good">live</span>' : (r.at ? esc(r.at) + '<small>' + AGO(r.ago) + '</small>' : '<span class="warn">never</span>') }], ls), 'every layer only writes findings or lowers scores; you decide what gets removed unless automatic removal is on', 'flush');
  }
  function blockCard(bl_) {
    const KB = { pid: 'Person (everything)', rep: 'Person (repeat views only)', ip: 'Address', net: 'Network' };
    return card('Block list', '<p class="muted" style="margin:0 0 10px">Blocked people, addresses and networks keep browsing normally; their events are just never counted. IDs are the short hashed codes shown in the lists, never real addresses.</p>' +
      (bl_ && bl_.length ? table([{ h: 'Type', f: r => esc(KB[r.kind] || r.kind) }, { h: 'ID', f: r => '<span class="mono">' + esc(String(r.val).slice(0, 16)) + '</span>' }, { h: 'Reason', f: r => esc(r.reason) }, { h: 'Since', f: r => esc(r.time) + (r.until ? '<small>until ' + esc(r.until) + '</small>' : '') }, { h: '', r: 1, f: r => '<button type="button" class="btn sm" data-bdel="' + esc(r.val) + '" data-bkind="' + esc(r.kind) + '">Unblock</button>' }], bl_) : empty('Nobody is blocked.')) +
      '<div class="fbar" style="margin-top:12px"><select id="bkind"><option value="pid">Person (everything)</option><option value="rep">Person (repeat views only)</option><option value="ip">Address</option><option value="net">Network</option></select><input type="text" id="bval" class="grow" placeholder="Visitor / network id (8-32 letters a-f, digits)" autocomplete="off"><input type="text" id="brsn" placeholder="Reason" maxlength="100"><select id="bdays"><option value="0">Forever</option><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select><button type="button" class="btn pri" id="badd">Block</button></div>', '', '');
  }
  const confirmRemove = (n, what) => confirm('Remove ' + N(n) + ' view(s) ' + what + '?\n\nThey stop counting as valid and qualified everywhere, immediately. This cannot be undone.');

  /* ---------- live feed ---------- */
  function statusBadges(r) {
    const b = [];
    if (+r.is_bot) b.push(RULES.bot_count && +r.score >= RULES.valid_min && !+r.is_dup ? badge('Bot \u00b7 counted', 'b-warn') : badge('Bot', 'b-bad')); else if (+r.is_dup) b.push(badge('Duplicate', 'b-warn')); else if (+r.score < 40) b.push(badge('Low quality ' + r.score, 'b-warn'));
    else if (+r.rolled === 0) b.push(badge('Waiting', 'b-info')); else b.push(badge('Counted', 'b-good'));
    if (+r.is_rep && !+r.is_dup && !+r.is_bot) b.push(badge('Repeat view', 'b-info'));
    if (+r.is_int) b.push(badge('Team')); if (+r.is_owner) b.push(badge('Owner'));
    return b.join('');
  }
  function feedRow(r, isNew) {
    const what = KIND[r.kind] + (r.act ? ': ' + r.act : '') + (+r.kind === 2 && r.dur_ms ? ' \u00b7 ' + SEC(r.dur_ms / 1000) : '');
    const ctx = [r.variant, surf(r.surface), lane(r.src) || r.src, r.nav].filter(Boolean).join(' / ');
    return '<div class="fe ' + (isNew ? 'new' : '') + '"><span class="tm">' + esc(r.time.slice(11, 19)) + '</span><span class="ki" title="' + esc(KIND[r.kind]) + '">' + KICON[r.kind] + '</span><div class="mt"><b>' + who(r) + ' \u00b7 ' + esc(what) + ' \u00b7 <a href="' + hrefD(r.ent, r.image_id) + '">' + esc(r.title || ('#' + r.image_id)) + '</a></b><small>' + place(r) + ' \u00b7 ' + esc([r.dev_type, r.browser, r.os].filter(Boolean).join(' ')) + ' \u00b7 ' + esc(ctx) + '</small></div><div class="st">' + statusBadges(r) + '</div></div>';
  }
  V.live = v => {
    v.innerHTML = head('Live feed', 'Every event the tracker receives, as it arrives. Use it to check that a page is reporting.') +
      '<div class="grid g4" id="liveK"></div>' + card('Latest events', '<div class="feed" id="feed">' + empty('Waiting for events...') + '</div>', '<span class="live"></span>updates every 5 s');
    let since = 0, first = true;
    const tick = () => {
      if (document.hidden) return;
      api('live', { since }).then(d => {
        const c = d.cnt || {};
        $('#liveK').innerHTML = kpi('Active now', N(c.p5), 'people in the last 5 minutes') + kpi('Signed in', N(c.u10), 'members in the last 10 minutes') + kpi('Impressions / views', N(c.i10) + ' / ' + N(c.v10), 'last 10 minutes, ' + N(c.a10) + ' interactions') + kpi('Events', N(c.m1), 'in the last minute');
        if (d.rows.length) {
          const feed = $('#feed'); if (first) feed.innerHTML = '';
          const html = d.rows.map(r => feedRow(r, !first)).join('');
          feed.insertAdjacentHTML('afterbegin', html);
          while (feed.children.length > 120) feed.lastChild.remove();
        } else if (first) $('#feed').innerHTML = empty('No events yet. Open the gallery in another tab and scroll.');
        since = d.max_id || since; first = false;
      }).catch(() => { });
    };
    tick(); timers.push(setInterval(tick, 5000));
  };

  /* ---------- images list ---------- */
  const SORTS = [['views', 'Most views'], ['imps', 'Most impressions'], ['ctr', 'Best view rate'], ['dur', 'Longest view time'], ['acts', 'Most interactions'], ['qual', 'Most qualified views'], ['susp', 'Most flagged']];
  function imgRows(items, start) {
    return items.map((r, i) => '<tr><td class="muted r" data-l="#">' + (start + i + 1) + '</td><td data-l="Image">' + imgCell(r) + '</td><td class="r" data-l="Impressions">' + F(r.imp_valid) + '<small>' + N(r.imp_total) + ' total</small></td><td class="r" data-l="Views">' + F(r.view_valid) + '<small>' + N(r.view_qual) + ' qualified</small></td><td class="r" data-l="View rate">' + PCT(r.ctr) + '</td><td class="r" data-l="Avg time">' + SEC(r.avg_s) + '</td><td class="r" data-l="Interactions">' + N(r.act_n) + '</td><td class="r ' + (r.susp_pct >= 30 ? 'warn' : '') + '" data-l="Flagged">' + PCT(r.susp_pct) + '</td></tr>').join('');
  }
  V.images = v => {
    let off = 0, seq = 0, cats = null;
    const bar = () => '<div class="fbar"><input type="search" id="fq" class="grow" placeholder="Filter by title, photographer, tag, category, AI description..." value="' + esc(IF.q) + '"><select id="fcat" aria-label="Category"><option value="">All categories</option>' + (cats || []).map(c => '<option' + (c === IF.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' +
      '<select id="fsort" aria-label="Sort">' + SORTS.map(s => '<option value="' + s[0] + '"' + (s[0] === IF.sort ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select>' +
      (IF.owner ? '<button type="button" class="btn sm" id="fown">Photographer: ' + esc(IF.ownerName || IF.owner) + ' ×</button>' : '') + '<a class="btn sm" href="' + csvUrl('top', { q: IF.q, owner: IF.owner || '', cat: IF.cat }) + '">Export CSV</a></div>';
    v.innerHTML = head('Images', 'Every image with tracked activity in this period. Search works on title, photographer name, tags, categories and the AI description. Use @name for a photographer or #tag for a tag.') + '<div id="fbarBox">' + bar() + '</div><div class="card flush"><div id="tbl">' + skeleton() + '</div></div><div class="pager" id="pg"></div>';
    const draw = more => {
      const my = ++seq; if (!more) { off = 0; $('#tbl').innerHTML = '<div class="skel" style="height:240px;margin:12px"></div>'; }
      api('top', { sort: IF.sort, off, q: IF.q, owner: IF.owner || '', cat: IF.cat }).then(d => {
        if (my !== seq) return;
        const head = '<div class="tw"><table class="t stack"><thead><tr><th class="r">#</th><th>Image</th><th class="r">Impressions</th><th class="r">Views</th><th class="r">View rate</th><th class="r">Avg time</th><th class="r">Interactions</th><th class="r">Flagged</th></tr></thead><tbody id="tb"></tbody></table></div>';
        if (!more) $('#tbl').innerHTML = d.items.length ? head : empty(d.filtered ? 'No image matches this filter, or none of them has activity in this period.' : 'No tracked activity in this period yet.');
        if (d.items.length) $('#tb').insertAdjacentHTML('beforeend', imgRows(d.items, off));
        off += d.items.length; $('#pg').innerHTML = d.more ? '<button type="button" class="btn" id="more">Load more</button>' : (d.filtered && d.matched != null ? '<span class="muted">' + N(d.matched) + ' image(s) match the filter</span>' : '');
        const mb = $('#more'); if (mb) mb.onclick = () => draw(true);
      }).catch(e => { if (my === seq) $('#tbl').innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
    };
    let ft = null;
    v.addEventListener('input', e => { if (e.target.id === 'fq') { clearTimeout(ft); ft = setTimeout(() => { IF.q = e.target.value.trim(); draw(false); }, 350); } });
    v.addEventListener('change', e => { if (e.target.id === 'fsort') { IF.sort = e.target.value; draw(false); } if (e.target.id === 'fcat') { IF.cat = e.target.value; draw(false); } });
    v.addEventListener('click', e => { if (e.target.id === 'fown') { IF.owner = 0; IF.ownerName = ''; $('#fbarBox').innerHTML = bar(); draw(false); } });
    draw(false);
    api('cats').then(d => { cats = d.cats; const s = $('#fcat'); if (s) s.innerHTML = '<option value="">All categories</option>' + cats.map(c => '<option' + (c === IF.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join(''); }).catch(() => { });
  };

  /* ---------- image detail ---------- */
  const FLAGWHY = {
    bot: 'Looks automated (browser signals, user agent, data-center network). Counted as valid only while "count bots" is on, never as qualified', likes_over_views: 'More likes than counted views', bot_heavy: 'Most of this image\'s traffic comes from bots', susp_ua: 'Suspicious browser signals (not clearly a bot)', burst: 'Far too many events per minute from one visitor',
    no_input: 'Image opened with no real mouse, touch or keyboard activity', dup: 'Same person, same image, too soon after the last view (counted in total, not in valid)', repeat: 'A returning person: counted as a repeat view', rep_gap: 'Came back before the repeat gap was over', rep_cap: 'Too many repeat views of one image from one person', rep_block: 'Repeat views blocked for this person', repeat_off: 'Repeat views are switched off', blocked: 'On the block list', admin: 'Removed by an admin',
    rep_flood: 'One person made far too many repeat views in a day', quick_exit: 'Most people leave this image almost at once', one_network: 'Most of this image\'s views come from one network', spike: 'Far more views than this image normally gets', rep_heavy: 'A large share of this image\'s views are repeats', metronome: 'One visitor returned at clock-like intervals', heavy_user: 'One visitor opened an unusual number of images', owner: 'The photographer looking at their own image',
    team: 'Admin or team traffic', ip_cluster: 'Many different visitors viewing one image from one network address', view_burst: 'One visitor opened dozens of images within 10 minutes', same_dur: 'Many visitors with an identical viewing time (scripted)'
  };
  function cmp(a, b, unit) {
    if (a == null || b == null) return '';
    const d = a - b; if (Math.abs(d) < 0.05) return '<small>about the same as the site average (' + b + unit + ')</small>';
    return '<small class="' + (d > 0 ? 'vs-up' : 'vs-down') + '">' + (d > 0 ? 'above' : 'below') + ' the site average (' + b + unit + ')</small>';
  }
  const kpiRow = (t, site) => '<div class="grid g3 stack">' +
    kpi('Impressions', F(t.imp_valid), 'total ' + N(t.imp_total) + ' · qualified ' + N(t.imp_qual), '', 'sm') + kpi('Views', F(t.view_valid), 'total ' + N(t.view_total) + ' · qualified ' + N(t.view_qual) + ' · repeat ' + N(t.view_rep), '', 'sm') +
    kpi('View rate', PCT(t.ctr), 'views per 100 impressions', site ? cmp(t.ctr, site.ctr, '%') : '', 'sm') + kpi('Avg view time', SEC(t.avg_s), 'active viewing only', site ? cmp(t.avg_s, site.avg_s, 's') : '', 'sm') +
    kpi('Interactions', N(t.act_n), PCT(t.eng) + ' of views', '', 'sm') + kpi('Flagged', PCT(t.susp_pct), N(t.susp_n) + ' kept apart', '', 'sm') + '</div>';
  V.detail = v => {
    const my = D.id;
    if (!my) {
      v.innerHTML = head('Image detail', 'Pick an image from the list below, or use the search box at the top (id, short code, link, title, photographer, tag, category).') + '<div class="card flush"><div id="pick">' + skeleton() + '</div></div>';
      api('top', { sort: 'views' }).then(d => { $('#pick').innerHTML = table([{ h: 'Image', f: r => imgCell(r) }, { h: 'Impressions', r: 1, f: r => F(r.imp_valid) }, { h: 'Views', r: 1, f: r => F(r.view_valid) }], d.items.slice(0, 10)); }).catch(e => { $('#pick').innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
      return;
    }
    v.innerHTML = skeleton();
    api('image', { id: D.id, e: D.e }).then(d => {
      const i = d.info || {}, pub = i.code ? (i.curated ? '/curated/' : '/gallery/') + i.code : '';
      let h = '<div class="card"><div class="dh">' + (i.thumb ? '<img class="ith lg" alt="" src="' + esc(i.thumb) + '">' : '<span class="ith lg none"></span>') +
        '<div class="meta"><h2>' + esc(i.title || ('Image #' + d.id)) + '</h2><div class="muted">' + (Number(d.ent) === 2 ? 'Member profile' : (Number(d.ent) === 1 ? 'Juror image' : 'Gallery image')) + ' #' + d.id + (i.code ? ' · ' + esc(i.code) : '') + (i.status ? ' · ' + esc(i.status) : '') + (i.created ? ' · uploaded ' + esc(String(i.created).slice(0, 10)) : '') + '</div>' +
        (i.owner ? '<div style="margin-top:4px">By <a href="#images" data-owner="' + i.owner + '" data-oname="' + esc(i.owner_name || i.username) + '">' + esc(i.owner_name || i.username || ('user #' + i.owner)) + '</a>' + (i.username ? ' <span class="muted">@' + esc(i.username) + '</span>' : '') + '</div>' : '') +
        '<div class="chips tags">' + (i.cats ? i.cats.split(',').map(x => x.trim()).filter(Boolean).slice(0, 6).map(x => '<span class="chip ac">' + esc(x) + '</span>').join('') : '') + (i.tags ? i.tags.split(',').map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => '<span class="chip">#' + esc(x) + '</span>').join('') : '') + '</div>' +
        (i.ai ? '<p class="muted" style="margin:8px 0 0;font-size:13px">' + esc(i.ai) + '</p>' : '') + '</div>' +
        '<div class="btnrow">' + (pub ? '<a class="btn sm" href="' + esc(pub) + '" target="_blank" rel="noopener">Open page</a><button type="button" class="btn sm" data-copy="' + esc(location.origin + pub) + '">Copy link</button>' : '') + '<a class="btn sm" href="' + csvUrl('image', { q: d.id }) + '">Export CSV</a></div></div></div>';
      h += '<h3 class="ia-h" style="margin:18px 2px 10px">Selected period <small class="muted" style="display:inline;margin-left:8px">' + esc(d.win.from) + ' to ' + esc(d.win.to) + '</small></h3>' + kpiRow(d.sums, d.site);
      h += '<h3 class="ia-h" style="margin:18px 2px 10px">Lifetime <small class="muted" style="display:inline;margin-left:8px">since tracking started</small></h3>' + kpiRow(d.life, null);
      h += '<p class="muted" style="margin:0 2px 14px">Unique visitors in the last ' + d.uniq.days + ' days: <b>' + N(d.uniq.imp) + '</b> saw it in a list, <b>' + N(d.uniq.view) + '</b> opened it (valid events only).</p>';
      h += card('Trend', trendChart(), 'valid impressions and views per day');
      h += repeatCard(d);
      h += '<div class="grid g2">' + card('Where it was shown', table([{ h: 'Surface', f: r => esc(surf(r.surface)) }, { h: 'Image', f: r => badge(r.variant) }, { h: 'Impr.', r: 1, f: r => N(r.imp_valid) }, { h: 'Views', r: 1, f: r => N(r.view_valid) }, { h: 'Avg time', r: 1, f: r => r.dur_n > 0 ? SEC(r.dur_ms / r.dur_n / 1000) : '-' }], d.surfaces), '', 'flush') +
        card('How people found it', donut(dimItems(d.dims.src, 'imp', x => nice('src', x)), 'Discovery source'), 'by impressions') + '</div>';
      h += '<div class="grid g3 stack">' + card('What people did', bl(dimItems(d.dims.act, 'act'), { l: x => esc(x.k) })) + card('How they opened it', bl(dimItems(d.dims.nav, 'view'), { l: x => esc(nice('nav', x.k)) })) + card('Devices', donut(dimBoth(d.dims.dev), 'Devices')) + '</div>';
      h += '<div class="grid g3 stack">' + card('Countries', bl(dimBoth(d.dims.country).slice(0, 8), { l: x => esc(COUNTRY(x.k)) })) + card('Cities', bl(dimBoth(d.dims.city).filter(x => x.k !== 'unknown').slice(0, 8), { l: x => CITY(x.k) })) + card('Browsers', bl(dimBoth(d.dims.browser).slice(0, 8))) + '</div>';
      const mx = d.mix || {};
      h += '<div class="grid g2">' + card('Referral / channel', bl(dimBoth(d.dims.channel).slice(0, 8))) + card('Members and guests', (mx.v_in || 0) + (mx.v_guest || 0) + (mx.i_in || 0) + (mx.i_guest || 0) ? donut([{ k: 'Members', c: (mx.v_in || 0) + (mx.i_in || 0) }, { k: 'Guests', c: (mx.v_guest || 0) + (mx.i_guest || 0) }], 'Members and guests') + '<p class="muted" style="margin:12px 0 0">Last ' + mx.days + ' days: ' + N(mx.users) + ' signed-in members and ' + N(mx.guests) + ' guests looked at this image.</p>' : empty('No activity in the last ' + (mx.days || 7) + ' days.')) + '</div>';
      if (d.viewers && d.viewers.length) h += card('Members who looked at it', table([{ h: 'Member', f: r => '<a href="#visitor" data-pid="' + esc(r.username) + '"><b>@' + esc(r.username || ('user ' + r.user_id)) + '</b></a> <span class="muted">' + esc(r.name) + '</span>' }, { h: 'Seen in lists', r: 1, f: r => N(r.imps) }, { h: 'Opened', r: 1, f: r => N(r.views) }, { h: 'Interactions', r: 1, f: r => N(r.acts) }, { h: 'Last', r: 1, f: r => AGO(r.ago) }], d.viewers), 'last ' + (d.mix ? d.mix.days : 7) + ' days, most recent first', 'flush');
      const near = (l, t) => l.length ? bl(l.map(x => ({ k: x.title || ('#' + x.id), c: x.n, id: x.id })), { l: x => '<a href="' + hrefD(d.ent, x.id) + '">' + esc(x.k) + '</a>' }) : empty('No data yet');
      h += '<div class="grid g2">' + card('Came from (previous image)', near(d.came_from)) + card('Went on to (next image)', near(d.went_to)) + '</div>';
      if (d.flags && d.flags.length) h += card('Fraud findings for this image', flagTable(d.flags, false), '', 'flush');
      h += card('Latest events', table([{ h: 'When', f: r => esc(r.time) }, { h: 'What', f: r => esc(KIND[r.kind] + (r.act ? ' (' + r.act + ')' : '')) }, { h: 'Image', f: r => esc(r.variant) }, { h: 'Where', f: r => esc([surf(r.surface), lane(r.src) || r.src, r.nav].filter(Boolean).join(' / ')) }, { h: 'Time', r: 1, f: r => +r.kind === 2 ? SEC(r.dur_ms / 1000) : '-' }, { h: 'Score', r: 1, f: r => r.score }, { h: 'Who', f: r => who(r) + '<small>' + place(r) + '</small>' }, { h: 'Status', f: r => statusBadges({ is_bot: r.is_bot, is_dup: r.is_dup, score: r.score, rolled: 1, is_int: r.is_int, is_owner: r.is_owner }) }], d.events), 'last 40, flagged ones stay visible here for review', 'flush');
      v.innerHTML = h; mountTrend(v, d.trend);
    }).catch(e => { v.innerHTML = head('Image detail') + '<div class="card err">' + esc(e.message) + '</div>'; });
  };

  /* ---------- photographers ---------- */
  V.owners = (v, d) => {
    v.innerHTML = head('Photographers', 'Who earns the impressions and views in this period. Click a name to see their images.') +
      '<div class="card flush">' + table([{ h: '#', r: 1, f: (r) => '' }, { h: 'Photographer', f: r => '<div class="il"><div class="tx"><a href="#images" data-owner="' + r.uid + '" data-oname="' + esc(r.name || r.username) + '">' + esc(r.name || r.username || ('User #' + r.uid)) + '</a><small>@' + esc(r.username) + (r.country ? ' · ' + esc(r.country) : '') + '</small></div></div>' }, { h: 'Images', r: 1, f: r => N(r.imgs) },
      { h: 'Impressions', r: 1, f: r => F(r.imp_valid) }, { h: 'Views', r: 1, f: r => F(r.view_valid) + '<small>' + N(r.view_qual) + ' qualified</small>' }, { h: 'View rate', r: 1, f: r => PCT(r.ctr) }, { h: 'Avg time', r: 1, f: r => SEC(r.avg_s) }, { h: 'Interactions', r: 1, f: r => N(r.act_n) }, { h: 'Flagged', r: 1, c: '', f: r => PCT(r.susp_pct) }].map((c, k) => k === 0 ? { h: '#', r: 1, c: 'muted', f: r => d.rows.indexOf(r) + 1 } : c), d.rows) + '</div>';
  };

  /* ---------- audience ---------- */
  V.audience = (v, d) => {
    const D7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    let max = 1; d.heat.forEach(r => r.forEach(x => { if (x > max) max = x; }));
    let hm = '<div class="hm-wrap"><div class="heat-s"><span></span>'; for (let i = 0; i < 24; i++) hm += '<span class="h">' + (i % 3 === 0 ? i : '') + '</span>';
    d.heat.forEach((r, k) => { hm += '<span>' + D7[k] + '</span>'; r.forEach((x, i) => { hm += '<span class="c" data-tip="' + D7[k] + ' ' + ('0' + i).slice(-2) + ':00|' + N(x) + ' impressions and views" style="background:rgba(var(--ac-rgb),' + (x ? (0.14 + 0.86 * x / max).toFixed(2) : 0.06) + ')"></span>'; }); });
    hm += '</div></div>';
    const pe = d.people || {}, tot = +pe.people || 0, nw = +pe.new_people || 0;
    v.innerHTML = head('Audience', 'Who is looking at the images: places, devices, browsers, where they came from.') +
      '<div class="grid g2">' + card('When people look', hm, 'last ' + d.days + ' days, Bangladesh time') + card('New and returning visitors', tot ? donut([{ k: 'New (first 30 min)', c: nw }, { k: 'Returning', c: Math.max(0, tot - nw) }], 'New vs returning') + '<p class="muted" style="margin:12px 0 0">' + N(tot) + ' distinct visitors in the last ' + d.days + ' days.</p>' : empty('No data yet')) + '</div>' +
      '<div class="grid g3 stack">' + card('Countries', bl(dimBoth(d.dims.country).slice(0, 10), { l: x => esc(COUNTRY(x.k)) })) + card('Cities', bl(dimBoth(d.dims.city).filter(x => x.k !== 'unknown').slice(0, 12), { l: x => CITY(x.k) })) + card('Devices', donut(dimBoth(d.dims.dev), 'Devices')) + '</div><div class="grid g3 stack">' + card('Browsers', bl(dimBoth(d.dims.browser).slice(0, 10))) + card('Visitor type', bl(dimItems(d.dims.vis, 'imp'), { l: x => esc(x.k) })) + card('Referrers', bl(dimBoth(d.dims.ref).slice(0, 10))) + '</div>' +
      '<div class="grid g2">' + card('Operating systems', bl(dimBoth(d.dims.os).slice(0, 10))) + card('Referral / channel', bl(dimBoth(d.dims.channel).slice(0, 10))) + '</div>' +
      '<div class="grid g3 stack">' + card('Discovery source', donut(dimItems(d.dims.src, 'imp', x => nice('src', x)), 'Discovery')) + card('How views were opened', bl(dimItems(d.dims.nav, 'view'), { l: x => esc(x.k) })) + card('What people did', bl(dimItems(d.dims.act, 'act'), { l: x => esc(x.k) })) + '</div>';
  };

  /* ---------- fraud ---------- */
  function repeatCard(d) {
    const r = d.repeat || {}, t = d.sums;
    const top = r.top && r.top.length ? table([{ h: 'Visitor', f: x => '<a href="#visitor" data-pid="' + esc(String(x.pid)) + '"><span class="mono">' + esc(String(x.pid).slice(0, 8)) + '</span></a>' }, { h: 'Views', r: 1, f: x => N(x.n) }, { h: 'Repeats', r: 1, f: x => N(x.rep_n) }, { h: 'Last 7 days', r: 1, f: x => N(x.win_n) }, { h: 'First / last', f: x => esc(x.first.slice(0, 10)) + ' / ' + esc(x.last.slice(0, 10)) },
    { h: '', r: 1, f: x => '<button type="button" class="btn sm" data-rmv-pid="' + esc(String(x.pid)) + '" data-rmv-e="' + d.ent + '" data-rmv-id="' + d.id + '">Remove their views</button>' }], r.top) : empty('Nobody has come back to this image yet.');
    return card('Repeat views', '<div class="grid g3 stack">' + kpi('Repeat views in period', N(t.view_rep), t.view_valid ? PCT(t.rep_pct) + ' of valid views' : '', '', 'sm') + kpi('People who came back', N(r.back), 'of ' + N(r.people) + ' who opened it (remembered)', '', 'sm') + kpi('Most by one person', N(r.max), 'repeat views', '', 'sm') + '</div>' + top +
      '<div class="btnrow" style="margin-top:12px"><button type="button" class="btn" data-rmv-all="1" data-rmv-e="' + d.ent + '" data-rmv-id="' + d.id + '">Remove all repeat views of this image</button></div>', 'a repeat view is a returning person after the repeat gap; it counts, but is labelled');
  }
  function flagTable(fl, withImg) {
    return table([{ h: 'When', f: r => esc(r.time) }, { h: 'What', f: r => '<b>' + esc(r.kind) + '</b> <span class="badge">' + esc(LAYER[r.layer] || '') + '</span>' + (withImg && r.image_id > 0 ? '<small><a href="' + hrefD(r.ent, r.image_id) + '">' + esc(r.title || '#' + r.image_id) + '</a></small>' : '') }, { h: 'Severity', r: 1, f: r => ['', 'low', 'medium', 'high'][r.severity] || '' }, { h: 'Events', r: 1, f: r => N(r.ev_count) },
    { h: 'Detail', f: r => esc(r.detail) + (r.ip ? ' <small>network ' + esc(String(r.ip).slice(0, 10)) + '</small>' : '') },
    {
      h: 'Action', f: r => {
        if (r.status !== 'open') return badge(r.status) + (r.removed ? '<small>' + N(r.removed) + ' views removed</small>' : '');
        let a = '';
        if (r.can && r.views > 0) a += '<button type="button" class="btn sm pri" data-frm="' + r.id + '" data-n="' + r.views + '">Remove ' + N(r.views) + ' views</button> ';
        else if (r.can) a += '<small>nothing left to remove</small> ';
        if (r.pid) a += '<button type="button" class="btn sm" data-blk="pid" data-val="' + esc(r.pid) + '">Block person</button> ';
        else if (r.ip) a += '<button type="button" class="btn sm" data-blk="ip" data-val="' + esc(r.ip) + '">Block address</button> ';
        return a + '<button type="button" class="btn sm" data-flag="' + r.id + '" data-st="reviewed">Reviewed</button> <button type="button" class="btn sm" data-flag="' + r.id + '" data-st="dismissed">Dismiss</button>';
      }
    }], fl);
  }
  V.fraud = (v, d) => {
    const s = d.sum || {}, tot = +s.total || 0, bm = {}, bn = ['0-19', '20-39', '40-59', '60-79', '80-100']; let bmax = 1;
    (d.bands || []).forEach(b => { bm[b.b] = +b.n; bmax = Math.max(bmax, +b.n); });
    const codes = Object.keys(d.codes || {}), pc = x => tot ? PCT(x / tot * 100) : '0%';
    v.innerHTML = head('Fraud & quality', 'Suspicious events are kept apart, marked, and not counted as valid. Findings from the four layers wait here: you can remove their views, block the source, or dismiss them. Flagged raw events are deleted after ' + d.flagged_hours + ' hours.') +
      protectCard(d.protect) + layersCard(d.layers) + '<div class="grid g3 stack">' + kpi('Events received', N(tot), 'last 7 days, all kinds', '', 'sm') + kpi('Bots', N(s.bots), pc(+s.bots), '', 'sm') + kpi('Duplicates', N(s.dups), 'too soon after the last view, not counted', '', 'sm') + kpi('Repeat views', N(s.reps), 'returning people, counted and labelled', '', 'sm') + kpi('Low quality', N(s.low), 'score under the valid minimum', '', 'sm') + kpi('Owner views', N(s.owner), 'excluded from qualified', '', 'sm') + kpi('Team traffic', N(s.team), 'excluded from qualified', '', 'sm') + '</div>' +
      '<div class="grid g2">' + card('Quality score (people only)', '<div class="bands">' + bn.map((l, k) => '<div class="b"><span>' + l + '</span><div><i style="width:' + ((bm[k] || 0) / bmax * 100) + '%"></i></div><b>' + N(bm[k] || 0) + '</b></div>').join('') + '</div><p class="muted" style="margin:10px 0 0">Valid and qualified score limits are set on the Counting rules tab.</p>') +
      card('Why events lost points', codes.length ? table([{ h: 'Reason', f: c => '<b>' + esc(c) + '</b><small>' + esc(FLAGWHY[c] || '') + '</small>' }, { h: 'Events', r: 1, f: c => N(d.codes[c]) }], codes, 'stack') : empty('Nothing flagged in the last 7 days.')) + '</div>' +
      card('Findings to review', d.flags && d.flags.length ? flagTable(d.flags, true) : empty('No findings. The detection layers run with the cron job.'), 'Remove takes the views out of every count at once; the findings keep the record', 'flush') + blockCard(d.block) +
      card('Busiest networks, last 24 hours', table([{ h: 'Network (hashed)', f: r => '<span class="mono">' + esc(String(r.ip_h).slice(0, 10)) + '</span>' }, { h: 'People', r: 1, f: r => N(r.people) }, { h: 'Events', r: 1, f: r => N(r.events) }, { h: 'Views', r: 1, f: r => N(r.views) }, { h: 'Lowest score', r: 1, f: r => r.min_score }], d.ips), 'many people on one address is normal for schools, offices and mobile carriers; VPNs are not penalised', 'flush') +
      card('Flagged events kept apart', '<p class="muted" style="margin:0 0 10px">' + N(d.isolated_n) + ' stored right now. They are never added to views or impressions and are deleted ' + d.flagged_hours + ' hours after they happen.</p>' +
        table([{ h: 'When', f: r => esc(r.time) }, { h: 'What', f: r => esc(KIND[r.kind]) }, { h: 'Image', f: r => '<a href="' + hrefD(r.ent, r.image_id) + '">' + esc(r.title || '#' + r.image_id) + '</a>' }, { h: 'Why', f: r => esc(r.flags || (+r.is_dup ? 'dup' : (+r.is_bot ? 'bot' : 'low score'))) }, { h: 'Score', r: 1, f: r => r.score }, { h: 'Who', f: r => who(r) + '<small>' + place(r) + '</small>' }], d.isolated), '', 'flush');
  };

  /* ---------- people (signed-in members) ---------- */
  V.people = (v, d) => {
    const mx = d.mix || {};
    v.innerHTML = head('People', 'Signed-in members who looked at images in the last ' + d.days + ' days, from the raw events still stored. Click a name for their full activity.') +
      '<div class="grid g4">' + kpi('Members', N(mx.users), 'distinct signed-in people') + kpi('Guests', N(mx.guests), 'not signed in') + kpi('Views by members', N(mx.v_in), mx.v_in + mx.v_guest ? PCT(mx.v_in / (mx.v_in + mx.v_guest) * 100) + ' of all views' : '') + kpi('Interactions by members', N(mx.a_in), 'likes, shares and more') + '</div>' +
      '<div class="fbar"><select id="psort" aria-label="Sort"><option value="views">Most views</option><option value="imps">Most impressions</option><option value="acts">Most interactions</option><option value="recent">Most recent</option></select></div>' +
      '<div class="card flush">' + table([{ h: 'Member', f: r => who(r) + '<small>' + (r.joined ? 'joined ' + esc(r.joined) : '') + '</small>' }, { h: 'Where', f: r => place(r) }, { h: 'Images', r: 1, f: r => N(r.imgs) }, { h: 'Impressions', r: 1, f: r => N(r.imps) }, { h: 'Views', r: 1, f: r => N(r.views) }, { h: 'Interactions', r: 1, f: r => N(r.acts) }, { h: 'Avg time', r: 1, f: r => SEC(r.avg_s) }, { h: 'Flagged', r: 1, f: r => r.flagged ? '<span class="warn">' + N(r.flagged) + '</span>' : '0' }, { h: 'Last seen', r: 1, f: r => AGO(r.ago) }], d.rows) + '</div>';
    const s = $('#psort'); s.value = V._psort || 'views';
    s.onchange = () => { V._psort = s.value; api('people', { sort: s.value }).then(j => V.people(v, j)); };
  };

  /* ---------- visitor lookup ---------- */
  function visitorCtl(d) {
    if (!d.people || !d.people.length) return '';
    return card('Controls', d.people.map(p => '<div class="ks"><h4>Visitor <span class="mono">' + esc(String(p.pid).slice(0, 12)) + '</span></h4><p class="muted" style="margin:0 0 8px">' + N(p.valid_views) + ' valid views kept · ' + N(p.repeats) + ' repeat views over ' + N(p.images) + ' images' + (p.blocked.length ? ' · <span class="badge b-bad">blocked: ' + esc(p.blocked.join(', ')) + '</span>' : '') + '</p><div class="btnrow">' +
      '<button type="button" class="btn sm" data-rmv-pid="' + esc(p.pid) + '" data-rmv-e="0" data-rmv-id="0">Remove all their views</button><button type="button" class="btn sm" data-rmv-pid="' + esc(p.pid) + '" data-rmv-e="0" data-rmv-id="0" data-rmv-rep="1">Remove their repeat views</button>' +
      (p.blocked.length ? p.blocked.map(k => '<button type="button" class="btn sm" data-bdel="' + esc(p.pid) + '" data-bkind="' + esc(k) + '">Unblock (' + esc(k) + ')</button>').join('') : '<button type="button" class="btn sm" data-blk="pid" data-val="' + esc(p.pid) + '">Block person</button><button type="button" class="btn sm" data-blk="rep" data-val="' + esc(p.pid) + '">Block repeat views only</button>') + '</div></div>').join(''), 'views removed here leave all counts at once');
  }
  V.visitor = v => {
    v.innerHTML = head('Visitor lookup', 'Look up a member by username (or user id), or a guest by the visitor id shown in the lists.') + '<div class="fbar"><input type="search" id="vq" class="grow" placeholder="Username, user id or visitor id" value="' + esc(V._pid || '') + '"><button type="button" class="btn pri" id="vgo">Look up</button></div><div id="vout"></div>';
    const go = () => {
      const q = $('#vq').value.trim(); if (!q) return; V._pid = q; $('#vout').innerHTML = skeleton();
      api('visitor', { pid: q }).then(d => {
        const keys = [['first', 'First seen'], ['last', 'Last seen'], ['city', 'City'], ['country', 'Country'], ['dev_type', 'Device'], ['browser', 'Browser'], ['os', 'OS'], ['events', 'Events'], ['views', 'Views'], ['imps', 'Impressions'], ['susp', 'Flagged'], ['score', 'Quality score'], ['is_bot', 'Bot'], ['conf', 'Identity match %']];
        const u = d.user;
        const head1 = u ? '<div class="card"><div class="dh"><div class="meta"><h2>@' + esc(u.username) + '</h2><div class="muted">' + esc(u.name || '') + (u.country ? ' \u00b7 ' + FLAG(u.country) + ' ' + esc(u.country) : '') + ' \u00b7 member since ' + esc(u.joined) + ' \u00b7 user #' + u.id + '</div></div></div></div>' : '';
        const devs = (d.devices || []).map(r => '<div class="ks"><h4>' + (r.user_id ? 'Device' : 'Guest ' + esc(String(r.pid).slice(0, 8))) + ' ' + FLAG(r.country) + '</h4><dl class="kv">' + keys.filter(k => r[k[0]] != null && r[k[0]] !== '').map(k => '<dt>' + k[1] + '</dt><dd>' + esc(r[k[0]]) + '</dd>').join('') + '</dl></div>').join('');
        const top = d.top && d.top.length ? card('Images they looked at most', table([{ h: 'Image', f: r => '<div class="il">' + ith(r) + '<div class="tx"><a href="' + hrefD(r.ent, r.image_id) + '">' + esc(r.title || ('#' + r.image_id)) + '</a></div></div>' }, { h: 'Opened', r: 1, f: r => N(r.views) }, { h: 'Seen in lists', r: 1, f: r => N(r.imps) }, { h: 'Interactions', r: 1, f: r => N(r.acts) }], d.top), 'stored events only', 'flush') : '';
        $('#vout').innerHTML = head1 + visitorCtl(d) + (devs ? '<div class="kvs">' + devs + '</div>' : (u ? empty('No tracked devices for this member yet.') : empty('No visitor found.'))) + top +
          (d.events && d.events.length ? card('Recent activity', table([{ h: 'When', f: r => esc(r.time) }, { h: 'What', f: r => esc(KIND[r.kind] + (r.act ? ' (' + r.act + ')' : '')) }, { h: 'Image', f: r => '<a href="' + hrefD(r.ent, r.image_id) + '">' + esc(r.title || ('#' + r.image_id)) + '</a>' }, { h: 'Where', f: r => place(r) + '<small>' + esc([surf(r.surface), r.nav].filter(Boolean).join(' / ')) + '</small>' }, { h: 'Time', r: 1, f: r => +r.kind === 2 ? SEC(r.dur_ms / 1000) : '-' }, { h: 'Score', r: 1, f: r => r.score }, { h: 'Flags', f: r => esc(r.flags) }], d.events), '', 'flush') : '');
      }).catch(e => { $('#vout').innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
    };
    $('#vgo').onclick = go; $('#vq').onkeydown = e => { if (e.key === 'Enter') go(); };
    if (V._pid) go();
  };

  /* ---------- counting rules (settings form) ---------- */
  V.rules = (v, d) => {
    const G = [['count', 'What counts', 'These decide which events become valid and qualified numbers. Valid is the number people see; qualified is the cleaner tier behind the quality figures.'],
    ['score', 'How the quality score is built', 'Every impression or view starts at 100 points and loses points for warning signs. If it still has at least the "valid score" it counts. Set a penalty to 0 to ignore that warning sign.'],
    ['repeat', 'Repeat views', 'A returning person is counted again, labelled as a repeat view, and watched for abuse.'],
    ['protect', 'Protection', 'How strict the detection layers are and what they may do on their own.'],
    ['store', 'Storage', 'How long raw events are kept. Totals are permanent.']];
    const field = f => '<label class="rf"><span class="rl"><b>' + esc(f.label) + '</b><small>' + esc(f.help) + '</small></span>' + (f.bool ?
      '<span class="sw2"><input type="checkbox" data-cfg="' + f.name + '"' + (f.value ? ' checked' : '') + '><i></i></span>' :
      '<span class="rn"><input type="number" data-cfg="' + f.name + '" value="' + f.value + '" min="' + f.min + '" max="' + f.max + '" step="1"><small>default ' + f.def + ' · ' + f.min + '-' + f.max + '</small></span>') + '</label>';
    const val = n => { const f = d.set.find(x => x.name === n); return f ? +f.value : 0; };
    const presets = (d.presets || []).map(p => '<button type="button" class="preset" data-preset="' + esc(p.key) + '"><b>' + esc(p.label) + '</b><small>' + esc(p.text) + '</small></button>').join('');
    const how = '<ol class="how"><li><b>Start at 100.</b> Every impression or view begins with a full score.</li>' +
      '<li><b>Lose points</b> for warning signs: odd browser (-' + val('susp_ua_pen') + '), too many events too fast (-' + val('burst_pen') + '), a view with no real input (-' + val('input_pen') + '). A duplicate inside the ' + val('dedup_min') + ' minute window is not counted at all.</li>' +
      '<li><b>Valid</b> = score of ' + val('valid_min') + ' or more' + (val('bot_count') ? ' (bots included while "count bots" is on, always labelled)' : ' and not a bot') + '. This is the public number.</li>' +
      '<li><b>Qualified</b> = valid, a human, score of ' + val('qual_min') + ' or more, and for views at least ' + (val('qual_dur_ms') / 1000) + ' s of real viewing.</li></ol>';
    v.innerHTML = head('Counting rules', 'Change how the system counts and protects. A change applies to events that arrive from now on; numbers already counted are never rewritten (use Remove views for that).', '<button type="button" class="btn" id="cfgReset">Back to defaults</button><button type="button" class="btn pri" id="cfgSave">Save changes</button>') +
      card('Quick setups', '<p class="muted" style="margin:0 0 10px">Pick one to fill the form below, check it, then press Save. Start loose to show more activity while the site is young, tighten later.</p><div class="presets">' + presets + '</div>') +
      card('How a view is judged', how) +
      G.map(g => card(g[1], '<p class="muted" style="margin:0 0 6px">' + esc(g[2]) + '</p><div class="rfs">' + d.set.filter(f => f.group === g[0]).map(field).join('') + '</div>')).join('') +
      '<p class="muted" style="margin:0 2px">Tip: for "once per 24 hours per person per image" set the gap between repeat views to 1440. Automatic removal is off at first so you can watch what the layers find before trusting them.</p>';
    $$('[data-preset]', v).forEach(b => b.onclick = () => {
      const p = (d.presets || []).find(x => x.key === b.dataset.preset); if (!p) return;
      Object.keys(p.v).forEach(k => { const i = v.querySelector('[data-cfg="' + k + '"]'); if (i) { if (i.type === 'checkbox') i.checked = !!+p.v[k]; else i.value = p.v[k]; } });
      $$('.preset', v).forEach(x => x.classList.toggle('on', x === b)); toast('"' + p.label + '" filled in. Press Save to apply it.');
    });
    $('#cfgSave').onclick = () => {
      const o = {}; $$('[data-cfg]', v).forEach(i => { o[i.dataset.cfg] = i.type === 'checkbox' ? (i.checked ? 1 : 0) : i.value; });
      post({ do: 'cfg_save', cfg: JSON.stringify(o) }).then(() => { toast('Saved. New events use these rules.'); load('rules'); }).catch(x => toast(x.message, true));
    };
    $('#cfgReset').onclick = () => { if (confirm('Reset every rule to its default (the loose Starter setup)?')) post({ do: 'cfg_reset' }).then(() => { toast('Defaults restored.'); load('rules'); }).catch(x => toast(x.message, true)); };
  };

  /* ---------- health & cron ---------- */
  V.settings = (v, d) => {
    const st = (k, label) => { const s = d.state[k]; return '<tr><td>' + label + '</td><td>' + (s ? esc(s.at) + ' <small>' + Math.round(s.ago / 60) + ' min ago</small>' : '<span class="warn">never</span>') + '</td></tr>'; };
    const copy = (id, t) => '<div class="copy"><input id="' + id + '" readonly value="' + esc(t) + '"><button class="btn sm" type="button" data-copy="' + esc(t) + '">Copy</button></div>';
    v.innerHTML = head('Health & cron', 'Is everything working, and how the background counting is triggered.') +
      '<div class="grid g2">' + card('Health checks', '<div id="hc">' + empty('Checking...') + '</div>') +
      card('Background jobs', '<table class="t"><tbody>' + st('last_scan', 'Quick scan (layer 2)') + st('last_patterns', 'Hourly patterns (layer 3)') + st('last_deep', 'Daily deep scan (layer 4)') + st('last_rollup', 'Rollup (counts)') + st('last_purge', 'Purge') + '<tr><td>Events waiting to be counted</td><td>' + N(d.waiting) + '</td></tr><tr><td>Raw events stored</td><td>' + N(d.total) + (d.oldest ? ' <small>oldest ' + esc(d.oldest) + '</small>' : '') + '</td></tr><tr><td>Last collector error</td><td>' + (d.last_err ? '<span class="warn">' + esc(d.last_err) + '</span> <button type="button" class="btn sm" id="clrErr">Clear</button>' : 'none') + '</td></tr></tbody></table>' +
        '<div class="btnrow" style="margin-top:12px"><button class="btn pri" type="button" data-run="all">Run everything now</button><button class="btn" type="button" data-run="rollup">Rollup</button><button class="btn" type="button" data-run="scan">Quick scan</button><button class="btn" type="button" data-run="patterns">Patterns</button><button class="btn" type="button" data-run="deep">Deep scan</button><button class="btn" type="button" data-run="purge">Purge</button></div><pre class="mono" id="runOut" style="margin:10px 0 0;white-space:pre-wrap"></pre>') + '</div>' +
      '<div class="grid g2">' + card('Pages sending data (24 hours)', '<div id="surfs">' + empty('Checking...') + '</div>', 'if a page is missing here, it is not using the tracker') +
      card('Counting rules', '<p class="muted" style="margin:0 0 10px">What counts, how repeat views work, how strict the protection is: all of it can be changed on the <a href="#rules">Counting rules</a> tab. Currently: valid needs score ' + esc(String((d.set.find(x => x.name === 'valid_min') || {}).value)) + '+, repeat views ' + ((d.set.find(x => x.name === 'rep_on') || {}).value ? 'count' : 'are off') + ', automatic removal ' + ((d.set.find(x => x.name === 'auto_remove') || {}).value ? 'ON' : 'off') + '.</p><table class="t"><tbody><tr><td>Counted into totals after</td><td>' + d.cfg.settle_min + ' minutes</td></tr></tbody></table>') + layersCard(d.layers) + '</div>' +
      card('Cron: three ways, use any or all', '<h5 style="margin:0 0 6px">1. Direct (hosting cron, command)</h5>' + copy('c1', d.cli) + '<h5 style="margin:14px 0 6px">2. API key (hosting cron URL job / pinger)</h5>' + copy('c2', d.urls.key) + '<small style="margin-top:6px">' + (d.key_in_secrets ? 'The key comes from IMG_TRACK_CRON_KEY in private_config/secrets.php.' : 'The key is stored in the database. Add IMG_TRACK_CRON_KEY to private_config/secrets.php to fix it.') + '</small>' + '<h5 style="margin:14px 0 6px">3. Browser / lazy (no key)</h5>' + copy('c3', d.urls.lazy) + '<small style="margin-top:6px">Also runs by itself on about 1 in 30 batches that visitors send. It only does work that is due.</small><p class="muted" style="margin:12px 0 0">Suggested: one cron job every minute or every 5 minutes (way 1 or 2). Keep way 3 as a safety net.</p>') +
      card('Location providers (country and city)', '<div id="geoBox">' + empty('Checking...') + '</div>', 'tried in order; a failing one is skipped and retried later') +
      card('Tables', table([{ h: 'Table', f: r => '<span class="mono">' + esc(r.n) + '</span>' }, { h: 'Rows (approx.)', r: 1, f: r => N(r.r) }], d.tables), '', 'flush');
    const drawGeo = () => api('geo').then(g => {
      const bx = $('#geoBox'); if (!bx) return;
      const st = { ok: '<span class="badge b-good">available</span>', new: '<span class="badge b-info">not used yet</span>', cooldown: '<span class="badge b-warn">cooldown</span>' };
      bx.innerHTML = '<p class="muted" style="margin:0 0 10px">' + N(g.with_city_24h) + ' of ' + N(g.events_24h) + ' events in the last 24 hours have a city. Looked-up addresses are cached for 30 days and shared with the page analytics; at most ' + g.tries + ' providers are tried per visitor and ' + g.per_min + ' lookups per minute.</p>' +
        table([{ h: 'Provider', f: r => '<b>' + esc(r.name) + '</b>' }, { h: 'Status', f: r => st[r.state] + (r.retry_in ? ' <small>retry in ' + Math.ceil(r.retry_in / 60) + ' min</small>' : '') }, { h: 'Worked', r: 1, f: r => N(r.n_ok) }, { h: 'Failed', r: 1, f: r => N(r.n_fail) }, { h: 'Last worked', r: 1, f: r => r.last_ok_ago == null ? '-' : AGO(r.last_ok_ago) }, { h: 'Last problem', f: r => esc(r.err || '-') }], g.providers) +
        '<div class="fbar" style="margin-top:12px"><input type="text" id="geoIp" class="grow" placeholder="IP to test (empty = your own)" autocomplete="off"><button type="button" class="btn pri" id="geoTest">Test all providers</button><button type="button" class="btn" id="geoReset">Clear cooldowns</button></div><div id="geoOut"></div>';
      $('#geoTest').onclick = () => {
        const b = $('#geoTest'); b.disabled = true; $('#geoOut').innerHTML = '<div class="skel" style="height:80px"></div>';
        post({ do: 'geo_test', ip: $('#geoIp').value.trim() }).then(j => { $('#geoOut').innerHTML = '<p class="muted" style="margin:0 0 8px">Result for ' + esc(j.ip) + '</p>' + table([{ h: 'Provider', f: r => '<b>' + esc(r.name) + '</b>' }, { h: 'Answer', f: r => r.ok ? '<span class="badge b-good">ok</span>' : '<span class="badge b-bad">failed</span>' }, { h: 'City', f: r => esc(r.city || '-') }, { h: 'Region', f: r => esc(r.region || '-') }, { h: 'Country', f: r => esc(r.country || '-') }, { h: 'Time', r: 1, f: r => r.ms + ' ms' }, { h: 'Problem', f: r => esc(r.error || '') }], j.results); }).catch(x => { $('#geoOut').innerHTML = '<div class="err">' + esc(x.message) + '</div>'; }).finally(() => { b.disabled = false; });
      };
      $('#geoReset').onclick = () => post({ do: 'geo_reset' }).then(() => { toast('Cooldowns cleared.'); drawGeo(); }).catch(x => toast(x.message, true));
    }).catch(() => { });
    drawGeo();
    api('health').then(h => {
      $('#hc').innerHTML = h.checks.map(c => '<div class="hc"><i class="hd ' + c.status + '"></i><div><b>' + esc(c.label) + '</b><span>' + esc(c.detail) + '</span></div></div>').join('');
      $('#surfs').innerHTML = h.surfaces.length ? table([{ h: 'Surface', f: r => esc(surf(r.surface)) }, { h: 'Image', f: r => badge(r.variant) }, { h: 'Impr.', r: 1, f: r => N(r.imp) }, { h: 'Views', r: 1, f: r => N(r.view) }, { h: 'Actions', r: 1, f: r => N(r.act) }, { h: 'Last', r: 1, f: r => AGO(r.ago) }], h.surfaces, 'sm stack') : empty('No events in the last 24 hours.');
    }).catch(() => { });
  };

  /* ============================================================ routing */
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; redraw = []; };
  function markNav() {
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.s === cur));
    const s = SECS.find(x => x[0] === cur); $('#pageTitle').textContent = s ? s[1] : 'Image analytics'; document.title = (s ? s[1] + ' | ' : '') + 'Image analytics | PhotoZone Graphy Admin';
  }
  const NEEDS = { overview: 'overview', owners: 'owners', people: 'people', audience: 'audience', fraud: 'fraud', rules: 'settings', settings: 'settings' };
  function load(sec) {
    clearTimers(); cur = sec; markNav(); hideTip();
    if (sigCtl) sigCtl.abort(); sigCtl = new AbortController();
    const v = $('#view'), sig = sigCtl.signal;
    if (!NEEDS[sec]) { v.innerHTML = ''; V[sec](v); return; }
    v.innerHTML = skeleton();
    api(NEEDS[sec], sec === 'owners' ? { sort: 'views' } : (sec === 'people' ? { sort: V._psort || 'views' } : {}), sig).then(d => { if (!sig.aborted) V[sec](v, d); }).catch(e => { if (e.name === 'AbortError') return; v.innerHTML = '<div class="card err">' + esc(e.message) + '</div>'; });
  }
  function route() {
    const h = (location.hash || '#overview').slice(1).split(':'); let sec = h[0];
    if (!V[sec]) sec = 'overview';
    if (sec === 'detail' && h[2]) { D.e = [0, 1, 2].includes(+h[1]) ? +h[1] : 0; D.id = +h[2] || 0; }
    $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); load(sec); window.scrollTo(0, 0);
  }
  const goImage = (e, id) => { D.e = e; D.id = id; const h = hrefD(e, id); if (location.hash === h) route(); else location.hash = h; };

  /* ---- chrome ---- */
  $('#nav').innerHTML = SECS.map(s => '<a href="#' + s[0] + '" data-s="' + s[0] + '">' + ic(s[2]) + '<span>' + s[1] + '</span></a>').join('');
  const tab = document.createElement('nav'); tab.id = 'tabbar'; tab.className = 'tabbar'; tab.setAttribute('aria-label', 'Quick navigation');
  tab.innerHTML = ['overview', 'live', 'images', 'fraud'].map(id => { const s = SECS.find(x => x[0] === id); return '<a href="#' + id + '" data-s="' + id + '">' + ic(s[2]) + '<span>' + (id === 'fraud' ? 'Fraud' : s[1]) + '</span></a>'; }).join('') + '<button type="button" id="tabMore">' + ic('menu') + '<span>More</span></button>';
  document.body.appendChild(tab);
  $('#menuBtn').innerHTML = ic('menu'); $('#refreshBtn').innerHTML = ic('refresh'); $('#themeBtn').innerHTML = ic('palette'); $('#popX').innerHTML = ic('x');
  const openSide = () => { $('#side').classList.add('on'); $('#scrim').classList.add('on'); };
  $('#menuBtn').addEventListener('click', openSide); $('#tabMore').addEventListener('click', openSide);
  $('#scrim').addEventListener('click', () => { $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); });
  $('#refreshBtn').addEventListener('click', () => { const b = $('#refreshBtn'); b.classList.add('spin'); setTimeout(() => b.classList.remove('spin'), 900); load(cur); });

  const entSel = $('#entSel'), rangeSel = $('#rangeSel'), cust = $('#cust'), dFrom = $('#dFrom'), dTo = $('#dTo');
  Object.keys(CFG.ents || {}).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = CFG.ents[k]; entSel.appendChild(o); });
  function syncCtl() {
    entSel.value = S.ent; rangeSel.value = S.days; cust.hidden = S.days !== 'custom';
    if (S.days === 'custom') { if (!S.to) S.to = CFG.today; if (!S.from) { const d = new Date(S.to + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 29); S.from = d.toISOString().slice(0, 10); } dFrom.value = S.from; dTo.value = S.to; }
  }
  const changed = () => { saveS(); syncCtl(); load(cur); };
  entSel.addEventListener('change', () => { S.ent = entSel.value; changed(); });
  rangeSel.addEventListener('change', () => { S.days = rangeSel.value; changed(); });
  dFrom.addEventListener('change', () => { if (dFrom.value) { S.from = dFrom.value; if (S.to < S.from) S.to = S.from; changed(); } });
  dTo.addEventListener('change', () => { if (dTo.value) { S.to = dTo.value; if (S.from > S.to) S.from = S.to; changed(); } });
  syncCtl();

  /* ---- clicks from any section ---- */
  document.addEventListener('click', e => {
    const ow = e.target.closest('[data-owner]');
    if (ow) { IF.owner = +ow.dataset.owner; IF.ownerName = ow.dataset.oname || ''; IF.q = ''; IF.cat = ''; if (location.hash === '#images') route(); return; }
    const pid = e.target.closest('[data-pid]'); if (pid) { V._pid = pid.dataset.pid; if (location.hash === '#visitor') route(); return; }
    const cp = e.target.closest('[data-copy]'); if (cp) { const t = cp.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied.')).catch(() => { prompt('Copy this:', t); }); return; }
    const run = e.target.closest('[data-run]');
    if (run) { run.disabled = true; post({ do: 'run', job: run.dataset.run }).then(j => { const o = $('#runOut'); if (o) o.textContent = JSON.stringify(j.ran, null, 2); toast('Done.'); }).catch(x => toast(x.message, true)).finally(() => { run.disabled = false; setTimeout(() => load(cur), 600); }); return; }
    const fl = e.target.closest('[data-flag]'); if (fl) { fl.disabled = true; post({ do: 'flag', id: fl.dataset.flag, status: fl.dataset.st }).then(() => { toast('Updated.'); load(cur); }).catch(x => toast(x.message, true)); return; }
    const fr = e.target.closest('[data-frm]');
    if (fr) { if (!confirmRemove(fr.dataset.n, 'this finding is about')) return; fr.disabled = true; post({ do: 'find_remove', id: fr.dataset.frm }).then(j => { toast(N(j.removed) + ' views removed.'); load(cur); }).catch(x => { toast(x.message, true); fr.disabled = false; }); return; }
    const bk = e.target.closest('[data-blk]');
    if (bk) { if (!confirm('Block this ' + (bk.dataset.blk === 'rep' ? 'person\'s repeat views' : (bk.dataset.blk === 'pid' ? 'person' : 'address')) + '? Their events stop counting. They can still browse normally.')) return; post({ do: 'block_add', kind: bk.dataset.blk, val: bk.dataset.val, reason: 'blocked by admin', days: 0 }).then(() => { toast('Blocked.'); load(cur); }).catch(x => toast(x.message, true)); return; }
    const bd = e.target.closest('[data-bdel]');
    if (bd) { post({ do: 'block_del', kind: bd.dataset.bkind, val: bd.dataset.bdel }).then(() => { toast('Unblocked.'); load(cur); }).catch(x => toast(x.message, true)); return; }
    if (e.target.id === 'badd') { post({ do: 'block_add', kind: $('#bkind').value, val: $('#bval').value.trim(), reason: $('#brsn').value.trim() || 'added by admin', days: $('#bdays').value }).then(() => { toast('Blocked.'); load(cur); }).catch(x => toast(x.message, true)); return; }
    const rm = e.target.closest('[data-rmv-pid],[data-rmv-all]');
    if (rm) {
      const o = { do: 'remove_views', ent: rm.dataset.rmvE || 0, image_id: rm.dataset.rmvId || 0 };
      if (rm.dataset.rmvPid) o.pid = rm.dataset.rmvPid; if (rm.dataset.rmvAll || rm.dataset.rmvRep) o.rep = 1;
      post(o).then(j => { if (!j.would) { toast('Nothing to remove.'); return; } if (!confirmRemove(j.would, rm.dataset.rmvAll ? 'of repeat visits to this image' : (rm.dataset.rmvRep ? 'that are repeat views by this visitor' : 'by this visitor'))) return; return post(Object.assign({ go: 1 }, o)).then(k => { toast(N(k.removed) + ' views removed.'); load(cur); }); }).catch(x => toast(x.message, true)); return;
    }
    if (e.target.id === 'clrErr') post({ do: 'clear_err' }).then(() => { toast('Cleared.'); load(cur); }).catch(x => toast(x.message, true));
  });

  /* ---- global search: id, short code, link, title, photographer, tags, categories, AI text ---- */
  const gs = $('#gs'), gr = $('#gsRes'); let gt = null, gSeq = 0;
  const hit = (r) => { const i = r.info || {}, who = i.owner_name || i.username || ''; return '<button type="button" class="res" data-e="' + r.ent + '" data-id="' + r.id + '">' + ith(i) + '<span class="tx"><b>' + esc(i.title || ('Image #' + r.id)) + '</b><small>' + esc((who ? who + ' · ' : '') + (Number(r.ent) === 2 ? 'Profile #' : (Number(r.ent) === 1 ? 'Juror #' : '#')) + r.id + (i.code ? ' · ' + i.code : '') + (i.status && i.status !== 'approved' ? ' · ' + i.status : '')) + '</small>' + (r.exact ? '<span class="chips"><span class="chip ac">exact match</span></span>' : (r.chips && r.chips.length ? '<span class="chips">' + r.chips.map(c => '<span class="chip">' + esc(c) + '</span>').join('') + '</span>' : '')) + '</span><span class="nums">' + F(r.views) + ' views<br>' + F(r.imp) + ' impr.</span></button>'; };
  gs.addEventListener('input', () => {
    clearTimeout(gt); const q = gs.value.trim();
    if (q.length < 2) { gr.hidden = true; return; }
    gt = setTimeout(() => {
      const my = ++gSeq;
      api('search', { q }).then(j => {
        if (my !== gSeq) return;
        gr.innerHTML = j.rows.length ? '<div class="rhead">' + j.rows.length + ' image' + (j.rows.length === 1 ? '' : 's') + '</div>' + j.rows.map(hit).join('') + '<button type="button" class="res" data-all="1"><span class="tx"><b>Show all matches in Images</b><small>filter the Images tab by "' + esc(q) + '"</small></span></button>' : '<div class="empty">No image matches "' + esc(q) + '".</div>';
        gr.hidden = false;
      }).catch(() => { });
    }, 260);
  });
  gs.addEventListener('keydown', e => { if (e.key === 'Escape') gr.hidden = true; if (e.key === 'Enter') { const f = $('.res[data-id]', gr); if (f && !gr.hidden) f.click(); } });
  gr.addEventListener('click', e => {
    const b = e.target.closest('.res'); if (!b) return; gr.hidden = true;
    if (b.dataset.all) { IF.q = gs.value.trim(); IF.owner = 0; IF.cat = ''; if (location.hash === '#images') route(); else location.hash = '#images'; }
    else goImage(+b.dataset.e, +b.dataset.id);
  });
  document.addEventListener('click', e => { if (!$('#searchBox').contains(e.target)) gr.hidden = true; });

  /* ---- appearance: same theme + accent as the page analytics ---- */
  const pop = $('#pop'), ACC = ['#f6821f', '#3b82f6', '#22c55e', '#a78bfa', '#ec4899', '#14b8a6', '#ef4444'];
  $('#accSw').innerHTML = ACC.map(c => '<button type="button" data-c="' + c + '" style="background:' + c + '" aria-label="Accent ' + c + '"></button>').join('');
  function applyTheme() {
    const t = localStorage.getItem('pzg_an_theme') || 'system', a = localStorage.getItem('pzg_an_accent') || '#f6821f';
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches), r = document.documentElement;
    r.setAttribute('data-theme', dark ? 'dark' : 'light'); r.style.setProperty('--ac', a); r.style.setProperty('--ac-rgb', hexRgb(a));
    const lum = (parseInt(a.substr(1, 2), 16) * 299 + parseInt(a.substr(3, 2), 16) * 587 + parseInt(a.substr(5, 2), 16) * 114) / 1000; r.style.setProperty('--onac', lum > 150 ? '#111' : '#fff');
    $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $$('#accSw button').forEach(b => b.classList.toggle('on', b.dataset.c === a)); $('#accIn').value = a;
    redraw.forEach(f => f());
  }
  $('#themeBtn').addEventListener('click', () => { pop.hidden = !pop.hidden; });
  $('#popX').addEventListener('click', () => { pop.hidden = true; });
  $('#themeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { try { localStorage.setItem('pzg_an_theme', b.dataset.t); } catch (x) { /* ignore */ } applyTheme(); } });
  $('#accSw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { try { localStorage.setItem('pzg_an_accent', b.dataset.c); } catch (x) { /* ignore */ } applyTheme(); } });
  $('#accIn').addEventListener('input', e => { try { localStorage.setItem('pzg_an_accent', e.target.value); } catch (x) { /* ignore */ } applyTheme(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { pop.hidden = true; gr.hidden = true; } });
  applyTheme();

  addEventListener('hashchange', route);
  route();
})();
