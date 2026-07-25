(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    // Load Inter font for premium typography with system fallback
    var fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
    document.head.appendChild(fontLink);

    var css = [
        '.pz-glass-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.25);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:2147483640;display:flex;align-items:flex-end;justify-content:center;padding:0 16px 24px;animation:pzGlassOverlayIn 0.4s cubic-bezier(0.22,0.61,0.36,1) both;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
        '@media(min-width:640px){.pz-glass-overlay{align-items:center;padding:24px}}',
        '.pz-glass-cb{position:relative;width:min(92vw,520px);padding:32px 32px 28px;border-radius:24px;background:rgba(255,255,255,0.72);backdrop-filter:blur(40px) saturate(180%);-webkit-backdrop-filter:blur(40px) saturate(180%);border:1px solid rgba(255,255,255,0.5);box-shadow:0 0 0 1px rgba(255,255,255,0.2) inset,0 8px 32px rgba(0,0,0,0.08),0 2px 8px rgba(0,0,0,0.04),0 20px 60px rgba(0,0,0,0.06);animation:pzGlassCbIn 0.5s cubic-bezier(0.22,0.61,0.36,1) 0.05s both;overflow:hidden}',
        '.pz-glass-cb::before{content:"";position:absolute;top:0;left:0;right:0;height:55%;background:linear-gradient(180deg,rgba(255,255,255,0.85) 0%,rgba(255,255,255,0.4) 40%,rgba(255,255,255,0.05) 100%);border-radius:24px 24px 40% 40%;pointer-events:none;z-index:1}',
        '.pz-glass-cb::after{content:"";position:absolute;bottom:0;left:5%;right:5%;height:30%;background:linear-gradient(0deg,rgba(255,255,255,0.3) 0%,transparent 100%);border-radius:0 0 24px 24px;pointer-events:none;z-index:1}',
        '.pz-glass-content{position:relative;z-index:2}',
        '.pz-glass-head{display:flex;align-items:center;gap:14px;margin-bottom:16px}',
        '.pz-glass-icon{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,0.6);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.8);box-shadow:0 2px 8px rgba(0,0,0,0.06),0 0 0 1px rgba(0,0,0,0.02) inset;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
        '.pz-glass-title{font-size:17px;font-weight:700;color:#0f172a;margin:0;letter-spacing:-0.3px;line-height:1.3}',
        '.pz-glass-badge{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#059669;letter-spacing:0.4px;text-transform:uppercase;margin-bottom:14px;padding:4px 10px;background:rgba(5,150,105,0.08);border-radius:20px;border:1px solid rgba(5,150,105,0.15);width:fit-content}',
        '.pz-glass-badge-dot{width:6px;height:6px;border-radius:50%;background:#10b981;box-shadow:0 0 6px rgba(16,185,129,0.4);animation:pzPulse 2.5s ease-in-out infinite}',
        '.pz-glass-body{font-size:13.5px;line-height:1.7;color:#475569;margin:0 0 20px;font-weight:400}',
        '.pz-glass-body a{color:#2563eb;text-decoration:none;font-weight:600;border-bottom:1.5px solid rgba(37,99,235,0.2);transition:all 0.2s ease;position:relative}',
        '.pz-glass-body a:hover{border-bottom-color:#2563eb;color:#1d4ed8}',
        '.pz-glass-divider{height:1px;background:linear-gradient(90deg,transparent 0%,rgba(148,163,184,0.25) 20%,rgba(148,163,184,0.25) 80%,transparent 100%);margin:0 0 20px;position:relative}',
        '.pz-glass-divider::after{content:"";position:absolute;top:0;left:30%;right:30%;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.6),transparent)}',
        '.pz-glass-btns{display:flex;gap:12px}',
        '@media(max-width:480px){.pz-glass-cb{padding:24px 22px 22px;border-radius:20px}.pz-glass-btns{flex-direction:column;gap:10px}.pz-glass-title{font-size:16px}.pz-glass-body{font-size:13px}}',
        '.pz-glass-btn{flex:1;padding:12px 20px;border-radius:12px;font-size:13.5px;font-weight:600;font-family:inherit;cursor:pointer;border:none;transition:all 0.2s cubic-bezier(0.22,0.61,0.36,1);letter-spacing:0.2px;line-height:1.4;white-space:nowrap;position:relative;overflow:hidden}',
        '.pz-glass-btn::before{content:"";position:absolute;top:0;left:-100%;width:100%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent);transition:left 0.5s ease}',
        '.pz-glass-btn:hover::before{left:100%}',
        '.pz-glass-btn:focus-visible{outline:3px solid #93c5fd;outline-offset:2px}',
        '.pz-glass-btn:active{transform:scale(0.97)}',
        '.pz-glass-btn-all{background:rgba(15,23,42,0.92);color:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.1),0 4px 12px rgba(15,23,42,0.15),0 0 0 1px rgba(255,255,255,0.1) inset;backdrop-filter:blur(8px)}',
        '.pz-glass-btn-all:hover{background:rgba(15,23,42,1);box-shadow:0 2px 6px rgba(0,0,0,0.12),0 8px 24px rgba(15,23,42,0.2),0 0 0 1px rgba(255,255,255,0.15) inset;transform:translateY(-1px)}',
        '.pz-glass-btn-ess{background:rgba(255,255,255,0.55);color:#334155;border:1px solid rgba(148,163,184,0.35);box-shadow:0 1px 3px rgba(0,0,0,0.04),0 0 0 1px rgba(255,255,255,0.5) inset;backdrop-filter:blur(8px)}',
        '.pz-glass-btn-ess:hover{background:rgba(255,255,255,0.75);border-color:rgba(148,163,184,0.5);box-shadow:0 2px 8px rgba(0,0,0,0.06),0 0 0 1px rgba(255,255,255,0.6) inset;transform:translateY(-1px);color:#1e293b}',
        '@keyframes pzGlassOverlayIn{from{opacity:0}to{opacity:1}}',
        '@keyframes pzGlassCbIn{from{opacity:0;transform:translateY(30px) scale(0.96);filter:blur(8px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}',
        '@keyframes pzPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(0.85)}}',
        '@keyframes pzGlassDismiss{from{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}to{opacity:0;transform:translateY(20px) scale(0.95);filter:blur(4px)}}',
        '.pz-glass-overlay.dismiss{animation:pzGlassOverlayIn 0.25s ease reverse both}',
        '.pz-glass-overlay.dismiss .pz-glass-cb{animation:pzGlassDismiss 0.3s cubic-bezier(0.55,0,1,0.45) both}'
    ].join('');

    var styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    var overlay = document.createElement('div');
    overlay.className = 'pz-glass-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pzGlassTitle');

    var panel = document.createElement('div');
    panel.className = 'pz-glass-cb';
    panel.innerHTML = [
        '<div class="pz-glass-content">',
        '<div class="pz-glass-head">',
        '<div class="pz-glass-icon" aria-hidden="true">',
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">',
        '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm0-8h-2V7h2v2z" fill="#f59e0b" opacity="0.9"/>',
        '<circle cx="12" cy="12" r="9" stroke="#f59e0b" stroke-width="1.5" fill="none" opacity="0.3"/>',
        '<path d="M8 12h8M12 8v8" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" opacity="0.4"/>',
        '</svg>',
        '</div>',
        '<p class="pz-glass-title" id="pzGlassTitle">We value your privacy</p>',
        '</div>',
        '<div class="pz-glass-badge"><span class="pz-glass-badge-dot"></span>For Enhancing Platform Performance</div>',
        '<p class="pz-glass-body">',
        'PhotoZone Graphy uses cookies to keep you logged in, remember preferences, and improve your experience. ',
        'By continuing you agree to our ',
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ',
        '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ',
        '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.',
        '</p>',
        '<div class="pz-glass-divider"></div>',
        '<div class="pz-glass-btns">',
        '<button class="pz-glass-btn pz-glass-btn-ess" id="pzGlassAccEss">Accept Essential Only</button>',
        '<button class="pz-glass-btn pz-glass-btn-all" id="pzGlassAccAll">Accept All Cookies</button>',
        '</div>',
        '</div>'
    ].join('');

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.classList.add('dismiss');
        setTimeout(function () { overlay.remove(); }, 350);
    }

    document.getElementById('pzGlassAccAll').addEventListener('click', function () { dismiss('all'); });
    document.getElementById('pzGlassAccEss').addEventListener('click', function () { dismiss('essential'); });

    overlay.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') dismiss('essential');
    });

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) dismiss('essential');
    });

    setTimeout(function () {
        var btn = document.getElementById('pzGlassAccAll');
        if (btn) btn.focus();
    }, 400);
})();
