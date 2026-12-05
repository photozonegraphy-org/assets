/*!
 * img_track.js v1.0.3  -  PhotoZone Graphy universal image tracker   (host on https://cdn.photozonegraphy.com/js/img_track.js)
 *
 * ONE tracker for every page. A page never writes its own tracking: it only labels its images.
 *
 *  IMPRESSION  an image that is shown but not opened.
 *      <div data-imgt-id="123" data-imgt-surface="gallery" data-imgt-src="popular" data-imgt-pos="4"> <img ...> </div>
 *      Counts when >= 50% of it has been on screen for 1 second, with the tab visible and the image loaded.
 *      Scrolling away and straight back does not count again (30 minute window, also enforced by the server).
 *      Cards added later (infinite scroll, filters) are picked up automatically.
 *
 *  VIEW  the full image opened (modal, image page, deep link).
 *      Declarative (a page that always shows one main image, or a modal whose <img> gets the attribute):
 *          <img data-imgt-view="123" data-imgt-surface="image_page" src="...">
 *      Imperative (existing modal code):
 *          var h = ImgTrack.view({ id: 123, el: modalImgElement, surface: 'modal', src: 'popular', nav: 'open', from: 99 });
 *          ...on close / next / prev:   h.end();
 *      A view is counted when the main image is loaded and visible for 1 second, then active viewing time is sent every
 *      3.5 seconds (paused while the tab is hidden, the image is off screen, or there has been no input for 60 s).
 *
 *  INTERACTION  like / download / share / zoom ...   ImgTrack.act('like', 123)   or   <button data-imgt-act="like">
 *
 *  Optional attributes (inherited from the closest ancestor that has them):
 *      data-imgt-ent="img|juror"   which table the id belongs to (default img)
 *      data-imgt-variant="thumb|main"   (default thumb for impressions)
 *      data-imgt-surface, data-imgt-src, data-imgt-pos
 *
 *  Numbers for display:  ImgTrack.fmt(52823) -> "52.8k"     ImgTrack.applyCounts(root) formats every [data-imgt-count].
 *  Opt a browser out:    localStorage.setItem('pzg_notrack','1')
 */
(function (W, D) {
  'use strict';
  if (W.ImgTrack) return;

  var N = navigator, L = location;
  var CFG = { endpoint: '/img_track_collect', impMs: 1000, viewMs: 1000, hbMs: 3500, flushMs: 5000, maxQ: 20, idleMs: 60000, ratio: 0.5, dedupMs: 1800000 };
  if (W.IMG_TRACK_CONFIG) for (var ck in W.IMG_TRACK_CONFIG) if (Object.prototype.hasOwnProperty.call(W.IMG_TRACK_CONFIG, ck)) CFG[ck] = W.IMG_TRACK_CONFIG[ck];

  /* ----------------------------------------------------------------------------------------- number format */
  function fmt(n) {
    n = Math.floor(Math.max(0, +n || 0));
    if (n < 1000) return String(n);
    var U = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
    for (var i = 0; i < U.length; i++) {
      var u = U[i][0]; if (n < u) continue;
      var whole = Math.floor(n / u), dec = whole < 10 ? 2 : (whole < 100 ? 1 : 0), p = Math.pow(10, dec);
      var scaled = Math.floor(n * p / u), s = String(Math.floor(scaled / p));
      if (dec) { var f = String(scaled % p); while (f.length < dec) f = '0' + f; f = f.replace(/0+$/, ''); if (f) s += '.' + f; }
      return s + U[i][1];
    }
    return String(n);
  }
  function applyCounts(root) {
    var els = (root || D).querySelectorAll('[data-imgt-count]');
    for (var i = 0; i < els.length; i++) els[i].textContent = fmt(els[i].getAttribute('data-imgt-count'));
  }

  /* ------------------------------------------------------------------------------------------ opt-out / support */
  var off = false;
  try { if (W.localStorage.getItem('pzg_notrack') === '1') off = true; } catch (e) { }
  var NOH = { id: 0, end: function () { } };
  if (off || !('IntersectionObserver' in W) || !W.JSON) {
    W.ImgTrack = { version: '1.0.3', off: true, fmt: fmt, applyCounts: applyCounts, on: function () { }, view: function () { return NOH; }, endView: function () { }, act: function () { }, scan: function () { }, flush: function () { } };
    return;
  }

  /* ---------------------------------------------------------------------------------------------- identity */
  var RX = /^[a-f0-9]{32}$/;
  function rc(n) { var m = D.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; }
  function wc(n, v, sec) { try { D.cookie = n + '=' + encodeURIComponent(v) + '; max-age=' + sec + '; path=/; SameSite=Lax' + (L.protocol === 'https:' ? '; Secure' : ''); } catch (e) { } }
  function ls(k, v) { try { if (v === undefined) return W.localStorage.getItem(k); W.localStorage.setItem(k, v); } catch (e) { return null; } }
  function hex(n) {
    var o = '', i;
    try { var a = new Uint8Array(n / 2); W.crypto.getRandomValues(a); for (i = 0; i < a.length; i++) o += ('0' + a[i].toString(16)).slice(-2); }
    catch (e) { o = ''; for (i = 0; i < n; i++) o += Math.floor(Math.random() * 16).toString(16); }
    return o;
  }
  /* same device id as the page analytics (analytics.js): one visitor, one id */
  var did = rc('pzg_did'); if (!RX.test(did || '')) did = ls('pzg_did'); if (!RX.test(did || '')) did = hex(32);
  wc('pzg_did', did, 31536000); ls('pzg_did', did);

  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { }
  var CTX = { sw: (W.screen && W.screen.width) || 0, sh: (W.screen && W.screen.height) || 0, dpr: W.devicePixelRatio || 1, tz: tz, lang: N.language || '', cores: N.hardwareConcurrency || 0, tp: N.maxTouchPoints || 0 };

  /* quiet bot hints, same codes the page analytics uses */
  var BF = (function () {
    var f = [], k;
    try { if (N.webdriver) f.push('wd'); } catch (e) { }
    try { if (/HeadlessChrome/.test(N.userAgent)) f.push('hl'); } catch (e) { }
    try { if (W.callPhantom || W._phantom || W.__nightmare) f.push('ph'); } catch (e) { }
    try { if (W.__playwright__binding__ || W.__pwInitScripts) f.push('pw'); } catch (e) { }
    try { if (D.documentElement.getAttribute('webdriver') !== null) f.push('sel'); } catch (e) { }
    try { for (k in W) if (/^cdc_|^\$cdc_/.test(k)) { f.push('cdc'); break; } } catch (e) { }
    try { if (!N.languages || !N.languages.length) f.push('nolang'); } catch (e) { }
    try { if (!W.screen || !W.screen.width || !W.innerWidth) f.push('zero'); } catch (e) { }
    return f;
  })();

  /* a trusted (real) input event has been seen on this page */
  var it = 0, lastInput = Date.now();
  function onInput(e) { if (e && e.isTrusted) { it = 1; lastInput = Date.now(); } }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll', 'click'].forEach(function (ev) { W.addEventListener(ev, onInput, { passive: true, capture: true }); });

  function pageVisible() { return D.visibilityState !== 'hidden'; }

  /* page code can listen for COUNTED events (after the 50% / 1 s / de-duplication rules), e.g. to feed personalisation:
       ImgTrack.on('impression', function (e) { e.id, e.e (ent), e.sf (surface), e.sc (source), e.vr ('t'|'m') });
       ImgTrack.on('view', function (e) { ... }) */
  var LIS = {};
  function on(type, fn) { if (typeof fn === 'function') (LIS[type] = LIS[type] || []).push(fn); }
  function emit(type, ev) { var a = LIS[type]; if (a) for (var i = 0; i < a.length; i++) { try { a[i](ev); } catch (e) { } } }

  /* troubleshooting: run  localStorage.setItem('pzg_imgt_debug','1')  in the browser console, reload, and every decision is logged. Remove with removeItem. */
  var DBG = false; try { DBG = W.localStorage.getItem('pzg_imgt_debug') === '1'; } catch (e) { }
  function dbg() { if (DBG && W.console) { var a = ['[imgt]'].concat([].slice.call(arguments)); try { W.console.log.apply(W.console, a); } catch (e) { } } }
  var STAT = { tracked: 0, impressions: 0, views: 0, skipped: 0, sent: 0 };

  /* ------------------------------------------------------------------------------------------------ sending */
  var Q = [], flushTimer = null;
  function send(body, beacon) {
    try {
      if (beacon && N.sendBeacon && N.sendBeacon(CFG.endpoint, new Blob([body], { type: 'text/plain' }))) return;
      W.fetch(CFG.endpoint, { method: 'POST', body: body, keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'text/plain' } }).catch(function () { });
    } catch (e) { }
  }
  function flush(beacon) {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    while (Q.length) {
      var batch = Q.splice(0, 40);
      STAT.sent += batch.length; dbg('send', batch.length, 'events', batch.map(function (b) { return b.t + ':' + b.id + (b.sf ? '@' + b.sf : '') + (b.sc ? '/' + b.sc : ''); }).join(' '));
      send(JSON.stringify({ v: 1, did: did, c: CTX, bf: BF, it: it, ref: D.referrer ? D.referrer.slice(0, 300) : '', q: batch }), beacon);
    }
  }
  function push(ev) {
    Q.push(ev);
    if (Q.length >= CFG.maxQ) flush();
    else if (!flushTimer) flushTimer = setTimeout(flush, CFG.flushMs);
  }

  /* -------------------------------------------------------------------------------------------- context */
  function up(el, attr) { var n = el && el.closest ? el.closest('[' + attr + ']') : null; return n ? n.getAttribute(attr) : null; }
  function ctxOf(el) {
    return {
      ent: up(el, 'data-imgt-ent') || 'img', variant: up(el, 'data-imgt-variant') === 'main' ? 'm' : 't',
      sf: (up(el, 'data-imgt-surface') || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24),
      sc: (up(el, 'data-imgt-src') || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20),
      ps: parseInt(el.getAttribute('data-imgt-pos'), 10)
    };
  }
  function imgOf(el) { return el.tagName === 'IMG' ? el : el.querySelector('img'); }
  function isLoaded(el) {
    var im = imgOf(el);
    if (!im) return true;                                   // background-image thumbnails have no <img>: nothing to wait for
    return !!(im.complete && im.naturalWidth > 0);
  }
  function isSeen(r) { var big = r.rootBounds && r.intersectionRect.height >= 0.5 * r.rootBounds.height; return r.intersectionRatio >= CFG.ratio || !!big; }

  /* A click on a tracked image remembers where it came from (page + lane) for two minutes, so the view on the next page is credited to it. */
  var OKEY = 'imgt_origin';
  function onLinkClick(e) {
    try {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.hasAttribute('data-imgt-noorigin')) return;
      var host = a.closest('[data-imgt-id]'); if (!host) return;
      var id = parseInt(host.getAttribute('data-imgt-id'), 10); if (!(id > 0)) return;
      var c = ctxOf(host);
      if (c.ent === 'profile' || /^(juror|staff|amb)page$/.test(c.ent)) {
        if (e.target.closest('button') || (e.type === 'auxclick' && e.button !== 1)) return;
        act('profile_open', id, { ent: c.ent, surface: c.sf, src: c.sc });
        flush();
      }
      W.localStorage.setItem(OKEY, JSON.stringify({ id: id, e: c.ent, sf: c.sf, sc: c.sc, t: Date.now() }));
    } catch (er) { }
  }
  D.addEventListener('click', onLinkClick, true); D.addEventListener('auxclick', onLinkClick, true);
  function takeOrigin(id, ent) {
    try {
      var o = JSON.parse(W.localStorage.getItem(OKEY) || 'null');
      if (o && o.id === id && o.e === ent && Date.now() - o.t < 120000) { W.localStorage.removeItem(OKEY); return o; }
    } catch (er) { }
    return null;
  }

  /* ------------------------------------------------------------------------ impressions (de-duplicated) */
  var SEEN = {}, SKEY = 'imgt_seen';
  try { SEEN = JSON.parse(W.sessionStorage.getItem(SKEY) || '{}') || {}; } catch (e) { SEEN = {}; }
  function seenRecently(k) { var t = SEEN[k]; return !!t && (Date.now() - t) < CFG.dedupMs; }
  function markSeen(k) {
    SEEN[k] = Date.now();
    var keys = Object.keys(SEEN);
    if (keys.length > 400) { keys.sort(function (a, b) { return SEEN[a] - SEEN[b]; }); for (var i = 0; i < keys.length - 300; i++) delete SEEN[keys[i]]; }
    try { W.sessionStorage.setItem(SKEY, JSON.stringify(SEEN)); } catch (e) { }
  }

  var ST = new WeakMap(), SHOWN = [];       // SHOWN: states currently on screen (so a hidden tab can pause their timers)
  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) { var st = ST.get(entries[i].target); if (st) setSeen(st, isSeen(entries[i])); }
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });

  function setSeen(st, on) {
    st.on = on;
    var i = SHOWN.indexOf(st);
    if (on) { if (i < 0) SHOWN.push(st); arm(st); }
    else { if (i >= 0) SHOWN.splice(i, 1); clearTimeout(st.timer); st.timer = 0; }
  }
  function arm(st) {
    if (st.timer || !st.on || !pageVisible()) return;
    if (!isLoaded(st.el)) {
      if (!st.waiting) { var im = imgOf(st.el); if (im) { st.waiting = true; im.addEventListener('load', function () { st.waiting = false; arm(st); }, { once: true }); } }
      return;
    }
    st.timer = setTimeout(function () { st.timer = 0; fire(st); }, CFG.impMs);
  }
  function fire(st) {
    if (!st.on || !pageVisible() || !isLoaded(st.el) || !st.el.isConnected) return;
    var id = parseInt(st.el.getAttribute('data-imgt-id'), 10); if (!(id > 0)) return;
    var c = ctxOf(st.el), key = c.ent + ':' + id + ':' + c.variant;
    if (seenRecently(key)) { STAT.skipped++; dbg('skip (already counted for this browser in the last 30 min)', key, c.sf); return; }
    markSeen(key); STAT.impressions++;
    var ev = { t: 'i', id: id, e: c.ent, vr: c.variant, sf: c.sf, sc: c.sc };
    if (c.ps >= 0) ev.ps = c.ps;
    push(ev); emit('impression', ev);
  }
  function track(el) {
    if (ST.has(el)) { var o = ST.get(el); if (o.id === el.getAttribute('data-imgt-id')) return; untrack(el); }
    var st = { el: el, id: el.getAttribute('data-imgt-id'), on: false, timer: 0, waiting: false };
    ST.set(el, st); io.observe(el); STAT.tracked++;
  }
  function untrack(el) {
    var st = ST.get(el); if (!st) return;
    clearTimeout(st.timer); io.unobserve(el); ST.delete(el);
    var i = SHOWN.indexOf(st); if (i >= 0) SHOWN.splice(i, 1);
  }

  /* -------------------------------------------------------------------------------------------------- views */
  var VIEWS = [], tickT = null, lastEnd = null, AUTO = new WeakMap(), AVIS = new WeakMap();
  var vio = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) for (var j = 0; j < VIEWS.length; j++) if (VIEWS[j].el === entries[i].target) VIEWS[j].inView = isSeen(entries[i]) || entries[i].intersectionRatio >= 0.4;
  }, { threshold: [0, 0.25, 0.4, 0.5, 0.75, 1] });

  function viewEv(v) { var e = { t: 'v', id: v.id, e: v.ent, vr: 'm', sf: v.sf, sc: v.sc, n: v.nav, vid: v.vid, d: Math.round(v.act) }; if (v.fr) e.fr = v.fr; return e; }
  function sendHb(v) { if (v.act > v.sentAct) { v.sentAct = v.act; push({ t: 'h', id: v.id, e: v.ent, vid: v.vid, d: Math.round(v.act) }); } }

  function startView(o) {
    if (!o || !(+o.id > 0)) return NOH;
    if (String(o.nav || '') === 'deeplink') {                                            // opened by address: credit the page whose photo was clicked
      var og = takeOrigin(+o.id, o.ent || 'img');
      if (og) { o = Object.assign({}, o, { src: og.sc && og.sc.indexOf(og.sf) === 0 ? og.sc : (og.sf + (og.sc ? '_' + og.sc : '')), nav: 'link' }); dbg('view credited to', o.src); }
    }
    var sf = String(o.surface || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
    for (var i = VIEWS.length - 1; i >= 0; i--) if (VIEWS[i].sf === sf && VIEWS[i].id !== +o.id) finishView(VIEWS[i]);      // one main image per surface at a time
    for (var k = 0; k < VIEWS.length; k++) if (VIEWS[k].sf === sf && VIEWS[k].id === +o.id && VIEWS[k].el === (o.el || null)) return VIEWS[k].handle;
    var v = {
      id: +o.id, ent: o.ent || 'img', vid: hex(16), sf: sf, sc: String(o.src || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20),
      nav: String(o.nav || 'open').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 10), fr: +o.from || 0, el: o.el || null,
      act: 0, sentAct: 0, last: Date.now(), lastHb: 0, counted: false, inView: !o.el, loaded: !o.el, auto: !!o.auto, out: 0, done: false
    };
    if (v.el) { v.loaded = isLoaded(v.el); vio.observe(v.el); }
    v.handle = { id: v.id, vid: v.vid, end: function () { finishView(v); } };
    VIEWS.push(v);
    if (!tickT) tickT = setInterval(tick, 500);
    return v.handle;
  }
  function finishView(v) {
    if (v.done) return; v.done = true;
    var i = VIEWS.indexOf(v); if (i >= 0) VIEWS.splice(i, 1);
    if (v.el) { var still = false; for (var j = 0; j < VIEWS.length; j++) if (VIEWS[j].el === v.el) still = true; if (!still) vio.unobserve(v.el); if (v.auto) AUTO.delete(v.el); }
    if (v.counted) { sendHb(v); flush(); }
    lastEnd = { id: v.id, sf: v.sf, t: Date.now() };
    if (!VIEWS.length && tickT) { clearInterval(tickT); tickT = null; }
  }
  function tick() {
    var now = Date.now(), vis = pageVisible();
    for (var i = VIEWS.length - 1; i >= 0; i--) {
      var v = VIEWS[i], dt = Math.min(now - v.last, 1500); v.last = now;
      if (v.el && !v.loaded) v.loaded = isLoaded(v.el);
      if (vis && v.loaded && v.inView && (now - lastInput) < CFG.idleMs) v.act += dt;
      if (!v.counted) { if (v.act >= CFG.viewMs) { v.counted = true; v.lastHb = now; v.sentAct = v.act; var ve = viewEv(v); STAT.views++; dbg('view counted', ve.id, ve.sf, ve.sc, ve.n); push(ve); emit('view', ve); } }
      else if (now - v.lastHb >= CFG.hbMs) { v.lastHb = now; if (v.act > v.sentAct) { sendHb(v); flush(); } }
      if (v.auto && !v.inView) { if (!v.out) v.out = now; else if (now - v.out > 2000) finishView(v); } else v.out = 0;
    }
  }

  /* declarative main images:  <img data-imgt-view="123"> */
  var aio = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) { var el = entries[i].target, on = isSeen(entries[i]) || entries[i].intersectionRatio >= 0.4; AVIS.set(el, on); if (on) autoStart(el); }
  }, { threshold: [0, 0.25, 0.4, 0.5, 0.75, 1] });
  function autoStart(el) {
    var id = parseInt(el.getAttribute('data-imgt-view'), 10), h = AUTO.get(el);
    if (h && h.id === id) return;
    if (h) h.end();
    if (!(id > 0) || !AVIS.get(el)) return;
    var c = ctxOf(el), recent = lastEnd && (Date.now() - lastEnd.t) < 5000 && lastEnd.sf === c.sf && lastEnd.id !== id;
    var nv = el.getAttribute('data-imgt-nav'), src = c.sc, og = null;
    if (!recent && (!nv || nv === 'deeplink') && !c.sc) og = takeOrigin(id, c.ent);
    if (og) { src = og.sc && og.sc.indexOf(og.sf) === 0 ? og.sc : (og.sf + (og.sc ? '_' + og.sc : '')); nv = 'link'; dbg('view credited to', src); }
    var hd = startView({ id: id, ent: c.ent, el: el, surface: c.sf, src: src, nav: nv || (recent ? 'next' : 'open'), from: recent ? lastEnd.id : 0, auto: true });
    AUTO.set(el, hd);
  }
  function autoWatch(el) { if (!el.__imgtAuto) { el.__imgtAuto = 1; aio.observe(el); } else autoStart(el); }
  function autoDrop(el) { var h = AUTO.get(el); if (h) h.end(); AUTO.delete(el); if (el.__imgtAuto) { el.__imgtAuto = 0; aio.unobserve(el); } }

  /* --------------------------------------------------------------------------------------- interactions */
  function act(name, id, o) {
    name = String(name || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 12); id = +id;
    if (!name || !(id > 0)) return; o = o || {};
    push({ t: 'a', a: name, id: id, e: o.ent || 'img', sf: String(o.surface || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24), sc: String(o.src || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) });
  }
  D.addEventListener('click', function (e) {
    if (!e.isTrusted || !e.target || !e.target.closest) return;
    var b = e.target.closest('[data-imgt-act]'); if (!b) return;
    var host = b.closest('[data-imgt-id],[data-imgt-view]'), id = parseInt(b.getAttribute('data-imgt-act-id') || (host && (host.getAttribute('data-imgt-id') || host.getAttribute('data-imgt-view'))), 10);
    if (id > 0) { var c = ctxOf(host || b); act(b.getAttribute('data-imgt-act'), id, { ent: c.ent, surface: c.sf, src: c.sc }); }
  }, true);

  /* ---------------------------------------------------------------------------------- discovery of images */
  function scan(root) {
    root = root || D;
    if (root.nodeType === 1) { if (root.hasAttribute('data-imgt-id')) track(root); if (root.hasAttribute('data-imgt-view')) autoWatch(root); }
    var a = root.querySelectorAll ? root.querySelectorAll('[data-imgt-id]') : [], i;
    for (i = 0; i < a.length; i++) track(a[i]);
    var b = root.querySelectorAll ? root.querySelectorAll('[data-imgt-view]') : [];
    for (i = 0; i < b.length; i++) autoWatch(b[i]);
  }
  function drop(node) {
    if (node.nodeType !== 1) return;
    if (ST.has(node)) untrack(node); if (node.__imgtAuto) autoDrop(node);
    var a = node.querySelectorAll('[data-imgt-id]'), i;
    for (i = 0; i < a.length; i++) untrack(a[i]);
    var b = node.querySelectorAll('[data-imgt-view]');
    for (i = 0; i < b.length; i++) autoDrop(b[i]);
  }
  function boot() {
    scan(D);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'attributes') { var t = m.target; if (t.nodeType === 1) { if (m.attributeName === 'data-imgt-id') { if (t.hasAttribute('data-imgt-id')) track(t); else untrack(t); } else if (m.attributeName === 'data-imgt-view') { if (t.hasAttribute('data-imgt-view')) autoWatch(t); else autoDrop(t); } } continue; }
        var k;
        for (k = 0; k < m.removedNodes.length; k++) if (!m.removedNodes[k].isConnected) drop(m.removedNodes[k]);
        for (k = 0; k < m.addedNodes.length; k++) if (m.addedNodes[k].nodeType === 1) scan(m.addedNodes[k]);
      }
    }).observe(D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-imgt-id', 'data-imgt-view'] });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();

  /* -------------------------------------------------------------------------------- tab hidden / page left */
  function leaving() { for (var i = 0; i < VIEWS.length; i++) if (VIEWS[i].counted) sendHb(VIEWS[i]); flush(true); }
  D.addEventListener('visibilitychange', function () {
    if (!pageVisible()) { for (var i = 0; i < SHOWN.length; i++) { clearTimeout(SHOWN[i].timer); SHOWN[i].timer = 0; } leaving(); }
    else { lastInput = Date.now(); for (var j = 0; j < SHOWN.length; j++) arm(SHOWN[j]); }
  });
  W.addEventListener('pagehide', leaving);

  W.ImgTrack = {
    version: '1.0.3', stats: function () { return STAT; }, did: did, fmt: fmt, applyCounts: applyCounts, on: on,
    view: startView, endView: function (h) { if (h && h.end) h.end(); }, act: act, scan: scan, flush: function () { flush(); }
  };
})(window, document);
