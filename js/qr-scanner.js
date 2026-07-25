/*!
 * PhotoZone Graphy — QR Scanner Module
 * Lazy-loaded on first click of the "Scan QR" nav button.
 * Not meant to be included on every page load — navbar.js pulls this
 * in dynamically the first time the user opens the scanner.
 */
(function () {
    'use strict';

    // Re-entrancy guard: if the button is clicked again while this module
    // is already loaded, just reopen the existing modal instead of rebuilding.
    if (window.__pzQrScanner) {
        window.__pzQrScanner.open();
        return;
    }

    // ---------------------------------------------------------------------
    // Trusted domains
    // ---------------------------------------------------------------------
    // Root domain + any subdomain of it is trusted. Add more root domains
    // here if the platform ever spans additional apex domains.
    var TRUSTED_ROOTS = ['photozonegraphy.com'];

    function isTrustedHost(hostname) {
        hostname = (hostname || '').toLowerCase();
        for (var i = 0; i < TRUSTED_ROOTS.length; i++) {
            var root = TRUSTED_ROOTS[i];
            if (hostname === root || hostname.slice(-(root.length + 1)) === '.' + root) {
                return true;
            }
        }
        return false;
    }

    function parseUrl(raw) {
        try {
            // Support scheme-less scans (e.g. "photozonegraphy.com/x") by
            // assuming https when no protocol is present.
            var candidate = raw;
            if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
                candidate = 'https://' + candidate;
            }
            return new URL(candidate);
        } catch (e) {
            return null;
        }
    }

    function truncateForDisplay(str, max) {
        if (str.length <= max) return str;
        return str.slice(0, max) + '\u2026';
    }

    // ---------------------------------------------------------------------
    // Styles
    // ---------------------------------------------------------------------
    var css = [
        ':root {',
        '  --pzqr-glass-bg: rgba(18, 20, 29, 0.09);',
        '  --pzqr-glass-border-top: rgba(255, 255, 255, 0.35);',
        '  --pzqr-glass-border-bottom: rgba(255, 255, 255, 0.08);',
        '  --pzqr-glass-specular: rgba(255, 255, 255, 0.22);',
        '  --pzqr-text-primary: #ffffff;',
        '  --pzqr-text-secondary: rgba(240, 240, 245, 0.82);',
        '  --pzqr-link: #64d2ff;',
        '  --pzqr-btn-pri-bg: rgba(10, 132, 255, 0.42);',
        '  --pzqr-btn-pri-border: rgba(120, 190, 255, 0.65);',
        '  --pzqr-btn-sec-bg: rgba(255, 255, 255, 0.04);',
        '  --pzqr-btn-sec-border: rgba(255, 255, 255, 0.22);',
        '  --pzqr-icon-bg: rgba(255, 255, 255, 0.05);',
        '  --pzqr-icon-border: rgba(255, 255, 255, 0.32);',
        '  --pzqr-danger: #ff453a;',
        '  --pzqr-danger-bg: rgba(255, 69, 58, 0.14);',
        '  --pzqr-danger-border: rgba(255, 69, 58, 0.4);',
        '  --pzqr-ok: #30d158;',
        '  --pzqr-text-shadow-soft: 0 1px 3px rgba(0, 0, 0, 0.4);',
        '  --pzqr-text-shadow-strong: 0 2px 8px rgba(0, 0, 0, 0.5);',
        '  --pzqr-ease: cubic-bezier(0.4, 0, 0.2, 1);',
        '}',

        '.pzqr-overlay {',
        '  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.25);',
        '  backdrop-filter: blur(16px) saturate(160%); -webkit-backdrop-filter: blur(16px) saturate(160%);',
        '  z-index: 2147483645; display: flex; align-items: flex-end; justify-content: center;',
        '  padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0px));',
        '  opacity: 0; pointer-events: none;',
        '  transition: opacity 0.32s var(--pzqr-ease);',
        '  box-sizing: border-box;',
        '}',
        '.pzqr-overlay.pzqr-active { opacity: 1; pointer-events: auto; }',
        '@media (min-width: 640px) { .pzqr-overlay { align-items: center; padding: 24px; } }',

        '.pzqr-panel {',
        '  background: var(--pzqr-glass-bg);',
        '  backdrop-filter: blur(48px) saturate(210%); -webkit-backdrop-filter: blur(48px) saturate(210%);',
        '  border-radius: 28px; width: 100%; max-width: 440px;',
        '  padding: 22px 22px 20px;',
        '  box-shadow: 0 32px 64px -12px rgba(0,0,0,0.35), 0 16px 32px -16px rgba(0,0,0,0.25),',
        '    inset 0 1px 1px 0 var(--pzqr-glass-border-top), inset 0 -1px 1px 0 var(--pzqr-glass-border-bottom);',
        '  border: 1px solid rgba(255, 255, 255, 0.16);',
        '  position: relative; overflow: hidden; box-sizing: border-box;',
        '  transform: translateY(16px) scale(0.97); opacity: 0;',
        '  transition: transform 0.36s var(--pzqr-ease), opacity 0.32s var(--pzqr-ease);',
        '  max-height: calc(100dvh - 24px); display: flex; flex-direction: column;',
        '}',
        '.pzqr-overlay.pzqr-active .pzqr-panel { transform: translateY(0) scale(1); opacity: 1; }',

        '.pzqr-panel::before {',
        '  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 40%;',
        '  background: linear-gradient(180deg, var(--pzqr-glass-specular) 0%, rgba(255,255,255,0) 100%);',
        '  pointer-events: none; border-radius: 28px 28px 0 0; z-index: 1;',
        '}',

        '.pzqr-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; position: relative; z-index: 2; flex-shrink: 0; }',
        '.pzqr-icon {',
        '  width: 38px; height: 38px; border-radius: 12px; background: var(--pzqr-icon-bg);',
        '  backdrop-filter: blur(20px); border: 1px solid var(--pzqr-icon-border);',
        '  display: flex; align-items: center; justify-content: center; flex-shrink: 0;',
        '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.4), 0 8px 16px rgba(0,0,0,0.15);',
        '}',
        '.pzqr-icon svg { width: 19px; height: 19px; fill: var(--pzqr-text-primary); }',
        '.pzqr-title {',
        '  font-family: "Georgia", "Times New Roman", Times, serif; font-size: 18px; font-weight: 500;',
        '  color: var(--pzqr-text-primary); margin: 0; letter-spacing: -0.3px;',
        '  text-shadow: var(--pzqr-text-shadow-strong); line-height: 1.25; flex: 1; min-width: 0;',
        '}',
        '.pzqr-close {',
        '  width: 32px; height: 32px; border-radius: 10px; background: var(--pzqr-btn-sec-bg);',
        '  border: 1px solid var(--pzqr-btn-sec-border); cursor: pointer; flex-shrink: 0;',
        '  display: flex; align-items: center; justify-content: center; color: var(--pzqr-text-primary);',
        '  transition: background 0.2s, transform 0.2s;',
        '}',
        '.pzqr-close:hover { background: rgba(255,255,255,0.14); }',
        '.pzqr-close:active { transform: scale(0.92); }',
        '.pzqr-close svg { width: 14px; height: 14px; }',

        '.pzqr-body { position: relative; z-index: 2; overflow-y: auto; flex: 1; min-height: 0; }',

        '.pzqr-stage {',
        '  position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 20px; overflow: hidden;',
        '  background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.14);',
        '}',
        '.pzqr-video { width: 100%; height: 100%; object-fit: cover; display: block; }',
        '.pzqr-reticle {',
        '  position: absolute; inset: 12%; border-radius: 18px;',
        '  border: 2.5px solid rgba(255,255,255,0.85); box-shadow: 0 0 0 2000px rgba(0,0,0,0.28);',
        '  pointer-events: none;',
        '}',
        '.pzqr-reticle::before, .pzqr-reticle::after {',
        '  content: ""; position: absolute; width: 26px; height: 26px; border-color: var(--pzqr-link); border-style: solid; border-width: 0;',
        '}',
        '.pzqr-scanline {',
        '  position: absolute; left: 12%; right: 12%; height: 2px; border-radius: 2px;',
        '  background: linear-gradient(90deg, transparent, var(--pzqr-link) 20%, var(--pzqr-link) 80%, transparent);',
        '  box-shadow: 0 0 8px var(--pzqr-link); top: 12%;',
        '  animation: pzqrScan 2.2s ease-in-out infinite;',
        '}',
        '@keyframes pzqrScan { 0%, 100% { top: 12%; } 50% { top: 86%; } }',

        '.pzqr-hint {',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 12.5px; color: var(--pzqr-text-secondary); text-align: center; margin: 12px 0 0;',
        '  text-shadow: var(--pzqr-text-shadow-soft);',
        '}',

        '.pzqr-status {',
        '  display: flex; align-items: center; justify-content: center; gap: 8px;',
        '  padding: 40px 12px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 13.5px; color: var(--pzqr-text-secondary); line-height: 1.5;',
        '}',
        '.pzqr-spinner {',
        '  width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0;',
        '  border: 2px solid rgba(255,255,255,0.25); border-top-color: var(--pzqr-text-primary);',
        '  animation: pzqrSpin 0.75s linear infinite;',
        '}',
        '@keyframes pzqrSpin { to { transform: rotate(360deg); } }',

        '.pzqr-result { display: flex; flex-direction: column; gap: 14px; }',
        '.pzqr-result-badge {',
        '  display: inline-flex; align-items: center; gap: 7px; align-self: flex-start;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 11px; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase;',
        '  padding: 5px 10px; border-radius: 20px;',
        '}',
        '.pzqr-result-badge.pzqr-ok { color: var(--pzqr-ok); background: rgba(48, 209, 88, 0.14); border: 1px solid rgba(48, 209, 88, 0.4); }',
        '.pzqr-result-badge.pzqr-warn { color: var(--pzqr-danger); background: var(--pzqr-danger-bg); border: 1px solid var(--pzqr-danger-border); }',
        '.pzqr-result-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; box-shadow: 0 0 8px currentColor; }',

        '.pzqr-result-link {',
        '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px;',
        '  color: var(--pzqr-text-primary); background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.14);',
        '  border-radius: 12px; padding: 12px 14px; word-break: break-all; line-height: 1.45;',
        '  text-shadow: var(--pzqr-text-shadow-soft);',
        '}',

        '.pzqr-warn-text {',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  font-size: 12.5px; color: var(--pzqr-text-secondary); line-height: 1.5; margin: 0;',
        '  text-shadow: var(--pzqr-text-shadow-soft);',
        '}',

        '.pzqr-btns { display: flex; gap: 10px; }',
        '@media (max-width: 380px) { .pzqr-btns { flex-wrap: wrap; } }',
        '.pzqr-btn {',
        '  flex: 1; min-width: 100px; padding: 11px 16px; border-radius: 14px; font-size: 13.5px; font-weight: 600;',
        '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;',
        '  cursor: pointer; border: 1px solid transparent; text-align: center; line-height: 1.2;',
        '  backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);',
        '  user-select: none; -webkit-user-select: none; box-sizing: border-box;',
        '  transition: background 0.2s, border-color 0.2s, transform 0.2s, box-shadow 0.2s, opacity 0.2s;',
        '  display: inline-flex; align-items: center; justify-content: center; gap: 6px;',
        '}',
        '.pzqr-btn:active { transform: scale(0.96); }',
        '.pzqr-btn:focus-visible { outline: 3px solid var(--pzqr-link); outline-offset: 2px; }',
        '.pzqr-btn svg { width: 14px; height: 14px; flex-shrink: 0; }',

        '.pzqr-btn-go {',
        '  background: var(--pzqr-btn-pri-bg); color: #fff; border: 1px solid var(--pzqr-btn-pri-border);',
        '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.45), 0 6px 20px rgba(10,132,255,0.25);',
        '  text-shadow: 0 1px 2px rgba(0,0,0,0.3);',
        '}',
        '.pzqr-btn-go:hover { background: rgba(10,132,255,0.58); border-color: rgba(160,210,255,0.85); }',
        '.pzqr-btn-go.pzqr-btn-disabled {',
        '  background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.35); border-color: rgba(255,255,255,0.14);',
        '  box-shadow: none; cursor: not-allowed; text-shadow: none;',
        '}',
        '.pzqr-btn-go.pzqr-btn-disabled:active { transform: none; }',

        '.pzqr-btn-copy, .pzqr-btn-retry {',
        '  background: var(--pzqr-btn-sec-bg); color: var(--pzqr-text-primary); border: 1px solid var(--pzqr-btn-sec-border);',
        '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 12px rgba(0,0,0,0.15);',
        '  text-shadow: var(--pzqr-text-shadow-soft);',
        '}',
        '.pzqr-btn-copy:hover, .pzqr-btn-retry:hover { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.38); }',
        '.pzqr-btn-copy.pzqr-copied { color: var(--pzqr-ok); }',

        '.pzqr-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }'
    ].join('');

    var styleEl = document.createElement('style');
    styleEl.setAttribute('data-pz', 'qr-scanner');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    // ---------------------------------------------------------------------
    // Icons
    // ---------------------------------------------------------------------
    var ICON_QR = '<svg viewBox="0 0 24 24"><path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z"/></svg>';
    var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    var ICON_WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>';
    var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    var ICON_GO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';
    var ICON_RETRY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>';

    // ---------------------------------------------------------------------
    // Markup
    // ---------------------------------------------------------------------
    var overlay = document.createElement('div');
    overlay.className = 'pzqr-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pzqrTitle');

    var panel = document.createElement('div');
    panel.className = 'pzqr-panel';
    panel.innerHTML =
        '<div class="pzqr-head">' +
        '<div class="pzqr-icon" aria-hidden="true">' + ICON_QR + '</div>' +
        '<h2 class="pzqr-title" id="pzqrTitle">Scan QR Code</h2>' +
        '<button type="button" class="pzqr-close" id="pzqrClose" aria-label="Close scanner">' + ICON_CLOSE + '</button>' +
        '</div>' +
        '<div class="pzqr-body" id="pzqrBody"></div>';

    overlay.appendChild(panel);

    var bodyEl = panel.querySelector('#pzqrBody');
    var closeBtn = panel.querySelector('#pzqrClose');

    // ---------------------------------------------------------------------
    // State
    // ---------------------------------------------------------------------
    var stream = null;
    var videoEl = null;
    var rafId = null;
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var barcodeDetector = null;
    var jsQRPromise = null;
    var scanning = false;
    var lastFocusedEl = null;

    function supportsBarcodeDetector() {
        return typeof window.BarcodeDetector === 'function';
    }

    function loadJsQR() {
        if (window.jsQR) return Promise.resolve(window.jsQR);
        if (jsQRPromise) return jsQRPromise;
        jsQRPromise = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js';
            s.async = true;
            s.onload = function () { resolve(window.jsQR); };
            s.onerror = function () { reject(new Error('Failed to load QR decoding library')); };
            document.head.appendChild(s);
        });
        return jsQRPromise;
    }

    // ---------------------------------------------------------------------
    // View renderers
    // ---------------------------------------------------------------------
    function renderRequestingCamera() {
        bodyEl.innerHTML =
            '<div class="pzqr-status"><span class="pzqr-spinner" aria-hidden="true"></span><span>Requesting camera access\u2026</span></div>';
    }

    function renderCameraError(message) {
        bodyEl.innerHTML =
            '<div class="pzqr-status">' + escapeHtml(message) + '</div>' +
            '<div class="pzqr-btns" style="margin-top:4px;">' +
            '<button type="button" class="pzqr-btn pzqr-btn-retry" id="pzqrRetryBtn">' + ICON_RETRY + '<span>Try Again</span></button>' +
            '</div>';
        var retryBtn = bodyEl.querySelector('#pzqrRetryBtn');
        if (retryBtn) retryBtn.addEventListener('click', startCamera);
    }

    function renderScanning() {
        bodyEl.innerHTML =
            '<div class="pzqr-stage">' +
            '<video class="pzqr-video" id="pzqrVideo" playsinline muted autoplay></video>' +
            '<div class="pzqr-reticle" aria-hidden="true"></div>' +
            '<div class="pzqr-scanline" aria-hidden="true"></div>' +
            '</div>' +
            '<p class="pzqr-hint">Point your camera at a QR code</p>';
        videoEl = bodyEl.querySelector('#pzqrVideo');
    }

    function renderResult(rawText) {
        var parsed = parseUrl(rawText);
        var trusted = parsed ? isTrustedHost(parsed.hostname) : false;
        var displayText = parsed ? parsed.href : rawText;
        var truncated = truncateForDisplay(displayText, 60);

        var badgeHtml = trusted
            ? '<div class="pzqr-result-badge pzqr-ok"><span class="pzqr-result-badge-dot"></span>Valid URL Found</div>'
            : '<div class="pzqr-result-badge pzqr-warn"><span class="pzqr-result-badge-dot"></span>Untrusted Source</div>';

        var warnHtml = trusted
            ? ''
            : '<p class="pzqr-warn-text">This code doesn\u2019t point to a photozonegraphy.com address. Copy it if you recognize it, but we recommend against opening links from unverified sources.</p>';

        var goDisabledClass = trusted ? '' : ' pzqr-btn-disabled';
        var goAttrs = trusted ? '' : ' disabled aria-disabled="true"';

        bodyEl.innerHTML =
            '<div class="pzqr-result">' +
            badgeHtml +
            '<div class="pzqr-result-link" id="pzqrLinkText" title="' + escapeHtml(displayText) + '">' + escapeHtml(truncated) + '</div>' +
            warnHtml +
            '<div class="pzqr-btns">' +
            '<button type="button" class="pzqr-btn pzqr-btn-copy" id="pzqrCopyBtn">' + ICON_COPY + '<span>Copy Link</span></button>' +
            '<button type="button" class="pzqr-btn pzqr-btn-go' + goDisabledClass + '" id="pzqrGoBtn"' + goAttrs + '>' + ICON_GO + '<span>Go</span></button>' +
            '</div>' +
            '<button type="button" class="pzqr-btn pzqr-btn-retry" id="pzqrScanAgainBtn" style="width:100%;">' + ICON_RETRY + '<span>Scan Another</span></button>' +
            '</div>';

        var copyBtn = bodyEl.querySelector('#pzqrCopyBtn');
        var goBtn = bodyEl.querySelector('#pzqrGoBtn');
        var againBtn = bodyEl.querySelector('#pzqrScanAgainBtn');

        copyBtn.addEventListener('click', function () {
            copyToClipboard(displayText).then(function (ok) {
                if (!ok) return;
                copyBtn.classList.add('pzqr-copied');
                var span = copyBtn.querySelector('span');
                var original = span.textContent;
                span.textContent = 'Copied!';
                setTimeout(function () {
                    copyBtn.classList.remove('pzqr-copied');
                    span.textContent = original;
                }, 1600);
            });
        });

        if (trusted) {
            goBtn.addEventListener('click', function () {
                window.location.href = parsed.href;
            });
        }

        againBtn.addEventListener('click', startCamera);
    }

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
        }
        return Promise.resolve(fallbackCopy(text));
    }

    function fallbackCopy(text) {
        try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            return true;
        } catch (e) {
            return false;
        }
    }

    // ---------------------------------------------------------------------
    // Camera + decode loop
    // ---------------------------------------------------------------------
    function stopCamera() {
        scanning = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (stream) {
            stream.getTracks().forEach(function (t) { t.stop(); });
            stream = null;
        }
    }

    function startCamera() {
        stopCamera();
        renderRequestingCamera();

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            renderCameraError('Camera access isn\u2019t supported in this browser.');
            return;
        }

        navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
            audio: false
        }).then(function (mediaStream) {
            stream = mediaStream;
            renderScanning();
            videoEl.srcObject = stream;
            videoEl.setAttribute('playsinline', 'true');
            videoEl.play().catch(function () { /* autoplay may need user gesture on some browsers; ignore */ });

            videoEl.addEventListener('loadedmetadata', function onMeta() {
                videoEl.removeEventListener('loadedmetadata', onMeta);
                scanning = true;

                if (supportsBarcodeDetector()) {
                    try {
                        barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
                        detectLoopNative();
                        return;
                    } catch (e) {
                        // fall through to jsQR
                    }
                }
                loadJsQR().then(function () {
                    detectLoopJsQR();
                }).catch(function () {
                    renderCameraError('Couldn\u2019t load the QR decoder. Check your connection and try again.');
                });
            });
        }).catch(function (err) {
            var msg = 'Camera access was denied or unavailable.';
            if (err && err.name === 'NotFoundError') msg = 'No camera was found on this device.';
            if (err && err.name === 'NotAllowedError') msg = 'Camera permission was denied. Allow camera access and try again.';
            renderCameraError(msg);
        });
    }

    function detectLoopNative() {
        if (!scanning || !videoEl || videoEl.readyState < 2) {
            rafId = requestAnimationFrame(detectLoopNative);
            return;
        }
        barcodeDetector.detect(videoEl).then(function (codes) {
            if (!scanning) return;
            if (codes && codes.length > 0 && codes[0].rawValue) {
                onDecoded(codes[0].rawValue);
                return;
            }
            rafId = requestAnimationFrame(detectLoopNative);
        }).catch(function () {
            rafId = requestAnimationFrame(detectLoopNative);
        });
    }

    function detectLoopJsQR() {
        if (!scanning || !videoEl || videoEl.readyState < 2) {
            rafId = requestAnimationFrame(detectLoopJsQR);
            return;
        }
        var w = videoEl.videoWidth;
        var h = videoEl.videoHeight;
        if (!w || !h) {
            rafId = requestAnimationFrame(detectLoopJsQR);
            return;
        }
        // Downscale for decode performance on high-res camera streams.
        var maxDim = 480;
        var scale = Math.min(1, maxDim / Math.max(w, h));
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        var imageData;
        try {
            imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        } catch (e) {
            rafId = requestAnimationFrame(detectLoopJsQR);
            return;
        }
        var code = window.jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
        if (code && code.data) {
            onDecoded(code.data);
            return;
        }
        rafId = requestAnimationFrame(detectLoopJsQR);
    }

    function onDecoded(text) {
        stopCamera();
        if (navigator.vibrate) {
            try { navigator.vibrate(60); } catch (e) { /* noop */ }
        }
        renderResult(text);
    }

    // ---------------------------------------------------------------------
    // Modal open/close + focus trapping
    // ---------------------------------------------------------------------
    function getFocusable() {
        return Array.prototype.slice.call(
            panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    }

    function trapFocus(e) {
        if (e.key !== 'Tab') return;
        var focusable = getFocusable();
        if (focusable.length === 0) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }

    function onKeydown(e) {
        if (e.key === 'Escape') close();
        else trapFocus(e);
    }

    function open() {
        if (!document.body.contains(overlay)) {
            document.body.appendChild(overlay);
        }
        lastFocusedEl = document.activeElement;
        document.body.style.overflow = 'hidden';
        requestAnimationFrame(function () {
            overlay.classList.add('pzqr-active');
        });
        document.addEventListener('keydown', onKeydown);
        startCamera();
        setTimeout(function () { closeBtn.focus(); }, 50);
    }

    function close() {
        stopCamera();
        overlay.classList.remove('pzqr-active');
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKeydown);
        setTimeout(function () {
            bodyEl.innerHTML = '';
            if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
                lastFocusedEl.focus();
            }
        }, 260);
    }

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) close();
    });

    // Pause the camera loop (but keep the stream) when the tab is hidden,
    // to save battery/CPU; resume detection when visible again.
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            scanning = false;
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        } else if (stream && videoEl && !bodyEl.querySelector('.pzqr-result')) {
            scanning = true;
            if (supportsBarcodeDetector() && barcodeDetector) {
                detectLoopNative();
            } else if (window.jsQR) {
                detectLoopJsQR();
            }
        }
    });

    window.__pzQrScanner = { open: open, close: close };
    open();
})();
