/**
 * limit-nudge.js  (PhotoZone Graphy)   "You've reached a limit" upgrade nudge   v1
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/limit-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/limit-nudge.js" defer></script>
 * Include site-wide, next to support-nudge.js (and on /upload_image, Transfer, Cloud, GenSoki pages).
 * After uploading a new version, purge the Cloudflare cache or add ?v=1 to the script URL.
 *
 * ONE NUDGE FOR THE WHOLE SYSTEM
 *   Daily uploads, weekly uploads, AI tokens, PhotoZone Transfer, PhotoZone Cloud, or anything else you add.
 *   The nudge reads what the limit was and what the person used, and says so ("10 of 10 uploads used today",
 *   "150 GB of 150 GB used this month"), plus when it resets. The pages themselves no longer need to show
 *   tokens or limits.
 *
 *   Uploads and AI tokens .... show the Pro price (monthly / yearly toggle, 7-day trial, Pro Local for Bangladesh)
 *   Transfer and Cloud ....... say they have their own plans and send the person to the pricing page
 *   Already Pro .............. no sales pitch: "you've reached your plan's limit", when it refills, contact support
 *   Not logged in ............ opens the login nudge instead
 *
 * THIS IS UI ONLY. THE SERVER STAYS THE AUTHORITY.
 *   The backend must still refuse the action (daily limit, tokens, storage...). This file only explains the
 *   refusal and remembers it for the tab, so the blocked feature stays blocked and the nudge comes back the next
 *   time the person tries it. A remembered block never lasts longer than 15 minutes (so an upgrade or a reset is
 *   picked up quickly); after that the next attempt goes to the server again, and if the server still refuses,
 *   the nudge returns.
 *
 * HOW A PAGE TRIGGERS IT
 *   1) Automatic. Make the PHP endpoint answer HTTP 429 with JSON like:
 *        { "success": false, "code": "LIMIT_REACHED", "feature": "ai_tokens",
 *          "used": 5000, "limit": 5000, "resets_at": "2026-11-01T00:00:00+06:00", "needed": 800 }
 *      Every fetch() on the page is watched for exactly that (HTTP 429 / 402, or an X-PZG-Limit header).
 *      "resets_at" should be ISO with a timezone offset, or a Unix timestamp. "resets_in" (seconds) also works.
 *      Sizes (transfer, cloud) are plain bytes.
 *   2) Manual, wherever a response is already handled:
 *        if (PZGLimitNudge.handle(data)) return;          // data = parsed JSON, or the plain-text result
 *        PZGLimitNudge.show('upload_daily', { used: 10, limit: 10 });
 *      The old codes DAILY_LIMIT_REACHED, WEEKLY_LIMIT_REACHED and INSUFFICIENT_TOKENS are understood too.
 *   3) Lock a control without touching its own handler:
 *        <button data-pzg-limit-guard="ai_tokens" onclick="generateGensokiContent()">
 *      While that feature is blocked, a click shows the nudge and the button's own code does not run.
 *      The element also gets the class .pzg-limit-locked and aria-disabled="true" (style it as you like).
 *   4) In code:   if (!PZGLimitNudge.guard('ai_tokens', generateGensokiContent)) return;
 *
 * FEATURE KEYS   upload_daily, upload_weekly, ai_tokens, transfer, cloud, generic
 *   Anything unknown becomes "generic". Add a new one in FEATURES below; nothing else needs touching.
 *   Any detail can be overridden per call: label, title, lede, noun, period, unit ('bytes'), perks.
 *
 * EVENTS   window 'pzg:limit-nudge' -> detail.action: shown | dismissed | cta | released
 *          detail.feature, detail.pro
 *
 * TEST IN THE CONSOLE
 *   PZGLimitNudge.preview('upload_daily')     PZGLimitNudge.preview('ai_tokens')
 *   PZGLimitNudge.preview('transfer')         PZGLimitNudge.preview('cloud', { isPro: true })
 *   PZGLimitNudge.reset()                     clears every remembered block
 */
(function () {
  'use strict';

  if (window.__pzgLimitNudgeLoaded) return;
  window.__pzgLimitNudgeLoaded = true;
  if (window.top !== window.self) return;

  /* ------------------------------------------------------------------ *
   * CONFIG
   * ------------------------------------------------------------------ */
  var CONFIG = {
    statusUrl: '/auth/status.php',
    pricingUrl: '/membership?utm_source=site&utm_medium=limit_nudge#plans-grid',
    // Optional own page per feature, e.g. { transfer: '/transfer/pricing', cloud: '/cloud/pricing' }
    pricingUrls: {},
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    supportEmail: 'info@photozonegraphy.com',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp',

    storageKey: 'pzg_limit_blocks_v1',
    maxBlockMs: 15 * 60 * 1000,        // a remembered block never outlives this, whatever the reset time says
    defaultBlockMs: 10 * 60 * 1000,    // used when the server gives no reset time
    statusTimeoutMs: 2500,
    autoDetect: true,                  // watch fetch() for LIMIT_REACHED answers

    // Prices, trials and limits are NOT typed here: they come from auth/status.php ("plans"), which reads includes/plans.php,
    // auth/limits_config.php and the Bangladesh prices (admin overrides included). No plans from the server = no price, just a link to the plans page.
    maxRows: 6
  };

  /* ------------------------------------------------------------------ *
   * ICONS
   * ------------------------------------------------------------------ */
  var ICONS = {
    transfer: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    rank: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 17v4"/><path d="M17 19h4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  function svg(name, size) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '>' + (ICONS[name] || ICONS.lock) + '</svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------------ *
   * COPY (edit the wording here)
   * The plan details are not here (they come from the server). Keep these sentences free of numbers and promises.
   * ------------------------------------------------------------------ */
  var ROW_ICON = { cloud: 'cloud', transfer: 'transfer', ai: 'sparkle', gallery: 'image', hosting: 'cloud', codespace: 'chart', team: 'lock', rank: 'rank' };
  var ROW_FOR = { upload_daily: 'gallery', upload_weekly: 'gallery', ai_tokens: 'ai', transfer: 'transfer', cloud: 'cloud' };   // shown first for that limit

  // pricing: 'plans' = show the Pro price box, 'page' = point to the pricing page (Transfer, Cloud)
  var FEATURES = {
    upload_daily: {
      label: 'Daily uploads', short: 'daily upload', noun: 'uploads', period: 'today', kind: 'count', icon: 'image', pricing: 'plans',
      title: 'You\u2019ve hit today\u2019s upload limit',
      lede: 'Free accounts can upload a set number of photos each day. A paid plan raises the limit so you can keep sharing your work right now.',
      proLine: 'Higher upload limits'
    },
    upload_weekly: {
      label: 'Weekly uploads', short: 'weekly upload', noun: 'uploads', period: 'this week', kind: 'count', icon: 'image', pricing: 'plans',
      title: 'You\u2019ve hit this week\u2019s upload limit',
      lede: 'You\u2019ve been busy. A paid plan raises the weekly limit so you can keep sharing your work right now.',
      proLine: 'Higher upload limits'
    },
    ai_tokens: {
      label: 'AI tokens', short: 'AI token', noun: 'tokens', period: 'this cycle', kind: 'count', icon: 'sparkle', pricing: 'plans',
      title: 'You\u2019re out of AI tokens for now',
      lede: 'GenSoki has been writing your alt text, captions and tags. A paid plan has a bigger AI allowance, or come back when your tokens refill.',
      proLine: 'A bigger AI allowance'
    },
    transfer: {
      label: 'PhotoZone Transfer', short: 'Transfer', noun: '', period: 'this month', kind: 'bytes', icon: 'transfer', pricing: 'page', pageName: 'Transfer',
      title: 'You\u2019ve reached your Transfer limit',
      lede: 'Paid plans can send much larger files with PhotoZone Transfer.',
      proLine: 'Bigger Transfers'
    },
    cloud: {
      label: 'PhotoZone Cloud', short: 'Cloud storage', noun: '', period: '', kind: 'bytes', icon: 'cloud', pricing: 'page', pageName: 'Cloud',
      title: 'Your PhotoZone Cloud is full',
      lede: 'Remove a few files to make room, or upgrade for more space.',
      proLine: 'More Cloud space'
    },
    generic: {
      label: 'Usage limit', short: 'usage', noun: '', period: '', kind: 'count', icon: 'lock', pricing: 'plans',
      title: 'You\u2019ve reached a limit',
      lede: 'A paid plan lifts the limits across PhotoZone and gets more from every tool.',
      proLine: 'Higher limits across PhotoZone'
    }
  };

  // Old codes and short names -> feature key
  var ALIASES = {
    upload: 'upload_daily', uploads: 'upload_daily', daily_upload: 'upload_daily', DAILY_LIMIT_REACHED: 'upload_daily',
    weekly_upload: 'upload_weekly', WEEKLY_LIMIT_REACHED: 'upload_weekly',
    ai: 'ai_tokens', tokens: 'ai_tokens', gensoki: 'ai_tokens', INSUFFICIENT_TOKENS: 'ai_tokens'
  };
  var LEGACY = { DAILY_LIMIT_REACHED: 1, WEEKLY_LIMIT_REACHED: 1, INSUFFICIENT_TOKENS: 1 };

  function normKey(k) {
    if (FEATURES[k]) return k;
    if (ALIASES[k]) return ALIASES[k];
    var l = String(k || '').toLowerCase();
    if (FEATURES[l]) return l;
    if (ALIASES[l]) return ALIASES[l];
    return 'generic';
  }

  /* ------------------------------------------------------------------ *
   * HELPERS
   * ------------------------------------------------------------------ */
  function num(v) {
    if (v === undefined || v === null || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function fmtNum(n) {
    try { return Number(n).toLocaleString(); } catch (e) { return String(n); }
  }
  function fmtBytes(n) {
    var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
    while (n >= 1024 && i < 4) { n /= 1024; i++; }
    return (i === 0 ? Math.round(n) : Math.round(n * 10) / 10) + ' ' + u[i];
  }
  function fmtLeft(ms) {
    var m = Math.ceil(ms / 60000);
    if (m <= 1) return 'a minute';
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60), rm = m % 60;
    if (h < 24) return h + 'h ' + rm + 'm';
    return Math.floor(h / 24) + 'd ' + (h % 24) + 'h';
  }
  // epoch seconds or ms, ISO string, or seconds-from-now
  function toTs(at, inSec) {
    var s = num(inSec);
    if (s !== null) return Date.now() + s * 1000;
    if (at === undefined || at === null || at === '') return null;
    var n = num(at);
    if (n !== null) return n < 1e12 ? n * 1000 : n;
    var t = Date.parse(String(at));
    return isNaN(t) ? null : t;
  }
  function isBangladesh() {
    try { return /^Asia\/(Dhaka|Dacca)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return false; }
  }
  function ctaHref(key) {
    var u = CONFIG.pricingUrls[key] || (useBd() && PL.urls && PL.urls.bd ? PL.urls.bd + '?utm_source=site&utm_medium=limit_nudge#plans-grid' : CONFIG.pricingUrl), i = u.indexOf('#');
    var base = i > -1 ? u.slice(0, i) : u, hash = i > -1 ? u.slice(i) : '';
    return base + (base.indexOf('?') > -1 ? '&' : '?') + 'utm_campaign=' + encodeURIComponent('limit_' + key) + hash;
  }
  function money(n) { return n.toFixed(2); }

  // ---- plans from the server (status.php "plans") ----
  var PL = null, SEL = { plan: '', iv: 'monthly' };
  function plansOk() { return !!(PL && PL.plans && PL.order && PL.order.length); }
  function useBd() { return !!PL && (PL.country ? PL.country === 'BD' : isBangladesh()); }
  function planBd(k) { return useBd() && PL.plans[k] && PL.plans[k].bdt != null; }
  function hasIv(k, iv) { return !planBd(k) && PL.plans[k].usd && PL.plans[k].usd[iv] != null; }
  function priceOf(k, iv) {
    var p = PL.plans[k];
    if (planBd(k)) return { cur: '\u09f3', amt: fmtNum(p.bdt), per: 'month' };
    var v = p.usd[iv] != null ? p.usd[iv] : p.usd.monthly;
    return { cur: 'US$', amt: money(v), per: (p.usd[iv] != null ? iv : 'monthly') === 'yearly' ? 'year' : 'month' };
  }
  function rowsFor(k, feature) {
    var rows = (PL.plans[k].rows || []).slice(), first = ROW_FOR[feature];
    rows.sort(function (a, b) { return (a[0] === first ? 0 : 1) - (b[0] === first ? 0 : 1); });   // stable for the rest
    return rows.slice(0, CONFIG.maxRows);
  }
  function defaultPlan() { return PL.plans.pro ? 'pro' : PL.order[0]; }

  // Whatever shape the caller or the server uses -> one clean detail object
  function normalize(a, b) {
    var o = (a && typeof a === 'object') ? a : ((b && typeof b === 'object') ? b : {});
    var raw = typeof a === 'string' ? a : (o.feature || (ALIASES[o.error] ? o.error : '') || (ALIASES[o.result] ? o.result : '') || '');
    var d = {
      feature: normKey(raw),
      used: num(o.used),
      limit: num(o.limit),
      needed: num(o.needed),
      left: num(o.left !== undefined ? o.left : o.balance),
      resetsAt: toTs(o.resetsAt !== undefined ? o.resetsAt : o.resets_at, o.resetsIn !== undefined ? o.resetsIn : o.resets_in),
      isPro: o.isPro !== undefined ? o.isPro : o.is_pro,
      unit: o.unit, noun: o.noun, period: o.period, label: o.label, title: o.title, lede: o.lede, perks: o.perks
    };
    return d;
  }

  /* ------------------------------------------------------------------ *
   * BLOCK MEMORY (sessionStorage, this tab only)
   * ------------------------------------------------------------------ */
  var blocks = {};
  (function loadBlocks() {
    try {
      var raw = window.sessionStorage.getItem(CONFIG.storageKey);
      if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') blocks = o; }
    } catch (e) { /* ignore */ }
  })();
  function saveBlocks() {
    try { window.sessionStorage.setItem(CONFIG.storageKey, JSON.stringify(blocks)); } catch (e) { /* ignore */ }
  }
  function isBlocked(feature) {
    var k = normKey(feature), b = blocks[k];
    if (!b) return false;
    if (Date.now() >= b.until) { delete blocks[k]; saveBlocks(); return false; }
    return true;
  }
  function setBlock(key, d) {
    var now = Date.now();
    var until = (d.resetsAt && d.resetsAt > now) ? Math.min(d.resetsAt, now + CONFIG.maxBlockMs) : now + CONFIG.defaultBlockMs;
    blocks[key] = { until: until, detail: d };
    saveBlocks();
    syncLocks();
    setTimeout(syncLocks, Math.min(until - now + 80, 2147483000));
  }
  function clearBlocks(feature) {
    if (feature) delete blocks[normKey(feature)]; else blocks = {};
    saveBlocks();
    syncLocks();
  }
  function syncLocks() {
    var els = document.querySelectorAll('[data-pzg-limit-guard]');
    for (var i = 0; i < els.length; i++) {
      var on = isBlocked(els[i].getAttribute('data-pzg-limit-guard'));
      els[i].classList.toggle('pzg-limit-locked', on);
      if (on) els[i].setAttribute('aria-disabled', 'true'); else els[i].removeAttribute('aria-disabled');
    }
  }

  /* ------------------------------------------------------------------ *
   * STATUS
   * ------------------------------------------------------------------ */
  function getStatus() {
    return fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
  }
  function getStatusSafe() {
    return Promise.race([
      getStatus().catch(function () { return null; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, CONFIG.statusTimeoutMs); })
    ]);
  }

  /* ------------------------------------------------------------------ *
   * STYLES
   * ------------------------------------------------------------------ */
  var CSS = `
.pzx-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzx-overlay *,.pzx-overlay *::before,.pzx-overlay *::after{box-sizing:border-box;}
.pzx-overlay.pzx-in{opacity:1;}
.pzx-card{position:relative;display:grid;grid-template-columns:330px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:960px;max-height:min(92vh,720px);
  background:#fff;color:#181818;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.4);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzx-overlay.pzx-in .pzx-card{transform:none;opacity:1;}

.pzx-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f5f5f5;color:#5f5f5f;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzx-close:hover{background:#ececec;color:#181818;}
.pzx-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}

/* left photo panel: what you used, and what Pro looks like */
.pzx-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:24px 24px 22px;
  background:#e8e8e8 url(__IMG__) center top/cover no-repeat;border-right:1px solid #eaeaea;}
.pzx-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(10,16,30,.18) 0%,rgba(10,16,30,0) 30%,rgba(10,16,30,.78) 100%);}
.pzx-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.18);}
.pzx-stage{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:14px;padding:20px 0 14px;}
.pzx-fcard{background:#fff;border-radius:14px;padding:13px 14px;border:1px solid #ececec;
  box-shadow:0 1px 2px rgba(20,40,80,.05),0 14px 30px -14px rgba(30,60,120,.35);
  opacity:0;transform:translateY(12px) rotate(var(--r,0deg));
  transition:opacity .55s ease var(--d,0s),transform .7s cubic-bezier(.2,.8,.2,1) var(--d,0s);}
.pzx-overlay.pzx-in .pzx-fcard{opacity:1;transform:rotate(var(--r,0deg));}
.pzx-fa{--r:-1.2deg;--d:.2s;margin-right:10px;}
.pzx-fb{--r:1.2deg;--d:.4s;margin-left:20px;}
.pzx-fc{--r:-.8deg;--d:.58s;align-self:flex-start;margin-left:4px;padding:9px 14px 9px 11px;border-radius:999px;display:flex;align-items:center;gap:8px;
  font-size:12.5px;font-weight:700;color:#3c3c3c;}
.pzx-fc svg{width:16px;height:16px;flex:none;fill:none;stroke:#141414;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.pzx-frow{display:flex;align-items:center;gap:11px;}
.pzx-ficon{flex:none;width:36px;height:36px;border-radius:10px;background:#f2f2f2;color:#141414;display:grid;place-items:center;}
.pzx-ficon.pzx-warn{background:#fdf0dc;color:#9a6412;}
.pzx-ficon svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.pzx-ftxt{min-width:0;flex:1;}
.pzx-ftxt b{display:block;font-size:13px;font-weight:700;line-height:1.3;color:#181818;}
.pzx-ftxt small{display:block;font-size:12px;color:#757575;margin-top:1px;line-height:1.4;}
.pzx-gauge{display:flex;align-items:center;gap:14px;margin:12px 0 10px;padding:10px 12px;border-radius:12px;background:#f9f9f9;border:1px solid #ebebeb;}
.pzx-ring{position:relative;flex:none;width:58px;height:58px;}
.pzx-ring svg{display:block;width:100%;height:100%;transform:rotate(-90deg);}
.pzx-ring circle{fill:none;stroke-width:6;}
.pzx-g0{stroke:#ececec;}
.pzx-g1{stroke:#c0522a;stroke-linecap:round;stroke-dasharray:var(--c,150.8);stroke-dashoffset:var(--c,150.8);transition:stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1) .55s;}
.pzx-overlay.pzx-in .pzx-g1{stroke-dashoffset:calc(var(--c,150.8) * (100 - var(--p,100)) / 100);}
.pzx-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:13.5px;font-weight:800;color:#181818;}
.pzx-gtxt{min-width:0;font-size:12px;line-height:1.4;color:#5f5f5f;font-weight:600;}
.pzx-gtxt strong{display:block;font-size:13px;color:#181818;font-weight:800;margin-bottom:1px;}
.pzx-fmeta{display:flex;align-items:flex-start;gap:6px;font-size:11.5px;line-height:1.45;color:#555555;font-weight:600;}
.pzx-fmeta svg{width:14px;height:14px;margin-top:1px;fill:none;stroke:#9a6412;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none;}
.pzx-avatar{flex:none;width:40px;height:40px;border-radius:50%;padding:2px;background:conic-gradient(from 210deg,#b7791f,#f2cf84,#9a6412,#d7a24a,#b7791f);display:grid;place-items:center;}
.pzx-avatar i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#fff;color:#8a5a10;}
.pzx-avatar svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
.pzx-chip{flex:none;font-size:11px;font-weight:800;letter-spacing:.02em;color:#7a4f0c;background:linear-gradient(180deg,#fff4d9,#fbe5b0);
  border:1px solid #efd18a;padding:3px 9px;border-radius:999px;}
.pzx-chip.pzx-green{color:#585858;background:#def3e6;border-color:#bfe3cd;}
.pzx-vcap{position:relative;z-index:2;margin:0;font-size:12.5px;line-height:1.5;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.5);font-weight:600;max-width:250px;}

/* right content */
.pzx-body{position:relative;min-height:0;padding:36px 30px 24px 40px;overflow-y:scroll;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}
.pzx-body::-webkit-scrollbar{width:10px;}
.pzx-body::-webkit-scrollbar-track{background:#f5f5f5;border-radius:99px;margin:4px 0;}
.pzx-body::-webkit-scrollbar-thumb{background:#c0c0c0;border-radius:99px;border:2px solid #f5f5f5;}
@-moz-document url-prefix(){.pzx-body{scrollbar-width:thin;scrollbar-color:#c0c0c0 #f5f5f5;}}
.pzx-eyebrow{display:inline-flex;align-items:center;gap:7px;margin:0 0 12px;padding:5px 11px 5px 9px;border-radius:999px;background:#fdf0dc;color:#8a5a10;font-size:12.5px;font-weight:700;}
.pzx-eyebrow svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pzx-title{margin:0 40px 10px 0;font-size:28px;line-height:1.18;font-weight:800;letter-spacing:-.025em;color:#161616;outline:none;}
.pzx-lede{margin:0 0 18px;font-size:14.5px;line-height:1.65;color:#555555;max-width:62ch;}
.pzx-lede strong{color:#181818;font-weight:700;}

.pzx-pbox{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:16px 18px;margin-bottom:12px;border-radius:16px;background:#f9f9f9;border:1px solid #ebebeb;}
.pzx-pbox-page{justify-content:flex-start;gap:14px;margin-bottom:22px;}
.pzx-from{margin:0 0 3px;font-size:12px;font-weight:600;color:#757575;}
.pzx-price{display:flex;align-items:baseline;gap:4px;font-variant-numeric:tabular-nums;}
.pzx-cur{font-size:14px;font-weight:800;color:#555555;}
.pzx-amt{font-size:36px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#161616;}
.pzx-per{font-size:13px;font-weight:600;color:#757575;}
.pzx-sub{margin:7px 0 0;font-size:12px;line-height:1.5;color:#757575;max-width:32ch;}
.pzx-pagetxt{margin:0;font-size:13.5px;line-height:1.55;color:#555555;}
.pzx-swap{transition:opacity .15s ease;}
.pzx-swap.pzx-fade{opacity:0;}
.pzx-seg{flex:none;display:inline-flex;padding:3px;border-radius:999px;background:#efefef;}
.pzx-seg button{display:flex;align-items:center;gap:6px;border:0;background:transparent;border-radius:999px;padding:8px 14px;cursor:pointer;
  font:700 12.5px/1 "Manrope",system-ui,sans-serif;color:#5f5f5f;transition:background .15s ease,color .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.pzx-seg button[aria-checked="true"]{background:#fff;color:#161616;box-shadow:0 1px 2px rgba(18,28,50,.14),0 0 0 1px rgba(18,28,50,.05);}
.pzx-save{font-size:10.5px;font-weight:800;color:#585858;background:#def3e6;padding:2px 6px;border-radius:999px;}

.pzx-ctl{display:flex;flex-direction:column;align-items:flex-end;gap:8px;}
.pzx-ctl .pzx-seg[hidden]{display:none;}
.pzx-offer{margin:-2px 0 16px;font-size:12.5px;line-height:1.55;color:#5f5f5f;}
.pzx-offer a{color:#141414;text-decoration:underline;text-underline-offset:2px;}
.pzx-bd{display:flex;align-items:center;gap:10px;margin:0 0 22px;font-size:12.5px;line-height:1.55;color:#5f5f5f;}
.pzx-bd p{margin:0;}
.pzx-bd.pzx-bd-on{padding:11px 14px;border-radius:12px;background:#f1f7f3;border:1px solid #d9eadf;color:#14402b;font-weight:600;}

.pzx-label{margin:0 0 12px;font-size:13px;font-weight:700;color:#181818;}
.pzx-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px 24px;margin:0 0 24px;padding:0;list-style:none;}
.pzx-grid li{display:flex;gap:11px;align-items:flex-start;}
.pzx-fi{flex:none;width:32px;height:32px;border-radius:9px;background:#f4f4f4;color:#141414;display:grid;place-items:center;}
.pzx-fi svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.pzx-grid b{display:block;font-size:13.5px;font-weight:700;line-height:1.3;color:#181818;}
.pzx-grid .pzx-d{display:block;margin-top:2px;font-size:12.5px;line-height:1.5;color:#676767;}

.pzx-actions{display:flex;align-items:center;gap:10px;}
.pzx-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;text-decoration:none;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.pzx-btn-primary{flex:1;background:#141414;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(17,20,24,.7);}
.pzx-btn-primary:hover{background:#464646;transform:translateY(-1px);}
.pzx-btn-ghost{background:transparent;color:#5f5f5f;padding:13px 16px;}
.pzx-btn-ghost:hover{background:#f5f5f5;color:#181818;}

.pzx-fine{margin:16px 0 0;padding-top:14px;border-top:1px solid #f1f1f1;font-size:11.5px;line-height:1.65;color:#838383;}
.pzx-fine p{margin:0 0 5px;}
.pzx-fine p:last-child{margin:0;}
.pzx-fine a{color:#141414;text-decoration:underline;text-underline-offset:2px;}
.pzx-fine a:hover{color:#3c3c3c;}
.pzx-overlay :focus-visible{outline:2px solid #141414;outline-offset:2px;}
body.pzx-lock{overflow:hidden;}

/* tablet / mobile */
@media (max-width:860px){
  .pzx-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:560px;overflow-y:auto;overscroll-behavior:contain;}
  .pzx-visual{padding:18px 20px 16px;}
  .pzx-stage{padding:14px 0 2px;}
  .pzx-fb,.pzx-fc,.pzx-vcap{display:none;}
  .pzx-fa{margin-right:0;}
  .pzx-body{padding:24px 22px calc(22px + env(safe-area-inset-bottom));overflow:visible;}
  .pzx-title{font-size:25px;margin-right:0;}
  .pzx-grid{grid-template-columns:1fr;}
  .pzx-pbox{flex-direction:column;align-items:stretch;gap:14px;}
  .pzx-pbox-page{flex-direction:row;align-items:flex-start;}
  .pzx-seg{align-self:flex-start;}
  .pzx-ctl{align-items:flex-start;}
}
@media (max-width:560px){
  .pzx-overlay{align-items:flex-end;padding:0;}
  .pzx-card{max-width:none;max-height:92vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzx-actions{flex-direction:column-reverse;align-items:stretch;}
  .pzx-btn-ghost{padding:11px 16px;}
}
@media (prefers-reduced-motion:reduce){
  .pzx-overlay,.pzx-card,.pzx-fcard,.pzx-g1,.pzx-swap{transition:none !important;}
  .pzx-overlay .pzx-g1{stroke-dashoffset:calc(var(--c,150.8) * (100 - var(--p,100)) / 100);}
  .pzx-overlay .pzx-fcard{opacity:1;transform:none;}
}
`.replace('__IMG__', CONFIG.imageUrl);

  function injectAssets() {
    if (!document.getElementById('pzx-styles')) {
      var st = document.createElement('style');
      st.id = 'pzx-styles';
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
   * MARKUP
   * ------------------------------------------------------------------ */
  function featOf(d) {
    var base = FEATURES[d.feature] || FEATURES.generic;
    var f = {};
    Object.keys(base).forEach(function (k) { f[k] = base[k]; });
    if (d.label) f.label = d.label;
    if (d.noun !== undefined && d.noun !== null) f.noun = d.noun;
    if (d.period !== undefined && d.period !== null) f.period = d.period;
    if (d.unit === 'bytes') f.kind = 'bytes';
    if (d.title) f.title = d.title;
    if (d.lede) f.lede = d.lede;
    if (d.perks && d.perks.length) f.perks = d.perks;
    return f;
  }
  function fmtVal(f, n) { return f.kind === 'bytes' ? fmtBytes(n) : fmtNum(n); }

  // "10 of 10 uploads used today" / "150 GB of 150 GB used this month" / "0 left, this needs about 800"
  function usageSentence(f, d) {
    if (d.limit !== null) {
      var used = d.used !== null ? d.used : d.limit;
      return fmtVal(f, used) + ' of ' + fmtVal(f, d.limit) + (f.kind === 'bytes' || !f.noun ? '' : ' ' + f.noun) + ' used' + (f.period ? ' ' + f.period : '');
    }
    if (d.needed !== null && d.left !== null) return fmtVal(f, d.left) + ' left, this needs about ' + fmtVal(f, d.needed);
    return 'Limit reached';
  }
  function usagePct(d) {
    if (d.limit && d.limit > 0 && d.used !== null) return Math.max(4, Math.min(100, Math.round(d.used / d.limit * 100)));
    return 100;
  }

  function priceHtml() {
    var p = priceOf(SEL.plan, SEL.iv);
    return '<span class="pzx-cur">' + esc(p.cur) + '</span><span class="pzx-amt">' + esc(p.amt) + '</span><span class="pzx-per">/' + p.per + '</span>';
  }
  function planSub() {
    var k = SEL.plan, p = PL.plans[k], tail = ' Plus tax where applicable.';
    if (planBd(k)) return 'Paid each month with bKash. No free trial for local plans.';
    var trial = p.trialDays > 0 ? p.trialDays + '-day free trial, then ' : '';
    if (SEL.iv === 'yearly' && hasIv(k, 'yearly')) {
      var save = p.usd.monthly != null ? p.usd.monthly * 12 - p.usd.yearly : 0;
      return trial + 'About US$' + money(p.usd.yearly / 12) + ' a month' + (save > 0 ? ', saving US$' + money(save) + ' a year' : '') + '.' + tail;
    }
    return (trial ? trial + 'billed monthly.' : 'Billed monthly.') + tail;
  }
  function rowsHtml(feature) {
    return rowsFor(SEL.plan, feature).map(function (r) {
      return '<li><span class="pzx-fi">' + svg(ROW_ICON[r[0]] || 'check') + '</span><div><b>' + esc(r[1]) + '</b><span class="pzx-d">' + esc(r[2]) + '</span></div></li>';
    }).join('');
  }
  function ctaText(feature, f) {
    var p = PL && PL.plans[SEL.plan];
    if (!p) return 'See plans';
    if (planBd(SEL.plan)) return 'See ' + p.label + ' for Bangladesh';
    return p.trialDays > 0 ? 'Start ' + p.trialDays + '-day ' + p.label + ' trial' : 'Get ' + p.label;
  }
  function planBox() {
    var ks = PL.order, ivs = hasIv(SEL.plan, 'monthly') && hasIv(SEL.plan, 'yearly');
    var pct = 0;
    if (ivs) { var u = PL.plans[SEL.plan].usd; pct = Math.round((u.monthly * 12 - u.yearly) / (u.monthly * 12) * 100); }
    return '<div class="pzx-pbox"><div>' +
        '<p class="pzx-from"><span id="pzxPlanName">' + esc(PL.plans[SEL.plan].label) + '</span> starts from</p>' +
        '<div class="pzx-price pzx-swap" id="pzxPrice">' + priceHtml() + '</div>' +
        '<p class="pzx-sub pzx-swap" id="pzxSub">' + planSub() + '</p></div>' +
      '<div class="pzx-ctl">' +
        (ks.length > 1 ? '<div class="pzx-seg" role="radiogroup" aria-label="Plan">' + ks.map(function (k) {
          return '<button type="button" role="radio" aria-checked="' + (k === SEL.plan) + '" data-pl="' + esc(k) + '">' + esc(PL.plans[k].label) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="pzx-seg" id="pzxIv" role="radiogroup" aria-label="Billing period"' + (ivs ? '' : ' hidden') + '>' +
          '<button type="button" role="radio" aria-checked="' + (SEL.iv === 'monthly') + '" data-plan="monthly">Monthly</button>' +
          '<button type="button" role="radio" aria-checked="' + (SEL.iv === 'yearly') + '" data-plan="yearly">Yearly' + (pct > 0 ? '<span class="pzx-save">Save ' + pct + '%</span>' : '') + '</button>' +
        '</div>' +
      '</div></div>';
  }
  function offerLine() {
    var o = PL.offers && PL.offers[0];
    if (!o || useBd()) return '';
    var m = o.usd && o.usd.monthly != null ? o.usd.monthly : (o.usd && o.usd.yearly != null ? o.usd.yearly : null);
    if (m === null) return '';
    return '<p class="pzx-offer"><b>' + esc(o.label) + '</b> from US$' + money(m) + (o.usd.monthly != null ? '/month' : '/year') + '. ' + esc(o.tagline) + '</p>';
  }
  function pageBox(f) {
    return '<div class="pzx-pbox pzx-pbox-page"><span class="pzx-ficon">' + svg(f.icon) + '</span><div>' +
      '<p class="pzx-from">' + esc(f.pageName || f.label) + ' plans</p>' +
      '<p class="pzx-pagetxt">' + esc(f.pageName || f.label) + ' has its own plans and prices. See what each one includes on our pricing page.</p></div></div>';
  }
  function noPlansBox() {
    return '<div class="pzx-pbox pzx-pbox-page"><span class="pzx-ficon">' + svg('lock') + '</span><div><p class="pzx-from">Plans</p>' +
      '<p class="pzx-pagetxt">See what each plan includes, and its price, on our membership page.</p></div></div>';
  }
  function addonLine(f) {
    if (f.pricing !== 'page' || !plansOk()) return '';
    var t = PL.cloudTiers && PL.cloudTiers[0], bd = useBd(), name = esc(f.pageName || f.label);
    if (f.short === 'Cloud storage' && t) {
      var pr = bd && t.bdt != null ? '\u09f3' + fmtNum(t.bdt) : 'US$' + money(t.monthly);
      return '<p class="pzx-offer">Need only space? Extra Cloud storage starts at <b>' + pr + '/month</b> for ' + esc(t.name) + '. <a href="' + esc(bd && PL.urls.cloudBd ? PL.urls.cloudBd : (PL.urls.cloud || '/pricing/cloud')) + '">Cloud storage plans</a></p>';
    }
    return '<p class="pzx-offer">' + name + ' also has its own plans. <a href="' + esc(PL.urls.cloud || '/pricing/cloud') + '">See pricing</a></p>';
  }

  function build(d, pro) {
    var f = featOf(d);
    if (plansOk()) { if (!PL.plans[SEL.plan]) SEL.plan = defaultPlan(); if (SEL.iv === 'yearly' && !hasIv(SEL.plan, 'yearly')) SEL.iv = 'monthly'; }
    var topRow = plansOk() ? rowsFor(SEL.plan, d.feature)[0] : null;
    var proLine = topRow ? topRow[1] : f.proLine;
    var usage = usageSentence(f, d), pct = usagePct(d);
    var left = d.resetsAt ? fmtLeft(d.resetsAt - Date.now()) : '';
    var resetSpan = '<span data-pzx-reset>' + esc(left) + '</span>';

    var lede = esc(f.lede);
    if (d.needed !== null && d.left !== null && d.limit === null && !d.lede) {
      lede += ' This needs about <strong>' + esc(fmtVal(f, d.needed)) + '</strong> and you have <strong>' + esc(fmtVal(f, d.left)) + '</strong> left.';
    }

    // ---- left panel ----
    var visual =
      '<aside class="pzx-visual" aria-hidden="true">' +
        '<img class="pzx-logo" src="' + CONFIG.logoUrl + '" alt="">' +
        '<div class="pzx-stage">' +
          '<div class="pzx-fcard pzx-fa">' +
            '<div class="pzx-frow"><span class="pzx-ficon pzx-warn">' + svg(f.icon) + '</span>' +
              '<div class="pzx-ftxt"><b>' + esc(f.label) + '</b><small>' + esc(usage) + '</small></div></div>' +
            '<div class="pzx-gauge"><span class="pzx-ring"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="pzx-g0" cx="30" cy="30" r="24"/><circle class="pzx-g1" cx="30" cy="30" r="24" style="--p:' + pct + '"/></svg><b>' + pct + '%</b></span><span class="pzx-gtxt"><strong>' + esc(f.short ? 'Limit used' : 'Used') + '</strong>' + esc(usage) + '</span></div>' +
            '<div class="pzx-fmeta">' + svg('lock') + '<span>Paused until it resets. Everything else still works.</span></div>' +
          '</div>' +
          (pro ? '' :
          '<div class="pzx-fcard pzx-fb"><div class="pzx-frow"><span class="pzx-avatar"><i>' + svg('sparkle') + '</i></span>' +
            '<div class="pzx-ftxt"><b>' + esc(proLine) + '</b><small>With ' + esc(plansOk() ? PL.plans[SEL.plan].label : 'a paid plan') + '</small></div><span class="pzx-chip">' + esc(plansOk() ? PL.plans[SEL.plan].label : 'Plans') + '</span></div></div>') +
          (left ? '<div class="pzx-fcard pzx-fc">' + svg('clock') + '<span>Resets in <span data-pzx-reset>' + esc(left) + '</span></span></div>' : '') +
        '</div>' +
        '<p class="pzx-vcap">Your free limit refills on its own. Upgrading just means you never have to wait.</p>' +
      '</aside>';

    // ---- right panel ----
    var body;
    if (pro) {
      body =
        '<div class="pzx-body">' +
          '<p class="pzx-eyebrow">' + svg('clock') + 'Limit reached</p>' +
          '<h2 class="pzx-title" id="pzxTitle">You\u2019ve reached your plan\u2019s ' + esc(f.short) + ' limit</h2>' +
          '<p class="pzx-lede" id="pzxLede">Your Pro allowance refills on its own' + (left ? ', in ' + resetSpan : '') + '. Need more right now? Contact us and we\u2019ll help.</p>' +
          '<div class="pzx-actions">' +
            '<button type="button" class="pzx-btn pzx-btn-primary" id="pzxLater">Got it</button>' +
            '<a class="pzx-btn pzx-btn-ghost" href="mailto:' + CONFIG.supportEmail + '">Contact support</a>' +
          '</div>' +
        '</div>';
    } else {
      var custom = (f.perks && f.perks.length) ? f.perks.filter(function (p) { return p && typeof p === 'object'; }) : [];
      var perks = custom.length ? custom.map(function (p) {
        return '<li><span class="pzx-fi">' + svg(p.icon) + '</span><div><b>' + esc(p.title) + '</b><span class="pzx-d">' + esc(p.text) + '</span></div></li>';
      }).join('') : (plansOk() ? rowsHtml(d.feature) : '');
      var cta = ctaText(d.feature, f);
      body =
        '<div class="pzx-body">' +
          '<p class="pzx-eyebrow">' + svg('lock') + 'Limit reached</p>' +
          '<h2 class="pzx-title" id="pzxTitle">' + esc(f.title) + '</h2>' +
          '<p class="pzx-lede" id="pzxLede">' + lede + '</p>' +
          (plansOk() ? planBox() + offerLine() + addonLine(f) : noPlansBox()) +
          (perks ? '<p class="pzx-label" id="pzxLabel">' + (plansOk() ? 'What ' + esc(PL.plans[SEL.plan].label) + ' includes' : 'What more gets you') + '</p>' +
          '<ul class="pzx-grid" id="pzxRows">' + perks + '</ul>' : '') +
          '<div class="pzx-actions">' +
            '<a class="pzx-btn pzx-btn-primary" id="pzxCta" href="' + esc(ctaHref(d.feature)) + '">' + esc(cta) + '</a>' +
            '<button type="button" class="pzx-btn pzx-btn-ghost" id="pzxLater">Maybe later</button>' +
          '</div>' +
          '<div class="pzx-fine">' +
            '<p>' + (left ? 'No rush: your free limit resets in ' + resetSpan + '. ' : 'No rush: your free limit refills on its own. ') + 'Upgrading is optional.</p>' +
            '<p>Terms and conditions apply, see our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and <a href="' + CONFIG.refundUrl + '" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>.</p>' +
          '</div>' +
        '</div>';
    }

    return ('<div class="pzx-overlay pzg-nudge-overlay" role="presentation">' +
      '<div class="pzx-card" role="dialog" aria-modal="true" aria-labelledby="pzxTitle" aria-describedby="pzxLede" tabindex="-1">' +
        '<button type="button" class="pzx-close" aria-label="Close">' + svg('x') + '</button>' +
        visual + body +
      '</div></div>');
  }

  /* ------------------------------------------------------------------ *
   * SHOW / CLOSE
   * ------------------------------------------------------------------ */
  var isOpen = false, busy = false;

  function emit(action, d, pro) {
    try { window.dispatchEvent(new CustomEvent('pzg:limit-nudge', { detail: { action: action, feature: d.feature, pro: !!pro } })); } catch (e) { /* old browsers */ }
  }

  function render(d, pro) {
    injectAssets();
    var wrap = document.createElement('div');
    wrap.innerHTML = build(d, pro);
    var overlay = wrap.firstChild;
    var card = overlay.querySelector('.pzx-card');
    var prevFocus = document.activeElement;

    var logo = overlay.querySelector('.pzx-logo');
    if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });

    // Plan and billing-period toggles: everything shown comes from the server data (PL)
    var priceEl = overlay.querySelector('#pzxPrice'), subEl = overlay.querySelector('#pzxSub');
    function paint() {
      if (SEL.iv === 'yearly' && !hasIv(SEL.plan, 'yearly')) SEL.iv = 'monthly';
      priceEl.classList.add('pzx-fade'); subEl.classList.add('pzx-fade');
      setTimeout(function () {
        priceEl.innerHTML = priceHtml(); subEl.textContent = planSub();
        priceEl.classList.remove('pzx-fade'); subEl.classList.remove('pzx-fade');
      }, 150);
      var nm = overlay.querySelector('#pzxPlanName'); if (nm) nm.textContent = PL.plans[SEL.plan].label;
      var rows = overlay.querySelector('#pzxRows'); if (rows) rows.innerHTML = rowsHtml(d.feature);
      var lab = overlay.querySelector('#pzxLabel'); if (lab) lab.textContent = 'What ' + PL.plans[SEL.plan].label + ' includes';
      var iv = overlay.querySelector('#pzxIv');
      if (iv) {
        var two = hasIv(SEL.plan, 'monthly') && hasIv(SEL.plan, 'yearly');
        iv.hidden = !two;
        iv.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-plan') === SEL.iv ? 'true' : 'false'); });
        var sv = iv.querySelector('.pzx-save');
        if (sv && two) { var u = PL.plans[SEL.plan].usd; sv.textContent = 'Save ' + Math.round((u.monthly * 12 - u.yearly) / (u.monthly * 12) * 100) + '%'; }
      }
      overlay.querySelectorAll('.pzx-seg button[data-pl]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-pl') === SEL.plan ? 'true' : 'false'); });
      var c = overlay.querySelector('#pzxCta'); if (c) c.textContent = ctaText(d.feature, featOf(d));
    }
    overlay.querySelectorAll('.pzx-seg button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('aria-checked') === 'true' || !plansOk()) return;
        if (btn.hasAttribute('data-pl')) SEL.plan = btn.getAttribute('data-pl'); else SEL.iv = btn.getAttribute('data-plan');
        paint();
      });
    });

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzx-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgLimitNudgeOpen = true;
    emit('shown', d, pro);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzx-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    // Live "resets in" countdown
    var iv = d.resetsAt ? setInterval(function () {
      var ms = d.resetsAt - Date.now(), txt = ms > 0 ? fmtLeft(ms) : 'a moment';
      overlay.querySelectorAll('[data-pzx-reset]').forEach(function (el) { el.textContent = txt; });
    }, 30000) : null;

    var closed = false;
    function close(reason) {
      if (closed) return;
      closed = true;
      if (iv) clearInterval(iv);
      document.removeEventListener('keydown', onKey, true);
      overlay.classList.remove('pzx-in');
      document.body.classList.remove('pzx-lock');
      document.body.style.paddingRight = prevPad;
      isOpen = false;
      window.__pzgLimitNudgeOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit(reason, d, pro);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    overlay.querySelector('.pzx-close').addEventListener('click', function () { close('dismissed'); });
    var later = overlay.querySelector('#pzxLater');
    if (later) later.addEventListener('click', function () { close('dismissed'); });
    var cta = overlay.querySelector('#pzxCta');
    if (cta) cta.addEventListener('click', function () { close('cta'); });
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close('dismissed'); });
  }

  // opts: { fromBlock, onReleased, preview }
  function open(d, opts) {
    opts = opts || {};
    if (isOpen || busy) return;
    busy = true;
    getStatusSafe().then(function (st) {
      busy = false;
      PL = st && st.plans && st.plans.plans ? st.plans : null;
      SEL = { plan: PL ? defaultPlan() : '', iv: 'monthly' };
      if (isOpen) return;

      if (st && st.loggedIn === false) {                       // limits only exist for signed-in people
        if (window.PZGLoginNudge && window.PZGLoginNudge.show) window.PZGLoginNudge.show();
        else if (window.PZGAuth) window.PZGAuth.require(); else window.location.href = '/auth/login';
        return;
      }
      // A remembered block for someone who has since gone Pro: let the action through.
      if (opts.fromBlock && st && st.isPro === true) {
        clearBlocks();
        emit('released', d, true);
        if (opts.onReleased) opts.onReleased();
        return;
      }
      var pro = d.isPro !== undefined && d.isPro !== null ? !!d.isPro : !!(st && st.isPro === true);
      render(d, pro);
    });
  }

  function trigger(a, b, opts) {
    var d = normalize(a, b);
    opts = opts || {};
    if (!opts.preview) setBlock(d.feature, d);
    open(d, opts);
    return d.feature;
  }

  /* ------------------------------------------------------------------ *
   * DETECTION
   * ------------------------------------------------------------------ */
  function isLimitPayload(o) {
    return !!o && typeof o === 'object' && (o.code === 'LIMIT_REACHED' || !!LEGACY[o.error] || !!LEGACY[o.result]);
  }
  function handle(data) {
    if (typeof data === 'string') data = { result: data.trim().split('\n')[0] };
    if (!isLimitPayload(data)) return false;
    trigger(data);
    return true;
  }

  function installFetchHook() {
    if (!CONFIG.autoDetect || !window.fetch || window.fetch.__pzgLimit) return;
    var orig = window.fetch;
    var wrapped = function () {
      return orig.apply(this, arguments).then(function (res) {
        try {
          if (res && (res.status === 429 || res.status === 402 || res.headers.get('X-PZG-Limit'))) {
            var ct = res.headers.get('content-type') || '';
            if (ct.indexOf('json') > -1) res.clone().json().then(handle).catch(function () { /* not ours */ });
          }
        } catch (e) { /* never break the page's own fetch */ }
        return res;
      });
    };
    wrapped.__pzgLimit = true;
    window.fetch = wrapped;
  }

  // Controls marked data-pzg-limit-guard="feature": while blocked, a click shows the nudge instead.
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-pzg-limit-guard]') : null;
    if (!t || t.__pzgBypass) return;
    var k = normKey(t.getAttribute('data-pzg-limit-guard'));
    if (!isBlocked(k)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var d = blocks[k] ? blocks[k].detail : normalize(k);
    d.feature = k;
    open(d, { fromBlock: true, onReleased: function () { t.__pzgBypass = true; try { t.click(); } finally { t.__pzgBypass = false; } } });
  }, true);

  /* ------------------------------------------------------------------ *
   * PUBLIC API
   * ------------------------------------------------------------------ */
  var GB = Math.pow(1024, 3);
  var SAMPLES = {
    upload_daily:  { used: 10, limit: 10, resets_in: 5 * 3600 + 740 },
    upload_weekly: { used: 26, limit: 26, resets_in: 3 * 86400 },
    ai_tokens:     { used: 5000, limit: 5000, resets_in: 12 * 86400 },
    transfer:      { used: 150 * GB, limit: 150 * GB, resets_in: 9 * 86400, unit: 'bytes' },
    cloud:         { used: 5 * GB, limit: 5 * GB, unit: 'bytes' },
    generic:       { }
  };

  window.PZGLimitNudge = {
    // show('upload_daily', { used, limit, resets_at }) or show({ feature, used, limit, ... })
    show: function (a, b) { return trigger(a, b); },
    // handle(parsedJsonOrPlainText) -> true when it was a limit response (and the nudge was opened)
    handle: handle,
    // guard('ai_tokens', fn) -> runs fn and returns true, or shows the nudge and returns false
    guard: function (feature, fn) {
      var k = normKey(feature);
      if (isBlocked(k)) {
        var d = blocks[k].detail; d.feature = k;
        open(d, { fromBlock: true, onReleased: fn });
        return false;
      }
      if (fn) fn();
      return true;
    },
    isBlocked: isBlocked,
    clear: clearBlocks,
    preview: function (feature, extra) {
      var k = normKey(feature), o = {};
      Object.keys(SAMPLES[k] || {}).forEach(function (x) { o[x] = SAMPLES[k][x]; });
      Object.keys(extra || {}).forEach(function (x) { o[x] = extra[x]; });
      o.feature = k;
      return trigger(o, null, { preview: true });
    },
    reset: function () { clearBlocks(); }
  };

  function init() {
    installFetchHook();
    syncLocks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
