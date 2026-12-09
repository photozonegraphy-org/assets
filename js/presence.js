/*!
 * presence.js - tells the server that a signed-in member has a PhotoZone page open (includes/presence.php) and carries out what an admin
 * asked for (includes/live_commands.php): sign-out, blocked account, a notice, a page refresh.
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
    try {
      var st = D.createElement('style'); st.textContent = '.pzg-nudge-overlay{display:none!important}'; D.head.appendChild(st);
      [].forEach.call(D.querySelectorAll('.pzg-nudge-overlay'), function (n) { n.remove(); });
    } catch (e) { }
    var blocked = reason === 'block';
    var text = msg || (blocked ? 'Your account has been blocked. If you think this is a mistake, write to ' + SUPPORT + '.' : 'An administrator signed you out of this account. Please sign in again to continue.');
    var reload = function () { location.reload(); };
    dialog(blocked ? 'Your account is blocked' : 'You were signed out', text,
      blocked ? [{ t: 'Close', f: reload }] : [{ t: 'Continue as a guest', f: reload }, { t: 'Sign in', f: function () { location.href = '/auth/login'; } }]);
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key !== 'pz_forced_out' || !ev.newValue) return;
    try { var o = JSON.parse(ev.newValue); if (Date.now() - o.t < 60000) forcedOut(o.r, o.m, true); } catch (e) { }
  });

  /* ---- other actions */
  function ack(ids) {
    if (!ids.length) return;
    try { fetch(URL_, { method: 'POST', body: new URLSearchParams({ ack: '1', ids: ids.join(',') }), credentials: 'same-origin', keepalive: true, headers: { 'X-PZ-Ping': '1' } }).catch(function () { }); } catch (e) { }
  }
  function run(cmds) {
    var done = [], reloadAfter = false;
    cmds.forEach(function (c) {
      if (c.k === 'notice') { dialog('A message from PhotoZone', c.m || '', [{ t: 'OK', f: function () { var d = D.getElementById('pzPresenceDlg'); if (d) d.remove(); } }]); done.push(c.id); }
      else if (c.k === 'refresh') { done.push(c.id); reloadAfter = true; }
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
