/*!
 * presence.js - tells the server that a signed-in member has a PhotoZone page open (includes/presence.php) and carries out what an admin
 * asked for (includes/live_commands.php): sign-out, blocked account, a notice or banner, a page refresh (soft or hard), clearing site data, opening a page, a device check.
 * Pings every 15 seconds while the member is active (slower when idle) and the tab is visible, once when it is hidden and once when it comes back. Sends only the state and the page path.
 * Stops by itself when nobody is signed in. Safe to load more than once.
 */
(function () {
  'use strict';
  if (window.__pzPresence || !window.fetch) return;
  window.__pzPresence = true;
  var URL_ = '/api/presence.php', EVERY = 15000, IDLE_AFTER = 120000, SUPPORT = 'info@photozonegraphy.com';
  var D = document, lastInput = Date.now(), timer = 0, stopped = false, lastSent = 0, shownOut = false;

  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(function (n) {
    window.addEventListener(n, function (e) { if (e.isTrusted !== false) lastInput = Date.now(); }, { passive: true, capture: true });
  });

  function state() { return D.visibilityState !== 'visible' ? 0 : (Date.now() - lastInput > IDLE_AFTER ? 2 : 1); }

  /* ---- a small plain dialog */
  function dialog(title, text, buttons) {
    var old = D.getElementById('pzPresenceDlg'); if (old) old.remove();
    var wrap = D.createElement('div'); wrap.id = 'pzPresenceDlg'; wrap.setAttribute('role', 'alertdialog'); wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:18px;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif';
    var box = D.createElement('div');
    box.style.cssText = 'background:#fff;color:#1d1d1f;max-width:420px;width:100%;border-radius:10px;padding:22px 22px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3)';
    var h = D.createElement('div'); h.textContent = title; h.style.cssText = 'font-weight:700;font-size:17px;margin-bottom:8px';
    var p = D.createElement('div'); p.textContent = text; p.style.cssText = 'color:#444;margin-bottom:16px;white-space:pre-line';
    var row = D.createElement('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap';
    buttons.forEach(function (b, i) {
      var el = D.createElement('button'); el.type = 'button'; el.textContent = b.t;
      el.style.cssText = 'font:inherit;padding:8px 16px;border-radius:6px;cursor:pointer;border:1px solid #1d1d1f;' + (i === buttons.length - 1 ? 'background:#1d1d1f;color:#fff' : 'background:#fff;color:#1d1d1f');
      el.onclick = b.f; row.appendChild(el);
    });
    box.appendChild(h); box.appendChild(p); box.appendChild(row); wrap.appendChild(box); D.body.appendChild(wrap);
    var last = row.lastChild; if (last) last.focus();
  }

  /* ---- signed out by an admin: this tab and every other tab of the browser */
  function forcedOut(reason, msg, fromOtherTab) {
    stop();
    try { window.dispatchEvent(new CustomEvent('pzg:auth-changed', { detail: { loggedIn: false } })); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    if (!fromOtherTab) { try { localStorage.setItem('pz_forced_out', JSON.stringify({ r: reason, m: msg, t: Date.now() })); } catch (e) { } }
    if (shownOut) return; shownOut = true;
    window.__pzForcedOut = true;                              // the login nudge and other pop-ups must not open behind this window
    var hideStyle = null;
    try {
      hideStyle = D.createElement('style'); hideStyle.textContent = '.pzg-nudge-overlay{display:none!important}'; D.head.appendChild(hideStyle);
      [].forEach.call(D.querySelectorAll('.pzg-nudge-overlay'), function (n) { n.remove(); });
    } catch (e) { }
    /* "Sign in": close this window and open the sign-in pop-up (the login nudge). Loads it first when this page does not have it. */
    var openSignIn = function () {
      var d = D.getElementById('pzPresenceDlg'); if (d) d.remove();
      window.__pzForcedOut = false;
      if (hideStyle && hideStyle.parentNode) hideStyle.remove();
      var go = function () {
        if (window.PZGLoginNudge && window.PZGLoginNudge.show) window.PZGLoginNudge.show('default');
        else location.href = '/auth/login';
      };
      if (window.PZGLoginNudge) { go(); return; }
      var sc = D.createElement('script'); sc.src = 'https://cdn.photozonegraphy.com/js/login-nudge.js'; sc.async = true;
      sc.onload = function () { setTimeout(go, 50); }; sc.onerror = function () { location.href = '/auth/login'; };
      D.head.appendChild(sc);
    };
    var blocked = reason === 'block';
    var text = msg || (blocked ? 'Your account has been blocked. If you think this is a mistake, write to ' + SUPPORT + '.' : 'An administrator signed you out of this account. Please sign in again to continue.');
    var reload = function () { location.reload(); };
    dialog(blocked ? 'Your account is blocked' : 'You were signed out', text,
      blocked ? [{ t: 'Close', f: reload }] : [{ t: 'Continue as a guest', f: reload }, { t: 'Sign in', f: openSignIn }]);
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key !== 'pz_forced_out' || !ev.newValue) return;
    try { var o = JSON.parse(ev.newValue); if (Date.now() - o.t < 60000) forcedOut(o.r, o.m, true); } catch (e) { }
  });

  /* ---- other actions */
  function ack(ids, res) {
    if (!ids.length) return;
    var b = { ack: '1', ids: ids.join(',') };
    if (res) b.res = res;
    try { fetch(URL_, { method: 'POST', body: new URLSearchParams(b), credentials: 'same-origin', keepalive: true, headers: { 'X-PZ-Ping': '1' } }).catch(function () { }); } catch (e) { }
  }
  function banner(text) {
    var old = D.getElementById('pzPresenceBar'); if (old) old.remove();
    var bar = D.createElement('div'); bar.id = 'pzPresenceBar'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147482999;max-width:min(560px,calc(100vw - 24px));background:#1d1d1f;color:#fff;border-radius:8px;padding:11px 14px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;display:flex;gap:12px;align-items:flex-start';
    var t = D.createElement('span'); t.textContent = text; t.style.flex = '1'; t.style.whiteSpace = 'pre-line';
    var x = D.createElement('button'); x.type = 'button'; x.textContent = 'Close'; x.style.cssText = 'font:inherit;background:none;border:0;color:#fff;text-decoration:underline;cursor:pointer;padding:0';
    x.onclick = function () { bar.remove(); };
    bar.appendChild(t); bar.appendChild(x); D.body.appendChild(bar);
    setTimeout(function () { if (bar.parentNode) bar.remove(); }, 15000);
  }
  /* The browser's saved copies of this site: Cache Storage, and the files this page uses in the HTTP cache. */
  function dropCaches() {
    var jobs = [];
    try { if (window.caches && caches.keys) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) { }
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () { }); })); })); } catch (e) { }
    return Promise.all(jobs.map(function (j) { return j.catch(function () { }); }));
  }
  function refetchPage() {                                  // cache:'reload' replaces the saved copy, so the reload that follows reads fresh files
    var urls = [location.href];
    [].slice.call(D.querySelectorAll('script[src],link[rel="stylesheet"][href]')).slice(0, 60).forEach(function (n) { urls.push(n.src || n.href); });
    return Promise.all(urls.map(function (u) { return fetch(u, { cache: 'reload', credentials: 'same-origin', mode: u.indexOf(location.origin) === 0 ? 'same-origin' : 'no-cors' }).catch(function () { }); }));
  }
  function wipeStorage() {
    try { localStorage.clear(); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    var jobs = [];
    try { if (indexedDB && indexedDB.databases) jobs.push(indexedDB.databases().then(function (dbs) { dbs.forEach(function (d) { if (d && d.name) { try { indexedDB.deleteDatabase(d.name); } catch (e) { } } }); })); } catch (e) { }
    return Promise.all(jobs.map(function (j) { return j.catch(function () { }); }));
  }
  function safePath(p) { return typeof p === 'string' && p.charAt(0) === '/' && p.indexOf('//') !== 0 && !/[\\\s<>"']/.test(p) && p.length <= 200; }
  function diag(cb) {
    var o = {}, cn = navigator.connection, jobs = [];
    o.page = location.pathname; o.vp = window.innerWidth + 'x' + window.innerHeight; o.screen = screen.width + 'x' + screen.height; o.dpr = String(window.devicePixelRatio || 1);
    o.lang = navigator.language || ''; try { o.tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { }
    o.online = navigator.onLine ? 'yes' : 'no';
    if (cn) o.net = ((cn.effectiveType || '') + ' ' + (cn.downlink ? cn.downlink + 'Mbps ' : '') + (cn.rtt ? cn.rtt + 'ms' : '') + (cn.saveData ? ' data saver' : '')).trim();
    if (navigator.hardwareConcurrency) o.cores = String(navigator.hardwareConcurrency);
    if (navigator.deviceMemory) o.mem = String(navigator.deviceMemory);
    o.vis = D.visibilityState; o.idle = Math.round((Date.now() - lastInput) / 1000) + 's'; o.load = Math.round(performance.now() / 1000) + 's';
    try { o.ls = String(localStorage.length); } catch (e) { }
    try { o.pwa = window.matchMedia('(display-mode: standalone)').matches ? 'yes' : 'no'; } catch (e) { }
    o.ua = (navigator.userAgent || '').slice(0, 110);
    try { if (navigator.getBattery) jobs.push(navigator.getBattery().then(function (b) { o.battery = Math.round(b.level * 100) + '%' + (b.charging ? ' charging' : ''); })); } catch (e) { }
    try { if (window.caches && caches.keys) jobs.push(caches.keys().then(function (k) { o.caches = String(k.length); })); } catch (e) { }
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (r) { o.sw = String(r.length); })); } catch (e) { }
    try { if (navigator.storage && navigator.storage.estimate) jobs.push(navigator.storage.estimate().then(function (e) { o.store = Math.round((e.usage || 0) / 1048576) + ' MB of ' + Math.round((e.quota || 0) / 1048576) + ' MB'; })); } catch (e) { }
    Promise.all(jobs.map(function (j) { return j.catch(function () { }); })).then(function () { cb(o); });
  }
  /* remote help (js/rc-member.js): loaded only when an admin asked for it, or when this tab already has a session */
  var RC_JS = 'https://cdn.photozonegraphy.com/js/rc-member.js?v=20261210d';
  function loadRc(cb) {
    if (window.PZGRc) { cb(window.PZGRc); return; }
    var sc = D.querySelector('script[data-pzrc]');
    if (!sc) { sc = D.createElement('script'); sc.src = RC_JS; sc.async = true; sc.setAttribute('data-pzrc', '1'); D.head.appendChild(sc); }
    sc.addEventListener('load', function () { cb(window.PZGRc); });
  }
  try { if (sessionStorage.getItem('pzg_rc') || sessionStorage.getItem('pzg_rc_ask')) loadRc(function () { }); } catch (e) { }
  function run(cmds) {
    var done = [], reloadAfter = false;
    cmds.forEach(function (c) {
      if (c.k === 'notice') { dialog('A message from PhotoZone', c.m || '', [{ t: 'OK', f: function () { var d = D.getElementById('pzPresenceDlg'); if (d) d.remove(); } }]); done.push(c.id); }
      else if (c.k === 'banner') { banner(c.m || ''); done.push(c.id); }
      else if (c.k === 'refresh') { done.push(c.id); reloadAfter = true; }
      else if (c.k === 'hardrefresh') {
        ack([c.id]);
        dropCaches().then(refetchPage).then(function () { location.reload(); });
      }
      else if (c.k === 'clearsite') {
        ack([c.id]);
        dropCaches().then(wipeStorage).then(function () { location.reload(); });
      }
      else if (c.k === 'goto') { done.push(c.id); if (safePath(c.m)) setTimeout(function () { location.href = c.m; }, 400); }
      else if (c.k === 'remote') { done.push(c.id); loadRc(function (r) { if (r) r.request(Number(c.m)); }); }
      else if (c.k === 'diag') { diag(function (o) { ack([c.id], JSON.stringify(o)); }); }
      else done.push(c.id);                                 // a kind this script does not know: confirm so the admin sees it arrived
    });
    ack(done);
    if (reloadAfter) setTimeout(function () { location.reload(); }, 400);
  }

  function ping(force) {
    if (stopped) return;
    var now = Date.now();
    if (!force && now - lastSent < 10000) return;          // never faster than every 10 seconds, whatever the events do
    lastSent = now;
    var body = new URLSearchParams({ s: String(state()), p: location.pathname });
    try {
      fetch(URL_, { method: 'POST', body: body, credentials: 'same-origin', keepalive: true, cache: 'no-store', headers: { 'X-PZ-Ping': '1' } })
        .then(function (r) {
          if (r.status === 401 || r.status === 405 || r.status === 404) { stop(); return null; }
          return r.status === 200 ? r.json() : null;
        })
        .then(function (j) { if (!j) return; if (j.out) forcedOut(j.r, j.m, false); else if (j.c && j.c.length) run(j.c); })
        .catch(function () { });
    } catch (e) { }
  }
  /* active member: every 15 seconds. Tab open but no mouse or keys for 2 minutes: every 45 seconds. After 10 minutes: every 2 minutes. Keeps the server load low. */
  function gap() { var idle = Date.now() - lastInput; return idle > 600000 ? 120000 : (idle > IDLE_AFTER ? 45000 : EVERY); }
  function loop() { clearTimeout(timer); if (stopped) return; timer = setTimeout(function () { if (D.visibilityState === 'visible') ping(false); loop(); }, gap() + Math.floor(Math.random() * 3000)); }
  function stop() { stopped = true; clearTimeout(timer); }

  D.addEventListener('visibilitychange', function () { ping(true); });      // hidden: one last ping with state 0. visible: one right away
  window.addEventListener('pzg:auth-changed', function (e) { if (e.detail && e.detail.loggedIn === false) stop(); });

  ping(true); loop();
})();
