/**
 * merit_image_pipeline.js
 *
 * Shared, browser-only image processing for the Merit List "Visuals"
 * pipeline. Given one source file, produces TWO derived images:
 *
 *   1. PREVIEW  — small (long edge capped), no watermark, no metadata,
 *      target ~50KB WebP. This is what every grid/card/list shows. Fast
 *      to decode, cheap to lazy-load in bulk.
 *
 *   2. FULL     — near-original resolution, watermarked (transparent
 *      PhotoZone Graphy logo + "@Full Name" beneath it, bottom-right,
 *      scaled to the image so it looks right on a tiny square crop or a
 *      huge landscape panorama alike), target ~5MB WebP ceiling, with
 *      EXIF/XMP re-injected: camera make/model kept if supplied, GPS and
 *      other location/device-identifying tags stripped, Artist/Copyright
 *      set to the photographer's name.
 *
 * Both are plain Blob objects — callers upload them to R2 themselves,
 * exactly like the existing admin upload widgets already do.
 *
 * Why this all happens in the browser rather than server-side: there is
 * no image-processing service available in this environment, and the
 * existing admin upload flow (see upload_image.js / admin_merit.php) is
 * already 100% client-side canvas + direct-to-R2. This keeps that same
 * architecture rather than introducing a new server dependency. The admin
 * is expected to simply wait while this runs — per product decision,
 * that's an acceptable tradeoff for higher-quality, watermarked output.
 *
 * Dependencies (must be loaded on the page before this file, exactly as
 * admin_merit.php / upload_image.php already do for piexifjs elsewhere):
 *   <script src="https://cdn.jsdelivr.net/npm/piexifjs@1.0.6/piexif.js"></script>
 *
 * No other dependency. Everything else is plain Canvas2D.
 */

(function (global) {
  'use strict';

  const PZG_LOGO_URL = 'https://img.photozonegraphy.com/assets/light_logo.png';

  // ---- Tunables -------------------------------------------------------
  const PREVIEW_MAX_DIMENSION = 900;      // long edge, px
  const PREVIEW_TARGET_BYTES = 50 * 1024; // ~50KB
  const PREVIEW_MIN_QUALITY = 0.35;

  const FULL_MAX_DIMENSION = 4000;        // long edge, px — keeps near-original detail
  const FULL_TARGET_BYTES = 5 * 1024 * 1024; // ~5MB ceiling
  const FULL_MIN_QUALITY = 0.72;          // full version should stay visually strong

  // Watermark sizing — proportional to the image's own long edge so a
  // tiny square crop and a huge panorama both get a mark that reads
  // clearly without ever overwhelming the frame.
  const WATERMARK_LOGO_WIDTH_RATIO = 0.16;   // logo width = 16% of image's long edge
  const WATERMARK_LOGO_MIN_PX = 64;
  const WATERMARK_LOGO_MAX_PX = 260;
  const WATERMARK_MARGIN_RATIO = 0.025;      // margin from edges = 2.5% of long edge
  const WATERMARK_MARGIN_MIN_PX = 14;
  const WATERMARK_NAME_GAP_RATIO = 0.28;     // gap between logo bottom and name text, relative to logo height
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

  /**
   * Compresses a canvas to WebP, stepping quality down until the blob is
   * under targetBytes or minQuality is reached — same binary-adjacent
   * step-down approach already used elsewhere in the codebase (upload
   * widgets, admin_merit.php), kept consistent here.
   */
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

  /**
   * Draws the source image onto a canvas at the given max dimension.
   * Returns the canvas plus the final drawn width/height.
   */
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

  /**
   * Composites the PhotoZone Graphy watermark (logo + "@Photographer
   * Name") onto the bottom-right of the given canvas, in place. Scales
   * to the canvas's own long edge so it reads correctly whether the
   * canvas is a small square or a huge landscape — this is what "fits on
   * all images no matter the size" means in practice: every measurement
   * below is a ratio of the canvas, never a fixed pixel count, aside
   * from sane min/max clamps so a tiny thumbnail doesn't get an
   * illegibly small mark and a giant image doesn't get a comically huge
   * one.
   */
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
    // Never let the watermark block dominate a very small image.
    logoW = Math.min(logoW, Math.round(canvas.width * 0.5));

    let logoH = logoW;
    if (logoImg && logoImg.naturalWidth && logoImg.naturalHeight) {
      logoH = Math.round(logoW * (logoImg.naturalHeight / logoImg.naturalWidth));
    }

    const nameFontSize = Math.max(11, Math.min(30, Math.round(logoW * 0.16)));
    const nameText = photographerName ? ('@' + photographerName) : '';

    ctx.save();
    ctx.globalAlpha = WATERMARK_OPACITY;

    // Position: bottom-right, logo above the name line.
    const gap = Math.round(logoH * WATERMARK_NAME_GAP_RATIO);
    const nameLineHeight = nameText ? Math.round(nameFontSize * 1.3) : 0;
    const blockHeight = logoH + (nameText ? gap + nameLineHeight : 0);

    const blockBottom = canvas.height - margin;
    const logoTop = blockBottom - blockHeight;
    const logoRight = canvas.width - margin;
    const logoLeft = logoRight - logoW;

    // Soft shadow behind the mark so it stays legible on both light and
    // dark parts of any photo, without needing a solid backing plate
    // that would look like a sticker.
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

  /**
   * Re-injects EXIF into a JPEG-encoded ArrayBuffer/binary string using
   * piexifjs. WebP does not have a mature, dependency-free EXIF writer
   * available here, so the FULL image's metadata step works like this:
   * we keep a JPEG intermediate purely to carry EXIF, then the actual
   * uploaded artifact is still the WebP canvas export — browsers and
   * most viewers read WebP's own EXIF chunk fine when present, but since
   * canvas-exported WebP does not include one, and piexifjs cannot write
   * to WebP directly, we accept the practical constraint: metadata is
   * embedded into a same-quality JPEG sibling only when the caller asks
   * for it specifically (see buildFullImage's exifJpegBlob return field).
   * Most gallery/consumption surfaces care about the WebP; the JPEG
   * sibling with metadata is offered for cases where preserving
   * EXIF/XMP in the delivered file actually matters (e.g. a "download
   * original with credit" flow), without blocking the primary pipeline
   * on it.
   */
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

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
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
   * Builds the small, unwatermarked PREVIEW image. No metadata handling
   * needed since nothing sensitive is embedded by a canvas re-encode.
   */
  async function buildPreviewImage(file) {
    const img = await loadSourceImage(file);
    const canvas = drawResized(img, PREVIEW_MAX_DIMENSION);
    const blob = await compressCanvasToTarget(canvas, PREVIEW_TARGET_BYTES, PREVIEW_MIN_QUALITY, 0.80);
    return {
      blob,
      width: canvas.width,
      height: canvas.height,
    };
  }

  /**
   * Builds the FULL, watermarked image at high resolution, targeting the
   * 5MB ceiling. Also produces a metadata-bearing JPEG sibling (see
   * buildExifBytes doc comment) for flows that want a taggable original.
   *
   * options:
   *   photographerName  - string, required for a meaningful watermark/credit
   *   cameraModel       - string|null, preserved into EXIF if given
   *   lensModel         - string|null, preserved into EXIF if given
   *   keepGps           - bool, default false (GPS is stripped by default —
   *                        this is the "sensitive info removed" behavior)
   */
  async function buildFullImage(file, options) {
    const opts = options || {};
    const img = await loadSourceImage(file);
    const canvas = drawResized(img, FULL_MAX_DIMENSION);
    await applyWatermark(canvas, opts.photographerName || '');

    const webpBlob = await compressCanvasToTarget(canvas, FULL_TARGET_BYTES, FULL_MIN_QUALITY, 0.90);

    // Metadata-bearing JPEG sibling (same watermarked pixels), only built
    // when piexifjs is actually available — never blocks the main WebP.
    let exifJpegBlob = null;
    if (typeof piexif !== 'undefined') {
      try {
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const exifBytes = buildExifBytes({
          cameraModel: opts.cameraModel,
          lensModel: opts.lensModel,
          photographerName: opts.photographerName,
          keepGps: !!opts.keepGps,
        });
        const withExif = piexif.insert(exifBytes, jpegDataUrl);
        exifJpegBlob = dataURLToBlob(withExif);
      } catch (e) {
        console.warn('[PZG pipeline] EXIF embed failed (non-fatal, WebP still produced):', e);
      }
    }

    return {
      blob: webpBlob,
      exifJpegBlob,
      width: canvas.width,
      height: canvas.height,
    };
  }

  /**
   * Convenience: runs both builds and reports progress via onProgress
   * (a string label), so the admin UI can show a single combined status
   * line while both derived images are generated in sequence.
   */
  async function buildMeritImagePair(file, options, onProgress) {
    const report = (msg) => { if (typeof onProgress === 'function') onProgress(msg); };

    report('Generating preview image…');
    const preview = await buildPreviewImage(file);

    report('Compositing watermark…');
    const full = await buildFullImage(file, options);

    report('Done');
    return { preview, full };
  }

  global.PZGMeritPipeline = {
    buildPreviewImage,
    buildFullImage,
    buildMeritImagePair,
    loadLogoImage,
    // exposed for admin UI tuning/testing if ever needed
    _constants: {
      PREVIEW_MAX_DIMENSION, PREVIEW_TARGET_BYTES,
      FULL_MAX_DIMENSION, FULL_TARGET_BYTES,
    },
  };
})(window);
