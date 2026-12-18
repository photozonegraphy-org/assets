/* gallery_honeycomb.js: the "honeycomb" layout of the gallery (phones and computers).
 * Loaded by general_gallery.js only when the person picks honeycomb (or already did before).
 *
 *   layout     photos sit on a hexagon lattice, best-ranked photo in the middle, spiralling outwards. The lattice is
 *              filled from the SAME list the grid uses (allImages), so filters, search, feeds and sorting just work.
 *   motion     drag with inertia, then snap to the nearest photo. Size and opacity depend on the distance from the middle.
 *   loading    only tiles on screen exist (a recycled pool). A tile loads its small picture (thumb_url) once it is big
 *              enough to see and the camera is slow. The full picture (image_url) loads ONLY for the middle tile,
 *              after DWELL ms (1 second) of stillness, and never on data saver / 2G. At most 4 full pictures are kept.
 *              The next page is requested when the lattice runs low (same call the grid's infinite scroll uses).
 *   analytics  nothing new is invented. A tile gets the usual data-imgt-* attributes (surface "gallery", same lane and
 *              position as the grid) only while it is big, clear and its small picture has loaded; img_track.js then
 *              applies its own 50% / 1 s / de-dup rules. Tiles that fly past are never counted. Opening a photo uses the
 *              same modal, so views, heartbeats and "for you" learning behave exactly as in the grid.
 */
(function () {
  'use strict';
  var G = window.PZGal;
  if (!G) return;

  var D = document, HTML = D.documentElement;
  var DWELL = 1000, MAX_HD = 4, MORE_AHEAD = 14;
  var OMEGA = 9, FAST = 320;                     // spring stiffness (1/s); "fast" = faster than this many px/s
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var wrap, bar, af, msg, hint;
  var on = false, raf = 0, lastT = 0;
  var W = 0, H = 0, BASE = 92, DX = 92, DY = 79.7;
  var cam = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, target = null, dragging = false;
  var cells = [], ringK = 0;                     // spiral order: cells[i] = [q, r] is where allImages[i] lives
  var pool = new Map();                          // cell index -> tile
  var dwellI = -1, dwellAt = 0;
  var hdList = [];
  var hintShown = false, ro = null;

  function el(tag, cls) { var e = D.createElement(tag); if (cls) e.className = cls; return e; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function speed() { return Math.hypot(vel.x, vel.y); }
  function posOf(i) { var c = cells[i]; return [DX * (c[0] + c[1] / 2), DY * c[1]]; }

  /* ---------------------------------------------------------------- lattice */
  function ensureCells(n) {
    if (!cells.length) cells.push([0, 0]);
    while (cells.length < n) {
      ringK++;
      var q = -ringK, r = ringK;                  // start of ring k = direction 4 times k
      for (var d = 0; d < 6; d++) for (var j = 0; j < ringK; j++) {
        cells.push([q, r]);
        q += DIRS[d][0]; r += DIRS[d][1];
      }
    }
  }
  function ringOf(i) {                            // ring number of cell index i
    var k = 0; while (3 * k * (k + 1) + 1 <= i) k++;
    return k;
  }
  function nearestCell(x, y) {
    var n = G.images().length, best = -1, bd = 1e12;
    ensureCells(n);
    for (var i = 0; i < n; i++) { var p = posOf(i), d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < bd) { bd = d; best = i; } }
    return best < 0 ? null : { i: best, x: posOf(best)[0], y: posOf(best)[1] };
  }

  /* ---------------------------------------------------------------- tiles */
  function thumbOf(img) { return img.thumb_url || img.image_url; }
  function altOf(img) { return img.alt_text || img.title || ('Photo by ' + (img.full_name || 'a photographer')); }
  function detailOK() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return !(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
  }

  function mkTile(i) {
    var e = el('div', 'hc-t');
    var t = { el: e, i: i, id: 0, thumb: el('img', 'hc-i'), det: el('img', 'hc-d'), cap: el('div', 'hc-cap'), ring: null, loaded: false, want: false, cnt: false, dw: false, hd: false };
    t.thumb.decoding = 'async'; t.thumb.draggable = false;
    t.det.decoding = 'async'; t.det.draggable = false; t.det.alt = ''; t.det.setAttribute('aria-hidden', 'true');
    t.thumb.addEventListener('load', function () { if (t.want && t.thumb.naturalWidth > 0) { t.loaded = true; e.classList.add('ld'); wake(); } });
    t.thumb.addEventListener('error', function () { t.want = false; });
    t.det.addEventListener('load', function () { if (t.det.getAttribute('src') && t.det.naturalWidth > 0) { e.classList.add('hd'); } });
    var svg = D.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'hc-ring'); svg.setAttribute('viewBox', '0 0 100 100');
    var c = D.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', '50'); c.setAttribute('cy', '50'); c.setAttribute('r', '46'); c.setAttribute('pathLength', '100');
    c.setAttribute('stroke-dasharray', '0 100'); c.setAttribute('transform', 'rotate(-90 50 50)');
    svg.appendChild(c); t.ring = c;
    e.appendChild(t.thumb); e.appendChild(t.det); e.appendChild(t.cap); e.appendChild(svg);
    return t;
  }
  function bind(t, img) {                         // (re)point a tile at a photo
    setCnt(t, false);
    dropPics(t);
    t.id = img.id; t.loaded = false; t.want = false; t.dw = false; t.hd = false;
    t.el.classList.remove('ld', 'hd', 'dw', 'cp');
    t.ring.setAttribute('stroke-dasharray', '0 100');
    t.thumb.alt = altOf(img);
    t.cap.textContent = '';
    var av;                                         // photographer's picture; its file is fetched only when the caption shows
    if (img.profile_image) { av = el('img', 'hc-ava'); av.alt = ''; av.decoding = 'async'; av.setAttribute('data-src', img.profile_image); }
    else { av = el('span', 'hc-ava'); av.textContent = (img.full_name || '?').charAt(0).toUpperCase(); }
    var tx = el('div', 'hc-txt');
    var b = el('b'); b.textContent = img.title || 'Untitled';
    var s = el('span'); s.textContent = img.full_name || '';
    tx.appendChild(b); tx.appendChild(s);
    t.cap.appendChild(av); t.cap.appendChild(tx);
  }
  function dropPics(t) {                          // stop downloads nobody needs any more
    if (t.thumb.getAttribute('src')) t.thumb.removeAttribute('src');
    if (t.det.getAttribute('src')) t.det.removeAttribute('src');
    var k = hdList.indexOf(t); if (k >= 0) hdList.splice(k, 1);
  }
  function killTile(t) {
    setCnt(t, false);
    if (t.i === dwellI) dwellI = -1;
    dropPics(t);
    if (t.el.parentNode) t.el.parentNode.removeChild(t.el);
  }
  function clearTiles() { pool.forEach(killTile); pool.clear(); hdList = []; dwellI = -1; }

  /* The universal tracker (img_track.js) watches [data-imgt-id]. Put it on a tile only while a person could really see the photo. */
  function setCnt(t, flag, img, idx) {
    if (t.cnt === flag) return;
    t.cnt = flag;
    var e = t.el;
    if (flag) {
      e.dataset.imgtVariant = G.variant ? G.variant(img) : 'thumb'; e.dataset.imgtSurface = G.surface ? G.surface() : 'gallery'; e.dataset.imgtSrc = G.feed(); e.dataset.imgtPos = idx;
      e.dataset.imgtId = img.id;
    } else {
      delete e.dataset.imgtId;
      delete e.dataset.imgtVariant; delete e.dataset.imgtSurface; delete e.dataset.imgtSrc; delete e.dataset.imgtPos;
    }
  }

  function startDetail(t, img) {
    if (!detailOK() || !img.image_url || img.image_url === thumbOf(img) && !img.thumb_url) return;
    if (t.det.getAttribute('src') === img.image_url) return;
    t.det.src = img.image_url;
    hdList.push(t);
    while (hdList.length > MAX_HD) {
      var old = hdList.shift();
      old.el.classList.remove('hd');
      if (old.det.getAttribute('src')) old.det.removeAttribute('src');
    }
  }
  function showAva(t) {
    var a = t.cap.firstChild;
    if (a && a.tagName === 'IMG' && !a.getAttribute('src')) a.src = a.getAttribute('data-src');
  }
  function clearDwell() {
    if (dwellI >= 0) {
      var t = pool.get(dwellI);
      if (t) { t.el.classList.remove('dw', 'cp'); t.dw = false; t.ring.setAttribute('stroke-dasharray', '0 100'); }
    }
    dwellI = -1;
  }

  /* ---------------------------------------------------------------- frame */
  function wake() { if (on && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0;
    if (!on) return;
    var paused = G.modalOpen();
    var imgs = G.images(), n = imgs.length;
    ensureCells(n);

    if (paused) {                                   // a photo is open on top: nothing behind it may be counted
      pool.forEach(function (t) { setCnt(t, false); });
      clearDwell();
      return;                                       // the modal observer wakes us when it closes
    }

    /* physics: time based (same feel at 60 and 120 Hz). After a flick the camera is pulled to the nearest photo by a
       critically damped spring that starts with the finger's speed, so there is no jump between "gliding" and "snapping". */
    var dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 0.016; lastT = now;
    if (!dragging) {
      if (!target && speed() > 0) target = nearestCell(cam.x, cam.y);
      if (target) {
        if (REDUCE) { cam.x = target.x; cam.y = target.y; vel.x = vel.y = 0; target = null; }
        else {
          var w = OMEGA;
          vel.x += (-w * w * (cam.x - target.x) - 2 * w * vel.x) * dt; vel.y += (-w * w * (cam.y - target.y) - 2 * w * vel.y) * dt;
          cam.x += vel.x * dt; cam.y += vel.y * dt;
          if (Math.hypot(target.x - cam.x, target.y - cam.y) < 0.4 && speed() < 12) { cam.x = target.x; cam.y = target.y; vel.x = vel.y = 0; target = null; }
        }
      }
    }
    if (n) {                                        // stay near the photos that exist
      var maxR = (ringOf(n - 1) + 0.6) * DX, rr = Math.hypot(cam.x, cam.y);
      if (rr > maxR) { cam.x *= maxR / rr; cam.y *= maxR / rr; }
    }

    /* render */
    var cx = W / 2, cy = H / 2, seen = {}, fast = speed() > FAST, PUSH = 0.45;
    var center = -1, cd = 1e12, needMore = false;
    for (var i = 0; i < n; i++) {
      var p = posOf(i), ox = p[0] - cam.x, oy = p[1] - cam.y, od = Math.hypot(ox, oy);
      /* lens: photos near the middle are pushed slightly outwards so the big middle photo has room and nothing overlaps oddly */
      var m = 1 + PUSH * (1 - sm(Math.min(1, od / (2.2 * DX)))), sx = cx + ox * m, sy = cy + oy * m;
      if (sx < -BASE * 1.3 || sx > W + BASE * 1.3 || sy < -BASE * 1.3 || sy > H + BASE * 1.3) continue;
      if (i >= n - MORE_AHEAD) needMore = true;
      var d = od * m, s = 1.45 - 0.45 * sm(Math.min(1, d / (2 * DX)));
      var op = 1 - 0.75 * sm(Math.max(0, Math.min(1, (d / DX - 1.9) / 1.6)));
      var img = imgs[i], t = pool.get(i);
      if (!t) { t = mkTile(i); pool.set(i, t); wrap.appendChild(t.el); t.id = -1; }
      if (t.id !== img.id) bind(t, img);
      seen[i] = 1;
      t.el.style.transform = 'translate(' + (sx - BASE / 2).toFixed(1) + 'px,' + (sy - BASE / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
      t.el.style.opacity = op.toFixed(2);
      t.el.style.zIndex = Math.round(s * 100);
      if (!t.want && !fast && BASE * s >= 44) { t.want = true; t.thumb.src = thumbOf(img); }
      var seeable = t.loaded && s >= (t.cnt ? 0.9 : 1.0) && op >= (t.cnt ? 0.7 : 0.8);
      setCnt(t, seeable, img, i);
      if (d < cd) { cd = d; center = i; }
    }
    pool.forEach(function (t, i) { if (!seen[i]) { killTile(t); pool.delete(i); } });

    /* stay still on the middle photo: ring fills, then caption + full picture */
    var still = !dragging && !target && speed() < 15, keepGoing = false;
    if (center >= 0 && still && cd < DX * 0.3) {
      var ct = pool.get(center);
      if (dwellI !== center) { clearDwell(); dwellI = center; dwellAt = now; ct.el.classList.add('dw'); }
      var pr = Math.min(1, (now - dwellAt) / (REDUCE ? 400 : DWELL));
      ct.ring.setAttribute('stroke-dasharray', (pr * 100).toFixed(1) + ' 100');
      if (pr >= 1) {
        if (!ct.dw) { ct.dw = true; ct.el.classList.remove('dw'); ct.el.classList.add('cp'); showAva(ct); startDetail(ct, imgs[center]); }
      } else keepGoing = true;
    } else if (dwellI >= 0) clearDwell();

    if (needMore && G.hasMore() && !G.loading()) G.more();
    msg.hidden = !(n === 0 && !G.loading());
    msg.textContent = 'No photos found. Try a different filter or search.';
    wrap.classList.toggle('hc-wait', n === 0 && G.loading());

    if (dragging || target || keepGoing) raf = requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- pointer */
  var pid = null, px = 0, py = 0, moved = 0, hist = [];
  function onDown(e) {
    if (pid !== null) return;
    pid = e.pointerId; try { wrap.setPointerCapture(pid); } catch (er) { }
    dragging = true; moved = 0; target = null; vel.x = vel.y = 0; px = e.clientX; py = e.clientY; wheelT && clearTimeout(wheelT);
    hist = [[performance.now(), e.clientX, e.clientY]];
    wake();
  }
  function onMove(e) {
    if (!dragging || e.pointerId !== pid) return;
    var dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
    cam.x -= dx; cam.y -= dy; moved += Math.abs(dx) + Math.abs(dy);
    hist.push([performance.now(), e.clientX, e.clientY]); if (hist.length > 6) hist.shift();
    liveVel();
    if (!hintShown && moved > 20) { hintShown = true; hint.classList.add('off'); try { localStorage.setItem('pzHoneyHint', '1'); } catch (er) { } }
    wake();
  }
  function onUp(e) {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false; pid = null;
    if (e.type === 'pointercancel') { target = nearestCell(cam.x, cam.y); wake(); return; }
    if (moved < 8) {                                // a tap
      var node = D.elementFromPoint(e.clientX, e.clientY), host = node && node.closest ? node.closest('.hc-t') : null, hit = null;
      pool.forEach(function (t) { if (t.el === host) hit = t; });
      if (hit) {
        var p = posOf(hit.i), img = G.images()[hit.i];
        if (img && Math.hypot(cam.x - p[0], cam.y - p[1]) < DX * 0.4) { G.open(img.id); return; }
        target = { i: hit.i, x: p[0], y: p[1] };
      } else target = nearestCell(cam.x, cam.y);
      wake(); return;
    }
    liveVel();
    if (hist.length && performance.now() - hist[hist.length - 1][0] > 90) { vel.x = vel.y = 0; }   // finger rested before lifting
    var lx = cam.x + vel.x * 0.16, ly = cam.y + vel.y * 0.16;                                      // where the momentum is heading
    target = nearestCell(lx, ly) || nearestCell(cam.x, cam.y);
    wake();
  }
  function liveVel() {                            // finger speed in px/s from the last ~80 ms
    var b = hist[hist.length - 1], a = hist[0];
    for (var i = hist.length - 1; i >= 0; i--) { if (b[0] - hist[i][0] <= 80) a = hist[i]; else break; }
    var dt = Math.max(16, b[0] - a[0]);
    vel.x = -(b[1] - a[1]) / dt * 1000; vel.y = -(b[2] - a[2]) / dt * 1000;
    var sp = speed(); if (sp > 2600) { vel.x *= 2600 / sp; vel.y *= 2600 / sp; }
  }
  var wheelT = 0;                                 // laptops: two-finger scroll / mouse wheel moves the camera, then it settles
  function onWheel(e) {
    e.preventDefault();
    if (G.modalOpen()) return;
    var k = e.deltaMode === 1 ? 16 : 1;
    cam.x += e.deltaX * k; cam.y += e.deltaY * k; target = null; vel.x = vel.y = 0;
    if (!hintShown) { hintShown = true; hint.classList.add('off'); try { localStorage.setItem('pzHoneyHint', '1'); } catch (er) { } }
    clearTimeout(wheelT);
    wheelT = setTimeout(function () { target = nearestCell(cam.x, cam.y); wake(); }, 140);
    wake();
  }

  /* ---------------------------------------------------------------- sizing */
  function place() {                              // the layer sits under the sticky filter bar
    if (!wrap) return;
    var b = bar ? bar.getBoundingClientRect().bottom : 0;
    if (af && af.classList.contains('show')) b = Math.max(b, af.getBoundingClientRect().bottom);
    wrap.style.top = Math.max(0, Math.round(b)) + 'px';
    var r = wrap.getBoundingClientRect(); W = r.width; H = r.height;
    DX = Math.max(160, Math.min(340, Math.round(Math.min(W, H) * 0.5)));    // slot size: big on laptops too
    BASE = Math.round(DX * 0.92);                                          // tile size: nearly fills its slot, so the lattice looks like a mosaic
    DY = DX * 0.866;
    wrap.style.setProperty('--hc', BASE + 'px');
    wake();
  }

  /* ---------------------------------------------------------------- public */
  function build() {
    wrap = el('div', 'hc-wrap'); wrap.id = 'hcWrap'; wrap.hidden = true;
    wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'Photos in honeycomb view. Drag or scroll to explore, click the centre photo to open it. Switch to grid with the layout buttons.');
    msg = el('div', 'hc-msg'); msg.hidden = true;
    hint = el('div', 'hc-hint'); hint.textContent = 'Drag or scroll in any direction';
    try { if (localStorage.getItem('pzHoneyHint') === '1') { hint.className += ' off'; hintShown = true; } } catch (e) { }
    wrap.appendChild(msg); wrap.appendChild(hint);
    D.body.appendChild(wrap);
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    bar = D.getElementById('gxBar'); af = D.getElementById('afBar');
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (on) place(); }); if (bar) ro.observe(bar); if (af) ro.observe(af); }
    window.addEventListener('resize', function () { if (on) place(); });
    D.addEventListener('visibilitychange', function () { if (!D.hidden) wake(); });
    var modal = D.getElementById('modal');          // wake up when the photo window closes
    if (modal && window.MutationObserver) new MutationObserver(function () { if (on) { if (G.modalOpen()) wake(); else { wake(); } } }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  var API = {
    enable: function () {
      if (!wrap) build();
      on = true;
      HTML.classList.add('gx-honey');
      window.scrollTo(0, 0);
      wrap.hidden = false;
      place();
      wake();
    },
    disable: function () {
      on = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      HTML.classList.remove('gx-honey');
      if (wrap) { wrap.hidden = true; clearTiles(); }
      dragging = false; pid = null; target = null; vel.x = vel.y = 0;
    },
    reset: function () {                            // new filter / search / feed: start from the middle again
      if (!wrap) return;
      clearTiles(); cam.x = cam.y = 0; vel.x = vel.y = 0; target = null;
      wake();
    },
    wake: wake,
    isOn: function () { return on; }
  };
  G.hc = API;
})();
