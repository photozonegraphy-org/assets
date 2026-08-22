/* ==========================================================================
   PhotoZone Graphy — Apply page logic
   Depends on window.PZG_APPLY_CONFIG (inlined by apply.php) for:
     WORKER, MAX_IMG, MAX_PDF, MAX_TOTAL, GENRES, ROLE_LABELS, GEO_COUNTRY
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.PZG_APPLY_CONFIG || {};
  const WORKER   = CFG.worker || '';
  const MAX_IMG  = CFG.maxImg || 15 * 1024 * 1024;
  const MAX_PDF  = CFG.maxPdf || 15 * 1024 * 1024;
  const MAX_TOTAL = CFG.maxTotal || 30 * 1024 * 1024;
  const ALL_GENRES = CFG.genres || [];
  const ROLE_LABELS = CFG.roleLabels || {};
  const GEO_COUNTRY = CFG.geoCountry || 'unknown';
  const DEFAULT_GENRE_COUNT = 5;

  function showToast(msg, dur, type) {
    dur = dur || 2800; type = type || '';
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove('show'), dur);
  }

  /* Reveal-on-scroll (shared with tools pages) */
  const rObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); }
  }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
  document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));

  /* Collapsible side card (ID card panel on mobile) */
  window.toggleSideCard = (header) => { header.parentElement.classList.toggle('open'); };

  /* ────────────────────────────────────────────────────────────
     ROLE SELECTOR
     ──────────────────────────────────────────────────────────── */
  (function () {
    const btn = document.getElementById('roleSelectBtn');
    const panel = document.getElementById('rolePanel');
    const label = document.getElementById('roleSelectLabel');
    const hidden = document.getElementById('roleHiddenInput');
    const wrap = document.querySelector('.role-select-wrap');
    if (!btn || !panel) return;

    function closePanel() {
      panel.classList.remove('open');
      wrap.classList.remove('panel-open');
      btn.setAttribute('aria-expanded', 'false');
    }
    function openPanel() {
      panel.classList.add('open');
      wrap.classList.add('panel-open');
      btn.setAttribute('aria-expanded', 'true');
    }
    btn.addEventListener('click', () => {
      panel.classList.contains('open') ? closePanel() : openPanel();
    });
    panel.querySelectorAll('.role-opt-row').forEach(row => {
      row.addEventListener('click', () => {
        const val = row.dataset.value, lab = row.dataset.label;
        hidden.value = val;
        label.textContent = lab;
        label.classList.remove('placeholder');
        panel.querySelectorAll('.role-opt-row').forEach(r => {
          r.classList.remove('sel');
          r.querySelector('input').checked = false;
        });
        row.classList.add('sel');
        row.querySelector('input').checked = true;
        btn.classList.remove('err');
        closePanel();
        updateIdCard();
      });
    });
    document.addEventListener('click', e => {
      if (!btn.contains(e.target) && !panel.contains(e.target)) closePanel();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  })();

  /* ────────────────────────────────────────────────────────────
     GENRE SELECTOR
     ──────────────────────────────────────────────────────────── */
  (function () {
    const searchInput = document.getElementById('genreSearch');
    const resultsBox  = document.getElementById('genreResults');
    const selectedRow = document.getElementById('genreSelectedRow');
    const hiddenHolder = document.getElementById('genreHiddenInputs');
    if (!searchInput) return;
    const selected = new Set();

    function renderHidden() {
      hiddenHolder.innerHTML = '';
      selected.forEach(g => {
        const inp = document.createElement('input');
        inp.type = 'hidden'; inp.name = 'photography_genres[]'; inp.value = g;
        hiddenHolder.appendChild(inp);
      });
    }
    function escT(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
    function renderSelected() {
      selectedRow.innerHTML = '';
      selected.forEach(g => {
        const tag = document.createElement('span');
        tag.className = 'gtag';
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', 'Remove ' + g);
        removeBtn.textContent = '\u00d7';
        removeBtn.addEventListener('click', () => {
          selected.delete(g);
          renderSelected(); renderHidden(); renderResults(searchInput.value);
        });
        tag.textContent = g;
        tag.appendChild(removeBtn);
        selectedRow.appendChild(tag);
      });
      renderHidden();
    }
    function renderResults(query) {
      resultsBox.innerHTML = '';
      const q = (query || '').trim().toLowerCase();
      let list;
      if (q) {
        list = ALL_GENRES.filter(g => g.toLowerCase().includes(q) && !selected.has(g)).slice(0, 30);
      } else {
        list = ALL_GENRES.filter(g => !selected.has(g)).slice(0, DEFAULT_GENRE_COUNT);
      }
      list.forEach(g => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'gchip-btn'; b.textContent = g;
        b.addEventListener('click', () => {
          selected.add(g);
          searchInput.value = '';
          renderSelected(); renderResults('');
        });
        resultsBox.appendChild(b);
      });
    }
    searchInput.addEventListener('input', () => renderResults(searchInput.value));
    renderResults('');
  })();

  /* ────────────────────────────────────────────────────────────
     UPLOAD SYSTEM
     ──────────────────────────────────────────────────────────── */
  let applicantFolder = null;
  function slugify(s) {
    return (s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'applicant';
  }
  function buildApplicantFolder() {
    if (applicantFolder) return applicantFolder;
    const nameEl = document.getElementById('full_name');
    const name = slugify(nameEl ? nameEl.value : '');
    const country = slugify(GEO_COUNTRY);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
    const rand = Math.random().toString(36).substring(2, 8);
    applicantFolder = 'application-form/' + name + '_' + country + '_' + stamp + '_' + rand + '/';
    return applicantFolder;
  }
  function hasFullName() {
    const el = document.getElementById('full_name');
    return !!(el && el.value.trim().length > 0);
  }

  const store = { images: [], pdfs: [], folder: null };
  let imgBytes = 0, pdfBytes = 0;
  const imgMeta = new Map();
  const pdfMeta = new Map();
  // Track any locally-created object URLs so we can revoke them and avoid leaks
  const localBlobUrls = new Set();
  function trackBlobUrl(url) { localBlobUrls.add(url); return url; }
  function revokeBlobUrl(url) {
    if (localBlobUrls.has(url)) { URL.revokeObjectURL(url); localBlobUrls.delete(url); }
  }

  function fmt(b) {
    if (!b) return '0 B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }

  function updateQuota(type) {
    const used  = type === 'images' ? imgBytes : pdfBytes;
    const limit = type === 'images' ? MAX_IMG : MAX_PDF;
    const pct   = Math.min(100, used / limit * 100);
    const bar   = document.getElementById(type === 'images' ? 'imgQuotaBar' : 'pdfQuotaBar');
    const txt   = document.getElementById(type === 'images' ? 'imgQuotaTxt' : 'pdfQuotaTxt');
    const limitMb = Math.round(limit / 1048576);
    bar.style.width = pct + '%';
    bar.className   = 'quota-bar' + (pct >= 100 ? ' full' : pct >= 75 ? ' warn' : '');
    txt.textContent = fmt(used) + ' / ' + limitMb + ' MB used';
    syncTotals();
  }

  // BUGFIX: the combined 30MB total cap (MAX_TOTAL) was received from PHP but
  // never actually enforced client-side — only enforced too late, on server
  // submit. Now checked live and surfaced in the UI.
  function syncTotals() {
    store.folder = applicantFolder;
    const total = imgBytes + pdfBytes;
    document.getElementById('totalBytesInput').value = total;
    document.getElementById('uploadedUrlsInput').value = JSON.stringify(store);
    const totalNotice = document.getElementById('totalQuotaNotice');
    if (totalNotice) {
      if (total > MAX_TOTAL) {
        totalNotice.style.display = 'flex';
        totalNotice.textContent = 'Combined upload size exceeds 30 MB — please remove a file before submitting.';
      } else {
        totalNotice.style.display = 'none';
      }
    }
  }

  function setStatus(id, type, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'upload-status' + (type ? ' ' + type : '');
    el.textContent = msg;
    el.style.display = msg ? 'block' : 'none';
  }
  function setProgress(prefix, show, pct, txt) {
    const wrap = document.getElementById(prefix + 'ProgWrap');
    const bar  = document.getElementById(prefix + 'ProgBar');
    const ptxt = document.getElementById(prefix + 'ProgTxt');
    if (show) { wrap.style.display = 'block'; bar.style.width = pct + '%'; ptxt.textContent = txt; }
    else { wrap.style.display = 'none'; }
  }
  function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  function closeAllMenus() {
    document.querySelectorAll('.actions-menu').forEach(m => m.classList.remove('open'));
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.actions-dropdown')) closeAllMenus();
  });

  /* ─── Image file item (event delegation — no inline onclick/string interpolation,
         which previously broke on filenames containing quotes / special chars) ─── */
  function addImageItem(url, name, bytes) {
    const list = document.getElementById('imgFileList');
    const div = document.createElement('div');
    div.className = 'file-item';
    div.dataset.url = url;
    const isProfile = store.images.length > 0 && store.images[0] === url;

    const preview = document.createElement('img');
    preview.className = 'file-item-preview'; preview.src = url; preview.alt = '';
    preview.loading = 'lazy'; preview.width = 38; preview.height = 38;

    const info = document.createElement('div');
    info.className = 'file-item-info';
    const nameEl = document.createElement('div');
    nameEl.className = 'file-item-name';
    nameEl.textContent = name;
    if (isProfile) {
      const tag = document.createElement('span');
      tag.className = 'pp-tag'; tag.textContent = ' (Profile picture)';
      nameEl.appendChild(tag);
    }
    const sizeEl = document.createElement('div');
    sizeEl.className = 'file-item-size'; sizeEl.textContent = fmt(bytes);
    info.appendChild(nameEl); info.appendChild(sizeEl);

    div.appendChild(preview);
    div.appendChild(info);

    if (isProfile) {
      const badge = document.createElement('span');
      badge.className = 'file-item-ppbadge';
      badge.title = 'Current profile picture';
      badge.innerHTML = '&#9733;';
      div.appendChild(badge);
    }

    const dropdown = document.createElement('div');
    dropdown.className = 'actions-dropdown';
    dropdown.innerHTML =
      '<button type="button" class="actions-btn" title="Actions" aria-label="Image actions">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>' +
      '</button>' +
      '<div class="actions-menu">' +
      '<button type="button" class="menu-item" data-act="view">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' +
      'View Full Image</button>' +
      (!isProfile ? '<button type="button" class="menu-item" data-act="setpp">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
      'Set as Profile Picture</button><div class="menu-divider"></div>' : '') +
      '<button type="button" class="menu-item danger" data-act="remove">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>' +
      'Remove</button>' +
      '</div>';

    dropdown.querySelector('.actions-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = dropdown.querySelector('.actions-menu');
      const isOpen = menu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) menu.classList.add('open');
    });
    dropdown.querySelector('[data-act="view"]').addEventListener('click', (e) => {
      e.stopPropagation(); closeAllMenus(); openImageModal(url);
    });
    const setppBtn = dropdown.querySelector('[data-act="setpp"]');
    if (setppBtn) setppBtn.addEventListener('click', (e) => {
      e.stopPropagation(); closeAllMenus(); setAsProfilePic(url);
    });
    dropdown.querySelector('[data-act="remove"]').addEventListener('click', (e) => {
      e.stopPropagation(); closeAllMenus(); removeImageItem(url);
    });

    div.appendChild(dropdown);
    div.addEventListener('click', (e) => {
      if (e.target.closest('.actions-dropdown')) return;
      openImageModal(url);
    });
    list.appendChild(div);
  }

  function setAsProfilePic(url) {
    store.images = store.images.filter(u => u !== url);
    store.images.unshift(url);
    refreshImageList();
    setIdCardPhoto(url);
    setStatus('imgStatus', 'ok', 'Profile picture updated!');
    setTimeout(() => setStatus('imgStatus', '', ''), 3000);
  }

  function removeImageItem(url) {
    const meta = imgMeta.get(url);
    const bytes = meta ? meta.bytes : 0;
    store.images = store.images.filter(u => u !== url);
    imgMeta.delete(url);
    imgBytes = Math.max(0, imgBytes - bytes);
    updateQuota('images');
    refreshImageList();
    // BUGFIX: previously the local preview blob used for the ID card before
    // upload completed was never revoked (memory leak) and could keep
    // displaying a "ghost" photo even after removal / a failed upload.
    revokeBlobUrl(url);
    setIdCardPhoto(store.images[0] || null);
  }

  function refreshImageList() {
    const list = document.getElementById('imgFileList');
    list.innerHTML = '';
    store.images.forEach(url => {
      const meta = imgMeta.get(url);
      if (meta) addImageItem(url, meta.name, meta.bytes);
    });
  }

  /* ─── PDF file item ─── */
  function addPdfItem(url, name, bytes) {
    const list = document.getElementById('pdfFileList');
    const div = document.createElement('div');
    div.className = 'pdf-link-item';
    div.dataset.url = url;

    const ic = document.createElement('span');
    ic.className = 'pdf-ic';
    ic.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'pdf-name'; nameSpan.textContent = name;

    const sizeSpan = document.createElement('span');
    sizeSpan.className = 'pdf-size'; sizeSpan.textContent = fmt(bytes);

    const dropdown = document.createElement('div');
    dropdown.className = 'actions-dropdown';
    dropdown.innerHTML =
      '<button type="button" class="actions-btn" title="Actions" aria-label="PDF actions">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>' +
      '</button>' +
      '<div class="actions-menu">' +
      '<button type="button" class="menu-item" data-act="view">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' +
      'View PDF</button><div class="menu-divider"></div>' +
      '<button type="button" class="menu-item danger" data-act="remove">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>' +
      'Remove</button></div>';

    dropdown.querySelector('.actions-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = dropdown.querySelector('.actions-menu');
      const isOpen = menu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) menu.classList.add('open');
    });
    dropdown.querySelector('[data-act="view"]').addEventListener('click', (e) => {
      e.stopPropagation(); closeAllMenus();
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    dropdown.querySelector('[data-act="remove"]').addEventListener('click', (e) => {
      e.stopPropagation(); closeAllMenus(); removePdfItem(url);
    });

    div.appendChild(ic); div.appendChild(nameSpan); div.appendChild(sizeSpan); div.appendChild(dropdown);
    list.appendChild(div);
  }

  function removePdfItem(url) {
    const meta = pdfMeta.get(url);
    const bytes = meta ? meta.bytes : 0;
    store.pdfs = store.pdfs.filter(u => u !== url);
    pdfMeta.delete(url);
    pdfBytes = Math.max(0, pdfBytes - bytes);
    updateQuota('pdfs');
    refreshPdfList();
  }
  function refreshPdfList() {
    const list = document.getElementById('pdfFileList');
    list.innerHTML = '';
    store.pdfs.forEach(url => {
      const meta = pdfMeta.get(url);
      if (meta) addPdfItem(url, meta.name, meta.bytes);
    });
  }

  /* ─── Image compression (client-side, to WebP) ─── */
  function compressImage(file, maxBytes, cb) {
    const orig = file.size;
    if (orig <= maxBytes && file.type === 'image/webp') { cb(file, orig); return; }
    const img = new Image();
    const ou = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(ou);
      let W = img.naturalWidth, H = img.naturalHeight;
      const MD = 2800;
      if (W > MD || H > MD) {
        const r = Math.min(MD / W, MD / H);
        W = Math.round(W * r); H = Math.round(H * r);
      }
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(img, 0, 0, W, H);

      let lo = 0.5, hi = 0.92, bestBlob = null;
      let iterations = 0;
      const maxIter = 6;
      function tryQuality(q, done) {
        cv.toBlob(blob => { if (!blob) { done(null, null); return; } done(blob, q); }, 'image/webp', q);
      }
      function search() {
        if (iterations >= maxIter) {
          if (bestBlob) cb(bestBlob, orig);
          else cv.toBlob(b => cb(b || file, orig), 'image/webp', 0.85);
          return;
        }
        const mid = (lo + hi) / 2;
        tryQuality(mid, (blob) => {
          iterations++;
          if (blob && blob.size <= maxBytes) { bestBlob = blob; lo = mid; }
          else { hi = mid; }
          search();
        });
      }
      search();
    };
    img.onerror = () => { URL.revokeObjectURL(ou); cb(file, orig); };
    img.src = ou;
  }

  /* ─── Upload to R2 ─── */
  function uploadToR2(blob, filename, subfolder, onProgress, onDone) {
    const folder = buildApplicantFolder();
    const isPdfBlob = blob.type === 'application/pdf';
    const ext = isPdfBlob ? 'pdf' : 'webp';
    const base = filename.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 50) || 'file';
    const rand = Math.random().toString(36).substring(2, 8);
    const key = folder + subfolder + '/' + base + '_' + Math.floor(Date.now() / 1000) + '_' + rand + '.' + ext;

    const fd = new FormData();
    fd.append('file', blob, key.split('/').pop());
    fd.append('type', 'gallery');
    fd.append('key', key);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', WORKER, true);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onload = () => {
      if (xhr.status === 200) {
        try {
          const res = JSON.parse(xhr.responseText);
          if (res.url) { onDone(null, res.url, blob.size); return; }
        } catch (_) { /* fall through to error */ }
      }
      let em = '';
      try { em = JSON.parse(xhr.responseText).error; } catch (_) { em = xhr.statusText; }
      onDone('Upload failed: HTTP ' + xhr.status + (em ? ' \u2014 ' + em : ''), null, 0);
    };
    xhr.onerror = () => onDone('Network error', null, 0);
    xhr.send(fd);
  }

  function checkNameGate() {
    if (hasFullName()) {
      document.getElementById('uploadGateNotice').style.display = 'none';
      return true;
    }
    const notice = document.getElementById('uploadGateNotice');
    notice.style.display = 'flex';
    const nameEl = document.getElementById('full_name');
    nameEl.focus();
    nameEl.classList.add('err');
    return false;
  }

  /* ─── Image upload queue ─── */
  const imgQueue = [];
  let imgUploading = false;
  function processImgQueue() {
    if (imgUploading || imgQueue.length === 0) return;
    imgUploading = true;
    const item = imgQueue.shift();
    uploadSingleImage(item.file, item.isFirst);
  }
  function uploadSingleImage(file, isFirst) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus('imgStatus', 'err', 'Only JPG, PNG, WebP images are accepted.');
      imgUploading = false; processImgQueue(); return;
    }
    if (imgBytes + file.size > MAX_IMG) {
      setStatus('imgStatus', 'err', 'Image limit reached (' + Math.round(MAX_IMG / 1048576) + ' MB). Remove a file first.');
      imgUploading = false; processImgQueue(); return;
    }
    setStatus('imgStatus', 'info', 'Preparing ' + file.name + '\u2026');

    let localPreviewUrl = null;
    if (isFirst && store.images.length === 0) {
      localPreviewUrl = trackBlobUrl(URL.createObjectURL(file));
      setIdCardPhoto(localPreviewUrl);
    }

    compressImage(file, 900 * 1024, (blob) => {
      setStatus('imgStatus', 'info', 'Uploading ' + file.name + '\u2026');
      uploadToR2(blob, file.name, 'images',
        pct => setProgress('img', true, pct, 'Uploading ' + pct + '%'),
        (err, url, bytes) => {
          setProgress('img', false, 0, '');
          imgUploading = false;
          // Clean up the temporary local preview blob now that the real
          // upload has resolved (success or failure) — avoids the memory
          // leak and the "ghost photo after failed upload" bug.
          if (localPreviewUrl) revokeBlobUrl(localPreviewUrl);
          if (err) {
            setStatus('imgStatus', 'err', err);
            if (localPreviewUrl) setIdCardPhoto(store.images[0] || null);
            processImgQueue();
            return;
          }
          const wasFirst = store.images.length === 0;
          store.images.push(url);
          imgMeta.set(url, { name: file.name, bytes: bytes });
          imgBytes += bytes;
          updateQuota('images');
          addImageItem(url, file.name, bytes);
          if (wasFirst || isFirst) setIdCardPhoto(url);
          setStatus('imgStatus', 'ok', 'Uploaded: ' + file.name);
          setTimeout(() => setStatus('imgStatus', '', ''), 3000);
          processImgQueue();
        }
      );
    });
  }
  function handleImages(files) {
    if (!checkNameGate()) return;
    let isFirst = store.images.length === 0;
    Array.from(files).forEach(file => {
      imgQueue.push({ file: file, isFirst: isFirst });
      if (isFirst) isFirst = false;
    });
    processImgQueue();
  }

  const imgZone = document.getElementById('imgZone');
  const imgInput = document.getElementById('imgInput');
  if (imgZone && imgInput) {
    imgZone.addEventListener('dragover', e => { e.preventDefault(); imgZone.classList.add('over'); });
    imgZone.addEventListener('dragleave', () => imgZone.classList.remove('over'));
    imgZone.addEventListener('drop', e => { e.preventDefault(); imgZone.classList.remove('over'); handleImages(e.dataTransfer.files); });
    imgInput.addEventListener('change', function () { handleImages(this.files); this.value = ''; });
    imgZone.addEventListener('click', (e) => { if (!hasFullName()) { e.preventDefault(); checkNameGate(); } });
    updateQuota('images');
  }

  /* ─── PDF upload queue ─── */
  const pdfQueue = [];
  let pdfUploading = false;
  function processPdfQueue() {
    if (pdfUploading || pdfQueue.length === 0) return;
    pdfUploading = true;
    const item = pdfQueue.shift();
    uploadSinglePdf(item.file);
  }
  function uploadSinglePdf(file) {
    if (file.type !== 'application/pdf') {
      setStatus('pdfStatus', 'err', 'Only PDF files are accepted here.');
      pdfUploading = false; processPdfQueue(); return;
    }
    if (pdfBytes + file.size > MAX_PDF) {
      setStatus('pdfStatus', 'err', 'PDF limit reached (' + Math.round(MAX_PDF / 1048576) + ' MB). Remove a file first.');
      pdfUploading = false; processPdfQueue(); return;
    }
    setStatus('pdfStatus', 'info', 'Uploading ' + file.name + '\u2026');
    uploadToR2(file, file.name, 'pdfs',
      pct => setProgress('pdf', true, pct, 'Uploading ' + pct + '%'),
      (err, url, bytes) => {
        setProgress('pdf', false, 0, '');
        pdfUploading = false;
        if (err) { setStatus('pdfStatus', 'err', err); processPdfQueue(); return; }
        store.pdfs.push(url);
        pdfMeta.set(url, { name: file.name, bytes: bytes });
        pdfBytes += bytes;
        updateQuota('pdfs');
        addPdfItem(url, file.name, bytes);
        setStatus('pdfStatus', 'ok', 'Uploaded: ' + file.name);
        setTimeout(() => setStatus('pdfStatus', '', ''), 3000);
        processPdfQueue();
      }
    );
  }
  function handlePdfs(files) {
    if (!checkNameGate()) return;
    Array.from(files).forEach(file => pdfQueue.push({ file: file }));
    processPdfQueue();
  }

  const pdfZone = document.getElementById('pdfZone');
  const pdfInput = document.getElementById('pdfInput');
  if (pdfZone && pdfInput) {
    pdfZone.addEventListener('dragover', e => { e.preventDefault(); pdfZone.classList.add('over'); });
    pdfZone.addEventListener('dragleave', () => pdfZone.classList.remove('over'));
    pdfZone.addEventListener('drop', e => { e.preventDefault(); pdfZone.classList.remove('over'); handlePdfs(e.dataTransfer.files); });
    pdfInput.addEventListener('change', function () { handlePdfs(this.files); this.value = ''; });
    pdfZone.addEventListener('click', (e) => { if (!hasFullName()) { e.preventDefault(); checkNameGate(); } });
    updateQuota('pdfs');
  }

  const fullNameInput = document.getElementById('full_name');
  if (fullNameInput) {
    fullNameInput.addEventListener('input', function () {
      this.classList.remove('err');
      if (this.value.trim()) document.getElementById('uploadGateNotice').style.display = 'none';
    });
  }

  /* ────────────────────────────────────────────────────────────
     ID CARD LIVE PREVIEW
     ──────────────────────────────────────────────────────────── */
  function escCard(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }

  function setIdCardPhoto(url) {
    const img = document.getElementById('idcardPhoto');
    const ph = document.getElementById('idcardPhotoPh');
    if (!img || !ph) return;
    if (url) {
      img.src = url; img.style.display = 'block'; ph.style.display = 'none';
    } else {
      img.style.display = 'none'; img.src = ''; ph.style.display = 'flex';
    }
  }

  function updateIdCard() {
    const nameEl = document.getElementById('full_name');
    const roleHidden = document.getElementById('roleHiddenInput');
    const natEl = document.getElementById('nationality');
    const dobEl = document.getElementById('dob');
    const genderSel = document.getElementById('gender');
    const portfolioEl = document.querySelector('[name="portfolio_url"]');
    if (!nameEl || !roleHidden) return;

    const name = nameEl.value.trim();
    const roleVal = roleHidden.value;
    const country = natEl ? natEl.value.trim() : '';
    const dob = dobEl ? dobEl.value : '';
    const genderLbl = genderSel ? (genderSel.options[genderSel.selectedIndex]?.text || '') : '';
    const portfolio = portfolioEl ? portfolioEl.value.trim() : '';

    const nameCardEl = document.getElementById('idcardName');
    nameCardEl.textContent = name || 'Your Name';
    nameCardEl.classList.remove('long', 'xlong');
    if (name.length > 26) nameCardEl.classList.add('xlong');
    else if (name.length > 16) nameCardEl.classList.add('long');

    const roleEl = document.getElementById('idcardRole');
    roleEl.textContent = roleVal ? ('Applicant \u2014 ' + (ROLE_LABELS[roleVal] || roleVal)) : 'Applicant';

    const rows = [];
    if (country) rows.push(['Country', escCard(country)]);
    if (dob) {
      const d = new Date(dob + 'T00:00:00');
      if (!isNaN(d)) rows.push(['Date of Birth', d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })]);
    }
    if (genderSel && genderSel.value && genderLbl && genderLbl !== 'Select') rows.push(['Gender', escCard(genderLbl)]);
    if (portfolio) {
      let short = portfolio.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      if (short.length > 28) short = short.slice(0, 26) + '\u2026';
      rows.push(['Portfolio', '<a href="' + escCard(portfolio) + '" target="_blank" rel="noopener">' + escCard(short) + '</a>']);
    }
    document.getElementById('idcardMeta').innerHTML = rows.map(([k, v]) =>
      '<div class="idcard-meta-row"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'
    ).join('');
  }

  ['full_name', 'nationality', 'dob', 'gender'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateIdCard);
    el.addEventListener('change', updateIdCard);
  });
  const portfolioInput = document.querySelector('[name="portfolio_url"]');
  if (portfolioInput) portfolioInput.addEventListener('input', updateIdCard);
  const rolePanelEl = document.getElementById('rolePanel');
  if (rolePanelEl) rolePanelEl.querySelectorAll('.role-opt-row').forEach(row => row.addEventListener('click', updateIdCard));
  updateIdCard();

  /* 3D tilt — disabled on touch devices (no hover) to save cycles on mobile */
  (function () {
    const stage = document.getElementById('idcardStage');
    const card = document.getElementById('idcard');
    if (!stage || !card) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = null, idle = null, t = 0;
    function onMove(e) {
      const rect = stage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * 18;
      const rotX = (0.5 - y) * 18;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.style.transform = 'rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) scale(1.015)';
      });
    }
    function onLeave() {
      if (raf) cancelAnimationFrame(raf);
      card.style.transition = 'transform .5s cubic-bezier(.22,1,.36,1)';
      card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      setTimeout(() => { card.style.transition = 'transform .15s ease-out'; startIdle(); }, 500);
    }
    function startIdle() {
      if (idle) cancelAnimationFrame(idle);
      function loop() {
        t += 0.01;
        card.style.transform = 'translateY(' + (Math.sin(t) * 2.5) + 'px) rotateX(' + (Math.sin(t) * 2.5) + 'deg) rotateY(' + (Math.cos(t * 0.8) * 3) + 'deg)';
        idle = requestAnimationFrame(loop);
      }
      idle = requestAnimationFrame(loop);
    }
    stage.addEventListener('mousemove', onMove);
    stage.addEventListener('mouseleave', onLeave);
    stage.addEventListener('mouseenter', () => { if (idle) cancelAnimationFrame(idle); });
    startIdle();
  })();

  /* ────────────────────────────────────────────────────────────
     IMAGE MODAL
     ──────────────────────────────────────────────────────────── */
  let modalCurrentIdx = 0;
  function openImageModal(url) {
    const urls = store.images;
    modalCurrentIdx = urls.indexOf(url);
    if (modalCurrentIdx === -1) modalCurrentIdx = 0;
    updateModalImage();
    document.getElementById('imgModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function updateModalImage() {
    const urls = store.images;
    const img = document.getElementById('imgModalImg');
    const counter = document.getElementById('imgModalCounter');
    const prev = document.getElementById('imgModalPrev');
    const next = document.getElementById('imgModalNext');
    if (urls.length === 0) { closeModal(); return; }
    img.src = urls[modalCurrentIdx];
    counter.textContent = (modalCurrentIdx + 1) + ' / ' + urls.length;
    prev.style.display = urls.length > 1 ? 'flex' : 'none';
    next.style.display = urls.length > 1 ? 'flex' : 'none';
  }
  function closeModal() {
    document.getElementById('imgModal').classList.remove('open');
    document.body.style.overflow = '';
  }
  function nextImage() { modalCurrentIdx = (modalCurrentIdx + 1) % store.images.length; updateModalImage(); }
  function prevImage() { modalCurrentIdx = (modalCurrentIdx - 1 + store.images.length) % store.images.length; updateModalImage(); }

  const imgModalClose = document.getElementById('imgModalClose');
  if (imgModalClose) {
    imgModalClose.addEventListener('click', closeModal);
    document.getElementById('imgModalNext').addEventListener('click', (e) => { e.stopPropagation(); nextImage(); });
    document.getElementById('imgModalPrev').addEventListener('click', (e) => { e.stopPropagation(); prevImage(); });
    document.getElementById('imgModal').addEventListener('click', (e) => { if (e.target.id === 'imgModal') closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('imgModal').classList.contains('open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
    });
  }

  /* ────────────────────────────────────────────────────────────
     FORM SUBMISSION
     ──────────────────────────────────────────────────────────── */
  const appForm = document.getElementById('appForm');
  if (appForm) {
    appForm.addEventListener('submit', function (e) {
      const name = this.full_name.value.trim();
      const email = this.email.value.trim();
      const role = document.getElementById('roleHiddenInput').value;
      const agree = document.getElementById('agreeTerms').checked;

      if (!name || !email || !role) {
        e.preventDefault();
        showToast('Please fill in your name, email, and select a role.', 3200, 'err');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        e.preventDefault();
        showToast('Please enter a valid email address.', 3200, 'err');
        return;
      }
      if (!agree) {
        e.preventDefault();
        document.getElementById('termsBlock').classList.add('err');
        document.getElementById('termsBlock').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      // BUGFIX: the combined 30MB total was never enforced client-side before.
      if ((imgBytes + pdfBytes) > MAX_TOTAL) {
        e.preventDefault();
        showToast('Total upload size exceeds 30 MB. Please remove a file.', 3600, 'err');
        return;
      }
      syncTotals();
      const btn = document.getElementById('subBtn');
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Submitting\u2026';
    });
  }
})();
