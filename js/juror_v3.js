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
