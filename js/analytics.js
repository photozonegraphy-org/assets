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

    // IMPORTANT: this site's .htaccess strips .php extensions via a 301
    // redirect (e.g. /track.php -> /track). A 301 redirect drops POST data,
    // so this MUST point at the extension-less URL, same as buy-package.php's
    // own form does — otherwise every ping silently loses its POST body and
    // track.php sees a GET, rejecting it with {"ok":false}.
    var url = 'https://photozonegraphy.com/track';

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
