const currentUserId = PZ_CONFIG.currentUserId;
const csrfToken = PZ_CONFIG.csrfToken;
const BASE_URL = PZ_CONFIG.baseUrl;

let currentPage = 1;
let isLoading = false;
let hasMore = true;
let allImages = [];
let totalImages = 0;
let selectedCategories = [];
let selectedTags = [];
let tagSearchQuery = '';
let currentModalIndex = 0;
let sortMode = 'newest';
let feedMode = PZ_CONFIG.initialFeed || 'popular';
let searchQuery = '';

if (PZ_CONFIG.initialCategory) selectedCategories = [PZ_CONFIG.initialCategory];

const prebuiltCategories = [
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

const prebuiltTags = [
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
];

function eh(s) {
  if (s == null) return '';
  const d = document.createElement('div');
  d.textContent = String(s);
  return d.innerHTML;
}

function tsToMs(ts) {
  if (ts == null) return 0;
  if (typeof ts === 'number') return ts * 1000;
  if (typeof ts === 'string') return new Date(ts.replace(' ', 'T') + 'Z').getTime();
  return 0;
}

function getTimeAgo(ts) {
  const ms = tsToMs(ts);
  const diff = Date.now() - ms;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  const w = Math.floor(d / 7);
  const mo = Math.floor(d / 30);
  const y = Math.floor(d / 365);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d}d ago`;
  if (w < 5) return `${w}w ago`;
  if (mo < 12) return `${mo}mo ago`;
  return `${y}y ago`;
}

function getFullDateTime(ts) {
  const d = new Date(tsToMs(ts));
  return d.toLocaleDateString() + ' · ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function profileUrl(username) {
  return `https://photozonegraphy.com/profile/${encodeURIComponent(username)}`;
}

function galleryUrl(category) {
  return category
    ? `${BASE_URL}/gallery?category=${encodeURIComponent(category)}`
    : `${BASE_URL}/gallery`;
}

function slugify(str) {
  if (!str) return '';
  return str.toString().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function buildImageSlug(img) {
  const parts = [];
  const t = slugify(img.title);
  if (t) parts.push(t.substring(0, 60));
  const n = slugify(img.full_name);
  if (n) parts.push(n);
  const c = slugify(img.country);
  if (c) parts.push(c);
  const ts = img.created_timestamp || img.created_at;
  const ms = tsToMs(ts);
  const d = ms ? new Date(ms) : new Date();
  const datestamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  parts.push(datestamp);
  parts.push(img.id);
  return parts.join('_');
}

function imageUrl(img) {
  return `${BASE_URL}/gallery/${buildImageSlug(img)}`;
}

let _toastTimer;
function showToast(msg, type) {
  type = type || '';
  const t = document.getElementById('pzToast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'pz-toast show' + (type ? ' ' + type : '');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function () { t.className = 'pz-toast'; }, 2700);
}

/* =========================================================================
 * MASONRY LAYOUT — real Pinterest-style column packing computed in JS,
 * using width/height returned by the API (nullable for old images —
 * those fall back to a 4:3 default ratio so layout still works, just
 * without perfect balance for that particular card).
 *
 * Why not CSS column-count: the browser lays items out top-to-bottom
 * within each CSS column in DOM order, which means item N doesn't
 * necessarily land in the visually-shortest column, causing uneven
 * column heights and reflow jank as images load in. Computing this in
 * JS lets us always place the next item into the currently-shortest
 * column, and we know the aspect ratio up front so there's no layout
 * shift when the image finishes loading.
 * ========================================================================= */
const DEFAULT_ASPECT = 4 / 3; // width / height fallback for images missing dimensions
let masonryColCount = 3;
let masonryColHeights = [];
let masonryColEls = [];

function masonryColumnCountForWidth(w) {
  if (w <= 480) return 2;
  if (w <= 900) return 2;
  return 3;
}

function initMasonryColumns() {
  const wrap = document.getElementById('galCols');
  if (!wrap) return;
  const newCount = masonryColumnCountForWidth(window.innerWidth);
  if (newCount === masonryColCount && masonryColEls.length === newCount) return;

  masonryColCount = newCount;
  wrap.innerHTML = '';
  masonryColEls = [];
  masonryColHeights = [];
  for (let i = 0; i < masonryColCount; i++) {
    const col = document.createElement('div');
    col.className = 'masonry-col';
    wrap.appendChild(col);
    masonryColEls.push(col);
    masonryColHeights.push(0);
  }
}

function shortestColumnIndex() {
  let idx = 0;
  for (let i = 1; i < masonryColHeights.length; i++) {
    if (masonryColHeights[i] < masonryColHeights[idx]) idx = i;
  }
  return idx;
}

// Rebuild from scratch (filter change, sort change, resize across a
// column-count breakpoint) — re-lays out everything already in allImages.
function rebuildMasonry() {
  initMasonryColumnsForced();
  for (let i = 0; i < allImages.length; i++) placeItem(allImages[i], i);
}

function initMasonryColumnsForced() {
  const wrap = document.getElementById('galCols');
  if (!wrap) return;
  masonryColCount = masonryColumnCountForWidth(window.innerWidth);
  wrap.innerHTML = '';
  masonryColEls = [];
  masonryColHeights = [];
  for (let i = 0; i < masonryColCount; i++) {
    const col = document.createElement('div');
    col.className = 'masonry-col';
    wrap.appendChild(col);
    masonryColEls.push(col);
    masonryColHeights.push(0);
  }
}

let _resizeTimer;
window.addEventListener('resize', function () {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(function () {
    const newCount = masonryColumnCountForWidth(window.innerWidth);
    if (newCount !== masonryColCount) rebuildMasonry();
  }, 200);
});

/* =========================================================================
 * IMPRESSION TRACKING — batches "scrolled into view" events and flushes
 * them together, mirrors curated_gallery's approach exactly, wired to
 * the general_gallery_api's log_impressions endpoint (which also feeds
 * affinity scoring for logged-in users).
 * ========================================================================= */
let _impressionBatch = [];
let _impressionTimer = null;
function queueImpression(imageId) {
  _impressionBatch.push({ image_id: imageId });
  clearTimeout(_impressionTimer);
  _impressionTimer = setTimeout(flushImpressions, 900);
}
function flushImpressions() {
  if (!_impressionBatch.length) return;
  const batch = _impressionBatch;
  _impressionBatch = [];
  // feedMode travels with the batch so the server can attribute these
  // impressions to the feed tab that was active when they were queued
  // (For You / Following / Popular) — powers photographer-facing
  // "reach by source" analytics. 'recent' (Newest tab) is intentionally
  // not one of the four tracked buckets; the API maps it to null.
  fetch(BASE_URL + '/general_gallery_api?action=log_impressions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: batch, event_type: 'impression', feed_mode: feedMode })
  }).catch(function () {});
}
window.addEventListener('beforeunload', flushImpressions);

const impressionObs = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (!e.isIntersecting) return;
    const id = parseInt(e.target.dataset.id, 10);
    if (id) queueImpression(id);
    impressionObs.unobserve(e.target);
  });
}, { rootMargin: '150px' });

/* =========================================================================
 * FEED FETCH / RENDER
 * ========================================================================= */

async function fetchImages(reset) {
  if (reset) {
    currentPage = 1;
    allImages = [];
    hasMore = true;
    initMasonryColumnsForced();
    renderSkeleton();
  }
  if (isLoading || !hasMore) return;
  isLoading = true;

  let url = BASE_URL + '/general_gallery_api?page=' + currentPage + '&feed=' + encodeURIComponent(feedMode);
  if (selectedCategories.length) url += '&category=' + encodeURIComponent(selectedCategories.join(','));
  if (selectedTags.length) url += '&tag=' + encodeURIComponent(selectedTags[0]);
  if (searchQuery) url += '&q=' + encodeURIComponent(searchQuery);
  if (sortMode) url += '&sort=' + sortMode;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.success) {
      const startIdx = reset ? 0 : allImages.length;
      if (reset) {
        clearSkeleton();
        allImages = data.images;
        totalImages = data.total_count;
      } else {
        allImages = allImages.concat(data.images);
      }
      hasMore = data.has_more;
      currentPage++;
      for (let i = startIdx; i < allImages.length; i++) placeItem(allImages[i], i);
      updateResultCount();
      updateAF();
      const spin = document.getElementById('spin');
      const end = document.getElementById('loadEnd');
      if (spin) spin.classList.remove('show');
      if (end) end.classList.toggle('show', !hasMore && allImages.length > 0);
      if (allImages.length === 0) renderEmpty();
    }
  } catch (e) {
    showToast('Failed to load images', 'err');
    clearSkeleton();
  } finally {
    isLoading = false;
  }
}

async function fetchStats() {
  try {
    const res = await fetch(BASE_URL + '/general_gallery_api?page=1&feed=' + encodeURIComponent(feedMode));
    const data = await res.json();
    if (!data.success) return;
    var ht = document.getElementById('heroTotal');
    var ha = document.getElementById('heroArtists');
    var hd = document.getElementById('heroToday');
    if (ht) ht.textContent = data.total_count || '0';
    if (ha) ha.textContent = data.total_artists || '—';
    if (hd) hd.textContent = data.today_count || '0';
  } catch (e) {}
}

function renderSkeleton() {
  for (let i = 0; i < 12; i++) {
    const colIdx = i % masonryColCount;
    const s = document.createElement('div');
    s.className = 'gal-item skeleton vis';
    const ratio = [4 / 3, 2 / 3, 1, 3 / 4][i % 4];
    s.innerHTML = '<div class="gal-img-w" style="aspect-ratio:' + ratio + '"></div>';
    if (masonryColEls[colIdx]) masonryColEls[colIdx].appendChild(s);
  }
}
function clearSkeleton() {
  document.querySelectorAll('.gal-item.skeleton').forEach(function (el) { el.remove(); });
}
function renderEmpty() {
  const wrap = document.getElementById('galCols');
  if (!wrap) return;
  wrap.innerHTML = '<div class="empty"><div class="empty-ic"><i class="fas fa-images"></i></div><h3>No photos found</h3><p>Try a different filter or search.</p></div>';
}

// Places one item into the currently-shortest column, using its true
// aspect ratio (or the default) to size the placeholder so there's no
// layout shift once the image itself loads.
function placeItem(img, idx) {
  const colIdx = shortestColumnIndex();
  const col = masonryColEls[colIdx];
  if (!col) return;

  const ratio = (img.width && img.height) ? (img.width / img.height) : DEFAULT_ASPECT;
  // Assume a column render width to estimate height contribution for
  // column-balancing purposes; exact px doesn't matter, only relative
  // height across columns, so a nominal 300 unit width is fine.
  const estHeight = 300 / ratio;
  masonryColHeights[colIdx] += estHeight;

  const avatarHtml = img.profile_image
    ? '<img class="gh-ava" src="' + eh(img.profile_image) + '" alt="' + eh(img.full_name) + '" loading="lazy"/>'
    : '<div class="gh-ava-fb"><i class="fas fa-user"></i></div>';

  const ts = img.created_timestamp || img.created_at;
  const cats = Array.isArray(img.categories) ? img.categories : [];
  const firstCat = cats[0] || '';
  const canReport = parseInt(img.user_id) !== currentUserId;
  const isOwner = parseInt(img.user_id) === currentUserId;
  const isLiked = !!img.user_liked;
  const likeCount = img.like_count || 0;

  const item = document.createElement('div');
  item.className = 'gal-item';
  item.dataset.id = img.id;
  item.dataset.idx = idx;
  item.style.aspectRatio = ratio;

  const likeBtnHtml = isOwner ? '' : (
    '<div class="gh-like-wrap"><button class="gh-btn' + (isLiked ? ' liked' : '') + '" title="Like" data-action="like"><i class="fa-' + (isLiked ? 'solid' : 'regular') + ' fa-heart"></i></button>' +
    '<span class="gh-like-count" id="gLikeCount-' + img.id + '">' + (likeCount > 0 ? likeCount.toLocaleString() : '') + '</span></div>'
  );

  item.innerHTML =
    '<div class="gal-img-w" style="aspect-ratio:' + ratio + '">' +
    '<img class="gal-img" data-src="' + eh(img.image_url) + '"' +
    ' alt="' + eh(img.alt_text || img.title || 'Photo by ' + img.full_name) + '" loading="lazy"/>' +
    '</div>' +
    (firstCat ? '<div class="gh-cat">' + eh(firstCat) + '</div>' : '') +
    '<div class="gh-actions">' +
    likeBtnHtml +
    '<button class="gh-btn" title="Copy link" data-action="copy"><i class="fas fa-link"></i></button>' +
    (canReport ? '<button class="gh-btn" title="Report" data-action="report"><i class="fas fa-flag"></i></button>' : '') +
    '</div>' +
    '<div class="gal-hov">' +
    '<div class="gh-row">' +
    avatarHtml +
    '<div class="gh-txt">' +
    '<div class="gh-name">' + eh(img.full_name) + '</div>' +
    '<div class="gh-meta">' +
    (img.country ? '<div class="gh-country"><i class="fas fa-map-marker-alt"></i>' + eh(img.country) + '</div>' : '') +
    '<div class="gh-time"><i class="fas fa-clock"></i>' + getTimeAgo(ts) + '</div>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '</div>';

  var likeBtn = item.querySelector('[data-action="like"]');
  if (likeBtn) {
    likeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleGridLike(likeBtn, img.id);
    });
  }
  var copyBtn = item.querySelector('[data-action="copy"]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function (e) { e.stopPropagation(); copyImageLink(img.id); });
  }
  var reportBtn = item.querySelector('[data-action="report"]');
  if (reportBtn) {
    reportBtn.addEventListener('click', function (e) { e.stopPropagation(); openReportModal(img.id, parseInt(img.user_id)); });
  }

  item.addEventListener('click', function () { openModalByImageId(img.id); });
  item.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') openModalByImageId(img.id); });
  item.setAttribute('role', 'button');
  item.setAttribute('tabindex', '0');

  col.appendChild(item);

  const imgEl = item.querySelector('.gal-img');
  if (imgEl) {
    const obs = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        imgEl.src = imgEl.dataset.src;
        imgEl.onload = function () { imgEl.classList.add('ld'); };
        obs.unobserve(imgEl);
      }
    }, { rootMargin: '400px' });
    obs.observe(imgEl);
  }
  impressionObs.observe(item);

  const delay = Math.min(idx % 12, 11) * 40;
  setTimeout(function () { item.classList.add('vis'); }, delay);
}

function toggleGridLike(btn, imageId) {
  if (!currentUserId) {
    showToast('Please log in to like photos');
    setTimeout(function () { window.location.href = '/login?redirect=' + encodeURIComponent(location.pathname + location.search); }, 900);
    return;
  }
  const isLiked = btn.classList.contains('liked');
  const action = isLiked ? 'unlike' : 'like';
  const fd = new FormData();
  fd.append('image_id', imageId);
  fd.append('csrf_token', csrfToken);
  fetch(BASE_URL + '/general_gallery_api?action=' + action, { method: 'POST', body: fd })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.success) { showToast(data.error || 'Could not update like'); return; }
      btn.classList.toggle('liked', action === 'like');
      const icon = btn.querySelector('i');
      if (icon) icon.className = 'fa-' + (action === 'like' ? 'solid' : 'regular') + ' fa-heart';
      const countEl = document.getElementById('gLikeCount-' + imageId);
      if (countEl) countEl.textContent = data.likes_count > 0 ? data.likes_count.toLocaleString() : '';
      const item = allImages.find(function (i) { return i.id == imageId; });
      if (item) { item.like_count = data.likes_count; item.user_liked = action === 'like'; }
      const modalLikeBtn = document.getElementById('mLikeBtn');
      if (modalLikeBtn && parseInt(modalLikeBtn.dataset.imgId, 10) === parseInt(imageId, 10)) {
        modalLikeBtn.classList.toggle('liked', action === 'like');
        const mi = modalLikeBtn.querySelector('i');
        if (mi) mi.className = 'fa-' + (action === 'like' ? 'solid' : 'regular') + ' fa-heart';
        const mc = modalLikeBtn.querySelector('.m-like-count-txt');
        if (mc) mc.textContent = data.likes_count.toLocaleString();
      }
    })
    .catch(function () { showToast('Network error'); });
}

function updateResultCount() {
  const rt = document.getElementById('resTxt');
  if (!rt) return;
  const cat = selectedCategories[0] || '';
  const catNote = cat ? ' in <strong>' + eh(cat) + '</strong>' : '';
  const feedNote = { personalized: 'picked for you', following: 'from photographers you follow', popular: 'most popular', recent: '' }[feedMode] || '';
  rt.innerHTML = 'Showing <strong>' + allImages.length + '</strong>' + (totalImages ? ' of <strong>' + totalImages + '</strong>' : '') + ' photos' + catNote + (feedNote && !cat ? ' · ' + feedNote : '');
}

function renderCategories() {
  const c = document.getElementById('categoriesContainer');
  if (!c) return;
  c.innerHTML = prebuiltCategories.map(function (cat) {
    return '<button class="chip ' + (selectedCategories.includes(cat) ? 'on' : '') + '" data-category="' + cat + '">' + cat + '</button>';
  }).join('');
  c.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      const cat = chip.dataset.category;
      selectedCategories = selectedCategories.includes(cat)
        ? selectedCategories.filter(function (c) { return c !== cat; })
        : selectedCategories.concat(cat);
      history.pushState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
      renderCategories();
      fetchImages(true);
      updateAF();
    });
  });
}

function renderTags() {
  const c = document.getElementById('tagsContainer');
  if (!c) return;
  var filtered = prebuiltTags;
  if (tagSearchQuery.trim()) {
    const q = tagSearchQuery.toLowerCase();
    filtered = prebuiltTags.filter(function (t) { return t.toLowerCase().includes(q); });
  }
  c.innerHTML = filtered.map(function (tag) {
    return '<button class="tpill ' + (selectedTags.includes(tag) ? 'on' : '') + '" data-tag="' + tag + '">' + tag + '</button>';
  }).join('');
  c.querySelectorAll('.tpill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      const tag = pill.dataset.tag;
      selectedTags = selectedTags.includes(tag)
        ? selectedTags.filter(function (t) { return t !== tag; })
        : selectedTags.concat(tag);
      renderTags();
      fetchImages(true);
    });
  });
}

function resetTagSearch() {
  tagSearchQuery = '';
  var el = document.getElementById('tagSearchInput');
  if (el) el.value = '';
  renderTags();
}

function updateAF() {
  const chips = [];
  selectedCategories.forEach(function (cat) { chips.push({ l: cat, k: 'cat:' + cat }); });
  selectedTags.forEach(function (t) { chips.push({ l: '#' + t, k: 'tag:' + t }); });
  if (searchQuery) chips.push({ l: '🔍 ' + searchQuery, k: 'search' });

  const af = document.getElementById('afBar');
  const ch = document.getElementById('afChips');
  if (!chips.length) { if (af) af.classList.remove('show'); return; }
  if (af) af.classList.add('show');
  if (ch) {
    ch.innerHTML = chips.map(function (c) {
      return '<span class="af-chip">' + eh(c.l) +
        '<button onclick="removeFilter(\'' + c.k + '\')" aria-label="Remove filter"><i class="fas fa-times"></i></button>' +
        '</span>';
    }).join('');
  }
}

function removeFilter(key) {
  if (key.startsWith('cat:')) {
    const cat = key.slice(4);
    selectedCategories = selectedCategories.filter(function (c) { return c !== cat; });
    history.pushState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
    renderCategories();
  } else if (key.startsWith('tag:')) {
    selectedTags = selectedTags.filter(function (t) { return t !== key.slice(4); });
    renderTags();
  } else if (key === 'search') {
    searchQuery = '';
    var si = document.getElementById('searchInput');
    if (si) si.value = '';
  }
  fetchImages(true);
}

function clearAllFilters() {
  selectedCategories = [];
  selectedTags = [];
  tagSearchQuery = '';
  searchQuery = '';
  var tsi = document.getElementById('tagSearchInput');
  var si = document.getElementById('searchInput');
  var ss = document.getElementById('sortSel');
  if (tsi) tsi.value = '';
  if (si) si.value = '';
  sortMode = 'newest';
  if (ss) ss.value = 'newest';
  history.pushState({ category: '' }, '', galleryUrl(''));
  renderCategories();
  renderTags();
  fetchImages(true);
}

function setFeedMode(mode) {
  if (feedMode === mode) return;
  feedMode = mode;
  document.querySelectorAll('.feed-tab').forEach(function (t) { t.classList.toggle('on', t.dataset.feed === mode); });
  const hs = document.getElementById('heroSubtitle');
  if (hs) {
    hs.textContent = {
      personalized: 'Curated just for you, based on what you love',
      following: 'The latest from photographers you follow',
      recent: 'The newest additions to our community',
      popular: 'The most downloaded photography right now'
    }[mode] || 'Discover breathtaking images from talented artists around the world';
  }
  fetchImages(true);
}

/* =========================================================================
 * MODAL
 * ========================================================================= */

const modal = document.getElementById('modal');
const mImg = document.getElementById('mImg');
const mbody = document.getElementById('mbody');

function openModalByIndex(index) {
  if (index < 0 || index >= allImages.length) return;
  const img = allImages[index];
  if (!img) return;
  currentModalIndex = index;

  fetch(BASE_URL + '/general_gallery_api?action=view&id=' + img.id, { method: 'POST' }).catch(function () {});

  history.pushState({ imgId: img.id }, '', imageUrl(img));
  if (modal) modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (mImg) {
    mImg.classList.add('loading');
    mImg.src = img.image_url;
    mImg.alt = img.alt_text || img.title || 'Photo by ' + img.full_name;
    mImg.onload = function () { mImg.classList.remove('loading'); };
  }

  const profUrl = profileUrl(img.username);
  const avatarHtml = img.profile_image
    ? '<img src="' + eh(img.profile_image) + '" alt="' + eh(img.full_name) + '" loading="lazy"/>'
    : '<i class="fas fa-user"></i>';

  const cats = Array.isArray(img.categories) ? img.categories : [];
  const tags = Array.isArray(img.tags) ? img.tags : [];
  const ts = img.created_timestamp || img.created_at;

  const catHtml = cats.length
    ? '<div class="m-pills">' + cats.map(function (c) { return '<span class="m-cat-pill" data-cat="' + eh(c) + '">' + eh(c) + '</span>'; }).join('') + '</div>'
    : '';
  const tagHtml = tags.length
    ? '<div class="m-pills">' + tags.slice(0, 8).map(function (t) { return '<span class="m-tag-pill">#' + eh(t) + '</span>'; }).join('') + '</div>'
    : '';
  const cameraHtml = (img.camera_model || img.lens_model)
    ? '<div class="m-camera">' +
      (img.camera_model ? '<span class="m-camera-item"><i class="fas fa-camera"></i>' + eh(img.camera_model) + '</span>' : '') +
      (img.lens_model ? '<span class="m-camera-item"><i class="fas fa-circle-notch"></i>' + eh(img.lens_model) + '</span>' : '') +
      '</div>'
    : '';

  const isOwner = (currentUserId === parseInt(img.user_id));
  const isLiked = !!img.user_liked;
  const likeCount = img.like_count || 0;
  const isFollowing = !!img.user_following;

  const actionsHtml = isOwner ? '' :
    '<div class="m-actions-col">' +
    '<button class="m-followbtn' + (isFollowing ? ' following' : '') + '" id="mFollowBtn" data-uid="' + img.user_id + '">' + (isFollowing ? 'Following' : 'Follow') + '</button>' +
    '<button class="m-likebtn' + (isLiked ? ' liked' : '') + '" id="mLikeBtn" data-img-id="' + img.id + '">' +
    '<i class="fa-' + (isLiked ? 'solid' : 'regular') + ' fa-heart"></i> <span class="m-like-count-txt">' + likeCount.toLocaleString() + '</span>' +
    '</button></div>';

  if (mbody) {
    mbody.innerHTML =
      (img.title ? '<div class="m-title">' + eh(img.title) + '</div>' : '') +
      '<a href="' + eh(profUrl) + '" target="_blank" rel="noopener" class="m-phot">' +
      '<div class="m-avatar">' + avatarHtml + '</div>' +
      '<div style="flex:1;min-width:0;">' +
      '<div class="m-pname">' + eh(img.full_name) + '</div>' +
      '<div class="m-pusername">@' + eh(img.username) + '</div>' +
      (img.country ? '<div class="m-pcountry"><i class="fas fa-map-marker-alt"></i>' + eh(img.country) + '</div>' : '') +
      '</div>' +
      '</a>' +
      actionsHtml +
      '<div class="m-time">' +
      '<i class="fas fa-clock"></i>' + getTimeAgo(ts) +
      '<span style="opacity:.45;font-size:.65rem" title="' + getFullDateTime(ts) + '">· ' + getFullDateTime(ts) + '</span>' +
      '</div>' +
      catHtml + tagHtml + cameraHtml +
      '<div class="m-visuals-toggle" id="mVisualsToggle" style="display:none;">' +
      '<div class="m-visuals-label"><i class="fas fa-sparkles" style="font-size:.7rem;margin-right:.4rem;color:var(--gold)"></i>Visuals</div>' +
      '<div class="m-visuals-preview" id="mVisualsPreview"></div>' +
      '<button type="button" class="m-visuals-btn" id="mVisualsReadMore" onclick="toggleVisuals()">' +
      '<i class="fas fa-chevron-down" id="mVisualsChevron"></i>&nbsp; Read more' +
      '</button>' +
      '<div class="m-visuals-body" id="mVisualsBody" style="display:none;"></div>' +
      '<div class="m-visuals-disclaimer" id="mVisualsDisclaimer" style="display:none;">' +
      '<i class="fas fa-circle-info" style="margin-right:.35rem"></i>Detected by GenSoki Expendro. Soki is an AI and can make mistakes — please read our ' +
      '<a href="/terms#gensoki-ai" target="_blank" rel="noopener">terms and conditions</a>.' +
      '</div>' +
      '</div>' +
      '<div class="m-counter">' +
      'Photo ' + (currentModalIndex + 1) + ' of ' + allImages.length +
      (isOwner ? '&nbsp;·&nbsp;<span style="color:var(--gold);font-weight:600;">Your photo</span>' : '') +
      '</div>' +
      '<div class="pzg-modal-section" id="similarSection" style="display:none;">' +
      '<div class="pzg-modal-section-title">More like this</div>' +
      '<div class="pzg-modal-grid" id="similarGrid"></div>' +
      '<div class="pzg-modal-spinner" id="similarSpinner"></div>' +
      '<div class="pzg-modal-end" id="similarEnd">That\'s all for now</div>' +
      '</div>';

    mbody.querySelectorAll('.m-cat-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        const cat = pill.dataset.cat;
        closeModal();
        selectedCategories = [cat];
        history.pushState({ category: cat }, '', galleryUrl(cat));
        renderCategories();
        fetchImages(true);
      });
    });
  }

  fetchVisualsForModal(img.id);
  resetAndLoadSimilar(img.id);

  var shareBtn = document.getElementById('shareBtn');
  var mFollowBtn = document.getElementById('mFollowBtn');
  var mLikeBtn = document.getElementById('mLikeBtn');
  var mprevEl = document.getElementById('mprev');
  var mnextEl = document.getElementById('mnext');
  if (shareBtn) shareBtn.onclick = function () { copyImageLink(img.id); };
  if (mFollowBtn) mFollowBtn.onclick = function () { toggleFollow(mFollowBtn, parseInt(img.user_id, 10)); };
  if (mLikeBtn) mLikeBtn.onclick = function () { toggleGridLike(mLikeBtn, img.id); };
  if (mprevEl) mprevEl.style.opacity = currentModalIndex <= 0 ? '.3' : '1';
  if (mnextEl) mnextEl.style.opacity = currentModalIndex >= allImages.length - 1 ? '.3' : '1';
}

function toggleFollow(btn, userId) {
  if (!currentUserId) {
    showToast('Please log in to follow photographers');
    setTimeout(function () { window.location.href = '/login?redirect=' + encodeURIComponent(location.pathname + location.search); }, 900);
    return;
  }
  if (userId === currentUserId) { showToast("You can't follow yourself"); return; }
  const isFollowing = btn.classList.contains('following');
  const action = isFollowing ? 'unfollow' : 'follow';
  btn.disabled = true;
  const fd = new FormData();
  fd.append('user_id', userId);
  fd.append('csrf_token', csrfToken);
  fetch(BASE_URL + '/general_gallery_api?action=' + action, { method: 'POST', body: fd })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      btn.disabled = false;
      if (!data.success) { showToast(data.error || 'Something went wrong'); return; }
      btn.classList.toggle('following', action === 'follow');
      btn.textContent = action === 'follow' ? 'Following' : 'Follow';
      showToast(action === 'follow' ? 'Following!' : 'Unfollowed');
      allImages.forEach(function (i) { if (parseInt(i.user_id, 10) === userId) i.user_following = action === 'follow'; });
    })
    .catch(function () { btn.disabled = false; showToast('Network error'); });
}

/* ---- Visuals: truncated preview + GenSoki disclaimer ---- */
let _visualsCache = {};

async function fetchVisualsForModal(imageId) {
  const toggleEl = document.getElementById('mVisualsToggle');
  const previewEl = document.getElementById('mVisualsPreview');
  const bodyEl = document.getElementById('mVisualsBody');
  const disclaimerEl = document.getElementById('mVisualsDisclaimer');
  const readMoreBtn = document.getElementById('mVisualsReadMore');
  if (!toggleEl || !previewEl || !bodyEl || !disclaimerEl) return;

  function renderVisuals(text) {
    // Show first 2 lines (by sentence-ish split, falling back to a
    // char cap) as the always-visible preview; everything else lives
    // behind "Read more".
    const lines = text.split(/\n+/).filter(Boolean);
    let previewText, restText;
    if (lines.length > 2) {
      previewText = lines.slice(0, 2).join(' ');
      restText = lines.slice(2).join('\n');
    } else {
      // Single block of prose with no line breaks — cap by characters
      // instead so "first 2 lines" still means something visually.
      const cap = 220;
      if (text.length > cap) {
        let cut = text.lastIndexOf(' ', cap);
        if (cut < 100) cut = cap;
        previewText = text.slice(0, cut) + '…';
        restText = text.slice(cut).trim();
      } else {
        previewText = text;
        restText = '';
      }
    }
    previewEl.textContent = previewText;
    bodyEl.textContent = restText;
    toggleEl.style.display = 'block';
    disclaimerEl.style.display = 'block';
    if (readMoreBtn) readMoreBtn.style.display = restText ? 'flex' : 'none';
  }

  if (_visualsCache[imageId] !== undefined) {
    if (_visualsCache[imageId]) renderVisuals(_visualsCache[imageId]);
    else toggleEl.style.display = 'none';
    return;
  }

  try {
    const res = await fetch(BASE_URL + '/general_gallery_api?action=get_visuals&id=' + imageId);
    const data = await res.json();
    if (data.success && data.has_visuals && data.visuals) {
      _visualsCache[imageId] = data.visuals;
      renderVisuals(data.visuals);
    } else {
      _visualsCache[imageId] = null;
      toggleEl.style.display = 'none';
    }
  } catch (e) {
    toggleEl.style.display = 'none';
  }
}

function toggleVisuals() {
  const bodyEl = document.getElementById('mVisualsBody');
  const chevron = document.getElementById('mVisualsChevron');
  const btn = document.getElementById('mVisualsReadMore');
  const isOpen = bodyEl.style.display !== 'none';
  bodyEl.style.display = isOpen ? 'none' : 'block';
  chevron.className = isOpen ? 'fas fa-chevron-down' : 'fas fa-chevron-up';
  if (btn) btn.lastChild.textContent = isOpen ? ' Read more' : ' Show less';
}

/* ---- "More like this" — paginated similar images in the modal ---- */
let similarState = { imageId: null, offset: 0, hasMore: true, loading: false };
let similarObserver = null;

function resetAndLoadSimilar(imageId) {
  if (similarObserver) { similarObserver.disconnect(); similarObserver = null; }
  similarState = { imageId: imageId, offset: 0, hasMore: true, loading: false };
  const grid = document.getElementById('similarGrid');
  const section = document.getElementById('similarSection');
  const end = document.getElementById('similarEnd');
  if (grid) grid.innerHTML = '';
  if (end) end.classList.remove('show');
  if (section) section.style.display = 'none';
  loadMoreSimilar();
}

function loadMoreSimilar() {
  if (similarState.loading || !similarState.hasMore || !similarState.imageId) return;
  similarState.loading = true;
  const spinner = document.getElementById('similarSpinner');
  if (spinner) spinner.classList.add('show');

  fetch(BASE_URL + '/general_gallery_api?action=similar&id=' + similarState.imageId + '&offset=' + similarState.offset)
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.success || !data.images || !data.images.length) {
        similarState.hasMore = false;
        const end = document.getElementById('similarEnd');
        if (end && document.getElementById('similarGrid').children.length) end.classList.add('show');
        return;
      }
      const section = document.getElementById('similarSection');
      if (section) section.style.display = 'block';
      const grid = document.getElementById('similarGrid');
      data.images.forEach(function (img) {
        const card = buildSimilarCard(img);
        grid.appendChild(card);
      });
      similarState.offset = data.next_offset;
      similarState.hasMore = data.has_more;
      if (!similarState.hasMore) {
        const end = document.getElementById('similarEnd');
        if (end) end.classList.add('show');
      } else {
        setupSimilarSentinel();
      }
    })
    .catch(function () {})
    .finally(function () {
      similarState.loading = false;
      if (spinner) spinner.classList.remove('show');
    });
}

function buildSimilarCard(img) {
  const el = document.createElement('div');
  el.className = 'pzg-modal-card';
  el.dataset.imageId = img.id;
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  const open = function () { openModalByImageId(img.id, true); };
  el.addEventListener('click', open);
  el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(); });
  el.innerHTML =
    '<div class="pzg-modal-card-img-w"><img src="' + eh(img.image_url) + '" alt="' + eh(img.title || '') + '" loading="lazy" draggable="false"></div>' +
    (img.full_name ? '<div class="pzg-modal-card-name">' + eh(img.full_name) + '</div>' : '');
  return el;
}

function setupSimilarSentinel() {
  if (similarObserver) return;
  const grid = document.getElementById('similarGrid');
  if (!grid) return;
  let sentinel = grid.parentElement.querySelector('.pzg-modal-sentinel');
  if (!sentinel) {
    sentinel = document.createElement('div');
    sentinel.className = 'pzg-modal-sentinel';
    grid.after(sentinel);
  }
  similarObserver = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) loadMoreSimilar();
  }, { rootMargin: '300px' });
  similarObserver.observe(sentinel);
}

// If a "similar" card points to an image not currently in allImages
// (it came from a different feed context), fetch it fresh and prepend
// so modal nav (prev/next, counter) still works sensibly.
function openModalByImageId(imageId, fromSimilar) {
  const index = allImages.findIndex(function (i) { return i.id == imageId; });
  if (index >= 0) { openModalByIndex(index); return; }
  if (!fromSimilar) return;
  fetch(BASE_URL + '/general_gallery_api?single_id=' + imageId)
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data.success && data.images && data.images.length) {
        allImages.unshift(data.images[0]);
        openModalByIndex(0);
      } else {
        showToast('Image not found', 'err');
      }
    })
    .catch(function () { showToast('Failed to load image', 'err'); });
}

function nextModal() { if (currentModalIndex + 1 < allImages.length) openModalByIndex(currentModalIndex + 1); }
function prevModal() { if (currentModalIndex - 1 >= 0) openModalByIndex(currentModalIndex - 1); }

function closeModal() {
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
  history.pushState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
}

function copyImageLink(id) {
  const img = allImages.find(function (i) { return i.id == id; });
  if (!img) return;
  const url = imageUrl(img);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(function () { showToast('Link copied!', 'ok'); }).catch(function () { fallbackCopy(url); });
  } else {
    fallbackCopy(url);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast('Link copied!', 'ok'); }
  catch (e) { showToast('Copy failed', 'err'); }
  document.body.removeChild(ta);
}

function openRequestModal(imageId, currentTitle) {
  var ri = document.getElementById('request_image_id');
  var rt = document.getElementById('request_title');
  var rm = document.getElementById('requestModal');
  if (ri) ri.value = imageId;
  if (rt) rt.value = currentTitle || '';
  if (rm) rm.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeRequestModal() {
  var rm = document.getElementById('requestModal');
  if (rm) rm.classList.remove('open');
  document.body.style.overflow = '';
}
async function submitEditRequest(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  formData.append('csrf_token', csrfToken);
  try {
    const r = await fetch(BASE_URL + '/request_edit.php', { method: 'POST', body: formData });
    const result = await r.json();
    if (result.success) { showToast('Request submitted!', 'ok'); closeRequestModal(); event.target.reset(); }
    else { showToast('Error: ' + result.error, 'err'); }
  } catch (err) { showToast('Error: ' + err.message, 'err'); }
}

var _reportCurrentImageId = null;
var _reportCurrentOwnerId = null;
var _reportIsGuestFlow = false;

function openReportModal(imageId, ownerId) {
  _reportCurrentImageId = imageId;
  _reportCurrentOwnerId = ownerId;
  _reportIsGuestFlow = false;

  ['reportStateLoggedOut', 'reportStateOwnImage', 'reportStateAlready', 'reportForm']
    .forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

  var modalEl = document.getElementById('reportModal');
  if (modalEl) modalEl.classList.add('open');
  document.body.style.overflow = 'hidden';

  // 1) Not logged in — offer login vs. guest continuation.
  if (!currentUserId) {
    var loginLink = document.getElementById('reportLoginLink');
    if (loginLink) loginLink.href = '/login?redirect=' + encodeURIComponent(location.pathname + location.search);
    var loggedOutEl = document.getElementById('reportStateLoggedOut');
    if (loggedOutEl) loggedOutEl.style.display = 'block';
    return;
  }

  // 2) Own image — button is hidden for owners already, but guard
  // anyway in case of stale client-side data.
  if (String(currentUserId) === String(ownerId)) {
    var ownEl = document.getElementById('reportStateOwnImage');
    if (ownEl) ownEl.style.display = 'block';
    return;
  }

  // 3) Logged-in, ready to report — form shown directly, no guest
  // fields, no captcha (session + CSRF already establishes identity).
  showReportForm(false);
}

function startGuestReportFlow() {
  _reportIsGuestFlow = true;
  var loggedOutEl = document.getElementById('reportStateLoggedOut');
  if (loggedOutEl) loggedOutEl.style.display = 'none';
  showReportForm(true);
}

function showReportForm(isGuest) {
  var idField = document.getElementById('report_image_id');
  var form = document.getElementById('reportForm');
  var countEl = document.getElementById('reportCharCount');
  var guestFields = document.getElementById('reportGuestFields');
  var csrfField = document.getElementById('reportCsrfToken');
  var honeypot = document.getElementById('website_url');

  if (idField) idField.value = _reportCurrentImageId;
  if (form) form.reset();
  if (countEl) countEl.textContent = '0';
  if (honeypot) honeypot.value = ''; // reset() should already clear it, but be explicit
  if (guestFields) guestFields.style.display = isGuest ? 'block' : 'none';

  if (isGuest) {
    if (csrfField) csrfField.value = ''; // not used on the guest path
    fetchReportCaptcha();
  } else {
    if (csrfField) csrfField.value = csrfToken;
  }

  if (form) form.style.display = 'block';
}

function fetchReportCaptcha() {
  var label = document.getElementById('reportCaptchaLabel');
  var tokenField = document.getElementById('reportCaptchaToken');
  if (label) label.innerHTML = 'Verification <span class="report-required">*</span> <span style="opacity:.6">(loading…)</span>';

  fetch(BASE_URL + '/report_captcha')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.success) {
        if (tokenField) tokenField.value = data.token;
        if (label) label.innerHTML = eh(data.question) + ' <span class="report-required">*</span>';
      } else if (label) {
        label.innerHTML = 'Verification unavailable — please try again <span class="report-required">*</span>';
      }
    })
    .catch(function () {
      if (label) label.innerHTML = 'Verification unavailable — please try again <span class="report-required">*</span>';
    });
}

function closeReportModal() {
  var modalEl = document.getElementById('reportModal');
  if (modalEl) modalEl.classList.remove('open');
  document.body.style.overflow = '';
}

function submitReport(event) {
  event.preventDefault();

  var checked = Array.from(document.querySelectorAll('#reportReasonsGrid input[type=checkbox]:checked'))
    .map(function (c) { return c.value; });
  if (checked.length === 0) {
    showToast('Please select at least one reason', 'err');
    return;
  }

  if (_reportIsGuestFlow) {
    var name = (document.getElementById('reportGuestName') || {}).value || '';
    var email = (document.getElementById('reportGuestEmail') || {}).value || '';
    var captchaAnswer = (document.getElementById('reportCaptchaAnswer') || {}).value || '';
    if (!name.trim()) { showToast('Please enter your full name', 'err'); return; }
    if (!email.trim() || email.indexOf('@') === -1) { showToast('Please enter a valid email', 'err'); return; }
    if (!captchaAnswer.trim()) { showToast('Please complete the verification', 'err'); return; }
  }

  var btn = document.getElementById('reportSubmitBtn');
  if (!btn) return;
  btn.disabled = true;
  var originalHtml = btn.innerHTML;
  btn.innerHTML = 'Submitting…';

  var notesEl = document.getElementById('reportNotes');
  var fd = new FormData();
  fd.append('image_id', _reportCurrentImageId);
  checked.forEach(function (r) { fd.append('reasons[]', r); });
  fd.append('notes', notesEl ? notesEl.value : '');
  fd.append('website_url', (document.getElementById('website_url') || {}).value || ''); // honeypot, should stay empty

  if (_reportIsGuestFlow) {
    fd.append('guest_name', (document.getElementById('reportGuestName') || {}).value || '');
    fd.append('guest_email', (document.getElementById('reportGuestEmail') || {}).value || '');
    fd.append('guest_social', (document.getElementById('reportGuestSocial') || {}).value || '');
    fd.append('captcha_token', (document.getElementById('reportCaptchaToken') || {}).value || '');
    fd.append('captcha_answer', (document.getElementById('reportCaptchaAnswer') || {}).value || '');
  } else {
    fd.append('csrf_token', csrfToken);
  }

  // NOTE: this site's .htaccess strips .php from routes — every other
  // endpoint on the site is called without the extension (e.g.
  // general_gallery_api, not general_gallery_api.php), so this must
  // match that convention or the rewrite won't map it correctly.
  fetch(BASE_URL + '/report_action', { method: 'POST', body: fd })
    .then(function (res) {
      return res.text().then(function (rawText) {
        var parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          // The response came back (this is NOT a network failure —
          // the request succeeded at the HTTP level), but the body
          // wasn't valid JSON. This happens when the PHP endpoint
          // leaks a warning/notice/whitespace ahead of its JSON output.
          // Surface the real problem instead of a generic error.
          console.error('report_action did not return valid JSON. HTTP status:', res.status, 'Raw response:', rawText);
          throw new Error('Server returned an invalid response (HTTP ' + res.status + '). Check the browser console for details.');
        }
        return { status: res.status, data: parsed };
      });
    })
    .then(function (result) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;

      if (result.data.success) {
        showToast(result.data.message || 'Image reported. Thank you.', 'ok');
        closeReportModal();
        return;
      }

      if (result.data.error === 'already_reported') {
        var formEl = document.getElementById('reportForm');
        var alreadyEl = document.getElementById('reportStateAlready');
        if (formEl) formEl.style.display = 'none';
        if (alreadyEl) alreadyEl.style.display = 'block';
        return;
      }
      if (result.data.error === 'captcha_failed' || result.data.error === 'captcha_required') {
        showToast(result.data.message || 'Verification failed', 'err');
        fetchReportCaptcha(); // issue a fresh one so they can retry
        return;
      }
      if (result.data.error === 'login_required') {
        var formEl2 = document.getElementById('reportForm');
        var loggedOutEl2 = document.getElementById('reportStateLoggedOut');
        if (formEl2) formEl2.style.display = 'none';
        if (loggedOutEl2) loggedOutEl2.style.display = 'block';
        return;
      }
      showToast(result.data.message || 'Failed to submit report', 'err');
    })
    .catch(function () {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      showToast('Network error — please try again', 'err');
    });
}

document.addEventListener('DOMContentLoaded', function () {
  var mclose = document.getElementById('mclose');
  var mImgSide = document.getElementById('mImgSide');
  var mprevBtn = document.getElementById('mprev');
  var mnextBtn = document.getElementById('mnext');
  var requestModalEl = document.getElementById('requestModal');

  if (mclose) mclose.addEventListener('click', closeModal);
  if (mImgSide) mImgSide.addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  if (mprevBtn) mprevBtn.addEventListener('click', function (e) { e.stopPropagation(); prevModal(); });
  if (mnextBtn) mnextBtn.addEventListener('click', function (e) { e.stopPropagation(); nextModal(); });
  if (requestModalEl) requestModalEl.addEventListener('click', function (e) { if (e.target === this) closeRequestModal(); });

  var reportModalEl = document.getElementById('reportModal');
  var reportCloseBtns = document.querySelectorAll('.report-modal-close');
  var reportNotesEl = document.getElementById('reportNotes');
  var reportCharCountEl = document.getElementById('reportCharCount');
  if (reportModalEl) {
    reportModalEl.addEventListener('click', function (e) { if (e.target === this) closeReportModal(); });
  }
  reportCloseBtns.forEach(function (btn) { btn.addEventListener('click', closeReportModal); });
  if (reportNotesEl && reportCharCountEl) {
    reportNotesEl.addEventListener('input', function () { reportCharCountEl.textContent = this.value.length; });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (reportModalEl && reportModalEl.classList.contains('open')) { closeReportModal(); return; }
      if (modal && modal.classList.contains('open')) { closeModal(); return; }
    }
    if (!modal || !modal.classList.contains('open')) return;
    if (e.key === 'ArrowLeft') prevModal();
    if (e.key === 'ArrowRight') nextModal();
  });

  let touchStartX = null;
  if (mImgSide) {
    mImgSide.addEventListener('touchstart', function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
    mImgSide.addEventListener('touchend', function (e) {
      if (touchStartX === null) return;
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) { diff > 0 ? nextModal() : prevModal(); }
      touchStartX = null;
    }, { passive: true });
  }

  var searchInput = document.getElementById('searchInput');
  if (searchInput) {
    let searchTimer;
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      const val = this.value.trim();
      searchTimer = setTimeout(function () { searchQuery = val; fetchImages(true); updateAF(); }, 400);
    });
  }

  var tagSearchInput = document.getElementById('tagSearchInput');
  if (tagSearchInput) {
    tagSearchInput.addEventListener('input', function () { tagSearchQuery = this.value; renderTags(); });
  }

  var sortSel = document.getElementById('sortSel');
  if (sortSel) {
    sortSel.addEventListener('change', function () { sortMode = this.value; fetchImages(true); });
  }

  var feedTabs = document.querySelectorAll('.feed-tab');
  feedTabs.forEach(function (tab) {
    tab.addEventListener('click', function () { setFeedMode(tab.dataset.feed); });
  });

  window.addEventListener('popstate', function (e) {
    const state = e.state || {};
    if (state.imgId) {
      openModalByImageId(state.imgId);
    } else if (modal && modal.classList.contains('open')) {
      closeModal();
    }
    if ('category' in state) {
      const cat = state.category || '';
      const current = selectedCategories[0] || '';
      if (cat !== current) {
        selectedCategories = cat ? [cat] : [];
        renderCategories();
        fetchImages(true);
      }
    }
  });

  const sentinel = document.createElement('div');
  sentinel.style.height = '60px';
  var galWrap = document.querySelector('.gal-wrap');
  if (galWrap) galWrap.insertBefore(sentinel, document.getElementById('spin').parentElement);

  const scrollObs = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !isLoading && hasMore) {
      const spin = document.getElementById('spin');
      if (spin) spin.classList.add('show');
      fetchImages(false);
    }
  }, { rootMargin: '400px' });
  scrollObs.observe(sentinel);

  // Initialize
  initMasonryColumnsForced();
  renderCategories();
  renderTags();
  fetchImages(true);
  fetchStats();

  (function checkDeepLink() {
    const imgId = PZ_CONFIG.initialImgId;
    if (!imgId) return;
    var idx = allImages.findIndex(function (i) { return i.id == imgId; });
    if (idx >= 0) { openModalByIndex(idx); return; }
    var attempts = 0, maxAttempts = 50;
    var timer = setInterval(function () {
      idx = allImages.findIndex(function (i) { return i.id == imgId; });
      if (idx >= 0) { clearInterval(timer); openModalByIndex(idx); return; }
      attempts++;
      if (attempts >= maxAttempts) {
        clearInterval(timer);
        fetch(PZ_CONFIG.baseUrl + '/general_gallery_api?single_id=' + imgId)
          .then(function (res) { return res.json(); })
          .then(function (data) {
            if (data.success && data.images && data.images.length) {
              allImages.unshift(data.images[0]);
              openModalByIndex(0);
            } else {
              showToast('Image not found', 'err');
            }
          })
          .catch(function () { showToast('Failed to load image', 'err'); });
      }
    }, 100);
  })();
});
