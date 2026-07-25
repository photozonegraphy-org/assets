(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        ':root {',
        '  --pz-glass-bg: rgba(18, 20, 29, 0.09);',
        '  --pz-glass-border-top: rgba(255, 255, 255, 0.35);',
        '  --pz-glass-border-bottom: rgba(255, 255, 255, 0.08);',
        '  --pz-glass-specular: rgba(255, 255, 255, 0.22);',
        '  --pz-text-primary: #ffffff;',
        '  --pz-text-secondary: rgba(240, 240, 245, 0.82);',
        '  --pz-link: #64d2ff;',
        '  --pz-btn-pri-bg: rgba(10, 132, 255, 0.42);',
        '  --pz-btn-pri-border: rgba(120, 190, 255, 0.65);',
        '  --pz-btn-sec-bg: rgba(255, 255, 255, 0.04);',
        '  --pz-btn-sec-border: rgba(255, 255, 255, 0.22);',
        '  --pz-icon-bg: rgba(255, 255, 255, 0.05);',
        '  --pz-icon-border: rgba(255, 255, 255, 0.32);',
        '  --pz-text-shadow-soft: 0 1px 3px rgba(0, 0, 0, 0.4);',
        '  --pz-text-shadow-strong: 0 2px 8px rgba(0, 0, 0, 0.5);',
        '}',

        /* Light-background variant — flipped by JS luminance detection */
        '.pz-cb--light {',
        '  --pz-glass-bg: rgba(255, 255, 255, 0.28);',
        '  --pz-glass-border-top: rgba(255, 255, 255, 0.75);',
        '  --pz-glass-border-bottom: rgba(0, 0, 0, 0.06);',
        '  --pz-glass-specular: rgba(255, 255, 255, 0.55);',
        '  --pz-text-primary: #14161f;',
        '  --pz-text-secondary: rgba(28, 30, 40, 0.78);',
        '  --pz-link: #0a6dd1;',
        '  --pz-btn-pri-bg: rgba(10, 132, 255, 0.9);',
        '  --pz-btn-pri-border: rgba(10, 100, 220, 0.55);',
        '  --pz-btn-sec-bg: rgba(20, 22, 31, 0.05);',
        '  --pz-btn-sec-border: rgba(20, 22, 31, 0.18);',
        '  --pz-icon-bg: rgba(20, 22, 31, 0.05);',
        '  --pz-icon-border: rgba(20, 22, 31, 0.16);',
        '  --pz-text-shadow-soft: 0 1px 2px rgba(255, 255, 255, 0.5);',
        '  --pz-text-shadow-strong: 0 1px 3px rgba(255, 255, 255, 0.6);',
        '}',

        '.pz-cb-overlay {',
        '  position: fixed;',
        '  inset: 0;',
        '  background: rgba(0, 0, 0, 0.2);',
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
        '  backdrop-filter: blur(48px) saturate(210%);',
        '  -webkit-backdrop-filter: blur(48px) saturate(210%);',
        '  border-radius: 28px;',
        '  width: 100%;',
        '  max-width: 500px;',
        '  padding: 26px 28px 24px;',
        '  box-shadow: ',
        '    0 32px 64px -12px rgba(0, 0, 0, 0.35),',
        '    0 16px 32px -16px rgba(0, 0, 0, 0.25),',
        '    inset 0 1px 1px 0 var(--pz-glass-border-top),',
        '    inset 0 -1px 1px 0 var(--pz-glass-border-bottom);',
        '  border: 1px solid rgba(255, 255, 255, 0.16);',
        '  animation: pzCbIn 0.42s cubic-bezier(0.175, 0.885, 0.32, 1.12) both;',
        '  position: relative;',
        '  overflow: hidden;',
        '  box-sizing: border-box;',
        '  transition: background 0.4s ease, border-color 0.4s ease;',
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

        /* Rain layer — sits above the glass tint, below the content */
        '.pz-cb-rain {',
        '  position: absolute;',
        '  inset: 0;',
        '  overflow: hidden;',
        '  pointer-events: none;',
        '  border-radius: 28px;',
        '  z-index: 0;',
        '  mix-blend-mode: normal;',
        '}',
        '.pz-drop {',
        '  position: absolute;',
        '  top: -40px;',
        '  border-radius: 50%;',
        '  will-change: transform, opacity;',
        '  animation-name: pzDropFall;',
        '  animation-timing-function: cubic-bezier(0.55, 0.06, 0.68, 0.19);',
        '  animation-iteration-count: infinite;',
        '}',
        /* Each drop = highlight (top-left specular) + body shading + refraction rim, layered via box-shadow */
        '.pz-drop::before {',
        '  content: "";',
        '  position: absolute;',
        '  inset: 0;',
        '  border-radius: 50%;',
        '  background:',
        '    radial-gradient(circle at 30% 22%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.35) 14%, rgba(255,255,255,0) 30%),',
        '    radial-gradient(circle at 68% 78%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 24%),',
        '    radial-gradient(circle at 50% 50%, rgba(255,255,255,0.06) 40%, rgba(0,0,0,0.18) 78%, rgba(0,0,0,0.35) 100%);',
        '  box-shadow:',
        '    inset 0 1px 1px rgba(255,255,255,0.6),',
        '    inset 0 -2px 3px rgba(0,0,0,0.25);',
        '}',
        /* Falling trail / smear behind the drop */
        '.pz-drop::after {',
        '  content: "";',
        '  position: absolute;',
        '  left: 50%;',
        '  bottom: 100%;',
        '  width: 34%;',
        '  height: 46px;',
        '  transform: translateX(-50%);',
        '  background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.16) 60%, rgba(255,255,255,0.32) 100%);',
        '  border-radius: 50% 50% 40% 40% / 60% 60% 40% 40%;',
        '  filter: blur(0.4px);',
        '}',
        '@keyframes pzDropFall {',
        '  0% { transform: translate3d(0, -10%, 0) scale(var(--pz-drop-scale, 1)); opacity: 0; }',
        '  8% { opacity: var(--pz-drop-op, 0.55); }',
        '  78% { opacity: var(--pz-drop-op, 0.55); }',
        '  92% { opacity: 0; }',
        '  100% { transform: translate3d(var(--pz-drop-drift, 6px), 340%, 0) scale(var(--pz-drop-scale, 1)); opacity: 0; }',
        '}',
        /* Occasional small satellite droplets clinging near a big drop, for realism */
        '.pz-drop-sm {',
        '  position: absolute;',
        '  border-radius: 50%;',
        '  background: radial-gradient(circle at 32% 28%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.15) 30%, rgba(255,255,255,0) 55%), rgba(255,255,255,0.05);',
        '  box-shadow: inset 0 1px 1px rgba(255,255,255,0.5), inset 0 -1px 2px rgba(0,0,0,0.2);',
        '  will-change: transform, opacity;',
        '  animation-name: pzDropFall;',
        '  animation-timing-function: cubic-bezier(0.55, 0.06, 0.68, 0.19);',
        '  animation-iteration-count: infinite;',
        '}',

        '@media (prefers-reduced-motion: reduce) {',
        '  .pz-cb-rain { display: none; }',
        '}',

        '.pz-cb-head { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; position: relative; z-index: 2; }',
        '.pz-cb-icon {',
        '  width: 42px; height: 42px; border-radius: 14px;',
        '  background: var(--pz-icon-bg);',
        '  backdrop-filter: blur(20px);',
        '  border: 1px solid var(--pz-icon-border);',
        '  display: flex; align-items: center; justify-content: center; flex-shrink: 0;',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4), 0 8px 16px rgba(0, 0, 0, 0.15);',
        '  transition: background 0.4s ease, border-color 0.4s ease;',
        '}',
        '.pz-cb-icon svg { width: 22px; height: 22px; fill: var(--pz-text-primary); filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15)); transition: fill 0.4s ease; }',

        '.pz-cb-title {',
        '  font-family: "Georgia", "Times New Roman", Times, serif;',
        '  font-size: 20px; font-weight: 500; color: var(--pz-text-primary);',
        '  margin: 0; letter-spacing: -0.3px; text-shadow: var(--pz-text-shadow-strong);',
        '  line-height: 1.25; text-wrap: balance;',
        '  transition: color 0.4s ease, text-shadow 0.4s ease;',
        '}',

        '.pz-cb-badge {',
        '  display: inline-flex; align-items: center; gap: 7px;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 11px; font-weight: 600; color: var(--pz-text-secondary);',
        '  letter-spacing: 0.8px; text-transform: uppercase; margin-bottom: 14px;',
        '  position: relative; z-index: 2;',
        '  transition: color 0.4s ease;',
        '}',
        '.pz-cb-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #30d158; flex-shrink: 0; box-shadow: 0 0 10px #30d158; }',

        '.pz-cb-body {',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 13.5px; line-height: 1.55; color: var(--pz-text-secondary); margin: 0 0 22px;',
        '  font-weight: 400; position: relative; z-index: 2;',
        '  -webkit-font-smoothing: antialiased;',
        '  text-shadow: var(--pz-text-shadow-soft);',
        '  transition: color 0.4s ease, text-shadow 0.4s ease;',
        '}',
        '.pz-cb-body a { color: var(--pz-link); text-decoration: none; font-weight: 500; transition: all 0.2s; border-bottom: 1px solid rgba(100, 210, 255, 0.4); }',
        '.pz-cb-body a:hover { opacity: 0.9; border-bottom-color: var(--pz-link); text-shadow: 0 0 8px rgba(100, 210, 255, 0.6); }',

        '.pz-cb-btns { display: flex; gap: 10px; position: relative; z-index: 2; }',
        '@media (max-width: 440px) { .pz-cb-btns { flex-direction: column-reverse; } }',
        '.pz-cb-btn {',
        '  flex: 1; padding: 12px 18px; border-radius: 16px; font-size: 14px; font-weight: 600;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  cursor: pointer; border: 1px solid transparent;',
        '  transition: all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);',
        '  letter-spacing: -0.1px; line-height: 1.2; text-align: center;',
        '  backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);',
        '  user-select: none; -webkit-user-select: none;',
        '  box-sizing: border-box;',
        '}',
        '.pz-cb-btn:focus-visible { outline: 3px solid var(--pz-link); outline-offset: 2px; }',
        '.pz-cb-btn:active { transform: scale(0.96); }',

        '.pz-cb-btn-all {',
        '  background: var(--pz-btn-pri-bg); color: #ffffff;',
        '  border: 1px solid var(--pz-btn-pri-border);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 6px 20px rgba(10, 132, 255, 0.25);',
        '  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);',
        '}',
        '.pz-cb-btn-all:hover {',
        '  background: rgba(10, 132, 255, 0.58);',
        '  border-color: rgba(160, 210, 255, 0.85);',
        '  transform: translateY(-1px);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 8px 24px rgba(10, 132, 255, 0.35);',
        '}',

        '.pz-cb-btn-ess {',
        '  background: var(--pz-btn-sec-bg); color: var(--pz-text-primary);',
        '  border: 1px solid var(--pz-btn-sec-border);',
        '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 4px 12px rgba(0, 0, 0, 0.15);',
        '  text-shadow: var(--pz-text-shadow-soft);',
        '  transition: background 0.4s ease, border-color 0.4s ease, color 0.4s ease;',
        '}',
        '.pz-cb-btn-ess:hover {',
        '  background: rgba(255, 255, 255, 0.12);',
        '  border-color: rgba(255, 255, 255, 0.38);',
        '  transform: translateY(-1px);',
        '}',
        '.pz-cb--light .pz-cb-btn-ess:hover {',
        '  background: rgba(20, 22, 31, 0.1);',
        '  border-color: rgba(20, 22, 31, 0.3);',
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
        '<div class="pz-cb-rain" id="pzCbRain" aria-hidden="true"></div>',
        '<div class="pz-cb-head">',
        '<div class="pz-cb-icon" aria-hidden="true">',
        '<svg viewBox="0 0 24 24"><path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10.5,5.5A1.5,1.5 0 0,1 12,7A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 9,7A1.5,1.5 0 0,1 10.5,5.5M7.5,10A1.5,1.5 0 0,1 9,11.5A1.5,1.5 0 0,1 7.5,13A1.5,1.5 0 0,1 6,11.5A1.5,1.5 0 0,1 7.5,10M15,11A1.5,1.5 0 0,1 16.5,12.5A1.5,1.5 0 0,1 15,14A1.5,1.5 0 0,1 13.5,12.5A1.5,1.5 0 0,1 15,11M11,15A1.5,1.5 0 0,1 12.5,16.5A1.5,1.5 0 0,1 11,18A1.5,1.5 0 0,1 9.5,16.5A1.5,1.5 0 0,1 11,15Z"/></svg>',
        '</div>',
        '<h2 class="pz-cb-title" id="pzCbTitle">Your Privacy Matters</h2>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>Better Performance, Better Experience</div>',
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

    /* ---------- Rain generation ---------- */
    (function buildRain() {
        var rainLayer = document.getElementById('pzCbRain');
        if (!rainLayer) return;

        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) return;

        var bigDropCount = 14;
        var smallDropCount = 10;
        var frag = document.createDocumentFragment();

        function rand(min, max) { return Math.random() * (max - min) + min; }

        for (var i = 0; i < bigDropCount; i++) {
            var d = document.createElement('div');
            d.className = 'pz-drop';
            var size = rand(5, 13);
            var left = rand(0, 100);
            var duration = rand(2.6, 5.5);
            var delay = rand(-5, 2);
            var drift = rand(-14, 14);
            var op = rand(0.35, 0.7);

            d.style.width = size + 'px';
            d.style.height = (size * rand(1.15, 1.4)) + 'px';
            d.style.left = left + '%';
            d.style.animationDuration = duration + 's';
            d.style.animationDelay = delay + 's';
            d.style.setProperty('--pz-drop-drift', drift + 'px');
            d.style.setProperty('--pz-drop-op', op);
            d.style.setProperty('--pz-drop-scale', rand(0.85, 1.15));
            frag.appendChild(d);
        }

        for (var j = 0; j < smallDropCount; j++) {
            var s = document.createElement('div');
            s.className = 'pz-drop-sm';
            var ssize = rand(2, 4.5);
            var sleft = rand(0, 100);
            var sduration = rand(1.8, 3.6);
            var sdelay = rand(-4, 2);
            var sdrift = rand(-8, 8);
            var sop = rand(0.25, 0.5);

            s.style.width = ssize + 'px';
            s.style.height = ssize + 'px';
            s.style.left = sleft + '%';
            s.style.animationDuration = sduration + 's';
            s.style.animationDelay = sdelay + 's';
            s.style.setProperty('--pz-drop-drift', sdrift + 'px');
            s.style.setProperty('--pz-drop-op', sop);
            frag.appendChild(s);
        }

        rainLayer.appendChild(frag);
    })();

    /* ---------- Adaptive text color based on background luminance ---------- */
    (function adaptTextColor() {
        function parseColor(str) {
            if (!str) return null;
            var m = str.match(/rgba?\(([^)]+)\)/);
            if (!m) return null;
            var parts = m[1].split(',').map(function (v) { return parseFloat(v); });
            if (parts.length < 3) return null;
            return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
        }

        function relLuminance(r, g, b) {
            // Perceived luminance (fast approximation, good enough for UI contrast decisions)
            return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        }

        function sampleBackgroundLuminance(x, y) {
            var els;
            try {
                els = document.elementsFromPoint(x, y);
            } catch (e) {
                return null;
            }
            if (!els) return null;

            for (var i = 0; i < els.length; i++) {
                var el = els[i];
                if (!el || el === overlay || panel.contains(el)) continue;

                var cs = window.getComputedStyle(el);
                var bg = parseColor(cs.backgroundColor);

                if (bg && bg.a > 0.15) {
                    return relLuminance(bg.r, bg.g, bg.b);
                }
            }
            return null;
        }

        function applyTheme() {
            var rect = panel.getBoundingClientRect();
            var points = [
                [rect.left + rect.width * 0.5, rect.top + rect.height * 0.15],
                [rect.left + rect.width * 0.2, rect.top + rect.height * 0.5],
                [rect.left + rect.width * 0.8, rect.top + rect.height * 0.5],
                [rect.left + rect.width * 0.5, rect.top + rect.height * 0.85]
            ];

            var readings = [];
            for (var i = 0; i < points.length; i++) {
                var lum = sampleBackgroundLuminance(points[i][0], points[i][1]);
                if (lum !== null) readings.push(lum);
            }

            if (readings.length === 0) {
                // Fallback: use document body / html background
                var bodyBg = parseColor(window.getComputedStyle(document.body).backgroundColor) ||
                    parseColor(window.getComputedStyle(document.documentElement).backgroundColor);
                if (bodyBg && bodyBg.a > 0.05) {
                    readings.push(relLuminance(bodyBg.r, bodyBg.g, bodyBg.b));
                }
            }

            if (readings.length === 0) return; // keep default (dark) theme

            var avg = readings.reduce(function (a, b) { return a + b; }, 0) / readings.length;

            if (avg > 0.55) {
                panel.classList.add('pz-cb--light');
            } else {
                panel.classList.remove('pz-cb--light');
            }
        }

        // Initial check after layout settles, then re-check on resize/scroll (background may be parallax/responsive)
        requestAnimationFrame(function () {
            requestAnimationFrame(applyTheme);
        });

        var resizeHandler = function () { applyTheme(); };
        window.addEventListener('resize', resizeHandler);
        window.addEventListener('scroll', resizeHandler, { passive: true });

        // Clean up listeners once the modal is dismissed
        overlay.addEventListener('pz-dismissed', function () {
            window.removeEventListener('resize', resizeHandler);
            window.removeEventListener('scroll', resizeHandler);
        });
    })();

    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.style.animation = 'pzOverlayIn 0.22s ease reverse both';
        panel.style.animation = 'pzCbIn 0.22s ease reverse both';
        overlay.dispatchEvent(new Event('pz-dismissed'));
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
