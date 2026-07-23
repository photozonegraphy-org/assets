/*!
 * PhotoZone Graphy — Global Site Footer
 * Version: 3.0.0
 * Changelog (3.0.0):
 *  - Fixed: footer content was capped at max-width:1160px and centered, so on any viewport wider than
 *           that (large monitors, ultrawide, TV) it stopped scaling and left large dead space on both
 *           sides. Layout is now truly fluid: no hard max-width, fully fluid clamp()-based padding/gaps,
 *           and grid columns driven by container queries so the footer adapts to its actual rendered
 *           width (including inside narrower containers/sidebars), not just the viewport breakpoint.
 *  - Layout: switched fixed pixel breakpoints to CSS container queries (@container) on the footer
 *           itself, with a viewport-based fallback for browsers without container query support.
 *           Grid now uses auto-fit/minmax so columns add/remove themselves smoothly at any width
 *           instead of snapping between 3 hardcoded layouts.
 *  - New:   back-to-top button (appears after scrolling past the footer's top, smooth-scrolls up).
 *  - New:   scroll-reveal entrance animation for each footer section (IntersectionObserver, GPU-only
 *           transform/opacity, respects prefers-reduced-motion, and only fires once).
 *  - New:   animated underline sweep on nav links, magnetic-ish lift + glow on social/partner/rate
 *           icons, subtle grain/gradient texture on the footer background, live pulsing accent dot,
 *           and a redesigned two-tone "Join / Rate us" strip.
 *  - New:   accessible skip styling (:focus-visible rings) on every interactive element.
 *  - Kept:  all prior 2.0.0 performance work — fetchpriority strategy, lazy-loading with explicit
 *           width/height on every image (fixes the nextECA late-load bug), async font/Font Awesome
 *           loading, idempotent injection guards.
 */
(function () {
  'use strict';

  var CSS = `
  #pzg-footer *,
  #pzg-footer *::before,
  #pzg-footer *::after {
    box-sizing: border-box;
  }

  #pzg-footer {
    --ft-bg: #f5ede0;
    --ft-bg2: #f0e5d3;
    --ft-white: #ffffff;
    --ft-ink: #18130e;
    --ft-ink3: #4d4035;
    --ft-ink4: #7a6b5e;
    --ft-ink5: #a8998c;
    --ft-terra: #c0491f;
    --ft-terra-light: #e07a45;
    --ft-terra-dim: rgba(192, 73, 31, .1);
    --ft-terra-glow: rgba(192, 73, 31, .22);
    --ft-border: rgba(24, 19, 14, .09);
    --ft-spring: cubic-bezier(.34, 1.56, .64, 1);
    --ft-ease: cubic-bezier(.16, 1, .3, 1);
    --ft-font-sans: 'Nunito', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    --ft-font-serif: 'Lora', Georgia, 'Times New Roman', serif;
    --ft-gutter: clamp(20px, 4vw, 64px);
    --ft-r-reveal: 1;

    display: block;
    width: 100%;
    background:
      radial-gradient(1200px 400px at 8% 0%, rgba(192,73,31,.05), transparent 60%),
      radial-gradient(900px 360px at 100% 10%, rgba(192,73,31,.04), transparent 55%),
      linear-gradient(180deg, var(--ft-bg) 0%, var(--ft-bg2) 100%);
    border-top: 1px solid var(--ft-border);
    padding: clamp(40px, 6vw, 56px) 0 0;
    font-family: var(--ft-font-sans);
    color: var(--ft-ink);
    position: relative;
    overflow: hidden;
    container-type: inline-size;
    container-name: pzg-footer-container;
  }

  #pzg-footer::before {
    content: '';
    position: absolute;
    top: -1px; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent 2%, var(--ft-terra) 50%, transparent 98%);
    opacity: .5;
    pointer-events: none;
  }

  /* fluid full-bleed wrap — no hard max-width, scales with the viewport at every size */
  #pzg-footer .ft-wrap {
    width: 100%;
    margin: 0 auto;
    padding: 0 var(--ft-gutter);
  }

  /* soft ceiling only on genuinely huge canvases, kept generous so it still visibly grows */
  @media (min-width: 1900px) {
    #pzg-footer .ft-wrap { max-width: 1720px; }
  }

  #pzg-footer .ft-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: clamp(24px, 3vw, 48px);
    padding-bottom: clamp(28px, 4vw, 40px);
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-col:first-child { grid-column: span 2; }

  @container pzg-footer-container (max-width: 760px) {
    #pzg-footer .ft-col:first-child { grid-column: 1 / -1; }
    #pzg-footer .ft-grid { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
  }

  #pzg-footer .ft-reveal {
    opacity: 0;
    transform: translateY(14px);
    transition: opacity .6s var(--ft-ease), transform .6s var(--ft-ease);
  }

  #pzg-footer .ft-reveal.is-visible {
    opacity: 1;
    transform: translateY(0);
  }

  #pzg-footer .ft-brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  #pzg-footer .ft-logo-img {
    height: 28px;
    width: auto;
    display: block;
    transition: filter .3s var(--ft-ease);
  }

  #pzg-footer .ft-brand-row:hover .ft-logo-img {
    filter: drop-shadow(0 0 10px var(--ft-terra-glow));
  }

  #pzg-footer .ft-live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ft-terra);
    position: relative;
    flex-shrink: 0;
  }

  #pzg-footer .ft-live-dot::after {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: 50%;
    border: 1px solid var(--ft-terra);
    animation: pzg-pulse 2.4s var(--ft-ease) infinite;
  }

  @keyframes pzg-pulse {
    0% { transform: scale(.6); opacity: .8; }
    100% { transform: scale(2.1); opacity: 0; }
  }

  #pzg-footer .ft-brand-desc {
    font-family: var(--ft-font-serif);
    font-style: italic;
    font-size: .8rem;
    color: var(--ft-ink4);
    line-height: 1.8;
    margin-bottom: 18px;
    max-width: 320px;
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
    background: var(--ft-white);
    border: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-ink4);
    font-size: .8rem;
    text-decoration: none;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    will-change: transform;
    transition: color .24s var(--ft-ease),
                border-color .24s var(--ft-ease),
                transform .3s var(--ft-spring),
                box-shadow .3s var(--ft-ease);
  }

  #pzg-footer .ft-social::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--ft-terra);
    transform: translateY(100%);
    transition: transform .3s var(--ft-ease);
    z-index: -1;
    border-radius: inherit;
  }

  #pzg-footer .ft-social:hover {
    color: #fff;
    border-color: var(--ft-terra);
    transform: translateY(-4px);
    box-shadow: 0 8px 18px var(--ft-terra-glow);
  }

  #pzg-footer .ft-social:hover::before { transform: translateY(0); }

  #pzg-footer .ft-social:focus-visible {
    outline: 2px solid var(--ft-terra);
    outline-offset: 2px;
  }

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
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 2px 0;
    text-decoration: none;
    width: fit-content;
    position: relative;
    transition: color .2s var(--ft-ease);
  }

  #pzg-footer .ft-links a::after {
    content: '';
    position: absolute;
    left: 15px;
    right: 0;
    bottom: -1px;
    height: 1px;
    background: var(--ft-terra);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform .3s var(--ft-ease);
  }

  #pzg-footer .ft-links a i {
    font-size: .5rem;
    color: var(--ft-ink5);
    transition: color .2s var(--ft-ease), transform .3s var(--ft-spring);
  }

  #pzg-footer .ft-links a:hover { color: var(--ft-terra); }
  #pzg-footer .ft-links a:hover::after { transform: scaleX(1); }
  #pzg-footer .ft-links a:hover i { color: var(--ft-terra); transform: translateX(3px); }

  #pzg-footer .ft-links a:focus-visible {
    outline: 2px solid var(--ft-terra);
    outline-offset: 3px;
    border-radius: 3px;
  }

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
    background: var(--ft-white);
    border: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-terra);
    font-size: .7rem;
    transition: transform .3s var(--ft-spring), box-shadow .3s var(--ft-ease);
  }

  #pzg-footer .ft-contact:hover .ft-c-icon {
    transform: translateY(-2px) rotate(-4deg);
    box-shadow: 0 6px 14px var(--ft-terra-glow);
  }

  #pzg-footer .ft-c-text {
    font-size: .77rem;
    color: var(--ft-ink4);
    line-height: 1.6;
    padding-top: 3px;
  }

  #pzg-footer .ft-c-text strong {
    display: block;
    font-size: .59rem;
    font-weight: 800;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--ft-ink5);
    margin-bottom: 1px;
  }

  /* Partners */
  #pzg-footer .ft-partners {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: clamp(20px, 3vw, 44px);
    padding: clamp(26px, 4vw, 36px) 0;
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-partners-col { display: flex; flex-direction: column; min-width: 0; }

  #pzg-footer .ft-partners-title {
    font-size: .62rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    margin-bottom: 18px;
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

  #pzg-footer .ft-partner-logos {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    gap: 24px;
    min-height: 56px;
  }

  #pzg-footer .ft-partners-col-right .ft-partner-logos { justify-content: flex-end; }

  @container pzg-footer-container (max-width: 520px) {
    #pzg-footer .ft-partners-col-right .ft-partner-logos { justify-content: flex-start; }
  }

  #pzg-footer .ft-partner-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 56px;
    opacity: .82;
    filter: grayscale(.2);
    will-change: transform;
    transition: transform .3s var(--ft-spring), opacity .25s var(--ft-ease), filter .25s var(--ft-ease);
  }

  #pzg-footer .ft-partner-logo:hover {
    opacity: 1;
    filter: none;
    transform: translateY(-4px) scale(1.05);
  }

  #pzg-footer .ft-partner-logo:focus-visible {
    outline: 2px solid var(--ft-terra);
    outline-offset: 4px;
    border-radius: 6px;
  }

  #pzg-footer .ft-partner-logo img {
    display: block;
    height: 100%;
    width: auto;
    max-width: 160px;
    object-fit: contain;
  }

  /* Rate Us strip — redesigned as a two-tone panel */
  #pzg-footer .ft-rate {
    margin: clamp(24px, 3.5vw, 32px) 0;
    padding: clamp(18px, 2.6vw, 24px) clamp(20px, 3vw, 28px);
    border-radius: 16px;
    background: linear-gradient(135deg, rgba(192,73,31,.06), rgba(192,73,31,.02));
    border: 1px solid rgba(192, 73, 31, .14);
    display: flex;
    align-items: center;
    gap: clamp(16px, 3vw, 44px);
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

  #pzg-footer .ft-rate-label i { color: var(--ft-terra); }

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
    height: 40px;
    padding: 6px 14px;
    border-radius: 10px;
    border: 1px solid rgba(192, 73, 31, .12);
    background: rgba(255,255,255,.5);
    text-decoration: none;
    flex-shrink: 0;
    will-change: transform;
    transition: border-color .22s var(--ft-ease), box-shadow .22s var(--ft-ease),
                transform .3s var(--ft-spring), background .22s var(--ft-ease);
  }

  #pzg-footer .ft-rate-logo:hover {
    border-color: rgba(192, 73, 31, .4);
    box-shadow: 0 6px 16px var(--ft-terra-glow);
    transform: translateY(-3px);
    background: #fff;
  }

  #pzg-footer .ft-rate-logo:focus-visible {
    outline: 2px solid var(--ft-terra);
    outline-offset: 2px;
  }

  #pzg-footer .ft-rate-logo img {
    display: block;
    height: 23px;
    width: auto;
    max-width: 118px;
    object-fit: contain;
  }

  /* Bottom bar */
  #pzg-footer .ft-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: clamp(16px, 2.4vw, 22px) 0;
  }

  #pzg-footer .ft-copy {
    font-size: .72rem;
    font-weight: 500;
    color: var(--ft-ink5);
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  #pzg-footer .ft-copy strong { color: var(--ft-ink3); font-weight: 700; }

  #pzg-footer .ft-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    background: var(--ft-terra-dim);
    border: 1px solid rgba(192, 73, 31, .18);
    font-size: .64rem;
    font-weight: 800;
    color: var(--ft-terra);
    transition: background .2s var(--ft-ease), transform .2s var(--ft-spring);
  }

  #pzg-footer .ft-badge:hover {
    background: var(--ft-terra);
    color: #fff;
    transform: translateY(-2px);
  }

  #pzg-footer .ft-legal { display: flex; gap: 14px; flex-wrap: wrap; }

  #pzg-footer .ft-legal a {
    font-size: .7rem;
    font-weight: 600;
    color: var(--ft-ink5);
    text-decoration: none;
    transition: color .2s var(--ft-ease);
  }

  #pzg-footer .ft-legal a:hover { color: var(--ft-terra); }

  #pzg-footer .ft-legal a:focus-visible {
    outline: 2px solid var(--ft-terra);
    outline-offset: 2px;
    border-radius: 3px;
  }

  /* Back-to-top */
  #pzg-back-to-top {
    position: fixed;
    right: clamp(14px, 2.4vw, 28px);
    bottom: clamp(14px, 2.4vw, 28px);
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--ft-terra);
    color: #fff;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: .95rem;
    cursor: pointer;
    box-shadow: 0 8px 20px var(--ft-terra-glow);
    opacity: 0;
    pointer-events: none;
    transform: translateY(12px) scale(.9);
    transition: opacity .3s var(--ft-ease), transform .3s var(--ft-spring), background .2s var(--ft-ease);
    z-index: 999;
  }

  #pzg-back-to-top.is-shown {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0) scale(1);
  }

  #pzg-back-to-top:hover { background: var(--ft-terra-light); transform: translateY(-3px) scale(1.05); }

  #pzg-back-to-top:focus-visible {
    outline: 2px solid var(--ft-ink);
    outline-offset: 3px;
  }

  /* Container-query column tuning at narrower rendered widths (sidebar/embedded contexts too) */
  @container pzg-footer-container (max-width: 900px) {
    #pzg-footer .ft-grid { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
  }

  @container pzg-footer-container (max-width: 600px) {
    #pzg-footer { padding-top: clamp(28px, 6vw, 36px); }

    #pzg-footer .ft-grid {
      grid-template-columns: 1fr;
      gap: 0;
      padding-bottom: 0;
      border-bottom: none;
    }

    #pzg-footer .ft-col:first-child { grid-column: 1; }

    #pzg-footer .ft-col {
      padding: 16px 0;
      border-bottom: 1px solid rgba(24, 19, 14, .07);
    }

    #pzg-footer .ft-col:last-child { border-bottom: none; }

    #pzg-footer .ft-logo-img { height: 24px; }

    #pzg-footer .ft-brand-desc {
      max-width: 100%;
      font-size: .76rem;
      margin-bottom: 12px;
    }

    #pzg-footer .ft-socials { gap: 6px; }
    #pzg-footer .ft-social { width: 32px; height: 32px; font-size: .76rem; }
    #pzg-footer .ft-col-title { margin-bottom: 10px; }

    #pzg-footer .ft-links {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px 12px;
    }

    #pzg-footer .ft-links a {
      font-size: .75rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #pzg-footer .ft-contacts { gap: 10px; }
    #pzg-footer .ft-contact { align-items: center; }
    #pzg-footer .ft-c-icon { width: 28px; height: 28px; font-size: .65rem; }
    #pzg-footer .ft-c-text { font-size: .73rem; padding-top: 0; }

    #pzg-footer .ft-partners { gap: 14px; padding: 24px 0; grid-template-columns: 1fr; }

    #pzg-footer .ft-partners-title {
      font-size: .56rem;
      letter-spacing: .1em;
      line-height: 1.4;
      margin-bottom: 12px;
    }

    #pzg-footer .ft-partner-logos { gap: 12px; min-height: 36px; justify-content: flex-start !important; }
    #pzg-footer .ft-partner-logo { height: 36px; }
    #pzg-footer .ft-partner-logo img { max-width: 88px; }

    #pzg-footer .ft-rate {
      padding: 18px;
      gap: 14px;
      flex-direction: column;
      align-items: flex-start;
      border-radius: 14px;
    }

    #pzg-footer .ft-rate-logos { gap: 8px; }
    #pzg-footer .ft-rate-logo { height: 34px; padding: 5px 10px; }
    #pzg-footer .ft-rate-logo img { height: 19px; max-width: 92px; }

    #pzg-footer .ft-bottom {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 9px;
      padding: 15px 0 6px;
    }

    #pzg-footer .ft-copy { justify-content: center; font-size: .69rem; }
    #pzg-footer .ft-legal { justify-content: center; gap: 12px; }
    #pzg-footer .ft-badge { font-size: .62rem; padding: 4px 10px; }
  }

  @container pzg-footer-container (max-width: 360px) {
    #pzg-footer .ft-links { grid-template-columns: 1fr; }
    #pzg-footer .ft-partner-logo { height: 32px; }
    #pzg-footer .ft-partner-logo img { max-width: 72px; }
    #pzg-footer .ft-rate-logo { height: 32px; padding: 4px 9px; }
    #pzg-footer .ft-rate-logo img { height: 17px; max-width: 80px; }
  }

  /* Fallback for browsers without @container support (older Safari/Firefox) */
  @supports not (container-type: inline-size) {
    @media (max-width: 1100px) {
      #pzg-footer .ft-grid { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
    }
    @media (max-width: 640px) {
      #pzg-footer .ft-grid { grid-template-columns: 1fr; gap: 0; padding-bottom: 0; border-bottom: none; }
      #pzg-footer .ft-col:first-child { grid-column: 1; }
      #pzg-footer .ft-col { padding: 16px 0; border-bottom: 1px solid rgba(24,19,14,.07); }
      #pzg-footer .ft-col:last-child { border-bottom: none; }
      #pzg-footer .ft-links { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 12px; }
      #pzg-footer .ft-partners { grid-template-columns: 1fr; }
      #pzg-footer .ft-partner-logos { justify-content: flex-start !important; }
      #pzg-footer .ft-rate { flex-direction: column; align-items: flex-start; }
      #pzg-footer .ft-bottom { flex-direction: column; align-items: center; text-align: center; }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #pzg-footer .ft-social,
    #pzg-footer .ft-partner-logo,
    #pzg-footer .ft-rate-logo,
    #pzg-footer .ft-links a i,
    #pzg-footer .ft-links a::after,
    #pzg-footer .ft-c-icon,
    #pzg-footer .ft-badge,
    #pzg-footer .ft-live-dot::after,
    #pzg-back-to-top,
    #pzg-footer .ft-reveal {
      transition: none !important;
      animation: none !important;
    }
    #pzg-footer .ft-reveal { opacity: 1; transform: none; }
  }
  `;

  var HTML = `
  <div class="ft-wrap">
    <div class="ft-grid">
      <div class="ft-col ft-reveal">
        <div class="ft-brand-row">
          <img class="ft-logo-img" src="https://img.photozonegraphy.com/assets/dark_logo.png"
               alt="PhotoZone Graphy" width="150" height="28"
               loading="eager" fetchpriority="high" decoding="async" />
          <span class="ft-live-dot" title="Live &amp; accepting submissions"></span>
        </div>
        <p class="ft-brand-desc">An international photography platform inspiring young photographers through creative contests, global collaboration, and artistic recognition.</p>
        <div class="ft-socials">
          <a href="https://www.facebook.com/photozonegraphy" class="ft-social" title="Facebook" rel="noopener noreferrer" target="_blank"><i class="fab fa-facebook-f"></i></a>
          <a href="https://www.instagram.com/photozonegraphy" class="ft-social" title="Instagram" rel="noopener noreferrer" target="_blank"><i class="fab fa-instagram"></i></a>
          <a href="https://www.youtube.com/@PhotoZoneGraphy" class="ft-social" title="YouTube" rel="noopener noreferrer" target="_blank"><i class="fab fa-youtube"></i></a>
          <a href="https://github.com/photozonegraphy-org" class="ft-social" title="GitHub" rel="noopener noreferrer" target="_blank"><i class="fab fa-github"></i></a>
          <a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social" title="LinkedIn" rel="noopener noreferrer" target="_blank"><i class="fab fa-linkedin-in"></i></a>
        </div>
      </div>

      <div class="ft-col ft-reveal">
        <div class="ft-col-title">Quick Links</div>
        <div class="ft-links">
          <a href="/about"><i class="fa-solid fa-chevron-right"></i> About Us</a>
          <a href="/contests"><i class="fa-solid fa-chevron-right"></i> Contests</a>
          <a href="/gallery"><i class="fa-solid fa-chevron-right"></i> General Gallery</a>
          <a href="/certificates/claim"><i class="fa-solid fa-chevron-right"></i> Claim Certificate</a>
          <a href="/certificates/verify"><i class="fa-solid fa-chevron-right"></i> Verify Certificate</a>
          <a href="/contact"><i class="fa-solid fa-chevron-right"></i> Contact</a>
        </div>
      </div>

      <div class="ft-col ft-reveal">
        <div class="ft-col-title">Platform</div>
        <div class="ft-links">
          <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a>
          <a href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a>
          <a href="/archives"><i class="fa-solid fa-chevron-right"></i> Archives</a>
          <a href="/legal/privacy-policy"><i class="fa-solid fa-chevron-right"></i> Privacy Policy</a>
          <a href="/legal/privacy-policy#sec-cookies"><i class="fa-solid fa-chevron-right"></i> Cookie Policies</a>
          <a href="/legal/terms"><i class="fa-solid fa-chevron-right"></i> Terms &amp; Conditions</a>
        </div>
      </div>

      <div class="ft-col ft-reveal">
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

    <div class="ft-partners ft-reveal">
      <div class="ft-partners-col">
        <div class="ft-partners-title">Supporting Partners</div>
        <div class="ft-partner-logos">
          <a class="ft-partner-logo" href="/go/faaphotography" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/FAAPhotography_logo.webp" alt="FAAPhotography Romania"
                 width="150" height="56" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
          <a class="ft-partner-logo" href="/go/george-wade-photography" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/georgewadephotography_logo.webp" alt="George Wade Photography Canada"
                 width="150" height="56" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
        </div>
      </div>
      <div class="ft-partners-col ft-partners-col-right">
        <div class="ft-partners-title">Media Partners</div>
        <div class="ft-partner-logos">
          <a class="ft-partner-logo" href="/go/terjhazavandor" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/terjhazavandor_logo.webp" alt="Terjhazavandor Romania"
                 width="150" height="56" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
          <a class="ft-partner-logo" href="/go/nexteca" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/nextECA_logo.webp" alt="nextECA Bangladesh"
                 width="150" height="56" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
        </div>
      </div>
    </div>

    <div class="ft-rate ft-reveal">
      <div class="ft-rate-label"><i class="fa-solid fa-star"></i> Rate Us On</div>
      <div class="ft-rate-logos">
        <a class="ft-rate-logo" href="/go/trustpilot" target="_blank" rel="noopener noreferrer" title="Rate us on Trustpilot">
          <img src="https://img.photozonegraphy.com/partners/Trustpilot_reviews_logo.webp" alt="Trustpilot"
               width="118" height="23" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
        <a class="ft-rate-logo" href="/go/facebook-reviews" target="_blank" rel="noopener noreferrer" title="Rate us on Facebook">
          <img src="https://img.photozonegraphy.com/partners/Facebook_reviews_logo.webp" alt="Facebook"
               width="118" height="23" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
      </div>
    </div>

    <div class="ft-bottom ft-reveal">
      <div class="ft-copy">
        <i class="fa-regular fa-copyright" style="font-size:.66rem"></i>
        <span id="pzg-year"></span>&nbsp;<strong>PhotoZone Graphy</strong> — Empowering Creativity Through Global Photography
      </div>
      <div class="ft-badge"><i class="fa-solid fa-globe" style="font-size:.61rem"></i> Multicultural Photography Platform</div>
      <div class="ft-legal">
        <a href="/legal/privacy-policy">Privacy</a>
        <a href="/legal/terms">Terms</a>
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

  // Non-render-blocking stylesheet loader (preload -> swap to stylesheet on load).
  function loadStylesheetAsync(id, href, crossorigin) {
    if (document.getElementById(id)) return;

    var preconnectHref = null;
    try { preconnectHref = new URL(href).origin; } catch (e) {}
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
    if (document.getElementById('pzg-footer')) return null;
    var footer = document.createElement('footer');
    footer.id = 'pzg-footer';
    footer.setAttribute('aria-label', 'Site footer');
    footer.innerHTML = HTML;
    var yearEl = footer.querySelector('#pzg-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    document.body.appendChild(footer);
    return footer;
  }

  function mountBackToTop(footer) {
    if (document.getElementById('pzg-back-to-top')) return;
    var btn = document.createElement('button');
    btn.id = 'pzg-back-to-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    btn.addEventListener('click', function () {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);

    if ('IntersectionObserver' in window && footer) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) btn.classList.add('is-shown');
          else btn.classList.remove('is-shown');
        });
      }, { threshold: 0 });
      io.observe(footer);
    } else {
      window.addEventListener('scroll', function () {
        if (window.scrollY > window.innerHeight) btn.classList.add('is-shown');
        else btn.classList.remove('is-shown');
      }, { passive: true });
    }
  }

  function setupRevealAnimations(footer) {
    if (!footer) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var items = footer.querySelectorAll('.ft-reveal');
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = Array.prototype.indexOf.call(items, el) * 60;
          setTimeout(function () { el.classList.add('is-visible'); }, Math.min(delay, 240));
          obs.unobserve(el);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  function init() {
    injectCSS();
    var footer = mountFooter();
    injectFonts();
    injectFontAwesome();
    mountBackToTop(footer);
    setupRevealAnimations(footer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
