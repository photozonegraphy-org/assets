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
    s.textContent = '.pzr-btn{position:absolute;top:8px;left:8px;z-index:5;background:rgba(15,18,22,.8);color:#fff;border:0;border-radius:100px;padding:6px 12px;font:600 12px/1 inherit;font-family:inherit;cursor:pointer;opacity:0;transition:opacity .12s}' +
      '.pzr-host:hover>.pzr-btn,.pzr-host:focus-within>.pzr-btn,.pzr-btn:focus-visible{opacity:1}@media(hover:none){.pzr-btn{opacity:.92}}' +
      '.pzr-dlg{border:0;border-radius:20px;padding:0;max-width:470px;width:calc(100% - 24px);font-family:"Outfit",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f1216;background:#fff;box-shadow:0 24px 70px rgba(15,18,22,.35);overflow:hidden}.pzr-dlg::backdrop{background:rgba(8,10,14,.55);backdrop-filter:blur(5px)}' +
      '.pzr-in{display:flex;flex-direction:column;max-height:min(90vh,720px)}.pzr-h{display:flex;align-items:center;justify-content:space-between;padding:20px 22px 16px;border-bottom:1px solid #e5e7eb}.pzr-h h2{margin:0;font-size:1.22rem;font-weight:700;letter-spacing:-.015em}' +
      '.pzr-x{width:36px;height:36px;border-radius:50%;border:0;background:#fff;box-shadow:inset 0 0 0 1px #d3d7dd;cursor:pointer;font-size:16px;color:#0f1216}.pzr-x:hover{background:#f5f6f8}' +
      '.pzr-b{padding:18px 22px 22px;overflow-y:auto;scrollbar-width:none}.pzr-b::-webkit-scrollbar{display:none}.pzr-b p{margin:0 0 16px;color:#5f6772;font-size:.94rem;line-height:1.55}' +
      '.pzr-b h3{margin:0 0 10px;font-size:.98rem;font-weight:650}.pzr-ch{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
      '.pzr-ch label{position:relative;padding:8px 14px;border:1px solid #d3d7dd;border-radius:100px;font-size:.86rem;font-weight:600;color:#353b45;cursor:pointer;transition:background .15s,border-color .15s}.pzr-ch label:hover{background:#f5f6f8}' +
      '.pzr-ch input{position:absolute;opacity:0;width:1px;height:1px}.pzr-ch label:has(input:checked){background:#0f1216;border-color:#0f1216;color:#fff}.pzr-ch label:has(input:focus-visible){outline:2px solid #2855a0;outline-offset:2px}' +
      '.pzr-b textarea{width:100%;box-sizing:border-box;border:1px solid #d3d7dd;border-radius:12px;padding:11px 13px;font:inherit;font-size:.94rem;resize:vertical;min-height:84px;outline:none}.pzr-b textarea:focus{border-color:#0f1216;box-shadow:0 0 0 3px rgba(15,18,22,.08)}' +
      '.pzr-go{width:100%;height:48px;margin-top:14px;border:0;border-radius:100px;background:#0f1216;color:#fff;font:650 .96rem inherit;font-family:inherit;cursor:pointer}.pzr-go:hover{background:#1c2128}.pzr-go:disabled{opacity:.6;cursor:not-allowed}' +
      '.pzr-ghost{display:block;width:100%;height:46px;margin-top:10px;border:1px solid #d3d7dd;border-radius:100px;background:#fff;color:#0f1216;font:650 .94rem inherit;font-family:inherit;cursor:pointer;text-align:center;line-height:44px;text-decoration:none}' +
      '.pzr-note{margin:12px 0 0!important;color:#b3541e!important;font-size:.8rem!important}' +
      '@media(max-width:520px){.pzr-dlg{margin:auto auto 0;width:100%;max-width:none;border-radius:22px 22px 0 0}.pzr-h{padding:18px}.pzr-b{padding:16px 18px calc(20px + env(safe-area-inset-bottom))}}';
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
      var head = '<div class="pzr-h"><h2 id="pzrT">Report this photo</h2><button type="button" class="pzr-x" data-x aria-label="Close">&times;</button></div>';
      if (!loggedIn) {
        dlg.innerHTML = '<div class="pzr-in">' + head + '<div class="pzr-b"><p>Please log in to report a photo. It helps us stop misuse.</p><a class="pzr-go" style="display:block;text-align:center;line-height:48px;text-decoration:none" href="/auth/login?next=' + encodeURIComponent(location.pathname + location.search) + '">Log in</a><button type="button" class="pzr-ghost" data-x>Close</button></div></div>';
      } else {
        dlg.innerHTML = '<form class="pzr-in">' + head + '<div class="pzr-b"><p>Tell us what is wrong with this photo. Our team looks at every report.</p><h3>Reason</h3><div class="pzr-ch">' +
          REASONS.map(function (r) { return '<label><input type="radio" name="pzrR" value="' + r[0] + '">' + r[1] + '</label>'; }).join('') + '</div><h3>Details <span style="font-weight:400;color:#8a919c;font-size:.82rem">(optional)</span></h3><textarea id="pzrN" rows="3" maxlength="1500" placeholder="Anything that helps our team understand the issue"></textarea>' +
          '<button type="submit" class="pzr-go">Send report</button><p class="pzr-note" id="pzrM">* The photographer is not told who reported.</p></div></form>';
      }
      D.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || (e.target.hasAttribute && e.target.hasAttribute('data-x'))) close(); });
      var f = dlg.querySelector('form');
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault(); var rr = dlg.querySelector('input[name=pzrR]:checked'), reason = rr ? rr.value : '', notes = dlg.querySelector('#pzrN').value.trim(), btn = f.querySelector('.pzr-go'), m = dlg.querySelector('#pzrM');
        if (!reason) { m.textContent = '* Please choose a reason.'; return; } btn.disabled = true;
        var fd = new FormData(); fd.append('csrf_token', csrf); fd.append('reason', reason); fd.append('notes', notes);
        var url;
        if (o.ent === 'gallery') { url = '/report_image'; fd.append('image_id', o.id); } else { url = '/report_content'; fd.append('ent', o.ent); fd.append('id', o.id); fd.append('page', location.href.split('#')[0]); }
        fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.success) { f.querySelector('.pzr-b').innerHTML = '<h3 style="font-size:1.1rem">Thank you</h3><p>' + (d.duplicate ? 'You already reported this photo. Our team is looking at it.' : 'Your report was sent. Our team will review it.') + '</p><button type="button" class="pzr-go" data-x>Close</button>'; }
          else { btn.disabled = false; m.textContent = '* ' + (d && d.error === 'login' ? 'Please log in first.' : (d && d.error === 'rate_limited' ? 'Too many reports in a short time. Please try again later.' : 'The report could not be sent. Please try again.')); }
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
