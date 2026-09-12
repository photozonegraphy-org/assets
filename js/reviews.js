(function () {
  'use strict';
  const CFG = window.PZG_REVIEWS;
  if (!CFG) return;

  const COMMENT_TRUNCATE_AT = 320; // chars — beyond this, show "Read more"
  const REPLY_TRUNCATE_AT = 220;

  const feedEl = document.getElementById('reviewsFeed');
  const loadMoreWrap = document.getElementById('loadMoreWrap');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const emptyState = document.getElementById('emptyState');
  const sortSelect = document.getElementById('sortSelect');
  const countrySelect = document.getElementById('countrySelect');
  const filterCount = document.getElementById('filterCount');
  const toastEl = document.getElementById('toast');

  let currentOffset = 0;      // how many reviews have been fetched so far
  let currentSort = CFG.sort;
  let currentCountry = CFG.country;
  let loadedReviews = {};     // id -> review object, for edit-form prefill

  function esc(s) {
    return (s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function toast(msg, isError) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' error' : '');
    setTimeout(() => { toastEl.className = 'toast'; }, 3200);
  }

  function profileUrl(username) {
    return '/profile/' + encodeURIComponent(username);
  }

  function starsHtml(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) html += `<i class="fa-${i <= rating ? 'solid' : 'regular'} fa-star"></i>`;
    return html;
  }

  function avatarHtml(person, sizeClass) {
    const inner = person.profile_image
      ? `<img class="${sizeClass}" src="${esc(person.profile_image)}" alt="${esc(person.full_name)}">`
      : `<div class="${sizeClass}"><i class="fa-solid fa-user"></i></div>`;
    return `<a class="rc-avatar-link" href="${profileUrl(person.username)}">${inner}</a>`;
  }

  /* ── Read-more truncation, shared by review comments and replies ── */
  function truncatedBodyHtml(fullText, limit, kind, ownerId) {
    const safe = esc(fullText).replace(/\n/g, '<br>');
    if (fullText.length <= limit) {
      return `<div class="${kind}-comment-inner">${safe}</div>`;
    }
    // Truncate on the plain text, then re-escape, so we never cut mid-entity.
    const shortPlain = fullText.slice(0, limit).replace(/\s+\S*$/, ''); // trim trailing partial word
    const shortSafe = esc(shortPlain).replace(/\n/g, '<br>') + '&hellip;';
    const fullId = `${kind}-full-${ownerId}`;
    return `
      <div class="${kind}-comment-inner" data-truncated="true">
        <span class="short-text">${shortSafe}</span>
        <span class="full-text" style="display:none;">${safe}</span>
      </div>
      <button type="button" class="${kind === 'rc' ? 'rc-readmore-btn' : 'reply-readmore-btn'}" data-target="${fullId}">Read more</button>
    `;
  }

  function renderReplyNode(reply, reviewId, depth) {
    const canReplyHere = CFG.isLoggedIn;
    const badge = reply.author_role === 'admin' ? '<span class="reply-badge">PhotoZone Graphy</span>' : '';
    const bodyHtml = truncatedBodyHtml(reply.body, REPLY_TRUNCATE_AT, 'reply', reply.id);
    let html = `
      <div class="reply" data-reply-id="${reply.id}">
        <div class="reply-head">
          ${avatarHtml(reply, 'reply-avatar')}
          <a class="reply-name-link" href="${profileUrl(reply.username)}">${esc(reply.full_name)}</a>
          ${badge}
        </div>
        <div class="reply-body">${bodyHtml}</div>
        ${canReplyHere ? `<button type="button" class="reply-inline-btn" data-review-id="${reviewId}" data-parent-id="${reply.id}">Reply</button>
        <div class="reply-form" data-parent-id="${reply.id}">
          <textarea placeholder="Write a reply..." maxlength="2000"></textarea>
          <button type="button" class="btn-fill" data-review-id="${reviewId}" data-parent-id="${reply.id}">Post</button>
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
      <button type="button" class="rc-edit-btn" data-review-id="${review.id}"><i class="fa-solid fa-pen"></i> Edit</button>
      <button type="button" class="rc-delete-btn danger" data-review-id="${review.id}"><i class="fa-solid fa-trash"></i> Delete</button>
    ` : (CFG.isAdmin ? `<button type="button" class="rc-delete-btn danger" data-review-id="${review.id}"><i class="fa-solid fa-trash"></i> Delete</button>` : '');
    const replyBtn = review.can_reply ? `<button type="button" class="rc-reply-toggle-btn" data-review-id="${review.id}"><i class="fa-regular fa-comment"></i> Reply</button>` : '';

    let repliesHtml = '';
    if (review.replies && review.replies.length) {
      repliesHtml = `<div class="replies">` + review.replies.map(r => renderReplyNode(r, review.id, 0)).join('') + `</div>`;
    } else {
      repliesHtml = `<div class="replies" style="display:none;"></div>`;
    }

    const commentHtml = truncatedBodyHtml(review.comment, COMMENT_TRUNCATE_AT, 'rc', review.id);

    return `
      <div class="review-card" id="review-${review.id}" data-review-id="${review.id}">
        <div class="rc-head">
          ${avatarHtml(review, 'rc-avatar')}
          <div class="rc-identity">
            <a class="rc-name-link" href="${profileUrl(review.username)}">${esc(review.full_name)}</a>
            <div class="rc-username"><a href="${profileUrl(review.username)}">@${esc(review.username)}</a></div>
            ${review.country ? `<div class="rc-meta-row"><span class="rc-country"><i class="fa-solid fa-location-dot"></i> ${esc(review.country)}</span></div>` : ''}
          </div>
          <div class="rc-stars">${starsHtml(review.rating)}</div>
        </div>
        <div class="rc-comment" data-comment-display>${commentHtml}</div>
        ${pendingBadge}
        <div class="rc-actions">
          ${ownerActions}
          ${replyBtn}
        </div>
        <div class="reply-form top-level-reply-form" data-review-id="${review.id}" style="display:none;">
          <textarea placeholder="Write a reply..." maxlength="2000"></textarea>
          <button type="button" class="btn-fill" data-review-id="${review.id}">Post</button>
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

  /* ── Pagination: first "Load more" click asks the server to skip the
     PZG_REVIEWS_INITIAL_COUNT already rendered, using the SAME 'offset'
     query param reviews_ajax.php already supports — it doesn't care
     whether the offset came from a page of 2 or a page of 50, it's just
     "skip N approved reviews matching this filter". Subsequent clicks
     advance by however many rows actually came back. ── */
  async function fetchPage(offset, append) {
    const params = new URLSearchParams({ action: 'list', offset, sort: currentSort, country: currentCountry });
    const res = await fetch(`reviews_ajax?${params.toString()}`);
    const data = await res.json();
    if (!data.ok) { toast('Could not load reviews.', true); return; }
    renderReviews(data.reviews, append);
    currentOffset = offset + data.reviews.length;
    loadMoreWrap.style.display = data.has_more ? 'block' : 'none';
    if (typeof data.total === 'number') {
      filterCount.textContent = `${data.total.toLocaleString()} review${data.total !== 1 ? 's' : ''}`;
    }
  }

  function reload() {
    currentOffset = 0;
    fetchPage(0, false);
  }

  /* ── Initial render from server-side payload (first paint, no extra round-trip) ── */
  renderReviews(CFG.initialReviews, false);
  currentOffset = CFG.initialReviews.length;
  loadMoreWrap.style.display = CFG.hasMore ? 'block' : 'none';
  updateAggregateDisplay(CFG.aggStats);

  loadMoreBtn.addEventListener('click', () => fetchPage(currentOffset, true));
  sortSelect.addEventListener('change', () => { currentSort = sortSelect.value; reload(); });
  countrySelect.addEventListener('change', () => { currentCountry = countrySelect.value; reload(); });

  /* ── Read more / show less (comments + replies), event-delegated ── */
  feedEl.addEventListener('click', function (e) {
    const btn = e.target.closest('.rc-readmore-btn, .reply-readmore-btn');
    if (!btn) return;
    const container = btn.previousElementSibling;
    const shortSpan = container.querySelector('.short-text');
    const fullSpan = container.querySelector('.full-text');
    const isCollapsed = fullSpan.style.display === 'none';
    shortSpan.style.display = isCollapsed ? 'none' : 'inline';
    fullSpan.style.display = isCollapsed ? 'inline' : 'none';
    btn.textContent = isCollapsed ? 'Show less' : 'Read more';
  });

  /* ── 2-step write form ── */
  const starPicker = document.getElementById('starPicker');
  if (starPicker) {
    const ratingInput = document.getElementById('ratingInput');
    const starLabel = document.getElementById('starLabel');
    const toStep2Btn = document.getElementById('toStep2Btn');
    const backToStep1Btn = document.getElementById('backToStep1Btn');
    const submitBtn = document.getElementById('submitReviewBtn');
    const commentInput = document.getElementById('commentInput');
    const charCounter = document.getElementById('charCounter');
    const agreeTerms = document.getElementById('agreeTerms');
    const wcPanel1 = document.getElementById('wcPanel1');
    const wcPanel2 = document.getElementById('wcPanel2');
    const stepDot1 = document.getElementById('stepDot1');
    const stepDot2 = document.getElementById('stepDot2');
    const stepLine1 = document.getElementById('stepLine1');

    const RATING_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

    function refreshStars(val) {
      starPicker.querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.val, 10) <= val);
      });
      starLabel.textContent = val > 0 ? RATING_LABELS[val] : 'Tap a star to rate your experience';
      toStep2Btn.disabled = !(val > 0);
    }

    starPicker.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        ratingInput.value = b.dataset.val;
        refreshStars(parseInt(b.dataset.val, 10));
      });
    });

    function goToStep(step) {
      wcPanel1.classList.toggle('active', step === 1);
      wcPanel2.classList.toggle('active', step === 2);
      stepDot1.classList.toggle('done', step === 2);
      stepDot1.classList.toggle('current', step === 1);
      stepDot2.classList.toggle('current', step === 2);
      stepLine1.classList.toggle('done', step === 2);
    }

    toStep2Btn.addEventListener('click', () => goToStep(2));
    backToStep1Btn.addEventListener('click', () => goToStep(1));

    function refreshCounter() {
      const len = commentInput.value.length;
      charCounter.textContent = `${len} / 2000`;
      charCounter.className = 'char-counter' + (len > 1800 ? ' over' : (len > 1500 ? ' warn' : ''));
      submitBtn.disabled = !(len > 0 && parseInt(ratingInput.value, 10) > 0 && agreeTerms.checked);
    }
    commentInput.addEventListener('input', refreshCounter);
    agreeTerms.addEventListener('change', refreshCounter);

    document.getElementById('reviewForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      submitBtn.disabled = true;
      const fd = new FormData(this);
      fd.append('action', 'submit');
      try {
        const res = await fetch('reviews_ajax', { method: 'POST', body: fd });
        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch (parseErr) {
          console.error('Non-JSON response from reviews_ajax:', rawText);
          toast(`Server error (HTTP ${res.status}). Please try again.`, true);
          submitBtn.disabled = false;
          return;
        }
        if (data.ok) {
          toast(data.message);
          document.getElementById('formArea').innerHTML = `
            <div class="write-card"><div class="write-card-body">
              <div class="already-reviewed">
                <i class="fa-solid fa-circle-check"></i>
                <span>Thank you — your review is awaiting approval.</span>
              </div>
            </div></div>`;
        } else if (data.error === 'already_reviewed') {
          toast(data.message, true);
        } else {
          toast(data.error || 'Something went wrong.', true);
          submitBtn.disabled = false;
        }
      } catch (err) {
        toast('Network error: ' + err.message, true);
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
        if (card.querySelector('.rc-edit-form')) return;
        const formHtml = `
          <div class="rc-edit-form">
            <textarea>${esc(review.comment)}</textarea>
            <div class="rc-edit-form-actions">
              <button type="button" class="btn-fill rc-edit-save-btn" data-review-id="${id}">Save edit</button>
              <button type="button" class="btn-out rc-edit-cancel-btn">Cancel</button>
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

    feedEl.querySelectorAll('.reply-inline-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const parentId = this.dataset.parentId;
        const form = feedEl.querySelector(`.reply-form[data-parent-id="${parentId}"]`);
        form.style.display = (form.style.display === 'none' || !form.style.display) ? 'flex' : 'none';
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
          const repliesContainer = card.querySelector('.replies');
          if (repliesContainer.style.display === 'none') repliesContainer.style.display = 'block';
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
