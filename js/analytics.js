/**
 * analytics.js
 * Host at: https://cdn.photozonegraphy.com/js/analytics.js
 * (same CDN as navbar.js / footer.js — just add one more <script> tag)
 *
 * Embed on every page with:
 *   <script src="https://cdn.photozonegraphy.com/js/analytics.js" defer></script>
 *
 * Fires one lightweight ping per page view to /track.php. Fails silently —
 * if the ping doesn't go through (ad blocker, offline, etc.) the page
 * itself is completely unaffected.
 */
(function () {
  try {
    var payload = {
      path: window.location.pathname + window.location.search,
      title: document.title || '',
      ref: document.referrer || ''
    };

    var url = 'https://photozonegraphy.com/track.php';

    // Prefer sendBeacon — doesn't block page navigation, fire-and-forget.
    if (navigator.sendBeacon) {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
    } else {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {});
    }
  } catch (e) {
    // Never let analytics break the page.
  }
})();
