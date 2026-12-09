/*!
 * settings_security.js - Settings, Security: Verified Domain, and the Pro and Max items (activity log, password check, account email change,
 * country list). Talks to /api/member_security.php. Also exposes PZGStepUp.post(url, body): a request that, when the server asks for a recent
 * password check, shows the check and sends the same request again (used by the email-only switch in settings.js).
 */
(function () {
  'use strict';
  var CFG = window.CFG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function toast(msg, type) {
    var box = $('#toastStack'); if (!box) return;
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'info');
    t.innerHTML = '<span class="toast-dot"></span><span></span>'; t.lastChild.textContent = msg; box.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 320); }, 3400);
  }
  function rawPost(url, body) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.assign({ csrf_token: CFG.csrf }, body || {})) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!d) throw new Error('Unexpected response (' + r.status + ')'); return d; }); });
  }

  /* ---- modals (same look as the other settings windows) */
  function open(id) { var m = document.getElementById(id); if (!m) return; m.classList.add('open'); document.documentElement.style.overflow = 'hidden'; var f = $('input:not([type=hidden]),select', m); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 80); }
  function close(id) { var m = typeof id === 'string' ? document.getElementById(id) : id; if (!m) return; m.classList.remove('open'); if (!$('.modal.open')) document.documentElement.style.overflow = ''; if (m._onclose) { var cb = m._onclose; m._onclose = null; cb(); } }
  document.addEventListener('click', function (e) {
    var c = e.target.closest('#msStepModal [data-close],#msEmailModal [data-close],#msDomainModal [data-close],#msCountryModal [data-close],#actModal [data-close]');
    if (c) close(c.closest('.modal'));
  });
  function showErr(id, msg) { var el = document.getElementById(id); if (!el) return; el.textContent = msg || ''; el.hidden = !msg; }
  function busy(btn, on) { if (btn) btn.disabled = !!on; }

  /* ---- the password check */
  var stepCb = null, stepPw = true;
  function stepUp(info, cb) {
    stepCb = cb; stepPw = !!(info && info.has_password);
    $('#msStepTitle').textContent = 'Confirm it is you';
    $('#msStepSub').textContent = stepPw ? 'Enter your password to continue. It counts for 10 minutes.' : 'Your account has no password. We email a 6-digit code to ' + ((info && info.email) || 'your account email') + '.';
    $('#msStepLabel').textContent = stepPw ? 'Password' : 'Code';
    var inp = $('#msStepInput'); inp.value = ''; inp.type = stepPw ? 'password' : 'text'; inp.autocomplete = stepPw ? 'current-password' : 'one-time-code'; inp.maxLength = stepPw ? 200 : 6;
    $('#msStepSend').hidden = stepPw; showErr('msStepErr', '');
    open('msStepModal');
    if (!stepPw) sendCode();
  }
  function sendCode() {
    var b = $('#msStepSend'); busy(b, true);
    rawPost('/api/member_security.php', { a: 'stepup_send' }).then(function (r) { toast(r.success ? 'Code sent' : (r.error || 'Could not send the code.'), r.success ? 'success' : 'error'); }).catch(function (e) { toast(e.message, 'error'); }).then(function () { busy(b, false); });
  }
  function stepGo() {
    var v = $('#msStepInput').value; if (!v) return;
    var b = $('#msStepGo'); busy(b, true); showErr('msStepErr', '');
    rawPost('/api/member_security.php', { a: 'stepup', secret: v }).then(function (r) {
      if (!r.success) { showErr('msStepErr', r.error || 'That is not right.'); return; }
      var cb = stepCb; stepCb = null; close('msStepModal'); if (cb) cb();
    }).catch(function (e) { showErr('msStepErr', e.message); }).then(function () { busy(b, false); });
  }
  /* A request that may need the password check first. Resolves with the final answer; if the member cancels the check it resolves with an error answer. */
  function post(url, body) {
    return rawPost(url, body).then(function (r) {
      if (!r.stepup) return r;
      return new Promise(function (resolve) {
        var cancelled = true;
        stepUp(r, function () { cancelled = false; rawPost(url, body).then(resolve).catch(function (e) { resolve({ success: false, error: e.message }); }); });
        var m = document.getElementById('msStepModal');
        m._onclose = function () { setTimeout(function () { if (cancelled && stepCb) { stepCb = null; resolve({ success: false, error: 'Password check cancelled.' }); } }, 0); };
      });
    });
  }
  window.PZGStepUp = { post: post };
  var api = function (a, body) { return post('/api/member_security.php', Object.assign({ a: a }, body || {})); };

  var sg = $('#msStepGo'); if (sg) sg.addEventListener('click', stepGo);
  var si = $('#msStepInput'); if (si) si.addEventListener('keydown', function (e) { if (e.key === 'Enter') stepGo(); });
  var ss = $('#msStepSend'); if (ss) ss.addEventListener('click', sendCode);

  function reloadSecurity() { var u = new URL(location.href); u.searchParams.set('section', 'security'); location.href = u.toString(); }

  /* ---- Verified Domain */
  var dset = $('#domainSet');
  if (dset) {
    $('#domainOpen').addEventListener('click', function () { var i = $('#msDomInput'); i.value = dset.dataset.prefill || ''; showErr('msDomErr', ''); open('msDomainModal'); });
    $('#msDomSave').addEventListener('click', function () {
      var b = this; busy(b, true); showErr('msDomErr', '');
      rawPost('/api/member_security.php', { a: 'domain_save', domain: $('#msDomInput').value }).then(function (r) {
        if (!r.success) { showErr('msDomErr', r.error || 'Could not save the domain.'); return; }
        close('msDomainModal'); toast(r.verified ? 'Domain verified. The badge shows on your profile.' : 'Now add the DNS record, then press Check now', 'success'); setTimeout(reloadSecurity, 900);
      }).catch(function (e) { showErr('msDomErr', e.message); }).then(function () { busy(b, false); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-hosted-domain]'), function (hb) {
      hb.addEventListener('click', function () { $('#msDomInput').value = hb.getAttribute('data-hosted-domain'); $('#msDomSave').click(); });
    });
    $('#msDomInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#msDomSave').click(); });
    var dc = $('#domainCheck');
    if (dc) dc.addEventListener('click', function () {
      busy(dc, true); dc.textContent = 'Checking...';
      rawPost('/api/member_security.php', { a: 'domain_check' }).then(function (r) {
        toast(r.success ? 'Domain verified' : (r.error || r.message || 'Not verified yet.'), r.success ? 'success' : 'info');
        if (r.success) setTimeout(reloadSecurity, 900);
      }).catch(function (e) { toast(e.message, 'error'); }).then(function () { busy(dc, false); dc.textContent = 'Check now'; });
    });
    var dr = $('#domainRemove');
    if (dr) dr.addEventListener('click', function () {
      if (!confirm('Remove this domain and its badge from your profile?')) return;
      rawPost('/api/member_security.php', { a: 'domain_remove' }).then(function (r) { if (r.success) { toast('Domain removed', 'success'); setTimeout(reloadSecurity, 700); } else toast(r.error || 'Could not remove it.', 'error'); }).catch(function (e) { toast(e.message, 'error'); });
    });
    $$('[data-copy]', dset).forEach(function (b) {
      b.addEventListener('click', function () {
        var el = document.getElementById(b.dataset.copy); if (!el) return;
        var txt = el.textContent.trim();
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Copied', 'success'); }).catch(function () {
          var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Press Ctrl+C to copy', 'info');
        });
      });
    });
  }

  /* ---- password check switch */
  var st = $('#stepupToggle');
  if (st) st.addEventListener('change', function () {
    api('stepup_set', { on: st.checked ? 1 : 0 }).then(function (r) {
      if (!r.success) throw new Error(r.error || 'Could not save that setting.');
      toast(st.checked ? 'Password check on' : 'Password check off', 'success');
    }).catch(function (e) { toast(e.message, 'error'); st.checked = !st.checked; });
  });

  /* ---- account email change */
  var eo = $('#emailChangeOpen');
  if (eo) eo.addEventListener('click', function () {
    $('#msEm1').hidden = false; $('#msEm2').hidden = true; $('#msEmInput').value = ''; showErr('msEmErr1', ''); open('msEmailModal');
  });
  var es = $('#msEmSend');
  if (es) es.addEventListener('click', function () {
    var v = $('#msEmInput').value.trim(); if (!v) return;
    busy(es, true); showErr('msEmErr1', '');
    close('msEmailModal');                     // the password window may open on top; the email window comes back after it
    api('email_start', { email: v }).then(function (r) {
      open('msEmailModal');
      if (!r.success) { showErr('msEmErr1', r.error || 'Could not send the code.'); return; }
      $('#msEmTo').textContent = v; $('#msEm1').hidden = true; $('#msEm2').hidden = false; $('#msEmCode').value = ''; showErr('msEmErr2', '');
      setTimeout(function () { $('#msEmCode').focus(); }, 80);
    }).catch(function (e) { open('msEmailModal'); showErr('msEmErr1', e.message); }).then(function () { busy(es, false); });
  });
  var ec = $('#msEmConfirm');
  if (ec) ec.addEventListener('click', function () {
    busy(ec, true); showErr('msEmErr2', '');
    close('msEmailModal');
    api('email_confirm', { code: $('#msEmCode').value }).then(function (r) {
      if (!r.success) { open('msEmailModal'); showErr('msEmErr2', r.error || 'That code is not right.'); return; }
      toast('Change requested. It takes effect in ' + (r.hours || 48) + ' hours', 'success'); setTimeout(reloadSecurity, 1200);
    }).catch(function (e) { open('msEmailModal'); showErr('msEmErr2', e.message); }).then(function () { busy(ec, false); });
  });
  var ecb = $('#emailCancelBtn');
  if (ecb) ecb.addEventListener('click', function () {
    if (!confirm('Cancel the waiting email change?')) return;
    rawPost('/api/member_security.php', { a: 'email_cancel' }).then(function (r) { if (r.success) { toast('Change cancelled', 'success'); setTimeout(reloadSecurity, 700); } else toast('Nothing to cancel.', 'info'); }).catch(function (e) { toast(e.message, 'error'); });
  });

  /* ---- country list */
  var co = $('#countryOpen'), cm = $('#msCountryModal');
  if (co && cm) {
    var all = {}; try { all = JSON.parse(cm.dataset.countries || '{}'); } catch (e) { }
    var chosen = [];
    var sel = $('#msCoSelect'), chips = $('#msCoChips');
    var drawChips = function () {
      chips.innerHTML = chosen.map(function (c) { return '<span class="chip active" data-c="' + esc(c) + '" style="cursor:pointer" title="Remove">' + esc(all[c] || c) + ' &times;</span>'; }).join('') || '<span class="muted">No countries. Every country is allowed.</span>';
    };
    sel.innerHTML = '<option value="">Choose a country...</option>' + Object.keys(all).sort(function (a, b) { return (all[a] || a).localeCompare(all[b] || b); }).map(function (c) { return '<option value="' + esc(c) + '">' + esc(all[c]) + '</option>'; }).join('');
    sel.addEventListener('change', function () { if (sel.value && chosen.indexOf(sel.value) < 0) { chosen.push(sel.value); drawChips(); } sel.value = ''; });
    chips.addEventListener('click', function (e) { var c = e.target.closest('[data-c]'); if (!c) return; chosen = chosen.filter(function (x) { return x !== c.dataset.c; }); drawChips(); });
    co.addEventListener('click', function () { var v = $('#countryValue').dataset.list || ''; chosen = v ? v.split(',') : []; drawChips(); showErr('msCoErr', ''); open('msCountryModal'); });
    $('#msCoSave').addEventListener('click', function () {
      var b = this; busy(b, true); showErr('msCoErr', '');
      close('msCountryModal');
      api('country_set', { countries: chosen }).then(function (r) {
        if (!r.success) { open('msCountryModal'); showErr('msCoErr', r.error || 'Could not save the list.'); return; }
        toast(r.countries.length ? 'Country list saved' : 'Country list is off', 'success'); setTimeout(reloadSecurity, 800);
      }).catch(function (e) { open('msCountryModal'); showErr('msCoErr', e.message); }).then(function () { busy(b, false); });
    });
  }

  /* ---- account activity */
  var al = $('#actList');
  if (al) {
    var off = 0, more = $('#actMore'), wrap = $('#actMoreWrap');
    var row = function (it) {
      var meta = [it.time, it.device, it.place, it.ip].filter(Boolean).join(' · ');
      return '<div class="row"><div class="row-text"><div class="row-title">' + esc(it.what) + '</div><div class="row-desc">' + esc(meta) + '</div></div></div>';
    };
    var load = function () {
      if (more) busy(more, true);
      rawPost('/api/member_security.php', { a: 'activity', offset: off }).then(function (r) {
        if (!r.success) throw new Error(r.error || 'Could not load the activity.');
        if (off === 0) al.innerHTML = r.items.length ? '' : '<div class="plist-empty">Nothing in the last ' + r.days + ' days.</div>';
        al.insertAdjacentHTML('beforeend', r.items.map(row).join(''));
        off += r.items.length; wrap.hidden = !r.more;
      }).catch(function (e) { if (off === 0) al.innerHTML = '<div class="plist-empty">' + esc(e.message) + '</div>'; }).then(function () { if (more) busy(more, false); });
    };
    if (more) more.addEventListener('click', load);
    var openA = $('#openActivity'), loadedA = false;      // the list loads when the window is opened
    if (openA) openA.addEventListener('click', function () { open('actModal'); if (!loadedA) { loadedA = true; load(); } });
  }

  /* optional picture descriptions (own profile picture and banner) */
  (function () {
    var b = document.getElementById('altSave'); if (!b) return;
    b.addEventListener('click', function () {
      var m = document.getElementById('altMsg'); b.disabled = true;
      fetch('/api/member_alt.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrf_token: (window.CFG || {}).csrf, pfp: document.getElementById('altPfp').value, banner: document.getElementById('altBanner').value }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { b.disabled = false; if (m) m.textContent = j.success ? 'Saved. Empty boxes use the automatic text.' : (j.error || 'Could not save.'); })
        .catch(function () { b.disabled = false; if (m) m.textContent = 'Could not save. Try again.'; });
    });
  })();
})();
