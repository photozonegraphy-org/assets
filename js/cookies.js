(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        ':root {',
        '  --pz-glass-bg: rgba(22, 24, 34, 0.55);',
        '  --pz-glass-border-top: rgba(255, 255, 255, 0.45);',
        '  --pz-glass-border-bottom: rgba(255, 255, 255, 0.10);',
        '  --pz-glass-specular: rgba(255, 255, 255, 0.28);',
        '  --pz-text-primary: #ffffff;',
        '  --pz-text-secondary: rgba(255, 255, 255, 0.92);',
        '  --pz-link: #7dd8ff;',
        '  --pz-btn-pri-bg: linear-gradient(135deg, rgba(30, 144, 255, 0.95), rgba(10, 100, 230, 0.95));',
        '  --pz-btn-pri-border: rgba(150, 205, 255, 0.9);',
        '  --pz-btn-sec-bg: rgba(255, 255, 255, 0.10);',
        '  --pz-btn-sec-border: rgba(255, 255, 255, 0.42);',
        '  --pz-icon-bg: rgba(255, 255, 255, 0.10);',
        '  --pz-icon-border: rgba(255, 255, 255, 0.42);',
        '  --pz-text-shadow-soft: 0 1px 3px rgba(0, 0, 0, 0.55);',
        '  --pz-text-shadow-strong: 0 2px 10px rgba(0, 0, 0, 0.6);',
        '}',

        '.pz-cb-overlay {',
        '  position: fixed;',
        '  inset: 0;',
        '  background: rgba(0, 0, 0, 0.28);',
        '  backdrop-filter: blur(14px) saturate(160%);',
        '  -webkit-backdrop-filter: blur(14px) saturate(160%);',
        '  z-index: 2147483640;',
        '  display: flex;',
        '  align-items: flex-end;',
        '  justify-content: center;',
        '  padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0px));',
        '  animation: pzOverlayIn 0.38s cubic-bezier(0.16, 1, 0.3, 1) both;',
        '  box-sizing: border-box;',
        '}',
        '@media (min-width: 640px) {',
        '  .pz-cb-overlay { align-items: center; padding: 24px; }',
        '}',

        '.pz-cb {',
        '  background: var(--pz-glass-bg);',
        '  backdrop-filter: blur(48px) saturate(220%);',
        '  -webkit-backdrop-filter: blur(48px) saturate(220%);',
        '  border-radius: 28px;',
        '  width: 100%;',
        '  max-width: 500px;',
        '  padding: 26px 28px 24px;',
        '  box-shadow: ',
        '    0 32px 64px -12px rgba(0, 0, 0, 0.45),',
        '    0 16px 32px -16px rgba(0, 0, 0, 0.32),',
        '    inset 0 1px 1px 0 var(--pz-glass-border-top),',
        '    inset 0 -1px 1px 0 var(--pz-glass-border-bottom);',
        '  border: 1px solid rgba(255, 255, 255, 0.22);',
        '  animation: pzCbIn 0.42s cubic-bezier(0.175, 0.885, 0.32, 1.12) both;',
        '  position: relative;',
        '  overflow: hidden;',
        '  box-sizing: border-box;',
        '}',

        '.pz-cb::before {',
        '  content: "";',
        '  position: absolute;',
        '  top: 0; left: 0; right: 0; height: 45%;',
        '  background: linear-gradient(180deg, var(--pz-glass-specular) 0%, rgba(255, 255, 255, 0) 100%);',
        '  pointer-events: none;',
        '  border-radius: 28px 28px 0 0;',
        '  z-index: 1;',
        '}',

        '.pz-cb::after {',
        '  content: "";',
        '  position: absolute;',
        '  inset: 0;',
        '  border-radius: 28px;',
        '  pointer-events: none;',
        '  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);',
        '  z-index: 1;',
        '}',

        '.pz-cb-head { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; position: relative; z-index: 2; }',
        '.pz-cb-icon {',
        '  width: 44px; height: 44px; border-radius: 14px;',
        '  background: var(--pz-icon-bg);',
        '  backdrop-filter: blur(20px);',
        '  border: 1px solid var(--pz-icon-border);',
        '  display: flex; align-items: center; justify-content: center; flex-shrink: 0;',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 8px 16px rgba(0, 0, 0, 0.2);',
        '}',
        '.pz-cb-icon svg { width: 24px; height: 24px; fill: none; stroke: var(--pz-text-primary); stroke-width: 1.8; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2)); }',

        '.pz-cb-title {',
        '  font-family: "Georgia", "Times New Roman", Times, serif;',
        '  font-size: 21px; font-weight: 600; color: var(--pz-text-primary);',
        '  margin: 0; letter-spacing: -0.3px; text-shadow: var(--pz-text-shadow-strong);',
        '  line-height: 1.25; text-wrap: balance;',
        '}',

        '.pz-cb-body {',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 14px; line-height: 1.6; color: var(--pz-text-secondary); margin: 0 0 22px;',
        '  font-weight: 400; position: relative; z-index: 2;',
        '  -webkit-font-smoothing: antialiased;',
        '  text-shadow: var(--pz-text-shadow-soft);',
        '}',
        '.pz-cb-body a { color: var(--pz-link); text-decoration: none; font-weight: 600; transition: opacity 0.2s, border-color 0.2s; border-bottom: 1px solid rgba(125, 216, 255, 0.55); }',
        '.pz-cb-body a:hover { opacity: 0.9; border-bottom-color: var(--pz-link); text-shadow: 0 0 8px rgba(125, 216, 255, 0.7); }',

        '.pz-cb-btns { display: flex; gap: 10px; position: relative; z-index: 2; }',
        '@media (max-width: 440px) { .pz-cb-btns { flex-direction: column-reverse; } }',
        '.pz-cb-btn {',
        '  flex: 1; padding: 13px 18px; border-radius: 16px; font-size: 14.5px; font-weight: 700;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  cursor: pointer; border: 1px solid transparent;',
        '  transition: background 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), ',
        '    border-color 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), ',
        '    box-shadow 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), ',
        '    transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);',
        '  letter-spacing: -0.1px; line-height: 1.2; text-align: center;',
        '  backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);',
        '  user-select: none; -webkit-user-select: none;',
        '  box-sizing: border-box;',
        '  position: relative;',
        '  overflow: hidden;',
        '}',
        '.pz-cb-btn::after {',
        '  content: "";',
        '  position: absolute;',
        '  top: 0; left: -60%; width: 40%; height: 100%;',
        '  background: linear-gradient(115deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0) 100%);',
        '  transform: skewX(-20deg);',
        '  transition: left 0.6s ease;',
        '  pointer-events: none;',
        '}',
        '.pz-cb-btn:hover::after { left: 130%; }',
        '.pz-cb-btn:focus-visible { outline: 3px solid var(--pz-link); outline-offset: 2px; }',
        '.pz-cb-btn:active { transform: scale(0.96); }',

        '.pz-cb-btn-all {',
        '  background: var(--pz-btn-pri-bg); color: #ffffff;',
        '  border: 1px solid var(--pz-btn-pri-border);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 8px 24px rgba(20, 130, 255, 0.4);',
        '  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);',
        '}',
        '.pz-cb-btn-all:hover {',
        '  border-color: rgba(190, 225, 255, 1);',
        '  transform: translateY(-1px);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 10px 30px rgba(20, 130, 255, 0.55);',
        '}',

        '.pz-cb-btn-ess {',
        '  background: var(--pz-btn-sec-bg); color: var(--pz-text-primary);',
        '  border: 1px solid var(--pz-btn-sec-border);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 4px 14px rgba(0, 0, 0, 0.2);',
        '  text-shadow: var(--pz-text-shadow-soft);',
        '}',
        '.pz-cb-btn-ess:hover {',
        '  background: rgba(255, 255, 255, 0.18);',
        '  border-color: rgba(255, 255, 255, 0.6);',
        '  transform: translateY(-1px);',
        '}',

        '@keyframes pzOverlayIn { from { opacity: 0; } to { opacity: 1; } }',
        '@keyframes pzCbIn { from { opacity: 0; transform: translateY(20px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }'
    ].join('');

    var styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    var overlay = document.createElement('div');
    overlay.className = 'pz-cb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pzCbTitle');

    var panel = document.createElement('div');
    panel.className = 'pz-cb';
    panel.innerHTML = [
        '<div class="pz-cb-head">',
        '<div class="pz-cb-icon" aria-hidden="true">',
        '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">',
        '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/>',
        '<path d="M9 12l2 2 4-4" stroke-width="2"/>',
        '</svg>',
        '</div>',
        '<h2 class="pz-cb-title" id="pzCbTitle">Your Privacy Matters</h2>',
        '</div>',
        '<p class="pz-cb-body">',
        'PhotoZone Graphy uses essential cookies to safeguard your session and keep the platform running smoothly. ',
        'Read our ',
        '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, ',
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms</a>, and ',
        '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Preferences</a>.',
        '</p>',
        '<div class="pz-cb-btns">',
        '<button class="pz-cb-btn pz-cb-btn-ess" id="pzAccEss">Essential Only</button>',
        '<button class="pz-cb-btn pz-cb-btn-all" id="pzAccAll">Accept All</button>',
        '</div>'
    ].join('');

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.style.animation = 'pzOverlayIn 0.22s ease reverse both';
        panel.style.animation = 'pzCbIn 0.22s ease reverse both';
        setTimeout(function () { overlay.remove(); }, 220);
    }

    document.getElementById('pzAccAll').addEventListener('click', function () { dismiss('all'); });
    document.getElementById('pzAccEss').addEventListener('click', function () { dismiss('essential'); });

    overlay.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') dismiss('essential');
    });

    setTimeout(function () {
        var btn = document.getElementById('pzAccAll');
        if (btn) btn.focus();
    }, 300);
})();
