/* admin_livechat.js - the "Live Chat" tab of admin_contact (staff side).
   Needs: <div id="panel-livechat" class="panel"><div id="lcxRoot"></div></div> and window.PZG_LC_ADMIN = { ajax, csrf, open?, tab? }.
   Optional dashboard card: <div id="lcxDash"></div>.
   Privacy: the server decides what each role may see. This file only shows what it is given. */
(function () {
  'use strict';
  var CFG = window.PZG_LC_ADMIN || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var N = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var rid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var DUR = function (s) { s = Math.round(+s || 0); if (!s) return '-'; if (s < 60) return s + 's'; var m = Math.floor(s / 60); if (m < 60) return m + 'm ' + (s % 60) + 's'; var h = Math.floor(m / 60); return h < 24 ? h + 'h ' + (m % 60) + 'm' : Math.floor(h / 24) + 'd ' + (h % 24) + 'h'; };
  var AGO = function (ts) { var d = Math.max(0, Date.now() / 1000 - ts); if (d < 45) return 'now'; if (d < 3600) return Math.round(d / 60) + 'm'; if (d < 86400) return Math.round(d / 3600) + 'h'; return Math.round(d / 86400) + 'd'; };
  var IC = { inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>', mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', back: '<path d="m15 18-6-6 6-6"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>', send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>' };
  var ic = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; };
  var FLAG = function (cc) { return (cc && cc.length === 2) ? String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); })) : ''; };
  var PRI = ['Normal', 'Low', 'High', 'Urgent'];

  var S = { me: null, agents: [], settings: {}, canned: [], topics: [], mailUrl: '', tz: 'UTC', tab: 'inbox', filter: 'open', q: '', cc: '', rows: [], more: null, sel: 0, conv: null, msgs: [], det: null, lastMsg: 0, rev: 0, counts: {}, note: false, sound: localStorage.getItem('pzg_lcx_snd') !== '0', away: false, loadingList: false, vtypT: 0, anDays: 30, dirty: {}, polling: false, ctl: null, active: false, online: false };
  var root, ctl = null;
  S.bulk = false; S.picks = {}; S.tUrl = ''; S.cUrl = '';
  var XCSS = '.lcx-ph{display:grid;gap:4px;grid-template-columns:repeat(2,minmax(0,1fr));width:min(280px,100%);margin-top:4px}.lcx-ph.one{grid-template-columns:1fr}.lcx-ph .pi{position:relative;border-radius:10px;overflow:hidden;background:#eef0f3;aspect-ratio:4/3}.lcx-ph.one .pi{aspect-ratio:auto;max-height:260px}.lcx-ph img{display:block;width:100%;height:100%;object-fit:cover;cursor:zoom-in}.lcx-ph.one img{object-fit:contain;max-height:260px}.lcx-ph .pd{position:absolute;top:6px;right:6px;border:0;border-radius:8px;background:rgba(16,24,40,.78);color:#fff;font:600 12px Inter,sans-serif;padding:4px 8px;cursor:pointer}.lcx-ph .gone{display:grid;place-items:center;min-height:70px;color:#98a2b3;font-size:12px}.lcx-lbx{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(16,24,40,.88);padding:20px}.lcx-lbx img{max-width:100%;max-height:100%;border-radius:8px}.lcx-lbx a{position:absolute;top:16px;left:16px;color:#fff;font-size:13px}.lcx-sel{display:inline-grid;place-items:center;width:18px;height:18px;margin-right:8px;border:1.5px solid #c0c6cf;border-radius:5px;flex:none;background:#fff}.lcx-sel.on{background:#f6821f;border-color:#f6821f}.lcx-sel.on::after{content:"";width:8px;height:4px;border:2px solid #fff;border-top:0;border-right:0;transform:rotate(-45deg) translate(1px,-1px)}.lcx-bulk{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}.lcx-mem{margin:0;padding:0;list-style:none;font-size:13px}.lcx-mem li{display:flex;justify-content:space-between;gap:8px;padding:3px 0}.lcx-fl{display:grid;gap:8px;margin:12px 0}.lcx-fl label{display:grid;gap:4px;font-size:12.5px;font-weight:600}.lcx-fl input,.lcx-fl select{height:36px;padding:0 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit;background:#fff}';
  (function () { var st = document.createElement('style'); st.textContent = XCSS; document.head.appendChild(st); })();

  function api(a, body, signal) {
    return fetch(CFG.ajax + '?a=' + a, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CFG.csrf }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d || d.ok === false) throw new Error((d && d.error) || 'Request failed'); return d; }); });
  }
  function toast(t, bad) { var el = document.createElement('div'); el.className = 'lcx-toast'; el.textContent = t; if (bad) el.style.borderColor = 'var(--bad)'; root.appendChild(el); setTimeout(function () { el.remove(); }, 3500); }
  function modal(html) { var m = document.createElement('div'); m.className = 'lcx-modal'; m.innerHTML = '<div class="lcx-mb" role="dialog" aria-modal="true">' + html + '</div>'; root.appendChild(m); m.addEventListener('mousedown', function (e) { if (e.target === m) m.remove(); }); return m; }
  function fmtT(ts) { try { return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: S.tz }); } catch (e) { return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } }
  function fmtD(ts) { try { return new Date(ts * 1000).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric', timeZone: S.tz }); } catch (e) { return new Date(ts * 1000).toLocaleDateString(); } }
  var agentName = function (id) { var a = S.agents.filter(function (x) { return x.id === id; })[0]; return a ? a.name : ''; };
  var beep = function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c = beep.c || (beep.c = new A()), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 760; g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.08, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .3); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .31); } catch (e) { } };

  /* ───────── theme (shares keys with the analytics console) ───────── */
  function theme() { if (window.PZGTheme) window.PZGTheme.apply(); }   // the page owns theme and accent now

  /* ───────── shell ───────── */
  function shell() {
    var admin = S.me.full;
    root.innerHTML = '<div class="lcx-top"><nav class="lcx-tabs" role="tablist">' +
      [['inbox', 'inbox', 'Inbox'], ['visitors', 'eye', 'Visitors'], ['analytics', 'chart', 'Analytics'], ['canned', 'zap', 'Replies']].concat(admin ? [['settings', 'cog', 'Settings']] : []).map(function (t) { return '<button class="lcx-tab" role="tab" data-tab="' + t[0] + '">' + ic(t[1]) + t[2] + (t[0] === 'inbox' ? '<i hidden id="lcxInB">0</i>' : '') + '</button>'; }).join('') + '</nav>' +
      '<div class="lcx-ctl"><span class="lcx-pill" id="lcxOn"></span><button class="lcx-ib" id="lcxAway" title="Away / available" aria-label="Toggle away">' + ic('info') + '</button><button class="lcx-ib" id="lcxSnd" title="Sound" aria-label="Toggle sound"></button></div></div><div class="lcx-main" id="lcxMain"></div>';
    $('#lcxSnd').addEventListener('click', function () { S.sound = !S.sound; localStorage.setItem('pzg_lcx_snd', S.sound ? '1' : '0'); paintCtl(); });
    $('#lcxAway').addEventListener('click', function () { S.away = !S.away; api('away', { away: S.away ? 1 : 0 }).catch(function () { }); paintCtl(); });
    $$('.lcx-tab', root).forEach(function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });
    paintCtl();
  }
  function paintCtl() {
    $('#lcxSnd').innerHTML = ic(S.sound ? 'vol' : 'mute'); $('#lcxSnd').classList.toggle('on', S.sound); $('#lcxAway').classList.toggle('on', S.away);
    $('#lcxOn').innerHTML = '<span class="lcx-dot ' + (S.away ? 'warn' : 'on') + '"></span>' + (S.away ? 'Away' : 'Available') + (S.staffOnline ? ' · ' + S.staffOnline + ' online' : '');
    var b = $('#lcxInB'); if (b) { var n = S.counts.unread_n || 0; b.hidden = !n; b.textContent = n; }
    var sb = $('#lcxSideBadge'); if (sb) { var u = S.counts.unread_n || 0; sb.hidden = !u; sb.textContent = u; }
    $$('.lcx-tab', root).forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-tab') === S.tab); });
  }
  function setTab(t) { S.tab = t; paintCtl(); var m = $('#lcxMain'); m.innerHTML = ''; stopVis(); ({ inbox: viewInbox, visitors: viewVisitors, analytics: viewAnalytics, canned: viewCanned, settings: viewSettings })[t](m); }

  /* ───────── inbox ───────── */
  var FILTERS = [['open', 'Open'], ['mine', 'Mine'], ['unassigned', 'Unassigned'], ['unread', 'Unread'], ['waiting', 'Waiting'], ['starred', 'Starred'], ['closed', 'Closed'], ['offline', 'Offline'], ['all', 'All']];
  function viewInbox(m) {
    m.innerHTML = '<div class="lcx-inbox" id="lcxIn"><section class="lcx-list"><div class="lcx-lf"><input type="search" id="lcxQ" placeholder="Search name, topic, message…" value="' + esc(S.q) + '" aria-label="Search chats"><div class="lcx-chips" id="lcxChips"></div><div class="lcx-bulk" id="lcxBulk"></div></div><div class="lcx-rows" id="lcxRows"></div></section>' +
      '<section class="lcx-thread" id="lcxThr"><div class="lcx-empty" style="margin:auto">Select a chat to start replying.</div></section><aside class="lcx-det" id="lcxDet"></aside></div>';
    paintChips(); paintBulk(); var t; $('#lcxQ').addEventListener('input', function (e) { clearTimeout(t); t = setTimeout(function () { S.q = e.target.value.trim(); loadList(true); }, 300); });
    $('#lcxChips').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (b) { S.filter = b.getAttribute('data-f'); paintChips(); loadList(true); } });
    $('#lcxRows').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b && S.bulk) { var bi = +b.getAttribute('data-id'); if (S.picks[bi]) delete S.picks[bi]; else S.picks[bi] = 1; paintBulk(); paintList(); return; } if (b) openConv(+b.getAttribute('data-id')); var mo = e.target.closest('[data-more]'); if (mo) loadList(false); });
    paintList(); if (!S.rows.length) loadList(true); if (S.sel) paintThread(true);
  }
  function paintChips() { var c = S.counts; $('#lcxChips').innerHTML = FILTERS.map(function (f) { var n = f[0] === 'waiting' ? c.waiting_n : f[0] === 'unread' ? c.unread_n : f[0] === 'mine' ? c.mine_n : f[0] === 'unassigned' ? c.unassigned_n : f[0] === 'open' ? c.open_n : 0; return '<button class="lcx-chip' + (S.filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + (n ? ' ' + n : '') + '</button>'; }).join(''); }
  function loadList(reset) {
    if (S.loadingList) return; S.loadingList = true; var body = { tab: S.filter, q: S.q }; if (!reset && S.more) body.before = S.more;
    return api('convs', body).then(function (d) { S.rows = reset ? d.rows : S.rows.concat(d.rows); S.more = d.more ? d.next : null; S.counts = d.counts; if (reset) S.rev = Math.max(S.rev, d.rev); paintChips(); paintList(); paintCtl(); })
      .catch(function (e) { var r = $('#lcxRows'); if (r) r.innerHTML = '<div class="lcx-err">' + esc(e.message) + '</div>'; }).then(function () { S.loadingList = false; });
  }
  function rowHtml(r) {
    var ini = esc((r.name || '?').trim().charAt(0).toUpperCase()), av = r.av ? '<img src="' + esc(r.av) + '" alt="" loading="lazy">' : ini;
    return '<button class="lcx-cv' + (r.id === S.sel && !S.bulk ? ' on' : '') + '" data-id="' + r.id + '">' + (S.bulk ? '<span class="lcx-sel' + (S.picks[r.id] ? ' on' : '') + '"></span>' : '') + '<span class="lcx-av' + (r.member ? '' : ' g') + '">' + av + '<b class="' + (r.online ? 'on' : '') + '"></b></span><span class="t"><span class="n"><span>' + esc(r.name || 'Visitor') + '</span>' +
      (r.star ? '<span class="lcx-tag ac">★</span>' : '') + (r.pri > 1 ? '<span class="lcx-tag bad">' + PRI[r.pri] + '</span>' : '') + (r.offline ? '<span class="lcx-tag">offline</span>' : '') + (r.has ? '' : '<span class="lcx-tag ac">opened chat</span>') + '</span><span class="p' + (r.vtyp ? ' typ' : '') + '">' + (r.vtyp ? (r.draft ? esc(r.draft) : 'typing…') : esc(r.prev || (r.has ? r.topic : 'Opened the chat, no message yet') || '')) + '</span></span>' +
      '<span class="m">' + AGO(r.last) + '<br>' + (r.unread ? '<span class="lcx-un">' + r.unread + '</span>' : (r.status === 'closed' ? '<span class="lcx-tag">closed</span>' : '')) + '</span></button>';
  }
  function paintList() { var el = $('#lcxRows'); if (!el) return; el.innerHTML = S.rows.length ? S.rows.map(rowHtml).join('') + (S.more ? '<div style="padding:10px;text-align:center"><button class="lcx-btn sm" data-more="1">Load more</button></div>' : '') : '<div class="lcx-empty">No chats here.</div>'; }
  function matches(r) { var f = S.filter; if (f === 'open') return r.status === 'open'; if (f === 'mine') return r.status === 'open' && r.asg === S.me.id; if (f === 'unassigned') return r.status === 'open' && !r.asg; if (f === 'unread') return r.status === 'open' && r.unread > 0; if (f === 'waiting') return r.status === 'open' && !r.has; if (f === 'starred') return !!r.star; if (f === 'closed') return r.status === 'closed'; if (f === 'offline') return !!r.offline; return true; }

  function openConv(id) {
    S.sel = id; S.conv = null; S.msgs = []; S.det = null; S.lastMsg = 0; paintList(); var inb = $('#lcxIn'); if (inb) inb.classList.add('open'); history.replaceState(null, '', '?_panel=livechat&c=' + id);
    api('conv', { id: id, read: 1 }).then(function (d) { if (S.sel !== id) return; S.conv = d.conv; S.msgs = d.msgs; S.det = d.details; S.lastMsg = d.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0); var r = S.rows.filter(function (x) { return x.id === id; })[0]; if (r) r.unread = 0; paintList(); paintThread(true); paintDet(); })
      .catch(function (e) { toast(e.message, true); });
    paintThread(true);
  }
  function picsHtml(m) {
    if (!m.f || !m.f.length) return '';
    var full = S.me && S.me.full;
    return '<div class="lcx-ph' + (m.f.length === 1 ? ' one' : '') + '">' + m.f.map(function (f) { return '<div class="pi"><img src="' + esc(f.t || f.u) + '" data-big="' + esc(f.u) + '" alt="' + esc(f.n || 'Picture') + '" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;gone&quot;>Picture removed</span>\'">' + (full ? '<button type="button" class="pd" data-a="pdel" data-fid="' + f.id + '">Delete</button>' : '') + '</div>'; }).join('') + '</div>';
  }
  function lightbox(src) {
    if (!/^https:\/\/img\.photozonegraphy\.com\//.test(src)) return; var d = document.createElement('div'); d.className = 'lcx-lbx'; d.innerHTML = '<img alt="" src="' + esc(src) + '"><a href="' + esc(src) + '" target="_blank" rel="noopener">Open original</a>';
    d.addEventListener('click', function (e) { if (e.target.tagName !== 'A') d.remove(); }); document.body.appendChild(d);
  }
  function msgsHtml() {
    var h = '', day = '', c = S.conv; S.msgs.forEach(function (m, i) {
      var d = fmtD(m.ts); if (d !== day) { h += '<div class="lcx-day">' + esc(d) + '</div>'; day = d; }
      if (m.k === 'event') { h += '<div class="lcx-evt">' + esc(m.b) + ' · ' + fmtT(m.ts) + '</div>'; return; }
      var cls = m.k === 'note' ? 'note' : (m.s === 'a' ? 'a' : 'v'), nx = S.msgs[i + 1], end = !(nx && nx.s === m.s && nx.k === m.k);
      var av = cls === 'v' ? '<span class="lcx-av' + (c && c.member ? '' : ' g') + '">' + (c && c.av ? '<img src="' + esc(c.av) + '" alt="">' : esc(((c && c.name) || '?').charAt(0).toUpperCase())) + '</span>' : '';
      h += '<div class="lcx-m ' + cls + (m.pending ? ' pend' : '') + '">' + (end ? av : (cls === 'v' ? '<span style="width:28px"></span>' : '')) + '<div class="lcx-b">' + (cls === 'note' ? '<b>Internal note · ' + esc(m.n || '') + '</b><br>' : '') + (m.b ? esc(m.b).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>') : '') + picsHtml(m) + '</div></div>';
      if (end) h += '<div class="lcx-mt ' + cls + '">' + (cls === 'a' ? esc(m.n || 'Agent') + ' · ' : '') + fmtT(m.ts) + (cls === 'a' && c && c.v_read >= m.id ? ' · Seen' : '') + (cls === 'a' && m.pending ? ' · Sending…' : '') + '</div>';
    });
    if (c && c.vtyp) h += c.draft ? '<div class="lcx-typ" style="opacity:.8;white-space:pre-wrap;max-width:80%">' + esc(c.draft) + '</div>' : '<div class="lcx-typ"><i></i><i></i><i></i></div>';
    return h;
  }
  function paintThread(shell) {
    var el = $('#lcxThr'); if (!el) return; var c = S.conv;
    if (!S.sel) { el.innerHTML = '<div class="lcx-empty" style="margin:auto">Select a chat to start replying.</div>'; return; }
    if (shell || !$('#lcxMsgs')) {
      if (!c) { el.innerHTML = '<div class="lcx-empty" style="margin:auto">Loading…</div>'; return; }
      var full = S.me.full;
      el.innerHTML = '<div class="lcx-th"><button class="lcx-ib lcx-back" data-a="back" aria-label="Back to the list">' + ic('back') + '</button><div class="ti"><b>' + esc(c.name || 'Visitor') + ' <span class="lcx-tag ' + (c.status === 'open' ? 'good' : '') + '">' + c.status + '</span>' + (c.offline ? ' <span class="lcx-tag">offline message</span>' : '') + '</b><small id="lcxSub"></small></div>' +
        '<div class="lcx-acts"><select data-a="assign" aria-label="Assign to"><option value="0">Unassigned</option>' + S.agents.map(function (a) { return '<option value="' + a.id + '"' + (c.asg === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('') + '</select>' +
        '<select data-a="pri" aria-label="Priority">' + PRI.map(function (p, i) { return '<option value="' + i + '"' + (c.pri === i ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select>' +
        '<button class="lcx-btn sm" data-a="star">' + (c.star ? '★ Starred' : '☆ Star') + '</button><button class="lcx-btn sm ' + (c.status === 'open' ? '' : 'pri') + '" data-a="status">' + (c.status === 'open' ? 'Close' : 'Reopen') + '</button>' +
        (full ? '<button class="lcx-btn sm" data-a="ticket">' + (c.ticket ? 'Ticket #' + c.ticket : 'To ticket') + '</button><a class="lcx-btn sm" href="' + CFG.ajax + '?a=export&id=' + c.id + '">Export</a><button class="lcx-btn sm danger" data-a="block">Block</button><button class="lcx-btn sm danger" data-a="delete">Delete</button>' : '') +
        '<button class="lcx-btn sm lcx-detbtn" data-a="det">Details</button></div></div><div class="lcx-msgs" id="lcxMsgs" aria-live="polite"></div>' +
        '<div id="lcxFootW"></div>';
      paintFoot();
    }
    $('#lcxSub').textContent = (c.topic ? c.topic + ' · ' : '') + (c.country ? c.country + ' · ' : '') + 'started ' + AGO(c.created) + ' ago · ' + (c.online ? 'visitor is online' : 'visitor is away') + (c.email_sent ? ' · email sent' : '');
    var box = $('#lcxMsgs'), near = box.scrollHeight - box.scrollTop - box.clientHeight < 100; box.innerHTML = msgsHtml(); if (shell || near) box.scrollTop = box.scrollHeight;
  }
  function paintFoot() {
    var w = $('#lcxFootW'), c = S.conv; if (!w) return;
    w.innerHTML = c.status === 'closed' && !S.note ? '<div class="lcx-closed">This chat is closed. Replying will reopen it.</div><div class="lcx-comp">' + compHtml() + '</div>' : '<div class="lcx-comp">' + compHtml() + '</div>';
    var ta = $('#lcxTa'); ta.addEventListener('input', onType); ta.addEventListener('keydown', onKey);
  }
  function compHtml() { return '<div class="tabs"><button class="' + (S.note ? '' : 'on') + '" data-a="mode0">Reply</button><button class="note ' + (S.note ? 'on' : '') + '" data-a="mode1">Internal note</button></div><div class="box"><textarea id="lcxTa" rows="1" placeholder="' + (S.note ? 'Only your team sees notes' : 'Reply to the visitor. Type / for saved replies') + '" aria-label="Message"></textarea><button class="lcx-btn pri" data-a="send">' + ic('send') + 'Send</button></div>' + (S.note ? '' : '<div class="lcx-bulk" style="margin:6px 0 0"><button class="lcx-btn sm" data-a="tlink" title="Insert a PhotoZone Transfer link">Transfer link</button><button class="lcx-btn sm" data-a="clink" title="Ask for a PhotoZone Cloud share link">Cloud link request</button></div>') + '<div id="lcxCan" class="lcx-can" hidden></div>'; }
  var tpAt = 0, tpOff = null;
  function onType() {
    var ta = $('#lcxTa'); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'; canned(ta.value);
    if (S.note || !S.sel) return; clearTimeout(tpOff);
    if (ta.value.trim()) { if (Date.now() - tpAt > 3000) { tpAt = Date.now(); api('typing', { id: S.sel, on: 1 }).catch(function () { }); } tpOff = setTimeout(function () { tpAt = 0; api('typing', { id: S.sel, on: 0 }).catch(function () { }); }, 4500); }
  }
  var canIdx = 0;
  function canned(v) {
    var box = $('#lcxCan'); if (!box) return; if (!/^\/\S*$/.test(v)) { box.hidden = true; return; }
    var q = v.slice(1).toLowerCase(), list = S.canned.filter(function (c) { return +c.enabled && (c.shortcut + ' ' + c.title).toLowerCase().indexOf(q) > -1; }).slice(0, 8); canIdx = 0;
    box.hidden = !list.length; box.innerHTML = list.map(function (c, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-can="' + c.id + '"><b>' + esc(c.title) + (c.shortcut ? ' <span class="lcx-tag">/' + esc(c.shortcut) + '</span>' : '') + '</b><small>' + esc(c.body) + '</small></button>'; }).join('');
  }
  function fillCan(id) { var c = S.canned.filter(function (x) { return String(x.id) === String(id); })[0]; if (!c) return; var ta = $('#lcxTa'), first = ((S.conv && S.conv.name) || '').split(' ')[0] || 'there', me = agentName(S.me.id).split(' ')[0] || '';
    ta.value = c.body.replace(/\{name\}/g, first).replace(/\{agent\}/g, me); $('#lcxCan').hidden = true; ta.focus(); onType(); }
  function onKey(e) {
    var box = $('#lcxCan'); if (box && !box.hidden) { var bs = $$('button', box); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); canIdx = (canIdx + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach(function (b, i) { b.classList.toggle('on', i === canIdx); }); return; } if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); fillCan(bs[canIdx].getAttribute('data-can')); return; } if (e.key === 'Escape') { box.hidden = true; return; } }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); doSend(); }
  }
  function doSend() {
    var ta = $('#lcxTa'), body = ta.value.trim(); if (!body || !S.sel) return; var id = S.sel, note = S.note, cid = rid(), me = S.me.id;
    var tmp = { id: 'p' + cid, s: 'a', k: note ? 'note' : 'text', b: body, ts: Math.floor(Date.now() / 1000), n: agentName(me).split(' ')[0], pending: 1 }; S.msgs.push(tmp); ta.value = ''; onType(); paintThread(false); tpAt = 0; api('typing', { id: id, on: 0 }).catch(function () { });
    api('send', { id: id, body: body, note: note ? 1 : 0, cid: cid }).then(function (d) { S.msgs = S.msgs.filter(function (x) { return x !== tmp; }); if (d.msg && !S.msgs.some(function (x) { return x.id === d.msg.id; })) { S.msgs.push(d.msg); S.lastMsg = Math.max(S.lastMsg, d.msg.id); } if (S.conv && !note) { S.conv.status = 'open'; if (!S.conv.asg) S.conv.asg = me; } paintThread(false); })
      .catch(function (e) { S.msgs = S.msgs.filter(function (x) { return x !== tmp; }); ta.value = body; paintThread(false); toast(e.message, true); });
  }
  function paintDet() {
    var el = $('#lcxDet'); if (!el) return; var d = S.det, c = S.conv; if (!d || !c) { el.innerHTML = ''; return; } var h = '';
    if (!d.full) h += '<div class="lcx-priv">Private details are hidden for your role.</div>';
    var kv = function (rows) { return '<dl class="lcx-kv">' + rows.filter(function (r) { return r[1] !== '' && r[1] != null; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; };
    h += '<div class="lcx-dc"><h4>Visitor</h4>' + kv([['Name', esc(d.name)], ['Email', d.email ? '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>' : ''], ['Location', FLAG(c.cc) + ' ' + esc([d.city, d.country].filter(Boolean).join(', '))], ['Topic', esc(d.topic)], ['Started on', esc(d.page)], ['Member', d.member ? (d.user ? '<a href="/@' + encodeURIComponent(d.user.username) + '" target="_blank" rel="noopener">@' + esc(d.user.username) + '</a>' + (+d.user.is_pro ? ' <span class="lcx-tag ac">Pro</span>' : '') + (+d.user.is_verified ? ' <span class="lcx-tag good">Verified</span>' : '') : 'Yes') : 'Guest'],
      ['Joined', d.user ? esc(String(d.user.created_at).slice(0, 10)) : ''], ['Referrer', esc(d.referrer || '')], ['IP address', d.ip ? '<span style="font-family:ui-monospace,monospace">' + esc(d.ip) + '</span>' : '']]) + '</div>';
    if (d.full && d.member && typeof d.member === 'object') {
      var mb = d.member, GB = function (b) { return b ? (b / 1073741824 >= 1 ? (b / 1073741824).toFixed(1) + ' GB' : Math.round(b / 1048576) + ' MB') : 'None'; };
      h += '<div class="lcx-dc"><h4>Member</h4><ul class="lcx-mem"><li><span>Plan</span><b>' + esc(String(mb.plan || 'free').replace(/^./, function (x) { return x.toUpperCase(); })) + '</b></li>' + (mb.uid ? '<li><span>UID</span><span style="font-family:ui-monospace,monospace">' + esc(mb.uid) + '</span></li>' : '') + '<li><span>Cloud limit</span><span>' + GB(mb.cloud_limit) + '</span></li><li><span>Transfer limit</span><span>' + GB(mb.transfer_limit) + '</span></li>' + (mb.transfer_bytes != null ? '<li><span>Transfers in use</span><span>' + GB(mb.transfer_bytes) + '</span></li>' : '') + '<li><span>Pictures sent</span><span>' + N(mb.pictures) + '</span></li>' + (mb.sec_domain ? '<li><span>Verified domain</span><span>' + esc(mb.sec_domain) + '</span></li>' : '') + (mb.sec_reports ? '<li><span>Open "not me" reports</span><b style="color:#b3392c">' + N(mb.sec_reports) + '</b></li>' : '') + (mb.sec_flags ? '<li><span>Look-alike flags</span><b style="color:#b3392c">' + N(mb.sec_flags) + '</b></li>' : '') + (d.user ? '<li><span>Security</span><a href="/admin/admin_security#users/' + esc(d.user.id) + '" target="_blank" rel="noopener">Open in security page</a></li>' : '') + '</ul>' +
        (mb.transfers && mb.transfers.length ? '<p style="margin:8px 0 4px;font-weight:600;font-size:12px">Recent transfers</p>' + mb.transfers.map(function (t) { return '<div class="lcx-pv"><span title="' + esc(t.title || '') + '">' + esc(t.title || 'Transfer #' + t.id) + '</span><span>' + N(t.file_count) + ' files</span></div>'; }).join('') : '') + '</div>';
    }
    if (d.blocked) h += '<div class="lcx-dc"><span class="lcx-tag bad">Blocked</span> <small style="color:var(--mu)">This sender is currently blocked.</small></div>';
    if (d.files) h += '<div class="lcx-dc"><h4>Pictures</h4>' + N(d.files) + ' in this chat. They are deleted automatically after the retention period.</div>';
    if (d.full) {
      h += '<div class="lcx-dc"><h4>Tags</h4><input type="text" id="lcxTags" value="' + esc(c.tags || '') + '" placeholder="billing, bug, vip" style="width:100%" aria-label="Tags"></div>';
      if (d.device) { var v = d.device; h += '<div class="lcx-dc"><h4>Device (from analytics)</h4>' + kv([['Device', esc(((v.device_brand || '') + ' ' + (v.device_model || '')).trim() || v.device_type)], ['System', esc(((v.os || '') + ' ' + (v.os_version || '')).trim())], ['Browser', esc(((v.browser || '') + ' ' + (v.browser_version || '')).trim())], ['Screen', v.screen_w ? esc(v.screen_w + ' x ' + v.screen_h) : ''], ['Language', esc(v.languages || '')], ['Time zone', esc(v.client_timezone || '') + (+v.tz_mismatch ? ' <span class="lcx-tag bad">differs from IP</span>' : '')], ['Network', esc(v.isp || '')], ['VPN/hosting', (+v.is_proxy || +v.is_hosting) ? '<span class="lcx-tag bad">likely</span>' : 'No'], ['Visits', N(v.sessions) + ' sessions · ' + N(v.page_views) + ' views'], ['First seen', esc(String(v.first_seen || '').slice(0, 10))], ['First source', esc(v.first_channel || '')]]) + '<p style="margin:8px 0 0"><a href="/admin/admin_analytics#visitors" target="_blank" rel="noopener">Open in Analytics</a></p></div>'; }
      if (d.views && d.views.length) h += '<div class="lcx-dc"><h4>Recent pages</h4>' + d.views.map(function (p) { return '<div class="lcx-pv"><span title="' + esc(p.page_path) + '">' + esc(p.page_path) + '</span><span>' + (+p.duration_s ? DUR(p.duration_s) : '') + '</span></div>'; }).join('') + '</div>';
    }
    if (d.prior && d.prior.length) h += '<div class="lcx-dc"><h4>Previous chats</h4>' + d.prior.map(function (p) { return '<div class="lcx-pv"><a href="#" data-open="' + p.id + '">LC-' + p.id + (p.topic ? ' · ' + esc(p.topic) : '') + '</a><span>' + fmtD(p.created_ts) + '</span></div>'; }).join('') + '</div>';
    if (d.tickets && d.tickets.length) h += '<div class="lcx-dc"><h4>Tickets from this email</h4>' + d.tickets.map(function (t) { return '<div class="lcx-pv"><span>#' + t.id + ' ' + esc(t.subject || '') + '</span><span>' + esc(t.status) + '</span></div>'; }).join('') + '</div>';
    if (c.rating) h += '<div class="lcx-dc"><h4>Rating</h4><b>' + '★'.repeat(c.rating) + '☆'.repeat(5 - c.rating) + '</b>' + (c.rating_note ? '<p style="margin:6px 0 0">' + esc(c.rating_note) + '</p>' : '') + '</div>';
    if (d.full && d.email && S.mailUrl) h += '<div class="lcx-dc"><a class="lcx-btn sm" href="' + esc(S.mailUrl) + '?to=' + encodeURIComponent(d.email) + '" target="_blank" rel="noopener">Email this contact</a></div>';
    el.innerHTML = h; var tg = $('#lcxTags'); if (tg) tg.addEventListener('change', function () { api('flag', { id: S.sel, tags: tg.value }).then(function () { toast('Tags saved.'); }).catch(function (e) { toast(e.message, true); }); });
  }

  /* thread actions */
  function onRootClick(e) {
    var im = e.target.closest('img[data-big]'); if (im) { lightbox(im.getAttribute('data-big')); return; }
    var t = e.target.closest('[data-a],[data-can],[data-open]'); if (!t) return;
    if (t.hasAttribute('data-can')) { fillCan(t.getAttribute('data-can')); return; }
    if (t.hasAttribute('data-open')) { e.preventDefault(); openConv(+t.getAttribute('data-open')); return; }
    var a = t.getAttribute('data-a'), id = S.sel, c = S.conv; var done = function () { toast('Saved.'); }, bad = function (x) { toast(x.message, true); };
    if (a === 'send') doSend(); else if (a === 'mode0' || a === 'mode1') { var v = $('#lcxTa') ? $('#lcxTa').value : ''; S.note = a === 'mode1'; paintFoot(); $('#lcxTa').value = v; }
    else if (a === 'back') { $('#lcxIn').classList.remove('open'); S.sel = 0; history.replaceState(null, '', '?_panel=livechat'); paintList(); }
    else if (a === 'det') $('#lcxIn').classList.toggle('det');
    else if (a === 'star') api('flag', { id: id, star: c.star ? 0 : 1 }).then(function () { c.star = c.star ? 0 : 1; paintThread(true); }).catch(bad);
    else if (a === 'status') api('status', { id: id, to: c.status === 'open' ? 'closed' : 'open' }).then(function () { c.status = c.status === 'open' ? 'closed' : 'open'; openConv(id); }).catch(bad);
    else if (a === 'ticket') api('ticket', { id: id }).then(function (d) { c.ticket = d.ticket; toast('Ticket #' + d.ticket + ' created.'); paintThread(true); }).catch(bad);
    else if (a === 'delete') { if (confirm('Delete this chat and all its messages? This cannot be undone.')) api('delete', { id: id }).then(function () { S.sel = 0; S.rows = S.rows.filter(function (r) { return r.id !== id; }); paintList(); paintThread(); toast('Deleted.'); }).catch(bad); }
    else if (a === 'block') blockModal();
    else if (a === 'pdel') { if (confirm('Delete this picture from storage? This cannot be undone.')) api('file_delete', { id: +t.getAttribute('data-fid') }).then(function () { S.msgs.forEach(function (m) { if (m.f) m.f = m.f.filter(function (f) { return String(f.id) !== t.getAttribute('data-fid'); }); }); paintThread(false); toast('Picture deleted.'); }).catch(bad); }
    else if (a === 'tlink' || a === 'clink') { var ta = $('#lcxTa'); if (!ta) return; var u = a === 'tlink' ? S.tUrl : S.cUrl; if (!u) return; var tx = a === 'tlink' ? 'You can send us large files with PhotoZone Transfer: ' + u : 'Upload your files to PhotoZone Cloud, create a share link, and paste it here: ' + u; ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + '\n' : '') + tx; ta.focus(); onType(); }
    else if (a === 'bulk') { S.bulk = !S.bulk; S.picks = {}; paintBulk(); paintList(); }
    else if (a === 'bulkdel') bulkDelete();
  }
  function paintBulk() {
    var el = $('#lcxBulk'); if (!el) return; if (!S.me.full) { el.innerHTML = ''; return; } var n = Object.keys(S.picks).length;
    el.innerHTML = S.bulk ? '<button class="lcx-btn sm danger" data-a="bulkdel"' + (n ? '' : ' disabled') + '>Delete ' + (n || '') + ' selected</button><button class="lcx-btn sm" data-a="bulk">Cancel</button>' : '<button class="lcx-btn sm" data-a="bulk">Select chats</button>';
  }
  function bulkDelete() {
    var ids = Object.keys(S.picks).map(Number); if (!ids.length) return;
    if (!confirm('Delete ' + ids.length + ' chat' + (ids.length > 1 ? 's' : '') + ' and their pictures? This cannot be undone.')) return;
    api('delete', { ids: ids }).then(function (d) { var bad = d.failed || d.bad || 0; if (S.picks[S.sel]) { S.sel = 0; paintThread(); } S.bulk = false; S.picks = {}; paintBulk(); loadList(true); toast(bad ? 'Some chats were kept because their pictures could not be removed. Try again.' : 'Deleted.', !!bad); }).catch(function (x) { toast(x.message, true); loadList(true); });
  }
  var HRS = [['6', '6 hours'], ['12', '12 hours'], ['24', '1 day'], ['72', '3 days'], ['168', '7 days']];
  function blockModal() {
    var m = modal('<h3>Block this sender</h3><p style="color:var(--mu)">Blocking an IP address blocks every member and guest using it. Blocks end by themselves.</p><div class="lcx-fl"><label>Block by<select id="bk"><option value="ip">IP address</option><option value="vid">Device (browser cookie)</option>' + (S.conv.email ? '<option value="email">Email address</option>' : '') + (S.conv.member ? '<option value="user">Member account</option>' : '') + '</select></label><label>Applies to<select id="bs"><option value="all">Live chat and contact form</option><option value="chat">Live chat only</option><option value="form">Contact form only</option></select></label><label>For<select id="bh">' + HRS.map(function (h, i) { return '<option value="' + h[0] + '"' + (i === 2 ? ' selected' : '') + '>' + h[1] + '</option>'; }).join('') + '</select></label><label>Reason (only the team sees it)<input id="br" maxlength="120"></label></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="lcx-btn" id="bn">Cancel</button><button class="lcx-btn danger" id="by">Block</button></div>');
    $('#bn', m).onclick = function () { m.remove(); };
    $('#by', m).onclick = function () { api('block', { id: S.sel, kind: $('#bk', m).value, scope: $('#bs', m).value, hours: +$('#bh', m).value, reason: $('#br', m).value }).then(function () { m.remove(); toast('Blocked.'); openConv(S.sel); }).catch(function (e) { toast(e.message, true); }); };
  }
  function onRootChange(e) {
    var t = e.target.closest('select[data-a]'); if (!t || !S.sel) return; var a = t.getAttribute('data-a'), v = +t.value;
    if (a === 'assign') api('assign', { id: S.sel, to: v }).then(function () { S.conv.asg = v; toast('Assigned.'); }).catch(function (x) { toast(x.message, true); });
    if (a === 'pri') api('flag', { id: S.sel, pri: v }).then(function () { S.conv.pri = v; toast('Priority updated.'); }).catch(function (x) { toast(x.message, true); });
  }

  /* ───────── realtime ───────── */
  function pollOn() { return S.active && !document.hidden; }
  async function pollLoop() {
    if (S.polling) return; S.polling = true; var back = 1000;
    while (S.active) {
      if (document.hidden) { await sleep(1500); continue; }
      ctl = new AbortController(); var t0 = Date.now();
      try { var d = await api('poll', { rev: S.rev, cid: S.sel, after: S.lastMsg }, ctl.signal); back = 1000; applyPoll(d); }
      catch (e) { if (e.name === 'AbortError') continue; await sleep(back = Math.min(back * 2, 15000)); }
      await sleep(Math.max(800, (S.iv || 4) * 1000 - (Date.now() - t0)));   // plain heartbeat, interval set in Settings
    }
    S.polling = false;
  }
  function applyPoll(d) {
    S.rev = d.rev; S.iv = d.iv || S.iv; S.counts = d.counts; S.staffOnline = d.staff_online; var ring = false;
    (d.rows || []).forEach(function (r) {
      var i = S.rows.findIndex(function (x) { return x.id === r.id; }), old = i > -1 ? S.rows[i] : null;
      if (r.unread > (old ? old.unread : 0) && r.id !== S.sel) ring = true;
      if (r.id === S.sel && r.unread > 0 && !document.hidden) { r.unread = 0; api('read', { id: r.id }).catch(function () { }); }
      if (old) { if (matches(r) || S.q) S.rows[i] = r; else S.rows.splice(i, 1); } else if (!S.q && matches(r)) S.rows.push(r);
    });
    S.rows.sort(function (a, b) { return b.last - a.last || b.id - a.id; });
    if (d.meta && S.conv) { Object.keys(d.meta).forEach(function (k) { S.conv[k] = d.meta[k]; }); clearTimeout(S.vtypT); if (S.conv.vtyp) S.vtypT = setTimeout(function () { if (S.conv) { S.conv.vtyp = 0; paintThread(false); } }, 6500); }
    var add = false; (d.msgs || []).forEach(function (m) { if (!S.msgs.some(function (x) { return x.id === m.id; })) { S.msgs.push(m); S.lastMsg = Math.max(S.lastMsg, m.id); add = true; if (m.s === 'v') ring = true; } });
    paintChips(); paintCtl(); if (S.tab === 'inbox') { paintList(); if (S.sel && (add || d.meta)) paintThread(false); }
    if (ring && S.sound) beep(); if (S.counts.unread_n && document.hidden) document.title = '(' + S.counts.unread_n + ') Contact - Admin';
  }
  function activate(on) {
    S.active = on; if (on) { if (!S.polling) pollLoop(); } else if (ctl) ctl.abort();
    if (!on) badgeLoop();
  }
  var badgeT = null; function badgeLoop() { clearTimeout(badgeT); if (S.active) return; api('counts', {}).then(function (d) { S.counts = d.counts; paintCtl(); }).catch(function () { }).then(function () { badgeT = setTimeout(badgeLoop, 25000); }); }

  /* ───────── visitors ───────── */
  var visT = null; function stopVis() { clearInterval(visT); }
  function viewVisitors(m) {
    m.innerHTML = '<div class="lcx-pane"><div class="lcx-head"><div><h2>Visitors online</h2><p>People on pages that have the chat widget (last 2 minutes). Invite them to chat first.</p></div></div><div class="lcx-card flush"><div class="lcx-tw" id="lcxVis"><div class="lcx-empty">Loading…</div></div></div></div>';
    var load = function () { api('visitors', {}).then(function (d) {
      var el = $('#lcxVis'); if (!el) return; el.innerHTML = d.rows.length ? '<table class="lcx-t"><thead><tr><th>Visitor</th><th>Page</th><th>Location</th>' + (S.me.full ? '<th>Referrer</th><th>IP</th>' : '') + '<th>On site</th><th></th></tr></thead><tbody>' + d.rows.map(function (r) {
        return '<tr><td>' + esc(r.name || 'Guest') + (r.member ? ' <span class="lcx-tag ac">member</span>' : '') + '</td><td title="' + esc(r.title) + '">' + esc(r.path) + '</td><td>' + FLAG(r.cc) + ' ' + esc([r.city, r.country].filter(Boolean).join(', ')) + '</td>' + (S.me.full ? '<td>' + esc(r.ref) + '</td><td>' + esc(r.ip) + '</td>' : '') + '<td>' + DUR(r.last - r.first) + ' · ' + r.hits + ' pings</td><td>' + (r.conv ? '<button class="lcx-btn sm" data-vc="' + r.conv + '">Open chat</button>' : (r.invited ? '<span class="lcx-tag">invited</span>' : '<button class="lcx-btn sm" data-inv="' + r.k + '" data-nm="' + esc(r.name || '') + '">Invite to chat</button>')) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="lcx-empty">No visitors right now.</div>'; }).catch(function () { }); };
    load(); stopVis(); visT = setInterval(function () { if (!document.hidden && S.tab === 'visitors' && S.active) load(); }, 8000);
    m.onclick = function (e) {
      var o = e.target.closest('[data-vc]'); if (o) { setTab('inbox'); openConv(+o.getAttribute('data-vc')); return; }
      var i = e.target.closest('[data-inv]'); if (!i) return; var k = i.getAttribute('data-inv'), nm = (i.getAttribute('data-nm') || '').split(' ')[0];
      var md = modal('<h3>Invite to chat</h3><p style="color:var(--mu)">A small message appears next to their chat button. If they reply, the chat opens here.</p><textarea id="ivt" rows="3" maxlength="400">Hi' + (nm ? ' ' + esc(nm) : '') + '! Need any help? I am here if you have a question.</textarea><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="lcx-btn" id="ivn">Cancel</button><button class="lcx-btn pri" id="ivs">Send invitation</button></div>');
      $('#ivn', md).onclick = function () { md.remove(); }; $('#ivs', md).onclick = function () { api('invite', { k: k, text: $('#ivt', md).value }).then(function () { md.remove(); toast('Invitation sent.'); load(); }).catch(function (x) { toast(x.message, true); }); };
    };
  }

  /* ───────── analytics ───────── */
  function areaChart(days) {
    if (!days.length) return '<div class="lcx-empty">No chats in this range.</div>'; var W = 640, H = 150, p = 24, mx = Math.max.apply(null, days.map(function (d) { return +d.c; }).concat([1])), n = days.length;
    var X = function (i) { return p + (n < 2 ? (W - 2 * p) / 2 : i * (W - 2 * p) / (n - 1)); }, Y = function (v) { return H - 22 - (H - 40) * v / mx; };
    var pts = days.map(function (d, i) { return X(i) + ',' + Y(+d.c); }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Chats per day"><polygon points="' + X(0) + ',' + (H - 22) + ' ' + pts + ' ' + X(n - 1) + ',' + (H - 22) + '" fill="rgba(var(--ac-rgb),.18)"/><polyline points="' + pts + '" fill="none" stroke="var(--ac)" stroke-width="2" stroke-linejoin="round"/>' +
      '<text x="' + p + '" y="' + (H - 6) + '" style="fill:var(--mu);font-size:11px">' + esc(days[0].d) + '</text><text x="' + (W - p) + '" y="' + (H - 6) + '" text-anchor="end" style="fill:var(--mu);font-size:11px">' + esc(days[n - 1].d) + '</text><text x="' + p + '" y="12" style="fill:var(--mu);font-size:11px">peak ' + mx + '</text></svg>';
  }
  function bl(items) { if (!items || !items.length) return '<div class="lcx-empty" style="padding:14px">No data yet</div>'; var mx = Math.max.apply(null, items.map(function (i) { return +i.c; })); return '<div class="lcx-bl">' + items.map(function (i) { return '<div><span title="' + esc(i.k) + '">' + esc(i.k) + '</span><span>' + N(i.c) + '</span><span class="bar"><i style="width:' + Math.max(3, i.c / mx * 100) + '%"></i></span></div>'; }).join('') + '</div>'; }
  function heat(rows) {
    var m = []; for (var i = 0; i < 7; i++) { m.push(new Array(24).fill(0)); } var mx = 1; rows.forEach(function (r) { var d = (+r.wd + 5) % 7; m[d][+r.h] = +r.c; if (+r.c > mx) mx = +r.c; });
    var D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], h = '<div class="lcx-tw"><div class="lcx-hm"><span></span>'; for (var x = 0; x < 24; x++) h += '<span class="h">' + (x % 3 === 0 ? x : '') + '</span>';
    m.forEach(function (r, d) { h += '<span>' + D[d] + '</span>'; r.forEach(function (v, x) { h += '<span class="c" title="' + D[d] + ' ' + x + ':00 - ' + v + ' chats" style="background:rgba(var(--ac-rgb),' + (v ? (.15 + .85 * v / mx).toFixed(2) : '.06') + ')"></span>'; }); }); return h + '</div></div>';
  }
  function kpis(d) {
    var k = d.k, ch = d.prev ? Math.round((k.total - d.prev) / d.prev * 100) : null;
    var K = function (l, v, s) { return '<div class="lcx-card lcx-k"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + (s || '') + '</div></div>'; };
    return '<div class="lcx-g lcx-g4">' + K('Chats', N(k.total), ch === null ? 'no earlier data' : '<span class="' + (ch >= 0 ? 'lcx-up' : 'lcx-dn') + '">' + (ch >= 0 ? '+' : '') + ch + '%</span> vs previous period') + K('First response', DUR(k.frt), N(k.total ? Math.round(k.fast / Math.max(1, k.answered) * 100) : 0) + '% within 5 min') +
      K('Satisfaction', k.rated ? k.rate.toFixed(1) + ' / 5' : '-', N(k.rated) + ' ratings') + K('Unanswered', N(k.missed), N(k.offline_n) + ' offline messages') + '</div>';
  }
  function viewAnalytics(m) {
    m.innerHTML = '<div class="lcx-pane"><div class="lcx-head"><div><h2>Live chat analytics</h2><p>Response speed, volume, satisfaction and who is asking.</p></div><div class="lcx-acts"><select id="anD" aria-label="Range"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select>' + (S.me.full ? '<a class="lcx-btn" href="' + CFG.ajax + '?a=export">Export CSV</a>' : '') + '</div></div><div id="anB"><div class="lcx-empty">Loading…</div></div></div>';
    $('#anD').value = S.anDays; var load = function () { api('analytics', { days: S.anDays }).then(function (d) { $('#anB').innerHTML = anHtml(d); }).catch(function (e) { $('#anB').innerHTML = '<div class="lcx-err">' + esc(e.message) + '</div>'; }); };
    $('#anD').addEventListener('change', function (e) { S.anDays = +e.target.value; load(); }); load();
  }
  function anHtml(d) {
    var k = d.k, rd = [k.r5, k.r4, k.r3, k.r2, k.r1].map(function (v, i) { return { k: (5 - i) + ' stars', c: v }; });
    return kpis(d) + '<div class="lcx-g lcx-g4"><div class="lcx-card lcx-k"><div class="l">Messages</div><div class="v">' + N(k.msgs) + '</div></div><div class="lcx-card lcx-k"><div class="l">Avg chat length</div><div class="v">' + DUR(k.dur) + '</div></div><div class="lcx-card lcx-k"><div class="l">Members vs guests</div><div class="v">' + N(k.members) + ' / ' + N(k.total - k.members) + '</div></div><div class="lcx-card lcx-k"><div class="l">Email fallbacks sent</div><div class="v">' + N(k.emailed) + '</div><div class="s">' + d.visitors_now + ' visitors online now</div></div></div>' +
      '<div class="lcx-card"><h3>Chats per day</h3><div class="lcx-chart">' + areaChart(d.day) + '</div></div><div class="lcx-g lcx-g2" style="margin-top:12px"><div class="lcx-card"><h3>Busiest hours</h3>' + heat(d.heat) + '</div><div class="lcx-card"><h3>Ratings</h3>' + bl(rd.filter(function (x) { return true; })) + '</div></div>' +
      '<div class="lcx-g lcx-g4"><div class="lcx-card"><h3>Countries</h3>' + bl(d.countries) + '</div><div class="lcx-card"><h3>Topics</h3>' + bl(d.topics) + '</div><div class="lcx-card"><h3>Started on page</h3>' + bl(d.pages) + '</div><div class="lcx-card"><h3>Devices</h3>' + bl(d.devices) + '</div></div>' +
      '<div class="lcx-card flush"><div class="flush-h"><h3>Team</h3></div><div class="lcx-tw"><table class="lcx-t"><thead><tr><th>Agent</th><th>Chats</th><th>First response</th><th>Rating</th></tr></thead><tbody>' + (d.agents.length ? d.agents.map(function (a) { return '<tr><td>' + esc(a.name || '#' + a.id) + '</td><td>' + N(a.c) + '</td><td>' + DUR(a.frt) + '</td><td>' + (a.rate ? (+a.rate).toFixed(1) : '-') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="lcx-empty">No assigned chats yet.</td></tr>') + '</tbody></table></div></div>';
  }

  /* ───────── saved replies ───────── */
  function viewCanned(m) {
    var admin = S.me.full;
    m.innerHTML = '<div class="lcx-pane"><div class="lcx-head"><div><h2>Saved replies</h2><p>Type <b>/</b> in a reply to insert one. Use {name} for the visitor\'s first name and {agent} for yours.</p></div>' + (admin ? '<button class="lcx-btn pri" id="cnNew">Add reply</button>' : '') + '</div><div class="lcx-card flush"><div class="lcx-tw"><table class="lcx-t"><thead><tr><th>Title</th><th>Shortcut</th><th>Message</th><th></th></tr></thead><tbody id="cnB"></tbody></table></div></div></div>';
    var paint = function () { $('#cnB').innerHTML = S.canned.length ? S.canned.map(function (c) { return '<tr><td>' + esc(c.title) + (+c.enabled ? '' : ' <span class="lcx-tag">off</span>') + '</td><td>' + (c.shortcut ? '/' + esc(c.shortcut) : '') + '</td><td style="max-width:420px;white-space:pre-wrap">' + esc(c.body) + '</td><td>' + (admin ? '<button class="lcx-btn sm" data-ce="' + c.id + '">Edit</button> <button class="lcx-btn sm danger" data-cd="' + c.id + '">Delete</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="lcx-empty">No saved replies yet.</td></tr>'; }; paint();
    var edit = function (c) { c = c || { id: 0, title: '', shortcut: '', body: '', enabled: 1 }; var md = modal('<h3>' + (c.id ? 'Edit' : 'New') + ' saved reply</h3><div style="display:grid;gap:8px"><input type="text" id="ct" placeholder="Title" maxlength="80" value="' + esc(c.title) + '"><input type="text" id="cs" placeholder="Shortcut (letters, e.g. refund)" maxlength="30" value="' + esc(c.shortcut) + '"><textarea id="cb" rows="5" placeholder="Message">' + esc(c.body) + '</textarea><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ce"' + (+c.enabled ? ' checked' : '') + '> Enabled</label></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="lcx-btn" id="cx">Cancel</button><button class="lcx-btn pri" id="cv">Save</button></div>');
      $('#cx', md).onclick = function () { md.remove(); }; $('#cv', md).onclick = function () { api('canned_save', { id: c.id, title: $('#ct', md).value, shortcut: $('#cs', md).value, body: $('#cb', md).value, enabled: $('#ce', md).checked ? 1 : 0 }).then(function (d) { S.canned = d.canned; md.remove(); paint(); toast('Saved.'); }).catch(function (e) { toast(e.message, true); }); }; };
    if (admin) $('#cnNew').onclick = function () { edit(); };
    $('#cnB').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-ce')) edit(S.canned.filter(function (c) { return String(c.id) === b.getAttribute('data-ce'); })[0]); if (b.hasAttribute('data-cd') && confirm('Delete this reply?')) api('canned_delete', { id: b.getAttribute('data-cd') }).then(function (d) { S.canned = d.canned; paint(); }).catch(function (x) { toast(x.message, true); }); };
  }

  /* ───────── settings (generated from this schema; the server validates every value again) ───────── */
  var YN = [['1', 'On'], ['0', 'Off']];
  var SCHEMA = [
    ['Widget', [['enabled', 'b', 'Live chat enabled', 'Master switch. Off hides the widget everywhere.'], ['show_on', 'e', 'Show the widget on', 'Where visitors see the chat button.', [['all', 'Every page'], ['contact', 'Contact page only'], ['custom', 'Contact page + listed pages']]], ['show_paths', 't', 'Extra pages', 'Comma separated paths, e.g. /help,/membership (used with "Contact page + listed pages").'], ['hide_paths', 't', 'Hide on pages', 'Comma separated path prefixes where the widget never shows.'], ['mobile', 'e', 'Chat button on phones', 'Hidden still lets the Contact page buttons open chat.', [['show', 'Show'], ['hide', 'Hide']]], ['guests', 'b', 'Allow guests', 'Off means only signed-in members can chat.'], ['proactive', 'b', 'Proactive invitations', 'Lets staff invite a visitor from the Visitors tab.'], ['presence', 'b', 'Track visitors online', 'Needed for the Visitors tab and visit notifications.']]],
    ['Live updates', [['ping_open', 'i', 'Open chat: check every (seconds)', '2 to 60. How often a visitor\'s open chat asks for news and reports typing. Lower is faster but makes more requests.'], ['admin_ping', 'i', 'Staff panel: refresh every (seconds)', '2 to 60. How often this panel checks for new messages and typing.'], ['ping_idle', 'i', 'Closed chat: check every (seconds)', '10 to 300. A slow ping while the chat window is closed (it is also what tells you someone is on the page).'], ['typing', 'b', 'Show "typing…"', 'Both ways.'], ['typing_preview', 'b', 'Staff see what the visitor types', 'Shows the unsent text. The visitor is told in the chat window that the team can see it.'], ['read_receipts', 'b', 'Show "Seen"', '']]],
    ['Appearance', [['brand', 's', 'Name in the header', ''], ['accent', 'c', 'Main colour', 'Header, button and the visitor\'s bubbles.'], ['position', 'e', 'Side of the screen', '', [['right', 'Right'], ['left', 'Left']]], ['launcher_style', 'e', 'Chat button', '', [['icon', 'Icon only'], ['label', 'Icon and text']]], ['launcher_label', 's', 'Chat button text', ''], ['launcher_size', 'i', 'Button size (px)', '44 to 80'], ['offset_x', 'i', 'Distance from the side (px)', ''], ['offset_y', 'i', 'Distance from the bottom (px)', ''], ['panel_width', 'i', 'Window width (px)', '320 to 520'], ['panel_height', 'i', 'Window height (px)', '420 to 900'], ['radius', 'i', 'Corner roundness (px)', '0 to 28']]],
    ['Messages', [['welcome_title', 's', 'Welcome title', '{name} becomes ", Firstname" for signed-in members.'], ['welcome_text', 't', 'Welcome text', ''], ['offline_title', 's', 'Offline title', ''], ['offline_text', 't', 'Offline text', ''], ['placeholder', 's', 'Message box hint', ''], ['reply_text', 's', 'Reply time line', 'Shown under the name when you are online.'], ['show_ai', 'b', 'Suggest PhotoZone AI', 'Shown only when the AI panel is switched on.'], ['ai_text', 's', 'AI suggestion text', ''], ['show_help', 'b', 'Show Help Center link', '']]],
    ['Chat experience', [['topics_on', 'b', 'Topic and subtopic picker', 'Uses the Topics & Templates from this page. A subtopic writes the ready message, like the contact form.'], ['ask_details', 'b', 'Ask for name and email after the first message', 'Optional for the visitor, never blocks sending.'], ['sound', 'b', 'Sound for visitors', ''], ['avatars', 'b', 'Show profile pictures', ''], ['agent_names', 'b', 'Show agent first names', 'Off shows "Support".'], ['rating', 'b', 'Ask for a rating when a chat ends', ''], ['transcript', 'b', 'Let visitors email themselves the chat', '']]],
    ['Hours', [['hours_mode', 'e', 'Availability', '', [['always', 'Always online'], ['schedule', 'Only during opening hours']]], ['timezone', 's', 'Time zone', 'e.g. Asia/Dhaka'], ['hours_start', 's', 'Opens at', 'HH:MM, 24 hour'], ['hours_end', 's', 'Closes at', 'HH:MM, 24 hour'], ['hours_days', 's', 'Open days', '1 = Monday ... 7 = Sunday, comma separated'], ['need_staff', 'b', 'Online only when someone is in the panel', 'Off means open hours are enough.'], ['offline_ticket', 'b', 'Save offline messages as tickets', 'They also appear in Tickets.']]],
    ['Notifications', [['notify_contact_visit', 'b', 'Web notification: someone opens the Contact page', 'Instant. Bell only, never email.'], ['contact_cooldown', 'i', 'Contact page: same visitor again after (seconds)', '30 or more.'], ['notify_chat_open', 'b', 'Web notification: a visitor opens the chat window', 'A session starts, so you can write first. Bell only.'], ['staff_web_visit', 'e', 'Web notification: visitors on other pages', 'Bell only, never email.', [['off', 'Off'], ['all', 'Any page with the widget']]], ['visit_cooldown', 'i', 'Other pages: same visitor again after (seconds)', ''], ['visit_cap_hour', 'i', 'Other pages: max notifications per hour', ''], ['staff_web_chat', 'b', 'Web notification: first message of a chat', ''], ['staff_email_chat', 'b', 'Email: first message of a chat', 'Goes to the same addresses as new contact form messages, from mail@support.photozonegraphy.com.'], ['staff_email_extra', 's', 'Extra email recipients', 'Comma separated.'], ['staff_web_msg', 'b', 'Web notification: later messages', 'Skipped when someone is already viewing that chat.'], ['visitor_web', 'b', 'Notify members on the site', 'When you reply and they are not in the chat.'], ['email_fallback', 'b', 'Email fallback', 'If a reply is still unseen, and its notification unopened, after the delay below.'], ['email_delay', 'i', 'Email delay (seconds)', '60 to 900. 180 = 3 minutes.'], ['mail_url', 's', 'Mail composer page', 'Used by "Email this contact".']]],
    ['Pictures and files', [['files_on', 'b', 'Members can send pictures in live chat', 'Signed-in members only. Pictures are stored on the main R2 in the contact folder, then a folder per profile UID.'], ['form_files_on', 'b', 'Members can attach pictures to the contact form', ''], ['file_max_mb', 'i', 'Largest picture (MB)', 'The most one picture can weigh when stored. 1 to 200. The PHP upload limit must be at least this.'], ['file_src_mb', 'i', 'Largest picture before shrinking (MB)', 'Pictures between the two limits are made smaller in the visitor browser to fit. Anything above this is refused. 20 to 500.'], ['file_max_count', 'i', 'Pictures per message', '1 to 30.'], ['file_day_max', 'i', 'Pictures per member per day', ''], ['file_days_keep', 'i', 'Delete pictures after (days)', 'Removed from R2 automatically.'], ['link_bar', 'b', 'Show the Cloud link bar when the limit is reached', 'Lets a member paste a Cloud or Transfer share link instead.'], ['cloud_url', 's', 'Cloud address', 'Where the link bar sends members.']]],
    ['Contact form limits', [['form_per_ip', 'i', 'Forms per IP in the window', ''], ['form_per_user', 'i', 'Forms per member in the window', ''], ['form_window_h', 'i', 'Window (hours)', ''], ['priority_plans', 'b', 'Priority for Pro and Max members', 'Marks their chats and tickets as priority.'], ['ai_handoff', 'b', 'Show "Talk to a person" in PhotoZone AI', '']]],
    ['Protection and data', [['max_len', 'i', 'Max message length', ''], ['rate_per_min', 'i', 'Messages per minute', 'Per visitor.'], ['new_per_hour', 'i', 'New chat sessions per hour per IP', ''], ['max_links', 'i', 'Max links per message', ''], ['blocked_words', 't', 'Blocked words', 'Comma separated.'], ['auto_close_hours', 'i', 'Auto close after (hours)', '0 = never.'], ['empty_hours', 'i', 'Remove unused sessions after (hours)', 'Sessions that were opened but never used. 0 = keep.'], ['retention_days', 'i', 'Delete closed chats after (days)', '0 = keep forever.']]]
  ];
  function viewSettings(m) {
    var v = S.settings; S.dirty = {};
    var field = function (f) {
      var k = f[0], t = f[1], val = v[k], h;
      if (t === 'b') h = '<span class="lcx-sw"><input type="checkbox" data-k="' + k + '"' + (+val ? ' checked' : '') + '><i></i></span>';
      else if (t === 'e') h = '<select data-k="' + k + '">' + f[4].map(function (o) { return '<option value="' + o[0] + '"' + (String(val) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
      else if (t === 't') h = '<textarea data-k="' + k + '" rows="2">' + esc(val) + '</textarea>';
      else if (t === 'c') h = '<input type="color" data-k="' + k + '" value="' + esc(val) + '">';
      else if (t === 'i') h = '<input type="number" data-k="' + k + '" value="' + esc(val) + '" style="width:140px">';
      else h = '<input type="text" data-k="' + k + '" value="' + esc(val) + '" style="width:100%">';
      return '<div class="lcx-f"><div><b>' + f[2] + '</b>' + (f[3] ? '<small>' + esc(f[3]) + '</small>' : '') + '</div><div>' + h + '</div></div>';
    };
    m.innerHTML = '<div class="lcx-pane"><div class="lcx-head"><div><h2>Settings</h2><p>Everything here applies to the widget on the whole site within about 5 minutes.</p></div><a class="lcx-btn" href="/contact?chat=1" target="_blank" rel="noopener">Preview on the Contact page</a></div><div class="lcx-set">' +
      SCHEMA.map(function (g) { return '<div class="lcx-sg"><h3>' + g[0] + '</h3>' + g[1].map(field).join('') + '</div>'; }).join('') + '<div class="lcx-sg"><h3>Blocked senders</h3><div id="lcxBl" style="padding:12px 14px"><span style="color:var(--mu)">Loading…</span></div></div><div class="lcx-sg"><h3>Admin log</h3><div id="lcxLg" style="padding:12px 14px;overflow:auto"><span style="color:var(--mu)">Loading…</span></div></div></div><div class="lcx-savebar"><button class="lcx-btn pri" id="stSave" disabled>Save changes</button><span id="stMsg" style="color:var(--mu)">No changes yet.</span></div></div>';
    var upd = function () { var n = Object.keys(S.dirty).length; $('#stSave').disabled = !n; $('#stMsg').textContent = n ? n + ' unsaved change' + (n > 1 ? 's' : '') : 'No changes yet.'; };
    m.addEventListener('input', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return; S.dirty[k] = e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value; upd(); });
    $('#stSave').onclick = function () { $('#stSave').disabled = true; api('settings_save', { settings: S.dirty }).then(function (d) { S.settings = d.settings; S.dirty = {}; try { localStorage.removeItem('pzg_lc_cfg'); } catch (e) { } upd(); toast('Saved. Live on the site shortly.'); }).catch(function (e) { toast(e.message, true); upd(); }); };
    var bl = function () { api('blocks', {}).then(function (d) { $('#lcxBl').innerHTML = (d.rows.length ? '<table class="lcx-t"><thead><tr><th>Type</th><th>Value</th><th>Applies to</th><th>Until</th><th>Reason</th><th></th></tr></thead><tbody>' + d.rows.map(function (r) { return '<tr><td>' + esc(r.kind) + '</td><td>' + esc(r.value) + '</td><td>' + ({ all: 'Chat and form', chat: 'Chat', form: 'Form' }[r.scope] || 'Chat and form') + '</td><td>' + fmtD(r.until_ts) + ' ' + fmtT(r.until_ts) + '</td><td>' + esc(r.reason) + '</td><td><button class="lcx-btn sm" data-ub="' + r.id + '">Unblock</button></td></tr>'; }).join('') + '</tbody></table>' : '<span style="color:var(--mu)">Nobody is blocked.</span>') +
      '<div class="lcx-fl" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));align-items:end"><label>Type<select id="nbK"><option value="ip">IP address</option><option value="user">Member id</option><option value="email">Email</option></select></label><label>Value<input id="nbV" maxlength="120"></label><label>Applies to<select id="nbS"><option value="all">Chat and form</option><option value="chat">Chat</option><option value="form">Form</option></select></label><label>For<select id="nbH">' + HRS.map(function (h, i) { return '<option value="' + h[0] + '"' + (i === 2 ? ' selected' : '') + '>' + h[1] + '</option>'; }).join('') + '</select></label><button class="lcx-btn pri" id="nbA">Block</button></div>'; }).catch(function () { }); }; bl();
    var lg = function () { api('log', {}).then(function (d) { $('#lcxLg').innerHTML = d.rows.length ? '<table class="lcx-t"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead><tbody>' + d.rows.map(function (r) { return '<tr><td>' + fmtD(r.ts) + ' ' + fmtT(r.ts) + '</td><td>' + esc(r.name || '') + '</td><td>' + esc(r.action) + '</td><td>' + esc(r.target) + '</td><td>' + esc(r.detail) + '</td></tr>'; }).join('') + '</tbody></table>' : '<span style="color:var(--mu)">Nothing logged yet.</span>'; }).catch(function () { }); }; lg();
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ub]'); if (b) { api('unblock', { id: b.getAttribute('data-ub') }).then(function () { bl(); lg(); }).catch(function (x) { toast(x.message, true); }); return; }
      if (e.target.id === 'nbA') api('block_add', { kind: $('#nbK').value, value: $('#nbV').value.trim(), scope: $('#nbS').value, hours: +$('#nbH').value, reason: 'Added by hand' }).then(function () { toast('Blocked.'); bl(); lg(); }).catch(function (x) { toast(x.message, true); });
    });
  }

  /* ───────── dashboard card ───────── */
  function mountDash() {
    var host = $('#lcxDash'); if (!host) return; host.className = 'lcx lcx-dash'; host.setAttribute('data-t', root.getAttribute('data-t') || 'dark'); host.style.cssText = root.style.cssText;
    api('analytics', { days: 30 }).then(function (d) { host.innerHTML = '<div class="lcx-pane"><div class="lcx-head"><div><h2>Live chat, last 30 days</h2><p>' + d.visitors_now + ' visitors online · ' + d.online_now + ' team members available</p></div><button class="lcx-btn pri" id="lcxGo">Open Live Chat</button></div>' + kpis(d) + '<div class="lcx-card"><h3>Chats per day</h3><div class="lcx-chart">' + areaChart(d.day) + '</div></div></div>'; $('#lcxGo', host).onclick = function () { var b = $('#nav-livechat'); if (b) b.click(); }; }).catch(function () { host.innerHTML = ''; });
  }

  /* ───────── boot + hook into the sidebar of admin_contact ───────── */
  function hookNav() {   // admin_contact.js calls PZGLiveChatAdmin.activate(true/false) when the tab is shown or left
    window.PZGLiveChatAdmin = { activate: function (on) { activate(on); if (on && $('#lcxMain') && !$('#lcxMain').innerHTML) setTab(S.tab || 'inbox'); } };
    var pl = document.getElementById('panel-livechat'); if (pl && pl.classList.contains('on')) activate(true);
  }
  function start() {
    root = $('#lcxRoot'); if (!root) return; root.className = 'lcx'; theme();
    api('boot', {}).then(function (d) {
      S.me = d.me; S.agents = d.agents; S.settings = d.settings; S.canned = d.canned; S.topics = d.topics; S.mailUrl = d.mail_url; S.tUrl = d.transfer_url || ''; S.cUrl = d.cloud_url || ''; S.tz = d.tz || 'UTC'; S.counts = d.counts; S.rev = d.rev; S.online = d.online; S.iv = (d.settings && d.settings.admin_ping) || 4;
      shell(); root.addEventListener('click', onRootClick); root.addEventListener('change', onRootChange);
      var q = new URLSearchParams(location.search), tab = q.get('tab'); setTab(['inbox', 'visitors', 'analytics', 'canned', 'settings'].indexOf(tab) > -1 && (tab !== 'settings' || S.me.full) ? tab : 'inbox');
      if (+q.get('c')) { setTab('inbox'); openConv(+q.get('c')); }
      hookNav(); mountDash(); if (!S.active) badgeLoop();
    }).catch(function (e) { root.innerHTML = '<div class="lcx-err">Live chat could not load: ' + esc(e.message) + '</div>'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();