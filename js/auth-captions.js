/**
 * auth-captions.js  (PhotoZone Graphy)
 * Upload to https://cdn.photozonegraphy.com/js/auth-captions.js and add to login, signup
 * and forgot-password, just before </body>:
 *   <script src="https://cdn.photozonegraphy.com/js/auth-captions.js" defer></script>
 *
 * Rotates the sentence on the photo every 5 seconds.
 *
 * TO ADD MORE: add a line to CAPTIONS below. A plain string shows on every page.
 * Use { text: '...', only: 'login' } to limit it ('login' | 'signup' | 'forgot' | 'delete', or an array).
 * The first page-specific caption is the one shown first on that page.
 */
(function () {
  'use strict';

  var CONFIG = { intervalMs: 5000, shuffle: false };

  var CAPTIONS = [
    { text: 'Welcome back. Your likes, entries and profile are waiting.', only: 'login' },
    { text: 'Join photographers sharing their work from around the world.', only: 'signup' },
    { text: 'Locked out? We\u2019ll help you get back in.', only: 'forgot' },
    { text: 'Take your time. There is no rush.', only: 'delete' },
    { text: 'Your data is yours. Download it any time.', only: 'delete' },
    'A community for photographers, wherever you are.',
    'Your photos deserve to be seen.',
    'Share your work. Get discovered.',
    'Behind every frame is a story worth telling.',
    'Enter contests and grow as a photographer.',
    'Send big files without the hassle with PhotoZone Transfer.',
    'Build a profile that search engines can find.',
    'Free tools for photographers, built into your account.',
    'Remove backgrounds in seconds with our free AI tool.',
    'Learn from photographers on every continent.',
    'Good light is worth waiting for.',
    'The best camera is the one you keep shooting with.',
    'Every great portfolio starts with one upload.',
    'Your next favourite photographer is already here.'
  ];

  var host = document.querySelector('.split-image');
  if (!host || host.querySelector('.split-image-caption')) return;

  var page = 'login';
  var cls = document.body.className + ' ' + window.location.pathname;
  if (/signup/i.test(cls)) page = 'signup';
  else if (/forgot/i.test(cls)) page = 'forgot';
  else if (/delete/i.test(cls)) page = 'delete';

  function allowed(c) {
    if (typeof c === 'string') return true;
    if (!c.only) return true;
    return [].concat(c.only).indexOf(page) > -1;
  }

  var list = CAPTIONS.filter(allowed).map(function (c) { return typeof c === 'string' ? c : c.text; });
  var lead = CAPTIONS.filter(function (c) { return typeof c !== 'string' && c.only && allowed(c); })[0];
  if (!list.length) return;

  if (CONFIG.shuffle) {
    var first = lead ? lead.text : null;
    list = list.filter(function (t) { return t !== first; }).sort(function () { return Math.random() - 0.5; });
    if (first) list.unshift(first);
  } else if (lead) {
    var i0 = list.indexOf(lead.text);
    list = list.slice(i0).concat(list.slice(0, i0));
  }

  var wrap = document.createElement('div');
  wrap.className = 'split-image-caption';
  wrap.setAttribute('aria-hidden', 'true');
  var el = document.createElement('span');
  el.className = 'cap';
  el.textContent = list[0];
  wrap.appendChild(el);
  host.appendChild(wrap);

  if (list.length < 2) return;

  var idx = 0;
  setInterval(function () {
    if (document.hidden) return;
    idx = (idx + 1) % list.length;
    el.classList.add('is-out');
    setTimeout(function () {
      el.textContent = list[idx];
      el.classList.add('is-pre');
      el.classList.remove('is-out');
      void el.offsetWidth;
      el.classList.remove('is-pre');
    }, 450);
  }, CONFIG.intervalMs);
})();
