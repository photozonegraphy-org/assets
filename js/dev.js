/**
 * PhotoZone Graphy — Premium AI Under Development Modal
 * -------------------------------------------------------
 * Dark spatial / AI interface
 * Self-contained: CSS + HTML + JS
 * No external libraries
 * Version: 4.0.0
 */

(function () {
    'use strict';

    /* =========================================================
       CONFIGURATION
    ========================================================= */

    const CONFIG = {
        title: 'Something Extraordinary Is Coming',
        eyebrow: 'PHOTOZONE GRAPHY · DEVELOPMENT',
        message:
            'We are carefully engineering this experience behind the scenes. The next chapter is currently being built.',
        buttonText: 'Understood',
        zIndex: 99999,
        animationDuration: 720,
        particleCount: 42,
        networkCount: 18
    };


    /* =========================================================
       PREVENT DUPLICATE INSTANCE
    ========================================================= */

    if (window.UnderDevModal) {
        try {
            window.UnderDevModal.destroy();
        } catch (_) {}
    }


    /* =========================================================
       STYLE
    ========================================================= */

    const style = document.createElement('style');

    style.textContent = `
        /* =====================================================
           ROOT
        ===================================================== */

        #ud-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};

            display: flex;
            align-items: center;
            justify-content: center;

            overflow: hidden;

            font-family:
                Inter,
                ui-sans-serif,
                -apple-system,
                BlinkMacSystemFont,
                "Segoe UI",
                Roboto,
                Helvetica,
                Arial,
                sans-serif;

            color: #ffffff;

            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;

            isolation: isolate;
        }


        /* =====================================================
           BACKDROP
        ===================================================== */

        #ud-backdrop {
            position: absolute;
            inset: 0;

            background:
                radial-gradient(
                    circle at 50% 45%,
                    rgba(39, 52, 88, 0.28),
                    rgba(2, 4, 10, 0.86) 48%,
                    rgba(0, 0, 0, 0.96) 100%
                );

            backdrop-filter: blur(18px) saturate(120%);
            -webkit-backdrop-filter: blur(18px) saturate(120%);

            opacity: 0;

            transition:
                opacity ${CONFIG.animationDuration}ms
                cubic-bezier(.22,1,.36,1);
        }


        /* =====================================================
           ATMOSPHERIC LIGHT
        ===================================================== */

        .ud-atmosphere {
            position: absolute;
            inset: -20%;

            pointer-events: none;

            background:
                radial-gradient(
                    ellipse at 50% 50%,
                    rgba(91, 108, 255, 0.075) 0%,
                    transparent 30%
                ),
                radial-gradient(
                    ellipse at 20% 20%,
                    rgba(71, 123, 255, 0.05) 0%,
                    transparent 28%
                ),
                radial-gradient(
                    ellipse at 80% 80%,
                    rgba(126, 87, 255, 0.045) 0%,
                    transparent 30%
                );

            animation: ud-atmosphere-breathe 10s ease-in-out infinite;
        }

        @keyframes ud-atmosphere-breathe {
            0%, 100% {
                transform: scale(1);
                opacity: .7;
            }

            50% {
                transform: scale(1.08);
                opacity: 1;
            }
        }


        /* =====================================================
           GRID
        ===================================================== */

        .ud-grid {
            position: absolute;
            inset: -50%;

            pointer-events: none;

            opacity: .17;

            background-image:
                linear-gradient(
                    rgba(120, 140, 255, .055) 1px,
                    transparent 1px
                ),
                linear-gradient(
                    90deg,
                    rgba(120, 140, 255, .055) 1px,
                    transparent 1px
                );

            background-size: 58px 58px;

            transform:
                perspective(700px)
                rotateX(66deg)
                translateY(26%);

            transform-origin: center bottom;

            mask-image:
                radial-gradient(
                    ellipse at center,
                    black 0%,
                    transparent 68%
                );

            -webkit-mask-image:
                radial-gradient(
                    ellipse at center,
                    black 0%,
                    transparent 68%
                );

            animation: ud-grid-drift 18s linear infinite;
        }

        @keyframes ud-grid-drift {
            from {
                background-position: 0 0;
            }

            to {
                background-position: 0 58px;
            }
        }


        /* =====================================================
           CURSOR LIGHT
        ===================================================== */

        #ud-cursor-glow {
            position: absolute;

            width: 480px;
            height: 480px;

            left: 50%;
            top: 50%;

            transform:
                translate(-50%, -50%);

            border-radius: 50%;

            pointer-events: none;

            background:
                radial-gradient(
                    circle,
                    rgba(93, 118, 255, .075) 0%,
                    rgba(93, 118, 255, .035) 24%,
                    transparent 67%
                );

            filter: blur(8px);

            will-change: transform;

            z-index: 1;
        }


        /* =====================================================
           SPATIAL PARTICLES
        ===================================================== */

        #ud-particles {
            position: absolute;
            inset: 0;

            pointer-events: none;

            overflow: hidden;

            z-index: 2;
        }

        .ud-particle {
            position: absolute;

            width: var(--size);
            height: var(--size);

            left: var(--x);
            top: var(--y);

            border-radius: 50%;

            background:
                radial-gradient(
                    circle,
                    rgba(183, 194, 255, .85) 0%,
                    rgba(112, 130, 255, .32) 35%,
                    transparent 75%
                );

            box-shadow:
                0 0 8px rgba(111, 132, 255, .38);

            opacity: var(--opacity);

            will-change: transform;

            animation:
                ud-particle-float
                var(--duration)
                ease-in-out
                var(--delay)
                infinite alternate;
        }

        @keyframes ud-particle-float {
            from {
                transform:
                    translate3d(
                        0,
                        0,
                        0
                    )
                    scale(.75);
            }

            to {
                transform:
                    translate3d(
                        var(--drift-x),
                        var(--drift-y),
                        0
                    )
                    scale(1.25);
            }
        }


        /* =====================================================
           NETWORK NODES
        ===================================================== */

        .ud-network-node {
            position: absolute;

            width: 3px;
            height: 3px;

            left: var(--x);
            top: var(--y);

            border-radius: 50%;

            background: rgba(146, 159, 255, .55);

            box-shadow:
                0 0 10px rgba(108, 127, 255, .65);

            animation:
                ud-node-pulse
                var(--duration)
                ease-in-out
                infinite;
        }

        @keyframes ud-node-pulse {
            0%, 100% {
                opacity: .15;
                transform: scale(.7);
            }

            50% {
                opacity: .9;
                transform: scale(1.5);
            }
        }


        /* =====================================================
           MODAL WRAPPER
        ===================================================== */

        #ud-stage {
            position: relative;

            z-index: 10;

            width: min(94vw, 560px);

            perspective: 1600px;

            opacity: 0;

            transform:
                translateY(40px)
                scale(.91);

            transition:
                opacity ${CONFIG.animationDuration}ms
                    cubic-bezier(.16,1,.3,1),
                transform ${CONFIG.animationDuration}ms
                    cubic-bezier(.16,1,.3,1);
        }


        /* =====================================================
           MODAL
        ===================================================== */

        #ud-modal {
            position: relative;

            width: 100%;

            padding: 48px 46px 42px;

            box-sizing: border-box;

            border-radius: 30px;

            overflow: hidden;

            background:
                linear-gradient(
                    145deg,
                    rgba(21, 25, 38, .94),
                    rgba(8, 11, 19, .96)
                );

            border:
                1px solid rgba(255,255,255,.095);

            box-shadow:
                0 40px 120px rgba(0,0,0,.68),
                0 18px 55px rgba(0,0,0,.42),
                inset 0 1px 0 rgba(255,255,255,.075),
                inset 0 -1px 0 rgba(0,0,0,.5);

            transform-style: preserve-3d;

            will-change: transform;

            transition:
                box-shadow .45s ease;
        }


        #ud-modal::before {
            content: "";

            position: absolute;

            inset: 0;

            pointer-events: none;

            background:
                radial-gradient(
                    circle at 50% -20%,
                    rgba(105, 123, 255, .14),
                    transparent 42%
                );

            z-index: 0;
        }


        #ud-modal::after {
            content: "";

            position: absolute;

            inset: 1px;

            border-radius: 29px;

            pointer-events: none;

            background:
                linear-gradient(
                    125deg,
                    rgba(255,255,255,.045),
                    transparent 24%,
                    transparent 72%,
                    rgba(108,126,255,.035)
                );

            z-index: 0;
        }


        /* =====================================================
           EDGE LIGHT
        ===================================================== */

        .ud-edge-light {
            position: absolute;

            top: -1px;
            left: 12%;
            right: 12%;

            height: 1px;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    rgba(128,148,255,.85),
                    rgba(255,255,255,.8),
                    rgba(128,148,255,.85),
                    transparent
                );

            box-shadow:
                0 0 20px rgba(102,126,255,.35);

            opacity: .7;
        }


        /* =====================================================
           TOP STATUS
        ===================================================== */

        .ud-status {
            position: relative;

            z-index: 5;

            display: inline-flex;

            align-items: center;

            gap: 9px;

            padding: 8px 12px;

            margin-bottom: 28px;

            border-radius: 999px;

            background:
                rgba(255,255,255,.035);

            border:
                1px solid rgba(255,255,255,.075);

            color:
                rgba(208,216,255,.68);

            font-size: 10px;

            font-weight: 700;

            letter-spacing: .15em;

            text-transform: uppercase;

            box-shadow:
                inset 0 1px 0 rgba(255,255,255,.04);
        }


        .ud-status-dot {
            position: relative;

            width: 6px;
            height: 6px;

            border-radius: 50%;

            background: #8ea1ff;

            box-shadow:
                0 0 9px rgba(120,142,255,.9);

            animation:
                ud-status-pulse
                2s ease-in-out
                infinite;
        }

        @keyframes ud-status-pulse {
            0%, 100% {
                opacity: .45;
                box-shadow:
                    0 0 5px rgba(120,142,255,.5);
            }

            50% {
                opacity: 1;
                box-shadow:
                    0 0 15px rgba(120,142,255,1);
            }
        }


        /* =====================================================
           AI CORE
        ===================================================== */

        .ud-core-area {
            position: relative;

            z-index: 5;

            width: 158px;
            height: 158px;

            margin: 0 auto 30px;

            display: flex;

            align-items: center;
            justify-content: center;

            transform-style: preserve-3d;
        }


        .ud-core-halo {
            position: absolute;

            width: 150px;
            height: 150px;

            border-radius: 50%;

            background:
                radial-gradient(
                    circle,
                    rgba(97,119,255,.11),
                    transparent 67%
                );

            filter: blur(3px);

            animation:
                ud-halo-breathe
                4s ease-in-out
                infinite;
        }

        @keyframes ud-halo-breathe {
            0%, 100% {
                transform: scale(.9);
                opacity: .5;
            }

            50% {
                transform: scale(1.16);
                opacity: 1;
            }
        }


        /* =====================================================
           ORBIT RINGS
        ===================================================== */

        .ud-orbit {
            position: absolute;

            border-radius: 50%;

            border:
                1px solid rgba(127,147,255,.17);

            transform-style: preserve-3d;

            pointer-events: none;
        }


        .ud-orbit-1 {
            width: 142px;
            height: 72px;

            transform:
                rotateX(68deg)
                rotateZ(0deg);

            animation:
                ud-orbit-one
                7s linear
                infinite;
        }

        .ud-orbit-2 {
            width: 128px;
            height: 128px;

            border-color:
                rgba(158,137,255,.13);

            transform:
                rotateX(68deg)
                rotateY(14deg);

            animation:
                ud-orbit-two
                10s linear
                infinite;
        }

        .ud-orbit-3 {
            width: 170px;
            height: 170px;

            border-color:
                rgba(111,138,255,.08);

            transform:
                rotateY(68deg)
                rotateZ(15deg);

            animation:
                ud-orbit-three
                13s linear
                infinite reverse;
        }


        @keyframes ud-orbit-one {
            from {
                transform:
                    rotateX(68deg)
                    rotateZ(0deg);
            }

            to {
                transform:
                    rotateX(68deg)
                    rotateZ(360deg);
            }
        }

        @keyframes ud-orbit-two {
            from {
                transform:
                    rotateX(68deg)
                    rotateY(14deg)
                    rotateZ(0deg);
            }

            to {
                transform:
                    rotateX(68deg)
                    rotateY(14deg)
                    rotateZ(360deg);
            }
        }

        @keyframes ud-orbit-three {
            from {
                transform:
                    rotateY(68deg)
                    rotateZ(15deg);
            }

            to {
                transform:
                    rotateY(68deg)
                    rotateZ(375deg);
            }
        }


        /* =====================================================
           ORBITING DOTS
        ===================================================== */

        .ud-orbit-dot {
            position: absolute;

            width: 6px;
            height: 6px;

            top: 50%;
            left: 50%;

            margin: -3px;

            border-radius: 50%;

            background:
                #a9b5ff;

            box-shadow:
                0 0 12px rgba(126,145,255,.9),
                0 0 25px rgba(126,145,255,.35);
        }


        .ud-orbit-dot-a {
            animation:
                ud-dot-orbit-a
                5s linear
                infinite;
        }

        .ud-orbit-dot-b {
            width: 4px;
            height: 4px;

            animation:
                ud-dot-orbit-b
                7s linear
                infinite reverse;
        }


        @keyframes ud-dot-orbit-a {
            from {
                transform:
                    rotate(0deg)
                    translateX(70px)
                    rotate(0deg);
            }

            to {
                transform:
                    rotate(360deg)
                    translateX(70px)
                    rotate(-360deg);
            }
        }

        @keyframes ud-dot-orbit-b {
            from {
                transform:
                    rotate(0deg)
                    translateX(62px)
                    rotate(0deg);
            }

            to {
                transform:
                    rotate(360deg)
                    translateX(62px)
                    rotate(-360deg);
            }
        }


        /* =====================================================
           CENTRAL AI BRAIN
        ===================================================== */

        .ud-brain {
            position: relative;

            width: 76px;
            height: 76px;

            border-radius: 25px;

            display: flex;

            align-items: center;
            justify-content: center;

            background:
                radial-gradient(
                    circle at 35% 25%,
                    rgba(157,171,255,.26),
                    transparent 32%
                ),
                linear-gradient(
                    145deg,
                    rgba(77,95,171,.52),
                    rgba(24,31,63,.8)
                );

            border:
                1px solid rgba(160,174,255,.25);

            box-shadow:
                0 0 0 1px rgba(112,132,255,.05),
                0 0 30px rgba(83,108,255,.16),
                0 16px 40px rgba(0,0,0,.35),
                inset 0 1px 0 rgba(255,255,255,.13);

            transform:
                translateZ(35px);

            animation:
                ud-core-breathe
                3.8s ease-in-out
                infinite;
        }


        @keyframes ud-core-breathe {
            0%, 100% {
                transform:
                    translateZ(35px)
                    scale(.97);
            }

            50% {
                transform:
                    translateZ(35px)
                    scale(1.035);
            }
        }


        .ud-brain::before {
            content: "";

            position: absolute;

            width: 34px;
            height: 34px;

            border-radius: 50%;

            background:
                radial-gradient(
                    circle,
                    rgba(218,224,255,.95) 0%,
                    rgba(129,149,255,.55) 22%,
                    rgba(75,98,220,.1) 65%,
                    transparent 75%
                );

            filter: blur(.2px);

            box-shadow:
                0 0 20px rgba(116,139,255,.65);

            animation:
                ud-brain-light
                2.8s ease-in-out
                infinite;
        }

        @keyframes ud-brain-light {
            0%, 100% {
                opacity: .55;
                transform: scale(.82);
            }

            50% {
                opacity: 1;
                transform: scale(1.12);
            }
        }


        .ud-brain::after {
            content: "";

            position: absolute;

            inset: 9px;

            border-radius: 18px;

            border:
                1px solid rgba(179,190,255,.12);

            box-shadow:
                inset 0 0 18px rgba(99,118,255,.1);
        }


        /* =====================================================
           SCANNING LINE
        ===================================================== */

        .ud-scan {
            position: absolute;

            left: 10%;
            right: 10%;

            height: 1px;

            top: 30%;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    rgba(168,181,255,.7),
                    transparent
                );

            filter:
                drop-shadow(
                    0 0 5px rgba(124,145,255,.75)
                );

            opacity: .6;

            animation:
                ud-scan
                2.7s ease-in-out
                infinite;
        }

        @keyframes ud-scan {
            0%, 100% {
                top: 26%;
                opacity: 0;
            }

            15% {
                opacity: .75;
            }

            50% {
                top: 73%;
                opacity: .8;
            }

            85% {
                opacity: .3;
            }
        }


        /* =====================================================
           EYEBROW
        ===================================================== */

        .ud-eyebrow {
            position: relative;

            z-index: 5;

            margin: 0 0 12px;

            color:
                rgba(153,167,255,.72);

            font-size: 10px;

            font-weight: 800;

            letter-spacing: .2em;

            text-transform: uppercase;
        }


        /* =====================================================
           TITLE
        ===================================================== */

        .ud-title {
            position: relative;

            z-index: 5;

            margin: 0 auto 16px;

            max-width: 470px;

            font-size:
                clamp(30px, 5vw, 39px);

            line-height: 1.04;

            font-weight: 760;

            letter-spacing: -.045em;

            color: #f7f8ff;

            text-wrap: balance;

            text-shadow:
                0 1px 0 rgba(255,255,255,.04),
                0 12px 40px rgba(0,0,0,.35);
        }


        .ud-title-gradient {
            background:
                linear-gradient(
                    110deg,
                    #ffffff 10%,
                    #d9ddff 42%,
                    #9aaaff 72%,
                    #ffffff 100%
                );

            background-size: 220% auto;

            -webkit-background-clip: text;
            background-clip: text;

            color: transparent;

            animation:
                ud-title-shimmer
                7s linear
                infinite;
        }

        @keyframes ud-title-shimmer {
            0% {
                background-position: 0% center;
            }

            100% {
                background-position: 220% center;
            }
        }


        /* =====================================================
           MESSAGE
        ===================================================== */

        .ud-message {
            position: relative;

            z-index: 5;

            max-width: 425px;

            margin:
                0 auto 25px;

            color:
                rgba(203,208,225,.62);

            font-size: 14px;

            line-height: 1.72;

            font-weight: 450;

            letter-spacing: -.005em;
        }


        /* =====================================================
           AI STATUS
        ===================================================== */

        .ud-ai-status {
            position: relative;

            z-index: 5;

            display: flex;

            align-items: center;

            justify-content: center;

            gap: 9px;

            margin-bottom: 28px;

            color:
                rgba(184,193,224,.58);

            font-size: 11px;

            font-weight: 600;

            letter-spacing: .025em;
        }


        .ud-thinking {
            display: inline-flex;

            gap: 4px;

            align-items: center;
        }

        .ud-thinking span {
            width: 4px;
            height: 4px;

            border-radius: 50%;

            background: #8e9eff;

            box-shadow:
                0 0 7px rgba(120,140,255,.7);

            animation:
                ud-thinking
                1.3s ease-in-out
                infinite;
        }

        .ud-thinking span:nth-child(2) {
            animation-delay: .15s;
        }

        .ud-thinking span:nth-child(3) {
            animation-delay: .3s;
        }

        @keyframes ud-thinking {
            0%, 60%, 100% {
                transform: translateY(0);
                opacity: .35;
            }

            30% {
                transform: translateY(-3px);
                opacity: 1;
            }
        }


        /* =====================================================
           DIVIDER
        ===================================================== */

        .ud-divider {
            position: relative;

            z-index: 5;

            width: 100%;
            height: 1px;

            margin-bottom: 25px;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    rgba(255,255,255,.08),
                    rgba(125,143,255,.13),
                    rgba(255,255,255,.08),
                    transparent
                );
        }


        /* =====================================================
           BUTTON
        ===================================================== */

        #ud-close-btn {
            position: relative;

            z-index: 5;

            width: 100%;

            height: 52px;

            border: 1px solid rgba(255,255,255,.11);

            border-radius: 15px;

            background:
                linear-gradient(
                    135deg,
                    rgba(103,123,255,.95),
                    rgba(79,95,208,.95)
                );

            color: #ffffff;

            font-family: inherit;

            font-size: 13px;

            font-weight: 750;

            letter-spacing: .015em;

            cursor: pointer;

            overflow: hidden;

            box-shadow:
                0 12px 28px rgba(60,77,190,.23),
                0 3px 10px rgba(0,0,0,.22),
                inset 0 1px 0 rgba(255,255,255,.18);

            transition:
                transform .35s cubic-bezier(.22,1,.36,1),
                box-shadow .35s ease,
                border-color .35s ease;
        }


        #ud-close-btn::before {
            content: "";

            position: absolute;

            top: 0;
            bottom: 0;

            left: -60%;

            width: 45%;

            background:
                linear-gradient(
                    100deg,
                    transparent,
                    rgba(255,255,255,.2),
                    transparent
                );

            transform: skewX(-20deg);

            transition:
                left .65s cubic-bezier(.22,1,.36,1);
        }


        #ud-close-btn:hover {
            transform:
                translateY(-3px);

            border-color:
                rgba(190,198,255,.25);

            box-shadow:
                0 18px 38px rgba(60,77,190,.32),
                0 6px 15px rgba(0,0,0,.28),
                inset 0 1px 0 rgba(255,255,255,.22);
        }


        #ud-close-btn:hover::before {
            left: 125%;
        }


        #ud-close-btn:active {
            transform:
                translateY(0)
                scale(.985);
        }


        /* =====================================================
           BUTTON CONTENT
        ===================================================== */

        .ud-button-content {
            position: relative;

            z-index: 2;

            display: flex;

            align-items: center;

            justify-content: center;

            gap: 9px;
        }


        .ud-button-arrow {
            display: inline-flex;

            transition:
                transform .35s
                cubic-bezier(.22,1,.36,1);
        }


        #ud-close-btn:hover .ud-button-arrow {
            transform:
                translateX(4px);
        }


        /* =====================================================
           BOTTOM TECHNICAL LABEL
        ===================================================== */

        .ud-footer {
            position: relative;

            z-index: 5;

            display: flex;

            align-items: center;

            justify-content: space-between;

            margin-top: 17px;

            color:
                rgba(144,151,177,.38);

            font-size: 9px;

            font-weight: 700;

            letter-spacing: .11em;

            text-transform: uppercase;
        }


        .ud-footer span {
            display: inline-flex;

            align-items: center;

            gap: 5px;
        }


        .ud-footer-line {
            width: 4px;
            height: 4px;

            border-radius: 50%;

            background:
                rgba(130,145,255,.5);
        }


        /* =====================================================
           MODAL HOVER GLOW
        ===================================================== */

        #ud-modal.ud-hovering {
            box-shadow:
                0 45px 140px rgba(0,0,0,.72),
                0 20px 65px rgba(0,0,0,.44),
                0 0 70px rgba(76,96,205,.07),
                inset 0 1px 0 rgba(255,255,255,.08),
                inset 0 -1px 0 rgba(0,0,0,.5);
        }


        /* =====================================================
           RESPONSIVE
        ===================================================== */

        @media (max-width: 600px) {
            #ud-stage {
                width: calc(100vw - 28px);
            }

            #ud-modal {
                padding:
                    38px
                    25px
                    28px;

                border-radius: 25px;
            }

            #ud-modal::after {
                border-radius: 24px;
            }

            .ud-core-area {
                width: 140px;
                height: 140px;
            }

            .ud-orbit-1 {
                width: 128px;
                height: 65px;
            }

            .ud-orbit-2 {
                width: 116px;
                height: 116px;
            }

            .ud-orbit-3 {
                width: 150px;
                height: 150px;
            }

            .ud-title {
                font-size: 30px;
            }

            .ud-message {
                font-size: 13.5px;
            }

            .ud-footer {
                font-size: 8px;
            }
        }


        @media (max-width: 380px) {
            #ud-modal {
                padding:
                    32px
                    20px
                    23px;
            }

            .ud-status {
                font-size: 8px;
            }

            .ud-title {
                font-size: 27px;
            }

            .ud-core-area {
                transform: scale(.9);
                margin-bottom: 20px;
            }
        }


        /* =====================================================
           REDUCED MOTION
        ===================================================== */

        @media (prefers-reduced-motion: reduce) {
            *,
            *::before,
            *::after {
                animation-duration: .001ms !important;
                animation-iteration-count: 1 !important;
                scroll-behavior: auto !important;
                transition-duration: .001ms !important;
            }

            #ud-modal,
            #ud-stage {
                transform: none !important;
            }
        }
    `;

    document.head.appendChild(style);


    /* =========================================================
       BUILD ROOT
    ========================================================= */

    const root = document.createElement('div');

    root.id = 'ud-root';

    root.innerHTML = `
        <div id="ud-backdrop"></div>

        <div class="ud-atmosphere"></div>

        <div class="ud-grid"></div>

        <div id="ud-cursor-glow"></div>

        <div id="ud-particles"></div>

        <div id="ud-network"></div>

        <div id="ud-stage">

            <div id="ud-modal">

                <div class="ud-edge-light"></div>

                <div class="ud-status">
                    <span class="ud-status-dot"></span>
                    <span>${CONFIG.eyebrow}</span>
                </div>


                <div class="ud-core-area">

                    <div class="ud-core-halo"></div>

                    <div class="ud-orbit ud-orbit-1"></div>
                    <div class="ud-orbit ud-orbit-2"></div>
                    <div class="ud-orbit ud-orbit-3"></div>

                    <span class="ud-orbit-dot ud-orbit-dot-a"></span>
                    <span class="ud-orbit-dot ud-orbit-dot-b"></span>

                    <div class="ud-brain">
                        <div class="ud-scan"></div>
                    </div>

                </div>


                <div class="ud-eyebrow">
                    The next experience is taking shape
                </div>


                <h2
                    id="ud-title"
                    class="ud-title"
                >
                    <span class="ud-title-gradient">
                        ${CONFIG.title}
                    </span>
                </h2>


                <p class="ud-message">
                    ${CONFIG.message}
                </p>


                <div class="ud-ai-status">
                    <span>AI systems are thinking</span>

                    <span class="ud-thinking">
                        <span></span>
                        <span></span>
                        <span></span>
                    </span>
                </div>


                <div class="ud-divider"></div>


                <button
                    id="ud-close-btn"
                    type="button"
                    aria-label="${CONFIG.buttonText}"
                >
                    <span class="ud-button-content">
                        <span>${CONFIG.buttonText}</span>

                        <span class="ud-button-arrow">
                            <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M5 12h14"/>
                                <path d="m13 6 6 6-6 6"/>
                            </svg>
                        </span>
                    </span>
                </button>


                <div class="ud-footer">

                    <span>
                        <span class="ud-footer-line"></span>
                        SYSTEM STATUS: ACTIVE
                    </span>

                    <span>
                        PHOTOZONE GRAPHY
                    </span>

                </div>

            </div>

        </div>
    `;

    document.body.appendChild(root);


    /* =========================================================
       ELEMENTS
    ========================================================= */

    const backdrop =
        root.querySelector('#ud-backdrop');

    const stage =
        root.querySelector('#ud-stage');

    const modal =
        root.querySelector('#ud-modal');

    const closeBtn =
        root.querySelector('#ud-close-btn');

    const particleContainer =
        root.querySelector('#ud-particles');

    const networkContainer =
        root.querySelector('#ud-network');

    const cursorGlow =
        root.querySelector('#ud-cursor-glow');


    /* =========================================================
       GENERATE PARTICLES
    ========================================================= */

    const particles = [];

    for (
        let i = 0;
        i < CONFIG.particleCount;
        i++
    ) {
        const particle =
            document.createElement('div');

        particle.className =
            'ud-particle';

        const size =
            Math.random() * 3 + 1;

        const x =
            Math.random() * 100;

        const y =
            Math.random() * 100;

        const driftX =
            (Math.random() - .5) * 100;

        const driftY =
            (Math.random() - .5) * 100;

        const duration =
            Math.random() * 8 + 7;

        const delay =
            Math.random() * -10;

        const opacity =
            Math.random() * .45 + .15;

        particle.style.setProperty(
            '--size',
            `${size}px`
        );

        particle.style.setProperty(
            '--x',
            `${x}%`
        );

        particle.style.setProperty(
            '--y',
            `${y}%`
        );

        particle.style.setProperty(
            '--drift-x',
            `${driftX}px`
        );

        particle.style.setProperty(
            '--drift-y',
            `${driftY}px`
        );

        particle.style.setProperty(
            '--duration',
            `${duration}s`
        );

        particle.style.setProperty(
            '--delay',
            `${delay}s`
        );

        particle.style.setProperty(
            '--opacity',
            opacity
        );

        particleContainer.appendChild(particle);

        particles.push(particle);
    }


    /* =========================================================
       GENERATE NETWORK NODES
    ========================================================= */

    for (
        let i = 0;
        i < CONFIG.networkCount;
        i++
    ) {
        const node =
            document.createElement('div');

        node.className =
            'ud-network-node';

        node.style.setProperty(
            '--x',
            `${Math.random() * 100}%`
        );

        node.style.setProperty(
            '--y',
            `${Math.random() * 100}%`
        );

        node.style.setProperty(
            '--duration',
            `${Math.random() * 3 + 2}s`
        );

        networkContainer.appendChild(node);
    }


    /* =========================================================
       ENTRANCE
    ========================================================= */

    let isOpen = true;

    let closeTimer = null;

    requestAnimationFrame(() => {

        requestAnimationFrame(() => {

            backdrop.style.opacity = '1';

            stage.style.opacity = '1';

            stage.style.transform =
                'translateY(0) scale(1)';

        });

    });


    /* =========================================================
       BODY SCROLL LOCK
    ========================================================= */

    const originalOverflow =
        document.body.style.overflow;

    document.body.style.overflow =
        'hidden';


    /* =========================================================
       MOUSE / SPATIAL SYSTEM
    ========================================================= */

    let mouseX = 0;
    let mouseY = 0;

    let smoothX = 0;
    let smoothY = 0;

    let rafId = null;

    let lastTime = 0;

    const prefersReducedMotion =
        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;


    function onPointerMove(e) {

        const width =
            window.innerWidth;

        const height =
            window.innerHeight;

        mouseX =
            (e.clientX - width / 2)
            / (width / 2);

        mouseY =
            (e.clientY - height / 2)
            / (height / 2);

    }


    function animateSpatial(time) {

        if (!isOpen) {
            rafId =
                requestAnimationFrame(
                    animateSpatial
                );

            return;
        }

        const delta =
            Math.min(
                32,
                time - lastTime
            );

        lastTime = time;

        const smoothing =
            1 -
            Math.pow(
                0.001,
                delta / 16
            );

        smoothX +=
            (mouseX - smoothX)
            * smoothing;

        smoothY +=
            (mouseY - smoothY)
            * smoothing;


        if (!prefersReducedMotion) {

            /* -------------------------
               MODAL 3D TILT
            ------------------------- */

            const rotateX =
                smoothY * -3.2;

            const rotateY =
                smoothX * 4.2;

            modal.style.transform =
                `
                rotateX(${rotateX}deg)
                rotateY(${rotateY}deg)
                translateZ(0)
                `;


            /* -------------------------
               CURSOR LIGHT
            ------------------------- */

            const gx =
                (smoothX * 38);

            const gy =
                (smoothY * 38);

            cursorGlow.style.transform =
                `
                translate(
                    calc(-50% + ${gx}px),
                    calc(-50% + ${gy}px)
                )
                `;


            /* -------------------------
               PARTICLE PARALLAX
            ------------------------- */

            particles.forEach(
                (particle, index) => {

                    const depth =
                        4 +
                        (index % 7) * 3;

                    const px =
                        smoothX * depth;

                    const py =
                        smoothY * depth;

                    particle.style.translate =
                        `${px}px ${py}px`;

                }
            );

        }

        rafId =
            requestAnimationFrame(
                animateSpatial
            );
    }


    if (!prefersReducedMotion) {

        document.addEventListener(
            'pointermove',
            onPointerMove,
            {
                passive: true
            }
        );

        rafId =
            requestAnimationFrame(
                animateSpatial
            );
    }


    /* =========================================================
       MODAL HOVER STATE
    ========================================================= */

    modal.addEventListener(
        'mouseenter',
        () => {
            modal.classList.add(
                'ud-hovering'
            );
        }
    );

    modal.addEventListener(
        'mouseleave',
        () => {
            modal.classList.remove(
                'ud-hovering'
            );
        }
    );


    /* =========================================================
       MAGNETIC BUTTON
    ========================================================= */

    let buttonX = 0;
    let buttonY = 0;

    function moveButton(e) {

        if (prefersReducedMotion)
            return;

        const rect =
            closeBtn.getBoundingClientRect();

        const x =
            e.clientX -
            rect.left -
            rect.width / 2;

        const y =
            e.clientY -
            rect.top -
            rect.height / 2;

        buttonX =
            Math.max(
                -1,
                Math.min(
                    1,
                    x / (rect.width / 2)
                )
            );

        buttonY =
            Math.max(
                -1,
                Math.min(
                    1,
                    y / (rect.height / 2)
                )
            );

        closeBtn.style.transform =
            `
            translate(
                ${buttonX * 4}px,
                ${buttonY * 3}px
            )
            `;
    }


    function resetButton() {

        closeBtn.style.transform =
            '';
    }


    closeBtn.addEventListener(
        'pointermove',
        moveButton,
        {
            passive: true
        }
    );

    closeBtn.addEventListener(
        'pointerleave',
        resetButton
    );


    /* =========================================================
       CLOSE
    ========================================================= */

    function closeModal() {

        if (!isOpen)
            return;

        isOpen = false;

        backdrop.style.opacity = '0';

        stage.style.opacity = '0';

        stage.style.transform =
            'translateY(28px) scale(.94)';


        clearTimeout(closeTimer);

        closeTimer =
            setTimeout(() => {

                root.style.display =
                    'none';

                document.body.style.overflow =
                    originalOverflow || '';

            }, CONFIG.animationDuration);

    }


    /* =========================================================
       BACKDROP
    ========================================================= */

    backdrop.addEventListener(
        'click',
        closeModal
    );


    /* =========================================================
       BUTTON
    ========================================================= */

    closeBtn.addEventListener(
        'click',
        closeModal
    );


    /* =========================================================
       ESCAPE
    ========================================================= */

    function onKeyDown(e) {

        if (
            e.key === 'Escape' &&
            isOpen
        ) {
            closeModal();
        }

    }

    document.addEventListener(
        'keydown',
        onKeyDown
    );


    /* =========================================================
       PUBLIC API
    ========================================================= */

    window.UnderDevModal = {

        open: function () {

            clearTimeout(closeTimer);

            isOpen = true;

            root.style.display =
                'flex';

            document.body.style.overflow =
                'hidden';

            requestAnimationFrame(() => {

                backdrop.style.opacity =
                    '1';

                stage.style.opacity =
                    '1';

                stage.style.transform =
                    'translateY(0) scale(1)';

            });

        },


        close: closeModal,


        destroy: function () {

            isOpen = false;

            clearTimeout(closeTimer);

            if (rafId) {
                cancelAnimationFrame(
                    rafId
                );
            }

            document.removeEventListener(
                'pointermove',
                onPointerMove
            );

            document.removeEventListener(
                'keydown',
                onKeyDown
            );

            root.remove();

            style.remove();

            document.body.style.overflow =
                originalOverflow || '';

            delete window.UnderDevModal;
        }

    };

})();
