/**
 * location-nudge.js  (PhotoZone Graphy)  "Configure your PhotoZone profile"
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/location-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/location-nudge.js" defer></script>
 * Include site-wide (next to support-nudge.js) AND on /user/settings.
 *
 * It only renders UI. Every rule (country is fixed, GPS in another country is
 * refused, rounding, rate limits, CSRF) is enforced by /auth/location-ajax.php.
 *
 * TWO MODES
 *   auto    Logged-in visitors whose status.php says locationPrompt:true.
 *           - 1st: 6s after page load (so right after login / signup)
 *           - "Not now" -> again after 24h, then after 7 days, then never
 *             (Settings always works). Counters live in localStorage per user.
 *           - Saving, or "use my IP address", stops it via the server.
 *           - On phones it is a small floating card: no dimming, no scroll
 *             lock, the page behind stays usable.
 *   manual  PZGLocationNudge.open()  (the Settings button). Never timed.
 *
 * PLAYS NICE WITH THE OTHER NUDGES
 *   - Waits while the support nudge is open (or the login nudge), tab hidden,
 *     or the visitor is typing. Never opens on /auth, /checkout, /buy-package,
 *     /membership, /legal, /admin or /user/settings (auto mode).
 *   - While open it carries the .pzg-nudge-overlay class and sets
 *     body.pzg-nudge-lock, which support-nudge.js already checks, so the
 *     support nudge waits for this one without any change to that file.
 *
 * EVENTS   window 'pzg:location-nudge' -> detail.action:
 *          shown | saved | kept | declined | dismissed  (+ city/country on saved)
 *
 * CONSOLE  PZGLocationNudge.open()   open it now
 *          PZGLocationNudge.reset()  clear stored counters
 */
(function () {
  'use strict';

  if (window.__pzgLocationNudgeLoaded) return;
  window.__pzgLocationNudgeLoaded = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    statusUrl: '/auth/status.php',
    apiUrl: '/auth/location-ajax.php',
    termsUrl: '/legal/terms',
    privacyUrl: '/legal/privacy-policy',
    supportEmail: 'info@photozonegraphy.com',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp',

    EXCLUDE: /^\/(auth|checkout|buy-package|membership|legal|admin|user\/settings)(\/|$)/i,

    storageKey: 'pzg_location_nudge_v1',
    firstDelayMs: 6000,
    dismissDelaysMs: [24 * 60 * 60 * 1000, 7 * 24 * 60 * 60 * 1000], // 3 shows in total
    minPageDelayMs: 8000,
    maxTimerMs: 30 * 60 * 1000,
    afterOtherMs: 8000,
    statusRetryMs: 30000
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
  // ms until the next show, or null for "not now"
  function planNext(u, onLoad) {
    var s = readState(u), now = Date.now(), d = CONFIG.dismissDelaysMs, w;
    if (s.n > d.length) return null;
    if (s.n === 0) return onLoad ? CONFIG.firstDelayMs : 0;
    w = Math.min(s.last + d[s.n - 1] - now, d[s.n - 1]);   // guards against a wrong clock
    w = Math.max(w, onLoad ? CONFIG.minPageDelayMs : 0);
    return w > CONFIG.maxTimerMs ? null : w;
  }
  function recordShow(u) { var s = readState(u); s.n += 1; s.last = Date.now(); writeState(s); }
  function recordClose(u) { var s = readState(u); s.last = Date.now(); writeState(s); }

  /* ---------------- environment ---------------- */
  function otherNudgeOpen() {
    return !!window.__pzgSupportNudgeOpen || !!window.__pzgLoginNudgeOpen ||
      !!document.querySelector('.pzs-overlay, .pzg-nudge-overlay:not(.pzc-overlay)');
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
  function api(ctx, action, data) {
    var fd = new FormData();
    fd.append('action', action);
    fd.append('csrf_token', ctx.csrf || '');
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    return fetch(CONFIG.apiUrl, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return { success: false, code: 'bad_response', error: 'Unexpected server response.' }; });
      });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzc-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzc-overlay *,.pzc-overlay *::before,.pzc-overlay *::after{box-sizing:border-box;}
.pzc-overlay.pzc-in{opacity:1;}
.pzc-card{position:relative;display:grid;grid-template-columns:280px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:840px;
  max-height:min(92vh,690px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.35);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzc-overlay.pzc-in .pzc-card{transform:none;opacity:1;}

.pzc-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzc-close:hover{background:#e6ebf3;color:#121620;}
.pzc-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}

.pzc-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:24px;
  background:#dfe7f3 url(__IMG__) center top/cover no-repeat;border-right:1px solid #e3e9f3;}
.pzc-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(10,16,30,.18) 0%,rgba(10,16,30,0) 35%,rgba(10,16,30,.78) 100%);}
.pzc-logo{position:relative;z-index:2;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.18);}
.pzc-perks{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.5);}
.pzc-perks p{margin:0 0 10px;font-size:14px;font-weight:700;}
.pzc-perks ul{margin:0;padding:0;list-style:none;display:grid;gap:8px;}
.pzc-perks li{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.45;font-weight:600;}
.pzc-perks svg{flex:none;width:15px;height:15px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

.pzc-body{position:relative;min-height:0;padding:34px 38px 24px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;}
.pzc-title{margin:0 40px 8px 0;font-size:25px;line-height:1.18;font-weight:800;letter-spacing:-.025em;color:#0f1420;}
.pzc-lede{margin:0 0 16px;font-size:14px;line-height:1.6;color:#4b5667;}
.pzc-lede strong{color:#121620;}

.pzc-steps{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:9px;counter-reset:s;}
.pzc-steps li{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.5;color:#4b5667;counter-increment:s;}
.pzc-steps li::before{content:counter(s);flex:none;width:20px;height:20px;border-radius:50%;background:#eaf0fb;color:#2855a0;font-size:11px;font-weight:800;display:grid;place-items:center;margin-top:1px;}
.pzc-note{margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:12.5px;line-height:1.5;color:#4b5667;}

.pzc-promise{display:flex;gap:11px;margin:0 0 14px;padding:13px 14px;border-radius:14px;background:#f1f7f3;border:1px solid #d9eadf;}
.pzc-promise>svg{flex:none;width:20px;height:20px;margin-top:1px;fill:none;stroke:#1f7a4d;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.pzc-promise b{display:block;margin-bottom:5px;font-size:13px;color:#14402b;}
.pzc-promise ul{margin:0;padding:0;list-style:none;display:grid;gap:4px;}
.pzc-promise li{font-size:12.5px;line-height:1.5;color:#2c5a43;padding-left:14px;position:relative;}
.pzc-promise li::before{content:"";position:absolute;left:2px;top:7px;width:5px;height:5px;border-radius:50%;background:#1f7a4d;}

.pzc-more{margin:0 0 14px;border:1px solid #e5eaf2;border-radius:12px;background:#fff;}
.pzc-more>summary{cursor:pointer;list-style:none;padding:11px 13px;font-size:12.5px;font-weight:700;color:#121620;display:flex;justify-content:space-between;align-items:center;}
.pzc-more>summary::-webkit-details-marker{display:none;}
.pzc-more>summary::after{content:"+";font-size:16px;line-height:1;color:#7a8494;}
.pzc-more[open]>summary::after{content:"\\2212";}
.pzc-more-inner{padding:0 13px 12px;}
.pzc-more-inner .pzc-steps,.pzc-more-inner .pzc-note{margin-bottom:10px;}
.pzc-store{margin:0;padding:0;list-style:none;display:grid;gap:5px;}
.pzc-store li{font-size:12px;line-height:1.5;color:#5d6878;padding-left:14px;position:relative;}
.pzc-store li::before{content:"";position:absolute;left:2px;top:7px;width:4px;height:4px;border-radius:50%;background:#9aa4b4;}
.pzc-h{margin:0 0 7px;font-size:12px;font-weight:800;color:#121620;letter-spacing:.01em;}

.pzc-actions{display:flex;align-items:center;gap:10px;}
.pzc-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 20px;cursor:pointer;text-decoration:none;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzc-primary{flex:1;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzc-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzc-primary:disabled{opacity:.5;cursor:default;box-shadow:none;}
.pzc-ghost{background:transparent;color:#566072;padding:13px 16px;}
.pzc-ghost:hover:not(:disabled){background:#f1f4f9;color:#121620;}
.pzc-link{display:block;margin:12px auto 0;padding:4px 6px;border:0;background:none;cursor:pointer;font:600 12.5px/1.4 "Manrope",system-ui,sans-serif;color:#566072;text-decoration:underline;text-underline-offset:2px;}
.pzc-link:hover{color:#121620;}
.pzc-fine{margin:12px 0 0;padding-top:12px;border-top:1px solid #edf0f5;font-size:11.5px;line-height:1.6;color:#7a8494;}
.pzc-fine a,.pzc-body a.pzc-a{color:#2855a0;text-decoration:underline;text-underline-offset:2px;}

.pzc-spin{width:34px;height:34px;border-radius:50%;border:3px solid #dfe6f2;border-top-color:#2855a0;animation:pzc-spin .8s linear infinite;margin:6px 0 16px;}
@keyframes pzc-spin{to{transform:rotate(360deg);}}

.pzc-place{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:14px 16px;border-radius:14px;background:#f7f9fc;border:1px solid #e5eaf2;}
.pzc-place-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#eaf0fb;color:#2855a0;display:grid;place-items:center;}
.pzc-place-ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.pzc-place b{display:block;font-size:16px;font-weight:800;color:#0f1420;}
.pzc-place small{display:block;margin-top:1px;font-size:12.5px;color:#6b7686;}

.pzc-choices{display:grid;gap:10px;margin:0 0 16px;}
.pzc-choice{position:relative;display:block;cursor:pointer;}
.pzc-choice input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer;}
.pzc-choice-body{display:block;padding:13px 15px;border:1.5px solid #d9dfe9;border-radius:14px;background:#fff;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease;}
.pzc-choice-body b{display:block;font-size:14px;font-weight:800;color:#0f1420;}
.pzc-choice-body small{display:block;margin-top:2px;font-size:12.5px;color:#6b7686;}
.pzc-choice:hover .pzc-choice-body{border-color:#b8c4d8;}
.pzc-choice input:checked+.pzc-choice-body{border-color:#2855a0;background:#eef3fb;box-shadow:0 0 0 3px rgba(40,85,160,.12);}
.pzc-choice input:focus-visible+.pzc-choice-body{outline:2px solid #2855a0;outline-offset:2px;}

.pzc-badge{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;margin:2px 0 14px;background:#def3e6;color:#1d6b43;}
.pzc-badge.pzc-warn{background:#fdf0dc;color:#9a6412;}
.pzc-badge svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pzc-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzc-lock{overflow:hidden;}

@media (max-width:860px){
  .pzc-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:520px;overflow-y:auto;overscroll-behavior:contain;}
  .pzc-visual{display:none;}
  .pzc-body{padding:26px 24px calc(20px + env(safe-area-inset-bottom));overflow:visible;}
}
/* Phones: a small bottom sheet. */
@media (max-width:560px){
  .pzc-overlay{align-items:flex-end;padding:0;}
  .pzc-card{max-width:none;max-height:72vh;border-radius:20px 20px 0 0;transform:translateY(100%);}
  .pzc-body{padding:18px 18px calc(14px + env(safe-area-inset-bottom));}
  .pzc-close{top:10px;right:10px;width:30px;height:30px;}
  .pzc-title{font-size:18px;margin:0 36px 6px 0;}
  .pzc-lede{font-size:13px;line-height:1.5;margin-bottom:12px;}
  .pzc-promise{padding:11px 12px;margin-bottom:10px;}
  .pzc-btn{padding:12px 16px;font-size:13.5px;}
  .pzc-fine{margin-top:10px;padding-top:10px;font-size:11px;}
  .pzc-place{padding:11px 12px;}
  /* Auto mode on a phone: floating card, nothing dimmed, page stays usable. */
  .pzc-overlay.pzc-float{padding:10px 10px calc(10px + env(safe-area-inset-bottom));background:transparent;
    -webkit-backdrop-filter:none;backdrop-filter:none;pointer-events:none;}
  .pzc-overlay.pzc-float .pzc-card{pointer-events:auto;border-radius:18px;max-height:62vh;
    box-shadow:0 0 0 1px rgba(18,22,32,.08),0 18px 44px -12px rgba(18,28,50,.45);}
}
@media (prefers-reduced-motion:reduce){.pzc-overlay,.pzc-card{transition:none !important;}.pzc-spin{animation-duration:1.6s;}}
`.replace('__IMG__', CONFIG.imageUrl);

  function injectAssets() {
    if (!document.getElementById('pzc-styles')) {
      var st = document.createElement('style');
      st.id = 'pzc-styles';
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

  /* ---------------- markup ---------------- */
  var ICONS = {
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>'
  };
  function svg(name, size) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '>' + ICONS[name] + '</svg>';
  }
  function title(t) { return '<h2 class="pzc-title" id="pzcTitle" tabindex="-1">' + t + '</h2>'; }

  function viewIntro(ctx) {
    var steps =
      '<ul class="pzc-steps">' +
        '<li>Press <strong>Continue</strong>. Your browser asks for permission, and you choose Allow or Block.</li>' +
        '<li>We match your position to the nearest city, on our own servers.</li>' +
        '<li>If it differs from the city saved on your profile, <strong>you decide</strong> whether to keep the old one or switch.</li>' +
      '</ul>' +
      '<p class="pzc-note">Your <strong>country can\u2019t be changed</strong> here; it comes from your account. Only your city can be updated, and only to a city we actually detect.</p>';
    var store =
      '<p class="pzc-h">Exactly what we store</p>' +
      '<ul class="pzc-store">' +
        '<li>Your city and country, and the nearest-city record we matched.</li>' +
        '<li>Approximate coordinates, rounded to about 1 km, plus the accuracy your browser reported.</li>' +
        '<li>When you agreed, and which version of this notice you agreed to.</li>' +
        '<li>Your previous city, if you change it.</li>' +
        '<li>We don\u2019t keep a history of positions and never track you in the background. We read your location once, when you press Continue.</li>' +
        '<li>Your browser decides how it finds your position (GPS, Wi-Fi, etc.). That part happens in your browser, not through us.</li>' +
        '<li>You can remove your saved location at any time in Settings.</li>' +
      '</ul>';
    var details = ctx.compact
      ? '<details class="pzc-more"><summary>How it works and what we store</summary><div class="pzc-more-inner">' + steps + store + '</div></details>'
      : steps + '<div class="pzc-more" style="padding:12px 13px;">' + store + '</div>';

    return title('Configure your PhotoZone profile') +
      '<p class="pzc-lede">Share your current location once and we\u2019ll tune your feed with photographers, events and competitions <strong>near you</strong>.</p>' +
      '<div class="pzc-promise">' + svg('shield') + '<div><b>Your location, handled with care</b><ul>' +
        '<li>Used only to build a better feed for you.</li>' +
        '<li>Seen only by the administration team and trusted team members.</li>' +
        '<li>Never shared with any partners.</li>' +
        '<li>Prefer not to share? Your feed will simply use your IP address instead.</li>' +
      '</ul></div></div>' +
      details +
      '<div class="pzc-actions">' +
        '<button type="button" class="pzc-btn pzc-primary" data-act="continue">Continue</button>' +
        '<button type="button" class="pzc-btn pzc-ghost" data-act="later">' + (ctx.mode === 'manual' ? 'Cancel' : 'Not now') + '</button>' +
      '</div>' +
      '<button type="button" class="pzc-link" data-act="ip">I don\u2019t want to share. Use my IP address instead.</button>' +
      '<p class="pzc-fine">By continuing you agree to our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and ' +
        '<a href="' + CONFIG.privacyUrl + '" target="_blank" rel="noopener">Privacy Policy</a>. You can change your choice any time in Settings, under Privacy &amp; display.</p>';
  }

  function viewDetecting() {
    return title('Waiting for your browser\u2026') +
      '<div class="pzc-spin" aria-hidden="true"></div>' +
      '<p class="pzc-lede">Choose <strong>Allow</strong> when your browser asks to use your location. If nothing appears, check the address bar for a location icon.</p>' +
      '<div class="pzc-actions"><button type="button" class="pzc-btn pzc-ghost" data-act="cancel">Cancel</button></div>';
  }

  function placeCard(city, country, label) {
    return '<div class="pzc-place"><span class="pzc-place-ic">' + svg('pin') + '</span><div><b>' + esc(city) + '</b><small>' +
      esc(country) + (label ? ' \u00b7 ' + esc(label) : '') + '</small></div></div>';
  }

  function viewResult(ctx) {
    var d = ctx.detected, c = ctx.current;
    if (ctx.state === 'first') {
      return title('Is this where you are?') + placeCard(d.city, d.country) +
        '<p class="pzc-lede">We\u2019ll save this city to your profile and use it to personalise your feed.</p>' +
        '<div class="pzc-actions">' +
          '<button type="button" class="pzc-btn pzc-primary" data-act="confirm" data-choice="update">Yes, save it</button>' +
          '<button type="button" class="pzc-btn pzc-ghost" data-act="cancel">That\u2019s not right</button>' +
        '</div>' +
        '<p class="pzc-fine">Wrong city? A VPN or switched-off precise location can throw it off. Nothing has been saved yet.</p>';
    }
    if (ctx.state === 'same') {
      return title('You\u2019re already set up') + placeCard(d.city, d.country, 'matches your profile') +
        '<p class="pzc-lede">Your saved city matches where you are now. Refresh your saved location so recommendations stay accurate?</p>' +
        '<div class="pzc-actions">' +
          '<button type="button" class="pzc-btn pzc-primary" data-act="confirm" data-choice="update">Refresh location</button>' +
          '<button type="button" class="pzc-btn pzc-ghost" data-act="cancel">Close</button>' +
        '</div>';
    }
    return title('Your location has changed') +
      '<p class="pzc-lede">Your profile says <strong>' + esc(c.city) + '</strong>, but you appear to be in <strong>' + esc(d.city) + '</strong> right now. Which should we use?</p>' +
      '<div class="pzc-choices" role="radiogroup" aria-label="Choose your city">' +
        '<label class="pzc-choice"><input type="radio" name="pzcChoice" value="keep"><span class="pzc-choice-body"><b>Keep ' + esc(c.city) + '</b><small>Your saved city, nothing changes</small></span></label>' +
        '<label class="pzc-choice"><input type="radio" name="pzcChoice" value="update"><span class="pzc-choice-body"><b>Update to ' + esc(d.city) + '</b><small>Detected just now in ' + esc(d.country) + '</small></span></label>' +
      '</div>' +
      '<div class="pzc-actions">' +
        '<button type="button" class="pzc-btn pzc-primary" data-act="confirm" id="pzcConfirm" disabled>Confirm</button>' +
        '<button type="button" class="pzc-btn pzc-ghost" data-act="cancel">Cancel</button>' +
      '</div>' +
      '<p class="pzc-fine">Your country stays <strong>' + esc(d.country) + '</strong>; only the city can change.</p>';
  }

  function viewMismatch(r) {
    var dc = (r.detected && r.detected.country) || 'another country';
    var cc = (r.current && r.current.country) || 'your account country';
    return '<div class="pzc-badge pzc-warn">' + svg('alert') + '</div>' + title('Your device is in a different country') +
      '<p class="pzc-lede">Your account country is <strong>' + esc(cc) + '</strong>, but your device appears to be in <strong>' + esc(dc) + '</strong>. ' +
      'Country can\u2019t be changed here, so we haven\u2019t saved anything and your feed keeps using your IP address.</p>' +
      '<p class="pzc-lede">If your account country is wrong, email <a class="pzc-a" href="mailto:' + CONFIG.supportEmail + '">' + CONFIG.supportEmail + '</a>.</p>' +
      '<div class="pzc-actions"><button type="button" class="pzc-btn pzc-primary" data-act="cancel">Close</button></div>';
  }

  function viewDenied() {
    return '<div class="pzc-badge pzc-warn">' + svg('alert') + '</div>' + title('Location is blocked') +
      '<p class="pzc-lede">Your browser isn\u2019t letting this site see your location. To fix it, open the site settings from the icon in the address bar, set <strong>Location</strong> to Allow, then try again.</p>' +
      '<div class="pzc-actions">' +
        '<button type="button" class="pzc-btn pzc-primary" data-act="retry">Try again</button>' +
        '<button type="button" class="pzc-btn pzc-ghost" data-act="cancel">Close</button>' +
      '</div>' +
      '<button type="button" class="pzc-link" data-act="ip">Use my IP address instead</button>';
  }

  function viewUnsupported() {
    return '<div class="pzc-badge pzc-warn">' + svg('alert') + '</div>' + title('Location isn\u2019t available here') +
      '<p class="pzc-lede">This browser or device can\u2019t share its location. Your feed will use your IP address instead. You can try again from another device any time.</p>' +
      '<div class="pzc-actions"><button type="button" class="pzc-btn pzc-primary" data-act="cancel">Close</button></div>';
  }

  function viewError(msg, retry) {
    return '<div class="pzc-badge pzc-warn">' + svg('alert') + '</div>' + title('We couldn\u2019t finish that') +
      '<p class="pzc-lede">' + esc(msg) + '</p>' +
      '<div class="pzc-actions">' +
        (retry ? '<button type="button" class="pzc-btn pzc-primary" data-act="retry">Try again</button>' : '') +
        '<button type="button" class="pzc-btn ' + (retry ? 'pzc-ghost' : 'pzc-primary') + '" data-act="cancel">Close</button>' +
      '</div>';
  }

  function viewDone(kind, city) {
    var head, text;
    if (kind === 'saved') { head = 'All set'; text = 'Your feed will now use <strong>' + esc(city) + '</strong>. You can change this any time in Settings.'; }
    else if (kind === 'kept') { head = 'No changes made'; text = 'We kept your saved city' + (city ? ', <strong>' + esc(city) + '</strong>' : '') + '. We\u2019ll leave you alone for a while.'; }
    else { head = 'Okay, no problem'; text = 'Your feed will use your IP address instead. You can configure your location any time in Settings.'; }
    return '<div class="pzc-badge">' + svg('check') + '</div>' + title(head) +
      '<p class="pzc-lede">' + text + '</p>' +
      '<div class="pzc-actions"><button type="button" class="pzc-btn pzc-primary" data-act="done">Done</button></div>';
  }

  /* ---------------- show / close ---------------- */
  var isOpen = false, timer = null, busy = false;

  function emit(action, extra) {
    try {
      var detail = { action: action };
      if (extra) Object.keys(extra).forEach(function (k) { detail[k] = extra[k]; });
      window.dispatchEvent(new CustomEvent('pzg:location-nudge', { detail: detail }));
    } catch (e) { /* old browsers */ }
  }

  function openModal(o) {
    if (isOpen) return;
    injectAssets();

    var auto = o.mode === 'auto';
    var compact = !!(window.matchMedia && window.matchMedia('(max-width:560px)').matches);
    var floating = auto && compact;           // phones + timed: small card, page stays usable
    var ctx = { mode: o.mode, compact: compact, csrf: o.csrf, state: null, detected: null, current: null, finished: null };

    var wrap = document.createElement('div');
    wrap.innerHTML =
'<div class="pzc-overlay pzg-nudge-overlay' + (floating ? ' pzc-float' : '') + '" role="presentation">' +
  '<div class="pzc-card" role="dialog" aria-modal="' + (floating ? 'false' : 'true') + '" aria-labelledby="pzcTitle" tabindex="-1">' +
    '<button type="button" class="pzc-close" data-act="close" aria-label="Close">' + svg('x', 15) + '</button>' +
    '<aside class="pzc-visual" aria-hidden="true">' +
      '<img class="pzc-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<div class="pzc-perks"><p>A feed that fits you</p><ul>' +
        '<li>' + svg('check') + '<span>Photographers and galleries near you</span></li>' +
        '<li>' + svg('check') + '<span>Local events and competitions</span></li>' +
        '<li>' + svg('check') + '<span>Better matches than an IP guess</span></li>' +
      '</ul></div>' +
    '</aside>' +
    '<div class="pzc-body"><div class="pzc-main" aria-live="polite"></div></div>' +
  '</div>' +
'</div>';
    var overlay = wrap.firstChild;
    var card = overlay.querySelector('.pzc-card');
    var body = overlay.querySelector('.pzc-body');
    var main = overlay.querySelector('.pzc-main');
    var logo = overlay.querySelector('.pzc-logo');
    if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });

    var prevFocus = document.activeElement;
    var locked = !floating;
    var prevPad = document.body.style.paddingRight;
    if (locked) {
      var scrollbar = window.innerWidth - document.documentElement.clientWidth;
      document.body.classList.add('pzc-lock', 'pzg-nudge-lock');   // pzg-nudge-lock: support-nudge.js waits on it
      if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';
    }
    document.body.appendChild(overlay);

    isOpen = true;
    window.__pzgLocationNudgeOpen = true;
    if (auto) recordShow(o.username);
    emit('shown', { mode: o.mode });

    var closed = false, working = false;

    function render(html, focusTitle) {
      main.innerHTML = html;
      body.scrollTop = 0;
      if (focusTitle) {
        var h = main.querySelector('#pzcTitle');
        if (h) { try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      }
    }
    render(viewIntro(ctx), false);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzc-in');
        // A floating (non-blocking) card never steals focus from the page.
        if (!floating) { try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }
      });
    });

    function close(reason) {
      if (closed) return;
      closed = true;
      reason = ctx.finished || reason;
      document.removeEventListener('keydown', onKey, true);
      overlay.classList.remove('pzc-in');
      if (locked) {
        document.body.classList.remove('pzc-lock', 'pzg-nudge-lock');
        document.body.style.paddingRight = prevPad;
      }
      isOpen = false;
      window.__pzgLocationNudgeOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      if (locked) { try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      emit(reason);
      if (auto && reason === 'dismissed') {
        recordClose(o.username);
        var w = planNext(o.username, false);
        if (w !== null) { clearTimeout(timer); timer = setTimeout(attempt, w); }
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab' || floating) return;
      var f = card.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),summary');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    if (!floating) overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close('dismissed'); });

    function lockButtons() {
      main.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    }

    function handleDetect(r) {
      if (r && r.success) {
        ctx.state = r.state; ctx.detected = r.detected; ctx.current = r.current;
        render(viewResult(ctx), true);
        return;
      }
      var code = r && r.code;
      if (code === 'country_mismatch') render(viewMismatch(r), true);
      else if (code === 'no_city') render(viewError('We couldn\u2019t match your position to a city. Nothing has been saved.', false), true);
      else if (code === 'imprecise') render(viewError('Your device could only give a very rough location. Try again with Wi-Fi or GPS switched on, or from your phone.', true), true);
      else if (code === 'rate' || code === 'csrf' || code === 'auth') render(viewError((r && r.error) || 'Please try again later.', false), true);
      else render(viewError((r && r.error) || 'Something went wrong. Please try again.', true), true);
    }

    function startDetect() {
      if (working) return;
      if (!navigator.geolocation) { render(viewUnsupported(), true); return; }
      working = true;
      render(viewDetecting(), true);
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (closed) return;
        var c = pos.coords;
        // Round before it leaves the browser; the server rounds again and never trusts this.
        api(ctx, 'detect', {
          lat: (Math.round(c.latitude * 100) / 100).toFixed(2),
          lng: (Math.round(c.longitude * 100) / 100).toFixed(2),
          accuracy: Math.round(c.accuracy || 0)
        }).then(function (r) {
          if (closed) return;
          working = false; handleDetect(r);
        }).catch(function () {
          if (closed) return;
          working = false;
          render(viewError('Network error. Please check your connection and try again.', true), true);
        });
      }, function (err) {
        if (closed) return;
        working = false;
        if (err && err.code === 1) render(viewDenied(), true);
        else if (err && err.code === 3) render(viewError('Your browser took too long to find your location. Please try again.', true), true);
        else render(viewError('We couldn\u2019t work out your location right now. Please try again in a moment.', true), true);
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    }

    function confirmFlow(choice) {
      if (working || (choice !== 'update' && choice !== 'keep')) return;
      working = true; lockButtons();
      api(ctx, 'confirm', { choice: choice }).then(function (r) {
        if (closed) return;
        working = false;
        if (r && r.success) {
          ctx.finished = choice === 'update' ? 'saved' : 'kept';
          render(viewDone(ctx.finished, r.city || (ctx.current && ctx.current.city) || ''), true);
          emit(ctx.finished, { city: r.city || null, country: r.country || null });
        } else {
          var retry = !(r && (r.code === 'rate' || r.code === 'auth' || r.code === 'csrf'));
          render(viewError((r && r.error) || 'Something went wrong. Please try again.', retry), true);
        }
      }).catch(function () {
        if (closed) return;
        working = false;
        render(viewError('Network error. Please check your connection and try again.', true), true);
      });
    }

    function declineFlow() {
      if (working) return;
      working = true; lockButtons();
      api(ctx, 'decline', {}).then(function (r) {
        if (closed) return;
        working = false;
        if (r && r.success) {
          ctx.finished = 'declined';
          render(viewDone('declined'), true);
          emit('declined');
        } else {
          render(viewError((r && r.error) || 'Something went wrong. Please try again.', false), true);
        }
      }).catch(function () {
        if (closed) return;
        working = false;
        render(viewError('Network error. Please check your connection and try again.', true), true);
      });
    }

    card.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled) return;
      var act = t.getAttribute('data-act');
      if (act === 'continue' || act === 'retry') startDetect();
      else if (act === 'confirm') confirmFlow(t.getAttribute('data-choice') || ctx.choice);
      else if (act === 'ip') declineFlow();
      else if (act === 'done') close('dismissed');   // close() swaps in ctx.finished
      else close('dismissed');                       // later / cancel / close
    });
    card.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'pzcChoice') {
        ctx.choice = e.target.value;
        var b = main.querySelector('#pzcConfirm');
        if (b) b.disabled = false;
      }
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
      busy = false;
      if (!d || !d.loggedIn || d.locationPrompt !== true) return;     // done, snoozed, or unknown: stay quiet
      var w = planNext(d.username, false);                            // another tab may have shown it meanwhile
      if (w === null) return;
      if (w > 1000) { timer = setTimeout(attempt, w); return; }
      openModal({ mode: 'auto', csrf: d.csrfToken, username: d.username });
    }).catch(function () {
      busy = false;
      timer = setTimeout(attempt, CONFIG.statusRetryMs);
    });
  }

  function boot(tries) {
    getStatus().then(function (d) {
      if (!d || !d.loggedIn || d.locationPrompt !== true) return;     // no timers at all
      var w = planNext(d.username, true);
      if (w === null) return;
      timer = setTimeout(attempt, w);
    }).catch(function () {
      if (tries < 2) setTimeout(function () { boot(tries + 1); }, CONFIG.statusRetryMs);
    });
  }

  function init() {
    if (CONFIG.EXCLUDE.test(window.location.pathname)) return;        // Settings is button-only
    if (!navigator.geolocation) return;                               // nothing to offer
    boot(0);
  }

  window.PZGLocationNudge = {
    open: function () {
      if (isOpen) return Promise.resolve();
      return getStatus().then(function (d) {
        if (!d || !d.loggedIn) { window.location.href = '/auth/login'; return; }
        openModal({ mode: 'manual', csrf: d.csrfToken, username: d.username });
      }).catch(function () {
        window.alert('We couldn\u2019t reach the server. Please check your connection and try again.');
      });
    },
    reset: function () { MEM = null; try { window.localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
