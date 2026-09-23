(function () {
  'use strict';

  var CSS = `
  #pzg-footer *,
  #pzg-footer *::before,
  #pzg-footer *::after {
    box-sizing: border-box;
  }

  #pzg-footer {
    /* ── Speed control: raise to slow down, lower to speed up (seconds per loop) ── */
    --ft-marquee-duration: 38s;

    --ft-bg: #ffffff;
    --ft-panel: #fbfaf9;
    --ft-ink: #17120d;
    --ft-ink3: #47392e;
    --ft-ink4: #756253;
    --ft-ink5: #a3927f;
    --ft-terra: #a83a15;
    --ft-terra-dark: #8c2f10;
    --ft-terra-dim: rgba(168, 58, 21, .08);
    --ft-terra-glow: rgba(168, 58, 21, .25);
    --ft-border: rgba(23, 18, 13, .08);
    --ft-border-strong: rgba(23, 18, 13, .13);
    --ft-spring: cubic-bezier(.34, 1.56, .64, 1);
    --ft-font-sans: 'Nunito', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    --ft-font-serif: 'Lora', Georgia, 'Times New Roman', serif;

    background: var(--ft-bg);
    border-top: 1px solid var(--ft-border);
    padding: 52px 0 0;
    font-family: var(--ft-font-sans);
    color: var(--ft-ink);
    position: relative;
    contain: layout style;
    overflow: hidden;
  }

  #pzg-footer-totop {
    display: block;
    width: 100%;
    background: var(--ft-panel, #fbfaf9);
    border-top: 1px solid rgba(23, 18, 13, .08);
    border-bottom: 1px solid rgba(23, 18, 13, .08);
    color: #47392e;
    font-family: 'Nunito', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    font-size: .78rem;
    font-weight: 700;
    text-align: center;
    padding: 14px 0;
    cursor: pointer;
    transition: background .18s;
  }

  #pzg-footer-totop:hover { background: #f2ece3; }
  #pzg-footer-totop i { margin-right: 6px; font-size: .72rem; }

  #pzg-footer .ft-wrap {
    width: 100%;
    max-width: 1600px;
    margin: 0 auto;
    padding: 0 clamp(20px, 5vw, 64px);
  }

  #pzg-footer .ft-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: clamp(20px, 3vw, 40px);
    padding-bottom: 36px;
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-col-brand { grid-column: span 2; min-width: 260px; }

  #pzg-footer .ft-col-stack {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  #pzg-footer .ft-brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  #pzg-footer .ft-logo-img {
    height: 30px;
    width: auto;
    display: block;
  }

  #pzg-footer .ft-brand-desc {
    font-family: var(--ft-font-serif);
    font-size: .8rem;
    color: var(--ft-ink4);
    line-height: 1.75;
    margin-bottom: 18px;
    max-width: 270px;
  }

  #pzg-footer .ft-socials {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  #pzg-footer .ft-social {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: var(--ft-panel);
    border: 1px solid var(--ft-border-strong);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-ink4);
    font-size: .8rem;
    text-decoration: none;
    will-change: transform;
    transition: background .22s var(--ft-spring),
                border-color .22s,
                color .22s,
                transform .22s var(--ft-spring),
                box-shadow .22s;
  }

  #pzg-footer .ft-social:hover {
    color: #fff;
    transform: translateY(-3px);
    box-shadow: 0 8px 16px rgba(23, 18, 13, .18);
  }

  #pzg-footer .ft-social.fb:hover { background: #1877F2; border-color: #1877F2; }
  #pzg-footer .ft-social.ig:hover { background: linear-gradient(45deg,#F58529,#DD2A7B,#8134AF,#515BD4); border-color: transparent; }
  #pzg-footer .ft-social.yt:hover { background: #FF0000; border-color: #FF0000; }
  #pzg-footer .ft-social.gh:hover { background: #181717; border-color: #181717; }
  #pzg-footer .ft-social.li:hover { background: #0A66C2; border-color: #0A66C2; }

  #pzg-footer .ft-col-title {
    font-size: .62rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  #pzg-footer .ft-col-title::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--ft-border);
  }

  #pzg-footer .ft-links {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  #pzg-footer .ft-links a {
    font-size: .8rem;
    font-weight: 600;
    color: var(--ft-ink4);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 1px 0;
    text-decoration: none;
    transition: color .18s;
  }

  #pzg-footer .ft-links a i {
    font-size: .5rem;
    color: var(--ft-ink5);
    transition: color .18s, transform .18s;
  }

  #pzg-footer .ft-links a:hover { color: var(--ft-terra-dark); }
  #pzg-footer .ft-links a:hover i { color: var(--ft-terra-dark); transform: translateX(3px); }

  #pzg-footer .ft-contacts {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  #pzg-footer .ft-contact {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  #pzg-footer .ft-c-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    flex-shrink: 0;
    background: var(--ft-panel);
    border: 1px solid var(--ft-border-strong);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-terra-dark);
    font-size: .7rem;
  }

  #pzg-footer .ft-c-text {
    font-size: .78rem;
    color: var(--ft-ink4);
    line-height: 1.55;
    padding-top: 3px;
  }

  #pzg-footer .ft-c-text strong {
    display: block;
    font-size: .58rem;
    font-weight: 800;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--ft-ink5);
    margin-bottom: 2px;
  }

  /* ── Partners: unified infinite marquee ── */
  #pzg-footer .ft-partners {
    padding: 32px 0;
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-partners-title {
    font-size: .62rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  #pzg-footer .ft-partners-title::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--ft-border);
  }

  #pzg-footer .ft-marquee {
    position: relative;
    width: 100%;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 8%, #000 92%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 8%, #000 92%, transparent 100%);
  }

  #pzg-footer .ft-marquee-track {
    display: flex;
    align-items: center;
    width: max-content;
    gap: 96px;
    animation: none;
    will-change: transform;
  }

  #pzg-footer .ft-partner-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 56px;
    flex-shrink: 0;
    opacity: .8;
    filter: grayscale(.2);
    will-change: transform;
    transition: transform .22s var(--ft-spring), opacity .22s, filter .22s;
  }

  #pzg-footer .ft-partner-logo:hover {
    opacity: 1;
    filter: none;
    transform: translateY(-3px) scale(1.05);
  }

  #pzg-footer .ft-partner-logo img {
    display: block;
    height: 100%;
    width: auto;
    max-width: 150px;
    object-fit: contain;
  }

  #pzg-footer .ft-rate {
    padding: 28px 0;
    border-bottom: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    gap: clamp(16px, 3.5vw, 44px);
    flex-wrap: wrap;
  }

  #pzg-footer .ft-rate-label {
    font-size: .62rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    white-space: nowrap;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  #pzg-footer .ft-rate-label::after {
    content: '';
    width: 1px;
    height: 24px;
    background: var(--ft-border);
  }

  #pzg-footer .ft-rate-logos {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
  }

  #pzg-footer .ft-rate-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 52px;
    padding: 4px 6px;
    text-decoration: none;
    flex-shrink: 0;
    will-change: transform;
    transition: transform .22s var(--ft-spring), opacity .2s, filter .2s;
    opacity: .85;
    filter: grayscale(.1);
  }

  #pzg-footer .ft-rate-logo:hover {
    transform: translateY(-2px) scale(1.05);
    opacity: 1;
    filter: none;
  }

  #pzg-footer .ft-rate-logo img {
    display: block;
    height: 30px;
    width: auto;
    max-width: 140px;
    object-fit: contain;
  }

  /* ── Payment methods — bigger, more prominent ── */
  #pzg-footer .ft-payments {
    padding: 30px 0;
    border-bottom: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    gap: clamp(16px, 3.5vw, 44px);
    flex-wrap: wrap;
  }

  #pzg-footer .ft-payments-label {
    font-size: .62rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    white-space: nowrap;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  #pzg-footer .ft-payments-label::after {
    content: '';
    width: 1px;
    height: 24px;
    background: var(--ft-border);
  }

  #pzg-footer .ft-payment-logos {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: clamp(18px, 3vw, 34px);
    flex: 1;
  }

  #pzg-footer .ft-payment-logo {
    height: 68px;
    width: 84px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    flex-shrink: 0;
    opacity: .92;
    will-change: transform;
    transition: transform .22s var(--ft-spring), opacity .2s;
  }

  #pzg-footer .ft-payment-logo:hover {
    transform: translateY(-3px) scale(1.06);
    opacity: 1;
  }

  #pzg-footer .ft-payment-logo img {
    display: block;
    height: 100%;
    width: 100%;
    object-fit: contain;
  }

  #pzg-footer .ft-bottom {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
    padding: 18px 0;
  }

  #pzg-footer .ft-origin {
    font-size: .72rem;
    font-weight: 600;
    color: var(--ft-ink5);
    justify-self: start;
  }

  #pzg-footer .ft-copy {
    font-size: .72rem;
    font-weight: 500;
    color: var(--ft-ink5);
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    justify-self: center;
    white-space: nowrap;
  }

  #pzg-footer .ft-copy strong { color: var(--ft-ink3); font-weight: 700; }

  #pzg-footer .ft-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--ft-terra-dim);
    border: 1px solid rgba(168, 58, 21, .2);
    font-size: .64rem;
    font-weight: 800;
    color: var(--ft-terra-dark);
  }

  #pzg-footer .ft-legal { display: flex; gap: 14px; flex-wrap: wrap; justify-self: end; }

  #pzg-footer .ft-legal a {
    font-size: .7rem;
    font-weight: 600;
    color: var(--ft-ink5);
    text-decoration: none;
    transition: color .18s;
  }

  #pzg-footer .ft-legal a:hover { color: var(--ft-terra-dark); }

  @media (max-width: 640px) {
    #pzg-footer { padding-top: 32px; }

    #pzg-footer .ft-payments {
      padding: 20px 0;
      gap: 12px;
      flex-direction: column;
      align-items: flex-start;
    }

    #pzg-footer .ft-payments-label::after { display: none; }
    #pzg-footer .ft-payment-logos { justify-content: flex-start; gap: 16px; }
    #pzg-footer .ft-payment-logo { height: 52px; width: 66px; }

    #pzg-footer .ft-grid {
      grid-template-columns: 1fr;
      gap: 0;
      padding-bottom: 0;
      border-bottom: none;
    }

    #pzg-footer .ft-col-brand { grid-column: span 1; min-width: 0; }

    #pzg-footer .ft-col {
      padding: 16px 0;
      border-bottom: 1px solid rgba(23, 18, 13, .07);
    }

    #pzg-footer .ft-col:last-child { border-bottom: none; }

    #pzg-footer .ft-col-stack { gap: 16px; }

    #pzg-footer .ft-logo-img { height: 25px; }

    #pzg-footer .ft-brand-desc {
      max-width: 100%;
      font-size: .76rem;
      margin-bottom: 13px;
    }

    #pzg-footer .ft-socials { gap: 7px; }
    #pzg-footer .ft-social { width: 32px; height: 32px; font-size: .76rem; }
    #pzg-footer .ft-col-title { margin-bottom: 11px; }

    #pzg-footer .ft-links {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px 12px;
    }

    #pzg-footer .ft-col-stack .ft-links { grid-template-columns: 1fr; }

    #pzg-footer .ft-links a {
      font-size: .76rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #pzg-footer .ft-contacts { gap: 10px; }
    #pzg-footer .ft-contact { align-items: center; }
    #pzg-footer .ft-c-icon { width: 28px; height: 28px; font-size: .66rem; }
    #pzg-footer .ft-c-text { font-size: .74rem; padding-top: 0; }

    #pzg-footer .ft-partners { padding: 24px 0; }
    #pzg-footer .ft-partners-title {
      font-size: .56rem;
      letter-spacing: .1em;
      margin-bottom: 14px;
    }
    #pzg-footer .ft-marquee-track { gap: 32px; }
    #pzg-footer .ft-partner-logo { height: 38px; }
    #pzg-footer .ft-partner-logo img { max-width: 96px; }

    #pzg-footer .ft-rate {
      padding: 22px 0;
      gap: 12px;
      flex-direction: column;
      align-items: flex-start;
    }

    #pzg-footer .ft-rate-label::after { display: none; }
    #pzg-footer .ft-rate-logos { gap: 8px; }
    #pzg-footer .ft-rate-logo { height: 42px; padding: 5px 10px; }
    #pzg-footer .ft-rate-logo img { height: 24px; max-width: 110px; }

    #pzg-footer .ft-bottom {
      grid-template-columns: 1fr;
      justify-items: center;
      text-align: center;
      gap: 9px;
      padding: 16px 0 8px;
    }

    #pzg-footer .ft-origin { justify-self: center; }
    #pzg-footer .ft-copy { justify-content: center; justify-self: center; font-size: .7rem; }
    #pzg-footer .ft-legal { justify-content: center; justify-self: center; gap: 12px; }
    #pzg-footer .ft-badge { font-size: .62rem; padding: 4px 10px; }
    #pzg-footer-totop { font-size: .74rem; padding: 12px 0; }
  }

  @media (max-width: 400px) {
    #pzg-footer .ft-wrap { padding: 0 16px; }
    #pzg-footer .ft-links { grid-template-columns: 1fr; }
    #pzg-footer .ft-marquee-track { gap: 24px; }
    #pzg-footer .ft-partner-logo { height: 32px; }
    #pzg-footer .ft-partner-logo img { max-width: 76px; }
    #pzg-footer .ft-rate-logo { height: 38px; padding: 4px 9px; }
    #pzg-footer .ft-rate-logo img { height: 20px; max-width: 96px; }
    #pzg-footer .ft-payment-logo { height: 46px; width: 58px; }
    #pzg-footer .ft-brand-desc { font-size: .72rem; }
    #pzg-footer .ft-social { width: 30px; height: 30px; font-size: .72rem; }
    #pzg-footer .ft-col-title { font-size: .58rem; }
    #pzg-footer .ft-copy { font-size: .66rem; }
    #pzg-footer .ft-legal a { font-size: .66rem; }
    #pzg-footer .ft-origin { font-size: .66rem; }
  }

  @media (prefers-reduced-motion: reduce) {
    #pzg-footer .ft-social,
    #pzg-footer .ft-partner-logo,
    #pzg-footer .ft-rate-logo,
    #pzg-footer .ft-payment-logo,
    #pzg-footer .ft-links a i {
      transition: none !important;
    }
  }
  `;

  /* Partner data — single source list; add new partners here and the
     marquee keeps working with no layout changes. */
  var PARTNERS = [
    { href: '/go/faaphotography', src: 'https://img.photozonegraphy.com/partners/FAAPhotography_logo.webp', alt: 'FAAPhotography Romania' },
    { href: '/go/george-wade-photography', src: 'https://img.photozonegraphy.com/partners/georgewadephotography_logo.svg', alt: 'George Wade Photography Canada' },
    { href: '/go/terjhazavandor', src: 'https://img.photozonegraphy.com/partners/terjhazavandor_logo.svg', alt: 'Terjhazavandor Romania' },
    { href: '/go/nexteca', src: 'https://img.photozonegraphy.com/partners/nextECA_logo.svg', alt: 'nextECA Bangladesh' }
  ];

  function partnerLogoHTML(p) {
    return '<a class="ft-partner-logo" href="' + p.href + '" target="_blank" rel="noopener noreferrer">' +
      '<img src="' + p.src + '" alt="' + p.alt + '" width="150" height="56" loading="eager" decoding="async" fetchpriority="low" /></a>';
  }

  function buildMarqueeHTML() {
    var MIN_HALF_WIDTH_PX = 2600;
    var approxLogoWidth = 150;   // matches .ft-partner-logo img max-width
    var gapWidth = 96;           // matches .ft-marquee-track gap
    var perLogoSpace = approxLogoWidth + gapWidth;
    var perListWidth = PARTNERS.length * perLogoSpace;

    var repeats = Math.max(2, Math.ceil(MIN_HALF_WIDTH_PX / perListWidth));
    var block = PARTNERS.map(partnerLogoHTML).join('');
    var blocks = [];
    for (var r = 0; r < repeats; r++) blocks.push(block);
    // Duplicate the whole repeated run once more so there's always a
    // second copy ready to slide in behind the first — the JS loop
    // below measures the exact pixel width of ONE run and translates
    // by that exact amount, so the seam is pixel-perfect regardless
    // of each logo's real rendered width or image-load timing.
    var run = blocks.join('');
    return run + run;
  }

  /* Drives the marquee with real measured pixels instead of a CSS
     -50% guess. -50% assumes both halves render to IDENTICAL widths,
     but logo images can load at slightly different natural sizes or
     finish loading after the animation already started — any mismatch
     there is exactly what caused the visible "stop and restart" jump.
     Measuring the actual rendered width of one run and animating by
     that many pixels removes the guesswork entirely. */
  function startMarquee(marqueeEl, track) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return; // respect the user's OS-level motion preference — stay static
    }

    var runWidth = 0;
    var frame = null;
    var lastTime = null;
    var offset = 0;
    var pxPerSecond = 0;

    function measure() {
      // One "run" is half of the track's full (duplicated) content.
      runWidth = track.scrollWidth / 2;
      pxPerSecond = runWidth / getDurationSeconds();
    }

    function getDurationSeconds() {
      var raw = getComputedStyle(marqueeEl.closest('#pzg-footer') || document.documentElement)
        .getPropertyValue('--ft-marquee-duration').trim();
      var seconds = parseFloat(raw);
      return (seconds > 0) ? seconds : 38;
    }

    function tick(now) {
      frame = requestAnimationFrame(tick);
      if (track.classList.contains('ft-paused')) { lastTime = now; return; }
      if (lastTime === null) { lastTime = now; return; }
      var dt = (now - lastTime) / 1000;
      lastTime = now;
      if (!runWidth) return;
      offset -= pxPerSecond * dt;
      if (offset <= -runWidth) offset += runWidth; // seamless: shift by exactly one run
      track.style.transform = 'translateX(' + offset + 'px)';
    }

    // Measure immediately using the layout that's already present —
    // width/height attributes on the <img> tags mean the browser can
    // reserve their box size before the image bytes even arrive, so
    // track.scrollWidth is meaningful right away. No need to wait on
    // image load events at all (that was the actual bug: lazy-loaded,
    // below-the-fold images could delay or never fire 'load', leaving
    // runWidth stuck at 0 and the marquee frozen forever).
    measure();

    // Re-measure once more shortly after mount and on resize, in case
    // fonts/images shift real rendered widths slightly from their
    // reserved attribute sizes.
    setTimeout(measure, 500);
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 200);
    });

    frame = requestAnimationFrame(tick);

    // Pause on hover (desktop) and whenever the tab is hidden.
    marqueeEl.addEventListener('mouseenter', function () { track.classList.add('ft-paused'); });
    marqueeEl.addEventListener('mouseleave', function () { track.classList.remove('ft-paused'); });
    document.addEventListener('visibilitychange', function () {
      track.classList.toggle('ft-paused', document.hidden);
    });
  }

  var HTML = `
  <div class="ft-wrap">
    <div class="ft-grid">
      <div class="ft-col ft-col-brand">
        <div class="ft-brand-row">
          <a href="/" aria-label="PhotoZone Graphy home">
            <img class="ft-logo-img" src="https://img.photozonegraphy.com/assets/dark_logo.png"
                 alt="PhotoZone Graphy" width="150" height="30"
                 loading="eager" fetchpriority="high" decoding="async" />
          </a>
        </div>
        <p class="ft-brand-desc">Bangladesh's First Youth-Led International Photography Platform<br>Connecting Photographers Across 16+ Countries Through Contests, Multinational Juries, Creative Tools &amp; Digital Services</p>
        <div class="ft-socials">
          <a href="https://www.facebook.com/photozonegraphy" class="ft-social fb" title="Facebook" rel="noopener noreferrer" target="_blank"><i class="fab fa-facebook-f"></i></a>
          <a href="https://www.instagram.com/photozonegraphy" class="ft-social ig" title="Instagram" rel="noopener noreferrer" target="_blank"><i class="fab fa-instagram"></i></a>
          <a href="https://www.youtube.com/@PhotoZoneGraphy" class="ft-social yt" title="YouTube" rel="noopener noreferrer" target="_blank"><i class="fab fa-youtube"></i></a>
          <a href="https://github.com/photozonegraphy-org" class="ft-social gh" title="GitHub" rel="noopener noreferrer" target="_blank"><i class="fab fa-github"></i></a>
          <a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social li" title="LinkedIn" rel="noopener noreferrer" target="_blank"><i class="fab fa-linkedin-in"></i></a>
        </div>
      </div>

      <div class="ft-col">
        <div class="ft-col-title">Quick Links</div>
        <div class="ft-links">
          <a href="/about"><i class="fa-solid fa-chevron-right"></i> About Us</a>
          <a href="/contests"><i class="fa-solid fa-chevron-right"></i> Contests</a>
          <a href="/gallery"><i class="fa-solid fa-chevron-right"></i> General Gallery</a>
        </div>
      </div>

      <div class="ft-col ft-col-stack">
        <div>
          <div class="ft-col-title">Certificates</div>
          <div class="ft-links">
            <a href="/certificates/claim"><i class="fa-solid fa-chevron-right"></i> Claim Certificate</a>
            <a href="/certificates/verify"><i class="fa-solid fa-chevron-right"></i> Verify Certificate</a>
          </div>
        </div>
        <div class="ft-col-substack">
          <div class="ft-col-title">Platform</div>
          <div class="ft-links">
            <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a>
            <a href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a>
            <a href="/archives"><i class="fa-solid fa-chevron-right"></i> Archives</a>
          </div>
        </div>
      </div>

      <div class="ft-col">
        <div class="ft-col-title">Legal</div>
        <div class="ft-links">
          <a href="/legal/privacy-policy"><i class="fa-solid fa-chevron-right"></i> Privacy Policy</a>
          <a href="/legal/privacy-policy#sec-cookies"><i class="fa-solid fa-chevron-right"></i> Cookie Policies</a>
          <a href="/legal/terms"><i class="fa-solid fa-chevron-right"></i> Terms &amp; Conditions</a>
          <a href="/legal/refund-policy"><i class="fa-solid fa-chevron-right"></i> Refund Policy</a>
        </div>
      </div>

      <div class="ft-col">
        <div class="ft-col-title">Contact</div>
        <div class="ft-contacts">
          <div class="ft-contact">
            <div class="ft-c-icon"><i class="fa-solid fa-envelope"></i></div>
            <div class="ft-c-text"><strong>Email</strong>info@photozonegraphy.com</div>
          </div>
          <div class="ft-contact">
            <div class="ft-c-icon"><i class="fa-solid fa-phone"></i></div>
            <div class="ft-c-text"><strong>Phone</strong>+880 15772 56859</div>
          </div>
          <div class="ft-contact">
            <div class="ft-c-icon"><i class="fa-solid fa-location-dot"></i></div>
            <div class="ft-c-text"><strong>Location</strong>Sylhet, Bangladesh</div>
          </div>
        </div>
      </div>
    </div>

    <div class="ft-partners">
      <div class="ft-partners-title">Our Partners</div>
      <div class="ft-marquee" id="pzg-partner-marquee">
        <div class="ft-marquee-track" id="pzg-partner-track">__PARTNER_LOGOS__</div>
      </div>
    </div>

    <div class="ft-rate">
      <div class="ft-rate-label">Rate Us On</div>
      <div class="ft-rate-logos">
        <a class="ft-rate-logo" href="/go/trustpilot" target="_blank" rel="noopener noreferrer" title="Rate us on Trustpilot">
          <img src="https://img.photozonegraphy.com/partners/Trustpilot_reviews_logo.svg" alt="Trustpilot"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
        <a class="ft-rate-logo" href="/go/facebook-reviews" target="_blank" rel="noopener noreferrer" title="Rate us on Facebook">
          <img src="https://img.photozonegraphy.com/partners/Facebook_reviews_logo.svg" alt="Facebook"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
        <a class="ft-rate-logo" href="/go/simple-reviews-photozone-graphy" target="_blank" rel="noopener noreferrer" title="Rate us on PhotoZone Graphy">
          <img src="https://img.photozonegraphy.com/partners/simple-review-logo-photozone.svg" alt="PhotoZone Graphy Reviews"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
      </div>
    </div>

    <div class="ft-payments">
      <div class="ft-payments-label">
        We Accept
      </div>
      <div class="ft-payment-logos">
        <a class="ft-payment-logo" href="/membership" title="Visa">
          <img src="https://img.photozonegraphy.com/payments/visa.svg" alt="Visa" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="Mastercard">
          <img src="https://img.photozonegraphy.com/payments/mastercard.svg" alt="Mastercard" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="Apple Pay">
          <img src="https://img.photozonegraphy.com/payments/apple-pay.svg" alt="Apple Pay" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="Google Pay">
          <img src="https://img.photozonegraphy.com/payments/gpay.svg" alt="Google Pay" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="PayPal">
          <img src="https://img.photozonegraphy.com/payments/paypal.svg" alt="PayPal" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="bKash">
          <img src="https://img.photozonegraphy.com/payments/bkash.svg" alt="bKash" loading="lazy" decoding="async">
        </a>
        <a class="ft-payment-logo" href="/membership" title="Nagad">
          <img src="https://img.photozonegraphy.com/payments/nagad.svg" alt="Nagad" loading="lazy" decoding="async">
        </a>
      </div>
    </div>

    <div class="ft-bottom">
      <div class="ft-origin">Controlled from Bangladesh</div>
      <div class="ft-copy">
        <i class="fa-regular fa-copyright" style="font-size:.66rem"></i>
        <span id="pzg-year"></span>&nbsp;<strong>PhotoZone Graphy</strong> — Connecting the World Through Photography
      </div>
      <div class="ft-legal">
        <a href="/legal/privacy-policy">Privacy</a>
        <a href="/legal/terms">Terms</a>
        <a href="/legal/refund-policy">Refund Policy</a>
        <a href="/legal/privacy-policy#sec-cookies">Cookies</a>
      </div>
    </div>
  </div>
  `;

  function injectCSS() {
    if (document.getElementById('pzg-footer-css')) return;
    var style = document.createElement('style');
    style.id = 'pzg-footer-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function loadStylesheetAsync(id, href, crossorigin) {
    if (document.getElementById(id)) return;

    var preconnectHref = null;
    try { preconnectHref = new URL(href).origin; } catch (e) { }
    if (preconnectHref && !document.querySelector('link[rel="preconnect"][href="' + preconnectHref + '"]')) {
      var pre = document.createElement('link');
      pre.rel = 'preconnect';
      pre.href = preconnectHref;
      if (crossorigin) pre.crossOrigin = 'anonymous';
      document.head.appendChild(pre);
    }

    var link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = href;
    if (crossorigin) link.crossOrigin = 'anonymous';
    link.media = 'print';
    link.onload = function () { this.media = 'all'; };
    document.head.appendChild(link);

    var noscript = document.createElement('noscript');
    var fallback = document.createElement('link');
    fallback.rel = 'stylesheet';
    fallback.href = href;
    noscript.appendChild(fallback);
    document.head.appendChild(noscript);
  }

  function injectFonts() {
    loadStylesheetAsync(
      'pzg-google-fonts',
      'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Lora:ital@0;1&display=swap',
      true
    );
  }

  function injectFontAwesome() {
    if (document.querySelector('link[href*="font-awesome"]')) return;
    loadStylesheetAsync(
      'pzg-font-awesome',
      'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
      true
    );
  }

  function mountFooter() {
    if (document.getElementById('pzg-footer')) return;

    var toTop = document.createElement('div');
    toTop.id = 'pzg-footer-totop';
    toTop.setAttribute('role', 'button');
    toTop.setAttribute('tabindex', '0');
    toTop.innerHTML = '<i class="fa-solid fa-angle-up" aria-hidden="true"></i>Back to top';
    var scrollTop = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    toTop.addEventListener('click', scrollTop);
    toTop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollTop(); }
    });
    document.body.appendChild(toTop);

    var footer = document.createElement('footer');
    footer.id = 'pzg-footer';
    footer.setAttribute('aria-label', 'Site footer');
    footer.innerHTML = HTML.replace('__PARTNER_LOGOS__', buildMarqueeHTML());
    var yearEl = footer.querySelector('#pzg-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    document.body.appendChild(footer);

    // JS-driven marquee: measures real rendered widths and animates by
    // exact pixels, so the loop never shows a seam/jump (see startMarquee).
    var track = footer.querySelector('#pzg-partner-track');
    var marqueeEl = footer.querySelector('#pzg-partner-marquee');
    if (track && marqueeEl) {
      startMarquee(marqueeEl, track);
    }
  }

  /* Public control: window.pzgFooter.setMarqueeSpeed(seconds)
     lets you tune the loop duration live from devtools or a future
     admin setting, without touching this file. Lower = faster. */
  window.pzgFooter = window.pzgFooter || {};
  window.pzgFooter.setMarqueeSpeed = function (seconds) {
    var footer = document.getElementById('pzg-footer');
    if (footer && seconds > 0) {
      footer.style.setProperty('--ft-marquee-duration', seconds + 's');
    }
  };

  function init() {
    injectCSS();
    mountFooter();
    injectFonts();
    injectFontAwesome();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
