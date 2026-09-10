(function () {
  'use strict';
  const CFG = window.PZG_REVIEWS;
  if (!CFG) return;

  const feedEl = document.getElementById('reviewsFeed');
  const loadMoreWrap = document.getElementById('loadMoreWrap');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const emptyState = document.getElementById('emptyState');
  const sortSelect = document.getElementById('sortSelect');
  const countrySelect = document.getElementById('countrySelect');
  const toastEl = document.getElementById('toast');

  let currentOffset = 0;
  let currentSort = CFG.sort;
  let currentCountry = CFG.country;
  let loadedReviews = {}; // id -> review object, for edit-form prefill

  function esc(s) {
    return (s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function toast(msg, isError) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' error' : '');
    setTimeout(() => { toastEl.className = 'toast'; }, 3200);
  }

  function starsHtml(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) html += `<i class="fa-${i <= rating ? 'solid' : 'regular'} fa-star"></i>`;
    return html;
  }

  function avatarHtml(review, sizeClass) {
    if (review.profile_image) {
      return `<img class="${sizeClass}" src="${esc(review.profile_image)}" alt="${esc(review.full_name)}">`;
    }
    return `<div class="${sizeClass}"><i class="fa-solid fa-user"></i></div>`;
  }

  function renderReplyNode(reply, reviewId, depth) {
    const canReplyHere = CFG.isLoggedIn; // permission is also enforced server-side
    const badge = reply.author_role === 'admin' ? '<span class="reply-badge">PhotoZone Graphy</span>' : '';
    let html = `
      <div class="reply" data-reply-id="${reply.id}">
        <div class="reply-head">
          ${avatarHtml(reply, 'reply-avatar')}
          <span class="reply-name">${esc(reply.full_name)}</span>
          ${badge}
        </div>
        <div class="reply-body">${esc(reply.body).replace(/\n/g, '<br>')}</div>
        ${canReplyHere ? `<div style="margin:6px 0 0 39px;"><button class="rc-actions-inline-reply-btn" data-review-id="${reviewId}" data-parent-id="${reply.id}" style="background:none;border:none;color:var(--ink-3);font-size:11.5px;font-weight:700;cursor:pointer;padding:0;">Reply</button></div>
        <div class="reply-form" data-parent-id="${reply.id}">
          <textarea placeholder="Write a reply..." maxlength="2000"></textarea>
          <button data-review-id="${reviewId}" data-parent-id="${reply.id}">Post</button>
        </div>` : ''}
      </div>`;
    if (reply.children && reply.children.length) {
      html += `<div class="reply-children">`;
      reply.children.forEach(child => { html += renderReplyNode(child, reviewId, depth + 1); });
      html += `</div>`;
    }
    return html;
  }

  function renderReview(review) {
    loadedReviews[review.id] = review;
    const pendingBadge = review.has_pending_edit
      ? `<div class="rc-pending-badge"><i class="fa-solid fa-hourglass-half"></i> Edit pending approval</div>`
      : '';
    const ownerActions = review.is_owner ? `
      <button class="rc-edit-btn" data-review-id="${review.id}"><i class="fa-solid fa-pen"></i> Edit</button>
      <button class="rc-delete-btn" data-review-id="${review.id}"><i class="fa-solid fa-trash"></i> Delete</button>
    ` : (CFG.isAdmin ? `<button class="rc-delete-btn" data-review-id="${review.id}"><i class="fa-solid fa-trash"></i> Delete</button>` : '');
    const replyBtn = review.can_reply ? `<button class="rc-reply-toggle-btn" data-review-id="${review.id}"><i class="fa-regular fa-comment"></i> Reply</button>` : '';

    let repliesHtml = '';
    if (review.replies && review.replies.length) {
      repliesHtml = `<div class="replies">` + review.replies.map(r => renderReplyNode(r, review.id, 0)).join('') + `</div>`;
    } else {
      repliesHtml = `<div class="replies" style="display:none;"></div>`;
    }

    return `
      <div class="review-card" id="review-${review.id}" data-review-id="${review.id}">
        <div class="rc-head">
          ${avatarHtml(review, 'rc-avatar')}
          <div>
            <div class="rc-name">${esc(review.full_name)}</div>
            <div class="rc-meta">${review.country ? `<i class="fa-solid fa-location-dot"></i> ${esc(review.country)}` : ''}</div>
          </div>
          <div class="rc-stars">${starsHtml(review.rating)}</div>
        </div>
        <div class="rc-comment" data-comment-display>${esc(review.comment).replace(/\n/g, '<br>')}</div>
        ${pendingBadge}
        <div class="rc-actions">
          ${ownerActions}
          ${replyBtn}
        </div>
        <div class="reply-form top-level-reply-form" data-review-id="${review.id}" style="display:none;">
          <textarea placeholder="Write a reply..." maxlength="2000"></textarea>
          <button data-review-id="${review.id}">Post</button>
        </div>
        ${repliesHtml}
      </div>
    `;
  }

  function renderReviews(reviews, append) {
    const html = reviews.map(renderReview).join('');
    if (append) feedEl.insertAdjacentHTML('beforeend', html);
    else feedEl.innerHTML = html;
    attachFeedListeners();
    emptyState.style.display = (feedEl.children.length === 0) ? 'block' : 'none';
  }

  function updateAggregateDisplay(stats) {
    document.getElementById('aggScore').textContent = stats.review_count > 0 ? stats.avg_rating.toFixed(1) : '—';
    document.getElementById('aggCount').textContent = `${stats.review_count.toLocaleString()} review${stats.review_count !== 1 ? 's' : ''}`;
    document.getElementById('aggStars').innerHTML = starsHtml(Math.round(stats.avg_rating));
  }

  async function fetchPage(offset, append) {
    const params = new URLSearchParams({ action: 'list', offset, sort: currentSort, country: currentCountry });
    const res = await fetch(`reviews_ajax?${params.toString()}`);
    const data = await res.json();
    if (!data.ok) { toast('Could not load reviews.', true); return; }
    renderReviews(data.reviews, append);
    currentOffset = offset + data.reviews.length;
    loadMoreWrap.style.display = data.has_more ? 'block' : 'none';
  }

  function reload() {
    currentOffset = 0;
    fetchPage(0, false);
  }

  /* ── Initial render from server-side payload (no extra round-trip) ── */
  renderReviews(CFG.initialReviews, false);
  currentOffset = CFG.initialReviews.length;
  loadMoreWrap.style.display = CFG.hasMore ? 'block' : 'none';
  updateAggregateDisplay(CFG.aggStats);

  loadMoreBtn.addEventListener('click', () => fetchPage(currentOffset, true));
  sortSelect.addEventListener('change', () => { currentSort = sortSelect.value; reload(); });
  countrySelect.addEventListener('change', () => { currentCountry = countrySelect.value; reload(); });

  /* ── Star picker (write form) ── */
  const starPicker = document.getElementById('starPicker');
  if (starPicker) {
    const ratingInput = document.getElementById('ratingInput');
    const submitBtn = document.getElementById('submitReviewBtn');
    const commentInput = document.getElementById('commentInput');
    function refreshStars(val) {
      starPicker.querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.val, 10) <= val);
      });
    }
    function refreshSubmitState() {
      submitBtn.disabled = !(parseInt(ratingInput.value, 10) > 0 && commentInput.value.trim().length > 0);
    }
    starPicker.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        ratingInput.value = b.dataset.val;
        refreshStars(parseInt(b.dataset.val, 10));
        refreshSubmitState();
      });
    });
    commentInput.addEventListener('input', refreshSubmitState);

    document.getElementById('reviewForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      submitBtn.disabled = true;
      const fd = new FormData(this);
      fd.append('action', 'submit');
      try {
        const res = await fetch('reviews_ajax', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.ok) {
          toast(data.message);
          document.getElementById('formArea').innerHTML = `
            <div class="write-cta"><div class="already-reviewed">
              <i class="fa-solid fa-circle-check" style="color:var(--accent);"></i> Thank you — your review is awaiting approval.
            </div></div>`;
        } else if (data.error === 'already_reviewed') {
          toast(data.message, true);
        } else {
          toast(data.error || 'Something went wrong.', true);
          submitBtn.disabled = false;
        }
      } catch (err) {
        toast('Network error — please try again.', true);
        submitBtn.disabled = false;
      }
    });
  }

  /* ── Edit / Delete / Restore / Reply — event delegation on the feed ── */
  function attachFeedListeners() {
    feedEl.querySelectorAll('.rc-edit-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.dataset.reviewId;
        const review = loadedReviews[id];
        const card = document.getElementById(`review-${id}`);
        const display = card.querySelector('[data-comment-display]');
        if (card.querySelector('.rc-edit-form')) return; // already open
        const formHtml = `
          <div class="rc-edit-form" style="margin-top:12px;">
            <textarea style="width:100%;min-height:100px;padding:10px 12px;border-radius:10px;border:1px solid var(--border);font-family:inherit;font-size:14px;">${esc(review.comment)}</textarea>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button class="btn-submit rc-edit-save-btn" data-review-id="${id}" style="padding:8px 18px;font-size:13px;">Save edit</button>
              <button class="rc-edit-cancel-btn" style="background:none;border:1px solid var(--border);border-radius:999px;padding:8px 18px;font-size:13px;font-weight:700;cursor:pointer;">Cancel</button>
            </div>
          </div>`;
        display.insertAdjacentHTML('afterend', formHtml);
        card.querySelector('.rc-edit-cancel-btn').addEventListener('click', () => card.querySelector('.rc-edit-form').remove());
        card.querySelector('.rc-edit-save-btn').addEventListener('click', async function () {
          const newText = card.querySelector('.rc-edit-form textarea').value.trim();
          if (!newText) return;
          const fd = new FormData();
          fd.append('action', 'edit');
          fd.append('review_id', id);
          fd.append('comment', newText);
          fd.append('csrf_token', CFG.csrfToken);
          const res = await fetch('reviews_ajax', { method: 'POST', body: fd });
          const data = await res.json();
          if (data.ok) {
            toast(data.message);
            card.querySelector('.rc-edit-form').remove();
            if (!card.querySelector('.rc-pending-badge')) {
              display.insertAdjacentHTML('afterend', `<div class="rc-pending-badge"><i class="fa-solid fa-hourglass-half"></i> Edit pending approval</div>`);
            }
          } else {
            toast(data.error || 'Could not save edit.', true);
          }
        });
      });
    });

    feedEl.querySelectorAll('.rc-delete-btn').forEach(btn => {
      btn.addEventListener('click', async function () {
        if (!confirm('Delete this review?')) return;
        const id = this.dataset.reviewId;
        const fd = new FormData();
        fd.append('action', 'delete');
        fd.append('review_id', id);
        fd.append('csrf_token', CFG.csrfToken);
        const res = await fetch('reviews_ajax', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.ok) {
          toast(data.message);
          document.getElementById(`review-${id}`).remove();
        } else {
          toast(data.error || 'Could not delete.', true);
        }
      });
    });

    feedEl.querySelectorAll('.rc-reply-toggle-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.dataset.reviewId;
        const form = feedEl.querySelector(`.top-level-reply-form[data-review-id="${id}"]`);
        form.style.display = form.style.display === 'none' ? 'flex' : 'none';
        if (form.style.display === 'flex') form.querySelector('textarea').focus();
      });
    });

    feedEl.querySelectorAll('.rc-actions-inline-reply-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const parentId = this.dataset.parentId;
        const form = feedEl.querySelector(`.reply-form[data-parent-id="${parentId}"]`);
        form.style.display = form.style.display === 'none' || !form.style.display ? 'flex' : 'none';
        if (form.style.display === 'flex') form.querySelector('textarea').focus();
      });
    });

    feedEl.querySelectorAll('.reply-form button, .top-level-reply-form button').forEach(btn => {
      btn.addEventListener('click', async function () {
        const reviewId = this.dataset.reviewId;
        const parentId = this.dataset.parentId || '';
        const form = this.closest('.reply-form') || this.closest('.top-level-reply-form');
        const textarea = form.querySelector('textarea');
        const body = textarea.value.trim();
        if (!body) return;

        const fd = new FormData();
        fd.append('action', 'reply');
        fd.append('review_id', reviewId);
        if (parentId) fd.append('parent_reply_id', parentId);
        fd.append('body', body);
        fd.append('csrf_token', CFG.csrfToken);

        const res = await fetch('reviews_ajax', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.ok) {
          textarea.value = '';
          const card = document.getElementById(`review-${reviewId}`);
          let repliesContainer = card.querySelector('.replies');
          if (repliesContainer.style.display === 'none') {
            repliesContainer.style.display = 'block';
          }
          const newHtml = renderReplyNode(data.reply, reviewId, 0);
          if (parentId) {
            const parentNode = card.querySelector(`.reply[data-reply-id="${parentId}"]`);
            let childrenWrap = parentNode.querySelector('.reply-children');
            if (!childrenWrap) {
              childrenWrap = document.createElement('div');
              childrenWrap.className = 'reply-children';
              parentNode.appendChild(childrenWrap);
            }
            childrenWrap.insertAdjacentHTML('beforeend', newHtml);
          } else {
            repliesContainer.insertAdjacentHTML('beforeend', newHtml);
          }
          form.style.display = 'none';
          attachFeedListeners();
        } else {
          toast(data.error || 'Could not post reply.', true);
        }
      });
    });
  }
})();
