/**
 * login-nudge.js  (PhotoZone Graphy)
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/login-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/login-nudge.js" defer></script>
 *
 * Same visual language as support-nudge.js: photo panel on the left, content on the
 * right, bottom sheet on phones. Auth logic is unchanged: it only renders UI and
 * calls /auth/status.php and /auth/login-ajax.php, which own every security check.
 *
 * WHEN IT SHOWS (logged-out visitors only)
 *   - 1st: 4s after page load
 *   - 2nd: 90s after they close the 1st
 *   - 3rd: 5 min after they close the 2nd
 *   - then quiet for 4 hours (the round restarts after that)
 *   - counters live in localStorage, so the sequence carries across pages
 *     instead of restarting on every page view like the old version did
 *   - clicking Google / Discord / Create account / Forgot password counts as
 *     "engaged": the round ends and it stays quiet for 6 hours
 *
 * SMART BITS
 *   - login state is re-checked via status.php before every show
 *   - waits while the tab is hidden, while the visitor is typing elsewhere on the page,
 *     and while the support nudge is open (then a few seconds more)
 *   - never on /auth, /checkout, /buy-package, /legal, /admin
 *
 * TEST IN THE CONSOLE
 *   PZGLoginNudge.show()    preview (does not touch the counters)
 *   PZGLoginNudge.reset()   clear the stored counters
 */
(function () {
    'use strict';

    if (window.__pzgLoginNudgeLoaded) return;
    window.__pzgLoginNudgeLoaded = true;
    if (window.top !== window.self) return;

    var CONFIG = {
        statusUrl: '/auth/status.php',
        loginUrl: '/auth/login-ajax.php',
        turnstileSiteKey: '0x4AAAAAADg1dCf83RkzHevX',
        signupUrl: '/auth/signup',
        forgotUrl: '/auth/forgot-password',
        termsUrl: '/legal/terms',
        privacyUrl: '/legal/privacy-policy',
        logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
        imageUrl: 'https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp',

        EXCLUDE: /^\/(auth|checkout|buy-package|legal|admin)(\/|$)/i,

        storageKey: 'pzg_login_nudge_v1',
        delaysMs: [4000, 90000, 300000],
        cooldownMs: 4 * 60 * 60 * 1000,
        engagedCooldownMs: 6 * 60 * 60 * 1000,
        minPageDelayMs: 8000,
        afterSupportMs: 8000,
        statusRetryMs: 30000
    };

    /* ---------------- state ---------------- */
    var MEM = null;
    function fresh() { return { v: 1, n: 0, last: 0, cd: 0 }; }
    function readState() {
        try {
            var raw = window.localStorage.getItem(CONFIG.storageKey);
            if (raw) { var s = JSON.parse(raw); if (s && s.v === 1) { MEM = s; return s; } }
        } catch (e) { if (MEM) return MEM; }
        return MEM || fresh();
    }
    function writeState(s) {
        MEM = s;
        try { window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(s)); } catch (e) { /* private mode */ }
    }

    // ms until the next show, or null for "not now"
    function planNext(onLoad) {
        var s = readState(), now = Date.now(), d = CONFIG.delaysMs, w;
        if (s.cd && now < s.cd) return null;
        if (s.cd && now >= s.cd) { s.n = 0; s.cd = 0; s.last = 0; writeState(s); }
        if (s.n >= d.length) return null;
        if (s.n === 0) return onLoad ? d[0] : 0;
        w = Math.min(s.last + d[s.n] - now, d[s.n]);
        return Math.max(w, onLoad ? CONFIG.minPageDelayMs : 0);
    }
    function recordShow() {
        var s = readState(), now = Date.now();
        s.n += 1; s.last = now;
        if (s.n >= CONFIG.delaysMs.length) s.cd = now + CONFIG.cooldownMs;
        writeState(s);
    }
    function recordClose() { var s = readState(); s.last = Date.now(); writeState(s); }
    function recordEngaged() {
        var s = readState(), now = Date.now();
        s.n = CONFIG.delaysMs.length; s.last = now; s.cd = now + CONFIG.engagedCooldownMs;
        writeState(s);
    }

    /* ---------------- environment ---------------- */
    function supportOpen() {
        return !!window.__pzgSupportNudgeOpen || !!document.querySelector('.pzs-overlay');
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
            setTimeout(cb, 1000);
        }
        document.addEventListener('visibilitychange', h);
    }
    function onSupportClear(cb) {
        var iv = setInterval(function () {
            if (!supportOpen()) { clearInterval(iv); setTimeout(cb, CONFIG.afterSupportMs); }
        }, 1000);
    }
    function getStatus() {
        return fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' })
            .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
    }

    /* ---------------- styles ---------------- */
    var CSS = `
.pzg-nudge-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzg-nudge-overlay *,.pzg-nudge-overlay *::before,.pzg-nudge-overlay *::after{box-sizing:border-box;}
.pzg-nudge-overlay.pzl-in{opacity:1;}
.pzl-card{position:relative;display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:840px;
  max-height:min(92vh,700px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.35);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzg-nudge-overlay.pzl-in .pzl-card{transform:none;opacity:1;}

.pzl-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-close:hover{background:#e6ebf3;color:#121620;}

.pzl-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:24px;
  background:#dfe7f3 url(__IMG__) center top/cover no-repeat;border-right:1px solid #e3e9f3;}
.pzl-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(10,16,30,.18) 0%,rgba(10,16,30,0) 35%,rgba(10,16,30,.78) 100%);}
.pzl-logo{position:relative;z-index:2;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.18);}
.pzl-perks{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.5);}
.pzl-perks p{margin:0 0 10px;font-size:14px;font-weight:700;}
.pzl-perks ul{margin:0;padding:0;list-style:none;display:grid;gap:8px;}
.pzl-perks li{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.45;font-weight:600;}
.pzl-perks svg{flex:none;width:15px;height:15px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

.pzl-body{position:relative;min-height:0;padding:34px 38px 24px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;}
.pzl-title{margin:0 40px 6px 0;font-size:26px;line-height:1.18;font-weight:800;letter-spacing:-.025em;color:#0f1420;}
.pzl-sub{margin:0 0 18px;font-size:14px;line-height:1.55;color:#566072;}
.pzl-error{display:none;margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45;}
.pzl-error.pzl-show{display:block;}

.pzl-oauth{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.pzl-obtn{display:flex;align-items:center;justify-content:center;gap:9px;height:46px;border:1px solid #d9dfe9;border-radius:12px;background:#fff;
  color:#121620;text-decoration:none;font:700 13.5px/1 "Manrope",system-ui,sans-serif;transition:background .15s ease,border-color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-obtn:hover{background:#f6f8fb;border-color:#c4ccda;}
.pzl-or{display:flex;align-items:center;gap:12px;margin:16px 0;font-size:12px;color:#7a8494;}
.pzl-or::before,.pzl-or::after{content:"";flex:1;height:1px;background:#e8ecf2;}

.pzl-field{margin-bottom:13px;}
.pzl-lrow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px;}
.pzl-field label{font-size:12.5px;font-weight:700;color:#121620;}
.pzl-lrow a{font-size:12.5px;font-weight:600;color:#2855a0;text-decoration:none;}
.pzl-lrow a:hover{text-decoration:underline;}
.pzl-input{position:relative;}
.pzl-input input{width:100%;height:46px;padding:0 14px;border:1px solid #d9dfe9;border-radius:12px;background:#fff;color:#121620;
  font:500 16px/1 "Manrope",system-ui,sans-serif;transition:border-color .15s ease,box-shadow .15s ease;}
.pzl-input input::placeholder{color:#a0a9b8;}
.pzl-input input:focus{outline:none;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14);}
.pzl-input.pzl-pw input{padding-right:46px;}
.pzl-eye{position:absolute;top:50%;right:6px;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:8px;background:transparent;color:#7a8494;
  display:grid;place-items:center;cursor:pointer;padding:0;}
.pzl-eye:hover{color:#121620;background:#f1f4f9;}
.pzl-eye svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
.pzl-remember{display:flex;align-items:center;gap:9px;margin:2px 0 14px;font-size:13px;color:#4b5667;}
.pzl-remember input{width:17px;height:17px;margin:0;accent-color:#2855a0;}
.pzl-remember label{font-weight:600;cursor:pointer;}
.pzl-ts{display:flex;justify-content:center;height:65px;margin:0 0 14px;}

.pzl-actions{display:flex;flex-direction:column;gap:6px;}
.pzl-btn{display:flex;align-items:center;justify-content:center;width:100%;border:0;border-radius:12px;cursor:pointer;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-primary{height:48px;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzl-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzl-primary:disabled{opacity:.6;cursor:default;}
.pzl-ghost{height:40px;background:transparent;color:#566072;}
.pzl-ghost:hover{background:#f1f4f9;color:#121620;}
.pzl-legal{margin:12px 0 0;font-size:11.5px;line-height:1.6;color:#7a8494;text-align:center;}
.pzl-legal a{color:#566072;text-decoration:underline;text-underline-offset:2px;}
.pzl-new{margin:14px 0 0;padding-top:14px;border-top:1px solid #edf0f5;text-align:center;font-size:13px;color:#566072;}
.pzl-new a{font-weight:700;color:#2855a0;text-decoration:none;}
.pzl-new a:hover{text-decoration:underline;}
.pzg-nudge-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzg-nudge-lock{overflow:hidden;}

@media (max-width:860px){
  .pzl-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:480px;overflow-y:auto;overscroll-behavior:contain;}
  .pzl-visual{height:96px;padding:16px 20px;justify-content:flex-start;}
  .pzl-perks{display:none;}
  .pzl-body{padding:22px 22px calc(20px + env(safe-area-inset-bottom));overflow:visible;}
  .pzl-title{font-size:23px;}
}
@media (max-width:560px){
  .pzg-nudge-overlay{align-items:flex-end;padding:0;}
  .pzl-card{max-width:none;max-height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzl-visual{height:80px;}
}
@media (max-width:359px){
  .pzl-body{padding-left:16px;padding-right:16px;}
  .pzl-ts{height:59px;}
  .pzl-ts>div{transform:scale(.9);transform-origin:center top;}
  .pzl-obtn{font-size:13px;gap:7px;}
}
@media (max-height:640px) and (min-width:861px){.pzl-body{padding-top:26px;}}
@media (prefers-reduced-motion:reduce){.pzg-nudge-overlay,.pzl-card{transition:none !important;}}
`.replace('__IMG__', CONFIG.imageUrl);

    function injectAssets() {
        if (!document.getElementById('pzg-nudge-styles')) {
            var st = document.createElement('style');
            st.id = 'pzg-nudge-styles';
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

    function ensureTurnstileScript(cb) {
        if (window.turnstile) { cb(); return; }
        var existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
        if (existing) { existing.addEventListener('load', cb, { once: true }); return; }
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
        s.async = true; s.defer = true;
        s.addEventListener('load', cb, { once: true });
        document.head.appendChild(s);
    }

    /* ---------------- markup ---------------- */
    var EYE = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
    var EYE_OFF = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>';
    var TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

    function buildModal(csrfToken) {
        var path = encodeURIComponent(window.location.pathname + window.location.search);
        var csrf = csrfToken ? String(csrfToken).replace(/"/g, '&quot;') : '';
        var html = `
<div class="pzg-nudge-overlay" role="presentation">
  <div class="pzl-card" role="dialog" aria-modal="true" aria-labelledby="pzgNudgeTitle" tabindex="-1">
    <button type="button" class="pzl-close" id="pzgNudgeClose" aria-label="Close">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>

    <aside class="pzl-visual" aria-hidden="true">
      <img class="pzl-logo" src="${CONFIG.logoUrl}" alt="">
      <div class="pzl-perks">
        <p>With a free account you can:</p>
        <ul>
          <li>${TICK}<span>Upload to the gallery and build a searchable profile</span></li>
          <li>${TICK}<span>Like, follow and get discovered by photographers</span></li>
          <li>${TICK}<span>Use PhotoZone Transfer and the creative tools</span></li>
        </ul>
      </div>
    </aside>

    <div class="pzl-body">
      <h2 class="pzl-title" id="pzgNudgeTitle">Sign in to PhotoZone Graphy</h2>
      <p class="pzl-sub">Keep your likes, entries and profile in one place.</p>
      <div class="pzl-error" id="pzgNudgeError" role="alert"></div>

      <div class="pzl-oauth">
        <a class="pzl-obtn" data-engage href="/auth/oauth-google.php?redirect=${path}" aria-label="Continue with Google">
          <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5 44.5 36.3 44.5 25c0-1.5-.2-3-.9-4.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.6 19 12.5 24 12.5c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5c-7.7 0-14.4 4.3-17.7 10.2z"/><path fill="#4CAF50" d="M24 45.5c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4c-2 1.5-4.6 2.5-7.6 2.5-5.3 0-9.7-3.1-11.3-7.8l-6.6 5.1C9.5 41.1 16.2 45.5 24 45.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.8l6.6 5.4C41.6 36.2 44.5 31 44.5 25c0-1.5-.2-3-.9-4.5z"/></svg>
          Google
        </a>
        <a class="pzl-obtn" data-engage href="/auth/oauth-discord.php?redirect=${path}" aria-label="Continue with Discord">
          <svg width="18" height="18" viewBox="0 0 127.14 96.36" aria-hidden="true"><path fill="#5865F2" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>
          Discord
        </a>
      </div>
      <div class="pzl-or">or use your email</div>

      <form id="pzgNudgeForm" novalidate>
        <input type="hidden" name="csrf_token" value="${csrf}">
        <input type="text" name="website" autocomplete="off" tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0">
        <div class="pzl-field">
          <div class="pzl-lrow"><label for="pzgNudgeLogin">Email or username</label></div>
          <div class="pzl-input"><input type="text" id="pzgNudgeLogin" name="login" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you@domain.com" required></div>
        </div>
        <div class="pzl-field">
          <div class="pzl-lrow"><label for="pzgNudgePassword">Password</label><a data-engage href="${CONFIG.forgotUrl}">Forgot password?</a></div>
          <div class="pzl-input pzl-pw">
            <input type="password" id="pzgNudgePassword" name="password" autocomplete="current-password" placeholder="Your password" required>
            <button type="button" class="pzl-eye" id="pzgNudgeEye" aria-label="Show password"><svg viewBox="0 0 24 24" aria-hidden="true">${EYE}</svg></button>
          </div>
        </div>
        <div class="pzl-remember">
          <input type="checkbox" name="remember" id="pzgNudgeRemember">
          <label for="pzgNudgeRemember">Remember me for 7 days</label>
        </div>
        <div class="pzl-ts" id="pzgNudgeTurnstile"></div>
        <div class="pzl-actions">
          <button type="submit" class="pzl-btn pzl-primary" id="pzgNudgeSubmit">Sign in</button>
          <button type="button" class="pzl-btn pzl-ghost" id="pzgNudgeSkip">Not now</button>
        </div>
      </form>
      <p class="pzl-legal">By signing in you agree to our <a href="${CONFIG.termsUrl}" target="_blank" rel="noopener">Terms</a> and <a href="${CONFIG.privacyUrl}" target="_blank" rel="noopener">Privacy Policy</a>.</p>
      <p class="pzl-new">New to PhotoZone? <a data-engage href="${CONFIG.signupUrl}">Create a free account</a></p>
    </div>
  </div>
</div>`;
        var wrap = document.createElement('div');
        wrap.innerHTML = html;
        var overlay = wrap.firstElementChild;
        var logo = overlay.querySelector('.pzl-logo');
        if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });
        return overlay;
    }

    /* ---------------- show / close ---------------- */
    var isOpen = false, timer = null, busy = false;

    function emit(action) {
        try { window.dispatchEvent(new CustomEvent('pzg:login-nudge', { detail: { action: action } })); } catch (e) { /* old browsers */ }
    }

    function showModal(csrfToken, preview) {
        if (isOpen) return;
        injectAssets();
        var overlay = buildModal(csrfToken);
        var card = overlay.querySelector('.pzl-card');
        var prevFocus = document.activeElement;

        var scrollbar = window.innerWidth - document.documentElement.clientWidth;
        var prevPad = document.body.style.paddingRight;
        document.body.appendChild(overlay);
        document.body.classList.add('pzg-nudge-lock');
        if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

        isOpen = true;
        window.__pzgLoginNudgeOpen = true;
        if (!preview) recordShow();
        emit('shown');

        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                overlay.classList.add('pzl-in');
                try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
            });
        });

        var form = overlay.querySelector('#pzgNudgeForm');
        var errorBox = overlay.querySelector('#pzgNudgeError');
        var submitBtn = overlay.querySelector('#pzgNudgeSubmit');
        var widgetId = null;
        var closed = false;

        function close(reason) {
            if (closed) return;
            closed = true;
            document.removeEventListener('keydown', onKey, true);
            overlay.classList.remove('pzl-in');
            document.body.classList.remove('pzg-nudge-lock');
            document.body.style.paddingRight = prevPad;
            isOpen = false;
            window.__pzgLoginNudgeOpen = false;
            setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
            try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
            emit(reason);
            if (preview || reason === 'engaged') return;
            recordClose();
            var w = planNext(false);
            if (w !== null) { clearTimeout(timer); timer = setTimeout(attempt, w); }
        }

        function onKey(e) {
            if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
            if (e.key !== 'Tab') return;
            var f = card.querySelectorAll('a[href],button:not([disabled]),input:not([tabindex="-1"]):not([type="hidden"])');
            if (!f.length) return;
            var first = f[0], last = f[f.length - 1], a = document.activeElement;
            if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
        }
        document.addEventListener('keydown', onKey, true);

        overlay.querySelector('#pzgNudgeSkip').addEventListener('click', function () { close('dismissed'); });
        overlay.querySelector('#pzgNudgeClose').addEventListener('click', function () { close('dismissed'); });
        overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close('dismissed'); });

        // Google / Discord / Create account / Forgot password: they are leaving to do something, so end the round.
        overlay.querySelectorAll('[data-engage]').forEach(function (a) {
            a.addEventListener('click', function () {
                if (!preview) recordEngaged();
                emit('engaged');
            });
        });

        var eye = overlay.querySelector('#pzgNudgeEye'), pw = overlay.querySelector('#pzgNudgePassword');
        eye.addEventListener('click', function () {
            var show = pw.type === 'password';
            pw.type = show ? 'text' : 'password';
            eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            eye.firstElementChild.innerHTML = show ? EYE_OFF : EYE;
        });

        ensureTurnstileScript(function () {
            if (window.turnstile && document.body.contains(overlay)) {
                widgetId = window.turnstile.render('#pzgNudgeTurnstile', { sitekey: CONFIG.turnstileSiteKey, theme: 'light' });
            }
        });

        function showError(msg) { errorBox.textContent = msg; errorBox.classList.add('pzl-show'); }
        function clearError() { errorBox.textContent = ''; errorBox.classList.remove('pzl-show'); }
        function resetBtn() { submitBtn.disabled = false; submitBtn.textContent = 'Sign in'; }
        function resetCaptcha() { if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId); }

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            clearError();
            submitBtn.disabled = true;
            submitBtn.textContent = 'Signing in\u2026';

            var fd = new FormData(form);
            if (window.turnstile && widgetId !== null) {
                var ts = window.turnstile.getResponse(widgetId);
                if (ts) fd.set('cf-turnstile-response', ts);
            }

            fetch(CONFIG.loginUrl, { method: 'POST', body: fd, credentials: 'same-origin' })
                .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
                .then(function (data) {
                    if (data.success || data.reload) { window.location.reload(); return; }
                    showError(data.error || 'Something went wrong. Please try again.');
                    resetCaptcha(); resetBtn();
                })
                .catch(function () {
                    showError('Network error. Please check your connection and try again.');
                    resetCaptcha(); resetBtn();
                });
        });
    }

    /* ---------------- loop ---------------- */
    function attempt() {
        timer = null;
        if (isOpen || busy) return;
        if (document.hidden) { onVisible(attempt); return; }              // don't burn an impression on a background tab
        if (supportOpen()) { onSupportClear(attempt); return; }           // never stack on top of the support nudge
        if (userTyping()) { timer = setTimeout(attempt, 5000); return; }  // never interrupt typing elsewhere on the page

        busy = true;
        getStatus().then(function (d) {
            busy = false;
            if (!d || d.loggedIn) return;                                   // logged in (maybe via another tab): stop for good
            var w = planNext(false);                                        // another tab may have shown it meanwhile
            if (w === null) return;
            if (w > 1000) { timer = setTimeout(attempt, w); return; }
            showModal(d.csrfToken || null, false);
        }).catch(function () {
            busy = false;
            timer = setTimeout(attempt, CONFIG.statusRetryMs);
        });
    }

    function boot(tries) {
        getStatus().then(function (d) {
            if (!d || d.loggedIn) return;                                   // logged in: no timers at all
            var w = planNext(true);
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

    window.PZGLoginNudge = {
        show: function () {
            if (isOpen || busy) return;

            busy = true;

            getStatus()
                .then(function (d) {
                    busy = false;

                    if (!d) return;

                    // Already logged in — no reason to show the login modal.
                    if (d.loggedIn) {
                        window.location.reload();
                        return;
                    }

                    // Open the modal with a REAL CSRF token.
                    showModal(d.csrfToken || null, true);
                })
                .catch(function () {
                    busy = false;
                    alert('Could not start the secure sign-in process. Please refresh the page and try again.');
                });
        },

        reset: function () {
            MEM = null;
            try {
                window.localStorage.removeItem(CONFIG.storageKey);
            } catch (e) {
                /* ignore */
            }
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
