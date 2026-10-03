/**
 * merit_shared.js — used by merit_contest.php (modal) and merit_entry.php (standalone page).
 * Everything works through event delegation, so it also covers markup injected into the modal later.
 */
(function (w, d) {
  'use strict';
  var ENDPOINT = '/merit_view_ajax.php';
  var ctx = { type: '', id: 0, url: '', title: '' };

  function fmt(n) { n = parseInt(n, 10) || 0; return n > 0 ? n.toLocaleString() : '\u2014'; }
  function applyStats(s) {
    if (!s) return;
    var map = { views: s.views, visitors: s.visitors, week: s.week };
    Object.keys(map).forEach(function (k) {
      d.querySelectorAll('[data-stat="' + k + '"]').forEach(function (el) { el.textContent = fmt(map[k]); });
    });
  }
  function post(data) {
    var fd = new FormData();
    Object.keys(data).forEach(function (k) { fd.append(k, data[k]); });
    var opts = { method: 'POST', body: fd, keepalive: true, credentials: 'same-origin' };
    // If the server redirects (e.g. strips ".php"), the POST body is lost; repeat it against the final URL.
    return fetch(ENDPOINT, opts)
      .then(function (r) { return (r.redirected && r.url) ? fetch(r.url, opts) : r; })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function refHost() { try { return d.referrer ? new URL(d.referrer).host : ''; } catch (e) { return ''; } }

  // First open in a session records a view; later opens only refresh the numbers (server also dedupes).
  function recordView(type, id, surface) {
    var key = 'pzg_mv_' + type + '_' + id, seen = false;
    try { seen = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) {}
    post({ type: type, id: id, event: seen ? 'peek' : 'view', surface: surface, ref: refHost() }).then(function (r) { if (r) applyStats(r.stats); });
  }
  function track(event) { if (ctx.id) post({ type: ctx.type, id: ctx.id, event: event }); }

  function loadGeo(type, id, mount) {
    if (!mount) return;
    fetch('/merit_geo_ajax.php?type=' + encodeURIComponent(type) + '&id=' + encodeURIComponent(id), { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.html && mount.isConnected) mount.innerHTML = j.html; })
      .catch(function () {});
  }

  /* ── full-size viewer ── */
  var fv, prevOverflow = '';
  function ensureViewer() {
    if (fv) return fv;
    fv = d.createElement('div');
    fv.className = 'fv'; fv.hidden = true;
    fv.setAttribute('role', 'dialog'); fv.setAttribute('aria-modal', 'true'); fv.setAttribute('aria-label', 'Full size photograph');
    fv.innerHTML = '<button class="fv-close" type="button" aria-label="Close full size view"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<div class="fv-stage"><img class="fv-img" alt="" draggable="false"></div><p class="fv-hint">Click the photo to zoom</p>';
    d.body.appendChild(fv);
    fv.querySelector('.fv-close').addEventListener('click', closeViewer);
    var stage = fv.querySelector('.fv-stage'), im = fv.querySelector('.fv-img');
    im.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    im.addEventListener('click', function (e) { e.stopPropagation(); fv.classList.toggle('zoom'); if (fv.classList.contains('zoom')) { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; } });
    stage.addEventListener('click', closeViewer);
    return fv;
  }
  function openViewer(src, alt) {
    if (!src) return;
    ensureViewer();
    var im = fv.querySelector('.fv-img');
    fv.classList.remove('zoom', 'ready'); im.onload = function () { fv.classList.add('ready'); };
    im.src = src; im.alt = alt || '';
    fv.hidden = false; prevOverflow = d.body.style.overflow; d.body.style.overflow = 'hidden';
    fv.querySelector('.fv-close').focus();
    track('fullscreen');
  }
  function closeViewer() { if (!fv || fv.hidden) return; fv.hidden = true; d.body.style.overflow = prevOverflow; }
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fv && !fv.hidden) { e.stopPropagation(); closeViewer(); } }, true);

  /* ── delegated clicks ── */
  d.addEventListener('click', function (e) {
    var t = e.target;
    var rm = t.closest('[data-rm-toggle]');
    if (rm) {
      var box = rm.closest('[data-rm]'), open = box.classList.toggle('is-open');
      rm.setAttribute('aria-expanded', open ? 'true' : 'false');
      rm.querySelector('span').textContent = open ? 'Read less' : 'Read more';
      if (open) track('read_more');
      return;
    }
    var fe = t.closest('[data-fullview]');
    if (fe && fe.getAttribute('data-fullview')) { e.preventDefault(); openViewer(fe.getAttribute('data-fullview'), fe.getAttribute('data-alt') || fe.alt || ''); return; }
    var cp = t.closest('[data-act="copy"]');
    if (cp) {
      var url = ctx.url || location.href;
      var done = function () { var s = cp.querySelector('span'), o = s.textContent; s.textContent = 'Copied'; setTimeout(function () { s.textContent = o; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
      track('copy_link'); return;
    }
    var sh = t.closest('[data-share]');
    if (sh) {
      var p = sh.getAttribute('data-share'), u = ctx.url || location.href, ttl = ctx.title || d.title;
      var enc = encodeURIComponent(u), et = encodeURIComponent(ttl), win = '';
      track('share_' + p);
      if (p === 'native' && navigator.share) { navigator.share({ title: ttl, url: u }).catch(function () {}); return; }
      if (p === 'facebook') win = 'https://www.facebook.com/sharer/sharer.php?u=' + enc;
      else if (p === 'whatsapp') win = 'https://wa.me/?text=' + et + '%20' + enc;
      else if (p === 'twitter') win = 'https://twitter.com/intent/tweet?url=' + enc + '&text=' + et;
      else if (p === 'native' && navigator.clipboard) { navigator.clipboard.writeText(u); return; }
      if (win) w.open(win, '_blank', 'noopener,noreferrer,width=600,height=500');
      return;
    }
    var tr = t.closest('[data-track]');
    if (tr) track(tr.getAttribute('data-track'));
  });

  w.PZGMerit = { setCtx: function (c) { ctx = c; }, recordView: recordView, track: track, loadGeo: loadGeo, openViewer: openViewer, closeViewer: closeViewer };
})(window, document);
