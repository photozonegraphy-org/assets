/**
 * profile-setup-nudge.js  (PhotoZone Graphy)  "Set up your profile"   v2
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/profile-setup-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/profile-setup-nudge.js" defer></script>
 * Include site-wide AND on /user/settings (the Settings button calls PZGProfileSetup.open()).
 *
 * UI only. What counts as complete / what is accepted / what is saved: includes/profile_setup.php
 * + auth/profile-setup-ajax.php. The photo goes to the image host + /update_avatar exactly like Settings.
 *
 * STEPS     photo (required) > social (required) > about > tags > location (always offered)
 * WHEN      Auto: 3 seconds after EVERY page load while a required step is missing (not on /auth, /checkout,
 *           /buy-package, /membership, /legal, /admin, /user/settings). Flow = open steps + location.
 *           Manual (Settings button / contest page): if nothing required is missing it opens a checklist
 *           ("your basic info is already entered") where any row can be edited.
 * NAV       Back / Next / Skip, clickable progress dots. Skipping is always allowed.
 * LOCATION  Opens the existing location nudge ON TOP. location-nudge.js is loaded on demand if the page lacks it.
 * API       PZGProfileSetup.open({reason})  .summary()  .reset()
 * EVENTS    window 'pzg:profile-setup' -> shown | completed | dismissed
 */
(function () {
  'use strict';

  if (window.__pzgProfileSetupLoaded) return;
  window.__pzgProfileSetupLoaded = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    statusUrl: '/auth/status.php',
    apiUrl: '/auth/profile-setup-ajax.php',   // if a POST ever gets 301'd by .htaccess, switch to the extension-free URL
    settingsUrl: '/user/settings',
    locationScriptUrl: 'https://cdn.photozonegraphy.com/js/location-nudge.js',
    cropperJs: 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js',
    cropperCss: 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css',
    uploadUrl: 'https://img.photozonegraphy.com/',
    updateAvatarUrl: '/update_avatar',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/assets/bangladesh-map.webp',

    EXCLUDE: /^\/(auth|checkout|buy-package|membership|legal|admin|user\/settings)(\/|$)/i,

    firstDelayMs: 3000,          // after every page load
    sessionCooldownMs: 0,        // >0 = after a dismissal stay quiet this long in this tab (0 = show on every load)
    afterOtherMs: 5000,
    statusRetryMs: 30000,
    maxPickBytes: 30 * 1024 * 1024,
    maxUploadBytes: 1024 * 1024,
    skipOnceKey: 'pzg_profile_setup_skip_once',
    closedKey: 'pzg_profile_setup_closed_at'
  };

  var ORDER = ['photo', 'social', 'about', 'tags', 'location'];
  var STEP = {
    photo:    { title: 'Add a profile photo',     label: 'Profile photo',        missing: 'a profile photo' },
    social:   { title: 'Add your social links',   label: 'Social links',         missing: 'a public social link' },
    about:    { title: 'Tell us about you',       label: 'Bio and camera',       missing: 'a bio' },
    tags:     { title: 'What do you shoot?',      label: 'Specialization tags',  missing: 'tags' },
    location: { title: 'Personalise your feed',   label: 'Location',             missing: 'your location' }
  };
  var WHY = {
    photo: 'Your photo shows on your profile, in link previews and in search results. Profiles with a real face or logo are trusted more.',
    social: 'Public links show who you are, help search engines connect your accounts, and appear on your certificates.',
    about: 'Your bio is the text search engines show under your name, so a clear one brings the right visitors.',
    tags: 'Tags help people and search engines understand what you shoot.',
    location: 'Used only to personalise your feed with photographers, events and competitions near you.'
  };

  /* ---------------- environment ---------------- */
  function otherNudgeOpen() {
    return !!window.__pzgSupportNudgeOpen || !!window.__pzgLocationNudgeOpen || !!window.__pzgLoginNudgeOpen ||
      !!document.querySelector('.pzs-overlay, .pzg-nudge-overlay:not(.pzp-overlay), .modal.open');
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
  function ss(fn) { try { return fn(window.sessionStorage); } catch (e) { return null; } }
  function inCooldown() {
    if (!CONFIG.sessionCooldownMs) return false;
    return Date.now() - (+ss(function (s) { return s.getItem(CONFIG.closedKey); }) || 0) < CONFIG.sessionCooldownMs;
  }
  function markClosed() { ss(function (s) { s.setItem(CONFIG.closedKey, String(Date.now())); }); }
  function consumeSkipOnce() {
    return !!ss(function (s) { var v = s.getItem(CONFIG.skipOnceKey); if (v) s.removeItem(CONFIG.skipOnceKey); return v; });
  }
  function loadScript(src, test, cb) {
    if (test()) { cb(true); return; }
    var s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = function () { cb(!!test()); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }
  function ensureCropper(cb) {
    if (!document.getElementById('pzp-cropper-css') && !window.Cropper) {
      var l = document.createElement('link');
      l.id = 'pzp-cropper-css'; l.rel = 'stylesheet'; l.href = CONFIG.cropperCss;
      document.head.appendChild(l);
    }
    loadScript(CONFIG.cropperJs, function () { return !!window.Cropper; }, cb);
  }
  function ensureLocationNudge(cb) {
    loadScript(CONFIG.locationScriptUrl, function () { return !!window.PZGLocationNudge; }, cb);
  }
  function toWebP(canvas, maxBytes) {
    return new Promise(function (resolve, reject) {
      var q = 0.92, guard = 0;
      (function step() {
        canvas.toBlob(function (b) {
          if (!b) { reject(new Error('Could not process the image')); return; }
          if (b.size > maxBytes && q > 0.5 && guard++ < 14) { q = Math.max(0.5, q - 0.08); step(); return; }
          resolve(b);
        }, 'image/webp', q);
      })();
    });
  }
  function isAllowedImage(file) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (file.type && ['image/png', 'image/jpeg', 'image/jpg', 'image/heic', 'image/heif'].indexOf(file.type.toLowerCase()) > -1) return true;
    return ['png', 'jpg', 'jpeg', 'heic', 'heif'].indexOf(ext) > -1;
  }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzp-overlay{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzp-overlay *,.pzp-overlay *::before,.pzp-overlay *::after{box-sizing:border-box;}
.pzp-overlay [hidden]{display:none !important;}
.pzp-overlay.pzp-in{opacity:1;}
.pzp-card{position:relative;display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:880px;
  min-height:min(560px,92vh);max-height:min(94vh,740px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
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
  background:linear-gradient(180deg,rgba(10,16,30,.2) 0%,rgba(10,16,30,0) 24%,rgba(10,16,30,.88) 100%);}
.pzp-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.2);}
.pzp-why{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.55);}
.pzp-why p{margin:0 0 12px;font-size:15px;font-weight:800;letter-spacing:-.01em;}
.pzp-why ul{margin:0;padding:0;list-style:none;display:grid;gap:10px;}
.pzp-why li{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.45;font-weight:600;}
.pzp-why svg{flex:none;width:16px;height:16px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

.pzp-body{position:relative;display:flex;min-height:0;padding:32px 40px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.pzp-inner{width:100%;max-width:410px;margin:auto;}

.pzp-progress{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 36px 2px 0;font-size:12.5px;font-weight:700;color:#566072;}
.pzp-tag{padding:3px 10px;border-radius:999px;background:#f1f4f9;font-size:11.5px;font-weight:700;color:#566072;white-space:nowrap;}
.pzp-tag.pzp-req{background:#fff4dc;color:#7a4f0c;}
.pzp-dots{display:flex;gap:6px;margin:0 0 14px;}
.pzp-dot{flex:1;height:16px;padding:6px 0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.pzp-dot::before{content:"";display:block;height:4px;border-radius:99px;background:#e6ebf3;transition:background .15s ease;}
.pzp-dot.pzp-done::before{background:#2855a0;}
.pzp-dot.pzp-cur::before{background:#8fb0e6;}
.pzp-dot.pzp-done.pzp-cur::before{background:#2855a0;box-shadow:0 0 0 2px #cfdcf3;}

.pzp-banner{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#fff8ec;border:1px solid #f3dfb8;font-size:12.5px;line-height:1.5;color:#7a5410;}
.pzp-title{margin:0 0 8px;font-size:23px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#0f1420;outline:none;}
.pzp-lede{margin:0 0 14px;font-size:14px;line-height:1.6;color:#4b5667;}
.pzp-lede strong{color:#121620;}
.pzp-lede a,.pzp-fine a{color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzp-error{display:none;margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45;}
.pzp-error.pzp-show{display:block;}
.pzp-note{margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:12.5px;line-height:1.5;color:#4b5667;}
.pzp-statebox{display:flex;gap:10px;align-items:center;margin:0 0 14px;padding:11px 13px;border-radius:12px;background:#f1f7f3;border:1px solid #d9eadf;font-size:13px;color:#14402b;font-weight:600;}
.pzp-statebox.pzp-neutral{background:#f7f9fc;border-color:#e5eaf2;color:#4b5667;}
.pzp-statebox svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}

.pzp-field{margin:0 0 12px;}
.pzp-field label{display:flex;justify-content:space-between;margin:0 0 6px;font-size:12.5px;font-weight:700;color:#121620;}
.pzp-field label small{font-weight:600;color:#7a8494;}
.pzp-field input,.pzp-field select,.pzp-field textarea{display:block;width:100%;border:1px solid #d9dfe9;border-radius:12px;background:#fff;color:#121620;
  font:500 15px/1.4 "Manrope",system-ui,sans-serif;transition:border-color .15s ease,box-shadow .15s ease;}
.pzp-field input,.pzp-field select{height:44px;padding:0 14px;}
.pzp-field textarea{padding:11px 14px;resize:vertical;min-height:90px;}
.pzp-field input::placeholder,.pzp-field textarea::placeholder{color:#a0a9b8;}
.pzp-field input:focus,.pzp-field select:focus,.pzp-field textarea:focus{outline:none;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14);}
.pzp-addrow{display:flex;gap:8px;}
.pzp-addrow input{flex:1;min-width:0;}

.pzp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px;}
.pzp-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid #d9dfe9;border-radius:999px;background:#fff;color:#121620;cursor:pointer;
  font:600 13px/1.2 "Manrope",system-ui,sans-serif;-webkit-tap-highlight-color:transparent;transition:background .15s ease,border-color .15s ease;}
.pzp-chip:hover{border-color:#b8c4d8;background:#f6f8fb;}
.pzp-chip[aria-pressed="true"]{border-color:#2855a0;background:#eef3fb;color:#1d3f78;}
.pzp-chip.pzp-added{cursor:default;background:#eef3fb;border-color:#c9d8f0;color:#1d3f78;}
.pzp-chip button{border:0;background:none;padding:0 0 0 2px;cursor:pointer;color:#566072;font-size:16px;line-height:1;}

.pzp-links{display:grid;gap:8px;margin:0 0 14px;}
.pzp-linkrow{display:flex;gap:10px;align-items:center;padding:10px 13px;border:1px solid #e5eaf2;border-radius:12px;}
label.pzp-linkrow{cursor:pointer;}
.pzp-linkrow input{flex:none;width:17px;height:17px;margin:0;accent-color:#2855a0;cursor:pointer;}
.pzp-linkrow>div{min-width:0;flex:1;}
.pzp-linkrow b{display:block;font-size:13px;color:#121620;}
.pzp-linkrow span{display:block;font-size:12.5px;color:#6b7686;overflow-wrap:anywhere;}
.pzp-linkrow em{flex:none;font-style:normal;font-size:11.5px;font-weight:700;color:#7a8494;}
.pzp-linkrow.pzp-pub em{color:#1d6b43;}

.pzp-photo{display:flex;gap:16px;align-items:center;margin:0 0 14px;padding:14px;border:1.5px dashed #cfd7e4;border-radius:16px;background:#fafbfd;}
.pzp-photo.pzp-over{border-color:#2855a0;background:#eef3fb;}
.pzp-avatar{flex:none;width:92px;height:92px;border-radius:50%;overflow:hidden;background:#e6ebf3;display:grid;place-items:center;color:#8a95a8;}
.pzp-avatar img{width:100%;height:100%;object-fit:cover;display:block;}
.pzp-avatar svg{width:38px;height:38px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;}
.pzp-photo p{margin:0 0 8px;font-size:12.5px;line-height:1.5;color:#566072;}
.pzp-tips{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:5px;}
.pzp-tips li{padding-left:16px;position:relative;font-size:12.5px;color:#4b5667;}
.pzp-tips li::before{content:"";position:absolute;left:3px;top:7px;width:5px;height:5px;border-radius:50%;background:#8fb0e6;}
.pzp-crop{height:300px;margin:0 0 10px;border-radius:14px;overflow:hidden;background:#eef1f6;}
.pzp-crop img{display:block;max-width:100%;}
.pzp-crop .cropper-view-box,.pzp-crop .cropper-face{border-radius:50%;}

.pzp-nav{display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;}
.pzp-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 18px;cursor:pointer;text-decoration:none;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzp-primary{flex:1;min-width:130px;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzp-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzp-primary:disabled{opacity:.5;cursor:default;box-shadow:none;}
.pzp-ghost{background:transparent;color:#566072;padding:13px 12px;}
.pzp-ghost:hover:not(:disabled){background:#f1f4f9;color:#121620;}
.pzp-soft{flex:none;height:44px;padding:0 16px;background:#eef3fb;color:#1d3f78;}
.pzp-soft:hover:not(:disabled){background:#e1eaf8;}
.pzp-link{display:inline-block;margin:0 0 12px;padding:2px 0;border:0;background:none;cursor:pointer;font:600 12.5px/1.4 "Manrope",system-ui,sans-serif;color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzp-count{margin:-4px 0 10px;font-size:12px;color:#7a8494;text-align:right;}
.pzp-fine{margin:12px 0 0;padding-top:12px;border-top:1px solid #edf0f5;font-size:11.5px;line-height:1.6;color:#7a8494;}

.pzp-badge{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;margin:0 0 12px;background:#def3e6;color:#1d6b43;}
.pzp-badge.pzp-warn{background:#fdf0dc;color:#9a6412;}
.pzp-badge svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pzp-strength{margin:0 0 14px;}
.pzp-strength-top{display:flex;justify-content:space-between;margin:0 0 6px;font-size:12.5px;font-weight:700;color:#566072;}
.pzp-strength-bar{height:7px;border-radius:99px;background:#e6ebf3;overflow:hidden;}
.pzp-strength-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2855a0,#4c86e0);transition:width .6s cubic-bezier(.2,.8,.2,1);}
.pzp-crow{display:flex;align-items:center;gap:11px;padding:9px 0;border-bottom:1px solid #f0f3f8;}
.pzp-crow:last-of-type{border-bottom:0;}
.pzp-ci{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#eef1f6;color:#8a95a8;}
.pzp-ci svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;}
.pzp-ci.pzp-ok{background:#def3e6;color:#1d6b43;}
.pzp-ci.pzp-warn{background:#fdf0dc;color:#9a6412;}
.pzp-crow>div{flex:1;min-width:0;}
.pzp-crow b{display:block;font-size:13.5px;color:#121620;}
.pzp-crow>div span{display:block;font-size:12px;color:#6b7686;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.pzp-crow button{flex:none;border:0;background:#f1f4f9;color:#1d3f78;border-radius:9px;padding:7px 12px;cursor:pointer;font:700 12px/1 "Manrope",system-ui,sans-serif;}
.pzp-crow button:hover{background:#e3e9f3;}
.pzp-sugg{margin:12px 0 12px;padding:12px 13px;border-radius:12px;background:#f7f9fc;border:1px solid #e5eaf2;}
.pzp-sugg h3{margin:0 0 8px;font-size:12.5px;font-weight:800;color:#121620;}
.pzp-sugg div{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:5px 0;font-size:12.5px;line-height:1.5;color:#4b5667;}
.pzp-sugg button,.pzp-sugg a{flex:none;border:0;background:none;padding:0;cursor:pointer;font:700 12.5px/1.5 "Manrope",system-ui,sans-serif;color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzp-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzp-lock{overflow:hidden;}

@media (min-width:861px) and (max-height:760px){
  .pzp-body{padding:22px 40px;}
  .pzp-title{font-size:21px;}
}
@media (max-width:860px){
  .pzp-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:520px;min-height:0;overflow-y:auto;overscroll-behavior:contain;}
  .pzp-visual{height:72px;padding:14px 20px;justify-content:flex-start;}
  .pzp-why{display:none;}
  .pzp-body{padding:18px 22px calc(18px + env(safe-area-inset-bottom));overflow:visible;}
  .pzp-field input,.pzp-field select,.pzp-field textarea{font-size:16px;}
}
@media (max-width:560px){
  .pzp-overlay{align-items:flex-end;padding:0;}
  .pzp-card{max-width:none;max-height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzp-title{font-size:20px;}
  .pzp-primary{flex-basis:100%;order:-1;}
}
@media (prefers-reduced-motion:reduce){.pzp-overlay,.pzp-card,.pzp-strength-bar i{transition:none !important;}}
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

  var ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    dash: '<path d="M6 12h12"/>'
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
      '<div class="pzp-why"><p>Why we ask</p><ul>' +
        '<li>' + svg('check') + '<span>So your profile performs well here and on search engines like Google</span></li>' +
        '<li>' + svg('check') + '<span>A photo and a public social link are needed to enter contests</span></li>' +
        '<li>' + svg('check') + '<span>Real details make photographers and organisers trust your profile</span></li>' +
        '<li>' + svg('check') + '<span>Skip anything and finish later in Settings</span></li>' +
      '</ul></div>' +
    '</aside>' +
    '<div class="pzp-body"><div class="pzp-inner"><div class="pzp-main" aria-live="polite"></div></div></div>' +
    '<input type="file" id="pzpFile" accept="image/png,image/jpeg,image/heic,image/heif" hidden>' +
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
    var required = data.required || [];
    var ctx = { flow: [], idx: 0, view: 'step', links: [], linkMode: 'username', tags: (data.tags.selected || []).slice(),
                changed: false, fresh: false, fromSummary: false, locReady: false, locResult: null,
                cropper: null, cropUrl: null, cropFile: null };

    function S() { return data.status; }
    function isReq(k) { return required.indexOf(k) > -1; }
    function isDone(k) { return k === 'location' ? data.location.state !== 'none' : !!S()[k]; }
    function setLoc(state, city, country) {
      data.location = { state: state, city: state === 'configured' ? (city || data.location.city || '') : '', country: state === 'configured' ? (country || data.location.country || '') : (data.location.country || '') };
      S().location = state;
    }
    function missingRequired() { return required.filter(function (k) { return !isDone(k); }); }

    var overlay = buildShell();
    var card = overlay.querySelector('.pzp-card');
    var body = overlay.querySelector('.pzp-body');
    var main = overlay.querySelector('.pzp-main');
    var fileInput = overlay.querySelector('#pzpFile');
    var prevFocus = document.activeElement;

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzp-lock');   // own class: the location nudge removes pzc-lock / pzg-nudge-lock on close
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgProfileSetupOpen = true;
    emit('shown', { mode: o.mode });

    var closed = false, working = false;

    /* ---- plumbing ---- */
    function destroyCrop() {
      if (ctx.cropper) { try { ctx.cropper.destroy(); } catch (e) { /* ignore */ } ctx.cropper = null; }
      if (ctx.cropUrl) { URL.revokeObjectURL(ctx.cropUrl); ctx.cropUrl = null; }
    }
    function render(html, focusTitle) {
      destroyCrop();
      main.innerHTML = html;
      body.scrollTop = 0;
      if (focusTitle) {
        var h = main.querySelector('#pzpTitle');
        if (h) { try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
      }
    }
    function head(key) {
      var n = ctx.flow.length, dots = '';
      for (var i = 0; i < n; i++) {
        var k = ctx.flow[i];
        dots += '<button type="button" class="pzp-dot ' + (isDone(k) ? 'pzp-done ' : '') + (i === ctx.idx ? 'pzp-cur' : '') + '" data-act="goto" data-i="' + i + '" aria-label="Go to step ' + (i + 1) + ': ' + esc(STEP[k].label) + '"></button>';
      }
      var req = isReq(key);
      return '<div class="pzp-progress"><span>Step ' + (ctx.idx + 1) + ' of ' + n + '</span>' +
        '<span class="pzp-tag' + (req ? ' pzp-req' : '') + '">' + (req ? 'Needed for contests' : 'Optional') + '</span></div>' +
        '<div class="pzp-dots">' + dots + '</div>' +
        (ctx.idx === 0 && o.reason === 'contest' ? '<p class="pzp-banner">Finish the required steps to enter contests. It only takes a minute.</p>' : '') +
        '<h2 class="pzp-title" id="pzpTitle" tabindex="-1">' + STEP[key].title + '</h2>';
    }
    function err() { return '<div class="pzp-error" id="pzpError" role="alert"></div>'; }
    function why(k) { return '<p class="pzp-note"><strong>Why we ask:</strong> ' + WHY[k] + '</p>'; }
    function nav(label, act, disabled, ghost) {
      var back = (ctx.idx > 0 || ctx.fromSummary) ? '<button type="button" class="pzp-btn pzp-ghost" data-act="back">Back</button>' : '';
      return '<div class="pzp-nav">' + back +
        '<button type="button" class="pzp-btn pzp-ghost" id="pzpGhost" data-act="next"' + (act === 'next' ? ' hidden' : '') + '>' + esc(ghost) + '</button>' +
        '<button type="button" class="pzp-btn pzp-primary" id="pzpPrimary" data-act="' + act + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button></div>';
    }
    function setNav(label, act, disabled, ghost) {
      var p = main.querySelector('#pzpPrimary'), g = main.querySelector('#pzpGhost');
      if (p) { p.textContent = label; p.setAttribute('data-act', act); p.disabled = !!disabled; }
      if (g) { g.textContent = ghost; g.hidden = act === 'next'; }
    }
    function showError(m) { var e = main.querySelector('#pzpError'); if (e) { e.textContent = m; e.classList.add('pzp-show'); } }
    function clearError() { var e = main.querySelector('#pzpError'); if (e) { e.textContent = ''; e.classList.remove('pzp-show'); } }
    function setBusy(label) {
      working = true;
      main.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      var p = main.querySelector('#pzpPrimary');
      if (p) p.textContent = label || 'Saving\u2026';
    }
    function fail(m, again) {
      working = false;
      (again || renderStep)();
      showError(m || 'Something went wrong. Please try again.');
    }
    function done(key) { ctx.changed = true; }   // anything saved flags a refresh of the page behind on close

    /* ---- navigation ---- */
    function renderStep() {
      ctx.view = 'step';
      var k = ctx.flow[ctx.idx];
      if (k === 'photo') viewPhoto();
      else if (k === 'social') viewSocial();
      else if (k === 'about') viewAbout();
      else if (k === 'tags') viewTags();
      else viewLocation();
    }
    function next() {
      if (working) return;
      ctx.idx++;
      if (ctx.idx >= ctx.flow.length) viewSummary(); else renderStep();
    }
    function back() {
      if (working) return;
      if (ctx.idx > 0) { ctx.idx--; renderStep(); }
      else if (ctx.fromSummary) viewSummary();
    }
    function gotoStep(i) { if (working || i < 0 || i >= ctx.flow.length) return; ctx.idx = i; renderStep(); }

    /* ---- PHOTO ---- */
    function viewPhoto() {
      var a = data.avatar, has = !!S().photo;
      render(head('photo') + err() +
        '<p class="pzp-lede">' + (has ? 'Your photo is set. You can change it any time.' : 'Add a clear photo of yourself or your logo. You\u2019ll crop it to a square next.') + '</p>' +
        '<div class="pzp-photo" id="pzpDrop"><div class="pzp-avatar">' + (a.url ? '<img src="' + esc(a.url) + '" alt="Your profile photo">' : svg('user')) + '</div>' +
          '<div><p>' + (has ? 'Drop a new image here or' : 'Drop an image here or') + '</p><button type="button" class="pzp-btn pzp-soft" data-act="photo-pick">' + (has ? 'Change photo' : 'Choose photo') + '</button></div></div>' +
        '<ul class="pzp-tips"><li>Face the camera in good light, or use your logo</li><li>Square works best; JPG, PNG or HEIC, up to 30 MB</li></ul>' +
        why('photo') + nav(has ? 'Next' : 'Choose photo', has ? 'next' : 'photo-pick', false, 'Skip for now'), true);
    }
    function handleFile(file) {
      if (!file || working) return;
      if (!isAllowedImage(file)) { showErrorSoft('Please choose a JPG, PNG or HEIC image.'); return; }
      if (file.size > CONFIG.maxPickBytes) { showErrorSoft('That file is too large. The maximum is 30 MB.'); return; }
      startCrop(file);
    }
    function showErrorSoft(m) { if (!main.querySelector('#pzpError')) viewPhoto(); showError(m); }
    function startCrop(file) {
      ctx.cropFile = file;
      render(head('photo') + err() +
        '<div class="pzp-crop"><img id="pzpCropImg" alt="Crop your photo"></div>' +
        '<p class="pzp-note">Drag to move, scroll or pinch to zoom. Your photo is saved as a square.</p>' +
        '<div class="pzp-nav"><button type="button" class="pzp-btn pzp-ghost" data-act="photo-cancel">Cancel</button>' +
        '<button type="button" class="pzp-btn pzp-ghost" data-act="photo-pick">Choose another</button>' +
        '<button type="button" class="pzp-btn pzp-primary" id="pzpPrimary" data-act="photo-save" disabled>Save photo</button></div>', true);
      ctx.cropUrl = URL.createObjectURL(file);
      ensureCropper(function (ok) {
        if (closed || !ctx.cropUrl) return;
        if (!ok) { showError('We couldn\u2019t load the photo editor. Check your connection and try again.'); return; }
        var img = main.querySelector('#pzpCropImg');
        if (!img) return;
        img.onerror = function () { showError('That image couldn\u2019t be opened. Try a JPG or PNG.'); };
        img.onload = function () {
          if (ctx.cropper) ctx.cropper.destroy();
          ctx.cropper = new window.Cropper(img, {
            aspectRatio: 1, viewMode: 1, dragMode: 'move', autoCropArea: 0.95, responsive: true, background: false, checkCrossOrigin: false,
            ready: function () { var p = main.querySelector('#pzpPrimary'); if (p) p.disabled = false; }
          });
        };
        img.src = ctx.cropUrl;
      });
    }
    function savePhoto() {
      if (!ctx.cropper || working) return;
      var canvas = ctx.cropper.getCroppedCanvas({ maxWidth: 1600, maxHeight: 1600, imageSmoothingQuality: 'high' });
      if (!canvas) { showError('Could not crop that image. Try another photo.'); return; }
      clearError();
      var file = ctx.cropFile;
      setBusy('Uploading\u2026');
      toWebP(canvas, CONFIG.maxUploadBytes).then(function (blob) {
        var fd = new FormData();
        fd.append('file', blob, 'avatar.webp'); fd.append('type', 'profile'); fd.append('key', data.avatar.key);
        return fetch(CONFIG.uploadUrl, { method: 'POST', body: fd }).then(function (r) {
          if (!r.ok) throw new Error('upload failed (' + r.status + ')');
          return r.json();
        });
      }).then(function (res) {
        if (!res || !res.url) throw new Error('no URL returned');
        var versioned = res.url + '?v=' + Date.now();
        return fetch(CONFIG.updateAvatarUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ avatar_url: versioned }) })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (!j.success) throw new Error(j.error || 'Could not save your photo'); return versioned; });
      }).then(function (url) {
        if (closed) return;
        working = false; data.avatar.url = url; S().photo = true; done('photo');
        next();
      }).catch(function (e) {
        if (closed) return;
        fail('Upload failed: ' + e.message, function () { startCrop(file); });
      });
    }

    /* ---- SOCIAL ---- */
    function platOpt() { var sel = main.querySelector('#pzpPlat'); return sel ? sel.options[sel.selectedIndex] : null; }
    function viewSocial() {
      var s = data.social, h = head('social') + err();
      h += '<p class="pzp-lede">' + (S().social
        ? 'Your social links are set. Add more if you like: each public account makes your profile more trustworthy.'
        : 'Contests need <strong>at least one public social link</strong>, like Instagram or Facebook. A website alone doesn\u2019t count.') + '</p>';
      if (s.existing.length) {
        h += '<div class="pzp-links">' + s.existing.map(function (l) {
          return l.is_public
            ? '<div class="pzp-linkrow pzp-pub"><div><b>' + esc(l.label) + '</b><span>' + esc(l.value) + '</span></div><em>Public</em></div>'
            : '<label class="pzp-linkrow"><input type="checkbox" class="pzp-pick" value="' + esc(l.platform) + '"><div><b>' + esc(l.label) + '</b><span>' + esc(l.value) + '</span></div><em>Private. Tick to make public</em></label>';
        }).join('') + '</div>';
      }
      h += '<div class="pzp-chips">' + s.platforms.slice(0, 5).map(function (p) {
        return '<button type="button" class="pzp-chip" data-act="plat" data-p="' + esc(p.key) + '" aria-pressed="false">' + esc(p.label) + '</button>';
      }).join('') + '</div>' +
        '<div class="pzp-field"><label for="pzpPlat">Platform</label><select id="pzpPlat">' +
          s.platforms.map(function (p) { return '<option value="' + esc(p.key) + '" data-type="' + esc(p.type) + '">' + esc(p.label) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="pzp-field"><label for="pzpVal"><span id="pzpValLabel">Username</span></label>' +
          '<div class="pzp-addrow"><input type="text" id="pzpVal" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="username">' +
          '<button type="button" class="pzp-btn pzp-soft" data-act="social-add">Add</button></div></div>' +
        '<button type="button" class="pzp-link" data-act="social-mode" id="pzpMode">Use a full link instead</button>' +
        '<div class="pzp-chips" id="pzpAdded"></div>' +
        '<div class="pzp-field"><label for="pzpSite">Website or portfolio <small>optional</small></label><input type="url" id="pzpSite" placeholder="https://yourwebsite.com" value="' + esc(s.portfolio || '') + '"></div>' +
        why('social') + nav('Save and continue', 'social-save', true, S().social ? 'Next' : 'Skip for now');
      render(h, true);
      ctx.linkMode = 'username'; syncPlatform(); renderAdded(); refreshSocial();
    }
    function syncPlatform() {
      var opt = platOpt(); if (!opt) return;
      var type = opt.getAttribute('data-type'), inp = main.querySelector('#pzpVal'), lab = main.querySelector('#pzpValLabel'), tog = main.querySelector('#pzpMode');
      main.querySelectorAll('[data-act="plat"]').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-p') === main.querySelector('#pzpPlat').value ? 'true' : 'false'); });
      if (type === 'phone') { lab.textContent = opt.text + ' number'; inp.type = 'tel'; inp.placeholder = 'With country code, e.g. 8801XXXXXXXXX'; tog.hidden = true; return; }
      if (type === 'username_display_only') { lab.textContent = 'Username'; inp.type = 'text'; inp.placeholder = 'username'; tog.hidden = true; return; }
      tog.hidden = false;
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
    }
    function addLink() {
      var inp = main.querySelector('#pzpVal'), opt = platOpt();
      if (!inp || !opt) return;
      var v = inp.value.trim(); if (!v) return;
      var type = opt.getAttribute('data-type');
      var mode = (type === 'username' && (ctx.linkMode === 'link' || /^https?:\/\//i.test(v))) ? 'link' : 'username';
      var key = main.querySelector('#pzpPlat').value;
      ctx.links = ctx.links.filter(function (l) { return l.platform !== key; });
      ctx.links.push({ platform: key, label: opt.text, value: v, mode: mode });
      inp.value = ''; clearError(); renderAdded(); refreshSocial();
    }
    function socialWork() {
      var inp = main.querySelector('#pzpVal'), site = main.querySelector('#pzpSite');
      var picks = main.querySelectorAll('.pzp-pick:checked').length;
      var siteChanged = site && site.value.trim() !== '' && site.value.trim() !== (data.social.portfolio || '');
      return picks > 0 || ctx.links.length > 0 || (inp && inp.value.trim() !== '') || siteChanged;
    }
    function refreshSocial() {
      if (socialWork()) setNav('Save and continue', 'social-save', false, S().social ? 'Next' : 'Skip for now');
      else if (S().social) setNav('Next', 'next', false, 'Next');
      else setNav('Save and continue', 'social-save', true, 'Skip for now');
    }
    function saveSocial() {
      addLink();
      var picks = [].map.call(main.querySelectorAll('.pzp-pick:checked'), function (c) { return c.value; });
      var site = main.querySelector('#pzpSite').value.trim();
      var siteChanged = site !== '' && site !== (data.social.portfolio || '');
      if (!picks.length && !ctx.links.length && !siteChanged) { next(); return; }
      var payload = { links: JSON.stringify(ctx.links.map(function (l) { return { platform: l.platform, value: l.value, mode: l.mode }; })), public_existing: JSON.stringify(picks) };
      if (siteChanged) payload.portfolio = site;
      setBusy();
      api(o.csrf, 'save_social', payload).then(function (r) {
        if (closed) return;
        if (r && r.success) {
          working = false;
          data.status = r.status;
          data.social.existing = r.social.existing; data.social.total = r.social.total; data.social.public = r.social.public; data.social.portfolio = r.social.portfolio;
          ctx.links = []; done('social'); next();
        } else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    /* ---- ABOUT ---- */
    function aboutVals() {
      return { bio: main.querySelector('#pzpBio').value, cam: main.querySelector('#pzpCam').value, style: main.querySelector('#pzpStyle').value };
    }
    function viewAbout() {
      var a = data.about;
      render(head('about') + err() +
        '<p class="pzp-lede">' + (S().about ? 'Your bio is in. Tweak it any time.' : 'A line or two about your photography. It shows on your profile.') + '</p>' +
        '<div class="pzp-field"><label for="pzpBio">Bio <small id="pzpBioCount">0 / 700</small></label>' +
          '<textarea id="pzpBio" maxlength="700" placeholder="e.g. Street and travel photographer based in Sylhet.">' + esc(a.bio) + '</textarea></div>' +
        '<div class="pzp-field"><label for="pzpCam">Camera <small>optional</small></label><input type="text" id="pzpCam" maxlength="100" value="' + esc(a.camera_model) + '" placeholder="e.g. Canon EOS R6"></div>' +
        '<div class="pzp-field"><label for="pzpStyle">Photography style <small>optional</small></label><input type="text" id="pzpStyle" maxlength="100" value="' + esc(a.photography_style) + '" placeholder="e.g. Documentary, natural light"></div>' +
        why('about') + nav('Save and continue', 'about-save', true, S().about ? 'Next' : 'Skip for now'), true);
      refreshAbout();
    }
    function refreshAbout() {
      var bio = main.querySelector('#pzpBio'); if (!bio) return;
      var v = aboutVals(), a = data.about;
      main.querySelector('#pzpBioCount').textContent = v.bio.length + ' / 700';
      var changed = v.bio !== a.bio || v.cam !== a.camera_model || v.style !== a.photography_style;
      var any = v.bio.trim() || v.cam.trim() || v.style.trim();
      if (changed && any) setNav('Save and continue', 'about-save', false, S().about ? 'Next' : 'Skip for now');
      else if (!changed && S().about) setNav('Next', 'next', false, 'Next');
      else setNav('Save and continue', 'about-save', true, 'Skip for now');
    }
    function saveAbout() {
      var v = aboutVals();
      setBusy();
      api(o.csrf, 'save_about', { bio: v.bio, camera_model: v.cam, photography_style: v.style }).then(function (r) {
        if (closed) return;
        if (r && r.success) {
          working = false; data.status = r.status;
          data.about.bio = v.bio.trim(); data.about.camera_model = v.cam.trim(); data.about.photography_style = v.style.trim();
          done('about'); next();
        } else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    /* ---- TAGS ---- */
    function tagsChanged() {
      var a = (data.tags.selected || []).slice().sort().join('|'), b = ctx.tags.slice().sort().join('|');
      return a !== b;
    }
    function viewTags() {
      var t = data.tags, max = t.max || 8;
      render(head('tags') + err() +
        '<p class="pzp-lede">Pick up to ' + max + '. They help people and search engines find your work.</p>' +
        '<div class="pzp-chips">' + t.options.map(function (x) {
          return '<button type="button" class="pzp-chip" data-act="tag" data-tag="' + esc(x) + '" aria-pressed="' + (ctx.tags.indexOf(x) > -1) + '">' + esc(x) + '</button>';
        }).join('') + '</div>' +
        '<p class="pzp-count" id="pzpTagCount"></p>' +
        '<p class="pzp-note">Want more tags? The full list is in Settings.</p>' +
        why('tags') + nav('Save and continue', 'tags-save', true, S().tags ? 'Next' : 'Skip for now'), true);
      refreshTags();
    }
    function refreshTags() {
      var c = main.querySelector('#pzpTagCount'); if (!c) return;
      c.textContent = ctx.tags.length + ' / ' + (data.tags.max || 8) + ' selected';
      if (tagsChanged() && ctx.tags.length) setNav('Save and continue', 'tags-save', false, S().tags ? 'Next' : 'Skip for now');
      else if (!tagsChanged() && S().tags) setNav('Next', 'next', false, 'Next');
      else setNav('Save and continue', 'tags-save', true, 'Skip for now');
    }
    function saveTags() {
      setBusy();
      api(o.csrf, 'save_tags', { tags: JSON.stringify(ctx.tags) }).then(function (r) {
        if (closed) return;
        if (r && r.success) { working = false; data.status = r.status; data.tags.selected = ctx.tags.slice(); done('tags'); next(); }
        else fail(r && r.error);
      }).catch(function () { if (!closed) fail('Network error. Please check your connection and try again.'); });
    }

    /* ---- LOCATION (always offered) ---- */
    function viewLocation() {
      var L = data.location, st = L.state, box = '';
      if (st === 'configured') box = '<div class="pzp-statebox">' + svg('check') + '<span>Location set: ' + esc([L.city, L.country].filter(Boolean).join(', ') || 'saved') + '</span></div>';
      else if (st === 'ip') box = '<div class="pzp-statebox pzp-neutral">' + svg('dash') + '<span>You\u2019re using your IP address for now.</span></div>';
      var label = st === 'configured' ? 'Update location' : 'Configure location';
      render(head('location') + box +
        '<p class="pzp-lede">Share your location once and your feed shows photographers, events and competitions <strong>near you</strong>. You choose what is shared, and it opens in a small window on top of this one.</p>' +
        (ctx.locReady ? '' : '<p class="pzp-note">Location settings are loading\u2026 If this stays, you can set it later in Settings.</p>') +
        why('location') + nav(label, 'loc-open', !ctx.locReady, st === 'none' ? 'Skip for now' : 'Next'), true);
    }
    // The location nudge reports twice: when it finishes (still open) and when it closes. We act on the close.
    function onLocationEvent(e) {
      var d = (e && e.detail) || {}, a = d.action;
      if (closed || (a !== 'saved' && a !== 'kept' && a !== 'declined')) return;
      if (window.__pzgLocationNudgeOpen) { ctx.locResult = { a: a, city: d.city, country: d.country }; return; }
      var r = ctx.locResult || { a: a, city: d.city, country: d.country };
      ctx.locResult = null;
      if (r.a === 'declined') setLoc('ip'); else setLoc('configured', r.city, r.country);
      setTimeout(function () {
        if (closed) return;
        if (ctx.view === 'step' && ctx.flow[ctx.idx] === 'location') next();
        else if (ctx.view === 'summary') viewSummary();
      }, 250);
    }
    window.addEventListener('pzg:location-nudge', onLocationEvent);
    ensureLocationNudge(function (ok) {
      ctx.locReady = ok;
      if (!closed && ctx.view === 'step' && ctx.flow[ctx.idx] === 'location') viewLocation();
    });

    /* ---- SUMMARY / CHECKLIST ---- */
    function suggestions() {
      var s = [], pubN = data.social.existing.filter(function (l) { return l.is_public; }).length, bio = (data.about.bio || '').trim();
      if (S().social && pubN < 3) s.push({ t: 'Link more accounts. Each public link helps search engines connect your profiles and shows on your certificates.', k: 'social', b: 'Add link' });
      if (!data.social.portfolio) s.push({ t: 'Add your website or portfolio so people can see more of your work.', k: 'social', b: 'Add website' });
      if (!bio) s.push({ t: 'Write a short bio. It\u2019s the text search engines show under your name.', k: 'about', b: 'Write bio' });
      else if (bio.length < 80) s.push({ t: 'Expand your bio to two or three sentences: what you shoot, where, and your style.', k: 'about', b: 'Edit bio' });
      if (!data.about.camera_model) s.push({ t: 'Add your camera so people know your gear.', k: 'about', b: 'Add camera' });
      if (ctx.tags.length < 3) s.push({ t: 'Pick at least three tags so people and search can find your work.', k: 'tags', b: 'Pick tags' });
      if (data.photoCount === 0) s.push({ t: 'Upload your first photo to the gallery.', href: '/upload_image', b: 'Upload' });
      return s.slice(0, 3);
    }
    function detail(k) {
      var pub = data.social.existing.filter(function (l) { return l.is_public; }).length;
      if (k === 'photo') return isDone(k) ? 'Added' : 'Needed for contests';
      if (k === 'social') return isDone(k) ? pub + ' public link' + (pub === 1 ? '' : 's') : 'Needed for contests';
      if (k === 'about') return isDone(k) ? 'Added' : 'Optional';
      if (k === 'tags') return isDone(k) ? ctx.tags.length + ' selected' : 'Optional';
      var L = data.location;
      return L.state === 'configured' ? ([L.city, L.country].filter(Boolean).join(', ') || 'Configured') : (L.state === 'ip' ? 'Using your IP address' : 'Optional');
    }
    function viewSummary() {
      ctx.view = 'summary';
      var miss = missingRequired(), ok = !miss.length;
      var doneCount = ORDER.filter(function (k) { return k === 'location' ? data.location.state === 'configured' : !!S()[k]; }).length;
      var pct = Math.round(doneCount / ORDER.length * 100);
      var title = ok ? (ctx.fresh ? 'Your basic info is already entered' : 'You\u2019re all set') : 'Almost there';
      var lede = ok ? 'Everything contests ask for is in place. Review or improve anything below.'
        : 'You can finish later, but to enter contests you still need ' + miss.map(function (k) { return STEP[k].missing; }).join(' and ') + '.';
      var rows = ORDER.map(function (k) {
        var d = isDone(k), warn = !d && isReq(k);
        return '<div class="pzp-crow"><span class="pzp-ci ' + (d ? 'pzp-ok' : (warn ? 'pzp-warn' : '')) + '">' + svg(d ? 'check' : (warn ? 'alert' : 'dash')) + '</span>' +
          '<div><b>' + esc(STEP[k].label) + '</b><span>' + esc(detail(k)) + '</span></div>' +
          '<button type="button" data-act="edit" data-k="' + k + '">' + (d ? 'Edit' : 'Add') + '</button></div>';
      }).join('');
      var sg = suggestions();
      var sugg = sg.length ? '<div class="pzp-sugg"><h3>Make your profile stronger</h3>' + sg.map(function (x) {
        return '<div><span>' + esc(x.t) + '</span>' + (x.href ? '<a href="' + esc(x.href) + '">' + esc(x.b) + '</a>' : '<button type="button" data-act="edit" data-k="' + x.k + '">' + esc(x.b) + '</button>') + '</div>';
      }).join('') + '</div>' : '';
      render('<div class="pzp-badge ' + (ok ? '' : 'pzp-warn') + '">' + svg(ok ? 'check' : 'alert') + '</div>' +
        '<h2 class="pzp-title" id="pzpTitle" tabindex="-1">' + title + '</h2><p class="pzp-lede">' + lede + '</p>' +
        '<div class="pzp-strength"><div class="pzp-strength-top"><span>Profile strength</span><span>' + pct + '%</span></div><div class="pzp-strength-bar"><i style="width:' + pct + '%"></i></div></div>' +
        rows + sugg +
        '<p class="pzp-fine">We ask for these details so your profile performs well on PhotoZone Graphy and on search engines. Your photo, bio, tags and public links are what search results and link previews show. Change anything later in <a href="' + CONFIG.settingsUrl + '">Settings</a>.</p>' +
        '<div class="pzp-nav">' + (ok
          ? '<button type="button" class="pzp-btn pzp-primary" data-act="finish">Done</button>'
          : '<button type="button" class="pzp-btn pzp-ghost" data-act="finish">Close</button><button type="button" class="pzp-btn pzp-primary" data-act="resume">Continue setup</button>') + '</div>', true);
    }
    function editFromSummary(k) {
      ctx.fresh = false; ctx.fromSummary = true;
      ctx.flow = ORDER.slice(); ctx.idx = ORDER.indexOf(k);
      renderStep();
    }

    /* ---- start ---- */
    ctx.flow = ORDER.filter(function (k) { return (data.steps || []).indexOf(k) > -1 || k === 'location'; });
    if (!missingRequired().length && o.mode === 'manual') { ctx.fresh = true; ctx.fromSummary = true; viewSummary(); }
    else renderStep();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzp-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    function shouldReload() {
      var p = window.location.pathname.toLowerCase();
      return p.indexOf('/user/settings') === 0 || p === ('/profile/' + encodeURIComponent(o.username || '').toLowerCase());
    }
    function close(reason) {
      if (closed) return;
      closed = true;
      destroyCrop();
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pzg:location-nudge', onLocationEvent);
      overlay.classList.remove('pzp-in');
      document.body.classList.remove('pzp-lock');
      document.body.style.paddingRight = prevPad;
      isOpen = false;
      window.__pzgProfileSetupOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      if (o.mode === 'auto') markClosed();
      emit(missingRequired().length ? reason : 'completed');
      if (ctx.changed && shouldReload()) {
        ss(function (s) { s.setItem(CONFIG.skipOnceKey, '1'); });   // refresh the page behind, without re-opening this
        setTimeout(function () { window.location.reload(); }, 340);
      }
    }

    function onKey(e) {
      if (window.__pzgLocationNudgeOpen) return;   // the location nudge on top owns Escape and Tab while it is open
      if (e.key === 'Escape') { e.preventDefault(); if (!working) close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled]):not([hidden]),input:not([disabled]):not([hidden]),select:not([disabled]),textarea:not([disabled])');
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
      if (act === 'close' || act === 'finish') close('dismissed');
      else if (act === 'next') next();
      else if (act === 'back') back();
      else if (act === 'goto') gotoStep(parseInt(t.getAttribute('data-i'), 10));
      else if (act === 'edit') editFromSummary(t.getAttribute('data-k'));
      else if (act === 'resume') { ctx.fromSummary = false; ctx.flow = ORDER.filter(function (k) { return !isDone(k) || k === 'location'; }); ctx.idx = 0; renderStep(); }
      else if (act === 'photo-pick') fileInput.click();
      else if (act === 'photo-cancel') viewPhoto();
      else if (act === 'photo-save') savePhoto();
      else if (act === 'plat') { main.querySelector('#pzpPlat').value = t.getAttribute('data-p'); syncPlatform(); main.querySelector('#pzpVal').focus(); }
      else if (act === 'social-add') { addLink(); main.querySelector('#pzpVal').focus(); }
      else if (act === 'social-remove') { ctx.links.splice(parseInt(t.getAttribute('data-i'), 10), 1); renderAdded(); refreshSocial(); }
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
      else if (act === 'loc-open') { if (window.PZGLocationNudge) window.PZGLocationNudge.open(); }
    });
    card.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'pzpFile') { var f = t.files && t.files[0]; t.value = ''; handleFile(f); }
      else if (t.id === 'pzpPlat') syncPlatform();
      else if (t.classList && t.classList.contains('pzp-pick')) refreshSocial();
    });
    card.addEventListener('input', function (e) {
      var id = e.target.id;
      if (id === 'pzpBio' || id === 'pzpCam' || id === 'pzpStyle') refreshAbout();
      else if (id === 'pzpVal' || id === 'pzpSite') refreshSocial();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'pzpVal') { e.preventDefault(); addLink(); }
    });
    card.addEventListener('dragover', function (e) {
      var z = e.target.closest && e.target.closest('#pzpDrop');
      if (z) { e.preventDefault(); z.classList.add('pzp-over'); }
    });
    card.addEventListener('dragleave', function (e) {
      var z = e.target.closest && e.target.closest('#pzpDrop');
      if (z) z.classList.remove('pzp-over');
    });
    card.addEventListener('drop', function (e) {
      var z = e.target.closest && e.target.closest('#pzpDrop');
      if (!z) return;
      e.preventDefault(); z.classList.remove('pzp-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
  }

  /* ---------------- auto loop: 3 seconds after every page load ---------------- */
  function attempt() {
    timer = null;
    if (isOpen || busy) return;
    if (document.hidden) { onVisible(attempt); return; }              // don't open in a background tab
    if (otherNudgeOpen()) { onOthersClear(attempt); return; }         // never stack on another nudge or modal
    if (userTyping()) { timer = setTimeout(attempt, 4000); return; }  // never interrupt typing

    busy = true;
    getStatus().then(function (d) {
      if (!d || !d.loggedIn || !(d.profileSetup && d.profileSetup.pending)) { busy = false; return; }
      return api(d.csrfToken, 'state').then(function (r) {
        busy = false;
        if (!r || !r.success) return;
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
      if (!d || !d.loggedIn || !(d.profileSetup && d.profileSetup.pending)) return;   // nothing required is missing: no timers at all
      timer = setTimeout(attempt, CONFIG.firstDelayMs);
    }).catch(function () {
      if (tries < 2) setTimeout(function () { boot(tries + 1); }, CONFIG.statusRetryMs);
    });
  }

  function init() {
    if (consumeSkipOnce()) return;                       // we just refreshed the page ourselves after a save
    if (CONFIG.EXCLUDE.test(window.location.pathname)) return;
    if (inCooldown()) return;
    boot(0);
  }

  window.PZGProfileSetup = {
    // On demand: the Settings button, or a contest page that just blocked an entry. Returns a Promise.
    open: function (opts) {
      opts = opts || {};
      if (isOpen) return Promise.resolve();
      return getStatus().then(function (d) {
        if (!d || !d.loggedIn) { if (window.PZGAuth) window.PZGAuth.require(); else window.location.href = '/auth/login'; return; }
        return api(d.csrfToken, 'state').then(function (r) {
          if (!r || !r.success) { window.alert((r && r.error) || 'Something went wrong. Please try again.'); return; }
          openModal({ mode: 'manual', data: r, csrf: d.csrfToken, username: d.username, reason: opts.reason || '' });
        });
      }).catch(function () {
        window.alert('We couldn\u2019t reach the server. Please check your connection and try again.');
      });
    },
    // { pending, total, done, missing:[labels] } for a status line (e.g. the Settings card)
    summary: function () {
      return getStatus().then(function (d) {
        var p = d && d.loggedIn && d.profileSetup;
        if (!p) return null;
        var inc = p.steps || [], total = p.total || ORDER.length;
        return { pending: !!p.pending, total: total, done: total - inc.length,
                 missing: inc.filter(function (k) { return (p.required || []).indexOf(k) > -1; }).map(function (k) { return STEP[k] ? STEP[k].missing : k; }) };
      }).catch(function () { return null; });
    },
    isActive: function () { return true; },   // location-nudge.js asks this: the setup flow owns the location prompt
    reset: function () { ss(function (s) { s.removeItem(CONFIG.closedKey); s.removeItem(CONFIG.skipOnceKey); }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
