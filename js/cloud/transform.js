/**
 * PhotoZone Cloud — compress & convert (on your device; the original is never changed, results upload as new files).
 * Images: WebP / JPEG / PNG / AVIF / PDF, quality bar with live "before → after" size.   PDF: pages to images, or compress.
 * Video compression and picture-to-vector (SVG) are not done here.
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h, PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
  const FORMATS = [['image/webp', 'WebP', 'webp'], ['image/jpeg', 'JPEG', 'jpg'], ['image/png', 'PNG (lossless)', 'png'], ['image/avif', 'AVIF', 'avif'], ['image/svg+xml', 'SVG (traced vector)', 'svg'], ['application/pdf', 'PDF', 'pdf']];
  const SIDES = [[0, 'Original size'], [4096, 'Up to 4096 px'], [2560, 'Up to 2560 px'], [1920, 'Up to 1920 px'], [1280, 'Up to 1280 px'], [800, 'Up to 800 px']];
  const toBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
  const sz = (n) => PZC.fmtBytes(n);
  const pct = (a, b) => (a ? Math.round((1 - b / a) * 100) : 0);
  let tracer = null;
  async function trace(canvas, q) {                         // logos, icons and drawings become real vectors; photos become stylised art
    if (!tracer) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/imagetracer_v1.2.6.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the vector tool.')); document.head.append(s); }); tracer = window.ImageTracer; }
    const k = Math.min(1, 900 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return tracer.imagedataToSVG(c.getContext('2d').getImageData(0, 0, c.width, c.height), { numberofcolors: 2 + Math.round((q / 100) * 30), ltres: 1, qtres: 1, pathomit: 8, scale: 1 / k, viewbox: true });
  }
  let pdfLib = null;
  async function pdfjs() {
    if (pdfLib) return pdfLib;
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the PDF reader.')); document.head.append(s); });
    const w = await (await fetch(PDFJS + 'pdf.worker.min.js')).text();
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], { type: 'text/javascript' }));
    return (pdfLib = window.pdfjsLib);
  }
  function makePdf(pages) {                                   // pages: [{w, h, jpg: Uint8Array}] (px) -> a PDF with one picture per page
    const te = new TextEncoder(), parts = [], off = []; let len = 0;
    const put = (x) => { const b = typeof x === 'string' ? te.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, f) => { off[n] = len; put(n + ' 0 obj\n'); f(); put('\nendobj\n'); };
    put('%PDF-1.4\n');
    obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => put('<< /Type /Pages /Kids [' + pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] /Count ' + pages.length + ' >>'));
    pages.forEach((p, i) => {
      const pg = 3 + i * 3, W = (p.w * 0.75).toFixed(2), H = (p.h * 0.75).toFixed(2), c = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      obj(pg, () => put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (pg + 1) + ' 0 R >> >> /Contents ' + (pg + 2) + ' 0 R >>'));
      obj(pg + 1, () => { put('<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n'); put(p.jpg); put('\nendstream'); });
      obj(pg + 2, () => put('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream'));
    });
    const total = 3 + pages.length * 3, x = len; put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (let i = 1; i < total; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  const jpgBytes = async (canvas, q) => new Uint8Array(await (await toBlob(canvas, 'image/jpeg', q)).arrayBuffer());
  async function bitmapCanvas(blob, maxSide) {
    const bmp = await createImageBitmap(blob), s = maxSide ? Math.min(1, maxSide / Math.max(bmp.width, bmp.height)) : 1, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close(); return c;
  }

  async function open(file, ctx) {
    if (!file) return;
    const isPdf = /\.pdf$/i.test(file.name), isImg = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name);
    if (!isPdf && !isImg) return PZC.toast('Photos and PDFs can be compressed or converted.');
    let blob; try { blob = await (await fetch(await ctx.getUrl(file))).blob(); } catch (e) { return PZC.toast(e.message || 'Could not open the file.', 'err'); }
    const base = file.name.replace(/\.[^.]+$/, '');
    const fmt = h('select', { class: 'pzs-in' }, (isPdf ? [['image/webp', 'Images — WebP', 'webp'], ['image/jpeg', 'Images — JPEG', 'jpg'], ['image/png', 'Images — PNG', 'png'], ['application/pdf', 'Smaller PDF (pages become pictures)', 'pdf']] : FORMATS).map(([v, t]) => h('option', { value: v, text: t })));
    const q = h('input', { type: 'range', min: '10', max: '100', value: '80', 'aria-label': 'Quality' }), qv = h('span', { class: 'pzs-qv', text: '80%' });
    const side = h('select', { class: 'pzs-in' }, (isPdf ? [[2, 'Sharp (2×)'], [1.5, 'Good (1.5×)'], [1, 'Standard (1×)']] : SIDES).map(([v, t]) => h('option', { value: v, text: t }))); if (isPdf) side.value = '1.5';
    const read = h('div', { class: 'pzs-read', text: 'Original ' + sz(blob.size) }), prev = h('div', { class: 'pzs-prev' }), go = h('button', { type: 'button', class: 'pzs-primary', text: 'Save to Cloud' }), dl = h('button', { type: 'button', class: 'pzc-btn', text: 'Download to this device' });
    let work = null, est = 0, timer = 0, canv = null, last = null;
    const type = () => fmt.value, ext = () => FORMATS.find((f) => f[0] === type())[2];
    async function estimate() {
      if (isPdf) { read.textContent = 'Original ' + sz(blob.size) + ' · the new size is shown when it is saved'; return; }
      const my = ++est; read.textContent = 'Calculating…';
      try {
        if (!canv || canv.side !== side.value) { canv = await bitmapCanvas(blob, +side.value); canv.side = side.value; }
        if (type() === 'application/pdf') { last = await jpgBytes(canv, q.value / 100); if (my === est) read.textContent = 'Original ' + sz(blob.size) + ' → about ' + sz(last.length + 900) + ' (' + canv.width + ' × ' + canv.height + ')'; return; }
        if (type() === 'image/svg+xml') { const svg = await trace(canv, +q.value); if (my !== est) return; last = new Blob([svg], { type: 'image/svg+xml' }); read.replaceChildren(h('span', null, 'Original ' + sz(blob.size) + '  →  '), h('b', { text: sz(last.size) }), h('small', { text: '   best for logos, icons and drawings' })); prev.replaceChildren(h('img', { src: URL.createObjectURL(last), alt: '' })); return; }
        const b = await toBlob(canv, type(), type() === 'image/png' ? undefined : q.value / 100); if (my !== est) return;
        if (!b || b.type !== type()) { read.textContent = 'Your browser cannot make this format.'; last = null; return; }
        last = b; const pc = pct(blob.size, b.size);
        read.replaceChildren(h('span', null, 'Original ' + sz(blob.size) + '  →  '), h('b', { text: sz(b.size) }), h('span', { class: pc >= 0 ? 'pzs-ok' : 'pzs-bad', text: '  ' + (pc >= 0 ? '−' + pc : '+' + -pc) + '%' }), h('small', { text: '   ' + canv.width + ' × ' + canv.height }));
        prev.replaceChildren(h('img', { src: URL.createObjectURL(b), alt: '' }));
      } catch (e) { if (my === est) read.textContent = e.message; }
    }
    const sched = () => { qv.textContent = q.value + '%'; clearTimeout(timer); timer = setTimeout(estimate, 220); };
    [fmt, side].forEach((c) => c.addEventListener('change', () => { q.disabled = type() === 'image/png'; sched(); })); q.addEventListener('input', sched);
    const away = h('button', { type: 'button', class: 'pzc-btn', text: 'Send to another cloud' });
    async function make(toDevice, toCloud) {
      const button = toCloud ? away : toDevice ? dl : go, label = button.textContent;
      go.disabled = dl.disabled = away.disabled = true; button.textContent = 'Working…';
      try {
        const out = [];
        if (isPdf) {
          const lib = await pdfjs(), doc = await lib.getDocument({ data: await blob.arrayBuffer() }).promise, pages = [];
          for (let i = 1; i <= doc.numPages; i++) {
            const pg = await doc.getPage(i), vp = pg.getViewport({ scale: +side.value * 1.33 }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise;
            if (type() === 'application/pdf') pages.push({ w: c.width, h: c.height, jpg: await jpgBytes(c, q.value / 100) });
            else out.push(new File([await toBlob(c, type(), type() === 'image/png' ? undefined : q.value / 100)], base + '-p' + i + '.' + ext(), { type: type() }));
            button.textContent = 'Page ' + i + ' of ' + doc.numPages;
          }
          if (pages.length) { const pdf = makePdf(pages); out.push(new File([pdf], base + '-compressed.pdf', { type: 'application/pdf' })); PZC.toast('New PDF is ' + sz(pdf.size) + ' (was ' + sz(blob.size) + ')', 'ok'); }
        } else {
          if (!last) await estimate();
          if (!last) throw new Error('Could not make that format.');
          const bytes = type() === 'application/pdf' ? makePdf([{ w: canv.width, h: canv.height, jpg: last }]) : last;
          out.push(new File([bytes], base + '-' + (type() === 'application/pdf' ? 'converted' : 'compressed') + '.' + ext(), { type: type() }));
        }
        if (toCloud) {
          await window.PZCIntegrations.sendFiles(out);
          go.disabled = dl.disabled = away.disabled = false; button.textContent = label; return;
        }
        if (toDevice) {
          for (const f of out) { const a = h('a', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
          go.disabled = dl.disabled = away.disabled = false; button.textContent = label; return;
        }
        ctx.upload(out); document.querySelectorAll('.pzc-modal-back').forEach((m) => { if (m.contains(read)) m.remove(); });
      } catch (e) { PZC.toast(e.message, 'err'); go.disabled = dl.disabled = away.disabled = false; button.textContent = label; }
    }
    go.addEventListener('click', () => make(false));
    dl.addEventListener('click', () => make(true));
    away.addEventListener('click', () => make(false, true));
    PZC.modal({
      title: (isPdf ? 'PDF · ' : 'Compress & convert · ') + file.name, wide: true, body: h('div', { class: 'pzs-m' }, h('div', { class: 'pzs-l', text: isPdf ? 'Make' : 'Convert to' }), fmt, h('div', { class: 'pzs-l', text: 'Quality' }), h('div', { class: 'pzs-qrow' }, q, qv),
        h('div', { class: 'pzs-l', text: isPdf ? 'Detail' : 'Size' }), side, read, prev, h('p', { class: 'pzs-hint', text: 'Your original stays as it is. The result is saved as a new file.' }), h('div', { class: 'pzs-actions' }, dl, away, go)), actions: [{ label: 'Close' }]
    });
    estimate();
  }
  window.PZCTransform = { open, pdfjs };
})();
