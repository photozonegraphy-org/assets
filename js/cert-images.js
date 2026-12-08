/* Certificate pictures: one small WebP and one full quality JPG, made in the browser. Used by the admin certificate pages. */
(function () {
  'use strict';
  var WORKER = 'https://img.photozonegraphy.com/', API = '/admin/cert_images_api.php';
  var PDFJS = 'https://cdn.photozonegraphy.com/vendor/pdfjs/3.11.174/build/pdf.min.js';
  var PDFWORKER = 'https://cdn.photozonegraphy.com/vendor/pdfjs/3.11.174/build/pdf.worker.min.js';
  var csrf = null, pdfReady = null;

  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.round(n / 1024) + ' KB'; }

  function loadPdfJs() {
    if (pdfReady) return pdfReady;
    pdfReady = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = PDFJS;
      s.onload = function () {
        fetch(PDFWORKER).then(function (r) { return r.blob(); }).then(function (b) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(b); ok(window.pdfjsLib);
        }).catch(no);
      };
      s.onerror = function () { pdfReady = null; no(new Error('Could not load the PDF reader.')); };
      document.head.appendChild(s);
    });
    return pdfReady;
  }
  function blank(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
    return c;
  }
  /* page 1 of a PDF; opt.longEdge (pixels) or opt.dpi */
  async function pdfCanvas(file, opt) {
    var lib = await loadPdfJs();
    var doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
    var page = await doc.getPage(1), v = page.getViewport({ scale: 1 });
    var scale = opt.dpi ? opt.dpi / 72 : opt.longEdge / Math.max(v.width, v.height);
    var cap = Math.sqrt(36e6 / (v.width * v.height)); if (scale > cap) scale = cap;
    var view = page.getViewport({ scale: scale }), c = blank(Math.round(view.width), Math.round(view.height));
    await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
    await doc.destroy();
    return c;
  }
  function imageCanvas(blob) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(blob);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var r = Math.min(1, 4096 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = blank(Math.round(img.naturalWidth * r), Math.round(img.naturalHeight * r));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error('Could not read this image.')); };
      img.src = url;
    });
  }
  function isPdf(f) { return f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''); }
  function source(file) { return isPdf(file) ? pdfCanvas(file, { longEdge: 3500 }) : imageCanvas(file); }

  function scaled(src, edge) {
    var r = edge / Math.max(src.width, src.height);
    if (r >= 1) return src;
    var c = blank(Math.round(src.width * r), Math.round(src.height * r));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function encode(c, type, q) {
    return new Promise(function (ok, no) {
      c.toBlob(function (b) {
        if (!b || b.type !== type) no(new Error('This browser cannot save ' + type.split('/')[1].toUpperCase() + '. Use Chrome, Edge or Firefox.'));
        else ok(b);
      }, type, q);
    });
  }
  /* best quality that stays under max; makes the picture smaller only when quality alone is not enough */
  async function fit(src, type, min, max, maxEdge, qLow, qHigh) {
    var edge = Math.min(Math.max(src.width, src.height), maxEdge);
    for (var i = 0; i < 12; i++, edge = Math.round(edge * 0.85)) {
      var c = scaled(src, edge), best = await encode(c, type, qHigh);
      if (best.size <= max) {
        if (best.size < min) { var top = await encode(c, type, 0.99); if (top.size <= max) best = top; }
        return best;
      }
      best = await encode(c, type, qLow);
      if (best.size > max) continue;
      for (var a = qLow, b = qHigh, k = 0; k < 7; k++) {
        var m = (a + b) / 2, t = await encode(c, type, m);
        if (t.size <= max) { best = t; a = m; } else b = m;
      }
      return best;
    }
    throw new Error('Could not make the picture small enough.');
  }
  function jpg(c) { return fit(c, 'image/jpeg', 500 * 1024, 1000 * 1024, 4096, 0.72, 0.95); }
  function webp(c) { return fit(c, 'image/webp', 50 * 1024, 90 * 1024, 1600, 0.45, 0.9); }

  async function api(action, data) {
    if (!csrf) { var t = await (await fetch(API + '?a=token', { credentials: 'same-origin' })).json(); if (!t.ok) throw new Error(t.error); csrf = t.csrf; }
    var fd = new FormData(); fd.append('csrf', csrf); Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    var r = await (await fetch(API + '?a=' + action, { method: 'POST', body: fd, credentials: 'same-origin' })).json();
    if (!r.ok) throw new Error(r.error || 'Request failed.');
    return r;
  }
  async function upload(blob, key, sign) {
    var fd = new FormData();
    fd.append('file', blob, key.split('/').pop()); fd.append('type', 'certificate'); fd.append('key', key);
    if (sign && sign.sig) { fd.append('exp', sign.exp); fd.append('sig', sign.sig); }
    var r = await fetch(WORKER, { method: 'POST', body: fd });
    if (!r.ok) throw new Error('Upload failed: HTTP ' + r.status + ' ' + (await r.text()).slice(0, 120));
    return (await r.json()).url;
  }
  /* makes and uploads both pictures. The JPG goes first, so a failure never leaves only the small one. */
  async function publish(id, canvas, say, original) {
    say('Making the JPG...'); var j = await jpg(canvas);
    say('Making the small WebP...'); var w = await webp(canvas);
    var signs = (await api('sign', { id: id })).keys;
    if (original) { say('Keeping a copy of the old picture...'); await upload(original, 'certificates/originals/' + id, signs['certificates/originals/' + id]); }
    say('Uploading the JPG (' + size(j.size) + ')...'); await upload(j, 'certificates/' + id + '.jpg', signs['certificates/' + id + '.jpg']);
    say('Uploading the WebP (' + size(w.size) + ')...'); var url = await upload(w, 'certificates/' + id, signs['certificates/' + id]);
    var done = await api('done', { id: id });
    return { jpg: j, webp: w, url: url, ver: done.ver };
  }

  window.PZCert = { size: size, isPdf: isPdf, source: source, pdfCanvas: pdfCanvas, imageCanvas: imageCanvas, encode: encode, scaled: scaled, publish: publish, api: api };
})();
