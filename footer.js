/*!
* PhotoZone Graphy — Universal Footer
* Drop-in:
<script src="footer.js" defer></script>
* The script injects the footer element, all CSS, and runtime JS automatically.
*/
(function () {
'use strict';

/* ─────────────────────────────────────────────
1. CSS
───────────────────────────────────────────── */
const CSS = `
/* === PZG Footer Reset / Scope === */
#pzg-footer *,
#pzg-footer *::before,
#pzg-footer *::after {
box-sizing: border-box;
}

/* === Token Bridge (inherits site tokens if present, else defines own) === */
#pzg-footer {
--cream: var(--cream, #fdf9f4);
--cream2: var(--cream2, #f5ede0);
--white: var(--white, #ffffff);
--ink: var(--ink, #18130e);
--ink3: var(--ink3, #4d4035);
--ink4: var(--ink4, #7a6b5e);
--ink5: var(--ink5, #a8998c);
--terra: var(--terra, #c0491f);
--terra2: var(--terra2, #d4622e);
--terra-dim: var(--terra-dim, rgba(192,73,31,.1));
--terra-glow: var(--terra-glow, rgba(192,73,31,.22));
--border: var(--border, rgba(24,19,14,.09));
--sh-lg: var(--sh-lg, 0 20px 56px rgba(24,19,14,.12));
--font-body: var(--font-body, 'Nunito', system-ui, sans-serif);
--font-display:var(--font-display,'Fraunces', Georgia, serif);
--font-serif: var(--font-serif, 'Lora', Georgia, serif);
--ease-spring: var(--ease-spring, cubic-bezier(.34,1.56,.64,1));

background: var(--cream2);
border-top: 1px solid var(--border);
padding: 64px 0 0;
font-family: var(--font-body);
color: var(--ink);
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
border-bottom: 1px solid var(--border);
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
font-family: var(--font-serif);
font-size: .81rem;
color: var(--ink4);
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
background: var(--white);
border: 1px solid var(--border);
display: flex;
align-items: center;
justify-content: center;
color: var(--ink4);
font-size: .84rem;
text-decoration: none;
transition: background .26s var(--ease-spring),
border-color .26s,
color .26s,
transform .26s var(--ease-spring),
box-shadow .26s;
}

#pzg-footer .ft-social:hover {
background: var(--terra);
border-color: var(--terra);
color: #fff;
transform: translateY(-4px);
box-shadow: 0 7px 18px var(--terra-glow);
}

/* Column titles */
#pzg-footer .ft-col-title {
font-size: .64rem;
font-weight: 800;
letter-spacing: .2em;
text-transform: uppercase;
color: var(--ink3);
margin-bottom: 16px;
display: flex;
align-items: center;
gap: 8px;
}

#pzg-footer .ft-col-title::after {
content: '';
flex: 1;
height: 1px;
background: var(--border);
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
color: var(--ink4);
display: flex;
align-items: center;
gap: 7px;
padding: 2px 0;
text-decoration: none;
transition: color .2s;
}

#pzg-footer .ft-links a i {
font-size: .55rem;
color: var(--ink5);
transition: color .2s, transform .2s;
}

#pzg-footer .ft-links a:hover { color: var(--terra); }
#pzg-footer .ft-links a:hover i { color: var(--terra); transform: translateX(3px); }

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
background: var(--white);
border: 1px solid var(--border);
display: flex;
align-items: center;
justify-content: center;
color: var(--terra);
font-size: .72rem;
}

#pzg-footer .ft-c-text {
font-size: .78rem;
color: var(--ink4);
line-height: 1.6;
}

#pzg-footer .ft-c-text strong {
display: block;
font-size: .6rem;
font-weight: 800;
letter-spacing: .12em;
text-transform: uppercase;
color: var(--ink5);
margin-bottom: 1px;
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
color: var(--ink5);
display: flex;
align-items: center;
gap: 5px;
flex-wrap: wrap;
}

#pzg-footer .ft-copy strong {
color: var(--ink3);
font-weight: 700;
}

#pzg-footer .ft-badge {
display: inline-flex;
align-items: center;
gap: 6px;
padding: 5px 12px;
border-radius: 999px;
background: var(--terra-dim);
border: 1px solid rgba(192,73,31,.18);
font-size: .65rem;
font-weight: 800;
color: var(--terra);
}

#pzg-footer .ft-legal {
display: flex;
gap: 14px;
flex-wrap: wrap;
}

#pzg-footer .ft-legal a {
font-size: .71rem;
font-weight: 600;
color: var(--ink5);
text-decoration: none;
transition: color .2s;
}

#pzg-footer .ft-legal a:hover { color: var(--terra); }

/* ════════════════════════════════════════════
TABLET ≤ 1100 px
════════════════════════════════════════════ */
@media (max-width: 1100px) {
#pzg-footer .ft-grid {
grid-template-columns: 1fr 1fr;
gap: 32px;
}
}

/* ════════════════════════════════════════════
MOBILE ≤ 640 px
════════════════════════════════════════════ */
@media (max-width: 640px) {
#pzg-footer {
padding-top: 44px;
}

#pzg-footer .ft-grid {
grid-template-columns: 1fr;
gap: 0;
padding-bottom: 0;
border-bottom: none;
}

/* Each column gets a subtle divider instead of the grid gap */
#pzg-footer .ft-col {
padding: 20px 0;
border-bottom: 1px solid var(--border);
}

#pzg-footer .ft-col:last-child {
border-bottom: none;
}

/* Brand row on mobile */
#pzg-footer .ft-logo-img {
height: 30px;
}

#pzg-footer .ft-brand-desc {
max-width: 100%;
}

/* Social icons – multi per row already, keep compact */
#pzg-footer .ft-socials {
gap: 7px;
}

/* Links: 2-column grid so the list stays compact */
#pzg-footer .ft-links {
display: grid;
grid-template-columns: 1fr 1fr;
gap: 8px 16px;
}

/* Contacts: 2-column grid */
#pzg-footer .ft-contacts {
display: grid;
grid-template-columns: 1fr 1fr;
gap: 10px;
}

/* Bottom bar stacks but stays tidy */
#pzg-footer .ft-bottom {
flex-direction: column;
align-items: center;
text-align: center;
gap: 10px;
padding: 18px 0 10px;
}

#pzg-footer .ft-legal {
justify-content: center;
}

#pzg-footer .ft-copy {
justify-content: center;
}
}

/* ════════════════════════════════════════════
VERY SMALL ≤ 380 px
════════════════════════════════════════════ */
@media (max-width: 380px) {
#pzg-footer .ft-links {
grid-template-columns: 1fr;
}

#pzg-footer .ft-contacts {
grid-template-columns: 1fr;
}
}
`;

/* ─────────────────────────────────────────────
2. HTML
───────────────────────────────────────────── */
const HTML = `
<div class="ft-wrap">
  <div class="ft-grid">

    <!-- Brand -->
    <div class="ft-col">
      <div class="ft-brand-row">
        <img class="ft-logo-img" src="https://img.photozonegraphy.com/assets/dark_logo.png" alt="PhotoZone Graphy" />
      </div>
      <p class="ft-brand-desc">
        An international photography platform inspiring young
        photographers through creative contests, global collaboration,
        and artistic recognition.
      </p>
      <div class="ft-socials">
        <a href="https://www.facebook.com/profile.php?id=61571419907842" class="ft-social" title="Facebook"
          rel="noopener noreferrer" target="_blank">
          <i class="fab fa-facebook-f"></i>
        </a>
        <a href="https://www.instagram.com/photozonegraphy" class="ft-social" title="Instagram"
          rel="noopener noreferrer" target="_blank">
          <i class="fab fa-instagram"></i>
        </a>
        <a href="https://www.youtube.com/@PhotoZoneGraphy" class="ft-social" title="YouTube" rel="noopener noreferrer"
          target="_blank">
          <i class="fab fa-youtube"></i>
        </a>
        <a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social" title="LinkedIn"
          rel="noopener noreferrer" target="_blank">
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
3. Inject CSS
───────────────────────────────────────────── */
function injectCSS() {
if (document.getElementById('pzg-footer-css')) return;
const style = document.createElement('style');
style.id = 'pzg-footer-css';
style.textContent = CSS;
document.head.appendChild(style);
}

/* ─────────────────────────────────────────────
4. Inject Font Awesome (if not already on page)
───────────────────────────────────────────── */
function injectFontAwesome() {
if (document.querySelector('link[href*="font-awesome"]')) return;
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
document.head.appendChild(link);
}

/* ─────────────────────────────────────────────
5. Build & mount footer element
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
6. Init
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
