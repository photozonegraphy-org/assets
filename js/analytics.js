(function () {
  if (window.__pzgAnalytics) return;
  window.__pzgAnalytics = true;
  try {
    var D = document, W = window, N = navigator, L = location, P = W.performance;
    var TRACK = 'https://photozonegraphy.com/track', EVT = 'https://photozonegraphy.com/track_event';
    var RX = /^[a-f0-9]{32}$/, SENSITIVE = /token|key|code|pass|secret|auth|session|sig|otp|reset/i;

    function rc(n) { var m = D.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; }
    function wc(n, v, sec) { try { D.cookie = n + '=' + encodeURIComponent(v) + '; max-age=' + sec + '; path=/; SameSite=Lax' + (L.protocol === 'https:' ? '; Secure' : ''); } catch (e) { } }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
    function hex(n) {
      var o = '', i;
      try { var a = new Uint8Array(n / 2); W.crypto.getRandomValues(a); for (i = 0; i < a.length; i++) o += ('0' + a[i].toString(16)).slice(-2); }
      catch (e) { o = ''; for (i = 0; i < n; i++) o += Math.floor(Math.random() * 16).toString(16); }
      return o;
    }

    /* identity: device id survives cookie clears (mirrored in localStorage); session = 30 min of inactivity */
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

    /* ---- bot signals ---- */
    var gpuName = '';
    function gpu() {
      if (gpuName) return gpuName;
      try {
        var c = D.createElement('canvas'), g = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (!g) return '';
        var x = g.getExtension('WEBGL_debug_renderer_info');
        gpuName = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '').slice(0, 120);
        var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
      } catch (e) { }
      return gpuName;
    }
    function botFlags() {
      var f = [], ua = N.userAgent || '', pl = N.platform || '';
      try {
        if (N.webdriver) f.push('wd');
        if (W.callPhantom || W._phantom || W.__nightmare) f.push('ph');
        if (W.__selenium_unwrapped || W.__webdriver_evaluate || W.domAutomation || W.domAutomationController || D.__selenium_unwrapped) f.push('sel');
        if (/HeadlessChrome/.test(ua)) f.push('hl');
        if (/Chrome\//.test(ua) && !/Edg|OPR|CriOS|Android|SamsungBrowser|Mobile/.test(ua) && !W.chrome) f.push('nochrome');
        if (!N.languages || !N.languages.length) f.push('nolang');
        if ((W.outerWidth === 0 && W.outerHeight === 0) || !screen.width) f.push('zero');
        if (/SwiftShader|llvmpipe|Mesa OffScreen/i.test(gpu())) f.push('swgl');
        if (/Chrome\//.test(ua) && !/Mobile|Android/.test(ua) && N.plugins && N.plugins.length === 0) f.push('noplug');
        if (/Mobi|Android|iPhone/.test(ua) && N.maxTouchPoints === 0) f.push('touchmm');
        if ((/Windows/.test(ua) && !/Win/i.test(pl)) || (/Mac OS X/.test(ua) && !/Mac|iP/i.test(pl)) || (/Android/.test(ua) && !/Linux|Android/i.test(pl))) f.push('platmm');
      } catch (e) { }
      return f;
    }

    /* ---- per-page-view state ---- */
    var pvid = '', S, vs = 0, lcp = 0, firstPv = true;
    function resetState() { S = { vis: 0, maxScroll: 0, clicks: 0, inter: 0, events: 0, fired: {}, errs: 0, rage: [] }; vs = D.visibilityState === 'visible' ? Date.now() : 0; }
    function tick() { if (vs) { S.vis += Date.now() - vs; vs = Date.now(); } }
    try { new PerformanceObserver(function (l) { var e = l.getEntries(); if (e.length) lcp = Math.round(e[e.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) { }

    function cleanPath() {
      var q = [];
      try { new URLSearchParams(L.search).forEach(function (v, k) { if (!SENSITIVE.test(k)) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v).slice(0, 80))); }); } catch (e) { }
      return (L.pathname + (q.length ? '?' + q.join('&') : '')).slice(0, 500);
    }
    function pageview(isRestore) {
      pvid = hex(16); resetState();
      var c = N.connection || N.mozConnection || N.webkitConnection || {}, u = {};
      try { var sp = new URLSearchParams(L.search); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) { var v = sp.get(k); if (v) u[k] = v.slice(0, 150); }); } catch (e) { }
      var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { }
      var mm = function (q) { try { return W.matchMedia(q).matches; } catch (e) { return false; } };
      var o = {
        t: 'pv', sid: sid, did: did, pvid: pvid, path: cleanPath(), title: (D.title || '').slice(0, 255), ref: isRestore ? '' : (D.referrer || ''),
        lang: (N.language || '').slice(0, 35), langs: (N.languages || []).slice(0, 4).join(','), tz: tz, tzo: new Date().getTimezoneOffset(),
        vw: W.innerWidth || 0, vh: W.innerHeight || 0, sw: screen.width || 0, sh: screen.height || 0, dpr: W.devicePixelRatio || 1, cd: screen.colorDepth || 0,
        tp: N.maxTouchPoints || 0, cores: N.hardwareConcurrency || 0, mem: N.deviceMemory || 0, gpu: gpu(), plat: (N.platform || '').slice(0, 40),
        cet: c.effectiveType || '', cty: c.type || '', cdl: c.downlink || 0, crtt: c.rtt || 0, sd: c.saveData ? 1 : 0,
        dnt: (N.doNotTrack === '1' || W.doNotTrack === '1') ? 1 : 0, ck: N.cookieEnabled ? 1 : 0, cs: mm('(prefers-color-scheme: dark)') ? 'dark' : 'light', rm: mm('(prefers-reduced-motion: reduce)') ? 1 : 0,
        bf: botFlags()
      };
      for (var k in u) o[k] = u[k];
      send(TRACK, o);
      if (firstPv && !sessionStorage.getItem('pzg_enr')) { firstPv = false; try { sessionStorage.setItem('pzg_enr', '1'); } catch (e) { } setTimeout(enrich, 1500); }
    }
    function enrich() {
      var p = [], o = { t: 'enrich', sid: sid, did: did, pvid: pvid };
      try { var u = N.userAgentData; if (u && u.getHighEntropyValues) p.push(u.getHighEntropyValues(['model', 'platformVersion', 'architecture']).then(function (h) { o.ch = { m: h.model || '', p: h.platform || u.platform || '', pv: h.platformVersion || '', a: h.architecture || '' }; }).catch(function () { })); } catch (e) { }
      try { if (N.getBattery) p.push(N.getBattery().then(function (b) { o.bl = Math.round(b.level * 100); o.bc = b.charging ? 1 : 0; }).catch(function () { })); } catch (e) { }
      if (p.length) Promise.all(p).then(function () { if (o.ch || o.bl !== undefined) send(TRACK, o); });
    }

    /* ---- events ---- */
    function ev(t, extra) {
      if (!pvid || S.events >= 60) return;
      S.events++;
      var o = { t: t, sid: sid, did: did, pvid: pvid };
      for (var k in extra) o[k] = extra[k];
      send(EVT, o);
    }
    function labelOf(el) {
      var l = el.getAttribute('aria-label') || el.innerText || el.value || el.title || '';
      if (!l) { var im = el.querySelector && el.querySelector('img[alt]'); if (im) l = im.getAttribute('alt'); }
      return String(l).replace(/\s+/g, ' ').trim().slice(0, 100);
    }
    var DL = /\.(pdf|zip|rar|7z|docx?|xlsx?|pptx?|csv|mp3|mp4|mov|dng|cr2|cr3|nef|arw|raw)$/i;
    D.addEventListener('click', function (e) {
      S.inter = 1; S.clicks++;
      var el = e.target && e.target.closest ? e.target.closest('a,button,input[type="submit"],input[type="button"],[role="button"],summary') : null;
      var now = Date.now();
      S.rage = S.rage.filter(function (r) { return now - r.t < 700; }); S.rage.push({ t: now, x: e.clientX, y: e.clientY });
      if (S.rage.length >= 3 && Math.abs(S.rage[0].x - e.clientX) < 40 && Math.abs(S.rage[0].y - e.clientY) < 40 && !S.fired.rage) { S.fired.rage = 1; ev('rage', { tag: el ? el.tagName : 'page', label: el ? labelOf(el) : '(no element)', href: '' }); }
      if (!el) return;
      var tag = el.tagName.toLowerCase(), href = '', t = 'click';
      if (tag === 'a') {
        var raw = el.getAttribute('href') || ''; href = raw.split('?')[0].slice(0, 300);
        try { var url = new URL(el.href, L.href); if (url.hostname !== L.hostname && /^https?:$/.test(url.protocol)) { t = 'outbound'; href = url.hostname + url.pathname; } if (el.hasAttribute('download') || DL.test(url.pathname)) t = 'download'; } catch (x) { }
      }
      ev(t, { tag: tag, label: labelOf(el), href: href });
    }, { passive: true, capture: true });
    D.addEventListener('submit', function (e) {
      S.inter = 1; var f = e.target; if (!f || f.tagName !== 'FORM') return;
      var a = ''; try { a = new URL(f.action, L.href).pathname; } catch (x) { }
      ev('click', { tag: 'form', label: ('submit: ' + (f.id || f.getAttribute('name') || a || 'form')).slice(0, 100), href: a });
    }, { passive: true, capture: true });
    W.addEventListener('error', function (e) { if (S.errs++ < 3) ev('js_error', { tag: 'js', label: String(e.message || 'error').slice(0, 160), href: String(e.filename || '').split('?')[0].slice(-120) + ':' + (e.lineno || 0) }); });

    var tk = false;
    function onScroll() {
      S.inter = 1; if (tk) return; tk = true;
      W.requestAnimationFrame(function () {
        tk = false;
        var h = Math.max(D.documentElement.scrollHeight, D.body ? D.body.scrollHeight : 0) - W.innerHeight;
        var pct = h <= 0 ? 100 : Math.min(100, Math.round(((W.scrollY || D.documentElement.scrollTop) / h) * 100));
        if (pct > S.maxScroll) S.maxScroll = pct;
        [25, 50, 75, 100].forEach(function (th) { if (pct >= th && !S.fired['s' + th]) { S.fired['s' + th] = 1; ev('scroll', { percent: th }); } });
      });
    }
    W.addEventListener('scroll', onScroll, { passive: true });
    ['mousemove', 'keydown', 'touchstart', 'pointerdown'].forEach(function (n) { D.addEventListener(n, function () { if (S) S.inter = 1; }, { passive: true, once: true }); });

    function perfNums() { try { var n = P.getEntriesByType('navigation')[0]; if (n) return { ttfb: Math.round(n.responseStart), load: n.loadEventEnd > 0 ? Math.round(n.loadEventEnd) : 0 }; } catch (e) { } return {}; }
    function sendEnd() {
      if (!pvid) return; tick(); var p = perfNums();
      send(EVT, { t: 'end', sid: sid, did: did, pvid: pvid, dur: Math.round(S.vis / 1000), ms: S.maxScroll, cc: S.clicks, it: S.inter, load: p.load || 0, ttfb: p.ttfb || 0, lcp: lcp });
    }
    D.addEventListener('visibilitychange', function () {
      if (D.visibilityState === 'hidden') { sendEnd(); vs = 0; } else { vs = Date.now(); touch(); }
    });
    W.addEventListener('pagehide', sendEnd);
    W.addEventListener('pageshow', function (e) { if (e.persisted) { pageview(true); onScroll(); } });   // back/forward cache restore = a real new view

    function start() { pageview(false); onScroll(); }
    if (D.prerendering) D.addEventListener('prerenderingchange', start, { once: true }); else start();
  } catch (e) { }
})();
