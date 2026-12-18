/**
 * mailbox-extra.js   (PhotoZone Graphy, v5)   Clients mailbox: conversation and reply, compose, drafts, settings, pipeline, Cloud panel.
 * Upload to: https://cdn.photozonegraphy.com/js/mailbox-extra.js   (loaded by /clients/index.php after mailbox.js)
 * Talks only to /clients/api.php and /auth/contact-ajax.php. mailbox.js exposes window.MBH (helpers) and calls MBX.show(folder, id) and MBX.afterOpen(message).
 */
(function () {
  'use strict';
  var H = window.MBH, C = window.MB;
  if (!H || !C) return;
  var S = H.S, esc = H.esc, ic = H.ic, api = H.api, toast = H.toast;
  var UPLOAD_URL = 'https://img.photozonegraphy.com/';
  var X = window.MBX = { panels: [], routes: {} };
  var cache = { snippets: null, prefs: null };

  function $(s, el) { return (el || document).querySelector(s); }
  function view() { return document.getElementById('mbView'); }
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }
  function post(url, fd) { return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected server response.' }; }); }); }
  function postForm(action, data) {
    var fd = new FormData(); fd.append('action', action); fd.append('csrf_token', C.csrf);
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    return post('/auth/contact-ajax.php', fd);
  }
  function loadSnippets(force) {
    if (cache.snippets && !force) return Promise.resolve(cache.snippets);
    return api('snippets').then(function (r) { cache.snippets = r.success ? r : { rows: [], max: 0 }; return cache.snippets; });
  }
  function fill(text, vars) { return String(text || '').replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; }); }

  /* ================================================================ conversation: thread, reply box, mute */
  function shareInfo(i) {
    if (!i) return '';
    if (i.transfer) { var td = new Date(i.expires_ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); return '<div class="mb-si">' + esc(i.revoked ? 'You turned this Transfer off.' : !i.live ? 'This Transfer ended on ' + td + '.' : (i.views ? 'Opened ' + i.views + (i.views === 1 ? ' time' : ' times') : 'Not opened yet') + (i.downloads ? ', downloaded ' + i.downloads + (i.downloads === 1 ? ' time' : ' times') : '') + '. Open until ' + td + '.') + ' <a class="mb-lk" href="/transfer" target="_blank" rel="noopener">Manage in Transfer</a></div>'; }
    var d = new Date(i.expires_ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), soon = i.live && i.expires_ts * 1000 - Date.now() < 7 * 864e5, t;
    if (i.revoked) t = 'You turned this link off.'; else if (!i.live) t = 'This link ended on ' + d + '.';
    else t = (i.views ? 'Opened ' + i.views + (i.views === 1 ? ' time' : ' times') : 'Not opened yet') + (i.downloads ? ', downloaded ' + i.downloads + (i.downloads === 1 ? ' time' : ' times') : '') + '. Open until ' + d + '.' + (soon ? ' It ends soon.' : '');
    return '<div class="mb-si' + (soon ? ' soon' : '') + '">' + esc(t) + (!i.revoked ? ' <button type="button" class="mb-lk" data-sh="extend" data-id="' + i.id + '">Extend 30 days</button>' + (i.live ? ' <button type="button" class="mb-lk" data-sh="stop" data-id="' + i.id + '">Turn off</button>' : '') : '') + '</div>';
  }
  function bubble(t) {
    return '<div class="mb-bub' + (t.mine ? ' me' : '') + '"><div class="mb-bh"><b>' + esc(t.mine ? 'You' : t.name) + '</b><span>' + esc(H.tlong(t.ts)) + '</span>' +
      (t.via === 'gmail' ? '<span class="mb-via">Sent from Gmail</span>' : '') + (t.label ? '<span class="mb-bstat">' + esc(t.label) + '</span>' : '') + '</div>' +
      '<div>' + esc(t.body).replace(/\n/g, '<br>') + '</div>' +
      (t.attach ? '<div style="margin:8px 0 0">' + H.attachHtml(t.attach, t.attach_files) + '</div>' : '') + shareInfo(t.attach_info) + '</div>';
  }
  function schedListHtml(rows) {
    rows = rows || []; if (!rows.length) return '';
    return '<div class="mb-sched"><h4>' + ic('clock') + 'Scheduled for this conversation</h4>' + rows.map(function (x) {
      return '<div class="mb-schrow' + (x.status === 'failed' ? ' bad' : '') + '"><div><b>' + esc(H.tlong(x.send_ts)) + '</b>' + (x.status === 'failed' ? ' <span class="mb-bstat">Not sent</span>' : '') +
        '<small>' + esc(x.body) + (x.has_attach ? ' · with a link' : '') + (x.error ? ' · ' + esc(x.error) : '') + '</small></div><button type="button" class="mb-btn sm bad" data-x="schedcancel" data-id="' + x.id + '">' + (x.status === 'failed' ? 'Dismiss' : 'Cancel') + '</button></div>';
    }).join('') + '</div>';
  }
  function composerHtml(r) {
    var p = r.reply, g = p.gmail || {}, canG = g.enabled && g.connected && p.email_known;
    var via = canG && p.default_via === 'gmail' ? 'gmail' : 'pz';
    var h = '<div class="mb-composer" id="mbxComposer"><div class="mb-fld" style="margin:0 0 8px"><textarea id="mbxBody" maxlength="5000" placeholder="Write your reply" aria-label="Reply">' + esc(p.draft ? p.draft.body : (p.signature ? '\n\n' + p.signature : '')) + '</textarea></div>' +
      '<div class="mb-fld" style="margin:0 0 8px" id="mbxAttWrap"' + (p.draft && p.draft.attach ? '' : ' hidden') + '><input id="mbxAttach" type="url" maxlength="500" placeholder="Link to files: PhotoZone Cloud gallery or share, PhotoZone Transfer, Google Drive" value="' + esc(p.draft ? p.draft.attach || '' : '') + '"></div>' +
      '<div class="mb-cbar"><select id="mbxSnip" aria-label="Saved replies"><option value="">Saved replies</option></select>' +
      '<button type="button" class="mb-btn sm" data-x="attach">' + ic('clip') + 'Attach files</button>' +
      '<button type="button" class="mb-btn sm" data-x="askfiles">' + ic('send') + 'Ask for files</button>' +
      '<button type="button" class="mb-btn sm" data-x="trpick">' + ic('send') + 'From Transfer</button>' +
      '<button type="button" class="mb-btn sm" data-x="cloudpick" id="mbxCloudBtn" hidden>' + ic('brief') + 'From my Cloud</button><span class="sp"></span>' +
      (canG ? '<select id="mbxVia" aria-label="Send from"><option value="pz"' + (via === 'pz' ? ' selected' : '') + '>Send through PhotoZone</option><option value="gmail"' + (via === 'gmail' ? ' selected' : '') + '>Send from ' + esc(g.email) + '</option></select>' : '<input type="hidden" id="mbxVia" value="pz">') +
      '<button type="button" class="mb-btn" data-x="sched" id="mbxSchedBtn" title="Choose a time to send this reply">' + ic('clock') + 'Send later</button>' +
      '<button type="button" class="mb-btn pri" data-x="send" id="mbxSend">' + ic('send') + 'Send reply</button></div>' +
      '<div class="mb-card mb-schedbox" id="mbxSchedBox" hidden><h3>' + ic('clock') + 'Send this reply later</h3><div class="mb-quick">' +
      '<button type="button" class="mb-btn sm" data-q="1h">In 1 hour</button><button type="button" class="mb-btn sm" data-q="tom">Tomorrow ' + (r.reply.sched_hour || 9) + ':00</button><button type="button" class="mb-btn sm" data-q="mon">Monday ' + (r.reply.sched_hour || 9) + ':00</button></div>' +
      '<div class="mb-inl" style="margin-top:10px"><input type="datetime-local" id="mbxSchedAt" aria-label="Date and time"><button type="button" class="mb-btn pri sm" data-x="schedgo">Schedule</button><button type="button" class="mb-btn sm" data-x="schedx">Close</button></div>' +
      '<p class="mb-hint" style="margin:8px 0 0">Your time zone: <b id="mbxSchedTz"></b>. The reply is checked and sent at that time. If it cannot be sent you get a notification.</p></div>' +
      '<div class="mb-cnote" id="mbxNote">' + esc(p.used + ' of ' + p.max + ' replies used in the last 24 hours. Replies with links are scanned for about a minute before they go out.') + '</div>' +
      '<div id="mbxSchedList">' + schedListHtml(p.scheduled) + '</div></div>';
    return h;
  }
  X.afterOpen = function (r) {
    var v = view(); if (!v) return;
    var vb = v.querySelector('.mb-vb'); if (!vb) return;
    var old = document.getElementById('mbxThread'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'mbxThread';
    var h = '';
    if (r.thread && r.thread.length) h += '<div class="mb-thread"><h3>Conversation <span class="mb-ctag">' + r.thread.length + '</span></h3>' + r.thread.map(bubble).join('') + '</div>';
    if (r.reply) {
      if (r.reply.can) h += composerHtml(r);
      else if (r.reply.why) h += '<div class="mb-warn">' + esc(r.reply.why) + '</div>';
    }
    box.innerHTML = h;
    var anchor = vb.querySelector('.mb-files') || vb.querySelector('.mb-attach') || vb.querySelector('.mb-body') || vb.querySelector('details.mb-card');
    if (anchor && anchor.parentNode === vb) anchor.insertAdjacentElement('afterend', box); else vb.appendChild(box);
    X.panels.forEach(function (fn) { try { fn(r, vb); } catch (e) { /* a panel must never break the message */ } });
    if (r.reply && r.reply.can) wireComposer(r);
    muteButton(r);
    if (H.fillFiles) H.fillFiles(vb);
  };
  function muteButton(r) {
    var bar = view().querySelector('.mb-vbar'); if (!bar || !r.reply || bar.querySelector('[data-x="mute"]')) return;
    var muted = r.mb && +r.mb.muted === 1;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mb-btn sm'; b.setAttribute('data-x', 'mute'); b.textContent = muted ? 'Unmute' : 'Mute conversation';
    b.addEventListener('click', function () {
      api('act', {}, { ids: [r.req.id], op: muted ? 'unmute' : 'mute' }).then(function (j) { if (j.success) { toast(muted ? 'Conversation unmuted.' : 'Conversation muted. New replies will not count as unread.'); r.mb.muted = muted ? 0 : 1; b.remove(); muteButton(r); H.cclear(); H.loadCounts(); } else toast(j.error || 'Could not change that.'); });
    });
    var star = bar.querySelector('[data-one="star"],[data-one="unstar"]'); if (star) bar.insertBefore(b, star); else bar.appendChild(b);
  }
  function wireComposer(r) {
    var ta = $('#mbxBody'), id = r.req.id, note = $('#mbxNote'), sending = false;
    var save = debounce(function () {
      var body = ta.value.trim(), at = ($('#mbxAttach') || {}).value || '';
      if (sending) return;
      api('draft_save', {}, { kind: 'reply', thread_id: id, body: (body === (r.reply.signature || '').trim() ? '' : body), attach: at }).then(function (j) { if (j.success) { H.cclear(); } });
    }, 1500);
    ta.addEventListener('input', save); var at = $('#mbxAttach'); if (at) at.addEventListener('input', save);
    ta.addEventListener('keydown', function (e) { if (r.reply.enter_send && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); send(); } });
    loadSnippets().then(function (s) {
      var sel = $('#mbxSnip'); if (!sel) return;
      (s.rows || []).forEach(function (x) { var o = document.createElement('option'); o.value = x.id; o.textContent = x.title; sel.appendChild(o); });
      sel.addEventListener('change', function () {
        var x = (cache.snippets.rows || []).filter(function (q) { return String(q.id) === sel.value; })[0]; if (!x) return;
        var first = (r.other && r.other.name ? r.other.name : '').split(' ')[0];
        var txt = fill(x.body, { name: first, first: first, ref: r.req.ref, subject: r.req.subject });
        var cur = ta.value.trim(); ta.value = (cur ? cur + '\n\n' : '') + txt; sel.value = ''; ta.focus();
        if (x.attach) { if (x.attach_state === 'ended' || x.attach_state === 'gone') toast('The files saved with this reply are no longer available. Add them again in Settings.'); else X.pickAttach(x.attach); }
        save();
      });
    });
    var undoT = 0, undoOn = false;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function localStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    function quick(k) {
      var d = new Date();
      if (k === '1h') d = new Date(Date.now() + 3600e3);
      else if (k === 'tom') { d.setDate(d.getDate() + 1); d.setHours(r.reply.sched_hour || 9, 0, 0, 0); }
      else { var add = (8 - d.getDay()) % 7 || 7; d.setDate(d.getDate() + add); d.setHours(r.reply.sched_hour || 9, 0, 0, 0); }
      $('#mbxSchedAt').value = localStr(d);
    }
    function schedule() {
      var body = ta.value.trim(), at = $('#mbxSchedAt').value; if (body.length < 2) { note.className = 'mb-cnote bad'; note.textContent = 'Write something first.'; return; }
      if (!at) { note.className = 'mb-cnote bad'; note.textContent = 'Pick a date and time.'; return; }
      var ts = Math.floor(new Date(at).getTime() / 1000);
      api('schedule_create', {}, { id: id, body: body, via: ($('#mbxVia') || {}).value || 'pz', attach: ($('#mbxAttach') || {}).value || '', ts: ts, tz: tz() }).then(function (j) {
        if (!j.success) { note.className = 'mb-cnote bad'; note.textContent = j.error || 'Could not schedule.'; return; }
        toast('Reply scheduled for ' + H.tlong(ts) + '.'); ta.value = ''; $('#mbxSchedBox').hidden = true; note.className = 'mb-cnote'; r.reply.scheduled = j.scheduled; $('#mbxSchedList').innerHTML = schedListHtml(j.scheduled);
      }).catch(function () { note.className = 'mb-cnote bad'; note.textContent = 'Network error. Your text is still here.'; });
    }
    $('#mbxComposer').addEventListener('click', function (e) {
      var q = e.target.closest('[data-q]'); if (q) { quick(q.getAttribute('data-q')); return; }
      var b = e.target.closest('[data-x]'); if (!b) return; var k = b.getAttribute('data-x');
      if (k === 'attach') { X.filePanel(); }
      if (k === 'send') send();
      if (k === 'sched') { var bx = $('#mbxSchedBox'); bx.hidden = !bx.hidden; if (!bx.hidden) { $('#mbxSchedTz').textContent = tz() || 'your device time'; if (!$('#mbxSchedAt').value) quick('1h'); } }
      if (k === 'schedx') $('#mbxSchedBox').hidden = true;
      if (k === 'schedgo') schedule();
      if (k === 'schedcancel') api('schedule_cancel', {}, { id: +b.getAttribute('data-id'), thread: id }).then(function (j) { if (j.success) { toast('Removed.'); r.reply.scheduled = j.scheduled; $('#mbxSchedList').innerHTML = schedListHtml(j.scheduled); } else toast(j.error || 'Could not remove that.'); });
      if (k === 'undo') { clearInterval(undoT); undoOn = false; sending = false; var sb = $('#mbxSend'); sb.disabled = false; note.className = 'mb-cnote'; note.textContent = 'Not sent. Your text is still here.'; }
    });
    function send() {
      if (sending) return; var body = ta.value.trim(); if (body.length < 2) { note.className = 'mb-cnote bad'; note.textContent = 'Write something first.'; return; }
      var us = +r.reply.undo_sec || 0;
      if (us > 0) {          // a few seconds to change your mind (Settings > Replies > Undo send)
        sending = true; undoOn = true; $('#mbxSend').disabled = true; var left = us; note.className = 'mb-cnote';
        var tick = function () { note.innerHTML = 'Sending in <b>' + left + '</b>s... <button type="button" class="mb-lk" data-x="undo">Undo</button>'; };
        tick(); clearInterval(undoT);
        undoT = setInterval(function () { left--; if (left <= 0) { clearInterval(undoT); if (undoOn) { undoOn = false; sending = false; doSend(); } } else tick(); }, 1000);
        return;
      }
      doSend();
    }
    function doSend() {
      var body = ta.value.trim();
      sending = true; var btn = $('#mbxSend'); btn.disabled = true; note.className = 'mb-cnote'; note.textContent = 'Sending...';
      api('reply', {}, { id: id, body: body, via: ($('#mbxVia') || {}).value || 'pz', attach: ($('#mbxAttach') || {}).value || '', tz: tz() }).then(function (j) {
        sending = false; btn.disabled = false;
        if (!j.success) { note.className = 'mb-cnote bad'; note.textContent = j.error || 'Could not send.'; return; }
        toast(j.status === 'sent' ? 'Reply sent.' : j.status === 'scanning' ? 'Reply queued. It goes out after a quick link check.' : 'Reply received. It will be delivered after a safety check.');
        H.cclear(); H.loadCounts(); H.openMsg(id);
      }).catch(function () { sending = false; btn.disabled = false; note.className = 'mb-cnote bad'; note.textContent = 'Network error. Your text is still here.'; });
    }
  }
  X.pickAttach = function (url) { var w = $('#mbxAttWrap'); if (!w) return; w.hidden = false; var i = $('#mbxAttach'); i.value = url; i.dispatchEvent(new Event('input')); };

  /* ================================================================ compose */
  var CP = null;   // compose state
  function composeReset(d) { CP = { to: '', info: null, err: '', kind: 'message', topic: '', subjKey: 'p0', subject: '', msg: '', attach: '', phone: '', budget: '', tpl: '', deadline: '', hloc: '', remote: false, consent: false, draftId: 0, busy: false, ts: 0, csrf: C.csrf }; if (d) { CP.to = d.to_username || ''; CP.topic = d.topic || ''; CP.subjKey = d.subject_key || 'p0'; CP.subject = d.subject || ''; CP.msg = d.body || ''; CP.attach = d.attach || ''; CP.draftId = +d.id || 0; } }
  function subjList() { var f = CP.info; return (f && f.subjects && f.subjects[CP.kind === 'hire' ? 'hire' : 'message']) || []; }
  function topicList() { var f = CP.info; if (!f) return []; return CP.kind === 'hire' ? ((f.hire && f.hire.services && f.hire.services.length) ? f.hire.services : f.cfg.topics) : f.cfg.topics; }
  function drawCompose() {
    var v = view(), f = CP.info, h = H.topbar('Compose') + '<div class="mb-vb"><h2 class="mb-vsub">New message</h2><p class="mb-hint">Write to a photographer who accepts contact requests. Every message goes through the same safety checks as the form on their profile.</p>';
    h += '<div class="mb-fld"><label for="mbxTo">To <small>(their username)</small></label><div class="mb-to"><span>@</span><input id="mbxTo" type="text" maxlength="60" value="' + esc(CP.to) + '" placeholder="username" autocomplete="off"></div></div>' +
      '<div class="mb-cbar" style="margin:-4px 0 14px"><button type="button" class="mb-btn sm" data-c="check"' + (CP.busy ? ' disabled' : '') + '>' + (CP.busy ? 'Checking...' : 'Check this member') + '</button></div>';
    if (CP.err) h += '<div class="mb-alert bad">' + esc(CP.err) + '</div>';
    if (CP.info && CP.info.photographer) { var p = CP.info.photographer; h += '<div class="mb-ucard' + (f.success === false ? ' bad' : '') + '">' + H.av({ name: p.name, avatar: p.avatar }, 'lg') + '<div><b>' + esc(p.name) + '</b><small>@' + esc(p.username) + (p.country ? ' &middot; ' + esc(p.country) : '') + '</small></div></div>'; }
    if (f && f.success) {
      var canHire = f.hire && f.hire.open;
      if (canHire) h += '<div class="mb-fld"><span class="lab">What is this?</span><div class="mb-chipsel"><button type="button" data-c="kind" data-v="message" class="' + (CP.kind === 'message' ? 'on' : '') + '">A message</button><button type="button" data-c="kind" data-v="hire" class="' + (CP.kind === 'hire' ? 'on' : '') + '">A hiring request</button></div></div>';
      h += '<div class="mb-fld"><span class="lab">' + (CP.kind === 'hire' ? 'Service you need' : 'Topic') + '</span><div class="mb-chipsel">' + topicList().map(function (t) { return '<button type="button" data-c="topic" data-v="' + esc(t) + '" class="' + (CP.topic === t ? 'on' : '') + '">' + esc(t) + '</button>'; }).join('') + '</div></div>';
      h += '<div class="mb-fld"><label for="mbxSubj">Subject</label><select id="mbxSubj">' + subjList().map(function (s, i) { return '<option value="p' + i + '"' + (CP.subjKey === 'p' + i ? ' selected' : '') + '>' + esc(fill(s, { topic: CP.topic || 'your work' })) + '</option>'; }).join('') + (f.cfg.custom_subject ? '<option value="custom"' + (CP.subjKey === 'custom' ? ' selected' : '') + '>Write my own subject</option>' : '') + '</select>' +
        (CP.subjKey === 'custom' ? '<input id="mbxSubjC" type="text" maxlength="120" placeholder="Your subject (checked by our team first)" value="' + esc(CP.subject) + '">' : '') + '</div>';
      if (CP.kind === 'hire') h += '<div class="mb-fld"><label for="mbxDl">Needed by <small>optional</small></label><input id="mbxDl" type="date" value="' + esc(CP.deadline) + '"></div><div class="mb-fld"><label for="mbxHl">Where would the work take place?</label><input id="mbxHl" type="text" maxlength="120" value="' + esc(CP.hloc) + '"></div><label class="mb-chk"><input type="checkbox" id="mbxRem"' + (CP.remote ? ' checked' : '') + '> It can be done remotely</label>';
      if (f.templates && f.templates.length) h += '<div class="mb-fld"><span class="lab">Quick start</span><div class="mb-chipsel">' + f.templates.filter(function (t) { return !t.meeting; }).map(function (t) { return '<button type="button" data-c="tpl" data-v="' + esc(t.key) + '" class="' + (CP.tpl === t.key ? 'on' : '') + '">' + esc(t.label) + '</button>'; }).join('') + '</div></div>';
      if (f.cfg.custom_on || CP.tpl) h += '<div class="mb-fld"><label for="mbxMsg">Message</label><textarea id="mbxMsg" maxlength="10000" placeholder="Say who you are and what you need">' + esc(CP.msg) + '</textarea></div>';
      else h += '<div class="mb-warn">This photographer only accepts the quick templates. Pick one above.</div>';
      h += '<div class="mb-fld"><label for="mbxAtt">Link to files <small>optional: PhotoZone Cloud share or gallery, Google Drive</small></label><input id="mbxAtt" type="url" maxlength="500" value="' + esc(CP.attach) + '"></div>';
      if (f.cfg.ask_budget || CP.kind === 'hire') h += '<div class="mb-fld"><label for="mbxBud">Budget' + (f.cfg.require_budget ? '' : ' <small>optional</small>') + '</label><input id="mbxBud" type="text" maxlength="60" value="' + esc(CP.budget) + '"></div>';
      h += '<div class="mb-fld"><label for="mbxPh">Phone' + (f.cfg.require_phone ? '' : ' <small>optional</small>') + '</label><input id="mbxPh" type="tel" maxlength="20" value="' + esc(CP.phone) + '"></div>';
      h += '<label class="mb-chk" style="margin:0 0 12px"><input type="checkbox" id="mbxCons"' + (CP.consent ? ' checked' : '') + '> I agree to share these details with ' + esc(f.photographer.name.split(' ')[0]) + '.</label>';
      h += '<div class="mb-cbar"><button type="button" class="mb-btn pri" data-c="send"' + (CP.busy ? ' disabled' : '') + '>' + ic('send') + 'Send message</button>' + (f.cfg.schedule_on ? '<button type="button" class="mb-btn" data-c="meeting">' + ic('cal') + 'Book a meeting instead</button>' : '') + '<span class="sp"></span><button type="button" class="mb-btn sm" data-c="draft">Save draft</button></div>' +
        '<div class="mb-cnote">' + esc('You can start ' + f.limits.pair_max + ' conversation' + (f.limits.pair_max === 1 ? '' : 's') + ' with the same person and ' + f.limits.day_max + ' new people a day (' + f.limits.day_used + ' used). Replies do not count toward this.') + '</div>';
    }
    v.innerHTML = h + '</div>'; if (f && f.success) { var m = $('#mbxMsg'); if (m && CP.msg && m.value !== CP.msg) m.value = CP.msg; }
  }
  function readCompose() {
    var g = function (i) { var e = $('#' + i); return e ? e.value : null; };
    if (g('mbxTo') !== null) CP.to = g('mbxTo').replace(/^@/, '').trim();
    if (g('mbxSubj') !== null) CP.subjKey = g('mbxSubj');
    if (g('mbxSubjC') !== null) CP.subject = g('mbxSubjC');
    if (g('mbxMsg') !== null) CP.msg = g('mbxMsg');
    if (g('mbxAtt') !== null) CP.attach = g('mbxAtt');
    if (g('mbxBud') !== null) CP.budget = g('mbxBud');
    if (g('mbxPh') !== null) CP.phone = g('mbxPh');
    if (g('mbxDl') !== null) CP.deadline = g('mbxDl');
    if (g('mbxHl') !== null) CP.hloc = g('mbxHl');
    var rem = $('#mbxRem'); if (rem) CP.remote = rem.checked; var cs = $('#mbxCons'); if (cs) CP.consent = cs.checked;
  }
  function checkMember() {
    readCompose(); if (!CP.to) { CP.err = 'Type a username first.'; drawCompose(); return; }
    CP.busy = true; CP.err = ''; drawCompose();
    fetch('/auth/contact-ajax.php?action=form&u=' + encodeURIComponent(CP.to), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      CP.busy = false; CP.info = j; CP.ts = Date.now();
      if (!j.success) CP.err = j.error || 'You cannot write to this member right now.';
      else { if (j.csrf) CP.csrf = j.csrf; if (!CP.topic || topicList().indexOf(CP.topic) < 0) CP.topic = topicList()[0] || ''; }
      drawCompose();
    }).catch(function () { CP.busy = false; CP.err = 'Network error. Try again.'; drawCompose(); });
  }
  var saveCompose = debounce(function () {
    readCompose(); if (!CP.to && !CP.msg.trim()) return;
    api('draft_save', {}, { kind: 'compose', id: CP.draftId, to: CP.to, topic: CP.topic, subject_key: CP.subjKey, subject: CP.subject, body: CP.msg, attach: CP.attach }).then(function (j) { if (j.success && j.id) { CP.draftId = j.id; H.cclear(); } });
  }, 2000);
  function sendCompose() {
    readCompose(); var f = CP.info; if (!f || !f.success || CP.busy) return;
    if (!CP.consent) { CP.err = 'Please confirm that you agree to share your details.'; drawCompose(); return; }
    if (!CP.topic) { CP.err = 'Please choose a topic.'; drawCompose(); return; }
    if (Date.now() - CP.ts < 6500) { CP.err = 'Please take a moment to review your message, then send again.'; drawCompose(); return; }
    CP.busy = true; CP.err = ''; drawCompose();
    var fd = new FormData(); fd.append('action', 'submit'); fd.append('csrf_token', CP.csrf); fd.append('u', CP.to); fd.append('kind', CP.kind); fd.append('topic', CP.topic); fd.append('subject_key', CP.subjKey);
    if (CP.subjKey === 'custom') fd.append('subject', CP.subject);
    fd.append('meeting_type', 'none'); fd.append('message', CP.msg); if (CP.tpl) fd.append('template_key', CP.tpl);
    fd.append('attach_url', CP.attach); fd.append('phone', CP.phone); fd.append('budget', CP.budget); fd.append('sender_tz', tz()); fd.append('consent', '1'); fd.append('pzg_guard_field', '');
    if (CP.kind === 'hire') { fd.append('hire_deadline', CP.deadline); fd.append('hire_location', CP.hloc); if (CP.remote) fd.append('hire_remote', '1'); }
    post('/auth/contact-ajax.php', fd).then(function (j) {
      CP.busy = false;
      if (!j.success) { CP.err = j.error || 'Could not send.'; drawCompose(); return; }
      if (CP.draftId) api('draft_delete', {}, { id: CP.draftId });
      toast(j.status === 'queued' ? 'Message sent.' : 'Message received. It goes out after our safety checks.'); H.cclear(); composeReset(); H.loadCounts(); H.go('sent');
    }).catch(function () { CP.busy = false; CP.err = 'Network error. Your text is still here.'; drawCompose(); });
  }
  function showCompose(id) {
    composeReset(); drawCompose();
    if (id) api('draft_get', { id: id }).then(function (j) { if (j.success && j.draft) { composeReset(j.draft); drawCompose(); if (CP.to) checkMember(); } });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]'); if (!b || !CP || S.f !== 'compose') return; var k = b.getAttribute('data-c'), v = b.getAttribute('data-v');
    if (k === 'check') { checkMember(); return; }
    readCompose();
    if (k === 'kind') { CP.kind = v; CP.topic = topicList()[0] || ''; CP.subjKey = 'p0'; drawCompose(); }
    else if (k === 'topic') { CP.topic = v; drawCompose(); }
    else if (k === 'tpl') { CP.tpl = CP.tpl === v ? '' : v; if (CP.tpl) { var t = CP.info.templates.filter(function (x) { return x.key === v; })[0]; if (t) { CP.msg = fill(t.text, { to: CP.info.photographer.name.split(' ')[0], from: C.name || '', topic: CP.topic }); } } drawCompose(); }
    else if (k === 'send') sendCompose();
    else if (k === 'draft') { saveCompose(); toast('Draft saved.'); }
    else if (k === 'meeting') { if (window.PZBContact) window.PZBContact.open(CP.to, {}); else toast('The booking form is still loading. Try again in a moment.'); }
  });
  document.addEventListener('input', function (e) { if (CP && S.f === 'compose' && e.target.closest && e.target.closest('.mb-vb')) { if (e.target.id === 'mbxSubj') { readCompose(); drawCompose(); return; } saveCompose(); } });
  document.addEventListener('change', function (e) { if (CP && S.f === 'compose' && e.target.id === 'mbxSubj') { readCompose(); drawCompose(); } });
  document.addEventListener('keydown', function (e) { if (CP && S.f === 'compose' && e.target.id === 'mbxTo' && e.key === 'Enter') { e.preventDefault(); checkMember(); } });

  /* ================================================================ drafts */
  function showDrafts() {
    var v = view(); v.innerHTML = H.topbar('Drafts') + '<div class="mb-vb"><h2 class="mb-vsub">Drafts</h2><p class="mb-hint" id="mbxDm"></p><div id="mbxDl"><div class="sk-l w70"></div></div></div>';
    api('drafts').then(function (j) {
      if (!j.success) { $('#mbxDl').innerHTML = '<div class="mb-warn">' + esc(j.error || 'Could not load drafts.') + '</div>'; return; }
      $('#mbxDm').textContent = j.rows.length + ' of ' + j.max + ' drafts used.';
      $('#mbxDl').innerHTML = j.rows.length ? '<div class="mb-card" style="padding:0">' + j.rows.map(function (d) {
        var title = d.kind === 'reply' ? 'Reply: ' + (d.thread_subject || 'conversation') : 'To @' + (d.to_username || '?') + (d.subject ? ': ' + d.subject : '');
        return '<div class="mb-drow"><div><b>' + esc(title) + '</b><small>' + esc((d.snippet || '').replace(/\s+/g, ' ') || 'No text yet') + ' &middot; ' + esc(H.tshort(d.updated_ts)) + '</small></div><button class="mb-btn sm" data-d="open" data-id="' + d.id + '" data-kind="' + d.kind + '" data-t="' + (d.thread_id || 0) + '">Open</button><button class="mb-ibtn" data-d="del" data-id="' + d.id + '" aria-label="Delete draft">' + ic('trash') + '</button></div>';
      }).join('') + '</div>' : '<div class="mb-empty" style="padding:30px 0">' + H.ART + '<h2>No drafts</h2><p>Unfinished messages and replies are saved here automatically.</p></div>';
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b || S.f !== 'drafts') return; var id = +b.getAttribute('data-id');
    if (b.getAttribute('data-d') === 'open') { if (b.getAttribute('data-kind') === 'reply') H.go('inbox', +b.getAttribute('data-t')); else H.go('compose', id); }
    else api('draft_delete', {}, { id: id }).then(function () { H.cclear(); H.loadCounts(); showDrafts(); });
  });

  /* ================================================================ settings */
  var SP = { tab: 'look', prefs: null, bg: null, gmail: null, limits: null, plan: 'free', prot: null, msg: '', busy: false };
  var TABS = [['look', 'Look'], ['reply', 'Replies'], ['gmail', 'Gmail'], ['notify', 'Notifications'], ['data', 'Data and safety']];
  var GMSG = { ok: ['ok', 'Gmail connected. Replies can now go out from your own address.'], denied: ['bad', 'Gmail was not connected: permission was declined.'], state: ['bad', 'That sign-in link expired. Please try again.'], fail: ['bad', 'Gmail could not be connected. Please try again.'], scope: ['bad', 'The send permission was not ticked, so Gmail was not connected.'], norefresh: ['bad', 'Google did not give long-term access. Remove PhotoZone from your Google account permissions and try again.'], key: ['bad', 'Gmail is not available right now.'], off: ['bad', 'Gmail sending is not switched on for this site yet.'] };
  function sw(k, on, t, d) { return '<div class="mb-sr"><div><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</div><label class="mb-sw"><input type="checkbox" data-p="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(t) + '"><i></i></label></div>'; }
  function applyPrefs(p) {
    var r = document.documentElement, th = p.theme;
    if (th === 'auto') { th = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; r.setAttribute('data-auto', '1'); } else r.removeAttribute('data-auto');
    r.setAttribute('data-theme', th); r.setAttribute('data-accent', p.accent); r.setAttribute('data-density', p.density);
    r.setAttribute('data-preview', p.show_preview ? 1 : 0); r.setAttribute('data-avatars', p.show_avatars ? 1 : 0);
    if (p.bg_image) { r.setAttribute('data-bg', '1'); r.style.setProperty('--mb-bgimg', "url('" + p.bg_image.replace(/'/g, '%27') + "')"); r.style.setProperty('--mb-dim', p.bg_dim + '%'); } else { r.removeAttribute('data-bg'); r.style.removeProperty('--mb-bgimg'); }
    C.prefs = p;
  }
  function savePrefs(part) {
    return api('prefs_save', {}, { prefs: part }).then(function (j) { if (j.success) { SP.prefs = j.prefs; applyPrefs(j.prefs); H.cclear(); } else toast(j.error || 'Could not save.'); return j; });
  }
  function settingsBody() {
    var p = SP.prefs, t = SP.tab, h = '';
    if (t === 'look') {
      h += '<div class="mb-sr"><div><b>Theme</b><small>Auto follows your device.</small></div><div class="mb-themes">' + [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(function (x) { return '<button type="button" data-s="theme" data-v="' + x[0] + '" class="' + (p.theme === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
      h += '<div class="mb-sr"><div><b>Accent colour</b></div><div class="mb-swatches">' + [['green', '#0b6e5c'], ['blue', '#2563a8'], ['violet', '#6a4cc4'], ['slate', '#3d4d63'], ['rose', '#b83a62']].map(function (x) { return '<button type="button" data-s="accent" data-v="' + x[0] + '" class="' + (p.accent === x[0] ? 'on' : '') + '" style="background:' + x[1] + '" aria-label="' + x[0] + '"></button>'; }).join('') + '</div></div>';
      h += '<div class="mb-sr"><div><b>Density</b></div><select data-sel="density"><option value="comfortable"' + (p.density === 'comfortable' ? ' selected' : '') + '>Comfortable</option><option value="compact"' + (p.density === 'compact' ? ' selected' : '') + '>Compact</option></select></div>';
      h += sw('show_preview', p.show_preview, 'Show a preview line in the list') + sw('show_avatars', p.show_avatars, 'Show profile pictures in the list') + sw('confirm_delete', p.confirm_delete, 'Ask before deleting');
      h += '<div class="mb-sr"><div><b>Background picture</b><small>Shown behind a message. Up to 50 MB: it is optimised to a WebP of at most 5 MB.</small></div><div class="mb-inl"><div class="mb-bgprev" style="' + (p.bg_image ? "background-image:url('" + esc(p.bg_image) + "')" : '') + '"></div><input type="file" id="mbxBgFile" accept="image/*" hidden><button type="button" class="mb-btn sm" data-s="bgpick"' + (SP.busy ? ' disabled' : '') + '>' + (SP.busy ? 'Uploading...' : 'Upload') + '</button>' + (p.bg_image ? '<button type="button" class="mb-btn sm bad" data-s="bgclear">Remove</button>' : '') + '</div></div>';
      if (p.bg_image) h += '<div class="mb-sr"><div><b>Picture strength</b><small>How much the picture is covered, so text stays readable.</small></div><input type="range" min="30" max="95" step="5" value="' + p.bg_dim + '" data-range="bg_dim"></div>';
      h += '<div class="mb-sr"><div><b>Refresh the list by itself</b></div><select data-sel="refresh_sec">' + [[0, 'Automatically (recommended)'], [30, 'Every 30 seconds'], [60, 'Every minute'], [120, 'Every 2 minutes'], [300, 'Every 5 minutes']].map(function (x) { return '<option value="' + x[0] + '"' + (+p.refresh_sec === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>';
    } else if (t === 'reply') {
      h += '<div class="mb-sr"><div><b>Send replies through</b><small>Gmail works once you connect it and when you know the other person’s email.</small></div><select data-sel="default_via"><option value="pz"' + (p.default_via === 'pz' ? ' selected' : '') + '>PhotoZone</option><option value="gmail"' + (p.default_via === 'gmail' ? ' selected' : '') + '>My Gmail</option></select></div>';
      h += sw('enter_send', p.enter_send, 'Press Enter to send', 'Shift and Enter makes a new line. Ctrl and Enter always sends.');
      h += '<div class="mb-sr"><div><b>Undo send</b><small>A few seconds to change your mind after you press Send.</small></div><select data-sel="undo_send_sec">' + [[0, 'Off'], [5, '5 seconds'], [10, '10 seconds'], [30, '30 seconds']].map(function (x) { return '<option value="' + x[0] + '"' + (+p.undo_send_sec === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>';
      h += '<div class="mb-fld" style="margin-top:14px"><label for="mbxSig">Signature <small>added to the start of every new reply box</small></label><input id="mbxSig" type="text" maxlength="200" value="' + esc(p.signature) + '" data-sig="1"></div>';
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Away notice</h3><p class="mb-hint">People who write to you see this in their conversation, so they know to expect a slower answer.</p>' + sw('away_on', p.away_on, 'I am away');
      h += '<div class="mb-fld"><label for="mbxAw">Message</label><input id="mbxAw" type="text" maxlength="300" value="' + esc(p.away_text) + '" data-aw="1" placeholder="e.g. I am travelling and will reply after the 20th."></div><div class="mb-fld"><label for="mbxAu">Back on (optional)</label><input id="mbxAu" type="date" value="' + esc(p.away_until) + '" data-au="1"></div>';
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Files you attach</h3><p class="mb-hint">Files you attach to a reply are saved in your Cloud and shared as one link.</p>';
      h += '<div class="mb-sr"><div><b>Link stays open for</b></div><select data-sel="file_days">' + [[1, '1 day'], [7, '7 days'], [30, '30 days'], [90, '3 months'], [180, '6 months'], [365, '1 year']].map(function (x) { return '<option value="' + x[0] + '"' + (+p.file_days === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>' + sw('file_download', p.file_download, 'Allow download by default');
      h += '<div class="mb-fld" style="margin-top:10px"><label for="mbxFf">Cloud folder for these files</label><input id="mbxFf" type="text" maxlength="60" value="' + esc(p.file_folder) + '" data-ff="1"></div>';
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Saved replies</h3><p class="mb-hint">Short texts you use often. {name} becomes the person’s first name, {ref} the reference number.</p><div id="mbxSn"><div class="sk-l w55"></div></div>';
    } else if (t === 'gmail') {
      var g = SP.gmail || {};
      if (!g.enabled) h += '<div class="mb-alert">Replying from your own Gmail is not switched on for this site yet.</div>';
      else if (g.connected) h += '<div class="mb-alert ok"><b>' + esc(g.email) + '</b> is connected' + (g.since ? ' since ' + esc(new Date(g.since * 1000).toLocaleDateString()) : '') + '.' + (g.error ? ' Last problem: ' + esc(g.error) : '') + '</div><button type="button" class="mb-btn bad" data-s="gdisc">Disconnect Gmail</button>';
      else h += '<p>Connect Gmail to send replies from your own address. PhotoZone asks for the <b>send</b> permission only and never reads your mail.</p><a class="mb-btn pri" href="/clients/gmail.php?a=start">Connect Gmail</a>';
      h += '<p class="mb-hint" style="margin-top:14px">A reply from Gmail shows your address to the other person, so use it only when you are happy to share it. You can disconnect at any time, here or in your Google account.</p>';
    } else if (t === 'notify') {
      h += sw('notify_web', p.notify_web, 'Notifications on PhotoZone Graphy', 'A notification when a new request or reply arrives.') + sw('notify_email_replies', p.notify_email_replies, 'Email me about new replies') + sw('email_received', p.email_received, 'Email me when a request is delivered to me') +
        sw('email_sent', p.email_sent, 'Email me when my message is delivered', 'Status emails for messages you send.') + sw('email_rejected', p.email_rejected, 'Email me when my message could not be sent') + sw('web_sender_updates', p.web_sender_updates, 'Notifications for the status of my messages');
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Privacy and reminders</h3>' + sw('share_seen', p.share_seen, 'Let people see when I opened their message', 'They see \u201cSeen\u201d with the date. Turn it off and nobody knows when you read it.') +
        '<div class="mb-sr"><div><b>Remind me about requests I have not answered</b><small>One reminder, after this many days.</small></div><select data-sel="remind_new_days">' + [[0, 'Never'], [1, 'After 1 day'], [2, 'After 2 days'], [3, 'After 3 days'], [5, 'After 5 days'], [7, 'After 7 days']].map(function (o) { return '<option value="' + o[0] + '"' + (+p.remind_new_days === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        sw('remind_deadline', p.remind_deadline, 'Remind me before a hiring deadline', 'A notification 3 days before the date the person needs the work.') + sw('remind_review', p.remind_review, 'Ask me to review photographers I hired', 'A reminder a week after they answered or you accepted a quote.') +
        '<div class="mb-sr"><div><b>Time for \u201cTomorrow\u201d and \u201cMonday\u201d when scheduling</b></div><select data-sel="sched_hour">' + [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20].map(function (o) { return '<option value="' + o + '"' + (+p.sched_hour === o ? ' selected' : '') + '>' + o + ':00</option>'; }).join('') + '</select></div>';
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Quiet hours</h3><p class="mb-hint">No emails from the Clients system during these hours. New messages still arrive in your mailbox.</p>' + sw('quiet_on', p.quiet_on, 'Turn on quiet hours');
      if (p.quiet_on) h += '<div class="mb-sr"><div><b>From</b></div><input type="time" data-sel="quiet_from" value="' + esc(p.quiet_from) + '"></div><div class="mb-sr"><div><b>Until</b></div><input type="time" data-sel="quiet_to" value="' + esc(p.quiet_to) + '"></div><div class="mb-sr"><div><b>Time zone</b><small>' + esc(p.quiet_tz || tz() || 'UTC') + '</small></div></div>';
    } else {
      var pr = SP.prot;
      h += '<h3 style="margin:0 0 6px;font-size:14.5px">How the filters protected you</h3>' + (pr ? '<ul class="mb-prev"><li><span>Requests received in total</span><small>' + pr.total + '</small></li><li><span>Delivered to you</span><small>' + pr.delivered + '</small></li><li><span>Stopped before reaching your inbox</span><small>' + pr.rejected + ' (' + pr.rejected30 + ' in the last 30 days)</small></li><li><span>Stopped for risky words</span><small>' + pr.r_words + '</small></li><li><span>Stopped for risky links</span><small>' + pr.r_links + '</small></li><li><span>Stopped from new accounts</span><small>' + pr.r_new + '</small></li><li><span>Checked automatically and cleared</span><small>' + pr.cleared + '</small></li></ul>' : '<div class="sk-l w55"></div>');
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Your data</h3><p class="mb-hint">Download everything delivered to you as a spreadsheet: names, emails, messages, stages and your notes.</p><a class="mb-btn" href="' + esc(C.api) + '?action=export">Download CSV</a>';
      h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Calendar feed</h3><p class="mb-hint">Add your meetings and follow-up reminders to Google Calendar, Apple Calendar or Outlook with a private link. Anyone who has the link can see them, so keep it to yourself. You can make a new link at any time, which stops the old one.</p><div id="mbxIcal"><button type="button" class="mb-btn" data-s="ical">Show my calendar link</button></div>';
      if (SP.limits) h += '<h3 style="margin:22px 0 6px;font-size:14.5px">Your limits (' + esc(SP.plan) + ')</h3><ul class="mb-prev"><li><span>Saved drafts</span><small>' + SP.limits.drafts + '</small></li><li><span>Saved replies</span><small>' + SP.limits.snippets + '</small></li><li><span>Replies per day</span><small>' + SP.limits.reply + '</small></li></ul>';
    }
    return h;
  }
  function drawSettings() {
    var h = H.topbar('Mailbox settings') + '<div class="mb-vb"><h2 class="mb-vsub">Mailbox settings</h2>';
    if (C.gmailMsg && GMSG[C.gmailMsg] && !SP.shown) { h += '<div class="mb-alert ' + GMSG[C.gmailMsg][0] + '">' + esc(GMSG[C.gmailMsg][1]) + '</div>'; }
    h += '<div class="mb-stabs" role="tablist">' + TABS.map(function (x) { return '<button type="button" data-s="tab" data-v="' + x[0] + '" class="' + (SP.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div id="mbxSB">' + settingsBody() + '</div></div>';
    view().innerHTML = h;
    if (SP.tab === 'reply') drawSnippets(); if (SP.tab === 'data' && !SP.prot) api('protection').then(function (j) { if (j.success) { SP.prot = j.p; if (S.f === 'settings' && SP.tab === 'data') { $('#mbxSB').innerHTML = settingsBody(); } } });
  }
  function snNote(t) { var e = $('#mbxSnAt'); if (e) e.textContent = t || 'No files.'; }
  function snLoadSend() { if (window.PZCloudSend) return Promise.resolve(); return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/pz-cloud-send.js?v=1'; s.onload = ok; s.onerror = function () { no(new Error('Could not load the uploader.')); }; document.head.appendChild(s); }); }
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'mbxSnF') return;
    var fl = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (!fl.length) return;
    var cfg = (cache.snippets && cache.snippets.attach_cfg) || { files: 3, mb: 25, days: 30, folder: 'Client files' };
    if (fl.length > cfg.files) { toast('Your plan allows up to ' + cfg.files + ' files here.'); return; }
    if (fl.reduce(function (a, f) { return a + f.size; }, 0) > cfg.mb * 1048576) { toast('That is over your ' + cfg.mb + ' MB limit.'); return; }
    snLoadSend().then(function () {
      if (fl.some(function (f) { return !window.PZCloudSend.kind(f); })) throw new Error('Only pictures, videos and PDF files can be added.');
      return window.PZCloudSend.upload({ files: fl, path: cfg.folder + '/Saved replies', label: 'Saved reply files', days: cfg.days, onStatus: snNote });
    }).then(function (r) { $('#mbxSnA').value = r.url; snNote(r.n + (r.n === 1 ? ' file' : ' files') + ' attached. Press Save reply to keep them.'); })
      .catch(function (err) { snNote(''); toast((err && err.message) || 'Could not upload the files.'); });
  });
  function drawSnippets() {
    loadSnippets(true).then(function (s) {
      var el = $('#mbxSn'); if (!el) return;
      el.innerHTML = (s.rows || []).map(function (x) { return '<div class="mb-snip-row"><div><b>' + esc(x.title) + (x.attach ? ' <span class="mb-ctag">' + (x.attach_state === 'open' ? x.attach_n + (x.attach_n === 1 ? ' file' : ' files') : x.attach_state === 'link' ? 'link' : 'files ended') + '</span>' : '') + '</b><small>' + esc(x.body) + '</small></div><button class="mb-btn sm" data-n="edit" data-id="' + x.id + '">Edit</button><button class="mb-ibtn" data-n="del" data-id="' + x.id + '" aria-label="Delete">' + ic('trash') + '</button></div>'; }).join('') +
        '<div class="mb-card" style="margin-top:12px"><div class="mb-fld"><label for="mbxSnT">Name</label><input id="mbxSnT" maxlength="60" type="text"></div><div class="mb-fld"><label for="mbxSnB">Text</label><textarea id="mbxSnB" maxlength="2000"></textarea></div><div class="mb-fld"><label>Files <small>optional: pictures, videos or PDF, sent every time you use this reply</small></label><div id="mbxSnAt" class="mb-hint">No files.</div><input type="file" id="mbxSnF" multiple hidden accept="image/*,video/*,application/pdf"><button type="button" class="mb-btn sm" data-n="snpick">Add files</button> <button type="button" class="mb-lk" data-n="snclear">Remove files</button></div><input type="hidden" id="mbxSnId" value="0"><input type="hidden" id="mbxSnA" value=""><button class="mb-btn pri" data-n="save">Save reply</button> <small class="mb-hint">' + (s.rows || []).length + ' of ' + s.max + ' used</small></div>';
    });
  }
  function encodeWebp(img) {
    var scales = [1, 0.8, 0.65, 0.5], si = 0;
    return new Promise(function (resolve, reject) {
      (function attempt() {
        var long = Math.max(img.naturalWidth, img.naturalHeight), sc = Math.min(1, 3200 / long) * scales[si], cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.naturalWidth * sc)); cv.height = Math.max(1, Math.round(img.naturalHeight * sc)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var q = 0.9; (function step() { cv.toBlob(function (b) { if (!b) { reject(new Error('Could not process the image')); return; } if (b.size > 5242880) { if (q > 0.52) { q -= 0.1; step(); return; } if (++si < scales.length) { attempt(); return; } reject(new Error('Could not shrink that image enough')); return; } resolve(b); }, 'image/webp', q); })();
      })();
    });
  }
  function uploadBg(file) {
    if (!file || SP.busy) return; if (file.size > 52428800) { toast('That file is larger than 50 MB.'); return; }
    SP.busy = true; $('#mbxSB').innerHTML = settingsBody(); var url = URL.createObjectURL(file), img = new Image();
    img.onerror = function () { URL.revokeObjectURL(url); SP.busy = false; toast('Your browser cannot open this image. Try a JPG or PNG.'); $('#mbxSB').innerHTML = settingsBody(); };
    img.onload = function () {
      URL.revokeObjectURL(url);
      encodeWebp(img).then(function (blob) { var fd = new FormData(); fd.append('file', blob, 'background.webp'); fd.append('type', 'profile_contact'); fd.append('folder', SP.bg.folder); fd.append('key', SP.bg.key); return fetch(UPLOAD_URL, { method: 'POST', body: fd }).then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return r.json(); }); })
        .then(function (res) { if (!res || !res.url) throw new Error('The image host did not return an address'); return savePrefs({ bg_image: res.url + (res.url.indexOf('?') > -1 ? '' : '?v=' + Date.now()) }); })
        .then(function () { SP.busy = false; if (S.f === 'settings') $('#mbxSB').innerHTML = settingsBody(); toast('Background saved.'); })
        .catch(function (e) { SP.busy = false; toast(e.message || 'Upload failed.'); if (S.f === 'settings') $('#mbxSB').innerHTML = settingsBody(); });
    };
    img.src = url;
  }
  document.addEventListener('click', function (e) {
    if (S.f !== 'settings') return;
    var b = e.target.closest('[data-s]'), n = e.target.closest('[data-n]');
    if (b) {
      var k = b.getAttribute('data-s'), v = b.getAttribute('data-v');
      if (k === 'tab') { SP.tab = v; SP.shown = true; drawSettings(); }
      else if (k === 'theme' || k === 'accent') { var o = {}; o[k] = v; savePrefs(o).then(function () { $('#mbxSB').innerHTML = settingsBody(); }); }
      else if (k === 'ical' || k === 'icalnew') { if (k === 'icalnew' && !confirm('Make a new link? The old link stops working.')) return; api(k === 'ical' ? 'ical_get' : 'ical_reset', {}, k === 'ical' ? undefined : {}).then(function (j) { var el = $('#mbxIcal'); if (!el || !j.success) return; el.innerHTML = '<input type="text" readonly value="' + esc(j.url) + '" style="width:100%" aria-label="Calendar link"><div class="mb-lrow"><button type="button" class="mb-btn sm" data-s="icalcopy" data-v="' + esc(j.url) + '">Copy link</button><button type="button" class="mb-btn sm bad" data-s="icalnew">Make a new link</button></div>'; }); }
      else if (k === 'icalcopy') { (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast('Link copied.'); }, function () { prompt('Copy this link', v); }); }
      else if (k === 'bgpick') $('#mbxBgFile').click();
      else if (k === 'bgclear') savePrefs({ bg_image: '' }).then(function () { $('#mbxSB').innerHTML = settingsBody(); });
      else if (k === 'gdisc') { if (confirm('Disconnect Gmail? Replies will go out through PhotoZone again.')) api('gmail_disconnect', {}, {}).then(function () { SP.gmail.connected = false; H.cclear(); $('#mbxSB').innerHTML = settingsBody(); toast('Gmail disconnected.'); }); }
    }
    if (n) {
      var a = n.getAttribute('data-n'), id = +n.getAttribute('data-id');
      if (a === 'save') {
        var t = $('#mbxSnT').value.trim(), bd = $('#mbxSnB').value.trim(); if (!t || !bd) { toast('Give it a name and some text.'); return; }
        api('snippet_save', {}, { id: +$('#mbxSnId').value, title: t, body: bd, attach: $('#mbxSnA').value }).then(function (j) { if (j.success) { toast('Saved.'); cache.snippets = null; drawSnippets(); } else toast(j.error || 'Could not save.'); });
      } else if (a === 'del') api('snippet_delete', {}, { id: id }).then(function () { cache.snippets = null; drawSnippets(); });
      else if (a === 'edit') { var x = (cache.snippets.rows || []).filter(function (q) { return +q.id === id; })[0]; if (x) { $('#mbxSnT').value = x.title; $('#mbxSnB').value = x.body; $('#mbxSnId').value = x.id; $('#mbxSnA').value = x.attach_state === 'ended' || x.attach_state === 'gone' ? '' : (x.attach || ''); snNote(x.attach_state === 'open' ? x.attach_n + ' file(s) attached.' : x.attach_state === 'link' ? 'A link is attached.' : x.attach ? 'The saved files ended. Add them again.' : ''); $('#mbxSnT').focus(); } }
      else if (a === 'snpick') { var fi0 = $('#mbxSnF'); if (fi0) fi0.click(); }
      else if (a === 'snclear') { $('#mbxSnA').value = ''; snNote(''); }
    }
  });
  document.addEventListener('change', function (e) {
    if (S.f !== 'settings') return; var t = e.target;
    if (t.id === 'mbxBgFile') { var f = t.files && t.files[0]; t.value = ''; uploadBg(f); return; }
    if (t.getAttribute('data-au') !== null && t.id === 'mbxAu') { savePrefs({ away_until: t.value }); return; }
    var p = t.getAttribute('data-p'), s = t.getAttribute('data-sel'), r = t.getAttribute('data-range');
    if (p) { var o = {}; o[p] = t.checked; if (p === 'quiet_on' && t.checked && !SP.prefs.quiet_tz) o.quiet_tz = tz(); savePrefs(o).then(function () { if (p === 'quiet_on' && S.f === 'settings') { var sb = $('#mbxSB'); if (sb) sb.innerHTML = settingsBody(); } }); }
    else if (s) { var q = {}; q[s] = t.value; savePrefs(q); }
    else if (r) { var w = {}; w[r] = +t.value; savePrefs(w); }
  });
  document.addEventListener('input', function (e) { if (S.f !== 'settings' || !e.target.getAttribute) return; if (e.target.getAttribute('data-sig')) saveSig(e.target.value); else if (e.target.getAttribute('data-ff')) saveFolder(e.target.value); else if (e.target.getAttribute('data-aw')) saveAway(e.target.value); });
  var saveAway = debounce(function (v) { savePrefs({ away_text: v }); }, 900);
  var saveFolder = debounce(function (v) { savePrefs({ file_folder: v }); }, 900);
  var saveSig = debounce(function (v) { savePrefs({ signature: v }); }, 900);
  function showSettings() {
    var v = view(); v.innerHTML = H.topbar('Mailbox settings') + '<div class="mb-vb"><div class="sk-l w40"></div><div class="sk-l w70"></div></div>';
    api('prefs_get').then(function (j) {
      if (!j.success) { v.innerHTML = H.topbar('Mailbox settings') + '<div class="mb-empty"><h2>Could not load settings</h2></div>'; return; }
      SP.prefs = j.prefs; SP.bg = j.bg; SP.gmail = j.gmail; SP.limits = j.limits; SP.plan = j.plan; SP.prot = null; if (C.gmailMsg && !SP.shown) SP.tab = 'gmail'; drawSettings(); SP.shown = true;
    });
  }

  /* ================================================================ files: save to my Cloud and send as one share link */
  var FU = { files: [], busy: false, csrf: '' };
  function fmtSize(n) { return n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  async function toolCloudFetch(path,options){
 const {cloudFetch}=await import(location.origin+'/cloud/tool-access.js?v=1');
 return cloudFetch(path,options);
}
  function cloudApi(ep, body) {
    var go = function () { return toolCloudFetch('/cloud/api/' + ep, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: FU.csrf }, body)) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false || j.error) { var e = new Error(j.error || 'Request failed'); e.data = j; throw e; } return j; }); }); };
    if (FU.csrf) return go();
    return toolCloudFetch('/cloud/api/tool-csrf.php', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) { FU.csrf = j.token || ''; return go(); });
  }
  function putBlob(url, blob, ct, prog) {
    return new Promise(function (res, rej) { var x = new XMLHttpRequest(); x.open('PUT', url); if (ct) x.setRequestHeader('Content-Type', ct); if (prog && x.upload) x.upload.onprogress = function (e) { if (e.lengthComputable) prog(e.loaded); };
      x.onload = function () { x.status < 300 ? res(x.getResponseHeader('ETag')) : rej(new Error('Upload failed (' + x.status + ')')); }; x.onerror = function () { rej(new Error('Network error during upload')); }; x.send(blob); });
  }
  function multipartPut(fileId, o, blob, prog) {
    var parts = [], n = 1, done = 0;
    function next() {
      if (n > o.total_parts) return cloudApi('complete-multipart.php', { file_id: fileId, parts: parts });
      var pn = n, tries = 0;
      function one() { return cloudApi('sign-parts.php', { file_id: fileId, part_numbers: [pn] }).then(function (j) { var sl = blob.slice((pn - 1) * o.part_size, Math.min(blob.size, pn * o.part_size)); return putBlob(j.urls[String(pn)], sl, null, function (l) { prog(done + l); }).then(function (et) { if (!et) throw new Error('Upload failed.'); done += sl.size; parts.push({ part_number: pn, etag: et }); }); }).catch(function (e) { if (++tries > 2) throw e; return new Promise(function (r) { setTimeout(r, 1200 * tries); }).then(one); }); }
      return one().then(function () { n++; return next(); });
    }
    return next();
  }
  function makePreview(file) {
    if (!/^image\/(png|jpe?g|webp|gif|bmp|avif)/.test(file.type) || !window.createImageBitmap) return Promise.resolve(null);
    return createImageBitmap(file).then(function (bm) {
      var size = 480, tries = [0.6, 0.5, 0.4, 0.3], out = null;
      for (var i = 0; i < 6 && !out; i++) {
        var sc = Math.min(1, size / Math.max(bm.width, bm.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bm.width * sc)); cv.height = Math.max(1, Math.round(bm.height * sc)); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
        out = (function (cv) { return tries.reduce(function (p, q) { return p.then(function (b) { return b || new Promise(function (r) { cv.toBlob(function (x) { r(x && x.type === 'image/webp' && x.size <= 38000 ? x : null); }, 'image/webp', q); }); }); }, Promise.resolve(null)); })(cv);
        if (out) break; size = Math.round(size * 0.8);
      }
      return Promise.resolve(out).then(function (r) { if (bm.close) bm.close(); return r; });
    }).catch(function () { return null; });
  }
  function fpDraw() {
    var l = $('#mbxFlist'); if (!l) return; var cfg = S.cur.reply.attach_cfg, tot = FU.files.reduce(function (a, f) { return a + f.size; }, 0);
    l.innerHTML = FU.files.map(function (f, i) { return '<li><span>' + esc(f.name) + '</span><small>' + fmtSize(f.size) + '</small><button type="button" class="mb-ibtn" data-f="rm" data-i="' + i + '" aria-label="Remove ' + esc(f.name) + '">' + ic('x') + '</button></li>'; }).join('');
    var st = $('#mbxFst'); if (st && !FU.busy) st.textContent = FU.files.length ? FU.files.length + ' of ' + cfg.files + ' files, ' + fmtSize(tot) + ' of ' + cfg.mb + ' MB' : '';
  }
  function fpAdd(list) {
    var cfg = S.cur.reply.attach_cfg, add = Array.prototype.slice.call(list || []);
    add.forEach(function (f) { if (FU.files.length >= cfg.files) { toast('You can send up to ' + cfg.files + ' files in one reply.'); return; } if (!f.size) return; FU.files.push(f); });
    var tot = FU.files.reduce(function (a, f) { return a + f.size; }, 0);
    while (tot > cfg.mb * 1048576 && FU.files.length) { var r = FU.files.pop(); tot -= r.size; toast('Over your ' + cfg.mb + ' MB limit: ' + r.name + ' was not added.'); }
    fpDraw();
  }
  X.filePanel = function () {
    var p = $('#mbxFp'); if (p) { p.hidden = !p.hidden; return; }
    var cfg = S.cur.reply.attach_cfg, days = [[1, '1 day'], [7, '7 days'], [30, '30 days'], [90, '3 months'], [180, '6 months'], [365, '1 year']].filter(function (d) { return d[0] <= cfg.days_max; });
    var def = Math.min(cfg.days, cfg.days_max); if (!days.some(function (d) { return d[0] === def; })) def = days[days.length - 1][0];
    var h = '<div class="mb-fp" id="mbxFp"><div class="mb-fdrop" id="mbxFdrop" tabindex="0">Drop files here or <button type="button" class="mb-lk" data-f="choose">choose files</button><input type="file" id="mbxFin" multiple hidden></div><ul class="mb-flist" id="mbxFlist"></ul>' +
      '<div class="mb-fopt"><label>Link stays open for<select id="mbxFdays">' + days.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === def ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Limit downloads<select id="mbxFmax"><option value="0">No limit</option><option value="1">1 time</option><option value="3">3 times</option><option value="10">10 times</option><option value="25">25 times</option></select></label>' +
      '<label>Password (optional)<input type="text" id="mbxFpw" maxlength="60" autocomplete="off"></label>' +
      '<label class="mb-chk"><input type="checkbox" id="mbxFdl"' + (cfg.download ? ' checked' : '') + '> Allow download</label><label class="mb-chk"><input type="checkbox" id="mbxFpwin"> Write the password in my reply</label></div>' +
      '<p class="mb-star">* Files are saved in your Cloud, in the folder “' + esc(cfg.folder) + ' / ' + esc(clientName()) + '”, and shared as one link. If you delete that folder, a new one is made next time. Up to ' + cfg.files + ' files and ' + cfg.mb + ' MB per reply, links up to ' + (cfg.days_max >= 365 ? '1 year' : cfg.days_max + ' days') + '.</p>' +
      '<div class="mb-lrow"><button type="button" class="mb-btn pri" data-f="go">Upload and attach</button><span id="mbxFst" class="mb-hint"></span><button type="button" class="mb-lk" data-f="link">Paste a link instead</button></div></div>';
    var bar = $('#mbxComposer .mb-cbar'); bar.insertAdjacentHTML('afterend', h); fpDraw();
  };
  function clientName() { var n = (S.cur && S.cur.other && S.cur.other.name) || (S.cur && S.cur.req && S.cur.req.ref) || 'Client'; return n.replace(/[\\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 50) || 'Client'; }
  function fpGo() {
    if (FU.busy) return; if (!FU.files.length) { toast('Choose at least one file.'); return; }
    var cfg = S.cur.reply.attach_cfg, st = $('#mbxFst'), go = document.querySelector('[data-f="go"]'), files = FU.files.slice(), path = cfg.folder + '/' + clientName(), uploaded = 0, total = files.reduce(function (a, f) { return a + f.size; }, 0), ids = [];
    FU.busy = true; go.disabled = true; var say = function (t) { st.textContent = t; };
    say('Preparing...');
    cloudApi('folders.php', { action: 'ensure_paths', paths: [path] }).then(function (m) {
      var fid = m.map && m.map[path]; if (!fid) throw new Error('Could not make the folder in your Cloud.');
      return Promise.all(files.map(makePreview)).then(function (prev) {
        return cloudApi('create-upload.php', { folder_id: fid, files: files.map(function (f, i) { return { name: f.name, size: f.size, preview_size: prev[i] ? prev[i].size : 0, preview_mime: 'image/webp' }; }) }).then(function (d) {
          if (d.rejected && d.rejected.length && d.rejected.length >= files.length) { var rj = d.rejected[0]; throw new Error(rj.reason === 'quota' ? 'Not enough space left in your Cloud.' : rj.reason === 'type_not_allowed' ? 'This file type is not allowed: .' + (rj.ext || '') : rj.reason === 'too_large' ? 'A file is larger than your Cloud allows.' : 'The files could not be saved.'); }
          var plan = d.upload_plan, idx = 0, done = 0, lanes = [];
          var worker = function () { if (idx >= plan.length) return Promise.resolve(); var e = plan[idx++], f = files[e.index], base = done;
            var prog = function (l) { say('Uploading ' + Math.min(100, Math.round((uploaded + l) / total * 100)) + '%'); };
            var up = e.original.mode === 'multipart' ? multipartPut(e.file_id, e.original, f, prog) : putBlob(e.original.upload_url, f, e.original.content_type, prog);
            return up.then(function () { return e.preview && prev[e.index] ? putBlob(e.preview.upload_url, prev[e.index], e.preview.content_type) : null; }).then(function () { uploaded += f.size; ids.push(e.file_id); return worker(); }); };
          for (var k = 0; k < 4; k++) lanes.push(worker());
          return Promise.all(lanes).then(function () { say('Checking the files...'); return cloudApi('finalize-upload.php', { file_ids: ids }); }).then(function (fin) { var ok = (fin.succeeded || []).map(function (x) { return typeof x === 'object' ? x.id || x.file_id : x; }); if (!ok.length) throw new Error('The files could not be verified. Please try again.'); return ok; });
        });
      });
    }).then(function (ok) {
      say('Making the link...'); var body = { action: 'create', file_ids: ok, hours: (+$('#mbxFdays').value) * 24, allow_download: $('#mbxFdl').checked ? 1 : 0, label: ('Reply to ' + clientName()).slice(0, 120) }, pw = $('#mbxFpw').value.trim(), mx = +$('#mbxFmax').value;
      if (pw) body.password = pw; if (mx) body.max_downloads = mx;
      return cloudApi('shares.php', body).then(function (j) { return { j: j, pw: pw, n: ok.length }; });
    }).then(function (r) {
      var inp = $('#mbxAttach'); X.pickAttach(r.j.url);
      if (r.pw && $('#mbxFpwin').checked) { var ta = $('#mbxBody'); ta.value = ta.value.replace(/\s+$/, '') + '\n\nPassword for the files: ' + r.pw; ta.dispatchEvent(new Event('input', { bubbles: true })); }
      FU.files = []; fpDraw(); FU.busy = false; go.disabled = false;
      say(r.n + (r.n === 1 ? ' file' : ' files') + ' attached. The link stays open until ' + new Date(r.j.expires_ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + '.' + (r.pw && !$('#mbxFpwin').checked ? ' Remember to tell the person the password.' : ''));
    }).catch(function (e) { FU.busy = false; go.disabled = false; say(''); toast((e && e.message) || 'Could not attach the files.'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]'); if (!b || !$('#mbxFp')) return; var a = b.getAttribute('data-f');
    if (a === 'choose') $('#mbxFin').click(); else if (a === 'rm') { FU.files.splice(+b.getAttribute('data-i'), 1); fpDraw(); } else if (a === 'go') fpGo();
    else if (a === 'link') { var w = $('#mbxAttWrap'); w.hidden = false; $('#mbxAttach').focus(); }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'mbxFin') { fpAdd(e.target.files); e.target.value = ''; } });
  document.addEventListener('dragover', function (e) { if (e.target.closest && e.target.closest('#mbxFdrop')) { e.preventDefault(); e.target.closest('#mbxFdrop').classList.add('on'); } });
  document.addEventListener('dragleave', function (e) { var d = e.target.closest && e.target.closest('#mbxFdrop'); if (d) d.classList.remove('on'); });
  document.addEventListener('drop', function (e) { var d = e.target.closest && e.target.closest('#mbxFdrop'); if (d) { e.preventDefault(); d.classList.remove('on'); fpAdd(e.dataTransfer.files); } });

  /* ================================================================ file link controls, quotes, away notice, ask for files */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sh]'); if (!b) return; var a = b.getAttribute('data-sh'), id = +b.getAttribute('data-id');
    if (a === 'stop' && !confirm('Turn this link off? The person will no longer be able to open the files.')) return;
    cloudApi('shares.php', a === 'stop' ? { action: 'revoke', share_id: id } : { action: 'extend', share_id: id, hours: 720 }).then(function () { toast(a === 'stop' ? 'Link turned off.' : 'Link extended by 30 days.'); H.cclear(); H.openMsg(S.cur.req.id); }).catch(function (er) { toast(er.message || 'Could not change the link.'); });
  });
  var QF = { open: false };
  var QST = { sent: 'Waiting for an answer', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn', expired: 'Ended' };
  function money(c, n) { var v = Number(n); try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(v); } catch (x) { return c + ' ' + v.toFixed(2); } }
  function quoteHtml(q) {
    var d = new Date(q.valid_until * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    return '<div class="mb-qt"><div class="mb-qh"><b>' + esc(q.title) + '</b><span class="mb-qs ' + esc(q.status) + '">' + esc(QST[q.status] || q.status) + '</span></div>' +
      '<ul class="mb-qi">' + q.items.map(function (i) { return '<li><span>' + esc(i.d) + '</span><span>' + esc(money(q.currency, i.a)) + '</span></li>'; }).join('') + '<li class="tot"><span>Total</span><span>' + esc(money(q.currency, q.total)) + '</span></li></ul>' +
      (q.notes ? '<p>' + esc(q.notes).replace(/\n/g, '<br>') + '</p>' : '') + '<small class="mb-hint">' + (q.status === 'sent' ? 'Valid until ' + esc(d) : q.responded_ts ? esc(QST[q.status]) + ' on ' + esc(H.tlong(q.responded_ts)) : 'Was valid until ' + esc(d)) + '</small>' +
      (q.can_respond ? '<div class="mb-lrow"><button type="button" class="mb-btn sm pri" data-q="accept" data-qid="' + q.id + '">Accept</button><button type="button" class="mb-btn sm" data-q="decline" data-qid="' + q.id + '">Decline</button></div>' : '') +
      (q.can_withdraw ? '<div class="mb-lrow"><button type="button" class="mb-btn sm bad" data-q="withdraw" data-qid="' + q.id + '">Withdraw</button></div>' : '') + '</div>';
  }
  function quoteForm() {
    var cur = ['USD', 'EUR', 'GBP', 'BDT', 'INR', 'CAD', 'AUD', 'AED', 'SGD', 'JPY'];
    return '<div class="mb-qf" id="mbxQf"><div class="mb-fld"><label for="mbxQt">Title</label><input id="mbxQt" maxlength="120" type="text" placeholder="e.g. Wedding coverage, 8 hours"></div>' +
      '<div id="mbxQrows">' + qrow() + qrow() + '</div><div class="mb-lrow"><button type="button" class="mb-lk" data-q="addrow">Add a line</button><span class="mb-hint" id="mbxQtot"></span></div>' +
      '<div class="mb-fopt"><label>Currency<select id="mbxQc">' + cur.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label><label>Valid for<select id="mbxQd"><option value="3">3 days</option><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option></select></label></div>' +
      '<div class="mb-fld"><label for="mbxQn">What is included, and any terms (no links)</label><textarea id="mbxQn" maxlength="1000"></textarea></div>' +
      '<p class="mb-star">* A quote is an agreement on the price only. PhotoZone does not take or hold payments: you and the client settle payment yourselves.</p>' +
      '<div class="mb-lrow"><button type="button" class="mb-btn pri" data-q="send">Send quote</button><button type="button" class="mb-btn" data-q="cancel">Cancel</button></div></div>';
  }
  function qrow() { return '<div class="mb-qr"><input type="text" class="qd" maxlength="120" placeholder="Description" aria-label="Description"><input type="number" class="qa" min="0" step="0.01" placeholder="Amount" aria-label="Amount"></div>'; }
  function quotesHtml(r) {
    var qs = r.quotes || [], h = '<section class="mb-cloud" id="mbxQuotes"><h3>' + ic('brief') + 'Quotes</h3>';
    h += qs.length ? qs.map(quoteHtml).join('') : '<p class="mb-hint">No quotes yet.</p>';
    if (r.side === 'in') h += QF.open ? quoteForm() : '<div class="mb-lrow"><button type="button" class="mb-btn sm" data-q="new">New quote</button></div>';
    return h + '</section>';
  }
  function quotesDraw() { var el = $('#mbxQuotes'); if (!el) return; var t = document.createElement('div'); t.innerHTML = quotesHtml(S.cur); el.replaceWith(t.firstChild); }
  X.panels.push(function (r) {
    if (r.side === 'in' || (r.quotes && r.quotes.length)) { var old = $('#mbxQuotes'); if (old) old.remove(); QF.open = false; var t = document.createElement('div'); t.innerHTML = quotesHtml(r); var th = $('#mbxThread'); if (th) th.insertAdjacentElement('beforebegin', t.firstChild); }
    if (r.side === 'out' && r.galleries && r.galleries.length) {
      var og = $('#mbxShared'); if (og) og.remove(); var sec = document.createElement('section'); sec.id = 'mbxShared'; sec.className = 'mb-cloud';
      sec.innerHTML = '<h3>' + ic('brief') + 'Galleries shared with you</h3>' + r.galleries.map(function (g) { return '<div class="mb-lrow"><div><b>' + esc(g.title) + '</b></div><a class="mb-btn sm pri" href="' + esc(g.url) + '" target="_blank" rel="noopener">Open gallery</a></div>'; }).join('');
      var th3 = $('#mbxThread'); if (th3) th3.insertAdjacentElement('beforebegin', sec);
    }
    if (r.side === 'out' && r.away) {
      var o = $('#mbxAway'); if (o) o.remove(); var m = document.createElement('p'); m.id = 'mbxAway'; m.className = 'mb-star';
      m.textContent = '* ' + (r.other.name || 'This member') + ' is away' + (r.away.until ? ' until ' + new Date(r.away.until + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '') + (r.away.text ? ': ' + r.away.text : '. Replies may take longer.');
      var th2 = $('#mbxThread'); if (th2) th2.insertAdjacentElement('beforebegin', m);
    }
  });
  function qUpdate(j) { if (!j || !j.success) { toast((j && j.error) || 'Could not save.'); return false; } S.cur.quotes = j.quotes; QF.open = false; quotesDraw(); H.cclear(); return true; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return; var a = b.getAttribute('data-q'), id = S.cur && S.cur.req ? S.cur.req.id : 0, qid = +b.getAttribute('data-qid');
    if (a === 'new') { QF.open = true; quotesDraw(); var t = $('#mbxQt'); if (t) t.focus(); }
    else if (a === 'cancel') { QF.open = false; quotesDraw(); }
    else if (a === 'addrow') { var rows = $('#mbxQrows'); if (rows.children.length < 15) rows.insertAdjacentHTML('beforeend', qrow()); }
    else if (a === 'send') {
      var items = Array.prototype.map.call(document.querySelectorAll('#mbxQrows .mb-qr'), function (r) { return { d: r.querySelector('.qd').value, a: r.querySelector('.qa').value }; }).filter(function (i) { return i.d.trim() && i.a !== ''; });
      b.disabled = true; api('quote_create', {}, { id: id, quote: { title: $('#mbxQt').value, currency: $('#mbxQc').value, days: +$('#mbxQd').value, notes: $('#mbxQn').value, items: items } }).then(function (j) { b.disabled = false; if (qUpdate(j)) toast('Quote sent.'); });
    }
    else if (a === 'accept' || a === 'decline') { if (!confirm(a === 'accept' ? 'Accept this quote? The photographer will be told.' : 'Decline this quote?')) return; api('quote_respond', {}, { id: id, quote_id: qid, accept: a === 'accept' }).then(function (j) { if (qUpdate(j)) toast(a === 'accept' ? 'Quote accepted.' : 'Quote declined.'); }); }
    else if (a === 'withdraw') { if (!confirm('Withdraw this quote?')) return; api('quote_withdraw', {}, { id: id, quote_id: qid }).then(function (j) { qUpdate(j); }); }
  });
  document.addEventListener('input', function (e) {
    if (!e.target.closest || !e.target.closest('#mbxQrows')) return; var t = 0; document.querySelectorAll('#mbxQrows .qa').forEach(function (i) { t += Number(i.value) || 0; });
    var el = $('#mbxQtot'); if (el) el.textContent = 'Total ' + t.toFixed(2) + ' ' + $('#mbxQc').value;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-x="askfiles"]'); if (!b) return; var ta = $('#mbxBody'); if (!ta) return;
    var nm = (S.cur && S.cur.other && S.cur.other.name || '').split(' ')[0] || 'there', t = 'Hi ' + nm + ',\n\nCould you send me the files for this? Press “Attach files” under your reply, add them (photos, a brief, references) and send. They are saved safely and shared as one link, so I can open them straight away.\n\nThank you.';
    if (ta.value.indexOf('Could you send me the files') < 0) { ta.value = t + (ta.value.trim() ? '\n\n' + ta.value.trim() : ''); ta.dispatchEvent(new Event('input', { bubbles: true })); } ta.focus();
  });

  /* ================================================================ PhotoZone Transfer: send a transfer link, or ask the client to upload to one */
  function transferList(kind) {
    var go = function () { return fetch('/transfer/api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: FU.csrf, a: 'list', kind: kind, status: 'active' }) }).then(function (r) { return r.json().catch(function () { return {}; }); }); };
    if (FU.csrf) return go();
    return toolCloudFetch('/cloud/api/tool-csrf.php', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) { FU.csrf = j.token || ''; return go(); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-x="trpick"]'), p = e.target.closest('[data-tr]');
    if (b) {
      var box = $('#mbxTrList'); if (box) { box.remove(); return; }
      box = document.createElement('div'); box.id = 'mbxTrList'; box.className = 'mb-pick'; box.innerHTML = '<div class="sk-l w55"></div>'; b.closest('.mb-composer').querySelector('.mb-cbar').insertAdjacentElement('afterend', box);
      Promise.all([transferList('send'), transferList('collect')]).then(function (r) {
        var s1 = (r[0] && r[0].items) || [], s2 = (r[1] && r[1].items) || [];
        var row = function (t, kind) { return '<button type="button" class="mb-pickrow" data-tr="' + kind + '" data-url="' + esc(t.link) + '"><b>' + esc(t.title || 'Untitled') + '</b><small>' + (kind === 'collect' ? 'Ask for files' : t.files + (t.files === 1 ? ' file' : ' files')) + '</small></button>'; };
        box.innerHTML = (s1.length ? '<small class="mb-hint">Send files</small>' + s1.map(function (t) { return row(t, 'send'); }).join('') : '') + (s2.length ? '<small class="mb-hint">Ask the client to upload (request link)</small>' + s2.map(function (t) { return row(t, 'collect'); }).join('') : '') +
          ((s1.length || s2.length) ? '' : '<p class="mb-hint">You have no active Transfers. <a href="/transfer" target="_blank" rel="noopener">Make one in Transfer</a>.</p>');
      }).catch(function () { box.innerHTML = '<p class="mb-hint">Transfer could not be reached.</p>'; });
      return;
    }
    if (p) {
      var url = p.getAttribute('data-url'), kind = p.getAttribute('data-tr'), ta = $('#mbxBody'); if (!ta) return;
      if (kind === 'collect') { var nm = (S.cur && S.cur.other && S.cur.other.name || '').split(' ')[0] || 'there'; ta.value = 'Hi ' + nm + ',\n\nPlease upload your files here: ' + url + '\n\n' + ta.value.trim(); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); }
      else X.pickAttach(url);
      var l = $('#mbxTrList'); if (l) l.remove();
    }
  });

  /* ================================================================ PhotoZone Cloud: client gallery panel */
  var CL = { list: null, rid: 0 };
  var TL = { linked: 'Linked', choices: 'Client choices', album_ok: 'Album', review: 'Review', booked: 'Booking', change: 'Change asked', guest: 'Guest photos', chat: 'Chat', event: 'Activity' };
  function cloudHtml(r) {
    var c = r.cloud || { links: [], timeline: [], suggest: [] }, h = '<section class="mb-cloud" id="mbxCloud"><h3>' + ic('brief') + 'Client gallery</h3>';
    if (c.links.length) h += c.links.map(function (g) {
      return '<div class="mb-lrow"><div><b>' + esc(g.title) + '</b><small>' + esc(g.status) + '</small></div><a class="mb-btn sm" href="' + esc(g.open) + '" target="_blank" rel="noopener">Open in Cloud</a><button type="button" class="mb-btn sm" data-c="reply" data-url="' + esc(g.url) + '" data-t="' + esc(g.title) + '">Put in my reply</button><button type="button" class="mb-btn sm" data-c="copy" data-url="' + esc(g.url) + '">Copy client link</button><button type="button" class="mb-btn sm" data-c="unlink" data-gid="' + g.id + '">Unlink</button></div>';
    }).join('');
    else h += '<p class="mb-hint">No gallery is linked to this conversation yet. Link one to see what your client does in it, here.</p>';
    if (c.suggest && c.suggest.length) h += '<p class="mb-hint">Shared with this person’s email: ' + c.suggest.map(function (g) { return '<button type="button" class="mb-lk" data-c="link" data-gid="' + g.id + '">' + esc(g.title) + '</button>'; }).join(', ') + ' (tap to link)</p>';
    h += '<div class="mb-lrow"><button type="button" class="mb-btn sm" data-c="choose">Link a gallery</button><button type="button" class="mb-btn sm" data-c="create">New gallery for this client</button></div><div id="mbxCloudPick"></div>';
    var ld = r.lead || {};
    h += '<div class="mb-lrow mb-fu"><label>Follow up on<input type="datetime-local" id="mbxFuAt" value="' + dtLocal(ld.remind_ts) + '"></label><label>Job value<input type="text" id="mbxFuVal" maxlength="40" placeholder="e.g. 450 USD" value="' + esc(ld.value_amount || '') + '"></label><button type="button" class="mb-btn sm" data-c="fusave">Save</button></div>';
    if (c.timeline.length) h += '<ul class="mb-ctl">' + c.timeline.map(function (t) { return '<li><span class="mb-ctk">' + esc(TL[t.type] || 'Activity') + '</span> ' + esc(t.note) + (t.gallery ? ' <small>(' + esc(t.gallery) + ')</small>' : '') + '<small class="mb-ctd">' + esc(H.tlong(t.ts)) + '</small></li>'; }).join('') + '</ul>';
    return h + '</section>';
  }
  X.panels.push(function (r, vb) {
    if (r.side !== 'in') return;
    var old = document.getElementById('mbxCloud'); if (old) old.remove();
    CL.rid = r.req.id; var t = document.createElement('div'); t.innerHTML = cloudHtml(r);
    var th = document.getElementById('mbxThread'); if (th) th.insertAdjacentElement('beforebegin', t.firstChild); else vb.appendChild(t.firstChild);
    var b = document.getElementById('mbxCloudBtn'); if (b) b.hidden = false;
  });
  function cloudRefresh(j) {
    if (!j || !j.success) { toast((j && j.error) || 'Could not update.'); return; }
    var cur = H.S.cur; if (!cur || !cur.cloud) return; cur.cloud.links = j.links; cur.cloud.timeline = j.timeline; cur.cloud.suggest = (cur.cloud.suggest || []).filter(function (g) { return !j.links.some(function (l) { return l.id === g.id; }); });
    var el = document.getElementById('mbxCloud'); if (el) { var t = document.createElement('div'); t.innerHTML = cloudHtml(cur); el.replaceWith(t.firstChild); }
  }
  function galleries() { return CL.list ? Promise.resolve(CL.list) : api('cloud_galleries').then(function (j) { CL.list = (j && j.galleries) || []; return CL.list; }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]'), x = e.target.closest('[data-x="cloudpick"]');
    if (x) {
      var box = document.getElementById('mbxCloudList'); if (box) { box.remove(); return; }
      box = document.createElement('div'); box.id = 'mbxCloudList'; box.className = 'mb-pick'; box.innerHTML = '<div class="sk-l w55"></div>'; x.closest('.mb-composer').querySelector('.mb-cbar').insertAdjacentElement('afterend', box);
      galleries().then(function (l) { box.innerHTML = l.length ? l.map(function (g) { return '<button type="button" class="mb-pickrow" data-c="pick" data-url="' + esc(g.url) + '"><b>' + esc(g.title) + '</b><small>' + esc(g.status) + '</small></button>'; }).join('') : '<p class="mb-hint">You have no galleries yet.</p>'; });
      return;
    }
    if (!b) return; var a = b.getAttribute('data-c'), gid = +b.getAttribute('data-gid');
    if (a === 'pick') { X.pickAttach(b.getAttribute('data-url')); var bx = document.getElementById('mbxCloudList'); if (bx) bx.remove(); }
    else if (a === 'reply') {
      var ta = document.getElementById('mbxBody'); if (!ta) { toast('Replying is not available for this conversation.'); return; }
      var nm = (S.cur && S.cur.other && S.cur.other.name || '').split(' ')[0] || 'there', u2 = b.getAttribute('data-url');
      if (ta.value.indexOf(u2) < 0) { ta.value = 'Hi ' + nm + ',\n\nYour photos are ready: ' + u2 + '\n\nYou can look through them, mark your favourites and send your choices there.\n\n' + ta.value.trim(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
      ta.focus(); ta.scrollIntoView({ block: 'center' });
    }
    else if (a === 'fusave') {
      var at = document.getElementById('mbxFuAt').value, ts = at ? Math.floor(new Date(at).getTime() / 1000) : 0;
      if (at && ts * 1000 < Date.now() - 60000) { toast('Pick a time in the future.'); return; }
      api('lead_set', {}, { id: CL.rid, remind: ts, value: document.getElementById('mbxFuVal').value }).then(function (j) { if (j.success) { S.cur.lead.remind_ts = ts || null; S.cur.lead.value_amount = document.getElementById('mbxFuVal').value; H.cclear(); toast(ts ? 'Reminder saved.' : 'Saved.'); } else toast(j.error || 'Could not save.'); });
    }
    else if (a === 'create') {
      var cn = (S.cur && S.cur.other && S.cur.other.name) || 'Client', tt = prompt('Name the gallery', cn + ' - photos'); if (!tt || !tt.trim()) return;
      api('cloud_create', {}, { id: CL.rid, title: tt.trim() }).then(function (j) { cloudRefresh(j); if (j && j.success) { toast('Gallery created and shared to this client\u2019s email. Add photos in Cloud.'); window.open(j.open, '_blank', 'noopener'); } });
    }
    else if (a === 'copy') { var u = b.getAttribute('data-url'); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Client link copied.'); }, function () { prompt('Copy this link', u); }); }
    else if (a === 'link') api('cloud_link', {}, { id: CL.rid, gallery_id: gid }).then(cloudRefresh);
    else if (a === 'unlink') { if (confirm('Unlink this gallery from the conversation? The gallery is not deleted.')) api('cloud_unlink', {}, { id: CL.rid, gallery_id: gid }).then(cloudRefresh); }
    else if (a === 'choose') {
      var pk = document.getElementById('mbxCloudPick'); if (pk.firstChild) { pk.innerHTML = ''; return; }
      pk.innerHTML = '<div class="sk-l w55"></div>';
      galleries().then(function (l) { var linked = (H.S.cur.cloud.links || []).map(function (g) { return g.id; }); l = l.filter(function (g) { return linked.indexOf(g.id) < 0; }); pk.innerHTML = l.length ? l.map(function (g) { return '<button type="button" class="mb-pickrow" data-c="link" data-gid="' + g.id + '"><b>' + esc(g.title) + '</b><small>' + esc(g.status) + '</small></button>'; }).join('') : '<p class="mb-hint">Every one of your galleries is already linked, or you have none yet.</p>'; });
    }
  });

  /* ================================================================ project summary and snooze, in every received conversation */
  function money(n, c) { var v = Number(n) || 0; try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c || 'USD', maximumFractionDigits: 0 }).format(v); } catch (e) { return (c || '') + ' ' + v; } }
  function dshort(ts) { return new Date(ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  var STAGE_NAME = { 'new': 'New', replied: 'Replied', booked: 'Booked', done: 'Done', passed: 'Passed' };
  X.panels.push(function (r) {
    var old = $('#mbxSum'); if (old) old.remove();
    if (r.side !== 'in' || !r.req) return;
    var L = r.lead || {}, qs = r.quotes || [], links = (r.cloud && r.cloud.links) || [], acc = qs.filter(function (q) { return q.status === 'accepted'; }), open = qs.filter(function (q) { return q.status === 'sent'; });
    var files = (r.thread || []).filter(function (t) { return t.attach_info; }), live = files.filter(function (t) { return t.attach_info.live; }), opened = files.reduce(function (a, t) { return a + (t.attach_info.views || 0); }, 0);
    var rows = [['Stage', STAGE_NAME[L.stage] || 'New'], ['Value', L.value_amount || (acc.length ? money(acc[0].total, acc[0].currency) : 'Not set')],
      ['Quotes', qs.length ? (acc.length + ' accepted, ' + open.length + ' waiting') : 'None yet'],
      ['Galleries', links.length ? links.length + (links.length === 1 ? ' linked' : ' linked') + ' (' + links.map(function (g) { return g.status; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ') + ')' : 'None linked'],
      ['File links', files.length ? files.length + ' sent, ' + live.length + ' open, opened ' + opened + (opened === 1 ? ' time' : ' times') : 'None sent'],
      ['Reminder', L.remind_ts ? dshort(+L.remind_ts) + (L.remind_note ? ': ' + L.remind_note : '') : 'None']];
    var el = document.createElement('section'); el.id = 'mbxSum'; el.className = 'mb-cloud mb-sum';
    el.innerHTML = '<h3>' + ic('brief') + 'Project summary</h3><dl class="mb-dl">' + rows.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="mb-lrow"><label class="mb-hint" for="mbxSnz">Snooze this conversation</label><select id="mbxSnz" class="mb-sel"><option value="">Choose a time</option><option value="3h">In 3 hours</option><option value="1d">Tomorrow</option><option value="3d">In 3 days</option><option value="7d">In 1 week</option><option value="30d">In 1 month</option></select></div>';
    var th = $('#mbxThread'); if (th) th.insertAdjacentElement('beforebegin', el);
  });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'mbxSnz' || !e.target.value || !S.cur) return;
    var v = e.target.value, sec = { '3h': 10800, '1d': 86400, '3d': 259200, '7d': 604800, '30d': 2592000 }[v]; if (!sec) return;
    api('act', {}, { op: 'snooze', ids: [S.cur.req.id], until: Math.floor(Date.now() / 1000) + sec }).then(function (j) {
      if (!j.success) { toast(j.error || 'Could not snooze.'); return; }
      toast('Snoozed. It returns to your inbox on ' + new Date(Date.now() + sec * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + '.'); H.cclear(); H.refreshAll(); H.go(S.f, 0);
    });
  });

  /* ================================================================ monthly report (top of the pipeline) */
  function repDraw(j) {
    var box = $('#mbxRep'); if (!box || !j || !j.success) return;
    var a = j.now, b = j.before;
    function d(x, y, inv) { var t = x - y; if (!t) return 'same as before'; return (t > 0 ? 'up ' : 'down ') + Math.abs(t) + ' on the 30 days before'; }
    var val = (a.accepted_value || []).map(function (x) { return money(x.t, x.currency); }).join(', ') || 'None';
    var rows = [['New conversations', a.new, d(a.new, b.new)], ['Replied', a.replied + ' (' + a.reply_rate + '%)', d(a.replied, b.replied)],
      ['Average first reply', a.avg_reply_h === null ? 'No replies yet' : (a.avg_reply_h < 1 ? 'Under an hour' : a.avg_reply_h + ' hours'), b.avg_reply_h === null || a.avg_reply_h === null ? '' : (a.avg_reply_h <= b.avg_reply_h ? 'same or faster than before' : 'slower than before')],
      ['Booked', a.booked, d(a.booked, b.booked)], ['Done', a.done, d(a.done, b.done)], ['Quotes sent', a.quotes_sent, d(a.quotes_sent, b.quotes_sent)], ['Quotes accepted', a.quotes_accepted, d(a.quotes_accepted, b.quotes_accepted)], ['Accepted quote value', val, '']];
    box.innerHTML = '<h3 class="mb-vsub" style="font-size:15px">Last 30 days</h3><dl class="mb-dl">' + rows.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(String(x[1])) + (x[2] ? ' <small>' + esc(x[2]) + '</small>' : '') + '</dd></div>'; }).join('') + '</dl><p class="mb-star">* Stages count the conversations that arrived in this period, as they stand now.</p>';
  }

  /* ================================================================ pipeline board */
  var PL = { rows: [], q: '', more: false };
  var STG = [['new', 'New'], ['replied', 'Replied'], ['booked', 'Booked'], ['done', 'Done'], ['passed', 'Passed']];
  function dtLocal(ts) { if (!ts) return ''; var d = new Date(ts * 1000), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function plCard(r) {
    var due = r.remind_ts && r.remind_ts * 1000 < Date.now();
    return '<article class="mb-pc" data-id="' + r.id + '"><a href="/clients/inbox/' + r.id + '" data-go="inbox" data-id="' + r.id + '" class="mb-pcn">' + H.av(r, 'sm') + '<span><b>' + esc(r.name) + '</b><small>' + esc(r.subject) + '</small></span></a>' +
      '<div class="mb-pcm">' + (r.galleries ? '<span>' + r.galleries + (r.galleries === 1 ? ' gallery' : ' galleries') + '</span>' : '') + '<span>' + esc(H.tshort(r.ts)) + '</span></div>' +
      '<select data-pl="stage" aria-label="Stage">' + STG.map(function (x) { return '<option value="' + x[0] + '"' + (r.stage === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<input type="text" data-pl="value" maxlength="40" placeholder="Job value, e.g. 450 USD" value="' + esc(r.value) + '" aria-label="Job value">' +
      '<label class="mb-pcr' + (due ? ' due' : '') + '"><span>Follow up</span><input type="datetime-local" data-pl="remind" value="' + dtLocal(r.remind_ts) + '"></label></article>';
  }
  function plDraw() {
    var q = PL.q.toLowerCase(), rows = PL.rows.filter(function (r) { return !q || (r.name + ' ' + r.subject + ' ' + r.value).toLowerCase().indexOf(q) > -1; });
    var h = STG.map(function (st) {
      var c = rows.filter(function (r) { return r.stage === st[0]; });
      return '<section class="mb-pcol" aria-label="' + st[1] + '"><h3>' + st[1] + ' <span class="mb-ctag">' + c.length + '</span></h3>' + (c.length ? c.map(plCard).join('') : '<p class="mb-hint">Nothing here.</p>') + '</section>';
    }).join('');
    var el = $('#mbxBoard'); if (el) el.innerHTML = h;
    var mb = $('#mbxPlMore'); if (mb) mb.hidden = !PL.more;
  }
  X.routes.pipeline = function () {
    var v = view(); v.innerHTML = H.topbar('Pipeline') + '<div class="mb-vb"><div id="mbxRep" class="mb-rep"></div><h2 class="mb-vsub">Pipeline</h2><p class="mb-hint">Every conversation you received, by stage. Moving a card here changes its stage in the conversation too, and a linked client gallery moves it forward by itself.</p>' +
      '<div class="mb-fld"><input type="search" id="mbxPlq" placeholder="Search name, subject or value" aria-label="Search the pipeline"></div><div class="mb-board" id="mbxBoard"><div class="sk-l w70"></div></div><div class="mb-lrow"><button type="button" class="mb-btn" id="mbxPlMore" hidden>Load older conversations</button></div></div>';
    api('monthly').then(repDraw);
    api('pipeline').then(function (j) { if (!j.success) { $('#mbxBoard').innerHTML = '<p>Could not load the pipeline.</p>'; return; } PL.rows = j.rows; PL.more = !!j.more; plDraw(); });
  };
  document.addEventListener('click', function (e) { if (e.target.id !== 'mbxPlMore') return; e.target.disabled = true; api('pipeline', { offset: PL.rows.length }).then(function (j) { e.target.disabled = false; if (!j.success) return; PL.rows = PL.rows.concat(j.rows); PL.more = !!j.more; plDraw(); }); });
  document.addEventListener('input', function (e) { if (S.f === 'pipeline' && e.target.id === 'mbxPlq') { PL.q = e.target.value; plDraw(); } });
  document.addEventListener('change', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-pl'); if (S.f !== 'pipeline' || !k) return;
    var card = t.closest('.mb-pc'), id = +card.getAttribute('data-id'), row = PL.rows.filter(function (r) { return r.id === id; })[0], body = { id: id };
    if (k === 'stage') { body.stage = t.value; row.stage = t.value; }
    else if (k === 'value') { body.value = t.value; row.value = t.value; }
    else if (k === 'remind') {
      var ts = t.value ? Math.floor(new Date(t.value).getTime() / 1000) : 0; if (t.value && ts * 1000 < Date.now() - 60000) { toast('Pick a time in the future.'); t.value = dtLocal(row.remind_ts); return; }
      body.remind = ts; row.remind_ts = ts || null;
    }
    api('lead_set', {}, body).then(function (j) { if (!j.success) toast(j.error || 'Could not save.'); else { H.cclear(); if (k === 'stage') plDraw(); } });
  });

  /* ================================================================ router */
  X.show = function (f, id) {
    if (X.routes[f]) { X.routes[f](id); return; }
    if (f === 'compose') showCompose(id); else if (f === 'drafts') showDrafts(); else if (f === 'settings') showSettings();
  };
})();
