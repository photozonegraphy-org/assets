/* livechat.js (v3) - PhotoZone Graphy live chat, visitor side. Rebuilt from scratch.
   <script src="https://cdn.photozonegraphy.com/js/livechat.js" defer></script>
   Settings come from /livechat/api.php?a=cfg (admin panel, Live Chat, Settings).
   Flow: start screen (guests: full name and email; signed-in members need nothing, the chat starts at once) > chat. Signed-in members send pictures (up to 20 MB each, larger ones are
   shrunk in the browser first). Guests who tap "Sign in" get the site's login popup. Updates are a heartbeat (2 to 60 seconds, admin setting). */
(function () {
  'use strict';
  if (window.__pzgLc) return; window.__pzgLc = 1;

  var API = '/livechat/api.php', UPLOAD = '/livechat/upload.php', LOGO = 'https://img.photozonegraphy.com/assets/photozonegraphy-logo.svg', IMG_HOST = /^https:\/\/img\.photozonegraphy\.com\//;
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } return null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var P = {
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    send: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', back: '<path d="m15 18-6-6 6-6"/>', clip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>', lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  var ic = function (n, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; };

  var S = { cfg: null, online: false, me: null, tok: ls('pzg_lc_t') || '', vid: ls('pzg_lc_v') || '', conv: null, msgs: [], lastId: 0, open: false, view: 'form', busy: false, pt: 0, ctl: null, pollOn: false, iv: 5,
    unread: 0, sound: ls('pzg_lc_snd') !== '0', invite: null, invited: false, hist: null, hthread: null, err: '', typedAt: 0, tpSent: 0, opening: false, files: [], fileErr: '', bar: false, pre: '', fe: {} };
  if (!/^[a-f0-9]{32}$/.test(S.vid)) { var rb = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(rb); S.vid = Array.prototype.map.call(rb, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); ls('pzg_lc_v', S.vid); }

  var quick, root, panel, launch, bodyEl, ta, sendBtn, form, menuEl, invEl, foot, tray, linkbar, attBtn, fin, guestEl, lb, headEl;

  function api(a, body, signal) {
    return fetch(API + '?a=' + a, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-PZG-Chat': '1' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d || d.ok === false) { var e = new Error((d && d.error) || 'Something went wrong. Please try again.'); e.status = r.status; e.data = d || {}; throw e; } return d; }); });
  }
  function loadCfg() {
    var c = ls('pzg_lc_cfg3'); if (c) { try { var o = JSON.parse(c); if (Date.now() - o.t < 300000) return Promise.resolve(o.d); } catch (e) { } }
    return fetch(API + '?a=cfg', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) { if (!d || !d.ok) throw 0; ls('pzg_lc_cfg3', JSON.stringify({ t: Date.now(), d: d })); return d; });
  }
  function showHere(c) {
    if (window.top !== window.self) return false;
    var p = location.pathname, contact = /^\/contact(\/|$)/.test(p), list = function (s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
    if (!contact && list(c.hide_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; })) return false;
    if (c.show_on === 'contact') return contact;
    if (c.show_on === 'custom') return contact || list(c.show_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; });
    return true;
  }

  /* ───────── styles: flat white, thin borders, one accent colour, Geist ───────── */
  var CSS = '.lc-root{--a:#0b6e5c;--r:16px;--w:400px;--h:660px;--ox:20px;--oy:20px;--ls:58px;--bn:0px;--ink:#14181d;--ink2:#3d454e;--mute:#6b747e;--line:#e3e7eb;--soft:#f5f7f9;position:fixed;z-index:80;bottom:0;font:14px/1.5 Geist,Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}' +
    '.lc-root *{box-sizing:border-box}.lc-root [hidden]{display:none!important}.lc-root button,.lc-root input,.lc-root textarea{font:inherit;color:inherit}.lc-root a{color:var(--a)}.lc-root :focus-visible{outline:2px solid var(--a);outline-offset:2px}' +
    '.lc-launch{position:fixed;bottom:calc(var(--oy) + var(--bn));display:flex;align-items:center;justify-content:center;gap:9px;height:var(--ls);min-width:var(--ls);padding:0;border:0;border-radius:99px;background:var(--a);color:#fff;cursor:pointer;box-shadow:0 6px 20px rgba(20,24,29,.25);font-weight:600;transition:transform .15s}' +
    '.lc-launch:hover{transform:translateY(-1px)}.lc-launch.lbl{padding:0 22px 0 18px}.lc-launch:not(.lbl) .lc-lab{display:none}.lc-launch.open{display:none}' +
    '.lc-root.r .lc-launch,.lc-root.r .lc-panel,.lc-root.r .lc-inv{right:calc(var(--ox) + var(--sx,0px))}.lc-root.l .lc-launch,.lc-root.l .lc-panel,.lc-root.l .lc-inv{left:var(--ox)}' +
    '.lc-badge{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:#d1342c;color:#fff;font:700 11px/16px inherit;text-align:center;border:2px solid #fff;font-style:normal}' +
    '.lc-inv{position:fixed;bottom:calc(var(--oy) + var(--bn) + var(--ls) + 12px);max-width:min(310px,calc(100vw - 32px));display:flex;gap:10px;padding:12px 34px 12px 12px;border-radius:14px;background:#fff;border:1px solid var(--line);box-shadow:0 10px 30px rgba(20,24,29,.16);cursor:pointer}' +
    '.lc-inv p{margin:0;font-size:13.5px}.lc-inv b{display:block;font-size:12px;color:var(--mute)}.lc-x{position:absolute;top:6px;right:6px;width:24px;height:24px;border:0;border-radius:6px;background:none;cursor:pointer;display:grid;place-items:center;color:var(--mute)}.lc-x:hover{background:var(--soft)}' +
    '.lc-panel{position:fixed;bottom:calc(var(--oy) + var(--bn));width:min(var(--w),calc(100vw - 24px));height:min(var(--h),calc(100dvh - var(--oy) - var(--bn) - 24px));display:flex;flex-direction:column;overflow:hidden;background:#fff;border:1px solid var(--line);border-radius:var(--r);box-shadow:0 24px 70px rgba(20,24,29,.22),0 2px 8px rgba(20,24,29,.06);animation:lcIn .18s ease-out}' +
    '@keyframes lcIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.lc-top{display:flex;align-items:center;gap:10px;padding:14px 10px 12px 18px;border-bottom:1px solid var(--line);background:#fff}.lc-brand{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}.lc-logo{display:block;height:22px;width:auto;max-width:170px;object-fit:contain;object-position:left}' +
    '.lc-agent{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.lc-agent .lc-av{width:34px;height:34px}.lc-agent b{display:block;font-size:15px;line-height:1.2;font-weight:650}' +
    '.lc-status{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--mute);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#1aa564}.lc-dot.off{background:#b7bec6}' +
    '.lc-ib{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:var(--mute);cursor:pointer}.lc-ib:hover{background:var(--soft);color:var(--ink)}' +
    '.lc-menu{position:absolute;top:58px;right:10px;z-index:5;min-width:210px;padding:6px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 40px rgba(20,24,29,.16)}.lc-menu button{display:block;width:100%;padding:9px 12px;border:0;border-radius:8px;background:none;text-align:left;cursor:pointer;font-size:13.5px}.lc-menu button:hover{background:var(--soft)}' +
    '.lc-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 18px 8px;background:#fff}.lc-body::-webkit-scrollbar{width:8px}.lc-body::-webkit-scrollbar-thumb{background:#d5dae0;border-radius:8px}' +
    '.lc-hero h2{margin:0 0 6px;font-size:22px;line-height:1.2;letter-spacing:-.02em;font-weight:700}.lc-hero p{margin:0 0 18px;color:var(--mute);font-size:14px}' +
    '.lc-fld{margin:0 0 12px}.lc-fld label{display:block;margin:0 0 5px;font-size:12.5px;font-weight:600;color:var(--ink2)}.lc-fld input{width:100%;height:44px;padding:0 13px;border:1px solid #cfd5db;border-radius:10px;background:#fff;outline:0;transition:border-color .12s,box-shadow .12s}' +
    '.lc-fld input:focus{border-color:var(--a);box-shadow:0 0 0 3px color-mix(in srgb,var(--a) 18%,transparent)}.lc-fld input[readonly]{background:var(--soft);color:var(--ink2)}.lc-fld.bad input{border-color:#c4382c}.lc-fe{display:block;margin-top:4px;font-size:12px;color:#b3392c}' +
    '.lc-go{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;margin-top:4px;border:0;border-radius:10px;background:var(--a);color:#fff;font-weight:650;cursor:pointer}.lc-go:hover{filter:brightness(1.07)}.lc-go:disabled{opacity:.55;cursor:default}' +
    '.lc-why{display:flex;gap:8px;align-items:flex-start;margin:12px 0 0;font-size:12px;color:var(--mute);line-height:1.45}.lc-why svg{flex:none;margin-top:1px}' +
    '.lc-alt{margin-top:20px;border-top:1px solid var(--line);padding-top:14px;display:grid;gap:2px}.lc-alt>*{display:flex;gap:12px;align-items:center;padding:9px 6px;border:0;border-radius:10px;background:none;text-align:left;text-decoration:none;color:var(--ink);cursor:pointer}.lc-alt>*:hover{background:var(--soft)}' +
    '.lc-alt i{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:9px;background:var(--soft);color:var(--ink2)}.lc-alt b{display:block;font-size:13.5px;font-weight:600}.lc-alt small{display:block;color:var(--mute);font-size:12px;line-height:1.35}' +
    '.lc-hero.big{margin:0 0 18px;padding:22px 20px;border-radius:14px;background:var(--a);color:#fff}.lc-hero.big h2{color:#fff;font-size:23px}.lc-hero.big p{margin:0;color:rgba(255,255,255,.88)}.lc-hero.big .lc-team{display:flex;margin:0 0 14px}.lc-hero.big .lc-team i{width:34px;height:34px;margin-right:-8px;border-radius:50%;border:2px solid var(--a);background:#fff;color:var(--a);display:grid;place-items:center;font-style:normal;font-weight:700;font-size:13px}' +
    '.lc-quick{display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line);background:#fff;overflow-x:auto}.lc-quick a,.lc-quick button{flex:none;display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 13px;border:1px solid var(--line);border-radius:99px;background:#fff;color:var(--ink2);font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer}.lc-quick a:hover,.lc-quick button:hover{background:var(--soft);border-color:#cfd5db}' +
    '.lc-day{margin:14px 0 10px;text-align:center;font-size:11.5px;font-weight:600;color:var(--mute)}.lc-evt{margin:10px 0;text-align:center;font-size:12px;color:var(--mute)}' +
    '.lc-row{display:flex;align-items:flex-end;gap:8px;margin:2px 0}.lc-row.me{justify-content:flex-end}.lc-sp{flex:none;width:28px}.lc-av{flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--a);color:#fff;font-size:12px;font-weight:700}' +
    '.lc-col{display:flex;flex-direction:column;gap:4px;max-width:82%;min-width:0}.lc-row.me .lc-col{align-items:flex-end}.lc-nm{margin:8px 0 3px 36px;font-size:12px;color:var(--mute);font-weight:600}' +
    '.lc-bub{padding:9px 13px;border-radius:16px;overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.5;font-size:14px}.lc-row.ag .lc-bub{background:var(--soft);border-bottom-left-radius:5px}.lc-row.me .lc-bub{background:var(--a);color:#fff;border-bottom-right-radius:5px}.lc-row.me .lc-bub a{color:#fff;text-decoration:underline}.lc-row.pend{opacity:.65}.lc-row.fail .lc-bub{background:#b3392c}' +
    '.lc-meta{margin:2px 2px 8px;font-size:11px;color:#8a929b}.lc-meta.ag{margin-left:36px}.lc-row.me+.lc-meta{text-align:right}.lc-meta button{border:0;background:none;color:var(--a);font-weight:650;cursor:pointer;padding:0}' +
    '.lc-pic{display:block;max-width:100%;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--soft);cursor:zoom-in}.lc-pic img{display:block;max-width:100%;max-height:230px;width:auto;height:auto}.lc-gone{padding:14px 16px;border:1px dashed #cfd5db;border-radius:12px;font-size:12.5px;color:var(--mute)}' +
    '.lc-typ{display:flex;align-items:center;gap:8px;margin:4px 0 8px}.lc-typ .dots{display:flex;gap:4px;padding:12px 14px;border-radius:16px;border-bottom-left-radius:5px;background:var(--soft)}.lc-typ .dots i{width:6px;height:6px;border-radius:50%;background:#98a1ab;animation:lcB 1.2s infinite}.lc-typ .dots i:nth-child(2){animation-delay:.15s}.lc-typ .dots i:nth-child(3){animation-delay:.3s}@keyframes lcB{0%,60%,100%{transform:none;opacity:.5}30%{transform:translateY(-4px);opacity:1}}' +
    '.lc-err{margin:10px 0;padding:10px 12px;border-radius:10px;background:#fbeceb;color:#8d2a20;font-size:13px}' +
    '.lc-end{margin:18px 0 6px;padding:18px;text-align:center;border:1px solid var(--line);border-radius:14px}.lc-end b{display:block;font-size:15px}.lc-end p{margin:6px 0 10px;color:var(--mute);font-size:13px}.lc-stars{display:flex;justify-content:center;gap:2px;margin:6px 0}.lc-stars button{border:0;background:none;color:#cbd1d7;cursor:pointer;padding:2px}.lc-stars button.on{color:#e9a400}.lc-stars button.on svg{fill:currentColor}' +
    '.lc-end textarea{width:100%;min-height:62px;padding:9px 11px;border:1px solid #cfd5db;border-radius:10px;resize:vertical;margin:4px 0 8px}' +
    '.lc-btn{display:inline-flex;align-items:center;justify-content:center;height:38px;padding:0 16px;border:0;border-radius:10px;background:var(--a);color:#fff;font-weight:650;cursor:pointer}.lc-btn.ghost{background:none;border:1px solid #cfd5db;color:var(--ink)}.lc-btn:disabled{opacity:.5;cursor:default}' +
    '.lc-back{display:inline-flex;align-items:center;gap:4px;margin:0 0 10px;border:0;background:none;color:var(--mute);cursor:pointer;font-weight:600;padding:0}.lc-hist{display:grid;gap:8px}.lc-hist button{display:block;width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;text-align:left;cursor:pointer}.lc-hist button:hover{background:var(--soft)}.lc-hist small{display:block;color:var(--mute);margin-top:2px}' +
    '.lc-foot{padding:10px 14px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:#fff}.lc-in{display:flex;align-items:flex-end;gap:4px;padding:5px;border:1px solid #cfd5db;border-radius:14px;background:#fff;transition:border-color .12s,box-shadow .12s}.lc-in:focus-within{border-color:var(--a);box-shadow:0 0 0 3px color-mix(in srgb,var(--a) 16%,transparent)}' +
    '.lc-in textarea{flex:1;min-width:0;max-height:120px;min-height:34px;padding:7px 6px;border:0;outline:0;resize:none;background:none;line-height:20px}.lc-att{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:var(--mute);cursor:pointer}.lc-att:hover{background:var(--soft);color:var(--ink)}' +
    '.lc-send{flex:none;width:38px;height:38px;display:grid;place-items:center;border:0;border-radius:10px;background:var(--a);color:#fff;cursor:pointer}.lc-send:disabled{background:#e4e8ec;color:#a3abb4;cursor:default}.lc-cnt{height:0;font-size:11px;color:var(--mute);text-align:right}.lc-cnt.hot{color:#b3392c}' +
    '.lc-note{margin:8px 2px 0;font-size:11px;color:#8a929b;text-align:center;line-height:1.4}.lc-guest{margin:0 0 8px;font-size:12.5px;color:var(--mute);text-align:center}.lc-guest button{border:0;background:none;padding:0;color:var(--a);font-weight:650;cursor:pointer;text-decoration:underline}' +
    '.lc-tray{display:grid;gap:6px;margin:0 0 8px}.lc-chip{position:relative;display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft);overflow:hidden}.lc-chip>svg{flex:none;color:var(--mute)}.lc-chip .n{flex:1;min-width:0}.lc-chip b{display:block;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-chip small{display:block;font-size:11.5px;color:var(--mute)}' +
    '.lc-chip .rm{flex:none;width:24px;height:24px;display:grid;place-items:center;border:0;border-radius:6px;background:none;color:var(--mute);cursor:pointer}.lc-chip .rm:hover{background:#e4e8ec}.lc-chip .bar{position:absolute;left:0;bottom:0;height:3px;background:var(--a);width:0;transition:width .15s}.lc-chip.err{background:#fbeceb;border-color:#f0c9c5}.lc-chip.err small{color:#8d2a20}' +
    '.lc-trayinfo{font-size:12px;color:var(--mute)}.lc-trayinfo .e{color:#b3392c}.lc-trayinfo button{border:0;background:none;padding:0;color:var(--a);font-weight:650;cursor:pointer;text-decoration:underline}' +
    '.lc-linkbar{margin:0 0 8px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}.lc-linkbar p{margin:0 0 8px;font-size:12.5px;color:var(--ink2);line-height:1.45}.lc-linkbar .row{display:flex;gap:6px}.lc-linkbar input{flex:1;min-width:0;height:38px;padding:0 11px;border:1px solid #cfd5db;border-radius:9px;background:#fff;outline:0}.lc-linkbar input:focus{border-color:var(--a)}.lc-linkbar .e{margin:6px 0 0;color:#b3392c}' +
    '.lc-lb{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(14,18,22,.88);padding:20px}.lc-lb img{max-width:100%;max-height:100%;border-radius:8px;background:#fff}.lc-lb button{position:absolute;top:14px;right:14px;width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;cursor:pointer}' +
    '.lc-dropping .lc-panel::after{content:"Drop pictures to send";position:absolute;inset:0;display:grid;place-items:center;background:rgba(255,255,255,.94);border:2px dashed var(--a);border-radius:var(--r);color:var(--a);font-weight:650;font-size:16px;pointer-events:none}' +
    '@media(min-width:1024px){html.pz-ai-open .lc-root.r{--sx:var(--pzai-w,0px)}}@media(max-width:1023.98px){html.pz-ai-open .lc-root{display:none}}' +
    '@media(max-width:767.98px){body.pz-has-bnav .lc-root{--bn:calc(62px + env(safe-area-inset-bottom))}.lc-root.hm .lc-launch{display:none}.lc-root{z-index:9005}.lc-panel{inset:0;bottom:0;width:100%;height:100dvh;border-radius:0;border:0}.lc-root.r .lc-panel,.lc-root.l .lc-panel{right:0;left:0}.lc-top{padding-top:calc(14px + env(safe-area-inset-top))}.lc-fld input,.lc-in textarea{font-size:16px}}' +
    '.lc-root{--w:440px;--h:720px;--r:20px}.lc-panel{box-shadow:0 30px 80px rgba(20,24,29,.24),0 2px 6px rgba(20,24,29,.08)}' +
    '.lc-top{padding:16px 12px 14px 20px}.lc-logo{height:24px}.lc-agent .lc-av{width:40px;height:40px}.lc-agent b{font-size:16px}.lc-body{padding:20px 20px 10px}' +
    '.lc-hero.big{padding:26px 22px;border-radius:16px}.lc-hero.big h2{font-size:25px}.lc-hero.big p{font-size:14.5px;line-height:1.55}' +
    '.lc-fld input{height:48px;border-radius:12px;font-size:15px}.lc-go{height:50px;border-radius:12px;font-size:15px}' +
    '.lc-bub{padding:10px 14px;font-size:14.5px;border-radius:18px}.lc-col{max-width:84%}.lc-av,.lc-sp{width:30px;height:30px}.lc-sp{height:auto}' +
    '.lc-in{border-radius:16px;padding:6px}.lc-in textarea{font-size:14.5px}.lc-send{width:40px;height:40px;border-radius:12px}' +
    '.lc-topics{margin:0 0 16px}.lc-topics h3{margin:0 0 8px;font-size:12.5px;font-weight:650;color:var(--ink2)}.lc-topics div{display:flex;flex-wrap:wrap;gap:8px}' +
    '.lc-topics button{height:34px;padding:0 14px;border:1px solid var(--line);border-radius:99px;background:#fff;color:var(--ink);font-size:13px;font-weight:550;cursor:pointer;transition:border-color .12s,background .12s}.lc-topics button:hover{border-color:var(--a);background:var(--soft)}' +
    '.lc-me{display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;font-size:13px;color:var(--ink2)}.lc-me b{display:block;color:var(--ink);font-size:13.5px}.lc-me small{color:var(--mute);font-size:12px}' +
    '@media(max-width:767.98px){.lc-hero.big h2{font-size:22px}.lc-body{padding:16px 16px 8px}}' +
    '@media(prefers-reduced-motion:reduce){.lc-root *{animation:none!important;transition:none!important}}';

  /* ───────── small helpers ───────── */
  function initials(n) { return esc((String(n || '?').trim().charAt(0) || '?').toUpperCase()); }
  function avatar(n, src) { return src ? '<img class="lc-av" src="' + esc(src) + '" alt="" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;lc-av&quot;>' + initials(n) + '</span>\'">' : '<span class="lc-av">' + initials(n) + '</span>'; }
  function linkify(t) { return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; }); }
  function dayKey(ts) { var d = new Date(ts * 1000); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(ts) { var d = new Date(ts * 1000), n = new Date(), y = new Date(n.getTime() - 864e5); if (d.toDateString() === n.toDateString()) return 'Today'; if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); }
  function clock(ts) { return new Date(ts * 1000).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  function bytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function aiOk() { var b = document.getElementById('pzAiLaunch'); return !!(window.PZGNavbar && window.PZGNavbar.openAI && b && !b.hidden); }
  var beep = function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c = beep.c || (beep.c = new A()), o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.12, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .3); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .32); } catch (e) { } };
  var baseTitle = document.title, flashT = null;
  function flash(on) { clearInterval(flashT); if (!on) { document.title = baseTitle; return; } var k = 0; flashT = setInterval(function () { document.title = (k++ % 2 ? baseTitle : 'New message · ' + (S.cfg.brand || 'Support')); }, 1200); }
  function typingNow() { return !!(ta && ta.value.trim() && Date.now() - S.typedAt < 4000); }
  function mySent() { return S.msgs.some(function (m) { return m.s === 'v'; }); }
  function saved() { try { return JSON.parse(ls('pzg_lc_id') || '{}') || {}; } catch (e) { return {}; } }
  function validName(n) { n = String(n || '').trim(); return n.length >= 2 && /\p{L}/u.test(n); }
  function validEmail(e) { e = String(e || '').trim(); return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(e) && e.length <= 190; }
  function signIn() {
    var go = function () { var n = window.PZGLoginNudge; if (n && (n.show || n.open)) (n.show || n.open).call(n); else location.assign('/auth/login'); };
    if (window.PZGLoginNudge) return go();
    var s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/login-nudge.js'; s.onload = function () { setTimeout(go, 50); }; s.onerror = function () { location.assign('/auth/login'); }; document.head.appendChild(s);
  }

  /* ───────── build ───────── */
  function build() {
    var c = S.cfg, st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'lc-root ' + (c.position === 'left' ? 'l' : 'r') + (c.mobile === 'hide' ? ' hm' : '');
    var v = root.style; v.setProperty('--a', /^#[0-9a-fA-F]{3,8}$/.test(c.accent) ? c.accent : '#0b6e5c'); v.setProperty('--r', Math.max(10, c.radius) + 'px'); v.setProperty('--w', Math.max(c.panel_width, 380) + 'px'); v.setProperty('--h', Math.max(c.panel_height, 620) + 'px'); v.setProperty('--ox', c.offset_x + 'px'); v.setProperty('--oy', c.offset_y + 'px'); v.setProperty('--ls', c.launcher_size + 'px');
    root.innerHTML =
      '<button type="button" class="lc-launch' + (c.launcher_style === 'label' ? ' lbl' : '') + '" aria-label="Open live chat" aria-expanded="false">' + ic('chat', 26) + '<span class="lc-lab">' + esc(c.launcher_label) + '</span><i class="lc-badge" hidden>0</i></button>' +
      '<div class="lc-inv" hidden></div>' +
      '<section class="lc-panel" role="dialog" aria-label="Live chat with ' + esc(c.brand) + '" hidden>' +
      '<header class="lc-top"><div class="lc-brand" data-head></div>' +
      '<button type="button" class="lc-ib" data-menu aria-label="Chat menu" aria-expanded="false">' + ic('more', 18) + '</button><button type="button" class="lc-ib" data-min aria-label="Close chat">' + ic('x', 20) + '</button></header>' +
      '<div class="lc-menu" hidden></div><div class="lc-quick" hidden></div><div class="lc-body" data-body aria-live="polite"></div>' +
      '<footer class="lc-foot" hidden><p class="lc-guest" hidden></p><div class="lc-tray" hidden></div><div class="lc-linkbar" hidden></div><form data-form novalidate><div class="lc-in"><button type="button" class="lc-att" data-att aria-label="Add pictures" title="Add pictures" hidden>' + ic('clip', 20) + '</button><textarea rows="1" maxlength="' + c.max_len + '" enterkeyhint="send" aria-label="Your message" placeholder="' + esc(c.placeholder) + '"></textarea><button type="submit" class="lc-send" aria-label="Send message" disabled>' + ic('send', 18) + '</button></div><div class="lc-cnt"></div></form><input type="file" data-fin accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden>' +
      '<p class="lc-note">' + (c.typing_preview ? 'Our team can see what you type before you send it. ' : '') + 'Chats are saved so we can help you better. <a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy</a></p></footer></section>';
    document.body.appendChild(root);
    panel = $('.lc-panel', root); launch = $('.lc-launch', root); bodyEl = $('[data-body]', root); ta = $('textarea', root); sendBtn = $('.lc-send', root); form = $('[data-form]', root);
    menuEl = $('.lc-menu', root); quick = $('.lc-quick', root); invEl = $('.lc-inv', root); foot = $('.lc-foot', root); headEl = $('[data-head]', root);
    tray = $('.lc-tray', root); linkbar = $('.lc-linkbar', root); attBtn = $('[data-att]', root); fin = $('[data-fin]', root); guestEl = $('.lc-guest', root);

    launch.addEventListener('click', function () { setOpen(!S.open); });
    $('[data-min]', root).addEventListener('click', function () { setOpen(false); });
    $('[data-menu]', root).addEventListener('click', function (e) { e.stopPropagation(); toggleMenu(); });
    document.addEventListener('click', function (e) { if (!menuEl.hidden && !menuEl.contains(e.target)) toggleMenu(false); var o = e.target.closest && e.target.closest('[data-lc-open]'); if (o) { e.preventDefault(); setOpen(true); } });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); if (lb) closeLb(); else if (!menuEl.hidden) toggleMenu(false); else setOpen(false); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
    ta.addEventListener('input', onInput);
    bodyEl.addEventListener('click', onBodyClick); quick.addEventListener('click', onBodyClick); bodyEl.addEventListener('submit', onStart);
    attBtn.addEventListener('click', function () { fin.click(); });
    fin.addEventListener('change', function () { addFiles(fin.files); fin.value = ''; });
    tray.addEventListener('click', onTrayClick); linkbar.addEventListener('click', onLinkClick); guestEl.addEventListener('click', function (e) { if (e.target.closest('button')) signIn(); });
    ta.addEventListener('paste', function (e) { var it = (e.clipboardData && e.clipboardData.files) || []; if (it.length && canFiles()) { var imgs = [].filter.call(it, function (f) { return /^image\//.test(f.type); }); if (imgs.length) { e.preventDefault(); addFiles(imgs); } } });
    ['dragenter', 'dragover'].forEach(function (ev) { panel.addEventListener(ev, function (e) { if (canFiles() && e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') > -1) { e.preventDefault(); root.classList.add('lc-dropping'); } }); });
    ['dragleave', 'drop'].forEach(function (ev) { panel.addEventListener(ev, function (e) { if (ev === 'drop' && canFiles()) { e.preventDefault(); addFiles(e.dataTransfer.files); } if (ev === 'drop' || e.target === panel) root.classList.remove('lc-dropping'); }); });
    invEl.addEventListener('click', function (e) { if (e.target.closest('.lc-x')) { dismissInvite(); return; } S.invited = true; setOpen(true); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { flash(false); if (S.open && S.conv) { stopPoll(); startPoll(0); } } });
    window.addEventListener('pzg:auth-changed', function () { hello(false).then(function () { if (S.open) paintBody(true); }); });
  }

  /* ───────── painting ───────── */
  function paintHead() {
    var c = S.conv, a = c && c.agent, on = S.online, t;
    if (c && c.typing && S.cfg.typing) t = '<span class="lc-dot"></span>' + esc((a && a.n) || 'Support') + ' is typing…';
    else if (c && c.status === 'closed') t = '<span class="lc-dot off"></span>Chat ended';
    else if (a) t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + (on ? 'Online' : 'Away');
    else t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + (on ? esc(S.cfg.reply_text) : 'Offline. We reply when we are back');
    if (a && S.view === 'chat') { headEl.className = 'lc-agent'; headEl.innerHTML = (S.cfg.avatars ? avatar(a.n, a.av) : '') + '<div style="min-width:0"><b>' + esc(a.n) + '</b><div class="lc-status">' + t + '</div></div>'; }
    else { headEl.className = 'lc-brand'; headEl.innerHTML = '<img class="lc-logo" src="' + LOGO + '" alt="' + esc(S.cfg.brand || 'PhotoZone Graphy') + '"><div class="lc-status">' + t + '</div>'; }
  }
  function paintLauncher() { var b = $('.lc-badge', root); b.hidden = !(S.unread > 0 && !S.open); b.textContent = S.unread > 9 ? '9+' : S.unread; launch.classList.toggle('open', S.open); }
  function onInput() {
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; var n = ta.value.length, mx = S.cfg.max_len;
    sendBtn.disabled = !(ta.value.trim() || readyFiles().length) || S.busy || uploading(); $('.lc-cnt', root).textContent = n > mx * .7 ? n + '/' + mx : ''; $('.lc-cnt', root).classList.toggle('hot', n >= mx * .95);
    S.typedAt = Date.now();
    if (S.conv && S.conv.status === 'open' && ta.value.trim() && Date.now() - S.tpSent > 3000) { S.tpSent = Date.now(); api('typing', { t: S.tok, on: 1, draft: S.cfg.typing_preview ? ta.value.slice(0, 300) : '' }).catch(function () { }); }
  }
  function paintBody(keep) {
    var near = bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 90, c = S.conv, closed = c && c.status === 'closed', h = '';
    var inChat = S.view === 'chat' && !!c, qh = '';
    if (inChat && S.cfg.show_ai && aiOk()) qh += '<button type="button" data-act="ai">' + ic('spark', 15) + 'Ask PhotoZone AI</button>';
    if (inChat && S.cfg.show_help) qh += '<a href="/help/" target="_blank" rel="noopener">' + ic('book', 15) + 'Help Center</a>';
    quick.innerHTML = qh; quick.hidden = !qh;
    foot.hidden = !inChat || !!closed; paintFoot(); paintHead();
    if (S.view === 'history') h = histHtml();
    else if (S.view === 'hthread') h = '<button class="lc-back" data-act="hist">' + ic('back', 16) + 'Past chats</button>' + (S.hthread ? msgsHtml(S.hthread, null) : '<p class="lc-evt">Loading…</p>');
    else if (S.view === 'form' || !c) h = formHtml();
    else {
      if (S.msgs.length) h += '<div>' + msgsHtml(S.msgs, c) + '</div>'; else h += '<div class="lc-hero"><h2>Say hello</h2><p>Write your question below. A real person from our team will answer here.</p></div>';
      if (c.typing && S.cfg.typing && !closed) h += '<div class="lc-typ">' + (c.agent ? avatar(c.agent.n, c.agent.av) : '<span class="lc-sp"></span>') + '<div class="dots"><i></i><i></i><i></i></div></div>';
      if (closed) h += endHtml(c);
    }
    if (S.err) h += '<div class="lc-err" role="alert">' + esc(S.err) + '</div>';
    var keepForm = bodyEl.querySelector('#lc-n') ? { n: $('#lc-n', bodyEl).value, e: $('#lc-e', bodyEl).value, f: document.activeElement && document.activeElement.id } : null;
    bodyEl.innerHTML = h;
    if (keepForm && S.view === 'form') { var n1 = $('#lc-n', bodyEl), e1 = $('#lc-e', bodyEl); if (n1 && !n1.readOnly && keepForm.n) n1.value = keepForm.n; if (e1 && !e1.readOnly && keepForm.e) e1.value = keepForm.e; if (keepForm.f) { var f1 = document.getElementById(keepForm.f); if (f1 && bodyEl.contains(f1)) f1.focus(); } }
    if (!keep || near) bodyEl.scrollTop = bodyEl.scrollHeight;
  }
  function formHtml() {
    var c = S.cfg, me = S.me, on = S.online, sv = saved(), nm = me ? me.n : (sv.n || ''), em = me ? me.e : (sv.e || ''), lock = !!(me && me.n && me.e), fe = S.fe || {};
    var h = '<div class="lc-hero big"><div class="lc-team"><i>P</i><i>Z</i><i>G</i></div><h2>' + esc((on ? c.welcome_title : c.offline_title).replace('{name}', me && me.f ? ', ' + me.f : '')) + '</h2><p>' + esc(on ? c.welcome_text : c.offline_text) + '</p></div>' +
      (me ? '<div class="lc-me">' + (me.av ? '<img class="lc-av" src="' + esc(me.av) + '" alt="">' : '') + '<span><b>' + esc(me.n || me.f || 'Member') + '</b><small>Signed in. No details needed.</small></span></div>' : '') +
      '<div class="lc-topics"><h3>What do you need help with?</h3><div>' + [['Account and sign-in', 'Hi, I need help with my account or signing in.'], ['Contests', 'Hi, I have a question about a contest.'], ['Cloud or Transfer', 'Hi, I have a question about PhotoZone Cloud or Transfer.'], ['Plans and billing', 'Hi, I have a question about my plan or a payment.'], ['Report a problem', 'Hi, I want to report a problem on the site.']].map(function (t) { return '<button type="button" data-topic="' + esc(t[1]) + '">' + esc(t[0]) + '</button>'; }).join('') + '</div></div>' +
      '<form data-start novalidate>' + (me ? '' : '<div class="lc-fld' + (fe.n ? ' bad' : '') + '"><label for="lc-n">Full name</label><input id="lc-n" name="name" maxlength="80" autocomplete="name" value="' + esc(nm) + '"' + (lock ? ' readonly' : '') + ' placeholder="Your full name">' + (fe.n ? '<span class="lc-fe">' + esc(fe.n) + '</span>' : '') + '</div>' +
      '<div class="lc-fld' + (fe.e ? ' bad' : '') + '"><label for="lc-e">Email address</label><input id="lc-e" name="email" type="email" maxlength="190" autocomplete="email" value="' + esc(em) + '"' + (lock ? ' readonly' : '') + ' placeholder="you@example.com">' + (fe.e ? '<span class="lc-fe">' + esc(fe.e) + '</span>' : '') + '</div>') +
      '<button type="submit" class="lc-go"' + (S.opening ? ' disabled' : '') + '>' + (S.opening ? 'Starting…' : 'Start chat' + ic('send', 18)) + '</button>' +
      '<p class="lc-why">' + ic('lock', 14) + '<span>' + (me ? 'You are signed in, so we already have your name and email. We email you if we reply while you are away.' : 'Replies appear in this chat, so keep the page open. We do not send emails to guests. Sign in to get notified.') + ' We never share your details. <a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy</a></span></p></form>';
    var alt = '';
    if (c.show_ai && aiOk()) alt += '<button type="button" data-act="ai"><i>' + ic('spark', 18) + '</i><span><b>Ask PhotoZone AI</b><small>' + esc(c.ai_text) + '</small></span></button>';
    if (c.show_help) alt += '<a href="/help/"><i>' + ic('book', 18) + '</i><span><b>Help Center</b><small>Guides for accounts, contests, Cloud and Transfer.</small></span></a>';
    if (S.me) alt += '<button type="button" data-act="hist"><i>' + ic('chat', 18) + '</i><span><b>My past chats</b><small>Read your earlier conversations.</small></span></button>';
    return h + (alt ? '<div class="lc-alt">' + alt + '</div>' : '');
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
  function bub(m) {
    var h = m.b ? '<div class="lc-bub">' + linkify(m.b) + '</div>' : '';
    (m.f || []).forEach(function (f) {
      if (f.local) h += '<div class="lc-bub" style="font-size:12.5px">' + ic('img', 14) + ' ' + esc(f.n || 'Picture') + '</div>';
      else if (IMG_HOST.test(f.u || '')) h += '<button type="button" class="lc-pic" data-img="' + esc(f.u) + '" aria-label="Open picture"><img src="' + esc(f.u) + '" alt="' + esc(f.n || 'Picture') + '" loading="lazy" onerror="this.parentNode.outerHTML=\'<div class=&quot;lc-gone&quot;>This picture was removed.</div>\'"></button>';
    });
    return h || '<div class="lc-bub"></div>';
  }
  function endHtml(c) {
    var h = '<div class="lc-end"><b>This chat has ended</b>';
    if (c.rating) h += '<p>Thanks for rating us ' + c.rating + ' out of 5.</p>';
    else if (S.cfg.rating) h += '<p>How was your experience?</p><div class="lc-stars" role="group" aria-label="Rate this chat">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-star="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + ic('star', 26) + '</button>'; }).join('') + '</div><textarea id="lc-rn" maxlength="500" placeholder="Anything we could do better? (optional)"></textarea><button type="button" class="lc-btn" data-act="rate" disabled>Send rating</button> ';
    else h += '<p>Need anything else?</p>';
    return h + '<button type="button" class="lc-btn ghost" data-act="new" style="margin-top:8px">Start a new chat</button></div>';
  }
  function histHtml() {
    var h = '<button class="lc-back" data-act="back">' + ic('back', 16) + 'Back</button><div class="lc-hist">';
    if (!S.hist) return h + '<p class="lc-evt">Loading…</p></div>';
    if (!S.hist.length) return h + '<p class="lc-evt">You have no saved chats yet.</p></div>';
    return h + S.hist.map(function (r) { return '<button data-hid="' + r.id + '"><b>' + esc(r.topic || 'Chat LC-' + r.id) + '</b><small>' + esc(new Date(r.created_ts * 1000).toLocaleDateString()) + ' · ' + esc(r.last_preview || '') + '</small></button>'; }).join('') + '</div>';
  }

  /* ───────── pictures: members only. Big pictures are shrunk to the limit here, in the browser, before they are sent. ───────── */
  function canFiles() { return !!(S.cfg && S.cfg.files_on && S.me && S.me.up && S.conv && S.conv.status === 'open' && S.view === 'chat'); }
  function readyFiles() { return S.files.filter(function (f) { return f.st === 'ok'; }); }
  function uploading() { return S.files.some(function (f) { return f.st === 'up' || f.st === 'opt'; }); }
  function paintFoot() {
    if (!S.cfg || !foot) return; var can = !!(S.cfg.files_on && S.me && S.me.up);
    attBtn.hidden = !can; guestEl.hidden = !(S.cfg.files_on && !S.me && S.view === 'chat');
    if (!guestEl.hidden) guestEl.innerHTML = 'Want to send pictures? <button type="button">Sign in</button>';
    paintTray();
  }
  function openLb(src) {
    if (!IMG_HOST.test(src)) return; closeLb();
    lb = document.createElement('div'); lb.className = 'lc-lb'; lb.innerHTML = '<img alt="" src="' + esc(src) + '"><button type="button" aria-label="Close">' + ic('x', 20) + '</button>';
    lb.addEventListener('click', closeLb); document.body.appendChild(lb);
  }
  function closeLb() { if (lb) { lb.remove(); lb = null; } }
  function shrink(file, maxB) {   // draw the picture on a canvas and lower quality, then size, until it fits
    return new Promise(function (res, rej) {
      var go = function (bmp) {
        var w = bmp.width, h = bmp.height; if (!w || !h || w * h > 4e8) return rej(new Error('This picture is too large to prepare in the browser.'));
        var type = file.type === 'image/png' || file.type === 'image/webp' ? 'image/webp' : 'image/jpeg', scale = Math.min(1, 8000 / Math.max(w, h), Math.sqrt(36e6 / (w * h))), q = .9, tries = 0;
        var cv = document.createElement('canvas'), cx = cv.getContext('2d');
        (function step() {
          cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale)); if (type === 'image/jpeg') { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); } else cx.clearRect(0, 0, cv.width, cv.height);
          cx.drawImage(bmp, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (!b) return rej(new Error('This picture could not be prepared.'));
            if (b.size <= maxB * .97) { if (bmp.close) bmp.close(); return res({ blob: b, type: type }); }
            if (++tries > 14) return rej(new Error('This picture could not be made small enough.'));
            if (q > .62) q -= .1; else { scale *= .82; q = .82; }
            step();
          }, type, q);
        })();
      };
      if (window.createImageBitmap) createImageBitmap(file, { imageOrientation: 'from-image' }).then(go, function () { createImageBitmap(file).then(go, function () { rej(new Error('This picture could not be read.')); }); });
      else rej(new Error('Your browser cannot shrink large pictures. Please choose a smaller one.'));
    });
  }
  function addFiles(list) {
    if (!canFiles()) return; var c = S.cfg, max = c.file_max_count || 15, mb = c.file_max_mb || 20, src = c.file_src_mb || 100, err = '';
    [].forEach.call(list || [], function (f) {
      if (S.files.length >= max) { err = 'You can add up to ' + max + ' pictures to one message.'; S.bar = !!c.link_bar; return; }
      if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { err = 'Only JPG, PNG, WebP and GIF pictures can be sent.'; return; }
      if (f.size > src * 1048576) { err = 'Each picture can be up to ' + src + ' MB. For bigger files, share a PhotoZone Cloud link.'; S.bar = !!c.link_bar; return; }
      var it = { key: rid(), name: f.name, size: f.size, st: 'up', pct: 0, id: 0, err: '' }; S.files.push(it);
      if (f.size <= mb * 1048576) { uploadOne(f, it); return; }
      if (f.type === 'image/gif') { it.st = 'err'; it.err = 'GIF pictures can be up to ' + mb + ' MB.'; return; }
      it.st = 'opt';
      shrink(f, mb * 1048576).then(function (r) { if (S.files.indexOf(it) < 0) return; it.name = f.name.replace(/\.[^.]+$/, '') + (r.type === 'image/webp' ? '.webp' : '.jpg'); it.size = r.blob.size; it.st = 'up'; uploadOne(new File([r.blob], it.name, { type: r.type }), it); paintTray(); })
        .catch(function (e) { it.st = 'err'; it.err = e.message; paintTray(); onInput(); });
    });
    S.fileErr = err; paintTray(); onInput();
  }
  function uploadOne(f, it) {
    var fd = new FormData(); fd.append('file', f, f.name); fd.append('kind', 'chat');
    var x = new XMLHttpRequest(); it.xhr = x; x.open('POST', UPLOAD); x.setRequestHeader('X-PZG-Chat', '1'); x.withCredentials = true;
    x.upload.onprogress = function (e) { if (e.lengthComputable) { it.pct = Math.round(e.loaded / e.total * 100); var b = tray.querySelector('[data-k="' + it.key + '"] .bar'); if (b) b.style.width = it.pct + '%'; } };
    x.onload = function () {
      var d = null; try { d = JSON.parse(x.responseText); } catch (e) { }
      if (x.status >= 200 && x.status < 300 && d && d.ok) { it.st = 'ok'; it.id = d.file.id; it.u = d.file.u; if (d.left <= 0 && S.cfg.link_bar) S.bar = true; }
      else { it.st = 'err'; it.err = (d && d.error) || 'The picture could not be uploaded.'; if (d && d.login) { S.me = null; paintFoot(); } if (/daily limit/.test(it.err) && S.cfg.link_bar) S.bar = true; }
      paintTray(); onInput();
    };
    x.onerror = function () { it.st = 'err'; it.err = 'The connection was lost. Please try again.'; paintTray(); onInput(); };
    x.send(fd);
  }
  function paintTray() {
    if (!tray) return; var has = S.files.length > 0, c = S.cfg || {};
    tray.hidden = !(has || S.fileErr || (c.link_bar && S.me)) || !S.me || S.view !== 'chat';
    tray.innerHTML = S.files.map(function (f) {
      var sub = f.st === 'opt' ? 'Making it smaller…' : f.st === 'up' ? 'Uploading ' + f.pct + '%' : f.st === 'err' ? esc(f.err) : bytes(f.size) + ' · ready';
      return '<div class="lc-chip ' + f.st + '" data-k="' + f.key + '">' + ic('img', 18) + '<div class="n"><b>' + esc(f.name) + '</b><small>' + sub + '</small></div><button type="button" class="rm" data-rm="' + f.key + '" aria-label="Remove">' + ic('x', 14) + '</button>' + (f.st === 'up' ? '<span class="bar" style="width:' + f.pct + '%"></span>' : '') + '</div>';
    }).join('') + '<div class="lc-trayinfo">' + (S.fileErr ? '<span class="e">' + esc(S.fileErr) + '</span> ' : '') + (has ? S.files.length + ' of ' + (c.file_max_count || 15) + '. ' : '') + (c.link_bar && S.me ? '<button type="button" data-more>' + (S.bar ? 'Hide' : 'Need to send more?') + '</button>' : '') + '</div>';
    linkbar.hidden = !(S.bar && c.link_bar && S.me && S.view === 'chat');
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
  /* "Talk to a person" from PhotoZone AI: the text waits in the box and the visitor sends it themselves */
  function applyPre() {
    if (!S.pre || !ta || !S.open || S.view !== 'chat' || !S.conv) return;
    if (!ta.value.trim() && !mySent()) { ta.value = S.pre.slice(0, S.cfg.max_len); S.pre = ''; onInput(); if (window.innerWidth >= 768) ta.focus(); } else S.pre = '';
  }

  /* ───────── actions ───────── */
  var star = 0;
  function onStart(e) {
    var f = e.target.closest('[data-start]'); if (!f) return; e.preventDefault(); if (S.opening) return;
    if (S.me) { startSession(true, '', ''); return; }      // signed in: the server uses the account name and email
    var n = $('#lc-n', bodyEl).value.trim(), em = $('#lc-e', bodyEl).value.trim(), fe = {};
    if (!validName(n)) fe.n = 'Please enter your full name.'; if (!validEmail(em)) fe.e = 'Please enter a valid email address.';
    S.fe = fe; if (fe.n || fe.e) { S.err = ''; paintBody(); var first = $(fe.n ? '#lc-n' : '#lc-e', bodyEl); if (first) first.focus(); return; }
    if (!S.me) ls('pzg_lc_id', JSON.stringify({ n: n, e: em }));
    startSession(true, n, em);
  }
  function onBodyClick(e) {
    var tp = e.target.closest('[data-topic]');
    if (tp) { S.pre = tp.getAttribute('data-topic').slice(0, S.cfg.max_len || 2000); if (S.me) { if (!S.opening) startSession(true, '', ''); } else { var nf = $('#lc-n', bodyEl); if (nf) nf.focus(); } return; }
    var t = e.target.closest('[data-act],[data-star],[data-retry],[data-hid],[data-img]'); if (!t) return; var act = t.getAttribute('data-act');
    if (t.hasAttribute('data-img')) { openLb(t.getAttribute('data-img')); return; }
    if (t.hasAttribute('data-star')) { star = +t.getAttribute('data-star'); [].forEach.call(bodyEl.querySelectorAll('.lc-stars button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-star') <= star); }); var rb2 = $('[data-act="rate"]', bodyEl); if (rb2) rb2.disabled = false; return; }
    if (t.hasAttribute('data-retry')) { var id = t.getAttribute('data-retry'), m = S.msgs.filter(function (x) { return String(x.id) === id; })[0]; if (m) send(m); return; }
    if (t.hasAttribute('data-hid')) { S.view = 'hthread'; S.hthread = null; paintBody(); api('thread', { id: +t.getAttribute('data-hid') }).then(function (d) { S.hthread = d.msgs; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); return; }
    if (act === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
    else if (act === 'rate') { api('rate', { t: S.tok, rating: star, note: ($('#lc-rn', bodyEl) || {}).value || '' }).then(function () { if (S.conv) S.conv.rating = star; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); }
    else if (act === 'new') newChat();
    else if (act === 'back') { S.view = S.conv ? 'chat' : 'form'; paintBody(); }
    else if (act === 'hist') { S.view = 'history'; S.hist = null; paintBody(); api('history', {}).then(function (d) { S.hist = d.rows; paintBody(); }).catch(function () { }); }
  }
  function newChat() { stopPoll(); S.conv = null; S.msgs = []; S.lastId = 0; S.tok = ''; ls('pzg_lc_t', null); star = 0; S.view = 'form'; S.err = ''; S.fe = {}; S.files = []; S.fileErr = ''; S.bar = false; ta.value = ''; onInput(); paintBody(); }
  function toggleMenu(force) {
    var open = force === undefined ? menuEl.hidden : force; menuEl.hidden = !open; $('[data-menu]', root).setAttribute('aria-expanded', String(open)); if (!open) return;
    var c = S.conv, items = [];
    if (S.cfg.show_ai && aiOk()) items.push(['ai', 'Ask PhotoZone AI']);
    if (S.me) items.push(['hist', 'My past chats']);
    if (c && S.cfg.transcript && S.me && mySent()) items.push(['tr', 'Email me this chat']);
    if (S.cfg.show_help) items.push(['help', 'Help Center']);
    items.push(['snd', S.sound ? 'Turn sound off' : 'Turn sound on']);
    if (c && c.status === 'open' && mySent()) items.push(['end', 'End this chat']);
    menuEl.innerHTML = items.map(function (i) { return '<button type="button" data-m="' + i[0] + '">' + esc(i[1]) + '</button>'; }).join('');
    menuEl.onclick = function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return; var m = b.getAttribute('data-m'); toggleMenu(false);
      if (m === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
      else if (m === 'help') { window.open('/help/', '_blank', 'noopener'); }
      else if (m === 'snd') { S.sound = !S.sound; ls('pzg_lc_snd', S.sound ? '1' : '0'); }
      else if (m === 'hist') { S.view = 'history'; S.hist = null; paintBody(); api('history', {}).then(function (d) { S.hist = d.rows; paintBody(); }).catch(function () { }); }
      else if (m === 'tr') { api('transcript', { t: S.tok }).then(function () { S.msgs.push({ id: 'n' + rid(), s: 's', b: 'A copy of this chat was emailed to you.', ts: Date.now() / 1000 }); paintBody(true); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
      else if (m === 'end') { api('close', { t: S.tok }).then(function (d) { applyConv(d.conv); paintBody(); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
    };
  }
  function send(retryMsg) {
    var rf = retryMsg ? (retryMsg.fids || []) : readyFiles();
    var text = retryMsg ? retryMsg.b : ta.value.trim(); if ((!text && !rf.length) || S.busy || !S.conv || (!retryMsg && uploading())) return; S.err = '';
    var m = retryMsg || { id: 'p' + rid(), s: 'v', b: text, ts: Math.floor(Date.now() / 1000), pending: 1, cid: rid(), f: rf.map(function (x) { return { id: x.id, n: x.name, local: 1 }; }), fids: rf.map(function (x) { return x.id; }) };
    m.pending = 1; m.failed = 0; if (!retryMsg) { S.msgs.push(m); ta.value = ''; S.files = []; S.fileErr = ''; S.bar = false; paintTray(); onInput(); } paintBody();
    api('send', { t: S.tok, text: text, cid: m.cid, files: m.fids || [] }).then(function (d) {
      var real = d.msg; S.msgs = S.msgs.filter(function (x) { return x !== m; });
      if (real && !S.msgs.some(function (x) { return x.id === real.id; })) { S.msgs.push(real); S.msgs.sort(function (a, b) { return a.id - b.id; }); }
      if (real) S.lastId = Math.max(S.lastId, real.id); if (d.conv) applyConv(d.conv); paintBody();
    }).catch(function (x) {
      if (x.data && x.data.gone) { newChat(); S.err = 'That chat is no longer available. Please start a new one.'; paintBody(); return; }
      m.pending = 0; m.failed = 1; S.err = x.status === 429 || x.status === 403 ? x.message : ''; paintBody(true);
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
      if (fresh.length || !c0 || c0.typing !== d.conv.typing || c0.ar !== d.conv.ar || c0.status !== d.conv.status || c0.rating !== d.conv.rating) paintBody(true);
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
      if (S.open && S.me && !S.conv && S.view === 'form' && !S.opening) startSession(true, '', '');
    }).catch(function (e) { if (e.data && e.data.off) destroy(); });
  }
  function showInvite(i) { if (S.invite) return; S.invite = i; invEl.innerHTML = avatar(i.n, i.av) + '<p><b>' + esc(i.n) + '</b>' + esc(i.text) + '</p><button type="button" class="lc-x" aria-label="Dismiss">' + ic('x', 14) + '</button>'; invEl.hidden = false; }
  function dismissInvite() { invEl.hidden = true; S.invite = null; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); }

  /* The start form creates the session (the server checks the name and email again). A chat that already exists is simply resumed. */
  function startSession(fresh, name, email) {
    S.opening = true; S.err = ''; paintBody();
    return api('open', { t: fresh ? '' : S.tok, vid: S.vid, path: location.pathname, ref: document.referrer, new: fresh ? 1 : 0, invite: S.invited ? 1 : 0, name: name || '', email: email || '' }).then(function (d) {
      S.opening = false; S.online = d.online; S.invited = false; S.view = 'chat'; S.fe = {}; S.msgs = d.msgs || []; S.lastId = S.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0);
      applyConv(d.conv); paintBody(); startPoll(S.iv * 1000); applyPre(); if (window.innerWidth >= 768) setTimeout(function () { ta.focus(); }, 60);
    }).catch(function (x) {
      S.opening = false;
      if (x.data && x.data.need) { S.conv = null; S.view = 'form'; S.err = x.message; }
      else { S.err = x.message + (x.data && x.data.login ? ' You can sign in from the top of the page.' : ''); if (fresh) S.view = 'form'; }
      paintBody();
    });
  }
  function setOpen(o) {
    o = !!o; if (o === S.open) return; S.open = o; panel.hidden = !o; launch.setAttribute('aria-expanded', String(o)); toggleMenu(false);
    if (o) {
      invEl.hidden = true; if (S.invite) { S.invited = true; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); S.invite = null; }
      S.unread = 0; flash(false); ss('pzg_lc_open', '1'); S.err = ''; S.view = S.conv ? 'chat' : 'form';
      if (window.innerWidth < 1024 && window.PZGNavbar && window.PZGNavbar.closeAI) { try { window.PZGNavbar.closeAI(); } catch (e) { } }
      window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'shown' } }));
      paintHead(); onInput();
      if (S.conv) startSession(false); else if (S.me && !S.opening) startSession(true, '', ''); else { paintBody(); if (window.innerWidth >= 768) setTimeout(function () { var f = $(S.me ? '.lc-go' : '#lc-n', bodyEl); if (f) f.focus(); }, 80); }
    } else {
      stopPoll(); ss('pzg_lc_open', null); if (S.conv && ta.value.trim()) api('typing', { t: S.tok, on: 0 }).catch(function () { });
      window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'hidden' } }));
    }
    paintLauncher();
  }
  function destroy() { stopPoll(); if (root) root.remove(); }

  function init() {
    loadCfg().then(function (d) {
      S.cfg = d.cfg; S.online = d.online; S.iv = d.cfg.ping_open || 5;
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
