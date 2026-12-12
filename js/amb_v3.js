/* PhotoZone Graphy: ambassador page. Tabs, reveal, banner motion, video window, photo viewer, share and report profile. */
(function () {
  'use strict';
  var D = document, W = window, CFG = W.PZA || {};
  var $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* toast */
  var tt, toastEl = $('#pzaToast');
  function toast(m) { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2400); }

  /* reveal */
  var rv = $$('.rv');
  if ('IntersectionObserver' in W && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (n) { io.observe(n); });
  } else rv.forEach(function (n) { n.classList.add('in'); });

  /* banner: moves a little slower than the page */
  var ban = $('.pza-ban img'), tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false; var y = W.scrollY || 0;
      if (ban && !reduce && y < 700) ban.style.transform = 'translate3d(0,' + (y * 0.18).toFixed(1) + 'px,0)';
      if (topBtn) topBtn.classList.toggle('on', y > 700);
      spy();
    });
  }

  /* tabs follow the scroll position */
  var tabs = $$('.pza-tabs a'), secs = tabs.map(function (a) { return $(a.getAttribute('href')); });
  function spy() {
    var line = (W.innerHeight || 700) * 0.32, cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) cur = i; });
    tabs.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
  }
  var topBtn = $('#pzaTop');
  if (topBtn) topBtn.addEventListener('click', function () { W.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  W.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* videos */
  var vm = $('#pzaVid'), vf = $('#pzaVidFrame');
  function closeVid() { if (!vm) return; vm.hidden = true; vf.src = 'about:blank'; D.documentElement.style.overflow = ''; }
  $$('.pza-vid').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = b.getAttribute('data-src'); if (!u || !vm) return;
      vf.src = u + (u.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1'; vm.hidden = false; D.documentElement.style.overflow = 'hidden';
      var x = $('#pzaVidX'); if (x) x.focus();
    });
  });
  if (vm) { vm.addEventListener('click', function (e) { if (e.target === vm) closeVid(); }); $('#pzaVidX').addEventListener('click', closeVid); }

  /* photos */
  $$('.pza-tile').forEach(function (t) {
    t.addEventListener('click', function () { if (W.PZViewer) W.PZViewer.open(parseInt(t.getAttribute('data-idx'), 10) || 0); });
  });

  /* share */
  var sh = $('#pzaShare');
  if (sh) sh.addEventListener('click', function () {
    var url = CFG.url || location.href.split('#')[0];
    if (navigator.share) { navigator.share({ title: CFG.name || D.title, url: url }).catch(function () { }); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied'); }, function () { toast('Copy this link: ' + url); });
  });

  /* report this profile: the same report as on member profiles, about the person who owns this page */
  var rm = $('#pzaReport');
  var REASONS = null;
  function openReport() {
    fetch('/report_content?token=1', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.logged_in) { location.href = '/auth/login?next=' + encodeURIComponent(location.pathname + '#report'); return; }
      build(d.csrf);
    }).catch(function () { toast('Please try again in a moment.'); });
  }
  function build(csrf) {
    var old = $('#pzaRmod'); if (old) old.remove();
    var list = CFG.reasons || {}, html = '';
    Object.keys(list).forEach(function (k) { html += '<label class="rs"><input type="checkbox" name="r" value="' + k + '"><span></span></label>'; });
    var m = D.createElement('div'); m.className = 'pza-rmod'; m.id = 'pzaRmod'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Report this profile');
    m.innerHTML = '<div class="pza-rbox"><h3>Report this profile</h3><p>Choose up to three reasons. Our team reads every report. The person is not told who reported.</p><div id="pzaRl">' + html + '</div>' +
      '<textarea id="pzaRt" maxlength="1500" placeholder="Tell us more (needed if you choose Something else)"></textarea><div class="pza-rmsg" id="pzaRmsg" role="status"></div>' +
      '<div class="row"><button type="button" class="pza-btn" id="pzaRc">Cancel</button><button type="button" class="pza-btn pri" id="pzaRs">Send report</button></div></div>';
    D.body.appendChild(m); D.documentElement.style.overflow = 'hidden';
    var labels = $$('#pzaRl label span', m), keys = Object.keys(list); labels.forEach(function (s, i) { s.textContent = list[keys[i]]; });
    function close() { m.remove(); D.documentElement.style.overflow = ''; }
    $('#pzaRc', m).addEventListener('click', close);
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    D.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); D.removeEventListener('keydown', esc); } });
    $('#pzaRl', m).addEventListener('change', function (e) { var on = $$('#pzaRl input:checked', m); if (on.length > 3) { e.target.checked = false; $('#pzaRmsg', m).textContent = 'Choose up to three reasons.'; } else $('#pzaRmsg', m).textContent = ''; });
    $('#pzaRs', m).addEventListener('click', function () {
      var btn = this, msg = $('#pzaRmsg', m), rs = $$('#pzaRl input:checked', m).map(function (i) { return i.value; });
      msg.className = 'pza-rmsg';
      if (!rs.length) { msg.textContent = 'Please choose at least one reason.'; return; }
      btn.disabled = true;
      fetch('/report_profile', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: csrf, reported_id: CFG.reportId, reasons: rs, text: $('#pzaRt', m).value, website: '' }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d.success || d.already) { msg.className = 'pza-rmsg ok'; msg.textContent = d.message || 'Thank you. Our team will review your report.'; setTimeout(close, 1800); }
          else { msg.textContent = d.message || d.error || 'Could not send your report.'; btn.disabled = false; }
        }).catch(function () { msg.textContent = 'Could not send your report. Please try again.'; btn.disabled = false; });
    });
  }
  if (rm) rm.addEventListener('click', openReport);
  if (location.hash === '#report' && rm) { history.replaceState(null, '', location.pathname); openReport(); }

  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeVid(); });
})();
