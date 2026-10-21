(function () {
  'use strict';

  var CFG = window.PH_CONFIG || {};
  var grid = document.getElementById('phGrid');
  var sentinel = document.getElementById('phLoadSentinel');
  var spinner = document.getElementById('phLoadingSpinner');
  var endMsg = document.getElementById('phEndMsg');
  var resultLabel = document.getElementById('phResultLabel');
  var searchInput = document.getElementById('phSearchInput');
  var searchClear = document.getElementById('phSearchClear');
  var viewBtns = document.querySelectorAll('.ph-view-btn');

  var API = 'photographers_api';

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
    verified: 'Verified',
    most_liked: 'Most Liked',
    most_followers: 'Most Followers',
    recent: 'Recently Joined'
  };

  var ICON_PERSON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  var ICON_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICON_ADD_USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="17" y1="11" x2="23" y2="11"/></svg>';
  var ICON_CROWN = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h7l-1 8 11-14h-8l1-6z"/></svg>';

  function escHtml(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }

  function altText(u) {
    var name = u.full_name || ('@' + u.username);
    return u.country
      ? 'Portrait of ' + name + ', photographer from ' + u.country + ' on PhotoZone Graphy'
      : 'Portrait of ' + name + ', photographer on PhotoZone Graphy';
  }

  function fmtCount(n) {
    n = +n || 0;
    return n >= 1e6 ? (Math.round(n / 1e5) / 10) + 'M' : n >= 1e3 ? (Math.round(n / 100) / 10) + 'k' : String(n);
  }

  function initialOf(u) {
    var s = String(u.full_name || u.username || '?').replace(/^@/, '').trim();
    return (s.charAt(0) || '?').toUpperCase();
  }

  // Mirrors pzg_render_card() in photographers.php. Keep the two in sync:
  // infinite-scroll cards and server-rendered cards must look identical.
  function cardHtml(u, source) {
    var tier = u.is_lifetime ? 'lifetime' : (u.pro_active ? 'pro' : 'standard');

    var verifiedTag = u.is_verified
      ? '<span class="ph-tag ph-tag-verified" tabindex="0">' + ICON_CHECK + '<span class="ph-tooltip">Verified photographer</span></span>'
      : '';

    var tierMarkHtml = '';
    if (tier === 'lifetime') tierMarkHtml = '<span class="ph-card-tiermark mk-lifetime">' + ICON_CHECK + ' Lifetime</span>';
    else if (tier === 'pro') tierMarkHtml = '<span class="ph-card-tiermark mk-pro">' + ICON_CROWN + ' Pro</span>';

    var photoHtml = '<span class="ph-card-initial" aria-hidden="true">' + escHtml(initialOf(u)) + '</span>' +
      (u.profile_image
        ? '<img src="' + escHtml(u.profile_image) + '" alt="' + escHtml(altText(u)) + '" loading="lazy" decoding="async" onerror="this.remove();">'
        : '');

    var loc = [u.city, u.country].filter(Boolean).join(', ');
    var countryHtml = loc ? '<div class="ph-card-country">' + ICON_PIN + ' <span>' + escHtml(loc) + '</span></div>' : '';

    var statsHtml = '';
    if ((+u.follower_count || 0) > 0 || (+u.photo_count || 0) > 0) {
      statsHtml = '<div class="ph-card-stats"><b>' + fmtCount(u.follower_count) + '</b> followers' +
        ((+u.photo_count || 0) > 0 ? ' · <b>' + fmtCount(u.photo_count) + '</b> photos' : '') + '</div>';
    }

    var srText = escHtml(u.full_name || '') +
      (u.country ? ', photographer from ' + escHtml(u.country) : ', photographer') +
      (u.is_verified ? '. Verified photographer on PhotoZone Graphy' : '') +
      (tier === 'lifetime' ? '. Lifetime member' : (tier === 'pro' ? '. Pro member' : '')) + '.';

    var cardLabel = escHtml(u.full_name || '') +
      (u.country ? ', photographer from ' + escHtml(u.country) : ', photographer') +
      (u.is_verified ? ' — Verified' : '') +
      (tier === 'lifetime' ? ' — Lifetime member' : (tier === 'pro' ? ' — Pro member' : ''));

    var isFollowing = !!u.is_following;
    var followBtnHtml = '';
    if (CFG.isLoggedIn && u.id !== CFG.currentUserId) {
      followBtnHtml =
        '<button type="button" class="ph-follow-btn' + (isFollowing ? ' following' : '') + '" data-uid="' + u.id + '" ' +
        'onclick="event.preventDefault();event.stopPropagation();phToggleFollow(' + u.id + ',this);">' +
        '<span class="ph-follow-icon">' + (isFollowing ? ICON_CHECK : ICON_ADD_USER) + '</span>' +
        '<span class="ph-follow-text">' + (isFollowing ? 'Following' : 'Follow') + '</span></button>';
    } else if (!CFG.isLoggedIn) {
      followBtnHtml =
        '<button type="button" class="ph-follow-btn" data-uid="' + u.id + '" ' +
        'onclick="event.preventDefault();event.stopPropagation();window.location.href=\'/auth/login\';">' +
        '<span class="ph-follow-icon">' + ICON_ADD_USER + '</span><span class="ph-follow-text">Follow</span></button>';
    }

    return (
      '<a href="/@' + encodeURIComponent(u.username) + '" class="ph-card tier-' + tier + (u.is_verified ? ' is-verified' : '') +
      '" style="--hue:' + ((u.id * 47) % 360) + '" data-uid="' + u.id + '" data-impression-source="' + escHtml(source || 'grid') +
      '" aria-label="' + cardLabel + '">' +
      '<div class="ph-card-photo">' + photoHtml + tierMarkHtml + '</div>' +
      '<div class="ph-card-body">' +
      '<span class="ph-sr-only">' + srText + '</span>' +
      '<div class="ph-card-name-row"><span class="ph-card-name">' + escHtml(u.full_name) + '</span>' + verifiedTag + '</div>' +
      countryHtml + statsHtml + followBtnHtml +
      '</div></a>'
    );
  }

  function skeletonHtml(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      out += '<div class="ph-skel"><div class="ph-skel-photo"></div><div class="ph-skel-body">' +
        '<div class="ph-skel-line" style="width:62%;height:13px"></div><div class="ph-skel-line" style="width:40%"></div></div></div>';
    }
    return out;
  }

  function buildUrl(page) {
    var params = new URLSearchParams();
    params.set('action', 'page');
    params.set('view', state.view);
    if (state.query) params.set('q', state.query);
    params.set('page', page);
    return API + '?' + params.toString();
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
        if (myToken !== state.requestToken) return;
        if (!data.success) return;

        if (!append) grid.innerHTML = '';

        if (!data.users.length && !append) {
          grid.innerHTML =
            '<div class="ph-empty">' +
            '<div class="ph-empty-icon">' + ICON_PERSON + '</div>' +
            '<p class="ph-empty-title">No photographers found</p>' +
            '<p class="ph-empty-sub">Try a different search or browse all photographers.</p>' +
            '</div>';
        } else {
          var cardSource = state.query ? 'search' : 'grid';
          var html = '';
          data.users.forEach(function (u) { html += cardHtml(u, cardSource); });
          grid.insertAdjacentHTML('beforeend', html);
          observeNewCards();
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

  viewBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchView(btn.getAttribute('data-view'));
    });
  });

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

  var loadMoreObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting && state.hasMore && !state.isLoading) {
        fetchPage(state.page + 1, true);
      }
    });
  }, { rootMargin: '400px 0px' });

  if (sentinel) loadMoreObserver.observe(sentinel);

  window.phToggleFollow = function (uid, btn) {
    if (!CFG.isLoggedIn) {
      window.location.href = '/auth/login';
      return;
    }
    if (btn.dataset.pending === '1') return;

    var wasFollowing = btn.classList.contains('following');
    var nowFollowing = !wasFollowing;

    applyFollowState(btn, nowFollowing);
    btn.dataset.pending = '1';

    var action = nowFollowing ? 'follow' : 'unfollow';

    fetch(API + '?action=follow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: uid, action: action })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.success) return;
        if (data && data.error === 'Already following') return;
        throw new Error((data && data.error) || 'toggle failed');
      })
      .catch(function () {
        applyFollowState(btn, wasFollowing);
      })
      .finally(function () {
        btn.dataset.pending = '0';
      });
  };

  function applyFollowState(btn, following) {
    btn.classList.toggle('following', following);
    var iconWrap = btn.querySelector('.ph-follow-icon');
    var label = btn.querySelector('.ph-follow-text');
    if (iconWrap) iconWrap.innerHTML = following ? ICON_CHECK : ICON_ADD_USER;
    if (label) label.textContent = following ? 'Following' : 'Follow';
  }

  if (state.query) {
    viewBtns.forEach(function (b) {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
  }

  // ============================================================
  // IMPRESSION TRACKING: batched and IntersectionObserver-driven.
  // A card is logged once it has been 50% visible, not merely
  // rendered. Profile clicks are sent immediately via sendBeacon so
  // they survive the page navigation.
  // ============================================================
  var impressionQueue = [];
  var impressionTimer = null;
  var loggedImpressionUids = {};

  function queueImpression(uid, eventType, source) {
    impressionQueue.push({ user_id: uid, event_type: eventType, source: source });
    if (impressionQueue.length >= 20) {
      flushImpressions();
    } else if (!impressionTimer) {
      impressionTimer = setTimeout(flushImpressions, 2000);
    }
  }

  function flushImpressions(useBeacon) {
    if (impressionTimer) { clearTimeout(impressionTimer); impressionTimer = null; }
    if (!impressionQueue.length) return;
    var items = impressionQueue;
    impressionQueue = [];

    var payload = JSON.stringify({ items: items });
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(API + '?action=log_impressions', new Blob([payload], { type: 'application/json' }));
      return;
    }
    fetch(API + '?action=log_impressions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(function () { /* best-effort */ });
  }

  var impressionObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var card = entry.target;
      var uid = card.dataset.uid;
      var source = card.dataset.impressionSource || 'grid';
      var dedupeKey = uid + ':' + source;
      if (loggedImpressionUids[dedupeKey]) return;
      loggedImpressionUids[dedupeKey] = true;

      var eventType = source === 'search' ? 'search_impression' : 'card_impression';
      queueImpression(uid, eventType, source);
      impressionObserver.unobserve(card);
    });
  }, { threshold: 0.5 });

  function observeNewCards() {
    document.querySelectorAll('.ph-card[data-uid]:not([data-impression-observed])').forEach(function (card) {
      card.setAttribute('data-impression-observed', '1');
      impressionObserver.observe(card);

      card.addEventListener('click', function () {
        var uid = card.dataset.uid;
        var source = card.dataset.impressionSource || 'grid';
        impressionQueue.push({ user_id: uid, event_type: 'profile_click', source: source });
        flushImpressions(true);
      });
    });
  }

  observeNewCards();

  window.addEventListener('pagehide', function () { flushImpressions(true); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushImpressions(true);
  });

  // "Picked for you" arrow buttons (the row itself has no scrollbar).
  var suggRow = document.getElementById('phSuggestedRow');
  document.querySelectorAll('[data-sugg-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (suggRow) suggRow.scrollBy({ left: (+b.getAttribute('data-sugg-nav')) * suggRow.clientWidth * 0.85, behavior: 'smooth' });
    });
  });
})();
