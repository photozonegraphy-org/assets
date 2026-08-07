(function () {
    'use strict';

    var CFG = window.PH_CONFIG || {};
    var grid        = document.getElementById('phGrid');
    var sentinel     = document.getElementById('phLoadSentinel');
    var spinner      = document.getElementById('phLoadingSpinner');
    var endMsg       = document.getElementById('phEndMsg');
    var resultLabel  = document.getElementById('phResultLabel');
    var searchInput  = document.getElementById('phSearchInput');
    var searchClear  = document.getElementById('phSearchClear');
    var viewBtns     = document.querySelectorAll('.ph-view-btn');

    var state = {
        view: CFG.initialView || 'all',
        query: CFG.initialSearch || '',
        page: 1,
        hasMore: !!CFG.hasMoreInitial,
        isLoading: false,
        requestToken: 0
    };

    var VIEW_LABELS = {
        all: 'All Photographers',
        pro: 'Pro Members',
        most_liked: 'Most Liked',
        most_followers: 'Most Followers',
        recent: 'Recently Joined'
    };

    function escHtml(s) {
        var d = document.createElement('div');
        d.textContent = s == null ? '' : s;
        return d.innerHTML;
    }

    function cardHtml(u) {
        var tier = u.is_lifetime ? 'lifetime' : (u.pro_active ? 'pro' : 'standard');
        var badge = '';
        if (tier === 'lifetime') {
            badge = '<span class="ph-badge badge-lifetime"><i class="fa-solid fa-crown"></i> Lifetime</span>';
        } else if (tier === 'pro') {
            badge = '<span class="ph-badge badge-pro"><i class="fa-solid fa-bolt"></i> Pro</span>';
        }

        var bannerHtml = u.banner_image
            ? '<img src="' + escHtml(u.banner_image) + '" alt="" loading="lazy" decoding="async">'
            : '<div class="ph-card-banner-fallback"></div>';

        var avatarHtml = u.profile_image
            ? '<img src="' + escHtml(u.profile_image) + '" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML=\'<i class=&quot;fa-solid fa-camera&quot;></i>\';">'
            : '<i class="fa-solid fa-camera"></i>';

        var countryHtml = u.country
            ? '<div class="ph-card-country"><i class="fa-solid fa-location-dot"></i> ' + escHtml(u.country) + '</div>'
            : '';

        var isFollowing = !!u.is_following;
        var followClass = isFollowing ? 'ph-follow-btn following' : 'ph-follow-btn';
        var followIcon  = isFollowing ? 'fa-solid fa-check' : 'fa-solid fa-user-plus';
        var followText  = isFollowing ? 'Following' : 'Follow';

        var followBtnHtml = '';
        if (CFG.isLoggedIn && u.id !== CFG.currentUserId) {
            followBtnHtml =
                '<button type="button" class="' + followClass + '" data-uid="' + u.id + '" ' +
                'onclick="event.preventDefault();event.stopPropagation();phToggleFollow(' + u.id + ',this);">' +
                '<i class="' + followIcon + '"></i> <span>' + followText + '</span></button>';
        } else if (!CFG.isLoggedIn) {
            followBtnHtml =
                '<button type="button" class="ph-follow-btn" data-uid="' + u.id + '" ' +
                'onclick="event.preventDefault();event.stopPropagation();window.location.href=\'/auth/login\';">' +
                '<i class="fa-solid fa-user-plus"></i> <span>Follow</span></button>';
        }

        return (
            '<a href="/profile/' + encodeURIComponent(u.username) + '" class="ph-card tier-' + tier + '" data-uid="' + u.id + '">' +
                '<div class="ph-card-banner">' + bannerHtml + '</div>' +
                '<div class="ph-card-body">' +
                    '<div class="ph-card-avatar">' + avatarHtml + '</div>' +
                    badge +
                    '<div class="ph-card-name">' + escHtml(u.full_name) + '</div>' +
                    countryHtml +
                    followBtnHtml +
                '</div>' +
            '</a>'
        );
    }

    function skeletonHtml(n) {
        var out = '';
        for (var i = 0; i < n; i++) {
            out +=
                '<div class="ph-skel ph-skel-shimmer">' +
                    '<div class="ph-skel-banner"></div>' +
                    '<div class="ph-skel-body">' +
                        '<div class="ph-skel-avatar"></div>' +
                        '<div class="ph-skel-line" style="width:60%;height:13px;"></div>' +
                        '<div class="ph-skel-line" style="width:40%;"></div>' +
                    '</div>' +
                '</div>';
        }
        return out;
    }

    function buildUrl(page) {
        var params = new URLSearchParams();
        params.set('view', state.view);
        if (state.query) params.set('q', state.query);
        params.set('page', page);
        return 'photographers_ajax?' + params.toString();
    }

    function fetchPage(page, append) {
        if (state.isLoading) return;
        state.isLoading = true;
        var myToken = ++state.requestToken;

        if (append) {
            spinner.style.display = 'flex';
        } else {
            grid.innerHTML = skeletonHtml(10);
            endMsg.style.display = 'none';
        }

        fetch(buildUrl(page))
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (myToken !== state.requestToken) return; // stale response from an earlier filter/search
                if (!data.success) return;

                if (!append) grid.innerHTML = '';

                if (!data.users.length && !append) {
                    grid.innerHTML =
                        '<div class="ph-empty">' +
                            '<div class="ph-empty-icon"><i class="fa-solid fa-camera-retro"></i></div>' +
                            '<p class="ph-empty-title">No photographers found</p>' +
                            '<p class="ph-empty-sub">Try a different search or browse all photographers.</p>' +
                        '</div>';
                } else {
                    var html = '';
                    data.users.forEach(function (u) { html += cardHtml(u); });
                    grid.insertAdjacentHTML('beforeend', html);
                }

                state.hasMore = !!data.has_more;
                state.page = page;
                endMsg.style.display = (!state.hasMore && data.users.length) ? 'block' : 'none';
            })
            .catch(function () {
                if (myToken !== state.requestToken) return;
                if (!append) {
                    grid.innerHTML = '<div class="ph-empty"><p class="ph-empty-title">Something went wrong</p><p class="ph-empty-sub">Please try again.</p></div>';
                }
            })
            .finally(function () {
                if (myToken === state.requestToken) {
                    state.isLoading = false;
                    spinner.style.display = 'none';
                }
            });
    }

    function switchView(newView) {
        if (newView === state.view && !state.query) return;
        state.view = newView;
        state.query = '';
        state.page = 1;
        searchInput.value = '';
        if (searchClear) searchClear.style.display = 'none';

        viewBtns.forEach(function (b) {
            var active = b.getAttribute('data-view') === newView;
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        resultLabel.textContent = VIEW_LABELS[newView] || 'Photographers';

        history.replaceState(null, '', '/photographers?view=' + encodeURIComponent(newView));
        fetchPage(1, false);
    }

    function runSearch(q) {
        q = q.trim();
        state.query = q;
        state.page = 1;

        if (q) {
            viewBtns.forEach(function (b) {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            resultLabel.textContent = 'Search results for "' + q + '"';
            history.replaceState(null, '', '/photographers?q=' + encodeURIComponent(q));
        } else {
            viewBtns.forEach(function (b) {
                var active = b.getAttribute('data-view') === state.view;
                b.classList.toggle('active', active);
                b.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            resultLabel.textContent = VIEW_LABELS[state.view] || 'Photographers';
            history.replaceState(null, '', '/photographers?view=' + encodeURIComponent(state.view));
        }

        if (searchClear) searchClear.style.display = q ? 'inline-flex' : 'none';
        fetchPage(1, false);
    }

    // ---- View button clicks ----
    viewBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            switchView(btn.getAttribute('data-view'));
        });
    });

    // ---- Search (debounced) ----
    if (searchInput) {
        var debounceTimer = null;
        searchInput.addEventListener('input', function () {
            clearTimeout(debounceTimer);
            var v = searchInput.value;
            debounceTimer = setTimeout(function () { runSearch(v); }, 320);
        });
        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                clearTimeout(debounceTimer);
                runSearch(searchInput.value);
            }
        });
    }
    if (searchClear) {
        searchClear.addEventListener('click', function () {
            searchInput.value = '';
            runSearch('');
        });
    }

    // ---- Infinite scroll ----
    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting && state.hasMore && !state.isLoading) {
                fetchPage(state.page + 1, true);
            }
        });
    }, { rootMargin: '400px 0px' });

    if (sentinel) observer.observe(sentinel);

    // ---- Follow toggle ----
    window.phToggleFollow = function (uid, btn) {
        if (!CFG.isLoggedIn) {
            window.location.href = '/auth/login';
            return;
        }
        if (btn.disabled) return;
        btn.disabled = true;

        var isFollowing = btn.classList.contains('following');
        var action = isFollowing ? 'unfollow' : 'follow';

        fetch('toggle_follow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'user_id=' + encodeURIComponent(uid) + '&action=' + action
        })
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (!data.success) throw new Error('toggle failed');
                var nowFollowing = action === 'follow';
                btn.classList.toggle('following', nowFollowing);
                var icon = btn.querySelector('i');
                var label = btn.querySelector('span');
                if (nowFollowing) {
                    icon.className = 'fa-solid fa-check';
                    label.textContent = 'Following';
                } else {
                    icon.className = 'fa-solid fa-user-plus';
                    label.textContent = 'Follow';
                }
            })
            .catch(function () {
                // silently no-op on failure; button just re-enables
            })
            .finally(function () {
                btn.disabled = false;
            });
    };

    // If the page loaded with a search query already in the URL, reflect it in the view tabs.
    if (state.query) {
        viewBtns.forEach(function (b) {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
    }
})();
