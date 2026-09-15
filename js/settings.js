/* =========================================================================
   PhotoZone Graphy — Settings Page Script
   All logic here was moved from profile.js's edit-profile modal, plus the
   theme picker and password form. IMPORTANT: this page lives at
   /user/settings, a fixed path with no username segment (it always shows
   the logged-in owner's own settings, read from session). It's one path
   segment deep from webroot — same depth as profile.php — but every
   fetch() call below still uses a root-relative absolute path
   ("/update_profile") rather than a relative one ("update_profile"), to
   stay correct regardless of exact routing/rewrite behavior, since the 5
   backend endpoints (update_profile.php, update_social_privacy.php,
   update_email_privacy.php, update_theme.php, change_password.php) live
   at the webroot.
   ========================================================================= */

/* CFG is defined inline in settings.php:
   window.CFG = { username, profileUid, avatarFolder, avatarSuffix,
                   activeSection, profileUrl } */

let selectedSpecs = [];
let isUploading = false;

const TOAST_ICONS = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' };
function toast(msg, type = 'info', dur = 3200) {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const d = document.createElement('div');
  d.className = `toast ${type}`;
  d.innerHTML = `<i class="fa-solid ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i><span></span>`;
  d.querySelector('span').textContent = msg;
  c.appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; d.style.transition = 'opacity 0.3s'; setTimeout(() => d.remove(), 300); }, dur);
}

/* ---- Sidebar tab switching ------------------------------------------- */

function switchSection(section, updateUrl = true) {
  document.querySelectorAll('.settings-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.section === section);
  });
  document.querySelectorAll('.settings-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === section);
  });
  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);
    window.history.replaceState({}, '', url);
  }
  if (section === 'tags') filterSpecTags('');
  if (section === 'basic') updateBioCounter();
  if (section === 'archive' && !window._pzgArchiveLoaded) loadMoreArchivedImages();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.settings-nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });
  if (CFG.activeSection === 'archive') loadMoreArchivedImages();
  updateBadgeSelectionCount();
  initCertOrderDragDrop();

  selectedSpecs = JSON.parse(document.getElementById('specsInput')?.value || '[]');
  updateBioCounter();
  filterSpecTags('');
  validateMinimumPublicLink();
});

/* ---- Basic info: bio counter ------------------------------------------ */

function updateBioCounter() {
  const input = document.getElementById('bioInput');
  const counter = document.getElementById('bioCounter');
  if (!input || !counter) return;
  const len = input.value.length;
  counter.textContent = `${len} / 700`;
  counter.classList.remove('warn', 'over');
  if (len >= 700) counter.classList.add('over');
  else if (len >= 620) counter.classList.add('warn');
}

/* ---- Specialization tags ----------------------------------------------- */

function filterSpecTags(query) {
  const q = query.trim().toLowerCase();
  const buttons = document.querySelectorAll('#specGrid .spec-tag-btn');
  let anyVisible = false;
  buttons.forEach(btn => {
    const name = btn.getAttribute('data-tag-name') || '';
    const match = q === '' || name.includes(q);
    btn.classList.toggle('hidden-by-search', !match);
    if (match) anyVisible = true;
  });
  const emptyMsg = document.getElementById('specEmptyMsg');
  if (emptyMsg) emptyMsg.style.display = anyVisible ? 'none' : 'block';
}

function toggleSpec(el, tag) {
  const i = selectedSpecs.indexOf(tag);
  if (i > -1) { selectedSpecs.splice(i, 1); el.classList.remove('active'); }
  else { selectedSpecs.push(tag); el.classList.add('active'); }
  document.getElementById('specsInput').value = JSON.stringify(selectedSpecs);
}

/* ---- Social link mode toggle (username vs full link) ------------------- */

function toggleSocialMode(platformKey) {
  const row = document.getElementById(`socialRow-${platformKey}`);
  const wrap = document.getElementById(`socialInputWrap-${platformKey}`);
  const input = document.getElementById(`socialInput-${platformKey}`);
  const modeField = document.getElementById(`socialMode-${platformKey}`);
  const toggleBtn = document.getElementById(`socialToggleBtn-${platformKey}`);
  if (!row || !wrap || !input || !modeField || !toggleBtn) return;

  const goingToLink = row.dataset.mode !== 'link';
  row.dataset.mode = goingToLink ? 'link' : 'username';
  modeField.value = goingToLink ? 'link' : 'username';

  input.value = '';

  if (goingToLink) {
    wrap.classList.add('phone-mode');
    input.type = 'url';
    input.placeholder = 'https://…';
    toggleBtn.innerHTML = '<i class="fa-solid fa-at"></i> Use username';
  } else {
    wrap.classList.remove('phone-mode');
    input.type = 'text';
    input.placeholder = 'username';
    toggleBtn.innerHTML = '<i class="fa-solid fa-link"></i> Use full link';
  }
  input.focus();
}

/* ---- Social link / email privacy toggles ------------------------------- */
/* The master switch is a VIEW toggle only — it shows/hides the per-link
   controls, it never mutates their checked state. Whatever each per-link
   toggle was last set to (loaded from the DB, or changed by the user) is
   preserved no matter how many times master is flipped off and back on. */
function onMasterPrivacyToggle(el) {
  const panel = document.getElementById('perLinkPrivacyPanel');
  const perLinkToggles = document.querySelectorAll('.per-link-privacy-toggle');
  if (el.checked) {
    perLinkToggles.forEach(t => { t.style.display = 'none'; });
    if (panel) panel.style.display = 'none';
  } else {
    perLinkToggles.forEach(t => { t.style.display = 'inline-flex'; });
    if (panel) panel.style.display = 'block';
  }
  validateMinimumPublicLink();
}

let privacySaveTimer = null;
function onPerLinkPrivacyToggle() {
  const ok = validateMinimumPublicLink();
  clearTimeout(privacySaveTimer);
  privacySaveTimer = setTimeout(saveSocialPrivacyNow, 250);
  return ok;
}

async function saveSocialPrivacyNow() {
  const fd = new FormData();
  fd.set('csrf_token', document.querySelector('#editForm input[name=csrf_token]')?.value || '');
  document.querySelectorAll('.per-link-privacy-toggle').forEach(t => {
    const platform = t.getAttribute('data-platform');
    const cb = t.querySelector('input[type=checkbox]');
    if (platform && cb && cb.checked) fd.append('public[' + platform + ']', '1');
  });
  try {
    const res = await fetch('/update_social_privacy', { method: 'POST', body: fd });
    const r = await res.json();
    if (!r.success) {
      toast(r.error || 'Could not save privacy setting.', 'error');
      validateMinimumPublicLink();
    }
  } catch (err) {
    toast('Could not save privacy setting: ' + err.message, 'error');
  }
}

function hasPortfolioValue() {
  const input = document.querySelector('input[name="portfolio_link"]');
  return !!(input && input.value.trim() !== '');
}

function validateMinimumPublicLink() {
  const rows = Array.from(document.querySelectorAll('.social-input-card'));
  let anyPublicWithValue = hasPortfolioValue();
  rows.forEach(row => {
    const input = row.querySelector('.social-input-wrap input');
    const toggle = row.querySelector('.per-link-privacy-toggle input[type=checkbox]');
    const hasValue = input && input.value.trim() !== '';
    const isPublic = !toggle || toggle.checked;
    if (hasValue && isPublic) anyPublicWithValue = true;
  });
  const submitBtns = document.querySelectorAll('#editForm .btn-primary');
  submitBtns.forEach(b => { b.disabled = !anyPublicWithValue; });
  const errEl = document.getElementById('privacyMinError');
  if (errEl) errEl.style.display = anyPublicWithValue ? 'none' : 'block';
  return anyPublicWithValue;
}

/* ---- Email privacy --------------------------------------------------- */

async function onEmailPrivacyToggle(el) {
  const csrf = document.querySelector('#editForm input[name=csrf_token]')?.value || '';
  const fd = new FormData();
  fd.set('csrf_token', csrf);
  fd.set('is_public', el.checked ? '1' : '0');
  try {
    const res = await fetch('/update_email_privacy', { method: 'POST', body: fd });
    const r = await res.json();
    if (!r.success) {
      toast(r.error || 'Could not save.', 'error');
      el.checked = !el.checked;
    }
  } catch (err) {
    toast('Could not save: ' + err.message, 'error');
    el.checked = !el.checked;
  }
}

/* ---- Profile theme ------------------------------------------------------ */

async function selectTheme(themeKey, el) {
  document.querySelectorAll('#themeGrid .banner-option').forEach(opt => opt.classList.remove('selected'));
  el.classList.add('selected');
  try {
    const res = await fetch('/update_theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: themeKey })
    });
    const r = await res.json();
    if (r.success) {
      toast('Theme applied', 'success');
    } else {
      toast('Error: ' + r.error, 'error');
    }
  } catch (err) {
    toast('Error: ' + err.message, 'error');
  }
}

/* ---- Avatar upload (moved here from profile.js) ------------------------- */

const AVATAR_MAX_INPUT_BYTES = 30 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/heic', 'image/heif'];
const ALLOWED_IMAGE_EXT = ['png', 'jpg', 'jpeg', 'heic', 'heif'];

function isAllowedImageFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.type && ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) return true;
  return ALLOWED_IMAGE_EXT.includes(ext);
}

let cropperInstance = null;
let cropCallback = null;

function openCropModal(imageUrl, aspectRatio, kind, callback) {
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
  cropCallback = callback;
  const modal = document.getElementById('cropModal');
  const img = document.getElementById('cropImg');

  modal.style.display = 'flex'; modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  img.src = '';
  img.onload = function () {
    setTimeout(() => {
      if (cropperInstance) cropperInstance.destroy();
      cropperInstance = new Cropper(img, {
        aspectRatio: aspectRatio,
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 0.95,
        responsive: true,
        checkCrossOrigin: false,
        background: false,
      });
    }, 80);
  };
  img.src = imageUrl;
}

function closeCropModal() {
  const modal = document.getElementById('cropModal');
  modal.style.display = 'none'; modal.classList.remove('open');
  document.body.style.overflow = '';
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
  cropCallback = null;
}

function confirmCrop() {
  if (!cropperInstance) { toast('Cropper not ready', 'error'); return; }
  const canvas = cropperInstance.getCroppedCanvas({ maxWidth: 2400, maxHeight: 2400, imageSmoothingQuality: 'high' });
  if (!canvas) { toast('Could not crop image', 'error'); return; }
  const cb = cropCallback;
  closeCropModal();
  if (cb) cb(canvas);
}

async function canvasToWebPSized(canvas, maxBytes) {
  let quality = 0.92;
  const minQ = 0.5;
  let blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
  let guard = 0;
  while (blob.size > maxBytes && guard++ < 14) {
    quality = Math.max(minQ, quality - 0.08);
    blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
    if (quality <= minQ) break;
  }
  return blob;
}

async function handleAvatarUpload(input) {
  const file = input.files[0];
  if (!file) return;
  if (!isAllowedImageFile(file)) { toast('Please choose a JPG, PNG, or HEIC/HEIF image', 'error'); input.value = ''; return; }
  if (file.size > AVATAR_MAX_INPUT_BYTES) { toast('File too large — max 30 MB', 'error'); input.value = ''; return; }
  const url = URL.createObjectURL(file);
  input.value = '';
  openCropModal(url, 1, 'avatar', async (canvas) => {
    URL.revokeObjectURL(url);
    if (isUploading) return;
    isUploading = true;
    const statusEl = document.getElementById('uploadStatus');
    statusEl.style.display = 'block';
    statusEl.innerHTML = '<i class="fa-solid fa-arrow-up-from-bracket fa-fade"></i> Uploading…';
    const ap = document.getElementById('avatarPreview');
    let prevImg = ap.querySelector('img');
    if (!prevImg) { prevImg = document.createElement('img'); ap.innerHTML = ''; ap.appendChild(prevImg); }
    prevImg.src = canvas.toDataURL('image/webp', 0.85); prevImg.id = 'avatarImg';
    try {
      const blob = await canvasToWebPSized(canvas, 1024 * 1024);
      const key = `${CFG.avatarFolder}/${CFG.username}_picture_${CFG.avatarSuffix}.webp`;
      const fd = new FormData(); fd.append('file', blob, 'avatar.webp'); fd.append('type', 'profile'); fd.append('key', key);
      const res = await fetch('https://img.photozonegraphy.com/', { method: 'POST', body: fd });
      if (!res.ok) throw new Error(`upload failed (${res.status})`);
      const result = await res.json();
      if (!result.url) throw new Error('no URL returned');
      const versioned = result.url + '?v=' + Date.now();

      statusEl.innerHTML = '<i class="fa-solid fa-cloud-arrow-up fa-fade"></i> Saving…';
      const saveRes = await fetch('/update_avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar_url: versioned })
      });
      const saveResult = await saveRes.json();
      if (!saveResult.success) throw new Error(saveResult.error || 'Could not save photo');

      document.getElementById('avatarUrl').value = versioned;
      const img2 = document.getElementById('avatarImg');
      if (img2) img2.src = versioned;
      toast('Profile photo updated', 'success');
    } catch (err) { toast('Upload failed: ' + err.message, 'error'); }
    finally { statusEl.style.display = 'none'; isUploading = false; }
  });
}

/* ---- Save profile (basic info / tags / social / portfolio) ------------- */

async function saveProfile() {
  if (!validateMinimumPublicLink()) {
    toast('At least one social link must stay public before saving.', 'error');
    return;
  }
  const form = document.getElementById('editForm');
  const fd = new FormData(form);
  fd.set('specialization_tags', JSON.stringify(selectedSpecs));
  const newUser = fd.get('username');
  const btns = document.querySelectorAll('#editForm .btn-primary');
  const origHtml = [];
  btns.forEach((b, i) => { origHtml[i] = b.innerHTML; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…'; b.disabled = true; });
  try {
    const res = await fetch('/update_profile', { method: 'POST', body: fd });
    const r = await res.json();
    if (r.success) {
      toast(r.message || 'Profile updated', 'success');
      if (newUser !== CFG.username) {
        // The settings URL is fixed (/user/settings, no username in it), so
        // a username change doesn't need a redirect — just reload so the
        // "back to profile" link and CFG.username pick up the new value.
        setTimeout(() => location.reload(), 900);
      } else {
        btns.forEach((b, i) => { b.innerHTML = origHtml[i]; b.disabled = false; });
      }
    } else {
      toast('Error: ' + r.error, 'error');
      btns.forEach((b, i) => { b.innerHTML = origHtml[i]; b.disabled = false; });
    }
  } catch (err) {
    toast('Error: ' + err.message, 'error');
    btns.forEach((b, i) => { b.innerHTML = origHtml[i]; b.disabled = false; });
  }
}

/* ---- Change password ---------------------------------------------------- */

async function changePassword(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const np = fd.get('new_password'), cp = fd.get('confirm_password');
  if (np !== cp) { toast('Passwords do not match', 'error'); return; }
  if (np.length < 6) { toast('Minimum 6 characters required', 'error'); return; }
  try {
    const res = await fetch('/change_password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current_password: fd.get('current_password'), new_password: np })
    });
    const r = await res.json();
    if (r.success) { toast('Password changed', 'success'); e.target.reset(); }
    else toast('Error: ' + r.error, 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeCropModal();
});

/* =========================================================================
   PROFILE EXPANSION — badge selection, privacy toggles, certificate
   drag-order, archive management.
   ========================================================================= */

/* ---- Badge display picker (max 5, pooled across tracks) --------------- */
const MAX_DISPLAY_BADGES = 5;

function toggleBadgeDisplay(el) {
  const active = document.querySelectorAll('.badge-picker-item.active');
  if (!el.classList.contains('active') && active.length >= MAX_DISPLAY_BADGES) {
    toast(`You can display up to ${MAX_DISPLAY_BADGES} badges`, 'info');
    return;
  }
  el.classList.toggle('active');
  updateBadgeSelectionCount();
}

function updateBadgeSelectionCount() {
  const el = document.getElementById('badgeSelectionCount');
  if (!el) return;
  const count = document.querySelectorAll('.badge-picker-item.active').length;
  el.textContent = `${count} / ${MAX_DISPLAY_BADGES} selected`;
}

async function saveBadgeDisplay() {
  const tracks = Array.from(document.querySelectorAll('.badge-picker-item.active')).map(el => el.dataset.track);
  try {
    const res = await fetch('/update_badge_display', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.querySelector('#editForm input[name=csrf_token]')?.value || '', tracks })
    });
    const r = await res.json();
    if (r.success) toast('Badge selection saved', 'success');
    else toast(r.error || 'Could not save', 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

/* ---- Privacy & display toggles (each saves immediately) --------------- */
async function saveSettingToggle(key, value) {
  try {
    const res = await fetch('/update_profile_settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.querySelector('#editForm input[name=csrf_token]')?.value || '', [key]: value ? 1 : 0 })
    });
    const r = await res.json();
    if (!r.success) toast('Could not save that setting', 'error');
  } catch (err) {
    toast('Error: ' + err.message, 'error');
  }
}

async function saveCityName() {
  const city = document.getElementById('settingsCityInput')?.value.trim() || '';
  try {
    const res = await fetch('/update_profile_settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.querySelector('#editForm input[name=csrf_token]')?.value || '', city })
    });
    const r = await res.json();
    if (r.success) toast('City saved', 'success');
    else toast(r.error || 'Could not save city', 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

/* ---- Certificate drag-to-reorder --------------------------------------- */
let _certDragEl = null;

function initCertOrderDragDrop() {
  const list = document.getElementById('certOrderList');
  if (!list) return;

  list.querySelectorAll('.cert-order-item').forEach(item => {
    item.addEventListener('dragstart', () => {
      _certDragEl = item;
      item.classList.add('dragging');
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      _certDragEl = null;
    });
  });

  list.addEventListener('dragover', e => {
    e.preventDefault();
    const afterEl = getCertDragAfterElement(list, e.clientY);
    if (!_certDragEl) return;
    if (afterEl == null) {
      list.appendChild(_certDragEl);
    } else {
      list.insertBefore(_certDragEl, afterEl);
    }
  });
}

function getCertDragAfterElement(container, y) {
  const items = [...container.querySelectorAll('.cert-order-item:not(.dragging)')];
  return items.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

async function saveCertificateOrder() {
  const list = document.getElementById('certOrderList');
  if (!list) return;
  const certificate_ids = Array.from(list.querySelectorAll('.cert-order-item')).map(el => el.dataset.certId);
  try {
    const res = await fetch('/update_certificate_order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.querySelector('#editForm input[name=csrf_token]')?.value || '', certificate_ids })
    });
    const r = await res.json();
    if (r.success) toast('Certificate order saved', 'success');
    else toast(r.error || 'Could not save order', 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

/* ---- Archive management ------------------------------------------------- */
let _archiveOffset = 0;

function loadMoreArchivedImages() {
  window._pzgArchiveLoaded = true;
  fetch(`/get_archived_images?offset=${_archiveOffset}`)
    .then(r => r.json())
    .then(data => {
      if (!data.success) throw new Error();
      const grid = document.getElementById('archiveGrid');
      if (_archiveOffset === 0 && !data.images.length) {
        document.getElementById('archiveEmptyState').style.display = 'block';
        return;
      }
      data.images.forEach(img => {
        const div = document.createElement('div');
        div.className = 'archive-item';
        div.innerHTML = `
          <img src="${escSettings(img.image_url)}" alt="${escSettings(img.title || '')}" loading="lazy">
          <div class="archive-item-info">
            <div class="archive-item-title">${escSettings(img.title || 'Untitled')}</div>
            <button type="button" class="btn-upload" onclick="unarchiveImage(${img.id}, this)"><i class="fa-solid fa-box-open"></i> Unarchive</button>
          </div>`;
        grid.appendChild(div);
      });
      _archiveOffset += data.images.length;
      document.getElementById('archiveLoadMoreWrap').style.display = data.has_more ? 'flex' : 'none';
    })
    .catch(() => toast('Could not load archived photos', 'error'));
}

async function unarchiveImage(imageId, btnEl) {
  try {
    const res = await fetch('/update_archive_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: document.querySelector('#editForm input[name=csrf_token]')?.value || '', image_id: imageId, archived: false })
    });
    const r = await res.json();
    if (r.success) {
      btnEl.closest('.archive-item').remove();
      toast('Photo restored to your profile', 'success');
    } else {
      toast(r.error || 'Could not unarchive', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function escSettings(s) {
  if (s == null) return '';
  const d = document.createElement('div');
  d.textContent = String(s);
  return d.innerHTML;
}

