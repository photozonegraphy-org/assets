/**
 * PhotoZone Graphy — AI Under Development Modal
 * Premium dark spatial interface with an animated AI core
 * Self-contained: CSS + HTML + JS in one file
 * Version: 3.0.0
 */

(function () {
    'use strict';

    const CONFIG = {
        title: 'Something extraordinary is being built.',
        eyebrow: 'PHOTOZONE GRAPHY // AI CORE',
        message: 'This experience is still under development. The system is learning, evolving, and preparing something worth the wait.',
        buttonText: 'Enter when ready',
        zIndex: 99999,
        animationDuration: 700
    };

    // Prevent duplicate injection.
    if (document.getElementById('pz-ai-modal-root')) return;

    const style = document.createElement('style');

    style.textContent = `
        :root {
            --pz-cyan: #63e6ff;
            --pz-blue: #5b8cff;
            --pz-violet: #9b7cff;
            --pz-ink: #05070d;
            --pz-panel: rgba(8, 11, 20, .72);
            --pz-line: rgba(255,255,255,.10);
            --pz-text: #f7f9ff;
            --pz-muted: rgba(222,229,247,.66);
            --pz-mouse-x: 0;
            --pz-mouse-y: 0;
            --pz-tilt-x: 0deg;
            --pz-tilt-y: 0deg;
        }

        @keyframes pz-fade-in {
            from {
                opacity: 0;
            }
            to {
                opacity: 1;
            }
        }

        @keyframes pz-modal-in {
            0% {
                opacity: 0;
                transform:
                    perspective(1400px)
                    translateY(32px)
                    scale(.94)
                    rotateX(3deg);
            }

            60% {
                opacity: 1;
                transform:
                    perspective(1400px)
                    translateY(-4px)
                    scale(1.008)
                    rotateX(0);
            }

            100% {
                opacity: 1;
                transform:
                    perspective(1400px)
                    translateY(0)
                    scale(1)
                    rotateX(0);
            }
        }

        @keyframes pz-modal-out {
            from {
                opacity: 1;
                transform:
                    perspective(1400px)
                    translateY(0)
                    scale(1)
                    rotateX(0);
            }

            to {
                opacity: 0;
                transform:
                    perspective(1400px)
                    translateY(24px)
                    scale(.96)
                    rotateX(-2deg);
            }
        }

        @keyframes pz-breathe {
            0%, 100% {
                transform: scale(.96);
                filter: brightness(.90);
            }

            50% {
                transform: scale(1.045);
                filter: brightness(1.22);
            }
        }

        @keyframes pz-orbit {
            from {
                transform: rotate(0deg);
            }

            to {
                transform: rotate(360deg);
            }
        }

        @keyframes pz-orbit-reverse {
            from {
                transform: rotate(360deg);
            }

            to {
                transform: rotate(0deg);
            }
        }

        @keyframes pz-pulse {
            0% {
                transform: scale(.72);
                opacity: .75;
            }

            70%, 100% {
                transform: scale(1.5);
                opacity: 0;
            }
        }

        @keyframes pz-shimmer {
            0% {
                transform: translateX(-120%);
                opacity: 0;
            }

            15% {
                opacity: .8;
            }

            55% {
                opacity: 0;
            }

            100% {
                transform: translateX(260%);
                opacity: 0;
            }
        }

        @keyframes pz-scan {
            0% {
                transform: translateY(-120%);
                opacity: 0;
            }

            20% {
                opacity: .26;
            }

            55% {
                opacity: .04;
            }

            100% {
                transform: translateY(420%);
                opacity: 0;
            }
        }

        @keyframes pz-dots {
            0%, 70%, 100% {
                opacity: .22;
                transform: translateY(0) scale(.8);
            }

            35% {
                opacity: 1;
                transform: translateY(-3px) scale(1);
            }
        }

        @keyframes pz-status {
            0%, 100% {
                opacity: .48;
            }

            50% {
                opacity: 1;
            }
        }

        @keyframes pz-float-a {
            0%, 100% {
                transform: translate3d(0,0,0) rotate(0deg);
            }

            50% {
                transform: translate3d(15px,-22px,0) rotate(8deg);
            }
        }

        @keyframes pz-float-b {
            0%, 100% {
                transform: translate3d(0,0,0) rotate(0deg);
            }

            50% {
                transform: translate3d(-20px,18px,0) rotate(-10deg);
            }
        }

        #pz-ai-modal-root {
            position: fixed;
            inset: 0;
            z-index: ${CONFIG.zIndex};
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 22px;
            overflow: hidden;
            isolation: isolate;

            font-family:
                Inter,
                ui-sans-serif,
                system-ui,
                -apple-system,
                BlinkMacSystemFont,
                "Segoe UI",
                sans-serif;

            color: var(--pz-text);

            -webkit-font-smoothing: antialiased;
            text-rendering: optimizeLegibility;
        }

        #pz-ai-modal-root,
        #pz-ai-modal-root * {
            box-sizing: border-box;
        }

        #pz-ai-backdrop {
            position: absolute;
            inset: 0;

            background:
                radial-gradient(
                    circle at
                    calc(50% + (var(--pz-mouse-x) * 12%))
                    calc(50% + (var(--pz-mouse-y) * 12%)),
                    rgba(66, 113, 255, .13),
                    transparent 34%
                ),

                radial-gradient(
                    circle at 20% 20%,
                    rgba(117, 72, 255, .10),
                    transparent 28%
                ),

                radial-gradient(
                    circle at 80% 80%,
                    rgba(54, 226, 255, .08),
                    transparent 30%
                ),

                rgba(1, 3, 8, .83);

            backdrop-filter:
                blur(24px)
                saturate(120%);

            -webkit-backdrop-filter:
                blur(24px)
                saturate(120%);

            opacity: 0;

            transition:
                opacity .55s ease;
        }

        #pz-ai-backdrop::after {
            content: "";

            position: absolute;
            inset: 0;

            opacity: .045;

            pointer-events: none;

            background-image:
                linear-gradient(
                    rgba(255,255,255,.5) 1px,
                    transparent 1px
                ),

                linear-gradient(
                    90deg,
                    rgba(255,255,255,.5) 1px,
                    transparent 1px
                );

            background-size: 40px 40px;

            mask-image:
                radial-gradient(
                    circle at center,
                    black,
                    transparent 70%
                );

            -webkit-mask-image:
                radial-gradient(
                    circle at center,
                    black,
                    transparent 70%
                );
        }

        #pz-ai-vignette {
            position: absolute;
            inset: -10%;

            pointer-events: none;

            background:
                radial-gradient(
                    circle at center,
                    transparent 36%,
                    rgba(0,0,0,.50) 100%
                );
        }

        #pz-ai-canvas {
            position: absolute;
            inset: 0;

            width: 100%;
            height: 100%;

            pointer-events: none;

            opacity: .85;
        }

        .pz-space-orb {
            position: absolute;

            border-radius: 50%;

            pointer-events: none;

            filter: blur(1px);

            mix-blend-mode: screen;
        }

        .pz-space-orb.a {
            width: 180px;
            height: 180px;

            left: 7%;
            top: 10%;

            background:
                radial-gradient(
                    circle,
                    rgba(84,127,255,.16),
                    transparent 68%
                );

            animation:
                pz-float-a
                11s
                ease-in-out
                infinite;
        }

        .pz-space-orb.b {
            width: 230px;
            height: 230px;

            right: 6%;
            bottom: 4%;

            background:
                radial-gradient(
                    circle,
                    rgba(91,225,255,.11),
                    transparent 69%
                );

            animation:
                pz-float-b
                13s
                ease-in-out
                infinite;
        }

        .pz-space-orb.c {
            width: 120px;
            height: 120px;

            right: 19%;
            top: 11%;

            background:
                radial-gradient(
                    circle,
                    rgba(164,116,255,.10),
                    transparent 69%
                );

            animation:
                pz-float-b
                9s
                ease-in-out
                infinite
                reverse;
        }

        #pz-ai-modal {
            position: relative;
            z-index: 5;

            width: min(680px, 100%);

            overflow: hidden;

            border-radius: 30px;

            border:
                1px solid rgba(255,255,255,.12);

            background:
                linear-gradient(
                    145deg,
                    rgba(20,25,41,.90),
                    rgba(5,8,15,.84) 52%,
                    rgba(8,12,22,.92)
                );

            box-shadow:
                0 45px 100px rgba(0,0,0,.54),
                0 18px 48px rgba(0,0,0,.38),
                inset 0 1px 0 rgba(255,255,255,.08),
                0 0 0 1px rgba(91,140,255,.035);

            transform:
                perspective(1400px)
                rotateX(var(--pz-tilt-x))
                rotateY(var(--pz-tilt-y));

            transform-style: preserve-3d;

            opacity: 0;

            transition:
                transform .14s ease-out,
                opacity .55s ease,
                box-shadow .4s ease;

            will-change: transform;
        }

        #pz-ai-modal:hover {
            box-shadow:
                0 55px 120px rgba(0,0,0,.60),
                0 20px 65px rgba(0,0,0,.42),
                inset 0 1px 0 rgba(255,255,255,.10),
                0 0 60px rgba(76,122,255,.06);
        }

        #pz-ai-modal::before {
            content: "";

            position: absolute;
            inset: 1px;

            border-radius: 29px;

            background:
                radial-gradient(
                    circle at
                    calc(50% + (var(--pz-mouse-x) * 24%))
                    calc(12% + (var(--pz-mouse-y) * 18%)),
                    rgba(106,153,255,.16),
                    transparent 32%
                ),

                linear-gradient(
                    120deg,
                    rgba(255,255,255,.04),
                    transparent 34%
                );

            pointer-events: none;
        }

        #pz-ai-modal::after {
            content: "";

            position: absolute;
            inset: 0;

            pointer-events: none;

            border-radius: inherit;

            box-shadow:
                inset 0 0 0 1px rgba(255,255,255,.025),
                inset 0 -100px 150px rgba(0,0,0,.13);
        }

        .pz-topline {
            position: absolute;

            top: 0;
            left: 6%;
            right: 6%;

            height: 2px;

            overflow: hidden;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    var(--pz-cyan),
                    var(--pz-violet),
                    transparent
                );

            box-shadow:
                0 0 20px rgba(99,230,255,.45);
        }

        .pz-topline::after {
            content: "";

            position: absolute;

            inset: 0;

            width: 42%;

            background:
                linear-gradient(
                    90deg,
                    transparent,
                    white,
                    transparent
                );

            filter: blur(1px);

            animation:
                pz-shimmer
                4.8s
                linear
                infinite;
        }

        .pz-scanline {
            position: absolute;

            left: 0;
            right: 0;
            top: -8%;

            height: 21%;

            pointer-events: none;

            background:
                linear-gradient(
                    180deg,
                    transparent,
                    rgba(112,157,255,.05),
                    transparent
                );

            animation:
                pz-scan
                7s
                ease-in-out
                infinite;

            opacity: .8;
        }

        .pz-inner {
            position: relative;

            z-index: 2;

            padding:
                34px
                38px
                32px;
        }

        .pz-header {
            display: flex;

            align-items: center;
            justify-content: space-between;

            gap: 16px;

            margin-bottom: 26px;
        }

        .pz-eyebrow {
            display: inline-flex;

            align-items: center;

            gap: 9px;

            padding:
                8px
                12px;

            border:
                1px solid
                rgba(106,154,255,.16);

            background:
                rgba(91,140,255,.06);

            border-radius: 999px;

            color:
                rgba(215,225,255,.78);

            font-size: 10px;

            font-weight: 800;

            letter-spacing: .16em;

            text-transform: uppercase;

            box-shadow:
                inset
                0
                0
                20px
                rgba(91,140,255,.03);
        }

        .pz-live {
            width: 7px;
            height: 7px;

            border-radius: 50%;

            background:
                #63e6ff;

            box-shadow:
                0 0 0 4px rgba(99,230,255,.07),
                0 0 14px rgba(99,230,255,.70);

            animation:
                pz-status
                1.7s
                ease-in-out
                infinite;
        }

        .pz-signal {
            display: inline-flex;

            gap: 4px;

            align-items: flex-end;

            height: 14px;

            opacity: .6;
        }

        .pz-signal span {
            display: block;

            width: 2px;

            border-radius: 2px;

            background:
                linear-gradient(
                    to top,
                    var(--pz-violet),
                    var(--pz-cyan)
                );
        }

        .pz-signal span:nth-child(1) {
            height: 5px;
        }

        .pz-signal span:nth-child(2) {
            height: 8px;
        }

        .pz-signal span:nth-child(3) {
            height: 11px;
        }

        .pz-signal span:nth-child(4) {
            height: 14px;
        }

        .pz-ai-stage {
            position: relative;

            width: 250px;
            height: 250px;

            margin:
                0
                auto
                22px;

            display: grid;
            place-items: center;

            transform:
                translateZ(35px);
        }

        .pz-stage-glow {
            position: absolute;

            width: 175px;
            height: 175px;

            border-radius: 50%;

            background:
                radial-gradient(
                    circle,
                    rgba(92,138,255,.25)
                    0%,

                    rgba(113,90,255,.11)
                    35%,

                    transparent
                    72%
                );

            filter: blur(12px);

            animation:
                pz-breathe
                4.6s
                ease-in-out
                infinite;
        }

        .pz-pulse {
            position: absolute;

            width: 126px;
            height: 126px;

            border-radius: 50%;

            border:
                1px
                solid
                rgba(99,230,255,.25);

            box-shadow:
                0
                0
                20px
                rgba(99,230,255,.07);

            animation:
                pz-pulse
                2.7s
                ease-out
                infinite;
        }

        .pz-pulse.p2 {
            animation-delay: 1.15s;
        }

        .pz-pulse.p3 {
            animation-delay: 2.3s;
        }

        .pz-orbit {
            position: absolute;

            width: 194px;
            height: 194px;

            border:
                1px
                solid
                rgba(101,143,255,.13);

            border-radius: 50%;

            transform:
                rotateX(67deg)
                rotateY(-18deg);

            box-shadow:
                0
                0
                28px
                rgba(80,119,255,.05);

            animation:
                pz-orbit
                11s
                linear
                infinite;
        }

        .pz-orbit.o2 {
            width: 164px;
            height: 164px;

            transform:
                rotateX(65deg)
                rotateY(26deg)
                rotateZ(25deg);

            border-color:
                rgba(140,107,255,.13);

            animation-duration: 8s;
            animation-direction: reverse;
        }

        .pz-orbit.o3 {
            width: 218px;
            height: 218px;

            transform:
                rotateY(65deg)
                rotateZ(-18deg);

            border-color:
                rgba(99,230,255,.09);

            animation-duration: 16s;
        }

        .pz-orbit::before,
        .pz-orbit::after {
            content: "";

            position: absolute;

            top: 50%;

            width: 5px;
            height: 5px;

            border-radius: 50%;

            transform:
                translateY(-50%);
        }

        .pz-orbit::before {
            left: -2px;

            background:
                var(--pz-cyan);

            box-shadow:
                0
                0
                13px
                rgba(99,230,255,.85);
        }

        .pz-orbit::after {
            right: -2px;

            background:
                var(--pz-violet);

            box-shadow:
                0
                0
                13px
                rgba(155,124,255,.85);
        }

        .pz-core {
            position: relative;

            width: 108px;
            height: 108px;

            border-radius: 34px;

            display: grid;
            place-items: center;

            background:
                radial-gradient(
                    circle at 36% 28%,
                    rgba(255,255,255,.13),
                    transparent 20%
                ),

                radial-gradient(
                    circle,
                    rgba(75,113,255,.34),
                    rgba(17,23,43,.95) 65%
                ),

                rgba(5,8,16,.95);

            border:
                1px
                solid
                rgba(153,184,255,.28);

            box-shadow:
                inset
                0
                1px
                0
                rgba(255,255,255,.11),

                inset
                0
                0
                30px
                rgba(79,110,255,.14),

                0
                0
                42px
                rgba(75,113,255,.18);

            animation:
                pz-breathe
                4.6s
                ease-in-out
                infinite;

            transform:
                rotate(45deg);
        }

        .pz-core-inner {
            width: 48px;
            height: 48px;

            border-radius: 14px;

            display: grid;
            place-items: center;

            background:
                linear-gradient(
                    145deg,
                    rgba(99,230,255,.18),
                    rgba(155,124,255,.20)
                );

            border:
                1px
                solid
                rgba(255,255,255,.13);

            box-shadow:
                inset
                0
                0
                18px
                rgba(99,230,255,.12),

                0
                0
                20px
                rgba(99,230,255,.07);

            transform:
                rotate(-45deg);
        }

        .pz-core-mark {
            width: 25px;
            height: 25px;

            position: relative;
        }

        .pz-core-mark::before,
        .pz-core-mark::after {
            content: "";

            position: absolute;

            inset: 0;

            border:
                1px
                solid
                rgba(99,230,255,.78);

            transform:
                rotate(45deg);

            border-radius: 7px;
        }

        .pz-core-mark::after {
            inset: 6px;

            border-color:
                rgba(155,124,255,.85);

            border-radius: 4px;
        }

        .pz-thinking {
            position: absolute;

            bottom: 3px;
            left: 50%;

            transform:
                translateX(-50%);

            display: inline-flex;

            align-items: center;

            gap: 6px;

            padding:
                8px
                11px;

            border-radius: 999px;

            background:
                rgba(3,7,14,.72);

            border:
                1px
                solid
                rgba(255,255,255,.08);

            box-shadow:
                0
                10px
                28px
                rgba(0,0,0,.18),

                inset
                0
                1px
                rgba(255,255,255,.05);

            backdrop-filter:
                blur(10px);

            -webkit-backdrop-filter:
                blur(10px);

            color:
                rgba(232,238,255,.76);

            font-size: 10px;

            font-weight: 800;

            letter-spacing: .12em;

            text-transform: uppercase;

            white-space: nowrap;
        }

        .pz-thinking-dots {
            display: inline-flex;

            align-items: center;

            gap: 3px;
        }

        .pz-thinking-dots span {
            width: 3px;
            height: 3px;

            border-radius: 50%;

            background:
                var(--pz-cyan);

            box-shadow:
                0
                0
                7px
                rgba(99,230,255,.60);

            animation:
                pz-dots
                1.3s
                ease-in-out
                infinite;
        }

        .pz-thinking-dots span:nth-child(2) {
            animation-delay: .18s;
        }

        .pz-thinking-dots span:nth-child(3) {
            animation-delay: .36s;
        }

        .pz-title {
            margin:
                0
                auto
                12px;

            max-width: 560px;

            text-align: center;

            font-size:
                clamp(
                    1.85rem,
                    4vw,
                    2.65rem
                );

            line-height: 1.08;

            letter-spacing: -.045em;

            font-weight: 800;

            color:
                #f7f9ff;

            text-shadow:
                0
                2px
                30px
                rgba(90,130,255,.13);
        }

        .pz-message {
            margin:
                0
                auto
                24px;

            max-width: 500px;

            text-align: center;

            color:
                var(--pz-muted);

            font-size: 14px;

            line-height: 1.7;

            font-weight: 500;
        }

        .pz-terminal {
            display: flex;

            align-items: center;
            justify-content: space-between;

            gap: 12px;

            padding:
                12px
                14px;

            margin:
                0
                auto
                20px;

            max-width: 570px;

            border:
                1px
                solid
                rgba(255,255,255,.07);

            background:
                rgba(0,0,0,.19);

            border-radius: 14px;

            box-shadow:
                inset
                0
                1px
                0
                rgba(255,255,255,.04);
        }

        .pz-terminal-left {
            display: flex;

            align-items: center;

            gap: 8px;

            min-width: 0;

            overflow: hidden;
        }

        .pz-prompt {
            color:
                var(--pz-cyan);

            font-size: 10px;

            font-weight: 900;

            letter-spacing: .07em;

            flex-shrink: 0;
        }

        .pz-terminal-text {
            color:
                rgba(226,232,255,.52);

            font-size: 9px;

            font-weight: 700;

            letter-spacing: .1em;

            white-space: nowrap;

            overflow: hidden;

            text-overflow: ellipsis;
        }

        .pz-node {
            display: inline-flex;

            align-items: center;

            gap: 6px;

            color:
                rgba(224,232,250,.52);

            font-size: 9px;

            font-weight: 800;

            white-space: nowrap;
        }

        .pz-node i {
            width: 5px;
            height: 5px;

            border-radius: 50%;

            background:
                #5eead4;

            box-shadow:
                0
                0
                9px
                rgba(94,234,212,.6);
        }

        .pz-actions {
            display: flex;

            justify-content: center;
        }

        #pz-ai-close-btn {
            position: relative;

            min-width: 190px;

            padding:
                13px
                22px;

            border-radius: 14px;

            border:
                1px
                solid
                rgba(255,255,255,.11);

            background:
                linear-gradient(
                    135deg,
                    #eafaff,
                    #cdd8ff
                );

            color:
                #071019;

            font-family:
                inherit;

            font-size: 13px;

            font-weight: 850;

            letter-spacing: -.01em;

            cursor: pointer;

            overflow: hidden;

            box-shadow:
                0
                12px
                30px
                rgba(76,151,255,.14),

                inset
                0
                1px
                rgba(255,255,255,.72);

            transition:
                transform .25s cubic-bezier(.22,1,.36,1),
                box-shadow .25s ease,
                filter .25s ease;
        }

        #pz-ai-close-btn::before {
            content: "";

            position: absolute;

            inset: 0;

            background:
                linear-gradient(
                    105deg,
                    transparent 20%,
                    rgba(255,255,255,.7) 48%,
                    transparent 75%
                );

            transform:
                translateX(-130%);

            transition:
                transform .7s cubic-bezier(.22,1,.36,1);
        }

        #pz-ai-close-btn:hover {
            transform:
                translateY(-3px);

            filter:
                brightness(1.06);

            box-shadow:
                0
                18px
                42px
                rgba(76,151,255,.23),

                0
                0
                30px
                rgba(99,230,255,.08);
        }

        #pz-ai-close-btn:hover::before {
            transform:
                translateX(130%);
        }

        #pz-ai-close-btn:active {
            transform:
                translateY(0)
                scale(.98);
        }

        #pz-ai-close-btn:focus-visible {
            outline:
                2px
                solid
                rgba(99,230,255,.7);

            outline-offset:
                4px;
        }

        .pz-footer {
            margin-top: 18px;

            text-align: center;

            color:
                rgba(210,219,240,.32);

            font-size: 9px;

            font-weight: 700;

            letter-spacing: .15em;

            text-transform: uppercase;
        }

        @media (max-width: 640px) {
            #pz-ai-modal-root {
                padding:
                    14px;
            }

            #pz-ai-modal {
                border-radius:
                    24px;
            }

            .pz-inner {
                padding:
                    26px
                    20px
                    24px;
            }

            .pz-header {
                margin-bottom:
                    18px;
            }

            .pz-ai-stage {
                width:
                    220px;

                height:
                    220px;
            }

            .pz-orbit.o3 {
                width:
                    190px;

                height:
                    190px;
            }

            .pz-title {
                font-size:
                    1.7rem;
            }

            .pz-message {
                font-size:
                    13px;
            }

            .pz-terminal {
                align-items:
                    flex-start;

                flex-direction:
                    column;
            }

            .pz-node {
                align-self:
                    flex-start;
            }

            .pz-space-orb.a {
                left:
                    -90px;
            }

            .pz-space-orb.b {
                right:
                    -100px;
            }
        }

        @media (max-width: 420px) {
            .pz-eyebrow {
                font-size:
                    8px;

                padding:
                    7px
                    9px;
            }

            .pz-signal {
                display:
                    none;
            }

            .pz-ai-stage {
                width:
                    200px;

                height:
                    200px;
            }

            .pz-core {
                width:
                    90px;

                height:
                    90px;

                border-radius:
                    28px;
            }

            .pz-core-inner {
                width:
                    40px;

                height:
                    40px;

                border-radius:
                    11px;
            }

            .pz-orbit {
                width:
                    150px;

                height:
                    150px;
            }

            .pz-orbit.o2 {
                width:
                    128px;

                height:
                    128px;
            }

            .pz-orbit.o3 {
                width:
                    175px;

                height:
                    175px;
            }

            .pz-thinking {
                font-size:
                    8px;
            }

            #pz-ai-close-btn {
                width:
                    100%;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            *,
            *::before,
            *::after {
                animation-duration:
                    .001ms !important;

                animation-iteration-count:
                    1 !important;

                scroll-behavior:
                    auto !important;

                transition-duration:
                    .001ms !important;
            }

            #pz-ai-modal {
                transform:
                    none !important;
            }
        }
    `;

    document.head.appendChild(style);

    const root = document.createElement('div');

    root.id = 'pz-ai-modal-root';

    root.innerHTML = `
        <div id="pz-ai-backdrop"></div>

        <div id="pz-ai-vignette"></div>

        <canvas
            id="pz-ai-canvas"
            aria-hidden="true">
        </canvas>

        <div class="pz-space-orb a"></div>
        <div class="pz-space-orb b"></div>
        <div class="pz-space-orb c"></div>

        <section
            id="pz-ai-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pz-ai-title">

            <div class="pz-topline"></div>

            <div class="pz-scanline"></div>

            <div class="pz-inner">

                <header class="pz-header">

                    <div class="pz-eyebrow">
                        <span class="pz-live"></span>
                        <span>${CONFIG.eyebrow}</span>
                    </div>

                    <div
                        class="pz-signal"
                        aria-hidden="true">

                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>

                    </div>

                </header>

                <div
                    class="pz-ai-stage"
                    aria-hidden="true">

                    <div class="pz-stage-glow"></div>

                    <div class="pz-pulse"></div>

                    <div class="pz-pulse p2"></div>

                    <div class="pz-pulse p3"></div>

                    <div class="pz-orbit"></div>

                    <div class="pz-orbit o2"></div>

                    <div class="pz-orbit o3"></div>

                    <div class="pz-core">

                        <div class="pz-core-inner">

                            <div class="pz-core-mark"></div>

                        </div>

                    </div>

                    <div class="pz-thinking">

                        <span>
                            AI is thinking
                        </span>

                        <span class="pz-thinking-dots">

                            <span></span>
                            <span></span>
                            <span></span>

                        </span>

                    </div>

                </div>

                <h2
                    id="pz-ai-title"
                    class="pz-title">
                    ${CONFIG.title}
                </h2>

                <p class="pz-message">
                    ${CONFIG.message}
                </p>

                <div class="pz-terminal">

                    <div class="pz-terminal-left">

                        <span class="pz-prompt">
                            AI://
                        </span>

                        <span class="pz-terminal-text">
                            ANALYZING • BUILDING • REFINING • DEPLOYING
                        </span>

                    </div>

                    <span class="pz-node">

                        <i></i>

                        Core online

                    </span>

                </div>

                <div class="pz-actions">

                    <button
                        id="pz-ai-close-btn"
                        type="button">

                        <span>
                            ${CONFIG.buttonText}
                        </span>

                    </button>

                </div>

                <div class="pz-footer">
                    A new layer of PhotoZone Graphy
                </div>

            </div>

        </section>
    `;

    document.body.appendChild(root);

    const backdrop =
        root.querySelector('#pz-ai-backdrop');

    const modal =
        root.querySelector('#pz-ai-modal');

    const closeBtn =
        root.querySelector('#pz-ai-close-btn');

    const canvas =
        root.querySelector('#pz-ai-canvas');

    const ctx =
        canvas.getContext(
            '2d',
            {
                alpha: true
            }
        );

    let originalOverflow =
        document.body.style.overflow;

    let closed = false;

    let rafId = 0;

    let dpr =
        Math.min(
            window.devicePixelRatio || 1,
            2
        );

    let particles = [];

    let pointer = {
        x: window.innerWidth * .5,
        y: window.innerHeight * .5
    };

    let smooth = {
        x: pointer.x,
        y: pointer.y
    };

    function resizeCanvas() {
        dpr =
            Math.min(
                window.devicePixelRatio || 1,
                2
            );

        const rect =
            root.getBoundingClientRect();

        canvas.width =
            Math.max(
                1,
                Math.floor(
                    rect.width * dpr
                )
            );

        canvas.height =
            Math.max(
                1,
                Math.floor(
                    rect.height * dpr
                )
            );

        canvas.style.width =
            rect.width + 'px';

        canvas.style.height =
            rect.height + 'px';

        ctx.setTransform(
            dpr,
            0,
            0,
            dpr,
            0,
            0
        );

        const count =
            Math.min(
                105,
                Math.max(
                    48,
                    Math.floor(
                        (
                            rect.width *
                            rect.height
                        ) / 17000
                    )
                )
            );

        particles =
            Array.from(
                {
                    length: count
                },
                (_, i) => ({
                    x:
                        Math.random() *
                        rect.width,

                    y:
                        Math.random() *
                        rect.height,

                    r:
                        Math.random() *
                        1.45 +
                        .25,

                    vx:
                        (
                            Math.random() -
                            .5
                        ) *
                        .10,

                    vy:
                        (
                            Math.random() -
                            .5
                        ) *
                        .10,

                    depth:
                        .2 +
                        Math.random() *
                        1.5,

                    alpha:
                        .12 +
                        Math.random() *
                        .38,

                    phase:
                        Math.random() *
                        Math.PI *
                        2,

                    hue:
                        i % 3
                })
            );
    }

    function drawSpace(time) {
        const width =
            root.clientWidth;

        const height =
            root.clientHeight;

        ctx.clearRect(
            0,
            0,
            width,
            height
        );

        const px =
            smooth.x /
            Math.max(width, 1);

        const py =
            smooth.y /
            Math.max(height, 1);

        const cursorRadius =
            Math.min(
                width,
                height
            ) * .24;

        const mouseX =
            smooth.x;

        const mouseY =
            smooth.y;

        for (const p of particles) {

            p.x += p.vx;
            p.y += p.vy;

            if (p.x < -4)
                p.x = width + 4;

            if (p.x > width + 4)
                p.x = -4;

            if (p.y < -4)
                p.y = height + 4;

            if (p.y > height + 4)
                p.y = -4;

            const dx =
                p.x - mouseX;

            const dy =
                p.y - mouseY;

            const distance =
                Math.sqrt(
                    dx * dx +
                    dy * dy
                );

            const influence =
                Math.max(
                    0,
                    1 -
                    distance /
                    cursorRadius
                );

            const ox =
                (px - .5) *
                10 *
                p.depth
                +
                (
                    dx /
                    Math.max(
                        distance,
                        1
                    )
                )
                *
                influence
                *
                5;

            const oy =
                (py - .5) *
                10 *
                p.depth
                +
                (
                    dy /
                    Math.max(
                        distance,
                        1
                    )
                )
                *
                influence
                *
                5;

            const twinkle =
                .72 +
                Math.sin(
                    time *
                    .0012 +
                    p.phase
                ) *
                .28;

            const alpha =
                Math.min(
                    .95,
                    p.alpha *
                    twinkle
                    +
                    influence *
                    .22
                );

            ctx.beginPath();

            ctx.arc(
                p.x + ox,
                p.y + oy,
                p.r *
                    (
                        1 +
                        influence *
                        .55
                    ),
                0,
                Math.PI * 2
            );

            const color =
                p.hue === 0
                    ? `99,230,255`
                    : p.hue === 1
                        ? `113,137,255`
                        : `155,124,255`;

            ctx.fillStyle =
                `rgba(${color},${alpha})`;

            ctx.fill();

            if (influence > .78) {

                ctx.beginPath();

                ctx.moveTo(
                    p.x + ox,
                    p.y + oy
                );

                ctx.lineTo(
                    mouseX,
                    mouseY
                );

                ctx.strokeStyle =
                    `rgba(${color},${(influence - .78) * .08})`;

                ctx.lineWidth = .5;

                ctx.stroke();
            }
        }

        const halo =
            ctx.createRadialGradient(
                mouseX,
                mouseY,
                0,
                mouseX,
                mouseY,
                cursorRadius
            );

        halo.addColorStop(
            0,
            'rgba(99,230,255,.055)'
        );

        halo.addColorStop(
            .42,
            'rgba(107,127,255,.025)'
        );

        halo.addColorStop(
            1,
            'rgba(0,0,0,0)'
        );

        ctx.fillStyle =
            halo;

        ctx.fillRect(
            0,
            0,
            width,
            height
        );

        rafId =
            requestAnimationFrame(
                drawSpace
            );
    }

    function updatePointer(e) {

        pointer.x =
            e.clientX;

        pointer.y =
            e.clientY;

        const rect =
            root.getBoundingClientRect();

        const nx =
            (
                e.clientX /
                Math.max(
                    rect.width,
                    1
                )
            ) * 2 - 1;

        const ny =
            (
                e.clientY /
                Math.max(
                    rect.height,
                    1
                )
            ) * 2 - 1;

        root.style.setProperty(
            '--pz-mouse-x',
            nx.toFixed(3)
        );

        root.style.setProperty(
            '--pz-mouse-y',
            ny.toFixed(3)
        );

        const tiltY =
            Math.max(
                -4.5,
                Math.min(
                    4.5,
                    nx * 4.5
                )
            );

        const tiltX =
            Math.max(
                -4.5,
                Math.min(
                    4.5,
                    ny * -4.5
                )
            );

        root.style.setProperty(
            '--pz-tilt-x',
            tiltX.toFixed(2) + 'deg'
        );

        root.style.setProperty(
            '--pz-tilt-y',
            tiltY.toFixed(2) + 'deg'
        );
    }

    function resetPointer() {

        root.style.setProperty(
            '--pz-mouse-x',
            '0'
        );

        root.style.setProperty(
            '--pz-mouse-y',
            '0'
        );

        root.style.setProperty(
            '--pz-tilt-x',
            '0deg'
        );

        root.style.setProperty(
            '--pz-tilt-y',
            '0deg'
        );
    }

    function animatePointer() {

        smooth.x +=
            (
                pointer.x -
                smooth.x
            ) * .075;

        smooth.y +=
            (
                pointer.y -
                smooth.y
            ) * .075;

        rafId &&
            requestAnimationFrame(
                animatePointer
            );
    }

    function showModal() {

        closed = false;

        root.style.display =
            'flex';

        requestAnimationFrame(() => {

            backdrop.style.opacity =
                '1';

            modal.style.opacity =
                '1';

            modal.style.animation =
                'pz-modal-in .7s cubic-bezier(.22,1,.36,1) both';

            document.body.style.overflow =
                'hidden';
        });
    }

    function closeModal() {

        if (closed) return;

        closed = true;

        backdrop.style.opacity =
            '0';

        modal.style.animation =
            'pz-modal-out .55s cubic-bezier(.22,1,.36,1) both';

        setTimeout(() => {

            root.style.display =
                'none';

            document.body.style.overflow =
                originalOverflow ||
                '';

        }, 560);
    }

    window.addEventListener(
        'resize',
        resizeCanvas,
        {
            passive: true
        }
    );

    document.addEventListener(
        'mousemove',
        updatePointer,
        {
            passive: true
        }
    );

    root.addEventListener(
        'mouseleave',
        resetPointer,
        {
            passive: true
        }
    );

    closeBtn.addEventListener(
        'click',
        closeModal
    );

    backdrop.addEventListener(
        'click',
        closeModal
    );

    document.addEventListener(
        'keydown',
        (e) => {

            if (
                e.key === 'Escape' &&
                root.style.display !== 'none'
            ) {
                closeModal();
            }
        }
    );

    resizeCanvas();

    showModal();

    let pointerLoopActive =
        true;

    function pointerLoop() {

        if (!pointerLoopActive)
            return;

        animatePointer();
    }

    pointerLoop();

    window.PZAIUnderDevModal = {

        open:
            showModal,

        close:
            closeModal,

        destroy:
            function () {

                pointerLoopActive =
                    false;

                cancelAnimationFrame(
                    rafId
                );

                window.removeEventListener(
                    'resize',
                    resizeCanvas
                );

                document.removeEventListener(
                    'mousemove',
                    updatePointer
                );

                root.remove();

                style.remove();

                document.body.style.overflow =
                    originalOverflow ||
                    '';

                delete window.PZAIUnderDevModal;
            }
    };

})();
