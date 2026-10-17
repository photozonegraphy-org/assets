/* PhotoZone Graphy — juror gallery image pipeline (v2, no dependency on the merit pipeline).
 *
 *   var prep = await PZGJurorPipeline.prepare(file, onProgress, onExif);
 *        → { img, exif, thumb:{blob,width,height} }      small (~50 KB) UNWATERMARKED version, made first
 *   …send prep.thumb to the AI here, before anything is drawn on the photo…
 *   var out  = await PZGJurorPipeline.buildFull(prep, {style, name, year}, onProgress);
 *        → { full:{blob,width,height}, watermarked, style, warning }   up to ~5 MB WebP
 *
 * style: 'none' | 'center' | 'center_corner' | 'corner_full' | 'corner_text' | 'corner_logo'
 * Logo: set window.PZG_WM_LOGO before this script to use another file (a light/white transparent PNG works best).
 */
(function () {
  'use strict';
  var FULL_MAX = 5 * 1024 * 1024, THUMB_MAX = 51 * 1024;
  var LOGO_URL = window.PZG_WM_LOGO || 'https://img.photozonegraphy.com/assets/light_logo.png';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toBlob(cv, q) { return new Promise(function (r) { cv.toBlob(r, 'image/webp', q); }); }
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That file could not be read as an image.')); };
      i.src = u;
    });
  }

  /* ───────── logo ───────── */
  var logoP = null;
  function loadLogo() {
    if (logoP) return logoP;
    logoP = (async function () {
      try {
        var r = await fetch(LOGO_URL, { mode: 'cors', cache: 'force-cache' });
        if (!r.ok) throw new Error('x');
        return await createImageBitmap(await r.blob());
      } catch (e) {
        try {
          return await new Promise(function (res, rej) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { res(i); }; i.onerror = rej; i.src = LOGO_URL; });
        } catch (e2) { return null; }
      }
    })();
    return logoP;
  }

  /* ───────── watermark: sized from the image itself, placed in the corner with a soft scrim only where the photo is bright ───────── */
  function avgLum(ctx, x, y, w, h) {
    try {
      x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y)); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      var d = ctx.getImageData(x, y, w, h).data, t = 0, n = 0;
      for (var i = 0; i < d.length; i += 16) { t += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; }
      return n ? t / n / 255 : 0.5;
    } catch (e) { return 0.5; }
  }
  var FONT = '600 {s}px "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif';
  function drawWatermark(ctx, w, h, style, o, logo) {
    if (!style || style === 'none') return;
    var ref = Math.min(w, h), m = clamp(ref * 0.03, 14, 90);
    var lw0 = logo ? (logo.width || logo.naturalWidth) : 0, lh0 = logo ? (logo.height || logo.naturalHeight) : 1;
    var asp = logo ? lw0 / lh0 : 10;                      // text-mark fallback is ~10:1
    var label = o.name + ' \u00b7 ' + o.year;
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    function shadow(a, b) { ctx.shadowColor = 'rgba(0,0,0,' + a + ')'; ctx.shadowBlur = b; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = Math.max(1, b * 0.2); }
    function noShadow() { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
    function mark(x, y, lw, lh, alpha, sh) {              // x,y = top-left
      ctx.globalAlpha = alpha; shadow(sh == null ? 0.5 : sh, Math.max(3, lw * 0.03));
      if (logo) ctx.drawImage(logo, x, y, lw, lh);
      else { ctx.font = '700 ' + (lw * 0.1) + 'px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('PHOTOZONE GRAPHY', x, y + lh * 0.82); }
      ctx.globalAlpha = 1; noShadow();
    }
    function fit(text, size, maxW) {
      ctx.font = FONT.replace('{s}', size);
      var tw = ctx.measureText(text).width;
      while (tw > maxW && size > 9) { size *= 0.92; ctx.font = FONT.replace('{s}', size); tw = ctx.measureText(text).width; }
      return { size: size, w: tw };
    }
    function scrim(bw, bh) {                              // darkens only a bright corner so the mark stays legible
      var lum = avgLum(ctx, w - m - bw - m * 0.5, h - m - bh - m * 0.5, bw + m, bh + m);
      var a = clamp((lum - 0.4) * 0.75, 0, 0.36);
      if (a < 0.02) return;
      var r = Math.max(bw, bh) * 1.7, cx = w - m * 0.6, cy = h - m * 0.6;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    function center(alpha) {                              // faint logo across the middle
      var lw = clamp(w * 0.19, 100, 600); lw = Math.min(lw, w * 0.38);
      var lh = lw / asp;
      if (lh > h * 0.22) { lh = h * 0.22; lw = lh * asp; }
      mark((w - lw) / 2, (h - lh) / 2, lw, lh, alpha, 0.22);
    }
    function cornerFull() {                               // logo with name and year underneath, right-aligned, bottom-right
      var bw0 = clamp(ref * 0.16, 80, 360), bh0 = bw0 / asp;
      var tf = fit(label, clamp(bw0 * 0.085, 11, 32), Math.min(w * 0.5, Math.max(bw0, bw0 * 1.5)));
      var gap = tf.size * 0.6, bw = Math.max(bw0, tf.w), bh = bh0 + gap + tf.size;
      scrim(bw, bh);
      mark(w - m - bw0, h - m - bh, bw0, bh0, 0.92);
      ctx.font = FONT.replace('{s}', tf.size); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.94)'; shadow(0.55, tf.size * 0.35);
      ctx.fillText(label, w - m, h - m - tf.size * 0.18); noShadow();
    }

    if (style === 'center') center(0.24);
    else if (style === 'center_corner') { center(0.2); cornerFull(); }
    else if (style === 'corner_logo') {
      var cw = clamp(ref * 0.15, 72, 340), ch = cw / asp;
      scrim(cw, ch);
      mark(w - m - cw, h - m - ch, cw, ch, 0.92);
    } else if (style === 'corner_text') {
      var f = fit(label, clamp(ref * 0.022, 12, 44), w * 0.5);
      scrim(f.w, f.size);
      ctx.font = FONT.replace('{s}', f.size); ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.94)'; shadow(0.55, f.size * 0.35);
      ctx.fillText(label, w - m, h - m - f.size * 0.18); noShadow();
    } else cornerFull();
    ctx.restore();
  }

  /* highest WebP quality (qTop..qMin) that fits maxBytes; only if even qMin is too big does the image shrink 12% and retry.
     overlay(ctx,w,h) is drawn on every attempt so the mark is always proportional to the final size. */
  async function fitWebp(img, maxBytes, maxDim, qTop, qMin, overlay) {
    var s = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
    for (var pass = 0; pass < 16; pass++) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var x = cv.getContext('2d', { willReadFrequently: !!overlay });
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
      if (overlay) overlay(x, w, h);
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

  /* ───────── EXIF (a nicety, never a blocker) ───────── */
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
      out.hasAnyData = !!(out.cameraFull || out.lensModel || out.capturedAt);
    } catch (e) { }
    return out;
  }

  async function prepare(file, onProgress, onExif) {
    onProgress = onProgress || function () { }; onExif = onExif || function () { };
    if (!file || !/^image\//.test(file.type)) throw new Error('Choose an image file (JPEG, PNG or WebP).');
    if (file.size > 40 * 1024 * 1024) throw new Error('That file is larger than 40 MB.');
    onProgress('Reading photo details…');
    var exif = await readExif(file);
    onExif(exif);
    var img = await loadImage(file);
    onProgress('Creating the small version…');
    var thumb = await fitWebp(img, THUMB_MAX, 900, 0.82, 0.35, null);
    return { img: img, exif: exif, thumb: thumb };
  }

  async function buildFull(prep, o, onProgress) {
    o = o || {}; onProgress = onProgress || function () { };
    var style = o.style || 'none', logo = null, warning = '';
    if (style === 'center' || style === 'center_corner' || style === 'corner_full' || style === 'corner_logo') {
      onProgress('Loading the logo…');
      logo = await loadLogo();
      if (!logo) warning = 'The logo file could not be loaded (the image host may need CORS enabled for it), so a text mark was used instead.';
    }
    onProgress(style === 'none' ? 'Creating the full-size image…' : 'Adding the watermark…');
    var overlay = style === 'none' ? null : function (ctx, w, h) { drawWatermark(ctx, w, h, style, { name: o.name || '', year: o.year || new Date().getFullYear() }, logo); };
    var full = await fitWebp(prep.img, FULL_MAX, 6000, 0.92, 0.6, overlay);
    return { full: full, watermarked: style !== 'none', style: style, warning: warning };
  }

  /* a tiny copy (640 px, ~20 KB) used only for the AI description: fewest tokens, made on demand */
  async function aiCopy(prep) {
    if (!prep.ai) prep.ai = await fitWebp(prep.img, 28 * 1024, 640, 0.72, 0.3, null);
    return prep.ai;
  }

  window.PZGJurorPipeline = { prepare: prepare, buildFull: buildFull, aiCopy: aiCopy };
})();
