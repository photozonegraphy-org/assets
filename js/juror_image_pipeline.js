/* PhotoZone Graphy — juror gallery image pipeline.
 *   PZGJurorPipeline.build(file, {watermark, name, year, cameraModel, lensModel}, onProgress, onExif)
 *     → Promise<{ full:{blob,width,height}, thumb:{blob,width,height}, watermarked:boolean }>
 *
 *  full  : up to ~5 MB WebP.   thumb : ~50 KB WebP, never watermarked (used in the gallery grid).
 *  watermark ON  → delegates to PZGMeritPipeline.buildMeritImagePair (the proven merit-list watermark + EXIF rebuild).
 *  watermark OFF → plain resize/encode here, nothing drawn on the image.
 *  cameraModel / lensModel may be strings or getter functions (the merit pipeline reads them after EXIF auto-fill).
 */
(function () {
  'use strict';
  var FULL_MAX = 5 * 1024 * 1024, THUMB_MAX = 51 * 1024;

  function toBlob(cv, q) { return new Promise(function (r) { cv.toBlob(r, 'image/webp', q); }); }
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That file could not be read as an image.')); };
      i.src = u;
    });
  }
  /* Highest WebP quality (qTop..qMin) that fits maxBytes; only if even qMin is too big does the image shrink 12% and retry. */
  async function fitWebp(img, maxBytes, maxDim, qTop, qMin) {
    var s = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    for (var pass = 0; pass < 16; pass++) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
      var top = await toBlob(cv, qTop);
      if (!top) throw new Error('This browser cannot encode WebP. Use Chrome, Edge or Firefox.');
      if (top.size <= maxBytes) return { blob: top, width: w, height: h };
      var low = await toBlob(cv, qMin);
      if (low && low.size <= maxBytes) {
        var lo = qMin, hi = qTop, best = low;
        for (var i = 0; i < 6; i++) { var mid = (lo + hi) / 2, b = await toBlob(cv, mid); if (b && b.size <= maxBytes) { best = b; lo = mid; } else hi = mid; }
        return { blob: best, width: w, height: h };
      }
      w = Math.round(w * 0.88); h = Math.round(h * 0.88);
      if (Math.min(w, h) < 120) break;
    }
    throw new Error('Could not get the image under the size limit.');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  async function readExif(file) {
    var out = { cameraFull: '', lensModel: '', focalLength: '', aperture: '', shutterSpeed: '', iso: '', capturedAt: '', gpsLat: null, gpsLon: null, hasAnyData: false };
    if (!window.exifr) return out;
    try {
      var d = await window.exifr.parse(file, ['Make', 'Model', 'LensModel', 'FocalLength', 'FNumber', 'ExposureTime', 'ISO', 'DateTimeOriginal']);
      if (d) {
        var model = String(d.Model || '').trim(), make = String(d.Make || '').trim();
        out.cameraFull = model ? (make && model.toLowerCase().indexOf(make.toLowerCase().split(' ')[0]) !== 0 ? make + ' ' + model : model) : '';
        out.lensModel = String(d.LensModel || '').trim();
        if (d.FocalLength) out.focalLength = Math.round(d.FocalLength) + 'mm';
        if (d.FNumber) out.aperture = String(Math.round(d.FNumber * 10) / 10);
        if (d.ExposureTime) out.shutterSpeed = d.ExposureTime < 1 ? '1/' + Math.round(1 / d.ExposureTime) : d.ExposureTime + 's';
        if (d.ISO) out.iso = String(d.ISO);
        if (d.DateTimeOriginal instanceof Date) { var t = d.DateTimeOriginal; out.capturedAt = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + 'T' + pad(t.getHours()) + ':' + pad(t.getMinutes()); }
      }
      if (window.exifr.gps) { var g = await window.exifr.gps(file); if (g && g.latitude != null) { out.gpsLat = g.latitude; out.gpsLon = g.longitude; } }
      out.hasAnyData = !!(out.cameraFull || out.lensModel || out.capturedAt);
    } catch (e) { /* EXIF is a nicety, never a blocker */ }
    return out;
  }

  async function build(file, o, onProgress, onExif) {
    o = o || {}; onProgress = onProgress || function () { }; onExif = onExif || function () { };
    if (!file || !/^image\//.test(file.type)) throw new Error('Choose an image file (JPEG, PNG or WebP).');
    if (file.size > 40 * 1024 * 1024) throw new Error('That file is larger than 40 MB.');
    if (o.watermark) {
      if (!window.PZGMeritPipeline || !window.PZGMeritPipeline.buildMeritImagePair) throw new Error('The watermark pipeline did not load. Refresh the page and try again.');
      var r = await window.PZGMeritPipeline.buildMeritImagePair(file,
        { photographerName: o.name, year: String(o.year), cameraModel: o.cameraModel, lensModel: o.lensModel, keepGps: false }, onProgress, onExif);
      return {
        full: { blob: r.full.blob, width: r.full.width, height: r.full.height },
        thumb: { blob: r.preview.blob, width: r.preview.width || 0, height: r.preview.height || 0 },
        watermarked: true
      };
    }
    onProgress('Reading photo details…');
    onExif(await readExif(file));
    var img = await loadImage(file);
    onProgress('Creating the full-size image…');
    var full = await fitWebp(img, FULL_MAX, 6000, 0.92, 0.6);
    onProgress('Creating the thumbnail…');
    var thumb = await fitWebp(img, THUMB_MAX, 900, 0.82, 0.35);
    return { full: full, thumb: thumb, watermarked: false };
  }
  window.PZGJurorPipeline = { build: build };
})();
