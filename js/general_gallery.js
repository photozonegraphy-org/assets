/* general_gallery.js: final hybrid.
 *   links       permanent short_code links and deep links (/gallery/CODE), "/gallery/portrait" falls back to a category
 *   filters     categories + tags come from the database, never hardcoded
 *   feed        Recommended / Newest / Oldest / Trending / Downloaded / Viewed. "For you" is ranked on the server
 *   photo modal everything for a photo (analysis, camera, place, counts) comes in ONE request, neighbours are
 *               prefetched together, so prev / next feels instant; "More by" and "More like this" load lazily
 *   safety      stale answers are ignored, Back closes the modal, tags with apostrophes work, no stale photo flash
 */
const currentUserId = PZ_CONFIG.currentUserId;
const csrfToken = PZ_CONFIG.csrfToken;
const BASE_URL = PZ_CONFIG.baseUrl;
const BASE_TITLE = document.title;

let currentPage = 1;
let isLoading = false;
let hasMore = true;
let allImages = [];
let totalImages = 0;
let selectedCategories = [];
let selectedTags = [];
let tagSearchQuery = '';
let currentModalIndex = 0;
let sortMode = 'best';
let feedMode = PZ_CONFIG.initialFeed || 'popular';
let searchQuery = '';
let reqSeq = 0;
let heroStatsLoaded = false;
let catsReady = Promise.resolve();

if (PZ_CONFIG.initialCategory) selectedCategories = [PZ_CONFIG.initialCategory];
try { var _t0 = new URLSearchParams(location.search).get('tag'); if (_t0) selectedTags = [_t0.slice(0, 60)]; } catch (e) { }

/* =========================================================================
 * CATEGORIES + TAGS from the database (cached 4h, shared with the upload page)
 * ========================================================================= */
let allCategories = [];
let allTags = [];
const TAGS_CATEGORIES_CACHE_KEY = 'pzg_tags_categories_cache';
const TAGS_CATEGORIES_CACHE_TTL_MS = 4 * 60 * 60 * 1000;

async function fetchTagsAndCategories() {
  try {
    const raw = sessionStorage.getItem(TAGS_CATEGORIES_CACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw);
      if (c.expiresAt > Date.now() && Array.isArray(c.tags) && Array.isArray(c.categories)) {
        allTags = c.tags; allCategories = c.categories;
        return;
      }
    }
  } catch (e) { /* unreadable cache */ }
  try {
    const res = await fetch(BASE_URL + '/get_tags_categories');
    const data = await res.json();
    if (data.success) {
      allTags = data.tags || [];
      allCategories = data.categories || [];
      try {
        sessionStorage.setItem(TAGS_CATEGORIES_CACHE_KEY, JSON.stringify({ tags: allTags, categories: allCategories, expiresAt: Date.now() + TAGS_CATEGORIES_CACHE_TTL_MS }));
      } catch (e) { /* storage full */ }
    }
  } catch (e) { console.warn('[PZ] tags/categories failed:', e); }
}

const normKey = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); };
function canonicalCategory(name) {
  const k = normKey(name);
  return allCategories.find(function (c) { return normKey(c) === k; }) || null;
}
function canonicalizeSelected() {
  selectedCategories = selectedCategories.map(function (c) { return canonicalCategory(c) || c; });
}

/* =========================================================================
 * HELPERS
 * ========================================================================= */
function eh(s) {
  if (s == null) return '';
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
function tsToMs(ts) {
  if (ts == null) return 0;
  if (typeof ts === 'number') return ts * 1000;
  if (typeof ts === 'string') return new Date(ts.replace(' ', 'T') + 'Z').getTime();
  return 0;
}
function getTimeAgo(ts) {
  const diff = Date.now() - tsToMs(ts);
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
  const w = Math.floor(d / 7), mo = Math.floor(d / 30), y = Math.floor(d / 365);
  if (m < 1) return 'Just now';
  if (m < 60) return m + 'm ago';
  if (h < 24) return h + 'h ago';
  if (d === 1) return 'Yesterday';
  if (d < 7) return d + 'd ago';
  if (w < 5) return w + 'w ago';
  if (mo < 12) return mo + 'mo ago';
  return y + 'y ago';
}
function fmtNum(n) { return Number(n || 0).toLocaleString(); }
function fmtCount(n) { return (window.ImgTrack && ImgTrack.fmt) ? ImgTrack.fmt(n) : fmtNum(n); }   // 1259 -> 1.25k
function fmtBytes(n) {
  n = Number(n) || 0;
  return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
}
function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
function profileUrl(username) { return 'https://photozonegraphy.com/profile/' + encodeURIComponent(username); }
function galleryUrl(category) { return category ? BASE_URL + '/gallery?category=' + encodeURIComponent(category) : BASE_URL + '/gallery'; }
// Permanent link. A very old photo without a short_code yet falls back to the gallery page.
function imageUrl(img) { return img.short_code ? BASE_URL + '/gallery/' + img.short_code : galleryUrl(''); }
function smallSrc(img) { return img.thumb_url || img.image_url; }

let _toastTimer;
function showToast(msg, type) {
  const t = document.getElementById('pzToast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'pz-toast show' + (type ? ' ' + type : '');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function () { t.className = 'pz-toast'; }, 2700);
}
function goLogin() {
  if (window.PZGAuth) window.PZGAuth.require(); else setTimeout(function () { window.location.href = '/auth/login?redirect=' + encodeURIComponent(location.pathname + location.search); }, 900);
}
function postForm(url, fields) {
  const fd = new FormData();
  Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); });
  fd.append('csrf_token', csrfToken);
  return fetch(url, { method: 'POST', body: fd }).then(function (r) { return r.json(); });
}

/* =========================================================================
 * MASONRY
 * ========================================================================= */
const DEFAULT_ASPECT = 4 / 3;
let masonryColCount = 3;
let masonryColHeights = [];
let masonryColEls = [];

function masonryColumnCountForWidth(w) { return w <= 900 ? 2 : 3; }
function shortestColumnIndex() {
  let idx = 0;
  for (let i = 1; i < masonryColHeights.length; i++) if (masonryColHeights[i] < masonryColHeights[idx]) idx = i;
  return idx;
}
function initMasonryColumnsForced() {
  const wrap = document.getElementById('galCols');
  if (!wrap) return;
  masonryColCount = masonryColumnCountForWidth(window.innerWidth);
  wrap.innerHTML = '';
  masonryColEls = []; masonryColHeights = [];
  for (let i = 0; i < masonryColCount; i++) {
    const col = document.createElement('div');
    col.className = 'masonry-col';
    wrap.appendChild(col);
    masonryColEls.push(col); masonryColHeights.push(0);
  }
}
function rebuildMasonry() {
  initMasonryColumnsForced();
  for (let i = 0; i < allImages.length; i++) placeItem(allImages[i], i);
}
let _resizeTimer;
window.addEventListener('resize', function () {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(function () { if (masonryColumnCountForWidth(window.innerWidth) !== masonryColCount) rebuildMasonry(); }, 200);
});

/* =========================================================================
 * IMPRESSIONS (scrolled into view) feed the "For you" ranking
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
  fetch(BASE_URL + '/general_gallery_api?action=log_impressions', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: batch, event_type: 'impression', feed_mode: feedMode })
  }).catch(function () { });
}
window.addEventListener('beforeunload', flushImpressions);
document.addEventListener('visibilitychange', function () { if (document.hidden) flushImpressions(); });
/* Counting (impressions / views) is done by the universal tracker (cdn js/img_track.js).
 * The hooks below only feed the signed-in "for you" learning, after the tracker's own 50% / 1 s / de-dup rules. */
if (window.ImgTrack && typeof ImgTrack.on === 'function') {
  ImgTrack.on('impression', function (ev) {
    if (currentUserId && ev && ev.sf === 'gallery' && ev.id > 0) queueImpression(ev.id);
  });
  ImgTrack.on('view', function (ev) {
    if (currentUserId && ev && ev.sf === 'gallery_modal' && ev.id > 0) {
      fetch(BASE_URL + '/general_gallery_api?' + 'action=view&id=' + ev.id, { method: 'POST', keepalive: true }).catch(function () { });
    }
  });
}

/* =========================================================================
 * FEED FETCH / RENDER
 * ========================================================================= */
function hasActiveFilters() { return selectedCategories.length > 0 || selectedTags.length > 0 || !!searchQuery; }

function applyHeroStats(data) {
  const set = function (id, v) { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('heroTotal', fmtNum(data.total_count || 0));
  set('heroArtists', data.total_artists ? fmtNum(data.total_artists) : '—');
  set('heroToday', fmtNum(data.today_count || 0));
  heroStatsLoaded = true;
}

async function fetchImages(reset) {
  if (reset) {
    reqSeq++;
    currentPage = 1; allImages = []; hasMore = true; isLoading = false;
    initMasonryColumnsForced();
    renderSkeleton();
    if (PZGal.hc) PZGal.hc.reset();
  }
  if (isLoading || !hasMore) return;
  isLoading = true;
  const seq = reqSeq;

  let url = BASE_URL + '/general_gallery_api?page=' + currentPage + '&feed=' + encodeURIComponent(feedMode) + '&sort=' + encodeURIComponent(sortMode) + feedCtx();
  if (selectedCategories.length) url += '&category=' + encodeURIComponent(selectedCategories.join(','));
  if (selectedTags.length) url += '&tag=' + encodeURIComponent(selectedTags[0]);   // the API reads one tag
  if (searchQuery) url += '&q=' + encodeURIComponent(searchQuery);

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (seq !== reqSeq) return;
    if (!data.success) { clearSkeleton(); showToast('Failed to load images', 'err'); return; }

    const startIdx = reset ? 0 : allImages.length;
    if (reset) {
      clearSkeleton();
      allImages = data.images;
      totalImages = data.total_count || 0;
      if (!heroStatsLoaded && !hasActiveFilters()) applyHeroStats(data);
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
  } catch (e) {
    if (seq === reqSeq) { showToast('Failed to load images', 'err'); clearSkeleton(); }
  } finally {
    if (seq === reqSeq) { isLoading = false; recheckSentinel(); }
    if (PZGal.hc) PZGal.hc.wake();
  }
}

async function fetchStats() {   // only needed when the first request was filtered
  try {
    const res = await fetch(BASE_URL + '/general_gallery_api?page=1&sort=newest');
    const data = await res.json();
    if (data.success) applyHeroStats(data);
  } catch (e) { /* not critical */ }
}

function renderSkeleton() {
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('div');
    s.className = 'gal-item skeleton vis';
    s.innerHTML = '<div class="gal-img-w" style="aspect-ratio:' + [4 / 3, 2 / 3, 1, 3 / 4][i % 4] + '"></div>';
    const col = masonryColEls[i % masonryColCount];
    if (col) col.appendChild(s);
  }
}
function clearSkeleton() { document.querySelectorAll('.gal-item.skeleton').forEach(function (el) { el.remove(); }); }
function renderEmpty() {
  const wrap = document.getElementById('galCols');
  if (wrap) wrap.innerHTML = '<div class="empty"><div class="empty-ic"><i class="fas fa-images"></i></div><h3>No photos found</h3><p>Try a different filter or search.</p></div>';
}

function placeItem(img, idx) {
  const colIdx = shortestColumnIndex();
  const col = masonryColEls[colIdx];
  if (!col) return;
  const ratio = (img.width && img.height) ? (img.width / img.height) : DEFAULT_ASPECT;
  masonryColHeights[colIdx] += 300 / ratio;

  const avatarHtml = img.profile_image
    ? '<img class="gh-ava" src="' + eh(img.profile_image) + '" alt="" loading="lazy"/>'
    : '<div class="gh-ava-fb"><i class="fas fa-user"></i></div>';
  const ts = img.created_timestamp || img.created_at;
  const cats = Array.isArray(img.categories) ? img.categories : [];
  const isOwner = parseInt(img.user_id, 10) === currentUserId;
  const isLiked = !!img.user_liked;
  const likeCount = img.like_count || 0;

  const item = document.createElement('div');
  item.className = 'gal-item';
  item.dataset.id = img.id;
  item.dataset.imgtId = img.id; item.dataset.imgtVariant = 'thumb'; item.dataset.imgtSurface = 'gallery'; item.dataset.imgtSrc = feedMode; item.dataset.imgtPos = idx;
  item.style.aspectRatio = ratio;

  const likeBtnHtml = isOwner ? '' :
    '<div class="gh-like-wrap"><button class="gh-btn' + (isLiked ? ' liked' : '') + '" title="Like" aria-label="Like" data-action="like"><i class="fa-' + (isLiked ? 'solid' : 'regular') + ' fa-heart"></i></button>' +
    '<span class="gh-like-count" id="gLikeCount-' + img.id + '">' + (likeCount > 0 ? fmtNum(likeCount) : '') + '</span></div>';

  item.innerHTML =
    '<div class="gal-img-w" style="aspect-ratio:' + ratio + '">' +
    '<img class="gal-img" data-src="' + eh(img.thumb_url || img.image_url) + '" alt="' + eh(img.alt_text || img.title || 'Photo by ' + img.full_name) + '" loading="lazy" decoding="async"/></div>' +
    (cats[0] ? '<div class="gh-cat">' + eh(cats[0]) + '</div>' : '') +
    '<div class="gh-actions">' + likeBtnHtml +
    '<button class="gh-btn" title="Copy link" aria-label="Copy link" data-action="copy"><i class="fas fa-link"></i></button>' +
    (!isOwner ? '<button class="gh-btn" title="Report" aria-label="Report" data-action="report"><i class="fas fa-flag"></i></button>' : '') +
    '</div>' +
    '<div class="gal-hov"><div class="gh-row">' + avatarHtml + '<div class="gh-txt">' +
    '<div class="gh-name">' + eh(img.full_name) + '</div><div class="gh-meta">' +
    (img.country ? '<span class="gh-country"><i class="fas fa-map-marker-alt"></i>' + eh(img.country) + '</span>' : '') +
    '<span class="gh-time"><i class="fas fa-clock"></i>' + getTimeAgo(ts) + '</span></div></div></div></div>';

  // tiny preview (thumb_url, under 40 KB) shows at once while the real photo loads
  if (img.thumb_url) {
    const w = item.querySelector('.gal-img-w');
    w.style.backgroundImage = 'url(' + JSON.stringify(img.thumb_url) + ')';
    w.style.backgroundSize = 'cover';
    w.style.backgroundPosition = 'center';
  }

  const likeBtn = item.querySelector('[data-action="like"]');
  if (likeBtn) likeBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleGridLike(likeBtn, img.id); });
  const copyBtn = item.querySelector('[data-action="copy"]');
  if (copyBtn) copyBtn.addEventListener('click', function (e) { e.stopPropagation(); copyImageLink(img); });
  const reportBtn = item.querySelector('[data-action="report"]');
  if (reportBtn) reportBtn.addEventListener('click', function (e) { e.stopPropagation(); openReportModal(img.id, parseInt(img.user_id, 10)); });

  item.addEventListener('click', function () { openModalByImageId(img.id); });
  item.addEventListener('mouseenter', function () { hoverPrefetch(img.id); });
  item.addEventListener('keydown', function (e) { if (e.target === item && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openModalByImageId(img.id); } });
  item.setAttribute('role', 'button');
  item.setAttribute('tabindex', '0');
  col.appendChild(item);

  const imgEl = item.querySelector('.gal-img');
  const obs = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) {
      imgEl.onload = function () { imgEl.classList.add('ld'); };
      imgEl.src = imgEl.dataset.src;
      obs.unobserve(imgEl);
    }
  }, { rootMargin: '400px' });
  obs.observe(imgEl);
  setTimeout(function () { item.classList.add('vis'); }, Math.min(idx % 12, 11) * 40);
}

function toggleGridLike(btn, imageId) {
  if (!currentUserId) { showToast('Please log in to like photos'); goLogin(); return; }
  const action = btn.classList.contains('liked') ? 'unlike' : 'like';
  postForm(BASE_URL + '/general_gallery_api?action=' + action, { image_id: imageId })
    .then(function (data) {
      if (!data.success) { showToast(data.error === 'csrf' ? 'Please refresh the page and try again' : (data.error || 'Could not update like')); return; }
      const liked = action === 'like';
      trackAct(action, imageId);
      document.querySelectorAll('.gal-item[data-id="' + imageId + '"] [data-action="like"]').forEach(function (b) {
        b.classList.toggle('liked', liked);
        const ic = b.querySelector('i');
        if (ic) ic.className = 'fa-' + (liked ? 'solid' : 'regular') + ' fa-heart';
      });
      const countEl = document.getElementById('gLikeCount-' + imageId);
      if (countEl) countEl.textContent = data.likes_count > 0 ? fmtNum(data.likes_count) : '';
      const it = allImages.find(function (i) { return i.id == imageId; });
      if (it) { it.like_count = data.likes_count; it.user_liked = liked; }
      if (detailCache[imageId]) { detailCache[imageId].like_count = data.likes_count; detailCache[imageId].user_liked = liked; }
      const mb = document.getElementById('mLikeBtn');
      if (mb && parseInt(mb.dataset.imgId, 10) === parseInt(imageId, 10)) {
        mb.classList.toggle('liked', liked);
        const mi = mb.querySelector('i');
        if (mi) mi.className = 'fa-' + (liked ? 'solid' : 'regular') + ' fa-heart';
        const mc = mb.querySelector('.m-like-count-txt');
        if (mc) mc.textContent = fmtNum(data.likes_count);
        const st = document.querySelector('#mbody [data-stat="likes"]');
        if (st) st.textContent = fmtNum(data.likes_count);
      }
    })
    .catch(function () { showToast('Network error'); });
}

const SORT_NOTES = { best: '', newest: 'newest first', oldest: 'oldest first', trending: 'trending', downloads: 'most downloaded', views: 'most viewed' };
function updateResultCount() {
  const rt = document.getElementById('resTxt');
  if (!rt) return;
  const note = feedMode === 'following' ? 'from photographers you follow' : (sortMode === 'best' ? (currentUserId ? 'picked for you' : 'recommended') : SORT_NOTES[sortMode]);
  rt.innerHTML = 'Showing <strong>' + fmtNum(allImages.length) + '</strong>' + (totalImages ? ' of <strong>' + fmtNum(totalImages) + '</strong>' : '') + ' photos' + (note ? ' · ' + eh(note) : '');
}

/* =========================================================================
 * FILTERS
 * ========================================================================= */
function renderCategories() {
  const c = document.getElementById('categoriesContainer');
  if (!c) return;
  c.innerHTML = allCategories.map(function (cat) {
    return '<button class="chip' + (selectedCategories.includes(cat) ? ' on' : '') + '" data-category="' + eh(cat) + '">' + eh(cat) + '</button>';
  }).join('');
}
function renderTags() {
  const c = document.getElementById('tagsContainer');
  if (!c) return;
  let list = allTags;
  if (tagSearchQuery.trim()) {
    const q = tagSearchQuery.toLowerCase();
    list = allTags.filter(function (t) { return t.toLowerCase().includes(q); });
  }
  c.innerHTML = list.map(function (tag) {
    return '<button class="tpill' + (selectedTags.includes(tag) ? ' on' : '') + '" data-tag="' + eh(tag) + '">' + eh(tag) + '</button>';
  }).join('');
}
function toggleCategory(cat) {
  selectedCategories = selectedCategories.includes(cat) ? selectedCategories.filter(function (x) { return x !== cat; }) : selectedCategories.concat(cat);
  history.pushState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
  renderCategories();
  fetchImages(true);
}
function toggleTagFilter(tag) {
  selectedTags = selectedTags.includes(tag) ? selectedTags.filter(function (x) { return x !== tag; }) : selectedTags.concat(tag);
  renderTags();
  fetchImages(true);
}
function resetTagSearch() {
  tagSearchQuery = '';
  const el = document.getElementById('tagSearchInput');
  if (el) el.value = '';
  renderTags();
}
function updateAF() {
  const chips = [];
  selectedCategories.forEach(function (cat) { chips.push({ l: cat, k: 'cat:' + cat }); });
  selectedTags.forEach(function (t) { chips.push({ l: '#' + t, k: 'tag:' + t }); });
  if (searchQuery) chips.push({ l: '“' + searchQuery + '”', k: 'search' });
  const af = document.getElementById('afBar'), ch = document.getElementById('afChips');
  if (!chips.length) { if (af) af.classList.remove('show'); return; }
  if (af) af.classList.add('show');
  if (ch) ch.innerHTML = chips.map(function (c) {
    return '<span class="af-chip">' + eh(c.l) + '<button type="button" data-remove="' + eh(c.k) + '" aria-label="Remove filter"><i class="fas fa-times"></i></button></span>';
  }).join('');
}
function removeFilter(key) {
  if (key.startsWith('cat:')) {
    selectedCategories = selectedCategories.filter(function (c) { return c !== key.slice(4); });
    history.pushState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
    renderCategories();
  } else if (key.startsWith('tag:')) {
    selectedTags = selectedTags.filter(function (t) { return t !== key.slice(4); });
    renderTags();
  } else if (key === 'search') {
    searchQuery = '';
    const si = document.getElementById('searchInput');
    if (si) si.value = '';
  }
  fetchImages(true);
}
function clearAllFilters() {
  selectedCategories = []; selectedTags = []; tagSearchQuery = ''; searchQuery = '';
  ['tagSearchInput', 'searchInput'].forEach(function (id) { const el = document.getElementById(id); if (el) el.value = ''; });
  history.pushState({ category: '' }, '', galleryUrl(''));
  renderCategories(); renderTags();
  fetchImages(true);
}

// tabs choose the source AND a sensible sort; the sort box can still change it afterwards
const FEED_SORT = { personalized: 'best', following: 'best', recent: 'newest', popular: 'trending' };
const FEED_SUB = {
  personalized: 'Picked for you, based on what you look at and like',
  following: 'The latest from photographers you follow',
  recent: 'The newest photos in the community',
  popular: 'What the community is enjoying right now'
};
function setFeedMode(mode) {
  if (feedMode === mode) return;
  feedMode = mode;
  sortMode = FEED_SORT[mode] || 'best';
  const ss = document.getElementById('sortSel');
  if (ss) ss.value = sortMode;
  document.querySelectorAll('.feed-tab').forEach(function (t) { t.classList.toggle('on', t.dataset.feed === mode); });
  const hs = document.getElementById('heroSubtitle');
  if (hs && FEED_SUB[mode]) hs.textContent = FEED_SUB[mode];
  fetchImages(true);
}

/* =========================================================================
 * PHOTO MODAL
 * History: a grid click pushes ONE entry; prev / next / similar replace it; Back closes; a deep link replaces the
 * first entry so Back leaves the site as people expect.
 * ========================================================================= */
const modal = document.getElementById('modal');
const mImg = document.getElementById('mImg');
const mbody = document.getElementById('mbody');
const gmFrame = document.getElementById('gmFrame');
const detailCache = {};
const DETAIL_TTL = 90000;   // cached photo details are re-fetched after 90 s so the counts never look stale
function detailFresh(id) { const d = detailCache[id]; return !!d && (Date.now() - (d._t || 0)) < DETAIL_TTL; }
function trackAct(name, id) {
  if (window.ImgTrack && typeof ImgTrack.act === 'function' && id > 0) ImgTrack.act(name, id, { surface: (isModalOpen() ? 'gallery_modal' : 'gallery') });
}
function fmtSecs(s) { s = Number(s); if (!(s > 0)) return '-'; return s >= 60 ? Math.floor(s / 60) + 'm ' + Math.round(s % 60) + 's' : (Math.round(s * 10) / 10) + 's'; }
const detailInflight = {};
let modalToken = 0;
let viewTimer = null;
let lastFocus = null;
const viewedThisVisit = {};
let trackView = null, lastTrackIndex = -1, prevImgId = 0;   // universal tracker: current modal view handle

function paintStats() {
  if (!isModalOpen()) return;
  const cur = allImages[currentModalIndex], d = cur && detailCache[cur.id];
  if (!d) return;
  const set = function (k, v) { const el = document.querySelector('.gm-stats [data-stat="' + k + '"]'); if (el) el.textContent = v; };
  set('views', fmtCount(d.view_count)); set('impressions', fmtCount(d.impressions_count)); set('likes', fmtNum(d.like_count));
  set('comments', d.comment_count > 0 ? fmtNum(d.comment_count) : '\u2014'); set('acts', fmtCount(d.interactions));
}

function isModalOpen() { return !!(modal && modal.classList.contains('open')); }

// Everything for 1-6 photos in ONE request; neighbours ride along so the next click is instant.
function ensureDetails(ids) {
  ids = ids.filter(function (id) { return id && !detailFresh(id) && !detailInflight[id]; }).slice(0, 6);
  if (!ids.length) return null;
  const p = fetch(BASE_URL + '/general_gallery_api?action=detail&ids=' + ids.join(','))
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data && data.items) Object.keys(data.items).forEach(function (k) { data.items[k]._t = Date.now(); detailCache[k] = data.items[k]; });
      paintStats();
    })
    .catch(function () { })
    .then(function () { ids.forEach(function (id) { delete detailInflight[id]; }); });
  ids.forEach(function (id) { detailInflight[id] = p; });
  return p;
}
function whenDetail(id) {
  if (detailFresh(id)) return Promise.resolve(detailCache[id]);
  const p = detailInflight[id] || ensureDetails([id]);
  return Promise.resolve(p).then(function () { return detailCache[id] || null; });
}
let hoverTimer = null;
function hoverPrefetch(id) {
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(function () { ensureDetails([id]); }, 200);
}

function buildStage(img) {
  const ar = (img.width && img.height) ? img.width / img.height : 1.5;
  gmFrame.style.setProperty('--ar', ar);
  gmFrame.style.background = img.thumb_url ? 'center / contain no-repeat url(' + JSON.stringify(img.thumb_url) + ')' : '';
  mImg.classList.add('loading');
  mImg.alt = img.alt_text || img.title || 'Photo by ' + img.full_name;
  mImg.onload = function () { mImg.classList.remove('loading'); };
  mImg.onerror = function () { mImg.classList.remove('loading'); };
  mImg.src = img.image_url;
}

function updateModalNav() {
  const prev = document.getElementById('mprev'), next = document.getElementById('mnext'), cnt = document.getElementById('gmCount');
  if (prev) prev.disabled = currentModalIndex <= 0;
  if (next) next.disabled = currentModalIndex >= allImages.length - 1;
  if (cnt) cnt.textContent = (currentModalIndex + 1) + ' of ' + fmtNum(allImages.length);
}

// mode: 'push' (grid click) | 'replace' (prev, next, similar) | 'root' (deep link) | 'none' (browser Back/Forward)
function openModalByIndex(index, mode) {
  mode = mode || 'push';
  if (index < 0 || index >= allImages.length) return;
  const img = allImages[index];
  if (!img) return;
  const wasOpen = isModalOpen();
  currentModalIndex = index;
  const my = ++modalToken;

  if (mode !== 'none') {
    const st = { imgId: img.id, root: mode === 'root' };
    if (mode === 'push' && !(history.state && history.state.imgId)) history.pushState(st, '', imageUrl(img));
    else history.replaceState(st, '', imageUrl(img));
  }
  document.title = (img.title ? img.title + ' · ' : '') + img.full_name + ' · PhotoZone Graphy';

  if (!wasOpen) lastFocus = document.activeElement;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  buildStage(img);
  updateModalNav();
  mbody.innerHTML = panelHtml(detailCache[img.id] || img, !!detailCache[img.id]);
  mbody.scrollTop = 0;
  if (!wasOpen) { const c = document.getElementById('mclose'); if (c) { try { c.focus({ preventScroll: true }); } catch (e) { } } }

  // current + next + previous in one round trip
  const want = [img.id];
  if (allImages[index + 1]) want.push(allImages[index + 1].id);
  if (allImages[index - 1]) want.push(allImages[index - 1].id);
  ensureDetails(want);
  if (!detailCache[img.id]) {
    whenDetail(img.id).then(function (d) {
      if (my !== modalToken) return;
      mbody.innerHTML = panelHtml(d || img, !!d);
      loadExtras(img.id, my);
    });
  } else {
    loadExtras(img.id, my);
  }

  // Universal tracker: one view per opened photo (counted once the main image is loaded + visible for 1 s,
  // active viewing time is sent by heartbeat until the photo changes or the modal closes).
  if (window.ImgTrack && typeof ImgTrack.view === 'function') {
    if (trackView) { try { trackView.end(); } catch (e) { } trackView = null; }
    const tnav = mode === 'root' ? 'deeplink' : mode === 'none' ? 'history'
      : (!wasOpen || lastTrackIndex < 0) ? 'open'
        : (index === lastTrackIndex + 1 ? 'next' : (index === lastTrackIndex - 1 ? 'prev' : 'similar'));
    trackView = ImgTrack.view({ id: img.id, el: mImg, surface: 'gallery_modal', src: feedMode, nav: tnav, from: prevImgId });
    lastTrackIndex = index; prevImgId = img.id;
  }
}

function hideModal() {
  clearTimeout(viewTimer);
  modalToken++;
  if (trackView) { try { trackView.end(); } catch (e) { } trackView = null; }
  lastTrackIndex = -1; prevImgId = 0;
  if (modal) { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  document.body.style.overflow = '';
  document.title = BASE_TITLE;
  if (mImg) { mImg.removeAttribute('src'); mImg.classList.add('loading'); }   // the next photo never shows the old one
  if (similarObserver) { similarObserver.disconnect(); similarObserver = null; }
  similarState.imageId = null;
  setTimeout(function () { if (!isModalOpen()) mbody.innerHTML = ''; }, 200);
  if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
  lastFocus = null;
}
function closeModal() {
  const st = history.state;
  if (st && st.imgId && !st.root) {
    history.back();
    setTimeout(function () { if (isModalOpen()) hideModal(); }, 350);
  } else {
    hideModal();
    history.replaceState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || ''));
  }
}

/* ---- the panel ---- */
function row(label, value) { return value ? '<div><dt>' + eh(label) + '</dt><dd>' + eh(value) + '</dd></div>' : ''; }

function panelHtml(d, full) {
  const isOwner = currentUserId === parseInt(d.user_id, 10);
  const ts = d.created_timestamp || d.created_at;
  const cats = Array.isArray(d.categories) ? d.categories : [];
  const tags = Array.isArray(d.tags) ? d.tags : [];
  const a = d.analysis || null;
  const x = d.exif || {};
  const avatar = d.profile_image ? '<img src="' + eh(d.profile_image) + '" alt="" loading="lazy">' : '<i class="fas fa-user"></i>';

  let h = '';
  h += cats.length ? '<div class="gm-kicker">' + cats.map(function (c) { return '<button type="button" class="gm-cat" data-act="cat" data-v="' + eh(c) + '">' + eh(c) + '</button>'; }).join('') + '</div>' : '';
  h += '<h2 class="gm-title">' + eh(d.title || 'Untitled') + '</h2>';

  h += '<div class="gm-person"><span class="gm-av">' + avatar + '</span><div class="gm-pn">' +
    '<a href="' + eh(profileUrl(d.username)) + '" target="_blank" rel="noopener">' + eh(d.full_name) + (d.verified ? '<i class="fas fa-circle-check verif" title="Verified"></i>' : '') + '</a>' +
    '<small>@' + eh(d.username) + (d.country ? ' · ' + eh(d.country) : '') + '</small></div>';
  if (!isOwner) {
    h += '<div class="gm-acts"><button type="button" class="m-followbtn' + (d.user_following ? ' following' : '') + '" id="mFollowBtn" data-act="follow" data-uid="' + d.user_id + '">' + (d.user_following ? 'Following' : 'Follow') + '</button>' +
      '<button type="button" class="m-likebtn' + (d.user_liked ? ' liked' : '') + '" id="mLikeBtn" data-act="like" data-img-id="' + d.id + '"><i class="fa-' + (d.user_liked ? 'solid' : 'regular') + ' fa-heart"></i><span class="m-like-count-txt">' + fmtNum(d.like_count) + '</span></button></div>';
  }
  h += '</div>';
  if (d.approved_by && d.approved_by.username) {
    h += '<p class="gm-rev"><i class="fas fa-circle-check" aria-hidden="true"></i>' + (d.is_curated ? 'Approved and curated by ' : 'Approved by ') + '<a href="' + eh(profileUrl(d.approved_by.username)) + '" target="_blank" rel="noopener">' + eh(d.approved_by.name || d.approved_by.username) + '</a>' +
      '<small>@' + eh(d.approved_by.username) + (d.approved_by.country ? ' \u00B7 ' + eh(d.approved_by.country) : '') + '</small></p>';
  }

  h += '<dl class="gm-stats"><div><dt>Views</dt><dd data-stat="views">' + fmtCount(d.view_count) + '</dd></div>' +
    '<div><dt>Likes</dt><dd data-stat="likes">' + fmtNum(d.like_count) + '</dd></div>' +
    '<div><dt>Uploaded</dt><dd style="font-size:.95rem">' + eh(d.created_label || getTimeAgo(ts)) + '<small style="display:block;font-size:.74rem;font-weight:500;color:var(--ink-4)">' + eh(getTimeAgo(ts)) + '</small></dd></div></dl>';
  if (full) h += '<dl class="gm-stats gm-stats2"><div><dt>Impressions</dt><dd data-stat="impressions">' + fmtCount(d.impressions_count) + '</dd></div>' +
    '<div><dt>Comments</dt><dd data-stat="comments">' + (d.comment_count > 0 ? fmtNum(d.comment_count) : '\u2014') + '</dd></div>' +
    '<div><dt>Interactions</dt><dd data-stat="acts">' + fmtCount(d.interactions) + '</dd></div></dl>';

  if (!full) {
    h += '<div class="gm-skel" style="height:84px"></div><div class="gm-skel" style="height:150px"></div>';
  } else {
    // about this photograph (mood, composition, ... from GenSoki)
    if (a) {
      h += '<section class="gm-sec"><h3 class="gm-h">About this photograph</h3>';
      const facets = a ? [['Mood', a.mood], ['Time of day', a.time_of_day], ['Composition', a.composition], ['Palette', a.colors]].filter(function (f) { return f[1]; }) : [];
      if (facets.length) h += '<ul class="gm-facets">' + facets.map(function (f) { return '<li><span>' + f[0] + '</span>' + eh(cap(f[1])) + '</li>'; }).join('') + '</ul>';
      if (a && a.subjects && a.subjects.length) h += '<ul class="gm-chips" aria-label="Subjects">' + a.subjects.slice(0, 12).map(function (s) { return '<li>' + eh(s) + '</li>'; }).join('') + '</ul>';
      h += '<p class="gm-ai-note"><i class="fas fa-circle-info"></i> Written by PhotoZone AI. It can make mistakes, see our <a href="/terms#photozone-ai" target="_blank" rel="noopener">terms</a>.</p></section>';
    }

    const specs =
      row('Photo ID', d.photo_uid) + row('Camera', d.camera_model) + row('Lens', d.lens_model) +
      row('Focal length', x.focal_length_mm ? x.focal_length_mm + ' mm' : '') +
      row('Aperture', x.aperture ? 'ƒ/' + x.aperture : '') + row('Shutter', x.shutter ? x.shutter + (/s$/.test(x.shutter) ? '' : ' s') : '') +
      row('ISO', x.iso) + row('Taken', x.taken_at ? new Date(x.taken_at.replace(' ', 'T')).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '') +
      row('Place', d.place) + row('Resolution', d.width && d.height ? d.width + ' × ' + d.height + ' px' : '') + row('File size', d.file_bytes ? fmtBytes(d.file_bytes) : '');
    if (specs) h += '<section class="gm-sec"><h3 class="gm-h">Photo details</h3><dl class="gm-specs">' + specs + '</dl></section>';
  }

  if (tags.length) h += '<section class="gm-sec"><h3 class="gm-h">Tags</h3><div class="gm-chips">' + tags.slice(0, 14).map(function (t) { return '<button type="button" class="gm-tag" data-act="tag" data-v="' + eh(t) + '">#' + eh(t) + '</button>'; }).join('') + '</div></section>';

  h += '<div class="gm-btns"><button type="button" class="gm-btn" data-act="copy"><i class="fas fa-link"></i>Copy link</button>' +
    (isOwner ? '<button type="button" class="gm-btn" data-act="edit"><i class="fas fa-pen"></i>Request edit</button>' : '<button type="button" class="gm-btn" data-act="report"><i class="fas fa-flag"></i>Report</button>') +
    '<span class="gm-share" role="group" aria-label="Share"><button type="button" data-act="share" data-v="facebook" aria-label="Share on Facebook"><i class="fab fa-facebook-f"></i></button>' +
    '<button type="button" data-act="share" data-v="whatsapp" aria-label="Share on WhatsApp"><i class="fab fa-whatsapp"></i></button>' +
    '<button type="button" data-act="share" data-v="twitter" aria-label="Share on X"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 3h4.8L21 21h-4.8zM20 3l-7.3 8.4M4 21l7.3-8.4"/></svg></button>' +
    (d.short_code ? '<button type="button" data-act="share" data-v="qr" aria-label="Show photo QR code" aria-controls="photoQr" aria-expanded="false"><i class="fas fa-qrcode"></i></button>' : '') +
    '<button type="button" data-act="share" data-v="native" aria-label="More share options"><i class="fas fa-share-nodes"></i></button></span></div>';

  h += '<div id="photoQr" hidden><canvas aria-label="Scan to open this photo"></canvas><p>Scan to open this photo.</p></div>';
  h += '<section id="gmComments" class="pzc" hidden></section>';
  h += '<div class="gm-more"><div id="gmBy" hidden><h3 class="gm-rowh">More by ' + eh(d.full_name) + '</h3><div class="gm-row" id="gmByRow"></div></div>' +
    '<div id="similarSection" hidden><h3 class="gm-rowh">More like this</h3><div class="gm-sim" id="similarGrid"></div></div>' +
    '<div id="pickedSection" hidden><h3 class="gm-rowh">Check out more photographs picked from our gallery</h3><div class="gm-sim" id="pickedGrid"></div></div>' +
    '<div class="pzg-modal-spinner" id="similarSpinner"></div><div class="pzg-modal-end" id="similarEnd">That\'s all for now</div></div>';
  return h;
}

// panel clicks: one listener for everything inside the modal
function onPanelClick(e) {
  const t = e.target.closest('[data-act],[data-open]');
  if (!t) return;
  const img = allImages[currentModalIndex];
  if (t.dataset.open) { openModalByImageId(parseInt(t.dataset.open, 10), 'replace'); return; }
  const act = t.dataset.act, v = t.dataset.v;
  if (act === 'cat') { hideModal(); selectedCategories = [v]; history.replaceState({ category: v }, '', galleryUrl(v)); renderCategories(); fetchImages(true); }
  else if (act === 'tag') { hideModal(); selectedTags = [v]; history.replaceState({ category: selectedCategories[0] || '' }, '', galleryUrl(selectedCategories[0] || '')); renderTags(); fetchImages(true); }
  else if (act === 'follow') toggleFollow(t, parseInt(t.dataset.uid, 10));
  else if (act === 'like') toggleGridLike(t, parseInt(t.dataset.imgId, 10));
  else if (act === 'copy' && img) copyImageLink(img);
  else if (act === 'report' && img) openReportModal(img.id, parseInt(img.user_id, 10));
  else if (act === 'edit' && img) openRequestModal(img.id, img.title);
  else if (act === 'share' && img) shareTo(v, img);
  else if (act === 'rm') {
    const box = t.closest('[data-rm]');
    box.classList.toggle('open');
    t.querySelector('span').textContent = box.classList.contains('open') ? 'Show less' : 'Read more';
  }
}

function shareTo(kind, img) {
  const url = imageUrl(img), text = (img.title || 'A photo') + ' by ' + img.full_name;
  if (kind === 'qr') {
    const box = document.getElementById('photoQr'), button = document.querySelector('[aria-controls="photoQr"]');
    if (!box || !button || !img.short_code) return;
    box.hidden = !box.hidden;
    button.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) {
      const link = 'https://photozonegraphy.com/gallery/' + encodeURIComponent(img.short_code);
      if (!window.QRCode) { box.querySelector('p').textContent = 'QR unavailable. Use Copy link.'; return; }
      window.QRCode.toCanvas(box.querySelector('canvas'), link, { width: 192, margin: 4 }, function (error) {
        box.querySelector('p').textContent = error ? 'QR unavailable. Use Copy link.' : 'Scan to open this photo.';
      });
    }
    return;
  }
  if (kind === 'native') {
    if (navigator.share) { trackAct('share', img.id); navigator.share({ title: text, text: text, url: url }).catch(function () { }); }
    else copyImageLink(img);
    return;
  }
  const links = {
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url),
    whatsapp: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url),
    twitter: 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url)
  };
  if (links[kind]) { trackAct('share', img.id); window.open(links[kind], '_blank', 'noopener'); }
}

function toggleFollow(btn, userId) {
  if (!currentUserId) { showToast('Please log in to follow photographers'); goLogin(); return; }
  if (userId === currentUserId) { showToast("You can't follow yourself"); return; }
  const action = btn.classList.contains('following') ? 'unfollow' : 'follow';
  btn.disabled = true;
  postForm(BASE_URL + '/general_gallery_api?action=' + action, { user_id: userId })
    .then(function (data) {
      btn.disabled = false;
      if (!data.success) { showToast(data.error === 'csrf' ? 'Please refresh the page and try again' : (data.error || 'Something went wrong')); return; }
      btn.classList.toggle('following', action === 'follow');
      btn.textContent = action === 'follow' ? 'Following' : 'Follow';
      showToast(action === 'follow' ? 'Following!' : 'Unfollowed');
      allImages.forEach(function (i) { if (parseInt(i.user_id, 10) === userId) i.user_following = action === 'follow'; });
      Object.keys(detailCache).forEach(function (k) { if (parseInt(detailCache[k].user_id, 10) === userId) detailCache[k].user_following = action === 'follow'; });
    })
    .catch(function () { btn.disabled = false; showToast('Network error'); });
}

/* ---- "More by" and "More like this", loaded after the panel is on screen ---- */
let similarState = { imageId: null, offset: 0, hasMore: true, loading: false };
let similarObserver = null;

/* What this visit looks like to the feed: where the visitor came from and which photos they opened in this tab (the server uses both to tune the ranking). */
function pzgRefKind() {
  try {
    const keep = sessionStorage.getItem('pzg_ref'); if (keep) return keep;
    let k = 'direct'; const r = document.referrer;
    if (r) {
      const h = new URL(r).hostname.replace(/^www\./, '');
      if (h === location.hostname.replace(/^www\./, '')) k = 'internal';
      else if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./.test(h)) k = 'search';
      else if (/(chatgpt|openai|perplexity|claude|gemini|copilot|you)\./.test(h)) k = 'ai';
      else if (/(facebook|instagram|twitter|t\.co|x\.com|pinterest|reddit|linkedin|tiktok|whatsapp|youtube|threads|telegram)/.test(h)) k = 'social';
      else k = 'other';
    }
    sessionStorage.setItem('pzg_ref', k); return k;
  } catch (e) { return 'direct'; }
}
function pzgSeen(id) { try { const a = JSON.parse(sessionStorage.getItem('pzg_sv') || '[]').filter(function (x) { return x !== id; }); a.push(id); sessionStorage.setItem('pzg_sv', JSON.stringify(a.slice(-30))); } catch (e) { } }
function feedCtx() { let sv = ''; try { sv = JSON.parse(sessionStorage.getItem('pzg_sv') || '[]').join(','); } catch (e) { } return '&ref=' + pzgRefKind() + (sv ? '&sv=' + sv : ''); }

function loadExtras(imageId, my) {
  pzgSeen(Number(imageId));
  try { var cmHost = document.getElementById('gmComments'); if (cmHost && window.PZGComments) PZGComments.mount(cmHost, { type: 'gallery', id: imageId, lazy: true, modal: true }); } catch (e) { }
  if (similarObserver) { similarObserver.disconnect(); similarObserver = null; }
  similarState = { imageId: imageId, offset: 0, hasMore: true, loading: false };
  fetch(BASE_URL + '/general_gallery_api?action=more_by&id=' + imageId)
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (my !== modalToken || !data.success || !data.images || !data.images.length) return;
      const box = document.getElementById('gmBy'), rowEl = document.getElementById('gmByRow');
      if (!box || !rowEl) return;
      rowEl.innerHTML = data.images.map(function (im) {
        return '<div class="gm-rc" role="button" tabindex="0" data-open="' + im.id + '" data-imgt-id="' + im.id + '" data-imgt-variant="thumb" data-imgt-surface="gallery_similar_more"><div class="gm-rc-ph"><img src="' + eh(smallSrc(im)) + '" alt="' + eh(im.alt_text || im.title || '') + '" loading="lazy" draggable="false"></div></div>';
      }).join('');
      box.hidden = false;
    }).catch(function () { });
  loadMoreSimilar();
}

function loadMoreSimilar() {
  if (similarState.loading || !similarState.hasMore || !similarState.imageId) return;
  similarState.loading = true;
  const forId = similarState.imageId;
  const spinner = document.getElementById('similarSpinner');
  if (spinner) spinner.classList.add('show');
  fetch(BASE_URL + '/general_gallery_api?action=similar&id=' + forId + '&offset=' + similarState.offset)
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (similarState.imageId !== forId) return;
      const grid = document.getElementById('similarGrid'), picked = document.getElementById('pickedGrid');
      if (!grid || !picked) return;
      if (!data.success || !data.images || !data.images.length) {
        similarState.hasMore = false;
        const end = document.getElementById('similarEnd');
        if (end && (grid.children.length || picked.children.length)) end.classList.add('show');
        return;
      }
      data.images.forEach(function (im) {
        const box = im.picked ? picked : grid;        // "picked" photographs are not matches, so they get their own heading
        box.appendChild(buildSimilarCard(im));
        box.parentElement.hidden = false;
      });
      similarState.offset = data.next_offset;
      similarState.hasMore = data.has_more;
      if (!similarState.hasMore) { const end = document.getElementById('similarEnd'); if (end) end.classList.add('show'); }
      else setupSimilarSentinel();
    })
    .catch(function () { })
    .finally(function () {
      if (similarState.imageId === forId) similarState.loading = false;
      const sp = document.getElementById('similarSpinner');
      if (sp) sp.classList.remove('show');
    });
}
function buildSimilarCard(im) {
  const el = document.createElement('div');
  el.className = 'pzg-modal-card';
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.dataset.open = im.id;
  el.dataset.imgtId = im.id; el.dataset.imgtVariant = 'thumb'; el.dataset.imgtSurface = 'gallery_similar';
  el.innerHTML = '<div class="pzg-modal-card-img-w"><img src="' + eh(smallSrc(im)) + '" alt="' + eh(im.alt_text || im.title || '') + '" loading="lazy" draggable="false"></div>' +
    (im.full_name ? '<div class="pzg-modal-card-name">' + eh(im.full_name) + '</div>' : '');
  return el;
}
function setupSimilarSentinel() {
  if (similarObserver) return;
  const end = document.getElementById('similarEnd');
  if (!end) return;
  let sentinel = end.parentElement.querySelector('.pzg-modal-sentinel');
  if (!sentinel) { sentinel = document.createElement('div'); sentinel.className = 'pzg-modal-sentinel'; end.before(sentinel); }
  similarObserver = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) loadMoreSimilar(); }, { root: mbody, rootMargin: '300px' });
  similarObserver.observe(sentinel);
}

// Opens a photo from the loaded list, or fetches it first (a "similar" card from another feed, Back to an old entry).
function openModalByImageId(imageId, mode) {
  mode = mode || 'push';
  const index = allImages.findIndex(function (i) { return i.id == imageId; });
  if (index >= 0) { openModalByIndex(index, mode); return; }
  whenDetail(imageId).then(function (d) {
    if (!d) { showToast('Image not found', 'err'); return; }
    allImages.unshift(d);
    openModalByIndex(0, mode);
  });
}
function nextModal() { if (currentModalIndex + 1 < allImages.length) openModalByIndex(currentModalIndex + 1, 'replace'); }
function prevModal() { if (currentModalIndex - 1 >= 0) openModalByIndex(currentModalIndex - 1, 'replace'); }

function copyImageLink(img) {
  const url = imageUrl(img);
  trackAct('copy_link', img.id);
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { showToast('Link copied!', 'ok'); }).catch(function () { fallbackCopy(url); });
  else fallbackCopy(url);
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast('Link copied!', 'ok'); } catch (e) { showToast('Copy failed', 'err'); }
  document.body.removeChild(ta);
}

/* =========================================================================
 * REQUEST-EDIT + REPORT MODALS (members use the session; guests verify with Turnstile)
 * ========================================================================= */
function pzgLoadEditModal(cb) {
  if (window.pzgEditRequest) { cb(); return; }
  var s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/edit_request_modal.js?v=20261217a'; s.onload = cb;
  s.onerror = function () { if (typeof showToast === 'function') showToast('Could not open the edit window. Please try again.', 'err'); };
  document.head.appendChild(s);
}
function openRequestModal(imageId, currentTitle) {
  /* the edit request window (title, categories, tags) comes from its own script, loaded when first needed */
  pzgLoadEditModal(function () { window.pzgEditRequest.open(imageId); });
}
function closeRequestModal() {
  const rm = document.getElementById('requestModal');
  if (rm) rm.classList.remove('open');
  document.body.style.overflow = isModalOpen() ? 'hidden' : '';
}
async function submitEditRequest(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  formData.append('csrf_token', csrfToken);
  try {
    const r = await fetch(BASE_URL + '/request_edit.php', { method: 'POST', body: formData });
    const result = await r.json();
    if (result.success) { showToast('Request submitted!', 'ok'); closeRequestModal(); event.target.reset(); }
    else showToast('Error: ' + result.error, 'err');
  } catch (err) { showToast('Error: ' + err.message, 'err'); }
}

let _reportCurrentImageId = null;
let _reportIsGuest = false;

function openReportModal(imageId, ownerId) {
  if (currentUserId && String(currentUserId) === String(ownerId)) { showToast("You can't report your own image"); return; }
  _reportCurrentImageId = imageId;
  _reportIsGuest = !currentUserId;
  const idField = document.getElementById('report_image_id'), form = document.getElementById('reportForm'),
    gate = document.getElementById('reportGate'), guestFields = document.getElementById('reportGuestFields'),
    tokenField = document.getElementById('reportTurnstileToken');
  if (idField) idField.value = imageId;
  if (form) { form.reset(); form.style.display = 'none'; }
  if (tokenField) tokenField.value = '';
  if (guestFields) guestFields.style.display = _reportIsGuest ? 'block' : 'none';
  if (_reportIsGuest) {
    if (gate) gate.style.display = 'block';
    if (typeof turnstile !== 'undefined') {
      const widget = document.getElementById('reportTurnstile');
      if (widget) { widget.innerHTML = ''; turnstile.render(widget, { sitekey: '0x4AAAAAADg1dCf83RkzHevX', theme: 'light', callback: pzgReportTurnstileDone }); }
    }
  } else {
    if (gate) gate.style.display = 'none';
    if (form) form.style.display = 'block';
  }
  const modalEl = document.getElementById('reportModal');
  if (modalEl) modalEl.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function pzgReportTurnstileDone(token) {
  const tokenField = document.getElementById('reportTurnstileToken'), gate = document.getElementById('reportGate'), form = document.getElementById('reportForm');
  if (tokenField) tokenField.value = token;
  if (gate) gate.style.display = 'none';
  if (form) form.style.display = 'block';
}
function closeReportModal() {
  const modalEl = document.getElementById('reportModal');
  if (modalEl) modalEl.classList.remove('open');
  document.body.style.overflow = isModalOpen() ? 'hidden' : '';
}
function submitReport(event) {
  event.preventDefault();
  const reasonEl = document.querySelector('#reportReasonsGrid input[name="reason"]:checked');
  if (!reasonEl) { showToast('Please select a reason', 'err'); return; }
  if (_reportIsGuest) {
    const nameEl = document.getElementById('reportGuestName'), emailEl = document.getElementById('reportGuestEmail');
    if (!nameEl || !nameEl.value.trim()) { showToast('Please enter your full name', 'err'); return; }
    if (!emailEl || !emailEl.value.trim() || emailEl.value.indexOf('@') === -1) { showToast('Please enter a valid email', 'err'); return; }
  }
  const btn = document.getElementById('reportSubmitBtn');
  if (!btn) return;
  btn.disabled = true;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = 'Submitting...';
  const notesEl = document.getElementById('reportNotes');
  const fd = new FormData();
  fd.append('image_id', _reportCurrentImageId);
  fd.append('reason', reasonEl.value);
  fd.append('notes', notesEl ? notesEl.value : '');
  if (_reportIsGuest) {
    fd.append('guest_name', document.getElementById('reportGuestName').value);
    fd.append('guest_email', document.getElementById('reportGuestEmail').value);
    fd.append('cf-turnstile-response', document.getElementById('reportTurnstileToken').value);
  } else {
    fd.append('csrf_token', csrfToken);
  }
  fetch(BASE_URL + '/report_image', { method: 'POST', body: fd })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      btn.disabled = false; btn.innerHTML = originalHtml;
      if (data.success) { showToast(data.duplicate ? 'You already reported this photo. Our team is looking at it.' : 'Report sent. Thank you.', 'ok'); closeReportModal(); }
      else if (data.error === 'turnstile_failed') showToast('Verification failed, please try again', 'err');
      else if (data.error === 'rate_limited') showToast('Too many reports in a short time. Please try again later.', 'err');
      else if (data.error === 'own_image') showToast("You can't report your own photo", 'err');
      else showToast('Could not submit report (' + (data.error || 'unknown') + ')', 'err');
    })
    .catch(function () { btn.disabled = false; btn.innerHTML = originalHtml; showToast('Network error - please try again', 'err'); });
}

/* =========================================================================
 * INFINITE SCROLL
 * ========================================================================= */
let scrollObs = null;
let scrollSentinel = null;
function recheckSentinel() {
  if (scrollObs && scrollSentinel) { scrollObs.unobserve(scrollSentinel); scrollObs.observe(scrollSentinel); }
}

/* =========================================================================
 * DEEP LINKS: /gallery/CODE or ?code=CODE
 * ========================================================================= */
async function openDeepLink() {
  const imgId = PZ_CONFIG.initialImgId, code = PZ_CONFIG.initialShortCode;
  if (!imgId && !code) return;
  const find = function () { return allImages.findIndex(function (i) { return (imgId && i.id == imgId) || (code && i.short_code === code); }); };
  const idx = find();
  if (idx >= 0) { openModalByIndex(idx, 'root'); return; }
  try {
    const url = code ? BASE_URL + '/general_gallery_api?code=' + encodeURIComponent(code) : BASE_URL + '/general_gallery_api?single_id=' + imgId;
    const data = await (await fetch(url)).json();
    if (data.success && data.images && data.images.length) {
      data.images[0]._t = Date.now();
      detailCache[data.images[0].id] = data.images[0];
      allImages.unshift(data.images[0]);
      openModalByIndex(0, 'root');
      return;
    }
  } catch (e) { /* fall through */ }
  if (code) {                       // words like "portrait" look like short codes but are categories
    await catsReady;
    const cat = canonicalCategory(code);
    if (cat) {
      selectedCategories = [cat];
      history.replaceState({ category: cat }, '', galleryUrl(cat));
      renderCategories();
      fetchImages(true);
      return;
    }
  }
  showToast('Image not found', 'err');
}

/* =========================================================================
 * LAYOUT: grid (default) or honeycomb (phones only). The honeycomb engine is a separate file, loaded on demand;
 * it reads the same allImages list, so filters, search, feeds and infinite loading are shared with the grid.
 * ========================================================================= */
const PZGal = {
  hc: null,
  images: function () { return allImages; },
  hasMore: function () { return hasMore; },
  loading: function () { return isLoading; },
  more: function () { if (!isLoading && hasMore) fetchImages(false); },
  open: function (id) { openModalByImageId(id); },
  modalOpen: function () { return isModalOpen(); },
  feed: function () { return feedMode; }
};
window.PZGal = PZGal;   // top-level const is not a window property
const LAYOUT_KEY = 'pzGalleryLayout';
const HC_URL = 'https://cdn.photozonegraphy.com/js/gallery_honeycomb.js?v=20261218b';
const phoneMQ = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };
let hcLoad = null;
function ensureHoney() {
  if (PZGal.hc) return Promise.resolve(PZGal.hc);
  if (!hcLoad) hcLoad = new Promise(function (ok, bad) {
    const s = document.createElement('script');
    s.src = HC_URL;
    s.onload = function () { PZGal.hc ? ok(PZGal.hc) : bad(); };
    s.onerror = function () { hcLoad = null; bad(); };
    document.head.appendChild(s);
  });
  return hcLoad;
}
function storedLayout() { try { return localStorage.getItem(LAYOUT_KEY) === 'honey' ? 'honey' : 'grid'; } catch (e) { return 'grid'; } }
function paintLayoutButtons(l) {
  document.querySelectorAll('#layToggle [data-lay]').forEach(function (b) {
    const on = b.dataset.lay === l;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function applyLayout(l, save) {
  if (save) { try { localStorage.setItem(LAYOUT_KEY, l); } catch (e) { } }
  if (l === 'honey' && phoneMQ.matches) {
    paintLayoutButtons('honey');
    ensureHoney().then(function (hc) { hc.enable(); }).catch(function () {
      document.documentElement.classList.remove('gx-honey');   // never leave a blank page if the file did not load
      paintLayoutButtons('grid');
      showToast('Could not load the honeycomb view', 'err');
    });
  } else {
    paintLayoutButtons('grid');
    if (PZGal.hc) PZGal.hc.disable(); else document.documentElement.classList.remove('gx-honey');
  }
}

/* =========================================================================
 * START
 * ========================================================================= */
document.addEventListener('DOMContentLoaded', function () {
  const lay = document.getElementById('layToggle');
  if (lay) lay.addEventListener('click', function (e) { const b = e.target.closest('[data-lay]'); if (b) applyLayout(b.dataset.lay, true); });
  if (storedLayout() === 'honey') applyLayout('honey', false);
  else paintLayoutButtons('grid');
  const onPhoneChange = function () { applyLayout(phoneMQ.matches ? storedLayout() : 'grid', false); };
  if (phoneMQ.addEventListener) phoneMQ.addEventListener('change', onPhoneChange); else if (phoneMQ.addListener) phoneMQ.addListener(onPhoneChange);

  const requestModalEl = document.getElementById('requestModal');
  const reportModalEl = document.getElementById('reportModal');

  document.getElementById('mclose').addEventListener('click', closeModal);
  document.getElementById('mImgSide').addEventListener('click', function (e) { if (e.target === this || e.target === gmFrame) closeModal(); });
  document.getElementById('mprev').addEventListener('click', function (e) { e.stopPropagation(); prevModal(); });
  document.getElementById('mnext').addEventListener('click', function (e) { e.stopPropagation(); nextModal(); });
  modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeModal(); });
  mbody.addEventListener('click', onPanelClick);
  mbody.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.open) { e.preventDefault(); onPanelClick(e); }
  });
  if (requestModalEl) requestModalEl.addEventListener('click', function (e) { if (e.target === this) closeRequestModal(); });
  if (reportModalEl) reportModalEl.addEventListener('click', function (e) { if (e.target === this) closeReportModal(); });

  const catBox = document.getElementById('categoriesContainer');
  if (catBox) catBox.addEventListener('click', function (e) { const c = e.target.closest('.chip'); if (c && c.dataset.category) toggleCategory(c.dataset.category); });
  const tagBox = document.getElementById('tagsContainer');
  if (tagBox) tagBox.addEventListener('click', function (e) { const p = e.target.closest('.tpill'); if (p && p.dataset.tag) toggleTagFilter(p.dataset.tag); });
  const afChips = document.getElementById('afChips');
  if (afChips) afChips.addEventListener('click', function (e) { const b = e.target.closest('[data-remove]'); if (b) removeFilter(b.getAttribute('data-remove')); });

  const tagsToggle = document.getElementById('tagsToggle'), tagsPanel = document.getElementById('tagsPanel');
  if (tagsToggle && tagsPanel) tagsToggle.addEventListener('click', function () {
    const open = tagsPanel.hidden;
    tagsPanel.hidden = !open;
    tagsToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (reportModalEl && reportModalEl.classList.contains('open')) { closeReportModal(); return; }
      if (requestModalEl && requestModalEl.classList.contains('open')) { closeRequestModal(); return; }
      if (isModalOpen()) { closeModal(); return; }
    }
    if (!isModalOpen() || /input|textarea|select/i.test((document.activeElement || {}).tagName || '')) return;
    if (e.key === 'ArrowLeft') prevModal();
    if (e.key === 'ArrowRight') nextModal();
  });

  let touchStartX = null;
  const stage = document.getElementById('mImgSide');
  stage.addEventListener('touchstart', function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? nextModal() : prevModal(); }
    touchStartX = null;
  }, { passive: true });

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    let t;
    searchInput.addEventListener('input', function () {
      clearTimeout(t);
      const val = this.value.trim();
      t = setTimeout(function () { searchQuery = val; fetchImages(true); }, 400);
    });
  }
  const tagSearchInput = document.getElementById('tagSearchInput');
  if (tagSearchInput) tagSearchInput.addEventListener('input', function () { tagSearchQuery = this.value; renderTags(); });
  const sortSel = document.getElementById('sortSel');
  if (sortSel) sortSel.addEventListener('change', function () { sortMode = this.value; fetchImages(true); });
  document.querySelectorAll('.feed-tab').forEach(function (tab) { tab.addEventListener('click', function () { setFeedMode(tab.dataset.feed); }); });

  window.addEventListener('popstate', function (e) {
    const st = e.state || {};
    if (st.imgId) openModalByImageId(st.imgId, 'none');
    else if (isModalOpen()) hideModal();
    if ('category' in st) {
      const cat = st.category || '';
      if (cat !== (selectedCategories[0] || '')) {
        selectedCategories = cat ? [cat] : [];
        renderCategories();
        fetchImages(true);
      }
    }
  });

  scrollSentinel = document.createElement('div');
  scrollSentinel.style.height = '60px';
  const galWrap = document.querySelector('.gal-wrap'), spinEl = document.getElementById('spin');
  if (galWrap && spinEl) galWrap.insertBefore(scrollSentinel, spinEl.parentElement);
  scrollObs = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !isLoading && hasMore) {
      const spin = document.getElementById('spin');
      if (spin) spin.classList.add('show');
      fetchImages(false);
    }
  }, { rootMargin: '400px' });
  scrollObs.observe(scrollSentinel);

  boot();
});

async function boot() {
  initMasonryColumnsForced();
  renderCategories();
  renderTags();
  catsReady = fetchTagsAndCategories().then(function () { canonicalizeSelected(); renderCategories(); renderTags(); });
  if (selectedCategories.length) await catsReady;   // a /gallery/portrait link needs the real name BEFORE the first request
  await fetchImages(true);
  if (!heroStatsLoaded) fetchStats();
  openDeepLink();
}
