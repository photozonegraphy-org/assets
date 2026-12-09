/*!
 * presence.js - tells the server that a signed-in member has a PhotoZone page open (see includes/presence.php on the server).
 * Pings every 15 seconds while the tab is visible, once when it is hidden and once when it comes back. Sends only the state and the page path.
 * Stops by itself when nobody is signed in. Safe to load more than once.
 */
(function () {
  'use strict';
  if (window.__pzPresence || !window.fetch) return;
  window.__pzPresence = true;
  var URL_ = '/api/presence.php', EVERY = 15000, IDLE_AFTER = 120000;
  var D = document, lastInput = Date.now(), timer = 0, stopped = false, lastSent = 0;

  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(function (n) {
    window.addEventListener(n, function (e) { if (e.isTrusted !== false) lastInput = Date.now(); }, { passive: true, capture: true });
  });

  function state() { return D.visibilityState !== 'visible' ? 0 : (Date.now() - lastInput > IDLE_AFTER ? 2 : 1); }

  function ping(force) {
    if (stopped) return;
    var now = Date.now();
    if (!force && now - lastSent < 10000) return;          // never faster than every 10 seconds, whatever the events do
    lastSent = now;
    var body = new URLSearchParams({ s: String(state()), p: location.pathname });
    try {
      fetch(URL_, { method: 'POST', body: body, credentials: 'same-origin', keepalive: true, cache: 'no-store', headers: { 'X-PZ-Ping': '1' } })
        .then(function (r) { if (r.status === 401 || r.status === 405 || r.status === 404) stop(); })
        .catch(function () { });
    } catch (e) { }
  }
  function loop() { clearTimeout(timer); if (stopped) return; timer = setTimeout(function () { if (D.visibilityState === 'visible') ping(false); loop(); }, EVERY + Math.floor(Math.random() * 3000)); }
  function stop() { stopped = true; clearTimeout(timer); }

  D.addEventListener('visibilitychange', function () { ping(true); });      // hidden: one last ping with state 0. visible: one right away
  window.addEventListener('pzg:auth-changed', function (e) { if (e.detail && e.detail.loggedIn === false) stop(); });

  ping(true); loop();
})();
