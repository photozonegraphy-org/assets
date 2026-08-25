/*
 * ============================================================
 *  UNDER DEVELOPMENT OVERLAY
 *  PhotoZone Graphy / Merge Scholars Style
 *
 *  Full-screen, non-dismissible development overlay
 *  with the original hero science/network Canvas animation.
 *
 *  Self-contained: CSS + HTML + JS
 * ============================================================
 */

(function () {
    'use strict';

    /* =========================================================
       CONFIGURATION
       ========================================================= */

    const CONFIG = {
        title: 'This Page Is Under Development',

        message:
            'We are currently working on this page and carefully building every part of the experience. Please check back soon.',

        zIndex: 2147483647,

        animationDuration: 900,

        desktopNodes: 100,
        mobileNodes: 40,

        mobileBreakpoint: 768,

        connectionDistanceDesktop: 120,
        connectionDistanceMobile: 80
    };


    /* =========================================================
       STYLE
       ========================================================= */

    const style = document.createElement('style');

    style.id = 'udx-styles';

    style.textContent = `

        /* =====================================================
           ROOT
           ===================================================== */

        #udx-root {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100vh;

            z-index: ${CONFIG.zIndex};

            display: flex;
            align-items: center;
            justify-content: center;

            overflow: hidden;

            background:
                radial-gradient(
                    circle at 50% 40%,
                    rgba(255, 255, 255, 0.025),
                    transparent 55%
                ),
                #050505;

            color: #ffffff;

            font-family:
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

            user-select: none;

            overscroll-behavior: none;

            animation:
                udx-root-enter ${CONFIG.animationDuration}ms
                cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }


        @keyframes udx-root-enter {

            from {
                opacity: 0;
            }

            to {
                opacity: 1;
            }

        }


        /* =====================================================
           ABSOLUTE CANVAS
           ===================================================== */

        #udx-canvas {
            position: absolute;

            inset: 0;

            width: 100%;
            height: 100%;

            display: block;

            z-index: 1;

            pointer-events: none;
        }


        /* =====================================================
           DARK ATMOSPHERIC LAYER
           ===================================================== */

        #udx-atmosphere {

            position: absolute;

            inset: 0;

            z-index: 2;

            pointer-events: none;

            background:

                radial-gradient(
                    ellipse at center,
                    transparent 0%,
                    rgba(0, 0, 0, 0.12) 45%,
                    rgba(0, 0, 0, 0.72) 100%
                ),

                linear-gradient(
                    180deg,
                    rgba(0, 0, 0, 0.22),
                    rgba(0, 0, 0, 0.08) 45%,
                    rgba(0, 0, 0, 0.38)
                );
        }


        /* =====================================================
           VIGNETTE
           ===================================================== */

        #udx-vignette {

            position: absolute;

            inset: -10%;

            z-index: 3;

            pointer-events: none;

            background:

                radial-gradient(
                    ellipse at center,
                    transparent 38%,
                    rgba(0, 0, 0, 0.28) 68%,
                    rgba(0, 0, 0, 0.78) 100%
                );
        }


        /* =====================================================
           TOP / BOTTOM FADE
           ===================================================== */

        #udx-fade {

            position: absolute;

            inset: 0;

            z-index: 4;

            pointer-events: none;

            background:

                linear-gradient(
                    180deg,
                    rgba(5, 5, 5, 0.65) 0%,
                    transparent 22%,
                    transparent 76%,
                    rgba(5, 5, 5, 0.72) 100%
                );
        }


        /* =====================================================
           CONTENT
           ===================================================== */

        #udx-content {

            position: relative;

            z-index: 10;

            width: min(760px, calc(100vw - 40px));

            text-align: center;

            display: flex;

            flex-direction: column;

            align-items: center;

            justify-content: center;

            pointer-events: none;

            transform:
                translateY(24px)
                scale(0.98);

            opacity: 0;

            animation:
                udx-content-enter
                1100ms
                250ms
                cubic-bezier(0.22, 1, 0.36, 1)
                forwards;
        }


        @keyframes udx-content-enter {

            from {
                opacity: 0;

                transform:
                    translateY(24px)
                    scale(0.98);
            }

            to {
                opacity: 1;

                transform:
                    translateY(0)
                    scale(1);
            }

        }


        /* =====================================================
           STATUS LABEL
           ===================================================== */

        .udx-status {

            display: inline-flex;

            align-items: center;

            gap: 9px;

            padding: 8px 14px;

            margin-bottom: 25px;

            border-radius: 999px;

            background:
                rgba(255, 255, 255, 0.045);

            border:
                1px solid rgba(255, 255, 255, 0.10);

            box-shadow:
                0 0 0 1px rgba(255, 255, 255, 0.015),
                0 10px 40px rgba(0, 0, 0, 0.35),
                inset 0 1px 0 rgba(255, 255, 255, 0.05);

            backdrop-filter:
                blur(14px)
                saturate(130%);

            -webkit-backdrop-filter:
                blur(14px)
                saturate(130%);

            color:
                rgba(255, 255, 255, 0.72);

            font-size: 11px;

            font-weight: 700;

            letter-spacing:
                0.16em;

            text-transform:
                uppercase;
        }


        .udx-status-dot {

            width: 7px;

            height: 7px;

            border-radius: 50%;

            background: #ffffff;

            box-shadow:
                0 0 8px rgba(255, 255, 255, 0.9),
                0 0 20px rgba(255, 255, 255, 0.45);

            animation:
                udx-status-pulse
                1.8s
                ease-in-out
                infinite;
        }


        @keyframes udx-status-pulse {

            0%,
            100% {
                transform: scale(0.75);
                opacity: 0.45;
            }

            50% {
                transform: scale(1.1);
                opacity: 1;
            }

        }


        /* =====================================================
           TITLE
           ===================================================== */

        .udx-title {

            margin: 0;

            max-width: 760px;

            font-size:
                clamp(2.25rem, 5vw, 4.8rem);

            line-height: 1.02;

            font-weight: 800;

            letter-spacing:
                -0.055em;

            color: #ffffff;

            text-wrap: balance;

            text-shadow:

                0 2px 20px rgba(0, 0, 0, 0.7),

                0 0 40px rgba(255, 255, 255, 0.05),

                0 0 80px rgba(255, 255, 255, 0.035);
        }


        /* =====================================================
           TITLE GLOW
           ===================================================== */

        .udx-title::selection,
        .udx-message::selection {
            background: transparent;
        }


        /* =====================================================
           MESSAGE
           ===================================================== */

        .udx-message {

            margin:

                22px
                auto
                0;

            max-width: 570px;

            font-size:
                clamp(0.95rem, 1.4vw, 1.1rem);

            line-height: 1.75;

            font-weight: 450;

            letter-spacing:
                0.005em;

            color:
                rgba(255, 255, 255, 0.60);

            text-shadow:
                0 2px 12px rgba(0, 0, 0, 0.75);
        }


        /* =====================================================
           LOADING INDICATOR
           ===================================================== */

        .udx-loading {

            display: flex;

            align-items: center;

            justify-content: center;

            gap: 7px;

            margin-top: 31px;

            height: 20px;
        }


        .udx-loading span {

            width: 6px;

            height: 6px;

            border-radius: 50%;

            background:
                rgba(255, 255, 255, 0.82);

            box-shadow:
                0 0 10px rgba(255, 255, 255, 0.45);

            animation:
                udx-dot
                1.5s
                ease-in-out
                infinite;
        }


        .udx-loading span:nth-child(1) {
            animation-delay: 0s;
        }

        .udx-loading span:nth-child(2) {
            animation-delay: 0.18s;
        }

        .udx-loading span:nth-child(3) {
            animation-delay: 0.36s;
        }


        @keyframes udx-dot {

            0%,
            80%,
            100% {
                transform: translateY(0) scale(0.55);
                opacity: 0.25;
            }

            40% {
                transform: translateY(-5px) scale(1);
                opacity: 1;
            }

        }


        /* =====================================================
           SMALL BOTTOM LABEL
           ===================================================== */

        .udx-footer {

            position: absolute;

            bottom: 28px;

            left: 50%;

            transform: translateX(-50%);

            z-index: 12;

            white-space: nowrap;

            color:
                rgba(255, 255, 255, 0.28);

            font-size: 10px;

            font-weight: 600;

            letter-spacing:
                0.16em;

            text-transform:
                uppercase;

            pointer-events: none;
        }


        /* =====================================================
           LIGHT CENTER HALO
           ===================================================== */

        #udx-halo {

            position: absolute;

            left: 50%;
            top: 50%;

            width: min(800px, 100vw);

            height: min(800px, 100vw);

            transform:
                translate(-50%, -50%);

            z-index: 5;

            pointer-events: none;

            background:
                radial-gradient(
                    circle,
                    rgba(255, 255, 255, 0.025) 0%,
                    rgba(255, 255, 255, 0.012) 25%,
                    transparent 65%
                );

            animation:
                udx-halo-breathe
                8s
                ease-in-out
                infinite;
        }


        @keyframes udx-halo-breathe {

            0%,
            100% {
                transform:
                    translate(-50%, -50%)
                    scale(0.94);

                opacity: 0.65;
            }

            50% {
                transform:
                    translate(-50%, -50%)
                    scale(1.08);

                opacity: 1;
            }

        }


        /* =====================================================
           MOBILE
           ===================================================== */

        @media (max-width: 768px) {

            #udx-content {
                width: calc(100vw - 34px);
            }

            .udx-status {
                margin-bottom: 20px;

                padding:
                    7px 12px;

                font-size: 9px;
            }

            .udx-title {
                letter-spacing:
                    -0.045em;
            }

            .udx-message {
                margin-top: 18px;

                max-width: 430px;

                line-height: 1.65;
            }

            .udx-loading {
                margin-top: 25px;
            }

            .udx-footer {
                bottom: 20px;

                font-size: 8px;
            }
        }


        /* =====================================================
           VERY SMALL MOBILE
           ===================================================== */

        @media (max-width: 420px) {

            .udx-title {
                font-size: 2.15rem;
            }

            .udx-message {
                font-size: 0.9rem;
            }

            .udx-status {
                margin-bottom: 17px;
            }
        }


        /* =====================================================
           REDUCED MOTION
           ===================================================== */

        @media (prefers-reduced-motion: reduce) {

            #udx-root,
            #udx-content,
            #udx-halo,
            .udx-status-dot,
            .udx-loading span {
                animation: none !important;
            }

            #udx-content {
                opacity: 1;
                transform: none;
            }
        }

    `;

    document.head.appendChild(style);


    /* =========================================================
       BUILD OVERLAY
       ========================================================= */

    const root = document.createElement('div');

    root.id = 'udx-root';

    root.setAttribute('role', 'dialog');

    root.setAttribute('aria-modal', 'true');

    root.setAttribute(
        'aria-label',
        'Page under development'
    );


    root.innerHTML = `

        <canvas
            id="udx-canvas"
            aria-hidden="true">
        </canvas>


        <div
            id="udx-atmosphere"
            aria-hidden="true">
        </div>


        <div
            id="udx-vignette"
            aria-hidden="true">
        </div>


        <div
            id="udx-fade"
            aria-hidden="true">
        </div>


        <div
            id="udx-halo"
            aria-hidden="true">
        </div>


        <main id="udx-content">

            <div class="udx-status">

                <span
                    class="udx-status-dot">
                </span>

                <span>
                    IN DEVELOPMENT
                </span>

            </div>


            <h1 class="udx-title">
                ${CONFIG.title}
            </h1>


            <p class="udx-message">
                ${CONFIG.message}
            </p>


            <div
                class="udx-loading"
                aria-hidden="true">

                <span></span>
                <span></span>
                <span></span>

            </div>

        </main>


        <div class="udx-footer">
            Something new is being built
        </div>

    `;


    document.body.appendChild(root);


    /* =========================================================
       PREVENT PAGE INTERACTION
       ========================================================= */

    const previousOverflow =
        document.documentElement.style.overflow;

    const previousBodyOverflow =
        document.body.style.overflow;

    const previousTouchAction =
        document.body.style.touchAction;


    document.documentElement.style.overflow = 'hidden';

    document.body.style.overflow = 'hidden';

    document.body.style.touchAction = 'none';


    /*
     * Block interaction with anything underneath.
     *
     * The overlay itself also does not expose any dismiss action.
     */

    const blockedEvents = [
        'wheel',
        'touchmove',
        'scroll',
        'contextmenu'
    ];


    blockedEvents.forEach(function (eventName) {

        document.addEventListener(
            eventName,
            blockEvent,
            {
                capture: true,
                passive: false
            }
        );

    });


    function blockEvent(event) {

        if (!root.contains(event.target)) {

            event.preventDefault();

        }

    }


    /* =========================================================
       CANVAS ENGINE
       ========================================================= */

    const canvas =
        document.getElementById('udx-canvas');

    const ctx =
        canvas.getContext('2d', {
            alpha: true
        });


    let animationId = null;

    let dpr =
        Math.min(
            window.devicePixelRatio || 1,
            2
        );

    let isMobile =
        window.innerWidth <
        CONFIG.mobileBreakpoint;

    let nodeCount =
        isMobile
            ? CONFIG.mobileNodes
            : CONFIG.desktopNodes;


    const nodes = [];


    /* =========================================================
       NODE
       ========================================================= */

    class Node {

        constructor(x, y) {

            this.x = x;

            this.y = y;


            this.vx =
                (Math.random() - 0.5) *
                (isMobile ? 1.0 : 1.5);


            this.vy =
                (Math.random() - 0.5) *
                (isMobile ? 1.0 : 1.5);


            this.radius =
                (isMobile ? 1.0 : 1.5) +
                Math.random() *
                (isMobile ? 1.5 : 2.5);


            /*
             * Keep the original hero animation's
             * independent hue per node.
             */

            this.baseHue =
                Math.random() * 360;


            this.hueOffset = 0;

        }


        update(width, height) {

            this.x += this.vx;

            this.y += this.vy;


            /*
             * Bounce from horizontal edges.
             */

            if (
                this.x < 0 ||
                this.x > width
            ) {

                this.vx *= -1;

                this.vx +=
                    (Math.random() - 0.5) *
                    0.2;

            }


            /*
             * Bounce from vertical edges.
             */

            if (
                this.y < 0 ||
                this.y > height
            ) {

                this.vy *= -1;

                this.vy +=
                    (Math.random() - 0.5) *
                    0.2;

            }


            /*
             * Keep velocity inside safe bounds.
             */

            const speed =
                Math.sqrt(
                    this.vx * this.vx +
                    this.vy * this.vy
                );


            const maxSpeed =
                isMobile
                    ? 1.8
                    : 2.5;


            if (speed > maxSpeed) {

                this.vx =
                    (this.vx / speed) *
                    maxSpeed;

                this.vy =
                    (this.vy / speed) *
                    maxSpeed;

            }


            /*
             * Continuously shift hue.
             */

            this.hueOffset =
                (this.hueOffset + 0.5) %
                360;

        }


        draw() {

            const hue =
                (this.baseHue +
                    this.hueOffset) %
                360;


            /*
             * Main particle.
             */

            ctx.beginPath();

            ctx.arc(
                this.x,
                this.y,
                this.radius,
                0,
                Math.PI * 2
            );


            ctx.fillStyle =
                `hsla(
                    ${hue},
                    70%,
                    60%,
                    0.8
                )`;


            ctx.fill();


            /*
             * Desktop glow.
             */

            if (!isMobile) {

                ctx.beginPath();

                ctx.arc(
                    this.x,
                    this.y,
                    this.radius * 1.5,
                    0,
                    Math.PI * 2
                );


                const gradient =
                    ctx.createRadialGradient(
                        this.x,
                        this.y,
                        this.radius,

                        this.x,
                        this.y,
                        this.radius * 3
                    );


                gradient.addColorStop(
                    0,
                    `hsla(
                        ${hue},
                        70%,
                        60%,
                        0.3
                    )`
                );


                gradient.addColorStop(
                    1,
                    'transparent'
                );


                ctx.fillStyle = gradient;

                ctx.fill();

            }

        }

    }


    /* =========================================================
       RESIZE
       ========================================================= */

    function resizeCanvas() {

        const width =
            window.innerWidth;

        const height =
            window.innerHeight;


        isMobile =
            width <
            CONFIG.mobileBreakpoint;


        dpr =
            Math.min(
                window.devicePixelRatio || 1,
                2
            );


        /*
         * Physical canvas resolution.
         */

        canvas.width =
            Math.round(width * dpr);

        canvas.height =
            Math.round(height * dpr);


        /*
         * CSS resolution.
         */

        canvas.style.width =
            width + 'px';

        canvas.style.height =
            height + 'px';


        /*
         * Reset transform before scaling.
         *
         * This avoids the cumulative scaling issue
         * that can happen after repeated resize calls.
         */

        ctx.setTransform(
            dpr,
            0,
            0,
            dpr,
            0,
            0
        );


        return {
            width: width,
            height: height
        };

    }


    /* =========================================================
       CREATE NODES
       ========================================================= */

    function initNodes(dimensions) {

        nodes.length = 0;


        nodeCount =
            isMobile
                ? CONFIG.mobileNodes
                : CONFIG.desktopNodes;


        for (
            let i = 0;
            i < nodeCount;
            i++
        ) {

            nodes.push(
                new Node(
                    Math.random() *
                        dimensions.width,

                    Math.random() *
                        dimensions.height
                )
            );

        }

    }


    /* =========================================================
       HEX → RGB
       ========================================================= */

    function hexToRgb(hex) {

        const result =
            /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i
                .exec(hex);


        return result
            ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            }
            : {
                r: 255,
                g: 255,
                b: 255
            };

    }


    /* =========================================================
       HERO SCIENCE PATTERN
       ========================================================= */

    function drawSciencePattern(time) {

        const width =
            canvas.width / dpr;

        const height =
            canvas.height / dpr;


        /*
         * Transparent dark wash.
         *
         * This keeps the previous frames from leaving
         * harsh trails while allowing the network to feel
         * atmospheric.
         */

        ctx.clearRect(
            0,
            0,
            width,
            height
        );


        const background =
            ctx.createLinearGradient(
                0,
                0,
                width,
                height
            );


        background.addColorStop(
            0,
            'rgba(255,255,255,0.025)'
        );


        background.addColorStop(
            1,
            'rgba(255,255,255,0)'
        );


        ctx.fillStyle =
            background;


        ctx.fillRect(
            0,
            0,
            width,
            height
        );


        /* =====================================================
           UPDATE + DRAW NODES
           ===================================================== */

        nodes.forEach(function (node) {

            node.update(
                width,
                height
            );

            node.draw();

        });


        /* =====================================================
           CONNECTIONS
           ===================================================== */

        const connectionDistance =
            isMobile
                ? Math.min(
                    CONFIG.connectionDistanceMobile,
                    width * 0.25
                )
                : Math.min(
                    CONFIG.connectionDistanceDesktop,
                    width * 0.3
                );


        for (
            let i = 0;
            i < nodes.length;
            i++
        ) {

            for (
                let j = i + 1;
                j < nodes.length;
                j++
            ) {

                const dx =
                    nodes[i].x -
                    nodes[j].x;


                const dy =
                    nodes[i].y -
                    nodes[j].y;


                const distance =
                    Math.sqrt(
                        dx * dx +
                        dy * dy
                    );


                if (
                    distance <
                    connectionDistance
                ) {

                    const opacity =
                        0.7 -
                        distance /
                        connectionDistance;


                    /*
                     * White/light network lines.
                     *
                     * The original hero uses the page's
                     * text color here. Because this overlay
                     * is isolated from the original page,
                     * we reproduce that visual directly.
                     */

                    ctx.beginPath();

                    ctx.moveTo(
                        nodes[i].x,
                        nodes[i].y
                    );


                    ctx.lineTo(
                        nodes[j].x,
                        nodes[j].y
                    );


                    ctx.strokeStyle =
                        `rgba(
                            255,
                            255,
                            255,
                            ${Math.max(
                                0,
                                opacity
                            ) * 0.26}
                        )`;


                    ctx.lineWidth =
                        0.5 +
                        opacity * 1.5;


                    ctx.stroke();

                }

            }

        }


        /* =====================================================
           SCIENTIFIC SYMBOLS
           ===================================================== */

        /*
         * Original animation periodically creates
         * mathematical/scientific symbols.
         */

        if (time % 120 < 3) {

            const symbols = [
                "∑",
                "∫",
                "∂",
                "Δ",
                "π",
                "Ω",
                "∞",
                "√",
                "α",
                "β",
                "γ"
            ];


            const randomSymbol =
                symbols[
                    Math.floor(
                        Math.random() *
                        symbols.length
                    )
                ];


            const x =
                Math.random() *
                width;


            const y =
                Math.random() *
                height;


            const baseSize =
                isMobile
                    ? Math.min(
                        20,
                        width * 0.06
                    )
                    : Math.min(
                        30,
                        width * 0.08
                    );


            const size =
                baseSize +
                Math.random() *
                baseSize;


            const opacity =
                0.1 +
                Math.random() *
                0.2;


            ctx.font =
                `bold ${size}px Arial, sans-serif`;


            ctx.fillStyle =
                `rgba(
                    255,
                    255,
                    255,
                    ${opacity}
                )`;


            ctx.textAlign =
                'center';


            ctx.textBaseline =
                'middle';


            ctx.fillText(
                randomSymbol,
                x,
                y
            );

        }


        /* =====================================================
           CONTINUE
           ===================================================== */

        animationId =
            requestAnimationFrame(
                drawSciencePattern
            );

    }


    /* =========================================================
       START
       ========================================================= */

    function startAnimation() {

        const dimensions =
            resizeCanvas();


        initNodes(
            dimensions
        );


        if (animationId) {

            cancelAnimationFrame(
                animationId
            );

        }


        animationId =
            requestAnimationFrame(
                drawSciencePattern
            );

    }


    /* =========================================================
       RESIZE DEBOUNCE
       ========================================================= */

    let resizeTimer = null;


    function handleResize() {

        clearTimeout(
            resizeTimer
        );


        resizeTimer =
            setTimeout(
                function () {

                    startAnimation();

                },
                180
            );

    }


    window.addEventListener(
        'resize',
        handleResize,
        {
            passive: true
        }
    );


    /* =========================================================
       DISABLE ESCAPE
       ========================================================= */

    document.addEventListener(
        'keydown',
        function (event) {

            /*
             * Intentionally do nothing.
             *
             * Escape cannot dismiss the overlay.
             */

            if (
                event.key === 'Escape' ||
                event.key === 'Esc'
            ) {

                event.preventDefault();

                event.stopPropagation();

            }

        },
        true
    );


    /* =========================================================
       DISABLE BACK NAVIGATION EFFECTS
       ========================================================= */

    /*
     * The overlay remains mounted regardless of normal
     * interaction. No close API is exposed.
     */


    /* =========================================================
       START EVERYTHING
       ========================================================= */

    startAnimation();


    /* =========================================================
       KEEP FOCUS TRAPPED
       ========================================================= */

    root.setAttribute(
        'tabindex',
        '-1'
    );


    try {

        root.focus();

    } catch (error) {

        /* Ignore focus errors. */

    }


    /* =========================================================
       PUBLIC STATE
       ========================================================= */

    /*
     * Deliberately do NOT expose:
     *
     * window.UnderDevModal.close()
     * window.UnderDevModal.destroy()
     *
     * The overlay is intended to be permanent.
     */


})();
