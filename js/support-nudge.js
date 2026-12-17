/**
 * support-nudge.js  (PhotoZone Graphy)   v2
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/support-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/support-nudge.js" defer></script>
 *
 * Everything (markup, CSS, logic) lives in this one file.
 *
 * WHAT IT SHOWS
 *   Two tabs: "Pro membership" (price, trial, what Pro adds) and "PhotoZone Cloud"
 *   (included space, add-on storage prices, every Cloud tool, Free vs Pro table).
 *   The 1st, 3rd, 5th... time a visitor sees it opens on Pro; the 2nd, 4th... opens on Cloud,
 *   so a repeat visitor sees something new.
 *
 * WHO SEES IT  (unchanged rules)
 *   - Pro members .............. never
 *   - Logged out ............... 10s after load, then 30s after they close it,
 *                                then 60s after they close that. Then a 6h pause.
 *   - Logged in, not Pro ....... at most 2 per day, at least 4h apart, first one ~20s after load.
 *   - If status.php does not say isPro:false for a logged-in user, nothing is shown (fail safe).
 *   - Never on the pricing / checkout / auth / legal / admin pages, nor in the Cloud and Transfer apps,
 *     nor on the upload pages (see EXCLUDE).
 *   - Waits while the login nudge or a navbar panel (menu, Explore, search) is open.
 *
 * PRICES live in CONFIG below. Keep them in sync with /membership and /pricing/cloud.
 *
 * TEST IN THE CONSOLE
 *   PZGSupportNudge.show('out')           logged-out version, opens on Pro
 *   PZGSupportNudge.show('in','cloud')    logged-in version, opens on the Cloud tab
 *   PZGSupportNudge.explain()             what the rules would do right now
 *   PZGSupportNudge.reset()               clear the stored counters
 *
 * Needs /auth/status.php to return { loggedIn, isPro }.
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
    membershipUrl: '/membership',
    cloudUrl: '/pricing/cloud',
    plansHash: '#plans',
    utm: 'utm_source=site&utm_medium=support_nudge',
    signupUrl: '/auth/signup',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',

    // Pages where the modal must never appear.
    EXCLUDE: /^\/(auth|checkout|buy-package|membership|pricing|cloud|transfer|upload_image|contests\/upload|legal|admin)(\/|$)/i,

    storageKey: 'pzg_support_nudge_v1',   // same key as before, so existing counters carry over

    loggedOut: {
      delaysMs: [10000, 30000, 60000],
      cooldownMs: 6 * 60 * 60 * 1000
    },
    loggedIn: {
      firstDelayMs: 20000,
      maxPerDay: 2,
      minGapMs: 4 * 60 * 60 * 1000,
      maxTimerMs: 30 * 60 * 1000
    },

    minPageDelayMs: 8000,
    afterOtherModalMs: 12000,
    statusRetryMs: 30000
  };

  // Prices and limits (USD). The numbers below are only a placeholder: the real ones come from auth/status.php (pricing), which reads includes/plans.php.
  var PRO_PRICE = { monthly: 7.99, yearly: 74.99, trialDays: 7 };
  var FREE = { cloudMb: 200, transferGb: 3, transferMonthGb: 7, daily: 10, weekly: 40, total: 150, fileMb: 15 };
  var PRO = { cloudGb: 20, transferGb: 65, transferMonthGb: 250, fileMb: 60 };
  var TIERS = [
    { name: '100 GB', gb: 100, monthly: 4.99, yearly: 39.99 },
    { name: '250 GB', gb: 250, monthly: 8.99, yearly: 79.99, hot: true },
    { name: '500 GB', gb: 500, monthly: 13.99, yearly: 129.99 },
    { name: '1 TB', gb: 1000, monthly: 24.99, yearly: 229.99 }
  ];

  // Derived numbers (never typed by hand, so they cannot drift from the prices above)
  var PRO_EQ, PRO_FULL, PRO_SAVED, PRO_PCT, PRO_FREE_MONTHS, CLOUD_MULT, CLOUD_LOW;
  function derive() {
    PRO_EQ = PRO_PRICE.yearly / 12;
    PRO_FULL = PRO_PRICE.monthly * 12;
    PRO_SAVED = PRO_FULL - PRO_PRICE.yearly;
    PRO_PCT = Math.round(PRO_SAVED / PRO_FULL * 100);
    PRO_FREE_MONTHS = (PRO_SAVED / PRO_PRICE.monthly).toFixed(1);
    CLOUD_MULT = Math.round(PRO.cloudGb * 1000 / FREE.cloudMb);
    CLOUD_LOW = TIERS.reduce(function (m, t) { return Math.min(m, t.monthly); }, Infinity);
  }
  derive();

  function usd(n) { return 'US$' + n.toFixed(2); }
  function gbText(g) { return g >= 1000 ? (+(g / 1000).toFixed(2)) + ' TB' : g + ' GB'; }
  function pctOf(a, b) { return Math.max(0.5, a / b * 100).toFixed(2) + '%'; }

  /* ------------------------------------------------------------------ *
   * CONTENT
   * ------------------------------------------------------------------ */
  var PRO_FEATURES;
  function buildFeatures() {
    PRO_FEATURES = [
      ['cloud', PRO.cloudGb + ' GB of Cloud', CLOUD_MULT + '\u00d7 the free amount, with every Cloud tool and client galleries.'],
      ['send', 'Transfer up to ' + PRO.transferGb + ' GB', PRO.transferMonthGb + ' GB a month. Recipients download without an account.'],
      ['image', 'No portfolio upload limits', 'Free stops at ' + FREE.daily + ' a day and ' + FREE.total + ' in total. Pro takes files up to ' + PRO.fileMb + ' MB.'],
      ['sparkles', 'Higher AI allowance', 'More suggested captions, alt text, tags and categories.'],
      ['star', 'Pro badge and priority', 'Priority in gallery and search, faster approvals and a golden profile highlight.'],
      ['award', 'Featured eligibility', 'Eligible for Featured Photographer and Photograph of the Month.'],
      ['chart', 'Analytics and themes', 'Advanced analytics, profile themes and pinned photos.'],
      ['palette', 'Branded Transfer portals', '3 templates, folders, passwords, QR codes and exportable analytics.']
    ];
  }
  buildFeatures();

  var CLOUD_GROUPS = [
    {
      icon: 'upload', title: 'Upload and store', teaser: 'Big files, whole folders, original quality', items: [
        ['upload', 'Big files and whole folders', 'Upload very large files in parts, or drop in a folder and Cloud recreates it with every file inside.'],
        ['folderUp', 'Drag and drop', 'Drop files in or pick many at once. No daily or weekly upload limits; only your space counts.'],
        ['image', 'Every file type, original quality', 'Photos, RAW (like CR2), 4K and 8K video, audio, documents and code, stored uncompressed.'],
        ['drive', 'Storage at a glance', 'See what you have used and what is left, any time.'],
        ['trash', 'Trash with a safety net', 'Deleted files stay 30 days, then go for good. Trash still counts toward your space.']
      ]
    },
    {
      icon: 'play', title: 'View and edit', teaser: 'Photos, video, code, crop and faces', items: [
        ['image', 'Photo viewer', 'Zoom with a pinch or double-click, swipe between photos, swipe up for details.'],
        ['play', 'Video player', 'Starts automatically, with loop, replay, auto-next and keyboard shortcuts.'],
        ['code', 'Code editor and runner', 'Syntax colors for HTML, CSS and JavaScript, with live page previews.'],
        ['crop', 'Crop and filters', 'Crop photos and apply filters without leaving Cloud.'],
        ['smile', 'Faces and memories', 'Filter by face and revisit "remember this day" highlights.'],
        ['search', 'Fast search', 'Find files by name, type, date or face. Recent files open instantly.']
      ]
    },
    {
      icon: 'link', title: 'Share and deliver', teaser: 'Links, member sharing and Transfer', items: [
        ['link', 'Private or permanent links', 'Share with a private link, or keep a permanent one.'],
        ['users', 'Share Cloud with a member', 'Give another PhotoZone member access to what you choose, secure on both sides.'],
        ['download', 'Fast downloads', 'Download as a ZIP, or let files download one after another.'],
        ['send', 'Transfer built in', 'Send big deliveries from Cloud, with no separate purchase.']
      ]
    },
    {
      icon: 'users', title: 'Client galleries', teaser: 'Proofing, favorites, chat and branding. On every plan.', items: [
        ['layers', 'Built from your Cloud', 'Pick stored originals and reorder them. Nothing is copied or re-uploaded.'],
        ['droplet', 'Preview or original', 'Show watermarked previews, or deliver full-resolution downloads.'],
        ['heart', 'Favorites, reactions, comments', 'Clients favorite photos, react with emojis and comment on any image.'],
        ['check', 'Selection and proofing', 'Clients choose within your limits and submit. You approve, reject or reopen.'],
        ['message', 'Chat and live presence', 'Talk through choices and see who is online by profile picture.'],
        ['key', 'Access control', 'Link, password or PIN, optional email check, expiry and instant revoke.'],
        ['palette', 'Your branding', 'Cover, message, logo and brand colors on every gallery.'],
        ['chart', 'Analytics and export', 'Views, downloads, favorites, comments and selections, with CSV or PDF export.']
      ]
    }
  ];

  var CLOUD_COMPARE;
  function buildCompare() {
    CLOUD_COMPARE = [
      ['Included storage', FREE.cloudMb + ' MB', PRO.cloudGb + ' GB'],
      ['Cloud uploads per day or week', 'No limit', 'No limit'],
      ['Every Cloud tool and client galleries', true, true],
      ['Add 100 GB to 1 TB', true, true],
      ['Transfer size per delivery', 'Up to ' + FREE.transferGb + ' GB', 'Up to ' + PRO.transferGb + ' GB'],
      ['Monthly Transfer', FREE.transferMonthGb + ' GB', PRO.transferMonthGb + ' GB'],
      ['Recipient needs an account', 'Yes', 'No']
    ];
  }
  buildCompare();

  // Real numbers from auth/status.php (includes/plans.php). Nothing is typed by hand any more.
  function applyPricing(p) {
    if (!p || !p.pro || !p.free || !p.tiers || !p.tiers.length) return false;
    Object.keys(p.pro).forEach(function (k) { PRO_PRICE[k] = p.pro[k]; PRO[k] = p.pro[k]; });
    Object.keys(p.free).forEach(function (k) { FREE[k] = p.free[k]; });
    TIERS.length = 0;
    p.tiers.forEach(function (t) { TIERS.push(t); });
    derive(); buildFeatures(); buildCompare();
    return true;
  }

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
    try { window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(s)); } catch (e) { /* private mode */ }
  }
  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ------------------------------------------------------------------ *
   * SCHEDULING
   * Returns ms to wait before the next show, or null for "not now".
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

  function shownBefore(mode) {
    var s = readState();
    if (mode === 'out') return s.out.n;
    return s.inn.day === dayKey() ? s.inn.n : 0;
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
    if (mode === 'out') s.out.last = Date.now();
    else s.inn.last = Date.now();
    writeState(s);
  }
  function recordEngaged(mode) {
    var s = readState(), now = Date.now();
    if (mode === 'out') { s.out.n = CONFIG.loggedOut.delaysMs.length; s.out.cd = now + CONFIG.loggedOut.cooldownMs; s.out.last = now; }
    else { s.inn.day = dayKey(); s.inn.n = CONFIG.loggedIn.maxPerDay; s.inn.last = now; }
    writeState(s);
  }

  /* ------------------------------------------------------------------ *
   * ENVIRONMENT CHECKS
   * ------------------------------------------------------------------ */
  function otherModalOpen() {
    return !!document.querySelector('.pzg-nudge-overlay') ||
      document.body.classList.contains('pzg-nudge-lock') ||
      !!window.__pzgLoginNudgeOpen ||
      document.documentElement.classList.contains('pz-lock');   // navbar menu, Explore sheet or search is open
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
    if (!applyPricing(d.pricing)) return null;   // no prices from the server, no ad
    if (!d.loggedIn) return 'out';
    if (d.isPro === false) return 'in'; // only an explicit "not Pro" gets the ad
    return null;                        // Pro, or unknown -> nothing
  }

  /* ------------------------------------------------------------------ *
   * STYLES
   * ------------------------------------------------------------------ */
  var CSS = `
.pzs-overlay{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;text-size-adjust:100%;}
.pzs-overlay *,.pzs-overlay *::before,.pzs-overlay *::after{box-sizing:border-box;}
.pzs-overlay :where(h2,h3,h4,p,ul,ol,li,table){margin:0;padding:0;list-style:none;}
.pzs-overlay button,.pzs-overlay a,.pzs-overlay summary{font-family:inherit;}
.pzs-overlay a:is(:link,:visited,:hover,:focus,:active){text-decoration:none;}
.pzs-overlay.pzs-in{opacity:1;}

.pzs-card{position:relative;display:grid;grid-template-columns:340px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:1000px;
  height:min(92vh,720px);height:min(92dvh,720px);background:#fff;color:#181818;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.4);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzs-overlay.pzs-in .pzs-card{transform:none;opacity:1;}

.pzs-close{position:absolute;top:14px;right:14px;z-index:5;width:36px;height:36px;border:0;border-radius:50%;background:#f5f5f5;color:#5f5f5f;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzs-close:hover{background:#ececec;color:#181818;}
.pzs-close svg{width:16px;height:16px;}
.pzs-grab{display:none;position:absolute;top:0;left:0;right:60px;height:26px;z-index:4;touch-action:none;}
.pzs-grab::after{content:"";position:absolute;left:50%;top:9px;width:40px;height:4px;border-radius:4px;background:rgba(255,255,255,.55);transform:translateX(-50%);}

/* left panel: Free vs Pro, drawn to scale */
.pzs-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:22px;padding:24px;color:#fff;
  background:linear-gradient(180deg,rgba(14,32,70,.45) 0%,rgba(14,32,70,.55) 40%,rgba(20,44,92,.94) 100%),#383838 url(https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp) center 15%/cover no-repeat;}
.pzs-aperture{display:none;}
.pzs-vtop{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;}
.pzs-logo{display:block;height:24px;width:auto;max-width:150px;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.18);}
.pzs-vpill{display:none;align-items:center;gap:6px;font-size:12px;font-weight:700;padding:6px 11px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);white-space:nowrap;}
.pzs-vpill b{color:#ffe3a1;font-weight:800;}
.pzs-cmp{position:relative;z-index:2;margin-top:auto;display:grid;gap:18px;}
.pzs-vh{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.8;}
.pzs-g{display:grid;gap:7px;}
.pzs-gt{font-size:13px;font-weight:700;}
.pzs-m{display:grid;gap:4px;}
.pzs-ml{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;opacity:.92;}
.pzs-ml b{font-weight:800;font-variant-numeric:tabular-nums;}
.pzs-mb{height:8px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden;}
.pzs-mb i{display:block;height:100%;width:0;min-width:6px;border-radius:99px;background:rgba(255,255,255,.55);transition:width 1.1s cubic-bezier(.2,.8,.2,1) .35s;}
.pzs-m.pro .pzs-mb i{background:linear-gradient(90deg,#ffe3a1,#f2b84b);}
.pzs-overlay.pzs-in .pzs-mb i{width:var(--w);}
.pzs-txt{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;padding:7px 0;border-top:1px solid rgba(255,255,255,.14);}
.pzs-txt b{font-weight:800;}
.pzs-txt.pro b{color:#ffe3a1;}
.pzs-vcap{position:relative;z-index:2;font-size:12.5px;line-height:1.5;font-weight:600;opacity:.88;}
.pzs-vcap small{display:block;margin-top:6px;font-size:11px;font-weight:600;opacity:.75;}

/* right panel */
.pzs-body{display:flex;flex-direction:column;min-width:0;min-height:0;}
.pzs-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:36px 40px 22px;scrollbar-width:thin;}
.pzs-title{margin:0 44px 10px 0;font-size:29px;line-height:1.16;font-weight:800;letter-spacing:-.025em;color:#161616;}
.pzs-lede{margin:0 0 18px;font-size:14.5px;line-height:1.6;color:#555555;max-width:62ch;}
.pzs-lede strong{color:#181818;font-weight:700;}

.pzs-tabs{display:flex;gap:4px;padding:4px;margin:0 0 20px;border-radius:14px;background:#f3f3f3;}
.pzs-tabs button{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 10px;border:0;border-radius:11px;background:transparent;cursor:pointer;
  font:700 13.5px/1 "Manrope",system-ui,sans-serif;color:#5f5f5f;transition:background .15s ease,color .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.pzs-tabs button svg{width:17px;height:17px;flex:none;}
.pzs-tabs button[aria-selected="true"]{background:#fff;color:#161616;box-shadow:0 1px 2px rgba(18,28,50,.14),0 0 0 1px rgba(18,28,50,.05);}
.pzs-pane[hidden]{display:none;}

.pzs-intro{margin:0 0 16px;font-size:14px;line-height:1.65;color:#555555;}
.pzs-price-box{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 18px;margin:0 0 22px;border-radius:16px;background:#f9f9f9;border:1px solid #ebebeb;}
.pzs-from{margin:0 0 3px;font-size:12px;font-weight:600;color:#757575;}
.pzs-price{display:flex;align-items:baseline;gap:4px;font-variant-numeric:tabular-nums;}
.pzs-cur{font-size:14px;font-weight:800;color:#555555;}
.pzs-amt{font-size:38px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#161616;}
.pzs-per{font-size:13px;font-weight:600;color:#757575;}
.pzs-sub{margin:7px 0 0;font-size:12px;line-height:1.5;color:#676767;max-width:34ch;}
.pzs-swap{transition:opacity .15s ease;}
.pzs-swap.pzs-fade{opacity:0;}
.pzs-seg{flex:none;display:inline-flex;padding:3px;border-radius:999px;background:#efefef;}
.pzs-seg button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:40px;border:0;background:transparent;border-radius:999px;padding:0 14px;cursor:pointer;
  font:700 12.5px/1 "Manrope",system-ui,sans-serif;color:#5f5f5f;transition:background .15s ease,color .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.pzs-seg button[aria-pressed="true"]{background:#fff;color:#161616;box-shadow:0 1px 2px rgba(18,28,50,.14),0 0 0 1px rgba(18,28,50,.05);}
.pzs-save{font-size:10.5px;font-weight:800;color:#585858;background:#def3e6;padding:2px 6px;border-radius:999px;}

.pzs-label{margin:0 0 12px;font-size:13px;font-weight:800;color:#181818;}
.pzs-sh{margin:26px 0 10px;font-size:15px;font-weight:800;letter-spacing:-.01em;color:#161616;}
.pzs-shr{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:26px 0 12px;}
.pzs-shr .pzs-sh{margin:0;}
.pzs-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 24px;margin:0 0 18px;}
.pzs-grid li,.pzs-gl li{display:flex;gap:11px;align-items:flex-start;}
.pzs-fi{flex:none;width:32px;height:32px;border-radius:9px;background:#f4f4f4;color:#141414;display:grid;place-items:center;}
.pzs-fi svg{width:16px;height:16px;}
.pzs-grid b,.pzs-gl b{display:block;font-size:13.5px;font-weight:700;line-height:1.3;color:#181818;}
.pzs-d{display:block;margin-top:2px;font-size:12.5px;line-height:1.5;color:#676767;}
.pzs-link{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 2px;border:0;background:none;cursor:pointer;font:700 13px/1.3 "Manrope",system-ui,sans-serif;color:#141414;}
.pzs-link:hover{text-decoration:underline;}
.pzs-link svg{width:15px;height:15px;}

/* Cloud tab */
.pzs-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 6px;}
.pzs-tile{padding:14px;border:1px solid #ebebeb;border-radius:14px;background:#fff;min-width:0;}
.pzs-tile.pro{background:#f9f9f9;border-color:#d7d7d7;}
.pzs-tile span{display:block;font-size:12px;font-weight:700;color:#757575;}
.pzs-tile strong{display:block;margin:3px 0 2px;font-size:22px;font-weight:800;letter-spacing:-.03em;line-height:1.15;color:#161616;}
.pzs-tile.pro strong{color:#141414;}
.pzs-tile p{font-size:12px;line-height:1.4;color:#676767;}
.pzs-tiers{display:grid;gap:8px;margin:0 0 10px;}
.pzs-tier{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid #ebebeb;border-radius:14px;background:#fff;}
.pzs-tier.hot{border-color:#141414;background:#f9f9f9;}
.pzs-tn{min-width:0;}
.pzs-tn b{font-size:15px;font-weight:800;color:#161616;}
.pzs-tn small{display:block;margin-top:2px;font-size:12px;color:#676767;}
.pzs-pop{display:inline-block;margin-left:7px;font-size:10px;font-weight:800;color:#3c3c3c;background:#eaeaea;padding:2px 7px;border-radius:99px;vertical-align:middle;}
.pzs-tp{text-align:right;flex:none;}
.pzs-tp b{display:block;font-size:17px;font-weight:800;font-variant-numeric:tabular-nums;color:#161616;}
.pzs-tp small{display:block;margin-top:2px;font-size:11.5px;color:#676767;}
.pzs-stack{display:flex;gap:10px;align-items:flex-start;margin:0 0 6px;padding:11px 13px;border-radius:12px;background:#f9f9f9;border:1px solid #ebebeb;font-size:12.5px;line-height:1.55;color:#555555;}
.pzs-stack svg{flex:none;width:16px;height:16px;margin-top:2px;color:#141414;}
.pzs-stack strong{color:#181818;}
.pzs-fineline{margin:6px 0 0;font-size:11.5px;line-height:1.55;color:#838383;}

.pzs-grp{border:1px solid #ebebeb;border-radius:14px;background:#fff;overflow:hidden;}
.pzs-grp+.pzs-grp{margin-top:8px;}
.pzs-grp>summary{list-style:none;display:flex;align-items:center;gap:12px;min-height:58px;padding:11px 14px;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.pzs-grp>summary::-webkit-details-marker{display:none;}
.pzs-grp>summary:hover{background:#f9f9f9;}
.pzs-gi{flex:none;width:36px;height:36px;border-radius:10px;background:#f2f2f2;color:#141414;display:grid;place-items:center;}
.pzs-gi svg{width:18px;height:18px;}
.pzs-gx{min-width:0;flex:1;}
.pzs-gx b{display:block;font-size:14px;font-weight:800;color:#161616;}
.pzs-gx small{display:block;margin-top:1px;font-size:12px;line-height:1.4;color:#676767;}
.pzs-gc{flex:none;width:18px;height:18px;color:#838383;transition:transform .2s ease;}
.pzs-grp[open] .pzs-gc{transform:rotate(180deg);}
.pzs-gl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 18px;padding:6px 14px 12px;border-top:1px solid #f1f1f1;}
.pzs-gl li{padding:9px 0;}

.pzs-tbl{width:100%;border-collapse:collapse;font-size:13px;}
.pzs-tbl th,.pzs-tbl td{padding:10px 8px;text-align:left;border-bottom:1px solid #f1f1f1;vertical-align:middle;line-height:1.35;}
.pzs-tbl thead th{font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#757575;}
.pzs-tbl tbody th{font-weight:600;color:#333333;width:46%;}
.pzs-tbl td:last-child{font-weight:800;color:#3c3c3c;}
.pzs-tbl svg{width:16px;height:16px;color:#636363;vertical-align:middle;}

.pzs-fine{margin:22px 0 0;padding-top:14px;border-top:1px solid #f1f1f1;font-size:11.5px;line-height:1.65;color:#838383;}
.pzs-fine p{margin:0 0 5px;}
.pzs-fine p:last-child{margin:0;}
.pzs-overlay .pzs-fine a:is(:link,:visited,:hover,:focus){color:#141414;text-decoration:underline;text-underline-offset:2px;}

/* sticky action bar */
.pzs-foot{flex:none;padding:14px 40px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #f1f1f1;background:#fff;box-shadow:0 -10px 24px -18px rgba(18,28,50,.3);}
.pzs-actions{display:flex;align-items:center;gap:10px;}
.pzs-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;border:0;border-radius:12px;padding:0 22px;cursor:pointer;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.pzs-btn-primary{flex:1;background:#141414;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(17,20,24,.7);}
.pzs-overlay a.pzs-btn-primary:is(:link,:visited,:hover,:focus){color:#fff;}
.pzs-btn-primary:hover{background:#464646;transform:translateY(-1px);}
.pzs-btn-ghost{background:transparent;color:#5f5f5f;padding:0 16px;}
.pzs-btn-ghost:hover{background:#f5f5f5;color:#181818;}
.pzs-note{margin:8px 0 0;font-size:12px;line-height:1.45;color:#676767;}
.pzs-overlay :focus-visible{outline:2px solid #141414;outline-offset:2px;}
body.pzs-lock{overflow:hidden;}

/* tablets and phones */
@media (max-width:860px){
  .pzs-card{display:flex;flex-direction:column;height:auto;max-width:620px;max-height:min(92vh,780px);max-height:min(92dvh,780px);}
  .pzs-visual{flex:none;flex-direction:row;align-items:center;padding:16px 64px 16px 20px;gap:12px;}
  .pzs-aperture{width:260px;height:260px;right:-90px;top:-130px;}
  .pzs-cmp,.pzs-vcap{display:none;}
  .pzs-vpill{display:inline-flex;}
  .pzs-body{flex:1 1 auto;}
  .pzs-scroll{padding:22px 22px 16px;}
  .pzs-foot{padding:12px 22px calc(12px + env(safe-area-inset-bottom));}
  .pzs-title{font-size:25px;margin-right:0;}
  .pzs-lede{font-size:14px;}
  .pzs-close{top:10px;right:12px;}
}
@media (max-width:640px){
  .pzs-grid,.pzs-gl{grid-template-columns:1fr;}
  .pzs-price-box{flex-direction:column;align-items:stretch;gap:14px;}
  .pzs-seg{display:flex;}
  .pzs-seg button{flex:1;}
  .pzs-tiles{gap:8px;}
  .pzs-tile{padding:12px 10px;}
  .pzs-tile strong{font-size:18px;}
  .pzs-tile p{font-size:11.5px;}
}
@media (max-width:560px){
  .pzs-overlay{align-items:flex-end;padding:0;}
  .pzs-card{max-width:none;min-height:62vh;min-height:62dvh;max-height:92vh;max-height:92dvh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzs-grab{display:block;}
  .pzs-visual{padding-top:22px;}
  .pzs-title{font-size:23px;}
  .pzs-tabs button{font-size:13px;gap:5px;padding:0 6px;}
}
@media (max-width:380px){
  .pzs-scroll{padding:18px 16px 14px;}
  .pzs-foot{padding-left:16px;padding-right:16px;}
  .pzs-title{font-size:21px;}
  .pzs-amt{font-size:32px;}
  .pzs-tiles{grid-template-columns:1fr;}
  .pzs-tile{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}
  .pzs-tile strong{margin:0;}
  .pzs-actions{flex-direction:column-reverse;align-items:stretch;}
  .pzs-btn-ghost{min-height:42px;}
  .pzs-tp b{font-size:15px;}
}
@media (max-height:520px) and (orientation:landscape){
  .pzs-overlay{align-items:center;padding:8px;}
  .pzs-card{border-radius:16px;max-height:100vh;max-height:100dvh;min-height:0;transform:translateY(16px);}
  .pzs-visual{display:none;}
}
@media (prefers-reduced-motion:reduce){
  .pzs-overlay,.pzs-card,.pzs-mb i,.pzs-swap,.pzs-gc{transition:none !important;}
  .pzs-overlay .pzs-mb i{width:var(--w);}
}
`;

  function injectAssets() {
    if (!document.getElementById('pzs-styles')) {
      var st = document.createElement('style');
      st.id = 'pzs-styles';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css';
      document.head.appendChild(l);
    }
  }

  /* ------------------------------------------------------------------ *
   * ICONS (24px grid, stroke)
   * ------------------------------------------------------------------ */
  var ICONS = {
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    folderUp: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M12 10v6"/><path d="m9 13 3-3 3 3"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    drive: '<path d="M22 12H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><path d="M6 16h.01"/><path d="M10 16h.01"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    play: '<path d="M6 3 20 12 6 21Z"/>',
    code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.96 6.01 17.46 2 12 2z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    sparkles: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14.1l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6A2 2 0 0 0 9.9 8.5l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
  };
  function svg(name, size) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"' +
      (size ? ' width="' + size + '" height="' + size + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }

  function aperture() {
    var cx = 220, cy = 220, out = '';
    [70, 120, 170, 210].forEach(function (r) {
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#fff" stroke-opacity="' + (r === 70 ? '.22' : '.12') + '" stroke-width="1"/>';
    });
    for (var a = 0; a < 360; a += 30) {
      var rad = a * Math.PI / 180;
      out += '<line x1="' + (cx + Math.cos(rad) * 70).toFixed(1) + '" y1="' + (cy + Math.sin(rad) * 70).toFixed(1) +
        '" x2="' + (cx + Math.cos(rad) * 210).toFixed(1) + '" y2="' + (cy + Math.sin(rad) * 210).toFixed(1) +
        '" stroke="#fff" stroke-opacity=".09" stroke-width="1"/>';
    }
    return '<svg class="pzs-aperture" viewBox="0 0 440 440" aria-hidden="true">' + out + '</svg>';
  }

  /* ------------------------------------------------------------------ *
   * MARKUP PIECES
   * ------------------------------------------------------------------ */
  function proPriceHtml(b) {
    var n = b === 'yearly' ? PRO_EQ : PRO_PRICE.monthly;
    return '<span class="pzs-cur">US$</span><span class="pzs-amt">' + n.toFixed(2) + '</span><span class="pzs-per">/month</span>';
  }
  function proSubText(b) {
    return b === 'yearly'
      ? 'Billed yearly at ' + usd(PRO_PRICE.yearly) + '. You save ' + usd(PRO_SAVED) + ' (' + PRO_PCT + '%), about ' + PRO_FREE_MONTHS + ' months free. Plus tax where applicable.'
      : 'Billed monthly. Cancel any time. Plus tax where applicable.';
  }
  function tiersHtml(b) {
    return TIERS.map(function (t) {
      var full = t.monthly * 12, pct = Math.round((full - t.yearly) / full * 100), yr = b === 'yearly';
      var price = yr ? usd(t.yearly) : usd(t.monthly);
      var per = yr ? '/year · ' + pct + '% off' : '/month';
      var day = Math.round((yr ? t.yearly : full) / 365 * 100);
      return '<li class="pzs-tier' + (t.hot ? ' hot' : '') + '">' +
        '<div class="pzs-tn"><b>' + t.name + '</b>' + (t.hot ? '<span class="pzs-pop">Most popular</span>' : '') +
        '<small>' + gbText(PRO.cloudGb + t.gb) + ' in total with Pro</small></div>' +
        '<div class="pzs-tp"><b>' + price + '</b><small>' + per + ' · about ' + day + '\u00a2 a day</small></div></li>';
    }).join('');
  }
  function segHtml(label, saveText) {
    return '<div class="pzs-seg" role="group" aria-label="' + label + '">' +
      '<button type="button" data-bill="monthly" aria-pressed="false">Monthly</button>' +
      '<button type="button" data-bill="yearly" aria-pressed="true">Yearly<span class="pzs-save">' + saveText + '</span></button></div>';
  }
  function barsRow(title, free, pro, freeLabel, proLabel) {
    return '<div class="pzs-g"><p class="pzs-gt">' + title + '</p>' +
      '<div class="pzs-m"><div class="pzs-ml"><span>Free</span><b>' + freeLabel + '</b></div><div class="pzs-mb"><i style="--w:' + pctOf(free, pro) + '"></i></div></div>' +
      '<div class="pzs-m pro"><div class="pzs-ml"><span>Pro</span><b>' + proLabel + '</b></div><div class="pzs-mb"><i style="--w:100%"></i></div></div></div>';
  }
  function cellHtml(v) {
    return v === true ? '<span role="img" aria-label="Included">' + svg('check') + '</span>' : v;
  }

  function ctaHref(tab) {
    var base = tab === 'cloud' ? CONFIG.cloudUrl : CONFIG.membershipUrl;
    return base + '?' + CONFIG.utm + '&utm_content=' + tab + CONFIG.plansHash;
  }
  function tabCopy() {
    return {
      pro: { label: 'See Pro plans', note: PRO_PRICE.trialDays + '-day free trial. Payment details required; cancel before day ' + PRO_PRICE.trialDays + ' and you pay nothing.' },
      cloud: { label: 'See Cloud plans', note: 'Every account includes ' + FREE.cloudMb + ' MB of Cloud. Extra storage from ' + usd(CLOUD_LOW) + '/month.' }
    };
  }

  function buildModal(mode) {
    var feats = PRO_FEATURES.map(function (f) {
      return '<li><span class="pzs-fi">' + svg(f[0]) + '</span><div><b>' + f[1] + '</b><span class="pzs-d">' + f[2] + '</span></div></li>';
    }).join('');

    var groups = CLOUD_GROUPS.map(function (g, i) {
      var items = g.items.map(function (it) {
        return '<li><span class="pzs-fi">' + svg(it[0]) + '</span><div><b>' + it[1] + '</b><span class="pzs-d">' + it[2] + '</span></div></li>';
      }).join('');
      return '<details class="pzs-grp"' + (i === 0 ? ' open' : '') + '><summary><span class="pzs-gi">' + svg(g.icon) + '</span>' +
        '<span class="pzs-gx"><b>' + g.title + '</b><small>' + g.teaser + '</small></span><span class="pzs-gc">' + svg('chevron') + '</span></summary>' +
        '<ul class="pzs-gl">' + items + '</ul></details>';
    }).join('');

    var rows = CLOUD_COMPARE.map(function (r) {
      return '<tr><th scope="row">' + r[0] + '</th><td>' + cellHtml(r[1]) + '</td><td>' + cellHtml(r[2]) + '</td></tr>';
    }).join('');

    var audienceNote = mode === 'out'
      ? '<p>Pro members never see this message. <a href="' + CONFIG.signupUrl + '">Create a free account</a> and you will see it far less often, at most twice a day.</p>'
      : '<p>Pro members never see this message. While you are signed in, you will see it at most twice a day.</p>';

    var html = '' +
      '<div class="pzs-overlay" role="presentation">' +
      '<div class="pzs-card" role="dialog" aria-modal="true" aria-labelledby="pzsTitle" aria-describedby="pzsLede" tabindex="-1">' +
      '<div class="pzs-grab" aria-hidden="true"></div>' +
      '<button type="button" class="pzs-close" aria-label="Close">' + svg('x') + '</button>' +

      '<aside class="pzs-visual" aria-hidden="true">' + aperture() +
      '<div class="pzs-vtop"><img class="pzs-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<span class="pzs-vpill">Cloud <span>' + FREE.cloudMb + ' MB</span> \u2192 <b>' + PRO.cloudGb + ' GB</b></span></div>' +
      '<div class="pzs-cmp">' +
      '<p class="pzs-vh">Free vs Pro</p>' +
      barsRow('PhotoZone Cloud', FREE.cloudMb / 1000, PRO.cloudGb, FREE.cloudMb + ' MB', PRO.cloudGb + ' GB') +
      barsRow('Transfer, per delivery', FREE.transferGb, PRO.transferGb, FREE.transferGb + ' GB', PRO.transferGb + ' GB') +
      barsRow('Transfer, per month', FREE.transferMonthGb, PRO.transferMonthGb, FREE.transferMonthGb + ' GB', PRO.transferMonthGb + ' GB') +
      '<div class="pzs-g"><p class="pzs-gt">Portfolio uploads</p>' +
      '<div class="pzs-txt"><span>Free</span><b>' + FREE.total + ' in total</b></div>' +
      '<div class="pzs-txt pro"><span>Pro</span><b>No limits</b></div></div>' +
      '</div>' +
      '<p class="pzs-vcap">Every membership helps us build more for photographers.<small>Bars are drawn to scale.</small></p>' +
      '</aside>' +

      '<div class="pzs-body">' +
      '<div class="pzs-scroll" id="pzsScroll">' +
      '<h2 class="pzs-title" id="pzsTitle">Give your photography more room</h2>' +
      '<p class="pzs-lede" id="pzsLede">Pro adds <strong>' + PRO.cloudGb + ' GB of PhotoZone Cloud</strong>, Transfers up to <strong>' + PRO.transferGb + ' GB</strong> and no limits on portfolio uploads. ' +
      'It also helps us build the next tools. Try it free for ' + PRO_PRICE.trialDays + ' days.</p>' +

      '<div class="pzs-tabs" role="tablist" aria-label="What is included">' +
      '<button type="button" role="tab" id="pzsTabPro" aria-controls="pzsPanePro" aria-selected="true" data-tab="pro">' + svg('star') + 'Pro membership</button>' +
      '<button type="button" role="tab" id="pzsTabCloud" aria-controls="pzsPaneCloud" aria-selected="false" tabindex="-1" data-tab="cloud">' + svg('cloud') + 'PhotoZone Cloud</button>' +
      '</div>' +

      /* ---------- Pro ---------- */
      '<div class="pzs-pane" id="pzsPanePro" role="tabpanel" aria-labelledby="pzsTabPro">' +
      '<div class="pzs-price-box"><div>' +
      '<p class="pzs-from">Pro, with a ' + PRO_PRICE.trialDays + '-day free trial</p>' +
      '<div class="pzs-price pzs-swap" id="pzsPrice">' + proPriceHtml('yearly') + '</div>' +
      '<p class="pzs-sub pzs-swap" id="pzsPriceSub">' + proSubText('yearly') + '</p></div>' +
      segHtml('Pro billing period', 'Save ' + PRO_PCT + '%') +
      '</div>' +
      '<p class="pzs-label">What Pro gives you</p>' +
      '<ul class="pzs-grid">' + feats + '</ul>' +
      '<button type="button" class="pzs-link" data-goto="cloud">See everything inside Cloud ' + svg('arrow') + '</button>' +
      '</div>' +

      /* ---------- Cloud ---------- */
      '<div class="pzs-pane" id="pzsPaneCloud" role="tabpanel" aria-labelledby="pzsTabCloud" hidden>' +
      '<p class="pzs-intro">Private storage for photos, RAW files, video and documents. Originals are never compressed, there are no daily upload limits, and client galleries and Transfer are built in. ' +
      '<strong>Every plan gets every tool. Only the space changes.</strong></p>' +
      '<div class="pzs-tiles">' +
      '<div class="pzs-tile"><span>Free account</span><strong>' + FREE.cloudMb + ' MB</strong><p>Included with every account</p></div>' +
      '<div class="pzs-tile pro"><span>Pro membership</span><strong>' + PRO.cloudGb + ' GB</strong><p>Included, ' + CLOUD_MULT + '\u00d7 more</p></div>' +
      '<div class="pzs-tile"><span>Add storage</span><strong>+100 GB to 1 TB</strong><p>From ' + usd(CLOUD_LOW) + '/month</p></div>' +
      '</div>' +

      '<div class="pzs-shr"><h3 class="pzs-sh">Need more space?</h3>' + segHtml('Cloud billing period', 'Best value') + '</div>' +
      '<ul class="pzs-tiers" id="pzsTiers">' + tiersHtml('yearly') + '</ul>' +
      '<p class="pzs-stack">' + svg('info') + '<span><strong>Storage adds up.</strong> Pro\u2019s ' + PRO.cloudGb + ' GB plus 100 GB is ' + (PRO.cloudGb + 100) + ' GB while both plans are active. It adds capacity but does not change the largest single file you can upload. If you stop paying, the added space ends.</span></p>' +
      '<p class="pzs-fineline">Prices are in USD, before tax. Yearly plans are charged upfront. Daily prices are for comparison only; you are never billed daily.</p>' +

      '<h3 class="pzs-sh">Everything inside Cloud</h3>' +
      '<div id="pzsGroups">' + groups + '</div>' +

      '<h3 class="pzs-sh">Free vs Pro in Cloud</h3>' +
      '<table class="pzs-tbl"><caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">PhotoZone Cloud on Free and Pro</caption>' +
      '<thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col">Pro</th></tr></thead><tbody>' + rows + '</tbody></table>' +

      '<h3 class="pzs-sh">Good to know</h3>' +
      '<p class="pzs-stack">' + svg('info') + '<span>Your profile gallery is for showing photographs, not for storing files. Uploading images you do not intend to show can get an account banned. Use Cloud to keep your files, and keep a separate backup of anything irreplaceable.</span></p>' +
      '<button type="button" class="pzs-link" data-goto="pro">See what else Pro includes ' + svg('arrow') + '</button>' +
      '</div>' +

      '<div class="pzs-fine">' +
      '<p>Terms and conditions apply, see our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and <a href="' + CONFIG.refundUrl + '" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>. ' +
      'Payments are handled by Polar, which shows the total including any tax before you pay. Prices may change; a change never affects a period you have already paid for. Some features may be unstable while we are in beta.</p>' +
      audienceNote +
      '</div>' +
      '</div>' +

      '<div class="pzs-foot">' +
      '<div class="pzs-actions">' +
      '<a class="pzs-btn pzs-btn-primary" id="pzsCta" href="' + ctaHref('pro') + '">' + tabCopy().pro.label + '</a>' +
      '<button type="button" class="pzs-btn pzs-btn-ghost" id="pzsLater">Maybe later</button>' +
      '</div>' +
      '<p class="pzs-note" id="pzsNote">' + tabCopy().pro.note + '</p>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>';

    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var overlay = wrap.firstChild;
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

  function emit(action, mode, tab) {
    try { window.dispatchEvent(new CustomEvent('pzg:support-nudge', { detail: { action: action, mode: mode, tab: tab || null } })); } catch (e) { /* old browsers */ }
  }

  function showModal(mode, preview, tabOverride) {
    if (isOpen) return;
    injectAssets();

    // Repeat visitors alternate: 1st view opens on Pro, 2nd on Cloud, 3rd on Pro...
    var startTab = (tabOverride === 'cloud' || tabOverride === 'pro') ? tabOverride
      : (preview ? 'pro' : (shownBefore(mode) % 2 === 1 ? 'cloud' : 'pro'));

    var overlay = buildModal(mode);
    var card = overlay.querySelector('.pzs-card');
    var scroller = overlay.querySelector('#pzsScroll');
    var prevFocus = document.activeElement;

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzs-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgSupportNudgeOpen = true; // login-nudge.js reads this
    if (!preview) recordShow(mode);

    var view = { tab: 'pro', bill: 'yearly' };
    emit('shown', mode, startTab);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzs-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    /* ---- tabs ---- */
    var tabBtns = overlay.querySelectorAll('.pzs-tabs [role="tab"]');
    var panes = { pro: overlay.querySelector('#pzsPanePro'), cloud: overlay.querySelector('#pzsPaneCloud') };
    var cta = overlay.querySelector('#pzsCta');
    var note = overlay.querySelector('#pzsNote');

    function setTab(name, toTop) {
      view.tab = name;
      Array.prototype.forEach.call(tabBtns, function (b) {
        var on = b.getAttribute('data-tab') === name;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      panes.pro.hidden = name !== 'pro';
      panes.cloud.hidden = name !== 'cloud';
      cta.setAttribute('href', ctaHref(name));
      cta.textContent = tabCopy()[name].label;
      note.textContent = tabCopy()[name].note;
      if (toTop) scroller.scrollTop = 0;
    }

    /* ---- billing ---- */
    var priceEl = overlay.querySelector('#pzsPrice');
    var subEl = overlay.querySelector('#pzsPriceSub');
    var tiersEl = overlay.querySelector('#pzsTiers');

    function setBilling(b) {
      if (b === view.bill) return;
      view.bill = b;
      Array.prototype.forEach.call(overlay.querySelectorAll('[data-bill]'), function (x) {
        x.setAttribute('aria-pressed', x.getAttribute('data-bill') === b ? 'true' : 'false');
      });
      priceEl.classList.add('pzs-fade'); subEl.classList.add('pzs-fade');
      setTimeout(function () {
        priceEl.innerHTML = proPriceHtml(b); subEl.textContent = proSubText(b);
        priceEl.classList.remove('pzs-fade'); subEl.classList.remove('pzs-fade');
      }, 150);
      tiersEl.innerHTML = tiersHtml(b);
    }

    overlay.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-bill]') : null;
      if (t) { setBilling(t.getAttribute('data-bill')); return; }
      t = e.target.closest ? e.target.closest('[data-tab],[data-goto]') : null;
      if (t) { setTab(t.getAttribute('data-tab') || t.getAttribute('data-goto'), true); }
    });

    overlay.querySelector('.pzs-tabs').addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End') return;
      e.preventDefault();
      var next = (k === 'ArrowRight' || k === 'End') ? 'cloud' : 'pro';
      setTab(next, false);
      overlay.querySelector('#pzsTab' + (next === 'cloud' ? 'Cloud' : 'Pro')).focus();
    });

    // One Cloud group open at a time keeps the sheet short on phones
    Array.prototype.forEach.call(overlay.querySelectorAll('.pzs-grp'), function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        Array.prototype.forEach.call(overlay.querySelectorAll('.pzs-grp'), function (o) { if (o !== d) o.open = false; });
      });
    });

    setTab(startTab, false);

    /* ---- close ---- */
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
      emit(reason, mode, view.tab);
      if (preview) return;
      if (reason === 'cta') { recordEngaged(mode); return; }
      recordClose(mode);
      var w = planNext(mode, false);
      if (w !== null) { clearTimeout(timer); timer = setTimeout(attempt, w); }
    }

    function focusables() {
      return Array.prototype.filter.call(
        card.querySelectorAll('a[href],button:not([disabled]),summary,[tabindex="0"]'),
        function (el) { return el.offsetParent !== null && el.tabIndex !== -1; }
      );
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    overlay.querySelector('.pzs-close').addEventListener('click', function () { close('dismissed'); });
    overlay.querySelector('#pzsLater').addEventListener('click', function () { close('dismissed'); });
    cta.addEventListener('click', function () { close('cta'); });
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close('dismissed'); });

    /* ---- swipe the top edge down to dismiss (phones) ---- */
    var grab = overlay.querySelector('.pzs-grab');
    if (grab) {
      var y0 = null, dy = 0;
      grab.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; dy = 0; card.style.transition = 'none'; }, { passive: true });
      grab.addEventListener('touchmove', function (e) {
        if (y0 === null) return;
        dy = Math.max(0, e.touches[0].clientY - y0);
        card.style.transform = 'translateY(' + dy + 'px)';
      }, { passive: true });
      grab.addEventListener('touchend', function () {
        if (y0 === null) return;
        y0 = null;
        card.style.transition = '';
        card.style.transform = '';
        if (dy > 110) close('dismissed');
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * LOOP
   * ------------------------------------------------------------------ */
  function attempt() {
    timer = null;
    if (isOpen || busy) return;
    if (document.hidden) { onVisible(attempt); return; }
    if (otherModalOpen()) { onOtherModalClear(attempt); return; }
    if (userTyping()) { timer = setTimeout(attempt, 5000); return; }

    busy = true;
    getStatus().then(function (d) {
      busy = false;
      var mode = modeFrom(d);
      if (!mode) return;
      var w = planNext(mode, false);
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
      if (!mode) return;
      var w = planNext(mode, true);
      if (w === null) return;
      timer = setTimeout(attempt, w);
    }).catch(function () {
      if (tries < 2) setTimeout(function () { boot(tries + 1); }, CONFIG.statusRetryMs);
    });
  }

  function init() {
    if (CONFIG.EXCLUDE.test(window.location.pathname)) return;
    if (window.__pzgToolsNudge || document.querySelector('script[src*="tools-nudge.js"]')) return;   // the Tools pages have their own once-a-day nudge
    boot(0);
  }

  window.PZGSupportNudge = {
    show: function (mode, tab) { getStatus().then(function (d) { if (applyPricing(d && d.pricing)) showModal(mode === 'in' ? 'in' : 'out', true, tab); }).catch(function () { /* no prices, no ad */ }); },
    explain: function () {
      return { state: readState(), loggedOutNextMs: planNext('out', true), loggedInNextMs: planNext('in', true), excluded: CONFIG.EXCLUDE.test(window.location.pathname) };
    },
    reset: function () { MEM = null; try { window.localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
