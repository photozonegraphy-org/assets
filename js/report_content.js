/* Report button for photos on pages that are not part of the Gallery (merit winners, juror, staff and ambassador pages).
   Tiles that carry data-imgt-id + data-imgt-ent (or data-tt + data-ti) get a small "Report" button that shows on hover or keyboard focus.
   PZReport.open({ent, id}) can be called by a photo window. Gallery photos are sent to report_image, everything else to report_content. */
(function (W, D) {
  'use strict';
  if (W.PZReport) return;
  var REASONS = [['nudity', 'Nudity or sexual content'], ['violence', 'Violence or gore'], ['copyright', 'Copyright infringement'], ['copied_content', 'Copied from someone else'], ['ai_generated', 'AI-generated and not disclosed'], ['misleading', 'Misleading or false information'], ['spam', 'Spam'], ['harassment', 'Harassment or bullying'], ['hate_speech', 'Hate speech'], ['self_harm', 'Self-harm content'], ['underage', 'Involves a minor'], ['other', 'Something else']];
  var csrf = null, loggedIn = null, dlg = null;

  function css() {
    if (D.getElementById('pzrCss')) return; var s = D.createElement('style'); s.id = 'pzrCss';
    s.textContent = '.pzr-btn{position:absolute;top:8px;left:8px;z-index:5;background:rgba(18,20,23,.82);color:#fff;border:0;border-radius:6px;padding:5px 9px;font:600 12px/1 inherit;font-family:inherit;cursor:pointer;opacity:0;transition:opacity .12s}' +
      '.pzr-host:hover>.pzr-btn,.pzr-host:focus-within>.pzr-btn,.pzr-btn:focus-visible{opacity:1}@media(hover:none){.pzr-btn{opacity:.9}}' +
      '.pzr-dlg{border:0;border-radius:10px;padding:0;max-width:440px;width:calc(100% - 28px);font-family:inherit;color:#121417;background:#fff}.pzr-dlg::backdrop{background:rgba(16,22,34,.5)}' +
      '.pzr-in{padding:20px}.pzr-in h2{margin:0 0 6px;font-size:18px}.pzr-in p{margin:0 0 12px;color:#4a505a;font-size:14px;line-height:1.5}.pzr-in label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}' +
      '.pzr-in select,.pzr-in textarea{width:100%;box-sizing:border-box;border:1px solid #d3d7de;border-radius:6px;padding:9px;font:inherit;font-size:14px}.pzr-row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}' +
      '.pzr-row button,.pzr-row a{border:1px solid #d3d7de;background:#fff;border-radius:6px;padding:8px 14px;font:inherit;font-size:14px;cursor:pointer;color:#121417;text-decoration:none}.pzr-row .go{background:#121417;color:#fff;border-color:#121417}' +
      '.pzr-note{color:#b3541e;font-size:12.5px;margin-top:8px}';
    D.head.appendChild(s);
  }
  function token() {
    if (csrf !== null) return Promise.resolve();
    return fetch('/report_content?token=1', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) { loggedIn = !!d.logged_in; csrf = d.csrf || ''; }).catch(function () { loggedIn = false; csrf = ''; });
  }
  function close() { if (dlg) { try { dlg.close(); } catch (e) { } dlg.remove(); dlg = null; } }
  function open(o) {
    css(); token().then(function () {
      close(); dlg = D.createElement('dialog'); dlg.className = 'pzr-dlg'; dlg.setAttribute('aria-labelledby', 'pzrT');
      if (!loggedIn) {
        dlg.innerHTML = '<div class="pzr-in"><h2 id="pzrT">Report this photo</h2><p>Please log in to report a photo. It helps us stop misuse.</p><div class="pzr-row"><button type="button" data-x>Close</button><a class="go" href="/auth/login?next=' + encodeURIComponent(location.pathname + location.search) + '">Log in</a></div></div>';
      } else {
        dlg.innerHTML = '<form class="pzr-in"><h2 id="pzrT">Report this photo</h2><p>Tell us what is wrong. Our team reviews every report.</p><label for="pzrR">Reason</label><select id="pzrR" required><option value="">Choose a reason</option>' +
          REASONS.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') + '</select><label for="pzrN">Details (optional)</label><textarea id="pzrN" rows="3" maxlength="1500"></textarea>' +
          '<p class="pzr-note" id="pzrM">* The photographer is not told who reported.</p><div class="pzr-row"><button type="button" data-x>Cancel</button><button type="submit" class="go">Send report</button></div></form>';
      }
      D.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || (e.target.hasAttribute && e.target.hasAttribute('data-x'))) close(); });
      var f = dlg.querySelector('form');
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault(); var reason = dlg.querySelector('#pzrR').value, notes = dlg.querySelector('#pzrN').value.trim(), btn = f.querySelector('.go'), m = dlg.querySelector('#pzrM');
        if (!reason) { m.textContent = '* Please choose a reason.'; return; } btn.disabled = true;
        var fd = new FormData(); fd.append('csrf_token', csrf); fd.append('reason', reason); fd.append('notes', notes);
        var url;
        if (o.ent === 'gallery') { url = '/report_image'; fd.append('image_id', o.id); } else { url = '/report_content'; fd.append('ent', o.ent); fd.append('id', o.id); fd.append('page', location.href.split('#')[0]); }
        fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.success) { f.innerHTML = '<h2>Thank you</h2><p>' + (d.duplicate ? 'You already reported this photo. We are looking at it.' : 'Your report was sent. Our team will review it.') + '</p><div class="pzr-row"><button type="button" class="go" data-x>Close</button></div>'; }
          else { btn.disabled = false; m.textContent = '* ' + (d && d.error === 'login' ? 'Please log in first.' : 'The report could not be sent. Please try again.'); }
        }).catch(function () { btn.disabled = false; m.textContent = '* The report could not be sent. Please try again.'; });
      });
      dlg.showModal();
    });
  }
  function ref(el) {
    var ent = el.getAttribute('data-imgt-ent'), id = el.getAttribute('data-imgt-id');
    if (!ent || !id) { ent = el.getAttribute('data-tt'); id = el.getAttribute('data-ti'); }
    return ent && /^\d+$/.test(id || '') ? { ent: ent, id: +id } : null;
  }
  function attach(root) {
    css(); (root || D).querySelectorAll('[data-imgt-id][data-imgt-ent],[data-tt][data-ti]').forEach(function (el) {
      if (el.__pzr || el.closest('.pzv, .pzg-no-report')) return; var r = ref(el); if (!r) return; el.__pzr = 1;
      var host = el.classList.contains('mc-card') ? el.querySelector('.mc-photo') || el : el;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.classList.add('pzr-host');
      var b = D.createElement('button'); b.type = 'button'; b.className = 'pzr-btn'; b.textContent = 'Report'; b.setAttribute('aria-label', 'Report this photo');
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(r); });
      b.addEventListener('keydown', function (e) { e.stopPropagation(); });
      host.appendChild(b);
    });
    var mm = D.getElementById('mmMainImg');   // the merit winner page
    if (mm && !mm.__pzr) { mm.__pzr = 1; var ent = mm.getAttribute('data-imgt-ent'), id = mm.getAttribute('data-imgt-view'); var par = mm.parentElement;
      if (ent && /^\d+$/.test(id || '') && par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.classList.add('pzr-host'); var b = D.createElement('button'); b.type = 'button'; b.className = 'pzr-btn'; b.textContent = 'Report'; b.addEventListener('click', function () { open({ ent: ent, id: +id }); }); par.appendChild(b); } }
  }
  W.PZReport = { open: open, attach: attach };
  function init() { attach(); try { new MutationObserver(function () { clearTimeout(init.t); init.t = setTimeout(attach, 200); }).observe(D.body, { childList: true, subtree: true }); } catch (e) { } }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})(window, document);
