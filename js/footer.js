(function () {
  'use strict';

  var IMG = 'https://img.photozonegraphy.com';

  var AUTH = { signup: '/auth/signup', login: '/auth/login' };

  var COLUMNS = [
    {
      title: 'Explore', links: [
        ['About us', '/about'],
        ['Gallery', '/gallery'],
        ['Curated gallery', '/curated'],
        ['Photographers', '/photographers']
      ]
    },
    {
      title: 'Contests', links: [
        ['All contests', '/contests'],
        ['Merit list', '/merit_list'],
        ['Jurors', '/Juror'],
        ['Archives', '/archives']
      ]
    },
    {
      title: 'Services', links: [
        ['Membership', '/membership'],
        ['Cloud', '/pricing/cloud'],
        ['Transfer', '/pricing/transfer'],
        ['Upload photos', '/upload_image']
      ]
    },
    {
      title: 'Platform', fullRow: true, links: [
        ['Our team', '/Team'],
        ['About Us', '/about'],
        ['Help centre', '/help/'],
        ['Contact', '/contact']
      ]
    },
    {
      title: 'Free tools', desktopOnly: true, links: [
        ['Image compressor', '/tools/imagecompressor'],
        ['Background remover', '/tools/bg-remover'],
        ['PDF to image', '/tools/converter/pdf2img'],
        ['Image to PDF', '/tools/converter/img2pdf'],
        ['QR generator', '/tools/qr-generator'],
        ['EXIF extractor', '/tools/exif-extractor']
      ]
    }
  ];

  var CONTACT = [
    { title: 'Email us', text: 'info@photozonegraphy.com', href: 'mailto:info@photozonegraphy.com' },
    { title: 'Call us', text: '+880 15772 56859', href: 'tel:+8801577256859' },
    { title: 'Based in', text: 'Sylhet, Bangladesh' }
  ];

  var SOCIALS = [
    ['Facebook', 'fa-facebook-f', 'https://www.facebook.com/photozonegraphy'],
    ['Instagram', 'fa-instagram', 'https://www.instagram.com/photozonegraphy'],
    ['YouTube', 'fa-youtube', 'https://www.youtube.com/@PhotoZoneGraphy'],
    ['GitHub', 'fa-github', 'https://github.com/photozonegraphy-org'],
    ['LinkedIn', 'fa-linkedin-in', 'https://www.linkedin.com/company/photozonegraphy']
  ];

  var PARTNERS = [
    { href: '/go/faaphotography', src: IMG + '/partners/FAAPhotography_logo.webp', alt: 'FAAPhotography Romania' },
    { href: '/go/george-wade-photography', src: IMG + '/partners/georgewadephotography_logo.svg', alt: 'George Wade Photography Canada' },
    { href: '/go/terjhazavandor', src: IMG + '/partners/terjhazavandor_logo.svg', alt: 'Terjhazavandor Romania' },
    { href: '/go/nexteca', src: IMG + '/partners/nextECA_logo.svg', alt: 'nextECA Bangladesh' }
  ];

  var RATINGS = [
    { href: '/go/trustpilot', src: IMG + '/partners/Trustpilot_reviews_logo.svg', alt: 'Trustpilot' },
    { href: '/go/facebook-reviews', src: IMG + '/partners/Facebook_reviews_logo.svg', alt: 'Facebook' },
    { href: '/go/simple-reviews-photozone-graphy', src: IMG + '/partners/simple-review-logo-photozone.svg', alt: 'PhotoZone reviews' }

  ];
  /* Security and trust badges (image only, no third-party scripts). show = height in px, width follows.
     They are hotlinked, so a badge simply hides itself if its site stops answering.
     Put your own picture files in assets-1/badges/ (TryTheHandle and GreenTrace need that). */
  var BADGE_DIR = 'https://cdn.photozonegraphy.com/badges';
  var SECURITY = [
    { href: 'https://fortifynet.com/ShareGrade?domain=photozonegraphy.com', src: 'https://fortifynet.com/functions/badge?domain=photozonegraphy.com', alt: 'FortifyNet security grade for photozonegraphy.com', show: 76 },
    { href: 'https://omnintel.net/scan/photozonegraphy.com', src: 'https://omnintel.net/api/badge/photozonegraphy.com.svg', alt: 'OMNIntel security verdict for photozonegraphy.com', show: 60 },
    { href: 'https://veriify.io/score/3a2849e1-6b9b-4ac0-87e9-af923ab1324d', src: 'https://veriify.io/badge/3a2849e1-6b9b-4ac0-87e9-af923ab1324d.svg', alt: 'Veriify security score for photozonegraphy.com', show: 44 },
    { href: 'https://developer.mozilla.org/en-US/observatory/analyze?host=photozonegraphy.com', src: 'https://img.shields.io/mozilla-observatory/grade/photozonegraphy.com?publish&logo=mozilla&logoColor=white&label=Mozilla%20Observatory', alt: 'Mozilla HTTP Observatory grade for photozonegraphy.com', show: 34 },
    { href: 'https://securityheaders.com/?q=photozonegraphy.com&followRedirects=on', src: BADGE_DIR + '/security-headers-a-plus.svg', alt: 'Security Headers grade A+ for photozonegraphy.com', show: 40 },
    { href: 'https://readytools.co/security/results/photozonegraphy.com', src: 'https://cloud.readytools.co/security/badge/photozonegraphy.com.svg', alt: 'ReadyTools security report for photozonegraphy.com', show: 52 },
    { href: 'https://a2z.tools/report/security/photozonegraphy.com', src: 'https://a2z.tools/badge/https/photozonegraphy.com.svg?style=rounded&size=compact', alt: 'HTTPS badge for photozonegraphy.com, checked by A2Z Tools', show: 30 },
    { href: 'https://a2z.tools/report/security/photozonegraphy.com', src: 'https://a2z.tools/badge/headers/photozonegraphy.com.svg?style=rounded', alt: 'Security Headers Badge for photozonegraphy.com, checked by A2Z Tools', show: 31 },
    { href: 'https://a2z.tools/report/email-security/photozonegraphy.com', src: 'https://a2z.tools/badge/dnssec/photozonegraphy.com.svg?style=rounded', alt: 'DNSSEC Badge for photozonegraphy.com, checked by A2Z Tools', show: 22 },
    { href: 'https://liaison.vision/verify/photozonegraphy.com', src: 'https://liaison.vision/badge/photozonegraphy.com.svg?theme=light', alt: 'Security check passed, checked weekly by Liaison', show: 72 },
    { href: 'https://trythehandle.eu/badge/?d=photozonegraphy.com&r=C825-ZHAW', src: BADGE_DIR + 'trythehandle-badge-photozonegraphy.com-2026-12-10.png', alt: 'TryTheHandle security score 80 (Bronze) for photozonegraphy.com', show: 52 },
    { href: 'https://utilshed.com/instant-audit/?url=https%3A%2F%2Fphotozonegraphy.com%2F', src: 'https://api.utilshed.com/badge/health?url=https%3A%2F%2Fphotozonegraphy.com%2F', alt: 'Site health for photozonegraphy.com, checked by Utilshed', show: 32 },
    { href: 'https://scorebadge.com/site/photozonegraphy.com', src: 'https://scorebadge.com/badge/photozonegraphy.com.svg', alt: 'photozonegraphy.com website score on ScoreBadge', show: 32 },
    { href: 'https://www.thegreenwebfoundation.org/green-web-check/?url=https%3A%2F%2Fphotozonegraphy.com%2F', src: 'https://app.greenweb.org/api/v3/greencheckimage/photozonegraphy.com?nocache=true', alt: 'This website runs on green hosting, verified by thegreenwebfoundation.org', show: 60 },
    { href: 'https://opencarbonindex.org/sites/photozonegraphy.com', src: 'https://opencarbonindex.org/api/v1/badge/photozonegraphy.com/svg', alt: 'Carbon rating for photozonegraphy.com, Open Carbon Index', show: 64 },
    { href: 'https://www.greentracer.org/result/photozonegraphy-com', src: BADGE_DIR + '/greentrace-photozonegraphy.png', alt: 'GreenTrace carbon tested badge for photozonegraphy.com', show: 60 },
    { href: 'https://www.dmca.com/Protection/Status.aspx?ID=b277e5ff-92bf-4816-9645-5661abf22d69', src: 'https://images.dmca.com/Badges/dmca-solid-bw-simple.png?ID=b277e5ff-92bf-4816-9645-5661abf22d69', alt: 'DMCA.com protection status', show: 40 }
  ];

  var PACKAGES = [
    ['Support these Projects', 'https://photozonegraphy.com/membership/'],
    ['Write Reviews', 'https://photozonegraphy.com/site/reviews/']
  ];

  var OPEN_SOURCE_BUTTONS = [
    ['npm', 'fab fa-npm', 'https://www.npmjs.com/~imozumder'],
    ['GitHub', 'fab fa-github', 'https://github.com/photozonegraphy-org/open-source'],
    ['Website', 'fa-solid fa-globe', 'https://opensource.photozonegraphy.com/']
  ];

  var LEGAL = [
    ['Privacy', '/legal/privacy-policy', ' policy'],
    ['Terms', '/legal/terms'],
    ['Refunds', '/legal/refund-policy'],
    ['AI policy', '/legal/ai-policy'],
    ['Contest policy', '/legal/contest-guidelines']
  ];


  var CSS = `
  #pzg-footer-totop {
    display: block;
    width: 100%;
    margin: 0;
    padding: 12px 0;
    border: 0;
    border-top: 1px solid #e5e5e5;
    background: #f6f6f6;
    color: #111;
    font: 700 13px/1.5 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
    text-align: center;
    cursor: pointer;
  }
  #pzg-footer-totop:hover { background: #eee; }
  #pzg-footer-totop i { margin-right: 6px; }

  #pzg-footer {
    --ft-ink: #111;
    --ft-mute: #55555a;
    --ft-line: #e5e5e5;
    --ft-head: 'Newsreader', Georgia, 'Times New Roman', serif;
    --ft-marquee-duration: 46s;
    container: pzgfooter / inline-size;
    display: block;
    width: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background: #fff;
    border-top: 1px solid var(--ft-line);
    color: var(--ft-ink);
    font-family: 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
    font-size: 14px;
    line-height: 1.5;
    text-align: left;
    -webkit-font-smoothing: antialiased;
  }
  #pzg-footer *, #pzg-footer *::before, #pzg-footer *::after { box-sizing: border-box; }
  #pzg-footer div, #pzg-footer p, #pzg-footer span { margin: 0; padding: 0; }
  #pzg-footer a { color: inherit; text-decoration: none; }
  #pzg-footer a:focus-visible { outline: 2px solid var(--ft-ink); outline-offset: 2px; }
  #pzg-footer img { display: block; width: auto; margin: 0; border: 0; border-radius: 0; box-shadow: none; object-fit: contain; }

  #pzg-footer .ft-wrap { width: 100%; max-width: 1440px; margin: 0 auto; padding-left: clamp(16px, 4cqw, 52px); padding-right: clamp(16px, 4cqw, 52px); }
  #pzg-footer .ft-title { font-family: var(--ft-head); font-size: 16px; font-weight: 600; line-height: 1.3; margin-bottom: 10px; }

  #pzg-footer .ft-main {
    display: grid;
    grid-template-columns: minmax(260px, 1.7fr) repeat(5, minmax(0, 1fr));
    grid-template-rows: auto 1fr;
    column-gap: 26px;
    padding-top: 36px;
    padding-bottom: 30px;
  }
  #pzg-footer .ft-brand { grid-row: 1 / span 2; }
  #pzg-footer .ft-logo { height: 32px; max-width: 100%; }
  #pzg-footer .ft-brand-top { display: flex; }
  #pzg-footer .ft-desc { max-width: 340px; margin: 14px 0 0; color: var(--ft-mute); line-height: 1.65; }
  #pzg-footer .ft-auth { display: flex; gap: 8px; margin-top: 16px; }
  #pzg-footer .ft-auth[hidden] { display: none; }
  #pzg-footer .ft-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 8px 18px;
    border: 1px solid var(--ft-ink);
    border-radius: 6px;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    transition: background .15s, border-color .15s, color .15s;
  }
  #pzg-footer .ft-btn:hover { background: #f1f1f1; }
  #pzg-footer .ft-btn.ft-fill { background: var(--ft-ink); color: #fff; }
  #pzg-footer .ft-btn.ft-fill:hover { background: #333; }
  #pzg-footer .ft-social { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 18px; }
  #pzg-footer .ft-social a { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--ft-line); border-radius: 50%; font-size: 14px; transition: background .15s, color .15s; }
  #pzg-footer .ft-social a:hover { background: var(--ft-ink); border-color: var(--ft-ink); color: #fff; }
  #pzg-footer .ft-status { grid-column: 1 / -1; margin-top: 16px; max-width: 380px; font-size: 13px; color: var(--ft-mute); }
  #pzg-footer .ft-status[hidden] { display: none; }
  #pzg-footer .ft-st-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; line-height: 1.3; }
  #pzg-footer .ft-st-line b { color: var(--ft-ink); font-weight: 700; }
  #pzg-footer .ft-st-btn { display: inline-flex; align-items: center; padding: 5px 13px; border: 1px solid var(--ft-ink); border-radius: 999px; color: var(--ft-ink); font-size: 12.5px; font-weight: 600; text-decoration: none; flex: none; }
  #pzg-footer .ft-st-btn:hover { background: var(--ft-ink); color: #fff; }
  #pzg-footer .ft-st-bars { display: flex; gap: 3px; height: 24px; }
  #pzg-footer .ft-st-bars i { flex: 1 1 0; min-width: 0; border-radius: 2px; background: #16c55e; cursor: default; }
  #pzg-footer .ft-st-bars i.b { background: #ef2b2b; }
  #pzg-footer .ft-st-bars i.n { background: #d9dedb; }
  #pzg-footer .ft-st-bars i:hover, #pzg-footer .ft-st-bars i.on { outline: 2px solid var(--ft-ink); outline-offset: 1px; }
  #pzg-footer .ft-st-tip { margin-top: 6px; min-height: 17px; font-size: 12px; color: var(--ft-mute); }

  #pzg-footer .ft-col a { display: block; width: fit-content; max-width: 100%; padding: 3px 0; color: var(--ft-mute); }
  #pzg-footer .ft-col a:hover, #pzg-footer .ft-contact a:hover, #pzg-footer .ft-legal a:hover { color: var(--ft-ink); text-decoration: underline; text-underline-offset: 3px; }

  #pzg-footer .ft-contact {
    grid-column: 2 / -1;
    align-self: end;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px 26px;
    margin-top: 28px;
    padding-top: 18px;
    border-top: 1px solid var(--ft-line);
  }
  #pzg-footer .ft-contact .ft-title { margin-bottom: 2px; }
  #pzg-footer .ft-contact a, #pzg-footer .ft-contact .ft-value { color: var(--ft-mute); overflow-wrap: anywhere; }

  #pzg-footer .ft-partners { border-top: 1px solid var(--ft-line); padding-top: 20px; padding-bottom: 20px; }
  #pzg-footer .ft-marquee { overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
  #pzg-footer .ft-track { display: flex; align-items: center; width: max-content; animation: pzg-ft-move var(--ft-marquee-duration) linear infinite !important; animation-play-state: running !important; }
  #pzg-footer .ft-track a { display: flex; flex-shrink: 0; align-items: center; height: 52px; margin-right: 72px; font-size: 12px; white-space: nowrap; }
  #pzg-footer .ft-track img { height: 52px; max-width: 150px; }
  @keyframes pzg-ft-move { from { transform: translateX(0); } to { transform: translateX(-50%); } }

  #pzg-footer .ft-pair { display: grid; grid-template-columns: 1fr 1.5fr; border-top: 1px solid var(--ft-line); }
  #pzg-footer .ft-rate { padding: 20px 30px 20px 0; border-right: 1px solid var(--ft-line); }
  #pzg-footer .ft-rates { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 28px; }
  #pzg-footer .ft-rates a { display: flex; align-items: center; min-height: 36px; font-size: 13px; }
  #pzg-footer .ft-rates img { height: 28px; max-width: 130px; }
  #pzg-footer .ft-trust { border-top: 1px solid var(--ft-line); padding-top: 18px; padding-bottom: 18px; }
  #pzg-footer .ft-badge-track { display: flex; align-items: center; width: max-content; opacity: 0; transition: opacity .4s; animation: pzg-ft-move var(--ft-badge-duration, 80s) linear infinite !important; animation-play-state: paused !important; }
  #pzg-footer .ft-badge-track.is-ready { opacity: 1; animation-play-state: running !important; }
  #pzg-footer .ft-badge-track.is-ready:hover { animation-play-state: paused !important; }
  #pzg-footer .ft-badge-track a { display: flex; flex-shrink: 0; align-items: center; height: 80px; margin-right: 44px; }
  #pzg-footer .ft-badge-track img { width: auto; max-width: none; }
  #pzg-footer .ft-open { display: flex; flex-wrap: wrap; align-items: center; align-content: center; justify-content: space-between; gap: 12px 24px; padding: 20px 0 20px 30px; }
  #pzg-footer .ft-open .ft-title { margin-bottom: 4px; }
  #pzg-footer .ft-packages { color: var(--ft-mute); font-size: 13px; }
  #pzg-footer .ft-packages a { color: var(--ft-ink); text-decoration: underline; text-underline-offset: 3px; }
  #pzg-footer .ft-buttons { display: flex; gap: 8px; }
  #pzg-footer .ft-buttons .ft-btn { border-color: var(--ft-line); }
  #pzg-footer .ft-buttons .ft-btn:hover { border-color: var(--ft-ink); }
  #pzg-footer .ft-buttons i { font-size: 15px; }
  #pzg-footer .ft-buttons .fa-npm { font-size: 22px; }

  #pzg-footer .ft-bottom-line { border-top: 1px solid var(--ft-line); }
  #pzg-footer .ft-bottom { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; padding-top: 16px; padding-bottom: 16px; color: var(--ft-mute); font-size: 13px; }
  #pzg-footer .ft-bottom strong { color: var(--ft-ink); font-weight: 700; }
  #pzg-footer .ft-legal { display: flex; flex-wrap: wrap; gap: 6px 18px; }

  @container pzgfooter (max-width: 1100px) {
    #pzg-footer .ft-main { grid-template-columns: repeat(5, minmax(0, 1fr)); grid-template-rows: none; column-gap: 16px; }
    #pzg-footer .ft-brand { grid-column: 1 / -1; grid-row: auto; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 30px; align-items: end; margin-bottom: 22px; padding-bottom: 20px; border-bottom: 1px solid var(--ft-line); }
    #pzg-footer .ft-brand-top { grid-column: 1; }
    #pzg-footer .ft-desc { grid-column: 1; max-width: 460px; }
    #pzg-footer .ft-auth { grid-column: 2; grid-row: 1; justify-content: flex-end; align-self: start; margin: 0; }
    #pzg-footer .ft-social { grid-column: 2; grid-row: 2; justify-content: flex-end; margin: 0; }
    #pzg-footer .ft-contact { grid-column: 1 / -1; }
  }
  @container pzgfooter (max-width: 860px) {
    #pzg-footer .ft-pair { grid-template-columns: 1fr; }
    #pzg-footer .ft-open { order: 1; padding: 18px 0; }
    #pzg-footer .ft-rate { order: 2; padding: 18px 0; border-right: 0; border-top: 1px solid var(--ft-line); }
  }

  @container pzgfooter (max-width: 700px) {
    #pzg-footer .ft-main { grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 10px; row-gap: 16px; padding-top: 20px; padding-bottom: 18px; }
    #pzg-footer .ft-brand { grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; align-items: center; margin: 0; padding-bottom: 16px; }
    #pzg-footer .ft-brand-top { grid-area: 1 / 1; }
    #pzg-footer .ft-logo { height: 27px; }
    #pzg-footer .ft-auth { grid-area: 1 / 2; gap: 6px; align-self: center; }
    #pzg-footer .ft-auth .ft-btn { padding: 7px 13px; font-size: 12px; }
    #pzg-footer .ft-desc { grid-column: 1 / -1; max-width: none; margin-top: 12px; font-size: 13px; line-height: 1.55; }
    #pzg-footer .ft-desc span, #pzg-footer .ft-legal span { display: none; }
    #pzg-footer .ft-social { grid-column: 1 / -1; grid-row: auto; justify-content: flex-start; margin-top: 12px; }
    #pzg-footer .ft-title { font-size: 15px; margin-bottom: 5px; }
    #pzg-footer .ft-col a { padding: 4px 0; font-size: 12.5px; line-height: 1.35; }
    #pzg-footer .ft-col.ft-desktop { display: none; }
    #pzg-footer .ft-col.ft-wide { grid-column: 1 / -1; }
    #pzg-footer .ft-col.ft-wide .ft-links { display: flex; flex-wrap: wrap; column-gap: 18px; }

    #pzg-footer .ft-contact { grid-template-columns: 1fr; gap: 6px; margin: 0; padding-top: 14px; font-size: 13px; }
    #pzg-footer .ft-contact > div { display: grid; grid-template-columns: 76px minmax(0, 1fr); align-items: baseline; column-gap: 10px; }
    #pzg-footer .ft-contact .ft-title { margin: 0; font-size: 14px; }

    #pzg-footer .ft-partners { padding-top: 15px; padding-bottom: 15px; }
    #pzg-footer .ft-partners .ft-title { margin-bottom: 8px; }
    #pzg-footer .ft-track a { height: 34px; margin-right: 36px; }
    #pzg-footer .ft-track img { height: 34px; max-width: 96px; }
    #pzg-footer .ft-badge-track a { height: 66px; margin-right: 28px; }

    #pzg-footer .ft-open { display: block; padding: 15px 0; }
    #pzg-footer .ft-buttons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 11px; }
    #pzg-footer .ft-buttons .ft-btn { padding: 0 4px; height: 38px; gap: 6px; }
    #pzg-footer .ft-rate { padding: 15px 0; }
    #pzg-footer .ft-rates { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    #pzg-footer .ft-rates a { justify-content: center; min-width: 0; text-align: center; font-size: 12px; line-height: 1.3; }
    #pzg-footer .ft-rates img { height: 26px; max-width: 100%; }

    #pzg-footer .ft-bottom { flex-direction: column; gap: 9px; padding-top: 14px; padding-bottom: 16px; font-size: clamp(9px, 3.1cqi, 12px); text-align: center; }
    #pzg-footer .ft-legal { order: -1; justify-content: center; gap: 6px 11px; }
    #pzg-footer-totop { padding: 11px 0; font-size: 12.5px; }
  }

  @container pzgfooter (max-width: 359px) {
    #pzg-footer .ft-main { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    #pzg-footer .ft-col.ft-wide { grid-column: auto; }
    #pzg-footer .ft-col.ft-wide .ft-links { display: block; }
    #pzg-footer .ft-logo { height: 23px; }
    #pzg-footer .ft-auth .ft-btn { padding: 6px 9px; }
    #pzg-footer .ft-buttons i { display: none; }
    #pzg-footer .ft-legal { font-size: 11.5px; gap: 5px 8px; }
  }
  `;


  var NEW_TAB = ' target="_blank" rel="noopener noreferrer"';

  function link(text, href, attrs) {
    var external = /^https?:/.test(href);
    return '<a href="' + href + '"' + (external ? NEW_TAB : '') + (attrs || '') + '>' + text + '</a>';
  }

  function icon(name) {
    return '<i class="' + name + '" aria-hidden="true"></i>';
  }

  function heading(text) {
    return '<div class="ft-title" role="heading" aria-level="2">' + text + '</div>';
  }

  function logoLink(item, hidden) {
    return '<a href="' + item.href + '"' + NEW_TAB + (hidden ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<img src="' + item.src + '" alt="' + item.alt + '" decoding="async" draggable="false"></a>';
  }

  function marqueeHTML() {
    var html = '';
    for (var i = 0; i < 8; i++) {
      html += PARTNERS.map(function (p) { return logoLink(p, i > 0); }).join('');
    }
    return html;
  }

  function badgeLink(b, hidden) {
    return '<a href="' + b.href + '"' + NEW_TAB + (hidden ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<img src="' + b.src + '" alt="' + (hidden ? '' : b.alt) + '" height="' + b.show + '" decoding="async" draggable="false"></a>';
  }

  /* Two identical halves, the track slides left by exactly one half, so it loops without a jump. */
  function badgeMarqueeHTML() {
    var html = '';
    for (var i = 0; i < 2; i++) {
      html += SECURITY.map(function (b) { return badgeLink(b, i > 0); }).join('');
    }
    return html;
  }

  function columnHTML(col) {
    return '<div class="ft-col' + (col.desktopOnly ? ' ft-desktop' : '') + (col.fullRow ? ' ft-wide' : '') + '" role="navigation" aria-label="' + col.title + '">' +
      heading(col.title) +
      '<div class="ft-links">' + col.links.map(function (l) { return link(l[0], l[1]); }).join('') + '</div></div>';
  }

  function footerHTML() {
    var brand =
      '<div class="ft-brand">' +
      '<div class="ft-brand-top"><a href="/" aria-label="PhotoZone Graphy home">' +
      '<img class="ft-logo" src="' + IMG + '/assets/photozonegraphy-logo.svg" alt="PhotoZone Graphy" decoding="async"></a></div>' +
      '<p class="ft-desc">International Photography Platform For Contests, Portfolios, Private Client Galleries, Cloud Storage, Web And File Hosting, Large-File Transfer, AI Tools And Open-Source Creative Software' +
      '<div class="ft-auth" hidden>' +
      link('Sign up', AUTH.signup, ' class="ft-btn ft-fill"') +
      link('Log in', AUTH.login, ' class="ft-btn"') +
      '</div>' +
      '<div class="ft-social">' + SOCIALS.map(function (s) {
        return link(icon('fab ' + s[1]), s[2], ' aria-label="' + s[0] + '" title="' + s[0] + '"');
      }).join('') + '</div>' +
      '<div class="ft-status" id="ftStatus" hidden></div>' +
      '</div>';

    var contact = '<div class="ft-contact">' + CONTACT.map(function (c) {
      var value = c.href ? link(c.text, c.href) : '<span class="ft-value">' + c.text + '</span>';
      return '<div>' + heading(c.title) + value + '</div>';
    }).join('') + '</div>';

    var rate =
      '<div class="ft-rate">' + heading('Rate us on') +
      '<div class="ft-rates">' + RATINGS.map(function (r) { return logoLink(r); }).join('') + '</div></div>';

    var open =
      '<div class="ft-open"><div>' + heading('Try our open source projects') +
      '<p class="ft-packages">' + PACKAGES.map(function (p) { return link(p[0], p[1]); }).join(' and ') + '</p></div>' +
      '<div class="ft-buttons">' + OPEN_SOURCE_BUTTONS.map(function (b) {
        return link(icon(b[1]) + b[0], b[2], ' class="ft-btn"');
      }).join('') + '</div></div>';

    var legal = '<div class="ft-legal" role="navigation" aria-label="Legal">' + LEGAL.map(function (l) {
      return link(l[0] + (l[2] ? '<span>' + l[2] + '</span>' : ''), l[1]);
    }).join('') + '</div>';

    return '<div class="ft-wrap ft-main">' + brand + COLUMNS.map(columnHTML).join('') + contact + '</div>' +
      '<div class="ft-wrap ft-partners">' + heading('Our partners') +
      '<div class="ft-marquee"><div class="ft-track">' + marqueeHTML() + '</div></div></div>' +
      '<div class="ft-wrap"><div class="ft-pair">' + rate + open + '</div></div>' +
      '<div class="ft-wrap ft-trust">' + heading('Checked and Verified by') +
      '<div class="ft-marquee"><div class="ft-badge-track">' + badgeMarqueeHTML() + '</div></div></div>' +
      '<div class="ft-bottom-line"><div class="ft-wrap ft-bottom">' +
      '<span>© ' + new Date().getFullYear() + ' <strong>PhotoZone Graphy</strong> — Connecting the world through photography</span>' +
      legal +
      '</div></div>';
  }

  function watchLogin(footer) {
    var auth = footer.querySelector('.ft-auth');
    var known = false;

    function apply(user) {
      known = true;
      auth.hidden = !!(user && user.loggedIn);
    }

    window.addEventListener('pzg:user', function (e) { apply(e.detail); });
    window.addEventListener('pzg:auth-changed', function (e) { apply(e.detail); });
    if (window.PZGUser) { apply(window.PZGUser); return; }

    setTimeout(function () {
      if (known) return;
      fetch('/auth/nav-ajax.php?a=me', { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (user) { if (!known) apply(user); })
        .catch(function () { if (!known) apply(null); });
    }, 2500);
  }


  function loadStylesheet(id, href) {
    if (document.getElementById(id)) return;
    var el = document.createElement('link');
    el.id = id;
    el.rel = 'stylesheet';
    el.href = href;
    el.crossOrigin = 'anonymous';
    document.head.appendChild(el);
  }

  function injectAssets() {
    if (!document.getElementById('pzg-footer-css')) {
      var style = document.createElement('style');
      style.id = 'pzg-footer-css';
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    loadStylesheet('pzg-google-fonts', 'https://cdn.photozonegraphy.com/css/fonts/nunito.css');
    loadStylesheet('pzg-google-fonts-lora', 'https://cdn.photozonegraphy.com/css/fonts/lora.css');
    loadStylesheet('pzg-footer-fonts', 'https://cdn.photozonegraphy.com/css/fonts/newsreader.css');
    loadStylesheet('pzg-footer-fonts-dm', 'https://cdn.photozonegraphy.com/css/fonts/dm-sans.css');
    if (!document.querySelector('link[href*="font-awesome"]')) {
      loadStylesheet('pzg-font-awesome', 'https://cdn.photozonegraphy.com/vendor/font-awesome/6.5.2/css/all.min.css');
    }
  }

  // The 24 hour strip: 24 hourly boxes from one small cached file (footer_status.php). If it cannot be read, the strip stays hidden.
  function loadStatus() {
    var box = document.getElementById('ftStatus');
    if (!box || !window.fetch) return;
    fetch('/footer_status.php', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.ok || !d.h || !d.h.length) return;
      function hm(t) { return new Date(t * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
      var bars = '', tips = [];
      d.h.forEach(function (h, i) {
        var n = h[1], f = h[2], cls = n === 0 ? 'n' : (f > 0 ? 'b' : '');
        var up = n ? Math.round((n - f) * 1000 / n) / 10 : null;
        tips[i] = hm(h[0]) + ' to ' + hm(h[0] + 3600) + ' · ' + (n ? n + (n === 1 ? ' check' : ' checks') + ' · ' + up + '% up' : 'no checks') +
          (h[3] ? ' · our checker was silent for ' + h[3] + ' min (counted as down)' : '') + (h[4] ? ' · the outside checker saw it down for ' + h[4] + ' min' : '');
        bars += '<i class="' + cls + '" data-i="' + i + '" tabindex="0" aria-label="' + tips[i] + '"></i>';
      });
      var pct = (typeof d.p === 'number') ? d.p : null;
      // the checker itself has gone quiet (it runs every 2 minutes): say so instead of showing old boxes as if all were fine
      var quiet = (d.age || 0) > 360 ? '<div class="ft-st-quiet" style="color:#b42318;font-size:12px;margin-top:4px">No check was recorded for the last ' + Math.round(d.age / 60) + ' minutes.</div>' : '';
      box.innerHTML = '<div class="ft-st-line"><span>Server uptime <b>' + (pct === null ? '-' : pct + '%') + '</b> in the last 24 hours</span>' +
        '<a class="ft-st-btn" href="https://status.photozonegraphy.com" rel="noopener">Status</a></div>' +
        '<div class="ft-st-bars">' + bars + '</div><div class="ft-st-tip">&nbsp;</div>' + quiet;
      var tip = box.querySelector('.ft-st-tip'), bx = box.querySelector('.ft-st-bars'), cur = null;
      function show(e) {
        var t = e.target; if (!t || t.tagName !== 'I') return;
        if (cur) cur.classList.remove('on'); cur = t; t.classList.add('on'); tip.textContent = tips[+t.getAttribute('data-i')];
      }
      bx.addEventListener('mouseover', show); bx.addEventListener('focusin', show); bx.addEventListener('click', show);
      bx.addEventListener('mouseleave', function () { if (cur) cur.classList.remove('on'); cur = null; tip.innerHTML = '&nbsp;'; });
      box.hidden = false;
    }).catch(function () {});
  }

  function mount() {
    if (document.getElementById('pzg-footer')) return;
    injectAssets();

    var toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.id = 'pzg-footer-totop';
    toTop.innerHTML = icon('fa-solid fa-angle-up') + 'Back to top';
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(toTop);

    var footer = document.createElement('footer');
    footer.id = 'pzg-footer';
    footer.setAttribute('aria-label', 'Site footer');
    footer.innerHTML = footerHTML();
    (window.requestIdleCallback || function (f) { setTimeout(f, 800); })(loadStatus);
    document.body.appendChild(footer);
    watchLogin(footer);
    startBadgeMarquee(footer);
  }

  /* The badge strip starts only after every picture has loaded or failed, so its width never changes
     while it moves (that was the jump). Broken badges are hidden first, then the speed is set from the real width. */
  function startBadgeMarquee(footer) {
    var track = footer.querySelector('.ft-badge-track');
    if (!track) return;
    var imgs = Array.prototype.slice.call(track.querySelectorAll('img'));
    var half = imgs.length / 2, left = imgs.length, started = false;
    function start() {
      if (started) return;
      started = true;
      imgs.forEach(function (img, i) {
        if (img.pzgFailed) {
          img.parentNode.style.display = 'none';
          var mate = imgs[(i + half) % imgs.length];
          if (mate) mate.parentNode.style.display = 'none';
        }
      });
      var w = 0, items = track.children;
      for (var k = 0; k < items.length / 2; k++) {
        if (items[k].style.display !== 'none') w += items[k].offsetWidth + parseFloat(getComputedStyle(items[k]).marginRight || 0);
      }
      track.style.setProperty('--ft-badge-duration', Math.max(30, Math.round(w / 45)) + 's');
      track.classList.add('is-ready');
    }
    function done() { if (--left <= 0) start(); }
    imgs.forEach(function (img) {
      if (img.complete) done();
      else { img.addEventListener('load', done); img.addEventListener('error', function () { img.pzgFailed = true; done(); }); }
    });
    setTimeout(start, 6000);
  }

  window.pzgFooter = window.pzgFooter || {};
  window.pzgFooter.setMarqueeSpeed = function (seconds) {
    var footer = document.getElementById('pzg-footer');
    if (footer && seconds > 0) footer.style.setProperty('--ft-marquee-duration', seconds + 's');
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
