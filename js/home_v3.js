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
    else window.location.href = '/auth/login';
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

  /* certificates: the belt moves by CSS; here only the pictures are loaded, and a finger held on it pauses it */
  (function () {
    var belt = $('.cert-belt');
    if (!belt) return;
    function load() { $$('img[data-src]', belt).forEach(function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); }); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(belt);
    } else load();
    belt.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') belt.classList.add('held'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { belt.addEventListener(t, function (e) { if (e.pointerType !== 'mouse') setTimeout(function () { belt.classList.remove('held'); }, 1200); }); });
  })();

  (function () {
    var track = $('#revTrack');
    if (!track) return;
    var kids = $$('.rev', track), looped = false, loopW = 0, pos = 0;
    var hover = false, held = false, userPaused = false, idleUntil = 0, inView = true, last = 0;
    var pauseBtn = $('#revPause');

    function setup() {
      if (looped || reduce || kids.length < 2) return;
      var first = track.children[0].offsetLeft, guard = 0;
      function addSet() { kids.forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('a', c).forEach(function (a) { a.tabIndex = -1; }); track.appendChild(c); }); }
      addSet();
      loopW = track.children[kids.length].offsetLeft - first;
      /* enough copies that the right edge is never empty, on any screen width */
      while (loopW > 0 && track.scrollWidth < loopW + track.clientWidth + 40 && guard++ < 6) addSet();
      looped = loopW > 0;
    }
    function measure() { if (looped) loopW = track.children[kids.length].offsetLeft - track.children[0].offsetLeft; }
    function paused() { return hover || held || userPaused || !inView || document.hidden || Date.now() < idleUntil; }
    function frame(t) {
      var dt = Math.min(64, t - (last || t)); last = t;
      if (looped && !paused()) { pos += 0.045 * dt; if (pos >= loopW) pos -= loopW; track.scrollLeft = Math.round(pos); }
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
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: 0.1 }).observe(track);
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
    var sel = '.head,.promo-text,.promo-media,.vid-media,.vid-text,.certs-head,.cb-i,.fcard,.juror,.month,.co,.rev,.story-photo,.story-text,.faq details,.pcard,.pl-card,.plan,.tools-promo .tool,.gal-end,.stat-row li';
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
    var els = $$('.stat-row b');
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

  (function () {
    var hero = $('.hero-media'); if (!hero) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var img = $('img', hero), ticking = false;
    function upd() { ticking = false; var y = window.scrollY || 0; if (y > hero.offsetHeight * 1.2) return; img.style.setProperty('--py', (y * 0.16).toFixed(1) + 'px'); }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  })();
})();
