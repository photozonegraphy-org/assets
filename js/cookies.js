(function () {
    'use strict';

    var STORAGE_KEY = 'pzCookieChoice';
    if (localStorage.getItem(STORAGE_KEY)) return;

    var css = [
        '.pzcb-ov{position:fixed;inset:0;z-index:2147483640;background:rgba(0,0,0,0.45);display:flex;align-items:flex-end;justify-content:center;padding:0 12px 20px;animation:pzcbOvIn 0.25s ease both}',
        '@media(min-width:600px){.pzcb-ov{align-items:center;padding:0}}',
        '.pzcb{background:#fff;border-radius:20px;width:100%;max-width:540px;padding:0;box-shadow:0 24px 64px rgba(0,0,0,0.18),0 4px 12px rgba(0,0,0,0.08);animation:pzcbIn 0.32s cubic-bezier(.2,.9,.35,1.05) both;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
        '.pzcb-bar{height:3px;background:linear-gradient(90deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%)}',
        '.pzcb-hd{display:flex;align-items:center;gap:14px;padding:22px 24px 16px}',
        '.pzcb-logo{flex-shrink:0;height:32px;width:auto;display:block}',
        '.pzcb-logo-wrap{flex-shrink:0;height:32px;display:flex;align-items:center}',
        '.pzcb-hd-div{width:1px;height:28px;background:#E5E7EB;flex-shrink:0}',
        '.pzcb-title{font-size:15px;font-weight:700;color:#111827;margin:0;letter-spacing:-0.2px;line-height:1.2}',
        '.pzcb-subtitle{font-size:11.5px;color:#6B7280;font-weight:500;margin:2px 0 0;letter-spacing:0.1px}',
        '.pzcb-body{padding:0 24px 20px}',
        '.pzcb-text{font-size:13px;line-height:1.65;color:#4B5563;margin:0 0 14px}',
        '.pzcb-text a{color:#1D4ED8;text-decoration:none;font-weight:500;border-bottom:1px solid rgba(29,78,216,0.2);transition:border-color 0.15s,color 0.15s}',
        '.pzcb-text a:hover{color:#1e40af;border-bottom-color:#1D4ED8}',
        '.pzcb-types{display:flex;gap:8px;margin:0 0 18px;flex-wrap:wrap}',
        '.pzcb-tag{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:20px;font-size:11.5px;font-weight:600;letter-spacing:0.1px}',
        '.pzcb-tag-ess{background:#F0FDF4;color:#15803D;border:1px solid #BBF7D0}',
        '.pzcb-tag-ana{background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE}',
        '.pzcb-tag-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex-shrink:0}',
        '.pzcb-div{height:1px;background:#F3F4F6;margin:0 0 18px}',
        '.pzcb-btns{display:flex;gap:10px}',
        '@media(max-width:440px){.pzcb-btns{flex-direction:column-reverse}}',
        '.pzcb-btn{flex:1;padding:11px 16px;border-radius:10px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;border:1.5px solid transparent;transition:transform 0.15s,box-shadow 0.15s,background 0.15s,border-color 0.15s;letter-spacing:0.1px;line-height:1.3;text-align:center}',
        '.pzcb-btn:focus-visible{outline:3px solid #93C5FD;outline-offset:2px}',
        '.pzcb-btn:active{transform:scale(0.97)}',
        '.pzcb-btn-all{background:#111827;color:#fff;border-color:#111827}',
        '.pzcb-btn-all:hover{background:#1F2937;box-shadow:0 4px 16px rgba(17,24,39,0.25)}',
        '.pzcb-btn-ess{background:#fff;color:#374151;border-color:#D1D5DB}',
        '.pzcb-btn-ess:hover{background:#F9FAFB;border-color:#9CA3AF}',
        '.pzcb-note{font-size:11px;color:#9CA3AF;text-align:center;margin:14px 0 0;line-height:1.5}',
        '@keyframes pzcbOvIn{from{opacity:0}to{opacity:1}}',
        '@keyframes pzcbIn{from{opacity:0;transform:translateY(24px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}'
    ].join('');

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var overlay = document.createElement('div');
    overlay.className = 'pzcb-ov';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pzcbTitle');

    var panel = document.createElement('div');
    panel.className = 'pzcb';

    var logoImg = new Image();
    logoImg.className = 'pzcb-logo';
    logoImg.alt = 'PhotoZone Graphy';
    logoImg.height = 32;
    logoImg.src = 'https://img.photozonegraphy.com/assets/light_logo.png';

    var logoWrap = document.createElement('div');
    logoWrap.className = 'pzcb-logo-wrap';
    logoWrap.appendChild(logoImg);

    var header = document.createElement('div');
    header.className = 'pzcb-hd';

    var hdDiv = document.createElement('span');
    hdDiv.className = 'pzcb-hd-div';
    hdDiv.setAttribute('aria-hidden', 'true');

    var titleWrap = document.createElement('div');
    titleWrap.style.flex = '1';
    titleWrap.innerHTML =
        '<p class="pzcb-title" id="pzcbTitle">Cookie Preferences</p>' +
        '<p class="pzcb-subtitle">We value your privacy</p>';

    header.appendChild(logoWrap);
    header.appendChild(hdDiv);
    header.appendChild(titleWrap);

    var body = document.createElement('div');
    body.className = 'pzcb-body';
    body.innerHTML =
        '<p class="pzcb-text">PhotoZone Graphy uses cookies to keep your session secure, remember your preferences, and understand how our platform is used. You can choose which cookies to allow below.</p>' +
        '<div class="pzcb-types">' +
        '<span class="pzcb-tag pzcb-tag-ess"><span class="pzcb-tag-dot"></span>Essential &mdash; always active</span>' +
        '<span class="pzcb-tag pzcb-tag-ana"><span class="pzcb-tag-dot"></span>Analytics &amp; Personalisation</span>' +
        '</div>' +
        '<p class="pzcb-text" style="font-size:12px;color:#6B7280;margin:0 0 18px;">By accepting all cookies, you agree to our ' +
        '<a href="/legal/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>, ' +
        '<a href="/legal/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>, and ' +
        '<a href="/legal/privacy-policy#sec-cookies" target="_blank" rel="noopener">Cookie Policy</a>.' +
        '</p>' +
        '<div class="pzcb-div"></div>' +
        '<div class="pzcb-btns">' +
        '<button class="pzcb-btn pzcb-btn-ess" id="pzcbBtnEss">Essential Only</button>' +
        '<button class="pzcb-btn pzcb-btn-all" id="pzcbBtnAll">Accept All Cookies</button>' +
        '</div>' +
        '<p class="pzcb-note">You can contact us anytime regarding cookie policies or other information.</p>';

    panel.innerHTML = '<div class="pzcb-bar"></div>';
    panel.appendChild(header);
    panel.appendChild(body);

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    function dismiss(value) {
        localStorage.setItem(STORAGE_KEY, value);
        overlay.style.animation = 'pzcbOvIn 0.2s ease reverse both';
        panel.style.animation = 'pzcbIn 0.18s ease reverse both';
        setTimeout(function () { overlay.remove(); st.remove(); }, 230);
    }

    document.getElementById('pzcbBtnAll').addEventListener('click', function () { dismiss('all'); });
    document.getElementById('pzcbBtnEss').addEventListener('click', function () { dismiss('essential'); });

    overlay.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') dismiss('essential');
    });

    setTimeout(function () {
        var btn = document.getElementById('pzcbBtnAll');
        if (btn) btn.focus();
    }, 380);
})();
