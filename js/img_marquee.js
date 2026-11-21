/* img_marquee.js - speed, off-screen pause and touch-hold for the photograph marquee (About, Team). The scrolling itself is pure CSS. */
(function () {
  'use strict';
  var rows = document.querySelectorAll('[data-imq]');
  if (!rows.length) return;
  var SPEED = 42;                                          /* pixels per second */
  Array.prototype.forEach.call(rows, function (box) {
    var track = box.querySelector('.imq-track');
    if (!track) return;
    function setSpeed() {
      var half = track.scrollWidth / 2;
      if (half > 0) { var keep = parseFloat(track.style.getPropertyValue('--dur')) || 0, nd = Math.max(30, half / SPEED); track.style.setProperty('--dur', nd.toFixed(1) + 's'); if (keep > 0 && track.style.animationDelay) track.style.animationDelay = '-' + (parseFloat(track.style.animationDelay.replace('-', '')) * nd / keep).toFixed(1) + 's'; }
    }
    setSpeed();
    /* every visitor starts at a different place in the row, so the first photographs seen are not always the same ones */
    var d0 = parseFloat(track.style.getPropertyValue('--dur')) || 60;
    track.style.animationDelay = '-' + (Math.random() * d0).toFixed(1) + 's';
    window.addEventListener('load', setSpeed);              /* images change widths once they have loaded */
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(setSpeed, 400); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { box.classList.toggle('is-off', !en[0].isIntersecting); }, { rootMargin: '120px 0px' }).observe(box);
    }
    /* touch screens have no hover: holding a finger on a row pauses it */
    var hold;
    box.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; clearTimeout(hold); box.classList.add('is-held'); });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      box.addEventListener(ev, function (e) { if (e.pointerType === 'mouse') return; clearTimeout(hold); hold = setTimeout(function () { box.classList.remove('is-held'); }, 1800); });
    });
  });
})();
