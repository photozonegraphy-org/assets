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
  window.__pzsCall = call;   // the backup jobs block below uses it, so big changes can ask for the PIN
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

/* Backup jobs: made here, linked to a folder on the computer by the sync tool. */
(function () {
  'use strict';
  var box = document.getElementById('syncJobs'), form = document.getElementById('syncJobForm');
  if (!box || !form) return;
  var CFG = window.CFG || {};
  function $(s) { return document.getElementById(s); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function post(body) {
    if (window.__pzsCall) return window.__pzsCall('/cloud/api/sync-jobs.php', body);
    return fetch('/cloud/api/sync-jobs.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: CFG.csrf }, body)) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.ok) return j; var e = new Error(r.status === 423 ? 'Cloud is locked. Open Cloud, enter your PIN, then come back.' : (j.reauth ? 'Confirm with your PIN or password first (open API tokens above and confirm once), then try again.' : j.error || 'Something went wrong.')); e.status = r.status; throw e; }); });
  }
  var MODES = { backup: 'Backup', restore: 'Restore', sync: 'Sync' };
  function draw(jobs) {
    if (!jobs.length) { box.innerHTML = '<div class="row"><div class="row-text"><div class="row-desc">No backup jobs yet. Make one below.</div></div></div>'; return; }
    box.innerHTML = jobs.map(function (j) {
      var l = j.last, st = l ? (l.failed ? '<span class="pill">' + l.failed + ' failed</span>' : '<span class="pill ok">OK</span>') : '<span class="pill">Not linked yet</span>';
      var info = esc(MODES[j.mode] || j.mode) + ' · ' + esc(j.cloud) + (j.every ? ' · ' + ({ 5: 'every 5 minutes', 15: 'every 15 minutes', 60: 'every hour', 360: 'every 6 hours', 720: 'every 12 hours' }[j.every] || '') : j.at ? ' · daily ' + esc(j.at) : '') + (j.encrypt ? ' · encrypted' : '') + (j.enabled ? '' : ' · paused') + (j.runNow ? ' · waiting for the computer' : '') + (l ? '<br>Last run ' + esc(localTime(l.at)) + ' on ' + esc(l.host) + ': ' + l.up + ' up, ' + l.down + ' down' : '<br><code>photozone-sync link ' + esc(j.name) + ' --local "D:\\Photos"' + (j.encrypt ? ' --keyfile "D:\\key.txt"' : '') + '</code>');
      return '<div class="row" data-job="' + esc(j.name) + '"><div class="row-text"><div class="row-title">' + esc(j.name) + ' ' + st + '</div><div class="row-desc">' + info + '</div></div><div class="row-actions">'
        + '<button type="button" class="btn btn-sm" data-act="run"' + (j.enabled ? '' : ' disabled') + '>Run now</button><button type="button" class="btn btn-sm" data-act="toggle" data-on="' + (j.enabled ? 0 : 1) + '">' + (j.enabled ? 'Pause' : 'Resume') + '</button>'
        + '<button type="button" class="btn btn-sm" data-act="edit">Edit</button><button type="button" class="btn btn-sm btn-danger-outline" data-act="del">Delete</button></div></div>';
    }).join('');
    box._jobs = jobs;
  }
  function hb(n) { n = Number(n) || 0; return n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }
  /* every time on this page is shown in the visitor's own time zone (the server keeps UTC) */
  function localTime(v) { var d = v instanceof Date ? v : new Date(String(v).indexOf('T') > -1 ? v : String(v).replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function localDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fixTimes(root) { (root || document).querySelectorAll('time.pz-lt').forEach(function (t) { var s = localTime(t.getAttribute('datetime')); if (s) t.textContent = s; }); }
  fixTimes();
  function report() {
    var el = $('syncReport'); if (!el) return;
    post({ action: 'report' }).then(function (d) {
      var byDay = {}, byJob = {}, now = new Date(), keys = [];
      for (var i = 29; i >= 0; i--) { var dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); keys.push(localDay(dd)); byDay[localDay(dd)] = { up: 0, down: 0, fails: 0, runs: 0 }; }
      (d.runs || []).forEach(function (r) {
        var t = new Date(r.at), k = localDay(t), x = byDay[k], j = byJob[r.job] || (byJob[r.job] = { runs: 0, up: 0, down: 0, fails: 0 });
        if (x) { x.up += +r.bytes_up; x.down += +r.bytes_down; x.fails += +r.fail_n; x.runs++; }
        j.runs++; j.up += +r.bytes_up; j.down += +r.bytes_down; j.fails += +r.fail_n;
      });
      var days = keys.filter(function (k) { return byDay[k].runs; }), mx = 1; days.forEach(function (k) { mx = Math.max(mx, byDay[k].up + byDay[k].down); });
      var h = '<p>In your Cloud: ' + d.storage.files + ' files, ' + hb(d.storage.bytes) + '. Trash: ' + d.storage.trash_files + ' files, ' + hb(d.storage.trash_bytes) + '.</p>';
      if (!days.length) { el.innerHTML = h + '<p>No backup runs yet.</p>'; return; }
      h += '<div style="display:flex;align-items:flex-end;gap:3px;height:70px;margin:8px 0" aria-label="Data moved per day">' + keys.map(function (k) { var x = byDay[k], t = x.up + x.down; return '<div title="' + esc(k) + ': ' + hb(x.up) + ' up, ' + hb(x.down) + ' down' + (x.fails ? ', ' + x.fails + ' failed' : '') + '" style="flex:1;min-width:4px;height:' + (x.runs ? Math.max(3, Math.round(t / mx * 70)) : 1) + 'px;background:' + (x.fails ? '#b3392c' : '#111') + (x.runs ? '' : ';opacity:.15') + '"></div>'; }).join('') + '</div>';
      h += '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="text-align:left"><th>Job</th><th>Runs</th><th>Up</th><th>Down</th><th>Failed</th></tr>' + Object.keys(byJob).map(function (n) { var j = byJob[n]; return '<tr><td>' + esc(n) + '</td><td>' + j.runs + '</td><td>' + hb(j.up) + '</td><td>' + hb(j.down) + '</td><td>' + j.fails + '</td></tr>'; }).join('') + '</table>';
      el.innerHTML = h;
    }).catch(function (e) { el.textContent = e.message; });
  }
  function load() { report(); return post({ action: 'list' }).then(function (d) { draw(d.jobs || []); }).catch(function (e) { box.innerHTML = '<div class="row"><div class="row-text"><div class="row-desc" style="color:#b3392c">' + esc(e.message) + '</div></div></div>'; }); }
  function msg(t, bad) { var m = $('sjMsg'); m.textContent = t; m.style.color = bad ? '#b3392c' : ''; }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var row = b.closest('[data-job]'), name = row.dataset.job, act = b.dataset.act;
    if (act === 'edit') { var j = (box._jobs || []).filter(function (x) { return x.name === name; })[0]; if (!j) return; $('sjName').value = j.name; $('sjCloud').value = j.cloud; $('sjMode').value = j.mode; $('sjAt').value = j.at || ''; $('sjEvery').value = String(j.every || 0); $('sjExcl').value = (j.exclude || []).join(','); $('sjIncl').value = (j.include || []).join(','); $('sjMax').value = j.maxMb || ''; $('sjLim').value = j.limitMbps || ''; $('sjPrune').checked = !!j.prune; $('sjEnc').checked = !!j.encrypt; form.scrollIntoView({ block: 'center' }); return; }
    if (act === 'del' && !window.confirm('Delete the job "' + name + '"? Files already backed up stay in your Cloud.')) return;
    b.disabled = true;
    var body = act === 'run' ? { action: 'run_now', name: name } : act === 'toggle' ? { action: 'toggle', name: name, on: b.dataset.on === '1' } : { action: 'delete', name: name };
    post(body).then(function () { if (act === 'run') msg('Requested. The computer starts it within a minute if "photozone-sync watch" is running.'); return load(); }).catch(function (x) { msg(x.message, true); b.disabled = false; });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var btn = form.querySelector('[type=submit]'); btn.disabled = true; msg('Saving...');
    post({ action: 'save', name: $('sjName').value, cloud: $('sjCloud').value, mode: $('sjMode').value, at: $('sjAt').value, every: Number($('sjEvery').value) || 0, exclude: $('sjExcl').value, include: $('sjIncl').value, max_mb: Number($('sjMax').value) || 0, limit_mbps: Number($('sjLim').value) || 0, prune: $('sjPrune').checked, encrypt: $('sjEnc').checked })
      .then(function () { msg('Saved. Now link it on your computer with the line shown under the job.'); form.reset(); return load(); }).catch(function (x) { msg(x.message, true); }).then(function () { btn.disabled = false; });
  });
  var fold = $('svcBackups'); var started = false;
  function start() { if (started) return; started = true; load(); }
  if (fold) { if (fold.open) start(); fold.addEventListener('toggle', function () { if (fold.open) start(); }); } else start();
})();

/* Social accounts: the whole list is one dropdown; the title shows how many are added. */
(function () {
  'use strict';
  var fold = document.getElementById('socialFold'), cnt = document.getElementById('socialCount');
  if (!fold || !cnt) return;
  function count() { var n = 0; Array.prototype.forEach.call(fold.querySelectorAll('.soc-input'), function (i) { if (i.value.trim()) n++; }); cnt.textContent = n ? n + ' added' : 'None added'; }
  count(); fold.addEventListener('input', count); fold.addEventListener('click', function () { setTimeout(count, 0); });
  var bad = document.getElementById('linksError');
  if (bad && window.MutationObserver) new MutationObserver(function () { if (!bad.hidden) fold.open = true; }).observe(bad, { attributes: true, attributeFilter: ['hidden'] });
})();
