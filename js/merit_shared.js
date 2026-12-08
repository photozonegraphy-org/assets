/**
 * merit_shared.js v3: used by merit_contest.php (modal) and merit_entry.php (standalone page).
 *  - API helper that learns once per session whether the server serves endpoints with or without ".php",
 *    so POSTs are never wasted on a redirect.
 *  - Non-blocking view tracking; counters are applied from whatever arrives first.
 *  - Full-size viewer (500px style), Read more, copy/share, location row.
 * Everything uses event delegation, so markup injected into the modal later works too.
 */
(function (w, d) {
  'use strict';
  var ctx = { type: '', id: 0, url: '', title: '' };

  /* ── API ── */
  var ext = null, learnP = null;
  try { ext = sessionStorage.getItem('pzg_ext'); } catch (e) {}
  function path(name, qs) { return '/' + name + (ext === '' ? '' : '.php') + (qs ? '?' + qs : ''); }
  function learn(r) {
    if (!r) return;
    var v = r.redirected && r.url ? (/\.php(\?|$)/.test(r.url) ? '.php' : '') : (ext === null ? '.php' : ext);
    ext = v; try { sessionStorage.setItem('pzg_ext', v); } catch (e) {}
  }
  function get(name, qs) {
    return fetch(path(name, qs), { credentials: 'same-origin' })
      .then(function (r) { learn(r); return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function resolve() { if (ext !== null) return Promise.resolve(); return learnP || (learnP = get('merit_view_ajax', 'probe=1')); }
  function post(name, data) {
    var fd = new FormData();
    Object.keys(data).forEach(function (k) { fd.append(k, data[k]); });
    return resolve().then(function () {
      var opts = { method: 'POST', body: fd, keepalive: true, credentials: 'same-origin' };
      return fetch(path(name), opts).then(function (r) { if (r.redirected && r.url) { learn(r); return fetch(r.url, opts); } return r; });
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  /* ── counters ── */
  function fmt(n) { n = parseInt(n, 10) || 0; return n > 0 ? n.toLocaleString() : '\u2014'; }
  function compact(n) { n = parseInt(n, 10) || 0; return n >= 1000 ? (Math.round(n / 100) / 10) + 'k' : String(n); }
  function applyStats(s, root) {
    if (!s) return;
    root = root || d;
    ['views', 'impressions', 'likes', 'comments'].forEach(function (k) {
      root.querySelectorAll('[data-stat="' + k + '"]').forEach(function (el) { el.textContent = fmt(s[k]); el.classList.remove('is-loading'); });
    });
  }
  function applyStatsMap() { /* views are shown inside the modal only, never on the grid */ }
  function refHost() { try { return d.referrer ? new URL(d.referrer).host : ''; } catch (e) { return ''; } }

  /* The first open in a session records a view; later opens only refresh. Never blocks the UI. */
  function recordView(type, id, surface, root) {
    var key = 'pzg_mv_' + type + '_' + id, seen = false;
    try { seen = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) {}
    return post('merit_view_ajax', { type: type, id: id, event: seen ? 'peek' : 'view', surface: surface, ref: refHost() })
      .then(function (r) { if (r && r.stats) applyStats(r.stats, root); return r; });
  }
  function track(event) { if (ctx.id) post('merit_view_ajax', { type: ctx.type, id: ctx.id, event: event }); }

  function loadGeo(type, id, mount) {
    if (!mount) return;
    get('merit_geo_ajax', 'type=' + encodeURIComponent(type) + '&id=' + encodeURIComponent(id))
      .then(function (j) { if (j && j.html && mount.isConnected) mount.innerHTML = j.html; });
  }

  /* Third-party chat bubble must not sit on top of the modal/viewer. */
  var chatHidden = 0;
  function hideChat() { chatHidden++; try { w.Tawk_API && w.Tawk_API.hideWidget && w.Tawk_API.hideWidget(); } catch (e) {} }
  function showChat() { chatHidden = Math.max(0, chatHidden - 1); if (!chatHidden) { try { w.Tawk_API && w.Tawk_API.showWidget && w.Tawk_API.showWidget(); } catch (e) {} } }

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
    fv.hidden = false; prevOverflow = d.body.style.overflow; d.body.style.overflow = 'hidden'; hideChat();
    fv.querySelector('.fv-close').focus();
    track('fullscreen');
  }
  function closeViewer() { if (!fv || fv.hidden) return; fv.hidden = true; d.body.style.overflow = prevOverflow; showChat(); }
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
    var qb = t.closest('[data-act="qr"]');
    if (qb) {
      var box = qb.closest('.mm-body, .sa-info, body').querySelector('[data-qr]'); if (!box) return;
      var open = box.hasAttribute('hidden'); qb.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) { box.setAttribute('hidden', ''); return; }
      box.removeAttribute('hidden');
      var cv = box.querySelector('canvas'), link = ctx.url || location.href;
      if (window.QRCode && cv && cv.getAttribute('data-for') !== link) { QRCode.toCanvas(cv, link, { width: 192, margin: 4 }, function () {}); cv.setAttribute('data-for', link); }
      track('qr_open'); return;
    }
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

  w.PZGMerit = {
    setCtx: function (c) { ctx = c; }, get: get, post: post, recordView: recordView, track: track, loadGeo: loadGeo,
    applyStats: applyStats, applyStatsMap: applyStatsMap, openViewer: openViewer, closeViewer: closeViewer, hideChat: hideChat, showChat: showChat,
  };
})(window, document);
