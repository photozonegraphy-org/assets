/* A sign-in from the nudge on the public homepage: remember it, so the page can tell the member about the 10-second move to Home (see navbar.js). */
function pzgNudgeLoggedIn() { try { var p = location.pathname; if (p === '/' || p === '/index' || p === '/index.php') { sessionStorage.setItem('pzg_ln', String(Date.now())); document.cookie = 'pzg_ln=1; path=/; max-age=120; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } } catch (e) { } }
/**
 * login-nudge.js  (PhotoZone Graphy)   v4: page-aware wording, per-page frequency, social links
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/login-nudge.js
 *   <script src="https://cdn.photozonegraphy.com/js/login-nudge.js" defer></script>
 *
 * This file renders the login UI and calls PhotoZone's existing auth endpoints.
 * Password/2FA security remains server-side, while passkey sign-in reuses
 * /auth/passkey/passkey-login.js and the WebAuthn verification endpoints.
 *
 * DYNAMIC WORDING (v3)
 *   The headline, sub-line, left-panel perks and the "create account" line change with the page the
 *   visitor is on (gallery, certificates, competitions, Transfer, Cloud, profiles, membership, Jennie AI...).
 *   All copy lives in the COPY table below: edit it there, nothing else needs touching.
 *   Which page is it?  1) <html data-pzg-login-context="gallery"> (or the same on <body>, or
 *   window.PZG_LOGIN_CONTEXT = 'gallery') wins, 2) otherwise the URL is matched, 3) otherwise the
 *   default wording. Each context has 2 headline variants: the 1st show uses the first, later shows the
 *   second, so a visitor who dismisses it doesn't see the same sentence twice.
 *   Anything a context doesn't define falls back to the default wording.
 *   Open it from a button with a specific message:  PZGLoginNudge.show('gallery')
 *
 * PER-PAGE FREQUENCY (v4)
 *   Each page type decides how often the nudge may appear (see FREQ and the `freq` of each COPY entry):
 *     gallery / curated gallery  often: 5 shows per round, 3s after load, then 40s, 90s, 3min, 6min; quiet 90 min
 *     certificates (all 3 pages) once a day
 *     contact                    every single page load (no memory, ignores cool-downs)
 *     everything else            between those two; unknown pages keep the original 3-show rhythm
 *   Pages with the same `group` share one budget (e.g. the 3 certificate pages count as one).
 *   Safety rails: never two nudges within 30s of each other across pages, and a visitor who clicks
 *   Google / Discord / Passkey / Create account / Forgot password is left alone for hours (except `always` pages).
 *   Counters live in localStorage (key pzg_login_nudge_v2). Check what it will do on any page:
 *     PZGLoginNudge.explain()                 -> this page
 *     PZGLoginNudge.explain('/certificates')  -> any path
 *
 * SOCIAL LINKS (v4)
 *   Instagram, YouTube, Facebook and X sit under the perks on the photo panel (and in a small row
 *   below the form on phones), plus an "All links" link to /social. Add or remove platforms in SOCIALS.
 *   They open in a new tab, so the nudge stays where it is. Hidden on /social itself.
 *
 * LAYOUT (v2)
 *   - Shorter card (about 550px) so it fits laptop screens without an inner scrollbar
 *   - Form column is centred and capped at 400px instead of stretching edge to edge
 *   - "Email me a link" and "Forgot password?" share one row; "Not now" is a quiet text link (there is no remember-me: a device stays signed in until the member signs out)
 *   - Turnstile no longer reserves a fixed 65px gap: it stays hidden unless Cloudflare
 *     actually needs a click (set turnstileAppearance:'always' to show it as before).
 *     If the person presses Sign in before it finishes, we wait for it (up to 8s).
 *   - Extra compact rules for short screens (<= 720px and <= 620px tall)
 *
 * WHEN IT SHOWS (logged-out visitors only)
 *   - 1st: 4s after page load, 2nd: 90s after they close the 1st, 3rd: 5 min after the 2nd
 *   - then quiet for 4 hours; clicking Google / Discord / Create account / Forgot password
 *     counts as engaged and keeps it quiet for 6 hours. Counters live in localStorage.
 *   - waits while the tab is hidden, while the visitor types elsewhere, and while the
 *     support nudge is open. Never on /auth, /checkout, /buy-package, /legal, /admin.
 *
 * TEST IN THE CONSOLE
 *   PZGLoginNudge.show()           opens it with the wording for this page (does not touch the counters)
 *   PZGLoginNudge.show('gallery')  forces one context;  show('default') = the plain sign-in wording
 *   PZGLoginNudge.reset()   clear the stored counters
 */
(function () {
  'use strict';

  if (window.__pzgLoginNudgeLoaded) return;
  window.__pzgLoginNudgeLoaded = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    statusUrl: '/auth/status.php',
    loginUrl: '/auth/login-ajax.php',
    verify2faUrl: '/auth/2fa/verify-ajax.php',
    passkeyScriptUrl: '/auth/passkey/passkey-login.js',
    turnstileSiteKey: '0x4AAAAAADg1dCf83RkzHevX',
    turnstileAppearance: 'interaction-only',   // 'always' = show the widget like before
    signupUrl: '/auth/signup',
    forgotUrl: '/auth/forgot-password',
    emailLinkUrl: '/auth/email-signin',
    termsUrl: '/legal/terms',
    privacyUrl: '/legal/privacy-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/gallery-images/milk-waterfall_petredalea_landscape_20260626_373.webp',

    EXCLUDE: /^\/(auth|checkout|buy-package|legal|admin)(\/|$)/i,

    storageKey: 'pzg_login_nudge_v2',
    legacyStorageKey: 'pzg_login_nudge_v1',
    minPageDelayMs: 8000,            // a follow-up show on a fresh page waits at least this long
    minGlobalGapMs: 30000,           // never two nudges closer than this, even on different pages
    maxTimerMs: 20 * 60 * 1000,      // longer waits are re-planned on the next page load
    socialMoreUrl: '/social',
    afterSupportMs: 8000,
    statusRetryMs: 30000,
    tokenWaitMs: 8000
  };

  /* ---------------- how often (per page type) ---------------- */
  var MIN = 60 * 1000, HOUR = 60 * MIN;
  //   first    ms after page load for the 1st show
  //   repeat   waits after closing before the 2nd, 3rd... show of one round ([] = once per round)
  //   cooldown quiet time once the round is used up
  //   engaged  quiet time after they click Google / Discord / Create account / Forgot password
  //   always   true = every page load, once per load, ignores every cool-down
  var FREQ = {
    normal: { first: 4000, repeat: [90 * 1000, 5 * MIN], cooldown: 4 * HOUR, engaged: 6 * HOUR },
    often: { first: 3000, repeat: [40 * 1000, 90 * 1000, 3 * MIN, 6 * MIN], cooldown: 90 * MIN, engaged: 6 * HOUR },
    steady: { first: 6000, repeat: [2 * MIN, 6 * MIN], cooldown: 3 * HOUR, engaged: 6 * HOUR },
    gentle: { first: 12000, repeat: [3 * MIN], cooldown: 6 * HOUR, engaged: 8 * HOUR },
    once: { first: 8000, repeat: [], cooldown: 12 * HOUR, engaged: 12 * HOUR },
    daily: { first: 6000, repeat: [], cooldown: 24 * HOUR, engaged: 24 * HOUR },
    always: { first: 2500, always: true }
  };

  /* ---------------- social links ---------------- */
  // on:false hides one. Add a platform by adding a line (url + a 24x24 svg that uses currentColor).
  var SOCIALS = [
    { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/photozonegraphy/', on: true, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>' },
    { key: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@PhotoZoneGraphy', on: true, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>' },
    { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/photozonegraphy/', on: true, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>' },
    { key: 'x', label: 'X', url: 'https://x.com/photozonegraphy', on: true, icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>' },
    { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/company/photozonegraphy', on: false, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>' }
  ];

  /* ---------------- dynamic copy ---------------- */
  // Edit the wording here. Keep promises true: only mention things the site really offers.
  // match = tested against location.pathname; the FIRST matching entry wins, so specific ones come first.
  // group = pages that share one frequency budget. social:false = hide the social row on that page.
  // Anything an entry leaves out (perks, newLead...) falls back to `default`.
  var COPY = {
    certificateClaim: {
      match: /^\/certificates?\/claim(\/|$)/i, group: 'certificates', freq: { base: 'daily', first: 2000 },
      perksTitle: 'Claim your certificate:',
      perks: ['Claim and keep your certificate', 'Show it on your public profile', 'Anyone can verify it online'],
      variants: [
        { title: 'Sign in to claim your certificate', sub: 'Sign in, or create a free account, to claim it.' },
        { title: 'Your certificate is one step away', sub: 'Sign in to claim it and add it to your profile.' }
      ],
      newLead: 'New here?', newLink: 'Create a free account to claim it'
    },
    certificateVerify: {
      match: /^\/certificates?\/verify(\/|$)/i, group: 'certificates', freq: { base: 'daily', first: 8000 },
      perksTitle: 'With a free account:',
      perks: ['Earn certificates for your own work', 'Show them on your public profile', 'Anyone can verify them online'],
      variants: [
        { title: 'Want a certificate like this?', sub: 'Join PhotoZone Graphy and earn certificates for your own photography.' },
        { title: 'Earn certificates of your own', sub: 'Sign in, or create a free account, and start collecting them.' }
      ],
      newLead: 'New here?', newLink: 'Join free and start collecting certificates'
    },
    certificates: {
      match: /^\/certificates?(\/|$)/i, group: 'certificates', freq: 'daily',
      perksTitle: 'With a free account:',
      perks: ['Collect certificates for your achievements', 'Show them on your public profile', 'Anyone can verify them online'],
      variants: [
        { title: 'Join now and gain certificates', sub: 'Sign in, or create a free account, and start collecting certificates for your work.' },
        { title: 'Ready to earn your first certificate?', sub: 'Join PhotoZone Graphy and build a profile you can be proud of.' }
      ],
      newLead: 'New here?', newLink: 'Join free and start collecting certificates'
    },
    curatedGallery: {
      match: /^\/curated[_-]?gallery(\/|$)/i, group: 'gallery', freq: 'often',
      perksTitle: 'Reach the Curated Gallery:',
      perks: ['Upload your best photos', 'Earn badges when your images make it in', 'Be seen by the whole community'],
      variants: [
        { title: 'Dream of the Curated Gallery?', sub: 'Sign in and upload. Images that make it in earn badges.' },
        { title: 'Your photo could be featured here', sub: 'Join PhotoZone Graphy and put your best work forward.' },
        { title: 'Ready to share your best shot?', sub: 'Sign in to upload, and see how far it goes.' }
      ],
      newLead: 'New here?', newLink: 'Create a free account and start uploading'
    },
    gallery: {
      match: /^\/gallery(\/|$)/i, group: 'gallery', freq: 'often',
      perksTitle: 'Join the gallery:',
      perks: ['Upload your photos and get seen worldwide', 'Like and follow photographers you love', 'Build a profile people can search for'],
      variants: [
        { title: 'Explore more, and join the gallery', sub: 'Sign in to like, follow and upload your own photos.' },
        { title: 'Your photos belong here too', sub: 'Join the gallery and get discovered by photographers around the world.' },
        { title: 'Found one you love?', sub: 'Sign in to like it, follow the photographer, and share your own work.' },
        { title: 'Ready to add your own?', sub: 'Create a free account and upload to the gallery in minutes.' }
      ],
      newLead: 'New here?', newLink: 'Create a free account and start uploading'
    },
    contests: {
      match: /^\/(contests?|competitions?)(\/|$)/i, freq: 'steady',
      perksTitle: 'Ready to compete?',
      perks: ['Enter international photography contests', 'Be judged by a rotational global jury', 'Earn badges and certificates'],
      variants: [
        { title: 'Ready to enter a contest?', sub: 'Sign in to compete in international contests judged by a global jury.' },
        { title: 'Your next entry starts here', sub: 'Join PhotoZone Graphy and take part in international contests.' },
        { title: 'Think your shot can win?', sub: 'Create a free account and find out.' }
      ],
      newLead: 'New here?', newLink: 'Create a free account and enter'
    },
    archives: {
      match: /^\/archives?(\/|$)/i, freq: 'gentle',
      perksTitle: 'Be part of the next one:',
      perks: ['Revisit past contests any time', 'Enter the upcoming ones', 'Earn badges and certificates'],
      variants: [
        { title: 'Seen the past contests?', sub: 'Sign in to enter the next one.' },
        { title: 'Be part of the next chapter', sub: 'Join PhotoZone Graphy and enter upcoming contests.' }
      ]
    },
    meritList: {
      match: /^\/merit[-_]?list(\/|$)/i, freq: 'gentle',
      perksTitle: 'Make the list:',
      perks: ['Enter international contests', 'Earn your place on the merit list', 'Collect certificates for your work'],
      variants: [
        { title: 'Want to see your name here?', sub: 'Enter a contest and earn your place on the merit list.' },
        { title: 'Climb the merit list', sub: 'Sign in to enter contests and get recognised.' }
      ]
    },
    search: {
      match: /^\/search(\/|$)/i, freq: 'gentle',
      perksTitle: 'With a free account:',
      perks: ['Follow photographers and like their work', 'Build a searchable profile', 'Get discovered by photographers'],
      variants: [
        { title: 'Looking for photographers?', sub: 'Sign in to follow them, and build a profile people can find.' },
        { title: 'Get found, too', sub: 'Create a free account and a searchable profile of your own.' }
      ]
    },
    toolPdf2img: {
      match: /^\/tools\/converter\/pdf2img(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Turning a PDF into images?', sub: 'Sign in to use more PhotoZone tools, and to share your own photos.' },
        { title: 'PDF to images, done', sub: 'Create a free account for the rest of the toolbox.' }
      ]
    },
    toolImg2pdf: {
      match: /^\/tools\/converter\/img2pdf(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Turning images into a PDF?', sub: 'Sign in for more PhotoZone tools, and to put your own photos in the gallery.' },
        { title: 'Images to PDF, done', sub: 'Create a free account for the rest of the toolbox.' }
      ]
    },
    toolBgRemover: {
      match: /^\/tools\/bg-remover(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Need a cleaner background?', sub: 'Sign in to use more PhotoZone tools, and to share your work in the gallery.' },
        { title: 'Background gone, what next?', sub: 'Create a free account and show the result to the community.' }
      ]
    },
    toolQr: {
      match: /^\/tools\/qr-generator(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Making a QR code?', sub: 'Create a free account to explore more tools and the community.' },
        { title: 'QR code ready?', sub: 'Sign in to share your photography, too.' }
      ]
    },
    toolCompressor: {
      match: /^\/tools\/imagecompressor(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Shrinking your images?', sub: 'Sign in to use more PhotoZone tools, and to upload to the gallery.' },
        { title: 'Smaller files, bigger audience', sub: 'Create a free account and share your photos.' }
      ]
    },
    toolExif: {
      match: /^\/tools\/exif-extractor(\/|$)/i, group: 'tools', freq: { base: 'once', first: 20000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Curious about your camera settings?', sub: 'Sign in to explore more tools, and to share your photos with the community.' },
        { title: 'Got the details?', sub: 'Create a free account and put the photo to work.' }
      ]
    },
    tools: {
      match: /^\/tools(\/|$)/i, group: 'tools', freq: { base: 'once', first: 15000 },
      perksTitle: 'More from PhotoZone:',
      perks: ['Converters, compressor, QR codes and more', 'Upload your photos to the gallery', 'Enter international contests'],
      variants: [
        { title: 'Sign in to make the most of the tools', sub: 'Converters, compressor, QR codes and more, all in one place.' },
        { title: 'One account, every tool', sub: 'Create a free account and join the community.' }
      ]
    },
    jurors: {
      match: /^\/jurors?(\/|$)/i, freq: { base: 'gentle', first: 10000 },
      perksTitle: 'Face the jury:',
      perks: ['Enter international contests', 'Be judged by a rotational global jury panel', 'Collect certificates for your work'],
      variants: [
        { title: 'Your work, in front of our jury', sub: 'Enter a contest and have it judged by our rotational global jury panel.' },
        { title: 'Meet the jury, then enter', sub: 'Sign in to enter an international contest.' }
      ]
    },
    team: {
      match: /^\/team(\/|$)/i, group: 'team', freq: { base: 'once', first: 25000 },
      perksTitle: 'Join the community:',
      perks: ['Join a youth-led international community', 'Share your work in the gallery', 'Enter international contests'],
      variants: [
        { title: 'Like what the team is building?', sub: 'Join PhotoZone Graphy and be part of it.' },
        { title: 'Join the community', sub: 'Create a free account and take part.' }
      ]
    },
    staff: {
      match: /^\/staff(\/|$)/i, group: 'team', freq: { base: 'once', first: 25000 },
      perksTitle: 'Join the community:',
      perks: ['Join a youth-led international community', 'Share your work in the gallery', 'Enter international contests'],
      variants: [
        { title: 'Say hello to PhotoZone', sub: 'Create a free account and join the community.' },
        { title: 'Part of the community?', sub: 'Sign in to upload, follow and get discovered.' }
      ]
    },
    about: {
      match: /^\/about(\/|$)/i, freq: { base: 'once', first: 25000 },
      perksTitle: 'Join the community:',
      perks: ['Photographers from over 16 countries', 'International contests with a global jury', 'A gallery to share your work'],
      variants: [
        { title: 'Part of the story?', sub: 'PhotoZone Graphy is a youth-led international photography community. Join in.' },
        { title: 'Join photographers from 16+ countries', sub: 'Sign in, or create a free account, to take part.' }
      ]
    },
    contact: {
      match: /^\/contact(\/|$)/i, freq: 'always',
      variants: [
        { title: 'Join us while you\u2019re here', sub: 'Sign in, or follow us on social media to stay in the loop.' },
        { title: 'Not a member yet?', sub: 'Create a free account, enter contests and get discovered.' },
        { title: 'Welcome back?', sub: 'Sign in to pick up where you left off.' },
        { title: 'Stay in touch', sub: 'Follow us, and join the community of photographers.' }
      ]
    },
    social: {
      match: /^\/social(\/|$)/i, freq: { base: 'daily', first: 20000 }, social: false,
      perksTitle: 'With a free account:',
      perks: ['Upload your photos to the gallery', 'Enter international contests', 'Get discovered by photographers'],
      variants: [
        { title: 'Stay close to PhotoZone', sub: 'Follow us everywhere, and create a free account to join in.' },
        { title: 'Follow, then join', sub: 'Sign in to upload, enter contests and get discovered.' }
      ]
    },
    membership: {
      match: /^\/membership(\/|$)/i, freq: 'steady',
      perksTitle: 'With Pro you get:',
      perks: ['PhotoZone Transfer and PhotoZone Cloud', 'Bigger gallery uploads', 'Priority placement and a Pro badge'],
      variants: [
        { title: 'Sign in to choose your plan', sub: 'Pro adds Transfer, Cloud, bigger uploads and more.' },
        { title: 'Ready to go Pro?', sub: 'Sign in, or create a free account, to get started.' }
      ]
    },
    transfer: {
      match: /^\/transfer(\/|$)/i, freq: 'steady',
      perksTitle: 'PhotoZone Transfer:',
      perks: ['Send big photo and video files', 'Recipients don\u2019t need an account', 'Keep your transfers in one place'],
      variants: [
        { title: 'Sign in to send files', sub: 'Use PhotoZone Transfer to share large files with clients and friends.' },
        { title: 'Send your work, the easy way', sub: 'Sign in to start a transfer.' }
      ]
    },
    cloud: {
      match: /^\/cloud(\/|$)/i, freq: 'steady',
      perksTitle: 'PhotoZone Cloud:',
      perks: ['Store your work in PhotoZone Cloud', 'Reach it with your PhotoZone account', 'Included with Pro membership'],
      variants: [
        { title: 'Sign in to PhotoZone Cloud', sub: 'Your files live with your account, ready when you are.' },
        { title: 'Pick up where you left off', sub: 'Sign in to open your PhotoZone Cloud.' }
      ]
    },
    jennie: {
      match: /^\/(jennie[-_]?ai|jenniiai)(\/|$)/i, freq: 'once',
      variants: [
        { title: 'Sign in to use Jennie AI', sub: 'Sign in, or create a free account, to get started.' },
        { title: 'Jennie is ready when you are', sub: 'Sign in to continue.' }
      ]
    },
    profile: {
      match: /^\/profile\//i, freq: { base: 'gentle', first: 10000, cooldown: 3 * HOUR },
      perksTitle: 'With a free account:',
      perks: ['Follow photographers and like their work', 'Build a profile of your own', 'Get discovered in search'],
      variants: [
        { title: 'Like this photographer\u2019s work?', sub: 'Sign in to follow and like, and to build a profile of your own.' },
        { title: 'Join the community', sub: 'Create a free account to follow photographers and share your own photos.' }
      ],
      newLead: 'New here?', newLink: 'Create a free account'
    },
    home: {
      match: /^\/(index\.(php|html?))?$/i, freq: 'gentle',
      perksTitle: 'Join PhotoZone Graphy:',
      perks: ['Enter international contests', 'Be judged by a rotational global jury panel', 'Share your work in the gallery'],
      variants: [
        { title: 'Welcome to PhotoZone Graphy', sub: 'Join photographers from over 16 countries. Enter contests and share your work.' },
        { title: 'A global stage for your photography', sub: 'Sign in to enter contests and get discovered.' },
        { title: 'Ready to join in?', sub: 'Sign in, or create a free account, in a minute.' }
      ]
    },
    default: {
      freq: 'normal',
      perksTitle: 'With a free account you can:',
      perks: ['Upload to the gallery and build a searchable profile', 'Like, follow and get discovered by photographers', 'Use PhotoZone Transfer and the creative tools'],
      variants: [
        { title: 'Sign in to PhotoZone Graphy', sub: 'Keep your likes, entries and profile in one place.' },
        { title: 'Welcome back to PhotoZone', sub: 'Sign in to pick up where you left off.' }
      ],
      newLead: 'New to PhotoZone?', newLink: 'Create a free account'
    }
  };

  function hasCtx(key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(COPY, key); }

  // Which page type is this?  An explicit marker wins (when no path is passed), then the URL.
  function detectContext(pathOverride) {
    if (pathOverride === undefined) {
      var forced = '';
      try {
        forced = document.documentElement.getAttribute('data-pzg-login-context') ||
          (document.body && document.body.getAttribute('data-pzg-login-context')) ||
          window.PZG_LOGIN_CONTEXT || '';
      } catch (e) { /* ignore */ }
      if (hasCtx(forced)) return forced;
    }
    var path = pathOverride !== undefined ? pathOverride : window.location.pathname;
    for (var k in COPY) {
      if (k !== 'default' && COPY[k].match && COPY[k].match.test(path)) return k;
    }
    return 'default';
  }
  function stateKey(key) { return hasCtx(key) ? (COPY[key].group || key) : 'default'; }

  function freqFor(key) {
    var f = hasCtx(key) ? COPY[key].freq : null;
    var spec = typeof f === 'string' ? { base: f } : (f || {});
    var prof = FREQ[spec.base] || FREQ.normal, out = {};
    ['first', 'repeat', 'cooldown', 'engaged', 'always'].forEach(function (k) {
      out[k] = spec[k] !== undefined ? spec[k] : (prof[k] !== undefined ? prof[k] : FREQ.normal[k]);
    });
    out.always = !!out.always;
    if (!out.repeat) out.repeat = [];
    return out;
  }

  // Final wording: the page's values, falling back to the default for anything missing.
  function copyFor(key, showIndex) {
    var known = hasCtx(key);
    var c = known ? COPY[key] : COPY['default'], d = COPY['default'];
    var vs = (c.variants && c.variants.length) ? c.variants : d.variants;
    var v = vs[showIndex % vs.length];
    return {
      key: known ? key : 'default',
      title: v.title, sub: v.sub,
      perksTitle: c.perksTitle || d.perksTitle,
      perks: (c.perks && c.perks.length) ? c.perks : d.perks,
      newLead: c.newLead || d.newLead,
      newLink: c.newLink || d.newLink,
      social: c.social !== false
    };
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ---------------- state (localStorage, one budget per page group) ---------------- */
  var MEM = null;
  function freshState() { return { v: 2, c: {}, any: 0, eng: 0 }; }
  function readAll() {
    try {
      var raw = window.localStorage.getItem(CONFIG.storageKey);
      if (raw) { var s = JSON.parse(raw); if (s && s.v === 2 && s.c) { MEM = s; return s; } }
    } catch (e) { if (MEM) return MEM; }
    return MEM || freshState();
  }
  function writeAll(s) {
    MEM = s;
    try {
      window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(s));
      window.localStorage.removeItem(CONFIG.legacyStorageKey);   // old single-counter format
    } catch (e) { /* private mode */ }
  }
  function emptyCtx() { return { n: 0, last: 0, cd: 0 }; }
  function shownCount(key) { var cs = readAll().c[stateKey(key)]; return cs ? cs.n : 0; }

  // ms until the next show on this page, or null for "not now"
  function planNext(key, onLoad) {
    var f = freqFor(key), all = readAll(), now = Date.now(), w;
    var cs = all.c[stateKey(key)] || emptyCtx();
    if (f.always) return onLoad ? f.first : (viewShown ? null : 0);   // every page load, once per load
    // A stored "last shown" time in the future proves the device clock jumped backwards:
    // treat the old quiet periods as stale instead of staying silent for days.
    if ((all.any && all.any > now + MIN) || (cs.last && cs.last > now + MIN)) { all = freshState(); cs = emptyCtx(); }
    var eng = all.eng || 0, cd = cs.cd || 0, any = all.any || 0;
    if (eng && now < eng) return null;                            // they just went to sign up / sign in
    if (cd && now < cd) return null;                              // quiet period
    if (cd && now >= cd) cs = emptyCtx();                         // quiet period over: a new round
    if (cs.n >= 1 + f.repeat.length) return null;
    if (cs.n === 0) {
      w = onLoad ? f.first : 0;
    } else {
      var gap = f.repeat[cs.n - 1];
      w = Math.min(cs.last + gap - now, gap);                     // min() guards against a wrong clock
      w = Math.max(w, onLoad ? CONFIG.minPageDelayMs : 0);
    }
    if (any) w = Math.max(w, any + CONFIG.minGlobalGapMs - now);           // not right after another nudge
    w = Math.max(w, 0);
    return w > CONFIG.maxTimerMs ? null : w;
  }
  function recordShow(key) {
    var f = freqFor(key), sk = stateKey(key), all = readAll(), now = Date.now();
    var cs = all.c[sk] || emptyCtx();
    if (cs.cd && now >= cs.cd) cs = emptyCtx();
    cs.n += 1; cs.last = now; all.any = now;
    if (!f.always && cs.n >= 1 + f.repeat.length) cs.cd = now + f.cooldown;
    all.c[sk] = cs; writeAll(all);
  }
  function recordClose(key) {
    var sk = stateKey(key), all = readAll(), cs = all.c[sk] || emptyCtx();
    cs.last = all.any = Date.now(); all.c[sk] = cs; writeAll(all);
  }
  function recordEngaged(key) {
    var f = freqFor(key), sk = stateKey(key), all = readAll(), now = Date.now();
    var cs = all.c[sk] || emptyCtx();
    cs.n = 1 + f.repeat.length; cs.last = now; cs.cd = now + f.engaged;
    all.c[sk] = cs; all.eng = now + f.engaged; all.any = now;
    writeAll(all);
  }

  /* device details for the sign-in security log */
  try {
    if (!window.PZGEnv && !document.querySelector('script[src*="pzg-env.js"]')) {
      var envScript = document.createElement('script');
      envScript.src = 'https://cdn.photozonegraphy.com/js/pzg-env.js';
      envScript.async = true;
      document.head.appendChild(envScript);
    }
  } catch (e) {}

  /* ---------------- environment ---------------- */
  function supportOpen() {
    return !!window.__pzgSupportNudgeOpen || !!document.querySelector('.pzs-overlay');
  }
  function userTyping() {
    var a = document.activeElement;
    if (!a) return false;
    var t = (a.tagName || '').toLowerCase();
    if (t === 'textarea') return !!a.value;
    if (t === 'input') {
      var ty = (a.type || 'text').toLowerCase();
      if (['text', 'search', 'email', 'password', 'url', 'tel', 'number'].indexOf(ty) > -1) return !!a.value;
    }
    return !!a.isContentEditable;
  }
  function onVisible(cb) {
    function h() {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', h);
      setTimeout(cb, 1000);
    }
    document.addEventListener('visibilitychange', h);
  }
  function onSupportClear(cb) {
    var iv = setInterval(function () {
      if (!supportOpen()) { clearInterval(iv); setTimeout(cb, CONFIG.afterSupportMs); }
    }, 1000);
  }
  function getStatus() {
    return fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); });
  }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzg-nudge-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzg-nudge-overlay *,
.pzg-nudge-overlay *::before,
.pzg-nudge-overlay *::after {
  box-sizing: border-box;
}

.pzg-nudge-overlay,
.pzg-nudge-overlay button,
.pzg-nudge-overlay input,
.pzg-nudge-overlay select,
.pzg-nudge-overlay textarea,
.pzg-nudge-overlay a,
.pzg-nudge-overlay label,
.pzg-nudge-overlay p,
.pzg-nudge-overlay span,
.pzg-nudge-overlay h1,
.pzg-nudge-overlay h2,
.pzg-nudge-overlay h3,
.pzg-nudge-overlay li {
  font-family: "Manrope", system-ui, -apple-system, "Segoe UI",
               Roboto, "Helvetica Neue", Arial, sans-serif;
}
.pzg-nudge-overlay.pzl-in{opacity:1;}

.pzl-card{position:relative;display:grid;grid-template-columns:320px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:900px;
  max-height:min(94vh,720px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.4);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzg-nudge-overlay.pzl-in .pzl-card{transform:none;opacity:1;}

.pzl-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-close:hover{background:#e6ebf3;color:#121620;}
.pzl-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;}

/* left photo panel */
.pzl-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:26px;
  background:#dfe7f3 url(__IMG__) center top/cover no-repeat;}
.pzl-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(10,16,30,.2) 0%,rgba(10,16,30,0) 32%,rgba(10,16,30,.82) 100%);}
.pzl-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;
  padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.2);}
.pzl-perks{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.55);}
.pzl-perks p{margin:0 0 12px;font-size:15px;font-weight:800;letter-spacing:-.01em;}
.pzl-perks ul{margin:0;padding:0;list-style:none;display:grid;gap:10px;}
.pzl-perks li{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;font-weight:600;}
.pzl-perks li svg{flex:none;width:16px;height:16px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

/* right form panel: content is centred in a fixed-width column */
.pzl-body{position:relative;display:flex;min-height:0;padding:32px 40px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;}
.pzl-inner{width:100%;max-width:400px;margin:auto;}
.pzl-title{margin:0 0 6px;padding-right:36px;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#0f1420;}
.pzl-sub{margin:0 0 18px;font-size:14px;line-height:1.5;color:#566072;}
.pzl-error{display:none;margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45;}
.pzl-error.pzl-show{display:block;}

.pzl-oauth{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.pzl-obtn{display:flex;align-items:center;justify-content:center;gap:9px;height:44px;padding:0 10px;border:1px solid #d9dfe9;border-radius:12px;background:#fff;
  color:#121620;text-decoration:none;font:700 13.5px/1 "Manrope",system-ui,sans-serif;transition:background .15s ease,border-color .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-obtn:hover{background:#f6f8fb;border-color:#c4ccda;}
.pzl-obtn svg{flex:none;}
/* Premium passkey sign-in button */
.pzl-passkey {
  position: relative;
  margin-top: 12px;
  height: 48px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;

  background: linear-gradient(135deg, #f0f5ff 0%, #e9f0ff 100%);
  color: #244a91;
  border: 1px solid #c7d7f5;
  border-radius: 12px;

  font-size: 13.5px;
  font-weight: 750;
  letter-spacing: 0.01em;

  box-shadow: 0 2px 8px rgba(40, 85, 160, 0.06);
  cursor: pointer;

  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.pzl-passkey:hover:not(:disabled) {
  background: linear-gradient(135deg, #e4eeff 0%, #dce8ff 100%);
  border-color: #8daee9;
  box-shadow: 0 5px 16px rgba(40, 85, 160, 0.13);
  transform: translateY(-1px);
}

.pzl-passkey:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(40, 85, 160, 0.08);
}

.pzl-passkey:focus-visible {
  outline: 2px solid #2855a0;
  outline-offset: 3px;
}

.pzl-passkey:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

.pzl-passkey svg {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
  .pzl-or{display:flex;align-items:center;gap:12px;margin:16px 0;font-size:12px;color:#7a8494;white-space:nowrap;}
.pzl-or::before,.pzl-or::after{content:"";flex:1;height:1px;background:#e8ecf2;}

.pzl-field{margin:0 0 12px;}
.pzl-field label{display:block;margin:0 0 6px;font-size:12.5px;font-weight:700;color:#121620;}
.pzl-input{position:relative;}
.pzl-input input{display:block;width:100%;height:44px;padding:0 14px;border:1px solid #d9dfe9;border-radius:12px;background:#fff;color:#121620;
  font:500 15px/1 "Manrope",system-ui,sans-serif;transition:border-color .15s ease,box-shadow .15s ease;}
.pzl-input input::placeholder{color:#a0a9b8;}
.pzl-input input:focus{outline:none;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14);}
.pzl-input.pzl-pw input{padding-right:46px;}
.pzl-eye{position:absolute;top:50%;right:5px;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:8px;background:transparent;color:#7a8494;
  display:grid;place-items:center;cursor:pointer;padding:0;}
.pzl-eye:hover{color:#121620;background:#f1f4f9;}
.pzl-eye svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}

.pzl-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:2px 0 14px;}
.pzl-forgot{font-size:13px;font-weight:700;color:#2855a0;text-decoration:none;white-space:nowrap;}
.pzl-forgot:hover{text-decoration:underline;}

/* in-modal 2FA step */
.pzl-2fa[hidden]{display:none !important;}

.pzl-2fa-code{
  width:100%;
  height:54px;
  padding:0 14px;
  border:1px solid #d9dfe9;
  border-radius:12px;
  background:#fff;
  color:#121620;
  font:700 22px/1 "Manrope",system-ui,sans-serif;
  letter-spacing:7px;
  text-align:center;
  font-variant-numeric:tabular-nums;
  outline:none;
}

.pzl-2fa-code:focus{
  border-color:#2855a0;
  box-shadow:0 0 0 3px rgba(40,85,160,.14);
}

.pzl-2fa-alt{
  display:block;
  margin:11px auto 0;
  padding:5px 8px;
  border:0;
  background:transparent;
  color:#2855a0;
  cursor:pointer;
  font:700 13px/1.4 "Manrope",system-ui,sans-serif;
}

.pzl-2fa-alt:hover{
  text-decoration:underline;
}

.pzl-2fa-back{
  display:block;
  margin:8px auto 0;
  padding:5px 8px;
  border:0;
  background:transparent;
  color:#7a8494;
  cursor:pointer;
  font:600 12.5px/1.4 "Manrope",system-ui,sans-serif;
}

.pzl-2fa-back:hover{
  color:#121620;
}

.pzl-ts{display:flex;justify-content:center;}
.pzl-ts iframe{margin-bottom:12px;}

.pzl-btn{display:flex;align-items:center;justify-content:center;width:100%;border:0;border-radius:12px;cursor:pointer;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-primary{height:46px;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzl-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzl-primary:disabled{opacity:.6;cursor:default;}
.pzl-skip{display:block;margin:8px auto 0;padding:6px 12px;border:0;background:none;cursor:pointer;font:600 13px/1.3 "Manrope",system-ui,sans-serif;color:#7a8494;border-radius:8px;}
.pzl-skip:hover{color:#121620;background:#f1f4f9;}

.pzl-legal{margin:10px 0 0;font-size:11.5px;line-height:1.55;color:#7a8494;text-align:center;}
.pzl-legal a{color:#566072;text-decoration:underline;text-underline-offset:2px;}
.pzl-new{margin:14px 0 0;padding-top:14px;border-top:1px solid #edf0f5;text-align:center;font-size:13px;color:#566072;}
.pzl-new a{font-weight:700;color:#2855a0;text-decoration:none;}
.pzl-new a:hover{text-decoration:underline;}

/* social links: round buttons on the photo panel (desktop), a small row under the form (phones) */
.pzl-follow{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.28);}
.pzl-follow-t{display:block;margin:0 0 9px;font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;opacity:.92;}
.pzl-soc{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.pzl-s{display:grid;place-items:center;flex:none;border-radius:50%;text-shadow:none;text-decoration:none;
  transition:background .15s ease,color .15s ease,transform .15s ease;-webkit-tap-highlight-color:transparent;}
.pzl-s svg{width:17px;height:17px;display:block;}
.pzl-soc .pzl-s{width:36px;height:36px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.4);color:#fff;}
.pzl-soc .pzl-s:hover{background:#fff;color:#0f1420;transform:translateY(-1px);}
.pzl-soc .pzl-more{margin-left:2px;padding:4px 2px;font-size:12px;font-weight:700;color:#fff;text-decoration:underline;text-underline-offset:3px;}
.pzl-visual :focus-visible{outline-color:#fff;}
.pzl-follow-b{display:none;align-items:center;justify-content:center;gap:8px;margin-top:12px;}
.pzl-follow-b>span{margin-right:2px;font-size:12px;font-weight:700;color:#7a8494;}
.pzl-follow-b .pzl-s{width:34px;height:34px;background:#f1f4f9;border:1px solid #e3e9f3;color:#566072;}
.pzl-follow-b .pzl-s:hover{background:#e6ebf3;color:#121620;}
.pzl-follow-b .pzl-more{margin-left:2px;font-size:12px;font-weight:700;color:#2855a0;text-decoration:none;}
.pzl-follow-b .pzl-more:hover{text-decoration:underline;}
.pzg-nudge-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzg-nudge-lock{overflow:hidden;}

/* short laptop screens */
@media (min-width:861px) and (max-height:720px){
  .pzl-body{padding:22px 40px;}
  .pzl-title{font-size:22px;}
  .pzl-sub{margin-bottom:12px;}
  .pzl-or{margin:12px 0;}
  .pzl-field{margin-bottom:10px;}
  .pzl-obtn,.pzl-input input{height:42px;}
  .pzl-primary{height:44px;}
  .pzl-new{margin-top:10px;padding-top:10px;}
}
@media (min-width:861px) and (max-height:620px){
  .pzl-sub{display:none;}
  .pzl-title{margin-bottom:12px;}
  .pzl-legal{display:none;}
}

/* tablets and phones */
@media (max-width:860px){
  .pzl-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:480px;overflow-y:auto;overscroll-behavior:contain;}
  .pzl-visual{height:84px;padding:16px 20px;justify-content:flex-start;}
  .pzl-perks{display:none;}
  .pzl-follow-b{display:flex;}
  .pzl-body{padding:22px 22px calc(18px + env(safe-area-inset-bottom));overflow:visible;}
  .pzl-input input{font-size:16px;}
}
@media (max-width:560px){
  .pzg-nudge-overlay{align-items:flex-end;padding:0;}
  .pzl-card{max-width:none;max-height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzl-visual{height:68px;padding:14px 20px;}
  .pzl-title{font-size:21px;}
  .pzl-sub{margin-bottom:14px;}
}
@media (max-width:359px){
  .pzl-body{padding-left:16px;padding-right:16px;}
  .pzl-ts>*{transform:scale(.9);transform-origin:center top;}
  .pzl-obtn{font-size:13px;gap:7px;}
}
@media (prefers-reduced-motion:reduce){.pzg-nudge-overlay,.pzl-card{transition:none !important;}}
`.replace('__IMG__', CONFIG.imageUrl);

  function injectAssets() {
    if (!document.getElementById('pzg-nudge-styles')) {
      var st = document.createElement('style');
      st.id = 'pzg-nudge-styles';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css';
      document.head.appendChild(l);
    }
  }

  function ensureTurnstileScript(cb) {
    if (window.turnstile) { cb(); return; }
    var existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
    if (existing) { existing.addEventListener('load', cb, { once: true }); return; }
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true; s.defer = true;
    s.addEventListener('load', cb, { once: true });
    document.head.appendChild(s);
  }

  function ensurePasskeyScript() {
    if (window.PZGPasskeyLogin) {
      return Promise.resolve(window.PZGPasskeyLogin);
    }

    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-pzg-passkey-login="1"]');

      function finish() {
        if (window.PZGPasskeyLogin) {
          resolve(window.PZGPasskeyLogin);
        } else {
          reject(new Error('Passkey sign-in could not be loaded.'));
        }
      }

      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') {
          finish();
          return;
        }

        existing.addEventListener('load', finish, { once: true });
        existing.addEventListener('error', function () {
          reject(new Error('Passkey sign-in could not be loaded.'));
        }, { once: true });
        return;
      }

      var script = document.createElement('script');
      script.src = CONFIG.passkeyScriptUrl;
      script.async = true;
      script.setAttribute('data-pzg-passkey-login', '1');

      script.addEventListener('load', function () {
        script.setAttribute('data-loaded', '1');
        finish();
      }, { once: true });

      script.addEventListener('error', function () {
        reject(new Error('Passkey sign-in could not be loaded.'));
      }, { once: true });

      document.head.appendChild(script);
    });
  }

  /* ---------------- markup ---------------- */
  var EYE = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  var EYE_OFF = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>';
  var TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function buildModal(csrfToken, copy) {
    var perksHtml = copy.perks.map(function (t) { return '<li>' + TICK + '<span>' + esc(t) + '</span></li>'; }).join('');
    var socialLinks = function (cls) {
      return SOCIALS.filter(function (x) { return x.on; }).map(function (x) {
        return '<a class="pzl-s" data-social="' + x.key + '" href="' + x.url + '" target="_blank" rel="noopener noreferrer" aria-label="PhotoZone Graphy on ' + x.label + '" title="' + x.label + '">' + x.icon + '</a>';
      }).join('');
    };
    var moreLink = '<a class="pzl-more" data-social="more" href="' + CONFIG.socialMoreUrl + '" target="_blank" rel="noopener">All links</a>';
    var socialPanel = copy.social ? '<div class="pzl-follow"><span class="pzl-follow-t">Follow PhotoZone</span><div class="pzl-soc">' + socialLinks() + moreLink + '</div></div>' : '';
    var socialBody = copy.social ? '<div class="pzl-follow-b"><span>Follow us</span>' + socialLinks() + moreLink.replace('All links', 'More') + '</div>' : '';
    var path = encodeURIComponent(window.location.pathname + window.location.search);
    var csrf = csrfToken ? String(csrfToken).replace(/"/g, '&quot;') : '';
    var html = `
<div class="pzg-nudge-overlay" role="presentation">
  <div class="pzl-card" role="dialog" aria-modal="true" aria-labelledby="pzgNudgeTitle" tabindex="-1">
    <button type="button" class="pzl-close" id="pzgNudgeClose" aria-label="Close">
      <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>

    <aside class="pzl-visual">
      <img class="pzl-logo" src="${CONFIG.logoUrl}" alt="">
      <div class="pzl-perks">
        <p>${esc(copy.perksTitle)}</p>
        <ul>${perksHtml}</ul>
        ${socialPanel}
      </div>
    </aside>

    <div class="pzl-body">
      <div class="pzl-inner">
        <h2 class="pzl-title" id="pzgNudgeTitle">${esc(copy.title)}</h2>
        <p class="pzl-sub">${esc(copy.sub)}</p>
        <div class="pzl-error" id="pzgNudgeError" role="alert"></div>

        <div class="pzl-oauth">
          <a class="pzl-obtn" data-engage href="/auth/oauth-google.php?redirect=${path}" aria-label="Continue with Google">
            <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5 44.5 36.3 44.5 25c0-1.5-.2-3-.9-4.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.6 19 12.5 24 12.5c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5c-7.7 0-14.4 4.3-17.7 10.2z"/><path fill="#4CAF50" d="M24 45.5c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4c-2 1.5-4.6 2.5-7.6 2.5-5.3 0-9.7-3.1-11.3-7.8l-6.6 5.1C9.5 41.1 16.2 45.5 24 45.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.8l6.6 5.4C41.6 36.2 44.5 31 44.5 25c0-1.5-.2-3-.9-4.5z"/></svg>
            Google
          </a>
          <a class="pzl-obtn" data-engage href="/auth/oauth-discord.php?redirect=${path}" aria-label="Continue with Discord">
            <svg width="18" height="18" viewBox="0 0 127.14 96.36" aria-hidden="true"><path fill="#5865F2" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>
            Discord
          </a>
        </div>

        <button
          type="button"
          class="pzl-btn pzl-passkey"
          id="pzgNudgePasskey"
          aria-label="Continue with passkey"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="8.5" cy="9.5" r="3.5"></circle>
            <path d="M12 9.5h9"></path>
            <path d="M18 9.5v3"></path>
            <path d="M15.5 9.5v2"></path>
            <path d="M5 15.5c1.1-.7 2.3-1 3.5-1 2.3 0 4.4 1.2 5.5 3.1"></path>
          </svg>
          <span>Continue with passkey</span>
        </button>

        <div class="pzl-or">or use your email</div>

        <form id="pzgNudgeForm" novalidate>
          <input type="hidden" name="csrf_token" value="${csrf}">
          <input type="text" name="website" autocomplete="off" tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0">
          <div class="pzl-field">
            <label for="pzgNudgeLogin">Email, username or UID</label>
            <div class="pzl-input"><input type="text" id="pzgNudgeLogin" name="login" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Email, username or UID" required></div>
          </div>
          <div class="pzl-field">
            <label for="pzgNudgePassword">Password</label>
            <div class="pzl-input pzl-pw">
              <input type="password" id="pzgNudgePassword" name="password" autocomplete="current-password" placeholder="Your password" required>
              <button type="button" class="pzl-eye" id="pzgNudgeEye" aria-label="Show password"><svg viewBox="0 0 24 24" aria-hidden="true">${EYE}</svg></button>
            </div>
          </div>
          <div class="pzl-row">
            <a class="pzl-forgot" data-engage href="${CONFIG.emailLinkUrl}">Email me a sign-in link</a>
            <a class="pzl-forgot" data-engage href="${CONFIG.forgotUrl}">Forgot password?</a>
          </div>
          <div class="pzl-ts" id="pzgNudgeTurnstile"></div>
                    <button type="submit" class="pzl-btn pzl-primary" id="pzgNudgeSubmit">Sign in</button>
          <button type="button" class="pzl-skip" id="pzgNudgeSkip">Not now</button>
        </form>

        <div
          class="pzl-2fa"
          id="pzgNudge2FA"
          hidden
        >
          <form
            id="pzgNudge2FAForm"
            novalidate
            autocomplete="off"
          >
            <input
              type="hidden"
              name="csrf_token"
              id="pzgNudge2FACsrf"
              value="${csrf}"
            >

            <input
              type="hidden"
              name="method"
              id="pzgNudge2FAMethod"
              value="totp"
            >

            <div class="pzl-field">
              <label
                for="pzgNudge2FACode"
                id="pzgNudge2FALabel"
              >
                Authenticator code
              </label>

              <input
                type="text"
                class="pzl-2fa-code"
                id="pzgNudge2FACode"
                name="code"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
                pattern="[0-9]{6}"
                placeholder="000000"
                required
              >
            </div>

            <button
              type="submit"
              class="pzl-btn pzl-primary"
              id="pzgNudge2FASubmit"
            >
              Verify and continue
            </button>

            <button
              type="button"
              class="pzl-2fa-alt"
              id="pzgNudge2FAToggle"
            >
              Use a backup code instead
            </button>

            <button
              type="button"
              class="pzl-2fa-back"
              id="pzgNudge2FABack"
            >
              Back to password
            </button>
          </form>
        </div>

        <p class="pzl-legal">By signing in you agree to our <a href="${CONFIG.termsUrl}" target="_blank" rel="noopener">Terms</a> and <a href="${CONFIG.privacyUrl}" target="_blank" rel="noopener">Privacy Policy</a>.</p>
        <p class="pzl-new">${esc(copy.newLead)} <a data-engage href="${CONFIG.signupUrl}">${esc(copy.newLink)}</a></p>
        ${socialBody}
      </div>
    </div>
  </div>
</div>`;
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var overlay = wrap.firstElementChild;
    var logo = overlay.querySelector('.pzl-logo');
    if (logo) logo.addEventListener('error', function () { logo.style.display = 'none'; });
    return overlay;
  }

  /* ---------------- show / close ---------------- */
  var isOpen = false, timer = null, busy = false, viewShown = false;

  function emit(action, extra) {
    try {
      var detail = { action: action };
      if (extra) Object.keys(extra).forEach(function (k) { detail[k] = extra[k]; });
      window.dispatchEvent(new CustomEvent('pzg:login-nudge', { detail: detail }));
    } catch (e) { /* old browsers */ }
  }

  function showModal(csrfToken, preview, ctxKey) {
    if (isOpen || window.__pzForcedOut) return;      // an admin just signed this member out: the sign-out window is showing (js/presence.js)
    injectAssets();
    var key = ctxKey || detectContext();
    // Variant = how many times it has been shown before (read BEFORE recordShow below):
    // the 1st show uses variant 0, a later show variant 1, so a dismissed message never repeats word for word.
    var copy = copyFor(key, preview ? 0 : shownCount(key));
    var overlay = buildModal(csrfToken, copy);
    var card = overlay.querySelector('.pzl-card');
    var prevFocus = document.activeElement;

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzg-nudge-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';

    isOpen = true;
    window.__pzgLoginNudgeOpen = true;
    if (!preview) { recordShow(key); viewShown = true; }
    emit('shown', { context: copy.key, group: stateKey(key), always: freqFor(key).always });

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzl-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });

    var form = overlay.querySelector('#pzgNudgeForm');
    var errorBox = overlay.querySelector('#pzgNudgeError');
    var submitBtn = overlay.querySelector('#pzgNudgeSubmit');

    var titleEl = overlay.querySelector('#pzgNudgeTitle');
    var subEl = overlay.querySelector('.pzl-sub');

    var oauthBox = overlay.querySelector('.pzl-oauth');
    var passkeyBtn = overlay.querySelector('#pzgNudgePasskey');
    var orBox = overlay.querySelector('.pzl-or');
    var legalBox = overlay.querySelector('.pzl-legal');
    var newBox = overlay.querySelector('.pzl-new');
    var followBody = overlay.querySelector('.pzl-follow-b');

    var twoFactorBox =
      overlay.querySelector('#pzgNudge2FA');

    var twoFactorForm =
      overlay.querySelector('#pzgNudge2FAForm');

    var twoFactorCode =
      overlay.querySelector('#pzgNudge2FACode');

    var twoFactorMethod =
      overlay.querySelector('#pzgNudge2FAMethod');

    var twoFactorLabel =
      overlay.querySelector('#pzgNudge2FALabel');

    var twoFactorToggle =
      overlay.querySelector('#pzgNudge2FAToggle');

    var twoFactorBack =
      overlay.querySelector('#pzgNudge2FABack');

    var twoFactorSubmit =
      overlay.querySelector('#pzgNudge2FASubmit');

    var twoFactorCsrf =
      overlay.querySelector('#pzgNudge2FACsrf');

    var widgetId = null;
    var tsToken = '';
    var closed = false;
    var inTwoFactorStep = false;


    function close(reason) {
      if (closed) return;

      closed = true;

      document.removeEventListener(
        'keydown',
        onKey,
        true
      );

      overlay.classList.remove('pzl-in');

      document.body.classList.remove(
        'pzg-nudge-lock'
      );

      document.body.style.paddingRight =
        prevPad;

      isOpen = false;

      window.__pzgLoginNudgeOpen = false;

      setTimeout(function () {
        if (overlay.parentNode) {
          overlay.parentNode.removeChild(
            overlay
          );
        }
      }, 320);

      try {
        if (
          prevFocus
          &&
          prevFocus.focus
        ) {
          prevFocus.focus({
            preventScroll: true
          });
        }
      } catch (e) {
        /* ignore */
      }

      emit(reason);

      if (
        preview
        ||
        reason === 'engaged'
      ) {
        return;
      }

      recordClose(key);

      var w =
        planNext(
          key,
          false
        );

      if (w !== null) {
        clearTimeout(timer);

        timer =
          setTimeout(
            attempt,
            w
          );
      }
    }


    function onKey(e) {

      if (e.key === 'Escape') {
        e.preventDefault();
        close('dismissed');
        return;
      }

      if (e.key !== 'Tab') {
        return;
      }

      var f =
        card.querySelectorAll(
          'a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]):not([type="hidden"])'
        );

      if (!f.length) {
        return;
      }

      var first = f[0];
      var last = f[f.length - 1];
      var a = document.activeElement;

      if (
        e.shiftKey
        &&
        (
          a === first
          ||
          a === card
        )
      ) {
        e.preventDefault();
        last.focus();

      } else if (
        !e.shiftKey
        &&
        a === last
      ) {
        e.preventDefault();
        first.focus();
      }
    }


    document.addEventListener(
      'keydown',
      onKey,
      true
    );


    overlay
      .querySelector('#pzgNudgeSkip')
      .addEventListener(
        'click',
        function () {
          close('dismissed');
        }
      );


    overlay
      .querySelector('#pzgNudgeClose')
      .addEventListener(
        'click',
        function () {
          close('dismissed');
        }
      );


    overlay.addEventListener(
      'mousedown',
      function (e) {

        if (e.target === overlay) {
          close('dismissed');
        }
      }
    );


    /*
     * Social links stay inside the nudge.
     */

    overlay
      .querySelectorAll('[data-social]')
      .forEach(function (a) {

        a.addEventListener(
          'click',
          function () {

            emit(
              'social',
              {
                platform:
                  a.getAttribute(
                    'data-social'
                  )
              }
            );
          }
        );
      });


    /*
     * OAuth / signup / forgot password leave
     * the current page.
     */

    overlay
      .querySelectorAll('[data-engage]')
      .forEach(function (a) {

        a.addEventListener(
          'click',
          function () {

            if (!preview) {
              recordEngaged(key);
            }

            emit('engaged');
          }
        );
      });


    /*
     * Passkey sign-in.
     *
     * Reuses PhotoZone's existing passkey client and WebAuthn backend.
     * A valid passkey is already strong authentication, so there is no
     * password/TOTP step afterward. On success, stay on this page and
     * simply reload it as an authenticated page.
     */

    if (passkeyBtn) {
      passkeyBtn.disabled = true;
      passkeyBtn.setAttribute('aria-busy', 'true');

      ensurePasskeyScript()
        .then(function (client) {
          if (
            !client
            ||
            typeof client.isSupported !== 'function'
            ||
            !client.isSupported()
          ) {
            passkeyBtn.setAttribute('data-passkey-available', '0');
            passkeyBtn.style.display = 'none';
            return;
          }

          passkeyBtn.setAttribute('data-passkey-available', '1');
          passkeyBtn.disabled = false;
          passkeyBtn.removeAttribute('aria-busy');
        })
        .catch(function () {
          passkeyBtn.setAttribute('data-passkey-available', '0');
          passkeyBtn.style.display = 'none';
        });

      passkeyBtn.addEventListener(
        'click',
        function () {
          if (
            passkeyBtn.disabled
            ||
            inTwoFactorStep
          ) {
            return;
          }

          clearError();

          var originalHtml =
            passkeyBtn.innerHTML;

          passkeyBtn.disabled = true;
          passkeyBtn.setAttribute('aria-busy', 'true');
          passkeyBtn.textContent = 'Waiting for your device…';

          ensurePasskeyScript()
            .then(function (client) {
              if (
                !client
                ||
                typeof client.start !== 'function'
                ||
                typeof client.isSupported !== 'function'
                ||
                !client.isSupported()
              ) {
                throw new Error(
                  'Passkeys are not supported by this browser or device.'
                );
              }

              return client.start({
                redirect: false
              });
            })
            .then(function (result) {
              if (
                !result
                ||
                result.success !== true
              ) {
                throw new Error(
                  'Passkey sign-in could not be completed.'
                );
              }

              if (!preview) {
                recordEngaged(key);
              }

              emit(
                'passkey-success',
                {
                  username:
                    result.username || null
                }
              );

              passkeyBtn.textContent =
                'Signed in';

              pzgNudgeLoggedIn(); window.location.reload();
            })
            .catch(function (error) {
              if (closed) {
                return;
              }

              showError(
                error && error.message
                  ? error.message
                  : 'Passkey sign-in could not be completed.'
              );

              passkeyBtn.disabled = false;
              passkeyBtn.removeAttribute('aria-busy');
              passkeyBtn.innerHTML =
                originalHtml;
            });
        }
      );
    }


    /*
     * Password visibility.
     */

    var eye =
      overlay.querySelector(
        '#pzgNudgeEye'
      );

    var pw =
      overlay.querySelector(
        '#pzgNudgePassword'
      );


    eye.addEventListener(
      'click',
      function () {

        var show =
          pw.type === 'password';

        pw.type =
          show
            ? 'text'
            : 'password';

        eye.setAttribute(
          'aria-label',
          show
            ? 'Hide password'
            : 'Show password'
        );

        eye.firstElementChild.innerHTML =
          show
            ? EYE_OFF
            : EYE;
      }
    );


    /*
     * Turnstile belongs only to the password step.
     */

    ensureTurnstileScript(
      function () {

        if (
          window.turnstile
          &&
          document.body.contains(
            overlay
          )
        ) {

          widgetId =
            window.turnstile.render(
              '#pzgNudgeTurnstile',
              {
                sitekey:
                  CONFIG.turnstileSiteKey,

                theme:
                  'light',

                appearance:
                  CONFIG.turnstileAppearance,

                callback:
                  function (t) {
                    tsToken =
                      t || '';
                  },

                'expired-callback':
                  function () {
                    tsToken = '';
                  },

                'error-callback':
                  function () {
                    tsToken = '';
                  }
              }
            );
        }
      }
    );


    function showError(msg) {

      errorBox.textContent =
        msg;

      errorBox.classList.add(
        'pzl-show'
      );
    }


    function clearError() {

      errorBox.textContent = '';

      errorBox.classList.remove(
        'pzl-show'
      );
    }


    function resetBtn() {

      submitBtn.disabled =
        false;

      submitBtn.textContent =
        'Sign in';
    }


    function reset2FABtn() {

      twoFactorSubmit.disabled =
        false;

      twoFactorSubmit.textContent =
        'Verify and continue';
    }


    function resetCaptcha() {

      tsToken = '';

      if (
        window.turnstile
        &&
        widgetId !== null
      ) {
        window.turnstile.reset(
          widgetId
        );
      }
    }


    function withToken(cb) {

      function current() {

        if (tsToken) {
          return tsToken;
        }

        if (
          window.turnstile
          &&
          widgetId !== null
        ) {

          try {
            return (
              window.turnstile.getResponse(
                widgetId
              )
              || ''
            );

          } catch (e) {
            return '';
          }
        }

        return '';
      }


      var t = current();

      if (
        t
        ||
        widgetId === null
      ) {
        cb(t);
        return;
      }


      submitBtn.textContent =
        'Verifying\u2026';

      var waited = 0;

      var iv =
        setInterval(
          function () {

            waited += 250;

            var tok =
              current();

            if (
              tok
              ||
              waited >= CONFIG.tokenWaitMs
              ||
              closed
            ) {

              clearInterval(iv);

              if (!closed) {
                cb(tok);
              }
            }

          },
          250
        );
    }


    /*
     * Change the same popup from password
     * login into the 2FA step.
     */

    function showTwoFactorStep() {

      inTwoFactorStep = true;

      clearError();

      if (oauthBox) {
        oauthBox.style.display =
          'none';
      }

      if (passkeyBtn) {
        passkeyBtn.style.display =
          'none';
      }

      if (orBox) {
        orBox.style.display =
          'none';
      }

      form.style.display =
        'none';

      if (legalBox) {
        legalBox.style.display =
          'none';
      }

      if (newBox) {
        newBox.style.display =
          'none';
      }

      if (followBody) {
        followBody.style.display =
          'none';
      }


      titleEl.textContent =
        'Two-factor authentication';

      subEl.textContent =
        'Enter the 6-digit code from your authenticator app to continue signing in.';


      twoFactorMethod.value =
        'totp';

      twoFactorLabel.textContent =
        'Authenticator code';

      twoFactorToggle.textContent =
        'Use a backup code instead';

      twoFactorCode.value =
        '';

      twoFactorBox.hidden =
        false;

      reset2FABtn();


      /*
       * Keep the same CSRF token that belongs
       * to this PHP session.
       */

      var csrfField =
        form.querySelector(
          'input[name="csrf_token"]'
        );

      if (
        csrfField
        &&
        twoFactorCsrf
      ) {
        twoFactorCsrf.value =
          csrfField.value;
      }


      setTimeout(
        function () {
          twoFactorCode.focus();
        },
        50
      );
    }


    /*
     * Return to password form if the user wants
     * to start the sign-in again.
     */

    function showPasswordStep() {

      inTwoFactorStep =
        false;

      clearError();

      twoFactorBox.hidden =
        true;

      if (oauthBox) {
        oauthBox.style.display =
          '';
      }

      if (passkeyBtn) {
        passkeyBtn.style.display =
          passkeyBtn.getAttribute('data-passkey-available') === '0'
            ? 'none'
            : '';
      }

      if (orBox) {
        orBox.style.display =
          '';
      }

      form.style.display =
        '';

      if (legalBox) {
        legalBox.style.display =
          '';
      }

      if (newBox) {
        newBox.style.display =
          '';
      }

      if (followBody) {
        followBody.style.display =
          '';
      }


      titleEl.textContent =
        copy.title;

      subEl.textContent =
        copy.sub;

      resetBtn();

      setTimeout(
        function () {

          var loginInput =
            overlay.querySelector(
              '#pzgNudgeLogin'
            );

          if (loginInput) {
            loginInput.focus();
          }

        },
        50
      );
    }


    /*
     * Authenticator / backup-code switch.
     */

    twoFactorToggle.addEventListener(
      'click',
      function () {

        clearError();

        twoFactorCode.value =
          '';

        if (
          twoFactorMethod.value
          === 'totp'
        ) {

          twoFactorMethod.value =
            'backup';

          twoFactorLabel.textContent =
            'Backup code';

          twoFactorToggle.textContent =
            'Use authenticator code instead';

          subEl.textContent =
            'Enter one unused 6-digit backup code to continue signing in.';

        } else {

          twoFactorMethod.value =
            'totp';

          twoFactorLabel.textContent =
            'Authenticator code';

          twoFactorToggle.textContent =
            'Use a backup code instead';

          subEl.textContent =
            'Enter the 6-digit code from your authenticator app to continue signing in.';
        }

        twoFactorCode.focus();
      }
    );


    twoFactorBack.addEventListener(
      'click',
      function () {
        showPasswordStep();
      }
    );


    /*
     * STEP 1:
     * password login
     */

    form.addEventListener(
      'submit',
      function (e) {

        e.preventDefault();

        if (
          submitBtn.disabled
          ||
          inTwoFactorStep
        ) {
          return;
        }

        clearError();

        submitBtn.disabled =
          true;

        submitBtn.textContent =
          'Signing in\u2026';


        /*
         * First try without waiting for the check. A device the account already trusts is let in without it.
         * Any other device is told "needCheck" and the normal check then runs.
         */
        var attempt = function (token, second) {

            if (second && !token && widgetId === null) {
              showError('The security check could not load. Please refresh the page and try again.');
              resetBtn();
              return;
            }

            submitBtn.textContent =
              'Signing in\u2026';

            var fd =
              new FormData(form);

            try { fd.set('pzg_env', window.PZGEnv ? window.PZGEnv.json() : ''); } catch (e) {}

            if (token) {
              fd.set(
                'cf-turnstile-response',
                token
              );
            }


            fetch(
              CONFIG.loginUrl,
              {
                method:
                  'POST',

                body:
                  fd,

                credentials:
                  'same-origin'
              }
            )
              .then(function (r) {

                return r
                  .json()
                  .catch(function () {

                    return {
                      success:
                        false,

                      error:
                        'Unexpected server response.'
                    };
                  });
              })

              .then(function (data) {

                /*
                 * Password correct + 2FA enabled.
                 *
                 * Stay inside the current popup.
                 */

                if (data.needCheck === true && !second) {

                  withToken(function (t) { attempt(t, true); });

                  return;
                }

                if (
                  data.twoFactorRequired
                  === true
                ) {

                  resetCaptcha();

                  showTwoFactorStep();

                  return;
                }


                /*
                 * Account without 2FA.
                 */

                if (
                  data.success === true
                  ||
                  data.reload === true
                ) {

                  if (!preview) {
                    recordEngaged(key);
                  }

                  pzgNudgeLoggedIn(); window.location.reload();

                  return;
                }


                showError(
                  data.error
                  ||
                  'Something went wrong. Please try again.'
                );

                resetCaptcha();
                resetBtn();
              })

              .catch(function () {

                showError(
                  'Network error. Please check your connection and try again.'
                );

                resetCaptcha();
                resetBtn();
              });
        };

        var quick = tsToken || '';
        try {
          if (!quick && window.turnstile && widgetId !== null) { quick = window.turnstile.getResponse(widgetId) || ''; }
        } catch (e2) {}
        attempt(quick, false);
      }
    );


    /*
     * STEP 2:
     * TOTP / backup-code verification
     */

    twoFactorForm.addEventListener(
      'submit',
      function (e) {

        e.preventDefault();

        if (
          twoFactorSubmit.disabled
        ) {
          return;
        }


        clearError();


        var code =
          twoFactorCode.value
            .replace(
              /\D/g,
              ''
            );


        if (code.length !== 6) {

          showError(
            twoFactorMethod.value === 'backup'
              ? 'Enter a valid 6-digit backup code.'
              : 'Enter the 6-digit code from your authenticator app.'
          );

          twoFactorCode.focus();

          return;
        }


        twoFactorCode.value =
          code;

        twoFactorSubmit.disabled =
          true;

        twoFactorSubmit.textContent =
          'Verifying\u2026';


        var fd =
          new FormData(
            twoFactorForm
          );


        fetch(
          CONFIG.verify2faUrl,
          {
            method:
              'POST',

            body:
              fd,

            credentials:
              'same-origin'
          }
        )
          .then(function (r) {

            return r
              .json()
              .catch(function () {

                return {
                  success:
                    false,

                  error:
                    'Unexpected server response.'
                };
              });
          })

          .then(function (data) {

            /*
             * Full password + 2FA login complete.
             */

            if (
              data.success === true
            ) {

              if (!preview) {
                recordEngaged(key);
              }

              twoFactorSubmit.textContent =
                'Signed in';

              pzgNudgeLoggedIn(); window.location.reload();

              return;
            }


            /*
             * Pending password session expired.
             * Keep the user in the same nudge and
             * return to the password step.
             */

            if (
              data.expired === true
            ) {

              showPasswordStep();

              showError(
                data.error
                ||
                'Your verification session expired. Please sign in again.'
              );

              return;
            }


            /*
             * Five-failure / 24-hour lock.
             */

            if (
              data.locked === true
            ) {

              showError(
                data.error
                ||
                'Two-factor verification is temporarily locked.'
              );

              twoFactorCode.disabled =
                true;

              twoFactorToggle.disabled =
                true;

              twoFactorSubmit.disabled =
                true;

              twoFactorSubmit.textContent =
                'Verification locked';

              return;
            }


            /*
             * Wrong authenticator / backup code.
             *
             * verify-ajax.php returns the remaining
             * attempt count in its error text.
             */

            showError(
              data.error
              ||
              'The code you entered is incorrect.'
            );

            twoFactorCode.value =
              '';

            reset2FABtn();

            twoFactorCode.focus();
          })

          .catch(function () {

            showError(
              'Network error. Please check your connection and try again.'
            );

            reset2FABtn();
          });
      }
    );

  }

  /* ---------------- loop ---------------- */
  function attempt() {
    timer = null;
    if (isOpen || busy) return;
    if (document.hidden) { onVisible(attempt); return; }              // don't burn an impression on a background tab
    if (supportOpen()) { onSupportClear(attempt); return; }           // never stack on top of the support nudge
    if (userTyping()) { timer = setTimeout(attempt, 5000); return; }  // never interrupt typing elsewhere on the page

    busy = true;
    getStatus().then(function (d) {
      busy = false;
      if (!d || d.loggedIn) return;                                   // logged in (maybe via another tab): stop for good
      var w = planNext(detectContext(), false);                       // another tab may have shown it meanwhile
      if (w === null) return;
      if (w > 1000) { timer = setTimeout(attempt, w); return; }
      showModal(d.csrfToken || null, false);
    }).catch(function () {
      busy = false;
      timer = setTimeout(attempt, CONFIG.statusRetryMs);
    });
  }

  function boot(tries) {
    getStatus().then(function (d) {
      if (!d || d.loggedIn) return;                                   // logged in: no timers at all
      var w = planNext(detectContext(), true);
      if (w === null) return;
      timer = setTimeout(attempt, w);
    }).catch(function () {
      if (tries < 2) setTimeout(function () { boot(tries + 1); }, CONFIG.statusRetryMs);
    });
  }

  function init() {
    // Auto-show disabled: the nudge opens only via PZGLoginNudge.show()
    return;
  }

  window.PZGLoginNudge = {
    // show()           wording for the current page
    // show('gallery')  force one context (use it for buttons like "Join to upload")
    // show('default')  the plain sign-in wording
    show: function (ctxKey) {
      if (isOpen || busy) return;

      busy = true;

      getStatus()
        .then(function (d) {
          busy = false;

          if (!d) return;

          if (d.loggedIn) {
            pzgNudgeLoggedIn(); window.location.reload();
            return;
          }

          showModal(d.csrfToken || null, true, typeof ctxKey === 'string' ? ctxKey : undefined);
        })
        .catch(function () {
          busy = false;

          alert('The sign-in window could not be loaded. Please refresh the page and try again.');
        });
    },

    // What will the nudge do on this page (or any path)? Handy for checking the rules.
    explain: function (path) {
      var key = path ? detectContext(path) : detectContext();
      var f = freqFor(key), all = readAll(), cs = all.c[stateKey(key)] || emptyCtx(), now = Date.now();
      var iso = function (t) { return t > now ? new Date(t).toISOString() : null; };
      return {
        context: key, group: stateKey(key),
        rule: f.always ? 'every page load' : ((1 + f.repeat.length) + ' show(s) per round, then quiet ' + Math.round(f.cooldown / MIN) + ' min'),
        showsThisRound: cs.n, quietUntil: iso(cs.cd), engagedQuietUntil: iso(all.eng),
        nextShowInMsAfterPageLoad: planNext(key, true)
      };
    },

    reset: function () {
      MEM = null;

      try {
        window.localStorage.removeItem(CONFIG.storageKey);
        window.localStorage.removeItem(CONFIG.legacyStorageKey);
      } catch (e) {
        /* ignore */
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
