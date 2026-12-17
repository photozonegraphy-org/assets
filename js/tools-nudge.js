/**
 * tools-nudge.js  (PhotoZone Graphy)   Plans nudge for the open-source TOOLS pages only (/tools/, never /cloud-tools/)
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/tools-nudge.js
 *   <script defer src="https://cdn.photozonegraphy.com/js/tools-nudge.js"></script>   (put it BEFORE support-nudge.js)
 *
 * The same look as the limit nudge, but the left side is a set of animated SVG scenes (Cloud, Transfer, AI, Gallery, Hosting,
 * Codespace) with no text. The right side says the tool is free forever and open source, then shows the optional plans.
 *
 * WHO SEES IT   Logged-out visitors and free members. Never paid members. If /auth/status.php can't tell, nothing shows.
 * HOW OFTEN     Once per calendar day per browser (counted when it is shown).
 * WHERE         Only /tools/ pages (CONFIG.PATH). Pages that load this file make support-nudge.js stay quiet.
 * CLOSING       The X, Escape, a click outside, "Continue to the tool" and "Skip" all just close it.
 * PRICES        USD only, from /auth/status.php "plans" (includes/plans.php + auth/limits_config.php). Nothing typed here.
 *
 * TEST IN THE CONSOLE   PZGToolsNudge.show()   forces it open now      PZGToolsNudge.reset()   forget today's showing
 */
(function () {
  'use strict';
  if (window.__pzgToolsNudgeLoaded) return;
  window.__pzgToolsNudgeLoaded = true;
  window.__pzgToolsNudge = true;
  if (window.top !== window.self) return;

  var CONFIG = {
    PATH: /^\/tools(\/|$)/i,
    SKIP: /^\/tools\/(deactivation_scan|pfp_)/i,      // admin utilities that live in /tools/
    statusUrl: '/auth/status.php',
    storageKey: 'pzg_tools_nudge_v1',
    delayMs: 7000,
    statusTimeoutMs: 3000,
    sceneMs: 4600,
    maxRows: 6,
    plansUrl: '/membership?utm_source=site&utm_medium=tools_nudge&utm_campaign=tools',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png'
  };

  var SCENES = [{ "name": "Cloud", "svg": "<g class=\"up\" style=\"--d:0s\"><rect x=\"40\" y=\"230\" width=\"56\" height=\"70\" rx=\"9\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"77.24\" cy=\"249\" r=\"3\" fill=\"#d7a24a\"/><path d=\"M47 270L62.12 255L70.52000000000001 262.2L78.08 256.8L89 270Z\" fill=\"#aeb3bb\"/></g><g class=\"up\" style=\"--d:0.5s\"><rect x=\"122\" y=\"230\" width=\"56\" height=\"70\" rx=\"9\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"150\" cy=\"257\" r=\"13\" fill=\"#111418\"/><path d=\"M146 250L157 257L146 264Z\" fill=\"#fff\"/></g><g class=\"up\" style=\"--d:1s\"><rect x=\"204\" y=\"230\" width=\"56\" height=\"70\" rx=\"9\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><rect x=\"213\" y=\"242\" width=\"38\" height=\"5\" rx=\"2.5\" fill=\"#c9ccd1\"/><rect x=\"213\" y=\"253\" width=\"30\" height=\"5\" rx=\"2.5\" fill=\"#c9ccd1\"/><rect x=\"213\" y=\"264\" width=\"34\" height=\"5\" rx=\"2.5\" fill=\"#c9ccd1\"/></g><g class=\"float\"><path d=\"M82 168h138a40 40 0 0 0 6-79 58 58 0 0 0-110-14 48 48 0 0 0-34 93z\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\"/></g><g class=\"pop\" style=\"--d:1.9s\"><circle cx=\"150\" cy=\"122\" r=\"26\" fill=\"#4caf50\"/><path d=\"M138 122l9 9 17-19\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><rect x=\"50\" y=\"338\" width=\"200\" height=\"14\" rx=\"7\" fill=\"#e6e8ec\"/><rect class=\"grow\" style=\"--d:1.4s\" x=\"50\" y=\"338\" width=\"150\" height=\"14\" rx=\"7\" fill=\"#111418\"/><g fill=\"#c9ccd1\"><rect x=\"50\" y=\"366\" width=\"26\" height=\"8\" rx=\"4\"/><rect x=\"84\" y=\"366\" width=\"26\" height=\"8\" rx=\"4\"/><rect x=\"118\" y=\"366\" width=\"26\" height=\"8\" rx=\"4\"/></g>" }, { "name": "Transfer", "svg": "<g><rect x=\"16\" y=\"120\" width=\"84\" height=\"108\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\"/><rect x=\"30\" y=\"136\" width=\"56\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><circle cx=\"70.32\" cy=\"171.6\" r=\"5.2\" fill=\"#d7a24a\"/><path d=\"M30 208L50.16 182L61.36 194.48L71.44 185.12L86 208Z\" fill=\"#aeb3bb\"/></g><g><rect x=\"200\" y=\"120\" width=\"84\" height=\"108\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\"/><rect x=\"214\" y=\"136\" width=\"56\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect x=\"214\" y=\"156\" width=\"56\" height=\"52\" rx=\"8\" fill=\"#e6e8ec\"/></g><path class=\"flow\" d=\"M104 174H196\" stroke=\"#111418\" stroke-width=\"3\" stroke-dasharray=\"3 9\" stroke-linecap=\"round\" fill=\"none\"/><g class=\"fly\" style=\"--d:0s\"><rect x=\"112\" y=\"154\" width=\"34\" height=\"40\" rx=\"7\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"134.28\" cy=\"166\" r=\"2\" fill=\"#d7a24a\"/><path d=\"M117 180L125.64 170L130.44 174.8L134.76 171.2L141 180Z\" fill=\"#aeb3bb\"/><rect x=\"117\" y=\"184\" width=\"24\" height=\"4\" rx=\"2\" fill=\"#c9ccd1\"/></g><g class=\"fly\" style=\"--d:1.1s\"><rect x=\"112\" y=\"154\" width=\"34\" height=\"40\" rx=\"7\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"129\" cy=\"171\" r=\"7\" fill=\"#111418\"/><path d=\"M127 167l6 4-6 4z\" fill=\"#fff\"/></g><g class=\"pop\" style=\"--d:2.6s\"><circle cx=\"242\" cy=\"236\" r=\"15\" fill=\"#4caf50\"/><path d=\"M235 236l5 5 9-10\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><rect x=\"30\" y=\"286\" width=\"240\" height=\"14\" rx=\"7\" fill=\"#e6e8ec\"/><rect class=\"grow\" style=\"--d:.3s;--t:3.6s\" x=\"30\" y=\"286\" width=\"240\" height=\"14\" rx=\"7\" fill=\"#111418\"/><g class=\"pop\" style=\"--d:2.2s\"><rect x=\"30\" y=\"322\" width=\"150\" height=\"38\" rx=\"19\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><rect x=\"48\" y=\"337\" width=\"86\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><circle cx=\"154\" cy=\"341\" r=\"8\" fill=\"#111418\"/><rect x=\"206\" y=\"316\" width=\"52\" height=\"52\" rx=\"10\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><g fill=\"#111418\"><rect x=\"215\" y=\"325\" width=\"12\" height=\"12\" rx=\"2\"/><rect x=\"237\" y=\"325\" width=\"12\" height=\"12\" rx=\"2\"/><rect x=\"215\" y=\"347\" width=\"12\" height=\"12\" rx=\"2\"/><rect x=\"238\" y=\"348\" width=\"5\" height=\"5\"/><rect x=\"245\" y=\"355\" width=\"5\" height=\"5\"/><rect x=\"232\" y=\"357\" width=\"5\" height=\"3\"/></g></g>" }, { "name": "AI", "svg": "<rect x=\"46\" y=\"64\" width=\"208\" height=\"152\" rx=\"16\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\"/><circle cx=\"188.72\" cy=\"116\" r=\"12\" fill=\"#d7a24a\"/><path d=\"M62 200L125.36 140L160.56 168.8L192.24 147.2L238 200Z\" fill=\"#aeb3bb\"/><rect class=\"scan\" x=\"52\" y=\"64\" width=\"196\" height=\"4\" rx=\"2\" fill=\"#d7a24a\"/><path class=\"twinkle\" style=\"--d:0s;transform-origin:262px 70px\" fill=\"#d7a24a\" d=\"M262 55Q262 70 277 70Q262 70 262 85Q262 70 247 70Q262 70 262 55Z\"/><path class=\"twinkle\" style=\"--d:0.7s;transform-origin:40px 204px\" fill=\"#d7a24a\" d=\"M40 193Q40 204 51 204Q40 204 40 215Q40 204 29 204Q40 204 40 193Z\"/><path class=\"twinkle\" style=\"--d:1.3s;transform-origin:268px 226px\" fill=\"#d7a24a\" d=\"M268 218Q268 226 276 226Q268 226 268 234Q268 226 260 226Q268 226 268 218Z\"/><g><rect class=\"pop\" style=\"--d:1s\" x=\"46\" y=\"240\" width=\"62\" height=\"24\" rx=\"12\" fill=\"#111418\"/><rect class=\"pop\" style=\"--d:1.3s\" x=\"116\" y=\"240\" width=\"84\" height=\"24\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\"/><rect class=\"pop\" style=\"--d:1.6s\" x=\"208\" y=\"240\" width=\"46\" height=\"24\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\"/></g><g class=\"pop\" style=\"--d:1s\"><circle cx=\"60\" cy=\"252\" r=\"3.5\" fill=\"#fff\"/><rect x=\"68\" y=\"249\" width=\"28\" height=\"6\" rx=\"3\" fill=\"#fff\"/></g><g fill=\"#c9ccd1\"><rect class=\"grow\" style=\"--d:1.9s\" x=\"46\" y=\"288\" width=\"208\" height=\"9\" rx=\"4.5\"/><rect class=\"grow\" style=\"--d:2.3s\" x=\"46\" y=\"308\" width=\"150\" height=\"9\" rx=\"4.5\"/><rect class=\"grow\" style=\"--d:2.7s\" x=\"46\" y=\"328\" width=\"176\" height=\"9\" rx=\"4.5\"/></g><g class=\"pop\" style=\"--d:3s\"><circle cx=\"262\" cy=\"350\" r=\"15\" fill=\"#4caf50\"/><path d=\"M255 350l5 5 9-10\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g>" }, { "name": "Gallery", "svg": "<g class=\"pop\" style=\"--d:0s\"><rect x=\"22\" y=\"54\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"73.19999999999999\" cy=\"80.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M30 120L51.599999999999994 92L63.6 105.44L74.4 95.36L90 120Z\" fill=\"#aeb3bb\"/></g><g class=\"pop\" style=\"--d:0.22s\"><rect x=\"107\" y=\"54\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"158.2\" cy=\"80.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M115 120L136.6 92L148.6 105.44L159.4 95.36L175 120Z\" fill=\"#aeb3bb\"/></g><g class=\"pop\" style=\"--d:0.44s\"><rect x=\"192\" y=\"54\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"243.2\" cy=\"80.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M200 120L221.6 92L233.6 105.44L244.4 95.36L260 120Z\" fill=\"#aeb3bb\"/></g><g class=\"pop\" style=\"--d:0.66s\"><rect x=\"22\" y=\"139\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"73.19999999999999\" cy=\"165.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M30 205L51.599999999999994 177L63.6 190.44L74.4 180.36L90 205Z\" fill=\"#aeb3bb\"/></g><g class=\"pop\" style=\"--d:0.88s\"><rect x=\"107\" y=\"139\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"158.2\" cy=\"165.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M115 205L136.6 177L148.6 190.44L159.4 180.36L175 205Z\" fill=\"#aeb3bb\"/></g><g class=\"pop\" style=\"--d:1.1s\"><rect x=\"192\" y=\"139\" width=\"76\" height=\"76\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"243.2\" cy=\"165.8\" r=\"5.6000000000000005\" fill=\"#d7a24a\"/><path d=\"M200 205L221.6 177L233.6 190.44L244.4 180.36L260 205Z\" fill=\"#aeb3bb\"/></g><g class=\"bub\" style=\"--d:1.6s\"><circle cx=\"177\" cy=\"58\" r=\"15\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><path d=\"M177 66c-9-6-10-12-6-15 3-2 6-1 6 2 0-3 3-4 6-2 4 3 3 9-6 15z\" fill=\"#e0525a\"/></g><g class=\"pop\" style=\"--d:2s\"><circle cx=\"38\" cy=\"70\" r=\"13\" fill=\"#111418\"/><path d=\"M38 62l2.5 5 5.5.7-4 3.8 1 5.5-5-2.7-5 2.7 1-5.5-4-3.8 5.5-.7z\" fill=\"#f2cf84\"/></g><g class=\"pop\" style=\"--d:2.2s\"><circle cx=\"48\" cy=\"248\" r=\"20\" fill=\"#e6e8ec\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"48\" cy=\"243\" r=\"7\" fill=\"#111418\"/><path d=\"M35 260a13 11 0 0 1 26 0z\" fill=\"#111418\"/><rect x=\"78\" y=\"236\" width=\"86\" height=\"9\" rx=\"4.5\" fill=\"#c9ccd1\"/><rect x=\"78\" y=\"252\" width=\"56\" height=\"9\" rx=\"4.5\" fill=\"#e6e8ec\"/><rect x=\"190\" y=\"234\" width=\"84\" height=\"30\" rx=\"15\" fill=\"#111418\"/><path d=\"M212 249l2.8 5.6 6.2.9-4.5 4.4 1 6.1-5.5-2.9-5.5 2.9 1-6.1-4.5-4.4 6.2-.9z\" transform=\"translate(-10 -9) scale(1)\" fill=\"#f2cf84\"/><rect x=\"226\" y=\"245\" width=\"36\" height=\"8\" rx=\"4\" fill=\"#fff\"/></g><g fill=\"#111418\"><rect class=\"rise\" style=\"--d:2.4s\" x=\"30\" y=\"344\" width=\"28\" height=\"22\" rx=\"5\"/><rect class=\"rise\" style=\"--d:2.55s\" x=\"68\" y=\"326\" width=\"28\" height=\"40\" rx=\"5\"/><rect class=\"rise\" style=\"--d:2.7s\" x=\"106\" y=\"334\" width=\"28\" height=\"32\" rx=\"5\"/><rect class=\"rise\" style=\"--d:2.85s\" x=\"144\" y=\"310\" width=\"28\" height=\"56\" rx=\"5\"/><rect class=\"rise\" style=\"--d:3s\" x=\"182\" y=\"298\" width=\"28\" height=\"68\" rx=\"5\"/><rect class=\"rise\" style=\"--d:3.15s\" x=\"220\" y=\"284\" width=\"28\" height=\"82\" rx=\"5\"/></g>" }, { "name": "Hosting", "svg": "<g class=\"float\"><rect x=\"30\" y=\"50\" width=\"240\" height=\"148\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\"/><path d=\"M30 78h240\" stroke=\"#111418\" stroke-width=\"3\"/><circle cx=\"46\" cy=\"64\" r=\"4.5\" fill=\"#e0525a\"/><circle cx=\"60\" cy=\"64\" r=\"4.5\" fill=\"#f2b84b\"/><circle cx=\"74\" cy=\"64\" r=\"4.5\" fill=\"#4caf50\"/><rect x=\"96\" y=\"57\" width=\"120\" height=\"14\" rx=\"7\" fill=\"#e6e8ec\"/><rect class=\"grow\" style=\"--d:.4s\" x=\"48\" y=\"94\" width=\"110\" height=\"14\" rx=\"7\" fill=\"#111418\"/><rect class=\"grow\" style=\"--d:.7s\" x=\"48\" y=\"116\" width=\"86\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect class=\"grow\" style=\"--d:.9s\" x=\"48\" y=\"132\" width=\"98\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect class=\"pop\" style=\"--d:1.2s\" x=\"48\" y=\"152\" width=\"52\" height=\"24\" rx=\"12\" fill=\"#111418\"/><g class=\"pop\" style=\"--d:.6s\"><circle cx=\"216\" cy=\"138\" r=\"34\" fill=\"#e6e8ec\" stroke=\"#111418\" stroke-width=\"2.5\"/><ellipse cx=\"216\" cy=\"138\" rx=\"14\" ry=\"34\" fill=\"none\" stroke=\"#111418\" stroke-width=\"2\"/><path d=\"M182 138h68M190 120h52M190 156h52\" stroke=\"#111418\" stroke-width=\"2\" fill=\"none\"/></g></g><path class=\"flow\" d=\"M150 222V268\" stroke=\"#111418\" stroke-width=\"3\" stroke-dasharray=\"3 9\" stroke-linecap=\"round\" fill=\"none\"/><circle class=\"pulse\" style=\"--d:0s\" cx=\"150\" cy=\"262\" r=\"6\" fill=\"#d7a24a\"/><circle class=\"pulse\" style=\"--d:.9s\" cx=\"150\" cy=\"262\" r=\"6\" fill=\"#d7a24a\"/><g class=\"pop\" style=\"--d:0.4s\"><rect x=\"70\" y=\"276\" width=\"160\" height=\"30\" rx=\"9\" fill=\"#111418\"/><rect x=\"82\" y=\"287\" width=\"70\" height=\"8\" rx=\"4\" fill=\"#3c4250\"/><circle class=\"led\" style=\"--d:0s\" cx=\"208\" cy=\"291\" r=\"5\" fill=\"#4caf50\"/><circle cx=\"192\" cy=\"291\" r=\"3.5\" fill=\"#6b7280\"/></g><g class=\"pop\" style=\"--d:0.7s\"><rect x=\"70\" y=\"314\" width=\"160\" height=\"30\" rx=\"9\" fill=\"#111418\"/><rect x=\"82\" y=\"325\" width=\"70\" height=\"8\" rx=\"4\" fill=\"#3c4250\"/><circle class=\"led\" style=\"--d:0.35s\" cx=\"208\" cy=\"329\" r=\"5\" fill=\"#4caf50\"/><circle cx=\"192\" cy=\"329\" r=\"3.5\" fill=\"#6b7280\"/></g><g class=\"pop\" style=\"--d:1s\"><rect x=\"70\" y=\"352\" width=\"160\" height=\"30\" rx=\"9\" fill=\"#111418\"/><rect x=\"82\" y=\"363\" width=\"70\" height=\"8\" rx=\"4\" fill=\"#3c4250\"/><circle class=\"led\" style=\"--d:0.7s\" cx=\"208\" cy=\"367\" r=\"5\" fill=\"#4caf50\"/><circle cx=\"192\" cy=\"367\" r=\"3.5\" fill=\"#6b7280\"/></g>" }, { "name": "Codespace", "svg": "<g class=\"float\"><rect x=\"14\" y=\"54\" width=\"272\" height=\"226\" rx=\"14\" fill=\"#15181d\"/><circle cx=\"32\" cy=\"72\" r=\"4.5\" fill=\"#e0525a\"/><circle cx=\"46\" cy=\"72\" r=\"4.5\" fill=\"#f2b84b\"/><circle cx=\"60\" cy=\"72\" r=\"4.5\" fill=\"#4caf50\"/><path d=\"M14 88h272\" stroke=\"#2a2f38\" stroke-width=\"2\"/><g fill=\"#3a404b\"><rect x=\"28\" y=\"104\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"28\" y=\"124\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"28\" y=\"144\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"28\" y=\"164\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"28\" y=\"184\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"28\" y=\"204\" width=\"8\" height=\"6\" rx=\"2\"/></g><rect class=\"grow\" style=\"--d:.2s\" x=\"48\" y=\"103\" width=\"70\" height=\"8\" rx=\"4\" fill=\"#7aa2f7\"/><rect class=\"grow\" style=\"--d:.5s\" x=\"62\" y=\"123\" width=\"96\" height=\"8\" rx=\"4\" fill=\"#9ece6a\"/><rect class=\"grow\" style=\"--d:.8s\" x=\"62\" y=\"143\" width=\"64\" height=\"8\" rx=\"4\" fill=\"#e0af68\"/><rect class=\"grow\" style=\"--d:1.1s\" x=\"76\" y=\"163\" width=\"104\" height=\"8\" rx=\"4\" fill=\"#bb9af7\"/><rect class=\"grow\" style=\"--d:1.4s\" x=\"62\" y=\"183\" width=\"52\" height=\"8\" rx=\"4\" fill=\"#9ece6a\"/><rect class=\"grow\" style=\"--d:1.7s\" x=\"48\" y=\"203\" width=\"40\" height=\"8\" rx=\"4\" fill=\"#7aa2f7\"/><rect class=\"caret\" x=\"92\" y=\"201\" width=\"3\" height=\"12\" fill=\"#fff\"/></g><g class=\"pop\" style=\"--d:2.1s\"><rect x=\"150\" y=\"176\" width=\"124\" height=\"124\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\"/><rect x=\"150\" y=\"176\" width=\"124\" height=\"22\" rx=\"12\" fill=\"#e6e8ec\"/><rect x=\"164\" y=\"184\" width=\"60\" height=\"7\" rx=\"3.5\" fill=\"#c9ccd1\"/><rect x=\"164\" y=\"210\" width=\"96\" height=\"40\" rx=\"8\" fill=\"#111418\"/><circle cx=\"232.24\" cy=\"222.8\" r=\"3.6\" fill=\"#d7a24a\"/><path d=\"M166 248L199.12 230L217.52 238.64L234.07999999999998 232.16L258 248Z\" fill=\"#3c4250\"/><rect x=\"164\" y=\"260\" width=\"70\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect x=\"164\" y=\"276\" width=\"46\" height=\"12\" rx=\"6\" fill=\"#4caf50\"/></g><g class=\"pop\" style=\"--d:2.7s\"><rect x=\"24\" y=\"316\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><circle cx=\"46\" cy=\"338\" r=\"9\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:2.9000000000000004s\"><rect x=\"80\" y=\"316\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><rect x=\"93\" y=\"329\" width=\"18\" height=\"18\" rx=\"4\" fill=\"#d7a24a\"/></g><g class=\"pop\" style=\"--d:3.1s\"><rect x=\"136\" y=\"316\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><path d=\"M149 347l9-18 9 18z\" fill=\"#4caf50\"/></g><g class=\"pop\" style=\"--d:3.3000000000000003s\"><rect x=\"192\" y=\"316\" width=\"44\" height=\"44\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\"/><path d=\"M205 338h18M214 329v18\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linecap=\"round\"/></g>" }];
  var ROW_ICON = { cloud: 'cloud', transfer: 'transfer', ai: 'sparkle', gallery: 'image', hosting: 'cloud', codespace: 'code', team: 'lock', rank: 'rank' };
  var ICONS = {
    transfer: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    rank: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 17v4"/><path d="M17 19h4"/>',
    code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.check) + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shownToday() { try { return localStorage.getItem(CONFIG.storageKey) === today(); } catch (e) { return false; } }
  function markShown() { try { localStorage.setItem(CONFIG.storageKey, today()); } catch (e) { /* private mode: may show again, harmless */ } }
  function money(n) { return Number(n).toFixed(2); }
  function getStatus() {
    return Promise.race([
      fetch(CONFIG.statusUrl, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, CONFIG.statusTimeoutMs); })
    ]);
  }

  var CSS = `.ptn-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;
  background:rgba(16,22,34,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.ptn-overlay *,.ptn-overlay *::before,.ptn-overlay *::after{box-sizing:border-box;}
.ptn-overlay.ptn-in{opacity:1;}
.ptn-card{position:relative;display:grid;grid-template-columns:330px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:960px;max-height:min(92vh,720px);
  background:#fff;color:#181818;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.4);
  transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.ptn-overlay.ptn-in .ptn-card{transform:none;opacity:1;}

.ptn-close{position:absolute;top:14px;right:14px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#f5f5f5;color:#5f5f5f;
  display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;-webkit-tap-highlight-color:transparent;}
.ptn-close:hover{background:#ececec;color:#181818;}
.ptn-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}


.ptn-body{position:relative;min-height:0;padding:36px 30px 24px 40px;overflow-y:scroll;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}
.ptn-body::-webkit-scrollbar{width:10px;}
.ptn-body::-webkit-scrollbar-track{background:#f5f5f5;border-radius:99px;margin:4px 0;}
.ptn-body::-webkit-scrollbar-thumb{background:#c0c0c0;border-radius:99px;border:2px solid #f5f5f5;}
@-moz-document url-prefix(){.ptn-body{scrollbar-width:thin;scrollbar-color:#c0c0c0 #f5f5f5;}}
.ptn-eyebrow{display:inline-flex;align-items:center;gap:7px;margin:0 0 12px;padding:5px 11px 5px 9px;border-radius:999px;background:#fdf0dc;color:#8a5a10;font-size:12.5px;font-weight:700;}
.ptn-eyebrow svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.ptn-title{margin:0 40px 10px 0;font-size:28px;line-height:1.18;font-weight:800;letter-spacing:-.025em;color:#161616;outline:none;}
.ptn-lede{margin:0 0 18px;font-size:14.5px;line-height:1.65;color:#555555;max-width:62ch;}
.ptn-lede strong{color:#181818;font-weight:700;}

.ptn-pbox{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:16px 18px;margin-bottom:12px;border-radius:16px;background:#f9f9f9;border:1px solid #ebebeb;}
.ptn-pbox-page{justify-content:flex-start;gap:14px;margin-bottom:22px;}
.ptn-from{margin:0 0 3px;font-size:12px;font-weight:600;color:#757575;}
.ptn-price{display:flex;align-items:baseline;gap:4px;font-variant-numeric:tabular-nums;}
.ptn-cur{font-size:14px;font-weight:800;color:#555555;}
.ptn-amt{font-size:36px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#161616;}
.ptn-per{font-size:13px;font-weight:600;color:#757575;}
.ptn-sub{margin:7px 0 0;font-size:12px;line-height:1.5;color:#757575;max-width:32ch;}
.ptn-pagetxt{margin:0;font-size:13.5px;line-height:1.55;color:#555555;}
.ptn-swap{transition:opacity .15s ease;}
.ptn-swap.ptn-fade{opacity:0;}
.ptn-seg{flex:none;display:inline-flex;padding:3px;border-radius:999px;background:#efefef;}
.ptn-seg button{display:flex;align-items:center;gap:6px;border:0;background:transparent;border-radius:999px;padding:8px 14px;cursor:pointer;
  font:700 12.5px/1 "Manrope",system-ui,sans-serif;color:#5f5f5f;transition:background .15s ease,color .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.ptn-seg button[aria-checked="true"]{background:#fff;color:#161616;box-shadow:0 1px 2px rgba(18,28,50,.14),0 0 0 1px rgba(18,28,50,.05);}
.ptn-save{font-size:10.5px;font-weight:800;color:#585858;background:#def3e6;padding:2px 6px;border-radius:999px;}

.ptn-ctl{display:flex;flex-direction:column;align-items:flex-end;gap:8px;}
.ptn-ctl .ptn-seg[hidden]{display:none;}
.ptn-offer{margin:-2px 0 16px;font-size:12.5px;line-height:1.55;color:#5f5f5f;}
.ptn-offer a{color:#141414;text-decoration:underline;text-underline-offset:2px;}
.ptn-bd{display:flex;align-items:center;gap:10px;margin:0 0 22px;font-size:12.5px;line-height:1.55;color:#5f5f5f;}
.ptn-bd p{margin:0;}
.ptn-bd.ptn-bd-on{padding:11px 14px;border-radius:12px;background:#f1f7f3;border:1px solid #d9eadf;color:#14402b;font-weight:600;}

.ptn-label{margin:0 0 12px;font-size:13px;font-weight:700;color:#181818;}
.ptn-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px 24px;margin:0 0 24px;padding:0;list-style:none;}
.ptn-grid li{display:flex;gap:11px;align-items:flex-start;}
.ptn-fi{flex:none;width:32px;height:32px;border-radius:9px;background:#f4f4f4;color:#141414;display:grid;place-items:center;}
.ptn-fi svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;}
.ptn-grid b{display:block;font-size:13.5px;font-weight:700;line-height:1.3;color:#181818;}
.ptn-grid .ptn-d{display:block;margin-top:2px;font-size:12.5px;line-height:1.5;color:#676767;}

.ptn-actions{display:flex;align-items:center;gap:10px;}
.ptn-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;text-decoration:none;
  font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent;}
.ptn-btn-primary{flex:1;background:#141414;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(17,20,24,.7);}
.ptn-btn-primary:hover{background:#464646;transform:translateY(-1px);}
.ptn-btn-ghost{background:transparent;color:#5f5f5f;padding:13px 16px;}
.ptn-btn-ghost:hover{background:#f5f5f5;color:#181818;}

.ptn-fine{margin:16px 0 0;padding-top:14px;border-top:1px solid #f1f1f1;font-size:11.5px;line-height:1.65;color:#838383;}
.ptn-fine p{margin:0 0 5px;}
.ptn-fine p:last-child{margin:0;}
.ptn-fine a{color:#141414;text-decoration:underline;text-underline-offset:2px;}
.ptn-fine a:hover{color:#3c3c3c;}
.ptn-overlay :focus-visible{outline:2px solid #141414;outline-offset:2px;}
body.ptn-lock{overflow:hidden;}


@media (max-width:860px){
  .ptn-card{grid-template-columns:1fr;grid-template-rows:auto;max-width:560px;overflow-y:auto;overscroll-behavior:contain;}
  .ptn-visual{padding:18px 20px 16px;}
  .ptn-stage{padding:14px 0 2px;}
  .ptn-fb,.ptn-fc,.ptn-vcap{display:none;}
  .ptn-fa{margin-right:0;}
  .ptn-body{padding:24px 22px calc(22px + env(safe-area-inset-bottom));overflow:visible;}
  .ptn-title{font-size:25px;margin-right:0;}
  .ptn-grid{grid-template-columns:1fr;}
  .ptn-pbox{flex-direction:column;align-items:stretch;gap:14px;}
  .ptn-pbox-page{flex-direction:row;align-items:flex-start;}
  .ptn-seg{align-self:flex-start;}
  .ptn-ctl{align-items:flex-start;}
}
@media (max-width:560px){
  .ptn-overlay{align-items:flex-end;padding:0;}
  .ptn-card{max-width:none;max-height:92vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .ptn-actions{flex-direction:column-reverse;align-items:stretch;}
  .ptn-btn-ghost{padding:11px 16px;}
}
@media (prefers-reduced-motion:reduce){
  .ptn-overlay,.ptn-card,.ptn-fcard,.ptn-g1,.ptn-swap{transition:none !important;}
  .ptn-overlay .ptn-g1{stroke-dashoffset:calc(var(--c,150.8) * (100 - var(--p,100)) / 100);}
  .ptn-overlay .ptn-fcard{opacity:1;transform:none;}
}
.ptn-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:22px 20px 18px;background:radial-gradient(120% 80% at 15% 0%,#fff 0%,#f2f3f5 45%,#e2e4e9 100%);border-right:1px solid #eaeaea;}
.ptn-logo{position:relative;z-index:2;display:block;height:24px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.12);}
.ptn-stage{position:relative;flex:1;min-height:340px;margin:8px 0 6px;}
.ptn-sc{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .6s ease;overflow:visible;filter:drop-shadow(0 14px 22px rgba(30,40,60,.14));}
.ptn-sc.on{opacity:1;}
.ptn-sc *{transform-box:fill-box;transform-origin:center;}
.ptn-dots{position:relative;z-index:2;display:flex;gap:7px;justify-content:center;}
.ptn-dots button{width:7px;height:7px;padding:0;border:0;border-radius:99px;background:#c3c6cc;cursor:pointer;transition:width .3s ease,background .3s ease;}
.ptn-dots button.on{width:22px;background:#111418;}

.ptn-sc.on .pop{animation:ptn-pop .6s cubic-bezier(.2,.9,.3,1.3) var(--d,0s) both;}
.ptn-sc.on .grow{transform-origin:left center;animation:ptn-grow var(--t,.7s) cubic-bezier(.2,.8,.2,1) var(--d,0s) both;}
.ptn-sc.on .rise{transform-origin:center bottom;animation:ptn-rise .7s cubic-bezier(.2,.8,.2,1) var(--d,0s) both;}
.ptn-sc .up{opacity:0;}
.ptn-sc.on .up{animation:ptn-up 2.6s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .float{animation:ptn-float 3.4s ease-in-out infinite;}
.ptn-sc.on .fly{animation:ptn-fly 2.2s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .flow{animation:ptn-flow 1s linear infinite;}
.ptn-sc.on .scan{animation:ptn-scan 2.2s ease-in-out infinite alternate;}
.ptn-sc.on .twinkle{animation:ptn-twinkle 1.8s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .bub{animation:ptn-bub 2.4s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .pulse{animation:ptn-pulse 1.8s ease-in var(--d,0s) infinite;}
.ptn-sc.on .led{animation:ptn-led 1.2s steps(2,jump-none) var(--d,0s) infinite;}
.ptn-sc.on .caret{animation:ptn-led .9s steps(2,jump-none) infinite;}
.ptn-sc .fly,.ptn-sc .pulse{opacity:0;}
@keyframes ptn-pop{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:none}}
@keyframes ptn-grow{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes ptn-rise{0%{transform:scaleY(0)}100%{transform:scaleY(1)}}
@keyframes ptn-up{0%{opacity:0;transform:translateY(34px)}18%{opacity:1}70%{opacity:1;transform:translateY(-62px)}100%{opacity:0;transform:translateY(-92px)}}
@keyframes ptn-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes ptn-fly{0%{opacity:0;transform:translateX(-4px) scale(.7)}15%{opacity:1;transform:scale(1)}80%{opacity:1;transform:translateX(74px) scale(.8)}100%{opacity:0;transform:translateX(80px) scale(.5)}}
@keyframes ptn-flow{to{stroke-dashoffset:-12}}
@keyframes ptn-scan{from{transform:translateY(0)}to{transform:translateY(144px)}}
@keyframes ptn-twinkle{0%,100%{transform:scale(.4) rotate(0);opacity:.3}50%{transform:scale(1.15) rotate(25deg);opacity:1}}
@keyframes ptn-bub{0%{opacity:0;transform:translateY(14px) scale(.6)}30%{opacity:1;transform:none}80%{opacity:1;transform:translateY(-10px)}100%{opacity:0;transform:translateY(-18px)}}
@keyframes ptn-pulse{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-40px)}}
@keyframes ptn-led{0%{opacity:1}100%{opacity:.15}}
.ptn-fine{margin-top:0;}
@media (max-width:860px){.ptn-actions{position:static;margin:0;padding:0;background:none;}}
.ptn-eyebrow{background:#def3e6;color:#14402b;}
.ptn-label{display:flex;align-items:baseline;justify-content:space-between;gap:12px;}
.ptn-cmp{font-size:12.5px;font-weight:700;color:#141414;text-decoration:underline;text-underline-offset:3px;white-space:nowrap;}
.ptn-actions{position:sticky;bottom:-24px;z-index:3;margin:0 -30px -24px -40px;padding:16px 30px 14px 40px;background:linear-gradient(rgba(255,255,255,0),#fff 22%);}
.ptn-actions .ptn-btn-ghost{border:1px solid #e1e1e1;color:#3c3c3c;}
@media (max-width:860px){.ptn-stage{min-height:230px;max-height:260px;}.ptn-visual{padding:16px 18px 12px;}.ptn-logo{display:none;}}
@media (prefers-reduced-motion:reduce){.ptn-sc .up,.ptn-sc .fly,.ptn-sc .pulse{opacity:0;}.ptn-sc{transition:none;}}
`;

  /* ---- plans (USD only, from the server) ---- */
  var PL = null, SEL = { plan: '', iv: 'monthly' };
  function plansOk() { return !!(PL && PL.plans && PL.order && PL.order.length); }
  function hasIv(k, iv) { var u = PL.plans[k].usd; return !!u && u[iv] != null; }
  function priceHtml() {
    var u = PL.plans[SEL.plan].usd, iv = u[SEL.iv] != null ? SEL.iv : (u.monthly != null ? 'monthly' : 'yearly');
    return '<span class="ptn-cur">US$</span><span class="ptn-amt">' + money(u[iv]) + '</span><span class="ptn-per">/' + (iv === 'yearly' ? 'year' : 'month') + '</span>';
  }
  function planSub() {
    var p = PL.plans[SEL.plan], u = p.usd, tail = ' Plus tax where applicable.';
    var trial = p.trialDays > 0 ? p.trialDays + '-day free trial, then ' : '';
    if (SEL.iv === 'yearly' && hasIv(SEL.plan, 'yearly')) {
      var save = u.monthly != null ? u.monthly * 12 - u.yearly : 0;
      return trial + 'About US$' + money(u.yearly / 12) + ' a month' + (save > 0 ? ', saving US$' + money(save) + ' a year' : '') + '.' + tail;
    }
    return (trial ? trial + 'billed monthly.' : 'Billed monthly.') + tail;
  }
  function savePct() { var u = PL.plans[SEL.plan].usd; return (u.monthly != null && u.yearly != null) ? Math.round((u.monthly * 12 - u.yearly) / (u.monthly * 12) * 100) : 0; }
  function rowsHtml() {
    return (PL.plans[SEL.plan].rows || []).slice(0, CONFIG.maxRows).map(function (r) {
      return '<li><span class="ptn-fi">' + svg(ROW_ICON[r[0]]) + '</span><div><b>' + esc(r[1]) + '</b><span class="ptn-d">' + esc(r[2]) + '</span></div></li>';
    }).join('');
  }
  function planBox() {
    var ks = PL.order, two = hasIv(SEL.plan, 'monthly') && hasIv(SEL.plan, 'yearly');
    return '<div class="ptn-pbox"><div>' +
      '<p class="ptn-from"><span id="ptnPlanName">' + esc(PL.plans[SEL.plan].label) + '</span> starts from</p>' +
      '<div class="ptn-price ptn-swap" id="ptnPrice">' + priceHtml() + '</div>' +
      '<p class="ptn-sub ptn-swap" id="ptnSub">' + planSub() + '</p></div>' +
      '<div class="ptn-ctl">' +
      (ks.length > 1 ? '<div class="ptn-seg" role="radiogroup" aria-label="Plan">' + ks.map(function (k) {
        return '<button type="button" role="radio" aria-checked="' + (k === SEL.plan) + '" data-pl="' + esc(k) + '">' + esc(PL.plans[k].label) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="ptn-seg" id="ptnIv" role="radiogroup" aria-label="Billing period"' + (two ? '' : ' hidden') + '>' +
      '<button type="button" role="radio" aria-checked="' + (SEL.iv === 'monthly') + '" data-iv="monthly">Monthly</button>' +
      '<button type="button" role="radio" aria-checked="' + (SEL.iv === 'yearly') + '" data-iv="yearly">Yearly' + (savePct() > 0 ? '<span class="ptn-save">Save ' + savePct() + '%</span>' : '') + '</button>' +
      '</div></div></div>';
  }
  function offerLine() {
    var o = PL.offers && PL.offers[0];
    if (!o || !o.usd) return '';
    var m = o.usd.monthly != null ? o.usd.monthly : o.usd.yearly;
    if (m == null) return '';
    return '<p class="ptn-offer"><b>' + esc(o.label) + '</b> from US$' + money(m) + (o.usd.monthly != null ? '/month' : '/year') + '. ' + esc(o.tagline) + '</p>';
  }

  var isOpen = false;
  function show(P) {
    if (isOpen) return;
    isOpen = true;
    PL = P && P.plans && P.order && P.order.length ? P : null;
    SEL = { plan: PL ? (PL.plans.pro ? 'pro' : PL.order[0]) : '', iv: 'monthly' };
    if (!document.getElementById('ptn-styles')) { var st = document.createElement('style'); st.id = 'ptn-styles'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css'; document.head.appendChild(l);
    }
    var plansHref = CONFIG.plansUrl;
    var visual = '<aside class="ptn-visual" aria-hidden="true"><img class="ptn-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<div class="ptn-stage">' + SCENES.map(function (s, i) { return '<svg class="ptn-sc" data-i="' + i + '" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet">' + s.svg + '</svg>'; }).join('') + '</div>' +
      '<div class="ptn-dots">' + SCENES.map(function (s, i) { return '<button type="button" tabindex="-1" data-i="' + i + '" aria-label="' + esc(s.name) + '"></button>'; }).join('') + '</div></aside>';
    var body =
      '<div class="ptn-body">' +
      '<p class="ptn-eyebrow">' + svg('check') + 'Free forever \u00b7 Open source</p>' +
      '<h2 class="ptn-title" id="ptnT">This tool is free forever</h2>' +
      '<p class="ptn-lede" id="ptnL">Every tool in PhotoZone Tools is open source and runs in your browser. No account and no payment, ever. Membership is optional and is for PhotoZone Cloud, Transfer, AI and hosting, not for this tool.</p>' +
      (PL ? planBox() + offerLine() + '<p class="ptn-label"><span id="ptnLabel">What ' + esc(PL.plans[SEL.plan].label) + ' includes</span><a class="ptn-cmp" href="' + plansHref + '">Compare all plans</a></p><ul class="ptn-grid" id="ptnRows">' + rowsHtml() + '</ul>'
        : '<p class="ptn-lede"><a class="ptn-cmp" href="' + plansHref + '">See membership plans</a></p>') +
      '<div class="ptn-actions"><button type="button" class="ptn-btn ptn-btn-primary" id="ptnGo">Continue to the tool</button><button type="button" class="ptn-btn ptn-btn-ghost" id="ptnSkip">Skip</button></div>' +
      '<div class="ptn-fine"><p>Terms and conditions apply to membership plans, see our <a href="' + CONFIG.termsUrl + '" target="_blank" rel="noopener">Terms</a> and <a href="' + CONFIG.refundUrl + '" target="_blank" rel="noopener">Refund &amp; Cancellation Policy</a>.</p></div>' +
      '</div>';
    var wrap = document.createElement('div');
    wrap.innerHTML = '<div class="ptn-overlay" role="presentation"><div class="ptn-card" role="dialog" aria-modal="true" aria-labelledby="ptnT" aria-describedby="ptnL" tabindex="-1">' +
      '<button type="button" class="ptn-close" aria-label="Close and keep using the tool">' + svg('x') + '</button>' + visual + body + '</div></div>';
    var ov = wrap.firstChild, card = ov.querySelector('.ptn-card'), prev = document.activeElement, closed = false;

    // scenes: one at a time, restarting its animation each time it comes round
    var scenes = ov.querySelectorAll('.ptn-sc'), dots = ov.querySelectorAll('.ptn-dots button'), cur = -1, timer = null;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function go(i) {
      cur = (i + scenes.length) % scenes.length;
      scenes.forEach(function (s, n) { s.classList.toggle('on', n === cur); });
      dots.forEach(function (d, n) { d.classList.toggle('on', n === cur); });
      clearTimeout(timer);
      if (!still) timer = setTimeout(function () { go(cur + 1); }, CONFIG.sceneMs);
    }
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.getAttribute('data-i')); }); });

    function close(reason) {
      if (closed) return; closed = true;
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey, true);
      ov.classList.remove('ptn-in'); document.body.classList.remove('ptn-lock'); isOpen = false;
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 320);
      try { if (prev && prev.focus) prev.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      try { window.dispatchEvent(new CustomEvent('pzg:tools-nudge', { detail: { action: reason } })); } catch (e) { /* old browsers */ }
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close('dismissed'); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([tabindex="-1"])'); if (!f.length) return;
      var a = document.activeElement, first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    ov.querySelector('.ptn-close').addEventListener('click', function () { close('dismissed'); });
    ov.querySelector('#ptnGo').addEventListener('click', function () { close('continue'); });
    ov.querySelector('#ptnSkip').addEventListener('click', function () { close('dismissed'); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close('dismissed'); });
    ov.querySelectorAll('a.ptn-cmp').forEach(function (a) { a.addEventListener('click', function () { close('plans'); }); });

    if (PL) {
      var priceEl = ov.querySelector('#ptnPrice'), subEl = ov.querySelector('#ptnSub');
      var paint = function () {
        if (SEL.iv === 'yearly' && !hasIv(SEL.plan, 'yearly')) SEL.iv = 'monthly';
        priceEl.classList.add('ptn-fade'); subEl.classList.add('ptn-fade');
        setTimeout(function () { priceEl.innerHTML = priceHtml(); subEl.textContent = planSub(); priceEl.classList.remove('ptn-fade'); subEl.classList.remove('ptn-fade'); }, 150);
        ov.querySelector('#ptnPlanName').textContent = PL.plans[SEL.plan].label;
        ov.querySelector('#ptnLabel').textContent = 'What ' + PL.plans[SEL.plan].label + ' includes';
        ov.querySelector('#ptnRows').innerHTML = rowsHtml();
        var iv = ov.querySelector('#ptnIv'), two = hasIv(SEL.plan, 'monthly') && hasIv(SEL.plan, 'yearly');
        iv.hidden = !two;
        iv.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-iv') === SEL.iv ? 'true' : 'false'); });
        var sv = iv.querySelector('.ptn-save'); if (sv && two) sv.textContent = 'Save ' + savePct() + '%';
        ov.querySelectorAll('.ptn-seg button[data-pl]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-pl') === SEL.plan ? 'true' : 'false'); });
      };
      ov.querySelectorAll('.ptn-seg button').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-checked') === 'true') return;
          if (b.hasAttribute('data-pl')) SEL.plan = b.getAttribute('data-pl'); else SEL.iv = b.getAttribute('data-iv');
          paint();
        });
      });
    }

    var scrollbar = window.innerWidth - document.documentElement.clientWidth, prevPad = document.body.style.paddingRight;
    document.body.appendChild(ov); document.body.classList.add('ptn-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';
    var restore = close;
    close = function (r) { document.body.style.paddingRight = prevPad; restore(r); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('ptn-in'); go(0); try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }); });
    try { window.dispatchEvent(new CustomEvent('pzg:tools-nudge', { detail: { action: 'shown' } })); } catch (e) { /* old browsers */ }
  }

  function busyElsewhere() { return !!(window.__pzgLimitNudgeOpen || document.querySelector('.pzg-nudge-overlay, .ptn-overlay')); }

  function run() {
    var path = window.location.pathname;
    if (!CONFIG.PATH.test(path) || CONFIG.SKIP.test(path) || shownToday()) return;
    getStatus().then(function (s) {
      if (!s || s.isPro !== false) return;                    // paid members, or not sure: stay quiet
      (function attempt(n) {
        if (shownToday()) return;
        if (document.hidden || busyElsewhere()) { if (n < 10) setTimeout(function () { attempt(n + 1); }, 6000); return; }
        markShown(); show(s.plans && s.plans.plans ? s.plans : null);
      })(0);
    });
  }

  window.PZGToolsNudge = {
    show: function () { getStatus().then(function (s) { show(s && s.plans && s.plans.plans ? s.plans : null); }); },
    reset: function () { try { localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
  };
  setTimeout(run, CONFIG.delayMs);
})();
