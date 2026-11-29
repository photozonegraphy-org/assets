/* livechat.js - PhotoZone Graphy live chat widget (visitor side).
   Load it anywhere:  <script src="https://cdn.photozonegraphy.com/js/livechat.js" defer></script>
   It reads its settings from /livechat/api.php?a=cfg, so appearance, pages and behaviour are controlled in the admin panel.
   Design follows the PhotoZone AI panel. Layout rules keep the two from ever overlapping (see the "AI panel" block in CSS). */
(function () {
    'use strict';
    if (window.__pzgLc) return; window.__pzgLc = 1;

    var API = '/livechat/api.php', LOGO = 'https://img.photozonegraphy.com/assets/photozonegraphy-logo.svg';
    var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
    var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } return null; };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var rid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
    var $ = function (s, r) { return (r || document).querySelector(s); };

    var P = {
        chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', min: '<path d="m6 9 6 6 6-6"/>', more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
        send: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', spark: '<circle cx="12" cy="12" r="10"/><path d="m14.31 8 5.74 9.94"/><path d="M9.69 8h11.48"/><path d="m7.38 12 5.74-9.94"/><path d="M9.69 16 3.95 6.06"/><path d="M14.31 16H2.83"/><path d="m16.62 12-5.74 9.94"/>',
        mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>', bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
        star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
        vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>', back: '<path d="m15 18-6-6 6-6"/>', flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>'
    };
    var ic = function (n, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'; };

    var S = {
        cfg: null, online: false, me: null, tok: ls('pzg_lc_t') || '', vid: ls('pzg_lc_v') || '', conv: null, msgs: [], lastId: 0, sig: '', open: false, view: 'start', busy: false, polling: false, ctl: null,
        unread: 0, sound: ls('pzg_lc_snd') !== '0', invite: null, invited: false, hist: null, hthread: null, err: '', topics: []
    };
    if (!/^[a-f0-9]{32}$/.test(S.vid)) { var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b); S.vid = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); ls('pzg_lc_v', S.vid); }

    var root, panel, launch, bodyEl, ta, sendBtn, form, bar, cntEl, menuEl, statusEl, bannerEl, invEl;

    /* ───────── network ───────── */
    function api(a, body, signal) {
        return fetch(API + '?a=' + a, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-PZG-Chat': '1' }, body: JSON.stringify(body || {}) })
            .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d || d.ok === false) { var e = new Error((d && d.error) || 'Something went wrong. Please try again.'); e.status = r.status; e.data = d || {}; throw e; } return d; }); });
    }
    function loadCfg() {
        var c = ls('pzg_lc_cfg'); if (c) { try { var o = JSON.parse(c); if (Date.now() - o.t < 300000) return Promise.resolve(o.d); } catch (e) { } }
        return fetch(API + '?a=cfg', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) { if (!d || !d.ok) throw 0; ls('pzg_lc_cfg', JSON.stringify({ t: Date.now(), d: d })); return d; });
    }
    function showHere(c) {
        if (window.top !== window.self) return false;
        var p = location.pathname, contact = /^\/contact(\/|$)/.test(p), list = function (s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
        if (!contact && list(c.hide_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; })) return false;
        if (c.show_on === 'contact') return contact;
        if (c.show_on === 'custom') return contact || list(c.show_paths).some(function (h) { return p === h || p.indexOf(h + '/') === 0; });
        return true;
    }

    /* ───────── styles ───────── */
    var CSS = '@property --lcA{syntax:"<angle>";initial-value:0deg;inherits:false}@keyframes lcSpin{to{--lcA:360deg}}@keyframes lcUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes lcPop{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}@keyframes lcDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}@keyframes lcWig{0%,100%{transform:none}20%{transform:rotate(-12deg)}40%{transform:rotate(10deg)}60%{transform:rotate(-6deg)}}@keyframes lcFloat{50%{transform:translate(-22px,18px) scale(1.1)}}' +
        '.lc-root{--lc-a:#7c5cff;--lc-a2:#22b8f0;--lc-r:20px;--lc-w:390px;--lc-h:640px;--lc-ox:20px;--lc-oy:20px;--lc-ls:58px;--lc-bn:0px;position:fixed;z-index:80;bottom:0;font:14px/1.5 var(--pz-font,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);color:#101311;-webkit-font-smoothing:antialiased}' +
        '.lc-root *{box-sizing:border-box}.lc-root [hidden]{display:none!important}.lc-root button,.lc-root input,.lc-root select,.lc-root textarea{font:inherit;color:inherit}.lc-root a{color:inherit}' +
        '.lc-root.r{right:calc(var(--lc-ox) + var(--lc-sx,0px))}.lc-root.l{left:var(--lc-ox)}' +
        '.lc-launch{position:fixed;bottom:calc(var(--lc-oy) + var(--lc-bn));display:flex;align-items:center;gap:9px;height:var(--lc-ls);min-width:var(--lc-ls);padding:0;justify-content:center;border:0;border-radius:99px;cursor:pointer;color:#fff;background:var(--lc-bg);box-shadow:0 14px 30px -12px color-mix(in srgb,var(--lc-a) 80%,#000),0 2px 6px rgba(0,0,0,.12);transition:transform .15s,box-shadow .2s}' +
        '.lc-root.r .lc-launch{right:calc(var(--lc-ox) + var(--lc-sx,0px))}.lc-root.l .lc-launch{left:var(--lc-ox)}.lc-launch:hover{transform:translateY(-2px) scale(1.03)}.lc-launch:focus-visible{outline:3px solid color-mix(in srgb,var(--lc-a) 45%,#fff);outline-offset:3px}' +
        '.lc-launch.lbl{padding:0 20px 0 17px}.lc-lab{font-weight:800;font-size:14px;white-space:nowrap}.lc-launch:not(.lbl) .lc-lab{display:none}.lc-launch.wig svg{animation:lcWig .8s}' +
        '.lc-badge{position:absolute;top:-4px;right:-4px;min-width:21px;height:21px;padding:0 6px;border-radius:99px;background:#e5413a;color:#fff;font:800 11.5px/21px var(--pz-font,system-ui);text-align:center;border:2px solid #fff;font-style:normal}' +
        '.lc-launch.open{display:none}' +
        '.lc-inv{position:fixed;bottom:calc(var(--lc-oy) + var(--lc-bn) + var(--lc-ls) + 12px);max-width:min(300px,calc(100vw - 32px));display:flex;gap:10px;align-items:flex-start;padding:12px 34px 12px 12px;border-radius:16px;background:#fff;border:1px solid #e6e8ee;box-shadow:0 18px 40px -18px rgba(16,19,17,.4);cursor:pointer;animation:lcUp .35s both}' +
        '.lc-root.r .lc-inv{right:calc(var(--lc-ox) + var(--lc-sx,0px))}.lc-root.l .lc-inv{left:var(--lc-ox)}.lc-inv p{margin:0;font-size:13.5px;line-height:1.45}.lc-inv b{display:block;font-size:12px;color:#6b7280;margin-bottom:1px}.lc-inv .lc-x{position:absolute;top:6px;right:6px;width:24px;height:24px;border:0;border-radius:8px;background:none;color:#8a909a;cursor:pointer;display:grid;place-items:center}.lc-inv .lc-x:hover{background:#f1f2f6}' +
        /* panel (same skeleton as the PhotoZone AI panel) */
        '.lc-panel{position:fixed;bottom:calc(var(--lc-oy) + var(--lc-bn));width:min(var(--lc-w),calc(100vw - 24px));height:min(var(--lc-h),calc(100dvh - var(--lc-oy) - var(--lc-bn) - 24px));display:flex;flex-direction:column;overflow:hidden;background:#fff;border:1px solid #e3e5e3;border-radius:var(--lc-r);box-shadow:0 30px 70px -24px rgba(16,19,17,.5),0 2px 8px rgba(16,19,17,.08);animation:lcPop .28s cubic-bezier(.22,1,.36,1)}' +
        '.lc-root.r .lc-panel{right:calc(var(--lc-ox) + var(--lc-sx,0px))}.lc-root.l .lc-panel{left:var(--lc-ox)}' +
        '.lc-aura{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}.lc-aura::before,.lc-aura::after{content:"";position:absolute;border-radius:50%}.lc-aura::before{width:300px;height:300px;top:-150px;right:-110px;background:radial-gradient(circle,color-mix(in srgb,var(--lc-a) 22%,transparent),transparent 68%);animation:lcFloat 16s ease-in-out infinite}.lc-aura::after{width:280px;height:280px;bottom:40px;left:-130px;background:radial-gradient(circle,color-mix(in srgb,var(--lc-a2) 16%,transparent),transparent 70%);animation:lcFloat 20s ease-in-out infinite reverse}' +
        '.lc-top{position:relative;z-index:3;display:flex;align-items:center;gap:4px;padding:11px 8px 11px 14px;border-bottom:1px solid rgba(16,19,17,.06);background:rgba(255,255,255,.82);backdrop-filter:blur(10px)}' +
        '.lc-lb{position:relative;display:grid;place-items:center;height:38px;padding:0 11px;flex:none;background:#fff;border-radius:12px;box-shadow:0 6px 16px -8px color-mix(in srgb,var(--lc-a) 70%,transparent)}.lc-lb::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:conic-gradient(from var(--lcA),#7c5cff,#22b8f0,#19c37d,#ffc94d,#ff5fa8,#7c5cff);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:lcSpin 6s linear infinite}.lc-lb img{display:block;height:21px;width:auto}' +
        '.lc-av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;background:color-mix(in srgb,var(--lc-a) 16%,#fff);color:var(--lc-a);display:inline-grid;place-items:center;font-weight:800;font-size:13px;margin-left:-8px;border:2px solid #fff}' +
        '.lc-ttl{flex:1;min-width:0;margin-left:8px}.lc-ttl b{display:block;font-weight:800;font-size:15px;line-height:1.2;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-ttl small{display:flex;align-items:center;gap:6px;color:#626862;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-dot{width:8px;height:8px;border-radius:50%;background:#19c37d;flex:none}.lc-dot.off{background:#b6bbc3}' +
        '.lc-ib{position:relative;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:#4b5159;cursor:pointer;transition:background .15s,color .15s}.lc-ib:hover,.lc-ib[aria-expanded=true]{background:color-mix(in srgb,var(--lc-a) 12%,#fff);color:var(--lc-a)}' +
        '.lc-menu{position:absolute;z-index:6;top:58px;right:10px;min-width:220px;padding:6px;background:#fff;border:1px solid #e3e5e3;border-radius:14px;box-shadow:0 18px 40px -16px rgba(16,19,17,.4);animation:lcPop .18s both}.lc-menu button{display:flex;width:100%;align-items:center;gap:10px;padding:9px 10px;border:0;border-radius:9px;background:none;text-align:left;cursor:pointer;font-weight:600;font-size:13.5px}.lc-menu button:hover{background:#f4f5f4}.lc-menu svg{color:#626862;flex:none}' +
        '.lc-banner{position:relative;z-index:2;padding:7px 14px;background:#fff8e6;border-bottom:1px solid #f3e3b4;font-size:12.5px;color:#7a5a00;text-align:center}' +
        '.lc-body{position:relative;z-index:1;flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 8px;scrollbar-width:thin;scrollbar-color:#d9dce3 transparent}' +
        '.lc-hello{text-align:center;padding:10px 2px 0}.lc-hello .lc-lb{margin:0 auto 12px;height:52px;padding:0 20px;border-radius:18px}.lc-hello .lc-lb img{height:30px}.lc-hello h2{margin:0;font-weight:800;font-size:20px;line-height:1.25;letter-spacing:-.02em}.lc-hello p{margin:6px 0 14px;color:#626862}' +
        '.lc-ai{display:flex;align-items:center;gap:11px;width:100%;margin:0 0 12px;padding:11px 13px;border:1px solid #e6e8ee;border-radius:14px;background:rgba(255,255,255,.9);text-align:left;cursor:pointer;transition:transform .15s,border-color .15s}.lc-ai:hover{transform:translateY(-1px);border-color:#c9bffd}.lc-ai svg{flex:none;color:#7c5cff}.lc-ai b{display:block;font-size:13.5px}.lc-ai small{display:block;color:#626862;font-size:12.5px;line-height:1.35}' +
        '.lc-ai.help svg{color:#19a56a}' +
        '.lc-who{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:9px 11px;border-radius:12px;background:#f6f7f9;border:1px solid #eceef3;text-align:left;font-size:13px}.lc-who b{display:block}.lc-who small{color:#6b7280}' +
        '.lc-f{display:grid;gap:8px;text-align:left;margin-bottom:6px}.lc-f label{font-size:12px;font-weight:700;color:#4b5159;margin-bottom:-3px}.lc-f input,.lc-f select{width:100%;height:40px;padding:0 12px;border:1px solid #e3e5ec;border-radius:11px;background:#f7f8fa;outline:0;font-size:14px}.lc-f input:focus,.lc-f select:focus{background:#fff;border-color:var(--lc-a);box-shadow:0 0 0 3px color-mix(in srgb,var(--lc-a) 16%,transparent)}.lc-hp{position:absolute;left:-9999px;opacity:0}' +
        '.lc-err{margin:6px 0;padding:9px 12px;border-radius:11px;background:#fff4f2;border:1px solid #f6cfc9;color:#8f2a1d;font-size:13px}' +
        '.lc-day{text-align:center;margin:14px 0 8px;font-size:11.5px;font-weight:700;color:#8a909a}.lc-evt{text-align:center;margin:10px 18px;font-size:12px;color:#7b8089}' +
        '.lc-row{display:flex;gap:8px;margin:2px 0;align-items:flex-end;animation:lcUp .25s both}.lc-row.me{justify-content:flex-end}.lc-row .lc-av{margin:0;width:28px;height:28px;font-size:11px;border:0}.lc-sp{width:28px;flex:none}' +
        '.lc-bub{max-width:82%;padding:9px 13px;border-radius:16px;overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.5}.lc-row.me .lc-bub{border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,color-mix(in srgb,var(--lc-a) 17%,#fff),color-mix(in srgb,var(--lc-a2) 16%,#fff));border:1px solid color-mix(in srgb,var(--lc-a) 22%,#fff);font-weight:500}' +
        '.lc-row.ag .lc-bub{border-radius:16px 16px 16px 4px;background:#f6f7f9;border:1px solid #e6e8ee}.lc-bub a{color:var(--lc-a);font-weight:700;text-decoration:underline;text-underline-offset:2px}' +
        '.lc-nm{margin:8px 0 1px 36px;font-size:11.5px;font-weight:700;color:#7b8089}.lc-meta{margin:1px 4px 0;font-size:11px;color:#8a909a;text-align:right}.lc-meta.ag{text-align:left;margin-left:36px}.lc-meta button{border:0;background:none;color:#b42318;font-weight:700;cursor:pointer;text-decoration:underline;padding:0}' +
        '.lc-row.pend .lc-bub{opacity:.6}.lc-row.fail .lc-bub{border-color:#f0b4ad;background:#fff4f2}' +
        '.lc-typ{display:flex;gap:8px;align-items:flex-end;margin:6px 0}.lc-typ .dots{display:flex;gap:4px;padding:12px 14px;border-radius:16px 16px 16px 4px;background:#f6f7f9;border:1px solid #e6e8ee}.lc-typ i{width:6px;height:6px;border-radius:50%;background:#8a909a;animation:lcDot 1.2s infinite}.lc-typ i:nth-child(2){animation-delay:.15s}.lc-typ i:nth-child(3){animation-delay:.3s}' +
        '.lc-end{margin:14px 0 4px;padding:14px;border-radius:16px;background:linear-gradient(160deg,#faf8ff,#f2fbf8);border:1px solid #e4defb;text-align:center}.lc-end b{display:block;font-size:14.5px}.lc-end p{margin:4px 0 10px;color:#626862;font-size:13px}' +
        '.lc-stars{display:flex;justify-content:center;gap:4px;margin:8px 0}.lc-stars button{border:0;background:none;padding:2px;cursor:pointer;color:#d4d7df;transition:transform .12s,color .12s}.lc-stars button.on{color:#f5b301}.lc-stars button:hover{transform:scale(1.15)}.lc-stars svg{fill:currentColor}' +
        '.lc-end textarea{width:100%;min-height:62px;padding:9px 11px;border:1px solid #e3e5ec;border-radius:11px;background:#fff;resize:vertical;outline:0;margin-bottom:8px}' +
        '.lc-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;padding:0 16px;border:0;border-radius:11px;cursor:pointer;color:#fff;font-weight:800;font-size:13.5px;background:var(--lc-bg);box-shadow:0 10px 22px -14px color-mix(in srgb,var(--lc-a) 90%,#000)}.lc-btn.ghost{background:#fff;color:#3a4048;border:1px solid #e1e3ea;box-shadow:none}.lc-btn:disabled{opacity:.5;cursor:default}' +
        '.lc-hist{display:grid;gap:6px}.lc-hist button{display:block;width:100%;text-align:left;padding:10px 12px;border:1px solid #eceef3;border-radius:12px;background:#fff;cursor:pointer}.lc-hist button:hover{border-color:#c9bffd}.lc-hist b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc-hist small{color:#8a909a;font-size:12px}' +
        '.lc-back{display:inline-flex;align-items:center;gap:4px;margin:0 0 8px;border:0;background:none;color:var(--lc-a);font-weight:700;cursor:pointer;padding:2px 0}' +
        '.lc-foot{position:relative;z-index:3;padding:6px 14px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(255,255,255,0),#fff 20%)}' +
        '.lc-bar{position:relative;margin-top:4px;border-radius:19px;isolation:isolate}.lc-bar::before,.lc-bar::after{content:"";position:absolute;background:conic-gradient(from var(--lcA),#7c5cff,#22b8f0,#19c37d,#ffc94d,#ff5fa8,#7c5cff);z-index:-1;pointer-events:none}.lc-bar::after{inset:-1.5px;border-radius:20px;animation:lcSpin 5s linear infinite}.lc-bar::before{inset:-3px;border-radius:22px;filter:blur(13px);opacity:.25;transition:opacity .3s}.lc-bar:focus-within::before,.lc-bar.typing::before{opacity:.65;animation:lcSpin 5s linear infinite}' +
        '.lc-in{position:relative;z-index:1;display:flex;align-items:flex-end;gap:8px;padding:8px 8px 8px 14px;background:#fff;border-radius:18px}.lc-in textarea{flex:1;min-width:0;max-height:130px;padding:6px 0;margin:0;resize:none;overflow-y:auto;outline:0!important;box-shadow:none!important;border:0!important;background:transparent!important;font:500 14.5px/1.5 inherit;-webkit-appearance:none}.lc-in textarea::placeholder{color:#9aa0aa}' +
        '.lc-send{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:12px;cursor:pointer;color:#fff;background:var(--lc-bg);box-shadow:0 8px 18px -10px color-mix(in srgb,var(--lc-a) 90%,#000);transition:transform .15s,opacity .2s}.lc-send:hover:not(:disabled){transform:translateY(-1px) scale(1.05)}.lc-send:disabled{opacity:.35;box-shadow:none;cursor:default}' +
        '.lc-cnt{min-height:14px;margin:3px 6px 0;text-align:right;font-size:10.5px;font-weight:600;color:#a0a5ae}.lc-cnt.hot{color:#b42318}.lc-note{margin:4px 4px 0;text-align:center;font-size:10.5px;line-height:1.4;color:#8a909a}' +
        /* AI panel: it is docked on the right and pushes the page on wide screens. Wide: we step aside. Narrow: only one of the two is shown. */
        '@media(min-width:1024px){html.pz-ai-open .lc-root.r{--lc-sx:var(--pzai-w,0px)}}@media(max-width:1023.98px){html.pz-ai-open .lc-root{display:none}}' +
        '@media(max-width:767.98px){body.pz-has-bnav .lc-root{--lc-bn:calc(62px + env(safe-area-inset-bottom))}.lc-root.hm .lc-launch{display:none}.lc-root{z-index:9005}' +
        '.lc-panel{inset:0;bottom:0;width:100%;height:100dvh;border-radius:0;border:0}.lc-root.r .lc-panel,.lc-root.l .lc-panel{right:0;left:0}.lc-top{padding-top:calc(10px + env(safe-area-inset-top))}.lc-ib{width:40px;height:40px}.lc-in textarea,.lc-f input,.lc-f select{font-size:16px}}' +
        '@media(prefers-reduced-motion:reduce){.lc-root *,.lc-root *::before,.lc-root *::after{animation:none!important;transition:none!important}}';

    /* ───────── helpers ───────── */
    function initials(n) { return esc((String(n || '?').trim().charAt(0) || '?').toUpperCase()); }
    function avatar(n, src) { return src ? '<img class="lc-av" src="' + esc(src) + '" alt="" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;lc-av&quot;>' + initials(n) + '</span>\'">' : '<span class="lc-av">' + initials(n) + '</span>'; }
    function linkify(t) { return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer nofollow">$1</a>'); }
    function dayKey(ts) { var d = new Date(ts * 1000); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    function dayLabel(ts) { var d = new Date(ts * 1000), n = new Date(); if (dayKey(ts) === dayKey(Date.now() / 1000)) return 'Today'; var y = new Date(n.getTime() - 864e5); if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); }
    function clock(ts) { return new Date(ts * 1000).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
    function aiOk() { var b = document.getElementById('pzAiLaunch'); return !!(window.PZGNavbar && window.PZGNavbar.openAI && b && !b.hidden); }
    function bg(c) { return c.style === 'solid' ? c.accent : 'linear-gradient(135deg,' + c.accent + ',' + c.accent2 + ' 58%,#19c37d)'; }
    var beep = function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c = beep.c || (beep.c = new A()), o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.07, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .25); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .26); } catch (e) { } };
    var baseTitle = document.title, flashT = null;
    function flash(on) { clearInterval(flashT); if (!on) { document.title = baseTitle; return; } var k = 0; flashT = setInterval(function () { document.title = (k++ % 2 ? baseTitle : '\u2709 New reply'); }, 1200); }

    /* ───────── build ───────── */
    function build() {
        var c = S.cfg, st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        root = document.createElement('div'); root.className = 'lc-root ' + (c.position === 'left' ? 'l' : 'r') + (c.mobile === 'hide' ? ' hm' : '');
        var v = root.style; v.setProperty('--lc-a', c.accent); v.setProperty('--lc-a2', c.accent2); v.setProperty('--lc-bg', bg(c)); v.setProperty('--lc-r', c.radius + 'px'); v.setProperty('--lc-w', c.panel_width + 'px'); v.setProperty('--lc-h', c.panel_height + 'px'); v.setProperty('--lc-ox', c.offset_x + 'px'); v.setProperty('--lc-oy', c.offset_y + 'px'); v.setProperty('--lc-ls', c.launcher_size + 'px');
        root.innerHTML =
            '<button type="button" class="lc-launch' + (c.launcher_style === 'label' ? ' lbl' : '') + '" aria-label="Open live chat" aria-expanded="false">' + ic('chat', 26) + '<span class="lc-lab">' + esc(c.launcher_label) + '</span><i class="lc-badge" hidden>0</i></button>' +
            '<div class="lc-inv" hidden></div>' +
            '<section class="lc-panel" role="dialog" aria-label="Live chat with ' + esc(c.brand) + '" hidden><div class="lc-aura" aria-hidden="true"></div>' +
            '<header class="lc-top"><div class="lc-lb"><img src="' + LOGO + '" alt="PhotoZone Graphy"></div><span class="lc-agav"></span><div class="lc-ttl"><b>' + esc(c.brand) + '</b><small data-status></small></div>' +
            '<button type="button" class="lc-ib" data-menu aria-label="Chat menu" aria-expanded="false">' + ic('more', 18) + '</button><button type="button" class="lc-ib" data-min aria-label="Minimize chat">' + ic('min', 20) + '</button></header>' +
            '<div class="lc-menu" hidden></div><div class="lc-banner" hidden></div><div class="lc-body" data-body aria-live="polite"></div>' +
            '<footer class="lc-foot"><form data-form novalidate><div class="lc-bar"><div class="lc-in"><textarea rows="1" maxlength="' + c.max_len + '" enterkeyhint="send" aria-label="Your message" placeholder="' + esc(c.placeholder) + '"></textarea><button type="submit" class="lc-send" aria-label="Send message" disabled>' + ic('send', 18) + '</button></div></div><div class="lc-cnt"></div></form>' +
            '<p class="lc-note">Chats are saved so we can help you better. <a href="/legal/privacy-policy">Privacy</a></p></footer></section>';
        document.body.appendChild(root);
        panel = $('.lc-panel', root); launch = $('.lc-launch', root); bodyEl = $('[data-body]', root); ta = $('textarea', root); sendBtn = $('.lc-send', root); form = $('[data-form]', root); bar = $('.lc-bar', root);
        cntEl = $('.lc-cnt', root); menuEl = $('.lc-menu', root); statusEl = $('[data-status]', root); bannerEl = $('.lc-banner', root); invEl = $('.lc-inv', root);

        launch.addEventListener('click', function () { toggle(); });
        $('[data-min]', root).addEventListener('click', function () { setOpen(false); });
        $('[data-menu]', root).addEventListener('click', function (e) { e.stopPropagation(); toggleMenu(); });
        document.addEventListener('click', function (e) { if (!menuEl.hidden && !menuEl.contains(e.target)) toggleMenu(false); var o = e.target.closest && e.target.closest('[data-lc-open]'); if (o) { e.preventDefault(); setOpen(true); } });
        panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); if (!menuEl.hidden) toggleMenu(false); else setOpen(false); } });
        form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
        ta.addEventListener('input', onInput);
        bodyEl.addEventListener('click', onBodyClick);
        invEl.addEventListener('click', function (e) { if (e.target.closest('.lc-x')) { dismissInvite(); return; } S.invited = true; setOpen(true); });
        document.addEventListener('visibilitychange', function () { if (!document.hidden) { flash(false); if (S.open && S.conv) restartPoll(); else hello(false); } });
        window.addEventListener('pzg:livechat-hide', function () { setOpen(false); });
    }

    /* ───────── state -> UI ───────── */
    function setConv(c) {
        if (!c) return; var was = S.conv; S.conv = c; S.sig = c.sig; if (c.t) { S.tok = c.t; ls('pzg_lc_t', c.t); }
        if (c.unread > 0 && !S.open) S.unread = c.unread; else if (S.open) S.unread = 0;
        paintHead(); paintLauncher();
        if (S.open && was && (was.status !== c.status || was.typing !== c.typing || was.ar !== c.ar || was.rating !== c.rating)) paintBody(true);
    }
    function paintHead() {
        var c = S.conv, a = c && c.agent, on = S.online, t = '';
        var av = $('.lc-agav', root);
        av.innerHTML = a && S.cfg.avatars ? avatar(a.n, a.av) : '';
        if (c && c.typing && S.cfg.typing) t = '<span class="lc-dot"></span>' + esc((a && a.n) || 'Support') + ' is typing…';
        else if (c && c.status === 'closed') t = '<span class="lc-dot off"></span>Chat ended';
        else if (a) t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + esc(a.n) + (on ? ' · online' : ' · away');
        else t = '<span class="lc-dot' + (on ? '' : ' off') + '"></span>' + (on ? esc(S.cfg.reply_text) : 'Offline · we reply when we are back');
        statusEl.innerHTML = t;
        bannerEl.hidden = on || !!(c && c.status === 'closed'); bannerEl.textContent = 'We are offline. Your message is saved and we will notify you when we reply.';
    }
    function paintLauncher() {
        var b = $('.lc-badge', root); b.hidden = !(S.unread > 0 && !S.open); b.textContent = S.unread > 9 ? '9+' : S.unread;
        launch.classList.toggle('open', S.open);
    }
    function onInput() {
        ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 130) + 'px'; var n = ta.value.length, mx = S.cfg.max_len;
        sendBtn.disabled = !ta.value.trim() || S.busy; cntEl.textContent = n > mx * .7 ? n + '/' + mx : ''; cntEl.classList.toggle('hot', n >= mx * .95); bar.classList.toggle('typing', !!ta.value);
        typingPing();
    }
    var tpAt = 0, tpOff = null;
    function typingPing() {
        if (!S.conv || S.conv.status === 'closed') return; clearTimeout(tpOff);
        if (ta.value.trim()) { if (Date.now() - tpAt > 3000) { tpAt = Date.now(); api('typing', { t: S.tok, on: 1 }).catch(function () { }); } tpOff = setTimeout(function () { tpAt = 0; api('typing', { t: S.tok, on: 0 }).catch(function () { }); }, 4500); }
        else { tpAt = 0; api('typing', { t: S.tok, on: 0 }).catch(function () { }); }
    }

    function paintBody(keep) {
        var near = bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 90, c = S.conv, closed = c && c.status === 'closed', foot = $('.lc-foot', root);
        if (S.view === 'history' || S.view === 'hthread' || (S.view === 'rate')) { foot.hidden = true; } else foot.hidden = !!closed;
        var h = '';
        if (S.view === 'history') h = histHtml(); else if (S.view === 'hthread') h = '<button class="lc-back" data-act="hist">' + ic('back', 16) + 'Past chats</button>' + (S.hthread ? '<div class="lc-msgs">' + msgsHtml(S.hthread, null) + '</div>' : '<p class="lc-evt">Loading…</p>');
        else if (!c) h = startHtml();
        else {
            h = '<div class="lc-msgs">' + msgsHtml(S.msgs, c) + '</div>' + (c.typing && S.cfg.typing && !closed ? '<div class="lc-typ">' + (c.agent ? avatar(c.agent.n, c.agent.av) : '<span class="lc-sp"></span>') + '<div class="dots"><i></i><i></i><i></i></div></div>' : '');
            if (closed) h += endHtml(c);
        }
        if (S.err) h += '<div class="lc-err" role="alert">' + esc(S.err) + '</div>';
        var keepVals = S.view === 'start' && !c ? { n: val('#lc-n'), e: val('#lc-e'), t: val('#lc-t') } : null;
        bodyEl.innerHTML = h;
        if (keepVals) { setVal('#lc-n', keepVals.n); setVal('#lc-e', keepVals.e); setVal('#lc-t', keepVals.t); }
        if (!keep || near) bodyEl.scrollTop = bodyEl.scrollHeight;
    }
    function val(s) { var e = $(s, bodyEl); return e ? e.value : ''; }
    function setVal(s, v) { var e = $(s, bodyEl); if (e && v) e.value = v; }

    function startHtml() {
        var c = S.cfg, me = S.me, on = S.online, h = '<div class="lc-hello"><div class="lc-lb"><img src="' + LOGO + '" alt=""></div><h2>' + esc((on ? c.welcome_title : c.offline_title).replace('{name}', me && me.f ? ', ' + me.f : '')) + '</h2><p>' + esc(on ? c.welcome_text : c.offline_text) + '</p></div>';
        if (c.show_ai && aiOk()) h += '<button type="button" class="lc-ai" data-act="ai">' + ic('spark', 22) + '<span><b>Try PhotoZone AI</b><small>' + esc(c.ai_text) + '</small></span></button>';
        if (c.show_help) h += '<a class="lc-ai help" href="/help/" style="text-decoration:none">' + ic('book', 22) + '<span><b>Browse the Help Center</b><small>Guides and fixes for accounts, contests, Cloud and Transfer.</small></span></a>';
        if (me) h += '<div class="lc-who">' + avatar(me.n, me.av) + '<span><b>' + esc(me.n) + '</b><small>Chatting as a signed-in member</small></span></div>';
        h += '<div class="lc-f">';
        if (!me) h += '<label for="lc-n">Your name</label><input id="lc-n" maxlength="60" autocomplete="name" placeholder="Your name"><label for="lc-e">Email' + (c.require_email ? '' : ' (optional)') + '</label><input id="lc-e" type="email" autocomplete="email" placeholder="you@domain.com">';
        if (c.ask_topic && S.topics.length) h += '<label for="lc-t">Topic</label><select id="lc-t"><option value="">Choose a topic…</option>' + S.topics.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>';
        h += '<input class="lc-hp" id="lc-hp" tabindex="-1" autocomplete="off" aria-hidden="true"></div>';
        return h;
    }
    function msgsHtml(list, c) {
        var h = '', lastDay = '', lastS = '', lastVisId = 0; list.forEach(function (m) { if (m.s === 'v' && !m.pending && !m.failed) lastVisId = m.id; });
        list.forEach(function (m, i) {
            var d = dayKey(m.ts); if (d !== lastDay) { h += '<div class="lc-day">' + esc(dayLabel(m.ts)) + '</div>'; lastDay = d; lastS = ''; }
            if (m.s === 's') { h += '<div class="lc-evt">' + esc(m.b) + '</div>'; lastS = ''; return; }
            var nx = list[i + 1], endGroup = !(nx && nx.s === m.s && dayKey(nx.ts) === d && nx.s !== 's'), first = lastS !== m.s; lastS = m.s;
            if (m.s === 'a') {
                if (first && S.cfg.agent_names) h += '<div class="lc-nm">' + esc(m.n || 'Support') + '</div>';
                h += '<div class="lc-row ag">' + (endGroup && S.cfg.avatars ? avatar(m.n, m.av) : '<span class="lc-sp"></span>') + '<div class="lc-bub">' + linkify(m.b) + '</div></div>';
                if (endGroup) h += '<div class="lc-meta ag">' + clock(m.ts) + '</div>';
            } else {
                h += '<div class="lc-row me' + (m.pending ? ' pend' : '') + (m.failed ? ' fail' : '') + '"><div class="lc-bub">' + linkify(m.b) + '</div></div>';
                if (endGroup) {
                    var st = m.failed ? 'Not sent. <button data-retry="' + esc(m.id) + '">Retry</button>' : (m.pending ? 'Sending…' : (S.cfg.read_receipts && c && c.ar >= m.id && m.id === lastVisId ? 'Seen · ' + clock(m.ts) : clock(m.ts)));
                    h += '<div class="lc-meta">' + st + '</div>';
                }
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
    function onBodyClick(e) {
        var t = e.target.closest('[data-act],[data-star],[data-retry],[data-hid]'); if (!t) return;
        var act = t.getAttribute('data-act');
        if (t.hasAttribute('data-star')) { star = +t.getAttribute('data-star'); $$('.lc-stars button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-star') <= star); }); var rb = $('[data-act="rate"]', bodyEl); if (rb) rb.disabled = false; return; }
        if (t.hasAttribute('data-retry')) { retry(t.getAttribute('data-retry')); return; }
        if (t.hasAttribute('data-hid')) { openHist(+t.getAttribute('data-hid')); return; }
        if (act === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
        else if (act === 'rate') { var n = val('#lc-rn'); api('rate', { t: S.tok, rating: star, note: n }).then(function () { if (S.conv) S.conv.rating = star; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); }
        else if (act === 'new') { newChat(); }
        else if (act === 'back') { S.view = 'start'; paintBody(); }
        else if (act === 'hist') { S.view = 'history'; paintBody(); }
    }
    function $$(s) { return Array.prototype.slice.call(bodyEl.querySelectorAll(s)); }
    function newChat() { S.conv = null; S.msgs = []; S.lastId = 0; S.sig = ''; S.tok = ''; ls('pzg_lc_t', null); star = 0; S.view = 'start'; S.err = ''; ss('pzg_lc_open', null); stopPoll(); paintHead(); paintBody(); ta.value = ''; onInput(); }
    function openHist(id) { S.view = 'hthread'; S.hthread = null; paintBody(); api('thread', { id: id }).then(function (d) { S.hthread = d.msgs; paintBody(); }).catch(function (x) { S.err = x.message; paintBody(); }); }

    function toggleMenu(force) {
        var open = force === undefined ? menuEl.hidden : force; menuEl.hidden = !open; $('[data-menu]', root).setAttribute('aria-expanded', String(open)); if (!open) return;
        var c = S.conv, items = [];
        if (S.cfg.show_ai && aiOk()) items.push(['ai', 'spark', 'Ask PhotoZone AI']);
        if (S.me) items.push(['hist', 'clock', 'My past chats']);
        if (c && S.cfg.transcript) items.push(['tr', 'mail', 'Email me this chat']);
        items.push(['snd', 'vol', S.sound ? 'Turn sound off' : 'Turn sound on']);
        if (c && c.status === 'open') items.push(['end', 'flag', 'End this chat']);
        menuEl.innerHTML = items.map(function (i) { return '<button type="button" data-m="' + i[0] + '">' + ic(i[1], 17) + esc(i[2]) + '</button>'; }).join('');
        menuEl.onclick = function (e) {
            var b = e.target.closest('[data-m]'); if (!b) return; var m = b.getAttribute('data-m'); toggleMenu(false);
            if (m === 'ai') { try { window.PZGNavbar.openAI(''); } catch (x) { } if (window.innerWidth < 1024) setOpen(false); }
            else if (m === 'snd') { S.sound = !S.sound; ls('pzg_lc_snd', S.sound ? '1' : '0'); }
            else if (m === 'hist') { S.view = 'history'; S.hist = null; paintBody(); api('history', {}).then(function (d) { S.hist = d.rows; paintBody(); }).catch(function () { }); }
            else if (m === 'tr') { api('transcript', { t: S.tok }).then(function () { S.err = ''; sysNote('A copy of this chat was emailed to you.'); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
            else if (m === 'end') { api('close', { t: S.tok }).then(function (d) { setConv(d.conv); paintBody(); }).catch(function (x) { S.err = x.message; paintBody(true); }); }
        };
    }
    function sysNote(t) { S.msgs.push({ id: 'n' + rid(), s: 's', b: t, ts: Date.now() / 1000 }); paintBody(true); }

    function send(retryMsg) {
        var text = retryMsg ? retryMsg.b : ta.value.trim(); if (!text || S.busy) return; S.err = '';
        if (!S.conv) {   /* first message starts the chat */
            var me = S.me, n = me ? me.n : val('#lc-n').trim(), e = me ? '' : val('#lc-e').trim();
            if (!me && n.length < 2) { S.err = 'Please enter your name.'; paintBody(true); return; }
            if (!me && S.cfg.require_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { S.err = 'Please enter a valid email address.'; paintBody(true); return; }
            S.busy = true; sendBtn.disabled = true;
            api('start', { text: text, name: n, email: e, topic: val('#lc-t'), path: location.pathname, ref: document.referrer, vid: S.vid, t: S.tok, cid: rid(), hp: val('#lc-hp'), invite: S.invited ? 1 : 0 })
                .then(function (d) { ta.value = ''; onInput(); S.msgs = d.msgs || []; S.lastId = S.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0); S.view = 'thread'; if (d.conv) setConv(d.conv); S.invited = false; paintBody(); startPoll(); })
                .catch(function (x) { S.err = x.message; if (x.data && x.data.login) S.err += ' You can sign in from the top of the page.'; paintBody(true); })
                .then(function () { S.busy = false; sendBtn.disabled = !ta.value.trim(); });
            return;
        }
        var m = retryMsg || { id: 'p' + rid(), s: 'v', b: text, ts: Math.floor(Date.now() / 1000), pending: 1, cid: rid() };
        m.pending = 1; m.failed = 0; if (!retryMsg) { S.msgs.push(m); ta.value = ''; onInput(); } paintBody();
        api('send', { t: S.tok, text: text, cid: m.cid }).then(function (d) {
            var real = d.msg; S.msgs = S.msgs.filter(function (x) { return x !== m; });
            if (real && !S.msgs.some(function (x) { return x.id === real.id; })) { S.msgs.push(real); S.msgs.sort(function (a, b) { return a.id - b.id; }); }
            if (real) S.lastId = Math.max(S.lastId, real.id); if (d.conv) { S.sig = d.conv.sig; setConv(d.conv); }
            paintBody(); if (!S.polling) startPoll();
        }).catch(function (x) {
            if (x.data && x.data.gone) { newChat(); S.err = 'That chat is no longer available. Please start a new one.'; paintBody(); return; }
            m.pending = 0; m.failed = 1; S.err = x.status === 429 ? x.message : ''; paintBody(true);
        });
    }
    function retry(id) { var m = S.msgs.filter(function (x) { return String(x.id) === id; })[0]; if (m) send(m); }

    /* ───────── realtime: long poll while the panel is open ───────── */
    function startPoll() { if (S.polling || !S.open || !S.conv) return; S.polling = true; pollLoop(); }
    function stopPoll() { if (S.ctl) S.ctl.abort(); S.polling = false; }
    function restartPoll() { stopPoll(); startPoll(); }
    async function pollLoop() {
        var back = 1000;
        while (S.open && S.conv && S.polling) {
            S.ctl = new AbortController(); var t0 = Date.now();
            try {
                var seen = !document.hidden;
                var d = await api('poll', { t: S.tok, after: S.lastId, sig: S.sig, open: seen ? 1 : 0, read: seen ? S.lastId : 0, path: location.pathname }, S.ctl.signal);
                back = 1000; if (!d.conv) { newChat(); break; }
                applyPoll(d);
                if (d.conv.status === 'closed' && d.conv.rating) { S.polling = false; break; }
            } catch (e) { if (e.name === 'AbortError') break; if (e.data && e.data.off) { destroy(); return; } await sleep(back = Math.min(back * 2, 15000)); }
            var spent = Date.now() - t0; if (spent < 400) await sleep(400 - spent);
        }
        S.polling = false;
    }
    function applyPoll(d) {
        var fresh = [], c0 = S.conv;
        (d.msgs || []).forEach(function (m) { if (!S.msgs.some(function (x) { return x.id === m.id; })) { S.msgs.push(m); fresh.push(m); S.lastId = Math.max(S.lastId, m.id); } });
        S.msgs.sort(function (a, b) { return (typeof a.id === 'number' ? a.id : 9e15) - (typeof b.id === 'number' ? b.id : 9e15); });
        var agentNew = fresh.some(function (m) { return m.s === 'a'; });
        S.conv = d.conv; S.sig = d.conv.sig; paintHead();
        if (fresh.length || !c0 || c0.typing !== d.conv.typing || c0.ar !== d.conv.ar || c0.status !== d.conv.status || c0.rating !== d.conv.rating) paintBody(true);
        if (agentNew && (document.hidden || !S.open)) { if (S.cfg.sound && S.sound) beep(); flash(true); S.unread++; paintLauncher(); }
    }

    /* ───────── presence and the closed-launcher loop ───────── */
    function hello(first) {
        return api('hello', { path: location.pathname, title: document.title.slice(0, 100), ref: first ? document.referrer : '', t: S.tok, vid: S.vid }).then(function (d) {
            S.online = d.online; S.me = d.user || null;
            if (d.conv) { var prev = S.unread; setConv(d.conv); if (!S.open && d.conv.unread > prev && prev !== undefined && !first) { if (S.cfg.sound && S.sound) beep(); launch.classList.add('wig'); setTimeout(function () { launch.classList.remove('wig'); }, 900); } }
            else if (S.conv && !S.open) { S.conv = null; }
            if (d.invite && !S.conv && !S.open) showInvite(d.invite);
            paintHead(); paintLauncher(); if (S.open && !S.conv) paintBody(true);
        }).catch(function (e) { if (e.data && e.data.off) destroy(); });
    }
    function showInvite(i) { if (S.invite) return; S.invite = i; invEl.innerHTML = avatar(i.n, i.av) + '<p><b>' + esc(i.n) + '</b>' + esc(i.text) + '</p><button type="button" class="lc-x" aria-label="Dismiss">' + ic('x', 14) + '</button>'; invEl.hidden = false; }
    function dismissInvite() { invEl.hidden = true; S.invite = null; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); }

    function setOpen(o) {
        o = !!o; if (o === S.open) return; S.open = o; panel.hidden = !o; launch.setAttribute('aria-expanded', String(o)); toggleMenu(false);
        if (o) {
            invEl.hidden = true; if (S.invite) { S.invited = true; api('hello', { path: location.pathname, vid: S.vid, t: S.tok, inv_seen: 1 }).catch(function () { }); S.invite = null; }
            S.unread = 0; flash(false); ss('pzg_lc_open', '1'); S.view = 'start'; if (S.conv) S.view = 'thread';
            if (window.innerWidth < 1024 && window.PZGNavbar && window.PZGNavbar.closeAI) { try { window.PZGNavbar.closeAI(); } catch (e) { } }
            window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'shown' } }));
            paintHead(); paintBody(); onInput();
            if (S.conv) { S.msgs = []; S.lastId = 0; S.sig = ''; startPoll(); }
            if (window.innerWidth >= 768) setTimeout(function () { ta.focus(); }, 60);
            hello(false);
        } else {
            stopPoll(); ss('pzg_lc_open', null); clearTimeout(tpOff); if (S.conv && tpAt) { tpAt = 0; api('typing', { t: S.tok, on: 0 }).catch(function () { }); }
            window.dispatchEvent(new CustomEvent('pzg:livechat', { detail: { action: 'hidden' } }));
        }
        paintLauncher();
    }
    function toggle() { setOpen(!S.open); }
    function destroy() { stopPoll(); if (root) root.remove(); }

    /* ───────── start ───────── */
    function init() {
        loadCfg().then(function (d) {
            S.cfg = d.cfg; S.online = d.online; S.topics = d.topics || [];
            if (!S.cfg.enabled || !showHere(S.cfg)) return;
            build();
            window.PZGLiveChat = { open: function () { setOpen(true); }, close: function () { setOpen(false); }, toggle: toggle, isOpen: function () { return S.open; }, online: function () { return S.online; } };
            window.dispatchEvent(new CustomEvent('pzg:livechat-ready', { detail: { online: S.online } }));
            hello(true).then(function () {
                var q = new URLSearchParams(location.search);
                if (q.get('chat') === '1') { q.delete('chat'); try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) { } setOpen(true); }
                else if (ss('pzg_lc_open') === '1' && S.conv && window.innerWidth >= 768) setOpen(true);
            });
            setInterval(function () { if (!document.hidden && !S.polling) hello(false); }, 60000);
        }).catch(function () { });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();