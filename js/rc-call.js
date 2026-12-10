/*!
 * rc-call.js - voice, video and screen sharing inside Remote help (api/rc.php, includes/remote_control.php).
 * Used in two places: the call window a member opens (rc-call.php) and the admin's Remote help window (admin_rc.js).
 * Both sides must say yes: to the call, to switching from voice to video, and to a screen share. Sound and picture go straight from one browser
 * to the other, encrypted (WebRTC), always through the Cloudflare Realtime TURN relay, so neither side sees the other's network address.
 * The server only passes the small set-up messages and the call log. Nothing is recorded or stored.
 * Small control messages (mute state, requests, hang up) travel on a data channel inside the same encrypted connection.
 */
(function () {
  'use strict';
  if (window.PZRCCall) return;
  var D = document;
  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  var CAN_SCREEN = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !MOBILE;
  function el(tag, css, txt) { var n = D.createElement(tag); if (css) n.style.cssText = css; if (txt != null) n.textContent = txt; return n; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }

  function Call(o) {
    this.o = o; this.role = o.role; this.kind = o.kind === 'video' ? 'video' : 'voice'; this.mode = this.kind;
    this.A = o.role === 'a' ? { poll: 'acpoll', sig: 'asig', ice: 'aice', end: 'acend', note: 'acnote' } : { poll: 'mcpoll', sig: 'msig', ice: 'mice', end: 'mcend', note: 'mcnote' };
    this.since = 0; this.alive = true; this.started = false; this.connected = false; this.fails = 0; this.pc = null; this.local = null; this.dc = null;
    this.aT = null; this.cT = null; this.sT = null; this.tr = {}; this.peer = { mic: 1, cam: 0, scr: 0 };
    this.queue = []; this.chain = Promise.resolve(); this.setupP = null; this.t0 = 0; this.tick = 0; this.dropT = 0;
    this.pendV = false; this.pendS = false; this.min = false; this.big = false; this.pip = null; this.pos = null; this.meterT = 0; this.ac = null; this.askOpen = false;
    this.ui = this.buildUi(); this.frame();
  }
  var P = Call.prototype;
  P.other = function () { return this.role === 'a' ? 'The member' : 'Support'; };

  /* ------------------------------------------------------------ screen */
  P.buildUi = function () {
    var me = this, full = this.o.float !== true, root = el('div');
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Call');
    var head = el('div', 'padding:8px 10px 8px 14px;border-bottom:1px solid #2a3037;display:flex;align-items:center;gap:6px;flex:none;' + (full ? '' : 'cursor:move;touch-action:none;user-select:none'));
    var title = el('b', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px', this.o.title || 'Call');
    var timer = el('span', 'font-variant-numeric:tabular-nums;opacity:.8;font-size:13px', '');
    function hb(txt, tip) { var x = el('button', 'font:inherit;font-size:12px;padding:4px 8px;min-height:28px;border-radius:6px;cursor:pointer;border:1px solid #3a424a;background:#1c2126;color:#cfd6dc', txt); x.type = 'button'; x.title = tip; return x; }
    var popB = hb('Pop out', 'Move the call into its own small window that stays on top'), sizeB = hb('Larger', 'Make the call window larger or smaller'), minB = hb('Minimise', 'Shrink the call to a small bar');
    head.appendChild(title); head.appendChild(timer);
    if (!full) { head.appendChild(popB); head.appendChild(sizeB); head.appendChild(minB); }
    var stage = el('div');
    var rs = el('video', 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;display:none'); rs.autoplay = true; rs.muted = true; rs.playsInline = true; rs.setAttribute('playsinline', '');
    var rv = el('video', 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0b0d0f;display:none'); rv.autoplay = true; rv.muted = true; rv.playsInline = true; rv.setAttribute('playsinline', '');
    var ra = el('audio'); ra.autoplay = true;
    var av = el('div', 'width:72px;height:72px;border-radius:50%;background:#2a3037;display:flex;align-items:center;justify-content:center;font-size:28px;color:#cfd6dc', (this.o.initial || '?').slice(0, 1).toUpperCase());
    var lv = el('video', 'position:absolute;right:8px;bottom:8px;width:' + (full ? '112px' : '76px') + ';border-radius:8px;border:1px solid #3a424a;background:#000;transform:scaleX(-1);display:none;z-index:2'); lv.muted = true; lv.autoplay = true; lv.playsInline = true; lv.setAttribute('playsinline', '');
    var lab = el('div', 'position:absolute;left:8px;top:8px;right:8px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;pointer-events:none;z-index:3');
    var play = el('button', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;font:inherit;padding:10px 16px;border-radius:8px;border:0;background:#fff;color:#14181d;cursor:pointer;z-index:4', 'Tap to hear'); play.type = 'button';
    [rs, rv, ra, av, lv, lab, play].forEach(function (x) { stage.appendChild(x); });
    var meter = el('div', 'height:3px;background:#1c2126;flex:none'), meterBar = el('div', 'height:3px;width:0;background:#3fb68b;transition:width .12s'); meter.appendChild(meterBar);
    var status = el('div', 'padding:8px 14px 0;color:#cfd6dc;min-height:20px;font-size:14px;flex:none', '');
    var warn = el('div', 'padding:4px 14px 0;color:#e0a43a;font-size:13px;display:none;flex:none', '');
    var ask = el('div', 'margin:8px 12px 0;padding:10px 12px;border:1px solid #3a424a;border-radius:8px;background:#1c2126;display:none;flex:none');
    var note = el('div', 'padding:6px 14px 0;font-size:12px;color:#8b949c;flex:none', 'Not recorded. Only you and ' + (this.role === 'a' ? 'the member' : 'Support') + ' can hear' + (this.kind === 'video' ? ' and see' : '') + ' this call. It uses a private, encrypted connection.');
    var bar = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(' + (full ? '128px' : '92px') + ',1fr));gap:8px;padding:10px 12px 12px;flex:none');
    function b(txt, css) { var x = el('button', 'font:inherit;font-size:14px;padding:8px 10px;min-height:' + (full ? '46px' : '38px') + ';border-radius:8px;cursor:pointer;border:1px solid #3a424a;background:#1c2126;color:#e8ecef;' + (css || ''), txt); x.type = 'button'; return x; }
    var mute = b('Mute'), cam = b('Camera off'), vmode = b(this.kind === 'video' ? 'Switch to voice' : 'Switch to video'), share = b('Share screen'), end = b('Hang up', 'background:#c4382c;border-color:#c4382c;color:#fff;font-weight:600');
    if (!CAN_SCREEN) share.style.display = 'none';
    bar.appendChild(mute); bar.appendChild(cam); bar.appendChild(vmode); bar.appendChild(share); bar.appendChild(end);
    [head, stage, meter, status, warn, ask, note, bar].forEach(function (x) { root.appendChild(x); });
    (this.o.parent || D.body).appendChild(root);
    mute.onclick = function () { me.kick(); me.onMute(); };
    cam.onclick = function () { me.kick(); me.onCam(); };
    vmode.onclick = function () { me.kick(); me.onVmode(); };
    share.onclick = function () { me.kick(); me.onShare(); };
    end.onclick = function () { me.hangup(true); };
    play.onclick = function () { play.style.display = 'none'; me.kick(); };
    popB.onclick = function () { me.popOut(); };
    sizeB.onclick = function () { me.big = !me.big; sizeB.textContent = me.big ? 'Smaller' : 'Larger'; me.frame(); };
    minB.onclick = function () { me.min = !me.min; minB.textContent = me.min ? 'Open' : 'Minimise'; me.frame(); };
    if (!full) this.drag(head);
    return { root: root, head: head, timer: timer, stage: stage, status: status, warn: warn, ask: ask, note: note, rs: rs, rv: rv, ra: ra, lv: lv, av: av, lab: lab, play: play, bar: bar, cam: cam, mute: mute, vmode: vmode, share: share, end: end, title: title, popB: popB, sizeB: sizeB, minB: minB, meterBar: meterBar, meter: meter };
  };
  /** Lays the window out: the member's window fills its own popup; the admin's is a small panel that can be moved, shrunk or popped out. */
  P.frame = function () {
    var u = this.ui, r = u.root, full = this.o.float !== true, inPip = !!this.pip, min = this.min && !full && !inPip, vid = this.mode === 'video' || this.peer.cam || this.peer.scr || !!this.cT;
    if (full) r.style.cssText = 'position:fixed;left:0;top:0;right:0;height:100vh;height:100dvh;background:#101316;color:#e8ecef;display:flex;flex-direction:column;font:15px/1.5 ' + FONT + ';padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box;overflow:auto';
    else if (inPip) r.style.cssText = 'position:fixed;inset:0;background:#14181c;color:#e8ecef;display:flex;flex-direction:column;font:14px/1.45 ' + FONT + ';overflow:auto';
    else {
      var w = min ? 250 : (this.big ? 440 : 300), x = this.pos ? this.pos.x : 12, y = this.pos ? this.pos.y : Math.max(8, innerHeight - 330);
      r.style.cssText = 'position:fixed;z-index:2147483000;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:auto;background:#14181c;color:#e8ecef;border:1px solid #2a3037;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);display:flex;flex-direction:column;font:14px/1.45 ' + FONT;
    }
    var sh = full ? 'flex:1 1 auto;min-height:170px;' : 'flex:none;height:' + (inPip ? (vid ? 190 : 80) : this.peer.scr ? (this.big ? 270 : 170) : vid ? (this.big ? 240 : 150) : (this.big ? 110 : 84)) + 'px;';
    u.stage.style.cssText = 'position:relative;background:#0b0d0f;display:' + (min ? 'none' : 'flex') + ';align-items:center;justify-content:center;overflow:hidden;' + sh;
    u.meter.style.display = u.status.style.display = u.note.style.display = min ? 'none' : '';
    u.popB.style.display = (!full && !inPip && (window.documentPictureInPicture || (document.pictureInPictureEnabled && this.peer.cam))) ? '' : 'none';
    u.sizeB.style.display = (full || inPip) ? 'none' : ''; u.minB.style.display = (full || inPip) ? 'none' : '';
    u.cam.style.display = this.mode === 'video' ? '' : 'none';
    u.share.style.display = CAN_SCREEN && !min ? '' : 'none'; u.vmode.style.display = min ? 'none' : '';
    if (!full && !inPip) this.clamp();
  };
  P.clamp = function () {
    var r = this.ui.root, x = this.pos ? this.pos.x : r.offsetLeft, y = this.pos ? this.pos.y : r.offsetTop, w = r.offsetWidth, h = r.offsetHeight;
    x = Math.min(Math.max(8, x), Math.max(8, innerWidth - w - 8)); y = Math.min(Math.max(8, y), Math.max(8, innerHeight - h - 8));
    this.pos = { x: x, y: y }; r.style.left = x + 'px'; r.style.top = y + 'px';
  };
  P.drag = function (head) {
    var me = this, sx = 0, sy = 0, ox = 0, oy = 0, on = false;
    var saved = ls('pzrc_callpos'); if (saved) { try { var p = JSON.parse(saved); if (p && isFinite(p.x) && isFinite(p.y)) this.pos = { x: +p.x, y: +p.y }; } catch (e) { } }
    head.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('button')) return; on = true; sx = e.clientX; sy = e.clientY; ox = me.pos ? me.pos.x : me.ui.root.offsetLeft; oy = me.pos ? me.pos.y : me.ui.root.offsetTop; try { head.setPointerCapture(e.pointerId); } catch (x) { } });
    head.addEventListener('pointermove', function (e) { if (!on) return; me.pos = { x: ox + e.clientX - sx, y: oy + e.clientY - sy }; me.clamp(); });
    function up() { if (!on) return; on = false; if (me.pos) ls('pzrc_callpos', JSON.stringify(me.pos)); }
    head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    window.addEventListener('resize', function () { if (me.alive && !me.pip) me.clamp(); });
  };
  /** A separate small window that stays on top of everything (Chrome and Edge). Falls back to the picture-in-picture video. */
  P.popOut = function () {
    var me = this;
    if (window.documentPictureInPicture && window.documentPictureInPicture.requestWindow) {
      window.documentPictureInPicture.requestWindow({ width: 340, height: me.mode === 'video' ? 460 : 330 }).then(function (w) {
        me.pip = w; w.document.body.style.cssText = 'margin:0;background:#14181c'; w.document.body.appendChild(me.ui.root); me.frame();
        w.addEventListener('pagehide', function () { me.pip = null; if (me.alive) { D.body.appendChild(me.ui.root); me.frame(); } });
      }).catch(function () { me.say('Your browser did not open the small window.', true); });
    } else if (me.ui.rv.requestPictureInPicture) { try { me.ui.rv.requestPictureInPicture().catch(function () { }); } catch (e) { } }
  };
  P.say = function (t, bad) { this.ui.status.textContent = t; this.ui.status.style.color = bad ? '#ff9b8f' : '#cfd6dc'; };
  P.warnTxt = function (t) { this.ui.warn.textContent = t || ''; this.ui.warn.style.display = t ? '' : 'none'; };
  /** Browsers only play sound after a tap; any button press in the call also starts the sound. */
  P.kick = function () {
    var u = this.ui; [u.ra, u.rv, u.rs].forEach(function (m) { try { var p = m.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } });
    if (this.ac && this.ac.state === 'suspended') { try { this.ac.resume(); } catch (e) { } }
  };
  /** What the other side currently shows and the small labels on the picture. */
  P.paint = function () {
    var u = this.ui, p = this.peer, tags = [];
    u.rs.style.display = p.scr ? 'block' : 'none';
    if (p.cam) u.rv.style.cssText = p.scr ? 'position:absolute;left:8px;bottom:8px;width:30%;max-width:130px;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:8px;border:1px solid #3a424a;background:#0b0d0f;z-index:2;display:block' : 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0b0d0f;display:block';
    else u.rv.style.display = 'none';
    u.av.style.display = (p.cam || p.scr) ? 'none' : 'flex';
    u.lv.style.display = this.cT ? 'block' : 'none';
    if (this.connected) { if (!p.mic) tags.push(this.other() + '’s microphone is off'); if (p.scr) tags.push(this.other() + ' is sharing their screen'); }
    if (this.sT) tags.push('You are sharing your screen');
    u.lab.textContent = '';
    tags.forEach(function (t) { u.lab.appendChild(el('span', 'background:rgba(0,0,0,.65);color:#f1f3f5;font-size:12px;padding:3px 8px;border-radius:6px', t)); });
    this.frame();
  };
  P.refresh = function () {
    var u = this.ui, s = this.micState();
    u.mute.textContent = s === 'on' ? 'Mute' : s === 'off' ? 'Unmute' : s === 'sys' ? 'Mic is off on device' : 'No microphone';
    u.mute.style.opacity = (s === 'sys' || s === 'gone') ? '.65' : '1'; u.mute.style.borderColor = s === 'on' ? '#3a424a' : '#c98a2b';
    u.cam.textContent = this.cT ? 'Camera off' : 'Camera on';
    u.vmode.textContent = this.mode === 'video' ? 'Switch to voice' : this.pendV ? 'Waiting...' : 'Switch to video';
    u.share.textContent = this.sT ? 'Stop sharing' : this.pendS ? 'Waiting...' : 'Share screen';
    this.paint();
  };

  /* ------------------------------------------------------------ microphone: what the device really does */
  P.micState = function () {
    var t = this.aT; if (!t || t.readyState === 'ended') return 'gone';
    if (t.muted) return 'sys';        // turned off by the device (a privacy switch, a key, system settings)
    return t.enabled ? 'on' : 'off';
  };
  P.watchMic = function () {
    var me = this, t = this.aT; if (!t) return;
    var upd = function () {
      var s = me.micState();
      me.warnTxt(s === 'sys' ? 'Your microphone is turned off on this device (a switch, key or system setting). Turn it on there, then you will be heard.' : s === 'gone' ? 'The microphone was disconnected.' : '');
      me.refresh(); me.sendSt();
    };
    t.addEventListener('mute', upd); t.addEventListener('unmute', upd); t.addEventListener('ended', upd);
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        me.ac = new AC(); var src = me.ac.createMediaStreamSource(new MediaStream([t])), an = me.ac.createAnalyser(); an.fftSize = 512; src.connect(an); var buf = new Float32Array(an.fftSize), quiet = 0;
        me.meterT = setInterval(function () {
          if (!me.alive) return; an.getFloatTimeDomainData(buf); var sum = 0, i; for (i = 0; i < buf.length; i++) sum += buf[i] * buf[i]; var rms = Math.sqrt(sum / buf.length), s = me.micState();
          me.ui.meterBar.style.width = (s === 'on' ? Math.min(100, Math.round(rms * 600)) : 0) + '%';
          if (s === 'on' && me.connected) { quiet = rms < 0.00025 ? quiet + 1 : 0; if (quiet === 60) me.warnTxt('No sound is coming from your microphone. Check that it is turned on and not blocked in your device settings.'); if (quiet === 0 && me.ui.warn.textContent.indexOf('No sound') === 0) me.warnTxt(''); } else quiet = 0;
        }, 150);
      }
    } catch (e) { }
    upd();
  };
  P.onMute = function () {
    var s = this.micState(), t = this.aT;
    if (s === 'sys') { this.warnTxt('Your microphone is turned off on this device (a switch, key or system setting). Turn it on there, then you will be heard.'); return; }
    if (s === 'gone') { this.warnTxt('No microphone is connected.'); return; }
    t.enabled = !t.enabled; this.refresh(); this.sendSt();
  };

  /* ------------------------------------------------------------ control messages inside the call */
  P.ctl = function (m) { try { if (this.dc && this.dc.readyState === 'open') this.dc.send(JSON.stringify(m)); } catch (e) { } };
  P.sendSt = function () { this.ctl({ t: 'st', mic: this.micState() === 'on' ? 1 : 0, cam: this.cT && this.cT.enabled ? 1 : 0, scr: this.sT && this.tr.s && this.tr.s.sender.track ? 1 : 0 }); };
  P.note = function (k) { try { this.call(this.A.note, { k: k }); } catch (e) { } };
  P.askBox = function (text, yes, onYes, onNo) {
    var me = this, u = this.ui, done = false, tm = 0; u.ask.textContent = ''; u.ask.style.display = 'block';
    u.ask.appendChild(el('div', 'margin:0 0 8px;font-size:14px', text));
    var row = el('div', 'display:flex;gap:8px;flex-wrap:wrap'), y = el('button', 'font:inherit;font-size:14px;padding:8px 14px;min-height:40px;border-radius:8px;cursor:pointer;border:0;background:#3fb68b;color:#08130e;font-weight:600', yes), n = el('button', 'font:inherit;font-size:14px;padding:8px 14px;min-height:40px;border-radius:8px;cursor:pointer;border:1px solid #3a424a;background:#1c2126;color:#e8ecef', 'No thanks');
    y.type = n.type = 'button';
    function fin(ok) { if (done) return; done = true; clearTimeout(tm); u.ask.style.display = 'none'; u.ask.textContent = ''; me.askOpen = false; if (ok) onYes(); else onNo(); me.frame(); }
    tm = setTimeout(function () { fin(false); }, 30000);
    y.onclick = function () { me.kick(); fin(true); }; n.onclick = function () { fin(false); };
    row.appendChild(y); row.appendChild(n); u.ask.appendChild(row); me.askOpen = true; me.frame();
  };
  P.onCtl = function (m) {
    var me = this, name = me.other();
    if (!m || typeof m !== 'object') return;
    if (m.t === 'st') { me.peer = { mic: m.mic ? 1 : 0, cam: m.cam ? 1 : 0, scr: m.scr ? 1 : 0 }; me.paint(); return; }
    if (m.t === 'bye') { me.finish(m.w === 'a' ? 'Support ended the call.' : 'The member ended the call.', false); return; }
    if (m.t === 'down') { me.stopCam(); me.mode = 'voice'; me.say(name + ' switched the call to voice.'); me.refresh(); return; }
    if (m.t === 'req' && m.k === 'video') {
      if (me.mode === 'video' && me.cT) { me.ctl({ t: 'ans', k: 'video', ok: 1 }); return; }
      me.askBox(name + ' wants to switch to a video call. Your camera would turn on. You can turn it off or go back to voice at any time.', 'Allow video', function () { me.ctl({ t: 'ans', k: 'video', ok: 1 }); me.toVideo(); }, function () { me.ctl({ t: 'ans', k: 'video', ok: 0 }); });
      return;
    }
    if (m.t === 'req' && m.k === 'screen') {
      me.askBox(name + ' wants to share their screen with you. You will only see what they choose to share.', 'Allow', function () { me.ctl({ t: 'ans', k: 'screen', ok: 1 }); }, function () { me.ctl({ t: 'ans', k: 'screen', ok: 0 }); });
      return;
    }
    if (m.t === 'ans' && m.k === 'video') { me.pendV = false; if (m.ok) me.toVideo(); else { me.say(name + ' chose to stay on voice.'); me.refresh(); } return; }
    if (m.t === 'ans' && m.k === 'screen') {
      me.pendS = false;
      if (m.ok && me.sT && me.tr.s) { me.tr.s.sender.replaceTrack(me.sT).then(function () { me.sendSt(); me.note('screen'); me.refresh(); }).catch(function () { me.dropScreen(); }); }
      else { me.dropScreen(); me.say(name + ' did not allow screen sharing.'); }
    }
  };
  /* camera */
  P.startCam = function () {
    var me = this; if (me.cT) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } }).then(function (st) {
      if (!me.alive) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      me.cT = st.getVideoTracks()[0]; me.ui.lv.srcObject = new MediaStream([me.cT]); me.cT.addEventListener('ended', function () { if (me.cT) { me.cT = null; me.ui.lv.srcObject = null; me.sendSt(); me.refresh(); } });
      return me.tr.c ? me.tr.c.sender.replaceTrack(me.cT) : null;
    }).then(function () { me.sendSt(); me.refresh(); }).catch(function () { me.say('The camera could not be used.', true); me.refresh(); });
  };
  P.stopCam = function () {
    if (this.cT) { try { this.cT.stop(); } catch (e) { } this.cT = null; }
    try { if (this.tr.c) this.tr.c.sender.replaceTrack(null); } catch (e) { }
    try { this.ui.lv.srcObject = null; } catch (e) { } this.sendSt();
  };
  P.toVideo = function () { var me = this; me.mode = 'video'; me.note('video'); me.say('Switched to a video call.'); me.refresh(); return me.startCam(); };
  P.toVoice = function (tell) { this.stopCam(); this.mode = 'voice'; if (tell) { this.ctl({ t: 'down' }); this.note('voice'); } this.say('Switched to a voice call.'); this.refresh(); };
  P.onVmode = function () {
    var me = this;
    if (me.mode === 'video') { me.toVoice(true); return; }
    if (me.pendV) return; me.pendV = true; me.say('Asking ' + me.other().toLowerCase() + ' to switch to video...'); me.refresh();
    me.ctl({ t: 'req', k: 'video' });
    setTimeout(function () { if (me.pendV && me.alive) { me.pendV = false; me.say('There was no answer to the video request.'); me.refresh(); } }, 35000);
  };
  P.onCam = function () { var me = this; if (me.cT) { me.stopCam(); me.refresh(); } else me.startCam(); };
  /* screen sharing: your browser shows its own picker first; the other side must also say yes */
  P.onShare = function () {
    var me = this;
    if (me.sT) { me.dropScreen(); me.sendSt(); me.note('screen_off'); return; }
    if (me.pendS) return;
    navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 } }, audio: false }).then(function (st) {
      if (!me.alive) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      me.sT = st.getVideoTracks()[0]; try { me.sT.contentHint = 'detail'; } catch (e) { }
      me.sT.addEventListener('ended', function () { if (me.sT) { me.dropScreen(); me.sendSt(); me.note('screen_off'); } });
      me.pendS = true; me.say('Waiting for ' + me.other().toLowerCase() + ' to allow viewing your screen...'); me.refresh(); me.ctl({ t: 'req', k: 'screen' });
      setTimeout(function () { if (me.pendS && me.alive) { me.dropScreen(); me.say('There was no answer to the screen sharing request.'); } }, 35000);
    }).catch(function () { });
  };
  P.dropScreen = function () {
    if (this.sT) { try { this.sT.stop(); } catch (e) { } this.sT = null; }
    try { if (this.tr.s) this.tr.s.sender.replaceTrack(null); } catch (e) { }
    this.pendS = false; this.refresh();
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
      me.local = st; me.aT = st.getAudioTracks()[0] || null; me.cT = st.getVideoTracks()[0] || null;
      if (me.cT) { me.ui.lv.srcObject = new MediaStream([me.cT]); me.cT.addEventListener('ended', function () { if (me.cT) { me.cT = null; me.ui.lv.srcObject = null; me.sendSt(); me.refresh(); } }); }
      me.watchMic(); me.refresh();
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
      if (me.kind !== 'video' && me.cT) { me.stopCam(); }
      me.mode = me.cT ? 'video' : 'voice'; me.refresh();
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
      if (me.role === 'a') {      // the admin makes the three lanes once: sound, camera, screen. Turning a camera or a screen on later needs no new set-up.
        me.tr.a = pc.addTransceiver('audio', { direction: 'sendrecv' }); me.tr.c = pc.addTransceiver('video', { direction: 'sendrecv' }); me.tr.s = pc.addTransceiver('video', { direction: 'sendrecv' });
        if (me.aT) me.tr.a.sender.replaceTrack(me.aT);
        if (me.cT) me.tr.c.sender.replaceTrack(me.cT);
      }
      me.dc = pc.createDataChannel('ctl', { negotiated: true, id: 1 });
      me.dc.onopen = function () { me.sendSt(); };
      me.dc.onmessage = function (e) { var m = null; try { if (typeof e.data === 'string' && e.data.length < 600) m = JSON.parse(e.data); } catch (x) { } me.onCtl(m); };
      pc.ontrack = function (e) {
        var mid = e.transceiver && e.transceiver.mid, s = new MediaStream([e.track]);
        if (mid === '0' || e.track.kind === 'audio') { me.ui.ra.srcObject = s; var q = me.ui.ra.play(); if (q && q.catch) q.catch(function () { me.ui.play.style.display = 'block'; }); }
        else if (mid === '2') { me.ui.rs.srcObject = s; var r = me.ui.rs.play(); if (r && r.catch) r.catch(function () { }); }
        else { me.ui.rv.srcObject = s; var p = me.ui.rv.play(); if (p && p.catch) p.catch(function () { }); }
      };
      pc.onicecandidate = function (e) { if (e.candidate) me.send({ c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
      pc.onconnectionstatechange = function () {
        var s = pc.connectionState;
        if (s === 'connected') { clearTimeout(me.dropT); if (!me.connected) { me.connected = true; me.t0 = Date.now(); me.say('Connected'); me.tick = setInterval(function () { var sec = Math.floor((Date.now() - me.t0) / 1000); me.ui.timer.textContent = pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }, 1000); me.paint(); } else me.say('Connected'); }
        else if (s === 'disconnected') { me.say('Connection is weak. Trying to keep the call...', true); clearTimeout(me.dropT); me.dropT = setTimeout(function () { if (me.pc && me.pc.connectionState !== 'connected') me.finish('The connection was lost.', true); }, 10000); }
        else if (s === 'failed') me.finish('The call could not connect. Please try again.', true);
      };
      return pc;
    }).catch(function (e) { me.finish(e.message || 'Could not set up the call connection.', true); throw e; });
  };

  /* ------------------------------------------------------------ messages from the other side (set-up only) */
  P.handle = function (r) {
    var me = this;
    if (r.kind === 'acc') {
      if (me.role !== 'a' || me.pc || me.setupP) return;
      me.kind = r.data === 'video' ? 'video' : 'voice';
      if (me.kind !== 'video' && me.cT) { me.stopCam(); }
      me.mode = me.cT ? 'video' : 'voice'; me.refresh();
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
        return pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp || '') }).then(function () {
          pc.getTransceivers().forEach(function (t) { if (t.mid === '0') me.tr.a = t; else if (t.mid === '1') me.tr.c = t; else if (t.mid === '2') me.tr.s = t; try { t.direction = 'sendrecv'; } catch (e) { } });
          if (me.tr.a && me.aT) me.tr.a.sender.replaceTrack(me.aT);
          if (me.tr.c && me.cT) me.tr.c.sender.replaceTrack(me.cT);
          return pc.createAnswer();
        }).then(function (an) { return pc.setLocalDescription(an); })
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

  /* ------------------------------------------------------------ end: everything is switched off and the call window goes away */
  P.hangup = function (tell, now) {
    var me = this; if (!me.alive || me.hanging) return; me.hanging = true;
    me.ctl({ t: 'bye', w: me.role });      // tells the other side at once
    if (tell) { try { me.call(me.A.end); } catch (x) { } }
    me.ui.bar.style.display = 'none';
    if (now) me.finish('You ended the call.', false); else setTimeout(function () { me.finish('You ended the call.', false); }, 150);
  };
  P.finish = function (msg, bad) {
    if (!this.alive) return; this.alive = false;
    var me = this;
    if (bad && this.started) { try { this.call(this.A.end); } catch (x) { } }      // a call that failed on this side is closed on the other side too
    clearInterval(this.tick); clearTimeout(this.dropT); clearInterval(this.meterT);
    try { if (this.local) this.local.getTracks().forEach(function (t) { t.stop(); }); } catch (x) { }
    [this.aT, this.cT, this.sT].forEach(function (t) { try { if (t) t.stop(); } catch (x) { } });
    try { if (this.ac) this.ac.close(); } catch (x) { }
    try { if (this.pc) this.pc.close(); } catch (x) { }
    try { this.ui.rv.srcObject = null; this.ui.rs.srcObject = null; this.ui.ra.srcObject = null; this.ui.lv.srcObject = null; } catch (x) { }
    var u = this.ui; u.bar.style.display = 'none'; u.play.style.display = 'none'; u.lv.style.display = 'none'; u.rv.style.display = 'none'; u.rs.style.display = 'none'; u.ask.style.display = 'none'; u.lab.textContent = ''; u.meter.style.display = 'none';
    this.warnTxt(''); this.say(msg, bad); u.note.textContent = '';
    if (this.o.float === true) {      // the admin's panel shrinks to one line and then disappears by itself
      u.stage.style.display = 'none'; u.popB.style.display = u.sizeB.style.display = u.minB.style.display = 'none';
      setTimeout(function () { try { if (me.pip) me.pip.close(); } catch (x) { } try { u.root.remove(); } catch (x) { } }, bad ? 4500 : 2200);
    }
    if (me.o.onEnd) setTimeout(function () { me.o.onEnd(msg); }, bad ? 4500 : 2500);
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
      window.addEventListener('pagehide', function () { if (c.alive) c.hangup(true, true); });
    }
  }
})();
