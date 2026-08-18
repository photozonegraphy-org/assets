(function () {
  try {
    var TRACK_URL = 'https://photozonegraphy.com/track';
    var EVENT_URL = 'https://photozonegraphy.com/track_event';

    var SID_COOKIE_NAME = 'pzg_sid';
    var SID_COOKIE_DAYS = 1;

    // Persistent, long-lived anonymous device identity — separate from the
    // 1-day session cookie above. Survives across visits weeks apart, so
    // the backend can recognize "same browser as last month" directly
    // instead of guessing from IP (which breaks on shared/mobile networks).
    var DID_COOKIE_NAME = 'pzg_did';
    var DID_COOKIE_DAYS = 365;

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

    // ── Session cookie (1 day) ──
    var sid = readCookie(SID_COOKIE_NAME);
    var isFirstPingThisSession = !sid || !/^[a-f0-9]{32}$/.test(sid);
    if (isFirstPingThisSession) {
      sid = randomHex32();
    }
    writeCookie(SID_COOKIE_NAME, sid, SID_COOKIE_DAYS);

    // ── Device cookie (1 year) ──
    var did = readCookie(DID_COOKIE_NAME);
    if (!did || !/^[a-f0-9]{32}$/.test(did)) {
      did = randomHex32();
    }
    // Re-write on every visit to keep sliding the 1-year expiry forward,
    // so an active visitor's device identity never quietly expires.
    writeCookie(DID_COOKIE_NAME, did, DID_COOKIE_DAYS);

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

    // ── UTM / campaign params, parsed once from the current URL ──
    function getUtmParams() {
      var out = {};
      try {
        var params = new URLSearchParams(window.location.search);
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
          var v = params.get(k);
          if (v) out[k] = v.substring(0, 150);
        });
      } catch (e) {}
      return out;
    }

    // ── Environment signals ──
    function getTimezone() {
      try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }
      catch (e) { return ''; }
    }
    function getConnectionType() {
      try {
        var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        return (c && c.effectiveType) ? c.effectiveType : '';
      } catch (e) { return ''; }
    }

    var currentPath = window.location.pathname + window.location.search;
    var utm = getUtmParams();

    var pageViewPayload = {
      path: currentPath,
      title: document.title || '',
      ref: document.referrer || '',
      sid: sid,
      did: did,
      landing: isFirstPingThisSession ? 1 : 0,
      lang: (navigator.language || '').substring(0, 35),
      tz: getTimezone(),
      vw: window.innerWidth || 0,
      vh: window.innerHeight || 0,
      conn: getConnectionType()
    };
    for (var k in utm) pageViewPayload[k] = utm[k];

    send(TRACK_URL, pageViewPayload);

    document.addEventListener('click', function (e) {
      var el = e.target;
      var meaningful = el.closest ? el.closest('a, button, input[type="submit"], input[type="button"]') : null;
      if (!meaningful) return;
      var tag = meaningful.tagName ? meaningful.tagName.toLowerCase() : '';
      var label = (meaningful.innerText || meaningful.value || meaningful.getAttribute('aria-label') || '').trim().substring(0, 300);
      var href = tag === 'a' ? (meaningful.getAttribute('href') || '') : '';
      send(EVENT_URL, {
        sid: sid,
        did: did,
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
        did: did,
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
            did: did,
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

    // ── Time on page ──
    // Fired once when the visitor leaves/hides the tab, not on a timer, so
    // it costs nothing while they're actively reading and never fires more
    // than once per page per visit.
    var pageEnteredAt = Date.now();
    var timeOnPageSent = false;
    function sendTimeOnPage() {
      if (timeOnPageSent) return;
      timeOnPageSent = true;
      var seconds = Math.round((Date.now() - pageEnteredAt) / 1000);
      if (seconds < 1) return;
      send(EVENT_URL, {
        sid: sid,
        did: did,
        path: currentPath,
        type: 'time_on_page',
        seconds: seconds
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') sendTimeOnPage();
    });
    window.addEventListener('pagehide', sendTimeOnPage);

  } catch (e) {
  }
})();
