/* =========================================================================
   PhotoZone Graphy — Profile Page Script
   v3 — edit-profile / social-privacy / theme / password logic moved to
        settings.js on the new /user/settings page. This file now
        only handles: gallery, likes, follows, notifications, search,
        profile views, appeals, lightbox/detail modal, and avatar/banner
        editing (which stay on profile.php).
   ========================================================================= */

/* CFG is defined inline in the PHP page before this file loads:
   window.CFG = { username, profileUid, currentUid, isOwner, perPage,
                   avatarFolder, avatarSuffix, bannerFolder, bannerSuffix,
                   selectedBanner, bannerImage, manifest, bannerRatio,
                   hasAnySocialLink, viewerIsVerified, emailJustVerified,
                   settingsUrl } */

let nextOffset = CFG.perPage;
let isLoading = false;
let allLoaded = false;
let isUploading = false;
let notifOpen = false;

function cap(s) {
  if (!s) return s;
  s = String(s);
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function buildImageUrl(username, title, id) {
  const slug = (title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').substring(0, 50);
  return '/view_image/' + encodeURIComponent(username) + '/' + slug + '-' + id;
}

function toLocalTime(utcString) {
  if (!utcString) return '';
  const hasZ = /[Zz]|[+\-]\d{2}:\d{2}$/.test(utcString);
  const ts = hasZ ? new Date(utcString) : new Date(utcString.replace(' ', 'T') + 'Z');
  if (isNaN(ts.getTime())) return utcString;
  return ts.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function toLocalShort(utcString) {
  if (!utcString) return '';
  const hasZ = /[Zz]|[+\-]\d{2}:\d{2}$/.test(utcString);
  const ts = hasZ ? new Date(utcString) : new Date(utcString.replace(' ', 'T') + 'Z');
  if (isNaN(ts.getTime())) return utcString;
  const now = new Date();
  const diff = now - ts;
  const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), dy = Math.floor(diff / 86400000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (dy < 7) return `${dy}d ago`;
  return ts.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function applyLocalTimes() {
  document.querySelectorAll('.rejection-time[data-utc], .approval-time[data-utc]').forEach(el => {
    const utc = el.getAttribute('data-utc');
    const span = el.querySelector('span');
    if (utc && span) span.textContent = toLocalTime(utc);
  });
}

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

function esc(s) {
  if (s == null) return '';
  const d = document.createElement('div');
  d.textContent = String(s); return d.innerHTML;
}

const CACHE_VER = 4;
const CACHE_TTL = 5 * 60 * 1000;
function cKey(k) { return `pz_${CFG.username}_${k}_v${CACHE_VER}`; }
function cGet(k) {
  try {
    const raw = localStorage.getItem(cKey(k));
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (Date.now() > o.e) { localStorage.removeItem(cKey(k)); return null; }
    return o.v;
  } catch { return null; }
}
function cSet(k, v, ttl = CACHE_TTL) {
  try { localStorage.setItem(cKey(k), JSON.stringify({ v, e: Date.now() + ttl })); } catch { }
}
function cDel(k) { try { localStorage.removeItem(cKey(k)); } catch { } }
function showCacheHint(msg, icon) {
  const el = document.getElementById('cacheToast');
  if (!el) return;
  el.innerHTML = `<i class="fa-solid ${icon}"></i><span></span>`;
  el.querySelector('span').textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

async function syncMeta() {
  try {
    const res = await fetch(`profile_cache_meta?user=${encodeURIComponent(CFG.username)}`, { cache: 'no-store' });
    if (!res.ok) return;
    const meta = await res.json();
    if (!meta.ok) return;
    const prev = cGet('meta');
    updateEl('stat-followers', meta.followers_count);
    updateEl('stat-following', meta.following_count);
    if (CFG.isOwner) {
      const badge = document.getElementById('notifBadge');
      if (badge) { badge.textContent = meta.notif_count; badge.style.display = meta.notif_count > 0 ? 'flex' : 'none'; }
    }
    if (prev?.img_hash && prev.img_hash !== meta.img_hash) {
      showCacheHint('New photos available — reload to see them', 'fa-circle-info');
    }
    cSet('meta', { img_hash: meta.img_hash });
  } catch { }
}
function updateEl(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  const cur = parseInt(el.textContent.replace(/,/g, ''), 10);
  if (cur !== val) el.textContent = Number(val).toLocaleString();
}

function initScrollAnimations() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.fade-in-up').forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.fade-in-up').forEach(el => io.observe(el));
}

async function loadMore() {
  if (isLoading || allLoaded) return;
  isLoading = true;
  const btn = document.getElementById('loadMoreBtn');
  const spin = document.getElementById('loadSpinner');
  if (btn) btn.style.display = 'none';
  if (spin) spin.style.display = 'block';
  try {
    const res = await fetch(`profile_images?user_id=${CFG.profileUid}&offset=${nextOffset}&limit=${CFG.perPage}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Unknown error');
    const grid = document.getElementById('imageGrid');
    data.images.forEach((img, i) => {
      const card = buildCard(img, nextOffset + i);
      grid.appendChild(card);
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('visible')));
    });
    nextOffset += data.images.length;
    if (data.images.length < CFG.perPage || data.has_more === false) {
      allLoaded = true; if (btn) btn.style.display = 'none';
    } else {
      if (btn) btn.style.display = 'inline-block';
    }
    applyLocalTimes();
  } catch (err) {
    toast('Failed to load: ' + err.message, 'error');
    if (btn) btn.style.display = 'inline-block';
  } finally { if (spin) spin.style.display = 'none'; isLoading = false; }
}

function buildCard(img, gi) {
  const div = document.createElement('div');
  div.className = 'image-card fade-in-up';
  div.id = `image-${img.id}`;
  const liked = img.user_liked ?? false;
  const lc = img.likes_count ?? 0;
  const load = gi < 3 ? 'eager' : 'lazy';
  const stMap = { approved: 'status-approved', pending: 'status-pending', rejected: 'status-rejected' };
  const stCls = stMap[img.status] ?? '';
  let cats = '';
  if (img.categories?.length) {
    const shown = img.categories.slice(0, 3);
    cats = `<div class="cats">${shown.map(c => `<span class="cat-tag">${esc(c)}</span>`).join('')}${img.categories.length > 3 ? `<span class="cat-tag">+${img.categories.length - 3}</span>` : ''}</div>`;
  }
  let rej = '';
  if (img.status === 'rejected' && CFG.isOwner && img.rejection_note) {
    const modInfo = img.moderator_name ? `<div class="rejection-moderator"><span><i class="fa-solid fa-user-shield"></i> Reviewed by <strong style="color:var(--text-2);">${esc(img.moderator_name)}</strong>${img.moderator_username ? ` (@${esc(img.moderator_username)})` : ''}</span></div>` : '';
    const rejTime = img.updated_at || img.created_at;
    let appealButton = '';
    if (img.appeal_status === 'rejected') {
      appealButton = `<button class="btn-appeal-denied" disabled><i class="fa-solid fa-circle-xmark"></i> Appeal denied</button>`;
    } else if (img.appeal_status === 'approved') {
      appealButton = `<button class="btn-appeal-approved" disabled><i class="fa-solid fa-circle-check"></i> Appeal approved</button>`;
    } else if (img.appeal_status === 'pending') {
      appealButton = `<button class="btn-appeal-pending" disabled><i class="fa-solid fa-hourglass-half"></i> Appeal pending review</button>`;
    } else {
      appealButton = `<button class="btn-appeal" onclick="openAppealModal(${img.id})"><i class="fa-solid fa-scale-balanced"></i> Appeal decision</button>`;
    }
    rej = `<div class="rejection-box"><strong><i class="fa-solid fa-circle-xmark"></i> Reason</strong> ${esc(img.rejection_note)}${modInfo}<div class="rejection-time" data-utc="${esc(rejTime)}"><i class="fa-regular fa-clock"></i> <span>—</span></div><div class="rejection-actions">${appealButton}</div></div>`;
  }
  let appr = '';
  if (img.status === 'approved' && CFG.isOwner && img.approver_name) {
    const approverInfo = `<span><i class="fa-solid fa-user-shield"></i> Reviewed by <strong style="color:var(--text-2);">${esc(img.approver_name)}</strong>${img.approver_username ? ` (@${esc(img.approver_username)})` : ''}</span>${img.approver_country ? `<span><i class="fa-solid fa-location-dot"></i> ${esc(img.approver_country)}</span>` : ''}`;
    const apprTime = img.updated_at || img.created_at;
    appr = `<div class="approval-box"><strong><i class="fa-solid fa-circle-check"></i> Approved</strong><div class="approval-moderator">${approverInfo}</div><div class="approval-time" data-utc="${esc(apprTime)}"><i class="fa-regular fa-clock"></i> <span>—</span></div></div>`;
  }
  const likeBtn = (CFG.currentUid && CFG.currentUid !== CFG.profileUid)
    ? `<button class="like-btn ${liked ? 'liked' : ''}" onclick="toggleLike(${img.id},this)"><span class="like-icon"><i class="fa-${liked ? 'solid' : 'regular'} fa-heart"></i></span></button>`
    : `<span style="color:var(--text-3);"><i class="fa-regular fa-heart"></i></span>`;
  div.innerHTML = `<div class="img-wrapper"><img class="card-img" src="${esc(img.image_url)}" alt="${esc(img.title)}" loading="${load}" decoding="async" onload="this.classList.add('visible');this.closest('.img-wrapper').classList.add('loaded');" onerror="this.closest('.img-wrapper').classList.add('loaded');"><div class="img-overlay" onclick="openImageDetail(${img.id})"><div class="img-overlay-icon"><i class="fa-solid fa-expand"></i></div></div></div><div class="image-info"><div class="image-title" title="${esc(img.title)}">${esc(img.title)}</div><div class="image-meta"><div class="like-row">${likeBtn}<span class="like-count" id="like-count-${img.id}">${lc.toLocaleString()}</span></div>${CFG.isOwner ? `<span class="status-badge ${stCls}">${cap(img.status)}</span>` : ''}</div>${cats}${rej}${appr}${CFG.isOwner ? `<div style="display:flex;gap:8px;flex-wrap:wrap;"><a href="edit_image?id=${img.id}" class="edit-link"><i class="fa-solid fa-pen"></i> Edit</a><button class="btn-edit" style="padding:7px 13px;font-size:11.5px;border-radius:var(--radius-sm);" onclick="archiveImageFromProfile(${img.id},this)"><i class="fa-solid fa-box-archive"></i> Archive</button><button class="btn-delete-img" onclick="deleteImage(${img.id},this)"><i class="fa-solid fa-trash"></i> Delete</button></div>` : ''}</div>`;
  return div;
}

function openAppealModal(imageId) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'appealModal';
  modal.innerHTML = `<div class="modal-inner" style="max-width:520px;"><button class="modal-close" onclick="closeAppealModal()"><i class="fa-solid fa-xmark"></i></button><h2 class="modal-title"><i class="fa-solid fa-bullhorn"></i> Submit appeal</h2><p class="modal-subtitle">Tell us why this photo should be reconsidered. Our moderation team reviews appeals in the order they're received.</p><form id="appealForm" onsubmit="submitAppeal(event, ${imageId})"><div class="field"><label>Your appeal message</label><textarea name="appeal_message" rows="5" required placeholder="Explain why this image should be reconsidered..."></textarea><span class="field-hint">Be respectful and provide valid reasons for your appeal.</span></div><div class="field" style="margin-top:18px;"><button type="submit" class="btn-primary"><i class="fa-solid fa-paper-plane"></i> Submit appeal</button></div></form></div>`;
  document.body.appendChild(modal);
  modal.style.display = 'flex';
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeAppealModal() {
  const modal = document.getElementById('appealModal');
  if (modal) { modal.remove(); document.body.style.overflow = ''; }
}

async function submitAppeal(e, imageId) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const message = formData.get('appeal_message');
  if (!message || message.trim() === '') { toast('Please enter an appeal message', 'error'); return; }
  try {
    const response = await fetch('submit_appeal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image_id: imageId, appeal_message: message })
    });
    const result = await response.json();
    if (result.success) {
      toast('Appeal submitted successfully', 'success');
      closeAppealModal();
      setTimeout(() => location.reload(), 1500);
    } else { toast('Error: ' + result.error, 'error'); }
  } catch (err) { toast('Error submitting appeal: ' + err.message, 'error'); }
}

function openLightbox(src, caption) {
  if (!src) return;
  document.getElementById('lightboxImg').src = src;
  document.getElementById('lightboxCaption').textContent = caption || '';
  const lb = document.getElementById('lightboxFullscreen');
  lb.style.display = 'flex'; lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  const lb = document.getElementById('lightboxFullscreen');
  lb.style.display = 'none'; lb.classList.remove('open');
  document.body.style.overflow = '';
}

function openImageDetail(id) {
  const m = document.getElementById('detailModal');
  const c = document.getElementById('detailContent');
  m.style.display = 'flex'; m.classList.add('open');
  c.innerHTML = '<div style="padding:52px;text-align:center;color:var(--text-3);"><i class="fa-solid fa-spinner fa-spin" style="font-size:20px;"></i></div>';
  document.body.style.overflow = 'hidden';
  fetch(`get_image_details?id=${id}`).then(r => r.json()).then(data => {
    if (!data.success) { c.innerHTML = `<div style="padding:48px;text-align:center;color:var(--red);">${esc(data.error)}</div>`; return; }
    const img = data.image;
    const ph = img.photographer;
    const pageUrl = buildImageUrl(ph.username, img.title, img.id);
    let categoriesHtml = '', tagsHtml = '', rejectionHtml = '', appealHtml = '';
    if (img.categories?.length) categoriesHtml = `<div class="detail-section"><strong><i class="fa-solid fa-folder-open"></i> Categories</strong><div class="detail-tags">${img.categories.map(c => `<span class="detail-tag">#${esc(c)}</span>`).join('')}</div></div>`;
    if (img.tags?.length) tagsHtml = `<div class="detail-section"><strong><i class="fa-solid fa-tag"></i> Tags</strong><div class="detail-tags">${img.tags.map(t => `<span class="detail-tag">#${esc(t)}</span>`).join('')}</div></div>`;
    if (data.is_owner && img.status === 'rejected' && img.rejection) rejectionHtml = `<div class="detail-section rejection-detail"><strong><i class="fa-solid fa-circle-xmark"></i> Rejection details</strong><div class="rejection-box" style="margin-top:8px;"><p><strong>Reason:</strong> ${esc(img.rejection.reason)}</p><p><strong>Reviewed by:</strong> ${esc(img.rejection.rejected_by.name)} (@${esc(img.rejection.rejected_by.username)})</p><p><strong>Moderator country:</strong> ${esc(img.rejection.rejected_by.country)}</p><p><strong>Rejected on:</strong> ${esc(img.rejection.rejected_at)}</p></div></div>`;
    if (data.is_owner && img.status === 'rejected' && img.appeal) {
      if (img.appeal.exists) appealHtml = `<div class="detail-section"><strong><i class="fa-solid fa-bullhorn"></i> Appeal status</strong><div class="appeal-status"><p><strong>Status:</strong> ${cap(img.appeal.status)}</p><p><strong>Submitted:</strong> ${esc(img.appeal.submitted_at)}</p>${img.appeal.admin_note ? `<p><strong>Admin note:</strong> ${esc(img.appeal.admin_note)}</p>` : ''}</div></div>`;
      else appealHtml = `<div class="detail-section"><button class="btn-appeal" onclick="openAppealModal(${img.id})" style="width:100%;justify-content:center;"><i class="fa-solid fa-scale-balanced"></i> Submit an appeal</button></div>`;
    }
    c.innerHTML = `<div class="detail-layout"><div class="detail-media"><img src="${esc(img.image_url)}" alt="${esc(img.title)}"></div><div class="detail-info"><div class="detail-photographer"><div class="detail-avatar" onclick="location.href='/profile/${ph.username}'">${ph.avatar ? `<img src="${esc(ph.avatar)}" alt="">` : '<i class="fa-solid fa-camera"></i>'}</div><div><div class="detail-ph-name" onclick="location.href='/profile/${ph.username}'">${esc(ph.name)}${ph.is_verified ? ' <i class="fa-solid fa-circle-check" style="color:var(--accent);font-size:12px;"></i>' : ''}</div><div class="detail-ph-sub">@${esc(ph.username)}${ph.country ? ' · ' + esc(ph.country) : ''}</div></div></div><div class="detail-img-title">${esc(img.title)}</div><div class="detail-stats"><span class="detail-stat"><i class="fa-solid fa-heart" style="color:var(--red);"></i> ${img.total_likes.toLocaleString()} likes</span><span class="detail-stat"><i class="fa-regular fa-calendar"></i> Uploaded ${esc(img.time_ago)}</span><span class="detail-stat"><i class="fa-regular fa-calendar-days"></i> ${esc(img.upload_date)}</span></div>${img.description ? `<div class="detail-desc">${esc(img.description)}</div>` : ''}${categoriesHtml}${tagsHtml}${rejectionHtml}${appealHtml}<div class="detail-actions" style="margin-top:22px;"><button class="btn-copy" onclick="copyLink('${pageUrl}')"><i class="fa-solid fa-copy"></i> Copy link</button><a href="${pageUrl}" target="_blank" class="btn-view-full"><i class="fa-solid fa-arrow-up-right-from-square"></i> Full page</a></div></div></div>`;
  }).catch(() => { c.innerHTML = '<div style="padding:48px;text-align:center;color:var(--red);">Failed to load.</div>'; });
}

function closeDetailModal(e) {
  const m = document.getElementById('detailModal');
  if (!e || e.target === m || e.type !== 'click') { m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = ''; }
}

function copyLink(url) {
  navigator.clipboard.writeText(url).then(() => toast('Link copied', 'success')).catch(() => { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('Link copied', 'success'); });
}

function trackProfileView() {
  const profileOwnerId = CFG.profileUid;
  const currentUserId = CFG.currentUid;
  if (profileOwnerId === currentUserId) return;
  const trackedKey = `profile_viewed_${profileOwnerId}`;
  if (sessionStorage.getItem(trackedKey)) return;
  fetch('track_profile_view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile_id: profileOwnerId }) })
    .then(() => sessionStorage.setItem(trackedKey, '1'))
    .catch(() => { });
}

let searchModalTimer = null;
let searchModalReqId = 0;

function openSearchModal() {
  const m = document.getElementById('searchModal');
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  const input = document.getElementById('searchModalInput');
  document.getElementById('searchModalResults').innerHTML = '';
  input.value = '';
  setTimeout(() => input.focus(), 80);
}

function closeSearchModal(e) {
  const m = document.getElementById('searchModal');
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function searchModalCard(u) {
  const verifiedBadge = (u.is_verified == 1)
    ? '<span class="sm-badge"><i class="fa-solid fa-circle-check"></i> verified</span>'
    : '';
  const avatar = u.profile_image
    ? `<img src="${esc(u.profile_image)}" alt="">`
    : '<i class="fa-solid fa-user"></i>';
  const countryLine = u.country ? `<div class="sm-meta"><i class="fa-solid fa-location-dot"></i> ${esc(u.country)}</div>` : '';
  return `<a href="/profile/${encodeURIComponent(u.username)}" class="sm-card">
        <div class="sm-avatar">${avatar}</div>
        <div class="sm-info">
            <div class="sm-name-row"><span class="sm-name">${esc(u.full_name)}</span>${verifiedBadge}</div>
            <div class="sm-username">@${esc(u.username)}</div>
            ${countryLine}
        </div>
        <i class="fa-solid fa-chevron-right sm-arrow"></i>
    </a>`;
}

function renderSearchModalNotFound(q) {
  const box = document.getElementById('searchModalResults');
  box.innerHTML = `
        <div class="sm-empty">
            <i class="fa-solid fa-user-slash"></i>
            <p>User not found</p>
        </div>
        <div class="sm-suggest-label"><i class="fa-solid fa-star"></i> Here are some verified profiles</div>
        <div id="smSuggestList"></div>
    `;
  fetch('search_ajax?mode=random_verified')
    .then(r => r.json())
    .then(data => {
      const list = document.getElementById('smSuggestList');
      if (!list) return;
      if (data.success && data.users && data.users.length) {
        list.innerHTML = data.users.map(searchModalCard).join('');
      } else {
        list.innerHTML = '';
      }
    })
    .catch(() => { });
}

function runSearchModal(q) {
  const myReq = ++searchModalReqId;
  const box = document.getElementById('searchModalResults');
  box.innerHTML = '<div class="sm-loading"><i class="fa-solid fa-spinner fa-spin"></i></div>';
  fetch(`search_ajax?q=${encodeURIComponent(q)}&page=1`)
    .then(r => r.json())
    .then(data => {
      if (myReq !== searchModalReqId) return;
      if (!data.success || !data.users || !data.users.length) {
        renderSearchModalNotFound(q);
        return;
      }
      box.innerHTML = data.users.map(searchModalCard).join('');
    })
    .catch(() => {
      if (myReq !== searchModalReqId) return;
      box.innerHTML = '<div class="sm-empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Something went wrong</p></div>';
    });
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('searchModalInput');
  if (input) {
    input.addEventListener('input', () => {
      clearTimeout(searchModalTimer);
      const q = input.value.trim();
      if (q.length === 0) {
        document.getElementById('searchModalResults').innerHTML = '';
        return;
      }
      if (q.length < 3) return;
      searchModalTimer = setTimeout(() => runSearchModal(q), 280);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = input.value.trim();
        if (q.length >= 1) runSearchModal(q);
      }
    });
  }
});

function openListModal(title) {
  document.getElementById('listModalTitle').textContent = title;
  const m = document.getElementById('listModal');
  m.style.display = 'flex'; m.classList.add('open');
  document.getElementById('listContent').innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-3);">Loading…</div>';
  document.body.style.overflow = 'hidden';
}
function closeListModal(e) {
  const m = document.getElementById('listModal');
  if (!e || e.target === m) { m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = ''; }
}

function showFollowList(type) {
  openListModal(type === 'followers' ? 'Followers' : 'Following');
  fetch(`get_follow_list?user_id=${CFG.profileUid}&type=${type}`).then(r => r.json()).then(data => {
    const c = document.getElementById('listContent');
    if (!data.success || !data.users.length) { c.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-3);">No users found</div>'; return; }
    c.innerHTML = data.users.map(u => `<div class="follow-item"><div class="follow-info" onclick="location.href='/profile/${u.username}'"><div class="f-avatar">${u.profile_image ? `<img src="${esc(u.profile_image)}" alt="">` : '<i class="fa-solid fa-user"></i>'}</div><div><div class="follow-name">${esc(u.full_name)}</div><div class="follow-uname">@${esc(u.username)}</div></div></div>${CFG.currentUid && CFG.currentUid !== u.id ? `<button class="btn-follow-sm ${u.is_following ? 'following' : ''}" onclick="followFromList(${u.id},this,event)">${u.is_following ? 'Unfollow' : 'Follow'}</button>` : ''}</div>`).join('');
  }).catch(() => { document.getElementById('listContent').innerHTML = '<div style="padding:24px;text-align:center;color:var(--red);">Failed to load</div>'; });
}

async function followFromList(uid, btn, evt) {
  evt.stopPropagation();
  const action = btn.classList.contains('following') ? 'unfollow' : 'follow';
  try {
    const res = await fetch('follow_action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: uid, action }) });
    const r = await res.json();
    if (r.success) { btn.classList.toggle('following', action === 'follow'); btn.textContent = action === 'follow' ? 'Unfollow' : 'Follow'; cDel('meta'); }
    else toast('Error: ' + r.error, 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

async function toggleFollow(uid, btn) {
  if (!CFG.currentUid) { toast('Log in to follow', 'error'); location.href = 'login'; return; }
  const action = btn.classList.contains('following') ? 'unfollow' : 'follow';
  try {
    const res = await fetch('follow_action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: uid, action }) });
    const r = await res.json();
    if (r.success) {
      btn.classList.toggle('following', action === 'follow');
      btn.innerHTML = action === 'follow'
        ? '<i class="fa-solid fa-user-xmark"></i> Unfollow'
        : '<i class="fa-solid fa-user-plus"></i> Follow';
      updateEl('stat-followers', r.followers_count);
      cDel('meta');
    } else toast('Error: ' + r.error, 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function toggleNotifications() {
  const d = document.getElementById('notifDropdown');
  if (d.parentElement !== document.body) { document.body.appendChild(d); }
  if (notifOpen) { d.style.display = 'none'; notifOpen = false; }
  else { loadNotifications(); d.style.display = 'block'; notifOpen = true; }
}

function loadNotifications() {
  fetch('get_notifications').then(r => r.json()).then(data => {
    const c = document.getElementById('notifList');
    if (!data.success) { c.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-3);">Error loading</div>'; return; }
    if (!data.notifications.length) { c.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-3);">No notifications</div>'; return; }
    c.innerHTML = data.notifications.map((notif) => {
      const isUnread = !notif.is_read;
      const hasMultiple = notif.has_multiple;
      const senders = notif.senders || [];
      return `<div class="notif-item ${isUnread ? 'unread' : ''}" data-notif-ids="${notif.id}" data-notif-type="${notif.type}" data-image-id="${notif.image_id || ''}" data-navigation-url="${notif.navigation_url || ''}" data-has-multiple="${hasMultiple}" onclick="handleNotifClick(this, event)"><div class="notif-message">${esc(notif.message)}</div><div class="notif-time">${toLocalShort(notif.created_at)}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;"><span class="notif-type ${notif.type}">${cap(notif.type.replace(/_/g, ' '))}</span><button class="delete-notif-btn" onclick="deleteNotification(event, '${notif.id}')" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></div>${hasMultiple && senders.length > 0 ? `<div class="notif-names-reveal" style="display:none;">${senders.map(s => `<div style="padding:6px 0;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;">${s.avatar ? `<img src="${s.avatar}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;">` : '<i class="fa-solid fa-user" style="width:28px;text-align:center;color:var(--text-3);"></i>'}<div><strong>${esc(s.name)}</strong><div style="font-size:11px;color:var(--text-3);">@${esc(s.username)}${s.country ? ' · ' + esc(s.country) : ''}</div></div></div>`).join('')}</div>` : ''}</div>`;
    }).join('');
    const badge = document.getElementById('notifBadge');
    if (badge) { badge.textContent = data.count; badge.style.display = data.count > 0 ? 'flex' : 'none'; }
  }).catch(() => { document.getElementById('notifList').innerHTML = '<div style="padding:24px;text-align:center;color:var(--red);">Failed to load</div>'; });
}

async function deleteNotification(event, notifIds) {
  event.stopPropagation();
  if (!confirm('Delete this notification?')) return;
  const firstId = parseInt(notifIds.split(',')[0]);
  try {
    const response = await fetch('get_notifications?action=delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notif_id: firstId }) });
    const result = await response.json();
    if (result.success) { toast('Notification deleted', 'success'); loadNotifications(); }
    else { toast('Error: ' + (result.error || 'Could not delete'), 'error'); }
  } catch (err) { toast('Error deleting notification', 'error'); }
}

function handleNotifClick(element, event) {
  if (event.target.closest('.delete-notif-btn')) return;
  const notifIds = element.dataset.notifIds;
  const navigationUrl = element.dataset.navigationUrl;
  const hasMultiple = element.dataset.hasMultiple === 'true';
  const notifType = element.dataset.notifType;
  if (notifType === 'profile_view') {
    if (CFG.viewerIsVerified) { openProfileViewsModal(); }
    else { toast('Get verified to see who viewed your profile', 'info'); }
    return;
  }
  if (hasMultiple) {
    const revealDiv = element.querySelector('.notif-names-reveal');
    if (revealDiv) { revealDiv.classList.toggle('open'); revealDiv.style.display = revealDiv.classList.contains('open') ? 'block' : 'none'; return; }
  }
  if (notifIds) {
    fetch('get_notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notif_id: parseInt(notifIds.split(',')[0]) }) }).catch(() => { });
    element.classList.remove('unread');
    const badge = document.getElementById('notifBadge');
    if (badge) { const count = Math.max(0, parseInt(badge.textContent || '0') - 1); badge.textContent = count; if (count === 0) badge.style.display = 'none'; }
  }
  if (navigationUrl && navigationUrl !== '#') {
    if (navigationUrl.startsWith('#')) { const el = document.getElementById(navigationUrl.substring(1)); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.boxShadow = '0 0 0 2px var(--accent)'; setTimeout(() => el.style.boxShadow = '', 1500); } }
    else { window.location.href = navigationUrl; }
  }
  if (!hasMultiple) { document.getElementById('notifDropdown').style.display = 'none'; notifOpen = false; }
}

let pvOffset = 0;
let pvHasMore = false;
let pvLoading = false;

function renderProfileViewItem(view) {
  const likelyTag = view.is_ip_matched
    ? '<span style="font-size:9.5px;font-weight:700;color:var(--amber);background:var(--amber-soft);padding:1px 7px;border-radius:8px;margin-left:5px;text-transform:uppercase;letter-spacing:.03em;">Likely</span>'
    : '';
  return `<div class="follow-item"><div class="follow-info" ${view.is_registered ? `onclick="location.href='/profile/${view.viewer_username}'"` : ''}><div class="f-avatar">${view.viewer_avatar ? `<img src="${esc(view.viewer_avatar)}" alt="">` : `<i class="fa-solid ${view.is_registered ? 'fa-user' : 'fa-globe'}"></i>`}</div><div><div class="follow-name">${view.is_registered ? esc(view.viewer_name) : 'Guest user'}${view.viewer_is_verified ? ' <i class="fa-solid fa-circle-check" style="color:var(--accent);font-size:11px;"></i>' : ''}${likelyTag}</div><div class="follow-uname">${view.is_registered ? `@${esc(view.viewer_username)}` : 'Not logged in'}${view.viewer_country ? ` · ${esc(view.viewer_country)}` : ''}</div><div style="font-size:10.5px;color:var(--text-3);margin-top:2px;">Viewed ${toLocalShort(view.viewed_at)}</div></div></div></div>`;
}

async function openProfileViewsModal() {
  const modal = document.getElementById('profileViewsModal');
  const content = document.getElementById('profileViewsContent');
  modal.style.display = 'flex'; modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  content.innerHTML = '<div style="text-align:center;padding:34px;">Loading views…</div>';
  pvOffset = 0; pvHasMore = false; pvLoading = false;
  try {
    const response = await fetch(`get_profile_views?user_id=${CFG.profileUid}&offset=0`);
    const data = await response.json();
    if (!data.success) { content.innerHTML = '<div style="text-align:center;padding:34px;color:var(--red);">Failed to load</div>'; return; }
    if (!data.is_owner_verified) {
      content.innerHTML = `<div style="text-align:center;padding:16px 4px;"><i class="fa-solid fa-eye" style="font-size:34px;color:var(--text-3);margin-bottom:14px;"></i><div style="font-size:30px;font-weight:800;margin-bottom:6px;">${data.view_count}</div><div style="color:var(--text-3);margin-bottom:24px;">people viewed your profile</div><div style="background:var(--accent-soft);border:1px solid #d7e4fd;border-radius:16px;padding:22px;margin-bottom:14px;"><div style="font-size:15px;font-weight:800;margin-bottom:7px;color:var(--accent);"><i class="fa-solid fa-star"></i> Get verified</div><div style="font-size:13px;margin-bottom:16px;color:var(--text-2);">See exactly who viewed your profile</div><button onclick="location.href='verify-info'" style="background:var(--accent);color:#fff;border:none;padding:11px 24px;border-radius:30px;font-weight:700;cursor:pointer;">Verify now</button></div><p style="font-size:11px;color:var(--text-3);">Verified members can see names, usernames, and countries of profile viewers</p></div>`;
    } else if (data.views.length === 0) {
      content.innerHTML = '<div style="text-align:center;padding:34px;color:var(--text-3);">No profile views yet</div>';
    } else {
      pvOffset = data.next_offset ?? data.views.length;
      pvHasMore = !!data.has_more;
      content.innerHTML = `<div style="margin-bottom:18px;text-align:center;"><span style="background:var(--accent-soft);padding:6px 15px;border-radius:20px;font-size:12px;color:var(--accent);font-weight:700;">Total views: ${data.total_views}</span></div><div class="follow-list" id="profileViewsList">${data.views.map(renderProfileViewItem).join('')}</div><div class="load-more-wrap" id="profileViewsLoadMoreWrap" style="${pvHasMore ? '' : 'display:none;'}"><button class="btn-load-more" id="profileViewsLoadMoreBtn" onclick="loadMoreProfileViews()">View more</button><div class="load-spinner" id="profileViewsSpinner"></div></div>`;
    }
  } catch (err) { content.innerHTML = '<div style="text-align:center;padding:34px;color:var(--red);">Error loading views</div>'; }
}

async function loadMoreProfileViews() {
  if (pvLoading || !pvHasMore) return;
  pvLoading = true;
  const btn = document.getElementById('profileViewsLoadMoreBtn');
  const spin = document.getElementById('profileViewsSpinner');
  if (btn) btn.style.display = 'none';
  if (spin) spin.style.display = 'block';
  try {
    const response = await fetch(`get_profile_views?user_id=${CFG.profileUid}&offset=${pvOffset}`);
    const data = await response.json();
    if (!data.success || !data.is_owner_verified) throw new Error(data.error || 'Failed to load');
    const list = document.getElementById('profileViewsList');
    if (list) list.insertAdjacentHTML('beforeend', data.views.map(renderProfileViewItem).join(''));
    pvOffset = data.next_offset ?? (pvOffset + data.views.length);
    pvHasMore = !!data.has_more;
    const wrap = document.getElementById('profileViewsLoadMoreWrap');
    if (!pvHasMore && wrap) wrap.style.display = 'none';
  } catch (err) {
    toast('Failed to load more: ' + err.message, 'error');
  } finally {
    pvLoading = false;
    if (spin) spin.style.display = 'none';
    if (btn && pvHasMore) btn.style.display = 'inline-block';
  }
}

function closeProfileViewsModal(e) {
  const modal = document.getElementById('profileViewsModal');
  if (!e || e.target === modal || (e.target.classList && e.target.closest('.modal-close'))) { modal.style.display = 'none'; modal.classList.remove('open'); document.body.style.overflow = ''; }
}

function closeNotifNamesModal(e) {
  const m = document.getElementById('notifNamesModal');
  if (!e || e.target === m) { m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = ''; }
}

async function toggleLike(imgId, btn) {
  if (!CFG.currentUid) { toast('Log in to like photos', 'error'); location.href = 'login'; return; }
  const action = btn.classList.contains('liked') ? 'unlike' : 'like';
  try {
    const res = await fetch('like_action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image_id: imgId, action }) });
    const r = await res.json();
    if (r.success) {
      btn.classList.toggle('liked', action === 'like');
      btn.querySelector('.like-icon').innerHTML = `<i class="fa-${action === 'like' ? 'solid' : 'regular'} fa-heart"></i>`;
      const span = document.getElementById(`like-count-${imgId}`);
      if (span) span.textContent = r.likes_count.toLocaleString();
    } else toast('Error: ' + r.error, 'error');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function toggleActivityMenu() {
  const menu = document.getElementById('activityMenu');
  if (!menu) return;
  menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
}
document.addEventListener('click', function (e) {
  const menu = document.getElementById('activityMenu');
  if (menu && !e.target.closest('#activityMenu') && !e.target.closest('[data-activity-toggle]')) {
    menu.style.display = 'none';
  }
});

function openSocialGateModal() {
  const m = document.getElementById('socialGateModal');
  if (!m) return;
  m.style.display = 'flex';
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeSocialGateModal() {
  const m = document.getElementById('socialGateModal');
  if (!m) return;
  m.style.display = 'none';
  m.classList.remove('open');
  document.body.style.overflow = '';
}

function openEmailVerifiedModal() {
  const m = document.getElementById('emailVerifiedModal');
  if (!m) return;
  m.style.display = 'flex';
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeEmailVerifiedModal() {
  const m = document.getElementById('emailVerifiedModal');
  if (!m) return;
  m.style.display = 'none';
  m.classList.remove('open');
  document.body.style.overflow = '';
}
async function emailVerifiedChoice(makePublic) {
  const csrf = document.querySelector('input[name=csrf_token]')?.value || '';
  const fd = new FormData();
  fd.set('csrf_token', csrf);
  fd.set('is_public', makePublic ? '1' : '0');
  try {
    const res = await fetch('/update_email_privacy', { method: 'POST', body: fd });
    const r = await res.json();
    if (r.success) {
      toast(makePublic ? 'Email set to public' : 'Email kept private', 'success');
      closeEmailVerifiedModal();
      setTimeout(() => location.reload(), 800);
    } else {
      toast(r.error || 'Could not save your choice.', 'error');
    }
  } catch (err) {
    toast('Could not save your choice: ' + err.message, 'error');
  }
}

function applyBannerDisplay(bannerId, url) {
  const container = document.getElementById('bannerContainer');
  if (!container) return;
  if (bannerId === 1) {
    container.innerHTML = '<iframe src="photozone_banner" style="width:100%;height:100%;border:none;position:absolute;top:0;left:0;"></iframe>';
  } else if (bannerId === 2 && url) {
    container.innerHTML = `<img src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover;position:absolute;top:0;left:0;">`;
  } else {
    container.innerHTML = '';
  }
}

function updateBannerSelectionUI(bannerId) {
  const opt1 = document.getElementById('bannerOption1');
  const optCustom = document.getElementById('bannerOptionCustom');
  const optNone = document.getElementById('bannerOptionNone');
  if (opt1) opt1.classList.toggle('selected', bannerId === 1);
  if (optCustom) optCustom.classList.toggle('selected', bannerId === 2);
  if (optNone) optNone.classList.toggle('selected', bannerId === 0);
}

function loadBanner() {
  applyBannerDisplay(CFG.selectedBanner, CFG.bannerImage);
}

function openBannerModal() {
  const modal = document.getElementById('bannerModal');
  if (!modal) return;
  modal.style.display = 'flex'; modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  updateBannerSelectionUI(CFG.selectedBanner);
}

function closeBannerModal(e) {
  const modal = document.getElementById('bannerModal');
  if (!modal) return;
  if (!e || e.target === modal || (e.target.classList && e.target.closest('.modal-close'))) { modal.style.display = 'none'; modal.classList.remove('open'); document.body.style.overflow = ''; }
}

async function selectBanner(bannerId, url) {
  try {
    const payload = { banner_id: bannerId };
    if (bannerId === 2 && url) payload.banner_url = url;
    const response = await fetch('update_banner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await response.json();
    if (result.success) {
      CFG.selectedBanner = bannerId;
      if (bannerId === 2 && url) CFG.bannerImage = url;
      applyBannerDisplay(bannerId, url || CFG.bannerImage);
      updateBannerSelectionUI(bannerId);
      toast(bannerId === 0 ? 'Banner removed' : 'Banner applied', 'success');
    } else { toast('Error: ' + result.error, 'error'); }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
  closeBannerModal();
}

async function handleBannerUpload(input) {
  const file = input.files[0];
  if (!file) return;
  if (!isAllowedImageFile(file)) { toast('Please choose a JPG, PNG, or HEIC/HEIF image', 'error'); input.value = ''; return; }
  if (file.size > 20 * 1024 * 1024) { toast('File too large — max 20 MB', 'error'); input.value = ''; return; }
  const url = URL.createObjectURL(file);
  input.value = '';
  openCropModal(url, CFG.bannerRatio, 'banner', async (canvas) => {
    URL.revokeObjectURL(url);
    if (isUploading) return;
    isUploading = true;
    const statusEl = document.getElementById('bannerUploadStatus');
    statusEl.style.display = 'block';
    statusEl.innerHTML = '<i class="fa-solid fa-arrow-up-from-bracket fa-fade"></i> Uploading…';
    try {
      const blob = await canvasToWebPSized(canvas, 1024 * 1024);
      const key = `${CFG.bannerFolder}/${CFG.username}_banner_${CFG.bannerSuffix}.webp`;
      const fd = new FormData(); fd.append('file', blob, 'banner.webp'); fd.append('type', 'banner'); fd.append('key', key);
      const res = await fetch('https://img.photozonegraphy.com/', { method: 'POST', body: fd });
      if (!res.ok) throw new Error(`upload failed (${res.status})`);
      const result = await res.json();
      if (!result.url) throw new Error('no URL returned');
      const versioned = result.url + '?v=' + Date.now();
      await selectBanner(2, versioned);
    } catch (err) { toast('Upload failed: ' + err.message, 'error'); }
    finally { statusEl.style.display = 'none'; isUploading = false; }
  });
}

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/heic', 'image/heif'];
const ALLOWED_IMAGE_EXT = ['png', 'jpg', 'jpeg', 'heic', 'heif'];

function isAllowedImageFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.type && ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) return true;
  return ALLOWED_IMAGE_EXT.includes(ext);
}

function drawToCanvas(source, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

let cropperInstance = null;
let cropCallback = null;

function openCropModal(imageUrl, aspectRatio, kind, callback) {
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
  cropCallback = callback;
  const modal = document.getElementById('cropModal');
  const img = document.getElementById('cropImg');
  const title = document.getElementById('cropModalTitle');
  const note = document.getElementById('cropRatioNote');

  if (title) title.innerHTML = kind === 'banner'
    ? '<i class="fa-solid fa-crop"></i> Crop your banner'
    : '<i class="fa-solid fa-crop"></i> Crop your photo';
  if (note) note.innerHTML = kind === 'banner'
    ? '<i class="fa-solid fa-circle-info"></i> Cropped to your profile\u2019s banner shape, so it fits perfectly with no stretching.'
    : '<i class="fa-solid fa-circle-info"></i> Cropped to a square for your profile photo.';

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

async function deleteImage(imgId, btn) {
  if (!confirm('Delete this photo? This cannot be undone.')) return;
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
  try {
    const res = await fetch('delete_image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image_id: imgId }) });
    const r = await res.json();
    if (r.success) {
      const card = document.getElementById(`image-${imgId}`);
      if (card) { card.style.opacity = '0'; card.style.transform = 'scale(0.9)'; card.style.transition = '0.3s'; setTimeout(() => card.remove(), 300); }
      toast('Photo deleted', 'success');
    } else { toast('Error: ' + r.error, 'error'); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete'; }
  } catch (err) { toast('Error: ' + err.message, 'error'); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-trash"></i> Delete'; }
}

async function markAllNotifsRead() {
  try {
    const res = await fetch('get_notifications?mark_read=1');
    const r = await res.json();
    if (r.success) {
      document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
      const badge = document.getElementById('notifBadge');
      if (badge) { badge.textContent = '0'; badge.style.display = 'none'; }
      toast('All notifications marked as read', 'success');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

(function fixNotifDropdown() { const dropdown = document.getElementById('notifDropdown'); if (dropdown && dropdown.parentElement !== document.body) { document.body.appendChild(dropdown); } })();

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(syncMeta, 1000);
  applyLocalTimes();
  initScrollAnimations();
  trackProfileView();
  loadBanner();
  if (CFG.hasAnySocialLink === false) openSocialGateModal();
  if (CFG.emailJustVerified) openEmailVerifiedModal();
});

setInterval(() => { if (!document.hidden) syncMeta(); }, 2 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncMeta(); });
setInterval(() => { if (notifOpen && !document.hidden) loadNotifications(); }, 60000);

window.addEventListener('click', e => { const dd = document.getElementById('notifDropdown'); const nb = e.target.closest('.icon-btn'); if (dd && notifOpen && !dd.contains(e.target) && (!nb || nb.getAttribute('title') !== 'Notifications')) { dd.style.display = 'none'; notifOpen = false; } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeLightbox(); closeDetailModal(); closeListModal(); closeNotifNamesModal(); closeBannerModal(); closeProfileViewsModal(); closeSearchModal();
    closeShareModal(); closeCreateAlbumModal(); closeAlbumModal(); closePinPickerModal(); closeAddToAlbumPicker();
    if (notifOpen) { document.getElementById('notifDropdown').style.display = 'none'; notifOpen = false; }
  }
});

/* =========================================================================
   PROFILE EXPANSION — tabs, share/QR, pins, albums, stats & certificates.
   Added on top of the existing profile.js above; nothing above this line
   was changed except the Escape-key handler just above.
   ========================================================================= */

/* ---- Tabs (query-string only, no page reload, no new rewrite rules) --- */
function switchProfileTab(tab, pushHistory = true) {
  document.querySelectorAll('.profile-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.profile-tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tab);
  });
  if (pushHistory) {
    const url = new URL(window.location.href);
    if (tab === 'photos') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);
    window.history.pushState({ tab }, '', url);
  }
  if (tab === 'stats') {
    loadApprovalRate();
    if (CFG.certificatesVisible && !window._pzgCertLoaded) loadProfileCertificates();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.profile-tab').forEach(btn => {
    btn.addEventListener('click', () => switchProfileTab(btn.dataset.tab));
  });
  // If the page loaded directly on the stats tab (query string present on
  // first load), trigger its lazy data the same way a click would.
  if (CFG.activeTab === 'stats') {
    loadApprovalRate();
    if (CFG.certificatesVisible) loadProfileCertificates();
  }
});

window.addEventListener('popstate', () => {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab') || 'photos';
  switchProfileTab(tab, false);
});

/* ---- Approval rate (lazy — only fetched when Stats tab is actually opened) */
function loadApprovalRate() {
  const card = document.getElementById('approvalRateCard');
  if (!card || card.dataset.loaded === 'true') return;
  fetch(`get_profile_stats?user_id=${CFG.profileUid}`)
    .then(r => r.json())
    .then(data => {
      if (!data.success) throw new Error();
      const rate = data.approval_rate;
      const numEl = card.querySelector('.stat-card-num');
      if (rate.rate === null) {
        numEl.textContent = '—';
        card.querySelector('.stat-card-label').lastChild.textContent = ' Not enough data yet';
      } else {
        numEl.textContent = rate.rate + '%';
      }
      card.dataset.loaded = 'true';
    })
    .catch(() => {
      const numEl = card.querySelector('.stat-card-num');
      if (numEl) numEl.textContent = '—';
    });
}

/* ---- Share / QR modal ---- */
let _shareQrDrawn = false;
function openShareModal() {
  const m = document.getElementById('shareModal');
  if (!m) return;
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (!_shareQrDrawn) { drawShareQr(); _shareQrDrawn = true; }
}
function closeShareModal(e) {
  const m = document.getElementById('shareModal');
  if (!m) return;
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = '';
  }
}
function drawShareQr() {
  const canvas = document.getElementById('shareQrCanvas');
  if (!canvas || typeof qrcode === 'undefined') { setTimeout(drawShareQr, 150); return; }
  try {
    const qr = qrcode(0, 'M');
    qr.addData(CFG.shareUrl);
    qr.make();
    const size = 220, mod = qr.getModuleCount();
    const cell = Math.floor(size / mod);
    canvas.width = canvas.height = cell * mod;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#14171f';
    for (let r = 0; r < mod; r++) {
      for (let c = 0; c < mod; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  } catch (e) { console.warn('QR error:', e); }
}
function copyShareLink() {
  const input = document.getElementById('shareLinkInput');
  input.select();
  navigator.clipboard?.writeText(CFG.shareUrl).then(() => toast('Link copied', 'success'))
    .catch(() => { document.execCommand('copy'); toast('Link copied', 'success'); });
}
function downloadShareQr() {
  const canvas = document.getElementById('shareQrCanvas');
  if (!canvas) return;
  // Re-render at a larger, print-quality size for the download rather
  // than saving the small on-screen canvas.
  const size = 1000;
  const bigCanvas = document.createElement('canvas');
  bigCanvas.width = bigCanvas.height = size;
  const ctx = bigCanvas.getContext('2d');
  try {
    const qr = qrcode(0, 'M');
    qr.addData(CFG.shareUrl);
    qr.make();
    const mod = qr.getModuleCount();
    const cell = Math.floor(size / mod);
    bigCanvas.width = bigCanvas.height = cell * mod;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, bigCanvas.width, bigCanvas.height);
    ctx.fillStyle = '#14171f';
    for (let r = 0; r < mod; r++) {
      for (let c = 0; c < mod; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
    const a = document.createElement('a');
    a.href = bigCanvas.toDataURL('image/png');
    a.download = `${CFG.username}_profile_qr.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) { toast('Could not generate QR download', 'error'); }
}

/* ---- Pinned images picker ---- */
let _pinPickerSelected = [];
let _pinPickerOffset = 0;

function openPinPickerModal() {
  const m = document.getElementById('pinPickerModal');
  if (!m) return;
  _pinPickerSelected = [...CFG.pinnedImageIds];
  _pinPickerOffset = 0;
  document.getElementById('pinPickerGrid').innerHTML = '';
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  loadPinPickerImages();
}
function closePinPickerModal(e) {
  const m = document.getElementById('pinPickerModal');
  if (!m) return;
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = '';
  }
}
function loadPinPickerImages() {
  fetch(`get_eligible_images?offset=${_pinPickerOffset}`)
    .then(r => r.json())
    .then(data => {
      if (!data.success) return;
      const grid = document.getElementById('pinPickerGrid');
      data.images.forEach(img => {
        const selected = _pinPickerSelected.includes(img.id);
        const div = document.createElement('div');
        div.className = 'pin-pick-item' + (selected ? ' selected' : '');
        div.dataset.imgId = img.id;
        div.innerHTML = `<img src="${esc(img.image_url)}" alt="${esc(img.title || '')}" loading="lazy"><div class="pin-pick-check"><i class="fa-solid fa-check"></i></div>`;
        div.onclick = () => togglePinPick(img.id, div);
        grid.appendChild(div);
      });
      _pinPickerOffset += data.images.length;
    });
}
function togglePinPick(imgId, el) {
  const idx = _pinPickerSelected.indexOf(imgId);
  if (idx > -1) {
    _pinPickerSelected.splice(idx, 1);
    el.classList.remove('selected');
  } else {
    if (_pinPickerSelected.length >= 3) { toast('You can pin up to 3 photos', 'info'); return; }
    _pinPickerSelected.push(imgId);
    el.classList.add('selected');
  }
}
async function savePinnedSelection() {
  try {
    const res = await fetch('update_pinned_images', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, image_ids: _pinPickerSelected })
    });
    const r = await res.json();
    if (r.success) {
      toast('Pinned photos updated', 'success');
      closePinPickerModal();
      setTimeout(() => location.reload(), 700);
    } else {
      toast(r.error || 'Could not save pins', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

/* ---- Albums ---- */
function openCreateAlbumModal() {
  const m = document.getElementById('createAlbumModal');
  if (!m) return;
  document.getElementById('newAlbumTitle').value = '';
  document.getElementById('newAlbumDescription').value = '';
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCreateAlbumModal(e) {
  const m = document.getElementById('createAlbumModal');
  if (!m) return;
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = '';
  }
}
async function submitCreateAlbum(e) {
  e.preventDefault();
  const title = document.getElementById('newAlbumTitle').value.trim();
  const description = document.getElementById('newAlbumDescription').value.trim();
  if (!title) { toast('Album title is required', 'error'); return; }
  try {
    const res = await fetch('albums_ajax?action=create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, title, description: description || null })
    });
    const r = await res.json();
    if (r.success) {
      toast('Album created', 'success');
      closeCreateAlbumModal();
      setTimeout(() => location.reload(), 500);
    } else {
      toast(r.error || 'Could not create album', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

let _currentAlbumId = null;
function openAlbumModal(albumId, title) {
  _currentAlbumId = albumId;
  const m = document.getElementById('albumModal');
  if (!m) return;
  document.getElementById('albumModalTitle').innerHTML = `<i class="fa-solid fa-layer-group"></i> ${esc(title)}`;
  document.getElementById('albumModalGrid').innerHTML = '<div style="padding:30px;text-align:center;color:var(--text-3);">Loading…</div>';
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  fetch(`albums_ajax?action=list_images&album_id=${albumId}&offset=0`)
    .then(r => r.json())
    .then(data => {
      const grid = document.getElementById('albumModalGrid');
      if (!data.success || !data.images.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-title">No photos in this album yet</div></div>';
        return;
      }
      grid.innerHTML = data.images.map(img => `
        <div class="album-modal-item">
          <img src="${esc(img.image_url)}" alt="${esc(img.title || '')}" loading="lazy" onclick="openImageDetail(${img.image_id})">
          ${CFG.isOwner ? `<button class="album-remove-btn" onclick="removeFromCurrentAlbum(${img.image_id}, this)" title="Remove from album"><i class="fa-solid fa-xmark"></i></button>` : ''}
        </div>
      `).join('');
    })
    .catch(() => { document.getElementById('albumModalGrid').innerHTML = '<div style="padding:30px;text-align:center;color:var(--red);">Failed to load</div>'; });
}
function closeAlbumModal(e) {
  const m = document.getElementById('albumModal');
  if (!m) return;
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = '';
  }
}
async function removeFromCurrentAlbum(imageId, btnEl) {
  if (!_currentAlbumId) return;
  try {
    const res = await fetch('albums_ajax?action=remove_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, album_id: _currentAlbumId, image_id: imageId })
    });
    const r = await res.json();
    if (r.success) {
      btnEl.closest('.album-modal-item').remove();
      toast('Removed from album', 'success');
    } else {
      toast(r.error || 'Could not remove image', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}
async function confirmDeleteCurrentAlbum() {
  if (!_currentAlbumId) return;
  if (!confirm('Delete this album? Photos inside it are not deleted, only the album itself.')) return;
  try {
    const res = await fetch('albums_ajax?action=delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, album_id: _currentAlbumId })
    });
    const r = await res.json();
    if (r.success) {
      toast('Album deleted', 'success');
      closeAlbumModal();
      setTimeout(() => location.reload(), 500);
    } else {
      toast(r.error || 'Could not delete album', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

let _addToAlbumOffset = 0;
function openAddToAlbumPicker() {
  const m = document.getElementById('addToAlbumPickerModal');
  if (!m || !_currentAlbumId) return;
  _addToAlbumOffset = 0;
  document.getElementById('addToAlbumGrid').innerHTML = '';
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  loadMoreAddToAlbumImages();
}
function closeAddToAlbumPicker(e) {
  const m = document.getElementById('addToAlbumPickerModal');
  if (!m) return;
  if (!e || e.target === m || (e.target.classList && e.target.closest('.modal-close'))) {
    m.style.display = 'none'; m.classList.remove('open'); document.body.style.overflow = '';
  }
}
function loadMoreAddToAlbumImages() {
  fetch(`get_eligible_images?offset=${_addToAlbumOffset}`)
    .then(r => r.json())
    .then(data => {
      if (!data.success) return;
      const grid = document.getElementById('addToAlbumGrid');
      data.images.forEach(img => {
        const div = document.createElement('div');
        div.className = 'pin-pick-item';
        div.innerHTML = `<img src="${esc(img.image_url)}" alt="${esc(img.title || '')}" loading="lazy"><div class="pin-pick-check"><i class="fa-solid fa-plus"></i></div>`;
        div.onclick = () => addImageToCurrentAlbum(img.id, div);
        grid.appendChild(div);
      });
      _addToAlbumOffset += data.images.length;
      document.getElementById('addToAlbumLoadMoreWrap').style.display = data.has_more ? 'flex' : 'none';
    });
}
async function addImageToCurrentAlbum(imageId, el) {
  try {
    const res = await fetch('albums_ajax?action=add_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, album_id: _currentAlbumId, image_id: imageId })
    });
    const r = await res.json();
    if (r.success) {
      el.classList.add('selected');
      el.onclick = null;
      toast('Added to album', 'success');
    } else {
      toast(r.error || 'Could not add image', 'error');
    }
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

/* ---- Profile-embedded certificates (Stats & Certificates tab) ---- */
let _profileCertOffset = 0;
function loadProfileCertificates() {
  const grid = document.getElementById('profileCertGrid');
  if (!grid) return;
  window._pzgCertLoaded = true;
  fetch(`profile_certificates_ajax?username=${encodeURIComponent(CFG.username)}&offset=${_profileCertOffset}`)
    .then(r => r.json())
    .then(data => {
      if (!data.success) throw new Error();
      if (_profileCertOffset === 0 && !data.certificates.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-title">No certificates yet</div></div>';
        document.getElementById('profileCertLoadMoreWrap').style.display = 'none';
        return;
      }
      data.certificates.forEach(c => {
        const card = document.createElement('div');
        card.className = 'mc-card';
        card.innerHTML = `
          <div class="mc-card-img-wrap" onclick="openProfileCertModal('${esc(c.certificate_id)}', '${esc(c.certificate_type)}', '${esc(c.event_name)}', '${esc(c.event_date || '')}', '${esc(c.image_url)}', '${esc(c.verify_url)}')">
            <img src="${esc(c.image_url)}" alt="${esc(c.certificate_type)} — ${esc(c.event_name)}" loading="lazy">
          </div>
          <div class="mc-card-body">
            <div class="mc-card-type">${esc(c.certificate_type)}</div>
            <div class="mc-card-event">${esc(c.event_name)}</div>
          </div>`;
        grid.appendChild(card);
      });
      _profileCertOffset += data.certificates.length;
      document.getElementById('profileCertLoadMoreWrap').style.display = data.has_more ? 'flex' : 'none';
    })
    .catch(() => { grid.innerHTML = '<div style="padding:30px;text-align:center;color:var(--red);">Failed to load certificates</div>'; });
}
function openProfileCertModal(certId, type, event, date, imageUrl, verifyUrl) {
  // Reuses the existing detail-modal shell already on the page for a
  // lightweight lightbox rather than introducing a second modal system.
  const m = document.getElementById('detailModal');
  const c = document.getElementById('detailContent');
  if (!m || !c) { window.open(verifyUrl, '_blank'); return; }
  m.style.display = 'flex'; m.classList.add('open');
  document.body.style.overflow = 'hidden';
  c.innerHTML = `
    <div style="padding:20px;text-align:center;">
      <img src="${esc(imageUrl)}" alt="${esc(type)}" style="max-width:100%;border-radius:12px;margin-bottom:14px;">
      <h3 style="margin-bottom:6px;">${esc(type)}</h3>
      <p style="color:var(--text-3);margin-bottom:14px;">${esc(event)}${date ? ' · ' + esc(date) : ''}</p>
      <a href="${esc(verifyUrl)}" target="_blank" rel="noopener" class="btn-edit" style="text-decoration:none;display:inline-flex;">Verify page</a>
    </div>`;
}

/* IntersectionObserver-based lazy image loading for album/certificate
   grids that get populated dynamically — reuses the same 'loading=lazy'
   attribute approach as the rest of the page rather than a second
   scroll-tracking system, since browsers handle native lazy-loading for
   dynamically-inserted <img> tags the same as static ones. */

/* ---- Archive trigger on the Photos tab (owner only) --------------------- */
async function archiveImageFromProfile(imageId, btnEl) {
  if (!confirm('Archive this photo? It will be hidden from your public profile grid but keeps its real status everywhere else — you can unarchive it anytime from Settings.')) return;
  btnEl.disabled = true;
  const orig = btnEl.innerHTML;
  btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
  try {
    const res = await fetch('update_archive_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csrf_token: CFG.csrfToken, image_id: imageId, archived: true })
    });
    const r = await res.json();
    if (r.success) {
      const card = document.getElementById(`image-${imageId}`);
      if (card) { card.style.opacity = '0'; card.style.transform = 'scale(0.9)'; card.style.transition = '0.3s'; setTimeout(() => card.remove(), 300); }
      toast('Photo archived — manage it anytime from Settings', 'success');
    } else {
      toast(r.error || 'Could not archive photo', 'error');
      btnEl.disabled = false; btnEl.innerHTML = orig;
    }
  } catch (err) {
    toast('Error: ' + err.message, 'error');
    btnEl.disabled = false; btnEl.innerHTML = orig;
  }
}

