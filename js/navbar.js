/**
 * navbar.js (PhotoZone Graphy): top bar, mobile bottom bar / menu / search, left sidebar. One file, one data list.
 *
 * ADD A PAGE   put one line in NAV below: { l:'My Page', h:'/my-page', ic:'star', d:'Short description', k:'extra search words' }
 *              it then shows in the top menus, the mobile menu, the sidebar and the search box. Nothing else to edit.
 * ADD A GROUP  add an object to NAV: { id:'learn', side:'l', title:'Learn', links:[ ... ] }   (side: l = left of search, r = right)
 * SEARCH       pages, help articles, contests, jury, staff and ambassadors are searched in the browser (instant, typo tolerant).
 *              Only member names and certificate IDs ask the server (auth/nav-ajax.php). Account settings are searchable
 *              too: edit SETTINGS below. Pages can add their own main button with PZGNavbar.setAction({label,short,icon,href|onClick}).
 */
(function () {
  'use strict';
  if (window.__pzgNav) return;
  window.__pzgNav = true;

  /* ═══════════════════════════ CONFIG + DATA ═══════════════════════════ */
  const API = '/auth/nav-ajax.php';
  const API_NOTIF = '/get_notifications';
  const LOGO = 'https://img.photozonegraphy.com/assets/dark_logo.png';
  const K = { user: 'pzg_sb_user', recent: 'pzg_nb_recent', visits: 'pzg_sb_recent', pins: 'pzg_sb_pins', idx: 'pzg_nb_idx3', fold: 'pzg_sb_collapsed', open: 'pzg_sb_open', scroll: 'pzg_sb_scroll' };
  const QUIET = /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i;   // no bottom bar, sidebar or visit log here

  // l label · h link · ic icon · d description · k hidden search words
  const NAV = [
    { id: 'gallery', side: 'l', title: 'Gallery', links: [
      { l: 'Curated Gallery', h: '/curated', ic: 'award', d: 'Hand-picked best work', k: 'featured best' },
      { l: 'General Gallery', h: '/gallery', ic: 'images', d: 'Browse every photo', k: 'photos browse all' },
      { l: 'Upload Image', h: '/upload_image', ic: 'upload', d: 'Share your photography', k: 'submit add post' }] },
    { id: 'contests', side: 'l', title: 'Contests', links: [
      { l: 'Active Contests', h: '/contests', ic: 'trophy', d: 'Enter an open contest', k: 'competition compete enter' },
      { l: 'Contest Archives', h: '/archives', ic: 'archive', d: 'Past contests', k: 'previous old' },
      { l: 'Contest Results', h: '/merit_list', ic: 'medal', d: 'Winners and merit lists', k: 'winners merit ranking' }] },
    { id: 'community', side: 'l', title: 'Community', links: [
      { l: 'Photographers', h: '/photographers', ic: 'users', d: 'Find people to follow', k: 'search people profiles members discover' },
      { l: 'Reviews', h: '/site/reviews', ic: 'star', d: 'What photographers say about us', k: 'review rating feedback testimonials rate write' },
      { l: 'Jury Panel', h: '/Juror', ic: 'shield', d: 'Meet our jurors', k: 'jurors judges' },
      { l: 'Ambassadors', h: '/amb', ic: 'globe', d: 'Our global ambassadors', k: 'ambassador' },
      { l: 'Our Team', h: '/Team', ic: 'users', d: 'The people behind PhotoZone', k: 'staff team' }] },
    { id: 'tools', side: 'r', cols: true, title: 'Tools', links: [
      { l: 'PDF to Image', h: '/tools/converter/pdf2img', ic: 'swap', d: 'Turn PDF pages into images', k: 'convert pdf2img' },
      { l: 'Image to PDF', h: '/tools/converter/img2pdf', ic: 'file', d: 'Combine images into a PDF', k: 'convert img2pdf' },
      { l: 'Image Compressor', h: '/tools/imagecompressor', ic: 'minimize', d: 'Shrink file size', k: 'compress reduce size' },
      { l: 'AI Background Remover', h: '/tools/bg-remover', ic: 'wand', d: 'Cut out backgrounds', k: 'remove transparent cutout' },
      { l: 'QR Code Generator', h: '/tools/qr-generator', ic: 'qr', d: 'Make a QR code', k: 'qr' },
      { l: 'EXIF Extractor', h: '/tools/exif-extractor', ic: 'camera', d: 'Read photo metadata', k: 'metadata camera settings' }] },
    { id: 'help', side: 'r', t: 'help', title: 'Help', links: [
      { l: 'Help Center', h: '/help/', ic: 'help', d: 'Guides, fixes and answers', k: 'support faq how to guide troubleshooting' },
      { l: 'Terms & Policies', h: '/legal/', ic: 'file', d: 'Terms, privacy, refunds and cookies', k: 'legal terms conditions privacy policy refund cookies rules' },
      { l: 'Contact Us', h: '/contact', ic: 'mail', d: 'Write to the team', k: 'support help email message' }] },
    { id: 'more', side: 'r', title: 'More', links: [
      { l: 'Membership & Pricing', h: '/membership', ic: 'crown', d: 'Plans and Pro features', k: 'pro plans price upgrade subscribe trial' },
      { l: 'PhotoZone Cloud', h: '/cloud', ic: 'cloud', d: 'Store your work', k: 'storage files pro' },
      { l: 'PhotoZone Transfer', h: '/transfer/create', ic: 'send', d: 'Send large files', k: 'share files pro' },
      { l: 'Verify Certificate', h: '/certificates/verify', ic: 'badge', d: 'Check a certificate is real', k: 'certificate authenticity' },
      { l: 'Our Story', h: '/about', ic: 'book', d: 'About PhotoZone Graphy', k: 'about' },
      { l: 'Apply', h: '/apply', ic: 'plus', d: 'Join the team', k: 'volunteer jury ambassador' }] }
  ];

  // Found by search only (t = result type, which decides the colour)
  const EXTRA = [
    { t: 'page', l: 'Staff Members', h: '/staff', ic: 'users', s: 'Community', w: 'team' },
    { t: 'page', l: 'Recent Merit List', h: '/merit-list/the-global-exposure', ic: 'medal', s: 'Contests', w: 'winners' },
    { t: 'help', l: 'Terms & Conditions', h: '/legal/terms', ic: 'file', s: 'Legal', w: 'terms of service rules' },
    { t: 'help', l: 'Privacy Policy', h: '/legal/privacy-policy', ic: 'shield', s: 'Legal', w: 'data personal information gdpr' },
    { t: 'help', l: 'Refund Policy', h: '/legal/refund-policy', ic: 'card', s: 'Legal', w: 'refund money back' },
    { t: 'help', l: 'Cookie Policy', h: '/legal/privacy-policy#sec-cookies', ic: 'file', s: 'Legal', w: 'cookies tracking consent' },
    { t: 'page', l: 'Log in', h: '/auth/login', ic: 'user', s: 'Account', w: 'sign in', guest: 1 },
    { t: 'page', l: 'Sign up', h: '/auth/signup', ic: 'plus', s: 'Account', w: 'register create account join', guest: 1 }
  ];

  // Account settings: [label, section, icon, search words]  (signed-in members only)
  const ST = '/user/settings?section=';
  const SETTINGS = [
    ['Cancel membership', 'billing', 'card', 'cancel subscription unsubscribe stop renewal end pro'],
    ['Billing and invoices', 'billing', 'card', 'invoice receipt payment history billing portal'],
    ['Update payment card', 'billing', 'card', 'card payment method visa mastercard'],
    ['Switch billing cycle', 'billing', 'card', 'yearly monthly annual'],
    ['Cloud storage plan', 'billing', 'cloud', 'extra space storage plan add storage'],
    ['Change password', 'security', 'lock', 'password reset forgot'],
    ['Two-factor authentication', 'security', 'lock', '2fa authenticator backup codes'],
    ['Passkeys', 'security', 'lock', 'passkey fingerprint face biometric security key'],
    ['Change username', 'profile', 'user', 'username handle name'],
    ['Profile picture', 'profile', 'user', 'avatar photo picture'],
    ['Bio, camera and tags', 'profile', 'user', 'bio camera specialization tags style'],
    ['Social links', 'links', 'link', 'instagram facebook website portfolio social'],
    ['Profile theme', 'appearance', 'sliders', 'theme look colour'],
    ['Badges and certificate order', 'showcase', 'award', 'display badge certificate order'],
    ['Privacy and display', 'privacy', 'sliders', 'hide location albums stats public'],
    ['Public email', 'email', 'mail', 'contact email visible'],
    ['Account email', 'email', 'mail', 'change email address'],
    ['Notification settings', 'notifications', 'bell', 'alerts emails push'],
    ['Archived photos', 'archive', 'archive', 'hidden photos'],
    ['Download my data', 'data', 'download', 'export csv pdf copy gdpr'],
    ['Delete my account', null, 'trash', 'close remove account', '/auth/delete-account']
  ];

  const CLOUD_VIEWS = [['photos', 'Photos', 'image'], ['folders', 'Folders', 'folder'], ['favorites', 'Favorites', 'star'], ['shares', 'Shared', 'link'], ['archive', 'Archive', 'archive'], ['codespace', 'Codespace', 'file'], ['trash', 'Trash', 'trash']];
  const SOCIAL = [['Instagram', 'https://www.instagram.com/photozonegraphy/'], ['YouTube', 'https://www.youtube.com/@PhotoZoneGraphy'], ['Facebook', 'https://www.facebook.com/photozonegraphy/'], ['X', 'https://x.com/photozonegraphy']];
  const GICON = { gallery: 'images', contests: 'trophy', community: 'users', tools: 'wand', help: 'help', more: 'grid', account: 'user', admin: 'shield' };
  const SHEET = ['/curated', '/gallery', '/contests', '/merit_list', '/photographers', '/site/reviews', '/help/', '/membership'];

  // Result types: name, group title, default icon. Colours live in the CSS (.ty-*).
  const TY = {
    cert: { n: 'Certificate', g: 'Certificates', ic: 'badge' }, set: { n: 'Setting', g: 'Your settings', ic: 'sliders' },
    page: { n: 'Page', g: 'Pages', ic: 'file' }, help: { n: 'Help', g: 'Help and policies', ic: 'help' },
    contest: { n: 'Contest', g: 'Contests', ic: 'trophy' }, team: { n: 'Team', g: 'Team and jury', ic: 'shield' },
    user: { n: 'Member', g: 'Members', ic: 'user' }, here: { n: 'This page', g: 'On this page', ic: 'search' }
  };
  const CAP = { set: 4, page: 5, help: 5, contest: 4, team: 4, user: 5 };
  const TAG = { juror: 'Juror', staff: 'Staff', amb: 'Ambassador' };

  /* ═══════════════════════════ ICONS + HELPERS ═══════════════════════════ */
  const P = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', chev: '<path d="m6 9 6 6 6-6"/>', arrowr: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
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
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    bolt: '<path d="M13 2 3 14h7l-1 8 11-14h-8l1-6z"/>'
  };
  const ic = (n, s) => '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
  const tokens = (q) => norm(q).split(/\s+/).filter(Boolean).slice(0, 6);
  const safeHref = (h) => (typeof h === 'string' && /^\/(?!\/)/.test(h)) ? h : '';
  const idle = (fn) => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500);
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { } }
  };
  const sess = {
    get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { } }
  };
  const cur = () => (location.pathname.replace(/\/+$/, '') || '/').toLowerCase().replace(/\.php$/, '');
  const isCur = (h) => {
    const [hp, hq] = String(h).toLowerCase().split('?'), p = cur(), x = hp.replace(/#.*$/, '').replace(/\/+$/, '') || '/';
    return (x === '/' ? p === '/' : (p === x || p.startsWith(x + '/'))) && (!hq || location.search.toLowerCase().indexOf(hq) >= 0);
  };
  // typo tolerance: is typed word a close to indexed word b? (1 edit for 4-7 letters, 2 for longer)
  const near = (a, b) => {
    const L = a.length; if (L < 4) return false;
    const mx = L < 8 ? 1 : 2;
    const lev = (x, y) => {
      if (Math.abs(x.length - y.length) > mx) return mx + 1;
      let prev = []; for (let j = 0; j <= y.length; j++) prev[j] = j;
      for (let i = 1; i <= x.length; i++) {
        const row = [i]; let best = i;
        for (let j = 1; j <= y.length; j++) { const v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row[j] = v; if (v < best) best = v; }
        if (best > mx) return mx + 1;
        prev = row;
      }
      return prev[y.length];
    };
    return lev(a, b) <= mx || (b.length > L && lev(a, b.slice(0, L)) <= mx);
  };
  const hl = (text, toks) => {
    let s = esc(text);
    toks.forEach(t => { if (t.length < 2) return; s = s.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); });
    return s;
  };
  const rel = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const loadScript = (src, ready) => new Promise((res, rej) => {
    if (ready && ready()) return res();
    const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => res(); s.onerror = rej; document.head.appendChild(s);
  });

  /* ═══════════════════════════ STYLES ═══════════════════════════ */
  const CSS = `
:root{--pz-h:64px;--pz-accent:#1d6b49;--pz-accent-d:#15553a;--pz-ink:#15211b;--pz-mute:#5d6b63;--pz-line:#dde5df;--pz-soft:#f1f4f2;--pz-tint:#e6f1ea;--pz-bn:62px;--pz-font:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pz-disp:"Bricolage Grotesque","Manrope",system-ui,sans-serif}
@media(max-width:1023.98px){:root{--pz-h:56px}}
html.pz-lock{overflow:hidden}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb,.pzsb-tab){font-family:var(--pz-font);color:var(--pz-ink);-webkit-font-smoothing:antialiased;box-sizing:border-box}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb) *{box-sizing:border-box}
:where(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb) :is(button,input){font-family:inherit}
:is(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb) a,:is(.pz-header,.pz-bnav,.pz-drawer,.pz-sheet,.pz-sov,.pzsb) a:hover{color:inherit;text-decoration:none!important}
@media(max-width:1023.98px){.pz-d-only{display:none!important}}
@media(min-width:1024px){.pz-m-only{display:none!important}}
@media(max-width:1199.98px){.pz-xl{display:none!important}}
@media(max-width:639.98px){.pz-hide-sm{display:none!important}}

/* top bar */
.pz-header{position:fixed;top:0;left:0;right:0;height:var(--pz-h);z-index:100;background:#fff;border-bottom:1px solid var(--pz-line)}
.pz-header.pz-scrolled{box-shadow:0 6px 20px -14px rgba(21,33,27,.35)}
.pz-header.pz-behind,.pz-bnav.pz-behind{z-index:0!important}
.pz-bar{height:100%;max-width:1680px;margin:0 auto;padding:0 clamp(12px,2.2vw,32px);display:flex;align-items:center;gap:8px}
.pz-logo{display:flex;align-items:center;flex:none;margin-right:10px}.pz-logo img{height:28px;width:auto;display:block}
.pz-nav{display:flex;align-items:center;gap:1px}
.pz-dd{position:relative}
.pz-dd-btn{position:relative;display:flex;align-items:center;gap:5px;height:40px;padding:0 11px;border:0;border-radius:9px;background:none;color:#33423a;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s,color .15s}
.pz-dd-btn svg{opacity:.5;transition:transform .18s}
.pz-dd-btn:hover,.pz-dd.is-open>.pz-dd-btn{background:var(--pz-soft);color:var(--pz-ink)}
.pz-dd.is-open>.pz-dd-btn svg{transform:rotate(180deg)}
.pz-dd.is-current>.pz-dd-btn{color:var(--pz-accent)}
.pz-dd.is-current>.pz-dd-btn::after{content:"";position:absolute;left:11px;right:11px;bottom:3px;height:2px;border-radius:2px;background:var(--pz-accent)}
.pz-avbtn{padding:3px;height:auto;border-radius:50%}.pz-avbtn::after{display:none}
.pz-pn{position:absolute;top:calc(100% + 10px);left:0;min-width:310px;background:#fff;border:1px solid var(--pz-line);border-radius:14px;box-shadow:0 18px 44px -14px rgba(21,33,27,.28);padding:8px;opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .16s,transform .16s,visibility .16s}
.pz-pn::before{content:"";position:absolute;left:0;right:0;top:-12px;height:12px}
.pz-pn.pz-r{left:auto;right:0}
.pz-pn.pz-cols{min-width:590px;display:grid;grid-template-columns:1fr 1fr;gap:2px 6px;align-content:start}
.pz-dd.is-open>.pz-pn{opacity:1;visibility:visible;transform:none}
.pz-it{display:flex;align-items:center;gap:12px;width:100%;padding:8px 10px;border:0;border-radius:10px;background:none;text-align:left;cursor:pointer;color:var(--pz-ink)}
.pz-it:hover{background:var(--pz-soft)}.pz-it.is-on{background:var(--pz-tint)}
.pz-it-ic{width:36px;height:36px;flex:none;border-radius:9px;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center}
.pz-it b{display:block;font-size:14px;font-weight:700}.pz-it small{display:block;margin-top:1px;font-size:12.5px;color:var(--pz-mute);line-height:1.35}
.pz-ah{display:flex;align-items:center;gap:12px;padding:8px 10px 12px;margin-bottom:4px;border-bottom:1px solid var(--pz-line)}
.pz-ah>span{min-width:0;flex:1}.pz-ah b{display:block;font:700 16px/1.2 var(--pz-disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-ah small{display:block;font-size:12.5px;color:var(--pz-mute)}
.pz-sl{margin:10px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#8d9a92}
.pz-r2{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;font-size:13.5px;font-weight:600;color:#33423a}
.pz-r2:hover{background:var(--pz-soft)}.pz-r2 svg{color:#8d9a92;flex:none}.pz-r2 span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-r2 em{font-style:normal;font-size:11.5px;font-weight:600;color:#8d9a92;flex:none}
.pz-pill{font-style:normal;flex:none;padding:3px 10px;border-radius:99px;background:var(--pz-soft);color:var(--pz-mute);font-size:11px;font-weight:700}
.pz-pill.is-pro{background:var(--pz-accent);color:#fff}
.pz-av{flex:none;border-radius:50%;object-fit:cover;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center;font:700 14px var(--pz-disp)}
.pz-actions{display:flex;align-items:center;gap:6px;margin-left:auto}
.pz-sep{width:1px;height:22px;background:var(--pz-line);margin:0 6px}
.pz-auth{display:flex;align-items:center;gap:6px}
.pz-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 17px;border:1px solid var(--pz-line);border-radius:10px;background:#fff;color:var(--pz-ink);font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s}
.pz-btn:hover{background:var(--pz-soft)}
.pz-btn-p{background:var(--pz-accent);border-color:var(--pz-accent);color:#fff!important}.pz-btn-p:hover{background:var(--pz-accent-d)}
.pz-btn-l{border-color:transparent;background:none}
@media(max-width:1023.98px){.pz-btn{height:40px;padding:0 14px}}
.pz-ic{width:42px;height:42px;flex:none;border:0;border-radius:10px;background:none;color:#33423a;display:grid;place-items:center;cursor:pointer}.pz-ic:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pz-ic.is-on{background:var(--pz-tint);color:var(--pz-accent)}

/* search box + results */
.pz-search{position:relative;flex:1 1 200px;min-width:0;max-width:440px;margin:0 auto}
.pz-search .pz-si{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--pz-mute);display:flex;pointer-events:none}
.pz-search input{width:100%;height:42px;padding:0 14px 0 40px;border:1px solid transparent;border-radius:11px;background:var(--pz-soft);color:var(--pz-ink);font-size:14px;outline:0;transition:background .15s,border-color .15s,box-shadow .15s}
.pz-search input::-webkit-search-cancel-button,.pz-sov-in input::-webkit-search-cancel-button{display:none}
.pz-search input::placeholder{color:#7e8c84}
.pz-search input:focus{background:#fff;border-color:var(--pz-accent);box-shadow:0 0 0 3px rgba(29,107,73,.14)}
.pz-res.pz-float{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);width:min(640px,92vw);max-height:min(78vh,640px);overflow:auto;padding:6px 6px 8px;background:#fff;border:1px solid var(--pz-line);border-radius:14px;box-shadow:0 20px 50px -14px rgba(21,33,27,.32);display:none}
.pz-res.pz-float.is-open{display:block}
.pz-res,.pz-sov-body,.pz-dbody,.pz-nl,.pzsb-nav{scrollbar-width:none;-ms-overflow-style:none}
.pz-res::-webkit-scrollbar,.pz-sov-body::-webkit-scrollbar,.pz-dbody::-webkit-scrollbar,.pz-nl::-webkit-scrollbar,.pzsb-nav::-webkit-scrollbar{display:none;width:0;height:0}
.pz-rg{display:flex;align-items:center;gap:8px;margin:10px 10px 3px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--tc,#8d9a92)}
.pz-rg::after{content:"";flex:1;height:1px;background:var(--pz-line)}
.pz-ri{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:10px;cursor:pointer}
.pz-ri:hover,.pz-ri.is-act{background:var(--tb,var(--pz-soft))}
.pz-ri-ic{width:36px;height:36px;flex:none;border-radius:10px;background:var(--tb);color:var(--tc);display:grid;place-items:center;overflow:hidden}
.pz-ri-ic img{width:100%;height:100%;object-fit:cover;display:block}
.pz-ri-ic.rd{border-radius:50%}
.pz-ri-ic.rd span{font:700 14px var(--pz-disp)}
.pz-ri-t{min-width:0;flex:1}
.pz-ri-t b{display:block;font-size:14px;font-weight:700;color:var(--tc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-ri-t small{display:block;margin-top:1px;font-size:12.5px;color:var(--pz-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-ri-r{display:flex;align-items:center;gap:6px;flex:none}
.pz-ri-r em{font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--tc);background:var(--tb);padding:3px 8px;border-radius:99px}
.pz-ri mark{background:transparent;color:inherit;border-radius:0;box-shadow:inset 0 -.42em 0 rgba(255,214,102,.55)}
.pz-bdg{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 7px;border-radius:99px;font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.02em}
.pz-bdg.pro{background:var(--pz-accent);color:#fff}
.pz-bdg.ver{width:19px;padding:0;justify-content:center;background:#e1f0e8;color:var(--pz-accent)}
.pz-ri.pz-act{margin-top:4px;border-top:1px solid var(--pz-line);border-radius:0 0 10px 10px}
.pz-rn{padding:22px 12px;text-align:center;font-size:13.5px;color:var(--pz-mute)}
.pz-rx{flex:none;width:28px;height:28px;margin-left:2px;border-radius:8px;display:grid;place-items:center;color:#8d9a92;cursor:pointer}
.pz-rx:hover{background:#e4eae6;color:var(--pz-ink)}
.ty-page{--tc:#1d6b49;--tb:#e7f2ec}.ty-help{--tc:#a15c00;--tb:#fbf0da}.ty-set{--tc:#0f766e;--tb:#def2ef}
.ty-contest{--tc:#c2410c;--tb:#fce9df}.ty-team{--tc:#7c5a2a;--tb:#f1ebe0}.ty-user{--tc:#1d4ed8;--tb:#e6edfb}
.ty-cert{--tc:#475569;--tb:#e8ecf1}.ty-here{--tc:#c0392b;--tb:#fbe7e4}
.pz-hit{animation:pzHit 1.6s ease;border-radius:4px}
@keyframes pzHit{0%,100%{background:transparent}15%{background:rgba(255,214,102,.6)}}

/* notifications */
.pz-bell{width:42px;height:42px;padding:0;justify-content:center;color:#33423a;position:relative}
.pz-bell svg{opacity:1!important;transform:none!important}
.pz-badge{position:absolute;top:2px;right:0;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#d6382f;color:#fff;border:2px solid #fff;font:700 10px/16px var(--pz-font);text-align:center;box-sizing:content-box}
.pz-notif .pz-pn{width:380px;min-width:0;padding:0;overflow:hidden}
.pz-nh{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px;font:700 16px var(--pz-disp)}
.pz-nh button{border:0;background:none;color:var(--pz-accent);font:700 12.5px/1.2 var(--pz-font);cursor:pointer;padding:5px 7px;border-radius:7px}.pz-nh button:hover{background:var(--pz-soft)}
.pz-nl{max-height:min(60vh,440px);overflow-y:auto;overscroll-behavior:contain;padding:0 8px 8px}
.pz-nf{display:block;padding:12px 16px;border-top:1px solid var(--pz-line);text-align:center;font-size:13px;font-weight:700;color:var(--pz-accent)}.pz-nf:hover{background:var(--pz-soft)}
.pz-ni{display:flex;gap:11px;align-items:flex-start;padding:10px;border-radius:10px}.pz-ni:hover{background:var(--pz-soft)}.pz-ni.is-new{background:var(--pz-tint)}
.pz-ni>span{min-width:0;flex:1}.pz-ni b{display:block;font-size:13.5px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}.pz-ni small{display:block;margin-top:2px;font-size:12px;color:var(--pz-mute)}
.pz-ni i{flex:none;width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--pz-accent)}
@media(max-width:1023.98px){.pz-notif .pz-pn{position:fixed;top:calc(var(--pz-h) + 6px);left:10px;right:10px;width:auto}}

/* layers */
.pz-scrim{position:fixed;inset:0;z-index:9000;background:rgba(14,22,18,.5);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.pz-scrim.is-on{opacity:1;visibility:visible;transition:opacity .25s,visibility 0s}
.pz-drawer{position:fixed;top:0;right:0;bottom:0;width:min(380px,90vw);z-index:9001;background:#fff;display:flex;flex-direction:column;box-shadow:-20px 0 50px rgba(14,22,18,.2);transform:translateX(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-drawer.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-dh{display:flex;align-items:center;gap:2px;height:var(--pz-h);padding:0 8px 0 16px;border-bottom:1px solid var(--pz-line);flex:none}.pz-dh img{height:24px;width:auto;margin-right:auto}
.pz-dbody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 8px}
.pz-du{display:flex;align-items:center;gap:13px;padding:13px;border-radius:14px;background:var(--pz-soft)}
.pz-du>span{min-width:0;flex:1}.pz-du b{display:block;font:700 17px/1.2 var(--pz-disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-du small{display:block;font-size:12.5px;color:var(--pz-mute)}
.pz-du-g{display:block}.pz-du-g b{margin-bottom:3px}
.pz-dq{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.pz-dsearch{display:flex;align-items:center;gap:10px;width:100%;height:46px;padding:0 14px;margin:0 0 6px;border:1px solid var(--pz-line);border-radius:11px;background:#fff;color:var(--pz-mute);font-size:14px;cursor:pointer;text-align:left}
.pz-pro{display:block;margin:8px 0;padding:12px 14px;border:1px solid #bfdccb;border-radius:12px;background:var(--pz-tint)}
.pz-pro b{display:block;font-size:14px;color:var(--pz-accent)}.pz-pro span{display:block;margin-top:2px;font-size:12.5px;color:#46574e}
.pz-dl-h{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8d9a92}
.pz-dl-h button{border:0;background:none;padding:2px 4px;border-radius:6px;color:var(--pz-accent);font:700 12px/1.2 var(--pz-font);letter-spacing:0;text-transform:none;cursor:pointer}
.pz-note{margin:4px 10px 8px;font-size:12.5px;color:var(--pz-mute)}
.pz-ag{border-bottom:1px solid var(--pz-line)}
.pz-ag summary{list-style:none;display:flex;align-items:center;justify-content:space-between;padding:14px 6px;font-size:14.5px;font-weight:700;cursor:pointer}
.pz-ag summary::-webkit-details-marker{display:none}
.pz-ag summary svg{transition:transform .2s;color:var(--pz-mute)}.pz-ag[open]>summary svg{transform:rotate(180deg)}.pz-ag[open]{padding-bottom:6px}
.pz-dl{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;border:0;border-radius:10px;background:none;font-size:14.5px;font-weight:500;color:#33423a;cursor:pointer;text-align:left}
.pz-dl svg{color:var(--pz-mute);flex:none}.pz-dl:hover{background:var(--pz-soft)}.pz-dl.is-on{background:var(--pz-tint);color:var(--pz-accent);font-weight:700}.pz-dl.is-on svg{color:var(--pz-accent)}
.pz-df{flex:none;padding:12px 16px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--pz-line);font-size:12.5px;color:var(--pz-mute)}
.pz-dfa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.pz-df-r{display:flex;flex-wrap:wrap;gap:6px 14px}.pz-df-r a{font-weight:600}.pz-df-r a:hover{color:var(--pz-accent)}
.pz-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9001;max-height:90vh;overflow-y:auto;background:#fff;border-radius:22px 22px 0 0;padding:10px 16px calc(20px + env(safe-area-inset-bottom));transform:translateY(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-sheet.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-grab{width:40px;height:4px;border-radius:4px;background:#d3dbd5;margin:4px auto 14px}
.pz-sheet h3{margin:0 0 14px;font:700 22px var(--pz-disp);letter-spacing:-.01em}
.pz-resume{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:12px;border:1px solid var(--pz-line);border-radius:12px}
.pz-resume>span:nth-child(2){flex:1;min-width:0}.pz-resume small{display:block;font-size:12px;color:var(--pz-mute)}.pz-resume b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-resume>svg{color:var(--pz-mute)}
.pz-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pz-tile{display:flex;align-items:center;gap:11px;padding:12px;border:1px solid var(--pz-line);border-radius:12px;font-size:14px;font-weight:700}
.pz-tile:active{background:var(--pz-soft)}.pz-tile.is-on{background:var(--pz-tint);border-color:#bfdccb;color:var(--pz-accent)}
.pz-sheet>.pz-btn{width:100%;margin-top:12px}
.pz-sov{position:fixed;inset:0;z-index:9002;background:#fff;display:flex;flex-direction:column;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility 0s .2s}
.pz-sov.is-on{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .2s,visibility 0s}
.pz-sov-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--pz-line);padding-top:calc(10px + env(safe-area-inset-top))}
.pz-sov-in{position:relative;flex:1}.pz-sov-in svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--pz-mute)}
.pz-sov-in input{width:100%;height:46px;padding:0 14px 0 42px;border:1px solid var(--pz-line);border-radius:12px;background:var(--pz-soft);font-size:16px;color:var(--pz-ink);outline:0}
.pz-sov-in input:focus{background:#fff;border-color:var(--pz-accent)}
.pz-sov-x{border:0;background:none;color:var(--pz-accent);font-size:14px;font-weight:700;padding:10px 6px;cursor:pointer}
.pz-sov-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:4px 6px calc(24px + env(safe-area-inset-bottom))}
.pz-sov-body .pz-ri{padding:11px 10px}.pz-sov-body .pz-ri-ic{width:40px;height:40px}.pz-sov-body .pz-ri-t b{font-size:15px}

/* bottom bar (phones) */
.pz-bnav{display:none;position:fixed;left:0;right:0;bottom:0;z-index:100;height:calc(var(--pz-bn) + env(safe-area-inset-bottom));padding:6px 6px env(safe-area-inset-bottom);background:#fff;border-top:1px solid var(--pz-line);grid-template-columns:repeat(5,1fr);gap:2px;transition:transform .25s ease}
.pz-bnav.pz-away{transform:translateY(105%)}
.pz-bi{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;background:none;color:#75837b;font:600 11px/1 var(--pz-font);cursor:pointer;border-radius:12px;-webkit-tap-highlight-color:transparent}
.pz-bic{display:grid;place-items:center;width:48px;height:28px;border-radius:99px;transition:background .15s,color .15s}
.pz-bi:active .pz-bic{background:var(--pz-soft)}
.pz-bi.is-on{color:var(--pz-accent);font-weight:700}.pz-bi.is-on .pz-bic{background:var(--pz-tint)}
.pz-bi-c{color:var(--pz-ink);font-weight:700}.pz-bi-c .pz-bic{width:52px;height:30px;background:var(--pz-accent);color:#fff}.pz-bi-c:active .pz-bic{background:var(--pz-accent-d)}
.pz-bav{box-shadow:0 0 0 1.5px var(--pz-line)}.pz-bi.is-on .pz-bav{box-shadow:0 0 0 2px var(--pz-accent)}
@media(max-width:767.98px){.pz-bnav{display:grid}body.pz-has-bnav{padding-bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom))}}

/* Cloud app has its own search, tabs and sidebar */
html.pz-cloud .pz-search{display:none!important}
html.pz-cloud .pz-header #pzSearchBtn{display:grid!important}
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h));min-height:0}
html.pz-cloud .pzc-tabbar{display:none!important}
html.pz-cloud body.pz-has-bnav{padding-bottom:0}
@media(max-width:767.98px){
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h) - var(--pz-bn) - env(safe-area-inset-bottom))}
html.pz-cloud .pzc-toasts,html.pz-cloud .pzc-tray{bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom) + 10px)}
}
@media(prefers-reduced-motion:reduce){.pz-drawer,.pz-sheet,.pz-sov,.pz-scrim,.pz-pn,.pz-bnav,.pzsb{transition:none!important}}

/* ═════ sidebar ═════ */
html.pzsb-open body{padding-left:268px;overflow-x:clip}
html.pzsb-rail body{padding-left:64px;overflow-x:clip}
.pzsb{position:fixed;left:0;top:var(--pz-h);bottom:0;width:268px;z-index:90;display:flex;background:#fbfcfb;border-right:1px solid var(--pz-line);font-size:14px;transform:translateX(-100%);transition:transform .26s cubic-bezier(.22,1,.36,1),width .22s ease}
.pzsb.is-show{transform:none}.pzsb.is-rail{width:64px}
.pzsb-panel{flex:1;min-width:0;display:flex;flex-direction:column}
.pzsb.is-rail .pzsb-panel{display:none}.pzsb:not(.is-rail) .pzsb-rail{display:none}
.pzsb-rail{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 0;overflow-y:auto;scrollbar-width:none}
.pzsb-rail::-webkit-scrollbar{display:none}
.pzsb-rb{position:relative;width:42px;height:42px;border:0;border-radius:11px;background:none;color:#52625a;display:grid;place-items:center;cursor:pointer;transition:background .15s,color .15s}
.pzsb-rb:hover{background:var(--pz-soft);color:var(--pz-ink)}.pzsb-rb.is-active{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-rb::after{content:attr(data-tip);position:absolute;left:52px;top:50%;transform:translateY(-50%);background:var(--pz-ink);color:#fff;font:600 12px var(--pz-font);padding:5px 9px;border-radius:7px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s}
.pzsb-rb:hover::after{opacity:1}
.pzsb-rail .pzsb-fold{margin-top:auto}
.pzsb-head{padding:14px 14px 8px}
.pzsb-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px}
.pzsb-hi{display:flex;flex-direction:column;min-width:0}.pzsb-hi span{font-size:12px;color:var(--pz-mute);font-weight:600}.pzsb-hi b{font:700 20px/1.2 var(--pz-disp);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-fold{flex:none;width:30px;height:30px;border:1px solid var(--pz-line);border-radius:9px;background:#fff;color:#52625a;display:grid;place-items:center;cursor:pointer}.pzsb-fold:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-find{width:100%;height:38px;border:1px solid var(--pz-line);border-radius:10px;background:var(--pz-soft);padding:0 12px;font:600 13px var(--pz-font);color:var(--pz-ink);outline:0;appearance:none;transition:border-color .15s,background .15s,box-shadow .15s}
.pzsb-find:focus{background:#fff;border-color:var(--pz-accent);box-shadow:0 0 0 3px rgba(29,107,73,.12)}.pzsb-find::placeholder{color:#7e8c84;font-weight:500}.pzsb-find::-webkit-search-cancel-button{display:none}
.pzsb-nav{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:2px 10px 14px}
.pzsb-lbl{display:flex;align-items:center;justify-content:space-between;margin:14px 8px 6px;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#8d9a92}
.pzsb-clr{border:0;background:none;color:#8d9a92;font:700 10.5px/1 var(--pz-font);text-transform:none;letter-spacing:.02em;cursor:pointer;padding:2px 4px;border-radius:5px}.pzsb-clr:hover{color:var(--pz-accent);background:var(--pz-tint)}
.pzsb-row{position:relative}
.pzsb-pin{position:absolute;right:6px;top:50%;transform:translateY(-50%);opacity:0;border:0;border-radius:6px;background:#e9eeea;color:#46574e;font:700 10.5px/1 var(--pz-font);padding:4px 7px;cursor:pointer;transition:opacity .15s}
.pzsb-row:hover .pzsb-pin,.pzsb-pin:focus-visible,.pzsb-pin.is-on{opacity:1}.pzsb-pin:hover{background:var(--pz-tint);color:var(--pz-accent)}.pzsb-pin.is-on{background:#fff0c9;color:#7a5300}
.pzsb-top1,.pzsb-gh{display:flex;align-items:center;gap:10px;width:100%;padding:8px 9px;border:0;border-radius:10px;background:none;color:var(--pz-ink);font:700 13.5px/1.2 var(--pz-font);cursor:pointer;text-align:left;transition:background .15s}
.pzsb-gi0{width:28px;height:28px;flex:none;border-radius:8px;background:var(--pz-soft);color:#52625a;display:grid;place-items:center;transition:background .15s,color .15s}
.pzsb-gh span.t{flex:1}.pzsb-n{padding:1px 7px;border-radius:99px;background:#eef2ef;color:#7e8c84;font-size:11px;font-weight:700}
.pzsb-top1:hover,.pzsb-gh:hover{background:var(--pz-soft)}
.pzsb-top1.is-active{background:var(--pz-tint);color:var(--pz-accent)}.pzsb-top1.is-active .pzsb-gi0,.pzsb-g.is-open>.pzsb-gh .pzsb-gi0{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-g:not(.is-open)>.pzsb-gh{color:#46574e}
.pzsb-caret{width:7px;height:7px;border-right:1.8px solid #8d9a92;border-bottom:1.8px solid #8d9a92;transform:rotate(-45deg);transition:transform .2s;margin:0 3px;flex:none}.pzsb-g.is-open .pzsb-caret{transform:rotate(45deg)}
.pzsb-gc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .26s cubic-bezier(.22,1,.36,1)}.pzsb-g.is-open>.pzsb-gc{grid-template-rows:1fr}.pzsb-gi{overflow:hidden;min-height:0;padding:1px 0 4px 8px}
.pzsb-l{display:flex;align-items:center;gap:7px;position:relative;margin:1px 0;padding:7px 42px 7px 28px;border-radius:9px;color:#46574e;font:600 13.5px/1.3 var(--pz-font);transition:background .15s,color .15s}
.pzsb-l:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-l.is-active{background:var(--pz-tint);color:var(--pz-accent);font-weight:800}
.pzsb-l.is-active::before{content:"";position:absolute;left:11px;top:9px;bottom:9px;width:3px;border-radius:3px;background:var(--pz-accent)}
.pzsb-l.is-pinned{padding-left:12px}
.pzsb-sub{margin:2px 0 8px 30px;padding-left:11px;border-left:2px solid #e3e9e5}
.pzsb-s{display:block;padding:5px 9px;border-radius:7px;color:#6b7a72;font:600 12.5px/1.35 var(--pz-font);transition:background .15s,color .15s}
.pzsb-s:hover{color:var(--pz-ink);background:var(--pz-soft)}.pzsb-s.is-on{color:var(--pz-accent);font-weight:800;background:var(--pz-tint)}
.pzsb-r{display:flex;flex-direction:column;gap:1px;padding:7px 10px;margin:1px 0;border-radius:9px}.pzsb-r:hover{background:var(--pz-soft)}
.pzsb-rt{font:700 13px/1.3 var(--pz-font);color:#2a3a32;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pzsb-rp{font:600 11.5px/1.2 var(--pz-font);color:#8d9a92}
.pzsb-none{margin:16px 10px;color:#7e8c84;font-size:13px;line-height:1.5}
.pzsb-foot{flex:none;padding:8px 12px 12px;border-top:1px solid var(--pz-line);background:#fff}
.pzsb-up{display:block;margin:2px 0 8px;padding:11px 13px;border-radius:12px;color:#12432e;background:var(--pz-tint);border:1px solid #bfdccb;transition:transform .15s}
.pzsb-up:hover{transform:translateY(-1px)}.pzsb-up b{display:block;font-size:13.5px;font-weight:800}.pzsb-up span{display:block;margin-top:1px;font-size:12px;font-weight:600;opacity:.8}.pzsb-up i{display:inline-block;margin-top:6px;font-style:normal;font-size:11.5px;font-weight:800;text-decoration:underline!important;text-underline-offset:2px}
.pzsb-tools{display:flex;gap:6px;margin:0 0 8px}.pzsb-tools button,.pzsb-tools a{flex:1;display:flex;align-items:center;justify-content:center;white-space:nowrap;padding:0 4px;height:30px;border:1px solid var(--pz-line);border-radius:8px;background:#fff;color:#52625a;font:700 11.5px/1 var(--pz-font);cursor:pointer}.pzsb-tools button:hover,.pzsb-tools a:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-card{padding:8px;border-radius:13px;background:var(--pz-soft);border:1px solid #e3e9e5}
.pzsb-me{display:flex;align-items:center;gap:10px;padding:2px;border-radius:10px}
.pzsb-av{flex:none;width:42px;height:42px;border-radius:50%;object-fit:cover;background:var(--pz-tint);box-shadow:0 0 0 2px #fff,0 0 0 3.5px #bfdccb}.pzsb-av-i{display:grid;place-items:center;color:var(--pz-accent);font:700 17px var(--pz-disp)}
.pzsb-who{min-width:0;display:flex;flex-direction:column;gap:5px}.pzsb-who b{font-size:13.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-pills{display:flex;gap:4px;flex-wrap:wrap}.pzsb-pill{padding:2px 8px;border-radius:99px;background:#e4e9e6;color:#52625a;font-size:10.5px;font-weight:800;line-height:1.45}
.pzsb-pill.is-pro{background:var(--pz-accent);color:#fff}.pzsb-pill.is-ver{background:#dff1e7;color:var(--pz-accent)}
.pzsb-ua{display:flex;gap:4px;margin:6px 0 0}.pzsb-ua a{flex:1;text-align:center;padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #e3e9e5;color:#52625a;font-size:12px;font-weight:700}.pzsb-ua a:hover{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-guest{display:grid;gap:8px}
.pzsb-tab{position:fixed;left:0;top:calc(var(--pz-h) + 14px);z-index:89;height:36px;padding:0 13px 0 12px;border:1px solid var(--pz-line);border-left:0;border-radius:0 10px 10px 0;background:#fff;color:var(--pz-ink);font:800 12.5px/1 var(--pz-font);cursor:pointer;box-shadow:0 4px 14px rgba(21,33,27,.1)}.pzsb-tab:hover{background:var(--pz-soft)}
.pzsb-scrim{position:fixed;inset:var(--pz-h) 0 0 0;z-index:88;background:rgba(14,22,18,.26)}
.pzsb :focus-visible,.pzsb-tab:focus-visible{outline:2px solid var(--pz-accent);outline-offset:1px}
@media(max-width:1023.98px){.pzsb:not(.is-rail){box-shadow:8px 0 30px rgba(14,22,18,.16)}html.pzsb-open body,html.pzsb-rail body{padding-left:0}}
@media(max-width:767.98px){.pzsb,.pzsb-tab,.pzsb-scrim{display:none!important}html.pzsb-open body,html.pzsb-rail body{padding-left:0!important}}
@media print{.pzsb,.pzsb-tab{display:none!important}html.pzsb-open body,html.pzsb-rail body{padding-left:0!important}}
`;

  /* ═══════════════════════════ START ═══════════════════════════ */
  const start = () => {
    const isCloudApp = !!document.getElementById('pzcApp');
    if (isCloudApp) document.documentElement.classList.add('pz-cloud');
    if (!document.querySelector('link[href*="family=Manrope"]')) {
      const f = document.createElement('link'); f.rel = 'stylesheet';
      f.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Manrope:wght@500;600;700&display=swap';
      document.head.appendChild(f);
    }
    const pre = document.createElement('link'); pre.rel = 'preload'; pre.as = 'image'; pre.href = LOGO; document.head.appendChild(pre);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    /* ---------- state: who is looking (one request shared by the bar and the sidebar) ---------- */
    const U = { user: null, ready: false };
    { const c = sess(K.user) ; }
    const cached = sess.get(K.user);
    if (cached && cached.loggedIn) { U.user = cached; U.ready = true; }
    const isIn = () => !!(U.user && U.user.loggedIn);
    const profileHref = () => '/profile/' + encodeURIComponent((U.user && U.user.username) || '');
    const first = () => String((U.user && (U.user.fullName || U.user.username)) || '').trim().split(/\s+/)[0];
    const accountLinks = () => [
      { l: 'My Profile', h: profileHref(), ic: 'user', d: 'Your public page', k: 'account' },
      { l: 'Analytics', h: '/user/analytics', ic: 'chart', d: 'Views, likes and reach', k: 'stats insights views followers' },
      { l: 'My Certificates', h: '/certificates/my_certificates', ic: 'award', d: 'Awards you have earned', k: 'claim certificate' },
      { l: 'Settings', h: '/user/settings', ic: 'sliders', d: 'Account and security', k: 'preferences' },
      { l: 'Billing', h: ST + 'billing', ic: 'card', d: 'Plan, invoices and cards', k: 'pro subscription payment' }
    ];
    const avatar = (cls, size) => {
      const u = U.user || {}, n = String(u.fullName || u.username || '?').trim(), i = esc(n.charAt(0).toUpperCase());
      return u.avatar
        ? '<img class="pz-av ' + cls + '" src="' + esc(u.avatar) + '" alt="" width="' + size + '" height="' + size + '" decoding="async" data-i="' + i + '">'
        : '<span class="pz-av ' + cls + '" style="width:' + size + 'px;height:' + size + 'px">' + i + '</span>';
    };
    document.addEventListener('error', (e) => {
      const t = e.target;
      if (t && t.tagName === 'IMG' && (t.classList.contains('pz-av') || t.hasAttribute('data-fb'))) {
        const s = document.createElement('span'); s.className = t.className; s.setAttribute('style', t.getAttribute('data-fb') ? '' : 'width:' + t.width + 'px;height:' + t.height + 'px');
        s.textContent = t.getAttribute('data-i') || '?'; t.replaceWith(s);
      }
    }, true);

    /* ---------- recent pages + pins (this device only) ---------- */
    const here = () => (location.pathname.replace(/\/+$/, '') || '/').replace(/\.php$/i, '');
    const okPath = (p) => typeof p === 'string' && /^\/(?!\/)/.test(p);
    const allLinks = NAV.reduce((a, g) => a.concat(g.links), []);
    const visits = (n) => store.get(K.visits, []).filter(r => r && okPath(r.p) && typeof r.t === 'string' && r.p !== here()).slice(0, n);
    const pinned = () => store.get(K.pins, []).filter(r => r && okPath(r.p) && typeof r.t === 'string');
    const pageTitle = () => {
      const p = here().toLowerCase(), hit = allLinks.find(l => l.h.toLowerCase().replace(/\/+$/, '') === p);
      let t = hit ? hit.l : document.title.replace(/\s*[|\u2014\u2013-]\s*PhotoZone Graphy.*$/i, '').trim();
      if (!t || t.length > 70) t = (here().split('/').filter(Boolean).pop() || 'Page').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      return t;
    };
    if (here() !== '/' && !QUIET.test(here())) setTimeout(() => {
      const p = here(), list = store.get(K.visits, []).filter(r => r && r.p !== p);
      list.unshift({ p, t: pageTitle(), ts: Date.now() });
      store.set(K.visits, list.slice(0, 12));
    }, 1200);
    const togglePin = (p, t) => {
      let list = pinned();
      if (list.some(x => x.p === p)) list = list.filter(x => x.p !== p); else { list.unshift({ p, t: t || pageTitle() }); list = list.slice(0, 8); }
      store.set(K.pins, list);
    };

    /* ---------- the page's main button (Upload by default) ---------- */
    let ACTION = null, sheetMode = 'explore';
    const cloudUpload = () => { const b = document.getElementById('pzcUploadBtn') || document.getElementById('pzcFileInput'); if (b) b.click(); };
    const action = () => ACTION || (isCloudApp ? { label: 'Upload to Cloud', short: 'Upload', ic: 'upload', fn: cloudUpload } : { label: 'Upload', short: 'Upload', ic: 'upload', h: '/upload_image' });
    const runAction = () => { const a = action(); if (a.fn) a.fn(); else if (a.h) location.assign(a.h); };
    const actBtn = (cls, size, short) => {
      const a = action(), inner = ic(a.ic, size) + esc(short ? a.short : a.label);
      return a.h ? '<a class="' + cls + '" href="' + esc(a.h) + '">' + inner + '</a>' : '<button type="button" class="' + cls + '" data-pz-act>' + inner + '</button>';
    };

    /* ---------- notifications ---------- */
    const NT = { count: 0, list: [], t: 0, busy: false, loaded: false, ui: null };
    const ntUi = () => NT.ui || (NT.ui = loadScript('https://cdn.photozonegraphy.com/js/notif-ui.js', () => window.PZGNotifUI).then(() => PZGNotifUI.ready).then(() => window.PZGNotifUI));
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

    /* ---------- build the bar ---------- */
    const itemHtml = (l) => '<a class="pz-it' + (isCur(l.h) ? ' is-on' : '') + '" href="' + esc(l.h) + '"><span class="pz-it-ic">' + ic(l.ic, 18) + '</span><span><b>' + esc(l.l) + '</b>' + (l.d ? '<small>' + esc(l.d) + '</small>' : '') + '</span></a>';
    const ddHtml = (g) => '<div class="pz-dd' + (g.links.some(l => isCur(l.h)) ? ' is-current' : '') + '"><button type="button" class="pz-dd-btn" aria-expanded="false" aria-haspopup="true">' + g.title + ic('chev', 14) + '</button><div class="pz-pn' + (g.side === 'r' ? ' pz-r' : '') + (g.cols ? ' pz-cols' : '') + '">' + g.links.map(itemHtml).join('') + '</div></div>';

    const header = document.createElement('header');
    header.className = 'pz-header';
    header.innerHTML =
      '<div class="pz-bar"><a href="/" class="pz-logo" aria-label="PhotoZone Graphy home"><img src="' + LOGO + '" alt="PhotoZone Graphy" fetchpriority="high" decoding="async"></a>' +
      '<nav class="pz-nav pz-d-only" aria-label="Main">' + NAV.filter(g => g.side === 'l').map(ddHtml).join('') + '</nav>' +
      '<div class="pz-search pz-d-only"><span class="pz-si">' + ic('search', 17) + '</span><input id="pzSi" type="search" placeholder="Search pages, help, people and settings" autocomplete="off" aria-label="Search"><div class="pz-res pz-float" id="pzSr" role="listbox"></div></div>' +
      '<div class="pz-actions"><nav class="pz-nav pz-d-only" aria-label="More">' + NAV.filter(g => g.side === 'r').map(ddHtml).join('') + '</nav><span class="pz-sep pz-d-only"></span>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzSearchBtn" aria-label="Search">' + ic('search', 22) + '</button><div class="pz-auth" id="pzAuth"></div>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzMenuBtn" aria-label="Open menu" aria-expanded="false">' + ic('menu', 23) + '</button></div></div>';
    document.body.prepend(header);
    const spacer = document.createElement('div'); spacer.style.cssText = 'height:var(--pz-h);display:block'; document.body.insertBefore(spacer, header.nextSibling);

    const scrim = document.createElement('div'); scrim.className = 'pz-scrim';
    const drawer = document.createElement('aside'); drawer.className = 'pz-drawer'; drawer.setAttribute('aria-label', 'Menu');
    const sheet = document.createElement('div'); sheet.className = 'pz-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Explore');
    const sov = document.createElement('div'); sov.className = 'pz-sov'; sov.setAttribute('role', 'dialog'); sov.setAttribute('aria-label', 'Search');
    sov.innerHTML = '<div class="pz-sov-top"><div class="pz-sov-in">' + ic('search', 18) + '<input id="pzSovI" type="search" placeholder="Search pages, help, people and settings" autocomplete="off" aria-label="Search"></div><button type="button" class="pz-sov-x" data-pz-close>Cancel</button></div><div class="pz-sov-body pz-res" id="pzSovR" role="listbox"></div>';
    document.body.append(scrim, drawer, sheet, sov);
    let bnav = null;
    if (!QUIET.test(location.pathname)) {
      bnav = document.createElement('nav'); bnav.className = 'pz-bnav'; bnav.setAttribute('aria-label', 'Quick navigation');
      document.body.appendChild(bnav); document.body.classList.add('pz-has-bnav');
    }
    const authEl = header.querySelector('#pzAuth'), menuBtn = header.querySelector('#pzMenuBtn');

    const renderAuth = () => {
      if (!U.ready) { authEl.innerHTML = ''; return; }
      if (!isIn()) {
        authEl.innerHTML = '<a class="pz-btn pz-btn-l" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p pz-hide-sm" href="/auth/signup">Sign up</a>';
        return;
      }
      const u = U.user, name = u.fullName || u.username || 'Account', pro = u.plan === 'pro', rv = visits(3);
      authEl.innerHTML =
        '<a class="pz-ic pz-d-only pz-xl' + (isCur('/cloud') ? ' is-on' : '') + '" href="/cloud" title="PhotoZone Cloud" aria-label="PhotoZone Cloud">' + ic('cloud', 21) + '</a>' +
        '<div class="pz-dd pz-notif"><button type="button" class="pz-dd-btn pz-bell" aria-expanded="false" aria-haspopup="true" aria-label="Notifications">' + ic('bell', 21) + ntBadge() + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-nh"><span>Notifications</span><button type="button" data-pz-nread>Mark all read</button></div><div class="pz-nl">' + ntHtml() + '</div><a class="pz-nf" href="/notifications">View all notifications</a></div></div>' +
        actBtn('pz-btn pz-btn-p pz-d-only', 17, false) +
        '<div class="pz-dd pz-d-only"><button type="button" class="pz-dd-btn pz-avbtn" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">' + avatar('', 36) + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-ah">' + avatar('', 46) + '<span><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span><i class="pz-pill' + (pro ? ' is-pro' : '') + '">' + (pro ? 'Pro' : 'Free') + '</i></div>' +
        accountLinks().map(itemHtml).join('') +
        (rv.length ? '<div class="pz-sl">Recently visited</div>' + rv.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '') +
        '<div class="pz-sl"></div><button type="button" class="pz-it" data-pz-logout><span class="pz-it-ic">' + ic('logout', 18) + '</span><span><b>Sign out</b></span></button></div></div>';
    };

    const bKey = () => {
      if (cur() === '/') return 'home';
      if (isCur('/upload_image')) return 'upload';
      if (isCur('/cloud')) return 'cloud';
      if (isIn() && (isCur(profileHref()) || isCur('/user/analytics') || isCur('/user/settings') || isCur('/certificates/my_certificates'))) return 'me';
      if (isCur('/help') || isCur('/legal') || isCur('/contact')) return 'help';
      if (isCur('/auth/login')) return 'login';
      if (isCur('/auth/signup')) return 'join';
      if (allLinks.some(l => isCur(l.h))) return 'explore';
      return '';
    };
    const renderBottom = () => {
      if (!bnav) return;
      if (!U.ready) { bnav.innerHTML = ''; return; }
      const k = bKey(), on = (n) => k === n ? ' is-on' : '';
      const inner = (i, t, extra) => '<span class="pz-bic">' + (extra || ic(i, 22)) + '</span><span>' + t + '</span>';
      const A = (n, h, i, t) => '<a class="pz-bi' + on(n) + '" href="' + h + '"' + (k === n ? ' aria-current="page"' : '') + '>' + inner(i, t) + '</a>';
      const B = (n, id, i, t) => '<button type="button" class="pz-bi' + on(n) + '" id="' + id + '">' + inner(i, t) + '</button>';
      const a = action();
      const center = isIn()
        ? (a.h ? '<a class="pz-bi pz-bi-c" href="' + esc(a.h) + '">' + inner(a.ic, esc(a.short)) + '</a>' : '<button type="button" class="pz-bi pz-bi-c" data-pz-act>' + inner(a.ic, esc(a.short)) + '</button>')
        : '<a class="pz-bi pz-bi-c" href="/auth/signup">' + inner('plus', 'Join') + '</a>';
      bnav.innerHTML = isIn()
        ? A('home', '/', 'home', 'Home') + B('explore', 'pzBExplore', 'compass', 'Explore') + center +
          (isCloudApp ? B('cloud', 'pzBCloud', 'cloud', 'Cloud') : A('cloud', '/cloud', 'cloud', 'Cloud')) +
          '<a class="pz-bi' + on('me') + '" href="' + esc(profileHref()) + '">' + inner('', 'Profile', avatar('pz-bav', 26)) + '</a>'
        : A('home', '/', 'home', 'Home') + B('explore', 'pzBExplore', 'compass', 'Explore') + center + A('help', '/help/', 'help', 'Help') + A('login', '/auth/login', 'user', 'Log in');
    };

    // phone menu: profile on top, search, Go Pro, pinned, recent, then every group
    const renderDrawer = () => {
      const keep = drawer.querySelector('.pz-dbody'), y = keep ? keep.scrollTop : 0;
      const u = U.user || {}, name = u.fullName || u.username || 'Account', pro = u.plan === 'pro', inn = U.ready && isIn();
      const dl = (l) => '<a class="pz-dl' + (isCur(l.h) ? ' is-on' : '') + '" href="' + esc(l.h) + '">' + ic(l.ic, 18) + '<span>' + esc(l.l) + '</span></a>';
      let top = '';
      if (inn) {
        top = '<a class="pz-du" href="' + esc(profileHref()) + '">' + avatar('', 52) + '<span><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span><i class="pz-pill' + (pro ? ' is-pro' : '') + '">' + (pro ? 'Pro' : 'Free') + '</i></a>' +
          '<div class="pz-dq">' + actBtn('pz-btn pz-btn-p', 17, true) + '<a class="pz-btn" href="/cloud">' + ic('cloud', 17) + 'Cloud</a></div>';
      } else if (U.ready) {
        top = '<div class="pz-du pz-du-g"><b>Join PhotoZone Graphy</b><small>Upload, enter contests and get discovered.</small></div><div class="pz-dq"><a class="pz-btn" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p" href="/auth/signup">Sign up</a></div>';
      }
      const sl = document.getElementById('pzcStorageLabel'), stText = sl ? sl.textContent.trim() : '';
      const cloudG = isCloudApp ? '<details class="pz-ag" name="pzag" open><summary>Your Cloud' + ic('chev', 16) + '</summary>' + CLOUD_VIEWS.map(v => '<a class="pz-dl" href="#/' + v[0] + '">' + ic(v[2], 18) + '<span>' + v[1] + '</span></a>').join('') + (stText && !/loading/i.test(stText) ? '<p class="pz-note">' + esc(stText) + '</p>' : '') + '</details>' : '';
      const pro2 = (inn && !pro) ? '<a class="pz-pro" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads. 7-day free trial.</span></a>' : '';
      const pins = pinned(), recs = visits(3), hp = here(), isPinned = pins.some(x => x.p === hp), canPin = hp !== '/' && !QUIET.test(hp);
      const pinHtml = pins.length ? '<div class="pz-dl-h">Pinned</div>' + pins.map(x => '<a class="pz-r2" href="' + esc(x.p) + '">' + ic('pin', 15) + '<span>' + esc(x.t) + '</span></a>').join('') : '';
      const recHtml = (recs.length || canPin) ? '<div class="pz-dl-h">Recently visited' + (canPin ? '<button type="button" data-pz-pin>' + (isPinned ? 'Unpin this page' : 'Pin this page') + '</button>' : '') + '</div>' + recs.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '';
      const groups = (inn ? [{ id: 'account', title: 'My account', links: accountLinks() }] : []).concat(NAV)
        .map(g => '<details class="pz-ag" name="pzag"' + (!isCloudApp && g.links.some(l => isCur(l.h)) ? ' open' : '') + '><summary>' + g.title + ic('chev', 16) + '</summary>' + g.links.map(dl).join('') + '</details>').join('');
      drawer.innerHTML =
        '<div class="pz-dh"><img src="' + LOGO + '" alt="PhotoZone Graphy"><button type="button" class="pz-ic" data-pz-close aria-label="Close menu">' + ic('x', 21) + '</button></div>' +
        '<div class="pz-dbody">' + top + '<button type="button" class="pz-dsearch" id="pzDSearch">' + ic('search', 18) + '<span>Search pages, help and settings</span></button>' + pro2 + pinHtml + recHtml + '<div class="pz-dl-h">Menu</div>' + cloudG + groups + '</div>' +
        '<div class="pz-df">' + (inn ? '<div class="pz-dfa"><a class="pz-btn" href="/user/settings">' + ic('sliders', 16) + 'Settings</a><button type="button" class="pz-btn" data-pz-logout>' + ic('logout', 16) + 'Sign out</button></div>' : '') +
        '<div class="pz-df-r">' + SOCIAL.map(s => '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>').join('') + '<a href="/legal/">Terms &amp; policies</a></div></div>';
      const nb = drawer.querySelector('.pz-dbody'); if (nb && y) nb.scrollTop = y;
    };

    const renderSheet = () => {
      if (sheetMode === 'cloud' && isCloudApp) {
        const view = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'photos', sl = document.getElementById('pzcStorageLabel'), stt = sl ? sl.textContent.trim() : '';
        sheet.innerHTML = '<div class="pz-grab"></div><h3>Your Cloud</h3>' + (stt && !/loading/i.test(stt) ? '<p class="pz-note" style="margin:-6px 2px 12px">' + esc(stt) + '</p>' : '') +
          '<div class="pz-tiles">' + CLOUD_VIEWS.map(v => '<a class="pz-tile' + (v[0] === view ? ' is-on' : '') + '" href="#/' + v[0] + '"><span class="pz-it-ic">' + ic(v[2], 18) + '</span><span>' + v[1] + '</span></a>').join('') + '</div>' +
          '<button type="button" class="pz-btn pz-btn-p" data-pz-act>' + ic('upload', 17) + 'Upload to Cloud</button>';
        return;
      }
      const last = visits(1)[0], fn = first();
      sheet.innerHTML = '<div class="pz-grab"></div><h3>' + (isIn() && fn ? 'Hi, ' + esc(fn) : 'Explore PhotoZone') + '</h3>' +
        (last ? '<a class="pz-resume" href="' + esc(last.p) + '"><span class="pz-it-ic">' + ic('clock', 18) + '</span><span><small>Continue where you left off</small><b>' + esc(last.t) + '</b></span>' + ic('arrowr', 18) + '</a>' : '') +
        '<div class="pz-tiles">' + SHEET.map(h => allLinks.find(l => l.h === h)).filter(Boolean).map(l => '<a class="pz-tile" href="' + esc(l.h) + '"><span class="pz-it-ic">' + ic(l.ic, 18) + '</span><span>' + esc(l.l) + '</span></a>').join('') +
        '</div><button type="button" class="pz-btn" data-pz-more>See everything</button>';
    };

    let pIdx = null, Side = null;
    const renderAll = () => { pIdx = null; renderAuth(); renderBottom(); renderDrawer(); renderSheet(); if (Side) Side.refresh(); };
    const setUser = (u) => { U.user = (u && u.loggedIn) ? u : { loggedIn: false }; U.ready = true; if (isIn()) sess.set(K.user, u); renderAll(); ntCount(); if (Side) Side.sync(); };

    /* ---------- dropdowns ---------- */
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)');
    const openDd = (dd) => { header.querySelectorAll('.pz-dd.is-open').forEach(x => { if (x !== dd) closeDd(x); }); dd.classList.add('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'true'); if (dd.classList.contains('pz-notif')) ntLoad(); };
    const closeDd = (dd) => { dd.classList.remove('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'false'); };
    const closeAllDd = () => header.querySelectorAll('.pz-dd.is-open').forEach(closeDd);
    header.addEventListener('mouseover', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'); if (dd) { clearTimeout(dd._t); openDd(dd); } });
    header.addEventListener('mouseout', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'); if (dd && !dd.contains(e.relatedTarget)) dd._t = setTimeout(() => closeDd(dd), 160); });

    const logout = async (btn) => {
      if (btn.dataset.busy === '1') return;
      btn.dataset.busy = '1';
      const label = btn.innerHTML; btn.textContent = 'Signing out\u2026';
      try {
        const r = await fetch('/auth/logout.php', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'X-PZG-Logout': '1', 'Accept': 'application/json' } });
        if (!r.ok) throw new Error('logout failed');
        const j = await r.json(); if (!j.success) throw new Error('not confirmed');
        sess.del(K.user);
        window.dispatchEvent(new CustomEvent('pzg:auth-changed', { detail: { loggedIn: false } }));
        location.reload();
      } catch (e) { btn.dataset.busy = '0'; btn.innerHTML = label; alert('Could not sign out. Please try again.'); }
    };
    document.addEventListener('click', (e) => { const lo = e.target.closest('[data-pzg-logout],[data-pzg-sidebar-logout]'); if (lo) { e.preventDefault(); logout(lo); } });

    header.addEventListener('click', (e) => {
      const b = e.target.closest('.pz-dd-btn');
      if (b) { const dd = b.parentNode; if (fine.matches || !dd.classList.contains('is-open')) openDd(dd); else closeDd(dd); return; }
      const ni = e.target.closest('.pzn-item');
      if (ni && ni.dataset.ids && ni.classList.contains('is-new') && window.PZGNotifUI) { PZGNotifUI.markRead(ni.dataset.ids); NT.count = Math.max(0, NT.count - ni.dataset.ids.split(',').length); }
      if (ni && ni.hasAttribute('data-nolink')) e.preventDefault();
      if (e.target.closest('[data-pz-nread]')) { e.preventDefault(); if (window.PZGNotifUI) PZGNotifUI.call('read_all', {}).then(() => { NT.list.forEach(n => { n.read = true; }); NT.count = 0; ntPaint(); }).catch(() => { }); return; }
      if (e.target.closest('.pz-pn a')) closeAllDd();
      if (e.target.closest('[data-pz-act]')) { e.preventDefault(); runAction(); return; }
      const lo = e.target.closest('[data-pz-logout]'); if (lo) { e.preventDefault(); logout(lo); }
    });

    /* ---------- layers: menu, explore sheet, search ---------- */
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
      if (e.target.closest('[data-pz-pin]')) { togglePin(here()); renderDrawer(); if (Side) Side.refresh(); return; }
      if (e.target.closest('[data-pz-act]')) { closeAll(); runAction(); return; }
      const lo = e.target.closest('[data-pz-logout]'); if (lo) { e.preventDefault(); logout(lo); return; }
      if (e.target.closest('a[href^="#"]')) closeAll();
    });
    sheet.addEventListener('click', (e) => {
      if (e.target.closest('[data-pz-more]')) { openLayer('drawer'); return; }
      if (e.target.closest('[data-pz-act]')) { closeAll(); runAction(); return; }
      if (e.target.closest('a[href^="#"]')) closeAll();
    });
    sov.addEventListener('click', (e) => { if (e.target.closest('[data-pz-close]')) closeAll(); });
    if (bnav) {
      bnav.addEventListener('click', (e) => {
        if (e.target.closest('#pzBExplore')) { sheetMode = 'explore'; openLayer('sheet'); }
        else if (e.target.closest('#pzBCloud')) { sheetMode = 'cloud'; openLayer('sheet'); }
        else if (e.target.closest('[data-pz-act]')) runAction();
      });
      let ly = window.scrollY, busy = false;   // the bar slides away while reading, comes back when you scroll up
      window.addEventListener('scroll', () => {
        if (busy) return; busy = true;
        requestAnimationFrame(() => { const y = window.scrollY, d = y - ly; if (Math.abs(d) > 10) { bnav.classList.toggle('pz-away', d > 0 && y > 140 && !layer); ly = y; } busy = false; });
      }, { passive: true });
    }
    ['pzg:login-nudge', 'pzg:support-nudge', 'pzg:upload-wizard'].forEach(n => window.addEventListener(n, (e) => { if (e.detail && e.detail.action === 'shown') closeAll(); }));
    window.addEventListener('pzg:auth-changed', (e) => { if (e.detail && e.detail.loggedIn === false) setUser({ loggedIn: false }); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) closeAll(); });
    window.addEventListener('resize', () => { const w = window.innerWidth; if (w >= 1024 || (w >= 768 && layer === 'sheet')) closeAll(); }, { passive: true });

    /* ═════════ SEARCH ═════════
       local (instant): pages, settings, help articles, contests, jury, staff, ambassadors, text on this page
       server (only 2+ letters): member names (5, Pro/Verified first) and an exact certificate ID                */
    const IDX = { items: [], p: null };
    const mapIdx = (r) => ({ t: r.k === 'help' ? 'help' : r.k === 'contest' ? 'contest' : 'team', l: r.l, s: r.s || '', h: r.h, ic: r.k === 'help' ? 'help' : r.k === 'contest' ? 'trophy' : 'user', w: r.w || '', tag: TAG[r.k] });
    const loadIndex = () => IDX.p || (IDX.p = (async () => {
      const c = store.get(K.idx, null);
      if (c && Date.now() - c.t < 30 * 60000 && Array.isArray(c.items)) IDX.items = c.items.map(mapIdx).filter(r => safeHref(r.h));
      if (!c || Date.now() - c.t > 10 * 60000) {
        try {
          const r = await fetch(API + '?a=index', { credentials: 'same-origin' });
          const d = r.ok ? await r.json() : null;
          if (d && Array.isArray(d.items)) { store.set(K.idx, { t: Date.now(), items: d.items.slice(0, 1500) }); IDX.items = d.items.map(mapIdx).filter(r => safeHref(r.h)); }
        } catch (e) { /* keep the cached copy */ }
      }
    })());

    const pagesIndex = () => {
      if (pIdx) return pIdx;
      const seen = new Set(), out = [];
      const add = (e) => { const k = e.t + '|' + String(e.h).toLowerCase(); if (seen.has(k)) return; seen.add(k); out.push(e); };
      NAV.forEach(g => g.links.forEach(l => add({ t: g.t || 'page', l: l.l, h: l.h, ic: l.ic, w: l.k || '', s: l.d || g.title, g: g.title })));
      EXTRA.forEach(e => { if (!(e.guest && isIn())) add(e); });
      if (isIn()) {
        accountLinks().forEach(l => add({ t: 'set', l: l.l, h: l.h, ic: l.ic, w: l.k || '', s: l.d }));
        SETTINGS.forEach(s => add({ t: 'set', l: s[0], h: s[4] || (ST + s[1]), ic: s[2], w: s[3], s: s[1] ? 'Settings \u203A ' + s[1].charAt(0).toUpperCase() + s[1].slice(1) : 'Account' }));
      }
      add({ t: 'set', l: 'Start your 7-day free trial', h: isIn() ? '/checkout' : '/membership', ic: 'crown', w: 'trial free 7 days pro try', s: 'Membership' });
      if (isCloudApp) CLOUD_VIEWS.forEach(v => add({ t: 'page', l: 'Cloud: ' + v[1], h: '#/' + v[0], ic: v[2], w: 'cloud files', s: 'Cloud' }));
      return (pIdx = out);
    };
    const score = (it, toks) => {
      const ws = it._w || (it._w = words(it.l + ' ' + it.w + (it.g ? ' ' + it.g : ''))), full = norm(it.l + ' ' + it.w);
      let t = 0;
      for (const q of toks) {
        let b = 0;
        for (const w of ws) { if (w === q) { b = 4; break; } if (w.startsWith(q)) b = Math.max(b, 3); }
        if (!b && full.includes(q)) b = 2;
        if (!b && q.length >= 4 && ws.some(w => near(q, w))) b = 1;
        if (!b) return 0;
        t += b;
      }
      return norm(it.l).startsWith(toks.join(' ')) ? t + 3 : t;
    };
    const searchLocal = (toks) => pagesIndex().concat(IDX.items).map(it => ({ it, s: score(it, toks) })).filter(x => x.s > 0);

    // text already visible on this page (never anything hidden)
    let pgIdx = null, pgT = 0;
    const pageText = () => {
      if (pgIdx && Date.now() - pgT < 20000) return pgIdx;
      const skip = '.pz-header,.pz-drawer,.pz-sheet,.pz-sov,.pz-bnav,.pzsb,.pzsb-tab,[data-nosearch],script,style,noscript,select,option,textarea,input';
      const sel = 'h1,h2,h3,h4,h5,p,li,a,button,td,dt,dd,figcaption,label', seen = new Set(), out = [], els = document.querySelectorAll(sel);
      for (let i = 0; i < els.length && out.length < 900; i++) {
        const el = els[i];
        if (el.closest(skip) || el.offsetParent === null) continue;
        if ([...el.children].some(c => c.matches(sel))) continue;
        const t = el.textContent.trim().replace(/\s+/g, ' ');
        if (t.length < 3 || t.length > 140 || seen.has(t)) continue;
        seen.add(t); out.push({ l: t, w: '', el });
      }
      pgT = Date.now(); return (pgIdx = out);
    };
    const flash = (el) => { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('pz-hit'); void el.offsetWidth; el.classList.add('pz-hit'); setTimeout(() => el.classList.remove('pz-hit'), 1800); };
    const recents = () => store.get(K.recent, []).filter(x => typeof x === 'string').slice(0, 5);
    const saveRecent = (q) => { if (q.length >= 2) store.set(K.recent, [q].concat(recents().filter(x => x !== q)).slice(0, 5)); };

    const makeSearch = (input, box, floating) => {
      let rows = [], act = -1, seq = 0, timer = null, ctrl = null;
      const RC = new Map();
      const hide = () => { if (floating) box.classList.remove('is-open'); act = -1; };

      const rowHtml = (r, toks, i) => {
        const ty = TY[r.t] || TY.page;
        let icon;
        if (r.t === 'user' && !r.more) {
          const ini = esc((r.l.trim().charAt(0) || '?').toUpperCase());
          icon = '<span class="pz-ri-ic rd">' + (r.av ? '<img src="' + esc(r.av) + '" alt="" width="40" height="40" loading="lazy" decoding="async" data-fb="1" data-i="' + ini + '">' : '<span>' + ini + '</span>') + '</span>';
        } else icon = '<span class="pz-ri-ic">' + ic(r.ic || ty.ic, 17) + '</span>';
        const right = r.q ? '<span class="pz-rx" role="button" title="Remove" aria-label="Remove ' + esc(r.l) + ' from recent searches">' + ic('x', 14) + '</span>'
          : (r.pro ? '<i class="pz-bdg pro">' + ic('bolt', 10) + 'Pro</i>' : '') + (r.ver ? '<i class="pz-bdg ver" title="Verified">' + ic('check', 11) + '</i>' : '') + (r.tag !== null && !r.q ? '<em>' + esc(r.tag || ty.n) + '</em>' : '');
        return '<a class="pz-ri ty-' + (r.t === 'user' || TY[r.t] ? r.t : 'page') + (r.cls ? ' ' + r.cls : '') + '" role="option" href="' + esc(r.h || '#') + '" data-i="' + i + '">' + icon +
          '<span class="pz-ri-t"><b>' + (r.noHl ? esc(r.l) : hl(r.l, toks)) + '</b>' + (r.s ? '<small>' + esc(r.s) + '</small>' : '') + '</span><span class="pz-ri-r">' + right + '</span></a>';
      };
      const paint = (groups, toks, empty) => {
        rows = []; let h = '';
        groups.forEach(g => {
          if (!g.rows.length) return;
          h += '<div class="pz-rg ty-' + g.t + '">' + esc(g.label) + '</div>';
          g.rows.forEach(r => { h += rowHtml(r, toks, rows.length); rows.push(r); });
        });
        box.innerHTML = h || '<div class="pz-rn">' + empty + '</div>';
        act = -1; if (floating) box.classList.add('is-open');
      };
      const idle2 = () => {
        const quick = [['/help/', 'Help Center'], ['/photographers', 'Photographers'], ['/contests', 'Active Contests'], ['/membership', 'Membership & Pricing']]
          .map(([h]) => pagesIndex().find(i => i.h === h)).filter(Boolean).map(i => ({ t: i.t, l: i.l, h: i.h, ic: i.ic, s: i.s, noHl: 1 }));
        const rv = visits(3).map(r => ({ t: 'page', l: r.t, h: r.p, ic: 'clock', s: rel(r.ts), noHl: 1 }));
        paint([{ t: 'page', label: 'Recent searches', rows: recents().map(q => ({ t: 'page', l: q, ic: 'search', h: '#', q, noHl: 1, tag: null })) }, { t: 'help', label: 'Recently visited', rows: rv }, { t: 'page', label: 'Quick links', rows: quick }], [], '');
      };

      const build = (q, toks, remote) => {
        const by = { set: [], page: [], help: [], contest: [], team: [] };
        searchLocal(toks).sort((a, b) => b.s - a.s).forEach(x => { const g = by[x.it.t]; if (g && g.length < CAP[x.it.t]) g.push({ t: x.it.t, l: x.it.l, s: x.it.s, h: x.it.h, ic: x.it.ic, tag: x.it.tag, _s: x.s }); });
        const groups = Object.keys(by).filter(k => by[k].length).map(k => ({ t: k, label: TY[k].g, rows: by[k], sc: by[k][0]._s }));
        if (remote) {
          if (remote.cert) groups.push({ t: 'cert', label: TY.cert.g, sc: 99, rows: [{ t: 'cert', l: remote.cert.l, s: remote.cert.s, h: remote.cert.h, noHl: 1 }] });
          if (remote.users.length) {
            const ur = remote.users.map(u => ({ t: 'user', l: u.n, s: '@' + u.u + (u.l ? ' \u00B7 ' + u.l : ''), h: '/profile/' + encodeURIComponent(u.u), av: u.a, pro: u.p, ver: u.v, tag: null }));
            if (remote.more) ur.push({ t: 'user', l: 'See all photographers for \u201C' + q + '\u201D', h: '/photographers?q=' + encodeURIComponent(q), ic: 'arrowr', more: 1, noHl: 1, tag: null });
            groups.push({ t: 'user', label: TY.user.g, rows: ur, sc: 5.5 });
          }
        }
        const here2 = toks.length ? pageText().map(it => ({ it, s: score({ l: it.l, w: '' }, toks) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).map(x => ({ t: 'here', l: x.it.l, ic: 'search', h: '#', el: x.it.el })) : [];
        groups.sort((a, b) => b.sc - a.sc);
        if (here2.length) groups.push({ t: 'here', label: TY.here.g, rows: here2 });
        groups.push({ t: 'help', label: 'Keep looking', rows: [{ t: 'help', l: 'Search the Help Center for \u201C' + q + '\u201D', h: '/help/?q=' + encodeURIComponent(q), ic: 'help', noHl: 1, tag: 'Help', cls: 'pz-act' }] });
        return groups;
      };

      const run = () => {
        const q = input.value.trim();
        if (!q) { idle2(); return; }
        loadIndex().then(() => { if (input.value.trim() === q) paintFor(q, false); });
        paintFor(q, true);
      };
      const paintFor = (q, allowFetch) => {
        const toks = tokens(q), key = q.toLowerCase(), hit = RC.get(key);
        paint(build(q, toks, hit), toks, 'No matches for \u201C' + esc(q) + '\u201D');
        if (!allowFetch || q.length < 2 || hit) return;
        if ([...RC].some(([k, v]) => !v.users.length && !v.cert && key.startsWith(k))) return;   // a shorter start already found nobody
        clearTimeout(timer);
        const my = ++seq;
        timer = setTimeout(() => {
          if (ctrl) ctrl.abort();
          ctrl = new AbortController();
          fetch(API + '?a=search&q=' + encodeURIComponent(q), { credentials: 'same-origin', signal: ctrl.signal, headers: { Accept: 'application/json' } })
            .then(r => r.ok ? r.json() : null)
            .then(d => {
              if (!d || !Array.isArray(d.users)) return;
              const clean = { more: !!d.more, users: d.users.slice(0, 5).filter(u => u && typeof u.u === 'string' && /^[\w.\-]{1,40}$/.test(u.u)).map(u => ({ u: u.u, n: String(u.n || u.u).slice(0, 80), a: /^(https:\/\/|\/(?!\/))/.test(u.a || '') ? u.a : '', l: String(u.l || '').slice(0, 80), p: !!u.p, v: !!u.v })),
                cert: d.cert && safeHref(d.cert.h) ? { l: String(d.cert.l).slice(0, 60), s: String(d.cert.s || '').slice(0, 100), h: d.cert.h } : null };
              RC.set(key, clean);
              if (my === seq && input.value.trim() === q) paintFor(q, false);
            }).catch(() => { });
        }, 140);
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
        if (e.target.closest('.pz-rx')) { e.preventDefault(); e.stopPropagation(); store.set(K.recent, recents().filter(x => x !== r.q)); run(); input.focus(); return; }
        if (r.q) { e.preventDefault(); input.value = r.q; run(); input.focus(); return; }
        saveRecent(input.value.trim());
        if (r.el) { e.preventDefault(); closeAll(); hide(); flash(r.el); return; }
        if (String(r.h).charAt(0) === '#') closeAll();
      });
      return { run, hide };
    };

    const dInput = header.querySelector('#pzSi'), dBox = header.querySelector('#pzSr');
    const dS = makeSearch(dInput, dBox, true);
    mS = makeSearch(sov.querySelector('#pzSovI'), sov.querySelector('#pzSovR'), false);
    dInput.addEventListener('focus', () => idle(loadIndex), { once: true });
    document.addEventListener('click', (e) => { if (!header.contains(e.target)) closeAllDd(); if (!dInput.parentNode.contains(e.target)) dS.hide(); });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (window.innerWidth >= 1024 && !isCloudApp) { dInput.focus(); dInput.select(); } else openLayer('sov'); }
      else if (e.key === 'Escape') { closeAll(); closeAllDd(); dS.hide(); }
    });

    /* ═════════ SIDEBAR (tablets and larger) ═════════ */
    Side = (function () {
      let root = null, tab = null, sbScrim = null, groups = [], subs = [], subActive = '', sio = null, openId = sess.get(K.open), query = '';
      const enough = () => window.innerWidth >= 768, wide = () => window.innerWidth >= 1024;
      const folded = () => { const v = localStorage.getItem(K.fold); return v === null ? !wide() : v === '1'; };
      const allowed = () => window.top === window.self && !QUIET.test(location.pathname) && !isCloudApp && enough() && !(U.user && U.user.enabled === false);
      const norm2 = (h) => ((h || '').toLowerCase().replace(/_/g, '-').replace(/\?.*$/, '').replace(/\/+$/, '')) || '/';

      const build = () => {
        const me = isIn() ? U.user : null, seen = new Set();
        const keep = (it) => { const k = norm2(it.href); if (seen.has(k)) return false; seen.add(k); return true; };
        const g = [{ id: 'home', label: 'Home', href: '/', exact: true, ic: 'home' }];
        if (me) g.push({ id: 'account', label: 'My account', ic: 'user', items: accountLinks().map(l => ({ label: l.l, href: l.h, mine: l.ic === 'user' })) });
        NAV.forEach(n => g.push({ id: n.id, label: n.title, ic: GICON[n.id] || 'grid', items: n.links.map(l => ({ label: l.l, href: l.h })) }));
        if (me && (me.role === 'admin' || me.role === 'moderator')) g.push({ id: 'admin', label: 'Admin', ic: 'shield', items: [{ label: 'Moderation Queue', href: '/admin_queue' }, { label: 'Visuals Queue', href: '/admin_visuals_queue' }].concat(me.role === 'admin' ? [{ label: 'Dashboard', href: '/admin' }, { label: 'Merit List', href: '/admin/admin_merit' }] : []) });
        return g.map(x => { if (!x.items) return keep(x) ? x : null; const items = x.items.filter(keep); return items.length ? Object.assign({}, x, { items }) : null; }).filter(Boolean);
      };
      const findActive = () => {
        const p = here(), pl = norm2(p), me = isIn() ? U.user : null;
        let best = null, bs = 0;
        groups.forEach(g => (g.items || [g]).forEach(it => {
          let s = 0; const h = (it.href || '').split('?')[0].replace(/\/+$/, '') || '/', hl2 = norm2(h);
          if (it.mine) { const m = p.match(/^\/profile\/([^\/]+)/i); if (m && me && decodeURIComponent(m[1]).toLowerCase() === String(me.username || '').toLowerCase()) s = 1000; }
          else if (h === p) s = 900 + h.length; else if (hl2 === pl) s = 800 + h.length;
          else if (!it.exact && h !== '/' && p.startsWith(h + '/')) s = 300 + h.length;
          if (it.href && it.href.indexOf('?') > -1 && s && location.search.indexOf(it.href.split('?')[1]) < 0) s = 0;
          if (s > bs) { bs = s; best = { g, it }; }
        }));
        return best;
      };

      const scan = () => {
        const out = [], tabs = document.querySelectorAll('.settings-nav-item[data-section]');
        if (tabs.length) { tabs.forEach(t => out.push({ key: t.getAttribute('data-section'), label: t.textContent.replace(/\s+/g, ' ').trim(), tab: t })); return out; }
        const els = [], marked = document.querySelectorAll('[data-sb-section]');
        if (marked.length) marked.forEach(e => els.push({ el: e, label: e.getAttribute('data-sb-section') }));
        else document.querySelectorAll('h2').forEach(h => {
          if (h.closest('.pz-header,.pz-drawer,.pzsb,footer,[role="dialog"],.modal,nav,aside') || !h.offsetParent) return;
          const t = h.textContent.replace(/\s+/g, ' ').trim(); if (t.length >= 3 && t.length <= 42) els.push({ el: h, label: t });
        });
        const seen = {};
        els.slice(0, 40).forEach((o, i) => { const lk = o.label.toLowerCase(); if (seen[lk]) return; seen[lk] = 1; if (!o.el.id) o.el.id = 'sb-sec-' + i; out.push({ key: o.el.id, label: o.label, el: o.el }); });
        return out.slice(0, 14);
      };
      const watch = () => {
        if (sio) sio.disconnect();
        if (!('IntersectionObserver' in window)) return;
        sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { subActive = e.target.id; mark(); } }), { rootMargin: '-90px 0px -65% 0px' });
        subs.forEach(s => { if (s.el) { s.el.style.scrollMarginTop = '88px'; sio.observe(s.el); } });
      };
      const mark = () => { if (!root) return; root.querySelectorAll('.pzsb-s').forEach(a => { const o = subs.find(s => s.key === a.getAttribute('data-k')); a.classList.toggle('is-on', !!(o && (o.tab ? o.tab.classList.contains('active') : a.getAttribute('data-k') === subActive))); }); };
      const rescan = () => { if (!root) return; const next = scan(), sig = (a) => a.map(s => s.key + s.label).join('|'); if (sig(next) === sig(subs)) return; subs = next; render(true); watch(); };

      function render(keepScroll) {
        if (!root) return;
        const nv = root.querySelector('.pzsb-nav'), top = nv.scrollTop, q = query.trim().toLowerCase(), pinList = pinned(), pinSet = new Set(pinList.map(x => norm2(x.p)));
        const a = findActive();
        if (openId === null || openId === undefined) openId = a && a.g.items ? a.g.id : '';
        let h = '';
        if (!q && pinList.length) h += '<div class="pzsb-lbl">Pinned</div>' + pinList.map(x => '<div class="pzsb-row"><a class="pzsb-l is-pinned" href="' + esc(x.p) + '">' + esc(x.t) + '</a><button type="button" class="pzsb-pin is-on" data-pin="' + esc(x.p) + '" data-t="' + esc(x.t) + '">Unpin</button></div>').join('');
        if (!q) {
          const rec = visits(4);
          if (rec.length) h += '<div class="pzsb-lbl">Recently visited<button type="button" class="pzsb-clr" data-clear="1">Clear</button></div>' + rec.map(r => '<a class="pzsb-r" href="' + esc(r.p) + '"><span class="pzsb-rt">' + esc(r.t) + '</span><span class="pzsb-rp">' + esc(rel(r.ts)) + '</span></a>').join('');
          h += '<div class="pzsb-lbl">Menu</div>';
        }
        groups.forEach(g => {
          if (!g.items) {
            if (q && g.label.toLowerCase().indexOf(q) < 0) return;
            const on1 = a && a.it === g;
            h += '<a class="pzsb-top1' + (on1 ? ' is-active' : '') + '" href="' + esc(g.href) + '"><span class="pzsb-gi0">' + ic(g.ic, 16) + '</span>' + esc(g.label) + '</a>';
            return;
          }
          const rows = g.items.filter(it => !q || it.label.toLowerCase().indexOf(q) > -1 || g.label.toLowerCase().indexOf(q) > -1);
          if (!rows.length) return;
          const open = q ? true : g.id === openId;
          h += '<div class="pzsb-g' + (open ? ' is-open' : '') + '" data-g="' + esc(g.id) + '"><button type="button" class="pzsb-gh" aria-expanded="' + open + '"><span class="pzsb-gi0">' + ic(g.ic, 16) + '</span><span class="t">' + esc(g.label) + '</span><span class="pzsb-n">' + g.items.length + '</span><i class="pzsb-caret" aria-hidden="true"></i></button><div class="pzsb-gc"><div class="pzsb-gi">';
          rows.forEach(it => {
            const on = a && a.it === it, pn = pinSet.has(norm2(it.href));
            h += '<div class="pzsb-row"><a class="pzsb-l' + (on ? ' is-active' : '') + '" href="' + esc(it.href) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a><button type="button" class="pzsb-pin' + (pn ? ' is-on' : '') + '" data-pin="' + esc(it.href) + '" data-t="' + esc(it.label) + '">' + (pn ? 'Unpin' : 'Pin') + '</button></div>';
            if (on && !q && subs.length) h += '<div class="pzsb-sub">' + subs.map(s => '<a class="pzsb-s" href="#' + esc(s.key) + '" data-k="' + esc(s.key) + '">' + esc(s.label) + '</a>').join('') + '</div>';
          });
          h += '</div></div></div>';
        });
        nv.innerHTML = h || '<p class="pzsb-none">Nothing matches \u201C' + esc(query) + '\u201D.</p>';
        nv.scrollTop = keepScroll ? top : (parseInt(sessionStorage.getItem(K.scroll), 10) || 0);
        mark();
        // icon rail
        root.querySelector('.pzsb-rail').innerHTML = groups.map(g => g.items
          ? '<button type="button" class="pzsb-rb' + (a && a.g === g ? ' is-active' : '') + '" data-rail="' + esc(g.id) + '" data-tip="' + esc(g.label) + '" aria-label="' + esc(g.label) + '">' + ic(g.ic, 19) + '</button>'
          : '<a class="pzsb-rb' + (a && a.it === g ? ' is-active' : '') + '" href="' + esc(g.href) + '" data-tip="' + esc(g.label) + '" aria-label="' + esc(g.label) + '">' + ic(g.ic, 19) + '</a>').join('')
          + '<button type="button" class="pzsb-rb pzsb-fold" data-fold="1" data-tip="Expand ( [ )" aria-label="Expand sidebar">' + ic('arrowr', 18) + '</button>';
      }
      function foot() {
        if (!root) return;
        const el = root.querySelector('.pzsb-foot'), hi = root.querySelector('.pzsb-hi');
        if (!U.ready) { el.innerHTML = ''; return; }
        if (!isIn()) {
          hi.innerHTML = '<span>Welcome</span><b>PhotoZone</b>';
          el.innerHTML = '<div class="pzsb-tools"><a href="/photographers">Photographers</a><button type="button" data-act="top">Back to top</button></div><div class="pzsb-guest"><a class="pz-btn pz-btn-p" href="/auth/signup">Create a free account</a><a class="pz-btn" href="/auth/login">Sign in</a></div>';
          return;
        }
        const u = U.user, name = u.fullName || u.username || 'Account', fn = first(), ini = esc(name.trim().charAt(0).toUpperCase());
        hi.innerHTML = '<span>Welcome back</span><b>' + esc(fn) + '</b>';
        const av = u.avatar ? '<img class="pzsb-av" src="' + esc(u.avatar) + '" alt="" width="42" height="42" decoding="async" data-fb="1" data-i="' + ini + '">' : '<span class="pzsb-av pzsb-av-i">' + ini + '</span>';
        el.innerHTML = (u.plan !== 'pro' ? '<a class="pzsb-up" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads</span><i>Try it free for 7 days</i></a>' : '') +
          '<div class="pzsb-tools"><a href="/upload_image">Upload photo</a><button type="button" data-act="top">Back to top</button></div>' +
          '<div class="pzsb-card"><a class="pzsb-me" href="' + esc(profileHref()) + '">' + av + '<span class="pzsb-who"><b>' + esc(name) + '</b><span class="pzsb-pills"><span class="pzsb-pill' + (u.plan === 'pro' ? ' is-pro' : '') + '">' + (u.plan === 'pro' ? 'Pro' : 'Free') + '</span>' + (u.verified ? '<span class="pzsb-pill is-ver">Verified</span>' : '') + '</span></span></a>' +
          '<div class="pzsb-ua"><a href="/user/settings">Settings</a><a href="/auth/logout.php" data-pzg-sidebar-logout="1">Sign out</a></div></div>';
      }
      function layout() {
        if (!root) return;
        const f = folded(), show = wide() ? true : !f, rail = wide() && f;
        root.classList.toggle('is-show', show); root.classList.toggle('is-rail', rail);
        document.documentElement.classList.toggle('pzsb-open', wide() && !f);
        document.documentElement.classList.toggle('pzsb-rail', rail);
        tab.style.display = show ? 'none' : '';
        if (sbScrim) { sbScrim.remove(); sbScrim = null; }
        if (!wide() && !f) { sbScrim = document.createElement('div'); sbScrim.className = 'pzsb-scrim'; sbScrim.addEventListener('click', () => setFold(true)); document.body.appendChild(sbScrim); }
      }
      const setFold = (v) => { try { localStorage.setItem(K.fold, v ? '1' : '0'); } catch (e) { } layout(); };

      function mount() {
        if (root || !allowed()) return;
        root = document.createElement('aside'); root.className = 'pzsb'; root.setAttribute('aria-label', 'Site navigation');
        root.innerHTML = '<div class="pzsb-rail"></div><div class="pzsb-panel"><div class="pzsb-head"><div class="pzsb-top"><div class="pzsb-hi"><span>Explore</span><b>PhotoZone</b></div><button type="button" class="pzsb-fold" data-fold="1" title="Collapse ( [ )" aria-label="Collapse sidebar">' + ic('arrowr', 15).replace('<svg ', '<svg style="transform:rotate(180deg)" ') + '</button></div><input class="pzsb-find" type="search" placeholder="Find a page   ( / )" aria-label="Find a page" autocomplete="off"></div><nav class="pzsb-nav" aria-label="Pages"></nav><div class="pzsb-foot"></div></div>';
        tab = document.createElement('button'); tab.type = 'button'; tab.className = 'pzsb-tab'; tab.textContent = 'Menu'; tab.setAttribute('aria-label', 'Open navigation');
        document.body.appendChild(root); document.body.appendChild(tab);
        tab.addEventListener('click', () => setFold(false));
        root.querySelector('.pzsb-find').addEventListener('input', function () { query = this.value; render(true); });
        root.querySelector('.pzsb-nav').addEventListener('scroll', function () { try { sessionStorage.setItem(K.scroll, this.scrollTop); } catch (e) { } }, { passive: true });
        root.addEventListener('click', (e) => {
          if (e.target.closest('[data-fold]')) { setFold(!folded()); return; }
          const rb = e.target.closest('[data-rail]'); if (rb) { openId = rb.getAttribute('data-rail'); sess.set(K.open, openId); setFold(false); render(); return; }
          const gh = e.target.closest('.pzsb-gh');
          if (gh) {
            const g = gh.parentNode, id = g.getAttribute('data-g'), was = g.classList.contains('is-open');
            root.querySelectorAll('.pzsb-g.is-open').forEach(x => { x.classList.remove('is-open'); x.firstChild.setAttribute('aria-expanded', 'false'); });
            if (!was) { g.classList.add('is-open'); gh.setAttribute('aria-expanded', 'true'); }
            openId = was ? '' : id; sess.set(K.open, openId); return;
          }
          const pin = e.target.closest('.pzsb-pin'); if (pin) { togglePin(pin.getAttribute('data-pin'), pin.getAttribute('data-t')); render(true); renderDrawer(); return; }
          if (e.target.closest('[data-clear]')) { store.del(K.visits); render(true); return; }
          if (e.target.closest('[data-act="top"]')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
          const s = e.target.closest('.pzsb-s');
          if (s) { e.preventDefault(); const o = subs.find(x => x.key === s.getAttribute('data-k')); if (o && o.tab) o.tab.click(); else if (o && o.el) { o.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); subActive = o.key; } setTimeout(mark, 30); return; }
          if (e.target.closest('a[href]') && !wide()) setFold(true);
        });
        groups = build(); render(); foot(); layout();
        const go = () => { setTimeout(rescan, 400); setTimeout(rescan, 2500); setTimeout(rescan, 6000); };
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
      }
      function unmount() {
        if (!root) return;
        root.remove(); tab.remove(); if (sbScrim) sbScrim.remove();
        root = tab = sbScrim = null;
        document.documentElement.classList.remove('pzsb-open', 'pzsb-rail');
      }
      document.addEventListener('keydown', (e) => {
        if (!root) return;
        const typing = /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === 'Escape' && !wide() && !folded()) setFold(true);
        else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
          if (e.key === '[') setFold(!folded());
          else if (e.key === '/' && !(wide() && folded()) && !folded()) { e.preventDefault(); root.querySelector('.pzsb-find').focus(); }
        }
      });
      document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.settings-nav-item')) setTimeout(mark, 30); }, true);
      let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!allowed()) unmount(); else if (!root) mount(); else layout(); }, 120); }, { passive: true });

      return {
        init() { if (allowed()) { if (wide() && !folded()) document.documentElement.classList.add('pzsb-open'); else if (wide()) document.documentElement.classList.add('pzsb-rail'); mount(); } },   // reserve the space first: no page jump
        sync() { if (!allowed()) unmount(); else if (!root) mount(); else { groups = build(); render(true); foot(); } },
        refresh() { if (root) { groups = build(); render(true); foot(); } }
      };
    })();

    /* ---------- go ---------- */
    window.addEventListener('scroll', () => header.classList.toggle('pz-scrolled', window.scrollY > 4), { passive: true });
    setInterval(() => {   // keep the bars under page modals
      const open = document.querySelector('.modal.open, .modal[style*="flex"], .lightbox.open, [data-modal="open"], .fancybox-active');
      header.classList.toggle('pz-behind', !!open); if (bnav) bnav.classList.toggle('pz-behind', !!open);
    }, 800);
    renderAll(); Side.init();
    window.PZGNavbar = {
      setAction(c) {
        if (!c || (typeof c.onClick !== 'function' && !/^\/(?!\/)/.test(c.href || ''))) return;
        ACTION = { label: String(c.label || 'Action').slice(0, 24), short: String(c.short || c.label || 'Action').slice(0, 10), ic: P[c.icon] ? c.icon : 'plus', fn: typeof c.onClick === 'function' ? c.onClick : null, h: typeof c.onClick === 'function' ? '' : c.href };
        renderAll();
      },
      clearAction() { ACTION = null; renderAll(); }
    };
    fetch(API + '?a=me', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setUser(d); else if (!U.ready) setUser({ loggedIn: false }); })
      .catch(() => { if (!U.ready) setUser({ loggedIn: false }); });

    /* ---------- lazy helpers: login popup, upload wizard, analytics tracker ---------- */
    const nudge = () => loadScript('https://cdn.photozonegraphy.com/js/login-nudge.js', () => window.PZGLoginNudge);
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]'); if (!link) return;
      let url; try { url = new URL(link.href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin || url.pathname.replace(/\/+$/, '') !== '/auth/login') return;
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || link.target === '_blank' || link.hasAttribute('download')) return;
      e.preventDefault(); e.stopPropagation();
      nudge().then(() => { const n = window.PZGLoginNudge; (n.show || n.open).call(n); }).catch(() => location.assign(link.href));
    }, true);
    window.addEventListener('pzg:auth-ready', () => { }, { once: true });
    idle(() => { if (!isIn() && U.ready) nudge().catch(() => { }); });
    if (!/^\/(upload_image|cloud|auth|checkout|buy-package|admin)(\/|$|\.)|\/admin_[a-z_]+/i.test(location.pathname) && !document.querySelector('script[src*="/js/upload-wizard.js"]')) idle(() => loadScript('https://cdn.photozonegraphy.com/js/upload-wizard.js').catch(() => { }));
    if (!window.__pzgAnalytics && !document.querySelector('script[src*="/js/analytics.js"]') && !/^\/admin(\/|$)|\/admin_[a-z_]+/i.test(location.pathname)) loadScript('https://cdn.photozonegraphy.com/js/analytics.js').catch(() => { });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
