/**
 * analytics.js
 * Host at: https://cdn.photozonegraphy.com/js/analytics.js
 * Embed on every page with:
 *   <script src="https://cdn.photozonegraphy.com/js/analytics.js" defer></script>
 *
 * Fails silently everywhere — if anything here breaks (ad blocker, offline,
 * old browser), the host page is completely unaffected.
 */
(function () {
  try {
    var TRACK_URL = 'https://photozonegraphy.com/track';
    var EVENT_URL = 'https://photozonegraphy.com/track_event';
    var COOKIE_NAME = 'pzg_sid';
    var COOKIE_DAYS = 1;

    function readCookie(name) {
      var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    }
    function writeCookie(name, value, days) {
      var d = new Date();
      d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
      document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + d.toUTCString() + '; path=/; SameSite=Lax';
    }
    function randomHex32() {
      var out = '';
      for (var i = 0; i < 32; i++) out += Math.floor(Math.random() * 16).toString(16);
      return out;
    }

    var sid = readCookie(COOKIE_NAME);
    if (!sid || !/^[a-f0-9]{32}$/.test(sid)) {
      sid = randomHex32();
    }
    writeCookie(COOKIE_NAME, sid, COOKIE_DAYS);

    function send(url, payload) {
      try {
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
      } catch (e) {}
    }

    var currentPath = window.location.pathname + window.location.search;

    send(TRACK_URL, {
      path: currentPath,
      title: document.title || '',
      ref: document.referrer || '',
      sid: sid
    });

    document.addEventListener('click', function (e) {
      var el = e.target;
      var meaningful = el.closest ? el.closest('a, button, input[type="submit"], input[type="button"]') : null;
      if (!meaningful) return;

      var tag = meaningful.tagName ? meaningful.tagName.toLowerCase() : '';
      var label = (meaningful.innerText || meaningful.value || meaningful.getAttribute('aria-label') || '').trim().substring(0, 300);
      var href = tag === 'a' ? (meaningful.getAttribute('href') || '') : '';

      send(EVENT_URL, {
        sid: sid,
        path: currentPath,
        type: 'click',
        tag: tag,
        label: label,
        href: href
      });
    }, { passive: true });

    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form || form.tagName !== 'FORM') return;
      send(EVENT_URL, {
        sid: sid,
        path: currentPath,
        type: 'click',
        tag: 'form',
        label: (form.getAttribute('id') || form.getAttribute('name') || 'form submit').substring(0, 300),
        href: ''
      });
    }, { passive: true });

    var scrollFired = { 25: false, 50: false, 75: false, 100: false };
    var scrollTicking = false;

    function checkScrollDepth() {
      scrollTicking = false;
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - window.innerHeight;
      if (docHeight <= 0) return;
      var pct = Math.round((scrollTop / docHeight) * 100);

      [25, 50, 75, 100].forEach(function (threshold) {
        if (pct >= threshold && !scrollFired[threshold]) {
          scrollFired[threshold] = true;
          send(EVENT_URL, {
            sid: sid,
            path: currentPath,
            type: 'scroll_depth',
            percent: threshold
          });
        }
      });
    }

    window.addEventListener('scroll', function () {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(checkScrollDepth);
      }
    }, { passive: true });

  } catch (e) {
    // Never let analytics break the page.
  }
})();
