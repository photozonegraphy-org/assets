/*!
 * admin_rc.js - Remote help, admin side (api/rc.php). Opens the viewer from a member's page on the security panel.
 * Admins only (the server checks again on every call). The member must say yes first; this window only shows what the member's page sends.
 */
(function () {
  'use strict';
  var CFG = window.PZG_SEC || {}, API = '/api/rc.php';
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function call(a, body) {
    body = body || {}; body.a = a;
    return fetch(API, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': CFG.csrf }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Bad answer (' + r.status + ')' }; }); });
  }
  function toast(m, bad) { var t = document.getElementById('toast'); if (!t) { alert(m); return; } t.textContent = m; t.hidden = false; t.className = 'toast' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4000); }
  function nonce() { var n = document.querySelector('script[nonce],style[nonce]'); return n ? (n.nonce || n.getAttribute('nonce') || '') : ''; }

  var V = null;      // the open viewer
  function open(uid, uname, level) {
    if (V) { toast('A remote session window is already open.', true); return; }
    call('astart', { user_id: uid, level: level }).then(function (j) {
      if (!j.ok) { toast(j.error || 'Could not ask.', true); return; }
      build(j.s, uid, uname, level);
      if (j.offline) toast('@' + uname + ' is offline. An email was sent. The request stays open for ' + (j.mins || 30) + ' minutes. Reopen it from Past sessions.');
    });
  }
  function resumeSession(sid, uname) { if (V) return; build(sid, 0, uname, 'view'); }

  function build(sid, uid, uname, level) {
    var o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#101316;color:#e8ecef;display:flex;flex-direction:column;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif';
    o.innerHTML =
      '<div id="rcTop" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:#181c20;border-bottom:1px solid #2a3037">' +
        '<b style="font-size:15px">Remote help: @' + e(uname) + '</b><span id="rcSt" style="padding:2px 9px;border-radius:99px;background:#2a3037;font-size:12.5px">Asking...</span><span id="rcTm" style="opacity:.8"></span>' +
        '<span style="flex:1"></span>' +
        '<label style="display:flex;align-items:center;gap:6px">Mode <select id="rcMode" style="background:#101316;color:#e8ecef;border:1px solid #3a424a;border-radius:6px;padding:4px 6px"><option value="point">Point (show the member)</option><option value="control">Control (click for them)</option></select></label>' +
        '<button id="rcReq" class="btn sm">Ask for control</button>' +
        '<button id="rcBack" class="btn sm" title="Back">&larr; Back</button><button id="rcFwd" class="btn sm" title="Forward">Forward &rarr;</button><button id="rcHome" class="btn sm">Home page</button>' +
        '<input id="rcGo" placeholder="/page to open" style="width:150px;background:#101316;color:#e8ecef;border:1px solid #3a424a;border-radius:6px;padding:5px 8px"><button id="rcGoB" class="btn sm">Open page</button>' +
        '<button id="rcRel" class="btn sm">Reload</button><button id="rcTop2" class="btn sm">Top</button><button id="rcUp" class="btn sm">Page up</button><button id="rcDn" class="btn sm">Page down</button><button id="rcBot" class="btn sm">Bottom</button>' +
        '<button id="rcCallV" class="btn sm" title="Ask the member for a voice call">Voice call</button><button id="rcCallC" class="btn sm" title="Ask the member for a voice and video call">Video call</button>' +
        '<button id="rcEnd" class="btn sm" style="background:#c4382c;border-color:#c4382c;color:#fff">End session</button><button id="rcClose" class="btn sm">Close window</button>' +
      '</div>' +
      '<div style="flex:1;min-height:0;display:flex">' +
        '<div id="rcStage" style="flex:1;min-width:0;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px;background:#0b0d0f"><div id="rcMsg" style="margin:auto;max-width:460px;text-align:center;color:#aab3bb;padding:40px 10px"></div></div>' +
        '<div style="width:330px;flex:none;display:flex;flex-direction:column;border-left:1px solid #2a3037;background:#14181c">' +
          '<div id="rcTabs" style="display:flex;border-bottom:1px solid #2a3037"></div>' +
          '<div id="rcPane" style="flex:1;min-height:0;overflow:auto;padding:12px"></div>' +
          '<div id="rcChatRow" style="display:flex;gap:6px;padding:8px;border-top:1px solid #2a3037"><input id="rcSay" maxlength="400" placeholder="Write to the member" style="flex:1;min-width:0;background:#101316;color:#e8ecef;border:1px solid #3a424a;border-radius:6px;padding:7px 9px"><button id="rcSayB" class="btn sm pri">Send</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(o);
    var $ = function (id) { return o.querySelector('#' + id); };
    var st = { loaded: false, loading: false, pending: null, lastHead: '', lastBody: '', cw: 0, ch: 0, aScroll: 0, sid: sid, since: 0, snap: 0, out: [], meta: {}, lv: 'view', rq: level, exp: 0, skew: 0, status: 'requested', chat: [], errs: [], zoom: 0, paused: false, snd: false, note: (function () { try { return localStorage.getItem('pzg_rc_note_' + sid) || ''; } catch (x) { return ''; } })(), diag: null, held: null, pages: [], log: [], vw: 0, vh: 0, sc: 1, my: 0, tab: 'chat', cur: 0, buf: '', bufT: 0, mm: null, ua: '', clicks: 0, keys: 0, alive: true, off: null };
    V = { o: o, st: st };
    var ifA = null, wrap = null, over = null, dot = null, strip = null;

    var tabs = [['chat', 'Chat'], ['tools', 'Tools'], ['issues', 'Issues'], ['info', 'Info'], ['log', 'Log']];
    function paintTabs() {
      $('rcTabs').innerHTML = tabs.map(function (t) { return '<button data-t="' + t[0] + '" style="flex:1;padding:9px 4px;border:0;border-bottom:2px solid ' + (st.tab === t[0] ? '#2fd18b' : 'transparent') + ';background:none;color:' + (st.tab === t[0] ? '#fff' : '#9aa4ad') + ';cursor:pointer;font:inherit">' + t[1] + (t[0] === 'issues' && st.errs.length ? ' (' + st.errs.length + ')' : '') + '</button>'; }).join('');
      $('rcChatRow').style.display = st.tab === 'chat' ? 'flex' : 'none';
    }
    $('rcTabs').onclick = function (ev) { var b = ev.target.closest('[data-t]'); if (b) { st.tab = b.dataset.t; paintTabs(); paintPane(); } };
    function paintPane() {
      var p = $('rcPane'), h = '';
      if (st.tab === 'chat') {
        h = st.chat.map(function (m) { return '<div style="margin:0 0 8px;text-align:' + (m.me ? 'right' : 'left') + '"><span style="display:inline-block;max-width:88%;padding:6px 10px;border-radius:12px;white-space:pre-wrap;word-break:break-word;text-align:left;background:' + (m.me ? '#0b6e5c' : '#252b31') + '">' + e(m.t) + '</span></div>'; }).join('') || '<div style="color:#8b949c">No messages yet.</div>';
      } else if (st.tab === 'tools') {
        var B = function (id, t, extra) { return '<button class="btn sm" data-tool="' + id + '" style="margin:0 6px 6px 0;' + (extra || '') + '">' + t + '</button>'; }, H = function (t) { return '<div style="color:#8b949c;margin:12px 0 6px;font-size:12.5px;text-transform:none">' + t + '</div>'; };
        h = '<div style="color:#8b949c">Every action below asks the member first. They see what is asked and choose.</div>' +
          H('Ask the member') + B('diag', 'Device details') + B('clear', 'Clear saved site data') +
          '<div style="display:flex;gap:6px;margin:0 0 6px"><input id="rcQ" maxlength="200" placeholder="A yes or no question" style="flex:1;min-width:0;background:#101316;color:#e8ecef;border:1px solid #3a424a;border-radius:6px;padding:6px 8px"><button class="btn sm" data-tool="q">Ask</button></div>' +
          (st.diag ? H('Device details the member shared') + Object.keys(st.diag).map(function (k) { var v = st.diag[k]; return '<div style="display:flex;gap:8px;padding:4px 0;border-bottom:1px solid #2a3037"><span style="width:70px;color:#8b949c;flex:none">' + e(k) + '</span><span style="word-break:break-word">' + e(Array.isArray(v) ? v.join('; ') : v) + '</span></div>'; }).join('') : '') +
          H('Go to a page (needs control)') + [['/', 'Home'], ['/pricing', 'Pricing'], ['/contact', 'Contact'], ['/cloud', 'Cloud'], ['/transfer', 'Transfer']].map(function (x) { return '<button class="btn sm" data-go="' + x[0] + '" style="margin:0 6px 6px 0">' + x[1] + '</button>'; }).join('') +
          (st.pages.length ? H('Pages the member visited') + st.pages.slice().reverse().filter(function (v, i, a) { return v && a.indexOf(v) === i; }).map(function (v) { return '<button class="btn sm" data-go="' + e(v) + '" style="margin:0 6px 6px 0">' + e(v) + '</button>'; }).join('') : '') +
          H('Quick replies') + ['One moment, I am looking.', 'Please do not close this tab.', 'Could you try that again?', 'Please refresh the page and tell me what you see.', 'It is fixed now. Please check.'].map(function (t, i) { return B('qr' + i, e(t), 'text-align:left;display:block;width:100%'); }).join('') +
          H('Mirror') + B('fit', 'Fit') + B('z100', '100%') + B('zin', 'Zoom +') + B('zout', 'Zoom -') + B('pause', st.paused ? 'Resume mirror' : 'Pause mirror') + B('snd', st.snd ? 'Sound on' : 'Sound off') +
          H('Notes (kept in this browser only)') + '<textarea id="rcNote" rows="5" style="width:100%;box-sizing:border-box;background:#101316;color:#e8ecef;border:1px solid #3a424a;border-radius:6px;padding:7px 9px;font:inherit">' + e(st.note || '') + '</textarea>' + B('dl', 'Download notes and log');
      } else if (st.tab === 'issues') {
        h = '<div style="color:#8b949c;margin-bottom:8px">Script errors and console errors seen in the member\'s tab during this session.</div>' + (st.errs.map(function (x) { return '<div style="padding:6px 0;border-bottom:1px solid #2a3037;word-break:break-word"><span style="color:#8b949c">' + e(x.at) + '</span> ' + e(x.t) + '</div>'; }).join('') || '<div style="color:#8b949c">None so far.</div>');
      } else if (st.tab === 'info') {
        var m = st.meta || {}, row = function (a, b) { return '<div style="display:flex;gap:8px;padding:5px 0;border-bottom:1px solid #2a3037"><span style="width:96px;color:#8b949c;flex:none">' + a + '</span><span style="word-break:break-word">' + e(b) + '</span></div>'; };
        h = row('Page', m.u || '') + row('Title', m.t || '') + row('Window', (st.vw || 0) + ' x ' + (st.vh || 0)) + row('Page height', m.dh || '') + row('Member allows', st.lv === 'control' ? 'View and control' : 'View only') + row('Clicks sent', st.clicks) + row('Keys sent', st.keys) + row('Browser', st.ua) + row('Pages visited', st.pages.join('  >  '));
      } else {
        h = st.log.map(function (x) { return '<div style="padding:5px 0;border-bottom:1px solid #2a3037"><span style="color:#8b949c">' + e(x.at) + '</span> ' + e(x.t) + '</div>'; }).join('') || '<div style="color:#8b949c">Nothing yet.</div>';
      }
      p.innerHTML = h; if (st.tab === 'chat') p.scrollTop = p.scrollHeight;
    }

    function ask(a, t) { if (st.lv !== 'control' && false) return; st.out.push({ k: 'ask', d: JSON.stringify({ a: a, t: t || '' }) }); lg('Asked the member: ' + ({ diag: 'device details', clear: 'clear saved site data', q: t })[a] + '. Waiting for the answer.'); toast('Asked. The member decides.'); }
    function beep() { try { var c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 660; g.gain.value = .05; o.start(); setTimeout(function () { o.stop(); c.close(); }, 140); } catch (x) { } }
    $('rcPane').addEventListener('input', function (ev) { if (ev.target.id === 'rcNote') { st.note = ev.target.value; try { localStorage.setItem('pzg_rc_note_' + sid, st.note); } catch (x) { } } });
    $('rcPane').addEventListener('click', function (ev) {
      var g = ev.target.closest('[data-go]'); if (g) { if (!needCtl()) return; st.out.push({ k: 'goto', d: g.dataset.go }); lg('Opened ' + g.dataset.go); return; }
      var b = ev.target.closest('[data-tool]'); if (!b) return; var t = b.dataset.tool;
      if (t === 'diag' || t === 'clear') ask(t);
      else if (t === 'q') { var q = ($('rcQ').value || '').trim(); if (q) { ask('q', q); st.chat.push({ me: 1, t: 'Question: ' + q }); $('rcQ').value = ''; } }
      else if (/^qr\d$/.test(t)) { var m = b.textContent; st.chat.push({ me: 1, t: m }); st.out.push({ k: 'say', d: m }); }
      else if (t === 'fit') { st.zoom = 0; fit(); } else if (t === 'z100') { st.zoom = 1; fit(); }
      else if (t === 'zin') { st.zoom = Math.min(3, (st.zoom || st.sc) * 1.2); fit(); } else if (t === 'zout') { st.zoom = Math.max(.25, (st.zoom || st.sc) / 1.2); fit(); }
      else if (t === 'pause') { st.paused = !st.paused; if (!st.paused && st.held) { var h = st.held; st.held = null; showHtml(h); } paintPane(); }
      else if (t === 'snd') { st.snd = !st.snd; paintPane(); }
      else if (t === 'dl') { var txt = 'Remote help with @' + uname + '\n\nNotes\n' + (st.note || '-') + '\n\nLog\n' + st.log.map(function (x) { return x.at + ' ' + x.t; }).join('\n') + '\n'; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'remote-help-' + uname + '.txt'; document.body.appendChild(a); a.click(); a.remove(); }
    });
    function lg(t) { st.log.push({ at: new Date().toLocaleTimeString(), t: t }); if (st.tab === 'log') paintPane(); }
    paintTabs(); paintPane();

    /* ---- the stage: two frames, the new copy loads behind the old one so nothing flickers */
    function mkFrame() { var f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('scrolling', 'no'); f.style.cssText = 'position:absolute;left:0;top:0;border:0;background:#fff;transform-origin:0 0'; return f; }
    function stage() {
      if (wrap) return;
      var m0 = $('rcMsg'); if (m0) m0.remove();
      wrap = document.createElement('div'); wrap.style.cssText = 'position:relative;background:#fff;box-shadow:0 8px 40px rgba(0,0,0,.5);flex:none;overflow:hidden';
      ifA = mkFrame();
      over = document.createElement('div'); over.tabIndex = 0; over.style.cssText = 'position:absolute;inset:0;outline:none;z-index:3';
      dot = document.createElement('div'); dot.style.cssText = 'position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:rgba(47,209,139,.85);border:2px solid #fff;pointer-events:none;z-index:4;display:none';
      wrap.appendChild(ifA); wrap.appendChild(over); wrap.appendChild(dot); $('rcStage').appendChild(wrap);
      wireOver();
    }
    function fit() {
      if (!wrap) return; var vw = st.cw || st.vw || 1280, vh = st.ch || st.vh || 720, box = $('rcStage'), aw = box.clientWidth - 28, ah = box.clientHeight - 28;
      st.sc = st.zoom ? st.zoom : Math.min(2, aw / vw, ah / vh); if (!isFinite(st.sc) || st.sc <= 0) st.sc = 1;
      var W = Math.round(vw * st.sc) + 'px', H = Math.round(vh * st.sc) + 'px';
      if (wrap.style.width !== W) wrap.style.width = W; if (wrap.style.height !== H) wrap.style.height = H;
      ifA.style.width = vw + 'px'; ifA.style.height = vh + 'px'; ifA.style.transform = 'scale(' + st.sc + ')';
    }
    window.addEventListener('resize', fit);
    /* The first copy loads the frame. Every later copy is patched into it (head only when it changed), so there is no reload, no flash and the scroll position stays. */
    var CSSX = '<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}</style>';
    function parts(html) {
      var n = nonce(); if (n) html = html.replace(/<style(?=[\s>])/g, '<style nonce="' + n + '"');
      var hm = html.match(/<html([^>]*)>/i), hd = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i), bm = html.match(/<body([^>]*)>([\s\S]*)<\/body>/i);
      return { full: html, ha: hm ? hm[1] : '', head: hd ? hd[1] : '', ba: bm ? bm[1] : '', body: bm ? bm[2] : '' };
    }
    function copyAttrs(target, attrStr) {
      var t = document.createElement('div'); t.innerHTML = '<i ' + attrStr + '></i>'; var src = t.firstChild, i;
      for (i = target.attributes.length - 1; i >= 0; i--) { var nm = target.attributes[i].name; if (!src.hasAttribute(nm)) target.removeAttribute(nm); }
      for (i = 0; i < src.attributes.length; i++) { var a = src.attributes[i]; if (target.getAttribute(a.name) !== a.value) target.setAttribute(a.name, a.value); }
    }
    function innerScroll() { try { [].forEach.call(ifA.contentDocument.querySelectorAll('[data-rc-st]'), function (n) { var v = n.getAttribute('data-rc-st').split(','); n.scrollTop = +v[0] || 0; n.scrollLeft = +v[1] || 0; }); } catch (x) { } }
    function setScroll() { innerScroll(); try { var d = ifA.contentDocument, se = d.scrollingElement || d.documentElement; var sx = st.cx != null && Date.now() - st.aScroll < 1800 ? st.cx : (st.meta.sx || 0); if (Math.abs(se.scrollTop - st.cur) > 1 || Math.abs(se.scrollLeft - sx) > 1) se.scrollTo({ top: st.cur, left: sx, behavior: 'instant' }); } catch (x) { } }

    /* Only what changed is touched: unchanged elements stay as they are (no reload of pictures, no flicker, scroll and hover stay). */
    function sameAttrs(a, b) {
      var i, n;
      for (i = a.attributes.length - 1; i >= 0; i--) { n = a.attributes[i].name; if (!b.hasAttribute(n)) a.removeAttribute(n); }
      for (i = 0; i < b.attributes.length; i++) { var t = b.attributes[i]; if (a.getAttribute(t.name) !== t.value) { try { a.setAttribute(t.name, t.value); } catch (x) { } } }
    }
    function morph(from, to) {
      var f = from.firstChild, t = to.firstChild, nx;
      while (t) {
        nx = t.nextSibling;
        if (!f) { from.appendChild(t); }
        else if (f.nodeType !== t.nodeType || (f.nodeType === 1 && f.nodeName !== t.nodeName)) { from.replaceChild(t, f); f = t.nextSibling; }
        else if (t.nodeType === 3 || t.nodeType === 8) { if (f.nodeValue !== t.nodeValue) f.nodeValue = t.nodeValue; f = f.nextSibling; }
        else {
          if (f.nodeName === 'IMG' && f.getAttribute('src') === t.getAttribute('src') && f.getAttribute('srcset') === t.getAttribute('srcset')) { var keep = f.getAttribute('src'); sameAttrs(f, t); if (keep != null && f.getAttribute('src') !== keep) f.setAttribute('src', keep); }
          else sameAttrs(f, t);
          if (f.nodeName === 'INPUT' || f.nodeName === 'TEXTAREA' || f.nodeName === 'SELECT') { try { if (f.nodeName === 'INPUT' && /^(checkbox|radio)$/i.test(f.type)) f.checked = t.hasAttribute('checked'); else if (f.nodeName === 'INPUT') f.value = t.getAttribute('value') || ''; } catch (x) { } }
          if (f.nodeName === 'STYLE' || f.nodeName === 'SVG' || f.nodeName === 'svg') { if (f.innerHTML !== t.innerHTML) f.innerHTML = t.innerHTML; }
          else morph(f, t);
          f = f.nextSibling;
        }
        t = nx;
      }
      while (f) { nx = f.nextSibling; from.removeChild(f); f = nx; }
    }
    function showHtml(html) {
      if (st.paused) { st.held = html; return; }
      var gap = 1100 - (Date.now() - st.aScroll);
      if (st.loaded && gap > 0) { st.deferred = html; if (!st.defT) st.defT = setTimeout(function () { st.defT = 0; var h = st.deferred; st.deferred = null; if (h && st.alive) showHtml(h); }, gap + 20); return; }
      stage(); fit(); var p = parts(html);
      if (!st.loaded) {
        st.pending = p;
        if (st.loading) return; st.loading = true;
        ifA.onload = function () { st.loading = false; st.loaded = true; ifA.onload = null; var q = st.pending; st.pending = null; st.lastHead = q.head; st.lastBody = q.body; setScroll(); };
        ifA.srcdoc = p.full.replace('</head>', CSSX + '</head>'); return;
      }
      try {
        var d = ifA.contentDocument; if (!d || !d.body) return;
        if (p.head !== st.lastHead) { d.head.innerHTML = p.head + CSSX; st.lastHead = p.head; }
        copyAttrs(d.documentElement, p.ha); copyAttrs(d.body, p.ba);
        if (p.body !== st.lastBody) { var tp = d.createElement('template'); tp.innerHTML = p.body; morph(d.body, tp.content); st.lastBody = p.body; }
        setScroll();
      } catch (x) { st.loaded = false; st.loading = false; showHtml(html); }
    }
    function scrollFront(y) { try { var d = ifA.contentDocument; (d.scrollingElement || d.documentElement).scrollTop = y; } catch (x) { } }
    function unz(b64) {
      var bin = atob(b64), u = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var ds = new DecompressionStream('gzip'), w = ds.writable.getWriter(); w.write(u); w.close(); return new Response(ds.readable).text();
    }
    function note(t) { if (wrap) { wrap.style.display = 'none'; } var m = $('rcStage').querySelector('#rcMsg'); if (!m) { m = document.createElement('div'); m.id = 'rcMsg'; m.style.cssText = 'margin:auto;max-width:460px;text-align:center;color:#aab3bb;padding:40px 10px'; $('rcStage').appendChild(m); } m.innerHTML = t; }
    function unnote() { var m = $('rcStage').querySelector('#rcMsg'); if (m) m.remove(); if (wrap) wrap.style.display = ''; }
    note('Waiting for @' + e(uname) + ' to answer. They get the request within about 15 seconds.<br><small style="color:#7b848c">The request ends by itself after 3 minutes.</small>');

    /* ---- what the admin does on the stage */
    function xy(ev) { var r = over.getBoundingClientRect(); return { x: Math.round((ev.clientX - r.left) / st.sc), y: Math.round((ev.clientY - r.top) / st.sc) }; }
    function mode() { return $('rcMode').value; }
    var lastP = 0;
    function wireOver() {
      over.onmousemove = function (ev) { var n = Date.now(); if (n - lastP < 90) return; lastP = n; var p = xy(ev); st.out.push({ k: 'ptr', d: JSON.stringify(p) }); };
      over.onclick = function (ev) {
        over.focus(); var p = xy(ev);
        if (mode() === 'control' && st.lv === 'control') st.out.push({ k: 'click', d: JSON.stringify(p) });
        else { var t = ev.shiftKey ? (prompt('Text to show next to the mark (optional)', '') || '') : ''; st.out.push({ k: 'hl', d: JSON.stringify({ x: p.x, y: p.y, t: t }) }); }
      };
      over.onwheel = function (ev) {
        ev.preventDefault(); var p = xy(ev), f = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? (st.ch || 600) : 1, dx = ev.deltaX * f / st.sc, dy = ev.deltaY * f / st.sc;
        st.aScroll = Date.now(); var md = localScroll(p.x, p.y, dx, dy); st.wmode = md;
        st.wx = p.x; st.wy = p.y; st.wdx = (st.wdx || 0) + dx; st.wdy = (st.wdy || 0) + dy;      // sent together every 40 ms
        if (!over.wp) over.wp = setTimeout(function () { over.wp = 0; if (st.wmode === 'doc') st.out.push({ k: 'scroll', d: JSON.stringify({ y: Math.round(st.cur), x: Math.round(st.cx || 0) }) }); else st.out.push({ k: 'wheel', d: JSON.stringify({ x: st.wx, y: st.wy, dx: Math.round(st.wdx), dy: Math.round(st.wdy) }) }); st.wdx = 0; st.wdy = 0; st.aScroll = Date.now(); }, 40);
      };
      over.onkeydown = function (ev) {
        if (mode() !== 'control' || st.lv !== 'control') return;
        if (ev.ctrlKey || ev.metaKey) return;
        if (ev.key === ' ') { ev.preventDefault(); st.buf += ' '; clearTimeout(st.bufT); st.bufT = setTimeout(flushBuf, 70); }
        else if (ev.key.length === 1) { ev.preventDefault(); st.buf += ev.key; clearTimeout(st.bufT); st.bufT = setTimeout(flushBuf, 70); }
        else if (['Backspace', 'Enter', 'Tab', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(ev.key) >= 0) { ev.preventDefault(); flushBuf(); st.out.push({ k: 'key', d: JSON.stringify({ k: ev.key }) }); }
      };
      over.onpaste = function (ev) { if (mode() !== 'control' || st.lv !== 'control') return; ev.preventDefault(); var t = (ev.clipboardData || window.clipboardData).getData('text'); if (t) st.out.push({ k: 'text', d: t.slice(0, 500) }); };
    }
    function localScroll(x, y, dx, dy) {      // the same rule the member's page uses, so the copy moves at once
      try {
        var d = ifA.contentDocument, w = ifA.contentWindow, n = d.elementFromPoint(x, y), se = d.scrollingElement || d.documentElement;
        while (n && n !== d.body && n !== d.documentElement) {
          var cs = w.getComputedStyle(n), oy = /(auto|scroll|overlay)/.test(cs.overflowY), ox = /(auto|scroll|overlay)/.test(cs.overflowX);
          if (dy && oy && n.scrollHeight > n.clientHeight + 1 && ((dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) || (dy < 0 && n.scrollTop > 0))) { n.scrollTop += dy; return 'in'; }
          if (dx && ox && n.scrollWidth > n.clientWidth + 1 && ((dx > 0 && n.scrollLeft + n.clientWidth < n.scrollWidth - 1) || (dx < 0 && n.scrollLeft > 0))) { n.scrollLeft += dx; return 'in'; }
          n = n.parentElement;
        }
        var bo = w.getComputedStyle(d.body).overflowY, ho = w.getComputedStyle(d.documentElement).overflowY; if (bo === 'hidden' || ho === 'hidden') return '';
        var ty = Math.max(0, Math.min(se.scrollHeight - se.clientHeight, se.scrollTop + dy)), tx = Math.max(0, se.scrollLeft + dx); se.scrollTo({ top: ty, left: tx, behavior: 'instant' }); st.cur = se.scrollTop; st.cx = se.scrollLeft; return 'doc';
      } catch (e) { return ''; }
    }
    function flushBuf() { if (st.buf) { st.out.push({ k: 'text', d: st.buf }); st.buf = ''; } }
    function cursorStyle() { if (over) over.style.cursor = (mode() === 'control' && st.lv === 'control') ? 'crosshair' : 'default'; }
    $('rcMode').onchange = function () { if (mode() === 'control' && st.lv !== 'control') { toast('The member allowed view only. Use "Ask for control".', true); $('rcMode').value = 'point'; } cursorStyle(); };
    $('rcReq').onclick = function () { st.out.push({ k: 'reqctl', d: '' }); lg('Asked the member for control.'); toast('Asked. The member decides.'); };
    $('rcGoB').onclick = function () { var p = $('rcGo').value.trim().replace(/^https?:\/\/([a-z0-9.-]*\.)?photozonegraphy\.com/i, ''); if (!p) return; if (p[0] !== '/') p = '/' + p; if (st.lv !== 'control') { toast('Needs control. The member allowed view only.', true); return; } st.out.push({ k: 'goto', d: p }); lg('Opened ' + p); };
    $('rcRel').onclick = function () { if (st.lv !== 'control') { toast('Needs control. The member allowed view only.', true); return; } st.out.push({ k: 'reload', d: '' }); lg('Reloaded the page.'); };
    function needCtl() { if (st.lv !== 'control') { toast('Needs control. The member allowed view only.', true); return false; } return true; }
    function nav(a) { if (!needCtl()) return; st.out.push({ k: 'nav', d: JSON.stringify({ a: a }) }); lg('Pressed ' + ({ back: 'Back', fwd: 'Forward', home: 'Home page' })[a] + '.'); }
    $('rcBack').onclick = function () { nav('back'); }; $('rcFwd').onclick = function () { nav('fwd'); }; $('rcHome').onclick = function () { nav('home'); };
    function jump(y) { st.cur = Math.max(0, y); st.aScroll = Date.now(); scrollFront(st.cur); st.out.push({ k: 'scroll', d: JSON.stringify({ y: Math.round(st.cur), x: 0 }) }); }
    $('rcUp').onclick = function () { jump(st.cur - .85 * (st.ch || st.vh || 700)); }; $('rcDn').onclick = function () { jump(st.cur + .85 * (st.ch || st.vh || 700)); }; $('rcBot').onclick = function () { jump(1e7); };
    $('rcGo').onkeydown = function (ev) { if (ev.key === 'Enter') $('rcGoB').click(); };
    $('rcTop2').onclick = function () { st.cur = 0; st.aScroll = Date.now(); scrollFront(0); st.out.push({ k: 'scroll', d: JSON.stringify({ y: 0 }) }); };
    function sendSay() { var t = $('rcSay').value.trim(); if (!t) return; $('rcSay').value = ''; st.chat.push({ me: 1, t: t }); st.out.push({ k: 'say', d: t }); paintPane(); }
    $('rcSayB').onclick = sendSay; $('rcSay').onkeydown = function (ev) { if (ev.key === 'Enter') sendSay(); };
    $('rcEnd').onclick = function () { if (!confirm('End this remote session for the member too?')) return; call('aend', { s: st.sid }).then(function (j) { lg('You ended the session.'); finish('You ended the session.'); }); };
    $('rcClose').onclick = function () { if (st.status === 'active' && !confirm('Close the window? The session keeps running until the time is up or you end it. You can open it again from the Remote help list.')) return; closeV(); };

    function paintTop() {
      var s = st.status, lab = { requested: 'Waiting for the member', active: st.off != null && st.off > 12 ? 'Waiting for the member\'s page (' + st.off + 's)' : (st.lv === 'control' ? 'Live - view and control' : 'Live - view only'), ended: 'Ended', declined: 'Declined', expired: 'No answer' }[s] || s;
      var b = $('rcSt'); b.textContent = lab; b.style.background = s === 'active' ? (st.off != null && st.off > 12 ? '#7a5b12' : '#0b6e5c') : (s === 'requested' ? '#2a3037' : '#5a2a26');
      if (s === 'active') { var left = Math.max(0, st.exp - (Math.floor(Date.now() / 1000) + st.skew)); $('rcTm').textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) + ' left'; } else $('rcTm').textContent = '';
      $('rcReq').style.display = (s === 'active' && st.lv !== 'control') ? '' : 'none';
      var ctl = st.lv === 'control'; ['rcGo', 'rcGoB', 'rcRel'].forEach(function (i) { $(i).style.opacity = ctl ? '1' : '.45'; });
      $('rcEnd').style.display = (s === 'active' || s === 'requested') ? '' : 'none';
      if (s === 'active') {
        var wantCtl = st.lv === 'control'; if (st.prevCtl !== wantCtl) { st.prevCtl = wantCtl; $('rcMode').value = wantCtl ? 'control' : 'point'; cursorStyle(); }
        var sp = $('rcStrip'); if (!sp) { sp = document.createElement('div'); sp.id = 'rcStrip'; sp.style.cssText = 'padding:6px 14px;font-size:13px;background:#1d2227;border-bottom:1px solid #2a3037;color:#c9d1d8'; $('rcTop').insertAdjacentElement('afterend', sp); }
        sp.innerHTML = wantCtl ? 'Control is on. Clicks, typing and Open page act on the member\'s tab. Choose "Point" to only show things.' : '<span style="color:#ffb4a8">* The member allowed view only.</span> Clicks only mark a spot. Press "Ask for control" and the member can allow it.';
      } else { var sp2 = $('rcStrip'); if (sp2) sp2.remove(); }
    }
    function finish(why) { if (!st.alive) return; st.alive = false; flushBuf(); note('<b style="color:#fff">' + e(why) + '</b><br><small style="color:#7b848c">The copy of the member\'s page was deleted. The chat above stays until you close this window.</small>'); paintTop(); }
    function closeV() { st.alive = false; if (st.callObj) { try { st.callObj.hangup(true); } catch (x) { } } window.removeEventListener('resize', fit); o.remove(); V = null; }
    function startCall(kind) {      // the member must accept; the call is not recorded; the sound goes straight between the two browsers
      if (!window.PZRCCall || !window.PZRCCall.supported()) { toast('This browser cannot make calls.', true); return; }
      if (st.status !== 'active') { toast('The member has not allowed the session yet.', true); return; }
      if (st.callObj && st.callObj.alive) { toast('A call is already running.', true); return; }
      lg('Asked the member for a ' + kind + ' call.');
      st.callObj = window.PZRCCall.admin({ kind: kind, title: 'Call with @' + uname, initial: uname, api: function (a, b) { b = b || {}; b.s = sid; return call(a, b); }, onEnd: function (msg) { lg(msg); if (st.callObj && !st.callObj.alive) { var r = st.callObj.ui && st.callObj.ui.root; if (r) r.remove(); st.callObj = null; } } });
    }
    $('rcCallV').onclick = function () { startCall('voice'); }; $('rcCallC').onclick = function () { startCall('video'); };

    var errAt = 0;
    function handle(ev) {
      var d = {}; try { d = JSON.parse(ev.data); } catch (x) { d = {}; }
      switch (ev.kind) {
        case 'chat': st.chat.push({ me: 0, t: String(ev.data) }); if (st.snd) beep(); if (st.tab === 'chat') paintPane(); else { toast('Member: ' + String(ev.data).slice(0, 80)); } break;
        case 'err': st.errs.push({ at: new Date().toLocaleTimeString(), t: String(ev.data) }); paintTabs(); if (st.tab === 'issues') paintPane(); break;
        case 'scroll': if (d.y != null && Date.now() - st.aScroll > 1800) { st.cur = +d.y; scrollFront(st.cur); } break;
        case 'mm': if (dot && d.x != null) { dot.style.display = 'block'; dot.style.left = (d.x * st.sc) + 'px'; dot.style.top = (d.y * st.sc) + 'px'; } break;
        case 'pg': st.pages.push(d.p || ''); if (st.pages.length > 8) st.pages.shift(); lg('Member opened ' + (d.p || '') + (d.t ? ' (' + d.t + ')' : '')); if (st.tab === 'info') paintPane(); break;
        case 'acc': lg('The member allowed ' + (ev.data === 'control' ? 'view and control' : 'view only') + '.'); break;
        case 'lvl': lg('The member set: ' + (ev.data === 'control' ? 'control on' : 'control off') + '.'); toast(ev.data === 'control' ? 'The member turned control on.' : 'The member turned control off.'); break;
        case 'ext': lg('The member added 15 minutes.'); break;
        case 'perm':
          if (d.a === 'diag') { if (d.ok) { st.diag = d.v || {}; lg('The member shared device details.'); toast('Device details received. See Tools.'); } else lg('The member did not share device details' + (d.v === 'busy' ? ' (busy)' : '') + '.'); }
          else if (d.a === 'clear') lg(d.ok ? 'The member cleared saved site data. The page reloads.' : 'The member said no to clearing saved site data.');
          else if (d.a === 'q') { st.chat.push({ me: 0, t: 'Answer: ' + (d.v === 'yes' ? 'Yes' : d.v === 'no' ? 'No' : 'not now') }); lg('Answer to the question: ' + d.v); if (st.tab === 'chat') paintPane(); }
          if (st.tab === 'tools') paintPane(); break;
        case 'end': break;
      }
    }
    var pushing = false;
    function push() {      // the admin's actions go out at once and never wait for the page copy
      if (!st.alive || pushing || !st.out.length) return; flushBuf();
      pushing = true; call('apush', { s: st.sid, ev: st.out.splice(0, 30) }).then(function (j) { if (j && j.ok) { st.lv = j.lv; st.rq = j.rq; } }).catch(function () { }).then(function () { pushing = false; });
    }
    setInterval(push, 45);
    function pull() {      // answers the moment the member's page sends something (the server holds the request for up to 5 seconds)
      if (!st.alive) return;
      var failed = false;
      call('apoll', { s: st.sid, since: st.since, snap: st.snap, wait: 1 }).then(function (j) {
        if (!st.alive) return;
        if (!j.ok) { if (j.gone) { finish('This session no longer exists.'); } else failed = true; return; }
        var was = st.status; st.status = j.st; st.lv = j.lv; st.rq = j.rq; st.exp = j.exp; st.skew = (j.now || 0) - Math.floor(Date.now() / 1000); st.off = j.off; st.vw = j.vw; st.vh = j.vh; st.ua = j.ua || ''; st.clicks = j.clicks; st.keys = j.keys;
        (j.ev || []).forEach(function (x) { st.since = Math.max(st.since, +x.id); handle(x); });
        if (j.st === 'active') {
          if (was !== 'active') { unnote(); lg('Session started (' + (j.lv === 'control' ? 'view and control' : 'view only') + ').'); }
          if (j.meta) { try { st.meta = JSON.parse(j.meta) || {}; } catch (x) { st.meta = {}; } if (st.meta.cw) { st.cw = st.meta.cw; st.ch = st.meta.ch; } }
          if (j.seq != null && j.seq > st.snap) {
            st.snap = j.seq; var mt = st.meta;
            if (mt.private) note('The member is on a private page (sign-in, settings, checkout or mailbox).<br><small style="color:#7b848c">The view is paused and nothing can be controlled here.</small>');
            else if (mt.big) note('This page is too large to mirror.');
            else if (j.html) {
              var mySeq = j.seq;
              Promise.resolve(mt.z ? unz(j.html) : j.html).then(function (h) { if (!st.alive || mySeq < st.snap) return; unnote(); st.shown = 1; if (!wrap && mt.sy != null) st.cur = mt.sy; else if (Date.now() - st.aScroll > 1800 && mt.sy != null) st.cur = mt.sy; showHtml(h); })
                .catch(function () { lg('A copy of the page could not be read.'); });
            }
          }
          if (!st.shown && j.st === 'active') { if (!st.waitT) st.waitT = Date.now(); if (!wrap && Date.now() - st.waitT > 2500) note('Waiting for the first copy of the member\'s page...<br><small style="color:#7b848c">If this stays, see the Issues tab.</small>'); }
          cursorStyle(); fit();
        } else if (j.st === 'declined') finish('@' + uname + ' declined the request.');
        else if (j.st === 'expired') finish('No answer. The request ended.');
        else if (j.st === 'ended') finish(({ time: 'The time is up.', member: 'The member stopped the session.', admin: 'You ended the session.', gone: 'The member closed the page.' })[j.why] || 'The session ended.');
        paintTop();
      }).catch(function () { failed = true; }).then(function () { if (st.alive) setTimeout(pull, failed ? 900 : 15); });
    }
    setInterval(function () { if (st.alive) paintTop(); }, 1000);
    paintTop(); pull();
  }

  /* ---- the "Remote help" list on the security panel */
  function list(view, head) {
    call('alist').then(function (j) {
      var rows = (j.rows || []);
      var h = head('Remote help', 'Sessions where an admin looked at, or worked in, a member\'s open tab. Start one from the member\'s page. Admins only. The member always has to say yes first.', '');
      h += '<div class="card flush"><div class="tw"><table class="t"><thead><tr><th>When</th><th>Member</th><th>Admin</th><th>Status</th><th>Allowed</th><th>Minutes</th><th>Clicks</th><th>Keys</th><th></th></tr></thead><tbody>' +
        (rows.map(function (r) {
          return '<tr><td>' + e(r.created_at) + '</td><td><a href="#users/' + e(r.user_id) + '">@' + e(r.username || r.user_id) + '</a></td><td>@' + e(r.admin_name || r.admin_id) + '</td><td><span class="badge b-' + (r.status === 'active' ? 'good' : r.status === 'requested' ? 'warn' : 'bad') + '">' + e(r.status) + '</span> ' + e(r.end_reason || '') + '</td><td>' + (r.status === 'requested' ? '-' : (r.level === 'control' ? 'View and control' : 'View only')) + '</td><td>' + e(r.total_min) + '</td><td>' + e(r.n_click) + '</td><td>' + e(r.n_key) + '</td><td>' + ((r.status === 'active' || r.status === 'requested') ? '<button class="btn sm" data-rcres="' + e(r.id) + '|' + e(r.username || '') + '">Open</button>' : '') + (r.accepted_at ? ' <button class="btn sm" data-rclog="' + e(r.id) + '">Details</button>' : '') + '</td></tr>';
        }).join('') || '<tr><td colspan="9" class="muted">No sessions yet.</td></tr>') + '</tbody></table></div></div>';
      view.innerHTML = h;
    });
  }
  function showLog(id) {
    call('alog', { s: id }).then(function (j) {
      if (!j.ok) { toast(j.error || 'Could not load.', true); return; }
      var o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
      var label = { acc: 'Allowed', lvl: 'Control', ext: 'Time', chat: 'Member chat', say: 'Support chat', goto: 'Opened page', nav: 'Navigation', reload: 'Reload', reqctl: 'Asked for control', req: 'Request', tool: 'Tool', page: 'Page' };
      o.innerHTML = '<div style="background:#fff;color:#14181d;width:100%;max-width:640px;max-height:90vh;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;font:14px/1.45 system-ui,sans-serif"><div style="padding:14px 18px;border-bottom:1px solid #e3e6e8;display:flex;gap:10px;align-items:center"><b style="flex:1;font-size:16px">Session ' + e(id) + ' - what was recorded</b><button class="btn sm" data-x>Close</button></div><div style="padding:12px 18px;overflow:auto">' +
        '<div style="color:#b3392c;margin:0 0 10px">* Kept for 90 days. Page copies, typed text and click spots are never saved. Summary email to the member: ' + (j.mailed === 1 ? 'sent' : j.mailed === 0 ? 'could not be sent' : 'not sent') + '.</div>' +
        ((j.rows || []).map(function (r) { return '<div style="padding:5px 0;border-bottom:1px solid #eef0f1"><span style="color:#6b747c">' + e(String(r.at).slice(11, 19)) + '</span> <b>' + e(label[r.kind] || r.kind) + '</b> ' + e(r.text) + '</div>'; }).join('') || '<div style="color:#6b747c">Nothing recorded.</div>') + '</div></div>';
      o.onclick = function (ev) { if (ev.target === o || ev.target.hasAttribute('data-x')) o.remove(); }; document.body.appendChild(o);
    });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-rcstart],[data-rcres],[data-rclog]'); if (!b) return; if (b.dataset.rclog) { showLog(+b.dataset.rclog); return; }
    if (b.dataset.rcstart) { var p = b.dataset.rcstart.split('|'); if (!confirm('Ask @' + p[2] + ' for remote help (' + (p[0] === 'control' ? 'view and control' : 'view only') + ')? They see a window and choose.')) return; open(+p[1], p[2], p[0]); }
    else { var q = b.dataset.rcres.split('|'); resumeSession(+q[0], q[1]); }
  });
  window.PZGRc = { open: open, list: list };
})();
