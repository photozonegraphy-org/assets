/* admin_queue_live.js - the moderation queue page asks the server every 3 seconds "who is working".
   - Every number in the strip stays on screen. The server only says which reviewers are working and which photo each has open; this file works out
     the same split (photo ID mod number of working reviewers) and puts a lock on the numbers that belong to somebody else. Hover (or tap) shows who.
   - Mouse, keyboard, scroll and touch count as work. After two minutes without any, the session ends: the photos go back to the others and a window
     with a button appears, listing who is working. The button starts a new session and the page reloads with a fresh share. */
(function () {
  'use strict';
  var C = window.PZQ; if (!C) return;
  var lastAct = Date.now(), ended = false, timer = null, peek = null;
  var S = { live: C.live || [], pins: C.pins || {}, rev: C.rev || [] };
  var $ = function (id) { return document.getElementById(id); };
  var TIER = { max: 'Max', pro: 'Pro', verified: 'Verified', free: 'Free' };
  var nums = $('nums'), els = nums ? Array.prototype.slice.call(nums.querySelectorAll('.qn')) : [];
  var counts = {};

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

  function ownerOf(id) {
    if (!S.live.length) return 0;
    var p = S.pins[id]; if (p) return p;
    return S.live[id % S.live.length];
  }
  function revOf(id) { for (var i = 0; i < S.rev.length; i++) if (S.rev[i].id === id) return S.rev[i]; return null; }
  function ownerText(id) {
    var r = revOf(ownerOf(id));
    return r ? 'Locked. ' + (r.full || r.name) + ' (@' + r.username + '), ' + r.label + ', is reviewing this photo.' : 'Locked. Another reviewer has this photo.';
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  function note(html) { var n = $('queueNote'); if (!n) return; if (!html) { n.className = 'note'; return; } n.innerHTML = html; n.className = 'note show'; }

  /* ---------- locks, previous / next, counters ---------- */
  function apply() {
    counts = {}; var mine = [], cur = -1, lost = false;
    els.forEach(function (el) {
      var id = +el.dataset.id, o = ownerOf(id), isMine = (o === 0 || o === C.selfId);
      counts[o] = (counts[o] || 0) + 1;
      el.classList.toggle('lk', !isMine);
      if (isMine) { el.setAttribute('href', el.dataset.href); el.removeAttribute('aria-disabled'); mine.push(el); }
      else { el.removeAttribute('href'); el.setAttribute('aria-disabled', 'true'); }
      if (id === C.image) { cur = mine.length - 1; if (!isMine) lost = true; }
    });
    var locked = els.length - mine.length;
    var t = $('mineTxt');
    if (t && cur >= 0) t.textContent = 'Yours: ' + (cur + 1) + ' of ' + mine.length + (locked > 0 ? ' · ' + locked + ' with others' : '');
    var pv = $('prevBtn'), nx = $('nextBtn');
    function setNav(b, el) { if (!b) return; if (el) { b.setAttribute('href', el.dataset.href); b.classList.remove('off'); } else { b.removeAttribute('href'); b.classList.add('off'); } }
    if (cur >= 0) { setNav(pv, mine[cur - 1]); setNav(nx, mine[cur + 1]); }
    who();
    return { mine: mine, lost: lost };
  }

  /* ---------- who is on the queue ---------- */
  function who() {
    var box = $('revs'), n = 0;
    if (box) box.innerHTML = '';
    S.rev.forEach(function (r) {
      if (r.state === 'away') return;
      if (r.state === 'active') n++;
      if (!box) return;
      var s = document.createElement('span');
      s.className = 'rev' + (r.state === 'idle' ? ' idle' : '') + (r.you ? ' you' : '');
      s.title = (r.full || r.name) + ' (@' + r.username + ') · ' + r.label + ' · ' + (r.state === 'active' ? 'working' : 'not working');
      var i = document.createElement('i'), m = document.createElement('small');
      i.textContent = (r.name || '?').charAt(0).toUpperCase();
      m.textContent = r.label + ' · ' + (counts[r.id] || 0);
      s.appendChild(i); s.appendChild(document.createTextNode(r.name + ' ')); s.appendChild(m); box.appendChild(s);
    });
    var w = $('whoN'); if (w) w.textContent = Math.max(1, n);
  }
  function whoList() {
    var rows = S.rev.filter(function (r) { return r.state !== 'away'; });
    if (!rows.length) return '<p class="mut">Nobody is working on the queue right now.</p>';
    return '<ul class="wl">' + rows.map(function (r) {
      var c = counts[r.id] || 0;
      return '<li class="' + (r.state === 'idle' ? 'idle' : '') + '"><i></i><span><b>' + esc(r.full || r.name) + '</b> <small>@' + esc(r.username) + '</small><br><em>' + esc(r.label) + ' · ' + (r.state === 'active' ? 'working' : 'not working') + ' · ' + c + ' photo' + (c === 1 ? '' : 's') + (r.you ? ' · you' : '') + '</em></span></li>';
    }).join('') + '</ul>';
  }
  var wb = $('whoBtn');
  if (wb) wb.addEventListener('click', function () {
    if (!window.pzModal) return;
    window.pzModal('<h2>Working on the queue</h2><p class="mut">The waiting photos are shared between these people, so nobody reviews the same photo.</p>' + whoList() + '<div class="macts"><button type="button" class="b b-g" data-x autofocus>Close</button></div>');
  });

  /* ---------- hover and tap on the numbers ---------- */
  var tip = $('tip');
  function showTip(el) {
    if (!tip) return;
    var id = +el.dataset.id, lk = el.classList.contains('lk');
    tip.textContent = lk ? ownerText(id) : '#' + el.dataset.n + ' · @' + el.dataset.u + ' · ' + (TIER[el.dataset.t] || '');
    tip.className = 'tip show' + (lk ? ' lk' : '');
    var b = el.getBoundingClientRect(), w = tip.offsetWidth, x = Math.max(8, Math.min(window.innerWidth - w - 8, b.left + b.width / 2 - w / 2));
    tip.style.left = x + 'px'; tip.style.top = (b.bottom + 8) + 'px';
  }
  function hideTip() { if (tip) tip.className = 'tip'; }
  if (nums) {
    nums.addEventListener('mouseover', function (e) { var el = e.target.closest('.qn'); if (el) showTip(el); });
    nums.addEventListener('mouseout', function (e) { if (e.target.closest('.qn')) hideTip(); });
    nums.addEventListener('click', function (e) {
      var el = e.target.closest('.qn'); if (!el) return;
      if (el.classList.contains('lk')) { e.preventDefault(); if (window.pzToast) window.pzToast(ownerText(+el.dataset.id), 'info'); }
    });
    window.addEventListener('scroll', hideTip, { passive: true });
  }
  C.goto = function (n) {
    var el = null; els.forEach(function (x) { if (+x.dataset.n === n) el = x; });
    if (!el) { if (window.pzToast) window.pzToast('Enter a number from 1 to ' + els.length, 'error'); return; }
    if (el.classList.contains('lk')) { if (window.pzToast) window.pzToast('#' + n + ' is locked. ' + ownerText(+el.dataset.id).replace('Locked. ', ''), 'info'); el.scrollIntoView({ block: 'nearest', inline: 'center' }); return; }
    location.href = el.dataset.href;
  };

  /* ---------- a ping came back ---------- */
  function handle(r) {
    if (!r || !r.ok) return;
    S.rev = r.reviewers || S.rev; S.live = r.live || []; S.pins = r.pins || {};
    var a = apply();
    if (C.image === 0) { if (r.mine > 0) location.reload(); return; }                  // empty page: a photo arrived
    if (a.lost || !r.has_image) {
      var first = a.mine[0] ? a.mine[0].dataset.href : C.base;
      note('This photo moved to another reviewer. <a href="' + first + '">Open your photos</a>');
      setTimeout(function () { if (!ended) location.href = first; }, 1800);
    }
  }

  /* ---------- the session ends when nobody uses the page ---------- */
  function idleWho() {
    var box = $('idleWho'); if (!box) return;
    var others = S.rev.filter(function (r) { return !r.you && r.state !== 'away'; });
    if (!others.length) { box.innerHTML = '<p class="mut">Nobody else is working on the queue right now.</p>'; return; }
    box.innerHTML = '<p class="mut">Working now:</p><ul class="wl">' + others.map(function (r) {
      return '<li class="' + (r.state === 'idle' ? 'idle' : '') + '"><i></i><span><b>' + esc(r.full || r.name) + '</b> <small>@' + esc(r.username) + '</small><br><em>' + esc(r.label) + (r.state === 'idle' ? ' · not working' : '') + '</em></span></li>';
    }).join('') + '</ul>';
  }
  function end() {
    if (ended) return; ended = true; clearInterval(timer);
    var m = $('mo'); if (m && m.classList.contains('on') && window.pzCloseModal) window.pzCloseModal();
    call('ping', false).then(function (r) { if (r && r.ok) { S.rev = r.reviewers || S.rev; } idleWho(); }).catch(function () { idleWho(); });
    idleWho();
    $('idleBox').classList.add('on'); document.body.classList.add('lock');
    var b = $('idleBtn'); if (b) b.focus();
    peek = setInterval(function () { call('ping', false).then(function (r) { if (r && r.ok) { S.rev = r.reviewers || S.rev; idleWho(); } }).catch(function () {}); }, 6000);
  }

  function tick() {
    if (ended) return;
    if (Date.now() - lastAct > C.idleMs) { end(); return; }
    call('ping', true).then(handle).catch(function (e) {
      if (e && e.message === 'auth') { note('You were signed out. <a href="/auth/login">Sign in again</a>'); clearInterval(timer); }
    });
  }

  var btn = $('idleBtn');
  if (btn) btn.addEventListener('click', function () {
    btn.disabled = true; btn.textContent = 'Starting…'; clearInterval(peek);
    call('join', true).then(function () { location.reload(); }).catch(function () { location.reload(); });
  });

  apply(); tick(); timer = setInterval(tick, C.everyMs);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ended) tick(); });
})();
