/**
 * profile-setup-nudge.js  (PhotoZone Graphy)  "Finish setting up your profile"   v1
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/profile-setup-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/profile-setup-nudge.js" defer></script>
 * Include site-wide, next to location-nudge.js and support-nudge.js.
 *
 * It only renders UI. What counts as "complete", what is accepted and what is saved is decided by
 * includes/profile_setup.php + auth/profile-setup-ajax.php.
 *
 * WHEN IT SHOWS (logged-in only)
 *   Only while a REQUIRED step is missing (public social link, short bio; see PZG_SETUP_REQUIRED in PHP).
 *   Inside the flow it shows every step that is still open (including optional ones: tags, location) and nothing that is done.
 *   Schedule: 8s after page load, then 1 day, 3 days, 7 days, 14 days after each dismissal (5 shows max). Counters in localStorage.
 *   Waits while the tab is hidden, the visitor is typing elsewhere, or the support / location nudge is open.
 *   Never on /auth, /checkout, /buy-package, /membership, /legal, /admin, /user/settings.
 *
 * LOCATION STEP
 *   The button opens the existing location nudge ON TOP of this one. When it finishes (saved / kept / IP instead)
 *   the flow moves on by itself. While this nudge still has rounds left, the location nudge's own auto-popup stays
 *   quiet (location-nudge.js asks PZGProfileSetup.isActive()).
 *
 * FROM A CONTEST PAGE
 *   PZGProfileSetup.open({ reason: 'contest' })   opens it on demand (ignores the schedule). Returns a Promise.
 *   window event 'pzg:profile-setup' -> detail.action: shown | completed | dismissed
 *
 * CONSOLE  PZGProfileSetup.open()   PZGProfileSetup.reset()
 */
(function () {
  'use strict';

  if (window.__pzgProfileSetupLoaded) return;
  window.__pzgProfileSetupLoaded = true;
  if (window.top !== window.self) return;

  var DAY = 24 * 60 * 60 * 1000;
  var CONFIG = {
    statusUrl: '/auth/status.php',
    apiUrl: '/auth/profile-setup-ajax.php',   // if a POST ever gets 301'd by .htaccess, switch to the extension-free URL
    settingsUrl: '/user/settings',
    termsUrl: '/legal/terms',
    privacyUrl: '/legal/privacy-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp',

    EXCLUDE: /^\/(auth|checkout|buy-package|membership|legal|admin|user\/settings)(\/|$)/i,

    storageKey: 'pzg_profile_setup_nudge_v1',
    firstDelayMs: 8000,
    dismissDelaysMs: [1 * DAY, 3 * DAY, 7 * DAY, 14 * DAY],   // 5 shows in total
    minPageDelayMs: 8000,
    maxTimerMs: 30 * 60 * 1000,
    afterOtherMs: 8000,
    statusRetryMs: 30000
  };

  var STEP = {
    social:   { title: 'Add your social links',   section: 'social', missing: 'a public social link' },
    about:    { title: 'Tell us about you',       section: 'basic',  missing: 'a short bio' },
    tags:     { title: 'What do you shoot?',      section: 'tags',   missing: 'specialization tags' },
    location: { title: 'Personalise your feed',   section: 'social', missing: 'your location' }
  };

  /* ---------------- state (localStorage, in-memory fallback) ---------------- */
  var MEM = null;
  function fresh(u) { return { v: 1, u: u || '', n: 0, last: 0 }; }
  function readState(u) {
    try {
      var raw = window.localStorage.getItem(CONFIG.storageKey);
      if (raw) { var s = JSON.parse(raw); if (s && s.v === 1 && s.u === u) { MEM = s; return s; } }
    } catch (e) { if (MEM && MEM.u === u) return MEM; }
    return (MEM && MEM.u === u) ? MEM : fresh(u);
  }
  function writeState(s) {
    MEM = s;
    try { window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(s)); } catch (e) { /* private mode */ }
  }
  function planNext(u, onLoad) {   // ms until the next show, or null for "not now"
    var s = readState(u), now = Date.now(), d = CONFIG.dismissDelaysMs, w;
    if (s.n > d.length) return null;
    if (s.n === 0) return onLoad ? CONFIG.firstDelayMs : 0;
    w = Math.min(s.last + d[s.n - 1] - now, d[s.n - 1]);   // guards against a wrong clock
    w = Math.max(w, onLoad ? CONFIG.minPageDelayMs : 0);
    return w > CONFIG.maxTimerMs ? null : w;
  }
  function recordShow(u) { var s = readState(u); s.n += 1; s.last = Date.now(); writeState(s); }
  function recordClose(u) { var s = readState(u); s.last = Date.now(); writeState(s); }
  // "Does this nudge still have rounds left?" Ignores timing on purpose: location-nudge.js uses it to stay quiet.
  function isActive(u) { return readState(u).n <= CONFIG.dismissDelaysMs.length; }

  /* ---------------- environment ---------------- */
  function otherNudgeOpen() {
    return !!window.__pzgSupportNudgeOpen || !!window.__pzgLocationNudgeOpen || !!window.__pzgLoginNudgeOpen ||
      !!document.querySelector('.pzs-overlay, .pzg-nudge-overlay:not(.pzp-overlay)');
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
  function onOthersClear(cb) {
    var iv = setInterval(function () {
      if (!otherNudgeOpen()) { clearInterval(iv); setTimeout(cb, CONFIG.afterOtherMs); }
    }, 1000);
  }
  function getStatus() {
    return fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
  }
  function api(csrf, action, data) {
    var fd = new FormData();
    fd.append('action', action);
    fd.append('csrf_token', csrf || '');
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    return fetch(CONFIG.apiUrl, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzp-overlay{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzp-overlay *,.pzp-overlay *::before,.pzp-overlay *::after{box-sizing:border-box;}
.pzp-overlay.pzp-in{opacity:1;}
.pzp-card{position:relative;display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:860px;
  min-height:min(520px,92vh);max-height:min(94vh,720px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.4);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzp-overlay.pzp-in .pzp-card{transform:none;opacity:1;}

.pzp-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzp-close:hover{background:#e6ebf3;color:#121620;}
.pzp-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}

.pzp-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:26px;
  background:#dfe7f3 url(__IMG__) center top/cover no-repeat;}
.pzp-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(10,16,30,.2) 0%,rgba(10,16,30,0) 28%,rgba(10,16,30,.86) 100%);}
.pzp-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.2);}
.pzp-why{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.55);}
.pzp-why p{margin:0 0 12px;font-size:15px;font-weight:800;letter-spacing:-.01em;}
.pzp-why ul{margin:0;padding:0;list-style:none;display:grid;gap:10px;}
.pzp-why li{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.45;font-weight:600;}
.pzp-why svg{flex:none;width:16px;height:16px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

.pzp-body{position:relative;display:flex;min-height:0;padding:34px 40px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.pzp-inner{width:100%;max-width:400px;margin:auto;}

.pzp-progress{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 36px 8px 0;font-size:12.5px;font-weight:700;color:#566072;}
.pzp-tag{padding:3px 10px;border-radius:999px;background:#f1f4f9;font-size:11.5px;font-weight:700;color:#566072;}
.pzp-tag.pzp-req{background:#fff4dc;color:#7a4f0c;}
.pzp-dots{display:flex;gap:6px;margin:0 0 18px;}
.pzp-dot{flex:1;height:4px;border-radius:99px;background:#e6ebf3;}
.pzp-dot.pzp-done{background:#2855a0;}
.pzp-dot.pzp-cur{background:#8fb0e6;}

.pzp-banner{margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#fff8ec;border:1px solid #f3dfb8;font-size:12.5px;line-height:1.5;color:#7a5410;}
.pzp-title{margin:0 0 8px;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#0f1420;outline:none;}
.pzp-lede{margin:0 0 16px;font-size:14px;line-height:1.6;color:#4b5667;}
.pzp-lede strong{color:#121620;}
.pzp-lede a{color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzp-error{display:none;margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45;}
.pzp-error.pzp-show{display:block;}
.pzp-note{margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:12.5px;line-height:1.5;color:#4b5667;}

.pzp-field{margin:0 0 12px;}
.pzp-field label{display:flex;justify-content:space-between;margin:0 0 6px;font-size:12.5px;font-weight:700;color:#121620;}
.pzp-field label small{font-weight:600;color:#7a8494;}
.pzp-field input,.pzp-field select,.pzp-field textarea{display:block;width:100%;border:1px solid #d9dfe9;border-radius:12px;background:#fff;color:#121620;
  font:500 15px/1.4 "Manrope",system-ui,sans-serif;transition:border-color .15s ease,box-shadow .15s ease;}
.pzp-field input,.pzp-field select{height:44px;padding:0 14px;}
.pzp-field textarea{padding:11px 14px;resize:vertical;min-height:96px;}
.pzp-field input::placeholder,.pzp-field textarea::placeholder{color:#a0a9b8;}
.pzp-field input:focus,.pzp-field select:focus,.pzp-field textarea:focus{outline:none;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14);}
.pzp-addrow{display:flex;gap:8px;}
.pzp-addrow input{flex:1;min-width:0;}

.pzp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;}
.pzp-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid #d9dfe9;border-radius:999px;background:#fff;color:#121620;cursor:pointer;
  font:600 13px/1.2 "Manrope",system-ui,sans-serif;-webkit-tap-highlight-color:transparent;transition:background .15s ease,border-color .15s ease;}
.pzp-chip:hover{border-color:#b8c4d8;background:#f6f8fb;}
.pzp-chip[aria-pressed="true"]{border-color:#2855a0;background:#eef3fb;color:#1d3f78;}
.pzp-chip.pzp-added{cursor:default;background:#eef3fb;border-color:#c9d8f0;color:#1d3f78;}
.pzp-chip button{border:0;background:none;padding:0 0 0 2px;cursor:pointer;color:#566072;font-size:16px;line-height:1;}

.pzp-links{display:grid;gap:8px;margin:0 0 14px;}
.pzp-linkrow{display:flex;gap:10px;align-items:center;padding:11px 13px;border:1px solid #e5eaf2;border-radius:12px;cursor:pointer;}
.pzp-linkrow input{flex:none;width:17px;height:17px;margin:0;accent-color:#2855a0;cursor:pointer;}
.pzp-linkrow b{display:block;font-size:13px;color:#121620;}
.pzp-linkrow span{display:block;font-size:12.5px;color:#6b7686;overflow-wrap:anywhere;}

.pzp-actions{display:flex;align-items:center;gap:10px;margin-top:6px;}
.pzp-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 20px;cursor:pointer;text-decoration:none;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzp-primary{flex:1;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzp-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzp-primary:disabled{opacity:.5;cursor:default;box-shadow:none;}
.pzp-ghost{background:transparent;color:#566072;padding:13px 16px;}
.pzp-ghost:hover:not(:disabled){background:#f1f4f9;color:#121620;}
.pzp-soft{flex:none;height:44px;padding:0 16px;background:#eef3fb;color:#1d3f78;}
.pzp-soft:hover:not(:disabled){background:#e1eaf8;}
.pzp-link{display:block;margin:2px 0 14px;padding:2px 0;border:0;background:none;cursor:pointer;font:600 12.5px/1.4 "Manrope",system-ui,sans-serif;color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzp-count{margin:-6px 0 12px;font-size:12px;color:#7a8494;text-align:right;}
.pzp-fine{margin:14px 0 0;padding-top:12px;border-top:1px solid #edf0f5;font-size:11.5px;line-height:1.6;color:#7a8494;}
.pzp-fine a{color:#566072;text-decoration:underline;text-underline-offset:2px;}

.pzp-badge{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;margin:0 0 14px;background:#def3e6;color:#1d6b43;}
.pzp-badge.pzp-warn{background:#fdf0dc;color:#9a6412;}
.pzp-badge svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pzp-miss{margin:0 0 16px;padding:0;list-style:none;display:grid;gap:6px;}
.pzp-miss li{padding-left:16px;position:relative;font-size:13.5px;color:#121620;font-weight:600;}
.pzp-miss li::before{content:"";position:absolute;left:3px;top:7px;width:6px;height:6px;border-radius:50%;background:#c98a1b;}
.pzp-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzp-lock{overflow:hidden;}

@media (min-width:861px) and (max-height:720px){
  .pzp-body{padding:24px 40px;}
  .pzp-title{font-size:22px;}
  .pzp-lede{margin-bottom:12px;}
}
@media (max-width:860px){
  .pzp-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:520px;min-height:0;overflow-y:auto;overscroll-behavior:contain;}
  .pzp-visual{height:72px;padding:14px 20px;justify-content:flex-start;}
  .pzp-why{display:none;}
  .pzp-body{padding:20px 22px calc(18px + env(safe-area-inset-bottom));overflow:visible;}
  .pzp-field input,.pzp-field select,.pzp-field textarea{font-size:16px;}
}
@media (max-width:560px){
  .pzp-overlay{align-items:flex-end;padding:0;}
  .pzp-card{max-width:none;max-height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzp-title{font-size:21px;}
}
@media (prefers-reduced-motion:reduce){.pzp-overlay,.pzp-card{transition:none !important;}}
`.replace('__IMG__', CONFIG.imageUrl);

  function injectAssets() {
    if (!document.getElementById('pzp-styles')) {
      var st = document.createElement('style');
      st.id = 'pzp-styles';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    if (!document.querySelector('link[href*="family=Manrope"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap';
      document.head.appendChild(l);
    }
  }

  /* ---------------- markup helpers ---------------- */
  var ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }

  function buildShell() {
    var wrap = document.createElement('div');
    wrap.innerHTML =
'<div class="pzp-overlay pzg-nudge-overlay" role="presentation">' +
  '<div class="pzp-card" role="dialog" aria-modal="true" aria-labelledby="pzpTitle" tabindex="-1">' +
    '<button type="button" class="pzp-close" data-act="close" aria-label="Close">' + svg('x') + '</button>' +
    '<aside class="pzp-visual" aria-hidden="true">' +
      '<img class="pzp-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<div class="pzp-why"><p>A complete profile lets you</p><ul>' +
        '<li>' + svg('check') + '<span>Enter photography contests</span></li>' +
        '<li>' + svg('check') + '<span>Be found by photographers and organisers</span></li>' +
        '<li>' + svg('check') + '<span>Show real links on your profile and certificates</span></li>' +
        '<li>' + svg('check') + '<span>Skip anything now and finish later in Settings</span></li>' +
      '</ul></div>' +
    '</aside>' +
    '<div class="pzp-body"><div class="pzp-inner"><div class="pzp-main" aria-live="polite"></div></div></div>' +
  '</div>' +
'</div>';
    var o = wrap.firstChild;
    var logo = o.querySelector('.pzp-logo');
    if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });
    return o;
  }

  /* ---------------- show / close ---------------- */
  var isOpen = false, timer = null, busy = false;

  function emit(action, extra) {
    try {
      var detail = { action: action };
      if (extra) Object.keys(extra).forEach(function (k) { detail[k] = extra[k]; });
      window.dispatchEvent(new CustomEvent('pzg:profile-setup', { detail: detail }));
    } catch (e) { /* old browsers */ }
  }

  function openModal(o) {
    if (isOpen) return;
    injectAssets();

    var data = o.data;
    var ctx = {
      steps: (data.steps || []).filter(function (k) { return STEP[k] && (k !== 'location' || window.PZGLocationNudge); }),
      idx: 0, done: {}, links: [], tags: (data.tags && data.tags.selected || []).slice()
    };
    if (!ctx.steps.length) return;
    var auto = o.mode === 'auto';
    function isReq(k) { return (data.required || []).indexOf(k) > -1; }

    var overlay = buildShell();
    var card = overlay.querySelector('.pzp-card');
    var body = overlay.querySelector('.pzp-body');
    var main = overlay.querySelector('.pzp-main');
    var prevFocus = document.activeElement;

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzp-lock');   // own class on purpose: the location nudge removes pzc-lock / pzg-nudge-lock on close
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgProfileSetupOpen = true;
    if (auto) recordShow(o.username);
    emit('shown', { mode: o.mode });

    var closed = false, working = false;

    function render(html, focusTitle) {
      main.innerHTML = html;
      body.scrollTop = 0;
      if (focusTitle) {
        var h = main.querySelector('#pzpTitle');
        if (h) { try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      }
    }

    /* ---- shared pieces ---- */
    function head(key) {
      var n = ctx.steps.length, i = ctx.idx, dots = '';
      for (var d = 0; d < n; d++) dots += '<div class="pzp-dot ' + (d < i ? 'pzp-done' : (d === i ? 'pzp-cur' : '')) + '"></div>';
      var req = isReq(key);
      return '<div class="pzp-progress"><span>Step ' + (i + 1) + ' of ' + n + '</span>' +
        '<span class="pzp-tag' + (req ? ' pzp-req' : '') + '">' + (req ? 'Needed for contests' : 'Optional') + '</span></div>' +
        '<div class="pzp-dots">' + dots + '</div>' +
        (i === 0 && o.reason === 'contest' ? '<p class="pzp-banner">Finish the required steps below to enter contests. It only takes a minute.</p>' : '') +
        '<h2 class="pzp-title" id="pzpTitle" tabindex="-1">' + STEP[key].title + '</h2>';
    }
    function err() { return '<div class="pzp-error" id="pzpError" role="alert"></div>'; }
    function actions(primaryLabel, primaryAct, disabled, skipLabel) {
      return '<div class="pzp-actions">' +
        '<button type="button" class="pzp-btn pzp-primary" data-act="' + primaryAct + '" id="pzpPrimary"' + (disabled ? ' disabled' : '') + '>' + primaryLabel + '</button>' +
        '<button type="button" class="pzp-btn pzp-ghost" data-act="skip">' + (skipLabel || 'Skip for now') + '</button></div>';
    }
    function showError(m) { var e = main.querySelector('#pzpError'); if (e) { e.textContent = m; e.classList.add('pzp-show'); } }
    function clearError() { var e = main.querySelector('#pzpError'); if (e) { e.textContent = ''; e.classList.remove('pzp-show'); } }
    function setBusy() {   // the step is re-rendered by next() or fail(), so there is no "un-busy"
      working = true;
      main.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      var p = main.querySelector('#pzpPrimary');
      if (p) p.textContent = 'Saving\u2026';
    }
    function fail(m) {
      working = false;
      renderStep();      // restore the step with what the person typed
      showError(m || 'Something went wrong. Please try again.');
    }

    /* ---- steps ---- */
    function viewSocial() {
      var s = data.social, h = head('social') + err();
      if (s.total > 0) {
        h += '<p class="pzp-lede">Your links are saved but set to private. Contests need <strong>at least one public link</strong>. Pick the ones to show.</p>' +
          '<div class="pzp-links">' + s.existing.map(function (l) {
            return '<label class="pzp-linkrow"><input type="checkbox" class="pzp-pick" value="' + esc(l.platform) + '"><div><b>' + esc(l.label) + '</b><span>' + esc(l.value) + '</span></div></label>';
          }).join('') + '</div>' +
          '<p class="pzp-note">Public links show on your profile and your certificates. You can change this per link in Settings.</p>' +
          actions('Make public', 'social-save', true);
      } else {
        h += '<p class="pzp-lede">Contests need <strong>at least one public social link</strong>, like Instagram or Facebook. A website alone doesn\u2019t count.</p>' +
          '<div class="pzp-field"><label for="pzpPlat">Platform</label><select id="pzpPlat">' +
            s.platforms.map(function (p) { return '<option value="' + esc(p.key) + '" data-type="' + esc(p.type) + '">' + esc(p.label) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="pzp-field"><label for="pzpVal"><span id="pzpValLabel">Username</span></label>' +
            '<div class="pzp-addrow"><input type="text" id="pzpVal" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="username">' +
            '<button type="button" class="pzp-btn pzp-soft" data-act="social-add">Add</button></div></div>' +
          '<button type="button" class="pzp-link" data-act="social-mode" id="pzpMode">Use a full link instead</button>' +
          '<div class="pzp-chips" id="pzpAdded"></div>' +
          '<p class="pzp-note">New links are public on your profile and certificates. You can make any private later in Settings.</p>' +
          actions('Save and continue', 'social-save', ctx.links.length === 0);
      }
      render(h, true);
      if (s.total === 0) { ctx.linkMode = 'username'; syncPlatform(); renderAdded(); }
    }
    function syncPlatform() {
      var sel = main.querySelector('#pzpPlat'); if (!sel) return;
      var phone = sel.options[sel.selectedIndex].getAttribute('data-type') === 'phone';
      var inp = main.querySelector('#pzpVal'), lab = main.querySelector('#pzpValLabel'), tog = main.querySelector('#pzpMode');
      if (phone) { ctx.linkMode = 'username'; lab.textContent = 'Phone number'; inp.placeholder = '+880 1XXX XXXXXX'; inp.type = 'tel'; tog.style.display = 'none'; return; }
      tog.style.display = '';
      inp.type = ctx.linkMode === 'link' ? 'url' : 'text';
      lab.textContent = ctx.linkMode === 'link' ? 'Full link' : 'Username';
      inp.placeholder = ctx.linkMode === 'link' ? 'https://\u2026' : 'username';
      tog.textContent = ctx.linkMode === 'link' ? 'Use a username instead' : 'Use a full link instead';
    }
    function renderAdded() {
      var box = main.querySelector('#pzpAdded'); if (!box) return;
      box.innerHTML = ctx.links.map(function (l, i) {
        return '<span class="pzp-chip pzp-added">' + esc(l.label) + ': ' + esc(l.value) + '<button type="button" data-act="social-remove" data-i="' + i + '" aria-label="Remove ' + esc(l.label) + '">&times;</button></span>';
      }).join('');
      var p = main.querySelector('#pzpPrimary'); if (p) p.disabled = ctx.links.length === 0;
    }
    function addLink() {   // returns true if something was added (or nothing was typed)
      var sel = main.querySelector('#pzpPlat'), inp = main.querySelector('#pzpVal');
      if (!sel || !inp) return true;
      var v = inp.value.trim();
      if (!v) return true;
      var opt = sel.options[sel.selectedIndex];
      ctx.links = ctx.links.filter(function (l) { return l.platform !== sel.value; });
      ctx.links.push({ platform: sel.value, label: opt.text, value: v, mode: opt.getAttribute('data-type') === 'phone' ? 'username' : ctx.linkMode });
      inp.value = '';
      clearError(); renderAdded();
      return true;
    }
    function saveSocial() {
      var payload;
      if (data.social.total > 0) {
        var picks = [].map.call(main.querySelectorAll('.pzp-pick:checked'), function (c) { return c.value; });
        if (!picks.length) return;
        payload = { public_existing: JSON.stringify(picks) };
      } else {
        addLink();
        if (!ctx.links.length) { showError('Add at least one link to continue.'); return; }
        payload = { links: JSON.stringify(ctx.links.map(function (l) { return { platform: l.platform, value: l.value, mode: l.mode }; })) };
      }
      setBusy();
      api(o.csrf, 'save_social', payload).then(function (r) {
        if (closed) return;
        if (r && r.success) { working = false; ctx.done.social = true; next(); }
        else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    function viewAbout() {
      var a = data.about;
      render(head('about') + err() +
        '<p class="pzp-lede">A line or two about your photography. It appears on your profile.</p>' +
        '<div class="pzp-field"><label for="pzpBio">Bio <small id="pzpBioCount">0 / 700</small></label>' +
          '<textarea id="pzpBio" maxlength="700" placeholder="e.g. Street and travel photographer based in Sylhet.">' + esc(ctx.bio != null ? ctx.bio : a.bio) + '</textarea></div>' +
        '<div class="pzp-field"><label for="pzpCam">Camera <small>optional</small></label><input type="text" id="pzpCam" maxlength="100" value="' + esc(ctx.cam != null ? ctx.cam : a.camera_model) + '" placeholder="e.g. Canon EOS R6"></div>' +
        '<div class="pzp-field"><label for="pzpStyle">Photography style <small>optional</small></label><input type="text" id="pzpStyle" maxlength="100" value="' + esc(ctx.style != null ? ctx.style : a.photography_style) + '" placeholder="e.g. Documentary, natural light"></div>' +
        actions('Save and continue', 'about-save', true), true);
      refreshAbout();
    }
    function refreshAbout() {
      var bio = main.querySelector('#pzpBio'); if (!bio) return;
      var n = bio.value.trim().length;
      main.querySelector('#pzpBioCount').textContent = bio.value.length + ' / 700';
      main.querySelector('#pzpPrimary').disabled = n < (data.about.minBio || 10);
    }
    function saveAbout() {
      ctx.bio = main.querySelector('#pzpBio').value; ctx.cam = main.querySelector('#pzpCam').value; ctx.style = main.querySelector('#pzpStyle').value;
      setBusy();
      api(o.csrf, 'save_about', { bio: ctx.bio, camera_model: ctx.cam, photography_style: ctx.style }).then(function (r) {
        if (closed) return;
        if (r && r.success) { working = false; ctx.done.about = true; next(); }
        else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    function viewTags() {
      var t = data.tags, max = t.max || 8;
      render(head('tags') + err() +
        '<p class="pzp-lede">Pick up to ' + max + '. They help people find your work.</p>' +
        '<div class="pzp-chips" id="pzpTags">' + t.options.map(function (x) {
          return '<button type="button" class="pzp-chip" data-act="tag" data-tag="' + esc(x) + '" aria-pressed="' + (ctx.tags.indexOf(x) > -1) + '">' + esc(x) + '</button>';
        }).join('') + '</div>' +
        '<p class="pzp-count" id="pzpTagCount"></p>' +
        '<p class="pzp-note">Want more tags? Settings has the full list.</p>' +
        actions('Save and continue', 'tags-save', ctx.tags.length === 0), true);
      refreshTags();
    }
    function refreshTags() {
      var c = main.querySelector('#pzpTagCount'); if (!c) return;
      c.textContent = ctx.tags.length + ' / ' + (data.tags.max || 8) + ' selected';
      main.querySelector('#pzpPrimary').disabled = ctx.tags.length === 0;
    }
    function saveTags() {
      setBusy();
      api(o.csrf, 'save_tags', { tags: JSON.stringify(ctx.tags) }).then(function (r) {
        if (closed) return;
        if (r && r.success) { working = false; ctx.done.tags = true; next(); }
        else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    function viewLocation() {
      render(head('location') +
        '<p class="pzp-lede">Share your location once and your feed shows photographers, events and competitions <strong>near you</strong>. You choose what is shared, and it opens in a small window on top of this one.</p>' +
        '<p class="pzp-note">Prefer not to share? Open it and choose \u201cuse my IP address instead\u201d, or just skip.</p>' +
        '<div class="pzp-actions"><button type="button" class="pzp-btn pzp-primary" data-act="loc-open" id="pzpPrimary">Configure location</button>' +
        '<button type="button" class="pzp-btn pzp-ghost" data-act="skip">Skip for now</button></div>', true);
    }
    // The location nudge emits its result twice: once when it finishes (still open), once when it closes. We move on at the close.
    function onLocationEvent(e) {
      var a = e && e.detail && e.detail.action;
      if (ctx.steps[ctx.idx] !== 'location' || closed) return;
      if ((a === 'saved' || a === 'kept' || a === 'declined') && !window.__pzgLocationNudgeOpen) {
        ctx.done.location = true;
        setTimeout(function () { if (!closed && ctx.steps[ctx.idx] === 'location') next(); }, 250);
      }
    }
    window.addEventListener('pzg:location-nudge', onLocationEvent);

    function viewDone() {
      var miss = data.steps.filter(function (k) { return isReq(k) && !ctx.done[k]; });
      var skippedOptional = data.steps.some(function (k) { return !isReq(k) && !ctx.done[k]; });
      if (!miss.length) {
        render('<div class="pzp-badge">' + svg('check') + '</div><h2 class="pzp-title" id="pzpTitle" tabindex="-1">You\u2019re all set</h2>' +
          '<p class="pzp-lede">Your profile has everything contests ask for.' + (skippedOptional ? ' What you skipped can be added any time in <a href="' + CONFIG.settingsUrl + '">Settings</a>.' : '') + '</p>' +
          '<div class="pzp-actions"><button type="button" class="pzp-btn pzp-primary" data-act="finish">Done</button></div>', true);
      } else {
        render('<div class="pzp-badge pzp-warn">' + svg('alert') + '</div><h2 class="pzp-title" id="pzpTitle" tabindex="-1">Almost there</h2>' +
          '<p class="pzp-lede">You can finish later, but to enter contests you still need:</p>' +
          '<ul class="pzp-miss">' + miss.map(function (k) { return '<li>' + esc(STEP[k].missing.charAt(0).toUpperCase() + STEP[k].missing.slice(1)) + '</li>'; }).join('') + '</ul>' +
          '<div class="pzp-actions"><a class="pzp-btn pzp-primary" href="' + CONFIG.settingsUrl + '?section=' + STEP[miss[0]].section + '">Open Settings</a>' +
          '<button type="button" class="pzp-btn pzp-ghost" data-act="finish">Close</button></div>', true);
      }
      var allReq = !miss.length;
      if (allReq) emit('completed');
    }

    function renderStep() {
      var k = ctx.steps[ctx.idx];
      if (k === 'social') viewSocial();
      else if (k === 'about') viewAbout();
      else if (k === 'tags') viewTags();
      else viewLocation();
    }
    function next() {
      ctx.idx++;
      if (ctx.idx >= ctx.steps.length) viewDone(); else renderStep();
    }

    renderStep();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzp-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    function close(reason) {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pzg:location-nudge', onLocationEvent);
      overlay.classList.remove('pzp-in');
      document.body.classList.remove('pzp-lock');
      document.body.style.paddingRight = prevPad;
      isOpen = false;
      window.__pzgProfileSetupOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit(reason);
      if (auto) {
        recordClose(o.username);
        var w = planNext(o.username, false);
        if (w !== null) { clearTimeout(timer); timer = setTimeout(attempt, w); }
      }
    }

    function onKey(e) {
      if (window.__pzgLocationNudgeOpen) return;   // the location nudge on top owns Escape and Tab while it is open
      if (e.key === 'Escape') { e.preventDefault(); if (!working) close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay && !working) close('dismissed'); });

    card.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled || working) return;
      var act = t.getAttribute('data-act');
      if (act === 'close') close('dismissed');
      else if (act === 'finish') close('dismissed');
      else if (act === 'skip') next();
      else if (act === 'social-add') { addLink(); main.querySelector('#pzpVal').focus(); }
      else if (act === 'social-remove') { ctx.links.splice(parseInt(t.getAttribute('data-i'), 10), 1); renderAdded(); }
      else if (act === 'social-mode') { ctx.linkMode = ctx.linkMode === 'link' ? 'username' : 'link'; syncPlatform(); main.querySelector('#pzpVal').focus(); }
      else if (act === 'social-save') { clearError(); saveSocial(); }
      else if (act === 'about-save') { clearError(); saveAbout(); }
      else if (act === 'tags-save') { clearError(); saveTags(); }
      else if (act === 'tag') {
        var tag = t.getAttribute('data-tag'), i = ctx.tags.indexOf(tag), max = data.tags.max || 8;
        if (i > -1) ctx.tags.splice(i, 1);
        else if (ctx.tags.length < max) ctx.tags.push(tag);
        t.setAttribute('aria-pressed', ctx.tags.indexOf(tag) > -1);
        refreshTags();
      }
      else if (act === 'loc-open') { if (window.PZGLocationNudge) window.PZGLocationNudge.open(); else next(); }
    });
    card.addEventListener('change', function (e) {
      if (e.target.id === 'pzpPlat') syncPlatform();
      else if (e.target.classList && e.target.classList.contains('pzp-pick')) {
        main.querySelector('#pzpPrimary').disabled = !main.querySelector('.pzp-pick:checked');
      }
    });
    card.addEventListener('input', function (e) {
      if (e.target.id === 'pzpBio') refreshAbout();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'pzpVal') { e.preventDefault(); addLink(); }
    });
  }

  /* ---------------- auto loop ---------------- */
  function attempt() {
    timer = null;
    if (isOpen || busy) return;
    if (document.hidden) { onVisible(attempt); return; }              // don't burn a show on a background tab
    if (otherNudgeOpen()) { onOthersClear(attempt); return; }         // never stack on another nudge
    if (userTyping()) { timer = setTimeout(attempt, 5000); return; }  // never interrupt typing

    busy = true;
    getStatus().then(function (d) {
      if (!d || !d.loggedIn || !(d.profileSetup && d.profileSetup.pending)) { busy = false; return; }
      var w = planNext(d.username, false);                            // another tab may have shown it meanwhile
      if (w === null) { busy = false; return; }
      if (w > 1000) { busy = false; timer = setTimeout(attempt, w); return; }
      return api(d.csrfToken, 'state').then(function (r) {
        busy = false;
        if (!r || !r.success || !r.steps || !r.steps.length) return;  // finished in another tab, or a hiccup: stay quiet
        if (isOpen || otherNudgeOpen()) { timer = setTimeout(attempt, CONFIG.afterOtherMs); return; }
        openModal({ mode: 'auto', data: r, csrf: d.csrfToken, username: d.username });
      });
    }).catch(function () {
      busy = false;
      timer = setTimeout(attempt, CONFIG.statusRetryMs);
    });
  }

  function boot(tries) {
    getStatus().then(function (d) {
      if (!d || !d.loggedIn || !(d.profileSetup && d.profileSetup.pending)) return;   // no timers at all
      var w = planNext(d.username, true);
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

  window.PZGProfileSetup = {
    // On-demand (e.g. a contest page that just blocked an entry). Ignores the schedule and the counters.
    open: function (opts) {
      opts = opts || {};
      if (isOpen) return Promise.resolve();
      return getStatus().then(function (d) {
        if (!d || !d.loggedIn) { window.location.href = '/auth/login'; return; }
        return api(d.csrfToken, 'state').then(function (r) {
          if (!r || !r.success || !r.steps || !r.steps.length) return;
          openModal({ mode: 'manual', data: r, csrf: d.csrfToken, username: d.username, reason: opts.reason || '' });
        });
      }).catch(function () {
        window.alert('We couldn\u2019t reach the server. Please check your connection and try again.');
      });
    },
    isActive: isActive,
    reset: function () { MEM = null; try { window.localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
