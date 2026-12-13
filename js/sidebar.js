/**
 * sidebar.js  (PhotoZone Graphy)  v1: smart left navigation, light theme, no icons.
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/sidebar.js
 * Nobody includes this file by hand: the small loader appended to navbar.js downloads it, and only when
 *   - the screen is a tablet or larger (>= 768px),
 *   - the visitor has not switched the sidebar off in Settings (localStorage "pzg_sidebar" = "off"),
 *   - the page is not /auth, /checkout, /buy-package or an admin page.
 * So phones and people who turned it off never fetch this file.
 *
 * WHAT IT DOES
 *   Level 1  groups   (Gallery, Contests, Community, Account ...)  the group you are in opens by itself
 *   Level 2  pages    (Curated Gallery, Settings, My Certificates ...) the current page is highlighted
 *   Level 3  sections (small) found on the CURRENT page: Settings tabs, [data-sb-section] blocks, or its <h2> headings;
 *            click to jump, and the one you are reading is highlighted while you scroll.
 *   Bottom   your photo, full name and plan (Free / Pro, plus Verified), or Sign in / Create account for visitors.
 *
 * LAYOUT
 *   >= 1024px  fixed panel under the navbar; page content is pushed right (html.pzsb-shift). "Hide" collapses it.
 *   768-1023   hidden by default; the "Menu" tab slides it over the page (no content shift).
 *   < 768px    never shown.
 *
 * MARK UP A PAGE (optional): <section data-sb-section="Albums"> ... </section> gives that block a small link.
 * CONSOLE:  PZGSidebar.open() / close() / refresh() / enable() / destroy()
 */
(function () {
  'use strict';
  if (window.__pzgSidebarLoaded) return;
  window.__pzgSidebarLoaded = true;
  if (window.top !== window.self) return;

  var CFG = {
    api: '/auth/sidebar-ajax.php',
    exclude: /^\/(auth|checkout|buy-package|admin)(\/|$)|\/admin_[a-z_]+/i,
    minW: 768, wideW: 1024,
    keys: { pref: 'pzg_sidebar', collapsed: 'pzg_sb_collapsed', user: 'pzg_sb_user', groups: 'pzg_sb_groups', scroll: 'pzg_sb_scroll' }
  };
  if (CFG.exclude.test(location.pathname)) return;

  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ───────── the site map. Edit labels/links here. `re` = extra paths that count as "on this page"; `p` = tie-break priority ───────── */
  function buildNav(u) {
    var me = u && u.loggedIn ? u : null, nav = [
      { id: 'home', label: 'Home', href: '/', exact: true },
      { id: 'gallery', label: 'Gallery', items: [
        { label: 'Curated Gallery', href: '/curated_gallery', re: /^\/curated[_-]?gallery(\/|$)/i },
        { label: 'General Gallery', href: '/gallery', re: /^\/gallery(\/|$)/ },
        { label: 'Initial Gallery', href: '/Gallery', re: /^\/Gallery(\/|$)/ },
        { label: 'Upload Image', href: '/upload_image', re: /^\/upload[_-]?image(\/|$)/i }] },
      { id: 'contests', label: 'Contests', items: [
        { label: 'Active Contests', href: '/contests', re: /^\/(contests?|competitions?)(\/|$)/i },
        { label: 'Contest Archives', href: '/archives', re: /^\/archives?(\/|$)/i },
        { label: 'Contest Results', href: '/merit_list', re: /^\/merit[-_]list(\/|$)/i },
        { label: 'Recent Merit List', href: '/merit-list/the-global-exposure', re: /^\/merit-list\/the-global-exposure/i, p: 2 }] },
      { id: 'community', label: 'Community', items: [
        { label: 'Search Photographers', href: '/photographers', re: /^\/(photographers|search)(\/|$)/i },
        { label: 'Jury Panel', href: '/Juror', re: /^\/jurors?(\/|$)/i },
        { label: 'Staff Members', href: '/staff', re: /^\/staff(\/|$)/i },
        { label: 'Ambassadors', href: '/amb', re: /^\/amb(\/|$)/i },
        { label: 'Full Team', href: '/Team', re: /^\/team(\/|$)/i }] },
      { id: 'certificates', label: 'Certificates', items: [
        { label: 'Claim Certificate', href: '/certificates/claim', re: /^\/certificates?\/claim/i },
        { label: 'Verify Certificate', href: '/certificates/verify', re: /^\/certificates?\/verify/i }] },
      { id: 'services', label: 'Services', items: [
        { label: 'PhotoZone Transfer', href: '/transfer', re: /^\/transfer(\/|$)/i },
        { label: 'PhotoZone Cloud', href: '/cloud', re: /^\/cloud(\/|$)/i },
        { label: 'Jennie AI', href: '/jennie-ai', re: /^\/(jennie[-_]?ai|jenniiai)(\/|$)/i }] },
      { id: 'tools', label: 'Tools', items: [
        { label: 'PDF to Image', href: '/tools/converter/pdf2img', re: /^\/tools\/converter\/pdf2img/i },
        { label: 'Image to PDF', href: '/tools/converter/img2pdf', re: /^\/tools\/converter\/img2pdf/i },
        { label: 'Image Compressor', href: '/tools/imagecompressor', re: /^\/tools\/imagecompressor/i },
        { label: 'AI Background Remover', href: '/tools/bg-remover', re: /^\/tools\/bg-remover/i },
        { label: 'QR Code Generator', href: '/tools/qr-generator', re: /^\/tools\/qr-generator/i },
        { label: 'EXIF Extractor', href: '/tools/exif-extractor', re: /^\/tools\/exif-extractor/i }] },
      { id: 'membership', label: 'Membership', href: '/membership', re: /^\/(membership|buy-package)(\/|$)/i }
    ];
    if (me) nav.push({ id: 'account', label: 'Account', items: [
      { label: 'My Profile', href: '/profile/' + encodeURIComponent(me.username || ''), mine: true },
      { label: 'Settings', href: '/user/settings', re: /^\/user\/settings(\/|$)/i, settings: true },
      { label: 'My Analytics', href: '/profile-analytics', re: /^\/profile-analytics(\/|$)/i },
      { label: 'My Certificates', href: '/certificates/my_certificates', re: /^\/certificates?\/my[_-]?certificates/i }] });
    if (me && (me.role === 'admin' || me.role === 'moderator')) nav.push({ id: 'admin', label: 'Admin', items: [
      { label: 'Moderation Queue', href: '/admin_queue' }, { label: 'Visuals Queue', href: '/admin_visuals_queue' }].concat(me.role === 'admin' ? [
      { label: 'Dashboard', href: '/admin' }, { label: 'Merit List', href: '/admin/admin_merit' }] : []) });
    nav.push({ id: 'about', label: 'About', items: [
      { label: 'Our Story', href: '/about', re: /^\/about(\/|$)/i }, { label: 'Contact Us', href: '/contact', re: /^\/contact(\/|$)/i },
      { label: 'Follow Us', href: '/social', re: /^\/social(\/|$)/i },
      { label: 'Terms & Conditions', href: '/legal/terms', re: /^\/legal\/terms/i }, { label: 'Privacy Policy', href: '/legal/privacy-policy', re: /^\/legal\/privacy/i }] });
    return nav;
  }

  /* ───────── state ───────── */
  var root, tab, scrim, user = null, nav = [], activeGroup = '', subs = [], subActive = '', io = null;
  var wide = function () { return window.matchMedia('(min-width:' + CFG.wideW + 'px)').matches; };
  var enough = function () { return window.matchMedia('(min-width:' + CFG.minW + 'px)').matches; };
  var path = function () { return (location.pathname.replace(/\/+$/, '') || '/').replace(/\.php$/i, ''); };
  var collapsed = function () { var v = ls.get(CFG.keys.collapsed); return v === null ? !wide() : v === '1'; };

  /* which single page is "current"? exact match beats pattern, higher p beats lower */
  function findActive() {
    var p = path(), best = null, bs = 0;
    nav.forEach(function (g) {
      (g.items || [g]).forEach(function (it) {
        var s = 0, href = (it.href || '').replace(/\/+$/, '') || '/';
        if (it.mine) { var m = p.match(/^\/profile\/([^\/]+)/i); if (m && user && decodeURIComponent(m[1]).toLowerCase() === String(user.username || '').toLowerCase()) s = 3; }
        else if (href === p) s = 3;
        else if (!it.exact && href.toLowerCase() === p.toLowerCase()) s = 2;
        else if (it.re && it.re.test(p)) s = 1;
        if (s) s += (it.p || 0) * 0.1;
        if (s > bs) { bs = s; best = { g: g, it: it }; }
      });
    });
    if (!best && /^\/profile\//i.test(p)) {    // someone else's profile belongs to Community
      var c = nav.filter(function (g) { return g.id === 'community'; })[0];
      if (c) best = { g: c, it: c.items[0] };
    }
    return best;
  }

  /* ───────── level 3: sections of the current page ───────── */
  function scanSections() {
    var out = [], tabs = document.querySelectorAll('.settings-nav-item[data-section]');
    if (tabs.length) {
      tabs.forEach(function (t) { out.push({ key: t.getAttribute('data-section'), label: t.textContent.replace(/\s+/g, ' ').trim(), tab: t }); });
      return out;
    }
    var marked = document.querySelectorAll('[data-sb-section]'), els = [];
    if (marked.length) marked.forEach(function (e) { els.push({ el: e, label: e.getAttribute('data-sb-section') }); });
    else {
      var skip = '.pz-header,.pz-mobile-drawer,#pzSidebar,footer,[role="dialog"],.modal,.mm-overlay,nav,aside';
      document.querySelectorAll('h2').forEach(function (h) {
        if (h.closest(skip) || !h.offsetParent) return;
        var t = h.textContent.replace(/\s+/g, ' ').trim();
        if (t.length < 3 || t.length > 42) return;
        els.push({ el: h, label: t });
      });
    }
    var seen = {};
    els.slice(0, 40).forEach(function (o, i) {
      if (seen[o.label.toLowerCase()]) return; seen[o.label.toLowerCase()] = 1;
      if (!o.el.id) o.el.id = 'sb-sec-' + i;
      out.push({ key: o.el.id, label: o.label, el: o.el });
    });
    return out.slice(0, 14);
  }
  function observeSections() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { subActive = e.target.id; markSubs(); } });
    }, { rootMargin: '-90px 0px -65% 0px' });
    subs.forEach(function (s) { if (s.el) { s.el.style.scrollMarginTop = '88px'; io.observe(s.el); } });
  }
  function markSubs() {
    if (!root) return;
    root.querySelectorAll('.pzsb-s').forEach(function (a) {
      var o = subs.filter(function (s) { return s.key === a.getAttribute('data-k'); })[0];
      var on = o && o.tab ? o.tab.classList.contains('active') : a.getAttribute('data-k') === subActive;
      a.classList.toggle('is-on', !!on);
    });
  }
  function rescan() {
    if (!root) return;
    var next = scanSections(), sig = function (a) { return a.map(function (s) { return s.key + s.label; }).join('|'); };
    if (sig(next) === sig(subs)) return;
    subs = next; render(true); observeSections();
  }

  /* ───────── render ───────── */
  function openMap() { try { return JSON.parse(ss.get(CFG.keys.groups) || '{}'); } catch (e) { return {}; } }
  function render(keepScroll) {
    if (!root) return;
    var nv = root.querySelector('.pzsb-nav'), top = nv.scrollTop;
    var a = findActive(), open = openMap(); activeGroup = a ? a.g.id : '';
    var q = (root.querySelector('.pzsb-find').value || '').trim().toLowerCase();
    var html = '';
    nav.forEach(function (g) {
      if (!g.items) {   // single link
        if (q && g.label.toLowerCase().indexOf(q) < 0) return;
        var on1 = a && a.it === g;
        html += '<a class="pzsb-top1' + (on1 ? ' is-active' : '') + '" href="' + esc(g.href) + '"' + (on1 ? ' aria-current="page"' : '') + '>' + esc(g.label) + '</a>';
        return;
      }
      var rows = g.items.filter(function (it) { return !q || it.label.toLowerCase().indexOf(q) > -1 || g.label.toLowerCase().indexOf(q) > -1; });
      if (!rows.length) return;
      var isOpen = q ? true : (g.id === activeGroup ? open[g.id] !== false : !!open[g.id]);
      html += '<div class="pzsb-g' + (isOpen ? ' is-open' : '') + '" data-g="' + g.id + '"><button type="button" class="pzsb-gh" aria-expanded="' + isOpen + '"><span>' + esc(g.label) + '</span><i class="pzsb-caret" aria-hidden="true"></i></button><div class="pzsb-gc"><div class="pzsb-gi">';
      rows.forEach(function (it) {
        var on = a && a.it === it;
        html += '<a class="pzsb-l' + (on ? ' is-active' : '') + '" href="' + esc(it.href) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a>';
        if (on && !q && subs.length) {
          html += '<div class="pzsb-sub">' + subs.map(function (s) { return '<a class="pzsb-s" href="#' + esc(s.key) + '" data-k="' + esc(s.key) + '">' + esc(s.label) + '</a>'; }).join('') + '</div>';
        }
      });
      html += '</div></div></div>';
    });
    nv.innerHTML = html || '<p class="pzsb-none">No pages match.</p>';
    nv.scrollTop = keepScroll ? top : (parseInt(ss.get(CFG.keys.scroll), 10) || 0);
    markSubs();
  }

  function renderUser() {
    var el = root && root.querySelector('.pzsb-user'); if (!el) return;
    if (!user) { el.innerHTML = ''; return; }
    if (!user.loggedIn) {
      el.innerHTML = '<div class="pzsb-guest"><a class="pzsb-btn pzsb-btn-p" href="/auth/login">Sign in</a><a class="pzsb-btn" href="/auth/signup">Create account</a></div>';
      return;
    }
    var name = user.fullName || user.username || 'Account', ini = esc(name.trim().charAt(0).toUpperCase());
    var av = user.avatar ? '<img class="pzsb-av" src="' + esc(user.avatar) + '" alt="" width="40" height="40" decoding="async">' : '<span class="pzsb-av pzsb-av-i">' + ini + '</span>';
    el.innerHTML = '<a class="pzsb-me" href="/profile/' + encodeURIComponent(user.username || '') + '">' + av +
      '<span class="pzsb-who"><b>' + esc(name) + '</b><span class="pzsb-pills"><span class="pzsb-pill' + (user.tier === 'plus' ? ' is-plus' : (user.plan === 'pro' ? ' is-pro' : '')) + '">' + (user.tier === 'plus' ? 'Plus' : (user.tier === 'max' ? 'Max' : (user.plan === 'pro' ? 'Pro' : 'Free'))) + '</span>' +
      (user.verified ? '<span class="pzsb-pill is-ver">Verified</span>' : '') + '</span></span></a>' +
      '<div class="pzsb-ua"><a href="/user/settings">Settings</a><a href="/auth/logout.php">Sign out</a></div>';
    var im = el.querySelector('img.pzsb-av');   // broken photo -> initial
    if (im) im.addEventListener('error', function () { var s = document.createElement('span'); s.className = 'pzsb-av pzsb-av-i'; s.textContent = name.trim().charAt(0).toUpperCase(); im.replaceWith(s); });
  }

  /* ───────── styles ───────── */
  var F = 'Manrope,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
  var CSS = '.pzsb,.pzsb-tab{font-family:' + F + ';-webkit-font-smoothing:antialiased}' +
  'html.pzsb-shift body{padding-left:248px;overflow-x:clip}' +
  '.pzsb{--pzsb-w:248px;position:fixed;left:0;top:var(--pz-h,64px);bottom:0;width:var(--pzsb-w);z-index:90;background:#fff;border-right:1px solid #e6e9ef;display:flex;flex-direction:column;color:#1d2433;font-size:14px;transform:translateX(-100%);transition:transform .22s ease;box-sizing:border-box}' +
  '.pzsb *{box-sizing:border-box}.pzsb.is-open{transform:none}' +
  '.pzsb-head{display:flex;gap:8px;align-items:center;padding:12px 12px 8px}' +
  '.pzsb-find{flex:1;min-width:0;height:36px;border:1px solid #e1e5ec;border-radius:8px;background:#f7f8fb;padding:0 11px;font:500 13px/1 ' + F + ';color:#1d2433;outline:0;transition:border-color .15s,background .15s;appearance:none}' +
  '.pzsb-find:focus{background:#fff;border-color:#2855a0}.pzsb-find::placeholder{color:#8a93a3}.pzsb-find::-webkit-search-cancel-button{display:none}' +
  '.pzsb-hide{flex:none;height:36px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:#6b7686;font:600 12.5px/1 ' + F + ';cursor:pointer}.pzsb-hide:hover{background:#f1f4f9;color:#1d2433}' +
  '.pzsb-nav{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:4px 8px 12px;scrollbar-width:thin;scrollbar-color:#d6dbe4 transparent}' +
  '.pzsb-top1,.pzsb-gh{display:flex;align-items:center;justify-content:space-between;width:100%;padding:9px 10px;border:0;border-radius:8px;background:none;color:#1d2433;font:700 13.5px/1.2 ' + F + ';text-decoration:none;cursor:pointer;text-align:left}' +
  '.pzsb-top1:hover,.pzsb-gh:hover{background:#f3f5f8}.pzsb-top1.is-active{background:#eef3fb;color:#2855a0}' +
  '.pzsb-g:not(.is-open)>.pzsb-gh{color:#46505f}' +
  '.pzsb-caret{width:7px;height:7px;border-right:1.6px solid #8a93a3;border-bottom:1.6px solid #8a93a3;transform:rotate(-45deg);transition:transform .18s ease;margin-right:3px;flex:none}' +
  '.pzsb-g.is-open .pzsb-caret{transform:rotate(45deg)}' +
  '.pzsb-gc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .22s ease}.pzsb-g.is-open>.pzsb-gc{grid-template-rows:1fr}.pzsb-gi{overflow:hidden;min-height:0}' +
  '.pzsb-l{display:block;position:relative;margin:1px 0;padding:8px 10px 8px 18px;border-radius:8px;color:#4b5667;font:600 13.5px/1.3 ' + F + ';text-decoration:none}' +
  '.pzsb-l:hover{background:#f3f5f8;color:#1d2433}.pzsb-l.is-active{background:#eef3fb;color:#2855a0}' +
  '.pzsb-l.is-active::before{content:"";position:absolute;left:5px;top:8px;bottom:8px;width:3px;border-radius:3px;background:#2855a0}' +
  '.pzsb-sub{margin:2px 0 6px 22px;padding-left:10px;border-left:1px solid #e1e5ec}' +
  '.pzsb-s{display:block;padding:5px 9px;border-radius:6px;color:#6b7686;font:500 12.5px/1.35 ' + F + ';text-decoration:none}' +
  '.pzsb-s:hover{color:#1d2433;background:#f3f5f8}.pzsb-s.is-on{color:#2855a0;font-weight:700;background:#f4f7fc}' +
  '.pzsb-none{margin:14px 10px;color:#8a93a3;font-size:13px}' +
  '.pzsb-user{flex:none;border-top:1px solid #e6e9ef;padding:10px 10px 12px;background:#fff;min-height:84px}' +
  '.pzsb-me{display:flex;align-items:center;gap:10px;padding:6px;border-radius:10px;text-decoration:none;color:#1d2433}.pzsb-me:hover{background:#f3f5f8}' +
  '.pzsb-av{flex:none;width:40px;height:40px;border-radius:50%;object-fit:cover;background:#e9eef6}.pzsb-av-i{display:grid;place-items:center;color:#2855a0;font-weight:800;font-size:16px}' +
  '.pzsb-who{min-width:0;display:flex;flex-direction:column;gap:4px}.pzsb-who b{font-size:13.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.pzsb-pills{display:flex;gap:4px;flex-wrap:wrap}.pzsb-pill{padding:2px 7px;border-radius:999px;background:#eef1f6;color:#566072;font-size:11px;font-weight:700;line-height:1.4}' +
  '.pzsb-pill.is-pro{background:#fff3d6;color:#8a5a00}.pzsb-pill.is-plus{background:#f3e3d2;color:#7a4a1c}.pzsb-pill.is-ver{background:#e3f2ea;color:#1d6b43}' +
  '.pzsb-ua{display:flex;gap:4px;margin:4px 0 0 6px}.pzsb-ua a{padding:4px 8px;border-radius:6px;color:#6b7686;font-size:12px;font-weight:600;text-decoration:none}.pzsb-ua a:hover{background:#f1f4f9;color:#1d2433}' +
  '.pzsb-guest{display:grid;gap:8px}.pzsb-btn{display:flex;align-items:center;justify-content:center;height:38px;border:1px solid #d9dfe9;border-radius:9px;color:#1d2433;font-size:13px;font-weight:700;text-decoration:none}' +
  '.pzsb-btn:hover{background:#f6f8fb}.pzsb-btn-p{background:#2855a0;border-color:#2855a0;color:#fff}.pzsb-btn-p:hover{background:#214a8f}' +
  '.pzsb-tab{position:fixed;left:0;top:calc(var(--pz-h,64px) + 14px);z-index:89;height:34px;padding:0 12px 0 11px;border:1px solid #e1e5ec;border-left:0;border-radius:0 8px 8px 0;background:#fff;color:#1d2433;font:700 12.5px/1 ' + F + ';cursor:pointer;box-shadow:0 2px 8px rgba(20,28,45,.08)}' +
  '.pzsb-tab:hover{background:#f6f8fb}.pzsb-scrim{position:fixed;inset:var(--pz-h,64px) 0 0 0;z-index:88;background:rgba(16,22,34,.22)}' +
  '.pzsb :focus-visible,.pzsb-tab:focus-visible{outline:2px solid #2855a0;outline-offset:1px}' +
  '@media (max-width:1023.98px){.pzsb{--pzsb-w:236px;box-shadow:6px 0 28px rgba(20,28,45,.14)}html.pzsb-shift body{padding-left:0}}' +
  '@media (max-width:767.98px){.pzsb,.pzsb-tab,.pzsb-scrim{display:none!important}html.pzsb-shift body{padding-left:0!important}}' +
  '@media print{.pzsb,.pzsb-tab{display:none!important}html.pzsb-shift body{padding-left:0!important}}@media (prefers-reduced-motion:reduce){.pzsb,.pzsb-gc,.pzsb-caret{transition:none!important}}';

  /* ───────── mount / layout ───────── */
  function applyLayout() {
    if (!root) return;
    var show = !collapsed();
    root.classList.toggle('is-open', show);
    document.documentElement.classList.toggle('pzsb-shift', show && wide());
    tab.style.display = show ? 'none' : '';
    if (scrim) { scrim.remove(); scrim = null; }
    if (show && !wide()) { scrim = document.createElement('div'); scrim.className = 'pzsb-scrim'; scrim.addEventListener('click', function () { setCollapsed(true); }); document.body.appendChild(scrim); }
  }
  function setCollapsed(v) { ls.set(CFG.keys.collapsed, v ? '1' : '0'); applyLayout(); }

  function mount() {
    if (root || !enough()) return;
    if (!document.getElementById('pzsb-css')) { var st = document.createElement('style'); st.id = 'pzsb-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css'; document.head.appendChild(l); }
    root = document.createElement('aside'); root.id = 'pzSidebar'; root.className = 'pzsb'; root.setAttribute('aria-label', 'Site navigation');
    root.innerHTML = '<div class="pzsb-head"><input class="pzsb-find" type="search" placeholder="Find a page" aria-label="Find a page" autocomplete="off"><button type="button" class="pzsb-hide">Hide</button></div><nav class="pzsb-nav" aria-label="Pages"></nav><div class="pzsb-user"></div>';
    tab = document.createElement('button'); tab.type = 'button'; tab.className = 'pzsb-tab'; tab.textContent = 'Menu'; tab.setAttribute('aria-label', 'Open navigation');
    document.body.appendChild(root); document.body.appendChild(tab);

    root.querySelector('.pzsb-hide').addEventListener('click', function () { setCollapsed(true); });
    tab.addEventListener('click', function () { setCollapsed(false); });
    root.querySelector('.pzsb-find').addEventListener('input', function () { render(true); });
    root.addEventListener('click', function (e) {
      var gh = e.target.closest('.pzsb-gh');
      if (gh) {
        var g = gh.parentNode, on = g.classList.toggle('is-open'), m = openMap(); m[g.getAttribute('data-g')] = on; ss.set(CFG.keys.groups, JSON.stringify(m));
        gh.setAttribute('aria-expanded', on); return;
      }
      var s = e.target.closest('.pzsb-s');
      if (s) {
        e.preventDefault();
        var o = subs.filter(function (x) { return x.key === s.getAttribute('data-k'); })[0];
        if (o && o.tab) o.tab.click();                                   // Settings tabs switch without reloading
        else if (o && o.el) { o.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); subActive = o.key; }
        setTimeout(markSubs, 30); return;
      }
      if (e.target.closest('a[href]') && !wide()) setCollapsed(true);    // tablet drawer closes after choosing a page
    });
    root.querySelector('.pzsb-nav').addEventListener('scroll', function () { ss.set(CFG.keys.scroll, this.scrollTop); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root && !wide() && !collapsed()) setCollapsed(true); });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.settings-nav-item')) setTimeout(markSubs, 30); }, true);

    render(); renderUser(); applyLayout();
    var go = function () { setTimeout(rescan, 400); setTimeout(rescan, 2500); setTimeout(rescan, 6000); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  var rt; function onResize() { clearTimeout(rt); rt = setTimeout(function () { if (!root) return; if (!enough()) { destroy(true); return; } applyLayout(); }, 120); }

  function destroy(allowRemount) {
    if (io) io.disconnect();
    [root, tab, scrim].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    root = tab = scrim = null;
    document.documentElement.classList.remove('pzsb-shift');
    if (allowRemount) window.addEventListener('resize', function again() { if (enough()) { window.removeEventListener('resize', again); boot(); } }, { passive: true });
  }

  /* ───────── user data: paint from the last answer instantly, then ask the server ───────── */
  function useUser(d) {
    if (d && d.enabled === false) { ls.set(CFG.keys.pref, 'off'); destroy(false); return; }
    ls.set(CFG.keys.pref, 'on');
    var changed = JSON.stringify(user) !== JSON.stringify(d); user = d;
    if (!root) mount();
    if (changed && root) { nav = buildNav(user); render(true); renderUser(); }
  }
  function boot() {
    if (root || !enough()) return;
    var cached = null; try { cached = JSON.parse(ss.get(CFG.keys.user) || 'null'); } catch (e) {}
    user = cached; nav = buildNav(user);
    mount(); renderUser();
    fetch(CFG.api, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      ss.set(CFG.keys.user, JSON.stringify(d)); useUser(d);
    }).catch(function () { /* keep what we have */ });
  }

  window.PZGSidebar = {
    open: function () { setCollapsed(false); }, close: function () { setCollapsed(true); },
    refresh: function () { if (root) { render(true); rescan(); } },
    enable: function () { ls.set(CFG.keys.pref, 'on'); if (!root) boot(); },   // called when Settings switches it back on
    destroy: function () { destroy(false); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
