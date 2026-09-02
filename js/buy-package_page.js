/* ============================================================
   BUY PACKAGE — cart logic, country toggle, AI token calculator,
   extras cart. All pricing comes from window.PRICING, injected
   server-side from the same PHP constants used to validate and
   store submissions — this file never hardcodes a price.
============================================================ */

(function () {
  'use strict';

  var isForeign = document.getElementById('fg_hidden').value === '1';
  var selectedPlan = 'monthly'; // 'monthly' | 'yearly' (local only; foreign is always yearly)
  var useTrial = false;
  var selectedAiModel = null;
  var aiMode = 'monthly'; // 'monthly' | 'topup'
  var aiTokensMillions = 0;

  function fmt(n) {
    return (Math.round(n * 100) / 100).toFixed(2);
  }

  function modelRate(modelKey, foreign) {
    var m = PRICING.aiModels[modelKey];
    if (!m) return 0;
    return foreign ? m.usd_per_million : m.bdt_per_million;
  }

  function currencyLabel(foreign) {
    return foreign ? 'EUR' : 'BDT';
  }

  /* ── Country switch ── */
  function setForeign(fg) {
    isForeign = fg;
    document.getElementById('fg_hidden').value = fg ? '1' : '0';
    document.getElementById('csLocal').classList.toggle('active', !fg);
    document.getElementById('csForeign').classList.toggle('active', fg);

    document.getElementById('planGridLocal').style.display = fg ? 'none' : 'grid';
    document.getElementById('planGridForeign').style.display = fg ? 'grid' : 'none';

    document.getElementById('bdPaymentFields').style.display = fg ? 'none' : 'grid';
    document.getElementById('foreignPaymentNote').style.display = fg ? 'flex' : 'none';
    document.getElementById('bp-input').required = !fg;

    document.getElementById('bkash-section').style.display = fg ? 'none' : 'block';
    document.getElementById('foreignInfoPanel').style.display = fg ? 'block' : 'none';

    // AI rate display swap
    document.querySelectorAll('.ai-model-rate').forEach(function (el) {
      el.classList.toggle('show-foreign', fg);
    });

    if (fg) selectedPlan = 'yearly'; // foreign is yearly-only

    document.getElementById('plan_hidden').value = fg ? 'foreigner_paid' : selectedPlan;
    updateCart();
  }

  document.getElementById('csLocal').addEventListener('click', function () { setForeign(false); });
  document.getElementById('csForeign').addEventListener('click', function () { setForeign(true); });

  /* ── Plan selection (local only) ── */
  window.setPlan = function (v) {
    selectedPlan = v;
    document.getElementById('plan_hidden').value = v;
    document.getElementById('opt-monthly').classList.toggle('sel', v === 'monthly');
    document.getElementById('opt-yearly').classList.toggle('sel', v === 'yearly');
    updateCart();
  };

  /* ── Trial ── */
  window.activateTrial = function () {
    if (!PRICING.trialEligible) return;
    useTrial = true;
    document.getElementById('trial_hidden').value = '1';
    document.getElementById('submitTxt').textContent = 'Start Free Trial';
    updateCart();
    document.getElementById('buyForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ── AI model selection ── */
  window.setAiModel = function (key) {
    selectedAiModel = key;
    document.getElementById('ai_model_hidden').value = key;
    document.querySelectorAll('.ai-model-opt').forEach(function (el) {
      el.classList.toggle('sel', el.dataset.model === key);
    });
    document.getElementById('aiTokenPanel').style.display = 'block';
    updateTokenPrice();
    updateCart();
  };

  window.setAiMode = function (mode) {
    aiMode = mode;
    document.getElementById('ai_mode_hidden').value = mode;
    document.getElementById('amMonthlyBtn').classList.toggle('active', mode === 'monthly');
    document.getElementById('amTopupBtn').classList.toggle('active', mode === 'topup');
    document.getElementById('aiModeHint').textContent = mode === 'monthly'
      ? 'Renews with your membership each cycle. Cancel anytime.'
      : 'One-time purchase. Tokens are added once and used until gone.';
    updateCart();
  };

  window.setTokenTier = function (millions) {
    document.getElementById('tokenInput').value = millions;
    aiTokensMillions = millions;
    document.querySelectorAll('.tier-btn').forEach(function (btn) {
      btn.classList.toggle('active', parseFloat(btn.dataset.millions) === millions);
    });
    updateTokenPrice();
    updateCart();
  };

  window.onTokenInputChange = function (val) {
    aiTokensMillions = Math.max(0, parseFloat(val) || 0);
    document.getElementById('ai_tokens_hidden').value = aiTokensMillions;
    document.querySelectorAll('.tier-btn').forEach(function (btn) {
      btn.classList.toggle('active', parseFloat(btn.dataset.millions) === aiTokensMillions);
    });
    updateTokenPrice();
    updateCart();
  };

  function updateTokenPrice() {
    document.getElementById('ai_tokens_hidden').value = aiTokensMillions;
    if (!selectedAiModel) { document.getElementById('tokenInputPrice').textContent = '= 0.00'; return; }
    var rate = modelRate(selectedAiModel, isForeign);
    var price = aiTokensMillions * rate;
    document.getElementById('tokenInputPrice').textContent = '= ' + fmt(price) + ' ' + currencyLabel(isForeign);
  }

  /* ── Membership + AI cart ── */
  function membershipAmount() {
    if (useTrial) return 0;
    if (isForeign) return PRICING.foreignYearly;
    return selectedPlan === 'yearly' ? PRICING.localYearly : PRICING.localMonthly;
  }

  function aiAmount() {
    if (!selectedAiModel || aiTokensMillions <= 0) return 0;
    return aiTokensMillions * modelRate(selectedAiModel, isForeign);
  }

  function updateCart() {
    var cur = currencyLabel(isForeign);
    var memAmt = membershipAmount();

    var memLabel = useTrial
      ? ('Free ' + PRICING.trialDays + '-Day Trial')
      : (isForeign ? 'Pro Foreign — Yearly' : ('Pro Local — ' + (selectedPlan === 'yearly' ? 'Yearly' : 'Monthly')));

    document.getElementById('cartLineMembership').querySelector('.cart-line-label').textContent = memLabel;
    document.getElementById('cartMembershipVal').textContent = useTrial ? 'Free' : (fmt(memAmt) + ' ' + cur);

    var aiAmt = aiAmount();
    var aiLine = document.getElementById('cartLineAi');
    if (selectedAiModel && aiTokensMillions > 0) {
      aiLine.style.display = 'flex';
      var modelLabel = PRICING.aiModels[selectedAiModel].label;
      document.getElementById('cartAiLabel').textContent = modelLabel + ' — ' + aiTokensMillions + 'M (' + (aiMode === 'topup' ? 'top-up' : 'monthly') + ')';
      document.getElementById('cartAiVal').textContent = fmt(aiAmt) + ' ' + cur;
    } else {
      aiLine.style.display = 'none';
    }

    document.getElementById('cartLineTrial').style.display = useTrial ? 'flex' : 'none';

    var total = memAmt + aiAmt;
    document.getElementById('cartTotalVal').textContent = (useTrial && aiAmt === 0) ? 'Free' : (fmt(total) + ' ' + cur);
  }

  /* ── Extras cart (certificates / invoices / indexing) ── */
  var extrasQty = { certificate: 0, invoice: 0, indexing: 0 };
  var extrasFg = isForeign;

  window.adjustQty = function (type, delta) {
    var input = document.getElementById('qty' + type.charAt(0).toUpperCase() + type.slice(1));
    var v = Math.max(0, (parseInt(input.value, 10) || 0) + delta);
    input.value = v;
    extrasQty[type] = v;
    updateExtrasCart();
  };

  window.onQtyInput = function (type, val) {
    var v = Math.max(0, parseInt(val, 10) || 0);
    extrasQty[type] = v;
    updateExtrasCart();
  };

  function extrasLineTotal(type) {
    var qty = extrasQty[type];
    if (qty <= 0) return 0;
    if (type === 'certificate') {
      var unit = extrasFg ? PRICING.certForeignUsd : PRICING.certBdBdt;
      return qty * unit;
    }
    if (type === 'invoice') {
      return qty * PRICING.invoiceUsd;
    }
    if (type === 'indexing') {
      if (extrasFg) return 0; // not yet priced for foreign
      return qty * PRICING.indexingTopupBdBdt;
    }
    return 0;
  }

  function updateExtrasCart() {
    var cur = extrasFg ? 'USD' : 'BDT';
    document.getElementById('certLineTotal').textContent = fmt(extrasLineTotal('certificate')) + (extrasFg ? ' USD' : ' BDT');
    document.getElementById('invoiceLineTotal').textContent = fmt(extrasLineTotal('invoice')) + ' USD';
    document.getElementById('indexingLineTotal').textContent = fmt(extrasLineTotal('indexing')) + ' BDT';

    var certMinWarn = document.getElementById('certMinWarn');
    var certQty = extrasQty.certificate;
    var certBelowMin = extrasFg && certQty > 0 && certQty < PRICING.certForeignMinQty;
    certMinWarn.style.display = certBelowMin ? 'block' : 'none';

    var lines = [];
    var total = 0;

    if (extrasQty.certificate > 0 && !certBelowMin) {
      var certUnit = extrasFg ? PRICING.certForeignUsd : PRICING.certBdBdt;
      var certTotal = extrasLineTotal('certificate');
      total += certTotal;
      lines.push({ label: 'Certificate PDF × ' + extrasQty.certificate, val: fmt(certTotal) + ' ' + (extrasFg ? 'USD' : 'BDT') });
    }
    if (extrasQty.invoice > 0) {
      var invTotal = extrasLineTotal('invoice');
      total += invTotal;
      lines.push({ label: 'Manual invoice × ' + extrasQty.invoice, val: fmt(invTotal) + ' USD' });
    }
    if (extrasQty.indexing > 0 && !extrasFg) {
      var idxTotal = extrasLineTotal('indexing');
      total += idxTotal;
      lines.push({ label: 'Indexing +' + PRICING.indexingTopupBdQty + ' pack × ' + extrasQty.indexing, val: fmt(idxTotal) + ' BDT' });
    }

    var body = document.getElementById('extrasCartBody');
    if (lines.length === 0) {
      body.innerHTML = '<div class="cart-empty" id="extrasCartEmpty">Your cart is empty — add items on the left.</div>';
    } else {
      body.innerHTML = lines.map(function (l) {
        return '<div class="cart-line"><span class="cart-line-label">' + l.label + '</span><span class="cart-line-val">' + l.val + '</span></div>';
      }).join('');
    }
    // Extras order is single-currency (BDT for BD, USD for foreign) — indexing
    // (BDT-only) simply doesn't appear in a foreign cart, so summing is safe.
    document.getElementById('extrasCartTotalVal').textContent = fmt(total) + ' ' + (extrasFg ? 'USD' : 'BDT');

    var itemsPayload = [];
    if (extrasQty.certificate > 0 && !certBelowMin) itemsPayload.push({ type: 'certificate', qty: extrasQty.certificate });
    if (extrasQty.invoice > 0) itemsPayload.push({ type: 'invoice', qty: extrasQty.invoice });
    if (extrasQty.indexing > 0 && !extrasFg) itemsPayload.push({ type: 'indexing', qty: extrasQty.indexing });
    document.getElementById('extrasItemsHidden').value = JSON.stringify(itemsPayload);

    document.getElementById('extrasSubmitBtn').disabled = itemsPayload.length === 0;
  }

  function setExtrasForeign(fg) {
    extrasFg = fg;
    document.getElementById('extrasFgHidden').value = fg ? '1' : '0';
    document.getElementById('certSubBd').style.display = fg ? 'none' : 'block';
    document.getElementById('certSubForeign').style.display = fg ? 'block' : 'none';
    document.getElementById('extrasBdPaymentFields').style.display = fg ? 'none' : 'grid';
    document.getElementById('extrasForeignNote').style.display = fg ? 'flex' : 'none';
    document.getElementById('indexingRowBd').style.display = fg ? 'none' : 'flex';
    document.getElementById('indexingForeignNote').style.display = fg ? 'block' : 'none';
    if (fg) { extrasQty.indexing = 0; document.getElementById('qtyIndexing').value = 0; }
    updateExtrasCart();
  }

  // Extras section mirrors the main country switch so the two stay
  // consistent without a second visible toggle.
  document.getElementById('csLocal').addEventListener('click', function () { setExtrasForeign(false); });
  document.getElementById('csForeign').addEventListener('click', function () { setExtrasForeign(true); });

  /* ── Form validation ── */
  document.getElementById('buyForm').addEventListener('submit', function (e) {
    var fn = document.getElementById('fn-input').value.trim();
    var bp = document.getElementById('bp-input');
    if (!fn) { e.preventDefault(); alert('Please enter your full name.'); return; }
    if (!isForeign && !useTrial && bp && !bp.value.trim()) { e.preventDefault(); alert('Please enter your bKash phone number.'); return; }
    var btn = document.getElementById('submitBtn');
    btn.disabled = true;
    document.getElementById('submitTxt').textContent = useTrial ? 'Starting…' : 'Submitting…';
  });

  document.getElementById('extrasForm').addEventListener('submit', function (e) {
    var items = document.getElementById('extrasItemsHidden').value;
    if (!items || items === '[]') { e.preventDefault(); alert('Your cart is empty.'); return; }
    var btn = document.getElementById('extrasSubmitBtn');
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Submitting…';
  });

  /* ── Copy bKash number ── */
  window.copyNum = function (btn) {
    navigator.clipboard.writeText('+8801577256859').then(function () {
      var o = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-check"></i> Copied';
      setTimeout(function () { btn.innerHTML = o; }, 2000);
    }).catch(function () { alert('+8801577256859'); });
  };

  /* ── Init ── */
  setForeign(isForeign);
  updateExtrasCart();

  /* ── Receipt PDF download (unchanged mechanism from the previous page) ── */
  window.downloadReceipt = function () {
    var el = document.getElementById('receiptEl'); if (!el) return;
    var w = window.open('', '_blank', 'width=560,height=800');
    if (!w) { alert('Please allow pop-ups to download your receipt.'); return; }

    var receiptCss = `
      * { box-sizing: border-box; }
      body {
        margin: 0; padding: 32px 16px; background: #f2f2f4;
        display: flex; justify-content: center;
        font-family: Georgia, 'Times New Roman', serif;
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
      }
      .receipt {
        width: 100%; max-width: 480px; margin: 0 auto;
        background: #fff; border: 1px solid #e3e3e6; border-radius: 8px;
        box-shadow: 0 8px 32px rgba(0,0,0,.15);
        overflow: hidden; color: #0a0a0a;
      }
      .receipt-top { background: #0a0a0a; padding: 22px 24px 18px; text-align: center; border-bottom: 3px solid #5851ec; }
      .receipt-top-logo { height: 26px; max-width: 150px; width: auto; margin: 0 auto 10px; object-fit: contain; display: block; }
      .receipt-logo { font-family: Georgia, serif; font-size: 1.15rem; font-weight: 700; color: #fff; letter-spacing: .01em; }
      .receipt-sub { font-size: .64rem; color: rgba(255,255,255,.6); letter-spacing: .16em; text-transform: uppercase; margin-top: 5px; font-family: Arial, sans-serif; }
      .receipt-doc-meta { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; padding: 10px 24px; background: #f7f7f8; border-bottom: 1px solid #e3e3e6; font-family: Arial, sans-serif; font-size: .66rem; color: #6b6b70; letter-spacing: .04em; }
      .receipt-doc-meta strong { color: #0a0a0a; }
      .receipt-body { padding: 24px 26px; }
      .receipt-status { display: flex; justify-content: center; margin-bottom: 18px; }
      .receipt-status-badge { padding: 6px 22px; border: 1.5px solid #5851ec; border-radius: 3px; font-size: .66rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #423bc9; background: #5851ec0d; font-family: Arial, sans-serif; }
      .receipt-status-badge.badge-ok { border-color: #0a8a4a; color: #0a8a4a; background: #0a8a4a1a; }
      .receipt-status-badge.badge-danger { border-color: #b3401f; color: #b3401f; background: #b3401f1a; }
      .receipt-card-number { text-align: center; margin: 6px 0 6px; font-family: 'Courier New', monospace; font-size: 1.05rem; font-weight: 700; letter-spacing: .14em; color: #0a0a0a; word-break: break-all; }
      .receipt-card-label { text-align: center; font-size: .6rem; color: #9494a3; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 18px; font-family: Arial, sans-serif; }
      .receipt-divider { border: none; border-top: 1px solid #e3e3e6; margin: 16px 0; }
      .receipt-section-label { font-family: Arial, sans-serif; font-size: .64rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #9494a3; margin-bottom: 10px; }
      .receipt-row { display: flex; justify-content: space-between; gap: 14px; padding: 6px 0; font-family: Arial, sans-serif; font-size: .8rem; flex-wrap: wrap; border-bottom: 1px dotted #e3e3e6; }
      .receipt-row:last-child { border-bottom: none; }
      .receipt-row .rl { color: #6b6b70; }
      .receipt-row .rv { color: #0a0a0a; font-weight: 600; text-align: right; word-break: break-word; }
      .receipt-warning { background: #5851ec0d; border: 1px solid #5851ec33; border-left: 4px solid #5851ec; border-radius: 4px; padding: 13px 16px; font-size: .76rem; color: #423bc9; line-height: 1.65; margin: 18px 0; font-family: Arial, sans-serif; }
      .receipt-warning strong { color: #0a0a0a; }
      .receipt-legal-note { font-family: Arial, sans-serif; font-size: .68rem; color: #9494a3; line-height: 1.7; margin: 16px 0 0; padding-top: 14px; border-top: 1px solid #e3e3e6; }
      .receipt-thanks { text-align: center; padding: 16px 0 4px; font-size: .82rem; color: #0a0a0a; font-family: Arial, sans-serif; }
      .receipt-thanks strong { color: #0a0a0a; }
      .receipt-footer { background: #0a0a0a; padding: 14px 24px; text-align: center; }
      .receipt-footer p { font-size: .62rem; color: rgba(255,255,255,.42); letter-spacing: .05em; font-family: Arial, sans-serif; margin: 2px 0; }
      @media print {
        body { background: #fff; padding: 0; }
        .receipt { box-shadow: none; border: 1px solid #ccc; }
      }
    `;

    var doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>PhotoZone Graphy — Membership Receipt</title>'
      + '<style>' + receiptCss + '</style></head><body>'
      + el.outerHTML
      + '<script>'
      + 'function go(){setTimeout(function(){window.print();},80);}'
      + 'var im=document.querySelector(".receipt-top-logo");'
      + 'if(im&&!im.complete){im.addEventListener("load",go);im.addEventListener("error",go);setTimeout(go,1500);}'
      + 'else{window.onload=go;}'
      + '<\/script>'
      + '</body></html>';

    w.document.open();
    w.document.write(doc);
    w.document.close();
  };

})();
