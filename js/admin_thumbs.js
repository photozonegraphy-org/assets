(function () {
  var app = document.getElementById('app'), go = document.getElementById('go'), stop = document.getElementById('stop');
  var left = document.getElementById('left'), log = document.getElementById('log');
  if (!app || !go) return;
  var running = false, made = 0, bad = 0;

  function done(text) { running = false; go.disabled = left.textContent === '0'; stop.hidden = true; log.textContent = text; }

  function step() {
    var fd = new FormData();
    fd.append('csrf', app.getAttribute('data-csrf'));
    fetch(location.pathname, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) { done(d.error || 'It did not work. Reload the page.'); return; }
        made += d.made; bad += d.bad; left.textContent = d.left;
        log.textContent = made + ' made' + (bad ? ', ' + bad + ' not made' : '') + '.';
        if (!d.left) { done('Finished. ' + made + ' made' + (d.failed ? ', ' + d.failed + ' could not be made' : '') + '.'); return; }
        if (!d.made && !d.bad) { done('Nothing more could be done.'); return; }
        if (running) step(); else done('Stopped. ' + made + ' made.');
      })
      .catch(function () { done('The server did not answer. Press the button to continue.'); });
  }

  go.addEventListener('click', function () { running = true; go.disabled = true; stop.hidden = false; log.textContent = 'Working...'; step(); });
  stop.addEventListener('click', function () { running = false; stop.hidden = true; log.textContent = 'Stopping after this group...'; });
})();
