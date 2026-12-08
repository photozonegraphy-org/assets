/**
 * merit_contest.js: engine for /merit-list/{contest}. Needs merit_shared.js (loaded first).
 *
 * LOADING STRATEGY
 *   1. Page HTML (cached) with the first 9 photos eager, the rest lazy.
 *   2. After load, the modal data for the cards on/near the screen is fetched in the background,
 *      SIX entries per request (merit_batch_ajax), one request at a time. The initial 9 become a batch
 *      of 6 and a batch of 3; after that every 6 cards that scroll into range form one batch.
 *   3. A click therefore opens from memory. If a card was not prefetched yet, it is fetched at once.
 *   4. Recommendation rows (the heavy part) load after the modal is already visible.
 *   5. Counters come with each batch (live), and the view itself is recorded without blocking anything.
 *
 * WATERMARK
 *   The modal never shows a bare photo: the instant it opens, the preview is covered by an overlay that is
 *   drawn exactly where the baked-in watermark will be (same size rule as the upload pipeline). When the
 *   full watermarked image has decoded, it replaces the preview in one frame and the overlay is removed.
 *
 * STALE-IMAGE SAFETY
 *   Every open builds a brand-new frame + <img>; every async result is checked against a token; closing
 *   empties the stage. A previous photo can never be reused.
 */
(function () {
  'use strict';
  var M = window.PZGMerit, CFG = window.MERIT_CFG || {};
  var ov = document.getElementById('mmOverlay');
  if (!M || !ov) return;

  var $ = function (i) { return document.getElementById(i); };
  var stage = $('mmStageIn'), body = $('mmBody'), bPrev = $('mmPrev'), bNext = $('mmNext'), bExp = $('mmExpand') || document.createElement('span'), cnt = $('mmCount'), bClose = $('mmClose');
  var BASE_TITLE = document.title, token = 0, cur = null, isOpen = false, lastFocus = null;
  var store = {}, sug = {}, inflight = {}, statsMap = {};
  var SKEL = '<div class="mm-skel mm-skel-title"></div><div class="mm-skel mm-skel-line"></div><div class="mm-skel mm-skel-line short"></div><div class="mm-skel mm-skel-block"></div>';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var keyOf = function (t, i) { return (t === 'honor' ? 'h' : 'e') + i; };
  var idle = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 1500 }); } : function (f) { setTimeout(f, 120); };

  /* logo used by the watermark overlay (same file the pipeline bakes in) */
  var LOGO = 'https://img.photozonegraphy.com/assets/light_logo.png', logoRatio = 0.35;
  (function () { var i = new Image(); i.onload = function () { if (i.naturalWidth) logoRatio = i.naturalHeight / i.naturalWidth; }; i.src = LOGO; })();

  /* ═════════ data: batched prefetch ═════════ */
  function fetchBatch(keys) {
    keys = keys.filter(function (k) { return !store[k] && !inflight[k]; });
    if (!keys.length) return null;
    var p = M.get('merit_batch_ajax', 'keys=' + encodeURIComponent(keys.join(','))).then(function (j) {
      if (j && j.items) Object.keys(j.items).forEach(function (k) { store[k] = j.items[k]; });
      if (j && j.stats) { Object.keys(j.stats).forEach(function (k) { statsMap[k] = j.stats[k]; }); M.applyStatsMap(j.stats); }
    }).then(function () { keys.forEach(function (k) { delete inflight[k]; }); });
    keys.forEach(function (k) { inflight[k] = p; });
    return p;
  }
  function ensure(k) {
    if (store[k]) return Promise.resolve(store[k]);
    var p = inflight[k] || fetchBatch([k]);
    return Promise.resolve(p).then(function () { return store[k] || null; });
  }

  var queue = [], queued = {}, busy = false, tmr = null;
  var slow = navigator.connection && (navigator.connection.saveData || /(^|-)2g/.test(navigator.connection.effectiveType || ''));
  function pump(force) {
    if (busy || !queue.length) return;
    if (queue.length < 6 && !force) { clearTimeout(tmr); tmr = setTimeout(function () { pump(true); }, 800); return; }
    clearTimeout(tmr);
    var batch = queue.splice(0, 6).filter(function (k) { return !store[k] && !inflight[k]; });
    if (!batch.length) { pump(true); return; }
    busy = true;
    Promise.resolve(fetchBatch(batch)).then(function () { busy = false; idle(function () { pump(false); }); });
  }
  function startPrefetch() {
    if (slow || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var k = e.target.getAttribute('data-k');
        if (k && !queued[k]) { queued[k] = 1; queue.push(k); }
      });
      pump(false);
    }, { rootMargin: '700px 0px' });
    document.querySelectorAll('.mc-card').forEach(function (c) { io.observe(c); });
  }
  if (document.readyState === 'complete') idle(startPrefetch);
  else window.addEventListener('load', function () { setTimeout(function () { idle(startPrefetch); }, 150); });

  /* desktop hover intent: warm this entry's data and its full image */
  var hoverT = null;
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || slow) return;
    var c = e.target.closest && e.target.closest('.mc-card');
    if (!c || (e.relatedTarget && c.contains(e.relatedTarget))) return;
    var k = c.getAttribute('data-k');
    ensure(k);
    clearTimeout(hoverT);
    hoverT = setTimeout(function () { if (store[k] && store[k].image_url) { var im = new Image(); im.decoding = 'async'; im.src = store[k].image_url; } }, 220);
  });
  document.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest('.mc-card'); if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) clearTimeout(hoverT); });


  /* grid photos with no stored size take their real shape from the picture itself, so nothing is stretched or cropped by a wrong guess */
  document.addEventListener('load', function (e) {
    var im = e.target; if (!im || im.tagName !== 'IMG' || !im.closest) return;
    var c = im.closest('.mc-card'); if (!c || !im.naturalWidth) return;
    if (+c.getAttribute('data-w') && +c.getAttribute('data-h')) return;
    c.style.setProperty('--r', Math.max(0.55, Math.min(2.4, im.naturalWidth / im.naturalHeight)).toFixed(3));
    if (window.__mcJust) window.__mcJust();
  }, true);


  /* ═════════ justified rows ═════════
     Photos keep their real shape; the rows are chosen so every row has nearly the same height. Three landscapes share one row,
     four or five fit one row when they can, and a lone photo is never left behind a full row. Runs again on resize and search. */
  (function () {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('.mc-just')), raf = 0;
    if (!boxes.length) return;
    function ratioOf(c) { var r = parseFloat(c.style.getPropertyValue('--r')); return r > 0 ? r : 1.5; }
    function layout(box) {
      var cards = Array.prototype.filter.call(box.children, function (c) { return c.classList.contains('mc-card') && !c.classList.contains('mc-hide'); });
      var W = Math.floor(box.getBoundingClientRect().width * 100) / 100 - 1, n = cards.length; if (!(W > 50) || !n) return;
      var gap = parseFloat(getComputedStyle(box).columnGap) || 18;
      var T = W < 760 ? Math.max(150, W * 0.52) : Math.min(340, Math.max(220, W * 0.21));
      var r = cards.map(ratioOf), pre = [0]; r.forEach(function (x, i) { pre[i + 1] = pre[i] + x; });
      var best = [0], from = [0];
      for (var j = 1; j <= n; j++) {
        best[j] = Infinity;
        for (var i = Math.max(0, j - 7); i < j; i++) {
          var k = j - i, sum = pre[j] - pre[i], h = (W - gap * (k - 1)) / sum, cost;
          if (j === n && h > T) {                       // last row: may stay short instead of stretching
            var he = Math.min(h, T * 1.6), fill = Math.min(1, (sum * he + gap * (k - 1)) / W);
            cost = Math.pow(he - T, 2) + Math.pow((1 - fill) * T * 0.7, 2);
          } else cost = Math.pow(h - T, 2) * (h < T ? 1.25 : 1);
          if (best[i] + cost < best[j]) { best[j] = best[i] + cost; from[j] = i; }
        }
      }
      var rows = [], e = n; while (e > 0) { rows.unshift([from[e], e]); e = from[e]; }
      rows.forEach(function (row, ri) {
        var i = row[0], j = row[1], k = j - i, sum = pre[j] - pre[i], h = (W - gap * (k - 1)) / sum;
        if (ri === rows.length - 1 && h > T) h = Math.min(h, T * 1.6);
        for (var x = i; x < j; x++) {
          var w = Math.floor(r[x] * h * 100) / 100 - 0.02;
          cards[x].style.flex = '0 0 ' + w + 'px'; cards[x].style.width = w + 'px';
        }
      });
      box.classList.add('is-j');
    }
    function run() { raf = 0; boxes.forEach(layout); }
    function schedule() { if (!raf) raf = requestAnimationFrame(run); }
    run();
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(schedule); boxes.forEach(function (b) { ro.observe(b); }); }
    else window.addEventListener('resize', schedule);
    if ('MutationObserver' in window) { var mo = new MutationObserver(schedule); boxes.forEach(function (b) { mo.observe(b, { attributes: true, attributeFilter: ['class'], subtree: true }); }); }
    window.addEventListener('load', schedule);
    window.__mcJust = schedule;
  })();

  /* ═════════ stage: preview + instant watermark overlay ═════════ */
  function wmVars(w, h, ar) {   // same formula as merit_image_pipeline.js applyWatermark()
    if (!(w && h)) { w = ar >= 1 ? 2400 : Math.round(2400 * ar); h = Math.round(w / ar); }
    var base = Math.sqrt(w * h), m = Math.max(10, Math.round(base * 0.025));
    var lw = Math.min(Math.round(w * 0.40), Math.max(Math.round(w * 0.11), Math.round(base * 0.20)));
    var fs = Math.max(12, Math.round(lw * 0.17)), cw = Math.min(Math.round(w * 0.7), Math.round(base * 0.38));
    return '--lw:' + (lw / w) + ';--m:' + (m / w) + ';--fs:' + (fs / w) + ';--gap:' + (lw * logoRatio * 0.28 / w) + ';--cw:' + (cw / w);
  }
  function wmText(o) { return '@' + (o.name || '') + (o.year ? ' \u00B7 ' + o.year : ''); }
  function buildStage(o) {
    var ar = (o.w && o.h) ? o.w / o.h : 1.5;
    stage.innerHTML = '<div class="mm-frame" style="--ar:' + ar + '">' +
      '<img class="mm-photo" alt="" draggable="false" decoding="async">' +
      // pictures with the gallery watermark need no drawn cover: the preview shows until the full picture is ready
      (o.gal ? '' : '<div class="mm-wm" style="' + wmVars(o.w, o.h, ar) + '" aria-hidden="true"><img class="mm-wm-c" src="' + LOGO + '" alt="" draggable="false"><div class="mm-wm-in"><img src="' + LOGO + '" alt="" draggable="false"><span>' + esc(wmText(o)) + '</span></div></div>') + '</div>';
    var frame = stage.firstChild, img = frame.querySelector('.mm-photo');
    if (!(o.w && o.h)) img.onload = function () { if (img.naturalWidth && !frame.classList.contains('is-full')) frame.style.setProperty('--ar', img.naturalWidth / img.naturalHeight); };
    if (o.src) img.src = o.src;
  }
  function refineWatermark(wm) {   // authoritative values from the server payload
    var frame = stage.firstChild; if (!frame || !wm) return;
    var ar = (wm.w && wm.h) ? wm.w / wm.h : null;
    if (ar) frame.style.setProperty('--ar', ar);
    var box = frame.querySelector('.mm-wm');
    if (box && wm.gal) box.remove();
    else if (box) { box.setAttribute('style', wmVars(wm.w, wm.h, ar || 1.5)); var sp = box.querySelector('span'); if (sp) sp.textContent = wmText(wm); }
  }

  /* ═════════ modal ═════════ */
  function visibleCards() { return Array.prototype.filter.call(document.querySelectorAll('.mc-card'), function (c) { return c.offsetParent !== null; }); }
  function idxOf(list) { if (!cur) return -1; for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-k') === cur.key) return i; return -1; }
  function metaOf(el) { return { src: el.getAttribute('data-preview') || (el.querySelector('img') && (el.querySelector('img').currentSrc || el.querySelector('img').src)) || '', name: el.getAttribute('data-wm-name') || '', year: el.getAttribute('data-wm-year') || '', w: +el.getAttribute('data-w') || 0, h: +el.getAttribute('data-h') || 0, gal: el.getAttribute('data-wm-gal') === '1' }; }
  function updateNav() {
    var list = visibleCards(), i = idxOf(list), show = i >= 0;
    bPrev.style.display = bNext.style.display = show ? 'flex' : 'none';
    cnt.textContent = show ? (i + 1) + ' of ' + list.length : '';
    if (show) {
      bPrev.disabled = i === 0; bNext.disabled = i === list.length - 1;
      [list[i - 1], list[i + 1]].forEach(function (c) { if (c) ensure(c.getAttribute('data-k')); });   // neighbours are instant
    }
  }
  function step(d) {
    var list = visibleCards(), i = idxOf(list) + d;
    if (i < 0 || i >= list.length) return;
    var c = list[i];
    openEntry(c.getAttribute('data-entry-type'), c.getAttribute('data-entry-id'), c.getAttribute('data-entry-url'), metaOf(c), 'replace');
  }

  function putSuggestions(my) {
    if (my !== token || !cur || !sug[cur.key]) return;
    var slot = body.querySelector('[data-sug]');
    if (!slot || slot.getAttribute('data-done')) return;
    slot.setAttribute('data-done', '1'); slot.innerHTML = sug[cur.key];
    M.loadGeo(cur.type, cur.id, slot.querySelector('[data-geo-mount]'));
  }
  function loadSuggestions(type, id, k, my) {
    if (sug[k]) { putSuggestions(my); return; }
    M.get('merit_entry_ajax', 'part=suggest&type=' + encodeURIComponent(type) + '&id=' + encodeURIComponent(id)).then(function (j) {
      if (j && j.suggest_html) { sug[k] = j.suggest_html; putSuggestions(my); }
    });
  }

  function fill(data, my) {
    if (my !== token) return;
    document.title = data.page_title;
    var frame = stage.firstChild, photo = frame && frame.querySelector('.mm-photo');
    if (!photo) return;
    refineWatermark(data.wm);
    photo.alt = data.alt_text;
    /* image analytics: img_track.js counts the open and the viewing time, and ends it when the stage is cleared */
    photo.setAttribute('data-imgt-ent', data.type === 'honor' ? 'honor' : 'merit');
    photo.setAttribute('data-imgt-surface', 'merit_modal');
    photo.setAttribute('data-imgt-view', data.id);
    
    bExp.setAttribute('data-fullview', data.image_url); bExp.setAttribute('data-alt', data.alt_text);
    if (!photo.getAttribute('src')) photo.src = data.image_url_preview || data.image_url;

    body.innerHTML = data.body_html + '<div data-sug></div>';
    body.scrollTop = 0;
    M.applyStats(statsMap[cur.key] || data.stats, body);
    try { var cmH = body.querySelector('[data-pzc]'); if (cmH && window.PZGComments) PZGComments.mount(cmH, { type: data.type === 'honor' ? 'honor' : 'merit', id: data.id, lazy: true, modal: true }); } catch (e) { }
    putSuggestions(my);

    // swap in the baked-in watermarked photo only once it has decoded: one frame, no gap, no flash
    var full = data.image_url;
    if (!full || photo.src === full) { frame.classList.add('is-full'); }
    else {
      var pre = new Image(); pre.decoding = 'async'; pre.src = full;
      var swap = function () { if (my !== token || stage.firstChild !== frame) return; photo.src = full; frame.classList.add('is-full'); };
      (pre.decode ? pre.decode() : new Promise(function (res) { pre.onload = res; })).then(swap, swap);
    }
    M.setCtx({ type: data.type, id: data.id, url: 'https://photozonegraphy.com' + data.url, title: data.page_title });
    M.recordView(data.type, data.id, 'modal', body);
  }

  function openEntry(type, id, url, meta, mode) {
    var my = ++token, k = keyOf(type, id);
    cur = { type: type, id: String(id), url: url, key: k };
    if (!isOpen) { lastFocus = document.activeElement; M.hideChat(); }
    isOpen = true;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    bExp.removeAttribute('data-fullview');
    buildStage(meta || {});
    body.innerHTML = SKEL; body.scrollTop = 0;
    updateNav();

    var st = { mm: 1, t: type, i: id, u: url };
    if (mode === 'push' && !(history.state && history.state.mm)) history.pushState(st, '', url);
    else if (mode !== 'none') history.replaceState(st, '', url);

    ensure(k).then(function (data) {
      if (my !== token) return;
      if (!data) { body.innerHTML = '<p class="mm-err">Could not load this entry. Check your connection and try again.</p>'; return; }
      fill(data, my);
    });
    loadSuggestions(type, id, k, my);
    if (bClose && mode !== 'none') { try { bClose.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openFromCard(c, mode) { openEntry(c.getAttribute('data-entry-type'), c.getAttribute('data-entry-id'), c.getAttribute('data-entry-url'), metaOf(c), mode); }

  function hide() {
    token++; isOpen = false; cur = null;
    ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    document.title = BASE_TITLE; M.showChat();
    setTimeout(function () { if (!isOpen) { stage.innerHTML = ''; body.innerHTML = ''; } }, 220);   // nothing can be left over
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    lastFocus = null;
  }
  function closeModal() {
    if (history.state && history.state.mm) { history.back(); setTimeout(function () { if (isOpen) hide(); }, 350); }
    else hide();
  }

  document.addEventListener('click', function (e) {
    if (ov.contains(e.target)) {
      var s = e.target.closest('[data-suggest-nav]');
      if (s && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
        e.preventDefault();
        var im = s.querySelector('img');
        openEntry(s.getAttribute('data-type'), s.getAttribute('data-id'), s.getAttribute('data-url'),
          { src: im ? (im.currentSrc || im.src) : '', name: s.getAttribute('data-wm-name') || '', year: s.getAttribute('data-wm-year') || '', w: +s.getAttribute('data-w') || 0, h: +s.getAttribute('data-h') || 0, gal: s.getAttribute('data-wm-gal') === '1' }, 'replace');
      }
      return;
    }
    var c = e.target.closest('.mc-card');
    if (c && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) { e.preventDefault(); openFromCard(c, 'push'); }
  });
  bClose.addEventListener('click', closeModal);
  ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
  bPrev.addEventListener('click', function () { step(-1); });
  bNext.addEventListener('click', function () { step(1); });
  document.addEventListener('keydown', function (e) {
    if (!isOpen || document.querySelector('.fv:not([hidden])')) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
  window.addEventListener('popstate', function (e) {
    if (e.state && e.state.mm) {
      var c = document.querySelector('.mc-card[data-k="' + keyOf(e.state.t, e.state.i) + '"]');
      openEntry(e.state.t, e.state.i, e.state.u, c ? metaOf(c) : {}, 'none');
    } else if (isOpen) hide();
  });
  (function legacyHash() {
    var m = location.hash.match(/^#entry-(h?\d+)$/); if (!m) return;
    var t = m[1][0] === 'h' ? 'honor' : 'entry', id = m[1].replace('h', '');
    var c = document.querySelector('.mc-card[data-k="' + keyOf(t, id) + '"]');
    openEntry(t, id, c ? c.getAttribute('data-entry-url') : location.pathname, c ? metaOf(c) : {}, 'replace');
  })();

  /* ═════════ category tabs ═════════ */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.mc-tab'));
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var el = document.getElementById(t.getAttribute('data-target')); if (!el) return;
      tabs.forEach(function (x) { x.classList.toggle('act', x === t); });
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  if ('IntersectionObserver' in window) {
    var tio = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id.indexOf('honors') === 0 ? 'honors' : en.target.id;
        tabs.forEach(function (t) {
          var on = t.getAttribute('data-target') === id; t.classList.toggle('act', on);
          if (on && t.scrollIntoView) { var bar = t.parentNode; bar.scrollLeft = t.offsetLeft - bar.clientWidth / 2 + t.clientWidth / 2; }
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.mc-category').forEach(function (c) { tio.observe(c); });
  }

  /* ═════════ search: static index file, filtered in the browser ═════════ */
  var inp = $('mcSearch'), clr = $('mcClear'), cntEl = $('mcCount'), emp = $('mcEmpty');
  if (inp) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.mc-card'));
    var sects = Array.prototype.slice.call(document.querySelectorAll('.mc-category'));
    var idx = null, loading = false, waiting = null, timer;
    var W = { n: 10, t: 7, c: 6, cat: 5, r: 5, g: 5, l: 4, m: 3, x: 1 };
    var norm = function (s) { return (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var domIndex = function () { idx = {}; cards.forEach(function (c) { idx[c.getAttribute('data-k')] = { n: norm(c.textContent) }; }); };
    var load = function (cb) {
      if (idx) return cb();
      waiting = cb; if (loading) return; loading = true;
      fetch(CFG.searchUrl).then(function (r) { return r.json(); }).then(function (rows) {
        idx = {};
        rows.forEach(function (r) { idx[r.k] = { n: norm(r.n), t: norm(r.t), c: norm(r.c), cat: norm(r.cat), r: norm(r.r), g: norm(r.g), l: norm(r.l), m: norm(r.m), x: norm(r.x) }; });
      }).catch(domIndex).then(function () { loading = false; if (!idx) domIndex(); if (waiting) waiting(); });
    };
    var score = function (e, toks) {
      var total = 0;
      for (var i = 0; i < toks.length; i++) {
        var best = 0;
        for (var f in e) if (e[f] && e[f].indexOf(toks[i]) !== -1 && (W[f] || 1) > best) best = W[f] || 1;
        if (!best) return 0; total += best;
      }
      return total;
    };
    var run = function () {
      var q = norm(inp.value).trim(), toks = q ? q.split(/\s+/) : [];
      clr.classList.toggle('show', !!q);
      try { var u = new URL(location.href); if (q) u.searchParams.set('q', inp.value.trim()); else u.searchParams.delete('q'); history.replaceState(history.state, '', u); } catch (e) {}
      if (!toks.length) { cards.forEach(function (c) { c.classList.remove('mc-hide'); }); sects.forEach(function (s) { s.classList.remove('mc-hide'); }); cntEl.textContent = ''; emp.hidden = true; return; }
      var n = 0;
      cards.forEach(function (c) { var e = idx[c.getAttribute('data-k')], ok = e && score(e, toks) > 0; c.classList.toggle('mc-hide', !ok); if (ok) n++; });
      sects.forEach(function (s) { s.classList.toggle('mc-hide', !s.querySelector('.mc-card:not(.mc-hide)')); });
      cntEl.textContent = n + (n === 1 ? ' result' : ' results'); emp.hidden = n > 0;
    };
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { load(run); }, 110); });
    inp.addEventListener('focus', function () { load(function () {}); }, { once: true });
    clr.addEventListener('click', function () { inp.value = ''; run(); inp.focus(); });
    $('mcReset').addEventListener('click', function () { inp.value = ''; run(); inp.focus(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !isOpen && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); inp.focus(); }
    });
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0) { inp.value = q0; load(run); }
  }
})();
