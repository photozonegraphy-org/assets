(function () {
    'use strict';

    /* ─────────────────────────────────────────────
       1.  CSS
    ───────────────────────────────────────────── */
    const CSS = `
/* === PZG Footer Reset / Scope === */
#pzg-footer *,
#pzg-footer *::before,
#pzg-footer *::after {
  box-sizing: border-box;
}

/* === Hardcoded design tokens — isolated from the host page === */
#pzg-footer {
  --ft-bg:        #f5ede0;
  --ft-white:     #ffffff;
  --ft-ink:       #18130e;
  --ft-ink3:      #4d4035;
  --ft-ink4:      #7a6b5e;
  --ft-ink5:      #a8998c;
  --ft-terra:     #c0491f;
  --ft-terra-dim: rgba(192,73,31,.1);
  --ft-terra-glow:rgba(192,73,31,.22);
  --ft-border:    rgba(24,19,14,.09);
  --ft-spring:    cubic-bezier(.34,1.56,.64,1);

  background: #f5ede0;
  border-top: 1px solid rgba(24,19,14,.09);
  padding: 64px 0 0;
  font-family: 'Nunito', system-ui, sans-serif;
  color: #18130e;
  position: relative;
}

/* Thin accent line along the very top edge of the footer */
#pzg-footer::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 5%, var(--ft-terra) 50%, transparent 95%);
  opacity: .45;
  pointer-events: none;
}

/* Wrapper */
#pzg-footer .ft-wrap {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 clamp(16px, 4vw, 48px);
}

/* ── Top grid ── */
#pzg-footer .ft-grid {
  display: grid;
  grid-template-columns: 1.8fr 1fr 1fr 1.3fr;
  gap: clamp(24px, 4vw, 56px);
  padding-bottom: 48px;
  border-bottom: 1px solid var(--ft-border);
}

/* Brand column */
#pzg-footer .ft-brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

#pzg-footer .ft-logo-img {
  height: 36px;
  width: auto;
  display: block;
  /* keep the transparent PNG looking clean on the parchment bg */
  filter: none;
}

#pzg-footer .ft-brand-desc {
  font-family: 'Lora', Georgia, serif;
  font-size: .81rem;
  color: var(--ft-ink4);
  line-height: 1.85;
  margin-bottom: 20px;
  max-width: 270px;
}

/* Socials */
#pzg-footer .ft-socials {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

#pzg-footer .ft-social {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: var(--ft-white);
  border: 1px solid var(--ft-border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ft-ink4);
  font-size: .84rem;
  text-decoration: none;
  transition: background .26s var(--ft-spring),
              border-color .26s,
              color .26s,
              transform .26s var(--ft-spring),
              box-shadow .26s;
}

#pzg-footer .ft-social:hover {
  background: var(--ft-terra);
  border-color: var(--ft-terra);
  color: #fff;
  transform: translateY(-4px);
  box-shadow: 0 7px 18px var(--ft-terra-glow);
}

/* Column titles */
#pzg-footer .ft-col-title {
  font-size: .64rem;
  font-weight: 800;
  letter-spacing: .2em;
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

/* Links */
#pzg-footer .ft-links {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

#pzg-footer .ft-links a {
  font-size: .81rem;
  font-weight: 600;
  color: var(--ft-ink4);
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 2px 0;
  text-decoration: none;
  transition: color .2s;
}

#pzg-footer .ft-links a i {
  font-size: .55rem;
  color: var(--ft-ink5);
  transition: color .2s, transform .2s;
}

#pzg-footer .ft-links a:hover { color: var(--ft-terra); }
#pzg-footer .ft-links a:hover i { color: var(--ft-terra); transform: translateX(3px); }

/* Contacts */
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
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
  background: var(--ft-white);
  border: 1px solid var(--ft-border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ft-terra);
  font-size: .72rem;
}

#pzg-footer .ft-c-text {
  font-size: .78rem;
  color: var(--ft-ink4);
  line-height: 1.6;
}

#pzg-footer .ft-c-text strong {
  display: block;
  font-size: .6rem;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
  color: var(--ft-ink5);
  margin-bottom: 1px;
}

/* ── Partners (Collaboration / Promotion) ──
   Self-flowing layout: each logo is an independent flex item with a
   fixed height and a flexible width (capped by max-width). Adding or
   removing <a class="ft-partner-logo"> blocks from either column just
   re-wraps the row — no column counts or widths to maintain by hand.
   Logos are expected to be transparent PNGs, so they sit directly on
   the footer's parchment background with no card/border around them. */
#pzg-footer .ft-partners {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(24px, 4vw, 56px);
  padding: 40px 0;
  border-bottom: 1px solid var(--ft-border);
}

#pzg-footer .ft-partners-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* Separate from .ft-col-title so its size/spacing can be tuned for the
   narrower partner columns without touching the other footer columns */
#pzg-footer .ft-partners-title {
  font-size: .64rem;
  font-weight: 800;
  letter-spacing: .2em;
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

#pzg-footer .ft-partner-logos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: center;
  gap: 28px;
  min-height: 68px; /* keeps row height steady even with 0 or 1 logo */
}

/* Promotion column lives on the right — keep its logos flush right */
#pzg-footer .ft-partners-col-right .ft-partner-logos {
  justify-content: flex-end;
}

/* Logo cards: fixed height keeps every logo perfectly aligned on the
   same baseline regardless of its native size; width follows the
   image's own aspect ratio up to max-width. */
#pzg-footer .ft-partner-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 68px;
  opacity: .82;
  filter: grayscale(.15);
  transition: transform .26s var(--ft-spring),
              opacity .26s,
              filter .26s;
}

#pzg-footer .ft-partner-logo:hover {
  opacity: 1;
  filter: none;
  transform: translateY(-4px) scale(1.05);
}

#pzg-footer .ft-partner-logo img {
  display: block;
  height: 100%;
  width: auto;
  max-width: 190px;
  object-fit: contain;
}

/* ── Bottom bar ── */
#pzg-footer .ft-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 20px 0;
}

#pzg-footer .ft-copy {
  font-size: .73rem;
  font-weight: 500;
  color: var(--ft-ink5);
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

#pzg-footer .ft-copy strong {
  color: var(--ft-ink3);
  font-weight: 700;
}

#pzg-footer .ft-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--ft-terra-dim);
  border: 1px solid rgba(192,73,31,.18);
  font-size: .65rem;
  font-weight: 800;
  color: var(--ft-terra);
}

#pzg-footer .ft-legal {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

#pzg-footer .ft-legal a {
  font-size: .71rem;
  font-weight: 600;
  color: var(--ft-ink5);
  text-decoration: none;
  transition: color .2s;
}

#pzg-footer .ft-legal a:hover { color: var(--ft-terra); }

/* ════════════════════════════════════════════
   TABLET  ≤ 1100 px
════════════════════════════════════════════ */
@media (max-width: 1100px) {
  #pzg-footer .ft-grid {
    grid-template-columns: 1fr 1fr;
    gap: 32px 40px;
  }
}

/* ════════════════════════════════════════════
   MOBILE  ≤ 640 px
════════════════════════════════════════════ */
@media (max-width: 640px) {
  #pzg-footer {
    padding-top: 36px;
  }

  /* Single column, each section separated by a hairline */
  #pzg-footer .ft-grid {
    grid-template-columns: 1fr;
    gap: 0;
    padding-bottom: 0;
    border-bottom: none;
  }

  #pzg-footer .ft-col {
    padding: 18px 0;
    border-bottom: 1px solid rgba(24,19,14,.07);
  }
  #pzg-footer .ft-col:last-child { border-bottom: none; }

  /* Logo stays its natural size */
  #pzg-footer .ft-logo-img { height: 28px; }

  /* Brand desc full width */
  #pzg-footer .ft-brand-desc {
    max-width: 100%;
    font-size: .79rem;
    margin-bottom: 14px;
  }

  /* Social row — keep compact, aligned left */
  #pzg-footer .ft-socials { gap: 7px; }
  #pzg-footer .ft-social { width: 34px; height: 34px; font-size: .8rem; }

  /* Column title */
  #pzg-footer .ft-col-title { margin-bottom: 12px; }

  /* Links — 2-col grid, tighter */
  #pzg-footer .ft-links {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px 12px;
  }
  #pzg-footer .ft-links a {
    font-size: .78rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Contacts — stack vertically, cleaner on narrow screens */
  #pzg-footer .ft-contacts {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  #pzg-footer .ft-contact { align-items: center; }
  #pzg-footer .ft-c-icon { width: 30px; height: 30px; font-size: .68rem; flex-shrink: 0; }
  #pzg-footer .ft-c-text { font-size: .75rem; }

  /* Partners — keep Collaboration (left) / Promotion (right) side by
     side, just scaled down to fit narrow screens */
  #pzg-footer .ft-partners {
    gap: 14px;
    padding: 28px 0;
  }
  #pzg-footer .ft-partners-title {
    display: block;
    font-size: .58rem;
    letter-spacing: .12em;
    line-height: 1.4;
    margin-bottom: 12px;
  }
  #pzg-footer .ft-partners-title::after {
    display: none;
  }
  #pzg-footer .ft-partner-logos {
    gap: 12px;
    min-height: 40px;
  }
  #pzg-footer .ft-partner-logo {
    height: 40px;
  }
  #pzg-footer .ft-partner-logo img {
    max-width: 92px;
  }

  /* Bottom bar — centred, compact */
  #pzg-footer .ft-bottom {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
    padding: 16px 0 8px;
  }
  #pzg-footer .ft-copy { justify-content: center; font-size: .7rem; }
  #pzg-footer .ft-legal { justify-content: center; gap: 12px; }
  #pzg-footer .ft-badge { font-size: .63rem; padding: 4px 10px; }
}

/* ════════════════════════════════════════════
   VERY SMALL  ≤ 380 px
════════════════════════════════════════════ */
@media (max-width: 380px) {
  #pzg-footer .ft-links { grid-template-columns: 1fr; }

  /* Partners — squeeze a little further on very narrow phones */
  #pzg-footer .ft-partners { gap: 10px; }
  #pzg-footer .ft-partners-title { font-size: .52rem; letter-spacing: .08em; }
  #pzg-footer .ft-partner-logo { height: 34px; }
  #pzg-footer .ft-partner-logo img { max-width: 74px; }
}
`;

    /* ─────────────────────────────────────────────
       2.  HTML
    ───────────────────────────────────────────── */
    const HTML = `
<div class="ft-wrap">
  <div class="ft-grid">

    <!-- Brand -->
    <div class="ft-col">
      <div class="ft-brand-row">
        <img
          class="ft-logo-img"
          src="https://img.photozonegraphy.com/assets/dark_logo.png"
          alt="PhotoZone Graphy"
        />
      </div>
      <p class="ft-brand-desc">
        An international photography platform inspiring young
        photographers through creative contests, global collaboration,
        and artistic recognition.
      </p>
      <div class="ft-socials">
        <a href="https://www.facebook.com/profile.php?id=61571419907842" class="ft-social" title="Facebook" rel="noopener noreferrer" target="_blank">
          <i class="fab fa-facebook-f"></i>
        </a>
        <a href="https://www.instagram.com/photozonegraphy" class="ft-social" title="Instagram" rel="noopener noreferrer" target="_blank">
          <i class="fab fa-instagram"></i>
        </a>
        <a href="https://www.youtube.com/@PhotoZoneGraphy" class="ft-social" title="YouTube" rel="noopener noreferrer" target="_blank">
          <i class="fab fa-youtube"></i>
        </a>
        <a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social" title="LinkedIn" rel="noopener noreferrer" target="_blank">
          <i class="fab fa-linkedin-in"></i>
        </a>
      </div>
    </div>

    <!-- Quick Links -->
    <div class="ft-col">
      <div class="ft-col-title">Quick Links</div>
      <div class="ft-links">
        <a href="/about"><i class="fa-solid fa-chevron-right"></i> About Us</a>
        <a href="/contests"><i class="fa-solid fa-chevron-right"></i> Contests</a>
        <a href="/gallery"><i class="fa-solid fa-chevron-right"></i> Gallery</a>
        <a href="/Team"><i class="fa-solid fa-chevron-right"></i> Jury Panel</a>
        <a href="/certificates/claim"><i class="fa-solid fa-chevron-right"></i> Claim Certificate</a>
        <a href="/certificates/verify"><i class="fa-solid fa-chevron-right"></i> Verify Certificate</a>
        <a href="/contact"><i class="fa-solid fa-chevron-right"></i> Contact</a>
      </div>
    </div>

    <!-- Platform -->
    <div class="ft-col">
      <div class="ft-col-title">Platform</div>
      <div class="ft-links">
        <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a>
        <a href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a>
        <a href="/archives"><i class="fa-solid fa-chevron-right"></i> Archives</a>
        <a href="/Team"><i class="fa-solid fa-chevron-right"></i> Jury Panel</a>
        <a href="/legal/privacy-policy"><i class="fa-solid fa-chevron-right"></i> Privacy Policy</a>
        <a href="/legal/terms"><i class="fa-solid fa-chevron-right"></i> Terms of Use</a>
      </div>
    </div>

    <!-- Contact -->
    <div class="ft-col">
      <div class="ft-col-title">Contact</div>
      <div class="ft-contacts">
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-envelope"></i></div>
          <div class="ft-c-text">
            <strong>Email</strong>
            info@photozonegraphy.com
          </div>
        </div>
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-phone"></i></div>
          <div class="ft-c-text">
            <strong>Phone</strong>
            +880 15772 56859
          </div>
        </div>
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-location-dot"></i></div>
          <div class="ft-c-text">
            <strong>Location</strong>
            Sylhet, Bangladesh
          </div>
        </div>
      </div>
    </div>

  </div><!-- /.ft-grid -->

  <!-- Partners -->
  <div class="ft-partners">

    <!-- Collaboration Partner(s) — left column on desktop.
         To add a partner: copy one <a class="ft-partner-logo"> block,
         paste it inside .ft-partner-logos, set href + img src.
         To remove one: delete its <a> block. Layout re-flows on its own. -->
    <div class="ft-partners-col">
      <div class="ft-partners-title">Supporting Partners</div>
      <div class="ft-partner-logos">
        <!-- Collaboration partner 1 — set href to its real destination -->
       <a class="ft-partner-logo" href="/go/photozone-graphy" target="_blank" rel="noopener noreferrer">
          <img
            src="https://www.terjhazavandor.ro/wp-content/uploads/2018/10/terjhazavandorlogo-768x768.png"
            alt=""
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </a>
        <!-- Collaboration partner 2 — set href to its real destination -->
        <a class="ft-partner-logo" href="#" target="_blank" rel="noopener noreferrer">
          <img
            src="https://pub-59fb7bdcb1b041a180d5501daa37d347.r2.dev/Website%20Important%20Images/PhotoZone_Logo-darken.png"
            alt=""
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </a>
      </div>
    </div>

    <!-- Promotion Partner(s) — right column on desktop. Same pattern as above. -->
    <div class="ft-partners-col ft-partners-col-right">
      <div class="ft-partners-title">Media Partners</div>
      <div class="ft-partner-logos">
        <!-- Promotion partner 1 — set href to its real destination -->
        <a class="ft-partner-logo" href="#" target="_blank" rel="noopener noreferrer">
          <img
            src="https://www.terjhazavandor.ro/wp-content/uploads/2018/10/terjhazavandorlogo-768x768.png"
            alt=""
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </a>
        <!-- Promotion partner 2 — set href to its real destination -->
        <a class="ft-partner-logo" href="#" target="_blank" rel="noopener noreferrer">
          <img
            src="https://pub-59fb7bdcb1b041a180d5501daa37d347.r2.dev/Website%20Important%20Images/PhotoZone_Logo-darken.png"
            alt=""
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </a>
      </div>
    </div>

  </div><!-- /.ft-partners -->

  <div class="ft-bottom">
    <div class="ft-copy">
      <i class="fa-regular fa-copyright" style="font-size:.68rem"></i>
      <span id="pzg-year"></span>&nbsp;<strong>PhotoZone Graphy</strong> — Inspiring Creativity Across Borders
    </div>
    <div class="ft-badge">
      <i class="fa-solid fa-flag" style="font-size:.62rem"></i> Hosted from Bangladesh
    </div>
    <div class="ft-legal">
      <a href="/legal/privacy-policy">Privacy</a>
      <a href="/legal/terms">Terms</a>
      <a href="/legal/privacy-policy">Cookies</a>
    </div>
  </div>

</div><!-- /.ft-wrap -->
`;

    /* ─────────────────────────────────────────────
       3.  Inject CSS
    ───────────────────────────────────────────── */
    function injectCSS() {
        if (document.getElementById('pzg-footer-css')) return;
        const style = document.createElement('style');
        style.id = 'pzg-footer-css';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    /* ─────────────────────────────────────────────
       4.  Inject Font Awesome (if not already on page)
    ───────────────────────────────────────────── */
    function injectFontAwesome() {
        if (document.querySelector('link[href*="font-awesome"]')) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
        document.head.appendChild(link);
    }

    /* ─────────────────────────────────────────────
       5.  Build & mount footer element
    ───────────────────────────────────────────── */
    function mountFooter() {
        // Avoid double-mount
        if (document.getElementById('pzg-footer')) return;

        const footer = document.createElement('footer');
        footer.id = 'pzg-footer';
        footer.setAttribute('aria-label', 'Site footer');
        footer.innerHTML = HTML;

        // Dynamic year
        const yearEl = footer.querySelector('#pzg-year');
        if (yearEl) yearEl.textContent = new Date().getFullYear();

        document.body.appendChild(footer);
    }

    /* ─────────────────────────────────────────────
       6.  Init
    ───────────────────────────────────────────── */
    function init() {
        injectFontAwesome();
        injectCSS();
        mountFooter();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
