/**
 * PhotoZone Graphy — Under Development Modal
 * Clean light theme with spatial mouse-tracking particles
 * Self-contained: CSS + HTML + JS in one file
 * Version: 2.0.0
 */

(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'Under Development',
        message: 'This page is currently being crafted with care. We\'re building something amazing — check back soon to see what\'s new.',
        buttonText: 'Got it',
        zIndex: 99999,
        animationDuration: 600,
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Keyframes ── */
        @keyframes ud-bounce {
            0%, 80%, 100% { transform: scale(0.5); opacity: 0.3; }
            40% { transform: scale(1); opacity: 1; }
        }
        @keyframes ud-float-slow {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-15px) rotate(3deg); }
        }
        @keyframes ud-float-medium {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(12px) rotate(-2deg); }
        }
        @keyframes ud-pulse-ring {
            0% { transform: scale(0.8); opacity: 0.6; }
            100% { transform: scale(2); opacity: 0; }
        }

        /* ── Root ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        /* ── Backdrop ── */
        #ud-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.35);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            transition: opacity 0.5s ease;
            opacity: 0;
        }

        /* ── Spatial Particles ── */
        #ud-particles {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            overflow: hidden;
        }
        .ud-particle {
            position: absolute;
            border-radius: 50%;
            will-change: transform;
        }
        .ud-particle-1 {
            width: 140px; height: 140px;
            background: radial-gradient(circle, rgba(99,102,241,0.14) 0%, transparent 70%);
            top: 15%; left: 12%;
            animation: ud-float-slow 8s ease-in-out infinite;
        }
        .ud-particle-2 {
            width: 100px; height: 100px;
            background: radial-gradient(circle, rgba(236,72,153,0.11) 0%, transparent 70%);
            top: 65%; left: 75%;
            animation: ud-float-medium 10s ease-in-out infinite;
        }
        .ud-particle-3 {
            width: 120px; height: 120px;
            background: radial-gradient(circle, rgba(34,211,238,0.1) 0%, transparent 70%);
            top: 35%; left: 55%;
            animation: ud-float-slow 12s ease-in-out infinite 1s;
        }
        .ud-particle-4 {
            width: 80px; height: 80px;
            background: radial-gradient(circle, rgba(251,191,36,0.1) 0%, transparent 70%);
            top: 78%; left: 20%;
            animation: ud-float-medium 9s ease-in-out infinite 0.5s;
        }
        .ud-particle-5 {
            width: 110px; height: 110px;
            background: radial-gradient(circle, rgba(139,92,246,0.09) 0%, transparent 70%);
            top: 10%; left: 80%;
            animation: ud-float-slow 11s ease-in-out infinite 2s;
        }

        /* ── Modal ── */
        #ud-modal {
            position: relative;
            z-index: 2;
            max-width: 440px;
            width: 90%;
            background: #ffffff;
            border-radius: 24px;
            box-shadow:
                0 25px 80px rgba(0,0,0,0.12),
                0 0 0 1px rgba(0,0,0,0.04);
            padding: 48px 36px 40px;
            text-align: center;
            transform: scale(0.9) translateY(30px);
            opacity: 0;
            transition: all ${CONFIG.animationDuration}ms cubic-bezier(0.22, 1, 0.36, 1);
            overflow: hidden;
        }

        /* ── Top Accent Line ── */
        .ud-accent-line {
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 4px;
            background: linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899);
            border-radius: 24px 24px 0 0;
        }

        /* ── Top Glow ── */
        .ud-top-glow {
            position: absolute;
            top: 0; left: 50%;
            transform: translateX(-50%);
            width: 220px; height: 90px;
            background: radial-gradient(ellipse, rgba(99,102,241,0.06) 0%, transparent 70%);
            pointer-events: none;
        }

        /* ── Icon ── */
        .ud-icon-wrap {
            width: 64px;
            height: 64px;
            margin: 0 auto 24px;
            border-radius: 18px;
            background: linear-gradient(135deg, #f5f3ff, #ede9fe);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 16px rgba(99,102,241,0.1);
            border: 1px solid rgba(99,102,241,0.08);
            position: relative;
        }
        .ud-icon-wrap svg {
            width: 28px;
            height: 28px;
            color: #6366f1;
        }
        /* Pulsing ring behind icon */
        .ud-icon-wrap::after {
            content: '';
            position: absolute;
            inset: -6px;
            border-radius: 24px;
            border: 2px solid rgba(99,102,241,0.15);
            animation: ud-pulse-ring 2s ease-out infinite;
        }

        /* ── Title ── */
        .ud-title {
            margin: 0 0 12px;
            font-size: 1.5rem;
            font-weight: 800;
            color: #111827;
            letter-spacing: -0.02em;
            line-height: 1.2;
        }

        /* ── Message ── */
        .ud-message {
            margin: 0 0 28px;
            font-size: 0.95rem;
            line-height: 1.65;
            color: #6b7280;
            font-weight: 500;
            max-width: 340px;
            margin-left: auto;
            margin-right: auto;
        }

        /* ── Loading Dots ── */
        .ud-dots {
            display: flex;
            justify-content: center;
            gap: 8px;
            margin-bottom: 28px;
        }
        .ud-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
        }
        .ud-dot:nth-child(1) { animation: ud-bounce 1.4s ease-in-out infinite 0s; }
        .ud-dot:nth-child(2) { animation: ud-bounce 1.4s ease-in-out infinite 0.2s; }
        .ud-dot:nth-child(3) { animation: ud-bounce 1.4s ease-in-out infinite 0.4s; }

        /* ── Button ── */
        #ud-close-btn {
            padding: 13px 36px;
            border-radius: 12px;
            border: none;
            background: #111827;
            color: #ffffff;
            font-size: 0.95rem;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 4px 16px rgba(0,0,0,0.12);
            transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);
            font-family: inherit;
            letter-spacing: 0.01em;
            position: relative;
            overflow: hidden;
        }
        #ud-close-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(0,0,0,0.18);
            background: #1f2937;
        }
        #ud-close-btn:active {
            transform: translateY(0) scale(0.97);
        }

        /* ── Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .ud-particle, .ud-dot, .ud-icon-wrap::after {
                animation: none !important;
            }
            #ud-modal, #ud-backdrop {
                transition: none !important;
            }
        }

        /* ── Mobile ── */
        @media (max-width: 480px) {
            #ud-modal { padding: 40px 28px 32px; }
            .ud-title { font-size: 1.3rem; }
            .ud-message { font-size: 0.9rem; }
            .ud-icon-wrap { width: 56px; height: 56px; }
            .ud-icon-wrap svg { width: 24px; height: 24px; }
        }
    `;
    document.head.appendChild(style);

    // ── Build Modal HTML ──
    const root = document.createElement('div');
    root.id = 'ud-root';

    root.innerHTML = `
        <div id="ud-backdrop"></div>

        <div id="ud-particles">
            <div class="ud-particle ud-particle-1"></div>
            <div class="ud-particle ud-particle-2"></div>
            <div class="ud-particle ud-particle-3"></div>
            <div class="ud-particle ud-particle-4"></div>
            <div class="ud-particle ud-particle-5"></div>
        </div>

        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
            <div class="ud-accent-line"></div>
            <div class="ud-top-glow"></div>

            <div class="ud-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                    <path d="M2 17l10 5 10-5"/>
                    <path d="M2 12l10 5 10-5"/>
                </svg>
            </div>

            <h2 id="ud-title" class="ud-title">${CONFIG.title}</h2>
            <p class="ud-message">${CONFIG.message}</p>

            <div class="ud-dots">
                <span class="ud-dot"></span>
                <span class="ud-dot"></span>
                <span class="ud-dot"></span>
            </div>

            <button id="ud-close-btn" type="button">${CONFIG.buttonText}</button>
        </div>
    `;

    document.body.appendChild(root);

    // ── Elements ──
    const backdrop = document.getElementById('ud-backdrop');
    const modal = document.getElementById('ud-modal');
    const closeBtn = document.getElementById('ud-close-btn');
    const particles = document.querySelectorAll('.ud-particle');

    // ── Entrance Animation ──
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            backdrop.style.opacity = '1';
            modal.style.opacity = '1';
            modal.style.transform = 'scale(1) translateY(0)';
        });
    });

    // ── Prevent Body Scroll ──
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // ── Spatial Mouse Tracking ──
    // Particles move opposite to cursor direction (parallax depth effect)
    let mouseX = 0, mouseY = 0;
    let currentX = 0, currentY = 0;

    document.addEventListener('mousemove', function(e) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        mouseX = (e.clientX - cx) / cx;  // -1 to 1
        mouseY = (e.clientY - cy) / cy;  // -1 to 1
    });

    // Smooth interpolation loop for buttery particle movement
    function animateParticles() {
        currentX += (mouseX - currentX) * 0.08;
        currentY += (mouseY - currentY) * 0.08;

        particles.forEach((p, i) => {
            const depth = (i + 1) * 12; // Different depth per particle
            const tx = currentX * depth;
            const ty = currentY * depth;
            p.style.transform = `translate(${tx}px, ${ty}px)`;
        });

        requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // ── Close Handler ──
    function closeModal() {
        backdrop.style.opacity = '0';
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.9) translateY(20px)';

        setTimeout(() => {
            root.style.display = 'none';
            document.body.style.overflow = originalOverflow || '';
        }, CONFIG.animationDuration);
    }

    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    // Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && root.style.display !== 'none') {
            closeModal();
        }
    });

    // ── Public API ──
    window.UnderDevModal = {
        open: function() {
            root.style.display = 'flex';
            requestAnimationFrame(() => {
                backdrop.style.opacity = '1';
                modal.style.opacity = '1';
                modal.style.transform = 'scale(1) translateY(0)';
            });
            document.body.style.overflow = 'hidden';
        },
        close: closeModal,
        destroy: function() {
            root.remove();
            style.remove();
            delete window.UnderDevModal;
            document.body.style.overflow = originalOverflow || '';
        }
    };

})();
