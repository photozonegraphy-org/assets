/*!
 * rc-member.js - Remote help, member side (api/rc.php, includes/remote_control.php).
 * Loaded by js/presence.js when an admin asks for help (live action "remote") or when this tab already has a session.
 * Nothing is shared until the member presses "Allow". Only this tab, only pages of photozonegraphy.com. Admin, API and call pages are never shown or
 * controlled (sign-in, settings, checkout and mailbox pages can be seen once the member says yes). Password, card and code fields are blanked in the copy that is sent.
 */
(function () {
  'use strict';
  if (window.PZGRc) return;
  if (/^\/rc-call(\.php)?$/i.test(location.pathname)) return;      // the call window is not a page to share
  var D = document, API = '/api/rc.php', K_RUN = 'pzg_rc', K_ASK = 'pzg_rc_ask';
  var S = { id: 0, st: '', lv: 'view', rq: 'view', exp: 0, skew: 0, tm: 0, max: 120, since: 0, seq: 0, run: false, ev: [], dirty: true, lastSnap: 0, lastHtml: '', gap: 1100, errs: 0, fails: 0, who: '', timer: 0, obs: null, ui: null };
  var ACCENT = '#0b6e5c', FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  var PRIVATE = /^\/(admin|api|livechat)(\/|$)|^\/rc-call(\.php)?$/i;
  var SECRET = /pass|card|cvv|cvc|otp|token|csrf|secret|pin\b|iban|routing|account.?number/i;
  function privatePath() { return PRIVATE.test(location.pathname); }
  function okHost(h) { return h === 'photozonegraphy.com' || /\.photozonegraphy\.com$/.test(h); }
  function ss(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } }
  function sg(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, css, txt) { var n = D.createElement(tag); if (css) n.style.cssText = css; if (txt != null) n.textContent = txt; return n; }
  function btn(txt, css, fn) { var b = el('button', 'font:inherit;font-size:13px;padding:6px 12px;border-radius:6px;cursor:pointer;border:1px solid #cfd5db;background:#fff;color:#14181d;' + (css || ''), txt); b.type = 'button'; b.onclick = fn; return b; }

  function api(a, body) {
    body = body || {}; body.a = a; body.s = S.id;
    return fetch(API, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-PZ-RC': '1' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { j.http = r.status; return j; }); });
  }
  function apply(j) {
    if (!j) return;
    if (j.st) { S.st = j.st; S.lv = j.lv; S.rq = j.rq; S.tm = j.tm || S.tm; S.max = j.max || S.max; }
    if (j.exp) { S.exp = j.exp; S.skew = (j.now || 0) - Math.floor(Date.now() / 1000); }
    if (j.who) S.who = j.who;
    if (j.cs !== undefined) callSync(j);
  }

  /* ---------------------------------------------------------- voice and video calls (the call itself runs in its own window, rc-call.php) */
  var callUi = null, callPop = null, callAt = 0;
  function callSync(j) {      // Support asked for a call: ask the member. Nothing starts without a yes, and the browser asks again for the microphone and camera.
    if (j.cs === 'ringing') { if (!callUi && S.st === 'active' && !(callPop && !callPop.closed) && Date.now() - callAt > 30000) callAsk(j.ck === 'video' ? 'video' : 'voice'); }
    else if (callUi) { callUi.remove(); callUi = null; }
  }
  function callAsk(kind) {
    if (callUi || D.getElementById('pzrc-callask')) return; css();
    var w = mk('div', 'pzrc-pm pzrc-ui'); w.id = 'pzrc-callask'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-label', 'Support asks for a call');
    w.appendChild(mk('div', 'pzrc-h', 'Support asks for a ' + (kind === 'video' ? 'voice or video' : 'voice') + ' call'));
    var p = mk('p', 'pzrc-p', 'Only you and Support can hear' + (kind === 'video' ? ' and see' : '') + ' each other. The call is not recorded and uses a private, encrypted connection. It opens in a small window, so it keeps running when you move to another page. Your browser will ask to use your microphone' + (kind === 'video' ? ' and camera' : '') + '. You can hang up at any time.');
    w.appendChild(p);
    var r = mk('div', 'pzrc-row'), fin = false, T = setTimeout(function () { done(null); }, 60000);
    function done(k) {
      if (fin) return; fin = true; clearTimeout(T); w.remove(); callUi = null; callAt = Date.now();
      if (!k) { api('mcans', { ok: 0 }); return; }
      callPop = window.open('/rc-call.php?s=' + S.id + '&k=' + k, 'pzcall', 'popup=yes,width=420,height=640');
      if (!callPop) { toast('Your browser blocked the call window. Allow pop-ups for this site, then ask Support to call again.'); api('mcans', { ok: 0 }); }
    }
    var n = mk('button', 'pzrc-b', 'Decline'), v = mk('button', 'pzrc-b' + (kind === 'video' ? ' out' : ' pri'), 'Voice call'); n.type = v.type = 'button';
    n.onclick = function () { done(null); }; v.onclick = function () { done('voice'); };
    r.appendChild(n); r.appendChild(v);
    if (kind === 'video') { var y = mk('button', 'pzrc-b pri', 'Voice and video'); y.type = 'button'; y.onclick = function () { done('video'); }; r.appendChild(y); }
    w.appendChild(r); D.body.appendChild(w); callUi = w; (kind === 'video' ? r.lastChild : v).focus();
  }

  /* ---------------------------------------------------------- consent window */
  function css() {
    if (D.getElementById('pzrc-css')) return;
    var st = D.createElement('style'); st.id = 'pzrc-css';
    st.textContent = '.pzrc-ov{position:fixed;inset:0;z-index:2147483200;background:rgba(10,14,12,.62);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.5 ' + FONT + ';-webkit-text-size-adjust:100%}' +
      '.pzrc-bx{background:#fff;color:#14181d;width:100%;max-width:540px;max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;border-radius:14px;box-shadow:0 16px 60px rgba(0,0,0,.35);display:flex;flex-direction:column}' +
      '.pzrc-bd{padding:20px 22px 8px;overflow:auto;overscroll-behavior:contain}.pzrc-ft{padding:12px 22px 18px;border-top:1px solid #e3e6e8;background:#fff;position:sticky;bottom:0}' +
      '.pzrc-h{font-weight:700;font-size:19px;line-height:1.3;margin:0 0 4px}.pzrc-p{color:#3d454e;margin:0 0 12px}' +
      '.pzrc-hl{border-left:4px solid ' + ACCENT + ';background:#f1f8f5;padding:12px 14px;margin:0 0 14px;border-radius:0 8px 8px 0;outline:2px solid ' + ACCENT + ';outline-offset:-2px}' +
      '.pzrc-hl b{display:block;font-size:16px;color:' + ACCENT + ';margin-bottom:6px}.pzrc-hl div{margin:3px 0;font-weight:600}' +
      '.pzrc-g{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 12px}.pzrc-g h4{margin:0 0 4px;font-size:13.5px}.pzrc-g ul{margin:0;padding:0 0 0 18px;font-size:14px;color:#3d454e}.pzrc-g li{margin:2px 0}' +
      '.pzrc-y{color:' + ACCENT + '}.pzrc-n{color:#b3392c}' +
      '.pzrc-sm{font-size:13.5px;color:#3d454e;margin:0 0 10px}.pzrc-star{font-size:13px;color:#b3392c;margin:0 0 10px}' +
      '.pzrc-ck{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;font-size:14.5px;cursor:pointer}.pzrc-ck input{width:20px;height:20px;margin:1px 0 0;flex:none;accent-color:' + ACCENT + '}.pzrc-ck a{color:' + ACCENT + ';text-decoration:underline}' +
      '.pzrc-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.pzrc-b{font:inherit;font-size:14px;padding:10px 16px;min-height:44px;border-radius:8px;cursor:pointer;border:1px solid #cfd5db;background:#fff;color:#14181d}' +
      '.pzrc-b.pri{background:' + ACCENT + ';border-color:' + ACCENT + ';color:#fff;font-weight:600}.pzrc-b.out{border-color:' + ACCENT + ';color:' + ACCENT + '}.pzrc-b:disabled{opacity:.4;cursor:not-allowed}.pzrc-b:focus-visible,.pzrc-ck input:focus-visible{outline:3px solid #1b6fd1;outline-offset:2px}' +
      '.pzrc-pm{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483250;background:#fff;color:#14181d;border:1px solid #cfd5db;border-radius:12px;padding:16px;width:min(460px,calc(100vw - 24px));box-shadow:0 12px 40px rgba(0,0,0,.3);font:15px/1.45 ' + FONT + '}' +
      '@media(max-width:560px){.pzrc-ov{align-items:flex-end;padding:0}.pzrc-bx{max-width:none;border-radius:16px 16px 0 0;max-height:94dvh}.pzrc-g{grid-template-columns:1fr}.pzrc-bd{padding:16px 16px 6px}.pzrc-ft{padding:10px 16px calc(14px + env(safe-area-inset-bottom))}.pzrc-row{flex-direction:column-reverse}.pzrc-b{width:100%}}' +
      '@media(prefers-reduced-motion:no-preference){.pzrc-bx{animation:pzrcin .18s ease-out}@keyframes pzrcin{from{transform:translateY(12px);opacity:0}}}';
    D.head.appendChild(st);
  }
  function mk(tag, cls, txt) { var n = D.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function list(items, cls) { var ul = mk('ul'); items.forEach(function (t) { ul.appendChild(mk('li', cls, t)); }); return ul; }
  function consent() {
    if (D.getElementById('pzrc-ask')) return; css();
    var wrap = mk('div', 'pzrc-ov'); wrap.id = 'pzrc-ask'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'pzrc-t');
    var box = mk('div', 'pzrc-bx'), bd = mk('div', 'pzrc-bd'), ft = mk('div', 'pzrc-ft');
    var h = mk('h2', 'pzrc-h', 'PhotoZone support asks to help you'); h.id = 'pzrc-t'; bd.appendChild(h);
    bd.appendChild(mk('p', 'pzrc-p', (S.who ? S.who + ' from our team' : 'Our team') + ' wants to look at this tab. Nothing is shared until you accept.'));
    var hl = mk('div', 'pzrc-hl'); hl.appendChild(mk('b', '', 'Your privacy comes first'));
    ['Support sees only the PhotoZone page you are on.', 'Your notifications and messages stay hidden.', 'Settings, mailbox and checkout pages can be seen if you open them.', 'Passwords and card numbers stay hidden.'].forEach(function (t) { hl.appendChild(mk('div', '', t)); });
    bd.appendChild(hl);
    var g = mk('div', 'pzrc-g'), a = mk('div'), b = mk('div');
    a.appendChild(mk('h4', 'pzrc-y', 'Support can')); a.appendChild(list(['See PhotoZone pages in this tab', 'Point at things for you', S.rq === 'control' ? 'Click, scroll and type, only if you allow control' : 'Nothing more: view only', 'Ask you before any extra step']));
    b.appendChild(mk('h4', 'pzrc-n', 'Support cannot')); b.appendChild(list(['See your notifications or messages', 'Open your mailbox, settings or checkout', 'Read passwords or card fields', 'See other tabs, apps or files', 'Act outside photozonegraphy.com']));
    g.appendChild(a); g.appendChild(b); bd.appendChild(g);
    bd.appendChild(mk('p', 'pzrc-sm', 'You stay in charge: 15 minutes, add 15 more, stop or switch control off at any time.'));
    bd.appendChild(mk('p', 'pzrc-sm', 'After the session we email you a full summary: time, chat, tools, clicks and pages. We keep it for 90 days.'));
    bd.appendChild(mk('p', 'pzrc-star', '* Only accept if you asked for help or you know the person. We never need your password.'));
    var lab = mk('label', 'pzrc-ck'), cb = D.createElement('input'); cb.type = 'checkbox'; cb.id = 'pzrc-ok';
    var tx = mk('span'); tx.appendChild(D.createTextNode('I accept the '));
    [['Privacy Policy', '/legal/privacy-policy'], [' Terms', '/legal/terms']].forEach(function (x, i) { var l = mk('a', '', x[0].trim()); l.href = x[1]; l.target = '_blank'; l.rel = 'noopener'; if (i) tx.appendChild(D.createTextNode(' and ')); tx.appendChild(l); });
    tx.appendChild(D.createTextNode(' for this session.')); lab.appendChild(cb); lab.appendChild(tx);
    ft.appendChild(lab);
    var row = mk('div', 'pzrc-row');
    var bDec = mk('button', 'pzrc-b', 'Decline'), bV = mk('button', 'pzrc-b out', 'Allow view only'), bC = S.rq === 'control' ? mk('button', 'pzrc-b pri', 'Allow view and control') : null;
    [bDec, bV, bC].forEach(function (x) { if (x) x.type = 'button'; });
    bDec.onclick = function () { api('mdecline').then(function () { wrap.remove(); ss(K_ASK, null); }); };
    bV.onclick = function () { if (cb.checked) accept('view', wrap); }; if (bC) bC.onclick = function () { if (cb.checked) accept('control', wrap); };
    function sync() { [bV, bC].forEach(function (x) { if (x) { x.disabled = !cb.checked; x.title = cb.checked ? '' : 'Tick the box first'; } }); }
    cb.onchange = sync; sync();
    row.appendChild(bDec); row.appendChild(bV); if (bC) row.appendChild(bC); ft.appendChild(row);
    box.appendChild(bd); box.appendChild(ft); wrap.appendChild(box); D.body.appendChild(wrap);
    box.tabIndex = -1; cb.focus();
  }
  function accept(level, wrap) {
    api('maccept', { level: level }).then(function (j) {
      apply(j); wrap.remove(); ss(K_ASK, null);
      if (j.ok && j.st === 'active') { ss(K_RUN, String(S.id)); start(); } else toast(j.error || 'This request has ended.');
    });
  }

  /* ---------------------------------------------------------- small helpers for the page */
  function toast(t) { var n = el('div', 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483300;background:#14181d;color:#fff;padding:10px 16px;border-radius:8px;font:14px/1.4 ' + FONT + ';max-width:90vw', t); n.className = 'pzrc-ui'; D.body.appendChild(n); setTimeout(function () { n.remove(); }, 5000); }
  function inUi(n) { return !!(n && n.closest && n.closest('.pzrc-ui,#pzrc-ui,#pzrc-ask')); }

  /* ---------------------------------------------------------- banner, frame, chat */
  var ptr, frame, timeEl, lvBtn, chatBox, chatLog, chatIn, chatBtn, unread = 0;
  function buildUi() {
    destroyUi();
    frame = el('div', 'position:fixed;inset:0;z-index:2147483100;pointer-events:none;border:3px solid ' + ACCENT); frame.className = 'pzrc-ui';
    var bar = el('div', 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483200;max-width:calc(100vw - 20px);display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;background:#14181d;color:#fff;border-radius:10px;padding:9px 12px;font:13px/1.35 ' + FONT + ';box-shadow:0 8px 28px rgba(0,0,0,.4)');
    bar.id = 'pzrc-ui'; bar.className = 'pzrc-ui';
    var dot = el('span', 'width:9px;height:9px;border-radius:50%;background:#2fd18b;flex:none'); bar.appendChild(dot);
    bar.appendChild(el('span', 'font-weight:600', 'Support is helping on this tab'));
    timeEl = el('span', 'opacity:.85;min-width:84px', ''); bar.appendChild(timeEl);
    var b2 = 'background:#2a3037;border-color:#444c55;color:#fff;';
    bar.appendChild(btn('+15 min', b2, extend));
    lvBtn = btn('', b2, toggleLevel); bar.appendChild(lvBtn);
    chatBtn = btn('Chat', b2, function () { chatBox.style.display = chatBox.style.display === 'none' ? 'flex' : 'none'; unread = 0; paintBar(); if (chatBox.style.display === 'flex') chatIn.focus(); }); bar.appendChild(chatBtn);
    bar.appendChild(btn('Stop', 'background:#c4382c;border-color:#c4382c;color:#fff;font-weight:600', function () { api('mstop').then(function () { end('You stopped the session.'); }); }));
    chatBox = el('div', 'position:fixed;right:14px;bottom:70px;z-index:2147483200;width:min(320px,calc(100vw - 28px));height:300px;display:none;flex-direction:column;background:#fff;color:#14181d;border:1px solid #cfd5db;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.3);font:14px/1.4 ' + FONT); chatBox.className = 'pzrc-ui';
    chatBox.appendChild(el('div', 'padding:10px 12px;font-weight:650;border-bottom:1px solid #e3e7eb', 'Chat with support'));
    chatLog = el('div', 'flex:1;overflow:auto;padding:10px 12px'); chatBox.appendChild(chatLog);
    var cr = el('div', 'display:flex;gap:6px;padding:8px;border-top:1px solid #e3e7eb');
    chatIn = el('input', 'flex:1;min-width:0;font:inherit;padding:8px 10px;border:1px solid #cfd5db;border-radius:8px'); chatIn.type = 'text'; chatIn.maxLength = 400; chatIn.placeholder = 'Write a message';
    chatIn.onkeydown = function (e) { if (e.key === 'Enter') sendChat(); e.stopPropagation(); };
    cr.appendChild(chatIn); cr.appendChild(btn('Send', 'background:' + ACCENT + ';border-color:' + ACCENT + ';color:#fff', sendChat)); chatBox.appendChild(cr);
    ptr = el('div', 'position:fixed;left:0;top:0;z-index:2147483150;pointer-events:none;display:none;transition:transform .09s linear'); ptr.className = 'pzrc-ui';
    ptr.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 3l16 7-7 2-2 7z" fill="#e5412d" stroke="#fff" stroke-width="1.5"/></svg>';
    var lab = el('span', 'position:absolute;left:20px;top:18px;background:#e5412d;color:#fff;font:600 11px ' + FONT + ';padding:2px 6px;border-radius:5px;white-space:nowrap', 'Support'); ptr.appendChild(lab);
    D.body.appendChild(frame); D.body.appendChild(bar); D.body.appendChild(chatBox); D.body.appendChild(ptr); S.ui = bar; paintBar();
  }
  function destroyUi() { ['pzrc-ui'].forEach(function (i) { var n = D.getElementById(i); if (n) n.remove(); });[].forEach.call(D.querySelectorAll('.pzrc-ui'), function (n) { n.remove(); }); }
  function paintBar() {
    if (!S.run) return; var left = Math.max(0, S.exp - (Math.floor(Date.now() / 1000) + S.skew));
    var m = Math.floor(left / 60), s = left % 60; timeEl.textContent = m + ':' + (s < 10 ? '0' : '') + s + ' left'; timeEl.style.color = left < 60 ? '#ffb4a8' : '';
    if (S.rq === 'control') { lvBtn.style.display = ''; lvBtn.textContent = S.lv === 'control' ? 'Control: on' : 'Control: off'; lvBtn.style.borderColor = S.lv === 'control' ? '#2fd18b' : '#444c55'; } else lvBtn.style.display = 'none';
    chatBtn.textContent = unread ? 'Chat (' + unread + ')' : 'Chat';
    if (left <= 0) end('The time is up.');
  }
  function say(who, t) { var p = el('div', 'margin:0 0 8px;' + (who === 'me' ? 'text-align:right' : ''), ''); var b = el('span', 'display:inline-block;max-width:85%;padding:6px 10px;border-radius:12px;text-align:left;white-space:pre-wrap;word-break:break-word;' + (who === 'me' ? 'background:' + ACCENT + ';color:#fff' : 'background:#f0f2f4'), t); p.appendChild(b); chatLog.appendChild(p); chatLog.scrollTop = chatLog.scrollHeight; }
  function sendChat() { var t = chatIn.value.trim(); if (!t) return; chatIn.value = ''; say('me', t); S.ev.push({ k: 'chat', d: t.slice(0, 400) }); }
  function extend() { api('mextend').then(function (j) { apply(j); toast(j.ok ? 'Added 15 minutes.' : (j.error || 'Could not add time.')); paintBar(); }); }
  function toggleLevel() { var nl = S.lv === 'control' ? 'view' : 'control'; api('mlevel', { level: nl }).then(function (j) { apply(j); paintBar(); toast(S.lv === 'control' ? 'Support can click and type for you.' : 'Control is off. Support can only look.'); }); }

  /* ---------------------------------------------------------- the copy of the page that the admin sees */
  function secretInput(n) {
    var t = (n.type || '').toLowerCase(), ac = (n.getAttribute('autocomplete') || '').toLowerCase();
    return t === 'password' || t === 'hidden' || t === 'file' || /^cc-|one-time|new-password|current-password/.test(ac) || SECRET.test((n.name || '') + ' ' + (n.id || '')) || n.hasAttribute('data-rc-mask');
  }
  function snapshot() {
    if (privatePath()) return { html: '', meta: { private: 1 } };
    var root = D.documentElement.cloneNode(true);
    var live = D.documentElement.querySelectorAll('input,textarea,select'), cl = root.querySelectorAll('input,textarea,select');
    for (var i = 0; i < live.length && i < cl.length; i++) {
      var a = live[i], b = cl[i], t = (a.type || '').toLowerCase();
      if (a.tagName === 'INPUT') {
        if (t === 'checkbox' || t === 'radio') { if (a.checked) b.setAttribute('checked', ''); else b.removeAttribute('checked'); }
        else b.setAttribute('value', secretInput(a) ? '' : a.value);
      } else if (a.tagName === 'TEXTAREA') b.textContent = secretInput(a) ? '' : a.value;
      else { var opts = b.querySelectorAll('option'); for (var j = 0; j < opts.length; j++) { if (a.options[j] && a.options[j].selected) opts[j].setAttribute('selected', ''); else opts[j].removeAttribute('selected'); } }
    }
    var la = D.documentElement.querySelectorAll('*'), ca = root.querySelectorAll('*');
    for (var z = 0; z < la.length && z < ca.length && z < 12000; z++) { var le = la[z]; if ((le.scrollTop || le.scrollLeft) && le !== D.body && le !== D.documentElement) ca[z].setAttribute('data-rc-st', Math.round(le.scrollTop) + ',' + Math.round(le.scrollLeft)); }
    [].forEach.call(root.querySelectorAll('script,noscript,iframe,object,embed,link[rel=preload],link[rel=modulepreload],link[rel=prefetch],meta[http-equiv],.pzrc-ui,#pzrc-ui,#pzrc-ask,[data-rc-hide],input[name*=csrf],meta[name*=csrf]'), function (n) { n.remove(); });
    [].forEach.call(root.querySelectorAll('[data-rc-mask]'), function (n) { n.textContent = '••••'; });
    var all = root.querySelectorAll('*');
    for (var k = 0; k < all.length && k < 9000; k++) { var at = all[k].attributes; for (var q = at.length - 1; q >= 0; q--) { var nm = at[q].name; if (nm.slice(0, 2) === 'on' || nm === 'nonce' || nm === 'integrity') all[k].removeAttribute(nm); } }
    /* what the admin must never see: notifications, messages, the AI chat, the live chat, toasts. Their content is removed from the copy. */
    var HIDE = '.pz-nl,.pz-badge,[class*="pzn-"],[class*="pza-"],[id^="pza"],[class*="pzlc"],[id^="lc-"],[class*="livechat"],[id*="livechat"],[class*="toast"],[id*="toast"]';
    [].forEach.call(root.querySelectorAll(HIDE), function (n) {
      if (n.parentElement && n.parentElement.closest(HIDE)) return;
      var big = n.matches('.pz-nl,[class*="pza-"],[class*="pzlc"],[class*="livechat"],[id*="livechat"],[class*="toast"],[id*="toast"]');
      n.textContent = big ? 'Hidden for your privacy' : ''; n.setAttribute('data-rc-hidden', '1');
    });
    var cv = D.documentElement.querySelectorAll('canvas'), ccl = root.querySelectorAll('canvas');
    for (var c = 0; c < cv.length && c < ccl.length && c < 6; c++) { try { var im = D.createElement('img'); im.src = cv[c].toDataURL('image/jpeg', 0.5); im.width = cv[c].clientWidth; im.height = cv[c].clientHeight; ccl[c].replaceWith(im); } catch (e) { } }
    var vv = D.documentElement.querySelectorAll('video'), vcl = root.querySelectorAll('video'), nvid = 0;      // a playing video is sent as a still picture (the copy of the page cannot play it)
    for (var vi = 0; vi < vv.length && vi < vcl.length && nvid < 2; vi++) {
      var lv = vv[vi]; if (inUi(lv)) continue;
      try {
        var vr = lv.getBoundingClientRect(); if (vr.width < 60 || vr.height < 40 || vr.bottom < 0 || vr.top > innerHeight || lv.readyState < 2 || !lv.videoWidth) continue;
        var vc = D.createElement('canvas'), vs = Math.min(1, 520 / lv.videoWidth); vc.width = Math.round(lv.videoWidth * vs); vc.height = Math.round(lv.videoHeight * vs);
        vc.getContext('2d').drawImage(lv, 0, 0, vc.width, vc.height);
        var vim = D.createElement('img'), vcs = getComputedStyle(lv); vim.src = vc.toDataURL('image/jpeg', 0.45); vim.className = lv.className; vim.setAttribute('style', lv.getAttribute('style') || '');
        vim.style.objectFit = vcs.objectFit; vim.style.objectPosition = vcs.objectPosition; if (lv.getAttribute('width')) vim.setAttribute('width', lv.getAttribute('width')); if (lv.getAttribute('height')) vim.setAttribute('height', lv.getAttribute('height'));
        vcl[vi].replaceWith(vim); nvid++;
      } catch (e) { }      // a video from another site that does not allow this stays as its poster picture
    }
    var head = root.querySelector('head'); if (head) { var base = D.createElement('base'); base.href = location.href; head.insertBefore(base, head.firstChild); }
    var html = '<!DOCTYPE html>' + root.outerHTML, big = html.length > 6000000;
    var se = D.scrollingElement || D.documentElement;
    return { html: big ? '' : html, meta: { sy: Math.round(se.scrollTop), sx: Math.round(se.scrollLeft), vw: innerWidth, vh: innerHeight, cw: D.documentElement.clientWidth, ch: D.documentElement.clientHeight, dh: se.scrollHeight, t: D.title.slice(0, 80), u: location.pathname + location.search.slice(0, 60), big: big ? 1 : 0, dark: (D.documentElement.getAttribute('data-theme') || '') } };
  }

  /* ---------------------------------------------------------- carrying out the admin's actions (only when the member allowed control) */
  function blocked(n) {
    if (!n || inUi(n) || privatePath()) return true;
    if (n.closest('[data-rc-block]')) return true;
    if (n.matches && n.matches('input,textarea') && secretInput(n)) return true;
    var f = n.closest && n.closest('form'); if (f && f.querySelector('input[type=password],input[autocomplete^=cc-],input[autocomplete=one-time-code]')) return true;
    return false;
  }
  function ripple(x, y) { var r = el('div', 'position:fixed;z-index:2147483140;pointer-events:none;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid #e5412d;left:' + x + 'px;top:' + y + 'px;transition:transform .5s,opacity .5s'); r.className = 'pzrc-ui'; D.body.appendChild(r); requestAnimationFrame(function () { r.style.transform = 'scale(1.9)'; r.style.opacity = '0'; }); setTimeout(function () { r.remove(); }, 700); }
  function setVal(n, v, caret) {
    var proto = n.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, d = Object.getOwnPropertyDescriptor(proto, 'value');
    d.set.call(n, v); try { n.setSelectionRange(caret, caret); } catch (e) { } n.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function typeText(s) {
    var n = D.activeElement; if (!n || blocked(n)) return;
    if (n.isContentEditable) { D.execCommand('insertText', false, s); return; }
    if (!/^(INPUT|TEXTAREA)$/.test(n.tagName)) return;
    var t = (n.type || 'text').toLowerCase(); if (/^(checkbox|radio|button|submit|file|range|color)$/.test(t)) return;
    var v = n.value, st = n.selectionStart, en = n.selectionEnd; if (st == null) { st = en = v.length; }
    setVal(n, v.slice(0, st) + s + v.slice(en), st + s.length);
  }
  function pressKey(k) {
    var n = D.activeElement;
    if (k === 'Tab') { var all = [].filter.call(D.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null && !blocked(x) && !inUi(x); }); var i = all.indexOf(n); var nx = all[(i + 1) % all.length]; if (nx) nx.focus(); return; }
    var typing = n && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable);
    if (!typing && /^(PageDown|PageUp|Home|End|ArrowDown|ArrowUp|Space)$/.test(k)) {
      var se = D.scrollingElement || D.documentElement, bo = getComputedStyle(D.body).overflowY, ho = getComputedStyle(D.documentElement).overflowY; if (bo === 'hidden' || ho === 'hidden') return;
      var y = k === 'Home' ? 0 : k === 'End' ? se.scrollHeight : se.scrollTop + (k === 'PageDown' || k === 'Space' ? .85 * innerHeight : k === 'PageUp' ? -.85 * innerHeight : k === 'ArrowDown' ? 60 : -60);
      se.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); adminScrolledAt = Date.now(); return;
    }
    if (n && n !== D.body && blocked(n)) return;
    if (/^(Escape|Arrow|Home|End|Page)/.test(k)) {
      var tg = (n && n !== D.body) ? n : D;
      if (typing && n.setSelectionRange && /^(ArrowLeft|ArrowRight|Home|End)$/.test(k)) { try { var v0 = n.value || '', c0 = n.selectionStart == null ? v0.length : n.selectionStart, c1 = k === 'ArrowLeft' ? Math.max(0, c0 - 1) : k === 'ArrowRight' ? Math.min(v0.length, c0 + 1) : k === 'Home' ? 0 : v0.length; n.setSelectionRange(c1, c1); } catch (e) { } }
      ['keydown', 'keyup'].forEach(function (t) { try { tg.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true, cancelable: true })); } catch (e) { } });
      return;
    }
    if (!n || blocked(n)) return;
    if (k === 'Backspace') {
      if (n.isContentEditable) { D.execCommand('delete'); return; }
      if (!/^(INPUT|TEXTAREA)$/.test(n.tagName)) return; var v = n.value, st = n.selectionStart, en = n.selectionEnd; if (st == null) { st = en = v.length; }
      if (st !== en) setVal(n, v.slice(0, st) + v.slice(en), st); else if (st > 0) setVal(n, v.slice(0, st - 1) + v.slice(en), st - 1); return;
    }
    if (k === 'Enter') {
      if (n.tagName === 'TEXTAREA' || n.isContentEditable) { typeText('\n'); return; }
      if (n.tagName === 'INPUT') { var f = n.form; if (f && !blocked(f) && f.requestSubmit) { try { f.requestSubmit(); } catch (e) { } } }
    }
  }
  function doClick(x, y) {
    var n = pointAt(x, y); if (!n || blocked(n)) return; ripple(x, y);
    var a = n.closest('a[href]');
    if (a) { var u; try { u = new URL(a.href, location.href); } catch (e) { return; } if (!okHost(u.hostname) || PRIVATE.test(u.pathname)) return; a.removeAttribute('target'); a.click(); return; }
    var f = n.closest('input,textarea,select,[contenteditable="true"],button,summary,label,[role=button]') || n;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !/^(checkbox|radio|button|submit)$/.test((f.type || '').toLowerCase())) { f.focus(); return; }
    var opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window, button: 0, buttons: 1, pointerType: 'mouse', isPrimary: true };
    ['pointerover', 'pointerenter', 'mouseover', 'pointerdown', 'mousedown'].forEach(function (t) { try { f.dispatchEvent(t.indexOf('pointer') === 0 && window.PointerEvent ? new PointerEvent(t, opt) : new MouseEvent(t, opt)); } catch (e) { } });
    try { if (f.focus) f.focus({ preventScroll: true }); } catch (e) { }
    opt.buttons = 0;
    ['pointerup', 'mouseup'].forEach(function (t) { try { f.dispatchEvent(t.indexOf('pointer') === 0 && window.PointerEvent ? new PointerEvent(t, opt) : new MouseEvent(t, opt)); } catch (e) { } });
    f.click();
  }
  function scrollable(n, dx, dy) {
    var cs = getComputedStyle(n), oy = /(auto|scroll|overlay)/.test(cs.overflowY), ox = /(auto|scroll|overlay)/.test(cs.overflowX);
    if (dy && oy && n.scrollHeight > n.clientHeight + 1 && ((dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) || (dy < 0 && n.scrollTop > 0))) return 'y';
    if (dx && ox && n.scrollWidth > n.clientWidth + 1 && ((dx > 0 && n.scrollLeft + n.clientWidth < n.scrollWidth - 1) || (dx < 0 && n.scrollLeft > 0))) return 'x';
    return '';
  }
  function uiPass(on) { [].forEach.call(D.querySelectorAll('.pzrc-ui,#pzrc-ui'), function (u) { if (on) { u.__pe = u.style.pointerEvents; u.style.pointerEvents = 'none'; } else u.style.pointerEvents = u.__pe || ''; }); }
  function pointAt(x, y) { uiPass(true); var n = D.elementFromPoint(x, y); uiPass(false); return n; }      // our own bar never hides what is under it
  function scrollAt(x, y, dx, dy) {
    var n = pointAt(x, y);
    while (n && n !== D.body && n !== D.documentElement) { var m = scrollable(n, dx, dy); if (m === 'y') { n.scrollTop += dy; return; } if (m === 'x') { n.scrollLeft += dx; return; } n = n.parentElement; }
    var bo = getComputedStyle(D.body).overflowY, ho = getComputedStyle(D.documentElement).overflowY;
    if (bo === 'hidden' || ho === 'hidden') return;      // a modal holds the page: the page behind it must not move
    var se = D.scrollingElement || D.documentElement; se.scrollTo({ top: se.scrollTop + dy, left: se.scrollLeft + dx, behavior: 'instant' });
  }
  function showPtr(x, y) { ptr.style.display = 'block'; ptr.style.transform = 'translate(' + x + 'px,' + y + 'px)'; clearTimeout(showPtr.t); showPtr.t = setTimeout(function () { ptr.style.display = 'none'; }, 3500); }
  function highlight(x, y, t) { ripple(x, y); if (t) { var l = el('div', 'position:fixed;z-index:2147483145;pointer-events:none;background:#e5412d;color:#fff;font:600 13px ' + FONT + ';padding:5px 9px;border-radius:7px;max-width:260px;left:' + Math.min(x + 22, innerWidth - 200) + 'px;top:' + (y + 14) + 'px', t); l.className = 'pzrc-ui'; D.body.appendChild(l); setTimeout(function () { l.remove(); }, 6000); } }
  function reqControl() {
    if (D.getElementById('pzrc-ctl')) return; css();
    var w = mk('div', 'pzrc-pm pzrc-ui'); w.id = 'pzrc-ctl'; w.setAttribute('role', 'alertdialog');
    w.appendChild(mk('div', 'pzrc-h', 'Support asks to control this tab'));
    w.appendChild(mk('p', 'pzrc-p', 'They could then click, scroll and type for you, only on PhotoZone pages. You can switch it off at any time.'));
    var r = mk('div', 'pzrc-row'), n = mk('button', 'pzrc-b', 'Not now'), y = mk('button', 'pzrc-b pri', 'Allow control'); n.type = y.type = 'button';
    n.onclick = function () { w.remove(); }; y.onclick = function () { w.remove(); S.rq = 'control'; api('mlevel', { level: 'control' }).then(function (j) { apply(j); paintBar(); }); };
    r.appendChild(n); r.appendChild(y); w.appendChild(r); D.body.appendChild(w); y.focus();
  }
  /* A single action that needs its own yes: the member sees exactly what is asked and chooses. Nothing happens without the yes. */
  function askPerm(title, text, okLabel, noLabel, done) {
    if (D.getElementById('pzrc-perm')) { done(false, 'busy'); return; } css();
    var w = mk('div', 'pzrc-pm pzrc-ui'); w.id = 'pzrc-perm'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-label', title);
    w.appendChild(mk('div', 'pzrc-h', title)); var p = mk('p', 'pzrc-p', text); p.style.whiteSpace = 'pre-wrap'; w.appendChild(p);
    var r = mk('div', 'pzrc-row'), fin = false, T = setTimeout(function () { end(false); }, 60000);
    function end(ok) { if (fin) return; fin = true; clearTimeout(T); w.remove(); done(ok); }
    var n = mk('button', 'pzrc-b', noLabel || 'No'), y = mk('button', 'pzrc-b pri', okLabel || 'Allow'); n.type = y.type = 'button'; n.onclick = function () { end(false); }; y.onclick = function () { end(true); };
    r.appendChild(n); r.appendChild(y); w.appendChild(r); D.body.appendChild(w); y.focus();
  }
  function reply(a, ok, v) { var o = { a: a, ok: ok ? 1 : 0 }; if (v != null) o.v = v; S.ev.push({ k: 'perm', d: JSON.stringify(o) }); }
  function deviceInfo() {
    var n = navigator, c = n.connection || {}, p = performance, nav = (p.getEntriesByType && p.getEntriesByType('navigation')[0]) || {}, res = (p.getEntriesByType && p.getEntriesByType('resource')) || [], slow = res.slice().sort(function (a, b) { return b.duration - a.duration; }).slice(0, 2).map(function (r) { return r.name.replace(/^https?:\/\//, '').replace(/[?#].*$/, '').slice(0, 38) + ' ' + Math.round(r.duration) + 'ms'; });
    var o = { scr: screen.width + 'x' + screen.height, dpr: window.devicePixelRatio, lang: (n.languages || [n.language]).slice(0, 3).join(','), tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''), on: n.onLine ? 1 : 0, net: (c.effectiveType || '') + ' ' + (c.downlink || '') + 'Mbps ' + (c.rtt || '') + 'ms' + (c.saveData ? ' saver' : ''), cpu: n.hardwareConcurrency || '', mem: n.deviceMemory || '', ck: n.cookieEnabled ? 1 : 0, dark: matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0, rm: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, ttfb: Math.round(nav.responseStart || 0), dcl: Math.round(nav.domContentLoadedEventEnd || 0), load: Math.round(nav.loadEventEnd || 0), res: res.length, slow: slow, heap: p.memory ? Math.round(p.memory.usedJSHeapSize / 1048576) + 'MB' : '' };
    return Promise.all([n.storage && n.storage.estimate ? n.storage.estimate().catch(function () { return null; }) : null, n.serviceWorker && n.serviceWorker.getRegistrations ? n.serviceWorker.getRegistrations().catch(function () { return []; }) : []]).then(function (r) { if (r[0]) o.store = Math.round((r[0].usage || 0) / 1048576) + 'MB of ' + Math.round((r[0].quota || 0) / 1048576) + 'MB'; o.sw = (r[1] || []).length; return o; });
  }
  function clearSiteData() {
    var keep = { pzg_rc: 1, pzg_rc_ask: 1, pzg_rc_since: 1 };
    try { Object.keys(localStorage).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { }
    try { Object.keys(sessionStorage).forEach(function (k) { if (!keep[k]) sessionStorage.removeItem(k); }); } catch (e) { }
    var jobs = [];
    if (window.caches && caches.keys) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).catch(function () { }));
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }).catch(function () { }));
    return Promise.all(jobs);
  }
  function ask(j) {
    var a = String(j.a || '');
    if (a === 'diag') askPerm('Support asks for your device details', 'They would see: screen and window size, language, time zone, connection speed, storage use and how fast this page loaded. No passwords, files or personal data. It is sent once.', 'Share', 'Not now', function (ok, why) { if (!ok) { reply(a, 0, why); return; } deviceInfo().then(function (o) { reply(a, 1, o); toast('Device details sent.'); }); });
    else if (a === 'clear') askPerm('Support asks to clear saved site data', 'This clears the settings and cache that PhotoZone saved in this browser, then reloads the page. You stay signed in and no files are touched. You may need to pick some settings again.', 'Clear and reload', 'Not now', function (ok, why) { if (!ok) { reply(a, 0, why); return; } reply(a, 1); flush(); clearSiteData().then(function () { setTimeout(function () { location.reload(); }, 400); }); });
    else if (a === 'q') askPerm('Support asks you', String(j.t || '').slice(0, 200) || 'Is it OK?', 'Yes', 'No', function (ok, why) { reply(a, ok, why ? why : (ok ? 'yes' : 'no')); });
  }
  function exec(c) {
    var d = c.data, j = {}; try { j = JSON.parse(d); } catch (e) { }
    var ctl = S.lv === 'control';
    switch (c.kind) {
      case 'ptr': if (j.x != null) showPtr(+j.x, +j.y); break;
      case 'hl': if (j.x != null) highlight(+j.x, +j.y, String(j.t || '').slice(0, 80)); break;
      case 'say': say('them', String(d).slice(0, 400)); if (chatBox.style.display === 'none') { unread++; paintBar(); toast('Support: ' + String(d).slice(0, 120)); } break;
      case 'wheel': adminScrolledAt = Date.now(); if (isFinite(+j.dy) || isFinite(+j.dx)) scrollAt(+j.x, +j.y, +j.dx || 0, +j.dy || 0); break;
      case 'scroll': { adminScrolledAt = Date.now(); var y = +j.y; if (isFinite(y)) { var se2 = D.scrollingElement || D.documentElement, xx = +j.x; se2.scrollTo({ top: Math.max(0, y), left: isFinite(xx) ? Math.max(0, xx) : se2.scrollLeft, behavior: 'instant' }); } break; }
      case 'reqctl': reqControl(); break;
      case 'ask': ask(j); break;
      case 'end': end('Support ended the session.'); break;
      case 'click': if (ctl && j.x != null) doClick(+j.x, +j.y); break;
      case 'key': if (ctl) pressKey(String(j.k || '')); break;
      case 'text': if (ctl) { var s = String(d).slice(0, 500); typeText(s); } break;
      case 'reload': if (ctl) location.reload(); break;
      case 'nav': if (ctl) { if (j.a === 'back') history.back(); else if (j.a === 'fwd') history.forward(); else if (j.a === 'home') location.href = '/'; } break;
      case 'goto': if (ctl && /^\/[A-Za-z0-9\/_@.\-]*(\?[A-Za-z0-9=&_.\-%]*)?$/.test(d) && d.indexOf('//') !== 0 && !PRIVATE.test(d.split('?')[0])) location.href = d; break;
    }
  }

  /* ---------------------------------------------------------- the live loop (about twice a second) */
  var lastMm = 0, lastSc = 0, adminScrolledAt = 0;
  function watch() {
    S.obs = new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { if (!inUi(ms[i].target.nodeType === 1 ? ms[i].target : ms[i].target.parentNode)) { S.dirty = true; return; } } });
    S.obs.observe(D.documentElement, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'src', 'value', 'checked', 'disabled', 'aria-expanded', 'aria-hidden', 'data-state', 'href'] });
    ['input', 'change', 'load', 'resize', 'transitionend'].forEach(function (t) { window.addEventListener(t, function (e) { if (!inUi(e.target)) S.dirty = true; }, true); });
    window.addEventListener('scroll', function () { var n = Date.now(); if (n - lastSc > 120 && n - adminScrolledAt > 500) { lastSc = n; var se = D.scrollingElement || D.documentElement; S.ev.push({ k: 'scroll', d: JSON.stringify({ y: Math.round(se.scrollTop), x: Math.round(se.scrollLeft) }) }); } }, { passive: true, capture: true });
    D.addEventListener('mousemove', function (e) { var n = Date.now(); if (n - lastMm > 130) { lastMm = n; S.ev.push({ k: 'mm', d: JSON.stringify({ x: e.clientX, y: e.clientY }) }); } }, { passive: true });
    window.addEventListener('error', function (e) { if (S.errs++ < 30) S.ev.push({ k: 'err', d: String((e.message || 'error') + ' (' + String(e.filename || '').split('/').slice(-1)[0] + ':' + (e.lineno || 0) + ')').slice(0, 300) }); });
    window.addEventListener('unhandledrejection', function (e) { if (S.errs++ < 30) S.ev.push({ k: 'err', d: ('Promise: ' + (e.reason && e.reason.message || e.reason || '')).toString().slice(0, 300) }); });
    var ce = console.error; console.error = function () { try { if (S.run && S.errs++ < 30) S.ev.push({ k: 'err', d: ('console: ' + [].slice.call(arguments).map(String).join(' ')).slice(0, 300) }); } catch (e) { } return ce.apply(console, arguments); };
  }
  function gz(str) {
    var cs = new CompressionStream('gzip'), w = cs.writable.getWriter(); w.write(new TextEncoder().encode(str)); w.close();
    return new Response(cs.readable).arrayBuffer().then(function (buf) { var b = new Uint8Array(buf), s = '', i, CH = 0x8000; for (i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, i + CH)); return btoa(s); });
  }
  var pushing = false, building = false, snapOut = null, lastKey = '';
  function state(j) {      // what every answer says about the session
    if (!S.run) return false;
    if (j.http === 401 || j.gone || j.http === 404) { end('The session has ended.'); return false; }
    if (!j.ok && !j.st) { S.fails++; if (S.fails > 12) { end('The connection was lost.'); return false; } return true; }
    S.fails = 0; apply(j);
    if (j.st && j.st !== 'active') { end(j.st === 'ended' && j.why === 'time' ? 'The time is up.' : j.why === 'admin' ? 'Support ended the session.' : 'The session has ended.'); return false; }
    paintBar(); return true;
  }
  function flush() {      // sends what happened here (page copy, scrolling, chat) as soon as there is something
    if (!S.run || pushing) return;
    var key = location.pathname + '|' + innerWidth + 'x' + innerHeight;
    if (!S.ev.length && !snapOut && key === lastKey) return;
    pushing = true; lastKey = key;
    var body = { st: { page: location.pathname, vw: innerWidth, vh: innerHeight }, ev: S.ev.splice(0, 25) };
    if (snapOut) { body.snap = snapOut; snapOut = null; }
    api('mpush', body).then(state).catch(function () { S.fails++; }).then(function () { pushing = false; });
  }
  function snapTick() {      // a new copy of the page when something changed; small pages are sent quickly, big ones less often
    var now = Date.now();
    if (!S.run || building || !S.dirty || now - S.lastSnap < S.gap || D.readyState === 'loading') return;
    building = true; S.dirty = false; S.lastSnap = now;
    var sn; try { sn = snapshot(); } catch (e) { building = false; return; }
    if (sn.html === S.lastHtml && !sn.meta.private) { building = false; return; }
    S.lastHtml = sn.html; var seq = ++S.seq;
    var done = function (html, meta, gap) { snapOut = { seq: seq, html: html, meta: meta }; S.gap = gap; building = false; flush(); };
    if (sn.html && window.CompressionStream) gz(sn.html).then(function (z) { if (z.length > 850000) { sn.meta.big = 1; done('', sn.meta, 2500); } else { sn.meta.z = 1; done(z, sn.meta, z.length < 60000 ? 450 : z.length < 160000 ? 1000 : 2500); } }).catch(function () { building = false; });
    else { if (sn.html.length > 850000) { sn.meta.big = 1; sn.html = ''; } done(sn.html, sn.meta, 1100); }
  }
  function pull() {      // the answer comes the moment the admin does something (the server holds the request for up to 5 seconds)
    if (!S.run) return;
    api('mpoll', { since: S.since, wait: 1 }).then(function (j) {
      if (!state(j)) return;
      (j.cmds || []).forEach(function (c) { S.since = Math.max(S.since, +c.id); ss('pzg_rc_since', String(S.since)); try { exec(c); } catch (e) { } });
    }).catch(function () { S.fails++; }).then(function () { if (S.run) setTimeout(pull, S.fails ? 900 : 15); });
  }
  function start() {
    if (S.run) return; S.run = true; S.dirty = true; S.since = +(sg('pzg_rc_since') || 0);
    var wait = function () { buildUi(); watch(); S.ev.push({ k: 'pg', d: JSON.stringify({ p: location.pathname, t: D.title.slice(0, 80) }) }); S.sched = setInterval(function () { snapTick(); flush(); }, 60); pull(); S.timer = setInterval(paintBar, 1000); S.vt = setInterval(function () { if (!S.run) return; var v = D.querySelectorAll('video'); for (var i = 0; i < v.length; i++) { if (!v[i].paused && !v[i].ended && v[i].readyState > 2 && !inUi(v[i])) { S.dirty = true; return; } } }, 1500); };
    if (D.body) wait(); else D.addEventListener('DOMContentLoaded', wait);
    setInterval(function () { ss('pzg_rc_since', String(S.since)); }, 1500);
  }
  function end(msg) {
    if (!S.run && !msg) return; S.run = false; clearInterval(S.timer); clearInterval(S.sched); if (S.obs) S.obs.disconnect();
    ss(K_RUN, null); ss('pzg_rc_since', null); destroyUi(); toast(msg || 'Remote help ended.');
  }

  /* ---------------------------------------------------------- entry points */
  function request(id) {
    if (S.run) return; S.id = +id; ss(K_ASK, String(S.id));
    api('mstate').then(function (j) { apply(j); if (j.st === 'requested') { if (D.body) consent(); else D.addEventListener('DOMContentLoaded', consent); } else if (j.st === 'active') { ss(K_RUN, String(S.id)); start(); } else ss(K_ASK, null); });
  }
  function resume() {
    var run = +(sg(K_RUN) || 0), ask = +(sg(K_ASK) || 0);
    if (run > 0) { S.id = run; api('mstate').then(function (j) { apply(j); if (j.st === 'active') start(); else ss(K_RUN, null); }); }
    else if (ask > 0) request(ask);
  }
  window.PZGRc = { request: request, resume: resume, version: 1 };
  if (sg(K_RUN) || sg(K_ASK)) resume();
})();
