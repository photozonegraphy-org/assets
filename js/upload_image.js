const categories = [
  "Portrait", "Landscape", "Street", "Wildlife",
  "Astrophotography", "Abstract", "Macro", "Architecture",
  "Fashion", "Food", "Sports", "Travel",
  "Underwater", "Aerial / Drone", "Night Photography", "Black and White",
  "Documentary", "Fine Art", "Wedding", "Event",
  "Product", "Commercial", "Nature", "Wildlife Birds",
  "Marine Life", "Insects", "Seascape", "Mountain Landscape",
  "Desert Landscape", "Urban Landscape", "Rural Life", "Cityscape",
  "Skyline", "Nightscape", "Long Exposure", "Aerial Landscape",
  "Panorama", "Minimalism", "Conceptual", "Fine Art Nude",
  "Environmental Portrait", "Studio Portrait", "Candid Portrait", "Self-Portrait",
  "Family Portrait", "Newborn", "Maternity", "Children",
  "Pet Photography", "Equine Photography", "Fashion Editorial", "Fashion Beauty",
  "Street Style", "Beauty", "Glamour", "Boudoir",
  "Editorial", "Photojournalism", "War and Conflict", "Humanitarian",
  "Social Documentary", "Cultural Heritage", "Travel Portrait", "Travel Landscape",
  "Adventure", "Extreme Sports", "Motorsport", "Action Sports",
  "Team Sports", "Individual Sports", "Outdoor Sports", "Water Sports",
  "Winter Sports", "Concert Photography", "Music Festival", "Nightlife",
  "Real Estate", "Interior Design", "Architecture Detail", "Interior Architecture",
  "Industrial", "Urban Exploration", "Still Life", "Food Styling",
  "Beverage Photography", "Studio Product", "Lifestyle Product", "E-commerce Product",
  "Jewelry Photography", "Automotive", "Aviation", "Nautical and Boats",
  "Agriculture", "Rural Landscape", "Forest", "Botanical",
  "Fungi", "Weather Photography", "Storm Chasing", "Aurora",
  "Milky Way", "Lunar and Solar", "Astro Landscape", "Drone Abstract",
  "Underwater Portrait", "Freediving", "Scuba", "Surfing",
  "Snow and Ice", "Waterfalls", "Rivers and Lakes", "National Parks",
  "Wildlife Safari", "Birds in Flight", "Macro Insects", "Macro Flowers",
  "Macro Water Drops", "Flat Lay", "Corporate and Business", "Headshot",
  "Editorial Portrait", "Cosplay", "Dance Photography", "Theatre and Performance",
  "Fine Art Landscape", "Fine Art Portrait", "Experimental", "Double Exposure",
  "Film Photography", "Instant Film / Polaroid", "Infrared Photography", "Light Painting",
  "Silhouette", "Reflections", "Symmetry and Patterns", "Autumn",
  "Winter Scenes", "Spring", "Summer", "Monochrome",
  "Vintage Style", "Conservation Photography", "Deep Sky Astro", "Aerial Cityscape",
  "Religious and Spiritual", "Festivals and Celebrations", "Street Portrait", "Everyday Life",
  "Photo Essay", "Other",
];

const tags = [
  "golden hour", "blue hour", "backlit", "side lighting", "rim light", "hard light",
  "soft light", "natural light", "artificial light", "studio lighting", "flash photography", "off-camera flash",
  "ambient light", "low light", "high key", "low key", "silhouette", "chiaroscuro",
  "dappled light", "window light", "candlelight", "neon light", "string lights", "sun flare",
  "lens flare", "overcast light", "diffused light", "spotlight", "moonlight", "starlight",
  "twilight", "dusk", "dawn", "midday sun", "harsh shadows", "soft shadows",
  "contre-jour", "long exposure", "short exposure", "double exposure", "light painting", "panning shot",
  "motion blur", "freeze motion", "tilt-shift", "bokeh", "shallow depth of field", "deep depth of field",
  "hdr", "panorama", "macro", "wide angle", "telephoto shot", "fisheye",
  "infrared", "black and white", "sepia tone", "film grain", "cross processing", "multiple exposure",
  "astrophotography", "star trails", "light trails", "zoom burst", "focus stacking", "drone shot",
  "aerial view", "low angle", "high angle", "bird's eye view", "worm's eye view", "dutch angle",
  "top down", "flat lay", "reflection shot", "mirror image", "through the lens", "fine art nude",
  "split toning", "rule of thirds", "leading lines", "symmetry", "pattern", "texture",
  "framing", "negative space", "minimalism", "depth", "layering", "foreground interest",
  "repetition", "golden ratio", "centered composition", "asymmetry", "juxtaposition", "scale",
  "contrast", "color contrast", "tonal contrast", "geometric shapes", "curves", "diagonal lines",
  "vanishing point", "mountain", "forest", "waterfall", "river", "lake",
  "ocean", "beach", "desert", "canyon", "valley", "cave",
  "glacier", "volcano", "meadow", "wetland", "coastline", "cliff",
  "sand dunes", "rock formation", "snow", "ice", "rain", "fog",
  "mist", "clouds", "storm clouds", "lightning", "rainbow", "sunrise",
  "sunset", "wildflowers", "autumn leaves", "cherry blossom", "tree", "forest path",
  "countryside", "farmland", "vineyard", "tundra", "savanna", "jungle",
  "rainforest", "lion", "tiger", "elephant", "bear", "wolf",
  "fox", "deer", "eagle", "owl", "hawk", "hummingbird",
  "butterfly", "dragonfly", "bee", "spider", "frog", "lizard",
  "snake", "turtle", "shark", "dolphin", "whale", "seal",
  "penguin", "flamingo", "peacock", "parrot", "horse", "cat",
  "dog", "farm animal", "insect macro", "bird portrait", "bird in flight", "animal eye",
  "safari animal", "skyline", "skyscraper", "bridge", "street scene", "alleyway",
  "graffiti", "subway", "train station", "market", "crowd", "traffic",
  "neon sign", "rooftop", "construction site", "abandoned building", "urban decay", "staircase",
  "door", "window", "facade", "rooftop view", "city lights", "street market",
  "urban texture", "industrial zone", "factory", "warehouse", "portrait", "candid portrait",
  "environmental portrait", "couple", "family", "newborn", "child", "elderly",
  "group photo", "crowd portrait", "street portrait", "fashion model", "dancer", "musician",
  "athlete", "worker", "traditional dress", "cultural attire", "festival goer", "street performer",
  "protest", "wedding couple", "bride", "groom", "first dance", "laughter",
  "emotion", "expression", "eye contact", "hands", "silhouette portrait", "profile shot",
  "food styling", "fine dining", "street food", "coffee", "dessert", "bakery",
  "cocktail", "wine", "fresh produce", "spices", "food macro", "food flat lay",
  "chef at work", "farmers market food", "bbq", "seafood", "vegan dish", "breakfast",
  "picnic", "backpacking", "road trip", "hiking trail", "camping", "hotel room",
  "airport", "train travel", "boat trip", "hot air balloon", "local market", "temple",
  "mosque", "church", "castle", "ruins", "historic site", "village life",
  "tuk tuk", "rickshaw", "festival travel", "souvenir", "street vendor", "travel portrait",
  "moody", "dramatic", "serene", "peaceful", "vibrant", "muted tones",
  "pastel", "warm tones", "cool tones", "earthy tones", "monochrome", "high contrast",
  "dreamy", "ethereal", "nostalgic", "melancholic", "joyful", "cinematic",
  "minimal", "maximalist", "bold color", "desaturated", "colorful", "grayscale",
  "duotone", "teal and orange", "black and white contrast", "spring bloom", "summer heat", "autumn colors",
  "winter snow", "rainy season", "foggy morning", "stormy sky", "clear sky", "heatwave",
  "frost", "hailstorm", "monsoon", "film simulation", "vintage filter", "matte finish",
  "split toning edit", "color grading", "dodge and burn", "composite image", "panorama stitch", "astro stack",
  "black and white conversion", "selective color", "grain added", "clarity enhanced", "vignette", "breaking news",
  "press photography", "conflict zone", "humanitarian aid", "protest march", "election coverage", "natural disaster",
  "refugee crisis", "daily life documentary", "photo essay series", "street documentary", "corporate headshot", "team photo",
  "office life", "startup culture", "product launch", "branding shoot", "behind the scenes", "event coverage",
  "conference photography", "trade show",
];

let webpBlob = null;
let originalFile = null;
let selectedCategories = new Set();
let selectedTags = new Set();

// EXIF state — populated before compression ever touches the file
let exifCameraMake = '';
let exifCameraModel = '';
let exifLensModel = '';
let exifDetectedAny = false;

function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 50);
}
function pad3(n) { return String(Math.floor(Math.random() * 900) + 100); }
function todayStamp() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}
function humanDate() {
  const d = new Date();
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function buildFileKey(title, firstCategory) {
  const titleSlug = slugify(title) || 'untitled';
  const userSlug = slugify(PZ_USER.username) || 'photographer';
  const catSlug = slugify(firstCategory) || 'general';
  const rand3 = pad3();
  const date = todayStamp();
  return `gallery-images/${titleSlug}_${userSlug}_${catSlug}_${date}_${rand3}.webp`;
}

// Smart default alt text: title, photographer, country, upload date
function buildAltText(title) {
  const parts = [title || 'Untitled', `Captured by ${PZ_USER.fullName}`];
  if (PZ_USER.country) parts.push(PZ_USER.country);
  parts.push(humanDate());
  parts.push('PhotoZoneGraphy');
  return parts.join(' — ').substring(0, 1000);
}

function updateAltPreview() {
  const title = document.getElementById('title').value.trim();
  const preview = buildAltText(title || 'Your photo title');
  document.getElementById('altAutoPreview').textContent = preview;
}

const MAX_DIMENSION = 4000;

// Quota/tier state, populated by fetchQuota() before any upload can proceed.
let PZ_QUOTA = { isPro: false, dailyLimit: 5, usedToday: 0, compressTargetBytes: 1 * 1024 * 1024 };

async function fetchQuota() {
  try {
    const res = await fetch('get_upload_quota');
    const data = await res.json();
    if (data.success) {
      PZ_QUOTA = {
        isPro: !!data.is_pro,
        dailyLimit: data.daily_limit,
        usedToday: data.used_today,
        compressTargetBytes: data.compress_target_bytes,
      };
    }
  } catch (e) {
    console.warn('Could not load quota info:', e);
  }
  renderQuotaBar();
}

function renderQuotaBar() {
  const el = document.getElementById('quotaBar');
  if (!el) return;
  if (PZ_QUOTA.isPro) {
    el.innerHTML = `<div class="quota-label"><span>Pro plan</span><span>Unlimited uploads today</span></div>`;
    return;
  }
  const used = PZ_QUOTA.usedToday;
  const limit = PZ_QUOTA.dailyLimit;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const atLimit = used >= limit;
  el.innerHTML = `
        <div class="quota-label">
            <span>${used} / ${limit} uploads today</span>
            <span>${atLimit ? 'Limit reached' : (limit - used) + ' left'}</span>
        </div>
        <div class="quota-track"><div class="quota-fill${atLimit ? ' full' : ''}" style="width:${pct}%"></div></div>
        <button type="button" class="quota-upgrade-link" onclick="openPaywallModal()">${atLimit ? 'Upgrade to Pro for unlimited uploads →' : 'Want higher limits? Go Pro →'}</button>
    `;
}

function compressToWebP(file) {
  const targetBytes = PZ_QUOTA.compressTargetBytes;
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      let { naturalWidth: w, naturalHeight: h } = img;
      if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      try {
        // Step quality down until under the tier's target size, same
        // pattern already used elsewhere in this codebase for avatars/banners.
        let quality = 0.92;
        const minQ = 0.5;
        let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
        let guard = 0;
        while (blob && blob.size > targetBytes && guard++ < 14 && quality > minQ) {
          quality = Math.max(minQ, quality - 0.08);
          blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
        }
        if (!blob) { reject(new Error('Image processing failed')); return; }
        resolve(blob);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
    img.src = objectUrl;
  });
}
// ============ EXIF detection (runs on the ORIGINAL file, before compression) ============
//
// Three independent libraries are tried in order. Cameras/phones encode EXIF
// (and especially LensModel / MakerNote lens info) inconsistently enough that
// no single parser reads every file correctly — if one returns nothing useful,
// the next one gets a full independent attempt on the same original file.
//   1. ExifReader — broadest tag dictionary, most reliable overall reader
//   2. exifr      — different parser internals, good second opinion
//   3. piexifjs   — low-level APP1/TIFF walker, last-resort for JPEGs
//
// Each helper below returns null (never throws past its own try/catch) so the
// cascade always continues to the next tool instead of dying on one bad file.

function normalizeCameraLens(make, model, lens) {
  make = (make || '').toString().trim();
  model = (model || '').toString().trim();
  lens = (lens || '').toString().trim();

  // Avoid duplicating the make inside the model (e.g. "Canon Canon EOS R5")
  let cameraFull = model;
  if (make && model && !model.toLowerCase().includes(make.toLowerCase())) {
    cameraFull = `${make} ${model}`;
  } else if (make && !model) {
    cameraFull = make;
  }
  return { cameraFull: cameraFull.trim(), lens };
}

async function tryExifReader(file) {
  try {
    if (typeof ExifReader === 'undefined') return null;
    const tags = await ExifReader.load(file, { expanded: true });
    const exif = tags.exif || tags;
    const get = (t) => t && (t.description ?? t.value);

    const make = get(exif.Make);
    const model = get(exif.Model);
    const lens = get(exif.LensModel) || get(exif.Lens) || get(exif.LensInfo) || get(exif['Lens Model']);

    if (!make && !model && !lens) return null;
    return normalizeCameraLens(make, model, lens);
  } catch (err) {
    console.warn('[EXIF] ExifReader failed, trying next tool:', err);
    return null;
  }
}

async function tryExifr(file) {
  try {
    if (typeof exifr === 'undefined') return null;
    const output = await exifr.parse(file, {
      tiff: true, ifd0: true, exif: true, gps: false, xmp: false, icc: false, jfif: false, iptc: false
    });
    if (!output) return null;

    const make = output.Make;
    const model = output.Model;
    const lens = output.LensModel || output.LensInfo || output.Lens;

    if (!make && !model && !lens) return null;
    return normalizeCameraLens(make, model, lens);
  } catch (err) {
    console.warn('[EXIF] exifr failed, trying next tool:', err);
    return null;
  }
}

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
    // piexifjs only understands JPEG's APP1 segment
    if (!/jpe?g$/i.test(file.name) && file.type !== 'image/jpeg') return null;

    const binaryStr = await fileToBinaryString(file);
    const exifObj = piexif.load(binaryStr);
    if (!exifObj) return null;

    const zeroth = exifObj['0th'] || {};
    const exif = exifObj['Exif'] || {};

    const make = zeroth[piexif.ImageIFD.Make];
    const model = zeroth[piexif.ImageIFD.Model];
    const lens = exif[piexif.ExifIFD.LensModel];

    if (!make && !model && !lens) return null;
    return normalizeCameraLens(make, model, lens);
  } catch (err) {
    console.warn('[EXIF] piexifjs failed, no more tools to try:', err);
    return null;
  }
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

  exifCameraMake = ''; exifCameraModel = ''; exifLensModel = ''; exifDetectedAny = false;

  // Run the cascade — first tool to find a camera or lens wins.
  let result = await tryExifReader(file);
  if (!result || (!result.cameraFull && !result.lens)) {
    result = await tryExifr(file);
  }
  if (!result || (!result.cameraFull && !result.lens)) {
    result = await tryPiexifjs(file);
  }

  scanStatus.style.display = 'none';

  const cameraFull = result ? result.cameraFull : '';
  const lens = result ? result.lens : '';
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

function openPaywallModal() {
  let modal = document.getElementById('paywallModal');
  if (!modal) {
    const atLimit = !PZ_QUOTA.isPro && PZ_QUOTA.usedToday >= PZ_QUOTA.dailyLimit;
    modal = document.createElement('div');
    modal.id = 'paywallModal';
    modal.className = 'paywall-overlay';
    modal.innerHTML = `
            <div class="paywall-card">
                <button class="paywall-close" onclick="closePaywallModal()" aria-label="Close">✕</button>
                <div class="paywall-icon">✦</div>
                <h2 class="paywall-title">${atLimit ? "You've reached today's upload limit" : 'Get more with Pro'}</h2>
                <p class="paywall-sub">Free accounts get 5 uploads a day at 10 MB quality. Go Pro for unlimited daily uploads at 30 MB quality — plus more.</p>
                <div class="paywall-benefits">
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Unlimited daily uploads</div>
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Higher quality — 50 MB per photo, (vs 10 MB on free version)</div>
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Verified photographer badge</div>
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Custom profile themes</div>
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Premium banner templates</div>
                    <div class="paywall-benefit"><span class="pb-check">✓</span> See who viewed your profile and many more</div>
                </div>
                <a href="/membership" class="paywall-cta">Compare Plans →</a>
                <button class="paywall-later" onclick="closePaywallModal()">Maybe later</button>
            </div>
        `;
    document.body.appendChild(modal);
  } else {
    // Modal already built — refresh the headline in case quota state
    // changed since it was first created (e.g. they've since hit the limit).
    const atLimit = !PZ_QUOTA.isPro && PZ_QUOTA.usedToday >= PZ_QUOTA.dailyLimit;
    const titleEl = modal.querySelector('.paywall-title');
    if (titleEl) titleEl.textContent = atLimit ? "You've reached today's upload limit" : 'Get more with Pro';
  }
  modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closePaywallModal() {
  const modal = document.getElementById('paywallModal');
  if (modal) modal.classList.remove('show');
  document.body.style.overflow = '';
}

function toast(type, title, body) {
  const c = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<div class="toast-icon">${type === 'success' ? '✓' : '✕'}</div><div><div class="toast-title">${title}</div>${body ? `<div class="toast-body">${body}</div>` : ''}</div>`;
  c.appendChild(el);
  setTimeout(() => { el.classList.add('out'); el.addEventListener('animationend', () => el.remove()); }, 4500);
}

function updateSteps() {
  const states = [
    !!webpBlob,
    document.getElementById('title').value.trim().length > 0,
    selectedCategories.size > 0 && selectedTags.size > 0,
    false
  ];
  document.querySelectorAll('.step').forEach((s, i) => {
    s.classList.remove('active', 'done');
    const dot = s.querySelector('.step-dot');
    if (states[i]) { s.classList.add('done'); dot.textContent = '✓'; }
    else { if (states.slice(0, i).every(Boolean)) s.classList.add('active'); dot.textContent = i + 1; }
  });
  ['line1', 'line2', 'line3'].forEach((id, i) =>
    document.getElementById(id).classList.toggle('done', states[i]));
}

const dropZone = document.getElementById('dropZone');
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault(); dropZone.classList.remove('drag-over');
  const f = e.dataTransfer.files[0]; if (f) processFile(f);
});
document.getElementById('fileInput').onchange = e => { if (e.target.files[0]) processFile(e.target.files[0]); };

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024; // 30 MB in the frontend

async function processFile(f) {
  if (!f.type.startsWith('image/') && !/\.(heic|heif)$/i.test(f.name)) {
    toast('error', 'Invalid file type', 'Please select JPEG, PNG, or WEBP'); return;
  }
  if (f.size > MAX_UPLOAD_BYTES) { toast('error', 'File too large', 'Maximum file size is 30 MB'); return; }
  originalFile = f;
  webpBlob = null;
  const objUrl = URL.createObjectURL(f);
  document.getElementById('preview').src = objUrl;
  document.getElementById('previewWrapper').classList.add('show');
  dropZone.style.display = 'none';
  updateSummary(); updateSteps();

  const statusEl = document.getElementById('compressStatus');
  const textEl = document.getElementById('compressText');
  statusEl.className = 'compress-status show';
  textEl.textContent = 'Uploading…';

  // 1) Read EXIF FIRST, on the original file — before any compression can strip it.
  await readExifData(f);

  // 2) Only now compress to WebP. User-facing copy never mentions compression/optimization.
  try {
    const blob = await compressToWebP(f);
    webpBlob = blob;

    document.getElementById('fileMeta').textContent = f.name;

    statusEl.className = 'compress-status show done';
    textEl.textContent = 'Photo ready';

    updateSteps();
  } catch (err) {
    console.warn('Image processing failed, using original:', err);
    webpBlob = f;
    statusEl.className = 'compress-status show done';
    textEl.textContent = 'Photo ready';
    updateSteps();
  }

  URL.revokeObjectURL(objUrl);
}

function removeFile() {
  webpBlob = null; originalFile = null;
  document.getElementById('preview').src = '';
  document.getElementById('previewWrapper').classList.remove('show');
  document.getElementById('fileInput').value = '';
  document.getElementById('compressStatus').className = 'compress-status';
  dropZone.style.display = '';

  // reset EXIF state/UI
  exifCameraMake = ''; exifCameraModel = ''; exifLensModel = ''; exifDetectedAny = false;
  document.getElementById('exifCard').classList.remove('show');
  document.getElementById('exifDetected').style.display = 'none';
  document.getElementById('exifNotDetected').style.display = 'none';
  document.getElementById('exifScanStatus').style.display = 'none';
  document.getElementById('manualCamera').value = '';
  document.getElementById('manualLens').value = '';
  const toggle = document.getElementById('stripExifToggle');
  if (toggle) toggle.checked = true;

  updateSummary(); updateSteps();
}

document.getElementById('title').addEventListener('input', function () {
  const cc = document.getElementById('charCount');
  cc.textContent = this.value.length + ' / 100';
  cc.classList.toggle('warning', this.value.length > 100);
  updateSteps(); updateSummary(); updateAltPreview();
});

document.getElementById('altText').addEventListener('input', function () {
  const cc = document.getElementById('altCharCount');
  cc.textContent = this.value.length + ' / 1000';
  cc.classList.toggle('warning', this.value.length > 1000);
  document.getElementById('altPreviewHelp').style.display = this.value.trim().length ? 'none' : 'block';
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
  updateSteps(); updateSummary();
}
function toggleTag(tag) {
  selectedTags.has(tag) ? selectedTags.delete(tag) : selectedTags.add(tag);
  renderTags(document.getElementById('tagSearch').value);
  renderChips('tagChips', selectedTags, toggleTag);
  updateSteps(); updateSummary();
}

function renderChips(cid, set, toggleFn) {
  const box = document.getElementById(cid);
  if (!set.size) { box.innerHTML = '<span class="empty-chips">None selected</span>'; return; }
  box.innerHTML = '';
  set.forEach(item => {
    const el = document.createElement('span');
    el.className = 'chip';
    el.innerHTML = `${item}<svg class="chip-x" viewBox="0 0 12 12"><line x1="1" y1="1" x2="11" y2="11"/><line x1="11" y1="1" x2="1" y2="11"/></svg>`;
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
document.getElementById('catSearch').addEventListener('input', function () {
  document.getElementById('catClear').classList.toggle('show', this.value.length > 0); dCat(this.value);
});
document.getElementById('tagSearch').addEventListener('input', function () {
  document.getElementById('tagClear').classList.toggle('show', this.value.length > 0); dTag(this.value);
});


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


const WORKER_URL = 'https://img.photozonegraphy.com';
const BTN_RESET_HTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> Submit to PhotoZone Graphy`;

function resetBtn() {
  const btn = document.getElementById('submitBtn');
  btn.disabled = false;
  document.getElementById('btnInner').innerHTML = BTN_RESET_HTML;
  hideProgress();
}

async function upload() {
  if (!PZ_QUOTA.isPro && PZ_QUOTA.usedToday >= PZ_QUOTA.dailyLimit) {
    openPaywallModal();
    return;
  }
  if (!webpBlob) {
    toast('error', 'No image selected', 'Please choose a photo to upload'); return;
  }
  const title = document.getElementById('title').value.trim();
  if (!title) { toast('error', 'Title required', 'Give your photo a title before publishing'); return; }
  if (!selectedCategories.size) { toast('error', 'No category selected', 'Select at least one category'); return; }
  if (!selectedTags.size) { toast('error', 'No tags selected', 'Select at least one tag'); return; }

  const firstCategory = [...selectedCategories][0];
  const fileKey = buildFileKey(title, firstCategory);

  const altInput = document.getElementById('altText').value.trim();
  const altText = (altInput || buildAltText(title)).substring(0, 1000);

  // Resolve camera/lens: prefer EXIF-detected values, fall back to manual entry
  const manualCamera = document.getElementById('manualCamera') ? document.getElementById('manualCamera').value.trim() : '';
  const manualLens = document.getElementById('manualLens') ? document.getElementById('manualLens').value.trim() : '';
  const cameraModel = (exifDetectedAny && exifCameraModel) ? exifCameraModel : manualCamera;
  const lensModel = (exifDetectedAny && exifLensModel) ? exifLensModel : manualLens;
  // 'auto' only when EXIF actually supplied the value being sent; any manual
  // typing (camera, lens, or alt text) marks the whole submission 'manual'
  const altWasTyped = altInput.length > 0;
  const cameraLensWasAuto = exifDetectedAny && !!exifCameraModel && cameraModel === exifCameraModel;
  const metadataSource = (!altWasTyped && cameraLensWasAuto) ? 'auto' : 'manual';

  const btn = document.getElementById('submitBtn');
  const btnInner = document.getElementById('btnInner');
  btn.disabled = true;
  btnInner.innerHTML = '<div class="spinner"></div> Uploading…';
  setProgress(10, 'Uploading to cloud storage…');
  let uploadData;
  try {
    const fd = new FormData();
    fd.append('file', webpBlob, fileKey.split('/').pop());
    fd.append('type', 'gallery');
    fd.append('key', fileKey);

    const uploadRes = await fetch(WORKER_URL, {
      method: 'POST',
      body: fd,
      mode: 'cors',
    });

    if (!uploadRes.ok) {
      let detail = '';
      try { detail = await uploadRes.text(); } catch (_) { }
      throw new Error(`Worker ${uploadRes.status}: ${detail || uploadRes.statusText}`);
    }

    uploadData = await uploadRes.json();
    if (!uploadData.url) throw new Error('Worker returned no URL');

  } catch (err) {
    const msg = err.message.includes('fetch')
      ? 'Cannot reach upload server. Check your connection or try again.'
      : err.message;
    toast('error', 'Upload failed', msg);
    console.error('[PZ upload] Worker fetch error:', err);
    resetBtn(); return;
  }
  setProgress(60, 'Saving to database…');
  try {
    const saveRes = await fetch('save_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: uploadData.url,
        file_key: uploadData.key || fileKey,
        alt_text: altText,
        title,
        categories: [...selectedCategories],
        tags: [...selectedTags],
        camera_model: cameraModel,
        lens_model: lensModel,
        metadata_source: metadataSource,
        csrf_token: document.getElementById('csrf_token').value,
      }),
    });

    setProgress(90, 'Finalizing…');
    const result = (await saveRes.text()).trim();

    if (result === 'SUCCESS') {
      setProgress(100, 'Done!');
      toast('success', 'Uploaded!', 'Your Art will appear after moderation.');
      PZ_QUOTA.usedToday++;
      renderQuotaBar();
      setTimeout(() => location.reload(), 1800);
    } else if (result === 'DAILY_LIMIT_REACHED') {
      resetBtn();
      openPaywallModal();
      return;
    } else {
      throw new Error(result || 'Unknown server error');
    }

  } catch (err) {
    toast('error', 'Save failed', err.message);
    console.error('[PZ upload] save_image error:', err);
    resetBtn();
  }
}

renderCats(); renderTags();
renderChips('catChips', selectedCategories, toggleCat);
renderChips('tagChips', selectedTags, toggleTag);
updateSummary(); updateSteps();
fetchQuota();


// ============ Photo of the Month Awards (append to upload_image.js) ============

let PZ_MONTHLY = {
    themes: [],
    monthLabel: '',
    monthKey: '',
    usedThisMonth: 0,
    limit: 3,
    loaded: false,
};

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

        document.getElementById('monthlyMonthLabel').textContent = PZ_MONTHLY.monthLabel || 'this month\u2019s';
        renderMonthlyQuota();
        renderMonthlyThemeOptions();
    } catch (e) {
        console.warn('Could not load monthly themes:', e);
        select.innerHTML = '<option value="">Themes unavailable — try again later</option>';
        select.disabled = true;
    }
}

function renderMonthlyThemeOptions() {
    const select = document.getElementById('monthlyThemeSelect');
    if (!PZ_MONTHLY.themes.length) {
        select.innerHTML = '<option value="">No themes open right now</option>';
        select.disabled = true;
        return;
    }
    const atLimit = PZ_MONTHLY.usedThisMonth >= PZ_MONTHLY.limit;
    select.disabled = atLimit;
    select.innerHTML = '<option value="">Select a theme…</option>' +
        PZ_MONTHLY.themes.map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
}

function renderMonthlyQuota() {
    const el = document.getElementById('monthlyQuota');
    const used = PZ_MONTHLY.usedThisMonth;
    const limit = PZ_MONTHLY.limit;
    const atLimit = used >= limit;
    el.className = 'monthly-quota' + (atLimit ? ' full' : '');
    el.innerHTML = atLimit
        ? `<span>${used} / ${limit} monthly entries used</span><span>Limit reached for ${escapeHtml(PZ_MONTHLY.monthLabel)}</span>`
        : `<span>${used} / ${limit} monthly entries used</span><span>${limit - used} left this month</span>`;
}

function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s ?? '';
    return d.innerHTML;
}

document.getElementById('monthlyEnterToggle').addEventListener('change', function () {
    const body = document.getElementById('monthlyBody');
    const card = document.getElementById('cardMonthly');
    if (this.checked) {
        body.style.display = 'block';
        card.classList.add('armed');
        if (!PZ_MONTHLY.loaded) fetchMonthlyThemes();
    } else {
        body.style.display = 'none';
        card.classList.remove('armed');
        document.getElementById('monthlyThemeSelect').value = '';
    }
});

// Kick off a background fetch early so the quota/theme data is warm
// by the time someone toggles it on — cheap call, avoids a loading
// flicker on the common path.
fetchMonthlyThemes();

// ============================================================
// EXACT PATCH for the real upload() function in upload_image.js
// ============================================================
// save_image.php keeps its plain-text protocol. On success it now
// replies "SUCCESS" alone (unchanged, existing behavior) OR
// "SUCCESS\nMONTHLY_ENTERED" / "SUCCESS\nMONTHLY_LIMIT_REACHED" /
// "SUCCESS\nMONTHLY_INVALID_THEME" / "SUCCESS\nMONTHLY_ERROR" when the
// user opted into the monthly awards. The base upload ALWAYS succeeds
// independently of the monthly outcome, so this only changes how the
// first line is compared and adds a second toast when there's a
// second line to react to.

// ---- STEP 1: near the top of upload(), right after the existing
// category/tag validation (`if (!selectedTags.size) { ... return; }`),
// insert: ----
/*
  const enteringMonthly = document.getElementById('monthlyEnterToggle').checked;
  let monthlyThemeId = null;
  if (enteringMonthly) {
    monthlyThemeId = document.getElementById('monthlyThemeSelect').value;
    if (!monthlyThemeId) {
      toast('error', 'Theme required', 'Choose a theme for the monthly awards, or turn off the toggle');
      return;
    }
    if (PZ_MONTHLY.usedThisMonth >= PZ_MONTHLY.limit) {
      toast('error', 'Monthly limit reached', `You've already submitted ${PZ_MONTHLY.limit} photos this month`);
      return;
    }
  }
*/

// ---- STEP 2: inside the save_image fetch's JSON.stringify(...) body,
// add one field alongside the existing ones (metadata_source, csrf_token, etc.): ----
/*
  monthly_theme_id: monthlyThemeId ? parseInt(monthlyThemeId, 10) : null,
*/

// ---- STEP 3: REPLACE this existing block in upload():
//
//   const result = (await saveRes.text()).trim();
//
//   if (result === 'SUCCESS') {
//     setProgress(100, 'Done!');
//     toast('success', 'Uploaded!', 'Your Art will appear after moderation.');
//     PZ_QUOTA.usedToday++;
//     renderQuotaBar();
//     setTimeout(() => location.reload(), 1800);
//   } else if (result === 'DAILY_LIMIT_REACHED') {
//     resetBtn();
//     openPaywallModal();
//     return;
//   } else {
//     throw new Error(result || 'Unknown server error');
//   }
//
// WITH this: ----
/*
  const resultRaw = (await saveRes.text()).trim();
  const resultLines = resultRaw.split('\n').map(l => l.trim());
  const result = resultLines[0];
  const monthlyStatus = resultLines[1] || null;

  if (result === 'SUCCESS') {
    setProgress(100, 'Done!');

    if (monthlyStatus === 'MONTHLY_ENTERED') {
      toast('success', 'Uploaded & entered!', 'Submitted to the moderation queue and this month\u2019s awards.');
      PZ_MONTHLY.usedThisMonth++;
      renderMonthlyQuota();
      renderMonthlyThemeOptions();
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
    renderQuotaBar();
    setTimeout(() => location.reload(), 1800);
  } else if (result === 'DAILY_LIMIT_REACHED') {
    resetBtn();
    openPaywallModal();
    return;
  } else {
    throw new Error(result || 'Unknown server error');
  }
*/
