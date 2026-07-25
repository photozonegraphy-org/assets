(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        /* Root & Color Variables for Automatic Light/Dark Glass Adaptation */
        ':root {',
        '  --pz-glass-bg: rgba(255, 255, 255, 0.62);',
        '  --pz-glass-border: rgba(255, 255, 255, 0.65);',
        '  --pz-glass-glow: rgba(255, 255, 255, 0.35);',
        '  --pz-text-primary: #1d1d1f;',
        '  --pz-text-secondary: #424245;',
        '  --pz-link: #0066cc;',
        '  --pz-btn-pri-bg: rgba(0, 122, 255, 0.88);',
        '  --pz-btn-pri-text: #ffffff;',
        '  --pz-btn-sec-bg: rgba(255, 255, 255, 0.45);',
        '  --pz-btn-sec-border: rgba(255, 255, 255, 0.8);',
        '  --pz-btn-sec-text: #1d1d1f;',
        '}',
        '@media (prefers-color-scheme: dark) {',
        '  :root {',
        '    --pz-glass-bg: rgba(30, 30, 35, 0.68);',
        '    --pz-glass-border: rgba(255, 255, 255, 0.18);',
        '    --pz-glass-glow: rgba(255, 255, 255, 0.08);',
        '    --pz-text-primary: #f5f5f7;',
        '    --pz-text-secondary: #a1a1a6;',
        '    --pz-link: #2997ff;',
        '    --pz-btn-pri-bg: rgba(10, 132, 255, 0.9);',
        '    --pz-btn-pri-text: #ffffff;',
        '    --pz-btn-sec-bg: rgba(255, 255, 255, 0.1);',
        '    --pz-btn-sec-border: rgba(255, 255, 255, 0.15);',
        '    --pz-btn-sec-text: #f5f5f7;',
        '  }',
        '}',

        /* Backdrop Overlay */
        '.pz-cb-overlay {',
        '  position: fixed;',
        '  inset: 0;',
        '  background: rgba(0, 0, 0, 0.28);',
        '  backdrop-filter: blur(8px) saturate(140%);',
        '  -webkit-backdrop-filter: blur(8px) saturate(140%);',
        '  z-index: 2147483640;',
        '  display: flex;',
        '  align-items: flex-end;',
        '  justify-content: center;',
        '  padding: 0 16px calc(16px + env(safe-area-inset-bottom, 0px));',
        '  animation: pzOverlayIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;',
        '}',
        '@media (min-width: 640px) {',
        '  .pz-cb-overlay { align-items: center; padding: 24px; }',
        '}',

        /* Main Glass Card Container */
        '.pz-cb {',
        '  background: var(--pz-glass-bg);',
        '  backdrop-filter: blur(28px) saturate(210%);',
        '  -webkit-backdrop-filter: blur(28px) saturate(210%);',
        '  border-radius: 24px;',
        '  width: min(100%, 520px);',
        '  padding: 24px 26px 22px;',
        '  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 var(--pz-glass-border), inset 0 -1px 0 0 rgba(0,0,0,0.1);',
        '  border: 1px solid var(--pz-glass-border);',
        '  font-family: -apple-system, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif;',
        '  -webkit-font-smoothing: antialiased;',
        '  -moz-osx-font-smoothing: grayscale;',
        '  animation: pzCbIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.12) both;',
        '  position: relative;',
        '  overflow: hidden;',
        '}',

        /* Specular Liquid Highlights */
        '.pz-cb::before {',
        '  content: "";',
        '  position: absolute;',
        '  top: 0; left: 0; right: 0; height: 50%;',
        '  background: linear-gradient(180deg, var(--pz-glass-glow) 0%, rgba(255,255,255,0) 100%);',
        '  pointer-events: none;',
        '  border-radius: 24px 24px 0 0;',
        '}',

        /* Header Layout */
        '.pz-cb-head { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }',
        '.pz-cb-icon {',
        '  width: 42px; height: 42px; border-radius: 12px;',
        '  background: rgba(255, 255, 255, 0.25);',
        '  backdrop-filter: blur(10px);',
        '  border: 1px solid var(--pz-glass-border);',
        '  display: flex; align-items: center; justify-content: center; flex-shrink: 0;',
        '  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);',
        '}',
        '.pz-cb-icon svg { width: 22px; height: 22px; fill: var(--pz-text-primary); }',
        '.pz-cb-title { font-size: 17px; font-weight: 600; color: var(--pz-text-primary); margin: 0; letter-spacing: -0.4px; }',

        /* Status Badge */
        '.pz-cb-badge {',
        '  display: inline-flex; align-items: center; gap: 6px;',
        '  font-size: 11px; font-weight: 600; color: var(--pz-text-secondary);',
        '  letter-spacing: 0.4px; text-transform: uppercase; margin-bottom: 12px;',
        '}',
        '.pz-cb-badge-dot { width: 7px; height: 7px; border-radius: 50%; background: #34c759; flex-shrink: 0; box-shadow: 0 0 8px rgba(52, 199, 89, 0.6); }',

        /* Typography & Links */
        '.pz-cb-body { font-size: 13.5px; line-height: 1.55; color: var(--pz-text-secondary); margin: 0 0 20px; font-weight: 400; }',
        '.pz-cb-body a { color: var(--pz-link); text-decoration: none; font-weight: 500; transition: opacity 0.2s; }',
        '.pz-cb-body a:hover { opacity: 0.75; text-decoration: underline; }',

        /* Button Action Group */
        '.pz-cb-btns { display: flex; gap: 10px; }',
        '@media (max-width: 480px) { .pz-cb-btns { flex-direction: column-reverse; } }',
        '.pz-cb-btn {',
        '  flex: 1; padding: 12px 18px; border-radius: 14px; font-size: 14px; font-weight: 600;',
        '  font-family: inherit; cursor: pointer; border: 1px solid transparent;',
        '  transition: all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);',
        '  letter-spacing: -0.2px; line-height: 1.2; text-align: center;',
        '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
        '  user-select: none; -webkit-user-select: none;',
        '}',
        '.pz-cb-btn:focus-visible { outline: 3px solid var(--pz-link); outline-offset: 2px; }',
        '.pz-cb-btn:active { transform: scale(0.97); }',

        /* Primary Button */
        '.pz-cb-btn-all {',
        '  background: var(--pz-btn-pri-bg); color: var(--pz-btn-pri-text);',
        '  box-shadow: 0 4px 16px rgba(0, 122, 255, 0.3), inset 0 1px 0 rgba(255,255,255,0.3);',
        '}',
        '.pz-cb-btn-all:hover { opacity: 0.92; box-shadow: 0 6px 20px rgba(0, 122, 255, 0.4); }',

        /* Secondary Button */
        '.pz-cb-btn-ess {',
        '  background: var(--pz-btn-sec-bg); color: var(--pz-btn-sec-text);',
        '  border-color: var(--pz-btn-sec-border);',
        '  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04), inset 0 1px 0 var(--pz-glass-glow);',
        '}',
        '.pz-cb-btn-ess:hover { background: rgba(255, 255, 255, 0.3); }',

        /* Keyframes */
        '@keyframes pzOverlayIn { from { opacity: 0; } to { opacity: 1; } }',
        '@keyframes pzCbIn { from { opacity: 0; transform: translateY(16px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }'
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
                /* Apple-style Crisp Shield/Cookie SVG */
                '<svg viewBox="0 0 24 24"><path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10.5,5.5A1.5,1.5 0 0,1 12,7A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 9,7A1.5,1.5 0 0,1 10.5,5.5M7.5,10A1.5,1.5 0 0,1 9,11.5A1.5,1.5 0 0,1 7.5,13A1.5,1.5 0 0,1 6,11.5A1.5,1.5 0 0,1 7.5,10M15,11A1.5,1.5 0 0,1 16.5,12.5A1.5,1.5 0 0,1 15,14A1.5,1.5 0 0,1 13.5,12.5A1.5,1.5 0 0,1 15,11M11,15A1.5,1.5 0 0,1 12.5,16.5A1.5,1.5 0 0,1 11,18A1.5,1.5 0 0,1 9.5,16.5A1.5,1.5 0 0,1 11,15Z"/></svg>',
            '</div>',
            '<h2 class="pz-cb-title" id="pzCbTitle">We value your privacy</h2>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>Enhancing Platform Experience</div>',
        '<p class="pz-cb-body">',
            'PhotoZone Graphy uses cookies to maintain secure sessions, remember preferences, and optimize system speed. ',
            'By continuing, you agree to our ',
            '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ',
            '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ',
            '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.',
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
        overlay.style.animation = 'pzOverlayIn 0.2s ease reverse both';
        panel.style.animation = 'pzCbIn 0.2s ease reverse both';
        setTimeout(function () { overlay.remove(); }, 200);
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
