/**
 * PhotoZone Cloud — core helpers: DOM builder, icons, API client, dialogs, toasts, menus, formatting.
 * Nothing here ever uses innerHTML with data; all text goes through textContent.
 */
(function () {
  'use strict';
  const C = window.PZC_CONFIG || {};
  const PZC = (window.PZC = { config: C });

  /* ---------- DOM ---------- */
  PZC.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  const h = PZC.h;

  const ICONS = {
    apps: 'M5 5h3v3H5zM10.5 5h3v3h-3zM16 5h3v3h-3zM5 10.5h3v3H5zM10.5 10.5h3v3h-3zM16 10.5h3v3h-3zM5 16h3v3H5zM10.5 16h3v3h-3zM16 16h3v3h-3z', team: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7M18 14a7 7 0 014 7',
    code: 'M9 8l-4 4 4 4M15 8l4 4-4 4', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2', people: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7M18 14a7 7 0 014 7', dup: 'M8 8h12v12H8zM4 16V4h12',
    check: 'M5 12l5 5L20 7', x: 'M6 6l12 12M18 6L6 18', download: 'M12 3v12m0 0l-4-4m4 4l4-4M4 19h16',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z',
    move: 'M5 12h14m0 0l-5-5m5 5l-5 5', share: 'M4 12v7h16v-7M12 16V4m0 0L8 8m4-4l4 4',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    info: 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 100-18 9 9 0 000 18z', upload: 'M12 16V4m0 0L8 8m4-4l4 4M4 20h16',
    search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
    play: 'M7 5l12 7-12 7z', restore: 'M4 4v6h6M4 10a8 8 0 112 6', tag: 'M3 12V4h8l10 10-8 8zM7.5 8h.01',
    copy: 'M9 9h11v11H9zM5 15V4h11', link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1',
    menu: 'M4 6h16M4 12h16M4 18h16', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', dots: 'M12 5h.01M12 12h.01M12 19h.01',
    plus: 'M12 5v14M5 12h14', chevL: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
    clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', zip: 'M12 3v4m0 0h2m-2 0h-2m2 4h2m-2 0h-2m2 4h2m-2 0h-2M7 3h10v18H7z',
    pause: 'M8 5v14M16 5v14', volume: 'M5 9v6h4l5 4V5L9 9zM17.5 9a4 4 0 010 6', mute: 'M5 9v6h4l5 4V5L9 9zM18 9l-4 6M14 9l4 6',
    loop: 'M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', next: 'M6 5l9 7-9 7zM18 5v14',
    stop: 'M7 7h10v10H7z', zoomin: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3M11 8v6M8 11h6', gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
    gallery: 'M4 5h16v14H4zM4 15l4-4 3 3 4-5 5 6', play2: 'M5 3l14 9-14 9z', minus: 'M5 12h14', retry: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2M18.5 9a7 7 0 00-12-2',
  };
  PZC.icon = function (name, size) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'pzc-i');
    svg.setAttribute('aria-hidden', 'true');
    if (size) { svg.style.width = svg.style.height = size + 'px'; }
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', ICONS[name] || ICONS.info);
    svg.appendChild(p);
    return svg;
  };
  PZC.hydrateIcons = function (root) {
    (root || document).querySelectorAll('[data-icon]:not([data-iconed])').forEach((el) => {
      el.setAttribute('data-iconed', '1');
      el.prepend(PZC.icon(el.getAttribute('data-icon')));
    });
  };

  /* a random name for this browser, so device sync can tell its own changes from another device's */
  PZC.deviceId = (() => {
    const make = () => Math.random().toString(36).slice(2, 14);
    try { let v = localStorage.getItem('pzc_device'); if (!v) { v = make(); localStorage.setItem('pzc_device', v); } return v; } catch (_) { return make(); }
  })();

  /* ---------- API ---------- */
  PZC.api = async function (name, opts) {
    const { method = 'POST', body, query, signal } = opts || {};
    let url = (C.apiBase || '/cloud/api/') + name;
    if (query) {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) if (v !== '' && v != null) qs.set(k, v);
      const s = qs.toString();
      if (s) url += '?' + s;
    }
    const init = { method, signal, credentials: 'same-origin', headers: {} };
    if (method !== 'GET') init.headers['X-PZC-Device'] = PZC.deviceId;
    if (method !== 'GET') {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(Object.assign({}, body, C.csrf ? { csrf_token: C.csrf } : {}));
    }
    let res;
    try { res = await fetch(url, init); }
    catch (e) {
      if (e && e.name === 'AbortError') throw e;
      const err = new Error('Network error. Check your connection and try again.');
      err.network = true;
      throw err;
    }
    let data = null;
    try { data = await res.json(); } catch (_) { /* non-JSON */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      if (res.status === 401) PZC.toast('Your session expired. Please sign in again.', 'err');
      throw err;
    }
    return data;
  };

  /* ---------- formatting / misc ---------- */
  PZC.fmtBytes = function (n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB'];
    let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' ' + u[i];
  };
  PZC.fmtDuration = function (s) {
    if (!isFinite(s) || s < 0) return '…';
    s = Math.round(s);
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
  };
  const p2 = (n) => String(n).padStart(2, '0');
  PZC.localDateTime = function (d) {
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
  };
  PZC.dayKey = (s) => String(s || '').slice(0, 10);
  PZC.parseDay = function (key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(key || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  PZC.fmtDayHeading = function (key) {
    const d = PZC.parseDay(key);
    if (!d) return 'Unknown date';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((today - d) / 86400000);
    const full = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (diff === 0) return 'Today · ' + full;
    if (diff === 1) return 'Yesterday · ' + full;
    return full;
  };
  /** Epoch seconds -> the viewer's LOCAL date and time (server clocks are never shown). */
  PZC.fmtTs = function (ts) {
    return ts ? new Date(Number(ts) * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
  };
  /** Local calendar day (YYYY-MM-DD) of an epoch-seconds timestamp. */
  PZC.dayOfTs = function (ts) {
    const d = new Date(Number(ts) * 1000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  /** replaceChildren that ignores null/false (the native one would print the word "null"). */
  PZC.fill = function (el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false)); };
  PZC.fmtDateTime = function (s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s || '');
    if (!m) return s || '';
    return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  };
  PZC.extOf = (name) => { const i = String(name).lastIndexOf('.'); return i > 0 ? String(name).slice(i + 1).toLowerCase() : ''; };
  PZC.categoryOf = (name) => (C.allowedExt || {})[PZC.extOf(name)] || null;
  PZC.debounce = function (fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  PZC.copyText = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const ta = h('textarea', { style: 'position:fixed;opacity:0' });
      ta.value = text; document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (__) { }
      ta.remove(); return ok;
    }
  };

  /** Cheap client-side executable sniff (UX only — the server re-checks real bytes in R2). */
  PZC.sniffExecutable = async function (file) {
    try {
      const b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      if (b.length < 4) return false;
      const cat = PZC.categoryOf(file.name);
      const textual = cat === 'code' || /\.(txt|md|csv)$/i.test(file.name);
      if (b[0] === 0x7f && b[1] === 0x45 && b[2] === 0x4c && b[3] === 0x46) return true;
      if (!textual && b[0] === 0x4d && b[1] === 0x5a) return true;
      const w = (b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) >>> 0;
      return [0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe].includes(w);
    } catch (_) { return false; }
  };

  /* ---------- toast ---------- */
  PZC.toast = function (msg, type, ms, action) {
    const box = document.getElementById('pzcToasts');
    if (!box) return;
    const t = h('div', { class: 'pzc-toast' + (type ? ' ' + type : '') }, msg);
    if (action) {
      const b = h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm pzc-btn-ghost', text: action.label, style: 'margin-left:10px;color:inherit;text-decoration:underline;padding:0 4px' });
      b.addEventListener('click', () => { t.remove(); action.onClick(); });
      t.append(b);
    }
    box.append(t);
    setTimeout(() => t.remove(), ms || (action ? 8000 : type === 'err' ? 6000 : 3500));
  };

  /* ---------- modal ---------- */
  /* The newest window is always on top, whichever part of the Cloud opened it. */
  const LAYERS = '.pzc-modal-back,.pzn-overlay,.pzc-lb,.pzs-v,.pzd-viewer,.pzc-menu,.pzc-pop,.cs';
  PZC.raise = function (node) {
    let top = 0;
    document.querySelectorAll(LAYERS).forEach((x) => { if (x !== node && x.getClientRects().length) top = Math.max(top, +getComputedStyle(x).zIndex || 0); });
    if (top >= (+getComputedStyle(node).zIndex || 0)) node.style.zIndex = String(top + 2);
    const toasts = document.getElementById('pzcToasts');
    if (toasts && top + 4 > (+getComputedStyle(toasts).zIndex || 0)) toasts.style.zIndex = String(top + 4);
  };
  const stacker = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.matches(LAYERS)) PZC.raise(n); })));
  const watchLayers = () => { stacker.observe(document.body, { childList: true }); const o = document.getElementById('pzcOverlays'); if (o) stacker.observe(o, { childList: true }); };
  if (document.body) watchLayers(); else document.addEventListener('DOMContentLoaded', watchLayers);

  PZC.modal = function ({ title, body, actions, wide, onClose, canClose }) {
    const host = document.getElementById('pzcOverlays') || document.body;
    const prevFocus = document.activeElement;
    const foot = h('div', { class: 'pzc-modal-foot' });
    const box = h('div', { class: 'pzc-modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
      title && title.trim() ? h('div', { class: 'pzc-modal-head' }, h('span', { text: title })) : null,
      h('div', { class: 'pzc-modal-body' }, typeof body === 'string' ? h('p', { text: body }) : body),
      foot);
    const back = h('div', { class: 'pzc-modal-back' }, box);
    let closing = false;
    const api = {
      el: box, close(force) {
        if (closing) return;
        if (!force && canClose) { closing = true; Promise.resolve(canClose()).then((ok) => { closing = false; if (ok) api.close(true); }); return; }
        closing = true;
        document.removeEventListener('keydown', onKey, true); back.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); if (onClose) onClose();
      }
    };
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); api.close(); } }
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', (e) => { if (e.target === back) api.close(); });
    (actions || []).forEach((a) => {
      const btn = h('button', { type: 'button', class: 'pzc-btn' + (a.primary ? ' pzc-btn-primary' : '') + (a.danger ? ' pzc-btn-danger' : ''), text: a.label });
      btn.addEventListener('click', async () => {
        if (!a.onClick) return api.close();
        btn.disabled = true;
        try { const r = await a.onClick(api); if (r !== false) api.close(); }
        catch (e) { PZC.toast(e.message || 'Something went wrong.', 'err'); }
        finally { btn.disabled = false; }
      });
      foot.append(btn);
    });
    const x = h('button', { type: 'button', class: 'pzc-modal-x', 'aria-label': 'Close window', title: 'Close', onclick: () => api.close() }, PZC.icon('x', 18));
    const head = box.querySelector(':scope > .pzc-modal-head');
    if (head) head.append(x); else { x.classList.add('float'); box.prepend(x); }
    host.append(back);
    PZC.hydrateIcons(box);
    const first = box.querySelector('input:not([type=hidden]),select') || foot.querySelector('.pzc-btn-primary,.pzc-btn-danger') || foot.lastChild;
    if (first && first.focus) setTimeout(() => first.focus(), 30);
    return api;
  };
  PZC.confirm = (message, { title = 'Are you sure?', ok = 'Confirm', danger = false } = {}) => new Promise((res) => {
    let done = false;
    PZC.modal({
      title, body: message, onClose: () => { if (!done) res(false); },
      actions: [{ label: 'Cancel' }, { label: ok, primary: !danger, danger, onClick: () => { done = true; res(true); } }]
    });
  });
  PZC.prompt = (title, value, { label = '', ok = 'Save', placeholder = '', maxlength = 150 } = {}) => new Promise((res) => {
    let done = false;
    const input = h('input', { class: 'pzc-input', type: 'text', maxlength, placeholder });
    input.value = value || '';
    const m = PZC.modal({
      title, body: h('div', null, label ? h('label', { class: 'pzc-label', text: label }) : null, input), onClose: () => { if (!done) res(null); },
      actions: [{ label: 'Cancel' }, { label: ok, primary: true, onClick: () => { done = true; res(input.value.trim()); } }]
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done = true; res(input.value.trim()); m.close(); } });   // preventDefault: or the same Enter also presses the button that opened this
    setTimeout(() => input.select(), 40);
  });

  /* ---------- popup menu ---------- */
  PZC.menu = function (anchor, items) {
    document.querySelectorAll('.pzc-menu').forEach((m) => m.remove());
    const menu = h('div', { class: 'pzc-menu', role: 'menu' });
    items.forEach((it) => {
      if (it === '-') return menu.append(h('hr'));
      const b = h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : '' }, it.icon ? PZC.icon(it.icon) : null, it.label);
      b.addEventListener('click', () => { close(); it.onClick(); });
      menu.append(b);
    });
    document.body.append(menu);
    const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y };
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + 'px';
    menu.style.top = Math.max(8, Math.min(window.innerHeight - mh - 8, r.bottom + 6)) + 'px';
    function close() { menu.remove(); document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', esc, true); window.removeEventListener('resize', close); window.removeEventListener('scroll', close, true); }
    function outside(e) { if (!menu.contains(e.target)) close(); }
    function esc(e) { if (e.key === 'Escape') close(); }
    setTimeout(() => { document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', esc, true); window.addEventListener('resize', close); window.addEventListener('scroll', close, true); }, 0);
    const first = menu.querySelector('button'); if (first) first.focus();
    return { close };
  };

  /* ---------- tile fallback label ---------- */
  PZC.extBadge = function (file) {
    const ext = PZC.extOf(file.name).slice(0, 5).toUpperCase() || 'FILE';
    return h('div', { class: 'pzc-ext t-' + file.file_type }, ext, h('small', { text: PZC.fmtBytes(file.size_bytes) }));
  };

  document.addEventListener('DOMContentLoaded', () => PZC.hydrateIcons());
})();
