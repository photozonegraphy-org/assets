/** PhotoZone Cloud — PDF reader for every device (phones cannot show a PDF inside a frame). PZCPdfView.mount(container, url) */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h, BASE = 'https://cdn.photozonegraphy.com/vendor/pdfjs/3.11.174/build/';
let lib = null;
async function load() {
  if (lib) return lib;
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = BASE + 'pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the PDF reader.')); document.head.append(s); });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await (await fetch(BASE + 'pdf.worker.min.js')).text()], { type: 'text/javascript' }));
  return (lib = window.pdfjsLib);
}
async function mount(container, url) {
  container.replaceChildren(h('div', { class: 'pzs-msg', text: 'Opening…' }));
  try {
    const doc = await (await load()).getDocument({ url }).promise, wrap = h('div', { class: 'pzs-pdfv' }), width = () => Math.min(container.clientWidth || 600, 980) - 16;
    container.replaceChildren(wrap); container.style.overflowY = 'auto'; container.style.webkitOverflowScrolling = 'touch';
    const pages = [], io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !e.target._done) { e.target._done = true; draw(e.target); } }), { root: container, rootMargin: '600px' });
    async function draw(c) {
      const pg = await doc.getPage(c._n), vp0 = pg.getViewport({ scale: 1 }), s = (width() / vp0.width) * Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: s });
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.width = width() + 'px'; c.style.height = Math.round((width() / vp0.width) * vp0.height) + 'px';
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise;
    }
    for (let i = 1; i <= doc.numPages; i++) { const c = h('canvas', { class: 'pzs-pdfpage' }); c._n = i; c.style.width = width() + 'px'; c.style.height = Math.round(width() * 1.35) + 'px'; wrap.append(c); pages.push(c); io.observe(c); }
  } catch (e) { container.replaceChildren(h('div', { class: 'pzs-msg', text: e.message || 'Could not open this PDF.' })); }
}
window.PZCPdfView = { mount };
})();
