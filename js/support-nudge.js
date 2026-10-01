/**
 * support-nudge.js  (PhotoZone Graphy)
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/support-nudge.js
 * Include on any page (site-wide is fine, see EXCLUDE below):
 *   <script src="https://cdn.photozonegraphy.com/js/support-nudge.js" defer></script>
 *
 * Everything (markup, CSS, logic) lives in this one file.
 *
 * WHO SEES IT
 *   - Pro members .............. never
 *   - Logged out ............... 10s after load, then 30s after they close it,
 *                                then 60s after they close that. Then a 6h pause.
 *   - Logged in, not Pro ....... at most 2 per day, at least 4h apart,
 *                                first one ~20s after page load.
 *   - If status.php does not say isPro:false for a logged-in user, we assume
 *     "might be Pro" and show nothing (fail safe).
 *
 * CROSS-PAGE MEMORY
 *   Unlike login-nudge.js (which resets on every page load), this one stores a
 *   small counter in localStorage. Otherwise "3 times then stop" would restart
 *   on every page the visitor opens and feel like spam.
 *
 * TEST IN THE CONSOLE
 *   PZGSupportNudge.show('out')   // preview the logged-out version
 *   PZGSupportNudge.show('in')    // preview the logged-in version
 *   PZGSupportNudge.reset()       // clear the stored counters
 *
 * Needs /auth/status.php to return { loggedIn, isPro } (see the patch).
 */
(function () {
  'use strict';

  if (window.__pzgSupportNudgeLoaded) return;
  window.__pzgSupportNudgeLoaded = true;
  if (window.top !== window.self) return; // never inside iframes

  /* ------------------------------------------------------------------ *
   * CONFIG
   * ------------------------------------------------------------------ */
  var CONFIG = {
    statusUrl: '/auth/status.php',
    membershipUrl: '/membership?utm_source=site&utm_medium=support_nudge#plans-grid',
    signupUrl: '/auth/signup',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',

    // Pages where the modal must never appear (checkout flow, auth, legal, the plans page itself).
    EXCLUDE: /^\/(auth|checkout|buy-package|membership|legal|admin)(\/|$)/i,

    storageKey: 'pzg_support_nudge_v1',

    loggedOut: {
      delaysMs: [10000, 30000, 60000],   // 1st: 10s after load. 2nd: 30s after closing #1. 3rd: 60s after closing #2.
      cooldownMs: 6 * 60 * 60 * 1000     // then stay quiet for 6 hours
    },
    loggedIn: {
      firstDelayMs: 20000,
      maxPerDay: 2,
      minGapMs: 4 * 60 * 60 * 1000,
      maxTimerMs: 30 * 60 * 1000         // don't keep a timer alive longer than this; next page load re-plans
    },

    minPageDelayMs: 8000,          // on a fresh page, wait at least this long before a follow-up show
    afterOtherModalMs: 12000,      // if the login nudge is open, wait until it is gone, then this much longer
    statusRetryMs: 30000,

    // Prices (USD, Pro Foreign). Keep in sync with /membership.
    monthly: 7.49,
    yearly: 55.49,

    features: [
      { icon: 'transfer', title: 'PhotoZone Transfer',
        text: 'Send up to 30 GB per transfer and 150 GB a month. Recipients don\u2019t need an account.' },
      { icon: 'cloud', title: 'PhotoZone Cloud',
        text: 'Included with your Pro membership.' },
      { icon: 'image', title: 'Bigger gallery uploads',
        text: 'Up to 60 MB per photo with no total upload cap (40 MB on Pro Local).' },
      { icon: 'rank', title: 'Priority placement and Pro badge',
        text: 'Priority in gallery and search, faster approvals, golden profile highlight.' },
      { icon: 'award', title: 'Featured Photographer',
        text: 'Eligible for Featured Photographer and Photograph of the Month.' },
      { icon: 'chart', title: 'Analytics and profile themes',
        text: 'Advanced analytics, custom themes and pinned photos on your profile.' }
    ]
  };

  /* ------------------------------------------------------------------ *
   * STATE (localStorage, with in-memory fallback)
   * ------------------------------------------------------------------ */
  var MEM = null;

  function freshState() {
    return { v: 1, out: { n: 0, last: 0, cd: 0 }, inn: { day: '', n: 0, last: 0 } };
  }
  function readState() {
    try {
      var raw = window.localStorage.getItem(CONFIG.storageKey);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.v === 1 && s.out && s.inn) { MEM = s; return s; }
      }
    } catch (e) { if (MEM) return MEM; }
    return MEM || freshState();
  }
  function writeState(s) {
    MEM = s;
    try { window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(s)); } catch (e) { /* private mode etc. */ }
  }
  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ------------------------------------------------------------------ *
   * SCHEDULING
   * Returns ms to wait before the next show, or null for "not now".
   * onLoad=true  -> we are planning right after a page load
   * onLoad=false -> we are re-checking at the moment of showing
   * ------------------------------------------------------------------ */
  function planNext(mode, onLoad) {
    var s = readState(), now = Date.now(), w;

    if (mode === 'out') {
      var o = s.out, d = CONFIG.loggedOut.delaysMs;
      if (o.cd && now < o.cd) return null;
      if (o.cd && now >= o.cd) { o.n = 0; o.cd = 0; o.last = 0; writeState(s); }
      if (o.n >= d.length) return null;
      if (o.n === 0) return onLoad ? d[0] : 0;
      w = o.last + d[o.n] - now;
      w = Math.min(w, d[o.n]); // guards against a wrong clock
      return Math.max(w, onLoad ? CONFIG.minPageDelayMs : 0);
    }

    var i = s.inn, c = CONFIG.loggedIn, today = dayKey();
    if (i.day !== today) { i.day = today; i.n = 0; i.last = 0; writeState(s); }
    if (i.n >= c.maxPerDay) return null;
    w = i.n > 0 ? i.last + c.minGapMs - now : 0;
    w = Math.max(w, onLoad ? c.firstDelayMs : 0);
    return w > c.maxTimerMs ? null : w;
  }

  function recordShow(mode) {
    var s = readState(), now = Date.now();
    if (mode === 'out') {
      s.out.n += 1; s.out.last = now;
      if (s.out.n >= CONFIG.loggedOut.delaysMs.length) s.out.cd = now + CONFIG.loggedOut.cooldownMs;
    } else {
      if (s.inn.day !== dayKey()) { s.inn.day = dayKey(); s.inn.n = 0; }
      s.inn.n += 1; s.inn.last = now;
    }
    writeState(s);
  }
  function recordClose(mode) {
    var s = readState();
    if (mode === 'out') s.out.last = Date.now(); // the 30s / 60s gap counts from when they close it
    else s.inn.last = Date.now();
    writeState(s);
  }
  function recordEngaged(mode) {
    // They clicked through to the plans. Treat the round as finished.
    var s = readState(), now = Date.now();
    if (mode === 'out') { s.out.n = CONFIG.loggedOut.delaysMs.length; s.out.cd = now + CONFIG.loggedOut.cooldownMs; s.out.last = now; }
    else { s.inn.day = dayKey(); s.inn.n = CONFIG.loggedIn.maxPerDay; s.inn.last = now; }
    writeState(s);
  }

  /* ------------------------------------------------------------------ *
   * ENVIRONMENT CHECKS
   * ------------------------------------------------------------------ */
  function otherModalOpen() {
    return !!document.querySelector('.pzg-nudge-overlay') || document.body.classList.contains('pzg-nudge-lock');
  }
  function userTyping() {
    var a = document.activeElement;
    if (!a) return false;
    var t = (a.tagName || '').toLowerCase();
    if (t === 'textarea') return !!a.value;
    if (t === 'input') {
      var ty = (a.type || 'text').toLowerCase();
      if (['text', 'search', 'email', 'password', 'url', 'tel', 'number'].indexOf(ty) > -1) return !!a.value;
    }
    return !!a.isContentEditable;
  }
  function onVisible(cb) {
    function h() {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', h);
      setTimeout(cb, 1500);
    }
    document.addEventListener('visibilitychange', h);
  }
  function onOtherModalClear(cb) {
    var iv = setInterval(function () {
      if (!otherModalOpen()) { clearInterval(iv); setTimeout(cb, CONFIG.afterOtherModalMs); }
    }, 1000);
  }

  /* ------------------------------------------------------------------ *
   * STATUS
   * ------------------------------------------------------------------ */
  function getStatus() {
    return fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
  }
  function modeFrom(d) {
    if (!d) return null;
    if (!d.loggedIn) return 'out';
    if (d.isPro === false) return 'in'; // only an explicit "not Pro" gets the ad
    return null;                        // Pro, or unknown -> nothing
  }

  /* ------------------------------------------------------------------ *
   * STYLES
   * ------------------------------------------------------------------ */
  var CSS = '' +
'.pzs-overlay{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;' +
  'background:rgba(16,22,34,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;' +
  'font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}' +
'.pzs-overlay *,.pzs-overlay *::before,.pzs-overlay *::after{box-sizing:border-box;}' +
'.pzs-overlay.pzs-in{opacity:1;}' +
'.pzs-card{position:relative;display:grid;grid-template-columns:340px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:980px;max-height:min(92vh,720px);' +
  'background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;' +
  'box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.35);' +
  'transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}' +
'.pzs-overlay.pzs-in .pzs-card{transform:none;opacity:1;}' +

/* close */
'.pzs-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;' +
  'display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}' +
'.pzs-close:hover{background:#e6ebf3;color:#121620;}' +

/* left visual panel */
'.pzs-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:24px 24px 22px;' +
  'background:#dfe7f3 url(https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp) center top/cover no-repeat;border-right:1px solid #e3e9f3;}' +
'.pzs-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(10,16,30,.18) 0%,rgba(10,16,30,0) 35%,rgba(10,16,30,.72) 100%);}' +
'.pzs-logo{position:relative;z-index:2;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.18);}' +
'.pzs-aperture{position:absolute;right:-150px;bottom:-140px;width:440px;height:440px;opacity:.5;pointer-events:none;}' +
'.pzs-stage{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:14px;padding:20px 0 14px;}' +
'.pzs-fcard{background:#fff;border-radius:14px;padding:13px 14px;border:1px solid #e6ebf4;' +
  'box-shadow:0 1px 2px rgba(20,40,80,.05),0 14px 30px -14px rgba(30,60,120,.35);' +
  'opacity:0;transform:translateY(12px) rotate(var(--r,0deg));' +
  'transition:opacity .55s ease var(--d,0s),transform .7s cubic-bezier(.2,.8,.2,1) var(--d,0s);}' +
'.pzs-overlay.pzs-in .pzs-fcard{opacity:1;transform:rotate(var(--r,0deg));}' +
'.pzs-fa{--r:-1.4deg;--d:.2s;margin-right:12px;}' +
'.pzs-fb{--r:1.2deg;--d:.38s;margin-left:22px;}' +
'.pzs-fc{--r:-.8deg;--d:.56s;align-self:flex-start;margin-left:4px;padding:9px 14px 9px 11px;border-radius:999px;display:flex;align-items:center;gap:8px;' +
  'font-size:12.5px;font-weight:700;color:#1d3f78;}' +
'.pzs-fc svg{width:16px;height:16px;fill:none;stroke:#2855a0;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}' +
'.pzs-frow{display:flex;align-items:center;gap:11px;}' +
'.pzs-ficon{flex:none;width:36px;height:36px;border-radius:10px;background:#eaf0fb;color:#2855a0;display:grid;place-items:center;}' +
'.pzs-ficon svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}' +
'.pzs-ftxt{min-width:0;flex:1;}' +
'.pzs-ftxt b{display:block;font-size:13px;font-weight:700;line-height:1.3;color:#121620;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
'.pzs-ftxt small{display:block;font-size:11.5px;color:#6b7686;margin-top:1px;}' +
'.pzs-bar{height:6px;border-radius:99px;background:#e9eef6;margin:12px 0 9px;overflow:hidden;}' +
'.pzs-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#2855a0,#4c86e0);' +
  'transition:width 1.3s cubic-bezier(.2,.8,.2,1) .75s;}' +
'.pzs-overlay.pzs-in .pzs-bar i{width:78%;}' +
'.pzs-fmeta{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#4b5667;font-weight:600;}' +
'.pzs-fmeta svg{width:14px;height:14px;fill:none;stroke:#1f7a4d;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none;}' +
'.pzs-avatar{flex:none;width:40px;height:40px;border-radius:50%;padding:2px;background:conic-gradient(from 210deg,#b7791f,#f2cf84,#9a6412,#d7a24a,#b7791f);display:grid;place-items:center;}' +
'.pzs-avatar i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#fff;color:#8a5a10;}' +
'.pzs-avatar svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}' +
'.pzs-chip{flex:none;font-size:11px;font-weight:800;letter-spacing:.02em;color:#7a4f0c;background:linear-gradient(180deg,#fff4d9,#fbe5b0);' +
  'border:1px solid #efd18a;padding:3px 9px;border-radius:999px;}' +
'.pzs-vcap{position:relative;z-index:2;margin:0;font-size:12.5px;line-height:1.5;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.5);font-weight:600;max-width:240px;}' +

/* right content */
'.pzs-body{position:relative;min-height:0;padding:38px 40px 26px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}' +
'.pzs-title{margin:0 40px 12px 0;font-size:30px;line-height:1.16;font-weight:800;letter-spacing:-.025em;color:#0f1420;}' +
'.pzs-lede{margin:0 0 20px;font-size:14.5px;line-height:1.65;color:#4b5667;max-width:62ch;}' +
'.pzs-lede strong{color:#121620;font-weight:700;}' +

'.pzs-price-box{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:16px 18px;margin-bottom:22px;border-radius:16px;' +
  'background:#f7f9fc;border:1px solid #e5eaf2;}' +
'.pzs-from{margin:0 0 3px;font-size:12px;font-weight:600;color:#6b7686;}' +
'.pzs-price{display:flex;align-items:baseline;gap:4px;font-variant-numeric:tabular-nums;}' +
'.pzs-cur{font-size:14px;font-weight:800;color:#4b5667;}' +
'.pzs-amt{font-size:36px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#0f1420;}' +
'.pzs-per{font-size:13px;font-weight:600;color:#6b7686;}' +
'.pzs-sub{margin:7px 0 0;font-size:12px;line-height:1.5;color:#6b7686;max-width:30ch;}' +
'.pzs-swap{transition:opacity .15s ease;}' +
'.pzs-swap.pzs-fade{opacity:0;}' +
'.pzs-seg{flex:none;display:inline-flex;padding:3px;border-radius:999px;background:#e9eef6;}' +
'.pzs-seg button{display:flex;align-items:center;gap:6px;border:0;background:transparent;border-radius:999px;padding:8px 14px;cursor:pointer;' +
  'font:700 12.5px/1 "Manrope",system-ui,sans-serif;color:#566072;transition:background .15s ease,color .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}' +
'.pzs-seg button[aria-checked="true"]{background:#fff;color:#0f1420;box-shadow:0 1px 2px rgba(18,28,50,.14),0 0 0 1px rgba(18,28,50,.05);}' +
'.pzs-save{font-size:10.5px;font-weight:800;color:#1d6b43;background:#def3e6;padding:2px 6px;border-radius:999px;}' +

'.pzs-label{margin:0 0 12px;font-size:13px;font-weight:700;color:#121620;}' +
'.pzs-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px 24px;margin:0 0 24px;padding:0;list-style:none;}' +
'.pzs-grid li{display:flex;gap:11px;align-items:flex-start;}' +
'.pzs-fi{flex:none;width:32px;height:32px;border-radius:9px;background:#eef3fb;color:#2855a0;display:grid;place-items:center;}' +
'.pzs-fi svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}' +
'.pzs-grid b{display:block;font-size:13.5px;font-weight:700;line-height:1.3;color:#121620;}' +
'.pzs-grid .pzs-d{display:block;margin-top:2px;font-size:12.5px;line-height:1.5;color:#5d6878;}' +

'.pzs-actions{display:flex;align-items:center;gap:10px;}' +
'.pzs-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;text-decoration:none;' +
  'font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}' +
'.pzs-btn-primary{flex:1;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}' +
'.pzs-btn-primary:hover{background:#214a8f;transform:translateY(-1px);}' +
'.pzs-btn-ghost{background:transparent;color:#566072;padding:13px 16px;}' +
'.pzs-btn-ghost:hover{background:#f1f4f9;color:#121620;}' +

'.pzs-bd{margin:14px 0 0;font-size:12.5px;line-height:1.55;color:#566072;}' +
'.pzs-fine{margin:16px 0 0;padding-top:14px;border-top:1px solid #edf0f5;font-size:11.5px;line-height:1.65;color:#7a8494;}' +
'.pzs-fine p{margin:0 0 5px;}' +
'.pzs-fine p:last-child{margin:0;}' +
'.pzs-fine a,.pzs-bd a{color:#2855a0;text-decoration:underline;text-underline-offset:2px;}' +
'.pzs-fine a:hover,.pzs-bd a:hover{color:#1d3f78;}' +
'.pzs-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}' +
'body.pzs-lock{overflow:hidden;}' +

/* tablet / mobile */
'@media (max-width:860px){' +
  '.pzs-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:560px;overflow-y:auto;overscroll-behavior:contain;}' +
  '.pzs-visual{padding:18px 20px 16px;}' +
  '.pzs-aperture{width:300px;height:300px;right:-100px;bottom:-150px;}' +
  '.pzs-stage{padding:14px 0 2px;}' +
  '.pzs-fb,.pzs-fc,.pzs-vcap{display:none;}' +
  '.pzs-fa{margin-right:0;}' +
  '.pzs-body{padding:24px 22px calc(22px + env(safe-area-inset-bottom));overflow:visible;}' +
  '.pzs-title{font-size:26px;margin-right:0;}' +
  '.pzs-grid{grid-template-columns:1fr;}' +
  '.pzs-price-box{flex-direction:column;align-items:stretch;gap:14px;}' +
  '.pzs-seg{align-self:flex-start;}' +
'}' +
'@media (max-width:560px){' +
  '.pzs-overlay{align-items:flex-end;padding:0;}' +
  '.pzs-card{max-width:none;max-height:92vh;border-radius:22px 22px 0 0;transform:translateY(100%);}' +
  '.pzs-actions{flex-direction:column-reverse;align-items:stretch;}' +
  '.pzs-btn-ghost{padding:11px 16px;}' +
'}' +
'@media (prefers-reduced-motion:reduce){' +
  '.pzs-overlay,.pzs-card,.pzs-fcard,.pzs-bar i,.pzs-swap{transition:none !important;}' +
  '.pzs-overlay .pzs-bar i{width:78%;}' +
  '.pzs-overlay .pzs-fcard{opacity:1;transform:none;}' +
'}';

  function injectAssets() {
    if (document.getElementById('pzs-styles')) return;
    var st = document.createElement('style');
    st.id = 'pzs-styles';
    st.textContent = CSS;
    document.head.appendChild(st);

    if (!document.querySelector('link[href*="family=Manrope"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap';
      document.head.appendChild(l);
    }
  }

  /* ------------------------------------------------------------------ *
   * MARKUP
   * ------------------------------------------------------------------ */
  var ICONS = {
    transfer: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    rank: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
    camera: '<path d="M14.5 4h-5L7.5 7H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-3.5l-2-3z"/><circle cx="12" cy="13" r="3.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  function svg(name, size) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  // Faint camera-aperture linework behind the left panel.
  function apertureSvg() {
    var cx = 220, cy = 220, out = '';
    [70, 120, 170, 210].forEach(function (r) {
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#2855a0" stroke-opacity="' + (r === 70 ? '.35' : '.18') + '" stroke-width="1"/>';
    });
    for (var a = 0; a < 360; a += 30) {
      var rad = (a * Math.PI) / 180, r1 = 70, r2 = 210;
      out += '<line x1="' + (cx + Math.cos(rad) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(rad) * r1).toFixed(1) +
             '" x2="' + (cx + Math.cos(rad) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(rad) * r2).toFixed(1) +
             '" stroke="#2855a0" stroke-opacity=".14" stroke-width="1"/>';
    }
    return '<svg class="pzs-aperture" viewBox="0 0 440 440" aria-hidden="true">' + out + '</svg>';
  }

  function money(n) { return n.toFixed(2); }

  function buildModal(mode) {
    var yearlyPerMonth = CONFIG.yearly / 12;
    var yearlySave = CONFIG.monthly * 12 - CONFIG.yearly;
    var yearlyPct = Math.round((yearlySave / (CONFIG.monthly * 12)) * 100);

    var features = CONFIG.features.map(function (f) {
      return '<li><span class="pzs-fi">' + svg(f.icon) + '</span><div><b>' + f.title + '</b><span class="pzs-d">' + f.text + '</span></div></li>';
    }).join('');

    var audienceNote = mode === 'out'
      ? '<p>Pro members never see this message. <a href="' + CONFIG.signupUrl + '">Create a free account</a> for a better experience: signed-in members see this far less often, at most twice a day.</p>'
      : '<p>Pro members never see this message. While you\u2019re signed in, you\u2019ll see it at most twice a day.</p>';

    var html = '' +
'<div class="pzs-overlay" role="presentation">' +
  '<div class="pzs-card" role="dialog" aria-modal="true" aria-labelledby="pzsTitle" aria-describedby="pzsLede" tabindex="-1">' +
    '<button type="button" class="pzs-close" aria-label="Close">' + svg('x', 16) + '</button>' +

    '<aside class="pzs-visual" aria-hidden="true">' +
      '<img class="pzs-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<div class="pzs-stage">' +
        '<div class="pzs-fcard pzs-fa">' +
          '<div class="pzs-frow"><span class="pzs-ficon">' + svg('transfer') + '</span>' +
            '<div class="pzs-ftxt"><b>Wedding_Selects.zip</b><small>23.4 GB of 30 GB</small></div></div>' +
          '<div class="pzs-bar"><i></i></div>' +
          '<div class="pzs-fmeta">' + svg('check') + 'Link ready, no account needed</div>' +
        '</div>' +
        '<div class="pzs-fcard pzs-fb">' +
          '<div class="pzs-frow"><span class="pzs-avatar"><i>' + svg('camera') + '</i></span>' +
            '<div class="pzs-ftxt"><b>Featured Photographer</b><small>Priority in gallery and search</small></div>' +
            '<span class="pzs-chip">Pro</span></div>' +
        '</div>' +
        '<div class="pzs-fcard pzs-fc">' + svg('cloud') + 'PhotoZone Cloud</div>' +
      '</div>' +
      '<p class="pzs-vcap">Every membership helps us build more for photographers.</p>' +
    '</aside>' +

    '<div class="pzs-body">' +
      '<h2 class="pzs-title" id="pzsTitle">Love PhotoZone? Help us build what comes next.</h2>' +
      '<p class="pzs-lede" id="pzsLede">If our platform and tools have been useful to you, a Pro membership is the best way to support us. ' +
        'You get more, including <strong>PhotoZone Cloud</strong> and <strong>PhotoZone Transfer</strong>, and you help us add new tools, ' +
        'improve the ones you already use, and ship more features.</p>' +

      '<div class="pzs-price-box">' +
        '<div>' +
          '<p class="pzs-from">Pro starts from</p>' +
          '<div class="pzs-price pzs-swap" id="pzsPrice"><span class="pzs-cur">US$</span><span class="pzs-amt">' + money(CONFIG.monthly) + '</span><span class="pzs-per">/month</span></div>' +
          '<p class="pzs-sub pzs-swap" id="pzsSub">7-day free trial, then billed monthly. Plus tax where applicable.</p>' +
        '</div>' +
        '<div class="pzs-seg" role="radiogroup" aria-label="Billing period">' +
          '<button type="button" role="radio" aria-checked="true" data-plan="monthly">Monthly</button>' +
          '<button type="button" role="radio" aria-checked="false" data-plan="yearly">Yearly<span class="pzs-save">Save ' + yearlyPct + '%</span></button>' +
        '</div>' +
      '</div>' +

      '<p class="pzs-label">What members love most</p>' +
      '<ul class="pzs-grid">' + features + '</ul>' +

      '<div class="pzs-actions">' +
        '<a class="pzs-btn pzs-btn-primary" id="pzsCta" href="' + CONFIG.membershipUrl + '">See Pro plans</a>' +
        '<button type="button" class="pzs-btn pzs-btn-ghost" id="pzsLater">Maybe later</button>' +
      '</div>' +

      '<p class="pzs-bd">In Bangladesh? Pro Local starts at BDT 149 a month, paid with bKash or Nagad (no free trial).</p>' +

      '<div class="pzs-fine">' +
        '<p>Terms and conditions apply, see our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and <a href="' + CONFIG.refundUrl + '" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>. ' +
          'Some features may be unstable while we\u2019re in beta.</p>' +
        audienceNote +
      '</div>' +
    '</div>' +
  '</div>' +
'</div>';

    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var overlay = wrap.firstChild;

    // Pricing toggle copy
    var priceEl = overlay.querySelector('#pzsPrice');
    var subEl = overlay.querySelector('#pzsSub');
    var plans = {
      monthly: {
        price: '<span class="pzs-cur">US$</span><span class="pzs-amt">' + money(CONFIG.monthly) + '</span><span class="pzs-per">/month</span>',
        sub: '7-day free trial, then billed monthly. Plus tax where applicable.'
      },
      yearly: {
        price: '<span class="pzs-cur">US$</span><span class="pzs-amt">' + money(CONFIG.yearly) + '</span><span class="pzs-per">/year</span>',
        sub: 'About US$' + money(yearlyPerMonth) + ' a month, saving US$' + money(yearlySave) + ' a year. 7-day free trial, plus tax where applicable.'
      }
    };
    overlay.querySelectorAll('.pzs-seg button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('aria-checked') === 'true') return;
        overlay.querySelectorAll('.pzs-seg button').forEach(function (b) { b.setAttribute('aria-checked', b === btn ? 'true' : 'false'); });
        var p = plans[btn.getAttribute('data-plan')];
        priceEl.classList.add('pzs-fade'); subEl.classList.add('pzs-fade');
        setTimeout(function () {
          priceEl.innerHTML = p.price; subEl.textContent = p.sub;
          priceEl.classList.remove('pzs-fade'); subEl.classList.remove('pzs-fade');
        }, 150);
      });
    });

    var logo = overlay.querySelector('.pzs-logo');
    if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });

    return overlay;
  }

  /* ------------------------------------------------------------------ *
   * SHOW / CLOSE
   * ------------------------------------------------------------------ */
  var isOpen = false;
  var timer = null;
  var busy = false;

  function emit(action, mode) {
    try { window.dispatchEvent(new CustomEvent('pzg:support-nudge', { detail: { action: action, mode: mode } })); } catch (e) { /* old browsers */ }
  }

  function showModal(mode, preview) {
    if (isOpen) return;
    injectAssets();

    var overlay = buildModal(mode);
    var card = overlay.querySelector('.pzs-card');
    var prevFocus = document.activeElement;

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzs-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgSupportNudgeOpen = true; // login-nudge.js can read this (see patch notes)
    if (!preview) recordShow(mode);
    emit('shown', mode);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzs-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    var closed = false;
    function close(reason) {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      overlay.classList.remove('pzs-in');
      document.body.classList.remove('pzs-lock');
      document.body.style.paddingRight = prevPad;
      isOpen = false;
      window.__pzgSupportNudgeOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit(reason, mode);
      if (preview) return;
      if (reason === 'cta') { recordEngaged(mode); return; }
      recordClose(mode);
      var w = planNext(mode, false);
      if (w !== null) { clearTimeout(timer); timer = setTimeout(attempt, w); }
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    overlay.querySelector('.pzs-close').addEventListener('click', function () { close('dismissed'); });
    overlay.querySelector('#pzsLater').addEventListener('click', function () { close('dismissed'); });
    overlay.querySelector('#pzsCta').addEventListener('click', function () { close('cta'); });
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close('dismissed'); });
  }

  /* ------------------------------------------------------------------ *
   * LOOP
   * ------------------------------------------------------------------ */
  function attempt() {
    timer = null;
    if (isOpen || busy) return;
    if (document.hidden) { onVisible(attempt); return; }                 // don't burn an impression on a background tab
    if (otherModalOpen()) { onOtherModalClear(attempt); return; }        // login nudge is up: wait for it, then a bit more
    if (userTyping()) { timer = setTimeout(attempt, 5000); return; }     // never interrupt typing

    busy = true;
    getStatus().then(function (d) {
      busy = false;
      var mode = modeFrom(d);                                            // re-checked every time: login in another tab, etc.
      if (!mode) return;
      var w = planNext(mode, false);                                     // another tab may have shown it meanwhile
      if (w === null) return;
      if (w > 1000) { timer = setTimeout(attempt, w); return; }
      showModal(mode, false);
    }).catch(function () {
      busy = false;
      timer = setTimeout(attempt, CONFIG.statusRetryMs);
    });
  }

  function boot(tries) {
    getStatus().then(function (d) {
      var mode = modeFrom(d);
      if (!mode) return;                       // Pro (or unknown): no timers at all
      var w = planNext(mode, true);
      if (w === null) return;
      timer = setTimeout(attempt, w);
    }).catch(function () {
      if (tries < 2) setTimeout(function () { boot(tries + 1); }, CONFIG.statusRetryMs);
    });
  }

  function init() {
    if (CONFIG.EXCLUDE.test(window.location.pathname)) return;
    boot(0);
  }

  window.PZGSupportNudge = {
    show: function (mode) { showModal(mode === 'in' ? 'in' : 'out', true); },
    reset: function () { MEM = null; try { window.localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
