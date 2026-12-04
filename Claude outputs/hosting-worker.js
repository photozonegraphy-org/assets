/**
 * PhotoZone Hosting delivery Worker  (hosting.photozonegraphy.com and customers' own domains)
 * Built to cost little: file lookups are cached 5 minutes, files are cached at Cloudflare's edge (up to 100 MB each), the storage bucket is read only on a cache miss,
 * and visit counts leave in small signed batches (about 20 seconds after a visit, or every 100 visits) instead of one request per visit.
 * Bindings:  BUCKET = your R2 bucket · Variables: PZ_API = https://photozonegraphy.com/cloud · Secret: PZ_SECRET = the same value as CLOUD_WORKER_SHARED_SECRET
 */
const EVENTS = []; let waitingUntil = 0;
const CHUNK = 8 * 1048576;                       // largest piece sent to a video or audio player at once, so bandwidth is counted correctly
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function sign(secret, text) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text))); }
async function send(env) {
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
async function resolve(env, ctx, host, path) {
  const cache = caches.default, ck = new Request('https://resolve.invalid/' + host + '?p=' + encodeURIComponent(path)), hit = await cache.match(ck); if (hit) return hit.json();
  const ts = Math.floor(Date.now() / 1000), sig = await sign(env.PZ_SECRET, host + '|' + path + '|' + ts);
  let meta;
  try {
    const r = await fetch(env.PZ_API + '/host-resolve.php?host=' + encodeURIComponent(host) + '&path=' + encodeURIComponent(path) + '&ts=' + ts, { headers: { 'X-PZ-Sig': sig } });
    if (!r.ok) throw new Error('resolve ' + r.status);
    meta = await r.json();
  } catch (e) { console.log(String(e)); return { ok: false, error: true }; }          // a server problem is not "not found", and is not cached
  ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(meta), { headers: { 'Cache-Control': 'max-age=' + (meta.ok ? (meta.blocked ? 60 : 300) : 30) } })));
  return meta;
}
export default {
  async fetch(req, env, ctx) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const url = new URL(req.url), host = url.hostname.toLowerCase();
    let path; try { path = '/' + decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, ''); } catch (_) { return new Response('Bad address', { status: 400 }); }
    const dest = (req.headers.get('sec-fetch-dest') || '').toLowerCase(), full = url.searchParams.has('full'), dl = url.searchParams.has('dl'), thumb = url.searchParams.has('thumb');
    let range = req.headers.get('range') || '';
    let ref = ''; try { ref = new URL(req.headers.get('referer') || '').hostname.replace(/^www\./, '').toLowerCase(); } catch (_) {}
    const embed = (dest && dest !== 'document' && dest !== 'empty') || (ref && ref !== host), ua = req.headers.get('user-agent') || '', bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests|headless/i.test(ua);
    const cc = (req.headers.get('cf-ipcountry') || '--').toUpperCase().replace(/^(XX|T1)$/, '--'), uvh = [...(req.headers.get('cf-connecting-ip') || '') + ua].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 4096;
    const log = (m, kind, bytes, st, ft) => { EVENTS.push([m ? m.id : 0, m ? m.uid : 0, kind, embed ? 1 : 0, bytes, cc, ref, st, ft || '', uvh]); queue(env, ctx); };
    const meta = await resolve(env, ctx, host, path);
    if (meta.error) return new Response('Temporarily unavailable. Please try again.', { status: 503, headers: { 'Retry-After': '10', 'Cache-Control': 'no-store' } });
    if (!meta.ok) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=30' } });
    if (meta.blocked) { log(meta, 'fail', 0, 509, meta.type); return new Response('This file is temporarily unavailable: the monthly limit was reached.', { status: 509 }); }
    if (meta.domains && ref) { const ok = meta.domains.toLowerCase().split(',').some((d) => d.trim() && (ref === d.trim() || ref.endsWith('.' + d.trim()))); if (!ok) { log(meta, 'fail', 0, 403, meta.type); return new Response('Not available on this website.', { status: 403 }); } }
    let key = meta.key, size = meta.size, ctype = meta.mime || 'application/octet-stream', optimized = false;
    if (meta.opt_key && !dl && (!full || thumb)) {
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
  },
  async scheduled(_e, env, ctx) { ctx.waitUntil(send(env)); },
};