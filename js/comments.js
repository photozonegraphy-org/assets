/**
 * comments.js - the comment section used under gallery photos and merit-list photographs.
 *   PZGComments.mount(element, { type: 'gallery' | 'merit' | 'honor', id: 123, lazy: true })
 * Loads only when it comes near the screen, 15 top-level comments at a time (infinite scroll); replies load per thread.
 * Server: /comments_api.php. Styles: comments.css. A new mount on the same element replaces the old one (no stale photo).
 */
(function () {
  'use strict';
  var API = '/comments_api.php';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var enc = encodeURIComponent;

  function ago(ts) {
    var s = Math.max(0, Math.floor(Date.now() / 1000) - ts);
    if (s < 45) return 'just now';
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.round(s / 86400) + ' d ago';
    try { return new Date(ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  }
  function getJSON(url) {
    return fetch(url, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'bad', message: 'Something went wrong.' }; }); });
  }
  function postJSON(data) {
    var fd = new FormData(); Object.keys(data).forEach(function (k) { if (data[k] != null) fd.append(k, data[k]); });
    return fetch(API, { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'bad', message: 'Something went wrong.' }; }); });
  }

  function mount(host, opts) {
    if (!host) return null;
    if (host._pzc) host._pzc.destroy();
    var S = { type: opts.type, id: String(opts.id), token: 0, csrf: '', can: false, reason: '', reasonText: '', me: null, total: 0, sort: '', isOwner: false, enabled: true, maxid: 0, likes: null, reasons: {}, newCount: 0, poll: null, next: null, loading: false, max: 1000, kinds: {}, login: '/auth/login', byId: {}, started: false };
    var io = null, ioStart = null, dead = false;
    host.classList.add('pzc'); host.removeAttribute('hidden');
    host.innerHTML = '<div class="pzc-top"><h3 class="pzc-title">Comments <span class="pzc-count" data-count></span></h3>' +
      '<span class="pzc-tools" data-tools></span><label class="pzc-sort"><span class="pzc-sr">Sort comments</span><select data-sort><option value="relevant">Relevant</option><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="top">Top</option></select></label></div>' +
      '<div class="pzc-compose" data-compose></div><button type="button" class="pzc-pill" data-pill hidden></button><div class="pzc-box" data-box><div class="pzc-list" data-list role="feed" aria-busy="false"></div>' +
      '<div class="pzc-empty" data-empty hidden></div><div class="pzc-sentinel" data-sentinel></div><button type="button" class="pzc-loadmore" data-loadmore hidden>Load more comments</button></div>';
    /* In a photo modal the comments scroll inside their own box on wide screens (so the photo recommendations below stay reachable); on phones a button loads more. On a page of its own they scroll with the page. */
    var boxEl = host.querySelector('[data-box]');
    var MODE = !opts.modal ? 'page' : ((window.matchMedia && window.matchMedia('(min-width:701px)').matches) ? 'box' : 'button');
    host.classList.add('pzc-m-' + MODE);
    var $ = function (sel) { return host.querySelector(sel); };
    var listEl = $('[data-list]'), compEl = $('[data-compose]'), emptyEl = $('[data-empty]'), sentinel = $('[data-sentinel]'), moreBtn = $('[data-loadmore]'), countEl = $('[data-count]'), sortEl = $('[data-sort]'), toolsEl = $('[data-tools]'), pillEl = $('[data-pill]');

    function setTotal(n) {
      S.total = n; countEl.textContent = n > 0 ? '(' + n + ')' : '';
      try { document.querySelectorAll('[data-stat="comments"]').forEach(function (e) { e.textContent = n > 0 ? n.toLocaleString() : '\u2014'; }); } catch (x) { }
      try { document.dispatchEvent(new CustomEvent('pzg:comments', { detail: { type: S.type, id: S.id, total: n } })); } catch (e) { }
    }
    function skeleton(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="pzc-skel"><span class="pzc-skel-av"></span><span class="pzc-skel-l"><i></i><i></i></span></div>'; return h; }
    function avatar(u) {
      var inner = u.av ? '<img src="' + esc(u.av) + '" alt="" width="36" height="36" loading="lazy" decoding="async" onerror="this.remove()">' : '';
      return '<span class="pzc-av">' + inner + '<b>' + esc((u.name || '?').trim().charAt(0).toUpperCase()) + '</b></span>';
    }

    /* ───────── one comment ───────── */
    function build(c) {
      var el = document.createElement('article');
      el.className = 'pzc-c' + (c.depth >= 4 ? ' pzc-deep' : '') + (c.pending ? ' is-pending' : '') + (c.gone ? ' is-gone' : '');
      el.id = 'c' + c.id; el.setAttribute('data-id', c.id);
      S.byId[c.id] = el; el._c = c;
      paint(el, c);
      return el;
    }
    function paint(el, c) {
      el._c = c;
      var keepReplies = el.querySelector('.pzc-replies');
      var u = c.u, head = '', body = '', acts = '';
      if (c.gone) {
        head = '<div class="pzc-head"><span class="pzc-gone">' + esc(c.gone) + '</span><time class="pzc-time">' + ago(c.ts) + '</time></div>';
        body = '';
        if (c.can_restore) acts = '<div class="pzc-acts"><button type="button" data-act="unhide">Restore comment</button></div>';
      } else {
        var prof = u.user ? '/@' + enc(u.user) : '#';
        head = '<div class="pzc-head"><a class="pzc-name" href="' + prof + '" target="_blank" rel="noopener">' + esc(u.name || 'Member') + '</a>' +
          (u.ver ? '<i class="fa-solid fa-circle-check pzc-ver" title="Verified" aria-label="Verified"></i>' : '') + (u.plan_html || '') +
          (u.badge && u.badge.label ? '<span class="pzc-badge pzc-m-' + esc(u.badge.material) + '" title="' + esc(u.badge.label) + '">' + (u.badge.glyph ? '<b>' + esc(u.badge.glyph) + '</b>' : '<i class="fa-solid ' + esc(u.badge.icon) + '" aria-hidden="true"></i>') + '<span>' + esc(u.badge.label) + '</span></span>' : '') +
          (c.owner ? '<span class="pzc-tag">Photographer</span>' : '') + (c.pinned ? '<span class="pzc-pin">Pinned</span>' : '') +
          '<span class="pzc-user">@' + esc(u.user || '') + '</span><time class="pzc-time" datetime="' + new Date(c.ts * 1000).toISOString() + '">' + ago(c.ts) + '</time>' +
          (c.edited ? '<span class="pzc-edited">Edited</span>' : '') + (c.pending ? '<span class="pzc-wait">Waiting for review</span>' : '') + '</div>';
        body = '<div class="pzc-body">' + c.body_html + '</div>';
        acts = '<div class="pzc-acts">';
        var ks = S.kinds || {}, rx = c.rx || {}, tot = 0, chips = '';
        Object.keys(ks).forEach(function (k) { if (rx[k] > 0) { tot += rx[k]; chips += '<span class="pzc-rxc' + (c.my === k ? ' is-my' : '') + '" title="' + esc(k) + '">' + ks[k] + ' ' + rx[k] + '</span>'; } });
        if (!c.pending && !c.mine && S.me && S.reason !== 'closed' && S.reason !== 'disabled') {
          acts += '<span class="pzc-rxw"><button type="button" data-act="rxopen" class="' + (c.my ? 'is-my' : '') + '" aria-haspopup="true">' + (c.my && ks[c.my] ? ks[c.my] + ' ' + c.my.charAt(0).toUpperCase() + c.my.slice(1) : 'React') + '</button><span class="pzc-rxp" hidden>' +
            Object.keys(ks).map(function (k) { return '<button type="button" data-act="rx" data-k="' + k + '" title="' + esc(k.charAt(0).toUpperCase() + k.slice(1)) + '">' + ks[k] + '</button>'; }).join('') + '</span></span>';
        } else if (!S.me && chips === '' && !c.pending) acts += '<a href="' + esc(S.login) + '">React</a>';
        if (chips) acts += '<button type="button" class="pzc-rxs" data-act="rxlist" title="See who reacted">' + chips + '</button>';
        if (S.can && !c.pending) acts += '<button type="button" data-act="reply">Reply</button>';
        else if (!S.can && S.reason === 'login' && !c.pending) acts += '<a href="' + esc(S.login) + '">Log in to reply</a>';
        if (c.mine) acts += '<button type="button" data-act="edit">Edit</button><button type="button" data-act="del">Delete</button>';
        if (S.me && c.mine && !c.parent) acts += '<button type="button" data-act="mute">Mute thread</button>';
        if (S.isOwner && !c.parent && !c.pending) acts += '<button type="button" data-act="pin">' + (c.pinned ? 'Unpin' : 'Pin') + '</button>';
        if (c.can_hide) acts += '<button type="button" data-act="hide">Hide</button>';
        if (S.me && !c.mine && !c.pending) acts += '<button type="button" data-act="report">Report</button>';
        acts += '</div>';
      }
      var left = c.gone ? '<span class="pzc-av pzc-av-gone"></span>' : (u.user ? '<a href="/@' + enc(u.user) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + avatar(u) + '</a>' : avatar(u));
      el.innerHTML = left + '<div class="pzc-main">' + head + body + acts + '<div class="pzc-slot"></div></div>';
      var main = el.querySelector('.pzc-main');
      if (keepReplies) main.appendChild(keepReplies); else main.appendChild(repliesBox(el, c));
    }
    function repliesBox(el, c) {
      var box = document.createElement('div'); box.className = 'pzc-replies';
      box.innerHTML = '<div class="pzc-rlist"></div><button type="button" class="pzc-rmore" data-act="replies" hidden></button>';
      box._state = { next: 0, loaded: 0, loading: false, started: false };
      updateRMore(el, c);
      return box;
    }
    function updateRMore(el, c) {
      var box = el.querySelector('.pzc-replies'); if (!box) return;
      var btn = box.querySelector('[data-act="replies"]'), st = box._state;
      var left = Math.max(0, c.replies - st.loaded);
      if (st.started && st.next === null) { btn.hidden = true; return; }
      if (left <= 0 && !(st.started && st.next)) { btn.hidden = true; return; }
      btn.hidden = false;
      btn.textContent = st.loaded ? 'View more replies' : (c.replies === 1 ? 'View 1 reply' : 'View ' + c.replies + ' replies');
    }
    function addNode(parentList, c, atStart) {
      if (c.id > S.maxid) S.maxid = c.id;
      if (S.byId[c.id]) { paint(S.byId[c.id], c); return S.byId[c.id]; }
      var n = build(c);
      if (atStart && parentList.firstChild) parentList.insertBefore(n, parentList.firstChild); else parentList.appendChild(n);
      return n;
    }

    /* ───────── forms ───────── */
    function form(opts2) {
      var f = document.createElement('form'); f.className = 'pzc-form'; f.noValidate = true;
      f.innerHTML = '<textarea rows="' + (opts2.rows || 2) + '" maxlength="' + S.max + '" placeholder="' + esc(opts2.placeholder) + '" aria-label="' + esc(opts2.placeholder) + '"></textarea>' +
        '<div class="pzc-form-row"><span class="pzc-err" role="alert"></span><span class="pzc-chars"></span>' +
        (opts2.cancel ? '<button type="button" class="pzc-btn pzc-btn-g" data-cancel>Cancel</button>' : '') + '<button type="submit" class="pzc-btn">' + esc(opts2.submit) + '</button></div>';
      var ta = f.querySelector('textarea'), chars = f.querySelector('.pzc-chars'), err = f.querySelector('.pzc-err'), btn = f.querySelector('[type=submit]');
      if (opts2.value) ta.value = opts2.value;
      var upd = function () { var n = ta.value.length; chars.textContent = n > S.max * 0.8 ? n + '/' + S.max : ''; ta.style.height = 'auto'; ta.style.height = Math.min(220, ta.scrollHeight + 2) + 'px'; };
      ta.addEventListener('input', upd); upd();
      ta.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : btn.click(); } if (e.key === 'Escape' && opts2.cancel) { var cc = f.querySelector('[data-cancel]'); if (cc) cc.click(); } });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn.disabled) return;
        var val = ta.value.trim(); if (!val) { err.textContent = 'Write something first.'; return; }
        err.textContent = ''; btn.disabled = true; ta.disabled = true; var old = btn.textContent; btn.textContent = 'Posting…';
        var my = S.token;
        opts2.send(val).then(function (j) {
          if (my !== S.token || dead) return;
          btn.disabled = false; ta.disabled = false; btn.textContent = old;
          if (!j || !j.ok) {
            err.textContent = (j && j.message) || 'Something went wrong. Please try again.';
            if (j && j.retry && j.error !== 'day') { var left = Math.min(60, j.retry); btn.disabled = true; var t = setInterval(function () { left--; if (left <= 0 || dead) { clearInterval(t); btn.disabled = false; } }, 1000); }
            if (j && (j.error === 'csrf')) err.textContent = 'Please refresh the page and try again.';
            return;
          }
          if (j.notice) flash(j.notice);
          opts2.done(j, f);
        }).catch(function () { if (my !== S.token) return; btn.disabled = false; ta.disabled = false; btn.textContent = old; err.textContent = 'Network problem. Please try again.'; });
      });
      attachMentions(ta, f);
      var cn = f.querySelector('[data-cancel]'); if (cn) cn.addEventListener('click', function () { opts2.onCancel && opts2.onCancel(f); });
      return f;
    }
    function attachMentions(ta, f) {
      if (!S.me) return;
      var box = document.createElement('div'); box.className = 'pzc-mn'; box.hidden = true; box.setAttribute('role', 'listbox'); f.insertBefore(box, f.firstChild.nextSibling);
      var items = [], sel = 0, timer = null, seq = 0, start = -1;
      function hide() { box.hidden = true; items = []; start = -1; }
      function draw() {
        box.innerHTML = items.map(function (u, i) {
          return '<button type="button" role="option" data-i="' + i + '" class="' + (i === sel ? 'is-sel' : '') + '"><span class="pzc-av">' + (u.av ? '<img src="' + esc(u.av) + '" alt="" loading="lazy">' : '') + '<b>' + esc((u.name || '?').charAt(0).toUpperCase()) + '</b></span><span class="pzc-mn-t"><strong>' + esc(u.name) + '</strong><small>@' + esc(u.user) + (u.why ? ' · ' + esc(u.why) : '') + '</small></span></button>';
        }).join(''); box.hidden = !items.length;
      }
      function pick(i) {
        var u = items[i]; if (!u) return;
        var v = ta.value, caret = ta.selectionStart;
        ta.value = v.slice(0, start) + '@' + u.user + ' ' + v.slice(caret);
        var pos = start + u.user.length + 2; ta.setSelectionRange(pos, pos); hide(); ta.focus(); ta.dispatchEvent(new Event('input'));
      }
      ta.addEventListener('input', function () {
        var caret = ta.selectionStart, m = /(^|[\s(])@([A-Za-z0-9_.]{0,30})$/.exec(ta.value.slice(0, caret));
        if (!m) { hide(); return; }
        start = caret - m[2].length - 1; var q = m[2]; clearTimeout(timer); var my = ++seq;
        timer = setTimeout(function () {
          getJSON(API + '?action=mentions&type=' + enc(S.type) + '&id=' + enc(S.id) + '&q=' + enc(q)).then(function (j) {
            if (my !== seq || dead || !j || !j.ok) return; items = j.items || []; sel = 0; draw();
          });
        }, 180);
      });
      ta.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % items.length; draw(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; draw(); }
        else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); pick(sel); }
        else if (e.key === 'Escape') { e.stopPropagation(); hide(); }
      }, true);
      box.addEventListener('mousedown', function (e) { var b = e.target.closest('button[data-i]'); if (b) { e.preventDefault(); pick(+b.getAttribute('data-i')); } });
      ta.addEventListener('blur', function () { setTimeout(hide, 150); });
    }
    function flash(msg) {
      var n = document.createElement('div'); n.className = 'pzc-flash'; n.textContent = msg; compEl.parentNode.insertBefore(n, compEl.nextSibling);
      setTimeout(function () { n.remove(); }, 6000);
    }
    function renderCompose() {
      compEl.innerHTML = '';
      if (S.can) {
        var row = document.createElement('div'); row.className = 'pzc-crow';
        row.innerHTML = S.me ? avatar(S.me) : '';
        var f = form({ placeholder: 'Add a comment…', submit: 'Post', rows: 2,
          send: function (v) { return postJSON({ action: 'post', type: S.type, id: S.id, body: v, csrf_token: S.csrf }); },
          done: function (j, fm) { fm.querySelector('textarea').value = ''; fm.querySelector('textarea').dispatchEvent(new Event('input')); addTop(j.item); setTotal(j.total); } });
        row.appendChild(f); compEl.appendChild(row);
      } else {
        var m = S.reasonText || 'Comments are closed.';
        compEl.innerHTML = '<p class="pzc-note">' + (S.reason === 'login' ? '<a href="' + esc(S.login) + '">Log in</a> to join the conversation.' : esc(m)) + '</p>';
      }
    }
    function addTop(c) {
      emptyEl.hidden = true;
      if (S.sort === 'oldest' && S.next === null) { addNode(listEl, c, false); } else addNode(listEl, c, true);
    }

    /* ───────── actions inside a comment ───────── */
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b || !host.contains(b)) return;
      var el = b.closest('.pzc-c'); if (!el && b.getAttribute('data-act') !== 'replies') return;
      var act = b.getAttribute('data-act');
      if (b.getAttribute('data-act') === 'replies') { el = b.closest('.pzc-c'); loadReplies(el); return; }
      var c = el._c, slot = el.querySelector(':scope > .pzc-main > .pzc-slot');
      if (act === 'rxopen') { var pp = b.parentNode.querySelector('.pzc-rxp'); var was = pp.hidden; closePickers(); pp.hidden = !was; return; }
      if (act === 'rxlist') { openReactors(el, c, slot); return; }
      if (act === 'rx') { closePickers(); react(el, c, b.getAttribute('data-k')); return; }
      if (act === 'report') { openReport(el, c, slot); return; }
      if (act === 'hide' || act === 'unhide') { modAct(el, c, act); return; }
      if (act === 'pin') { postJSON({ action: c.pinned ? 'unpin' : 'pin', id: c.id, csrf_token: S.csrf }).then(function (j) { if (j && j.ok) load(true); else flash((j && j.message) || 'Could not do this.'); }); return; }
      if (act === 'mute') { postJSON({ action: 'mute', id: c.id, csrf_token: S.csrf }).then(function (j) { flash((j && j.message) || 'Could not do this.'); }); return; }
      if (act === 'reply') { openReply(el, c, slot); }
      else if (act === 'edit') { openEdit(el, c, slot); }
      else if (act === 'del') { openDelete(el, c, slot); }
    });
    function closePickers() { host.querySelectorAll('.pzc-rxp').forEach(function (p) { p.hidden = true; }); }
    document.addEventListener('click', function (e) { if (!dead && !e.target.closest('.pzc-rxw')) closePickers(); });
    function react(el, c, kind) {
      var oldRx = c.rx, oldMy = c.my, rx = Object.assign({}, c.rx || {});
      if (c.my) rx[c.my] = Math.max(0, (rx[c.my] || 1) - 1);
      if (kind !== c.my) rx[kind] = (rx[kind] || 0) + 1;
      c.rx = rx; c.my = kind === c.my ? '' : kind; paint(el, c);
      postJSON({ action: 'react', id: c.id, kind: kind, csrf_token: S.csrf }).then(function (j) {
        if (dead) return;
        if (!j || !j.ok) { c.rx = oldRx; c.my = oldMy; paint(el, c); flash((j && j.message) || 'Could not save your reaction.'); return; }
        c.rx = j.rx; c.my = j.my; paint(el, c);
      }).catch(function () { c.rx = oldRx; c.my = oldMy; paint(el, c); });
    }
    function openReactors(el, c, slot) {
      if (slot.querySelector('.pzc-rl')) { slot.innerHTML = ''; return; }
      var ks = S.kinds || {}, rx = c.rx || {}, kind = '', off = 0, busy = false, done = false, seq = 0;
      var tabs = '<button type="button" data-k="" class="is-on">All</button>' + Object.keys(ks).filter(function (k) { return rx[k] > 0; }).map(function (k) { return '<button type="button" data-k="' + k + '">' + ks[k] + ' ' + rx[k] + '</button>'; }).join('');
      slot.innerHTML = '<div class="pzc-rl"><div class="pzc-rl-t">' + tabs + '<button type="button" class="pzc-rl-x" aria-label="Close">\u00d7</button></div><div class="pzc-rl-l"></div><div class="pzc-rl-s"></div></div>';
      var wrap = slot.querySelector('.pzc-rl-l'), sent = slot.querySelector('.pzc-rl-s'), my = S.token, rio = null;
      function more() {
        if (busy || done || dead || my !== S.token) return; busy = true; var q = ++seq;
        getJSON(API + '?action=reactors&id=' + c.id + '&kind=' + kind + '&cursor=' + off).then(function (j) {
          if (q !== seq || dead) return; busy = false;
          if (!j || !j.ok) { done = true; if (!off) wrap.innerHTML = '<p class="pzc-note">Could not load.</p>'; return; }
          wrap.insertAdjacentHTML('beforeend', j.items.map(function (r) { var u = r.u; return '<a class="pzc-rp" href="/@' + enc(u.user) + '" target="_blank" rel="noopener">' + avatar(u) + '<span class="pzc-rp-n"><b>' + esc(u.name) + '</b>' + (u.ver ? ' <i class="fa-solid fa-circle-check pzc-ver"></i>' : '') + (u.plan_html || '') + '<small>@' + esc(u.user) + '</small></span><span class="pzc-rp-e">' + (r.emoji || '') + '</span></a>'; }).join(''));
          off = j.next === null ? off : j.next; if (j.next === null) done = true;
          if (!wrap.children.length) wrap.innerHTML = '<p class="pzc-note">No reactions yet.</p>';
        }).catch(function () { busy = false; });
      }
      if ('IntersectionObserver' in window) { rio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) more(); }, { root: wrap, rootMargin: '120px' }); rio.observe(sent); }
      slot.querySelector('.pzc-rl-t').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('pzc-rl-x')) { if (rio) rio.disconnect(); slot.innerHTML = ''; return; }
        slot.querySelectorAll('.pzc-rl-t button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        kind = b.getAttribute('data-k'); off = 0; done = false; wrap.innerHTML = ''; more();
      });
      more();
    }
    function modAct(el, c, act) {
      postJSON({ action: act, id: c.id, csrf_token: S.csrf }).then(function (j) {
        if (dead) return; if (!j || !j.ok) { flash((j && j.message) || 'Could not do this.'); return; }
        setTotal(j.total);
        if (act === 'hide') { c.gone = 'This comment was hidden by the photographer.'; c.can_restore = true; c.can_hide = false; c.body_html = ''; paint(el, c); } else load(true);
      });
    }
    function openReport(el, c, slot) {
      if (slot.querySelector('.pzc-report')) { slot.innerHTML = ''; return; }
      var opts = Object.keys(S.reasons || {}).map(function (k) { return '<option value="' + k + '">' + esc(S.reasons[k]) + '</option>'; }).join('');
      slot.innerHTML = '<div class="pzc-report"><label>Why are you reporting this comment?<select data-r>' + opts + '</select></label><div class="pzc-form-row"><span class="pzc-err"></span><button type="button" class="pzc-btn pzc-btn-g" data-bl>Block this member</button><button type="button" class="pzc-btn pzc-btn-g" data-no>Cancel</button><button type="button" class="pzc-btn" data-yes>Report</button></div></div>';
      var err = slot.querySelector('.pzc-err');
      slot.querySelector('[data-no]').onclick = function () { slot.innerHTML = ''; };
      slot.querySelector('[data-bl]').onclick = function () { postJSON({ action: 'block', id: c.id, csrf_token: S.csrf }).then(function (j) { slot.innerHTML = '<p class="pzc-note">' + esc((j && j.message) || 'Could not do this.') + '</p>'; if (j && j.ok && j.blocked) setTimeout(function () { el.remove(); }, 800); }); };
      slot.querySelector('[data-yes]').onclick = function () {
        var b = this; b.disabled = true;
        postJSON({ action: 'report', id: c.id, reason: slot.querySelector('[data-r]').value, csrf_token: S.csrf }).then(function (j) {
          if (!j || !j.ok) { b.disabled = false; err.textContent = (j && j.message) || 'Could not send the report.'; return; }
          slot.innerHTML = '<p class="pzc-note">' + esc(j.message) + '</p>'; if (j.hidden) { c.gone = 'This comment was removed by a moderator.'; c.body_html = ''; paint(el, c); }
        });
      };
    }
    function renderTools() {
      var h = '';
      if (S.likes) h += '<button type="button" class="pzc-like' + (S.likes.mine ? ' is-my' : '') + '" data-tool="like" aria-pressed="' + (S.likes.mine ? 'true' : 'false') + '"><i class="fa-' + (S.likes.mine ? 'solid' : 'regular') + ' fa-heart" aria-hidden="true"></i> <span>' + (S.likes.count || 'Like') + '</span></button>';
      if (S.isOwner) h += '<button type="button" class="pzc-tool" data-tool="toggle">' + (S.enabled ? 'Turn comments off' : 'Turn comments on') + '</button>';
      toolsEl.innerHTML = h;
    }
    function setLikeStat() { try { document.querySelectorAll('[data-stat="likes"]').forEach(function (e) { e.textContent = S.likes && S.likes.count > 0 ? S.likes.count.toLocaleString() : '\u2014'; }); } catch (x) { } }
    toolsEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tool]'); if (!b) return; var k = b.getAttribute('data-tool');
      if (k === 'like') {
        if (!S.me) { location.href = S.login; return; }
        postJSON({ action: 'like', type: S.type, id: S.id, csrf_token: S.csrf }).then(function (j) { if (dead || !j) return; if (!j.ok) { flash(j.message || 'Could not like.'); return; } S.likes = { count: j.count, mine: j.mine }; renderTools(); setLikeStat(); });
      } else if (k === 'toggle') {
        postJSON({ action: 'toggle', type: S.type, id: S.id, enabled: S.enabled ? '0' : '1', csrf_token: S.csrf }).then(function (j) { if (dead || !j || !j.ok) return; S.enabled = j.enabled; S.can = j.enabled ? S.can : false; if (j.enabled) { load(true); } else { S.reason = 'disabled'; S.reasonText = 'Comments are turned off for this photograph.'; S.can = false; renderCompose(); renderTools(); } });
      }
    });
    function closeSlot(slot) { slot.innerHTML = ''; }
    function openReply(el, c, slot) {
      if (slot.querySelector('form')) { slot.querySelector('textarea').focus(); return; }
      slot.innerHTML = '';
      var f = form({ placeholder: 'Reply to ' + ((c.u && c.u.name) || 'this comment') + '…', submit: 'Reply', cancel: true, rows: 2,
        send: function (v) { return postJSON({ action: 'post', type: S.type, id: S.id, body: v, parent: c.id, csrf_token: S.csrf }); },
        done: function (j) {
          closeSlot(slot);
          var box = el.querySelector(':scope > .pzc-main > .pzc-replies'), list = box.querySelector('.pzc-rlist');
          c.replies += 1; var n = addNode(list, j.item, false); box._state.loaded += 1; updateRMore(el, c); setTotal(j.total);
          try { n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) { }
        }, onCancel: function () { closeSlot(slot); } });
      slot.appendChild(f); f.querySelector('textarea').focus();
    }
    function openEdit(el, c, slot) {
      if (slot.querySelector('form')) return;
      var bodyEl = el.querySelector(':scope > .pzc-main > .pzc-body'); if (bodyEl) bodyEl.hidden = true;
      var f = form({ placeholder: 'Edit your comment…', submit: 'Save', cancel: true, rows: 3, value: c.body || '',
        send: function (v) { return postJSON({ action: 'edit', id: c.id, body: v, csrf_token: S.csrf }); },
        done: function (j) { closeSlot(slot); c.body = j.item.body; Object.assign(c, j.item); paint(el, c); setTotal(j.total); },
        onCancel: function () { closeSlot(slot); if (bodyEl) bodyEl.hidden = false; } });
      slot.appendChild(f); var ta = f.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    }
    function openDelete(el, c, slot) {
      slot.innerHTML = '<div class="pzc-confirm"><span>Delete this comment?</span><button type="button" class="pzc-btn pzc-btn-d" data-yes>Delete</button><button type="button" class="pzc-btn pzc-btn-g" data-no>Cancel</button></div>';
      slot.querySelector('[data-no]').onclick = function () { closeSlot(slot); };
      slot.querySelector('[data-yes]').onclick = function () {
        var y = this; y.disabled = true; y.textContent = 'Deleting…';
        postJSON({ action: 'delete', id: c.id, csrf_token: S.csrf }).then(function (j) {
          if (dead) return;
          if (!j || !j.ok) { slot.innerHTML = '<p class="pzc-err">' + esc((j && j.message) || 'Could not delete. Please try again.') + '</p>'; return; }
          setTotal(j.total);
          if (j.gone_for_good) { var parentEl = el.parentNode && el.parentNode.closest('.pzc-c'); delete S.byId[c.id]; el.remove(); if (parentEl) { parentEl._c.replies = Math.max(0, parentEl._c.replies - 1); var bx = parentEl.querySelector(':scope > .pzc-main > .pzc-replies'); if (bx) bx._state.loaded = Math.max(0, bx._state.loaded - 1); updateRMore(parentEl, parentEl._c); } checkEmpty(); }
          else { Object.assign(c, j.item); el.classList.add('is-gone'); paint(el, c); }
        });
      };
    }
    function loadReplies(el) {
      var c = el._c, box = el.querySelector(':scope > .pzc-main > .pzc-replies'), st = box._state, list = box.querySelector('.pzc-rlist'), btn = box.querySelector('[data-act="replies"]');
      if (st.loading) return; st.loading = true; st.started = true; btn.disabled = true; btn.textContent = 'Loading…';
      var my = S.token;
      getJSON(API + '?action=replies&parent=' + c.id + '&cursor=' + (st.next || 0)).then(function (j) {
        if (my !== S.token || dead) return;
        st.loading = false; btn.disabled = false;
        if (!j || !j.ok) { btn.textContent = 'Could not load. Try again'; return; }
        j.items.forEach(function (r) { var had = !!S.byId[r.id]; addNode(list, r, false); if (!had) st.loaded += 1; });
        st.next = j.next; updateRMore(el, c);
      }).catch(function () { st.loading = false; btn.disabled = false; btn.textContent = 'Could not load. Try again'; });
    }

    /* ───────── list and infinite scroll ───────── */
    function checkEmpty() {
      var has = listEl.querySelector('.pzc-c');
      emptyEl.hidden = !!has || S.loading;
      if (!has) emptyEl.textContent = S.can ? 'No comments yet. Be the first to comment.' : 'No comments yet.';
    }
    function load(first) {
      if (S.loading || dead) return;
      if (!first && S.next === null) return;
      S.loading = true; listEl.setAttribute('aria-busy', 'true');
      var my = S.token, sk = null;
      if (first) { listEl.innerHTML = skeleton(3); S.byId = {}; emptyEl.hidden = true; }
      else { sk = document.createElement('div'); sk.innerHTML = skeleton(1); listEl.appendChild(sk); }
      getJSON(API + '?action=list&type=' + enc(S.type) + '&id=' + enc(S.id) + '&sort=' + S.sort + '&cursor=' + (first ? 0 : (S.next || 0))).then(function (j) {
        if (my !== S.token || dead) return;
        S.loading = false; listEl.setAttribute('aria-busy', 'false');
        if (first) listEl.innerHTML = ''; else if (sk) sk.remove();
        if (!j || !j.ok) {
          if (first) { listEl.innerHTML = ''; compEl.innerHTML = ''; emptyEl.hidden = false; emptyEl.textContent = (j && j.message) || 'Comments could not be loaded.'; }
          return;
        }
        if (first) { S.csrf = j.csrf || ''; S.can = !!j.can; S.reason = j.reason || ''; S.reasonText = j.reason_text || ''; S.me = j.me; S.login = j.login || S.login; S.max = j.max || S.max; S.kinds = j.kinds || {}; S.reasons = j.reasons || {}; S.isOwner = !!j.is_owner; S.enabled = j.enabled !== false; S.likes = j.likes || null; S.maxid = Math.max(S.maxid, j.maxid || 0);
          if (j.sort) { S.sort = j.sort; sortEl.value = j.sort; } if (!j.me) { var ro = sortEl.querySelector('option[value="relevant"]'); if (ro) ro.remove(); }
          renderTools(); setLikeStat(); pillEl.hidden = true; S.newCount = 0; setTotal(j.total); renderCompose(); }
        j.items.forEach(function (c) { addNode(listEl, c, false); });
        S.next = j.next; moreBtn.hidden = !(S.next !== null && (MODE === 'button' || !('IntersectionObserver' in window)));
        checkEmpty();
        if (first) deepLink();
        if (MODE !== 'button' && S.next !== null && sentinelVisible()) setTimeout(function () { load(false); }, 60);
      }).catch(function () { if (my !== S.token) return; S.loading = false; listEl.setAttribute('aria-busy', 'false'); if (sk) sk.remove(); moreBtn.hidden = false; });
    }
    function sentinelVisible() {
      var r = sentinel.getBoundingClientRect(), vp = MODE === 'box' ? boxEl.getBoundingClientRect() : { top: 0, bottom: window.innerHeight || 800 };
      return r.top < vp.bottom + 300 && r.bottom > vp.top - 300;
    }
    function flashNode(n) { try { n.scrollIntoView({ block: 'center' }); } catch (e) { } n.classList.add('pzc-hl'); setTimeout(function () { n.classList.remove('pzc-hl'); }, 3000); }
    function fetchReplies(el) {
      var box = el.querySelector(':scope > .pzc-main > .pzc-replies'), st = box._state, list = box.querySelector('.pzc-rlist'); st.started = true;
      return getJSON(API + '?action=replies&parent=' + el._c.id + '&cursor=' + (st.next || 0)).then(function (j) {
        if (!j || !j.ok) { st.next = null; return; }
        j.items.forEach(function (r) { var had = !!S.byId[r.id]; addNode(list, r, false); if (!had) st.loaded += 1; });
        st.next = j.next; updateRMore(el, el._c);
      });
    }
    function walk(el, path, i, guard) {
      if (dead || i >= path.length) { var t = S.byId[path[path.length - 1]]; if (t) flashNode(t); return; }
      var want = path[i];
      if (S.byId[want]) { walk(S.byId[want], path, i + 1, 0); return; }
      var box = el.querySelector(':scope > .pzc-main > .pzc-replies'); if (!box || guard > 12 || (box._state.started && box._state.next === null)) return;
      fetchReplies(el).then(function () { walk(el, path, i, guard + 1); });
    }
    function deepLink() {
      var m = /^#c(\d+)$/.exec(location.hash || ''); if (!m) return;
      var n = S.byId[m[1]]; if (n) { flashNode(n); return; }
      getJSON(API + '?action=thread&id=' + m[1]).then(function (j) {
        if (dead || !j || !j.ok || j.type !== S.type || String(j.target) !== S.id) return;
        var root = S.byId[j.root.id] || addNode(listEl, j.root, true);
        if (!j.path.length) { flashNode(root); return; }
        walk(root, [j.root.id].concat(j.path).slice(1), 0, 0);
      }).catch(function () { });
    }
    sortEl.addEventListener('change', function () { S.sort = sortEl.value; S.next = null; S.token++; var t = S.token; S.loading = false; load(true); });
    moreBtn.addEventListener('click', function () { load(false); });

    pillEl.addEventListener('click', function () { pillEl.hidden = true; S.newCount = 0; S.sort = S.me ? 'relevant' : 'newest'; sortEl.value = S.sort; S.next = null; S.token++; S.loading = false; load(true); });
    var idle = 0;
    function poll() {
      if (dead) return Promise.resolve(); if (!host.isConnected) { api.destroy(); return Promise.resolve(); }
      if (document.hidden || S.loading || !S.started) return Promise.resolve();
      return getJSON(API + '?action=since&type=' + enc(S.type) + '&id=' + enc(S.id) + '&after=' + S.maxid + '&ts=' + (S.ts || 0)).then(function (j) {
        if (dead || !j || !j.ok) return;
        var changed = false;
        if (j.now) S.ts = j.now;
        if (j.total !== S.total) { setTotal(j.total); changed = true; }
        if (j.new > 0) { S.newCount = j.new; pillEl.textContent = j.new === 1 ? '1 new comment' : j.new + ' new comments'; pillEl.hidden = false; changed = true; }
        (j.edited || []).forEach(function (c) {
          var el = S.byId[c.id]; if (!el || el.querySelector('form')) return;
          el._c = Object.assign(el._c, c); paint(el, el._c); changed = true;
        });
        idle = changed ? 0 : idle + 1;
      }).catch(function () { });
    }
    /* polls every 8 s while things happen, then slows down (20 s, then 45 s) when the section is quiet, and stops while the tab is hidden */
    function sched() { if (dead) return; var d = idle < 3 ? 8000 : (idle < 10 ? 20000 : 45000); S.poll = setTimeout(function () { poll().then(sched); }, d); }
    function start() {
      if (S.started || dead) return; S.started = true;
      S.ts = Math.floor(Date.now() / 1000) - 2; load(true); sched();
      if ('IntersectionObserver' in window) {
        if (MODE !== 'button') { io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) load(false); }, { root: MODE === 'box' ? boxEl : null, rootMargin: '300px 0px' }); io.observe(sentinel); }
      }
    }
    if (opts.lazy !== false && 'IntersectionObserver' in window) {
      ioStart = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { ioStart.disconnect(); ioStart = null; start(); } }, { rootMargin: '400px 0px' });
      ioStart.observe(host);
      listEl.innerHTML = '';
    } else start();

    var api = { destroy: function () { dead = true; S.token++; if (S.poll) clearTimeout(S.poll); if (io) io.disconnect(); if (ioStart) ioStart.disconnect(); host._pzc = null; host.innerHTML = ''; host.classList.remove('pzc'); } };
    host._pzc = api;
    return api;
  }

  window.PZGComments = { mount: mount };
})();
