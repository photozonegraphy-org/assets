/* PhotoZone Graphy: juror and curator page behaviour (v3). Settings come from window.PZJ, set by Juror.php. The photo viewer is js/pz_viewer.js. */
(function () {
  'use strict';
  var P = window.PZJ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* tracking: view = page opened (once per visitor per 30 min); click = link, certificate or video used (once per 24 h) */
  var memo = {};
  try { memo = JSON.parse(sessionStorage.getItem('pzj_seen') || '{}'); } catch (e) { memo = {}; }
  function remembered(key, ttl) {
    var now = Date.now();
    if (memo[key] && now - memo[key] < ttl) return true;
    memo[key] = now;
    try { sessionStorage.setItem('pzj_seen', JSON.stringify(memo)); } catch (e) { }
    return false;
  }
  var queue = { view: [], click: [] }, qt = null;
  function flush() {
    clearTimeout(qt);
    ['view', 'click'].forEach(function (ev) {
      if (!queue[ev].length) return;
      fetch(P.trackUrl, {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: queue[ev], e: ev, s: 'juror_page' }), keepalive: true
      }).catch(function () { });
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
  track('juror', P.jurorId, 'view');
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
  if (awBtn) awBtn.addEventListener('click', function () { $$('.jv-award[data-more]').forEach(function (a) { a.hidden = false; }); awBtn.parentNode.removeChild(awBtn); });

  /* video modal */
  var vm = $('#jvVid'), vf = $('#jvVidFrame'), vlast = null;
  function openVid(url, trigger) {
    vlast = trigger; vf.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
    vm.hidden = false; document.documentElement.classList.add('jv-open'); $('#jvVidX').focus();
  }
  function closeVid() { vf.src = 'about:blank'; vm.hidden = true; document.documentElement.classList.remove('jv-open'); if (vlast && vlast.focus) vlast.focus(); }
  if (vm) {
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-video]'); if (b) openVid(b.getAttribute('data-video'), b); });
    $('#jvVidX').addEventListener('click', closeVid);
    vm.addEventListener('click', function (e) { if (e.target === vm) closeVid(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !vm.hidden) closeVid(); });
  }

  /* gallery: a tile opens the photo viewer; the heart on it likes the photo */
  document.addEventListener('click', function (e) {
    var lk = e.target.closest('.jv-like');
    if (lk) { e.preventDefault(); e.stopPropagation(); if (window.PZViewer && !lk.disabled) window.PZViewer.like(parseInt(lk.getAttribute('data-like'), 10)); return; }
    var t = e.target.closest('.jv-tile');
    if (!t || !window.PZViewer) return;
    window.PZViewer.open(parseInt(t.getAttribute('data-idx'), 10) || 0);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('jv-tile') && window.PZViewer) {
      e.preventDefault(); window.PZViewer.open(parseInt(e.target.getAttribute('data-idx'), 10) || 0);
    }
  });
  window.addEventListener('pzv:like', function (e) {
    var d = e.detail || {}, b = $('.jv-like[data-like="' + d.i + '"]');
    if (!b) return;
    b.classList.toggle('on', !!d.me); b.setAttribute('aria-pressed', d.me ? 'true' : 'false');
    var ic = $('i', b); if (ic) ic.className = (d.me ? 'fas' : 'far') + ' fa-heart';
    var n = $('.jv-n', b); if (n) n.textContent = d.lk > 0 ? String(d.lk) : '';
  });
})();

/* ───── extras: progress bar, back to top, share, hero scroll effect, reveal ───── */
(function () {
  var $ = function (q, r) { return (r || document).querySelector(q); }, $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var prog = $('#jvProg'), top = $('#jvTop'), toastEl = $('#jvToast'), tt;
  function toast(m) { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2000); }
  var tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false;
      var y = window.pageYOffset || 0, max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (prog) prog.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';
      if (top) { var on = y > 700; top.hidden = false; top.classList.toggle('on', on); top.tabIndex = on ? 0 : -1; }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  $$('#jvShare,#jvShare2').forEach(function (sh) {
    sh.addEventListener('click', function () {
      var data = { title: sh.getAttribute('data-title') || document.title, url: location.href.split('#')[0] };
      if (navigator.share) { navigator.share(data).catch(function () { }); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data.url).then(function () { toast('Link copied'); }, function () { toast(data.url); });
      else toast(data.url);
    });
  });
  if (reduce) return;

  /* hero: the photo drifts and grows slowly while you scroll away, and settles back when you return (the homepage effect).
     When home_v3.js is on the page it already does this, so it is skipped here. */
  if (!document.querySelector('script[src*="home_v3.js"]')) (function () {
    var hero = $('.hero'); if (!hero) return;
    var img = $('.hero-media img', hero), cap = $('.hero-cap', hero); if (!img) return;
    var h = hero.offsetHeight || 700, ticking = false, live = true, lastY = -1;
    function frame() {
      ticking = false;
      var y = Math.min(h, Math.max(0, window.pageYOffset || 0)); if (Math.abs(y - lastY) < 1 && lastY !== -1) return; lastY = y;
      var p = y / h;
      img.style.transform = 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0) scale(' + (1.04 + p * 0.1).toFixed(3) + ')';
      if (cap) { cap.style.transform = 'translate3d(0,' + (-y * 0.14).toFixed(1) + 'px,0)'; cap.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(2); }
    }
    function on() { if (live && !ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', function () { h = hero.offsetHeight || 700; lastY = -1; on(); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { live = en[0].isIntersecting; if (live) { lastY = -1; on(); } }, { threshold: 0 }).observe(hero);
    frame();
  })();

  /* reveal on scroll for the juror blocks (only what is still below the fold, so nothing blinks) */
  if ('IntersectionObserver' in window) {
    var vh = window.innerHeight || 800, n = 0;
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    $$('.jv-tile,.jv-cards li,.jv-links a,.jv-text,.jv-mt>*,.jv-quote,.jv-video,.jv-thanks,.stat-row li,.head').forEach(function (el) {
      if (el.classList.contains('rv') || el.closest('.cert-track')) return;
      if (el.getBoundingClientRect().top < vh * 0.95) return;
      el.classList.add('rv'); if (/jv-tile|jv-cards|jv-links/.test(el.className + ' ' + (el.parentNode && el.parentNode.className))) el.classList.add('jv-pop');
      el.style.setProperty('--d', ((n++ % 6) * 0.06).toFixed(2) + 's'); io.observe(el);
    });
  }
})();
