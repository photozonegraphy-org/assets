/* ==========================================================================
   home.js — PhotoZone Graphy home page (beta)
   Served from https://cdn.photozonegraphy.com/js/home.js

   Responsibilities:
     - Infinite scroll against home_feed_api.php, using the stateless
       {stage, offset} cursor the server hands back with each page.
     - Switches #feedRoot from 2-col grid mode to single-column
       Instagram-style list mode once more than `gridThreshold` cards are
       on the page (i.e. once page 2 starts loading in).
     - Per-card actions: like/unlike, copy link, report — same endpoints
       general_gallery_api.php already exposes, reused here so behavior
       (and rate limiting / auth checks) stays identical between pages.
     - Fetches GenSoki visuals in a batch per page and fills in any card
       missing them (first page already has them server-rendered).
   ========================================================================== */

(function () {
    const CFG = window.HOME_CFG || {};
    const BASE_URL = CFG.baseUrl || '';
    const CSRF = CFG.csrfToken;
    const GRID_THRESHOLD = CFG.gridThreshold || 10;

    const feedRoot = document.getElementById('feedRoot');
    const sentinel = document.getElementById('feedSentinel');
    const endMsg = document.getElementById('feedEndMsg');
    if (!feedRoot) return;

    let nextStage = feedRoot.dataset.nextStage || 'personalized';
    let nextOffset = parseInt(feedRoot.dataset.nextOffset || '0', 10);
    let hasMore = feedRoot.dataset.hasMore === '1';
    let renderedCount = parseInt(feedRoot.dataset.renderedCount || '0', 10);
    let isLoading = false;

    function eh(s) {
        if (s == null) return '';
        const d = document.createElement('div');
        d.textContent = String(s);
        return d.innerHTML;
    }

    function showToast(msg) {
        const t = document.getElementById('homeToast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 2400);
    }

    function timeAgo(ts) {
        const ms = ts * 1000;
        const diff = Date.now() - ms;
        const m = Math.floor(diff / 60000);
        const h = Math.floor(diff / 3600000);
        const d = Math.floor(diff / 86400000);
        if (m < 1) return 'Just now';
        if (m < 60) return m + 'm ago';
        if (h < 24) return h + 'h ago';
        if (d < 7) return d + 'd ago';
        return Math.floor(d / 7) + 'w ago';
    }

    function fillTimestamps(scope) {
        (scope || document).querySelectorAll('.feed-card-time[data-ts]').forEach(function (el) {
            if (el.textContent) return; // already filled (avoid re-render churn)
            const ts = parseInt(el.dataset.ts, 10);
            if (ts) el.textContent = timeAgo(ts);
        });
    }

    function imageUrl(img) {
        if (img.short_code) return BASE_URL + '/gallery/' + img.short_code;
        return BASE_URL + '/gallery?id=' + img.id;
    }
    function profileUrl(username) {
        return BASE_URL + '/profile/' + encodeURIComponent(username);
    }

    /* Mirrors includes/home_feed_card.php's markup exactly — keep both in
       sync if the card layout changes. */
    function buildFeedCard(img) {
        const cats = Array.isArray(img.categories) ? img.categories : [];
        const tags = Array.isArray(img.tags) ? img.tags : [];
        const avatarHtml = img.profile_image
            ? '<img src="' + eh(img.profile_image) + '" alt="' + eh(img.full_name) + '" loading="lazy">'
            : '<i class="fa-solid fa-user"></i>';

        const catsHtml = cats.length
            ? '<div class="feed-card-pills">' + cats.slice(0, 4).map(function (c) {
                return '<a class="feed-pill feed-pill-cat" href="' + BASE_URL + '/gallery?category=' + encodeURIComponent(c) + '">' + eh(c) + '</a>';
            }).join('') + '</div>'
            : '';
        const tagsHtml = tags.length
            ? '<div class="feed-card-pills">' + tags.slice(0, 6).map(function (t) {
                return '<a class="feed-pill feed-pill-tag" href="' + BASE_URL + '/gallery?tag=' + encodeURIComponent(t) + '">#' + eh(t) + '</a>';
            }).join('') + '</div>'
            : '';
        const cameraHtml = (img.camera_model || img.lens_model)
            ? '<div class="feed-card-camera">' +
              (img.camera_model ? '<span><i class="fa-solid fa-camera"></i> ' + eh(img.camera_model) + '</span>' : '') +
              (img.lens_model ? '<span><i class="fa-solid fa-circle-notch"></i> ' + eh(img.lens_model) + '</span>' : '') +
              '</div>'
            : '';
        const canReport = parseInt(img.user_id, 10) !== CFG.userId;

        const article = document.createElement('article');
        article.className = 'feed-card';
        article.dataset.id = img.id;
        article.dataset.source = img._source || '';

        article.innerHTML =
            '<div class="feed-card-hd">' +
            '<a href="' + profileUrl(img.username) + '" class="feed-card-ava">' + avatarHtml + '</a>' +
            '<div class="feed-card-hd-text">' +
            '<a href="' + profileUrl(img.username) + '" class="feed-card-name">' + eh(img.full_name) + '</a>' +
            '<div class="feed-card-sub">' +
            (img.country ? '<span><i class="fa-solid fa-location-dot"></i> ' + eh(img.country) + '</span>' : '') +
            '<span class="feed-card-time" data-ts="' + img.created_timestamp + '"></span>' +
            '</div></div></div>' +
            '<a href="' + imageUrl(img) + '" class="feed-card-img-wrap">' +
            '<img class="feed-card-img" src="' + eh(img.image_url) + '" alt="' + eh(img.alt_text || img.title || ('Photo by ' + img.full_name)) + '" loading="lazy" decoding="async">' +
            '</a>' +
            '<div class="feed-card-actions">' +
            '<button class="feed-action-btn feed-like-btn' + (img.user_liked ? ' liked' : '') + '" data-action="like" data-img="' + img.id + '">' +
            '<i class="fa-' + (img.user_liked ? 'solid' : 'regular') + ' fa-heart"></i>' +
            '<span class="feed-like-count">' + (img.like_count > 0 ? img.like_count.toLocaleString() : '') + '</span>' +
            '</button>' +
            '<button class="feed-action-btn" data-action="copy" data-img="' + img.id + '" title="Copy link"><i class="fa-solid fa-link"></i></button>' +
            (canReport ? '<button class="feed-action-btn" data-action="report" data-img="' + img.id + '" data-owner="' + img.user_id + '" title="Report"><i class="fa-solid fa-flag"></i></button>' : '') +
            '</div>' +
            '<div class="feed-card-body">' +
            (img.title ? '<div class="feed-card-title">' + eh(img.title) + '</div>' : '') +
            '<div class="feed-card-visuals-slot"></div>' +
            catsHtml + tagsHtml + cameraHtml +
            '</div>';

        wireCardActions(article);
        return article;
    }

    function renderVisualsInto(card, visualsText) {
        const slot = card.querySelector('.feed-card-visuals-slot');
        if (!slot || !visualsText) return;
        const truncated = visualsText.length > 160 ? visualsText.slice(0, 160) + '…' : visualsText;
        const needsMore = visualsText.length > 160;
        slot.outerHTML =
            '<div class="feed-card-visuals" data-full="' + eh(visualsText) + '">' +
            '<i class="fa-solid fa-sparkles feed-visuals-ic"></i>' +
            '<span class="feed-visuals-text">' + eh(truncated) + '</span>' +
            (needsMore ? '<button type="button" class="feed-visuals-more" data-action="expand-visuals">Read more</button>' : '') +
            '</div>';
    }

    function wireCardActions(scope) {
        scope.querySelectorAll('[data-action="like"]').forEach(function (btn) {
            if (btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                toggleLike(btn);
            });
        });
        scope.querySelectorAll('[data-action="copy"]').forEach(function (btn) {
            if (btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                copyLink(btn.dataset.img);
            });
        });
        scope.querySelectorAll('[data-action="report"]').forEach(function (btn) {
            if (btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                window.location.href = BASE_URL + '/gallery?report=' + btn.dataset.img;
            });
        });
        scope.querySelectorAll('[data-action="expand-visuals"]').forEach(function (btn) {
            if (btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', function () {
                const wrap = btn.closest('.feed-card-visuals');
                const full = wrap.dataset.full;
                const textEl = wrap.querySelector('.feed-visuals-text');
                textEl.textContent = full;
                btn.remove();
            });
        });
    }

    function toggleLike(btn) {
        const imgId = btn.dataset.img;
        const isLiked = btn.classList.contains('liked');
        const action = isLiked ? 'unlike' : 'like';
        const fd = new FormData();
        fd.append('image_id', imgId);
        fd.append('csrf_token', CSRF);
        fetch(BASE_URL + '/general_gallery_api?action=' + action, { method: 'POST', body: fd })
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (!data.success) { showToast(data.error || 'Could not update like'); return; }
                btn.classList.toggle('liked', action === 'like');
                const icon = btn.querySelector('i');
                if (icon) icon.className = 'fa-' + (action === 'like' ? 'solid' : 'regular') + ' fa-heart';
                const countEl = btn.querySelector('.feed-like-count');
                if (countEl) countEl.textContent = data.likes_count > 0 ? data.likes_count.toLocaleString() : '';
            })
            .catch(function () { showToast('Network error'); });
    }

    function copyLink(imgId) {
        const card = feedRoot.querySelector('.feed-card[data-id="' + imgId + '"]');
        const linkEl = card ? card.querySelector('.feed-card-img-wrap') : null;
        const url = linkEl ? linkEl.href : (BASE_URL + '/gallery?id=' + imgId);
        if (navigator.clipboard) {
            navigator.clipboard.writeText(url).then(function () { showToast('Link copied!'); }).catch(function () {});
        }
    }

    function setFeedMode() {
        if (renderedCount > GRID_THRESHOLD) {
            feedRoot.classList.remove('feed-grid-mode');
            feedRoot.classList.add('feed-list-mode');
        }
    }

    function fetchVisualsBatch(ids) {
        if (!ids.length) return Promise.resolve({});
        return fetch(BASE_URL + '/home_feed_api?action=visuals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: ids }),
        })
            .then(function (r) { return r.json(); })
            .then(function (data) { return (data.success && data.visuals) ? data.visuals : {}; })
            .catch(function () { return {}; });
    }

    function loadNextPage() {
        if (isLoading || !hasMore) return;
        isLoading = true;

        const spinnerRow = document.createElement('div');
        spinnerRow.className = 'feed-loading-row';
        spinnerRow.innerHTML = '<div class="feed-spinner"></div>';
        feedRoot.after(spinnerRow);

        const url = BASE_URL + '/home_feed_api?action=feed&stage=' + encodeURIComponent(nextStage) +
            '&offset=' + nextOffset + '&limit=' + (CFG.feedPageSize || 10);

        fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                spinnerRow.remove();
                if (!data.success) { isLoading = false; return; }

                nextStage = data.next_stage;
                nextOffset = data.next_offset;
                hasMore = data.has_more;

                if (!data.images.length) {
                    if (!hasMore) endMsg.classList.add('show');
                    isLoading = false;
                    return;
                }

                const cards = data.images.map(buildFeedCard);
                cards.forEach(function (c) { feedRoot.appendChild(c); });
                renderedCount += cards.length;
                setFeedMode();
                fillTimestamps(feedRoot);

                const ids = data.images.map(function (i) { return i.id; });
                fetchVisualsBatch(ids).then(function (visualsMap) {
                    cards.forEach(function (card) {
                        const id = card.dataset.id;
                        if (visualsMap[id]) renderVisualsInto(card, visualsMap[id]);
                    });
                });

                if (!hasMore) endMsg.classList.add('show');
                isLoading = false;
            })
            .catch(function () {
                spinnerRow.remove();
                isLoading = false;
            });
    }

    // Wire up actions + timestamps for the server-rendered first page.
    wireCardActions(feedRoot);
    fillTimestamps(feedRoot);
    setFeedMode();

    if (sentinel) {
        const obs = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) loadNextPage();
        }, { rootMargin: '400px' });
        obs.observe(sentinel);
    }
})();
