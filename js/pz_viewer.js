/* Photo viewer for staff and ambassador pages. Reads #pzvData; the page calls PZViewer.open(index).
   The small version shows first; the main picture is loaded only when a photo is opened. */
(function (W, D) {
  'use strict';
  if (W.PZViewer) return;
  var node = D.getElementById('pzvData'), P;
  try { P = JSON.parse(node ? node.textContent : 'null'); } catch (e) { P = null; }
  if (!P || !P.items || !P.items.length) return;

  var root, ph, main, panel, count, prev, next, closeBtn;
  var at = 0, isOpen = false, token = 0, seen = null, last = null, pushed = false;

  function el(tag, cls, text) { var n = D.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function button(cls, label, text) { var b = el('button', cls, text); b.type = 'button'; b.setAttribute('aria-label', label); return b; }

  function build() {
    root = el('div', 'pzv'); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Photograph viewer');
    var box = el('div', 'pzv-box'), stage = el('div', 'pzv-stage');
    ph = el('img', 'pzv-ph'); ph.alt = ''; main = el('img', 'pzv-main'); main.draggable = false;
    prev = button('pzv-nav pzv-prev', 'Previous photograph', '‹'); next = button('pzv-nav pzv-next', 'Next photograph', '›');
    count = el('span', 'pzv-count'); panel = el('aside', 'pzv-panel'); panel.setAttribute('aria-live', 'polite');
    closeBtn = button('pzv-close', 'Close', '×');
    stage.append(ph, main, prev, next, count); box.append(stage, panel, closeBtn); root.appendChild(box); D.body.appendChild(root);
    prev.addEventListener('click', function () { move(-1); });
    next.addEventListener('click', function () { move(1); });
    closeBtn.addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    var x = null;
    stage.addEventListener('touchstart', function (e) { x = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (x === null) return; var d = x - e.changedTouches[0].clientX; x = null; if (Math.abs(d) > 48) move(d > 0 ? 1 : -1); }, { passive: true });
  }

  function icon(name) { var i = el('i', 'fas fa-' + name); i.setAttribute('aria-hidden', 'true'); return i; }
  function fact(ul, ic, label, v) {
    if (!v) return;
    var li = el('li'); li.title = label; li.appendChild(icon(ic));
    var t = el('span', '', String(v)); var sr = el('span', 'pzv-sr', label + ': '); li.append(sr, t); ul.appendChild(li);
  }
  function link() { var u = new URL(location.href); u.searchParams.set('photo', P.items[at].key); u.hash = ''; return u.toString(); }
  function ibtn(ic, label, cls) {
    var b = el('button', 'pzv-ib' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.appendChild(icon(ic)); return b;
  }
  function login() { location.href = '/auth/login'; }

  /* like: the page that opened the viewer says where to send it (P.likeUrl). A page without it shows no heart. */
  function like(i) {
    var it = P.items[i];
    if (!P.likeUrl || !it || !it.cl || !it.id) return Promise.resolve();
    var want = it.me ? 'unlike' : 'like';
    return fetch(P.likeUrl, {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ent: it.ent, id: it.id, action: want, page: location.pathname + location.search })
    })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.error === 'login') { login(); return; }
        if (!d || !d.success) return;
        it.me = want === 'like'; it.lk = d.likes_count != null ? d.likes_count : Math.max(0, (it.lk || 0) + (it.me ? 1 : -1));
        try { W.dispatchEvent(new CustomEvent('pzv:like', { detail: { i: i, lk: it.lk, me: it.me } })); } catch (e) { }
        if (isOpen && at === i) info(it);
      }).catch(function () { });
  }

  function shareUrl(kind) {
    var it = P.items[at], u = encodeURIComponent(link()), t = encodeURIComponent((it.t || 'Photograph') + ' by ' + (P.name || ''));
    if (kind === 'facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + u;
    if (kind === 'whatsapp') return 'https://wa.me/?text=' + t + '%20' + u;
    if (kind === 'x') return 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t;
    return '';
  }

  function info(it) {
    panel.textContent = '';
    var head = el('div', 'pzv-head');
    head.appendChild(el('h2', 'pzv-title', it.t || 'Photograph'));
    panel.appendChild(head);
    var person = el('div', 'pzv-person'), av = el('span', 'pzv-av'), who = el('div');
    if (P.avatar) { var i = el('img'); i.src = P.avatar; i.alt = ''; av.appendChild(i); }
    who.append(el('b', '', P.name || ''), el('small', '', P.role || ''));
    person.append(av, who); panel.appendChild(person);

    /* the visual description (it.vi) is only for search on the server; it is never shown here */
    var row = el('div', 'pzv-icons');
    if (P.likeUrl && it.id) {
      var lb = ibtn(it.me ? 'heart' : 'heart', it.me ? 'Remove your like' : 'Like this photo', 'pzv-like' + (it.me ? ' on' : ''));
      lb.firstChild.className = (it.me ? 'fas' : 'far') + ' fa-heart';
      lb.appendChild(el('span', 'pzv-n', it.lk > 0 ? String(it.lk) : ''));
      if (!it.cl) { lb.disabled = true; lb.title = 'You cannot like this photo'; }
      lb.addEventListener('click', function () { like(at); });
      row.appendChild(lb);
    }
    if (it.key && it.id) {
      var cp = ibtn('link', 'Copy link');
      cp.addEventListener('click', function () {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(link()).then(function () { cp.firstChild.className = 'fas fa-check'; cp.title = 'Link copied'; act('copy'); setTimeout(function () { cp.firstChild.className = 'fas fa-link'; cp.title = 'Copy link'; }, 1800); }, function () { });
      });
      row.appendChild(cp);
      [['facebook-f', 'Share on Facebook', 'facebook', 'fab'], ['whatsapp', 'Share on WhatsApp', 'whatsapp', 'fab'], ['x-twitter', 'Share on X', 'x', 'fab']].forEach(function (s) {
        var a = ibtn(s[0], s[1]); a.firstChild.className = s[3] + ' fa-' + s[0];
        a.addEventListener('click', function () { W.open(shareUrl(s[2]), '_blank', 'noopener,noreferrer'); act('share'); });
        row.appendChild(a);
      });
      var qbox = el('div', 'pzv-qr'); qbox.hidden = true;
      var qb = ibtn('qrcode', 'Show the QR code'); qb.setAttribute('aria-expanded', 'false');
      qb.addEventListener('click', function () {
        var open = qbox.hidden; qbox.hidden = !open; qb.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && !qbox.firstChild) {
          qbox.textContent = 'Making the code…';
          loadQR(function () {
            qbox.textContent = '';
            if (!W.QRCode || !W.QRCode.toCanvas) { qbox.textContent = 'The QR code is not available. Use Copy link.'; return; }
            var cv = D.createElement('canvas'); qbox.appendChild(cv);
            W.QRCode.toCanvas(cv, link(), { width: 176, margin: 2 }, function () { });
            qbox.appendChild(el('small', '', 'Scan to open this photo'));
          });
        }
      });
      row.appendChild(qb);
      if (navigator.share) {
        var sh = ibtn('share-nodes', 'More share options');
        sh.addEventListener('click', function () { navigator.share({ title: (it.t || 'Photograph') + ' | ' + (P.name || ''), url: link() }).then(function () { act('share'); }, function () { }); });
        row.appendChild(sh);
      }
      if (it.link) { var pg = el('a', 'pzv-ib'); pg.href = it.link; pg.title = 'Open the gallery page of this photo'; pg.setAttribute('aria-label', 'Open the gallery page of this photo'); pg.appendChild(icon('up-right-from-square')); row.appendChild(pg); }
      if (it.id && it.ent && !P.owner) {
        var rp = ibtn('flag', 'Report this photo', 'pzv-report');
        rp.addEventListener('click', function () { if (W.PZReport) W.PZReport.open({ ent: it.ent, id: it.id }); });
        row.appendChild(rp);
      }
    }
    if (row.children.length) panel.appendChild(row);
    if (qbox) panel.appendChild(qbox);

    var ul = el('ul', 'pzv-facts');
    fact(ul, 'camera', 'Camera', it.cam); fact(ul, 'circle-dot', 'Lens', it.ln); fact(ul, 'ruler-horizontal', 'Focal length', it.fl);
    fact(ul, 'circle-half-stroke', 'Aperture', it.ap); fact(ul, 'stopwatch', 'Shutter speed', it.sh); fact(ul, 'gauge-high', 'ISO', it.iso ? 'ISO ' + it.iso : '');
    fact(ul, 'calendar', 'Taken', it.cap); fact(ul, 'location-dot', 'Place', it.lo); fact(ul, 'expand', 'Resolution', it.res);
    fact(ul, 'fingerprint', 'Photo ID', it.uid); fact(ul, 'eye', 'Views', it.v > 0 ? (W.ImgTrack && W.ImgTrack.fmt ? W.ImgTrack.fmt(it.v) : String(it.v)) : '');
    if (ul.children.length) panel.appendChild(ul);
    panel.scrollTop = 0;
  }

  var qrLoading = null;
  function loadQR(done) {
    if (W.QRCode) return done();
    if (!qrLoading) { qrLoading = []; var s = D.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/vendor/qrcode/1.5.1/qrcode.js'; s.onload = s.onerror = function () { var q = qrLoading; qrLoading = null; q.forEach(function (f) { f(); }); }; D.head.appendChild(s); }
    qrLoading.push(done);
  }
  function act(name) { var it = P.items[at]; if (W.ImgTrack && W.ImgTrack.act && it.id) W.ImgTrack.act(name, it.id, { ent: it.ent, surface: P.surface, src: 'viewer' }); }

  function endView() { if (seen) { try { seen.end(); } catch (e) { } seen = null; } }

  function show(nav) {
    var it = P.items[at], my = ++token;
    endView();
    main.classList.remove('rdy'); main.removeAttribute('src'); main.alt = it.a || '';
    ph.src = it.th || it.u;
    var im = new Image();
    im.onload = im.onerror = function () { if (my !== token) return; main.onload = function () { if (my === token) main.classList.add('rdy'); }; main.src = it.u; };
    im.src = it.u;
    count.textContent = (at + 1) + ' of ' + P.items.length;
    prev.hidden = next.hidden = P.items.length < 2;
    info(it);
    if (W.ImgTrack && W.ImgTrack.view && it.id) seen = W.ImgTrack.view({ id: it.id, ent: it.ent, el: main, surface: P.surface, src: 'viewer', nav: nav || 'open' });
    try { history.replaceState(history.state, '', it.id ? link() : location.href); } catch (e) { }
  }

  function open(i, fromAddress) {
    if (!root) build();
    at = ((i % P.items.length) + P.items.length) % P.items.length;
    if (!isOpen) {
      isOpen = true; last = D.activeElement; pushed = false;
      if (!fromAddress) { try { history.pushState({ pzv: 1 }, '', location.href); pushed = true; } catch (e) { } }
      root.hidden = false; D.documentElement.classList.add('pzv-open');
    }
    show(fromAddress ? 'deeplink' : 'open');
    closeBtn.focus();
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false; token++; endView(); root.hidden = true; main.removeAttribute('src'); D.documentElement.classList.remove('pzv-open');
    var u = new URL(location.href);
    if (u.searchParams.has('photo')) { u.searchParams.delete('photo'); try { history.replaceState(null, '', u.toString()); } catch (e) { } }
    if (last && last.focus) { try { last.focus({ preventScroll: true }); } catch (e) { } }
  }
  function close() {
    if (pushed) { pushed = false; history.back(); setTimeout(hide, 300); } else hide();
  }
  function move(d) { at = (at + d + P.items.length) % P.items.length; show(d > 0 ? 'next' : 'prev'); }

  W.addEventListener('popstate', function () { if (isOpen) { pushed = false; hide(); } });
  D.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft') move(-1);
    else if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'Tab') {                       // keep the keyboard inside the viewer
      var f = Array.prototype.filter.call(root.querySelectorAll('button, a[href]'), function (n) { return !n.hidden; });
      if (!f.length) return;
      var i = f.indexOf(D.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }, true);

  W.PZViewer = { open: open, close: close, like: like };

  /* a shared link or a search result: /staff/name?photo=12 */
  function fromAddress() {
    var want = new URL(location.href).searchParams.get('photo');
    if (!want) return;
    for (var i = 0; i < P.items.length; i++) if (String(P.items[i].key) === want || String(P.items[i].k2 || '') === want) { open(i, true); return; }
  }
  if (D.readyState === 'complete') fromAddress(); else W.addEventListener('load', fromAddress);
})(window, document);
