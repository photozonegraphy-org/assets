/**
 * PhotoZone Graphy — Ultra-Minimal Dark Theme Modal
 * Permanent Overlay | Low & High Width Responsive
 * Version: 4.0.0
 */
(function() {
    'use strict';

    const CONFIG = {
        title: 'Under Development',
        message: 'This section is currently undergoing scheduled maintenance. Please reach out to us directly if you require assistance.',
        buttonText: 'Contact Us',
        contactUrl: '/contact',
        zIndex: 999999
    };

    // ── Inject Minimal Styles ──
    const style = document.createElement('style');
    style.textContent = `
        html.ud-locked, body.ud-locked {
            overflow: hidden !important;
            height: 100% !important;
            touch-action: none !important;
        }

        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: grid;
            place-items: center;
            padding: 20px;
            box-sizing: border-box;
            -webkit-font-smoothing: antialiased;
        }

        #ud-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(32px);
            -webkit-backdrop-filter: blur(32px);
            opacity: 0;
            transition: opacity 0.3s ease;
        }

        #ud-modal {
            position: relative;
            z-index: 2;
            width: 100%;
            max-width: 380px;
            background: #121214;
            border: 1px solid #27272a;
            border-radius: 16px;
            padding: clamp(24px, 5vw, 32px);
            text-align: center;
            opacity: 0;
            transform: scale(0.98);
            transition: all 0.3s ease;
            box-sizing: border-box;
        }

        .ud-title {
            margin: 0 0 10px;
            font-size: 1.25rem;
            font-weight: 600;
            color: #ffffff;
            letter-spacing: -0.01em;
        }

        .ud-message {
            margin: 0 0 24px;
            font-size: 0.9rem;
            line-height: 1.5;
            color: #a1a1aa;
        }

        #ud-contact-btn {
            display: block;
            width: 100%;
            padding: 11px 0;
            border-radius: 8px;
            background: #ffffff;
            color: #000000;
            font-size: 0.875rem;
            font-weight: 600;
            text-decoration: none;
            box-sizing: border-box;
            transition: opacity 0.2s ease;
        }

        #ud-contact-btn:hover {
            opacity: 0.9;
        }
    `;
    document.head.appendChild(style);

    // ── Build DOM ──
    const root = document.createElement('div');
    root.id = 'ud-root';
    root.innerHTML = `
        <div id="ud-backdrop"></div>
        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
            <h2 id="ud-title" class="ud-title">${CONFIG.title}</h2>
            <p class="ud-message">${CONFIG.message}</p>
            <a id="ud-contact-btn" href="${CONFIG.contactUrl}">${CONFIG.buttonText}</a>
        </div>
    `;

    document.body.appendChild(root);

    // ── Lock & Reveal ──
    document.documentElement.classList.add('ud-locked');
    document.body.classList.add('ud-locked');

    requestAnimationFrame(() => {
        document.getElementById('ud-backdrop').style.opacity = '1';
        const modal = document.getElementById('ud-modal');
        modal.style.opacity = '1';
        modal.style.transform = 'scale(1)';
    });

    // ── Block Keyboard Shortcuts ──
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.keyCode === 27) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);
})();
