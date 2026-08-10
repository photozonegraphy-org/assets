/*
  PZG Stats Loader — shared across all pages.
  Fetches the full stats.json ONCE, caches it in localStorage for 1 hour,
  and every page (regardless of which subset of stats it displays) reads
  from that same cached copy instead of re-fetching.

  Usage on any page:
    <script src="https://cdn.photozonegraphy.com/js/stats-loader.js" defer></script>
    <script>
      PZGStats.get().then(function(stats) {
        // stats.jurors, stats.countries, stats.participants, etc.
      });
    </script>

  Elements can also opt in declaratively without any custom JS:
    <span class="pzg-stat" data-stat="jurors" data-target="7">7</span>
  The loader will find every element with [data-stat], animate it from its
  current (server-rendered, non-zero) text to the live JSON value once the
  cache/fetch resolves. If the live value matches what the server already
  rendered, no animation runs (avoids a pointless 0->7->7 flash).
*/
(function (window) {
  'use strict';

  var STATS_URL = 'https://cdn.photozonegraphy.com/data/stats.json';
  var CACHE_KEY = 'pzg_stats_v1';
  var CACHE_TS_KEY = 'pzg_stats_v1_ts';
  var CACHE_MS = 60 * 60 * 1000; // 1 hour

  function readCache() {
    try {
      var ts = localStorage.getItem(CACHE_TS_KEY);
      var raw = localStorage.getItem(CACHE_KEY);
      if (!ts || !raw) return null;
      if (Date.now() - parseInt(ts, 10) > CACHE_MS) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      localStorage.setItem(CACHE_TS_KEY, Date.now().toString());
    } catch (e) {
      /* localStorage unavailable (private mode, quota, etc.) — fine, just skip caching */
    }
  }

  var pendingFetch = null;

  function fetchFresh() {
    if (pendingFetch) return pendingFetch;
    pendingFetch = fetch(STATS_URL, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('stats.json fetch failed: ' + res.status);
        return res.json();
      })
      .then(function (data) {
        writeCache(data);
        pendingFetch = null;
        return data;
      })
      .catch(function (err) {
        pendingFetch = null;
        // Fall back to a stale cache if we have one, rather than nothing
        var stale = null;
        try { stale = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
        if (stale) return stale;
        throw err;
      });
    return pendingFetch;
  }

  function get() {
    var cached = readCache();
    if (cached) return Promise.resolve(cached);
    return fetchFresh();
  }

  function pad2(n) { return String(n); }

  function animateEl(el, targetVal) {
    var current = parseInt((el.textContent || '').replace(/[^\d]/g, ''), 10);
    if (isNaN(current)) current = 0;
    if (current === targetVal) return; // already correct (server-rendered value matched) — no flash needed

    var steps = 40;
    var stepVal = (targetVal - current) / steps;
    var i = 0;
    var t = setInterval(function () {
      i++;
      var val = Math.round(current + stepVal * i);
      if (i >= steps) {
        el.textContent = targetVal.toLocaleString();
        clearInterval(t);
      } else {
        el.textContent = Math.max(0, val).toLocaleString();
      }
    }, 20);
  }

  function hydrateDom(stats) {
    var els = document.querySelectorAll('[data-stat]');
    els.forEach(function (el) {
      var key = el.getAttribute('data-stat');
      if (!key || !(key in stats)) return;
      var val = stats[key];
      if (typeof val !== 'number') return;
      animateEl(el, val);
    });
  }

  function init() {
    get().then(function (stats) {
      hydrateDom(stats);
      window.dispatchEvent(new CustomEvent('pzg-stats-ready', { detail: stats }));
    }).catch(function () {
      // Network + no cache at all: leave server-rendered values as-is (they're
      // already real numbers from PHP, never "0", so this fails gracefully).
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.PZGStats = { get: get };
})(window);
