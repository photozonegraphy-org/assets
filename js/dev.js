/**
 * PhotoZone Graphy — Premium AI-Powered Modal
 * Dark theme with immersive spatial effects and AI-driven animations
 * Enterprise-grade with advanced mouse interactions
 * Version: 3.0.0 - "Nexus"
 */

(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'Nexus AI',
        subtitle: 'Intelligence in Motion',
        message: 'Our AI is currently processing complex neural networks. This experience is being enhanced with real-time spatial intelligence. The future is loading...',
        buttonText: 'Enter Experience',
        zIndex: 99999,
        animationDuration: 800,
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Keyframes ── */
        @keyframes nexus-breath {
            0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.3; }
            50% { transform: scale(1.2) rotate(180deg); opacity: 0.8; }
        }
        @keyframes nexus-think {
            0%, 100% { transform: translateY(0) scale(1); opacity: 0.2; }
            30% { transform: translateY(-30px) scale(1.1); opacity: 0.9; }
            70% { transform: translateY(20px) scale(0.9); opacity: 0.5; }
        }
        @keyframes nexus-pulse {
            0% { transform: scale(0.8); opacity: 0.4; }
            50% { transform: scale(1.4); opacity: 0.1; }
            100% { transform: scale(0.8); opacity: 0.4; }
        }
        @keyframes nexus-float {
            0%, 100% { transform: translateY(0) translateX(0); }
            25% { transform: translateY(-20px) translateX(10px); }
            75% { transform: translateY(20px) translateX(-10px); }
        }
        @keyframes nexus-shimmer {
            0% { background-position: -200% center; }
            100% { background-position: 200% center; }
        }
        @keyframes nexus-rotate-slow {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        @keyframes nexus-glitch {
            0%, 100% { transform: translate(0); }
            20% { transform: translate(-2px, 2px); }
            40% { transform: translate(2px, -2px); }
            60% { transform: translate(-1px, -1px); }
            80% { transform: translate(1px, 2px); }
        }
        @keyframes nexus-ripple {
            0% { transform: scale(0); opacity: 1; }
            100% { transform: scale(4); opacity: 0; }
        }
        @keyframes nexus-orbital {
            0% { transform: rotate(0deg) translateX(120px) rotate(0deg); }
            100% { transform: rotate(360deg) translateX(120px) rotate(-360deg); }
        }
        @keyframes nexus-orbital-reverse {
            0% { transform: rotate(360deg) translateX(100px) rotate(-360deg); }
            100% { transform: rotate(0deg) translateX(100px) rotate(0deg); }
        }

        /* ── Root ── */
        #nexus-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            background: #0a0a0f;
        }

        /* ── Neural Grid Background ── */
        #nexus-grid {
            position: absolute;
            inset: 0;
            background-image: 
                linear-gradient(rgba(99, 102, 241, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(99, 102, 241, 0.03) 1px, transparent 1px);
            background-size: 40px 40px;
            opacity: 0.5;
            z-index: 0;
        }

        /* ── Animated Gradient Orbs ── */
        .nexus-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(80px);
            z-index: 0;
            animation: nexus-float 8s ease-in-out infinite;
        }
        .nexus-orb-1 {
            width: 600px;
            height: 600px;
            background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%);
            top: -200px;
            right: -200px;
            animation-delay: 0s;
        }
        .nexus-orb-2 {
            width: 500px;
            height: 500px;
            background: radial-gradient(circle, rgba(236, 72, 153, 0.12) 0%, transparent 70%);
            bottom: -150px;
            left: -150px;
            animation-delay: -3s;
        }
        .nexus-orb-3 {
            width: 400px;
            height: 400px;
            background: radial-gradient(circle, rgba(34, 211, 238, 0.08) 0%, transparent 70%);
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            animation-delay: -5s;
        }

        /* ── Backdrop ── */
        #nexus-backdrop {
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            transition: opacity 0.8s ease;
            opacity: 0;
            z-index: 1;
        }

        /* ── Spatial Particles ── */
        #nexus-particles {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            overflow: hidden;
        }
        .nexus-particle {
            position: absolute;
            border-radius: 50%;
            will-change: transform;
            transition: transform 0.1s ease;
        }
        .nexus-particle-1 { width: 300px; height: 300px; background: radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%); top: 5%; left: 5%; animation: nexus-think 12s ease-in-out infinite; }
        .nexus-particle-2 { width: 200px; height: 200px; background: radial-gradient(circle, rgba(236,72,153,0.06) 0%, transparent 70%); top: 70%; left: 80%; animation: nexus-think 14s ease-in-out infinite reverse; }
        .nexus-particle-3 { width: 250px; height: 250px; background: radial-gradient(circle, rgba(34,211,238,0.05) 0%, transparent 70%); top: 30%; left: 60%; animation: nexus-think 16s ease-in-out infinite 2s; }
        .nexus-particle-4 { width: 180px; height: 180px; background: radial-gradient(circle, rgba(251,191,36,0.05) 0%, transparent 70%); top: 80%; left: 15%; animation: nexus-think 10s ease-in-out infinite 1s; }
        .nexus-particle-5 { width: 220px; height: 220px; background: radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 70%); top: 15%; left: 85%; animation: nexus-think 13s ease-in-out infinite 3s; }
        .nexus-particle-6 { width: 150px; height: 150px; background: radial-gradient(circle, rgba(16,185,129,0.04) 0%, transparent 70%); top: 50%; left: 30%; animation: nexus-think 11s ease-in-out infinite 1.5s; }

        /* ── Orbital Rings ── */
        .nexus-ring {
            position: absolute;
            border-radius: 50%;
            border: 1px solid rgba(99, 102, 241, 0.08);
            z-index: 0;
            pointer-events: none;
        }
        .nexus-ring-1 {
            width: 400px;
            height: 400px;
            animation: nexus-rotate-slow 20s linear infinite;
            border-color: rgba(99, 102, 241, 0.06);
        }
        .nexus-ring-2 {
            width: 300px;
            height: 300px;
            animation: nexus-rotate-slow 15s linear infinite reverse;
            border-color: rgba(236, 72, 153, 0.05);
        }
        .nexus-ring-3 {
            width: 500px;
            height: 500px;
            animation: nexus-rotate-slow 25s linear infinite;
            border-color: rgba(34, 211, 238, 0.04);
        }

        /* ── Modal ── */
        #nexus-modal {
            position: relative;
            z-index: 2;
            max-width: 520px;
            width: 90%;
            background: linear-gradient(145deg, rgba(20, 20, 30, 0.95), rgba(10, 10, 20, 0.98));
            border-radius: 32px;
            box-shadow:
                0 40px 120px rgba(0,0,0,0.6),
                0 0 0 1px rgba(99, 102, 241, 0.1),
                inset 0 1px 0 rgba(255,255,255,0.05);
            padding: 56px 44px 48px;
            text-align: center;
            transform: scale(0.85) translateY(40px);
            opacity: 0;
            transition: all ${CONFIG.animationDuration}ms cubic-bezier(0.34, 1.56, 0.64, 1);
            overflow: hidden;
            border: 1px solid rgba(99, 102, 241, 0.08);
        }

        /* ── Glow Border ── */
        #nexus-modal::before {
            content: '';
            position: absolute;
            inset: -2px;
            border-radius: 34px;
            padding: 2px;
            background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(236,72,153,0.1), rgba(34,211,238,0.1));
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask-composite: exclude;
            pointer-events: none;
        }

        /* ── Top Accent Glow ── */
        .nexus-accent {
            position: absolute;
            top: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 80%;
            height: 3px;
            background: linear-gradient(90deg, transparent, #6366f1, #8b5cf6, #ec4899, transparent);
            border-radius: 0 0 100% 100%;
            filter: blur(1px);
            opacity: 0.8;
        }

        /* ── AI Status Indicator ── */
        .nexus-ai-status {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-bottom: 20px;
            font-size: 0.75rem;
            font-weight: 600;
            color: rgba(99, 102, 241, 0.6);
            letter-spacing: 0.1em;
            text-transform: uppercase;
        }
        .nexus-ai-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #6366f1;
            animation: nexus-pulse 2s ease-in-out infinite;
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.3);
        }

        /* ── Icon ── */
        .nexus-icon-wrap {
            width: 80px;
            height: 80px;
            margin: 0 auto 20px;
            border-radius: 24px;
            background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08));
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 
                0 8px 32px rgba(99,102,241,0.1),
                inset 0 1px 0 rgba(255,255,255,0.05);
            border: 1px solid rgba(99,102,241,0.1);
            position: relative;
            transition: all 0.4s ease;
        }
        .nexus-icon-wrap:hover {
            transform: scale(1.05);
            box-shadow: 0 12px 48px rgba(99,102,241,0.2);
        }
        .nexus-icon-wrap svg {
            width: 36px;
            height: 36px;
            color: #6366f1;
            filter: drop-shadow(0 0 20px rgba(99,102,241,0.2));
        }

        /* ── Pulsing Ring ── */
        .nexus-icon-wrap::after {
            content: '';
            position: absolute;
            inset: -8px;
            border-radius: 30px;
            border: 2px solid rgba(99,102,241,0.1);
            animation: nexus-pulse 3s ease-out infinite;
        }

        /* ── Title ── */
        .nexus-title {
            margin: 0 0 4px;
            font-size: 2rem;
            font-weight: 800;
            background: linear-gradient(135deg, #ffffff 0%, #a5b4fc 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            letter-spacing: -0.03em;
            line-height: 1.1;
        }
        .nexus-subtitle {
            margin: 0 0 16px;
            font-size: 0.85rem;
            font-weight: 500;
            color: rgba(99, 102, 241, 0.4);
            letter-spacing: 0.05em;
            text-transform: uppercase;
        }

        /* ── Message ── */
        .nexus-message {
            margin: 0 0 32px;
            font-size: 0.95rem;
            line-height: 1.7;
            color: rgba(255, 255, 255, 0.6);
            font-weight: 400;
            max-width: 380px;
            margin-left: auto;
            margin-right: auto;
        }

        /* ── AI Thinking Animation ── */
        .nexus-think-wrap {
            display: flex;
            justify-content: center;
            gap: 12px;
            margin-bottom: 32px;
            padding: 12px 0;
        }
        .nexus-think-bar {
            width: 4px;
            height: 24px;
            border-radius: 4px;
            background: linear-gradient(180deg, #6366f1, #8b5cf6);
            animation: nexus-think 1.4s ease-in-out infinite;
            transform-origin: center;
            opacity: 0.3;
        }
        .nexus-think-bar:nth-child(1) { animation-delay: 0s; height: 16px; }
        .nexus-think-bar:nth-child(2) { animation-delay: 0.15s; height: 28px; }
        .nexus-think-bar:nth-child(3) { animation-delay: 0.3s; height: 36px; }
        .nexus-think-bar:nth-child(4) { animation-delay: 0.45s; height: 28px; }
        .nexus-think-bar:nth-child(5) { animation-delay: 0.6s; height: 16px; }

        /* ── Button ── */
        #nexus-btn {
            position: relative;
            padding: 16px 48px;
            border-radius: 16px;
            border: none;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            color: #ffffff;
            font-size: 1rem;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 
                0 4px 24px rgba(99,102,241,0.25),
                inset 0 1px 0 rgba(255,255,255,0.1);
            transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            font-family: inherit;
            letter-spacing: 0.02em;
            overflow: hidden;
            width: 100%;
        }
        #nexus-btn::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
            transform: translateX(-100%);
            animation: nexus-shimmer 3s ease-in-out infinite;
            background-size: 200% 100%;
        }
        #nexus-btn:hover {
            transform: translateY(-3px) scale(1.02);
            box-shadow: 
                0 8px 40px rgba(99,102,241,0.4),
                inset 0 1px 0 rgba(255,255,255,0.15);
        }
        #nexus-btn:active {
            transform: translateY(0) scale(0.98);
        }

        /* ── Ripple Effect ── */
        .nexus-ripple {
            position: absolute;
            border-radius: 50%;
            background: rgba(255,255,255,0.15);
            transform: scale(0);
            animation: nexus-ripple 0.8s ease-out forwards;
            pointer-events: none;
        }

        /* ── Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .nexus-particle, .nexus-think-bar, .nexus-icon-wrap::after,
            .nexus-orb, .nexus-ring, #nexus-btn::before {
                animation: none !important;
            }
            #nexus-modal, #nexus-backdrop {
                transition: none !important;
            }
        }

        /* ── Mobile ── */
        @media (max-width: 480px) {
            #nexus-modal { padding: 40px 24px 32px; }
            .nexus-title { font-size: 1.6rem; }
            .nexus-message { font-size: 0.9rem; }
            .nexus-icon-wrap { width: 64px; height: 64px; }
            .nexus-icon-wrap svg { width: 28px; height: 28px; }
            #nexus-btn { padding: 14px 32px; font-size: 0.9rem; }
        }
    `;
    document.head.appendChild(style);

    // ── Build Modal HTML ──
    const root = document.createElement('div');
    root.id = 'nexus-root';

    root.innerHTML = `
        <div id="nexus-grid"></div>
        
        <div class="nexus-orb nexus-orb-1"></div>
        <div class="nexus-orb nexus-orb-2"></div>
        <div class="nexus-orb nexus-orb-3"></div>

        <div id="nexus-backdrop"></div>

        <div id="nexus-particles">
            <div class="nexus-particle nexus-particle-1"></div>
            <div class="nexus-particle nexus-particle-2"></div>
            <div class="nexus-particle nexus-particle-3"></div>
            <div class="nexus-particle nexus-particle-4"></div>
            <div class="nexus-particle nexus-particle-5"></div>
            <div class="nexus-particle nexus-particle-6"></div>
        </div>

        <div class="nexus-ring nexus-ring-1"></div>
        <div class="nexus-ring nexus-ring-2"></div>
        <div class="nexus-ring nexus-ring-3"></div>

        <div id="nexus-modal" role="dialog" aria-modal="true" aria-labelledby="nexus-title">
            <div class="nexus-accent"></div>

            <div class="nexus-ai-status">
                <span class="nexus-ai-dot"></span>
                AI · Neural Processing
            </div>

            <div class="nexus-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                    <path d="M2 17l10 5 10-5"/>
                    <path d="M2 12l10 5 10-5"/>
                    <path d="M9 9l-2 3 2 3"/>
                    <path d="M15 9l2 3-2 3"/>
                </svg>
            </div>

            <h2 id="nexus-title" class="nexus-title">${CONFIG.title}</h2>
            <p class="nexus-subtitle">${CONFIG.subtitle}</p>
            <p class="nexus-message">${CONFIG.message}</p>

            <div class="nexus-think-wrap">
                <span class="nexus-think-bar"></span>
                <span class="nexus-think-bar"></span>
                <span class="nexus-think-bar"></span>
                <span class="nexus-think-bar"></span>
                <span class="nexus-think-bar"></span>
            </div>

            <button id="nexus-btn" type="button">
                ${CONFIG.buttonText}
                <span class="nexus-btn-shimmer"></span>
            </button>
        </div>
    `;

    document.body.appendChild(root);

    // ── Elements ──
    const backdrop = document.getElementById('nexus-backdrop');
    const modal = document.getElementById('nexus-modal');
    const closeBtn = document.getElementById('nexus-btn');
    const particles = document.querySelectorAll('.nexus-particle');
    const rings = document.querySelectorAll('.nexus-ring');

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

    // ── Advanced Spatial Mouse Tracking ──
    let mouseX = 0, mouseY = 0;
    let currentX = 0, currentY = 0;
    let targetX = 0, targetY = 0;

    document.addEventListener('mousemove', function(e) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const rawX = (e.clientX - cx) / cx;
        const rawY = (e.clientY - cy) / cy;
        
        // Add slight random offset for organic feel
        mouseX = rawX + (Math.random() - 0.5) * 0.02;
        mouseY = rawY + (Math.random() - 0.5) * 0.02;
    });

    // ── Ripple Effect on Button ──
    closeBtn.addEventListener('click', function(e) {
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const ripple = document.createElement('span');
        ripple.className = 'nexus-ripple';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.style.width = '20px';
        ripple.style.height = '20px';
        this.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 800);
    });

    // ── Button Hover Glow Effect ──
    closeBtn.addEventListener('mouseenter', function() {
        this.style.boxShadow = '0 8px 48px rgba(99,102,241,0.5), inset 0 1px 0 rgba(255,255,255,0.15)';
    });
    closeBtn.addEventListener('mouseleave', function() {
        this.style.boxShadow = '0 4px 24px rgba(99,102,241,0.25), inset 0 1px 0 rgba(255,255,255,0.1)';
    });

    // ── Smooth Interpolation for Particles ──
    function animateParticles() {
        currentX += (mouseX - currentX) * 0.06;
        currentY += (mouseY - currentY) * 0.06;

        particles.forEach((p, i) => {
            const depth = (i + 1) * 15;
            const tx = currentX * depth * 1.2;
            const ty = currentY * depth * 1.2;
            const rotation = currentX * 10 + i * 5;
            p.style.transform = `translate(${tx}px, ${ty}px) rotate(${rotation}deg)`;
        });

        // Rings follow mouse slightly
        rings.forEach((ring, i) => {
            const depth = (i + 1) * 8;
            const tx = currentX * depth * 0.5;
            const ty = currentY * depth * 0.5;
            ring.style.transform = `translate(${tx}px, ${ty}px)`;
        });

        requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // ── Close Handler ──
    function closeModal() {
        backdrop.style.opacity = '0';
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.85) translateY(40px)';

        setTimeout(() => {
            root.style.display = 'none';
            document.body.style.overflow = originalOverflow || '';
        }, CONFIG.animationDuration);
    }

    closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    // ── Escape Key ──
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && root.style.display !== 'none') {
            closeModal();
        }
    });

    // ── Public API ──
    window.NexusModal = {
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
            delete window.NexusModal;
            document.body.style.overflow = originalOverflow || '';
        }
    };

})();
