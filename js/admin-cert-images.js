/* Admin certificate form: upload (image or PDF) and delivery of PDF / PNG to the member's PhotoZone Cloud. */
(function () {
  'use strict';
  var form = document.getElementById('certForm'), P = window.PZCert;
  if (!form || !P) return;
  var $ = function (id) { return document.getElementById(id); };
  var idInput = $('certIdInput'), mainPdf = null, busy = false, token = null;
  function certId() { return idInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function say(el, text, bad) { if (!el) return; el.textContent = text; el.style.color = bad ? '#f08078' : ''; }

  var area = $('uploadArea'), input = $('certImageInput');
  if (area) area.addEventListener('click', function (e) { if (e.target !== input) input.click(); });
  window.handleDrop = function (e) { e.preventDefault(); area.classList.remove('drag'); if (e.dataTransfer.files[0]) window.handleFileSelect(e.dataTransfer.files[0]); };
  window.handleFileSelect = async function (file) {
    if (!file || busy) return;
    var status = $('uploadStatus'), label = $('uploadLabel');
    if (file.size > 30 * 1048576) return say(status, 'File too large. The maximum is 30 MB.', true);
    var id = certId();
    if (!id) return say(status, 'Enter a Certificate ID first, then choose the file again.', true);
    busy = true; $('certImageUrlField').value = ''; label.textContent = 'Working...';
    try {
      var canvas = await P.source(file);
      mainPdf = P.isPdf(file) ? file : null;
      var r = await P.publish(id, canvas, function (t) { say(status, t); });
      $('certImageUrlField').value = r.url; $('certImageVer').value = r.ver;
      var img = $('imgPreviewEl'); img.src = URL.createObjectURL(r.webp); $('imgPreview').style.display = 'block';
      label.textContent = 'Uploaded';
      say(status, 'Done. WebP ' + P.size(r.webp.size) + ', JPG ' + P.size(r.jpg.size) + (r.jpg.size < 500 * 1024 ? ' (this picture has little detail, so it stays under 500 KB)' : '') + '.');
    } catch (err) { label.textContent = 'Click or drag and drop a certificate image or PDF'; say(status, err.message, true); }
    busy = false;
  };

  /* ── cloud delivery: only from the two pickers below and only when the button is pressed. Nothing is taken from the main upload.
        The PDF and the PNG are sent exactly as chosen (best quality, no re-compression). If no PNG is chosen, one is made from the PDF at the highest DPI that fits. ── */
  var note = $('certCloudStatus'), pdfIn = $('certPdfInput'), pngIn = $('certPngInput');
  if (!note) return;
  function member() {
    var s = window.selectedIdentity, p = s && s.person ? s.person : null;
    var u = p ? (+p.user_id || (p.kind === 'account' ? +p.id : 0) || 0) : 0;
    return u || (+window.PZ_CERT_OWNER || 0);
  }
  async function head(file, n) { return new Uint8Array(await file.slice(0, n).arrayBuffer()); }
  async function checkPdf(f) { var h = await head(f, 5); if (String.fromCharCode.apply(null, h) !== '%PDF-') throw new Error('"' + f.name + '" is not a PDF file.'); }
  async function checkPng(f) { var h = await head(f, 4); if (!(h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47)) throw new Error('"' + f.name + '" is not a PNG file.'); }
  function showPicked(inp, label) {
    var f = inp.files[0], el = inp.parentNode.querySelector('.fn');
    if (!el) return;
    if (!el.getAttribute('data-d')) el.setAttribute('data-d', el.textContent);
    el.textContent = f ? label + ' chosen: ' + f.name + ' (' + P.size(f.size) + ')' : el.getAttribute('data-d');
  }
  pdfIn.addEventListener('change', function () { showPicked(pdfIn, 'PDF'); });
  pngIn.addEventListener('change', function () { showPicked(pngIn, 'PNG'); });
  async function cloud(body) {
    if (!token) token = (await (await fetch('/cloud/api/cert-delivery.php?mode=token', { credentials: 'same-origin' })).json()).token;
    var r = await fetch('/cloud/api/cert-delivery.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': token || '' }, body: JSON.stringify(body) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || j.success === false || j.error) throw new Error(j.error || 'Cloud delivery failed (HTTP ' + r.status + ').');
    return j;
  }
  async function pngFrom(file) {
    var steps = [300, 200, 150];
    for (var i = 0; i < steps.length; i++) {
      var b = await P.encode(await P.pdfCanvas(file, { dpi: steps[i] }), 'image/png');
      if (b.size < 49 * 1048576) return b;
    }
    throw new Error('The PNG made from this PDF is larger than 49 MB. Choose a PNG file yourself.');
  }
  async function deliver() {
    var uid = member(), id = certId();
    if (!id) throw new Error('Enter the Certificate ID.');
    if (!window.PZ_CERT_SAVED) throw new Error('Save the certificate first, with the member linked. Then open it again and send the files.');
    if (!uid) throw new Error('Link a member account to this certificate first.');
    var pdf = pdfIn.files[0] || null, png = pngIn.files[0] || null;
    var wantPdf = $('certSendPdf').checked, wantPng = $('certSendPng').checked;
    if (!wantPdf && !wantPng) throw new Error('Tick PDF, PNG or both.');
    if (wantPdf && !pdf) throw new Error('Choose the PDF file in the PDF box above, or untick "Send the PDF".');
    if (wantPng && !png && !pdf) throw new Error('Choose the PNG file in the PNG box, or choose a PDF to make it from.');
    if (pdf && (wantPdf || !png)) await checkPdf(pdf);
    if (png) await checkPng(png);
    var items = [];
    if (wantPdf) items.push({ kind: 'pdf', blob: pdf });
    if (wantPng) {
      if (!png) say(note, 'Making the PNG from the PDF...');
      items.push({ kind: 'png', blob: png || await pngFrom(pdf) });
    }
    for (var i = 0; i < items.length; i++) {           // a small thumbnail so the file has a picture in the member's Cloud
      say(note, 'Preparing the ' + items[i].kind.toUpperCase() + '...');
      var c = items[i].kind === 'png' ? await P.imageCanvas(items[i].blob) : await P.pdfCanvas(items[i].blob, { longEdge: 480 });
      items[i].pv = await P.encode(P.scaled(c, 480), 'image/webp', 0.6);
      if (items[i].pv.size > 38 * 1024) items[i].pv = await P.encode(P.scaled(c, 360), 'image/webp', 0.45);
    }
    say(note, 'Reserving space...');
    var plan = (await cloud({ action: 'prepare', user_id: uid, certificate_id: id, files: items.map(function (x) { return { kind: x.kind, size: x.blob.size, preview_size: x.pv.size }; }) })).plan;
    var ids = plan.map(function (p) { return p.file_id; });
    try {
      for (var n = 0; n < plan.length; n++) {
        var p = plan[n], it = items.filter(function (x) { return x.kind === p.kind; })[0];
        say(note, 'Uploading the ' + p.kind.toUpperCase() + ' (' + P.size(it.blob.size) + ')...');
        var up = await fetch(p.upload_url, { method: 'PUT', headers: { 'Content-Type': p.content_type }, body: it.blob });
        if (!up.ok) throw new Error('Upload of the ' + p.kind.toUpperCase() + ' failed.');
        if (p.preview_url) { var pr = await fetch(p.preview_url, { method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: it.pv }); if (!pr.ok) throw new Error('Upload of the ' + p.kind.toUpperCase() + ' picture failed.'); }
      }
      var done = await cloud({ action: 'finalize', user_id: uid, certificate_id: id, file_ids: ids, notify: true });
      say(note, 'Delivered: ' + (done.delivered || []).join(', ') + '. The member was told by notification and email.');
    } catch (e) {
      try { await cloud({ action: 'abort', user_id: uid, certificate_id: id, file_ids: ids }); } catch (x) { }
      throw e;
    }
  }
  $('certSendNow').addEventListener('click', async function () {
    if (busy) return; busy = true; this.disabled = true;
    try { await deliver(); } catch (e) { say(note, e.message, true); }
    busy = false; this.disabled = false;
  });
  (async function already() {
    if (!certId()) return;
    try {
      var j = await (await fetch('/cloud/api/cert-delivery.php?mode=status&cert=' + encodeURIComponent(certId()), { credentials: 'same-origin' })).json();
      var fl = j.files || (j.data && j.data.files) || [];
      if (fl.length) say(note, 'Already in the Cloud: ' + fl.map(function (f) { return f.original_name; }).join(', ') + '. Sending again replaces them.');
    } catch (e) { }
  })();
})();
