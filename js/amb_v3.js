/* PhotoZone Graphy: ambassador page. Report profile (the page layout and behaviour come from juror_v3.js). */
(function () {
  'use strict';
  var D = document, W = window, CFG = W.PZA || {};
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var btns = $$('#pzaReport,#pzaReport2');
  if (!btns.length) return;
  function openReport() {
    fetch('/report_content?token=1', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.logged_in) { location.href = '/auth/login?next=' + encodeURIComponent(location.pathname + '#report'); return; }
      build(d.csrf);
    }).catch(function () { location.href = '/auth/login?next=' + encodeURIComponent(location.pathname + '#report'); });
  }
  function build(csrf) {
    var old = $('#pzaRmod'); if (old) old.remove();
    var list = CFG.reasons || {}, keys = Object.keys(list), html = '';
    keys.forEach(function (k) { html += '<label class="rs"><input type="checkbox" value="' + k.replace(/"/g, '') + '"><span></span></label>'; });
    var m = D.createElement('div'); m.className = 'pza-rmod'; m.id = 'pzaRmod'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Report this profile');
    m.innerHTML = '<div class="pza-rbox"><h3>Report this profile</h3><p>Choose up to three reasons. Our team reads every report. The person is not told who reported.</p><div id="pzaRl">' + html + '</div>' +
      '<textarea id="pzaRt" maxlength="1500" placeholder="Tell us more (needed if you choose Something else)"></textarea><div class="pza-rmsg" id="pzaRmsg" role="status"></div>' +
      '<div class="row"><button type="button" class="btn ghost" id="pzaRc">Cancel</button><button type="button" class="btn" id="pzaRs">Send report</button></div></div>';
    D.body.appendChild(m);
    $$('#pzaRl label span', m).forEach(function (s, i) { s.textContent = list[keys[i]]; });
    function close() { m.remove(); D.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    D.addEventListener('keydown', esc);
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#pzaRc', m).addEventListener('click', close);
    $('#pzaRl', m).addEventListener('change', function (e) {
      var on = $$('#pzaRl input:checked', m);
      if (on.length > 3) { e.target.checked = false; $('#pzaRmsg', m).textContent = 'Choose up to three reasons.'; } else $('#pzaRmsg', m).textContent = '';
    });
    $('#pzaRs', m).addEventListener('click', function () {
      var btn = this, msg = $('#pzaRmsg', m), rs = $$('#pzaRl input:checked', m).map(function (i) { return i.value; });
      if (!rs.length) { msg.textContent = 'Choose at least one reason.'; return; }
      btn.disabled = true; msg.className = 'pza-rmsg'; msg.textContent = 'Sending...';
      fetch('/report_profile', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrf_token: csrf, reported_id: CFG.reportId, reasons: rs, text: $('#pzaRt', m).value, website: '' }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d.success || d.already) { msg.className = 'pza-rmsg ok'; msg.textContent = d.message || 'Thank you. Our team will review your report.'; setTimeout(close, 1800); }
          else { msg.textContent = d.message || d.error || 'Could not send your report.'; btn.disabled = false; }
        }).catch(function () { msg.textContent = 'Could not send your report. Please try again.'; btn.disabled = false; });
    });
  }
  btns.forEach(function (b) { b.addEventListener('click', openReport); });
  if (location.hash === '#report') { history.replaceState(null, '', location.pathname); openReport(); }
})();
