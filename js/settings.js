/* PhotoZone Graphy - Settings page script
   Endpoints used (all root-relative, extension-free):
   /update_profile /update_social_privacy /update_theme /update_avatar /update_badge_display
   /update_profile_settings /update_certificate_order /get_archived_images /update_archive_status
   /change_password /public_email /data_export /auth/passkey/{list,rename,delete}.php            */
(function () {
  'use strict';

  var CFG = window.CFG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function h(tag, attrs) {
    var el = document.createElement(tag);
    for (var k in (attrs || {})) {
      var v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(c));
    }
    return el;
  }

  /* ---------------------------------------------------------------- toast */
  function toast(msg, type, dur) {
    var box = $('#toastStack');
    if (!box) return;
    var t = h('div', { class: 'toast ' + (type || 'info') }, h('span', { class: 'toast-dot' }), h('span', { text: msg }));
    box.append(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 320); }, dur || 3400);
  }

  /* -------------------------------------------------------------- network */
  function postJSON(url, body) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.assign({ csrf_token: CFG.csrf }, body || {}))
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (d) {
        if (!d) throw new Error('Unexpected response (' + res.status + ')');
        return d;
      });
    });
  }

  /* --------------------------------------------------------------- modals */
  var openStack = [];
  function lockScroll() { document.documentElement.style.overflow = openStack.length ? 'hidden' : ''; }
  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m._prev = document.activeElement;
    m.classList.add('open');
    if (openStack.indexOf(m) < 0) openStack.push(m);
    lockScroll();
    var f = $('[autofocus]', m) || $('input:not([type=hidden]):not([type=file])', m);
    if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 80);
  }
  function closeModal(ref) {
    var m = typeof ref === 'string' ? document.getElementById(ref) : ref;
    if (!m || !m.classList.contains('open')) return;
    m.classList.remove('open');
    var i = openStack.indexOf(m);
    if (i > -1) openStack.splice(i, 1);
    lockScroll();
    var cb = m._onclose; m._onclose = null;
    if (cb) cb();
    if (m._prev && m._prev.focus) { try { m._prev.focus({ preventScroll: true }); } catch (e) { } }
  }
  window.__pzsModal = { open: openModal, close: closeModal };   // used by settings_services.js (backup folder picker and run list)
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains('modal') && t.dataset.static !== '1') { closeModal(t); return; }
    var c = t.closest ? t.closest('[data-close]') : null;
    if (c) closeModal(c.closest('.modal'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openStack.length) closeModal(openStack[openStack.length - 1]);
  });

  function dialog(o) {
    return new Promise(function (resolve) {
      var m = $('#dialog'), ok = $('#dlgOk'), no = $('#dlgCancel'), inp = $('#dlgInput');
      $('#dlgTitle').textContent = o.title || '';
      $('#dlgText').textContent = o.text || '';
      $('#dlgInputWrap').hidden = !o.input;
      if (o.input) { $('#dlgInputLabel').textContent = o.input.label || ''; inp.value = o.input.value || ''; inp.maxLength = o.input.max || 100; }
      ok.textContent = o.confirm || 'Confirm';
      ok.className = 'btn ' + (o.danger ? 'btn-danger' : 'btn-primary');
      function done(v) { m._onclose = null; ok.onclick = no.onclick = null; closeModal(m); resolve(v); }
      ok.onclick = function () { done(o.input ? inp.value.trim() : true); };
      no.onclick = function () { done(null); };
      m._onclose = function () { ok.onclick = no.onclick = null; resolve(null); };
      openModal('dialog');
    });
  }

  /* ------------------------------------------------------------- sections */
  var archiveLoaded = false, notifMounted = false;

  function showSection(name, push) {
    if (!$('.st-panel[data-panel="' + name + '"]')) name = 'profile';
    $$('.settings-nav-item').forEach(function (b) {
      var on = b.dataset.section === name;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      if (on && b.scrollIntoView && getComputedStyle($('.st-nav')).flexDirection === 'row') {
        try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { }
      }
    });
    $$('.st-panel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === name); });
    if (push !== false) {
      var u = new URL(location.href);
      u.searchParams.delete('section');
      u.pathname = '/user/settings/' + name;   // the address people share: /user/settings/contact
      history.replaceState({}, '', u);
      var head = $('.st-head');
      if (head && window.scrollY > 140) head.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (name === 'profile') updateBio();
    if (name === 'archive' && !archiveLoaded) loadArchive();
    if (name === 'notifications') mountNotifications();
  }

  function mountNotifications() {
    if (notifMounted || !window.PZGNotifUI) return;
    var root = $('#pznPrefs');
    if (!root) return;
    notifMounted = true;
    window.PZGNotifUI.mountPrefs(root);
  }

  /* ---------------------------------------------------------------- dirty */
  var dirty = false;
  function setDirty(v) { dirty = v; $('#saveBar').classList.toggle('show', v); }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ------------------------------------------------------------------ bio */
  function updateBio() {
    var i = $('#bioInput'), c = $('#bioCounter');
    if (!i || !c) return;
    var n = i.value.length;
    c.textContent = n + ' / 700';
    c.classList.toggle('over', n >= 700);
    c.classList.toggle('warn', n >= 620 && n < 700);
  }

  /* ----------------------------------------------------------------- tags */
  var specs = [];
  try { specs = JSON.parse($('#specsInput').value || '[]'); } catch (e) { specs = []; }
  function updateSpecCount() { var el = $('#specCount'); if (el) el.textContent = specs.length ? specs.length + ' selected' : ''; }
  function filterSpecs(q) {
    q = q.trim().toLowerCase();
    var any = false;
    $$('#specGrid .chip').forEach(function (c) {
      var m = !q || (c.dataset.tagName || '').indexOf(q) > -1;
      c.classList.toggle('hidden-by-search', !m);
      if (m) any = true;
    });
    $('#specEmptyMsg').hidden = any;
  }

  /* ---------------------------------------------------------------- links */
  function linkState() {
    var p = $('#fPortfolio'), hasAny = !!(p && p.value.trim()), hasPublic = hasAny;
    $$('.soc-row').forEach(function (r) {
      if (!$('.soc-input', r).value.trim()) return;
      hasAny = true;
      var cb = $('.soc-pub-input', r);
      if (!cb || cb.checked) hasPublic = true;
    });
    return { hasAny: hasAny, hasPublic: hasPublic };
  }
  function validateLinks() {
    var s = linkState(), ok = !s.hasAny || s.hasPublic;
    $('#linksError').hidden = ok;
    return ok;
  }
  function setSocialMode(row, mode) {
    if (row.dataset.mode === mode) return;
    var key = row.dataset.key, input = $('.soc-input', row), field = $('.soc-field', row);
    row.dataset.mode = mode;
    $('#socialMode-' + key).value = mode;
    $$('.seg button', row).forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    input.value = '';
    row.classList.remove('has-value');
    if (mode === 'link') { input.type = 'url'; input.placeholder = 'https://...'; field.classList.remove('has-at'); }
    else { input.type = 'text'; input.placeholder = 'username'; field.classList.add('has-at'); }
    input.focus();
    setDirty(true); validateLinks();
  }
  var privTimer = null;
  function saveSocialPrivacy() {
    var fd = new FormData();
    fd.set('csrf_token', CFG.csrf);
    $$('.soc-row[data-saved="1"]').forEach(function (r) {
      var cb = $('.soc-pub-input', r);
      if (cb && cb.checked) fd.append('public[' + r.dataset.key + ']', '1');
    });
    fetch('/update_social_privacy', { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r.success) toast(r.error || 'Could not save that setting.', 'error'); })
      .catch(function (e) { toast('Could not save: ' + e.message, 'error'); });
  }

  /* -------------------------------------------------------- save profile */
  function saveProfile() {
    if (!validateLinks()) { toast('Keep at least one link public.', 'error'); return; }
    var fd = new FormData($('#editForm'));
    fd.set('specialization_tags', JSON.stringify(specs));
    var newUser = fd.get('username');
    var btns = $$('[data-save-profile]'), orig = btns.map(function (b) { return b.textContent; });
    btns.forEach(function (b) { b.textContent = 'Saving...'; b.disabled = true; });
    function restore() { btns.forEach(function (b, i) { b.textContent = orig[i]; b.disabled = false; }); }
    fetch('/update_profile', { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r.success) {
          toast(r.message || 'Changes saved', 'success');
          setDirty(false);
          if (newUser !== CFG.username) { setTimeout(function () { location.reload(); }, 900); return; }
          $$('.soc-row').forEach(function (row) {
            var has = !!$('.soc-input', row).value.trim();
            row.dataset.saved = has ? '1' : '0';
            row.classList.toggle('has-value', has);
          });
        } else toast(r.error || 'Could not save.', 'error');
        restore();
      })
      .catch(function (e) { toast('Could not save: ' + e.message, 'error'); restore(); });
  }

  /* -------------------------------------------------------- avatar / crop */
  var MAX_BYTES = 30 * 1024 * 1024, OK_EXT = ['png', 'jpg', 'jpeg', 'heic', 'heif'];
  var cropper = null, cropCb = null, uploading = false;

  function allowedImage(f) {
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    return OK_EXT.indexOf(ext) > -1 || /^image\/(png|jpe?g|heic|heif)$/i.test(f.type || '');
  }
  function openCrop(url, ratio, cb) {
    if (cropper) { cropper.destroy(); cropper = null; }
    cropCb = cb;
    var img = $('#cropImg');
    var modal = $('#cropModal');
    modal._onclose = function () { if (cropper) { cropper.destroy(); cropper = null; } cropCb = null; };
    openModal('cropModal');
    img.onload = function () {
      setTimeout(function () {
        if (cropper) cropper.destroy();
        cropper = new Cropper(img, { aspectRatio: ratio, viewMode: 1, dragMode: 'move', autoCropArea: .95, responsive: true, checkCrossOrigin: false, background: false });
      }, 80);
    };
    img.src = url;
  }
  function canvasToWebP(canvas, maxBytes) {
    var q = .92, guard = 0;
    function enc() { return new Promise(function (r) { canvas.toBlob(r, 'image/webp', q); }); }
    function loop(blob) {
      if (blob.size > maxBytes && guard++ < 14 && q > .5) { q = Math.max(.5, q - .08); return enc().then(loop); }
      return blob;
    }
    return enc().then(loop);
  }
  function handleAvatar(input) {
    var file = input.files[0];
    if (!file) return;
    if (!allowedImage(file)) { toast('Choose a JPG, PNG or HEIC image.', 'error'); input.value = ''; return; }
    if (file.size > MAX_BYTES) { toast('That file is over 30 MB.', 'error'); input.value = ''; return; }
    var url = URL.createObjectURL(file);
    input.value = '';
    openCrop(url, 1, function (canvas) {
      URL.revokeObjectURL(url);
      if (uploading) return;
      uploading = true;
      var st = $('#uploadStatus'), prev = $('#avatarPreview');
      st.hidden = false; st.textContent = 'Uploading...';
      var img = $('img', prev);
      if (!img) { prev.textContent = ''; img = h('img', { alt: '', id: 'avatarImg' }); prev.append(img); }
      img.src = canvas.toDataURL('image/webp', .85);
      canvasToWebP(canvas, 1024 * 1024).then(function (blob) {
        var fd = new FormData();
        fd.append('file', blob, 'avatar.webp'); fd.append('type', 'profile');
        fd.append('key', CFG.avatarFolder + '/' + CFG.username + '_picture_' + CFG.avatarSuffix + '.webp');
        return fetch('https://img.photozonegraphy.com/', { method: 'POST', body: fd });
      }).then(function (res) {
        if (!res.ok) throw new Error('upload failed (' + res.status + ')');
        return res.json();
      }).then(function (r) {
        if (!r.url) throw new Error('no URL returned');
        var versioned = r.url + '?v=' + Date.now();
        st.textContent = 'Saving...';
        return postJSON('/update_avatar', { avatar_url: versioned }).then(function (s) {
          if (!s.success) throw new Error(s.error || 'Could not save the picture');
          $('#avatarUrl').value = versioned;
          img.src = versioned;
          toast('Profile picture updated', 'success');
        });
      }).catch(function (e) { toast('Upload failed: ' + e.message, 'error'); })
        .then(function () { st.hidden = true; uploading = false; });
    });
  }

  /* ---------------------------------------------------------------- theme */
  function selectTheme(card) {
    var prev = $('#themeGrid .theme-card.selected');
    $$('#themeGrid .theme-card').forEach(function (c) { c.classList.remove('selected'); c.setAttribute('aria-pressed', 'false'); });
    card.classList.add('selected'); card.setAttribute('aria-pressed', 'true');
    postJSON('/update_theme', { theme: card.dataset.theme }).then(function (r) {
      if (r.success) toast('Theme applied', 'success');
      else throw new Error(r.error || 'Could not apply theme');
    }).catch(function (e) {
      toast(e.message, 'error');
      card.classList.remove('selected'); card.setAttribute('aria-pressed', 'false');
      if (prev) { prev.classList.add('selected'); prev.setAttribute('aria-pressed', 'true'); }
    });
  }

  /* -------------------------------------------------------- privacy toggles */
  function saveSetting(el) {
    var body = {}; body[el.dataset.setting] = el.checked ? 1 : 0;
    postJSON('/update_profile_settings', body).then(function (r) {
      if (!r.success) throw new Error(r.error || 'Could not save that setting.');
    }).catch(function (e) { toast(e.message, 'error'); el.checked = !el.checked; });
  }
  window.addEventListener('pzg:location-nudge', function (e) {
    var d = e.detail || {};
    if (d.action === 'saved' && d.city) {
      $('#locCity').textContent = d.city;
      $('#locDesc').textContent = 'Set by you.';
    }
  });

  /* --------------------------------------------------------------- badges */
  var MAX_BADGES = 5;
  function badgeCount() { var el = $('#badgeSelectionCount'); if (el) el.textContent = $$('.badge-item.active').length + ' of ' + MAX_BADGES; }

  /* ---------------------------------------------------- certificate order */
  var dragEl = null;
  function certAfter(container, y) {
    var items = $$('.cert-item:not(.dragging)', container), best = { offset: -Infinity, el: null };
    items.forEach(function (c) {
      var b = c.getBoundingClientRect(), off = y - b.top - b.height / 2;
      if (off < 0 && off > best.offset) best = { offset: off, el: c };
    });
    return best.el;
  }
  function initCertOrder() {
    var list = $('#certOrderList');
    if (!list) return;
    list.addEventListener('dragstart', function (e) { var it = e.target.closest('.cert-item'); if (!it) return; dragEl = it; it.classList.add('dragging'); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; });
    list.addEventListener('dragend', function () { if (dragEl) dragEl.classList.remove('dragging'); dragEl = null; });
    list.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (!dragEl) return;
      var after = certAfter(list, e.clientY);
      if (after == null) list.appendChild(dragEl); else list.insertBefore(dragEl, after);
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.icon-btn[data-dir]');
      if (!b) return;
      var it = b.closest('.cert-item');
      if (b.dataset.dir === 'up' && it.previousElementSibling) list.insertBefore(it, it.previousElementSibling);
      if (b.dataset.dir === 'down' && it.nextElementSibling) list.insertBefore(it.nextElementSibling, it);
    });
  }

  /* -------------------------------------------------------------- archive */
  var archiveOffset = 0;
  function loadArchive() {
    archiveLoaded = true;
    fetch('/get_archived_images?offset=' + archiveOffset, { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success) throw new Error();
        var grid = $('#archiveGrid');
        if (archiveOffset === 0 && !d.images.length) { $('#archiveEmptyState').hidden = false; return; }
        d.images.forEach(function (img) {
          grid.append(h('div', { class: 'archive-item' },
            h('img', { src: img.image_url, alt: img.title || '', loading: 'lazy' }),
            h('div', { class: 'archive-info' },
              h('div', { class: 'archive-title', text: img.title || 'Untitled' }),
              h('button', { type: 'button', class: 'btn btn-sm', text: 'Unarchive', onclick: function (e) { unarchive(img.id, e.currentTarget); } }))));
        });
        archiveOffset += d.images.length;
        $('#archiveLoadMoreWrap').hidden = !d.has_more;
      })
      .catch(function () { toast('Could not load archived photos.', 'error'); });
  }
  function unarchive(id, btn) {
    btn.disabled = true;
    postJSON('/update_archive_status', { image_id: id, archived: false }).then(function (r) {
      if (!r.success) throw new Error(r.error || 'Could not unarchive.');
      btn.closest('.archive-item').remove();
      toast('Photo restored to your profile', 'success');
      if (!$('#archiveGrid').children.length) $('#archiveEmptyState').hidden = false;
    }).catch(function (e) { btn.disabled = false; toast(e.message, 'error'); });
  }

  /* ------------------------------------------------------------- password */
  function strength(v) {
    var s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 12) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
    return v ? Math.max(1, s) : 0;
  }
  function pwError(msg) { var e = $('#pwError'); e.textContent = msg || ''; e.hidden = !msg; }
  function submitPassword(ev) {
    ev.preventDefault();
    var cur = $('#pwCur').value, nw = $('#pwNew').value, cf = $('#pwConf').value;
    if (nw.length < 8) return pwError('Use at least 8 characters.');
    if (nw !== cf) return pwError('The new passwords do not match.');
    if (nw === cur) return pwError('Choose a password different from the current one.');
    pwError('');
    var btn = $('#pwSubmit'); btn.disabled = true; btn.textContent = 'Updating...';
    postJSON('/change_password', { current_password: cur, new_password: nw }).then(function (r) {
      if (!r.success) throw new Error(r.error || 'Could not change the password.');
      closeModal('pwModal'); $('#pwForm').reset(); $('#pwMeter').dataset.s = 0; $('#pwStrength').textContent = '';
      toast('Password changed', 'success');
    }).catch(function (e) { pwError(e.message); })
      .then(function () { btn.disabled = false; btn.textContent = 'Update password'; });
  }

  /* --------------------------------------------------------- public email */
  var peTimer = null, peEmail = '';
  function peErr(n, msg) { var e = $('#peError' + n); e.textContent = msg || ''; e.hidden = !msg; }
  function peStep(n) { $('#peStep1').hidden = n !== 1; $('#peStep2').hidden = n !== 2; }
  function peCooldown(sec) {
    var b = $('#peResend'); clearInterval(peTimer); b.disabled = true;
    (function tick() {
      if (sec <= 0) { b.disabled = false; b.textContent = 'Send a new code'; return; }
      b.textContent = 'Send a new code in ' + sec + 's'; sec--; peTimer = setTimeout(tick, 1000);
    })();
  }
  function peSend(isResend) {
    var email = isResend ? peEmail : $('#peEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return peErr(1, 'Enter a valid email address.');
    peErr(1, ''); peErr(2, '');
    var btn = $('#peSend'); btn.disabled = true; btn.textContent = 'Sending...';
    postJSON('/public_email', { action: 'send', email: email }).then(function (r) {
      if (r.success && r.verified) { CFG.publicEmail = r.email; renderPublicEmail(); closeModal('pubEmailModal'); toast('Public email saved', 'success'); return; }
      if (!r.success) { if (isResend) peErr(2, r.error); else peErr(1, r.error); if (r.wait && isResend) peCooldown(r.wait); return; }
      peEmail = email; $('#peSentTo').textContent = email; $('#peCode').value = ''; peStep(2); peCooldown(r.wait || 60);
      setTimeout(function () { $('#peCode').focus(); }, 60);
    }).catch(function (e) { (isResend ? peErr(2, e.message) : peErr(1, e.message)); })
      .then(function () { btn.disabled = false; btn.textContent = 'Continue'; });
  }
  function peVerify() {
    var code = $('#peCode').value.replace(/\D/g, '');
    if (code.length !== 6) return peErr(2, 'Enter the 6-digit code.');
    peErr(2, '');
    var btn = $('#peVerify'); btn.disabled = true; btn.textContent = 'Verifying...';
    postJSON('/public_email', { action: 'verify', code: code }).then(function (r) {
      if (!r.success) return peErr(2, r.error);
      CFG.publicEmail = r.email; renderPublicEmail(); closeModal('pubEmailModal'); toast('Public email confirmed', 'success');
    }).catch(function (e) { peErr(2, e.message); })
      .then(function () { btn.disabled = false; btn.textContent = 'Verify'; });
  }
  function renderPublicEmail() {
    var has = !!CFG.publicEmail;
    $('#pubEmailValue').textContent = has ? CFG.publicEmail : 'None';
    $('#pubEmailBadge').hidden = !has;
    $('#pubEmailRemove').hidden = !has;
    $('#pubEmailOpen').textContent = has ? 'Change' : 'Add public email';
  }
  function removePublicEmail() {
    dialog({ title: 'Remove public email?', text: 'It will no longer appear on your profile or certificates.', confirm: 'Remove', danger: true }).then(function (ok) {
      if (!ok) return;
      postJSON('/public_email', { action: 'remove' }).then(function (r) {
        if (!r.success) throw new Error(r.error || 'Could not remove it.');
        CFG.publicEmail = ''; renderPublicEmail(); toast('Public email removed', 'success');
      }).catch(function (e) { toast(e.message, 'error'); });
    });
  }

  /* ----------------------------------------------------------- data export */
  function quotaText() {
    if (!CFG.hasPassword) return '';
    if (CFG.exportLeft > 0) return CFG.exportLeft + ' of ' + CFG.exportLimit + ' downloads left this week.';
    var d = new Date(Date.now() + CFG.exportNextSecs * 1000);
    return 'No downloads left. Available again ' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + '.';
  }
  var exFmt = 'csv';
  var EX_HINTS = { csv: 'One CSV per table. Best for spreadsheets.', pdf: 'Every table in a single document. Best for reading and printing.' };
  function exErr(msg) { var e = $('#exError'); e.textContent = msg || ''; e.hidden = !msg; }
  function submitExport(ev) {
    ev.preventDefault();
    var pw = $('#exPw').value;
    if (!pw) return exErr('Enter your password.');
    exErr('');
    var btn = $('#exSubmit'); btn.disabled = true; btn.textContent = 'Preparing...';
    var fd = new FormData(); fd.set('csrf_token', CFG.csrf); fd.set('password', pw); fd.set('format', exFmt);
    fetch('/data_export', { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (res) {
      var ct = res.headers.get('Content-Type') || '';
      if (ct.indexOf('application/json') > -1) {
        return res.json().then(function (j) {
          if (j.retryIn) { CFG.exportLeft = 0; CFG.exportNextSecs = j.retryIn; refreshQuota(); }
          throw new Error(j.error || 'Could not prepare the download.');
        });
      }
      if (!res.ok) throw new Error('Download failed (' + res.status + ').');
      var cd = res.headers.get('Content-Disposition') || '', m = /filename="?([^";]+)"?/i.exec(cd);
      return res.blob().then(function (blob) {
        var a = h('a', { href: URL.createObjectURL(blob), download: m ? m[1] : 'photozone-data.' + (exFmt === 'pdf' ? 'pdf' : 'zip') });
        document.body.append(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        CFG.exportLeft = Math.max(0, CFG.exportLeft - 1);
        if (CFG.exportLeft === 0) CFG.exportNextSecs = 7 * 86400;
        refreshQuota(); $('#exportForm').reset(); closeModal('exportModal'); toast('Your download has started', 'success');
      });
    }).catch(function (e) { exErr(e.message); })
      .then(function () { btn.disabled = false; btn.textContent = 'Download'; });
  }
  function refreshQuota() {
    $('#exportQuota').textContent = quotaText();
    var b = $('#openExport'); if (b) b.disabled = !CFG.hasPassword || CFG.exportLeft < 1;
  }

  /* -------------------------------------------------------------- passkeys */
  var pkCsrf = CFG.csrf;
  function pkStatus(msg, bad) {
    var s = $('#passkeyStatus'); if (!s) return;
    s.hidden = !msg; s.textContent = msg || ''; s.className = 'status-line' + (bad ? ' err' : '');
  }
  function fmtDate(v) {
    if (!v) return 'Never';
    var d = new Date(String(v).replace(' ', 'T'));
    return isNaN(d.getTime()) ? v : d.toLocaleString();
  }
  function renderPasskeys(list) {
    var box = $('#passkeyList'); if (!box) return;
    box.textContent = '';
    if (!Array.isArray(list) || !list.length) { box.append(h('div', { class: 'plist-empty', text: 'No passkeys yet.' })); return; }
    list.forEach(function (p) {
      var sync = p.backedUp ? 'Synced' : (p.backupEligible ? 'Can sync' : 'This device only');
      box.append(h('div', { class: 'pk' },
        h('div', {},
          h('div', { class: 'pk-name', text: p.name }),
          h('div', { class: 'pk-meta', text: 'Added ' + fmtDate(p.createdAt) + '. Last used ' + fmtDate(p.lastUsedAt) + '. ' + sync + '.' })),
        h('div', { class: 'pk-actions' },
          h('button', { type: 'button', class: 'btn btn-sm', text: 'Rename', onclick: function () { renamePasskey(p); } }),
          h('button', { type: 'button', class: 'btn btn-sm btn-danger-outline', text: 'Remove', onclick: function () { removePasskey(Number(p.id), p.name); } }))));
    });
  }
  function loadPasskeys() {
    return fetch('/auth/passkey/list.php', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().then(function (d) { return { r: r, d: d }; }); })
      .then(function (x) {
        if (!x.r.ok || !x.d || x.d.success !== true) throw new Error((x.d && x.d.error) || 'Could not load passkeys.');
        renderPasskeys(x.d.passkeys);
      })
      .catch(function (e) { $('#passkeyList').textContent = ''; pkStatus(e.message, true); });
  }
  function pkCall(url, body) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: pkCsrf }, body)) })
      .then(function (r) { return r.json().then(function (d) { return { r: r, d: d }; }); });
  }
  function renamePasskey(p) {
    dialog({ title: 'Rename passkey', confirm: 'Save', input: { label: 'Name', value: p.name, max: 60 } }).then(function (name) {
      if (name === null) return;
      if (!name) return pkStatus('Enter a passkey name.', true);
      pkStatus('');
      pkCall('/auth/passkey/rename.php', { passkey_id: Number(p.id), name: name }).then(function (x) {
        if (!x.r.ok || !x.d || x.d.success !== true) throw new Error((x.d && x.d.error) || 'Could not rename passkey.');
        toast('Passkey renamed', 'success'); return loadPasskeys();
      }).catch(function (e) { pkStatus(e.message, true); });
    });
  }
  function deletePasskey(id) {
    return pkCall('/auth/passkey/delete.php', { passkey_id: id }).then(function (x) {
      if (x.r.status === 403 && x.d && x.d.reauthRequired) { location.href = x.d.reauthUrl || '/auth/passkey/reauth.php'; return; }
      if (!x.r.ok || !x.d || x.d.success !== true) throw new Error((x.d && x.d.error) || 'Could not remove passkey.');
      if (x.d.csrf_token) pkCsrf = x.d.csrf_token;
      toast('Passkey removed', 'success'); return loadPasskeys();
    });
  }
  function removePasskey(id, name) {
    dialog({ title: 'Remove passkey?', text: '"' + name + '" will no longer sign you in.', confirm: 'Remove', danger: true }).then(function (ok) {
      if (!ok) return;
      pkStatus('');
      deletePasskey(id).catch(function (e) { pkStatus(e.message, true); });
    });
  }
  function resumePasskeyDelete() {
    var params = new URLSearchParams(location.search), pending = Number(params.get('passkey_delete'));
    if (!Number.isInteger(pending) || pending < 1) return;
    params.delete('passkey_delete');
    var q = params.toString();
    history.replaceState({}, document.title, location.pathname + (q ? '?' + q : '') + location.hash);
    deletePasskey(pending).catch(function (e) { pkStatus(e.message, true); });
  }

  /* ------------------------------------------------------- sign-in activity */
  function fmtTime(v) {
    if (!v) return 'Unknown time';
    var d = new Date(String(v).replace(' ', 'T') + 'Z');
    return isNaN(d.getTime()) ? v : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function fetchHistory(mode, offset) {
    return fetch('/login_history?mode=' + mode + '&offset=' + offset, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) { if (!d || !d.success) throw new Error((d && d.error) || 'Could not load sign-in activity.'); return d; });
  }
  var devOffset = 0, hisOffset = 0, hisLoaded = false;
  function place(e) { return [e.city, e.country].filter(Boolean).join(', ') || 'Unknown location'; }
  function deviceRow(d) {
    var last = d.last || {};
    var where = [place(last), last.ip, last.method].filter(Boolean).join(' / ');
    return h('div', { class: 'row row-btn signin dev' },
      h('div', { class: 'row-text' },
        h('div', { class: 'row-title sm' }, d.label, d.current ? h('span', { class: 'pill ok', text: 'This device' }) : null),
        h('div', { class: 'row-desc', text: 'Last sign-in ' + fmtTime(last.time) + (where ? ' / ' + where : '') }),
        h('div', { class: 'row-desc', text: 'First signed in ' + fmtTime(d.first && d.first.time) + (d.count > 1 ? ' / ' + d.count + ' sign-ins' : '') })),
      d.current ? null : h('div', { class: 'row-actions' }, notMeBtn(last.id, d.label, 'device')));
  }
  /* This wasn't me, on one device or one sign-in. The server decides how strict to be from the age and use of that sign-in. */
  function notMeBtn(loginId, label, kind) {
    var b = h('button', { type: 'button', class: 'btn btn-sm btn-danger-outline', text: "This wasn't me" });
    b.addEventListener('click', function () {
      if (!loginId) { toast('This old entry cannot be reported. Change your password to be safe.', 'error'); return; }
      dialog({
        title: "This wasn't me",
        text: (kind === 'device' ? 'Tell us about "' + label + '". ' : 'Tell us about this sign-in on "' + label + '". ')
          + 'We send our team every detail we have, even for an old entry. If it is recent or still signed in, we also sign out all your devices and ask for a new password. If it is old and unused, we only remove that device and you stay signed in.',
        confirm: 'Send report', danger: true
      }).then(function (ok) {
        if (!ok) return;
        b.disabled = true; b.textContent = 'Sending...';
        postJSON('/auth/not-me.php', { login_id: loginId }).then(function (d) {
          if (!d.success) throw new Error(d.error || 'Could not send the report.');
          if (d.mode === 'strict') { location.href = d.redirect || '/auth/forgot-password'; return; }
          b.textContent = 'Reported'; toast(d.message || 'Reported. Thank you.', 'success');
        }).catch(function (e) { toast(e.message, 'error'); b.disabled = false; b.textContent = "This wasn't me"; });
      });
    });
    return b;
  }
  function loadDevices() {
    var box = $('#deviceList'), more = $('#deviceMore');
    more.disabled = true;
    fetchHistory('devices', devOffset).then(function (d) {
      if (devOffset === 0) box.textContent = '';
      if (devOffset === 0 && !d.items.length) box.append(h('div', { class: 'plist-empty', text: 'No sign-ins recorded yet.' }));
      d.items.forEach(function (it) { box.append(deviceRow(it)); });
      devOffset = d.next_offset;
      $('#deviceMoreWrap').hidden = !d.has_more;
    }).catch(function (e) { if (devOffset === 0) { box.textContent = ''; box.append(h('div', { class: 'plist-empty', text: e.message })); } else toast(e.message, 'error'); })
      .then(function () { more.disabled = false; });
  }
  function historyRow(it) {
    var last = it.last || {};
    var where = [place(last), last.ip, last.method].filter(Boolean).join(' / ');
    return h('div', { class: 'row row-btn' },
      h('div', { class: 'row-text' }, h('div', { class: 'row-title sm', text: it.label }), h('div', { class: 'row-desc', text: where })),
      h('time', { class: 'history-time', text: fmtTime(last.time) }),
      h('div', { class: 'row-actions' }, notMeBtn(last.id, it.label, 'signin')));
  }
  function loadHistory() {
    var box = $('#historyList'), more = $('#historyMore');
    more.disabled = true; more.textContent = 'Loading...';
    fetchHistory('full', hisOffset).then(function (d) {
      hisLoaded = true;
      if (hisOffset === 0 && !d.items.length) box.append(h('div', { class: 'plist-empty', text: 'No sign-ins recorded yet.' }));
      d.items.forEach(function (it) { box.append(historyRow(it)); });
      hisOffset = d.next_offset;
      $('#historyMoreWrap').hidden = !d.has_more;
    }).catch(function (e) { toast(e.message, 'error'); })
      .then(function () { more.disabled = false; more.textContent = 'Load more'; });
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    /* navigation */
    $$('.settings-nav-item').forEach(function (b) { b.addEventListener('click', function () { showSection(b.dataset.section); }); });
    showSection(CFG.activeSection || 'profile', false);

    /* form dirty tracking */
    var form = $('#editForm');
    form.addEventListener('input', function (e) {
      if (e.target.matches('[data-no-dirty]')) return;
      if (e.target.id === 'bioInput') updateBio();
      if (e.target.classList.contains('soc-input')) e.target.closest('.soc-row').classList.toggle('has-value', !!e.target.value.trim());
      setDirty(true); validateLinks();
    });
    form.addEventListener('change', function (e) {
      if (!e.target.matches('.soc-pub-input')) return;
      var row = e.target.closest('.soc-row');
      validateLinks();
      if (row.dataset.saved === '1') { clearTimeout(privTimer); privTimer = setTimeout(saveSocialPrivacy, 250); }
      else setDirty(true);
    });
    $$('[data-save-profile]').forEach(function (b) { b.addEventListener('click', saveProfile); });
    $('#discardBtn').addEventListener('click', function () { setDirty(false); location.reload(); });

    /* tags */
    updateBio(); updateSpecCount(); filterSpecs('');
    $('#specSearchInput').addEventListener('input', function () { filterSpecs(this.value); });
    $('#specGrid').addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      var t = c.dataset.tag, i = specs.indexOf(t);
      if (i > -1) { specs.splice(i, 1); c.classList.remove('active'); } else { specs.push(t); c.classList.add('active'); }
      $('#specsInput').value = JSON.stringify(specs); updateSpecCount(); setDirty(true);
    });

    /* links */
    $('#socialList').addEventListener('click', function (e) {
      var b = e.target.closest('.seg button'); if (b) setSocialMode(b.closest('.soc-row'), b.dataset.mode);
    });
    validateLinks();

    /* avatar */
    $('#avatarPick').addEventListener('click', function () { $('#avatarInput').click(); });
    $('#avatarPreview').addEventListener('click', function () { $('#avatarInput').click(); });
    $('#avatarInput').addEventListener('change', function () { handleAvatar(this); });
    $('#cropConfirm').addEventListener('click', function () {
      if (!cropper) return toast('The cropper is still loading.', 'error');
      var canvas = cropper.getCroppedCanvas({ maxWidth: 2400, maxHeight: 2400, imageSmoothingQuality: 'high' });
      if (!canvas) return toast('Could not crop the image.', 'error');
      var cb = cropCb; closeModal('cropModal'); if (cb) cb(canvas);
    });

    /* theme */
    var tg = $('#themeGrid');
    if (tg) tg.addEventListener('click', function (e) { var c = e.target.closest('.theme-card'); if (c && !c.classList.contains('selected')) selectTheme(c); });

    /* switches that save instantly */
    document.addEventListener('change', function (e) { if (e.target.matches('[data-setting]')) saveSetting(e.target); });
    $('#configureLocation').addEventListener('click', function () { if (window.PZGLocationNudge) window.PZGLocationNudge.open(); else toast('Location settings are still loading.', 'info'); });

    function bindPref(id, key, onMsg, offMsg) {
      var el = $(id); if (!el) return;
      el.addEventListener('change', function () {
        var body = {}; body[key] = el.checked ? 1 : 0;
        postJSON('/update_ai_preference', body).then(function (r) {
          if (!r.success) throw new Error(r.error || 'Could not save that setting.');
          toast(el.checked ? onMsg : offMsg, 'success');
        }).catch(function (e) { toast(e.message, 'error'); el.checked = !el.checked; });
      });
    }
    bindPref('#aiOffToggle', 'ai_off', 'AI features turned off', 'AI features turned on');
    bindPref('#milestoneEmailToggle', 'milestone_emails', 'Milestone emails on', 'Milestone emails off');
    bindPref('#linkEmailToggle', 'link_emails', 'Link emails on', 'Link emails off');
    (function () {
      var t = $('#emailOnlyToggle'); if (!t) return;
      var tb = $('#eoTestBtn'), tm = $('#eoTestMsg'), poll = null;
      function unlock() { t.disabled = false; if (tb) tb.hidden = true; if (tm) tm.textContent = 'Test passed. You can turn it on now.'; if (poll) { clearInterval(poll); poll = null; } }
      if (tb) tb.addEventListener('click', function () {
        tb.disabled = true;
        postJSON('/update_ai_preference', { email_only_test: 1 }).then(function (r) {
          if (!r.success) throw new Error(r.error || 'Could not send the link.');
          if (tm) tm.textContent = 'We emailed you a link. Open it (you stay signed in here), then this switch unlocks.';
          toast('Test link sent', 'success');
          var n = 0; poll = setInterval(function () {
            if (++n > 90) { clearInterval(poll); poll = null; tb.disabled = false; return; }
            postJSON('/update_ai_preference', { email_only_status: 1 }).then(function (s) { if (s.success && s.tested) unlock(); }).catch(function () { });
          }, 4000);
        }).catch(function (e) { toast(e.message, 'error'); tb.disabled = false; });
      });
      t.addEventListener('change', function () {
        (window.PZGStepUp ? window.PZGStepUp.post('/update_ai_preference', { email_only: t.checked ? 1 : 0 }) : postJSON('/update_ai_preference', { email_only: t.checked ? 1 : 0 })).then(function (r) {
          if (!r.success) throw new Error(r.error || 'Could not save that setting.');
          var p = $('#eoPill'); if (p) { p.textContent = t.checked ? 'On' : 'Off'; p.classList.toggle('ok', t.checked); }
          toast(t.checked ? 'Email-only sign-in is on' : 'Email-only sign-in is off', 'success');
        }).catch(function (e) { toast(e.message, 'error'); t.checked = !t.checked; });
      });
    })();
    /* badges + certificate order */
    badgeCount();
    var bg = $('#badgePickerGrid');
    if (bg) bg.addEventListener('click', function (e) {
      var b = e.target.closest('.badge-item'); if (!b) return;
      if (!b.classList.contains('active') && $$('.badge-item.active').length >= MAX_BADGES) return toast('You can display up to ' + MAX_BADGES + ' badges.', 'info');
      b.classList.toggle('active'); badgeCount();
    });
    var sb = $('#saveBadges');
    if (sb) sb.addEventListener('click', function () {
      postJSON('/update_badge_display', { tracks: $$('.badge-item.active').map(function (b) { return b.dataset.track; }) })
        .then(function (r) { toast(r.success ? 'Badges saved' : (r.error || 'Could not save badges.'), r.success ? 'success' : 'error'); })
        .catch(function (e) { toast(e.message, 'error'); });
    });
    initCertOrder();
    var so = $('#saveCertOrder');
    if (so) so.addEventListener('click', function () {
      postJSON('/update_certificate_order', { certificate_ids: $$('#certOrderList .cert-item').map(function (i) { return i.dataset.certId; }) })
        .then(function (r) { toast(r.success ? 'Certificate order saved' : (r.error || 'Could not save the order.'), r.success ? 'success' : 'error'); })
        .catch(function (e) { toast(e.message, 'error'); });
    });

    /* archive */
    $('#archiveLoadMoreBtn').addEventListener('click', loadArchive);

    /* password */
    var openPw = $('#openPw');
    if (openPw) openPw.addEventListener('click', function () { pwError(''); openModal('pwModal'); });
    $('#pwForm').addEventListener('submit', submitPassword);
    $('#pwNew').addEventListener('input', function () {
      var s = strength(this.value);
      $('#pwMeter').dataset.s = s;
      $('#pwStrength').textContent = ['', 'Weak', 'Fair', 'Good', 'Strong'][s];
    });
    document.addEventListener('click', function (e) {
      var r = e.target.closest('[data-reveal]'); if (!r) return;
      var i = document.getElementById(r.dataset.reveal), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; r.textContent = show ? 'Hide' : 'Show';
    });

    /* public email */
    $('#pubEmailOpen').addEventListener('click', function () { peErr(1, ''); peErr(2, ''); peStep(1); $('#peEmail').value = ''; openModal('pubEmailModal'); });
    $('#pubEmailRemove').addEventListener('click', removePublicEmail);
    $('#peSend').addEventListener('click', function () { peSend(false); });
    $('#peEmail').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); peSend(false); } });
    $('#peVerify').addEventListener('click', peVerify);
    $('#peCode').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); if (this.value.length === 6) peVerify(); });
    $('#peBack').addEventListener('click', function () { clearTimeout(peTimer); peStep(1); });
    $('#peResend').addEventListener('click', function () { peSend(true); });

    /* data export */
    refreshQuota();
    $('#openExport').addEventListener('click', function () { exErr(''); openModal('exportModal'); });
    $('#exportForm').addEventListener('submit', submitExport);

    /* sign-in activity */
    $('#deviceMore').addEventListener('click', loadDevices);
    $('#historyMore').addEventListener('click', loadHistory);
    $('#openHistory').addEventListener('click', function () { openModal('historyModal'); if (!hisLoaded) loadHistory(); });
    loadDevices();

    /* leftover time tags */
    $$('time[data-ts]').forEach(function (t) {
      var d = new Date(String(t.dataset.ts).replace(' ', 'T') + 'Z');
      if (!isNaN(d.getTime())) t.textContent = d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    });

    /* export format */
    $('#exFormat').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-fmt]'); if (!b) return;
      exFmt = b.dataset.fmt;
      $$('#exFormat button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#exFormatHint').textContent = EX_HINTS[exFmt];
    });

    /* copy profile links */
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.copy-btn'); if (!btn) return;
      var url = btn.dataset.url;
      function ok() { toast('Link copied', 'success'); }
      function fallback() {
        var t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = url; document.body.append(t); t.select();
        try { document.execCommand('copy'); ok(); } catch (err) { toast('Copy failed. Select the link and copy it.', 'error'); }
        t.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fallback); else fallback();
    });

    /* account email: masked until revealed */
    var rv = $('#acctEmailReveal');
    if (rv) rv.addEventListener('click', function () {
      var el = $('#acctEmail'), open = rv.dataset.open === '1';
      el.textContent = open ? el.dataset.masked : el.dataset.full;
      rv.dataset.open = open ? '0' : '1';
      rv.textContent = open ? 'Reveal email' : 'Hide email';
    });

    /* profile QR code (permanent uid link, shown under the profile link).
       Uses qrcode-1.5.1.js when it loaded; if that file is missing or blocked (CDN 404, SRI mismatch, ad blocker) it loads
       qrcode-generator from cdnjs instead. The box is hidden only when both fail. */
    var qr = $('#profileQr');
    if (qr) {
      var QR_FALLBACK = 'https://cdn.photozonegraphy.com/vendor/qrcode-generator/1.4.4/qrcode.js';
      var qrLoading = null;
      var loadFallback = function () {
        if (window.qrcode) return Promise.resolve();
        if (qrLoading) return qrLoading;
        qrLoading = new Promise(function (ok, no) {
          var s = document.createElement('script'); s.src = QR_FALLBACK; s.async = true;
          s.onload = function () { window.qrcode ? ok() : no(); }; s.onerror = no; document.head.appendChild(s);
        });
        return qrLoading;
      };
      var paintModules = function (cv, url, size, quiet) {
        var m = window.qrcode(0, 'M'); m.addData(url); m.make();
        var n = m.getModuleCount(), cell = Math.max(1, Math.floor(size / (n + quiet * 2))), off = Math.floor((size - cell * n) / 2);
        cv.width = cv.height = size;
        var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.fillStyle = '#121417';
        for (var r = 0; r < n; r++) for (var q = 0; q < n; q++) if (m.isDark(r, q)) c.fillRect(off + q * cell, off + r * cell, cell, cell);
      };
      /* draw(canvas, size, quiet) -> Promise */
      var drawTo = function (cv, size, quiet) {
        var url = qr.dataset.url;
        var viaLib = new Promise(function (ok, no) {
          if (!window.QRCode || !QRCode.toCanvas) return no();
          QRCode.toCanvas(cv, url, { width: size, margin: quiet, errorCorrectionLevel: 'M' }, function (e) { e ? no(e) : ok(); });
        });
        return viaLib.catch(function () { return loadFallback().then(function () { paintModules(cv, url, size, quiet); }); });
      };
      qr.parentNode.hidden = false;
      var start = function () { drawTo(qr, 180, 2).catch(function () { qr.parentNode.hidden = true; }); };
      if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
      $('#qrDownload').addEventListener('click', function () {
        var btn = this; btn.disabled = true;
        var big = document.createElement('canvas');
        drawTo(big, 800, 3).then(function () {
          big.toBlob(function (b) {
            if (!b) { btn.disabled = false; return; }
            var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'photozone-profile-qr.png';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
            btn.disabled = false;
          });
        }).catch(function () { btn.disabled = false; });
      });
    }

    /* sign out other devices */
    $('#signOutOthers').addEventListener('click', function () {
      var b = this; b.disabled = true;
      postJSON('/signout_others', {}).then(function (d) {
        if (!d.success) throw new Error(d.error || 'Could not sign out other devices.');
        toast('Other devices were signed out.', 'success');
      }).catch(function (e) { toast(e.message, 'error'); }).then(function () { b.disabled = false; });
    });

    /* sign out */
    $('#signOutBtn').addEventListener('click', function () {
      var b = this; b.disabled = true; b.textContent = 'Signing out...';
      fetch('/auth/logout.php', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'X-PZG-Logout': '1', Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (j) { if (!j.success) throw new Error(); try { sessionStorage.removeItem('pzg_sb_user'); } catch (e) { } location.href = '/'; })
        .catch(function () { b.disabled = false; b.textContent = 'Sign out'; toast('Could not sign out. Please try again.', 'error'); });
    });

    /* drop the one-time billing message from the address bar */
    var qs = new URLSearchParams(location.search);
    if (qs.has('billing_err')) { qs.delete('billing_err'); var q2 = qs.toString(); history.replaceState({}, '', location.pathname + (q2 ? '?' + q2 : '')); }

    /* passkeys */
    loadPasskeys().then(resumePasskeyDelete);
  }

  window.addEventListener('load', function () {
    if (CFG.activeSection === 'notifications') mountNotifications();
    var btn = $('#setupCardBtn');
    if (btn) btn.addEventListener('click', function () { if (window.PZGProfileSetup) window.PZGProfileSetup.open({ reason: 'settings' }); });
    if (!window.PZGProfileSetup || !window.PZGProfileSetup.summary) return;
    window.PZGProfileSetup.summary().then(function (s) {
      if (!s) return;
      $('#setupCardText').textContent = s.pending
        ? 'Still needed for contests: ' + s.missing.join(' and ') + '. ' + s.done + ' of ' + s.total + ' done.'
        : 'Your basic info is complete. ' + s.done + ' of ' + s.total + ' done.';
      btn.textContent = s.pending ? 'Finish setup' : 'Review';
    });
  });

  init();
})();