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
    --ft-white: #ffffff;
    --ft-ink: #18130e;
    --ft-ink3: #4d4035;
    --ft-ink4: #7a6b5e;
    --ft-ink5: #a8998c;
    --ft-terra: #c0491f;
    --ft-terra-dim: rgba(192, 73, 31, .1);
    --ft-terra-glow: rgba(192, 73, 31, .22);
    --ft-border: rgba(24, 19, 14, .09);
    --ft-spring: cubic-bezier(.34, 1.56, .64, 1);
    --ft-font-sans: 'Nunito', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    --ft-font-serif: 'Lora', Georgia, 'Times New Roman', serif;

    background: var(--ft-bg);
    border-top: 1px solid var(--ft-border);
    padding: 48px 0 0;
    font-family: var(--ft-font-sans);
    color: var(--ft-ink);
    position: relative;
    contain: layout style;
  }

  #pzg-footer::before {
    content: '';
    position: absolute;
    top: -1px; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent 5%, var(--ft-terra) 50%, transparent 95%);
    opacity: .45;
    pointer-events: none;
  }

  #pzg-footer .ft-wrap {
    width: 100%;
    max-width: 1160px;
    margin: 0 auto;
    padding: 0 clamp(16px, 4vw, 40px);
  }

  #pzg-footer .ft-grid {
    display: grid;
    grid-template-columns: 1.7fr 1fr 1fr 1.2fr;
    gap: clamp(20px, 3.5vw, 44px);
    padding-bottom: 36px;
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }

  #pzg-footer .ft-logo-img {
    height: 28px;
    width: auto;
    display: block;
  }

  #pzg-footer .ft-brand-desc {
    font-family: var(--ft-font-serif);
    font-size: .78rem;
    color: var(--ft-ink4);
    line-height: 1.75;
    margin-bottom: 16px;
    max-width: 260px;
  }

  #pzg-footer .ft-socials {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }

  #pzg-footer .ft-social {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--ft-white);
    border: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-ink4);
    font-size: .78rem;
    text-decoration: none;
    will-change: transform;
    transition: background .22s var(--ft-spring),
                border-color .22s,
                color .22s,
                transform .22s var(--ft-spring),
                box-shadow .22s;
  }

  #pzg-footer .ft-social:hover {
    background: var(--ft-terra);
    border-color: var(--ft-terra);
    color: #fff;
    transform: translateY(-3px);
    box-shadow: 0 6px 14px var(--ft-terra-glow);
  }

  #pzg-footer .ft-col-title {
    font-size: .6rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    margin-bottom: 14px;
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
    gap: 8px;
  }

  #pzg-footer .ft-links a {
    font-size: .78rem;
    font-weight: 600;
    color: var(--ft-ink4);
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 1px 0;
    text-decoration: none;
    transition: color .18s;
  }

  #pzg-footer .ft-links a i {
    font-size: .5rem;
    color: var(--ft-ink5);
    transition: color .18s, transform .18s;
  }

  #pzg-footer .ft-links a:hover { color: var(--ft-terra); }
  #pzg-footer .ft-links a:hover i { color: var(--ft-terra); transform: translateX(3px); }

  #pzg-footer .ft-contacts {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  #pzg-footer .ft-contact {
    display: flex;
    align-items: flex-start;
    gap: 9px;
  }

  #pzg-footer .ft-c-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    flex-shrink: 0;
    background: var(--ft-white);
    border: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ft-terra);
    font-size: .68rem;
  }

  #pzg-footer .ft-c-text {
    font-size: .75rem;
    color: var(--ft-ink4);
    line-height: 1.55;
    padding-top: 2px;
  }

  #pzg-footer .ft-c-text strong {
    display: block;
    font-size: .58rem;
    font-weight: 800;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--ft-ink5);
    margin-bottom: 1px;
  }

  #pzg-footer .ft-partners {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: clamp(20px, 3.5vw, 44px);
    padding: 30px 0;
    border-bottom: 1px solid var(--ft-border);
  }

  #pzg-footer .ft-partners-col { display: flex; flex-direction: column; min-width: 0; }

  #pzg-footer .ft-partners-title {
    font-size: .6rem;
    font-weight: 800;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: var(--ft-ink3);
    margin-bottom: 16px;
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
    gap: 22px;
    min-height: 52px;
  }

  #pzg-footer .ft-partners-col-right .ft-partner-logos { justify-content: flex-end; }

  #pzg-footer .ft-partner-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 52px;
    opacity: .85;
    filter: grayscale(.15);
    will-change: transform;
    transition: transform .22s var(--ft-spring), opacity .22s, filter .22s;
  }

  #pzg-footer .ft-partner-logo:hover {
    opacity: 1;
    filter: none;
    transform: translateY(-3px) scale(1.04);
  }

  #pzg-footer .ft-partner-logo img {
    display: block;
    height: 100%;
    width: auto;
    max-width: 150px;
    object-fit: contain;
  }

  #pzg-footer .ft-rate {
    padding: 26px 0;
    border-bottom: 1px solid var(--ft-border);
    display: flex;
    align-items: center;
    gap: clamp(16px, 3.5vw, 44px);
    flex-wrap: wrap;
  }

  #pzg-footer .ft-rate-label {
    font-size: .6rem;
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
    gap: 6px;
    flex: 1;
    min-width: 0;
  }

  #pzg-footer .ft-rate-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 38px;
    padding: 5px 12px;
    border-radius: 9px;
    border: 1px solid transparent;
    text-decoration: none;
    flex-shrink: 0;
    will-change: transform;
    transition: border-color .2s, box-shadow .2s, transform .22s var(--ft-spring), background .2s;
  }

  #pzg-footer .ft-rate-logo:hover {
    border-color: rgba(192, 73, 31, .35);
    box-shadow: 0 4px 14px var(--ft-terra-glow);
    transform: translateY(-2px);
    background: #fff;
  }

  #pzg-footer .ft-rate-logo img {
    display: block;
    height: 22px;
    width: auto;
    max-width: 110px;
    object-fit: contain;
  }

  /* ── Payment methods ── */
#pzg-footer .ft-payments {
  padding: 22px 0;
  border-bottom: 1px solid var(--ft-border);
  display: flex;
  align-items: center;
  gap: clamp(16px, 3.5vw, 44px);
  flex-wrap: wrap;
}

#pzg-footer .ft-payments-label {
  font-size: .6rem;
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
  gap: 9px;
  flex: 1;
}

#pzg-footer .ft-payment-logo {
  height: 38px;
  min-width: 62px;
  padding: 6px 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--ft-white);
  border: 1px solid var(--ft-border);
  border-radius: 8px;
  text-decoration: none;
  transition:
    transform .22s var(--ft-spring),
    border-color .2s,
    box-shadow .2s;
}

#pzg-footer .ft-payment-logo:hover {
  transform: translateY(-2px);
  border-color: rgba(192, 73, 31, .35);
  box-shadow: 0 4px 14px var(--ft-terra-glow);
}

#pzg-footer .ft-payment-logo img {
  display: block;
  height: 22px;
  width: auto;
  max-width: 70px;
  object-fit: contain;
}
  #pzg-footer .ft-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 16px 0;
  }

  #pzg-footer .ft-copy {
    font-size: .71rem;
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
    padding: 4px 11px;
    border-radius: 999px;
    background: var(--ft-terra-dim);
    border: 1px solid rgba(192, 73, 31, .18);
    font-size: .63rem;
    font-weight: 800;
    color: var(--ft-terra);
  }

  #pzg-footer .ft-legal { display: flex; gap: 13px; flex-wrap: wrap; }

  #pzg-footer .ft-legal a {
    font-size: .69rem;
    font-weight: 600;
    color: var(--ft-ink5);
    text-decoration: none;
    transition: color .18s;
  }

  #pzg-footer .ft-legal a:hover { color: var(--ft-terra); }

  @media (max-width: 1100px) {
    #pzg-footer .ft-grid { grid-template-columns: 1fr 1fr; gap: 28px 36px; }
  }

  @media (max-width: 640px) {
    #pzg-footer { padding-top: 30px; }

    #pzg-footer .ft-payments {
  padding: 18px 0;
  gap: 10px;
  flex-direction: column;
  align-items: flex-start;
}

#pzg-footer .ft-payments-label::after {
  display: none;
}

#pzg-footer .ft-payment-logos {
  gap: 7px;
}

#pzg-footer .ft-payment-logo {
  height: 32px;
  min-width: 52px;
  padding: 4px 8px;
}

#pzg-footer .ft-payment-logo img {
  height: 18px;
  max-width: 62px;
}

    #pzg-footer .ft-grid {
      grid-template-columns: 1fr;
      gap: 0;
      padding-bottom: 0;
      border-bottom: none;
    }

    #pzg-footer .ft-col {
      padding: 15px 0;
      border-bottom: 1px solid rgba(24, 19, 14, .07);
    }

    #pzg-footer .ft-col:last-child { border-bottom: none; }

    #pzg-footer .ft-logo-img { height: 24px; }

    #pzg-footer .ft-brand-desc {
      max-width: 100%;
      font-size: .75rem;
      margin-bottom: 12px;
    }

    #pzg-footer .ft-socials { gap: 6px; }
    #pzg-footer .ft-social { width: 30px; height: 30px; font-size: .74rem; }
    #pzg-footer .ft-col-title { margin-bottom: 10px; }

    #pzg-footer .ft-links {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
    }

    #pzg-footer .ft-links a {
      font-size: .74rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #pzg-footer .ft-contacts { gap: 9px; }
    #pzg-footer .ft-contact { align-items: center; }
    #pzg-footer .ft-c-icon { width: 27px; height: 27px; font-size: .64rem; }
    #pzg-footer .ft-c-text { font-size: .72rem; padding-top: 0; }

    #pzg-footer .ft-partners { gap: 12px; padding: 22px 0; }

    #pzg-footer .ft-partners-title {
      display: block;
      font-size: .55rem;
      letter-spacing: .1em;
      line-height: 1.4;
      margin-bottom: 10px;
    }

    #pzg-footer .ft-partners-title::after { display: none; }
    #pzg-footer .ft-partner-logos { gap: 10px; min-height: 34px; }
    #pzg-footer .ft-partner-logo { height: 34px; }
    #pzg-footer .ft-partner-logo img { max-width: 84px; }

    #pzg-footer .ft-rate {
      padding: 20px 0;
      gap: 12px;
      flex-direction: column;
      align-items: flex-start;
    }

    #pzg-footer .ft-rate-label::after { display: none; }
    #pzg-footer .ft-rate-logos { gap: 8px; }
    #pzg-footer .ft-rate-logo { height: 32px; padding: 4px 9px; }
    #pzg-footer .ft-rate-logo img { height: 18px; max-width: 88px; }

    #pzg-footer .ft-bottom {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
      padding: 14px 0 6px;
    }

    #pzg-footer .ft-copy { justify-content: center; font-size: .68rem; }
    #pzg-footer .ft-legal { justify-content: center; gap: 11px; }
    #pzg-footer .ft-badge { font-size: .61rem; padding: 4px 9px; }
  }

  @media (max-width: 380px) {
    #pzg-footer .ft-links { grid-template-columns: 1fr; }
    #pzg-footer .ft-partners { gap: 8px; }
    #pzg-footer .ft-partners-title { font-size: .5rem; letter-spacing: .07em; }
    #pzg-footer .ft-partner-logo { height: 30px; }
    #pzg-footer .ft-partner-logo img { max-width: 68px; }
    #pzg-footer .ft-rate-logo { height: 30px; padding: 3px 8px; }
    #pzg-footer .ft-rate-logo img { height: 16px; max-width: 76px; }
  }

  @media (prefers-reduced-motion: reduce) {
    #pzg-footer .ft-social,
    #pzg-footer .ft-partner-logo,
    #pzg-footer .ft-rate-logo,
    #pzg-footer .ft-links a i {
      transition: none !important;
    }
  }
  `;

  var HTML = `
  <div class="ft-wrap">
    <div class="ft-grid">
      <div class="ft-col">
        <div class="ft-brand-row">
          <img class="ft-logo-img" src="https://img.photozonegraphy.com/assets/dark_logo.png"
               alt="PhotoZone Graphy" width="150" height="28"
               loading="eager" fetchpriority="high" decoding="async" />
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

      <div class="ft-col">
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

      <div class="ft-col">
        <div class="ft-col-title">Platform</div>
        <div class="ft-links">
          <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a>
          <a href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a>
          <a href="/archives"><i class="fa-solid fa-chevron-right"></i> Archives</a>
          <a href="/legal/privacy-policy"><i class="fa-solid fa-chevron-right"></i> Privacy Policy</a>
          <a href="/legal/privacy-policy#sec-cookies"><i class="fa-solid fa-chevron-right"></i> Cookie Policies</a>
          <a href="/legal/terms"><i class="fa-solid fa-chevron-right"></i> Terms &amp; Conditions</a>
          <a href="/legal/refund-policy"><i class="fa-solid fa-chevron-right"></i> Refund Policy &amp; Conditions</a>
          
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
      <div class="ft-partners-col">
        <div class="ft-partners-title">Supporting Partners</div>
        <div class="ft-partner-logos">
          <a class="ft-partner-logo" href="/go/faaphotography" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/FAAPhotography_logo.webp" alt="FAAPhotography Romania"
                 width="150" height="52" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
          <a class="ft-partner-logo" href="/go/george-wade-photography" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/georgewadephotography_logo.webp" alt="George Wade Photography Canada"
                 width="150" height="52" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
        </div>
      </div>
      <div class="ft-partners-col ft-partners-col-right">
        <div class="ft-partners-title">Media Partners</div>
        <div class="ft-partner-logos">
          <a class="ft-partner-logo" href="/go/terjhazavandor" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/terjhazavandor_logo.webp" alt="Terjhazavandor Romania"
                 width="150" height="52" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
          <a class="ft-partner-logo" href="/go/nexteca" target="_blank" rel="noopener noreferrer">
            <img src="https://img.photozonegraphy.com/partners/nextECA_logo.webp" alt="nextECA Bangladesh"
                 width="150" height="52" loading="lazy" decoding="async" fetchpriority="low" />
          </a>
        </div>
      </div>
    </div>

    <div class="ft-rate">
      <div class="ft-rate-label"><i class="fa-solid fa-star" style="color:var(--ft-terra);font-size:.68rem"></i> Rate Us On</div>
      <div class="ft-rate-logos">
        <a class="ft-rate-logo" href="/go/trustpilot" target="_blank" rel="noopener noreferrer" title="Rate us on Trustpilot">
          <img src="https://img.photozonegraphy.com/partners/Trustpilot_reviews_logo.webp" alt="Trustpilot"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
        <a class="ft-rate-logo" href="/go/facebook-reviews" target="_blank" rel="noopener noreferrer" title="Rate us on Facebook">
          <img src="https://img.photozonegraphy.com/partners/Facebook_reviews_logo.webp" alt="Facebook"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
        <a class="ft-rate-logo" href="/go/simple-reviews-photozone-graphy" target="_blank" rel="noopener noreferrer" title="Rate us on PhotoZone Graphy">
          <img src="https://img.photozonegraphy.com/partners/simple-review-logo-photozone.webp" alt="PhotoZone Graphy Reviews"
               width="110" height="22" loading="lazy" decoding="async" fetchpriority="low" />
        </a>
      </div>
       </div>

    <div class="ft-payments">
      <div class="ft-payments-label">
        <i class="fa-solid fa-credit-card"
           style="color:var(--ft-terra);font-size:.68rem"></i>
        We Accept
      </div>

      <div class="ft-payment-logos">

        <a class="ft-payment-logo" href="/membership" title="Visa">
          <img src="https://img.photozonegraphy.com/payments/visa.svg"
               alt="Visa" loading="lazy" decoding="async">
        </a>

        <a class="ft-payment-logo" href="/membership" title="Mastercard">
          <img src="https://img.photozonegraphy.com/payments/mastercard.svg"
               alt="Mastercard" loading="lazy" decoding="async">
        </a>

        <a class="ft-payment-logo" href="/membership" title="Apple Pay">
          <img src="https://img.photozonegraphy.com/payments/apple-pay.svg"
               alt="Apple Pay" loading="lazy" decoding="async">
        </a>

        <a class="ft-payment-logo" href="/membership" title="Google Pay">
          <img src="https://img.photozonegraphy.com/payments/gpay.svg"
               alt="Google Pay" loading="lazy" decoding="async">
        </a>
         <a class="ft-payment-logo" href="/membership" title="PayPal">
          <img src="https://img.photozonegraphy.com/payments/paypal.svg"
               alt="PayPal" loading="lazy" decoding="async">
        </a>

        <a class="ft-payment-logo" href="/membership" title="bKash">
          <img src="https://img.photozonegraphy.com/payments/bkash.svg"
               alt="bKash" loading="lazy" decoding="async">
        </a>

        <a class="ft-payment-logo" href="/membership" title="Nagad">
          <img src="https://img.photozonegraphy.com/payments/nagad.svg"
               alt="Nagad" loading="lazy" decoding="async">
        </a>

      </div>
    </div>

    <div class="ft-bottom">
      <div class="ft-copy">
        <i class="fa-regular fa-copyright" style="font-size:.65rem"></i>
        <span id="pzg-year"></span>&nbsp;<strong>PhotoZone Graphy</strong> — Empowering Creativity Through Global Photography
      </div>
      <div class="ft-badge"><i class="fa-solid fa-globe" style="font-size:.6rem"></i> Multicultural Photography Platform</div>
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
    var footer = document.createElement('footer');
    footer.id = 'pzg-footer';
    footer.setAttribute('aria-label', 'Site footer');
    footer.innerHTML = HTML;
    var yearEl = footer.querySelector('#pzg-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    document.body.appendChild(footer);
  }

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
