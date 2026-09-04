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

// ============================================================
// Core state
// ============================================================
let originalFile = null;   // untouched file as dropped/selected — crop always re-derives from this
let workingFile = null;    // originalFile, or the cropped/rotated result currently active
let selectedCategories = new Set();
let selectedTags = new Set();

// EXIF state — read once from the ORIGINAL file, survives crops.
let exifCameraMake = '';
let exifCameraModel = '';
let exifLensModel = '';
let exifDetectedAny = false;

// Duplicate-check result for whatever is CURRENTLY uploaded to R2.
let duplicateCheckResult = null;

// ---- GenSoki AI state ----
// Replaces the earlier JennieAI system entirely. No more per-feature
// rate limiting (no 5-minute wait, no 2-per-photo cap) — every
// generation is gated purely by the sitewide token wallet
// (see get_token_status / generate_ai_content.php).
let gensokiAiOriginalAltText = null; // untouched AI alt text, kept for the admin-queue diff even after edits
let altTextSource = 'manual';         // 'manual' | 'ai_generated' | 'ai_edited'
let gensokiIsGenerating = false;
let gensokiCaptionOptions = [];        // the 5 generated caption strings, for the picker UI
let gensokiLastResult = null;          // full parsed result from the last generation, for reference
let captionWasAiSelected = false;      // true once the user has clicked one of the 5 caption cards

// AI Settings — which of {alt text, captions, tags, categories} the main
// button generates — persisted in localStorage per-device (per product
// decision: not tied to the account, just this browser).
const GENSOKI_SETTINGS_KEY = 'pzg_gensoki_settings';
function loadGensokiSettings() {
  try {
    const raw = localStorage.getItem(GENSOKI_SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fall through to defaults */ }
  return { altText: true, captions: true, tags: true, categories: true };
}
function saveGensokiSettings(settings) {
  try { localStorage.setItem(GENSOKI_SETTINGS_KEY, JSON.stringify(settings)); }
  catch (e) { console.warn('Could not save GenSoki settings:', e); }
}
let gensokiSettings = loadGensokiSettings();

// Selected location (from the location picker card)
let selectedLocationId = null;
let selectedLocationName = null;

// Live token balance (from get_token_status.php)
let PZ_TOKENS = { balance: 0, cycleLimit: 0, used: 0, loaded: false };

// ---- Early-upload state ----
// The image uploads to R2 once, as soon as the title has any text.
// CROPPING IS ONLY AVAILABLE WHILE THE TITLE IS EMPTY — the moment the
// user types anything into the title, the crop button disappears and
// the image (as it currently is) becomes final. This means crop and
// the R2 upload can never race: by the time an upload is possible,
// cropping has already been locked out. There is deliberately no
// "re-upload after a later crop" path — that scenario cannot occur
// under this rule, so no generation-tracking or stale-object cleanup
// is needed.
let r2ImageUrl = null;
let r2FileKey = null;
let r2ExactHash = null;
let r2Phash = null;
let isUploadingToR2 = false;
let hasUploadedToR2 = false; // true once the one-time upload has happened for this image
let pendingR2UploadPromise = null;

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

// ============================================================
// GenSoki AI generation — combined alt text + captions + tags +
// categories, one call, one token charge. Gated purely by token
// balance (no per-feature rate limiting anymore).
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
  const el = document.getElementById('jennieWordCount'); // kept id for markup compatibility, see HTML patch notes
  if (!el) return;
  const text = document.getElementById('altText').value.trim();
  if (!text) { el.textContent = ''; return; }
  const words = text.split(/\s+/).filter(Boolean).length;
  el.textContent = words + ' words';
}

function getSelectedGensokiModel() {
  const checked = document.querySelector('input[name="gensokiModel"]:checked');
  return checked ? checked.value : 'gensoki_yleinen';
}

/**
 * GenSoki Poetro is intentionally narrower than Yleinen — alt text
 * and captions only, never tags/categories (that list is the single
 * biggest token cost per call, and Poetro is designed to be the
 * cheap/fast option). The backend already enforces this regardless
 * of what's sent, but disabling the toggles here means the user
 * isn't left wondering why a checked "Suggested tags" toggle quietly
 * produced no tags — the UI is honest about what Poetro can do
 * before they even click Generate.
 */
function updateGensokiToggleAvailability() {
  const isPoetro = getSelectedGensokiModel() === 'gensoki_poetro';
  const tagsToggle = document.getElementById('gsToggleTags');
  const categoriesToggle = document.getElementById('gsToggleCategories');
  [tagsToggle, categoriesToggle].forEach(el => {
    if (!el) return;
    el.disabled = isPoetro;
    const row = el.closest('.gensoki-toggle-row');
    if (row) row.classList.toggle('gensoki-toggle-disabled', isPoetro);
  });
}

document.querySelectorAll('input[name="gensokiModel"]').forEach(radio => {
  radio.addEventListener('change', updateGensokiToggleAvailability);
});

function toggleGensokiSettings() {
  const panel = document.getElementById('gensokiSettingsPanel');
  if (!panel) return;
  panel.style.display = panel.style.display !== 'none' ? 'none' : 'block';
}

function initGensokiSettingsUI() {
  const map = { AltText: 'altText', Captions: 'captions', Tags: 'tags', Categories: 'categories' };
  Object.keys(map).forEach(domKey => {
    const el = document.getElementById('gsToggle' + domKey);
    if (!el) return;
    el.checked = gensokiSettings[map[domKey]];
    el.addEventListener('change', function () {
      gensokiSettings[map[domKey]] = this.checked;
      saveGensokiSettings(gensokiSettings);
    });
  });
}

async function generateGensokiContent() {
  if (gensokiIsGenerating) return;
  if (!workingFile) {
    toast('error', 'No photo yet', 'Select a photo before generating with GenSoki');
    return;
  }

  const selectedModelForRequest = getSelectedGensokiModel();
  const isPoetroRequest = selectedModelForRequest === 'gensoki_poetro';

  const requestedComponents = [];
  if (gensokiSettings.altText) requestedComponents.push('alt_text');
  if (gensokiSettings.captions) requestedComponents.push('captions');
  // Poetro never requests tags/categories, regardless of the saved
  // AI Settings toggle state — matches the backend's own restriction
  // (see generate_ai_content.php) and keeps what's requested here
  // consistent with what's actually sent below.
  if (gensokiSettings.tags && !isPoetroRequest) requestedComponents.push('tags');
  if (gensokiSettings.categories && !isPoetroRequest) requestedComponents.push('categories');

  if (requestedComponents.length === 0) {
    setGensokiStatus('Nothing is toggled on in AI Settings — enable at least one option.', 'error');
    return;
  }

  const btn = document.getElementById('gensokiGenerateBtn');
  const label = document.getElementById('gensokiBtnLabel');
  gensokiIsGenerating = true;
  btn.disabled = true;
  btn.classList.add('loading');
  const originalLabel = label.textContent;
  label.textContent = 'Generating…';
  setGensokiStatus('GenSoki is analyzing your photo…', null);

  try {
    // Compress fresh at a small size for the analysis call — independent
    // of the R2 early-upload promise/timing.
    const blob = await compressToWebP(workingFile, 1 * 1024 * 1024);

    const manualCamEl = document.getElementById('manualCamera');
    const manualLensEl = document.getElementById('manualLens');
    const cameraForPrompt = (exifDetectedAny && exifCameraModel) ? exifCameraModel : (manualCamEl ? manualCamEl.value.trim() : '');
    const lensForPrompt = (exifDetectedAny && exifLensModel) ? exifLensModel : (manualLensEl ? manualLensEl.value.trim() : '');

    const fd = new FormData();
    fd.append('file', blob, 'analyze.webp');
    fd.append('csrf_token', document.getElementById('csrf_token').value);
    fd.append('components', requestedComponents.join(','));
    fd.append('model_key', selectedModelForRequest);
    if (cameraForPrompt) fd.append('camera_model', cameraForPrompt);
    if (lensForPrompt) fd.append('lens_model', lensForPrompt);
    if (selectedLocationName) fd.append('location_name', selectedLocationName);
    // GenSoki Poetro never uses tags/categories — skip sending this
    // ~1200-token static list entirely for that model rather than
    // transmitting it only to have the backend discard it. This is
    // the main token-cost saving for Poetro, by design.
    if (!isPoetroRequest) {
      fd.append('available_categories', JSON.stringify(categories));
      fd.append('available_tags', JSON.stringify(tags));
    }

    const res = await fetch('generate_ai_content', { method: 'POST', body: fd });
    const data = await res.json();

    if (!data.success) {
      if (data.error === 'INSUFFICIENT_TOKENS') {
        setGensokiStatus(`Not enough tokens left (need ~${data.needed}, you have ${data.balance}). Tokens refill on your monthly cycle.`, 'error');
      } else {
        const msg = data.error || 'Could not generate right now.';
        setGensokiStatus(data.debug ? `${msg} [debug: ${data.debug}]` : msg, 'error');
        if (data.debug) console.error('[GenSoki] debug:', data.debug);
      }
      return;
    }

    gensokiLastResult = data.result;
    applyGensokiResult(data.result);
    refreshTokenBalance();

    setGensokiStatus(`Generated! ${data.tokens_charged} tokens used.`, 'success');
  } catch (err) {
    console.error('[GenSoki] error:', err);
    setGensokiStatus('Could not reach GenSoki — please try again.', 'error');
  } finally {
    gensokiIsGenerating = false;
    btn.disabled = false;
    btn.classList.remove('loading');
    label.textContent = originalLabel;
  }
}

/**
 * Applies whatever came back from the combined generation call:
 * - alt text: written into the existing textarea, locked read-only
 *   until "Edit Alt Text" is checked (same UX as before)
 * - captions: rendered as instant-select cards (see renderCaptionPicker)
 * - tags/categories: added into the EXISTING selectedTags/selectedCategories
 *   sets, which the existing renderChips()/renderTags()/renderCats()
 *   already know how to display — no new rendering code needed there.
 */
function applyGensokiResult(result) {
  if (result.alt_text) {
    gensokiAiOriginalAltText = result.alt_text;
    altTextSource = 'ai_generated';
    const altTextArea = document.getElementById('altText');
    altTextArea.value = result.alt_text;
    altTextArea.readOnly = true;
    altTextArea.dispatchEvent(new Event('input'));
    const editRow = document.getElementById('jennieEditRow'); // markup id kept for compatibility
    if (editRow) editRow.style.display = 'flex';
  }

  if (result.captions && result.captions.length) {
    gensokiCaptionOptions = result.captions;
    renderCaptionPicker(result.captions);
  }

  if (result.tags && result.tags.length) {
    result.tags.forEach(t => { if (!selectedTags.has(t)) selectedTags.add(t); });
    renderTags(document.getElementById('tagSearch').value);
    renderChips('tagChips', selectedTags, toggleTag);
  }

  if (result.categories && result.categories.length) {
    result.categories.forEach(c => { if (!selectedCategories.has(c)) selectedCategories.add(c); });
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
  optionsEl.innerHTML = captions.map((c, i) =>
    `<div class="gensoki-caption-card" data-idx="${i}" onclick="selectCaption(${i})">${escapeHtml(c)}</div>`
  ).join('');
}

function selectCaption(idx) {
  const caption = gensokiCaptionOptions[idx];
  if (caption === undefined) return;

  const titleEl = document.getElementById('title');
  titleEl.value = caption;
  titleEl.dispatchEvent(new Event('input'));
  captionWasAiSelected = true;

  document.querySelectorAll('.gensoki-caption-card').forEach((el, i) => {
    el.classList.toggle('selected', i === idx);
  });

  toast('success', 'Caption applied', 'You can still edit the title manually if you\u2019d like.');
}

function onAltTextEditToggle() {
  // Kept the original checkbox id (jennieEditToggle) for markup
  // compatibility with the earlier round's HTML patch — this is the
  // GenSoki-era logic behind it.
  const checked = document.getElementById('jennieEditToggle').checked;
  const altTextArea = document.getElementById('altText');
  altTextArea.readOnly = !checked;

  if (checked) {
    altTextArea.focus();
    if (gensokiAiOriginalAltText !== null) {
      altTextSource = 'ai_edited';
    }
  } else {
    if (gensokiAiOriginalAltText !== null && altTextArea.value === gensokiAiOriginalAltText) {
      altTextSource = 'ai_generated';
    }
  }
}

function resetGensokiState() {
  gensokiAiOriginalAltText = null;
  altTextSource = 'manual';
  gensokiCaptionOptions = [];
  gensokiLastResult = null;
  captionWasAiSelected = false;

  const altTextArea = document.getElementById('altText');
  if (altTextArea) {
    altTextArea.value = '';
    altTextArea.readOnly = false;
    altTextArea.dispatchEvent(new Event('input'));
  }

  const editRow = document.getElementById('jennieEditRow');
  if (editRow) editRow.style.display = 'none';
  const editToggle = document.getElementById('jennieEditToggle');
  if (editToggle) editToggle.checked = false;

  const captionPicker = document.getElementById('gensokiCaptionPicker');
  if (captionPicker) captionPicker.style.display = 'none';
  const captionOptionsEl = document.getElementById('gensokiCaptionOptions');
  if (captionOptionsEl) captionOptionsEl.innerHTML = '';

  setGensokiStatus(null);

  const btn = document.getElementById('gensokiGenerateBtn');
  const label = document.getElementById('gensokiBtnLabel');
  if (btn) { btn.disabled = false; btn.classList.remove('loading'); }
  if (label) label.textContent = 'Generate with GenSoki';
}

// ============================================================
// Location picker — own DB checked first (fast, free), Geoapify only
// on a genuine miss. Recent-locations list avoids re-searching
// entirely for repeat locations.
// ============================================================
let locationSearchDebounce = null;

function initLocationPicker() {
  const input = document.getElementById('locationSearch');
  if (!input) return;

  input.addEventListener('input', function () {
    clearTimeout(locationSearchDebounce);
    const q = this.value.trim();
    if (q.length < 3) {
      document.getElementById('locationResults').innerHTML = '';
      return;
    }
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
    if (!data.success || !data.results.length) {
      resultsEl.innerHTML = '<div class="no-results">No matches found</div>';
      return;
    }
    resultsEl.innerHTML = data.results.map(r =>
      `<div class="location-result" onclick='selectLocation(${JSON.stringify(r).replace(/'/g, "&apos;")})'>` +
      `<span class="location-pin">📍</span> ${escapeHtml(r.display_name)}</div>`
    ).join('');
  } catch (e) {
    resultsEl.innerHTML = '<div class="no-results">Search failed — please try again</div>';
  }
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
    list.innerHTML = data.results.map(r =>
      `<div class="location-recent-chip" onclick='selectLocation(${JSON.stringify(r).replace(/'/g, "&apos;")})'>${escapeHtml(r.display_name)}</div>`
    ).join('');
  } catch (e) { /* non-critical, fail silent */ }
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
  fetch('recent_locations', { method: 'POST', body: fd }).catch(() => {});
}

function clearSelectedLocation() {
  selectedLocationId = null;
  selectedLocationName = null;
  document.getElementById('selectedLocationId').value = '';
  document.getElementById('locationSelected').style.display = 'none';
  document.getElementById('locationPickerBody').style.display = 'block';
  document.getElementById('locationSearch').value = '';
  document.getElementById('locationResults').innerHTML = '';
}

// ============================================================
// Token balance bar
// ============================================================
async function refreshTokenBalance() {
  try {
    const res = await fetch('get_token_status');
    const data = await res.json();
    if (data.success) {
      PZ_TOKENS = { balance: data.balance, cycleLimit: data.cycle_limit, used: data.used, loaded: true };
      renderTokenBalanceBar();
    }
  } catch (e) {
    console.warn('Could not load token status:', e);
  }
}

function renderTokenBalanceBar() {
  const el = document.getElementById('tokenBalanceBar');
  if (!el || !PZ_TOKENS.loaded) return;
  const pct = PZ_TOKENS.cycleLimit > 0 ? Math.min(100, Math.round((PZ_TOKENS.used / PZ_TOKENS.cycleLimit) * 100)) : 0;
  el.innerHTML =
    '<div class="quota-label"><span>' + PZ_TOKENS.used.toLocaleString() + ' / ' + PZ_TOKENS.cycleLimit.toLocaleString() + ' AI tokens used this cycle</span>' +
    '<span>' + PZ_TOKENS.balance.toLocaleString() + ' left</span></div>' +
    '<div class="quota-track"><div class="quota-fill' + (pct >= 100 ? ' full' : '') + '" style="width:' + pct + '%"></div></div>';
}

const MAX_DIMENSION = 4000;

// ============================================================
// Quota — daily AND weekly, unlimited tier = Verified OR Pro
// ============================================================
let PZ_QUOTA = { isUnlimited: false, dailyLimit: 10, weeklyLimit: 26, usedToday: 0, usedThisWeek: 0, compressTargetBytes: 1 * 1024 * 1024 };

async function fetchQuota() {
  try {
    const res = await fetch('get_upload_quota');
    const data = await res.json();
    if (data.success) {
      PZ_QUOTA = {
        isUnlimited: !!data.is_pro,
        dailyLimit: data.daily_limit,
        weeklyLimit: data.weekly_limit,
        usedToday: data.used_today,
        usedThisWeek: data.used_this_week,
        compressTargetBytes: data.compress_target_bytes,
      };
    }
  } catch (e) {
    console.warn('Could not load quota info:', e);
  }
  renderQuotaBar();
  refreshTokenBalance(); // now that quota/tier info is loaded, also refresh the token balance bar
}

function renderQuotaBar() {
  const el = document.getElementById('quotaBar');
  if (!el) return;
  if (PZ_QUOTA.isUnlimited) {
    el.innerHTML = `<div class="quota-label"><span>Verified / Pro</span><span>Unlimited uploads — daily &amp; weekly</span></div>`;
    return;
  }
  const usedD = PZ_QUOTA.usedToday, limitD = PZ_QUOTA.dailyLimit;
  const usedW = PZ_QUOTA.usedThisWeek, limitW = PZ_QUOTA.weeklyLimit;
  const pctD = Math.min(100, Math.round((usedD / limitD) * 100));
  const pctW = Math.min(100, Math.round((usedW / limitW) * 100));
  const atLimit = usedD >= limitD || usedW >= limitW;
  el.innerHTML = `
        <div class="quota-row">
            <div class="quota-block">
                <div class="quota-label"><span>${usedD} / ${limitD} today</span><span>${Math.max(0, limitD - usedD)} left</span></div>
                <div class="quota-track"><div class="quota-fill${usedD >= limitD ? ' full' : ''}" style="width:${pctD}%"></div></div>
            </div>
            <div class="quota-block">
                <div class="quota-label"><span>${usedW} / ${limitW} this week</span><span>${Math.max(0, limitW - usedW)} left</span></div>
                <div class="quota-track"><div class="quota-fill${usedW >= limitW ? ' full' : ''}" style="width:${pctW}%"></div></div>
            </div>
        </div>
        <button type="button" class="quota-upgrade-link" onclick="openPaywallModal()">${atLimit ? 'Upgrade for unlimited uploads →' : 'Want higher limits? Go Pro →'}</button>
    `;
}

// ============================================================
// Compression
// ============================================================
function compressToWebP(file, targetBytes) {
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

function stripExifViaCanvas(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(blob => {
        if (!blob) { reject(new Error('EXIF strip failed')); return; }
        resolve(blob);
      }, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.98);
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
    img.src = objectUrl;
  });
}

// ============ EXIF detection (runs once on the ORIGINAL file) ============

function normalizeCameraLens(make, model, lens) {
  make = (make || '').toString().trim();
  model = (model || '').toString().trim();
  lens = (lens || '').toString().trim();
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

  let result = await tryExifReader(file);
  if (!result || (!result.cameraFull && !result.lens)) result = await tryExifr(file);
  if (!result || (!result.cameraFull && !result.lens)) result = await tryPiexifjs(file);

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

// ============================================================
// Modals — shared open/close helpers for consistent scroll locking.
// ============================================================
let openModalCount = 0;
function lockScroll() {
  openModalCount++;
  document.body.style.overflow = 'hidden';
}
function unlockScroll() {
  openModalCount = Math.max(0, openModalCount - 1);
  if (openModalCount === 0) document.body.style.overflow = '';
}

function openPaywallModal(reason) {
  let modal = document.getElementById('paywallModal');
  const atDailyLimit = !PZ_QUOTA.isUnlimited && PZ_QUOTA.usedToday >= PZ_QUOTA.dailyLimit;
  const atWeeklyLimit = !PZ_QUOTA.isUnlimited && PZ_QUOTA.usedThisWeek >= PZ_QUOTA.weeklyLimit;
  const headline = atWeeklyLimit
    ? "You've reached this week's upload limit"
    : (atDailyLimit ? "You've reached today's upload limit" : 'Get more with Pro');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'paywallModal';
    modal.className = 'paywall-overlay';
    modal.innerHTML = `
            <div class="paywall-card">
                <button class="paywall-close" onclick="closePaywallModal()" aria-label="Close">✕</button>
                <div class="paywall-icon">✦</div>
                <h2 class="paywall-title">${headline}</h2>
                <p class="paywall-sub">Free accounts get 10 uploads a day (26 a week) at 10 MB quality. Go Pro or get Verified for unlimited daily and weekly uploads at 30 MB quality — plus more.</p>
                <div class="paywall-benefits">
                    <div class="paywall-benefit"><span class="pb-check">✓</span> Unlimited daily &amp; weekly uploads</div>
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
    const titleEl = modal.querySelector('.paywall-title');
    if (titleEl) titleEl.textContent = headline;
  }
  modal.classList.add('show');
  lockScroll();
}

function closePaywallModal() {
  const modal = document.getElementById('paywallModal');
  if (modal) { modal.classList.remove('show'); unlockScroll(); }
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
    !!workingFile,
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

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;

// Sets the preview <img> safely: waits for the image to actually load
// before revoking its object URL, and never revokes a URL that's
// still the live .src. This is the fix for the preview-card collapse
// bug — the old code revoked the URL synchronously right after
// assignment, racing the browser's async image decode and sometimes
// leaving <img> with no renderable image, which collapsed the
// wrapper's height to near-zero since #preview has no fixed height
// of its own (only max-height + object-fit).
function setPreviewImage(file) {
  const imgEl = document.getElementById('preview');
  const objUrl = URL.createObjectURL(file);
  imgEl.onload = () => {
    URL.revokeObjectURL(objUrl);
    imgEl.onload = null;
  };
  imgEl.onerror = () => {
    URL.revokeObjectURL(objUrl);
    imgEl.onerror = null;
  };
  imgEl.src = objUrl;
}

async function processFile(f) {
  if (!f.type.startsWith('image/') && !/\.(heic|heif)$/i.test(f.name)) {
    toast('error', 'Invalid file type', 'Please select JPEG, PNG, or WEBP'); return;
  }
  if (f.size > MAX_UPLOAD_BYTES) { toast('error', 'File too large', 'Maximum file size is 30 MB'); return; }

  originalFile = f;
  workingFile = f;
  hasUploadedToR2 = false;
  r2ImageUrl = null; r2FileKey = null; r2ExactHash = null; r2Phash = null;
  resetGensokiState(); // NEW photo = fresh GenSoki state (fixes the earlier stale-state bug on swap)

  setPreviewImage(f);
  document.getElementById('previewWrapper').classList.add('show');
  dropZone.style.display = 'none';
  updateSummary(); updateSteps(); updateCropButtonVisibility();

  const statusEl = document.getElementById('compressStatus');
  const textEl = document.getElementById('compressText');
  statusEl.className = 'compress-status show done';
  textEl.textContent = 'Photo ready';
  document.getElementById('fileMeta').textContent = f.name;

  await readExifData(f);
  updateSteps();
}

function removeFile() {
  originalFile = null; workingFile = null;
  duplicateCheckResult = null;
  clearDuplicateWarning();
  resetGensokiState();
  r2ImageUrl = null; r2FileKey = null; r2ExactHash = null; r2Phash = null;
  hasUploadedToR2 = false;

  document.getElementById('preview').src = '';
  document.getElementById('previewWrapper').classList.remove('show');
  document.getElementById('fileInput').value = '';
  document.getElementById('compressStatus').className = 'compress-status';
  dropZone.style.display = '';

  exifCameraMake = ''; exifCameraModel = ''; exifLensModel = ''; exifDetectedAny = false;
  document.getElementById('exifCard').classList.remove('show');
  document.getElementById('exifDetected').style.display = 'none';
  document.getElementById('exifNotDetected').style.display = 'none';
  document.getElementById('exifScanStatus').style.display = 'none';
  document.getElementById('manualCamera').value = '';
  document.getElementById('manualLens').value = '';
  const toggle = document.getElementById('stripExifToggle');
  if (toggle) toggle.checked = false;

  updateSummary(); updateSteps(); updateCropButtonVisibility(); updateUploadStatusIndicator();
}

// ============================================================
// Crop button visibility — ONLY shown while title is empty. This is
// the whole guard: once the user types a title, cropping locks; if
// they clear the title back to empty, it unlocks again. Called from
// the title input handler and whenever the image itself changes.
// ============================================================
function updateCropButtonVisibility() {
  const btn = document.getElementById('cropTriggerBtn');
  if (!btn) return;
  const titleEmpty = document.getElementById('title').value.trim().length === 0;
  btn.style.display = (workingFile && titleEmpty) ? 'inline-flex' : 'none';
}

// ============================================================
// Cropping (Cropper.js) — only reachable while title is empty (button
// is hidden otherwise, and this function itself guards too in case
// it's ever invoked programmatically).
// ============================================================
let cropperInstance = null;

function openCropModal() {
  if (!originalFile) return;
  if (document.getElementById('title').value.trim().length > 0) return; // locked
  const modal = document.getElementById('cropModal');
  const img = document.getElementById('cropperImage');
  const objUrl = URL.createObjectURL(originalFile);
  img.src = objUrl;
  modal.classList.add('show');
  lockScroll();

  img.onload = () => {
    if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
    cropperInstance = new Cropper(img, {
      viewMode: 1,
      dragMode: 'move',
      autoCropArea: 1,
      background: false,
      responsive: true,
      checkOrientation: true,
      zoomOnWheel: true,
      zoomOnTouch: true,
      wheelZoomRatio: 0.08,
      minCropBoxWidth: 40,
      minCropBoxHeight: 40,
      guides: true,
      center: true,
      highlight: true,
      toggleDragModeOnDblclick: false,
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
  const canvas = cropperInstance.getCroppedCanvas({
    maxWidth: 6000,
    maxHeight: 6000,
    imageSmoothingQuality: 'high',
  });
  if (!canvas) { toast('error', 'Crop failed', 'Please try again'); return; }

  canvas.toBlob(async (blob) => {
    if (!blob) { toast('error', 'Crop failed', 'Please try again'); return; }

    workingFile = new File([blob], originalFile.name, { type: 'image/webp' });
    duplicateCheckResult = null;
    clearDuplicateWarning();

    // Uses the same load-then-revoke helper as the initial preview —
    // this is what fixes the "card gets tiny after Apply Crop" bug,
    // since the previous version revoked the object URL before the
    // browser had necessarily finished decoding/painting it.
    setPreviewImage(workingFile);
    document.getElementById('fileMeta').textContent = originalFile.name + ' (cropped)';

    closeCropModal();
    toast('success', 'Crop applied', 'Your framing will be used on submit');
  }, 'image/webp', 0.97);
}

// ============================================================
// Duplicate detection — advisory only.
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
    if (!data.success) return null;
    return data;
  } catch (e) {
    console.warn('Duplicate check failed (non-blocking):', e);
    return null;
  }
}

function showDuplicateWarning(result) {
  const box = document.getElementById('duplicateWarning');
  if (!box) return;
  const label = result.is_exact_duplicate
    ? "This looks identical to a photo you've already uploaded."
    : "This looks very similar to a photo you've already uploaded.";
  box.innerHTML = `
    <div class="dup-warning-text">⚠ ${label} You can still continue if this is intentional.</div>
    <button type="button" class="dup-dismiss" onclick="document.getElementById('duplicateWarning').style.display='none'">Continue anyway</button>
  `;
  box.style.display = 'flex';
}

// ============================================================
// One-time early upload trigger — fires the FIRST time the title
// becomes non-empty (cropping is locked from this point on, so the
// image is now final). Never fires again for this image, and never
// needs to replace/re-upload, since nothing can change the image
// after this point.
// ============================================================
const WORKER_URL = 'https://img.photozonegraphy.com';

function updateUploadStatusIndicator() {
  const el = document.getElementById('uploadStatusIndicator');
  if (!el) return;
  if (isUploadingToR2) {
    el.style.display = 'flex';
    el.className = 'upload-status-indicator show';
    el.innerHTML = `<div class="compress-dot"></div><span>Uploading photo in the background…</span>`;
  } else if (hasUploadedToR2 && r2ImageUrl) {
    el.style.display = 'flex';
    el.className = 'upload-status-indicator show done';
    el.innerHTML = `<span>✓</span><span>Photo uploaded — finish the details below</span>`;
  } else {
    el.style.display = 'none';
  }
}

async function maybeTriggerEarlyUpload() {
  if (!workingFile) return;
  if (document.getElementById('title').value.trim().length === 0) return;
  if (hasUploadedToR2 || isUploadingToR2) return; // one-time only

  isUploadingToR2 = true;
  updateUploadStatusIndicator();
  const fileToUpload = workingFile; // final at this point — title being non-empty means crop is already locked

  pendingR2UploadPromise = (async () => {
    try {
      const preflight = await fetch('check_can_upload').then(r => r.json()).catch(() => null);
      if (preflight && preflight.success && preflight.can_upload === false) {
        isUploadingToR2 = false;
        updateUploadStatusIndicator();
        openPaywallModal(preflight.reason);
        return;
      }

      const stripExifToggle = document.getElementById('stripExifToggle');
      const shouldStripExif = !!(stripExifToggle && stripExifToggle.checked);

      let sourceForCompression = fileToUpload;
      if (shouldStripExif) {
        try { sourceForCompression = await stripExifViaCanvas(fileToUpload); }
        catch (e) { console.warn('EXIF strip failed, continuing with original bytes:', e); }
      }

      const blob = await compressToWebP(sourceForCompression, PZ_QUOTA.compressTargetBytes);

      const dupResult = await checkForDuplicate(blob);
      let exactHash = null, phash = null;
      if (dupResult) {
        exactHash = dupResult.exact_hash || null;
        phash = dupResult.phash || null;
        if (dupResult.is_exact_duplicate || dupResult.is_similar) {
          duplicateCheckResult = dupResult;
          showDuplicateWarning(dupResult);
        }
      }

      const title = document.getElementById('title').value.trim();
      const firstCategory = [...selectedCategories][0] || '';
      const fileKey = buildFileKey(title, firstCategory);

      const fd = new FormData();
      fd.append('file', blob, fileKey.split('/').pop());
      fd.append('type', 'gallery');
      fd.append('key', fileKey);

      const uploadRes = await fetch(WORKER_URL, { method: 'POST', body: fd, mode: 'cors' });
      if (!uploadRes.ok) {
        let detail = '';
        try { detail = await uploadRes.text(); } catch (_) {}
        throw new Error(`Worker ${uploadRes.status}: ${detail || uploadRes.statusText}`);
      }
      const uploadData = await uploadRes.json();
      if (!uploadData.url) throw new Error('Worker returned no URL');

      r2ImageUrl = uploadData.url;
      r2FileKey = uploadData.key || fileKey;
      r2ExactHash = exactHash;
      r2Phash = phash;
      hasUploadedToR2 = true;
    } catch (err) {
      console.warn('[PZ] Early upload failed:', err);
      toast('error', 'Upload failed', 'Could not upload your photo — please check your connection and try again');
    } finally {
      isUploadingToR2 = false;
      updateUploadStatusIndicator();
    }
  })();

  await pendingR2UploadPromise;
}

document.getElementById('title').addEventListener('input', function () {
  const cc = document.getElementById('charCount');
  cc.textContent = this.value.length + ' / 100';
  cc.classList.toggle('warning', this.value.length > 100);
  updateSteps(); updateSummary(); updateAltPreview();
  scheduleDraftSave();
  updateCropButtonVisibility();
  maybeTriggerEarlyUpload();
});

document.getElementById('altText').addEventListener('input', function () {
  const cc = document.getElementById('altCharCount');
  cc.textContent = this.value.length + ' / 1000';
  cc.classList.toggle('warning', this.value.length > 1000);
  document.getElementById('altPreviewHelp').style.display = this.value.trim().length ? 'none' : 'block';
  updateAltTextWordCount();

  // If the user is typing directly with no AI text ever generated,
  // keep provenance as manual. If AI text WAS generated and this now
  // differs from it, that's an edit — handled by onAltTextEditToggle()
  // when the edit checkbox itself is what unlocked the field, but this
  // also covers the (rarer) case of the field somehow being editable
  // and changed without that toggle.
  if (gensokiAiOriginalAltText === null) {
    altTextSource = 'manual';
  } else if (this.value !== gensokiAiOriginalAltText) {
    altTextSource = 'ai_edited';
  }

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

// ============================================================
// Drafts — client-side only (localStorage). Max 3.
// ============================================================
const DRAFT_KEY = 'pzg_upload_drafts';
const MAX_DRAFTS = 3;

function getDrafts() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}
function setDrafts(drafts) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); }
  catch (e) { console.warn('Could not save draft:', e); }
}

let currentDraftId = null;
let draftSaveTimer = null;

function scheduleDraftSave() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(saveCurrentDraft, 900);
}

function saveCurrentDraft() {
  const title = document.getElementById('title').value.trim();
  const altText = document.getElementById('altText').value.trim();
  if (!title && !altText && selectedCategories.size === 0 && selectedTags.size === 0) return;

  let drafts = getDrafts();
  const payload = {
    id: currentDraftId || ('draft_' + Date.now()),
    title, altText,
    categories: [...selectedCategories],
    tags: [...selectedTags],
    hasImage: !!originalFile,
    imageName: originalFile ? originalFile.name : null,
    savedAt: Date.now(),
  };
  currentDraftId = payload.id;

  const idx = drafts.findIndex(d => d.id === currentDraftId);
  if (idx >= 0) drafts[idx] = payload;
  else drafts.unshift(payload);

  if (drafts.length > MAX_DRAFTS) drafts = drafts.slice(0, MAX_DRAFTS);
  setDrafts(drafts);
  renderDraftBanner();
}

function loadDraft(id) {
  const drafts = getDrafts();
  const d = drafts.find(x => x.id === id);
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

  if (d.hasImage) {
    toast('error', 'Photo not restored', 'Drafts only save text — please re-select: ' + (d.imageName || 'your photo'));
  }
  closeDraftsModal();
}

function deleteDraft(id) {
  let drafts = getDrafts().filter(d => d.id !== id);
  setDrafts(drafts);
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

function openDraftsModal() {
  renderDraftsList();
  document.getElementById('draftsModal').classList.add('show');
  lockScroll();
}
function closeDraftsModal() {
  document.getElementById('draftsModal').classList.remove('show');
  unlockScroll();
}
function renderDraftsList() {
  const box = document.getElementById('draftsList');
  const drafts = getDrafts();
  if (!drafts.length) {
    box.innerHTML = '<div class="no-results">No saved drafts</div>';
    return;
  }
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
    </div>
  `).join('');
}

window.addEventListener('beforeunload', function (e) {
  const hasWork = !!originalFile || document.getElementById('title').value.trim().length > 0;
  if (hasWork) {
    e.preventDefault();
    e.returnValue = '';
  }
});

const BTN_RESET_HTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> Submit to PhotoZone Graphy`;

function resetBtn() {
  const btn = document.getElementById('submitBtn');
  btn.disabled = false;
  document.getElementById('btnInner').innerHTML = BTN_RESET_HTML;
  hideProgress();
}

// ============ Photo of the Month Awards ============
let PZ_MONTHLY = { themes: [], monthLabel: '', monthKey: '', usedThisMonth: 0, limit: 3, loaded: false };

function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s ?? '';
    return d.innerHTML;
}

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
        if (select) {
            select.innerHTML = '<option value="">Themes unavailable — try again later</option>';
            select.disabled = true;
        }
    }
}

function renderMonthlyThemeOptions() {
    const select = document.getElementById('monthlyThemeSelect');
    if (!select) return;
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
    if (!el) return;
    const used = PZ_MONTHLY.usedThisMonth;
    const limit = PZ_MONTHLY.limit;
    const atLimit = used >= limit;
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
}

fetchMonthlyThemes();

// ============ upload() — Submit no longer uploads to R2; it was
// already uploaded once the title was first typed. ============
async function upload() {
  if (!workingFile) {
    toast('error', 'No image selected', 'Please choose a photo to upload'); return;
  }
  const title = document.getElementById('title').value.trim();
  if (!title) { toast('error', 'Title required', 'Give your photo a title before publishing'); return; }
  if (!selectedCategories.size) { toast('error', 'No category selected', 'Select at least one category'); return; }
  if (!selectedTags.size) { toast('error', 'No tags selected', 'Select at least one tag'); return; }

  const btn = document.getElementById('submitBtn');
  const btnInner = document.getElementById('btnInner');
  btn.disabled = true;
  btnInner.innerHTML = '<div class="spinner"></div> Finalizing…';
  setProgress(20, 'Finalizing your submission…');

  if (isUploadingToR2 && pendingR2UploadPromise) {
    setProgress(35, 'Finishing photo upload…');
    await pendingR2UploadPromise;
  }
  if (!r2ImageUrl) {
    // Shouldn't normally happen (typing the title already triggers the
    // upload) but guard anyway — trigger now and wait.
    await maybeTriggerEarlyUpload();
  }
  if (!r2ImageUrl) {
    toast('error', 'Upload incomplete', 'Your photo could not be uploaded — please try again');
    resetBtn();
    return;
  }

  const monthlyToggle = document.getElementById('monthlyEnterToggle');
  const enteringMonthly = !!(monthlyToggle && monthlyToggle.checked);
  let monthlyThemeId = null;
  if (enteringMonthly) {
    const themeVal = document.getElementById('monthlyThemeSelect').value;
    if (!themeVal) {
      toast('error', 'Theme required', 'Choose a theme for the monthly awards, or turn off the toggle');
      resetBtn(); return;
    }
    if (PZ_MONTHLY.usedThisMonth >= PZ_MONTHLY.limit) {
      toast('error', 'Monthly limit reached', `You've already submitted ${PZ_MONTHLY.limit} photos this month`);
      resetBtn(); return;
    }
    monthlyThemeId = parseInt(themeVal, 10);
  }

  const altInput = document.getElementById('altText').value.trim();
  const altText = (altInput || buildAltText(title)).substring(0, 1000);

  const manualCamera = document.getElementById('manualCamera') ? document.getElementById('manualCamera').value.trim() : '';
  const manualLens = document.getElementById('manualLens') ? document.getElementById('manualLens').value.trim() : '';
  const cameraModel = (exifDetectedAny && exifCameraModel) ? exifCameraModel : manualCamera;
  const lensModel = (exifDetectedAny && exifLensModel) ? exifLensModel : manualLens;
  const altWasTyped = altInput.length > 0;
  const cameraLensWasAuto = exifDetectedAny && !!exifCameraModel && cameraModel === exifCameraModel;
  const metadataSource = (!altWasTyped && cameraLensWasAuto) ? 'auto' : 'manual';

  const stripExifToggle = document.getElementById('stripExifToggle');
  const shouldStripExif = !!(stripExifToggle && stripExifToggle.checked);

  // Caption provenance: 'ai_generated' if the user ever clicked one of
  // the 5 GenSoki caption cards, UNLESS the title has since been
  // changed away from every option that was offered (in which case
  // it's effectively hand-written again — treat as manual rather than
  // a stale/incorrect 'edited' label, since we can't tell "edited the
  // AI pick" apart from "typed something unrelated" once it no longer
  // matches any option). If it still matches the option they picked,
  // it's a clean ai_generated; if it matches a DIFFERENT offered
  // option they simply reconsidered, still ai_generated; only a title
  // matching none of the 5 falls back to manual.
  const captionSource = (captionWasAiSelected && gensokiCaptionOptions.includes(title))
    ? 'ai_generated'
    : 'manual';
  const captionAiOptions = (captionSource === 'ai_generated' && gensokiCaptionOptions.length)
    ? JSON.stringify(gensokiCaptionOptions)
    : null;

  setProgress(70, 'Saving to database…');
  try {
    const saveRes = await fetch('save_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: r2ImageUrl,
        file_key: r2FileKey,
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
        exact_hash: r2ExactHash,
        phash: r2Phash,
        monthly_theme_id: monthlyThemeId,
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
      PZ_QUOTA.usedThisWeek++;
      renderQuotaBar();

      if (currentDraftId) { deleteDraft(currentDraftId); currentDraftId = null; }

      setTimeout(() => location.reload(), 1800);
    } else if (result === 'DAILY_LIMIT_REACHED' || result === 'WEEKLY_LIMIT_REACHED') {
      resetBtn();
      openPaywallModal(result);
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
renderDraftBanner();

initGensokiSettingsUI();
updateGensokiToggleAvailability(); // reflect the default-selected model (Yleinen) on first load
initLocationPicker();
refreshTokenBalance();
