/**
 * PhotoZone Cloud — viewer toolkit (shared by the Cloud viewer and client galleries)
 *   PZCViewer.image(box, opts)  zoom (wheel / pinch / double-tap), pan, swipe, edge double-tap = prev/next
 *   PZCViewer.video(box, opts)  proper player: autoplay, loop / stop / next-on-end, speed, volume, keyboard shortcuts
 *   PZCViewer.cache             recently viewed originals are kept in the browser (Cache Storage, LRU) so they re-open instantly
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h;

/* ---------------------------------------------------------------- recent-image cache */
const CACHE = 'pzc-img-v1', IDX = 'pzc_cache_idx';
const idx = () => { try { return JSON.parse(localStorage.getItem(IDX) || '[]'); } catch (_) { return []; } };
const saveIdx = (a) => { try { localStorage.setItem(IDX, JSON.stringify(a)); } catch (_) {} };
const limitBytes = () => (Number(localStorage.getItem('pzc_cache_mb')) || 250) * 1048576;
const reqFor = (k) => new Request(location.origin + '/__pzc/' + encodeURIComponent(k));
const cache = {
  async get(k) {
    if (!window.caches) return null;
    try { const r = await (await caches.open(CACHE)).match(reqFor(k)); if (!r) return null; const a = idx(), e = a.find((x) => x.k === k); if (e) { e.t = Date.now(); saveIdx(a); } return await r.blob(); }
    catch (_) { return null; }
  },
  async put(k, blob) {
    if (!window.caches || blob.size > 60 * 1048576) return;
    try {
      const c = await caches.open(CACHE);
      await c.put(reqFor(k), new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream' } }));
      let a = idx().filter((x) => x.k !== k); a.push({ k, s: blob.size, t: Date.now() });
      let total = a.reduce((n, x) => n + x.s, 0);
      a.sort((x, y) => x.t - y.t);
      while (total > limitBytes() && a.length > 1) { const old = a.shift(); total -= old.s; await c.delete(reqFor(old.k)); }
      saveIdx(a);
    } catch (_) { /* quota or private mode: caching is only an optimisation */ }
  },
  size() { return idx().reduce((n, x) => n + x.s, 0); },
  async clear() { try { await caches.delete(CACHE); } catch (_) {} saveIdx([]); },
};
/** Quietly fetch the next photo so it opens instantly. */
async function prefetch(key, getUrl) {
  if (!key || (await cache.get(key))) return;
  try { const r = await fetch(await getUrl()); if (r.ok) cache.put(key, await r.blob()); } catch (_) {}
}

/* ---------------------------------------------------------------- image viewer */
function image(box, o) {
  box.replaceChildren();
  const wrap = h('div', { class: 'pzc-zoom loading' }), img = h('img', { alt: o.alt || '', draggable: 'false' });
  wrap.append(img); box.append(wrap);
  const ac = new AbortController(), on = (t, ev, fn, opt) => t.addEventListener(ev, fn, Object.assign({ signal: ac.signal }, opt));
  let s = 1, x = 0, y = 0, dead = false, objUrl = null;
  const apply = () => { img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; wrap.classList.toggle('zoomed', s > 1.01); };
  const fitSize = () => { const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, f = Math.min(wrap.clientWidth / nw, wrap.clientHeight / nh); return [nw * f * s, nh * f * s]; };
  const clamp = () => { const [w, hh] = fitSize(), mx = Math.max(0, (w - wrap.clientWidth) / 2), my = Math.max(0, (hh - wrap.clientHeight) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); if (s <= 1.01) { x = 0; y = 0; } };
  function zoomAt(ns, cx, cy) {
    ns = Math.max(1, Math.min(8, ns));
    const r = wrap.getBoundingClientRect(), px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    x = px - (px - x) * (ns / s); y = py - (py - y) * (ns / s); s = ns; clamp(); apply();
  }
  const reset = () => { s = 1; x = 0; y = 0; apply(); };
  function dbl(cx) {
    const r = wrap.getBoundingClientRect(), rel = (cx - r.left) / r.width;
    if (s <= 1.01 && rel < 0.2) return o.onNav && o.onNav(-1);
    if (s <= 1.01 && rel > 0.8) return o.onNav && o.onNav(1);
    if (s > 1.01) reset(); else zoomAt(2.6, cx, lastY);
  }
  let lastY = 0, lastTap = 0, lastTapX = 0, lastTapY = 0;
  const ptrs = new Map();
  let start = null, pinch0 = 0, scale0 = 1;
  on(wrap, 'wheel', (e) => { e.preventDefault(); lastY = e.clientY; zoomAt(s * Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); }, { passive: false });
  on(wrap, 'pointerdown', (e) => {
    wrap.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); lastY = e.clientY;
    if (ptrs.size === 1) start = { x: e.clientX, y: e.clientY, t: Date.now(), ox: x, oy: y, moved: false };
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); scale0 = s; start = null; }
  });
  on(wrap, 'pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoomAt(scale0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinch0 || 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
    if (start && s > 1.01) { x = start.ox + e.clientX - start.x; y = start.oy + e.clientY - start.y; clamp(); apply(); }
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) start.moved = true;
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (!start || ptrs.size) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y, dt = Date.now() - start.t, st = start; start = null;
    if (s <= 1.01 && st.moved) {                                                     // swipes (only when not zoomed)
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) return o.onNav && o.onNav(dx < 0 ? 1 : -1);
      if (dy < -60 && Math.abs(dy) > Math.abs(dx) * 1.4) return o.onSwipeUp && o.onSwipeUp();
      if (dy > 70 && Math.abs(dy) > Math.abs(dx) * 1.4) return o.onSwipeDown && o.onSwipeDown();
    }
    if (!st.moved && dt < 350) {                                                     // double tap / double click
      const now = Date.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30) { lastTap = 0; lastY = e.clientY; dbl(e.clientX); }
      else { lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY; }
    }
  };
  on(wrap, 'pointerup', up); on(wrap, 'pointercancel', up);
  on(window, 'resize', () => { clamp(); apply(); });

  if (o.previewUrl) img.src = o.previewUrl;                                          // sharp preview straight away, never a blur
  async function loadFull() {
    try {
      let blob = o.cacheKey ? await cache.get(o.cacheKey) : null;
      if (!blob) {
        const res = await fetch(await o.getUrl());
        if (!res.ok) throw new Error('load');
        blob = await res.blob();
        if (o.cacheKey) cache.put(o.cacheKey, blob);
      }
      if (dead) return;
      objUrl = URL.createObjectURL(blob);
      const probe = new Image();
      probe.onload = () => { if (dead) return; img.src = objUrl; wrap.classList.remove('loading'); };
      probe.onerror = () => wrap.classList.remove('loading');
      probe.src = objUrl;
    } catch (_) { wrap.classList.remove('loading'); }
  }
  if (o.big) { wrap.classList.remove('loading'); box.append(h('button', { class: 'pzc-btn pzc-big-btn', text: 'Load full size (' + PZC.fmtBytes(o.size) + ')', onclick: (e) => { e.target.remove(); wrap.classList.add('loading'); loadFull(); } })); }
  else loadFull();
  return { destroy() { dead = true; ac.abort(); if (objUrl) URL.revokeObjectURL(objUrl); }, zoomIn() { const r = wrap.getBoundingClientRect(); zoomAt(s * 1.5, r.left + r.width / 2, r.top + r.height / 2); },
    zoomOut() { const r = wrap.getBoundingClientRect(); zoomAt(s / 1.5, r.left + r.width / 2, r.top + r.height / 2); }, reset, scale: () => s };
}

/* ---------------------------------------------------------------- video player */
const fmt = (t) => { if (!isFinite(t)) return '0:00'; t = Math.floor(t); const m = Math.floor(t / 60), sec = String(t % 60).padStart(2, '0'); return m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ':' + sec : m + ':' + sec; };
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2], ENDS = ['loop', 'stop', 'next'], END_LABEL = { loop: 'Replay when finished', stop: 'Stop when finished', next: 'Play next when finished' };
function video(box, o) {
  box.replaceChildren();
  const P = o.prefs || {};
  const v = h('video', { playsinline: true, preload: 'auto', poster: o.poster || null });
  const play = h('button', { type: 'button', class: 'pzc-vbtn', 'aria-label': 'Play or pause' }), time = h('span', { class: 'pzc-vtime', text: '0:00 / 0:00' });
  const seek = h('input', { type: 'range', class: 'pzc-vseek', min: '0', max: '1000', value: '0', 'aria-label': 'Seek' });
  const vol = h('input', { type: 'range', class: 'pzc-vvol', min: '0', max: '100', value: String(Math.round((P.volume == null ? 1 : P.volume) * 100)), 'aria-label': 'Volume' });
  const mute = h('button', { type: 'button', class: 'pzc-vbtn', 'aria-label': 'Mute' }), speed = h('button', { type: 'button', class: 'pzc-vbtn pzc-vtxt', 'aria-label': 'Speed' });
  const endBtn = h('button', { type: 'button', class: 'pzc-vbtn', 'aria-label': 'When the video ends' }), full = h('button', { type: 'button', class: 'pzc-vbtn', 'aria-label': 'Fullscreen' }, PZC.icon('full'));
  const hint = h('div', { class: 'pzc-vhint' });
  const bar = h('div', { class: 'pzc-vbar' }, seek, h('div', { class: 'pzc-vrow' }, play, time, h('span', { class: 'pzc-vgrow' }), mute, vol, speed, endBtn, full));
  const root = h('div', { class: 'pzc-vid' }, v, hint, bar);
  box.append(root);
  const ac = new AbortController(), on = (t, ev, fn, opt) => t.addEventListener(ev, fn, Object.assign({ signal: ac.signal }, opt));
  let endAct = ENDS.includes(P.endAction) ? P.endAction : 'loop', dead = false, idle;
  const save = (k, val) => { P[k] = val; if (o.save) o.save(k, val); };
  const say = (t) => { hint.textContent = t; hint.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => hint.classList.remove('on'), 1400); };
  const paint = () => {
    PZC.fill(play, PZC.icon(v.paused ? 'play' : 'pause')); PZC.fill(mute, PZC.icon(v.muted || v.volume === 0 ? 'mute' : 'volume'));
    PZC.fill(endBtn, PZC.icon(endAct === 'loop' ? 'loop' : endAct === 'next' ? 'next' : 'stop')); endBtn.title = END_LABEL[endAct]; speed.textContent = v.playbackRate + '×';
    root.classList.toggle('paused', v.paused);
  };
  const wake = () => { root.classList.remove('idle'); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => root.classList.add('idle'), 2600); };
  const toggle = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };
  const jump = (d) => { v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d)); say((d > 0 ? '+' : '') + d + 's'); };
  const setRate = (r) => { v.playbackRate = r; save('rate', r); say(r + '×'); paint(); };
  const cycleEnd = () => { endAct = ENDS[(ENDS.indexOf(endAct) + 1) % ENDS.length]; save('endAction', endAct); say(END_LABEL[endAct]); paint(); };
  v.volume = P.volume == null ? 1 : P.volume; v.muted = !!P.muted; v.playbackRate = P.rate || 1;
  on(v, 'play', () => { paint(); wake(); }); on(v, 'pause', () => { paint(); wake(); });
  on(v, 'timeupdate', () => { time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration); if (!seek.dataset.drag && v.duration) seek.value = String(Math.round((v.currentTime / v.duration) * 1000)); seek.style.setProperty('--p', (seek.value / 10) + '%'); });
  on(v, 'ended', () => { if (endAct === 'loop') { v.currentTime = 0; v.play().catch(() => {}); } else if (endAct === 'next' && o.onNext) o.onNext(); else { paint(); wake(); } });
  on(v, 'volumechange', paint);
  on(seek, 'input', () => { seek.dataset.drag = '1'; if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; });
  on(seek, 'change', () => { delete seek.dataset.drag; });
  on(vol, 'input', () => { v.volume = vol.value / 100; v.muted = v.volume === 0; save('volume', v.volume); save('muted', v.muted); });
  on(mute, 'click', () => { v.muted = !v.muted; save('muted', v.muted); });
  on(speed, 'click', () => setRate(RATES[(RATES.indexOf(v.playbackRate) + 1) % RATES.length] || 1));
  on(endBtn, 'click', cycleEnd);
  on(play, 'click', toggle);
  on(full, 'click', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen(); });
  on(v, 'click', () => { if (matchMedia('(pointer:coarse)').matches) { root.classList.contains('idle') ? wake() : toggle(); } else toggle(); });
  on(v, 'dblclick', (e) => { const r = v.getBoundingClientRect(), rel = (e.clientX - r.left) / r.width; if (rel < 0.33) jump(-10); else if (rel > 0.66) jump(10); else full.click(); });
  on(root, 'mousemove', wake); on(root, 'touchstart', wake, { passive: true });
  on(document, 'keydown', (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') && e.target !== seek && e.target !== vol) return;
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.pzc-modal-back')) return;
    const k = e.key; let used = true;
    if (k === ' ' || k === 'k' || k === 'K') toggle(); else if (k === 'j' || k === 'J') jump(-10); else if (k === 'l' || k === 'L') jump(10);
    else if (k === 'm' || k === 'M') { v.muted = !v.muted; save('muted', v.muted); say(v.muted ? 'Muted' : 'Sound on'); }
    else if (k === 'f' || k === 'F') full.click(); else if (k === '>') setRate(RATES[Math.min(RATES.length - 1, RATES.indexOf(v.playbackRate) + 1)] || 1); else if (k === '<') setRate(RATES[Math.max(0, RATES.indexOf(v.playbackRate) - 1)] || 1);
    else if (k === 'r' || k === 'R') cycleEnd(); else if (k === 'ArrowUp') { v.volume = Math.min(1, v.volume + 0.1); v.muted = false; save('volume', v.volume); say(Math.round(v.volume * 100) + '%'); }
    else if (k === 'ArrowDown') { v.volume = Math.max(0, v.volume - 0.1); save('volume', v.volume); say(Math.round(v.volume * 100) + '%'); }
    else if (k === ',') { v.pause(); v.currentTime = Math.max(0, v.currentTime - 1 / 30); } else if (k === '.') { v.pause(); v.currentTime += 1 / 30; }
    else if (/^[0-9]$/.test(k) && v.duration) v.currentTime = (Number(k) / 10) * v.duration; else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); wake(); }
  });
  paint();
  Promise.resolve(o.getUrl()).then((url) => {
    if (dead) return;
    v.src = url;
    if (P.autoplay !== false) v.play().catch(() => { v.muted = true; v.play().then(() => say('Tap the speaker to turn sound on')).catch(() => {}); });
  }).catch(() => say('This video could not be loaded'));
  return { destroy() { dead = true; ac.abort(); clearTimeout(idle); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {} } };
}

window.PZCViewer = { image, video, cache, prefetch };
})();
