/**
 * navbar-search.js — smart layer for navbar.js search (loaded the first time someone focuses the search box).
 *
 *  1. Rules from the admin panel (show pinned results / go to a page / rewrite a search), by audience and schedule.
 *  2. Dictionary: if a search finds nothing, similar words are tried internally (receive -> claim ...).
 *     The text in the box is never changed.
 *  3. Typo repair using the words that really exist on the site (transposed / missing / extra letters).
 *  4. Records settled searches (pause >= ~0.9 s) and what was clicked, in small batches. Never every keystroke.
 *  5. Pauses the box when the server says "too many searches".
 *
 * The matching functions at the top are pure; the admin panel loads this same file to test rules and dictionary.
 */
(function (root) {
  'use strict';

  /* ═════════════════════════ pure core ═════════════════════════ */
  const STOPW = new Set('how to do i a an the my me can where is are of for please want need would like in on it and or with what'.split(' '));

  function norm(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/\p{Mn}+/gu, ''); } catch (e) { /* old browser */ }
    return s.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function stem(w) {
    if (w.length <= 3) return w;
    if (w.length > 5 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 4 && /es$/.test(w)) return w.slice(0, -2);
    if (/[^s]s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function limitFor(len) { return len <= 3 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : 3; }
  /** Damerau-Levenshtein (adjacent swaps count as 1 edit) with early exit above max. */
  function dl(a, b, max) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let p2 = null, p1 = [];
    for (let j = 0; j <= lb; j++) p1[j] = j;
    for (let i = 1; i <= la; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= lb; j++) {
        let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v; if (v < best) best = v;
      }
      if (best > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }

  function buildDict(groups) {
    const map = new Map(), phr = [];
    (groups || []).forEach((g, gi) => {
      g._w = (g.w || []).map(norm).filter(Boolean);
      g._w.forEach((w, i) => {
        if (w.indexOf(' ') > -1) phr.push({ w, gi, i });
        else { const k = stem(w); if (!map.has(k)) map.set(k, []); map.get(k).push({ gi, i }); }
      });
    });
    return { groups: groups || [], map, phr };
  }
  function synsOf(D, tok) {
    const out = [];
    ((D && D.map.get(stem(tok))) || []).forEach(h => {
      const g = D.groups[h.gi];
      if (g.k === 'typo') { if (h.i !== 0) out.push(g._w[0]); }
      else g._w.forEach((w, i) => { if (i !== h.i) out.push(w); });
    });
    return out;
  }
  function buildVocab(words) {
    const v = new Map();
    words.forEach(w => { if (w.length >= 3 && !STOPW.has(w)) v.set(w, (v.get(w) || 0) + 1); });
    v.byLen = new Map();
    v.forEach((c, w) => { if (!v.byLen.has(w.length)) v.byLen.set(w.length, []); v.byLen.get(w.length).push(w); });
    return v;
  }
  function typoFix(t, vocab) {
    const lim = limitFor(t.length); if (!lim || !vocab || !vocab.byLen) return [];
    const out = [];
    for (let L = t.length - lim; L <= t.length + lim; L++) {
      (vocab.byLen.get(L) || []).forEach(w => {
        if (w === t) return;
        const d = dl(t, w, lim);
        if (d <= lim && (w[0] === t[0] || d === 1)) out.push({ w, d, c: vocab.get(w) || 0 });
      });
    }
    out.sort((a, b) => a.d - b.d || b.c - a.c);
    return out.slice(0, 2).map(x => x.w);
  }

  /** Alternative spellings of a search, most useful first. `why` lists the substitutions ("dict:receive>claim"). */
  function variants(q, ctx) {
    const nq = norm(q); if (!nq) return [];
    const toks = nq.split(' '), out = [], seen = new Set([nq]), max = ctx.max || 16;
    const push = (arr, why) => {
      const s = arr.join(' ').replace(/\s+/g, ' ').trim();
      if (s && !seen.has(s) && out.length < max) { seen.add(s); out.push({ q: s, why }); }
    };
    const alts = toks.map(t => {
      if (t.length < 2 || STOPW.has(t)) return [];
      const a = [], base = [{ w: t, why: '' }];
      const known = ctx.vocab && (ctx.vocab.has(t) || ctx.vocab.has(stem(t)));
      if (ctx.fz && ctx.vocab && !known) typoFix(t, ctx.vocab).forEach(c => { a.push({ w: c, why: 'typo:' + t + '>' + c }); base.push({ w: c, why: 'typo:' + t + '>' + c }); });
      if (ctx.dc && ctx.D) base.forEach(b => synsOf(ctx.D, b.w).forEach(s => a.push({ w: s, why: (b.why ? b.why + '|' : '') + 'dict:' + b.w + '>' + s })));
      return a;
    });
    const unknown = i => ctx.vocab ? !(ctx.vocab.has(toks[i]) || ctx.vocab.has(stem(toks[i]))) : false;
    const order = toks.map((t, i) => i).filter(i => alts[i].length).sort((x, y) => (unknown(y) ? 1 : 0) - (unknown(x) ? 1 : 0) || x - y);
    order.forEach(i => alts[i].forEach(al => { const c = toks.slice(); c[i] = al.w; push(c, al.why); }));
    if (ctx.dc && ctx.D) ctx.D.phr.forEach(p => {   // multi-word terms
      if ((' ' + nq + ' ').indexOf(' ' + p.w + ' ') < 0) return;
      const g = ctx.D.groups[p.gi];
      g._w.forEach((w, i) => { if (i !== p.i) push([(' ' + nq + ' ').replace(' ' + p.w + ' ', ' ' + w + ' ').trim()], 'dict:' + p.w + '>' + w); });
    });
    for (let a = 0; a < order.length && out.length < max; a++) for (let b = a + 1; b < order.length && out.length < max; b++) {   // two words changed
      alts[order[a]].forEach(x => alts[order[b]].forEach(y => { const c = toks.slice(); c[order[a]] = x.w; c[order[b]] = y.w; push(c, x.why + '|' + y.why); }));
    }
    return out;
  }
  function viaOf(why) { const d = /dict:/.test(why), t = /typo:/.test(why); return d && t ? 'dt' : d ? 'dict' : t ? 'typo' : ''; }
  function dwOf(why) { return why.split('|').map(x => x.replace(/^(dict|typo):/, '')).join(' ; ').slice(0, 80); }

  function ruleHit(r, nq, stems, toks) {
    const lim = w => limitFor(w.length);
    const has = w => stems.indexOf(stem(w)) > -1 || (r.fz && toks.some(t => dl(t, w, lim(w)) <= lim(w)));
    for (const p of r.pt) {
      if (r.mt === 'exact') { if (nq === p || (r.fz && dl(nq, p, lim(p)) <= lim(p))) return 1; }
      else if (r.mt === 'prefix') { if (nq === p || nq.indexOf(p + ' ') === 0) return 1; }
      else if (r.mt === 'ahead') { if (nq.length >= 3 && p.indexOf(nq) === 0) return 1; }
      else if (r.mt === 'contains') {
        if ((' ' + nq + ' ').indexOf(' ' + p + ' ') > -1) return 1;
        if ((' ' + stems.join(' ') + ' ').indexOf(' ' + p.split(' ').map(stem).join(' ') + ' ') > -1) return 1;
      }
      else if (r.mt === 'all') { const w = p.split(' ').filter(Boolean); if (w.length && w.every(has)) return 1; }
      else if (r.mt === 'any') { if (p.split(' ').filter(Boolean).some(has)) return 1; }
    }
    return 0;
  }
  /** Which admin rules apply to this search? ctx: {rules, now, loggedIn, pro, D, dc, max} */
  function rulesFor(q, ctx) {
    const live = (ctx.rules || []).filter(r => {
      if (r.s && ctx.now < r.s * 1000) return false;
      if (r.e && ctx.now > r.e * 1000) return false;
      const a = r.aud || 'all';
      if (!(a === 'all' || (a === 'guest' && !ctx.loggedIn) || (a === 'member' && ctx.loggedIn) || (a === 'pro' && ctx.pro) || (a === 'free' && ctx.loggedIn && !ctx.pro))) return false;
      if (r.ci && r.ci.length && !(ctx.cc && r.ci.indexOf(ctx.cc) > -1)) return false;   // only for these countries
      if (r.co && r.co.length && ctx.cc && r.co.indexOf(ctx.cc) > -1) return false;       // not for these countries
      if (r.lg && r.lg.length && !(ctx.lang && r.lg.indexOf(ctx.lang) > -1)) return false;
      if (r.dv && ctx.dev && r.dv !== ctx.dev) return false;
      return true;
    });
    if (!live.length) return [];
    const test = (s) => { const nq = norm(s), toks = nq.split(' ').filter(Boolean), st = toks.map(stem); return live.filter(r => ruleHit(r, nq, st, toks)); };
    let hit = test(q);
    if (!hit.length && ctx.dc && ctx.D) {
      const vs = variants(q, { D: ctx.D, dc: 1, fz: 0, max: 6 });
      for (const v of vs) { hit = test(v.q); if (hit.length) break; }
    }
    return hit;
  }

  const core = { norm, stem, dl, limitFor, buildDict, buildVocab, variants, typoFix, viaOf, dwOf, rulesFor, synsOf, STOPW };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof window === 'undefined') return;
  window.PZGSXCore = core;
  const NB = window.PZGNavbar && window.PZGNavbar.sx;
  if (!NB || window.PZGSX) return;   // admin page, or already loaded: only the core is needed

  /* ═════════════════════════ navbar integration ═════════════════════════ */
  const URL_EP = '/auth/nav-search.php';
  const LSK = { cfg: 'pzg_sx_cfg_ai3', blk: 'pzg_sx_block', sid: 'pzg_sx_sid' };
  const now = () => performance.now();
  const S = {
    cfg: null, D: null, vocab: null, vsig: '', meta: { q: '', via: '', dw: '', rid: 0 }, lastIn: 0, burst0: 0, p1: 0, p2: 0, capT: 0, lastN: '', lastEvt: null, clicked: false,
    evq: [], upq: [], flushT: 0, caps: [], pause: 0, block: 0, man: 0, enter: 0, autoT: 0, autoDone: 0, seq: 0, abSent: {}, cc: '', city: ''
  };
  const J = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const rid = n => { const a = new Uint8Array(n / 2); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256); return Array.prototype.map.call(a, b => b.toString(16).padStart(2, '0')).join(''); };
  const S_ = () => (S.cfg && S.cfg.s) || {};
  const LANG = String(navigator.language || 'en').toLowerCase().split('-')[0];
  const dev = () => (window.matchMedia && matchMedia('(max-width:767.98px)').matches) ? 'mobile' : 'desktop';

  /* ---- config ---- */
  function applyCfg(c) {
    if (!c || typeof c !== 'object') return;
    S.cfg = c; S.D = buildDict(c.d || []);
    repaintIdle();
    if (document.activeElement?.value) NB.repaint();
  }
  function loadCfg() {
    const c = J.get(LSK.cfg);
    if (c && c.d && Date.now() - c.t < 10 * 60000) { applyCfg(c.d); return; }
    if (c && c.d) applyCfg(c.d);   // show stale at once, refresh below
    fetch(URL_EP + '?a=cfg', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(d => { if (d && d.s) { J.set(LSK.cfg, { t: Date.now(), d }); applyCfg(d); } }).catch(() => { });
  }
  function repaintIdle() {   // refresh the "popular searches" list once admin suggestions arrive
    [NB.inputs().d, NB.inputs().m].forEach(i => { if (i && document.activeElement === i && !i.value) i.dispatchEvent(new Event('input')); });
  }

  /* ---- vocabulary (the words that exist on this site) ---- */
  function vocab() {
    const items = NB.items(), sig = items.length + ':' + ((S.cfg && S.cfg.v) || 0);
    if (S.vocab && S.vsig === sig) return S.vocab;
    const words = [];
    items.forEach(it => String((it.l || '') + ' ' + (it.w || '') + ' ' + (it.s || '')).split(/[^\p{L}\p{N}]+/u).forEach(w => { w = norm(w); if (w) words.push(w); }));
    ((S.D && S.D.groups) || []).forEach(g => g._w.forEach(w => w.split(' ').forEach(x => words.push(x))));
    S.vsig = sig; return (S.vocab = buildVocab(words));
  }
  const vctx = () => ({ D: S.D, dc: S_().dict !== 0, fz: S_().fuzzy !== 0, vocab: (S_().fuzzy !== 0 || S_().dict !== 0) ? vocab() : null, max: S_().maxv || 16 });

  /* ---- photo results (asked from the server, so they arrive a moment after the other results) ---- */
  const IMGC = new Map(); let imgT = 0, imgCtl = null;
  function queueImg(q, nq) {
    if (S.block > Date.now()) return;
    clearTimeout(imgT);
    imgT = setTimeout(() => {
      if (imgCtl) imgCtl.abort();
      imgCtl = new AbortController();
      fetch(URL_EP + '?a=img&q=' + encodeURIComponent(q.slice(0, 80)), { credentials: 'same-origin', signal: imgCtl.signal })
        .then(r => r.ok ? r.json() : null).then(j => {
          if (!j || !Array.isArray(j.items)) return;
          IMGC.set(nq, j.items.slice(0, 10)); if (IMGC.size > 40) IMGC.delete(IMGC.keys().next().value);
          const I = NB.inputs(), cur = [I.d, I.m].find(i => i === document.activeElement);
          if (cur && norm(cur.value) === nq && j.items.length) NB.repaint();
        }).catch(() => { });
    }, 450);
  }
  const photoGroup = items => ({ t: 'photo', label: 'Photos', sc: 3.5, rows: items.map(x => ({ t: 'photo', l: x.t || 'Untitled photo', s: 'by ' + x.by + (x.cat ? ' \u00B7 ' + x.cat : ''), h: x.h, th: x.th, ic: 'image', tag: 'Photo' })) });
  function insertGroup(groups, g) {
    let i = groups.findIndex(x => x.t === 'here'); if (i < 0) i = groups.length - 1; if (i < 0) i = 0;
    groups.splice(i, 0, g);
  }

  /* ---- search wrapper (called by navbar.js instead of its own build) ---- */
  const meaningful = gs => gs.some(g => g.t !== 'here' && g.rows.some(r => !/\bpz-act\b/.test(r.cls || '')));
  const hasBest = gs => gs.some(g => g.label === 'Best match');
  function intentFor(vq) {
    const nq = NB.norm(vq), seen = new Set(), out = [];
    NB.INTENTS.forEach(x => { if (x[0].test(nq) && (x[4] !== 'g' || !NB.isIn()) && (x[4] !== 'a' || NB.isIn()) && !seen.has(x[2])) { seen.add(x[2]); out.push(x); } });
    return out.slice(0, 3);
  }
  const intentGroup = arr => ({ t: 'page', label: 'Best match', sc: 90, rows: arr.map(x => ({ t: 'page', l: x[1], s: 'Quick answer', h: x[2], ic: x[3], tag: 'Go', noHl: 1, cls: 'sx-in' })) });
  const okUrl = h => typeof h === 'string' && (/^\/(?!\/)/.test(h) || /^https:\/\//i.test(h));
  const icon = n => (n && NB.hasIcon(n)) ? n : 'arrowr';
  const user = () => NB.user() || {};

  function build(q, toks, remote, base, filter = 'All') {
    const nq = norm(q), M = { q: nq, via: '', dw: '', rid: 0 }; S.meta = M;
    clearAuto();
    const C = S.cfg || {}, loggedIn = NB.isIn(), pro = user().plan === 'pro';
    const hits = C.r ? rulesFor(q, { rules: C.r, now: Date.now(), loggedIn, pro, D: S.D, dc: S_().dict !== 0, cc: S.cc, lang: LANG, dev: dev() }) : [];
    const rw = hits.find(h => h.a === 'rewrite' && h.t && h.t.q);
    let groups = base(q, rw ? NB.tokens(rw.t.q) : toks, remote);
    if (rw) { M.via = 'rule'; M.rid = rw.id; }
    else if (S_().dict !== 0 || S_().fuzzy !== 0) {
      if (!meaningful(groups)) {
        for (const v of variants(q, vctx())) {
          const tv = NB.tokens(v.q), it = intentFor(v.q);
          if (NB.searchLocal(tv).length || it.length) {
            groups = base(q, tv, remote);
            if (it.length && !hasBest(groups)) groups.unshift(intentGroup(it));
            groups.forEach(g => g.rows.forEach(r => { if (!/pz-act/.test(r.cls || '')) r.cls = ((r.cls || '') + ' sx-dict').trim(); }));
            M.via = viaOf(v.why); M.dw = dwOf(v.why); break;
          }
        }
      } else if (!hasBest(groups) && S_().dict !== 0) {
        for (const v of variants(q, Object.assign(vctx(), { fz: 0, max: 8 }))) {
          const it = intentFor(v.q);
          if (it.length) { groups.unshift(intentGroup(it)); M.via = viaOf(v.why); M.dw = dwOf(v.why); break; }
        }
      }
    }
    groups.forEach(g => { if (g.label === 'Best match') g.rows.forEach(r => { if (!/sx-in/.test(r.cls || '')) r.cls = ((r.cls || '') + ' sx-in').trim(); }); });

    // photos from the gallery (tags, categories, AI description, photographer): switchable in the admin panel
    if (S_().img === 1 && S.block <= Date.now() && nq.length >= (S_().imgmin || 3)) {
      const it = IMGC.get(nq);
      if (it) { if (it.length) insertGroup(groups, photoGroup(it)); } else queueImg(q, nq);
    }

    // pinned results and redirects from the admin
    const rows = []; let red = null;
    hits.forEach(h => {
      const t = h.t || {};
      if (h.a === 'show' && Array.isArray(t.items)) t.items.forEach(it => { if (rows.length < 5 && okUrl(it.h)) rows.push({ t: 'page', l: String(it.l || h.n), s: String(it.s || ''), h: it.h, ic: icon(it.ic), tag: 'Pick', noHl: 1, cls: 'sx-rule sx-r' + h.id }); });
      if (h.a === 'redirect' && !red && okUrl(t.h)) red = h;
    });
    if (red) {
      const exact = remote && remote.users.some(u => u.exact);
      const legalLink = /^\/legal(?:[/?#]|$)/i.test(red.t.h);
      const auto = filter === 'All' && !!remote && !exact && !legalLink && red.rm === 'auto' && S_().autored !== 0 && nq.length >= 3 && !S.autoDone;
      rows.unshift({ t: 'page', l: (auto ? 'Taking you to ' : 'Go to ') + (red.t.l || red.n), s: auto ? 'Press Esc to stay here' : 'Press Enter', h: red.t.h, ic: icon(red.t.ic), tag: 'Go', noHl: 1, cls: 'sx-rule sx-r' + red.id });
      if (auto) armAuto(red);
    }
    if (rows.length) { groups.unshift({ t: 'page', label: 'Recommended', sc: 100, rows }); if (!M.rid) M.rid = (red || hits[0]).id; }
    return groups;
  }

  /* ---- auto redirect (only when the admin chose "auto") ---- */
  function armAuto(rule) {
    const inp = [NB.inputs().d, NB.inputs().m].find(i => i === document.activeElement); if (!inp) return;
    const q = inp.value;
    S.autoT = setTimeout(() => {
      if (inp.value !== q || document.activeElement !== inp) return;
      S.autoDone = 1;
      const ev = S.lastEvt; if (ev) S.upq.push({ eid: ev.eid, o: 5, p: 0, s: 'rule', h: rule.t.h, r: rule.id, m: 0 });
      flush(true);
      setTimeout(() => location.assign(rule.t.h), 60);
    }, 1100);
  }
  function clearAuto() { clearTimeout(S.autoT); S.autoT = 0; }

  /* ---- approved popular searches for the idle dropdown ---- */
  function sugRows() {
    const g = S.cfg && S.cfg.g; if (!g || !g.length) return null;
    const loggedIn = NB.isIn(), pro = user().plan === 'pro';
    const rows = g.filter(x => { const a = x.aud || 'all'; return a === 'all' || (a === 'guest' && !loggedIn) || (a === 'member' && loggedIn) || (a === 'pro' && pro) || (a === 'free' && loggedIn && !pro); })
      .slice(0, 5).map(x => x.h && okUrl(x.h)
        ? { t: 'help', l: x.l, ic: 'arrowr', h: x.h, noHl: 1, tag: 'Go' }
        : { t: 'help', l: x.l || x.q, ic: 'search', h: '#', sq: x.q || x.l, noHl: 1, tag: 'Try' });
    return rows.length ? rows : null;
  }

  /* ═════════════════════════ recording ═════════════════════════ */
  function sid() {
    let s; try { s = JSON.parse(sessionStorage.getItem(LSK.sid)); } catch (e) { }
    if (!s || Date.now() - s.t > 30 * 60000) { s = { id: rid(12), t: Date.now(), n: 0 }; S.seq = 0; } else if (!S.seq) S.seq = s.n || 0;
    s.t = Date.now(); s.n = S.seq; try { sessionStorage.setItem(LSK.sid, JSON.stringify(s)); } catch (e) { }
    return s.id;
  }
  const SRC = { page: 'pages', help: 'help', set: 'settings', contest: 'contests', team: 'team', user: 'members', cert: 'cert', here: 'onpage', photo: 'photos' };
  function rateOk() {
    const t = Date.now(); S.caps = S.caps.filter(x => t - x < 60000);
    if (S.pause > t) return false;
    if (S.caps.length >= 24) { S.pause = t + 60000; return false; }   // no human settles 24 searches a minute
    S.caps.push(t); return true;
  }
  function capture(inp, box, surf) {
    S.capT = 0;
    if (S_().rec === 0 || S.block > Date.now()) return;
    const q = inp.value.trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!q || q.length < (S_().minlen || 1)) return;
    const nq = norm(q); if (!nq || nq === S.lastN) return;
    if (!rateOk()) return;
    const live = Array.prototype.filter.call(box.querySelectorAll('.pz-ri'), a => !a.classList.contains('pz-act'));
    const cnt = {};
    live.forEach(a => {
      let k = a.classList.contains('sx-rule') ? 'rule' : a.classList.contains('sx-in') ? 'intent' : (SRC[((/\bty-(\w+)/.exec(a.className)) || [])[1]] || 'other');
      cnt[k] = (cnt[k] || 0) + 1;
    });
    const M = S.meta && S.meta.q === nq ? S.meta : { via: '', dw: '', rid: 0 };
    const t = now(), ev = {
      eid: rid(16), sid: sid(), seq: ++S.seq, q, n: live.length,
      ms1: Math.max(0, Math.round((S.p1 || t) - (S.burst0 || t))), ms2: Math.max(0, Math.round((S.p2 || t) - (S.lastIn || t))), tp: Math.max(0, Math.round((S.lastIn || t) - (S.burst0 || t))),
      srcs: Object.keys(cnt).map(k => k + ':' + cnt[k]).join(',').slice(0, 58), via: M.via || '', dw: M.dw || '', rid: M.rid || 0, surf, path: location.pathname, _t: t
    };
    S.lastN = nq; S.lastEvt = ev; S.clicked = false; S.burst0 = 0; S.p1 = 0;
    const out = Object.assign({}, ev); delete out._t;
    S.evq.push(out); flush(false);
  }
  function flush(immediate) {
    clearTimeout(S.flushT);
    if (!S.evq.length && !S.upq.length) return;
    const go = () => { send({ e: S.evq.splice(0, 6), u: S.upq.splice(0, 6) }); if (S.evq.length || S.upq.length) S.flushT = setTimeout(() => flush(false), 400); };
    immediate ? go() : (S.flushT = setTimeout(go, 1500));
  }
  function send(b) {
    if (!b.e.length && !b.u.length) return;
    if (S.block > Date.now()) return;
    const body = JSON.stringify(b);
    try {
      fetch(URL_EP + '?a=ev', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', keepalive: true })
        .then(r => r.json().catch(() => null)).then(j => { if (j && j.b > 0) setBlock(Date.now() + j.b * 1000, 0); }).catch(() => { });
    } catch (e) { }
  }
  addEventListener('pagehide', () => {
    if (!S.evq.length && !S.upq.length) return;
    try { navigator.sendBeacon(URL_EP + '?a=ev', new Blob([JSON.stringify({ e: S.evq.splice(0, 6), u: S.upq.splice(0, 6) })], { type: 'application/json' })); } catch (e) { }
  });

  /* ---- pause: automatic ("you searched very fast") or by an admin ("search is unavailable") ---- */
  const wraps = [];
  function setBlock(until, man) { S.block = until; S.man = man ? 1 : 0; J.set(LSK.blk, { u: until, m: S.man }); if (NB.setBlock) NB.setBlock(until, man); applyBlock(); }
  function clearBlock() { S.block = 0; S.man = 0; J.set(LSK.blk, null); if (NB.clearBlock) NB.clearBlock(); applyBlock(); }
  const blockText = () => { const left = S.block - Date.now(), mins = Math.max(1, Math.ceil(left / 60000)); return S.man ? 'Search is not available right now.' : 'Search paused for ' + mins + ' min. You searched very fast.'; };
  function applyBlock() {
    clearTimeout(S.blkT);
    const left = S.block - Date.now();
    if (left > 0) S.blkT = setTimeout(applyBlock, Math.min(left, 20000));
  }
  function blockMsg(box) {
    box.innerHTML = '<div class="pz-rn"><b>' + (S.man ? 'Search is not available right now.' : 'Search is paused for ' + Math.max(1, Math.ceil((S.block - Date.now()) / 60000)) + ' min.') + '</b><br>' + (S.man ? 'Browsing the menus still works. Contact support if you think this is a mistake.' : 'Lots of searches came from this device in a short time. Browsing the menus still works.') + '</div>';
    box.classList.add('is-open');
  }
  /* what does the server say about this visitor right now? (country for rules, and whether an admin paused them) */
  function loadSt() {
    (NB.status ? NB.status() : fetch(URL_EP + '?a=st', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null)).then(j => {
      if (!j) return;
      S.cc = j.cc || ''; S.city = j.city || '';
      if (j.b > 0) setBlock(Date.now() + j.b * 1000, j.man); else if (S.block > Date.now()) clearBlock();
      const I = NB.inputs(), cur = [I.d, I.m].find(i => i === document.activeElement);
      if (cur && cur.value.trim() && S.cc) NB.repaint();
    }).catch(() => { });
  }

  /* ---- wire up the two search boxes ---- */
  function attach(inp, box, surf) {
    if (!inp || !box || inp._sx) return; inp._sx = 1;
    const wrap = inp.parentNode; wraps.push({ inp, wrap });
    inp.addEventListener('input', () => {
      if (S.block > Date.now()) { applyBlock(); return; }
      const t = now(); S.lastIn = t; if (!S.burst0) S.burst0 = t; S.p1 = 0; clearAuto();
      clearTimeout(S.capT);
      if (inp.value.trim()) S.capT = setTimeout(() => capture(inp, box, surf), (S_().delay || 900));
      else S.lastN = '';
    }, true);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') S.enter = now(); if (e.key === 'Escape') clearAuto(); });
    inp.addEventListener('blur', () => {
      clearAuto();
      const ev = S.lastEvt;
      if (ev) setTimeout(() => { if (S.lastEvt === ev && !S.clicked && !S.abSent[ev.eid]) { S.abSent[ev.eid] = 1; S.upq.push({ eid: ev.eid, o: 3 }); flush(false); } }, 800);
    });
    new MutationObserver(() => { const t = now(); if (S.lastIn && !S.p1) S.p1 = t; S.p2 = t; }).observe(box, { childList: true });
    box.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('.pz-ri'); if (!a) return;
      const href = a.getAttribute('href') || '', isHere = a.classList.contains('ty-here');
      if (href === '#' && !isHere) return;   // suggestion / recent search: just fills the box
      if (S.capT) { clearTimeout(S.capT); capture(inp, box, surf); }
      const ev = S.lastEvt; if (!ev) return;
      S.clicked = true; clearAuto();
      S.upq.push({
        eid: ev.eid, o: now() - S.enter < 120 ? 2 : 1, p: +a.dataset.i || 0, s: isHere ? 'onpage' : ((/\bty-(\w+)/.exec(a.className) || [])[1] || ''), h: isHere ? '' : href,
        r: +((/\bsx-r(\d+)/.exec(a.className) || [])[1] || 0), m: Math.round(now() - ev._t)
      });
      flush(true);
    }, true);
  }

  function css() {
    if (document.getElementById('sx-css')) return;
    const s = document.createElement('style'); s.id = 'sx-css';
    s.textContent = '.pz-search.sx-paused input,.pz-sov-in.sx-paused input{cursor:not-allowed;background:#fbe9e8!important;border-color:#e6b4b0!important;box-shadow:none!important;animation:none!important}'
      + '.pz-search.sx-paused input::placeholder,.pz-sov-in.sx-paused input::placeholder{color:transparent}'
      + '.pz-search.sx-paused::after,.pz-sov-in.sx-paused::after{content:attr(data-sx);position:absolute;left:40px;right:12px;top:50%;transform:translateY(-50%);z-index:3;font:700 12.5px/1.2 system-ui,sans-serif;color:#a8201a;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.pz-search.sx-paused::before,.pz-sov-in.sx-paused::before{opacity:0!important}';
    document.head.appendChild(s);
  }

  async function settle(q) {
    if (!S.cfg) {
      const r = await fetch(URL_EP + '?a=cfg'); if (!r.ok) throw Error('Search configuration unavailable');
      applyCfg(await r.json());
    }
    if (S.block > Date.now()) throw Error('Search paused');
    const nq = norm(q);
    if (S_().img === 1 && nq.length >= (S_().imgmin || 3) && !IMGC.has(nq)) {
      const r = await fetch(URL_EP + '?a=img&q=' + encodeURIComponent(q.slice(0, 80)));
      if (!r.ok) throw Error('Photo lookup unavailable');
      const d = await r.json(); if (!Array.isArray(d.items)) throw Error('Photo lookup unavailable');
      IMGC.set(nq, d.items.slice(0, 10));
    }
  }
  window.PZGSX = { release: "navbar-ai-5", ready: true, helpEnabled: () => S_().help_ai === 1, build, sugRows, core, settle };
  css();
  const b = J.get(LSK.blk); if (b) { const u = typeof b === 'number' ? b : b.u; if (u > Date.now()) { S.block = u; S.man = (b && b.m) ? 1 : 0; } }
  const I = NB.inputs();
  attach(I.d, I.dBox, 0); attach(I.m, I.mBox, 1);
  applyBlock();
  loadCfg();
  loadSt();
})(typeof window !== 'undefined' ? window : this);
