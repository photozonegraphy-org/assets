(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';

    if (localStorage.getItem(STORAGE_KEY)) return;

    // ===== APPLE LIQUID GLASS CSS =====
    var css = [
        // Overlay with glass backdrop
        '.pz-cb-overlay{position:fixed;inset:0;background:rgba(255,255,255,0.28);-webkit-backdrop-filter:blur(24px) saturate(1.6);backdrop-filter:blur(24px) saturate(1.6);z-index:2147483640;display:flex;align-items:flex-end;justify-content:center;padding:0 0 28px;animation:pzOverlayIn 0.5s cubic-bezier(.22,.9,.38,1.05) both}',
        '@media(min-width:640px){.pz-cb-overlay{align-items:center;padding:0}}',
        
        // Main card – liquid glass with depth
        '.pz-cb{background:rgba(255,255,255,0.72);-webkit-backdrop-filter:blur(40px) saturate(1.8);backdrop-filter:blur(40px) saturate(1.8);border-radius:32px;width:min(92vw,560px);padding:32px 32px 28px;box-shadow:0 12px 48px rgba(0,0,0,0.08),0 4px 16px rgba(0,0,0,0.04),inset 0 1px 0 rgba(255,255,255,0.7);border:1px solid rgba(255,255,255,0.35);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,Helvetica,Arial,sans-serif;animation:pzCbIn 0.6s cubic-bezier(.22,.9,.38,1.05) both;position:relative;transition:transform 0.2s ease,box-shadow 0.3s ease}',
        '.pz-cb::before{content:"";position:absolute;inset:0;border-radius:32px;padding:1px;background:linear-gradient(135deg,rgba(255,255,255,0.5),rgba(255,255,255,0.1),rgba(255,255,255,0.3));-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}',
        '.pz-cb::after{content:"";position:absolute;inset:-1px;border-radius:33px;background:linear-gradient(135deg,rgba(255,255,255,0.4),transparent 50%,rgba(255,255,255,0.1));pointer-events:none;opacity:0.6}',
        
        // Liquid glass shimmer
        '.pz-cb-shimmer{position:absolute;inset:0;border-radius:32px;overflow:hidden;pointer-events:none;z-index:0}',
        '.pz-cb-shimmer::before{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,0.25) 45%,rgba(255,255,255,0.4) 50%,rgba(255,255,255,0.25) 55%,transparent 70%);background-size:300% 300%;animation:shimmerSweep 8s ease-in-out infinite;transform:rotate(10deg)}',
        '@keyframes shimmerSweep{0%{background-position:100% 0%}50%{background-position:0% 100%}100%{background-position:100% 0%}}',
        
        // Header with icon
        '.pz-cb-head{display:flex;align-items:center;gap:14px;margin:0 0 16px;position:relative;z-index:1}',
        '.pz-cb-icon{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,0.5);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:24px;line-height:1;box-shadow:0 2px 12px rgba(0,0,0,0.04),inset 0 1px 0 rgba(255,255,255,0.8);border:1px solid rgba(255,255,255,0.3)}',
        '.pz-cb-title{font-size:18px;font-weight:700;color:#1a1a2e;margin:0;letter-spacing:-0.3px;text-shadow:0 1px 0 rgba(255,255,255,0.5)}',
        
        // Body text
        '.pz-cb-body{font-size:14px;line-height:1.7;color:#2d2d44;margin:0 0 18px;position:relative;z-index:1;font-weight:450;text-shadow:0 1px 0 rgba(255,255,255,0.3)}',
        '.pz-cb-body a{color:#0066cc;text-decoration:none;font-weight:500;border-bottom:1.5px solid rgba(0,102,204,0.2);transition:border-color 0.2s ease,color 0.2s ease;position:relative}',
        '.pz-cb-body a:hover{border-bottom-color:#0066cc;color:#004d99}',
        
        // Badge with glass pill
        '.pz-cb-badge{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#3d3d5c;letter-spacing:0.4px;text-transform:uppercase;margin:0 0 12px;background:rgba(255,255,255,0.35);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:6px 14px 6px 10px;border-radius:100px;border:1px solid rgba(255,255,255,0.4);box-shadow:0 1px 4px rgba(0,0,0,0.02);position:relative;z-index:1;width:fit-content}',
        '.pz-cb-badge-dot{width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#34c759,#28a745);flex-shrink:0;box-shadow:0 0 8px rgba(52,199,89,0.3)}',
        
        // Divider – glass line
        '.pz-cb-divider{height:1px;background:linear-gradient(90deg,rgba(255,255,255,0.6),rgba(180,190,210,0.3),rgba(255,255,255,0.6));margin:0 0 20px;position:relative;z-index:1}',
        
        // Buttons – liquid glass style
        '.pz-cb-btns{display:flex;gap:12px;position:relative;z-index:1}',
        '@media(max-width:480px){.pz-cb-btns{flex-direction:column;gap:10px}}',
        '.pz-cb-btn{flex:1;padding:13px 22px;border-radius:14px;font-size:14px;font-weight:600;font-family:inherit;cursor:pointer;border:none;transition:all 0.25s cubic-bezier(.22,.9,.38,1.05);letter-spacing:0.2px;line-height:1.4;white-space:nowrap;position:relative;overflow:hidden;background:rgba(255,255,255,0.5);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 2px 12px rgba(0,0,0,0.04),inset 0 1px 0 rgba(255,255,255,0.7);border:1px solid rgba(255,255,255,0.25)}',
        '.pz-cb-btn:focus-visible{outline:3px solid rgba(0,122,255,0.5);outline-offset:2px}',
        '.pz-cb-btn:active{transform:scale(0.97)}',
        
        // Essential button – glass with subtle tint
        '.pz-cb-btn-ess{color:#2d2d44;background:rgba(255,255,255,0.45);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.35);box-shadow:0 2px 8px rgba(0,0,0,0.03),inset 0 1px 0 rgba(255,255,255,0.6)}',
        '.pz-cb-btn-ess:hover{background:rgba(255,255,255,0.7);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 4px 20px rgba(0,0,0,0.06),inset 0 1px 0 rgba(255,255,255,0.8);transform:translateY(-1px)}',
        
        // Accept All – vibrant glass with blue tint
        '.pz-cb-btn-all{color:#fff;background:linear-gradient(135deg,rgba(0,122,255,0.85),rgba(0,90,200,0.8));-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.3);box-shadow:0 4px 20px rgba(0,122,255,0.25),inset 0 1px 0 rgba(255,255,255,0.3)}',
        '.pz-cb-btn-all:hover{background:linear-gradient(135deg,rgba(0,122,255,0.95),rgba(0,90,200,0.9));box-shadow:0 8px 32px rgba(0,122,255,0.35),inset 0 1px 0 rgba(255,255,255,0.4);transform:translateY(-2px) scale(1.01)}',
        
        // Button inner glass highlight
        '.pz-cb-btn::before{content:"";position:absolute;inset:0;border-radius:14px;background:linear-gradient(135deg,rgba(255,255,255,0.2),transparent 60%,rgba(255,255,255,0.05));pointer-events:none}',
        '.pz-cb-btn-all::before{background:linear-gradient(135deg,rgba(255,255,255,0.3),transparent 60%,rgba(255,255,255,0.05))}',
        
        // Animations
        '@keyframes pzOverlayIn{from{opacity:0;backdrop-filter:blur(0px)}to{opacity:1;backdrop-filter:blur(24px) saturate(1.6)}}',
        '@keyframes pzCbIn{from{opacity:0;transform:translateY(30px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}'
    ].join('');

    var styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    // ===== BUILD DOM =====
    var overlay = document.createElement('div');
    overlay.className = 'pz-cb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pzCbTitle');

    var panel = document.createElement('div');
    panel.className = 'pz-cb';
    
    // Shimmer element
    var shimmer = document.createElement('div');
    shimmer.className = 'pz-cb-shimmer';
    panel.appendChild(shimmer);
    
    panel.innerHTML += [
        '<div class="pz-cb-head">',
        '<div class="pz-cb-icon" aria-hidden="true">🍪</div>',
        '<p class="pz-cb-title" id="pzCbTitle">We value your privacy</p>',
        '</div>',
        '<div class="pz-cb-badge"><span class="pz-cb-badge-dot"></span>Enhanced glass experience</div>',
        '<p class="pz-cb-body">',
        'PhotoZone Graphy uses cookies to keep you logged in, remember preferences, and improve your experience. ',
        'By continuing you agree to our ',
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ',
        '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ',
        '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.',
        '</p>',
        '<div class="pz-cb-divider"></div>',
        '<div class="pz-cb-btns">',
        '<button class="pz-cb-btn pz-cb-btn-ess" id="pzAccEss">Essential Only</button>',
        '<button class="pz-cb-btn pz-cb-btn-all" id="pzAccAll">Accept All</button>',
        '</div>'
    ].join('');

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    // ===== LOGIC =====
    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.style.animation = 'pzOverlayIn 0.3s ease reverse both';
        panel.style.animation = 'pzCbIn 0.3s ease reverse both';
        setTimeout(function () { overlay.remove(); }, 320);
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
