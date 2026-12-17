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
    sceneMs: 6800,
    maxRows: 6,
    plansUrl: '/membership?utm_source=site&utm_medium=tools_nudge&utm_campaign=tools',
    termsUrl: '/legal/terms',
    refundUrl: '/legal/refund-policy',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png'
  };

  var SCENES = [{"name":"Cloud","title":"PhotoZone Cloud","tag":"Private storage for photos, video and RAW","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/photos</span></div><div class=\"u-app\"><aside class=\"u-side\"><div class=\"u-acc\"><b>P</b><span>Personal account<small>Your own Cloud</small></span></div><p>Library</p><u class=\"on\">Photos</u><u>Folders</u><u>Favorites</u><u>Galleries</u><u>Team</u><u>People</u><p>Tools</p><u>Duplicates</u><u>Codespace</u><u>Hosting</u><div class=\"u-store\"><span>13.8 GB of 252 GB used</span><em><s class=\"g\" style=\"--d:.6s\"></s></em></div></aside><main class=\"u-main\"><h4>Photos <small>1240 items</small></h4><div class=\"u-chips\"><span class=\"on\">Everything</span><span>Photos &amp; videos</span><span>Images</span><span>RAW</span><span>Videos</span></div><h5>Monday, December 14, 2026 <small>13 items</small></h5><div class=\"u-grid\"><div class=\"u-th a\" style=\"--d:0.3s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b6270 53%),linear-gradient(180deg,#9fc3df,#9fc3df)\"><em class=\"u-tag\">RAW</em></div><div class=\"u-th a\" style=\"--d:0.45s;background:radial-gradient(circle at 72% 28%,#fff3c2 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#3c4250 53%),linear-gradient(180deg,#e9b58a,#e9b58a)\"></div><div class=\"u-th a\" style=\"--d:0.6s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4a5a52 53%),linear-gradient(180deg,#a8d5c2,#a8d5c2)\"><em class=\"u-play\"></em></div><div class=\"u-th a\" style=\"--d:0.75s;background:radial-gradient(circle at 72% 28%,#ffd6a0 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4b4a66 53%),linear-gradient(180deg,#b9b4e6,#b9b4e6)\"></div><div class=\"u-th a\" style=\"--d:0.9s;background:radial-gradient(circle at 72% 28%,#fff 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b4a50 53%),linear-gradient(180deg,#f2c6c0,#f2c6c0)\"></div><div class=\"u-th a\" style=\"--d:1.05s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#2f3a4a 53%),linear-gradient(180deg,#bcd6ef,#bcd6ef)\"></div></div><div class=\"u-toast a\" style=\"--d:2s\"><b>Uploading 12 files</b><em><s class=\"g\" style=\"--d:2.2s;--t:2s\"></s></em></div></main></div></div><div class=\"ptn-pill\" style=\"--d:1s;left:4%;top:12%\">Original quality, RAW and video</div><div class=\"ptn-pill\" style=\"--d:1.9s;left:30%;top:45%\">Face and duplicate detection</div><div class=\"ptn-pill\" style=\"--d:2.8s;left:8%;top:80%\">Client galleries</div>"},{"name":"Transfer","title":"PhotoZone Transfer","tag":"Deliver galleries to clients with a link","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/transfer/create</span></div><div class=\"u-tr\"><h4>Send files</h4><p class=\"u-sub\">Get a link and a QR code. Receivers can download, or save straight to their PhotoZone Cloud.</p><div class=\"u-drop u-fade\"><i class=\"u-up\"></i><b>Drop files or a folder here</b><div class=\"u-btns\"><span class=\"gr\">+ Add files</span><span>Add folder</span><span>PhotoZone Cloud</span></div></div><div class=\"u-files u-fade\"><div class=\"u-file a\" style=\"--d:0.7s\"><span class=\"u-fi\"></span><span class=\"u-fn\">Wedding_final_edit.zip</span><em><s class=\"g\" style=\"--d:0.9s;--t:1.4s\"></s></em></div><div class=\"u-file a\" style=\"--d:1.0499999999999998s\"><span class=\"u-fi\"></span><span class=\"u-fn\">Ceremony_RAW_001.CR2</span><em><s class=\"g\" style=\"--d:1.25s;--t:1.4s\"></s></em></div><div class=\"u-file a\" style=\"--d:1.4s\"><span class=\"u-fi\"></span><span class=\"u-fn\">Portrait_selects.jpg</span><em><s class=\"g\" style=\"--d:1.6s;--t:1.4s\"></s></em></div></div><div class=\"u-form u-fade\"><div><label>Title</label><span class=\"u-in\">Wedding photos, final edit</span></div><div class=\"u-two\"><div><label>Link stays active for</label><span class=\"u-in\">15 days</span></div><div><label>Password</label><span class=\"u-in\">No password</span></div></div><div class=\"u-ck\"><i class=\"on\"></i> Let receivers save to their PhotoZone Cloud</div></div><div class=\"u-send\"><span class=\"u-sendbtn u-hit\" data-tg=\"1\">Send</span></div><div class=\"u-done a\" style=\"--d:3.2s\"><b>Your link is ready</b><div><span class=\"u-link\">photozone.link/k3x9</span><i class=\"u-qr\"></i></div></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:6%;top:9%\">Big galleries in one link</div><div class=\"ptn-pill\" style=\"--d:3.4s;left:30%;top:66%\">Link, QR code and password</div><div class=\"ptn-pill\" style=\"--d:4s;left:4%;top:92%\">Receivers can save to Cloud</div>"},{"name":"Hosting","title":"PhotoZone Hosting","tag":"Host your portfolio site and files","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/hosting</span></div><div class=\"u-hs\"><div class=\"u-hh\"><h4>Hosting</h4><span class=\"u-ob u-hit a\" data-tg=\"1\" style=\"--d:.2s\">Publish a website</span></div><div class=\"u-tabs\"><span class=\"on\">Overview</span><span>Files</span><span>Websites</span><span>Domains</span></div><div class=\"u-stats\"><div class=\"a\" style=\"--d:.3s\"><small>Views</small><b>2,481</b></div><div class=\"a\" style=\"--d:.45s\"><small>Requests</small><b>31k</b></div><div class=\"a\" style=\"--d:.6s\"><small>Hosted</small><b>5 files</b></div></div><div class=\"u-card a\" style=\"--d:.8s\"><h6>This month’s allowance</h6><div class=\"u-row\"><span>Bandwidth</span><em><s class=\"g\" style=\"--d:1s;width:38%\"></s></em></div><div class=\"u-row\"><span>Requests</span><em><s class=\"g\" style=\"--d:1.2s;width:22%\"></s></em></div><div class=\"u-row\"><span>Files</span><em><s class=\"g\" style=\"--d:1.4s;width:4%\"></s></em></div><div class=\"u-row\"><span>Code projects</span><em><s class=\"g\" style=\"--d:1.6s;width:40%\"></s></em></div></div><div class=\"u-card a\" style=\"--d:1.2s\"><h6>Where it is opened</h6><div class=\"u-map\"><i class=\"u-pin\"></i><i class=\"u-ping\"></i></div><div class=\"u-row\"><span>Bangladesh</span><em><s class=\"g\" style=\"--d:2s;width:92%\"></s></em></div></div><div class=\"u-live a\" style=\"--d:3s\"><i></i>Your site is live</div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:34%;top:8%\">Host sites and files</div><div class=\"ptn-pill\" style=\"--d:2s;left:4%;top:58%\">Traffic by country</div><div class=\"ptn-pill\" style=\"--d:3s;left:38%;top:86%\">Custom domains</div>"},{"name":"Codespace","title":"PhotoZone Codespace","tag":"Code editor with live preview","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/codespace/editor</span></div><div class=\"u-cs\"><div class=\"u-top\"><span>‹ Back</span><b>Codespace</b><span class=\"r\">Run</span><span class=\"u-pub u-hit\" data-tg=\"1\">Publish</span></div><div class=\"u-tab\">index.html</div><div class=\"u-code\"><div class=\"u-ln\"><i>1</i><span class=\"ty\" style=\"--d:0.3s;--n:16\"><span class=\"k\">&lt;!DOCTYPE html&gt;</span></span></div><div class=\"u-ln\"><i>2</i><span class=\"ty\" style=\"--d:0.75s;--n:26\"><span class=\"k\">&lt;html</span> <span class=\"v\">lang</span>=<span class=\"s\">\"en\"</span><span class=\"k\">&gt;</span></span></div><div class=\"u-ln\"><i>3</i><span class=\"ty\" style=\"--d:1.2s;--n:8\"><span class=\"k\">&lt;head&gt;</span></span></div><div class=\"u-ln\"><i>4</i><span class=\"ty\" style=\"--d:1.6500000000000001s;--n:40\">&nbsp;&nbsp;<span class=\"k\">&lt;title&gt;</span>PhotoZone CodeSpace<span class=\"k\">&lt;/title&gt;</span></span></div><div class=\"u-ln\"><i>5</i><span class=\"ty\" style=\"--d:2.1s;--n:16\"><span class=\"k\">&lt;/head&gt;&lt;body&gt;</span></span></div><div class=\"u-ln\"><i>6</i><span class=\"ty\" style=\"--d:2.55s;--n:40\">&nbsp;&nbsp;<span class=\"k\">&lt;h1&gt;</span>Welcome to PhotoZone<span class=\"k\">&lt;/h1&gt;</span></span></div><span class=\"u-caret\"></span></div><div class=\"u-exts\"><span class=\"a\" style=\"--d:3.2s\">Emmet</span><span class=\"a\" style=\"--d:3.35s\">Page checker</span><span class=\"a\" style=\"--d:3.5s\">Colour picker</span><span class=\"a\" style=\"--d:3.6500000000000004s\">Snippets</span></div><div class=\"u-prev a\" style=\"--d:3s\"><small>Preview</small><h3>Welcome to<br>PhotoZone<br><mark>CodeSpace.</mark></h3></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:4%;top:9%\">Built-in extensions</div><div class=\"ptn-pill\" style=\"--d:2.4s;left:30%;top:47%\">Live preview as you type</div><div class=\"ptn-pill\" style=\"--d:3.4s;left:6%;top:82%\">Publish in one click</div>"},{"name":"AI","title":"PhotoZone AI","tag":"Captions, alt text and tags for every photo","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/upload</span></div><div class=\"u-pg\"><h4>Upload photo</h4><div class=\"u-sp\"><div class=\"u-ph\" style=\"background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b6270 53%),linear-gradient(180deg,#9fc3df,#9fc3df)\"><i class=\"u-scan\"></i></div><div class=\"u-fm\"><label>Title</label><span class=\"u-in\"><span class=\"ty\" style=\"--n:21;--d:2.9s\">Golden hour at the bay</span></span><label>Alt text</label><span class=\"u-in two\"><span class=\"ty\" style=\"--n:34;--d:3.5s;white-space:normal;max-width:none\">A calm bay at sunset, boats resting near the shore</span></span><label>Tags</label><div class=\"u-tags\"><span class=\"a\" style=\"--d:4.3s\">sunset</span><span class=\"a\" style=\"--d:4.4799999999999995s\">seascape</span><span class=\"a\" style=\"--d:4.66s\">golden hour</span><span class=\"a\" style=\"--d:4.84s\">boats</span></div></div></div><div class=\"u-aibtn u-hit\" data-tg=\"1\"><b>✦</b> Suggest with PhotoZone AI</div><div class=\"u-note a\" style=\"--d:5s;position:static;margin-top:10px\"><i></i>Suggestions ready. Edit anything you like.</div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:4%;top:80%\">AI writes captions and alt text</div><div class=\"ptn-pill\" style=\"--d:4.2s;left:26%;top:91%\">Tags suggested from the photo</div>"},{"name":"Galleries","title":"Client galleries","tag":"Proofing, favourites and watermarks","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/galleries/wedding</span></div><div class=\"u-pg\"><div class=\"u-gh\"><div><h4>Anna &amp; Rafi · Wedding</h4><small>Private gallery · password protected</small></div><span class=\"u-pill2 a\" style=\"--d:3.4s\">3 favourites</span></div><div class=\"u-grid g2\"><div class=\"u-th a\" style=\"--d:0.2s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b6270 53%),linear-gradient(180deg,#9fc3df,#9fc3df)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr\" style=\"--d:3s\">♥</em></div><div class=\"u-th a\" style=\"--d:0.35s;background:radial-gradient(circle at 72% 28%,#fff3c2 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#3c4250 53%),linear-gradient(180deg,#e9b58a,#e9b58a)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr on u-hit\" data-tg=\"1\" style=\"--d:2.4s\">♥</em></div><div class=\"u-th a\" style=\"--d:0.5s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4a5a52 53%),linear-gradient(180deg,#a8d5c2,#a8d5c2)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr\" style=\"--d:3.2s\">♥</em></div><div class=\"u-th a\" style=\"--d:0.6499999999999999s;background:radial-gradient(circle at 72% 28%,#ffd6a0 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4b4a66 53%),linear-gradient(180deg,#b9b4e6,#b9b4e6)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr on\" style=\"--d:3.3s\">♥</em></div><div class=\"u-th a\" style=\"--d:0.8s;background:radial-gradient(circle at 72% 28%,#fff 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b4a50 53%),linear-gradient(180deg,#f2c6c0,#f2c6c0)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr on\" style=\"--d:3.4s\">♥</em></div><div class=\"u-th a\" style=\"--d:0.95s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#2f3a4a 53%),linear-gradient(180deg,#bcd6ef,#bcd6ef)\"><em class=\"u-wm\">PhotoZone</em><em class=\"u-hr\" style=\"--d:3.5s\">♥</em></div></div><div class=\"u-bt a\" style=\"--d:3.6s\"><span>Selections go straight to the photographer</span><b class=\"u-gbtn\">Send selection</b></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:40%;top:0%\">Clients pick favourites</div><div class=\"ptn-pill\" style=\"--d:2s;left:4%;top:72%\">Watermark and password</div>"},{"name":"Share","title":"Cloud Share","tag":"Share any file or folder with a private link","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/photos</span></div><div class=\"u-pg\"><div class=\"u-bgd\"><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b6270 53%),linear-gradient(180deg,#9fc3df,#9fc3df)\"></div><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#fff3c2 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#3c4250 53%),linear-gradient(180deg,#e9b58a,#e9b58a)\"></div><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4a5a52 53%),linear-gradient(180deg,#a8d5c2,#a8d5c2)\"></div><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#ffd6a0 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4b4a66 53%),linear-gradient(180deg,#b9b4e6,#b9b4e6)\"></div><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#fff 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b4a50 53%),linear-gradient(180deg,#f2c6c0,#f2c6c0)\"></div><div class=\"u-th a\" style=\"--d:0s;background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#2f3a4a 53%),linear-gradient(180deg,#bcd6ef,#bcd6ef)\"></div></div><div class=\"u-modal a\" style=\"--d:.5s\"><h5>Share “Wedding_selects”</h5><label>Link</label><span class=\"u-in dk\">photozone.link/s/9fk2xq</span><div class=\"u-two\"><div><label>Expires</label><span class=\"u-in dk\">7 days</span></div><div><label>Access</label><span class=\"u-in dk\">Anyone with link</span></div></div><div class=\"u-sw\"><i></i>Require a password</div><div class=\"u-sw\"><i class=\"off\"></i>Allow downloads</div><div class=\"u-row2\"><span class=\"u-gb u-hit\" data-tg=\"1\">Copy link</span></div></div><div class=\"u-toast a\" style=\"--d:3s\"><b>✓ Link copied</b></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1.2s;left:24%;top:0%\">Private link in one click</div><div class=\"ptn-pill\" style=\"--d:2.4s;left:30%;top:88%\">Expiry and password</div>"},{"name":"Team","title":"Teams","tag":"One shared Cloud for your studio","html":"<div class=\"ptn-ui dk\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/cloud/#/team</span></div><div class=\"u-pg\"><div class=\"u-gh\"><div><h4>Studio Team</h4><small>Shared storage · 3 members</small></div><span class=\"u-ob2 u-hit\" data-tg=\"1\">+ Invite member</span></div><div class=\"u-mem\"><div class=\"a\" style=\"--d:0.3s\"><i style=\"background:#d9772b\">S</i><span>Sharif<small>sharif@studio.com</small></span><em>Owner</em></div><div class=\"a\" style=\"--d:0.55s\"><i style=\"background:#4f8f6e\">M</i><span>Maya<small>maya@studio.com</small></span><em>Editor</em></div><div class=\"a\" style=\"--d:0.8s\"><i style=\"background:#6b7bd1\">T</i><span>Tom<small>tom@studio.com</small></span><em>Viewer</em></div><div class=\"a nw\" style=\"--d:3s\"><i style=\"background:#c0446b\">N</i><span>Noor<small>Invite sent</small></span><em>Editor</em></div></div><div class=\"u-card a\" style=\"--d:1.2s\"><h6>Shared storage</h6><div class=\"u-row\"><span>Team Cloud</span><em><s class=\"g\" style=\"--d:1.5s;width:46%\"></s></em></div><div class=\"u-row\"><span>Galleries</span><em><s class=\"g\" style=\"--d:1.7s;width:28%\"></s></em></div></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1.2s;left:38%;top:0%\">Roles for everyone</div><div class=\"ptn-pill\" style=\"--d:2.2s;left:6%;top:84%\">One shared workspace</div>"},{"name":"Ask AI","title":"Ask PhotoZone AI","tag":"Answers about your account, in the site","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/help</span></div><div class=\"u-pg\"><div class=\"u-ch\"><b>✦ Ask PhotoZone AI</b><small>Online</small></div><div class=\"u-msgs\"><div class=\"u-m me a\" style=\"--d:2.6s\">How do I send a gallery to a client?</div><div class=\"u-m bot a\" style=\"--d:3.4s\">Use <b>PhotoZone Transfer</b>: add your files, set a password and expiry, then send the link or QR code.<div class=\"u-src\"><span>Transfer guide</span><span>Client galleries</span></div></div></div><div class=\"u-inp\"><span class=\"u-in\">Ask anything…</span><b class=\"u-send2 u-hit\" data-tg=\"1\">→</b></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:24%;top:0%\">Help that knows PhotoZone</div><div class=\"ptn-pill\" style=\"--d:3.8s;left:34%;top:71%\">Links to the right guide</div>"},{"name":"Analytics","title":"Profile analytics","tag":"See who views and follows your work","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/profile-analytics</span></div><div class=\"u-pg\"><div class=\"u-gh\"><h4>Analytics</h4><div class=\"u-seg\"><span>7 days</span><span class=\"on u-hit\" data-tg=\"1\">30 days</span></div></div><div class=\"u-kp\"><div class=\"a\" style=\"--d:0.3s\"><small>Profile views</small><b>12.4k</b><em>+18%</em></div><div class=\"a\" style=\"--d:0.5s\"><small>Followers</small><b>842</b><em>+9%</em></div><div class=\"a\" style=\"--d:0.7s\"><small>Likes</small><b>3.1k</b><em>+22%</em></div></div><div class=\"u-chart\"><svg viewBox=\"0 0 380 130\" width=\"100%\" height=\"130\"><defs><linearGradient id=\"ptnA\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0b6e5c\" stop-opacity=\".25\"/><stop offset=\"1\" stop-color=\"#0b6e5c\" stop-opacity=\"0\"/></linearGradient></defs><path d=\"M0 100 L40 88 L80 94 L120 70 L160 76 L200 48 L240 58 L280 30 L320 38 L380 14 L380 130 L0 130Z\" fill=\"url(#ptnA)\" class=\"u-ar\"/><path class=\"u-ln2\" d=\"M0 100 L40 88 L80 94 L120 70 L160 76 L200 48 L240 58 L280 30 L320 38 L380 14\" fill=\"none\" stroke=\"#0b6e5c\" stroke-width=\"3\" stroke-linejoin=\"round\" pathLength=\"1\"/></svg></div><div class=\"u-top3\"><h6>Top photos</h6><div class=\"a\" style=\"--d:2.4s\"><i style=\"background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b6270 53%),linear-gradient(180deg,#9fc3df,#9fc3df)\"></i><span>Photo 1</span><b>1840 views</b></div><div class=\"a\" style=\"--d:2.6s\"><i style=\"background:radial-gradient(circle at 72% 28%,#f5b700 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#4a5a52 53%),linear-gradient(180deg,#a8d5c2,#a8d5c2)\"></i><span>Photo 2</span><b>1420 views</b></div><div class=\"a\" style=\"--d:2.8s\"><i style=\"background:radial-gradient(circle at 72% 28%,#fff 0 9%,transparent 10%),linear-gradient(165deg,transparent 52%,#5b4a50 53%),linear-gradient(180deg,#f2c6c0,#f2c6c0)\"></i><span>Photo 3</span><b>1000 views</b></div></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:38%;top:0%\">Views and followers</div><div class=\"ptn-pill\" style=\"--d:3s;left:36%;top:84%\">Your best photos</div>"},{"name":"Clients","title":"Contact and bookings","tag":"Enquiries land in one inbox","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/clients</span></div><div class=\"u-pg\"><div class=\"u-gh\"><h4>Clients</h4><span class=\"u-st\">2 new</span></div><div class=\"u-inb\"><div class=\"a sel\" style=\"--d:0.3s\"><i>A</i><span>Anna R.<small>Wedding · 12 March</small></span><em class=\"new\">New</em></div><div class=\"a\" style=\"--d:0.55s\"><i>K</i><span>Kabir H.<small>Portrait session</small></span><em class=\"new\">New</em></div><div class=\"a\" style=\"--d:0.8s\"><i>S</i><span>Studio Lumen<small>Product shoot quote</small></span><em class=\"replied\">Replied</em></div></div><div class=\"u-card2 a\" style=\"--d:1.2s\"><b>Anna R.</b><p>Hi! Are you free on 12 March for a wedding in Dhaka? Full day, about 200 guests.</p><div class=\"u-qr2\"><span class=\"u-gb u-hit\" data-tg=\"1\">Reply</span><span class=\"u-gb ln\">Send quote</span></div></div><div class=\"u-note a\" style=\"--d:3.2s\"><i></i>Reply sent to Anna R.</div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:24%;top:0%\">Booking requests, organised</div><div class=\"ptn-pill\" style=\"--d:2.6s;left:28%;top:88%\">Reply without leaving the site</div>"},{"name":"Contests","title":"Contests and certificates","tag":"Compete, win and get a verifiable certificate","html":"<div class=\"ptn-ui lt\"><div class=\"u-bar\"><i></i><i></i><i></i><span>photozonegraphy.com/certificates</span></div><div class=\"u-pg\"><div class=\"u-gh\"><div><h4>Street Photography 2026</h4><small>Results announced · 1st place</small></div><span class=\"u-st gold\">Winner</span></div><div class=\"u-cert a\" style=\"--d:2.9s\"><small>PhotoZone Graphy</small><h3>Certificate of Achievement</h3><p>Awarded to</p><b>Maya Rahman</b><p>1st place · Street Photography 2026</p><div class=\"u-seal\"><i>★</i></div><div class=\"u-vf\"><i class=\"u-qr\"></i><span>Verify at<br>photozonegraphy.com/verify</span></div></div><div class=\"u-claim\"><span class=\"u-gb u-hit\" data-tg=\"1\">Claim certificate</span></div></div><svg class=\"u-cur\" viewBox=\"0 0 24 32\" width=\"22\" height=\"30\"><path d=\"M2 2v22l6-5 4 9 5-2-4-9h8z\" fill=\"#111418\" stroke=\"#fff\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/></svg></div><div class=\"ptn-pill\" style=\"--d:1s;left:24%;top:0%\">Win contests</div><div class=\"ptn-pill\" style=\"--d:3.4s;left:30%;top:88%\">Certificate anyone can verify</div>"}];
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
}.ptn-card{max-height:min(95vh,720px);scrollbar-width:none;}
.ptn-card::-webkit-scrollbar,.ptn-body::-webkit-scrollbar{display:none;width:0;height:0;}
.ptn-body{padding:26px 30px 16px 36px;overflow-y:auto;scrollbar-width:none;}
.ptn-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:18px 20px 16px;background:radial-gradient(90% 60% at 30% 8%,#ffeb91 0%,#fbc82a 58%,#f0ac00 100%);}
.ptn-logo{position:relative;z-index:3;display:block;height:22px;width:auto;max-width:150px;align-self:flex-start;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:3px 3px 0 #111418;border:2px solid #111418;}
.ptn-stage{position:relative;z-index:2;flex:1;min-height:330px;margin:4px 0 2px;}
.ptn-sc{position:absolute;inset:0;opacity:0;transition:opacity .22s ease;pointer-events:none;}
.ptn-sc.on{opacity:1;transition-delay:.24s;}
.ptn-name{position:relative;z-index:3;margin:2px 0 12px;text-align:center;}
.ptn-name b{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;background:#111418;color:#fff;font-size:14px;font-weight:800;letter-spacing:-.01em;box-shadow:3px 3px 0 rgba(255,255,255,.55);}
.ptn-name b::before{content:"";width:8px;height:8px;border-radius:50%;background:#f5b700;}
.ptn-name small{display:block;margin-top:8px;font-size:12.5px;font-weight:700;color:#3a2f00;}
.ptn-name .sw{transition:opacity .25s ease;}
.ptn-name .sw.o{opacity:0;}
.ptn-dots{position:relative;z-index:3;display:flex;gap:7px;justify-content:center;}
.ptn-dots button{width:8px;height:8px;padding:0;border:0;border-radius:99px;background:rgba(17,20,24,.3);cursor:pointer;transition:width .3s ease,background .3s ease;}
.ptn-dots button.on{width:24px;background:#111418;}

.ptn-ui{position:absolute;left:50%;top:50%;width:420px;height:510px;border-radius:14px;overflow:hidden;font:600 11px/1.35 "Manrope",system-ui,sans-serif;box-shadow:0 26px 50px -18px rgba(17,20,24,.6),0 0 0 2px #111418;}
.ptn-ui *{box-sizing:border-box;}
.ptn-ui.dk{background:#1b1c1e;color:#e9e9ec;}.ptn-ui.lt{background:#fff;color:#181818;}
.u-bar{height:30px;display:flex;align-items:center;gap:6px;padding:0 12px;background:#2b2d31;}
.lt .u-bar{background:#eceef1;}
.u-bar i{width:8px;height:8px;border-radius:50%;background:#6b7079;}
.u-bar span{margin-left:10px;flex:1;height:18px;border-radius:9px;background:rgba(255,255,255,.09);color:#a3a6ad;font-size:10px;padding:0 10px;line-height:18px;overflow:hidden;white-space:nowrap;}
.lt .u-bar span{background:#fff;color:#6b7079;}
.u-app,.u-tr,.u-hs,.u-cs{position:absolute;top:30px;left:0;right:0;bottom:0;}
.u-app{display:flex;}
.u-side{width:116px;flex:none;padding:10px;background:#202123;border-right:1px solid #303236;position:relative;}
.u-acc{display:flex;gap:7px;align-items:center;padding:6px;border:1px solid #34363a;border-radius:8px;margin-bottom:10px;}
.u-acc b{width:20px;height:20px;border-radius:5px;background:#5b3a22;display:grid;place-items:center;font-size:10px;}
.u-acc span{font-size:9px;line-height:1.2;font-weight:700;}.u-acc small{display:block;color:#8d9097;font-weight:600;}
.u-side p{margin:10px 0 4px;font-size:8.5px;color:#8d9097;}
.u-side u{display:block;text-decoration:none;padding:5px 8px;border-radius:6px;font-size:10.5px;color:#d5d6da;}
.u-side u.on{background:#33353a;color:#fff;}
.u-store{position:absolute;left:10px;right:10px;bottom:12px;font-size:8.5px;color:#a3a6ad;}
.u-store em,.u-toast em,.u-file em,.u-row em{display:block;height:5px;border-radius:3px;background:#34363a;margin-top:5px;overflow:hidden;}
.u-store em s,.u-toast em s,.u-file em s,.u-row em s{display:block;height:100%;border-radius:3px;background:#d9772b;}
.u-store em s{width:6%;}
.u-main{flex:1;padding:12px;min-width:0;position:relative;}
.u-main h4,.u-hh h4,.u-tr h4{margin:0 0 8px;font-size:17px;font-weight:800;}.u-main h4 small{font-size:10px;color:#9a9da3;font-weight:600;margin-left:6px;}
.u-chips{display:flex;gap:5px;margin-bottom:10px;flex-wrap:nowrap;overflow:hidden;}
.u-chips span{padding:4px 8px;border:1px solid #3a3c41;border-radius:6px;font-size:9px;white-space:nowrap;color:#cfd0d4;}.u-chips .on{background:#33353a;color:#fff;}
.u-main h5{margin:0 0 8px;font-size:11.5px;font-weight:800;}.u-main h5 small{color:#9a9da3;font-weight:600;margin-left:4px;}
.u-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}
.u-th{position:relative;height:84px;border-radius:6px;}
.u-tag{position:absolute;left:5px;top:5px;font:800 8px/1 "Manrope",sans-serif;padding:3px 5px;border-radius:4px;background:rgba(17,20,24,.75);color:#fff;font-style:normal;}
.u-play{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;border-radius:50%;background:rgba(17,20,24,.7);}
.u-play::after{content:"";position:absolute;left:8px;top:6px;border:5px solid transparent;border-left:8px solid #fff;}
.u-toast{position:absolute;left:12px;right:12px;bottom:14px;padding:10px 12px;border-radius:10px;background:#2b2d31;border:1px solid #3a3c41;box-shadow:0 12px 24px -10px #000;}
.u-toast b{font-size:10.5px;}

.u-tr{padding:14px 18px;}
.u-tr h4{font-size:19px;margin:0 0 3px;}.u-sub{margin:0 0 10px;font-size:10px;color:#666;font-weight:600;line-height:1.4;}
.u-drop{border:1.5px dashed #cfd3d8;border-radius:12px;padding:12px 10px;text-align:center;margin-bottom:8px;}
.u-drop b{display:block;font-size:12.5px;margin:4px 0 7px;}
.u-up{display:block;margin:0 auto;width:16px;height:16px;border-top:2px solid #0b6e5c;border-left:2px solid #0b6e5c;transform:rotate(45deg) scale(.7);}
.u-btns{display:flex;gap:5px;justify-content:center;}.u-btns span{padding:5px 8px;border:1px solid #d6d9de;border-radius:6px;font-size:9.5px;}
.u-btns .gr{background:#0b6e5c;color:#fff;border-color:#0b6e5c;}
.u-files{display:grid;gap:5px;margin-bottom:8px;}
.u-file{display:grid;grid-template-columns:18px 1fr 90px;gap:8px;align-items:center;padding:6px 8px;border:1px solid #e4e6ea;border-radius:8px;}
.u-file em{margin:0;background:#e6e8ec;}.u-file em s{background:#0b6e5c;}
.u-fi{width:16px;height:16px;border-radius:4px;background:#d8ede7;}.u-fn{font-size:10px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.u-form{display:grid;gap:6px;}.u-form label{display:block;font-size:9px;font-weight:800;margin-bottom:2px;}
.u-in{display:block;padding:6px 8px;border:1px solid #d6d9de;border-radius:6px;font-size:10px;color:#666;}
.u-two{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.u-ck{font-size:10px;display:flex;gap:6px;align-items:center;}.u-ck i{width:11px;height:11px;border-radius:3px;background:#0b6e5c;}
.u-send{position:absolute;left:18px;right:18px;bottom:14px;}
.u-sendbtn{display:block;text-align:center;padding:10px;border-radius:9px;background:#0b6e5c;color:#fff;font-size:12px;font-weight:800;}
.u-done{position:absolute;left:30px;right:30px;top:120px;padding:14px;border-radius:14px;background:#fff;border:2px solid #111418;box-shadow:6px 6px 0 #111418;text-align:center;}
.u-done b{display:block;font-size:14px;margin-bottom:10px;}
.u-done div{display:flex;gap:10px;align-items:center;justify-content:center;}
.u-link{padding:8px 12px;border-radius:8px;background:#eef6f3;color:#0b6e5c;font-size:11px;font-weight:800;}
.u-qr{width:44px;height:44px;border-radius:6px;background:conic-gradient(#111418 25%,#fff 0 50%,#111418 0 75%,#fff 0) 0 0/11px 11px;border:3px solid #111418;}

.u-hs{padding:12px 14px;}
.u-hh{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;}.u-hh h4{margin:0;}
.u-ob{padding:6px 10px;border-radius:7px;background:#d9772b;color:#fff;font-size:10px;font-weight:800;}
.u-tabs{display:flex;gap:14px;border-bottom:1px solid #303236;margin-bottom:10px;font-size:10.5px;color:#a3a6ad;}.u-tabs span{padding:4px 0 7px;}.u-tabs .on{color:#fff;border-bottom:2px solid #fff;}
.u-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:8px;}
.u-stats div,.u-card{padding:9px 10px;border:1px solid #303236;border-radius:9px;background:#202123;}
.u-stats small{display:block;font-size:9px;color:#a3a6ad;}.u-stats b{display:block;font-size:17px;margin-top:2px;}
.u-card{margin-bottom:8px;}.u-card h6{margin:0 0 7px;font-size:9.5px;letter-spacing:.04em;text-transform:uppercase;}
.u-row{display:grid;grid-template-columns:84px 1fr;gap:10px;align-items:center;font-size:10px;margin-bottom:4px;}.u-row em{margin:0;}
.u-map{position:relative;height:82px;border-radius:8px;margin-bottom:7px;background:radial-gradient(circle at 70% 60%,#8fc27a 0 9%,transparent 10%),radial-gradient(circle at 35% 40%,#e8dfc5 0 12%,transparent 13%),#7fb3e8;overflow:hidden;}
.u-pin{position:absolute;left:68%;top:52%;width:10px;height:10px;border-radius:50%;background:#e0525a;border:2px solid #fff;}
.u-ping{position:absolute;left:68%;top:52%;width:10px;height:10px;margin:-0px;border-radius:50%;border:2px solid #e0525a;opacity:0;}
.u-live{position:absolute;left:14px;right:14px;bottom:12px;padding:10px 12px;border-radius:10px;background:#1f6f3f;color:#fff;font-size:11.5px;font-weight:800;display:flex;gap:8px;align-items:center;box-shadow:0 10px 24px -8px #000;}
.u-live i{width:8px;height:8px;border-radius:50%;background:#7dffa0;}

.u-top{display:flex;align-items:center;gap:12px;padding:8px 12px;background:#202123;border-bottom:1px solid #303236;font-size:10.5px;}.u-top b{flex:1;font-size:11.5px;}.u-top .r{color:#a3a6ad;}
.u-pub{padding:5px 11px;border-radius:6px;background:#1b72e8;color:#fff;font-weight:800;}
.u-tab{padding:6px 12px;font-size:10px;background:#1b1c1e;border-bottom:2px solid #1b72e8;display:inline-block;margin:6px 0 0 8px;}
.u-code{padding:10px 8px;font:500 10.5px/1.75 ui-monospace,Menlo,Consolas,monospace;}
.u-ln{display:flex;gap:12px;white-space:nowrap;}.u-ln i{width:14px;text-align:right;color:#585c64;font-style:normal;}
.ty{display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:top;max-width:calc(var(--n) * 1ch);}
.u-code .k{color:#7aa2f7;}.u-code .v{color:#e0af68;}.u-code .s{color:#9ece6a;}
.u-caret{display:inline-block;width:6px;height:12px;background:#fff;margin:4px 0 0 40px;}
.u-exts{display:flex;gap:5px;padding:0 10px;flex-wrap:wrap;}.u-exts span{padding:4px 8px;border-radius:999px;background:#2b2d31;border:1px solid #3a3c41;font-size:9px;}
.u-prev{position:absolute;left:10px;right:10px;bottom:10px;height:168px;border-radius:10px;background:#fff;color:#111418;padding:10px 14px;overflow:hidden;}
.u-prev small{display:block;font-size:8.5px;color:#888;margin-bottom:6px;}
.u-prev h3{margin:0;font-size:25px;line-height:1.02;font-weight:900;letter-spacing:-.03em;}
.u-prev mark{background:#c6ff00;color:#111418;padding:0 4px;}
.u-cur{position:absolute;left:0;top:0;z-index:6;transform:translate(var(--x),var(--y));}
.ptn-pill{position:absolute;z-index:5;padding:8px 14px;border-radius:999px;background:#fff;color:#111418;font:800 12.5px/1 "Manrope",system-ui,sans-serif;box-shadow:0 12px 26px -8px rgba(17,20,24,.5),0 0 0 2px #111418;white-space:nowrap;}

.ptn-sc.on .a{animation:u-in .55s cubic-bezier(.2,.9,.3,1.1) var(--d,0s) both;}
.ptn-sc.on .g{transform-origin:left center;animation:u-grow var(--t,.9s) cubic-bezier(.2,.8,.2,1) var(--d,0s) both;}
.ptn-sc.on .ty{animation:u-type .9s steps(var(--n)) var(--d,0s) both;}
.ptn-sc.on .ptn-pill{animation:u-pill .55s cubic-bezier(.2,.9,.3,1.3) var(--d,0s) both;}
.ptn-sc.on .u-caret{animation:u-blink .8s steps(2,jump-none) infinite;}
.ptn-sc.on .u-ping{animation:u-ping 1.6s ease-out 1s infinite;}
.ptn-sc.on .u-cur{animation:u-cur 1.4s cubic-bezier(.3,.7,.2,1) 1s both;}
.ptn-sc.on .u-ob,.ptn-sc.on .u-pub,.ptn-sc.on .u-sendbtn{animation:u-press .35s ease 2.4s both;}
@keyframes u-in{0%{opacity:0;transform:translateY(10px) scale(.96)}100%{opacity:1;transform:none}}
@keyframes u-grow{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes u-type{0%{max-width:0}100%{max-width:calc(var(--n) * 1ch)}}
@keyframes u-pill{0%{opacity:0;transform:translateY(12px) scale(.8)}100%{opacity:1;transform:none}}
@keyframes u-blink{0%{opacity:1}100%{opacity:0}}
@keyframes u-ping{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(5)}}
@keyframes u-cur{0%{opacity:0;transform:translate(calc(var(--x) + 90px),calc(var(--y) + 110px))}25%{opacity:1}100%{opacity:1;transform:translate(var(--x),var(--y))}}
@keyframes u-press{0%,100%{transform:scale(1)}50%{transform:scale(.92)}}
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
  .ptn-stage{flex:none;min-height:0;aspect-ratio:300/340;margin:0 0 4px;}
  .ptn-body{padding:22px 22px 0;overflow:visible;}
  .ptn-actions{position:sticky;bottom:0;z-index:4;flex-direction:column;margin:12px -22px 0;padding:12px 22px calc(12px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #eee;}
  .ptn-btn-primary,.ptn-btn-ghost{flex:none;width:100%;}
  .ptn-fine{margin:0;padding:12px 0 calc(90px + env(safe-area-inset-bottom));}
}
@media (max-width:560px){.ptn-title{font-size:23px;}}
@media (prefers-reduced-motion:reduce){.ptn-sc .a,.ptn-sc .g,.ptn-sc .ty,.ptn-sc .ptn-pill,.ptn-sc .u-cur,.ptn-sc .u-ping{animation:none !important;}}
.ptn-card{grid-template-columns:360px minmax(0,1fr);max-width:980px;}
@media (max-width:860px){.ptn-card{grid-template-columns:1fr;}}

.u-pg{position:absolute;top:30px;left:0;right:0;bottom:0;padding:14px 16px;}
.u-pg h4{margin:0;font-size:17px;font-weight:800;}.u-pg small{color:#8d9097;font-weight:600;font-size:9.5px;}
.u-pg label{display:block;font-size:9px;font-weight:800;margin:6px 0 2px;}
.lt .u-pg small{color:#777;}
.u-gh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;}.u-gh h4{font-size:16px;}
.u-sp{display:grid;grid-template-columns:150px 1fr;gap:12px;margin:10px 0 12px;}
.u-ph{position:relative;height:200px;border-radius:10px;overflow:hidden;}
.u-scan{position:absolute;left:0;right:0;top:0;height:3px;background:#0b6e5c;box-shadow:0 0 14px 3px rgba(11,110,92,.6);opacity:0;}
.u-in.two{min-height:44px;line-height:1.35;}
.u-tags{display:flex;flex-wrap:wrap;gap:5px;}.u-tags span{padding:4px 8px;border-radius:999px;background:#e5f3ee;color:#0b6e5c;font-size:9.5px;font-weight:800;}
.u-aibtn{display:flex;gap:7px;align-items:center;justify-content:center;padding:11px;border-radius:10px;background:#111418;color:#fff;font-size:12px;font-weight:800;}.u-aibtn b{color:#c6ff00;}
.u-note{position:absolute;left:16px;right:16px;bottom:14px;padding:9px 12px;border-radius:9px;background:#e5f3ee;color:#0b5a4a;font-size:10.5px;font-weight:800;display:flex;gap:8px;align-items:center;}
.u-note i{width:8px;height:8px;border-radius:50%;background:#0b6e5c;}
.u-pill2{padding:5px 9px;border-radius:999px;background:#33353a;color:#fff;font-size:9.5px;font-weight:800;white-space:nowrap;}
.u-grid.g2{grid-template-columns:repeat(3,1fr);gap:7px;}.g2 .u-th{height:104px;}
.u-wm{position:absolute;inset:0;display:grid;place-items:center;font:800 11px "Manrope",sans-serif;color:rgba(255,255,255,.55);transform:rotate(-24deg);font-style:normal;letter-spacing:.14em;}
.u-hr{position:absolute;right:6px;bottom:6px;width:22px;height:22px;border-radius:50%;background:rgba(17,20,24,.6);color:#fff;font-style:normal;font-size:12px;display:grid;place-items:center;}
.u-hr.on{background:#e0525a;}
.u-bt{position:absolute;left:16px;right:16px;bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:9.5px;color:#a3a6ad;}
.u-gbtn,.u-gb{padding:8px 12px;border-radius:8px;background:#fff;color:#111418;font-size:10.5px;font-weight:800;white-space:nowrap;display:inline-block;}
.u-bgd{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;opacity:.35;filter:blur(1px);}.u-bgd .u-th{height:96px;}
.u-modal{position:absolute;left:34px;right:34px;top:78px;padding:14px;border-radius:14px;background:#26272a;border:1px solid #3a3c41;box-shadow:0 22px 40px -12px #000;}
.u-modal h5{margin:0 0 4px;font-size:13px;font-weight:800;}.u-modal label{color:#a3a6ad;}
.u-in.dk{background:#1b1c1e;border-color:#3a3c41;color:#e9e9ec;}
.u-sw{display:flex;gap:8px;align-items:center;font-size:10px;margin-top:8px;}.u-sw i{width:24px;height:13px;border-radius:99px;background:#0b8f73;position:relative;}
.u-sw i::after{content:"";position:absolute;right:2px;top:2px;width:9px;height:9px;border-radius:50%;background:#fff;}.u-sw i.off{background:#4a4c52;}.u-sw i.off::after{right:auto;left:2px;}
.u-row2{margin-top:12px;display:flex;justify-content:flex-end;}.u-row2 .u-gb{background:#0b8f73;color:#fff;}
.u-ob2{padding:6px 10px;border-radius:7px;background:#0b8f73;color:#fff;font-size:10px;font-weight:800;white-space:nowrap;}
.u-mem{display:grid;gap:6px;margin-bottom:8px;}
.u-mem div{display:grid;grid-template-columns:30px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid #303236;border-radius:9px;background:#202123;}
.u-mem i{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;color:#fff;}
.u-mem span{font-size:11px;font-weight:800;}.u-mem small{display:block;font-size:9px;color:#8d9097;}
.u-mem em{font-style:normal;padding:3px 8px;border-radius:99px;background:#33353a;font-size:9px;}
.u-mem .nw{border-style:dashed;}
.u-ch{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:#111418;color:#fff;font-size:12px;}.u-ch small{color:#7dffa0 !important;}
.u-msgs{display:grid;gap:8px;padding:12px 0;}
.u-m{max-width:80%;padding:9px 11px;border-radius:12px;font-size:10.5px;line-height:1.45;font-weight:600;}
.u-m.me{justify-self:end;background:#0b6e5c;color:#fff;border-bottom-right-radius:3px;}.u-m.bot{background:#f0f2f4;border-bottom-left-radius:3px;max-width:88%;}
.u-src{display:flex;gap:5px;margin-top:7px;}.u-src span{padding:3px 8px;border-radius:99px;background:#fff;border:1px solid #d6d9de;font-size:9px;font-weight:800;color:#0b6e5c;}
.u-inp{position:absolute;left:16px;right:16px;bottom:14px;display:flex;gap:7px;}.u-inp .u-in{flex:1;padding:9px 10px;}
.u-send2{width:34px;border-radius:8px;background:#0b6e5c;color:#fff;display:grid;place-items:center;font-size:14px;}
.u-seg{display:flex;border:1px solid #d6d9de;border-radius:8px;overflow:hidden;font-size:9.5px;}.u-seg span{padding:5px 9px;}.u-seg .on{background:#111418;color:#fff;}
.u-kp{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:10px;}
.u-kp div{padding:8px 9px;border:1px solid #e4e6ea;border-radius:9px;}.u-kp small{display:block;font-size:9px;}.u-kp b{display:block;font-size:17px;margin:1px 0;}.u-kp em{font-style:normal;font-size:9.5px;color:#0b6e5c;font-weight:800;}
.u-chart{border:1px solid #e4e6ea;border-radius:10px;padding:8px;margin-bottom:10px;}
.u-top3 h6{margin:0 0 6px;font-size:9.5px;text-transform:uppercase;letter-spacing:.04em;}
.u-top3 div{display:grid;grid-template-columns:34px 1fr auto;gap:9px;align-items:center;padding:4px 0;font-size:10.5px;}.u-top3 i{height:26px;border-radius:5px;}.u-top3 b{font-size:10px;}
.u-st{padding:4px 9px;border-radius:99px;background:#111418;color:#fff;font-size:9.5px;font-weight:800;white-space:nowrap;}.u-st.gold{background:#f5b700;color:#111418;}
.u-inb{display:grid;gap:6px;margin-bottom:10px;}
.u-inb div{display:grid;grid-template-columns:28px 1fr auto;gap:9px;align-items:center;padding:7px 9px;border:1px solid #e4e6ea;border-radius:9px;}.u-inb .sel{border-color:#111418;background:#f6f7f8;}
.u-inb i{width:26px;height:26px;border-radius:50%;background:#d8ede7;color:#0b6e5c;display:grid;place-items:center;font-style:normal;font-weight:800;}
.u-inb span{font-size:11px;font-weight:800;}.u-inb small{display:block;font-size:9px;}
.u-inb em{font-style:normal;font-size:9px;padding:3px 8px;border-radius:99px;font-weight:800;}.u-inb .new{background:#fde8c8;color:#8a4b00;}.u-inb .replied{background:#e5f3ee;color:#0b6e5c;}
.u-card2{padding:12px;border:1px solid #e4e6ea;border-radius:12px;}.u-card2 b{font-size:12px;}.u-card2 p{margin:5px 0 10px;font-size:10.5px;line-height:1.5;color:#555;}
.u-qr2{display:flex;gap:6px;}.u-gb.ln{background:#fff;border:1px solid #d6d9de;}.lt .u-gb{background:#0b6e5c;color:#fff;}.lt .u-gb.ln{background:#fff;color:#111418;}
.u-cert{margin:6px 6px 0;padding:14px 16px 12px;border:3px double #b8860b;border-radius:8px;text-align:center;background:linear-gradient(#fffdf5,#fff7dc);position:relative;}
.u-cert small{color:#8a6a10 !important;letter-spacing:.14em;text-transform:uppercase;font-size:8.5px;}
.u-cert h3{margin:4px 0 8px;font-size:17px;font-weight:900;font-family:Georgia,serif;}.u-cert p{margin:2px 0;font-size:9.5px;color:#666;}.u-cert b{display:block;font-size:19px;font-family:Georgia,serif;margin:2px 0 4px;}
.u-seal{width:38px;height:38px;border-radius:50%;margin:8px auto 4px;background:radial-gradient(#f5b700,#c68a00);display:grid;place-items:center;color:#fff;box-shadow:0 0 0 3px #fff3c2;}.u-seal i{font-style:normal;font-size:16px;}
.u-vf{display:flex;gap:8px;align-items:center;justify-content:center;font-size:8.5px;color:#666;text-align:left;}.u-vf .u-qr{width:28px;height:28px;border-width:2px;background-size:7px 7px;}
.u-claim{position:absolute;left:16px;right:16px;bottom:14px;display:flex;justify-content:center;}.u-claim .u-gb{padding:10px 22px;font-size:12px;}
.u-fade{opacity:.14;}
.ptn-sc.on .u-fade{animation:u-dimin .5s ease 3.1s both;}
.ptn-sc.on .u-hit{animation:u-press .35s ease 2.4s both;}
.ptn-sc.on .u-scan{animation:u-scan 1.6s ease-in-out 2.4s both;}
.ptn-sc.on .u-ln2{stroke-dasharray:1;animation:u-draw 1.8s ease .5s both;}
.ptn-sc.on .u-ar{animation:u-in 1s ease 1.6s both;}
.ptn-sc.on .u-cert{animation:u-stamp .6s cubic-bezier(.2,.9,.3,1.2) 2.9s both;}
.u-ln2{stroke-dasharray:1;}
.u-cert{opacity:1;}
@keyframes u-dimin{0%{opacity:1}100%{opacity:.14}}
@keyframes u-scan{0%{opacity:1;top:0}100%{opacity:0;top:100%}}
@keyframes u-draw{0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}
@keyframes u-stamp{0%{opacity:0;transform:scale(1.25) rotate(3deg)}100%{opacity:1;transform:none}}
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
      '<div class="ptn-stage">' + SCENES.map(function (s, i) { return '<div class="ptn-sc" data-i="' + i + '">' + s.html + '</div>'; }).join('') + '</div>' +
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
    // the demo screens are 440 x 540; scale them to the panel
    function aim() { ov.querySelectorAll('.ptn-ui').forEach(function (u) { var t = u.querySelector('[data-tg]'), c = u.querySelector('.u-cur'); if (!t || !c) return; var x = t.offsetWidth / 2, y = t.offsetHeight / 2, e = t; while (e && e !== u) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } c.style.setProperty('--x', Math.round(x - 2) + 'px'); c.style.setProperty('--y', Math.round(y - 2) + 'px'); }); }
    function fit() { aim(); var st = ov.querySelector('.ptn-stage'), k = Math.min(st.clientWidth / 420, st.clientHeight / 510) * 0.97; ov.querySelectorAll('.ptn-ui').forEach(function (u) { u.style.transform = 'translate(-50%,-50%) scale(' + k + ') rotate(-1.5deg)'; }); }
    window.addEventListener('resize', fit);
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function go(i) {
      cur = (i + scenes.length) % scenes.length; aim();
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
      window.removeEventListener('resize', fit);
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
    document.body.appendChild(ov); document.body.classList.add('ptn-lock'); fit(); go(0);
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
