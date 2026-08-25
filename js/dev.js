/**
 * PhotoZone Graphy — AI Premium Under Development Modal
 * Enterprise dark theme with interactive 3D spatial effects, AI breathing core, and dynamic lighting.
 * Self-contained: CSS + HTML + JS
 * Version: 3.0.0 (Enterprise AI Edition)
 */

(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'System Optimization in Progress',
        statusText: '[ NEURAL NETWORK: TRAINING ]',
        message: 'Our AI infrastructure is currently analyzing and assembling a groundbreaking new experience. Advanced features are being initialized. Please stand by.',
        buttonText: 'Acknowledge',
        zIndex: 99999,
        animationDuration: 800,
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Core Variables ── */
        :root {
            --ai-cyan: #00f0ff;
            --ai-purple: #7000ff;
            --ai-dark: #0a0a0c;
            --glass-bg: rgba(16, 18, 23, 0.65);
            --glass-border: rgba(255, 255, 255, 0.08);
        }

        /* ── Keyframes ── */
        @keyframes ai-breathe {
            0%, 100% { 
                box-shadow: 0 0 20px rgba(0, 240, 255, 0.1), 0 0 40px rgba(112, 0, 255, 0.1), inset 0 0 15px rgba(0, 240, 255, 0.2); 
                transform: scale(1); 
            }
            50% { 
                box-shadow: 0 0 40px rgba(0, 240, 255, 0.4), 0 0 80px rgba(112, 0, 255, 0.3), inset 0 0 30px rgba(0, 240, 255, 0.5); 
                transform: scale(1.05); 
            }
        }
        @keyframes ai-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        @keyframes data-stream {
            0% { background-position: 0% -100%; opacity: 0; }
            50% { opacity: 1; }
            100% { background-position: 0% 200%; opacity: 0; }
        }
        @keyframes pulse-text {
            0%, 100% { opacity: 0.6; }
            50% { opacity: 1; text-shadow: 0 0 10px rgba(0, 240, 255, 0.8); }
        }
        @keyframes float-deep {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-30px) scale(1.1); }
        }
        @keyframes boot-up {
            0% { opacity: 0; transform: perspective(1000px) scale(0.8) translateY(50px) rotateX(10deg); }
            100% { opacity: 1; transform: perspective(1000px) scale(1) translateY(0) rotateX(0deg); }
        }

        /* ── Root & Backdrop ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: #030305;
            background-image: 
                radial-gradient(circle at 50% 50%, rgba(112, 0, 255, 0.05) 0%, transparent 60%),
                linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
            background-size: 100% 100%, 40px 40px, 40px 40px;
            perspective: 1200px;
        }

        #ud-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(3, 3, 5, 0.7);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            opacity: 0;
            transition: opacity ${CONFIG.animationDuration}ms ease;
        }

        /* ── Spatial Particles (Depth Effect) ── */
        #ud-particles {
            position: absolute;
            inset: -100px;
            pointer-events: none;
            z-index: 1;
            transform-style: preserve-3d;
        }
        .ud-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(40px);
            will-change: transform;
            mix-blend-mode: screen;
        }
        .ud-orb-1 {
            width: 300px; height: 300px;
            background: rgba(0, 240, 255, 0.15);
            top: 20%; left: 15%;
            animation: float-deep 15s ease-in-out infinite;
        }
        .ud-orb-2 {
            width: 400px; height: 400px;
            background: rgba(112, 0, 255, 0.12);
            bottom: -10%; right: 10%;
            animation: float-deep 20s ease-in-out infinite reverse;
        }
        .ud-orb-3 {
            width: 200px; height: 200px;
            background: rgba(255, 0, 128, 0.08);
            top: 60%; left: 60%;
            animation: float-deep 12s ease-in-out infinite 2s;
        }

        /* ── 3D Interactive Modal ── */
        #ud-modal {
            position: relative;
            z-index: 2;
            max-width: 480px;
            width: 90%;
            background: var(--glass-bg);
            border-radius: 24px;
            padding: 2px; /* For animated border */
            transform-style: preserve-3d;
            box-shadow: 
                0 30px 60px rgba(0,0,0,0.8),
                0 0 0 1px rgba(255,255,255,0.05) inset;
            will-change: transform;
        }

        /* Dynamic Spotlight Inner Container */
        .ud-modal-inner {
            position: relative;
            background: inherit;
            border-radius: 22px;
            padding: 50px 40px 45px;
            background-image: radial-gradient(
                800px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), 
                rgba(255, 255, 255, 0.08), 
                transparent 40%
            );
            border: 1px solid var(--glass-border);
            text-align: center;
            overflow: hidden;
            backdrop-filter: blur(20px);
        }

        /* Animated Glowing Edge (Thinking effect) */
        #ud-modal::before {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: 24px;
            background: conic-gradient(from 0deg, transparent 70%, var(--ai-cyan), var(--ai-purple));
            animation: ai-spin 4s linear infinite;
            z-index: -1;
            opacity: 0.5;
            filter: blur(4px);
        }

        /* Scanning Data Line */
        .ud-scan-line {
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 150%;
            background: linear-gradient(to bottom, transparent, rgba(0, 240, 255, 0.05), transparent);
            animation: data-stream 3s linear infinite;
            pointer-events: none;
            z-index: 0;
        }

        /* ── AI Core Element (Breathing) ── */
        .ud-ai-core {
            width: 72px;
            height: 72px;
            margin: 0 auto 30px;
            border-radius: 50%;
            background: linear-gradient(135deg, #111, #222);
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            z-index: 1;
            border: 1px solid rgba(0, 240, 255, 0.3);
            animation: ai-breathe 4s ease-in-out infinite;
            transform: translateZ(30px); /* 3D POP */
        }
        .ud-ai-core svg {
            width: 32px;
            height: 32px;
            color: var(--ai-cyan);
            filter: drop-shadow(0 0 8px rgba(0, 240, 255, 0.8));
        }

        /* ── Text Layout ── */
        .ud-status {
            font-family: 'Courier New', Courier, monospace;
            font-size: 0.75rem;
            color: var(--ai-cyan);
            letter-spacing: 0.15em;
            margin-bottom: 16px;
            animation: pulse-text 2s infinite;
            transform: translateZ(20px);
        }

        .ud-title {
            margin: 0 0 16px;
            font-size: 1.6rem;
            font-weight: 700;
            background: linear-gradient(to right, #ffffff, #a1a1aa);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            letter-spacing: -0.02em;
            line-height: 1.3;
            transform: translateZ(25px);
        }

        .ud-message {
            margin: 0 0 36px;
            font-size: 0.95rem;
            line-height: 1.7;
            color: #9ca3af;
            font-weight: 400;
            transform: translateZ(15px);
        }

        /* ── Premium Button ── */
        #ud-close-btn {
            padding: 14px 40px;
            border-radius: 12px;
            border: 1px solid rgba(255,255,255,0.1);
            background: rgba(255,255,255,0.03);
            color: #ffffff;
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            backdrop-filter: blur(5px);
            transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
            letter-spacing: 0.05em;
            text-transform: uppercase;
            position: relative;
            overflow: hidden;
            transform: translateZ(30px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.2);
        }
        #ud-close-btn::before {
            content: '';
            position: absolute;
            top: 0; left: -100%; width: 100%; height: 100%;
            background: linear-gradient(90deg, transparent, rgba(0, 240, 255, 0.2), transparent);
            transition: all 0.4s ease;
        }
        #ud-close-btn:hover {
            border-color: rgba(0, 240, 255, 0.5);
            background: rgba(0, 240, 255, 0.1);
            box-shadow: 0 0 20px rgba(0, 240, 255, 0.3);
            transform: translateZ(35px) scale(1.02);
        }
        #ud-close-btn:hover::before {
            left: 100%;
        }
        #ud-close-btn:active {
            transform: translateZ(10px) scale(0.98);
        }

        /* ── Entrance State ── */
        .ud-enter {
            animation: boot-up ${CONFIG.animationDuration}ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* ── Mobile Fallbacks ── */
        @media (max-width: 480px) {
            .ud-modal-inner { padding: 40px 24px 35px; }
            .ud-title { font-size: 1.3rem; }
            .ud-message { font-size: 0.85rem; }
            #ud-modal { transform-style: flat; } /* Disable heavy 3d on small screens */
            .ud-ai-core { transform: none; width: 60px; height: 60px; }
        }
        @media (prefers-reduced-motion: reduce) {
            * { animation: none !important; transition: none !important; }
        }
    `;
    document.head.appendChild(style);

    // ── Build Modal HTML ──
    const root = document.createElement('div');
    root.id = 'ud-root';
    root.style.display = 'none'; // Initially hidden

    root.innerHTML = `
        <div id="ud-backdrop"></div>
        <div id="ud-particles">
            <div class="ud-orb ud-orb-1"></div>
            <div class="ud-orb ud-orb-2"></div>
            <div class="ud-orb ud-orb-3"></div>
        </div>

        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
            <div class="ud-modal-inner">
                <div class="ud-scan-line"></div>
                
                <div class="ud-ai-core">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                        <polyline points="2 17 12 22 22 17"></polyline>
                        <polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                </div>

                <div class="ud-status">${CONFIG.statusText}</div>
                <h2 id="ud-title" class="ud-title">${CONFIG.title}</h2>
                <p class="ud-message">${CONFIG.message}</p>

                <button id="ud-close-btn" type="button">${CONFIG.buttonText}</button>
            </div>
        </div>
    `;

    document.body.appendChild(root);

    // ── Elements ──
    const backdrop = document.getElementById('ud-backdrop');
    const modal = document.getElementById('ud-modal');
    const modalInner = modal.querySelector('.ud-modal-inner');
    const closeBtn = document.getElementById('ud-close-btn');
    const particles = document.getElementById('ud-particles');

    let originalOverflow = '';

    // ── Interaction: 3D Tilt & Light Spotlight ──
    let mouseX = 0;
    let mouseY = 0;
    let targetRotateX = 0;
    let targetRotateY = 0;
    let currentRotateX = 0;
    let currentRotateY = 0;

    function handleMouseMove(e) {
        if (root.style.display === 'none') return;

        // 1. Calculate Spotlight (Local to Modal)
        const rect = modalInner.getBoundingClientRect();
        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;
        modalInner.style.setProperty('--mouse-x', \`\${localX}px\`);
        modalInner.style.setProperty('--mouse-y', \`\${localY}px\`);

        // 2. Calculate 3D Tilt (Relative to window center)
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        
        // Max rotation degrees
        const maxTilt = 8;
        targetRotateY = ((e.clientX - cx) / cx) * maxTilt;
        targetRotateX = ((e.clientY - cy) / cy) * -maxTilt;

        // 3. Parallax particles mapping
        mouseX = (e.clientX - cx) * 0.05;
        mouseY = (e.clientY - cy) * 0.05;
    }

    // Smooth interpolation loop (Lerp)
    function animateFrame() {
        if (root.style.display !== 'none') {
            // Smoothly interpolate rotation
            currentRotateX += (targetRotateX - currentRotateX) * 0.1;
            currentRotateY += (targetRotateY - currentRotateY) * 0.1;

            // Apply 3D transform to modal
            modal.style.transform = \`perspective(1000px) scale(1) rotateX(\${currentRotateX}deg) rotateY(\${currentRotateY}deg)\`;
            
            // Move background particles in opposition (parallax depth)
            particles.style.transform = \`translate3d(\${-mouseX}px, \${-mouseY}px, -100px)\`;
        }
        requestAnimationFrame(animateFrame);
    }
    
    document.addEventListener('mousemove', handleMouseMove);
    requestAnimationFrame(animateFrame); // Start render loop

    // Reset tilt on mouse leave
    document.addEventListener('mouseleave', () => {
        targetRotateX = 0;
        targetRotateY = 0;
    });

    // ── Close Handler ──
    function closeModal() {
        backdrop.style.opacity = '0';
        modal.style.transition = \`transform \${CONFIG.animationDuration}ms cubic-bezier(0.16, 1, 0.3, 1), opacity \${CONFIG.animationDuration}ms\`;
        modal.style.transform = 'perspective(1000px) scale(0.9) translateY(40px) rotateX(-10deg)';
        modal.style.opacity = '0';

        setTimeout(() => {
            root.style.display = 'none';
            document.body.style.overflow = originalOverflow;
            modal.classList.remove('ud-enter');
        }, CONFIG.animationDuration);
    }

    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && root.style.display !== 'none') {
            closeModal();
        }
    });

    // ── Public API ──
    window.UnderDevModal = {
        open: function() {
            originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            
            root.style.display = 'flex';
            
            // Reset transforms for entry
            modal.style.transition = 'none';
            modal.classList.remove('ud-enter');
            
            requestAnimationFrame(() => {
                backdrop.style.opacity = '1';
                modal.classList.add('ud-enter');
                modal.style.opacity = '1';
            });
        },
        close: closeModal,
        destroy: function() {
            root.remove();
            style.remove();
            delete window.UnderDevModal;
            document.body.style.overflow = originalOverflow || '';
        }
    };

    // Auto-open for demonstration (Remove this in production if you want to trigger it manually)
    // setTimeout(() => window.UnderDevModal.open(), 500);

})();
