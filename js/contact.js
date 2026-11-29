/* contact.js (v8): form behaviour, live chat status, PhotoZone AI shortcuts. The help-topics browser was removed; the Help Center has its own pages. */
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
    var s = $('ctChatState'); if (!s) return; var on = !!(e.detail && e.detail.online);
    s.classList.toggle('on', on); s.querySelector('span').textContent = on ? 'We are online' : 'Offline. Leave a message';
  });
  /* when the chat is switched off or hidden by settings, the card has nothing to open: fall back to the form */
  setTimeout(function () { if (!window.PZGLiveChat) document.querySelectorAll('[data-lc-open]').forEach(function (b) { b.addEventListener('click', function () { var f = $('ctForm'); if (f) f.scrollIntoView({ behavior: 'smooth' }); }); }); }, 4000);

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

  /* validation before submit */
  var form = $('cForm');
  if (form) form.addEventListener('submit', function (e) {
    var name = '', email = '';
    if (!CFG.isLoggedIn) { name = (this.full_name.value || '').trim(); email = (this.email.value || '').trim(); } else if (usingAlt) { name = (altName.value || '').trim(); email = (altEmail.value || '').trim(); } else { name = 'ok'; email = 'ok@ok.com'; }
    var ok = name && email && this.message.value.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!ok) { e.preventDefault(); var t = $('toast'); $('toastText').textContent = 'Please fill in all required fields correctly.'; t.classList.add('err', 'show'); setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.classList.remove('err'); }, 400); }, 3500); return; }
    var b = $('submitBtn'); b.disabled = true; b.querySelector('span').textContent = 'Sending…';
  });
})();