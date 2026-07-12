(function () {
  try {
    var payload = {
      path: window.location.pathname + window.location.search,
      title: document.title || '',
      ref: document.referrer || ''
    };
    var url = 'https://photozonegraphy.com/track';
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
  }
})();
