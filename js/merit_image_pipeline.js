/**
 * merit_image_pipeline.js
 *
 * Browser-only image processing for the Merit List pipeline. For one source file it:
 *
 *   0. READS EXIF  : camera make/model, lens, focal length, aperture, shutter, ISO, GPS and the date the
 *      photo was taken (DateTimeOriginal). Returned BEFORE any image is generated so the admin form can
 *      auto-fill its fields at once. Everything stays an editable input; this only pre-fills.
 *
 *   1. PREVIEW     : small (long edge capped), no watermark, no metadata, target ~50 KB WebP. Used in grids.
 *
 *   2. FULL        : near-original resolution, watermarked (PhotoZone Graphy logo + "@Full Name · YEAR"
 *      beneath it, bottom-right, scaled to the image's long edge and shrunk to fit narrow images),
 *      target ~5 MB WebP ceiling. A JPEG sibling carries rebuilt EXIF: camera + lens kept if known,
 *      GPS and other location/device tags stripped, Artist/Copyright set to the photographer + year.
 *
 * Options (all optional):
 *   photographerName   string
 *   year               string|number|function  : the contest year printed beside the name
 *   cameraModel/lensModel  string|function     : read when the full image is built (after EXIF auto-fill)
 *   keepGps            boolean (default false)
 *
 * Dependencies (load before this file):
 *   https://cdn.photozonegraphy.com/vendor/piexifjs/1.0.6/piexif.js   (writing EXIF)
 *   https://cdn.photozonegraphy.com/vendor/exifr/7.1.3/lite.umd.js (reading EXIF)
 */

(function (global) {
  'use strict';

  const PZG_LOGO_URL = 'https://img.photozonegraphy.com/assets/light_logo.png';

  const PREVIEW_MAX_DIMENSION = 900;
  const PREVIEW_TARGET_BYTES = 58 * 1024;   // grid picture: 40 to 60 KB WebP
  const PREVIEW_MIN_QUALITY = 0.35;

  const FULL_MAX_DIMENSION = 4000;
  const FULL_TARGET_BYTES = 9.5 * 1024 * 1024;   // watermarked main picture: always under 10 MB
  const FULL_MIN_QUALITY = 0.72;

  const WATERMARK_LOGO_WIDTH_RATIO = 0.16;
  const WATERMARK_LOGO_MIN_PX = 64;
  const WATERMARK_LOGO_MAX_PX = 260;
  const WATERMARK_MARGIN_RATIO = 0.025;
  const WATERMARK_MARGIN_MIN_PX = 14;
  const WATERMARK_NAME_GAP_RATIO = 0.28;
  const WATERMARK_OPACITY = 0.88;
  const WATERMARK_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  let _logoImagePromise = null;
  function loadLogoImage() {
    if (_logoImagePromise) return _logoImagePromise;
    _logoImagePromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load PhotoZone Graphy logo for watermarking'));
      img.src = PZG_LOGO_URL;
    });
    return _logoImagePromise;
  }

  function loadSourceImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read the selected image')); };
      img.src = url;
    });
  }

  function fitDimensions(w, h, maxDim) {
    if (w <= maxDim && h <= maxDim) return { width: w, height: h };
    const ratio = Math.min(maxDim / w, maxDim / h);
    return { width: Math.round(w * ratio), height: Math.round(h * ratio) };
  }

  function canvasToBlobAtQuality(canvas, quality) {
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/webp', quality));
  }

  async function compressCanvasToTarget(canvas, targetBytes, minQuality, startQuality) {
    let quality = startQuality;
    let blob = await canvasToBlobAtQuality(canvas, quality);
    let guard = 0;
    while (blob && blob.size > targetBytes && quality - 0.07 >= minQuality && guard++ < 16) {
      quality -= 0.07;
      blob = await canvasToBlobAtQuality(canvas, quality);
    }
    return blob;
  }

  function drawResized(img, maxDim) {
    const { width, height } = fitDimensions(img.naturalWidth, img.naturalHeight, maxDim);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  }

  const resolveOpt = (v) => (typeof v === 'function' ? v() : v) || '';

  async function applyWatermark(canvas, photographerName, year) {
    const ctx = canvas.getContext('2d');
    const longEdge = Math.max(canvas.width, canvas.height);

    let logoImg;
    try {
      logoImg = await loadLogoImage();
    } catch (e) {
      console.warn('[PZG watermark] logo failed to load, skipping logo (name-only mark):', e);
      logoImg = null;
    }

    // Sizes follow sqrt(width*height), so landscape, portrait and panorama all get the same visual weight.
    // (merit_contest.js wmVars() uses the exact same formula for the instant overlay: keep them in sync.)
    const base = Math.sqrt(canvas.width * canvas.height);
    const margin = Math.max(10, Math.round(base * 0.025));
    let logoW = Math.round(base * 0.20);
    logoW = Math.min(Math.round(canvas.width * 0.40), Math.max(Math.round(canvas.width * 0.11), logoW));

    let logoH = logoW;
    if (logoImg && logoImg.naturalWidth && logoImg.naturalHeight) {
      logoH = Math.round(logoW * (logoImg.naturalHeight / logoImg.naturalWidth));
    }

    let nameFontSize = Math.max(12, Math.round(logoW * 0.17));
    // "@Name · 2026": the year sits beside the photographer's name.
    const nameText = photographerName ? ('@' + photographerName + (year ? ' \u00B7 ' + year : '')) : '';

    ctx.save();
    ctx.globalAlpha = WATERMARK_OPACITY;

    // Long names/years must never run off a narrow image: shrink the font until the line fits.
    if (nameText) {
      ctx.font = '600 ' + nameFontSize + 'px ' + WATERMARK_FONT;
      while (nameFontSize > 9 && ctx.measureText(nameText).width > canvas.width - margin * 2) {
        nameFontSize--;
        ctx.font = '600 ' + nameFontSize + 'px ' + WATERMARK_FONT;
      }
    }

    const gap = Math.round(logoH * WATERMARK_NAME_GAP_RATIO);
    const nameLineHeight = nameText ? Math.round(nameFontSize * 1.3) : 0;
    const blockHeight = logoH + (nameText ? gap + nameLineHeight : 0);

    const blockBottom = canvas.height - margin;
    const logoTop = blockBottom - blockHeight;
    const logoRight = canvas.width - margin;
    const logoLeft = logoRight - logoW;

    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = Math.max(2, Math.round(longEdge * 0.004));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, Math.round(longEdge * 0.001));

    if (logoImg) {
      ctx.drawImage(logoImg, logoLeft, logoTop, logoW, logoH);
    }

    if (nameText) {
      ctx.font = '600 ' + nameFontSize + 'px ' + WATERMARK_FONT;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      const nameY = blockBottom - Math.max(0, (nameLineHeight - nameFontSize) / 2);
      ctx.fillText(nameText, logoRight, nameY);
    }

    ctx.restore();

    // Faint centre mark: cannot be cropped away, barely visible to the eye.
    if (logoImg && logoImg.naturalWidth) {
      const cw = Math.min(Math.round(canvas.width * 0.7), Math.round(base * 0.38));
      const ch = Math.round(cw * (logoImg.naturalHeight / logoImg.naturalWidth));
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.drawImage(logoImg, Math.round((canvas.width - cw) / 2), Math.round((canvas.height - ch) / 2), cw, ch);
      ctx.restore();
    }
  }

  function buildExifBytes({ cameraModel, lensModel, photographerName, year, keepGps }) {
    const zeroth = {};
    const exif = {};
    const gps = {};

    if (cameraModel) zeroth[piexif.ImageIFD.Model] = String(cameraModel).slice(0, 60);
    if (lensModel) exif[piexif.ExifIFD.LensModel] = String(lensModel).slice(0, 60);
    if (photographerName) {
      zeroth[piexif.ImageIFD.Artist] = photographerName;
      zeroth[piexif.ImageIFD.Copyright] = '\u00A9 ' + (year || new Date().getFullYear()) + ' ' + photographerName + ' (PhotoZone Graphy)';
    }
    zeroth[piexif.ImageIFD.Software] = 'PhotoZone Graphy';

    const exifObj = { '0th': zeroth, 'Exif': exif, 'GPS': keepGps ? gps : {} };
    return piexif.dump(exifObj);
  }

  function dataURLToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /**
   * STEP 0: reads EXIF from the original file. Every field is a usable value or an empty string/null;
   * "no EXIF" is never an error. If exifr is not loaded, every field comes back empty and the admin
   * fills the form by hand.
   *
   *   { cameraMake, cameraModel, cameraFull, lensModel, focalLength ("50mm"), aperture ("2.8"),
   *     shutterSpeed ("1/500"), iso ("400"), capturedAt ("YYYY-MM-DDTHH:mm", for datetime-local),
   *     gpsLat, gpsLon, hasAnyData }
   */
  async function readExifData(file) {
    const empty = {
      cameraMake: '', cameraModel: '', cameraFull: '', lensModel: '',
      focalLength: '', aperture: '', shutterSpeed: '', iso: '', capturedAt: '',
      gpsLat: null, gpsLon: null, hasAnyData: false,
    };

    if (typeof exifr === 'undefined') {
      console.warn('[PZG pipeline] exifr not loaded, EXIF auto-fill skipped; admin fills fields manually.');
      return empty;
    }

    let output;
    try {
      output = await exifr.parse(file, {
        tiff: true, ifd0: true, exif: true, gps: true, xmp: false, icc: false, jfif: false, iptc: false,
      });
    } catch (e) {
      console.warn('[PZG pipeline] EXIF read failed (non-fatal, form stays blank for manual entry):', e);
      return empty;
    }
    if (!output) return empty;

    const make = (output.Make || '').toString().trim();
    const model = (output.Model || '').toString().trim();
    let cameraFull = model;
    if (make && model && !model.toLowerCase().includes(make.toLowerCase())) cameraFull = `${make} ${model}`;
    else if (make && !model) cameraFull = make;

    const lens = (output.LensModel || output.LensInfo || output.Lens || '').toString().trim();

    let focalLength = '';
    if (output.FocalLength) focalLength = Math.round(output.FocalLength) + 'mm';

    let aperture = '';
    if (output.FNumber) aperture = String(output.FNumber);
    else if (output.ApertureValue) aperture = String(Math.round(output.ApertureValue * 10) / 10);

    let shutterSpeed = '';
    if (output.ExposureTime) {
      const et = output.ExposureTime;
      shutterSpeed = et < 1 ? ('1/' + Math.round(1 / et)) : String(et);
    }

    let iso = '';
    if (output.ISO) iso = String(output.ISO);

    // exifr returns a Date built from the camera's naive local time, so local getters give back the original clock time.
    let capturedAt = '';
    const dt = output.DateTimeOriginal || output.CreateDate;
    if (dt instanceof Date && !isNaN(dt)) {
      const p = (n) => String(n).padStart(2, '0');
      capturedAt = dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate()) + 'T' + p(dt.getHours()) + ':' + p(dt.getMinutes());
    }

    const gpsLat = (typeof output.latitude === 'number') ? output.latitude : null;
    const gpsLon = (typeof output.longitude === 'number') ? output.longitude : null;

    const hasAnyData = !!(cameraFull || lens || focalLength || aperture || shutterSpeed || iso || capturedAt || gpsLat !== null);

    return {
      cameraMake: make, cameraModel: model, cameraFull: cameraFull.trim(),
      lensModel: lens, focalLength, aperture, shutterSpeed, iso, capturedAt,
      gpsLat, gpsLon, hasAnyData,
    };
  }

  async function buildPreviewImage(file) {
    const img = await loadSourceImage(file);
    const canvas = drawResized(img, PREVIEW_MAX_DIMENSION);
    const blob = await compressCanvasToTarget(canvas, PREVIEW_TARGET_BYTES, PREVIEW_MIN_QUALITY, 0.80);
    return { blob, width: canvas.width, height: canvas.height };
  }

  async function buildFullImage(file, options) {
    const opts = options || {};
    const img = await loadSourceImage(file);
    const canvas = drawResized(img, FULL_MAX_DIMENSION);
    const year = resolveOpt(opts.year);
    // serverWatermark: the page sends this clean copy to the server, which adds the gallery watermark and Photo ID
    if (!opts.serverWatermark) await applyWatermark(canvas, opts.photographerName || '', year);

    const webpBlob = await compressCanvasToTarget(canvas, FULL_TARGET_BYTES, FULL_MIN_QUALITY, 0.90);

    let exifJpegBlob = null;
    if (typeof piexif !== 'undefined') {
      try {
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const exifBytes = buildExifBytes({
          cameraModel: resolveOpt(opts.cameraModel),
          lensModel: resolveOpt(opts.lensModel),
          photographerName: opts.photographerName,
          year: year,
          keepGps: !!opts.keepGps,
        });
        const withExif = piexif.insert(exifBytes, jpegDataUrl);
        exifJpegBlob = dataURLToBlob(withExif);
      } catch (e) {
        console.warn('[PZG pipeline] EXIF embed failed (non-fatal, WebP still produced):', e);
      }
    }

    return { blob: webpBlob, exifJpegBlob, width: canvas.width, height: canvas.height };
  }

  /**
   * Full pipeline: read EXIF first (reported via onExif so the caller can auto-fill the form at once,
   * before the much slower image generation), then build preview + full in sequence.
   * Returns { preview:{blob,width,height}, full:{blob,exifJpegBlob,width,height}, exif }.
   */
  async function buildMeritImagePair(file, options, onProgress, onExif) {
    const report = (msg) => { if (typeof onProgress === 'function') onProgress(msg); };

    report('Reading photo metadata\u2026');
    const exifData = await readExifData(file);
    if (typeof onExif === 'function') onExif(exifData);

    report('Generating preview image\u2026');
    const preview = await buildPreviewImage(file);

    report('Compositing watermark\u2026');
    const full = await buildFullImage(file, options);

    report('Done');
    return { preview, full, exif: exifData };
  }

  global.PZGMeritPipeline = {
    buildPreviewImage,
    buildFullImage,
    buildMeritImagePair,
    readExifData,
    loadLogoImage,
    _constants: { PREVIEW_MAX_DIMENSION, PREVIEW_TARGET_BYTES, FULL_MAX_DIMENSION, FULL_TARGET_BYTES },
  };
})(window);
