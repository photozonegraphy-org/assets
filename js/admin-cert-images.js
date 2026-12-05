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

  /* ── cloud delivery: PDF and PNG are separate, either one or both. No WebP is sent. ── */
  var note = $('certCloudStatus'), pdfIn = $('certPdfInput'), pngIn = $('certPngInput');
  if (!note) return;
  function member() {
    var s = window.selectedIdentity;
    return s && s.person && s.person.kind === 'account' ? (+s.person.user_id || +s.person.id || 0) : 0;
  }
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
    throw new Error('The PNG from this PDF is larger than 49 MB.');
  }
  async function deliver() {
    var uid = member(), id = certId();
    if (!id) throw new Error('Enter the Certificate ID.');
    if (!uid) throw new Error('Link a member account to this certificate first.');
    var pdf = pdfIn.files[0] || mainPdf, png = pngIn.files[0] || null;
    var wantPdf = $('certSendPdf').checked, wantPng = $('certSendPng').checked;
    var items = [];
    if (wantPdf) { if (!pdf) throw new Error('Choose the PDF file.'); items.push({ kind: 'pdf', blob: pdf }); }
    if (wantPng) {
      if (!png && !pdf) throw new Error('Choose a PNG file, or a PDF to make it from.');
      if (!png) say(note, 'Making a 300 DPI PNG from the PDF...');
      items.push({ kind: 'png', blob: png || await pngFrom(pdf) });
    }
    if (!items.length) throw new Error('Tick PDF, PNG or both.');
    for (var i = 0; i < items.length; i++) {           // a small thumbnail so the file has a picture in the member's Cloud
      var c = items[i].kind === 'png' ? await P.imageCanvas(items[i].blob) : await P.pdfCanvas(items[i].blob, { longEdge: 480 });
      items[i].pv = await P.encode(P.scaled(c, 480), 'image/webp', 0.6);
      if (items[i].pv.size > 38 * 1024) items[i].pv = await P.encode(P.scaled(c, 360), 'image/webp', 0.45);
    }
    say(note, 'Reserving space...');
    var plan = (await cloud({ action: 'prepare', user_id: uid, certificate_id: id, files: items.map(function (x) { return { kind: x.kind, size: x.blob.size, preview_size: x.pv.size }; }) })).plan;
    var ids = [];
    for (var n = 0; n < plan.length; n++) {
      var p = plan[n], it = items.filter(function (x) { return x.kind === p.kind; })[0];
      say(note, 'Uploading the ' + p.kind.toUpperCase() + ' (' + P.size(it.blob.size) + ')...');
      var up = await fetch(p.upload_url, { method: 'PUT', headers: { 'Content-Type': p.content_type }, body: it.blob });
      if (!up.ok) throw new Error('Upload of the ' + p.kind.toUpperCase() + ' failed.');
      if (p.preview_url) await fetch(p.preview_url, { method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: it.pv });
      ids.push(p.file_id);
    }
    var done = await cloud({ action: 'finalize', user_id: uid, certificate_id: id, file_ids: ids });
    say(note, 'Delivered: ' + (done.delivered || []).join(', '));
  }
  $('certSendNow').addEventListener('click', async function () {
    if (busy) return; busy = true; this.disabled = true;
    try { await deliver(); } catch (e) { say(note, e.message, true); }
    busy = false; this.disabled = false;
  });
  form.addEventListener('submit', function (e) {
    if (!$('certSendOnSave').checked) return;
    e.preventDefault();
    if (busy) return;
    busy = true;
    deliver().then(function () { HTMLFormElement.prototype.submit.call(form); })
      .catch(function (err) { busy = false; say(note, err.message + ' The certificate was not saved. Untick "Send when I save" to save without sending.', true); note.scrollIntoView({ block: 'center' }); });
  });
  (async function already() {
    if (!certId()) return;
    try {
      var j = await (await fetch('/cloud/api/cert-delivery.php?mode=status&cert=' + encodeURIComponent(certId()), { credentials: 'same-origin' })).json();
      if (j.files && j.files.length) say(note, 'Already in the Cloud: ' + j.files.map(function (f) { return f.original_name; }).join(', ') + '. Sending again replaces them.');
    } catch (e) { }
  })();
})();
