/**
 * admin-cert-cloud.js — adds "Certificate PDF and Cloud delivery" to the admin certificate form (add one script tag, nothing else to edit).
 *  • Upload the PDF once: page 1 becomes the certificate image (best WebP under 1 MB, uploaded exactly like the normal image).
 *  • Optionally the PDF, a lossless PNG (300 DPI, no compression) and that WebP go into the member's Cloud (folder "Certificates"). Send them with the form, or later with "Send to Cloud now".
 * Needs a linked PhotoZone account in "Linked Identity". Everything is converted in the browser.
 */
(function () {
  'use strict';
  const API = '/cloud/api/cert-delivery.php', PDFJS = 'https://cdn.photozonegraphy.com/vendor/pdfjs/2.16.105/build/', $ = (id) => document.getElementById(id), form = $('certForm');
  if (!form) return;
  const lbl = [...document.querySelectorAll('.sl-')].find((e) => e.textContent.indexOf('Jury Panel') > -1); if (!lbl) return;
  const box = document.createElement('div');
  box.innerHTML = '<hr class="fd"><div class="sl-">Certificate PDF &amp; Cloud delivery</div>' +
    '<p style="font-size:.76rem;color:var(--text-3);margin-bottom:11px">Upload the certificate PDF once. Page 1 becomes the certificate image (best WebP under 1 MB). You can also send the PDF, a lossless PNG and the WebP straight to the member\'s PhotoZone Cloud, now or later.</p>' +
    '<div class="fg"><div class="fi full"><label>Certificate PDF</label><input type="file" id="certPdfInput" accept="application/pdf"></div>' +
    '<div class="fi full"><label class="ck"><input type="checkbox" id="certPdfMakeImage" checked><span>Make the certificate image from this PDF (replaces the image upload above)</span></label>' +
    '<label class="ck"><input type="checkbox" id="certPdfSendCloud"><span id="certPdfCloudLbl">Deliver to Cloud and My Certificates</span></label>' +
    '<div class="fn" id="certPdfNote"></div></div>' +
    '<div class="fi full"><div class="ac"><button type="button" class="btn bc sm" id="certPdfSendNow">Deliver files now</button><span id="certPdfStatus" style="font-size:.78rem;color:var(--text-3)"></span></div><div id="certPdfDelivered" class="fn"></div></div></div>';
  lbl.parentNode.insertBefore(box, lbl.previousElementSibling && lbl.previousElementSibling.tagName === 'HR' ? lbl.previousElementSibling : lbl);
  const status = (t, k) => { const e = $('certPdfStatus'); e.textContent = t; e.style.color = k === 'err' ? '#f08078' : k === 'ok' ? 'var(--accent-hi)' : 'var(--text-3)'; };
  const certId = () => ($('certIdInput').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const member = () => { const p = window.selectedIdentity && window.selectedIdentity.person; if (!p || p.kind !== 'account') return null; const id = p.user_id || p.id; return id ? { id: +id, name: p.full_name || p.username || 'the member' } : null; };
  let lastM = null;
  setInterval(() => {
    const m = member(), c = $('certPdfSendCloud'); if ((m && m.id) === (lastM && lastM.id)) return; lastM = m; c.disabled = !m; if (m) c.checked = true; else c.checked = false;
    $('certPdfNote').textContent = m ? 'Delivery goes to ' + m.name + '\'s Cloud and My Certificates and uses about 10–30 MB of their space.' : 'Link a PhotoZone account in Linked Identity to enable Cloud delivery.';
  }, 700);
  const blobOf = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));
  const scaled = (c, k) => { const n = document.createElement('canvas'); n.width = Math.max(1, Math.round(c.width * k)); n.height = Math.max(1, Math.round(c.height * k)); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); return n; };
  let lib = null;
  async function pdfjs() {
    if (lib) return lib; await new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the PDF reader.')); document.head.append(s); });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await (await fetch(PDFJS + 'pdf.worker.min.js')).text()], { type: 'text/javascript' })); return (lib = window.pdfjsLib);
  }
  async function render(file, dpi) {
    const doc = await (await pdfjs()).getDocument({ data: await file.arrayBuffer() }).promise, pg = await doc.getPage(1); let sc = dpi / 72, vp = pg.getViewport({ scale: sc });
    if (vp.width * vp.height > 36e6) { sc *= Math.sqrt(36e6 / (vp.width * vp.height)); vp = pg.getViewport({ scale: sc }); }
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise; return { c, pages: doc.numPages };
  }
  async function bestWebp(canvas, cap) { let cv = canvas; for (let t = 0; t < 5; t++) { let b = await blobOf(cv, 'image/webp', 0.98); if (b && b.size <= cap) return b; let lo = 0.3, hi = 0.98, best = null; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; b = await blobOf(cv, 'image/webp', m); if (b && b.size <= cap) { best = b; lo = m; } else hi = m; } if (best) return best; cv = scaled(cv, 0.82); } return null; }
  async function smallPreview(canvas) { let cv = scaled(canvas, 480 / canvas.width); for (let t = 0; t < 6; t++) { for (const q of [0.6, 0.5, 0.4, 0.3]) { const b = await blobOf(cv, 'image/webp', q); if (b && b.size <= 38000) return b; } cv = scaled(cv, 0.8); } return blobOf(cv, 'image/webp', 0.2); }
  async function assets(file, wantPng) {
    status('Reading the PDF…'); let r = await render(file, 300), png = null;
    if (wantPng) { status('Making the lossless PNG…'); png = await blobOf(r.c, 'image/png'); for (const dpi of [200, 150]) { if (png.size < 49 * 1048576) break; r = await render(file, dpi); png = await blobOf(r.c, 'image/png'); } if (png.size >= 49 * 1048576) throw new Error('The PNG is too large to send (over 49 MB).'); }
    status('Making the WebP under 1 MB…'); const webp = await bestWebp(r.c, 1048576); if (!webp) throw new Error('Could not make the WebP small enough.'); const preview = await smallPreview(r.c);
    return { png, webp, preview, pages: r.pages };
  }
  let tok = null; const csrf = async () => tok || (tok = (await (await fetch(API + '?mode=token', { credentials: 'same-origin' })).json()).token);
  async function call(body) { const r = await fetch(API, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': await csrf() }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.success === false || j.error) throw new Error(j.error || 'Request failed (' + r.status + ')'); return j; }
  const put = (url, blob, type) => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('PUT', url); if (type) x.setRequestHeader('Content-Type', type); x.onload = () => (x.status < 300 ? res() : rej(new Error('Upload failed (' + x.status + ')'))); x.onerror = () => rej(new Error('Network error during upload')); x.send(blob); });
  async function deliver(m, id, a, pdf) {
    status('Reserving space in ' + m.name + '\'s Cloud…'); const prep = await call({ action: 'prepare', user_id: m.id, certificate_id: id, files: [{ kind: 'pdf', size: pdf.size, preview_size: a.preview.size }, { kind: 'png', size: a.png.size, preview_size: a.preview.size }, { kind: 'webp', size: a.webp.size, preview_size: a.preview.size }] });
    const blobs = { pdf, png: a.png, webp: a.webp }; let n = 0;
    for (const p of prep.plan) { status('Uploading ' + (++n) + ' of ' + prep.plan.length + '…'); await put(p.upload_url, blobs[p.kind], p.content_type); if (p.preview_url) await put(p.preview_url, a.preview, 'image/webp'); }
    const f = await call({ action: 'finalize', user_id: m.id, certificate_id: id, file_ids: prep.plan.map((p) => p.file_id) }); if (f.failed && f.failed.length) throw new Error('Some files did not arrive: ' + f.failed.join(', ')); return f.delivered;
  }
  const uploadImage = (blob, id) => new Promise((res, rej) => {
    const fd = new FormData(); fd.append('file', blob, id + '.webp'); fd.append('type', 'certificate'); fd.append('key', 'certificates/' + id); const x = new XMLHttpRequest(); x.open('POST', 'https://img.photozonegraphy.com/');
    x.onload = () => { try { const j = JSON.parse(x.responseText); if (x.status === 200 && j.url) { $('certImageUrlField').value = j.url; res(j.url); } else rej(new Error('The certificate image did not upload.')); } catch (e) { rej(new Error('The certificate image did not upload.')); } }; x.onerror = () => rej(new Error('Network error during image upload.')); x.send(fd);
  });
  async function delivered() { const id = certId(); if (!id) return; try { const r = await (await fetch(API + '?mode=status&cert=' + id, { credentials: 'same-origin' })).json(); $('certPdfDelivered').textContent = r.files && r.files.length ? 'Already in a Cloud: ' + r.files.map((f) => f.original_name).join(', ') + ' (sending again replaces them).' : ''; } catch (_) { } }
  $('certIdInput').addEventListener('change', delivered); delivered();
  $('certPdfSendNow').addEventListener('click', async () => {
    const f = $('certPdfInput').files[0], m = member(), id = certId(); if (!f) return status('Choose the PDF first.', 'err'); if (!m) return status('Link a PhotoZone account first.', 'err'); if (!id) return status('Enter the Certificate ID first.', 'err');
    const b = $('certPdfSendNow'); b.disabled = true; try { const a = await assets(f, true); const d = await deliver(m, id, a, f); status('Delivered: ' + d.join(', ') + (a.pages > 1 ? ' (page 1 of ' + a.pages + ' used)' : ''), 'ok'); delivered(); } catch (e) { status(e.message, 'err'); } b.disabled = false;
  });
  let busy = false, finished = false;
  form.addEventListener('submit', async (e) => {                                  // with the form: make the image and/or deliver, then save the certificate as usual
    if (finished) return; const f = $('certPdfInput').files[0], mk = $('certPdfMakeImage').checked, send = $('certPdfSendCloud').checked && !$('certPdfSendCloud').disabled; if (!f || (!mk && !send)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (busy) return; busy = true;
    try {
      const id = certId(), m = member(); if (!id) throw new Error('Enter the Certificate ID first.'); const a = await assets(f, send); if (mk) { status('Uploading the certificate image…'); await uploadImage(a.webp, id); } if (send && m) await deliver(m, id, a, f);
      status('Done. Saving the certificate…', 'ok'); finished = true; HTMLFormElement.prototype.submit.call(form);
    } catch (err) { status(err.message, 'err'); busy = false; }
  }, true);
})();
