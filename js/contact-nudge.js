/**
 * contact-nudge.js  (PhotoZone Graphy)  "Contact / book a meeting"   v1
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/contact-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/contact-nudge.js" defer></script>
 * Include on profile pages and on /user/settings (for the preview button).
 * After uploading a new version, purge the Cloudflare cache or add ?v=1.
 *
 * It only draws the form. Every rule (who may contact whom, limits, offline-meeting country rule,
 * review of custom messages, email, notifications) is enforced by /auth/contact-ajax.php.
 *
 * ENTRY POINTS
 *   - Profile page: if window.CFG.pzbContact is true, a "Contact" button is added to .profile-action-row.
 *   - Any element with data-pzb-open="<username>" opens the form on click.
 *   - PZBContact.open('username')                 open for a photographer
 *   - PZBContact.open('myusername', {preview:true})  preview (owner, or a free member seeing the locked feature)
 *
 * EVENTS  window 'pzg:contact-nudge'  detail.action: shown | sent | queued | closed
 */
(function () {
  'use strict';
  if (window.__pzbLoaded) return;
  window.__pzbLoaded = true;
  if (window.top !== window.self) return;

  var API = '/auth/contact-ajax.php';
  var LOC_JS = 'https://cdn.photozonegraphy.com/js/location-nudge.js';
  var isOpen = false;
  var MT = { online: ['Online meeting', 'Video call on the platform you choose'], call: ['Phone call', 'A voice call'], offline: ['In person', 'Meet face to face'] };

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function emit(action, extra) {
    try { var d = { action: action }; if (extra) Object.keys(extra).forEach(function (k) { d[k] = extra[k]; });
      window.dispatchEvent(new CustomEvent('pzg:contact-nudge', { detail: d })); } catch (e) { /* old browsers */ }
  }
  function myTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }
  function fmtT(ts, tz) {
    try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return new Date(ts * 1000).toLocaleTimeString(); }
  }
  function fmtD(ts, tz, long) {
    try { return new Intl.DateTimeFormat(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz || undefined } : { day: 'numeric', month: 'short', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return ''; }
  }
  function dkey(ts, tz) {
    try { return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return ''; }
  }
  function monthName(y, m) { try { return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(y, m, 1)); } catch (e) { return (m + 1) + '/' + y; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var X = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var CHK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  /* ---------------- styles ---------------- */
  var CSS = '\
.pzb-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .25s ease;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}\
.pzb-overlay *{box-sizing:border-box}.pzb-overlay.pzb-in{opacity:1}\
.pzb-card{position:relative;display:flex;width:100%;max-width:580px;max-height:min(94vh,800px);background:#fff;color:#121620;border-radius:18px;overflow:hidden;outline:0;box-shadow:0 0 0 1px rgba(18,22,32,.06),0 30px 70px -20px rgba(18,28,50,.4);transform:translateY(14px);transition:transform .35s cubic-bezier(.2,.8,.2,1)}\
.pzb-in .pzb-card{transform:none}\
.pzb-close{position:absolute;top:12px;right:12px;z-index:3;width:32px;height:32px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;display:grid;place-items:center;cursor:pointer;padding:0}\
.pzb-close:hover{background:#e6ebf3;color:#121620}\
.pzb-body{flex:1;min-width:0;overflow-y:auto;padding:24px 26px 20px;overscroll-behavior:contain}\
.pzb-head{display:flex;gap:12px;align-items:center;margin:0 0 12px;padding-right:34px}\
.pzb-av{flex:none;width:44px;height:44px;border-radius:50%;background:#e9eef7;color:#2855a0;display:grid;place-items:center;font-weight:700;overflow:hidden}\
.pzb-av img{width:100%;height:100%;object-fit:cover;display:block}\
.pzb-title{margin:0;font-size:20px;line-height:1.25;font-weight:700;color:#0f1420;outline:0}\
.pzb-clock{margin:2px 0 0;font-size:12.5px;color:#6b7686}\
.pzb-sub{margin:0 0 14px;font-size:14px;line-height:1.55;color:#4b5667}\
.pzb-me{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 14px;padding:9px 12px;border:1px solid #e5eaf2;border-radius:12px;background:#f7f9fc;font-size:13px;color:#4b5667}\
.pzb-me b{color:#121620}.pzb-link{border:0;background:none;padding:0;color:#2855a0;font:600 13px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:2px}\
.pzb-label{margin:14px 0 7px;font-size:12.5px;font-weight:700;color:#121620}\
.pzb-note{margin:0 0 12px;padding:9px 12px;border-radius:10px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:12.5px;line-height:1.5;color:#4b5667}\
.pzb-note.pzb-warn{background:#fff8ec;border-color:#f3dfb8;color:#7a5410}\
.pzb-note a{color:inherit;font-weight:700}\
.pzb-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:12px;background:#f1f4f9;margin:0 0 4px}\
.pzb-seg button{border:0;border-radius:9px;background:transparent;padding:9px 8px;font:600 13.5px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#566072;cursor:pointer}\
.pzb-seg button.on{background:#fff;color:#0f1420;box-shadow:0 1px 3px rgba(18,22,32,.14)}\
.pzb-chips{display:flex;flex-wrap:wrap;gap:7px}\
.pzb-chip{border:1px solid #d9dfe9;border-radius:999px;background:#fff;padding:7px 13px;font:600 13px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2d3748;cursor:pointer}\
.pzb-chip:hover{border-color:#b8c4d8}.pzb-chip.on{border-color:#2855a0;background:#eef3fb;color:#1d3f78}\
.pzb-cards{display:grid;gap:8px}\
.pzb-opt{display:block;width:100%;text-align:left;padding:11px 14px;border:1.5px solid #d9dfe9;border-radius:12px;background:#fff;font-family:inherit;cursor:pointer}\
.pzb-opt b{display:block;font-size:14px;color:#0f1420}.pzb-opt small{display:block;margin-top:2px;font-size:12.5px;color:#6b7686}\
.pzb-opt:hover{border-color:#b8c4d8}.pzb-opt.on{border-color:#2855a0;background:#eef3fb;box-shadow:0 0 0 3px rgba(40,85,160,.12)}\
.pzb-opt:disabled{opacity:.5;cursor:not-allowed}\
.pzb-cal{border:1px solid #e5eaf2;border-radius:14px;padding:12px}\
.pzb-calh{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px}\
.pzb-calh b{font-size:14px}.pzb-calh button{width:30px;height:30px;border:1px solid #d9dfe9;border-radius:8px;background:#fff;cursor:pointer;font-size:15px;color:#2d3748}\
.pzb-calh button:disabled{opacity:.35;cursor:default}\
.pzb-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}\
.pzb-dow{font-size:11px;font-weight:700;color:#7a8494;padding:4px 0}\
.pzb-day{aspect-ratio:1;min-height:34px;border:0;border-radius:9px;background:transparent;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#b3bbc8;cursor:default}\
.pzb-day.av{background:#f1f6ff;color:#1d3f78;cursor:pointer}.pzb-day.av:hover{background:#dfeafc}\
.pzb-day.on{background:#2855a0;color:#fff}\
.pzb-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:7px;margin-top:10px}\
.pzb-time{border:1px solid #d9dfe9;border-radius:10px;background:#fff;padding:9px 6px;font:600 13px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2d3748;cursor:pointer}\
.pzb-time small{display:block;font-weight:500;font-size:11px;color:#7a8494}\
.pzb-time:hover{border-color:#b8c4d8}.pzb-time.on{border-color:#2855a0;background:#2855a0;color:#fff}.pzb-time.on small{color:#dbe6f8}\
.pzb-tzline{margin:8px 0 0;font-size:12px;color:#6b7686}\
.pzb-field{margin:0 0 10px}.pzb-field label{display:block;margin:0 0 5px;font-size:12.5px;font-weight:700}\
.pzb-field input,.pzb-field textarea{display:block;width:100%;border:1px solid #d9dfe9;border-radius:11px;padding:10px 12px;background:#fff;color:#121620;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}\
.pzb-field textarea{min-height:130px;resize:vertical}\
.pzb-field input:focus,.pzb-field textarea:focus{outline:0;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14)}\
.pzb-count{margin:4px 0 0;font-size:12px;color:#7a8494}.pzb-count.good{color:#1d6b43}\
.pzb-prev{margin:10px 0 0;padding:11px 14px;border-left:3px solid #c9d6ec;background:#f7f9fc;border-radius:6px;font-size:13.5px;line-height:1.6;color:#2d3748;white-space:pre-wrap}\
.pzb-sum{margin:0 0 12px;border:1px solid #e5eaf2;border-radius:12px;overflow:hidden}\
.pzb-sum div{display:flex;gap:12px;justify-content:space-between;padding:9px 13px;font-size:13.5px}.pzb-sum div+div{border-top:1px solid #edf0f5}\
.pzb-sum span{color:#6b7686;flex:none}.pzb-sum b{text-align:right;overflow-wrap:anywhere}\
.pzb-check{display:flex;gap:9px;align-items:flex-start;margin:12px 0;font-size:13px;line-height:1.5;color:#4b5667}.pzb-check input{margin:3px 0 0;flex:none;width:16px;height:16px;accent-color:#2855a0}\
.pzb-err{margin:10px 0 0;padding:9px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px}\
.pzb-actions{display:flex;gap:10px;margin:16px 0 0}\
.pzb-btn{flex:1;border:0;border-radius:12px;padding:12px 16px;cursor:pointer;font:700 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}\
.pzb-pri{background:#2855a0;color:#fff}.pzb-pri:hover:not(:disabled){background:#214a8f}.pzb-pri:disabled{opacity:.5;cursor:default}\
.pzb-ghost{flex:0 0 auto;background:transparent;color:#566072}.pzb-ghost:hover{background:#f1f4f9}\
.pzb-badge{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;margin:0 0 12px;background:#def3e6;color:#1d6b43}\
.pzb-badge.w{background:#fdf0dc;color:#9a6412}\
.pzb-spin{width:32px;height:32px;margin:40px auto;border-radius:50%;border:3px solid #dfe6f2;border-top-color:#2855a0;animation:pzb-sp .8s linear infinite}@keyframes pzb-sp{to{transform:rotate(360deg)}}\
.pzb-hp{position:absolute;left:-9999px;opacity:0;height:0;width:0}\
.pzb-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px}\
@media(max-width:560px){.pzb-overlay{align-items:flex-end;padding:0}.pzb-card{max-width:none;max-height:92vh;border-radius:18px 18px 0 0}.pzb-body{padding:20px 18px calc(16px + env(safe-area-inset-bottom))}.pzb-title{font-size:18px}}\
@media(prefers-reduced-motion:reduce){.pzb-overlay,.pzb-card{transition:none!important}.pzb-spin{animation-duration:1.6s}}';

  function injectCss() {
    if (document.getElementById('pzb-css')) return;
    var s = document.createElement('style'); s.id = 'pzb-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------------- the modal ---------------- */
  function start(username, opts) {
    if (isOpen) return;
    opts = opts || {};
    isOpen = true; window.__pzbContactOpen = true;
    injectCss();

    var prevFocus = document.activeElement;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="pzb-overlay pzg-nudge-overlay" role="presentation"><div class="pzb-card" role="dialog" aria-modal="true" aria-labelledby="pzbTitle" tabindex="-1">' +
      '<button type="button" class="pzb-close" data-act="close" aria-label="Close">' + X + '</button>' +
      '<div class="pzb-body"><div class="pzb-main" aria-live="polite"><div class="pzb-spin"></div></div></div></div></div>';
    var ov = wrap.firstChild, card = ov.firstChild, body = card.querySelector('.pzb-body'), main = card.querySelector('.pzb-main');
    var sb = window.innerWidth - document.documentElement.clientWidth, prevPad = document.body.style.paddingRight;
    document.body.classList.add('pzg-nudge-lock');
    if (sb > 0) document.body.style.paddingRight = sb + 'px';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('pzb-in'); try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }); });
    emit('shown', { preview: !!opts.preview });

    var S = { step: 1, err: '', busy: false, result: null, cal: null, sent: false,
      d: { kind: 'meeting', topic: '', mtype: '', plat: '', dur: 0, day: '', ts: 0, area: '', mode: 'template', tpl: '', msg: '', phone: '', budget: '', consent: false } };
    var clockTimer = null, closed = false;

    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pzg:location-nudge', onLoc);
      clearInterval(clockTimer);
      ov.classList.remove('pzb-in');
      document.body.classList.remove('pzg-nudge-lock'); document.body.style.paddingRight = prevPad;
      isOpen = false; window.__pzbContactOpen = false;
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 280);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit('closed', { sent: S.sent });
    }
    function onKey(e) {
      if (window.__pzgLocationNudgeOpen) return;           // let the location nudge handle its own keys
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not(.pzb-hp),textarea,select');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });

    /* ---- location: reuse the existing Configure-location nudge ---- */
    function onLoc(e) {
      var a = e.detail && e.detail.action;
      if ((a === 'saved' || a === 'trimmed') && e.detail.city && S.api) { S.api.me.city = e.detail.city; if (S.api.me.country === '' && e.detail.country) S.api.me.country = e.detail.country; render(false); }
    }
    window.addEventListener('pzg:location-nudge', onLoc);
    function openLocation() {
      function go() { if (window.PZGLocationNudge) window.PZGLocationNudge.open(); }
      if (window.PZGLocationNudge) { go(); return; }
      var s = document.createElement('script'); s.src = LOC_JS; s.onload = function () { setTimeout(go, 50); }; document.head.appendChild(s);
    }

    /* ---- load ---- */
    fetch(API + '?action=form&u=' + encodeURIComponent(username) + (opts.preview ? '&preview=1' : ''), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
      .then(function (r) {
        if (closed) return;
        if (!r.success) { S.step = 0; S.blocked = r; render(true); return; }
        S.api = r; S.cfg = r.cfg; S.csrf = r.csrf; S.preview = r.preview; S.locked = r.locked;
        S.d.kind = r.cfg.schedule_on ? 'meeting' : 'message';
        S.d.mode = r.templates.length ? 'template' : 'custom';
        if (r.cfg.durations.length) S.d.dur = r.cfg.durations.indexOf(30) > -1 ? 30 : r.cfg.durations[0];
        var keys = Object.keys(r.slots || {}).sort();
        if (keys.length) { var p = keys[0].split('-'); S.cal = { y: +p[0], m: +p[1] - 1 }; S.first = keys[0]; S.last = keys[keys.length - 1]; }
        render(true);
        clockTimer = setInterval(tick, 30000);
      })
      .catch(function () { if (closed) return; S.step = 0; S.blocked = { error: 'Network error. Please check your connection and try again.' }; render(true); });

    /* ---- render ---- */
    function render(focusTitle) {
      var h = S.step === 0 ? viewBlocked() : S.step === 1 ? viewDetails() : S.step === 2 ? viewMessage() : S.step === 3 ? viewReview() : viewDone();
      var st = body.scrollTop;
      main.innerHTML = h;
      body.scrollTop = focusTitle ? 0 : st;
      if (focusTitle) { var t = main.querySelector('#pzbTitle'); if (t) { try { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }
      tick();
    }
    function tick() {
      var el = main.querySelector('#pzbClock');
      if (el && S.api) el.textContent = 'Their local time: ' + fmtT(Math.floor(Date.now() / 1000), S.cfg.timezone) + ' (' + S.cfg.timezone.replace(/_/g, ' ') + ')';
    }
    function avatar(url, name) {
      return '<span class="pzb-av">' + (url ? '<img src="' + esc(url) + '" alt="">' : esc((name || '?').charAt(0).toUpperCase())) + '</span>';
    }
    function head() {
      var p = S.api.photographer;
      return '<div class="pzb-head">' + avatar(p.avatar, p.name) + '<div><h2 class="pzb-title" id="pzbTitle">Contact ' + esc(p.name) + '</h2>' +
        (S.cfg.schedule_on ? '<p class="pzb-clock" id="pzbClock"></p>' : '') + '</div></div>';
    }
    function meBar() {
      var m = S.api.me, place = [m.city, m.country].filter(Boolean).join(', ');
      return '<div class="pzb-me"><span><b>' + esc(m.name) + '</b> @' + esc(m.username) + ' &middot; ' + (place ? esc(place) : 'No location set') + '</span>' +
        '<button type="button" class="pzb-link" data-act="loc">' + (m.city ? 'Not right? Update city' : 'Set your city') + '</button></div>';
    }
    function banner() {
      if (!S.preview) return '';
      return '<p class="pzb-note pzb-warn">' + (S.locked
        ? 'Locked preview. Contact and booking is available to Pro and Verified members. <a href="/membership">View plans</a>'
        : 'This is how visitors see your form. Nothing is sent from here.') + '</p>';
    }
    function actions(back, nextLabel, nextAct, extraDisabled) {
      return '<div class="pzb-actions">' + (back ? '<button type="button" class="pzb-btn pzb-ghost" data-act="back">Back</button>' : '<button type="button" class="pzb-btn pzb-ghost" data-act="close">Cancel</button>') +
        '<button type="button" class="pzb-btn pzb-pri" data-act="' + nextAct + '"' + (extraDisabled ? ' disabled' : '') + '>' + nextLabel + '</button></div>';
    }
    function errBox() { return S.err ? '<div class="pzb-err" role="alert">' + esc(S.err) + '</div>' : ''; }

    function viewBlocked() {
      var b = S.blocked || {};
      var msg = b.code === 'auth' ? 'Please sign in to contact photographers.' : (b.error || 'This form is not available right now.');
      return '<div class="pzb-badge w">!</div><h2 class="pzb-title" id="pzbTitle">' + (b.code === 'unavailable' ? 'Not available' : 'You can\u2019t send this right now') + '</h2>' +
        '<p class="pzb-sub" style="margin-top:8px">' + esc(msg) + '</p>' +
        (b.code === 'pair_limit' || b.code === 'day_limit' || b.code === 'new_account' ? '<p class="pzb-note">Verified and Pro members get higher limits. <a href="/membership">View plans</a></p>' : '') +
        '<div class="pzb-actions"><button type="button" class="pzb-btn pzb-pri" data-act="close">Close</button></div>';
    }

    /* step 1: details */
    function viewDetails() {
      var c = S.cfg, d = S.d, h = head() + banner();
      if (c.headline) h += '<p class="pzb-sub">' + esc(c.headline) + '</p>';
      h += meBar();
      if (c.schedule_on) {
        h += '<div class="pzb-seg"><button type="button" data-act="kind" data-v="meeting" class="' + (d.kind === 'meeting' ? 'on' : '') + '">Schedule a meeting</button>' +
          '<button type="button" data-act="kind" data-v="message" class="' + (d.kind === 'message' ? 'on' : '') + '">Just send a message</button></div>';
      }
      h += '<div class="pzb-label">What is it about?</div><div class="pzb-chips">' + c.topics.map(function (t, i) {
        return '<button type="button" class="pzb-chip' + (d.topic === t ? ' on' : '') + '" data-act="topic" data-i="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>';

      if (d.kind === 'meeting') {
        h += '<div class="pzb-label">Meeting type</div><div class="pzb-cards">' + c.meeting_types.map(function (t) {
          var off = t === 'offline' && !S.api.offline.allowed;
          return '<button type="button" class="pzb-opt' + (d.mtype === t ? ' on' : '') + '" data-act="mtype" data-v="' + t + '"' + (off ? ' disabled' : '') + '><b>' + MT[t][0] + '</b><small>' + (t === 'offline' && c.offline_area ? esc(c.offline_area) : MT[t][1]) + '</small></button>';
        }).join('') + '</div>';
        if (c.meeting_types.indexOf('offline') > -1 && !S.api.offline.allowed) h += '<p class="pzb-note pzb-warn" style="margin-top:8px">' + esc(S.api.offline.reason) + ' <a href="/membership">View plans</a></p>';

        if (d.mtype === 'online' && c.platforms.length) {
          h += '<div class="pzb-label">Preferred platform</div><div class="pzb-chips">' + c.platforms.map(function (p, i) {
            return '<button type="button" class="pzb-chip' + (d.plat === p ? ' on' : '') + '" data-act="plat" data-i="' + i + '">' + esc(p) + '</button>'; }).join('') + '</div>';
        }
        h += '<div class="pzb-label">Length</div><div class="pzb-chips">' + c.durations.map(function (m) {
          return '<button type="button" class="pzb-chip' + (d.dur === m ? ' on' : '') + '" data-act="dur" data-v="' + m + '">' + m + ' min</button>'; }).join('') + '</div>';
        h += '<div class="pzb-label">Pick a day and time</div>' + calendar();
        if (d.mtype === 'offline') h += '<div class="pzb-field" style="margin-top:12px"><label for="pzbArea">Where would you like to meet?</label><input id="pzbArea" maxlength="160" placeholder="Area, cafe or venue" value="' + esc(d.area) + '"></div>';
      }
      return h + errBox() + actions(false, 'Next', 'next1');
    }

    function calendar() {
      var d = S.d, sl = S.api.slots || {}, keys = Object.keys(sl);
      if (!keys.length) return '<p class="pzb-note pzb-warn">No times are open right now. You can still send a message.</p>';
      var cal = S.cal, y = cal.y, m = cal.m, lead = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
      var fy = +S.first.split('-')[0], fm = +S.first.split('-')[1] - 1, ly = +S.last.split('-')[0], lm = +S.last.split('-')[1] - 1;
      var h = '<div class="pzb-cal"><div class="pzb-calh"><button type="button" data-act="calprev" aria-label="Previous month"' + (y * 12 + m <= fy * 12 + fm ? ' disabled' : '') + '>&lsaquo;</button><b>' + esc(monthName(y, m)) + '</b>' +
        '<button type="button" data-act="calnext" aria-label="Next month"' + (y * 12 + m >= ly * 12 + lm ? ' disabled' : '') + '>&rsaquo;</button></div><div class="pzb-grid">';
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(function (n) { h += '<div class="pzb-dow">' + n + '</div>'; });
      for (var i = 0; i < lead; i++) h += '<div></div>';
      for (var day = 1; day <= dim; day++) {
        var key = y + '-' + pad(m + 1) + '-' + pad(day), av = !!sl[key];
        h += '<button type="button" class="pzb-day' + (av ? ' av' : '') + (d.day === key ? ' on' : '') + '"' + (av ? ' data-act="day" data-v="' + key + '"' : ' tabindex="-1" aria-disabled="true"') + '>' + day + '</button>';
      }
      h += '</div>';
      if (d.day && sl[d.day]) {
        var info = sl[d.day], list = info.s.filter(function (t) { return t + d.dur * 60 <= info.e; });
        h += list.length ? '<div class="pzb-times">' + list.map(function (t) {
          var mine = dkey(t, myTz()) !== d.day;
          return '<button type="button" class="pzb-time' + (d.ts === t ? ' on' : '') + '" data-act="time" data-v="' + t + '">' + esc(fmtT(t)) + (mine ? '<small>' + esc(fmtD(t)) + '</small>' : '') + '</button>';
        }).join('') + '</div>' : '<p class="pzb-tzline">No times fit that length on this day.</p>';
      }
      h += '<p class="pzb-tzline">Times are in your timezone (' + esc(myTz().replace(/_/g, ' ')) + '). ' + esc(S.api.photographer.name) + ' is in ' + esc(S.cfg.timezone.replace(/_/g, ' ')) + '.</p></div>';
      return h;
    }

    function validate1() {
      var d = S.d;
      if (!d.topic) return 'Please choose what this is about.';
      if (d.kind === 'meeting') {
        if (!d.mtype) return 'Please choose a meeting type.';
        if (d.mtype === 'online' && S.cfg.platforms.length && !d.plat) return 'Please choose a platform.';
        if (!d.ts) return 'Please pick a day and a time.';
        if (d.mtype === 'offline' && d.area.trim().length < 3) return 'Please tell us where you would like to meet.';
      }
      return '';
    }

    /* step 2: message */
    function tplList() { return S.api.templates.filter(function (t) { return !t.meeting || S.d.kind === 'meeting'; }); }
    function renderTpl(t) {
      var m = S.api.me, first = S.api.photographer.name.split(' ')[0], from = m.name + (m.country ? ' from ' + m.country : '');
      return t.text.replace('{to}', first).replace('{from}', from).replace('{topic}', (S.d.topic || 'something').toLowerCase());
    }
    function viewMessage() {
      var d = S.d, c = S.cfg, tp = tplList(), h = head() + banner();
      var canTpl = tp.length > 0, canCustom = c.custom_on;
      if (d.mode === 'template' && !canTpl) d.mode = 'custom';
      if (d.mode === 'custom' && !canCustom) d.mode = 'template';
      if (canTpl && canCustom) h += '<div class="pzb-seg"><button type="button" data-act="mode" data-v="template" class="' + (d.mode === 'template' ? 'on' : '') + '">Quick template</button><button type="button" data-act="mode" data-v="custom" class="' + (d.mode === 'custom' ? 'on' : '') + '">Write your own</button></div>';
      if (d.mode === 'template') {
        h += '<p class="pzb-note" style="margin-top:12px">Templates are sent right away.</p><div class="pzb-cards">' + tp.map(function (t) {
          return '<button type="button" class="pzb-opt' + (d.tpl === t.key ? ' on' : '') + '" data-act="tpl" data-v="' + t.key + '"><b>' + esc(t.label) + '</b></button>'; }).join('') + '</div>';
        var cur = tp.filter(function (t) { return t.key === d.tpl; })[0];
        if (cur) h += '<div class="pzb-prev">' + esc(renderTpl(cur)) + '</div>';
      } else {
        h += '<p class="pzb-note" style="margin-top:12px">Short, clear messages get more replies. Custom messages are checked by our team first, so delivery can take up to ' + S.api.review_hours + ' hours.</p>' +
          '<div class="pzb-field"><label for="pzbMsg">Your message</label><textarea id="pzbMsg" maxlength="3000" placeholder="Say who you are and what you need.">' + esc(d.msg) + '</textarea>' +
          '<p class="pzb-count" id="pzbCount"></p></div>';
      }
      h += '<div class="pzb-field" style="margin-top:12px"><label for="pzbPhone">Phone number <span style="font-weight:500;color:#7a8494">(optional)</span></label><input id="pzbPhone" type="tel" inputmode="tel" maxlength="20" placeholder="+880 1XXX XXXXXX" value="' + esc(d.phone) + '"></div>';
      if (c.ask_budget) h += '<div class="pzb-field"><label for="pzbBudget">Budget <span style="font-weight:500;color:#7a8494">(optional)</span></label><input id="pzbBudget" maxlength="60" value="' + esc(d.budget) + '"></div>';
      return h + errBox() + actions(true, 'Review', 'next2');
    }
    function updCount() {
      var el = main.querySelector('#pzbCount'); if (!el) return;
      var n = S.d.msg.length; el.textContent = n + ' / 3000' + (n >= 20 && n <= 600 ? ' \u00b7 good length' : n > 600 ? ' \u00b7 shorter messages tend to get more replies' : ' \u00b7 at least 20 characters');
      el.className = 'pzb-count' + (n >= 20 && n <= 600 ? ' good' : '');
    }
    function validate2() {
      var d = S.d;
      if (d.mode === 'template') { if (!tplList().some(function (t) { return t.key === d.tpl; })) return 'Please choose a template.'; }
      else if (d.msg.trim().length < 20) return 'Your message is a bit short. Add a few more words.';
      if (d.phone && !/^\+?[0-9 ()\-]{7,20}$/.test(d.phone)) return 'That phone number does not look right.';
      return '';
    }

    /* step 3: review */
    function viewReview() {
      var d = S.d, a = S.api, h = head() + banner(), rows = '';
      function row(k, v) { rows += '<div><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }
      row('To', a.photographer.name); row('About', d.topic);
      if (d.kind === 'meeting') {
        row('Meeting', MT[d.mtype][0] + (d.mtype === 'online' && d.plat ? ' (' + d.plat + ')' : ''));
        row('When (you)', fmtD(d.ts, undefined, true) + ', ' + fmtT(d.ts));
        row('When (them)', fmtD(d.ts, S.cfg.timezone, true) + ', ' + fmtT(d.ts, S.cfg.timezone));
        row('Length', d.dur + ' min'); if (d.mtype === 'offline') row('Where', d.area);
      }
      row('Message', d.mode === 'template' ? (tplList().filter(function (t) { return t.key === d.tpl; }).map(function (t) { return t.label + ' template'; })[0] || '') : (d.msg.length > 90 ? d.msg.slice(0, 90) + '\u2026' : d.msg));
      if (d.phone) row('Phone', d.phone); if (d.budget) row('Budget', d.budget);
      var l = a.limits;
      h += '<h3 class="pzb-label" style="margin-top:0">Review and send</h3><div class="pzb-sum">' + rows + '</div>' + meBar() +
        '<label class="pzb-check"><input type="checkbox" id="pzbConsent"' + (d.consent ? ' checked' : '') + '><span>I agree to share my name, profile picture, country, public links' + (d.phone ? ', phone number' : '') + ' and my account email (' + esc(a.me.email_masked) + ') with ' + esc(a.photographer.name) + '.</span></label>' +
        '<p class="pzb-note">' + (d.mode === 'template' ? 'This will be sent right away.' : 'Our team checks custom messages before they are sent (up to ' + a.review_hours + ' hours).') +
        ' You can send ' + l.pair_max + ' message' + (l.pair_max > 1 ? 's' : '') + ' to one photographer' + (l.priv ? '' : ' and contact 3 photographers a day') + '.</p>' +
        '<input class="pzb-hp" id="pzbHp" tabindex="-1" autocomplete="off" aria-hidden="true">' + errBox();
      h += '<div class="pzb-actions"><button type="button" class="pzb-btn pzb-ghost" data-act="back">Back</button>' +
        (S.preview ? '<button type="button" class="pzb-btn pzb-pri" data-act="close">Close preview</button>' : '<button type="button" class="pzb-btn pzb-pri" data-act="send"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending\u2026' : 'Send') + '</button>') + '</div>';
      return h;
    }

    function send() {
      if (S.busy) return;
      var d = S.d;
      if (!d.consent) { S.err = 'Please confirm that you agree to share your details.'; render(false); return; }
      S.busy = true; S.err = ''; render(false);
      var hp = main.querySelector('#pzbHp'), fd = new FormData();
      fd.append('action', 'submit'); fd.append('csrf_token', S.csrf); fd.append('u', username);
      fd.append('topic', d.topic); fd.append('meeting_type', d.kind === 'meeting' ? d.mtype : 'none');
      fd.append('mode', d.mode); fd.append('sender_tz', myTz()); fd.append('consent', '1'); fd.append('pzg_guard_field', hp ? hp.value : '');
      if (d.kind === 'meeting') { fd.append('meeting_ts', d.ts); fd.append('duration', d.dur); fd.append('platform', d.plat); fd.append('location_note', d.area); }
      if (d.mode === 'template') fd.append('template_key', d.tpl); else fd.append('message', d.msg);
      fd.append('phone', d.phone); fd.append('budget', d.budget);
      fetch(API, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
        .then(function (r) {
          if (closed) return; S.busy = false;
          if (r.success) { S.result = r; S.sent = true; S.step = 4; emit(r.status === 'queued' ? 'sent' : 'queued'); render(true); return; }
          if (['pair_limit', 'day_limit', 'blocked', 'new_account', 'busy', 'unavailable', 'expired', 'auth'].indexOf(r.code) > -1) { S.step = 0; S.blocked = r; render(true); return; }
          S.err = r.error || 'Something went wrong. Please try again.'; render(false);
        })
        .catch(function () { if (closed) return; S.busy = false; S.err = 'Network error. Please check your connection and try again.'; render(false); });
    }

    function viewDone() {
      var r = S.result, name = S.api.photographer.name, instant = r.status === 'queued';
      return '<div class="pzb-badge">' + CHK + '</div><h2 class="pzb-title" id="pzbTitle">' + (instant ? 'Message sent' : 'Message received') + '</h2>' +
        '<p class="pzb-sub" style="margin-top:8px">' + (instant ? esc(name) + ' will get your message by email now and a notification on PhotoZone Graphy. If they reply, it goes to your account email.'
          : 'Our team will check your message and pass it on to ' + esc(name) + ', usually within ' + r.review_hours + ' hours. We will notify you here once it is sent.') + '</p>' +
        '<div class="pzb-actions"><button type="button" class="pzb-btn pzb-pri" data-act="close">Done</button></div>';
    }

    /* ---- events ---- */
    card.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled) return;
      var a = t.getAttribute('data-act'), v = t.getAttribute('data-v'), i = +t.getAttribute('data-i'), d = S.d;
      S.err = '';
      if (a === 'close') { close(); return; }
      if (a === 'loc') { openLocation(); return; }
      if (a === 'kind') { d.kind = v; }
      else if (a === 'topic') d.topic = S.cfg.topics[i];
      else if (a === 'mtype') { d.mtype = v; if (v !== 'online') d.plat = ''; }
      else if (a === 'plat') d.plat = S.cfg.platforms[i];
      else if (a === 'dur') { d.dur = +v; var inf = S.api.slots[d.day]; if (d.ts && (!inf || d.ts + d.dur * 60 > inf.e)) d.ts = 0; }
      else if (a === 'day') { d.day = v; d.ts = 0; }
      else if (a === 'time') d.ts = +v;
      else if (a === 'calprev') { S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } }
      else if (a === 'calnext') { S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } }
      else if (a === 'mode') d.mode = v;
      else if (a === 'tpl') d.tpl = v;
      else if (a === 'back') { S.step = Math.max(1, S.step - 1); render(true); return; }
      else if (a === 'next1') { S.err = validate1(); if (!S.err) { S.step = 2; render(true); return; } }
      else if (a === 'next2') { S.err = validate2(); if (!S.err) { S.step = 3; render(true); return; } }
      else if (a === 'send') { send(); return; }
      render(false);
    });
    card.addEventListener('input', function (e) {
      var id = e.target.id, d = S.d;
      if (id === 'pzbArea') d.area = e.target.value;
      else if (id === 'pzbMsg') { d.msg = e.target.value; updCount(); }
      else if (id === 'pzbPhone') d.phone = e.target.value.trim();
      else if (id === 'pzbBudget') d.budget = e.target.value;
    });
    card.addEventListener('change', function (e) { if (e.target.id === 'pzbConsent') S.d.consent = e.target.checked; });
    main.addEventListener('focusin', function (e) { if (e.target.id === 'pzbMsg') updCount(); });
    var mo = new MutationObserver(function () { updCount(); }); mo.observe(main, { childList: true });
  }

  /* ---------------- entry points ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-pzb-open]') : null;
    if (!t) return;
    e.preventDefault();
    start(t.getAttribute('data-pzb-open'), { preview: t.getAttribute('data-pzb-preview') === '1' });
  });

  function addProfileButton() {
    var c = window.CFG;
    if (!c || !c.pzbContact || !c.username) return;
    var row = document.querySelector('.profile-action-row');
    if (!row || row.querySelector('[data-pzb-open]')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn-edit'; b.setAttribute('data-pzb-open', c.username);
    b.innerHTML = '<i class="fa-solid fa-calendar-check"></i><span class="btn-txt"> Contact</span>';
    row.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addProfileButton); else addProfileButton();

  window.PZBContact = { open: function (u, o) { start(u, o); } };
})();
