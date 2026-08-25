/**
 * PhotoZone Graphy — Under Development Modal
 * Clean dark theme with simple spatial mouse-tracking particles
 * Self-contained: CSS + HTML + JS in one file
 * Version: 2.1.0 (Dark & Minimalist)
 */
(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'Under Development',
        message: 'This page is currently being crafted with care. We\'re building something amazing — check back soon.',
        buttonText: 'Got it',
        zIndex: 99999,
        animationDuration: 600,
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Keyframes ── */
        @keyframes ud-bounce {
            0%, 80%, 100% { transform: scale(0.5); opacity: 0.2; }
            40% { transform: scale(1); opacity: 0.8; }
        }
        @keyframes ud-float-slow {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
        }
        @keyframes ud-float-medium {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(10px); }
        }

        /* ── Root ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
            background: rgba(0, 0, 0, 0.65);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            transition: opacity 0.5s ease;
            opacity: 0;
        }

        /* ── Spatial Particles (Simplified for Dark Theme) ── */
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
            background: radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 70%);
        }
        .ud-particle-1 {
            width: 150px; height: 150px;
            top: 15%; left: 15%;
            animation: ud-float-slow 8s ease-in-out infinite;
        }
        .ud-particle-2 {
            width: 120px; height: 120px;
            top: 60%; left: 75%;
            animation: ud-float-medium 10s ease-in-out infinite;
        }
        .ud-particle-3 {
            width: 90px; height: 90px;
            top: 35%; left: 60%;
            animation: ud-float-slow 12s ease-in-out infinite 1s;
        }

        /* ── Modal ── */
        #ud-modal {
            position: relative;
            z-index: 2;
            max-width: 420px;
            width: 90%;
            background: #18181b; /* Zinc 900 */
            border: 1px solid #27272a; /* Zinc 800 */
            border-radius: 20px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
            padding: 40px 32px;
            text-align: center;
            transform: scale(0.95) translateY(20px);
            opacity: 0;
            transition: all ${CONFIG.animationDuration}ms cubic-bezier(0.22, 1, 0.36, 1);
            overflow: hidden;
        }

        /* ── Icon ── */
        .ud-icon-wrap {
            width: 56px;
            height: 56px;
            margin: 0 auto 24px;
            border-radius: 14px;
            background: #27272a; /* Zinc 800 */
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid #3f3f46; /* Zinc 700 */
        }
        .ud-icon-wrap svg {
            width: 24px;
            height: 24px;
            color: #f4f4f5; /* Zinc 100 */
        }

        /* ── Title ── */
        .ud-title {
            margin: 0 0 12px;
            font-size: 1.35rem;
            font-weight: 600;
            color: #f4f4f5; /* Zinc 100 */
            letter-spacing: -0.01em;
            line-height: 1.2;
        }

        /* ── Message ── */
        .ud-message {
            margin: 0 0 28px;
            font-size: 0.95rem;
            line-height: 1.6;
            color: #a1a1aa; /* Zinc 400 */
            max-width: 340px;
            margin-left: auto;
            margin-right: auto;
        }

        /* ── Loading Dots ── */
        .ud-dots {
            display: flex;
            justify-content: center;
            gap: 6px;
            margin-bottom: 32px;
        }
        .ud-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #52525b; /* Zinc 600 */
        }
        .ud-dot:nth-child(1) { animation: ud-bounce 1.4s ease-in-out infinite 0s; }
        .ud-dot:nth-child(2) { animation: ud-bounce 1.4s ease-in-out infinite 0.2s; }
        .ud-dot:nth-child(3) { animation: ud-bounce 1.4s ease-in-out infinite 0.4s; }

        /* ── Button ── */
        #ud-close-btn {
            padding: 12px 32px;
            border-radius: 10px;
            border: none;
            background: #f4f4f5; /* Zinc 100 */
            color: #18181b; /* Zinc 900 */
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            font-family: inherit;
            width: 100%;
            max-width: 200px;
        }
        #ud-close-btn:hover {
            background: #d4d4d8; /* Zinc 300 */
        }
        #ud-close-btn:active {
            transform: scale(0.97);
        }

        /* ── Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .ud-particle, .ud-dot {
                animation: none !important;
            }
            #ud-modal, #ud-backdrop {
                transition: none !important;
            }
        }

        /* ── Mobile ── */
        @media (max-width: 480px) {
            #ud-modal { padding: 32px 24px; }
            .ud-title { font-size: 1.25rem; }
            .ud-message { font-size: 0.9rem; }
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
        </div>

        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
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
    let mouseX = 0, mouseY = 0;
    let currentX = 0, currentY = 0;

    document.addEventListener('mousemove', function(e) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        mouseX = (e.clientX - cx) / cx;
        mouseY = (e.clientY - cy) / cy;
    });

    function animateParticles() {
        currentX += (mouseX - currentX) * 0.08;
        currentY += (mouseY - currentY) * 0.08;

        particles.forEach((p, i) => {
            const depth = (i + 1) * 15; 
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
        modal.style.transform = 'scale(0.95) translateY(10px)';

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
