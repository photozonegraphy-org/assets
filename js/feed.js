/* /feed client: asks feed_api for the next photos of this visit and sends the context the ranking uses (local time, battery, dark mode, connection, where the visitor came from, photos opened in this tab). */
(function () {
  'use strict';
  var CFG = window.PZF || {}, list = document.getElementById('fdList'), load = document.getElementById('fdLoad'), endEl = document.getElementById('fdEnd');
  var fid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6), busy = false, more = true, ctx = {};

  function refKind() {
    try {
      var keep = sessionStorage.getItem('pzg_ref'); if (keep) return keep;
      var k = 'direct', r = document.referrer;
      if (r) {
        var h = new URL(r).hostname.replace(/^www\./, '');
        if (h === location.hostname.replace(/^www\./, '')) k = 'internal';
        else if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./.test(h)) k = 'search';
        else if (/(chatgpt|openai|perplexity|claude|gemini|copilot)\./.test(h)) k = 'ai';
        else if (/(facebook|instagram|twitter|t\.co|x\.com|pinterest|reddit|linkedin|tiktok|whatsapp|youtube|threads|telegram)/.test(h)) k = 'social';
        else k = 'other';
      }
      sessionStorage.setItem('pzg_ref', k); return k;
    } catch (e) { return 'direct'; }
  }
  function seen(id) { try { var a = JSON.parse(sessionStorage.getItem('pzg_sv') || '[]').filter(function (x) { return x !== id; }); a.push(id); sessionStorage.setItem('pzg_sv', JSON.stringify(a.slice(-30))); } catch (e) { } }
  function sv() { try { return JSON.parse(sessionStorage.getItem('pzg_sv') || '[]').join(','); } catch (e) { return ''; } }

  function gather() {
    var d = new Date(), c = navigator.connection || {};
    ctx = { h: d.getHours(), dow: d.getDay(), dk: (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 1 : 0, vw: window.innerWidth, ch: -1, bt: -1,
            nt: c.saveData ? 'sd' : (c.effectiveType || '') };
    if (!navigator.getBattery) return Promise.resolve();
    return Promise.race([navigator.getBattery().then(function (b) { ctx.ch = b.charging ? 1 : 0; ctx.bt = Math.round(b.level * 100); }), new Promise(function (r) { setTimeout(r, 400); })]).catch(function () { });
  }
  /* what the visitor does: how long a card was really on screen, opens, "not interested". Sent in small batches (and when the page closes). */
  var queue = [], timer = null, vis = {}, io = null;
  function push(i, t, ms) { queue.push({ i: i, t: t, ms: ms || 0 }); if (queue.length >= 8) flush(); else if (!timer) timer = setTimeout(flush, 10000); }
  function flush(beacon) {
    if (timer) { clearTimeout(timer); timer = null; } if (!queue.length) return;
    var body = JSON.stringify({ a: 'sig', s: queue.splice(0, 40) });
    if (beacon && navigator.sendBeacon) { try { navigator.sendBeacon('/feed_api', new Blob([body], { type: 'application/json' })); return; } catch (e) { } }
    fetch('/feed_api', { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'same-origin' }).catch(function () { });
  }
  if ('IntersectionObserver' in window) io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var id = Number(e.target.getAttribute('data-imgt-id'));
      if (e.isIntersecting) vis[id] = Date.now();
      else if (vis[id]) { var ms = Date.now() - vis[id]; delete vis[id]; if (ms >= 1500) push(id, 'd', ms); }
    });
  }, { threshold: 0.6 });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { var now = Date.now(); Object.keys(vis).forEach(function (k) { var ms = now - vis[k]; if (ms >= 1500) push(Number(k), 'd', ms); vis[k] = now; }); flush(true); } });
  window.addEventListener('pagehide', function () { flush(true); });

  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function card(it) {
    var url = it.short_code ? '/gallery/' + it.short_code : '/gallery?id=' + it.id, prof = '/@' + encodeURIComponent(it.username || '');
    var a = document.createElement('article'); a.className = 'fd-card';
    a.setAttribute('data-imgt-id', it.id); a.setAttribute('data-imgt-surface', 'feed'); a.setAttribute('data-imgt-src', it.src || 'feed');
    var ratio = it.width && it.height ? ' style="aspect-ratio:' + it.width + '/' + it.height + '"' : '';
    a.innerHTML = '<div class="fd-hd"><a class="fd-ava" href="' + prof + '">' + (it.profile_image ? '<img loading="lazy" src="' + esc(it.profile_image) + '" alt="">' : '<i class="fa-solid fa-user"></i>') + '</a>' +
      '<div><a class="fd-name" href="' + prof + '">' + esc(it.full_name) + '</a><div class="fd-sub">' + esc(it.country || '') + '</div></div></div>' +
      '<a class="fd-img" href="' + url + '"' + ratio + '><img loading="lazy" src="' + esc(it.thumb_url || it.image_url) + '" alt="' + esc(it.alt_text || it.title || '') + '"></a>' +
      (it.title ? '<div class="fd-title">' + esc(it.title) + '</div>' : '') +
      '<div class="fd-ft"><button type="button" class="fd-like' + (it.user_liked ? ' liked' : '') + '"><i class="fa-' + (it.user_liked ? 'solid' : 'regular') + ' fa-heart"></i> <span>' + (it.like_count || 0) + '</span></button><button type="button" class="fd-hide">Not interested</button></div>';
    a.querySelector('.fd-img').addEventListener('click', function () { seen(it.id); push(it.id, 'o'); flush(true); });
    a.querySelector('.fd-hide').addEventListener('click', function () { push(it.id, 'h'); flush(); if (io) io.unobserve(a); a.style.opacity = '0.4'; setTimeout(function () { a.remove(); }, 250); });
    if (io) io.observe(a);
    a.querySelector('.fd-like').addEventListener('click', function () { like(this, it); });
    return a;
  }
  function like(btn, it) {
    if (!CFG.uid) { if (window.PZGAuth) window.PZGAuth.require(); else location.href = '/auth/login'; return; }
    var on = btn.classList.contains('liked'), fd = new FormData(); fd.append('image_id', it.id); fd.append('csrf_token', CFG.csrf);
    fetch('/general_gallery_api?action=' + (on ? 'unlike' : 'like'), { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.success) return;
      it.like_count = Math.max(0, (it.like_count || 0) + (on ? -1 : 1)); it.user_liked = !on;
      btn.classList.toggle('liked', !on); btn.querySelector('i').className = 'fa-' + (on ? 'regular' : 'solid') + ' fa-heart'; btn.querySelector('span').textContent = it.like_count;
      if (!on && window.ImgTrack && ImgTrack.act) ImgTrack.act('like', it.id);
    }).catch(function () { });
  }
  function next() {
    if (busy || !more) return; busy = true; load.hidden = false;
    var q = 'fid=' + fid + '&n=' + (ctx.nt === 'sd' || ctx.nt === '2g' || ctx.nt === 'slow-2g' ? 8 : 12) + '&ref=' + refKind() + (sv() ? '&sv=' + sv() : '');
    Object.keys(ctx).forEach(function (k) { if (ctx[k] !== '' && ctx[k] != null) q += '&' + k + '=' + encodeURIComponent(ctx[k]); });
    fetch('/feed_api?' + q, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      busy = false;
      if (!d || !d.ok) { load.hidden = true; return; }
      d.items.forEach(function (it) { var c = card(it); list.appendChild(c); });
      if (window.ImgTrack && ImgTrack.scan) try { ImgTrack.scan(list); } catch (e) { }
      more = !!d.more && d.items.length > 0; load.hidden = more ? false : true; endEl.hidden = more;
      if (more && document.documentElement.scrollHeight <= window.innerHeight + 200) next();
    }).catch(function () { busy = false; load.hidden = true; });
  }
  var rs = document.getElementById('fdReset');
  if (rs) rs.addEventListener('click', function () { fetch('/feed_api', { method: 'POST', body: JSON.stringify({ a: 'reset' }), headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' }).then(function () { location.reload(); }); });
  gather().then(function () {
    next();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (e[0].isIntersecting) next(); }, { rootMargin: '1200px 0px' }).observe(document.getElementById('fdSentinel'));
    else window.addEventListener('scroll', function () { if (window.innerHeight + scrollY > document.body.offsetHeight - 1200) next(); });
  });
})();
