/* ============================================================
   BUY PACKAGE (Pro Local, bKash)
   Every price and period comes from window.PZG_BUY, which the
   page builds from the same PHP constants the server validates
   against. This file never hardcodes a price or a date.
============================================================ */

(function () {
  'use strict';

  var cfg = window.PZG_BUY || {};

  function $(id) { return document.getElementById(id); }
  function money(n) { return 'BDT ' + Number(n).toLocaleString('en-US'); }
  function periodText(m) { return m + (m === 1 ? ' month' : ' months'); }

  /* ── Plan summary ─────────────────────────────────────────── */
  var PLANS = {
    monthly: { label: 'Monthly', price: cfg.monthly, months: cfg.monthlyMonths },
    yearly:  { label: 'Yearly',  price: cfg.yearly,  months: cfg.yearlyMonths }
  };

  function selectedPlan() {
    var r = document.querySelector('input[name="plan_type"]:checked');
    return r && PLANS[r.value] ? r.value : 'monthly';
  }

  function setText(id, value) { var el = $(id); if (el) el.textContent = value; }

  function renderPlan() {
    var key = selectedPlan();
    var plan = PLANS[key];
    if (!plan) return;

    ['monthly', 'yearly'].forEach(function (k) {
      var el = $('opt-' + k);
      if (el) el.classList.toggle('sel', k === key);
    });

    setText('sumPlan', 'Pro Local ' + plan.label);
    setText('sumPeriod', periodText(plan.months));
    setText('sumPeriodInline', periodText(plan.months));
    setText('sumTotal', money(plan.price));
    setText('payAmount', money(plan.price));

    var save = $('sumSaveRow');
    if (save) save.hidden = key !== 'yearly';

    // Only present when the member has time left to extend.
    if (cfg.preview && cfg.preview[key]) setText('sumEnd', cfg.preview[key]);
  }

  var radios = document.querySelectorAll('input[name="plan_type"]');
  for (var i = 0; i < radios.length; i++) radios[i].addEventListener('change', renderPlan);
  renderPlan();

  /* ── Validation ───────────────────────────────────────────── */
  var form = $('buyForm');

  function field(name) {
    var input = form.querySelector('[name="' + name + '"]');
    return { input: input, wrap: input ? input.closest('.fi') : null };
  }

  function setError(name, message) {
    var f = field(name);
    if (!f.wrap) return;
    var err = f.wrap.querySelector('.err');
    if (message) {
      f.wrap.classList.add('invalid');
      if (err) err.textContent = message;
      f.input.setAttribute('aria-invalid', 'true');
    } else {
      f.wrap.classList.remove('invalid');
      if (err) err.textContent = '';
      f.input.removeAttribute('aria-invalid');
    }
  }

  var BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
  var TRX = /^[A-Za-z0-9]{6,20}$/;

  function validate() {
    var firstBad = null;
    function bad(name, msg) { setError(name, msg); if (!firstBad) firstBad = field(name).input; }

    var name = form.elements['full_name'].value.trim();
    var phone = form.elements['bkash_phone'].value.replace(/[\s\-()]/g, '');
    var trx = form.elements['ref_number'].value.trim();

    setError('full_name', ''); setError('bkash_phone', ''); setError('ref_number', '');

    if (!name) bad('full_name', 'Enter your full name.');
    if (!BD_PHONE.test(phone)) bad('bkash_phone', 'Enter the number you paid from, like 01XXXXXXXXX.');
    if (trx && !TRX.test(trx)) bad('ref_number', 'Use 6 to 20 letters and numbers, exactly as in your bKash SMS.');

    if (firstBad) { firstBad.focus(); return false; }
    return true;
  }

  if (form) {
    ['full_name', 'bkash_phone', 'ref_number'].forEach(function (n) {
      var f = field(n);
      if (f.input) f.input.addEventListener('input', function () { setError(n, ''); });
    });

    var trxInput = form.elements['ref_number'];
    if (trxInput) trxInput.addEventListener('input', function () {
      var pos = trxInput.selectionStart;
      trxInput.value = trxInput.value.toUpperCase().replace(/\s/g, '');
      try { trxInput.setSelectionRange(pos, pos); } catch (e) { /* not supported on some inputs */ }
    });

    form.addEventListener('submit', function (e) {
      if (!validate()) { e.preventDefault(); return; }
      var btn = $('submitBtn');
      if (btn) btn.disabled = true;
      setText('submitTxt', 'Submitting…');
    });

    // Coming back with the browser's Back button must not leave the button stuck.
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      var btn = $('submitBtn');
      if (btn && !btn.hasAttribute('data-locked')) btn.disabled = false;
      setText('submitTxt', btn && btn.getAttribute('data-label') ? btn.getAttribute('data-label') : 'Submit request');
    });
  }

  /* ── Copy the bKash number ───────────────────────────────── */
  var copyBtn = $('copyNumBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var number = cfg.bkashNumber || '';
      var original = copyBtn.innerHTML;

      function done() {
        copyBtn.classList.add('done');
        copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied';
        setTimeout(function () { copyBtn.classList.remove('done'); copyBtn.innerHTML = original; }, 2000);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = number; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { window.prompt('Copy this number:', number); }
        document.body.removeChild(ta);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(number).then(done).catch(fallback);
      } else {
        fallback();
      }
    });
  }

  /* ── Receipt PDF (opens the print dialog) ────────────────── */
  var dlBtn = $('downloadReceiptBtn');
  if (dlBtn) dlBtn.addEventListener('click', downloadReceipt);

  function downloadReceipt() {
    var el = $('receiptEl');
    if (!el) return;
    var w = window.open('', '_blank', 'width=560,height=800');
    if (!w) { alert('Allow pop-ups for this site to download your receipt.'); return; }

    var css = [
      '*{box-sizing:border-box;margin:0;padding:0}',
      'body{padding:32px 16px;background:#f2f2f4;display:flex;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
      '.receipt{width:100%;max-width:500px;background:#fff;color:#0a0a0a;border:1px solid #e3e3e6;border-radius:10px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.12)}',
      '.receipt-top{padding:22px 24px 18px;text-align:center;background:#0a0a0a;border-bottom:3px solid #5851ec}',
      '.receipt-top-logo{height:26px;max-width:150px;width:auto;margin:0 auto 10px;object-fit:contain;display:block}',
      '.receipt-logo{font-size:1.15rem;font-weight:700;color:#fff}',
      '.receipt-sub{margin-top:5px;font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}',
      '.receipt-doc-meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:10px 24px;background:#f7f7f8;border-bottom:1px solid #e3e3e6;font-size:.7rem;color:#6b6b70}',
      '.receipt-doc-meta strong{color:#0a0a0a}',
      '.receipt-body{padding:24px 26px}',
      '.receipt-status{display:flex;justify-content:center;margin-bottom:18px}',
      '.receipt-status-badge{padding:6px 20px;border:1.5px solid #5851ec;border-radius:3px;font-size:.68rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#423bc9;background:#5851ec0d}',
      '.receipt-status-badge.badge-ok{border-color:#0a8a4a;color:#0a8a4a;background:#0a8a4a14}',
      '.receipt-status-badge.badge-danger{border-color:#b3401f;color:#b3401f;background:#b3401f0d}',
      '.receipt-status-badge.badge-warn{border-color:#8a5a00;color:#8a5a00;background:#d98a000f}',
      '.receipt-card-number{text-align:center;margin:6px 0;font-family:"Courier New",monospace;font-size:1.05rem;font-weight:700;letter-spacing:.14em;color:#0a0a0a;word-break:break-all}',
      '.receipt-card-label{text-align:center;margin-bottom:18px;font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;color:#949499}',
      '.receipt-divider{border:none;border-top:1px solid #e3e3e6;margin:16px 0}',
      '.receipt-section-label{margin-bottom:8px;font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#949499}',
      '.receipt-row{display:flex;justify-content:space-between;flex-wrap:wrap;gap:14px;padding:7px 0;border-bottom:1px dotted #e3e3e6;font-size:.82rem}',
      '.receipt-row:last-child{border-bottom:none}',
      '.receipt-row .rl{color:#6b6b70}',
      '.receipt-row .rv{color:#0a0a0a;font-weight:600;text-align:right;word-break:break-word}',
      '.receipt-row-total .rv{color:#423bc9;font-weight:700}',
      '.receipt-warning{margin:18px 0;padding:13px 16px;border:1px solid #5851ec33;border-left:4px solid #5851ec;border-radius:4px;background:#5851ec0d;font-size:.78rem;line-height:1.65;color:#423bc9}',
      '.receipt-warning strong{color:#0a0a0a}',
      '.receipt-thanks{text-align:center;padding:14px 0 4px;font-size:.84rem;color:#0a0a0a}',
      '.receipt-legal-note{margin-top:16px;padding-top:14px;border-top:1px solid #e3e3e6;font-size:.7rem;line-height:1.7;color:#949499}',
      '.receipt-footer{padding:14px 24px;text-align:center;background:#0a0a0a}',
      '.receipt-footer p{margin:2px 0;font-size:.64rem;letter-spacing:.04em;color:rgba(255,255,255,.45)}',
      '@media print{body{background:#fff;padding:0}.receipt{box-shadow:none;border:1px solid #ccc}}'
    ].join('');

    var nonceAttr = window.pzgNonce ? ' nonce="' + window.pzgNonce + '"' : '';
    var doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>PhotoZone Graphy — Membership Receipt</title>'
      + '<style' + nonceAttr + '>' + css + '</style></head><body>' + el.outerHTML
      + '<script' + nonceAttr + '>'
      + 'function go(){setTimeout(function(){window.print();},80);}'
      + 'var im=document.querySelector(".receipt-top-logo");'
      + 'if(im&&!im.complete){im.addEventListener("load",go);im.addEventListener("error",go);setTimeout(go,1500);}'
      + 'else{window.onload=go;}'
      + '<\/script></body></html>';

    w.document.open();
    w.document.write(doc);
    w.document.close();
  }

})();
