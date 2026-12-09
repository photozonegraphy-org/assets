(function () {
  'use strict';

  var EP = { feed: '/home_feed', track: '/home_track', legacy: '/curated_modal_api?action=log_impressions' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rand = function () { return Math.random().toString(36).slice(2, 10); };

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-login]');
    if (!b) return;
    e.preventDefault();
    if (window.PZGLoginNudge && typeof window.PZGLoginNudge.show === 'function') window.PZGLoginNudge.show('home');
    else if (window.PZGAuth) window.PZGAuth.require('home'); else window.location.href = '/auth/login';
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-yt]');
    if (!b) return;
    var id = b.getAttribute('data-yt');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1';
    f.title = b.getAttribute('data-title') || 'Video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    var frame = b.closest('.vid-frame');
    frame.innerHTML = '';
    frame.appendChild(f);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-video]');
    if (!b) return;
    var u = b.getAttribute('data-video');
    if (!/^https:\/\//.test(u)) return;
    var v = document.createElement('video');
    v.src = u; v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('title', b.getAttribute('data-title') || 'Video');
    var frame = b.closest('.vid-frame');
    frame.innerHTML = '';
    frame.appendChild(v);
  });

  /* billing toggles: the plans block and the add-ons block each keep their own state */
  $$('[data-pricing]').forEach(function (box) {
    var btns = $$('[data-bill]', box), prices = $$('[data-price]', box);
    function set(which) {
      btns.forEach(function (x) { var on = x.getAttribute('data-bill') === which; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      prices.forEach(function (p) { p.hidden = p.getAttribute('data-price') !== which; });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-bill')); }); });
  });

  /* 3D tilt: follows the pointer on hover, or a finger drag; rests at the angle set in admin */
  $$('.tilt').forEach(function (t) {
    if (t.getAttribute('data-tilt') !== '1' || reduce) return;
    var inner = $('.tilt-in', t), power = parseFloat(t.getAttribute('data-power')) || 12;
    var rx = parseFloat(t.getAttribute('data-rx')) || 0, ry = parseFloat(t.getAttribute('data-ry')) || 0, raf = 0;
    function apply(x, y) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { inner.style.transform = 'rotateX(' + (rx - y * power).toFixed(2) + 'deg) rotateY(' + (ry + x * power).toFixed(2) + 'deg)'; });
    }
    function move(e) {
      var r = t.getBoundingClientRect();
      apply(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
    }
    t.addEventListener('pointerenter', function () { inner.classList.add('live'); });
    t.addEventListener('pointermove', move);
    t.addEventListener('pointerleave', function () { inner.classList.remove('live'); inner.style.transform = ''; });
  });

  (function () {
    var els = $$('.cd[data-deadline]');
    if (!els.length) return;
    function tick() {
      var now = Date.now();
      els.forEach(function (el) {
        var ms = new Date(el.getAttribute('data-deadline')).getTime() - now;
        if (isNaN(ms)) return;
        if (ms <= 0) { el.textContent = 'Closed'; el.classList.remove('live'); return; }
        var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
        var p = function (n) { return String(n).padStart(2, '0'); };
        el.textContent = 'Closes in ' + (d > 0 ? d + 'd ' : '') + p(h) + ':' + p(m) + ':' + p(s);
        el.classList.add('live');
      });
    }
    tick();
    setInterval(function () { if (!document.hidden) tick(); }, 1000);
  })();

  (function () {
    var stage = $('#certStage');
    if (!stage) return;
    var cards = $$('.cert', stage), n = cards.length;
    if (!n) return;
    var el = { type: $('#ciType'), holder: $('#ciHolder'), contest: $('#ciContest'), by: $('#ciBy'), ini: $('#ciIni'), img: $('#ciImg'), full: $('#ciFull'), user: $('#ciUser') };
    var cur = 0, timer = null, hovering = false, focused = false, inView = true, tabVisible = true, DELAY = parseInt((stage.closest('.cert-wrap') || stage).getAttribute('data-delay'), 10) || 4500;

    function offset(i) { var d = (i - cur + n) % n; if (d > n / 2) d -= n; return d; }
    function ratio(c) { return parseFloat(c.getAttribute('data-r')) || 1.414; }

    function place() {
      var W = stage.clientWidth, H = stage.clientHeight;
      var centerH = H * 0.96, sideH = centerH * 0.76, centerMaxW = W * 0.5, sideMaxW = W * 0.4;
      var overlap = 46;
      var r0 = ratio(cards[cur]);
      var centerW = Math.min(centerMaxW, centerH * r0);
      var centerLeft = W / 2 - centerW / 2, centerRight = W / 2 + centerW / 2;

      cards.forEach(function (c, i) {
        var d = offset(i), a = Math.abs(d), r = ratio(c), bh, maxW, cx, op, z;
        if (d === 0) {
          bh = centerH; maxW = centerMaxW; cx = W / 2; op = 1; z = 3;
        } else if (a === 1) {
          bh = sideH; maxW = sideMaxW; op = 1; z = 2;
          var w0 = Math.min(maxW, bh * r);                              // this card's own width at target height
          cx = d < 0 ? centerLeft + overlap - w0 / 2 : centerRight - overlap + w0 / 2;
        } else {
          bh = sideH * 0.7; maxW = sideMaxW * 0.7; op = 0; z = 1;
          cx = d < 0 ? -maxW : W + maxW;
        }
        var h = bh, w = Math.min(maxW, h * r);
        h = w / r;
        c.style.width = w + 'px'; c.style.height = h + 'px';
        c.style.left = (cx - w / 2) + 'px'; c.style.top = ((H - h) / 2) + 'px';
        c.style.opacity = op; c.style.zIndex = z;
      });
    }

    function fit(c) {
      var img = c.querySelector('img');
      if (img && img.naturalWidth > 0) { c.setAttribute('data-r', (img.naturalWidth / img.naturalHeight).toFixed(4)); place(); }
    }
    cards.forEach(function (c) {
      var img = c.querySelector('img');
      if (!img) return;
      if (img.complete && img.naturalWidth) fit(c); else img.addEventListener('load', function () { fit(c); });
    });

    function render() {
      cards.forEach(function (c, i) {
        var d = offset(i), a = Math.abs(d);
        c.setAttribute('data-o', a <= 1 ? String(d) : 'x');
        c.setAttribute('aria-current', d === 0 ? 'true' : 'false');
        c.tabIndex = a <= 1 ? 0 : -1;
        if (a <= 2) {
          var img = c.querySelector('img');
          if (img && img.getAttribute('data-src')) {
            img.addEventListener('load', function () { fit(c); }, { once: true });
            img.src = img.getAttribute('data-src'); img.removeAttribute('data-src');
          }
        }
        /* the certificate in the middle is the one being looked at: it gets the full picture */
        if (d === 0) {
          var big = c.querySelector('img[data-full]');
          if (big && !big.getAttribute('data-src')) {
            var full = big.getAttribute('data-full'); big.removeAttribute('data-full');
            if (full && big.getAttribute('src') !== full) { var pre = new Image(); pre.onload = function () { big.src = full; }; pre.src = full; }
          }
        }
      });
      place();
      var d = cards[cur].dataset;
      el.type.textContent = d.type || '';
      el.holder.textContent = (d.holder || d.title || '') + (d.country && (d.holder || d.title) ? ' (' + d.country + ')' : '');
      el.contest.textContent = d.contest || '';
      if (d.user) {
        el.by.href = d.profile || '#'; el.by.hidden = false;
        el.full.textContent = d.full || d.holder || ''; el.user.textContent = '@' + d.user;
        el.ini.textContent = ((d.full || d.holder || '?').trim().charAt(0) || '?').toUpperCase();
        if (d.avatar) { el.img.hidden = false; if (el.img.getAttribute('src') !== d.avatar) el.img.src = d.avatar; } else { el.img.hidden = true; el.img.removeAttribute('src'); }
      } else el.by.hidden = true;
    }
    function canPlay() { return n > 1 && !hovering && !focused && tabVisible; }   /* it keeps turning while off screen, so it is already moving when you reach it */
    function schedule() {
      clearTimeout(timer);
      if (!canPlay()) return;
      timer = setTimeout(function () { go(cur + 1); }, DELAY);
    }
    function go(i) { cur = (i % n + n) % n; render(); schedule(); }

    /* every certificate is a link to its own verify page; a swipe must not open it */
    var swiped = false;
    cards.forEach(function (c, i) {
      c.addEventListener('click', function (e) {
        if (swiped) { e.preventDefault(); swiped = false; return; }
        if (i !== cur) { e.preventDefault(); go(i); }     /* a side certificate only moves to the middle; the middle one opens its verify page */
      });
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    });
    var sx = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    stage.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { swiped = true; setTimeout(function () { swiped = false; }, 300); go(dx < 0 ? cur + 1 : cur - 1); } });

    var wrap = stage.closest('.cert-wrap');
    /* only a real mouse hover or keyboard focus pauses it; a tap or click never leaves it stuck */
    wrap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    wrap.addEventListener('pointerleave', function () { hovering = false; schedule(); });
    wrap.addEventListener('focusin', function (e) { try { focused = e.target.matches(':focus-visible'); } catch (x) { focused = false; } schedule(); });
    wrap.addEventListener('focusout', function () { focused = false; schedule(); });
    document.addEventListener('visibilitychange', function () { tabVisible = !document.hidden; schedule(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; schedule(); }, { threshold: 0.2 }).observe(stage);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(stage); else window.addEventListener('resize', place);

    render(); schedule();
  })();

  (function () {
    var track = $('#revTrack');
    if (!track || track.getAttribute('data-static') === '1') return;
    var kids = $$('.rev', track), looped = false, loopW = 0, pos = 0;
    var hover = false, held = false, userPaused = false, idleUntil = 0, inView = true, last = 0;
    var pauseBtn = $('#revPause');

    function setup() {
      if (looped || reduce || kids.length < 1) return;
      var first = track.children[0].offsetLeft, guard = 0;
      function addSet() { kids.forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('a', c).forEach(function (a) { a.tabIndex = -1; }); track.appendChild(c); }); }
      addSet();
      loopW = track.children[kids.length].offsetLeft - first;
      /* enough copies that the right edge is never empty, on any screen width */
      while (loopW > 0 && track.scrollWidth < loopW + track.clientWidth + 40 && guard++ < 6) addSet();
      looped = loopW > 0;
    }
    function measure() { if (looped) loopW = track.children[kids.length].offsetLeft - track.children[0].offsetLeft; }
    function paused() { return hover || held || userPaused || document.hidden || Date.now() < idleUntil; }
    function frame(t) {
      var dt = Math.min(1000, t - (last || t)); last = t;
      if (looped && !paused()) { pos += 0.045 * dt; if (pos >= loopW) pos -= loopW; if (inView) track.scrollLeft = Math.round(pos); }
      requestAnimationFrame(frame);
    }
    function sync() { pos = track.scrollLeft; }
    function hold(ms) { idleUntil = Date.now() + ms; sync(); }

    track.addEventListener('mouseenter', function () { hover = true; });
    track.addEventListener('mouseleave', function () { hover = false; held = false; sync(); });
    track.addEventListener('focusin', function () { held = true; });
    track.addEventListener('focusout', function () { held = false; sync(); });
    track.addEventListener('click', function () { held = true; hold(6000); });
    document.addEventListener('click', function (e) { if (!track.contains(e.target)) { held = false; sync(); } });
    track.addEventListener('wheel', function () { hold(2500); }, { passive: true });
    track.addEventListener('touchstart', function () { held = true; hold(6000); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView && looped) track.scrollLeft = Math.round(pos); }, { threshold: 0 }).observe(track);
    window.addEventListener('resize', function () { if (looped) { measure(); sync(); } });
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused; sync();
      pauseBtn.textContent = userPaused ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    });
    setup();
    if (looped) requestAnimationFrame(frame); else if (pauseBtn) pauseBtn.hidden = true;
  })();

  var memo = {};
  try { memo = JSON.parse(sessionStorage.getItem('pzh_seen') || '{}'); } catch (e) { memo = {}; }
  function remembered(key, ttl) {
    var now = Date.now();
    if (memo[key] && now - memo[key] < ttl) return true;
    memo[key] = now;
    try { sessionStorage.setItem('pzh_seen', JSON.stringify(memo)); } catch (e) { /* private mode */ }
    return false;
  }
  function post(url, body) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
  }
  function report(source, ids, type) {
    if (!ids.length) return;
    post(EP.track, { items: ids.map(function (i) { return { image_id: i }; }), event_type: type, source: source })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.accepted && d.accepted.length) post(EP.legacy, { items: d.accepted.map(function (i) { return { image_id: i }; }), event_type: type, source: source }).catch(function () { });
      }).catch(function () { });
  }
  var queue = {}, qTimer = null;
  function flush() {
    clearTimeout(qTimer);
    Object.keys(queue).forEach(function (src) { report(src, queue[src], 'impression'); });
    queue = {};
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      var holder = en.target.closest('[data-source]');
      var id = parseInt(en.target.getAttribute('data-image-id'), 10);
      if (!holder || !id) return;
      var src = holder.getAttribute('data-source');
      if (remembered('v:' + src + ':' + id, 30 * 60 * 1000)) return;
      (queue[src] = queue[src] || []).push(id);
      clearTimeout(qTimer); qTimer = setTimeout(flush, 1000);
    });
  }, { threshold: 0.5 }) : null;
  function watch(root) { if (io) $$('[data-image-id]', root).forEach(function (n) { io.observe(n); }); }
  $$('[data-source]').forEach(watch);
  window.addEventListener('pagehide', flush);
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-img-link]');
    if (!a) return;
    var holder = a.closest('[data-source]'), host = a.closest('[data-image-id]');
    if (!holder || !host) return;
    var id = parseInt(host.getAttribute('data-image-id'), 10), src = holder.getAttribute('data-source');
    if (id && !remembered('c:' + src + ':' + id, 24 * 3600 * 1000)) report(src, [id], 'click');
  });

  $$('[data-shuffle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-shuffle'), grid = $('#grid-' + kind);
      if (!grid || btn.disabled) return;
      btn.disabled = true; grid.classList.add('busy'); flush();
      fetch(EP.feed + '?type=' + kind + '&seed=' + rand() + '&_=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { if (d.ok && d.html && d.html.indexOf('fcard') > -1) { grid.innerHTML = d.html; watch(grid); } })
        .catch(function () { })
        .then(function () { grid.classList.remove('busy'); btn.disabled = false; });
    });
  });

  (function () {
    var gal = $('#gal'), sentinel = $('#galSentinel');
    if (!gal || !sentinel) return;
    var end = $('#galEnd'), statusEl = $('#galStatus');
    var seed = gal.getAttribute('data-seed'), loading = false, more = gal.getAttribute('data-more') === '1', fails = 0, obs = null;
    function finish() { more = false; if (obs) obs.disconnect(); statusEl.hidden = true; end.hidden = false; }
    if (!more) { finish(); return; }
    function load() {
      if (loading || !more) return;
      loading = true; statusEl.hidden = false;
      var next = parseInt(gal.getAttribute('data-next'), 10) || 0;
      fetch(EP.feed + '?type=gallery&seed=' + encodeURIComponent(seed) + '&offset=' + next + '&n=12', { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) {
          loading = false; statusEl.hidden = true; fails = 0;
          if (d.html) {
            var holder = document.createElement('div'); holder.innerHTML = d.html;
            while (holder.firstChild) gal.appendChild(holder.firstChild);
            watch(gal);
          }
          gal.setAttribute('data-next', d.next);
          if (!d.more) finish();
        })
        .catch(function () {
          loading = false; statusEl.hidden = true; fails++;
          if (fails >= 3) finish(); else setTimeout(load, 2500 * fails);
        });
    }
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { rootMargin: '900px 0px' });
      obs.observe(sentinel);
    } else { finish(); }
  })();

  (function () {
    var row = $('#proRow'), sentinel = $('#proSentinel');
    if (!row || !sentinel) return;
    var seed = row.getAttribute('data-seed'), loading = false, more = row.getAttribute('data-more') === '1', obs = null;
    function step(dir) { row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' }); }
    var p = $('#proPrev'), n = $('#proNext');
    if (p) p.addEventListener('click', function () { step(-1); });
    if (n) n.addEventListener('click', function () { step(1); });
    if (!more) return;
    function load() {
      if (loading || !more) return;
      loading = true;
      var next = parseInt(row.getAttribute('data-next'), 10) || 0;
      fetch(EP.feed + '?type=pro&seed=' + encodeURIComponent(seed) + '&offset=' + next + '&n=10', { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) {
          loading = false;
          if (d.html) sentinel.insertAdjacentHTML('beforebegin', d.html);
          row.setAttribute('data-next', d.next);
          if (!d.more) { more = false; if (obs) obs.disconnect(); }
        })
        .catch(function () { loading = false; more = false; if (obs) obs.disconnect(); });
    }
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { root: row, rootMargin: '0px 360px 0px 0px' });
      obs.observe(sentinel);
    }
  })();

  /* ───── effects: reveal on scroll, count-up numbers, hero parallax ───── */
  (function () {
    var reduceM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceM || !('IntersectionObserver' in window)) return;
    var sel = '.head,.promo-text,.promo-media,.vid-media,.vid-text,.certs-head,.cb-i,.fcard,.juror,.month,.co,.rev,.story-photo,.story-text,.faq details,.pcard,.pl-card,.plan,.gal-end,.stat-row li';
    var vh = window.innerHeight || 800;
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    var n = 0;
    $$(sel).forEach(function (el) {
      if (el.closest('.cert-track,.rev-track,.imq')) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.95) return;                 /* already on screen: leave it alone, so nothing blinks */
      el.classList.add('rv'); el.style.setProperty('--d', ((n++ % 4) * 0.07).toFixed(2) + 's'); io.observe(el);
    });
  })();

  (function () {
    var els = $$('.numgrid strong[data-count]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, txt = el.textContent, m = txt.match(/[\d,.]+/); if (!m) return;
        var end = parseFloat(m[0].replace(/,/g, '')); if (!isFinite(end) || end < 2) return;
        var pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length), t0 = null, dur = 1400;
        function step(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3))); el.textContent = pre + v.toLocaleString('en-US') + post; if (p < 1) requestAnimationFrame(step); else el.textContent = txt; }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  })();


  /* hero: the photo drifts slower than the page while you scroll down; the text rises and fades.
     Only transforms/opacity are written, once per frame, and only while the hero is on screen. */
  (function () {
    var hero = $('.hero'); if (!hero || reduce) return;
    var img = $('.hero-media img', hero), cap = $('.hero-cap', hero); if (!img) return;
    var h = hero.offsetHeight || 700, ticking = false, live = true, lastY = -1, lastP = '', lastC = '';
    function frame() {
      ticking = false;
      var y = window.pageYOffset || 0; if (y < 0) y = 0;
      if (y > h) y = h;
      if (Math.abs(y - lastY) < 1 && lastY !== -1) return;
      lastY = y;
      var p = y / h;
      var t = 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0) scale(' + (1.04 + p * 0.1).toFixed(3) + ')';
      if (t !== lastP) { img.style.transform = t; lastP = t; }
      if (cap) {
        var c = 'translate3d(0,' + (-y * 0.14).toFixed(1) + 'px,0)';
        if (c !== lastC) { cap.style.transform = c; cap.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(2); lastC = c; }
      }
    }
    function onScroll() { if (live && !ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { h = hero.offsetHeight || 700; lastY = -1; onScroll(); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { live = en[0].isIntersecting; if (live) { lastY = -1; onScroll(); } }, { threshold: 0 }).observe(hero);
    frame();
  })();

  /* tablet: the tiles pop in one after another the first time it is seen */
  (function () {
    var pads = $$('.ipad'); if (!pads.length || reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: 0.25 });
    pads.forEach(function (p) { p.classList.add('pre'); io.observe(p); });
  })();

  /* tablet in the tools section: the clock shows the visitor's own time */
  (function () {
    var els = $$('[data-clock]'); if (!els.length) return;
    function tick() {
      var d = new Date(), t;
      try { t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { t = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
      t = t.replace(/\s?[AP]M$/i, '');
      els.forEach(function (e) { if (e.textContent !== t) e.textContent = t; });
    }
    tick(); setInterval(tick, 15000);
  })();

  /* pricing on phones: choose Free, Pro or Max (Pro first); the billing row above still works */
  $$('[data-pricing]').forEach(function (box) {
    var grid = $('.pr-grid', box), btns = $$('[data-plan-btn]', box); if (!grid || !btns.length) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var w = b.getAttribute('data-plan-btn'); grid.setAttribute('data-plan', w);
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
  });

})();
