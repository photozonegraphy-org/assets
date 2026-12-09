/* PhotoZone Graphy - Settings: PhotoZone Cloud and PhotoZone Transfer controls.
   Talks to /cloud/api/pin.php, /cloud/api/tokens.php and /transfer/api.php with the same CSRF token as the rest of the page.
   Big changes can answer "confirm with your PIN or passkey": a small PIN window opens, then the call is repeated. */
(function () {
  'use strict';
  var CFG = window.CFG || {};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg, type) {
    var box = $('#toastStack'); if (!box) return;
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'info'); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  function call(url, body, retried) {
    var b = Object.assign({ csrf_token: CFG.csrf }, body || {});
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(b) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (x) {
        if (x.ok) return x.j;
        if (x.j && x.j.reauth && !retried) return askPin().then(function () { return call(url, body, true); });
        var e = new Error(x.status === 423 ? 'Cloud is locked. Open Cloud, enter your PIN, then come back here.' : (x.j && x.j.error) || 'Something went wrong.');
        e.status = x.status; throw e;
      });
  }
  /* ---- a plain window: title, text, fields, two buttons */
  function dialog(o) {
    return new Promise(function (resolve, reject) {
      var m = document.createElement('div'); m.className = 'modal st-layer open'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="modal-card"><h2>' + esc(o.title) + '</h2>' + (o.text ? '<p class="modal-sub">' + esc(o.text) + '</p>' : '')
        + (o.fields || []).map(function (f) { return '<label class="field-l" style="display:block;margin:10px 0 4px">' + esc(f.label) + '</label><input class="input" style="width:100%" type="password" inputmode="numeric" autocomplete="off" maxlength="6" data-f="' + f.name + '">'; }).join('')
        + '<p class="modal-sub" data-err style="color:#b3392c;margin-top:10px" hidden></p>'
        + '<div class="modal-actions"><button type="button" class="btn" data-no>Cancel</button><button type="button" class="btn btn-primary" data-yes>' + esc(o.ok || 'Continue') + '</button></div></div>';
      document.body.appendChild(m); document.documentElement.style.overflow = 'hidden';
      var first = $('input', m); if (first) setTimeout(function () { first.focus(); }, 60);
      function done() { m.remove(); if (!$('.modal.open')) document.documentElement.style.overflow = ''; }
      function go() {
        var vals = {}; $$('[data-f]', m).forEach(function (i) { vals[i.dataset.f] = i.value; });
        var yes = $('[data-yes]', m); yes.disabled = true;
        Promise.resolve(o.run ? o.run(vals) : null).then(function (r) { done(); resolve(r); }).catch(function (e) { yes.disabled = false; var er = $('[data-err]', m); er.textContent = e.message; er.hidden = false; });
      }
      $('[data-yes]', m).addEventListener('click', go);
      $('[data-no]', m).addEventListener('click', function () { done(); reject(new Error('Cancelled.')); });
      m.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); if (e.key === 'Escape') { done(); reject(new Error('Cancelled.')); } });
    });
  }
  function askPin() {
    return dialog({ title: 'Confirm it is you', text: 'Enter your Cloud PIN to continue.', fields: [{ name: 'pin', label: 'PIN' }], ok: 'Confirm', run: function (v) { return call('/cloud/api/pin.php', { action: 'verify', pin: v.pin }, true); } });
  }

  /* ---- Cloud */
  var root = $('#panel-cloud'); if (root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-svc]'); if (!b) return; var a = b.dataset.svc;
      if (a === 'pin-set') {
        var has = b.dataset.has === '1';
        dialog({ title: has ? 'Change PIN' : 'Set a PIN', text: 'Use exactly 4 or 6 digits. Anyone who opens Cloud on this account will need it.',
          fields: (has ? [{ name: 'current', label: 'Current PIN' }] : []).concat([{ name: 'pin', label: 'New PIN' }, { name: 'again', label: 'New PIN again' }]), ok: 'Save',
          run: function (v) { if (!/^(\d{4}|\d{6})$/.test(v.pin || '')) throw new Error('Use exactly 4 or 6 digits.'); if (v.pin !== v.again) throw new Error('The two PINs do not match.'); return call('/cloud/api/pin.php', { action: 'set', pin: v.pin, current: v.current }); } })
          .then(function () { toast('PIN saved', 'ok'); setTimeout(function () { location.reload(); }, 700); }).catch(function (x) { if (x.message !== 'Cancelled.') toast(x.message, 'err'); });
      } else if (a === 'pin-off') {
        dialog({ title: 'Turn off PIN lock', text: 'Cloud will open without a PIN.', fields: [{ name: 'current', label: 'Current PIN' }], ok: 'Turn off',
          run: function (v) { return call('/cloud/api/pin.php', { action: 'remove', current: v.current }); } })
          .then(function () { toast('PIN lock is off', 'ok'); setTimeout(function () { location.reload(); }, 700); }).catch(function (x) { if (x.message !== 'Cancelled.') toast(x.message, 'err'); });
      }
    });
    root.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-svc-sel]'), sw = e.target.closest('[data-svc-sw]');
      if (sel) {
        var body = sel.dataset.svcSel === 'autolock' ? { action: 'autolock', minutes: Number(sel.value) } : { action: 'prefs', lock_on_leave_sec: Number(sel.value) };
        call('/cloud/api/pin.php', body).then(function () { toast('Saved', 'ok'); }).catch(function (x) { toast(x.message, 'err'); });
      } else if (sw) {
        var b2 = { action: 'prefs' }; b2[sw.dataset.svcSw] = sw.checked ? 1 : 0;
        call('/cloud/api/pin.php', b2).then(function () { toast('Saved', 'ok'); }).catch(function (x) { sw.checked = !sw.checked; toast(x.message, 'err'); });
      }
    });
    function ago(t) { return t ? new Date(t * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never'; }
    function loadTokens() {
      var box = $('#svcTokenList');
      call('/cloud/api/tokens.php', { action: 'list' }).then(function (d) {
        var t = d.tokens || [];
        box.innerHTML = t.length ? t.map(function (k) { return '<div class="row row-btn"><div class="row-text"><div class="row-title">' + esc(k.name) + ' <span class="pill">' + esc(k.prefix) + '</span></div><div class="row-desc">Last used ' + esc(ago(k.used)) + (k.expires ? ' · expires ' + esc(ago(k.expires)) : '') + '</div></div><div class="row-actions"><button type="button" class="btn btn-sm btn-danger-outline" data-tok="' + esc(k.id) + '">Switch off</button></div></div>'; }).join('') : '<div class="plist-empty">No active tokens.</div>';
      }).catch(function (x) { box.innerHTML = '<div class="plist-empty">' + esc(x.message) + '</div>'; });
    }
    function loadHooks() {
      var box = $('#svcHookList');
      call('/cloud/api/tokens.php', { action: 'hook_list' }).then(function (d) {
        var h = d.hooks || [];
        box.innerHTML = h.length ? h.map(function (k) { return '<div class="row row-btn"><div class="row-text"><div class="row-title" style="word-break:break-all">' + esc(k.url) + '</div><div class="row-desc">' + esc(k.events || '') + (k.last_status ? ' · last answer ' + esc(k.last_status) : '') + '</div></div><div class="row-actions"><button type="button" class="btn btn-sm" data-hook-test="' + esc(k.id) + '">Test</button><button type="button" class="btn btn-sm btn-danger-outline" data-hook-del="' + esc(k.id) + '">Remove</button></div></div>'; }).join('') : '<div class="plist-empty">No webhooks.</div>';
      }).catch(function (x) { box.innerHTML = '<div class="plist-empty">' + esc(x.message) + '</div>'; });
    }
    var tk = $('#svcTokens'), hk = $('#svcHooks');
    if (tk) tk.addEventListener('toggle', function () { if (tk.open && !tk._l) { tk._l = 1; loadTokens(); } });
    if (hk) hk.addEventListener('toggle', function () { if (hk.open && !hk._l) { hk._l = 1; loadHooks(); } });
    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tok],[data-hook-test],[data-hook-del]'); if (!t) return;
      if (t.dataset.tok) { if (!confirm('Switch this token off? Tools using it stop working.')) return; call('/cloud/api/tokens.php', { action: 'revoke', id: Number(t.dataset.tok) }).then(function () { toast('Token switched off', 'ok'); loadTokens(); }).catch(function (x) { toast(x.message, 'err'); }); }
      else if (t.dataset.hookTest) { t.disabled = true; call('/cloud/api/tokens.php', { action: 'hook_test', id: Number(t.dataset.hookTest) }).then(function (d) { toast('The address answered: ' + (d.status || 'ok'), 'ok'); loadHooks(); }).catch(function (x) { toast(x.message, 'err'); t.disabled = false; }); }
      else if (t.dataset.hookDel) { if (!confirm('Remove this webhook?')) return; call('/cloud/api/tokens.php', { action: 'hook_delete', id: Number(t.dataset.hookDel) }).then(function () { toast('Webhook removed', 'ok'); loadHooks(); }).catch(function (x) { toast(x.message, 'err'); }); }
    });
  }

  /* ---- Transfer */
  var tr = $('#panel-transfer'); if (tr) {
    tr.addEventListener('click', function (e) {
      var b = e.target.closest('[data-svc="transfer-save"]'); if (!b) return;
      var msg = $('#tfMsg'); b.disabled = true; msg.textContent = '';
      call('/transfer/api.php', { a: 'brand_save', name: $('#tfName').value, defaults: { days: Number($('#tfDays').value), notify_download: $('#tfDl').checked, notify_view: $('#tfView').checked, allow_cloud: $('#tfCloud').checked, allow_download: $('#tfAllowDl').checked, strip_exif: $('#tfExif').checked } })
        .then(function () { toast('Transfer defaults saved', 'ok'); msg.textContent = 'Saved.'; }).catch(function (x) { toast(x.message, 'err'); msg.textContent = x.message; }).then(function () { b.disabled = false; });
    });
  }
})();

/* Social accounts: each account is a dropdown row with a short preview of what is saved. */
(function () {
  'use strict';
  var list = document.getElementById('socialList');
  if (!list) return;
  function preview(row) {
    var inp = row.querySelector('.soc-input'), p = row.querySelector('.soc-prev');
    if (!p) return;
    var v = inp ? inp.value.trim() : '';
    p.textContent = v ? v.replace(/^https?:\/\/(www\.)?/, '') : 'Not added';
  }
  Array.prototype.forEach.call(list.querySelectorAll('.soc-row'), function (row) {
    var name = row.querySelector('.soc-name');
    if (!name) return;
    name.setAttribute('role', 'button'); name.setAttribute('tabindex', '0'); name.setAttribute('aria-expanded', 'false');
    var p = document.createElement('span'); p.className = 'soc-prev'; name.appendChild(p);
    preview(row);
  });
  function toggle(name) {
    var row = name.closest('.soc-row'); if (!row) return;
    var on = row.classList.toggle('open'); name.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { var i = row.querySelector('.soc-input'); if (i && !i.value) i.focus(); }
  }
  list.addEventListener('click', function (e) { var n = e.target.closest('.soc-name'); if (n && list.contains(n)) toggle(n); });
  list.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('soc-name')) { e.preventDefault(); toggle(e.target); } });
  list.addEventListener('input', function (e) { var r = e.target.closest('.soc-row'); if (r) preview(r); });
  list.addEventListener('click', function (e) { var r = e.target.closest('.soc-row'); if (r) setTimeout(function () { preview(r); }, 0); });
})();
