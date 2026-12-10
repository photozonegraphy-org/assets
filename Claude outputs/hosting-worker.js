/**
 * PhotoZone Hosting delivery Worker
 * hosting.photozonegraphy.com (files) · websites.photozonegraphy.com/<name>/ and <name>.photozonegraphy.com (websites) · customers' own domains
 * Built to cost little: file lookups are cached 5 minutes, files are cached at Cloudflare's edge (up to 100 MB each), the storage bucket is read only on a cache miss,
 * and visit counts leave in small signed batches (about 20 seconds after a visit, or every 100 visits) instead of one request per visit.
 * Bindings:  BUCKET = your R2 bucket · Variables: PZ_API = https://photozonegraphy.com/cloud · Secret: PZ_SECRET = the same value as CLOUD_WORKER_SHARED_SECRET
 */
const EVENTS = []; let waitingUntil = 0;
const SITES = new Map();                         // websites: only "how many requests, how many bytes" per site, nothing about visitors
function count(env, ctx, m, bytes) {
  let t = SITES.get(m.id); if (!t) SITES.set(m.id, (t = { uid: m.uid, n: 0, bytes: 0 }));
  t.n++; t.bytes += bytes;
  if (t.n >= 4000) ctx.waitUntil(send(env)); else queue(env, ctx);
}
const ROOT = 'photozonegraphy.com', FILES = 'hosting.' + ROOT, WEB = 'websites.' + ROOT;
// PhotoZone's own addresses: if a wildcard route sends them here, they go on to their normal server untouched.
const OWN = new Set(['www', 'cdn', 'img', 'opensource', 'transfer', 'cloud', 'api', 'mail', 'webmail', 'cpanel', 'ftp', 'whm', 'autodiscover', 'autoconfig', 'admin', 'status', 'help', 'blog', 'shop', 'app', 'dev', 'test']);
// Websites on a PhotoZone address run in an isolated box: they cannot read or set cookies for photozonegraphy.com or act as a signed-in visitor.
const SANDBOX = 'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-top-navigation-by-user-activation';
/* ---------- PhotoZone's shared addresses (everything under photozonegraphy.com). Customers' own domains are never restricted. ----------
 * Nobody may prove ownership of them to a search engine or other service, have them listed in search, or take over the address. */
const VERIFY_AGENT = /google-site-verification|site-?verification|yandexverification|bingsiteauth|pinterestbot.*verif|domain-?verification/i;
const VERIFY_FILE = /(^|\/)(\.well-known(\/|$)|(google[0-9a-z_-]{10,}|bingsiteauth\.xml|yandex_[0-9a-z]+|pinterest-[0-9a-z]+|baidu_verify_[0-9a-z_-]+|naver[0-9a-f]{10,}|ahrefs_[0-9a-f]+)(\.(html?|txt|xml))?$|(robots|ads|app-ads|humans)\.txt$|sitemap[^\/]*\.(xml|txt)(\.gz)?$|apple-app-site-association$|assetlinks\.json$)/i;
const VERIFY_META = /(google-site-verification|verify-v1|msvalidate\.01|yandex-verification|p:domain_verify|facebook-domain-verification|baidu-site-verification|naver-site-verification|ahrefs-site-verification|apple-itunes-app|google-adsense-account)/i;
const NOINDEX = 'noindex, nofollow, noarchive';
function lock(res) {
  const out = new Response(res.body, res);
  out.headers.set('X-Robots-Tag', NOINDEX); out.headers.delete('Service-Worker-Allowed');
  if (!out.body || !/text\/html|application\/xhtml/i.test(out.headers.get('Content-Type') || '') || typeof HTMLRewriter === 'undefined') return out;
  out.headers.delete('Content-Length');
  return new HTMLRewriter().on('meta', { element(el) { if (['name', 'property', 'http-equiv', 'itemprop'].some((a) => VERIFY_META.test(el.getAttribute(a) || ''))) el.remove(); } }).transform(out);
}
const CHUNK = 8 * 1048576;                       // largest piece sent to a video or audio player at once, so bandwidth is counted correctly
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function sign(secret, text) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text))); }
async function send(env) {
  for (const [id, t] of SITES) EVENTS.push([id, t.uid, 'sum', 0, t.bytes, '', '', 200, 'site', Math.min(t.n, 4000)]);
  SITES.clear();
  if (!EVENTS.length) return;
  const batch = EVENTS.splice(0, 500), body = JSON.stringify({ ts: Math.floor(Date.now() / 1000), events: batch });
  try {
    const r = await fetch(env.PZ_API + '/host-ingest.php', { method: 'POST', body, headers: { 'X-PZ-Sig': await sign(env.PZ_SECRET, body), 'Content-Type': 'application/json' } });
    if (!r.ok) throw new Error('ingest ' + r.status);
  } catch (e) { if (EVENTS.length < 2000) EVENTS.unshift(...batch); console.log(String(e)); }          // keep the counts and try again later
}
// A quiet site must not lose its last visits: wait a short while for more, then send, without waiting for another visitor.
function queue(env, ctx) {
  if (EVENTS.length >= 100) { ctx.waitUntil(send(env)); return; }
  if (Date.now() < waitingUntil) return;
  waitingUntil = Date.now() + 20000;
  ctx.waitUntil(new Promise((done) => setTimeout(done, 20000)).then(() => { waitingUntil = 0; return send(env); }));
}
async function resolve(env, ctx, host, path, slash) {
  const cache = caches.default, ck = new Request('https://resolve.invalid/' + host + '?s=' + (slash ? 1 : 0) + '&p=' + encodeURIComponent(path)), hit = await cache.match(ck); if (hit) return hit.json();
  const ts = Math.floor(Date.now() / 1000), sig = await sign(env.PZ_SECRET, host + '|' + path + '|' + ts);
  let meta;
  try {
    const r = await fetch(env.PZ_API + '/host-resolve.php?host=' + encodeURIComponent(host) + '&path=' + encodeURIComponent(path) + '&slash=' + (slash ? 1 : 0) + '&ts=' + ts, { headers: { 'X-PZ-Sig': sig } });
    if (!r.ok) throw new Error('resolve ' + r.status);
    meta = await r.json();
  } catch (e) { console.log(String(e)); return { ok: false, error: true }; }          // a server problem is not "not found", and is not cached
  ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(meta), { headers: { 'Cache-Control': 'max-age=' + (meta.ok ? (meta.blocked ? 60 : 300) : 30) } })));
  return meta;
}
/* The whole file list of a website, kept for a minute: after that one question, pages are found here without asking the server. */
async function manifest(env, ctx, host) {
  const cache = caches.default, ck = new Request('https://resolve.invalid/m/' + host), hit = await cache.match(ck); if (hit) return hit.json();
  const ts = Math.floor(Date.now() / 1000), sig = await sign(env.PZ_SECRET, host + '|/|' + ts);
  let m;
  try {
    const r = await fetch(env.PZ_API + '/host-resolve.php?host=' + encodeURIComponent(host) + '&path=%2F&manifest=1&v=2&ts=' + ts, { headers: { 'X-PZ-Sig': sig } });
    if (!r.ok) throw new Error('manifest ' + r.status);
    m = await r.json();
  } catch (e) { console.log(String(e)); return { ok: false, error: true }; }
  ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(m), { headers: { 'Cache-Control': 'max-age=' + (m.maintenance ? 10 : 8) } })));       // very short, so publishing and maintenance mode show within seconds
  return m;
}
// Same rules as pzc_site_resolve() on the server: index.html, clean addresses, 404.html.
function findPage(m, path, slash) {
  const has = (k) => Object.prototype.hasOwnProperty.call(m.files, k);
  const segs = path.toLowerCase().split('/').filter(Boolean);
  const make = (k, status) => ({ ok: true, site: true, path: k, status, id: m.id, uid: m.uid, blocked: m.blocked, key: m.files[k][0], size: m.files[k][1], mime: m.files[k][2], type: 'site' });
  if (!segs.includes('..') && !segs.includes('.')) {
    const p = segs.join('/');
    if (!segs.length || slash) { const k = (p ? p + '/' : '') + 'index.html'; if (has(k)) return make(k, 200); }
    else if (has(p)) return make(p, 200);
    else if (Object.keys(m.files).some((k) => k.startsWith(p + '/'))) return { ok: true, redirect: true };
    else if (!segs[segs.length - 1].includes('.') && has(p + '.html')) return make(p + '.html', 200);
  }
  return has('404.html') ? make('404.html', 404) : { ok: false };
}
// A website on the customer's own domain. It has that domain's own origin, so its scripts work normally and can never reach PhotoZone.
/* ---------- site rules set by the owner: maintenance, redirects, password-protected folders ---------- */
const WRONG = new Map();                          // wrong passwords per visitor, to slow down guessing (kept in memory only)
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
const page = (status, title, text, extra) => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>' + esc(title) + '</title><body style="font:16px/1.6 system-ui,sans-serif;max-width:32em;margin:15vh auto;padding:0 20px"><h1 style="font-size:20px">' + esc(title) + '</h1><p style="white-space:pre-wrap">' + esc(text) + '</p>', { status, headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' }, extra) });
// base is '' on the site's own address, or '/name' on websites.photozonegraphy.com. Targets were checked by the server.
function redirectFor(rules, sub, base, search) {
  const segs = sub.split('/').filter(Boolean), path = ('/' + segs.join('/')).toLowerCase();
  for (const r of rules) {
    let rest = null;
    if (r.from.endsWith('*')) {
      const stem = r.from.slice(0, -1).toLowerCase(), pre = stem.replace(/\/+$/, '');
      if (stem.endsWith('/') ? (path === pre || path.startsWith(pre + '/')) : path.startsWith(stem)) rest = stem.endsWith('/') ? segs.slice(pre.split('/').filter(Boolean).length).map(encodeURIComponent).join('/') : '';
    } else if (path === (r.from.toLowerCase().replace(/\/+$/, '') || '/')) rest = '';
    if (rest === null) continue;
    let to = r.to.endsWith('/*') ? r.to.slice(0, -1) + rest : r.to;
    if (to.startsWith('/')) to = base + '/' + to.replace(/^[\/\\]+/, '');          // never "//another-site"
    return new Response(null, { status: r.code === 301 ? 301 : 302, headers: { Location: to + (to.includes('?') ? '' : search), 'Cache-Control': 'public, max-age=60' } });
  }
  return null;
}
/** null when the visitor may see the file; otherwise the answer that asks for the password. */
async function askPassword(req, env, rules, file) {
  const need = rules.filter((r) => file.startsWith(r.path)).sort((a, b) => b.path.length - a.path.length)[0];
  if (!need) return null;
  const who = (req.headers.get('cf-connecting-ip') || '') + '|' + need.salt, now = Date.now();
  let w = WRONG.get(who); if (w && now - w.t > 300000) { WRONG.delete(who); w = null; }
  if (w && w.n >= 10) return page(429, 'Too many tries', 'Please wait a few minutes and try again.', { 'Retry-After': '300' });
  const m = /^Basic\s+([A-Za-z0-9+/=]{1,600})$/i.exec(req.headers.get('authorization') || '');
  if (m) {
    let pass = null; try { const t = new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))); pass = t.slice(t.indexOf(':') + 1); } catch (_) {}
    if (pass !== null && (await sign(env.PZ_SECRET, need.salt + ':' + pass)) === need.hash) return null;
    if (WRONG.size > 2000) WRONG.clear();
    WRONG.set(who, { n: (w ? w.n : 0) + 1, t: w ? w.t : now });
  }
  return page(401, 'Password needed', 'This part of the website is protected. Enter the password (any user name).', { 'WWW-Authenticate': 'Basic realm="Protected ' + need.salt + '", charset="UTF-8"' });
}
async function website(req, env, ctx, meta, { range, ours, preview, secret }) {
  const text = /^text\/|json|xml|javascript/.test(meta.mime), page = meta.mime === 'text/html';
  if (ours && page) range = '';                      // pages on shared addresses are always sent whole, so they can be checked
  let obj;
  try { obj = req.method === 'HEAD' ? await env.BUCKET.head(meta.key) : await env.BUCKET.get(meta.key, range ? { range: new Headers({ range }) } : undefined); }
  catch (e) { return new Response('Range not satisfiable', { status: 416 }); }
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers({ 'Content-Type': meta.mime + (text ? '; charset=utf-8' : ''), 'ETag': obj.httpEtag, 'Accept-Ranges': 'bytes', 'Cache-Control': page ? 'public, max-age=0, must-revalidate, no-transform' : 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  if (ours) { h.set('Content-Security-Policy', SANDBOX); h.set('Access-Control-Allow-Origin', '*'); }
  if (preview) { h.set('Cache-Control', 'no-store'); h.set('X-Robots-Tag', 'noindex, nofollow'); }
  if (secret) { h.set('Cache-Control', 'private, no-store'); h.set('X-Robots-Tag', 'noindex, nofollow'); }
  const tally = (bytes) => { if (!preview) count(env, ctx, meta, bytes); };
  if (meta.status === 200 && !preview && req.headers.get('if-none-match') === obj.httpEtag) { tally(0); return new Response(null, { status: 304, headers: h }); }
  let status = meta.status || 200, sent = obj.size;
  if (range && req.method === 'GET' && obj.range && status === 200) {
    const offset = obj.range.suffix !== undefined ? Math.max(0, obj.size - obj.range.suffix) : (obj.range.offset || 0);
    sent = Math.min(obj.range.length ?? obj.size - offset, obj.size - offset);
    h.set('Content-Range', 'bytes ' + offset + '-' + (offset + sent - 1) + '/' + obj.size); status = 206;
  }
  h.set('Content-Length', String(sent));
  if (req.method === 'GET') tally(sent);
  return new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
}
async function serve(req, env, ctx, url, host, label) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    let path; try { path = '/' + decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, ''); } catch (_) { return new Response('Bad address', { status: 400 }); }
    // Which website is meant? site = the name the server knows it by, sub = the page inside it.
    let site = '', sub = path, ours = false, preview = false;
    if (host === WEB) {
      let segs = path.split('/').filter(Boolean), used = 1;
      if (!segs.length) return Response.redirect('https://' + ROOT + '/cloud/#/hosting', 302);
      if (segs[0] === '__preview') { if (!/^[0-9]+\.[0-9]+\.[a-f0-9]{32}$/.test(segs[1] || '')) return new Response('Not found', { status: 404 }); site = 'preview.' + segs[1]; preview = true; used = 2; }
      else { if (!/^[a-z0-9-]{3,30}$/i.test(segs[0])) return new Response('Not found', { status: 404 }); site = segs[0].toLowerCase() + '.' + ROOT; }
      sub = '/' + segs.slice(used).join('/'); ours = true;
      if (segs.length === used && !url.pathname.endsWith('/')) return new Response(null, { status: 301, headers: { Location: url.pathname + '/' + url.search } });
    } else if (label && host !== FILES && label !== 'service') { site = host; ours = true; }
    else if (!label) site = host;                                             // a customer's own domain
    const dest = (req.headers.get('sec-fetch-dest') || '').toLowerCase(), full = url.searchParams.has('full'), dl = url.searchParams.has('dl'), thumb = url.searchParams.has('thumb');
    let range = req.headers.get('range') || '';
    let ref = ''; try { ref = new URL(req.headers.get('referer') || '').hostname.replace(/^www\./, '').toLowerCase(); } catch (_) {}
    const embed = (dest && dest !== 'document' && dest !== 'empty') || (ref && ref !== host), ua = req.headers.get('user-agent') || '', bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests|headless/i.test(ua);
    const cc = (req.headers.get('cf-ipcountry') || '--').toUpperCase().replace(/^(XX|T1)$/, '--'), uvh = [...(req.headers.get('cf-connecting-ip') || '') + ua].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 4096;
    const log = (m, kind, bytes, st, ft) => { EVENTS.push([m ? m.id : 0, m ? m.uid : 0, kind, embed ? 1 : 0, bytes, cc, ref, st, ft || '', uvh]); queue(env, ctx); };
    let meta = null, secret = false;
    if (site) {
      const m = await manifest(env, ctx, site);
      if (m.error || !m.ok) meta = m;
      else if (m.manifest === true) {
        if (m.maintenance) return page(503, 'Back soon', m.maintenance, { 'Retry-After': '3600' });
        if (m.redirects) { const r = redirectFor(m.redirects, sub, host === WEB ? '/' + site.split('.')[0] : '', url.search); if (r) return r; }
        meta = findPage(m, sub, url.pathname.endsWith('/'));
        if (m.protect && meta.ok && !meta.redirect) {
          const stop = await askPassword(req, env, m.protect, meta.path); if (stop) return stop;
          secret = m.protect.some((r) => meta.path.startsWith(r.path));
        }
      }
    }
    if (!meta) meta = await resolve(env, ctx, site || host, site ? sub : path, url.pathname.endsWith('/'));
    if (meta.error) return new Response('Temporarily unavailable. Please try again.', { status: 503, headers: { 'Retry-After': '10', 'Cache-Control': 'no-store' } });
    if (!meta.ok) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=30' } });
    if (meta.redirect) return new Response(null, { status: 301, headers: { Location: url.pathname + '/' + url.search, 'Cache-Control': 'public, max-age=300' } });
    if (meta.blocked) { if (!meta.site) log(meta, 'fail', 0, 509, meta.type); return new Response('This file is temporarily unavailable: the monthly limit was reached.', { status: 509 }); }
    if (meta.domains) {
      const all = meta.domains.toLowerCase().split(',').map((d) => d.trim()).filter(Boolean), strict = all.includes('!strict'), list = all.filter((d) => d[0] !== '!');
      if (list.length) {
        const ok = ref ? list.some((d) => ref === d || ref.endsWith('.' + d)) : !(strict && dest && dest !== 'document' && dest !== 'empty');          // no address + strict: refused when a page loads it
        if (!ok) { log(meta, 'fail', 0, 403, meta.type); return new Response('Not available on this website.', { status: 403 }); }
      }
    }
    if (label && /^text\/html/i.test(meta.mime || '')) range = '';
    if (meta.site && site) return website(req, env, ctx, meta, { range, ours, preview, secret });
    if (ours) return new Response('Not found', { status: 404 });
    let key = meta.key, size = meta.size, ctype = meta.mime || 'application/octet-stream', optimized = false;
    // ?w=800 on a picture: the smallest stored smaller copy (480 / 1024 / 1600) that is at least that wide; a bigger request gets the normal optimized copy.
    const wantW = +url.searchParams.get('w') || 0, vr = (wantW && meta.opt_key && meta.type === 'image' && !dl && !full && !thumb && Array.isArray(meta.variants)) ? meta.variants.find((x) => x[0] >= wantW) : null;
    if (vr) { key = vr[1]; size = vr[2]; ctype = 'image/webp'; optimized = true; }
    else if (meta.opt_key && !dl && (!full || thumb)) {
      if (!full && !thumb && (dest === 'document' || (!dest && (req.headers.get('accept') || '').includes('text/html')))) {                  // opened directly: small picture first, then the full one fades in
        log(meta, bot ? 'request' : 'view', meta.opt_bytes, 200, meta.type); const n = (meta.name || '').replace(/[<>&"]/g, '');
        const media = meta.type === 'video' ? '<video poster="?thumb=1" src="?full=1" controls playsinline preload="none"></video>' : '<img class="b" src="?thumb=1" alt=""><img class="f" src="?full=1" alt="' + n + '" onload="this.classList.add(\'on\');this.previousElementSibling.remove()">';
        return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + n + '</title><style>html,body{margin:0;height:100%;background:#0e1014}.s{position:fixed;inset:0;display:grid;place-items:center}.s img,.s video{max-width:100%;max-height:100%;object-fit:contain;grid-area:1/1}.f{opacity:0;transition:opacity .4s}.f.on{opacity:1}.b{filter:blur(8px)}</style><div class="s">' + media + '</div>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
      }
      if (thumb || dest !== 'video') { key = meta.opt_key; size = meta.opt_bytes; ctype = 'image/webp'; optimized = true; }
    }
    // The storage key is part of the cache name, so a replaced or newly optimised file is picked up as soon as the lookup refreshes.
    const ck = new Request(url.origin + '/__v/' + meta.id + '/' + encodeURIComponent(key) + (dl ? '/d/' + encodeURIComponent(meta.name || '') : ''));
    const cacheable = !range && size <= 100 * 1048576 && req.method === 'GET';
    let res = cacheable ? await caches.default.match(ck) : null;
    if (!res) {
      if (range && (dest === 'video' || dest === 'audio')) {                          // players ask for "from here to the end": give them one piece
        const m = /^bytes=(\d+)-$/.exec(range); if (m && +m[1] < size) range = 'bytes=' + m[1] + '-' + Math.min(size - 1, +m[1] + CHUNK - 1);
      }
      let obj;
      try { obj = req.method === 'HEAD' ? await env.BUCKET.head(key) : await env.BUCKET.get(key, range ? { range: new Headers({ range }) } : undefined); }
      catch (e) { if (range) return new Response('Range not satisfiable', { status: 416, headers: { 'Content-Range': 'bytes */' + size } }); throw e; }
      if (!obj) return new Response('Not found', { status: 404 });
      const h = new Headers({ 'Content-Type': ctype, 'Accept-Ranges': 'bytes', 'ETag': obj.httpEtag, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' });
      // Uploaded pages, SVG and the like run in a sandbox, so their scripts can never act as a signed-in PhotoZone user.
      if (!/^(image\/(?!svg)|video\/|audio\/|application\/pdf)/i.test(ctype)) h.set('Content-Security-Policy', 'sandbox allow-scripts allow-forms allow-popups allow-downloads');
      if (dl) h.set('Content-Disposition', 'attachment; filename="' + (meta.name || 'file').replace(/[^\w.\- ]+/g, '_') + '"');
      let status = 200, length = obj.size;
      if (range && req.method === 'GET' && obj.range) {
        const offset = obj.range.suffix !== undefined ? Math.max(0, obj.size - obj.range.suffix) : (obj.range.offset || 0);
        length = obj.range.suffix !== undefined ? obj.size - offset : Math.min(obj.range.length ?? obj.size - offset, obj.size - offset);
        h.set('Content-Range', 'bytes ' + offset + '-' + (offset + length - 1) + '/' + obj.size); status = 206;
      }
      h.set('Content-Length', String(length));
      res = new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
      if (cacheable) ctx.waitUntil(caches.default.put(ck, res.clone()));
    }
    // The browser keeps its copy for an hour, then checks again.
    const out = new Headers(res.headers); out.set('Cache-Control', 'public, max-age=3600');
    const same = req.headers.get('if-none-match') && req.headers.get('if-none-match') === out.get('ETag') && res.status === 200;
    if (same) { log(meta, 'request', 0, 304, meta.type); return new Response(null, { status: 304, headers: out }); }
    const first = !range || /^bytes=0-/.test(range);
    const sent = res.status === 206 ? Number(out.get('Content-Length')) || 0 : (Number(out.get('Content-Length')) || size);      // what this answer really carries
    if (req.method === 'GET') log(meta, !bot && first && !thumb && !(full && dest === 'image') ? (dl ? 'download' : 'view') : 'request', sent, res.status, meta.type);
    return new Response(res.body, { status: res.status, headers: out });
}
/* Called by the server right after a website goes live: forgets the cached file list at once (signed, so nobody else can call it). */
async function purge(req, env) {
  const body = await req.text();
  try {
    const j = JSON.parse(body), ok = (await sign(env.PZ_SECRET, body)) === (req.headers.get('X-PZ-Sig') || '') && Math.abs(Date.now() / 1000 - (+j.ts || 0)) < 120;
    if (!ok) return new Response('Forbidden', { status: 403 });
    const hosts = (Array.isArray(j.hosts) ? j.hosts : []).slice(0, 20).filter((x) => typeof x === 'string' && x.length < 200);
    for (const x of hosts) await caches.default.delete(new Request('https://resolve.invalid/m/' + x.toLowerCase()));
    return new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch (_) { return new Response('Bad request', { status: 400 }); }
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (req.method === 'POST' && url.pathname === '/__pz_purge') return purge(req, env);
    const label = host.endsWith('.' + ROOT) ? host.slice(0, -ROOT.length - 1) : '';
    if (host === ROOT || OWN.has(label.split('.').pop())) return fetch(req);
    if (!label) return serve(req, env, ctx, url, host, label);                       // the customer's own domain: no restrictions
    const refuse = (status, text) => lock(new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }));
    if (VERIFY_AGENT.test(req.headers.get('user-agent') || '')) return refuse(403, 'Ownership of this address cannot be verified.');
    if (req.headers.get('service-worker')) return refuse(403, 'Not allowed.');
    let path; try { path = decodeURIComponent(url.pathname).replace(/\\/g, '/').replace(/\/+$/, ''); } catch (_) { return refuse(400, 'Bad address'); }
    // Our own robots.txt: crawling stays allowed so that search engines see "noindex" and drop the pages.
    if (path === '/robots.txt') return refuse(200, 'User-agent: *\nAllow: /\n');
    if (VERIFY_FILE.test(path)) return refuse(404, 'Not found');
    return lock(await serve(req, env, ctx, url, host, label));
  },
  async scheduled(_e, env, ctx) { ctx.waitUntil(send(env)); },
};