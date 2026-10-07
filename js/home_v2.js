/* PhotoZone Graphy — homepage v2 behaviour.
   Login button, video player, certificate spotlight carousel, billing toggle,
   reviews scroller, featured-image shuffle + impression/click tracking. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───── Log in: open the site's login nudge (same component the other pages use) ───── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-login]');
    if (!b) return;
    e.preventDefault();
    if (window.PZGLoginNudge && typeof window.PZGLoginNudge.show === 'function') {
      window.PZGLoginNudge.show('home');
    } else {
      window.location.href = '/auth/login';   // script blocked or still loading
    }
  });

  /* ───── Video: load YouTube only after a click ───── */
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

  /* ───── Pro card: monthly / yearly ───── */
  $$('.plan-pro').forEach(function (card) {
    var btns = $$('[data-bill]', card), prices = $$('[data-price]', card);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var which = b.getAttribute('data-bill');
        btns.forEach(function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        prices.forEach(function (p) { p.hidden = p.getAttribute('data-price') !== which; });
      });
    });
  });

  /* ───── Reviews scroller ───── */
  (function () {
    var track = $('#revTrack');
    if (!track) return;
    function step(dir) {
      var card = $('.rev', track);
      var w = card ? card.getBoundingClientRect().width + 20 : 300;
      track.scrollBy({ left: dir * w, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    var p = $('#revPrev'), n = $('#revNext');
    if (p) p.addEventListener('click', function () { step(-1); });
    if (n) n.addEventListener('click', function () { step(1); });
  })();

  /* ───── Certificates: spotlight carousel, 3 seconds each ─────
     All cards are in the DOM, but only the one in focus and its two neighbours are visible,
     and an image is only requested once it is within two steps of the spotlight. */
  (function () {
    var stage = $('#certStage');
    if (!stage) return;
    var cards = $$('.cert', stage), n = cards.length;
    if (!n) return;

    var el = {
      title: $('#ciTitle'), holder: $('#ciHolder'), contest: $('#ciContest'),
      detail: $('#ciDetail'), link: $('#ciLink'), bar: $('#certProg')
    };
    var cur = 0, timer = null, hovering = false, focused = false, inView = true, tabVisible = true;
    var DELAY = 3000;

    function offset(i) {
      var d = (i - cur + n) % n;
      if (d > n / 2) d -= n;
      return d;
    }

    function render() {
      cards.forEach(function (c, i) {
        var d = offset(i), a = Math.abs(d);
        c.setAttribute('data-o', a <= 1 ? String(d) : 'x');
        c.setAttribute('aria-current', d === 0 ? 'true' : 'false');
        if (a <= 2) {
          var img = c.querySelector('img');
          if (img && img.getAttribute('data-src')) {
            img.src = img.getAttribute('data-src');
            img.removeAttribute('data-src');
          }
        }
      });
      var d = cards[cur].dataset;
      el.title.textContent = d.title || d.holder || '';
      el.holder.textContent = d.title ? d.holder : '';
      el.contest.textContent = d.contest || '';
      el.detail.textContent = d.detail || '';
      if (d.link) { el.link.href = d.link; el.link.hidden = false; } else { el.link.hidden = true; }
    }

    function canPlay() { return n > 1 && !reduceMotion && !hovering && !focused && inView && tabVisible; }

    function restartBar() {
      if (!el.bar) return;
      el.bar.classList.remove('run', 'paused');
      void el.bar.offsetWidth;            // restart the CSS animation
      el.bar.classList.add('run');
    }

    function schedule() {
      clearTimeout(timer);
      if (!canPlay()) {
        if (el.bar) el.bar.classList.add('paused');
        return;
      }
      restartBar();
      timer = setTimeout(function () { go(cur + 1); }, DELAY);
    }

    function go(i) {
      cur = (i % n + n) % n;
      render();
      schedule();
    }

    cards.forEach(function (c, i) {
      c.addEventListener('click', function () { if (i !== cur) go(i); });
    });
    var prev = $('#certPrev'), next = $('#certNext');
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });

    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    });

    // swipe
    var sx = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    stage.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? cur + 1 : cur - 1);
    });

    // pause when the visitor is interacting, when the tab is hidden, or when it is off screen
    var wrap = stage.closest('.cert-wrap');
    wrap.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    wrap.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    wrap.addEventListener('focusin', function () { focused = true; schedule(); });
    wrap.addEventListener('focusout', function () { focused = false; schedule(); });
    document.addEventListener('visibilitychange', function () { tabVisible = !document.hidden; schedule(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; schedule(); }, { threshold: 0.25 }).observe(stage);
    }

    render();
    schedule();
  })();

  /* ───── Featured images: impressions, clicks, shuffle ─────
     Same endpoint and payload the curated gallery uses, with its own source name,
     so the numbers land in the existing image analytics. */
  (function () {
    var grid = $('#fgrid');
    if (!grid) return;
    var ENDPOINT = '/curated_modal_api?action=log_impressions';
    var SOURCE = 'homepage_featured';
    var queue = [], flushTimer = null, io = null;

    function send(items, type) {
      if (!items.length) return;
      try {
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: items, event_type: type, source: SOURCE }),
          keepalive: true
        }).catch(function () {});
      } catch (e) { /* ignore */ }
    }
    function flush() {
      clearTimeout(flushTimer);
      if (!queue.length) return;
      send(queue.map(function (id) { return { image_id: id }; }), 'impression');
      queue = [];
    }
    function watch() {
      if (!('IntersectionObserver' in window)) return;
      if (io) io.disconnect();
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = parseInt(en.target.getAttribute('data-image-id'), 10);
          if (id) {
            queue.push(id);
            clearTimeout(flushTimer);
            flushTimer = setTimeout(flush, 900);
          }
          io.unobserve(en.target);
        });
      }, { threshold: 0.5 });
      $$('.fcard', grid).forEach(function (c) { io.observe(c); });
    }
    watch();
    window.addEventListener('pagehide', flush);

    grid.addEventListener('click', function (e) {
      var a = e.target.closest('[data-img-link]');
      if (!a) return;
      var id = parseInt(a.closest('.fcard').getAttribute('data-image-id'), 10);
      if (id) send([{ image_id: id }], 'click');
    });

    var shuffle = $('#fShuffle');
    if (shuffle) {
      shuffle.addEventListener('click', function () {
        if (shuffle.disabled) return;
        shuffle.disabled = true;
        grid.classList.add('busy');
        flush();
        fetch(location.pathname + '?fragment=featured&_=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
          .then(function (r) { if (!r.ok) throw new Error('bad'); return r.text(); })
          .then(function (html) {
            if (html.indexOf('fcard') === -1) return;
            grid.innerHTML = html;
            watch();
          })
          .catch(function () {})
          .then(function () { grid.classList.remove('busy'); shuffle.disabled = false; });
      });
    }
  })();
})();
