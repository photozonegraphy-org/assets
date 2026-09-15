/**
 * login-nudge.js
 *
 * Drop this on any page that should show it (not every page site-wide —
 * deliberately opt-in per page, e.g. skip it on the login/signup pages
 * themselves):
 *   <script src="https://cdn.photozonegraphy.com/js/login-nudge.js" defer></script>
 *
 * Behavior:
 *   - 6s after page load: checks /auth/status.php. If logged in, does
 *     nothing for the rest of this page view (no more checks scheduled).
 *   - If logged out: shows the nudge modal.
 *   - Closing/skipping it silences it for the REST OF THIS PAGE LOAD only
 *     — no cross-page memory, no localStorage. Navigate to a new page
 *     (or reload) and the 6s/30s cycle starts fresh.
 *   - If left alone (not dismissed) it stays open — it does not auto-hide
 *     or re-check on its own while showing.
 *   - After a dismiss, the next check is scheduled 30s later. If the
 *     mini login form has any non-empty field at that moment (the person
 *     is mid-typing), the check is deferred in short steps until the
 *     form is empty again or they submit/dismiss it — never interrupts
 *     an in-progress attempt.
 *   - Login state is re-checked via status.php before every single show
 *     (not cached), so it stays correct even if the person logged in
 *     through another tab in the meantime.
 *
 * This script does not implement its own auth logic — it only renders
 * UI and calls /auth/status.php and /auth/login-ajax.php, which own all
 * security checks.
 */
(function () {
  'use strict';

  var CONFIG = {
    firstDelayMs: 6000,
    repeatDelayMs: 30000,
    typingRetryMs: 4000,
    statusUrl: '/auth/status.php',
    loginUrl: '/auth/login-ajax.php',
    turnstileSiteKey: '0x4AAAAAADg1dCf83RkzHevX'
  };

  var dismissedThisPageLoad = false;
  var modalOpen = false;
  var pendingTimer = null;

  function injectStyles() {
    if (document.getElementById('pzg-nudge-styles')) return;
    var css = ''
      + '.pzg-nudge-overlay{position:fixed;inset:0;background:rgba(22,20,16,.5);'
      + 'display:flex;align-items:center;justify-content:center;z-index:99999;'
      + 'opacity:0;transition:opacity .2s ease;'
      + 'font-family:"DM Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}'
      + '.pzg-nudge-overlay.pzg-show{opacity:1;}'
      + '.pzg-nudge-card{position:relative;background:#fdfcfa;'
      + 'max-width:400px;width:100%;max-height:calc(100vh - 32px);overflow-y:auto;'
      + 'border-radius:14px;padding:28px 26px 24px;border:1px solid #e4e1da;'
      + 'box-shadow:0 24px 48px -12px rgba(22,20,16,.22);'
      + 'margin:16px;transform:translateY(10px) scale(.98);'
      + 'transition:transform .2s ease;-webkit-overflow-scrolling:touch;}'
      + '.pzg-nudge-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;'
      + 'border-radius:14px 14px 0 0;background:linear-gradient(90deg,#8a5c17,#c98a2e);}'
      + '.pzg-nudge-overlay.pzg-show .pzg-nudge-card{transform:translateY(0) scale(1);}'
      + '@media (max-width: 480px){'
      + '  .pzg-nudge-overlay{align-items:flex-end;}'
      + '  .pzg-nudge-card{margin:0;max-width:none;width:100%;'
      + '    max-height:88vh;border-radius:16px 16px 0 0;'
      + '    padding:22px 20px calc(20px + env(safe-area-inset-bottom));'
      + '    transform:translateY(100%);}'
      + '  .pzg-nudge-card::before{border-radius:16px 16px 0 0;}'
      + '  .pzg-nudge-overlay.pzg-show .pzg-nudge-card{transform:translateY(0);}'
      + '}'
      + '.pzg-nudge-close{position:absolute;top:14px;right:14px;width:30px;height:30px;border:none;'
      + 'background:transparent;color:#a39c8e;cursor:pointer;border-radius:8px;display:flex;'
      + 'align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent;}'
      + '.pzg-nudge-close:hover{background:#f1efe9;color:#5c574c;}'
      + '.pzg-nudge-card h3{margin:2px 0 6px;font-size:1.15rem;font-weight:600;color:#191714;'
      + 'letter-spacing:-.01em;line-height:1.3;padding-right:24px;}'
      + '.pzg-nudge-card p.pzg-sub{margin:0 0 20px;font-size:.85rem;color:#736c5f;line-height:1.5;}'
      + '.pzg-nudge-card .pzg-field{margin-bottom:12px;}'
      + '.pzg-nudge-card .pzg-field label{display:block;font-size:.76rem;color:#5c574c;margin-bottom:5px;font-weight:500;}'
      + '.pzg-nudge-card .pzg-field input[type="text"],.pzg-nudge-card .pzg-field input[type="password"]{'
      + 'width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #ddd8cc;border-radius:8px;'
      + 'font-size:16px;font-family:inherit;color:#191714;background:#fff;transition:border-color .15s ease;}'
      + '.pzg-nudge-card .pzg-field input[type="text"]:focus,.pzg-nudge-card .pzg-field input[type="password"]:focus{'
      + 'outline:none;border-color:#8a5c17;}'
      + '.pzg-nudge-card .pzg-remember{display:flex;align-items:center;gap:7px;margin:4px 0 16px;}'
      + '.pzg-nudge-card .pzg-remember input{margin:0;accent-color:#8a5c17;width:16px;height:16px;}'
      + '.pzg-nudge-card .pzg-remember label{font-size:.8rem;color:#5c574c;}'
      + '.pzg-nudge-card .pzg-error{background:#fbeeee;color:#9c3a3a;border:1px solid #f0d4d4;'
      + 'border-radius:8px;padding:9px 11px;font-size:.8rem;margin-bottom:14px;display:none;line-height:1.4;}'
      + '.pzg-nudge-card .pzg-error.pzg-show{display:block;}'
      + '.pzg-nudge-actions{display:flex;flex-direction:column;gap:9px;margin-top:14px;}'
      + '.pzg-btn{border:none;border-radius:8px;padding:12px 14px;font-size:.9rem;font-weight:600;'
      + 'cursor:pointer;width:100%;font-family:inherit;transition:background .15s ease,opacity .15s ease;'
      + '-webkit-tap-highlight-color:transparent;}'
      + '.pzg-btn-primary{background:#191714;color:#fdfcfa;}'
      + '.pzg-btn-primary:hover:not(:disabled){background:#2c2822;}'
      + '.pzg-btn-primary:disabled{opacity:.55;cursor:default;}'
      + '.pzg-btn-ghost{background:transparent;color:#736c5f;padding:6px 14px;}'
      + '.pzg-btn-ghost:hover{color:#191714;}'
      + '.pzg-turnstile-wrap{margin:6px 0 15px;display:flex;justify-content:center;}'
      + '.pzg-nudge-divider{display:flex;align-items:center;gap:10px;margin:18px 0 14px;}'
      + '.pzg-nudge-divider::before,.pzg-nudge-divider::after{content:"";flex:1;height:1px;background:#e9e5db;}'
      + '.pzg-nudge-divider span{font-size:.74rem;color:#a39c8e;white-space:nowrap;}'
      + '.pzg-nudge-links{display:flex;align-items:center;justify-content:center;gap:10px;font-size:.82rem;flex-wrap:wrap;}'
      + '.pzg-nudge-links a{color:#5c574c;text-decoration:none;}'
      + '.pzg-nudge-links a:hover{color:#8a5c17;text-decoration:underline;}'
      + '.pzg-nudge-links .pzg-dot{width:3px;height:3px;border-radius:50%;background:#c9c3b4;flex-shrink:0;}'
      + '.pzg-oauth-row{display:flex;flex-direction:column;gap:9px;margin-top:2px;}'
      + '.pzg-btn-oauth{display:flex;align-items:center;justify-content:center;gap:9px;'
      + 'background:#fff;color:#3c3830;border:1px solid #ddd8cc;text-decoration:none;box-sizing:border-box;}'
      + '.pzg-btn-oauth:hover{background:#f8f6f1;border-color:#c9c3b4;}'
      + 'body.pzg-nudge-lock{overflow:hidden;}';
    var style = document.createElement('style');
    style.id = 'pzg-nudge-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function ensureTurnstileScript(cb) {
    if (window.turnstile) { cb(); return; }
    var existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
    if (existing) {
      existing.addEventListener('load', cb, { once: true });
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true;
    s.defer = true;
    s.addEventListener('load', cb, { once: true });
    document.head.appendChild(s);
  }

  function buildModal(csrfToken) {
    var overlay = document.createElement('div');
    overlay.className = 'pzg-nudge-overlay';
    var currentPath = encodeURIComponent(window.location.pathname + window.location.search);
    overlay.innerHTML = ''
      + '<div class="pzg-nudge-card" role="dialog" aria-modal="true" aria-labelledby="pzgNudgeTitle">'
      + '  <button type="button" class="pzg-nudge-close" id="pzgNudgeClose" aria-label="Close">'
      + '    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
      + '  </button>'
      + '  <h3 id="pzgNudgeTitle">Sign in to PhotoZone Graphy</h3>'
      + '  <p class="pzg-sub">Keep your likes, entries, and profile in one place.</p>'
      + '  <div class="pzg-error" id="pzgNudgeError"></div>'
      + '  <div class="pzg-oauth-row">'
      + '    <a class="pzg-btn pzg-btn-oauth" href="/auth/oauth-google.php?redirect=' + currentPath + '">'
      + '      <svg width="17" height="17" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5 44.5 36.3 44.5 25c0-1.5-.2-3-.9-4.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.6 19 12.5 24 12.5c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5c-7.7 0-14.4 4.3-17.7 10.2z"/><path fill="#4CAF50" d="M24 45.5c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4c-2 1.5-4.6 2.5-7.6 2.5-5.3 0-9.7-3.1-11.3-7.8l-6.6 5.1C9.5 41.1 16.2 45.5 24 45.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.8l6.6 5.4C41.6 36.2 44.5 31 44.5 25c0-1.5-.2-3-.9-4.5z"/></svg>'
      + '      Continue with Google'
      + '    </a>'
      + '    <a class="pzg-btn pzg-btn-oauth" href="/auth/oauth-discord.php?redirect=' + currentPath + '">'
      + '      <svg width="18" height="18" viewBox="0 0 127.14 96.36"><path fill="#5865F2" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>'
      + '      Continue with Discord'
      + '    </a>'
      + '  </div>'
      + '  <div class="pzg-nudge-divider"><span>Or use your email</span></div>'
      + '  <form id="pzgNudgeForm" novalidate>'
      + '    <input type="hidden" name="csrf_token" value="' + (csrfToken ? String(csrfToken).replace(/"/g, '&quot;') : '') + '">'
      + '    <input type="text" name="website" autocomplete="off" tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0">'
      + '    <div class="pzg-field">'
      + '      <label for="pzgNudgeLogin">Email or username</label>'
      + '      <input type="text" id="pzgNudgeLogin" name="login" autocomplete="username" autocapitalize="none" required>'
      + '    </div>'
      + '    <div class="pzg-field">'
      + '      <label for="pzgNudgePassword">Password</label>'
      + '      <input type="password" id="pzgNudgePassword" name="password" autocomplete="current-password" required>'
      + '    </div>'
      + '    <div class="pzg-remember">'
      + '      <input type="checkbox" name="remember" id="pzgNudgeRemember">'
      + '      <label for="pzgNudgeRemember">Remember me for 7 days</label>'
      + '    </div>'
      + '    <div class="pzg-turnstile-wrap" id="pzgNudgeTurnstile"></div>'
      + '    <div class="pzg-nudge-actions">'
      + '      <button type="submit" class="pzg-btn pzg-btn-primary" id="pzgNudgeSubmit">Sign in</button>'
      + '      <button type="button" class="pzg-btn pzg-btn-ghost" id="pzgNudgeSkip">Not now</button>'
      + '    </div>'
      + '  </form>'
      + '  <div class="pzg-nudge-divider"><span>New here or forgot something?</span></div>'
      + '  <div class="pzg-nudge-links">'
      + '    <a href="/auth/signup">Create account</a>'
      + '    <span class="pzg-dot"></span>'
      + '    <a href="/auth/forgot-password">Forgot password?</a>'
      + '  </div>'
      + '</div>';
    return overlay;
  }

  function showModal(csrfToken) {
    injectStyles();
    var overlay = buildModal(csrfToken);
    document.body.appendChild(overlay);
    document.body.classList.add('pzg-nudge-lock');
    modalOpen = true;
    requestAnimationFrame(function () { overlay.classList.add('pzg-show'); });

    var form = overlay.querySelector('#pzgNudgeForm');
    var errorBox = overlay.querySelector('#pzgNudgeError');
    var submitBtn = overlay.querySelector('#pzgNudgeSubmit');
    var skipBtn = overlay.querySelector('#pzgNudgeSkip');
    var closeBtn = overlay.querySelector('#pzgNudgeClose');
    var widgetId = null;

    function close(dismissedByUser) {
      modalOpen = false;
      overlay.classList.remove('pzg-show');
      document.body.classList.remove('pzg-nudge-lock');
      setTimeout(function () { overlay.remove(); }, 200);
      if (dismissedByUser) {
        dismissedThisPageLoad = true;
        scheduleNext(CONFIG.repeatDelayMs);
      }
    }

    skipBtn.addEventListener('click', function () { close(true); });
    closeBtn.addEventListener('click', function () { close(true); });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close(true);
    });

    ensureTurnstileScript(function () {
      if (window.turnstile && document.body.contains(overlay)) {
        widgetId = window.turnstile.render('#pzgNudgeTurnstile', {
          sitekey: CONFIG.turnstileSiteKey,
          theme: 'light'
        });
      }
    });

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.classList.add('pzg-show');
    }
    function clearError() {
      errorBox.textContent = '';
      errorBox.classList.remove('pzg-show');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearError();
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in…';

      var fd = new FormData(form);
      if (window.turnstile && widgetId !== null) {
        var tsResponse = window.turnstile.getResponse(widgetId);
        if (tsResponse) fd.set('cf-turnstile-response', tsResponse);
      }

      fetch(CONFIG.loginUrl, {
        method: 'POST',
        body: fd,
        credentials: 'same-origin'
      })
        .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
        .then(function (data) {
          if (data.success || data.reload) {
            window.location.reload();
            return;
          }
          showError(data.error || 'Something went wrong. Please try again.');
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign in';
        })
        .catch(function () {
          showError('Network error. Please check your connection and try again.');
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign in';
        });
    });
  }

  function scheduleNext(delay) {
    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = setTimeout(attemptShow, delay);
  }

  function activeFormHasInput() {
    var login = document.getElementById('pzgNudgeLogin');
    var password = document.getElementById('pzgNudgePassword');
    return !!((login && login.value.trim()) || (password && password.value));
  }

  function attemptShow() {
    if (modalOpen || dismissedThisPageLoad) return;

    if (activeFormHasInput()) {
      // A dismissed-but-not-yet-removed form still has typed input in
      // it (edge case around the close animation) — don't interrupt,
      // just check again shortly.
      scheduleNext(CONFIG.typingRetryMs);
      return;
    }

    fetch(CONFIG.statusUrl, { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || data.loggedIn) return;
        showModal(data.csrfToken || null);
      })
      .catch(function () {
        scheduleNext(CONFIG.repeatDelayMs);
      });
  }

  function init() {
    scheduleNext(CONFIG.firstDelayMs);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
