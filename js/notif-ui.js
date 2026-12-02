/**
 * notif-ui.js — shared notification UI. Loaded lazily:
 *   - by navbar.js the first time the bell is opened,
 *   - by /notifications and the Settings > Notifications tab.
 * Exposes window.PZGNotifUI = { ready, listHtml, markRead, call, mountPage, mountPrefs, push }
 */
(function () {
  'use strict';
  if (window.PZGNotifUI) return;

  var API = '/get_notifications';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------------------------------------------------------------- styles */
  var css = '' +
    '.pzn-row{position:relative;display:block}.pzn-row:has(.pzn-acts) .pzn-item{padding-right:46px}' +
    '.pzn-item{flex:1;min-width:0;display:flex;gap:12px;align-items:flex-start;padding:11px 10px;border-radius:12px;color:#141b2b;text-decoration:none!important;transition:background .15s}' +
    '.pzn-item:hover{background:#f3f5f9}.pzn-item.is-new{background:#f2f6fd}.pzn-item.is-new:hover{background:#e9f0fb}' +
    '.pzn-ic{width:38px;height:38px;flex:none;border-radius:11px;display:grid;place-items:center}' +
    '.pzn-av{position:relative;width:38px;height:38px;flex:none}.pzn-av img{width:38px;height:38px;border-radius:50%;object-fit:cover;background:#eaf0fa;display:block}' +
    '.pzn-mini{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;border:2px solid #fff}' +
    '.t-blue{background:#eaf0fa;color:#2855a0}.t-green{background:#eaf7ef;color:#18794e}.t-red{background:#ffebe9;color:#b42318}' +
    '.t-amber{background:#fff4df;color:#a15c00}.t-purple{background:#f1ebfd;color:#6d3fc0}.t-gray{background:#f1f3f7;color:#667085}' +
    '.pzn-tx{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}' +
    '.pzn-tx b{font-size:13.5px;font-weight:700;line-height:1.3}' +
    '.pzn-tx span{font-size:12.5px;line-height:1.45;color:#475467;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.pzn-tx small{font-size:11.5px;color:#98a1b1;margin-top:1px}' +
    '.pzn-th{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;max-width:250px;margin:0 10px 10px 60px}.pzn-th.one{grid-template-columns:1fr}.pzn-th img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px}.pzn-th.one img{aspect-ratio:16/9}' +
    '.pzn-dot{width:8px;height:8px;border-radius:50%;background:#2855a0;flex:none;margin-top:7px}' +
    '.pzn-empty{padding:34px 16px;text-align:center;color:#667085;font-size:13.5px}.pzn-empty .pzn-ic{margin:0 auto 10px;width:46px;height:46px;border-radius:14px}' +
    '.pzn-acts{position:absolute;right:8px;top:8px;display:flex;gap:4px}.pzn-row:hover .pzn-acts{display:flex}' +
    '.pzn-acts button{width:28px;height:28px;border:1px solid #e6e9ef;border-radius:8px;background:#fff;color:#667085;cursor:pointer;display:grid;place-items:center;padding:0}' +
    '.pzn-acts button:hover{background:#f3f5f9;color:#141b2b}' +
    '.pzn-sk{display:flex;gap:12px;padding:12px 10px}.pzn-sk i{width:38px;height:38px;border-radius:11px;background:#eef1f6;flex:none}' +
    '.pzn-sk div{flex:1;display:flex;flex-direction:column;gap:8px;padding-top:4px}.pzn-sk div i{height:10px;width:70%;border-radius:6px}.pzn-sk div i+i{width:45%}' +
    '.pzn-sk i{animation:pznp 1.2s ease-in-out infinite}@keyframes pznp{50%{opacity:.5}}' +
    /* page */
    '.pzn-page{max-width:760px;margin:0 auto;padding:clamp(14px,3vw,30px) clamp(12px,3vw,20px) 60px;color:#141b2b;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}' +
    '.pzn-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}.pzn-h h1{margin:0;font-size:1.6rem;letter-spacing:-.02em;flex:1;min-width:140px}' +
    '.pzn-btn{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 13px;border:1px solid #e0e4eb;border-radius:10px;background:#fff;color:#344054;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer;text-decoration:none!important;white-space:nowrap}' +
    '.pzn-btn:hover{background:#f6f8fb}.pzn-btn.p{background:#2855a0;border-color:#2855a0;color:#fff}.pzn-btn.p:hover{background:#214a8f}.pzn-btn:disabled{opacity:.5;cursor:default}' +
    '.pzn-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:10px;scrollbar-width:none}.pzn-tabs::-webkit-scrollbar{display:none}' +
    '.pzn-tab{flex:none;min-height:34px;padding:0 13px;border:1px solid #e6e9ef;border-radius:99px;background:#fff;color:#475467;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}' +
    '.pzn-tab.on{background:#141b2b;border-color:#141b2b;color:#fff}.pzn-tab em{font-style:normal;margin-left:5px;opacity:.7}' +
    '.pzn-card{background:#fff;border:1px solid #e6e9ef;border-radius:16px;padding:6px}' +
    '.pzn-day{margin:14px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#98a1b1}.pzn-day:first-child{margin-top:8px}' +
    '.pzn-more{display:flex;justify-content:center;padding:12px}' +
    '.pzn-box{display:flex;gap:14px;align-items:center;padding:14px 16px;border:1px solid #e6e9ef;border-radius:16px;background:#fff;margin-bottom:14px}' +
    '.pzn-box .pzn-tx{gap:3px}.pzn-box .pzn-tx span{display:block;-webkit-line-clamp:unset}' +
    '.pzn-prefs{display:flex;flex-direction:column}.pzn-pref{display:flex;align-items:center;gap:12px;padding:12px 6px;border-bottom:1px solid #eef0f4}.pzn-pref:last-child{border-bottom:0}' +
    '.pzn-pref .pzn-tx{flex:1}.pzn-pref .pzn-tx span{display:block}' +
    '.pzn-tg{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#98a1b1;text-transform:uppercase;letter-spacing:.04em;min-width:52px}' +
    '.pzn-sw{position:relative;width:38px;height:22px;display:inline-block}.pzn-sw input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;z-index:1}' +
    '.pzn-sw i{position:absolute;inset:0;border-radius:99px;background:#d5dae3;transition:background .15s}.pzn-sw i:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}' +
    '.pzn-sw input:checked+i{background:#2855a0}.pzn-sw input:checked+i:after{transform:translateX(16px)}.pzn-sw input:disabled+i{opacity:.45}' +
    '.pzn-note{font-size:12px;color:#667085;margin:10px 4px 0;line-height:1.5}' +
    '@media(max-width:560px){.pzn-box{flex-wrap:wrap}.pzn-acts button{width:36px;height:36px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------------------------------------------------------------- meta + api */
  var META = null, metaP = null;
  function meta(force) {
    if (META && !force) return Promise.resolve(META);
    if (!force) { try { var c = JSON.parse(sessionStorage.getItem('pzn_meta')); if (c && c.v === 1 && c.vapid && c.cachedAt > Date.now() - 300000) { META = c; return Promise.resolve(META); } } catch (e) { } }
    if (metaP && !force) return metaP;
    metaP = fetch(API + '?action=meta', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.success) throw new Error('meta');
      META = d; try { sessionStorage.setItem('pzn_meta', JSON.stringify(Object.assign({}, d, { cachedAt: Date.now() }))); } catch (e) { }
      return d;
    }).finally(function () { metaP = null; });
    return metaP;
  }
  async function call(action, body, query) {
    var m = body !== undefined ? await meta() : null;
    var url = API + '?' + new URLSearchParams(Object.assign({ action: action }, query || {}));
    var opt = { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } };
    if (body !== undefined) { opt.method = 'POST'; opt.headers['Content-Type'] = 'application/json'; opt.headers['X-CSRF-Token'] = m.csrf; opt.body = JSON.stringify(body); }
    var r = await fetch(url, opt);
    if (r.status === 403 && body !== undefined) { var f = await meta(true); opt.headers['X-CSRF-Token'] = f.csrf; r = await fetch(url, opt); }
    var d = null; try { d = await r.json(); } catch (e) { }
    if (!r.ok || !d || !d.success) throw new Error((d && d.error) || 'Request failed.');
    return d;
  }

  /* ---------------------------------------------------------------- render helpers */
  function icon(key, size) {
    var p = (META && META.icons && (META.icons[key] || META.icons.bell)) || '';
    return '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  function ago(ts) {
    var s = Math.max(0, Math.round(Date.now() / 1000 - ts));
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return new Date(ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: ts < Date.now() / 1000 - 86400 * 330 ? 'numeric' : undefined });
  }
  function thumbsHtml(items, surface, fallback) {
    if (!items || !items.length) return '';
    const tiles = items.map((entry, index) => {
      const photo = typeof entry === 'string' ? { src: entry } : entry;
      const id = Number(photo.id);
      const img = '<img loading="lazy" decoding="async" src="' + esc(photo.src) + '" alt="' + esc(photo.title || 'Notification image ' + (index + 1)) + '">';
      if (Number.isSafeInteger(id) && id > 0 && /^[A-Za-z0-9]{6,12}$/.test(photo.short_code || '')) return '<a href="/gallery/' + photo.short_code + '" data-imgt-id="' + id + '" data-imgt-pos="' + index + '" data-imgt-surface="' + surface + '">' + img + '</a>';
      if (id > 0) return '<span data-imgt-id="' + id + '" data-imgt-surface="' + surface + '">' + img + '</span>';
      return fallback ? '<a href="' + esc(fallback) + '">' + img + '</a>' : img;
    });
    return '<div class="pzn-th' + (items.length === 1 ? ' one' : '') + '">' + tiles.join('') + '</div>';
  }
  const watched = new WeakMap();
  function watchList(list, active) {
    if (!list) return;
    const previous = watched.get(list);
    if (previous) previous();
    if (!active || !list.isConnected || !window.IntersectionObserver) return;
    if (list.querySelector('[data-imgt-id]') && !window.ImgTrack && !document.querySelector('script[src*="/js/img_track.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://cdn.photozonegraphy.com/js/img_track.js';
      script.onerror = () => script.remove();
      document.head.append(script);
    }
    let timer, stopped = false, busy = false;
    const visible = new Set();
    async function flush() {
      if (busy || stopped || document.hidden || !list.isConnected) return;
      const rows = [...visible].filter(el => el.isConnected && el.classList.contains('is-new') && getComputedStyle(el).visibility === 'visible');
      if (!rows.length) return;
      busy = true;
      try {
        const ids = rows.map(el => el.dataset.ids);
        const d = await call('read', { ids });
        rows.forEach(el => { el.classList.remove('is-new'); el.querySelector('.pzn-dot')?.remove(); visible.delete(el); io.unobserve(el); });
        document.dispatchEvent(new CustomEvent('pzn:seen', { detail: ids }));
        document.dispatchEvent(new CustomEvent('pzn:count', { detail: d.count }));
      } finally { busy = false; if (!stopped && visible.size) { clearTimeout(timer); timer = setTimeout(() => flush().catch(() => { }), 2000); } }
    }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting && e.intersectionRatio >= 0.5) visible.add(e.target);
        else visible.delete(e.target);
      }
      clearTimeout(timer); timer = setTimeout(() => flush().catch(() => { }), 250);
    }, { threshold: [0, 0.5] });
    list.querySelectorAll('.pzn-item.is-new').forEach(el => io.observe(el));
    const resume = () => { if (!document.hidden) { clearTimeout(timer); timer = setTimeout(() => flush().catch(() => { }), 250); } };
    document.addEventListener('visibilitychange', resume);
    watched.set(list, () => { stopped = true; clearTimeout(timer); io.disconnect(); visible.clear(); document.removeEventListener('visibilitychange', resume); watched.delete(list); });
  }
  function itemHtml(it, withActions) {
    var who = it.who && it.who[0], badge;
    if (who && who.a) badge = '<span class="pzn-av"><img src="' + esc(who.a) + '" alt="" loading="lazy" onerror="this.remove()"><i class="pzn-mini t-' + it.tone + '">' + icon(it.icon, 10) + '</i></span>';
    else badge = '<span class="pzn-ic t-' + it.tone + '">' + icon(it.icon, 18) + '</span>';
    var a = '<a class="pzn-item' + (it.read ? '' : ' is-new') + '" href="' + esc(it.link || '#') + '" data-ids="' + esc(it.id) + '"' + (it.link ? '' : ' data-nolink="1"') + '>' + badge +
      '<span class="pzn-tx"><b>' + esc(it.title) + '</b><span>' + esc(it.message) + '</span>' + '<small>' + ago(it.ts) + '</small></span>' + (it.read ? '' : '<i class="pzn-dot"></i>') + '</a>';
    var acts = (withActions && it.id) ? '<div class="pzn-acts">' + '<button type="button" data-act="del" title="Delete">' + icon('x-circle', 14) + '</button></div>' : '';
    return '<div class="pzn-row" data-ids="' + esc(it.id) + '">' + a + thumbsHtml(it.thumbs, withActions ? 'notification_page' : 'notification_bell', it.link) + acts + '</div>';
  }
  function listHtml(list) {
    if (!list || !list.length) return '<div class="pzn-empty"><span class="pzn-ic t-gray">' + icon('bell', 20) + '</span>You are all caught up</div>';
    return list.map(function (i) { return itemHtml(i, false); }).join('');
  }
  function skeleton(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="pzn-sk"><i></i><div><i></i><i></i></div></div>'; return h; }
  function markRead(ids) { return call('read', { ids: ids }).catch(function () { }); }

  /* ---------------------------------------------------------------- push */
  var SW = '/pzg-push-sw.js';
  function b64ToU8(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  var push = {
    supported: function () { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
    iosNeedsInstall: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); },
    registration: async function () {
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.find(r => [r.active, r.waiting, r.installing].some(w => w && new URL(w.scriptURL).pathname === SW));
    },
    reg: async function () {
      const existing = await push.registration();
      const registration = existing || await navigator.serviceWorker.register(SW, { scope: '/pzg-notifications/' });
      if (registration.active) return registration;
      const worker = registration.installing || registration.waiting;
      if (!worker) throw new Error('Browser alerts could not start. Try again.');
      await new Promise((resolve, reject) => {
        function check() {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            worker.removeEventListener('statechange', check);
            worker.state === 'activated' ? resolve() : reject(new Error('Browser alerts could not start.'));
          }
        }
        worker.addEventListener('statechange', check);
        check();
      });
      return registration;
    },
    /** 'unsupported' | 'unavailable' | 'ios' | 'denied' | 'off' | 'on' */
    state: async function () {
      var m = await meta();
      if (!m.vapid) return 'unavailable';
      if (!push.supported()) return push.iosNeedsInstall() ? 'ios' : 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      try {
        var r = await push.registration();
        var sub = r && await r.pushManager.getSubscription();
        if (sub && Notification.permission === 'granted') {
          var s = await call('push_status', { endpoint: sub.endpoint });
          return s.subscribed ? 'on' : 'off';
        }
      } catch (e) { }
      return 'off';
    },
    enable: async function () {
      if (!push.supported()) throw new Error(push.iosNeedsInstall() ? 'Add PhotoZone to your Home Screen to enable push.' : 'Push is unavailable in this browser.');
      if (META && !META.vapid) throw new Error('Device alerts are unavailable on the server.');
      var perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      var m = await meta();
      if (perm !== 'granted') throw new Error('Notifications were not allowed in the browser.');
      var r = await push.reg();
      var sub = await r.pushManager.getSubscription();
      if (sub && sub.options?.applicationServerKey && !b64ToU8(m.vapid).every((byte, i) => new Uint8Array(sub.options.applicationServerKey)[i] === byte)) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(m.vapid) });
      await call('push_subscribe', sub.toJSON());
    },
    disable: async function () {
      var r = await push.registration();
      var sub = r && await r.pushManager.getSubscription();
      if (sub) { await call('push_unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
    },
    test: async function () {
      const registration = await push.registration();
      const sub = registration && await registration.pushManager.getSubscription();
      if (!sub) throw new Error('Enable alerts on this device first.');
      return call('push_test', { endpoint: sub.endpoint });
    }
  };

  /* variant 's' = the flat row used in Settings (matches settings.css); default = the box used on the notifications page */
  function pushCard(el, variant) {
    async function paint() {
      var s = 'unavailable'; try { s = await push.state(); } catch (e) { }
      var text = {
        on: ['Alerts are on for this device', 'You will get a browser notification when something important happens, even when PhotoZone is closed.'],
        off: ['Get alerts on this device', 'Turn on browser notifications to hear about security changes, photo reviews, rewards and announcements right away.'],
        denied: ['Notifications are blocked', 'Your browser is blocking notifications for this site. Allow them in the site settings (lock icon in the address bar), then come back.'],
        ios: ['Add PhotoZone to your Home Screen first', 'On iPhone and iPad, web notifications work after you add this site to your Home Screen (Share, then Add to Home Screen).'],
        unsupported: ['Not supported in this browser', 'This browser cannot show web notifications. Try Chrome, Edge, Firefox or Safari.'],
        unavailable: ['Browser alerts are not enabled yet', 'This feature is being set up. In-app notifications still work.']
      }[s];
      if (variant === 's') {
        var pill = { on: '<span class="pill ok">On</span>', off: '<span class="pill">Off</span>', denied: '<span class="pill warn">Blocked</span>' }[s] || '';
        var sb = s === 'on' ? '<button type="button" class="btn btn-sm" data-p="test">Send test</button><button type="button" class="btn btn-sm btn-danger-outline" data-p="off">Turn off</button>' : (s === 'off' ? '<button type="button" class="btn btn-sm btn-primary" data-p="on">Turn on</button>' : '');
        el.innerHTML = '<div class="row row-btn"><div class="row-text"><div class="row-title">' + text[0] + ' ' + pill + '</div><div class="row-desc">' + text[1] + '</div></div><div class="row-actions">' + sb + '</div></div>';
        return;
      }
      var btn = s === 'on' ? '<button class="pzn-btn" data-p="test">Send test</button><button class="pzn-btn" data-p="off">Turn off</button>' : (s === 'off' ? '<button class="pzn-btn p" data-p="on">Turn on</button>' : '');
      el.innerHTML = '<div class="pzn-box"><span class="pzn-ic t-' + (s === 'on' ? 'green' : (s === 'off' ? 'blue' : 'gray')) + '">' + icon(s === 'denied' ? 'lock' : 'bell', 18) + '</span><span class="pzn-tx"><b>' + text[0] + '</b><span>' + text[1] + '</span></span><span style="display:flex;gap:8px;flex-wrap:wrap">' + btn + '</span></div>';
    }
    el.onclick = async function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      b.disabled = true;
      try {
        if (b.dataset.p === 'on') await push.enable();
        else if (b.dataset.p === 'off') await push.disable();
        else { await push.test(); b.textContent = 'Test sent'; return setTimeout(paint, 1500); }
      } catch (err) { alert(err.message || 'Something went wrong.'); }
      paint();
    };
    return paint();
  }

  /* ---------------------------------------------------------------- preferences */
  function sw(k, on, off, label) {
    return '<label class="np-tg"><span>' + label + '</span><span class="sw sm"><input type="checkbox" data-k="' + k + '"' + (on ? ' checked' : '') + (off ? ' disabled' : '') + ' aria-label="' + esc(label) + '"><span class="sw-track"></span><span class="sw-thumb"></span></span></label>';
  }
  /* Settings > Notifications. Uses the same flat rows and green switches as the rest of the Settings page (classes from settings.css). */
  async function mountPrefs(root) {
    root.innerHTML =
      '<div class="group"><h3 class="group-title">This device</h3><p class="group-desc">Browser alerts reach you even when PhotoZone is closed.</p>' +
      '<div class="list"><div class="np-push" id="pznPushCard"></div>' +
      '<div class="row row-btn"><div class="row-text"><div class="row-title">Turn on all notifications</div><div class="row-desc">In-app and browser alerts for every kind of message below, starting with this device.</div></div>' +
      '<div class="row-actions"><button type="button" class="btn btn-sm btn-primary" id="pznAcceptAll" disabled>Turn on all</button></div></div></div>' +
      '<div class="status-line" id="pznAcceptStatus" role="status" hidden></div></div>' +
      '<div class="group"><h3 class="group-title">What you hear about</h3><p class="group-desc">Choose where each kind of message shows up.</p>' +
      '<div class="list" id="pznPrefList">' + skeleton(4) + '</div>' +
      '<p class="foot-note">Security and announcement messages always appear in your notification list. Browser alerts apply to every device you turned alerts on for.</p></div>';
    await meta();
    pushCard(root.querySelector('#pznPushCard'), 's');
    var d = await call('prefs_get');
    var list = root.querySelector('#pznPrefList');
    list.innerHTML = Object.keys(META.cats).map(function (k) {
      var c = META.cats[k], p = d.prefs[k];
      return '<div class="row np-pref" data-cat="' + k + '"><div class="row-text"><div class="row-title">' + esc(c.label) + '</div><div class="row-desc">' + esc(c.desc) + '</div></div>' +
        '<div class="np-sws">' + sw('in_app', p.in, c.lock, 'In app') + sw('push', p.push, false, 'Push') + '</div></div>';
    }).join('');
    const accept = root.querySelector('#pznAcceptAll');
    const status = root.querySelector('#pznAcceptStatus');
    const say = function (msg, kind) { status.hidden = !msg; status.className = 'status-line' + (kind ? ' ' + kind : ''); status.textContent = msg || ''; };
    accept.disabled = false;
    accept.onclick = async function () {
      accept.disabled = true; accept.textContent = 'Turning on';
      list.inert = true;
      root.querySelector('#pznPushCard').inert = true;
      say('Saving your choices');
      // Start permission handling directly from the member's click.
      const device = push.enable().then(() => '', error => error.message);
      try {
        await call('prefs_enable_all', {});
        list.querySelectorAll('input[data-k]').forEach(input => { input.checked = true; });
        const issue = await device;
        if (issue) say('Every category is on. This device is not set up for alerts yet: ' + issue, 'warn'); else say('Every category is on, and this device will get alerts.', 'ok');
      } catch (error) {
        const issue = await device;
        say('Could not save your choices. ' + (issue || 'Please try again.'), 'err');
      } finally {
        accept.disabled = false; accept.textContent = 'Turn on all';
        list.inert = false;
        root.querySelector('#pznPushCard').inert = false;
        pushCard(root.querySelector('#pznPushCard'), 's');
      }
    };
    list.onchange = async function (e) {
      var i = e.target.closest('input[data-k]'); if (!i) return;
      var row = i.closest('.np-pref'), body = { cat: row.dataset.cat }; body[i.dataset.k] = i.checked ? 1 : 0;
      list.inert = true; accept.disabled = true;
      try { await call('prefs_set', body); say(''); }
      catch (error) { i.checked = !i.checked; say('Could not save that. Please try again.', 'err'); }
      finally { list.inert = false; accept.disabled = false; }
    };
  }

  /* ---------------------------------------------------------------- full page */
  async function mountPage(root) {
    root.innerHTML = '<div class="pzn-page"><div class="pzn-h"><h1>Notifications</h1><a class="pzn-btn" href="/user/settings?section=notifications" id="pznSet"></a></div>' +
      '<div id="pznPushCard"></div><div class="pzn-tabs" id="pznTabs"></div><div class="pzn-card" id="pznList">' + skeleton(6) + '</div><div class="pzn-more" id="pznMore"></div></div>';
    await meta();
    root.querySelector('#pznSet').innerHTML = icon('wrench', 15) + ' Preferences';
    pushCard(root.querySelector('#pznPushCard'));

    var S = { cat: '', unread: false, cursor: null, busy: false, done: false, lastDay: '', total: 0 };
    var tabs = root.querySelector('#pznTabs'), list = root.querySelector('#pznList'), more = root.querySelector('#pznMore');
    var tabDefs = [['', 'All'], ['unread', 'Unread']].concat(Object.keys(META.cats).filter(function (k) { return k !== 'promo'; }).map(function (k) { return [k, META.cats[k].label]; }));
    tabs.innerHTML = tabDefs.map(function (t) { return '<button class="pzn-tab' + (t[0] === '' ? ' on' : '') + '" data-t="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('');

    function dayLabel(ts) {
      var d = new Date(ts * 1000), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), diff = Math.round((a - b) / 86400000);
      return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? 'This week' : diff < 31 ? 'This month' : 'Earlier';
    }
    function setCount(n) { document.dispatchEvent(new CustomEvent('pzn:count', { detail: n })); }

    async function load(reset) {
      if (S.busy) { if (reset) S.reload = true; return; }
      if (S.done && !reset) return;
      S.busy = true;
      if (reset) { S.cursor = null; S.done = false; S.lastDay = ''; list.innerHTML = skeleton(6); more.innerHTML = ''; }
      try {
        var q = {}; if (S.cursor) q.cursor = S.cursor; if (S.cat) q.cat = S.cat; if (S.unread) q.unread = 1;
        var d = await call('list', undefined, q);
        var html = '';
        d.items.forEach(function (it) { var l = dayLabel(it.ts); if (l !== S.lastDay) { S.lastDay = l; html += '<div class="pzn-day">' + l + '</div>'; } html += itemHtml(it, true); });
        if (reset) list.innerHTML = html || '<div class="pzn-empty"><span class="pzn-ic t-gray">' + icon('bell', 20) + '</span>' + (S.unread ? 'No unread notifications' : 'Nothing here yet') + '</div>';
        else list.insertAdjacentHTML('beforeend', html);
        watchList(list, true);
        S.cursor = d.next_cursor; S.done = !d.has_more; setCount(d.count);
        more.innerHTML = S.done ? '' : '<button class="pzn-btn" id="pznLoad">Load more</button>';
      } catch (e) { list.innerHTML = '<div class="pzn-empty">' + esc(e.message) + '</div>'; }
      finally { S.busy = false; if (S.reload) { S.reload = false; load(true); } }
    }

    tabs.onclick = function (e) {
      var t = e.target.closest('.pzn-tab'); if (!t) return;
      tabs.querySelectorAll('.pzn-tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      S.unread = t.dataset.t === 'unread'; S.cat = (S.unread || !t.dataset.t) ? '' : t.dataset.t; load(true);
    };
    more.onclick = function (e) { if (e.target.closest('#pznLoad')) load(false); };
    list.onclick = async function (e) {
      var row = e.target.closest('.pzn-row'); if (!row) return;
      var act = e.target.closest('[data-act]');
      if (act) {
        e.preventDefault();
        act.disabled = true;
        try {
          var deleted = await call('delete', { ids: row.dataset.ids });
          document.dispatchEvent(new CustomEvent('pzn:deleted', { detail: row.dataset.ids }));
          row.remove(); setCount(deleted.count); if (!list.querySelector('.pzn-row')) load(true);
        } catch (error) { act.disabled = false; alert(error.message); }
        return;
      }
      var link = e.target.closest('.pzn-item');
      if (link && row.dataset.ids) markRead(row.dataset.ids);
      if (link && link.hasAttribute('data-nolink')) e.preventDefault();
    };

    // load the next page by itself when the bottom comes into view
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting && !S.done && !S.busy && S.cursor) load(false); }, { rootMargin: '400px' }).observe(more);
    }
    load(true);
  }

  window.PZGNotifUI = { watchList: watchList, ready: meta(), meta: meta, call: call, listHtml: listHtml, markRead: markRead, mountPage: mountPage, mountPrefs: mountPrefs, push: push };
})();