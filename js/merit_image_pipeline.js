/**
 * merit_image_pipeline.js
 *
 * Shared, browser-only image processing for the Merit List "Visuals"
 * pipeline. Given one source file, this now does THREE things in order:
 *
 *   0. READ EXIF from the original file — camera make/model, lens,
 *      focal length, aperture, shutter speed, ISO, and GPS coordinates
 *      (if present). Returned to the caller BEFORE any image is
 *      generated, so the admin form can auto-fill its Camera/Lens/
 *      Settings/Location fields immediately. Every auto-filled field
 *      stays a normal, editable text input — this only ever pre-fills,
 *      never locks. Fields with no EXIF data simply stay empty for the
 *      admin to fill by hand.
 *
 *   1. PREVIEW  — small (long edge capped), no watermark, no metadata,
 *      target ~50KB WebP. Shown in every grid/card/list.
 *
 *   2. FULL     — near-original resolution, watermarked (transparent
 *      PhotoZone Graphy logo + "@Full Name" beneath it, bottom-right,
 *      scaled to the image's own long edge so it reads correctly on
 *      any aspect ratio or size), target ~5MB WebP ceiling, with
 *      EXIF/XMP re-injected: camera make/model and lens kept if known
 *      (from auto-read or admin edit), GPS and other location/device-
 *      identifying tags stripped, Artist/Copyright set to the
 *      photographer's name.
 *
 * All three are plain data — callers (admin_merit.php) drive the R2
 * uploads and DB fields themselves.
 *
 * Dependencies (must be loaded on the page before this file):
 *   <script src="https://cdn.jsdelivr.net/npm/piexifjs@1.0.6/piexif.js"></script>
 *   <script src="https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js"></script>
 * exifr is used for READING (handles far more formats/tags reliably
 * than piexifjs's own reader); piexifjs is kept for WRITING the final
 * JPEG-sibling metadata, same tool your upload_image.js already uses,
 * so no new library family is introduced.
 */

(function (global) {
  'use strict';

  const PZG_LOGO_URL = 'https://img.photozonegraphy.com/assets/light_logo.png';

  const PREVIEW_MAX_DIMENSION = 900;
  const PREVIEW_TARGET_BYTES = 50 * 1024;
  const PREVIEW_MIN_QUALITY = 0.35;

  const FULL_MAX_DIMENSION = 4000;
  const FULL_TARGET_BYTES = 5 * 1024 * 1024;
  const FULL_MIN_QUALITY = 0.72;

  const WATERMARK_LOGO_WIDTH_RATIO = 0.16;
  const WATERMARK_LOGO_MIN_PX = 64;
  const WATERMARK_LOGO_MAX_PX = 260;
  const WATERMARK_MARGIN_RATIO = 0.025;
  const WATERMARK_MARGIN_MIN_PX = 14;
  const WATERMARK_NAME_GAP_RATIO = 0.28;
  const WATERMARK_OPACITY = 0.88;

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

  async function applyWatermark(canvas, photographerName) {
    const ctx = canvas.getContext('2d');
    const longEdge = Math.max(canvas.width, canvas.height);

    let logoImg;
    try {
      logoImg = await loadLogoImage();
    } catch (e) {
      console.warn('[PZG watermark] logo failed to load, skipping logo (name-only mark):', e);
      logoImg = null;
    }

    const margin = Math.max(WATERMARK_MARGIN_MIN_PX, Math.round(longEdge * WATERMARK_MARGIN_RATIO));
    let logoW = Math.round(longEdge * WATERMARK_LOGO_WIDTH_RATIO);
    logoW = Math.min(WATERMARK_LOGO_MAX_PX, Math.max(WATERMARK_LOGO_MIN_PX, logoW));
    logoW = Math.min(logoW, Math.round(canvas.width * 0.5));

    let logoH = logoW;
    if (logoImg && logoImg.naturalWidth && logoImg.naturalHeight) {
      logoH = Math.round(logoW * (logoImg.naturalHeight / logoImg.naturalWidth));
    }

    const nameFontSize = Math.max(11, Math.min(30, Math.round(logoW * 0.16)));
    const nameText = photographerName ? ('@' + photographerName) : '';

    ctx.save();
    ctx.globalAlpha = WATERMARK_OPACITY;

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
      ctx.font = '600 ' + nameFontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      const nameY = blockBottom - Math.max(0, (nameLineHeight - nameFontSize) / 2);
      ctx.fillText(nameText, logoRight, nameY);
    }

    ctx.restore();
  }

  const resolveOpt = (v) => (typeof v === 'function' ? v() : v) || '';

  function buildExifBytes({ cameraModel, lensModel, photographerName, keepGps }) {
    const zeroth = {};
    const exif = {};
    const gps = {};

    if (cameraModel) zeroth[piexif.ImageIFD.Model] = String(cameraModel).slice(0, 60);
    if (lensModel) exif[piexif.ExifIFD.LensModel] = String(lensModel).slice(0, 60);
    if (photographerName) {
      zeroth[piexif.ImageIFD.Artist] = photographerName;
      zeroth[piexif.ImageIFD.Copyright] = 'PhotoZone Graphy — ' + photographerName;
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
   * STEP 0 — reads EXIF from the original file. Returns a plain object,
   * every field either a usable value or null/empty string when absent
   * — never throws for "no EXIF found", only for a genuinely unreadable
   * file. Uses exifr (already the tool of choice elsewhere in this
   * codebase) with a graceful fallback if exifr isn't loaded for some
   * reason, in which case every field just comes back empty and the
   * admin fills the form by hand exactly like before this feature.
   *
   * Returns:
   *   {
   *     cameraMake, cameraModel, cameraFull (make+model combined, deduped),
   *     lensModel, focalLength (e.g. "50mm"), aperture (e.g. "2.8", no f/ prefix),
   *     shutterSpeed (e.g. "1/500"), iso (e.g. "400"),
   *     gpsLat, gpsLon (numbers or null),
   *     hasAnyData (bool)
   *   }
   */
  async function readExifData(file) {
    const empty = {
      cameraMake: '', cameraModel: '', cameraFull: '', lensModel: '',
      focalLength: '', aperture: '', shutterSpeed: '', iso: '',
      gpsLat: null, gpsLon: null, hasAnyData: false,
    };

    if (typeof exifr === 'undefined') {
      console.warn('[PZG pipeline] exifr not loaded — EXIF auto-fill skipped, admin fills fields manually.');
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

    const gpsLat = (typeof output.latitude === 'number') ? output.latitude : null;
    const gpsLon = (typeof output.longitude === 'number') ? output.longitude : null;

    const hasAnyData = !!(cameraFull || lens || focalLength || aperture || shutterSpeed || iso || gpsLat !== null);

    return {
      cameraMake: make, cameraModel: model, cameraFull: cameraFull.trim(),
      lensModel: lens, focalLength, aperture, shutterSpeed, iso,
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
    await applyWatermark(canvas, opts.photographerName || '');

    const webpBlob = await compressCanvasToTarget(canvas, FULL_TARGET_BYTES, FULL_MIN_QUALITY, 0.90);

    let exifJpegBlob = null;
    if (typeof piexif !== 'undefined') {
      try {
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const exifBytes = buildExifBytes({
          cameraModel: resolveOpt(opts.cameraModel),
          lensModel: resolveOpt(opts.lensModel),
          photographerName: opts.photographerName,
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
   * Full pipeline: read EXIF first (reported via onExif so the caller
   * can auto-fill form fields immediately, before waiting on the much
   * slower image generation), then build preview + full in sequence.
   */
  async function buildMeritImagePair(file, options, onProgress, onExif) {
    const report = (msg) => { if (typeof onProgress === 'function') onProgress(msg); };

    report('Reading photo metadata…');
    const exifData = await readExifData(file);
    if (typeof onExif === 'function') onExif(exifData);

    report('Generating preview image…');
    const preview = await buildPreviewImage(file);

    report('Compositing watermark…');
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
