const currentUserId = PZ_CONFIG.currentUserId;
const csrfToken = PZ_CONFIG.csrfToken;
const BASE_URL = PZ_CONFIG.baseUrl;

let currentPage = 1;
let isLoading = false;
let hasMore = true;
let allImages = [];
let totalImages = 0;
let selectedCategory = PZ_CONFIG.initialCategory || '';
let selectedTags = [];
let tagSearchQuery = '';
let currentModalIndex = 0;
let sortMode = 'newest';
let selectedCategories = [];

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

async function fetchImages(reset) {
  if (reset) {
    currentPage = 1;
    allImages = [];
    hasMore = true;
    var g = document.getElementById('galCols');
    if (g) g.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('div');
      s.className = 'gal-item skeleton vis';
      s.innerHTML = '<div class="gal-img-w" style="aspect-ratio:' + [4 / 3, 2 / 3, 1][i % 3] + '"></div>';
      if (g) g.appendChild(s);
    }
  }
  if (isLoading || !hasMore) return;
  isLoading = true;

  let url = BASE_URL + '/general_gallery_api?page=' + currentPage;
  if (selectedCategories.length) url += '&category=' + encodeURIComponent(selectedCategories.join(','));
  if (selectedTags.length) url += '&tag=' + encodeURIComponent(selectedTags[0]);
  if (sortMode) url += '&sort=' + sortMode;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.success) {
      if (reset) {
        var g2 = document.getElementById('galCols');
        if (g2) g2.innerHTML = '';
        allImages = data.images;
        totalImages = data.total_count;
      } else {
        allImages = allImages.concat(data.images);
      }
      hasMore = data.has_more;
      currentPage++;
      renderGallery(reset ? 0 : allImages.length - data.images.length);
      updateResultCount();
      updateAF();
    }
  } catch (e) {
    showToast('Failed to load images', 'err');
    var g3 = document.getElementById('galCols');
    if (g3) g3.innerHTML = '';
  } finally {
    isLoading = false;
  }
}

async function fetchStats() {
  try {
    const res = await fetch(BASE_URL + '/general_gallery_api?page=1&stats=1');
    const data = await res.json();
    if (!data.success) return;
    var ht = document.getElementById('heroTotal');
    var ha = document.getElementById('heroArtists');
    var hd = document.getElementById('heroToday');
    if (ht) ht.textContent = data.total_count || '0';
    if (ha) ha.textContent = data.total_artists || '—';
    if (hd) hd.textContent = data.today_count || '0';
  } catch (e) { }
}

function renderGallery(startIdx) {
  startIdx = startIdx || 0;
  const g = document.getElementById('galCols');
  if (!g) return;
  if (allImages.length === 0) {
    g.innerHTML = '<div class="empty"><div class="empty-ic"><i class="fas fa-images"></i></div><h3>No photos found</h3><p>Try a different filter or search.</p></div>';
    return;
  }
  for (let i = startIdx; i < allImages.length; i++) {
    appendItem(allImages[i], i);
  }
}

function appendItem(img, idx) {
  const g = document.getElementById('galCols');
  if (!g) return;

  const avatarHtml = img.profile_image
    ? '<img class="gh-ava" src="' + eh(img.profile_image) + '" alt="' + eh(img.full_name) + '" loading="lazy"/>'
    : '<div class="gh-ava-fb"><i class="fas fa-user"></i></div>';

  const ts = img.created_timestamp || img.created_at;

  const item = document.createElement('div');
  item.className = 'gal-item';
  item.dataset.id = img.id;
  item.dataset.idx = idx;
  const cats = Array.isArray(img.categories) ? img.categories : [];
  const firstCat = cats[0] || '';

  // Owner never sees a report action on their own card.
  const canReport = parseInt(img.user_id) !== currentUserId;

  item.innerHTML =
    '<div class="gal-img-w">' +
    '<img class="gal-img" data-src="' + eh(img.image_url) + '"' +
    ' alt="' + eh(img.alt_text || img.title || 'Photo by ' + img.full_name) + '" loading="lazy"/>' +
    '</div>' +
    (firstCat ? '<div class="gh-cat">' + eh(firstCat) + '</div>' : '') +
    '<div class="gh-actions">' +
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

  var copyBtn = item.querySelector('[data-action="copy"]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      copyImageLink(img.id);
    });
  }
  var reportBtn = item.querySelector('[data-action="report"]');
  if (reportBtn) {
    reportBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openReportModal(img.id, parseInt(img.user_id));
    });
  }

  item.addEventListener('click', function () { openModalByImageId(img.id); });
  item.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') openModalByImageId(img.id); });
  item.setAttribute('role', 'button');
  item.setAttribute('tabindex', '0');

  g.appendChild(item);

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
  const delay = Math.min(idx % 12, 11) * 45;
  setTimeout(function () { item.classList.add('vis'); }, delay);
}

function updateResultCount() {
  const rt = document.getElementById('resTxt');
  if (!rt) return;
  const catNote = selectedCategory ? ' in <strong>' + eh(selectedCategory) + '</strong>' : '';
  rt.innerHTML = 'Showing <strong>' + allImages.length + '</strong> of <strong>' + totalImages + '</strong> photos' + catNote;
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
      selectedCategory = selectedCategories[0] || '';
      history.pushState({ category: selectedCategory }, '', galleryUrl(selectedCategory));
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

  const af = document.getElementById('afBar');
  const ch = document.getElementById('afChips');
  if (!chips.length) { if (af) af.classList.remove('show'); return; }
  if (af) af.classList.add('show');
  if (ch) {
    ch.innerHTML = chips.map(function (c) {
      return '<span class="af-chip">' + eh(c.l) +
        '<button onclick="removeFilter(\'' + c.k + '\')" aria-label="Remove filter">' +
        '<i class="fas fa-times"></i>' +
        '</button>' +
        '</span>';
    }).join('');
  }
}

function removeFilter(key) {
  if (key.startsWith('cat:')) {
    const cat = key.slice(4);
    selectedCategories = selectedCategories.filter(function (c) { return c !== cat; });
    selectedCategory = selectedCategories[0] || '';
    history.pushState({ category: selectedCategory }, '', galleryUrl(selectedCategory));
    renderCategories();
  } else if (key.startsWith('tag:')) {
    selectedTags = selectedTags.filter(function (t) { return t !== key.slice(4); });
    renderTags();
  }
  fetchImages(true);
}

function clearAllFilters() {
  selectedCategory = '';
  selectedCategories = [];
  selectedTags = [];
  tagSearchQuery = '';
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

const modal = document.getElementById('modal');
const mImg = document.getElementById('mImg');
const mbody = document.getElementById('mbody');

function openModalByIndex(index) {
  if (index < 0 || index >= allImages.length) return;
  const img = allImages[index];
  if (!img) return;
  currentModalIndex = index;

  fetch(BASE_URL + '/general_gallery_api?action=view&id=' + img.id, { method: 'POST' }).catch(function () { });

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
    ? '<div class="m-pills">' + cats.map(function (c) {
      return '<span class="m-cat-pill" data-cat="' + eh(c) + '">' + eh(c) + '</span>';
    }).join('') + '</div>'
    : '';
  const tagHtml = tags.length
    ? '<div class="m-pills">' + tags.slice(0, 8).map(function (t) {
      return '<span class="m-tag-pill">#' + eh(t) + '</span>';
    }).join('') + '</div>'
    : '';
  const cameraHtml = (img.camera_model || img.lens_model)
    ? '<div class="m-camera">' +
    (img.camera_model ? '<span class="m-camera-item"><i class="fas fa-camera"></i>' + eh(img.camera_model) + '</span>' : '') +
    (img.lens_model ? '<span class="m-camera-item"><i class="fas fa-circle-notch"></i>' + eh(img.lens_model) + '</span>' : '') +
    '</div>'
    : '';

  const isOwner = (currentUserId === parseInt(img.user_id));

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
      '<i class="fas fa-arrow-right m-phot-arrow"></i>' +
      '</a>' +
      '<div class="m-time">' +
      '<i class="fas fa-clock"></i>' +
      getTimeAgo(ts) +
      '<span style="opacity:.45;font-size:.65rem" title="' + getFullDateTime(ts) + '">· ' + getFullDateTime(ts) + '</span>' +
      '</div>' +
      catHtml +
      tagHtml +
      cameraHtml +
      '<div class="m-visuals-toggle" id="mVisualsToggle" style="display:none;">' +
      '<button type="button" class="m-visuals-btn" onclick="toggleVisuals()">' +
      '<i class="fas fa-chevron-down" id="mVisualsChevron"></i>&nbsp; Read more about this photo' +
      '</button>' +
      '<div class="m-visuals-body" id="mVisualsBody" style="display:none;"></div>' +
      '</div>' +
      '<div class="m-counter">' +
      'Photo ' + (currentModalIndex + 1) + ' of ' + allImages.length +
      (isOwner ? '&nbsp;·&nbsp;<span style="color:var(--gold);font-weight:600;">Your photo</span>' : '') +
      '</div>';
  }

  // Fetch Visuals lazily, only now that this specific image's modal
  // is actually open — never bundled into the listing fetch. Fails
  // silently (toggle just stays hidden) if the image has no Visuals
  // yet, e.g. still sitting in the admin Visuals queue.
  fetchVisualsForModal(img.id);

    mbody.querySelectorAll('.m-cat-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        const cat = pill.dataset.cat;
        closeModal();
        selectedCategory = cat;
        history.pushState({ category: cat }, '', galleryUrl(cat));
        renderCategories();
        fetchImages(true);
      });
    });
  }

  var shareBtn = document.getElementById('shareBtn');
  var reportBtnModal = document.getElementById('reportBtn');
  var mprev = document.getElementById('mprev');
  var mnext = document.getElementById('mnext');
  if (shareBtn) shareBtn.onclick = function () { copyImageLink(img.id); };
  if (reportBtnModal) {
    // Owner never sees the report action on their own image, even when
    // logged out this stays visible (isOwner is false when currentUserId
    // is null), so the click still routes through the "please login" state.
    reportBtnModal.style.display = isOwner ? 'none' : 'inline-flex';
    reportBtnModal.onclick = function () { openReportModal(img.id, parseInt(img.user_id)); };
  }
  if (mprev) mprev.style.opacity = currentModalIndex <= 0 ? '.3' : '1';
  if (mnext) mnext.style.opacity = currentModalIndex >= allImages.length - 1 ? '.3' : '1';
}

let _visualsCache = {}; // imageId -> text, avoids re-fetching if the same photo's modal is closed/reopened in one session

async function fetchVisualsForModal(imageId) {
  const toggleEl = document.getElementById('mVisualsToggle');
  const bodyEl = document.getElementById('mVisualsBody');
  if (!toggleEl || !bodyEl) return;

  if (_visualsCache[imageId] !== undefined) {
    if (_visualsCache[imageId]) {
      bodyEl.textContent = _visualsCache[imageId];
      toggleEl.style.display = 'block';
    } else {
      toggleEl.style.display = 'none';
    }
    return;
  }

  try {
    const res = await fetch(BASE_URL + '/general_gallery_api?action=get_visuals&id=' + imageId);
    const data = await res.json();
    if (data.success && data.has_visuals && data.visuals) {
      _visualsCache[imageId] = data.visuals;
      bodyEl.textContent = data.visuals;
      toggleEl.style.display = 'block';
    } else {
      _visualsCache[imageId] = null;
      toggleEl.style.display = 'none';
    }
  } catch (e) {
    // Fail silent — Visuals is an enhancement, not core functionality;
    // never show an error state for a missing "read more" section.
    toggleEl.style.display = 'none';
  }
}

function toggleVisuals() {
  const bodyEl = document.getElementById('mVisualsBody');
  const chevron = document.getElementById('mVisualsChevron');
  const isOpen = bodyEl.style.display !== 'none';
  bodyEl.style.display = isOpen ? 'none' : 'block';
  chevron.className = isOpen ? 'fas fa-chevron-down' : 'fas fa-chevron-up';
}

function openModalByImageId(imageId) {
  const index = allImages.findIndex(function (i) { return i.id == imageId; });
  if (index >= 0) openModalByIndex(index);
}

function nextModal() { if (currentModalIndex + 1 < allImages.length) openModalByIndex(currentModalIndex + 1); }
function prevModal() { if (currentModalIndex - 1 >= 0) openModalByIndex(currentModalIndex - 1); }

function closeModal() {
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
  history.pushState({ category: selectedCategory }, '', galleryUrl(selectedCategory));
}

function generateFilename(img) {
  const parts = [];
  if (img.full_name) parts.push(img.full_name.replace(/[^a-z0-9]+/gi, '_').toLowerCase());
  if (img.country) parts.push(img.country.replace(/[^a-z0-9]+/gi, '_').toLowerCase());
  if (img.title) parts.push(img.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase());
  if (!parts.length) parts.push('photo');
  parts.push(img.id);
  return parts.join('_') + '.jpg';
}

function copyImageLink(id) {
  const img = allImages.find(function (i) { return i.id == id; });
  if (!img) return;
  const url = imageUrl(img);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(function () {
      showToast('Link copied!', 'ok');
    }).catch(function () {
      fallbackCopy(url);
    });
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
  try {
    document.execCommand('copy');
    showToast('Link copied!', 'ok');
  } catch (e) {
    showToast('Copy failed', 'err');
  }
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
    if (result.success) {
      showToast('Request submitted!', 'ok');
      closeRequestModal();
      event.target.reset();
    } else {
      showToast('Error: ' + result.error, 'err');
    }
  } catch (err) {
    showToast('Error: ' + err.message, 'err');
  }
}

/* ═══════════════════════════════════════════════════════════════════
 * REPORT IMAGE FEATURE
 * ═══════════════════════════════════════════════════════════════════ */

var _reportCurrentImageId = null;
var _reportCurrentOwnerId = null;

function openReportModal(imageId, ownerId) {
  _reportCurrentImageId = imageId;
  _reportCurrentOwnerId = ownerId;

  ['reportStateLoggedOut', 'reportStateOwnImage', 'reportStateAlready', 'reportStateForm']
    .forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

  var modalEl = document.getElementById('reportModal');
  if (modalEl) modalEl.classList.add('open');
  document.body.style.overflow = 'hidden';

  // 1) Not logged in
  if (!currentUserId) {
    var loggedOutEl = document.getElementById('reportStateLoggedOut');
    if (loggedOutEl) loggedOutEl.style.display = 'block';
    return;
  }

  // 2) Own image — shouldn't normally reach here since the button is
  // hidden for owners, but guard anyway in case of stale data.
  if (String(currentUserId) === String(ownerId)) {
    var ownEl = document.getElementById('reportStateOwnImage');
    if (ownEl) ownEl.style.display = 'block';
    return;
  }

  // 3) Ready to report — reset the form fresh each time it opens
  var idField = document.getElementById('report_image_id');
  var form = document.getElementById('reportForm');
  var countEl = document.getElementById('reportCharCount');
  if (idField) idField.value = imageId;
  if (form) form.reset();
  if (countEl) countEl.textContent = '0';
  var formStateEl = document.getElementById('reportStateForm');
  if (formStateEl) formStateEl.style.display = 'block';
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
  fd.append('csrf_token', csrfToken);

  fetch(BASE_URL + '/report_action', { method: 'POST', body: fd })
    .then(function (res) {
      return res.json().then(function (data) { return { status: res.status, data: data }; });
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
        var formEl = document.getElementById('reportStateForm');
        var alreadyEl = document.getElementById('reportStateAlready');
        if (formEl) formEl.style.display = 'none';
        if (alreadyEl) alreadyEl.style.display = 'block';
        return;
      }
      if (result.data.error === 'login_required') {
        var formEl2 = document.getElementById('reportStateForm');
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
  var mprev = document.getElementById('mprev');
  var mnext = document.getElementById('mnext');
  var requestModal = document.getElementById('requestModal');
  var reportModalEl = document.getElementById('reportModal');
  var reportCloseBtns = document.querySelectorAll('.report-modal-close');
  var reportNotesEl = document.getElementById('reportNotes');
  var reportCharCountEl = document.getElementById('reportCharCount');

  if (mclose) mclose.addEventListener('click', closeModal);
  if (mImgSide) {
    mImgSide.addEventListener('click', function (e) {
      if (e.target === this) closeModal();
    });
  }
  if (mprev) mprev.addEventListener('click', function (e) { e.stopPropagation(); prevModal(); });
  if (mnext) mnext.addEventListener('click', function (e) { e.stopPropagation(); nextModal(); });
  if (requestModal) {
    requestModal.addEventListener('click', function (e) {
      if (e.target === this) closeRequestModal();
    });
  }
  if (reportModalEl) {
    reportModalEl.addEventListener('click', function (e) {
      if (e.target === this) closeReportModal();
    });
  }
  reportCloseBtns.forEach(function (btn) {
    btn.addEventListener('click', closeReportModal);
  });
  if (reportNotesEl && reportCharCountEl) {
    reportNotesEl.addEventListener('input', function () {
      reportCharCountEl.textContent = this.value.length;
    });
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
    mImgSide.addEventListener('touchstart', function (e) {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    mImgSide.addEventListener('touchend', function (e) {
      if (touchStartX === null) return;
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) { diff > 0 ? nextModal() : prevModal(); }
      touchStartX = null;
    }, { passive: true });
  }

  var searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      if (this.value.trim()) showToast('Search coming soon');
    });
  }

  var tagSearchInput = document.getElementById('tagSearchInput');
  if (tagSearchInput) {
    tagSearchInput.addEventListener('input', function () {
      tagSearchQuery = this.value;
      renderTags();
    });
  }

  var sortSel = document.getElementById('sortSel');
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      sortMode = this.value;
      fetchImages(true);
    });
  }

  window.addEventListener('popstate', function (e) {
    const state = e.state || {};
    if (state.imgId) {
      openModalByImageId(state.imgId);
    } else if (modal && modal.classList.contains('open')) {
      closeModal();
    }
    if ('category' in state && state.category !== selectedCategory) {
      selectedCategory = state.category || '';
      renderCategories();
      fetchImages(true);
    }
  });

  const sentinel = document.createElement('div');
  sentinel.style.height = '60px';
  var galWrap = document.querySelector('.gal-wrap');
  if (galWrap) galWrap.appendChild(sentinel);

  const scrollObs = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !isLoading && hasMore) fetchImages(false);
  }, { rootMargin: '300px' });
  scrollObs.observe(sentinel);
});
