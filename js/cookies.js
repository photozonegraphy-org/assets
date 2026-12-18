(function () {
  'use strict';

  var STORAGE_KEY = 'pzCookieChoice';

  if (localStorage.getItem(STORAGE_KEY)) return;

  var css = [
    '.pz-cb-bar {',
    '  position: fixed;',
    '  left: 0;',
    '  right: 0;',
    '  bottom: 0;',
    '  z-index: 999999;',
    '  background: #ffffff;',
    '  border-top: 1px solid #ececec;',
    '  padding: 14px 20px calc(14px + env(safe-area-inset-bottom, 0px));',
    '  box-sizing: border-box;',
    '  animation: pzBarIn 0.3s ease-out both;',
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;',
    '}',

    '.pz-cb-inner {',
    '  max-width: 1100px;',
    '  margin: 0 auto;',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 16px;',
    '}',

    '.pz-cb-icon {',
    '  width: 34px;',
    '  height: 34px;',
    '  border-radius: 50%;',
    '  background: #eef7f4;',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  flex-shrink: 0;',
    '}',
    '.pz-cb-icon svg { width: 17px; height: 17px; stroke: #0b6e5c; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }',

    '.pz-cb-text {',
    '  flex: 1;',
    '  min-width: 0;',
    '  font-size: 12.5px;',
    '  line-height: 1.5;',
    '  color: #6b7280;',
    '}',

    '.pz-cb-text a {',
    '  color: #0b6e5c;',
    '  text-decoration: none;',
    '  font-weight: 500;',
    '  border-bottom: 1px solid #b9dcd3;',
    '}',
    '.pz-cb-text a:hover { border-color: #0b6e5c; }',

    '.pz-cb-btn {',
    '  padding: 9px 18px;',
    '  border-radius: 7px;',
    '  font-size: 13px;',
    '  font-weight: 600;',
    '  font-family: inherit;',
    '  cursor: pointer;',
    '  border: none;',
    '  white-space: nowrap;',
    '  flex-shrink: 0;',
    '  background: #0b6e5c;',
    '  color: #ffffff;',
    '  transition: background 0.15s ease;',
    '}',
    '.pz-cb-btn:hover { background: #095a4b; }',
    '.pz-cb-btns { display: flex; gap: 10px; flex-shrink: 0; }',
    '.pz-cb-alt { background: #ffffff; color: #0b6e5c; border: 1.5px solid #0b6e5c; padding: 7.5px 16.5px; }',
    '.pz-cb-alt:hover { background: #eef7f4; }',
    '.pz-cb-btn:focus-visible {',
    '  outline: 2px solid #0b6e5c;',
    '  outline-offset: 2px;',
    '}',

    '@keyframes pzBarIn {',
    '  from { transform: translateY(100%); }',
    '  to { transform: translateY(0); }',
    '}',

    '@media (max-width: 640px) {',
    '  .pz-cb-inner { flex-wrap: wrap; }',
    '  .pz-cb-icon { display: none; }',
    '  .pz-cb-text { flex-basis: 100%; }',
    '  .pz-cb-btns { flex-basis: 100%; }',
    '  .pz-cb-btn { flex: 1; text-align: center; padding: 11px 16px; }',
    '  .pz-cb-alt { padding: 9.5px 14.5px; }',
    '}',

    '@media (max-width: 380px) {',
    '  .pz-cb-bar { padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)); }',
    '  .pz-cb-text { font-size: 12px; }',
    '}',

    '@media (min-width: 1400px) {',
    '  .pz-cb-text { max-width: 760px; }',
    '}'
  ].join('');

  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  var bar = document.createElement('div');
  bar.className = 'pz-cb-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cookie and data notice');

  bar.innerHTML = [
    '<div class="pz-cb-inner">',
    '<div class="pz-cb-icon" aria-hidden="true">',
    '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    '</div>',
    '<p class="pz-cb-text">',
    'We use cookies to keep you signed in, keep the site secure and measure how it is used. Accepting all allows everything; rejecting keeps only what the site needs to run, such as security, sign-in, visit counts and logs. See our ',
    '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="/legal/terms" target="_blank" rel="noopener">Terms</a>. ',
        '</p>',
    '<div class="pz-cb-btns"><button class="pz-cb-btn pz-cb-alt" id="pzRej" type="button">Reject all</button><button class="pz-cb-btn" id="pzAcc" type="button">Accept all</button></div>',
    '</div>'
  ].join('');

  document.body.appendChild(bar);

  function dismiss(choice) {
    // for now only the choice is remembered (with a date); nothing else on the site reads it yet
    try { localStorage.setItem(STORAGE_KEY, choice); localStorage.setItem(STORAGE_KEY + 'At', new Date().toISOString()); } catch (e) {}
    bar.style.animation = 'pzBarIn 0.2s ease-in reverse both';
    setTimeout(function () { bar.remove(); }, 200);
  }

  document.getElementById('pzAcc').addEventListener('click', function () { dismiss('all'); });
  document.getElementById('pzRej').addEventListener('click', function () { dismiss('rejected'); });
})();
