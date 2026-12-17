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
 * HOW OFTEN     Once per calendar day per browser, counted when it is CLOSED. Until the cross, Skip or a plan button is used it stays:
 *               a refresh or another tools page shows it again straight away.
 * WHERE         Only /tools/ pages (CONFIG.PATH). Pages that load this file make support-nudge.js stay quiet.
 * CLOSING       The cross, Escape and "Skip, use the tool free" close it. A plan button or "Compare all plans" opens /membership with that plan and billing period chosen.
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
    storageKey: 'pzg_tools_nudge_v1',        // the day it was last closed
    openKey: 'pzg_tools_nudge_open',          // set while it is on screen, so a refresh shows it again at once
    delayMs: 7000,
    statusTimeoutMs: 3000,
    sceneMs: 4600,
    maxRows: 6,
    plansUrl: '/membership?utm_source=site&utm_medium=tools_nudge&utm_campaign=tools',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png'
  };

  var SCENES = [{"name":"Cloud","title":"PhotoZone Cloud","tag":"Private storage for photos, video and RAW","svg":"<g class=\"up\" style=\"--d:.2s\"><g transform=\"rotate(-8 90 210)\"><rect x=\"62\" y=\"180\" width=\"56\" height=\"66\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"67\" y=\"185\" width=\"46\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"101.03999999999999\" cy=\"198.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M67 231L82.64 206.16L93.68 219.04L101.96000000000001 210.76L113 231Z\" fill=\"#5b6270\"/></g></g><g class=\"up\" style=\"--d:.9s\"><g transform=\"rotate(5 150 210)\"><rect x=\"122\" y=\"176\" width=\"56\" height=\"66\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"127\" y=\"181\" width=\"46\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"161.04\" cy=\"194.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M127 227L142.64 202.16L153.68 215.04L161.96 206.76L173 227Z\" fill=\"#5b6270\"/><circle cx=\"144.48\" cy=\"204.92000000000002\" r=\"5.06\" fill=\"#111418\"/><path d=\"M136.2 227a8.28 13.799999999999999 0 0 1 16.56 0z\" fill=\"#111418\"/></g></g><g class=\"up\" style=\"--d:1.6s\"><g transform=\"rotate(-3 210 210)\"><rect x=\"182\" y=\"180\" width=\"56\" height=\"66\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"187\" y=\"185\" width=\"46\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"221.04\" cy=\"198.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M187 231L202.64 206.16L213.68 219.04L221.96 210.76L233 231Z\" fill=\"#5b6270\"/></g></g><g class=\"float\"><path d=\"M78 148h146a42 42 0 0 0 6-83 62 62 0 0 0-118-14 50 50 0 0 0-34 97z\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g class=\"spin\"><circle cx=\"150\" cy=\"100\" r=\"26\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M160.9 100.0L162.9 122.6\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M155.5 109.5L136.9 122.5\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M144.5 109.5L124.0 99.9\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M139.1 100.0L137.1 77.4\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M144.5 90.5L163.1 77.5\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M155.5 90.5L176.0 100.1\" stroke=\"#111418\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"150\" cy=\"100\" r=\"7.8\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></g><g class=\"pop\" style=\"--d:1.8s\"><circle cx=\"236\" cy=\"62\" r=\"17\" fill=\"#3fae5a\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M228.35 62l5.44 5.78 10.54-12.24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4.08\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><path class=\"twinkle\" style=\"--d:0.3s\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M52 58Q52 70 64 70Q52 70 52 82Q52 70 40 70Q52 70 52 58Z\"/><path class=\"twinkle\" style=\"--d:1.1s\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M268 141Q268 150 277 150Q268 150 268 159Q268 150 259 150Q268 150 268 141Z\"/><g transform=\"translate(88 244) scale(1)\"><rect x=\"36\" y=\"0\" width=\"52\" height=\"24\" rx=\"8\" fill=\"#111418\"/><rect x=\"0\" y=\"14\" width=\"124\" height=\"74\" rx=\"14\" fill=\"#111418\"/><rect x=\"14\" y=\"4\" width=\"16\" height=\"9\" rx=\"3\" fill=\"#f5b700\"/><rect x=\"94\" y=\"8\" width=\"18\" height=\"12\" rx=\"4\" fill=\"#fff\"/><rect x=\"8\" y=\"30\" width=\"18\" height=\"46\" rx=\"6\" fill=\"#2a2f38\"/><circle cx=\"66\" cy=\"52\" r=\"29\" fill=\"#2a2f38\" stroke=\"#fff\" stroke-width=\"3.5\"/><circle cx=\"66\" cy=\"52\" r=\"19\" fill=\"#111418\" stroke=\"#f5b700\" stroke-width=\"3.5\"/><circle cx=\"66\" cy=\"52\" r=\"8\" fill=\"#5b6270\"/><circle cx=\"61\" cy=\"47\" r=\"3\" fill=\"#fff\"/><circle class=\"flash\" cx=\"66\" cy=\"52\" r=\"30\" fill=\"none\" stroke=\"#fff\" stroke-width=\"4\"/></g><rect x=\"48\" y=\"334\" width=\"204\" height=\"0\" fill=\"none\"/>"},{"name":"Transfer","title":"PhotoZone Transfer","tag":"Deliver galleries to clients with a link","svg":"<g><rect x=\"14\" y=\"86\" width=\"132\" height=\"86\" rx=\"10\" fill=\"#111418\"/><rect x=\"22\" y=\"94\" width=\"116\" height=\"70\" rx=\"5\" fill=\"#fff\"/><rect x=\"27\" y=\"99\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"51.42\" cy=\"107.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M27 128L38.22 112.34L46.14 120.46000000000001L52.08 115.24000000000001L60 128Z\" fill=\"#5b6270\"/><rect x=\"64\" y=\"99\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"88.42\" cy=\"107.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M64 128L75.22 112.34L83.14 120.46000000000001L89.08 115.24000000000001L97 128Z\" fill=\"#5b6270\"/><circle cx=\"76.54\" cy=\"114.08\" r=\"3.19\" fill=\"#111418\"/><path d=\"M70.6 128a5.9399999999999995 8.7 0 0 1 11.879999999999999 0z\" fill=\"#111418\"/><rect x=\"101\" y=\"99\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"125.42\" cy=\"107.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M101 128L112.22 112.34L120.14 120.46000000000001L126.08 115.24000000000001L134 128Z\" fill=\"#5b6270\"/><rect x=\"27\" y=\"132\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"51.42\" cy=\"140.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M27 161L38.22 145.34L46.14 153.46L52.08 148.24L60 161Z\" fill=\"#5b6270\"/><rect x=\"64\" y=\"132\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"88.42\" cy=\"140.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M64 161L75.22 145.34L83.14 153.46L89.08 148.24L97 161Z\" fill=\"#5b6270\"/><rect x=\"101\" y=\"132\" width=\"33\" height=\"29\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"125.42\" cy=\"140.7\" r=\"3.48\" fill=\"#f5b700\"/><path d=\"M101 161L112.22 145.34L120.14 153.46L126.08 148.24L134 161Z\" fill=\"#5b6270\"/><path d=\"M2 172h156l-10 14H12z\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g><rect x=\"218\" y=\"60\" width=\"70\" height=\"126\" rx=\"14\" fill=\"#111418\"/><rect x=\"224\" y=\"72\" width=\"58\" height=\"102\" rx=\"7\" fill=\"#fff\"/><rect x=\"228\" y=\"78\" width=\"50\" height=\"44\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"265\" cy=\"91.2\" r=\"5.279999999999999\" fill=\"#f5b700\"/><path d=\"M228 122L245 98.24000000000001L257 110.56L266 102.64L278 122Z\" fill=\"#5b6270\"/><circle cx=\"247\" cy=\"100.88\" r=\"4.84\" fill=\"#111418\"/><path d=\"M238 122a9 13.2 0 0 1 18 0z\" fill=\"#111418\"/><rect x=\"228\" y=\"128\" width=\"34\" height=\"6\" rx=\"3\" fill=\"#c9ccd1\"/><rect x=\"228\" y=\"140\" width=\"22\" height=\"6\" rx=\"3\" fill=\"#e6e8ec\"/></g><path class=\"flow\" d=\"M150 120C170 90 196 90 214 120\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-dasharray=\"2 9\" stroke-linecap=\"round\" fill=\"none\"/><g class=\"fly\" style=\"--d:0s\"><g transform=\"rotate(-6 160 118)\"><rect x=\"146\" y=\"96\" width=\"34\" height=\"40\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"151\" y=\"101\" width=\"24\" height=\"30\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"168.76\" cy=\"110\" r=\"3.5999999999999996\" fill=\"#f5b700\"/><path d=\"M151 131L159.16 114.8L164.92 123.2L169.24 117.8L175 131Z\" fill=\"#5b6270\"/></g></g><g class=\"fly\" style=\"--d:.8s\"><g transform=\"rotate(5 160 118)\"><rect x=\"146\" y=\"96\" width=\"34\" height=\"40\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"151\" y=\"101\" width=\"24\" height=\"30\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"168.76\" cy=\"110\" r=\"3.5999999999999996\" fill=\"#f5b700\"/><path d=\"M151 131L159.16 114.8L164.92 123.2L169.24 117.8L175 131Z\" fill=\"#5b6270\"/><circle cx=\"160.12\" cy=\"116.6\" r=\"3.3\" fill=\"#111418\"/><path d=\"M155.8 131a4.32 9 0 0 1 8.64 0z\" fill=\"#111418\"/></g></g><g class=\"fly\" style=\"--d:1.6s\"><g transform=\"rotate(-2 160 118)\"><rect x=\"146\" y=\"96\" width=\"34\" height=\"40\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"151\" y=\"101\" width=\"24\" height=\"30\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"168.76\" cy=\"110\" r=\"3.5999999999999996\" fill=\"#f5b700\"/><path d=\"M151 131L159.16 114.8L164.92 123.2L169.24 117.8L175 131Z\" fill=\"#5b6270\"/></g></g><g class=\"bub\" style=\"--d:1.7s\"><path transform=\"translate(252 50) scale(1.3)\" d=\"M0 8c-14-9-15-19-8-22 5-2 8 1 8 5 0-4 3-7 8-5 7 3 6 13-8 22z\" fill=\"#e0525a\" stroke=\"#111418\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g class=\"pop\" style=\"--d:2.4s\"><circle cx=\"262\" cy=\"190\" r=\"15\" fill=\"#3fae5a\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M255.25 190l4.8 5.1000000000000005 9.3-10.799999999999999\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3.5999999999999996\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><rect x=\"30\" y=\"236\" width=\"240\" height=\"22\" rx=\"11\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect class=\"grow\" style=\"--d:.2s;--t:3.4s\" x=\"34\" y=\"240\" width=\"232\" height=\"14\" rx=\"7\" fill=\"#111418\"/><g class=\"pop\" style=\"--d:2s\"><rect x=\"30\" y=\"282\" width=\"156\" height=\"42\" rx=\"21\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"54\" cy=\"303\" r=\"9\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"72\" y=\"299\" width=\"86\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect x=\"206\" y=\"274\" width=\"64\" height=\"58\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g fill=\"#111418\"><rect x=\"216\" y=\"284\" width=\"14\" height=\"14\" rx=\"2\"/><rect x=\"246\" y=\"284\" width=\"14\" height=\"14\" rx=\"2\"/><rect x=\"216\" y=\"308\" width=\"14\" height=\"14\" rx=\"2\"/><rect x=\"240\" y=\"310\" width=\"6\" height=\"6\"/><rect x=\"250\" y=\"316\" width=\"8\" height=\"6\"/><rect x=\"236\" y=\"320\" width=\"4\" height=\"4\"/></g></g>"},{"name":"AI","title":"PhotoZone AI","tag":"Captions, alt text and tags for your photos","svg":"<rect x=\"38\" y=\"30\" width=\"224\" height=\"170\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"48\" y=\"40\" width=\"204\" height=\"150\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"198.96\" cy=\"85\" r=\"18\" fill=\"#f5b700\"/><path d=\"M48 190L117.36 109L166.32 151L203.04 124.00000000000001L252 190Z\" fill=\"#5b6270\"/><circle cx=\"125.52\" cy=\"118\" r=\"16.5\" fill=\"#111418\"/><path d=\"M88.80000000000001 190a36.72 45 0 0 1 73.44 0z\" fill=\"#111418\"/><g class=\"focus\" fill=\"none\" stroke=\"#111418\" stroke-width=\"5\" stroke-linecap=\"round\"><path d=\"M72 66V54h12\"/><path d=\"M216 54h12v12\"/><path d=\"M72 176v12h12\"/><path d=\"M228 176v12h-12\"/></g><rect class=\"scan\" x=\"48\" y=\"40\" width=\"204\" height=\"4\" rx=\"2\" fill=\"#f5b700\"/><path class=\"twinkle\" style=\"--d:0s\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M262 21Q262 36 277 36Q262 36 262 51Q262 36 247 36Q262 36 262 21Z\"/><path class=\"twinkle\" style=\"--d:0.6s\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M34 179Q34 190 45 190Q34 190 34 201Q34 190 23 190Q34 190 34 179Z\"/><path class=\"twinkle\" style=\"--d:1.2s\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2\" stroke-linejoin=\"round\" d=\"M272 202Q272 210 280 210Q272 210 272 218Q272 210 264 210Q272 210 272 202Z\"/><g><rect class=\"pop\" style=\"--d:1s\" x=\"38\" y=\"226\" width=\"68\" height=\"28\" rx=\"14\" fill=\"#111418\"/><rect class=\"pop\" style=\"--d:1.3s\" x=\"114\" y=\"226\" width=\"86\" height=\"28\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect class=\"pop\" style=\"--d:1.6s\" x=\"208\" y=\"226\" width=\"54\" height=\"28\" rx=\"14\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g class=\"pop\" style=\"--d:1s\"><circle cx=\"54\" cy=\"240\" r=\"4\" fill=\"#f5b700\"/><rect x=\"63\" y=\"237\" width=\"30\" height=\"6\" rx=\"3\" fill=\"#fff\"/></g><g fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect class=\"grow\" style=\"--d:1.9s\" x=\"38\" y=\"270\" width=\"224\" height=\"12\" rx=\"6\"/><rect class=\"grow\" style=\"--d:2.3s\" x=\"38\" y=\"292\" width=\"162\" height=\"12\" rx=\"6\"/><rect class=\"grow\" style=\"--d:2.7s\" x=\"38\" y=\"314\" width=\"190\" height=\"12\" rx=\"6\"/></g>"},{"name":"Gallery","title":"Portfolio Gallery","tag":"Your work, ranked and featured","svg":"<g class=\"pop\" style=\"--d:0s\"><rect x=\"22\" y=\"44\" width=\"76\" height=\"96\" rx=\"6\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"30\" y=\"52\" width=\"60\" height=\"62\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"74.4\" cy=\"70.6\" r=\"7.4399999999999995\" fill=\"#f5b700\"/><path d=\"M30 114L50.400000000000006 80.52L64.8 97.88L75.6 86.72L90 114Z\" fill=\"#5b6270\"/><circle cx=\"52.8\" cy=\"84.24000000000001\" r=\"6.82\" fill=\"#111418\"/><path d=\"M42 114a10.799999999999999 18.599999999999998 0 0 1 21.599999999999998 0z\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:.25s\"><rect x=\"112\" y=\"30\" width=\"112\" height=\"128\" rx=\"6\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"121\" y=\"39\" width=\"94\" height=\"96\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"190.56\" cy=\"67.8\" r=\"11.52\" fill=\"#f5b700\"/><path d=\"M121 135L152.96 83.16L175.51999999999998 110.03999999999999L192.44 92.76L215 135Z\" fill=\"#5b6270\"/></g><g class=\"pop\" style=\"--d:.5s\"><rect x=\"238\" y=\"52\" width=\"46\" height=\"62\" rx=\"6\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"244\" y=\"58\" width=\"34\" height=\"38\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"269.16\" cy=\"69.4\" r=\"4.56\" fill=\"#f5b700\"/><path d=\"M244 96L255.56 75.48L263.72 86.12L269.84 79.28L278 96Z\" fill=\"#5b6270\"/><circle cx=\"256.92\" cy=\"77.76\" r=\"4.18\" fill=\"#111418\"/><path d=\"M250.8 96a6.12 11.4 0 0 1 12.24 0z\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:1.2s\"><path d=\"M192 150l-12 30 16-6 8 14 10-30z\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"212\" cy=\"146\" r=\"24\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"212\" cy=\"146\" r=\"15\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M212 136l3 7 7.5 1-5.5 5.2 1.5 7.6-6.5-3.8-6.5 3.8 1.5-7.6-5.5-5.2 7.5-1z\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"1.8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g class=\"bub\" style=\"--d:1.6s\"><path transform=\"translate(120 40) scale(1.2)\" d=\"M0 8c-14-9-15-19-8-22 5-2 8 1 8 5 0-4 3-7 8-5 7 3 6 13-8 22z\" fill=\"#e0525a\" stroke=\"#111418\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g class=\"bub\" style=\"--d:2.2s\"><path transform=\"translate(60 36) scale(1)\" d=\"M0 8c-14-9-15-19-8-22 5-2 8 1 8 5 0-4 3-7 8-5 7 3 6 13-8 22z\" fill=\"#e0525a\" stroke=\"#111418\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g class=\"pop\" style=\"--d:1.8s\"><circle cx=\"44\" cy=\"206\" r=\"22\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"44\" cy=\"200\" r=\"8\" fill=\"#111418\"/><path d=\"M30 218a14 12 0 0 1 28 0z\" fill=\"#111418\"/><rect x=\"76\" y=\"194\" width=\"84\" height=\"10\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"76\" y=\"212\" width=\"56\" height=\"10\" rx=\"5\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"176\" y=\"190\" width=\"100\" height=\"34\" rx=\"17\" fill=\"#111418\"/><path d=\"M200 197l3.4 7 7.6 1-5.5 5.3 1.4 7.6-6.9-3.7-6.9 3.7 1.4-7.6-5.5-5.3 7.6-1z\" fill=\"#f5b700\"/><rect x=\"220\" y=\"203\" width=\"40\" height=\"9\" rx=\"4.5\" fill=\"#fff\"/></g><g fill=\"#111418\"><rect class=\"rise\" style=\"--d:2.2s\" x=\"30\" y=\"296\" width=\"30\" height=\"30\" rx=\"6\"/><rect class=\"rise\" style=\"--d:2.35s\" x=\"72\" y=\"268\" width=\"30\" height=\"58\" rx=\"6\"/><rect class=\"rise\" style=\"--d:2.5s\" x=\"114\" y=\"286\" width=\"30\" height=\"40\" rx=\"6\"/><rect class=\"rise\" style=\"--d:2.6500000000000004s\" x=\"156\" y=\"250\" width=\"30\" height=\"76\" rx=\"6\"/><rect class=\"rise\" style=\"--d:2.8000000000000003s\" x=\"198\" y=\"264\" width=\"30\" height=\"62\" rx=\"6\"/><rect class=\"rise\" style=\"--d:2.95s\" x=\"240\" y=\"230\" width=\"30\" height=\"96\" rx=\"6\"/></g>"},{"name":"Hosting","title":"PhotoZone Hosting","tag":"Host your portfolio site and files","svg":"<rect x=\"22\" y=\"22\" width=\"256\" height=\"178\" rx=\"14\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M22 54h256\" stroke=\"#111418\" stroke-width=\"3.5\"/><circle cx=\"40\" cy=\"38\" r=\"5\" fill=\"#e0525a\"/><circle cx=\"55\" cy=\"38\" r=\"5\" fill=\"#f5b700\"/><circle cx=\"70\" cy=\"38\" r=\"5\" fill=\"#3fae5a\"/><rect x=\"90\" y=\"29\" width=\"150\" height=\"18\" rx=\"9\" fill=\"#e6e8ec\"/><rect x=\"99\" y=\"35\" width=\"7\" height=\"6\" rx=\"1.5\" fill=\"#5b6270\"/><rect class=\"grow\" style=\"--d:.3s;--t:1.2s\" x=\"112\" y=\"35\" width=\"104\" height=\"6\" rx=\"3\" fill=\"#111418\"/><g class=\"pop\" style=\"--d:.4s\"><rect x=\"34\" y=\"64\" width=\"232\" height=\"70\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"205.68\" cy=\"85\" r=\"8.4\" fill=\"#f5b700\"/><path d=\"M34 134L112.88000000000001 96.2L168.56 115.8L210.32 103.2L266 134Z\" fill=\"#5b6270\"/></g><g class=\"pop\" style=\"--d:.7s\"><rect x=\"34\" y=\"142\" width=\"72\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"87.28\" cy=\"155.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M34 188L58.480000000000004 163.16L75.75999999999999 176.04L88.72 167.76L106 188Z\" fill=\"#5b6270\"/></g><g class=\"pop\" style=\"--d:.85s\"><rect x=\"114\" y=\"142\" width=\"72\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"167.28\" cy=\"155.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M114 188L138.48 163.16L155.76 176.04L168.72 167.76L186 188Z\" fill=\"#5b6270\"/><circle cx=\"141.36\" cy=\"165.92000000000002\" r=\"5.06\" fill=\"#111418\"/><path d=\"M128.4 188a12.959999999999999 13.799999999999999 0 0 1 25.919999999999998 0z\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:1s\"><rect x=\"194\" y=\"142\" width=\"72\" height=\"46\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"247.28\" cy=\"155.8\" r=\"5.52\" fill=\"#f5b700\"/><path d=\"M194 188L218.48 163.16L235.76 176.04L248.72 167.76L266 188Z\" fill=\"#5b6270\"/></g><g class=\"pop\" style=\"--d:3s\"><rect x=\"190\" y=\"6\" width=\"84\" height=\"28\" rx=\"14\" fill=\"#3fae5a\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle class=\"led\" style=\"--d:3.2s\" cx=\"206\" cy=\"20\" r=\"5\" fill=\"#fff\"/><rect x=\"218\" y=\"17\" width=\"44\" height=\"6\" rx=\"3\" fill=\"#fff\"/></g><circle class=\"ring\" style=\"--d:3s\" cx=\"150\" cy=\"111\" r=\"120\" fill=\"none\" stroke=\"#111418\" stroke-width=\"3\"/><circle class=\"ring\" style=\"--d:3.6s\" cx=\"150\" cy=\"111\" r=\"120\" fill=\"none\" stroke=\"#111418\" stroke-width=\"3\"/><g class=\"press\" style=\"--d:2.3s\"><rect x=\"80\" y=\"222\" width=\"140\" height=\"42\" rx=\"21\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M104 248l9-10 9 10M113 238v18\" fill=\"none\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"136\" y=\"239\" width=\"62\" height=\"9\" rx=\"4.5\" fill=\"#111418\"/></g><g class=\"cursor\"><path transform=\"translate(196 246)\" d=\"M0 0V24l6-5 4 10 5-2-4-10 8 0z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></g><path d=\"M30 310H270\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-dasharray=\"2 8\" stroke-linecap=\"round\"/><g class=\"pop\" style=\"--d:3.3s\"><circle cx=\"30\" cy=\"310\" r=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"30\" cy=\"310\" r=\"5.5\" fill=\"#3fae5a\"/></g><g class=\"pop\" style=\"--d:3.52s\"><circle cx=\"90\" cy=\"310\" r=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"90\" cy=\"310\" r=\"5.5\" fill=\"#3fae5a\"/></g><g class=\"pop\" style=\"--d:3.7399999999999998s\"><circle cx=\"150\" cy=\"310\" r=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"150\" cy=\"310\" r=\"5.5\" fill=\"#3fae5a\"/></g><g class=\"pop\" style=\"--d:3.96s\"><circle cx=\"210\" cy=\"310\" r=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"210\" cy=\"310\" r=\"5.5\" fill=\"#3fae5a\"/></g><g class=\"pop\" style=\"--d:4.18s\"><circle cx=\"270\" cy=\"310\" r=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"270\" cy=\"310\" r=\"5.5\" fill=\"#3fae5a\"/></g>"},{"name":"Codespace","title":"PhotoZone Codespace","tag":"Code editor with live preview","svg":"<g class=\"float\"><rect x=\"12\" y=\"30\" width=\"276\" height=\"196\" rx=\"14\" fill=\"#111418\"/><circle cx=\"30\" cy=\"46\" r=\"5\" fill=\"#e0525a\"/><circle cx=\"45\" cy=\"46\" r=\"5\" fill=\"#f5b700\"/><circle cx=\"60\" cy=\"46\" r=\"5\" fill=\"#3fae5a\"/><path d=\"M12 62h276\" stroke=\"#2a2f38\" stroke-width=\"2\"/><g fill=\"#3a404b\"><rect x=\"26\" y=\"78\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"26\" y=\"100\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"26\" y=\"122\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"26\" y=\"144\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"26\" y=\"166\" width=\"8\" height=\"6\" rx=\"2\"/><rect x=\"26\" y=\"188\" width=\"8\" height=\"6\" rx=\"2\"/></g><rect class=\"grow\" style=\"--d:.2s\" x=\"44\" y=\"77\" width=\"64\" height=\"8\" rx=\"4\" fill=\"#7aa2f7\"/><rect class=\"grow\" style=\"--d:.5s\" x=\"58\" y=\"99\" width=\"94\" height=\"8\" rx=\"4\" fill=\"#9ece6a\"/><rect class=\"grow\" style=\"--d:.8s\" x=\"58\" y=\"121\" width=\"62\" height=\"8\" rx=\"4\" fill=\"#f5b700\"/><rect class=\"grow\" style=\"--d:1.1s\" x=\"72\" y=\"143\" width=\"104\" height=\"8\" rx=\"4\" fill=\"#bb9af7\"/><rect class=\"grow\" style=\"--d:1.4s\" x=\"58\" y=\"165\" width=\"54\" height=\"8\" rx=\"4\" fill=\"#9ece6a\"/><rect class=\"grow\" style=\"--d:1.7s\" x=\"44\" y=\"187\" width=\"40\" height=\"8\" rx=\"4\" fill=\"#7aa2f7\"/><rect class=\"caret\" x=\"90\" y=\"185\" width=\"3\" height=\"12\" fill=\"#fff\"/></g><g class=\"pop\" style=\"--d:2s\"><rect x=\"138\" y=\"150\" width=\"150\" height=\"150\" rx=\"12\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M138 176h150\" stroke=\"#111418\" stroke-width=\"3\"/><circle cx=\"152\" cy=\"163\" r=\"4\" fill=\"#e0525a\"/><circle cx=\"165\" cy=\"163\" r=\"4\" fill=\"#f5b700\"/><rect x=\"148\" y=\"184\" width=\"130\" height=\"62\" rx=\"3\" fill=\"#dfe9f2\"/><circle cx=\"244.2\" cy=\"202.6\" r=\"7.4399999999999995\" fill=\"#f5b700\"/><path d=\"M148 246L192.2 212.52L223.39999999999998 229.88L246.8 218.72L278 246Z\" fill=\"#5b6270\"/><rect x=\"148\" y=\"254\" width=\"80\" height=\"8\" rx=\"4\" fill=\"#c9ccd1\"/><rect x=\"148\" y=\"270\" width=\"52\" height=\"14\" rx=\"7\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:2.4s\"><circle cx=\"262\" cy=\"150\" r=\"18\" fill=\"#f5b700\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M256 141l16 9-16 9z\" fill=\"#111418\"/></g><g class=\"pop\" style=\"--d:2.7s\"><rect x=\"16\" y=\"252\" width=\"34\" height=\"34\" rx=\"10\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M26 275l7-14 7 14z\" fill=\"#3fae5a\"/></g><g class=\"pop\" style=\"--d:2.9000000000000004s\"><rect x=\"56\" y=\"252\" width=\"34\" height=\"34\" rx=\"10\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"65\" y=\"261\" width=\"16\" height=\"16\" rx=\"4\" fill=\"#f5b700\"/></g><g class=\"pop\" style=\"--d:3.1s\"><rect x=\"96\" y=\"252\" width=\"34\" height=\"34\" rx=\"10\" fill=\"#fff\" stroke=\"#111418\" stroke-width=\"3\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M113 260v16M105 269h16\" stroke=\"#111418\" stroke-width=\"3.5\" stroke-linecap=\"round\"/></g>"}];
  var MONTHS = { monthly: 1, '4month': 4, yearly: 12 }, IV_LABEL = { monthly: 'Monthly', '4month': '4 months', yearly: 'Yearly' }, IV_WORD = { '4month': 'every 4 months', yearly: 'once a year' };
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
  // It stays until the person presses the cross or Skip (or picks a plan). A refresh or another page brings it straight back.
  function doneToday() { try { return localStorage.getItem(CONFIG.storageKey) === today(); } catch (e) { return false; } }
  function markDone() { try { localStorage.setItem(CONFIG.storageKey, today()); sessionStorage.removeItem(CONFIG.openKey); } catch (e) { /* private mode: may show again, harmless */ } }
  function markOpen() { try { sessionStorage.setItem(CONFIG.openKey, '1'); } catch (e) { /* ignore */ } }
  function wasOpen() { try { return sessionStorage.getItem(CONFIG.openKey) === '1'; } catch (e) { return false; } }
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
.ptn-card{max-height:min(95vh,720px);scrollbar-width:none;}
.ptn-card::-webkit-scrollbar,.ptn-body::-webkit-scrollbar{display:none;width:0;height:0;}
.ptn-body{padding:26px 30px 16px 36px;overflow-y:auto;scrollbar-width:none;}
.ptn-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:18px 22px 16px;background:radial-gradient(90% 60% at 30% 8%,#ffeb91 0%,#fbc82a 58%,#f0ac00 100%);}
.ptn-logo{position:relative;z-index:3;display:block;height:22px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:3px 3px 0 #111418;border:2px solid #111418;}
.ptn-stage{position:relative;z-index:3;flex:1;min-height:320px;margin:6px 0 4px;}
.ptn-sc{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .22s ease;overflow:visible;filter:drop-shadow(4px 5px 0 #111418);}
.ptn-sc.on{opacity:1;transition-delay:.24s;}
.ptn-sc .ring,.ptn-sc .press,.ptn-sc .cursor,.ptn-sc .pop,.ptn-sc .up,.ptn-sc .float,.ptn-sc .fly,.ptn-sc .bub,.ptn-sc .pulse,.ptn-sc .twinkle,.ptn-sc .spin,.ptn-sc .focus,.ptn-sc .flash,.ptn-sc .rise,.ptn-sc .scan,.ptn-sc .led,.ptn-sc .caret{transform-box:fill-box;transform-origin:center;}
.ptn-name{position:relative;z-index:3;margin:2px 0 12px;text-align:center;}
.ptn-name b{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;background:#111418;color:#fff;font-size:14px;font-weight:800;letter-spacing:-.01em;box-shadow:3px 3px 0 rgba(255,255,255,.55);}
.ptn-name b::before{content:"";width:8px;height:8px;border-radius:50%;background:#f5b700;}
.ptn-name small{display:block;margin-top:8px;font-size:12.5px;font-weight:700;color:#3a2f00;}
.ptn-name .sw{transition:opacity .25s ease;}
.ptn-name .sw.o{opacity:0;}
.ptn-dots{position:relative;z-index:3;display:flex;gap:7px;justify-content:center;}
.ptn-dots button{width:8px;height:8px;padding:0;border:0;border-radius:99px;background:rgba(17,20,24,.3);cursor:pointer;transition:width .3s ease,background .3s ease;}
.ptn-dots button.on{width:24px;background:#111418;}
.ptn-sc.on .pop{animation:ptn-pop .6s cubic-bezier(.2,.9,.3,1.3) var(--d,0s) both;}
.ptn-sc.on .grow{transform-origin:left center;animation:ptn-grow var(--t,.7s) cubic-bezier(.2,.8,.2,1) var(--d,0s) both;}
.ptn-sc.on .rise{transform-origin:center bottom;animation:ptn-rise .7s cubic-bezier(.2,.8,.2,1) var(--d,0s) both;}
.ptn-sc .up{opacity:0;}
.ptn-sc.on .up{animation:ptn-up 2.8s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .float{animation:ptn-float 3.4s ease-in-out infinite;}
.ptn-sc.on .fly{animation:ptn-fly 2.4s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .flow{animation:ptn-flow 1s linear infinite;}
.ptn-sc.on .scan{animation:ptn-scan 2.2s ease-in-out infinite alternate;}
.ptn-sc.on .twinkle{animation:ptn-twinkle 1.8s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .bub{animation:ptn-bub 2.4s ease-in-out var(--d,0s) infinite;}
.ptn-sc.on .pulse{animation:ptn-pulse 1.8s ease-in var(--d,0s) infinite;}
.ptn-sc.on .led{animation:ptn-led 1.2s steps(2,jump-none) var(--d,0s) infinite;}
.ptn-sc.on .caret{animation:ptn-led .9s steps(2,jump-none) infinite;}
.ptn-sc.on .spin{animation:ptn-spin 9s linear infinite;}
.ptn-sc.on .focus{animation:ptn-focus 2.2s cubic-bezier(.3,.7,.2,1) infinite;}
.ptn-sc.on .flash{animation:ptn-flash 2.8s ease-out 1.3s infinite;}
.ptn-sc .ring{opacity:0;}
.ptn-sc.on .ring{animation:ptn-ring 1.8s ease-out var(--d,0s) infinite;}
.ptn-sc.on .press{animation:ptn-press .4s ease var(--d,0s) both;}
.ptn-sc.on .cursor{animation:ptn-cursor 1.5s cubic-bezier(.3,.7,.2,1) .5s both;}
.ptn-sc .cursor{opacity:0;}
.ptn-sc .fly,.ptn-sc .pulse,.ptn-sc .flash{opacity:0;}
@keyframes ptn-ring{0%{opacity:.9;transform:scale(.45)}100%{opacity:0;transform:scale(1.25)}}
@keyframes ptn-press{0%,100%{transform:scale(1)}50%{transform:scale(.93)}}
@keyframes ptn-cursor{0%{opacity:0;transform:translate(70px,60px)}20%{opacity:1}100%{opacity:1;transform:translate(0,0)}}
@keyframes ptn-pop{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:none}}
@keyframes ptn-grow{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes ptn-rise{0%{transform:scaleY(0)}100%{transform:scaleY(1)}}
@keyframes ptn-up{0%{opacity:0;transform:translateY(60px) scale(.7)}18%{opacity:1}70%{opacity:1;transform:translateY(-70px) scale(.8)}100%{opacity:0;transform:translateY(-100px) scale(.5)}}
@keyframes ptn-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes ptn-fly{0%{opacity:0;transform:translate(-10px,10px) scale(.6)}15%{opacity:1;transform:scale(1)}80%{opacity:1;transform:translate(56px,-10px) scale(.7)}100%{opacity:0;transform:translate(64px,-4px) scale(.4)}}
@keyframes ptn-flow{to{stroke-dashoffset:-11}}
@keyframes ptn-scan{from{transform:translateY(0)}to{transform:translateY(146px)}}
@keyframes ptn-twinkle{0%,100%{transform:scale(.4) rotate(0);opacity:.4}50%{transform:scale(1.15) rotate(25deg);opacity:1}}
@keyframes ptn-bub{0%{opacity:0;transform:translateY(14px) scale(.6)}30%{opacity:1;transform:none}80%{opacity:1;transform:translateY(-12px)}100%{opacity:0;transform:translateY(-20px)}}
@keyframes ptn-pulse{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-38px)}}
@keyframes ptn-led{0%{opacity:1}100%{opacity:.15}}
@keyframes ptn-spin{to{transform:rotate(360deg)}}
@keyframes ptn-focus{0%{transform:scale(1.1);opacity:.3}45%,100%{transform:scale(1);opacity:1}}
@keyframes ptn-flash{0%{opacity:.95;transform:scale(.7)}100%{opacity:0;transform:scale(2.4)}}
.ptn-eyebrow{background:#def3e6;color:#14402b;}
.ptn-title{font-size:26px;margin:0 40px 8px 0;}
.ptn-lede{margin:0 0 14px;font-size:14px;line-height:1.55;}
.ptn-pbox{flex-direction:column;align-items:stretch;gap:12px;padding:14px 16px;margin-bottom:12px;}
.ptn-ctl{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}
.ptn-sub{max-width:none;}
.ptn-amt{font-size:40px;}
.ptn-seg button{padding:8px 13px;white-space:nowrap;}
.ptn-sv{margin-left:8px;padding:3px 8px;border-radius:999px;background:#def3e6;color:#14402b;font-size:11px;font-weight:800;align-self:center;white-space:nowrap;}
.ptn-was{margin-left:8px;font-size:15px;font-weight:700;color:#8a8f98;}
.ptn-offer{margin:0 0 12px;}
.ptn-label{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:10px;}
.ptn-cmp{font-size:12.5px;font-weight:700;color:#141414;text-decoration:underline;text-underline-offset:3px;white-space:nowrap;}
.ptn-grid{gap:11px 22px;margin:0 0 14px;}
.ptn-grid .ptn-d{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.ptn-actions{gap:10px;}
.ptn-btn-primary{flex:1.3;}
.ptn-btn-ghost{flex:1;border:1.5px solid #d9d9d9;color:#2b2f36;background:#fff;}
.ptn-fine{margin-top:10px;padding-top:8px;}
@media (max-width:860px){
  .ptn-card{overflow-y:auto;}
  .ptn-visual{padding:14px 18px 12px;}
  .ptn-logo{display:none;}
  .ptn-stage{flex:none;min-height:0;aspect-ratio:300/300;margin:0 0 4px;}
  .ptn-body{padding:22px 22px 0;overflow:visible;}
  .ptn-actions{position:sticky;bottom:0;z-index:4;flex-direction:column;margin:12px -22px 0;padding:12px 22px calc(12px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #eee;}
  .ptn-btn-primary,.ptn-btn-ghost{flex:none;width:100%;}
  .ptn-fine{margin:0;padding:12px 0 calc(90px + env(safe-area-inset-bottom));order:3;}
}
@media (max-width:560px){.ptn-title{font-size:23px;}}
@media (prefers-reduced-motion:reduce){.ptn-sc .up,.ptn-sc .fly,.ptn-sc .pulse,.ptn-sc .flash{opacity:0;}.ptn-sc,.ptn-visual i{transition:none;animation:none;}}
`;

  /* ---- plans (USD only, from the server) ---- */
  var PL = null, SEL = { plan: '', iv: 'monthly' };
  function plansOk() { return !!(PL && PL.plans && PL.order && PL.order.length); }
  function hasIv(k, iv) { var u = PL.plans[k].usd; return !!u && u[iv] != null; }
  function ivs(k) { return ['monthly', '4month', 'yearly'].filter(function (i) { return hasIv(k, i); }); }
  function perMonth(k, iv) { var u = PL.plans[k].usd; return u[iv] / MONTHS[iv]; }
  function savePct(k, iv) { var u = PL.plans[k].usd; return (iv !== 'monthly' && u.monthly != null) ? Math.round((u.monthly * MONTHS[iv] - u[iv]) / (u.monthly * MONTHS[iv]) * 100) : 0; }
  // like the membership page: the big number is the monthly price of the period, so a longer plan looks (and is) cheaper
  function priceHtml() {
    var u = PL.plans[SEL.plan].usd, amt = perMonth(SEL.plan, SEL.iv);
    var was = (SEL.iv !== 'monthly' && u.monthly != null && u.monthly > amt + 0.004) ? '<s class="ptn-was">US$' + money(u.monthly) + '</s>' : '';
    return '<span class="ptn-cur">US$</span><span class="ptn-amt">' + money(amt) + '</span><span class="ptn-per">/month</span>' + was + (savePct(SEL.plan, SEL.iv) > 0 ? '<span class="ptn-sv">Save ' + savePct(SEL.plan, SEL.iv) + '%</span>' : '');
  }
  function planSub() {
    var p = PL.plans[SEL.plan], u = p.usd, iv = SEL.iv, trial = p.trialDays > 0 ? p.trialDays + '-day free trial, then ' : '';
    if (iv === 'monthly') return (trial ? trial + 'billed monthly.' : 'Billed monthly.') + ' Plus tax where applicable.';
    var save = u.monthly != null ? u.monthly * MONTHS[iv] - u[iv] : 0;
    return trial + 'billed US$' + money(u[iv]) + ' ' + IV_WORD[iv] + (save > 0 ? ', saving US$' + money(save) : '') + '. Plus tax where applicable.';
  }
  // The membership page opens on the plan and billing period chosen here (phones show that plan first, wide screens outline it)
  function getHref() { return '/membership?plan=' + encodeURIComponent(SEL.plan) + '&interval=' + encodeURIComponent(SEL.iv) + '&utm_source=site&utm_medium=tools_nudge&utm_campaign=tools#plans'; }
  function getText() { var p = PL.plans[SEL.plan]; return p.trialDays > 0 ? 'Try ' + p.label + ' free for ' + p.trialDays + ' days' : 'Get ' + p.label; }
  function ivHtml() {
    return ivs(SEL.plan).map(function (i) {
      return '<button type="button" role="radio" aria-checked="' + (SEL.iv === i) + '" data-iv="' + i + '">' + IV_LABEL[i] + '</button>';
    }).join('');
  }
  function rowsHtml() {
    return (PL.plans[SEL.plan].rows || []).slice(0, CONFIG.maxRows).map(function (r) {
      return '<li><span class="ptn-fi">' + svg(ROW_ICON[r[0]]) + '</span><div><b>' + esc(r[1]) + '</b><span class="ptn-d">' + esc(r[2]) + '</span></div></li>';
    }).join('');
  }
  function planBox() {
    var ks = PL.order;
    return '<div class="ptn-pbox"><div>' +
        '<p class="ptn-from"><span id="ptnPlanName">' + esc(PL.plans[SEL.plan].label) + '</span> from</p>' +
        '<div class="ptn-price ptn-swap" id="ptnPrice">' + priceHtml() + '</div>' +
        '<p class="ptn-sub ptn-swap" id="ptnSub">' + planSub() + '</p></div>' +
      '<div class="ptn-ctl">' +
        (ks.length > 1 ? '<div class="ptn-seg" role="radiogroup" aria-label="Plan">' + ks.map(function (k) {
          return '<button type="button" role="radio" aria-checked="' + (k === SEL.plan) + '" data-pl="' + esc(k) + '">' + esc(PL.plans[k].label) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="ptn-seg" id="ptnIv" role="radiogroup" aria-label="Billing period"' + (ivs(SEL.plan).length > 1 ? '' : ' hidden') + '>' + ivHtml() + '</div>' +
      '</div></div>';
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
    SEL = { plan: PL ? (PL.plans.plus ? 'plus' : PL.order[0]) : '', iv: 'monthly' };
    if (PL) SEL.iv = hasIv(SEL.plan, 'yearly') ? 'yearly' : (ivs(SEL.plan)[0] || 'monthly');   // like the membership page: yearly first, shown as its monthly price
    if (!document.getElementById('ptn-styles')) { var st = document.createElement('style'); st.id = 'ptn-styles'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.querySelector('link[href*="family=Manrope"],link[href*="fonts/manrope"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css'; document.head.appendChild(l);
    }
    var plansHref = CONFIG.plansUrl;
    var visual = '<aside class="ptn-visual" aria-hidden="true"><img class="ptn-logo" src="' + CONFIG.logoUrl + '" alt="">' +
      '<div class="ptn-stage">' + SCENES.map(function (s, i) { return '<svg class="ptn-sc" data-i="' + i + '" viewBox="0 0 300 340" preserveAspectRatio="xMidYMid meet">' + s.svg + '</svg>'; }).join('') + '</div>' +
      '<div class="ptn-name" aria-live="polite"><span class="sw" id="ptnName"></span></div><div class="ptn-dots">' + SCENES.map(function (s, i) { return '<button type="button" tabindex="-1" data-i="' + i + '" aria-label="' + esc(s.name) + '"></button>'; }).join('') + '</div></aside>';
    var body =
      '<div class="ptn-body">' +
        '<p class="ptn-eyebrow">' + svg('check') + 'Free forever \u00b7 Open source</p>' +
        '<h2 class="ptn-title" id="ptnT">This tool is free forever</h2>' +
        '<p class="ptn-lede" id="ptnL">Every PhotoZone tool is open source and runs in your browser, free forever. Membership is optional and only adds Cloud, Transfer, AI and hosting.</p>' +
        (PL ? planBox() + '<p class="ptn-label"><span id="ptnLabel">What ' + esc(PL.plans[SEL.plan].label) + ' includes</span><a class="ptn-cmp" href="' + plansHref + '">Compare all plans</a></p><ul class="ptn-grid" id="ptnRows">' + rowsHtml() + '</ul>'
              : '<p class="ptn-lede"><a class="ptn-cmp" href="' + plansHref + '">See membership plans</a></p>') +
        '<div class="ptn-actions">' + (PL ? '<a class="ptn-btn ptn-btn-primary" id="ptnGet" href="' + esc(getHref()) + '">' + esc(getText()) + '</a>' : '') + '<button type="button" class="ptn-btn ptn-btn-ghost" id="ptnSkip">Skip, use the tool free</button></div>' +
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
      var nm = ov.querySelector('#ptnName'); nm.classList.add('o'); setTimeout(function () { nm.innerHTML = '<b>' + esc(SCENES[cur].title) + '</b><small>' + esc(SCENES[cur].tag) + '</small>'; nm.classList.remove('o'); }, cur === 0 && !nm.innerHTML ? 0 : 200);
      if (!still) timer = setTimeout(function () { go(cur + 1); }, CONFIG.sceneMs);
    }
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.getAttribute('data-i')); }); });

    function close(reason) {
      if (closed) return; closed = true;
      markDone();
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
        ov.querySelector('#ptnSkip').addEventListener('click', function () { close('dismissed'); });
    ov.querySelectorAll('a.ptn-cmp, #ptnGet').forEach(function (a) { a.addEventListener('click', function () { close('plans'); }); });

    if (PL) {
      var priceEl = ov.querySelector('#ptnPrice'), subEl = ov.querySelector('#ptnSub');
      var paint = function () {
        if (!hasIv(SEL.plan, SEL.iv)) SEL.iv = hasIv(SEL.plan, 'yearly') ? 'yearly' : (ivs(SEL.plan)[0] || 'monthly');
        priceEl.classList.add('ptn-fade'); subEl.classList.add('ptn-fade');
        setTimeout(function () { priceEl.innerHTML = priceHtml(); subEl.textContent = planSub(); priceEl.classList.remove('ptn-fade'); subEl.classList.remove('ptn-fade'); }, 150);
        ov.querySelector('#ptnPlanName').textContent = PL.plans[SEL.plan].label;
        ov.querySelector('#ptnLabel').textContent = 'What ' + PL.plans[SEL.plan].label + ' includes';
        ov.querySelector('#ptnRows').innerHTML = rowsHtml();
        var iv = ov.querySelector('#ptnIv'); iv.innerHTML = ivHtml(); iv.hidden = ivs(SEL.plan).length < 2;
        ov.querySelectorAll('.ptn-seg button[data-pl]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-pl') === SEL.plan ? 'true' : 'false'); });
        var g = ov.querySelector('#ptnGet'); if (g) { g.textContent = getText(); g.setAttribute('href', getHref()); }
      };
      ov.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.ptn-seg button');
        if (!b || b.getAttribute('aria-checked') === 'true') return;
        if (b.hasAttribute('data-pl')) SEL.plan = b.getAttribute('data-pl'); else SEL.iv = b.getAttribute('data-iv');
        paint();
      });
    }

    var scrollbar = window.innerWidth - document.documentElement.clientWidth, prevPad = document.body.style.paddingRight;
    document.body.appendChild(ov); document.body.classList.add('ptn-lock'); go(0);
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';
    var restore = close;
    close = function (r) { document.body.style.paddingRight = prevPad; restore(r); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('ptn-in'); try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }); });
    markOpen();
    try { window.dispatchEvent(new CustomEvent('pzg:tools-nudge', { detail: { action: 'shown' } })); } catch (e) { /* old browsers */ }
  }

  function busyElsewhere() { return !!(window.__pzgLimitNudgeOpen || document.querySelector('.pzg-nudge-overlay, .ptn-overlay')); }

  function run() {
    var path = window.location.pathname;
    if (!CONFIG.PATH.test(path) || CONFIG.SKIP.test(path) || doneToday()) return;
    getStatus().then(function (s) {
      if (!s || s.isPro !== false) { try { sessionStorage.removeItem(CONFIG.openKey); } catch (e) { /* ignore */ } return; }   // paid members, or not sure: stay quiet
      (function attempt(n) {
        if (doneToday() || isOpen) return;
        if (!wasOpen() && (document.hidden || busyElsewhere())) { if (n < 10) setTimeout(function () { attempt(n + 1); }, 6000); return; }
        show(s.plans && s.plans.plans ? s.plans : null);
      })(0);
    });
  }

  window.PZGToolsNudge = {
    show: function () { getStatus().then(function (s) { show(s && s.plans && s.plans.plans ? s.plans : null); }); },
    reset: function () { try { localStorage.removeItem(CONFIG.storageKey); sessionStorage.removeItem(CONFIG.openKey); } catch (e) { /* ignore */ } }
  };
  setTimeout(run, wasOpen() ? 200 : CONFIG.delayMs);   // after a refresh it comes back straight away
})();
