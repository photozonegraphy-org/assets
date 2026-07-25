(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        /* Overlay with subtle dimming and background blur */
        '.pz-cb-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.15);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:20px;animation:pzOverlayIn 0.4s cubic-bezier(0.16,1,0.3,1) both}',
        
        /* Main Apple Liquid Glass Panel */
        '.pz-cb{background:rgba(255,255,255,0.65);backdrop-filter:blur(24px) saturate(200%);-webkit-backdrop-filter:blur(24px) saturate(200%);border:1px solid rgba(255,255,255,0.5);border-radius:28px;width:100%;max-width:420px;padding:28px;box-shadow:0 24px 48px rgba(0,0,0,0.12),inset 0 1px 0 rgba(255,255,255,0.8);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Segoe UI",Roboto,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;animation:pzCbIn 0.5s cubic-bezier(0.16,1,0.3,1) both;box-sizing:border-box;position:relative}',
        
        /* Header & Typography */
        '.pz-cb-head{display:flex;align-items:center;gap:16px;margin:0 0 16px}',
        
        /* Glassy App-like Icon */
        '.pz-cb-icon{width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,rgba(255,255,255,0.9),rgba(255,255,255,0.3));box-shadow:0 4px 12px rgba(0,0,0,0.08),inset 0 1px 0 rgba(255,255,255,0.9);display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0}',
        
        '.pz-cb-title{font-size:18px;font-weight:600;color:#000;margin:0;letter-spacing:-0.4px}',
        
        '.pz-cb-badge{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:rgba(0,0,0,0.5);letter-spacing:0.2px;text-transform:uppercase;margin:0 0 12px}',
        '.pz-cb-badge-dot{width:6px;height:6px;border-radius:50%;background:#34C759;flex-shrink:0;box-shadow:0 0 8px rgba(52,199,89,0.6)}',
        
        '.pz-cb-body{font-size:14px;line-height:1.45;color:rgba(0,0,0,0.7);margin:0 0 24px;letter-spacing:-0.1px}',
        '.pz-cb-body a{color:#0071e3;text-decoration:none;font-weight:500;transition:opacity 0.2s}',
        '.pz-cb-body a:hover{opacity:0.7;text-decoration:underline}',
        
        /* Button Layout & Styling */
        '.pz-cb-btns{display:flex;gap:12px;flex-direction:column}',
        '@media(min-width:400px){.pz-cb-btns{flex-direction:row}}',
        
        '.pz-cb-btn{flex:1;padding:14px 20px;border-radius:14px;font-size:15px;font-weight:600;font-family:inherit;cursor:pointer;border:none;transition:all 0.25s cubic-bezier(0.25,0.8,0.25,1);letter-spacing:-0.2px;display:flex;align-items:center;justify-content:center;white-space:nowrap}',
        '.pz-cb-btn:focus-visible{outline:3px solid rgba(0,113,227,0.5);outline-offset:2px}',
        
        /* Apple-style Primary Button */
        '.pz-cb-btn-all{background:#0071e3;color:#fff;box-shadow:0 4px 14px rgba(0,113,227,0.25)}',
        '.pz-cb-btn-all:hover{background:#0077ED;transform:scale(0.97)}',
        
        /* Apple-style Secondary Glass Button */
        '.pz-cb-btn-ess{background:rgba(0,0,0,0.05);color:#000;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.05)}',
        '.pz-cb-btn-ess:hover{background:rgba(0,0,0,0.08);transform:scale(0.97)}',
        
        /* Animations */
        '@keyframes pzOverlayIn{from{opacity:0}to{opacity:1}}',
        '@keyframes pzCbIn{from{opacity:0;transform:translateY(30px) scale(0.95)}to{opacity:1;transform:translateY(0) scale(1)}}'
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
        '<p class="pz-cb-title" id="pzCbTitle">We value your privacy</p>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>Enhancing Performance</div>',
        '<p class="pz-cb-body">',
        'PhotoZone Graphy uses cookies to keep you logged in, remember preferences, and improve your experience. ',
        'By continuing you agree to our ',
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms</a>, ',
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
        // Smooth reverse animations
        overlay.style.animation = 'pzOverlayIn 0.3s cubic-bezier(0.16,1,0.3,1) reverse both';
        panel.style.animation = 'pzCbIn 0.3s cubic-bezier(0.16,1,0.3,1) reverse both';
        setTimeout(function () { overlay.remove(); }, 300);
    }

    document.getElementById('pzAccAll').addEventListener('click', function () { dismiss('all'); });
    document.getElementById('pzAccEss').addEventListener('click', function () { dismiss('essential'); });

    overlay.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') dismiss('essential');
    });

    setTimeout(function () {
        var btn = document.getElementById('pzAccAll');
        if (btn) btn.focus();
    }, 400);
})();
