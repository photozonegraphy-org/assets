// ============================================================
// upload_image.js  (complete replacement)
//
// WHAT HAPPENS WHEN A PHOTO IS CHOSEN (all on the person's device):
//   1. EXIF   camera, lens, exposure, date, GPS are read from the ORIGINAL file
//   2. MAIN   optimized to the size target the SERVER sends (free ~3-5 MB, Pro / Verified up to 5 MB). No watermark here:
//             the server adds it after upload.
//   3. THUMB  under ~38 KB, never watermarked. This is what the safety check sees. The MAIN photo (not the thumbnail,
//             not the original) is what PhotoZone AI looks at.
// At Submit: quota check -> duplicate check -> safety check (only if the server says this account needs one) -> upload
// main + thumb -> save. All numbers (limits, sizes) come from get_upload_quota; nothing is hardcoded here.
// ============================================================

// Categories and tags come from the database (get_tags_categories), cached 4h, shared with the gallery page.
let categories = [];
let tags = [];

// category -> short description for the "Which category?" modal (hardcoded, no AI)
const categoryHelp = {
  "Portrait": "A person or small group is the clear main subject — face and expression are the focus, background is secondary.",
  "Landscape": "Wide natural scenery — fields, hills, coastlines, general outdoor views without a single dominant close subject.",
  "Street": "Candid, unposed moments of everyday life shot in public spaces — people, city life, spontaneous scenes.",
  "Wildlife": "Wild (not domestic or pet) animals in their natural habitat — birds, mammals, reptiles, insects in the wild.",
  "Astrophotography": "Night sky subjects — stars, the Milky Way, planets, the moon, star trails, meteor showers.",
  "Abstract": "The subject is unrecognizable or secondary to shape, color, pattern, or texture — not meant to be read literally.",
  "Macro": "Extreme close-up photography revealing fine detail not visible to the naked eye — insects, water drops, textures.",
  "Architecture": "Buildings and structures are the subject — exteriors, interiors, details of design and construction.",
  "Fashion": "Clothing, styling, or a model is the intentional focus — editorial, runway, or styled fashion shoots.",
  "Food": "Dishes, ingredients, or drinks styled or photographed as the main subject.",
  "Sports": "Athletes or sporting events in action — any sport, amateur or professional.",
  "Travel": "A place, culture, or experience encountered while traveling — doesn't need to be a famous landmark.",
  "Underwater": "Shot below the water's surface — marine life, divers, underwater landscapes.",
  "Aerial / Drone": "Shot from an elevated or drone viewpoint, looking down or across at a scene from above.",
  "Night Photography": "Shot after dark and lit primarily by artificial or ambient night light, not a staged studio flash.",
  "Black and White": "Presented in monochrome as a deliberate creative choice — the mono treatment is central to the image.",
  "Documentary": "An unstaged, real-world story or situation — factual, observational, not set up for the camera.",
  "Fine Art": "Created primarily as creative/artistic expression rather than to document or record something literally.",
  "Wedding": "Any moment from a wedding day — ceremony, couple, reception, details.",
  "Event": "A gathering, celebration, or organized occasion other than a wedding — concerts, festivals, conferences, parties.",
  "Product": "A commercial product is the deliberate subject, typically styled or shot for advertising/e-commerce use.",
  "Nature": "General natural-world subjects that aren't specifically wildlife, landscape, or macro — plants, weather, textures.",
  "Seascape": "The ocean or sea itself is the main subject — waves, tides, open water, coastal light.",
  "Mountain Landscape": "Mountains, peaks, or alpine terrain are the dominant subject of the frame.",
  "Urban Landscape": "A city or built environment shown as a wide scene — skylines, streets, cityscapes as a whole.",
  "Panorama": "A wide-format image stitched or composed to show a much broader field of view than a standard frame.",
  "Minimalism": "Very few elements in the frame, deliberate empty space, simplicity is the point of the composition.",
  "Conceptual": "Built around an idea or metaphor rather than a literal scene — often staged or composited to make a point.",
  "Environmental Portrait": "A person shown within a setting that says something about who they are — their home, work, or world.",
  "Studio Portrait": "A portrait shot in a controlled studio setting with deliberate lighting, plain or constructed background.",
  "Photojournalism": "A real news-worthy or socially significant moment captured as it happened, unposed and unaltered.",
  "Travel Portrait": "A portrait of a person encountered while traveling, showing something of their place or culture.",
  "Concert Photography": "Live music performance — artists on stage, crowd energy, concert lighting.",
  "Real Estate": "Interior or exterior of a property, shot to show the space itself — homes, listings, interiors.",
  "Still Life": "An arranged, non-living subject (objects, flowers, everyday items) composed deliberately, not candid.",
  "Automotive": "Cars, motorcycles, or other vehicles are the deliberate subject of the image.",
  "Long Exposure": "A slow shutter speed is used deliberately to blur motion — light trails, smooth water, streaking clouds.",
  "Monochrome": "Single-color tonal treatment (not necessarily black and white) as a deliberate stylistic choice.",
  "Other": "Doesn't clearly fit any category above — use sparingly; a more specific category is almost always a better fit.",
};

// ============================================================
// Core state
// ============================================================
const AI_OFF = document.body.dataset.aiOff === '1';   // set by upload_image.php from the person's Settings
let originalFile = null;   // untouched file as chosen: crop and EXIF always come from this
let uploadCompleted = false;
let workingFile = null;    // originalFile, or the cropped result currently active
let selectedCategories = new Set();
let selectedTags = new Set();

// EXIF state: read once from the ORIGINAL file, survives crops
let exifCameraModel = '';
let exifLensModel = '';
let exifDetectedAny = false;
let exifData = null;       // full read: camera, lens, focal length, aperture, shutter, iso, taken_at, gps
let exifFullPromise = null;  // the complete dump (sent to the server for private records)

// Prepared files (main + thumbnail), made in the background
let prepared = null;       // { main:{blob,...}, thumb:{blob,...}, exif, tier ... }
let preparing = null;      // the running promise
let prepareToken = 0;      // answers from an older photo are ignored
let quotaReady = Promise.resolve();

let duplicateCheckResult = null;

// ---- Content safety (Varo): runs once at Submit, on the thumbnail. Fails OPEN: only a confirmed block stops anything ----
let nsfwCheckInProgress = false;
let nsfwUploadAllowed = true;
let nsfwAiAllowed = true;
let nsfwSuretyPercent = null;
let nsfwVerdict = null;
let nsfwSafetyToken = null;   // signed proof from the server that the check ran; save_image.php trusts this, not the numbers above

// ---- PhotoZone AI state ----
let gensokiAiOriginalAltText = null;
let altTextSource = 'manual';
let gensokiIsGenerating = false;
let gensokiCaptionOptions = [];
let gensokiLastResult = null;
let gensokiAnalysis = null;      // mood, composition, ... saved with the photo and shown on its page
let gensokiUsed = false;
let gensokiLogIds = [];          // ids of the AI generations used on this photo (saved with it, shown on the admin tokens page)
let captionWasAiSelected = false;

const GENSOKI_SETTINGS_KEY = 'pzg_gensoki_settings';
function loadGensokiSettings() {
  try { const raw = localStorage.getItem(GENSOKI_SETTINGS_KEY); if (raw) return Object.assign({ altText: true, captions: true, tags: true, categories: true }, JSON.parse(raw)); } catch (e) { /* defaults */ }
  return { altText: true, captions: true, tags: true, categories: true };
}
function saveGensokiSettings(settings) {
  try { localStorage.setItem(GENSOKI_SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { console.warn('Could not save AI settings:', e); }
  // keep Settings > AI in step, so every upload page uses the same choice
  const token = document.getElementById('csrf_token');
  if (token) fetch('/ai_settings', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: token.value, content: settings }) }).catch(() => { });
}
let gensokiSettings = loadGensokiSettings();
fetch('/ai_settings', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null).then(d => {
  if (!d || !d.success || !d.saved) return;
  ['altText', 'captions', 'tags', 'categories'].forEach(k => { gensokiSettings[k] = !!d.content[k]; });
  try { localStorage.setItem(GENSOKI_SETTINGS_KEY, JSON.stringify(gensokiSettings)); } catch (e) { /* ignore */ }
  const panel = document.getElementById('gensokiSettingsPanel');
  if (panel) panel.querySelectorAll('input[type=checkbox]').forEach(el => el.dispatchEvent(new CustomEvent('pzg-ai-sync')));
}).catch(() => { });

let selectedLocationId = null;
let selectedLocationName = null;

// ---- Upload state (built and uploaded only at Submit time) ----
let r2ImageUrl = null, r2FileKey = null, r2ExactHash = null, r2Phash = null;
let r2Original = null;   // the original kept in the private store: { key, name, type, size, width, height, optimized, source_size }
let r2ImageWidth = null, r2ImageHeight = null, r2ImageFileSizeBytes = null;
let r2ThumbUrl = null, r2ThumbWidth = null, r2ThumbHeight = null, r2ThumbSize = null;
let isUploadingToR2 = false;
let hasUploadedToR2 = false;

function resetUploadState() {
  r2ImageUrl = r2FileKey = r2ExactHash = r2Phash = null;
  r2ImageWidth = r2ImageHeight = r2ImageFileSizeBytes = null;
  r2ThumbUrl = r2ThumbWidth = r2ThumbHeight = r2ThumbSize = null;
  hasUploadedToR2 = false;
  r2Original = null;
}

const MB = 1024 * 1024;
function fmtKB(n) { return n >= 1024 * MB ? (n / (1024 * MB)).toFixed(1) + ' GB' : (n >= MB ? (n / MB).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'); }

function slugify(str) {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').substring(0, 50);
}
function pad3() { return String(Math.floor(Math.random() * 900) + 100); }
function todayStamp() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}
function humanDate() { return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }

function buildFileKey(title, firstCategory, ext = 'webp') {
  const titleSlug = slugify(title) || 'untitled';
  const userSlug = slugify(PZ_USER.username) || 'photographer';
  const catSlug = slugify(firstCategory) || 'general';
  return `gallery-images/${titleSlug}_${userSlug}_${catSlug}_${todayStamp()}_${pad3()}.${ext}`;
}

function buildAltText(title) {
  const parts = [title || 'Untitled', `Captured by ${PZ_USER.fullName}`];
  if (PZ_USER.country) parts.push(PZ_USER.country);
  parts.push(humanDate());
  parts.push('PhotoZoneGraphy');
  return parts.join(' — ').substring(0, 1000);
}
function updateAltPreview() {
  const title = document.getElementById('title').value.trim();
  document.getElementById('altAutoPreview').textContent = 'A description can be added during visual review.';
}

// ============================================================
// DEVICE-SIDE PIPELINE: EXIF -> main -> thumbnail
// ============================================================

// ---- every EXIF / XMP / IPTC / ICC field, for the server's private records (the uploaded files carry none of it) ----
function pzExifSafe(v, depth) {
  if (v == null) return v;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v.toISOString();
  if (typeof v === 'string') return v.length > 1500 ? v.slice(0, 1500) + '…' : v;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v;
  if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) return '[binary ' + (v.byteLength || v.length || 0) + ' bytes]';
  if (depth > 5) return '[nested]';
  if (Array.isArray(v)) return v.slice(0, 200).map(function (x) { return pzExifSafe(x, depth + 1); });
  if (typeof v === 'object') { var o = {}, n = 0; for (var k in v) { if (n++ > 400) break; o[k] = pzExifSafe(v[k], depth + 1); } return o; }
  return null;
}
async function readExifFull(file) {
  if (!file || !window.exifr || !window.exifr.parse) return null;
  try {
    var raw = await window.exifr.parse(file, { tiff: true, ifd0: true, ifd1: true, exif: true, gps: true, interop: true, makerNote: true, userComment: true, xmp: true, icc: true, iptc: true, jfif: true, ihdr: true, mergeOutput: false, translateKeys: true, translateValues: true, reviveValues: true, sanitize: true, silentErrors: true });
    if (!raw) return null;
    var out = pzExifSafe(raw, 0);
    if (JSON.stringify(out).length > 200000) {
      Object.keys(out).filter(function (k) { return ['ifd0', 'exif', 'gps'].indexOf(k) < 0; })
        .sort(function (a, b) { return JSON.stringify(out[b]).length - JSON.stringify(out[a]).length; })
        .some(function (k) { delete out[k]; return JSON.stringify(out).length <= 200000; });
    }
    return Object.keys(out).length ? out : null;
  } catch (e) { return null; }
}

const PZPipeline = (function () {
  const KB = 1024;
  // Fallback numbers only; the real ones come from the server (get_upload_quota) and are passed in as opts.tier.
  // ceiling = never exceeded, good = "close enough" (the search stops there), maxSide = longest side in px,
  // qMax / qMin = quality range (above qMax costs bytes for no visible gain)
  const TIERS = {
    free: { ceiling: 5 * MB, good: 3.5 * MB, maxSide: 4096, qMax: 0.92, qMin: 0.55 },
    pro: { ceiling: 5 * MB, good: 4 * MB, maxSide: 5000, qMax: 0.95, qMin: 0.60 }
  };
  const THUMB = { ceiling: 38 * KB, sides: [640, 576, 512, 448, 384, 320, 256, 192], qMax: 0.82, qMin: 0.45 };

  const tick = () => new Promise(r => setTimeout(r, 16));
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const toBlob = (canvas, type, q) => new Promise(res => canvas.toBlob(b => res(b), type, q));

  let FORMAT = null;
  async function detectFormat() {
    if (FORMAT) return FORMAT;
    const b = await toBlob(mkCanvas(2, 2), 'image/webp', 0.8);
    FORMAT = (b && b.type === 'image/webp') ? { type: 'image/webp', ext: 'webp' } : { type: 'image/jpeg', ext: 'jpg' };
    return FORMAT;
  }

  // Opens the photo with the right rotation; falls back to <img> on old browsers.
  function viaImg(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res({ src: img, w: img.naturalWidth, h: img.naturalHeight, close() { } }); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Image load failed')); };
      img.src = url;
    });
  }
  async function decode(file) {
    if (!window.createImageBitmap) return viaImg(file);
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { src: bmp, w: bmp.width, h: bmp.height, close() { try { bmp.close(); } catch (e) { /* ignore */ } } };
    } catch (e) { return viaImg(file); }
  }

  // Shrinks in halving steps: much sharper than one big jump.
  function scaleTo(src, sw, sh, tw, th) {
    let cur = src, cw = sw, ch = sh;
    while (cw / 2 >= tw && ch / 2 >= th) {
      const nw = Math.round(cw / 2), nh = Math.round(ch / 2), c = mkCanvas(nw, nh), x = c.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(cur, 0, 0, nw, nh);
      cur = c; cw = nw; ch = nh;
    }
    const out = mkCanvas(tw, th), ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, tw, th);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, tw, th);
    return out;
  }

  // ---- 1. EXIF ----
  const num = v => { const n = Number(v); return isFinite(n) ? n : null; };
  const shutterText = t => (!t || !isFinite(t)) ? '' : (t >= 1 ? (Math.round(t * 10) / 10) + 's' : '1/' + Math.round(1 / t));
  const joinCam = (make, model) => {
    make = String(make || '').trim(); model = String(model || '').trim();
    return (make && model && model.toLowerCase().indexOf(make.toLowerCase()) === -1) ? make + ' ' + model : (model || make);
  };

  async function readExif(file) {
    const out = { camera: '', lens: '', focal_length_mm: null, aperture: null, shutter: '', iso: null, taken_at: null, gps: null };
    if (!file) return out;
    let o = null;
    try {
      if (window.exifr && window.exifr.parse) o = await window.exifr.parse(file, { tiff: true, ifd0: true, exif: true, gps: true, xmp: false, icc: false, jfif: false, iptc: false });
    } catch (e) { o = null; }
    if (o) {
      out.camera = joinCam(o.Make, o.Model);
      out.lens = String(o.LensModel || o.Lens || '').trim();
      out.focal_length_mm = num(o.FocalLength);
      out.aperture = num(o.FNumber);
      out.shutter = shutterText(num(o.ExposureTime));
      out.iso = num(o.ISO || o.ISOSpeedRatings);
      const d = o.DateTimeOriginal || o.CreateDate;
      if (d) { const t = new Date(d); if (!isNaN(t.getTime())) out.taken_at = t.toISOString(); }
      const lat = num(o.latitude), lng = num(o.longitude);
      if (lat !== null && lng !== null && !(lat === 0 && lng === 0) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) out.gps = { lat, lng };
    }
    if (!out.camera && window.ExifReader) {   // second opinion for files exifr could not read
      try {
        const tg = await window.ExifReader.load(file, { expanded: true });
        const e = tg.exif || {}, g = t => t && (t.description !== undefined ? t.description : t.value);
        out.camera = joinCam(g(e.Make), g(e.Model));
        out.lens = String(g(e.LensModel) || g(e.Lens) || '').trim();
      } catch (e) { /* none */ }
    }
    return out;
  }

  // ---- 2. MAIN: highest quality that fits the ceiling; if even the lowest is too big, shrink a little and retry.
  // Small or simple photos are never enlarged. ----
  async function encodeMain(dec, tier, fmt) {
    let scale = Math.min(1, tier.maxSide / Math.max(dec.w, dec.h));
    let last = null;
    for (let round = 0; round < 5; round++) {
      const w = Math.max(1, Math.round(dec.w * scale)), h = Math.max(1, Math.round(dec.h * scale));
      const canvas = scaleTo(dec.src, dec.w, dec.h, w, h);

      const top = await toBlob(canvas, fmt.type, tier.qMax);
      if (top.size <= tier.ceiling) return { blob: top, q: tier.qMax, w, h };
      const bot = await toBlob(canvas, fmt.type, tier.qMin);
      if (bot.size > tier.ceiling) {
        last = { blob: bot, q: tier.qMin, w, h };
        scale *= Math.max(0.5, Math.sqrt(tier.ceiling / bot.size) * 0.96);
        await tick();
        continue;
      }
      let lo = tier.qMin, hi = tier.qMax, fit = { blob: bot, q: tier.qMin, w, h };
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) / 2, b = await toBlob(canvas, fmt.type, mid);
        if (b.size <= tier.ceiling) { fit = { blob: b, q: mid, w, h }; lo = mid; if (b.size >= tier.good) break; }
        else hi = mid;
      }
      return fit;
    }
    return last;
  }

  // ---- 3. THUMBNAIL (< 40 KB, no watermark) ----
  async function encodeThumb(dec, fmt) {
    let last = null;
    for (const side of THUMB.sides) {
      const sc = Math.min(1, side / Math.max(dec.w, dec.h));
      const w = Math.max(1, Math.round(dec.w * sc)), h = Math.max(1, Math.round(dec.h * sc));
      const canvas = scaleTo(dec.src, dec.w, dec.h, w, h);
      const top = await toBlob(canvas, fmt.type, THUMB.qMax);
      if (top.size <= THUMB.ceiling) return { blob: top, q: THUMB.qMax, w, h };
      const bot = await toBlob(canvas, fmt.type, THUMB.qMin);
      last = { blob: bot, q: THUMB.qMin, w, h };
      if (bot.size > THUMB.ceiling) continue;
      let lo = THUMB.qMin, hi = THUMB.qMax, fit = last;
      for (let i = 0; i < 5; i++) {
        const mid = (lo + hi) / 2, b = await toBlob(canvas, fmt.type, mid);
        if (b.size <= THUMB.ceiling) { fit = { blob: b, q: mid, w, h }; lo = mid; } else hi = mid;
      }
      return fit;
    }
    return last;
  }

  const pack = (r, ext) => ({ blob: r.blob, size: r.blob.size, width: r.w, height: r.h, quality: Math.round(r.q * 100) / 100, ext });

  // opts: { tier: {ceiling, good, maxSide} (from the server), exif (already read), exifFile, onStage }
  async function prepare(file, opts) {
    opts = opts || {};
    const stage = opts.onStage || (() => { });
    const tier = Object.assign({}, TIERS.pro, opts.tier || {});
    const fmt = await detectFormat();
    let exif = opts.exif;
    if (!exif) { stage('exif'); exif = await readExif(opts.exifFile || file); }
    stage('decode'); await tick();
    const dec = await decode(file);
    try {
      stage('main'); await tick();
      const main = await encodeMain(dec, tier, fmt);
      stage('thumb'); await tick();
      const thumb = await encodeThumb(dec, fmt);
      return {
        format: fmt.ext, exif,
        source: { bytes: file.size, width: dec.w, height: dec.h },
        main: pack(main, fmt.ext), thumb: pack(thumb, fmt.ext)
      };
    } finally { dec.close(); }
  }
  return { prepare, readExif, TIERS, THUMB };
})();

const PREP_LABELS = { exif: 'Reading photo details…', decode: 'Opening photo…', main: 'Preparing your photo…', thumb: 'Preparing your photo…' };

function setCompressStatus(text, done) {
  const el = document.getElementById('compressStatus'), t = document.getElementById('compressText');
  if (!el || !t) return;
  el.className = 'compress-status show' + (done ? ' done' : '');
  t.textContent = text;
}

// Starts (or restarts) the background preparation for whatever workingFile is now.
function startPrepare() {
  const file = workingFile;
  if (!file) return null;
  const token = ++prepareToken;
  prepared = null;
  setCompressStatus('Preparing your photo…', false);
  preparing = (async () => {
    try { await quotaReady; } catch (e) { /* defaults */ }
    const tier = PZ_QUOTA.main_ceiling_bytes
      ? { ceiling: PZ_QUOTA.main_ceiling_bytes, good: PZ_QUOTA.main_good_bytes || PZ_QUOTA.main_ceiling_bytes * 0.8, maxSide: PZ_QUOTA.main_max_side || 4096 }
      : undefined;
    const r = await PZPipeline.prepare(file, {
      tier: tier,
      exif: exifData,
      exifFile: originalFile,
      onStage: s => { if (token === prepareToken) setCompressStatus(PREP_LABELS[s] || 'Preparing…', false); }
    });
    if (token !== prepareToken) return null;           // the photo changed while this was running
    prepared = r;
    setCompressStatus('Photo is ready', true);
    return r;
  })().catch(err => {
    console.warn('[PZ] prepare failed, using the fallback path:', err);
    if (token === prepareToken) setCompressStatus('Photo ready', true);
    return null;
  });
  return preparing;
}

// ============================================================
// Content-safety (Varo): hidden unless it blocks. Runs at SUBMIT on the small thumbnail (cheap and fast).
// The server decides whether this account needs a check at all; if not it answers "skipped" and nothing is shown.
// ============================================================
function setNsfwCheckStatus(msg, mode) {
  const checkingEl = document.getElementById('nsfwCheckStatus');
  const textEl = document.getElementById('nsfwCheckText');
  const passedEl = document.getElementById('nsfwCheckPassedBlock');
  if (!checkingEl || !textEl || !passedEl) return;
  if (mode === 'checking' && msg) { checkingEl.style.display = 'flex'; passedEl.style.display = 'none'; textEl.textContent = msg; }
  else if (mode === 'passed') { checkingEl.style.display = 'none'; passedEl.style.display = 'flex'; }
  else { checkingEl.style.display = 'none'; passedEl.style.display = 'none'; }
}
function openNsfwBlockModal() { const m = document.getElementById('nsfwBlockModal'); if (m) { m.classList.add('show'); lockScroll(); } }
function closeNsfwBlockModal() { const m = document.getElementById('nsfwBlockModal'); if (m) { m.classList.remove('show'); unlockScroll(); } }

async function runContentSafetyCheck(file) {
  nsfwCheckInProgress = true;
  nsfwUploadAllowed = true; nsfwAiAllowed = true; nsfwSuretyPercent = null; nsfwVerdict = null; nsfwSafetyToken = null;
  setNsfwCheckStatus('Running safety check…', 'checking');
  updateGensokiAvailability();
  try {
    const checkBlob = (prepared && prepared.thumb.blob) || await compressToWebP(file, 700 * 1024);
    const fd = new FormData();
    fd.append('file', checkBlob, 'safety_check.webp');
    fd.append('csrf_token', document.getElementById('csrf_token').value);
    const res = await fetch('check_content_safety', { method: 'POST', body: fd });
    const rawText = await res.text();
    let data;
    try { data = JSON.parse(rawText); }
    catch (parseErr) {
      console.warn('[PZ] Content safety check returned non-JSON (failing open):', rawText.slice(0, 200));
      nsfwVerdict = 'check_failed'; setNsfwCheckStatus(null, null); return;
    }
    if (!data.success) { nsfwVerdict = 'check_failed'; setNsfwCheckStatus(null, null); return; }
    nsfwSuretyPercent = data.surety_percent;
    nsfwVerdict = data.verdict;
    nsfwSafetyToken = data.safety_token || null;
    if (data.verdict === 'passed' && data.passed === true) {
      setNsfwCheckStatus(null, data.suspected ? null : 'passed');   // a suspected photo is not told "all clear"; admins review it
    } else if (data.verdict === 'blocked') {
      nsfwUploadAllowed = false; nsfwAiAllowed = false;
      setNsfwCheckStatus(null, null);
      openNsfwBlockModal();
    } else {
      setNsfwCheckStatus(null, null);
    }
  } catch (err) {
    console.warn('[PZ] Content safety check failed (failing open):', err);
    nsfwSuretyPercent = null; nsfwVerdict = 'check_failed'; nsfwSafetyToken = null; setNsfwCheckStatus(null, null);
  } finally {
    nsfwCheckInProgress = false;
    updateGensokiAvailability();
  }
}
function resetNsfwCheckState() {
  nsfwCheckInProgress = false; nsfwUploadAllowed = true; nsfwAiAllowed = true; nsfwSuretyPercent = null; nsfwVerdict = null; nsfwSafetyToken = null;
  setNsfwCheckStatus(null, null);
  closeNsfwBlockModal();
  updateGensokiAvailability();
}

// ============================================================
// "Which category?" helper modal
// ============================================================
function renderCategoryHelpList(query = '') {
  const box = document.getElementById('categoryHelpList');
  if (!box) return;
  const q = query.trim().toLowerCase();
  const items = categories.filter(c => !q || c.toLowerCase().includes(q) || (categoryHelp[c] || '').toLowerCase().includes(q));
  if (!items.length) { box.innerHTML = '<div class="no-results">No matches found</div>'; return; }
  box.innerHTML = items.map(c => `
    <div class="category-help-item">
      <div class="category-help-name">${escapeHtml(c)}</div>
      <div class="category-help-desc">${escapeHtml(categoryHelp[c] || '')}</div>
    </div>`).join('');
}
async function openCategoryHelpModal() {
  const modal = document.getElementById('categoryHelpModal');
  if (!modal) return;
  const search = document.getElementById('categoryHelpSearch');
  if (search) search.value = '';
  await tagsAndCategoriesLoaded;
  renderCategoryHelpList('');
  modal.classList.add('show');
  lockScroll();
}
function closeCategoryHelpModal() { const m = document.getElementById('categoryHelpModal'); if (m) { m.classList.remove('show'); unlockScroll(); } }
document.addEventListener('DOMContentLoaded', function () {
  const search = document.getElementById('categoryHelpSearch');
  if (search) search.addEventListener('input', debounce(function () { renderCategoryHelpList(this.value); }, 80));
});

// ============================================================
// PhotoZone AI (reads the optimized MAIN photo; the server shrinks it before the model sees it)
// ============================================================
function setGensokiStatus(msg, type) {
  const el = document.getElementById('gensokiStatus');
  if (!el) return;
  if (!msg) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  el.className = 'gensoki-status' + (type ? ' ' + type : '');
  el.textContent = msg;
}
function updateAltTextWordCount() {
  const el = document.getElementById('jennieWordCount');
  if (!el) return;
  const text = document.getElementById('altText').value.trim();
  el.textContent = text ? text.split(/\s+/).filter(Boolean).length + ' words' : '';
}
function toggleGensokiSettings() {
  const panel = document.getElementById('gensokiSettingsPanel');
  if (panel) panel.style.display = panel.style.display !== 'none' ? 'none' : 'block';
}
function initGensokiSettingsUI() {
  const map = { AltText: 'altText', Captions: 'captions', Tags: 'tags', Categories: 'categories' };
  Object.keys(map).forEach(domKey => {
    const el = document.getElementById('gsToggle' + domKey);
    if (!el) return;
    el.checked = !!gensokiSettings[map[domKey]];
    el.addEventListener('pzg-ai-sync', function () { this.checked = !!gensokiSettings[map[domKey]]; });
    el.addEventListener('change', function () { gensokiSettings[map[domKey]] = this.checked; saveGensokiSettings(gensokiSettings); });
  });
}
// Disabled ONLY after a confirmed block (fail-open everywhere else).
function updateGensokiAvailability() {
  const btn = document.getElementById('gensokiGenerateBtn');
  if (!btn) return;
  const shouldDisable = !!workingFile && nsfwVerdict === 'blocked';
  btn.disabled = shouldDisable || gensokiIsGenerating;
  btn.classList.toggle('gensoki-locked', shouldDisable);
  const label = document.getElementById('gensokiBtnLabel');
  if (label && !gensokiIsGenerating) label.textContent = shouldDisable ? 'AI unavailable for this photo' : 'Generate with PhotoZone AI';
}

function aiLimitText(d) {
  const when = d && d.resets_at ? new Date(d.resets_at).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return "You've used your " + ((d && d.scope) || '') + ' PhotoZone AI allowance.' + (when ? ' It refreshes ' + when + '.' : '');
}
function showAiUsage(u) {
  const el = document.getElementById('aiUsageNote');
  if (!el) return;
  if (u && u.notice) { el.textContent = u.notice; el.style.display = 'block'; } else el.style.display = 'none';
}

async function generateGensokiContent() {
  if (AI_OFF || gensokiIsGenerating) return;
  if (!workingFile) { toast('error', 'No photo yet', 'Select a photo before using PhotoZone AI'); return; }
  if (nsfwVerdict === 'blocked') { toast('error', 'AI unavailable', 'This photo was flagged by our safety check, so AI tools are unavailable for it.'); return; }

  const requested = [];
  if (gensokiSettings.altText) requested.push('alt_text');
  if (gensokiSettings.captions) requested.push('captions');
  if (gensokiSettings.tags) requested.push('tags');
  if (gensokiSettings.categories) requested.push('categories');
  if (!requested.length) { setGensokiStatus('Nothing is switched on under Options. Enable at least one.', 'error'); return; }

  const btn = document.getElementById('gensokiGenerateBtn');
  const label = document.getElementById('gensokiBtnLabel');
  gensokiIsGenerating = true;
  const modelSelect=document.getElementById('visionModel');if(modelSelect)modelSelect.disabled=true;
  btn.disabled = true;
  btn.classList.add('loading');
  const originalLabel = label.textContent;
  label.textContent = 'Generating…';
  setGensokiStatus('PhotoZone AI is looking at your photo…', null);

  try {
    const current=workingFile,model=modelSelect?.value||'M4';
    const thumb=model==='M3'?(await (preparing||startPrepare()))?.thumb?.blob:null;
    const blob=thumb||await (await import(location.origin+'/vision-copy.js?v=1')).visionCopy(current,model);
    if(current!==workingFile)return;

    const manualCamEl = document.getElementById('manualCamera');
    const manualLensEl = document.getElementById('manualLens');
    const camera = (exifDetectedAny && exifCameraModel) ? exifCameraModel : (manualCamEl ? manualCamEl.value.trim() : '');
    const lens = (exifDetectedAny && exifLensModel) ? exifLensModel : (manualLensEl ? manualLensEl.value.trim() : '');

    const fd = new FormData();
    fd.append('file', blob, 'photo.webp');
    fd.append('csrf_token', document.getElementById('csrf_token').value);
    fd.append('components', requested.join(','));
    fd.append('vision_model',model);
    if (camera) fd.append('camera_model', camera);
    if (lens) fd.append('lens_model', lens);
    if (selectedLocationName) fd.append('location_name', selectedLocationName);

    const res = await fetch('generate_ai_content', { method: 'POST', body: fd, credentials: 'same-origin' });
    const rawAnswer = await res.text();
    let data;
    try { data = JSON.parse(rawAnswer); }
    catch (parseErr) {
      console.error('[PhotoZone AI] not JSON (HTTP ' + res.status + '):', rawAnswer.slice(0, 300));
      setGensokiStatus('Photo details are temporarily unavailable. Please try again.', 'error');
      return;
    }

    if (!data.success) {
      if (data.error === 'INSUFFICIENT_TOKENS' || data.code === 'LIMIT_REACHED') {
        setGensokiStatus(aiLimitText(data), 'error');
      } else {
        setGensokiStatus((data.error || 'Could not generate right now.') + (data.debug ? '  [admin: ' + data.debug + ']' : ''), 'error');
      }
      return;
    }

    if(current!==workingFile)return;
    gensokiLastResult = data.result;
    gensokiUsed = true;
    if (data.log_id) gensokiLogIds.push(data.log_id);
    applyGensokiResult(data.result);
    showAiUsage(data.usage);
    setGensokiStatus('Generated by ' + (data.result.vision_model || 'PhotoZone AI') + (data.cached ? ' · Cached, no tokens used' : ''), 'success');
  } catch (err) {
    console.error('[PhotoZone AI] error:', err);
    setGensokiStatus('Could not reach PhotoZone AI. Please try again.', 'error');
  } finally {
    gensokiIsGenerating = false;
    if(modelSelect)modelSelect.disabled=false;
    btn.disabled = false;
    btn.classList.remove('loading');
    label.textContent = originalLabel;
    updateGensokiAvailability();
  }
}

function applyGensokiResult(result) {
  if (result.analysis) gensokiAnalysis = result.analysis;

  if (result.alt_text) {
    gensokiAiOriginalAltText = result.alt_text;
    altTextSource = 'ai_generated';
    const area = document.getElementById('altText');
    area.value = result.alt_text;
    area.readOnly = true;
    area.dispatchEvent(new Event('input'));
    const editRow = document.getElementById('jennieEditRow');
    if (editRow) editRow.style.display = 'flex';
  }
  if (result.captions && result.captions.length) { gensokiCaptionOptions = result.captions; renderCaptionPicker(result.captions); }
  if (result.tags && result.tags.length) {
    result.tags.forEach(t => selectedTags.add(t));
    renderTags(document.getElementById('tagSearch').value);
    renderChips('tagChips', selectedTags, toggleTag);
  }
  if (result.categories && result.categories.length) {
    result.categories.forEach(c => selectedCategories.add(c));
    renderCats(document.getElementById('catSearch').value);
    renderChips('catChips', selectedCategories, toggleCat);
  }
  updateSteps(); updateSummary(); scheduleDraftSave();
}

function renderCaptionPicker(captions) {
  const wrap = document.getElementById('gensokiCaptionPicker');
  const optionsEl = document.getElementById('gensokiCaptionOptions');
  if (!wrap || !optionsEl) return;
  wrap.style.display = 'block';
  optionsEl.innerHTML = captions.map((c, i) => `<div class="gensoki-caption-card" data-idx="${i}" onclick="selectCaption(${i})">${escapeHtml(c)}</div>`).join('');
}
function selectCaption(idx) {
  const caption = gensokiCaptionOptions[idx];
  if (caption === undefined) return;
  const titleEl = document.getElementById('title');
  titleEl.value = caption;
  titleEl.dispatchEvent(new Event('input'));
  captionWasAiSelected = true;
  document.querySelectorAll('.gensoki-caption-card').forEach((el, i) => el.classList.toggle('selected', i === idx));
  toast('success', 'Title applied', 'You can still edit the title manually if you\u2019d like.');
}
function onAltTextEditToggle() {
  const checked = document.getElementById('jennieEditToggle').checked;
  const area = document.getElementById('altText');
  area.readOnly = !checked;
  if (checked) { area.focus(); if (gensokiAiOriginalAltText !== null) altTextSource = 'ai_edited'; }
  else if (gensokiAiOriginalAltText !== null && area.value === gensokiAiOriginalAltText) altTextSource = 'ai_generated';
}
function resetGensokiState() {
  gensokiAiOriginalAltText = null; altTextSource = 'manual'; gensokiCaptionOptions = [];
  gensokiLastResult = null; gensokiAnalysis = null; gensokiUsed = false; gensokiLogIds = []; captionWasAiSelected = false;
  const area = document.getElementById('altText');
  if (area) { area.value = ''; area.readOnly = false; area.dispatchEvent(new Event('input')); }
  const editRow = document.getElementById('jennieEditRow');
  if (editRow) editRow.style.display = 'none';
  const editToggle = document.getElementById('jennieEditToggle');
  if (editToggle) editToggle.checked = false;
  const picker = document.getElementById('gensokiCaptionPicker');
  if (picker) picker.style.display = 'none';
  const opts = document.getElementById('gensokiCaptionOptions');
  if (opts) opts.innerHTML = '';
  setGensokiStatus(null);
  const btn = document.getElementById('gensokiGenerateBtn');
  const label = document.getElementById('gensokiBtnLabel');
  if (btn) { btn.disabled = false; btn.classList.remove('loading'); }
  if (label) label.textContent = 'Generate with PhotoZone AI';
}

// ============================================================
// Location picker
// ============================================================
let locationSearchDebounce = null;
function initLocationPicker() {
  const input = document.getElementById('locationSearch');
  if (!input) return;
  input.addEventListener('input', function () {
    clearTimeout(locationSearchDebounce);
    const q = this.value.trim();
    if (q.length < 3) { document.getElementById('locationResults').innerHTML = ''; return; }
    locationSearchDebounce = setTimeout(() => searchLocations(q), 300);
  });
  loadRecentLocations();
}
async function searchLocations(query) {
  const resultsEl = document.getElementById('locationResults');
  if (!resultsEl) return;
  resultsEl.innerHTML = '<div class="location-loading">Searching…</div>';
  try {
    const res = await fetch('search_location?q=' + encodeURIComponent(query));
    const data = await res.json();
    if (!data.success || !data.results.length) { resultsEl.innerHTML = '<div class="no-results">No matches found</div>'; return; }
    resultsEl.innerHTML = data.results.map(r =>
      `<div class="location-result" onclick='selectLocation(${JSON.stringify(r).replace(/'/g, "&apos;")})'><span class="location-pin">📍</span> ${escapeHtml(r.display_name)}</div>`).join('');
  } catch (e) { resultsEl.innerHTML = '<div class="no-results">Search failed — please try again</div>'; }
}
async function loadRecentLocations() {
  const wrap = document.getElementById('locationRecentWrap');
  const list = document.getElementById('locationRecentList');
  if (!wrap || !list) return;
  try {
    const res = await fetch('recent_locations?action=list');
    const data = await res.json();
    if (!data.success || !data.results.length) return;
    wrap.style.display = 'block';
    list.innerHTML = data.results.map(r => `<div class="location-recent-chip" onclick='selectLocation(${JSON.stringify(r).replace(/'/g, "&apos;")})'>${escapeHtml(r.display_name)}</div>`).join('');
  } catch (e) { /* non-critical */ }
}
function selectLocation(loc) {
  selectedLocationId = loc.id;
  selectedLocationName = loc.display_name;
  document.getElementById('selectedLocationId').value = loc.id;
  document.getElementById('locationSelectedText').textContent = loc.display_name;
  document.getElementById('locationSelected').style.display = 'flex';
  document.getElementById('locationPickerBody').style.display = 'none';
  const fd = new FormData();
  fd.append('action', 'record');
  fd.append('location_id', loc.id);
  fd.append('csrf_token', document.getElementById('csrf_token').value);
  fetch('recent_locations', { method: 'POST', body: fd }).catch(() => { });
}
function clearSelectedLocation() {
  selectedLocationId = null; selectedLocationName = null;
  document.getElementById('selectedLocationId').value = '';
  document.getElementById('locationSelected').style.display = 'none';
  document.getElementById('locationPickerBody').style.display = 'block';
  document.getElementById('locationSearch').value = '';
  document.getElementById('locationResults').innerHTML = '';
}

// ============================================================
// Limits: everything comes from get_upload_quota (the numbers live in auth/limits_config.php on the server)
// ============================================================
const MAX_DIMENSION = 4000;   // only for the old fallback compressor below
let MAX_UPLOAD_BYTES = 20 * MB;
let PZ_QUOTA = {
  loaded: false, tier: 'free', dailyLimit: 0, weeklyLimit: 0, usedToday: 0, usedThisWeek: 0, storageUsed: 0, storageLimit: 0,
  clientMax: 20 * MB, main_ceiling_bytes: 0, main_good_bytes: 0, main_max_side: 0
};

async function fetchQuota() {
  try {
    const res = await fetch('get_upload_quota');
    const d = await res.json();
    if (d && d.success) {
      PZ_QUOTA = {
        loaded: true, special: !!d.special, tier: d.tier || 'free',
        dailyLimit: d.daily_limit, weeklyLimit: d.weekly_limit,
        usedToday: d.used_today, usedThisWeek: d.used_this_week,
        storageUsed: d.storage_used || 0, storageLimit: d.storage_limit || 0,
        clientMax: d.client_max_upload_bytes || 20 * MB,
        main_ceiling_bytes: d.main_ceiling_bytes || d.compress_target_bytes || 0,
        main_good_bytes: d.main_good_bytes || 0, main_max_side: d.main_max_side || 0
      };
      MAX_UPLOAD_BYTES = PZ_QUOTA.clientMax;
    }
  } catch (e) { console.warn('Could not load limits:', e); }
  renderQuotaPanel();
}

// Limits are shown as plain text. No popups, no upsell.
function renderQuotaPanel() {
  const badge = document.getElementById('maxSizeBadge');
  if (badge) badge.textContent = fmtKB(MAX_UPLOAD_BYTES) + ' max';
  const el = document.getElementById('quotaBar');
  if (!el || !PZ_QUOTA.loaded) return;
  const q = PZ_QUOTA;
  if (q.special) { el.style.display = 'none'; el.innerHTML = ''; return; }   // juror and curator pages: no limits shown
  const meter = (name, used, limit, text, left) => {
    const pct = limit > 0 ? Math.min(100, Math.round(used * 100 / limit)) : 0;
    const cls = limit > 0 && used >= limit ? ' full' : (pct >= 80 ? ' warn' : '');
    return '<div class="qm' + cls + '"><div class="qm-top"><span>' + name + '</span><b>' + text + '</b></div><div class="qm-bar"><i style="width:' + pct + '%"></i></div><div class="qm-sub">' + left + '</div></div>';
  };
  const lf = (u, l) => Math.max(0, l - u) + ' left';
  const parts = [meter('Today', q.usedToday, q.dailyLimit, q.usedToday + ' / ' + q.dailyLimit, lf(q.usedToday, q.dailyLimit)), meter('This week', q.usedThisWeek, q.weeklyLimit, q.usedThisWeek + ' / ' + q.weeklyLimit, lf(q.usedThisWeek, q.weeklyLimit))];
  if (q.storageLimit) parts.push(meter('Storage', q.storageUsed, q.storageLimit, fmtKB(q.storageUsed) + ' / ' + fmtKB(q.storageLimit), fmtKB(Math.max(0, q.storageLimit - q.storageUsed)) + ' left'));
  el.style.display = 'grid'; el.style.flexWrap = ''; el.style.gap = '';
  el.innerHTML = parts.join('');
  el.classList.toggle('full', q.usedToday >= q.dailyLimit || q.usedThisWeek >= q.weeklyLimit || (q.storageLimit > 0 && q.storageUsed >= q.storageLimit));
}

// ============================================================
// Old single-pass compressor: only the FALLBACK if the pipeline above cannot run on a device
// ============================================================
function compressToWebP(file, targetBytes, dimensionsOut) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      let { naturalWidth: w, naturalHeight: h } = img;
      if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
        w = Math.round(w * ratio); h = Math.round(h * ratio);
      }
      if (dimensionsOut && typeof dimensionsOut === 'object') { dimensionsOut.width = w; dimensionsOut.height = h; }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      try {
        let quality = 0.92;
        let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
        let guard = 0;
        while (blob && blob.size > targetBytes && guard++ < 14 && quality > 0.5) {
          quality = Math.max(0.5, quality - 0.08);
          blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
        }
        if (!blob) { reject(new Error('Image processing failed')); return; }
        resolve(blob);
      } catch (err) { reject(err); }
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
    img.src = objectUrl;
  });
}

// ============ EXIF detection for the "Camera & Lens" card ============
function fileToBinaryString(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsBinaryString(file);
  });
}
async function tryPiexifjs(file) {
  try {
    if (typeof piexif === 'undefined') return null;
    if (!/jpe?g$/i.test(file.name) && file.type !== 'image/jpeg') return null;
    const exifObj = piexif.load(await fileToBinaryString(file));
    if (!exifObj) return null;
    const zeroth = exifObj['0th'] || {}, exif = exifObj['Exif'] || {};
    const make = String(zeroth[piexif.ImageIFD.Make] || '').trim(), model = String(zeroth[piexif.ImageIFD.Model] || '').trim();
    const lens = String(exif[piexif.ExifIFD.LensModel] || '').trim();
    if (!make && !model && !lens) return null;
    const camera = (make && model && !model.toLowerCase().includes(make.toLowerCase())) ? make + ' ' + model : (model || make);
    return { camera, lens };
  } catch (err) { console.warn('[EXIF] piexifjs failed:', err); return null; }
}

async function readExifData(file) {
  const scanStatus = document.getElementById('exifScanStatus');
  const exifCard = document.getElementById('exifCard');
  const detectedBox = document.getElementById('exifDetected');
  const notDetectedBox = document.getElementById('exifNotDetected');
  exifCard.classList.add('show');
  detectedBox.style.display = 'none';
  notDetectedBox.style.display = 'none';
  scanStatus.style.display = 'flex';
  exifCameraModel = ''; exifLensModel = ''; exifDetectedAny = false;

  exifData = await PZPipeline.readExif(file);
  if (!exifData.camera && !exifData.lens) {
    const alt = await tryPiexifjs(file);
    if (alt) { exifData.camera = alt.camera; exifData.lens = alt.lens; }
  }
  scanStatus.style.display = 'none';

  const cameraFull = exifData.camera || '', lens = exifData.lens || '';
  exifDetectedAny = !!(cameraFull || lens);
  if (exifDetectedAny) {
    document.getElementById('exifCameraRow').style.display = cameraFull ? 'flex' : 'none';
    document.getElementById('exifLensRow').style.display = lens ? 'flex' : 'none';
    document.getElementById('exifCameraValue').textContent = cameraFull || '—';
    document.getElementById('exifLensValue').textContent = lens || '—';
    detectedBox.style.display = 'block';
    exifCameraModel = cameraFull;
    exifLensModel = lens;
  } else {
    notDetectedBox.style.display = 'block';
  }
}

// ============================================================
// Modals, toast, steps
// ============================================================
let openModalCount = 0;
function lockScroll() { openModalCount++; document.body.style.overflow = 'hidden'; }
function unlockScroll() { openModalCount = Math.max(0, openModalCount - 1); if (openModalCount === 0) document.body.style.overflow = ''; }

// Old name kept so every existing call still works. It now just explains the limit in a normal message.
function openPaywallModal(reason) {
  const storage = reason === 'STORAGE_LIMIT_REACHED' || (PZ_QUOTA.storageLimit > 0 && PZ_QUOTA.storageUsed >= PZ_QUOTA.storageLimit);
  const weekly = reason === 'WEEKLY_LIMIT_REACHED' || (PZ_QUOTA.weeklyLimit > 0 && PZ_QUOTA.usedThisWeek >= PZ_QUOTA.weeklyLimit);
  const msg = storage ? 'You have used all of your photo storage.'
    : (weekly ? 'You have reached your weekly upload limit (' + PZ_QUOTA.weeklyLimit + ').' : 'You have reached your daily upload limit (' + PZ_QUOTA.dailyLimit + ').');
  toast('error', 'Upload limit reached', msg);
  renderQuotaPanel();
}
function closePaywallModal() { /* nothing to close any more */ }

function toast(type, title, body) {
  const c = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<div class="toast-icon">${type === 'success' ? '✓' : '✕'}</div><div><div class="toast-title">${title}</div>${body ? `<div class="toast-body">${body}</div>` : ''}</div>`;
  c.appendChild(el);
  setTimeout(() => { el.classList.add('out'); el.addEventListener('animationend', () => el.remove()); }, 4500);
}

function updateSteps() {
  const states = [!!workingFile, document.getElementById('title').value.trim().length > 0, selectedCategories.size > 0 && selectedTags.size > 0, false];
  document.querySelectorAll('.step').forEach((s, i) => {
    s.classList.remove('active', 'done');
    const dot = s.querySelector('.step-dot');
    if (states[i]) { s.classList.add('done'); dot.textContent = '✓'; }
    else { if (states.slice(0, i).every(Boolean)) s.classList.add('active'); dot.textContent = i + 1; }
  });
  ['line1', 'line2', 'line3'].forEach((id, i) => document.getElementById(id).classList.toggle('done', states[i]));
}

const dropZone = document.getElementById('dropZone');
const contestChoice={};
if(window.PZEntry){
 PZEntry.chooser(dropZone,contestChoice,()=>PZ_QUOTA.loaded && (PZ_QUOTA.dailyLimit>0 && PZ_QUOTA.usedToday>=PZ_QUOTA.dailyLimit || PZ_QUOTA.weeklyLimit>0 && PZ_QUOTA.usedThisWeek>=PZ_QUOTA.weeklyLimit || PZ_QUOTA.storageLimit>0 && PZ_QUOTA.storageUsed>=PZ_QUOTA.storageLimit),()=>[...selectedCategories,...selectedTags]);
 PZEntry.sources(dropZone,processFile);
}
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('drag-over'); const f = e.dataTransfer.files[0]; if (f) processFile(f); });
document.getElementById('fileInput').onchange = e => { if (e.target.files[0]) processFile(e.target.files[0]); };

function setPreviewImage(file) {
  const imgEl = document.getElementById('preview');
  const objUrl = URL.createObjectURL(file);
  imgEl.onload = () => { URL.revokeObjectURL(objUrl); imgEl.onload = null; };
  imgEl.onerror = () => { URL.revokeObjectURL(objUrl); imgEl.onerror = null; };
  imgEl.src = objUrl;
}

async function processFile(f) {
  if (/svg/i.test(f.type) || /\.svgz?$/i.test(f.name)) { toast('error', 'Invalid file type', 'Please upload a photo, not a vector file'); return; }
  if (!f.type.startsWith('image/') && !/\.(heic|heif|avif|tiff?|bmp|gif|jpe?g|png|webp)$/i.test(f.name)) { toast('error', 'Invalid file type', 'Please select a photo (JPEG, PNG, WEBP, HEIC, AVIF, TIFF, GIF or BMP)'); return; }
  if (f.size > MAX_UPLOAD_BYTES) { toast('error', 'File too large', 'Maximum file size is ' + fmtKB(MAX_UPLOAD_BYTES)); return; }
  if (!(await canOpenImage(f))) { toast('error', 'This browser cannot open that format', 'Open it in another browser or save it as JPEG or PNG first'); return; }

  prepareToken++; prepared = null; preparing = null; exifData = null;
  originalFile = f;
  workingFile = f;
  resetUploadState();
  resetGensokiState();
  resetNsfwCheckState();

  setPreviewImage(f);
  document.getElementById('previewWrapper').classList.add('show');
  dropZone.style.display = 'none';
  document.getElementById('fileMeta').textContent = f.name;
  updateSummary(); updateSteps(); updateCropButtonVisibility(); updateGensokiAvailability();

  setCompressStatus('Reading photo details…', false);
  await readExifData(f);          // 1. EXIF first
  exifFullPromise = readExifFull(f);   // everything, in the background
  updateSteps();
  startPrepare();                 // 2. main, 3. thumbnail, in the background
}

function removeFile() {
  prepareToken++; prepared = null; preparing = null; exifData = null; exifFullPromise = null;
  originalFile = null; workingFile = null;
  duplicateCheckResult = null;
  clearDuplicateWarning();
  resetGensokiState();
  resetNsfwCheckState();
  resetUploadState();

  document.getElementById('preview').src = '';
  document.getElementById('previewWrapper').classList.remove('show');
  document.getElementById('fileInput').value = '';
  document.getElementById('compressStatus').className = 'compress-status';
  dropZone.style.display = '';

  exifCameraModel = ''; exifLensModel = ''; exifDetectedAny = false;
  document.getElementById('exifCard').classList.remove('show');
  document.getElementById('exifDetected').style.display = 'none';
  document.getElementById('exifNotDetected').style.display = 'none';
  document.getElementById('exifScanStatus').style.display = 'none';
  document.getElementById('manualCamera').value = '';
  document.getElementById('manualLens').value = '';
  const toggle = document.getElementById('stripExifToggle');
  if (toggle) toggle.checked = true;

  updateSummary(); updateSteps(); updateCropButtonVisibility(); updateUploadStatusIndicator();
}

function updateCropButtonVisibility() {
  const btn = document.getElementById('cropTriggerBtn');
  if (!btn) return;
  const titleEmpty = document.getElementById('title').value.trim().length === 0;
  btn.style.display = (workingFile && titleEmpty) ? 'inline-flex' : 'none';
}

let cropperInstance = null;
function openCropModal() {
  if (!originalFile) return;
  if (document.getElementById('title').value.trim().length > 0) return;
  const modal = document.getElementById('cropModal');
  const img = document.getElementById('cropperImage');
  img.src = URL.createObjectURL(originalFile);
  modal.classList.add('show');
  lockScroll();
  img.onload = () => {
    if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
    cropperInstance = new Cropper(img, {
      viewMode: 1, dragMode: 'move', autoCropArea: 1, background: false, responsive: true, checkOrientation: true,
      zoomOnWheel: true, zoomOnTouch: true, wheelZoomRatio: 0.08, minCropBoxWidth: 40, minCropBoxHeight: 40,
      guides: true, center: true, highlight: true, toggleDragModeOnDblclick: false,
    });
  };
}
function closeCropModal() {
  document.getElementById('cropModal').classList.remove('show');
  unlockScroll();
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
}
function cropRotate(deg) { if (cropperInstance) cropperInstance.rotate(deg); }
function cropZoom(delta) { if (cropperInstance) cropperInstance.zoom(delta); }
function cropReset() { if (cropperInstance) cropperInstance.reset(); }

async function applyCrop() {
  if (!cropperInstance) return;
  const canvas = cropperInstance.getCroppedCanvas({ maxWidth: 6000, maxHeight: 6000, imageSmoothingQuality: 'high' });
  if (!canvas) { toast('error', 'Crop failed', 'Please try again'); return; }
  canvas.toBlob(async (blob) => {
    if (!blob) { toast('error', 'Crop failed', 'Please try again'); return; }
    workingFile = new File([blob], originalFile.name, { type: 'image/webp' });
    duplicateCheckResult = null;
    clearDuplicateWarning();
    setPreviewImage(workingFile);
    document.getElementById('fileMeta').textContent = originalFile.name + ' (cropped)';
    closeCropModal();
    toast('success', 'Crop applied', 'Your framing will be used on submit');
    startPrepare();               // the EXIF read from the original is kept
  }, 'image/webp', 0.97);
}

// ============================================================
// Duplicate detection: a real gate at Submit
// ============================================================
function clearDuplicateWarning() {
  const box = document.getElementById('duplicateWarning');
  if (box) box.style.display = 'none';
  duplicateCheckResult = null;
}
async function checkForDuplicate(blob) {
  try {
    const fd = new FormData();
    fd.append('file', blob, 'check.webp');
    fd.append('csrf_token', document.getElementById('csrf_token').value);
    const res = await fetch('check_duplicate', { method: 'POST', body: fd });
    const data = await res.json();
    return data.success ? data : null;
  } catch (e) { console.warn('Duplicate check failed (proceeding as if none found):', e); return null; }
}
function showDuplicateWarningGate(result) {
  return new Promise((resolve) => {
    const box = document.getElementById('duplicateWarning');
    if (!box) { resolve(); return; }
    const label = result.is_exact_duplicate ? "This looks identical to a photo you've already uploaded." : "This looks very similar to a photo you've already uploaded.";
    box.innerHTML = `<div style="display:flex;gap:8px"><img width="100" src="${escapeHtml(document.getElementById('preview').src)}" alt="Your selection"><img width="100" src="${escapeHtml(result.match_preview || '')}" alt="Earlier approved upload"></div><div class="dup-warning-text">⚠ ${label} Uploading is paused — continue only if this is intentional.</div><button type="button" class="dup-dismiss" id="dupContinueBtn">Continue anyway</button>`;
    box.style.display = 'flex';
    document.getElementById('dupContinueBtn').addEventListener('click', () => { box.style.display = 'none'; resolve(); }, { once: true });
  });
}

// ============================================================
// Submit-time pipeline
// ============================================================
const WORKER_URL = 'https://img.photozonegraphy.com';

function updateUploadStatusIndicator() {
  const el = document.getElementById('uploadStatusIndicator');
  if (!el) return;
  if (isUploadingToR2) {
    el.style.display = 'flex'; el.className = 'upload-status-indicator show';
    el.innerHTML = `<div class="compress-dot"></div><span id="uploadStatusText">Uploading photo…</span>`;
  } else if (hasUploadedToR2 && r2ImageUrl) {
    el.style.display = 'flex'; el.className = 'upload-status-indicator show done';
    el.innerHTML = `<span>✓</span><span>Photo uploaded</span>`;
  } else { el.style.display = 'none'; }
}
function setUploadStatusText(msg) { const el = document.getElementById('uploadStatusText'); if (el) el.textContent = msg; }

async function uploadBlobToWorker(blob, fileKey) {
  const fd = new FormData();
  fd.append('file', blob, fileKey.split('/').pop());
  fd.append('type', 'gallery');
  fd.append('key', fileKey);
  const res = await fetch(WORKER_URL, { method: 'POST', body: fd, mode: 'cors' });
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch (_) { }
    throw new Error(`Worker ${res.status}: ${detail || res.statusText}`);
  }
  const data = await res.json();
  if (!data.url) throw new Error('Worker returned no URL');
  return data;
}

// ============================================================
// ORIGINAL KEPT FOR ADMINS (private store, max 50 MB, same format as the file, deleted automatically after a time)
// Never blocks the upload: if anything fails the photo is still published without a stored original.
// ============================================================
const ORIG_MAX = 50 * MB;
const ORIG_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff' };

async function canOpenImage(file) {
  try { if (window.createImageBitmap) { const b = await createImageBitmap(file); try { b.close(); } catch (e) { } return true; } } catch (e) { /* try the old way */ }
  return new Promise(res => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(true); }; i.onerror = () => { URL.revokeObjectURL(u); res(false); }; i.src = u; });
}
async function openBitmap(file) {
  if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* fall through */ } }
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('open')); }; i.src = u; });
}
const bmpW = b => b.naturalWidth || b.width, bmpH = b => b.naturalHeight || b.height;
const canvasBlob = (c, type, q) => new Promise(r => c.toBlob(b => r(b), type, q));

/** The file as it is when it is 50 MB or less. Bigger: the same format, made smaller until it fits (quality first, then size). */
async function fitOriginal(file) {
  const ext0 = (file.name.split('.').pop() || '').toLowerCase();
  const type0 = file.type || ORIG_TYPES[ext0] || '';
  let w = null, h = null, bmp = null;
  try { bmp = await openBitmap(file); w = bmpW(bmp); h = bmpH(bmp); } catch (e) { bmp = null; }
  if (file.size <= ORIG_MAX) { if (bmp && bmp.close) try { bmp.close(); } catch (e) { } return { blob: file, name: file.name, type: type0, optimized: false, sourceSize: file.size, width: w, height: h }; }
  if (!bmp) return null;                                     // too big and this browser cannot re-encode it
  const keep = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };
  const outType = keep[type0] ? type0 : 'image/jpeg';        // HEIC, TIFF and the like come out as JPEG
  const outExt = keep[outType];
  const lossy = outType !== 'image/png';
  let scale = 1, best = null, bw = w, bh = h;
  for (let round = 0; round < 12 && !best; round++) {
    bw = Math.max(1, Math.round(w * scale)); bh = Math.max(1, Math.round(h * scale));
    const c = document.createElement('canvas'); c.width = bw; c.height = bh;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, bw, bh);
    if (lossy) {
      let b = await canvasBlob(c, outType, 0.95);
      if (b && b.size <= ORIG_MAX) { best = b; break; }
      let lo = 0.6, hi = 0.95;
      const lowB = await canvasBlob(c, outType, lo);
      if (lowB && lowB.size <= ORIG_MAX) {
        best = lowB;
        for (let i = 0; i < 5; i++) { const mid = (lo + hi) / 2, m = await canvasBlob(c, outType, mid); if (m && m.size <= ORIG_MAX) { best = m; lo = mid; } else hi = mid; }
        break;
      }
    } else {
      const b = await canvasBlob(c, outType);
      if (b && b.size <= ORIG_MAX) { best = b; break; }
    }
    scale *= 0.86;
  }
  if (bmp.close) try { bmp.close(); } catch (e) { }
  if (!best) return null;
  const base = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return { blob: best, name: base + '.' + outExt, type: outType, optimized: true, sourceSize: file.size, width: bw, height: bh };
}

function putToStore(url, blob, type, onPct) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url, true);
    if (type) x.setRequestHeader('Content-Type', type);
    if (onPct) x.upload.onprogress = e => { if (e.lengthComputable) onPct(Math.round(e.loaded / e.total * 100)); };
    x.onload = () => (x.status >= 200 && x.status < 300) ? res() : rej(new Error('Store ' + x.status));
    x.onerror = () => rej(new Error('Store network error'));
    x.send(blob);
  });
}

function reportOrig(msg) {      // tells the admin page (Original images > Settings) why an original was not kept
  try { fetch('original_sign', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: document.getElementById('csrf_token').value, report: String(msg).slice(0, 170) }) }).catch(() => { }); } catch (e) { }
}
async function keepOriginal(file, thumbBlob) {
  try {
    if (!file) return null;
    const fit = await fitOriginal(file);
    if (!fit || !fit.blob || fit.blob.size > ORIG_MAX) { reportOrig('Page: could not prepare the file (' + (file.type || 'no type') + ', ' + file.size + ' bytes)'); return null; }
    const sign = await fetch('original_sign', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.getElementById('csrf_token').value, name: fit.name, type: fit.type, size: fit.blob.size })
    }).then(r => r.json()).catch(() => null);
    if (!sign || !sign.ok) { reportOrig('Page: signing failed: ' + (sign && sign.error ? sign.error : 'no answer')); return null; }
    let last = -10;
    await putToStore(sign.put_url, fit.blob, fit.type, p => { if (p - last >= 10 || p === 100) { last = p; setUploadStatusText('Uploading your photo… ' + p + '%'); } });
    if (thumbBlob && sign.thumb_put_url) { try { await putToStore(sign.thumb_put_url, thumbBlob, thumbBlob.type || 'image/webp'); } catch (e) { /* the admin page works without it */ } }
    return { key: sign.key, name: fit.name, type: fit.type, size: fit.blob.size, width: fit.width, height: fit.height, optimized: fit.optimized, source_size: fit.sourceSize };
  } catch (e) { console.warn('Original not kept:', e); reportOrig('Page: ' + (e && e.message ? e.message : e)); return null; }
}

/**
 * Order at Submit:
 *   1. limits check (the server answers with the real numbers)
 *   2. duplicate check on the original bytes (pauses until "Continue anyway")
 *   3. safety check on the thumbnail (the server decides if this account needs one; fail-open: only a confirmed block stops the upload)
 *   4. upload the main photo and the thumbnail together
 * The main photo and thumbnail were already made in the background; if that failed we fall back to a single
 * plain compression with no thumbnail.
 */
async function buildAndUploadImage(sourceFile, title, firstCategory) {
  isUploadingToR2 = true;
  updateUploadStatusIndicator();
  try {
    const preflight = await fetch('check_can_upload').then(r => r.json()).catch(() => null);
    if (preflight && preflight.success && preflight.can_upload === false) {
      openPaywallModal(preflight.reason);
      throw new Error('QUOTA_BLOCKED');
    }

    setUploadStatusText('Checking for duplicates…');
    const dupResult = await checkForDuplicate(sourceFile);
    let exactHash = null, phash = null;
    if (dupResult) {
      exactHash = dupResult.exact_hash || null;
      phash = dupResult.phash || null;
      if (dupResult.is_exact_duplicate || dupResult.is_similar) {
        duplicateCheckResult = dupResult;
        await showDuplicateWarningGate(dupResult);
      }
    }

    if (!prepared) setUploadStatusText('Preparing your photo…');
    const p = await (preparing || startPrepare());

    setUploadStatusText('Checking your photo…');
    await runContentSafetyCheck(sourceFile);
    if (!nsfwUploadAllowed) throw new Error('NSFW_BLOCKED');

    setUploadStatusText('Uploading photo…');
    const dims = {};
    let mainBlob, thumbBlob = null, ext = 'webp';
    if (p) {
      mainBlob = p.main.blob; thumbBlob = p.thumb.blob; ext = p.main.ext;
      dims.width = p.main.width; dims.height = p.main.height;
    } else {
      mainBlob = await compressToWebP(sourceFile, PZ_QUOTA.main_ceiling_bytes || 3 * MB, dims);
    }

    const fileKey = buildFileKey(title, firstCategory, ext);
    const thumbKey = fileKey.replace(/\.(webp|jpg)$/, '_thumb.$1');
    const originalJob = keepOriginal(sourceFile, thumbBlob);          // never rejects; null when it could not be kept
    const [mainData, thumbData] = await Promise.all([
      uploadBlobToWorker(mainBlob, fileKey),
      thumbBlob ? uploadBlobToWorker(thumbBlob, thumbKey) : Promise.resolve(null)
    ]);
    setUploadStatusText('Uploading your photo…');
    r2Original = await originalJob;

    r2ImageUrl = mainData.url;
    r2FileKey = mainData.key || fileKey;
    r2ImageWidth = dims.width || null;
    r2ImageHeight = dims.height || null;
    r2ImageFileSizeBytes = mainBlob.size || null;
    if (thumbData && thumbData.url) {
      r2ThumbUrl = thumbData.url;
      r2ThumbWidth = p.thumb.width; r2ThumbHeight = p.thumb.height; r2ThumbSize = p.thumb.size;
    }
    r2ExactHash = exactHash;
    r2Phash = phash;
    hasUploadedToR2 = true;
  } finally {
    isUploadingToR2 = false;
    updateUploadStatusIndicator();
  }
}

document.getElementById('title').addEventListener('input', function () {
  const cc = document.getElementById('charCount');
  cc.textContent = this.value.length + ' / 100';
  cc.classList.toggle('warning', this.value.length > 100);
  updateSteps(); updateSummary(); updateAltPreview();
  scheduleDraftSave();
  updateCropButtonVisibility();
});

document.getElementById('altText').addEventListener('input', function () {
  const cc = document.getElementById('altCharCount');
  cc.textContent = this.value.length + ' / 1000';
  cc.classList.toggle('warning', this.value.length > 1000);
  document.getElementById('altPreviewHelp').style.display = this.value.trim().length ? 'none' : 'block';
  updateAltTextWordCount();
  if (gensokiAiOriginalAltText === null) altTextSource = 'manual';
  else if (this.value !== gensokiAiOriginalAltText) altTextSource = 'ai_edited';
  scheduleDraftSave();
});

document.querySelectorAll('.card').forEach(card => {
  card.querySelectorAll('input, textarea').forEach(inp => {
    inp.addEventListener('focus', () => card.classList.add('focused'));
    inp.addEventListener('blur', () => card.classList.remove('focused'));
  });
});

function fuzzyMatch(list, query) {
  if (!query || !query.trim()) return list;
  query = query.toLowerCase().trim();
  const a = [], b = [], c = [];
  for (const item of list) {
    const l = item.toLowerCase();
    if (l.startsWith(query)) a.push(item);
    else if (l.includes(query)) b.push(item);
    else if (levenshtein(l, query) <= 2) c.push(item);
  }
  return [...a, ...b, ...c];
}
function levenshtein(a, b) {
  const m = [];
  for (let i = 0; i <= b.length; i++) m[i] = [i];
  for (let j = 0; j <= a.length; j++) m[0][j] = j;
  for (let i = 1; i <= b.length; i++)
    for (let j = 1; j <= a.length; j++)
      m[i][j] = b[i - 1] === a[j - 1] ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
  return m[b.length][a.length];
}
function debounce(fn, ms) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }

function renderPills(cid, items, sel, toggleFn) {
  const box = document.getElementById(cid);
  if (!items.length) { box.innerHTML = '<div class="no-results">No matches found</div>'; return; }
  box.innerHTML = '';
  const frag = document.createDocumentFragment();
  items.forEach((item, i) => {
    const el = document.createElement('div');
    el.className = 'pill' + (sel.has(item) ? ' selected' : '');
    el.textContent = item;
    if (i < 60) el.style.animationDelay = `${i * 12}ms`;
    el.addEventListener('click', () => toggleFn(item));
    frag.appendChild(el);
  });
  box.appendChild(frag);
}
function renderCats(q = '') { renderPills('catBox', fuzzyMatch(categories, q), selectedCategories, toggleCat); }
function renderTags(q = '') { renderPills('tagBox', fuzzyMatch(tags, q), selectedTags, toggleTag); }

function toggleCat(cat) {
  selectedCategories.has(cat) ? selectedCategories.delete(cat) : selectedCategories.add(cat);
  renderCats(document.getElementById('catSearch').value);
  renderChips('catChips', selectedCategories, toggleCat);
  updateSteps(); updateSummary(); scheduleDraftSave();
}
function toggleTag(tag) {
  selectedTags.has(tag) ? selectedTags.delete(tag) : selectedTags.add(tag);
  renderTags(document.getElementById('tagSearch').value);
  renderChips('tagChips', selectedTags, toggleTag);
  updateSteps(); updateSummary(); scheduleDraftSave();
}
function renderChips(cid, set, toggleFn) {
  const box = document.getElementById(cid);
  if (!set.size) { box.innerHTML = '<span class="empty-chips">None selected</span>'; return; }
  box.innerHTML = '';
  set.forEach(item => {
    const el = document.createElement('span');
    el.className = 'chip';
    el.innerHTML = `${escapeHtml(item)}<svg class="chip-x" viewBox="0 0 12 12"><line x1="1" y1="1" x2="11" y2="11"/><line x1="11" y1="1" x2="1" y2="11"/></svg>`;
    el.addEventListener('click', () => toggleFn(item));
    box.appendChild(el);
  });
}
function clearSearch(type) {
  const inp = document.getElementById(type + 'Search');
  inp.value = ''; document.getElementById(type + 'Clear').classList.remove('show');
  type === 'cat' ? renderCats() : renderTags(); inp.focus();
}
const dCat = debounce(q => renderCats(q), 80);
const dTag = debounce(q => renderTags(q), 80);
document.getElementById('catSearch').addEventListener('input', function () { document.getElementById('catClear').classList.toggle('show', this.value.length > 0); dCat(this.value); });
document.getElementById('tagSearch').addEventListener('input', function () { document.getElementById('tagClear').classList.toggle('show', this.value.length > 0); dTag(this.value); });

function updateSummary() {
  document.getElementById('summaryFile').textContent = originalFile ? originalFile.name : '—';
  document.getElementById('summaryCats').textContent = selectedCategories.size ? selectedCategories.size + ' selected' : '—';
  document.getElementById('summaryTags').textContent = selectedTags.size ? selectedTags.size + ' selected' : '—';
}
function setProgress(pct, label) {
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressPct').textContent = pct + '%';
  document.getElementById('progressLabel').textContent = label;
  document.getElementById('progressWrap').classList.add('show');
}
function hideProgress() { document.getElementById('progressWrap').classList.remove('show'); }

// ============================================================
// Drafts: client-side only (localStorage). Max 3.
// ============================================================
const DRAFT_KEY = 'pzg_upload_drafts';
const MAX_DRAFTS = 3;
function getDrafts() { try { const raw = localStorage.getItem(DRAFT_KEY); return raw ? JSON.parse(raw) : []; } catch (e) { return []; } }
function setDrafts(drafts) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch (e) { console.warn('Could not save draft:', e); } }
let currentDraftId = null;
let draftSaveTimer = null;
function scheduleDraftSave() { clearTimeout(draftSaveTimer); draftSaveTimer = setTimeout(saveCurrentDraft, 900); }

function saveCurrentDraft() {
  const title = document.getElementById('title').value.trim();
  const altText = document.getElementById('altText').value.trim();
  if (!title && !altText && selectedCategories.size === 0 && selectedTags.size === 0) return;
  let drafts = getDrafts();
  const payload = {
    id: currentDraftId || ('draft_' + Date.now()), title, altText,
    categories: [...selectedCategories], tags: [...selectedTags],
    hasImage: !!originalFile, imageName: originalFile ? originalFile.name : null, savedAt: Date.now(),
  };
  currentDraftId = payload.id;
  const idx = drafts.findIndex(d => d.id === currentDraftId);
  if (idx >= 0) drafts[idx] = payload; else drafts.unshift(payload);
  if (drafts.length > MAX_DRAFTS) drafts = drafts.slice(0, MAX_DRAFTS);
  setDrafts(drafts);
  renderDraftBanner();
}
function loadDraft(id) {
  const d = getDrafts().find(x => x.id === id);
  if (!d) return;
  currentDraftId = d.id;
  document.getElementById('title').value = d.title || '';
  document.getElementById('title').dispatchEvent(new Event('input'));
  document.getElementById('altText').value = d.altText || '';
  document.getElementById('altText').dispatchEvent(new Event('input'));
  selectedCategories = new Set(d.categories || []);
  selectedTags = new Set(d.tags || []);
  renderCats(); renderTags();
  renderChips('catChips', selectedCategories, toggleCat);
  renderChips('tagChips', selectedTags, toggleTag);
  updateSteps(); updateSummary();
  if (d.hasImage) toast('error', 'Photo not restored', 'Drafts only save text — please re-select: ' + (d.imageName || 'your photo'));
  closeDraftsModal();
}
function deleteDraft(id) {
  setDrafts(getDrafts().filter(d => d.id !== id));
  if (currentDraftId === id) currentDraftId = null;
  renderDraftsList();
  renderDraftBanner();
}
function renderDraftBanner() {
  const el = document.getElementById('draftBanner');
  if (!el) return;
  const drafts = getDrafts();
  if (!drafts.length) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  document.getElementById('draftCount').textContent = drafts.length;
}
function openDraftsModal() { renderDraftsList(); document.getElementById('draftsModal').classList.add('show'); lockScroll(); }
function closeDraftsModal() { document.getElementById('draftsModal').classList.remove('show'); unlockScroll(); }
function renderDraftsList() {
  const box = document.getElementById('draftsList');
  const drafts = getDrafts();
  if (!drafts.length) { box.innerHTML = '<div class="no-results">No saved drafts</div>'; return; }
  box.innerHTML = drafts.map(d => `
    <div class="draft-row">
      <div class="draft-info">
        <div class="draft-title">${(d.title || 'Untitled').replace(/</g, '&lt;')}</div>
        <div class="draft-meta">${d.categories.length} categories · ${d.tags.length} tags · saved ${new Date(d.savedAt).toLocaleString()}</div>
      </div>
      <div class="draft-actions">
        <button class="btn secondary small" onclick="loadDraft('${d.id}')">Resume</button>
        <button class="btn danger small" onclick="deleteDraft('${d.id}')">Delete</button>
      </div>
    </div>`).join('');
}

window.addEventListener('beforeunload', function (e) {
  if (uploadCompleted) return;
  if (!!originalFile || document.getElementById('title').value.trim().length > 0) { e.preventDefault(); e.returnValue = ''; }
});

const BTN_RESET_HTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> Upload`;
function resetBtn() {
  const btn = document.getElementById('submitBtn');
  btn.disabled = false;
  document.getElementById('btnInner').innerHTML = BTN_RESET_HTML;
  hideProgress();
}

// ============ Photo of the Month Awards ============
let PZ_MONTHLY = { themes: [], monthLabel: '', monthKey: '', usedThisMonth: 0, limit: 3, loaded: false };

function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }

async function fetchMonthlyThemes() {
  const select = document.getElementById('monthlyThemeSelect');
  try {
    const res = await fetch('get_monthly_themes');
    const data = await res.json();
    if (!data.success) throw new Error('Could not load themes');
    PZ_MONTHLY.themes = data.themes || [];
    PZ_MONTHLY.monthLabel = data.month_label || '';
    PZ_MONTHLY.monthKey = data.month_key || '';
    PZ_MONTHLY.usedThisMonth = data.used_this_month || 0;
    PZ_MONTHLY.limit = data.monthly_limit || 3;
    PZ_MONTHLY.loaded = true;
    const labelEl = document.getElementById('monthlyMonthLabel');
    if (labelEl) labelEl.textContent = PZ_MONTHLY.monthLabel || 'this month\u2019s';
    renderMonthlyQuota();
    renderMonthlyThemeOptions();
  } catch (e) {
    console.warn('Could not load monthly themes:', e);
    if (select) { select.innerHTML = '<option value="">Themes unavailable — try again later</option>'; select.disabled = true; }
  }
}
function renderMonthlyThemeOptions() {
  const select = document.getElementById('monthlyThemeSelect');
  if (!select) return;
  if (!PZ_MONTHLY.themes.length) { select.innerHTML = '<option value="">No themes open right now</option>'; select.disabled = true; return; }
  select.disabled = PZ_MONTHLY.usedThisMonth >= PZ_MONTHLY.limit;
  select.innerHTML = '<option value="">Select a theme…</option>' + PZ_MONTHLY.themes.map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
}
function renderMonthlyQuota() {
  const el = document.getElementById('monthlyQuota');
  if (!el) return;
  const used = PZ_MONTHLY.usedThisMonth, limit = PZ_MONTHLY.limit, atLimit = used >= limit;
  el.className = 'monthly-quota' + (atLimit ? ' full' : '');
  el.innerHTML = atLimit
    ? `<span>${used} / ${limit} monthly entries used</span><span>Limit reached for ${escapeHtml(PZ_MONTHLY.monthLabel)}</span>`
    : `<span>${used} / ${limit} monthly entries used</span><span>${limit - used} left this month</span>`;
}
const monthlyToggleEl = document.getElementById('monthlyEnterToggle');
if (monthlyToggleEl) {
  monthlyToggleEl.addEventListener('change', function () {
    const body = document.getElementById('monthlyBody');
    const card = document.getElementById('cardMonthly');
    if (this.checked) { body.style.display = 'block'; card.classList.add('armed'); if (!PZ_MONTHLY.loaded) fetchMonthlyThemes(); }
    else { body.style.display = 'none'; card.classList.remove('armed'); document.getElementById('monthlyThemeSelect').value = ''; }
  });
}
fetchMonthlyThemes();

// ============ upload() ============
async function upload() {
  if (!workingFile) { toast('error', 'No image selected', 'Please choose a photo to upload'); return; }

  const title = document.getElementById('title').value.trim();
  if (!title) { toast('error', 'Title required', 'Give your photo a title before publishing'); return; }
  if (!selectedCategories.size) { toast('error', 'No category selected', 'Select at least one category'); return; }
  if (!selectedTags.size) { toast('error', 'No tags selected', 'Select at least one tag'); return; }

  // Already at a limit? Say so right away, before anything is uploaded.
  if (PZ_QUOTA.loaded && ((PZ_QUOTA.dailyLimit > 0 && PZ_QUOTA.usedToday >= PZ_QUOTA.dailyLimit) ||
    (PZ_QUOTA.weeklyLimit > 0 && PZ_QUOTA.usedThisWeek >= PZ_QUOTA.weeklyLimit) ||
    (PZ_QUOTA.storageLimit > 0 && PZ_QUOTA.storageUsed >= PZ_QUOTA.storageLimit))) {
    openPaywallModal();
    return;
  }

  const btn = document.getElementById('submitBtn');
  const btnInner = document.getElementById('btnInner');
  btn.disabled = true;
  btnInner.innerHTML = '<div class="spinner"></div> Uploading…';
  setProgress(15, 'Preparing your photo…');

  const firstCategory = [...selectedCategories][0] || '';
  try {
    await buildAndUploadImage(workingFile, title, firstCategory);
  } catch (err) {
    if (err.message === 'NSFW_BLOCKED') { /* modal already shown */ }
    else if (err.message !== 'QUOTA_BLOCKED') {
      console.error('[PZ upload] upload failed:', err);
      toast('error', 'Upload failed', 'Could not upload your photo — please check your connection and try again');
    }
    resetBtn();
    return;
  }
  if (!r2ImageUrl) { toast('error', 'Upload incomplete', 'Your photo could not be uploaded — please try again'); resetBtn(); return; }
  setProgress(60, 'Saving details…');

  const monthlyToggle = document.getElementById('monthlyEnterToggle');
  const enteringMonthly = !!(monthlyToggle && monthlyToggle.checked);
  let monthlyThemeId = null;
  if (enteringMonthly) {
    const themeVal = document.getElementById('monthlyThemeSelect').value;
    if (!themeVal) { toast('error', 'Theme required', 'Choose a theme for the monthly awards, or turn off the toggle'); resetBtn(); return; }
    if (PZ_MONTHLY.usedThisMonth >= PZ_MONTHLY.limit) { toast('error', 'Monthly limit reached', `You've already submitted ${PZ_MONTHLY.limit} photos this month`); resetBtn(); return; }
    monthlyThemeId = parseInt(themeVal, 10);
  }

  const altInput = document.getElementById('altText').value.trim();
  const altText = altInput.substring(0, 1000);

  // "Don't save camera, lens and location details": the files never carry hidden metadata anyway, so this
  // simply decides whether the values we read are stored.
  const stripExifToggle = document.getElementById('stripExifToggle');
  const shouldStripExif = !!(stripExifToggle && stripExifToggle.checked);
  const manualCamera = document.getElementById('manualCamera') ? document.getElementById('manualCamera').value.trim() : '';
  const manualLens = document.getElementById('manualLens') ? document.getElementById('manualLens').value.trim() : '';
  const cameraModel = (exifDetectedAny && exifCameraModel) ? exifCameraModel : manualCamera;     // always saved; the switch only controls the photo file
  const lensModel = (exifDetectedAny && exifLensModel) ? exifLensModel : manualLens;
  const altWasTyped = altInput.length > 0;
  const cameraLensWasAuto = exifDetectedAny && !!exifCameraModel && cameraModel === exifCameraModel;
  const metadataSource = (!altWasTyped && cameraLensWasAuto) ? 'auto' : 'manual';

  const captionSource = (captionWasAiSelected && gensokiCaptionOptions.includes(title)) ? 'ai_generated' : 'manual';
  const captionAiOptions = (captionSource === 'ai_generated' && gensokiCaptionOptions.length) ? JSON.stringify(gensokiCaptionOptions) : null;

  const exifFullObj = !exifFullPromise ? null : await exifFullPromise;
  setProgress(70, 'Saving to database…');
  try {
    const saveRes = await fetch('save_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: r2ImageUrl,
        file_key: r2FileKey,
        orig: r2Original,
        thumb_url: r2ThumbUrl,
        thumb_width: r2ThumbWidth,
        thumb_height: r2ThumbHeight,
        thumb_file_size_bytes: r2ThumbSize,
        exif: exifData || null,
        exif_full: exifFullObj,
        ai_analysis: gensokiAnalysis,
        ai_used: gensokiUsed,
        ai_log_ids: gensokiLogIds,
        alt_text: altText,
        alt_text_source: altTextSource,
        alt_text_ai_original: gensokiAiOriginalAltText,
        caption_source: captionSource,
        caption_ai_options: captionAiOptions,
        location_id: selectedLocationId,
        title,
        categories: [...selectedCategories],
        tags: [...selectedTags],
        camera_model: cameraModel,
        lens_model: lensModel,
        metadata_source: metadataSource,
        strip_exif: shouldStripExif,
        duplicate_receipt: duplicateCheckResult?.receipt || null, exact_hash: r2ExactHash,
        phash: r2Phash,
        image_width: r2ImageWidth,
        image_height: r2ImageHeight,
        image_file_size_bytes: r2ImageFileSizeBytes,
        monthly_theme_id: monthlyThemeId,
        safety_token: nsfwSafetyToken,
        csrf_token: document.getElementById('csrf_token').value,
      }),
    });

    setProgress(90, 'Finalizing…');
    const resultRaw = (await saveRes.text()).trim();
    const resultLines = resultRaw.split('\n').map(l => l.trim());
    const result = resultLines[0];
    const monthlyStatus = resultLines[1] || null;

    if (result === 'SUCCESS') {
      setProgress(100, 'Done!');
      if (monthlyStatus === 'MONTHLY_ENTERED') {
        toast('success', 'Uploaded & entered!', 'Submitted to the moderation queue and this month\u2019s awards.');
        PZ_MONTHLY.usedThisMonth++; renderMonthlyQuota(); renderMonthlyThemeOptions();
      } else if (monthlyStatus === 'MONTHLY_LIMIT_REACHED') {
        toast('error', 'Monthly limit reached', 'Photo uploaded, but you\u2019ve already used your 3 monthly award entries.');
      } else if (monthlyStatus === 'MONTHLY_INVALID_THEME') {
        toast('error', 'Theme unavailable', 'Photo uploaded, but that theme is no longer open — please pick another next time.');
      } else if (monthlyStatus === 'MONTHLY_ERROR') {
        toast('error', 'Monthly entry failed', 'Photo uploaded, but something went wrong entering the awards. Contact support if this repeats.');
      } else {
        toast('success', 'Uploaded!', 'Your Art will appear after moderation.');
      }
      PZ_QUOTA.usedToday++;
      PZ_QUOTA.usedThisWeek++;
      PZ_QUOTA.storageUsed += (r2ImageFileSizeBytes || 0) + (r2ThumbSize || 0);
      renderQuotaPanel();
      if (currentDraftId) { deleteDraft(currentDraftId); currentDraftId = null; }
      uploadCompleted = true;
      if(!window.PZEntry?.saved(contestChoice,workingFile,title))setTimeout(() => location.reload(), 1800);
    } else if (result === 'DAILY_LIMIT_REACHED' || result === 'WEEKLY_LIMIT_REACHED' || result === 'STORAGE_LIMIT_REACHED') {
      resetBtn();
      openPaywallModal(result);
      return;
    } else if (result === 'NSFW_BLOCKED') {
      resetBtn();
      openNsfwBlockModal();
      return;
    } else if (result === 'IMAGE_TOO_LARGE') {
      throw new Error('This photo is larger than your plan allows. Please try again.');
    } else {
      throw new Error(result || 'Unknown server error');
    }
  } catch (err) {
    toast('error', 'Save failed', err.message);
    console.error('[PZ upload] save_image error:', err);
    resetBtn();
  }
}

// ============================================================
// Fetch + cache tags/categories from the database (4 h, sessionStorage)
// ============================================================
const TAGS_CATEGORIES_CACHE_KEY = 'pzg_tags_categories_cache';
const TAGS_CATEGORIES_CACHE_TTL_MS = 4 * 60 * 60 * 1000;

async function fetchTagsAndCategories() {
  try {
    const cachedRaw = sessionStorage.getItem(TAGS_CATEGORIES_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached.expiresAt > Date.now() && Array.isArray(cached.tags) && Array.isArray(cached.categories)) {
        tags = cached.tags; categories = cached.categories;
        return;
      }
    }
  } catch (e) { /* fall through to a fresh fetch */ }
  try {
    const res = await fetch('get_tags_categories');
    const data = await res.json();
    if (data.success) {
      tags = data.tags || [];
      categories = data.categories || [];
      try { sessionStorage.setItem(TAGS_CATEGORIES_CACHE_KEY, JSON.stringify({ tags, categories, expiresAt: Date.now() + TAGS_CATEGORIES_CACHE_TTL_MS })); } catch (e) { /* skip caching */ }
    } else { console.warn('[PZ] Could not load tags/categories:', data.error); }
  } catch (e) { console.warn('[PZ] Failed to fetch tags/categories:', e); }
}

renderCats(); renderTags();
renderChips('catChips', selectedCategories, toggleCat);
renderChips('tagChips', selectedTags, toggleTag);
updateSummary(); updateSteps();
quotaReady = fetchQuota();
renderDraftBanner();
initGensokiSettingsUI();
initLocationPicker();

const tagsAndCategoriesLoaded = fetchTagsAndCategories().then(() => {
  renderCats(); renderTags();
  renderChips('catChips', selectedCategories, toggleCat);
  renderChips('tagChips', selectedTags, toggleTag);
});