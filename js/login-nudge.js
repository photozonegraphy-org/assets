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

  function getCsrfToken() {
    // Reuse the CSRF token already embedded in the page's own login/signup
    // form if present (keeps one token per session, matches security.php's
    // model). Otherwise the modal fetches its own via status.php's session.
    var existing = document.querySelector('input[name="csrf_token"]');
    return existing ? existing.value : null;
  }

  function injectStyles() {
    if (document.getElementById('pzg-nudge-styles')) return;
    var css = ''
      + '.pzg-nudge-overlay{position:fixed;inset:0;background:rgba(15,15,20,.55);'
      + 'display:flex;align-items:center;justify-content:center;z-index:99999;'
      + 'opacity:0;transition:opacity .18s ease;padding:16px;}'
      + '.pzg-nudge-overlay.pzg-show{opacity:1;}'
      + '.pzg-nudge-card{background:#fff;border-radius:14px;max-width:380px;width:100%;'
      + 'padding:28px 26px 24px;box-shadow:0 20px 60px rgba(0,0,0,.25);'
      + 'font-family:"DM Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;'
      + 'transform:translateY(8px);transition:transform .18s ease;}'
      + '.pzg-nudge-overlay.pzg-show .pzg-nudge-card{transform:translateY(0);}'
      + '.pzg-nudge-card h3{margin:0 0 6px;font-size:1.15rem;font-weight:600;color:#161616;}'
      + '.pzg-nudge-card p.pzg-sub{margin:0 0 18px;font-size:.85rem;color:#6b6b6b;}'
      + '.pzg-nudge-card .pzg-field{margin-bottom:12px;}'
      + '.pzg-nudge-card .pzg-field label{display:block;font-size:.78rem;color:#4a4a4a;margin-bottom:4px;}'
      + '.pzg-nudge-card .pzg-field input[type="text"],.pzg-nudge-card .pzg-field input[type="password"]{'
      + 'width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #dcdcdc;border-radius:8px;font-size:.9rem;}'
      + '.pzg-nudge-card .pzg-remember{display:flex;align-items:center;gap:6px;margin:2px 0 14px;}'
      + '.pzg-nudge-card .pzg-remember label{font-size:.8rem;color:#4a4a4a;}'
      + '.pzg-nudge-card .pzg-error{background:#fdecec;color:#a12a2a;border:1px solid #f3c6c6;'
      + 'border-radius:8px;padding:8px 10px;font-size:.8rem;margin-bottom:12px;display:none;}'
      + '.pzg-nudge-card .pzg-error.pzg-show{display:block;}'
      + '.pzg-nudge-actions{display:flex;flex-direction:column;gap:8px;margin-top:14px;}'
      + '.pzg-btn{border:none;border-radius:8px;padding:10px 14px;font-size:.88rem;font-weight:600;'
      + 'cursor:pointer;width:100%;font-family:inherit;}'
      + '.pzg-btn-primary{background:#161616;color:#fff;}'
      + '.pzg-btn-primary:disabled{opacity:.6;cursor:default;}'
      + '.pzg-btn-ghost{background:transparent;color:#6b6b6b;}'
      + '.pzg-turnstile-wrap{margin:4px 0 14px;}';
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
      + '  <h3 id="pzgNudgeTitle">Sign in for a better experience</h3>'
      + '  <p class="pzg-sub">Log in to pick up right where you left off.</p>'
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
      + '</div>';
    return overlay;
  }

  function showModal() {
    injectStyles();
    var csrfToken = getCsrfToken();
    var overlay = buildModal(csrfToken);
    document.body.appendChild(overlay);
    requestAnimationFrame(function () { overlay.classList.add('pzg-show'); });

    var form = overlay.querySelector('#pzgNudgeForm');
    var errorBox = overlay.querySelector('#pzgNudgeError');
    var submitBtn = overlay.querySelector('#pzgNudgeSubmit');
    var skipBtn = overlay.querySelector('#pzgNudgeSkip');
    var widgetId = null;

    function close() {
      overlay.classList.remove('pzg-show');
      setTimeout(function () { overlay.remove(); }, 180);
    }

    skipBtn.addEventListener('click', function () {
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
          showModal();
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
