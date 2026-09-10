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
    '  border-top: 1px solid #e5e7eb;',
    '  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.08);',
    '  padding: 16px 20px calc(16px + env(safe-area-inset-bottom, 0px));',
    '  box-sizing: border-box;',
    '  animation: pzBarIn 0.32s ease-out both;',
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;',
    '}',

    '.pz-cb-inner {',
    '  max-width: 1200px;',
    '  margin: 0 auto;',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 20px;',
    '}',

    '.pz-cb-text {',
    '  flex: 1;',
    '  min-width: 0;',
    '  font-size: 14px;',
    '  line-height: 1.55;',
    '  color: #374151;',
    '}',

    '.pz-cb-text strong {',
    '  color: #111827;',
    '  font-weight: 600;',
    '}',

    '.pz-cb-text a {',
    '  color: #0b6e5c;',
    '  text-decoration: underline;',
    '  text-underline-offset: 2px;',
    '  font-weight: 500;',
    '}',
    '.pz-cb-text a:hover { color: #085a4b; }',

    '.pz-cb-btns {',
    '  display: flex;',
    '  gap: 10px;',
    '  flex-shrink: 0;',
    '}',

    '.pz-cb-btn {',
    '  padding: 10px 18px;',
    '  border-radius: 8px;',
    '  font-size: 14px;',
    '  font-weight: 600;',
    '  font-family: inherit;',
    '  cursor: pointer;',
    '  border: 1px solid transparent;',
    '  white-space: nowrap;',
    '  transition: background 0.15s ease, border-color 0.15s ease;',
    '}',

    '.pz-cb-btn:focus-visible {',
    '  outline: 2px solid #0b6e5c;',
    '  outline-offset: 2px;',
    '}',

    '.pz-cb-btn-ess {',
    '  background: #ffffff;',
    '  color: #374151;',
    '  border-color: #d1d5db;',
    '}',
    '.pz-cb-btn-ess:hover { background: #f9fafb; border-color: #9ca3af; }',

    '.pz-cb-btn-all {',
    '  background: #0b6e5c;',
    '  color: #ffffff;',
    '}',
    '.pz-cb-btn-all:hover { background: #085a4b; }',

    '@keyframes pzBarIn {',
    '  from { transform: translateY(100%); opacity: 0; }',
    '  to { transform: translateY(0); opacity: 1; }',
    '}',

    /* Tablet and below: stack text above buttons, buttons go full width */
    '@media (max-width: 720px) {',
    '  .pz-cb-inner { flex-direction: column; align-items: stretch; gap: 14px; }',
    '  .pz-cb-btns { width: 100%; }',
    '  .pz-cb-btn { flex: 1; padding: 12px 16px; }',
    '}',

    /* Small phones: tighten padding, slightly smaller text */
    '@media (max-width: 380px) {',
    '  .pz-cb-bar { padding: 14px 14px calc(14px + env(safe-area-inset-bottom, 0px)); }',
    '  .pz-cb-text { font-size: 13px; }',
    '  .pz-cb-btn { font-size: 13px; padding: 11px 14px; }',
    '}',

    /* Large desktop: cap line length so text does not stretch too wide */
    '@media (min-width: 1400px) {',
    '  .pz-cb-text { max-width: 900px; }',
    '}'
  ].join('');

  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  var bar = document.createElement('div');
  bar.className = 'pz-cb-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cookie notice');

  bar.innerHTML = [
    '<div class="pz-cb-inner">',
    '<p class="pz-cb-text">',
    '<strong>We use cookies.</strong> ',
    'PhotoZone Graphy uses essential cookies to keep your session secure and the platform running smoothly. ',
    'Read our ',
    '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, ',
    '<a href="/legal/terms" target="_blank" rel="noopener">Terms</a>, or ',
    '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Preferences</a>.',
    '</p>',
    '<div class="pz-cb-btns">',
    '<button class="pz-cb-btn pz-cb-btn-ess" id="pzAccEss" type="button">Essential Only</button>',
    '<button class="pz-cb-btn pz-cb-btn-all" id="pzAccAll" type="button">Accept All</button>',
    '</div>',
    '</div>'
  ].join('');

  document.body.appendChild(bar);

  function dismiss(value) {
    localStorage.setItem(STORAGE_KEY, value);
    bar.style.animation = 'pzBarIn 0.22s ease-in reverse both';
    setTimeout(function () { bar.remove(); }, 220);
  }

  document.getElementById('pzAccAll').addEventListener('click', function () { dismiss('all'); });
  document.getElementById('pzAccEss').addEventListener('click', function () { dismiss('essential'); });
})();
