/**
 * navbar.js (PhotoZone Graphy): top bar, mobile bottom bar / menu / search, left sidebar. One file, one data list.
 *
 * ADD A PAGE   put one line in NAV below: { l:'My Page', h:'/my-page', ic:'star', d:'Short description', k:'extra search words' }
 *              it then shows in the top menus, the mobile menu, the sidebar and the search box. Nothing else to edit.
 * ADD A GROUP  add an object to NAV: { id:'learn', side:'l', title:'Learn', links:[ ... ] }   (side: l = left of search, r = right)
 * SEARCH       pages, help articles, contests, jury, staff and ambassadors are searched in the browser (instant, typo tolerant).
 *              Member profiles, certificates and current legal pages come from auth/nav-ajax.php. Account settings are searchable
 *              too: edit SETTINGS below. Pages can add their own main button with PZGNavbar.setAction({label,short,icon,href|onClick}).
 * SMART SEARCH rules, dictionary, typo repair, recording and popular searches come from js/navbar-search.js,
 *              loaded the first time someone focuses the search box (see needSX and PZGNavbar.sx below).
 */
(function () {
  'use strict';
  if (window.__pzgNav) return;
  window.__pzgNav = true;

  /* ═══════════════════════════ CONFIG + DATA ═══════════════════════════ */
  const API = '/auth/nav-ajax.php';
  const API_NOTIF = '/get_notifications';
  const LOGO = 'https://img.photozonegraphy.com/assets/photozonegraphy-logo.svg';
  const K = { user: 'pzg_sb_user', recent: 'pzg_nb_recent', visits: 'pzg_sb_recent', pins: 'pzg_sb_pins', idx: 'pzg_nb_idx3', fold: 'pzg_sb_hidden', open: 'pzg_sb_open', scroll: 'pzg_sb_scroll', greet: 'pzg_nb_greet' };
  const QUIET = /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i;   // no bottom bar, sidebar or visit log here

  // l label · h link · ic icon · d description · k hidden search words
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
        { l: 'Photographers', h: '/photographers', ic: 'users', d: 'Find people to follow', k: 'search people profiles members discover' },
        { l: 'Jury Panel', h: '/Juror', ic: 'shield', d: 'Meet our jurors', k: 'jurors judges' },
        { l: 'Ambassadors', h: '/amb', ic: 'globe', d: 'Our global ambassadors', k: 'ambassador' },
        { l: 'Our Team', h: '/Team', ic: 'users', d: 'The people behind PhotoZone', k: 'staff team' },
        { l: 'Reviews', h: '/site/reviews', ic: 'star', d: 'What photographers say about us', k: 'review rating feedback testimonials rate write' }]
    },
    {
      id: 'tools', side: 'r', title: 'Tools', links: [
        {"l":"Tools homepage","h":"/tools","ic":"grid","d":"Browse the complete tool directory","k":"photo tools"},
        {"l":"AI Background Remover","h":"/tools/bg-remover","ic":"wand","d":"Cut out a subject and refine the edges with a brush or color selection.","k":"transparent cutout remove background","group":"Photo editing","sep":"Photo editing"},
        {"l":"Background Blur","h":"/tools/bg-blur","ic":"wand","d":"Separate a subject and apply lens blur, tilt shift or a custom blur mask.","k":"bokeh portrait","group":"Photo editing"},
        {"l":"Content-Aware Fill","h":"/tools/content-aware-fill","ic":"wand","d":"Remove distractions with local inpainting, cloning or texture repair.","k":"object eraser lama","group":"Photo editing"},
        {"l":"Mesh Warping","h":"/tools/mesh-warping","ic":"wand","d":"Reshape an image with a control grid and pin areas to protect them.","k":"distort perspective liquify","group":"Photo editing"},
        {"l":"Seam Carving","h":"/tools/seam-carving","ic":"wand","d":"Resize around a subject with content-aware seams and protection masks.","k":"smart resize","group":"Photo editing"},
        {"l":"Watermark Studio","h":"/tools/watermark","ic":"wand","d":"Place a signature, text or logo across a batch of images.","k":"copyright proof stamp","group":"Photo editing"},
        {"l":"Saliency Map Generator","h":"/tools/saliency-map-generator","ic":"camera","d":"Find areas that stand out, inspect a heatmap and compare possible crops.","k":"attention focus visual salience heat map","group":"Image analysis","sep":"Image analysis"},
        {"l":"Color Palette Extractor","h":"/tools/color-palette-extractor","ic":"camera","d":"Sample colors from a photo or region and export swatches and color codes.","k":"hex rgb histogram eyedropper","group":"Image analysis"},
        {"l":"EXIF Extractor","h":"/tools/exif-extractor","ic":"camera","d":"Inspect camera and GPS metadata or remove sensitive details from a copy.","k":"metadata privacy camera settings","group":"Image analysis"},
        {"l":"Image Forensics Studio","h":"/tools/image-forensics","ic":"camera","d":"Examine noise, compression, metadata and differences between photographs.","k":"ela clone jpeg","group":"Image analysis"},
        {"l":"Depth Map Generator","h":"/tools/depth-map-generator","ic":"camera","d":"Generate a depth map, refine distances and simulate changes in focus.","k":"PhotoZone Depth Studio 3d relief bokeh","group":"Image analysis"},
        {"l":"Image Compressor","h":"/tools/imagecompressor","ic":"image","d":"Reduce file size with live quality controls, cropping and a target size.","k":"compress resize reduce shrink kb","group":"Photo workflows","sep":"Photo workflows"},
        {"l":"Universal Image Converter","h":"/tools/image-converter","ic":"image","d":"Convert supported photos, RAW files, graphics and PDF pages in batches.","k":"jpg png webp cr2 heic svg","group":"Photo workflows"},
        {"l":"Passport Photo Maker","h":"/tools/passport-photo","ic":"image","d":"Crop an ID photo and adjust print size, framing and file size.","k":"visa id","group":"Photo workflows"},
        {"l":"EXIF Photo Border","h":"/tools/exif-photo-border","ic":"image","d":"Frame a photograph with its camera, lens and exposure details.","k":"metadata caption","group":"Photo workflows"},
        {"l":"Median Stacking","h":"/tools/median-stacking","ic":"image","d":"Combine matching shots to reduce moving objects in a scene.","k":"tourist remover clean plate","group":"Photo workflows"},
        {"l":"Star Trail Stacking","h":"/tools/star-trail-stacking","ic":"image","d":"Layer night exposures to form star trails and adjust their brightness.","k":"astrophotography stars","group":"Photo workflows"},
        {"l":"Focus Stacking Studio","h":"/tools/focus-stacking","ic":"image","d":"Blend the sharpest parts of 2–24 focus-bracketed photos with automatic alignment and brush retouching.","k":"focus stack photo stacking macro depth of field sharpness landscape jewelry product photography alignment focus breathing bracket camera raw microscope","group":"Photo workflows"},
        {"l":"Film Negative Lab","h":"/tools/film-negative-converter","ic":"image","d":"Convert negatives to positives, correct the orange mask, split film strips and repair dust on your device.","k":"convert film negatives to positive scan digitize analog inverted invert 35mm medium format orange mask black and white darkroom strip faded photos scanner tiff raw","group":"Photo workflows"},
        {"l":"AI Motion Blur Remover","h":"/tools/ai-motion-blur-remover","ic":"image","d":"Reduce camera shake with motion detection, streak tracing and local AI edge restoration.","k":"AI motion blur remover camera shake unblur deblur wiener streak direction distance trail motion recovery photo restoration sharpening portrait mask raw","group":"Photo editing"},
        {"l":"AI Light Pollution Remover","h":"/tools/ai-light-pollution-remover","ic":"image","d":"Reduce night sky glow and color casts with local AI, a sky mask, manual samples and live comparisons.","k":"AI astrophotography light pollution removal skyglow city glow gradients color casts moonlight mask dark sky milky way raw fits 16-bit png crop resize","group":"Photo workflows"},
        {"l":"Milky Way Stacker","h":"/tools/milky-way-stacker","ic":"image","d":"Align 2–60 exposures, protect the foreground with an AI sky mask and stack stars into a 16-bit PNG.","k":"night sky star alignment stacking stars astrophotography milky way dark flat bias calibration sigma clipping sky mask fits raw 16-bit png","group":"Photo workflows"},
        {"l":"Astrophotography Noise Reducer","h":"/tools/astrophotography-noise-reducer","ic":"image","d":"Reduce sky grain and color noise with three optional local AI models, wavelets and star protection.","k":"AI denoise astrophotography night sky stars starfield milky way nebula noise reduction fits grain wavelet 16-bit png","group":"Photo workflows"},
        {"l":"PDF to Image","h":"/tools/converter/pdf2img","ic":"file","d":"Render selected PDF pages as images and download them together.","k":"convert pdf2img jpg png","group":"PDF & documents","sep":"PDF & documents"},
        {"l":"Image to PDF","h":"/tools/converter/img2pdf","ic":"file","d":"Arrange photos, adjust page margins and export a combined PDF.","k":"convert img2pdf jpg png","group":"PDF & documents"},
        {"l":"PDF Compressor","h":"/tools/compress-pdf","ic":"file","d":"Compare optimization settings and check the resulting PDF size.","k":"reduce shrink compress pdf","group":"PDF & documents"},
        {"l":"CSV to PDF","h":"/tools/csv-to-pdf","ic":"file","d":"Turn spreadsheet data into a branded report with a formatted table.","k":"print table","group":"PDF & documents"},
        {"l":"PDF & Image Studio","h":"https://opensource.photozonegraphy.com/pdf-image-studio/","ic":"file","d":"Crop and rotate images or PDF pages before exporting a combined file.","k":"open source zip","group":"PDF & documents"},
        {"l":"Text Case Converter","h":"https://opensource.photozonegraphy.com/text-case-converter/","ic":"file","d":"Switch capitalization and count words, characters and lines.","k":"text format uppercase lowercase","group":"PDF & documents"},
        {"l":"Certificate Maker","h":"/tools/certificate-maker","ic":"images","d":"Design certificates with recipient lists, signatures and QR codes.","k":"badge award batch","group":"Design & motion","sep":"Design & motion"},
        {"l":"Business Card Studio","h":"/tools/business-card-maker","ic":"images","d":"Design double-sided cards with contact QR codes and print-ready layouts.","k":"visiting card logo CSV team AI vCard PDF","group":"Design & motion"},
        {"l":"Certificate Templates","h":"/tools/certificate-templates","ic":"images","d":"Browse designs by theme, purpose and size, then open one in the editor.","k":"gallery appreciation","group":"Design & motion"},
        {"l":"QR Code Generator","h":"/tools/qr-generator","ic":"images","d":"Create a custom QR code for a link, contact, text or Wi-Fi network.","k":"barcode logo","group":"Design & motion"},
        {"l":"Depth Motion Studio","h":"/tools/depth-motion-studio","ic":"images","d":"Animate a still photo with depth layers and camera movement.","k":"photozone parallax 2.5d gif","group":"Design & motion"},
        {"l":"API Key Generator","h":"/tools/api-key-generator","ic":"grid","d":"Generate random keys and tokens with custom lengths and character sets.","k":"password developer random uuid","group":"Apps & utilities","sep":"Apps & utilities"}
      ]
    },
    {
      id: 'help', side: 'r', t: 'help', title: 'Help', links: [
        { l: 'Help Center', h: '/help/', ic: 'help', d: 'Guides, fixes and answers', k: 'support faq how to guide troubleshooting' },
        { l: 'Contact Us', h: '/contact', ic: 'mail', d: 'Write to the team', k: 'support help email message' },
        { l: 'Terms & Conditions', h: '/legal/terms', ic: 'file', d: 'The rules of using PhotoZone', k: 'terms of service rules legal', sep: 'Legal' },
        { l: 'Privacy Policy', h: '/legal/privacy-policy', ic: 'shield', d: 'How we handle your data', k: 'data personal information gdpr legal' },
        { l: 'Refund Policy', h: '/legal/refund-policy', ic: 'card', d: 'Refunds and cancellations', k: 'refund money back legal' }]
    },
    {
      id: 'more', side: 'r', title: 'More', links: [
        { l: 'Verify Certificate', h: '/certificates/verify', ic: 'badge', d: 'Check a certificate is real', k: 'certificate authenticity' },
        { l: 'Membership & Pricing', h: '/membership', ic: 'crown', d: 'Plans and Pro features', k: 'pro plans price upgrade subscribe trial' },
        { l: 'PhotoZone Cloud', h: '/cloud', ic: 'cloud', d: 'Store your work', k: 'storage files pro' },
        { l: 'PhotoZone Transfer', h: '/transfer/create', ic: 'send', d: 'Send large files', k: 'share files pro' },
        { l: 'Our Story', h: '/about', ic: 'book', d: 'About PhotoZone Graphy', k: 'about' },
        { l: 'Our Team', h: '/Team', ic: 'users', d: 'The people behind PhotoZone', k: 'staff team' },
        { l: 'Apply', h: '/apply', ic: 'plus', d: 'Join the team', k: 'volunteer jury ambassador' }]
    }
  ];

  // Found by search only (t = result type, which decides the colour)
  const EXTRA = [
    { t: 'page', l: 'Staff Members', h: '/staff', ic: 'users', s: 'Community', w: 'team' },
    { t: 'page', l: 'Recent Merit List', h: '/merit-list/the-global-exposure', ic: 'medal', s: 'Contests', w: 'winners' },
    { t: 'help', l: 'All legal pages', h: '/legal/', ic: 'file', s: 'Legal', w: 'terms privacy refund cookies policies' },
    { t: 'help', l: 'Cookie Policy', h: '/legal/privacy-policy#sec-cookies', ic: 'file', s: 'Legal', w: 'cookies tracking consent' },
    { t: 'page', l: 'Log in', h: '/auth/login', ic: 'user', s: 'Account', w: 'sign in', guest: 1 },
    { t: 'page', l: 'Sign up', h: '/auth/signup', ic: 'plus', s: 'Account', w: 'register create account join', guest: 1 }
  ];

  // Account settings: [label, section, icon, search words]  (signed-in members only)
  const ST = '/user/settings/';
  const SETTINGS = [
    ['Cancel membership', 'billing', 'card', 'cancel subscription unsubscribe stop renewal end pro max'],
    ['Billing and invoices', 'billing', 'card', 'invoice receipt payment history billing portal'],
    ['Update payment card', 'billing', 'card', 'card payment method visa mastercard'],
    ['Switch billing cycle', 'billing', 'card', 'yearly monthly annual'],
    ['Cloud storage plan', 'billing', 'cloud', 'extra space storage plan add storage'],
    ['Change password', 'security', 'lock', 'password reset forgot change'],
    ['Two-factor authentication', 'security', 'lock', '2fa authenticator app totp'],
    ['Recovery backup codes', 'security', 'lock', 'backup codes recovery 2fa lost phone'],
    ['Passkeys', 'security', 'lock', 'passkey fingerprint face biometric security key'],
    ['Security score', 'security', 'lock', 'security score tips protect account'],
    ['Email-only sign-in', 'security', 'mail', 'magic link email code sign in without password'],
    ['Account lock', 'security', 'lock', 'lock account freeze disable sign in'],
    ['Sign out other devices', 'security', 'lock', 'logout sessions devices stay signed in'],
    ['Sign-in activity', 'security', 'lock', 'devices login history sessions where signed in'],
    ['Account activity', 'security', 'lock', 'activity log security events history changes'],
    ['Extra security', 'security', 'lock', 'password again step up country list look-alike recovery'],
    ['Account email', 'security', 'mail', 'change email address primary login email'],
    ['Change username', 'profile', 'user', 'username handle name link'],
    ['Profile picture', 'profile', 'user', 'avatar photo picture upload'],
    ['Profile status', 'profile', 'user', 'status available hire open to work'],
    ['Bio, camera and tags', 'profile', 'user', 'bio camera specialization tags style about'],
    ['Profile link and member ID', 'profile', 'link', 'profile link permanent member id url share'],
    ['Social links', 'links', 'link', 'instagram facebook website portfolio social youtube x'],
    ['Link checks', 'links', 'link', 'broken link check email stops working'],
    ['Verified domain', 'links', 'check', 'verify domain website dns record badge ownership'],
    ['Profile banner', 'appearance', 'image', 'banner cover header image'],
    ['Picture descriptions', 'appearance', 'image', 'alt text description screen reader accessibility picture banner'],
    ['Profile theme', 'appearance', 'sliders', 'theme look colour style layout'],
    ['Badges and certificate order', 'showcase', 'award', 'display badge certificate order showcase'],
    ['Public email', 'privacy', 'mail', 'contact email visible show on profile'],
    ['Milestone emails', 'privacy', 'mail', 'milestone congratulation emails'],
    ['Location on profile', 'privacy', 'sliders', 'hide location city country show'],
    ['Hide albums, stats or certificates', 'privacy', 'sliders', 'hide albums stats public sections curated achievements'],
    ['Notification settings', 'notifications', 'bell', 'alerts emails push comments likes follow'],
    ['Contact and booking', 'contact', 'mail', 'contact form booking hire hiring requests sender address vacation away clients mailbox'],
    ['Contact preferences', 'contact', 'mail', 'contact messages who can message me'],
    ['Liked images and hidden profiles', 'activity', 'sliders', 'likes liked images hidden suggested profiles'],
    ['Archived photos', 'archive', 'archive', 'hidden photos archive restore'],
    ['Transfer defaults', 'transfer', 'send', 'transfer defaults expiry days download notify sender name exif'],
    ['API tokens', 'cloud', 'lock', 'api token key developer cloud'],
    ['Webhooks', 'cloud', 'link', 'webhook cloud events notify url'],
    ['Cloud PIN lock', 'cloud', 'lock', 'cloud pin lock passcode auto lock unlock'],
    ['PhotoZone Cloud settings', 'cloud', 'cloud', 'cloud storage files settings'],
    ['AI settings', 'ai', 'spark', 'ai tokens pack help assistant usage'],
    ['Download my data', 'data', 'download', 'export csv pdf copy gdpr'],
    ['Pause or close my account', 'data', 'trash', 'pause deactivate close account'],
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
    user: { n: 'Member', g: 'Members', ic: 'user' }, photo: { n: 'Photo', g: 'Photos', ic: 'image' }, here: { n: 'This page', g: 'On this page', ic: 'search' }
  };
  const CAP = { set: 4, page: 5, help: 5, contest: 4, team: 4, user: 5 };
  const TAG = { juror: 'Juror', staff: 'Staff', amb: 'Ambassador' };
  // Smart answers: [pattern on the normalised query, label, link, icon, 'g' guests only / 'a' members only]
  const INTENTS = [
    [/\b(create|make|open|start|new|get)\b.*\baccount\b|\baccount\b.*\b(create|make|new|open)\b|\b(sign ?up|register|join)\b/, 'Create an account', '/auth/signup', 'plus', 'g'],
    [/\b(log ?in|sign ?in)\b/, 'Log in', '/auth/login', 'user', 'g'],
    [/\b(forgot|reset|lost|recover)\b.*\b(password|account)\b|\bpassword\b.*\b(forgot|reset|recover)\b/, 'Reset your password', '/auth/forgot-password', 'lock'],
    [/\b(cancel|stop|end|unsubscribe)\b.*\b(subscription|membership|plan|pro|renewal)\b/, 'Cancel membership', ST + 'billing', 'card', 'a'],
    [/\b(delete|close|remove)\b.*\baccount\b/, 'Delete my account', '/auth/delete-account', 'trash', 'a'],
    [/\b(upload|submit|post|add|share)\b.*\b(photos?|images?|pictures?)\b/, 'Upload a photo', '/upload_image', 'upload'],
    [/\b(verify|check|validate)\b.*\bcertificates?\b|\bcertificates?\b.*\b(verify|check|real|genuine)\b/, 'Verify a certificate', '/certificates/verify', 'badge'],
    [/\b(my|claim|download|get)\b.*\bcertificates?\b/, 'My certificates', '/certificates/my_certificates', 'award', 'a'],
    [/\b(contact|support|talk|reach|email|message)\b/, 'Contact us', '/contact', 'mail'],
    [/\b(price|pricing|cost|upgrade|premium|go pro|become pro|plans?)\b|\bfree trial\b|\b7 ?days?\b/, 'Membership & pricing', '/membership', 'crown'],
    [/\b(send|share|transfer)\b.*\b(big|large|files?)\b/, 'PhotoZone Transfer', '/transfer/create', 'send'],
    [/\b(storage|space|backup|cloud)\b/, 'PhotoZone Cloud', '/cloud', 'cloud'],
    [/\brefund|money back\b/, 'Refund Policy', '/legal/refund-policy', 'card'],
    [/\b(privacy|personal data)\b/, 'Privacy Policy', '/legal/privacy-policy', 'shield'],
    [/\b(enter|join|compete|participate)\b.*\bcontests?\b/, 'Active contests', '/contests', 'trophy'],
    [/\b(juror|jurors|jury|judges?)\b/, 'Jury Panel', '/Juror', 'shield'],
    [/\banalytics\b|\b(my|view)\b.*\b(stats|views|followers)\b/, 'Analytics', '/user/analytics', 'chart', 'a'],
    [/\b(change|edit|update)\b.*\b(username|name|bio|picture|photo|avatar)\b/, 'Edit your profile', ST + 'profile', 'user', 'a'],
    [/\b(change|update|new)\b.*\bpassword\b/, 'Change password', ST + 'security', 'lock', 'a'],
    [/\b(2fa|two ?factor|authenticator|passkeys?)\b/, 'Security settings', ST + 'security', 'lock', 'a'],
    [/\b(card|payment method|invoice|receipt|billing|payment)\b/, 'Billing and payment', ST + 'billing', 'card', 'a'],
    [/\b(download|export|copy of)\b.*\b(data|photos|account)\b/, 'Download my data', ST + 'data', 'download', 'a'],
    [/\b(inbox|mailbox|clients?|hire requests?|booking requests?|replies)\b/, 'Clients mailbox', '/clients/', 'mail', 'a'],
    [/\bnotifications?\b|\balerts?\b/, 'Notification settings', ST + 'notifications', 'bell', 'a'],
    [/\b(volunteer|apply|become)\b.*\b(juror|ambassador|team|staff|volunteer)\b|\bjoin (the )?team\b/, 'Apply to join the team', '/apply', 'plus'],
    [/\b(merit|winners?|results?|ranking)\b/, 'Contest results', '/merit_list', 'medal'],
    [/\b(past|previous|old)\b.*\bcontests?\b|\barchives?\b/, 'Contest archives', '/archives', 'archive'],
    [/\b(compress|resize|reduce|shrink)\b.*\b(images?|photos?|pictures?)\b/, 'Image Compressor', '/tools/imagecompressor', 'minimize'],
    [/\b(remove|delete|cut)\b.*\bbackground\b/, 'AI Background Remover', '/tools/bg-remover', 'wand'],
    [/\bpdf\b.*\b(image|jpg|png)\b/, 'PDF to Image', '/tools/converter/pdf2img', 'swap'],
    [/\b(images?|photos?|jpg|png)\b.*\bpdf\b/, 'Image to PDF', '/tools/converter/img2pdf', 'file'],
    [/\bqr\b/, 'QR Code Generator', '/tools/qr-generator', 'qr'],
    [/\b(watermarks?|watermarking|photo signature|logo overlay)\b/, 'Watermark Studio', '/tools/watermark', 'image'],
    [/\b(exif|metadata|camera settings)\b/, 'EXIF Extractor', '/tools/exif-extractor', 'camera'],
    [/\b(reviews?|rate us|feedback|testimonials?)\b/, 'Reviews', '/site/reviews', 'star'],
    [/\b(photographers?|find people|follow)\b/, 'Photographers', '/photographers', 'users'],
    [/\b(not working|bug|error|problem|issue|broken|report)\b/, 'Contact support', '/contact', 'mail'],
    [/\b(get|become|apply)\b.*\bverified\b|\bverified badge\b/, 'Getting a Verified badge', '/help/?q=Verified+badge', 'badge'],
    [/\b(about|our story|who (are|is))\b/, 'Our Story', '/about', 'book'],
    [/\b(team|staff|ambassadors?)\b/, 'Our Team', '/Team', 'users'],
    [/\b(delete|remove)\b.*\b(photos?|images?)\b/, 'Deleting a photo', '/help/?q=Delete+photo', 'trash'],
    [/\b(how|when)\b.*\b(judged|scored|selected|chosen)\b|\bhow contests? work\b/, 'How contests work', '/help/?q=How+contests+work', 'trophy'],
    [/\b(deadline|closing|closes|last date)\b/, 'Active contests', '/contests', 'trophy'],
    [/\b(copyright|license|licence|ownership)\b/, 'Terms & Conditions', '/legal/terms', 'file'],
    [/\b(cookies?|tracking)\b/, 'Cookie Policy', '/legal/privacy-policy#sec-cookies', 'file'],
    [/\bbadges?\b/, 'Badges and certificates', ST + 'showcase', 'award', 'a'],
    [/\b(theme|appearance|profile (look|style))\b/, 'Profile theme', ST + 'appearance', 'sliders', 'a'],
    [/\b(location|city|hide my)\b/, 'Privacy and display', ST + 'privacy', 'sliders', 'a'],
    [/\b(social links?|instagram|facebook|website link)\b/, 'Social links', ST + 'links', 'link', 'a'],
    [/\b(sign out|log ?out)\b/, 'Sign out (Security)', ST + 'security', 'logout', 'a'],
    [/\b(storage full|out of space|more storage|add storage)\b/, 'Add Cloud storage', ST + 'billing', 'cloud', 'a']
  ];
  const HI = { dawn: ['Morning', 'Early light', 'Good morning', 'Rise and shoot'], day: ['Hey', 'Hi there', 'Welcome back', 'Good to see you'], eve: ['Evening', 'Golden hour', 'Hey there', 'Welcome back'], night: ['Still up', 'Night owl', 'Late night', 'Hey'] };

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
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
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
  const STOP = new Set('how to do i a an the my me can where is are of for please want need would like in on it and or with what'.split(' '));
  const tokens = (q) => { const t = norm(q).split(/\s+/).filter(Boolean).slice(0, 8), k = t.filter(x => !STOP.has(x)); return (k.length ? k : t).slice(0, 6); };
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
    const s = document.createElement('script'); s.src = src; s.async = true; const timer = setTimeout(() => fail(), 12000);
    function fail() { clearTimeout(timer); s.onload = s.onerror = null; s.remove(); rej(new Error('Script unavailable')); }
    s.onload = () => { if (ready && !ready()) return fail(); clearTimeout(timer); res(); };
    s.onerror = fail; document.head.appendChild(s);
  });

  /* ═══════════════════════════ STYLES ═══════════════════════════ */
  const CSS = `
:root{--pz-h:64px;--pz-accent:#0b7a4c;--pz-accent-d:#086039;--pz-ink:#101311;--pz-mute:#626862;--pz-line:#e3e5e3;--pz-soft:#f4f5f4;--pz-tint:#e3f1e9;--pz-bn:62px;--pz-font:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pz-disp:"Bricolage Grotesque","Manrope",system-ui,sans-serif}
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
.pz-header.pz-scrolled{box-shadow:0 6px 20px -14px rgba(16,19,17,.35)}
.pz-header.pz-behind,.pz-bnav.pz-behind{z-index:0!important}

/* PhotoZone AI: launcher, sidebar, search pause */
#pzAiLaunch{position:relative;display:grid;place-items:center;width:42px;height:42px;flex:none;padding:0;border:0;border-radius:10px;background:none;cursor:pointer;transition:background .15s}
#pzAiLaunch[hidden]{display:none}
#pzAiLaunch:hover{background:var(--pz-soft)}
#pzAiLaunch .ai-ic{display:block;transition:transform .55s cubic-bezier(.22,1,.36,1)}
#pzAiLaunch:hover .ai-ic{transform:rotate(60deg)}
#pzAiLaunch[aria-expanded=true]{background:#f1effe;box-shadow:inset 0 0 0 1.5px #cdc3fd}
#pzAiLaunch[aria-expanded=true] .ai-ic{transform:rotate(30deg)}
#pzAiLaunch:focus-visible{outline:2px solid #7c5cff;outline-offset:2px}
#pzAiLaunch.pz-hint:after{content:"";position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:50%;background:#ff5fa8;box-shadow:0 0 0 2px #fff,0 0 10px #ff5fa8;animation:pzHint 1.8s ease-in-out infinite}@keyframes pzHint{50%{transform:scale(.7);opacity:.75}}
@media(prefers-reduced-motion:reduce){#pzAiLaunch.pz-hint:after{animation:none}}
@media(min-width:1024px){html.pz-ai-open{--pzai-w:clamp(400px,var(--pz-chat-width,400px),min(680px,60vw))}html.pz-ai-open body{padding-right:var(--pzai-w);overflow-x:clip}html.pz-ai-anim body{transition:padding-right .34s cubic-bezier(.22,1,.36,1)}}
.pzai{position:fixed;top:var(--pz-h);right:0;bottom:0;width:400px;max-width:100vw;z-index:90;display:flex;flex-direction:column;background:#fff;border-left:1px solid var(--pz-line);box-shadow:-18px 0 44px -30px rgba(16,19,17,.35);font:14px/1.55 var(--pz-font);color:var(--pz-ink);overflow:hidden;-webkit-font-smoothing:antialiased}
.ai-resizer{display:none}
@media(min-width:1024px){html.pz-ai-open .pzai{width:var(--pzai-w)}.pzai .ai-resizer{display:block;position:absolute;inset:0 auto 0 0;width:8px;z-index:4;touch-action:none;cursor:ew-resize}.ai-resizer:hover,.ai-resizer:focus-visible{background:#825bff40}}
.pzai .ai-turn,.pzai .ai-a,.pzai .ai-md{min-width:0;max-width:100%}.pzai .ai-md ul{list-style:disc outside}.pzai .ai-md ol{list-style:decimal outside}.pzai .ai-md li{display:list-item;margin:.28em 0}.pzai .ai-md :is(h2,h3,h4,h5){font-weight:700;line-height:1.3;margin:1em 0 .3em}.pzai .ai-md pre,.pzai .ai-table-scroll{overflow-x:auto;max-width:100%}
.pzai,.pzai *{scrollbar-width:none!important}.pzai::-webkit-scrollbar,.pzai *::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}.pzai [data-chat],.pzai [data-chat] *{-webkit-user-select:text!important;user-select:text!important}.pzai [data-chat] button{user-select:none!important}.pzai .ai-manual-copy{width:100%;min-height:8em}.pzai *{box-sizing:border-box}.pzai [hidden],.pzai[hidden]{display:none!important}
.pzai button,.pzai textarea,.pzai input{font:inherit;color:inherit}.pzai a{text-decoration:none;color:inherit}
@media(min-width:768px){.pzai:not([hidden]):not(.no-anim){animation:aiSlide .34s cubic-bezier(.22,1,.36,1)}}
@keyframes aiSlide{from{transform:translateX(26px);opacity:0}to{transform:none;opacity:1}}
@keyframes aiUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes aiPop{from{opacity:0;transform:translateY(6px) scale(.97)}to{opacity:1;transform:none}}
@keyframes aiBreathe{50%{transform:scale(1.07)}}
@keyframes aiSendIn{from{transform:scale(.7);opacity:.4}to{transform:none;opacity:1}}
/* logo badge with the neon ring: used in the header, welcome, thinking and limit card */
.ai-lb{position:relative;display:grid;place-items:center;width:fit-content;background:#fff;border-radius:var(--r,14px)}
.ai-lb::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:var(--w,1.5px);background:conic-gradient(from var(--pzA),#7c5cff,#22b8f0,#19c37d,#ffc94d,#ff5fa8,#7c5cff);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:pzSpin var(--spd,6s) linear infinite;pointer-events:none}
.ai-lg{display:block;height:20px;width:auto;max-width:none}
.ai-aura{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.ai-aura::before,.ai-aura::after{content:"";position:absolute;border-radius:50%}
.ai-aura::before{width:320px;height:320px;top:-150px;right:-110px;background:radial-gradient(circle,rgba(124,92,255,.2),transparent 68%);animation:aiFloat 16s ease-in-out infinite}
.ai-aura::after{width:300px;height:300px;bottom:40px;left:-130px;background:radial-gradient(circle,rgba(34,184,240,.15),rgba(25,195,125,.08) 50%,transparent 70%);animation:aiFloat 20s ease-in-out infinite reverse}
@keyframes aiFloat{50%{transform:translate(-26px,22px) scale(1.1)}}
.ai-top{position:relative;z-index:2;display:flex;align-items:center;gap:2px;padding:11px 8px 11px 14px;border-bottom:1px solid rgba(16,19,17,.06);background:rgba(255,255,255,.78);backdrop-filter:blur(10px)}
.ai-badge{--r:12px;--w:1.5px;--spd:6s;height:38px;padding:0 11px;flex:none;box-shadow:0 6px 16px -8px rgba(124,92,255,.6)}.ai-badge .ai-lg{height:21px}
.ai-ttl{flex:1;min-width:0;margin-left:8px}.ai-ttl b{display:block;font:800 15px/1.2 var(--pz-disp);letter-spacing:-.01em}.ai-ttl small{display:block;color:var(--pz-mute);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ai-ib{position:relative;width:34px;height:34px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:#4b5159;cursor:pointer;transition:background .15s,color .15s}
.ai-ib:hover,.ai-ib[aria-pressed=true]{background:#f1effe;color:#5b3df5}.ai-ib[data-gear]:hover svg{transform:rotate(60deg)}.ai-ib svg{transition:transform .4s cubic-bezier(.22,1,.36,1)}
.ai-ib[data-q=low]::after,.ai-ib[data-q=out]::after{content:"";position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#f59e0b;box-shadow:0 0 0 2px #fff}.ai-ib[data-q=out]::after{background:#ef4444}
.ai-banner{position:relative;z-index:2;padding:7px 14px;background:#f6f3ff;border-bottom:1px solid #ebe6ff;font-size:12.5px;color:#4b3fa0;text-align:center}
.ai-body{position:relative;z-index:1;flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:16px 16px 8px;scrollbar-width:thin;scrollbar-color:#d9dce3 transparent}
.ai-hello{text-align:center;padding:16px 2px 4px}.ai-hello>*{animation:aiUp .55s cubic-bezier(.22,1,.36,1) both}.ai-hello>:nth-child(2){animation-delay:.07s}.ai-hello>:nth-child(3){animation-delay:.14s}
.ai-hero{--r:22px;--w:2px;--spd:7s;margin:0 auto 14px;padding:15px 26px;box-shadow:0 20px 44px -22px rgba(124,92,255,.75)}.ai-hero .ai-lg{height:40px;animation:aiBreathe 4.5s ease-in-out infinite}
.ai-hello h2{margin:0;font:800 22px/1.2 var(--pz-disp);letter-spacing:-.02em}.ai-hello p{margin:6px 0 16px;color:var(--pz-mute)}
.ai-chips{display:grid;gap:8px;text-align:left;min-height:40px}
.ai-chip{display:flex;align-items:center;gap:10px;width:100%;padding:11px 13px;border:1px solid #e6e8ee;border-radius:13px;background:rgba(255,255,255,.9);cursor:pointer;text-align:left;font:600 13.5px/1.35 var(--pz-font);color:#2a2f36;opacity:0;animation:aiUp .5s cubic-bezier(.22,1,.36,1) forwards;animation-delay:var(--d,0ms);transition:transform .15s,border-color .15s,box-shadow .2s}
.ai-chip:hover{transform:translateY(-1px);border-color:#c9bffd;box-shadow:0 10px 22px -16px rgba(124,92,255,.8)}.ai-chip>svg{flex:none;color:#7c5cff}
.ai-chip em{display:block;margin-bottom:1px;font:800 10.5px/1 var(--pz-font);letter-spacing:.06em;text-transform:uppercase;color:#7c5cff;font-style:normal}
.ai-turn{margin:0 0 22px}.ai-turn.is-new .ai-q{animation:aiPop .35s cubic-bezier(.22,1,.36,1)}
.ai-q{margin:0 0 12px auto;max-width:88%;width:fit-content;padding:9px 13px;border-radius:16px 16px 4px 16px;background:linear-gradient(135deg,#efeaff,#e4f6fb 60%,#e3f7ee);border:1px solid #e1dcfb;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-ah{display:flex;align-items:center;gap:7px;margin:0 0 6px;font:800 11.5px/1 var(--pz-font);color:#7a808a}.ai-ah img{height:12px;width:auto}
.ai-table-scroll{max-width:100%;overflow-x:auto;margin:.7em 0}.ai-table-scroll table{width:100%;border-collapse:collapse;font:inherit;font-size:.92em}.ai-table-scroll th,.ai-table-scroll td{padding:6px 8px;border-bottom:1px solid var(--pz-line);text-align:left;vertical-align:top}.ai-table-scroll th{font-weight:700}
.ai-md{overflow-wrap:anywhere;font-size:14.5px;line-height:1.62}.ai-md>*:first-child{margin-top:0}.ai-md p,.ai-md ul,.ai-md ol{margin:.6em 0}.ai-md ul,.ai-md ol{padding-left:1.25em}.ai-md li{margin:.25em 0}.ai-md li::marker{color:#7c5cff;font-weight:800}
.ai-md h2,.ai-md h3,.ai-md h4,.ai-md h5{margin:1em 0 .3em;font:800 14.5px/1.3 var(--pz-disp)}.ai-md code{padding:1px 5px;border-radius:6px;background:#f2f3f7;font-size:.9em}.ai-md pre{overflow:auto;padding:10px 12px;border-radius:10px;background:#f6f7fa}.ai-md strong{font-weight:800}
.ai-md a{color:#5b3df5;font-weight:700;text-decoration:underline;text-underline-offset:2px}
.ai-turn.is-new .ai-md>*{opacity:0;animation:aiIn .6s cubic-bezier(.22,1,.36,1) forwards;animation-delay:calc(var(--i,0)*90ms)}
@keyframes aiIn{from{opacity:0;transform:translateY(8px);filter:blur(6px)}to{opacity:1;transform:none;filter:blur(0)}}
.ai-media-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
.ai-media-grid:has(>:only-child){grid-template-columns:minmax(0,min(220px,100%))}
.ai-media-grid:has(>:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
.ai-media-card{display:flex;flex-direction:column;min-width:0;text-decoration:none;color:inherit;border-radius:8px;overflow:hidden;background:var(--pz-soft)}
.ai-media-card:focus-visible{outline:2px solid var(--pz-accent);outline-offset:2px}
.ai-media-card img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--pz-soft)}
.ai-media-card.cert img{object-fit:contain}
.ai-media-card strong,.ai-media-card small{padding:3px 6px;overflow-wrap:anywhere;line-height:1.35}
.ai-media-card strong{font-size:12px}.ai-media-card small{font-size:11px;color:var(--pz-mute);padding-bottom:6px}
.ai-src-l{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}
.ai-src{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:5px 10px 5px 8px;border:1px solid #e6e8ee;border-radius:99px;background:#fff;font:700 12px/1.2 var(--pz-font);color:#3a4048;transition:border-color .15s,transform .15s}
.ai-src:hover{border-color:#bdb0fb;transform:translateY(-1px)}.ai-src span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ai-src svg{flex:none;color:#7c5cff}
.ai-act{display:flex;gap:4px;margin-top:8px}.ai-act button{border:0;background:none;color:#8a909a;font:700 12px var(--pz-font);padding:4px 8px;border-radius:8px;cursor:pointer}.ai-act button:hover{background:#f1effe;color:#5b3df5}
.ai-think{display:flex;align-items:flex-start;gap:12px;padding:6px 0}
.ai-orb{--r:14px;--w:2px;--spd:1.3s;flex:none;height:42px;padding:0 15px;box-shadow:0 0 0 5px rgba(124,92,255,.08)}.ai-orb .ai-lg{height:18px;animation:aiBreathe 1.6s ease-in-out infinite}
.ai-think-t{min-width:0;flex:1;padding-top:4px}
.ai-shim{display:block;font:700 13.5px/1.3 var(--pz-font);background:linear-gradient(90deg,#8a909a 0%,#8a909a 38%,#7c5cff 50%,#12a6d8 58%,#8a909a 72%,#8a909a 100%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:aiShim 2.1s linear infinite}
@keyframes aiShim{from{background-position:130% 0}to{background-position:-130% 0}}
.ai-sk{display:grid;gap:7px;margin-top:10px}.ai-sk i{display:block;height:9px;border-radius:6px;background:linear-gradient(90deg,#eef0f5 25%,#e3dffd 45%,#e0f3fa 55%,#eef0f5 75%);background-size:300% 100%;animation:aiSk 1.6s ease-in-out infinite}
.ai-sk i:nth-child(1){width:92%}.ai-sk i:nth-child(2){width:78%;animation-delay:.12s}.ai-sk i:nth-child(3){width:54%;animation-delay:.24s}
@keyframes aiSk{from{background-position:100% 0}to{background-position:-100% 0}}
.ai-err{display:flex;align-items:center;gap:10px;justify-content:space-between;margin:8px 0;padding:11px 13px;border-radius:13px;background:#fff4f2;border:1px solid #f6cfc9;color:#8f2a1d;font-size:13.5px}
.ai-err button{flex:none;border:0;border-radius:9px;padding:6px 11px;background:#fff;color:#8f2a1d;font:700 12.5px var(--pz-font);cursor:pointer;box-shadow:0 0 0 1px #f0c3bc}
.ai-foot{position:relative;z-index:2;padding:6px 14px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(255,255,255,0),#fff 20%)}
.ai-bar{position:relative;margin-top:4px;border-radius:19px;isolation:isolate}
.ai-bar::before,.ai-bar::after{content:"";position:absolute;background:conic-gradient(from var(--pzA),#7c5cff,#22b8f0,#19c37d,#ffc94d,#ff5fa8,#7c5cff);z-index:-1;pointer-events:none}
.ai-bar::after{inset:-1.5px;border-radius:20px;animation:pzSpin 5s linear infinite}
.ai-bar::before{inset:-3px;border-radius:22px;filter:blur(13px);opacity:.28;transition:opacity .3s}
.ai-bar:focus-within::before,.ai-bar.is-typing::before{opacity:.7;animation:pzSpin 5s linear infinite}
.ai-bar.is-busy::before{opacity:.95;animation:pzSpin 1.5s linear infinite}.ai-bar.is-busy::after{animation-duration:1.5s}
.ai-in{position:relative;z-index:1;display:flex;align-items:flex-end;gap:8px;padding:8px 8px 8px 14px;background:#fff;border-radius:18px}
.pzai .ai-in textarea,.pzai .ai-in textarea:focus,.pzai .ai-in textarea:focus-visible{flex:1;min-width:0;max-height:140px;padding:6px 0;margin:0;resize:none;overflow-y:auto;outline:0!important;box-shadow:none!important;border:0!important;background:transparent!important;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;font:500 14.5px/1.5 var(--pz-font);color:var(--pz-ink)}
.pzai .ai-in{align-items:center}.pzai .ai-in textarea{box-sizing:border-box!important;min-height:36px!important;position:static!important;text-indent:0!important;line-height:22px!important;align-self:center;transform:none!important}.ai-in textarea::placeholder{color:#9aa0aa}
.ai-send{flex:none;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:12px;cursor:pointer;color:#fff;background:linear-gradient(135deg,#7c5cff,#22b8f0 58%,#19c37d);box-shadow:0 8px 18px -10px rgba(124,92,255,.9);transition:transform .15s,opacity .2s}
.ai-send:not(:disabled){animation:aiSendIn .35s cubic-bezier(.34,1.56,.64,1)}
.ai-send:hover:not(:disabled){transform:translateY(-1px) scale(1.05)}.ai-send:active:not(:disabled){transform:scale(.94)}.ai-send:disabled{opacity:.35;box-shadow:none;cursor:default}
.ai-cnt{min-height:14px;margin:3px 6px 0;text-align:right;font:600 10.5px var(--pz-font);color:#a0a5ae}.ai-cnt.is-hot{color:#b42318}
.ai-note{margin:4px 4px 0;text-align:center;font-size:10.5px;line-height:1.4;color:#8a909a}.ai-note a{color:#5b3df5;font-weight:700}.ai-note a:hover{text-decoration:underline}
.ai-lockbar{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:#f7f5ff;border:1px solid #e4defb;animation:aiUp .35s both}
.ai-lk{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:#fff;color:#5b3df5;box-shadow:0 0 0 1px #e4defb}
.ai-lockbar div{flex:1;min-width:0}.ai-lockbar b{display:block;font-size:13px}.ai-lockbar small{display:block;color:#6b7280;font-size:11.5px}
.ai-lockbar button{flex:none;border:0;border-radius:9px;padding:6px 11px;background:#fff;color:#5b3df5;font:800 12px var(--pz-font);cursor:pointer;box-shadow:0 0 0 1px #e4defb}
.ai-limc{position:relative;margin:6px 0 18px;padding:18px 16px 16px;border-radius:20px;text-align:center;background:linear-gradient(160deg,#faf8ff,#f2fbf8);border:1px solid #e4defb;animation:aiUp .45s cubic-bezier(.22,1,.36,1) both}
.ai-ring{--r:15px;--w:2px;--spd:8s;margin:0 auto 12px;padding:11px 20px;box-shadow:0 12px 26px -16px rgba(124,92,255,.8)}.ai-ring .ai-lg{height:24px}
.ai-limc b{display:block;font:800 16px/1.25 var(--pz-disp)}.ai-limc p{margin:6px 0 0;color:#5f6670;font-size:13.5px}
.ai-lt{display:inline-flex;margin-top:10px;padding:5px 11px;border-radius:99px;background:#fff;border:1px solid #e4defb;font:800 12px var(--pz-font);color:#5b3df5}
.ai-cta{display:block;margin-top:14px;padding:12px 14px;border-radius:13px;color:#fff!important;font:800 14px/1.2 var(--pz-font);background:linear-gradient(135deg,#7c5cff,#22b8f0 60%,#19c37d);box-shadow:0 12px 24px -14px rgba(124,92,255,.9);transition:transform .15s}.ai-cta:hover{transform:translateY(-1px)}.ai-cta small{display:block;margin-top:3px;font-weight:600;opacity:.92}
.ai-gh{display:flex;gap:8px;margin-top:8px}.ai-gh a{flex:1;padding:9px 8px;border-radius:11px;border:1px solid #e1e3ea;background:#fff;font:700 12.5px var(--pz-font);color:#3a4048;text-align:center}.ai-gh a:hover{border-color:#bdb0fb}
.ai-set{animation:aiUp .3s cubic-bezier(.22,1,.36,1) both}
.ai-seg{position:relative;display:grid;grid-template-columns:repeat(3,1fr);padding:3px;border-radius:12px;background:#f1f2f6}
.ai-seg i{position:absolute;top:3px;bottom:3px;left:3px;width:calc((100% - 6px)/3);border-radius:9px;background:#fff;box-shadow:0 2px 8px rgba(20,22,26,.12);transform:translateX(calc(var(--i,0)*100%));transition:transform .3s cubic-bezier(.22,1,.36,1)}
.ai-seg button{position:relative;z-index:1;padding:8px 4px;border:0;background:none;border-radius:9px;font:700 12.5px var(--pz-font);color:#6b7280;cursor:pointer;transition:color .2s}.ai-seg button.on{color:#14161a}
.ai-pane{padding-top:14px;animation:aiUp .3s both}.ai-pane h4{margin:18px 2px 8px;font:800 11px var(--pz-font);letter-spacing:.08em;text-transform:uppercase;color:#8a909a}
.ai-fine{margin:6px 2px 0;font-size:12px;color:#7b8089}.ai-load,.ai-empty{margin:14px 2px;color:#8a909a;font-size:13px}
.ai-sw{position:relative;display:flex;align-items:flex-start;gap:12px;padding:9px 2px;cursor:pointer}.ai-sw input{position:absolute;opacity:0}
.ai-sw i{flex:none;width:38px;height:22px;margin-top:1px;border-radius:99px;background:#d4d7df;position:relative;transition:background .2s}.ai-sw i::after{content:"";position:absolute;top:2.5px;left:2.5px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.ai-sw input:checked+i{background:linear-gradient(90deg,#7c5cff,#19c37d)}.ai-sw input:checked+i::after{transform:translateX(16px)}.ai-sw input:focus-visible+i{outline:2px solid #7c5cff;outline-offset:2px}
.ai-sw span{min-width:0}.ai-sw b{display:block;font-size:13.5px;font-weight:700}.ai-sw small{display:block;margin-top:1px;font-size:12px;color:#7b8089;line-height:1.4}
.ai-sw.big{padding:12px;border-radius:14px;background:#f7f5ff;border:1px solid #e8e3ff}
.ai-fields{margin-top:6px;transition:opacity .25s}.ai-fields.is-off{opacity:.45;pointer-events:none}
.ai-sent{margin-top:10px;padding:12px;border-radius:14px;background:#f8f9fb;border:1px solid #eceef3;font-size:12.5px}.ai-sent b{display:block;margin-bottom:6px;font-size:12.5px}
.ai-sent dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 12px}.ai-sent dt{color:#7b8089}.ai-sent dd{margin:0;font-weight:700;overflow-wrap:anywhere}.ai-sent small{display:block;margin-top:8px;color:#8a909a}
.ai-rad{display:flex;gap:6px;flex-wrap:wrap}.ai-rad button{padding:8px 12px;border:1px solid #e3e5ec;border-radius:11px;background:#fff;font:700 12.5px var(--pz-font);color:#4b5159;cursor:pointer;transition:border-color .15s,background .15s,color .15s}.ai-rad button.on{border-color:#a99bff;background:#f4f1ff;color:#4b2fe0}
.ai-priv{padding:11px 12px;border-radius:13px;background:#f7f5ff;border:1px solid #e8e3ff;font-size:12.5px;color:#4b4f58}.ai-priv small{display:block;margin-top:6px;color:#7b8089}
.ai-link{border:0;background:none;padding:0;color:#5b3df5;font:700 12.5px var(--pz-font);cursor:pointer;text-decoration:underline}
.ai-find{width:100%;height:40px;margin-top:10px;padding:0 12px;border:1px solid #e3e5ec;border-radius:12px;background:#f7f8fa;outline:0;font-size:14px}.ai-find:focus{background:#fff;border-color:#a99bff;box-shadow:0 0 0 3px rgba(124,92,255,.14)}
.ai-row{display:flex;align-items:center;gap:4px;margin:2px 0}.ai-item{flex:1;min-width:0;text-align:left;padding:9px 10px;border:0;border-radius:11px;background:none;cursor:pointer}.ai-item:hover{background:#f4f2ff}
.ai-item b{display:block;font:700 13.5px/1.3 var(--pz-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ai-item small{color:#8a909a;font-size:11.5px}
.ai-del{flex:none;min-width:30px;height:30px;padding:0 8px;border:0;border-radius:9px;background:none;color:#9aa0aa;font:700 12px var(--pz-font);cursor:pointer}.ai-del:hover{background:#fff0ee;color:#b42318}.ai-del.is-sure{background:#fde8e5;color:#b42318}
.ai-clear{margin:16px 0 4px;width:100%;padding:10px;border:1px solid #f0d2cd;border-radius:12px;background:#fff7f6;color:#b42318;font:700 13px var(--pz-font);cursor:pointer}
.ai-use{padding:16px;border-radius:16px;background:#f7f5ff;border:1px solid #e8e3ff;text-align:center}.ai-big{display:block;font:800 24px/1.2 var(--pz-disp);margin-bottom:10px}
.ai-meter{height:10px;border-radius:99px;background:#e6e7ee;overflow:hidden}.ai-meter i{display:block;height:100%;width:var(--p);border-radius:inherit;background:linear-gradient(90deg,#7c5cff,#22b8f0,#19c37d);transform-origin:left;animation:aiGrow .8s cubic-bezier(.22,1,.36,1)}
@keyframes aiGrow{from{transform:scaleX(0)}}
.ai-use small{display:block;margin-top:8px;color:#6b7280}
@media(max-width:767.98px){.pzai{top:0;width:100%;height:100dvh;z-index:9004;border-left:0}html.pz-ai-open{overflow:hidden}.ai-top{padding-top:calc(10px + env(safe-area-inset-top))}.ai-ib{width:40px;height:40px}.pzai .ai-in textarea{font-size:16px}.ai-chip{padding:13px}.ai-foot{padding-bottom:calc(8px + env(safe-area-inset-bottom))}.ai-hello{padding-top:6px}}
.pz-blk{padding:22px 16px;text-align:center}
.pz-blk-ic{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:14px;background:#fbe9e8;color:#a8201a;margin-bottom:8px}
.pz-blk b{display:block;font-size:14.5px}.pz-blk p{margin:5px auto 0;max-width:34ch;font-size:13px;color:var(--pz-mute)}
.pz-blk-ai{display:inline-flex;align-items:center;gap:7px;margin-top:12px;height:38px;padding:0 15px;border:0;border-radius:11px;cursor:pointer;color:#fff;font:800 13px var(--pz-font);background:linear-gradient(135deg,#7c5cff,#22b8f0 60%,#19c37d)}.pz-blk-ai .ai-ic{stroke:#fff}
.pz-search.pz-blocked input,.pz-sov-in.pz-blocked input{cursor:not-allowed;background:#fbe9e8!important;border-color:#e6b4b0!important;box-shadow:none!important;animation:none!important}
.pz-search.pz-blocked input::placeholder,.pz-sov-in.pz-blocked input::placeholder{color:transparent}
.pz-search.pz-blocked::after,.pz-sov-in.pz-blocked::after{content:attr(data-pzb);position:absolute;left:40px;right:12px;top:50%;transform:translateY(-50%);z-index:3;font:700 12.5px/1.2 var(--pz-font);color:#a8201a;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-search.pz-blocked::before,.pz-sov-in.pz-blocked::before{opacity:0!important}
.pz-ri.pz-aiRow{--tc:#5b3df5;--tb:#f4f1ff}.pz-ri.pz-aiRow .pz-ri-t b{background:linear-gradient(90deg,#6d4dff,#12a6d8 60%,#13a56a);-webkit-background-clip:text;background-clip:text;color:transparent}
.pz-ai-ic{background:#f4f1ff!important}
@media(prefers-reduced-motion:reduce){.pzai *,.pzai *::before,.pzai *::after,.pzai{animation:none!important;transition:none!important}.ai-chip,.ai-turn.is-new .ai-md>*{opacity:1}}
.pz-bar{height:100%;width:100%;padding:0 clamp(12px,2vw,32px);display:flex;align-items:center;gap:8px}
.pz-l{display:flex;align-items:center;gap:8px;min-width:0;flex:none}
@media(min-width:1600px){.pz-bar{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,460px) minmax(0,1fr);column-gap:20px}.pz-search{max-width:none;width:100%;margin:0}.pz-actions{justify-self:end;margin-left:0}}
.pz-logo{display:flex;align-items:center;flex:none;margin-right:10px}.pz-logo img{height:28px;width:auto;display:block}
.pz-nav{display:flex;align-items:center;gap:1px}
.pz-pn.pz-r.pz-toolbox{min-width:0;width:min(850px,calc(100vw - 32px));right:var(--tool-offset,0px);padding:12px}
.pz-toolbox .pz-thead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 2px 12px;border-bottom:1px solid var(--pz-line)}
.pz-toolbox .pz-thead input{width:55%;min-width:0;min-height:38px;background:var(--pz-soft);border:1px solid var(--pz-line);border-radius:8px;padding:8px 12px;font:inherit;font-size:14px;color:var(--pz-ink)}
.pz-toolbox .pz-thead .pz-thome,.pz-drawer .pz-ag a.tr-a[href="/tools"]{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:8px;font-size:14px;font-weight:700;background:#00694e;color:white;padding:9px 14px;min-height:38px;text-decoration:none}
.pz-toolbox .pz-thead .pz-thome:hover,.pz-drawer .pz-ag a.tr-a[href="/tools"]:hover{background:#00503b;color:white}
.pz-toolbox .pz-thead .pz-thome:focus-visible{outline:2px solid var(--pz-accent);outline-offset:3px}
.pz-toolbox .pz-tgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:9px 13px;max-height:calc(100dvh - var(--pz-h) - 120px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:6px 0}
.pz-toolbox .pz-tgrid b{display:block;color:var(--pz-mute);font-size:12px;letter-spacing:.04em;text-transform:uppercase;padding:8px 10px 4px}
.pz-toolbox .pz-tgrid a{display:block;font-size:13.5px;line-height:1.35;font-weight:600;color:var(--pz-ink);padding:7px 10px;border-radius:6px;white-space:normal}
.pz-toolbox .pz-tgrid a:hover,.pz-toolbox .pz-tgrid a:focus-visible,.pz-toolbox .pz-tgrid a.is-on{background:var(--pz-tint);color:var(--pz-accent)}
.pz-toolbox [hidden]{display:none!important}
.pz-toolbox .pz-tnone{padding:12px 8px;color:var(--pz-mute);font-size:14px}
.pz-dd{position:relative}
.pz-dd-btn{position:relative;display:flex;align-items:center;gap:5px;height:40px;padding:0 11px;border:0;border-radius:9px;background:none;color:#323733;font-size:14px;font-weight:600;cursor:pointer;transition:background .15s,color .15s}
.pz-dd-btn svg{opacity:.5;transition:transform .18s}
.pz-dd-btn:hover,.pz-dd.is-open>.pz-dd-btn{background:var(--pz-soft);color:var(--pz-ink)}
.pz-dd.is-open>.pz-dd-btn svg{transform:rotate(180deg)}
.pz-dd.is-current>.pz-dd-btn{color:var(--pz-accent)}
.pz-dd.is-current>.pz-dd-btn::after{content:"";position:absolute;left:11px;right:11px;bottom:3px;height:2px;border-radius:2px;background:var(--pz-accent)}
.pz-avbtn{padding:3px;height:auto;border-radius:50%}.pz-avbtn::after{display:none}
.pz-pn{position:absolute;top:calc(100% + 10px);left:0;min-width:310px;background:#fff;border:1px solid var(--pz-line);border-radius:14px;box-shadow:0 18px 44px -14px rgba(16,19,17,.28);padding:8px;opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .16s,transform .16s,visibility .16s}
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
.pz-sl{margin:10px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#8a8f8b}
.pz-sub{padding:0 0 2px 30px}.pz-it-s{padding-top:6px;padding-bottom:6px}.pz-it-s .pz-it-ic{width:28px;height:28px;border-radius:8px}
.pz-r2{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;font-size:13.5px;font-weight:600;color:#323733}
.pz-r2:hover{background:var(--pz-soft)}.pz-r2 svg{color:#8a8f8b;flex:none}.pz-r2 span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-r2 em{font-style:normal;font-size:11.5px;font-weight:600;color:#8a8f8b;flex:none}
.pz-pill{font-style:normal;flex:none;padding:3px 10px;border-radius:99px;background:var(--pz-soft);color:var(--pz-mute);font-size:11px;font-weight:700}
.pz-pill.is-pro{background:var(--pz-accent);color:#fff}
.pz-pill.is-plus,.pzsb-pill.is-plus{background:#f3e3d2;color:#7a4a1c}
.pz-bdg.plus{background:#f3e3d2;color:#7a4a1c}
.pz-pill.is-max,.pzsb-pill.is-max{background:#14161b;color:#f3d98b}
.pz-pill.is-max svg,.pzsb-pill.is-max svg{color:#d9b45a;vertical-align:-1px;margin-right:3px}
.pz-bdg.max{background:#14161b;color:#f3d98b}.pz-bdg.max svg{color:#d9b45a}
.pz-av{flex:none;border-radius:50%;object-fit:cover;background:var(--pz-tint);color:var(--pz-accent);display:grid;place-items:center;font:700 14px var(--pz-disp)}
.pz-actions{display:flex;align-items:center;gap:6px;margin-left:auto}
.pz-sep{width:1px;height:22px;background:var(--pz-line);margin:0 6px}
.pz-auth{display:flex;align-items:center;gap:6px}
.pz-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 17px;border:1px solid var(--pz-line);border-radius:10px;background:#fff;color:var(--pz-ink);font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s}
.pz-btn:hover{background:var(--pz-soft)}
.pz-btn-p{background:var(--pz-accent);border-color:var(--pz-accent);color:#fff!important}.pz-btn-p:hover{background:var(--pz-accent-d)}
.pz-btn-l{border-color:transparent;background:none}
@media(max-width:1023.98px){.pz-btn{height:40px;padding:0 14px}}
.pz-ic{width:42px;height:42px;flex:none;border:0;border-radius:10px;background:none;color:#323733;display:grid;place-items:center;cursor:pointer}.pz-ic:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pz-ic.is-on{background:var(--pz-tint);color:var(--pz-accent)}

/* search box + results */
.pz-filterbar{position:sticky;top:0;z-index:1;display:flex;gap:4px;flex-wrap:wrap;padding:5px 2px 8px;background:var(--pz-bg,#fff);border-bottom:1px solid var(--pz-line)}
.pz-filterbar button,.pz-result-copy{border:1px solid var(--pz-line);background:var(--pz-soft);color:var(--pz-ink);font:600 12px/1.3 var(--pz-font);border-radius:20px;padding:5px 8px;cursor:pointer}
.pz-filterbar button[aria-pressed=true]{background:var(--pz-accent);color:#fff;border-color:var(--pz-accent)}
.pz-result-person{display:flex;align-items:center;gap:3px}.pz-result-person .pz-ri{flex:1;min-width:0}.pz-result-copy{margin-right:4px;min-height:32px;border-radius:8px}
.pz-copy-note{font:500 12px var(--pz-font);padding:5px;color:var(--pz-mute)}.pz-copy-note:empty{display:none}

.pz-search{position:relative;flex:1 1 200px;min-width:0;max-width:440px;margin:0 auto}
@media(min-width:1024px) and (max-width:1240px){
.pz-bar{padding:0 12px;gap:6px}.pz-bar .pz-dd-btn{padding-inline:7px;gap:2px}.pz-bar .pz-logo{margin-right:2px}
.pz-bar .pz-logo img{max-width:115px;object-fit:contain}.pz-bar .pz-btn{padding-inline:10px}.pz-bar .pz-sep{margin-inline:2px}
.pz-bar .pz-actions,.pz-bar .pz-auth{gap:3px}.pz-bar .pz-search input{padding-left:30px;padding-right:3px}.pz-bar .pz-search .pz-si{left:7px}
.pz-bar .pz-search{min-width:52px}.pz-bar .pz-actions{flex:none}
}
.pz-search .pz-si{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--pz-mute);display:flex;pointer-events:none}
.pz-search input{width:100%;height:42px;padding:0 14px 0 40px;border:1px solid transparent;border-radius:11px;background:var(--pz-soft);color:var(--pz-ink);font-size:14px;outline:0;transition:background .15s,border-color .15s,box-shadow .15s}
.pz-search input::-webkit-search-cancel-button,.pz-sov-in input::-webkit-search-cancel-button{display:none}
.pz-search input::placeholder{color:#7b807c}
.pz-search input:focus{background:#fff;border-color:var(--pz-accent);box-shadow:0 0 0 3px rgba(11,122,76,.14)}
.pz-res.pz-float{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);width:min(640px,92vw);max-height:min(78vh,640px);overflow:auto;padding:6px 6px 8px;background:#fff;border:1px solid var(--pz-line);border-radius:14px;box-shadow:0 20px 50px -14px rgba(16,19,17,.32);display:none}
.pz-res.pz-float.is-open{display:block}
.pz-res,.pz-sov-body,.pz-dbody,.pz-nl,.pzsb-nav{scrollbar-width:none;-ms-overflow-style:none}
.pz-res::-webkit-scrollbar,.pz-sov-body::-webkit-scrollbar,.pz-dbody::-webkit-scrollbar,.pz-nl::-webkit-scrollbar,.pzsb-nav::-webkit-scrollbar{display:none;width:0;height:0}
.pz-rg{display:flex;align-items:center;gap:8px;margin:10px 10px 3px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--tc,#8a8f8b)}
.pz-ln{flex:1;height:1px;background:var(--pz-line)}.pz-rclr{border:0;background:none;color:var(--pz-mute);font:700 11px var(--pz-font);text-transform:none;letter-spacing:0;cursor:pointer;padding:2px 7px;border-radius:6px}.pz-rclr:hover{background:var(--pz-soft);color:var(--pz-ink)}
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
.pz-bdg.ver{width:19px;padding:0;justify-content:center;background:#dcf0e4;color:var(--pz-accent)}
.pz-ri.pz-act{margin-top:4px;border-top:1px solid var(--pz-line);border-radius:0 0 10px 10px}
.pz-rn{padding:22px 12px;text-align:center;font-size:13.5px;color:var(--pz-mute)}
.pz-rx{flex:none;width:28px;height:28px;margin-left:2px;border-radius:8px;display:grid;place-items:center;color:#8a8f8b;cursor:pointer}
.pz-rx:hover{background:#e6e8e6;color:var(--pz-ink)}
.ty-page,.ty-contest,.ty-team,.ty-photo{--tc:#14161a;--tb:#eeeeee}
.ty-user,.ty-cert,.ty-help{--tc:#1738a8;--tb:#e7ecfb}
.ty-here,.ty-set{--tc:#a8201a;--tb:#fbe9e8}
.pz-hit{animation:pzHit 5s ease;border-radius:4px}
@keyframes pzHit{0%{background:transparent}6%,72%{background:rgba(255,205,70,.7);box-shadow:0 0 0 4px rgba(255,205,70,.7)}100%{background:transparent;box-shadow:0 0 0 4px transparent}}

/* notifications */
.pz-bell{width:42px;height:42px;padding:0;justify-content:center;color:#323733;position:relative}
.pz-bell svg{opacity:1!important;transform:none!important}
.pz-badge{position:absolute;top:2px;right:0;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#d6382f;color:#fff;border:2px solid #fff;font:700 10px/16px var(--pz-font);text-align:center;box-sizing:content-box}
.pz-notif:not(.is-open) .pz-pn{display:none}.pz-notif .pz-pn{width:380px;min-width:0;padding:0;overflow:hidden}
.pz-nh{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px;font:700 16px var(--pz-disp)}
.pz-nh button{border:0;background:none;color:var(--pz-accent);font:700 12.5px/1.2 var(--pz-font);cursor:pointer;padding:5px 7px;border-radius:7px}.pz-nh button:hover{background:var(--pz-soft)}
.pz-nl{max-height:min(60vh,440px);overflow-y:auto;overscroll-behavior:contain;padding:0 8px 8px}
.pz-nf{display:block;padding:12px 16px;border-top:1px solid var(--pz-line);text-align:center;font-size:13px;font-weight:700;color:var(--pz-accent)}.pz-nf:hover{background:var(--pz-soft)}
.pz-ni{display:flex;gap:11px;align-items:flex-start;padding:10px;border-radius:10px}.pz-ni:hover{background:var(--pz-soft)}.pz-ni.is-new{background:var(--pz-tint)}
.pz-ni>span{min-width:0;flex:1}.pz-ni b{display:block;font-size:13.5px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}.pz-ni small{display:block;margin-top:2px;font-size:12px;color:var(--pz-mute)}
.pz-ni i{flex:none;width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--pz-accent)}
@media(max-width:1023.98px){.pz-notif .pz-pn{position:fixed;top:calc(var(--pz-h) + 6px);left:10px;right:10px;width:auto}}

/* layers */
.pz-scrim{position:fixed;inset:0;z-index:9000;background:rgba(12,14,12,.5);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.pz-scrim.is-on{opacity:1;visibility:visible;transition:opacity .25s,visibility 0s}
.pz-drawer{position:fixed;top:0;right:0;bottom:0;width:min(380px,90vw);z-index:9001;background:#fff;display:flex;flex-direction:column;box-shadow:-20px 0 50px rgba(12,14,12,.2);transform:translateX(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-drawer.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-dh{display:flex;align-items:center;gap:2px;height:var(--pz-h);padding:0 8px 0 16px;border-bottom:1px solid var(--pz-line);flex:none}.pz-dh img{height:24px;width:auto;margin-right:auto}
.pz-dbody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 8px}
.pz-du{display:flex;align-items:center;gap:13px;padding:13px;border-radius:14px;background:var(--pz-soft)}
.pz-du>span{min-width:0;flex:1}.pz-du b{display:block;font:700 17px/1.2 var(--pz-disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-du small{display:block;font-size:12.5px;color:var(--pz-mute)}
.pz-du-g{display:block}.pz-du-g b{margin-bottom:3px}
.pz-dq{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.pz-dsearch{display:flex;align-items:center;gap:10px;width:100%;height:46px;padding:0 14px;margin:0 0 6px;border:1px solid var(--pz-line);border-radius:11px;background:#fff;color:var(--pz-mute);font-size:14px;cursor:pointer;text-align:left}
.pz-pro{display:block;margin:8px 0;padding:12px 14px;border:1px solid #b8dcc8;border-radius:12px;background:var(--pz-tint)}
.pz-pro b{display:block;font-size:14px;color:var(--pz-accent)}.pz-pro span{display:block;margin-top:2px;font-size:12.5px;color:#454a46}
.pz-dl-h{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8a8f8b}
.pz-dl-h button{border:0;background:none;padding:2px 4px;border-radius:6px;color:var(--pz-accent);font:700 12px/1.2 var(--pz-font);letter-spacing:0;text-transform:none;cursor:pointer}
.pz-note{margin:4px 10px 8px;font-size:12.5px;color:var(--pz-mute)}
.pz-ag{border-bottom:1px solid var(--pz-line)}
.pz-ag summary{list-style:none;display:flex;align-items:center;justify-content:space-between;padding:14px 6px;font-size:14.5px;font-weight:700;cursor:pointer}
.pz-ag summary::-webkit-details-marker{display:none}
.pz-ag summary svg{transition:transform .2s;color:var(--pz-mute)}.pz-ag[open]>summary svg{transform:rotate(180deg)}.pz-ag[open]{padding-bottom:6px}
.pz-dl{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;border:0;border-radius:10px;background:none;font-size:14.5px;font-weight:500;color:#323733;cursor:pointer;text-align:left}
.pz-dl svg{color:var(--pz-mute);flex:none}.pz-dl:hover{background:var(--pz-soft)}.pz-dl.is-on{background:var(--pz-tint);color:var(--pz-accent);font-weight:700}.pz-dl.is-on svg{color:var(--pz-accent)}
.pz-df{flex:none;padding:12px 16px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--pz-line);font-size:12.5px;color:var(--pz-mute)}
.pz-dfa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.pz-df-r{display:flex;flex-wrap:wrap;gap:6px 14px}.pz-df-r a{font-weight:600}.pz-df-r a:hover{color:var(--pz-accent)}
.pz-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9001;max-height:90vh;overflow-y:auto;background:#fff;border-radius:22px 22px 0 0;padding:10px 16px calc(20px + env(safe-area-inset-bottom));transform:translateY(100%);visibility:hidden;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s .3s}
.pz-sheet.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.22,1,.36,1),visibility 0s}
.pz-grab{width:40px;height:4px;border-radius:4px;background:#d5d8d5;margin:4px auto 14px}
.pz-sheet h3{margin:0 0 14px;font:700 22px var(--pz-disp);letter-spacing:-.01em}
.pz-resume{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:12px;border:1px solid var(--pz-line);border-radius:12px}
.pz-resume>span:nth-child(2){flex:1;min-width:0}.pz-resume small{display:block;font-size:12px;color:var(--pz-mute)}.pz-resume b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pz-resume>svg{color:var(--pz-mute)}
.pz-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pz-tile{display:flex;align-items:center;gap:11px;padding:12px;border:1px solid var(--pz-line);border-radius:12px;font-size:14px;font-weight:700}
.pz-tile:active{background:var(--pz-soft)}.pz-tile.is-on{background:var(--pz-tint);border-color:#b8dcc8;color:var(--pz-accent)}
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
.pz-bi{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;background:none;color:#757a76;font:600 11px/1 var(--pz-font);cursor:pointer;border-radius:12px;-webkit-tap-highlight-color:transparent}
.pz-bic{display:grid;place-items:center;width:48px;height:28px;border-radius:99px;transition:background .15s,color .15s}
.pz-bi:active .pz-bic{background:var(--pz-soft)}
.pz-bi.is-on{color:var(--pz-accent);font-weight:700}.pz-bi.is-on .pz-bic{background:var(--pz-tint)}
.pz-bi-c{color:var(--pz-ink);font-weight:700}.pz-bi-c .pz-bic{width:52px;height:30px;background:var(--pz-accent);color:#fff}.pz-bi-c:active .pz-bic{background:var(--pz-accent-d)}
.pz-bav{box-shadow:0 0 0 1.5px var(--pz-line)}.pz-bi.is-on .pz-bav{box-shadow:0 0 0 2px var(--pz-accent)}
@media(max-width:767.98px){.pz-bnav{display:grid}body.pz-has-bnav{padding-bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom))}}

/* Cloud: the navbar is the normal site navbar. Cloud only fits its own app under it. */
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h));min-height:0}
html.pz-cloud .pzc-tabbar{display:none!important}
html.pz-cloud body.pz-has-bnav{padding-bottom:0}
@media(max-width:767.98px){
html.pz-cloud .pzc-app{height:calc(100dvh - var(--pz-h) - var(--pz-bn) - env(safe-area-inset-bottom))}
html.pz-cloud .pzc-toasts,html.pz-cloud .pzc-tray{bottom:calc(var(--pz-bn) + env(safe-area-inset-bottom) + 10px)}
}
@media(prefers-reduced-motion:reduce){.pz-drawer,.pz-sheet,.pz-sov,.pz-scrim,.pz-pn,.pz-bnav,.pzsb{transition:none!important}}

/* ═════ sidebar ═════ */
.pzsb-tab{display:flex;align-items:center;gap:7px}
html{--pzsb-w:0px;--pzai-w:0px;--pzsb-vw:calc(100vw - var(--pzsb-w) - var(--pzai-w))}
html.pzsb-open{--pzsb-w:268px}
html.pzsb-rail{--pzsb-w:64px}
html.pzsb-open body,html.pzsb-rail body{padding-left:var(--pzsb-w);overflow-x:clip}.pzsb{position:fixed;left:0;top:var(--pz-h);bottom:0;width:268px;z-index:90;display:flex;background:#ffffff;border-right:1px solid var(--pz-line);font-size:14px;transform:translateX(-100%);transition:transform .26s cubic-bezier(.22,1,.36,1),width .22s ease}
.pzsb.is-show{transform:none}.pzsb.is-rail{width:64px}
.pzsb-panel{flex:1;min-width:0;display:flex;flex-direction:column}
.pzsb.is-rail .pzsb-panel{display:none}.pzsb:not(.is-rail) .pzsb-rail{display:none}
.pzsb-rail{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 0;overflow-y:auto;scrollbar-width:none}
.pzsb-rail::-webkit-scrollbar{display:none}
.pzsb-rb{position:relative;width:42px;height:42px;border:0;border-radius:11px;background:none;color:#555a56;display:grid;place-items:center;cursor:pointer;transition:background .15s,color .15s}
.pzsb-rb:hover{background:var(--pz-soft);color:var(--pz-ink)}.pzsb-rb.is-active{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-rb::after{content:attr(data-tip);position:absolute;left:52px;top:50%;transform:translateY(-50%);background:var(--pz-ink);color:#fff;font:600 12px var(--pz-font);padding:5px 9px;border-radius:7px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s}
.pzsb-rb:hover::after{opacity:1}
.pzsb-rail .pzsb-fold{margin-top:auto}
.pzsb-head{padding:14px 14px 8px}
.pzsb-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px}
.pzsb-hi{display:flex;flex-direction:column;min-width:0}.pzsb-hi span{font-size:12px;color:var(--pz-mute);font-weight:600}.pzsb-hi b{font:700 20px/1.2 var(--pz-disp);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-fold{flex:none;width:30px;height:30px;border:1px solid var(--pz-line);border-radius:9px;background:#fff;color:#555a56;display:grid;place-items:center;cursor:pointer}.pzsb-fold:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-find{width:100%;height:38px;border:1px solid var(--pz-line);border-radius:10px;background:var(--pz-soft);padding:0 12px;font:600 13px var(--pz-font);color:var(--pz-ink);outline:0;appearance:none;transition:border-color .15s,background .15s,box-shadow .15s}
.pzsb-find:focus{background:#fff;border-color:var(--pz-accent);box-shadow:0 0 0 3px rgba(11,122,76,.12)}.pzsb-find::placeholder{color:#7b807c;font-weight:500}.pzsb-find::-webkit-search-cancel-button{display:none}
.pzsb-nav{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:2px 10px 14px}
.pzsb-lbl{display:flex;align-items:center;justify-content:space-between;margin:14px 8px 6px;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#8a8f8b}
.pzsb-clr{border:0;background:none;color:#8a8f8b;font:700 10.5px/1 var(--pz-font);text-transform:none;letter-spacing:.02em;cursor:pointer;padding:2px 4px;border-radius:5px}.pzsb-clr:hover{color:var(--pz-accent);background:var(--pz-tint)}
.pzsb-row{position:relative}
.pzsb-top1,.pzsb-gh{display:flex;align-items:center;gap:10px;width:100%;padding:8px 9px;border:0;border-radius:10px;background:none;color:var(--pz-ink);font:700 13.5px/1.2 var(--pz-font);cursor:pointer;text-align:left;transition:background .15s}
.pzsb-gi0{width:28px;height:28px;flex:none;border-radius:8px;background:var(--pz-soft);color:#555a56;display:grid;place-items:center;transition:background .15s,color .15s}
.pzsb-gh span.t{flex:1}.pzsb-n{padding:1px 7px;border-radius:99px;background:#f0f1f0;color:#7b807c;font-size:11px;font-weight:700}
.pzsb-top1:hover,.pzsb-gh:hover{background:var(--pz-soft)}
.pzsb-top1.is-active{background:var(--pz-tint);color:var(--pz-accent)}.pzsb-top1.is-active .pzsb-gi0,.pzsb-g.is-open>.pzsb-gh .pzsb-gi0{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-g:not(.is-open)>.pzsb-gh{color:#454a46}
.pzsb-caret{width:7px;height:7px;border-right:1.8px solid #8a8f8b;border-bottom:1.8px solid #8a8f8b;transform:rotate(-45deg);transition:transform .2s;margin:0 3px;flex:none}.pzsb-g.is-open .pzsb-caret{transform:rotate(45deg)}
.pzsb-gc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .26s cubic-bezier(.22,1,.36,1)}.pzsb-g.is-open>.pzsb-gc{grid-template-rows:1fr}.pzsb-gi{overflow:hidden;min-height:0;padding:1px 0 4px 8px}
.pzsb-l{display:flex;align-items:center;gap:7px;position:relative;margin:1px 0;padding:7px 42px 7px 28px;border-radius:9px;color:#454a46;font:600 13.5px/1.3 var(--pz-font);transition:background .15s,color .15s}
.pzsb-l:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-l.is-active{background:var(--pz-tint);color:var(--pz-accent);font-weight:800}
.pzsb-l.is-active::before{content:"";position:absolute;left:11px;top:9px;bottom:9px;width:3px;border-radius:3px;background:var(--pz-accent)}
.pzsb-l.is-pinned{padding-left:12px}
.pzsb-sub{margin:2px 0 8px 30px;padding-left:11px;border-left:2px solid #e4e6e4}
.pzsb-s{display:block;padding:5px 9px;border-radius:7px;color:#666b67;font:600 12.5px/1.35 var(--pz-font);transition:background .15s,color .15s}
.pzsb-s:hover{color:var(--pz-ink);background:var(--pz-soft)}.pzsb-s.is-on{color:var(--pz-accent);font-weight:800;background:var(--pz-tint)}
.pzsb-r{display:flex;flex-direction:column;gap:1px;padding:7px 10px;margin:1px 0;border-radius:9px}.pzsb-r:hover{background:var(--pz-soft)}
.pzsb-rt{font:700 13px/1.3 var(--pz-font);color:#262a27;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pzsb-rp{font:600 11.5px/1.2 var(--pz-font);color:#8a8f8b}
.pzsb-none{margin:16px 10px;color:#7b807c;font-size:13px;line-height:1.5}
.pzsb-foot{flex:none;padding:8px 12px 12px;border-top:1px solid var(--pz-line);background:#fff}
.pzsb-up{display:block;margin:2px 0 8px;padding:11px 13px;border-radius:12px;color:#0c3d27;background:var(--pz-tint);border:1px solid #b8dcc8;transition:transform .15s}
.pzsb-up:hover{transform:translateY(-1px)}.pzsb-up b{display:block;font-size:13.5px;font-weight:800}.pzsb-up span{display:block;margin-top:1px;font-size:12px;font-weight:600;opacity:.8}.pzsb-up i{display:inline-block;margin-top:6px;font-style:normal;font-size:11.5px;font-weight:800;text-decoration:underline!important;text-underline-offset:2px}
.pzsb-tools{display:flex;gap:6px;margin:0 0 8px}.pzsb-tools button,.pzsb-tools a{flex:1;display:flex;align-items:center;justify-content:center;white-space:nowrap;padding:0 4px;height:30px;border:1px solid var(--pz-line);border-radius:8px;background:#fff;color:#555a56;font:700 11.5px/1 var(--pz-font);cursor:pointer}.pzsb-tools button:hover,.pzsb-tools a:hover{background:var(--pz-soft);color:var(--pz-ink)}
.pzsb-card{padding:8px;border-radius:13px;background:var(--pz-soft);border:1px solid #e4e6e4}
.pzsb-me{display:flex;align-items:center;gap:10px;padding:2px;border-radius:10px}
.pzsb-av{flex:none;width:42px;height:42px;border-radius:50%;object-fit:cover;background:var(--pz-tint);box-shadow:0 0 0 2px #fff,0 0 0 3.5px #b8dcc8}.pzsb-av-i{display:grid;place-items:center;color:var(--pz-accent);font:700 17px var(--pz-disp)}
.pzsb-who{min-width:0;display:flex;flex-direction:column;gap:5px}.pzsb-who b{font-size:13.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pzsb-pills{display:flex;gap:4px;flex-wrap:wrap}.pzsb-pill{padding:2px 8px;border-radius:99px;background:#e6e8e6;color:#555a56;font-size:10.5px;font-weight:800;line-height:1.45}
.pzsb-pill.is-pro{background:var(--pz-accent);color:#fff}.pzsb-pill.is-role{background:#fff;color:#14161b;box-shadow:inset 0 0 0 1.5px #14161b}.pzsb-pill.is-ver{background:#dcf0e4;color:var(--pz-accent)}.pzsb-pill.is-team{background:#14161b;color:#fff}
.pzsb-ua{display:flex;gap:4px;margin:6px 0 0}.pzsb-ua a,.pzsb-ua button{flex:1;text-align:center;padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #e4e6e4;color:#555a56;font:700 12px/1.3 var(--pz-font);cursor:pointer}.pzsb-ua a:hover,.pzsb-ua button:hover{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-mm-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(20,24,22,.35);display:flex;align-items:flex-end;justify-content:flex-start;padding:0 0 70px 14px}
.pzsb-mm{background:#fff;border:1px solid #e4e6e4;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.18);width:min(300px,calc(100vw - 28px));padding:8px;font-family:var(--pz-font)}
.pzsb-mm h3{margin:6px 8px 6px;font:700 12px/1.2 var(--pz-font);color:var(--pz-mute);text-transform:none}
.pzsb-mm a,.pzsb-mm button{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:9px 10px;border:0;border-radius:10px;background:none;color:var(--pz-ink);font:700 13.5px/1.2 var(--pz-font);text-align:left;text-decoration:none;cursor:pointer}
.pzsb-mm a:hover,.pzsb-mm button:hover{background:var(--pz-soft)}.pzsb-mm small{display:block;font-weight:500;font-size:11.5px;color:var(--pz-mute);margin-top:2px}
.pzsb-mm hr{border:0;border-top:1px solid #eceeec;margin:6px 4px}
.pzsb-guest{display:grid;gap:8px}
.pzsb-tab{position:fixed;left:0;top:calc(var(--pz-h) + 14px);z-index:89;height:36px;padding:0 13px 0 12px;border:1px solid var(--pz-line);border-left:0;border-radius:0 10px 10px 0;background:#fff;color:var(--pz-ink);font:800 12.5px/1 var(--pz-font);cursor:pointer;box-shadow:0 4px 14px rgba(16,19,17,.1)}.pzsb-tab:hover{background:var(--pz-soft)}
.pzsb-scrim{position:fixed;inset:var(--pz-h) 0 0 0;z-index:88;background:rgba(12,14,12,.26)}
.pzsb :focus-visible,.pzsb-tab:focus-visible{outline:2px solid var(--pz-accent);outline-offset:1px}
@media(max-width:1023.98px){.pzsb:not(.is-rail){box-shadow:8px 0 30px rgba(12,14,12,.16)}html.pzsb-open body,html.pzsb-rail body{padding-left:0}}
@media(max-width:767.98px){.pzsb,.pzsb-tab,.pzsb-scrim{display:none!important}html.pzsb-open body,html.pzsb-rail body{padding-left:0!important}}
@media print{.pzsb,.pzsb-tab{display:none!important}html.pzsb-open body,html.pzsb-rail body{padding-left:0!important}}

/* Menu button + opening effect */
html.pzsb-anim body{transition:padding-left .34s cubic-bezier(.22,1,.36,1)}
.pzsb-tab{display:flex;align-items:center;gap:7px;transition:transform .3s cubic-bezier(.22,1,.36,1),opacity .2s,visibility 0s}
.pzsb-tab:hover{transform:translateX(3px)}
.pzsb-tab:active{transform:scale(.96)}
.pzsb-tab.is-gone{transform:translateX(-110%);opacity:0;visibility:hidden;pointer-events:none;transition:transform .3s cubic-bezier(.22,1,.36,1),opacity .2s,visibility 0s .3s}
.pzsb.is-opening{will-change:transform}
.pzsb.is-opening::before{content:"";position:absolute;left:0;top:0;right:0;height:2px;z-index:7;background:linear-gradient(90deg,var(--pz-accent),#3dffa6 60%,transparent);transform-origin:left;animation:pzSbBar .8s cubic-bezier(.22,1,.36,1) both;pointer-events:none}
.pzsb.is-opening::after{content:"";position:absolute;inset:0;z-index:6;background:linear-gradient(105deg,transparent 35%,rgba(11,122,76,.10) 50%,transparent 65%);transform:translateX(-100%);animation:pzSbSweep .9s .12s cubic-bezier(.4,0,.2,1) forwards;pointer-events:none}
.pzsb.is-opening .pzsb-head,.pzsb.is-opening .pzsb-foot{animation:pzSbIn .45s both cubic-bezier(.22,1,.36,1)}
.pzsb.is-opening .pzsb-nav>*{animation:pzSbIn .5s both cubic-bezier(.22,1,.36,1)}
.pzsb.is-opening .pzsb-nav>:nth-child(1){animation-delay:.10s}.pzsb.is-opening .pzsb-nav>:nth-child(2){animation-delay:.14s}.pzsb.is-opening .pzsb-nav>:nth-child(3){animation-delay:.18s}.pzsb.is-opening .pzsb-nav>:nth-child(4){animation-delay:.22s}.pzsb.is-opening .pzsb-nav>:nth-child(5){animation-delay:.26s}.pzsb.is-opening .pzsb-nav>:nth-child(6){animation-delay:.30s}.pzsb.is-opening .pzsb-nav>:nth-child(7){animation-delay:.34s}.pzsb.is-opening .pzsb-nav>:nth-child(8){animation-delay:.38s}.pzsb.is-opening .pzsb-nav>:nth-child(9){animation-delay:.42s}.pzsb.is-opening .pzsb-nav>:nth-child(n+10){animation-delay:.46s}
@keyframes pzSbIn{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
@keyframes pzSbBar{0%{transform:scaleX(0);opacity:1}70%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
@keyframes pzSbSweep{to{transform:translateX(100%)}}
@media(prefers-reduced-motion:reduce){.pzsb.is-opening::before,.pzsb.is-opening::after{display:none}.pzsb.is-opening .pzsb-head,.pzsb.is-opening .pzsb-foot,.pzsb.is-opening .pzsb-nav>*{animation:none}html.pzsb-anim body,.pzsb-tab{transition:none}}
/* Pricing button (logged-out) */
.pz-pricing{height:40px;padding:0 14px 0 12px;gap:7px;border:1px solid #b8dcc8;background:var(--pz-tint);color:var(--pz-accent-d);font-weight:700}
.pz-pricing:hover,.pz-dd.is-open>.pz-pricing{background:#d3eadd;color:var(--pz-accent-d)}
.pz-pricing::after{display:none!important}
.pz-pricing>svg:first-child{opacity:1;color:var(--pz-accent)}
.pz-dd.is-open>.pz-pricing>svg:first-child{transform:none}
/* drawer groups with icons */
.pz-ag summary{gap:12px}.pz-ag summary>span{flex:1}.pz-ag summary>svg:first-child{color:var(--pz-accent)}.pz-ag[open]>summary svg:first-child{transform:none}
.pz-ag .tr{padding:0 0 6px 8px}.pz-drawer .tr-a{padding:10px 8px;font-size:14.5px}
/* trees with connector lines */
.tr{position:relative}.tr-sub{margin-left:9px}
.tr-i{position:relative;padding-left:15px}
.tr-i::before{content:"";position:absolute;left:0;top:0;bottom:0;border-left:1.5px solid #d9dcd9}
.tr-i:last-child::before{bottom:auto;height:18px}
.tr-i::after{content:"";position:absolute;left:0;top:18px;width:11px;border-top:1.5px solid #d9dcd9;transition:border-color .2s,width .2s}
.tr-i:hover>.tr-r>.tr-a::before{opacity:1}
.tr-i:has(>.tr-r>.is-active)::after{border-color:var(--pz-accent);width:13px}
.tr-r{position:relative;display:flex;align-items:center;min-height:36px}
.tr-a{flex:1;min-width:0;padding:7px 9px;border-radius:9px;color:#454a46;font:600 13.5px/1.3 var(--pz-font);transition:background .15s,color .15s,transform .15s}
.tr-a:hover{background:var(--pz-soft);color:var(--pz-ink);transform:translateX(2px)}
.tr-a.is-active{background:var(--pz-tint);color:var(--pz-accent);font-weight:800}
.tr-t{flex:none;width:28px;height:28px;border:0;background:none;border-radius:8px;cursor:pointer;display:grid;place-items:center}.tr-t:hover{background:var(--pz-soft)}
.tr-t i{width:6px;height:6px;border-right:1.8px solid #8a8f8b;border-bottom:1.8px solid #8a8f8b;transform:rotate(-45deg);transition:transform .22s}
.tr-i.is-open>.tr-r>.tr-t i{transform:rotate(45deg)}
.tr-c{display:grid;grid-template-rows:0fr;transition:grid-template-rows .24s cubic-bezier(.22,1,.36,1)}.tr-c>.tr{overflow:hidden;min-height:0}
.tr-i.is-open>.tr-c{grid-template-rows:1fr}
.tr-sep{margin:10px 0 2px 2px;font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8a8f8b}
.tr-pin{flex:none;opacity:0;border:0;border-radius:6px;background:#eceeec;color:#454a46;font:700 10.5px/1 var(--pz-font);padding:4px 7px;margin-left:2px;cursor:pointer;transition:opacity .15s}
.tr-r:hover .tr-pin,.tr-pin:focus-visible,.tr-pin.is-on{opacity:1}.tr-pin:hover{background:var(--pz-tint);color:var(--pz-accent)}.tr-pin.is-on{background:#fff0c9;color:#7a5300}
.pzsb-row{position:relative}.pzsb-row .tr-pin{position:absolute;right:6px;top:50%;transform:translateY(-50%)}.pzsb-row:hover .tr-pin{opacity:1}
.pzsb-gi{padding:1px 0 4px 6px}.pzsb-sub{margin:2px 0 6px 6px;padding-left:11px;border-left:2px solid #e4e6e4}
/* collapsed rail: hover flyout */
.pzsb-rb[data-rail]::after{display:none}.pzsb-rb.is-fly{background:var(--pz-tint);color:var(--pz-accent)}
.pzsb-fly{position:absolute;left:calc(100% + 4px);top:0;width:262px;max-height:calc(100vh - var(--pz-h) - 16px);overflow-y:auto;scrollbar-width:none;background:#fff;border:1px solid var(--pz-line);border-radius:14px;box-shadow:0 18px 40px -14px rgba(16,19,17,.32);padding:10px 10px 8px;opacity:0;visibility:hidden;transform:translateX(-8px) scale(.98);transform-origin:left top;transition:opacity .16s,transform .18s,visibility 0s .18s;z-index:5}
.pzsb-fly::-webkit-scrollbar{display:none}
.pzsb-fly::before{content:"";position:absolute;left:-8px;top:0;bottom:0;width:8px}
.pzsb-fly.is-on{opacity:1;visibility:visible;transform:none;transition:opacity .16s,transform .18s,visibility 0s}
.pzsb:not(.is-rail) .pzsb-fly{display:none}
.pzsb-fh{padding:4px 8px 8px;font:700 16px var(--pz-disp);letter-spacing:-.01em}
/* premium touches (cheap: transforms, opacity, small shadows only) */
.pz-search.is-typing input,.pz-sov-in.is-typing input{border-color:#19c37d;background:#fff;animation:pzNeon 2.2s ease-in-out infinite}
@property --pzA{syntax:'<angle>';initial-value:0deg;inherits:false}
@keyframes pzSpin{to{--pzA:360deg}}
.pz-search::before,.pz-sov-in::before{content:"";position:absolute;inset:-3px;border-radius:14px;background:conic-gradient(from var(--pzA),#19c37d,#3dffa6,#22d3ee,#a3ff6b,#19c37d);filter:blur(8px);opacity:0;transition:opacity .3s,filter .12s;pointer-events:none}
.pz-search.is-typing::before,.pz-sov-in.is-typing::before{opacity:.75;animation:pzSpin 3.2s linear infinite}
.pz-search.pz-key::before,.pz-sov-in.pz-key::before{opacity:1;filter:blur(5px)}
.pz-search input,.pz-sov-in input{position:relative;z-index:1}.pz-search .pz-si,.pz-sov-in>svg{z-index:2}
.pz-search:focus-within .pz-si{color:var(--pz-accent)}.pz-si{transition:color .2s}
.pz-logo img{transition:transform .25s}.pz-logo:hover img{transform:scale(1.03)}
.pz-btn-p{box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 6px 14px -8px rgba(11,122,76,.7)}.pz-btn-p:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 20px -10px rgba(11,122,76,.8)}
.pz-av{transition:box-shadow .2s}.pz-avbtn:hover .pz-av{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--pz-accent)}
.pz-it{transition:background .15s,transform .15s}.pz-it:hover{transform:translateX(2px)}.pz-it-ic{transition:background .2s,color .2s,transform .2s}.pz-it:hover .pz-it-ic{background:var(--pz-accent);color:#fff;transform:scale(1.06)}
.pz-ri{transition:background .12s,transform .12s}.pz-ri:hover,.pz-ri.is-act{transform:translateX(3px)}.pz-ri-ic{transition:transform .15s}.pz-ri:hover .pz-ri-ic{transform:scale(1.08)}
.pz-ri::after{content:"";flex:none;width:6px;height:6px;margin-left:-4px;border-top:1.8px solid var(--tc);border-right:1.8px solid var(--tc);transform:rotate(45deg) translate(-4px,4px);opacity:0;transition:opacity .15s,transform .15s}.pz-ri:hover::after,.pz-ri.is-act::after{opacity:.8;transform:rotate(45deg)}
.pzsb-rb{transition:background .15s,color .15s,transform .15s}.pzsb-rb:hover{transform:scale(1.08)}
.pzsb-rb.is-active::before{content:"";position:absolute;left:-11px;top:10px;bottom:10px;width:3px;border-radius:3px;background:var(--pz-accent)}
.pzsb-gi0{transition:background .2s,color .2s,transform .2s}.pzsb-gh:hover .pzsb-gi0{transform:scale(1.08) rotate(-4deg)}
.tr-i.is-open>.tr-c .tr-i::before{transform-origin:top;animation:pzGrow .38s both cubic-bezier(.22,1,.36,1)}.tr-i.is-open>.tr-c .tr-i::after{transform-origin:left;animation:pzTick .3s .08s both}
.pz-tile{transition:transform .15s,border-color .15s}.pz-tile:active{transform:scale(.97)}
@media(prefers-reduced-motion:reduce){.pz-search::before,.pz-sov-in::before,.pz-search input,.pz-sov-in input,.tr-i::before,.tr-i::after,.pz-ri,.pz-it{animation:none!important;transition:none!important}}
/* motion */
@keyframes pzUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pzPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
@keyframes pzPopC{from{opacity:0;transform:translateX(-50%) translateY(-6px) scale(.97)}to{opacity:1;transform:translateX(-50%)}}
@keyframes pzGrow{from{transform:scaleY(0)}to{transform:none}}@keyframes pzTick{from{transform:scaleX(0)}to{transform:none}}
@keyframes pzNeon{0%,100%{box-shadow:0 0 0 1px #19c37d,0 0 10px rgba(25,195,125,.5),0 0 24px rgba(25,195,125,.22)}50%{box-shadow:0 0 0 1px #3dffa6,0 0 16px rgba(61,255,166,.7),0 0 36px rgba(25,195,125,.34)}}
.pz-drawer.is-on .pz-dbody>*{animation:pzUp .38s both cubic-bezier(.22,1,.36,1)}
.pz-drawer.is-on .pz-dbody>:nth-child(1){animation-delay:.04s}.pz-drawer.is-on .pz-dbody>:nth-child(2){animation-delay:.08s}.pz-drawer.is-on .pz-dbody>:nth-child(3){animation-delay:.12s}.pz-drawer.is-on .pz-dbody>:nth-child(4){animation-delay:.16s}.pz-drawer.is-on .pz-dbody>:nth-child(n+5){animation-delay:.2s}
.pz-sheet.is-on .pz-tile{animation:pzPop .3s both cubic-bezier(.22,1,.36,1)}
.pz-sheet.is-on .pz-tile:nth-child(2){animation-delay:.04s}.pz-sheet.is-on .pz-tile:nth-child(3){animation-delay:.08s}.pz-sheet.is-on .pz-tile:nth-child(4){animation-delay:.12s}.pz-sheet.is-on .pz-tile:nth-child(n+5){animation-delay:.16s}
.pz-res.pz-float.is-open{animation:pzPopC .18s both cubic-bezier(.22,1,.36,1)}
.pz-dd.is-open>.pz-pn .pz-it{animation:pzUp .24s both}.pz-dd.is-open>.pz-pn .pz-it:nth-child(2){animation-delay:.03s}.pz-dd.is-open>.pz-pn .pz-it:nth-child(3){animation-delay:.06s}.pz-dd.is-open>.pz-pn .pz-it:nth-child(n+4){animation-delay:.09s}
.pz-bi.is-on .pz-bic{animation:pzPop .32s cubic-bezier(.34,1.56,.64,1)}
.pz-bi:active .pz-bic,.pz-btn:active{transform:scale(.95)}.pz-btn{transition:background .15s,border-color .15s,transform .12s}
@media(prefers-reduced-motion:reduce){.pz-drawer *,.pz-sheet *,.pz-pn *,.pz-res,.pz-bi *,.pzsb *,.tr-c{animation:none!important;transition:none!important}}

`;

  /* ═══════════════════════════ START ═══════════════════════════ */
  const start = () => {
    const isCloudApp = !!document.getElementById('pzcApp');
    if (isCloudApp) document.documentElement.classList.add('pz-cloud');
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      ['manrope', 'bricolage-grotesque'].forEach(function (n) {
        const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://cdn.photozonegraphy.com/css/fonts/' + n + '.css';
        document.head.appendChild(f);
      });
    }
    const pre = document.createElement('link'); pre.rel = 'preload'; pre.as = 'image'; pre.href = LOGO; document.head.appendChild(pre);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    /* Page protection: the bar looks the same on every page, whatever the page's own CSS does.
       1) every rule of the bar gets a higher weight than any normal page rule, 2) everything the bar does not style itself falls back to the
       browser default (all:revert) instead of taking the page's look. Switch off for testing: localStorage.pzNavIso = '0'. */
    try {
      let off = false; try { off = localStorage.getItem('pzNavIso') === '0'; } catch (e) { }
      if (!off && st.sheet) {
        const B = ':not(#pz-i1):not(#pz-i2)';
        const cut = (t) => { const o = []; let d = 0, q = '', cur = ''; for (const ch of t) { if (q) { cur += ch; if (ch === q) q = ''; continue; } if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; } if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && d === 0) { o.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) o.push(cur); return o; };
        const lift = (rules) => {
          for (const r of rules) {
            if (r.type === 1) {
              const sel = cut(r.selectorText).map((x) => { x = x.trim(); return /^(:root|html|body)(?![\w-])/i.test(x) ? x : 'html' + B + ' ' + x; }).join(',');
              try { r.selectorText = sel; } catch (e) { }
            } else if ((r.type === 4 || r.type === 12) && r.cssRules) lift(r.cssRules);
          }
        };
        lift(st.sheet.cssRules);
        const ROOTS = ['.pz-header', '.pz-bnav', '.pz-drawer', '.pz-sheet', '.pz-sov', '.pz-scrim', '.pzsb', '.pzsb-tab', '.pzsb-mm-bg'];
        const EX = '.pz-nl,.pz-res,[class*="sx-"],[class*="pzn-"],svg,svg *,img,picture,canvas,video,iframe,[width],[height],[fill],[stroke]';      // lists drawn by other scripts keep their own styles; pictures and icons take their size and colours from their own attributes, which all:revert would wipe
        const IN = ROOTS.map((r) => r + ',' + r + ' *').join(',');
        const G = 'html' + B + ' :where(' + IN + '):where(:not(' + EX + '):not(:is(' + EX + ') *))';
        try { st.sheet.insertRule(G + '{all:revert}', 0); } catch (e) { }
        try { st.sheet.insertRule('html' + B + ' :where(' + ROOTS.join(',') + ') :where(img,svg,picture,canvas,video){max-width:none;max-height:none;margin:0;float:none;box-shadow:none;filter:none;transform:none;border-radius:0}', 1); } catch (e) { }
        try { st.sheet.insertRule(G.replace(/\)$/, ')::before') + '{all:revert}', 2); } catch (e) { }
        try { st.sheet.insertRule(G.replace(/\)$/, ')::after') + '{all:revert}', 3); } catch (e) { }
      }
    } catch (e) { }
    try { const s = JSON.parse(sessionStorage.getItem('pzg_ai_state')); if (s && s.open && window.innerWidth >= 1024) document.documentElement.classList.add('pz-ai-open'); } catch (e) { }

    /* ---------- state: who is looking (one request shared by the bar and the sidebar) ---------- */
    const U = { user: null, ready: false };
    const cached = sess.get(K.user);
    if (cached && cached.loggedIn) { U.user = cached; U.ready = true; }
    const isIn = () => !!(U.user && U.user.loggedIn);
    const profileHref = () => '/@' + encodeURIComponent((U.user && U.user.username) || '');
    const GR = { navbar: '', sidebar: '' };   // greetings chosen in the admin panel (Greetings tab); the local list below is the fallback
    const hiLocal = () => { const h = new Date().getHours(), pool = HI[h < 5 ? 'night' : h < 12 ? 'dawn' : h < 17 ? 'day' : h < 21 ? 'eve' : 'night']; let n = sess.get('pzg_hi'); if (typeof n !== 'number') { n = Math.floor(Math.random() * 97); sess.set('pzg_hi', n); } return pool[n % pool.length]; };
    const hi = (s) => (s && GR[s]) || hiLocal();
    const first = () => String((U.user && (U.user.fullName || U.user.username)) || '').trim().split(/\s+/)[0];
    const tierOf = () => { const t = U.user && U.user.tier; return (t === 'max' || t === 'pro' || t === 'plus') ? t : ((U.user && U.user.plan === 'pro') ? 'pro' : 'free'); };   // free | plus | pro | max
    const ROLE_NAME = { admin: 'Admin', moderator: 'Moderator', scurator: 'Senior curator', curator: 'Curator', jcurator: 'Junior curator', acurator: 'Assistant curator', juror: 'Juror' };
    /* sidebar badges, always in this order: Max, Pro, Plus, Verified, Free, then the staff role (only for staff accounts) */
    const sbPills = (u) => {
      const t = tierOf(), rn = (u && u.roleTitle) || ROLE_NAME[u && u.role];
      return (t === 'max' ? '<span class="pzsb-pill is-max">' + ic('crown', 11) + 'Max</span>' : '') + (t === 'pro' ? '<span class="pzsb-pill is-pro">Pro</span>' : '') + (t === 'plus' ? '<span class="pzsb-pill is-plus">Plus</span>' : '') +
        (u && u.verified ? '<span class="pzsb-pill is-ver">Verified</span>' : '') + (t === 'free' ? '<span class="pzsb-pill">Free</span>' : '') +
        (rn ? '<span class="pzsb-pill is-role" title="Staff role">' + rn + '</span>' : '');
    };
    const tierPill = (tag, cls) => { const t = tierOf(); return '<' + tag + ' class="' + cls + (t === 'max' ? ' is-max' : (t === 'pro' ? ' is-pro' : (t === 'plus' ? ' is-plus' : ''))) + '">' + (t === 'max' ? ic('crown', 11) + 'Max' : (t === 'pro' ? 'Pro' : (t === 'plus' ? 'Plus' : 'Free'))) + '</' + tag + '>'; };
    const accountLinks = () => [
      { l: 'My Profile', h: profileHref(), ic: 'user', d: 'Your public page', k: 'account' },
      { l: 'Analytics', h: '/user/analytics', ic: 'chart', d: 'Views, likes and reach', k: 'stats insights views followers' },
      { l: 'Clients', h: '/clients/', ic: 'mail', d: 'Requests, bookings and replies', k: 'inbox messages hire booking contact mailbox email clients leads pipeline', n: (U.user && U.user.clientsUnread) || 0 },
      { l: 'My activity', h: ST + 'activity', ic: 'activity', k: 'activity likes history' },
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
    const ntUi = () => NT.ui || (NT.ui = loadScript('https://cdn.photozonegraphy.com/js/notif-ui.js', () => window.PZGNotifUI).then(() => PZGNotifUI.ready).then(() => window.PZGNotifUI).catch(error => { NT.ui = null; throw error; }));
    const ntBadge = () => NT.count > 0 ? '<span class="pz-badge">' + (NT.count > 99 ? '99+' : NT.count) + '</span>' : '';
    const ntHtml = () => NT.loaded && window.PZGNotifUI ? PZGNotifUI.listHtml(NT.list) : '<div class="pz-rn">Loading\u2026</div>';
    const ntPaint = (refresh = false) => {
      const l = authEl.querySelector('.pz-nl'); if (refresh && l) { l.innerHTML = ntHtml(); window.PZGNotifUI?.watchList(l, !!l.closest('.is-open')); }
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
        .then(([, d]) => { if (d && d.success) { NT.list = d.items; NT.count = +d.count || 0; NT.loaded = true; NT.t = Date.now(); ntPaint(true); } })
        .catch(() => { }).then(() => { NT.busy = false; });
    };
    document.addEventListener('pzn:seen', e => { const ids = new Set(e.detail.flatMap(id => id.split(','))); NT.list.forEach(n => { if (n.id && n.id.split(',').every(id => ids.has(id))) n.read = true; }); NT.t = 0; });
    document.addEventListener('pzn:deleted', () => { NT.loaded = false; NT.list = []; NT.t = 0; ntPaint(true); });
    setInterval(() => { if (!document.hidden) ntCount(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ntCount(); });
    document.addEventListener('pzn:count', (e) => { NT.count = +e.detail || 0; ntPaint(); });

    /* ---------- build the bar ---------- */
    const subHtml = (l) => l.ch
      ? '<div class="pz-sub">' + l.ch.map(c =>
        '<a class="pz-it pz-it-s' + (isCur(c.h) ? ' is-on' : '') + '" href="' + esc(c.h) + '">' +
        '<span class="pz-it-ic">' + ic(c.ic, 15) + '</span>' +
        '<span><b>' + esc(c.l) + '</b></span>' +
        '</a>'
      ).join('') + '</div>'
      : '';

    const itemHtml = (l) =>
      (l.sep ? '<div class="pz-sl">' + esc(l.sep) + '</div>' : '') +
      '<a class="pz-it' + (isCur(l.h) ? ' is-on' : '') + '" href="' + esc(l.h) + '">' +
      '<span class="pz-it-ic">' + ic(l.ic, 18) + '</span>' +
      '<span><b>' + esc(l.l) + (l.n ? ' <i class="pz-pill is-pro">' + l.n + '</i>' : '') + '</b>' + (l.d ? '<small>' + esc(l.d) + '</small>' : '') + '</span>' +
      '</a>' + subHtml(l);
    // The mobile drawer, sidebar and site search also consume this group's flat links.
    const toolsDropdown = g => {
      const [directory,...tools]=g.links;
      const groups=[...new Set(tools.map(t=>t.group))];
      const columns=groups.map(group=>'<div><b>'+esc(group)+'</b>'+tools.filter(t=>t.group===group).map(t=>
        '<a href="'+esc(t.h)+'" data-terms="'+esc([t.l,t.k,group].join(' ').toLowerCase())+'"'+(isCur(t.h)?' class="is-on" aria-current="page"':'')+'>'+esc(t.l)+'</a>').join('')+'</div>').join('');
      return '<div class="pz-dd'+(g.links.some(l=>isCur(l.h))?' is-current':'')+'"><button type="button" class="pz-dd-btn" aria-controls="pzToolsPanel" aria-expanded="false">Tools'+ic('chev',14)+'</button>'+
        '<div class="pz-pn pz-r pz-toolbox" id="pzToolsPanel"><div class="pz-thead"><input type="search" autocomplete="off" placeholder="Find a tool…" aria-label="Find a tool"><a class="pz-thome" href="'+esc(directory.h)+'">'+ic('grid',16)+esc(directory.l)+'</a></div><div class="pz-tgrid">'+columns+'</div><div role="status" class="pz-tnone" hidden>No matching tools. Try another name.</div></div></div>';
    };
    const ddHtml = (g) => g.id === 'tools' ? toolsDropdown(g) : '<div class="pz-dd' + (g.links.some(l => isCur(l.h)) ? ' is-current' : '') + '"><button type="button" class="pz-dd-btn" aria-expanded="false" aria-haspopup="true">' + g.title + ic('chev', 14) + '</button><div class="pz-pn' + (g.side === 'r' ? ' pz-r' : '') + (g.cols ? ' pz-cols' : '') + '">' + g.links.map(itemHtml).join('') + '</div></div>';

    /* Pricing button, shown to logged-out visitors */
    const PRICING = {
      side: 'r', title: ic('crown', 16) + 'Pricing', links: [
        { l: 'Membership', h: '/membership', ic: 'crown', d: 'Free vs Pro, with a 7-day free trial', sep: 'Plans and prices' },
        { l: 'Cloud Pricing', h: '/pricing/cloud', ic: 'cloud', d: 'Extra storage from 100 GB to 1 TB' },
        { l: 'PhotoZone Transfer Pricing', h: '/pricing/transfer', ic: 'send', d: 'Send big files, Free and Pro limits' }]
    };
    const pricingHtml = () => ddHtml(PRICING).replace('<div class="pz-dd', '<div class="pz-dd pz-d-only').replace('class="pz-dd-btn"', 'class="pz-dd-btn pz-pricing"');
    const header = document.createElement('header');
    header.className = 'pz-header';
    header.innerHTML =
      '<div class="pz-bar"><div class="pz-l"><a href="/" class="pz-logo" aria-label="PhotoZone Graphy home"><img src="' + LOGO + '" alt="PhotoZone Graphy" fetchpriority="high" decoding="async"></a>' +
      '<nav class="pz-nav pz-d-only" aria-label="Main">' + NAV.filter(g => g.side === 'l').map(ddHtml).join('') + '</nav></div>' +
      '<div class="pz-search pz-d-only"><span class="pz-si">' + ic('search', 17) + '</span><input id="pzSi" type="search" placeholder="Search pages, certificates, help, settings and people" autocomplete="off" aria-label="Search"><div class="pz-res pz-float" id="pzSr" role="region" aria-label="Search results"></div></div>' +
      '<div class="pz-actions"><nav class="pz-nav pz-d-only" aria-label="More">' + NAV.filter(g => g.side === 'r').map(ddHtml).join('') + '</nav><span class="pz-sep pz-d-only"></span>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzSearchBtn" aria-label="Search">' + ic('search', 22) + '</button><button type="button" id="pzAiLaunch" hidden aria-expanded="false" aria-label="Open PhotoZone AI" title="Ask PhotoZone AI"></button><div class="pz-auth" id="pzAuth"></div>' +
      '<button type="button" class="pz-ic pz-m-only" id="pzMenuBtn" aria-label="Open menu" aria-expanded="false">' + ic('menu', 23) + '</button></div></div>';
    document.body.prepend(header);
    const spacer = document.createElement('div'); spacer.style.cssText = 'height:var(--pz-h);display:block'; document.body.insertBefore(spacer, header.nextSibling);

    const scrim = document.createElement('div'); scrim.className = 'pz-scrim';
    const drawer = document.createElement('aside'); drawer.className = 'pz-drawer'; drawer.setAttribute('aria-label', 'Menu');
    const sheet = document.createElement('div'); sheet.className = 'pz-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Explore');
    const sov = document.createElement('div'); sov.className = 'pz-sov'; sov.setAttribute('role', 'dialog'); sov.setAttribute('aria-label', 'Search');
    sov.innerHTML = '<div class="pz-sov-top"><div class="pz-sov-in">' + ic('search', 18) + '<input id="pzSovI" type="search" placeholder="Search pages, certificates, help, settings and people" autocomplete="off" aria-label="Search"></div><button type="button" class="pz-sov-x" data-pz-close>Cancel</button></div><div class="pz-sov-body pz-res" id="pzSovR" role="region" aria-label="Search results"></div>';
    document.body.append(scrim, drawer, sheet, sov);
    let bnav = null;
    if (!QUIET.test(location.pathname)) {
      bnav = document.createElement('nav'); bnav.className = 'pz-bnav'; bnav.setAttribute('aria-label', 'Quick navigation');
      document.body.appendChild(bnav); document.body.classList.add('pz-has-bnav');
    }
    const authEl = header.querySelector('#pzAuth'), menuBtn = header.querySelector('#pzMenuBtn');

    const renderAuth = () => {
      window.PZGNotifUI?.watchList(authEl.querySelector('.pz-nl'), false);
      if (!U.ready) { authEl.innerHTML = ''; return; }
      if (!isIn()) {
        authEl.innerHTML = pricingHtml() + '<a class="pz-btn pz-btn-l" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p pz-hide-sm" href="/auth/signup">Sign up</a>';
        return;
      }
      const u = U.user, name = u.fullName || u.username || 'Account', pro = u.plan === 'pro', rv = visits(3);
      authEl.innerHTML =
        '<a class="pz-ic pz-d-only pz-xl' + (isCur('/cloud') ? ' is-on' : '') + '" href="/cloud" title="PhotoZone Cloud" aria-label="PhotoZone Cloud">' + ic('cloud', 21) + '</a>' +
        '<div class="pz-dd pz-notif"><button type="button" class="pz-dd-btn pz-bell" aria-expanded="false" aria-haspopup="true" aria-label="Notifications">' + ic('bell', 21) + ntBadge() + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-nh"><span>Notifications</span></div><div class="pz-nl">' + ntHtml() + '</div><a class="pz-nf" href="/notifications">View all notifications</a></div></div>' +
        actBtn('pz-btn pz-btn-p pz-d-only', 17, false) +
        '<div class="pz-dd pz-d-only"><button type="button" class="pz-dd-btn pz-avbtn" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">' + avatar('', 36) + '</button>' +
        '<div class="pz-pn pz-r"><div class="pz-ah">' + avatar('', 46) + '<span><small>' + esc(hi('navbar')) + ',</small><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span>' + tierPill('i', 'pz-pill') + '</div>' +
        accountLinks().map(itemHtml).join('') +
        (rv.length ? '<div class="pz-sl">Recently visited</div>' + rv.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '') +
        '<div class="pz-sl"></div><button type="button" class="pz-it" data-pz-logout><span class="pz-it-ic">' + ic('logout', 18) + '</span><span><b>Sign out</b></span></button></div></div>';
    };

    const bKey = () => {
      if (cur() === '/') return 'home';
      if (isCur('/upload_image')) return 'upload';
      if (isCur('/cloud')) return 'cloud';
      if (isIn() && (isCur(profileHref()) || isCur('/user/analytics') || isCur('/user/settings') || isCur('/certificates/my_certificates') || isCur('/clients'))) return 'me';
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
      let top = '';
      if (inn) {
        top = '<a class="pz-du" href="' + esc(profileHref()) + '">' + avatar('', 52) + '<span><small>' + esc(hi('navbar')) + ',</small><b>' + esc(name) + '</b><small>@' + esc(u.username || '') + '</small></span>' + tierPill('i', 'pz-pill') + '</a>' +
          '<div class="pz-dq">' + actBtn('pz-btn pz-btn-p', 17, true) + '<a class="pz-btn" href="/cloud">' + ic('cloud', 17) + 'Cloud</a></div>';
      } else if (U.ready) {
        top = '<div class="pz-du pz-du-g"><b>Join PhotoZone Graphy</b><small>Upload, enter contests and get discovered.</small></div><div class="pz-dq"><a class="pz-btn" href="/auth/login">Log in</a><a class="pz-btn pz-btn-p" href="/auth/signup">Sign up</a></div><a class="pz-pro" href="/membership"><b>See pricing</b><span>Free and Pro plans, Cloud and Transfer. 7-day free trial.</span></a>';
      }
      const sl = document.getElementById('pzcStorageLabel'), stText = sl ? sl.textContent.trim() : '';
      const cloudG = isCloudApp ? '<details class="pz-ag" open><summary>' + ic('cloud', 17) + '<span>Your Cloud</span>' + ic('chev', 16) + '</summary>' + CLOUD_VIEWS.map(v => '<a class="pz-dl" href="#/' + v[0] + '">' + ic(v[2], 18) + '<span>' + v[1] + '</span></a>').join('') + (stText && !/loading/i.test(stText) ? '<p class="pz-note">' + esc(stText) + '</p>' : '') + '</details>' : '';
      const pro2 = (inn && !pro) ? '<a class="pz-pro" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads. 7-day free trial.</span></a>' : '';
      const pins = pinned(), recs = visits(3), hp = here(), isPinned = pins.some(x => x.p === hp), canPin = hp !== '/' && !QUIET.test(hp);
      const pinHtml = pins.length ? '<div class="pz-dl-h">Pinned</div>' + pins.map(x => '<a class="pz-r2" href="' + esc(x.p) + '">' + ic('pin', 15) + '<span>' + esc(x.t) + '</span></a>').join('') : '';
      const recHtml = (recs.length || canPin) ? '<div class="pz-dl-h">Recently visited' + (canPin ? '<button type="button" data-pz-pin>' + (isPinned ? 'Unpin this page' : 'Pin this page') + '</button>' : '') + '</div>' + recs.map(r => '<a class="pz-r2" href="' + esc(r.p) + '">' + ic('clock', 15) + '<span>' + esc(r.t) + '</span><em>' + esc(rel(r.ts)) + '</em></a>').join('') : '';
      const os = openSet();
      const groups = (inn ? [{ id: 'account', title: 'My account', links: accountLinks() }] : []).concat(NAV)
        .map(g => '<details class="pz-ag"' + ((g.id === 'account' || (!isCloudApp && g.links.some(l => isCur(l.h)))) ? ' open' : '') + '><summary>' + ic(GICON[g.id] || 'grid', 17) + '<span>' + g.title + '</span>' + ic('chev', 16) + '</summary>' + treeHtml(g.links.map(l => ({ l: l.l, h: l.h, ch: l.ch, sep: l.sep })), { os, pin: false }) + '</details>').join('');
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
      sheet.innerHTML = '<div class="pz-grab"></div><h3>' + (isIn() && fn ? esc(hi('navbar')) + ', ' + esc(fn) : 'Explore PhotoZone') + '</h3>' +
        (last ? '<a class="pz-resume" href="' + esc(last.p) + '"><span class="pz-it-ic">' + ic('clock', 18) + '</span><span><small>Continue where you left off</small><b>' + esc(last.t) + '</b></span>' + ic('arrowr', 18) + '</a>' : '') +
        '<div class="pz-tiles">' + SHEET.map(h => allLinks.find(l => l.h === h)).filter(Boolean).map(l => '<a class="pz-tile" href="' + esc(l.h) + '"><span class="pz-it-ic">' + ic(l.ic, 18) + '</span><span>' + esc(l.l) + '</span></a>').join('') +
        '</div><button type="button" class="pz-btn" data-pz-more>See everything</button>';
    };

    let pIdx = null, Side = null;
    const renderAll = () => { pIdx = null; renderAuth(); renderBottom(); renderDrawer(); renderSheet(); if (Side) Side.refresh(); };
    const loadGreet = () => {
      const lang = String(navigator.language || 'en').toLowerCase(), h = new Date().getHours(), who = isIn() ? 'm' + ((U.user && U.user.plan) || '') : 'g', key = who + '|' + lang + '|' + h, c = store.get(K.greet, null);
      const apply = (items) => { GR.navbar = (items && items.navbar && items.navbar.prefix) || ''; GR.sidebar = (items && items.sidebar && items.sidebar.prefix) || ''; renderAuth(); renderDrawer(); renderSheet(); if (Side) Side.refresh(); };
      if (c && c.k === key && Date.now() - c.t < 20 * 60000) { apply(c.items); return; }
      fetch('/get_greeting?multi=navbar,sidebar&nofb=1&hour=' + h + '&tzo=' + new Date().getTimezoneOffset() + '&lang=' + encodeURIComponent(lang) + '&device=' + (window.innerWidth < 768 ? 'mobile' : 'desktop'), { credentials: 'same-origin', cache: 'no-store' })
        .then(r => r.ok ? r.json() : null).then(d => { if (d && d.items) { store.set(K.greet, { k: key, t: Date.now(), items: d.items }); apply(d.items); } }).catch(() => { });
    };
    const setUser = (u) => { U.user = (u && u.loggedIn) ? u : { loggedIn: false }; U.ready = true; if (isIn()) sess.set(K.user, u); window.PZGUser = U.user; window.dispatchEvent(new CustomEvent('pzg:user', { detail: U.user })); renderAll(); ntCount(); if (Side) Side.sync(); loadGreet(); };

    /* ---------- dropdowns ---------- */
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)');
    const toolsPanel = header.querySelector('#pzToolsPanel');
    const positionTools = () => {
      const box=toolsPanel.parentElement.getBoundingClientRect();
      const left=Math.max(16,Math.min(box.right-toolsPanel.offsetWidth,document.documentElement.clientWidth-16-toolsPanel.offsetWidth));
      toolsPanel.style.setProperty('--tool-offset',(box.right-left-toolsPanel.offsetWidth)+'px');
    };
    if(toolsPanel){
      const field=toolsPanel.querySelector('input'), grid=toolsPanel.querySelector('.pz-tgrid');
      const filterTools=()=>{
        const words=field.value.toLowerCase().trim().split(/\s+/);
        let any=false;
        for(const column of grid.children){
          let match=false;
          for(const link of column.querySelectorAll('a')){
            link.hidden=!words.every(word=>link.dataset.terms.includes(word));
            if(!link.hidden)match=true;
          }
          column.hidden=!match;
          if(match)any=true;
        }
        toolsPanel.querySelector('.pz-tnone').hidden=any;
        grid.scrollTop=0;
      };
      field.addEventListener('input',filterTools);
      field.addEventListener('focus',()=>{toolsPanel.parentElement.dataset.pin='1'});
      field.addEventListener('keydown',e=>{
        const first=grid.querySelector('a:not([hidden])');
        if(first&&(e.key==='ArrowDown'||e.key==='Enter')){
          e.preventDefault();e.stopPropagation();
          if(e.key==='Enter')first.click();else first.focus();
        }
      });
      toolsPanel.parentElement.addEventListener('focusout',e=>{
        if(e.relatedTarget&&!toolsPanel.parentElement.contains(e.relatedTarget))closeDd(toolsPanel.parentElement);
      });
      toolsPanel.parentElement.addEventListener('keydown',e=>{
        if(e.key==='Escape'){
          e.preventDefault();e.stopPropagation();
          if(field.value){field.value='';filterTools();field.focus();}
          else{closeDd(toolsPanel.parentElement);toolsPanel.previousElementSibling.focus();}
        }
      });
      window.addEventListener('resize',()=>{if(toolsPanel.parentElement.classList.contains('is-open'))positionTools()});
    }
    const openDd = (dd) => { if (toolsPanel && dd === toolsPanel.parentNode) positionTools(); header.querySelectorAll('.pz-dd.is-open').forEach(x => { if (x !== dd) closeDd(x); }); dd.classList.add('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'true'); if (dd.classList.contains('pz-notif') && !dd._watching) { dd._watching = true; window.PZGNotifUI?.watchList(dd.querySelector('.pz-nl'), true); ntLoad(); } };
    const closeDd = (dd) => { if(toolsPanel && dd===toolsPanel.parentNode){const field=toolsPanel.querySelector('input');if(field.value){field.value='';field.dispatchEvent(new Event('input'));} } if (dd._watching) { dd._watching = false; window.PZGNotifUI?.watchList(dd.querySelector('.pz-nl'), false); } delete dd.dataset.pin; dd.classList.remove('is-open'); dd.firstElementChild.setAttribute('aria-expanded', 'false'); };
    const closeAllDd = () => header.querySelectorAll('.pz-dd.is-open').forEach(closeDd);
    header.addEventListener('mouseover', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'), pn = header.querySelector('.pz-dd[data-pin="1"]'); if (dd && (!pn || pn === dd)) { clearTimeout(dd._t); openDd(dd); } });
    header.addEventListener('mouseout', (e) => { if (!fine.matches) return; const dd = e.target.closest('.pz-dd'); if (dd && dd.dataset.pin !== '1' && !dd.contains(e.relatedTarget)) dd._t = setTimeout(() => closeDd(dd), 160); });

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
      if (!e.target.closest('.pz-dd')) closeAllDd();
      const b = e.target.closest('.pz-dd-btn');
      if (b) { const dd = b.parentNode; if (dd.dataset.pin === '1') closeDd(dd); else { closeAllDd(); openDd(dd); dd.dataset.pin = '1'; } return; }   // a click keeps the menu open until you click elsewhere
      const ni = e.target.closest('.pzn-item');
      if (ni && ni.dataset.ids && ni.classList.contains('is-new') && window.PZGNotifUI) { PZGNotifUI.markRead(ni.dataset.ids); }
      if (ni && ni.hasAttribute('data-nolink')) e.preventDefault();
      if (e.target.closest('.pz-pn a')) closeAllDd();
      if (e.target.closest('[data-pz-act]')) { e.preventDefault(); runAction(); return; }
      const lo = e.target.closest('[data-pz-logout]'); if (lo) { e.preventDefault(); logout(lo); }
    });

    /* ---------- layers: menu, explore sheet, search ---------- */
    let layer = null, mS = null;
    const closeAll = () => {
      if (!layer) return;
      [drawer, sheet, sov, scrim].forEach(x => x.classList.remove('is-on'));
      document.documentElement.classList.remove('pz-lock');
      menuBtn.setAttribute('aria-expanded', 'false');
      layer = null;
    };
    const openLayer = (name) => {
      closeAll(); layer = name;
      if (name === 'drawer') { renderDrawer(); needHelp(); }
      if (name === 'sheet') renderSheet();
      ({ drawer, sheet, sov })[name].classList.add('is-on');
      if (name !== 'sov') scrim.classList.add('is-on');
      document.documentElement.classList.add('pz-lock');
      menuBtn.setAttribute('aria-expanded', String(name === 'drawer'));
      if (name === 'sov') { sov.querySelector('#pzSovI').focus(); needSX(); mS.run(); }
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
        requestAnimationFrame(() => { const y = window.scrollY, d = y - ly; if (Math.abs(d) > 10) { bnav.classList.remove('pz-away'); ly = y; } busy = false; });
      }, { passive: true });
    }
    ['pzg:login-nudge', 'pzg:support-nudge', 'pzg:upload-wizard'].forEach(n => window.addEventListener(n, (e) => { if (e.detail && e.detail.action === 'shown') closeAll(); }));
    window.addEventListener('pzg:livechat', (e) => { if (e.detail && e.detail.action === 'shown') closeAll(); });
    window.addEventListener('pzg:auth-changed', (e) => { if (e.detail && e.detail.loggedIn === false) setUser({ loggedIn: false }); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) closeAll(); });
    window.addEventListener('resize', () => { const w = window.innerWidth; if (w >= 1024 || (w >= 768 && layer === 'sheet')) closeAll(); }, { passive: true });

    /* ═════════ SEARCH ═════════
       local (instant): pages, settings, help articles, contests, jury, staff, ambassadors, text on this page
       server (only 2+ letters): member names (5, Pro/Verified first) and an exact certificate ID
       smart layer (js/navbar-search.js, loaded on first focus): rules, dictionary, typo repair, recording */
    const IDX = { items: [], p: null };
    const mapIdx = (r) => ({ t: r.k === 'help' ? 'help' : r.k === 'contest' ? 'contest' : 'team', l: r.l, s: r.s || '', h: r.h, ic: r.k === 'help' ? 'help' : r.k === 'contest' ? 'trophy' : 'user', w: r.w || '', tag: TAG[r.k] });
    let HC = null, hp = false;
    const setItems = (arr) => { IDX.items = arr.map(mapIdx).filter(r => safeHref(r.h)); HC = null; };
    const loadIndex = () => IDX.p || (IDX.p = (async () => {
      const c = store.get(K.idx, null);
      if (c && Date.now() - c.t < 30 * 60000 && Array.isArray(c.items) && !IDX.items.length) setItems(c.items);
      if (!c || Date.now() - c.t > 10 * 60000) {
        try {
          const r = await fetch(API + '?a=index', { credentials: 'same-origin' });
          const d = r.ok ? await r.json() : null;
          if (d && Array.isArray(d.items)) { store.set(K.idx, { t: Date.now(), items: d.items.slice(0, 1500) }); setItems(d.items); renderDrawer(); if (Side) Side.refresh(); }
        } catch (e) { /* keep the cached copy */ }
      }
    })());
    { const c = store.get(K.idx, null); if (c && Array.isArray(c.items)) setItems(c.items); }
    const needHelp = () => { if (IDX.items.length || hp) return; hp = true; loadIndex(); };
    let sxP = null;   // smart search layer: rules, dictionary, typo repair, recording (loaded the first time the search box is used)
    let helpEnabled = false, aiBlocked = false, helpChecked = 0, helpPending;
    const aiLaunch = header.querySelector('#pzAiLaunch');
    aiLaunch.innerHTML = aiIcon(22);
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="pzAiG" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21"><stop offset="0" stop-color="#7c5cff"/><stop offset=".4" stop-color="#22b8f0"/><stop offset=".72" stop-color="#19c37d"/><stop offset="1" stop-color="#ff5fa8"/></linearGradient></defs></svg>');
    aiLaunch.onclick = () => { if (aiUI && aiUI.isOpen()) { aiUI.close(); return; } closeAll(); openHelpChat(''); };
    refreshHelpSwitch();
    function refreshHelpSwitch() {
      if (helpPending || Date.now() - helpChecked < 15000) return;
      helpPending = fetch('/ai-search/help-ai?action=status', { cache: 'no-store', credentials: 'same-origin' })
        .then(r => { if (!r.ok) throw Error('Help status unavailable'); return r.json(); })
        .then(d => {
          helpEnabled = d.release === 'navbar-ai-5' && d.enabled === true;
          aiBlocked = helpEnabled && d.blocked === true;
          if (d.len) aiLen = d.len;
          if (d.ui) aiCfg = Object.assign(aiCfg, d.ui);
          if (!aiUI && helpEnabled && !aiBlocked && aiSaved().open && innerWidth >= 1024) openHelpChat('', true);
          if (!helpEnabled) { if (aiUI && aiUI.isOpen()) aiUI.sync(); }
          aiLaunch.hidden = !helpEnabled;
          const ph = helpEnabled && !aiBlocked ? 'Search or ask AI about pages, help, settings and people' : 'Search pages, certificates, help, settings and people';
          [header.querySelector('#pzSi'), sov.querySelector('#pzSovI')].forEach(i => { if (i && !i.value) i.placeholder = ph; });
          helpChecked = Date.now();
          if (aiUI) aiUI.sync();
          window.PZGNavbar?.sx?.repaint?.();
        }).catch(() => { helpEnabled = false; aiLaunch.hidden = true; helpChecked = Date.now(); })
        .finally(() => { helpPending = null; });
    }
    const needSX = () => sxP || (sxP = loadScript('https://cdn.photozonegraphy.com/js/navbar-search.js?v=profiles-1', () => !!window.PZGSX?.settle)
      .catch(() => { sxP = null; }));

    /* ---------- trees with connector lines (sidebar, flyout, phone menu). Help Center children come from the help pages ---------- */
    const helpTree = () => {
      if (HC) return HC;
      const items = IDX.items.filter(r => r.t === 'help' && /^\/help\/[^#?]+/.test(r.h)), map = {}, roots = [];
      items.forEach(r => { map[r.h.replace(/\/+$/, '')] = { l: r.l, h: r.h, ch: [] }; });
      items.forEach(r => { const k = r.h.replace(/\/+$/, ''), par = map[k.replace(/\/[^\/]+$/, '')]; if (par && par !== map[k]) par.ch.push(map[k]); else roots.push(map[k]); });
      return (HC = roots);
    };
    const tkids = (n) => n.kk || (n.h === '/help/' ? helpTree() : (n.ch || []));
    const HEREN = here().toLowerCase().replace(/_/g, '-'), TN = new Map();
    const exact = (h) => { const x = String(h || '').split('?'), a = (x[0].replace(/\/+$/, '') || '/').toLowerCase().replace(/_/g, '-'); return a === HEREN && (!x[1] || location.search.indexOf(x[1]) > -1); };
    const hasCur = (nodes) => nodes.some(n => exact(n.h) || hasCur(tkids(n)));
    const openSet = () => new Set(sess.get('pzg_tree_open') || []);
    const treeHtml = (nodes, o, depth) => {
      if (!nodes.length) return '';
      return '<div class="tr' + (depth ? ' tr-sub' : '') + '">' + nodes.map(n => {
        TN.set(n.h, n); const kids = tkids(n), on = exact(n.h), open = kids.length && (o.force || o.os.has(n.h) || hasCur(kids)), pn = o.pin && o.pins && o.pins.has(n.h);
        return (n.sep ? '<div class="tr-sep">' + esc(n.sep) + '</div>' : '') + '<div class="tr-i' + (kids.length ? ' has-k' : '') + (open ? ' is-open' : '') + '"><div class="tr-r"><a class="tr-a' + (on ? ' is-active' : '') + '" href="' + esc(n.h) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(n.l) + '</a>' +
          (kids.length ? '<button type="button" class="tr-t" data-tk="' + esc(n.h) + '" aria-label="Show pages under ' + esc(n.l) + '"><i></i></button>' : '') +
          (o.pin ? '<button type="button" class="tr-pin' + (pn ? ' is-on' : '') + '" data-pin="' + esc(n.h) + '" data-t="' + esc(n.l) + '">' + (pn ? 'Unpin' : 'Pin') + '</button>' : '') + '</div>' +
          (o.afterN === n ? o.afterHtml : '') + (kids.length ? '<div class="tr-c">' + (open ? treeHtml(kids, o, (depth || 0) + 1) : '') + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    };
    document.addEventListener('click', (e) => {
      const t = e.target.closest('.tr-t'); if (!t) return;
      e.preventDefault(); const it = t.closest('.tr-i'), open = it.classList.toggle('is-open'), os = openSet(), k = t.getAttribute('data-tk');
      if (open) os.add(k); else os.delete(k); sess.set('pzg_tree_open', [...os].slice(-60));
      const c = it.querySelector(':scope>.tr-c');   // children are built only when you open a branch
      if (open && c && !c.firstElementChild) { const n = TN.get(k); if (n) c.innerHTML = treeHtml(tkids(n), { os, pin: !!it.closest('.pzsb-nav'), pins: new Set(pinned().map(x => x.p)) }, 1); }
    });

    const pagesIndex = () => {
      if (pIdx) return pIdx;
      const seen = new Set(), out = [];
      const add = (e) => { const k = e.t + '|' + String(e.h).toLowerCase(); if (seen.has(k)) return; seen.add(k); out.push(e); };
      NAV.forEach(g => g.links.forEach(l => add({ t: g.t || 'page', l: l.l, h: l.h, ic: l.ic, w: l.k || '', s: l.d || g.title, g: g.title })));
      EXTRA.forEach(e => { if (!(e.guest && isIn())) add(e); });
      if (isIn()) {
        accountLinks().forEach(l => add({ t: 'set', l: l.l, h: l.h, ic: l.ic, w: l.k || '', s: l.d }));
        SETTINGS.forEach(s => add({ t: 'set', l: s[0], h: s[4] || (s[1] ? ST + s[1] : '/user/settings'), ic: s[2], w: s[3], s: s[1] ? 'Settings \u203A ' + s[1].charAt(0).toUpperCase() + s[1].slice(1) : 'Account' }));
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

    // every visible piece of text on this page, grouped by block (cached a few seconds, built from text nodes so nothing is missed)
    let pgIdx = null, pgT = 0;
    const SKIP = '.pz-header,.pz-drawer,.pz-sheet,.pz-sov,.pz-bnav,.pzsb,.pzsb-tab,[data-nosearch],[hidden],[aria-hidden="true"]';
    const INLINE = /^(A|SPAN|STRONG|EM|B|I|SMALL|MARK|CODE|U|ABBR|SUP|SUB|LABEL|FONT|TIME)$/;
    const pageText = () => {
      if (pgIdx && Date.now() - pgT < 6000) return pgIdx;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => { const p = n.parentElement; return (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SELECT|OPTION|SVG|TEMPLATE|INPUT)$/i.test(p.tagName) || n.nodeValue.trim().length < 2) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
      const blocks = new Map(), skipped = new Map(); let n, c = 0;
      while ((n = walker.nextNode()) && c++ < 8000) {
        let b = n.parentElement; while (b && INLINE.test(b.tagName) && b.parentElement && b.parentElement !== document.body) b = b.parentElement;
        let sk = skipped.get(b); if (sk === undefined) { sk = !!b.closest(SKIP); skipped.set(b, sk); }
        if (sk) continue;
        const arr = blocks.get(b); if (arr) arr.push(n.nodeValue); else blocks.set(b, [n.nodeValue]);
      }
      const out = [], seen = new Set();
      for (const [el, parts] of blocks) {
        if (out.length >= 2500) break;
        const raw = parts.join(' ').replace(/\s+/g, ' ').trim();
        if (raw.length < 3 || seen.has(raw)) continue;
        if (!(el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.getClientRects().length)) continue;
        seen.add(raw); out.push({ raw: raw.slice(0, 1200), full: norm(raw.slice(0, 1200)), el });
      }
      pgT = Date.now(); return (pgIdx = out);
    };
    const scoreHere = (it, toks) => {   // strict: every word must be there, as a word start or inside a word of 3+ letters. No guessing.
      const wl = it.wl || (it.wl = words(it.full)); let t = 0;
      for (const q of toks) { if (wl.indexOf(q) > -1) t += 4; else if (wl.some(w => w.startsWith(q))) t += 3; else if (q.length >= 3 && it.full.indexOf(q) > -1) t += 2; else return 0; }
      return t + (it.raw.length < 90 ? 1 : 0);
    };
    const snip = (raw, toks) => { const lo = raw.toLowerCase(); let p = -1; toks.forEach(t => { const i = lo.indexOf(t); if (i > -1 && (p < 0 || i < p)) p = i; }); if (p < 0) p = 0; const a = Math.max(0, p - 30), o = raw.slice(a, a + 95).trim(); return (a > 0 ? '\u2026' : '') + o + (raw.length > a + 95 ? '\u2026' : ''); };
    const flash = (el) => { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('pz-hit'); void el.offsetWidth; el.classList.add('pz-hit'); setTimeout(() => el.classList.remove('pz-hit'), 5200); };
    const recents = () => store.get(K.recent, []).filter(x => typeof x === 'string').slice(0, 5);
    const saveRecent = (q) => { if (q.length >= 2) store.set(K.recent, [q].concat(recents().filter(x => x !== q)).slice(0, 5)); };

    /* ═════════ Search pause: one state for the whole navbar (navbar-search.js only reports it) ═════════ */
    let stP = null, stDone = false, sbT = 0;
    const SB = { until: 0, man: 0 };
    { const b = store.get('pzg_sx_block', null); if (b) { const u = typeof b === 'number' ? b : b.u; if (u > Date.now()) { SB.until = +u; SB.man = (b && b.m) ? 1 : 0; } } }
    const sbLeft = () => Math.max(0, SB.until - Date.now());
    const sbOn = () => sbLeft() > 0;
    const sbText = () => SB.man ? 'Search is not available right now.' : 'Search paused for ' + Math.max(1, Math.ceil(sbLeft() / 60000)) + ' min.';
    const sbUi = () => {
      clearTimeout(sbT);
      const on = sbOn(), dEl = header.querySelector('#pzSi'), mEl = sov.querySelector('#pzSovI');
      [[dEl, dS, () => document.activeElement === dEl], [mEl, mS, () => sov.classList.contains('is-on')]].forEach(([i, s, act]) => {
        if (!i) return;
        const w = i.parentNode;
        i.readOnly = on; w.classList.toggle('pz-blocked', on);
        if (on) { w.setAttribute('data-pzb', sbText()); i.value = ''; w.classList.remove('is-typing'); if (s && act()) s.showBlocked(); }
        else { w.removeAttribute('data-pzb'); if (s && !i.value && act()) s.run(); }
      });
      if (on) sbT = setTimeout(sbUi, Math.min(sbLeft(), 20000) + 30);
    };
    const sbSet = (until, man) => { SB.until = +until || 0; SB.man = man ? 1 : 0; store.set('pzg_sx_block', { u: SB.until, m: SB.man }); sbUi(); };
    const sbClear = () => { SB.until = 0; SB.man = 0; store.del('pzg_sx_block'); sbUi(); };
    const stat = () => stP || (stP = fetch('/auth/nav-search.php?a=st', { credentials: 'same-origin', cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(j => { stDone = true; if (j) { if (j.b > 0) sbSet(Date.now() + j.b * 1000, j.man); else if (sbOn()) sbClear(); } return j; })
      .catch(() => { stDone = true; return null; }));

    /* ═════════ PhotoZone AI: a sidebar that pushes the page (full screen on phones) ═════════ */
    const AI_EP = '/ai-search/help-ai', AI_KEY = 'pzg_ai_state';
    let aiUI = null, aiLen = 600, aiCfg = { persist: 1, copy: 1, sources: 1, hello: '', banner: '', sugn: 4 };
    const aiSaved = () => { try { return JSON.parse(sessionStorage.getItem(AI_KEY)) || {}; } catch (e) { return {}; } };
    function aiIcon(s) {
      return '<svg class="ai-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="url(#pzAiG)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m14.31 8 5.74 9.94"/><path d="M9.69 8h11.48"/><path d="m7.38 12 5.74-9.94"/><path d="M9.69 16 3.95 6.06"/><path d="M14.31 16H2.83"/><path d="m16.62 12-5.74 9.94"/></svg>';
    }
    function openHelpChat(q, restore, photos) {
      const go = () => { if (!aiUI) aiUI = window.PZGAI.create(aiCtx()); aiUI.open(q, restore, photos); };
      if (window.PZGAI) return go();
      loadScript('https://cdn.photozonegraphy.com/js/ai-panel.js?v=imgask1', () => !!window.PZGAI).then(go).catch(() => { });
    }
    window.addEventListener('pzg:auth-changed', (e) => { if (e.detail && e.detail.loggedIn === false) { try { sessionStorage.removeItem(AI_KEY); } catch (err) { } } });
    // Stuck hint: a small dot on the AI button when an error message shows on a Cloud, Transfer or upload page.
    (function () {
      if (!/^\/(?:cloud|transfer|upload_image)(?:\/|$)/.test(location.pathname)) return;
      const SEL = '[role="alert"],[aria-live="assertive"],[class*="toast"],[class*="error"],[class*="alert"],[class*="invalid"]';
      let timer = 0, last = 0;
      const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const scan = () => {
        timer = 0; last = Date.now();
        let hit = false;
        for (const el of document.querySelectorAll(SEL)) {
          if (el.closest('header,.pza') || !visible(el)) continue;
          const n = (el.innerText || '').trim().length;
          if (n > 2 && n < 200 && !el.querySelector(SEL)) { hit = true; break; }
        }
        aiLaunch.classList.toggle('pz-hint', hit);
        if (hit) aiLaunch.title = 'Need help with the message on this page?';
      };
      const later = () => { if (!timer) timer = setTimeout(scan, Math.max(800, 2000 - (Date.now() - last))); };
      new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
      later();
    })();
    function aiCtx() {
      return {
        launcher: aiLaunch, logo: LOGO,
        cfg: () => aiCfg, len: () => aiLen,
        blocked: () => aiBlocked, enabled: () => helpEnabled, pending: () => helpPending,
        isIn: () => isIn(), user: () => U.user, first: () => first(), hi: () => hi('navbar'),
        rel: (t) => rel(t), loadScript: loadScript
      };
    }

    function recordHelpSearch(q) {
      if (!q || !isIn()) return;
      fetch('/ai-search/help-ai', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-PZG-Help': '1' },
        body: JSON.stringify({ action: 'recent', q: q.slice(0, 250) })
      }).catch(() => { });
    }
    const makeSearch = (input, box, floating) => {
      let rows = [], act = -1, seq = 0, timer = null, ctrl = null;
      const RC = new Map();
      let verifying = false, filter = 'All';
      const filters = ['All', 'People', 'Photos', 'Certificates', 'Pages'];
      let inflight = null;
      const cached = key => {
        const entry = RC.get(key);
        if (entry && Date.now() - entry.time < 30000) return entry.data;
        RC.delete(key); return null;
      };
      function cleanRemote(d) {
        if (!d || !Array.isArray(d.users)) throw Error('Search unavailable.');
        return {
          more: !!d.more, profile_lookup: ['uid', 'handle'].includes(d.profile_lookup) ? d.profile_lookup : '',
          users: d.users.filter(u => u && typeof u.u === 'string' && /^[\w.\-]{1,40}$/.test(u.u)).map(u => ({
            u: u.u, n: String(u.n || u.u).slice(0, 80), a: /^(https:\/\/|\/(?!\/))/.test(u.a || '') ? u.a : '',
            uid: typeof u.uid === 'string' && /^[1-9]\d{15}$/.test(u.uid) ? u.uid : '', exact: u.exact === true,
            l: String(u.l || '').slice(0, 80), p: !!u.p, m: !!u.m, pl: String(u.pl || '').slice(0, 8), v: !!u.v
          })).sort((a, b) => Number(b.exact) - Number(a.exact)).slice(0, 5),
          cert: d.cert && safeHref(d.cert.h) ? { l: String(d.cert.l).slice(0, 60), s: String(d.cert.s || '').slice(0, 100), h: d.cert.h } : null,
          legal: (Array.isArray(d.legal) ? d.legal : []).filter(p => p && typeof p.path === 'string' && /^\/legal(?:\/[a-z0-9-]+)*\/?$/.test(p.path)).slice(0, 12).map(p => ({
            t: 'page', l: String(p.title || '').slice(0, 200), s: String(p.summary || '').slice(0, 240), h: p.path, legal: true, ic: 'file', tag: 'Legal'
          }))
        };
      }
      function lookup(q) {
        const key = q.toLowerCase(), hit = cached(key);
        if (hit) return Promise.resolve(hit);
        if (inflight && inflight.key === key) return inflight.promise;
        if (ctrl) ctrl.abort();
        ctrl = new AbortController();
        const promise = fetch(API + '?a=search&q=' + encodeURIComponent(q), {
          credentials: 'same-origin', cache: 'no-store', signal: ctrl.signal, headers: { Accept: 'application/json' }
        }).then(r => { if (!r.ok) throw Error('Search unavailable.'); return r.json(); }).then(cleanRemote).then(data => {
          if (RC.size >= 80) RC.delete(RC.keys().next().value);
          RC.set(key, { time: Date.now(), data }); return data;
        }).finally(() => { if (inflight && inflight.promise === promise) inflight = null; });
        inflight = { key, promise }; return promise;
      }
      const category = r => r.t === 'user' ? 'People' : r.t === 'photo' ? 'Photos' : r.t === 'cert' ? 'Certificates' : 'Pages';
      function note(message) {
        const el = box.querySelector('.pz-copy-note');
        if (el) el.textContent = message;
      }
      const hide = () => { if (floating) box.classList.remove('is-open'); act = -1; };
      const showBlocked = () => {
        const mins = Math.max(1, Math.ceil(sbLeft() / 60000));
        rows = []; act = -1;
        box.innerHTML = '<div class="pz-blk"><span class="pz-blk-ic">' + ic('lock', 22) + '</span><b>' + (SB.man ? 'Search is not available right now' : 'Search is paused for ' + mins + ' min') + '</b><p>' + (SB.man ? 'Menus and pages still work. Contact support if you think this is a mistake.' : 'Lots of searches came from this device in a short time. Menus and pages still work.') + '</p>' + (helpEnabled && !aiBlocked ? '<button type="button" class="pz-blk-ai" data-pz-askai>' + aiIcon(16) + 'Ask PhotoZone AI instead</button>' : '') + '</div>';
        if (floating) box.classList.add('is-open');
      };

      const rowHtml = (r, toks, i) => {
        const ty = TY[r.t] || TY.page;
        let icon;
        if (r.t === 'user' && !r.more) {
          const ini = esc((r.l.trim().charAt(0) || '?').toUpperCase());
          icon = '<span class="pz-ri-ic rd">' + (r.av ? '<img src="' + esc(r.av) + '" alt="" width="40" height="40" loading="lazy" decoding="async" data-fb="1" data-i="' + ini + '">' : '<span>' + ini + '</span>') + '</span>';
        } else if (r.th && /^(https:\/\/|\/(?!\/))/.test(r.th)) icon = '<span class="pz-ri-ic"><img src="' + esc(r.th) + '" alt="" width="40" height="40" loading="lazy" decoding="async" data-fb="1" data-i=""></span>';
        else if (r.ai) icon = '<span class="pz-ri-ic pz-ai-ic">' + aiIcon(18) + '</span>';
        else icon = '<span class="pz-ri-ic">' + ic(r.ic || ty.ic, 17) + '</span>';
        const right = r.q ? '<span class="pz-rx" role="button" title="Remove" aria-label="Remove ' + esc(r.l) + ' from recent searches">' + ic('x', 14) + '</span>'
          : (r.max ? '<i class="pz-bdg max">' + ic('crown', 10) + 'Max</i>' : (r.pl === 'plus' ? '<i class="pz-bdg plus">Plus</i>' : (r.pro ? '<i class="pz-bdg pro">' + ic('bolt', 10) + 'Pro</i>' : ''))) + (r.ver ? '<i class="pz-bdg ver" title="Verified">' + ic('check', 11) + '</i>' : '') + (r.tag !== null && !r.q ? '<em>' + esc(r.tag || ty.n) + '</em>' : '');
        const anchor = '<a class="pz-ri ty-' + (r.t === 'user' || TY[r.t] ? r.t : 'page') + (r.cls ? ' ' + r.cls : '') + '" href="' + esc(r.h || '#') + '" data-i="' + i + '">' + icon +
          '<span class="pz-ri-t"><b>' + (r.noHl ? esc(r.l) : hl(r.l, toks)) + '</b>' + (r.s ? '<small>' + esc(r.s) + '</small>' : '') + '</span><span class="pz-ri-r">' + right + '</span></a>';
        if (r.t !== 'user' || r.more) return anchor;
        const label = 'Copy ' + (r.uid ? 'permanent ' : '') + 'profile link for ' + r.l;
        return '<div class="pz-result-person">' + anchor + '<button type="button" class="pz-result-copy" data-copy-profile="' + i + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">Copy link</button></div>';
      };
      const paint = (groups, toks, empty) => {
        rows = []; let h = '';
        const typed = !!input.value.trim();
        groups.forEach(g => {
          const visible = g.rows.filter(r => !typed || filter === 'All' || (category(r) === filter && !r.ask && !r.el && !String(r.cls || '').includes('pz-act')));
          if (!visible.length) return;
          h += '<div class="pz-rg ty-' + g.t + '"><span>' + esc(g.label) + '</span><i class="pz-ln"></i>' + (g.clear ? '<button type="button" class="pz-rclr" data-rclr>Clear all</button>' : '') + '</div>';
          visible.forEach(r => { h += rowHtml(r, toks, rows.length); rows.push(r); });
        });
        const focusedFilter = box.contains(document.activeElement) && document.activeElement.dataset.pzFilter;
        const chips = typed ? '<div class="pz-filterbar" role="group" aria-label="Filter search results">' + filters.map(f =>
          '<button type="button" data-pz-filter="' + f + '" aria-pressed="' + (filter === f) + '">' + f + '</button>').join('') + '</div>' : '';
        box.innerHTML = chips + '<div class="pz-copy-note" role="status" aria-live="polite"></div>' + (h || '<div class="pz-rn">' + empty + '</div>');
        if (focusedFilter) box.querySelector('[data-pz-filter="' + focusedFilter + '"]')?.focus({ preventScroll: true });
        act = -1; if (floating) box.classList.add('is-open');
      };
      const SUG_M = ['cancel subscription', 'change password', 'download my data', 'update payment card', 'upload photo', 'verify certificate', 'find a photographer', 'start free trial', 'notification settings', 'edit my profile', 'delete photo', 'contest results'];
      const SUG_G = ['create an account', 'start free trial', 'how to upload photos', 'verify certificate', 'contact support', 'refund policy', 'what is PhotoZone Cloud', 'become a juror', 'send large files', 'remove background'];
      const idle2 = () => {
        const quick = ['/help/', '/photographers', '/contests', '/certificates/verify', '/membership', '/site/reviews'].map(h => pagesIndex().find(i => i.h === h)).filter(Boolean).map(i => ({ t: i.t, l: i.l, h: i.h, ic: i.ic, s: i.s, noHl: 1 }));
        const sug = (window.PZGSX && PZGSX.sugRows && PZGSX.sugRows()) || (isIn() ? SUG_M : SUG_G).slice().sort(() => Math.random() - .5).slice(0, 5).map(x => ({ t: 'help', l: x, ic: 'search', h: '#', sq: x, noHl: 1, tag: 'Try' }));
        const rv = visits(3).filter(r => !/^\/legal(?:[/?#]|$)/i.test(r.p)).map(r => ({ t: 'page', l: r.t, h: r.p, ic: 'clock', s: rel(r.ts), noHl: 1 }));
        paint([{ t: 'page', label: 'Recent searches', clear: recents().length, rows: recents().map(q => ({ t: 'page', l: q, ic: 'search', h: '#', q, noHl: 1, tag: null })) }, { t: 'help', label: 'Try searching for', rows: sug }, { t: 'page', label: 'Recently visited', rows: rv }, { t: 'page', label: 'Quick links', rows: quick }], [], '');
      };

      const buildBase = (q, toks, remote) => {
        const nq = norm(q), by = { set: [], page: [], help: [], contest: [], team: [] }, groups = [], hits = new Set();
        const sh = new Set(), best = INTENTS.filter(x => !/^\/legal(?:[/?#]|$)/i.test(x[2]) && x[0].test(nq) && (x[4] !== 'g' || !isIn()) && (x[4] !== 'a' || isIn()) && !sh.has(x[2]) && sh.add(x[2])).slice(0, 3), dg = q.replace(/[\s\-]/g, '');
        if (/^\d{10}$/.test(dg)) { hits.add('/certificates/verify/' + dg); hits.add('/help/?q=Invalid+Certificate+ID'); groups.push({ t: 'cert', label: 'Looks like a certificate ID', sc: 97, rows: [{ t: 'cert', l: 'Verify certificate ' + dg, s: 'Open the verification page for this ID', h: '/certificates/verify/' + dg, ic: 'badge', tag: 'Verify', noHl: 1 }, { t: 'help', l: 'Certificate ID not working? Read the guide', s: 'Help Center article', h: '/help/?q=Invalid+Certificate+ID', ic: 'help', tag: 'Help', noHl: 1 }] }); }
        if (best.length) { best.forEach(x => hits.add(x[2])); groups.push({ t: 'page', label: 'Best match', sc: 90, rows: best.map(x => ({ t: 'page', l: x[1], s: 'Quick answer', h: x[2], ic: x[3], tag: 'Go', noHl: 1 })) }); }
        searchLocal(toks).sort((a, b) => b.s - a.s).forEach(x => { const g = by[x.it.t]; if (g && !/^\/legal(?:[/?#]|$)/i.test(x.it.h) && g.length < CAP[x.it.t] && !hits.has(x.it.h)) g.push({ t: x.it.t, l: x.it.l, s: x.it.s, h: x.it.h, ic: x.it.ic, tag: x.it.tag, _s: x.s }); });
        Object.keys(by).filter(k => by[k].length).forEach(k => groups.push({ t: k, label: TY[k].g, rows: by[k], sc: by[k][0]._s }));
        if (remote) {
          if (remote.legal.length) groups.push({ t: 'page', label: 'Legal pages', sc: 25, rows: remote.legal });
          if (remote.cert) groups.push({ t: 'cert', label: TY.cert.g, sc: 99, rows: [{ t: 'cert', l: remote.cert.l, s: remote.cert.s, h: remote.cert.h, noHl: 1 }] });
          if (remote.users.length) {
            const ur = remote.users.map(u => {
              const subtitle = ['@' + u.u];
              if (u.exact && u.uid) subtitle.push('UID ' + u.uid.match(/.{4}/g).join(' '));
              if (u.l) subtitle.push(u.l);
              return {
                t: 'user', l: u.n, s: subtitle.join(' \u00B7 '),
                h: u.uid ? '/profile?uid=' + u.uid : '/@' + encodeURIComponent(u.u),
                exact: u.exact, uid: u.uid, av: u.a, pro: u.p, max: u.m, pl: u.pl || '', ver: u.v, tag: null
              };
            });
            if (remote.more) ur.push({ t: 'user', l: 'See all photographers for \u201C' + q + '\u201D', h: '/photographers?q=' + encodeURIComponent(q), ic: 'arrowr', more: 1, noHl: 1, tag: null });
            const exact = ur.filter(r => r.exact);
            if (exact.length) groups.push({ t: 'user', label: 'Exact profile match', exact: true, rows: exact, sc: 110 });
            groups.push({ t: 'user', label: TY.user.g, rows: ur.filter(r => !r.exact), sc: 5.5 });
          }
        }
        const here2 = pageText().map(it => ({ it, s: scoreHere(it, toks) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).map(x => ({ t: 'here', l: snip(x.it.raw, toks), ic: 'search', h: '#', el: x.it.el }));
        groups.sort((a, b) => b.sc - a.sc);
        if (here2.length) groups.push({ t: 'here', label: TY.here.g, rows: here2 });
        groups.push({ t: 'help', label: 'Keep looking', rows: [{ t: 'help', l: 'Search the Help Center for \u201C' + q + '\u201D', h: '/help/?q=' + encodeURIComponent(q), ic: 'help', noHl: 1, tag: 'Help', cls: 'pz-act' }] });
        return groups;
      };
      // the smart layer (rules, dictionary, typo repair) wraps the base search once navbar-search.js has loaded
      const build = (q, toks, remote) => {
        const groups = window.PZGSX?.build ? window.PZGSX.build(q, toks, remote, buildBase, filter) : buildBase(q, toks, remote);
        // Legal pages come from the current publication, including visibility and search settings.
        return groups.map(g => ({ ...g, rows: g.rows.filter(r => r.legal || !/^\/legal(?:[/?#]|$)/i.test(r.h || '')) }))
          .filter(g => g.rows.length).sort((a, b) => Number(!!b.exact) - Number(!!a.exact));
      };

      const run = () => {
        refreshHelpSwitch();
        if (!stDone) { Promise.race([stat(), new Promise(r => setTimeout(r, 700))]).then(() => { stDone = true; if (document.activeElement === input) run(); }); return; }
        if (sbOn()) { showBlocked(); return; }
        const q = input.value.trim();

        if (!q) { filter = 'All'; clearTimeout(timer); ++seq; idle2(); return; }
        loadIndex().then(() => { if (input.value.trim() === q) paintFor(q, false); });
        paintFor(q, true);
      };
      const paintFor = (q, allowFetch) => {
        if (sbOn()) { showBlocked(); return; }
        const toks = tokens(q), key = q.toLowerCase(), hit = cached(key);
        if (hit && hit.profile_lookup === 'uid' && !hit.users.length && (filter === 'People' || (filter === 'All' && !hit.cert))) {
          paint([], toks, 'No public profile found for this UID.');
          return;
        }
        const groups = build(q, toks, hit);
        const ai = { t: 'help', label: 'Ask AI', rows: [{ t: 'help', l: 'Ask PhotoZone AI', s: 'Get an answer from the Help Center and our policies', h: '#', ask: true, ai: 1, noHl: 1, cls: 'pz-act pz-aiRow', tag: 'AI' }] };
        if (helpEnabled && !aiBlocked) {
          if (groups.some(g => g.rows.some(r => !String(r.cls || '').includes('pz-act')))) groups.push(ai);
          else groups.unshift(ai);
        }
        paint(groups, toks, 'No matches for \u201C' + esc(q) + '\u201D');
        if (!allowFetch || q.length < 2 || hit) return;
        clearTimeout(timer);
        const my = ++seq;
        timer = setTimeout(() => {
          lookup(q).then(() => { if (my === seq && input.value.trim() === q) paintFor(q, false); })
            .catch(err => { if (err.name !== 'AbortError' && input.value.trim() === q) note('Online results are temporarily unavailable.'); });
        }, 140);
      };
      let kt = 0; const wrapEl = input.parentNode, neon = () => { wrapEl.classList.toggle('is-typing', !sbOn() && !!input.value.trim() && document.activeElement === input); wrapEl.classList.add('pz-key'); clearTimeout(kt); kt = setTimeout(() => wrapEl.classList.remove('pz-key'), 140); };
      input.addEventListener('input', neon); input.addEventListener('focus', neon); input.addEventListener('blur', () => wrapEl.classList.remove('is-typing'));
      input.addEventListener('input', run);
      if (floating) input.addEventListener('focus', run);
      input.addEventListener('keydown', async (e) => {
        let els = [...box.querySelectorAll('.pz-ri')];
        if (e.key === 'Escape') { if (floating) { hide(); input.blur(); } return; }
        if (e.key === 'Enter' && !e.isComposing && act < 0 && input.value.trim().length >= 2 && !sbOn()) {
          e.preventDefault();
          const submitted = input.value.trim(), selected = filter;
          if (!cached(submitted.toLowerCase()) || (selected === 'Photos' && !els.length)) {
            clearTimeout(timer);
            try {
              await lookup(submitted);
              if (selected === 'Photos') { await needSX(); await window.PZGSX?.settle(submitted); }
            } catch (err) {
              if (err.name !== 'AbortError' && input.value.trim() === submitted) note('Search could not finish. Try again.');
              return;
            }
            if (input.value.trim() !== submitted || filter !== selected || document.activeElement !== input || sbOn()) return;
            paintFor(submitted, false); els = [...box.querySelectorAll('.pz-ri')];
          }
        }
        if (!els.length || e.isComposing) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          act = e.key === 'ArrowDown' ? (act + 1) % els.length : (act - 1 + els.length) % els.length;
          els.forEach((x, i) => x.classList.toggle('is-act', i === act));
          els[act].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') { e.preventDefault(); els[act >= 0 ? act : 0].click(); }
      });
      box.addEventListener('click', (e) => {
        if (e.target.closest('[data-pz-askai]')) { e.preventDefault(); closeAll(); hide(); openHelpChat(''); return; }
        if (sbOn()) { e.preventDefault(); e.stopPropagation(); return; }
        const tab = e.target.closest('[data-pz-filter]');
        if (tab) { e.stopPropagation(); filter = tab.dataset.pzFilter; run(); return; }
        const copy = e.target.closest('[data-copy-profile]');
        if (copy) {
          const row = rows[Number(copy.dataset.copyProfile)];
          if (!row || row.t !== 'user') return;
          const url = 'https://photozonegraphy.com' + (row.uid ? '/profile?uid=' + row.uid : row.h);
          const copied = () => note(row.uid ? 'Permanent profile link copied.' : 'Profile link copied.');
          const fallback = () => {
            const text = document.createElement('textarea'); text.value = url;
            text.style.position = 'fixed'; text.style.opacity = '0'; document.body.appendChild(text); text.select();
            let ok = false; try { ok = document.execCommand('copy'); } catch (err) { } text.remove(); copy.focus();
            if (ok) copied(); else window.prompt('Copy this profile link', url);
          };
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(copied, fallback); else fallback();
          return;
        }
        if (e.target.closest('[data-rclr]')) { e.preventDefault(); store.del(K.recent); run(); return; }
        const a = e.target.closest('.pz-ri'); if (!a) return;
        const r = rows[+a.dataset.i]; if (!r) return;
        if (e.target.closest('.pz-rx')) { e.preventDefault(); e.stopPropagation(); store.set(K.recent, recents().filter(x => x !== r.q)); run(); input.focus(); return; }
        if (r.sq) { e.preventDefault(); input.value = r.sq; input.dispatchEvent(new Event('input')); input.focus(); return; }
        if (r.q) { e.preventDefault(); input.value = r.q; run(); input.focus(); return; }
        const submitted = input.value.trim();
        if (r.ask) {
          e.preventDefault();
          if (verifying || !submitted) return;
          verifying = true;
          (async () => {
            try {
              // A real result chosen by Enter keeps its original navigation. Before automatic
              // fallback, finish local, member/certificate and photo lookups for this query.
              if (a.dataset.i === '0') {
                await Promise.all([loadIndex(), needSX()]);
                if (!IDX.items.length || !window.PZGSX?.settle) throw Error('Search is still loading.');
                await lookup(submitted);
                await window.PZGSX.settle(submitted);
                if (input.value.trim() !== submitted) return;
                paintFor(submitted, false);
                if (rows[0] && !rows[0].ask) { input.focus(); return; }
              }
              if (input.value.trim() === submitted) {
                recordHelpSearch(submitted); closeAll(); hide(); openHelpChat(submitted);
              }
            } catch (err) {
              if (input.value.trim() === submitted) {
                const note = document.createElement('div'); note.setAttribute('role', 'status');
                note.textContent = 'Search could not finish. Try again or open the Help Center.'; box.prepend(note);
              }
            } finally { verifying = false; }
          })();
          return;
        }
        saveRecent(input.value.trim());
        if (r.el) { e.preventDefault(); closeAll(); hide(); flash(r.el); return; }
        if (String(r.h).charAt(0) === '#') closeAll();
      });
      return { run, hide, showBlocked };
    };

    const dInput = header.querySelector('#pzSi'), dBox = header.querySelector('#pzSr');
    const dS = makeSearch(dInput, dBox, true);
    mS = makeSearch(sov.querySelector('#pzSovI'), sov.querySelector('#pzSovR'), false);
    sbUi();
    dInput.addEventListener('focus', () => { idle(loadIndex); needSX(); stat(); }, { once: true });
    dInput.parentNode.addEventListener('pointerenter', stat, { once: true }); dInput.addEventListener('focus', () => idle(pageText));
    const PH = ['Search pages, certificates, help, settings and people', 'Try \u201Ccancel subscription\u201D', 'Paste a certificate ID to verify it', 'Try \u201Cupload photo\u201D', 'Find a photographer by name', 'Try \u201Cchange password\u201D', 'Ask \u201Chow do I create an account?\u201D', 'Try \u201Cfree trial\u201D', 'Search the Help Center', 'Try \u201Cdownload my data\u201D', 'Looking for a jury member?', 'Try \u201Cupdate payment card\u201D', 'Search contests and winners', 'Try \u201Ccontact support\u201D']; let phi = 0;
    const PA = ['Ask AI: \u201CHow do I get my certificate?\u201D', 'AI search is on. Ask a question', 'Ask AI about contests, plans or policies', 'Ask AI: \u201CWhich lens is best for portraits?\u201D'];
    setInterval(() => { if (document.hidden || document.activeElement === dInput || dInput.value || sbOn()) return; phi++; dInput.placeholder = (helpEnabled && !aiBlocked && phi % 3 === 0) ? PA[(phi / 3) % PA.length] : PH[phi % PH.length]; }, 2800);
    document.addEventListener('click', (e) => { if (!header.contains(e.target)) closeAllDd(); if (!dInput.parentNode.contains(e.target)) dS.hide(); });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (window.innerWidth >= 1024 && !isCloudApp) { dInput.focus(); dInput.select(); } else openLayer('sov'); }
      else if (e.key === 'Escape') { closeAll(); closeAllDd(); dS.hide(); }
    });

    /* ═════════ SIDEBAR (tablets and larger). Open by default; the arrow hides it completely and a "Menu" button brings it back ═════════ */
    Side = (function () {
      let wasShown = false, openT = 0, animT = 0, root = null, tab = null, sbScrim = null, fly = null, flyT = 0, groups = [], subs = [], subActive = '', sio = null, openG = new Set(Array.isArray(sess.get(K.open)) ? sess.get(K.open) : []), seeded = false, tOpen = false, query = '';
      const enough = () => window.innerWidth >= 768, wide = () => window.innerWidth >= 1024;
      const folded = () => wide() ? localStorage.getItem(K.fold) === '1' : !tOpen;   // desktop: open unless YOU closed it; tablet overlay: closed until opened
      const allowed = () => window.top === window.self && !QUIET.test(location.pathname) && !/^\/clients(\/|$)/i.test(location.pathname) && enough() && !(U.user && U.user.enabled === false);
      const n2 = (h) => String(h || '').split('?')[0].replace(/\/+$/, '').toLowerCase().replace(/_/g, '-') || '/';

      const build = () => {
        const me = isIn() ? U.user : null, g = [{ id: 'home', label: 'Home', h: '/', exact: true, ic: 'home' }];
        if (me) g.push({ id: 'account', label: 'My account', ic: 'user', items: accountLinks().map(l => ({ l: l.l, h: l.h, mine: l.ic === 'user', ch: l.ch })) });
        NAV.forEach(n => g.push({ id: n.id, label: n.title, ic: GICON[n.id] || 'grid', items: n.links.map(l => ({ l: l.l, h: l.h, ch: l.ch, sep: l.sep })) }));
        if (me && me.areas && me.areas.length) {
          const A = me.areas, it = [];
          if (A.indexOf('queue') > -1) it.push({ l: 'Moderation Queue', h: '/admin_queue' });
          if (A.indexOf('visuals') > -1) it.push({ l: 'Visuals Queue', h: '/admin_visuals_queue' });
          if (A.indexOf('reports') > -1) it.push({ l: 'Reports', h: '/admin_reports' });
          if (A.indexOf('dashboard') > -1) it.push({ l: 'Dashboard', h: '/admin/' });
          if (A.indexOf('contests') > -1) it.push({ l: 'Merit List', h: '/admin/admin_merit' });
          if (A.indexOf('contact') > -1) it.push({ l: 'Contact', h: '/admin/admin_contact' });
          if (A.indexOf('dashboard') === -1) it.push({ l: 'All admin panels', h: '/admin/' });
          if (it.length) g.push({ id: 'admin', label: (me.role === 'admin' || me.role === 'moderator') ? 'Admin' : 'Review', ic: 'shield', items: it });
        }
        return g;
      };
      const walk = (arr, out) => { arr.forEach(n => { out.push(n); walk(tkids(n), out); }); return out; };
      const findActive = () => {
        const p = n2(here()), me = isIn() ? U.user : null; let best = null, bs = 0;
        groups.forEach(g => walk(g.items || [g], []).forEach(n => {
          let s = 0; const h = n2(n.h);
          if (n.mine) { const m = here().match(/^\/@([^\/]+)/i); if (m && me && decodeURIComponent(m[1]).toLowerCase() === String(me.username || '').toLowerCase()) s = 1000; }
          else if (h === p) s = 900 + h.length; else if (!n.exact && h !== '/' && p.startsWith(h + '/')) s = 300 + h.length;
          if (s && String(n.h).indexOf('?') > -1 && location.search.indexOf(String(n.h).split('?')[1]) < 0) s = 0;
          if (s > bs) { bs = s; best = { g, n }; }
        }));
        return best;
      };
      const filt = (nodes, q) => nodes.map(n => { if (n.l.toLowerCase().indexOf(q) > -1) return n; const f = filt(tkids(n), q); return f.length ? Object.assign({}, n, { kk: f }) : null; }).filter(Boolean);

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
        const nv = root.querySelector('.pzsb-nav'), top = nv.scrollTop, q = query.trim().toLowerCase(), pinList = pinned(), pins = new Set(pinList.map(x => x.p)), os = openSet(), a = findActive();
        if (!seeded && U.ready) { seeded = true; if (sess.get(K.open) === null) { openG.add(groups.some(g => g.id === 'account') ? 'account' : 'more'); if (a && a.g.items) openG.add(a.g.id); } }
        if (q) needHelp();
        const subHtml = subs.length ? '<div class="pzsb-sub">' + subs.map(s => '<a class="pzsb-s" href="#' + esc(s.key) + '" data-k="' + esc(s.key) + '">' + esc(s.label) + '</a>').join('') + '</div>' : '';
        let h = '';
        if (!q && pinList.length) h += '<div class="pzsb-lbl">Pinned</div>' + pinList.map(x => '<div class="pzsb-row"><a class="pzsb-l is-pinned" href="' + esc(x.p) + '">' + esc(x.t) + '</a><button type="button" class="tr-pin is-on" data-pin="' + esc(x.p) + '" data-t="' + esc(x.t) + '">Unpin</button></div>').join('');
        if (!q) {
          const rec = visits(4);
          if (rec.length) h += '<div class="pzsb-lbl">Recently visited<button type="button" class="pzsb-clr" data-clear="1">Clear</button></div>' + rec.map(r => '<a class="pzsb-r" href="' + esc(r.p) + '"><span class="pzsb-rt">' + esc(r.t) + '</span><span class="pzsb-rp">' + esc(rel(r.ts)) + '</span></a>').join('');
          h += '<div class="pzsb-lbl">Menu</div>';
        }
        groups.forEach(g => {
          if (!g.items) {
            if (q && g.label.toLowerCase().indexOf(q) < 0) return;
            h += '<a class="pzsb-top1' + (a && a.n === g ? ' is-active' : '') + '" href="' + esc(g.h) + '"><span class="pzsb-gi0">' + ic(g.ic, 16) + '</span>' + esc(g.label) + '</a>';
            if (g.id === 'home') {   // the two main services, always one tap away
              [['PhotoZone Cloud', '/cloud', 'cloud'], ['PhotoZone Transfer', '/transfer/create', 'send']].forEach(function (x) {
                if (q && x[0].toLowerCase().indexOf(q) < 0) return;
                h += '<a class="pzsb-top1' + (n2(here()).indexOf(n2(x[1]).split('/').slice(0, 2).join('/')) === 0 ? ' is-active' : '') + '" href="' + x[1] + '"><span class="pzsb-gi0">' + ic(x[2], 16) + '</span>' + x[0] + '</a>';
              });
            }
            return;
          }
          const items = q ? (g.label.toLowerCase().indexOf(q) > -1 ? g.items : filt(g.items, q)) : g.items;
          if (!items.length) return;
          const open = q ? true : openG.has(g.id);
          h += '<div class="pzsb-g' + (open ? ' is-open' : '') + '" data-g="' + esc(g.id) + '"><button type="button" class="pzsb-gh" aria-expanded="' + open + '"><span class="pzsb-gi0">' + ic(g.ic, 16) + '</span><span class="t">' + esc(g.label) + '</span><span class="pzsb-n">' + (g.id === 'tools' ? g.items.filter(item => item.h !== '/tools').length : g.items.length) + '</span><i class="pzsb-caret" aria-hidden="true"></i></button><div class="pzsb-gc"><div class="pzsb-gi">' +
            treeHtml(items, { os, pin: true, pins, force: !!q, afterN: (!q && a && a.g === g) ? a.n : null, afterHtml: subHtml }) + '</div></div></div>';
        });
        nv.innerHTML = h || '<p class="pzsb-none">Nothing matches \u201C' + esc(query) + '\u201D.</p>';
        nv.scrollTop = keepScroll ? top : (parseInt(sessionStorage.getItem(K.scroll), 10) || 0);
        mark();
        root.querySelector('.pzsb-rail').innerHTML = groups.map(g => g.items
          ? '<button type="button" class="pzsb-rb' + (a && a.g === g ? ' is-active' : '') + '" data-rail="' + esc(g.id) + '" aria-label="' + esc(g.label) + '">' + ic(g.ic, 19) + '</button>'
          : '<a class="pzsb-rb' + (a && a.n === g ? ' is-active' : '') + '" href="' + esc(g.h) + '" data-tip="' + esc(g.label) + '" aria-label="' + esc(g.label) + '">' + ic(g.ic, 19) + '</a>').join('')
          + '<button type="button" class="pzsb-rb pzsb-fold" data-fold="1" data-tip="Expand ( [ )" aria-label="Expand sidebar">' + ic('arrowr', 18) + '</button>';
      }
      /* small modal opened by "More" in the sidebar footer: the other services, and Sign out */
      function openMore() {
        if (document.querySelector('.pzsb-mm-bg')) return;
        const item = (href, icon, title, sub) => '<a href="' + href + '">' + ic(icon, 18) + '<span>' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span></a>';
        const bg = document.createElement('div'); bg.className = 'pzsb-mm-bg';
        bg.innerHTML = '<div class="pzsb-mm" role="dialog" aria-label="More from PhotoZone"><h3>More from PhotoZone</h3>' +
          item('/cloud', 'cloud', 'PhotoZone Cloud', 'Store and share your files') +
          item('/transfer/create', 'send', 'PhotoZone Transfer', 'Send large files') +
          item('/cloud#/hosting', 'globe', 'PhotoZone Hosting', 'Put a site online') +
          item('/cloud#/codespace', 'file', 'Codespace', 'Write and run code') +
          item('/membership', 'crown', 'Membership and pricing', 'Plans and Pro features') +
          item('/help/', 'help', 'Help', 'Guides and support') +
          '<hr><button type="button" data-pzg-logout="1">' + ic('logout', 18) + '<span>Sign out</span></button></div>';
        const close = () => { bg.remove(); document.removeEventListener('keydown', onKey, true); };
        const onKey = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
        bg.addEventListener('click', (ev) => { if (ev.target === bg || ev.target.closest('a[href]')) close(); });
        document.addEventListener('keydown', onKey, true);
        document.body.appendChild(bg);
        const first = bg.querySelector('a'); if (first) first.focus();
      }
      function foot() {
        if (!root) return;
        const el = root.querySelector('.pzsb-foot'), hd = root.querySelector('.pzsb-hi');
        if (!U.ready) { el.innerHTML = ''; return; }
        if (!isIn()) {
          hd.innerHTML = '<span>' + esc(GR.sidebar || 'Welcome') + '</span><b>PhotoZone</b>';
          el.innerHTML = '<div class="pzsb-tools"><a href="/photographers">Photographers</a><button type="button" data-act="top">Back to top</button></div><div class="pzsb-guest"><a class="pz-btn pz-btn-p" href="/auth/signup">Create a free account</a><a class="pz-btn" href="/auth/login">Sign in</a></div>';
          return;
        }
        const u = U.user, name = u.fullName || u.username || 'Account', ini = esc(name.trim().charAt(0).toUpperCase());
        hd.innerHTML = '<span>' + esc(hi('sidebar')) + ',</span><b>' + esc(first()) + '</b>';
        const av = u.avatar ? '<img class="pzsb-av" src="' + esc(u.avatar) + '" alt="" width="42" height="42" decoding="async" data-fb="1" data-i="' + ini + '">' : '<span class="pzsb-av pzsb-av-i">' + ini + '</span>';
        el.innerHTML = (u.plan !== 'pro' && u.plan !== 'max' ? '<a class="pzsb-up" href="/membership"><b>Go Pro</b><span>Transfer, Cloud and bigger uploads</span><i>Try it free for 7 days</i></a>' : '') +
          '<div class="pzsb-tools"><a href="/upload_image">Upload photo</a><button type="button" data-act="top">Back to top</button></div>' +
          '<div class="pzsb-card"><a class="pzsb-me" href="' + esc(profileHref()) + '">' + av + '<span class="pzsb-who"><b>' + esc(name) + '</b><span class="pzsb-pills">' + sbPills(u) + (u.team ? '<span class="pzsb-pill is-team" title="Part of the PhotoZone team">' + esc(u.team) + ' team</span>' : '') + '</span></span></a>' +
          '<div class="pzsb-ua"><a href="/user/settings">Settings</a><button type="button" data-act="more" aria-haspopup="dialog">More</button></div></div>';
      }

      /* collapsed rail: hover an icon and its menu opens to the right; click pins it open until you click elsewhere */
      const showFly = (btn) => {
        clearTimeout(flyT);
        const g = groups.find(x => x.id === btn.getAttribute('data-rail')); if (!g || !fly) return;
        if (g.id === 'help') needHelp();
        fly.innerHTML = '<div class="pzsb-fh">' + esc(g.label) + '</div>' + treeHtml(g.items, { os: openSet(), pin: false });
        fly.dataset.g = g.id; fly.classList.add('is-on');
        const rr = root.getBoundingClientRect(), br = btn.getBoundingClientRect();
        fly.style.top = Math.max(6, Math.min(br.top - rr.top - 4, rr.height - fly.offsetHeight - 8)) + 'px';
        root.querySelectorAll('.pzsb-rb.is-fly').forEach(x => x.classList.remove('is-fly')); btn.classList.add('is-fly');
      };
      const hideFly = (delay) => {
        clearTimeout(flyT);
        if (!fly || fly.dataset.pin === '1') return;
        flyT = setTimeout(() => { fly.classList.remove('is-on'); if (root) root.querySelectorAll('.pzsb-rb.is-fly').forEach(x => x.classList.remove('is-fly')); }, delay == null ? 200 : delay);
      };
      function layout() {
        if (!root) return;
        const f = folded(), show = !f, rail = false;
        root.classList.toggle('is-show', show); root.classList.toggle('is-rail', rail);
        document.documentElement.classList.toggle('pzsb-open', wide() && !f);
        document.documentElement.classList.toggle('pzsb-rail', rail);
        tab.classList.toggle('is-gone', show);
        if (root.dataset.ready && show !== wasShown) {
          document.documentElement.classList.add('pzsb-anim'); clearTimeout(animT); animT = setTimeout(() => document.documentElement.classList.remove('pzsb-anim'), 450);
          if (show) { root.classList.add('is-opening'); clearTimeout(openT); openT = setTimeout(() => root.classList.remove('is-opening'), 950); }
        }
        wasShown = show; root.dataset.ready = '1';
        if (fly && !rail) { fly.dataset.pin = ''; fly.classList.remove('is-on'); }
        if (sbScrim) { sbScrim.remove(); sbScrim = null; }
        if (!wide() && !f) { sbScrim = document.createElement('div'); sbScrim.className = 'pzsb-scrim'; sbScrim.addEventListener('click', () => setFold(true)); document.body.appendChild(sbScrim); }
      }
      const setFold = (v) => { if (wide()) { try { localStorage.setItem(K.fold, v ? '1' : '0'); } catch (e) { } } else tOpen = !v; layout(); };

      function mount() {
        if (root || !allowed()) return;
        root = document.createElement('aside'); root.className = 'pzsb'; root.setAttribute('aria-label', 'Site navigation');
        root.innerHTML = '<div class="pzsb-rail"></div><div class="pzsb-panel"><div class="pzsb-head"><div class="pzsb-top"><div class="pzsb-hi"><span>Explore</span><b>PhotoZone</b></div><button type="button" class="pzsb-fold" data-fold="1" title="Collapse ( [ )" aria-label="Collapse sidebar">' + ic('arrowr', 15).replace('<svg ', '<svg style="transform:rotate(180deg)" ') + '</button></div><input class="pzsb-find" type="search" placeholder="Find a page   ( / )" aria-label="Find a page" autocomplete="off"></div><nav class="pzsb-nav" aria-label="Pages"></nav><div class="pzsb-foot"></div></div><div class="pzsb-fly" role="menu"></div>';
        fly = root.querySelector('.pzsb-fly');
        tab = document.createElement('button'); tab.type = 'button'; tab.className = 'pzsb-tab'; tab.innerHTML = ic('menu', 16) + 'Menu'; tab.setAttribute('aria-label', 'Open navigation');
        if (isCloudApp) tab.style.zIndex = '2000';   // Cloud has its own sticky toolbar and sidebar: the Menu tab must stay above them whatever the page CSS says
        document.body.appendChild(root); document.body.appendChild(tab);
        tab.addEventListener('click', () => setFold(false));
        let rq = 0; root.querySelector('.pzsb-find').addEventListener('input', function () { query = this.value; cancelAnimationFrame(rq); rq = requestAnimationFrame(() => render(true)); });
        root.querySelector('.pzsb-nav').addEventListener('scroll', function () { try { sessionStorage.setItem(K.scroll, this.scrollTop); } catch (e) { } }, { passive: true });
        root.addEventListener('mouseover', (e) => {
          if (!root.classList.contains('is-rail')) return;
          const b = e.target.closest('.pzsb-rb[data-rail]');
          if (b) showFly(b); else if (e.target.closest('.pzsb-fly')) clearTimeout(flyT); else if (e.target.closest('.pzsb-rb')) hideFly(0);
        });
        root.addEventListener('mouseout', (e) => { if (e.target.closest('.pzsb-rb[data-rail],.pzsb-fly') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.pzsb-rb[data-rail],.pzsb-fly'))) hideFly(); });
        root.addEventListener('click', (e) => {
          if (e.target.closest('[data-fold]')) { setFold(!folded()); return; }
          const rb = e.target.closest('[data-rail]');
          if (rb) { if (fly.dataset.pin === '1' && fly.dataset.g === rb.getAttribute('data-rail')) { fly.dataset.pin = ''; hideFly(0); } else { showFly(rb); fly.dataset.pin = '1'; } return; }
          const gh = e.target.closest('.pzsb-gh');
          if (gh) {
            const g = gh.parentNode, id = g.getAttribute('data-g'), now = g.classList.toggle('is-open');
            gh.setAttribute('aria-expanded', String(now));
            if (now) { openG.add(id); if (id === 'help') needHelp(); } else openG.delete(id);
            sess.set(K.open, [...openG]); return;
          }
          const pin = e.target.closest('.tr-pin'); if (pin) { togglePin(pin.getAttribute('data-pin'), pin.getAttribute('data-t')); render(true); renderDrawer(); return; }
          if (e.target.closest('[data-clear]')) { store.del(K.visits); render(true); return; }
          if (e.target.closest('[data-act="top"]')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
          if (e.target.closest('[data-act="more"]')) { openMore(); return; }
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
        clearTimeout(openT);
        clearTimeout(flyT);
        clearTimeout(animT);
        document.documentElement.classList.remove('pzsb-anim');
        root.remove(); tab.remove(); if (sbScrim) sbScrim.remove();
        root = tab = sbScrim = fly = null;
        document.documentElement.classList.remove('pzsb-open', 'pzsb-rail');
      }
      document.addEventListener('click', (e) => { if (fly && fly.dataset.pin === '1' && !e.target.closest('.pzsb-fly,.pzsb-rb[data-rail]')) { fly.dataset.pin = ''; hideFly(0); } });
      document.addEventListener('keydown', (e) => {
        if (!root) return;
        const typing = !!e.composedPath().some(el => el?.matches?.('textarea,[data-prompt-host]')) || /input|textarea|select/i.test((document.activeElement || {}).tagName || '') || (document.activeElement && document.activeElement.isContentEditable);
        if (e.key === 'Escape') { if (fly) { fly.dataset.pin = ''; hideFly(0); } if (!wide() && !folded()) setFold(true); }
        else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
          if (e.key === '[') setFold(!folded());
          else if (e.key === '/' && !folded()) { e.preventDefault(); root.querySelector('.pzsb-find').focus(); }
        }
      });
      document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.settings-nav-item')) setTimeout(mark, 30); }, true);
      let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!allowed()) unmount(); else if (!root) mount(); else layout(); }, 120); }, { passive: true });
      const redo = () => { if (!root) return; groups = build(); render(true); foot(); if (fly && fly.classList.contains('is-on')) { const b = root.querySelector('[data-rail="' + fly.dataset.g + '"]'); if (b) showFly(b); } };
      return {
        init() { if (allowed()) { if (wide() && !folded()) document.documentElement.classList.add('pzsb-open'); mount(); } },   // reserve the space first: no page jump
        sync() { if (!allowed()) unmount(); else if (!root) mount(); else redo(); },
        refresh: redo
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
      aiRelease: "navbar-ai-5", openPhotos: mode => openHelpChat("", false, mode || "queue"), openAI: (q) => openHelpChat(q || ''),
      closeAI: () => { if (aiUI && aiUI.isOpen()) aiUI.close(); }, setAction(c) {
        if (!c || (typeof c.onClick !== 'function' && !/^\/(?!\/)/.test(c.href || ''))) return;
        ACTION = { label: String(c.label || 'Action').slice(0, 24), short: String(c.short || c.label || 'Action').slice(0, 10), ic: P[c.icon] ? c.icon : 'plus', fn: typeof c.onClick === 'function' ? c.onClick : null, h: typeof c.onClick === 'function' ? '' : c.href };
        renderAll();
      },
      clearAction() { ACTION = null; renderAll(); },
      sx: {   // what js/navbar-search.js needs from the navbar
        norm, tokens, searchLocal, INTENTS, setBlock: sbSet, clearBlock: sbClear, status: stat, hasIcon: (n) => !!P[n], isIn: () => isIn(), user: () => U.user,
        items: () => pagesIndex().concat(IDX.items),
        inputs: () => ({ d: dInput, dBox, m: sov.querySelector('#pzSovI'), mBox: sov.querySelector('#pzSovR') }),
        repaint: () => { if (document.activeElement === dInput) dS.run(); else if (sov.classList.contains('is-on')) mS.run(); }
      }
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
    /* One way to ask for a sign-in: PZGAuth.require() opens the same popup as the navbar buttons (no page change, the page reloads signed in).
       Page scripts use it for "log in to like / follow / comment"; anything that still navigates to /auth/login on its own is caught below. */
    const isLoginUrl = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin && x.pathname.replace(/\/+$/, '') === '/auth/login'; } catch (_) { return false; } };
    const openLogin = (ctx, fallback) => nudge().then(() => { const n = window.PZGLoginNudge; (n.show || n.open).call(n, typeof ctx === 'string' ? ctx : undefined); }).catch(() => location.assign(fallback || '/auth/login'));
    window.PZGAuth = { require: (ctx) => { if (U.ready && isIn()) return Promise.resolve(); return openLogin(ctx, '/auth/login?redirect=' + encodeURIComponent(location.pathname + location.search)); }, isLoginUrl };
    if (window.navigation && typeof window.navigation.addEventListener === 'function' && location.pathname.replace(/\/+$/, '') !== '/auth/login') {
      window.navigation.addEventListener('navigate', (e) => {   // location.href = '/auth/login', location.assign(...), forms and old inline scripts
        if (!e.cancelable || e.downloadRequest !== null || e.navigationType === 'traverse' || e.formData) return;
        if (!isLoginUrl(e.destination.url) || (U.ready && isIn())) return;
        e.preventDefault(); openLogin(undefined, e.destination.url);
      });
    }
    idle(() => { if (!isIn() && U.ready) nudge().catch(() => { }); });
    if (!/^\/(upload_image|cloud|auth|checkout|buy-package|admin)(\/|$|\.)|\/admin_[a-z_]+/i.test(location.pathname) && !document.querySelector('script[src*="/js/upload-wizard.js"]')) idle(() => loadScript('https://cdn.photozonegraphy.com/js/upload-wizard.js?v=vision7').catch(() => { }));
    /* Google Analytics (GA4). One loader for every page that uses this navbar, so pages no longer carry their own tag. Not loaded in admin. */
    if (!window.__pzgGa && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]') && !/^\/admin(\/|$)|\/admin_[a-z_]+/i.test(location.pathname)) {
      window.__pzgGa = 1;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', 'G-DVKVBZX3RD');
      loadScript('https://www.googletagmanager.com/gtag/js?id=G-DVKVBZX3RD').catch(() => { });
    }
    if (!window.__pzgAnalytics && !document.querySelector('script[src*="/js/analytics.js"]') && !/^\/admin(\/|$)|\/admin_[a-z_]+/i.test(location.pathname)) loadScript('https://cdn.photozonegraphy.com/js/analytics.js').catch(() => { });
    const isContactPage = /^\/contact(?:\.php)?\/?$/.test(location.pathname);
    if (isContactPage && !window.__pzgLc && !document.querySelector('script[src*="/js/livechat.js"]')) {
      idle(() => loadScript('https://cdn.photozonegraphy.com/js/livechat.js?v=20261210a').catch(() => { }));
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Remote help: a page that has no presence script still picks up a running session (see rc-member.js) */
(function () { try { if (window.PZGRc || !(sessionStorage.getItem('pzg_rc') || sessionStorage.getItem('pzg_rc_ask'))) return; var s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/rc-member.js?v=20261210k'; s.async = true; (document.head || document.documentElement).appendChild(s); } catch (e) { } })();

/* Signed in from the login nudge on the public homepage: say that signed-in members go to Home, and go there in 10 seconds unless the member stays. */
(function () {
  try {
    var t = sessionStorage.getItem('pzg_ln'); if (!t) return;
    var p = location.pathname; if (p !== '/' && p !== '/index' && p !== '/index.php') return;
    sessionStorage.removeItem('pzg_ln');
    if (Date.now() - (+t) > 120000) return;
    var left = 10, timer = null, go = function () { location.href = '/home'; };
    var css = document.createElement('style');
    css.textContent = '.pz-ln{position:fixed;z-index:2147483000;left:50%;top:calc(var(--pz-h,64px) + 12px);transform:translateX(-50%);width:min(580px,calc(100vw - 20px));background:#fff;color:#141714;border:1px solid #e5e7e5;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.14);padding:14px 16px;font:500 14.5px/1.45 var(--pz-font,Manrope,system-ui,sans-serif);display:flex;align-items:center;gap:14px;flex-wrap:wrap}.pz-ln p{margin:0;flex:1 1 240px}.pz-ln b{font-variant-numeric:tabular-nums}.pz-ln div{display:flex;gap:8px;flex:0 0 auto}.pz-ln button{font:inherit;font-weight:700;font-size:13.5px;padding:8px 14px;border-radius:8px;border:1px solid #d5d9d5;background:#fff;color:#141714;cursor:pointer}.pz-ln button.go{background:#0b7a4c;border-color:#0b7a4c;color:#fff}@media(max-width:520px){.pz-ln div{width:100%}.pz-ln button{flex:1}}';
    var el = document.createElement('div'); el.className = 'pz-ln'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Signed in');
    el.innerHTML = '<p>You are signed in. Signed-in members are taken to their Home page, so we will go there in <b id="pzLnN">10</b> seconds.</p><div><button type="button" class="go" data-a="go">Go now</button><button type="button" data-a="stay">Don’t go</button></div>';
    var stop = function () { clearInterval(timer); el.remove(); css.remove(); };
    el.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-a') === 'go') { clearInterval(timer); go(); } else stop(); });
    var show = function () {
      document.head.appendChild(css); document.body.appendChild(el);
      timer = setInterval(function () { left--; var n = el.querySelector('#pzLnN'); if (n) n.textContent = Math.max(0, left); if (left <= 0) { clearInterval(timer); go(); } }, 1000);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  } catch (e) { }
})();

/* Scroll lock for photo windows. When a gallery, curated, profile or merit window opens, the page behind must not move, also not when the
   window's own content reaches its end and a swipe or wheel turn "chains" into the page. The pages mark an open window in different ways
   (body overflow hidden, html.pzv-open, body.pv-lock), so one watcher fixes the page in place for all of them and puts it back on close. */
(function () {
  try {
    if (window.__pzScrollLock) return; window.__pzScrollLock = true;
    var d = document, de = d.documentElement, locked = false, y = 0;
    function wanted() { var b = d.body; return !!b && (b.style.overflow === 'hidden' || de.classList.contains('pzv-open') || b.classList.contains('pv-lock') || de.classList.contains('pz-lock')); }
    function apply() {
      var w = wanted(); if (w === locked || !d.body) return; var b = d.body;
      if (w) {
        locked = true; y = window.pageYOffset || de.scrollTop || 0;
        var gap = window.innerWidth - de.clientWidth;
        b.style.position = 'fixed'; b.style.top = (-y) + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
        if (gap > 0) b.style.paddingRight = gap + 'px';
        de.style.overscrollBehavior = 'none';
      } else {
        locked = false;
        b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = ''; b.style.paddingRight = '';
        de.style.overscrollBehavior = '';
        var sb = de.style.scrollBehavior; de.style.scrollBehavior = 'auto'; window.scrollTo(0, y); de.style.scrollBehavior = sb;
      }
    }
    function start() {
      var mo = new MutationObserver(apply);
      mo.observe(d.body, { attributes: true, attributeFilter: ['style', 'class'] });
      mo.observe(de, { attributes: true, attributeFilter: ['class'] });
      apply();
    }
    if (d.body) start(); else d.addEventListener('DOMContentLoaded', start);
  } catch (e) { }
})();
