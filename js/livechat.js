/* livechat.js (v2) - PhotoZone Graphy live chat, visitor side.
   <script src="https://cdn.photozonegraphy.com/js/livechat.js" defer></script>
   Settings come from /livechat/api.php?a=cfg (admin panel, Live Chat, Settings).
   Opening the window starts a session, so the team can write first. Name, email and topic are all optional.
   Updates are a heartbeat: every N seconds (set by the admin, 2 to 60) while the window is open. */
(function () {
  'use strict';
  if (window.__pzgLc) return; window.__pzgLc = 1;

  var API = '/livechat/api.php';
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } return null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var P = {
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', back: '<path d="m15 18-6-6 6-6"/>', clip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>', img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>', link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>', user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/>'
  };
  var ic = function (n, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; };

  var S = { cfg: null, online: false, me: null, tok: ls('pzg_lc_t') || '', vid: ls('pzg_lc_v') || '', conv: null, msgs: [], lastId: 0, open: false, view: 'chat', busy: false, pt: 0, ctl: null, pollOn: false,
    iv: 5, unread: 0, sound: ls('pzg_lc_snd') !== '0', invite: null, invited: false, hist: null, hthread: null, err: '', topics: [], typedAt: 0, tpSent: 0, topic: '', sub: '', autoTxt: null, skip: ss('pzg_lc_skip') === '1', opening: false, files: [], pre: '', bar: false };
  if (!/^[a-f0-9]{32}$/.test(S.vid)) { var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b); S.vid = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); ls('pzg_lc_v', S.vid); }

  var root, panel, launch, bodyEl, ta, sendBtn, form, menuEl, statusEl, invEl, foot, tray, linkbar, attBtn, fin, guestEl, lb;

  function api(a, body, signal) {
    return fetch(API + '?a=' + a, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-PZG-Chat': '1' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d || d.ok === false) { var e = new Error((d && d.error) || 'Something went wrong. Please try again.'); e.status = r.status; e.data = d || {}; throw e; } return d; }); });
  }
  function loadCfg() {
    var c = ls('pzg_lc_cfg2'); if (c) { try { var o = JSON.parse(c); if (Date.now() - o.t < 300000) return Promise.resolve(o.d); } catch (e) { } }
    return fetch(API + '?a=cfg', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) { if (!d || !d.ok) throw 0; ls('pzg_lc_cfg2', JSON.stringify({ t: Date.now(), d: d })); return d; });
  }
  function showHere(c) {
    if (window.top !== window.self) return false;
    var p = location.pathname, contact = /^\/contact(\/|$)/.test(p), list = function (s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
    if (!contact && list(c.hide_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; })) return false;
    if (c.show_on === 'contact') return contact;
    if (c.show_on === 'custom') return contact || list(c.show_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; });
    return true;
  }

  /* ───────── styles: plain white, thin borders, one accent colour. Same font stack as the contact form. ───────── */
  var CSS = '.lc-root{--a:#0b6e5c;--r:12px;--w:380px;--h:620px;--ox:20px;--oy:20px;--ls:56px;--bn:0px;position:fixed;z-index:80;bottom:0;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;color:#1b1f24;-webkit-font-smoothing:antialiased}' +
    '.lc-root *{box-sizing:border-box}.lc-root [hidden]{display:none!important}.lc-root button,.lc-root input,.lc-root select,.lc-root textarea{font:inherit;color:inherit}.lc-root a{color:var(--a)}' +
    '.lc-launch{position:fixed;bottom:calc(var(--oy) + var(--bn));display:flex;align-items:center;justify-content:center;gap:8px;height:var(--ls);min-width:var(--ls);padding:0;border:0;border-radius:99px;background:var(--a);color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(27,31,36,.28);font-weight:600}' +
    '.lc-root.r .lc-launch,.lc-root.r .lc-panel,.lc-root.r .lc-inv{right:calc(var(--ox) + var(--sx,0px))}.lc-root.l .lc-launch,.lc-root.l .lc-panel,.lc-root.l .lc-inv{left:var(--ox)}' +
    '.lc-launch:hover{filter:brightness(1.08)}.lc-launch:focus-visible,.lc-root :focus-visible{outline:2px solid var(--a);outline-offset:2px}.lc-launch.lbl{padding:0 20px 0 17px}.lc-launch:not(.lbl) .lc-lab{display:none}.lc-launch.open{display:none}' +
    '.lc-badge{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:#d1342c;color:#fff;font:700 11px/20px inherit;text-align:center;border:2px solid #fff;font-style:normal}' +
    '.lc-inv{position:fixed;bottom:calc(var(--oy) + var(--bn) + var(--ls) + 12px);max-width:min(300px,calc(100vw - 32px));display:flex;gap:10px;padding:12px 34px 12px 12px;border-radius:10px;background:#fff;border:1px solid #d8dee4;box-shadow:0 8px 24px rgba(27,31,36,.18);cursor:pointer}' +
    '.lc-inv p{margin:0;font-size:13.5px}.lc-inv b{display:block;font-size:12px;color:#6e7681}.lc-inv .lc-x{position:absolute;top:6px;right:6px;width:24px;height:24px;border:0;border-radius:6px;background:none;cursor:pointer;display:grid;place-items:center;color:#6e7681}.lc-inv .lc-x:hover{background:#f6f8fa}' +
    '.lc-panel{position:fixed;bottom:calc(var(--oy) + var(--bn));width:min(var(--w),calc(100vw - 24px));height:min(var(--h),calc(100dvh - var(--oy) - var(--bn) - 24px));display:flex;flex-direction:column;overflow:hidden;background:#fff;border:1px solid #d8dee4;border-radius:var(--r);box-shadow:0 12px 40px rgba(27,31,36,.22)}' +
    '.lc-top{position:relative;display:flex;align-items:center;gap:10px;padding:12px 8px 12px 14px;background:var(--a);color:#fff}.lc-av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;background:#e7f1ef;color:var(--a);display:inline-grid;place-items:center;font-weight:700;font-size:13px}.lc-top .lc-av{border:2px solid rgba(255,255,255,.7)}' +
    '.lc-ttl{flex:1;min-width:0}.lc-ttl b{display:block;font-size:15px;font-weight:650;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-ttl small{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-dot{width:8px;height:8px;border-radius:50%;background:#6ee7a8;flex:none}.lc-dot.off{background:#c9d1d9}' +
    '.lc-ib{width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:8px;background:none;color:#fff;cursor:pointer}.lc-ib:hover{background:rgba(255,255,255,.16)}' +
    '.lc-menu{position:absolute;z-index:6;top:56px;right:8px;min-width:210px;padding:6px;background:#fff;border:1px solid #d8dee4;border-radius:10px;box-shadow:0 10px 28px rgba(27,31,36,.2)}.lc-menu button{display:block;width:100%;padding:9px 10px;border:0;border-radius:6px;background:none;text-align:left;cursor:pointer;font-weight:500}.lc-menu button:hover{background:#f6f8fa}' +
    '.lc-banner{padding:7px 14px;background:#f6f8fa;border-bottom:1px solid #e6e9ec;font-size:12.5px;color:#4a5058}' +
    '.lc-body{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:14px;scrollbar-width:thin}' +
    '.lc-intro h2{margin:0 0 4px;font-size:17px;font-weight:650;letter-spacing:-.01em}.lc-intro p{margin:0 0 12px;color:#4a5058}' +
    '.lc-links{display:grid;gap:0;margin:0 0 12px;border:1px solid #e6e9ec;border-radius:8px;overflow:hidden}.lc-links a,.lc-links button{display:block;width:100%;padding:10px 12px;border:0;border-top:1px solid #e6e9ec;background:#fff;text-align:left;cursor:pointer;text-decoration:none;color:#1b1f24}.lc-links>:first-child{border-top:0}.lc-links a:hover,.lc-links button:hover{background:#f6f8fa}.lc-links b{display:block;font-size:13.5px}.lc-links small{display:block;color:#6e7681;font-size:12.5px;line-height:1.4}' +
    '.lc-f{display:grid;gap:8px;margin-bottom:10px}.lc-f label{font-size:12px;font-weight:600;color:#4a5058;margin-bottom:-4px}.lc-f input,.lc-f select{width:100%;height:40px;padding:0 12px;border:1px solid #d8dee4;border-radius:8px;background:#fff;outline:0;font-size:14px}.lc-f input:focus,.lc-f select:focus{border-color:var(--a);box-shadow:0 0 0 3px rgba(11,110,92,.14)}' +
    '.lc-card{margin:12px 0;padding:12px;border:1px solid #d8dee4;border-radius:8px;background:#f6f8fa}.lc-card p{margin:0 0 8px;font-size:13px;color:#4a5058}.lc-card .row{display:flex;gap:8px}.lc-card input{flex:1;min-width:0;height:38px;padding:0 10px;border:1px solid #d8dee4;border-radius:6px;background:#fff;outline:0}.lc-card input:focus{border-color:var(--a)}.lc-card .act{display:flex;gap:8px;margin-top:8px}' +
    '.lc-err{margin:8px 0;padding:9px 12px;border-radius:8px;background:#fdf0ef;border:1px solid #f0c9c5;color:#8f2a1d;font-size:13px}' +
    '.lc-day{text-align:center;margin:12px 0 6px;font-size:11.5px;font-weight:600;color:#8b939d}.lc-evt{text-align:center;margin:8px 16px;font-size:12px;color:#6e7681}' +
    '.lc-row{display:flex;gap:8px;margin:2px 0;align-items:flex-end}.lc-row.me{justify-content:flex-end}.lc-row .lc-av{width:28px;height:28px;font-size:11px}.lc-sp{width:28px;flex:none}' +
    '.lc-bub{max-width:80%;padding:8px 12px;border-radius:12px;overflow-wrap:anywhere;white-space:pre-wrap}.lc-row.me .lc-bub{background:var(--a);color:#fff;border-bottom-right-radius:3px}.lc-row.me .lc-bub a{color:#fff}.lc-row.ag .lc-bub{background:#f1f3f5;border-bottom-left-radius:3px}.lc-bub a{text-decoration:underline}' +
    '.lc-nm{margin:8px 0 1px 36px;font-size:11.5px;font-weight:600;color:#6e7681}.lc-meta{margin:1px 4px 0;font-size:11px;color:#8b939d;text-align:right}.lc-meta.ag{text-align:left;margin-left:36px}.lc-meta button{border:0;background:none;color:#b3392c;font-weight:600;cursor:pointer;text-decoration:underline;padding:0}' +
    '.lc-row.pend .lc-bub{opacity:.6}.lc-row.fail .lc-bub{background:#b3392c}' +
    '.lc-typ{display:flex;gap:8px;align-items:flex-end;margin:6px 0}.lc-typ .dots{display:flex;gap:4px;padding:11px 13px;border-radius:12px;background:#f1f3f5}.lc-typ i{width:6px;height:6px;border-radius:50%;background:#8b939d;animation:lcDot 1.2s infinite}.lc-typ i:nth-child(2){animation-delay:.15s}.lc-typ i:nth-child(3){animation-delay:.3s}@keyframes lcDot{0%,80%,100%{opacity:.3}40%{opacity:1}}' +
    '.lc-end{margin:14px 0 4px;padding:14px;border:1px solid #d8dee4;border-radius:8px;text-align:center}.lc-end b{display:block}.lc-end p{margin:4px 0 10px;color:#4a5058;font-size:13px}.lc-stars{display:flex;justify-content:center;gap:2px;margin:8px 0}.lc-stars button{border:0;background:none;padding:2px;cursor:pointer;color:#c9d1d9}.lc-stars button.on{color:#e0a313}.lc-stars svg{fill:currentColor}.lc-end textarea{width:100%;min-height:60px;padding:8px 10px;border:1px solid #d8dee4;border-radius:8px;resize:vertical;outline:0;margin-bottom:8px}' +
    '.lc-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 14px;border:1px solid var(--a);border-radius:8px;background:var(--a);color:#fff;font-weight:600;cursor:pointer}.lc-btn.ghost{background:#fff;color:#1b1f24;border-color:#d8dee4}.lc-btn:disabled{opacity:.5;cursor:default}' +
    '.lc-hist{display:grid;gap:6px}.lc-hist button{display:block;width:100%;text-align:left;padding:10px 12px;border:1px solid #e6e9ec;border-radius:8px;background:#fff;cursor:pointer}.lc-hist button:hover{background:#f6f8fa}.lc-hist b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-hist small{color:#6e7681;font-size:12px}.lc-back{display:inline-flex;align-items:center;gap:4px;margin:0 0 8px;border:0;background:none;color:var(--a);font-weight:600;cursor:pointer;padding:2px 0}' +
    '.lc-foot{padding:8px 12px calc(8px + env(safe-area-inset-bottom));border-top:1px solid #e6e9ec;background:#fff}.lc-in{display:flex;align-items:flex-end;gap:8px;padding:6px 6px 6px 12px;border:1px solid #d8dee4;border-radius:10px;background:#fff}.lc-in:focus-within{border-color:var(--a);box-shadow:0 0 0 3px rgba(11,110,92,.14)}' +
    '.lc-in textarea{flex:1;min-width:0;max-height:120px;padding:6px 0;margin:0;resize:none;overflow-y:auto;outline:0!important;border:0!important;background:transparent!important;line-height:1.5;-webkit-appearance:none}.lc-in textarea::placeholder{color:#8b939d}' +
    '.lc-send{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:8px;background:var(--a);color:#fff;cursor:pointer}.lc-send:disabled{opacity:.35;cursor:default}' +
    '.lc-cnt{min-height:14px;margin:2px 4px 0;font-size:10.5px;color:#8b939d;text-align:right}.lc-cnt.hot{color:#b3392c}.lc-note{margin:2px 2px 0;font-size:11px;line-height:1.4;color:#8b939d;text-align:center}.lc-note a{color:#6e7681}' +
    /* the PhotoZone AI panel docks on the right and pushes the page on wide screens. Wide: we step aside. Narrow: only one of the two is shown. */
    '@media(min-width:1024px){html.pz-ai-open .lc-root.r{--sx:var(--pzai-w,0px)}}@media(max-width:1023.98px){html.pz-ai-open .lc-root{display:none}}' +
    '@media(max-width:767.98px){body.pz-has-bnav .lc-root{--bn:calc(62px + env(safe-area-inset-bottom))}.lc-root.hm .lc-launch{display:none}.lc-root{z-index:9005}.lc-panel{inset:0;bottom:0;width:100%;height:100dvh;border-radius:0;border:0}.lc-root.r .lc-panel,.lc-root.l .lc-panel{right:0;left:0}.lc-top{padding-top:calc(10px + env(safe-area-inset-top))}.lc-ib{width:40px;height:40px}.lc-in textarea,.lc-f input,.lc-f select,.lc-card input{font-size:16px}}' +

    /* modern look (v3): white header, soft shadow, round bubbles, pictures, link bar, lightbox */
    '.lc-launch{box-shadow:0 8px 24px rgba(16,24,40,.22),0 2px 6px rgba(16,24,40,.1);transition:transform .15s,filter .15s}.lc-launch:hover{transform:translateY(-1px)}' +
    '.lc-panel{border-radius:18px;border:1px solid #e4e7ec;box-shadow:0 24px 64px rgba(16,24,40,.2),0 2px 8px rgba(16,24,40,.06)}' +
    '.lc-top{background:#fff;color:#101828;padding:14px 8px 12px 16px;border-bottom:1px solid #eef0f3}.lc-top .lc-av{border:0;width:38px;height:38px}.lc-ttl b{font-size:15.5px}.lc-ttl small{color:#667085;opacity:1}' +
    '.lc-dot{background:#12b76a;box-shadow:0 0 0 3px rgba(18,183,106,.16)}.lc-dot.off{background:#c0c6cf;box-shadow:none}' +
    '.lc-ib{color:#667085;border-radius:10px}.lc-ib:hover{background:#f2f4f7;color:#101828}' +
    '.lc-menu{border-radius:12px;border-color:#e4e7ec;box-shadow:0 16px 40px rgba(16,24,40,.16)}.lc-menu button{border-radius:8px}' +
    '.lc-body{padding:16px 16px 8px;background:#fff}.lc-intro h2{font-size:18px}.lc-links{border-radius:12px;border-color:#e4e7ec}' +
    '.lc-f input,.lc-f select{border-radius:10px;border-color:#e4e7ec;background:#f9fafb}.lc-f input:focus,.lc-f select:focus{background:#fff}' +
    '.lc-col{display:flex;flex-direction:column;gap:4px;max-width:80%;min-width:0}.lc-row.me .lc-col{align-items:flex-end}.lc-row.ag .lc-col{align-items:flex-start}.lc-col .lc-bub{max-width:100%}' +
    '.lc-bub{border-radius:16px;padding:9px 13px}.lc-row.me .lc-bub{border-bottom-right-radius:5px}.lc-row.ag .lc-bub{background:#f2f4f7;border-bottom-left-radius:5px}' +
    '.lc-imgs{display:grid;gap:4px;grid-template-columns:repeat(2,minmax(0,1fr));width:min(260px,100%)}.lc-imgs.one{grid-template-columns:1fr}.lc-imgs button{display:block;padding:0;border:0;border-radius:12px;overflow:hidden;background:#eef0f3;cursor:zoom-in;aspect-ratio:4/3}.lc-imgs.one button{aspect-ratio:auto;max-height:240px}' +
    '.lc-imgs img{display:block;width:100%;height:100%;object-fit:cover}.lc-imgs.one img{object-fit:contain;max-height:240px}.lc-imgs .gone{display:grid;place-items:center;height:100%;min-height:70px;font-size:12px;color:#98a2b3}' +
    '.lc-foot{border-top:1px solid #eef0f3;padding:10px 12px calc(10px + env(safe-area-inset-bottom))}.lc-in{border-radius:14px;border-color:#e4e7ec;background:#f9fafb;padding:5px 5px 5px 6px}.lc-in:focus-within{background:#fff}.lc-in textarea{padding:8px 4px}' +
    '.lc-send{border-radius:10px}.lc-att{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:#667085;cursor:pointer}.lc-att:hover{background:#eceff3;color:#101828}.lc-att[hidden]{display:none}' +
    '.lc-tray{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px}.lc-tray .lc-th{position:relative;width:56px;height:56px;border-radius:10px;overflow:hidden;background:#eef0f3;border:1px solid #e4e7ec}.lc-th img{display:block;width:100%;height:100%;object-fit:cover}' +
    '.lc-th .rm{position:absolute;top:2px;right:2px;width:20px;height:20px;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(16,24,40,.72);color:#fff;cursor:pointer;padding:0}.lc-th .bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(16,24,40,.25)}.lc-th .bar i{display:block;height:100%;background:var(--a);width:0}' +
    '.lc-th.err{border-color:#f0c9c5}.lc-th.err::after{content:"!";position:absolute;inset:0;display:grid;place-items:center;background:rgba(179,57,44,.82);color:#fff;font-weight:700;font-size:20px}.lc-th.up img{opacity:.55}' +
    '.lc-trayinfo{flex:1;min-width:120px;font-size:11.5px;color:#667085;line-height:1.35}.lc-trayinfo button{border:0;background:none;padding:0;color:var(--a);font-weight:600;cursor:pointer;text-decoration:underline}.lc-trayinfo .e{color:#b3392c}' +
    '.lc-linkbar{margin:0 0 8px;padding:10px;border:1px solid #e4e7ec;border-radius:12px;background:#f9fafb}.lc-linkbar p{margin:0 0 6px;font-size:12px;color:#475467;line-height:1.4}.lc-linkbar .row{display:flex;gap:6px}.lc-linkbar input{flex:1;min-width:0;height:36px;padding:0 10px;border:1px solid #e4e7ec;border-radius:8px;background:#fff;outline:0}.lc-linkbar input:focus{border-color:var(--a)}' +
    '.lc-linkbar .e{margin:6px 0 0;color:#b3392c}.lc-guest{margin:0 0 6px;font-size:11.5px;color:#667085;text-align:center}.lc-guest a{color:var(--a);font-weight:600}' +
    '.lc-lb{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(16,24,40,.86);padding:20px}.lc-lb img{max-width:100%;max-height:100%;border-radius:8px;background:#fff}.lc-lb button{position:absolute;top:14px;right:14px;width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;cursor:pointer}' +
    '.lc-dropping .lc-panel::after{content:"Drop pictures to send";position:absolute;inset:0;display:grid;place-items:center;background:rgba(255,255,255,.92);border:2px dashed var(--a);border-radius:18px;color:var(--a);font-weight:650;font-size:16px;pointer-events:none}' +
    '@media(max-width:767.98px){.lc-panel{border-radius:0}.lc-top{padding-top:calc(12px + env(safe-area-inset-top))}}' +
    '@media(prefers-reduced-motion:reduce){.lc-root *{animation:none!important;transition:none!important}}';


  /* ───────── pictures (signed-in members only) ───────── */
  function canFiles() { return !!(S.cfg && S.cfg.files_on && S.me && S.me.up && S.conv && S.conv.status === 'open'); }
  function readyFiles() { return S.files.filter(function (f) { return f.st === 'ok'; }); }
  function uploading() { return S.files.some(function (f) { return f.st === 'up'; }); }
  function paintFoot() {
    if (!S.cfg) return; var can = !!(S.cfg.files_on && S.me && S.me.up);
    attBtn.hidden = !can; guestEl.hidden = !(S.cfg.files_on && S.me === null && S.view === 'chat');
    if (!guestEl.hidden) guestEl.innerHTML = 'Want to send pictures? <a href="/auth/login?next=' + encodeURIComponent(location.pathname) + '">Sign in</a>.';
  }
  function bub(m) {
    var h = m.b ? '<div class="lc-bub">' + linkify(m.b) + '</div>' : '';
    if (m.f && m.f.length) {
      h += '<div class="lc-imgs' + (m.f.length === 1 ? ' one' : '') + '">' + m.f.map(function (f) { return '<button type="button" data-img="' + esc(f.u) + '" aria-label="Open picture"><img src="' + esc(f.t || f.u) + '" alt="" loading="lazy" onerror="this.parentNode.innerHTML=\'<span class=&quot;gone&quot;>Picture removed</span>\'"></button>'; }).join('') + '</div>';
    }
    return h || '<div class="lc-bub"></div>';
  }
  function openLb(src) {
    if (!/^https:\/\/img\.photozonegraphy\.com\//.test(src)) return; closeLb();
    lb = document.createElement('div'); lb.className = 'lc-lb'; lb.innerHTML = '<img alt="" src="' + esc(src) + '"><button type="button" aria-label="Close">' + ic('x', 20) + '</button>';
    lb.addEventListener('click', closeLb); document.body.appendChild(lb);
  }
  function closeLb() { if (lb) { lb.remove(); lb = null; } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb) { e.stopPropagation(); closeLb(); } }, true);

  function addFiles(list) {
    if (!canFiles()) return; var c = S.cfg, max = c.file_max_count || 15, mb = c.file_max_mb || 60, err = '';
    [].forEach.call(list || [], function (f) {
      if (S.files.length >= max) { err = 'You can add up to ' + max + ' pictures to one message.'; S.bar = !!c.link_bar; return; }
      if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { err = 'Only JPG, PNG, WebP and GIF pictures can be sent.'; return; }
      if (f.size > mb * 1048576) { err = 'Each picture can be up to ' + mb + ' MB.'; return; }
      var it = { key: rid(), name: f.name, st: 'up', pct: 0, u: '', t: URL.createObjectURL(f), id: 0, err: '' }; S.files.push(it); uploadOne(f, it);
    });
    S.fileErr = err; paintTray(); onInput();
  }
  function uploadOne(f, it) {
    var fd = new FormData(); fd.append('file', f, f.name); fd.append('kind', 'chat');
    var x = new XMLHttpRequest(); it.xhr = x; x.open('POST', '/livechat/upload.php'); x.setRequestHeader('X-PZG-Chat', '1'); x.withCredentials = true;
    x.upload.onprogress = function (e) { if (e.lengthComputable) { it.pct = Math.round(e.loaded / e.total * 100); var b = tray.querySelector('[data-k="' + it.key + '"] .bar i'); if (b) b.style.width = it.pct + '%'; } };
    x.onload = function () {
      var d = null; try { d = JSON.parse(x.responseText); } catch (e) { }
      if (x.status >= 200 && x.status < 300 && d && d.ok) { it.st = 'ok'; it.id = d.file.id; it.u = d.file.u; it.left = d.left; if (d.left <= 0 && S.cfg.link_bar) S.bar = true; }
      else { it.st = 'err'; it.err = (d && d.error) || 'The picture could not be uploaded.'; S.fileErr = it.err; if (d && d.error && /daily limit/.test(d.error) && S.cfg.link_bar) S.bar = true; }
      paintTray(); onInput();
    };
    x.onerror = function () { it.st = 'err'; it.err = 'The connection was lost. Please try again.'; S.fileErr = it.err; paintTray(); onInput(); };
    x.send(fd);
  }
  function paintTray() {
    var has = S.files.length > 0, c = S.cfg || {};
    tray.hidden = !(has || S.fileErr) || !S.me;
    tray.innerHTML = S.files.map(function (f) {
      return '<div class="lc-th ' + f.st + '" data-k="' + f.key + '" title="' + esc(f.err || f.name) + '"><img src="' + esc(f.t) + '" alt=""><button type="button" class="rm" data-rm="' + f.key + '" aria-label="Remove">' + ic('x', 12) + '</button>' + (f.st === 'up' ? '<span class="bar"><i style="width:' + f.pct + '%"></i></span>' : '') + '</div>';
    }).join('') + '<div class="lc-trayinfo">' + (S.fileErr ? '<span class="e">' + esc(S.fileErr) + '</span><br>' : '') + (has ? S.files.length + ' of ' + (c.file_max_count || 15) + ' pictures. ' : '') + (c.link_bar && S.me ? '<button type="button" data-more>' + (S.bar ? 'Hide' : 'Need to send more?') + '</button>' : '') + '</div>';
    linkbar.hidden = !(S.bar && c.link_bar && S.me);
    if (!linkbar.hidden && !linkbar.firstChild) linkbar.innerHTML = '<p>Upload your files to <a href="' + esc(c.cloud_url || '/cloud') + '" target="_blank" rel="noopener">PhotoZone Cloud</a>, create a share link, and paste it here.</p><div class="row"><input type="url" data-lnk placeholder="https://photozonegraphy.com/…" maxlength="400" autocomplete="off"><button type="button" class="lc-btn" data-addlnk>Add link</button></div><p class="e" data-lerr hidden></p>';
    if (linkbar.hidden) linkbar.innerHTML = '';
  }
  function onTrayClick(e) {
    var rm = e.target.closest('[data-rm]');
    if (rm) { var k = rm.getAttribute('data-rm'), f = S.files.filter(function (x) { return x.key === k; })[0]; if (f) { if (f.xhr && f.st === 'up') f.xhr.abort(); S.files = S.files.filter(function (x) { return x !== f; }); S.fileErr = ''; paintTray(); onInput(); } return; }
    if (e.target.closest('[data-more]')) { S.bar = !S.bar; paintTray(); }
  }
  function onLinkClick(e) {
    if (!e.target.closest('[data-addlnk]')) return; var inp = $('[data-lnk]', linkbar), er = $('[data-lerr]', linkbar), v = (inp.value || '').trim();
    if (!/^https:\/\/([a-z0-9-]+\.)*photozonegraphy\.com\/[^\s<>"]{1,300}$/i.test(v)) { er.hidden = false; er.textContent = 'That does not look like a PhotoZone link. Paste the share link from PhotoZone Cloud or Transfer.'; return; }
    er.hidden = true; ta.value = (ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' : '') + v; inp.value = ''; S.bar = false; paintTray(); onInput(); ta.focus();
  }
  /* "Talk to a person" from PhotoZone AI: the text is put in the box and the visitor sends it themselves */
  function applyPre() {
    if (!S.pre || !ta || !S.open) return; if (!S.conv && S.opening) return;
    if (!ta.value.trim() && !mySent()) { ta.value = S.pre.slice(0, S.cfg.max_len); S.pre = ''; onInput(); if (window.innerWidth >= 768) ta.focus(); } else S.pre = '';
  }

  /* ───────── helpers ───────── */
  function initials(n) { return esc((String(n || '?').trim().charAt(0) || '?').toUpperCase()); }
  function avatar(n, src) { return src ? '<img class="lc-av" src="' + esc(src) + '" alt="" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;lc-av&quot;>' + initials(n) + '</span>\'">' : '<span class="lc-av">' + initials(n) + '</span>'; }
  function linkify(t) { return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer nofollow">$1</a>'); }
  function dayKey(ts) { var d = new Date(ts * 1000); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(ts) { var d = new Date(ts * 1000), n = new Date(), y = new Date(n.getTime() - 864e5); if (d.toDateString() === n.toDateString()) return 'Today'; if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); }
  function clock(ts) { return new Date(ts * 1000).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  function aiOk() { var b = document.getElementById('pzAiLaunch'); return !!(window.PZGNavbar && window.PZGNavbar.openAI && b && !b.hidden); }
  var beep = function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c = beep.c || (beep.c = new A()), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 800; g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.06, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .22); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .23); } catch (e) { } };
  var baseTitle = document.title, flashT = null;
  function flash(on) { clearInterval(flashT); if (!on) { document.title = baseTitle; return; } var k = 0; flashT = setInterval(function () { document.title = (k++ % 2 ? baseTitle : 'New reply'); }, 1200); }
  function typingNow() { return !!(ta && ta.value.trim() && Date.now() - S.typedAt < 4000); }
  function mySent() { return S.msgs.some(function (m) { return m.s === 'v'; }); }

  /* ───────── build ───────── */
  function build() {
    var c = S.cfg, st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'lc-root ' + (c.position === 'left' ? 'l' : 'r') + (c.mobile === 'hide' ? ' hm' : '');
    var v = root.style; v.setProperty('--a', c.accent); v.setProperty('--r', c.radius + 'px'); v.setProperty('--w', c.panel_width + 'px'); v.setProperty('--h', c.panel_height + 'px'); v.setProperty('--ox', c.offset_x + 'px'); v.setProperty('--oy', c.offset_y + 'px'); v.setProperty('--ls', c.launcher_size + 'px');
    root.innerHTML =
      '<button type="button" class="lc-launch' + (c.launcher_style === 'label' ? ' lbl' : '') + '" aria-label="Open live chat" aria-expanded="false">' + ic('chat', 26) + '<span class="lc-lab">' + esc(c.launcher_label) + '</span><i class="lc-badge" hidden>0</i></button>' +
      '<div class="lc-inv" hidden></div>' +
      '<section class="lc-panel" role="dialog" aria-label="Live chat with ' + esc(c.brand) + '" hidden>' +
      '<header class="lc-top"><span class="lc-agav"></span><div class="lc-ttl"><b>' + esc(c.brand) + '</b><small data-status></small></div>' +
      '<button type="button" class="lc-ib" data-menu aria-label="Chat menu" aria-expanded="false">' + ic('more', 18) + '</button><button type="button" class="lc-ib" data-min aria-label="Close chat">' + ic('x', 20) + '</button></header>' +
      '<div class="lc-menu" hidden></div><div class="lc-body" data-body aria-live="polite"></div>' +
      '<footer class="lc-foot"><p class="lc-guest" hidden></p><div class="lc-tray" hidden></div><div class="lc-linkbar" hidden></div><form data-form novalidate><div class="lc-in"><button type="button" class="lc-att" data-att aria-label="Add pictures" title="Add pictures" hidden>' + ic('clip', 20) + '</button><textarea rows="1" maxlength="' + c.max_len + '" enterkeyhint="send" aria-label="Your message" placeholder="' + esc(c.placeholder) + '"></textarea><button type="submit" class="lc-send" aria-label="Send message" disabled>' + ic('send', 18) + '</button></div><div class="lc-cnt"></div></form><input type="file" data-fin accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden>' +
      '<p class="lc-note">' + (c.typing_preview ? 'Our team can see what you type before you send it. ' : '') + 'Chats are saved so we can help you better. <a href="/legal/privacy-policy">Privacy</a></p></footer></section>';
    document.body.appendChild(root);
    panel = $('.lc-panel', root); launch = $('.lc-launch', root); bodyEl = $('[data-body]', root); ta = $('textarea', root); sendBtn = $('.lc-send', root); form = $('[data-form]', root);
    menuEl = $('.lc-menu', root); statusEl = $('[data-status]', root); invEl = $('.lc-inv', root); foot = $('.lc-foot', root);
    tray = $('.lc-tray', root); linkbar = $('.lc-linkbar', root); attBtn = $('[data-att]', root); fin = $('[data-fin]', root); guestEl = $('.lc-guest', root);

    launch.addEventListener('click', function () { setOpen(!S.open); });
    $('[data-min]', root).addEventListener('click', function () { setOpen(false); });
    $('[data-menu]', root).addEventListener('click', function (e) { e.stopPropagation(); toggleMenu(); });
    document.addEventListener('click', function (e) { if (!menuEl.hidden && !menuEl.contains(e.target)) toggleMenu(false); var o = e.target.closest && e.target.closest('[data-lc-open]'); if (o) { e.preventDefault(); setOpen(true); } });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); if (!menuEl.hidden) toggleMenu(false); else setOpen(false); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
    ta.addEventListener('input', onInput);
    bodyEl.addEventListener('click', onBodyClick); bodyEl.addEventListener('change', onBodyChange);
    attBtn.addEventListener('click', function () { fin.click(); });
    fin.addEventListener('change', function () { addFiles(fin.files); fin.value = ''; });
    tray.addEventListener('click', onTrayClick); linkbar.addEventListener('click', onLinkClick);
    ta.addEventListener('paste', function (e) { var it = (e.clipboardData && e.clipboardData.files) || []; if (it.length && canFiles()) { var imgs = [].filter.call(it, function (f) { return /^image\//.test(f.type); }); if (imgs.length) { e.preventDefault(); addFiles(imgs); } } });
    ['dragenter', 'dragover'].forEach(function (ev) { panel.addEventListener(ev, function (e) { if (canFiles() && e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') > -1) { e.preventDefault(); root.classList.add('lc-dropping'); } }); });
    ['dragleave', 'drop'].forEach(function (ev) { panel.addEventListener(ev, function (e) { if (ev === 'drop' && canFiles()) { e.preventDefault(); addFiles(e.dataTransfer.files); } if (ev === 'drop' || e.target === panel) root.classList.remove('lc-dropping'); }); });
    invEl.addEventListener('click', function (e) { if (e.target.closest('.lc-x')) { dismissInvite(); return; } S.invited = true; setOpen(true); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { flash(false); if (S.open && S.conv) { stopPoll(); startPoll(0); } } });
  }

  /* ───────── painting ───────── */
  function paintHead() {
    var c = S.conv, a = c && c.agent, on = S.online, t;
    $('.lc-agav', root).innerHTML = a && S.cfg.avatars ? avatar(a.n, a.av) : '';
    if (c && c.typing && S.cfg.typing) t = '<span class="lc-dot"></span>' + esc((a && a.n) || 'Support') + ' is typing…';
    else if (c && c.status === 'closed') t = '<span class="lc-dot off"></span>Chat ended';
    else if (a) t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + esc(a.n) + (on ? ' · online' : ' · away');
    else t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + (on ? esc(S.cfg.reply_text) : 'Offline · we reply when we are back');
    statusEl.innerHTML = t;
  }
  function paintLauncher() { var b = $('.lc-badge', root); b.hidden = !(S.unread > 0 && !S.open); b.textContent = S.unread > 9 ? '9+' : S.unread; launch.classList.toggle('open', S.open); }
  function onInput() {
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; var n = ta.value.length, mx = S.cfg.max_len;
    sendBtn.disabled = !(ta.value.trim() || readyFiles().length) || S.busy || uploading(); $('.lc-cnt', root).textContent = n > mx * .7 ? n + '/' + mx : ''; $('.lc-cnt', root).classList.toggle('hot', n >= mx * .95);
    S.typedAt = Date.now();
    if (S.conv && S.conv.status === 'open' && ta.value.trim() && Date.now() - S.tpSent > 3000) { S.tpSent = Date.now(); api('typing', { t: S.tok, on: 1, draft: S.cfg.typing_preview ? ta.value.slice(0, 300) : '' }).catch(function () { }); }
    if (S.autoTxt !== null && ta.value !== S.autoTxt) S.autoTxt = null;
  }
  function paintBody(keep) {
    var near = bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 90, c = S.conv, closed = c && c.status === 'closed', h = '';
    foot.hidden = S.view !== 'chat' || !!closed; paintFoot();
    if (S.view === 'history') h = histHtml();
    else if (S.view === 'hthread') h = '<button class="lc-back" data-act="hist">' + ic('back', 16) + 'Past chats</button>' + (S.hthread ? msgsHtml(S.hthread, null) : '<p class="lc-evt">Loading…</p>');
    else {
      if (!S.opening && !mySent()) h += introHtml();
      if (S.msgs.length) h += '<div>' + msgsHtml(S.msgs, c) + '</div>';
      if (c && c.typing && S.cfg.typing && !closed) h += '<div class="lc-typ">' + (c.agent ? avatar(c.agent.n, c.agent.av) : '<span class="lc-sp"></span>') + '<div class="dots"><i></i><i></i><i></i></div></div>';
      if (c && c.dn && mySent() && S.cfg.ask_details && !S.skip && !closed) h += detailsHtml();
      if (closed) h += endHtml(c);
    }
    if (S.err) h += '<div class="lc-err" role="alert">' + esc(S.err) + '</div>';
    var keepVals = bodyEl.querySelector('#lc-dn') ? { n: val('#lc-dn'), e: val('#lc-de') } : null;
    bodyEl.innerHTML = h;
    if (keepVals) { setVal('#lc-dn', keepVals.n); setVal('#lc-de', keepVals.e); }
    if (S.topic) { var ts = $('#lc-t', bodyEl); if (ts) ts.value = S.topic; var ss2 = $('#lc-s', bodyEl); if (ss2 && S.sub) ss2.value = S.sub; }
    if (!keep || near) bodyEl.scrollTop = bodyEl.scrollHeight;
  }
  function val(s) { var e = $(s, bodyEl); return e ? e.value : ''; }
  function setVal(s, v) { var e = $(s, bodyEl); if (e && v) e.value = v; }
  function introHtml() {
    var c = S.cfg, me = S.me, on = S.online;
    var h = '<div class="lc-intro"><h2>' + esc((on ? c.welcome_title : c.offline_title).replace('{name}', me && me.f ? ', ' + me.f : '')) + '</h2><p>' + esc(on ? c.welcome_text : c.offline_text) + '</p></div>';
    if (c.topics_on && S.topics.length) {
      var t = S.topics.filter(function (x) { return String(x.id) === String(S.topic); })[0];
      h += '<div class="lc-f"><label for="lc-t">Topic (optional)</label><select id="lc-t"><option value="">Choose a topic…</option>' + S.topics.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select>';
      if (t && t.subs.length) h += '<label for="lc-s">Subtopic (optional)</label><select id="lc-s"><option value="">Choose a subtopic…</option>' + t.subs.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select>';
      h += '</div>';
    }
    var links = '';
    if (c.show_ai && aiOk()) links += '<button type="button" data-act="ai"><b>Try PhotoZone AI</b><small>' + esc(c.ai_text) + '</small></button>';
    if (c.show_help) links += '<a href="/help/"><b>Help Center</b><small>Guides and fixes for accounts, contests, Cloud and Transfer.</small></a>';
    if (links) h += '<div class="lc-links">' + links + '</div>';
    return h;
  }
  function detailsHtml() {
    return '<div class="lc-card"><p>Want a reply if you leave this page? Add your name and email. Both are optional.</p><div class="row"><input id="lc-dn" placeholder="Name" maxlength="60" autocomplete="name"><input id="lc-de" type="email" placeholder="Email" autocomplete="email"></div><div class="act"><button type="button" class="lc-btn" data-act="dsave">Save</button><button type="button" class="lc-btn ghost" data-act="dskip">No thanks</button></div></div>';
  }
  function msgsHtml(list, c) {
    var h = '', lastDay = '', lastS = '', lastVis = 0; list.forEach(function (m) { if (m.s === 'v' && !m.pending && !m.failed) lastVis = m.id; });
    list.forEach(function (m, i) {
      var d = dayKey(m.ts); if (d !== lastDay) { h += '<div class="lc-day">' + esc(dayLabel(m.ts)) + '</div>'; lastDay = d; lastS = ''; }
      if (m.s === 's') { h += '<div class="lc-evt">' + esc(m.b) + '</div>'; lastS = ''; return; }
      var nx = list[i + 1], end = !(nx && nx.s === m.s && dayKey(nx.ts) === d), first = lastS !== m.s; lastS = m.s;
      if (m.s === 'a') {
        if (first && S.cfg.agent_names) h += '<div class="lc-nm">' + esc(m.n || 'Support') + '</div>';
        h += '<div class="lc-row ag">' + (end && S.cfg.avatars ? avatar(m.n, m.av) : '<span class="lc-sp"></span>') + '<div class="lc-col">' + bub(m) + '</div></div>';
        if (end) h += '<div class="lc-meta ag">' + clock(m.ts) + '</div>';
      } else {
        h += '<div class="lc-row me' + (m.pending ? ' pend' : '') + (m.failed ? ' fail' : '') + '"><div class="lc-col">' + bub(m) + '</div></div>';
        if (end) h += '<div class="lc-meta">' + (m.failed ? 'Not sent. <button data-retry="' + esc(m.id) + '">Retry</button>' : (m.pending ? 'Sending…' : (S.cfg.read_receipts && c && c.ar >= m.id && m.id === lastVis ? 'Seen · ' + clock(m.ts) : clock(m.ts)))) + '</div>';
      }
    });
    return h;
  }
  function endHtml(c) {
    var h = '<div class="lc-end"><b>This chat has ended</b>';
    if (c.rating) h += '<p>Thanks for rating us ' + c.rating + ' out of 5.</p>';
    else if (S.cfg.rating) h += '<p>How was your experience?</p><div class="lc-stars" role="group" aria-label="Rate this chat">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-star="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + ic('star', 26) + '</button>'; }).join('') + '</div><textarea id="lc-rn" maxlength="500" placeholder="Anything we could do better? (optional)"></textarea><button type="button" class="lc-btn" data-act="rate" disabled>Send rating</button> ';
    else h += '<p>Need anything else?</p>';
    return h + '<button type="button" class="lc-btn ghost" data-act="new" style="margin-top:6px">Start a new chat</button></div>';
  }
  function histHtml() {
    var h = '<button class="lc-back" data-act="back">' + ic('back', 16) + 'Back</button><div class="lc-hist">';
    if (!S.hist) return h + '<p class="lc-evt">Loading…</p></div>';
    if (!S.hist.length) return h + '<p class="lc-evt">You have no saved chats yet.</p></div>';
    return h + S.hist.map(function (r) { return '<button data-hid="' + r.id + '"><b>' + esc(r.topic || 'Chat LC-' + r.id) + '</b><small>' + esc(new Date(r.created_ts * 1000).toLocaleDateString()) + ' · ' + esc(r.last_preview || '') + '</small></button>'; }).join('') + '</div>';
  }

  /* ───────── actions ───────── */
  var star = 0;
  function onBodyChange(e) {
    var t = e.target;
    if (t.id === 'lc-t') { S.topic = t.value; S.sub = ''; fillTemplate(); paintBody(true); }
    else if (t.id === 'lc-s') { S.sub = t.value; fillTemplate(); }
  }
  function fillTemplate() {   // same idea as the contact form: a subtopic writes a ready message, unless the visitor already typed their own
    var tp = S.topics.filter(function (x) { return String(x.id) === String(S.topic); })[0], sb = tp && tp.subs.filter(function (x) { return String(x.id) === String(S.sub); })[0];
    if (!sb || !sb.msg) return;
    if (ta.value.trim() === '' || (S.autoTxt !== null && ta.value === S.autoTxt)) { ta.value = sb.msg; S.autoTxt = sb.msg; onInput(); }
  }
  function topicText() {
    var tp = S.topics.filter(function (x) { return String(x.id) === String(S.topic); })[0], sb = tp && tp.subs.filter(function (x) { return String(x.id) === String(S.sub); })[0];
    return [tp && tp.name, sb && sb.name].filter(Boolean).join(' / ');
  }
  function onBodyClick(e) {
    var t = e.target.closest('[data-act],[data-star],[data-retry],[data-hid],[data-img]'); if (!t) return; var act = t.getAttribute('data-act');
    if (t.hasAttribute('data-img')) { openLb(t.getAttribute('data-img')); return; }
    if (t.hasAttribute('data-star')) { star = +t.getAttribute('data-star'); [].forEach.call(bodyEl.querySelectorAll('.lc-stars button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-star') <= star); }); var rb = $('[data-act="rate"]', bodyEl); if (rb) rb.disabled = false; return; }
    if (t.hasAttribute('data-retry')) { var id = t.getAttribute('data-retry'), m = S.msgs.filter(function (x) { return String(x.id) === id; })[0]; if (m) send(m); return; }
    if (t.hasAttribute('data-hid')) { S.view = 'hthread'; S.hthread = null; paintBody(); api('thread', { id: +t.getAttribute('data-hid') }).then(function (d) { S.hthread = d.msgs; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); return; }
    if (act === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
    else if (act === 'rate') { api('rate', { t: S.tok, rating: star, note: val('#lc-rn') }).then(function () { if (S.conv) S.conv.rating = star; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); }
    else if (act === 'new') newChat();
    else if (act === 'back') { S.view = 'chat'; paintBody(); }
    else if (act === 'hist') { S.view = 'history'; paintBody(); }
    else if (act === 'dskip') { S.skip = true; ss('pzg_lc_skip', '1'); paintBody(true); }
    else if (act === 'dsave') {
      var n = val('#lc-dn').trim(), em = val('#lc-de').trim(); if (!n && !em) { S.skip = true; paintBody(true); return; }
      api('details', { t: S.tok, name: n, email: em }).then(function () { if (S.conv) S.conv.dn = 0; S.err = ''; paintBody(true); }).catch(function (x) { S.err = x.message; paintBody(true); });
    }
  }
  function newChat() { stopPoll(); S.conv = null; S.msgs = []; S.lastId = 0; S.tok = ''; ls('pzg_lc_t', null); star = 0; S.view = 'chat'; S.err = ''; S.skip = false; ss('pzg_lc_skip', null); S.topic = ''; S.sub = ''; S.autoTxt = null; ta.value = ''; onInput(); startSession(true); }

  function toggleMenu(force) {
    var open = force === undefined ? menuEl.hidden : force; menuEl.hidden = !open; $('[data-menu]', root).setAttribute('aria-expanded', String(open)); if (!open) return;
    var c = S.conv, items = [];
    if (S.cfg.show_ai && aiOk()) items.push(['ai', 'Ask PhotoZone AI']);
    if (S.me) items.push(['hist', 'My past chats']);
    if (c && S.cfg.transcript && mySent()) items.push(['tr', 'Email me this chat']);
    items.push(['snd', S.sound ? 'Turn sound off' : 'Turn sound on']);
    if (c && c.status === 'open' && mySent()) items.push(['end', 'End this chat']);
    menuEl.innerHTML = items.map(function (i) { return '<button type="button" data-m="' + i[0] + '">' + esc(i[1]) + '</button>'; }).join('');
    menuEl.onclick = function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return; var m = b.getAttribute('data-m'); toggleMenu(false);
      if (m === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
      else if (m === 'snd') { S.sound = !S.sound; ls('pzg_lc_snd', S.sound ? '1' : '0'); }
      else if (m === 'hist') { S.view = 'history'; S.hist = null; paintBody(); api('history', {}).then(function (d) { S.hist = d.rows; paintBody(); }).catch(function () { }); }
      else if (m === 'tr') { api('transcript', { t: S.tok }).then(function () { S.msgs.push({ id: 'n' + rid(), s: 's', b: 'A copy of this chat was emailed to you.', ts: Date.now() / 1000 }); paintBody(true); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
      else if (m === 'end') { api('close', { t: S.tok }).then(function (d) { applyConv(d.conv); paintBody(); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
    };
  }

  function send(retryMsg) {
    var rf = retryMsg ? (retryMsg.fids || []) : readyFiles();
    var text = retryMsg ? retryMsg.b : ta.value.trim(); if ((!text && !rf.length) || S.busy || !S.conv || (!retryMsg && uploading())) return; S.err = '';
    var m = retryMsg || { id: 'p' + rid(), s: 'v', b: text, ts: Math.floor(Date.now() / 1000), pending: 1, cid: rid(), f: rf.map(function (x) { return { id: x.id, u: x.u, t: x.t, local: 1 }; }), fids: rf.map(function (x) { return x.id; }) };
    m.pending = 1; m.failed = 0; if (!retryMsg) { S.msgs.push(m); ta.value = ''; S.autoTxt = null; S.files = []; S.bar = false; paintTray(); onInput(); } paintBody();
    api('send', { t: S.tok, text: text, cid: m.cid, topic: topicText(), files: m.fids || [] }).then(function (d) {
      var real = d.msg; S.msgs = S.msgs.filter(function (x) { return x !== m; });
      if (real && !S.msgs.some(function (x) { return x.id === real.id; })) { S.msgs.push(real); S.msgs.sort(function (a, b) { return a.id - b.id; }); }
      if (real) S.lastId = Math.max(S.lastId, real.id); if (d.conv) applyConv(d.conv); paintBody();
    }).catch(function (x) {
      if (x.data && x.data.gone) { newChat(); S.err = 'That chat is no longer available. A new one was started, please send your message again.'; return; }
      m.pending = 0; m.failed = 1; S.err = x.status === 429 ? x.message : ''; paintBody(true);
    });
  }

  /* ───────── heartbeat ───────── */
  function applyConv(c) { if (!c) return; S.conv = c; if (c.t) { S.tok = c.t; ls('pzg_lc_t', c.t); } S.iv = Math.max(2, Math.min(60, c.iv || S.iv)); if (S.open) S.unread = 0; paintHead(); paintLauncher(); }
  function startPoll(delay) { if (S.pollOn || !S.open || !S.conv) return; S.pollOn = true; tick(delay == null ? S.iv * 1000 : delay); }
  function stopPoll() { S.pollOn = false; clearTimeout(S.pt); if (S.ctl) S.ctl.abort(); }
  function tick(ms) { clearTimeout(S.pt); S.pt = setTimeout(doPoll, ms); }
  function doPoll() {
    if (!S.pollOn || !S.open || !S.conv) return;
    S.ctl = new AbortController(); var seen = !document.hidden, ty = typingNow();
    api('poll', { t: S.tok, after: S.lastId, open: seen ? 1 : 0, read: seen ? S.lastId : 0, typing: ty ? 1 : 0, draft: (S.cfg.typing_preview && ty) ? ta.value.slice(0, 300) : '' }, S.ctl.signal).then(function (d) {
      if (!d.conv) { newChat(); return; }
      var fresh = [], c0 = S.conv;
      (d.msgs || []).forEach(function (m) { if (!S.msgs.some(function (x) { return x.id === m.id; })) { S.msgs.push(m); fresh.push(m); S.lastId = Math.max(S.lastId, m.id); } });
      S.msgs.sort(function (a, b) { return (typeof a.id === 'number' ? a.id : 9e15) - (typeof b.id === 'number' ? b.id : 9e15); });
      applyConv(d.conv);
      if (fresh.length || !c0 || c0.typing !== d.conv.typing || c0.ar !== d.conv.ar || c0.status !== d.conv.status || c0.rating !== d.conv.rating || c0.dn !== d.conv.dn) paintBody(true);
      if (fresh.some(function (m) { return m.s === 'a'; }) && (document.hidden || !S.open)) { if (S.cfg.sound && S.sound) beep(); flash(true); S.unread++; paintLauncher(); }
      if (d.conv.status === 'closed' && d.conv.rating) { S.pollOn = false; return; }
      tick((document.hidden ? Math.max(S.iv, 15) : S.iv) * 1000);
    }).catch(function (e) { if (e.name === 'AbortError') return; if (e.data && e.data.off) { destroy(); return; } tick(Math.max(S.iv, 8) * 1000); });
  }
  /* closed window: a slow presence ping (also what tells the team someone is on the page) */
  function hello(first) {
    return api('hello', { path: location.pathname, title: document.title.slice(0, 100), ref: first ? document.referrer : '', t: S.tok, vid: S.vid }).then(function (d) {
      S.online = d.online; S.me = d.user || null;
      if (d.conv) { var prev = S.unread; S.conv = S.open ? S.conv : d.conv; if (!S.open) { S.tok = d.conv.t; S.unread = d.conv.unread; if (S.unread > prev && !first && S.cfg.sound && S.sound) beep(); } }
      if (d.invite && !S.open && (!d.conv || d.conv.status !== 'open')) showInvite(d.invite);
      paintHead(); paintLauncher(); paintFoot();
    }).catch(function (e) { if (e.data && e.data.off) destroy(); });
  }
  function showInvite(i) { if (S.invite) return; S.invite = i; invEl.innerHTML = avatar(i.n, i.av) + '<p><b>' + esc(i.n) + '</b>' + esc(i.text) + '</p><button type="button" class="lc-x" aria-label="Dismiss">' + ic('x', 14) + '</button>'; invEl.hidden = false; }
  function dismissInvite() { invEl.hidden = true; S.invite = null; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); }

  /* opening the window starts (or resumes) the session: the team is told and may write first */
  function startSession(fresh) {
    S.opening = true; paintBody();
    return api('open', { t: S.tok, vid: S.vid, path: location.pathname, ref: document.referrer, new: fresh ? 1 : 0, invite: S.invited ? 1 : 0 }).then(function (d) {
      S.opening = false; S.online = d.online; S.invited = false; S.msgs = d.msgs || []; S.lastId = S.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0);
      applyConv(d.conv); paintBody(); startPoll(S.iv * 1000); applyPre();
    }).catch(function (x) {
      S.opening = false; S.err = x.message + (x.data && x.data.login ? ' You can sign in from the top of the page.' : ''); paintBody();
    });
  }
  function setOpen(o) {
    o = !!o; if (o === S.open) return; S.open = o; panel.hidden = !o; launch.setAttribute('aria-expanded', String(o)); toggleMenu(false);
    if (o) {
      invEl.hidden = true; if (S.invite) { S.invited = true; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); S.invite = null; }
      S.unread = 0; flash(false); ss('pzg_lc_open', '1'); S.view = 'chat'; S.err = '';
      if (window.innerWidth < 1024 && window.PZGNavbar && window.PZGNavbar.closeAI) { try { window.PZGNavbar.closeAI(); } catch (e) { } }
      window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'shown' } }));
      paintHead(); onInput(); startSession(false);
      if (window.innerWidth >= 768) setTimeout(function () { ta.focus(); }, 80);
    } else {
      stopPoll(); ss('pzg_lc_open', null); if (S.conv && ta.value.trim()) api('typing', { t: S.tok, on: 0 }).catch(function () { });
      window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'hidden' } }));
    }
    paintLauncher();
  }
  function destroy() { stopPoll(); if (root) root.remove(); }

  function init() {
    loadCfg().then(function (d) {
      S.cfg = d.cfg; S.online = d.online; S.topics = d.topics || []; S.iv = d.cfg.ping_open || 5;
      if (!S.cfg.enabled || !showHere(S.cfg)) return;
      build();
      window.PZGLiveChat = { open: function (o) { if (o && o.text) S.pre = String(o.text); setOpen(true); applyPre(); }, close: function () { setOpen(false); }, toggle: function () { setOpen(!S.open); }, isOpen: function () { return S.open; }, online: function () { return S.online; } };
      window.dispatchEvent(new CustomEvent('pzg:livechat-ready', { detail: { online: S.online } }));
      hello(true).then(function () {
        var q = new URLSearchParams(location.search);
        if (q.get('chat') === '1') { q.delete('chat'); try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) { } setOpen(true); }
        else if (ss('pzg_lc_open') === '1' && window.innerWidth >= 768) setOpen(true);
      });
      setInterval(function () { if (!document.hidden && !S.open) hello(false); }, Math.max(10, S.cfg.ping_idle || 30) * 1000);
    }).catch(function () { });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();