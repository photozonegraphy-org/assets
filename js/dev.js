/**
 * PhotoZone Graphy — Permanent Under Development Modal
 * Dark Theme | Glassmorphism | Low & High Width Optimized
 * Self-contained: CSS + HTML + JS in one script
 * Version: 3.0.0
 */
(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'Platform Under Development',
        message: 'PhotoZone Graphy is currently upgrading to a new visual experience. Access to this section is temporarily restricted while we perform these enhancements.',
        buttonText: 'Contact Us',
        contactUrl: '/contact',
        zIndex: 999999
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Lock Page Scroll ── */
        html.ud-locked, body.ud-locked {
            overflow: hidden !important;
            height: 100% !important;
            touch-action: none !important;
        }

        /* ── Keyframes ── */
        @keyframes ud-pulse-glow {
            0%, 100% { opacity: 0.4; transform: scale(1); }
            50% { opacity: 0.7; transform: scale(1.05); }
        }

        /* ── Root Container ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            display: grid;
            place-items: center;
            padding: 16px;
            box-sizing: border-box;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        /* ── Enhanced Backdrop ── */
        #ud-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(9, 9, 11, 0.82);
            backdrop-filter: blur(24px) saturate(180%);
            -webkit-backdrop-filter: blur(24px) saturate(180%);
            opacity: 0;
            transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        /* ── Ambient Background Glow ── */
        .ud-ambient-glow {
            position: absolute;
            width: min(500px, 80vw);
            height: min(500px, 80vw);
            background: radial-gradient(circle, rgba(99, 102, 241, 0.12) 0%, transparent 70%);
            pointer-events: none;
            animation: ud-pulse-glow 6s ease-in-out infinite;
            z-index: 1;
        }

        /* ── Modal Card ── */
        #ud-modal {
            position: relative;
            z-index: 2;
            width: 100%;
            max-width: 440px;
            background: rgba(18, 18, 20, 0.95);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 20px;
            box-shadow: 
                0 20px 50px rgba(0, 0, 0, 0.6),
                0 0 0 1px rgba(255, 255, 255, 0.05) inset;
            padding: clamp(28px, 6vw, 40px) clamp(20px, 5vw, 32px);
            text-align: center;
            transform: scale(0.95) translateY(10px);
            opacity: 0;
            transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
            box-sizing: border-box;
        }

        /* ── Top Accent Border ── */
        .ud-accent-line {
            position: absolute;
            top: 0; left: 15%; right: 15%;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
        }

        /* ── Status Badge ── */
        .ud-status-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 12px;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 100px;
            font-size: 0.75rem;
            font-weight: 600;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            color: #a1a1aa;
            margin-bottom: 20px;
        }

        .ud-status-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background-color: #eab308;
            box-shadow: 0 0 8px #eab308;
        }

        /* ── Title ── */
        .ud-title {
            margin: 0 0 12px;
            font-size: clamp(1.25rem, 4vw, 1.5rem);
            font-weight: 600;
            color: #f4f4f5;
            letter-spacing: -0.02em;
            line-height: 1.3;
        }

        /* ── Message ── */
        .ud-message {
            margin: 0 0 28px;
            font-size: clamp(0.875rem, 3vw, 0.938rem);
            line-height: 1.6;
            color: #a1a1aa;
            font-weight: 400;
        }

        /* ── Contact Button ── */
        #ud-contact-btn {
            display: inline-block;
            width: 100%;
            padding: 12px 24px;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            background: #f4f4f5;
            color: #09090b;
            font-size: 0.938rem;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            box-sizing: border-box;
            transition: all 0.2s ease;
            letter-spacing: -0.01em;
        }

        #ud-contact-btn:hover {
            background: #ffffff;
            box-shadow: 0 0 20px rgba(255, 255, 255, 0.2);
            transform: translateY(-1px);
        }

        #ud-contact-btn:active {
            transform: translateY(0);
        }

        /* ── Accessibility / Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .ud-ambient-glow { animation: none !important; }
            #ud-modal, #ud-backdrop { transition: none !important; }
        }
    `;
    document.head.appendChild(style);

    // ── Build DOM Elements ──
    const root = document.createElement('div');
    root.id = 'ud-root';

    root.innerHTML = `
        <div id="ud-backdrop"></div>
        <div class="ud-ambient-glow"></div>

        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
            <div class="ud-accent-line"></div>
            
            <div class="ud-status-badge">
                <span class="ud-status-dot"></span>
                In Development
            </div>

            <h2 id="ud-title" class="ud-title">${CONFIG.title}</h2>
            <p class="ud-message">${CONFIG.message}</p>

            <a id="ud-contact-btn" href="${CONFIG.contactUrl}">${CONFIG.buttonText}</a>
        </div>
    `;

    document.body.appendChild(root);

    // ── Element References ──
    const backdrop = document.getElementById('ud-backdrop');
    const modal = document.getElementById('ud-modal');

    // ── Permanent Scroll Lock ──
    document.documentElement.classList.add('ud-locked');
    document.body.classList.add('ud-locked');

    // ── Smooth Entrance Animation ──
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            backdrop.style.opacity = '1';
            modal.style.opacity = '1';
            modal.style.transform = 'scale(1) translateY(0)';
        });
    });

    // ── Prevent Key Interruptions (e.g., ESC key) ──
    window.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' || e.keyCode === 27) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);

})();
