/* PhotoZone Graphy — homepage v3 behaviour
   login button · video player · certificate spotlight · billing toggles · reviews auto-scroll + form
   featured/curated shuffle · infinite gallery · pro row · de-duplicated image tracking · countdowns · jump menu */
(function () {
  'use strict';

  // If your server does not route extensionless PHP files, add ".php" to these three paths.
  var EP = { feed: '/home_feed', track: '/home_track', review: '/home_review', legacy: '/curated_modal_api?action=log_impressions' };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rand = function () { return Math.random().toString(36).slice(2, 10); };

  /* ───── Log in opens the site's login nudge ───── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-login]');
    if (!b) return;
    e.preventDefault();
    if (window.PZGLoginNudge && typeof window.PZGLoginNudge.show === 'function') window.PZGLoginNudge.show('home');
    else window.location.href = '/auth/login';
  });

  /* ───── YouTube loads only after a click ───── */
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

  /* ───── Monthly / yearly toggles (Pro and Cloud cards) ───── */
  $$('.plan').forEach(function (card) {
    var btns = $$('[data-bill]', card), prices = $$('[data-price]', card);
    if (!btns.length) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var which = b.getAttribute('data-bill');
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        prices.forEach(function (p) { p.hidden = p.getAttribute('data-price') !== which; });
      });
    });
  });

  /* ───── Contest countdowns ───── */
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

  /* ───── Certificates: spotlight, 3 seconds each, each card keeps its own shape ───── */
  (function () {
    var stage = $('#certStage');
    if (!stage) return;
    var cards = $$('.cert', stage), n = cards.length;
    if (!n) return;
    var el = { title: $('#ciTitle'), holder: $('#ciHolder'), contest: $('#ciContest'), detail: $('#ciDetail'), link: $('#ciLink'), bar: $('#certProg') };
    var cur = 0, timer = null, hovering = false, focused = false, inView = true, tabVisible = true, DELAY = 3000;

    function offset(i) { var d = (i - cur + n) % n; if (d > n / 2) d -= n; return d; }

    // side cards are placed in pixels from the real widths, so portrait, landscape and 4:3 all sit correctly
    function place() {
      var wc = cards[cur].offsetWidth;
      cards.forEach(function (c, i) {
        var d = offset(i), x = 0;
        if (Math.abs(d) === 1) x = (wc / 2 + c.offsetWidth * 0.74 / 2) * 0.8 * (d < 0 ? -1 : 1);
        c.style.setProperty('--x', x + 'px');
      });
    }

    // use each image's real proportions (the admin also stores them at upload)
    function fit(c) {
      var img = c.querySelector('img');
      if (img && img.naturalWidth > 0) { c.style.setProperty('--r', (img.naturalWidth / img.naturalHeight).toFixed(4)); place(); }
    }
    cards.forEach(function (c) {
      var img = c.querySelector('img');
      if (!img) return;
      if (img.complete) fit(c); else img.addEventListener('load', function () { fit(c); });
    });

    function render() {
      cards.forEach(function (c, i) {
        var d = offset(i), a = Math.abs(d);
        c.setAttribute('data-o', a <= 1 ? String(d) : 'x');
        c.setAttribute('aria-current', d === 0 ? 'true' : 'false');
        if (a <= 2) {
          var img = c.querySelector('img');
          if (img && img.getAttribute('data-src')) {
            img.addEventListener('load', function () { fit(c); }, { once: true });
            img.src = img.getAttribute('data-src'); img.removeAttribute('data-src');
          }
        }
      });
      place();
      var d = cards[cur].dataset;
      el.title.textContent = d.title || d.holder || '';
      el.holder.textContent = d.title ? d.holder : '';
      el.contest.textContent = d.contest || '';
      el.detail.textContent = d.detail || '';
      if (d.link) { el.link.href = d.link; el.link.hidden = false; } else el.link.hidden = true;
    }
    function canPlay() { return n > 1 && !reduce && !hovering && !focused && inView && tabVisible; }
    function restartBar() { if (!el.bar) return; el.bar.classList.remove('run', 'paused'); void el.bar.offsetWidth; el.bar.classList.add('run'); }
    function schedule() {
      clearTimeout(timer);
      if (!canPlay()) { if (el.bar) el.bar.classList.add('paused'); return; }
      restartBar();
      timer = setTimeout(function () { go(cur + 1); }, DELAY);
    }
    function go(i) { cur = (i % n + n) % n; render(); schedule(); }

    cards.forEach(function (c, i) { c.addEventListener('click', function () { if (i !== cur) go(i); }); });
    var pv = $('#certPrev'), nx = $('#certNext');
    if (pv) pv.addEventListener('click', function () { go(cur - 1); });
    if (nx) nx.addEventListener('click', function () { go(cur + 1); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    });
    var sx = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    stage.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? cur + 1 : cur - 1); });

    var wrap = stage.closest('.cert-wrap');
    wrap.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    wrap.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    wrap.addEventListener('focusin', function () { focused = true; schedule(); });
    wrap.addEventListener('focusout', function () { focused = false; schedule(); });
    document.addEventListener('visibilitychange', function () { tabVisible = !document.hidden; schedule(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; schedule(); }, { threshold: 0.2 }).observe(stage);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(place, 120); });

    render(); schedule();
  })();

  /* ───── Reviews: scroll on their own, stop on hover / focus / click / touch ───── */
  (function () {
    var track = $('#revTrack');
    if (track) {
      var kids = $$('.rev', track), looped = false, loopW = 0, pos = 0;
      var hover = false, held = false, userPaused = false, idleUntil = 0, inView = true, last = 0;
      var pauseBtn = $('#revPause');

      function setup() {
        if (looped || reduce || !kids.length) return;
        if (track.scrollWidth <= track.clientWidth * 1.15) return;     // nothing to loop
        kids.forEach(function (k) {
          var c = k.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          track.appendChild(c);
        });
        looped = true;
        measure();
      }
      function measure() { var clones = track.children; if (looped) loopW = clones[kids.length].offsetLeft - clones[0].offsetLeft; }
      function paused() { return hover || held || userPaused || !inView || document.hidden || Date.now() < idleUntil; }

      function frame(t) {
        var dt = Math.min(64, t - (last || t)); last = t;
        if (looped && !paused()) {
          pos += 0.045 * dt;                                           // about 45 px per second
          if (pos >= loopW) pos -= loopW;
          track.scrollLeft = Math.round(pos);
        }
        requestAnimationFrame(frame);
      }
      function sync() { pos = track.scrollLeft; }
      function hold(ms) { idleUntil = Date.now() + ms; sync(); }

      track.addEventListener('mouseenter', function () { hover = true; });
      track.addEventListener('mouseleave', function () { hover = false; held = false; sync(); });
      track.addEventListener('focusin', function () { held = true; });
      track.addEventListener('focusout', function () { held = false; sync(); });
      track.addEventListener('click', function () { held = true; hold(6000); });         // click or tap stops it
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
      if (looped) requestAnimationFrame(frame);
      else if (pauseBtn) pauseBtn.hidden = true;
    }

    /* "Drop your review" */
    var dlg = $('#revDlg'), open = $('#revOpen'), form = $('#revForm');
    if (!dlg || !open || !form) return;
    var status = $('#revStatus'), count = $('#revCount'), send = $('#revSend');
    function say(msg, cls) { status.textContent = msg; status.className = 'status' + (cls ? ' ' + cls : ''); }
    open.addEventListener('click', function () { say(''); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
    $('#revClose').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    form.elements.review.addEventListener('input', function () { count.textContent = this.value.length.toLocaleString() + ' / 1,200'; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var name = f.name.value.trim(), email = f.email.value.trim(), review = f.review.value.trim();
      if (name.length < 2) return say('Please enter your name.', 'err');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say('Please enter a valid email address.', 'err');
      if (review.length < 20) return say('Please write at least 20 characters.', 'err');
      send.disabled = true; say('Sending…');
      fetch(EP.review, {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrf: f.csrf.value, website: f.website.value, name: name, email: email, review: review })
      }).then(function (r) { return r.json().catch(function () { return { ok: false, message: 'Unexpected reply. Please try again.' }; }); })
        .then(function (d) {
          if (d.ok) { say(d.message, 'ok'); form.reset(); count.textContent = '0 / 1,200'; setTimeout(function () { dlg.close && dlg.close(); send.disabled = false; }, 2600); }
          else { say(d.message || 'Something went wrong.', 'err'); send.disabled = false; }
        }).catch(function () { say('Network error. Please try again.', 'err'); send.disabled = false; });
    });
  })();

  /* ───── Image tracking: each image counted once per visitor, never on plain refreshes ─────
     1) the browser remembers what it already reported (30 min for views, 24 h for clicks),
     2) /home_track checks again by session AND ip+browser,
     3) only ids the server accepted are forwarded to the existing curated_modal_api log. */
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
        if (d && d.accepted && d.accepted.length) post(EP.legacy, { items: d.accepted.map(function (i) { return { image_id: i }; }), event_type: type, source: source }).catch(function () {});
      }).catch(function () {});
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

  /* ───── Shuffle featured / curated sets ───── */
  $$('[data-shuffle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-shuffle'), grid = $('#grid-' + kind);
      if (!grid || btn.disabled) return;
      btn.disabled = true; grid.classList.add('busy'); flush();
      fetch(EP.feed + '?type=' + kind + '&seed=' + rand() + '&_=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { if (d.ok && d.html && d.html.indexOf('fcard') > -1) { grid.innerHTML = d.html; watch(grid); } })
        .catch(function () {})
        .then(function () { grid.classList.remove('busy'); btn.disabled = false; });
    });
  });

  /* ───── Infinite gallery: loads as you approach the end, stops at the cap, then points to the full gallery ───── */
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

  /* ───── Pro members row ───── */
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

  /* ───── Jump menu ───── */
  (function () {
    var nav = $('#jump'), btn = $('#jumpBtn'), list = $('#jumpList');
    var secs = $$('[data-nav]');
    if (!nav || secs.length < 3) return;
    list.innerHTML = secs.map(function (s) { return '<li><a href="#' + s.id + '" data-id="' + s.id + '">' + s.getAttribute('data-nav').replace(/</g, '&lt;') + '</a></li>'; }).join('');
    function close() { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function () { var o = list.hidden; list.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    list.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        nav.hidden = window.scrollY < 500;
        var cur = null, mid = window.innerHeight * 0.4;
        secs.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) cur = s.id; });
        $$('a', list).forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-id') === cur); });
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();
})();
