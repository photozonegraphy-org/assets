(function () {
    'use strict';

    const CSS = ` #pzg-footer *,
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
      --ft-terra-glow:rgba(192, 73, 31, .22);
      --ft-border: rgba(24, 19, 14, .09);
      --ft-spring: cubic-bezier(.34, 1.56, .64, 1);

      background: #f5ede0;
      border-top: 1px solid rgba(24, 19, 14, .09);
      padding: 64px 0 0;
      font-family: 'Nunito', system-ui, sans-serif;
      color: #18130e;
      position: relative;
    }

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

    #pzg-footer .ft-wrap {
      width: 100%;
      max-width: 1160px;
      margin: 0 auto;
      padding: 0 clamp(16px, 4vw, 48px);
    }

    #pzg-footer .ft-grid {
      display: grid;
      grid-template-columns: 1.8fr 1fr 1fr 1.3fr;
      gap: clamp(24px, 4vw, 56px);
      padding-bottom: 48px;
      border-bottom: 1px solid var(--ft-border);
    }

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

    #pzg-footer .ft-links a:hover {
      color: var(--ft-terra);
    }

    #pzg-footer .ft-links a:hover i {
      color: var(--ft-terra); transform: translateX(3px);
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

    /* ── Partners section ── */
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
      min-height: 68px;
    }

    #pzg-footer .ft-partners-col-right .ft-partner-logos {
      justify-content: flex-end;
    }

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

    /* ── Rate Us section ── */
    #pzg-footer .ft-rate {
      padding: 36px 0;
      border-bottom: 1px solid var(--ft-border);
      display: flex;
      align-items: center;
      gap: clamp(20px, 4vw, 56px);
      flex-wrap: wrap;
    }

    #pzg-footer .ft-rate-label {
      font-size: .64rem;
      font-weight: 800;
      letter-spacing: .2em;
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
      height: 28px;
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
  height: 44px;
  padding: 6px 14px;
  border-radius: 10px;
  text-decoration: none;
  flex-shrink: 0;
  transition: border-color .24s,
              box-shadow .24s,
              transform .26s var(--ft-spring),
              background .24s;
}

    #pzg-footer .ft-rate-logo:hover {
      border-color: rgba(192, 73, 31, .35);
      box-shadow: 0 4px 16px var(--ft-terra-glow);
      transform: translateY(-3px);
      background: #fff;
    }

   #pzg-footer .ft-rate-logo img {
  display: block;
  height: 26px;
  width: auto;
  max-width: 130px;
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
      border: 1px solid rgba(192, 73, 31, .18);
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

    #pzg-footer .ft-legal a:hover {
      color: var(--ft-terra);
    }

    /* ── Responsive ── */
    @media (max-width: 1100px) {
      #pzg-footer .ft-grid {
        grid-template-columns: 1fr 1fr;
        gap: 32px 40px;
      }
    }

    @media (max-width: 640px) {
      #pzg-footer {
        padding-top: 36px;
      }

      #pzg-footer .ft-grid {
        grid-template-columns: 1fr;
        gap: 0;
        padding-bottom: 0;
        border-bottom: none;
      }

      #pzg-footer .ft-col {
        padding: 18px 0;
        border-bottom: 1px solid rgba(24, 19, 14, .07);
      }

      #pzg-footer .ft-col:last-child {
        border-bottom: none;
      }

      #pzg-footer .ft-logo-img {
        height: 28px;
      }

      #pzg-footer .ft-brand-desc {
        max-width: 100%;
        font-size: .79rem;
        margin-bottom: 14px;
      }

      #pzg-footer .ft-socials {
        gap: 7px;
      }

      #pzg-footer .ft-social {
        width: 34px; height: 34px; font-size: .8rem;
      }

      #pzg-footer .ft-col-title {
        margin-bottom: 12px;
      }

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

      #pzg-footer .ft-contacts {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      #pzg-footer .ft-contact {
        align-items: center;
      }

      #pzg-footer .ft-c-icon {
        width: 30px; height: 30px; font-size: .68rem; flex-shrink: 0;
      }

      #pzg-footer .ft-c-text {
        font-size: .75rem;
      }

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

      /* Rate Us — mobile */
      #pzg-footer .ft-rate {
        padding: 24px 0;
        gap: 14px;
        flex-direction: column;
        align-items: flex-start;
      }

      #pzg-footer .ft-rate-label::after {
        display: none;
      }

      #pzg-footer .ft-rate-logos {
        gap: 8px;
      }

      #pzg-footer .ft-rate-logo {
        height: 38px;
        padding: 5px 10px;
      }

      #pzg-footer .ft-rate-logo img {
        height: 22px;
        max-width: 100px;
      }

      #pzg-footer .ft-bottom {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding: 16px 0 8px;
      }

      #pzg-footer .ft-copy {
        justify-content: center; font-size: .7rem;
      }

      #pzg-footer .ft-legal {
        justify-content: center; gap: 12px;
      }

      #pzg-footer .ft-badge {
        font-size: .63rem; padding: 4px 10px;
      }
    }

    @media (max-width: 380px) {
      #pzg-footer .ft-links {
        grid-template-columns: 1fr;
      }

      #pzg-footer .ft-partners {
        gap: 10px;
      }

      #pzg-footer .ft-partners-title {
        font-size: .52rem; letter-spacing: .08em;
      }

      #pzg-footer .ft-partner-logo {
        height: 34px;
      }

      #pzg-footer .ft-partner-logo img {
        max-width: 74px;
      }

      #pzg-footer .ft-rate-logo {
        height: 34px;
        padding: 4px 9px;
      }

      #pzg-footer .ft-rate-logo img {
        height: 19px;
        max-width: 84px;
      }
    }

    `;

    const HTML = ` <div class="ft-wrap">
  <div class="ft-grid">
    <div class="ft-col">
      <div class="ft-brand-row"> <img class="ft-logo-img" src="https://img.photozonegraphy.com/assets/dark_logo.png"
          alt="PhotoZone Graphy" /> </div>
      <p class="ft-brand-desc"> An international photography platform inspiring young photographers through creative
        contests, global collaboration,
        and artistic recognition. </p>
      <div class="ft-socials"> <a href="https://www.facebook.com/photozonegraphy" class="ft-social"
          title="Facebook" rel="noopener noreferrer" target="_blank"> <i class="fab fa-facebook-f"></i> </a> <a
          href="https://www.instagram.com/photozonegraphy" class="ft-social" title="Instagram" rel="noopener noreferrer"
          target="_blank"> <i class="fab fa-instagram"></i> </a> <a href="https://www.youtube.com/@PhotoZoneGraphy"
          class="ft-social" title="YouTube" rel="noopener noreferrer" target="_blank"> <i class="fab fa-youtube"></i>
        </a><a href="https://github.com/photozonegraphy-org" class="ft-social" title="GitHub"
   rel="noopener noreferrer" target="_blank">
    <i class="fab fa-github"></i>
</a><a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social" title="LinkedIn"
          rel="noopener noreferrer" target="_blank"> <i class="fab fa-linkedin-in"></i> </a> </div>
    </div>
    <div class="ft-col">
      <div class="ft-col-title">Quick Links</div>
      <div class="ft-links"> <a href="https://photozonegraphy.com/about"><i class="fa-solid fa-chevron-right"></i> About Us</a> <a
          href="https://photozonegraphy.com/contests"><i class="fa-solid fa-chevron-right"></i> Contests</a> <a href="https://photozonegraphy.com/gallery"><i
            class="fa-solid fa-chevron-right"></i> Gallery</a> <a href="https://photozonegraphy.com/Team"><i class="fa-solid fa-chevron-right"></i>
          Jury Panel</a> <a href="https://photozonegraphy.com/certificates/claim"><i class="fa-solid fa-chevron-right"></i> Claim Certificate</a>
        <a href="https://photozonegraphy.com/certificates/verify"><i class="fa-solid fa-chevron-right"></i> Verify Certificate</a> <a
          href="https://photozonegraphy.com/contact"><i class="fa-solid fa-chevron-right"></i> Contact</a> </div>
    </div>
    <div class="ft-col">
      <div class="ft-col-title">Platform</div>
      <div class="ft-links"> <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a> <a
          href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a> <a href="/archives"><i
            class="fa-solid fa-chevron-right"></i> Archives</a> <a href="https://photozonegraphy.com/Team"><i
            class="fa-solid fa-chevron-right"></i> Jury Panel</a> <a href="https://photozonegraphy.com/legal/privacy-policy"><i
            class="fa-solid fa-chevron-right"></i> Privacy Policy</a> <a href="https://photozonegraphy.com/legal/privacy-policy#sec-cookies"><i
            class="fa-solid fa-chevron-right"></i> Cookie Policies</a><a href="https://photozonegraphy.com/legal/terms"><i
            class="fa-solid fa-chevron-right"></i> Terms of Use</a>
             </div>
    </div>
    <div class="ft-col">
      <div class="ft-col-title">Contact</div>
      <div class="ft-contacts">
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-envelope"></i></div>
          <div class="ft-c-text"> <strong>Email</strong> info@photozonegraphy.com </div>
        </div>
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-phone"></i></div>
          <div class="ft-c-text"> <strong>Phone</strong> +880 15772 56859 </div>
        </div>
        <div class="ft-contact">
          <div class="ft-c-icon"><i class="fa-solid fa-location-dot"></i></div>
          <div class="ft-c-text"> <strong>Location</strong> Sylhet, Bangladesh </div>
        </div>
      </div>
    </div>
  </div>

  <div class="ft-partners">
    <div class="ft-partners-col">
      <div class="ft-partners-title">Supporting Partners</div>
      <div class="ft-partner-logos"> <a class="ft-partner-logo" href="https://photozonegraphy.com/go/faaphotography" target="_blank"
          rel="noopener noreferrer"> <img src="https://img.photozonegraphy.com/partners/FAAPhotography_logo.webp" alt=""
            loading="lazy" decoding="async" fetchpriority="low" /> </a>
            <a class="ft-partner-logo" href="https://photozonegraphy.com/go/george-wade-photography" target="_blank"
          rel="noopener noreferrer"> <img
            src="https://img.photozonegraphy.com/partners/georgewadephotography_logo.webp" alt="" loading="lazy"
            decoding="async" fetchpriority="low" /> </a> </div>
    </div>
    <div class="ft-partners-col ft-partners-col-right">
      <div class="ft-partners-title">Media Partners</div>
      <div class="ft-partner-logos"> <a class="ft-partner-logo" href="https://photozonegraphy.com/go/terjhazavandor" target="_blank" rel="noopener noreferrer"> <img
            src="https://img.photozonegraphy.com/partners/terjhazavandor_logo.webp" alt="" loading="lazy"
            decoding="async" fetchpriority="low" /> </a> <a class="ft-partner-logo" href="https://photozonegraphy.com/go/nexteca" target="_blank"
          rel="noopener noreferrer"> <img src="https://img.photozonegraphy.com/partners/nextECA_logo.webp" alt=""
            loading="lazy" decoding="async" fetchpriority="low" /> </a> </div>
    </div>
  </div>

  <div class="ft-rate">
    <div class="ft-rate-label"><i class="fa-solid fa-star" style="color:var(--ft-terra);font-size:.7rem"></i> Rate Us On</div>
    <div class="ft-rate-logos">
      <a class="ft-rate-logo" href="https://photozonegraphy.com/go/trustpilot" target="_blank" rel="noopener noreferrer" title="Rate us on Trustpilot">
        <img src="https://img.photozonegraphy.com/partners/Trustpilot_reviews_logo.webp" alt="Trustpilot" loading="lazy" decoding="async" fetchpriority="low" />
      </a>
      <a class="ft-rate-logo" href="https://photozonegraphy.com/go/google-reviews" target="_blank" rel="noopener noreferrer" title="Rate us on Google">
        <img src="https://img.photozonegraphy.com/partners/Google_reviews_logo.webp" alt="Google" loading="lazy" decoding="async" fetchpriority="low" />
      </a>
       <a class="ft-rate-logo" href="https://photozonegraphy.com/go/facebook-reviews" target="_blank" rel="noopener noreferrer" title="Rate us on Facebook">
        <img src="https://img.photozonegraphy.com/partners/Facebook_reviews_logo.webp" alt="Facebook" loading="lazy" decoding="async" fetchpriority="low" />
      </a>
    </div>
  </div>

  <div class="ft-bottom">
    <div class="ft-copy"> <i class="fa-regular fa-copyright" style="font-size:.68rem"></i> <span
        id="pzg-year"></span>&nbsp; <strong>PhotoZone Graphy</strong> — Empowering Creativity Through Global Photography </div>
    <div class="ft-badge"> <i class="fa-solid fa-globe" style="font-size:.62rem"></i> Multicultural Photography Platform </div>
    <div class="ft-legal"> <a href="/legal/privacy-policy">Privacy</a> <a href="/legal/terms">Terms</a> <a
        href="/legal/privacy-policy#sec-cookies">Cookies</a> </div>
  </div>
</div> `;

    function injectCSS() {
        if (document.getElementById('pzg-footer-css')) return;
        const style = document.createElement('style');
        style.id = 'pzg-footer-css';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    function injectFontAwesome() {
        if (document.querySelector('link[href*="font-awesome"]')) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
        document.head.appendChild(link);
    }

    function mountFooter() {
        if (document.getElementById('pzg-footer')) return;
        const footer = document.createElement('footer');
        footer.id = 'pzg-footer';
        footer.setAttribute('aria-label', 'Site footer');
        footer.innerHTML = HTML;
        const yearEl = footer.querySelector('#pzg-year');
        if (yearEl) yearEl.textContent = new Date().getFullYear();
        document.body.appendChild(footer);
    }

    function init() {
        injectFontAwesome();
        injectCSS();
        mountFooter();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    }

    else {
        init();
    }

})();
