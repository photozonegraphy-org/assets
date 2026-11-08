/**
 * navbar.js  (PhotoZone Graphy): top navbar + left sidebar in ONE file.
 *
 * ADD A PAGE
 *   1. Normal pages: add a line to `navData` below (it feeds the top mega-menu AND the sidebar, one place).
 *        { label: "My New Page", href: "/my-new-page", iconKey: "star" }            <- inside a group's subLinks
 *      A whole new group:  { title: "Learn", subLinks: [ ... ] }                       <- another entry in navData
 *   2. Sidebar-only pages: edit SB_TOP (links above the groups), SB_AFTER (groups below) or SB_ACCOUNT / SB_ADMIN.
 *        { label: "Jennie AI", href: "/jennie-ai" }                                    a link
 *        { id: "services", label: "Services", items: [ ... ] }                         a group
 *      Optional keys on any link:  tag:"Pro" (small label)  auth:true (logged-in only)  roles:["admin"]
 *                                  match:/^\/my-page(\/|$)/ (extra URLs that count as "on this page")  exact:true
 *   3. Small links under the current page: put data-sb-section="Albums" on a block of that page (or just use <h2>s).
 *   The sidebar needs no setup beyond that. Hide button = per device (localStorage). Phones never get it.
 *
 * NAVBAR: edit links in `NAV` (top bar, mobile drawer, search). `navData` is only for the sidebar.
 */
(function () {
  'use strict';
  /* ═══════════════════════════════════════════════════════════════════════════
     NAVBAR v2: solid light top bar + hybrid mobile (bottom nav, explore sheet, drawer, search overlay)
     Edit links in NAV below. (navData is kept only because the SIDEBAR still reads it.)
     ═══════════════════════════════════════════════════════════════════════════ */

  // Used by the SIDEBAR only. Unchanged.
  const navData = [
    {
      title: "Gallery", subLinks: [
        { label: "Curated Gallery", href: "/curated" },
        { label: "General Gallery", href: "/gallery" },
        { label: "Initial Gallery", href: "/Gallery" },
        { label: "Upload Image", href: "/upload_image" }]
    },
    {
      title: "Contests", subLinks: [
        { label: "Active Contests", href: "/contests" },
        { label: "Contest Archives", href: "/archives" },
        { label: "Contest Results", href: "/merit_list" },
        { label: "Recent Merit List", href: "/merit-list/the-global-exposure" }]
    },
    {
      title: "Community", subLinks: [
        { label: "Search Photographers", href: "/photographers" },
        { label: "Jury Panel", href: "/Juror" },
        { label: "Staff Members", href: "/staff" },
        { label: "Ambassadors", href: "/amb" },
        { label: "Full Team", href: "/Team" }]
    },
    {
      title: "Certificates", subLinks: [
        { label: "Claim Certificate", href: "/certificates/claim" },
        { label: "Verify Certificate", href: "/certificates/verify" },
        { label: "Merit List", href: "/merit_list" }]
    },
    {
      title: "Tools", subLinks: [
        { label: "PDF to Image", href: "/tools/converter/pdf2img" },
        { label: "Image to PDF", href: "/tools/converter/img2pdf" },
        { label: "Image Compressor", href: "/tools/imagecompressor" },
        { label: "AI Background Remover", href: "/tools/bg-remover" },
        { label: "QR Code Generator", href: "/tools/qr-generator" },
        { label: "EXIF Extractor", href: "/tools/exif-extractor" }]
    },
    {
      title: "About", subLinks: [
        { label: "Our Story", href: "/about" },
        { label: "Our Team", href: "/Team" },
        { label: "Contact Us", href: "/contact" },
        { label: "Terms & Conditions", href: "/legal/terms" },
        { label: "Privacy Policy", href: "/legal/privacy-policy" }]
    }
  ];

  const API_USER = '/auth/sidebar-ajax.php';
  const API_SEARCH = '/auth/search-ajax.php';
  const API_NOTIF = '/get_notifications';
  const CACHE_KEY = 'pzg_sb_user';      // same cache the sidebar uses
  const RECENT_KEY = 'pzg_nb_recent';   // recent searches
  const VISIT_KEY = 'pzg_sb_recent';    // recently visited pages (shared with the sidebar)
  const PIN_KEY = 'pzg_sb_pins';        // pinned pages (shared with the sidebar)
  const LOGO = 'https://img.photozonegraphy.com/assets/dark_logo.png';
  const NO_BNAV = /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i;

  // side: l = left of search, r = right of search.  l=label h=href ic=icon d=description k=search keywords
  const NAV = [
    {
      id: 'gallery', side: 'l', title: 'Gallery', links: [
        { l: 'Curated Gallery', h: '/curated', ic: 'award', d: 'Hand-picked best work', k: 'featured best' },
        { l: 'General Gallery', h: '/gallery', ic: 'images', d: 'Browse every photo', k: 'photos browse all' },
        { l: 'Upload Image', h: '/upload_image', ic: 'upload', d: 'Share your photography', k: 'submit add post' }]
    },
    {
      id: 'contests', side: 'l', title: 'Contests', links: [
        { l: 'Active Contests', h: '/contests', ic: 'trophy', d: 'Enter an open contest', k: 'competition compete enter' },
        { l: 'Contest Archives', h: '/archives', ic: 'archive', d: 'Past contests', k: 'previous old' },
        { l: 'Contest Results', h: '/merit_list', ic: 'medal', d: 'Winners and merit lists', k: 'winners merit ranking' }]
    },
    {
      id: 'community', side: 'l', title: 'Community', links: [
        { l: 'Search Photographers', h: '/photographers', ic: 'search', d: 'Find people to follow', k: 'people profiles members' },
        { l: 'Jury Panel', h: '/Juror', ic: 'shield', d: 'Meet our jurors', k: 'jurors judges' },
        { l: 'Ambassadors', h: '/amb', ic: 'globe', d: 'Our global ambassadors', k: 'ambassador' },
        { l: 'Our Team', h: '/Team', ic: 'users', d: 'The people behind PhotoZone', k: 'staff team' }]
    },
    {
      id: 'tools', side: 'r', cols: true, title: 'Tools', links: [
        { l: 'PDF to Image', h: '/tools/converter/pdf2img', ic: 'swap', d: 'Turn PDF pages into images', k: 'convert pdf2img' },
        { l: 'Image to PDF', h: '/tools/converter/img2pdf', ic: 'file', d: 'Combine images into a PDF', k: 'convert img2pdf' },
        { l: 'Image Compressor', h: '/tools/imagecompressor', ic: 'minimize', d: 'Shrink file size', k: 'compress reduce size' },
        { l: 'AI Background Remover', h: '/tools/bg-remover', ic: 'wand', d: 'Cut out backgrounds', k: 'remove transparent cutout' },
        { l: 'QR Code Generator', h: '/tools/qr-generator', ic: 'qr', d: 'Make a QR code', k: 'qr' },
        { l: 'EXIF Extractor', h: '/tools/exif-extractor', ic: 'camera', d: 'Read photo metadata', k: 'metadata camera settings' }]
    },
    {
      id: 'more', side: 'r', title: 'More', links: [
        { l: 'Verify Certificate', h: '/certificates/verify', ic: 'badge', d: 'Check a certificate is real', k: 'certificate authenticity' },
        { l: 'Membership & Pricing', h: '/membership', ic: 'crown', d: 'Plans and Pro features', k: 'pro plans price upgrade subscribe' },
        { l: 'PhotoZone Transfer', h: '/transfer/create', ic: 'send', d: 'Send large files', k: 'share files pro' },
        { l: 'PhotoZone Cloud', h: '/cloud', ic: 'cloud', d: 'Store your work', k: 'storage files pro' },
        { l: 'Our Story', h: '/about', ic: 'book', d: 'About PhotoZone Graphy', k: 'about' },
        { l: 'Contact Us', h: '/contact', ic: 'mail', d: 'Get in touch', k: 'support help email' },
        { l: 'Apply', h: '/apply', ic: 'plus', d: 'Join the team', k: 'volunteer jury ambassador' }]
    }
  ];
  const SEARCH_ONLY = [
    { l: 'Staff Members', h: '/staff', ic: 'users', g: 'Community' },
    { l: 'Recent Merit List', h: '/merit-list/the-global-exposure', ic: 'medal', g: 'Contests' },
    { l: 'Terms & Conditions', h: '/legal/terms', ic: 'file', g: 'Legal', k: 'terms of service' },
    { l: 'Privacy Policy', h: '/legal/privacy-policy', ic: 'shield', g: 'Legal' },
    { l: 'Log in', h: '/auth/login', ic: 'user', g: 'Account', k: 'sign in', guest: true },
    { l: 'Sign up', h: '/auth/signup', ic: 'plus', g: 'Account', k: 'register create account join', guest: true }
  ];
  const CLOUD_VIEWS = [['photos', 'Photos', 'image'], ['folders', 'Folders', 'folder'], ['favorites', 'Favorites', 'star'], ['shares', 'Shared', 'link'], ['archive', 'Archive', 'archive'], ['codespace', 'Codespace', 'file'], ['trash', 'Trash', 'trash']];
  const SOCIAL = [
    ['Instagram', 'https://www.instagram.com/photozonegraphy/'],
    ['YouTube', 'https://www.youtube.com/@PhotoZoneGraphy'],
    ['Facebook', 'https://www.facebook.com/photozonegraphy/'],
    ['X', 'https://x.com/photozonegraphy']
  ];
  const NOVISIT = /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i;

  // Line icons, 24px grid, 1.75 stroke
  const P = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    arrowr: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    images: '<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/>',
    award: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-1.97 1.5C6.5 19 6 20.24 6 22"/><path d="M14 14.66V17c0 .55.47.98 1.97 1.5C17.5 19 18 20.24 18 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    medal: '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
    swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
    wand: '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
    camera: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
    badge: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.78 4.78 4 4 0 0 1-6.74 0 4 4 0 0 1-4.78-4.78 4 4 0 0 1 0-6.74Z"/><path d="m9 12 2 2 4-4"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    logout: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    sliders: '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>'
  };
  const ic = (n, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
  const tokens = (q) => norm(q).split(/\s+/).filter(Boolean).slice(0, 6);
  // true when a and b differ by at most one edit (typo tolerance)
  const near = (a, b) => {
    if (a === b) return true;
    const d = a.length - b.length; if (d > 1 || d < -1) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (d > 0) i++; else if (d < 0) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  };
  const hl = (text, toks) => {
    let s = esc(text);
    toks.forEach(t => { if (t.length < 2) return; s = s.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); });
    return s;
  };
  const safeHref = (h) => (typeof h === 'string' && /^\/(?!\/)/.test(h)) ? h : '';
  const cur = () => (location.pathname.replace(/\/+$/, '') || '/').toLowerCase().replace(/\.php$/, '');
  const isCur = (h) => { const p = cur(), x = String(h).toLowerCase().replace(/\/+$/, '') || '/'; return x === '/' ? p === '/' : (p === x || p.startsWith(x + '/')); };
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };

  const navCss = `
:root{--pz-h:64px;--pz-accent:#2855a0;--pz-accent-d:#214a8f;--pz-ink:#141b2b;--pz-mute:#667085;--pz-line:#e6e9ef;--pz-soft:#f3f5f9;--pz-tint:#eaf0fa;--pz-bn:62px;--pz-font:"Plus Jakarta Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
@media(max-width:1023.98px){:root{--pz-h:56px}}
html.pz-lock{overflow:hidden}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov){font-family:var(--pz-font);color:var(--pz-ink);-webkit-font-smoothing:antialiased}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov) *{box-sizing:border-box}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov) :is(button,input){font-family:inherit}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov) a{color:inherit;text-decoration:none}
:is(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb) a:is(:link,:visited,:hover,:focus,:active,:focus-visible){text-decoration:none!important}
@media(max-width:1023.98px){.pz-d-only{display:none!important}}
@media(min-width:1024px){.pz-m-only{display:none!important}}
@media(max-width:1199.98px){.pz-xl{display:none!important}}
@media(max-width:639.98px){.pz-hide-sm{display:none!important}}

/* top bar */
.pz-header{position:fixed;top:0;left:0;right:0;height:var(--pz-h);z-index:100;background:#fff;border-bottom:1px solid var(--pz-line)}
.pz-header.pz-scrolled{box-shadow:0 8px 24px -14px rgba(16,24,40,.22)}
.pz-header.pz-behind,.pz-bnav.pz-behind{z-index:0!important}
.pz-bar{height:100%;max-width:1680px;margin:0 auto;padding:0 clamp(14px,2.4vw,36px);display:flex;align-items:center;gap:10px}
.pz-logo{display:flex;align-items:center;flex:none;margin-right:12px}.pz-logo img{height:28px;width:auto;display:block}
.pz-nav{display:flex;align-items:center;gap:2px}
.pz-dd{position:relative}
.pz-dd-btn{position:relative;display:flex;align-items:center;gap:6px;height:40px;padding:0 12px;border:0;border-radius:10px;background:none;color:#344054;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s,color .15s}
.pz-dd-btn svg{opacity:.5;transition:transform .18s}
.pz-dd-btn:hover,.pz-dd.is-open>.pz-dd-btn{background:var(--pz-soft);color:var(--pz-ink)}
.pz-dd.is-open>.pz-dd-btn svg{transform:rotate(180deg)}
.pz-dd.is-current>.pz-dd-btn{color:var(--pz-accent)}
.pz-dd.is-current>.pz-dd-btn::after{content:"";position:absolute;left:12px;right:12px;bottom:3px;height:2px;border-radius:2px;background:var(--pz-accent)}
.pz-avbtn{padding:3px;height:auto;border-radius:50%}.pz-avbtn::after{display:none}
.pz-pn{position:absolute;top:calc(100% + 10px);left:0;min-width:320px;background:#fff;border:1px solid var(--pz-line);border-radius:16px;box-shadow:0 18px 50px -12px rgba(16,24,40,.22);padding:10px;opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .16s,transform .16s,visibility .16s}
.pz-pn::before{content:"";position:absolute;left:0;right:0;top:-12px;height:12px}
.pz-pn.pz-r{left:auto;right:0}
.pz-pn.pz-cols{min-width:600px;display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;align-content:start}
.pz-dd.is-open>.pz-pn{opacity:1;visibility:visible;transform:none}
.pz-it{display:flex;align-items:center;gap:12px;width:100%;padding:9px 10px;border:0;border-radius:11px;background:none;text-align:left;cursor:pointer;color:var(--pz-ink)}
.pz-it:hover{background:var(--pz-soft)}.pz-it.is-on{background:var(--pz-tint)}
.pz-it-ic{width:38px;height:38px;flex:none;border-radius:10px;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center}
.pz-it b{display:block;font-size:14px;font-weight:600}.pz-it small{display:block;margin-top:2px;font-size:12.5px;color:var(--pz-mute);line-height:1.35}
.pz-ah{display:flex;align-items:center;gap:13px;padding:8px 10px 14px;margin-bottom:6px;border-bottom:1px solid var(--pz-line)}
.pz-ah>span{min-width:0;flex:1}.pz-ah b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-ah small{display:block;font-size:12.5px;color:var(--pz-mute)}
.pz-sl{margin:10px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#98a1b1}
.pz-r2{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;font-size:13.5px;font-weight:600;color:#344054}
.pz-r2:hover{background:var(--pz-soft)}.pz-r2 svg{color:#98a1b1;flex:none}.pz-r2 span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-r2 em{font-style:normal;font-size:11.5px;font-weight:600;color:#98a1b1;flex:none}
.pz-pill{font-style:normal;flex:none;padding:3px 10px;border-radius:99px;background:var(--pz-soft);color:var(--pz-mute);font-size:11px;font-weight:700}
.pz-pill.is-pro{background:var(--pz-tint);color:var(--pz-accent)}
.pz-av{flex:none;border-radius:50%;object-fit:cover;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center;font-weight:800;font-size:14px}

/* buttons */
.pz-actions{display:flex;align-items:center;gap:8px;margin-left:auto}
.pz-sep{width:1px;height:24px;background:var(--pz-line);margin:0 6px}
.pz-auth{display:flex;align-items:center;gap:8px}
.pz-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border:1px solid var(--pz-line);border-radius:11px;background:#fff;color:var(--pz-ink);font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .15s}
.pz-btn:hover{background:var(--pz-soft)}
.pz-btn-p{background:var(--pz-accent);border-color:var(--pz-accent);color:#fff}.pz-btn-p:hover{background:var(--pz-accent-d)}
.pz-btn-l{border-color:transparent;background:none}
@media(max-width:1023.98px){.pz-btn{height:40px;padding:0 14px}}
.pz-ic{width:42px;height:42px;flex:none;border:0;border-radius:11px;background:none;color:#344054;display:grid;place-items:center;cursor:pointer}.pz-ic:hover{background:var(--pz-soft);color:var(--pz-ink)}

/* search */
.pz-search{position:relative;flex:1 1 220px;min-width:0;max-width:460px;margin:0 auto}
.pz-search .pz-si{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--pz-mute);display:flex;pointer-events:none}
.pz-search input{width:100%;height:42px;padding:0 14px 0 42px;border:1px solid transparent;border-radius:12px;background:var(--pz-soft);color:var(--pz-ink);font-size:14px;outline:0;transition:background .15s,border-color .15s,box-shadow .15s}
.pz-search input::-webkit-search-cancel-button{display:none}
.pz-search input::placeholder{color:#8a93a3}
.pz-search input:focus{background:#fff;border-color:var(--pz-accent);box-shadow:0 0 0 3px rgba(40,85,160,.13)}
.pz-res.pz-float{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);width:min(580px,92vw);max-height:min(76vh,620px);overflow:auto;padding:8px;background:#fff;border:1px solid var(--pz-line);border-radius:16px;box-shadow:0 18px 50px -12px rgba(16,24,40,.25);display:none}
.pz-res.pz-float.is-open{display:block}
.pz-rg{margin:10px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#98a1b1}
.pz-ri{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:11px}
.pz-ri:hover,.pz-ri.is-act{background:var(--pz-soft)}
.pz-ri-ic{width:34px;height:34px;flex:none;border-radius:9px;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center}
.pz-ri-t{min-width:0;flex:1}.pz-ri-t b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-ri-t small{display:block;font-size:12.5px;color:var(--pz-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-ri em{font-style:normal;font-size:10.5px;font-weight:700;color:#98a1b1;text-transform:uppercase;letter-spacing:.05em;flex:none}
.pz-ri mark{background:#fff2c2;color:inherit;border-radius:3px;padding:0 1px}
.pz-rn{padding:22px 12px;text-align:center;font-size:13.5px;color:var(--pz-mute)}
.pz-res,.pz-sov-body{scrollbar-width:none;-ms-overflow-style:none}
.pz-res::-webkit-scrollbar,.pz-sov-body::-webkit-scrollbar{display:none;width:0;height:0}
.pz-rx{flex:none;width:28px;height:28px;margin-left:2px;border-radius:8px;display:grid;place-items:center;color:#98a1b1;cursor:pointer}
.pz-rx:hover{background:#e4e8f0;color:var(--pz-ink)}
.pz-bell{width:42px;height:42px;padding:0;justify-content:center;color:#344054;position:relative}
.pz-bell svg{opacity:1!important;transform:none!important}
.pz-badge{position:absolute;top:2px;right:0;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#e0334c;color:#fff;border:2px solid #fff;font:700 10px/16px var(--pz-font);text-align:center;box-sizing:content-box}
.pz-notif .pz-pn{width:380px;min-width:0;padding:0;overflow:hidden}
.pz-nh{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px;font-size:15px;font-weight:800}
.pz-nh button{border:0;background:none;color:var(--pz-accent);font:700 12.5px/1.2 var(--pz-font);cursor:pointer;padding:5px 7px;border-radius:7px}
.pz-nh button:hover{background:var(--pz-soft)}
.pz-nl{max-height:min(60vh,440px);overflow-y:auto;overscroll-behavior:contain;padding:0 8px 8px;scrollbar-width:none}
.pz-nl::-webkit-scrollbar{display:none}
.pz-nf{display:block;padding:12px 16px;border-top:1px solid var(--pz-line);text-align:center;font-size:13px;font-weight:700;color:var(--pz-accent)}.pz-nf:hover{background:var(--pz-soft)}
.pz-ni{display:flex;gap:11px;align-items:flex-start;padding:10px;border-radius:11px}
.pz-ni:hover{background:var(--pz-soft)}
.pz-ni.is-new{background:var(--pz-tint)}
.pz-ni>span{min-width:0;flex:1}
.pz-ni b{display:block;font-size:13.5px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.pz-ni small{display:block;margin-top:2px;font-size:12px;color:var(--pz-mute)}
.pz-ni i{flex:none;width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--pz-accent)}
@media(max-width:1023.98px){.pz-notif .pz-pn{position:fixed;top:calc(var(--pz-h) + 6px);left:10px;right:10px;width:auto}}
.pz-hit{animation:pzHit 1.6s ease;border-radius:4px}
@keyframes pzHit{0%,100%{background:transparent}15%{background:rgba(40,85,160,.22)}}

/* layers */
.pz-scrim{position:fixed;inset:0;z-index:9000;background:rgba(16,24,40,.5);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.pz-scrim.is-on{opacity:1;visibility:visible;transition:opacity .25s,visibility 0s}
.pz-drawer{position:fixed;top:0;right:0;bottom:0;width:min(380px,90vw);z-index:9001;background:#fff;display:flex;flex-direction:column;box-shadow:-20px 0 50px rgba(16,24,40,.2);transform:translateX(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-drawer.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-dh{display:flex;align-items:center;justify-content:space-between;height:var(--pz-h);padding:0 12px 0 18px;border-bottom:1px solid var(--pz-line);flex:none}
.pz-dh img{height:24px;width:auto}
.pz-dbody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 8px;scrollbar-width:none}.pz-dbody::-webkit-scrollbar{display:none}
.pz-du{display:flex;align-items:center;gap:14px;padding:14px;border-radius:16px;background:var(--pz-soft)}
.pz-du .pz-av{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #c9d7ee}
.pz-du>span{min-width:0;flex:1}.pz-du b{display:block;font-size:16px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-du small{display:block;font-size:12.5px;color:var(--pz-mute)}
.pz-du-g{display:block}.pz-du-g b{margin-bottom:3px}
.pz-dq{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.pz-dsearch{display:flex;align-items:center;gap:10px;width:100%;height:46px;padding:0 14px;margin:0 0 6px;border:1px solid var(--pz-line);border-radius:12px;background:#fff;color:var(--pz-mute);font-size:14px;cursor:pointer;text-align:left}
.pz-pro{display:block;margin:8px 0;padding:12px 14px;border:1px solid #cfdcf3;border-radius:14px;background:var(--pz-tint)}
.pz-pro b{display:block;font-size:14px;color:var(--pz-accent)}.pz-pro span{display:block;margin-top:2px;font-size:12.5px;color:#475467}
.pz-dl-h{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#98a1b1}
.pz-dl-h button{border:0;background:none;padding:2px 4px;border-radius:6px;color:var(--pz-accent);font:700 12px/1.2 var(--pz-font);letter-spacing:0;text-transform:none;cursor:pointer}
.pz-note{margin:4px 10px 8px;font-size:12.5px;color:var(--pz-mute)}
.pz-ag{border-bottom:1px solid var(--pz-line)}
.pz-ag summary{list-style:none;display:flex;align-items:center;justify-content:space-between;padding:14px 6px;font-size:14.5px;font-weight:700;cursor:pointer}
.pz-ag summary::-webkit-details-marker{display:none}
.pz-ag summary svg{transition:transform .2s;color:var(--pz-mute)}.pz-ag[open]>summary svg{transform:rotate(180deg)}
.pz-ag[open]{padding-bottom:6px}
.pz-dl{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;border:0;border-radius:10px;background:none;font-size:14.5px;font-weight:500;color:#344054;cursor:pointer;text-align:left}
.pz-dl svg{color:var(--pz-mute);flex:none}.pz-dl:hover{background:var(--pz-soft)}.pz-dl.is-on{background:var(--pz-tint);color:var(--pz-accent)}.pz-dl.is-on svg{color:var(--pz-accent)}
.pz-df{flex:none;padding:12px 16px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--pz-line);font-size:12.5px;color:var(--pz-mute)}
.pz-dfa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.pz-df-r{display:flex;flex-wrap:wrap;gap:6px 14px}.pz-df-r a{font-weight:600}.pz-df-r a:hover{color:var(--pz-accent)}
.pz-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9001;max-height:90vh;overflow-y:auto;background:#fff;border-radius:24px 24px 0 0;padding:10px 18px calc(22px + env(safe-area-inset-bottom));transform:translateY(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-sheet.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-grab{width:40px;height:4px;border-radius:4px;background:#d5dae3;margin:4px auto 16px}
.pz-sheet h3{margin:0 0 14px;font-size:20px;font-weight:800;letter-spacing:-.01em}
.pz-resume{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:12px;border:1px solid var(--pz-line);border-radius:14px}
.pz-resume>span:nth-child(2){flex:1;min-width:0}.pz-resume small{display:block;font-size:12px;color:var(--pz-mute)}.pz-resume b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-resume>svg{color:var(--pz-mute)}
.pz-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pz-tile{display:flex;align-items:center;gap:12px;padding:14px 12px;border:1px solid var(--pz-line);border-radius:14px;font-size:14px;font-weight:600}
.pz-tile:active{background:var(--pz-soft)}
.pz-sheet>.pz-btn{width:100%;margin-top:14px}
.pz-sov{position:fixed;inset:0;z-index:9002;background:#fff;display:flex;flex-direction:column;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility 0s .2s}
.pz-sov.is-on{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .2s,visibility 0s}
.pz-sov-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--pz-line);padding-top:calc(10px + env(safe-area-inset-top))}
.pz-sov-in{position:relative;flex:1}.pz-sov-in svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--pz-mute)}
.pz-sov-in input{width:100%;height:46px;padding:0 14px 0 42px;border:1px solid var(--pz-line);border-radius:12px;background:var(--pz-soft);font-size:16px;color:var(--pz-ink);outline:0}
.pz-sov-in input::-webkit-search-cancel-button{display:none}
.pz-sov-in input:focus{background:#fff;border-color:var(--pz-accent)}
.pz-sov-x{border:0;background:none;color:var(--pz-accent);font-size:14px;font-weight:700;padding:10px 6px;cursor:pointer}
.pz-sov-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px 24px}
.pz-sov-body .pz-ri{padding:12px 10px}

/* bottom nav (phones) */
.pz-bnav{display:none;position:fixed;left:0;right:0;bottom:0;z-index:100;height:calc(var(--pz-bn) + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom);background:#fff;border-top:1px solid var(--pz-line);grid-template-columns:repeat(5,1fr)}
.pz-bi{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:0;background:none;color:#7b8597;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pz-bi.is-on{color:var(--pz-accent)}
.pz-bi .pz-bav{box-shadow:0 0 0 1.5px var(--pz-line)}.pz-bi.is-on .pz-bav{box-shadow:0 0 0 2px var(--pz-accent)}
.pz-bi-c{color:var(--pz-accent)}
.pz-bc{display:grid;place-items:center;width:46px;height:46px;margin-top:-20px;border:3px solid #fff;border-radius:16px;background:var(--pz-accent);color:#fff;box-shadow:0 8px 18px -6px rgba(40,85,160,.65)}
.pz-bi-c>span:last-child{margin-top:-1px}
@media(max-width:767.98px){.pz-bnav{display:grid}body.pz-has-bnav{padding-bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom))}}

/* Cloud app: it has its own search, tab bar and sidebar, so the site bar steps aside */
html.pz-cloud .pz-search{display:none!important}
html.pz-cloud .pz-header #pzSearchBtn{display:grid!important}
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h));min-height:0}
html.pz-cloud .pzc-tabbar{display:none!important}
html.pz-cloud body.pz-has-bnav{padding-bottom:0}
@media(max-width:767.98px){
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h) - var(--pz-bn) - env(safe-area-inset-bottom))}
html.pz-cloud .pzc-toasts,html.pz-cloud .pzc-tray{bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom) + 10px)}
}
.pz-ic.is-on{background:var(--pz-tint);color:var(--pz-accent)}
.pz-tile.is-on{background:var(--pz-tint);border-color:#cfdcf3;color:var(--pz-accent)}
@media(prefers-reduced-motion:reduce){.pz-drawer,.pz-sheet,.pz-sov,.pz-scrim,.pz-pn{transition:none!important}}
`;

  const initNavbar = () => {
    if (window.__pzgNavbar) return;
    window.__pzgNavbar = true;

    const isCloudApp = !!document.getElementById('pzcApp');
    const ownTabbar = !!document.querySelector('.pzc-tabbar');
    if (isCloudApp) document.documentElement.classList.add('pz-cloud');
    if (!document.querySelector('link[href*="family=Plus+Jakarta+Sans"]')) {
      const f = document.createElement('link'); f.rel = 'stylesheet';
      f.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(f);
    }

    const allLinks = NAV.reduce((a, g) => a.concat(g.links), []);
    const U = { user: null, ready: false };
    try { const c = JSON.parse(sessionStorage.getItem(CACHE_KEY)); if (c && c.loggedIn) { U.user = c; U.ready = true; } } catch (e) { }
    const isIn = () => !!(U.user && U.user.loggedIn);

    /* ---------- notifications (bell) ---------- */
    const NT = { count: 0, list: [], t: 0, busy: false, loaded: false, ui: null };
    const ntUi = () => NT.ui || (NT.ui = new Promise((res, rej) => {
      if (window.PZGNotifUI) return PZGNotifUI.ready.then(() => res(window.PZGNotifUI));
      const s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/notif-ui.js';
      s.onload = () => window.PZGNotifUI ? PZGNotifUI.ready.then(() => res(window.PZGNotifUI)) : rej(); s.onerror = rej; document.head.appendChild(s);
    }));
    const ntBadge = () => NT.count > 0 ? '<span class="pz-badge">' + (NT.count > 99 ? '99+' : NT.count) + '</span>' : '';
    const ntHtml = () => NT.loaded && window.PZGNotifUI ? PZGNotifUI.listHtml(NT.list) : '<div class="pz-rn">Loading\u2026</div>';
    const ntPaint = () => {
      const l = authEl.querySelector('.pz-nl'); if (l) l.innerHTML = ntHtml();
      const b = authEl.querySelector('.pz-bell');
      if (b) { const o = b.querySelector('.pz-badge'); if (o) o.remove(); b.insertAdjacentHTML('beforeend', ntBadge()); }
    };
    const ntCount = () => {
      if (!isIn()) return;
      fetch(API_NOTIF + '?action=count', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null)
        .then(d => { if (d && d.success) { NT.count = +d.count || 0; ntPaint(); } }).catch(() => { });
    };
    const ntLoad = (force) => {
      if (!isIn() || NT.busy || (!force && Date.now() - NT.t < 10000)) return;
      NT.busy = true;
      Promise.all([ntUi(), fetch(API_NOTIF + '?action=list&lite=1', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null)])
        .then(([, d]) => { if (d && d.success) { NT.list = d.items; NT.count = +d.count || 0; NT.loaded = true; NT.t = Date.now(); ntPaint(); } })
        .catch(() => { }).then(() => { NT.busy = false; });
    };
    setInterval(() => { if (!document.hidden) ntCount(); }, 90000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ntCount(); });
    document.addEventListener('pzn:count', (e) => { NT.count = +e.detail || 0; ntPaint(); });
    const profileHref = () => '/profile/' + encodeURIComponent((U.user && U.user.username) || '');
    const accountLinks = () => [
      { l: 'My Profile', h: profileHref(), ic: 'user', d: 'Your public page', k: 'account' },
      { l: 'My Analytics', h: '/profile-analytics', ic: 'chart', d: 'Views and reach', k: 'stats insights views' },
      { l: 'My Certificates', h: '/certificates/my_certificates', ic: 'award', d: 'Awards you have earned', k: 'claim certificate' },
      { l: 'Settings', h: '/user/settings', ic: 'sliders', d: 'Account and security', k: 'preferences password security 2fa passkey' },
      { l: 'Membership & Pricing', h: '/membership', ic: 'crown', d: 'Plans and billing', k: 'pro plan billing' }
    ];
    const avatar = (cls, size) => {
      const u = U.user || {}, n = String(u.fullName || u.username || '?').trim(), i = esc(n.charAt(0).toUpperCase());
      return u.avatar
        ? '<img class="pz-av ' + cls + '" src="' + esc(u.avatar) + '" alt="" width="' + size + '" height="' + size + '" decoding="async" data-i="' + i + '">'
        : '<span class="pz-av ' + cls + '" style="width:' + size + 'px;height:' + size + 'px">' + i + '</span>';
    };
    document.addEventListener('error', (e) => {
      const t = e.target;
      if (t && t.tagName === 'IMG' && t.classList.contains('pz-av')) {
        const s = document.createElement('span'); s.className = t.className;
        s.style.cssText = 'width:' + t.width + 'px;height:' + t.height + 'px'; s.textContent = t.getAttribute('data-i') || '?'; t.replaceWith(s);
      }
    }, true);

    /* ---------- personal bits: greeting, recent pages, pins ---------- */
    const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
    const rel = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
    const here = () => (location.pathname.replace(/\/+$/, '') || '/').replace(/\.php$/i, '');
    const okPath = (p) => typeof p === 'string' && /^\/(?!\/)/.test(p);
    const visits = (n) => store.get(VISIT_KEY, []).filter(r => r && okPath(r.p) && typeof r.t === 'string' && r.p !== here()).slice(0, n);
    const pinned = () => store.get(PIN_KEY, []).filter(r => r && okPath(r.p) && typeof r.t === 'string');
    const pageTitle = () => {
      const p = here().toLowerCase(), hit = allLinks.find(l => l.h.toLowerCase().replace(/\/+$/, '') === p);
      let t = hit ? hit.l : document.title.replace(/\s*[|\u2014\u2013-]\s*PhotoZone Graphy.*$/i, '').trim();
      if (!t || t.length > 70) t = (here().split('/').filter(Boolean).pop() || 'Page').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      return t;
    };
    if (here() !== '/' && !NOVISIT.test(here())) setTimeout(() => {
      const p = here(), list = store.get(VISIT_KEY, []).filter(r => r && r.p !== p);
      list.unshift({ p, t: pageTitle(), ts: Date.now() });
      store.set(VISIT_KEY, list.slice(0, 12));
    }, 1200);
    const togglePin = () => {
      const p = here();
      let list = pinned();
      if (list.some(x => x.p === p)) list = list.filter(x => x.p !== p);
      else { list.unshift({ p, t: pageTitle() }); list = list.slice(0, 8); }
      store.set(PIN_KEY, list);
    };

    /* ---------- page-aware main action (the Upload button) ---------- */
    let ACTION = null, sheetMode = 'explore';
    const cloudUpload = () => { const b = document.getElementById('pzcUploadBtn') || document.getElementById('pzcFileInput'); if (b) b.click(); };
    const action = () => ACTION || (isCloudApp
      ? { label: 'Upload to Cloud', short: 'Upload', ic: 'upload', fn: cloudUpload }
      : { label: 'Upload', short: 'Upload', ic: 'upload', h: '/upload_image' });
    const runAction = () => { const a = action(); if (a.fn) a.fn(); else if (a.h) location.assign(a.h); };
    const actBtn = (cls, size, short) => {
      const a = action(), inner = ic(a.ic, size) + esc(short ? a.short : a.label);
      return a.h ? '<a class="' + cls + '" href="' + esc(a.h) + '">' + inner + '</a>' : '<button type="button" class="' + cls + '" data-pz-act>' + inner + '</button>';
    };
    const renderCloudSheet = () => {
      const view = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'photos';
      const sl = document.getElementById('pzcStorageLabel'), stt = sl ? sl.textContent.trim() : '';
      sheet.innerHTML = '<div class="pz-grab"></div><h3>Your Cloud</h3>' +
        (stt && !/loading/i.test(stt) ? '<p class="pz-note" style="margin:-6px 2px 12px">' + esc(stt) + '</p>' : '') +
        '<div class="pz-tiles">' + CLOUD_VIEWS.map(v => '<a class="pz-tile' + (v[0] === view ? ' is-on' : '') + '" href="#/' + v[0] + '"><span class="pz-it-ic">' + ic(v[2], 18) + '</span><span>' + v[1] + '</span></a>').join('') + '</div>' +
        '<button type="button" class="pz-btn pz-btn-p" data-pz-act>' + ic('upload', 17) + 'Upload to Cloud</button>';
    };

    /* ---------- DOM ---------- */
    const pre = document.createElement('link'); pre.rel = 'preload'; pre.as = 'image'; pre.href = LOGO; document.head.appendChild(pre);
    const st = document.createElement('style'); st.textContent = navCss; document.head.appendChild(st);

    const itemHtml = (l) => '<a class="pz-it' + (isCur(l.h) ? ' is-on' : '') + '" href="' + esc(l.h) + '"><span class="pz-it-ic">' + ic(l.ic, 18) + '</span><span><b>' + esc(l.l) + '</b>' + (l.d ? '<small>' + esc(l.d) + '</small>' : '') + '</span></a>';
    const ddHtml = (g) => '<div class="pz-dd' + (g.links.some(l => isCur(l.h)) ? ' is-current' : '') + '"><button type="button" class="pz-dd-btn" aria-expanded="false" aria-haspopup="true">' + g.title + ic('chev', 14) + '</button><div class="pz-pn' + (g.side === 'r' ? ' pz-r' : '') + (g.cols ? ' pz-cols' : '') + '">' + g.links.map(itemHtml).join('') + '</div></div>';

    const header = document.createElement('header');
    header.className = 'pz-header';
    header.innerHTML =
      '<div class="pz-bar">' +
      '<a href="/" class="pz-logo" aria-label="PhotoZone Graphy home"><img src="' + LOGO + '" alt="PhotoZone Graphy" fetchpriority="high" decoding="async"></a>' +
      '<nav class="pz-nav pz-d-only" aria-label="Main">' + NAV.filter(g => g.side === 'l').map(ddHtml).join('') + '</nav>' +
      '<div class="pz-search pz-d-only"><span class="pz-si">' + ic('search', 17) + '</span><input id="pzSi" type="search" placeholder="Search PhotoZone" autocomplete="off" aria-label="Search"><div class="pz-res pz-float" id="pzSr"></div></div>' +
      '<div class="pz-actions">' +
      '<nav class="pz-nav pz-d-only" aria-label="More">' + NAV.filter(g => g.side === 'r').map(ddHtml).join('') + '</nav><span class="pz-sep pz-d-only"></span>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzSearchBtn" aria-label="Search">' + ic('search', 22) + '</button>' +
      '<div class="pz-auth" id="pzAuth"></div>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzMenuBtn" aria-label="Open menu" aria-expanded="false">' + ic('menu', 23) + '</button></div>' +
      '</div>';
    document.body.prepend(header);
    const spacer = document.createElement('div'); spacer.style.cssText = 'height:var(--pz-h);display:block'; document.body.insertBefore(spacer, header.nextSibling);

    const scrim = document.createElement('div'); scrim.className = 'pz-scrim';
    const drawer = document.createElement('aside'); drawer.className = 'pz-drawer'; drawer.setAttribute('aria-label', 'Menu');
    const sheet = document.createElement('div'); sheet.className = 'pz-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Explore');
    const sov = document.createElement('div'); sov.className = 'pz-sov'; sov.setAttribute('role', 'dialog'); sov.setAttribute('aria-label', 'Search');
    sov.innerHTML = '<div class="pz-sov-top"><div class="pz-sov-in">' + ic('search', 18) + '<input id="pzSovI" type="search" placeholder="Search PhotoZone" autocomplete="off" aria-label="Search"></div><button type="button" class="pz-sov-x" data-pz-close>Cancel</button></div><div class="pz-sov-body pz-res" id="pzSovR"></div>';
    document.body.append(scrim, drawer, sheet, sov);

    let bnav = null;
    if (!NO_BNAV.test(location.pathname)) {   // Cloud has its own tab bar
      bnav = document.createElement('nav'); bnav.className = 'pz-bnav'; bnav.setAttribute('aria-label', 'Quick navigation');
      document.body.appendChild(bnav); document.body.classList.add('pz-has-bnav');
    }
    const authEl = header.querySelector('#pzAuth'), menuBtn = header.querySelector('#pzMenuBtn');

    /* ---------- render by state ---------- */
    const renderAuth = () => {
      if (!U.ready) { authEl.innerHTML = ''; return; }
      if (!isIn()) {
        authEl.innerHTML = '<a class="pz-ic pz-d-only" href="/contact" title="Contact us" aria-label="Contact us">' + ic('mail', 21) + '</a><a class="pz-btn pz-btn-l pz-d-only pz-xl" href="/membership">Pricing</a><a class="pz-btn pz-btn-l" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p pz-hide-sm" href="/auth/signup">Sign up</a>';
        return;
      }
      const u = U.user, name = u.fullName || u.username || 'Account', pro = u.plan === 'pro', rv = visits(3);
      authEl.innerHTML =
        '<a class="pz-ic pz-d-only pz-xl' + (isCur('/cloud') ? ' is-on' : '') + '" href="/cloud" title="PhotoZone Cloud" aria-label="PhotoZone Cloud">' + ic('cloud', 21) + '</a>' +
        '<div class="pz-dd pz-notif"><button type="button" class="pz-dd-btn pz-bell" aria-expanded="false" aria-haspopup="true" aria-label="Notifications">' + ic('bell', 21) + ntBadge() + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-nh"><span>Notifications</span><button type="button" data-pz-nread>Mark all read</button></div><div class="pz-nl">' + ntHtml() + '</div><a class="pz-nf" href="/notifications">View all notifications</a></div></div>' +
        actBtn('pz-btn pz-btn-p pz-d-only', 17, false) +
        '<div class="pz-dd pz-d-only"><button type="button" class="pz-dd-btn pz-avbtn" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">' + avatar('', 36) + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-ah">' + avatar('', 48) + '<span><small>' + greet() + '</small><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span><i class="pz-pill' + (pro ? ' is-pro' : '') + '">' + (pro ? 'Pro' : 'Free') + '</i></div>' +
        accountLinks().map(itemHtml).join('') +
        (rv.length ? '<div class="pz-sl">Recently visited</div>' + rv.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '') +
        '<div class="pz-sl"></div><button type="button" class="pz-it" data-pz-logout><span class="pz-it-ic">' + ic('logout', 18) + '</span><span><b>Sign out</b></span></button></div></div>';
    };

    const bKey = () => {
      if (cur() === '/') return 'home';
      if (isCur('/upload_image')) return 'upload';
      if (isCur('/cloud')) return 'cloud';
      if (isIn() && (isCur(profileHref()) || isCur('/profile-analytics') || isCur('/user/settings') || isCur('/certificates/my_certificates'))) return 'me';
      if (isCur('/auth/login')) return 'login';
      if (isCur('/auth/signup')) return 'join';
      if (allLinks.some(l => isCur(l.h))) return 'explore';
      return '';
    };
    const renderBottom = () => {
      if (!bnav) return;
      if (!U.ready) { bnav.innerHTML = ''; return; }
      const k = bKey(), on = (n) => k === n ? ' is-on' : '';
      const A = (n, h, i, t) => '<a class="pz-bi' + on(n) + '" href="' + h + '"' + (k === n ? ' aria-current="page"' : '') + '>' + ic(i, 23) + '<span>' + t + '</span></a>';
      const B = (n, id, i, t) => '<button type="button" class="pz-bi' + on(n) + '" id="' + id + '">' + ic(i, 23) + '<span>' + t + '</span></button>';
      const CA = () => {
        const a = action(), inner = '<span class="pz-bc">' + ic(a.ic, 24) + '</span><span>' + esc(a.short) + '</span>';
        return a.h ? '<a class="pz-bi pz-bi-c" href="' + esc(a.h) + '">' + inner + '</a>' : '<button type="button" class="pz-bi pz-bi-c" data-pz-act>' + inner + '</button>';
      };
      bnav.innerHTML = isIn()
        ? A('home', '/', 'home', 'Home') + B('explore', 'pzBExplore', 'compass', 'Explore') + CA() + (isCloudApp ? B('cloud', 'pzBCloud', 'cloud', 'Cloud') : A('cloud', '/cloud', 'cloud', 'Cloud')) +
        '<a class="pz-bi' + on('me') + '" href="' + esc(profileHref()) + '">' + avatar('pz-bav', 26) + '<span>Profile</span></a>'
        : A('home', '/', 'home', 'Home') + B('explore', 'pzBExplore', 'compass', 'Explore') + C('/auth/signup', 'Join') + B('search', 'pzBSearch', 'search', 'Search') + A('login', '/auth/login', 'user', 'Log in');
    };

    // Phone menu = the sidebar's best parts (profile on top, recent, pinned, accordion, Go Pro, settings/sign out)
    const renderDrawer = () => {
      const keep = drawer.querySelector('.pz-dbody'), y = keep ? keep.scrollTop : 0;
      const u = U.user || {}, name = u.fullName || u.username || 'Account', pro = u.plan === 'pro', inn = U.ready && isIn();
      const dl = (l) => '<a class="pz-dl' + (isCur(l.h) ? ' is-on' : '') + '" href="' + esc(l.h) + '">' + ic(l.ic, 18) + '<span>' + esc(l.l) + '</span></a>';
      let top = '';
      if (inn) {
        top = '<a class="pz-du" href="' + esc(profileHref()) + '">' + avatar('', 54) + '<span><small>' + greet() + '</small><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span><i class="pz-pill' + (pro ? ' is-pro' : '') + '">' + (pro ? 'Pro' : 'Free') + '</i></a>' +
          '<div class="pz-dq">' + actBtn('pz-btn pz-btn-p', 17, true) + '<a class="pz-btn" href="/cloud">' + ic('cloud', 17) + 'Cloud</a></div>';
      } else if (U.ready) {
        top = '<div class="pz-du pz-du-g"><b>Join PhotoZone Graphy</b><small>Upload, enter contests and get discovered.</small></div><div class="pz-dq"><a class="pz-btn" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p" href="/auth/signup">Sign up</a></div>';
      }
      const sl = document.getElementById('pzcStorageLabel'), stText = sl ? sl.textContent.trim() : '';
      const cloudG = isCloudApp
        ? '<details class="pz-ag" name="pzag" open><summary>Your Cloud' + ic('chev', 16) + '</summary>' +
        CLOUD_VIEWS.map(v => '<a class="pz-dl" href="#/' + v[0] + '">' + ic(v[2], 18) + '<span>' + v[1] + '</span></a>').join('') +
        (stText && !/loading/i.test(stText) ? '<p class="pz-note">' + esc(stText) + '</p>' : '') + '</details>' : '';
      const pro2 = (inn && !pro) ? '<a class="pz-pro" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads</span></a>' : '';
      const pins = pinned(), recs = visits(3), hp = here(), isPinned = pins.some(x => x.p === hp), canPin = hp !== '/' && !NOVISIT.test(hp);
      const pinHtml = pins.length ? '<div class="pz-dl-h">Pinned</div>' + pins.map(x => '<a class="pz-r2" href="' + esc(x.p) + '">' + ic('pin', 15) + '<span>' + esc(x.t) + '</span></a>').join('') : '';
      const recHtml = (recs.length || canPin)
        ? '<div class="pz-dl-h">Recently visited' + (canPin ? '<button type="button" data-pz-pin>' + (isPinned ? 'Unpin this page' : 'Pin this page') + '</button>' : '') + '</div>' +
        recs.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '';
      const groups = (inn ? [{ id: 'account', title: 'My account', links: accountLinks() }] : []).concat(NAV)
        .map(g => '<details class="pz-ag" name="pzag"' + (!isCloudApp && g.links.some(l => isCur(l.h)) ? ' open' : '') + '><summary>' + g.title + ic('chev', 16) + '</summary>' + g.links.map(dl).join('') + '</details>').join('');
      drawer.innerHTML =
        '<div class="pz-dh"><img src="' + LOGO + '" alt="PhotoZone Graphy"><a class="pz-ic" href="/contact" aria-label="Contact us" style="margin-left:auto">' + ic('mail', 20) + '</a><button type="button" class="pz-ic" data-pz-close aria-label="Close menu">' + ic('x', 21) + '</button></div>' +
        '<div class="pz-dbody">' + top + '<button type="button" class="pz-dsearch" id="pzDSearch">' + ic('search', 18) + '<span>Find a page, person or contest</span></button>' +
        pro2 + pinHtml + recHtml + '<div class="pz-dl-h">Menu</div>' + cloudG + groups + '</div>' +
        '<div class="pz-df">' + (inn ? '<div class="pz-dfa"><a class="pz-btn" href="/user/settings">' + ic('sliders', 16) + 'Settings</a><button type="button" class="pz-btn" data-pz-logout>' + ic('logout', 16) + 'Sign out</button></div>' : '') +
        '<div class="pz-df-r">' + SOCIAL.map(s => '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>').join('') + '<a href="/legal/terms">Terms</a><a href="/legal/privacy-policy">Privacy</a></div></div>';
      const nb = drawer.querySelector('.pz-dbody'); if (nb && y) nb.scrollTop = y;
    };

    const SHEET_TILES = ['/curated', '/gallery', '/contests', '/merit_list', '/photographers', '/Juror', '/certificates/verify', '/membership'];
    const renderSheet = () => {
      if (sheetMode === 'cloud' && isCloudApp) { renderCloudSheet(); return; }
      const u = U.user || {}, last = visits(1)[0], first = String(u.fullName || u.username || '').trim().split(/\s+/)[0];
      sheet.innerHTML = '<div class="pz-grab"></div><h3>' + (isIn() && first ? greet() + ', ' + esc(first) : 'Explore PhotoZone') + '</h3>' +
        (last ? '<a class="pz-resume" href="' + esc(last.p) + '"><span class="pz-it-ic">' + ic('clock', 18) + '</span><span><small>Pick up where you left off</small><b>' + esc(last.t) + '</b></span>' + ic('arrowr', 18) + '</a>' : '') +
        '<div class="pz-tiles">' + SHEET_TILES.map(h => allLinks.find(l => l.h === h)).filter(Boolean).map(l => '<a class="pz-tile" href="' + esc(l.h) + '"><span class="pz-it-ic">' + ic(l.ic, 18) + '</span><span>' + esc(l.l) + '</span></a>').join('') +
        '</div><button type="button" class="pz-btn" data-pz-more>Everything else</button>';
    };

    let pIdx = null;
    const renderAll = () => { pIdx = null; renderAuth(); renderBottom(); renderDrawer(); renderSheet(); };
    const setUser = (u) => { U.user = (u && u.loggedIn) ? u : { loggedIn: false }; U.ready = true; renderAll(); ntCount(); };

    /* ---------- dropdowns ---------- */
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)');
    const openDd = (dd) => { header.querySelectorAll('.pz-dd.is-open').forEach(x => { if (x !== dd) closeDd(x); }); dd.classList.add('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'true'); if (dd.classList.contains('pz-notif')) ntLoad(); };
    const closeDd = (dd) => { dd.classList.remove('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'false'); };
    const closeAllDd = () => header.querySelectorAll('.pz-dd.is-open').forEach(closeDd);
    header.addEventListener('mouseover', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'); if (dd) { clearTimeout(dd._t); openDd(dd); } });
    header.addEventListener('mouseout', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'); if (dd && !dd.contains(e.relatedTarget)) dd._t = setTimeout(() => closeDd(dd), 160); });
    header.addEventListener('click', (e) => {
      const b = e.target.closest('.pz-dd-btn');
      if (b) { const dd = b.parentNode; if (fine.matches || !dd.classList.contains('is-open')) openDd(dd); else closeDd(dd); return; }
      const ni = e.target.closest('.pzn-item');
      if (ni && ni.dataset.ids && ni.classList.contains('is-new') && window.PZGNotifUI) { PZGNotifUI.markRead(ni.dataset.ids); NT.count = Math.max(0, NT.count - ni.dataset.ids.split(',').length); }
      if (ni && ni.hasAttribute('data-nolink')) e.preventDefault();
      if (e.target.closest('[data-pz-nread]')) { e.preventDefault(); if (window.PZGNotifUI) PZGNotifUI.call('read_all', {}).then(() => { NT.list.forEach(n => { n.read = true; }); NT.count = 0; ntPaint(); }).catch(() => { }); return; } if (e.target.closest('.pz-pn a')) closeAllDd();
      if (e.target.closest('[data-pz-act]')) { e.preventDefault(); runAction(); return; }
      const lo = e.target.closest('[data-pz-logout]'); if (lo) { e.preventDefault(); logout(lo); }
    });

    const logout = async (btn) => {
      if (btn.dataset.busy === '1') return;
      btn.dataset.busy = '1';
      const label = btn.innerHTML; btn.textContent = 'Signing out\u2026';
      try {
        const r = await fetch('/auth/logout.php', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'X-PZG-Logout': '1', 'Accept': 'application/json' } });
        if (!r.ok) throw new Error('logout failed');
        const j = await r.json(); if (!j.success) throw new Error('not confirmed');
        try { sessionStorage.removeItem(CACHE_KEY); } catch (e) { }
        window.dispatchEvent(new CustomEvent('pzg:auth-changed', { detail: { loggedIn: false } }));
        location.reload();
      } catch (e) { btn.dataset.busy = '0'; btn.innerHTML = label; alert('Could not sign out. Please try again.'); }
    };

    /* ---------- layers ---------- */
    let layer = null, mS = null;
    const tawk = (show) => { try { window.Tawk_API && window.Tawk_API[show ? 'showWidget' : 'hideWidget'](); } catch (e) { } };
    const closeAll = () => {
      if (!layer) return;
      [drawer, sheet, sov, scrim].forEach(x => x.classList.remove('is-on'));
      document.documentElement.classList.remove('pz-lock');
      menuBtn.setAttribute('aria-expanded', 'false');
      layer = null; tawk(true);
    };
    const openLayer = (name) => {
      closeAll(); layer = name;
      if (name === 'drawer') renderDrawer();
      if (name === 'sheet') renderSheet();
      ({ drawer, sheet, sov })[name].classList.add('is-on');
      if (name !== 'sov') scrim.classList.add('is-on');
      document.documentElement.classList.add('pz-lock');
      menuBtn.setAttribute('aria-expanded', String(name === 'drawer'));
      tawk(false);
      if (name === 'sov') { sov.querySelector('#pzSovI').focus(); mS.run(); }
    };
    menuBtn.addEventListener('click', () => layer === 'drawer' ? closeAll() : openLayer('drawer'));
    header.querySelector('#pzSearchBtn').addEventListener('click', () => openLayer('sov'));
    scrim.addEventListener('click', closeAll);
    drawer.addEventListener('click', (e) => {
      if (e.target.closest('[data-pz-close]')) { closeAll(); return; }
      if (e.target.closest('#pzDSearch')) { openLayer('sov'); return; }
      if (e.target.closest('[data-pz-pin]')) { togglePin(); renderDrawer(); return; }
      if (e.target.closest('[data-pz-act]')) { closeAll(); runAction(); return; }
      const lo = e.target.closest('[data-pz-logout]'); if (lo) { e.preventDefault(); logout(lo); return; }
      if (e.target.closest('a[href^="#"]')) closeAll();   // Cloud views
    });
    sheet.addEventListener('click', (e) => {
      if (e.target.closest('[data-pz-more]')) { openLayer('drawer'); return; }
      if (e.target.closest('[data-pz-act]')) { closeAll(); runAction(); return; }
      if (e.target.closest('a[href^="#"]')) closeAll();
    });
    sov.addEventListener('click', (e) => { if (e.target.closest('[data-pz-close]')) closeAll(); });
    if (bnav) bnav.addEventListener('click', (e) => {
      if (e.target.closest('#pzBExplore')) { sheetMode = 'explore'; openLayer('sheet'); }
      else if (e.target.closest('#pzBCloud')) { sheetMode = 'cloud'; openLayer('sheet'); }
      else if (e.target.closest('[data-pz-act]')) runAction();
      else if (e.target.closest('#pzBSearch')) openLayer('sov');
    });
    ['pzg:login-nudge', 'pzg:support-nudge', 'pzg:upload-wizard'].forEach(n => window.addEventListener(n, (e) => { if (e.detail && e.detail.action === 'shown') closeAll(); }));
    window.addEventListener('pzg:auth-changed', (e) => { if (e.detail && e.detail.loggedIn === false) setUser({ loggedIn: false }); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) closeAll(); });
    window.addEventListener('resize', () => { const w = window.innerWidth; if (w >= 1024 || (w >= 768 && layer === 'sheet')) closeAll(); }, { passive: true });

    /* ---------- smart search ---------- */
    const pagesIndex = () => {
      if (pIdx) return pIdx;
      const seen = new Set(), out = [];
      const add = (l, g) => { const k = String(l.h).toLowerCase(); if (seen.has(k)) return; seen.add(k); out.push({ l: l.l, h: l.h, ic: l.ic || 'search', k: l.k || '', g }); };
      NAV.forEach(g => g.links.forEach(l => add(l, g.title)));
      if (isIn()) accountLinks().forEach(l => add(l, 'Account'));
      if (isCloudApp) CLOUD_VIEWS.forEach(v => add({ l: 'Cloud: ' + v[1], h: '#/' + v[0], ic: v[2], k: 'cloud files' }, 'Cloud'));
      SEARCH_ONLY.forEach(l => { if (l.guest && isIn()) return; add(l, l.g || 'Page'); });
      return (pIdx = out);
    };
    const score = (it, toks) => {
      const ws = it._w || (it._w = words(it.l + ' ' + it.k + ' ' + it.g)), full = norm(it.l + ' ' + it.k);
      let t = 0;
      for (const q of toks) {
        let b = 0;
        for (const w of ws) { if (w === q) b = Math.max(b, 4); else if (w.startsWith(q)) b = Math.max(b, 3); }
        if (!b && full.includes(q)) b = 2;
        if (!b && q.length >= 4 && ws.some(w => near(w, q))) b = 1;
        if (!b) return 0;
        t += b;
      }
      return norm(it.l).startsWith(toks.join(' ')) ? t + 3 : t;
    };
    const searchPages = (toks) => pagesIndex().map(it => ({ it, s: score(it, toks) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s)
      .map(x => ({ l: x.it.l, h: x.it.h, ic: x.it.ic, s: x.it.g, tag: 'Page' }));

    // Only reads text already visible to this visitor. Add data-nosearch to any block that should be skipped.
    let pgIdx = null, pgT = 0;
    const pageIndex = () => {
      if (pgIdx && Date.now() - pgT < 20000) return pgIdx;
      const skip = '.pz-header,.pz-drawer,.pz-sheet,.pz-sov,.pz-bnav,.pzsb,.pzsb-tab,[data-nosearch],script,style,noscript,select,option,textarea';
      const sel = 'h1,h2,h3,h4,h5,p,li,a,button,td,dt,dd,figcaption,label', seen = new Set(), out = [];
      const els = document.querySelectorAll(sel);
      for (let i = 0; i < els.length && out.length < 1200; i++) {
        const el = els[i];
        if (el.closest(skip) || el.offsetParent === null) continue;
        if ([...el.children].some(c => c.matches(sel))) continue;
        const t = el.textContent.trim().replace(/\s+/g, ' ');
        if (t.length < 3 || t.length > 140 || seen.has(t)) continue;
        seen.add(t); out.push({ l: t, el });
      }
      pgT = Date.now(); return (pgIdx = out);
    };
    const searchPage = (toks) => pageIndex().map(it => ({ it, s: score({ l: it.l, k: '', g: '', _w: it._w }, toks) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s)
      .map(x => ({ l: x.it.l, ic: 'search', h: '#', el: x.it.el, tag: 'Here' }));
    const flash = (el) => { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('pz-hit'); void el.offsetWidth; el.classList.add('pz-hit'); setTimeout(() => el.classList.remove('pz-hit'), 1800); };
    const recents = () => store.get(RECENT_KEY, []).filter(x => typeof x === 'string').slice(0, 5);
    const saveRecent = (q) => { if (q.length < 2) return; store.set(RECENT_KEY, [q].concat(recents().filter(x => x !== q)).slice(0, 5)); };
    const REMOTE = { juror: ['Team and jury', 'shield', 'Juror'], staff: ['Team and jury', 'users', 'Team'], amb: ['Team and jury', 'globe', 'Ambassador'], cert: ['Certificates', 'badge', 'Certificate'], contest: ['Contests', 'trophy', 'Contest'], user: ['Members', 'user', 'Member'], photo: ['Photos', 'image', 'Photo'] };
    const GROUP_ORDER = ['Team and jury', 'Certificates', 'Pages', 'Contests', 'Members', 'Photos'];
    const cleanRemote = (r) => {
      if (!r || !REMOTE[r.t] || typeof r.l !== 'string' || !safeHref(r.h)) return null;
      return { t: r.t, l: r.l.slice(0, 80), s: typeof r.s === 'string' ? r.s.slice(0, 100) : '', h: r.h, ic: REMOTE[r.t][1], tag: REMOTE[r.t][2] };
    };

    const makeSearch = (input, box, floating) => {
      let rows = [], act = -1, seq = 0, timer = null, ctrl = null;
      const cache = new Map();
      const hide = () => { if (floating) box.classList.remove('is-open'); act = -1; };
      const paint = (groups, toks, empty) => {
        rows = []; let h = '';
        groups.forEach(g => {
          if (!g.rows.length) return;
          h += '<div class="pz-rg">' + g.label + '</div>';
          g.rows.forEach(r => {
            h += '<a class="pz-ri" role="option" href="' + esc(r.h || '#') + '" data-i="' + rows.length + '"><span class="pz-ri-ic">' + ic(r.ic, 17) + '</span><span class="pz-ri-t"><b>' + hl(r.l, toks) + '</b>' + (r.s ? '<small>' + esc(r.s) + '</small>' : '') + '</span>' + (r.q ? '<span class="pz-rx" role="button" title="Remove" aria-label="Remove ' + esc(r.l) + ' from recent searches">' + ic('x', 14) + '</span>' : (r.tag ? '<em>' + esc(r.tag) + '</em>' : '')) + '</a>';
            rows.push(r);
          });
        });
        box.innerHTML = h || '<div class="pz-rn">' + empty + '</div>';
        act = -1; if (floating) box.classList.add('is-open');
      };
      const idle = () => {
        const quick = ['/curated', '/contests', '/photographers', '/membership'].map(h => pagesIndex().find(i => i.h === h)).filter(Boolean).map(i => ({ l: i.l, h: i.h, ic: i.ic, s: i.g }));
        const rv = visits(3).map(r => ({ l: r.t, h: r.p, ic: 'clock', s: rel(r.ts) }));
        paint([{ label: 'Recent searches', rows: recents().map(q => ({ l: q, ic: 'search', h: '#', q })) }, { label: 'Recently visited', rows: rv }, { label: 'Quick links', rows: quick }], [], '');
      };
      const run = () => {
        const q = input.value.trim();
        if (!q) { idle(); return; }
        const toks = tokens(q), local = searchPages(toks), here2 = searchPage(toks);
        const groups = (remote) => []
          .concat(GROUP_ORDER.map(lab => lab === 'Pages' ? { label: 'Pages', rows: local.slice(0, 5) } : { label: lab, rows: remote.filter(r => REMOTE[r.t][0] === lab).slice(0, 8) }))
          .concat([{ label: 'On this page', rows: here2.slice(0, 4) }]);
        const empty = 'No matches for \u201c' + esc(q) + '\u201d';
        const key = q.toLowerCase(), hit = cache.get(key) || ([...cache].some(([k, v]) => !v.length && key.startsWith(k)) ? [] : undefined); paint(groups(hit || []), toks, empty);
        if (q.length < 2 || hit) return;
        clearTimeout(timer);
        const my = ++seq;
        timer = setTimeout(() => {
          if (ctrl) ctrl.abort();
          ctrl = new AbortController();
          fetch(API_SEARCH + '?q=' + encodeURIComponent(q), { credentials: 'same-origin', signal: ctrl.signal, headers: { 'Accept': 'application/json' } })
            .then(r => r.ok ? r.json() : null)
            .then(d => {
              if (!d || !Array.isArray(d.results)) return;
              const rs = d.results.slice(0, 30).map(cleanRemote).filter(Boolean);
              cache.set(key, rs);
              if (my === seq && input.value.trim() === q) paint(groups(rs), toks, empty);
            }).catch(() => { });
        }, 220);
      };
      input.addEventListener('input', run);
      if (floating) input.addEventListener('focus', run);
      input.addEventListener('keydown', (e) => {
        const els = [...box.querySelectorAll('.pz-ri')];
        if (e.key === 'Escape') { if (floating) { hide(); input.blur(); } return; }
        if (!els.length) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          act = e.key === 'ArrowDown' ? (act + 1) % els.length : (act - 1 + els.length) % els.length;
          els.forEach((x, i) => x.classList.toggle('is-act', i === act));
          els[act].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') { e.preventDefault(); els[act >= 0 ? act : 0].click(); }
      });
      box.addEventListener('click', (e) => {
        const a = e.target.closest('.pz-ri'); if (!a) return;
        const r = rows[+a.dataset.i]; if (!r) return;
        if (e.target.closest('.pz-rx')) { e.preventDefault(); e.stopPropagation(); store.set(RECENT_KEY, recents().filter(x => x !== r.q)); run(); input.focus(); return; }
        if (r.q) { e.preventDefault(); input.value = r.q; run(); input.focus(); return; }
        saveRecent(input.value.trim());
        if (r.el) { e.preventDefault(); closeAll(); hide(); flash(r.el); return; }
        if (String(r.h).charAt(0) === '#') closeAll();   // Cloud views: let the hash link work, then close
      });
      return { run, hide, input };
    };

    const dInput = header.querySelector('#pzSi'), dBox = header.querySelector('#pzSr');
    const dS = makeSearch(dInput, dBox, true);
    mS = makeSearch(sov.querySelector('#pzSovI'), sov.querySelector('#pzSovR'), false);
    document.addEventListener('click', (e) => {
      if (!header.contains(e.target)) closeAllDd();
      if (!dInput.parentNode.contains(e.target)) dS.hide();
    });
    // Ctrl/Cmd+K still works, it just isn't advertised
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.innerWidth >= 1024 && !isCloudApp) { dInput.focus(); dInput.select(); } else openLayer('sov');
      } else if (e.key === 'Escape') { closeAll(); closeAllDd(); dS.hide(); }
    });

    /* ---------- misc ---------- */
    window.addEventListener('scroll', () => header.classList.toggle('pz-scrolled', window.scrollY > 4), { passive: true });
    new MutationObserver(() => {
      const open = document.querySelector('.modal.open, .modal[style*="flex"], .lightbox.open, [data-modal="open"], .fancybox-active');
      header.classList.toggle('pz-behind', !!open); if (bnav) bnav.classList.toggle('pz-behind', !!open);
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });

    renderAll();
    window.PZGNavbar = {
      setAction(c) {
        if (!c || (typeof c.onClick !== 'function' && !/^\/(?!\/)/.test(c.href || ''))) return;
        ACTION = { label: String(c.label || 'Action').slice(0, 24), short: String(c.short || c.label || 'Action').slice(0, 10), ic: P[c.icon] ? c.icon : 'plus', fn: typeof c.onClick === 'function' ? c.onClick : null, h: typeof c.onClick === 'function' ? '' : c.href };
        renderAll();
      },
      clearAction() { ACTION = null; renderAll(); }
    };
    fetch(API_USER, { credentials: 'same-origin', cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) { if (!U.ready) setUser({ loggedIn: false }); return; }
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) { }
        setUser(d);
      })
      .catch(() => { if (!U.ready) setUser({ loggedIn: false }); });
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     SIDEBAR  (tablets and larger; never on phones; never on /auth /checkout /buy-package /admin)
     Everything it needs is above (navData). The only server call is /auth/sidebar-ajax.php (name, photo, plan).
     ═══════════════════════════════════════════════════════════════════════════ */
  const SB = {
    api: '/auth/sidebar-ajax.php',
    exclude: /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i,
    minW: 768, wideW: 1024, recentMax: 5, pinMax: 8,
    k: { collapsed: 'pzg_sb_collapsed', user: 'pzg_sb_user', open: 'pzg_sb_open', scroll: 'pzg_sb_scroll', recent: 'pzg_sb_recent', pins: 'pzg_sb_pins' }
  };

  // ── EDIT HERE: sidebar-only pages (pages in `navData` already appear automatically) ──
  const SB_TOP = [
    { label: 'Home', href: '/', exact: true }
  ];
  const SB_AFTER = [
    {
      id: 'services', label: 'Services', items: [
        { label: 'PhotoZone Transfer', href: '/transfer/create', tag: 'Pro' },
        { label: 'PhotoZone Cloud', href: '/cloud', tag: 'Pro' }]
    },
    { id: 'membership', label: 'Membership & pricing', href: '/membership' }
  ];
  const SB_ACCOUNT = (u) => ({
    id: 'account', label: 'My account', auth: true, items: [
      { label: 'My Profile', href: '/profile/' + encodeURIComponent(u.username || ''), mine: true },
      { label: 'Settings', href: '/user/settings' },
      { label: 'My Analytics', href: '/profile-analytics' },
      { label: 'My Certificates', href: '/certificates/my_certificates' }]
  });
  const SB_ADMIN = {
    id: 'admin', label: 'Admin', roles: ['admin', 'moderator'], items: [
      { label: 'Moderation Queue', href: '/admin_queue', roles: ['admin', 'moderator'] },
      { label: 'Visuals Queue', href: '/admin_visuals_queue', roles: ['admin', 'moderator'] },
      { label: 'Dashboard', href: '/admin', roles: ['admin'] },
      { label: 'Merit List', href: '/admin/admin_merit', roles: ['admin'] }]
  };

  const initSidebar = () => {
    if (window.top !== window.self || window.__pzgSidebar || SB.exclude.test(location.pathname)) return;
    window.__pzgSidebar = true;

    const store = (s) => ({
      get: (k) => { try { return s.getItem(k); } catch (e) { return null; } },
      set: (k, v) => { try { s.setItem(k, v); } catch (e) { } },
      del: (k) => { try { s.removeItem(k); } catch (e) { } }
    });
    const ls = store(window.localStorage), ss = store(window.sessionStorage);
    const jget = (st, k, d) => { try { return JSON.parse(st.get(k)) || d; } catch (e) { return d; } };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const mq = (q) => window.matchMedia(q).matches;
    const wide = () => mq('(min-width:' + SB.wideW + 'px)');
    const enough = () => mq('(min-width:' + SB.minW + 'px)');
    const collapsed = () => { const v = ls.get(SB.k.collapsed); return v === null ? !wide() : v === '1'; };
    const norm = (h) => ((h || '').toLowerCase().replace(/_/g, '-').replace(/\/+$/, '')) || '/';
    const curPath = () => (location.pathname.replace(/\/+$/, '') || '/').replace(/\.php$/i, '');

    let root, tab, scrim, user = null, groups = [], subs = [], subActive = '', sio = null, openId = null, query = '';

    /* nav = SB_TOP + navData groups + SB_AFTER + account + admin, filtered for who is looking, duplicates removed */
    const build = () => {
      const me = user && user.loggedIn ? user : null, seen = new Set();
      const keep = (it) => {
        if (it.auth && !me) return false;
        if (it.roles && !(me && it.roles.includes(me.role))) return false;
        const k = norm(it.href); if (seen.has(k)) return false; seen.add(k); return true;
      };
      const fromNav = navData.map(g => ({ id: g.title.toLowerCase(), label: g.title, items: g.subLinks.map(l => ({ label: l.label, href: l.href })) }));
      const all = [...SB_TOP, ...(me ? [SB_ACCOUNT(me)] : []), ...fromNav, ...SB_AFTER, SB_ADMIN];
      return all.map(g => {
        if (g.roles && !(me && g.roles.includes(me.role))) return null;
        if (!g.items) return keep(g) ? g : null;
        const items = g.items.filter(keep);
        return items.length ? Object.assign({}, g, { items }) : null;
      }).filter(Boolean);
    };

    /* the one page we are on: exact beats prefix, longer beats shorter */
    const findActive = () => {
      const p = curPath(), pl = norm(p), me = user && user.loggedIn ? user : null;
      let best = null, bs = 0;
      groups.forEach(g => (g.items || [g]).forEach(it => {
        let s = 0; const h = (it.href || '').replace(/\/+$/, '') || '/', hl = norm(h);
        if (it.mine) { const m = p.match(/^\/profile\/([^\/]+)/i); if (m && me && decodeURIComponent(m[1]).toLowerCase() === String(me.username || '').toLowerCase()) s = 1000; }
        else if (it.match && it.match.test(p)) s = 500 + h.length;
        else if (h === p) s = 900 + h.length;
        else if (hl === pl) s = 800 + h.length;
        else if (!it.exact && h !== '/' && p.startsWith(h + '/')) s = 300 + h.length;
        else if (!it.exact && hl !== '/' && pl.startsWith(hl + '/')) s = 200 + hl.length;
        if (s > bs) { bs = s; best = { g, it }; }
      }));
      if (!best && /^\/profile\//i.test(p)) groups.forEach(g => (g.items || []).forEach(it => { if (it.href === '/photographers') best = { g, it }; }));
      return best;
    };

    /* ── recent + pinned (this device only) ── */
    const labelFor = (p) => { let hit = null; navData.forEach(g => g.subLinks.forEach(l => { if (norm(l.href) === norm(p)) hit = l.label; })); return hit; };
    const recordVisit = () => {
      const p = curPath();
      if (p === '/') return;
      setTimeout(() => {
        let t = labelFor(p) || document.title.replace(/\s*[|\u2014\u2013-]\s*PhotoZone Graphy.*$/i, '').trim();
        if (!t || t.length > 70) t = p.split('/').filter(Boolean).pop().replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        let list = jget(ls, SB.k.recent, []).filter(r => r.p !== p);
        list.unshift({ p, t, ts: Date.now() });
        ls.set(SB.k.recent, JSON.stringify(list.slice(0, 12)));
        if (root) render(true);
      }, 1200);
    };
    const pins = () => jget(ls, SB.k.pins, []);
    const togglePin = (href, label) => {
      let list = pins();
      if (list.some(x => x.p === href)) list = list.filter(x => x.p !== href);
      else { list.unshift({ p: href, t: label }); list = list.slice(0, SB.pinMax); }
      ls.set(SB.k.pins, JSON.stringify(list)); render(true);
    };

    /* ── level 3: sections of the page we are on ── */
    const scanSections = () => {
      const out = [], tabs = document.querySelectorAll('.settings-nav-item[data-section]');
      if (tabs.length) { tabs.forEach(t => out.push({ key: t.getAttribute('data-section'), label: t.textContent.replace(/\s+/g, ' ').trim(), tab: t })); return out; }
      const els = [], marked = document.querySelectorAll('[data-sb-section]');
      if (marked.length) marked.forEach(e => els.push({ el: e, label: e.getAttribute('data-sb-section') }));
      else {
        const skip = '.pz-header,.pz-mobile-drawer,.pzsb,footer,[role="dialog"],.modal,.mm-overlay,nav,aside';
        document.querySelectorAll('h2').forEach(h => {
          if (h.closest(skip) || !h.offsetParent) return;
          const t = h.textContent.replace(/\s+/g, ' ').trim();
          if (t.length >= 3 && t.length <= 42) els.push({ el: h, label: t });
        });
      }
      const seen = {};
      els.slice(0, 40).forEach((o, i) => {
        const lk = o.label.toLowerCase(); if (seen[lk]) return; seen[lk] = 1;
        if (!o.el.id) o.el.id = 'sb-sec-' + i;
        out.push({ key: o.el.id, label: o.label, el: o.el });
      });
      return out.slice(0, 14);
    };
    const observeSections = () => {
      if (sio) sio.disconnect();
      if (!('IntersectionObserver' in window)) return;
      sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { subActive = e.target.id; markSubs(); } }), { rootMargin: '-90px 0px -65% 0px' });
      subs.forEach(s => { if (s.el) { s.el.style.scrollMarginTop = '88px'; sio.observe(s.el); } });
    };
    const markSubs = () => {
      if (!root) return;
      root.querySelectorAll('.pzsb-s').forEach(a => {
        const o = subs.find(s => s.key === a.getAttribute('data-k'));
        a.classList.toggle('is-on', !!(o && (o.tab ? o.tab.classList.contains('active') : a.getAttribute('data-k') === subActive)));
      });
    };
    const rescan = () => {
      if (!root) return;
      const next = scanSections(), sig = (a) => a.map(s => s.key + s.label).join('|');
      if (sig(next) === sig(subs)) return;
      subs = next; render(true); observeSections();
    };

    /* ── render ── */
    const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
    const tagline = () => {
      const h = new Date().getHours();
      return h < 5 ? 'Night owl? Long exposures await.' : h < 9 ? 'Soft morning light. Time to shoot.' : h < 12 ? 'Great light for street and landscapes.' : h < 16 ? 'Midday: hunt for shadows and contrast.' : h < 19 ? 'Golden hour is near. Grab your camera.' : h < 22 ? 'Blue hour magic. Share what you shot.' : 'After dark: try a long exposure.';
    };
    const rel = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

    function render(keepScroll) {
      if (!root) return;
      const nv = root.querySelector('.pzsb-nav'), top = nv.scrollTop, q = query.trim().toLowerCase(), pinList = pins(), pinSet = new Set(pinList.map(x => norm(x.p)));
      const a = findActive();
      if (openId === null) openId = a && a.g.items ? a.g.id : '';
      let html = '';

      if (!q && pinList.length) {
        html += '<div class="pzsb-lbl">Pinned</div>' + pinList.map(x => '<div class="pzsb-row"><a class="pzsb-l is-pinned" href="' + esc(x.p) + '">' + esc(x.t) + '</a><button type="button" class="pzsb-pin is-on" data-pin="' + esc(x.p) + '" data-t="' + esc(x.t) + '">Unpin</button></div>').join('');
      }
      if (!q) {
        const here = curPath(), rec = jget(ls, SB.k.recent, []).filter(r => r.p !== here).slice(0, SB.recentMax);
        if (rec.length) html += '<div class="pzsb-lbl">Recently visited<button type="button" class="pzsb-clr" data-clear="1">Clear</button></div>' +
          rec.map(r => '<a class="pzsb-r" href="' + esc(r.p) + '"><span class="pzsb-rt">' + esc(r.t) + '</span><span class="pzsb-rp">' + esc(rel(r.ts)) + '</span></a>').join('');
        html += '<div class="pzsb-lbl">Menu</div>';
      }
      groups.forEach(g => {
        if (!g.items) {
          if (q && g.label.toLowerCase().indexOf(q) < 0) return;
          const on1 = a && a.it === g;
          html += '<a class="pzsb-top1' + (on1 ? ' is-active' : '') + '" href="' + esc(g.href) + '"' + (on1 ? ' aria-current="page"' : '') + '>' + esc(g.label) + '</a>';
          return;
        }
        const rows = g.items.filter(it => !q || it.label.toLowerCase().indexOf(q) > -1 || g.label.toLowerCase().indexOf(q) > -1);
        if (!rows.length) return;
        const open = q ? true : g.id === openId;
        html += '<div class="pzsb-g' + (open ? ' is-open' : '') + '" data-g="' + esc(g.id) + '"><button type="button" class="pzsb-gh" aria-expanded="' + open + '"><span>' + esc(g.label) + '</span><span class="pzsb-n">' + g.items.length + '</span><i class="pzsb-caret" aria-hidden="true"></i></button><div class="pzsb-gc"><div class="pzsb-gi">';
        rows.forEach(it => {
          const on = a && a.it === it, pinned = pinSet.has(norm(it.href));
          html += '<div class="pzsb-row"><a class="pzsb-l' + (on ? ' is-active' : '') + '" href="' + esc(it.href) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(it.label) + (it.tag ? '<span class="pzsb-tag">' + esc(it.tag) + '</span>' : '') + '</a>' +
            '<button type="button" class="pzsb-pin' + (pinned ? ' is-on' : '') + '" data-pin="' + esc(it.href) + '" data-t="' + esc(it.label) + '">' + (pinned ? 'Unpin' : 'Pin') + '</button></div>';
          if (on && !q && subs.length) html += '<div class="pzsb-sub">' + subs.map(s => '<a class="pzsb-s" href="#' + esc(s.key) + '" data-k="' + esc(s.key) + '">' + esc(s.label) + '</a>').join('') + '</div>';
        });
        html += '</div></div></div>';
      });
      nv.innerHTML = html || '<p class="pzsb-none">No pages match \u201c' + esc(query) + '\u201d.</p>';
      nv.scrollTop = keepScroll ? top : (parseInt(ss.get(SB.k.scroll), 10) || 0);
      markSubs();
    }

    function renderFoot() {
      const el = root && root.querySelector('.pzsb-foot'); if (!el) return;
      const head = root.querySelector('.pzsb-hi');
      if (!user) { el.innerHTML = ''; return; }
      if (!user.loggedIn) {
        head.innerHTML = '<span>Welcome</span><b>PhotoZone</b><em>Share your photography with the world.</em>';
        el.innerHTML = '<div class="pzsb-tools"><a href="/gallery">Browse photos</a><button type="button" data-act="top">Back to top</button></div><div class="pzsb-guest"><a class="pzsb-btn pzsb-btn-p" href="/auth/signup">Create a free account</a><a class="pzsb-btn" href="/auth/login">Sign in</a></div>';
        return;
      }
      const name = user.fullName || user.username || 'Account', first = name.trim().split(/\s+/)[0], ini = esc(name.trim().charAt(0).toUpperCase());
      head.innerHTML = '<span>' + greeting() + '</span><b>' + esc(first) + '</b><em>' + tagline() + '</em>';
      const upsell = user.plan !== 'pro' ? '<a class="pzsb-up" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads</span><i>See plans</i></a>' : '';
      const av = user.avatar ? '<img class="pzsb-av" src="' + esc(user.avatar) + '" alt="" width="42" height="42" decoding="async">' : '<span class="pzsb-av pzsb-av-i">' + ini + '</span>';
      el.innerHTML = upsell +
        '<div class="pzsb-tools"><a href="/upload_image">Upload photo</a><button type="button" data-act="top">Back to top</button></div>' +
        '<div class="pzsb-card"><a class="pzsb-me" href="/profile/' + encodeURIComponent(user.username || '') + '">' + av +
        '<span class="pzsb-who"><b>' + esc(name) + '</b><span class="pzsb-pills"><span class="pzsb-pill' + (user.plan === 'pro' ? ' is-pro' : '') + '">' + (user.plan === 'pro' ? 'Pro' : 'Free') + '</span>' + (user.verified ? '<span class="pzsb-pill is-ver">Verified</span>' : '') + '</span></span></a>' +
        '<div class="pzsb-ua"><a href="/user/settings">Settings</a><a href="/auth/logout.php" data-pzg-sidebar-logout="1">Sign out</a></div></div>';
      const im = el.querySelector('img.pzsb-av');
      if (im) im.addEventListener('error', () => { const s = document.createElement('span'); s.className = 'pzsb-av pzsb-av-i'; s.textContent = name.trim().charAt(0).toUpperCase(); im.replaceWith(s); });
    }

    /* ── styles ── */
    const F = '"Plus Jakarta Sans",Inter,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
    const sbCss = `
.pzsb,.pzsb-tab{font-family:${F};-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
html.pzsb-shift body{padding-left:264px;overflow-x:clip}
.pzsb{--w:264px;position:fixed;left:0;top:var(--pz-h,64px);bottom:0;width:var(--w);z-index:90;display:flex;flex-direction:column;color:#1b2333;font-size:14px;box-sizing:border-box;
  background:linear-gradient(180deg,#ffffff 0%,#fbfcfe 100%);border-right:1px solid #e8ebf1;transform:translateX(-100%);transition:transform .26s cubic-bezier(.22,1,.36,1)}
.pzsb::before{content:"";position:absolute;inset:0 0 auto 0;height:120px;pointer-events:none;background:radial-gradient(120% 100% at 0% 0%,rgba(40,85,160,.07),transparent 70%)}
.pzsb *{box-sizing:border-box}.pzsb.is-open{transform:none}
.pzsb-head{position:relative;padding:14px 14px 8px}
.pzsb-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px}
.pzsb-hi{display:flex;flex-direction:column;gap:1px;min-width:0}.pzsb-hi span{font-size:12px;color:#7b8597;font-weight:600}.pzsb-hi em{font-style:normal;margin-top:3px;font-size:11.5px;line-height:1.35;color:#7b8597;font-weight:600}.pzsb-hi b{font-size:18px;font-weight:800;letter-spacing:-.02em;color:#0f1626;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-hide{flex:none;height:28px;padding:0 10px;border:1px solid #e3e7ee;border-radius:999px;background:#fff;color:#5d6778;font:700 11.5px/1 ${F};cursor:pointer;transition:background .15s,color .15s}.pzsb-hide:hover{background:#f2f5fa;color:#1b2333}
.pzsb-find{width:100%;height:38px;border:1px solid #e3e7ee;border-radius:11px;background:#f6f8fb;padding:0 12px;font:600 13px/1 ${F};color:#1b2333;outline:0;transition:border-color .15s,background .15s,box-shadow .15s;appearance:none}
.pzsb-find:focus{background:#fff;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.12)}.pzsb-find::placeholder{color:#8e98a9;font-weight:500}.pzsb-find::-webkit-search-cancel-button{display:none}
.pzsb-nav{position:relative;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:2px 10px 14px;scrollbar-width:none;-ms-overflow-style:none}.pzsb-nav::-webkit-scrollbar{display:none;width:0;height:0}
.pzsb-lbl{display:flex;align-items:center;justify-content:space-between;margin:14px 8px 6px;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#98a1b1}
.pzsb-clr{border:0;background:none;color:#98a1b1;font:700 10.5px/1 ${F};letter-spacing:.04em;text-transform:none;cursor:pointer;padding:2px 4px;border-radius:5px}.pzsb-clr:hover{color:#2855a0;background:#f0f4fb}
.pzsb-row{position:relative}
.pzsb-pin{position:absolute;right:6px;top:50%;transform:translateY(-50%);opacity:0;border:0;border-radius:6px;background:#eef2f9;color:#4b5a73;font:700 10.5px/1 ${F};padding:4px 7px;cursor:pointer;transition:opacity .15s}
.pzsb-row:hover .pzsb-pin,.pzsb-pin:focus-visible,.pzsb-pin.is-on{opacity:1}.pzsb-pin:hover{background:#e0e8f5;color:#2855a0}.pzsb-pin.is-on{background:#fff3d6;color:#8a5a00}
.pzsb-top1,.pzsb-gh{display:flex;align-items:center;width:100%;padding:10px 11px;border:0;border-radius:10px;background:none;color:#1b2333;font:700 13.5px/1.2 ${F};text-decoration:none;cursor:pointer;text-align:left;transition:background .15s}
.pzsb-gh span:first-child{flex:1}.pzsb-n{margin-right:8px;padding:1px 7px;border-radius:999px;background:#f0f3f8;color:#8a94a6;font-size:11px;font-weight:700}
.pzsb-top1:hover,.pzsb-gh:hover{background:#f3f6fb}.pzsb-top1.is-active{background:linear-gradient(90deg,#e8f0ff,#f4f8ff);color:#2855a0}
.pzsb-g:not(.is-open)>.pzsb-gh{color:#4a5568}.pzsb-g.is-open>.pzsb-gh{color:#0f1626}.pzsb-g.is-open>.pzsb-gh .pzsb-n{background:#e8f0ff;color:#2855a0}
.pzsb-caret{width:7px;height:7px;border-right:1.8px solid #98a1b1;border-bottom:1.8px solid #98a1b1;transform:rotate(-45deg);transition:transform .2s ease;margin:0 3px;flex:none}.pzsb-g.is-open .pzsb-caret{transform:rotate(45deg)}
.pzsb-gc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .26s cubic-bezier(.22,1,.36,1)}.pzsb-g.is-open>.pzsb-gc{grid-template-rows:1fr}.pzsb-gi{overflow:hidden;min-height:0;padding:1px 0 4px}
.pzsb-l{display:flex;align-items:center;gap:7px;position:relative;margin:1px 0;padding:8px 44px 8px 20px;border-radius:9px;color:#4b5667;font:600 13.5px/1.3 ${F};text-decoration:none;transition:background .15s,color .15s,transform .15s}
.pzsb-l:hover{background:#f3f6fb;color:#0f1626;transform:translateX(2px)}
.pzsb-l.is-active{background:linear-gradient(90deg,#e8f0ff,#f4f8ff);color:#2855a0;font-weight:700}
.pzsb-l.is-active::before{content:"";position:absolute;left:7px;top:9px;bottom:9px;width:3px;border-radius:3px;background:linear-gradient(180deg,#2855a0,#5b8ad6)}
.pzsb-l.is-pinned{padding-left:12px}.pzsb-tag{padding:1px 6px;border-radius:5px;background:#fff3d6;color:#8a5a00;font-size:10px;font-weight:800;letter-spacing:.02em}
.pzsb-sub{margin:2px 0 8px 26px;padding-left:11px;border-left:2px solid #e5eaf3}
.pzsb-s{display:block;padding:5px 9px;border-radius:7px;color:#6b7686;font:600 12.5px/1.35 ${F};text-decoration:none;transition:background .15s,color .15s}
.pzsb-s:hover{color:#0f1626;background:#f3f6fb}.pzsb-s.is-on{color:#2855a0;font-weight:800;background:#f1f6ff}
.pzsb-r{display:flex;flex-direction:column;gap:1px;padding:7px 10px;margin:1px 0;border-radius:9px;text-decoration:none;transition:background .15s}.pzsb-r:hover{background:#f3f6fb}
.pzsb-rt{font:700 13px/1.3 ${F};color:#2a3447;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pzsb-rp{font:600 11.5px/1.2 ${F};color:#9aa3b3}
.pzsb-none{margin:16px 10px;color:#8a93a3;font-size:13px;line-height:1.5}
.pzsb-foot{position:relative;flex:none;padding:8px 12px 12px;border-top:1px solid #e8ebf1;background:#fff}
.pzsb-up{display:block;margin:2px 0 8px;padding:11px 13px;border-radius:12px;text-decoration:none;color:#5c3d00;background:linear-gradient(135deg,#fff8e4,#ffeab8);border:1px solid #f3dca0;transition:transform .15s,box-shadow .15s}
.pzsb-up:hover{transform:translateY(-1px);box-shadow:0 6px 16px -8px rgba(138,90,0,.45)}.pzsb-up b{display:block;font-size:13.5px;font-weight:800}.pzsb-up span{display:block;margin-top:1px;font-size:12px;font-weight:600;opacity:.8}.pzsb-up i{display:inline-block;margin-top:6px;font-style:normal;font-size:11.5px;font-weight:800;text-decoration:underline;text-underline-offset:2px}
.pzsb-tools{display:flex;gap:6px;margin:0 0 8px}.pzsb-tools button,.pzsb-tools a{flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap;padding:0 4px;height:30px;border:1px solid #e6eaf1;border-radius:8px;background:#fff;color:#5d6778;font:700 11.5px/1 ${F};cursor:pointer;transition:background .15s,color .15s}.pzsb-tools button:hover,.pzsb-tools a:hover{background:#f3f6fb;color:#1b2333}
.pzsb-card{padding:8px;border-radius:14px;background:linear-gradient(180deg,#f8fafe,#f1f5fb);border:1px solid #e6ebf4}
.pzsb-me{display:flex;align-items:center;gap:10px;padding:2px;border-radius:10px;text-decoration:none;color:#1b2333}
.pzsb-av{flex:none;width:42px;height:42px;border-radius:50%;object-fit:cover;background:#e9eef6;box-shadow:0 0 0 2px #fff,0 0 0 3.5px #c9d7ee}.pzsb-av-i{display:grid;place-items:center;color:#2855a0;font-weight:800;font-size:17px}
.pzsb-who{min-width:0;display:flex;flex-direction:column;gap:5px}.pzsb-who b{font-size:13.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-pills{display:flex;gap:4px;flex-wrap:wrap}.pzsb-pill{padding:2px 8px;border-radius:999px;background:#e9edf4;color:#566072;font-size:10.5px;font-weight:800;line-height:1.45}
.pzsb-pill.is-pro{background:linear-gradient(135deg,#ffe9b0,#ffd978);color:#6b4500}.pzsb-pill.is-ver{background:#dff1e7;color:#1d6b43}
.pzsb-ua{display:flex;gap:4px;margin:6px 0 0}.pzsb-ua a{flex:1;text-align:center;padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #e6ebf4;color:#5d6778;font-size:12px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.pzsb-ua a:hover{background:#f3f6fb;color:#1b2333}
.pzsb-guest{display:grid;gap:8px}.pzsb-btn{display:flex;align-items:center;justify-content:center;height:40px;border:1px solid #d9dfe9;border-radius:10px;color:#1b2333;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s}
.pzsb-btn:hover{background:#f6f8fb}.pzsb-btn-p{background:#2855a0;border-color:#2855a0;color:#fff;box-shadow:0 8px 18px -10px rgba(40,85,160,.8)}.pzsb-btn-p:hover{background:#214a8f}
.pzsb-tab{position:fixed;left:0;top:calc(var(--pz-h,64px) + 14px);z-index:89;height:36px;padding:0 13px 0 12px;border:1px solid #e3e7ee;border-left:0;border-radius:0 10px 10px 0;background:#fff;color:#1b2333;font:800 12.5px/1 ${F};cursor:pointer;box-shadow:0 4px 14px rgba(20,28,45,.1)}
.pzsb-tab:hover{background:#f6f8fb}.pzsb-scrim{position:fixed;inset:var(--pz-h,64px) 0 0 0;z-index:88;background:rgba(16,22,34,.24)}
.pzsb :focus-visible,.pzsb-tab:focus-visible{outline:2px solid #2855a0;outline-offset:1px}
@media (max-width:1023.98px){.pzsb{--w:252px;box-shadow:8px 0 30px rgba(20,28,45,.16)}html.pzsb-shift body{padding-left:0}}
@media (max-width:767.98px){.pzsb,.pzsb-tab,.pzsb-scrim{display:none!important}html.pzsb-shift body{padding-left:0!important}}
@media print{.pzsb,.pzsb-tab{display:none!important}html.pzsb-shift body{padding-left:0!important}}
@media (prefers-reduced-motion:reduce){.pzsb,.pzsb-gc,.pzsb-caret,.pzsb-l{transition:none!important}}`;

    /* ── layout ── */
    const applyLayout = () => {
      if (!root) return;
      const show = !collapsed();
      root.classList.toggle('is-open', show);
      document.documentElement.classList.toggle('pzsb-shift', show && wide());
      tab.style.display = show ? 'none' : '';
      if (scrim) { scrim.remove(); scrim = null; }
      if (show && !wide()) { scrim = document.createElement('div'); scrim.className = 'pzsb-scrim'; scrim.addEventListener('click', () => setCollapsed(true)); document.body.appendChild(scrim); }
    };
    const setCollapsed = (v) => { ls.set(SB.k.collapsed, v ? '1' : '0'); applyLayout(); };

    const mount = () => {
      if (root || !enough()) return;
      if (!document.getElementById('pzsb-css')) { const st = document.createElement('style'); st.id = 'pzsb-css'; st.textContent = sbCss; document.head.appendChild(st); }
      if (!document.querySelector('link[href*="family=Plus+Jakarta+Sans"]')) {
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap'; document.head.appendChild(l);
      }
      root = document.createElement('aside'); root.className = 'pzsb'; root.setAttribute('aria-label', 'Site navigation');
      root.innerHTML = '<div class="pzsb-head"><div class="pzsb-top"><div class="pzsb-hi"><span>Explore</span><b>PhotoZone</b></div><button type="button" class="pzsb-hide" title="Hide sidebar ( [ )">Hide</button></div><input class="pzsb-find" type="search" placeholder="Find a page   ( / )" aria-label="Find a page" autocomplete="off"></div><nav class="pzsb-nav" aria-label="Pages"></nav><div class="pzsb-foot"></div>';
      tab = document.createElement('button'); tab.type = 'button'; tab.className = 'pzsb-tab'; tab.textContent = 'Menu'; tab.setAttribute('aria-label', 'Open navigation');
      document.body.appendChild(root); document.body.appendChild(tab);

      root.querySelector('.pzsb-hide').addEventListener('click', () => setCollapsed(true));
      tab.addEventListener('click', () => setCollapsed(false));
      root.querySelector('.pzsb-find').addEventListener('input', function () { query = this.value; render(true); });
      root.addEventListener('click', async (e) => {

        const logout = e.target.closest('[data-pzg-sidebar-logout]');

        if (logout) {
          e.preventDefault();

          if (logout.dataset.busy === '1') return;

          logout.dataset.busy = '1';
          logout.textContent = 'Signing out...';

          try {
            const response = await fetch('/auth/logout.php', {
              method: 'POST',
              credentials: 'same-origin',
              cache: 'no-store',
              headers: {
                'X-PZG-Logout': '1',
                'Accept': 'application/json'
              }
            });

            if (!response.ok) {
              throw new Error('Logout request failed');
            }

            const result = await response.json();

            if (!result.success) {
              throw new Error('Logout was not confirmed');
            }

            // Clear cached sidebar account details.
            ss.del(SB.k.user);

            // Switch sidebar to guest mode.
            user = { loggedIn: false };
            groups = build();

            // Refresh navigation and account footer.
            render(true);
            renderFoot();

            // Notify other page scripts that authentication changed.
            window.dispatchEvent(
              new CustomEvent('pzg:auth-changed', {
                detail: { loggedIn: false }
              })
            );

          } catch (error) {
            console.error('[PhotoZone Logout]', error);
            logout.dataset.busy = '0';
            logout.textContent = 'Sign out';
            alert('Could not sign out. Please try again.');
          }

          return;
        }

        const gh = e.target.closest('.pzsb-gh');
        if (gh) {   // one group open at a time
          const g = gh.parentNode, id = g.getAttribute('data-g'), was = g.classList.contains('is-open');
          root.querySelectorAll('.pzsb-g.is-open').forEach(x => { x.classList.remove('is-open'); x.firstChild.setAttribute('aria-expanded', 'false'); });
          if (!was) { g.classList.add('is-open'); gh.setAttribute('aria-expanded', 'true'); }
          openId = was ? '' : id; ss.set(SB.k.open, openId); return;
        }
        const pin = e.target.closest('.pzsb-pin'); if (pin) { togglePin(pin.getAttribute('data-pin'), pin.getAttribute('data-t')); return; }
        if (e.target.closest('[data-clear]')) { ls.del(SB.k.recent); render(true); return; }
        const act = e.target.closest('[data-act]');
        if (act) {
          if (act.getAttribute('data-act') === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
          else { const url = location.href.split('#')[0], done = () => { const o = act.textContent; act.textContent = 'Copied'; setTimeout(() => { act.textContent = o; }, 1400); }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done(); }
          return;
        }
        const s = e.target.closest('.pzsb-s');
        if (s) {
          e.preventDefault();
          const o = subs.find(x => x.key === s.getAttribute('data-k'));
          if (o && o.tab) o.tab.click(); else if (o && o.el) { o.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); subActive = o.key; }
          setTimeout(markSubs, 30); return;
        }
        if (e.target.closest('a[href]') && !wide()) setCollapsed(true);
      });
      root.querySelector('.pzsb-nav').addEventListener('scroll', function () { ss.set(SB.k.scroll, this.scrollTop); }, { passive: true });
      document.addEventListener('keydown', (e) => {
        if (!root) return;
        const typing = /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === 'Escape' && !wide() && !collapsed()) setCollapsed(true);
        else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
          if (e.key === '[') setCollapsed(!collapsed());
          else if (e.key === '/' && !collapsed()) { e.preventDefault(); root.querySelector('.pzsb-find').focus(); }
        }
      });
      document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.settings-nav-item')) setTimeout(markSubs, 30); }, true);
      window.addEventListener('resize', () => { clearTimeout(mount._t); mount._t = setTimeout(() => { if (!root) return; if (!enough()) { root.remove(); tab.remove(); if (scrim) scrim.remove(); root = tab = scrim = null; document.documentElement.classList.remove('pzsb-shift'); } else applyLayout(); }, 120); }, { passive: true });

      render(); renderFoot(); applyLayout();
      const go = () => { setTimeout(rescan, 400); setTimeout(rescan, 2500); setTimeout(rescan, 6000); };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
      window.addEventListener('resize', () => { if (!root && enough()) { mount(); } }, { passive: true });
    };

    /* paint at once from the last answer, then refresh from the server */
    const boot = () => {
      if (!enough()) { window.addEventListener('resize', function again() { if (enough()) { window.removeEventListener('resize', again); window.__pzgSidebar = false; initSidebar(); } }, { passive: true }); return; }
      if (wide() && !collapsed()) document.documentElement.classList.add('pzsb-shift');   // reserve the space first: no page jump
      openId = ss.get(SB.k.open);
      user = jget(ss, SB.k.user, null); groups = build();
      mount(); recordVisit();
      fetch(SB.api, { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => {
        if (!d) return;
        ss.set(SB.k.user, JSON.stringify(d));
        if (JSON.stringify(d) !== JSON.stringify(user)) { user = d; groups = build(); if (root) { render(true); renderFoot(); } }
      }).catch(() => { /* keep what we have */ });
    };
    boot();
  };

  const startAll = () => {
    initNavbar();

    try {
      initSidebar();
    } catch (e) {
      console.warn('[PZG sidebar]', e);
    }
  };

  /* ============================================================
     CENTRALIZED LOGIN NUDGE — NAVBAR + SIDEBAR
     No individual page setup required.
     ============================================================ */

  const PZG_NUDGE_SCRIPT =
    'https://cdn.photozonegraphy.com/js/login-nudge.js';

  let pzgNudgeLoading = null;

  function pzgLoadLoginNudge() {
    // Already available
    if (
      window.PZGLoginNudge &&
      typeof window.PZGLoginNudge.show === 'function'
    ) {
      return Promise.resolve(window.PZGLoginNudge);
    }

    // Avoid loading the script multiple times
    if (pzgNudgeLoading) {
      return pzgNudgeLoading;
    }

    pzgNudgeLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src = PZG_NUDGE_SCRIPT;
      script.async = true;

      script.onload = () => {
        if (
          window.PZGLoginNudge &&
          typeof window.PZGLoginNudge.show === 'function'
        ) {
          resolve(window.PZGLoginNudge);
        } else {
          reject(new Error('Login nudge API unavailable'));
        }
      };

      script.onerror = () => {
        reject(new Error('Failed to load login nudge'));
      };

      document.head.appendChild(script);
    }).catch(error => {
      pzgNudgeLoading = null;
      throw error;
    });

    return pzgNudgeLoading;
  }

  // Load the nudge automatically wherever navbar.js is used.
  pzgLoadLoginNudge().catch(error => {
    console.warn('[PhotoZone Login Nudge]', error);
  });

  // Intercept Sign in links, including dynamically created sidebar links.
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[href]');
    if (!link) return;

    let url;

    try {
      url = new URL(link.href, window.location.href);
    } catch (_) {
      return;
    }

    if (
      url.origin !== window.location.origin ||
      url.pathname.replace(/\/+$/, '') !== '/auth/login'
    ) {
      return;
    }

    // Preserve normal browser behavior for modified clicks.
    if (
      e.button !== 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      link.target === '_blank' ||
      link.hasAttribute('download')
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    pzgLoadLoginNudge()
      .then(nudge => {
        // Use page-specific wording where available.
        nudge.show();
      })
      .catch(error => {
        console.error('[PhotoZone Login Nudge]', error);

        // Fallback if the CDN or script fails.
        window.location.assign(link.href);
      });

  }, true);

  /* UPLOAD WIZARD: loaded from here, so every Upload button opens the modal instead of the full page */
  (function () {
    if (window.__pzgUploadWizardLoaded) return;
    if (/^\/(upload_image|cloud|auth|checkout|buy-package|admin)(\/|$|\.)|\/admin_[a-z_]+/i.test(location.pathname)) return;
    if (document.querySelector('script[src*="/js/upload-wizard.js"]')) return;
    const s = document.createElement('script');
    s.src = 'https://cdn.photozonegraphy.com/js/upload-wizard.js';
    s.async = true;
    document.head.appendChild(s);
  })();

  /* ANALYTICS: loaded from here, so every page with the navbar is tracked */
  const pzgLoadAnalytics = () => {
    if (window.__pzgAnalytics || window.__pzgAnalyticsLoading) return;
    if (document.querySelector('script[src*="/js/analytics.js"]')) return;   // the page already loads it itself
    if (/^\/admin(\/|$)|\/admin_[a-z_]+/i.test(location.pathname)) return;   // don't track admin pages
    window.__pzgAnalyticsLoading = true;
    const s = document.createElement('script');
    s.src = 'https://cdn.photozonegraphy.com/js/analytics.js';
    s.async = true;
    document.head.appendChild(s);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pzgLoadAnalytics);
  else pzgLoadAnalytics();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAll);
  } else {
    startAll();
  }

})();
