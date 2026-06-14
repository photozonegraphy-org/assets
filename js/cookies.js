(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        '.pz-cb-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.38);z-index:2147483640;display:flex;align-items:flex-end;justify-content:center;padding:0 0 28px;animation:pzOverlayIn 0.28s ease both}',
        '@media(min-width:640px){.pz-cb-overlay{align-items:center;padding:0}}',
        '.pz-cb{background:#fff;border-radius:20px;width:min(92vw,560px);padding:28px 28px 24px;box-shadow:0 8px 32px rgba(0,0,0,0.14),0 1.5px 4px rgba(0,0,0,0.07);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;animation:pzCbIn 0.32s cubic-bezier(.22,.9,.38,1.05) both;position:relative}',
        '.pz-cb-head{display:flex;align-items:center;gap:12px;margin:0 0 14px}',
        '.pz-cb-icon{width:40px;height:40px;border-radius:12px;background:#F3F4F6;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:21px;line-height:1}',
        '.pz-cb-title{font-size:16px;font-weight:700;color:#111827;margin:0;letter-spacing:-0.2px}',
        '.pz-cb-body{font-size:13.5px;line-height:1.65;color:#4B5563;margin:0 0 16px}',
        '.pz-cb-body a{color:#2563EB;text-decoration:none;font-weight:500;border-bottom:1px solid rgba(37,99,235,0.25);transition:border-color 0.15s}',
        '.pz-cb-body a:hover{border-bottom-color:#2563EB}',
        '.pz-cb-divider{height:1px;background:#F3F4F6;margin:0 0 18px}',
        '.pz-cb-btns{display:flex;gap:10px}',
        '@media(max-width:480px){.pz-cb-btns{flex-direction:column}}',
        '.pz-cb-btn{flex:1;padding:11px 18px;border-radius:10px;font-size:13.5px;font-weight:600;font-family:inherit;cursor:pointer;border:1.5px solid transparent;transition:transform 0.15s,box-shadow 0.15s,background 0.15s;letter-spacing:0.1px;line-height:1.3;white-space:nowrap}',
        '.pz-cb-btn:focus-visible{outline:3px solid #93C5FD;outline-offset:2px}',
        '.pz-cb-btn:active{transform:scale(0.98)}',
        '.pz-cb-btn-all{background:#111827;color:#fff;border-color:#111827}',
        '.pz-cb-btn-all:hover{background:#1F2937;box-shadow:0 4px 14px rgba(17,24,39,0.22)}',
        '.pz-cb-btn-ess{background:#fff;color:#374151;border-color:#D1D5DB}',
        '.pz-cb-btn-ess:hover{background:#F9FAFB;border-color:#9CA3AF}',
        '.pz-cb-badge{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:#6B7280;letter-spacing:0.3px;text-transform:uppercase;margin:0 0 10px}',
        '.pz-cb-badge-dot{width:6px;height:6px;border-radius:50%;background:#22C55E;flex-shrink:0}',
        '@keyframes pzOverlayIn{from{opacity:0}to{opacity:1}}',
        '@keyframes pzCbIn{from{opacity:0;transform:translateY(20px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}'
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
        '<div class="pz-cb-icon" aria-hidden="true">&#x1F36A;</div>',
        '<p class="pz-cb-title" id="pzCbTitle">We use cookies</p>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>For Optimized Performance for browsing the Website</div>',
        '<p class="pz-cb-body">',
        'PhotoZone Graphy uses cookies to keep you logged in, remember preferences, and improve your experience. ',
        'By continuing you agree to our ',
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ',
        '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ',
        '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.',
        '</p>',
        '<div class="pz-cb-divider"></div>',
        '<div class="pz-cb-btns">',
        '<button class="pz-cb-btn pz-cb-btn-ess" id="pzAccEss">Accept Essential Only</button>',
        '<button class="pz-cb-btn pz-cb-btn-all" id="pzAccAll">Accept All Cookies</button>',
        '</div>'
    ].join('');

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.style.animation = 'pzOverlayIn 0.2s ease reverse both';
        panel.style.animation = 'pzCbIn 0.2s ease reverse both';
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
    }, 350);
})();
