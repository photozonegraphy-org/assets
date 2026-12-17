/**
 * tools-nudge.js  (PhotoZone Graphy)   Plans nudge for the open-source TOOLS pages only (/tools/, not /cloud-tools/)
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/tools-nudge.js
 *   <script defer src="https://cdn.photozonegraphy.com/js/tools-nudge.js"></script>   (put it BEFORE support-nudge.js)
 *
 * WHAT IT DOES
 *   A calm, once-a-day plans card for people using a tool. It says plainly that these open-source tools are free forever, and the
 *   biggest button is "Continue to the tool", so nobody thinks the tool they came for is paid.
 *   Plans, prices (US$ or taka for Bangladesh) and limits come from /auth/status.php ("plans"), the same data as the limit nudge.
 *
 * WHO SEES IT       Logged-out visitors and free members. Never paid members. If status.php can't tell, nothing shows.
 * HOW OFTEN         Once per calendar day per browser (counted when it is shown, so closing it never brings it back the same day).
 * WHERE             Only on /tools/ pages (CONFIG.PATH). On every other page the normal support-nudge.js runs.
 *                   Any page that loads this file also tells support-nudge.js to stay quiet, so people never get two prompts.
 * CLOSING IT        The X, Escape, a click outside, "Continue to the tool, it's free" and "Skip" all just close it.
 *
 * TEST IN THE CONSOLE   PZGToolsNudge.show()   forces it open now      PZGToolsNudge.reset()   forget today's showing
 */
(function () {
  'use strict';
  if (window.__pzgToolsNudgeLoaded) return;
  window.__pzgToolsNudgeLoaded = true;
  window.__pzgToolsNudge = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    PATH: /^\/tools(\/|$)/i,
    SKIP: /^\/tools\/(deactivation_scan|pfp_)/i,      // admin utilities that live in /tools/
    statusUrl: '/auth/status.php',
    storageKey: 'pzg_tools_nudge_v1',
    delayMs: 7000,
    statusTimeoutMs: 3000,
    plansUrl: '/membership?utm_source=site&utm_medium=tools_nudge&utm_campaign=tools',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shownToday() { try { return localStorage.getItem(CONFIG.storageKey) === today(); } catch (e) { return false; } }
  function markShown() { try { localStorage.setItem(CONFIG.storageKey, today()); } catch (e) { /* private mode: may show again, harmless */ } }
  function isBangladeshTz() { try { return /^Asia\/(Dhaka|Dacca)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return false; } }
  function getStatus() {
    return Promise.race([
      fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, CONFIG.statusTimeoutMs); })
    ]);
  }

  var CSS = '' +
'.ptn-ov{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(16,18,22,.5);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .25s ease;font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased;}' +
'.ptn-ov *{box-sizing:border-box;}.ptn-ov.ptn-in{opacity:1;}' +
'.ptn-card{position:relative;width:100%;max-width:760px;max-height:92vh;overflow:auto;background:#fff;color:#181818;border-radius:20px;padding:30px 30px 22px;outline:none;box-shadow:0 0 0 1px rgba(18,22,32,.06),0 30px 70px -20px rgba(18,22,32,.4);transform:translateY(12px);transition:transform .35s cubic-bezier(.2,.8,.2,1);}' +
'.ptn-ov.ptn-in .ptn-card{transform:none;}' +
'.ptn-x{position:absolute;top:12px;right:12px;width:38px;height:38px;border:0;border-radius:50%;background:#f1f1f1;color:#3c3c3c;display:grid;place-items:center;cursor:pointer;padding:0;}' +
'.ptn-x:hover{background:#e6e6e6;color:#000;}.ptn-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;}' +
'.ptn-logo{display:block;height:22px;width:auto;margin:0 0 16px;}' +
'.ptn-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:#def3e6;color:#14402b;font-size:12px;font-weight:800;}' +
'.ptn-chip svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;}' +
'.ptn-t{margin:12px 44px 8px 0;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-.02em;}' +
'.ptn-l{margin:0 0 20px;font-size:14.5px;line-height:1.6;color:#555;max-width:600px;}' +
'.ptn-top{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 22px;}' +
'.ptn-go{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 24px;border:0;border-radius:12px;background:#111418;color:#fff;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;}' +
'.ptn-go:hover{background:#2b3342;}' +
'.ptn-skip{min-height:46px;padding:0 18px;border:1px solid #e1e1e1;border-radius:12px;background:#fff;color:#3c3c3c;font:inherit;font-size:14px;font-weight:700;cursor:pointer;}' +
'.ptn-skip:hover{background:#f6f6f6;}' +
'.ptn-sec{margin:0 0 10px;font-size:12.5px;font-weight:800;color:#666;text-transform:uppercase;letter-spacing:.05em;}' +
'.ptn-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:0 0 14px;padding:0;list-style:none;}' +
'.ptn-plans li{border:1px solid #e8e8e8;border-radius:14px;padding:14px;background:#fafafa;}' +
'.ptn-pn{font-size:15px;font-weight:800;}.ptn-pp{margin:2px 0 10px;font-size:13px;color:#555;}.ptn-pp b{font-size:20px;color:#111418;}' +
'.ptn-plans ul{margin:0;padding:0;list-style:none;font-size:12.5px;line-height:1.45;color:#444;}.ptn-plans ul li{border:0;padding:3px 0;background:none;}' +
'.ptn-more{display:inline-block;font-size:13.5px;font-weight:700;color:#111418;text-decoration:underline;text-underline-offset:3px;}' +
'.ptn-fine{margin:16px 0 0;padding-top:12px;border-top:1px solid #f0f0f0;font-size:11.5px;line-height:1.6;color:#838383;}.ptn-fine a{color:#111418;text-decoration:underline;}' +
'body.ptn-lock{overflow:hidden;}' +
'@media (max-width:560px){.ptn-card{padding:24px 18px 18px;border-radius:16px;}.ptn-t{font-size:21px;}.ptn-go,.ptn-skip{flex:1 1 100%;}}' +
'@media (prefers-reduced-motion:reduce){.ptn-ov,.ptn-card{transition:none;}}';

  function pick(rows, key) { for (var i = 0; i < rows.length; i++) if (rows[i][0] === key) return rows[i][1]; return ''; }

  function plansHtml(P) {
    var bd = P.country ? P.country === 'BD' : isBangladeshTz();
    var items = P.order.map(function (k) {
      var p = P.plans[k], local = bd && p.bdt != null, price, per = '/month';
      if (local) price = '\u09f3' + Number(p.bdt).toLocaleString();
      else { var u = p.usd || {}; var v = u.monthly != null ? u.monthly : u.yearly; if (v == null) return ''; if (u.monthly == null) per = '/year'; price = 'US$' + Number(v).toFixed(2); }
      var rows = (p.rows || []), lines = ['cloud', 'transfer', 'ai', 'hosting'].map(function (r) { return pick(rows, r); }).filter(Boolean);
      return '<li><div class="ptn-pn">' + esc(p.label) + '</div><div class="ptn-pp"><b>' + esc(price) + '</b>' + per + '</div><ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></li>';
    }).join('');
    return { html: items, bd: bd };
  }

  var isOpen = false;
  function show(P) {
    if (isOpen) return;
    isOpen = true;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css'; document.head.appendChild(l);
    }
    var pl = P && P.plans && P.order && P.order.length ? plansHtml(P) : null;
    var href = pl && pl.bd && P.urls && P.urls.bd ? P.urls.bd + '?utm_source=site&utm_medium=tools_nudge&utm_campaign=tools' : CONFIG.plansUrl;
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="ptn-ov" role="presentation"><div class="ptn-card" role="dialog" aria-modal="true" aria-labelledby="ptnT" tabindex="-1">' +
        '<button type="button" class="ptn-x" aria-label="Close and keep using the tool"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
        '<img class="ptn-logo" src="' + CONFIG.logoUrl + '" alt="PhotoZone Graphy">' +
        '<span class="ptn-chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Free forever · Open source</span>' +
        '<h2 class="ptn-t" id="ptnT">This tool is free forever</h2>' +
        '<p class="ptn-l">Every tool in PhotoZone Tools is open source and runs in your browser. It is free, with no account and no payment, and it always will be. Our membership plans are optional and are for PhotoZone Cloud, Transfer, AI and hosting, not for this tool. We show this once a day.</p>' +
        '<div class="ptn-top"><button type="button" class="ptn-go" id="ptnGo">Continue to the tool</button><button type="button" class="ptn-skip" id="ptnSkip">Skip</button>' +
        (pl && pl.html ? '' : '<a class="ptn-more" href="' + esc(href) + '">See membership plans</a>') + '</div>' +
        (pl && pl.html ? '<p class="ptn-sec">Optional: PhotoZone membership plans</p><ul class="ptn-plans">' + pl.html + '</ul><a class="ptn-more" href="' + esc(href) + '">Compare all plans</a>' : '') +
        '<p class="ptn-fine">Terms apply, see our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and <a href="' + CONFIG.refundUrl + '" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>.</p>' +
      '</div></div>';
    var ov = wrap.firstChild, card = ov.querySelector('.ptn-card'), prev = document.activeElement, closed = false;
    function close(reason) {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', onKey, true);
      ov.classList.remove('ptn-in'); document.body.classList.remove('ptn-lock'); isOpen = false;
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 280);
      try { if (prev && prev.focus) prev.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      try { window.dispatchEvent(new CustomEvent('pzg:tools-nudge', { detail: { action: reason } })); } catch (e) { /* old browsers */ }
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button'); if (!f.length) return;
      var a = document.activeElement, first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    ov.querySelector('.ptn-x').addEventListener('click', function () { close('dismissed'); });
    ov.querySelector('#ptnGo').addEventListener('click', function () { close('continue'); });
    ov.querySelector('#ptnSkip').addEventListener('click', function () { close('dismissed'); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close('dismissed'); });
    ov.querySelectorAll('a.ptn-more').forEach(function (a) { a.addEventListener('click', function () { close('plans'); }); });
    document.body.appendChild(ov); document.body.classList.add('ptn-lock');
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('ptn-in'); try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }); });
    try { window.dispatchEvent(new CustomEvent('pzg:tools-nudge', { detail: { action: 'shown' } })); } catch (e) { /* old browsers */ }
  }

  function busyElsewhere() { return !!(window.__pzgLimitNudgeOpen || document.querySelector('.pzg-nudge-overlay, .ptn-ov')); }

  function run() {
    var path = window.location.pathname;
    if (!CONFIG.PATH.test(path) || CONFIG.SKIP.test(path) || shownToday()) return;
    getStatus().then(function (s) {
      if (!s || s.isPro !== false) return;                    // paid members, or not sure: stay quiet
      (function attempt(n) {
        if (shownToday()) return;
        if (document.hidden || busyElsewhere()) { if (n < 10) setTimeout(function () { attempt(n + 1); }, 6000); return; }
        markShown(); show(s.plans && s.plans.plans ? s.plans : null);
      })(0);
    });
  }

  window.PZGToolsNudge = {
    show: function () { getStatus().then(function (s) { show(s && s.plans && s.plans.plans ? s.plans : null); }); },
    reset: function () { try { localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };
  setTimeout(run, CONFIG.delayMs);
})();
