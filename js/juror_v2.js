/* PhotoZone Graphy — Juror profile page behaviour. Config comes from window.PZJ (set by Juror.php). */
(function () {
  'use strict';
  var P = window.PZJ || {};
  var G = P.gallery || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function nf(n) { try { return Number(n).toLocaleString(); } catch (e) { return String(n); } }
  function short(n) { return window.ImgTrack && window.ImgTrack.fmt ? window.ImgTrack.fmt(n) : nf(n); }     // 1258 -> 1.2k

  /* ───────── universal tracking (same endpoint and definitions on every page) ─────────
     view  = item on screen (>=50%) / page opened — once per visitor per 30 min
     click = opened / played / followed          — once per visitor per 24 h        */
  var memo = {};
  try { memo = JSON.parse(sessionStorage.getItem('pzj_seen') || '{}'); } catch (e) { memo = {}; }
  function remembered(key, ttl) {
    var now = Date.now();
    if (memo[key] && now - memo[key] < ttl) return true;
    memo[key] = now;
    try { sessionStorage.setItem('pzj_seen', JSON.stringify(memo)); } catch (e) { /* private mode */ }
    return false;
  }
  var queue = { view: [], click: [] }, qt = null;
  function flush() {
    clearTimeout(qt);
    ['view', 'click'].forEach(function (ev) {
      if (!queue[ev].length) return;
      fetch(P.trackUrl, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: queue[ev], e: ev, s: 'juror_page' }), keepalive: true }).catch(function () { });
      queue[ev] = [];
    });
  }
  function track(t, i, ev) {
    if (!P.track || !t || !i) return;
    if (remembered(ev + ':' + t + ':' + i, ev === 'view' ? 1800000 : 86400000)) return;
    queue[ev].push({ t: t, i: parseInt(i, 10) });
    clearTimeout(qt); qt = setTimeout(flush, 800);
  }
  window.addEventListener('pagehide', flush);
  function counts(pairs) {
    var q = pairs.map(function (p) { return p[0] + ':' + p[1]; }).join(',');
    return fetch(P.trackUrl + '?q=' + encodeURIComponent(q), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (d) { return d.totals || {}; }).catch(function () { return {}; });
  }

  track('juror', P.jurorId, 'view');
  if (P.showViews && $('#pvLine')) {
    counts([['juror', P.jurorId]]).then(function (t) {
      var v = (t['juror:' + P.jurorId] || {}).v || 0;
      if (v > 0) { var n = $('#pvLine'); n.textContent = short(v) + ' profile view' + (v === 1 ? '' : 's'); n.hidden = false; }
    });
  }

  /* gallery thumbnails: lazy-load + count a view when 50% visible */
  var imgIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      var img = $('img[data-src]', e.target);
      if (img) { img.addEventListener('load', function () { img.classList.add('lz'); }, { once: true }); img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
      imgIO.unobserve(e.target);
    });
  }, { rootMargin: '300px' }) : null;
  var viewIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      viewIO.unobserve(e.target);
      track(e.target.getAttribute('data-tt'), e.target.getAttribute('data-ti'), 'view');
    });
  }, { threshold: 0.5 }) : null;
  /* the same photos in the site's image tracker (img_track.js): 'image' = member upload, 'juror_image' = juror gallery */
  function imgEnt(t) { return t === 'image' ? 'img' : (t === 'juror_image' ? 'juror' : ''); }
  $$('.gal-item').forEach(function (n) {
    var ent = imgEnt(n.getAttribute('data-tt'));        // signed-in owners and admins are counted too; the server labels them
    if (ent) { n.setAttribute('data-imgt-ent', ent); n.setAttribute('data-imgt-surface', 'juror'); n.setAttribute('data-imgt-id', n.getAttribute('data-ti')); }
    if (imgIO) imgIO.observe(n); else { var im = $('img[data-src]', n); if (im) { im.src = im.getAttribute('data-src'); im.classList.add('lz'); } }
    if (viewIO) viewIO.observe(n);
  });

  /* clicks on links / certificates / videos */
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-ct]');
    if (c) track(c.getAttribute('data-ct'), c.getAttribute('data-ci'), 'click');
  });

  /* count-up numbers */
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var n = e.target, target = +n.getAttribute('data-count'), suf = n.getAttribute('data-suf') || '';
        if (!target) return;
        var cur = 0, step = target / 50;
        var t = setInterval(function () { cur += step; if (cur >= target) { n.textContent = target + suf; clearInterval(t); } else n.textContent = Math.floor(cur) + suf; }, 22);
      });
    }, { threshold: 0.5 });
    $$('.jnum').forEach(function (n) { if (+n.getAttribute('data-count')) { n.textContent = '0' + (n.getAttribute('data-suf') || ''); cio.observe(n); } });
  }

  /* more awards */
  var awBtn = $('#awMore');
  if (awBtn) awBtn.addEventListener('click', function () { $$('.jaward[data-more]').forEach(function (a) { a.hidden = false; }); awBtn.parentNode.removeChild(awBtn); });

  /* video modal */
  var vm = $('#jvid'), vf = $('#jvidFrame'), vlast = null;
  function openVid(url, trigger) {
    vlast = trigger; vf.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1'; vm.hidden = false; document.documentElement.classList.add('jv-open'); $('#jvidClose').focus();
  }
  function closeVid() { vf.src = 'about:blank'; vm.hidden = true; document.documentElement.classList.remove('jv-open'); if (vlast && vlast.focus) vlast.focus(); }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-video]'); if (b) openVid(b.getAttribute('data-video'), b); });
  if (vm) { $('#jvidClose').addEventListener('click', closeVid); vm.addEventListener('click', function (e) { if (e.target === vm) closeVid(); }); }

  /* ───────── photograph viewer ───────── */
  var jv = $('#jv');
  if (jv) {
    var jvImg = $('#jvImg'), jvInfo = $('#jvInfo'), jvPrev = $('#jvPrev'), jvNext = $('#jvNext');
    var V = { list: [], i: 0, tok: 0, last: null };

    function photoLink(it) { return location.origin + location.pathname + '?photo=' + encodeURIComponent(it.k); }
    function row(dl, k, v) { if (!v) return; var d = el('div'); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', v)); dl.appendChild(d); }
    function renderInfo(it) {
      jvInfo.textContent = '';
      jvInfo.appendChild(el('h2', '', it.ti || 'Photograph'));
      var person = el('div', 'jv-person'), who = el('div');
      if (P.avatar) { var av = el('img'); av.src = P.avatar; av.alt = ''; person.appendChild(av); }
      who.appendChild(el('b', '', P.name || '')); who.appendChild(el('small', '', P.role || '')); person.appendChild(who);
      jvInfo.appendChild(person);
      if (it.su) jvInfo.appendChild(el('p', 'jv-sum', it.su));
      if (it.vi) jvInfo.appendChild(el('p', 'jv-desc', it.vi));
      if (it.sj) {
        var ul = el('ul', 'chips');
        it.sj.split(',').forEach(function (s) { s = s.trim(); if (s) ul.appendChild(el('li', '', s)); });
        if (ul.children.length) jvInfo.appendChild(ul);
      }
      var dl = el('dl');
      row(dl, 'Mood', it.mo); row(dl, 'Time of day', it.tm); row(dl, 'Composition', it.co); row(dl, 'Colours', it.cl);
      row(dl, 'Camera', it.cam); row(dl, 'Lens', it.ln); row(dl, 'Settings', it.st); row(dl, 'Location', it.lo);
      row(dl, 'Photographed', it.cap); row(dl, 'Added', it.up);
      if (dl.children.length) jvInfo.appendChild(dl);
      if (P.showViews && it.t && it.i) {
        var vw = el('p', 'jv-views'); jvInfo.appendChild(vw);
        var key = it.t + ':' + it.i, tok = V.tok;
        counts([[it.t, it.i]]).then(function (t) {
          if (tok !== V.tok) return;
          var r = t[key] || { v: 0, c: 0 };
          vw.textContent = short(r.v) + ' view' + (r.v === 1 ? '' : 's') + ' · ' + short(r.c) + ' open' + (r.c === 1 ? '' : 's');
        });
      }
      if (it.wm === 1) jvInfo.appendChild(el('p', 'jv-wm', 'Watermark' + (it.ws ? ': ' + it.ws : '') + ' (the photographer\u2019s choice). The grid thumbnail is unmarked.'));
      var acts = el('div', 'jv-acts');
      var a = el('a', 'btn ghost sm', 'Open full size'); a.href = it.u; a.target = '_blank'; a.rel = 'noopener'; acts.appendChild(a);
      if (it.k) {
        var cp = el('button', 'btn ghost sm', 'Copy link'); cp.type = 'button';
        cp.addEventListener('click', function () {
          var url = photoLink(it);
          if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { cp.textContent = 'Link copied'; }, function () { });
        });
        acts.appendChild(cp);
        if (navigator.share) {
          var sh = el('button', 'btn ghost sm', 'Share'); sh.type = 'button';
          sh.addEventListener('click', function () { navigator.share({ title: (it.ti || 'Photograph') + ' | ' + (P.name || ''), url: photoLink(it) }).then(function () { }, function () { }); });
          acts.appendChild(sh);
        }
      }
      jvInfo.appendChild(acts);
    }
    /* The viewer never shows the clean grid thumbnail as if it were the photo: it shows a blurred placeholder with a spinner
       until the FULL (watermarked, if chosen) image has loaded, then reveals it. Full images are warmed up on hover/touch and
       the neighbouring photos are preloaded, so opening one is normally instant. */
    var warm = {};
    function preload(u) { if (!u || warm[u]) return warm[u]; var im = new Image(); im.decoding = 'async'; warm[u] = new Promise(function (res) { im.onload = function () { res(true); }; im.onerror = function () { res(false); }; }); im.src = u; return warm[u]; }
    var stage = $('.jv-stage');
    var jvCount = el('span', 'jv-count'); stage.appendChild(jvCount);
    function show(how) {
      var it = V.list[V.i], tok = ++V.tok;
      jvCount.textContent = V.list.length > 1 ? (V.i + 1) + ' of ' + V.list.length : '';
      jvImg.classList.remove('rdy');
      jvImg.removeAttribute('src');
      jvImg.alt = it.a || '';
      stage.style.setProperty('--ph', it.th ? 'url("' + it.th.replace(/"/g, '%22') + '")' : 'none');
      jv.classList.add('loading');
      preload(it.u).then(function (ok) {
        if (tok !== V.tok) return;
        jvImg.src = ok ? it.u : (it.th || it.u);
        var done = function () { if (tok !== V.tok) return; jvImg.classList.add('rdy'); jv.classList.remove('loading'); };
        if (jvImg.decode) jvImg.decode().then(done, done); else done();
      });
      if (V.list.length > 1) { var nx = V.list[(V.i + 1) % V.list.length], pv = V.list[(V.i - 1 + V.list.length) % V.list.length]; if (nx && nx.u) preload(nx.u); if (pv && pv.u) preload(pv.u); }
      var multi = V.list.length > 1;
      jvPrev.hidden = jvNext.hidden = !multi;
      jv.classList.toggle('single', !!it.single);
      if (!it.single) renderInfo(it);
      if (it.k) { try { history.replaceState(null, '', photoLink(it)); } catch (e) { } }
      if (it.t && it.i) track(it.t, it.i, 'click');
      if (V.seen) { V.seen.end(); V.seen = null; }
      if (window.ImgTrack && imgEnt(it.t) && it.i) V.seen = window.ImgTrack.view({ id: it.i, ent: imgEnt(it.t), el: jvImg, surface: 'juror', src: 'viewer', nav: how || 'open' });
    }
    function openV(list, i, trigger, how) {
      V.list = list; V.i = i; V.last = trigger || document.activeElement;
      jv.hidden = false; document.documentElement.classList.add('jv-open');
      requestAnimationFrame(function () { jv.classList.add('op'); });
      show(how); $('#jvClose').focus();
    }
    function closeV() {
      if (V.seen) { V.seen.end(); V.seen = null; }
      jv.classList.remove('op'); jv.hidden = true; document.documentElement.classList.remove('jv-open'); jvImg.removeAttribute('src');
      var here = new URL(location.href);
      if (here.searchParams.has('photo')) { here.searchParams.delete('photo'); here.hash = ''; try { history.replaceState(null, '', here.toString()); } catch (e) { } }
      if (location.hash.indexOf('#photo-') === 0) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
      if (V.last && V.last.focus) V.last.focus();
    }
    function nav(d) { V.i = (V.i + d + V.list.length) % V.list.length; show(d > 0 ? 'next' : 'prev'); }

    $('#jvClose').addEventListener('click', closeV);
    jvPrev.addEventListener('click', function () { nav(-1); });
    jvNext.addEventListener('click', function () { nav(1); });
    jv.addEventListener('click', function (e) { if (e.target === jv) closeV(); });
    jvImg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var sx = null;
    jv.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    jv.addEventListener('touchend', function (e) {
      if (sx === null || V.list.length < 2) return;
      var d = sx - e.changedTouches[0].clientX; sx = null;
      if (Math.abs(d) > 56) nav(d > 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (!jv.hidden) {
        if (e.key === 'Escape') closeV();
        else if (e.key === 'ArrowLeft' && V.list.length > 1) nav(-1);
        else if (e.key === 'ArrowRight' && V.list.length > 1) nav(1);
      } else if (vm && !vm.hidden && e.key === 'Escape') closeVid();
    });

    $$('.gal-item').forEach(function (n) {
      function go() { openV(G, +n.getAttribute('data-idx'), n); }
      n.addEventListener('click', go);
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    $$('.jaward-cert').forEach(function (b) {
      b.addEventListener('click', function () { openV([{ u: b.getAttribute('data-cert'), a: b.getAttribute('data-alt'), single: true }], 0, b); });
    });
    /* a shared link or a search result: ?photo=jg12 (older links use #photo-jg12) */
    var key = new URL(location.href).searchParams.get('photo') || (location.hash.indexOf('#photo-') === 0 ? location.hash.slice(7) : '');
    if (key) {
      for (var gi = 0; gi < G.length; gi++) if (G[gi].k === key) { openV(G, gi, null, 'deeplink'); break; }
    }
  }

  /* section jump menu (same behaviour as the homepage) */
  (function () {
    var nav = $('#jump'), btn = $('#jumpBtn'), list = $('#jumpList'), secs = $$('[data-nav]');
    if (!nav || secs.length < 3) return;
    list.innerHTML = secs.map(function (s) { return '<li><a href="#' + s.id + '" data-id="' + s.id + '">' + s.getAttribute('data-nav').replace(/</g, '&lt;') + '</a></li>'; }).join('');
    function close() { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function () { var o = list.hidden; list.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    list.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) close(); });
    var tick = false;
    function onScroll() {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false; nav.hidden = window.scrollY < 500;
        var cur = null, mid = window.innerHeight * 0.4;
        secs.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) cur = s.id; });
        $$('a', list).forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-id') === cur); });
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  })();
})();
