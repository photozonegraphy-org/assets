/* ==========================================================================
   home.js — PhotoZone Graphy home page
   Served from https://cdn.photozonegraphy.com/js/home.js
   ========================================================================== */

(function () {
    const CFG = window.HOME_CFG || {};
    const BASE_URL = CFG.baseUrl || '';
    const CSRF = CFG.csrfToken;
    const GRID_THRESHOLD = CFG.gridThreshold || 10;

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

    function profileUrl(username) {
        return BASE_URL + '/profile/' + encodeURIComponent(username);
    }

    /* ======================================================================
       LIGHTBOX — replaces navigating to /gallery when a feed image is
       clicked. The full post (caption, tags, camera info) is already
       inline in the feed card, so this is purely a "see it bigger" view.
       ====================================================================== */
    const lightbox = document.getElementById('homeLightbox');
    const lightboxImg = document.getElementById('homeLightboxImg');
    const lightboxClose = document.getElementById('homeLightboxClose');

    function openLightbox(imgUrl, altText) {
        if (!lightbox || !lightboxImg) return;
        lightboxImg.src = imgUrl;
        lightboxImg.alt = altText || '';
        lightbox.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove('open');
        document.body.style.overflow = '';
    }
    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightbox) lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLightbox(); });

    /* ======================================================================
       FEED
       ====================================================================== */
    const feedRoot = document.getElementById('feedRoot');
    const sentinel = document.getElementById('feedSentinel');
    const endMsg = document.getElementById('feedEndMsg');

    if (feedRoot) {
        let nextStage = feedRoot.dataset.nextStage || 'personalized';
        let nextOffset = parseInt(feedRoot.dataset.nextOffset || '0', 10);
        let hasMore = feedRoot.dataset.hasMore === '1';
        let renderedCount = parseInt(feedRoot.dataset.renderedCount || '0', 10);
        let isLoading = false;

        function fillTimestamps(scope) {
            (scope || document).querySelectorAll('.feed-card-time[data-ts]').forEach(function (el) {
                if (el.textContent) return;
                const ts = parseInt(el.dataset.ts, 10);
                if (ts) el.textContent = timeAgo(ts);
            });
        }

        function imageUrl(img) {
            if (img.short_code) return BASE_URL + '/gallery/' + img.short_code;
            return BASE_URL + '/gallery?id=' + img.id;
        }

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
            const permalink = imageUrl(img);

            const article = document.createElement('article');
            article.className = 'feed-card';
            article.dataset.id = img.id;
            article.dataset.source = img._source || '';
            article.dataset.permalink = permalink;

            article.innerHTML =
                '<div class="feed-card-hd">' +
                '<a href="' + profileUrl(img.username) + '" class="feed-card-ava">' + avatarHtml + '</a>' +
                '<div class="feed-card-hd-text">' +
                '<a href="' + profileUrl(img.username) + '" class="feed-card-name">' + eh(img.full_name) + '</a>' +
                '<div class="feed-card-sub">' +
                (img.country ? '<span><i class="fa-solid fa-location-dot"></i> ' + eh(img.country) + '</span>' : '') +
                '<span class="feed-card-time" data-ts="' + img.created_timestamp + '"></span>' +
                '</div></div></div>' +
                '<div class="feed-card-img-wrap" data-action="open-lightbox" role="button" tabindex="0" aria-label="View full size">' +
                '<img class="feed-card-img" src="' + eh(img.image_url) + '" alt="' + eh(img.alt_text || img.title || ('Photo by ' + img.full_name)) + '" loading="lazy" decoding="async">' +
                '</div>' +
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
            const TRUNCATE_AT = 220;
            const needsMore = visualsText.length > TRUNCATE_AT;
            const truncated = needsMore ? visualsText.slice(0, TRUNCATE_AT) + '…' : visualsText;
            slot.outerHTML =
                '<div class="feed-card-visuals' + (needsMore ? ' is-collapsed' : '') + '" data-full="' + eh(visualsText) + '">' +
                '<div class="feed-visuals-hd"><i class="fa-solid fa-sparkles"></i> AI description</div>' +
                '<p class="feed-visuals-text">' + eh(truncated) + '</p>' +
                (needsMore ? '<button type="button" class="feed-visuals-more" data-action="expand-visuals">Read more</button>' : '') +
                '</div>';
        }

        function wireCardActions(scope) {
            scope.querySelectorAll('[data-action="open-lightbox"]').forEach(function (el) {
                if (el.dataset.bound) return;
                el.dataset.bound = '1';
                const open = function () {
                    const img = el.querySelector('img');
                    if (img) openLightbox(img.src, img.alt);
                };
                el.addEventListener('click', open);
                el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
            });
            scope.querySelectorAll('[data-action="like"]').forEach(function (btn) {
                if (btn.dataset.bound) return;
                btn.dataset.bound = '1';
                btn.addEventListener('click', function (e) { e.preventDefault(); toggleLike(btn); });
            });
            scope.querySelectorAll('[data-action="copy"]').forEach(function (btn) {
                if (btn.dataset.bound) return;
                btn.dataset.bound = '1';
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    const card = btn.closest('.feed-card');
                    const url = card ? (BASE_URL + card.dataset.permalink) : '';
                    if (url && navigator.clipboard) {
                        navigator.clipboard.writeText(url).then(function () { showToast('Link copied!'); }).catch(function () {});
                    }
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
                    wrap.classList.remove('is-collapsed');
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

        wireCardActions(feedRoot);
        fillTimestamps(feedRoot);
        setFeedMode();

        if (sentinel) {
            const obs = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) loadNextPage();
            }, { rootMargin: '400px' });
            obs.observe(sentinel);
        }
    }

    /* ======================================================================
       SUGGESTED FOR YOU — "See more" pagination
       ====================================================================== */
    const suggestRow = document.getElementById('suggestRow');
    const suggestSeeMoreBtn = document.getElementById('suggestSeeMoreBtn');

    if (suggestRow) {
        let suggestOffset = parseInt(suggestRow.dataset.offset || '0', 10);
        const suggestPageSize = parseInt(suggestRow.dataset.pageSize || CFG.suggestPageSize || '8', 10);
        let suggestLoading = false;

        // Show "See more" only once we know there might be more than the
        // first page — a cheap heuristic: if the first page came back full
        // (exactly pageSize items), assume more might exist. The endpoint's
        // has_more flag is authoritative for every click after that.
        if (suggestRow.children.length >= suggestPageSize && suggestSeeMoreBtn) {
            suggestSeeMoreBtn.style.display = '';
        }

        function buildSuggestCard(p) {
            const tier = p.is_lifetime ? 'lifetime' : (p.is_pro_active ? 'pro' : 'standard');
            const url = profileUrl(p.username);
            const avatarHtml = p.profile_image
                ? '<img src="' + eh(p.profile_image) + '" alt="' + eh(p.full_name) + '" loading="lazy">'
                : '<i class="fa-solid fa-user"></i>';
            const sub = p.follower_count > 0
                ? p.follower_count.toLocaleString() + ' follower' + (p.follower_count !== 1 ? 's' : '')
                : (p.country ? eh(p.country) : 'New photographer');

            const card = document.createElement('div');
            card.className = 'suggest-card';
            card.dataset.uid = p.id;
            card.innerHTML =
                '<a href="' + url + '" class="suggest-card-ava tier-' + tier + '">' + avatarHtml +
                (p.is_verified ? '<span class="suggest-verified-dot"><i class="fa-solid fa-circle-check"></i></span>' : '') +
                '</a>' +
                '<a href="' + url + '" class="suggest-card-name">' + eh(p.full_name) + '</a>' +
                '<div class="suggest-card-sub">' + sub + '</div>' +
                '<button type="button" class="suggest-follow-btn" data-uid="' + p.id + '">Follow</button>';

            wireSuggestFollow(card.querySelector('.suggest-follow-btn'));
            return card;
        }

        function wireSuggestFollow(btn) {
            if (!btn || btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', function () {
                const uid = btn.dataset.uid;
                const isFollowing = btn.classList.contains('following');
                const action = isFollowing ? 'unfollow' : 'follow';
                btn.disabled = true;
                const fd = new FormData();
                fd.append('user_id', uid);
                fd.append('csrf_token', CSRF);
                fetch(BASE_URL + '/general_gallery_api?action=' + action, { method: 'POST', body: fd })
                    .then(function (r) { return r.json(); })
                    .then(function (data) {
                        btn.disabled = false;
                        if (!data.success) { showToast(data.error || 'Something went wrong'); return; }
                        btn.classList.toggle('following', action === 'follow');
                        btn.textContent = action === 'follow' ? 'Following' : 'Follow';
                    })
                    .catch(function () { btn.disabled = false; showToast('Network error'); });
            });
        }

        // Wire up follow buttons for the server-rendered first page.
        suggestRow.querySelectorAll('.suggest-follow-btn').forEach(wireSuggestFollow);

        if (suggestSeeMoreBtn) {
            suggestSeeMoreBtn.addEventListener('click', function () {
                if (suggestLoading) return;
                suggestLoading = true;
                suggestSeeMoreBtn.textContent = 'Loading…';

                fetch(BASE_URL + '/home_feed_api?action=suggested_people&offset=' + suggestOffset + '&limit=' + suggestPageSize)
                    .then(function (r) { return r.json(); })
                    .then(function (data) {
                        suggestLoading = false;
                        suggestSeeMoreBtn.textContent = 'See more';
                        if (!data.success) return;

                        data.people.forEach(function (p) {
                            suggestRow.appendChild(buildSuggestCard(p));
                        });
                        suggestOffset = data.next_offset;

                        if (!data.has_more) {
                            suggestSeeMoreBtn.style.display = 'none';
                        }
                    })
                    .catch(function () {
                        suggestLoading = false;
                        suggestSeeMoreBtn.textContent = 'See more';
                    });
            });
        }
    }
})();
