/*!
 * rc-call.js - voice and video calls inside Remote help (api/rc.php, includes/remote_control.php).
 * Used in two places: the call window a member opens (rc-call.php) and the admin's Remote help window (admin_rc.js).
 * Both sides must say yes. The sound and picture go straight from one browser to the other, encrypted (WebRTC). The server only passes the
 * small set-up messages and hands out short-lived relay passwords (Cloudflare Realtime TURN). All traffic goes through the relay, so the two
 * sides never see each other's network address. Nothing is recorded or stored.
 */
(function () {
  'use strict';
  if (window.PZRCCall) return;
  var D = document;
  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  function el(tag, css, txt) { var n = D.createElement(tag); if (css) n.style.cssText = css; if (txt != null) n.textContent = txt; return n; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function Call(o) {
    this.o = o; this.role = o.role; this.kind = o.kind === 'video' ? 'video' : 'voice';
    this.A = o.role === 'a' ? { poll: 'acpoll', sig: 'asig', ice: 'aice', end: 'acend' } : { poll: 'mcpoll', sig: 'msig', ice: 'mice', end: 'mcend' };
    this.since = 0; this.alive = true; this.started = false; this.connected = false; this.fails = 0; this.pc = null; this.local = null; this.remote = null;
    this.queue = []; this.chain = Promise.resolve(); this.setupP = null; this.t0 = 0; this.tick = 0; this.dropT = 0;
    this.ui = this.buildUi();
  }
  var P = Call.prototype;

  /* ------------------------------------------------------------ screen */
  P.buildUi = function () {
    var me = this, float = this.o.float === true, root = el('div', float
      ? 'position:fixed;right:14px;bottom:14px;width:330px;max-width:calc(100vw - 28px);z-index:2147483000;background:#14181c;color:#e8ecef;border:1px solid #2a3037;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);overflow:hidden;font:14px/1.45 ' + FONT
      : 'position:fixed;inset:0;background:#101316;color:#e8ecef;display:flex;flex-direction:column;font:15px/1.5 ' + FONT);
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Call');
    var head = el('div', 'padding:10px 14px;border-bottom:1px solid #2a3037;display:flex;align-items:center;gap:8px');
    var title = el('b', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', this.o.title || 'Call');
    var timer = el('span', 'font-variant-numeric:tabular-nums;opacity:.8', '');
    head.appendChild(title); head.appendChild(timer);
    var stage = el('div', 'position:relative;background:#0b0d0f;display:flex;align-items:center;justify-content:center;' + (float ? 'height:200px' : 'flex:1;min-height:0'));
    var rv = el('video', 'width:100%;height:100%;object-fit:cover;background:#0b0d0f;display:none'); rv.autoplay = true; rv.playsInline = true; rv.setAttribute('playsinline', '');
    var ra = el('audio'); ra.autoplay = true;
    var av = el('div', 'width:84px;height:84px;border-radius:50%;background:#2a3037;display:flex;align-items:center;justify-content:center;font-size:30px;color:#cfd6dc', (this.o.initial || '?').slice(0, 1).toUpperCase());
    var lv = el('video', 'position:absolute;right:10px;bottom:10px;width:' + (float ? '84px' : '112px') + ';border-radius:8px;border:1px solid #3a424a;background:#000;transform:scaleX(-1);display:none'); lv.muted = true; lv.autoplay = true; lv.playsInline = true; lv.setAttribute('playsinline', '');
    var play = el('button', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;font:inherit;padding:10px 16px;border-radius:8px;border:0;background:#fff;color:#14181d;cursor:pointer', 'Tap to hear');
    play.type = 'button';
    stage.appendChild(rv); stage.appendChild(ra); stage.appendChild(av); stage.appendChild(lv); stage.appendChild(play);
    var status = el('div', 'padding:10px 14px;color:#cfd6dc;min-height:22px', '');
    var note = el('div', 'padding:0 14px 10px;font-size:12.5px;color:#8b949c', 'Not recorded. Only you and ' + (this.role === 'a' ? 'the member' : 'Support') + ' can hear' + (this.kind === 'video' ? ' and see' : '') + ' this call. It uses a private, encrypted connection.');
    var bar = el('div', 'display:flex;gap:8px;justify-content:center;padding:10px 14px 14px;flex-wrap:wrap');
    function b(txt, css) { var x = el('button', 'font:inherit;font-size:14px;padding:9px 14px;min-height:42px;border-radius:8px;cursor:pointer;border:1px solid #3a424a;background:#1c2126;color:#e8ecef;' + (css || ''), txt); x.type = 'button'; return x; }
    var mute = b('Mute'), cam = b('Camera off'), end = b('Hang up', 'background:#c4382c;border-color:#c4382c;color:#fff;font-weight:600');
    if (this.kind !== 'video') cam.style.display = 'none';
    bar.appendChild(mute); bar.appendChild(cam); bar.appendChild(end);
    root.appendChild(head); root.appendChild(stage); root.appendChild(status); root.appendChild(note); root.appendChild(bar);
    (this.o.parent || D.body).appendChild(root);
    mute.onclick = function () { me.toggle('audio', mute, 'Mute', 'Unmute'); };
    cam.onclick = function () { me.toggle('video', cam, 'Camera off', 'Camera on'); };
    end.onclick = function () { me.hangup(true); };
    play.onclick = function () { play.style.display = 'none'; try { rv.play(); ra.play(); } catch (x) { } };
    return { root: root, timer: timer, status: status, rv: rv, ra: ra, lv: lv, av: av, play: play, bar: bar, cam: cam, mute: mute, end: end, note: note, title: title };
  };
  P.say = function (t, bad) { this.ui.status.textContent = t; this.ui.status.style.color = bad ? '#ff9b8f' : '#cfd6dc'; };
  P.toggle = function (type, btn, on, off) {
    if (!this.local) return; var ts = type === 'audio' ? this.local.getAudioTracks() : this.local.getVideoTracks(); if (!ts.length) return;
    var next = !ts[0].enabled; ts.forEach(function (t) { t.enabled = next; }); btn.textContent = next ? on : off;
    if (type === 'video') this.ui.lv.style.opacity = next ? '1' : '.25';
  };

  /* ------------------------------------------------------------ talking to the server */
  P.call = function (a, body) { return this.o.api(a, body || {}); };
  P.send = function (obj) { return this.call(this.A.sig, { d: JSON.stringify(obj) }); };

  /* ------------------------------------------------------------ start */
  P.media = function () {
    var me = this;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) return Promise.reject(new Error('This browser cannot make calls. Please use a recent Chrome, Edge, Firefox or Safari.'));
    if (!window.isSecureContext) return Promise.reject(new Error('Calls need a secure (https) page.'));
    me.say('Your browser will ask to use your microphone' + (me.kind === 'video' ? ' and camera' : '') + '. Please choose Allow.');
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: me.kind === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false }).then(function (st) {
      me.local = st;
      if (me.kind === 'video') { me.ui.lv.srcObject = st; me.ui.lv.style.display = 'block'; }
      return st;
    }, function (err) {
      var n = err && err.name; throw new Error(n === 'NotAllowedError' || n === 'SecurityError' ? 'The microphone' + (me.kind === 'video' ? ' or camera' : '') + ' was not allowed, so the call did not start.' : n === 'NotFoundError' ? 'No microphone' + (me.kind === 'video' ? ' or camera' : '') + ' was found.' : 'Could not use the microphone' + (me.kind === 'video' ? ' or camera' : '') + '.');
    });
  };
  /** Admin: ask the member, then wait. */
  P.startAdmin = function () {
    var me = this;
    return me.media().then(function () { return me.call('acall', { k: me.kind }); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'Could not start the call.');
      me.started = true; me.say('Calling the member. They must accept first (up to 60 seconds).'); me.loop();
    }).catch(function (e) { me.finish(e.message || 'Could not start the call.', true); });
  };
  /** Member: the window was opened after a click on Allow. The browser asks for the microphone, then the answer goes to Support. */
  P.startMember = function () {
    var me = this;
    return me.media().then(function () { return me.call('mcans', { ok: 1, k: me.kind }); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'The call is no longer waiting.');
      me.kind = j.ck === 'video' ? 'video' : 'voice'; me.started = true; me.say('Connecting...');
      me.setupP = me.makePc(); me.setupP.catch(function () { }); me.loop();
    }).catch(function (e) {
      if (!me.started) me.call('mcans', { ok: 0 }).catch(function () { });
      me.finish(e.message || 'Could not start the call.', true);
    });
  };

  P.makePc = function () {
    var me = this;
    return me.call(me.A.ice).then(function (j) {
      if (!j || !j.ok || !j.ice) throw new Error((j && j.error) || 'Could not set up the call connection.');
      var pc = new RTCPeerConnection({ iceServers: j.ice, iceTransportPolicy: 'relay', bundlePolicy: 'max-bundle' });
      me.pc = pc;
      me.local.getTracks().forEach(function (t) { pc.addTrack(t, me.local); });
      pc.ontrack = function (e) {
        var s = (e.streams && e.streams[0]) || me.remote || new MediaStream(); if (!e.streams || !e.streams[0]) s.addTrack(e.track);
        me.remote = s;
        if (me.kind === 'video') { me.ui.rv.srcObject = s; me.ui.rv.style.display = 'block'; me.ui.av.style.display = 'none'; var p = me.ui.rv.play(); if (p && p.catch) p.catch(function () { me.ui.play.style.display = 'block'; }); }
        else { me.ui.ra.srcObject = s; var q = me.ui.ra.play(); if (q && q.catch) q.catch(function () { me.ui.play.style.display = 'block'; }); }
      };
      pc.onicecandidate = function (e) { if (e.candidate) me.send({ c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
      pc.onconnectionstatechange = function () {
        var s = pc.connectionState;
        if (s === 'connected') { clearTimeout(me.dropT); if (!me.connected) { me.connected = true; me.t0 = Date.now(); me.say('Connected'); me.tick = setInterval(function () { var sec = Math.floor((Date.now() - me.t0) / 1000); me.ui.timer.textContent = pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }, 1000); } else me.say('Connected'); }
        else if (s === 'disconnected') { me.say('Connection is weak. Trying to keep the call...', true); clearTimeout(me.dropT); me.dropT = setTimeout(function () { if (me.pc && me.pc.connectionState !== 'connected') me.finish('The connection was lost.', true); }, 10000); }
        else if (s === 'failed') me.finish('The call could not connect. Please try again.', true);
      };
      return pc;
    }).catch(function (e) { me.finish(e.message || 'Could not set up the call connection.', true); throw e; });
  };

  /* ------------------------------------------------------------ messages from the other side */
  P.handle = function (r) {
    var me = this;
    if (r.kind === 'acc') {
      if (me.role !== 'a' || me.pc || me.setupP) return;
      me.kind = r.data === 'video' ? 'video' : 'voice';
      if (me.kind !== 'video' && me.local) { me.local.getVideoTracks().forEach(function (t) { t.stop(); me.local.removeTrack(t); }); me.ui.lv.style.display = 'none'; me.ui.cam.style.display = 'none'; }
      me.say('The member accepted. Connecting...');
      me.setupP = me.makePc().then(function (pc) { return pc.createOffer().then(function (of) { return pc.setLocalDescription(of); }).then(function () { return me.send({ t: 'o', sdp: pc.localDescription.sdp }); }); });
      me.setupP.catch(function () { });
      return;
    }
    if (r.kind === 'dec') { me.finish('The member declined the call.', false); return; }
    if (r.kind === 'end') { me.finish(r.data === 'missed' ? 'The call was not answered.' : r.data === 'admin' ? 'Support ended the call.' : r.data === 'member' ? 'The member ended the call.' : 'The call ended.', false); return; }
    if (r.kind !== 'sig') return;
    var m; try { m = JSON.parse(r.data); } catch (x) { return; }
    var go = function () {
      var pc = me.pc; if (!pc || !me.alive) return;
      if (m.t === 'o' && me.role === 'm') {
        return pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp || '') }).then(function () { return pc.createAnswer(); }).then(function (an) { return pc.setLocalDescription(an); })
          .then(function () { return me.send({ t: 'a', sdp: pc.localDescription.sdp }); }).then(function () { return me.flush(); });
      }
      if (m.t === 'a' && me.role === 'a') { return pc.setRemoteDescription({ type: 'answer', sdp: String(m.sdp || '') }).then(function () { return me.flush(); }); }
      if (m.c) { if (pc.remoteDescription) return pc.addIceCandidate(m.c).catch(function () { }); me.queue.push(m.c); }
    };
    // messages are handled one after another, and only after our own connection object exists
    me.chain = me.chain.then(function () { return me.setupP; }).then(go).catch(function () { });
  };
  P.flush = function () { var me = this, q = me.queue; me.queue = []; return Promise.all(q.map(function (c) { return me.pc.addIceCandidate(c).catch(function () { }); })); };

  P.loop = function () {
    var me = this; if (!me.alive) return;
    me.call(me.A.poll, { since: me.since, wait: me.connected ? 0 : 1 }).then(function (j) {
      if (!me.alive) return;
      if (!j || (!j.ok && !j.st)) { me.fails++; if (me.fails > 10) { me.finish('The connection to the server was lost.', true); return; } }
      else {
        me.fails = 0;
        (j.sig || []).forEach(function (r) { me.since = Math.max(me.since, +r.id || 0); me.handle(r); });
        if (!me.alive) return;
        if (j.st && j.st !== 'active') { me.finish('The remote help session ended.', false); return; }
        if (me.started && j.cs === '') { me.finish('The call ended.', false); return; }
      }
      setTimeout(function () { me.loop(); }, me.connected ? 3000 : 60);
    }).catch(function () { me.fails++; if (me.fails > 10) me.finish('The connection to the server was lost.', true); else setTimeout(function () { me.loop(); }, 1500); });
  };

  /* ------------------------------------------------------------ end */
  P.hangup = function (tell) {
    if (!this.alive) return;
    if (tell) { try { this.call(this.A.end); } catch (x) { } }
    this.finish('You ended the call.', false, true);
  };
  P.finish = function (msg, bad, quiet) {
    if (!this.alive) return; this.alive = false;
    if (bad && this.started) { try { this.call(this.A.end); } catch (x) { } }      // a call that failed on this side is closed on the other side too
    clearInterval(this.tick); clearTimeout(this.dropT);
    try { if (this.local) this.local.getTracks().forEach(function (t) { t.stop(); }); } catch (x) { }
    try { if (this.pc) this.pc.close(); } catch (x) { }
    try { this.ui.rv.srcObject = null; this.ui.ra.srcObject = null; this.ui.lv.srcObject = null; } catch (x) { }
    this.ui.bar.style.display = 'none'; this.ui.play.style.display = 'none'; this.ui.lv.style.display = 'none';
    this.say(msg, bad); this.ui.note.textContent = '';
    var me = this; if (me.o.onEnd) setTimeout(function () { me.o.onEnd(msg); }, bad ? 4500 : 2500);
  };

  window.PZRCCall = {
    /** Admin: o = { api(action, body), kind: 'voice'|'video', title, initial, onEnd } */
    admin: function (o) { o.role = 'a'; o.float = true; var c = new Call(o); c.startAdmin(); return c; },
    /** Member window (rc-call.php) */
    member: function (o) { o.role = 'm'; o.float = false; var c = new Call(o); c.startMember(); return c; },
    supported: function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection); }
  };

  /* ------------------------------------------------------------ the member's call window */
  var box = D.getElementById('pzcall');
  if (box) {
    D.documentElement.style.cssText = 'background:#101316'; D.body.style.cssText = 'margin:0;background:#101316';
    var sid = parseInt(box.getAttribute('data-s'), 10) || 0, kind = box.getAttribute('data-k') === 'video' ? 'video' : 'voice', who = box.getAttribute('data-who') || 'Support';
    var apiM = function (a, body) {
      body = body || {}; body.a = a; body.s = sid;
      return fetch('/api/rc.php', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-PZ-RC': '1' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); });
    };
    if (box.getAttribute('data-ok') !== '1') {
      box.appendChild(el('div', 'font:15px/1.5 ' + FONT + ';color:#e8ecef;padding:28px 20px;text-align:center', 'This call is no longer waiting. You can close this window.'));
      var x = el('button', 'display:block;margin:12px auto;font:inherit;padding:9px 16px;border-radius:8px;border:1px solid #3a424a;background:#1c2126;color:#e8ecef;cursor:pointer', 'Close window'); x.type = 'button'; x.onclick = function () { window.close(); }; box.appendChild(x);
    } else {
      var c = window.PZRCCall.member({ api: apiM, kind: kind, title: 'Call with ' + who + ' (Support)', initial: who, onEnd: function () { window.close(); } });
      window.addEventListener('pagehide', function () { if (c.alive) c.hangup(true); });
    }
  }
})();
