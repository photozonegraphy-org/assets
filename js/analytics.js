/* analytics.js v4 - PhotoZone Graphy first-party analytics.
   Collects only what a browser shares without any permission prompt. Never reads form field values.
   Opt a browser out with: localStorage.setItem('pzg_notrack','1') */
(function () {
  if (window.__pzgAnalytics) return;
  window.__pzgAnalytics = true;
  try {
    var D = document, W = window, N = navigator, L = location, P = W.performance;
    try { if (localStorage.getItem('pzg_notrack') === '1') return; } catch (e) { }
    var TRACK = 'https://photozonegraphy.com/track', EVT = 'https://photozonegraphy.com/track_event';
    var RX = /^[a-f0-9]{32}$/, SENSITIVE = /token|key|code|pass|secret|auth|session|sig|otp|reset|email|phone/i;
    var UA = N.userAgent || '';

    function rc(n) { var m = D.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; }
    function wc(n, v, sec) { try { D.cookie = n + '=' + encodeURIComponent(v) + '; max-age=' + sec + '; path=/; SameSite=Lax' + (L.protocol === 'https:' ? '; Secure' : ''); } catch (e) { } }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    function hex(n) {
      var o = '', i;
      try { var a = new Uint8Array(n / 2); W.crypto.getRandomValues(a); for (i = 0; i < a.length; i++) o += ('0' + a[i].toString(16)).slice(-2); }
      catch (e) { o = ''; for (i = 0; i < n; i++) o += Math.floor(Math.random() * 16).toString(16); }
      return o;
    }
    function mm(q) { try { return W.matchMedia(q).matches; } catch (e) { return false; } }

    /* identity: the device id survives cookie clears (mirrored in localStorage); a session ends after 30 minutes idle */
    var did = rc('pzg_did'); if (!RX.test(did || '')) did = ls('pzg_did'); if (!RX.test(did || '')) did = hex(32);
    wc('pzg_did', did, 31536000); ls('pzg_did', did);
    var sid = rc('pzg_asid'); if (!RX.test(sid || '')) sid = hex(32);
    function touch() { wc('pzg_asid', sid, 1800); }
    touch();

    function send(url, o) {
      touch();
      try {
        var body = JSON.stringify(o);
        if (N.sendBeacon && N.sendBeacon(url, new Blob([body], { type: 'application/json' }))) return;
        fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () { });
      } catch (e) { }
    }

    /* ---- graphics facts (also used for bot checks) ---- */
    var glInfo = null;
    function gl() {
      if (glInfo) return glInfo;
      glInfo = { r: '', v: '', ver: 0, mtx: 0 };
      try {
        var c = D.createElement('canvas'), g = c.getContext('webgl2'), ver = 2;
        if (!g) { g = c.getContext('webgl') || c.getContext('experimental-webgl'); ver = 1; }
        if (!g) return glInfo;
        var x = g.getExtension('WEBGL_debug_renderer_info');
        glInfo.r = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '').slice(0, 120);
        glInfo.v = String(x ? g.getParameter(x.UNMASKED_VENDOR_WEBGL) : '').slice(0, 80);
        glInfo.ver = ver; glInfo.mtx = g.getParameter(g.MAX_TEXTURE_SIZE) || 0;
        var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
      } catch (e) { }
      return glInfo;
    }

    /* ---- bot signals: each one on its own proves little, together they are reliable ---- */
    function botFlags() {
      var f = [], pl = N.platform || '', brave = !!(N.brave && N.brave.isBrave), isMobileUA = /Mobi|Android|iPhone/.test(UA);
      try {
        if (N.webdriver) f.push('wd');
        if (W.callPhantom || W._phantom || W.__nightmare) f.push('ph');
        if (W.__selenium_unwrapped || W.__webdriver_evaluate || W.domAutomation || W.domAutomationController || D.__selenium_unwrapped) f.push('sel');
        if (W.__playwright || W.__pw_manual || W._playwrightBinding || W.__pwInitScripts || W.__puppeteer_evaluation_script__ || W.puppeteer) f.push('pw');
        var cdc = false, k; for (k in D) { if (/^\$?cdc_/.test(k)) { cdc = true; break; } }
        if (cdc) f.push('cdc');
        if (/HeadlessChrome/.test(UA)) f.push('hl');
        if (/Chrome\//.test(UA) && !/Edg|OPR|CriOS|Android|SamsungBrowser|Mobile/.test(UA) && !W.chrome) f.push('nochrome');
        if (!N.languages || !N.languages.length) f.push('nolang');
        if ((W.outerWidth === 0 && W.outerHeight === 0) || !screen.width) f.push('zero');
        var g = gl().r;
        if (/SwiftShader|llvmpipe|Mesa OffScreen/i.test(g)) f.push('swgl'); else if (/Microsoft Basic Render|VMware|VirtualBox|Parallels/i.test(g)) f.push('vmgl');
        if (/Chrome\//.test(UA) && !isMobileUA && !brave && N.plugins && N.plugins.length === 0) f.push('noplug');
        if (isMobileUA && N.maxTouchPoints === 0) f.push('touchmm');
        if ((/Windows/.test(UA) && !/Win/i.test(pl)) || (/Mac OS X/.test(UA) && !/Mac|iP/i.test(pl)) || (/Android/.test(UA) && !/Linux|Android/i.test(pl))) f.push('platmm');
        var uap = N.userAgentData && N.userAgentData.platform;
        var uaos = /Windows/.test(UA) ? 'Windows' : /Android/.test(UA) ? 'Android' : /CrOS/.test(UA) ? 'Chrome OS' : /Mac OS X/.test(UA) ? 'macOS' : /Linux|X11/.test(UA) ? 'Linux' : '';
        if (uap && uaos && uap !== uaos) f.push('uach_mm');
        var c = N.connection || {};
        if (c.effectiveType === '4g' && c.rtt === 0) f.push('rtt0');
        if ((screen.width === 800 && screen.height === 600) || (screen.width === 1024 && screen.height === 768) || (screen.width <= 640 && !isMobileUA)) f.push('lowres');
        if (!isMobileUA && W.outerWidth === W.innerWidth && W.outerHeight === W.innerHeight && !D.fullscreenElement && !mm('(display-mode: standalone)')) f.push('ohi');
      } catch (e) { }
      return f;
    }

    /* ---- per page-view state ---- */
    var pvid = '', S = null, lastAct = Date.now(), lastKey = '', firstDoc = true;
    var perf = { lcp: 0, cls: 0, fcp: 0 };
    try { new PerformanceObserver(function (l) { var e = l.getEntries(); if (e.length) perf.lcp = Math.round(e[e.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) { }
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (!e.hadRecentInput) perf.cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { }
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.name === 'first-contentful-paint') perf.fcp = Math.round(e.startTime); }); }).observe({ type: 'paint', buffered: true }); } catch (e) { }

    function resetState(hard) { S = { hard: hard, vis: 0, eng: 0, maxScroll: 0, scrollPx: 0, clicks: 0, inter: 0, copies: 0, resErr: 0, events: 0, fired: {}, errs: 0, rage: [], hb: 0, nextHb: 8 }; }
    function cleanPath() {
      var q = [];
      try { new URLSearchParams(L.search).forEach(function (v, k) { if (!SENSITIVE.test(k)) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v).slice(0, 80))); }); } catch (e) { }
      var hr = /^#\//.test(L.hash) ? L.hash.split('?')[0].slice(0, 80) : '';   // hash routes such as the Cloud app's #/photos
      return (L.pathname + (q.length ? '?' + q.join('&') : '') + hr).slice(0, 500);
    }
    function routeKey() { return L.pathname + (/^#\//.test(L.hash) ? L.hash.split('?')[0] : ''); }
    function navType() { try { var n = P.getEntriesByType('navigation')[0]; return n ? n.type : ''; } catch (e) { return ''; } }

    function pageview(isRestore, hard) {
      pvid = hex(16); resetState(hard); lastKey = routeKey();
      var c = N.connection || N.mozConnection || N.webkitConnection || {}, u = {}, uad = N.userAgentData || null, g = gl();
      try { var sp = new URLSearchParams(L.search); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) { var v = sp.get(k); if (v) u[k] = v.slice(0, 150); }); } catch (e) { }
      var tz = '', loc = '', hc = ''; try { var ro = Intl.DateTimeFormat().resolvedOptions(); tz = ro.timeZone || ''; loc = ro.locale || ''; hc = ro.hourCycle || ''; } catch (e) { }
      var o = {
        v: 4, t: 'pv', sid: sid, did: did, pvid: pvid, path: cleanPath(), title: (D.title || '').slice(0, 255), ref: (isRestore || !hard) ? '' : (D.referrer || ''),
        ct: Date.now(), lang: (N.language || '').slice(0, 35), langs: (N.languages || []).slice(0, 4).join(','), tz: tz, tzo: new Date().getTimezoneOffset(), loc: loc, hc: hc,
        vw: W.innerWidth || 0, vh: W.innerHeight || 0, sw: screen.width || 0, sh: screen.height || 0, aw: screen.availWidth || 0, ah: screen.availHeight || 0,
        ori: (screen.orientation && screen.orientation.type) || '', dpr: W.devicePixelRatio || 1, cd: screen.colorDepth || 0,
        tp: N.maxTouchPoints || 0, cores: N.hardwareConcurrency || 0, mem: N.deviceMemory || 0, gpu: g.r, glv: g.v, glver: g.ver, mtx: g.mtx, plat: (N.platform || '').slice(0, 40),
        uam: uad ? (uad.mobile ? 1 : 0) : undefined, uab: uad && uad.brands ? uad.brands.map(function (b) { return b.brand + ' ' + b.version; }).join(', ').slice(0, 160) : '',
        cet: c.effectiveType || '', cty: c.type || '', cdl: c.downlink || 0, crtt: c.rtt || 0, sd: c.saveData ? 1 : 0,
        dnt: (N.doNotTrack === '1' || W.doNotTrack === '1') ? 1 : 0, gpc: N.globalPrivacyControl ? 1 : 0, ck: N.cookieEnabled ? 1 : 0, pdf: N.pdfViewerEnabled ? 1 : 0,
        cs: mm('(prefers-color-scheme: dark)') ? 'dark' : 'light', rm: mm('(prefers-reduced-motion: reduce)') ? 1 : 0, fc: mm('(forced-colors: active)') ? 1 : 0,
        con: mm('(prefers-contrast: more)') ? 'more' : (mm('(prefers-contrast: less)') ? 'less' : ''), hdr: mm('(dynamic-range: high)') ? 1 : 0,
        gam: mm('(color-gamut: rec2020)') ? 'rec2020' : (mm('(color-gamut: p3)') ? 'p3' : 'srgb'), hov: mm('(hover: hover)') ? 1 : 0,
        ptr: mm('(pointer: fine)') ? 'fine' : (mm('(pointer: coarse)') ? 'coarse' : 'none'), pwa: (mm('(display-mode: standalone)') || N.standalone) ? 1 : 0,
        brv: (N.brave && typeof N.brave.isBrave === 'function') ? 1 : 0, nav: hard ? navType() : 'spa', hl: D.visibilityState === 'hidden' ? 1 : 0, bf: botFlags()
      };
      for (var k in u) o[k] = u[k];
      send(TRACK, o);
      if (firstDoc && !sessionStorage.getItem('pzg_enr')) { try { sessionStorage.setItem('pzg_enr', '1'); } catch (e) { } setTimeout(enrich, 1500); }
      firstDoc = false;
    }
    function enrich() {
      var p = [], o = { t: 'enrich', sid: sid, did: did, pvid: pvid };
      try {
        var u = N.userAgentData;
        if (u && u.getHighEntropyValues) p.push(u.getHighEntropyValues(['model', 'platformVersion', 'architecture', 'bitness', 'fullVersionList']).then(function (h) {
          var fv = ''; (h.fullVersionList || []).some(function (b) { if (!/Not.?A.?Brand/i.test(b.brand)) { fv = b.brand + ' ' + b.version; return true; } });
          o.ch = { m: h.model || '', p: h.platform || u.platform || '', pv: h.platformVersion || '', a: h.architecture || '', b: h.bitness || '', fv: fv };
        }).catch(function () { }));
      } catch (e) { }
      try { if (N.getBattery) p.push(N.getBattery().then(function (b) { o.bl = Math.round(b.level * 100); o.bc = b.charging ? 1 : 0; }).catch(function () { })); } catch (e) { }
      if (p.length) Promise.all(p).then(function () { if (o.ch || o.bl !== undefined) send(TRACK, o); });
    }

    /* ---- progress: heartbeats while the page is open + the final summary ---- */
    function navTimes() { try { var n = P.getEntriesByType('navigation')[0]; if (n) return { ttfb: Math.round(n.responseStart), load: n.loadEventEnd > 0 ? Math.round(n.loadEventEnd) : 0, dom: Math.round(n.domInteractive) }; } catch (e) { } return {}; }
    function progress(kind) {
      if (!pvid || !S) return;
      var pg = Math.max(D.documentElement.scrollHeight, D.body ? D.body.scrollHeight : 0), o = { t: kind, sid: sid, did: did, pvid: pvid, dur: S.vis, eng: S.eng, ms: S.maxScroll, cc: S.clicks, it: S.inter, cp: S.copies, re: S.resErr, ph: pg, sp: S.scrollPx };
      if (S.hard) { var p = navTimes(); o.load = p.load || 0; o.ttfb = p.ttfb || 0; o.dom = p.dom || 0; o.fcp = perf.fcp; o.lcp = perf.lcp; o.cls = Math.round(perf.cls * 1000) / 1000; }
      send(EVT, o);
    }
    function act(e) { if (e && e.isTrusted === false) return; lastAct = Date.now(); if (S) S.inter = 1; }
    ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'wheel', 'pointerdown'].forEach(function (n) { D.addEventListener(n, act, { passive: true, capture: true }); });
    setInterval(function () {
      if (!S || D.visibilityState !== 'visible') return;
      S.vis++; if (Date.now() - lastAct < 30000) S.eng++;
      if (S.vis >= S.nextHb && S.hb < 45) { S.hb++; S.nextHb = S.nextHb < 20 ? 20 : (S.nextHb < 45 ? 45 : S.nextHb + 60); progress('hb'); }
    }, 1000);

    /* ---- events ---- */
    function ev(t, extra) {
      if (!pvid || !S || S.events >= 60) return;
      S.events++;
      var o = { t: t, sid: sid, did: did, pvid: pvid };
      for (var k in extra) o[k] = extra[k];
      send(EVT, o);
    }
    var CLICKABLE = 'a,button,input,select,textarea,summary,label,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[onclick],[data-track]';
    function pickTarget(t) {
      var el = t && t.closest ? t.closest(CLICKABLE) : null;
      if (el) return el;
      var n = t, i = 0;
      while (n && n.nodeType === 1 && i < 5) { try { if (getComputedStyle(n).cursor === 'pointer') return n; } catch (e) { } n = n.parentElement; i++; }
      return t;
    }
    function labelOf(el) {
      var tag = (el.tagName || '').toLowerCase(), type = (el.getAttribute && el.getAttribute('type') || '').toLowerCase();
      var l = (el.getAttribute && (el.getAttribute('data-track') || el.getAttribute('aria-label'))) || '';
      if (!l && (tag === 'input' || tag === 'textarea' || tag === 'select')) l = (type === 'submit' || type === 'button') ? el.value : (el.getAttribute('placeholder') || el.name || el.id || type || tag);   // never the typed value
      if (!l) l = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (!l) l = el.title || '';
      if (!l && el.querySelector) { var im = el.querySelector('img[alt]'); if (im) l = im.getAttribute('alt') || ''; }
      if (!l) l = el.id ? '#' + el.id : ((typeof el.className === 'string' && el.className.trim()) ? '.' + el.className.trim().split(/\s+/)[0] : tag);
      return String(l).replace(/\s+/g, ' ').trim().slice(0, 100);
    }
    var DL = /\.(pdf|zip|rar|7z|docx?|xlsx?|pptx?|csv|mp3|mp4|mov|dng|cr2|cr3|nef|arw|raw)$/i;
    function onClick(e) {
      if (e.isTrusted === false) return;
      act(e); if (!S) return; S.clicks++;
      var el = pickTarget(e.target), now = Date.now();
      S.rage = S.rage.filter(function (r) { return now - r.t < 700; }); S.rage.push({ t: now, x: e.clientX, y: e.clientY });
      if (S.rage.length >= 3 && Math.abs(S.rage[0].x - e.clientX) < 40 && Math.abs(S.rage[0].y - e.clientY) < 40 && !S.fired.rage) { S.fired.rage = 1; ev('rage', { tag: el.tagName, label: labelOf(el), href: '' }); }
      var tag = (el.tagName || 'el').toLowerCase(), href = '', t = 'click';
      var a = el.closest ? el.closest('a[href]') : null;
      if (a) {
        var raw = a.getAttribute('href') || ''; href = raw.split('?')[0].slice(0, 300);
        try { var url = new URL(a.href, L.href); if (url.hostname !== L.hostname && /^https?:$/.test(url.protocol)) { t = 'outbound'; href = url.hostname + url.pathname; } if (a.hasAttribute('download') || DL.test(url.pathname)) t = 'download'; } catch (x) { }
      }
      ev(t, { tag: tag, label: labelOf(a || el), href: href });
    }
    D.addEventListener('click', onClick, { passive: true, capture: true });
    D.addEventListener('auxclick', onClick, { passive: true, capture: true });
    D.addEventListener('submit', function (e) {
      act(e); var f = e.target; if (!f || f.tagName !== 'FORM') return;
      var a = ''; try { a = new URL(f.action, L.href).pathname; } catch (x) { }
      ev('click', { tag: 'form', label: ('submit: ' + (f.id || f.getAttribute('name') || a || 'form')).slice(0, 100), href: a });
    }, { passive: true, capture: true });
    D.addEventListener('copy', function () { if (S) { S.copies++; if (S.copies <= 3) ev('copy', { tag: 'page', label: 'text copied' }); } });
    W.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t !== W && t.tagName && /^(IMG|SCRIPT|LINK|VIDEO|AUDIO|SOURCE)$/.test(t.tagName)) {
        if (S) { S.resErr++; if (S.resErr <= 5) ev('res', { tag: t.tagName, label: String(t.currentSrc || t.src || t.href || t.tagName).split('?')[0].slice(0, 200) }); }
        return;
      }
      if (S && S.errs++ < 3) ev('js_error', { tag: 'js', label: String(e.message || 'error').slice(0, 160), href: String(e.filename || '').split('?')[0].slice(-120) + ':' + (e.lineno || 0) });
    }, true);

    var tk = false;
    function onScroll() {
      act(); if (tk || !S) return; tk = true;
      W.requestAnimationFrame(function () {
        tk = false; if (!S) return;
        var h = Math.max(D.documentElement.scrollHeight, D.body ? D.body.scrollHeight : 0) - W.innerHeight, y = W.scrollY || D.documentElement.scrollTop || 0;
        var pct = h <= 0 ? 100 : Math.min(100, Math.round((y / h) * 100));
        if (pct > S.maxScroll) S.maxScroll = pct;
        if (y > S.scrollPx) S.scrollPx = Math.round(y);
        [25, 50, 75, 100].forEach(function (th) { if (pct >= th && !S.fired['s' + th]) { S.fired['s' + th] = 1; ev('scroll', { percent: th }); } });
      });
    }
    W.addEventListener('scroll', onScroll, { passive: true });

    /* ---- leaving, returning, navigating inside the page ---- */
    D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'hidden') progress('end'); else touch(); });
    W.addEventListener('pagehide', function () { progress('end'); });
    W.addEventListener('pageshow', function (e) { if (e.persisted) { pageview(true, true); onScroll(); } });   // back/forward cache restore = a real new view
    function navigated() { if (routeKey() === lastKey) return; progress('end'); pageview(false, false); setTimeout(onScroll, 300); }
    ['pushState', 'replaceState'].forEach(function (m) { var o = history[m]; if (!o) return; history[m] = function () { var r = o.apply(this, arguments); setTimeout(navigated, 0); return r; }; });
    W.addEventListener('popstate', navigated);
    W.addEventListener('hashchange', navigated);

    function start() { pageview(false, true); onScroll(); }
    if (D.prerendering) D.addEventListener('prerenderingchange', start, { once: true }); else start();
  } catch (e) { }
})();
