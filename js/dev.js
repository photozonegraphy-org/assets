/**
 * PhotoZone Graphy — Under Development Modal
 * Premium dark glass design
 * Permanent modal — cannot be dismissed by the user
 * Self-contained: CSS + HTML + JS in one file
 * Version: 3.0.0
 */

(function () {

    'use strict';

    // ── Configuration ─────────────────────────────────────────────

    const CONFIG = {
        title: 'Page Under Development',

        message:
            'This page is currently under development. We are working to build and refine this experience for PhotoZone Graphy. Please check back soon for updates.',

        buttonText: 'Contact Us',

        contactUrl: '/contact',

        zIndex: 99999,

        animationDuration: 650
    };


    // ── Inject Styles ─────────────────────────────────────────────

    const style = document.createElement('style');

    style.textContent = `

        /* =========================================================
           KEYFRAMES
        ========================================================= */

        @keyframes ud-modal-enter {
            0% {
                opacity: 0;
                transform: translateY(24px) scale(0.97);
            }

            100% {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }

        @keyframes ud-glow-pulse {
            0%, 100% {
                opacity: 0.35;
                transform: scale(1);
            }

            50% {
                opacity: 0.65;
                transform: scale(1.08);
            }
        }

        @keyframes ud-orbit {
            from {
                transform: rotate(0deg) translateX(18px) rotate(0deg);
            }

            to {
                transform: rotate(360deg) translateX(18px) rotate(-360deg);
            }
        }

        @keyframes ud-breathe {
            0%, 100% {
                transform: scale(1);
                opacity: 0.55;
            }

            50% {
                transform: scale(1.08);
                opacity: 0.9;
            }
        }

        @keyframes ud-shimmer {
            0% {
                transform: translateX(-120%);
            }

            100% {
                transform: translateX(120%);
            }
        }

        @keyframes ud-dot-pulse {
            0%, 100% {
                opacity: 0.3;
                transform: scale(0.75);
            }

            50% {
                opacity: 1;
                transform: scale(1);
            }
        }


        /* =========================================================
           ROOT
        ========================================================= */

        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};

            display: flex;
            align-items: center;
            justify-content: center;

            width: 100%;
            height: 100%;

            overflow: hidden;

            font-family:
                Inter,
                ui-sans-serif,
                system-ui,
                -apple-system,
                BlinkMacSystemFont,
                "Segoe UI",
                Roboto,
                Helvetica,
                Arial,
                sans-serif;

            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;

            isolation: isolate;
        }


        /* =========================================================
           BACKDROP
        ========================================================= */

        #ud-backdrop {
            position: absolute;
            inset: -30px;

            background:
                radial-gradient(
                    circle at 50% 45%,
                    rgba(40, 40, 55, 0.30) 0%,
                    rgba(7, 7, 12, 0.78) 55%,
                    rgba(2, 2, 5, 0.94) 100%
                );

            backdrop-filter:
                blur(24px)
                saturate(70%)
                brightness(0.55);

            -webkit-backdrop-filter:
                blur(24px)
                saturate(70%)
                brightness(0.55);

            opacity: 0;

            transition:
                opacity ${CONFIG.animationDuration}ms ease;

            pointer-events: all;
        }


        /* Additional darkness layer */

        #ud-backdrop::after {
            content: "";

            position: absolute;
            inset: 0;

            background:
                rgba(0, 0, 0, 0.32);

            pointer-events: none;
        }


        /* =========================================================
           SPATIAL BACKGROUND
        ========================================================= */

        #ud-particles {
            position: absolute;
            inset: 0;

            overflow: hidden;

            pointer-events: none;

            z-index: 1;

            opacity: 0;
            transition: opacity 1s ease;
        }


        .ud-particle {
            position: absolute;

            border-radius: 50%;

            pointer-events: none;

            will-change: transform;

            filter: blur(2px);
        }


        .ud-particle-1 {
            width: 280px;
            height: 280px;

            left: -100px;
            top: 8%;

            background:
                radial-gradient(
                    circle,
                    rgba(99, 102, 241, 0.16) 0%,
                    rgba(99, 102, 241, 0.04) 35%,
                    transparent 72%
                );

            animation: ud-glow-pulse 8s ease-in-out infinite;
        }


        .ud-particle-2 {
            width: 260px;
            height: 260px;

            right: -90px;
            bottom: 5%;

            background:
                radial-gradient(
                    circle,
                    rgba(139, 92, 246, 0.14) 0%,
                    rgba(139, 92, 246, 0.03) 40%,
                    transparent 72%
                );

            animation:
                ud-glow-pulse 10s ease-in-out infinite 1s;
        }


        .ud-particle-3 {
            width: 220px;
            height: 220px;

            right: 15%;
            top: 12%;

            background:
                radial-gradient(
                    circle,
                    rgba(56, 189, 248, 0.10) 0%,
                    transparent 72%
                );

            animation:
                ud-glow-pulse 11s ease-in-out infinite 2s;
        }


        .ud-particle-4 {
            width: 190px;
            height: 190px;

            left: 16%;
            bottom: 8%;

            background:
                radial-gradient(
                    circle,
                    rgba(168, 85, 247, 0.09) 0%,
                    transparent 72%
                );

            animation:
                ud-glow-pulse 9s ease-in-out infinite 0.5s;
        }


        /* =========================================================
           SMALL FLOATING LIGHTS
        ========================================================= */

        .ud-particle::before,
        .ud-particle::after {
            content: "";

            position: absolute;

            width: 3px;
            height: 3px;

            border-radius: 50%;

            background: rgba(255, 255, 255, 0.5);

            box-shadow:
                0 0 12px rgba(255, 255, 255, 0.35);
        }

        .ud-particle::before {
            left: 30%;
            top: 35%;
        }

        .ud-particle::after {
            right: 20%;
            bottom: 25%;
        }


        /* =========================================================
           MODAL
        ========================================================= */

        #ud-modal {
            position: relative;

            z-index: 3;

            width: min(90vw, 470px);

            max-height: calc(100vh - 40px);

            box-sizing: border-box;

            padding:
                clamp(34px, 6vw, 52px)
                clamp(24px, 6vw, 46px)
                clamp(30px, 5vw, 42px);

            text-align: center;

            color: #ffffff;

            background:
                linear-gradient(
                    145deg,
                    rgba(28, 28, 36, 0.94),
                    rgba(12, 12, 17, 0.97)
                );

            border:
                1px solid rgba(255, 255, 255, 0.09);

            border-radius:
                clamp(20px, 4vw, 28px);

            box-shadow:
                0 40px 100px rgba(0, 0, 0, 0.65),
                0 15px 45px rgba(0, 0, 0, 0.45),
                inset 0 1px 0 rgba(255, 255, 255, 0.06);

            overflow: hidden;

            opacity: 0;

            transform:
                translateY(24px)
                scale(0.97);

            transition:
                opacity ${CONFIG.animationDuration}ms ease,
                transform ${CONFIG.animationDuration}ms cubic-bezier(0.22, 1, 0.36, 1);
        }


        /* Very subtle inner border */

        #ud-modal::before {
            content: "";

            position: absolute;
            inset: 1px;

            border:
                1px solid rgba(255, 255, 255, 0.025);

            border-radius: inherit;

            pointer-events: none;
        }


        /* =========================================================
           TOP GLOW
        ========================================================= */

        .ud-top-glow {
            position: absolute;

            top: -120px;
            left: 50%;

            width: 300px;
            height: 220px;

            transform: translateX(-50%);

            background:
                radial-gradient(
                    ellipse,
                    rgba(99, 102, 241, 0.20) 0%,
                    rgba(99, 102, 241, 0.06) 40%,
                    transparent 72%
                );

            filter: blur(8px);

            pointer-events: none;

            animation:
                ud-glow-pulse 6s ease-in-out infinite;
        }


        /* =========================================================
           ICON
        ========================================================= */

        .ud-icon-wrap {
            position: relative;

            width: 64px;
            height: 64px;

            margin:
                0 auto 24px;

            display: flex;
            align-items: center;
            justify-content: center;

            border-radius: 20px;

            background:
                linear-gradient(
                    145deg,
                    rgba(99, 102, 241, 0.16),
                    rgba(139, 92, 246, 0.07)
                );

            border:
                1px solid rgba(129, 140, 248, 0.18);

            box-shadow:
                0 10px 35px rgba(79, 70, 229, 0.12),
                inset 0 1px 0 rgba(255, 255, 255, 0.06);

            animation:
                ud-breathe 4s ease-in-out infinite;
        }


        .ud-icon-wrap::before {
            content: "";

            position: absolute;

            inset: -7px;

            border-radius: 25px;

            border:
                1px solid rgba(129, 140, 248, 0.12);

            animation:
                ud-breathe 4s ease-in-out infinite 0.5s;
        }


        .ud-icon-wrap svg {
            width: 29px;
            height: 29px;

            color: #a5b4fc;

            filter:
                drop-shadow(0 0 10px rgba(129, 140, 248, 0.35));
        }


        /* =========================================================
           TITLE
        ========================================================= */

        .ud-title {
            position: relative;

            margin:
                0 0 13px;

            color: #f8fafc;

            font-size:
                clamp(1.35rem, 4vw, 1.65rem);

            font-weight: 700;

            line-height: 1.2;

            letter-spacing: -0.025em;
        }


        /* =========================================================
           MESSAGE
        ========================================================= */

        .ud-message {
            position: relative;

            max-width: 370px;

            margin:
                0 auto 25px;

            color: rgba(226, 232, 240, 0.68);

            font-size:
                clamp(0.88rem, 2.5vw, 0.96rem);

            line-height: 1.7;

            font-weight: 400;

            letter-spacing: 0.005em;
        }


        /* =========================================================
           STATUS INDICATOR
        ========================================================= */

        .ud-status {
            display: flex;

            align-items: center;
            justify-content: center;

            gap: 7px;

            margin:
                0 0 28px;

            color: rgba(148, 163, 184, 0.65);

            font-size: 0.74rem;

            font-weight: 600;

            letter-spacing: 0.09em;

            text-transform: uppercase;
        }


        .ud-status-dot {
            width: 6px;
            height: 6px;

            border-radius: 50%;

            background: #818cf8;

            box-shadow:
                0 0 12px rgba(129, 140, 248, 0.7);

            animation:
                ud-dot-pulse 1.8s ease-in-out infinite;
        }


        /* =========================================================
           CONTACT BUTTON
        ========================================================= */

        #ud-contact-btn {
            position: relative;

            display: inline-flex;

            align-items: center;
            justify-content: center;

            gap: 9px;

            width: 100%;

            min-height: 48px;

            padding:
                13px 20px;

            box-sizing: border-box;

            border: 1px solid rgba(129, 140, 248, 0.25);

            border-radius: 13px;

            background:
                linear-gradient(
                    135deg,
                    #6366f1,
                    #7c3aed
                );

            color: #ffffff;

            font-family: inherit;

            font-size: 0.92rem;

            font-weight: 650;

            letter-spacing: 0.01em;

            cursor: pointer;

            overflow: hidden;

            box-shadow:
                0 10px 30px rgba(79, 70, 229, 0.25),
                inset 0 1px 0 rgba(255, 255, 255, 0.16);

            transition:
                transform 0.25s ease,
                box-shadow 0.25s ease,
                filter 0.25s ease;
        }


        #ud-contact-btn::before {
            content: "";

            position: absolute;

            top: 0;
            left: -120%;

            width: 70%;
            height: 100%;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    rgba(255, 255, 255, 0.14),
                    transparent
                );

            transform: skewX(-18deg);

            transition: none;
        }


        #ud-contact-btn:hover {
            transform: translateY(-2px);

            filter: brightness(1.08);

            box-shadow:
                0 15px 38px rgba(79, 70, 229, 0.34),
                inset 0 1px 0 rgba(255, 255, 255, 0.18);
        }


        #ud-contact-btn:hover::before {
            animation:
                ud-shimmer 0.8s ease;
        }


        #ud-contact-btn:active {
            transform: translateY(0) scale(0.985);
        }


        #ud-contact-btn:focus-visible {
            outline: 2px solid rgba(165, 180, 252, 0.8);

            outline-offset: 3px;
        }


        .ud-button-icon {
            width: 17px;
            height: 17px;

            flex-shrink: 0;
        }


        /* =========================================================
           RESPONSIVE — SMALL WIDTH
        ========================================================= */

        @media (max-width: 480px) {

            #ud-modal {
                width: calc(100vw - 28px);

                padding:
                    34px 23px 28px;

                border-radius: 21px;
            }


            .ud-icon-wrap {
                width: 56px;
                height: 56px;

                margin-bottom: 21px;

                border-radius: 17px;
            }


            .ud-icon-wrap svg {
                width: 25px;
                height: 25px;
            }


            .ud-title {
                font-size: 1.3rem;
            }


            .ud-message {
                font-size: 0.87rem;

                line-height: 1.65;

                margin-bottom: 22px;
            }


            .ud-status {
                margin-bottom: 24px;

                font-size: 0.68rem;
            }


            #ud-contact-btn {
                min-height: 46px;

                font-size: 0.88rem;
            }
        }


        /* =========================================================
           VERY NARROW DEVICES
        ========================================================= */

        @media (max-width: 340px) {

            #ud-modal {
                width: calc(100vw - 20px);

                padding:
                    28px 18px 23px;
            }


            .ud-icon-wrap {
                width: 50px;
                height: 50px;

                margin-bottom: 18px;
            }


            .ud-icon-wrap svg {
                width: 22px;
                height: 22px;
            }


            .ud-title {
                font-size: 1.18rem;
            }


            .ud-message {
                font-size: 0.82rem;
            }
        }


        /* =========================================================
           SHORT SCREENS
        ========================================================= */

        @media (max-height: 600px) {

            #ud-modal {
                padding-top: 26px;
                padding-bottom: 24px;
            }


            .ud-icon-wrap {
                width: 48px;
                height: 48px;

                margin-bottom: 17px;
            }


            .ud-icon-wrap svg {
                width: 22px;
                height: 22px;
            }


            .ud-title {
                margin-bottom: 9px;
            }


            .ud-message {
                margin-bottom: 17px;

                line-height: 1.55;
            }


            .ud-status {
                margin-bottom: 19px;
            }
        }


        /* =========================================================
           REDUCED MOTION
        ========================================================= */

        @media (prefers-reduced-motion: reduce) {

            *,
            *::before,
            *::after {
                animation-duration: 0.01ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: 0.01ms !important;
            }
        }

    `;

    document.head.appendChild(style);


    // ── Build Modal HTML ──────────────────────────────────────────

    const root = document.createElement('div');

    root.id = 'ud-root';

    root.innerHTML = `

        <div id="ud-backdrop" aria-hidden="true"></div>


        <div id="ud-particles" aria-hidden="true">

            <div class="ud-particle ud-particle-1"></div>
            <div class="ud-particle ud-particle-2"></div>
            <div class="ud-particle ud-particle-3"></div>
            <div class="ud-particle ud-particle-4"></div>

        </div>


        <section
            id="ud-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ud-title"
            aria-describedby="ud-message"
        >

            <div class="ud-top-glow"></div>


            <div class="ud-icon-wrap">

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >

                    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                    <path d="M2 17l10 5 10-5"/>
                    <path d="M2 12l10 5 10-5"/>

                </svg>

            </div>


            <h2
                id="ud-title"
                class="ud-title"
            >
                ${CONFIG.title}
            </h2>


            <p
                id="ud-message"
                class="ud-message"
            >
                ${CONFIG.message}
            </p>


            <div
                class="ud-status"
                aria-label="Development in progress"
            >

                <span class="ud-status-dot"></span>

                <span>Development in progress</span>

            </div>


            <button
                id="ud-contact-btn"
                type="button"
                aria-label="Contact PhotoZone Graphy"
            >

                <span>${CONFIG.buttonText}</span>

                <svg
                    class="ud-button-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >

                    <path d="M22 2L11 13"/>
                    <path d="M22 2l-7 20-4-9-9-4 20-7z"/>

                </svg>

            </button>

        </section>

    `;


    document.body.appendChild(root);


    // ── Elements ──────────────────────────────────────────────────

    const backdrop =
        document.getElementById('ud-backdrop');

    const modal =
        document.getElementById('ud-modal');

    const particles =
        document.querySelectorAll('.ud-particle');

    const contactButton =
        document.getElementById('ud-contact-btn');


    // ── Entrance Animation ────────────────────────────────────────

    requestAnimationFrame(() => {

        requestAnimationFrame(() => {

            backdrop.style.opacity = '1';

            modal.style.opacity = '1';

            modal.style.transform =
                'translateY(0) scale(1)';

            document
                .getElementById('ud-particles')
                .style.opacity = '1';

        });

    });


    // ── Prevent Body Interaction ─────────────────────────────────

    const originalOverflow =
        document.body.style.overflow;

    const originalTouchAction =
        document.body.style.touchAction;

    document.body.style.overflow = 'hidden';

    document.body.style.touchAction = 'none';


    // ── Prevent Background Interaction ────────────────────────────

    // The modal is intentionally permanent.
    //
    // No backdrop click handler.
    // No Escape handler.
    // No close button.
    //
    // The user can only navigate using Contact Us.


    // ── Mouse Parallax ────────────────────────────────────────────

    let mouseX = 0;
    let mouseY = 0;

    let currentX = 0;
    let currentY = 0;


    document.addEventListener(
        'mousemove',
        function (event) {

            const cx =
                window.innerWidth / 2;

            const cy =
                window.innerHeight / 2;


            mouseX =
                (event.clientX - cx) / cx;

            mouseY =
                (event.clientY - cy) / cy;

        },
        { passive: true }
    );


    function animateParticles() {

        currentX +=
            (mouseX - currentX) * 0.055;

        currentY +=
            (mouseY - currentY) * 0.055;


        particles.forEach((particle, index) => {

            const depth =
                (index + 1) * 10;


            const x =
                currentX * depth;

            const y =
                currentY * depth;


            particle.style.transform =
                `translate3d(${x}px, ${y}px, 0)`;

        });


        requestAnimationFrame(
            animateParticles
        );

    }


    animateParticles();


    // ── Contact Us ─────────────────────────────────────────────────

    contactButton.addEventListener(
        'click',
        function () {

            window.location.href =
                CONFIG.contactUrl;

        }
    );


    // ── Public API ────────────────────────────────────────────────
    //
    // Intentionally no close() method.
    // Intentionally no destroy() method.
    //
    // The modal is permanent by design.

    window.UnderDevModal = {

        open: function () {

            root.style.display = 'flex';

            requestAnimationFrame(() => {

                backdrop.style.opacity = '1';

                modal.style.opacity = '1';

                modal.style.transform =
                    'translateY(0) scale(1)';

                document
                    .getElementById('ud-particles')
                    .style.opacity = '1';

            });


            document.body.style.overflow = 'hidden';

            document.body.style.touchAction = 'none';

        }

    };


})();
