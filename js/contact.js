/* contact.js (v9): form behaviour, topic tiles, live chat status, PhotoZone AI shortcuts, picture list (no thumbnails, large pictures are shrunk to the limit). */
(function () {
  'use strict';
  var CFG = window.PZG_CONTACT_CONFIG || {}, TOPICS_URL = CFG.topicsUrl || 'contact-topics-lookup';
  var $ = function (id) { return document.getElementById(id); };
  function escHtml(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }

  if (CFG.formSuccess) { var t0 = $('toast'); if (t0) { t0.classList.add('show'); setTimeout(function () { t0.classList.remove('show'); }, 4500); history.replaceState(null, '', 'contact'); } }

  /* smooth scroll to the form */
  document.querySelectorAll('[data-scroll]').forEach(function (a) { a.addEventListener('click', function (e) { var el = document.querySelector(a.getAttribute('href')); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); var f = el.querySelector('input:not([type=hidden]):not([readonly])'); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 400); } }); });

  /* PhotoZone AI: show the cards only when the AI panel exists and is switched on in the navbar */
  function aiCheck() {
    var b = document.getElementById('pzAiLaunch'), ok = !!(window.PZGNavbar && window.PZGNavbar.openAI && b && !b.hidden);
    ['ctAiCard', 'ctAiSide'].forEach(function (id) { var e = $(id); if (e) e.hidden = !ok; });
    return ok;
  }
  var tries = 0, iv = setInterval(function () { if (aiCheck() || ++tries > 20) clearInterval(iv); }, 500);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pz-ai]'); if (!b) return; e.preventDefault();
    try { window.PZGNavbar.openAI(''); } catch (x) { }
    if (window.PZGLiveChat && window.innerWidth < 1024) window.PZGLiveChat.close();
  });

  /* live chat state on the card (kept in step with the widget) */
  window.addEventListener('pzg:livechat-ready', function (e) {
    var d = $('ctChatDot'), t = $('ctChatState2'); if (!d || !t) return; var on = !!(e.detail && e.detail.online);
    d.classList.toggle('on', on); t.textContent = on ? 'Our team is online now. Start a live chat.' : 'Our team is offline right now. Leave a message and we will reply by email.';
  });
  /* when the chat is switched off or hidden by settings, the card has nothing to open: fall back to the form */
  setTimeout(function () { if (!window.PZGLiveChat) document.querySelectorAll('[data-lc-open]').forEach(function (b) { b.addEventListener('click', function () { var f = $('ctForm'); if (f) f.scrollIntoView({ behavior: 'smooth' }); }); }); }, 4000);

  /* sign in with the site's login popup (no page redirect) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-signin]'); if (!b) return; e.preventDefault();
    var go = function () { var n = window.PZGLoginNudge; if (n && (n.show || n.open)) (n.show || n.open).call(n); else location.assign('/auth/login'); };
    if (window.PZGLoginNudge) return go();
    var sc = document.createElement('script'); sc.src = 'https://cdn.photozonegraphy.com/js/login-nudge.js'; sc.onload = function () { setTimeout(go, 50); }; sc.onerror = function () { location.assign('/auth/login'); }; document.head.appendChild(sc);
  });

  /* identity switch (signed-in members may write from another email) */
  var swBtn = $('identitySwitchBtn'), altBox = $('identityAltFields'), idBlock = $('identityBlock'), asOther = $('submitAsOtherField'), altName = $('alt_full_name'), altEmail = $('alt_email');
  var own = $('uidOwn'), typed = $('uidTyped'), uidIn = $('member_uid'), usingAlt = false;
  if (swBtn) swBtn.addEventListener('click', function () {
    usingAlt = !usingAlt; altBox.style.display = usingAlt ? 'grid' : 'none'; asOther.value = usingAlt ? '1' : '0';
    swBtn.textContent = usingAlt ? 'Use my account details instead' : 'Use a different email'; if (idBlock) idBlock.classList.toggle('dim', usingAlt);
    if (usingAlt) { altName.setAttribute('required', ''); altEmail.setAttribute('required', ''); } else { altName.removeAttribute('required'); altEmail.removeAttribute('required'); }
    if (own && typed) { own.style.display = usingAlt ? 'none' : ''; typed.style.display = usingAlt ? '' : 'none'; if (uidIn) uidIn.disabled = !usingAlt; }   // the signed-in UID no longer applies
  });
  if (uidIn) uidIn.addEventListener('input', function () { var d = this.value.replace(/\D/g, '').slice(0, 16); this.value = d.replace(/(\d{4})(?=\d)/g, '$1 '); });

  /* topic / subtopic pickers */
  var topicSel = $('topic_select'), topicId = $('topic_id_field'), subSel = $('subtopic_select'), subId = $('subtopic_id_field'), lockMsg = $('subtopicLockMsg'), subj = $('subject'), msg = $('message');
  var cache = [], editedS = false, editedM = false, autoS = null, autoM = null;
  if (subj) subj.addEventListener('input', function () { editedS = true; }); if (msg) msg.addEventListener('input', function () { editedM = true; });
  function lock(text) { if (!subSel) return; subSel.disabled = true; subSel.classList.add('locked'); subSel.innerHTML = '<option value="">' + (text || 'Choose a topic first…') + '</option>'; subId.value = ''; if (lockMsg) lockMsg.classList.add('show'); }
  function unlock() { subSel.disabled = false; subSel.classList.remove('locked'); if (lockMsg) lockMsg.classList.remove('show'); }
  function clearAuto() {
    if (subj && autoS !== null && subj.value === autoS) { subj.value = ''; editedS = false; } if (msg && autoM !== null && msg.value === autoM) { msg.value = ''; editedM = false; } autoS = autoM = null;
  }
  var qh = $('quickHelp'), qhText = $('quickHelpText'), qhMore = $('quickHelpMore'), qhHc = $('quickHelpHc'), hints = CFG.topicFaqHints || {}, full = '', expanded = false, PREVIEW = 220;
  function paintHint() { if (expanded || full.length <= PREVIEW) { qhText.textContent = full; qhMore.style.display = 'none'; } else { qhText.textContent = full.slice(0, PREVIEW).trim() + '…'; qhMore.style.display = 'inline'; qhMore.textContent = 'Read more'; } }
  if (qhMore) qhMore.addEventListener('click', function () { expanded = !expanded; if (expanded) { qhText.textContent = full; qhMore.textContent = 'Show less'; } else paintHint(); });
  function showHint(id, name) {
    var h = hints[id]; if (!qh) return;
    if (h) { full = h; expanded = false; paintHint(); qhHc.href = '/help/?q=' + encodeURIComponent(name || ''); qh.style.display = 'block'; } else qh.style.display = 'none';
  }
  if (topicSel) topicSel.addEventListener('change', function () {
    var id = this.value; topicId.value = id; showHint(id, this.options[this.selectedIndex].text); clearAuto(); if (!id) { lock('Choose a topic first…'); return; }
    lock('Loading…');
    fetch(TOPICS_URL + '?list=subtopics&topic_id=' + encodeURIComponent(id)).then(function (r) { return r.json(); }).then(function (d) {
      cache = (d.ok && d.subtopics) ? d.subtopics : []; if (!cache.length) { lock('No subtopics for this topic'); return; }
      subSel.innerHTML = '<option value="">Choose a subtopic…</option>' + cache.map(function (s) { return '<option value="' + s.id + '">' + escHtml(s.name) + '</option>'; }).join(''); unlock();
    }).catch(function () { lock('Could not load. Try again'); });
  });
  if (subSel) subSel.addEventListener('change', function () {
    var id = this.value; subId.value = id; if (!id) { clearAuto(); return; }
    var s = cache.filter(function (x) { return String(x.id) === String(id); })[0]; if (!s) return;
    if (!editedS && s.subject_template) { subj.value = s.subject_template; autoS = s.subject_template; } if (!editedM && s.message_template) { msg.value = s.message_template; autoM = s.message_template; }
  });

  /* topic tiles: pick the topic in the form and jump to it */
  document.querySelectorAll('[data-topic]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!topicSel) return; topicSel.value = b.getAttribute('data-topic'); topicSel.dispatchEvent(new Event('change'));
      var f = $('ctForm'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { (subSel && !subSel.disabled ? subSel : topicSel).focus({ preventScroll: true }); }, 500);
    });
  });

  /* pictures (signed-in members): uploaded one by one, listed by name, sent as ids with the form.
     Pictures over the size limit (up to F.src MB) are shrunk in the browser first. */
  var F = CFG.files, fDrop = $('ctDrop'), fIn = $('ctFileIn'), fIds = $('ctFileIds'), fList2 = $('ctChips'), fMore = $('ctMore'), fList = [], fErr = null, fCountEl = null, fMsg = null;
  function fOk() { return fList.filter(function (x) { return x.st === 'ok'; }); }
  function fBusy() { return fList.some(function (x) { return x.st === 'up' || x.st === 'opt'; }); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function fSync() {
    fIds.value = fOk().map(function (x) { return x.id; }).join(',');
    fList2.innerHTML = fList.map(function (x) {
      var sub = x.st === 'opt' ? 'Making it smaller…' : x.st === 'up' ? 'Uploading ' + x.pct + '%' : x.st === 'err' ? escHtml(x.err) : size(x.size) + ' · ready';
      return '<li class="' + x.st + '" data-k="' + x.k + '"><div class="n"><b>' + escHtml(x.name) + '</b><small>' + sub + '</small></div><button type="button" class="rm" data-rm="' + x.k + '" aria-label="Remove ' + escHtml(x.name) + '">&times;</button>' + (x.st === 'up' ? '<span class="bar"><i style="width:' + x.pct + '%"></i></span>' : '') + '</li>';
    }).join('');
    fCountEl.textContent = fList.length ? fList.length + ' of ' + F.max + ' added' : ''; fMsg.textContent = fErr || ''; fMsg.hidden = !fErr;
  }
  function shrink(file, maxB) {
    return new Promise(function (res, rej) {
      var go = function (bmp) {
        var w = bmp.width, h = bmp.height; if (!w || !h || w * h > 4e8) return rej(new Error('This picture is too large to prepare in the browser.'));
        var type = file.type === 'image/png' || file.type === 'image/webp' ? 'image/webp' : 'image/jpeg', scale = Math.min(1, 8000 / Math.max(w, h), Math.sqrt(36e6 / (w * h))), q = .9, tries = 0, cv = document.createElement('canvas'), cx = cv.getContext('2d');
        (function step() {
          cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale)); if (type === 'image/jpeg') { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); } else cx.clearRect(0, 0, cv.width, cv.height);
          cx.drawImage(bmp, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (!b) return rej(new Error('This picture could not be prepared.'));
            if (b.size <= maxB * .97) { if (bmp.close) bmp.close(); return res({ blob: b, type: type }); }
            if (++tries > 14) return rej(new Error('This picture could not be made small enough.'));
            if (q > .62) q -= .1; else { scale *= .82; q = .82; } step();
          }, type, q);
        })();
      };
      if (window.createImageBitmap) createImageBitmap(file, { imageOrientation: 'from-image' }).then(go, function () { createImageBitmap(file).then(go, function () { rej(new Error('This picture could not be read.')); }); });
      else rej(new Error('Your browser cannot shrink large pictures. Please choose a smaller one.'));
    });
  }
  if (F && fDrop && fIn) {
    fCountEl = document.createElement('p'); fMsg = document.createElement('p'); fCountEl.className = 'ct-fcount'; fMsg.className = 'ct-ferr'; fMsg.hidden = true; fList2.after(fCountEl, fMsg);
    if (F.bar && fMore) { var tg = document.createElement('button'); tg.type = 'button'; tg.className = 'ct-link-btn'; tg.textContent = 'Need to send more?'; fMsg.after(tg); tg.addEventListener('click', function () { fMore.hidden = !fMore.hidden; }); }
    var fSend = function (f, it) {
      var fd = new FormData(); fd.append('file', f, f.name); fd.append('kind', 'form');
      var x = new XMLHttpRequest(); it.xhr = x; x.open('POST', '/livechat/upload.php'); x.setRequestHeader('X-PZG-Chat', '1'); x.withCredentials = true;
      x.upload.onprogress = function (e) { if (e.lengthComputable) { it.pct = Math.round(e.loaded / e.total * 100); var b = fList2.querySelector('[data-k="' + it.k + '"] .bar i'); if (b) b.style.width = it.pct + '%'; } };
      x.onload = function () {
        var d = null; try { d = JSON.parse(x.responseText); } catch (e) { }
        if (x.status >= 200 && x.status < 300 && d && d.ok) { it.st = 'ok'; it.id = d.file.id; if (d.left <= 0 && fMore) fMore.hidden = false; }
        else { it.st = 'err'; it.err = (d && d.error) || 'The picture could not be uploaded.'; fErr = it.err; }
        fSync();
      };
      x.onerror = function () { it.st = 'err'; it.err = 'The connection was lost. Please try again.'; fErr = it.err; fSync(); };
      x.send(fd);
    };
    var fAdd = function (list) {
      fErr = null; var src = F.src || 100;
      Array.prototype.forEach.call(list || [], function (f) {
        if (fList.length >= F.max) { fErr = 'You can add up to ' + F.max + ' pictures. For more, use the Cloud link below.'; if (fMore) fMore.hidden = false; return; }
        if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { fErr = 'Only JPG, PNG, WebP and GIF pictures can be added.'; return; }
        if (f.size > src * 1048576) { fErr = 'Each picture can be up to ' + src + ' MB. For bigger files, use the Cloud link below.'; if (fMore) fMore.hidden = false; return; }
        var it = { k: Math.random().toString(36).slice(2), name: f.name, size: f.size, st: 'up', pct: 0, id: 0, err: '' }; fList.push(it);
        if (f.size <= F.mb * 1048576) { fSend(f, it); return; }
        if (f.type === 'image/gif') { it.st = 'err'; it.err = 'GIF pictures can be up to ' + F.mb + ' MB.'; fErr = it.err; return; }
        it.st = 'opt';
        shrink(f, F.mb * 1048576).then(function (r) { if (fList.indexOf(it) < 0) return; it.name = f.name.replace(/\.[^.]+$/, '') + (r.type === 'image/webp' ? '.webp' : '.jpg'); it.size = r.blob.size; it.st = 'up'; fSend(new File([r.blob], it.name, { type: r.type }), it); fSync(); })
          .catch(function (e) { it.st = 'err'; it.err = e.message; fErr = e.message; fSync(); });
      });
      fSync();
    };
    fDrop.addEventListener('click', function () { fIn.click(); });
    fDrop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fIn.click(); } });
    fIn.addEventListener('change', function () { fAdd(fIn.files); fIn.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { fDrop.addEventListener(ev, function (e) { e.preventDefault(); fDrop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { fDrop.addEventListener(ev, function (e) { e.preventDefault(); fDrop.classList.remove('over'); if (ev === 'drop') fAdd(e.dataTransfer.files); }); });
    fList2.addEventListener('click', function (e) { var r = e.target.closest('[data-rm]'); if (!r) return; var it = fList.filter(function (x) { return x.k === r.getAttribute('data-rm'); })[0]; if (!it) return; if (it.xhr && it.st === 'up') it.xhr.abort(); fList = fList.filter(function (x) { return x !== it; }); fErr = null; fSync(); });
    var msgBox = $('message'); if (msgBox) msgBox.addEventListener('paste', function (e) { var fs = (e.clipboardData && e.clipboardData.files) || []; var im = Array.prototype.filter.call(fs, function (f) { return /^image\//.test(f.type); }); if (im.length) { e.preventDefault(); fAdd(im); } });
  }

  /* validation before submit */
  var form = $('cForm');
  if (form) form.addEventListener('submit', function (e) {
    var name = '', email = '';
    if (!CFG.isLoggedIn) { name = (this.full_name.value || '').trim(); email = (this.email.value || '').trim(); } else if (usingAlt) { name = (altName.value || '').trim(); email = (altEmail.value || '').trim(); } else { name = 'ok'; email = 'ok@ok.com'; }
    if (typeof fBusy === 'function' && fBusy()) { e.preventDefault(); var tb = $('toast'); $('toastText').textContent = 'Please wait until your pictures have finished uploading.'; tb.classList.add('err', 'show'); setTimeout(function () { tb.classList.remove('show'); }, 3500); return; }
    var ok = name && email && this.message.value.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!ok) { e.preventDefault(); var t = $('toast'); $('toastText').textContent = 'Please fill in all required fields correctly.'; t.classList.add('err', 'show'); setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.classList.remove('err'); }, 400); }, 3500); return; }
    var b = $('submitBtn'); b.disabled = true; b.querySelector('span').textContent = 'Sending…';
  });
})();