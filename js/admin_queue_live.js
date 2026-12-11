/* admin_queue_live.js - the moderation queue page asks the server every 3 seconds "who is working, which photos are mine".
   - Mouse, keyboard, scroll and touch count as work. After two minutes without any, the session ends: the photos go back to the other reviewers and a
     button appears. Pressing it starts a new session and the page reloads with a fresh share.
   - When a reviewer joins, leaves or goes idle, the next ping shows the new split here. The page never reloads while someone is typing. */
(function () {
  'use strict';
  var C = window.PZQ; if (!C) return;
  var lastAct = Date.now(), ended = false, sig = null, timer = null, mine = C.mine, failed = 0;
  var $ = function (id) { return document.getElementById(id); };
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'scroll', 'click'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true, capture: true });
  });

  function call(a, active) {
    return fetch('/admin_queue_ping.php', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-PZ-Ping': '1' },
      body: JSON.stringify({ a: a, t: C.token, lane: C.lane, image: C.image || 0, active: active ? 1 : 0 })
    }).then(function (r) { if (r.status === 401 || r.status === 403) { throw new Error('auth'); } return r.json(); });
  }

  function who(list) {
    var box = $('revs'); if (!box) return;
    box.innerHTML = '';
    list.forEach(function (r) {
      if (r.state === 'away') return;
      var s = document.createElement('span');
      s.className = 'rev' + (r.state === 'idle' ? ' idle' : '') + (r.you ? ' you' : '');
      s.title = r.name + ' · ' + r.label + ' · ' + (r.state === 'active' ? 'working' : 'not working') + ' · ' + r.count + ' photo' + (r.count === 1 ? '' : 's');
      var i = document.createElement('i'), t = document.createTextNode(r.name + ' '), m = document.createElement('small');
      m.textContent = r.label + ' · ' + r.count; s.appendChild(i); s.appendChild(t); s.appendChild(m); box.appendChild(s);
    });
  }

  function note(html) { var n = $('queueNote'); if (!n) return; if (!html) { n.className = 'queue-note'; return; } n.innerHTML = html; n.className = 'queue-note show'; }

  function handle(r) {
    if (!r || !r.ok) return;
    who(r.reviewers || []);
    var m = $('mineN'), l = $('lockN');
    if (m) m.textContent = r.mine;
    if (l) l.textContent = r.locked > 0 ? r.locked + ' with others' : '';
    if (sig === null) sig = r.sig;
    if (C.image === 0) { if (r.mine > 0) location.reload(); return; }        // empty page: a photo arrived
    if (r.sig !== sig) {
      sig = r.sig;
      if (!r.has_image) { note('This photo moved to another reviewer. <a href="' + C.base + '?index=0">Open your photos</a>'); setTimeout(function () { location.href = C.base + '?index=0'; }, 1800); return; }
      note('The queue was shared again because a reviewer joined or left. You now have ' + r.mine + ' photo' + (r.mine === 1 ? '' : 's') + '. <a href="' + location.pathname + location.search + '">Refresh the numbers</a>');
    }
  }

  function end() {
    if (ended) return; ended = true; clearInterval(timer);
    call('ping', false).catch(function () {});
    $('idleBox').classList.add('show'); var b = $('idleBtn'); if (b) b.focus();
  }

  function tick() {
    if (ended) return;
    if (Date.now() - lastAct > C.idleMs) { end(); return; }
    call('ping', true).then(function (r) { failed = 0; handle(r); }).catch(function (e) {
      failed++;
      if (e && e.message === 'auth') { note('You were signed out. <a href="/auth/login">Sign in again</a>'); clearInterval(timer); }
    });
  }

  var btn = $('idleBtn');
  if (btn) btn.addEventListener('click', function () {
    btn.disabled = true; btn.textContent = 'Starting…';
    call('join', true).then(function () { location.reload(); }).catch(function () { location.reload(); });
  });

  tick(); timer = setInterval(tick, C.everyMs);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ended) tick(); });
})();
