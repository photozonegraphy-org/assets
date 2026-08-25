/**
 * PhotoZone Graphy — Under Development Modal (Dark Horizon Edition)
 * Premium dark theme with 3D spatial mouse-tracking, glassmorphism, and neon CSS effects.
 * Self-contained: CSS + HTML + JS in one file
 * Version: 3.0.0
 */

(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'A New Vision is Forging',
        message: 'We are currently architecting a completely reimagined experience in the darkroom. The core engines are spinning up — expect a pixel-perfect reveal very soon.',
        buttonText: 'Stay Tuned',
        zIndex: 99999,
        animationDuration: 800,
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Keyframes ── */
        @keyframes ud-pulse-glow {
            0%, 100% { opacity: 0.4; transform: scale(1); }
            50% { opacity: 0.8; transform: scale(1.1); }
        }
        @keyframes ud-float-slow {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-20px) scale(1.05); }
        }
        @keyframes ud-float-medium {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(15px) scale(0.95); }
        }
        @keyframes ud-scanline {
            0% { transform: translateY(-100%); }
            100% { transform: translateY(100%); }
        }
        @keyframes ud-spin-slow {
            100% { transform: rotate(360deg); }
        }
        @keyframes ud-dot-flash {
            0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
            40% { opacity: 1; transform: scale(1.2); box-shadow: 0 0 10px rgba(99,102,241,0.8); }
        }

        /* ── Root ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            -webkit-font-smoothing: antialiased;
            perspective: 1200px; /* For 3D modal effect */
        }

        /* ── Backdrop ── */
        #ud-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(5, 7, 12, 0.85);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            transition: opacity ${CONFIG.animationDuration}ms ease;
            opacity: 0;
        }

        /* ── Spatial Particles (Ambient Neon Glows) ── */
        #ud-particles {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            overflow: hidden;
            mix-blend-mode: screen;
        }
        .ud-particle {
            position: absolute;
            border-radius: 50%;
            will-change: transform;
            filter: blur(60px);
        }
        .ud-particle-1 {
            width: 300px; height: 300px;
            background: rgba(99, 102, 241, 0.25);
            top: 10%; left: 15%;
            animation: ud-float-slow 12s ease-in-out infinite;
        }
        .ud-particle-2 {
            width: 250px; height: 250px;
            background: rgba(236, 72, 153, 0.2);
            top: 60%; left: 70%;
            animation: ud-float-medium 15s ease-in-out infinite;
        }
        .ud-particle-3 {
            width: 350px; height: 350px;
            background: rgba(34, 211, 238, 0.15);
            top: 40%; left: 40%;
            animation: ud-float-slow 18s ease-in-out infinite 2s;
        }

        /* ── Modal Positioning Wrapper ── */
        #ud-modal-wrapper {
            position: relative;
            z-index: 2;
            width: 90%;
            max-width: 480px;
            transition: transform ${CONFIG.animationDuration}ms cubic-bezier(0.34, 1.56, 0.64, 1), 
                        opacity ${CONFIG.animationDuration}ms ease;
            transform: scale(0.85) translateY(40px);
            opacity: 0;
        }

        /* ── The 3D Glass Modal ── */
        #ud-modal {
            position: relative;
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 28px;
            padding: 56px 40px 48px;
            text-align: center;
            box-shadow: 
                0 30px 60px rgba(0,0,0,0.5),
                inset 0 1px 0 rgba(255,255,255,0.1),
                inset 0 -1px 20px rgba(0,0,0,0.5);
            overflow: hidden;
            will-change: transform;
            transform-style: preserve-3d;
        }

        /* Cyber Grid Background inside Modal */
        #ud-modal::before {
            content: '';
            position: absolute;
            inset: 0;
            background: 
                linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
            background-size: 24px 24px;
            mask-image: radial-gradient(circle at center, black 10%, transparent 80%);
            -webkit-mask-image: radial-gradient(circle at center, black 10%, transparent 80%);
            z-index: -1;
            pointer-events: none;
        }

        /* ── Top Neon Accent Line ── */
        .ud-accent-line {
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 3px;
            background: linear-gradient(90deg, transparent, #6366f1, #ec4899, #22d3ee, transparent);
            background-size: 200% 100%;
            animation: ud-pulse-glow 4s linear infinite alternate;
        }

        /* ── Animated Icon Setup ── */
        .ud-icon-stage {
            position: relative;
            width: 80px; height: 80px;
            margin: 0 auto 32px;
            transform-style: preserve-3d;
            transform: translateZ(30px); /* Pops out in 3D */
        }
        
        /* Rotating Outer Rings */
        .ud-icon-ring {
            position: absolute;
            inset: 0;
            border-radius: 50%;
            border: 1px dashed rgba(99, 102, 241, 0.4);
            animation: ud-spin-slow 10s linear infinite;
        }
        .ud-icon-ring:nth-child(2) {
            inset: -8px;
            border: 1px solid rgba(236, 72, 153, 0.2);
            animation: ud-spin-slow 15s linear infinite reverse;
        }

        /* Core Glowing Center */
        .ud-icon-core {
            position: absolute;
            inset: 8px;
            border-radius: 50%;
            background: linear-gradient(135deg, #1e1b4b, #312e81);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 
                0 0 20px rgba(99,102,241,0.4),
                inset 0 0 15px rgba(0,0,0,0.8);
            border: 1px solid rgba(99, 102, 241, 0.5);
            overflow: hidden;
        }
        .ud-icon-core svg {
            width: 32px; height: 32px;
            color: #a5b4fc;
            filter: drop-shadow(0 0 8px rgba(165, 180, 252, 0.8));
            z-index: 2;
        }
        /* Scanning Laser Line inside icon */
        .ud-icon-core::after {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0; height: 2px;
            background: #22d3ee;
            box-shadow: 0 0 10px #22d3ee;
            animation: ud-scanline 2.5s ease-in-out infinite;
            z-index: 1;
            opacity: 0.7;
        }

        /* ── Typography ── */
        .ud-title {
            margin: 0 0 16px;
            font-size: 1.75rem;
            font-weight: 800;
            color: #f8fafc;
            letter-spacing: -0.02em;
            line-height: 1.2;
            transform: translateZ(20px);
            text-shadow: 0 4px 12px rgba(0,0,0,0.5);
        }

        .ud-message {
            margin: 0 auto 32px;
            font-size: 0.95rem;
            line-height: 1.7;
            color: #94a3b8;
            font-weight: 400;
            max-width: 360px;
            transform: translateZ(10px);
        }

        /* ── Neon Loading Dots ── */
        .ud-dots {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-bottom: 36px;
            transform: translateZ(15px);
        }
        .ud-dot {
            width: 8px; height: 8px;
            border-radius: 50%;
            background: #818cf8;
        }
        .ud-dot:nth-child(1) { animation: ud-dot-flash 1.4s infinite 0s; }
        .ud-dot:nth-child(2) { animation: ud-dot-flash 1.4s infinite 0.2s; }
        .ud-dot:nth-child(3) { animation: ud-dot-flash 1.4s infinite 0.4s; }

        /* ── Button ── */
        #ud-close-btn {
            position: relative;
            padding: 14px 40px;
            border-radius: 14px;
            border: 1px solid rgba(99, 102, 241, 0.4);
            background: linear-gradient(135deg, rgba(99,102,241,0.1), rgba(49,46,129,0.4));
            color: #e0e7ff;
            font-size: 0.95rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 8px 24px rgba(0,0,0,0.4);
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
            font-family: inherit;
            letter-spacing: 0.05em;
            overflow: hidden;
            transform: translateZ(25px);
        }
        #ud-close-btn::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
            transform: translateX(-100%);
            transition: transform 0.6s ease;
        }
        #ud-close-btn:hover {
            border-color: #818cf8;
            color: #fff;
            background: linear-gradient(135deg, rgba(99,102,241,0.25), rgba(49,46,129,0.6));
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.4), 0 12px 28px rgba(0,0,0,0.5);
            transform: translateZ(35px) translateY(-2px);
        }
        #ud-close-btn:hover::before {
            transform: translateX(100%);
        }
        #ud-close-btn:active {
            transform: translateZ(15px) translateY(1px);
        }

        /* ── Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .ud-particle, .ud-dot, .ud-icon-ring, .ud-icon-core::after, .ud-accent-line {
                animation: none !important;
            }
            #ud-modal-wrapper, #ud-backdrop, #ud-modal {
                transition: none !important;
                transform: none !important;
            }
        }

        /* ── Mobile Tweaks ── */
        @media (max-width: 480px) {
            #ud-modal { padding: 48px 28px 40px; }
            .ud-title { font-size: 1.4rem; }
            .ud-message { font-size: 0.9rem; max-width: 100%; }
            .ud-icon-stage { width: 64px; height: 64px; }
            .ud-icon-core svg { width: 24px; height: 24px; }
        }
    `;
    document.head.appendChild(style);

    // ── Build Modal HTML ──
    const root = document.createElement('div');
    root.id = 'ud-root';
    root.style.display = 'none'; // Hidden by default

    root.innerHTML = `
        <div id="ud-backdrop"></div>

        <div id="ud-particles">
            <div class="ud-particle ud-particle-1"></div>
            <div class="ud-particle ud-particle-2"></div>
            <div class="ud-particle ud-particle-3"></div>
        </div>

        <div id="ud-modal-wrapper">
            <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
                <div class="ud-accent-line"></div>
                
                <div class="ud-icon-stage">
                    <div class="ud-icon-ring"></div>
                    <div class="ud-icon-ring"></div>
                    <div class="ud-icon-core">
                        <!-- Code/Tech Icon -->
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="16 18 22 12 16 6"></polyline>
                            <polyline points="8 6 2 12 8 18"></polyline>
                            <line x1="14" y1="4" x2="10" y2="20"></line>
                        </svg>
                    </div>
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
        </div>
    `;

    document.body.appendChild(root);

    // ── Elements ──
    const backdrop = document.getElementById('ud-backdrop');
    const modalWrapper = document.getElementById('ud-modal-wrapper');
    const modalCard = document.getElementById('ud-modal');
    const closeBtn = document.getElementById('ud-close-btn');
    const particles = document.querySelectorAll('.ud-particle');

    // ── Spatial & 3D Mouse Tracking Variables ──
    let mouseX = 0, mouseY = 0;
    let currentX = 0, currentY = 0;
    let animationFrameId = null;
    let originalOverflow = '';
    let isModalActive = false;

    // Capture mouse coordinates (normalized -1 to 1)
    document.addEventListener('mousemove', function(e) {
        if (!isModalActive) return;
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        mouseX = (e.clientX - cx) / cx;  
        mouseY = (e.clientY - cy) / cy;  
    });

    // ── Smooth Render Loop ──
    function renderLoop() {
        if (!isModalActive) return;

        // Smoothly interpolate current coords towards mouse coords
        currentX += (mouseX - currentX) * 0.06;
        currentY += (mouseY - currentY) * 0.06;

        // 1. 3D Tilt for the Modal Card
        // Rotate X relies on Y mouse movement, Rotate Y relies on X mouse movement
        const tiltX = -(currentY * 8); // Max 8 degrees up/down
        const tiltY = (currentX * 12);  // Max 12 degrees left/right
        modalCard.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;

        // 2. Parallax Spatial Particles (move in opposite direction to mouse)
        particles.forEach((p, i) => {
            const depth = (i + 1) * 30; // Further particles move more
            const tx = -(currentX * depth);
            const ty = -(currentY * depth);
            p.style.transform = `translate(${tx}px, ${ty}px)`;
        });

        animationFrameId = requestAnimationFrame(renderLoop);
    }

    // ── Open / Close Logic ──
    function openModal() {
        if (isModalActive) return;
        isModalActive = true;
        
        originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        root.style.display = 'flex';

        // Reset tracking vars
        mouseX = 0; mouseY = 0; currentX = 0; currentY = 0;

        // Force reflow
        void root.offsetWidth; 

        // Animate In
        backdrop.style.opacity = '1';
        modalWrapper.style.opacity = '1';
        modalWrapper.style.transform = 'scale(1) translateY(0)';

        // Start render loop
        renderLoop();
    }

    function closeModal() {
        if (!isModalActive) return;
        isModalActive = false;

        // Animate Out
        backdrop.style.opacity = '0';
        modalWrapper.style.opacity = '0';
        modalWrapper.style.transform = 'scale(0.9) translateY(30px)';
        
        // Reset card 3D tilt smoothly
        modalCard.style.transform = `rotateX(0deg) rotateY(0deg)`;

        cancelAnimationFrame(animationFrameId);

        setTimeout(() => {
            root.style.display = 'none';
            document.body.style.overflow = originalOverflow || '';
        }, CONFIG.animationDuration);
    }

    // ── Event Listeners ──
    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && isModalActive) {
            closeModal();
        }
    });

    // ── Public API ──
    window.UnderDevModal = {
        open: openModal,
        close: closeModal,
        destroy: function() {
            closeModal();
            setTimeout(() => {
                root.remove();
                style.remove();
                delete window.UnderDevModal;
            }, CONFIG.animationDuration);
        }
    };

    // Auto-open for demonstration (remove in production if triggered via button)
    setTimeout(() => window.UnderDevModal.open(), 200);

})();
