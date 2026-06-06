(function () {

    // ============================================================
    // 1. CONFIGURATION — Edit here freely
    // ============================================================
    const navData = [
        { title: "Portfolio", subLinks: [
            { label: "Weddings",    icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z\"/></svg>" },
            { label: "Portraits",   icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z\"/></svg>" },
            { label: "Landscapes",  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M14.5 2.1L22 19H2L9.5 2.1l3 6 2-4z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M14.5 2.1L22 19H2L9.5 2.1l3 6 2-4z\"/></svg>" },
            { label: "Commercial",  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 7h-4V5c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-10-2h4v2h-4V5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 7h-4V5c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-10-2h4v2h-4V5z\"/></svg>" }
        ]},
        { title: "Gallery", subLinks: [
            { label: "Curated Gallery", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z\"/></svg>" },
            { label: "General Gallery", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4l2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4l2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z\"/></svg>" },
            { label: "Upload",          icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z\"/></svg>" }
        ]},
        { title: "Services", subLinks: [
            { label: "Photography", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4zM9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4zM9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9z\"/></svg>" },
            { label: "Videography", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z\"/></svg>" },
            { label: "Editing",     icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M7.5 5.6L10 7 8.6 4.5 10 2 7.5 3.4 5 2l1.4 2.5L5 7zm12 9.8L17 14l1.4 2.5L17 19l2.5-1.4L22 19l-1.4-2.5L22 14zM22 2l-2.5 1.4L17 2l1.4 2.5L17 7l2.5-1.4L22 7l-1.4-2.5zM13.34 12.78l-9.9 9.9-1.41-1.42 9.9-9.89zm1.41-1.41l-1.41-1.41 1.41-1.41 1.42 1.41z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M7.5 5.6L10 7 8.6 4.5 10 2 7.5 3.4 5 2l1.4 2.5L5 7zm12 9.8L17 14l1.4 2.5L17 19l2.5-1.4L22 19l-1.4-2.5L22 14zM22 2l-2.5 1.4L17 2l1.4 2.5L17 7l2.5-1.4L22 7l-1.4-2.5zM13.34 12.78l-9.9 9.9-1.41-1.42 9.9-9.89zm1.41-1.41l-1.41-1.41 1.41-1.41 1.42 1.41z\"/></svg>" },
            { label: "Workshops",   icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z\"/></svg>" }
        ]},
        { title: "About", subLinks: [
            { label: "Our Story",  icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z\"/></svg>" },
            { label: "The Team",   icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>" },
            { label: "Contact Us", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>" }
        ]}
    ];

    // Profile button — icon-only, add subLinks here freely
    const profileData = [
        { label: "Sign Up",    icon: "fa-user-plus",   href: "#signup" },
        { label: "Log In",     icon: "fa-right-to-bracket", href: "#login" },
        { label: "Terms",      icon: "fa-file-lines",  href: "#terms" },
        { label: "Privacy",    icon: "fa-shield-halved", href: "#privacy" },
    ];

    const logos = {
        light: "https://pub-59fb7bdcb1b041a180d5501daa37d347.r2.dev/Website%20Important%20Images/PZ_Logo.png",
        dark:  "https://pub-59fb7bdcb1b041a180d5501daa37d347.r2.dev/Website%20Important%20Images/PhotoZone_Logo-darken.png"
    };

    // ============================================================
    // 2. CSS
    // ============================================================
    const css = `
        :root {
            --pz-h: 64px;
            --pz-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --pz-fast: 0.18s ease;
            --pz-smooth: 0.35s var(--pz-ease);
            /* ── NAV TRANSPARENCY ──────────────────────────────────
               Controls how visible the navbar background is.
               Range: 0.0 (fully invisible) → 1.0 (fully opaque)
               Light pages use white, dark pages use black — same alpha.
               Blur: increase for more frosted-glass effect.
            ── */
            --pz-nav-alpha: 0.18;   /* adjust this value */
            --pz-nav-blur: 8px;     /* adjust this value */
        }

        /* ---- Base header ---- */
        /* Added by JS when a modal is open — drops navbar behind it */
        .pz-header.pz-behind {
            z-index: 0 !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
        }

        .pz-header {
            position: fixed;
            top: 0; left: 0; width: 100%;
            z-index: 100;
            height: var(--pz-h);
            transition: background var(--pz-smooth), border-color var(--pz-smooth), backdrop-filter var(--pz-smooth);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
            border-bottom: 1px solid transparent;
        }

        /* Navbar background — controlled by --pz-nav-alpha and --pz-nav-blur above */
        .pz-header.theme-light {
            background: rgba(255,255,255,var(--pz-nav-alpha)) !important;
            backdrop-filter: blur(var(--pz-nav-blur));
            -webkit-backdrop-filter: blur(var(--pz-nav-blur));
            border-bottom-color: rgba(0,0,0,0.06) !important;
        }
        .pz-header.theme-dark {
            background: rgba(0,0,0,var(--pz-nav-alpha)) !important;
            backdrop-filter: blur(var(--pz-nav-blur));
            -webkit-backdrop-filter: blur(var(--pz-nav-blur));
            border-bottom-color: rgba(255,255,255,0.06) !important;
        }

        /* ---- Container ---- */
        .pz-nav-container {
            width: 100%;
            height: var(--pz-h);
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 clamp(16px, 4vw, 52px);
            position: relative;
        }

        /* ---- Logo ---- */
        .pz-logo { display: flex; align-items: center; text-decoration: none; flex-shrink: 0; }
        .pz-logo-wrap { position: relative; display: flex; align-items: center; }
        .pz-logo-img {
            height: 28px; width: auto; display: block;
            transition: opacity 0.3s ease;
        }
        .pz-logo-img.pz-logo-dark {
            position: absolute; left: 0; top: 50%; transform: translateY(-50%);
        }
        .pz-logo-img.pz-logo-light { opacity: 1; }
        .pz-logo-img.pz-logo-dark  { opacity: 0; }

        .pz-header.theme-dark .pz-logo-img.pz-logo-light { opacity: 0; }
        .pz-header.theme-dark .pz-logo-img.pz-logo-dark  { opacity: 1; }

        /* ---- Desktop Nav ---- */
        .pz-nav-main { display: flex; align-items: center; gap: 0.25rem; height: var(--pz-h); position: relative; }

        .pz-nav-item { display: flex; align-items: center; height: var(--pz-h); }

        .pz-main-link {
            text-decoration: none;
            font-size: 0.8rem;
            font-weight: 600;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            padding: 0 1rem;
            height: 100%;
            display: flex; align-items: center;
            cursor: pointer;
            white-space: nowrap;
            transition: color var(--pz-fast);
            position: relative;
        }

        /* Animated underline pip */
        .pz-main-link::after {
            content: '';
            position: absolute;
            bottom: 14px; left: 50%;
            width: 0; height: 2px;
            border-radius: 2px;
            transform: translateX(-50%);
            transition: width var(--pz-smooth);
        }

        /* Light theme text */
        .pz-header.theme-light .pz-main-link { color: #111; }
        .pz-header.theme-light .pz-main-link::after { background: #111; }
        .pz-header.theme-light .pz-main-link:hover { color: #000; }

        /* Dark theme text */
        .pz-header.theme-dark .pz-main-link { color: rgba(255,255,255,0.88); }
        .pz-header.theme-dark .pz-main-link::after { background: #fff; }
        .pz-header.theme-dark .pz-main-link:hover { color: #fff; }

        /* Active link pip */
        .pz-nav-item.pz-open .pz-main-link::after,
        .pz-nav-item:hover .pz-main-link::after { width: 20px; }



        /* ---- MEGA PANEL — single panel, all columns, right-anchored ---- */
        .pz-mega-panel {
            position: absolute;
            top: calc(var(--pz-h) + 6px);
            right: 0;
            left: auto;
            display: flex;
            gap: 0;
            width: max-content;
            background: rgba(255,255,255,0.97);
            backdrop-filter: blur(20px) saturate(1.5);
            -webkit-backdrop-filter: blur(20px) saturate(1.5);
            border: 1px solid rgba(0,0,0,0.07);
            border-radius: 14px;
            box-shadow: 0 8px 40px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06);
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transform: translateY(-8px);
            transition: opacity var(--pz-smooth), transform var(--pz-smooth), visibility var(--pz-smooth);
        }
        .pz-mega-panel::before {
            content: ''; position: absolute;
            top: -10px; left: 0; width: 100%; height: 14px;
        }
        .pz-nav-main:hover .pz-mega-panel,
        .pz-mega-panel:hover {
            opacity: 1; visibility: visible;
            pointer-events: auto; transform: translateY(0);
        }
        .pz-mega-col {
            padding: 1.4rem 1.5rem;
            min-width: 0;
            width: max-content;
            border-right: 1px solid rgba(0,0,0,0.055);
        }
        .pz-mega-col:last-child { border-right: none; }
        .pz-mega-col-title {
            font-size: 0.68rem; font-weight: 700;
            letter-spacing: 0.12em; text-transform: uppercase;
            color: #b0b0b0; margin-bottom: 0.9rem;
            padding-bottom: 0.6rem;
            border-bottom: 1px solid rgba(0,0,0,0.06);
        }
        .pz-mega-link {
            display: flex; align-items: center; gap: 9px;
            padding: 0.42rem 0.55rem;
            text-decoration: none;
            border-radius: 7px;
            transition: background var(--pz-fast), transform 0.2s var(--pz-ease);
            margin-bottom: 1px;
        }
        .pz-mega-link:hover {
            background: rgba(0,0,0,0.04);
            transform: translateX(3px);
        }
        .pz-mega-link svg { color: #999; transition: color var(--pz-fast); }
        .pz-mega-link:hover svg { color: #111; }
        .pz-mega-label {
            font-size: 0.84rem; font-weight: 500;
            color: #222; white-space: nowrap;
        }
        .pz-mega-link:hover .pz-mega-label { color: #000; }

        /* ---- Hamburger ---- */

        .pz-hamburger {
            display: none;
            flex-direction: column;
            justify-content: center;
            gap: 5px;
            background: none;
            border: none;
            cursor: pointer;
            padding: 8px;
            flex-shrink: 0;
        }
        .pz-hamburger span {
            display: block;
            height: 1.5px;
            border-radius: 2px;
            transition: transform var(--pz-smooth), opacity 0.2s ease, width var(--pz-smooth);
        }
        .pz-hamburger span:nth-child(1) { width: 22px; }
        .pz-hamburger span:nth-child(2) { width: 16px; }
        .pz-hamburger span:nth-child(3) { width: 22px; }

        .pz-header.theme-light .pz-hamburger span { background: #111; }
        .pz-header.theme-dark  .pz-hamburger span { background: #fff; }

        .pz-hamburger.pz-active span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); width: 22px; }
        .pz-hamburger.pz-active span:nth-child(2) { opacity: 0; width: 0; }
        .pz-hamburger.pz-active span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); width: 22px; }

        /* ── Profile button (desktop) ── */
        .pz-profile-item {
            display: flex; align-items: center;
            margin-left: 0.5rem; flex-shrink: 0;
        }
        .pz-profile-btn {
            width: 34px; height: 34px; border-radius: 50%;
            border: 1.5px solid rgba(0,0,0,0.22);
            background: rgba(0,0,0,0.05);
            display: flex; align-items: center; justify-content: center;
            cursor: pointer; padding: 0; flex-shrink: 0;
            transition: background var(--pz-fast), border-color var(--pz-fast),
                        box-shadow var(--pz-fast), transform 0.2s var(--pz-ease);
            color: #111;
        }
        .pz-profile-btn svg { display: block; pointer-events: none; }
        .pz-profile-btn:hover {
            transform: scale(1.1);
            box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
            background: rgba(0,0,0,0.09);
        }
        .pz-header.theme-dark .pz-profile-btn {
            border-color: rgba(255,255,255,0.3);
            background: rgba(255,255,255,0.1);
            color: #fff;
        }
        .pz-header.theme-dark .pz-profile-btn:hover {
            background: rgba(255,255,255,0.18);
            border-color: rgba(255,255,255,0.5);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.1);
        }

        /* Mobile elements hidden on desktop by default */
        .pz-mobile-overlay,
        .pz-mobile-drawer { display: none; }

        /* ── MOBILE ─────────────────────────────────────────────── */
        @media (max-width: 991px) {
        .pz-hamburger { display: flex; }
        .pz-nav-main  { display: none; }
        .pz-profile-item { display: none; }

            /* Backdrop */
            .pz-mobile-overlay {
                display: block;
                position: fixed; inset: 0;
                background: rgba(0,0,0,0.5);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                z-index: 999998;
                opacity: 0; pointer-events: none;
                transition: opacity 0.35s ease;
            }
            .pz-mobile-overlay.pz-active { opacity: 1; pointer-events: auto; }

            /* Full-height drawer from right */
            .pz-mobile-drawer {
                display: flex;
                position: fixed;
                top: 0; right: -100%;
                width: min(300px, 84vw);
                height: 100dvh;
                background: #111;
                z-index: 999999;
                transition: right 0.4s var(--pz-ease);
                display: flex; flex-direction: column;
                box-shadow: -20px 0 60px rgba(0,0,0,0.5);
            }
            .pz-mobile-drawer.pz-active { right: 0; }

            /* Top: logo + close button */
            .pz-mob-header {
                display: flex; align-items: center; justify-content: space-between;
                padding: 0 1.5rem;
                height: 64px; flex-shrink: 0;
                border-bottom: 1px solid rgba(255,255,255,0.07);
            }
            .pz-mob-header img { height: 24px; width: auto; }
            .pz-mob-close {
                width: 34px; height: 34px; border-radius: 8px;
                background: rgba(255,255,255,0.08);
                border: none; cursor: pointer;
                display: flex; align-items: center; justify-content: center;
                color: #fff; transition: background var(--pz-fast);
            }
            .pz-mob-close:hover { background: rgba(255,255,255,0.15); }

            /* Scrollable nav */
            .pz-mob-nav { flex: 1; overflow-y: auto; padding: 1rem 0; }
            .pz-mob-nav::-webkit-scrollbar { width: 3px; }
            .pz-mob-nav::-webkit-scrollbar-track { background: transparent; }
            .pz-mob-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

            /* Section */
            .pz-mobile-section { margin: 0 0.75rem 0.25rem; border-radius: 12px; overflow: hidden; }

            .pz-mobile-section-title {
                display: flex; align-items: center; justify-content: space-between;
                padding: 0.85rem 1rem;
                font-size: 0.72rem; font-weight: 700;
                letter-spacing: 0.1em; text-transform: uppercase;
                color: rgba(255,255,255,0.5); cursor: pointer;
                user-select: none;
                transition: color var(--pz-fast), background var(--pz-fast);
                border-radius: 10px;
            }
            .pz-mobile-section-title:hover { color: #fff; background: rgba(255,255,255,0.05); }
            .pz-mobile-section.pz-open .pz-mobile-section-title { color: #fff; }

            /* Chevron SVG */
            .pz-mobile-chevron {
                width: 18px; height: 18px;
                display: flex; align-items: center; justify-content: center;
                transition: transform 0.28s var(--pz-ease); flex-shrink: 0;
            }
            .pz-mobile-section.pz-open .pz-mobile-chevron { transform: rotate(180deg); }

            /* Sub-links panel */
            .pz-mobile-links {
                max-height: 0; overflow: hidden;
                transition: max-height 0.35s var(--pz-ease);
            }
            .pz-mobile-section.pz-open .pz-mobile-links { max-height: 500px; }

            .pz-mobile-link {
                display: flex; align-items: center; gap: 10px;
                padding: 0.7rem 1rem 0.7rem 1.2rem;
                margin: 1px 0.5rem;
                font-size: 0.88rem; font-weight: 400;
                color: rgba(255,255,255,0.45); text-decoration: none;
                border-radius: 8px;
                transition: color var(--pz-fast), background var(--pz-fast);
                white-space: nowrap;
            }
            .pz-mobile-link svg { opacity: 0.5; flex-shrink: 0; transition: opacity var(--pz-fast); }
            .pz-mobile-link:hover { color: #fff; background: rgba(255,255,255,0.06); }
            .pz-mobile-link:hover svg { opacity: 1; }

            /* Footer: social icons */
            .pz-mob-footer {
                flex-shrink: 0;
                padding: 1rem 1.5rem;
                border-top: 1px solid rgba(255,255,255,0.07);
                display: flex; align-items: center; gap: 4px;
            }
            .pz-mob-footer-label {
                font-size: 0.65rem; font-weight: 600;
                letter-spacing: 0.1em; text-transform: uppercase;
                color: rgba(255,255,255,0.25); margin-right: auto;
            }
            .pz-mob-social {
                display: flex; align-items: center; justify-content: center;
                width: 36px; height: 36px; border-radius: 9px;
                background: rgba(255,255,255,0.06);
                color: rgba(255,255,255,0.45); text-decoration: none;
                transition: background var(--pz-fast), color var(--pz-fast);
            }
            .pz-mob-social:hover { background: rgba(255,255,255,0.14); color: #fff; }
            .pz-mob-social svg { display: block; }
        }
    `;

    // ============================================================
    // 3. HTML STRUCTURE
    // ============================================================
    const profileIcons = {
        "fa-user-plus": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`,
        "fa-right-to-bracket": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"/></svg>`,
        "fa-file-lines": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`,
        "fa-shield-halved": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12V11c0 4.52-3.08 8.74-7 9.93V3.18z"/></svg>`,
    };


    const profileCol = `
        <div class="pz-mega-col pz-profile-col">
            <div class="pz-mega-col-title">Account</div>
            ${profileData.map(item => `
                <a href="${item.href}" class="pz-mega-link">
                    ${profileIcons[item.icon] || ''}
                    <span class="pz-mega-label">${item.label}</span>
                </a>
            `).join('')}
        </div>
    `;

    const megaCols = navData.map(item => `
        <div class="pz-mega-col">
            <div class="pz-mega-col-title">${item.title}</div>
            ${item.subLinks.map(sub => `
                <a href="#" class="pz-mega-link">
                    ${sub.icon}
                    <span class="pz-mega-label">${sub.label}</span>
                </a>
            `).join('')}
        </div>
    `).join('');

    const desktopNavHTML = navData.map(item => `
        <div class="pz-nav-item">
            <a href="#" class="pz-main-link">${item.title}</a>
        </div>
    `).join('') + `<div class="pz-nav-item pz-profile-item"><button class="pz-profile-btn" aria-label="Account"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2h19.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z"/></svg></button></div>` + `<div class="pz-mega-panel">${megaCols}${profileCol}</div>`;

    const mobSections = navData.map(item => `
        <div class="pz-mobile-section">
            <div class="pz-mobile-section-title">
                <span>${item.title}</span>
                <span class="pz-mobile-chevron"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
            </div>
            <div class="pz-mobile-links">
                ${item.subLinks.map(sub => `<a href="#" class="pz-mobile-link">${sub.micon}${sub.label}</a>`).join('')}
            </div>
        </div>
    `).join('');


    const mobProfileSection = `
        <div class="pz-mobile-section">
            <div class="pz-mobile-section-title">
                <span>Account</span>
                <span class="pz-mobile-chevron"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
            </div>
            <div class="pz-mobile-links">
                ${profileData.map(item => `
                    <a href="${item.href}" class="pz-mobile-link">
                        ${profileIcons[item.icon] || ''}
                        ${item.label}
                    </a>
                `).join('')}
            </div>
        </div>
    `;
    const mobileDrawerHTML = `
        <div class="pz-mob-header">
            <img src="${logos.dark}" alt="PhotoZone Graphy" />
            <button class="pz-mob-close" id="pzMobClose" aria-label="Close menu"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pz-mob-nav">
            ${mobSections}${mobProfileSection}
        </div>
        <div class="pz-mob-footer">
            <span class="pz-mob-footer-label">Follow</span>
            <a href="https://github.com" target="_blank" rel="noopener" class="pz-mob-social" aria-label="GitHub"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z"/></svg></a>
            <a href="https://instagram.com" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg></a>
            <a href="https://facebook.com" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Facebook"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg></a>
            <a href="https://linkedin.com" target="_blank" rel="noopener" class="pz-mob-social" aria-label="LinkedIn"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
        </div>
    `;

    const headerHTML = `
        <div class="pz-nav-container">
            <a href="/" class="pz-logo">
                <div class="pz-logo-wrap">
                    <img src="${logos.light}" alt="PhotoZone Graphy" class="pz-logo-img pz-logo-light" />
                    <img src="${logos.dark}"  alt="PhotoZone Graphy" class="pz-logo-img pz-logo-dark"  />
                </div>
            </a>

            <nav class="pz-nav-main" aria-label="Main navigation">
                ${desktopNavHTML}
            </nav>

            <button class="pz-hamburger" aria-label="Toggle menu" aria-expanded="false">
                <span></span><span></span><span></span>
            </button>
        </div>
    `;

    // ============================================================
    // 4. INJECT
    // ============================================================
    const initNavbar = () => {
        // Inject styles
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        // Google Font


        // Header element
        const header = document.createElement('header');
        header.className = 'pz-header theme-light';
        header.innerHTML = headerHTML;
        document.body.prepend(header);

        // Spacer so page content doesn't hide under fixed nav
        const spacer = document.createElement('div');
        spacer.style.cssText = `height: 64px; display: block;`;
        document.body.insertBefore(spacer, header.nextSibling);

        // Mobile overlay + drawer
        const overlay = document.createElement('div');
        overlay.className = 'pz-mobile-overlay';
        document.body.appendChild(overlay);

        const drawer = document.createElement('div');
        drawer.className = 'pz-mobile-drawer';
        drawer.innerHTML = mobileDrawerHTML;
        document.body.appendChild(drawer);

        // ============================================================
        // 5. SECTION-AWARE COLOR DETECTION
        // ============================================================
        /**
         * Sample a small horizontal strip at Y = navHeight/2 of the
         * visible area to determine the luminance of what's behind the navbar.
         * Strategy: Collect all elements whose bounding box overlaps
         * the navbar's centre-line, read their computed background-color,
         * blend them top-to-bottom and compute relative luminance.
         */

        let currentTheme = 'light';

        const getLuminance = (r, g, b) => {
            const sRGB = [r, g, b].map(v => {
                v /= 255;
                return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
        };

        const parseColor = (colorStr) => {
            if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return null;
            const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (!m) return null;
            const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
            if (alpha < 0.05) return null; // nearly transparent — skip
            return { r: +m[1], g: +m[2], b: +m[3], a: alpha };
        };

        const blendOnWhite = (colors) => {
            // Composite color list (front to back) onto white
            let r = 255, g = 255, b = 255;
            for (let i = colors.length - 1; i >= 0; i--) {
                const c = colors[i];
                const a = c.a;
                r = c.r * a + r * (1 - a);
                g = c.g * a + g * (1 - a);
                b = c.b * a + b * (1 - a);
            }
            return { r, g, b };
        };

        const detectTheme = () => {
            const navH = parseInt(getComputedStyle(header).height) || 64;
            const sampleY = window.scrollY + navH * 0.5;

            // Walk the DOM and collect elements whose bbox vertically overlaps sampleY
            const all = document.body.querySelectorAll('*');
            const colors = [];

            for (let el of all) {
                // Skip the navbar itself
                if (header.contains(el) || el === header) continue;
                if (el === spacer || el === overlay || el === drawer) continue;

                const rect = el.getBoundingClientRect();
                const absTop    = rect.top + window.scrollY;
                const absBottom = rect.bottom + window.scrollY;

                // Must straddle the sample line
                if (absTop > sampleY || absBottom < sampleY) continue;

                // Must span the full width (rough heuristic for section-level elements)
                if (rect.width < window.innerWidth * 0.4) continue;

                const bg = window.getComputedStyle(el).backgroundColor;
                const parsed = parseColor(bg);
                if (parsed) colors.push(parsed);
            }

            let lum;
            if (colors.length === 0) {
                // Fallback: check body
                const bodyBg = parseColor(window.getComputedStyle(document.body).backgroundColor);
                lum = bodyBg ? getLuminance(bodyBg.r, bodyBg.g, bodyBg.b) : 1;
            } else {
                const blended = blendOnWhite(colors);
                lum = getLuminance(blended.r, blended.g, blended.b);
            }

            // Luminance threshold: >0.35 = light background, ≤0.35 = dark background
            const newTheme = lum > 0.35 ? 'light' : 'dark';

            if (newTheme !== currentTheme) {
                currentTheme = newTheme;
                header.classList.remove('theme-light', 'theme-dark');
                header.classList.add(`theme-${newTheme}`);
            }
        };

        // Run detection frequently but efficiently
        let ticking = false;
        const onScroll = () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    detectTheme();
                    // Scrolled glass effect
                    if (window.scrollY > 10) {
                        header.classList.add('pz-scrolled');
                    } else {
                        header.classList.remove('pz-scrolled');
                    }
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        detectTheme(); // Initial run

        // Re-detect after images / fonts load (they may affect section heights)
        window.addEventListener('load', detectTheme);

        // Mega panel is CSS :hover driven — no JS needed for desktop open/close

        // Close on outside click (accessibility)
        document.addEventListener('click', (e) => {
            if (!header.contains(e.target)) {
                header.querySelectorAll('.pz-nav-item').forEach(i => i.classList.remove('pz-open'));
            }
        });

        // ============================================================
        // 7. MOBILE MENU
        // ============================================================
        const hamburger = header.querySelector('.pz-hamburger');

        // Hide/show Tawk.to so it doesn't overlap the drawer
        const tawkHide = () => { try { Tawk_API.hideWidget(); } catch(e){} };
        const tawkShow = () => { try { Tawk_API.showWidget(); } catch(e){} };

        const closeMobile = () => {
            hamburger.classList.remove('pz-active');
            hamburger.setAttribute('aria-expanded', 'false');
            overlay.classList.remove('pz-active');
            drawer.classList.remove('pz-active');
            document.body.style.overflow = '';
            tawkShow();
        };

        hamburger.addEventListener('click', () => {
            const isOpen = drawer.classList.contains('pz-active');
            if (isOpen) {
                closeMobile();
            } else {
                hamburger.classList.add('pz-active');
                hamburger.setAttribute('aria-expanded', 'true');
                overlay.classList.add('pz-active');
                drawer.classList.add('pz-active');
                document.body.style.overflow = 'hidden';
                tawkHide();
            }
        });

        overlay.addEventListener('click', closeMobile);

        // Close button inside drawer
        const mobCloseBtn = drawer.querySelector('#pzMobClose');
        if (mobCloseBtn) mobCloseBtn.addEventListener('click', closeMobile);

        // Accordion in drawer
        const mobileSections = drawer.querySelectorAll('.pz-mobile-section');
        mobileSections.forEach(section => {
            const title = section.querySelector('.pz-mobile-section-title');
            title.addEventListener('click', () => {
                const isOpen = section.classList.contains('pz-open');
                mobileSections.forEach(s => s.classList.remove('pz-open'));
                if (!isOpen) section.classList.add('pz-open');
            });
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth >= 992) closeMobile();
        });

        // Close mobile on link click
        drawer.querySelectorAll('.pz-mobile-link').forEach(link => {
            link.addEventListener('click', closeMobile);
        });
    };

    // ============================================================
    // 8. BOOT
    // ============================================================
    // ── Global helpers for page modals ──────────────────────────
    // Call window.pzNavHide() when opening a modal, pzNavShow() when closing
    window.pzNavHide = () => header.classList.add('pz-behind');
    window.pzNavShow = () => header.classList.remove('pz-behind');

    // Auto-detect: watch for any element gaining a class containing 'open','modal','active'
    // on elements with high z-index — MutationObserver approach
    const _pzObserver = new MutationObserver(() => {
        // Check if any modal/lightbox is open on the page
        const modalOpen = document.querySelector(
            '.modal.open, .modal[style*="flex"], .lightbox.open, [data-modal="open"], .fancybox-active'
        );
        if (modalOpen) {
            header.classList.add('pz-behind');
        } else {
            header.classList.remove('pz-behind');
        }
    });
    _pzObserver.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavbar);
    } else {
        initNavbar();
    }

})();
