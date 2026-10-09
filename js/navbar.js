(function () {
  'use strict';

  const ICONS = {
    star: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`,
    gallery: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4l2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm.5 5v5.25l4.5 2.67-.75 1.23L11 13V7h1.5z"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>`,
    archive: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z"/></svg>`,
    clipboard: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm4 14H8v-2h8v2zm0-4H8v-2h8v2zm0-4H8V7h8v2z"/></svg>`,
    medal: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm-1 7.93V14h2v1.93c-.32.04-.66.07-1 .07s-.68-.03-1-.07zm2-9.86V4h-2v2.07C8.61 6.57 7 8.6 7 11v1l-2 2v-4C5 6.48 8.13 3 12 3s7 3.48 7 7v4l-2-2v-1c0-2.4-1.61-4.43-4-4.93z"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`,
    gavel: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h12v2H1zM5.245 8.07l2.83-2.827 14.14 14.142-2.828 2.828zM12.317 1l5.657 5.656-2.83 2.83-5.655-5.657zM3.825 9.485l5.657 5.657-2.828 2.828-5.657-5.657z"/></svg>`,
    badge: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm4.5 8.5c0-1.5-2-2.75-4.5-2.75S7.5 14.5 7.5 16v.7A8.7 8.7 0 0 0 12 18.5a8.7 8.7 0 0 0 4.5-1.8V16z"/></svg>`,
    megaphone: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 8H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1v5l4-3.14V16h3l6 4V4l-6 4zm7 4c0-1.85-.79-3.55-2-4.9v9.8c1.21-1.35 2-3.05 2-4.9z"/></svg>`,
    group: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`,
    results: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>`,
    pdf: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z"/></svg>`,
    img2pdf: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-4.5-4.5l-2.5 3.01L9 16l-3 4h12l-3.5-4.5z"/></svg>`,
    compress: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4V4H6v3H4v2zm10-5h-2v5h4V7h-2V4zM4 15h2v3h2v-5H4v2zm12 3v-3h4v-2h-4V8h-2v10h2z"/></svg>`,
    eraser: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.24 3.56l4.24 4.24c.78.78.78 2.05 0 2.83L11.46 19.6c-.78.78-2.05.78-2.83 0l-8.48-8.48c-.78-.78-.78-2.05 0-2.83L9.17 0l7.07 7.07zM6.69 18.07l-5.66-5.66L3.5 10l5.66 5.66 1.17-1.17L4.66 9.83l1.41-1.41 5.66 5.66 1.17-1.17L7.24 8.24l1.41-1.41 5.66 5.66 3.54-3.54-4.24-4.24-8.48 8.48 8.48 8.48 1.06-1.06z"/></svg>`,
    qr: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 7h2v2h-2V7zm0 4h2v6h-2v-6zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z"/></svg>`,
    team: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>`,
    doc: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`,
    privacy: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>`,
    person: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>`,
    analytics: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>`,
    person_add: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`,
    login: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>`,
    certificate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="14" rx="2" ry="2"/><path d="M8 21h8"/><path d="M12 17v4"/><path d="M9 9l2 2 4-4"/></svg>',
    pricing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/><text x="14" y="15" text-anchor="middle" font-size="8" font-weight="bold" fill="currentColor">$</text></svg >',
    chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  };

  const icon = (key, size = 13, extraStyle = '') =>
    `<span style="display:inline-flex;align-items:center;flex-shrink:0;width:${size}px;height:${size}px;${extraStyle}">${ICONS[key] || ''}</span>`;

  const navData = [
    {
      title: "Gallery",
      subLinks: [
        { label: "Curated Gallery", href: "/curated_gallery", iconKey: "star" },
        { label: "General Gallery", href: "/gallery", iconKey: "gallery" },
        { label: "Initial Gallery", href: "/Gallery", iconKey: "clock" },
        { label: "Upload Image", href: "/upload_image", iconKey: "upload" },
      ]
    },
    {
      title: "Contests",
      subLinks: [
        { label: "Active Contests", href: "/contests", iconKey: "trophy" },
        { label: "Contest Archives", href: "/archives", iconKey: "archive" },
        { label: "Contest Results", href: "/merit_list", iconKey: "clipboard" },
        { label: "Recent Merit List", href: "/merit-list/the-global-exposure", iconKey: "medal" },
      ]
    },
    {
      title: "Community",
      subLinks: [
        { label: "Search Photographers", href: "/photographers", iconKey: "search" },
        { label: "Jury Panel", href: "/Juror", iconKey: "gavel" },
        { label: "Staff Members", href: "/staff", iconKey: "badge" },
        { label: "Ambassadors", href: "/amb", iconKey: "megaphone" },
        { label: "Full Team", href: "/Team", iconKey: "group" },
      ]
    },
    {
      title: "Certificates",
      subLinks: [
        { label: "Claim Certificate", href: "/certificates/claim", iconKey: "shield" },
        { label: "Verify Certificate", href: "/certificates/verify", iconKey: "check" },
        { label: "Merit List", href: "/merit_list", iconKey: "results" },
      ]
    },
    {
      title: "Tools",
      subLinks: [
        { label: "PDF to Image", href: "/tools/converter/pdf2img", iconKey: "pdf" },
        { label: "Image to PDF", href: "/tools/converter/img2pdf", iconKey: "img2pdf" },
        { label: "Image Compressor", href: "/tools/imagecompressor", iconKey: "compress" },
        { label: "AI Background Remover", href: "/tools/bg-remover", iconKey: "eraser" },
        { label: "QR Code Generator", href: "/tools/qr-generator", iconKey: "qr" },
        { label: "EXIF Extractor", href: "/tools/exif-extractor", iconKey: "info" },
      ]
    },
    {
      title: "About",
      subLinks: [
        { label: "Our Story", href: "/about", iconKey: "book" },
        { label: "Our Team", href: "/Team", iconKey: "team" },
        { label: "Contact Us", href: "/contact", iconKey: "mail" },
        { label: "Terms & Conditions", href: "/legal/terms", iconKey: "doc" },
        { label: "Privacy Policy", href: "/legal/privacy-policy", iconKey: "privacy" },
      ]
    }
  ];

  const profileData = [
    { label: "My Profile", href: "/profile/", iconKey: "person" },
    { label: "Upload Image", href: "/upload_image", iconKey: "upload" },
    { label: "My Analytics", href: "/profile-analytics", iconKey: "analytics" },
    { label: "My Certificates", href: "/certificates/my_certificates", iconKey: "certificate" },
    { label: "Search Profile", href: "/search", iconKey: "search" },
    { label: "Sign Up", href: "/auth/signup", iconKey: "person_add" },
    { label: "Pricing", href: "/membership", iconKey: "pricing" },
    { label: "Log In", href: "/auth/login", iconKey: "login" },
    { label: "Apply", href: "/apply", iconKey: "send" },
  ];

  const logos = {
    light: "https://img.photozonegraphy.com/assets/dark_logo.png",
    dark: "https://img.photozonegraphy.com/assets/light_logo.png"
  };

  const addResourceHints = () => {
    const frag = document.createDocumentFragment();
    ['dns-prefetch', 'preconnect'].forEach(rel => {
      const l = document.createElement('link');
      l.rel = rel; l.href = 'https://img.photozonegraphy.com';
      if (rel === 'preconnect') l.crossOrigin = 'anonymous';
      frag.appendChild(l);
    });
    [logos.light, logos.dark].forEach(url => {
      const l = document.createElement('link');
      l.rel = 'preload'; l.as = 'image'; l.href = url; l.fetchPriority = 'high';
      frag.appendChild(l);
    });
    document.head.appendChild(frag);
  };

  const css = `
        :root {
            --pz-h: 64px;
            --pz-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --pz-fast: 0.18s ease;
            --pz-smooth: 0.32s var(--pz-ease);
        }
        .pz-header.pz-behind { z-index: 0 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .pz-header {
            position: fixed; top: 0; left: 0; width: 100%;
            z-index: 100; height: var(--pz-h);
            transition: background var(--pz-smooth), border-color var(--pz-smooth), backdrop-filter var(--pz-smooth), box-shadow var(--pz-smooth);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
            border-bottom: 1px solid transparent;
            will-change: background, border-color;
        }
        .pz-header.pz-scrolled.theme-light { box-shadow: 0 2px 20px rgba(0,0,0,0.32); }
        .pz-header.pz-scrolled.theme-dark  { box-shadow: 0 2px 20px rgba(0,0,0,0.36); }
        .pz-header.theme-light {
            background: rgba(255,255,255,0.18) !important;
            backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
            border-bottom-color: rgba(0,0,0,0.06) !important;
        }
        .pz-header.theme-dark {
            background: rgba(0,0,0,0.18) !important;
            backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
            border-bottom-color: rgba(255,255,255,0.06) !important;
        }
        .pz-nav-container {
            width: 100%; height: var(--pz-h); max-width: 100vw;
            display: flex; align-items: center; justify-content: space-between;
            padding: 0 clamp(16px, 4vw, 52px); position: relative;
            box-sizing: border-box;
        }
        .pz-logo { display: flex; align-items: center; text-decoration: none; flex-shrink: 0; }
        .pz-logo-wrap { position: relative; display: flex; align-items: center; min-width: 120px; }
        .pz-logo-img { height: 28px; width: auto; display: block; transition: opacity 0.28s ease; }
        .pz-logo-img.pz-logo-dark { position: absolute; left: 0; top: 50%; transform: translateY(-50%); }
        .pz-header.theme-light .pz-logo-img.pz-logo-light { opacity: 1; }
        .pz-header.theme-light .pz-logo-img.pz-logo-dark  { opacity: 0; }
        .pz-header.theme-dark  .pz-logo-img.pz-logo-light { opacity: 0; }
        .pz-header.theme-dark  .pz-logo-img.pz-logo-dark  { opacity: 1; }
        .pz-nav-main { display: flex; align-items: center; gap: 0.25rem; height: var(--pz-h); position: relative; }
        .pz-nav-item { display: flex; align-items: center; height: var(--pz-h); }
        .pz-main-link {
            text-decoration: none; font-size: 0.8rem; font-weight: 600;
            letter-spacing: 0.08em; text-transform: uppercase;
            padding: 0 1rem; height: 100%; display: flex; align-items: center;
            cursor: pointer; white-space: nowrap; transition: color var(--pz-fast); position: relative;
        }
        .pz-main-link::after {
            content: ''; position: absolute; bottom: 14px; left: 50%;
            width: 0; height: 2px; border-radius: 2px;
            transform: translateX(-50%); transition: width var(--pz-smooth);
        }
        .pz-header.theme-light .pz-main-link { color: #111; }
        .pz-header.theme-light .pz-main-link::after { background: #111; }
        .pz-header.theme-dark  .pz-main-link { color: rgba(255,255,255,0.88); }
        .pz-header.theme-dark  .pz-main-link::after { background: #fff; }
        .pz-nav-item:hover .pz-main-link::after { width: 0; }

.pz-mega-panel-wrap {
    position: fixed; top: var(--pz-h); left: 0;
    padding-top: 10px; margin-top: -10px;
    opacity: 0; visibility: hidden; pointer-events: none;
    transition: opacity var(--pz-smooth), visibility var(--pz-smooth);
}
.pz-mega-panel {
    display: flex; gap: 0; width: max-content;
    max-width: calc(100vw - 24px);
    background: rgba(255,255,255,0.92);
    backdrop-filter: blur(24px) saturate(1.6); -webkit-backdrop-filter: blur(24px) saturate(1.6);
    border: 1px solid rgba(0,0,0,0.13); border-radius: 14px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.28), 0 12px 28px rgba(0,0,0,0.43), 0 32px 64px rgba(0,0,0,0.10);
    transform: translateY(-4px) scale(0.995); transform-origin: top right;
    transition: transform var(--pz-smooth);
    box-sizing: border-box;
    overflow-x: auto;
}
.pz-nav-main:hover .pz-mega-panel-wrap, .pz-mega-panel-wrap:hover {
            opacity: 1; visibility: visible; pointer-events: auto;
        }
        .pz-nav-main:hover .pz-mega-panel, .pz-mega-panel-wrap:hover .pz-mega-panel {
            transform: translateY(0) scale(1);
        }
        .pz-nav-main.pz-pinned .pz-mega-panel-wrap {
            opacity: 1; visibility: visible; pointer-events: auto;
        }
        .pz-nav-main.pz-pinned .pz-mega-panel {
            transform: translateY(0) scale(1);
        }
        .pz-mega-col { padding: 1.4rem 1.5rem; min-width: 0; width: max-content; border-right: 1px solid rgba(0,0,0,0.055); }
        .pz-mega-col:last-child { border-right: none; }
        .pz-mega-col-title {
            font-size: 0.68rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
            color: #b0b0b0; margin-bottom: 0.9rem; padding-bottom: 0.6rem; border-bottom: 1px solid rgba(0,0,0,0.06);
        }
        .pz-mega-link {
            display: flex; align-items: center; gap: 9px; padding: 0.42rem 0.55rem;
            text-decoration: none; border-radius: 7px;
            transition: background var(--pz-fast), transform 0.2s var(--pz-ease); margin-bottom: 1px;
        }
        .pz-mega-link:hover { background: rgba(0,0,0,0.04); transform: translateX(3px); }
        .pz-mega-link svg { color: #999; transition: color var(--pz-fast); }
        .pz-mega-link:hover svg { color: #111; }
        .pz-mega-label { font-size: 0.84rem; font-weight: 500; color: #222; white-space: nowrap; }
        .pz-mega-link:hover .pz-mega-label { color: #000; }
        .pz-profile-item { display: flex; align-items: center; margin-left: 0.5rem; flex-shrink: 0; }
        .pz-profile-btn {
            width: 34px; height: 34px; border-radius: 50%;
            border: 1.5px solid rgba(0,0,0,0.22); background: rgba(0,0,0,0.05);
            display: flex; align-items: center; justify-content: center;
            cursor: pointer; padding: 0; flex-shrink: 0; color: #000;
            transition: background var(--pz-fast), border-color var(--pz-fast), box-shadow var(--pz-fast), transform 0.2s var(--pz-ease);
        }
            .pz-search-wrap { position: relative; flex: 1; max-width: 340px; margin: 0 1.25rem; min-width: 0; }
.pz-search-input {
    width: 100%; height: 38px; border-radius: 10px; box-sizing: border-box;
    padding: 0 14px; font-size: 0.85rem; font-family: inherit;
    border: 1.5px solid rgba(0,0,0,0.14); background: rgba(0,0,0,0.04); color: #111;
    outline: none; transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
}
.pz-search-input::placeholder { color: rgba(0,0,0,0.4); }
.pz-header.theme-dark .pz-search-input { border-color: rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); color: #fff; }
.pz-header.theme-dark .pz-search-input::placeholder { color: rgba(255,255,255,0.4); }
.pz-search-input:focus,
.pz-search-input.pz-has-value {
    border-color: #0b6e5c;
    box-shadow: 0 0 0 3px rgba(11,110,92,0.25), 0 0 14px rgba(11,110,92,0.55);
}
.pz-search-results {
    position: absolute; top: calc(100% + 8px); left: 0; right: 0;
    background: rgba(255,255,255,0.97); backdrop-filter: blur(20px);
    border: 1px solid rgba(0,0,0,0.1); border-radius: 12px;
    box-shadow: 0 8px 30px rgba(0,0,0,0.25);
    max-height: 320px; overflow-y: auto; display: none; z-index: 50;
}
.pz-search-results.pz-open { display: block; }
.pz-search-result-item {
    display: flex; align-items: center; gap: 10px; padding: 0.6rem 0.9rem;
    text-decoration: none; color: #222; font-size: 0.85rem; transition: background .15s ease;
}
.pz-search-result-item:hover, .pz-search-result-item.pz-active { background: rgba(11,110,92,0.08); }
.pz-search-no-results { padding: 0.8rem 0.9rem; font-size: 0.82rem; color: #999; }
.pz-search-result-item .pz-search-result-type { margin-left: auto; font-size: 0.68rem; color: #aaa; text-transform: uppercase; letter-spacing: 0.05em; flex-shrink: 0; }
.pz-highlight-flash {
    animation: pzFlash 1.6s ease;
    border-radius: 4px;
}
@keyframes pzFlash {
    0%, 100% { background: transparent; }
    15% { background: rgba(11,110,92,0.28); }
}
@media (max-width: 991px) { .pz-search-wrap { display: none; } }
        .pz-profile-btn:hover { transform: scale(1.1); box-shadow: 0 0 0 3px rgba(0,0,0,0.08); background: rgba(0,0,0,0.09); }
        .pz-header.theme-dark .pz-profile-btn { border-color: rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); color: #fff; }
        .pz-header.theme-dark .pz-profile-btn:hover { background: rgba(255,255,255,0.18); border-color: rgba(255,255,255,0.5); box-shadow: 0 0 0 3px rgba(255,255,255,0.1); }
        .pz-hamburger { display: none; flex-direction: column; justify-content: center; gap: 5px; background: none; border: none; cursor: pointer; padding: 8px; flex-shrink: 0; }
        .pz-hamburger span { display: block; height: 1.5px; border-radius: 2px; transition: transform var(--pz-smooth), opacity 0.2s ease, width var(--pz-smooth); }
        .pz-hamburger span:nth-child(1) { width: 22px; }
        .pz-hamburger span:nth-child(2) { width: 16px; }
        .pz-hamburger span:nth-child(3) { width: 22px; }
        .pz-header.theme-light .pz-hamburger span { background: #111; }
        .pz-header.theme-dark  .pz-hamburger span { background: #fff; }
        .pz-hamburger.pz-active span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); width: 22px; }
        .pz-hamburger.pz-active span:nth-child(2) { opacity: 0; width: 0; }
        .pz-hamburger.pz-active span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); width: 22px; }
        .pz-mobile-overlay, .pz-mobile-drawer { display: none; }
        @media (max-width: 991px) {
            .pz-hamburger { display: flex; }
            .pz-nav-main  { display: none; }
            .pz-profile-item { display: none; }
            .pz-mobile-overlay {
                display: block; position: fixed; inset: 0;
                background: rgba(0,0,0,0.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
                z-index: 999998; opacity: 0; pointer-events: none; transition: opacity 0.32s ease;
            }
            .pz-mobile-overlay.pz-active { opacity: 1; pointer-events: auto; }
            .pz-mobile-drawer {
                display: flex; position: fixed; top: 0; right: -100%;
                width: min(300px, 84vw); height: 100dvh; background: #111;
                z-index: 999999; transition: right 0.4s var(--pz-ease);
                flex-direction: column; box-shadow: -20px 0 60px rgba(0,0,0,0.5);
            }
            .pz-mobile-drawer.pz-active { right: 0; }
            .pz-mob-header {
                display: flex; align-items: center; justify-content: space-between;
                padding: 0 1.5rem; height: 64px; flex-shrink: 0; border-bottom: 1px solid rgba(255,255,255,0.07);
            }
            .pz-mob-header img { height: 24px; width: auto; }
            .pz-mob-close {
                width: 34px; height: 34px; border-radius: 8px; background: rgba(255,255,255,0.08);
                border: none; cursor: pointer; display: flex; align-items: center; justify-content: center;
                color: #fff; transition: background var(--pz-fast);
            }
            .pz-mob-close:hover { background: rgba(255,255,255,0.15); }
            .pz-mob-nav { flex: 1; overflow-y: auto; padding: 1rem 0; }
            .pz-mob-nav::-webkit-scrollbar { width: 3px; }
            .pz-mob-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
            .pz-mobile-section { margin: 0 0.75rem 0.25rem; border-radius: 12px; overflow: hidden; }
            .pz-mobile-section-title {
                display: flex; align-items: center; justify-content: space-between;
                padding: 0.85rem 1rem; font-size: 0.72rem; font-weight: 700;
                letter-spacing: 0.1em; text-transform: uppercase; color: rgba(255,255,255,0.5);
                cursor: pointer; user-select: none;
                transition: color var(--pz-fast), background var(--pz-fast); border-radius: 10px;
            }
            .pz-mobile-section-title:hover { color: #fff; background: rgba(255,255,255,0.05); }
            .pz-mobile-section.pz-open .pz-mobile-section-title { color: #fff; }
            .pz-mobile-chevron { width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; transition: transform 0.28s var(--pz-ease); flex-shrink: 0; }
            .pz-mobile-section.pz-open .pz-mobile-chevron { transform: rotate(180deg); }
            .pz-mobile-links { max-height: 0; overflow: hidden; transition: max-height 0.35s var(--pz-ease); }
            .pz-mobile-section.pz-open .pz-mobile-links { max-height: 500px; }
            .pz-mobile-link {
                display: flex; align-items: center; gap: 10px;
                padding: 0.7rem 1rem 0.7rem 1.2rem; margin: 1px 0.5rem;
                font-size: 0.88rem; font-weight: 400; color: rgba(255,255,255,0.45);
                text-decoration: none; border-radius: 8px;
                transition: color var(--pz-fast), background var(--pz-fast);
            }
            .pz-mobile-link span { opacity: 0.5; flex-shrink: 0; transition: opacity var(--pz-fast); }
            .pz-mobile-link:hover { color: #fff; background: rgba(255,255,255,0.06); }
            .pz-mobile-link:hover span { opacity: 1; }
            .pz-mob-footer {
                flex-shrink: 0; padding: 1rem 1.5rem; border-top: 1px solid rgba(255,255,255,0.07);
                display: flex; align-items: center; gap: 4px;
            }
            .pz-mob-footer-label { font-size: 0.65rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(255,255,255,0.25); margin-right: auto; }
            .pz-mob-social {
                display: flex; align-items: center; justify-content: center;
                width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.06);
                color: rgba(255,255,255,0.45); text-decoration: none; transition: background var(--pz-fast), color var(--pz-fast);
            }
            .pz-mob-social:hover { background: rgba(255,255,255,0.14); color: #fff; }
            .pz-mob-social svg { display: block; }
        }

    `;

  const megaLink = (sub) =>
    `<a href="${sub.href}" class="pz-mega-link">${icon(sub.iconKey)}<span class="pz-mega-label">${sub.label}</span></a>`;

  const profileCol = `
        <div class="pz-mega-col">
            <div class="pz-mega-col-title">Account</div>
            ${profileData.map(megaLink).join('')}
        </div>`;

  const megaCols = navData.map(item => `
        <div class="pz-mega-col">
            <div class="pz-mega-col-title">${item.title}</div>
            ${item.subLinks.map(megaLink).join('')}
        </div>`).join('');

  const desktopNavHTML = navData.map(item =>
    `<div class="pz-nav-item"><span class="pz-main-link" role="button" tabindex="0">${item.title}</span></div>`
  ).join('')
    + `<div class="pz-nav-item pz-profile-item"><button class="pz-profile-btn" aria-label="Account">${icon('person', 16)}</button></div>`
    + `<div class="pz-mega-panel-wrap"><div class="pz-mega-panel">${megaCols}${profileCol}</div></div>`;

  const mobileLink = (sub) =>
    `<a href="${sub.href}" class="pz-mobile-link">${icon(sub.iconKey, 14, 'opacity:0.45;margin-right:2px')}${sub.label}</a>`;

  const mobSections = [...navData, { title: "Account", subLinks: profileData }].map(item => `
        <div class="pz-mobile-section">
            <div class="pz-mobile-section-title">
                <span>${item.title}</span>
                <span class="pz-mobile-chevron">${ICONS.chevron}</span>
            </div>
            <div class="pz-mobile-links">${item.subLinks.map(mobileLink).join('')}</div>
        </div>`).join('');

  const mobileDrawerHTML = `
        <div class="pz-mob-header">
            <img src="${logos.dark}" alt="PhotoZone Graphy" />
            <button class="pz-mob-close" id="pzMobClose" aria-label="Close menu"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pz-mob-nav">${mobSections}</div>
        <div class="pz-mob-footer">
            <span class="pz-mob-footer-label">Follow</span>
            <a href="https://github.com/photozonegraphy-org" target="_blank" rel="noopener" class="pz-mob-social" aria-label="GitHub"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z"/></svg></a>
            <a href="https://instagram.com/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg></a>
            <a href="https://www.facebook.com/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Facebook"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg></a>
            <a href="https://www.linkedin.com/company/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="LinkedIn"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
        </div>`;

  const headerHTML = `
        <div class="pz-nav-container">
            <a href="/" class="pz-logo">
                <div class="pz-logo-wrap">
                    <img src="${logos.light}" alt="PhotoZone Graphy" class="pz-logo-img pz-logo-light" fetchpriority="high" loading="eager" decoding="async" />
                    <img src="${logos.dark}"  alt="PhotoZone Graphy" class="pz-logo-img pz-logo-dark"  fetchpriority="high" loading="eager" decoding="async" />
                </div>
            </a>
            <div class="pz-search-wrap">
    <input type="text" class="pz-search-input" id="pzSearchInput" placeholder="Search..." autocomplete="off" />
    <div class="pz-search-results" id="pzSearchResults"></div>
</div>
            <nav class="pz-nav-main" aria-label="Main navigation">${desktopNavHTML}</nav>
            <button class="pz-hamburger" aria-label="Toggle menu" aria-expanded="false">
                <span></span><span></span><span></span>
            </button>
        </div>`;

  const parseRgba = (str) => {
    if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return null;
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
    if (a < 0.05) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a };
  };

  const parseLuminance = (str) => {
    const p = parseRgba(str);
    return p ? toLuminance(p.r, p.g, p.b) : null;
  };

  const toLuminance = (r, g, b) => {
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };

  const detectBgLuminance = (header) => {
    const W = window.innerWidth;
    const H = 64;
    const sampleY = Math.round(window.scrollY + H * 0.5);
    const allEls = Array.from(document.body.querySelectorAll('*'));
    const candidates = [];
    for (const el of allEls) {
      if (el === header || header.contains(el)) continue;
      const style = getComputedStyle(el);
      const bg = style.backgroundColor;
      const bgImg = style.backgroundImage;
      if ((!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') && bgImg === 'none') continue;
      const rect = el.getBoundingClientRect();
      const absTop = rect.top + window.scrollY;
      const absBot = rect.bottom + window.scrollY;
      if (absTop > sampleY || absBot < sampleY) continue;
      if (rect.width < W * 0.5) continue;
      candidates.push({ el, bg, bgImg, zIndex: parseInt(style.zIndex) || 0 });
    }

    if (candidates.length === 0) {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      return parseLuminance(bodyBg) ?? 1.0;
    }

    let r = 255, g = 255, b = 255;
    for (const c of candidates) {
      if (c.bgImg && c.bgImg !== 'none') {
        const imgMatch = c.bgImg.match(/url\(["']?([^"')]+)["']?\)/);
        if (imgMatch) return null;
      }
      const parsed = parseRgba(c.bg);
      if (!parsed) continue;
      const a = parsed.a;
      r = parsed.r * a + r * (1 - a);
      g = parsed.g * a + g * (1 - a);
      b = parsed.b * a + b * (1 - a);
    }
    return toLuminance(r, g, b);
  };

  const samplePixelLuminance = (header) => {
    try {
      const W = window.innerWidth;
      const points = [0.1, 0.25, 0.5, 0.75, 0.9].map(x => Math.round(x * W));
      let totalLum = 0;
      let count = 0;
      for (const x of points) {
        const el = document.elementFromPoint(x, 32 - window.scrollY);
        if (!el || el === header || header.contains(el)) continue;
        const bg = getComputedStyle(el).backgroundColor;
        const parsed = parseRgba(bg);
        if (parsed && parsed.a > 0.1) {
          totalLum += toLuminance(parsed.r, parsed.g, parsed.b);
          count++;
        }
      }
      return count > 0 ? totalLum / count : null;
    } catch (e) { return null; }
  };

  const initNavbar = () => {
    addResourceHints();
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    const header = document.createElement('header');
    header.className = 'pz-header theme-light';
    header.innerHTML = headerHTML;
    document.body.prepend(header);

    const spacer = document.createElement('div');
    spacer.style.cssText = 'height:64px;display:block;';
    document.body.insertBefore(spacer, header.nextSibling);

    const overlay = document.createElement('div');
    overlay.className = 'pz-mobile-overlay';
    document.body.appendChild(overlay);

    const drawer = document.createElement('div');
    drawer.className = 'pz-mobile-drawer';
    drawer.innerHTML = mobileDrawerHTML;
    document.body.appendChild(drawer);

    // ---- Search ----
    const navLinkItems = [...navData.flatMap(s => s.subLinks), ...profileData]
      .map(l => ({ type: 'link', label: l.label, href: l.href, iconKey: l.iconKey }));

    const buildPageIndex = () => {
      const skipTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME']);
      const skipSelectors = '.pz-header, .pz-mobile-drawer, .pz-mobile-overlay';
      const skipEls = [...document.querySelectorAll(skipSelectors)];
      const items = [];
      const selector = 'h1, h2, h3, h4, p, li, button, a, span, td, dt, dd';
      document.querySelectorAll(selector).forEach(el => {
        if (skipTags.has(el.tagName)) return;
        if (skipEls.some(s => s.contains(el))) return;
        if (el.closest(skipSelectors)) return;
        const text = el.textContent.trim().replace(/\s+/g, ' ');
        if (text.length < 3 || text.length > 160) return;
        // Skip if this element's text is fully duplicated by a child we'll also index
        const hasIndexableChild = [...el.children].some(c => c.matches(selector));
        if (hasIndexableChild) return;
        items.push({ type: 'page', label: text, el });
      });
      return items;
    };

    let pageIndex = null; // built lazily on first focus, so late-rendered content is more likely present
    const getPageIndex = () => {
      if (!pageIndex) pageIndex = buildPageIndex();
      return pageIndex;
    };

    const searchInput = header.querySelector('#pzSearchInput');
    const searchResults = header.querySelector('#pzSearchResults');
    let activeIndex = -1;
    let currentMatches = [];

    const scoreMatch = (label, q) => {
      const idx = label.toLowerCase().indexOf(q);
      if (idx === -1) return null;
      return idx * 1000 + label.length; // earlier match wins, then shorter text wins
    };

    const runSearch = (q) => {
      const lowerQ = q.toLowerCase();
      const linkMatches = navLinkItems
        .map(item => ({ item, score: scoreMatch(item.label, lowerQ) }))
        .filter(m => m.score !== null);
      const pageMatches = getPageIndex()
        .map(item => ({ item, score: scoreMatch(item.label, lowerQ) }))
        .filter(m => m.score !== null);

      return [...linkMatches, ...pageMatches]
        .sort((a, b) => a.score - b.score)
        .slice(0, 8)
        .map(m => m.item);
    };

    const flashElement = (el) => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.remove('pz-highlight-flash');
      void el.offsetWidth; // restart animation if clicked twice
      el.classList.add('pz-highlight-flash');
    };

    const renderResults = (matches) => {
      activeIndex = -1;
      currentMatches = matches;
      searchResults.innerHTML = matches.length
        ? matches.map((m, i) => m.type === 'link'
          ? `<a href="${m.href}" class="pz-search-result-item" data-idx="${i}">${icon(m.iconKey, 14)}<span>${m.label}</span><span class="pz-search-result-type">Page</span></a>`
          : `<a href="#" class="pz-search-result-item" data-idx="${i}">${icon('search', 14)}<span>${m.label}</span><span class="pz-search-result-type">On page</span></a>`
        ).join('')
        : `<div class="pz-search-no-results">No matches found</div>`;
      searchResults.classList.add('pz-open');
    };

    const closeResults = () => searchResults.classList.remove('pz-open');

    searchResults.addEventListener('click', (e) => {
      const a = e.target.closest('.pz-search-result-item');
      if (!a) return;
      const idx = parseInt(a.dataset.idx, 10);
      const match = currentMatches[idx];
      if (match && match.type === 'page') {
        e.preventDefault();
        flashElement(match.el);
        closeResults();
        searchInput.blur();
      }
      // type 'link' items are real <a href> and navigate normally
    });

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim();
      searchInput.classList.toggle('pz-has-value', q.length > 0);
      if (!q) { closeResults(); return; }
      renderResults(runSearch(q));
    });

    searchInput.addEventListener('focus', () => {
      getPageIndex(); // warm the index
      if (searchInput.value.trim()) searchResults.classList.add('pz-open');
    });

    searchInput.addEventListener('keydown', (e) => {
      const items = [...searchResults.querySelectorAll('.pz-search-result-item')];
      if (!items.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % items.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + items.length) % items.length;
      } else if (e.key === 'Enter') {
        if (activeIndex >= 0) { items[activeIndex].click(); }
        return;
      } else if (e.key === 'Escape') {
        closeResults();
        return;
      } else {
        return;
      }
      items.forEach((it, i) => it.classList.toggle('pz-active', i === activeIndex));
    });

    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) closeResults();
    });
    const modalObserver = new MutationObserver(() => {
      const open = document.querySelector('.modal.open, .modal[style*="flex"], .lightbox.open, [data-modal="open"], .fancybox-active');
      header.classList.toggle('pz-behind', !!open);
    });
    modalObserver.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });

    let currentTheme = 'light';
    const applyTheme = (lum) => {
      const newTheme = (lum !== null && lum < 0.35) ? 'dark' : 'light';
      if (newTheme !== currentTheme) {
        currentTheme = newTheme;
        header.classList.replace(`theme-${newTheme === 'dark' ? 'light' : 'dark'}`, `theme-${newTheme}`);
      }
    };

    const detectTheme = () => {
      let lum = detectBgLuminance(header);
      const pixelLum = samplePixelLuminance(header);
      if (pixelLum !== null) {
        if (lum === null || Math.abs(pixelLum - lum) > 0.25) {
          lum = pixelLum;
        } else {
          lum = (lum + pixelLum) / 2;
        }
      }
      applyTheme(lum);
    };

    const navMain = header.querySelector('.pz-nav-main');
    const megaPanelWrap = header.querySelector('.pz-mega-panel-wrap');
    const megaPanel = header.querySelector('.pz-mega-panel');
    const GUTTER = 12;

    const positionPanel = () => {
      const vw = document.documentElement.clientWidth;

      megaPanelWrap.style.left = '0px';
      megaPanel.style.maxWidth = `${vw - GUTTER * 2}px`;
      const naturalWidth = megaPanel.getBoundingClientRect().width;

      const navRect = navMain.getBoundingClientRect();
      let left = navRect.right - naturalWidth;
      const maxLeft = vw - naturalWidth - GUTTER;
      const minLeft = GUTTER;
      if (left > maxLeft) left = maxLeft;
      if (left < minLeft) left = minLeft;

      megaPanelWrap.style.left = `${Math.round(left)}px`;
      megaPanel.style.maxWidth = `${vw - GUTTER * 2}px`;
    };

    let rafPending = false;
    const onFrame = () => {
      detectTheme();
      header.classList.toggle('pz-scrolled', window.scrollY > 10);
      positionPanel();
      rafPending = false;
    };
    const schedule = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(onFrame);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    detectTheme();
    positionPanel();
    window.addEventListener('load', () => { detectTheme(); positionPanel(); });
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => setTimeout(() => { detectTheme(); positionPanel(); }, 100));
    } else {
      setTimeout(() => { detectTheme(); positionPanel(); }, 100);
    }

    const io = new IntersectionObserver(() => detectTheme(), { rootMargin: '-64px 0px 0px 0px', threshold: [0, 0.1, 0.5, 1] });
    document.querySelectorAll('section, [class*="hero"], [class*="banner"], [class*="cover"], [id*="hero"], main > *').forEach(el => io.observe(el));

    const setPinned = (pinned) => {
      navMain.classList.toggle('pz-pinned', pinned);
    };

    navMain.addEventListener('click', (e) => {
      const isPinned = navMain.classList.contains('pz-pinned');
      if (!isPinned) {
        const currentLeft = megaPanelWrap.style.left;
        setPinned(true);
        if (currentLeft) megaPanelWrap.style.left = currentLeft;
      } else {
        setPinned(false);
      }
    });

    document.addEventListener('click', (e) => {
      if (!header.contains(e.target)) setPinned(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setPinned(false);
    });

    megaPanel.addEventListener('click', (e) => {
      if (e.target.closest('a')) setPinned(false);
    });

    const hamburger = header.querySelector('.pz-hamburger');
    const tawkHide = () => { try { window.Tawk_API && window.Tawk_API.hideWidget(); } catch (e) { } };
    const tawkShow = () => { try { window.Tawk_API && window.Tawk_API.showWidget(); } catch (e) { } };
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
    const mobCloseBtn = drawer.querySelector('#pzMobClose');
    if (mobCloseBtn) mobCloseBtn.addEventListener('click', closeMobile);
    drawer.querySelectorAll('.pz-mobile-section').forEach(section => {
      section.querySelector('.pz-mobile-section-title').addEventListener('click', () => {
        const wasOpen = section.classList.contains('pz-open');
        drawer.querySelectorAll('.pz-mobile-section').forEach(s => s.classList.remove('pz-open'));
        if (!wasOpen) section.classList.add('pz-open');
      });
    });

    drawer.querySelectorAll('.pz-mobile-link').forEach(link => link.addEventListener('click', closeMobile));
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 992) closeMobile();
    }, { passive: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavbar);
  } else {
    initNavbar();
  }
  

})();

/* ───────────────────────────────────────────────────────────────────────────────────────────────
   PZG sidebar loader: paste this block at the VERY END of navbar.js (after its closing "})();").
   It is tiny on purpose. The real sidebar (sidebar.js on the CDN) is downloaded ONLY when it will be shown:
   tablet or larger screen, not switched off in Settings, not an /auth /checkout /buy-package /admin page.
   ─────────────────────────────────────────────────────────────────────────────────────────────── */
(function () {
  var SRC = 'https://cdn.photozonegraphy.com/js/sidebar.js?v=1';
  if (window.top !== window.self || /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i.test(location.pathname)) return;
  var mq = function (q) { return window.matchMedia(q).matches; };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var started = false;
  function start() {
    if (started || get('pzg_sidebar') === 'off' || !mq('(min-width:768px)')) return;
    started = true;
    // reserve the space first, so the page does not jump when the sidebar appears
    var c = get('pzg_sb_collapsed');
    if (mq('(min-width:1024px)') && c !== '1') {
      var s = document.createElement('style'); s.textContent = 'html.pzsb-shift body{padding-left:248px;overflow-x:clip}'; document.head.appendChild(s);
      document.documentElement.classList.add('pzsb-shift');
    }
    var sc = document.createElement('script'); sc.src = SRC; sc.async = true;
    sc.onerror = function () { started = false; document.documentElement.classList.remove('pzsb-shift'); };
    document.head.appendChild(sc);
  }
  window.addEventListener('pzg:sidebar', function (e) {          // fired by the Settings toggle
    if (e.detail && e.detail.enabled) { if (window.PZGSidebar) PZGSidebar.enable(); else start(); }
    else if (window.PZGSidebar) PZGSidebar.destroy();
  });
  var m = window.matchMedia('(min-width:768px)');
  if (m.addEventListener) m.addEventListener('change', start); else if (m.addListener) m.addListener(start);
  start();
})();
