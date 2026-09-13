// ============================================================
// Categories and tags — fetched from the database (photo_categories /
// photo_tags tables) via get_tags_categories.php, replacing the old
// hardcoded arrays that were duplicated here AND in admin_queue.php.
// Cached client-side in sessionStorage (a few hours TTL) so the
// picker doesn't re-fetch on every page load, while still picking up
// admin-added tags/categories within a reasonable window. Populated
// by fetchTagsAndCategories() before the pickers first render — see
// the bottom of this file for where that's kicked off.
// ============================================================
let categories = [];

// category -> short human-readable description of which images it
// fits. Hardcoded, no AI — shown only in the "Which category?" modal.
// NOT moved to the database (per product decision, categories can
// stay simpler than tags for now) — this help text only makes sense
// paired with the specific fixed category set, so it stays here as a
// static reference regardless of where the category LIST itself lives.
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

let tags = [];


// ============================================================
// Core state
// ============================================================
let originalFile = null;   // untouched file as dropped/selected — crop always re-derives from this
// Set true right before the deliberate location.reload() after a
// successful upload, so the beforeunload warning (meant to protect
// against an ACCIDENTAL navigation losing unsaved work) doesn't fire
// on a reload the code itself triggered as part of a successful flow.
let uploadCompleted = false;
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

// ---- Content-safety (NSFW pre-check) state ----
// Runs the instant a file is selected/dropped — BEFORE title, BEFORE
// the early R2 upload. Reset on every new file selection/removal.
//
// TWO SEPARATE GATES, deliberately not one flag — collapsing them
// into a single "passed" boolean was the actual bug that let a
// failed check look identical to a real pass:
//
//   nsfwUploadAllowed — FAIL OPEN. If Sightengine is unreachable, its
//     free-tier quota is exhausted, or the check errors for any
//     reason, this stays true and the photo can still be uploaded to
//     R2 and land in the human moderation queue — same safety net a
//     photo gets today regardless of this feature. A platform that
//     stops accepting uploads the moment a third-party quota runs out
//     is a worse outcome than "moderators see it like normal."
//     Only a CONFIRMED block (surety >= threshold) sets this false.
//
//   nsfwAiAllowed — FAIL CLOSED. Starts false and ONLY becomes true
//     on an explicit, confirmed data.passed === true from the server.
//     Every other outcome — still checking, network error, malformed
//     response, an uncaught exception anywhere in the chain — leaves
//     this false. GenSoki Yleinen/Poetro's generate button reads
//     ONLY this flag and is physically disabled otherwise, so there
//     is no code path where an unverified image can reach Gemini.
let nsfwCheckInProgress = false;
let nsfwUploadAllowed = true;   // fail-open default — becomes false only on a confirmed block
let nsfwAiAllowed = false;      // fail-closed default — becomes true only on a confirmed pass
let nsfwSuretyPercent = null;   // number 0-100, or null if the check itself failed (fail-open)
let nsfwVerdict = null;         // 'passed' | 'blocked' | 'check_failed'

// ---- GenSoki AI state ----
let gensokiAiOriginalAltText = null;
let altTextSource = 'manual';
let gensokiIsGenerating = false;
let gensokiCaptionOptions = [];
let gensokiLastResult = null;
let captionWasAiSelected = false;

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

// ---- Upload state (built and uploaded only at Submit time now) ----
let r2ImageUrl = null;
let r2FileKey = null;
let r2ExactHash = null;
let r2Phash = null;
let r2ImageWidth = null;
let r2ImageHeight = null;
let r2ImageFileSizeBytes = null;
let r2ThumbUrl = null;
let r2ThumbFileKey = null;
let r2ThumbWidth = null;
let r2ThumbHeight = null;
let r2ThumbFileSizeBytes = null;
let isUploadingToR2 = false;
let hasUploadedToR2 = false;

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
// Content-safety pre-check (GenSoki Varo) — hidden unless it blocks.
// ============================================================
function setNsfwCheckStatus(msg, mode) {
  // mode: 'checking' | 'passed' | null (hide both)
  const checkingEl = document.getElementById('nsfwCheckStatus');
  const textEl = document.getElementById('nsfwCheckText');
  const passedEl = document.getElementById('nsfwCheckPassedBlock');
  if (!checkingEl || !textEl || !passedEl) return;

  if (mode === 'checking' && msg) {
    checkingEl.style.display = 'flex';
    passedEl.style.display = 'none';
    textEl.textContent = msg;
  } else if (mode === 'passed') {
    checkingEl.style.display = 'none';
    passedEl.style.display = 'flex';
  } else {
    checkingEl.style.display = 'none';
    passedEl.style.display = 'none';
  }
}

function openNsfwBlockModal() {
  const modal = document.getElementById('nsfwBlockModal');
  if (!modal) return;
  modal.classList.add('show');
  lockScroll();
}
function closeNsfwBlockModal() {
  const modal = document.getElementById('nsfwBlockModal');
  if (!modal) return;
  modal.classList.remove('show');
  unlockScroll();
}

/**
 * Runs the instant a file is selected/dropped (called from
 * processFile(), before title exists). Sends a small compressed
 * preview of the image — not the full-resolution original — to keep
 * this cheap and fast; the check only needs enough resolution to spot
 * NSFW content, not full quality.
 *
 * Sets the two gates independently on every possible outcome — see
 * the top-of-file comment on nsfwUploadAllowed/nsfwAiAllowed for why
 * they're separate. This function NEVER sets nsfwAiAllowed = true
 * except in the one branch where the server explicitly confirmed
 * data.passed === true.
 */
async function runContentSafetyCheck(file) {
  nsfwCheckInProgress = true;
  nsfwUploadAllowed = true;   // fail-open default while we don't yet know
  nsfwAiAllowed = false;      // fail-closed default until explicitly confirmed
  nsfwSuretyPercent = null;
  nsfwVerdict = null;
  setNsfwCheckStatus('Running initial safety check…', 'checking');
  updateGensokiAvailability();

  try {
    // A small, fast compression purely for this check — independent
    // of the main upload pipeline's target size/quality.
    const checkBlob = await compressToWebP(file, 700 * 1024);

    const fd = new FormData();
    fd.append('file', checkBlob, 'safety_check.webp');
    fd.append('csrf_token', document.getElementById('csrf_token').value);

    const res = await fetch('check_content_safety', { method: 'POST', body: fd });

    // The endpoint can fail in a way that returns non-JSON (an HTML
    // error page from an uncaught fatal, a proxy error page, etc.).
    // res.json() throwing there must NOT be treated as a pass for
    // GenSoki — only for the upload gate, per the fail-open/fail-closed
    // split. Read as text first and parse explicitly so a parse
    // failure is handled the same way as any other check failure.
    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {
      console.warn('[PZ] Content safety check returned non-JSON (failing open for upload, closed for AI):', rawText.slice(0, 200));
      nsfwUploadAllowed = true;
      nsfwAiAllowed = false;
      nsfwVerdict = 'check_failed';
      setNsfwCheckStatus(null, null);
      return;
    }

    if (!data.success) {
      // Endpoint itself reported an error (not just the AI call
      // inside it) — upload stays allowed (fail-open), AI stays
      // blocked (fail-closed).
      nsfwUploadAllowed = true;
      nsfwAiAllowed = false;
      nsfwSuretyPercent = null;
      nsfwVerdict = 'check_failed';
      setNsfwCheckStatus(null, null);
      return;
    }

    nsfwSuretyPercent = data.surety_percent;
    nsfwVerdict = data.verdict;

    if (data.verdict === 'passed' && data.passed === true) {
      // The ONLY branch that grants nsfwAiAllowed.
      nsfwUploadAllowed = true;
      nsfwAiAllowed = true;
      setNsfwCheckStatus(null, 'passed');
    } else if (data.verdict === 'blocked') {
      nsfwUploadAllowed = false;
      nsfwAiAllowed = false;
      setNsfwCheckStatus(null, null);
      openNsfwBlockModal();
    } else {
      // data.verdict === 'check_failed', or any other unrecognized
      // shape (including daily_limit_reached / quota_exhausted,
      // which the backend reports the same way) — treat identically
      // to a network failure: upload allowed, AI not allowed.
      nsfwUploadAllowed = true;
      nsfwAiAllowed = false;
      setNsfwCheckStatus(null, null);
    }
  } catch (err) {
    console.warn('[PZ] Content safety check failed (upload stays open, AI stays closed):', err);
    nsfwUploadAllowed = true;
    nsfwAiAllowed = false;
    nsfwSuretyPercent = null;
    nsfwVerdict = 'check_failed';
    setNsfwCheckStatus(null, null);
  } finally {
    nsfwCheckInProgress = false;
    updateGensokiAvailability();
  }
}

function resetNsfwCheckState() {
  nsfwCheckInProgress = false;
  nsfwUploadAllowed = true;
  nsfwAiAllowed = false;
  nsfwSuretyPercent = null;
  nsfwVerdict = null;
  setNsfwCheckStatus(null, null);
  closeNsfwBlockModal();
  updateGensokiAvailability();
}

// ============================================================
// "Which category?" helper modal — hardcoded descriptions, no AI.
// ============================================================
function renderCategoryHelpList(query = '') {
  const box = document.getElementById('categoryHelpList');
  if (!box) return;
  const q = query.trim().toLowerCase();
  const items = categories.filter(c =>
    !q || c.toLowerCase().includes(q) || (categoryHelp[c] || '').toLowerCase().includes(q)
  );
  if (!items.length) {
    box.innerHTML = '<div class="no-results">No matches found</div>';
    return;
  }
  box.innerHTML = items.map(c => `
    <div class="category-help-item">
      <div class="category-help-name">${escapeHtml(c)}</div>
      <div class="category-help-desc">${escapeHtml(categoryHelp[c] || '')}</div>
    </div>
  `).join('');
}

async function openCategoryHelpModal() {
  const modal = document.getElementById('categoryHelpModal');
  if (!modal) return;
  const search = document.getElementById('categoryHelpSearch');
  if (search) search.value = '';
  // Guard against opening before the DB-backed category list has
  // loaded — awaiting the shared promise here means this is correct
  // whether the fetch finished a while ago or is still in flight.
  await tagsAndCategoriesLoaded;
  renderCategoryHelpList('');
  modal.classList.add('show');
  lockScroll();
}
function closeCategoryHelpModal() {
  const modal = document.getElementById('categoryHelpModal');
  if (!modal) return;
  modal.classList.remove('show');
  unlockScroll();
}
document.addEventListener('DOMContentLoaded', function () {
  const search = document.getElementById('categoryHelpSearch');
  if (search) {
    search.addEventListener('input', debounce(function () {
      renderCategoryHelpList(this.value);
    }, 80));
  }
});

// ============================================================
// GenSoki AI generation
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
  if (!text) { el.textContent = ''; return; }
  const words = text.split(/\s+/).filter(Boolean).length;
  el.textContent = words + ' words';
}

function getSelectedGensokiModel() {
  const checked = document.querySelector('input[name="gensokiModel"]:checked');
  return checked ? checked.value : 'gensoki_yleinen';
}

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

/**
 * THE circuit breaker. Physically disables the GenSoki generate
 * button unless nsfwAiAllowed is explicitly true — which itself is
 * only ever set true by runContentSafetyCheck() on a server-confirmed
 * pass (see the top-of-file comment on nsfwAiAllowed for the full
 * reasoning). Every other state — no file yet, check in progress,
 * check failed, check blocked — disables the button with a reason
 * shown in its own status line, so there is no ambiguity about why
 * it's greyed out and no code path where clicking it could fire.
 *
 * Called after every state transition that could affect this: file
 * select, file remove, and every branch inside
 * runContentSafetyCheck().
 */
function updateGensokiAvailability() {
  const btn = document.getElementById('gensokiGenerateBtn');
  if (!btn) return;

  let reason = null;
  if (!workingFile) {
    reason = null; // no file yet — button exists but nothing to say; generateGensokiContent()'s own guard handles this
  } else if (nsfwCheckInProgress) {
    reason = 'Running the initial safety check first…';
  } else if (!nsfwAiAllowed) {
    reason = nsfwVerdict === 'blocked'
      ? 'AI tools are unavailable for this photo.'
      : 'AI tools are unavailable until the safety check completes.';
  }

  const shouldDisable = !!workingFile && !nsfwAiAllowed;
  btn.disabled = shouldDisable || gensokiIsGenerating;
  btn.classList.toggle('gensoki-locked', shouldDisable);

  const label = document.getElementById('gensokiBtnLabel');
  if (label && !gensokiIsGenerating) {
    label.textContent = shouldDisable ? 'AI unavailable for this photo' : 'Generate with GenSoki';
  }
}

async function generateGensokiContent() {
  if (gensokiIsGenerating) return;
  if (!workingFile) {
    toast('error', 'No photo yet', 'Select a photo before generating with GenSoki');
    return;
  }

  // Hard guard, independent of the button's disabled state — a
  // disabled button can still theoretically be triggered
  // programmatically, and this function is the actual last line of
  // defense before an image would be sent to Gemini/OpenAI/etc. Only
  // an explicit, server-confirmed pass sets nsfwAiAllowed true; every
  // other state (still checking, failed, blocked) refuses here.
  if (!nsfwAiAllowed) {
    toast('error', 'AI unavailable', nsfwCheckInProgress
      ? 'Still running the initial safety check on your photo — try again in a moment.'
      : 'AI tools are unavailable for this photo.');
    return;
  }

  const selectedModelForRequest = getSelectedGensokiModel();
  const isPoetroRequest = selectedModelForRequest === 'gensoki_poetro';

  const requestedComponents = [];
  if (gensokiSettings.altText) requestedComponents.push('alt_text');
  if (gensokiSettings.captions) requestedComponents.push('captions');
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

function applyGensokiResult(result) {
  if (result.alt_text) {
    gensokiAiOriginalAltText = result.alt_text;
    altTextSource = 'ai_generated';
    const altTextArea = document.getElementById('altText');
    altTextArea.value = result.alt_text;
    altTextArea.readOnly = true;
    altTextArea.dispatchEvent(new Event('input'));
    const editRow = document.getElementById('jennieEditRow');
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
// Location picker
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
  fetch('recent_locations', { method: 'POST', body: fd }).catch(() => { });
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
  refreshTokenBalance();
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
// dimensionsOut (optional): if the caller passes a plain object here,
// compressToWebP populates it with { width, height } of the FINAL
// compressed image (post-resize, matching exactly what gets uploaded)
// before resolving. Existing call sites that don't pass this are
// completely unaffected — the resolved value is still just the blob.
function compressToWebP(file, targetBytes, dimensionsOut) {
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
      if (dimensionsOut && typeof dimensionsOut === 'object') {
        dimensionsOut.width = w;
        dimensionsOut.height = h;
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

// ============ EXIF detection ============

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
// Modals — shared open/close helpers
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
  r2ImageUrl = null; r2FileKey = null; r2ExactHash = null; r2Phash = null; r2ImageWidth = null; r2ImageHeight = null; r2ImageFileSizeBytes = null;
  r2ThumbUrl = null; r2ThumbFileKey = null; r2ThumbWidth = null; r2ThumbHeight = null; r2ThumbFileSizeBytes = null;
  resetGensokiState();
  resetNsfwCheckState();

  setPreviewImage(f);
  document.getElementById('previewWrapper').classList.add('show');
  dropZone.style.display = 'none';
  updateSummary(); updateSteps(); updateCropButtonVisibility();

  const statusEl = document.getElementById('compressStatus');
  const textEl = document.getElementById('compressText');
  statusEl.className = 'compress-status show done';
  textEl.textContent = 'Photo ready';
  document.getElementById('fileMeta').textContent = f.name;

  // ---- Hidden content-safety check runs FIRST, before EXIF read or
  // anything else — right when the file is selected/dropped, before
  // the title exists. Fires and forgets from here; upload() and
  // generateGensokiContent() each check their own gate
  // (nsfwUploadAllowed / nsfwAiAllowed) before allowing anything. ----
  updateGensokiAvailability();
  runContentSafetyCheck(f);

  await readExifData(f);
  updateSteps();
}

function removeFile() {
  originalFile = null; workingFile = null;
  duplicateCheckResult = null;
  clearDuplicateWarning();
  resetGensokiState();
  resetNsfwCheckState();
  r2ImageUrl = null; r2FileKey = null; r2ExactHash = null; r2Phash = null; r2ImageWidth = null; r2ImageHeight = null; r2ImageFileSizeBytes = null;
  r2ThumbUrl = null; r2ThumbFileKey = null; r2ThumbWidth = null; r2ThumbHeight = null; r2ThumbFileSizeBytes = null;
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
// One-time early upload trigger
// ============================================================
const WORKER_URL = 'https://img.photozonegraphy.com';
const WATERMARK_LOGO_URL = 'https://img.photozonegraphy.com/assets/light_logo.png';

// Thumb sizing: soft target with a hard ceiling. We PREFER 50KB (best
// browsing performance), but a highly-detailed photo forced down to
// 50KB can look visibly over-compressed — so quality is allowed to
// float upward past 50KB, up to 300KB, if that's what keeps it looking
// clean. 300KB is the only hard rule; everything else is best-effort.
const THUMB_SOFT_TARGET_BYTES = 50 * 1024;
const THUMB_HARD_CEILING_BYTES = 300 * 1024;
const THUMB_QUALITY_FLOOR = 0.4; // don't drop below this quality just to hit the soft target...
const THUMB_QUALITY_HARD_MIN = 0.25; // ...but WILL go this low if that's what the 300KB ceiling requires

let watermarkLogoImg = null;
let watermarkLogoLoadPromise = null;
function loadWatermarkLogo() {
  if (watermarkLogoLoadPromise) return watermarkLogoLoadPromise;
  watermarkLogoLoadPromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // needed so canvas.toBlob() doesn't taint on a cross-origin logo
    img.onload = () => { watermarkLogoImg = img; resolve(img); };
    img.onerror = () => reject(new Error('Could not load watermark logo'));
    img.src = WATERMARK_LOGO_URL;
  });
  return watermarkLogoLoadPromise;
}
// Kick off the logo load as soon as the page is ready, not at Submit
// time — it's a small static asset the browser will have cached well
// before the user finishes filling out the form, so this costs nothing
// and removes a network round-trip from the critical Submit path.
loadWatermarkLogo().catch(err => console.warn('[PZ] Watermark logo preload failed:', err));

function updateUploadStatusIndicator() {
  const el = document.getElementById('uploadStatusIndicator');
  if (!el) return;
  if (isUploadingToR2) {
    el.style.display = 'flex';
    el.className = 'upload-status-indicator show';
    el.innerHTML = `<div class="compress-dot"></div><span id="uploadStatusText">Uploading photo…</span>`;
  } else if (hasUploadedToR2 && r2ImageUrl) {
    el.style.display = 'flex';
    el.className = 'upload-status-indicator show done';
    el.innerHTML = `<span>✓</span><span>Photo uploaded</span>`;
  } else {
    el.style.display = 'none';
  }
}
function setUploadStatusText(msg) {
  const el = document.getElementById('uploadStatusText');
  if (el) el.textContent = msg;
}

/**
 * Draws the PhotoZone Graphy logo watermark into the bottom-right
 * corner of a canvas that already has the source image drawn on it.
 * Sized relative to the canvas so it scales sensibly across very
 * different photo resolutions instead of being a fixed pixel size.
 */
function drawWatermark(ctx, canvasWidth, canvasHeight, logoImg) {
  if (!logoImg) return; // fail-open on the watermark itself — better to ship an unwatermarked
  // full version than to block the whole upload over a logo load hiccup
  const margin = Math.round(canvasWidth * 0.02);
  const logoWidth = Math.round(canvasWidth * 0.14);
  const logoHeight = Math.round(logoWidth * (logoImg.naturalHeight / logoImg.naturalWidth));
  const x = canvasWidth - logoWidth - margin;
  const y = canvasHeight - logoHeight - margin;

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.drawImage(logoImg, x, y, logoWidth, logoHeight);
  ctx.restore();
}

/**
 * ============================================================
 * WebP XMP metadata muxing — no external library.
 *
 * canvas.toBlob('image/webp') produces a WebP with zero metadata;
 * there is no browser API to inject EXIF/XMP into canvas output
 * directly. WebP stores metadata as RIFF chunks (an 'XMP ' chunk
 * containing an XMP/RDF XML packet), which is a small, well-documented
 * binary format — simple enough to splice in by hand rather than pull
 * in a dependency for it.
 *
 * WebP (simple lossy) file layout:
 *   'RIFF' <4-byte little-endian file size> 'WEBP' <chunks...>
 * Each chunk: <4-byte FourCC> <4-byte little-endian chunk size> <data> [pad byte if size is odd]
 *
 * To add an 'XMP ' chunk to a plain VP8/VP8L WebP (no existing EXIF/XMP,
 * which is what canvas output always is), we just insert a new chunk
 * right after the existing single image chunk and rewrite the RIFF
 * file-size header. This function assumes a single-chunk canvas-
 * produced WebP, which is exactly what compressToWebP's canvas.toBlob
 * always emits — it does NOT handle files that already contain
 * chunks like ANIM/ALPH/ICCP, since a fresh canvas export never does.
 */
async function addXmpMetadataToWebP(blob, xmpXmlString) {
  const buf = await blob.arrayBuffer();
  const view = new DataView(buf);

  // Sanity-check we're looking at a RIFF/WEBP container before touching bytes.
  const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  const webp = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
  if (riff !== 'RIFF' || webp !== 'WEBP') {
    console.warn('[PZ] Not a RIFF/WEBP file — skipping metadata embed');
    return blob;
  }

  const xmpBytes = new TextEncoder().encode(xmpXmlString);
  const xmpChunkSize = xmpBytes.length;
  const xmpChunkPadded = xmpChunkSize % 2 === 0 ? xmpChunkSize : xmpChunkSize + 1;
  const xmpChunkTotal = 8 + xmpChunkPadded; // 4 (FourCC) + 4 (size) + data(+pad)

  // Original body is everything after the 12-byte RIFF/size/WEBP header.
  const originalBody = buf.slice(12);
  const newBuf = new ArrayBuffer(12 + originalBody.byteLength + xmpChunkTotal);
  const newView = new DataView(newBuf);
  const newBytes = new Uint8Array(newBuf);

  // RIFF header
  newBytes.set(new Uint8Array(buf.slice(0, 4)), 0); // 'RIFF'
  const newFileSize = 4 /* 'WEBP' */ + originalBody.byteLength + xmpChunkTotal;
  newView.setUint32(4, newFileSize, true); // little-endian, per RIFF spec
  newBytes.set(new Uint8Array(buf.slice(8, 12)), 8); // 'WEBP'

  // Original image chunk(s) unchanged, placed right after the header
  newBytes.set(new Uint8Array(originalBody), 12);

  // New XMP chunk appended after the existing chunk(s)
  let offset = 12 + originalBody.byteLength;
  newBytes.set(new TextEncoder().encode('XMP '), offset);
  newView.setUint32(offset + 4, xmpChunkSize, true);
  newBytes.set(xmpBytes, offset + 8);
  // RIFF chunks must be even-length; pad with a single zero byte if odd.
  if (xmpChunkPadded !== xmpChunkSize) newBytes[offset + 8 + xmpChunkSize] = 0;

  return new Blob([newBuf], { type: 'image/webp' });
}

function buildPhotographerXmp(fullName, username) {
  const year = new Date().getFullYear();
  const copyright = `© PhotoZone Graphy ${year} — ${fullName}`;
  const creator = `${fullName} (@${username})`;
  // Minimal valid XMP/RDF packet — dc:creator and dc:rights are the
  // standard Dublin Core fields most tools (Lightroom, exiftool,
  // browsers' "inspect image" panels) read for attribution.
  return `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:creator><rdf:Seq><rdf:li>${escapeXml(creator)}</rdf:li></rdf:Seq></dc:creator>
   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(copyright)}</rdf:li></rdf:Alt></dc:rights>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Builds the FULL (watermarked + metadata) variant: draws the source
 * image onto a canvas at up to MAX_DIMENSION, composites the logo into
 * the bottom-right corner, compresses to WebP at PZ_QUOTA's target
 * size (existing quota-tier logic, unchanged), then muxes in the XMP
 * attribution block.
 */
async function buildFullVariant(sourceFile, targetBytes, fullName, username) {
  await loadWatermarkLogo().catch(() => { }); // best-effort — buildWatermarkedCanvas handles a missing logo gracefully

  const dimensionsOut = {};
  const blob = await compressToWebPWithWatermark(sourceFile, targetBytes, dimensionsOut, watermarkLogoImg);
  const withXmp = await addXmpMetadataToWebP(blob, buildPhotographerXmp(fullName, username));
  return { blob: withXmp, width: dimensionsOut.width, height: dimensionsOut.height };
}

/**
 * Builds the THUMB (gallery-browsing) variant: no watermark, no
 * metadata. Soft 50KB target with a hard 300KB ceiling — see the
 * constants above for the full reasoning. Tries a high starting
 * quality and only steps down as far as actually needed.
 */
async function buildThumbVariant(sourceFile) {
  const dimensionsOut = {};
  const img = await loadImageFromFile(sourceFile);
  const { canvas, ctx } = drawToCanvas(img, dimensionsOut);

  let quality = 0.75;
  let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
  if (!blob) throw new Error('Thumbnail encoding failed');

  // Already at/under the soft target on the first try — ship it as-is,
  // no need to degrade further just because we could.
  if (blob.size <= THUMB_SOFT_TARGET_BYTES) {
    return { blob, width: dimensionsOut.width, height: dimensionsOut.height };
  }

  // Step down toward the soft target, but don't cross the quality
  // floor purely to chase 50KB — a busy/detailed photo forced that
  // small would look visibly over-compressed.
  let guard = 0;
  while (blob.size > THUMB_SOFT_TARGET_BYTES && quality > THUMB_QUALITY_FLOOR && guard++ < 12) {
    quality = Math.max(THUMB_QUALITY_FLOOR, quality - 0.06);
    blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
  }

  // Hit the quality floor but still over the HARD ceiling — the 300KB
  // rule always wins, so keep lowering quality past the floor,
  // down to a hard minimum, specifically to respect it.
  guard = 0;
  while (blob.size > THUMB_HARD_CEILING_BYTES && quality > THUMB_QUALITY_HARD_MIN && guard++ < 12) {
    quality = Math.max(THUMB_QUALITY_HARD_MIN, quality - 0.05);
    blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
  }

  return { blob, width: dimensionsOut.width, height: dimensionsOut.height };
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(objectUrl); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
    img.src = objectUrl;
  });
}

function drawToCanvas(img, dimensionsOut) {
  let { naturalWidth: w, naturalHeight: h } = img;
  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  if (dimensionsOut) { dimensionsOut.width = w; dimensionsOut.height = h; }
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx };
}

/**
 * Same shape as the existing compressToWebP, but composites the
 * watermark logo onto the canvas before the quality-reduction loop —
 * kept as a distinct function (rather than an extra param on the
 * original) so the plain compressToWebP used elsewhere is untouched.
 */
function compressToWebPWithWatermark(file, targetBytes, dimensionsOut, logoImg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      const { canvas, ctx } = drawToCanvas(img, dimensionsOut);
      drawWatermark(ctx, canvas.width, canvas.height, logoImg);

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

/**
 * Uploads a single blob to the Worker under the given key. Thrown
 * errors propagate to the caller (upload()) — there is no retry here;
 * a failed upload of EITHER variant means nothing gets saved.
 */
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

/**
 * The full Submit-time pipeline: dup-check → build both variants →
 * upload both. Runs ONCE per submission, called from upload() only —
 * there is no early/background trigger anymore. Throws on any failure;
 * upload() is responsible for catching and resetting the button.
 */
async function buildAndUploadBothVariants(sourceFile, title, firstCategory) {
  isUploadingToR2 = true;
  updateUploadStatusIndicator();

  try {
    const preflight = await fetch('check_can_upload').then(r => r.json()).catch(() => null);
    if (preflight && preflight.success && preflight.can_upload === false) {
      openPaywallModal(preflight.reason);
      throw new Error('QUOTA_BLOCKED');
    }

    const stripExifToggle = document.getElementById('stripExifToggle');
    const shouldStripExif = !!(stripExifToggle && stripExifToggle.checked);
    let sourceForCompression = sourceFile;
    if (shouldStripExif) {
      try { sourceForCompression = await stripExifViaCanvas(sourceFile); }
      catch (e) { console.warn('EXIF strip failed, continuing with original bytes:', e); }
    }

    // ---- Duplicate check — moved here from the old early-upload path.
    // Non-blocking (warns, lets the user continue), same as before —
    // just runs once, right before the real uploads, instead of during
    // an early background upload.
    setUploadStatusText('Checking for duplicates…');
    const dupCheckBlob = await compressToWebP(sourceForCompression, 700 * 1024);
    const dupResult = await checkForDuplicate(dupCheckBlob);
    let exactHash = null, phash = null;
    if (dupResult) {
      exactHash = dupResult.exact_hash || null;
      phash = dupResult.phash || null;
      if (dupResult.is_exact_duplicate || dupResult.is_similar) {
        duplicateCheckResult = dupResult;
        showDuplicateWarning(dupResult);
      }
    }

    // ---- Build both variants
    setUploadStatusText('Preparing your photo…');
    const fullResult = await buildFullVariant(sourceForCompression, PZ_QUOTA.compressTargetBytes, PZ_USER.fullName, PZ_USER.username);
    const thumbResult = await buildThumbVariant(sourceForCompression);

    // ---- Upload both. Full first, then thumb — if either fails,
    // nothing gets saved (upload() checks r2ImageUrl/r2ThumbUrl below).
    const fileKey = buildFileKey(title, firstCategory);
    const thumbKey = fileKey.replace(/\.webp$/, '_thumb.webp');

    setUploadStatusText('Uploading photo…');
    const fullUpload = await uploadBlobToWorker(fullResult.blob, fileKey);

    setUploadStatusText('Uploading gallery version…');
    const thumbUpload = await uploadBlobToWorker(thumbResult.blob, thumbKey);

    r2ImageUrl = fullUpload.url;
    r2FileKey = fullUpload.key || fileKey;
    r2ImageWidth = fullResult.width || null;
    r2ImageHeight = fullResult.height || null;
    r2ImageFileSizeBytes = fullResult.blob.size || null;

    r2ThumbUrl = thumbUpload.url;
    r2ThumbFileKey = thumbUpload.key || thumbKey;
    r2ThumbWidth = thumbResult.width || null;
    r2ThumbHeight = thumbResult.height || null;
    r2ThumbFileSizeBytes = thumbResult.blob.size || null;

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
  if (uploadCompleted) return; // deliberate reload after a successful upload — nothing unsaved to warn about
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

// ============ upload() ============
async function upload() {
  if (!workingFile) {
    toast('error', 'No image selected', 'Please choose a photo to upload'); return;
  }

  // ---- Content-safety gate — belt-and-suspenders on top of the
  // modal already blocking the user. If the check is still running,
  // wait briefly rather than let a race slip a photo through before
  // its result is known. If it's already a CONFIRMED block, refuse
  // outright and re-show the modal (covers a user who dismissed it
  // and clicked Submit anyway via some other path). A check that
  // merely failed/errored does NOT block here — fail-open applies to
  // the upload path, same as the R2 trigger above. ----
  if (nsfwCheckInProgress) {
    toast('error', 'One moment', 'Still running the initial safety check on your photo…');
    return;
  }
  if (!nsfwUploadAllowed) {
    openNsfwBlockModal();
    return;
  }

  const title = document.getElementById('title').value.trim();
  if (!title) { toast('error', 'Title required', 'Give your photo a title before publishing'); return; }
  if (!selectedCategories.size) { toast('error', 'No category selected', 'Select at least one category'); return; }
  if (!selectedTags.size) { toast('error', 'No tags selected', 'Select at least one tag'); return; }

  const btn = document.getElementById('submitBtn');
  const btnInner = document.getElementById('btnInner');
  btn.disabled = true;
  btnInner.innerHTML = '<div class="spinner"></div> Uploading…';
  setProgress(15, 'Preparing your photo…');

  const firstCategory = [...selectedCategories][0] || '';
  try {
    await buildAndUploadBothVariants(workingFile, title, firstCategory);
  } catch (err) {
    if (err.message !== 'QUOTA_BLOCKED') {
      console.error('[PZ upload] variant build/upload failed:', err);
      toast('error', 'Upload failed', 'Could not upload your photo — please check your connection and try again');
    }
    resetBtn();
    return;
  }
  if (!r2ImageUrl || !r2ThumbUrl) {
    toast('error', 'Upload incomplete', 'Your photo could not be uploaded — please try again');
    resetBtn();
    return;
  }
  setProgress(60, 'Saving details…');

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
        image_width: r2ImageWidth,
        image_height: r2ImageHeight,
        image_file_size_bytes: r2ImageFileSizeBytes,
        monthly_theme_id: monthlyThemeId,
        nsfw_surety_percent: nsfwSuretyPercent,
        nsfw_verdict: nsfwVerdict,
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

      uploadCompleted = true;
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

// ============================================================
// Fetch + cache tags/categories from the database. Cached in
// sessionStorage with a few-hours TTL — long enough to avoid
// re-fetching on every page load within a session, short enough that
// an admin-added tag shows up for users within a reasonable window
// without needing a hard cache-bust.
// ============================================================
const TAGS_CATEGORIES_CACHE_KEY = 'pzg_tags_categories_cache';
const TAGS_CATEGORIES_CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

async function fetchTagsAndCategories() {
  try {
    const cachedRaw = sessionStorage.getItem(TAGS_CATEGORIES_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached.expiresAt > Date.now() && Array.isArray(cached.tags) && Array.isArray(cached.categories)) {
        tags = cached.tags;
        categories = cached.categories;
        return;
      }
    }
  } catch (e) {
    // Corrupt/unreadable cache entry — fall through to a fresh fetch.
  }

  try {
    const res = await fetch('get_tags_categories');
    const data = await res.json();
    if (data.success) {
      tags = data.tags || [];
      categories = data.categories || [];
      try {
        sessionStorage.setItem(TAGS_CATEGORIES_CACHE_KEY, JSON.stringify({
          tags, categories,
          expiresAt: Date.now() + TAGS_CATEGORIES_CACHE_TTL_MS,
        }));
      } catch (e) {
        // sessionStorage full/unavailable — non-fatal, just skip caching.
      }
    } else {
      console.warn('[PZ] Could not load tags/categories:', data.error);
    }
  } catch (e) {
    console.warn('[PZ] Failed to fetch tags/categories:', e);
  }
}

renderCats(); renderTags();
renderChips('catChips', selectedCategories, toggleCat);
renderChips('tagChips', selectedTags, toggleTag);
updateSummary(); updateSteps();
fetchQuota();
renderDraftBanner();

initGensokiSettingsUI();
updateGensokiToggleAvailability();
initLocationPicker();
refreshTokenBalance();

// Tags/categories load asynchronously — the pickers above render
// immediately (empty, showing "No matches found" briefly) and then
// re-render once the real list arrives, so page load isn't blocked
// waiting on this fetch. Stored as a module-level promise so other
// call sites (e.g. the category help modal) can await the same
// in-flight fetch rather than risk showing an empty list if opened
// before it resolves.
const tagsAndCategoriesLoaded = fetchTagsAndCategories().then(() => {
  renderCats();
  renderTags();
  renderChips('catChips', selectedCategories, toggleCat);
  renderChips('tagChips', selectedTags, toggleTag);
});
