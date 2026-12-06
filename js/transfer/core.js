/* PhotoZone Transfer - shared helpers (DOM, API, icons, dialogs, QR). Loaded by the send app and the receive page. */
(function () {
  'use strict';
  const cfg = JSON.parse(document.getElementById('pztCfg').textContent || '{}');

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'data') for (const d in v) el.dataset[d] = v[d];
      else el.setAttribute(k, v === true ? '' : v);
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k == null || k === false) continue;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
    return el;
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  /* ---------- icons ---------- */
  const IC = {
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', file: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', audio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z"/>',
    qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h3v3h-3zM20 14v6h-3"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>',
    inbox: '<path d="M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16zM13 7l4 4"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', right: '<path d="M9 6l6 6-6 6"/>', left: '<path d="M15 6l-6 6 6 6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
    grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>', list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>', phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', refresh: '<path d="M20 11a8 8 0 0 0-14-4M4 5v4h4M4 13a8 8 0 0 0 14 4M20 19v-4h-4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  };
  /* Brand marks (coloured, simplified) for the cloud sources. */
  const BRAND = {
    google: '<path fill="#0066da" d="M2.6 17.3l1.5 2.6c.3.5.7.9 1.2 1.2l4.8-8.3H3.7z"/><path fill="#00ac47" d="M12 6.6L9.6 2.4c-.5.3-.9.7-1.2 1.2L2.7 13.5c-.3.5-.4 1-.4 1.6h4.8z"/><path fill="#ea4335" d="M18.7 21.1c.5-.3.9-.7 1.2-1.2l.6-1 2.8-4.9c.3-.5.4-1.1.4-1.6h-4.8l-1.6 3.2z"/><path fill="#00832d" d="M12 6.6l2.4-4.2c-.5-.3-1-.4-1.6-.4h-1.6c-.6 0-1.1.2-1.6.4z"/><path fill="#2684fc" d="M16.3 15.5H7.7l-2.4 4.2c.5.3 1 .4 1.6.4h10.2c.6 0 1.1-.2 1.6-.4z"/><path fill="#ffba00" d="M18.6 7.9l-2.8-4.9c-.3-.5-.7-.9-1.2-1.2L12 6.6l4.3 8.9h4.8c0-.5-.1-1.1-.4-1.6z"/>',
    dropbox: '<path fill="#0061ff" d="M6 3L1.5 6l4.5 3 4.5-3zM15 3l-4.5 3L15 9l4.5-3zM1.5 12l4.5 3 4.5-3L6 9zM15 9l-4.5 3 4.5 3 4.5-3zM6.2 16.2L10.5 19l4.5-2.8-4.5-3z"/>',
    gphotos: '<path fill="#ea4335" d="M12 2a5 5 0 0 1 5 5v5h-5a5 5 0 0 1 0-10z" transform="rotate(0 12 12)" opacity="0"/><path fill="#ea4335" d="M12 2.2c2.6 0 4.7 2.1 4.7 4.7v4.7H12a4.7 4.7 0 0 1 0-9.4z"/><path fill="#4285f4" d="M21.8 12c0 2.6-2.1 4.7-4.7 4.7h-4.7V12a4.7 4.7 0 0 1 9.4 0z"/><path fill="#34a853" d="M12 21.8c-2.6 0-4.7-2.1-4.7-4.7v-4.7H12a4.7 4.7 0 0 1 0 9.4z"/><path fill="#fbbc04" d="M2.2 12c0-2.6 2.1-4.7 4.7-4.7h4.7V12a4.7 4.7 0 0 1-9.4 0z"/>',
  };
  function brandIcon(name, size) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 18); s.setAttribute('height', size || 18); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'pzt-ic');
    s.innerHTML = BRAND[name] || ''; return s;
  }
  function icon(name, size) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 18); s.setAttribute('height', size || 18);
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.7');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'pzt-ic');
    s.innerHTML = IC[name] || IC.file;
    return s;
  }
  const kindIcon = (k) => ({ image: 'image', raw: 'image', video: 'video', audio: 'audio', archive: 'archive' }[k] || 'file');

  /* ---------- formatting ---------- */
  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < 3);
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$|(\.\d)0$/, '$1') + ' ' + u[i];
  }
  const utc = (s) => (s ? new Date(String(s).replace(' ', 'T') + 'Z') : null);
  function fmtDate(s, withTime) {
    const d = utc(s); if (!d || isNaN(d)) return '';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + (withTime ? ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '');
  }
  function timeLeft(s) {
    const d = utc(s); if (!d) return '';
    const ms = d - Date.now(); if (ms <= 0) return 'Expired';
    const m = Math.floor(ms / 60000), hr = Math.floor(m / 60), dy = Math.floor(hr / 24);
    if (dy >= 2) return dy + ' days left'; if (dy === 1) return '1 day ' + (hr % 24) + ' h left'; if (hr >= 1) return hr + ' h ' + (m % 60) + ' min left'; return Math.max(1, m) + ' min left';
  }
  function ago(s) {
    const d = utc(s); if (!d) return '';
    const sec = Math.floor((Date.now() - d) / 1000);
    if (sec < 60) return 'Just now'; if (sec < 3600) return Math.floor(sec / 60) + ' min ago'; if (sec < 86400) return Math.floor(sec / 3600) + ' h ago'; if (sec < 86400 * 30) return Math.floor(sec / 86400) + ' d ago';
    return fmtDate(s);
  }
  const fmtSpeed = (bps) => fmtBytes(bps) + '/s';
  function fmtEta(sec) { if (!isFinite(sec) || sec < 0) return ''; if (sec < 60) return Math.ceil(sec) + ' s left'; if (sec < 3600) return Math.ceil(sec / 60) + ' min left'; return Math.floor(sec / 3600) + ' h ' + Math.ceil((sec % 3600) / 60) + ' min left'; }
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's');
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

  /* ---------- API ---------- */
  async function api(a, data) {
    let res;
    try {
      res = await fetch(cfg.api, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ a, csrf_token: cfg.csrf }, data || {})) });
    } catch (e) { const er = new Error('You seem to be offline. Please check your connection.'); er.status = 0; throw er; }
    let j = null; try { j = await res.json(); } catch (e) { /* not json */ }
    if (!res.ok) { const er = new Error((j && j.error) || 'Something went wrong. Please try again.'); er.status = res.status; er.data = j || {}; throw er; }
    return j;
  }

  /* ---------- toast ---------- */
  let toastBox;
  function toast(msg, kind) {
    if (!toastBox) toastBox = document.body.appendChild(h('div', { class: 'pzt-toasts', 'aria-live': 'polite' }));
    const t = h('div', { class: 'pzt-toast' + (kind ? ' ' + kind : '') }, kind === 'err' ? icon('info', 16) : kind === 'ok' ? icon('check', 16) : null, h('span', null, msg));
    toastBox.append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, kind === 'err' ? 6000 : 3200);
  }

  /* ---------- modal ---------- */
  function modal(o) {
    const prev = document.activeElement;
    const close = (v) => { document.removeEventListener('keydown', onKey, true); ov.remove(); document.body.classList.remove('pzt-noscroll'); if (prev && prev.focus) try { prev.focus(); } catch (e) { /* gone */ } if (o.onClose) o.onClose(v); };
    const onKey = (e) => {
      if (e.key === 'Escape' && !o.locked) { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { const f = $$('button,a[href],input,select,textarea,[tabindex="0"]', box).filter((x) => !x.disabled && x.offsetParent); if (!f.length) return; const a = f[0], b = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } }
    };
    const body = h('div', { class: 'pzt-modal-body' });
    add(body, [o.body]);
    const acts = (o.actions || []).map((a) => h('button', { type: 'button', class: 'pzt-btn' + (a.primary ? ' pzt-primary' : '') + (a.danger ? ' pzt-danger' : ''), onclick: async (e) => {
      if (!a.onClick) return close(a.value);
      const b = e.currentTarget; b.disabled = true;
      try { const r = await a.onClick(api2); if (r !== false) close(r); } catch (er) { toast(er.message, 'err'); } finally { b.disabled = false; }
    } }, a.label));
    const box = h('div', { class: 'pzt-modal' + (o.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Dialog' },
      h('div', { class: 'pzt-modal-head' }, h('h2', null, o.title || ''), o.locked ? null : h('button', { type: 'button', class: 'pzt-icon-btn', 'aria-label': 'Close', onclick: () => close() }, icon('x'))),
      body, acts.length ? h('div', { class: 'pzt-modal-foot' }, acts) : null);
    const ov = h('div', { class: 'pzt-overlay', onmousedown: (e) => { if (e.target === ov && !o.locked) close(); } }, box);
    const api2 = { close, el: box, body };
    document.body.append(ov); document.body.classList.add('pzt-noscroll');
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => { const f = $('input,textarea,select', body) || $('.pzt-btn.pzt-primary', box) || box; if (f.focus) f.focus(); }, 30);
    return api2;
  }
  function confirmBox(title, text, okLabel, danger) {
    return new Promise((res) => modal({ title, body: h('p', { class: 'pzt-p' }, text), onClose: (v) => res(v === true),
      actions: [{ label: 'Cancel', value: false }, { label: okLabel || 'Confirm', primary: !danger, danger: !!danger, value: true }] }));
  }

  /* ---------- menu (the three dots) ---------- */
  function menu(anchor, items) {
    $$('.pzt-menu').forEach((m) => m.remove());
    const m = h('div', { class: 'pzt-menu', role: 'menu' });
    items.filter(Boolean).forEach((it) => {
      if (it === '-') return m.append(h('div', { class: 'pzt-menu-sep' }));
      m.append(h('button', { type: 'button', role: 'menuitem', class: 'pzt-menu-i' + (it.danger ? ' danger' : ''), onclick: () => { m.remove(); it.onClick(); } }, it.icon ? icon(it.icon, 16) : null, it.label));
    });
    document.body.append(m);
    const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px';
    m.style.top = (r.bottom + mh + 12 > innerHeight ? Math.max(8, r.top - mh - 4) : r.bottom + 4) + 'px';
    const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', esc, true); } };
    const esc = (e) => { if (e.key === 'Escape') { m.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', esc, true); } };
    setTimeout(() => { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', esc, true); }, 0);
    const first = $('button', m); if (first) first.focus();
  }

  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); toast('Copied.', 'ok'); }
    catch (e) { const ta = h('textarea', { style: { position: 'fixed', opacity: 0 } }); ta.value = t; document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast('Copied.', 'ok'); } catch (er) { toast('Copy failed. Select the link and copy it.', 'err'); } ta.remove(); }
  }

  /* ---------- QR (same maker and centre logo as PhotoZone Cloud) ---------- */
  let qrP, logoP;
  const loadQr = () => qrP || (qrP = new Promise((res, rej) => {
    if (window.QRCode) return res(window.QRCode);
    const s = h('script', { src: cfg.qrLib }); s.onload = () => res(window.QRCode); s.onerror = () => { qrP = null; rej(new Error('Could not load the QR code maker.')); }; document.head.append(s);
  }));
  const loadLogo = () => logoP || (logoP = new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = cfg.logo; }));
  async function drawQr(canvas, text, width) {
    const lib = await loadQr(), css = width || 220, px = Math.round(css * Math.max(3, Math.min(4, window.devicePixelRatio || 1) * 2));
    await lib.toCanvas(canvas, text, { width: px, margin: 1, errorCorrectionLevel: 'H', color: { dark: '#111111', light: '#ffffff' } });
    canvas.style.width = css + 'px'; canvas.style.height = css + 'px';
    const im = await loadLogo(); if (!im) return;
    const W = canvas.width, ratio = (im.naturalWidth || 3) / (im.naturalHeight || 1), bw = W * 0.28, bh = Math.min(W * 0.2, bw / Math.max(1, ratio) + W * 0.04), x = (W - bw) / 2, y = (W - bh) / 2, g = canvas.getContext('2d');
    g.fillStyle = '#ffffff'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, bw, bh, W * 0.03); else g.rect(x, y, bw, bh); g.fill();
    const iw = bw * 0.8, ih = iw / Math.max(0.2, ratio); g.drawImage(im, x + (bw - iw) / 2, y + (bh - Math.min(ih, bh * 0.8)) / 2, iw, Math.min(ih, bh * 0.8));
  }
  /** A QR card: the code, the link, and buttons to save a PNG or print. */
  function qrCard(link, title) {
    const cv = h('canvas', { class: 'pzt-qr', role: 'img', 'aria-label': 'QR code for the link' });
    drawQr(cv, link, 220).catch((e) => cv.replaceWith(h('p', { class: 'pzt-muted' }, e.message)));
    return h('div', { class: 'pzt-qrbox' }, cv, h('div', { class: 'pzt-qr-actions' },
      h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => { const a = h('a', { href: cv.toDataURL('image/png'), download: 'photozone-transfer-qr.png' }); document.body.append(a); a.click(); a.remove(); } }, icon('download', 15), 'Save PNG'),
      h('button', { type: 'button', class: 'pzt-btn pzt-sm', onclick: () => {
        const w = window.open('', '_blank', 'noopener,width=520,height=680'); if (!w) return toast('Allow pop-ups to print.', 'err');
        const d = w.document; d.title = 'QR code'; const st = d.createElement('style'); st.textContent = 'body{font-family:system-ui,sans-serif;text-align:center;padding:40px}img{width:360px;height:360px}p{font-size:16px;word-break:break-all}h1{font-size:22px}';
        d.head.append(st); const t = d.createElement('h1'); t.textContent = title || 'Scan to open'; const im = d.createElement('img'); im.src = cv.toDataURL('image/png'); const p = d.createElement('p'); p.textContent = link; d.body.append(t, im, p); im.onload = () => w.print();
      } }, icon('file', 15), 'Print')));
  }

  /* ---------- ZIP tool (the same one Cloud uses) ---------- */
  let zipP;
  const loadZip = () => zipP || (zipP = new Promise((res, rej) => {
    if (window.PZCDownload) return res(window.PZCDownload);
    const s = h('script', { src: cfg.zipTool }); s.onload = () => (window.PZCDownload ? res(window.PZCDownload) : rej(new Error('The download tool did not load.'))); s.onerror = () => { zipP = null; rej(new Error('Could not load the download tool.')); }; document.head.append(s);
  }));

  window.PZT = { cfg, h, $, $$, clear, add, icon, brandIcon, kindIcon, fmtBytes, fmtDate, timeLeft, ago, fmtSpeed, fmtEta, plural, debounce, api, toast, modal, confirmBox, menu, copyText, drawQr, qrCard, loadZip, utc };
})();
