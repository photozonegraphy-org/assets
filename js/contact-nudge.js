/**
 * contact-nudge.js  (PhotoZone Graphy)  "Contact, book a meeting or hire"   v3
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/contact-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/contact-nudge.js" defer></script>
 * Include on profile pages and on /user/settings (preview button). Purge the Cloudflare cache or add ?v=3.
 *
 * UI only. Every rule (who may contact whom, limits, review, email, notifications) is enforced by /auth/contact-ajax.php.
 *
 * STEPS     details > (hiring details | meeting type > date and time) > message > review
 * LEFT      the photographer's picture or uploaded image (always shown, also when the visitor is blocked), their local time,
 *           availability, open-for-hiring badge, and a live summary of the visitor's choices in both timezones
 * TIME      every time is an exact instant. The visitor's timezone is detected from their device and can be changed, and typed
 *           times are converted from that zone with daylight saving handled by the browser's own timezone database.
 * LOGGED OUT  the button still shows; the nudge asks the visitor to log in or sign up, then returns to the profile
 *
 * ENTRY     window.CFG.pzbContact true -> a "Contact" (or "Hire") button is added to .profile-action-row
 *           [data-pzb-open="username"] -> opens on click        ?contact=1 on the profile -> opens after login
 *           PZBContact.open('username', {preview:true})
 * EVENTS    window 'pzg:contact-nudge' -> shown | sent | queued | closed
 */
(function () {
  'use strict';
  if (window.__pzbLoaded) return;
  window.__pzbLoaded = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    api: '/auth/contact-ajax.php',
    locationScriptUrl: 'https://cdn.photozonegraphy.com/js/location-nudge.js',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    loginUrl: '/auth/login', signupUrl: '/auth/signup', cloudUrl: '/cloud', membershipUrl: '/membership',
    sendScriptUrl: 'https://cdn.photozonegraphy.com/js/pz-cloud-send.js?v=1'
  };
  var isOpen = false;
  var MT = { online: ['Online meeting', 'Video call on the platform you choose'], call: ['Phone call', 'A voice call'], offline: ['In person', 'Meet face to face'] };
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /* ---------------- helpers ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function emit(action, extra) {
    try {
      var d = { action: action }; if (extra) Object.keys(extra).forEach(function (k) { d[k] = extra[k]; });
      window.dispatchEvent(new CustomEvent('pzg:contact-nudge', { detail: d }));
    } catch (e) { /* old browsers */ }
  }
  function myTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }
  function tzName(z) { return String(z || '').replace(/_/g, ' '); }
  function parts(ts, tz, opt) { try { var o = {}; new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: tz }, opt)).formatToParts(new Date(ts * 1000)).forEach(function (p) { o[p.type] = p.value; }); return o; } catch (e) { return {}; } }
  function fmtT(ts, tz) { try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: tz || undefined }).format(new Date(ts * 1000)); } catch (e) { return new Date(ts * 1000).toLocaleTimeString(); } }
  function fmtD(ts, tz, long) {
    try { return new Intl.DateTimeFormat(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz || undefined } : { day: 'numeric', month: 'short', timeZone: tz || undefined }).format(new Date(ts * 1000)); }
    catch (e) { return ''; }
  }
  function abbr(ts, tz) { var p = parts(ts, tz, { timeZoneName: 'short' }); return p.timeZoneName || ''; }
  function dkey(ts, tz) { try { return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz || undefined }).format(new Date(ts * 1000)); } catch (e) { return ''; } }
  function hm(ts, tz) { var p = parts(ts, tz, { hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }); return (p.hour === '24' ? '00' : p.hour) + ':' + p.minute; }
  /** Wall-clock date + time in a named timezone -> exact unix seconds (0 when that time does not exist, e.g. skipped by a clock change). */
  function zonedTs(date, time, tz) {
    var p = date.split('-'), t = time.split(':'), guess = Date.UTC(+p[0], +p[1] - 1, +p[2], +t[0], +t[1], 0);
    if (isNaN(guess)) return 0;
    function off(ms) {
      var o = parts(Math.floor(ms / 1000), tz, { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      return Date.UTC(+o.year, +o.month - 1, +o.day, +(o.hour === '24' ? 0 : o.hour), +o.minute, +o.second) - ms;
    }
    var ts = guess - off(guess); ts = guess - off(ts);
    var sec = Math.floor(ts / 1000);
    return (dkey(sec, tz) === date && hm(sec, tz) === ('0' + t[0]).slice(-2) + ':' + ('0' + t[1]).slice(-2)) ? sec : 0;
  }
  function monthName(y, m) { try { return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(y, m, 1)); } catch (e) { return (m + 1) + '/' + y; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function nowTs() { return Math.floor(Date.now() / 1000); }
  function daysText(days) {
    var d = (days || []).slice().sort(), out = [], i = 0;
    if (!d.length) return 'No days set';
    while (i < d.length) { var j = i; while (j + 1 < d.length && d[j + 1] === d[j] + 1) j++; out.push(j - i >= 2 ? DOW[d[i] - 1] + '\u2013' + DOW[d[j] - 1] : d.slice(i, j + 1).map(function (x) { return DOW[x - 1]; }).join(', ')); i = j + 1; }
    return out.join(', ');
  }
  function attachOk(u) {
    u = String(u || '').trim().replace(/^https?;\/\//i, 'https://');
    return /^https:\/\/(www\.)?photozonegraphy\.com\/s\/[A-Za-z0-9_-]{3,64}\/?$/.test(u) || /^https:\/\/(www\.)?photozonegraphy\.com\/cloud\/share\/[A-Za-z0-9_-]{8,160}\/?$/.test(u) || /^https:\/\/(drive|docs)\.google\.com\/\S{4,450}$/.test(u);
  }
  function allZones(cur) {
    var l = []; try { l = Intl.supportedValuesOf('timeZone'); } catch (e) { /* older browsers */ }
    if (!l.length) l = ['UTC', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney'];
    if (l.indexOf('UTC') < 0) l.unshift('UTC');
    if (l.indexOf(cur) < 0) l.unshift(cur);
    return l;
  }

  var ICON = {
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzb-overlay{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;font-family:'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
.pzb-overlay *,.pzb-overlay *::before,.pzb-overlay *::after{box-sizing:border-box;scrollbar-width:none;-ms-overflow-style:none}
.pzb-overlay *::-webkit-scrollbar{display:none;width:0;height:0}
.pzb-overlay [hidden]{display:none!important}
.pzb-overlay.pzb-in{opacity:1}
.pzb-card{position:relative;display:grid;grid-template-columns:310px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:920px;min-height:min(600px,92vh);max-height:min(94vh,780px);background:#fff;color:#121417;border-radius:14px;overflow:hidden;outline:0;box-shadow:0 24px 60px -24px rgba(18,28,50,.45);transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease}
.pzb-overlay.pzb-in .pzb-card{transform:none;opacity:1}
.pzb-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f4f5f7;color:#4a505a;display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease}
.pzb-close:hover{background:#eaecf0;color:#121417}
.pzb-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

.pzb-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:24px;background-color:#1b1e24;background-image:linear-gradient(160deg,#2a2e36 0%,#1b1e24 60%,#121417 100%);background-size:cover;background-position:center;background-repeat:no-repeat}
.pzb-bgi{position:absolute;inset:0;z-index:0;background-size:cover;background-position:center;background-repeat:no-repeat}
.pzb-ini{position:absolute;z-index:0;left:50%;top:30%;transform:translate(-50%,-50%);font-size:110px;font-weight:800;color:rgba(255,255,255,.35)}
.pzb-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(10,16,30,.18) 0%,rgba(10,16,30,0) 22%,rgba(10,16,30,.5) 52%,rgba(10,16,30,.92) 100%)}
.pzb-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.2)}
.pzb-side{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.55)}
.pzb-who{margin:0 0 10px}.pzb-who b{display:block;font-size:19px;line-height:1.2;font-weight:800;letter-spacing:-.01em}.pzb-who span{font-size:12.5px;font-weight:600;opacity:.92}
.pzb-hirebadge{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:4px 11px;border-radius:99px;background:#929292;color:#fff;font-size:12px;font-weight:800;text-shadow:none}
.pzb-sl{display:flex;gap:9px;align-items:flex-start;margin:0 0 7px;font-size:12.5px;line-height:1.4;font-weight:600}
.pzb-sl svg{flex:none;width:15px;height:15px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.pzb-live{margin:12px 0 0;padding:11px 12px;border-radius:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);text-shadow:none}
.pzb-live h4{margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.9}
.pzb-live div{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;line-height:1.45;padding:2px 0}
.pzb-live div span{opacity:.8;flex:none}.pzb-live div b{text-align:right;font-weight:700}
.pzb-live p{margin:0;font-size:12.5px;opacity:.85}

.pzb-body{position:relative;display:flex;min-height:0;padding:30px 38px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.pzb-inner{width:100%;max-width:440px;margin:auto}
.pzb-strip{display:none;margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#f4f5f7;border:1px solid #e6e8ec;font-size:12.5px;line-height:1.5;color:#3c3c3c}
.pzb-strip b{color:#121417}
.pzb-progress{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 36px 2px 0;font-size:12.5px;font-weight:700;color:#4a505a}
.pzb-tag{padding:3px 10px;border-radius:999px;background:#f4f5f7;font-size:11.5px;font-weight:700;color:#4a505a;white-space:nowrap}
.pzb-dots{display:flex;gap:6px;margin:0 0 14px}
.pzb-dot{flex:1;height:16px;padding:6px 0;border:0;background:none;cursor:pointer}
.pzb-dot::before{content:"";display:block;height:4px;border-radius:99px;background:#eaecf0;transition:background .15s ease}
.pzb-dot.d::before{background:#121417}.pzb-dot.c::before{background:#adadad}.pzb-dot.d.c::before{background:#121417;box-shadow:0 0 0 2px #dbdbdb}
.pzb-dot:disabled{cursor:default}
.pzb-title{font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;margin:0 0 8px;font-size:23px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#121417;outline:0}
.pzb-lede{margin:0 0 14px;font-size:14px;line-height:1.6;color:#4a505a}.pzb-lede strong{color:#121417}
.pzb-lede a,.pzb-note a,.pzb-fine a,.pzb-link{color:#121417;text-decoration:underline;text-underline-offset:2px}
.pzb-link{border:0;background:none;padding:0;font:600 13px/1.3 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;cursor:pointer}
.pzb-note{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#f4f5f7;border:1px solid #e6e8ec;font-size:12.5px;line-height:1.5;color:#4a505a}
.pzb-note.w{background:#f3f3f3;border-color:#dedede;color:#444444}.pzb-note.g{background:#f1f7f3;border-color:#d9eadf;color:#14402b}
.pzb-share{margin:0 0 12px;padding:12px 13px;border-radius:12px;background:#f4f5f7;border:1px solid #e6e8ec;font-size:12.5px;line-height:1.55;color:#4a505a}
.pzb-share b{color:#121417}.pzb-share p{margin:0 0 6px}.pzb-share p:last-child{margin:0}
.pzb-me{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 12px;padding:10px 13px;border:1px solid #e6e8ec;border-radius:12px;background:#f4f5f7;font-size:13px;color:#4a505a}
.pzb-me b{color:#121417}
.pzb-label{margin:14px 0 7px;font-size:12.5px;font-weight:700;color:#121417}.pzb-label small{font-weight:600;color:#79808b}
.pzb-seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:12px;background:#f4f5f7;margin:0 0 4px}
.pzb-seg button{border:0;border-radius:9px;background:transparent;padding:9px 8px;font:600 13px/1.2 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#4a505a;cursor:pointer}
.pzb-seg button.on{background:#fff;color:#121417;box-shadow:0 1px 3px rgba(18,22,32,.14)}
.pzb-chips{display:flex;flex-wrap:wrap;gap:7px}
.pzb-chip{border:1px solid #d3d7de;border-radius:999px;background:#fff;padding:7px 13px;font:600 13px/1.2 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#2b3037;cursor:pointer}
.pzb-chip:hover{border-color:#c3c3c3}.pzb-chip.on{border-color:#121417;background:#f4f4f4;color:#3c3c3c}
.pzb-cards{display:grid;gap:8px}
.pzb-opt{display:block;width:100%;text-align:left;padding:11px 14px;border:1.5px solid #d3d7de;border-radius:12px;background:#fff;font-family:inherit;cursor:pointer}
.pzb-opt b{display:block;font-size:14px;color:#121417}.pzb-opt small{display:block;margin-top:2px;font-size:12.5px;color:#79808b}
.pzb-opt:hover{border-color:#c3c3c3}.pzb-opt.on{border-color:#121417;background:#f4f4f4;box-shadow:0 0 0 3px rgba(17,20,24,.12)}.pzb-opt:disabled{opacity:.5;cursor:not-allowed}
.pzb-cal{border:1px solid #e6e8ec;border-radius:14px;padding:12px}
.pzb-calh{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px}.pzb-calh b{font-size:14px}
.pzb-calh button{width:30px;height:30px;border:1px solid #d3d7de;border-radius:8px;background:#fff;cursor:pointer;font-size:15px;color:#2b3037}.pzb-calh button:disabled{opacity:.35;cursor:default}
.pzb-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.pzb-dow{font-size:11px;font-weight:700;color:#79808b;padding:4px 0}
.pzb-day{aspect-ratio:1;min-height:34px;border:0;border-radius:9px;background:transparent;font:600 13px/1 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#bdbdbd;cursor:default}
.pzb-day.av{background:#f4f5f7;color:#3c3c3c;cursor:pointer}.pzb-day.av:hover{background:#e9e9e9}.pzb-day.on{background:#121417;color:#fff}
.pzb-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:7px;margin-top:10px}
.pzb-time{border:1px solid #d3d7de;border-radius:10px;background:#fff;padding:9px 6px;font:600 13px/1.2 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#2b3037;cursor:pointer}
.pzb-time small{display:block;font-weight:500;font-size:11px;color:#79808b}.pzb-time:hover{border-color:#c3c3c3}.pzb-time.on{border-color:#121417;background:#121417;color:#fff}.pzb-time.on small{color:#e6e8ec}
.pzb-tz{margin:8px 0 0;font-size:12px;color:#79808b}
.pzb-tzrow{margin:0 0 10px;font-size:12.5px;color:#4a505a}.pzb-tzrow b{color:#121417}
.pzb-field{margin:0 0 12px}.pzb-field label{display:flex;justify-content:space-between;margin:0 0 6px;font-size:12.5px;font-weight:700}.pzb-field label small{font-weight:600;color:#79808b}
.pzb-field input,.pzb-field textarea,.pzb-field select{display:block;width:100%;border:1px solid #d3d7de;border-radius:12px;background:#fff;color:#121417;font:15px/1.5 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;transition:border-color .15s ease,box-shadow .15s ease}
.pzb-field input,.pzb-field select{height:44px;padding:0 14px}.pzb-field textarea{padding:11px 14px;resize:vertical;min-height:150px}
.pzb-field input:focus,.pzb-field textarea:focus,.pzb-field select:focus{outline:0;border-color:#121417;box-shadow:0 0 0 3px rgba(17,20,24,.14)}
.pzb-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pzb-help{margin:5px 0 0;font-size:12px;line-height:1.5;color:#79808b}.pzb-help.bad{color:#a13434}
.pzb-chk2{display:flex;gap:9px;align-items:center;margin:8px 0;font-size:13.5px;color:#2b3037}.pzb-chk2 input{width:16px;height:16px;accent-color:#121417}
.pzb-sum{margin:0 0 12px;border:1px solid #e6e8ec;border-radius:12px;overflow:hidden}
.pzb-sum div{display:flex;gap:12px;justify-content:space-between;padding:9px 13px;font-size:13.5px}.pzb-sum div+div{border-top:1px solid #e6e8ec}
.pzb-sum span{color:#79808b;flex:none}.pzb-sum b{text-align:right;overflow-wrap:anywhere;font-weight:700}
.pzb-check{display:flex;gap:9px;align-items:flex-start;margin:12px 0;font-size:13px;line-height:1.5;color:#4a505a}.pzb-check input{margin:3px 0 0;flex:none;width:16px;height:16px;accent-color:#121417}
.pzb-err{margin:10px 0 0;padding:9px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45}
.pzb-nav{display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap}
.pzb-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 18px;cursor:pointer;text-decoration:none;font:700 14px/1.2 'Inter',system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease}
.pzb-pri{flex:1;min-width:130px;background:#121417;color:#fff;}
.pzb-pri:hover:not(:disabled){background:#464646;transform:translateY(-1px)}.pzb-pri:disabled{opacity:.5;cursor:default;box-shadow:none}
.pzb-ghost{background:transparent;color:#4a505a;padding:13px 12px}.pzb-ghost:hover:not(:disabled){background:#f4f5f7;color:#121417}
.pzb-out{flex:1;min-width:130px;background:#fff;color:#3c3c3c;border:1.5px solid #d5d5d5}.pzb-out:hover{background:#f4f5f7;border-color:#121417}
.pzb-fine{margin:12px 0 0;padding-top:12px;border-top:1px solid #e6e8ec;font-size:11.5px;line-height:1.6;color:#79808b}
.pzb-badge{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;margin:0 0 12px;background:#def3e6;color:#585858}.pzb-badge.w{background:#efefef;color:#515151}
.pzb-badge svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.pzb-ref{display:inline-block;margin:2px 0 12px;padding:7px 14px;border-radius:10px;background:#f4f5f7;font:700 15px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;color:#121417}
.pzb-spin{width:32px;height:32px;margin:60px auto;border-radius:50%;border:3px solid #e8e8e8;border-top-color:#121417;animation:pzb-sp .8s linear infinite}@keyframes pzb-sp{to{transform:rotate(360deg)}}
.pzb-hp{position:absolute;left:-9999px;opacity:0;height:0;width:0}
.pzb-overlay :focus-visible{outline:2px solid #121417;outline-offset:2px}
body.pzb-lock{overflow:hidden}
@media (min-width:861px) and (max-height:760px){.pzb-body{padding:22px 38px}.pzb-title{font-size:21px}}
@media (max-width:860px){
  .pzb-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:540px;min-height:0;overflow-y:auto;overscroll-behavior:contain}
  .pzb-visual{height:76px;padding:14px 20px;justify-content:flex-start}.pzb-side,.pzb-ini{display:none}
  .pzb-body{padding:18px 22px calc(18px + env(safe-area-inset-bottom));overflow:visible}.pzb-strip{display:block}
  .pzb-field input,.pzb-field textarea,.pzb-field select{font-size:16px}
}
@media (max-width:560px){.pzb-overlay{align-items:flex-end;padding:0}.pzb-card{max-width:none;max-height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%)}.pzb-title{font-size:20px}.pzb-pri{flex-basis:100%;order:-1}.pzb-row2{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.pzb-overlay,.pzb-card{transition:none!important}.pzb-spin{animation-duration:1.6s}}

.pzb-card{border-radius:16px;border:1px solid #e6e8ec}
.pzb-btn{border-radius:10px}.pzb-field input,.pzb-field textarea,.pzb-field select,.pzb-opt,.pzb-chip,.pzb-time{border-radius:10px}
.pzb-chip.on,.pzb-opt.on{background:#f4f5f7;border-color:#121417}
.pzb-drop{display:flex;flex-direction:column;align-items:center;gap:2px;padding:18px 14px;border:1.5px dashed #d3d7de;border-radius:12px;background:#f4f5f7;text-align:center;cursor:pointer;transition:border-color .15s ease,background .15s ease}
.pzb-drop:hover,.pzb-drop.on,.pzb-drop:focus-visible{border-color:#121417;background:#eaecf0}
.pzb-drop b{font-size:14px;color:#121417}.pzb-drop span{font-size:13px;color:#4a505a}.pzb-drop small{margin-top:4px;font-size:11.5px;color:#79808b}
.pzb-flist{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:7px}
.pzb-flist li{display:flex;align-items:center;gap:11px;padding:7px 8px;border:1px solid #e6e8ec;border-radius:10px;background:#fff}
.pzb-flist i{flex:none;width:44px;height:44px;border-radius:8px;overflow:hidden;background:#eaecf0;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.04em;color:#4a505a}
.pzb-flist i img{width:100%;height:100%;object-fit:cover;display:block}
.pzb-flist div{min-width:0;flex:1}.pzb-flist b{display:block;font-size:13px;font-weight:600;color:#121417;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pzb-flist small{font-size:11.5px;color:#79808b}
.pzb-x{flex:none;width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:#79808b;display:grid;place-items:center;cursor:pointer}.pzb-x:hover{background:#f4f5f7;color:#121417}
.pzb-x svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
`;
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
      '<button type="button" class="pzb-close" data-act="close" aria-label="Close">' + svg('x') + '</button>' +
      '<aside class="pzb-visual" aria-hidden="true"><div class="pzb-bgi" id="pzbBgi"></div><div class="pzb-ini" id="pzbIni"></div><img class="pzb-logo" src="' + CONFIG.logoUrl + '" alt=""><div class="pzb-side" id="pzbSide"></div></aside>' +
      '<div class="pzb-body"><div class="pzb-inner"><div class="pzb-main" aria-live="polite"><div class="pzb-spin"></div></div></div></div></div></div>';
    var ov = wrap.firstChild, card = ov.firstChild, side = card.querySelector('#pzbSide'), bgi = card.querySelector('#pzbBgi'), ini = card.querySelector('#pzbIni'),
      body = card.querySelector('.pzb-body'), main = card.querySelector('.pzb-main');
    var logo = card.querySelector('.pzb-logo'); logo.addEventListener('error', function () { logo.style.display = 'none'; });
    var sb = window.innerWidth - document.documentElement.clientWidth, prevPad = document.body.style.paddingRight;
    document.body.classList.add('pzb-lock', 'pzg-nudge-lock');
    if (sb > 0) document.body.style.paddingRight = sb + 'px';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('pzb-in'); try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }); });
    emit('shown', { preview: !!opts.preview });

    var S = {
      files: [], upMsg: '', upUrl: '', upKey: '', linkOpen: false,
      api: null, cfg: null, hire: null, ph: null, mode: 'load', stepI: 0, reached: 0, err: '', busy: false, result: null, cal: null, sent: false, blocked: null, pub: null, tz: myTz(), tzOpen: false,
      d: { kind: 'meeting', topic: '', mtype: '', plat: '', dur: 0, day: '', ts: 0, custom: false, cDate: '', cTime: '', area: '', lcity: '', mode: 'template', tpl: '', tplText: '', tplEdited: false, msg: '', subjKey: 'p0', subject: '', phone: '', budget: '', attach: '', consent: false, deadline: '', hloc: '', remote: true }
    };
    var clockTimer = null, closed = false;

    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pzg:location-nudge', onLoc);
      clearInterval(clockTimer);
      ov.classList.remove('pzb-in');
      document.body.classList.remove('pzb-lock', 'pzg-nudge-lock'); document.body.style.paddingRight = prevPad;
      isOpen = false; window.__pzbContactOpen = false;
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit('closed', { sent: S.sent });
    }
    function onKey(e) {
      if (window.__pzgLocationNudgeOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); if (!S.busy) close(); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled]):not([hidden]),input:not([disabled]):not(.pzb-hp):not([hidden]),textarea,select');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov && !S.busy) close(); });

    function onLoc(e) {
      var a = e.detail && e.detail.action;
      if ((a === 'saved' || a === 'trimmed') && e.detail.city && S.api) { S.api.me.city = e.detail.city; render(false); }
    }
    window.addEventListener('pzg:location-nudge', onLoc);
    function openLocation() {
      function go() { if (window.PZGLocationNudge) window.PZGLocationNudge.open(); }
      if (window.PZGLocationNudge) { go(); return; }
      var s = document.createElement('script'); s.src = CONFIG.locationScriptUrl; s.onload = function () { setTimeout(go, 50); }; document.head.appendChild(s);
    }

    /* ---- the photographer's picture: always set, from every kind of response ---- */
    function setVisual(p) {
      if (!p) return;
      S.ph = p;
      var layers = [];
      if (p.image) layers.push('url("' + String(p.image).replace(/"/g, '%22') + '")');
      if (p.avatar) layers.push('url("' + String(p.avatar).replace(/"/g, '%22') + '")');   // sits underneath: shows if the uploaded image fails to load
      layers.push('url("https://img.photozonegraphy.com/assets/bangladesh-map.webp")');   // no picture at all (or it fails to load): the default map
      bgi.style.backgroundImage = layers.join(',');
      ini.textContent = '';
    }

    /* ---- load ---- */
    function getJson(url) { return fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); }); }
    getJson(CONFIG.api + '?action=form&u=' + encodeURIComponent(username) + (opts.preview ? '&preview=1' : '')).then(function (r) {
      if (closed) return;
      if (r.photographer) setVisual(r.photographer);
      if (r.success) { init(r); return; }
      if (r.code === 'auth') {
        return getJson(CONFIG.api + '?action=public&u=' + encodeURIComponent(username)).then(function (q) {
          if (closed) return;
          if (q.photographer) setVisual(q.photographer);
          if (q.success) { S.mode = 'auth'; S.pub = q.photographer; S.pubHire = q.hiring; render(true); }
          else { S.mode = 'blocked'; S.blocked = q; render(true); }
        });
      }
      S.mode = 'blocked'; S.blocked = r; render(true);
    }).catch(function () { if (closed) return; S.mode = 'blocked'; S.blocked = { error: 'Network error. Please check your connection and try again.' }; render(true); });

    function init(r) {
      S.api = r; S.cfg = r.cfg; S.hire = r.hire && r.hire.open ? r.hire : null; S.csrf = r.csrf; S.preview = r.preview; S.locked = r.locked; S.mode = 'form';
      S.d.kind = r.cfg.schedule_on ? 'meeting' : 'message';
      S.d.mode = r.templates.length ? 'template' : 'custom';
      if (r.cfg.durations.length) S.d.dur = r.cfg.durations.indexOf(30) > -1 ? 30 : r.cfg.durations[0];
      var keys = Object.keys(r.slots || {}).sort();
      if (keys.length) { var p = keys[0].split('-'); S.cal = { y: +p[0], m: +p[1] - 1 }; S.first = keys[0]; S.last = keys[keys.length - 1]; }
      render(true);
      clockTimer = setInterval(tick, 30000);
    }

    /* ---- steps ---- */
    function flow() {
      var f = ['basics'];
      if (S.d.kind === 'meeting') f.push('type', 'time'); else if (S.d.kind === 'hire') f.push('hire');
      f.push('message', 'review');
      return f;
    }
    var TITLES = { basics: 'Your details', type: 'How would you like to meet?', time: 'Pick a date and time', hire: 'About the job', message: 'Your message', review: 'Review and send' };
    function cur() { return flow()[Math.min(S.stepI, flow().length - 1)]; }
    function tzFirst() { return S.ph ? S.ph.name.split(' ')[0] : 'Their'; }

    /* ---- left panel + mobile strip ---- */
    function liveRows() {
      var d = S.d, c = S.cfg, rows = [];
      if (d.topic) rows.push([d.kind === 'hire' ? 'Service' : 'Topic', d.topic]);
      if (d.kind === 'message') rows.push(['Request', 'Message only']);
      else if (d.kind === 'hire') { rows.push(['Request', 'Hiring']); if (d.deadline) rows.push(['Needed by', d.deadline]); }
      else {
        if (d.mtype) rows.push(['Meeting', MT[d.mtype][0] + (d.plat ? ' \u00b7 ' + d.plat : '')]);
        if (d.dur) rows.push(['Length', d.dur + ' min']);
        if (d.ts) {
          rows.push(['Your time', fmtD(d.ts, S.tz, true) + ', ' + fmtT(d.ts, S.tz) + ' ' + abbr(d.ts, S.tz)]);
          rows.push([tzFirst() + '\u2019s time', fmtD(d.ts, c.timezone, true) + ', ' + fmtT(d.ts, c.timezone) + ' ' + abbr(d.ts, c.timezone)]);
        }
      }
      return rows;
    }
    function availLines() {
      var c = S.cfg, out = [];
      if (c.schedule_on) {
        out.push(['clock', 'Their time now: <span id="pzbClock"></span>']);
        out.push(['cal', esc(daysText(c.days)) + ' \u00b7 ' + esc(c.start) + '\u2013' + esc(c.end) + ' (' + esc(tzName(c.timezone)) + ')']);
        if (c.date_from || c.date_to) {
          var f = function (k) { try { var p = k.split('-'); return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(+p[0], +p[1] - 1, +p[2])); } catch (e) { return k; } };
          out.push(['cal', 'Taking bookings ' + (c.date_from ? 'from ' + esc(f(c.date_from)) + ' ' : '') + (c.date_to ? 'until ' + esc(f(c.date_to)) : '')]);
        }
      }
      return out;
    }
    function drawSide() {
      var p = S.ph; if (!p) { side.innerHTML = ''; return; }
      var h = '<div class="pzb-who"><b>' + esc(p.name) + '</b><span>@' + esc(p.username) + (p.country ? ' \u00b7 ' + esc(p.country) : '') + '</span></div>';
      if (S.mode === 'form') {
        if (S.hire) h += '<div class="pzb-hirebadge">&#10003; Open for hiring</div>';
        availLines().forEach(function (l) { h += '<div class="pzb-sl">' + svg(l[0]) + '<span>' + l[1] + '</span></div>'; });
        var rows = liveRows();
        h += '<div class="pzb-live"><h4>Your request</h4>' + (rows.length ? rows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') : '<p>Your choices will show up here.</p>') + '</div>';
      } else if (S.mode === 'auth' && S.pubHire) h += '<div class="pzb-hirebadge">&#10003; Open for hiring</div>';
      side.innerHTML = h;
    }
    function stripHtml() {
      if (S.mode !== 'form') return '';
      var c = S.cfg, rows = liveRows(), h = '<div class="pzb-strip">';
      if (c.schedule_on) h += '<b>' + esc(tzFirst()) + '\u2019s time now:</b> <span class="pzbClock2"></span> (' + esc(tzName(c.timezone)) + ')<br>Available ' + esc(daysText(c.days)) + ', ' + esc(c.start) + '\u2013' + esc(c.end) + '<br>';
      if (rows.length) h += rows.map(function (r) { return '<b>' + esc(r[0]) + ':</b> ' + esc(r[1]); }).join(' \u00b7 ');
      return h + '</div>';
    }
    function tick() {
      if (!S.cfg) return;
      var t = fmtT(nowTs(), S.cfg.timezone);
      var a = card.querySelector('#pzbClock'); if (a) a.textContent = t;
      card.querySelectorAll('.pzbClock2').forEach(function (e) { e.textContent = t; });
      var m = card.querySelector('#pzbMyNow'); if (m) m.textContent = fmtT(nowTs(), S.tz);
    }

    /* ---- render ---- */
    function render(focusTitle) {
      var h;
      if (S.mode === 'load') h = '<div class="pzb-spin"></div>';
      else if (S.mode === 'auth') h = viewAuth();
      else if (S.mode === 'blocked') h = viewBlocked();
      else if (S.mode === 'done') h = viewDone();
      else { var k = cur(); h = head(k) + stripHtml() + banner() + ({ basics: vBasics, type: vType, time: vTime, hire: vHire, message: vMessage, review: vReview })[k](); }
      var st = body.scrollTop;
      main.innerHTML = h;
      body.scrollTop = focusTitle ? 0 : st;
      if (focusTitle) { var t = main.querySelector('#pzbTitle'); if (t) { try { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }
      drawSide(); tick(); updMsgUi();
    }
    function head(k) {
      var f = flow(), n = f.length, dots = '';
      for (var i = 0; i < n; i++) dots += '<button type="button" class="pzb-dot' + (i < S.reached || i < S.stepI ? ' d' : '') + (i === S.stepI ? ' c' : '') + '" data-act="goto" data-i="' + i + '"' + (i > S.reached ? ' disabled' : '') + ' aria-label="Step ' + (i + 1) + ': ' + esc(TITLES[f[i]]) + '"></button>';
      return '<div class="pzb-progress"><span>Step ' + (S.stepI + 1) + ' of ' + n + '</span><span class="pzb-tag">' + (k === 'review' ? 'Last step' : 'All required') + '</span></div><div class="pzb-dots">' + dots + '</div>' +
        '<h2 class="pzb-title" id="pzbTitle" tabindex="-1">' + TITLES[k] + '</h2>';
    }
    function banner() {
      if (!S.preview && S.api && S.api.review_due) return '<p class="pzb-note w">You have a finished hire with ' + esc(S.ph.name) + ' waiting for your review. <a href="/clients/sent">Open Sent</a> and rate them \u2014 it shows on their profile.</p>';
      if (!S.preview) return '';
      return '<p class="pzb-note w">' + (S.locked ? 'Locked preview. Contact and booking is available to Pro, Max and Verified members. <a href="' + CONFIG.membershipUrl + '">View plans</a>' : 'This is how visitors see your form. Nothing is sent from here.') + '</p>';
    }
    function errBox() { return (S.busy && S.files.length ? '<div class="pzb-note" id="pzbUp" role="status">' + esc(S.upMsg || 'Preparing\u2026') + '</div>' : '') + (S.err ? '<div class="pzb-err" role="alert">' + esc(S.err) + '</div>' : ''); }
    function upSay(t) { S.upMsg = t; var e = main.querySelector('#pzbUp'); if (e) e.textContent = t; }
    function fsize(n) { return n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
    function fcfg() { return (S.api && S.api.attach) || { files: 3, mb: 25, days: 30, folder: 'clients-upload' }; }
    function filesKey() { return S.files.map(function (f) { return f.name + ':' + f.size + ':' + f.lastModified; }).join('|'); }
    function addFiles(list) {
      var c = fcfg(), say = '', arr = Array.prototype.slice.call(list || []);
      arr.forEach(function (f) {
        var k = window.PZCloudSend ? window.PZCloudSend.kind(f) : ((/\.(jpe?g|png|webp|gif|avif|mp4|m4v|mov|webm|pdf)$/i.test(f.name)) ? 'x' : '');
        if (!k) { say = 'Only pictures, videos and PDF files can be added here.'; return; }
        if (!f.size) return;
        if (S.files.some(function (x) { return x.name === f.name && x.size === f.size; })) return;
        if (S.files.length >= c.files) { say = 'You can add up to ' + c.files + ' files here' + (c.files < 50 ? '. Pro and Max members can add 50' : '') + '. For more, share a Cloud link instead.'; return; }
        var tot = S.files.reduce(function (a, x) { return a + x.size; }, 0) + f.size;
        if (tot > c.mb * 1048576) { say = 'That is over the ' + c.mb + ' MB limit for one request: ' + f.name; return; }
        S.files.push(f);
      });
      if (S.files.length) { S.d.attach = ''; S.upUrl = ''; }
      S.err = say; render(false);
    }
    function thumbOf(f) {
      if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)) { if (!f.__u) { try { f.__u = URL.createObjectURL(f); } catch (e) { f.__u = ''; } } if (f.__u) return '<img src="' + f.__u + '" alt="">'; }
      return '<span>' + (/\.pdf$/i.test(f.name) ? 'PDF' : (f.name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase()) + '</span>';
    }
    function dropZone() {
      var c = fcfg(), h = '<div class="pzb-label">Files <small>optional \u00b7 pictures, videos and PDF</small></div>';
      h += '<div class="pzb-drop" id="pzbDrop" tabindex="0" role="button" aria-label="Add files"><b>Drop files here</b><span>or <u>choose files</u></span><small>Up to ' + c.files + ' files, ' + c.mb + ' MB in total. Saved in your own Cloud, original quality.</small><input type="file" id="pzbFile" multiple hidden accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/quicktime,video/webm,application/pdf,.jpg,.jpeg,.png,.webp,.gif,.avif,.mp4,.m4v,.mov,.webm,.pdf"></div>';
      if (S.files.length) h += '<ul class="pzb-flist">' + S.files.map(function (f, i) { return '<li><i>' + thumbOf(f) + '</i><div><b>' + esc(f.name) + '</b><small>' + fsize(f.size) + '</small></div><button type="button" class="pzb-x" data-act="rmfile" data-i="' + i + '" aria-label="Remove ' + esc(f.name) + '">' + svg('x') + '</button></li>'; }).join('') + '</ul>' +
        '<p class="pzb-help">They are saved in your Cloud, in the folder \u201c' + esc(c.folder) + '\u201d (made for you automatically), and ' + esc(S.ph.name.split(' ')[0]) + ' sees them as pictures, not as a link. If your Cloud is full, delete that folder.</p>';
      if (!S.files.length) {
        if (S.linkOpen || S.d.attach) h += '<div class="pzb-field" style="margin-top:10px"><label for="pzbAttach">Share link <small>optional</small></label><input id="pzbAttach" type="url" inputmode="url" placeholder="https://photozonegraphy.com/s/..." value="' + esc(S.d.attach) + '"><p class="pzb-help" id="pzbAttachHelp">PhotoZone Cloud, Google Drive and Google Docs links are accepted. Other links are not.</p></div>';
        else h += '<p class="pzb-help"><button type="button" class="pzb-link" data-act="linkopen">Have more files? Paste a Cloud or Google Drive link instead</button></p>';
      }
      return h;
    }
    function nav(label, act, back, disabled) {
      return '<div class="pzb-nav">' + (back ? '<button type="button" class="pzb-btn pzb-ghost" data-act="back">Back</button>' : '<button type="button" class="pzb-btn pzb-ghost" data-act="close">Cancel</button>') +
        '<button type="button" class="pzb-btn pzb-pri" data-act="' + act + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>';
    }
    function meBar() {
      var m = S.api.me, place = [m.city, m.country].filter(Boolean).join(', ');
      return '<div class="pzb-me"><span><b>' + esc(m.name) + '</b> @' + esc(m.username) + '<br>' + (place ? esc(place) : 'No location set') + '</span>' +
        '<button type="button" class="pzb-link" data-act="loc">' + (m.city ? 'Not right? Update city' : 'Set your city') + '</button></div>';
    }

    function viewAuth() {
      var first = S.pub.name.split(' ')[0];
      return '<div class="pzb-badge">' + svg(S.pubHire ? 'brief' : 'cal') + '</div><h2 class="pzb-title" id="pzbTitle" tabindex="-1">Log in or sign up to ' + (S.pubHire ? 'contact or hire ' : 'contact ') + esc(first) + '</h2>' +
        '<p class="pzb-lede">Only signed-in members can message photographers, book a meeting or send a hiring request. It keeps spam away, so replies are worth your while. After you sign in you come straight back to ' + esc(S.pub.name) + '\u2019s profile.</p>' +
        '<div class="pzb-nav"><a class="pzb-btn pzb-pri" href="' + CONFIG.loginUrl + '">Log in</a><a class="pzb-btn pzb-out" href="' + CONFIG.signupUrl + '">Create a free account</a></div>' +
        '<p class="pzb-fine">Free accounts can contact up to 3 photographers a day. Verified, Pro and Max members get higher limits.</p>';
    }
    function viewBlocked() {
      var b = S.blocked || {};
      var msg = b.error || 'This form is not available right now.';
      return '<div class="pzb-badge w">' + svg('alert') + '</div><h2 class="pzb-title" id="pzbTitle" tabindex="-1">' + (b.code === 'unavailable' ? 'Not available' : b.code === 'paused' ? 'Away for now' : 'You can\u2019t send this right now') + '</h2>' +
        '<p class="pzb-lede">' + esc(msg) + '</p>' +
        (['pair_limit', 'day_limit', 'members_only'].indexOf(b.code) > -1 ? '<p class="pzb-note">Verified, Pro and Max members get higher limits and can contact every photographer. <a href="' + CONFIG.membershipUrl + '">View plans</a></p>' : '') +
        '<div class="pzb-nav"><button type="button" class="pzb-btn pzb-pri" data-act="close">Close</button></div>';
    }

    /* step: details */
    function topicList() { return S.d.kind === 'hire' ? ((S.hire && S.hire.services && S.hire.services.length) ? S.hire.services : S.cfg.topics) : S.cfg.topics; }
    function vBasics() {
      var c = S.cfg, d = S.d, h = '';
      if (c.headline) h += '<p class="pzb-lede">' + esc(c.headline) + '</p>';
      h += meBar();
      h += '<div class="pzb-field"><label for="pzbPhone">Phone number <small>' + (c.require_phone ? 'required' : 'optional') + '</small></label><input id="pzbPhone" type="tel" inputmode="tel" maxlength="20" placeholder="+880 1XXX XXXXXX" value="' + esc(d.phone) + '"></div>';
      var kinds = [];
      if (c.schedule_on) kinds.push(['meeting', 'Schedule a meeting']);
      kinds.push(['message', 'Send a message']);
      if (S.hire) kinds.push(['hire', 'Hire']);
      if (kinds.length > 1) h += '<div class="pzb-label" style="margin-top:2px">What would you like to do?</div><div class="pzb-seg">' + kinds.map(function (k) { return '<button type="button" data-act="kind" data-v="' + k[0] + '" class="' + (d.kind === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div>';
      if (d.kind !== 'hire') h += '<div class="pzb-label">What is it about?</div><div class="pzb-chips">' + c.topics.map(function (t, i) { return '<button type="button" class="pzb-chip' + (d.topic === t ? ' on' : '') + '" data-act="topic" data-i="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>';
      else h += '<div class="pzb-note g" style="margin-top:12px"><b>' + esc(S.ph.name.split(' ')[0]) + ' is open for hiring.</b>' + (S.hire.headline ? ' ' + esc(S.hire.headline) : '') + (S.hire.rate ? '<br>Rates: ' + esc(S.hire.rate) : '') + (S.hire.avail ? '<br>Availability: ' + esc(S.hire.avail) : '') + '</div>';
      return h + errBox() + nav('Next', 'next', false);
    }

    /* step: hiring details */
    function vHire() {
      var d = S.d, hr = S.hire, list = topicList(), h = '<div class="pzb-label" style="margin-top:0">Which service do you need?</div><div class="pzb-chips">' +
        list.map(function (t, i) { return '<button type="button" class="pzb-chip' + (d.topic === t ? ' on' : '') + '" data-act="topic" data-i="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>';
      h += '<div class="pzb-row2" style="margin-top:12px"><div class="pzb-field"><label for="pzbDead">Needed by <small>optional</small></label><input type="date" id="pzbDead" value="' + esc(d.deadline) + '"></div>' +
        '<div class="pzb-field"><label for="pzbBud">Budget <small>optional</small></label><input id="pzbBud" maxlength="60" placeholder="e.g. $300 to $500" value="' + esc(d.budget) + '"></div></div>';
      if (hr.remote) h += '<label class="pzb-chk2"><input type="checkbox" id="pzbRemote"' + (d.remote ? ' checked' : '') + '> The work can be done remotely</label>';
      h += '<div class="pzb-field"><label for="pzbHloc">Where would the work take place? <small>' + (d.remote || hr.travel ? 'optional' : 'required') + '</small></label><input id="pzbHloc" maxlength="120" placeholder="City, venue or area" value="' + esc(d.hloc) + '">' +
        (hr.travel ? '<p class="pzb-help">' + esc(S.ph.name.split(' ')[0]) + ' is willing to travel.</p>' : '') + '</div>';
      return h + errBox() + nav('Next', 'next', true);
    }

    /* step: meeting type */
    function vType() {
      var c = S.cfg, d = S.d, h = '';
      if (c.prep_note) h += '<p class="pzb-note">' + esc(c.prep_note) + '</p>';
      h += '<div class="pzb-cards">' + c.meeting_types.map(function (t) {
        var off = t === 'offline' && !S.api.offline.allowed;
        return '<button type="button" class="pzb-opt' + (d.mtype === t ? ' on' : '') + '" data-act="mtype" data-v="' + t + '"' + (off ? ' disabled' : '') + '><b>' + MT[t][0] + '</b><small>' + (t === 'offline' && c.offline_area ? esc(c.offline_area) : MT[t][1]) + '</small></button>';
      }).join('') + '</div>';
      if (c.meeting_types.indexOf('offline') > -1 && !S.api.offline.allowed) h += '<p class="pzb-note w" style="margin-top:8px">' + esc(S.api.offline.reason) + ' <a href="' + CONFIG.membershipUrl + '">View plans</a></p>';
      if (d.mtype === 'online' && c.platforms.length) h += '<div class="pzb-label">Preferred platform</div><div class="pzb-chips">' + c.platforms.map(function (p, i) { return '<button type="button" class="pzb-chip' + (d.plat === p ? ' on' : '') + '" data-act="plat" data-i="' + i + '">' + esc(p) + '</button>'; }).join('') + '</div>';
      if (d.mtype === 'offline') h += '<div class="pzb-label">Where would you like to meet?</div><div class="pzb-field"><label for="pzbLcity">City <small>required</small></label><input id="pzbLcity" maxlength="80" placeholder="For example: Sylhet" value="' + esc(d.lcity) + '"></div>' +
        '<div class="pzb-field"><label for="pzbArea">Exact place or address <small>required</small></label><input id="pzbArea" maxlength="255" placeholder="Cafe or venue name, street, landmark" value="' + esc(d.area) + '"><p class="pzb-help">Be as exact as you can: venue name, street or area, and a nearby landmark. Meet in a public place for a first meeting.</p></div>';
      h += '<div class="pzb-label">Length</div><div class="pzb-chips">' + c.durations.map(function (m) { return '<button type="button" class="pzb-chip' + (d.dur === m ? ' on' : '') + '" data-act="dur" data-v="' + m + '">' + m + ' min</button>'; }).join('') + '</div>';
      return h + errBox() + nav('Next', 'next', true);
    }

    /* step: date and time */
    function tzBar() {
      var h = '<p class="pzb-tzrow">Your timezone: <b>' + esc(tzName(S.tz)) + '</b> (now <span id="pzbMyNow"></span>) <button type="button" class="pzb-link" data-act="tzchange">' + (S.tzOpen ? 'Done' : 'Change') + '</button></p>';
      if (S.tzOpen) h += '<div class="pzb-field"><select id="pzbTz" aria-label="Your timezone">' + allZones(S.tz).map(function (z) { return '<option value="' + esc(z) + '"' + (z === S.tz ? ' selected' : '') + '>' + esc(tzName(z)) + '</option>'; }).join('') + '</select><p class="pzb-help">Detected from your device. Change it only if it is wrong, for example when you use a VPN. Every time here is shown in this zone and converted exactly for ' + esc(tzFirst()) + '.</p></div>';
      return h;
    }
    function vTime() {
      var d = S.d, c = S.cfg, h = tzBar();
      if (!d.custom) h += calendar();
      else {
        h += '<p class="pzb-note">Suggest the time that suits you. ' + esc(tzFirst()) + ' can accept or propose another. It must be at least ' + (c.min_notice_h >= 24 ? (c.min_notice_h / 24) + ' day(s)' : c.min_notice_h + ' hour(s)') + ' from now and within ' + c.max_days + ' days. Enter the time in your timezone (' + esc(tzName(S.tz)) + ').</p>' +
          '<div class="pzb-row2"><div class="pzb-field"><label for="pzbCDate">Date</label><input type="date" id="pzbCDate" value="' + esc(d.cDate) + '"></div><div class="pzb-field"><label for="pzbCTime">Time</label><input type="time" id="pzbCTime" value="' + esc(d.cTime) + '"></div></div>';
        h += '<div id="pzbCNote">' + customNote() + '</div>';
      }
      h += '<p style="margin:10px 0 0"><button type="button" class="pzb-link" data-act="customtime">' + (d.custom ? 'Pick from available times instead' : 'None of these work? Suggest your own time') + '</button></p>';
      return h + errBox() + nav('Next', 'next', true);
    }
    function customNote() {
      var d = S.d, c = S.cfg;
      if (!d.cDate || !d.cTime) return '';
      if (!d.ts) return '<p class="pzb-note w">That time does not exist in your timezone (a clock change skips it). Please choose another.</p>';
      return '<p class="pzb-note g">' + esc(fmtD(d.ts, S.tz, true) + ', ' + fmtT(d.ts, S.tz) + ' ' + abbr(d.ts, S.tz)) + ' for you is <b>' + esc(fmtD(d.ts, c.timezone, true) + ', ' + fmtT(d.ts, c.timezone) + ' ' + abbr(d.ts, c.timezone)) + '</b> for ' + esc(tzFirst()) + '.</p>';
    }
    function calendar() {
      var d = S.d, sl = S.api.slots || {}, keys = Object.keys(sl);
      if (!keys.length) return '<p class="pzb-note w">No times are open right now. You can suggest your own time below.</p>';
      var cal = S.cal, y = cal.y, m = cal.m, lead = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
      var fy = +S.first.split('-')[0], fm = +S.first.split('-')[1] - 1, ly = +S.last.split('-')[0], lm = +S.last.split('-')[1] - 1;
      var h = '<div class="pzb-cal"><div class="pzb-calh"><button type="button" data-act="calprev" aria-label="Previous month"' + (y * 12 + m <= fy * 12 + fm ? ' disabled' : '') + '>&lsaquo;</button><b>' + esc(monthName(y, m)) + '</b>' +
        '<button type="button" data-act="calnext" aria-label="Next month"' + (y * 12 + m >= ly * 12 + lm ? ' disabled' : '') + '>&rsaquo;</button></div><div class="pzb-grid">';
      DOW.forEach(function (n) { h += '<div class="pzb-dow">' + n + '</div>'; });
      for (var i = 0; i < lead; i++) h += '<div></div>';
      for (var day = 1; day <= dim; day++) {
        var key = y + '-' + pad(m + 1) + '-' + pad(day), av = !!sl[key];
        h += '<button type="button" class="pzb-day' + (av ? ' av' : '') + (d.day === key ? ' on' : '') + '"' + (av ? ' data-act="day" data-v="' + key + '"' : ' tabindex="-1" aria-disabled="true"') + '>' + day + '</button>';
      }
      h += '</div>';
      if (d.day && sl[d.day]) {
        var info = sl[d.day], list = info.s.filter(function (t) { return t + d.dur * 60 <= info.e; });
        h += list.length ? '<div class="pzb-times">' + list.map(function (t) {
          var other = dkey(t, S.tz) !== d.day;
          return '<button type="button" class="pzb-time' + (d.ts === t ? ' on' : '') + '" data-act="time" data-v="' + t + '">' + esc(fmtT(t, S.tz)) + (other ? '<small>' + esc(fmtD(t, S.tz)) + '</small>' : '') + '</button>';
        }).join('') + '</div>' : '<p class="pzb-tz">No times fit a ' + d.dur + ' minute meeting on this day.</p>';
        if (d.ts) h += '<p class="pzb-tz"><b>' + esc(fmtT(d.ts, S.tz) + ' ' + abbr(d.ts, S.tz)) + '</b> for you is <b>' + esc(fmtT(d.ts, S.cfg.timezone) + ' ' + abbr(d.ts, S.cfg.timezone)) + '</b> for ' + esc(tzFirst()) + '.</p>';
      }
      return h + '<p class="pzb-tz">Days are in ' + esc(tzFirst()) + '\u2019s calendar (' + esc(tzName(S.cfg.timezone)) + '). Times are shown in your timezone.</p></div>';
    }
    function customTs() { var d = S.d; return (d.cDate && d.cTime) ? zonedTs(d.cDate, d.cTime, S.tz) : 0; }

    /* step: message */
    function tplList() { return S.api.templates.filter(function (t) { return !t.meeting || S.d.kind === 'meeting'; }); }
    function renderTpl(t) {
      var m = S.api.me, first = S.ph.name.split(' ')[0], from = m.name + (m.country ? ' from ' + m.country : '');
      return t.text.replace('{to}', first).replace('{from}', from).replace('{topic}', (S.d.topic || 'something').toLowerCase());
    }
    function curTpl() { return tplList().filter(function (t) { return t.key === S.d.tpl; })[0] || null; }
    function vMessage() {
      var d = S.d, c = S.cfg, tp = tplList(), canTpl = tp.length > 0, canCustom = c.custom_on, h = '';
      if (d.mode === 'template' && !canTpl) d.mode = 'custom';
      if (d.mode === 'custom' && !canCustom) d.mode = 'template';
      h += subjectBlock();
      if (canTpl && canCustom) h += '<div class="pzb-seg"><button type="button" data-act="mode" data-v="template" class="' + (d.mode === 'template' ? 'on' : '') + '">Quick template</button><button type="button" data-act="mode" data-v="custom" class="' + (d.mode === 'custom' ? 'on' : '') + '">Write your own</button></div>';
      if (d.mode === 'template') {
        h += '<div class="pzb-label">Choose a template</div><div class="pzb-chips">' + tp.map(function (t) { return '<button type="button" class="pzb-chip' + (d.tpl === t.key ? ' on' : '') + '" data-act="tpl" data-v="' + t.key + '">' + esc(t.label) + '</button>'; }).join('') + '</div>';
        var cu = curTpl();
        if (cu) {
          var txt = d.tplEdited ? d.tplText : renderTpl(cu);
          h += '<div class="pzb-field" style="margin-top:12px"><label for="pzbTpl">Your message <small>you can edit it</small></label><textarea id="pzbTpl" maxlength="' + S.api.max_msg + '">' + esc(txt) + '</textarea><p class="pzb-help" id="pzbTplState"></p></div>';
        }
      } else {
        h += '<div class="pzb-field" style="margin-top:12px"><label for="pzbMsg">Your message <small id="pzbCount"></small></label><textarea id="pzbMsg" maxlength="' + S.api.max_msg + '" style="min-height:190px" placeholder="Say who you are and what you need.">' + esc(d.msg) + '</textarea>' +
          '<p class="pzb-help">Short, clear messages get more replies, but you can write as much as you need.' + (c.instant ? '' : ' Custom messages may be checked by our team first, so delivery can take up to ' + S.api.review_hours + ' hours.') + '</p></div>';
      }
      h += dropZone();
      if (c.ask_budget && d.kind !== 'hire') h += '<div class="pzb-field"><label for="pzbBudget">Budget <small>' + (c.require_budget ? 'required' : 'optional') + '</small></label><input id="pzbBudget" maxlength="60" value="' + esc(d.budget) + '"></div>';
      return h + errBox() + nav('Review', 'next', true);
    }
    function updMsgUi() {
      var d = S.d, a = main.querySelector('#pzbAttach'), ah = main.querySelector('#pzbAttachHelp');
      if (a && ah) { var bad = a.value.trim() !== '' && !attachOk(a.value); ah.classList.toggle('bad', bad); if (bad) ah.textContent = 'This link is not accepted. Use a PhotoZone Cloud share link (photozonegraphy.com/s/... or /cloud/share/...), Google Drive or Google Docs.'; }
      var c = main.querySelector('#pzbCount'); if (c && S.api) c.textContent = d.msg.length + ' / ' + S.api.max_msg;
      var st = main.querySelector('#pzbTplState');
      if (st && S.api) { st.className = 'pzb-help' + (d.tplEdited && !S.cfg.instant ? ' bad' : ''); st.textContent = d.tplEdited ? (S.cfg.instant ? 'You changed the template, so this is sent as your own message.' : 'You changed the template, so this is sent as a custom message and may be checked by our team first (up to ' + S.api.review_hours + ' hours).') : 'Sent right away' + (S.api.me.new_account ? ', after a quick check because your account is new.' : '.'); }
    }
    function isCustomSend() { var d = S.d; return d.mode === 'custom' || d.tplEdited || d.subjKey === 'custom'; }
    function hasLink() { var d = S.d, t = d.mode === 'custom' ? d.msg : (d.tplEdited ? d.tplText : ''); return /(https?:\/\/|www\.)\S+/i.test(t); }
    function subjList() { return (S.api.subjects && S.api.subjects[S.d.kind]) || []; }
    function subjText(i) { return (subjList()[i] || '').replace('{topic}', S.d.topic || 'your request'); }
    function subjectBlock() {
      var d = S.d, list = subjList(), cu = S.cfg.custom_subject;
      if (!list.length) return '';
      var h = '<div class="pzb-field"><label for="pzbSubj">Subject <small>shown in their inbox</small></label><select id="pzbSubj">' +
        list.map(function (t, i) { return '<option value="p' + i + '"' + (d.subjKey === 'p' + i ? ' selected' : '') + '>' + esc(subjText(i)) + '</option>'; }).join('') +
        (cu ? '<option value="custom"' + (d.subjKey === 'custom' ? ' selected' : '') + '>Write my own subject</option>' : '') + '</select>';
      if (d.subjKey === 'custom') h += '<input id="pzbSubjC" maxlength="120" placeholder="A short, clear subject" value="' + esc(d.subject) + '" style="margin-top:8px"><p class="pzb-help">Your own subject is checked by our team first, so delivery can take up to ' + S.api.review_hours + ' hours. Please keep links out of it.</p>';
      return h + '</div>';
    }

    /* step: review */
    function vReview() {
      var d = S.d, a = S.api, rows = '';
      function row(k, v) { rows += '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }
      row('To', S.ph.name); row('Subject', d.subjKey === 'custom' ? d.subject : subjText(+d.subjKey.slice(1))); row(d.kind === 'hire' ? 'Service' : 'About', d.topic);
      if (d.kind === 'hire') { if (d.deadline) row('Needed by', d.deadline); if (d.budget) row('Budget', d.budget); row('Remote', d.remote ? 'Yes' : 'No'); if (d.hloc) row('Where', d.hloc); }
      if (d.kind === 'meeting') {
        row('Meeting', MT[d.mtype][0] + (d.mtype === 'online' && d.plat ? ' (' + d.plat + ')' : ''));
        row('Your time', fmtD(d.ts, S.tz, true) + ', ' + fmtT(d.ts, S.tz) + ' ' + abbr(d.ts, S.tz) + (d.custom ? ' (your suggestion)' : ''));
        row(tzFirst() + '\u2019s time', fmtD(d.ts, S.cfg.timezone, true) + ', ' + fmtT(d.ts, S.cfg.timezone) + ' ' + abbr(d.ts, S.cfg.timezone));
        row('Length', d.dur + ' min'); if (d.mtype === 'offline') { row('City', d.lcity); row('Exact place', d.area); }
      }
      var cu = curTpl(), txt = d.mode === 'custom' ? d.msg : d.tplText;
      row('Message', d.mode === 'template' && !d.tplEdited ? (cu ? cu.label + ' template' : '') : (txt.slice(0, 90) + (txt.length > 90 ? '\u2026' : '')));
      if (S.files.length) row('Files', S.files.length + (S.files.length === 1 ? ' file' : ' files') + ' from your device'); else if (d.attach) row('Files', d.attach); if (d.phone) row('Phone', d.phone); if (d.budget && d.kind !== 'hire') row('Budget', d.budget);
      var l = a.limits, review = !S.cfg.instant && (isCustomSend() || a.me.new_account), first = S.ph.name.split(' ')[0];
      return '<div class="pzb-sum">' + rows + '</div>' + meBar() +
        '<div class="pzb-share"><p><b>What ' + esc(first) + ' receives:</b> your name, username, profile picture, city and country, public links' + (d.phone ? ', phone number' : '') + ' and your account email (' + esc(a.me.email_masked) + ').</p>' +
        '<p><b>You are responsible</b> for the information you share and for what you agree with ' + esc(first) + '. Your email address is saved in our database. ' + (S.cfg.instant ? '' : 'Some messages are checked by our team before they are sent.') + '</p></div>' +
        '<label class="pzb-check"><input type="checkbox" id="pzbConsent"' + (d.consent ? ' checked' : '') + '><span>I understand and agree to share these details with ' + esc(first) + '.</span></label>' +
        '<p class="pzb-note ' + (review ? 'w' : 'g') + '">' + (hasLink() ? 'We check links automatically before sending, usually within 1 to 2 minutes. ' : '') + (review ? (a.me.new_account ? 'Your account is less than 24 hours old, so our team checks your first messages (up to ' + a.review_hours + ' hours). ' : 'Our team checks this message before it is sent (up to ' + a.review_hours + ' hours). ') : (hasLink() ? 'It is sent as soon as the link check passes. ' : 'This is sent right away. ')) +
        'You get an email and a notification with a reference number. You can send ' + l.pair_max + ' message' + (l.pair_max > 1 ? 's' : '') + ' to one photographer' + ' and contact up to ' + l.day_max + ' photographers a day' + '.</p>' +
        '<input class="pzb-hp" id="pzbHp" tabindex="-1" autocomplete="off" aria-hidden="true">' + errBox() +
        '<div class="pzb-nav"><button type="button" class="pzb-btn pzb-ghost" data-act="back">Back</button>' +
        (S.preview ? '<button type="button" class="pzb-btn pzb-pri" data-act="close">Close preview</button>' : '<button type="button" class="pzb-btn pzb-pri" data-act="send"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending\u2026' : 'Send') + '</button>') + '</div>';
    }

    /* ---- validation ---- */
    function validate(k) {
      var d = S.d, c = S.cfg;
      if (k === 'basics') {
        if (d.kind !== 'hire' && !d.topic) return 'Please choose what this is about.';
        if (d.phone && !/^\+?[0-9 ()\-]{7,20}$/.test(d.phone)) return 'That phone number does not look right.';
        if (c.require_phone && !d.phone) return S.ph.name + ' asks for a phone number.';
      } else if (k === 'hire') {
        if (!d.topic) return 'Please choose the service you need.';
        if (!d.remote && !S.hire.travel && d.hloc.trim().length < 2) return 'Please tell us where the work would take place.';
      } else if (k === 'type') {
        if (!d.mtype) return 'Please choose a meeting type.';
        if (d.mtype === 'online' && c.platforms.length && !d.plat) return 'Please choose a platform.';
        if (d.mtype === 'offline') { if (d.lcity.trim().length < 2) return 'Please enter the city where you would like to meet.'; if (d.area.trim().length < 5) return 'Please enter the exact place or address.'; }
        if (!d.dur) return 'Please choose a meeting length.';
      } else if (k === 'time') {
        if (d.custom) {
          if (!d.cDate || !d.cTime) return 'Please choose a date and a time.';
          var ts = customTs(); if (!ts) return 'That time does not exist in your timezone (a clock change skips it). Please choose another.';
          var n = nowTs();
          if (ts < n + c.min_notice_h * 3600 || ts > n + c.max_days * 86400) return 'Please choose a time at least ' + (c.min_notice_h >= 24 ? (c.min_notice_h / 24) + ' day(s)' : c.min_notice_h + ' hour(s)') + ' from now and within ' + c.max_days + ' days.';
          var key = dkey(ts, c.timezone);
          if ((c.date_from && key < c.date_from) || (c.date_to && key > c.date_to)) return 'That date is outside the dates ' + S.ph.name + ' is taking bookings.';
          d.ts = ts;
        } else if (!d.ts) return 'Please pick a day and a time.';
      } else if (k === 'message') {
        if (d.subjKey === 'custom') { if (d.subject.trim().length < 5) return 'Your subject is a bit short.'; if (/https?:\/\/|www\./i.test(d.subject)) return 'Please keep links out of the subject.'; }
        if (d.mode === 'template') {
          if (!curTpl()) return 'Please choose a template.';
          if (d.tplEdited && d.tplText.trim().length < 20) return 'Your message is a bit short. Add a few more words.';
        } else if (d.msg.trim().length < 20) return 'Your message is a bit short. Add a few more words.';
        if (d.attach && !attachOk(d.attach)) return 'The share link is not accepted. Use PhotoZone Cloud, Google Drive or Google Docs.';
        if (c.require_budget && d.kind !== 'hire' && !d.budget.trim()) return S.ph.name + ' asks for a budget.';
      }
      return '';
    }

    /* ---- send ---- */
    function send() {
      if (S.busy) return;
      var d = S.d;
      if (!d.consent) { S.err = 'Please confirm that you agree to share your details.'; render(false); return; }
      S.busy = true; S.err = ''; S.upMsg = ''; render(false);
      if (!S.files.length) { submit(); return; }
      var key = filesKey();
      if (S.upUrl && S.upKey === key) { d.attach = S.upUrl; submit(); return; }      // already saved on a first try
      loadSend().then(function () {
        return window.PZCloudSend.upload({ files: S.files, path: fcfg().folder + '/' + username, label: 'Request to ' + S.ph.name, days: fcfg().days, onStatus: upSay });
      }).then(function (r) { if (closed) return; S.upUrl = r.url; S.upKey = key; d.attach = r.url; submit(); })
        .catch(function (e) { if (closed) return; S.busy = false; S.err = (e && e.message) || 'The files could not be saved to your Cloud.'; render(false); });
    }
    function loadSend() {
      if (window.PZCloudSend) return Promise.resolve();
      return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = CONFIG.sendScriptUrl; s.onload = ok; s.onerror = function () { no(new Error('Could not load the file uploader. Check your connection.')); }; document.head.appendChild(s); });
    }
    function submit() {
      var d = S.d;
      var hp = main.querySelector('#pzbHp'), fd = new FormData();
      fd.append('action', 'submit'); fd.append('csrf_token', S.csrf); fd.append('u', username);
      fd.append('kind', d.kind); fd.append('subject_key', d.subjKey); if (d.subjKey === 'custom') fd.append('subject', d.subject); fd.append('topic', d.topic); fd.append('meeting_type', d.kind === 'meeting' ? d.mtype : 'none');
      fd.append('sender_tz', S.tz); fd.append('consent', '1'); fd.append('pzg_guard_field', hp ? hp.value : '');
      if (d.kind === 'meeting') { fd.append('meeting_ts', d.ts); fd.append('duration', d.dur); fd.append('platform', d.plat); fd.append('location_city', d.lcity); fd.append('location_note', d.area); if (d.custom) fd.append('custom_time', '1'); }
      if (d.kind === 'hire') { fd.append('hire_deadline', d.deadline); fd.append('hire_location', d.hloc); if (d.remote) fd.append('hire_remote', '1'); }
      if (d.mode === 'template') { fd.append('template_key', d.tpl); if (d.tplEdited) fd.append('message', d.tplText); } else fd.append('message', d.msg);
      fd.append('attach_url', d.attach); fd.append('phone', d.phone); fd.append('budget', d.budget);
      fetch(CONFIG.api, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); })
        .then(function (r) {
          if (closed) return; S.busy = false;
          if (r.success) { S.result = r; S.sent = true; S.mode = 'done'; emit(r.status === 'queued' ? 'sent' : 'queued', { ref: r.ref }); render(true); return; }
          if (['pair_limit', 'day_limit', 'blocked', 'busy', 'unavailable', 'expired', 'auth', 'members_only', 'new_not_accepted', 'paused', 'too_new'].indexOf(r.code) > -1) { S.mode = 'blocked'; S.blocked = r; if (r.photographer) setVisual(r.photographer); render(true); return; }
          S.err = r.error || 'Something went wrong. Please try again.'; render(false);
        })
        .catch(function () { if (closed) return; S.busy = false; S.err = 'Network error. Please check your connection and try again.'; render(false); });
    }
    function viewDone() {
      var r = S.result, name = S.ph.name, instant = r.status === 'queued';
      return '<div class="pzb-badge">' + svg('check') + '</div><h2 class="pzb-title" id="pzbTitle" tabindex="-1">' + (instant ? (r.kind === 'hire' ? 'Hiring request sent' : 'Message sent') : 'Message received') + '</h2>' +
        '<div class="pzb-ref">' + esc(r.ref) + '</div>' +
        (r.thanks ? '<p class="pzb-note g">' + esc(r.thanks) + '</p>' : '') +
        '<p class="pzb-lede">' + (instant ? esc(name) + ' will get your message by email now, with a notification on PhotoZone Graphy. They will answer you directly at your account email.'
          : r.status === 'scanning' ? 'We are checking the link in your message. This usually takes a minute or two, then ' + esc(name) + ' gets it automatically. You will get an email and a notification when it is sent. ' : (r.held ? 'Our team will check your message first, because your account is new or the message needs a closer look. ' : 'Our team will check your message and pass it on to ' + esc(name) + ', usually within ' + r.review_hours + ' hours. ') + 'You will get an email and a notification as soon as it is sent, or if it cannot be sent.') + '</p>' +
        '<p class="pzb-note">Keep your reference number. We sent a copy to your account email.</p>' +
        '<div class="pzb-nav"><a class="pzb-btn pzb-out" href="/clients/sent">View in Sent</a><button type="button" class="pzb-btn pzb-pri" data-act="close">Done</button></div>';
    }

    /* ---- events ---- */
    function goNext() {
      var k = cur(); S.err = validate(k);
      if (S.err) { render(false); return; }
      S.stepI++; if (S.stepI > S.reached) S.reached = S.stepI; render(true);
    }
    card.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled || S.busy) return;
      var a = t.getAttribute('data-act'), v = t.getAttribute('data-v'), i = +t.getAttribute('data-i'), d = S.d;
      S.err = '';
      if (a === 'close') { close(); return; }
      if (a === 'loc') { openLocation(); return; }
      if (a === 'next') { goNext(); return; }
      if (a === 'back') { S.stepI = Math.max(0, S.stepI - 1); render(true); return; }
      if (a === 'goto') { if (i <= S.reached) { S.stepI = i; render(true); } return; }
      if (a === 'send') { send(); return; }
      if (a === 'rmfile') { S.files.splice(i, 1); S.upUrl = ''; render(false); return; }
      if (a === 'linkopen') { S.linkOpen = true; render(false); var ai = main.querySelector('#pzbAttach'); if (ai) ai.focus(); return; }
      if (a === 'kind') {
        d.kind = v; d.subjKey = 'p0'; S.stepI = 0; S.reached = 0;
        if (v !== 'meeting') { d.mtype = ''; d.ts = 0; d.day = ''; d.custom = false; }
        if (d.topic && topicList().indexOf(d.topic) < 0) d.topic = '';
        if (v === 'hire') d.tpl = d.tpl === 'meeting' ? '' : d.tpl;
      }
      else if (a === 'topic') d.topic = topicList()[i];
      else if (a === 'mtype') { d.mtype = v; if (v !== 'online') d.plat = ''; }
      else if (a === 'plat') d.plat = S.cfg.platforms[i];
      else if (a === 'dur') { d.dur = +v; var inf = S.api.slots[d.day]; if (!d.custom && d.ts && (!inf || d.ts + d.dur * 60 > inf.e)) d.ts = 0; }
      else if (a === 'day') { d.day = v; d.ts = 0; }
      else if (a === 'time') d.ts = +v;
      else if (a === 'customtime') { d.custom = !d.custom; d.ts = 0; d.day = ''; }
      else if (a === 'tzchange') { S.tzOpen = !S.tzOpen; }
      else if (a === 'calprev') { S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } }
      else if (a === 'calnext') { S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } }
      else if (a === 'mode') { d.mode = v; }
      else if (a === 'tpl') { d.tpl = v; d.tplEdited = false; d.tplText = ''; }
      render(false);
    });
    card.addEventListener('input', function (e) {
      var id = e.target.id, d = S.d;
      if (id === 'pzbSubjC') d.subject = e.target.value;
      else if (id === 'pzbArea') d.area = e.target.value;
      else if (id === 'pzbLcity') d.lcity = e.target.value;
      else if (id === 'pzbMsg') d.msg = e.target.value;
      else if (id === 'pzbTpl') { var cu = curTpl(); d.tplText = e.target.value; d.tplEdited = !!cu && norm(e.target.value) !== norm(renderTpl(cu)); }
      else if (id === 'pzbPhone') d.phone = e.target.value.trim();
      else if (id === 'pzbBudget' || id === 'pzbBud') d.budget = e.target.value;
      else if (id === 'pzbAttach') d.attach = e.target.value.trim();
      else if (id === 'pzbHloc') d.hloc = e.target.value;
      else if (id === 'pzbDead') d.deadline = e.target.value;
      else if (id === 'pzbCDate' || id === 'pzbCTime') { if (id === 'pzbCDate') d.cDate = e.target.value; else d.cTime = e.target.value; d.ts = customTs(); var nb = main.querySelector('#pzbCNote'); if (nb) nb.innerHTML = customNote(); drawSide(); return; }
      updMsgUi();
    });
    card.addEventListener('click', function (e) { if (S.busy || e.target.id === 'pzbFile') return; var z = e.target.closest ? e.target.closest('#pzbDrop') : null; if (z) { var fi = main.querySelector('#pzbFile'); if (fi) fi.click(); } });
    card.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'pzbDrop') { e.preventDefault(); var fi = main.querySelector('#pzbFile'); if (fi) fi.click(); } });
    card.addEventListener('dragover', function (e) { var z = e.target.closest ? e.target.closest('#pzbDrop') : null; if (z) { e.preventDefault(); z.classList.add('on'); } });
    card.addEventListener('dragleave', function (e) { var z = e.target.closest ? e.target.closest('#pzbDrop') : null; if (z) z.classList.remove('on'); });
    card.addEventListener('drop', function (e) { var z = e.target.closest ? e.target.closest('#pzbDrop') : null; if (z && !S.busy) { e.preventDefault(); addFiles(e.dataTransfer && e.dataTransfer.files); } });
    card.addEventListener('change', function (e) {
      var id = e.target.id;
      if (id === 'pzbFile') { var fl = e.target.files; addFiles(fl); try { e.target.value = ''; } catch (x) { /* ignore */ } return; }
      if (id === 'pzbSubj') { S.d.subjKey = e.target.value; render(false); }
      else if (id === 'pzbConsent') S.d.consent = e.target.checked;
      else if (id === 'pzbRemote') { S.d.remote = e.target.checked; render(false); }
      else if (id === 'pzbTz') { S.tz = e.target.value; S.tzOpen = true; S.d.ts = S.d.custom ? customTs() : S.d.ts; render(false); }
    });
  }

  /* ---------------- report a review shown on a profile ---------------- */
  var REV_WHY = [['abuse', 'Rude or abusive language'], ['fake', 'Not a real client or a fake review'], ['private', 'Shares private details'], ['spam', 'Spam or advertising'], ['untrue', 'Untrue or misleading'], ['other', 'Something else']];
  function reportReview(id) {
    injectCss();
    fetch(CONFIG.api + '?action=token', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
      if (!j || !j.success) { location.href = CONFIG.loginUrl + '?next=' + encodeURIComponent(location.pathname + location.search); return; }
      var ov = document.createElement('div'); ov.className = 'pzb-overlay';
      ov.innerHTML = '<div class="pzb-card" style="grid-template-columns:1fr;max-width:440px;min-height:0" role="dialog" aria-modal="true" aria-label="Report a review"><button type="button" class="pzb-close" data-r="x" aria-label="Close">' + svg('x') + '</button><div class="pzb-body"><div class="pzb-inner">' +
        '<h2 class="pzb-title">Report this review</h2><p class="pzb-lede">Tell us what is wrong. Our team reads every report. The review stays visible until we have looked at it.</p>' +
        '<div class="pzb-field"><label for="pzrWhy">Reason</label><select id="pzrWhy">' + REV_WHY.map(function (w) { return '<option value="' + w[0] + '">' + esc(w[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="pzb-field"><label for="pzrNote">More details <small>optional</small></label><textarea id="pzrNote" maxlength="300" style="min-height:90px"></textarea></div><div id="pzrErr"></div>' +
        '<div class="pzb-nav"><button type="button" class="pzb-btn pzb-ghost" data-r="x">Cancel</button><button type="button" class="pzb-btn pzb-pri" data-r="go">Send report</button></div></div></div></div>';
      document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('pzb-in'); });
      function shut() { ov.classList.remove('pzb-in'); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 300); }
      ov.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-r]') : null;
        if (e.target === ov || (b && b.getAttribute('data-r') === 'x')) { shut(); return; }
        if (!b || b.getAttribute('data-r') !== 'go') return;
        b.disabled = true; var fd = new FormData(); fd.append('action', 'rev_report'); fd.append('csrf_token', j.csrf); fd.append('id', id); fd.append('reason', ov.querySelector('#pzrWhy').value); fd.append('note', ov.querySelector('#pzrNote').value);
        fetch(CONFIG.api, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); }).then(function (r) {
          if (r.success) { ov.querySelector('.pzb-inner').innerHTML = '<div class="pzb-badge">' + svg('check') + '</div><h2 class="pzb-title">' + (r.already ? 'Already reported' : 'Report sent') + '</h2><p class="pzb-lede">Thank you. Our team will look at this review.</p><div class="pzb-nav"><button type="button" class="pzb-btn pzb-pri" data-r="x">Close</button></div>'; }
          else { b.disabled = false; ov.querySelector('#pzrErr').innerHTML = '<div class="pzb-err">' + esc(r.error || 'Could not send the report.') + '</div>'; }
        }).catch(function () { b.disabled = false; ov.querySelector('#pzrErr').innerHTML = '<div class="pzb-err">Network error. Please try again.</div>'; });
      });
    }).catch(function () { /* ignore */ });
  }
  document.addEventListener('click', function (e) { var t = e.target.closest ? e.target.closest('[data-pzb-rev]') : null; if (t) { e.preventDefault(); reportReview(+t.getAttribute('data-pzb-rev')); } });

  /* ---------------- entry points ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-pzb-open]') : null;
    if (!t) return;
    e.preventDefault();
    start(t.getAttribute('data-pzb-open'), { preview: t.getAttribute('data-pzb-preview') === '1' });
  });

  function init() {
    var c = window.CFG;
    if (!c || !c.pzbContact || !c.username) return;
    var row = document.querySelector('.profile-action-row');
    if (row && !row.querySelector('[data-pzb-open]')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn-edit'; b.setAttribute('data-pzb-open', c.username);
      b.innerHTML = '<i class="fa-solid ' + (c.pzbHire ? 'fa-briefcase' : 'fa-calendar-check') + '"></i><span class="btn-txt"> ' + (c.pzbHire ? 'Hire or contact' : 'Contact') + '</span>';
      row.appendChild(b);
    }
    if (/[?&]contact=1(&|$)/.test(window.location.search) && c.currentUid > 0) {
      try { var u = new URL(window.location.href); u.searchParams.delete('contact'); window.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) { /* ignore */ }
      setTimeout(function () { start(c.username, {}); }, 600);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.PZBContact = { open: function (u, o) { start(u, o); } };
})();