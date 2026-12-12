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

  function spec(dl, k, v) { if (!v) return; var d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.appendChild(d); }
  function link() { var u = new URL(location.href); u.searchParams.set('photo', P.items[at].key); u.hash = ''; return u.toString(); }

  function info(it) {
    panel.textContent = '';
    panel.appendChild(el('h2', 'pzv-title', it.t || 'Photograph'));
    var person = el('div', 'pzv-person'), av = el('span', 'pzv-av'), who = el('div');
    if (P.avatar) { var i = el('img'); i.src = P.avatar; i.alt = ''; av.appendChild(i); }
    who.append(el('b', '', P.name || ''), el('small', '', P.role || ''));
    person.append(av, who); panel.appendChild(person);
    /* the visual description (it.vi) is only for search on the server; it is never shown here */
    var dl = el('dl', 'pzv-specs');
    spec(dl, 'Camera', it.cam); spec(dl, 'Lens', it.ln); spec(dl, 'Settings', it.st); spec(dl, 'Location', it.lo); spec(dl, 'Taken', it.cap); spec(dl, 'Photo ID', it.uid); spec(dl, 'Views', it.v > 0 ? (W.ImgTrack && W.ImgTrack.fmt ? W.ImgTrack.fmt(it.v) : String(it.v)) : '');
    if (dl.children.length) panel.appendChild(dl);
    var acts = el('div', 'pzv-btns');
    if (it.key && it.id) {
      var cp = el('button', 'pzv-btn', 'Copy link'); cp.type = 'button';
      cp.addEventListener('click', function () {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(link()).then(function () { cp.textContent = 'Link copied'; act('copy'); }, function () { });
      });
      acts.appendChild(cp);
      if (navigator.share) {
        var sh = el('button', 'pzv-btn', 'Share'); sh.type = 'button';
        sh.addEventListener('click', function () { navigator.share({ title: (it.t || 'Photograph') + ' | ' + (P.name || ''), url: link() }).then(function () { act('share'); }, function () { }); });
        acts.appendChild(sh);
      }
    }
    if (it.key && it.id) {
      var qb = el('button', 'pzv-btn', 'QR code'); qb.type = 'button'; qb.setAttribute('aria-expanded', 'false');
      var qbox = el('div', 'pzv-qr'); qbox.hidden = true;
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
      acts.appendChild(qb); panel.__qr = qbox;
    }
    if (it.link) { var a = el('a', 'pzv-btn', 'Open photo page'); a.href = it.link; acts.appendChild(a); }
    if (it.id && it.ent) {
      var rp = el('button', 'pzv-btn', 'Report'); rp.type = 'button';
      rp.addEventListener('click', function () { if (W.PZReport) W.PZReport.open({ ent: it.ent, id: it.id }); });
      acts.appendChild(rp);
    }
    if (acts.children.length) panel.appendChild(acts);
    if (panel.__qr) { panel.appendChild(panel.__qr); panel.__qr = null; }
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

  W.PZViewer = { open: open, close: close };

  /* a shared link or a search result: /staff/name?photo=12 */
  function fromAddress() {
    var want = new URL(location.href).searchParams.get('photo');
    if (!want) return;
    for (var i = 0; i < P.items.length; i++) if (String(P.items[i].key) === want) { open(i, true); return; }
  }
  if (D.readyState === 'complete') fromAddress(); else W.addEventListener('load', fromAddress);
})(window, document);
