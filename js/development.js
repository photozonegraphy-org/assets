/**
 * PhotoZone Graphy — Under Development Modal
 * Permanent modal with Apple Liquid Glass effects
 * Self-contained: CSS + HTML + JS in one file
 * Version: 1.0.0
 */

(function() {
    'use strict';

    // ── Configuration ──
    const CONFIG = {
        title: 'Under Development',
        message: 'This page is currently being crafted with care. We\'re building something amazing — check back soon to see what\'s new.',
        buttonText: 'Got it',
        zIndex: 99999,
        animationDuration: 700, // ms
    };

    // ── Inject Styles ──
    const style = document.createElement('style');
    style.textContent = `
        /* ── Keyframes ── */
        @keyframes ud-float1 {
            0%,100% { transform: translate(0,0) scale(1); }
            33% { transform: translate(30px,-20px) scale(1.1); }
            66% { transform: translate(-20px,15px) scale(0.95); }
        }
        @keyframes ud-float2 {
            0%,100% { transform: translate(0,0) scale(1); }
            50% { transform: translate(-25px,-30px) scale(1.15); }
        }
        @keyframes ud-float3 {
            0%,100% { transform: translate(0,0) scale(1); }
            40% { transform: translate(20px,25px) scale(1.05); }
            80% { transform: translate(-15px,-10px) scale(0.9); }
        }
        @keyframes ud-pulse {
            0%,100% { box-shadow: 0 8px 32px rgba(99,102,241,0.25), inset 0 1px 1px rgba(255,255,255,0.3); }
            50% { box-shadow: 0 12px 40px rgba(99,102,241,0.4), inset 0 1px 1px rgba(255,255,255,0.4); }
        }
        @keyframes ud-bounce {
            0%,80%,100% { transform: scale(0.6); opacity: 0.4; }
            40% { transform: scale(1); opacity: 1; }
        }
        @keyframes ud-shimmer {
            0% { background-position: -200% center; }
            100% { background-position: 200% center; }
        }

        /* ── Modal Root ── */
        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            font-family: 'Nunito', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
            background: rgba(10, 12, 18, 0.5);
            backdrop-filter: blur(20px) saturate(150%);
            -webkit-backdrop-filter: blur(20px) saturate(150%);
            transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1);
            opacity: 0;
        }

        /* ── Ambient Orbs ── */
        .ud-orb {
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
            filter: blur(40px);
        }
        .ud-orb-1 {
            width: 320px; height: 320px;
            background: radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%);
            top: 8%; left: 10%;
            animation: ud-float1 9s ease-in-out infinite;
        }
        .ud-orb-2 {
            width: 260px; height: 260px;
            background: radial-gradient(circle, rgba(236,72,153,0.35) 0%, transparent 70%);
            bottom: 12%; right: 15%;
            animation: ud-float2 11s ease-in-out infinite;
        }
        .ud-orb-3 {
            width: 200px; height: 200px;
            background: radial-gradient(circle, rgba(34,211,238,0.3) 0%, transparent 70%);
            top: 55%; left: 55%;
            animation: ud-float3 13s ease-in-out infinite;
        }

        /* ── Glass Modal Container ── */
        #ud-modal {
            position: relative;
            z-index: 2;
            max-width: 500px;
            width: 90%;
            padding: 2px;
            border-radius: 28px;
            background: linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.2) 100%);
            box-shadow:
                0 32px 100px rgba(0,0,0,0.4),
                inset 0 1px 1px rgba(255,255,255,0.5),
                0 0 0 1px rgba(255,255,255,0.12);
            transform: scale(0.85) translateY(40px);
            opacity: 0;
            transition: all ${CONFIG.animationDuration}ms cubic-bezier(0.22, 1, 0.36, 1);
            overflow: hidden;
        }

        /* ── Inner Glass Surface ── */
        .ud-glass-surface {
            position: relative;
            border-radius: 26px;
            background: rgba(255, 255, 255, 0.06);
            backdrop-filter: blur(3px) saturate(180%);
            -webkit-backdrop-filter: blur(3px) saturate(180%);
            overflow: hidden;
        }

        /* ── Specular Highlight Top ── */
        .ud-highlight-top {
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 1.5px;
            background: linear-gradient(90deg,
                transparent 0%,
                rgba(255,255,255,0.4) 15%,
                rgba(255,255,255,0.8) 50%,
                rgba(255,255,255,0.4) 85%,
                transparent 100%
            );
            z-index: 5;
            pointer-events: none;
        }

        /* ── Content Area ── */
        .ud-content {
            position: relative;
            z-index: 3;
            padding: 48px 40px 40px;
            text-align: center;
            color: #f0f2f5;
        }

        /* ── Icon Box ── */
        .ud-icon-box {
            width: 76px;
            height: 76px;
            margin: 0 auto 26px;
            border-radius: 24px;
            background: linear-gradient(135deg, rgba(99,102,241,0.35), rgba(236,72,153,0.25));
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow:
                0 10px 40px rgba(99,102,241,0.3),
                inset 0 1px 1px rgba(255,255,255,0.35);
            border: 1px solid rgba(255,255,255,0.18);
            animation: ud-pulse 3.5s ease-in-out infinite;
        }
        .ud-icon-box svg {
            width: 34px;
            height: 34px;
            color: #e0e7ff;
            filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
        }

        /* ── Title ── */
        .ud-title {
            margin: 0 0 14px;
            font-size: 1.7rem;
            font-weight: 800;
            letter-spacing: -0.025em;
            line-height: 1.2;
            background: linear-gradient(135deg, #ffffff 0%, #c7d2fe 50%, #a5b4fc 100%);
            background-size: 200% auto;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            animation: ud-shimmer 4s linear infinite;
        }

        /* ── Message ── */
        .ud-message {
            margin: 0 0 32px;
            font-size: 1.05rem;
            line-height: 1.65;
            color: rgba(224, 231, 255, 0.78);
            font-weight: 500;
            max-width: 380px;
            margin-left: auto;
            margin-right: auto;
        }

        /* ── Loading Dots ── */
        .ud-dots {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-bottom: 32px;
        }
        .ud-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: linear-gradient(135deg, #818cf8, #c084fc);
            box-shadow: 0 2px 8px rgba(99,102,241,0.4);
        }
        .ud-dot:nth-child(1) { animation: ud-bounce 1.4s ease-in-out infinite 0s; }
        .ud-dot:nth-child(2) { animation: ud-bounce 1.4s ease-in-out infinite 0.22s; }
        .ud-dot:nth-child(3) { animation: ud-bounce 1.4s ease-in-out infinite 0.44s; }

        /* ── Action Button ── */
        #ud-close-btn {
            padding: 14px 36px;
            border-radius: 16px;
            border: 1px solid rgba(255,255,255,0.22);
            background: linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.06));
            color: #ffffff;
            font-size: 1rem;
            font-weight: 700;
            cursor: pointer;
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            box-shadow:
                0 6px 24px rgba(0,0,0,0.2),
                inset 0 1px 1px rgba(255,255,255,0.3);
            transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
            font-family: inherit;
            letter-spacing: 0.02em;
            position: relative;
            overflow: hidden;
        }
        #ud-close-btn::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(135deg, rgba(255,255,255,0.1), transparent);
            opacity: 0;
            transition: opacity 0.3s ease;
        }
        #ud-close-btn:hover {
            transform: translateY(-3px);
            background: linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.12));
            box-shadow:
                0 12px 40px rgba(0,0,0,0.25),
                inset 0 1px 1px rgba(255,255,255,0.4);
        }
        #ud-close-btn:hover::before {
            opacity: 1;
        }
        #ud-close-btn:active {
            transform: translateY(-1px) scale(0.97);
        }

        /* ── Bottom Gradient Glow ── */
        .ud-bottom-glow {
            position: absolute;
            bottom: 0; left: 0; right: 0;
            height: 100px;
            background: linear-gradient(to top, rgba(99,102,241,0.1), transparent);
            pointer-events: none;
            z-index: 1;
        }

        /* ── Reduced Motion ── */
        @media (prefers-reduced-motion: reduce) {
            .ud-orb, .ud-icon-box, .ud-dot, .ud-title {
                animation: none !important;
            }
            #ud-modal, #ud-backdrop {
                transition: none !important;
            }
        }

        /* ── Mobile Adjustments ── */
        @media (max-width: 480px) {
            .ud-content { padding: 36px 28px 32px; }
            .ud-title { font-size: 1.4rem; }
            .ud-message { font-size: 0.95rem; }
            .ud-icon-box { width: 64px; height: 64px; }
            .ud-icon-box svg { width: 28px; height: 28px; }
        }
    `;
    document.head.appendChild(style);

    // ── Build Modal HTML ──
    const root = document.createElement('div');
    root.id = 'ud-root';

    root.innerHTML = `
        <!-- Backdrop -->
        <div id="ud-backdrop"></div>

        <!-- Ambient Orbs -->
        <div style="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1;">
            <div class="ud-orb ud-orb-1"></div>
            <div class="ud-orb ud-orb-2"></div>
            <div class="ud-orb ud-orb-3"></div>
        </div>

        <!-- Glass Modal -->
        <div id="ud-modal" role="dialog" aria-modal="true" aria-labelledby="ud-title">
            <div class="ud-glass-surface">
                <div class="ud-highlight-top"></div>

                <div class="ud-content">
                    <div class="ud-icon-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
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

                <div class="ud-bottom-glow"></div>
            </div>
        </div>
    `;

    document.body.appendChild(root);

    // ── Animation & Logic ──
    const backdrop = document.getElementById('ud-backdrop');
    const modal = document.getElementById('ud-modal');
    const closeBtn = document.getElementById('ud-close-btn');

    // Entrance animation
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            backdrop.style.opacity = '1';
            modal.style.opacity = '1';
            modal.style.transform = 'scale(1) translateY(0)';
        });
    });

    // Prevent body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Close handler — fades out but keeps root in DOM (permanent modal behavior)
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

    // Escape key to close
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && root.style.display !== 'none') {
            closeModal();
        }
    });

    // Expose API for manual control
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
