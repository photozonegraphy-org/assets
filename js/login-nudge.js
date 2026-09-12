/**
 * login-nudge.js
 *
 * Drop this on every page:
 *   <script src="https://cdn.photozonegraphy.com/js/login-nudge.js" defer></script>
 *
 * Behavior:
 *   - Waits 7s after load.
 *   - Asks /auth/status.php whether the visitor is logged in.
 *   - If logged in: does nothing, ever, for this page view.
 *   - If logged out AND not skipped today: shows a modal with a mini
 *     login form (login/password/remember + Turnstile) that posts to
 *     /auth/login-ajax.php. On success, reloads the page. On "Skip",
 *     remembers the choice in localStorage for 24h and closes.
 *
 * This script does not implement its own auth logic — it only renders
 * UI and calls the two endpoints above, which own all security checks.
 */
(function () {
  'use strict';

  var CONFIG = {
    delayMs: 7000,
    statusUrl: '/auth/status.php',
    loginUrl: '/auth/login-ajax.php',
    turnstileSiteKey: '0x4AAAAAADg1dCf83RkzHevX', // same sitekey used on login.php
    skipStorageKey: 'pzg_login_nudge_skipped_until',
  };

  function skippedForToday() {
    try {
      var until = parseInt(localStorage.getItem(CONFIG.skipStorageKey) || '0', 10);
      return Date.now() < until;
    } catch (e) {
      return false; // if localStorage is unavailable, just don't suppress
    }
  }

  function markSkippedForToday() {
    try {
      localStorage.setItem(CONFIG.skipStorageKey, String(Date.now() + 24 * 60 * 60 * 1000));
    } catch (e) { /* ignore */ }
  }

  function injectStyles() {
    if (document.getElementById('pzg-nudge-styles')) return;
    var css = ''
      + '.pzg-nudge-overlay{position:fixed;inset:0;background:rgba(22,20,16,.5);'
      + 'display:flex;align-items:center;justify-content:center;z-index:99999;'
      + 'opacity:0;transition:opacity .2s ease;padding:16px;'
      + 'font-family:"DM Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}'
      + '.pzg-nudge-overlay.pzg-show{opacity:1;}'
      + '.pzg-nudge-card{position:relative;background:#fdfcfa;border-radius:10px;max-width:380px;width:100%;'
      + 'padding:30px 28px 26px;border:1px solid #e4e1da;box-shadow:0 24px 48px -12px rgba(22,20,16,.22);'
      + 'transform:translateY(10px) scale(.98);transition:transform .2s ease;overflow:hidden;}'
      + '.pzg-nudge-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;'
      + 'background:linear-gradient(90deg,#8a5c17,#c98a2e);}'
      + '.pzg-nudge-overlay.pzg-show .pzg-nudge-card{transform:translateY(0) scale(1);}'
      + '.pzg-nudge-close{position:absolute;top:14px;right:14px;width:26px;height:26px;border:none;'
      + 'background:transparent;color:#a39c8e;cursor:pointer;border-radius:6px;display:flex;'
      + 'align-items:center;justify-content:center;padding:0;}'
      + '.pzg-nudge-close:hover{background:#f1efe9;color:#5c574c;}'
      + '.pzg-nudge-card h3{margin:2px 0 6px;font-size:1.2rem;font-weight:600;color:#191714;'
      + 'letter-spacing:-.01em;line-height:1.3;padding-right:20px;}'
      + '.pzg-nudge-card p.pzg-sub{margin:0 0 22px;font-size:.86rem;color:#736c5f;line-height:1.5;}'
      + '.pzg-nudge-card .pzg-field{margin-bottom:13px;}'
      + '.pzg-nudge-card .pzg-field label{display:block;font-size:.76rem;color:#5c574c;margin-bottom:5px;font-weight:500;}'
      + '.pzg-nudge-card .pzg-field input[type="text"],.pzg-nudge-card .pzg-field input[type="password"]{'
      + 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #ddd8cc;border-radius:7px;'
      + 'font-size:.9rem;font-family:inherit;color:#191714;background:#fff;transition:border-color .15s ease;}'
      + '.pzg-nudge-card .pzg-field input[type="text"]:focus,.pzg-nudge-card .pzg-field input[type="password"]:focus{'
      + 'outline:none;border-color:#8a5c17;}'
      + '.pzg-nudge-card .pzg-remember{display:flex;align-items:center;gap:7px;margin:4px 0 16px;}'
      + '.pzg-nudge-card .pzg-remember input{margin:0;accent-color:#8a5c17;}'
      + '.pzg-nudge-card .pzg-remember label{font-size:.8rem;color:#5c574c;}'
      + '.pzg-nudge-card .pzg-error{background:#fbeeee;color:#9c3a3a;border:1px solid #f0d4d4;'
      + 'border-radius:7px;padding:9px 11px;font-size:.8rem;margin-bottom:14px;display:none;line-height:1.4;}'
      + '.pzg-nudge-card .pzg-error.pzg-show{display:block;}'
      + '.pzg-nudge-actions{display:flex;flex-direction:column;gap:9px;margin-top:16px;}'
      + '.pzg-btn{border:none;border-radius:7px;padding:11px 14px;font-size:.88rem;font-weight:600;'
      + 'cursor:pointer;width:100%;font-family:inherit;transition:background .15s ease,opacity .15s ease;}'
      + '.pzg-btn-primary{background:#191714;color:#fdfcfa;}'
      + '.pzg-btn-primary:hover:not(:disabled){background:#2c2822;}'
      + '.pzg-btn-primary:disabled{opacity:.55;cursor:default;}'
      + '.pzg-btn-ghost{background:transparent;color:#736c5f;padding:4px 14px;}'
      + '.pzg-btn-ghost:hover{color:#191714;}'
      + '.pzg-turnstile-wrap{margin:6px 0 15px;}'
      + '.pzg-nudge-divider{display:flex;align-items:center;gap:10px;margin:20px 0 14px;}'
      + '.pzg-nudge-divider::before,.pzg-nudge-divider::after{content:"";flex:1;height:1px;background:#e9e5db;}'
      + '.pzg-nudge-divider span{font-size:.74rem;color:#a39c8e;white-space:nowrap;}'
      + '.pzg-nudge-links{display:flex;align-items:center;justify-content:center;gap:10px;font-size:.82rem;}'
      + '.pzg-nudge-links a{color:#5c574c;text-decoration:none;}'
      + '.pzg-nudge-links a:hover{color:#8a5c17;text-decoration:underline;}'
      + '.pzg-nudge-links .pzg-dot{width:3px;height:3px;border-radius:50%;background:#c9c3b4;flex-shrink:0;}';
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
    overlay.innerHTML = ''
      + '<div class="pzg-nudge-card" role="dialog" aria-modal="true" aria-labelledby="pzgNudgeTitle">'
      + '  <button type="button" class="pzg-nudge-close" id="pzgNudgeClose" aria-label="Close">'
      + '    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
      + '  </button>'
      + '  <h3 id="pzgNudgeTitle">Sign in to PhotoZone Graphy</h3>'
      + '  <p class="pzg-sub">Keep your likes, entries, and profile in one place.</p>'
      + '  <div class="pzg-error" id="pzgNudgeError"></div>'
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
    requestAnimationFrame(function () { overlay.classList.add('pzg-show'); });

    var form = overlay.querySelector('#pzgNudgeForm');
    var errorBox = overlay.querySelector('#pzgNudgeError');
    var submitBtn = overlay.querySelector('#pzgNudgeSubmit');
    var skipBtn = overlay.querySelector('#pzgNudgeSkip');
    var closeBtn = overlay.querySelector('#pzgNudgeClose');
    var widgetId = null;

    function close() {
      overlay.classList.remove('pzg-show');
      setTimeout(function () { overlay.remove(); }, 180);
    }

    skipBtn.addEventListener('click', function () {
      markSkippedForToday();
      close();
    });

    closeBtn.addEventListener('click', function () {
      markSkippedForToday();
      close();
    });

    // Clicking the dark backdrop behaves like Skip, not like abandoning
    // a required action — this is a nudge, not a gate.
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) {
        markSkippedForToday();
        close();
      }
    });

    ensureTurnstileScript(function () {
      if (window.turnstile) {
        widgetId = window.turnstile.render('#pzgNudgeTurnstile', {
          sitekey: CONFIG.turnstileSiteKey,
          theme: 'light',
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
        credentials: 'same-origin',
      })
        .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
        .then(function (data) {
          if (data.success) {
            window.location.reload();
            return;
          }
          if (data.reload) {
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

  function init() {
    if (skippedForToday()) return;

    setTimeout(function () {
      if (skippedForToday()) return; // re-check in case they logged in/skipped via another tab

      fetch(CONFIG.statusUrl, { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || data.loggedIn) return;
          showModal(data.csrfToken || null);
        })
        .catch(function () { /* fail silently — never break the page over this */ });
    }, CONFIG.delayMs);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
