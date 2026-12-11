/**
 * home_hub.js  (PhotoZone Graphy)   The member Home page: /home
 * Draws the sections that home_api.php returns, in the columns and order the member chose, and the Customize drawer.
 * Config comes from window.HOME (set by home.php): csrf, user, prefs, layout, flags.
 */
(function () {
  'use strict';
  const H = window.HOME; if (!H) return;
  let P = H.prefs, DATA = {}, LAYOUT = { main: [], side: [] }, L1 = false, L2 = false, WK = null, saveT = null, reloadNeeded = false;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const num = (n) => { n = Number(n) || 0; const k = (v, u) => (v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10) + u; if (n >= 1e6) return k(n / 1e6, 'M'); if (n >= 1000) return k(n / 1000, 'k'); return n.toLocaleString(); };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const dshort = (ts) => new Date(ts * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const ago = (ts) => { const s = Math.max(1, Math.floor(Date.now() / 1000 - ts)); if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; const d = Math.round(s / 86400); return d === 1 ? 'yesterday' : d + ' days ago'; };
  const bytes = (b) => { b = Number(b) || 0; if (b >= 1099511627776) return (b / 1099511627776).toFixed(1).replace('.0', '') + ' TB'; if (b >= 1073741824) return (b / 1073741824).toFixed(1).replace('.0', '') + ' GB'; if (b >= 1048576) return Math.round(b / 1048576) + ' MB'; return Math.max(0, Math.round(b / 1024)) + ' KB'; };
  const inTime = (ts) => { const s = ts - Math.floor(Date.now() / 1000); if (s <= 0) return 'now'; const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d >= 1 ? 'in ' + d + 'd ' + h + 'h' : h >= 1 ? 'in ' + h + 'h ' + m + 'm' : 'in ' + Math.max(1, m) + 'm'; };
  const tok = (n) => { n = Number(n) || 0; if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 ? 2 : 0).replace(/\.?0+$/, '') + 'M'; if (n >= 1e3) return (n / 1e3).toFixed(n % 1e3 ? 1 : 0).replace(/\.0$/, '') + 'K'; return String(n); };
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  function api(action, body) {
    const opt = body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': H.csrf }, body: JSON.stringify(Object.assign({ action: action }, body)) } : { credentials: 'same-origin', cache: 'no-store' };
    return fetch('/home_api.php?action=' + action, opt).then((r) => r.json()).catch(() => ({ success: false }));
  }

  /* ------------------------------------------------------------ what exists */
  const PROFILE = '/@' + encodeURIComponent(H.user.username);
  const S = {
    attention: { t: 'Needs your attention', p: 1 },
    contests: { t: 'Contests', p: 1, more: ['All contests', '/contests'] },
    since: { t: 'Since your last visit', p: 1 },
    numbers: { t: 'Your numbers', p: 1, more: ['Full analytics', '/profile-analytics'] },
    work: { t: 'Your photos', p: 2, more: ['Your profile', PROFILE] },
    picks: { t: 'Picked for you', p: 2, more: ['Open the gallery', '/gallery'] },
    community: { t: 'People and posts', p: 2, more: ['Find photographers', '/photographers'] },
    limits: { t: 'Your services and what is left', p: 1 },
    backup: { t: 'Backup and sync', p: 1, more: ['Open settings', '/user/settings?section=cloud'] },
    perks: { t: 'Your plan and features', p: 1, more: ['Plans', '/membership'] },
    security: { t: 'Account security', p: 1, more: ['Settings', '/user/settings?section=security'] },
    clients: { t: 'Clients', p: 1, more: ['Open Clients', '/clients/inbox'] },
    certs: { t: 'Certificates', p: 2, more: ['See all', '/certificates/my_certificates'] },
    health: { t: 'Profile setup', p: 1 },
    roles: { t: 'Staff and jurors', p: 1 }
  };
  const SHORT = {
    upload: ['Upload photo', '/upload_image', 'fa-arrow-up-from-bracket'], cloud: ['Cloud', '/cloud', 'fa-cloud'], transfer: ['Transfer', '/transfer', 'fa-paper-plane'],
    contests: ['Contests', '/contests', 'fa-trophy'], clients: ['Clients', '/clients/inbox', 'fa-briefcase'], analytics: ['Analytics', '/user/analytics', 'fa-chart-line'],
    gallery: ['Gallery', '/gallery', 'fa-images'], feed: ['Feed', '/feed', 'fa-table-cells-large'], certificates: ['Certificates', '/certificates/my_certificates', 'fa-award'],
    photographers: ['Photographers', '/photographers', 'fa-users'], liked: ['Liked photos', '/liked_images', 'fa-heart'], curated: ['Curated', '/curated', 'fa-star'],
    verify: ['Verify a certificate', '/certificates/verify.php', 'fa-circle-check'], merit: ['Merit lists', '/merit-list', 'fa-ranking-star'], profile: ['My profile', PROFILE, 'fa-user'], store: ['Points store', '/user/store', 'fa-store'], settings: ['Settings', '/user/settings', 'fa-gear'], help: ['Help', '/help', 'fa-circle-question']
  };
  const DEFAULT_SHORT = ['upload', 'cloud', 'transfer', 'contests', 'merit', 'certificates', 'verify', 'clients', 'analytics'];
  const NUMLAB = { photo_views: 'Photo views', impressions: 'Impressions', likes: 'Likes', followers: 'New followers', profile_views: 'Profile visits', photos: 'Photos', storage: 'Cloud storage', transfer_dl: 'Transfer downloads', leads: 'New requests' };
  const KINDS = { messages: 'Unread messages', quotes: 'Quotes waiting for me', reminders: 'Follow-up reminders', contest: 'Contests closing soon', photos: 'Photos that need attention', storage: 'Cloud storage almost full', ai: 'PhotoZone AI allowance', transfer: 'Transfers ending soon', cloud: 'Cloud share links ending soon', merit: 'Merit lists published', plan: 'Plan ending', security: 'Low security score', notifications: 'Unread notifications' };
  const GROUPS = { cloud: 'Cloud', transfer: 'Transfer', hosting: 'Hosting', clients: 'Clients mailbox', ai: 'PhotoZone AI', uploads: 'Photo uploads', api: 'API', codespace: 'Codespace' };
  /* Where each section sits. The page is built in rows: what needs attention, three columns (security, limits, plan and certificates),
     the numbers, the photos, then Picks beside the people to follow, then the smaller sections in balanced columns. */
  const ZONE = { attention: 'top', since: 'top', security: 't1', perks: 't2', limits: 'svc', backup: 'bk', certs: 'certs', contests: 'rest', clients: 'rest', health: 'rest', roles: 'rest', numbers: 'full', work: 'full', picks: 'rowL', community: 'rowR' };
  const CANON = ['attention', 'since', 'security', 'perks', 'limits', 'backup', 'certs', 'contests', 'clients', 'health', 'roles', 'numbers', 'work', 'picks', 'community'];
  function norm(L, smart) {
    const all = (L.main || []).concat(L.side || []);
    const order = smart ? CANON.filter((k) => all.indexOf(k) > -1).concat(all.filter((k) => CANON.indexOf(k) < 0)) : all;
    return { main: order, side: [] };
  }
  const SORTS = { recent: 'Newest first', views: 'Most viewed', imps: 'Most impressions', likes: 'Most liked' };

  /* ------------------------------------------------------------ greeting (the same greetings the sidebar uses) and shortcuts */
  function greetFallback() { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : h >= 17 && h < 22 ? 'Good evening' : 'Hello'; }
  function setGreet(prefix) {
    const p = String(prefix || '').replace(/[\s,!.]+$/, '') || greetFallback();
    $('#hhGreet').textContent = p + ', ' + H.user.name;
  }
  function greet() {
    setGreet(greetFallback());
    const lang = String(navigator.language || 'en').toLowerCase(), h = new Date().getHours(), key = 'hh|' + lang + '|' + h + '|' + H.user.plan;
    const c = store.get('pzg_hh_greet', null);
    if (c && c.k === key && Date.now() - c.t < 20 * 60000) { setGreet(c.v); return; }
    fetch('/get_greeting?multi=sidebar&nofb=1&hour=' + h + '&tzo=' + new Date().getTimezoneOffset() + '&lang=' + encodeURIComponent(lang) + '&device=' + (window.innerWidth < 768 ? 'mobile' : 'desktop'), { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => r.ok ? r.json() : null).then((d) => { const v = d && d.items && d.items.sidebar && d.items.sidebar.prefix; if (v) { store.set('pzg_hh_greet', { k: key, t: Date.now(), v: v }); setGreet(v); } }).catch(() => { });
  }
  function sub() {
    const a = DATA.attention && DATA.attention.items ? DATA.attention.items.length : 0, c = DATA.contests ? DATA.contests.open_new : 0, parts = [];
    if (a) parts.push(plural(a, 'thing needs', 'things need') + ' your attention');
    if (c) parts.push(plural(c, 'contest is', 'contests are') + ' open for you');
    $('#hhSub').textContent = (parts.length ? parts.join(' · ') : '@' + H.user.username + ' · ' + (DATA.perks ? DATA.perks.label : H.user.plan) + ' plan') + (H.user.uid ? ' · Account ID ' + H.user.uid : '');
  }
  function shortcuts() {
    const uses = P.uses || {}; let list = (P.shortcuts && P.shortcuts.length ? P.shortcuts : DEFAULT_SHORT).slice();
    list = list.filter((k) => SHORT[k] && (k !== 'clients' || (P.shortcuts && P.shortcuts.indexOf('clients') > -1) || DATA.clients));
    const vis = (DATA.limits && DATA.limits.visits) || {}, VK = { upload: 'uploads', cloud: 'cloud', transfer: 'transfer', clients: 'clients', contests: 'contests', certificates: 'certificates' };
    const score = (k) => (uses['sc:' + k] || 0) * 3 + (vis[VK[k]] || 0);
    if (P.smart) list.sort((a, b) => score(b) - score(a));
    $('#hhShort').innerHTML = list.map((k) => { const s = SHORT[k]; return '<a class="hh-sc" data-sc="' + k + '" href="' + s[1] + '"><i class="fa-solid ' + s[2] + '"></i><span>' + esc(s[0]) + '</span></a>'; }).join('');
  }

  /* ------------------------------------------------------------ small pieces */
  const cd = (ts, prefix) => '<span class="hh-cd" data-ts="' + ts + '" data-p="' + esc(prefix) + '"></span>';
  function cdText(ts, prefix) { const s = ts - Math.floor(Date.now() / 1000); if (s <= 0) return 'Closed'; return prefix + ' ' + inTime(ts).replace('in ', ''); }
  const bar = (pc, cls) => '<span class="hh-bar' + (cls ? ' ' + cls : '') + '"><i style="width:' + Math.max(0, Math.min(100, pc)) + '%"></i></span>';
  const lvl = (pc) => pc >= 100 ? 'full' : pc >= 80 ? 'warn' : '';
  const star = (t) => '<p class="hh-star">* ' + esc(t) + '</p>';

  /* ------------------------------------------------------------ section bodies */
  const R = {
    attention(d) {
      const it = d && d.items || [];
      if (!it.length) return '<p class="hh-ok"><i class="fa-solid fa-check"></i> Nothing needs your attention right now.</p>';
      return '<ul class="hh-at">' + it.map((x) => '<li><a class="' + (x.tone === 'urgent' ? 'urgent' : '') + '" href="' + esc(x.url) + '"><span class="hh-at-t">' + esc(x.text) + '</span><span class="hh-at-b">' + esc(x.btn) + ' <i class="fa-solid fa-arrow-right"></i></span></a></li>').join('') + '</ul>';
    },
    contests(d) {
      if (!d) return '';
      const rows = d.open.map((o) => '<li class="hh-row"><span class="hh-rt"><a class="hh-b" href="' + esc(o.url) + '">' + esc(o.name) + '</a><small>' + (o.deadline_ts ? cd(o.deadline_ts, 'Closes in') : 'Open now') + (o.entered ? ' · You have entered' : '') + '</small></span><a class="hh-btn2' + (o.entered ? '' : ' pri') + '" href="' + esc(o.url) + '">' + (o.entered ? 'View' : 'Enter now') + '</a></li>').join('') +
        d.soon.map((o) => '<li class="hh-row"><span class="hh-rt"><a class="hh-b" href="' + esc(o.url) + '">' + esc(o.name) + '</a><small>' + (o.opens_ts ? cd(o.opens_ts, 'Opens in') : 'Opening soon') + '</small></span><a class="hh-btn2" href="' + esc(o.url) + '">Details</a></li>').join('');
      if (!rows) return '';
      return (d.open_new ? '<p class="hh-lead">' + plural(d.open_new, 'contest is', 'contests are') + ' open for you to enter.</p>' : '') + '<ul class="hh-list">' + rows + '</ul>';
    },
    since(d) {
      if (!d || !d.items || !d.items.length) return '';
      return '<p class="hh-lead">You were last here ' + ago(d.since_ts) + '.</p><div class="hh-since">' + d.items.map((x) => '<a href="' + esc(x.url) + '"><b>' + num(x.n) + '</b><span>' + esc(x.n === 1 ? x.one : x.many) + '</span></a>').join('') + '</div>';
    },
    numbers(d) {
      if (!d || !d.items || !d.items.length) return '';
      const before = P.range === 30 ? 'the 30 days before' : 'the week before';
      return '<div class="hh-tools2"><label>Period <select data-range class="hh-sel"><option value="7"' + (P.range === 30 ? '' : ' selected') + '>Last 7 days</option><option value="30"' + (P.range === 30 ? ' selected' : '') + '>Last 30 days</option></select></label></div><div class="hh-nums">' + d.items.map((x) => {
        const dl = x.delta == null ? '' : x.delta > 0 ? '<em class="up">▲ ' + num(x.delta) + ' more than ' + before + '</em>' : x.delta < 0 ? '<em class="down">▼ ' + num(-x.delta) + ' fewer than ' + before + '</em>' : '<em>Same as ' + before + '</em>';
        return '<a class="hh-num" href="' + esc(x.url) + '"><span class="hh-nl">' + esc(x.label) + '</span><b>' + (x.text != null ? esc(x.text) : num(x.value)) + '</b><small>' + esc(x.sub || '') + '</small>' + dl + '</a>';
      }).join('') + '</div>' + star('Numbers are for your own photos and pages. Choose which ones show in Customize.');
    },
    work() {
      if (!WK || !WK.items.length) return '';
      const opts = Object.keys(SORTS).map((k) => '<option value="' + k + '"' + (WK.sort === k ? ' selected' : '') + '>' + SORTS[k] + '</option>').join('');
      return '<div class="hh-tools2"><label>Show <select data-sort class="hh-sel">' + opts + '</select></label><span class="hh-mute">' + WK.items.length + ' of ' + num(WK.total) + '</span></div>' +
        '<div class="hh-wk">' + WK.items.map(photoCard).join('') + '</div>' +
        (WK.more ? '<button type="button" class="hh-btn2 wide" data-wkmore>Show 5 more</button>' : '');
    },
    picks(d) {
      if (!d || !d.items || !d.items.length) return '';
      const personal = d.items.some((x) => x.personal);
      return '<div class="hh-tools2"><span class="hh-mute">' + (personal ? 'Chosen from what you view, like and follow.' : 'The newest photos in the gallery.') + '</span><button type="button" class="hh-btn2" data-shuffle><i class="fa-solid fa-shuffle"></i> Shuffle</button></div><div class="hh-masonry">' + d.items.map((x, i) =>
        '<div class="hh-mi" data-imgt-id="' + (+x.id || 0) + '" data-imgt-surface="member_home" data-imgt-src="' + (x.personal ? 'personalized' : 'popular') + '" data-imgt-pos="' + i + '"><a class="hh-mia" href="' + esc(x.url) + '" title="' + esc(x.title || 'Untitled') + '"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt="' + esc(x.title || 'Photo') + '"' + (x.w && x.h ? ' width="' + x.w + '" height="' + x.h + '"' : '') + '></a>' + (x.user ? '<a class="hh-mo" href="/@' + encodeURIComponent(x.user) + '">' + (x.avatar ? '<img class="hh-moa" src="' + esc(x.avatar) + '" alt="" width="30" height="30" loading="lazy">' : '<span class="hh-moa"><i class="fa-solid fa-user"></i></span>') + '<span class="hh-mot"><b>' + esc(x.by || x.user) + '</b><i>@' + esc(x.user) + (x.country ? ' · ' + esc(x.country) : '') + '</i></span></a>' : '') + '</div>').join('') + '</div>' + (personal ? star('Open the feed to keep scrolling through more.') : '');
    },
    community(d) {
      if (!d) return '';
      let h = '';
      if (d.strip && d.strip.length) h += '<h3 class="hh-h3">New from people you follow</h3><div class="hh-strip">' + d.strip.map((x) => '<a href="' + esc(x.url) + '" data-imgt-id="' + (+x.id || 0) + '" data-imgt-surface="member_home" data-imgt-src="following" title="' + esc((x.title || 'Untitled') + ' by ' + (x.by || '')) + '"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt=""></a>').join('') + '</div>';
      else if (!d.following) h += '<p class="hh-lead">Follow photographers and their new photos will show here.</p>';
      if (d.suggested && d.suggested.length) h += '<h3 class="hh-h3">People you may like</h3><ul class="hh-list">' + d.suggested.map((p) =>
        '<li class="hh-row" data-imgt-id="' + (+p.id || 0) + '" data-imgt-ent="profile" data-imgt-surface="member_home" data-imgt-src="suggested"><a class="hh-who" href="/@' + encodeURIComponent(p.user) + '">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" width="38" height="38" loading="lazy">' : '<span class="hh-av"><i class="fa-solid fa-user"></i></span>') +
        '<span class="hh-rt"><span class="hh-b">' + esc(p.name) + (p.verified ? ' <i class="fa-solid fa-circle-check hh-vf" title="Verified"></i>' : '') + '</span><small>' + [p.followers ? plural(num(p.followers), 'follower', 'followers') : '', p.imps ? num(p.imps) + ' impressions' : ''].filter(Boolean).join(' · ') + '</small></span></a>' +
        '<button type="button" class="hh-btn2" data-follow="' + p.id + '">Follow</button></li>').join('') + '</ul>';
      return h;
    },
    limits(d) {
      if (!d || !d.groups) return '';
      const shown = P.groups && P.groups.length ? d.groups.filter((g) => P.groups.indexOf(g.id) > -1) : d.groups;
      if (!shown.length) return '<p class="hh-lead">No services chosen. Pick the ones to show in Customize.</p>';
      /* the products this member really uses come first (their own visits, collected by the site) */
      const uses = P.uses || {}, sc = (g) => (g.visits || 0) + (uses['svc:' + g.id] || 0) * 3;
      /* start order: Cloud, Transfer, Hosting, Mailbox, AI, uploads, API, Codespace. After that, the services a member really uses (page visits and clicks) move up. */
      const sorted = shown.slice().sort((a, b) => (P.smart === false ? 0 : sc(b) - sc(a)) || ((a.base == null ? 99 : a.base) - (b.base == null ? 99 : b.base)));
      const often = P.smart === false ? [] : sorted.filter((g) => sc(g) >= 5).slice(0, 3).map((g) => g.id);
      return '<p class="hh-lead">Your ' + (d.plan === 'free' ? 'Free' : d.plan === 'pro' ? 'Pro' : 'Max') + ' plan' + (d.tier === 'verified' ? ' with Verified' : '') + '. Each service has its own limits.</p><div class="hh-svcs">' + sorted.map((g) => {
        const ranked = g.rows.map((r) => ({ r: r, pc: rowPct(r) })), withPc = ranked.filter((x) => x.pc != null).sort((a, b) => b.pc - a.pc);
        const main = (withPc.length ? withPc : ranked).slice(0, 2).map((x) => x.r), rest = g.rows.filter((r) => main.indexOf(r) < 0);
        return '<article class="hh-svc"><header><h3>' + esc(g.title) + '</h3>' + (often.indexOf(g.id) > -1 ? '<small>You use this often</small>' : (uses['svc:' + g.id] ? '<small>Used recently</small>' : '')) + '<a class="hh-btn2" data-svc="' + g.id + '" href="' + esc(g.url) + '">Open</a></header>' + main.map(limRow).join('') +
          (rest.length ? '<details class="hh-acc" data-acc="svc-' + g.id + '"' + (often.indexOf(g.id) > -1 ? ' data-def="1"' : '') + '><summary><span class="hh-acc-t">All limits</span><i class="fa-solid fa-chevron-down"></i></summary><div class="hh-acc-b">' + rest.map(limRow).join('') + '</div></details>' : '') + '</article>';
      }).join('') + '</div>' + (d.tier === 'free' || d.plan === 'free' ? star('Your plan sets these numbers. Pro, Max and Verified members get more.') : d.plan === 'pro' && d.tier !== 'verified' ? star('Your plan sets these numbers. Max members get more.') : '');
    },
    perks(d) {
      if (!d) return '';
      const pc = d.trackable ? Math.round(d.tried * 100 / d.trackable) : 0;
      let h = '<p class="hh-lead"><b>' + esc(d.label) + ' plan</b>' + (d.ends ? ' · until ' + dshort(d.ends) : '') + '. ' + (d.trackable ? 'You have tried ' + d.tried + ' of ' + d.trackable + ' features that come with it.' : '') + '</p>' + (d.trackable ? bar(pc) : '');
      const hints = P.hints !== false ? d.hints.map((id) => d.included.find((x) => x.id === id)).filter(Boolean) : [];
      if (hints.length) h += '<h3 class="hh-h3">Try this next</h3><ul class="hh-list">' + hints.map((x) => '<li class="hh-row"><span class="hh-rt"><a class="hh-b" href="' + esc(x.url) + '">' + esc(x.title) + '</a><small>' + esc(x.text) + '</small></span><a class="hh-btn2 pri" href="' + esc(x.url) + '">Try it</a></li>').join('') + '</ul>';
      h += '<details class="hh-acc" data-acc="perks_in"><summary><span class="hh-acc-t">Included in your plan</span><span class="hh-acc-s">' + d.included.length + ' features</span><i class="fa-solid fa-chevron-down"></i></summary><div class="hh-acc-b"><ul class="hh-chk2">' +
        d.included.map((x) => '<li><i class="fa-solid ' + (x.used ? 'fa-circle-check ok' : 'fa-circle') + '"></i><span class="hh-rt"><a class="hh-b" href="' + esc(x.url) + '">' + esc(x.title) + '</a><small>' + esc(x.text) + '</small></span><em>' + (x.used === true ? 'Tried' : x.used === false ? 'Not tried' : '') + '</em></li>').join('') + '</ul></div></details>';
      if (d.next) {
        h += '<details class="hh-acc" data-acc="perks_next"><summary><span class="hh-acc-t">What ' + esc(d.next) + ' adds</span><span class="hh-acc-s">' + (d.more.length + d.locked.length) + ' things</span><i class="fa-solid fa-chevron-down"></i></summary><div class="hh-acc-b">' +
          (d.more.length ? '<ul class="hh-cmp">' + d.more.map((x) => '<li><span>' + esc(x.l) + '</span><span class="hh-now">' + esc(x.now) + '</span><i class="fa-solid fa-arrow-right"></i><b>' + esc(x.next) + '</b></li>').join('') + '</ul>' : '') +
          (d.locked.length ? '<ul class="hh-chk2">' + d.locked.map((x) => '<li><i class="fa-solid fa-lock"></i><span class="hh-rt"><a class="hh-b" href="' + esc(x.url) + '">' + esc(x.title) + '</a><small>' + esc(x.text) + '</small></span><em>' + esc(x.need) + '</em></li>').join('') + '</ul>' : '') +
          '<a class="hh-btn2 pri" href="/membership">See plans</a></div></details>';
      } else h += star('You are on the highest plan, so everything is included.');
      return h;
    },
    security(d) {
      if (!d) return '';
      const tone = d.score >= 85 ? 'good' : d.score >= 65 ? 'ok' : d.score >= 40 ? 'warn' : 'full';
      let h = '<div class="hh-score"><div class="hh-big ' + tone + '"><b>' + d.score + '</b><span>/100</span></div><div class="hh-sc-r"><b>' + esc(d.grade) + '</b>' + bar(d.score, tone) + '</div></div>';
      if (d.issues.length) h += '<h3 class="hh-h3">Weak spots found</h3><ul class="hh-list">' + d.issues.map((x) => '<li class="hh-row"><span class="hh-rt"><span><span class="hh-sev ' + x.sev + '">' + (x.sev === 'high' ? 'High' : x.sev === 'medium' ? 'Medium' : 'Low') + '</span> ' + esc(x.text) + '</span>' + (x.gain ? '<small>Adds up to ' + x.gain + ' points</small>' : '') + '</span><a class="hh-btn2" href="' + esc(x.url) + '">Fix</a></li>').join('') + '</ul>';
      else h += '<p class="hh-ok"><i class="fa-solid fa-check"></i> No weak spots found.</p>';
      h += '<details class="hh-acc" data-acc="sec_pts"><summary><span class="hh-acc-t">How your score is made</span><span class="hh-acc-s">' + d.points.length + ' checks</span><i class="fa-solid fa-chevron-down"></i></summary><div class="hh-acc-b">' +
        d.points.map((p) => '<div class="hh-lr"><span>' + esc(p.l) + '<small>' + esc(p.n) + '</small></span><b>' + p.got + ' / ' + p.max + '</b>' + bar(p.max ? p.got * 100 / p.max : 0, p.got >= p.max ? '' : 'warn') + '</div>').join('') + '</div></details>';
      return h;
    },
    clients(d) {
      if (!d) return '';
      const s = d.stages, l = [];
      if (d.unread) l.push('<b>' + plural(d.unread, 'unread message', 'unread messages') + '</b>');
      l.push('New ' + s['new'] + ' · Replied ' + s.replied + ' · Booked ' + s.booked + ' · Done ' + s.done);
      if (d.quotes_open) l.push(plural(d.quotes_open, 'quote', 'quotes') + ' waiting for a client');
      if (d.quotes_for_me) l.push('<b>' + plural(d.quotes_for_me, 'quote', 'quotes') + ' waiting for you</b>');
      if (d.next_reminder) l.push('Next reminder: ' + dshort(d.next_reminder.ts) + (d.next_reminder.note ? ' (' + esc(d.next_reminder.note) + ')' : ''));
      l.push('Open for hire: ' + (d.hiring ? 'on' : 'off'));
      return '<ul class="hh-mini">' + l.map((x) => '<li>' + x + '</li>').join('') + '</ul><div class="hh-btns"><a class="hh-btn2" href="/clients/inbox">Inbox</a><a class="hh-btn2" href="/clients/pipeline">Pipeline</a><a class="hh-btn2" href="/clients/analytics">Analytics</a></div>';
    },
    certs(d) {
      if (!d || !d.items || !d.items.length) return '';
      return '<div class="hh-certs">' + d.items.slice(0, 4).map((x) => '<a class="hh-cert" href="' + esc(x.url) + '"><span class="hh-cimg"><img loading="lazy" decoding="async" src="' + esc(x.img) + '" alt="' + esc((x.type || 'Certificate') + ' - ' + (x.event || '')) + '"></span><span class="hh-cm"><b>' + esc(x.event || x.type || 'Certificate') + '</b><small>' + esc((x.type || '') + (x.date ? ' · ' + new Date(x.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '')) + '</small></span></a>').join('') + '</div>' +
        '<div class="hh-btns"><a class="hh-btn2" href="/certificates/my_certificates">' + (d.total > 4 ? 'See all ' + num(d.total) : 'My certificates') + '</a><a class="hh-btn2" href="/certificates/verify.php">Verify a certificate</a></div>';
    },
    backup(d) {
      if (!d || !d.jobs || !d.jobs.length) return '';
      const tool = d.online ? '<b class="hh-okc">Online</b>' : '<b class="hh-badc">Offline</b>' + (d.poll ? ' (last seen ' + esc(ago(d.poll)) + ')' : '');
      let h = '<p class="hh-lead">The tool on your computer: ' + tool + ' · Last backup: ' + (d.last ? esc(ago(d.last)) : 'not yet') + ' · ' + d.on + ' of ' + d.total + ' ' + (d.total === 1 ? 'job is' : 'jobs are') + ' on</p>';
      h += '<ul class="hh-bk">' + d.jobs.map((j) => bkRow(j, d)).join('') + '</ul>';
      if (d.total > d.jobs.length) h += star('Showing the ' + d.jobs.length + ' jobs that ran last. All ' + d.total + ' are in Settings.');
      if (!d.online) h += star('Backups run only while the sync tool is running on your computer.');
      return h;
    },
    health(d) {
      if (!d) return '';
      const left = d.steps.filter((s) => !s.done);
      if (!left.length) return '<p class="hh-ok"><i class="fa-solid fa-check"></i> Your profile is complete.</p><div class="hh-btns"><a class="hh-btn2" href="/achievements">Achievements</a><a class="hh-btn2" href="/user/store">Points store</a></div>';
      return '<p class="hh-lead">' + d.done + ' of ' + d.total + ' steps done</p>' + bar(d.done * 100 / d.total) + '<ul class="hh-list">' + left.slice(0, 3).map((s) => '<li class="hh-row"><span class="hh-rt">' + esc(s.t) + '</span><a class="hh-btn2" href="' + esc(s.url) + '">Do it</a></li>').join('') + '</ul>';
    },
    roles(d) {
      if (!d || !d.items) return '';
      return '<ul class="hh-list">' + d.items.map((x) => '<li class="hh-row"><span class="hh-rt">' + esc(x.label) + (x.n != null ? ' <b>' + num(x.n) + '</b>' : '') + '</span><a class="hh-btn2" href="' + esc(x.url) + '">Open</a></li>').join('') + '</ul>';
    }
  };

  function photoCard(x) {
    const st = x.status === 'pending' ? '<i class="hh-tag">In review</i>' : x.status === 'rejected' ? '<i class="hh-tag bad">Needs attention</i>' : '';
    return '<div class="hh-pw"><a class="hh-ph" href="' + esc(x.url) + '"><span class="hh-img"><img loading="lazy" decoding="async" src="' + esc(x.thumb) + '" alt="">' + st + '</span><span class="hh-pt">' + esc(x.title || 'Untitled') + '</span>' +
      '<span class="hh-st"><span title="Views"><i class="fa-regular fa-eye"></i> ' + num(x.views) + '</span><span title="Impressions"><i class="fa-solid fa-chart-simple"></i> ' + (x.imps == null ? '—' : num(x.imps)) + '</span><span title="Likes"><i class="fa-regular fa-heart"></i> ' + num(x.likes) + '</span></span></a>' +
      (x.edit ? '<a class="hh-ed" href="' + esc(x.edit) + '" title="Edit this photo" aria-label="Edit this photo"><i class="fa-solid fa-pen"></i></a>' : '') + '</div>';
  }
  function rowPct(r) {
    if (r.t === 'text' || r.t === 'ago' || r.t === 'in' || r.m === null || r.m === false || r.m === '' || r.u == null || typeof r.m !== 'number' || r.m <= 0) return null;
    return Math.min(100, Math.round(Number(r.u) * 100 / r.m));
  }
  function limRow(r) {
    const f = (v) => r.t === 'bytes' ? bytes(v) : r.t === 'days' ? plural(v, 'day', 'days') : r.t === 'pct' ? v + '%' : r.t === 'tok' ? tok(v) : num(v);
    let right; const pc = rowPct(r);
    if (r.t === 'ago' && r.at) right = esc(ago(r.at));
    else if (r.t === 'in' && r.at) right = esc(inTime(r.at));
    else if (r.t === 'text' || r.t === 'ago' || r.t === 'in') right = esc(r.u != null ? r.u : '');
    else if (r.m === false || r.m === 0) right = '<span class="hh-no">Not included</span>';
    else if (r.m === null) right = (r.u != null ? f(r.u) + ' used · ' : '') + 'Unlimited';
    else if (r.m === '') right = r.u != null ? f(r.u) : '';
    else if (r.t === 'pct') right = r.u + '% used';
    else right = r.u != null ? f(r.u) + ' of ' + f(r.m) : 'Up to ' + f(r.m);
    const left = typeof r.m === 'number' && r.u != null && r.t !== 'pct' && r.t !== 'text' && r.t !== 'ago' && r.t !== 'in' ? f(Math.max(0, r.m - r.u)) + ' left' : '';
    return '<div class="hh-lr"><span>' + esc(r.l) + (r.n ? '<small>* ' + esc(r.n) + '</small>' : '') + (r.r ? '<small>Resets ' + inTime(r.r) + '</small>' : '') + '</span><b>' + right + '</b>' + (pc != null ? bar(pc, lvl(pc)) : '') + (left && pc != null ? '<small class="hh-left">' + left + '</small>' : '') + '</div>';
  }

  /* ------------------------------------------------------------ backup rows: the next run is worked out in the browser, in the member's own clock, because a job set to 02:30 means 02:30 on their computer */
  const clock = (t) => new Date(t * 1000).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  function nextRun(j) {
    if (!j.on) return 'Paused';
    if (j.req) return 'Running now';
    const now = Date.now() / 1000;
    if (j.every > 0) { const t = (j.last || now) + j.every * 60; return t <= now ? 'Due now. The tool starts it within a minute' : inTime(t) + ' (' + clock(t) + ')'; }
    if (j.at) {
      const m = String(j.at).split(':'), d = new Date(); d.setHours(+m[0], +m[1], 0, 0);
      for (let i = 0; i < 9 && (d.getTime() / 1000 <= now || (j.days && j.days.length && j.days.indexOf(d.getDay()) < 0)); i++) { d.setDate(d.getDate() + 1); d.setHours(+m[0], +m[1], 0, 0); }
      const t = d.getTime() / 1000; return inTime(t) + ' (' + clock(t) + ')';
    }
    return 'Only when you run it';
  }
  const dur = (s) => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's';
  function bkRow(j, d) {
    const MODES = { backup: 'Backup', restore: 'Restore', sync: 'Sync' };
    let st;
    if (j.req) st = '<span class="hh-st run">' + (j.now && (j.now.files || j.now.file) ? 'Running' : d.online ? 'Starting' : 'Waiting for the tool') + '</span>';
    else if (!j.on) st = '<span class="hh-st">Paused</span>';
    else if (j.last == null) st = '<span class="hh-st">Not run yet</span>';
    else st = j.fail ? '<span class="hh-st bad">' + plural(j.fail, 'file failed', 'files failed') + '</span>' : '<span class="hh-st ok">OK</span>';
    let live = '';
    if (j.req) live = j.now && (j.now.files || j.now.file) ? '<small class="hh-bkl">' + (j.now.dl ? plural(num(j.now.files), 'file', 'files') + ' received so far' + (j.now.file ? ' · Now: ' + esc(j.now.file) : '') : (j.now.files ? plural(num(j.now.files), 'file', 'files') + ' added so far' : 'Started') + (j.now.file ? ' · Sending ' + esc(j.now.file) : '')) + '</small>' : '<small class="hh-bkl">' + (d.online ? 'Asked just now. The tool starts it within a minute.' : 'Asked. It starts when the tool is running on your computer.') + '</small>';
    const last = j.last ? esc(ago(j.last)) + (j.up != null ? ' · ' + num(j.up) + ' up, ' + num(j.down) + ' down' : '') + (j.secs ? ' · ' + dur(j.secs) : '') : '';
    return '<li class="hh-bkr" data-job="' + esc(j.name) + '"><span class="hh-rt"><span class="hh-b">' + esc(j.name) + ' ' + st + '</span><small>' + esc((MODES[j.mode] || j.mode) + ' · ' + j.cloud) + '</small>' +
      (last ? '<small>Last run: ' + last + '</small>' : '') + '<small>Next run: ' + esc(nextRun(j)) + '</small>' + (j.why ? '<small class="hh-bad">* ' + esc(j.why) + '</small>' : '') + live + '</span>' +
      '<button type="button" class="hh-btn2" data-bk-run="' + esc(j.name) + '"' + (!j.on || j.req ? ' disabled' : '') + '>' + (j.req ? 'Requested' : 'Run now') + '</button></li>';
  }
  /* the two uptime strips at the bottom: one bar for each hour of the last day, then one bar for each of the last 90 days */
  function drawFoot() {
    const el = $('#hhUp'), s = DATA.status; if (!el) return;
    if (!s || !s.bars || !s.bars.length) { el.innerHTML = ''; return; }
    const cls = (b) => b == null ? 'n' : b >= 99.9 ? 'g' : b >= 98 ? 'y' : 'r';
    const days = s.bars, hrs = s.hours || [];
    const hl = (h) => { try { return new Date(h.t * 1000).toLocaleTimeString([], { hour: 'numeric' }); } catch (e) { return ''; } };
    let out = '';
    if (hrs.length) {
      out += '<div class="hh-upb hh-upbh">' + hrs.map((h) => '<i class="' + cls(h.p) + '" title="' + esc(hl(h)) + ': ' + (h.p == null ? 'No data' : h.p + '% up') + '"></i>').join('') + '</div><div class="hh-upl"><span>' + hrs.length + ' hours ago</span><span>Uptime by hour' + (s.pct24 != null ? ': ' + s.pct24 + '% over the last 24 hours' : '') + '</span><span>Now</span></div>';
    }
    out += '<div class="hh-upb hh-upbd">' + days.map((b) => '<i class="' + cls(b) + '" title="' + (b == null ? 'No data' : b + '% up') + '"></i>').join('') + '</div><div class="hh-upl"><span>' + days.length + ' days ago</span><span>Uptime by day' + (s.pct90 != null ? ': ' + s.pct90 + '% over ' + days.length + ' days' : '') + '</span><span>Today</span></div>';
    el.innerHTML = out;
  }
  /* ------------------------------------------------------------ site status line at the very end of the page */
  function drawStatus() {
    const el = $('#hhStatus'), s = DATA.status; if (!el) return;
    if (!s) { el.innerHTML = ''; return; }
    const up = s.pct24 != null ? s.pct24 + '% uptime in the last 24 hours' : s.pct != null ? s.pct + '% uptime' : '';
    el.innerHTML = '<span class="hh-dot ' + (s.ok ? 'ok' : 'bad') + '"></span>' + (s.ok ? 'PhotoZone servers are running normally' : esc(s.down.join(', ')) + ' may be slow or down') + (up ? ' · ' + up : '') + ' · Last checked ' + esc(ago(s.ts)) + ' · <a href="https://status.photozonegraphy.com/" target="_blank" rel="noopener">Status page</a>';
  }

  /* ------------------------------------------------------------ placing sections */
  function secHtml(id, inner) {
    const m = S[id], coll = (P.collapsed || []).indexOf(id) > -1;
    const more = m.more ? '<a class="hh-more" href="' + m.more[1] + '">' + esc(m.more[0]) + '</a>' : '';
    return '<div class="hh-sh"><h2>' + esc(id === 'contests' && DATA.contests && DATA.contests.open_new ? 'Contests open for you' : m.t) + '</h2>' + more +
      '</div>' +
      '<div class="hh-sb"' + (coll ? ' hidden' : '') + '>' + inner + '</div>';
  }
  function body(id) {
    const loaded = S[id].p === 1 ? L1 : L2;
    if (!loaded) return '<div class="hh-skl"><i></i><i></i><i></i></div>';
    try { return R[id](DATA[id]) || ''; } catch (e) { return ''; }
  }
  /* A short plain-text summary at the top of the page. PhotoZone AI reads the visible text of the page, so this is what lets it answer
     "how much of my storage is left" or "what needs my attention" straight from what the member sees. Percentages only, never token counts. */
  function aiNote() {
    let el = $('#hhAiNote'); const m = $('#hh'); if (!m) return;
    if (!el) { el = document.createElement('div'); el.id = 'hhAiNote'; el.className = 'hh-sr'; m.insertBefore(el, m.firstChild); }
    const t = [], D = DATA;
    t.push('Home page summary for ' + H.user.name + '.');
    if (D.perks && D.perks.label) t.push('Plan: ' + D.perks.label + '.');
    if (D.attention && D.attention.items) t.push(D.attention.items.length ? 'Needs attention: ' + D.attention.items.map((x) => x.text).join('; ') + '.' : 'Nothing needs attention.');
    if (D.security && D.security.score != null) t.push('Security score ' + D.security.score + ' of 100' + (D.security.issues && D.security.issues.length ? ', ' + D.security.issues.length + ' open items: ' + D.security.issues.slice(0, 4).map((x) => x.text || x.t || '').filter(Boolean).join('; ') : '') + '.');
    if (D.limits && D.limits.groups) D.limits.groups.forEach((g) => { const rs = (g.rows || []).map((r) => { const pc = rowPct(r); return pc != null ? r.l + ' ' + pc + ' percent used' : ''; }).filter(Boolean); if (rs.length) t.push(g.title + ': ' + rs.join(', ') + '.'); });
    if (D.work && D.work.items) t.push('Your latest photos: ' + D.work.items.map((x) => (x.title || 'Untitled') + ' (' + x.status + ')').join(', ') + '.');
    /* one short line per fact: the AI panel keeps the first 220 characters of every line */
    el.innerHTML = t.map((x) => '<p>' + esc(String(x).slice(0, 210)) + '</p>').join('');
  }
  /* a dropdown stays the way the member left it. Until they choose, the ones of often used services start open. */
  function applyAcc(root, keep) {
    const accSaved = store.get('hh_acc2', {}) || {};
    $$('details[data-acc]', root).forEach((d) => {
      const k = d.getAttribute('data-acc'), v = k in keep ? keep[k] : k in accSaved ? !!accSaved[k] : d.hasAttribute('data-def');
      if (d.open !== v) { d.__sk = 1; d.open = v; }
    });
  }
  const accNow = () => $$('details[data-acc]').reduce((a, d) => { a[d.getAttribute('data-acc')] = d.open; return a; }, {});
  /* change the inside of one section without redrawing the page */
  function softSection(id) {
    const el = $('#sec-' + id + ' .hh-sb'); if (!el) { build(); return; }
    const keep = accNow(), html = body(id);
    if (!html) { build(); return; }
    if (el.__h !== html) { el.innerHTML = html; el.__h = html; applyAcc(el, keep); }
  }
  function build() {
    const g = $('#hhGrid');
    const keep = $$('details[data-acc]').reduce((a, d) => { a[d.getAttribute('data-acc')] = d.open; return a; }, {});
    g.innerHTML = '<div class="hh-col hh-z-top" id="hhMain" data-z="top"></div>' +
      '<div class="hh-z-tri"><div class="hh-col" data-z="t1"></div><div class="hh-col" data-z="t2"></div></div>' +
      '<div class="hh-col hh-z-svc" data-z="svc"></div><div class="hh-col hh-z-bk" data-z="bk"></div><div class="hh-col hh-z-certs" data-z="certs"></div>' +
      '<div class="hh-col hh-z-rest" id="hhSide" data-z="rest"></div>' +
      '<div class="hh-col hh-z-full" data-z="full"></div>' +
      '<div class="hh-z-row"><div class="hh-col" data-z="rowL"></div><div class="hh-col" data-z="rowR"></div></div>';
    (LAYOUT.main || []).forEach((id) => {
      if (!S[id] || (P.hidden || []).indexOf(id) > -1) return;
      const b = body(id); if (!b) return;
      const el = document.createElement('section');
      el.className = 'hh-sec' + ((P.collapsed || []).indexOf(id) > -1 ? ' coll' : ''); el.setAttribute('data-sec', id); el.id = 'sec-' + id;
      el.innerHTML = secHtml(id, b);
      if (id === 'certs' && DATA.certs && DATA.certs.items) el.classList.add('n' + Math.min(4, DATA.certs.items.length));
      const z = g.querySelector('[data-z="' + (ZONE[id] || 'rest') + '"]'); if (z) z.appendChild(el);
    });
    const tri = g.querySelector('.hh-z-tri'), row = g.querySelector('.hh-z-row');
    const used = (box) => Array.prototype.filter.call(box.children, (c) => c.children.length);
    Array.prototype.forEach.call(tri.children, (c) => { c.hidden = !c.children.length; });
    Array.prototype.forEach.call(row.children, (c) => { c.hidden = !c.children.length; });
    tri.style.setProperty('--n', Math.max(1, used(tri).length)); tri.hidden = !used(tri).length;
    row.classList.toggle('one', used(row).length < 2); row.hidden = !used(row).length;
    /* Clients, Staff, Profile setup and Contests sit with the certificates: 1 or 2 certificates stay on the left with these stacked on the right; 3 or 4 go under them */
    const nC = DATA.certs && DATA.certs.items ? DATA.certs.items.length : 0, certZ = g.querySelector('.hh-z-certs'), restZ = g.querySelector('.hh-z-rest');
    if (nC >= 1 && nC <= 2 && restZ.children.length) {
      const pair = document.createElement('div'); pair.className = 'hh-z-pair p' + nC; certZ.parentNode.insertBefore(pair, certZ); pair.appendChild(certZ); pair.appendChild(restZ); restZ.classList.add('stack');
    } else if (nC >= 3 && restZ.children.length) certZ.parentNode.insertBefore(restZ, certZ);
    applyAcc(g, keep);
    aiNote();
    tick();
  }
  function tick() { $$('.hh-cd').forEach((e) => { e.textContent = cdText(+e.getAttribute('data-ts'), e.getAttribute('data-p')); }); drawStatus(); drawFoot(); if (DATA.backup && $('#sec-backup')) softSection('backup'); }
  setInterval(tick, 30000);

  /* ------------------------------------------------------------ loading */
  function load() {
    L1 = L2 = false; build();
    api('board&part=1').then((j) => {
      if (j.success) { Object.keys(j.sections).forEach((k) => { DATA[k] = j.sections[k]; }); LAYOUT = norm(j.layout || LAYOUT, P.smart !== false); }
      L1 = true; build(); sub(); shortcuts(); drawStatus(); drawFoot();
    });
    api('board&part=2').then((j) => {
      if (j.success) { Object.keys(j.sections).forEach((k) => { DATA[k] = j.sections[k]; }); WK = DATA.work ? { sort: DATA.work.sort || P.photo_sort || 'recent', items: DATA.work.items.slice(), total: DATA.work.total, more: DATA.work.more } : null; }
      L2 = true; build();
      /* the picks are never taken from the 60 second cache: a new set on every visit */
      api('picks').then((r) => { if (r && r.success && r.picks && r.picks.items.length) { DATA.picks = r.picks; build(); } });
    });
  }
  function loadPhotos(sort, append) {
    const off = append && WK ? WK.items.length : 0, n = append ? 5 : (P.photo_n || 3);
    return fetch('/home_api.php?action=photos&sort=' + encodeURIComponent(sort) + '&offset=' + off + '&n=' + n, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).then((j) => {
      if (!j.success) return;
      const w = j.work;
      if (append && WK) { WK.items = WK.items.concat(w.items); WK.more = w.more; WK.total = w.total || WK.total; }
      else WK = { sort: sort, items: w.items, total: w.total, more: w.more };
      build();
    }).catch(() => { });
  }

  /* ------------------------------------------------------------ saving what the member chose */
  function save(reload) {
    reloadNeeded = reloadNeeded || !!reload;
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const p = Object.assign({}, P); delete p.uses;
      api('prefs_save', { prefs: p }).then((j) => {
        if (j.success && reloadNeeded) { reloadNeeded = false; load(); }
        else if (j.success) { reloadNeeded = false; api('refresh', {}); }
      });
    }, 400);
  }
  function applyLayout(main, side) {
    const all = main.concat(side), rest = P.order.filter((k) => all.indexOf(k) < 0);
    P.order = all.concat(rest); P.cols = P.cols && !Array.isArray(P.cols) ? P.cols : {};
    main.forEach((k) => { P.cols[k] = 'main'; }); side.forEach((k) => { P.cols[k] = 'side'; });
    P.smart = false; LAYOUT = norm({ main: main.slice(), side: side.slice() }, false);
    build(); save(false);
  }
  function colOf() { return 'main'; }
  function nbr(id, dir) {
    const all = LAYOUT.main || [], z = ZONE[id]; let i = all.indexOf(id) + dir;
    while (i >= 0 && i < all.length && ZONE[all[i]] !== z) i += dir;
    return i >= 0 && i < all.length ? i : -1;
  }
  function moveWithin(id, dir) {
    const all = (LAYOUT.main || []).slice(), i = all.indexOf(id), j = nbr(id, dir);
    if (i < 0 || j < 0) return;
    all.splice(j, 0, all.splice(i, 1)[0]); applyLayout(all, []);
  }
  function toggle(list, id, on) { list = (list || []).filter((k) => k !== id); if (on) list.push(id); return list; }

  /* ------------------------------------------------------------ section menu and drag */
  let menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(btn, id) {
    closeMenu();
    const coll = (P.collapsed || []).indexOf(id) > -1;
    menu = document.createElement('div'); menu.className = 'hh-menu'; menu.setAttribute('role', 'menu');
    const b = (a, t, dis) => '<button type="button" role="menuitem" data-ma="' + a + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>';
    menu.innerHTML = b('up', 'Move up', nbr(id, -1) < 0) + b('down', 'Move down', nbr(id, 1) < 0) + b('coll', coll ? 'Expand' : 'Collapse') + (id === 'attention' ? '' : b('hide', 'Hide this section'));
    menu.setAttribute('data-id', id);
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect();
    menu.style.top = (window.scrollY + r.bottom + 4) + 'px'; menu.style.left = Math.max(8, Math.min(window.innerWidth - 220, window.scrollX + r.right - 210)) + 'px';
    const f = menu.querySelector('button:not([disabled])'); if (f) f.focus();
  }
  document.addEventListener('click', (e) => {
    const mn = e.target.closest('[data-menu]');
    if (mn) { e.preventDefault(); const id = mn.getAttribute('data-menu'); if (menu && menu.getAttribute('data-id') === id) closeMenu(); else openMenu(mn, id); return; }
    const ma = e.target.closest('[data-ma]');
    if (ma && menu) {
      const id = menu.getAttribute('data-id'), a = ma.getAttribute('data-ma'); closeMenu();
      if (a === 'up') moveWithin(id, -1); else if (a === 'down') moveWithin(id, 1);
      else if (a === 'coll') { P.collapsed = toggle(P.collapsed, id, (P.collapsed || []).indexOf(id) < 0); build(); save(false); }
      else if (a === 'hide') { P.hidden = toggle(P.hidden, id, true); build(); save(false); toast('Hidden. You can show it again in Customize.'); }
      return;
    }
    if (menu && !e.target.closest('.hh-menu')) closeMenu();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); if (dr.classList.contains('on')) closeDr(); } });
  let toastT = null;
  function toast(t) { let el = $('#hhToast'); if (!el) { el = document.createElement('p'); el.id = 'hhToast'; el.className = 'hh-toast'; document.body.appendChild(el); } el.textContent = '* ' + t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 5000); }

  /* ------------------------------------------------------------ clicks: usage, follow, sort, more */
  function use(key) { try { fetch('/home_api.php?action=use', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': H.csrf }, body: JSON.stringify({ action: 'use', key: key }) }); } catch (e) { } }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-follow]');
    if (f) {
      const id = +f.getAttribute('data-follow'); f.disabled = true;
      fetch('/follow_action.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: id, action: 'follow' }) }).then((r) => r.json()).then((j) => { f.textContent = j && j.success === false ? 'Try again' : 'Following'; f.disabled = !!(j && j.success !== false); }).catch(() => { f.disabled = false; f.textContent = 'Try again'; });
      return;
    }
    const shf = e.target.closest('[data-shuffle]');
    if (shf) {
      e.preventDefault(); if (shf.disabled) return;
      const lab = shf.innerHTML; shf.disabled = true; shf.innerHTML = '<i class="fa-solid fa-shuffle"></i> Shuffling…';
      api('picks').then((r) => {
        if (r && r.success && r.picks && r.picks.items && r.picks.items.length) { DATA.picks = r.picks; const sb = shf.closest('.hh-sb'); if (sb) sb.innerHTML = R.picks(DATA.picks); aiNote(); }
        else { shf.disabled = false; shf.innerHTML = lab; toast('Could not load new picks. Try again in a moment.'); }
      });
      return;
    }
    const wm = e.target.closest('[data-wkmore]');
    if (wm) { wm.disabled = true; wm.textContent = 'Loading…'; loadPhotos(WK.sort, true); return; }
    const sc = e.target.closest('a[data-sc]'); if (sc) { use('sc:' + sc.getAttribute('data-sc')); return; }
    const sv = e.target.closest('a[data-svc]'); if (sv) { use('svc:' + sv.getAttribute('data-svc')); return; }
    const sec = e.target.closest('[data-sec]'), a = e.target.closest('a'); if (sec && a && $('#hh').contains(sec)) use(sec.getAttribute('data-sec'));
  });
  document.addEventListener('change', (e) => {
    const so = e.target.closest('[data-sort]');
    if (so) { P.photo_sort = so.value; save(false); loadPhotos(so.value, false); return; }
    const ra = e.target.closest('[data-range]');
    if (ra) { P.range = +ra.value === 30 ? 30 : 7; save(true); return; }
  });
  document.addEventListener('toggle', (e) => {
    const d = e.target; if (!d || !d.hasAttribute || !d.hasAttribute('data-acc')) return;
    if (d.__sk) { d.__sk = 0; return; }
    const o = store.get('hh_acc2', {}) || {}; o[d.getAttribute('data-acc')] = d.open ? 1 : 0; store.set('hh_acc2', o);
  }, true);

  /* ------------------------------------------------------------ customize drawer */
  const dr = $('#hhDrawer'), scrim = $('#hhScrim');
  function drawer() {
    const hid = P.hidden || [], cols = P.cols && !Array.isArray(P.cols) ? P.cols : {};
    const order = (LAYOUT.main || []).concat(LAYOUT.side || []).concat(P.order.filter((k) => (LAYOUT.main || []).indexOf(k) < 0 && (LAYOUT.side || []).indexOf(k) < 0));
    const secs = order.filter((id) => S[id]).map((id, i, arr) => {
      return '<li data-id="' + id + '"><label><input type="checkbox" data-show="' + id + '"' + (hid.indexOf(id) > -1 ? '' : ' checked') + (id === 'attention' ? ' disabled' : '') + '> ' + esc(S[id].t) + '</label>' +
        '<span class="hh-mv"><button type="button" data-mv="-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-mv="1" aria-label="Move down"' + (i === arr.length - 1 ? ' disabled' : '') + '>↓</button></span></li>';
    }).join('');
    const chk = (attr, key, label, on) => '<label><input type="checkbox" ' + attr + '="' + key + '"' + (on ? ' checked' : '') + '> ' + esc(label) + '</label>';
    const nums = Object.keys(NUMLAB).map((k) => chk('data-num', k, NUMLAB[k], P.numbers.indexOf(k) > -1)).join('');
    const sl = P.shortcuts && P.shortcuts.length ? P.shortcuts : DEFAULT_SHORT;
    const shs = Object.keys(SHORT).map((k) => chk('data-shc', k, SHORT[k][0], sl.indexOf(k) > -1)).join('');
    const kinds = Object.keys(KINDS).map((k) => chk('data-kind', k, KINDS[k], (P.mute || []).indexOf(k) < 0)).join('');
    const grps = Object.keys(GROUPS).map((k) => chk('data-grp', k, GROUPS[k], !P.groups || !P.groups.length || P.groups.indexOf(k) > -1)).join('');
    const sorts = Object.keys(SORTS).map((k) => '<option value="' + k + '"' + (P.photo_sort === k ? ' selected' : '') + '>' + SORTS[k] + '</option>').join('');
    const opt = (id, t, on) => '<label class="hh-opt"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '> ' + t + '</label>';
    dr.innerHTML = '<div class="hh-dh"><h2>Customize Home</h2><button type="button" id="hhClose" aria-label="Close">×</button></div><div class="hh-db">' +
      '<h3>Layout</h3>' + opt('hhSmart', 'Arrange sections by what I use most', P.smart) + star('Needs your attention, open contests and a low security score stay on top. Moving a section yourself turns this off.') +
      '<div class="hh-opts"><label class="hh-opt"><input type="radio" name="hhd" value="cozy"' + (P.density === 'compact' ? '' : ' checked') + '> Comfortable spacing</label><label class="hh-opt"><input type="radio" name="hhd" value="compact"' + (P.density === 'compact' ? ' checked' : '') + '> Compact spacing</label></div>' +
      '<h3>Sections</h3><ul class="hh-ol">' + secs + '</ul>' + star('Use the arrows to move a section.') +
      '<h3>Your photos</h3><label class="hh-opt">Show first <select id="hhSort" class="hh-sel">' + sorts + '</select></label>' +
      '<label class="hh-opt">Photos shown at first <select id="hhPhotoN" class="hh-sel">' + [3, 6, 9].map((n) => '<option value="' + n + '"' + (+P.photo_n === n || (!P.photo_n && n === 3) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      '<h3>Picked for you and people</h3><label class="hh-opt">Photos in Picked for you <select id="hhPicksN" class="hh-sel">' + [8, 12, 16, 24].map((n) => '<option value="' + n + '"' + (+P.picks_n === n || (!P.picks_n && n === 12) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      '<label class="hh-opt">People you may like <select id="hhPeopleN" class="hh-sel">' + [4, 6, 8, 10].map((n) => '<option value="' + n + '"' + (+P.people_n === n || (!P.people_n && n === 6) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      '<h3>Numbers to show</h3><div class="hh-chk">' + nums + '</div>' + star('Up to 6.') +
      '<h3>Limits to show</h3><div class="hh-chk">' + grps + '</div>' +
      '<h3>Plan and features</h3>' + opt('hhHints', 'Suggest features I have not tried yet', P.hints !== false) +
      '<h3>Alerts to show</h3><div class="hh-chk">' + kinds + '</div>' +
      '<h3>Shortcuts</h3><div class="hh-chk">' + shs + '</div>' + star('Up to 8. The ones you use most come first.') +
      '<h3>When I open photozonegraphy.com</h3><select id="hhStart" class="hh-sel"><option value="home">Go to Home</option><option value="feed">Go to the feed</option><option value="index">Show the public homepage</option></select>' + star('The public homepage is always at /index.') +
      '<button type="button" class="hh-btn2" id="hhReset">Reset to the default layout</button></div>';
    $('#hhStart').value = P.start || 'home';
  }
  function openDr() { closeMenu(); drawer(); dr.classList.add('on'); dr.setAttribute('aria-hidden', 'false'); scrim.hidden = false; const c = $('#hhClose'); if (c) c.focus(); }
  function closeDr() { dr.classList.remove('on'); dr.setAttribute('aria-hidden', 'true'); scrim.hidden = true; const b = $('#hhCustomize'); if (b) b.focus(); }
  $('#hhCustomize').addEventListener('click', openDr);
  scrim.addEventListener('click', closeDr);
  function readDrawer() {
    const q = (s) => $$(s, dr), v = (s) => q(s).filter((x) => x.checked);
    const hid = q('[data-show]').filter((x) => !x.checked).map((x) => x.getAttribute('data-show'));
    const nums = v('[data-num]').map((x) => x.getAttribute('data-num')).slice(0, 6);
    const shs = v('[data-shc]').map((x) => x.getAttribute('data-shc')).slice(0, 8);
    const den = dr.querySelector('input[name=hhd]:checked');
    const grp = v('[data-grp]').map((x) => x.getAttribute('data-grp'));
    P.smart = $('#hhSmart').checked; P.hidden = hid;
    P.photo_n = +$('#hhPhotoN').value; P.picks_n = +$('#hhPicksN').value; P.people_n = +$('#hhPeopleN').value;
    P.numbers = nums.length ? nums : P.numbers; P.shortcuts = shs; P.density = den ? den.value : 'cozy'; P.start = $('#hhStart').value;
    P.photo_sort = $('#hhSort').value; P.hints = $('#hhHints').checked;
    P.mute = q('[data-kind]').filter((x) => !x.checked).map((x) => x.getAttribute('data-kind'));
    P.groups = grp.length === Object.keys(GROUPS).length ? [] : grp;
    const cols = P.cols && !Array.isArray(P.cols) ? P.cols : {}; q('[data-col]').forEach((s) => { cols[s.getAttribute('data-col')] = s.value; }); P.cols = cols;
  }
  dr.addEventListener('change', (e) => {
    const el = e.target; readDrawer();
    $('#hh').setAttribute('data-density', P.density); $('#hh').setAttribute('data-side', P.side_w);
    if (el.id === 'hhSmart' || el.hasAttribute('data-col') || el.hasAttribute('data-show')) {
      // the server decides the order and the columns, so ask it again
      save(true); if (el.id === 'hhSmart') setTimeout(drawer, 0); return;
    }
    if (el.id === 'hhPhotoN' || el.id === 'hhPicksN' || el.id === 'hhPeopleN') { save(true); return; }
    if (el.id === 'hhSort') loadPhotos(P.photo_sort, false);
    shortcuts(); build(); save(el.matches('[data-num],[data-kind]'));
  });
  dr.addEventListener('click', (e) => {
    if (e.target.id === 'hhClose') { closeDr(); return; }
    if (e.target.id === 'hhReset') { api('prefs_reset', {}).then((j) => { if (j.success) { P = Object.assign({}, j.prefs, { uses: P.uses }); $('#hh').setAttribute('data-density', P.density); $('#hh').setAttribute('data-side', P.side_w); drawer(); load(); } }); return; }
    const mv = e.target.closest('[data-mv]'); if (!mv || mv.disabled) return;
    const li = mv.closest('li'), id = li.getAttribute('data-id'), i = P.order.indexOf(id), j = i + (+mv.getAttribute('data-mv'));
    if (j < 0 || j >= P.order.length) return;
    P.order.splice(j, 0, P.order.splice(i, 1)[0]); P.smart = false;
    const main = P.order.filter((k) => colOf(k) === 'main' && (P.hidden || []).indexOf(k) < 0), side = P.order.filter((k) => colOf(k) === 'side' && (P.hidden || []).indexOf(k) < 0);
    LAYOUT = norm({ main: main, side: side }, false); build(); drawer(); save(false);
  });

  /* ------------------------------------------------------------ the 5 second ping: limits, backup jobs and the site status change on the page without a reload */
  const PING = { sig: null, busy: false, quiet: 0, fast: 0, t: 0 };
  function pingGap() { if (document.hidden) return 30000; if (Date.now() < PING.fast) return 2500; return PING.quiet >= 120 ? 15000 : 5000; }
  function pingNext(ms) { clearTimeout(PING.t); PING.t = setTimeout(pingTick, ms == null ? pingGap() : ms); }
  function changedSections(j) {
    const ch = [];
    Object.keys(j.sections || {}).forEach((k) => { if (k === 'picks' || k === 'backup' || k === 'status') return; if (JSON.stringify(DATA[k]) !== JSON.stringify(j.sections[k])) { DATA[k] = j.sections[k]; ch.push(k); } });
    return ch;
  }
  function pullChanges() {
    api('board&part=1&fresh=1').then((j) => {
      if (!j || !j.success) return;
      const ch = changedSections(j); if (ch.length) { ch.forEach((k) => { if (!$('#sec-' + k) || !body(k)) { build(); } else softSection(k); }); sub(); shortcuts(); aiNote(); }
    });
    api('board&part=2').then((j) => {
      if (!j || !j.success) return;
      const ch = []; ['work', 'certs'].forEach((k) => { if (j.sections[k] !== undefined && JSON.stringify(DATA[k]) !== JSON.stringify(j.sections[k])) { DATA[k] = j.sections[k]; ch.push(k); } });
      if (ch.indexOf('work') > -1) WK = DATA.work ? { sort: DATA.work.sort || P.photo_sort || 'recent', items: DATA.work.items.slice(), total: DATA.work.total, more: DATA.work.more } : null;
      if (ch.length) build();
    });
  }
  function pingTick() {
    if (document.hidden || PING.busy || !L1) { pingNext(); return; }
    PING.busy = true;
    api('ping').then((j) => {
      PING.busy = false;
      if (!j || !j.success) { PING.quiet++; return; }
      let moved = false;
      if (j.status && JSON.stringify(j.status) !== JSON.stringify(DATA.status)) { DATA.status = j.status; drawStatus(); drawFoot(); }
      if (JSON.stringify(j.backup) !== JSON.stringify(DATA.backup)) { DATA.backup = j.backup; moved = true; if ($('#sec-backup') && j.backup) softSection('backup'); else build(); }
      if (PING.sig !== null && j.sig !== PING.sig) { moved = true; pullChanges(); }
      PING.sig = j.sig; PING.quiet = moved ? 0 : PING.quiet + 1;
    }).catch(() => { PING.busy = false; }).then(() => pingNext());
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { PING.quiet = 0; pingNext(300); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bk-run]'); if (!b || b.disabled) return;
    b.disabled = true; b.textContent = 'Asking…';
    api('bk_run', { name: b.getAttribute('data-bk-run') }).then((j) => {
      if (j && j.success) { DATA.backup = j.backup; softSection('backup'); PING.fast = Date.now() + 180000; PING.quiet = 0; pingNext(1500); toast('Asked. The tool on your computer starts it within a minute.'); }
      else { b.disabled = false; b.textContent = 'Run now'; toast((j && j.error) || 'Could not ask for the backup. Try again.'); }
    });
  });

  /* ------------------------------------------------------------ go */
  LAYOUT = norm(H.layout || { main: [], side: [] }, P.smart !== false);
  $('#hh').setAttribute('data-density', P.density || 'cozy'); $('#hh').setAttribute('data-side', P.side_w || 'normal');
  if (Array.isArray(P.cols)) P.cols = {};
  greet(); shortcuts(); load(); pingNext(6000);
})();
