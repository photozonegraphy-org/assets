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
    '  font-size: 13.5px;',
    '  line-height: 1.6;',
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
    '  flex-shrink: 0;',
    '}',

    '.pz-cb-btn {',
    '  padding: 10px 22px;',
    '  border-radius: 8px;',
    '  font-size: 14px;',
    '  font-weight: 600;',
    '  font-family: inherit;',
    '  cursor: pointer;',
    '  border: 1px solid transparent;',
    '  white-space: nowrap;',
    '  transition: background 0.15s ease;',
    '  background: #0b6e5c;',
    '  color: #ffffff;',
    '}',
    '.pz-cb-btn:hover { background: #085a4b; }',
    '.pz-cb-btn:focus-visible {',
    '  outline: 2px solid #0b6e5c;',
    '  outline-offset: 2px;',
    '}',

    '@keyframes pzBarIn {',
    '  from { transform: translateY(100%); opacity: 0; }',
    '  to { transform: translateY(0); opacity: 1; }',
    '}',

    '@media (max-width: 720px) {',
    '  .pz-cb-inner { flex-direction: column; align-items: stretch; gap: 14px; }',
    '  .pz-cb-btns { width: 100%; }',
    '  .pz-cb-btn { width: 100%; padding: 12px 16px; }',
    '}',

    '@media (max-width: 380px) {',
    '  .pz-cb-bar { padding: 14px 14px calc(14px + env(safe-area-inset-bottom, 0px)); }',
    '  .pz-cb-text { font-size: 12.5px; }',
    '  .pz-cb-btn { font-size: 13px; padding: 11px 14px; }',
    '}',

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
  bar.setAttribute('aria-label', 'Cookie and data notice');

  bar.innerHTML = [
    '<div class="pz-cb-inner">',
    '<p class="pz-cb-text">',
    '<strong>Cookies &amp; Data Notice.</strong> ',
    'PhotoZone Graphy uses cookies and similar technologies that may collect information such as your session data, ',
    'approximate location (derived from IP address), browser type, and device information. ',
    'This information may be used to operate the platform, maintain your login session, and for analytics or similar purposes. ',
    'By clicking &ldquo;I Acknowledge,&rdquo; you confirm you are aware of what we may collect and why, as described in our ',
    '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a> and ',
    '<a href="/legal/terms" target="_blank" rel="noopener">Terms</a>.',
    '</p>',
    '<div class="pz-cb-btns">',
    '<button class="pz-cb-btn" id="pzAck" type="button">I Acknowledge</button>',
    '</div>',
    '</div>'
  ].join('');

  document.body.appendChild(bar);

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, 'acknowledged');
    bar.style.animation = 'pzBarIn 0.22s ease-in reverse both';
    setTimeout(function () { bar.remove(); }, 220);
  }

  document.getElementById('pzAck').addEventListener('click', dismiss);
})();
