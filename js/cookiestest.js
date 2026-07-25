(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        /* Deep Dark Liquid Glass Base Variables */
        ':root {',
        '  --pz-glass-bg: rgba(16, 18, 27, 0.68);',
        '  --pz-glass-border-top: rgba(255, 255, 255, 0.28);',
        '  --pz-glass-border-bottom: rgba(255, 255, 255, 0.06);',
        '  --pz-glass-glow: rgba(255, 255, 255, 0.12);',
        '  --pz-text-primary: #f5f5f7;',
        '  --pz-text-secondary: rgba(235, 235, 245, 0.72);',
        '  --pz-link: #64d2ff;',
        '  --pz-btn-pri-bg: linear-gradient(135deg, rgba(10, 132, 255, 0.95), rgba(0, 91, 234, 0.85));',
        '  --pz-btn-pri-glow: rgba(10, 132, 255, 0.45);',
        '  --pz-btn-sec-bg: rgba(255, 255, 255, 0.08);',
        '  --pz-btn-sec-border: rgba(255, 255, 255, 0.14);',
        '}',

        /* Backdrop Blur Overlay */
        '.pz-cb-overlay {',
        '  position: fixed;',
        '  inset: 0;',
        '  background: rgba(0, 0, 0, 0.45);',
        '  backdrop-filter: blur(12px) saturate(160%);',
        '  -webkit-backdrop-filter: blur(12px) saturate(160%);',
        '  z-index: 2147483640;',
        '  display: flex;',
        '  align-items: flex-end;',
        '  justify-content: center;',
        '  padding: 0 16px calc(20px + env(safe-area-inset-bottom, 0px));',
        '  animation: pzOverlayIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;',
        '}',
        '@media (min-width: 640px) {',
        '  .pz-cb-overlay { align-items: center; padding: 24px; }',
        '}',

        /* Main Realistic Glass Panel */
        '.pz-cb {',
        '  background: var(--pz-glass-bg);',
        '  backdrop-filter: blur(36px) saturate(220%);',
        '  -webkit-backdrop-filter: blur(36px) saturate(220%);',
        '  border-radius: 28px;',
        '  width: min(100%, 520px);',
        '  padding: 28px 30px 26px;',
        '  box-shadow: ',
        '    0 30px 60px -12px rgba(0, 0, 0, 0.56),',
        '    0 18px 36px -18px rgba(0, 0, 0, 0.4),',
        '    inset 0 1px 0 0 var(--pz-glass-border-top),',
        '    inset 0 -1px 0 0 var(--pz-glass-border-bottom);',
        '  border: 1px solid rgba(255, 255, 255, 0.12);',
        '  animation: pzCbIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.1) both;',
        '  position: relative;',
        '  overflow: hidden;',
        '}',

        /* Top Specular Light Reflection Ring */
        '.pz-cb::before {',
        '  content: "";',
        '  position: absolute;',
        '  top: 0; left: 0; right: 0; height: 45%;',
        '  background: linear-gradient(180deg, var(--pz-glass-glow) 0%, rgba(255,255,255,0) 100%);',
        '  pointer-events: none;',
        '  border-radius: 28px 28px 0 0;',
        '}',

        /* Bottom Liquid Refraction Accent */
        '.pz-cb::after {',
        '  content: "";',
        '  position: absolute;',
        '  bottom: -30%; right: -20%; width: 220px; height: 220px;',
        '  background: radial-gradient(circle, rgba(10, 132, 255, 0.18) 0%, rgba(0, 0, 0, 0) 70%);',
        '  pointer-events: none;',
        '}',

        /* Header Layout & Serif Title */
        '.pz-cb-head { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; position: relative; z-index: 1; }',
        '.pz-cb-icon {',
        '  width: 44px; height: 44px; border-radius: 14px;',
        '  background: rgba(255, 255, 255, 0.08);',
        '  backdrop-filter: blur(16px);',
        '  border: 1px solid rgba(255, 255, 255, 0.2);',
        '  display: flex; align-items: center; justify-content: center; flex-shrink: 0;',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 8px 16px rgba(0, 0, 0, 0.2);',
        '}',
        '.pz-cb-icon svg { width: 22px; height: 22px; fill: var(--pz-text-primary); filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3)); }',
        '.pz-cb-title {',
        '  font-family: "Georgia", "Times New Roman", Times, serif;',
        '  font-size: 21px; font-weight: 500; color: var(--pz-text-primary);',
        '  margin: 0; letter-spacing: -0.2px; text-shadow: 0 2px 4px rgba(0,0,0,0.4);',
        '}',

        /* Status Badge */
        '.pz-cb-badge {',
        '  display: inline-flex; align-items: center; gap: 6px;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 11px; font-weight: 600; color: rgba(235, 235, 245, 0.6);',
        '  letter-spacing: 0.6px; text-transform: uppercase; margin-bottom: 14px;',
        '  position: relative; z-index: 1;',
        '}',
        '.pz-cb-badge-dot { width: 7px; height: 7px; border-radius: 50%; background: #30d158; flex-shrink: 0; box-shadow: 0 0 10px rgba(48, 209, 88, 0.8); }',

        /* Body & Links */
        '.pz-cb-body {',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 13.5px; line-height: 1.6; color: var(--pz-text-secondary); margin: 0 0 22px;',
        '  font-weight: 400; position: relative; z-index: 1;',
        '  -webkit-font-smoothing: antialiased;',
        '}',
        '.pz-cb-body a { color: var(--pz-link); text-decoration: none; font-weight: 500; transition: all 0.2s; border-bottom: 1px solid rgba(100, 210, 255, 0.3); }',
        '.pz-cb-body a:hover { opacity: 0.85; border-bottom-color: var(--pz-link); text-shadow: 0 0 8px rgba(100, 210, 255, 0.4); }',

        /* Button Action Group */
        '.pz-cb-btns { display: flex; gap: 12px; position: relative; z-index: 1; }',
        '@media (max-width: 480px) { .pz-cb-btns { flex-direction: column-reverse; } }',
        '.pz-cb-btn {',
        '  flex: 1; padding: 13px 20px; border-radius: 16px; font-size: 14px; font-weight: 600;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  cursor: pointer; border: 1px solid transparent;',
        '  transition: all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);',
        '  letter-spacing: -0.1px; line-height: 1.2; text-align: center;',
        '  backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);',
        '  user-select: none; -webkit-user-select: none;',
        '}',
        '.pz-cb-btn:focus-visible { outline: 3px solid var(--pz-link); outline-offset: 2px; }',
        '.pz-cb-btn:active { transform: scale(0.96); }',

        /* Primary Glass Button */
        '.pz-cb-btn-all {',
        '  background: var(--pz-btn-pri-bg); color: #ffffff;',
        '  border: 1px solid rgba(255, 255, 255, 0.35);',
        '  box-shadow: 0 8px 24px var(--pz-btn-pri-glow), inset 0 1px 0 rgba(255, 255, 255, 0.4);',
        '}',
        '.pz-cb-btn-all:hover {',
        '  transform: translateY(-1px);',
        '  box-shadow: 0 12px 28px var(--pz-btn-pri-glow), inset 0 1px 0 rgba(255, 255, 255, 0.6);',
        '}',

        /* Secondary Glass Button */
        '.pz-cb-btn-ess {',
        '  background: var(--pz-btn-sec-bg); color: var(--pz-text-primary);',
        '  border-color: var(--pz-btn-sec-border);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15), 0 4px 12px rgba(0, 0, 0, 0.2);',
        '}',
        '.pz-cb-btn-ess:hover {',
        '  background: rgba(255, 255, 255, 0.14);',
        '  border-color: rgba(255, 255, 255, 0.28);',
        '  transform: translateY(-1px);',
        '}',

        /* Keyframe Animations */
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
                '<svg viewBox="0 0 24 24"><path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10.5,5.5A1.5,1.5 0 0,1 12,7A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 9,7A1.5,1.5 0 0,1 10.5,5.5M7.5,10A1.5,1.5 0 0,1 9,11.5A1.5,1.5 0 0,1 7.5,13A1.5,1.5 0 0,1 6,11.5A1.5,1.5 0 0,1 7.5,10M15,11A1.5,1.5 0 0,1 16.5,12.5A1.5,1.5 0 0,1 15,14A1.5,1.5 0 0,1 13.5,12.5A1.5,1.5 0 0,1 15,11M11,15A1.5,1.5 0 0,1 12.5,16.5A1.5,1.5 0 0,1 11,18A1.5,1.5 0 0,1 9.5,16.5A1.5,1.5 0 0,1 11,15Z"/></svg>',
            '</div>',
            '<h2 class="pz-cb-title" id="pzCbTitle">We value your privacy</h2>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>Enhancing Platform Experience</div>',
        '<p class="pz-cb-body">',
            'PhotoZone Graphy uses cookies to keep you logged in, remember preferences, and optimize performance. ',
            'By continuing, you agree to our ',
            '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ',
            '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ',
            '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.',
        '</p>',
        '<div class="pz-cb-btns">',
            '<button class="pz-cb-btn pz-cb-btn-ess" id="pzAccEss">Essential Only</button>',
            '<button class="pz-cb-btn pz-cb-btn-all" id="pzAccAll">Accept All Cookies</button>',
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
