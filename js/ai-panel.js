/*! PhotoZone AI panel v2 (host at https://cdn.photozonegraphy.com/js/ai-panel.js)
 * Loaded by navbar.js the first time someone opens the AI. Plain white panel, no dependencies except /ai-search/chat-markdown.js (marked).
 * navbar.js hands it a context object (see PATCHES.md, patch N1). Same sessionStorage key and shape as the old panel.
 */
(function () {
    'use strict';
    if (window.PZGAI) return;

    var CSS = `
.pza,.pza *{box-sizing:border-box}
.pza{--ink:#14181d;--mute:#667079;--line:#e3e7eb;--soft:#f5f7f9;--acc:#6b4bff;--n1:#7c5cff;--n2:#22b8f0;--n3:#19c37d;--n4:#ff5fa8;--bad:#b42318;position:fixed;top:var(--pz-h,64px);right:0;bottom:0;width:420px;max-width:100vw;z-index:90;display:flex;flex-direction:column;background:radial-gradient(120% 55% at 100% 0,rgba(124,92,255,.08),transparent 60%),radial-gradient(90% 45% at 0 0,rgba(34,184,240,.06),transparent 55%),#fff;color:var(--ink);border-left:1px solid var(--line);font:14px/1.55 var(--pz-font,Geist,Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);-webkit-font-smoothing:antialiased}
.pza[hidden],.pza [hidden]{display:none!important}
.pza button,.pza input,.pza textarea{font:inherit;color:inherit}
.pza a{color:var(--acc)}
.pza button:focus-visible,.pza input:focus-visible,.pza a:focus-visible,.pza summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
@media(min-width:1024px){html.pz-ai-open{--pzai-w:clamp(420px,var(--pz-chat-width,420px),min(680px,60vw))}html.pz-ai-open body{padding-right:var(--pzai-w);overflow-x:clip}html.pz-ai-anim body{transition:padding-right .3s ease}html.pz-ai-open .pza{width:var(--pzai-w)}.pza-grip{display:block;position:absolute;inset:0 auto 0 0;width:6px;z-index:4;cursor:ew-resize;touch-action:none}.pza-grip:hover,.pza-grip:focus-visible{background:var(--acc);opacity:.35}}
.pza-grip{display:none}
@media(max-width:767.98px){.pza{top:0;width:100%;height:100dvh;z-index:9004;border-left:0}html.pz-ai-open{overflow:hidden}.pza-top{padding-top:calc(12px + env(safe-area-inset-top))}}
.pza-top{display:flex;align-items:center;gap:4px;padding:12px 10px 12px 18px;border-bottom:1px solid var(--line);background:#fff}
.pza-ttl{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.pza-logo{display:block;height:22px;width:auto;max-width:170px;object-fit:contain;object-position:left}.pza-ttl small{display:flex;align-items:center;gap:6px;color:var(--mute);font-size:12.5px;line-height:1.3}.pza-ttl small:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--acc)}
.pza-ib{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:10px;background:none;color:var(--mute);cursor:pointer}.pza-ib:hover{background:var(--soft);color:var(--ink)}.pza-ib.on{background:var(--soft);color:var(--ink)}
.pza-btn{height:32px;padding:0 12px;border:1px solid #cfd5db;border-radius:9px;background:#fff;cursor:pointer;font-size:13px;white-space:nowrap}
.pza-btn:hover{background:var(--soft)}.pza-btn.on{background:var(--soft);border-color:#afb8c1}.pza-btn.danger{color:var(--bad)}.pza-btn.danger.is-sure{background:#fdeceb;border-color:#f0b4af}
.pza-btn.sm{height:30px;padding:0 10px;font-size:12.5px}
.pza-banner{padding:9px 18px;background:var(--soft);border-bottom:1px solid var(--line);font-size:13px;color:var(--mute)}
.pza-body{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:20px 18px 10px}.pza-body::-webkit-scrollbar{width:8px}.pza-body::-webkit-scrollbar-thumb{background:#d5dae0;border-radius:8px}

.pza-chips{display:grid;gap:8px}
.pza-chip{display:block;box-shadow:0 1px 0 rgba(20,24,29,.04);width:100%;text-align:left;padding:11px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;font-size:14px}
.pza-chip:hover{background:var(--soft);border-color:#cfd5db}.pza-chip small{display:block;color:var(--mute);font-size:12px}
.pza-human{margin-top:2px;margin-bottom:6px;border-color:var(--acc);color:var(--acc);font-weight:600}.pza-human small{font-weight:400}
.pza-turn{margin:0 0 24px}
.pza-q{margin:0 0 12px auto;max-width:88%;width:fit-content;padding:9px 14px;border-radius:16px 16px 5px 16px;background:linear-gradient(135deg,var(--n1),#5d7cff 55%,var(--n2));color:#fff;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:0 10px 22px -12px rgba(124,92,255,.8)}
.pza-who{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:12.5px;font-weight:650;color:var(--ink)}.pza-who:before{content:"";flex:none;width:24px;height:24px;border-radius:50%;background:var(--acc) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18'/%3E%3C/svg%3E") center/14px no-repeat}
.pza-note-label{margin:0 0 8px;padding:0;font-size:12.5px;color:#b45309}
.pza-md{overflow-wrap:anywhere;font-size:14.5px;line-height:1.65}
.pza-md>*:first-child{margin-top:0}.pza-md p,.pza-md ul,.pza-md ol{margin:.6em 0}.pza-md ul{list-style:disc outside;padding-left:1.3em}.pza-md ol{list-style:decimal outside;padding-left:1.4em}.pza-md li{display:list-item;margin:.25em 0}
.pza-md :is(h2,h3,h4,h5){margin:1em 0 .3em;font-weight:650;line-height:1.3;font-size:15px}.pza-md code{padding:1px 5px;border-radius:5px;background:var(--soft);font-size:.9em}.pza-md pre{overflow:auto;padding:11px 13px;border-radius:10px;background:var(--soft)}
.pza-md a{font-weight:600;text-decoration:underline;text-underline-offset:2px}.pza-md blockquote{margin:.6em 0;padding-left:12px;border-left:3px solid var(--line);color:var(--mute)}
.pza-tbl{max-width:100%;overflow-x:auto;margin:.7em 0}.pza-tbl table{width:100%;border-collapse:collapse;font-size:13.5px}.pza-tbl th,.pza-tbl td{padding:7px 9px;border:1px solid var(--line);text-align:left;vertical-align:top}.pza-tbl th{background:var(--soft);font-weight:650}
.pza-media{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.pza-media:has(>:only-child){grid-template-columns:minmax(0,min(240px,100%))}.pza-media:has(>:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
.pza-mc{display:flex;flex-direction:column;min-width:0;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--soft)}
.pza-mc img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}.pza-mc.cert img{object-fit:contain;background:#fff}
.pza-mc strong,.pza-mc small{padding:3px 8px;overflow-wrap:anywhere;line-height:1.35}.pza-mc strong{font-size:12px}.pza-mc small{font-size:11px;color:var(--mute);padding-bottom:7px}
.pza-src{margin:10px 0 0;font-size:12.5px;color:var(--mute)}.pza-src a{margin-right:10px}
.pza-act{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:8px}
.pza-act button{border:0;background:none;padding:4px 8px;border-radius:7px;color:var(--mute);font-size:12.5px;cursor:pointer}.pza-act button:hover{background:var(--soft);color:var(--ink)}.pza-act button.on{color:var(--acc);font-weight:650}
.pza-act span{font-size:12.5px;color:var(--mute)}
.pza-fb{display:flex;gap:6px;align-items:center;margin-top:6px}.pza-fb input{flex:1;min-width:0;height:32px;padding:0 10px;border:1px solid #cfd5db;border-radius:9px;font-size:13px}
.pza-fu{display:grid;gap:6px;margin:12px 0 0}.pza-fu button{text-align:left;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:#fff;cursor:pointer;font-size:13px}.pza-fu button:hover{background:var(--soft)}
.pza-status{padding:4px 0;font-size:13.5px;color:var(--mute)}.pza-status div{margin:2px 0}.pza-status div:last-child{color:var(--ink)}.pza-status div:last-child::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:pzaDots 1.2s steps(4) infinite}
@keyframes pzaDots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.pza-err{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:8px 0;padding:10px 12px;border-radius:10px;background:#fdeceb;color:#8d2a20;font-size:13.5px}
.pza-card{margin:10px 0 18px;padding:16px;border:1px solid var(--line);border-radius:12px}.pza-card b{display:block;font-size:15px;margin-bottom:4px}.pza-card p{margin:0 0 6px;color:var(--mute)}.pza-card .go{display:inline-block;margin-top:6px;padding:8px 14px;border-radius:9px;background:var(--acc);color:#fff!important;text-decoration:none;font-weight:650}
.pza-foot{padding:10px 16px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:#fff}
.pza-tools{position:relative;display:inline-block;margin-bottom:8px}
.pza-tmenu{display:none;position:absolute;left:0;bottom:100%;width:300px;max-width:calc(100vw - 28px);padding:12px;border:1px solid var(--line);border-radius:12px;background:#fff;box-shadow:0 14px 40px rgba(20,24,29,.16);z-index:5}
.pza-tools:hover .pza-tmenu,.pza-tools:focus-within .pza-tmenu,.pza-tools.open .pza-tmenu{display:block}
.pza-tmenu:before{content:"";position:absolute;left:0;right:0;bottom:-8px;height:8px}


.pza-cnt{min-height:14px;margin:2px 4px 0;text-align:right;font-size:11.5px;color:var(--mute)}.pza-cnt.hot{color:var(--bad)}
.pza-fine{margin:4px 0 0;text-align:center;font-size:11.5px;color:#8a929b}
.pza-lock{padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);font-size:13px}.pza-lock b{display:block}.pza-lock button{margin-top:6px}
.pza-tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin:0 0 14px}
.pza-tab{border:0;background:none;padding:9px 12px;cursor:pointer;color:var(--mute);border-bottom:2px solid transparent;margin-bottom:-1px;font-size:13.5px}.pza-tab.on{color:var(--ink);font-weight:650;border-bottom-color:var(--acc)}
.pza-set h4{margin:18px 0 6px;font-size:13px;font-weight:650}.pza-fineprint{margin:4px 0 0;font-size:12.5px;color:var(--mute)}
.pza-sw{display:flex;gap:10px;align-items:flex-start;padding:7px 0;cursor:pointer}.pza-sw input{margin-top:3px;width:16px;height:16px;accent-color:var(--acc);flex:none}.pza-sw b{display:block;font-weight:600;font-size:13.5px}.pza-sw small{display:block;color:var(--mute);font-size:12.5px;line-height:1.4}
.pza-sent{margin-top:10px;padding:11px 13px;border:1px solid var(--line);border-radius:10px;background:var(--soft);font-size:13px}.pza-sent dl{margin:6px 0 0;display:grid;grid-template-columns:auto 1fr;gap:2px 12px}.pza-sent dt{color:var(--mute)}.pza-sent dd{margin:0;overflow-wrap:anywhere}
.pza-more{margin-top:8px}.pza-more summary{cursor:pointer;color:var(--acc);font-size:13px}
.pza-rad{display:flex;gap:6px;flex-wrap:wrap}.pza-rad button{padding:7px 12px;border:1px solid #cfd5db;border-radius:9px;background:#fff;cursor:pointer;font-size:13px}.pza-rad button.on{background:var(--soft);border-color:var(--acc);font-weight:650}
.pza-find{width:100%;height:38px;padding:0 12px;border:1px solid #cfd5db;border-radius:10px;margin:8px 0}
.pza-grp{margin:14px 0 4px;font-size:12.5px;font-weight:650;color:var(--mute)}
.pza-row{display:flex;gap:4px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}.pza-row .t{flex:1;min-width:0;text-align:left;border:0;background:none;cursor:pointer;padding:2px 0}.pza-row .t b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pza-row .t small{color:var(--mute);font-size:12px}
.pza-use{padding:14px;border:1px solid var(--line);border-radius:12px}.pza-use b{font-size:18px;display:block;margin-bottom:8px}
.pza-meter{height:8px;border-radius:4px;background:#e4e8ec;overflow:hidden}.pza-meter i{display:block;height:100%;background:var(--acc)}
.pza-chart{width:100%;height:auto;display:block;margin-top:6px}.pza-chart text{font-size:9px;fill:#667079}
.pza-legend{display:flex;gap:14px;font-size:12px;color:var(--mute);margin-top:4px}.pza-legend i{display:inline-block;width:9px;height:9px;margin-right:5px;border-radius:2px}
.pza{--orb:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='url(%23g)' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cdefs%3E%3ClinearGradient id='g' gradientUnits='userSpaceOnUse' x1='3' y1='3' x2='21' y2='21'%3E%3Cstop offset='0' stop-color='%237c5cff'/%3E%3Cstop offset='.5' stop-color='%2322b8f0'/%3E%3Cstop offset='1' stop-color='%2319c37d'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18'/%3E%3C/svg%3E")}
@keyframes pzaSpin{to{transform:rotate(360deg)}}@keyframes pzaIn{to{opacity:1;transform:none}}@keyframes pzaGlow{50%{opacity:.62}}@keyframes pzaFloat{50%{transform:translateY(-4px)}}
.pza-top{gap:10px;padding:14px 8px 10px 16px;border-bottom:0;background:transparent}
.pza-orb{flex:none;width:32px;height:32px;border-radius:11px;background:#fff var(--orb) center/19px no-repeat;box-shadow:0 0 0 1px rgba(124,92,255,.2),0 8px 18px -8px rgba(124,92,255,.75)}
.pza-orb.big{width:46px;height:46px;margin-bottom:14px;border-radius:15px;background-size:26px;animation:pzaFloat 5s ease-in-out infinite}
.pza-ttl{gap:1px}.pza-ttl b{font-size:15px;font-weight:700;letter-spacing:-.01em;line-height:1.2}.pza-ttl small{font-size:12px;color:var(--mute)}.pza-ttl small:before{display:none}
.pza-ib{border-radius:50%}
.pza-body{padding:6px 16px 10px}
.pza-hello{padding:4px 2px 0;margin:0}.pza-hello h2{margin:0 0 6px;font-size:26px;line-height:1.15;letter-spacing:-.03em;font-weight:700;color:var(--ink)}
.pza-nm{background:linear-gradient(100deg,var(--n1),var(--n2) 65%,var(--n3));-webkit-background-clip:text;background-clip:text;color:transparent}
.pza-hello p{margin:0;color:var(--mute);font-size:14px}
.pza-sec{margin:22px 2px 8px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#98a0ad}
.pza-hello .pza-chips,.pza-hello .pza-qa{margin-top:0}
.pza-qa{display:grid;gap:8px}
.pza-chip{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px 11px 13px;border:1px solid var(--line);border-radius:13px;background:rgba(255,255,255,.72);box-shadow:none;font-size:13.5px;line-height:1.35;text-align:left;cursor:pointer;transition:transform .15s,border-color .15s,background .15s,box-shadow .15s}
.pza-chip:after{content:"";flex:none;margin-left:auto;width:14px;height:14px;opacity:0;transform:translateX(-5px);transition:opacity .15s,transform .15s;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b4bff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M7 17 17 7M8 7h9v9'/%3E%3C/svg%3E") center/14px no-repeat}
.pza-chip:hover{transform:translateY(-1px);border-color:#cdbfff;background:#fff;box-shadow:0 10px 24px -16px rgba(124,92,255,.8)}.pza-chip:hover:after{opacity:1;transform:none}
.pza-chip small,.pza-tag{display:inline-block;flex:none;margin:0;padding:1px 7px;border-radius:999px;background:#f1edff;color:var(--acc);font-size:11px;font-weight:650}
.pza-human{margin-top:14px;border-color:#cdbfff;color:var(--acc);font-weight:600}.pza-human small{background:none;padding:0;color:var(--mute);font-weight:400}
.pza-stuck{display:block;margin-top:18px;border-left:3px solid var(--n4);background:#fff}.pza-stuck:after{display:none}.pza-stuck b{display:block;font-size:13.5px;color:var(--ink)}.pza-stuck span{display:block;margin-top:2px;color:var(--mute);font-size:12.5px}.pza-stuck em{display:inline-block;margin-top:6px;font-style:normal;font-weight:650;font-size:12.5px;color:var(--acc)}
.pza-who{font-size:12.5px}.pza-who:before{width:22px;height:22px;border-radius:8px;background:#fff var(--orb) center/14px no-repeat;box-shadow:0 0 0 1px rgba(124,92,255,.2),0 4px 10px -4px rgba(124,92,255,.6)}
.pza-q{border-radius:18px 18px 5px 18px;box-shadow:0 8px 18px -12px rgba(124,92,255,.8)}
.pza-status{position:relative;min-height:28px;padding:6px 0 6px 30px}.pza-status:before{content:"";position:absolute;left:2px;top:8px;width:17px;height:17px;border-radius:50%;background:conic-gradient(from 0deg,var(--n1),var(--n2),var(--n3),var(--n4),var(--n1));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));animation:pzaSpin .9s linear infinite;will-change:transform}
.pza-new .pza-md>*{opacity:0;transform:translateY(6px);animation:pzaIn .4s cubic-bezier(.22,1,.36,1) forwards}.pza-new .pza-md>:nth-child(2){animation-delay:.05s}.pza-new .pza-md>:nth-child(3){animation-delay:.1s}.pza-new .pza-md>:nth-child(4){animation-delay:.15s}.pza-new .pza-md>:nth-child(5){animation-delay:.2s}.pza-new .pza-md>:nth-child(n+6){animation-delay:.25s}
.pza-used{margin:8px 0 0;font-size:12px;color:var(--acc)}
.pza-acts{display:grid;gap:8px;margin-top:10px}.pza-act{padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff}.pza-act b{display:block;font-size:13.5px}.pza-act span{display:block;margin-top:2px;color:var(--mute);font-size:12.5px}.pza-act-r{display:flex;gap:8px;margin-top:8px}.pza-abtn{height:30px;padding:0 12px;border:0;border-radius:999px;background:var(--acc);color:#fff;font-size:12.5px;cursor:pointer}.pza-abtn.ghost{background:#f3f4f8;color:#4a5160}.pza-abtn:disabled{opacity:.5;cursor:default}.pza-act-m{margin:6px 0 0;font-size:12.5px;color:var(--acc)}
.pza-act .pza-abtn{background:var(--acc)!important;color:#fff!important;font-weight:600}.pza-act .pza-abtn.ghost{background:#f3f4f8!important;color:#4a5160!important;font-weight:500}
.pza .pza-photo-row{display:flex;align-items:center;gap:6px;margin:0 0 8px;flex-wrap:wrap}
.pza .pza-photo-row button,.pza .pza-photo-action{display:inline-flex;align-items:center;gap:6px;padding:7px 10px;border-radius:12px;font-size:13px;line-height:18px;font-weight:600;color:#5141b8;background:#f1efff;border:1px solid #e3ddff;cursor:pointer}
.pza .pza-photo-row button+button{background:transparent;color:#515f75;border-color:transparent;margin-left:auto;font-size:12px}
.pza .pza-photo-row button:hover,.pza .pza-photo-action:hover{background:#e8e5ff;color:#4235b7}
.pza .pza-photo-row button.pza-askimg{background:#f1efff;color:#5141b8;border:1px solid #e3ddff;margin-left:0;font-size:13px}
.pza .pza-photo-row button.pza-askimg:hover{background:#e8e5ff;color:#4235b7}
.pza-imgcard{display:flex;gap:12px;align-items:flex-start;padding:10px;border:1px solid #e3ddff;background:#faf9ff;border-radius:14px;margin:6px 0}
.pza-imgcard img{width:92px;height:92px;object-fit:cover;border-radius:10px;flex:none;background:#eee}
.pza-imgside{min-width:0;flex:1}.pza-imgttl{margin:0 0 6px;font-weight:600;font-size:13px}
.pza-imgchips{display:flex;flex-wrap:wrap;gap:6px}.pza-imgchips button{padding:6px 10px;border-radius:999px;border:1px solid #e3ddff;background:#fff;color:#5141b8;font-size:12.5px;font-weight:600;cursor:pointer}
.pza-imgchips button:hover:not(:disabled){background:#e8e5ff}.pza-imgchips button:disabled,.pza-imgcustom button:disabled{opacity:.5;cursor:default}
.pza-imgcustom{display:flex;gap:6px;margin-top:8px}.pza-imgcustom input{flex:1;min-width:0;height:32px;border:1px solid #d9d4f5;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;background:#fff;color:inherit}
.pza-imgnote{margin:6px 0 0;font-size:11.5px;color:#6b7280}
.pza .pza-photo-rail{display:flex;gap:7px;overflow:auto;align-items:center;padding:0 0 6px}
.pza .pza-photo-rail:empty,.pza .pza-photo-action[hidden]{display:none}
.pza .pza-photo-rail button{border:1px solid #dbe2ee;padding:0;width:52px;height:52px;flex:none;border-radius:11px;position:relative;overflow:hidden;background:#eff2fb;color:#5748b7;cursor:pointer;font-size:11px}
.pza .pza-photo-rail img{width:100%;height:100%;object-fit:cover}
.pza .pza-photo-rail button:after{content:'×';position:absolute;top:2px;right:2px;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#17203cc9;color:white;font-size:15px}
.pza .pza-photo-actions{display:flex;flex-wrap:wrap;gap:7px;min-width:0;margin-top:8px}
.pza .pza-photo-actions[hidden],.pza .pza-start[hidden]{display:none}
.pza .pza-photo-action{white-space:normal;text-align:left;max-width:100%;border-radius:12px;font-size:12px;background:white;border:1px solid #dbdff5}
.pza .pza-photo-action:first-child,.pza .pza-choice .primary{background:linear-gradient(115deg,#6451d9,#196eb6);border-color:transparent;color:white}
.pza .pza-photo-action:first-child:hover,.pza .pza-choice .primary:hover{color:white;filter:brightness(.95)}
.pza .pza-photo-ready{display:grid;gap:6px;margin:12px 0;padding:16px;border:1px solid #dde1f7;border-radius:18px 18px 18px 5px;background:linear-gradient(125deg,#f3efff,#f2faff);font-size:13px;line-height:1.5;color:#485674;overflow-wrap:anywhere}
.pza [data-new]:disabled,.pza [data-gear]:disabled{visibility:hidden}
.pza .pza-photo-ready b{color:#202e50;font-size:15px}
.pza .pza-photo-rail{flex-wrap:wrap;overflow:visible;gap:6px}
.pza .pza-photo-rail button{width:44px;height:44px}
.pza .pza-photo-rail button.pza-rest{font-size:13px}
.pza .pza-photo-rail .pza-rest:after{display:none}
.pza .pza-photo-rail button.unselected{opacity:.45}
.pza .pza-choice{display:grid;gap:13px;padding:22px 18px;margin:clamp(0px,7vh,64px) 0 12px;color:#253352;background:linear-gradient(150deg,#f2efff,#fff 47%,#f5fbff);border:1px solid #dfe4f7;border-radius:22px;box-shadow:0 8px 32px #3943820c}
.pza .pza-choice h2{font-size:21px;line-height:1.25;margin:0;color:#192643}
.pza .pza-choice p{margin:0;font-size:14px;line-height:1.55}
.pza .pza-choice small,.pza .pza-fields{color:#546482;font-size:13px;line-height:1.45}
.pza .pza-fields{background:#f2f5fc;border-radius:12px;padding:10px 12px}
.pza .pza-choice button,.pza .pza-choice a{border:1px solid #d7deef;background:#fff;color:#394979;border-radius:13px;padding:12px 8px;font-size:14px;font-weight:600;text-align:center;text-decoration:none;cursor:pointer}
.pza .pza-choice button:disabled{opacity:.65}
.pza *{scrollbar-width:none}
.pza *::-webkit-scrollbar{display:none}
.pza .pza-photo-card{display:block;min-width:0;margin:8px 0 12px}
.pza-foot{padding:4px 14px calc(10px + env(safe-area-inset-bottom));border-top:0;background:linear-gradient(180deg,rgba(255,255,255,0),#fff 24%)}
.pza-comp{position:relative}.pza-comp:before{content:"";position:absolute;inset:-3px;border-radius:22px;background:linear-gradient(120deg,var(--n1),var(--n2),var(--n3),var(--n4));filter:blur(12px);opacity:0;transition:opacity .3s;pointer-events:none}.pza-comp:focus-within:before{opacity:.26}.pza-busy .pza-comp:before{opacity:.5;animation:pzaGlow 1.6s ease-in-out infinite}
.pza-in{position:relative;z-index:1;display:block;padding:10px 10px 8px 14px;border:1px solid #d9dde4;border-radius:19px;background:#fff;transition:border-color .18s}
.pza-in:focus-within{border-color:transparent;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(120deg,var(--n1),var(--n2),var(--n3),var(--n4)) border-box}
.pza-row2{display:flex;align-items:center;gap:8px;margin-top:2px}
.pza-row2 .pza-tools{margin:0}.pza-row2 .pza-btn{height:30px;padding:0 12px;border:0;border-radius:999px;background:#f3f4f8;color:#4a5160;font-size:12.5px}.pza-row2 .pza-btn:hover{background:#ebe7ff;color:var(--acc)}
.pza-pg{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 11px;border:0;border-radius:999px;background:#f3f4f8;font-size:12px;color:#4a5160;cursor:pointer;transition:background .15s,color .15s}.pza-pg i{width:7px;height:7px;border-radius:50%;background:var(--n3);box-shadow:0 0 0 3px rgba(25,195,125,.2)}.pza-pg.off i{background:#c3c9d0;box-shadow:none}.pza-pg:hover{background:#ebe7ff;color:var(--acc)}
.pza-row2 .pza-cnt{margin:0 2px 0 auto;min-height:0}
.pza-send{flex:none;display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:linear-gradient(135deg,var(--n1),var(--n2));color:#fff;cursor:pointer;transition:transform .15s,box-shadow .15s;box-shadow:0 6px 16px -8px rgba(124,92,255,.9)}.pza-send:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 10px 22px -8px rgba(124,92,255,.9)}.pza-send:disabled{background:#e9ebf0;color:#a3abb4;cursor:default;box-shadow:none}
.pza-fine{margin:8px 0 0;font-size:11px;color:#9aa1ad}
.pza-btn:hover{border-color:#cdbfff}
@media(prefers-reduced-motion:reduce){.pza *,.pza *:before,.pza *:after{animation:none!important;transition:none!important}.pza-new .pza-md>*{opacity:1;transform:none}}
`;

    function create(ctx) {
        var EP = '/ai-search/help-ai', KEY = 'pzg_ai_state', D = document, R = D.documentElement, launcher = ctx.launcher;
        var cfg = function () { return ctx.cfg(); };
        function mk(t, c, x) { var n = D.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
        function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
        function uuid() { return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
        var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } } };
        function uiGet(k) { try { return (JSON.parse(ls.get('pzg_ai_ui')) || {})[k] !== false; } catch (e) { return true; } }
        function uiSet(k, v) { try { var o = JSON.parse(ls.get('pzg_ai_ui')) || {}; o[k] = !!v; ls.set('pzg_ai_ui', JSON.stringify(o)); } catch (e) { } }
        var saveOn = function () { return ls.get('pzg_ai_nosave') !== '1'; }, consentOn = function () { return ls.get('pzg_ai_consent') === '1'; };
        var curPath = function () { return location.pathname.replace(/\/+$/, '') || '/'; };
        var curUser = function () { return (ctx.isIn() && ctx.user() && ctx.user().username) || ''; };

        if (!D.getElementById('pzaCss')) { var st = D.createElement('style'); st.id = 'pzaCss'; st.textContent = CSS; D.head.appendChild(st); }

        var panel = mk('aside', 'pza'); panel.hidden = true; panel.setAttribute('aria-label', 'PhotoZone AI');
        panel.innerHTML =
            '<div class="pza-grip" role="separator" aria-orientation="vertical" aria-label="Chat width" tabindex="0"></div>' +
            '<header class="pza-top"><div class="pza-orb" aria-hidden="true"></div><div class="pza-ttl"><b>PhotoZone AI</b><small>Help, your account and photography</small></div>' +
            '<button type="button" class="pza-ib" data-new aria-label="New chat" title="New chat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="pza-ib" data-gear aria-pressed="false" aria-label="Settings" title="Settings"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button><button type="button" class="pza-ib" data-close aria-label="Close PhotoZone AI" title="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></header>' +
            '<div class="pza-banner" data-banner hidden></div>' +
            '<div class="pza-body" data-body><section data-chat aria-live="polite"></section><section class="pza-set" data-set hidden></section></div>' +
            '<footer class="pza-foot"><div data-lock hidden></div>' +
            '<form data-form><div class="pza-comp"><div class="pza-in"><span data-host style="display:block;min-width:0"></span>' +
            '<div class="pza-row2"><div class="pza-tools" data-tools><button type="button" class="pza-btn sm" data-tbtn aria-expanded="false">Tools</button><div class="pza-tmenu" data-tmenu></div></div><button type="button" class="pza-pg" data-pg></button><span class="pza-cnt" data-cnt></span><button type="submit" class="pza-send" disabled aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></button></div></div></div></form>' +
            '<p class="pza-fine">AI can make mistakes. Check important info. <a href="/legal/ai-policy">AI policy</a> · <a href="/contact" data-human>Talk to a person</a></p></footer>';
        D.body.append(panel);
        var $ = function (s) { return panel.querySelector(s); };
        var host = $('[data-host]'), root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<style' + (window.pzgNonce ? ' nonce="' + window.pzgNonce + '"' : '') + '>:host{display:block}textarea{scrollbar-width:none;display:block;box-sizing:border-box;width:100%;height:36px;min-height:36px;max-height:140px;margin:0;padding:7px 0;border:0;outline:0;background:transparent;color:#1f2328;font:15px/22px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;resize:none;overflow:auto;appearance:none}textarea::-webkit-scrollbar{display:none}textarea::placeholder{color:#6e7781;opacity:1}@media(max-width:768px){textarea{font-size:16px}}</style><textarea rows="1" enterkeyhint="send" aria-label="Ask PhotoZone AI" placeholder="Ask anything"></textarea>';
        var chat = $('[data-chat]'), setEl = $('[data-set]'), form = $('[data-form]'), ta = root.querySelector('textarea'), sendBtn = $('.pza-send'),
            cnt = $('[data-cnt]'), lockEl = $('[data-lock]'), body = $('[data-body]'), gear = $('[data-gear]'), bannerEl = $('[data-banner]'), tools = $('[data-tools]'), tmenu = $('[data-tmenu]'), pgBtn = $('[data-pg]');
        var thread = '', busy = false, locked = false, lockKind = '', quota = null, quotaAt = 0, opener = null, ctl = null, view = 'chat', pane = 'me',
            turnsMem = [], prefsCache = null, saveT = 0, poll = 0, polling = false, draftOwner = '', configSig = '', restoring = false, retryMediaAt = 0, usageDrawn = false, chatOffset = 0;
        var articleFor = new WeakMap(), trackerLoad;
        /* ---------- page awareness: the visible text of this page, cleaned in the browser before it is sent ---------- */
        var PAGE_SKIP = /^\/(?:auth|admin|checkout|checkout-bd|user\/settings|mailbox|contact|livechat)(?:\/|$)/;
        var ERR_SEL = '[role="alert"],[aria-live="assertive"],[class*="toast"],[class*="error"],[class*="alert"],[class*="invalid"],[class*="warning"]';
        var BLOCK_SEL = 'h1,h2,h3,h4,p,li,tr,label,button,td,th,dt,dd,summary,legend,figcaption,[role="alert"],[role="status"]';
        var INNER_SEL = 'p,li,tr,h1,h2,h3,h4,td,th,dt,dd,label,button';
        function pageOn() { return uiGet('page'); }
        function scrub(s) {
            return String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮⁠﻿]+/g, ' ')
                .replace(/\b[\w.+%-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[email]')
                .replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, '$1')
                .replace(/\b(?:\d[ -]?){9,19}\b/g, '[number]')
                .replace(/\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{24,}\b/g, '[token]')
                .replace(/[ \t]+/g, ' ').trim();
        }
        function seen(el) {
            if (!el || el.closest('.pza,[data-pz-private],[data-ai="off"],script,style,noscript,svg,footer,body>header')) return false;
            return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
        }
        function flat(el) { return scrub(String(el.innerText || '').replace(/\t+/g, ' | ').replace(/\s*\n+\s*/g, ' · ')); }
        function pageErrors() {
            var out = [], dup = {};
            Array.prototype.some.call(D.querySelectorAll(ERR_SEL), function (el) {
                if (!seen(el) || el.querySelector(ERR_SEL)) return false;
                var t = flat(el); if (t.length < 3 || t.length > 200 || dup[t]) return false;
                dup[t] = 1; out.push(t); return out.length >= 6;
            });
            return out;
        }
        /** Title, on-screen messages and the visible text. Typed text and field values are never read. */
        function pageSnapshot() {
            if (!pageOn()) return null;
            var snap = { t: scrub(D.title).slice(0, 120), x: '', e: pageErrors() };
            if (PAGE_SKIP.test(curPath())) return snap;   // account, billing and contact areas: only the title and on-screen messages
            var root = D.querySelector('main,[role="main"]') || D.body, lines = [], dup = {}, total = 0, taken = null;
            var dlg = D.querySelector('dialog[open],[role="dialog"]:not([hidden]),[aria-modal="true"]');
            (dlg && seen(dlg) ? [dlg, root] : [root]).forEach(function (r) {
                taken = null;
                Array.prototype.some.call(r.querySelectorAll(BLOCK_SEL), function (el) {
                    if (total > 3500) return true;
                    if (taken && taken !== el && taken.contains(el)) return false;
                    if (!seen(el)) return false;
                    var t = flat(el);
                    if (t.length > 160 && el.querySelector(INNER_SEL)) return false;   // a long container: its children carry the text
                    t = t.slice(0, 220); taken = el;
                    if (t.length < 2 || dup[t]) return false;
                    dup[t] = 1; lines.push(t); total += t.length + 1; return false;
                });
            });
            snap.x = lines.join('\n');
            return snap;
        }
        function placeholderFor() { var p = curPath(); return /^\/cloud(?:\/|$)/.test(p) ? 'Ask about Cloud, uploads or limits' : /^\/transfer(?:\/|$)/.test(p) ? 'Ask about Transfer, links or limits' : 'Ask anything'; }
        function paintPg() {
            var on = pageOn(), msgOnly = PAGE_SKIP.test(curPath());
            pgBtn.className = 'pza-pg' + (on ? '' : ' off');
            pgBtn.innerHTML = '<i></i>' + (!on ? 'Page not shared' : msgOnly ? 'Messages only' : 'Reading this page');
            pgBtn.title = on ? 'The AI reads the visible text of this page to help you. Typed text and passwords are never read. Click to turn off.' : 'Click to let the AI read this page.';
            pgBtn.setAttribute('aria-pressed', String(on));
        }
        pgBtn.onclick = function () { uiSet('page', !pageOn()); paintPg(); drawTools(); };
        function quickActions() {
            var p = curPath();
            if (/^\/cloud(?:\/|$)/.test(p)) return [['Cloud', 'Why did my upload fail?'], ['Cloud', 'How much Cloud storage do I have left?'], ['Cloud', 'What is the biggest file I can upload?']];
            if (/^\/transfer(?:\/|$)/.test(p)) return [['Transfer', "Why can't I send this transfer?"], ['Transfer', 'What are my Transfer limits?'], ['Transfer', 'When does my Transfer link expire?']];
            return [];
        }
        paintPg();


        /* ---------- drafts per account ---------- */
        function restoreDraft(uid) {
            var k = 'pz_chat_draft:' + (uid ? 'member:' + uid : 'guest');
            if (draftOwner === k) return;
            if (!draftOwner && ta.value) ls.set(k, ta.value);
            ta.value = ls.get(k) || ''; draftOwner = k; onInput();
        }
        function saveDraft() { if (draftOwner) ls.set(draftOwner, ta.value || null); }
        window.addEventListener('pzg:auth-changed', function () { draftOwner = ''; ta.value = ''; onInput(); prefsCache = null;
            setupVersion++;authVersion++;clearInterval(poll);clearTimeout(saveT);
            photoSession++;window.PhotoZoneStudio?.reset?.();updateFiles([],null,false);
            chat.replaceChildren();setEl.replaceChildren();thread='';turnsMem=[];
            if(isOpen())open('',true); });

        /* ---------- width ---------- */
        var grip = $('.pza-grip'), maxW = function () { return Math.min(680, Math.floor(innerWidth * .6)); };
        function setWidth(w) { var s = Math.max(420, Math.min(maxW(), w)); R.style.setProperty('--pz-chat-width', s + 'px'); grip.setAttribute('aria-valuenow', s); autosize(); }
        grip.onpointerdown = function (e) { if (e.button === 0) { e.preventDefault(); grip.setPointerCapture(e.pointerId); } };
        grip.onpointermove = function (e) { if (grip.hasPointerCapture(e.pointerId)) setWidth(innerWidth - e.clientX); };
        grip.onkeydown = function (e) { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) > -1) { e.preventDefault(); setWidth(e.key === 'Home' ? 420 : e.key === 'End' ? maxW() : panel.offsetWidth + (e.key === 'ArrowLeft' ? 24 : -24)); } };

        /* ---------- network ---------- */
        /** Confirm-first actions offered by the server. Nothing runs until the member presses Confirm; emptying the trash asks twice. */
        function actionBox(list) {
            var box = mk('div', 'pza-acts');
            list.slice(0, 4).forEach(function (x) {
                var c = mk('div', 'pza-act'), row = mk('div', 'pza-act-r'), res = mk('p', 'pza-act-m'), step = 0;
                res.setAttribute('aria-live', 'polite');
                var go = mk('button', 'pza-abtn', x.copy ? 'Copy link' : 'Confirm'), no = mk('button', 'pza-abtn ghost', 'Not now');
                go.type = 'button'; no.type = 'button';
                c.append(mk('b', '', String(x.label || '')), mk('span', '', String(x.desc || '')), row, res); row.append(go, no);
                if (x.go && /^\/[A-Za-z0-9_\/-]*(?:\?(?:section|pz_title)=[A-Za-z0-9%._~-]{1,300})?$/.test(String(x.go.href || ''))) { var a = mk('a', 'pza-abtn' + (x.act === 'open' ? '' : ' ghost'), String(x.go.label || 'Open')); a.href = x.go.href; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none'; row.insertBefore(a, no); if (x.act === 'open') { go.remove(); no.textContent = 'Close'; } }
                no.onclick = function () { c.remove(); if (!box.children.length) box.remove(); };
                go.onclick = function () {
                    if (x.copy) { try { navigator.clipboard.writeText(String(x.copy)).then(function () { res.textContent = 'Copied.'; }, function () { res.textContent = 'Could not copy. Open Transfer to copy it.'; }); } catch (e) { res.textContent = 'Could not copy. Open Transfer to copy it.'; } return; }
                    if (x.level >= 3 && step === 0) { step = 1; go.textContent = 'Yes, delete for good'; res.textContent = '* This permanently deletes the files in your trash.'; return; }
                    go.disabled = true; no.disabled = true;
                    api('act_run', { token: x.token, confirm: true, confirm2: step === 1 }).then(function (d) { res.textContent = d.msg || 'Done.'; row.remove(); })
                        .catch(function (e) { res.textContent = e.message || 'That could not be done.'; go.disabled = false; no.disabled = false; });
                };
                box.append(c);
            });
            return box;
        }
        function api(action, extra, signal) {
            return fetch(EP, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-PZG-Help': '1' }, body: JSON.stringify(Object.assign({ action: action, path: curPath(), save: saveOn(), consent: consentOn() }, extra || {})) })
                .catch(function (e) { if (e.name === 'AbortError') throw e; throw Object.assign(new Error('Could not reach PhotoZone. Check your connection and try again.'), { data: {} }); })
                .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d) throw Object.assign(new Error((d && d.error) || 'Something went wrong. Please try again.'), { data: d || {} }); return d; }); });
        }
        /** Ask with progress lines. Falls back to a normal JSON reply when the server did not stream. */
        function stream(payload, onStatus, signal) {
            return fetch(EP, { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', 'X-PZG-Help': '1', 'X-PZG-Stream': '1' }, body: JSON.stringify(Object.assign({ action: 'ask', path: curPath(), save: saveOn(), consent: consentOn() }, payload)) })
                .catch(function (e) { if (e.name === 'AbortError') throw e; throw Object.assign(new Error('Could not reach PhotoZone. Check your connection and try again.'), { data: {} }); })
                .then(function (r) {
                    if ((r.headers.get('content-type') || '').indexOf('ndjson') < 0 || !r.body) {
                        return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok || !d) throw Object.assign(new Error((d && d.error) || 'Something went wrong. Please try again.'), { data: d || {} }); return d; });
                    }
                    var reader = r.body.getReader(), dec = new TextDecoder(), buf = '', fin = null;
                    function line(s) { s = s.trim(); if (!s) return; try { var m = JSON.parse(s); if (m.t === 'status') onStatus(m.text); else if (m.t === 'final') fin = m; } catch (e) { } }
                    function pump() {
                        return reader.read().then(function (x) {
                            if (x.done) { line(buf); return; }
                            buf += dec.decode(x.value, { stream: true });
                            var i; while ((i = buf.indexOf('\n')) >= 0) { line(buf.slice(0, i)); buf = buf.slice(i + 1); }
                            return pump();
                        });
                    }
                    return pump().then(function () {
                        if (!fin) throw new Error('The answer was interrupted. Please try again.');
                        if (fin.status >= 400 || fin.error) throw Object.assign(new Error(fin.error || 'Something went wrong. Please try again.'), { data: fin });
                        return fin;
                    });
                });
        }
        function md() { return window.marked ? Promise.resolve() : ctx.loadScript('/ai-search/chat-markdown.js', function () { return !!window.marked; }).catch(function () { }); }

        /* ---------- markdown to elements (raw HTML stays text) ---------- */
        function safeLink(v) { try { var u = new URL(v, location.href); return v && u.origin === location.origin && u.protocol === 'https:' ? u.href : null; } catch (e) { return null; } }
        function tokens(parent, list) {
            var tags = { paragraph: 'p', strong: 'strong', em: 'em', del: 'del', blockquote: 'blockquote', codespan: 'code', list_item: 'li' };
            list.forEach(function (t) {
                if (t.type === 'space' || t.type === 'def') return;
                if (t.type === 'table') {
                    var wrap = mk('div', 'pza-tbl'), tb = D.createElement('table');
                    var row = function (sec, cells, tag) { var tr = sec.insertRow(); cells.forEach(function (c) { var el = D.createElement(tag); if (tag === 'th') el.scope = 'col'; tokens(el, c.tokens); tr.append(el); }); };
                    row(tb.createTHead(), t.header, 'th'); var tbd = tb.createTBody(); t.rows.forEach(function (c) { row(tbd, c, 'td'); });
                    wrap.append(tb); parent.append(wrap); return;
                }
                if (t.type === 'text' && !t.tokens) { parent.append(D.createTextNode(t.text || '')); return; }
                if (t.type === 'br' || t.type === 'hr') { parent.append(D.createElement(t.type)); return; }
                if (t.type === 'code') { var pre = D.createElement('pre'); pre.append(mk('code', '', t.text)); parent.append(pre); return; }
                if (t.type === 'link') { var href = safeLink(t.href), w = href ? D.createElement('a') : D.createElement('span'); if (href) w.href = href; tokens(w, t.tokens); parent.append(w); return; }
                var tag = t.type === 'list' ? (t.ordered ? 'ol' : 'ul') : t.type === 'heading' ? 'h' + Math.min(5, t.depth + 1) : tags[t.type];
                var dest = tag ? D.createElement(tag) : parent;
                if (tag === 'ol' && Number.isInteger(t.start)) dest.start = t.start;
                if (t.items || t.tokens) tokens(dest, t.items || t.tokens); else dest.append(D.createTextNode(t.text != null ? t.text : (t.raw || '')));
                if (tag) parent.append(dest);
            });
        }

        /* ---------- photo and certificate cards ---------- */
        function certRefs(t) {
            if (!t.localOnly || !t.siteContext || t.siteContext.topic !== 'certificates') return [];
            var refs = {}, re = /https:\/\/photozonegraphy\.com\/certificates\/verify\/([A-Za-z0-9_%.-]+)(?=\))/g, m, n = 0;
            while ((m = re.exec(String(t.answer || ''))) && n < 9) { try { refs[decodeURIComponent(m[1])] = 1; n++; } catch (e) { } }
            return Object.keys(refs).map(function (c) { return ['certificate', c]; });
        }
        function snapshot(t) {
            var c = Object.assign({}, t), media = c.media; delete c.media;
            var refs = c.mediaRefs && c.mediaRefs.length ? c.mediaRefs : (media && media.length ? media.slice(0, 9).map(function (x) { return [x.kind, x.kind === 'photo' ? x.id : String(x.code)]; }) : certRefs(c));
            return refs.length ? Object.assign(c, { mediaRefs: refs, restoreMedia: true }) : c;
        }
        function mediaGrid(cards) {
            if (!Array.isArray(cards) || !cards.length) return null;
            var grid = mk('div', 'pza-media');
            cards.slice(0, 9).forEach(function (card) {
                var photo = card.kind === 'photo', code = String(card.code || '');
                if (photo ? !/^[A-Za-z0-9]{6,12}$/.test(code) : card.kind !== 'certificate' || !code || code.length > 180) return;
                var enc = encodeURIComponent(code), a = mk('a', 'pza-mc' + (photo ? '' : ' cert'));
                a.href = (photo ? '/gallery/' : '/certificates/verify/') + enc;
                var img = D.createElement('img');
                if (photo) {
                    var url; try { url = new URL(card.thumb); } catch (e) { return; }
                    if (url.origin !== 'https://img.photozonegraphy.com' || url.username || url.password || !Number.isSafeInteger(card.id) || card.id < 1) return;
                    a.dataset.imgtId = String(card.id); a.dataset.imgtVariant = 'thumb'; a.dataset.imgtSurface = 'ai_chat'; a.dataset.imgtSrc = card.curated ? 'curated' : 'gallery'; a.dataset.imgtPos = String(grid.childElementCount + 1);
                    img.src = url.href; img.loading = 'lazy';
                } else {
                    var src = 'https://img.photozonegraphy.com/certificates/' + enc, retried = false;
                    img.width = 270; img.height = 192; img.style.height = 'auto';
                    img.onerror = function () { if (!retried) { retried = true; setTimeout(function () { if (img.isConnected) img.src = src + '?preview_retry=1'; }, 900); return; } img.replaceWith(mk('small', '', 'Preview unavailable. Open certificate')); };
                    img.src = src;
                }
                img.alt = ''; img.decoding = 'async';
                a.append(img, mk('strong', '', card.title));
                if (card.credit) a.append(mk('small', '', (photo ? 'By ' : '') + card.credit));
                grid.append(a);
            });
            if (grid.querySelector('[data-imgt-id]') && !window.ImgTrack && !trackerLoad) trackerLoad = ctx.loadScript('https://cdn.photozonegraphy.com/js/img_track.js?v=20261121', function () { return !!window.ImgTrack; }).catch(function () { trackerLoad = null; });
            return grid.childElementCount ? grid : null;
        }

        /* ---------- answers ---------- */
        var NOTE_RE = /^\*((?:From a web search|General answer)[^\n]*)\*\n\n/;
        function persist() {
            if (!cfg().persist || !uiGet('keep')) { try { sessionStorage.removeItem(KEY); } catch (e) { } return; }
            try { sessionStorage.setItem(KEY, JSON.stringify({ open: !panel.hidden, owner: cfg().userId, u: curUser(), thread: thread, turns: turnsMem.slice(-20).map(snapshot) })); } catch (e) { }
        }
        function download(name, mime, text) {
            var b = new Blob([text], { type: mime }), a = D.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; D.body.append(a); a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        }
        function answerNode(t, grid0) {
            var a = mk('div', 'pza-a'); a.append(mk('p', 'pza-who', 'PhotoZone AI'));
            var text = String(t.answer), nm = NOTE_RE.exec(text);
            if (nm) { a.append(mk('p', 'pza-note-label', nm[1])); text = text.slice(nm[0].length); }
            var m = mk('div', 'pza-md');
            if (window.marked) { try { tokens(m, marked.lexer(text)); } catch (e) { m.textContent = text; } } else m.textContent = text;
            a.append(m);
            var grid = grid0 || mediaGrid(t.media); if (grid) a.append(grid);
            var links = {};
            if (cfg().sources) (t.sources || []).forEach(function (s) {
                var u = safeLink(s.url);
                if (!u && s.web === true) { try { var x = new URL(s.url); if (x.protocol === 'https:' && !x.username && !x.password) u = x.href; } catch (e) { } }
                if (u) links[u] = s.title || u;
            });
            var keys = Object.keys(links);
            if (keys.length) { var sl = mk('p', 'pza-src', 'Sources: '); keys.forEach(function (u) { var l = mk('a', '', links[u]); l.href = u; if (/^https:\/\/(?!photozonegraphy\.com)/.test(u)) { l.target = '_blank'; l.rel = 'noopener noreferrer'; } sl.append(l); }); a.append(sl); }
            if (t.ctx && t.ctx.length) a.append(mk('p', 'pza-used', '* Used: ' + t.ctx.join(', ')));
            if (t.actions && t.actions.length) a.append(actionBox(t.actions));
            var act = mk('div', 'pza-act');
            if (cfg().copy) {
                var cp = mk('button', '', 'Copy'); cp.type = 'button';
                cp.onclick = function () { navigator.clipboard.writeText(String(t.answer)).then(function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1500); }, function () { }); };
                act.append(cp);
            }
            if (t.n && !t.refused) {
                var up = mk('button', t.vote === 'up' ? 'on' : '', 'Helpful'), dn = mk('button', t.vote === 'down' ? 'on' : '', 'Not helpful'), msg = mk('span', '', '');
                up.type = dn.type = 'button';
                var send = function (v, comment) { t.vote = v; up.className = v === 'up' ? 'on' : ''; dn.className = v === 'down' ? 'on' : ''; return api('feedback', { thread: thread, n: t.n, vote: v, comment: comment || '' }).then(function () { msg.textContent = 'Thanks. This answer and the previous few were shared with the PhotoZone team.'; }).catch(function (e) { msg.textContent = e.message; }); };
                up.onclick = function () { send('up'); };
                dn.onclick = function () {
                    send('down');
                    if (a.querySelector('.pza-fb')) return;
                    var fb = mk('div', 'pza-fb'), inp = D.createElement('input'), go = mk('button', 'pza-btn sm', 'Send'), skip = mk('button', 'pza-btn sm', 'Skip');
                    inp.placeholder = 'What was wrong? (optional)'; inp.maxLength = 300; go.type = skip.type = 'button';
                    go.onclick = function () { if (inp.value.trim()) send('down', inp.value.trim()); fb.remove(); }; skip.onclick = function () { fb.remove(); };
                    fb.append(inp, go, skip); act.after(fb); inp.focus();
                };
                act.append(up, dn, msg);
            }
            a.append(act);
            return a;
        }
        function showTurn(t) {
            if (!(t.media && t.media.length) && !(t.mediaRefs && t.mediaRefs.length)) { var refs = certRefs(t); if (refs.length) { t.mediaRefs = refs; t.restoreMedia = true; } }
            var art = mk('article', 'pza-turn'); articleFor.set(t, art); art.append(mk('div', 'pza-q', t.question), answerNode(t)); chat.append(art);
        }
        function repaint(t, reuse) { var n = articleFor.get(t); if (!n || !n.isConnected) return; var a = n.querySelector('.pza-a'); if (a) a.replaceWith(answerNode(t, reuse !== false && a.querySelector('.pza-media'))); }
        function restorePreviews() {
            var pending = turnsMem.filter(function (t) { return t.restoreMedia; });
            if (restoring || !pending.length || Date.now() < retryMediaAt) return Promise.resolve();
            restoring = true; var owner = cfg().userId, th = thread;
            var known = pending.filter(function (t) { return t.mediaRefs && t.mediaRefs.length; });
            var apply = function (t, cards) { if (thread !== th || cfg().userId !== owner || turnsMem.indexOf(t) < 0 || !Array.isArray(cards)) return; t.media = cards; delete t.restoreMedia; if (!(t.mediaRefs || []).some(function (r) { return r[0] === 'certificate'; })) delete t.mediaRefs; repaint(t, false); };
            var chain = Promise.resolve();
            for (var i = 0; i < known.length; i += 4) (function (batch) { chain = chain.then(function () { return api('media', { groups: batch.map(function (t) { return t.mediaRefs; }) }).then(function (d) { batch.forEach(function (t, j) { apply(t, d.groups[j]); }); }); }); })(known.slice(i, i + 4));
            return chain.then(persist).catch(function () { retryMediaAt = Date.now() + 15000; }).then(function () { restoring = false; });
        }

        /* ---------- welcome, status, follow-ups ---------- */
        function welcome() {
            var fn = ctx.first(), w = mk('div', 'pza-hello');
            var h = mk('h2', '', ctx.hi() + (fn ? ', ' : '')); if (fn) h.append(mk('span', 'pza-nm', fn));
            w.append(mk('div', 'pza-orb big'), h, mk('p', '', cfg().hello || 'Ask about PhotoZone, your account, our policies or photography.'));
            var errs = pageOn() ? pageErrors() : [], qa = quickActions();
            if (errs.length) {
                var eb = mk('button', 'pza-chip pza-stuck'); eb.type = 'button'; eb.dataset.q = 'What does this error mean and how do I fix it?'; eb.dataset.sid = '0';
                eb.append(mk('b', '', 'Something went wrong on this page'), mk('span', '', errs[0].slice(0, 110)), mk('em', '', 'Explain it'));
                w.append(eb);
            }
            if (qa.length) {
                w.append(mk('div', 'pza-sec', 'On this page'));
                var qbox = mk('div', 'pza-qa');
                qa.forEach(function (x) { var b = mk('button', 'pza-chip'); b.type = 'button'; b.dataset.q = x[1]; b.dataset.sid = '0'; b.append(mk('small', '', x[0]), D.createTextNode(x[1])); qbox.append(b); });
                w.append(qbox);
            }
            var sug = mk('div', 'pza-sec', 'Suggested'); sug.hidden = true;
            var chips = mk('div', 'pza-chips'); w.append(sug, chips);
            var hb = mk('button', 'pza-chip pza-human'); hb.type = 'button'; hb.setAttribute('data-human', ''); hb.append(D.createTextNode('Talk to a person'), mk('small', '', 'Chat with our team, or send them a message')); w.append(hb);
            api('suggest').then(function (d) {
                if (!chips.isConnected) return;
                (d.items || []).forEach(function (x) { var b = mk('button', 'pza-chip'); b.type = 'button'; b.dataset.q = x.q; b.dataset.sid = String(x.id || 0); if (x.page) b.append(mk('small', '', 'On this page')); b.append(D.createTextNode(x.q)); chips.append(b); });
                sug.hidden = !(d.items || []).length;
            }).catch(function () { });
            return w;
        }
        function statusBox() {
            var n = mk('div', 'pza-status'); n.setAttribute('role', 'status');
            return { node: n, add: function (t) { n.append(mk('div', '', t)); body.scrollTop = body.scrollHeight; } };
        }
        function clearFollow() { chat.querySelectorAll('.pza-fu').forEach(function (n) { n.remove(); }); }
        function showFollow(art, list) {
            if (!list || !list.length) return;
            var box = mk('div', 'pza-fu'); box.setAttribute('aria-label', 'Suggested follow-up questions');
            list.slice(0, 2).forEach(function (q) { var b = mk('button', '', q); b.type = 'button'; b.dataset.fu = q; box.append(b); });
            art.append(box);
        }

        /* ---------- layout, input ---------- */
        function photoOnly(){return locked&&(lockKind==='daily'||lockKind==='month')&&ctx.isIn();}
        function layout() {
            if(settingUp){gate(true);return;}
            var c=view==='chat',local=photoOnly();
            chat.hidden=!c;setEl.hidden=c;form.hidden=!c||(locked&&!local);
            ta.placeholder=local?'Photo commands only · Try “resize to 1600px”':'Ask anything';
            lockEl.hidden=!locked||!c;gear.classList.toggle('on',!c);gear.setAttribute('aria-pressed',String(!c));
        }
        function setView(v) { view = v; layout(); }
        function autosize() { if (!ta.getClientRects().length) return; ta.style.height = '36px'; ta.style.height = Math.min(140, Math.max(36, ta.scrollHeight)) + 'px'; }
        function onInput() { autosize(); var len = ctx.len(); sendBtn.disabled = busy || !ta.value.trim() || ta.value.length > len; var n = ta.value.length; cnt.textContent = n > len * .7 ? n + '/' + len : ''; cnt.classList.toggle('hot', n >= len * .95); }
        function setBusy(b) { busy = b; panel.classList.toggle('pza-busy', b); sendBtn.disabled = b || !ta.value.trim(); }
        function errNode(msg, retry) { var n = mk('div', 'pza-err'); n.append(mk('span', '', msg)); if (retry) { var b = mk('button', 'pza-btn sm', 'Try again'); b.type = 'button'; b.onclick = retry; n.append(b); } return n; }
        function sure(btn, fn) {
            if (btn.dataset.sure) { Promise.resolve(fn()).catch(function (e) { setEl.prepend(errNode(e.message)); }); return; }
            btn.dataset.sure = '1'; var old = btn.textContent; btn.classList.add('is-sure'); btn.textContent = 'Confirm?';
            setTimeout(function () { if (!btn.isConnected) return; delete btn.dataset.sure; btn.classList.remove('is-sure'); btn.textContent = old; }, 2600);
        }
        function fmtLeft(s) { var t = Math.max(1, Math.ceil(s / 60)), h = Math.floor(t / 60), m = t % 60; return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + ' min'; }

        /* ---------- limits and blocks ---------- */
        var limTimer = 0;
        function unlock() { locked = false; lockKind = ''; clearInterval(limTimer); lockEl.innerHTML = ''; layout(); }
        function lockWith(kind, title, msg, ctaHtml) {
            locked = true; lockKind = kind; clearInterval(limTimer);
            lockEl.innerHTML = '<div class="pza-lock"><b>' + esc(title) + '</b><span>' + msg + '</span><span data-left style="display:block;color:#59636e"></span>' + (ctaHtml || '') + '</div>';
            layout(); return lockEl.querySelector('[data-left]');
        }
        function lockBlocked() { lockWith('blocked', 'AI help is paused for you', 'PhotoZone AI is switched off for this account or network for now. The Help Center still works.', '<a href="/help/">Open the Help Center</a>'); }
        function lockAiOff() { lockWith('ai_off', 'AI is turned off', 'You turned off AI features for your account. Turn them on in Settings \u2192 Account \u2192 AI to use PhotoZone AI.', '<a class="go" href="/user/settings/ai">Open AI settings</a>'); }
        function lockPaused() { lockWith('paused', 'AI help is paused', 'Answers are paused for now. Help Center search still works.', '<a href="/help/">Open the Help Center</a>'); }
        function lockLimit(kind, qt) {
            var monthly = kind === 'month', has = !!(qt && qt.limit > 0), resetAt = Date.now() + ((qt && qt.reset) || 0) * 1000;
            var cta = !monthly && qt && qt.next ? '<a class="go" href="' + esc(qt.next.href) + '">' + esc(qt.next.cta) + '</a> <small style="color:#59636e">Up to ' + qt.next.limit + ' questions a day</small>' : '';
            if (qt && qt.plan && qt.plan !== 'guest') cta += ' <a class="go" href="/checkout#ai">Get an AI pack</a>';
            var left = lockWith(kind, monthly ? 'AI help is at capacity' : has ? 'Daily AI limit reached' : 'AI help needs an account',
                monthly ? 'PhotoZone AI reached its limit for this month. It returns on the 1st.' : has ? 'You used all ' + qt.limit + ' of today’s questions.' : 'Create a free account to ask PhotoZone AI questions.', cta);
            if (!monthly && has) {
                var upd = function () { var s = Math.round((resetAt - Date.now()) / 1000); left.textContent = s > 0 ? 'Resets in ' + fmtLeft(s) + ' (00:00 UTC)' : 'Resetting'; if (s <= 0) { clearInterval(limTimer); refreshQuota(); } };
                upd(); limTimer = setInterval(upd, 30000);
            }
        }
        function paintQuota(qt) { if (qt) { quota = qt; quotaAt = Date.now(); updateUsageNumbers(); } }
        function setQuota(qt) { paintQuota(qt); if (qt && qt.left <= 0) lockLimit('daily', qt); }
        function isOpen() { return !panel.hidden; }
        function refreshQuota() {
            if (settingUp || polling || !isOpen() || D.hidden || busy) return Promise.resolve();
            polling = true;
            return api('quota').then(function (d) {
                if (!isOpen() || busy) return;
                if (d.ai_off) { if (lockKind !== 'ai_off') lockAiOff(); return; }
                if (d.blocked || d.paused) { var r = d.blocked ? 'blocked' : 'paused'; if (lockKind !== r) (d.blocked ? lockBlocked : lockPaused)(); return; }
                restorePreviews();
                if (d.ui) {
                    if (Number.isInteger(d.userId)) restoreDraft(d.userId);
                    Object.assign(cfg(), d.ui); ta.maxLength = ctx.len(); applyBanner(); onInput(); drawTools();
                    if (configSig !== d.ui.revision) { configSig = d.ui.revision; turnsMem.forEach(function (t) { repaint(t); }); var h = chat.querySelector('.pza-hello'); if (h) h.replaceWith(welcome()); persist(); }
                }
                if (!d.quota) return;
                var qt = d.quota, reason = d.monthFull ? 'month' : qt.left <= 0 ? 'daily' : '', changed = !quota || quota.limit !== qt.limit || quota.used !== qt.used || quota.pack !== qt.pack;
                paintQuota(qt);
                if (reason && (lockKind !== reason || changed)) lockLimit(reason, qt);
                if (!reason && locked) unlock();
            }).catch(function () { }).then(function () { polling = false; });
        }

        /* ---------- web search and personalisation switches ---------- */
        function webAllowed() { return cfg().web !== 0; }
        function webOn() {
            if (!webAllowed()) return false;
            if (ctx.isIn()) return prefsCache?.prefs.web === true;
            return ls.get('pzg_ai_web') === '1';
        }
        function persOn() { return !!(prefsCache && prefsCache.prefs.on); }
        function readPrefs(op,p) {
            var session=authVersion,owner=cfg().userId;
            return api(op,p?{prefs:p}:{}).then(function(d){
                if(owner!==cfg().userId||session!==authVersion)throw Error('Reopen chat to refresh your preferences.');
                prefsCache=d;return d;
            });
        }
        window.addEventListener('pzg:ai-prefs-saved',function(){
            prefsCache=null;
            if(isOpen()&&ctx.isIn())ensurePrefs().then(drawTools).catch(function(){});
        });
        function ensurePrefs(){return prefsCache?Promise.resolve(prefsCache):readPrefs('prefs_get');}
        function savePrefs(p){return readPrefs('prefs_set',p);}
        function setWeb(on) {
            if (!ctx.isIn()) { ls.set('pzg_ai_web', on ? '1' : '0'); return Promise.resolve(); }
            return ensurePrefs().then(function (d) { var p = JSON.parse(JSON.stringify(d.prefs)); p.web = on; return savePrefs(p); });
        }
        function setPers(on) {
            return ensurePrefs().then(function (d) {
                var p = JSON.parse(JSON.stringify(d.prefs)); p.on = on;
                p.setupDone=true;
                return savePrefs(p);
            });
        }
        function drawTools() {
            var inn = ctx.isIn();
            tmenu.innerHTML =
                (webAllowed() ? '<label class="pza-sw"><input type="checkbox" data-t="web"' + (webOn() ? ' checked' : '') + '><span><b>Web search</b><small>Used only when the Help Center has no answer. Results are labelled.</small></span></label>' : '<p class="pza-fineprint">Web search is turned off for everyone right now.</p>') +
                (inn ? '<label class="pza-sw"><input type="checkbox" data-t="pers"' + (persOn() ? ' checked' : '') + '><span><b>Personalised answers</b><small>Shares the profile details PhotoZone allows. See exactly what in Settings.</small></span></label>'
                    : '<p class="pza-fineprint"><a href="/auth/login">Sign in</a> to personalise answers.</p>') +
                '<label class="pza-sw"><input type="checkbox" data-t="page"' + (pageOn() ? ' checked' : '') + '><span><b>Read this page</b><small>Shares the visible text of the page you are on so the AI can help with errors. Typed text and passwords are never read. Account and billing pages share only their on-screen messages.</small></span></label>' +
                '<button type="button" class="pza-btn sm" data-t="settings">All settings</button>'; paintPg();
        }
        tools.addEventListener('click', function (e) {
            var b = e.target.closest('[data-tbtn]'); if (b) { tools.classList.toggle('open'); b.setAttribute('aria-expanded', String(tools.classList.contains('open'))); return; }
            if (e.target.closest('[data-t="settings"]')) { tools.classList.remove('open'); openSettings('me'); }
        });
        tmenu.addEventListener('change', function (e) {
            var t = e.target; if (!t.matches('[data-t]')) return;
            if (t.dataset.t === 'page') { uiSet('page', t.checked); paintPg(); return; }
            var p = t.dataset.t === 'web' ? setWeb(t.checked) : setPers(t.checked);
            Promise.resolve(p).then(drawTools).catch(function (err) { t.checked = !t.checked; chat.append(errNode(err.message)); });
        });
        D.addEventListener('click', function (e) { if (tools.classList.contains('open') && !tools.contains(e.target)) tools.classList.remove('open'); });

        /* ---------- asking ---------- */
        var picker=mk('input'), row=mk('div','pza-photo-row'), rail=mk('div','pza-photo-rail'), photoSuggestion=mk('div','pza-photo-actions');
        picker.type='file';picker.multiple=true;picker.hidden=true;picker.accept='image/*,.cr2,.cr3,.dng,.arw,.nef,.raf,.orf,.rw2';
        function photoTool(label,svg,click){
            var b=mk('button');b.type='button';
            b.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+svg+'</svg>';
            b.append(D.createTextNode(label));b.onclick=click;row.append(b);return b;
        }
        var attach=photoTool('Add photos','<rect x="3" y="5" width="16" height="16" rx="4"/><path d="M3 16l5-5 4 4 2-2 5 5M18 2v6m-3-3h6"/>',function(){picker.click();});
        var imgPick=mk('input');imgPick.type='file';imgPick.accept='image/jpeg,image/png,image/webp';imgPick.hidden=true;
        var askImg=photoTool('Ask about a photo','<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',function(){
            if(!curUser()){var hello0=chat.querySelector('.pza-hello');if(hello0)hello0.remove();setView('chat');chat.append(errNode('Please sign in to ask about a photo.'));return;}
            imgPick.click();
        });
        askImg.className='pza-askimg';
        photoTool('Scheduled','<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h3"/>',function(){openPhotos([],'queue');});
        var recipeReady;
        function ensureRecipes(){
            if(window.PZGRecipes)return Promise.resolve();
            if(!recipeReady)recipeReady=ctx.loadScript('https://cdn.photozonegraphy.com/js/photo-recipes.js?v=entry1',function(){return !!window.PZGRecipes;}).catch(function(){recipeReady=null;});
            return recipeReady;
        }
        ensureRecipes();
        function suggestPhotos(chips){
            photoSuggestion.replaceChildren();
            photoSuggestion.hidden=!chips.length;
            chips.forEach(function(pair){
                var b=mk('button','pza-photo-action',pair[0]);b.type='button';
                b.onclick=function(){openPhotos([],pair[1]==='select'?'select':{command:pair[1]});};
                photoSuggestion.append(b);
            });
        }
        photoSuggestion.setAttribute('role','group');
        photoSuggestion.setAttribute('aria-label','Suggested photo commands');
        form.querySelector('.pza-in').prepend(row,picker,rail);
        var photoLoad,photoSession=0;
        var readyNote=mk('div','pza-photo-ready'),lastItems=[];
        readyNote.setAttribute('role','status');
        readyNote.setAttribute('data-pz-private','');
        function updateFiles(items,remove,working){
            rail.replaceChildren();
            lastItems=items;
            attach.disabled=working;
            ta.placeholder=working?'Processing photos…':photoOnly()?'Photo commands only':items.length?items.length===1?'What should I do with this photo?':'What should I do with these photos?':'Ask anything';
            items.slice(0,4).forEach(function(x){
                var b=mk('button');b.type='button';b.disabled=working;b.classList.toggle('unselected',!x.on);b.title='Remove '+x.file.name;b.setAttribute('aria-label',b.title);
                if(x.file.type.startsWith('image/')){var i=mk('img');i.src=x.url;i.alt='';b.append(i);}else b.textContent='RAW';
                b.onclick=function(){remove(x);};rail.append(b);
            });
            if(items.length>4){
                var more=mk('button','pza-rest','+'+(items.length-4));more.type='button';more.disabled=working;
                more.title='Manage all photos';more.setAttribute('aria-label',more.title);
                more.onclick=function(){openPhotos([],'select');};rail.append(more);
            }
            if(!items.length||working){suggestPhotos([]);readyNote.remove();}
            else if(readyNote.isConnected)photoReady(items.length);
        }
        function photoReady(n){
            var cert=lastItems.some(function(x){return /certif|qr[-_]/i.test(x.file.name);})||/certificat/i.test(location.pathname);
            var copy=cert?'Try “Is this certificate genuine?”':n>1?'Try “Compress the first two to 500 KB” or choose a command.':'Try “Convert to WebP” or choose a command.';
            readyNote.replaceChildren(mk('b','',n+' photo'+(n===1?'':'s')+' ready'),mk('span','',copy),photoSuggestion);
            chat.append(readyNote);body.scrollTop=body.scrollHeight;
        }
        function openPhotos(files,mode){
            if(settingUp||attach.disabled)return;
            setView('chat');
            var session=photoSession;
            if(!photoLoad)photoLoad=ctx.loadScript('https://cdn.photozonegraphy.com/js/photo-studio.js?v=vision7',function(){return !!window.PhotoZoneStudio?.mount;});
            return Promise.all([photoLoad,ensureRecipes()]).then(function(){
                if(!window.PZGRecipes&&mode?.command)throw Error('Photo commands unavailable');
                if(session!==photoSession)return;
                var hello=chat.querySelector('.pza-hello');if(hello)hello.remove();
                readyNote.remove();
                var echo=chat.querySelector('[data-photo-question]');
                if(echo)echo.remove();
                if(mode?.typed){
                    echo=mk('div','pza-q',mode.command);
                    echo.setAttribute('data-photo-question','');echo.setAttribute('data-pz-private','');
                    chat.append(echo);
                }
                return window.PhotoZoneStudio.mount({chat:chat,body:body,update:updateFiles,ready:photoReady,suggest:suggestPhotos,choose:function(){picker.click();},ask:function(q){ta.value=q.slice(0,ctx.len());onInput();ta.focus();}},files||[],mode);
            }).catch(function(){
                photoLoad=null;chat.append(errNode('Could not load the photo tools.',function(){openPhotos(files,mode);}));body.scrollTop=body.scrollHeight;
            });
        }
        /* Ask about a photo: alt text, a detailed description, a summary, captions, keywords or a question of your own. One picture, nothing is saved. */
        var IMG_TASKS=[['alt','Alt text'],['visuals','Detailed description'],['summary','Short summary'],['captions','Caption ideas'],['tags','Keywords']];
        imgPick.onchange=function(){var f=imgPick.files[0];imgPick.value='';if(f)askAboutImage(f);};
        function askAboutImage(file){
            if(busy||locked)return;
            if(!/^image\/(jpeg|png|webp)$/.test(file.type)){chat.append(errNode('Use a JPEG, PNG or WebP picture.'));return;}
            if(file.size>12*1048576){chat.append(errNode('That picture is over 12 MB. Use a smaller one.'));return;}
            setView('chat');clearFollow();
            var hello=chat.querySelector('.pza-hello');if(hello)hello.remove();
            var art=mk('article','pza-turn'),card=mk('div','pza-imgcard'),im=D.createElement('img'),side=mk('div','pza-imgside'),chips=mk('div','pza-imgchips');
            im.src=URL.createObjectURL(file);im.alt='The photo you attached';card.append(im);
            side.append(mk('p','pza-imgttl','What do you want from this photo?'));
            var cust=D.createElement('input'),go=mk('button','pza-btn sm','Ask'),box=mk('div','pza-imgcustom'),btns=[];
            cust.type='text';cust.maxLength=300;cust.placeholder='Or ask your own question about it';go.type='button';go.disabled=true;
            function lockAll(on){btns.forEach(function(b){b.disabled=on;});go.disabled=on||cust.value.trim().length<3;}
            function run(task,text,label){
                if(busy)return;
                art.append(mk('div','pza-q',label));
                lockAll(true);setBusy(true);
                var sb=statusBox();sb.add('Looking at your photo');art.append(sb.node);var o=mk('div');art.append(o);art.scrollIntoView({block:'end'});
                var fd=new FormData();fd.append('image',file,file.name||'photo');fd.append('task',task);if(text)fd.append('text',text);
                Promise.all([
                    fetch('/ai-search/image-ask',{method:'POST',credentials:'same-origin',headers:{'X-PZG-Help':'1'},body:fd})
                        .catch(function(){throw new Error('Could not reach PhotoZone. Check your connection and try again.');})
                        .then(function(r){return r.json().catch(function(){return null;}).then(function(d){if(!r.ok||!d||d.error)throw new Error((d&&d.error)||'Something went wrong. Please try again.');return d;});}),
                    md()
                ]).then(function(res){
                    var d=res[0];sb.node.remove();
                    var an=answerNode({answer:d.text,sources:[]});an.classList.add('pza-new');o.append(an);
                    if(d.quota&&d.quota.day_limit!=null)o.append(mk('p','pza-imgnote','Photo questions left today: '+Math.max(0,d.quota.day_limit-d.quota.day_used)));
                    if(task==='custom'){cust.value='';}
                }).catch(function(e){sb.node.remove();o.append(errNode(e.message));})
                  .then(function(){setBusy(false);lockAll(false);body.scrollTop=body.scrollHeight;});
            }
            IMG_TASKS.forEach(function(t){var b=mk('button','',t[1]);b.type='button';b.onclick=function(){run(t[0],'',t[1]);};btns.push(b);chips.append(b);});
            function custom(){var v=cust.value.trim();if(v.length<3||busy)return;run('custom',v,v);}
            cust.oninput=function(){go.disabled=busy||cust.value.trim().length<3;};
            cust.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();custom();}};
            go.onclick=custom;
            box.append(cust,go);side.append(chips,box);side.append(mk('p','pza-imgnote','Only this picture is sent to the AI. It is not saved.'));card.append(side);
            art.append(card);chat.append(art);art.scrollIntoView({block:'start'});
        }
        picker.onchange=function(){var files=Array.from(picker.files);picker.value='';if(files.length)openPhotos(files);};
        panel.addEventListener('dragover',function(e){if(Array.from(e.dataTransfer.types).includes('Files'))e.preventDefault();});
        panel.addEventListener('drop',function(e){if(e.dataTransfer.files.length){e.preventDefault();openPhotos(Array.from(e.dataTransfer.files));}});
        ta.addEventListener('paste',function(e){if(e.clipboardData.files.length){e.preventDefault();openPhotos(Array.from(e.clipboardData.files));}});
        function ask(text, suggestionId) {
            var qs = String(text == null ? ta.value : text).trim();
            if(settingUp||!qs||busy||attach.disabled||(locked&&!photoOnly())||qs.length>ctx.len())return Promise.resolve();
            if(!window.PZGRecipes&&recipeReady){
                var current=photoSession;
                return recipeReady.then(function(){if(current===photoSession&&window.PZGRecipes)return ask(qs,suggestionId);
                    if(current===photoSession)return sendQuestion(qs,suggestionId);});
            }
            if(window.PZGRecipes?.parse(qs,!!rail.children.length,window.PhotoZoneStudio?.previous?.())){
                if(text==null||ta.value.trim()===qs){ta.value='';onInput();saveDraft();}
                return openPhotos([],{command:qs,typed:true});
            }
            return sendQuestion(text,suggestionId);
        }
        function sendQuestion(text,suggestionId){
            var qs=String(text==null?ta.value:text).trim();
            if (/verif.*certificat|certificat.*verif/i.test(qs)) attach.lastChild.textContent='Add certificate';
            if (!qs || busy || locked || qs.length > ctx.len()) return Promise.resolve();
            setView('chat'); clearFollow();
            var hello = chat.querySelector('.pza-hello'); if (hello) hello.remove();
            var art = mk('article', 'pza-turn'); art.append(mk('div', 'pza-q', qs));
            var sb = statusBox(); art.append(sb.node); chat.append(art);
            var submitted = text == null || qs === ta.value.trim(), sentOwner = draftOwner;
            if (submitted) { ta.value = ''; onInput(); }
            setBusy(true); sb.add('Checking your message');
            ctl = new AbortController(); var to = setTimeout(function () { ctl.abort(); }, 90000);
            var last = turnsMem[turnsMem.length - 1], contestCard = 0;
            if (curPath() === '/contests') {
                var anchor = /^#contest-(\d+)$/.exec(location.hash);
                var cards = Array.prototype.filter.call(D.querySelectorAll('article[id^="contest-"]'), function (el) { var bx = el.getBoundingClientRect(); return bx.height > 0 && bx.bottom > 0 && bx.top < innerHeight; });
                var sel = cards.length === 1 ? cards[0].id.match(/^contest-(\d+)$/) : null;
                contestCard = Number((sel || anchor || [])[1]) || 0;
            }
            var bmOwner = curUser(), bmKey = 'pz-ai-saved-contests:' + (bmOwner || 'guest'), saved = [];
            try { var items = JSON.parse(ls.get(bmKey) || '[]'); if (Array.isArray(items)) saved = items.filter(Number.isSafeInteger).slice(0, 30); } catch (e) { }
            var siteContext = Object.assign({}, last && last.siteContext);
            if (/\b(saved|bookmarked) contests?\b/i.test(qs)) siteContext.saved = saved;
            var range = 0; if (/^\/user\/analytics(?:\.php)?\/?$/.test(location.pathname)) { var rb = D.querySelector('[data-act="range"][aria-pressed="true"]'); range = Number(rb && rb.dataset.r || 0); }
            var payload = { q: qs, thread: thread, suggestionId: suggestionId || 0, request: uuid(), contestCard: contestCard, siteContext: siteContext, analyticsRange: range, web: webOn(), page: pageSnapshot() };
            return Promise.all([stream(payload, sb.add, ctl.signal), md()]).then(function (res) {
                var d = res[0];
                thread = d.thread || thread; sb.node.remove();
                if (d.turn && d.ctx && d.ctx.length) d.turn.ctx = d.ctx;
                if (d.turn && d.actions && d.actions.length) d.turn.actions = d.actions;
                if (d.turn && Number.isSafeInteger(d.turn.bookmarkId) && curUser() === bmOwner) {
                    try { ls.set(bmKey, JSON.stringify([d.turn.bookmarkId].concat(saved.filter(function (id) { return id !== d.turn.bookmarkId; })).slice(0, 30))); d.turn.answer += '\n\nSaved on this device.'; } catch (e) { d.turn.answer += '\n\nYour browser could not save this contest.'; }
                }
                if (submitted && !ta.value && sentOwner === draftOwner) saveDraft();
                if (!d.refused) { turnsMem.push(d.turn); persist(); }
                articleFor.set(d.turn, art); var an = answerNode(d.turn); an.classList.add('pza-new'); art.append(an);
                showFollow(art, d.followups);
                art.scrollIntoView({ block: 'start' });
                if (d.quota) setQuota(d.quota);
                if (d.pause > 0) lockBlocked();
            }).catch(function (e) {
                sb.node.remove(); var dd = e.data || {};
                if (dd.quota) paintQuota(dd.quota);
                if (['limit_daily', 'limit_month', 'blocked', 'paused', 'ai_off'].indexOf(dd.code) > -1) {
                    art.remove(); if (!ta.value && submitted) { ta.value = qs; onInput(); saveDraft(); }
                    if (dd.code === 'ai_off') lockAiOff(); else if (dd.code === 'blocked') lockBlocked(); else if (dd.code === 'paused') lockPaused(); else lockLimit(dd.code === 'limit_month' ? 'month' : 'daily', dd.quota);
                } else {
                    if (submitted && !ta.value) { ta.value = qs; onInput(); saveDraft(); }
                    art.append(errNode(e.name === 'AbortError' ? 'That took too long. Please try again.' : e.message, function () { art.remove(); ask(qs); }));
                }
            }).then(function () { clearTimeout(to); setBusy(false); if (!locked && matchMedia('(min-width:768px)').matches) ta.focus(); });
        }
        function reset(silent) {
            photoSession++;window.PhotoZoneStudio?.reset?.();updateFiles([],null,false);attach.lastChild.textContent='Add photos';
            if (busy) return;
            ta.value = ''; onInput(); saveDraft(); thread = ''; turnsMem = []; chat.replaceChildren(); if (!silent) chat.append(welcome());
            setView('chat'); body.scrollTop = 0; persist();
        }

        /* ---------- settings: personalise, chats, usage ---------- */
        var PANES = [['me', 'Personalise'], ['chats', 'Chats'], ['use', 'Usage']];
        function sw(attr, title, desc, on) { return '<label class="pza-sw"><input type="checkbox" ' + attr + (on ? ' checked' : '') + '><span><b>' + esc(title) + '</b><small>' + esc(desc) + '</small></span></label>'; }
        function rad(attr, opts, cur) { return '<div class="pza-rad" ' + attr + '>' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + (o[0] === cur ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
        function sentHtml(d) {
            return '<div class="pza-sent" data-sent><b>What is shared with the AI</b>' + (d.preview && d.preview.length ? '<dl>' + d.preview.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' : '<p class="pza-fineprint">Nothing about you is shared right now.</p>') +
                '<p class="pza-fineprint">Chat personalisation excludes your full name, email, city, bio, links, payments and uploads. Photos you submit for AI processing are handled separately. Your name is added by PhotoZone after the answer.</p></div>';
        }
        function paneMe(el) {
            if (!ctx.isIn()) { el.innerHTML = '<p>Sign in to personalise answers. Guests share only the page they are on.</p><p><a href="/auth/login">Sign in</a></p>'; return Promise.resolve(); }
            return ensurePrefs().then(function (d) {
                var p = d.prefs, opt = d.defs.filter(function (x) { return !x.basic && x.allowed; });
                var h = sw('data-pref="on"', 'Personalised answers', 'Uses only the profile details you select below.', p.on);
                h += sentHtml(d);
                if (opt.length) h += '<details class="pza-more"><summary>Choose what is shared</summary>' + opt.map(function (x) { return sw('data-pref="f_' + x.k + '"', x.label, x.desc, p.fields[x.k]); }).join('') + '</details>';
                h += '<h4>Web search</h4>' + (webAllowed() ? sw('data-pref="web"', 'Search the web when the Help Center has no answer', 'Off by default. Web answers are labelled and may not relate to PhotoZone Graphy.', p.web === true) : '<p class="pza-fineprint">Turned off for everyone by PhotoZone.</p>');
                if (d.name_on) h += '<h4>How should I address you?</h4>' + rad('data-name', [['first', 'First name'], ['full', 'Full name'], ['none', 'No name']], p.name);
                h += '<h4>Answer length</h4>' + rad('data-style', [['', 'Default'], ['short', 'Short'], ['balanced', 'Balanced'], ['detailed', 'Detailed']], p.style || '');
                el.innerHTML = h;
            }).catch(function (e) { el.replaceChildren(errNode(e.message, function () { paneMe(el); })); });
        }
        function prefsFromUi() {
            var g = function (k) { var e = setEl.querySelector('[data-pref="' + k + '"]'); return e ? e.checked : undefined; }, f = {};
            prefsCache.defs.forEach(function (x) { var v = g('f_' + x.k); if (v !== undefined) f[x.k] = v; });
            var on = function (s) { return setEl.querySelector(s + ' .on'); };
            var p = { on: !!g('on'), fields: f, name: on('[data-name]') ? on('[data-name]').dataset.v : prefsCache.prefs.name, style: on('[data-style]') ? on('[data-style]').dataset.v : prefsCache.prefs.style };
            var web = g('web'); p.web = web === undefined ? prefsCache.prefs.web === true : web;
            return p;
        }
        function queueSave() {
            clearTimeout(saveT);
            saveT = setTimeout(function () { saveT = 0; if (!prefsCache) return; savePrefs(prefsFromUi()).then(function (d) { var box = setEl.querySelector('[data-sent]'); if (box) box.outerHTML = sentHtml(d); drawTools(); }).catch(function (e) { setEl.prepend(errNode(e.message)); }); }, 350);
        }
        function rowHtml(t) { return '<div class="pza-row" data-t="' + esc(String(t.title).toLowerCase()) + '"><button type="button" class="t" data-open="' + esc(t.id) + '"><b>' + esc(t.title) + '</b><small>' + esc(ctx.rel(t.ts * 1000)) + '</small></button><button type="button" class="pza-btn sm" data-export="' + esc(t.id) + '" data-title="' + esc(t.title) + '" data-fmt="md">Export</button><button type="button" class="pza-btn sm danger" data-del="' + esc(t.id) + '">Delete</button></div>'; }
        function paneChats(el) {
            chatOffset = 0;
            return api('list_page', { offset: 0 }).then(function (d) {
                var h = '';
                if (cfg().persist) h += sw('data-keep', 'Keep this panel open', 'Stays open, with your chat, when you go to other pages.', uiGet('keep'));
                if (!d.member) { el.innerHTML = h + '<p>Sign in to keep your chats. Guest chats last only for this browser session.</p><p><a href="/auth/login">Sign in</a></p>'; return; }
                h += d.can_save ? sw('data-save', 'Save my chats', d.gpc && !consentOn() ? 'Your browser sends a privacy signal, so chats are temporary unless you turn this on.' : 'Saved chats are private to your account and removed after ' + d.keep + ' days.', saveOn() && (!d.gpc || consentOn())) : '<p class="pza-fineprint">Saving chats is turned off.</p>';
                h += '<div style="display:flex;gap:8px;margin-top:10px;align-items:center"><button type="button" class="pza-btn danger" data-clear>Delete all chats</button><span class="pza-fineprint" style="margin:0">' + d.total + ' saved</span></div>';
                h += '<p class="pza-fineprint">Deleted chats leave your list. PhotoZone keeps a copy for ' + d.archive + ' days for safety review, then removes it.</p>';
                h += '<input class="pza-find" type="search" placeholder="Search the chats on this page" aria-label="Search chats" data-find><div data-list>' + (d.threads.length ? d.threads.map(rowHtml).join('') : '<p class="pza-fineprint">No saved chats yet.</p>') + '</div>';
                h += '<div data-more-wrap style="margin-top:8px"' + (d.threads.length < d.total ? '' : ' hidden') + '><button type="button" class="pza-btn" data-more>Load more</button></div>';
                if (d.recent.length) h += '<div class="pza-grp">Recent searches</div>' + d.recent.map(function (r) { return '<div class="pza-row"><button type="button" class="t" data-use="' + esc(r.query_text) + '"><b>' + esc(r.query_text) + '</b></button><button type="button" class="pza-btn sm" data-delr="' + esc(r.id) + '">Remove</button></div>'; }).join('');
                el.innerHTML = h; chatOffset = d.threads.length;
            }).catch(function (e) { el.replaceChildren(errNode(e.message, function () { paneChats(el); })); });
        }
        function loadMore(btn) {
            btn.disabled = true;
            return api('list_page', { offset: chatOffset }).then(function (d) {
                var list = setEl.querySelector('[data-list]'); list.insertAdjacentHTML('beforeend', d.threads.map(rowHtml).join('')); chatOffset += d.threads.length;
                if (chatOffset >= d.total || !d.threads.length) setEl.querySelector('[data-more-wrap]').hidden = true;
            }).catch(function (e) { setEl.prepend(errNode(e.message)); }).then(function () { btn.disabled = false; });
        }
        function exportChat(id, title, fmt) {
            return api('open', { thread: id }).then(function (d) {
                var base = (String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'chat') + '-' + new Date().toISOString().slice(0, 10);
                if (fmt === 'json') download(base + '.json', 'application/json', JSON.stringify({ title: title, exported: new Date().toISOString(), turns: d.turns.map(function (t) { return { question: t.question, answer: t.answer, sources: (t.sources || []).filter(function (s) { return s && s.url; }) }; }) }, null, 2));
                else download(base + '.md', 'text/markdown', '# ' + title + '\n\n' + d.turns.map(function (t) { return '**You:** ' + t.question + '\n\n**PhotoZone AI:** ' + t.answer + '\n' + (t.sources || []).filter(function (s) { return s && s.url; }).map(function (s) { return '\n- ' + (s.title || 'Source') + ': ' + s.url; }).join('') + '\n'; }).join('\n---\n\n'));
            });
        }
        function chartSvg(labels, q, w) {
            var W = 340, H = 140, pl = 24, pb = 18, pt = 8, n = labels.length, mx = Math.max(1, Math.max.apply(null, q)), bw = (W - pl - 4) / n, s = '<svg class="pza-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Questions and web searches over the last 14 days">';
            [0, .5, 1].forEach(function (g) { var y = pt + (H - pt - pb) * (1 - g); s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#d1d9e0"/><text x="' + (pl - 4) + '" y="' + (y + 3) + '" text-anchor="end">' + Math.round(mx * g) + '</text>'; });
            labels.forEach(function (l, i) {
                var x = pl + i * bw + 2, h1 = (H - pt - pb) * q[i] / mx, h2 = (H - pt - pb) * Math.min(w[i], q[i]) / mx, y = H - pb;
                s += '<rect x="' + x + '" y="' + (y - h1) + '" width="' + Math.max(2, bw - 4) + '" height="' + h1 + '" fill="#6b4bff"><title>' + l + ': ' + q[i] + ' questions, ' + w[i] + ' web searches</title></rect>';
                if (h2 > 0) s += '<rect x="' + x + '" y="' + (y - h2) + '" width="' + Math.max(2, bw - 4) + '" height="' + h2 + '" fill="#1f2328"/>';
                if (i === 0 || i === n - 1) s += '<text x="' + (i === 0 ? x : x + bw - 4) + '" y="' + (H - 4) + '" text-anchor="' + (i === 0 ? 'start' : 'end') + '">' + l.slice(5) + '</text>';
            });
            return s + '</svg>';
        }
        function useNumbers(qt) {
            var pack = qt.pack || 0, own = Math.max(0, qt.left - pack);
            var pct = Math.max(0, Math.min(100, own / qt.limit * 100)), secs = Math.max(60, (qt.reset || 0) - (Date.now() - quotaAt) / 1000);
            return { head: own + ' of ' + qt.limit + ' left today' + (pack ? ', plus ' + pack + ' in your AI pack' : ''), pct: pct, sub: 'Resets in ' + fmtLeft(secs) + ' (00:00 UTC). Greetings and quick answers are free and not counted.' };
        }
        function updateUsageNumbers() {   // the chart is drawn once; polling only touches these numbers
            var h = setEl.querySelector('[data-use-head]'); if (!h || !quota || !(quota.limit > 0)) return;
            var u = useNumbers(quota); h.textContent = u.head; setEl.querySelector('[data-use-meter]').style.width = u.pct + '%'; setEl.querySelector('[data-use-sub]').textContent = u.sub;
        }
        function paneUse(el) {
            usageDrawn = false;
            return (quota ? Promise.resolve() : refreshQuota()).then(function () {
                var qt = quota; if (!qt) throw new Error('Could not load your usage.');
                var top = !(qt.limit > 0) ? '<div class="pza-use"><b>No AI questions on this plan</b><span class="pza-fineprint">Quick answers are still free.</span></div>'
                    : '<div class="pza-use"><b data-use-head></b><div class="pza-meter"><i data-use-meter></i></div><p class="pza-fineprint" data-use-sub></p></div>';
                el.innerHTML = top + '<h4>Last 14 days</h4><div data-chart><p class="pza-fineprint">Loading chart</p></div><p class="pza-fineprint">Plan: ' + esc(qt.plan === 'guest' ? 'Not signed in' : qt.plan.charAt(0).toUpperCase() + qt.plan.slice(1)) + '</p>' +
                    (qt.next ? '<p><a href="' + esc(qt.next.href) + '">' + esc(qt.next.cta) + '</a> for up to ' + qt.next.limit + ' questions a day.</p>' : '') +
                    (qt.plan !== 'guest' ? '<p><a href="/checkout#ai">Get an AI pack</a> for extra requests.</p>' : '');
                updateUsageNumbers();
                return api('usage').then(function (d) {
                    var box = el.querySelector('[data-chart]'); if (!box) return;
                    var names = { help: 'Help Center', web: 'Web search', local: 'Quick answers', people: 'People lookup', site: 'Your account data', general: 'General', refused: 'Declined' };
                    box.innerHTML = chartSvg(d.labels, d.questions, d.web) + '<div class="pza-legend"><span><i style="background:#6b4bff"></i>Questions</span><span><i style="background:#1f2328"></i>Web searches</span></div>' +
                        (Object.keys(d.routes).length ? '<h4>This month, by source</h4><dl class="pza-sent" style="margin:0"><dl>' + Object.keys(d.routes).map(function (k) { return '<dt>' + esc(names[k] || k) + '</dt><dd>' + d.routes[k] + '</dd>'; }).join('') + '</dl></dl>' : '');
                    usageDrawn = true;
                });
            }).catch(function (e) { el.replaceChildren(errNode(e.message, function () { paneUse(el); })); });
        }
        function paintPane() { var el = setEl.querySelector('[data-pane-body]'); if (!el) return; el.innerHTML = '<p class="pza-fineprint">Loading</p>'; return ({ me: paneMe, chats: paneChats, use: paneUse })[pane](el); }
        function openSettings(p) {
            if (p) pane = p; setView('set');
            setEl.innerHTML = '<div class="pza-tabs" role="tablist">' + PANES.map(function (x) { return '<button type="button" role="tab" class="pza-tab' + (x[0] === pane ? ' on' : '') + '" data-pane="' + x[0] + '" aria-selected="' + (x[0] === pane) + '">' + x[1] + '</button>'; }).join('') + '</div><div data-pane-body></div>';
            paintPane();
        }
        setEl.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b || busy) return;
            try {
                if (b.dataset.pane) { pane = b.dataset.pane; setEl.querySelectorAll('.pza-tab').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); }); paintPane(); }
                else if (b.closest('[data-name],[data-style]')) { b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); queueSave(); }
                else if (b.dataset.open) { api('open', { thread: b.dataset.open }).then(function (dd) { reset(true); thread = b.dataset.open; turnsMem = dd.turns; turnsMem.forEach(function (t, i) { t.n = i + 1; showTurn(t); }); persist(); setView('chat'); body.scrollTop = body.scrollHeight; restorePreviews(); }).catch(function (er) { setEl.prepend(errNode(er.message)); }); }
                else if (b.dataset.use) { setView('chat'); ta.value = b.dataset.use; onInput(); saveDraft(); ta.focus(); }
                else if (b.dataset.export) { var fmt = b.dataset.fmt === 'md' ? 'json' : 'md'; exportChat(b.dataset.export, b.dataset.title, b.dataset.fmt).catch(function (er) { setEl.prepend(errNode(er.message)); }); b.dataset.fmt = fmt; b.textContent = fmt === 'json' ? 'Export (Markdown)' : 'Export (JSON)'; }
                else if (b.dataset.del) sure(b, function () { return api('delete', { thread: b.dataset.del }).then(function () { if (thread === b.dataset.del) reset(false); var r = b.closest('.pza-row'); if (r) r.remove(); }); });
                else if (b.dataset.delr) { api('delete', { id: +b.dataset.delr }).then(function () { var r = b.closest('.pza-row'); if (r) r.remove(); }); }
                else if (b.hasAttribute('data-clear')) sure(b, function () { return api('clear').then(function () { reset(false); paintPane(); }); });
                else if (b.hasAttribute('data-more')) loadMore(b);
            } catch (err) { setEl.prepend(errNode(err.message)); }
        });
        setEl.addEventListener('change', function (e) {
            var t = e.target;
            if (t.matches('[data-pref]')) {

                queueSave();
            } else if (t.matches('[data-save]')) {
                if (t.checked) { ls.set('pzg_ai_nosave', null); ls.set('pzg_ai_consent', '1'); api('enable_history').catch(function () { }); } else { ls.set('pzg_ai_nosave', '1'); ls.set('pzg_ai_consent', null); }
            } else if (t.matches('[data-keep]')) { uiSet('keep', t.checked); persist(); }
        });
        setEl.addEventListener('input', function (e) { if (e.target.matches('[data-find]')) { var v = e.target.value.trim().toLowerCase(); setEl.querySelectorAll('.pza-row[data-t]').forEach(function (r) { r.hidden = !!v && r.dataset.t.indexOf(v) < 0; }); } });

        /* ---------- hand off to a person (live chat) ---------- */
        function loadChat() {
            return new Promise(function (res) {
                if (window.PZGLiveChat) return res();
                if (!D.querySelector('script[src*="/js/livechat.js"]')) { var s = D.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/livechat.js?v=20261210a'; s.defer = true; D.head.appendChild(s); }
                var done = false, fin = function () { if (!done) { done = true; res(); } };
                window.addEventListener('pzg:livechat-ready', fin, { once: true }); setTimeout(fin, 4000);
            });
        }
        function human() {
            var qs = turnsMem.slice(-2).map(function (t) { return (t && t.question) || ''; }).filter(Boolean), txt = qs.length ? 'Hi, I asked PhotoZone AI: "' + qs[qs.length - 1].slice(0, 220) + '". I still need help from a person.' : '';
            var go = function () { if (window.PZGLiveChat) { if (innerWidth < 1024) close(); window.PZGLiveChat.open({ text: txt }); } else location.href = '/contact'; };
            if (window.PZGLiveChat) go(); else loadChat().then(go);
        }

        /* ---------- wiring ---------- */
        ta.addEventListener('input', function () { onInput(); saveDraft(); });
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); ask(); } });
        form.addEventListener('submit', function (e) { e.preventDefault(); ask(); });
        panel.addEventListener('click', function (e) {
            var hl = e.target.closest('[data-human]'); if (hl) { e.preventDefault(); human(); return; }
            var b = e.target.closest('button'); if (!b) return;
            if (b.hasAttribute('data-close')) close();
            else if (b.hasAttribute('data-new')) { reset(false); if (!locked) ta.focus(); }
            else if (b.hasAttribute('data-gear')) { if (view === 'set') setView('chat'); else openSettings(); }
            else if (b.classList.contains('pza-chip')) ask(b.dataset.q, Number(b.dataset.sid));
            else if (b.dataset.fu) ask(b.dataset.fu);
        });
        panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        D.addEventListener('visibilitychange', function () { if (!D.hidden && isOpen()&&!settingUp) refreshQuota(); });
        function applyBanner() { bannerEl.hidden = !cfg().banner; bannerEl.textContent = cfg().banner || ''; }
        var settingUp=false, setupVersion=0, authVersion=0, guestReady=false;
        var setup=mk('section','pza-start');
        setup.hidden=true;setup.setAttribute('data-pz-private','');body.prepend(setup);
        function gate(value){
            settingUp=value;setup.hidden=!value;
            gear.disabled=$('[data-new]').disabled=value;
            if(value){chat.hidden=true;setEl.hidden=true;form.hidden=true;lockEl.hidden=true;body.scrollTop=0;}
        }
        function onboard(resume){
            var token=++setupVersion,member=ctx.isIn(),owner=cfg().userId;
            function current(){return token===setupVersion&&owner===cfg().userId&&isOpen();}
            function proceed(){if(!current())return;gate(false);setup.replaceChildren();resume();}
            if(member&&prefsCache?.prefs.setupDone||!member&&(guestReady||ls.get('pz_ai_guest_start')==='1'))return proceed();
            gate(true);
            setup.replaceChildren(mk('p','','Preparing your chat…'));
            function retry(e){
                if(current())setup.replaceChildren(errNode(e.message||'Could not load preferences.',function(){onboard(resume);}));
            }
            function choose(d){
                if(!current())return;
                if(d?.prefs.setupDone)return proceed();
                var fields=member?d.defs.filter(function(x){return x.allowed&&!x.basic&&d.prefs.fields[x.k];}).map(function(x){return x.label;}):[];
                var card=mk('div','pza-choice');
                var canUse=member&&fields.length>0;
                card.append(mk('div','pza-orb big'),mk('h2','',member?'Make PhotoZone AI yours':'Welcome to PhotoZone AI'),
                    mk('p','',canUse?'Turn on personalization for help tailored to your photography. You can change what you share in Settings.':
                        member?'You can use the assistant without sharing profile details.':'Sign in to personalize answers with your profile, or continue as a guest.'));
                if(canUse)card.append(mk('div','pza-fields','Profile details · '+fields.join(', ')));
                card.append(mk('small','',webOn()?'You can control web search under Tools.':'Web search is off. You can turn it on under Tools.'));
                function option(label,on){
                    var b=mk('button',on?'primary':'',label);b.type='button';
                    b.onclick=function(){
                        if(!member){guestReady=true;ls.set('pz_ai_guest_start','1');return proceed();}
                        card.querySelectorAll('button').forEach(function(x){x.disabled=true;});
                        savePrefs(Object.assign({},d.prefs,{setupDone:true,on:on,web:d.prefs.web===true})).then(proceed).catch(retry);
                    };card.append(b);
                }
                if(canUse)option('Turn on personalization',true);
                if(!member){var link=mk('a','primary','Sign in to personalize');link.href='/auth/login';card.append(link);}
                option(member?'Continue without personalization':'Continue as guest',false);
                setup.replaceChildren(card);
                card.querySelector('button,a').focus({preventScroll:true});
            }
            if(member)ensurePrefs().then(choose).catch(retry);else choose(null);
        }
        function open(qs, restore, photos) {
            if (!Number.isInteger(cfg().userId) && ctx.pending()) { ctx.pending().then(function () { if (Number.isInteger(cfg().userId)) open(qs, restore, photos); }); return; }
            opener = D.activeElement; panel.hidden = false;
            if (!restore) { R.classList.add('pz-ai-anim'); setTimeout(function () { R.classList.remove('pz-ai-anim'); }, 400); }
            R.classList.add('pz-ai-open'); launcher.setAttribute('aria-expanded', 'true'); ta.maxLength = ctx.len(); ta.placeholder = placeholderFor(); applyBanner(); drawTools();
            if (Number.isInteger(cfg().userId)) restoreDraft(cfg().userId);
            onboard(function(){beginChat(qs,restore,photos);});
        }
        function beginChat(qs,restore,photos){
            drawTools();
            if (!chat.children.length) {
                var s = {}; try { s = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { }
                if (cfg().persist && uiGet('keep') && Number.isInteger(cfg().userId) && s.owner === cfg().userId && s.turns && s.turns.length) {
                    thread = s.thread || ''; turnsMem = s.turns; turnsMem.forEach(function (t, i) { if (!t.n) t.n = i + 1; showTurn(t); }); body.scrollTop = body.scrollHeight; restorePreviews();
                } else chat.append(welcome());
            }
            setView('chat'); md().then(function () { if (isOpen()) turnsMem.forEach(function (t) { repaint(t); }); });
            requestAnimationFrame(autosize); refreshQuota(); clearInterval(poll); poll = setInterval(refreshQuota, 5000); persist();
            if (ctx.blocked()) lockBlocked();
            if (!restore) setTimeout(function () { if (isOpen()&&!settingUp&&!locked) ta.focus(); }, 60);
            if (photos) openPhotos([],photos);else if (qs) ask(qs);
        }
        function close() {
            setupVersion++;clearInterval(poll); panel.hidden = true; R.classList.remove('pz-ai-open'); R.classList.add('pz-ai-anim'); setTimeout(function () { R.classList.remove('pz-ai-anim'); }, 400);
            launcher.setAttribute('aria-expanded', 'false'); if (opener === launcher) launcher.focus(); persist();
        }
        return { open: open, close: close, isOpen: isOpen, sync: function () { applyBanner(); drawTools(); if (!isOpen()) return; if (!ctx.enabled() && lockKind !== 'paused') lockPaused(); else if (ctx.blocked() && lockKind !== 'blocked') lockBlocked(); } };
    }

    window.PZGAI = { create: create };
})();