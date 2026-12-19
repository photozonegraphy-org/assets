#!/usr/bin/env node
/* PhotoZone Sync: backs up folders to PhotoZone Cloud, restores them, or keeps both in step. No packages needed, Node 18 or newer.
 *   photozone-sync login                      save your API token (needs files:read, files:write, files:upload)
 *   photozone-sync add NAME --local DIR --cloud "Backups/Photos" --mode backup|restore|sync [--at 02:00] [--prune]
 *     more options: --exclude "*.tmp,Cache/" --include "*.cr3,*.jpg" --max-mb 500 --limit-mbps 20 --threads 3  (a .pzignore file in the folder works too)
 *   photozone-sync run [NAME|--all] [--dry-run]
 *   photozone-sync schedule NAME --at 02:00   run it every day at that time (Windows task or cron)
 *   photozone-sync link NAME --local DIR      use a job made on the website (Settings, PhotoZone Cloud); the website sets Cloud folder, mode, filters and time
 *   photozone-sync watch                      stay open: runs website jobs at their time and when you press Run now on the website
 *   add/link ... --encrypt [--keyfile FILE]   end-to-end encryption: files are locked on this computer (AES-256-GCM) before they leave it. Passphrase: PZ_PASSPHRASE or the first line of the key file. Lose it and nobody can open the backup, not even us. Backup and restore only.
 *   photozone-sync decrypt FILE.pze OUT       open one encrypted file by hand
 *   photozone-sync service install|remove|status   start watching by itself when you sign in, restart if it stops, and catch up on missed runs after the computer was off or asleep
 *   photozone-sync list | remove NAME | logs [-n 50] | status
 * Safe by design: nothing is ever deleted. "Prune" only moves files to the Cloud trash, or to a .photozone-trash folder next to your files.
 * Every action is written to a log file in the config folder and one summary line is sent to your Backups page in Settings. */
'use strict';
const fs = require('fs'), fsp = fs.promises, os = require('os'), path = require('path'), cp = require('child_process');
const VERSION = '1.8.0';
const crypto = require('crypto');
const API = process.env.PZ_API || 'https://photozonegraphy.com/cloud/api/v1.php';
if (!/^https:\/\//i.test(API) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(API)) { console.error('PZ_API must start with https:// (your token is never sent over plain http).'); process.exit(1); }
const HOME = process.env.PZ_HOME || path.join(os.homedir(), '.photozone-sync');
try { fs.mkdirSync(HOME, { recursive: true, mode: 0o700 }); if (process.platform !== 'win32') fs.chmodSync(HOME, 0o700); } catch (_) { /* made later; the token file itself is 0600 */ }
const CFG = path.join(HOME, 'config.json'), LOGS = path.join(HOME, 'logs'), STATE = path.join(HOME, 'state'), LOCK = path.join(HOME, 'run.lock'), WLOCK = path.join(HOME, 'watch.lock'), BEAT = path.join(HOME, 'watch.beat');
const TOKEN_RE = /^[0-9]{5}-pzg-[A-Za-z0-9]{54}$/;
const IGNORE = [/^\.DS_Store$/, /^Thumbs\.db$/i, /^desktop\.ini$/i, /^~\$/, /\.(tmp|part|pzpart|crdownload)$/i, /^\.photozone-trash$/, /^\.git$/, /^node_modules$/, /^\$RECYCLE\.BIN$/i, /^System Volume Information$/i];
const WIN_BAD = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/* ---------- small helpers ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return d; } };
const writeJson = (f, v, mode) => { ensureDir(path.dirname(f)); const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(v, null, 1), { mode: mode || 0o644 }); fs.renameSync(t, f); };
const human = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b >= 1024 ? Math.round(b / 1024) + ' KB' : b + ' B';
const day = () => new Date().toISOString().slice(0, 10);
let jobName = '';
function log(level, action, extra) {
  const line = JSON.stringify(Object.assign({ t: new Date().toISOString(), level, job: jobName, action }, extra || {}));
  try { ensureDir(LOGS); fs.appendFileSync(path.join(LOGS, 'sync-' + day() + '.log'), line + '\n'); } catch (_) { /* a full disk must not stop a backup */ }
  if (level !== 'debug' && !process.env.PZ_QUIET) console.log((level === 'error' ? 'ERROR ' : '') + action + (extra && extra.path ? ' ' + extra.path : '') + (extra && extra.error ? ' (' + extra.error + ')' : ''));
}
function pruneLogs() { try { for (const f of fs.readdirSync(LOGS)) { const m = /^sync-(\d{4}-\d{2}-\d{2})\.log$/.exec(f); if (m && Date.now() - Date.parse(m[1]) > 60 * 864e5) fs.unlinkSync(path.join(LOGS, f)); } } catch (_) { /* nothing to prune */ } }
function cfg() { return readJson(CFG, { token: '', jobs: {} }); }
function saveCfg(c) { writeJson(CFG, c, 0o600); try { fs.chmodSync(CFG, 0o600); } catch (_) { /* Windows */ } }
function token() { const t = process.env.PZ_TOKEN || cfg().token; if (!TOKEN_RE.test(t || '')) die('No valid token. Run: photozone-sync login'); return t; }
function die(m) { console.error(m); process.exit(1); }
function arg(args, name, d) { const i = args.indexOf('--' + name); return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; }
const has = (args, name) => args.includes('--' + name);

/* ---------- Cloud API ---------- */
let waitUntil = 0;
async function api(r, body, query) {
  for (let attempt = 0; ; attempt++) {
    if (waitUntil > Date.now()) await sleep(waitUntil - Date.now());
    let res, text;
    try {
      const url = API + '?r=' + encodeURIComponent(r) + (query ? '&' + new URLSearchParams(query) : '');
      res = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json', 'User-Agent': 'photozone-sync/' + VERSION }, body: body ? JSON.stringify(Object.assign({ r }, body)) : undefined });
      text = await res.text();
    } catch (e) { if (attempt < 4) { await sleep(1500 * (attempt + 1)); continue; } throw new Error('Network error: ' + e.message); }
    if (res.status === 429) { waitUntil = Date.now() + Math.min(300000, 20000 * (attempt + 1)); if (attempt < 6) { log('warn', 'Server asked us to slow down'); continue; } }
    if (res.status >= 500 && attempt < 3) { await sleep(2000 * (attempt + 1)); continue; }
    let j; try { j = JSON.parse(text); } catch (_) { throw new Error('Unexpected answer from the server (' + res.status + ')'); }
    if (!res.ok || j.success === false) { const e = new Error(j.error || j.message || 'Request failed (' + res.status + ')'); e.status = res.status; throw e; }
    return j.data !== undefined ? j.data : j;
  }
}
/* live progress for the website (Settings, Backup and Sync): one small update about every 2 seconds. It never slows a run and a failed update is ignored. The answer says whether you pressed Stop there. */
const PG = { on: false, last: 0, busy: false, stop: false, name: '', s: {}, sb: 0, st: 0 };
function progBegin(name) { Object.assign(PG, { on: true, last: 0, busy: false, stop: false, name, sb: 0, st: Date.now(), s: { phase: 'scanning', file: '', files_total: 0, files_done: 0, bytes_total: 0, bytes_done: 0, skipped: 0, failed: 0, speed: 0, note: '' } }); progSend(true, true); }
function prog(patch, force) { if (!PG.on) return; Object.assign(PG.s, patch); progSend(force, false); }
function progEnd(phase, note) { if (!PG.on) return Promise.resolve();   PG.s.phase = phase; PG.s.note = String(note || '').slice(0, 190); PG.s.file = ''; PG.s.speed = 0; return progFinal().finally(() => { PG.on = false; }); }
async function progFinal() { for (let i = 0; i < 20 && PG.busy; i++) await sleep(500); PG.busy = false; return progSend(true, false); }   // the last update must not be dropped
async function progSend(force, begin) {
  const now = Date.now(); if (!force && (PG.busy || now - PG.last < 2000)) return; if (PG.busy) { await sleep(500); if (PG.busy) return; }
  PG.busy = true; PG.last = now;
  try {
    const dt = (now - PG.st) / 1000; if (dt >= 1) { const inst = Math.max(0, (PG.s.bytes_done - PG.sb) / dt); PG.s.speed = Math.round(PG.s.speed ? PG.s.speed * 0.6 + inst * 0.4 : inst); PG.sb = PG.s.bytes_done; PG.st = now; }
    const res = await fetch(API + '?r=sync_progress', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json', 'User-Agent': 'photozone-sync/' + VERSION }, body: JSON.stringify(Object.assign({ r: 'sync_progress', job: PG.name, begin: !!begin }, PG.s)), signal: AbortSignal.timeout(8000) });
    const j = await res.json().catch(() => null); const d = j && (j.data !== undefined ? j.data : j); if (d && d.stop) PG.stop = true;
  } catch (_) { /* progress is only for the display */ } finally { PG.busy = false; }
}
const RETRY_MS = Number(process.env.PZ_RETRY_MS) || 2000;
async function putBytes(url, contentType, buf) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: buf });
      if (res.ok) return res.headers.get('etag') || '';
      if (res.status < 500 && res.status !== 429) throw Object.assign(new Error('Storage refused the upload (' + res.status + ')'), { fatal: true });
    } catch (e) { if (e.fatal || attempt >= 7) throw e; }
    if (attempt >= 7) throw new Error('Upload failed after retries');
    await sleep(Math.min(60000, RETRY_MS * 2 ** attempt));      // 2s, 4s, 8s ... up to a minute: a short network drop does not fail the file
  }
}

/* ---------- filters: --exclude, --include, .pzignore (one pattern per line, # comments; * and ** and ?; a pattern without / matches the name anywhere) ---------- */
function globRe(p) {
  p = p.trim().replace(/\\/g, '/'); const dirOnly = p.endsWith('/'); p = p.replace(/\/+$/, '');
  const anchored = p.startsWith('/'); p = p.replace(/^\/+/, '');
  let re = p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '(?:.*/)?').replace(/\u0001/g, '.*');
  re = (anchored || p.includes('/') ? '^' : '^(?:.*/)?') + re + (dirOnly ? '/.*$' : '(?:/.*)?$');
  try { return new RegExp(re, 'i'); } catch (_) { return null; }
}
function filters(job, root) {
  const ex = [].concat(job.exclude || []), inc = [].concat(job.include || []);
  try { fs.readFileSync(path.join(root, '.pzignore'), 'utf8').split(/\r?\n/).forEach((l) => { if (l.trim() && !l.trim().startsWith('#')) ex.push(l.trim()); }); } catch (_) { /* no file */ }
  const exR = ex.map(globRe).filter(Boolean), inR = inc.map(globRe).filter(Boolean), maxB = (Number(job.maxMb) || 0) * 1048576;
  const hid = !!job.skipHidden, settleMs = (Number(job.settleMin) || 0) * 60000;
  return { fresh: (mt) => settleMs > 0 && Date.now() - mt < settleMs, skip: (rel) => (hid && rel.split('/').some((x) => x.length > 1 && x[0] === '.')) || exR.some((r) => r.test(rel)), want: (rel) => !inR.length || inR.some((r) => r.test(rel)), tooBig: (size) => maxB > 0 && size > maxB };
}
let limitMbps = 0;
async function throttle(bytes, t0) { if (!limitMbps) return; const need = bytes * 8 / (limitMbps * 1e6) * 1000 - (Date.now() - t0); if (need > 5) await sleep(need); }

/* ---------- local files ---------- */
function safeRel(rel) {          // a path from the Cloud must stay inside the folder, on every system
  const parts = rel.split('/').filter(Boolean);
  if (!parts.length) return null;
  for (const p of parts) if (p === '.' || p === '..' || /[\x00-\x1F<>:"|?*\\]/.test(p) || WIN_BAD.test(p) || /[. ]$/.test(p)) return null;
  return parts.join('/');
}
const walkStats = { filtered: 0, ignored: 0, empty: 0 };
async function walk(root, flt) {
  const out = new Map(), stack = ['']; walkStats.filtered = walkStats.ignored = walkStats.empty = walkStats.fresh = 0;
  while (stack.length) {
    const rel = stack.pop(); let ents;
    try { ents = await fsp.readdir(path.join(root, rel), { withFileTypes: true }); } catch (e) { log('warn', 'Cannot read folder', { path: rel, error: e.code }); continue; }
    for (const e of ents) {
      if (IGNORE.some((re) => re.test(e.name))) { walkStats.ignored++; continue; }
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isSymbolicLink()) continue;
      if (flt && flt.skip(r + (e.isDirectory() ? '/' : ''))) { walkStats.filtered++; continue; }
      if (e.isDirectory()) stack.push(r);
      else if (e.isFile()) { if (flt && !flt.want(r)) { walkStats.filtered++; continue; } try { const st = await fsp.stat(path.join(root, r)); if (st.size === 0) walkStats.empty++; if (st.size > 0) { if (flt && flt.tooBig(st.size)) { log('warn', 'Skipped, bigger than the limit', { path: r }); continue; } if (flt && flt.fresh(st.mtimeMs)) { walkStats.fresh = (walkStats.fresh || 0) + 1; continue; } out.set(r.normalize('NFC'), { size: st.size, mtime: Math.floor(st.mtimeMs), src: r.normalize('NFC') !== r ? r : undefined }); } } catch (_) { /* vanished */ } }
    }
  }
  return out;
}
async function pool(items, n, fn) { let i = 0; const run = async () => { while (i < items.length) { const it = items[i++]; await fn(it); } }; await Promise.all(Array.from({ length: Math.max(1, n) }, run)); }

/* ---------- one job ---------- */
async function runJob(name, job, opts) {
  jobName = name; const t0 = Date.now();
  const S = { up: 0, down: 0, skip: 0, fail: 0, bytesUp: 0, bytesDown: 0, firstError: '' };
  if (!opts.dry && !opts.quick) progBegin(name);
  const fail = (rel, e) => { if (e.message === 'Stopped by you') return; S.fail++; prog({ failed: S.fail }); if (!S.firstError) S.firstError = rel + ': ' + e.message; log('error', 'Failed', { path: rel, error: e.message }); };
  const local = path.resolve(job.local);
  if (!fs.existsSync(local) || !fs.statSync(local).isDirectory()) throw new Error('Local folder not found: ' + local);
  if (job.encrypt && job.mode === 'sync') throw new Error('Encrypted jobs support backup or restore, not two-way sync');
  const M = job.encrypt ? master(job) : null;
  const mode = job.mode, push = mode === 'backup' || mode === 'sync', pull = mode === 'restore' || mode === 'sync';
  log('info', 'Started ' + mode + (opts.dry ? ' (dry run)' : ''), { local, cloud: job.cloud });
  const stFile = path.join(STATE, name.replace(/[^a-z0-9_-]/gi, '_') + '.json');
  const state = readJson(stFile, { files: {} });
  limitMbps = Number(job.limitMbps) || 0;
  let here = await walk(local, filters(job, local));
  if (M) here = new Map([...here].map(([r, v]) => [r + '.pze', { size: encSize(v.size), mtime: v.mtime, plain: v.size, src: v.src || r }]));
  /* frequent jobs: if nothing on this computer changed since the last run, stop here without asking the server anything */
  if (opts.quick && !opts.dry && !job.prune && mode === 'backup' && [...here].every(([r, v]) => { const st = state.files[r]; return st && st.size === v.size && st.mtime === v.mtime && st.cloudId; })) { S.quiet = true; return S; }
  if (!opts.dry && opts.quick) progBegin(name);
  prog({ phase: 'comparing', note: here.size + ' files on this computer' }, true);
  const rootId = await api('ensure_path', { path: job.cloud }).then((d) => d.id);
  const cloud = new Map(); let cursor = 0;
  for (;;) { const d = await api('tree', null, { folder: rootId, cursor }); d.files.forEach((f) => cloud.set(f.path.normalize('NFC'), f)); cursor = d.next; if (d.done) break; }
  log('info', 'Found ' + here.size + ' local and ' + cloud.size + ' Cloud files' + (walkStats.filtered || walkStats.ignored || walkStats.empty ? ' (left out: ' + walkStats.filtered + ' by your skip/only filters, ' + walkStats.ignored + ' system or temporary files, ' + walkStats.empty + ' empty files)' : ''), { skip: (job.exclude || []).join(','), only: (job.include || []).join(','), maxMb: job.maxMb || 0 });
  const toUp = [], toDown = [], conflicts = [];
  for (const [rel, l] of here) {
    const c = cloud.get(rel), s = state.files[rel];
    const localSame = s && s.size === l.size && s.mtime === l.mtime;
    if (!push) continue;
    if (!c) toUp.push([rel, l, null]);
    else if (localSame) { if (!s.cloudId || s.cloudId !== c.id) state.files[rel] = Object.assign({}, s, { cloudId: c.id, cloudSize: c.size }); S.skip++; }
    else if (!s && c.size === l.size) { state.files[rel] = { size: l.size, mtime: l.mtime, cloudId: c.id, cloudSize: c.size }; S.skip++; }
    else { const cloudChanged = s && (s.cloudId !== c.id || s.cloudSize !== c.size); if (cloudChanged && pull) conflicts.push(rel); toUp.push([rel, l, c]); }
  }
  if (pull) for (const [rel, c] of cloud) {
    const l = here.get(rel), s = state.files[rel];
    if (!safeRel(rel)) { log('warn', 'Skipped unsafe name', { path: rel }); S.skip++; continue; }
    if (!l) { if (mode === 'sync' && s) { S.skip++; continue; } toDown.push([rel, c, false]); }
    else if (push) { if (conflicts.includes(rel)) toDown.push([rel, c, true]); }
    else { const same = l.size === c.size; if (same) { S.skip++; state.files[rel] = { size: l.size, mtime: l.mtime, cloudId: c.id, cloudSize: c.size }; } else if (s && s.size === l.size && s.mtime === l.mtime) toDown.push([rel, c, false, true]); else toDown.push([rel, c, true]); }
  }
  /* Windows and Mac treat "Photo.JPG" and "photo.jpg" as one file, the Cloud does not: a name that would land on another file only differing in capitals is saved as a "Cloud copy" instead of overwriting it */
  if (pull && (process.platform === 'win32' || process.platform === 'darwin')) {
    const low = new Map([...here.keys()].map((k) => [k.toLowerCase(), k])), seen = new Set();
    for (const t of toDown) { const k = t[0].toLowerCase(); if (!t[2] && ((low.has(k) && low.get(k) !== t[0]) || seen.has(k))) { t[2] = true; log('warn', 'Same name apart from capitals, saved as a Cloud copy', { path: t[0] }); } seen.add(k); }
  }
  const cap = Number(job.maxFiles) || 0;
  if (cap > 0 && toUp.length + toDown.length > cap) { toUp.length = Math.min(toUp.length, cap); toDown.length = Math.min(toDown.length, cap - toUp.length); S.warn = 'Limited to ' + cap + ' files in this run. The rest follows in the next run.'; log('info', S.warn); }
  log('info', 'Plan: ' + toUp.length + ' to upload, ' + toDown.length + ' to download, ' + S.skip + ' unchanged');
  /* the check before anything moves: the Cloud says whether the space, the biggest file and the size limits fit; this computer says whether its own drive has room */
  {
    const upBytes = toUp.reduce((n, [, l]) => n + l.size, 0), largest = toUp.reduce((n, [, l]) => Math.max(n, l.size), 0), downBytes = toDown.reduce((n, [, c]) => n + c.size, 0);
    const pre = []; let info = null;
    if (toUp.length) { try { info = await api('sync_preflight', { files: toUp.length, up_bytes: upBytes, largest }); if (!info.ok) pre.push(...info.problems); } catch (e) { log('warn', 'Could not run the space check, going on', { error: e.message }); } }
    const freeOf = (dir) => { try { const sf = fs.statfsSync(dir); return Number(sf.bavail) * Number(sf.bsize); } catch (_) { return null; } };
    if (toDown.length) { const f = freeOf(local); if (f != null && downBytes + 536870912 > f) pre.push('This computer has ' + human(f) + ' free where the folder is, but ' + human(downBytes) + ' must be downloaded (and 512 MB is kept free).'); }
    if (M && largest) { const f = freeOf(os.tmpdir()); if (f != null && largest + 536870912 > f) pre.push('Not enough free space in the temporary folder (' + human(f) + ') to lock the biggest file (' + human(largest) + ') before upload.'); }
    log('info', 'Space check: ' + human(upBytes) + ' to upload, ' + human(downBytes) + ' to download' + (info ? ', ' + human(info.free) + ' free in the Cloud' : ''));
    if (pre.length) { const msg = pre.join(' '); log('error', 'Stopped before transferring anything', { reason: msg }); S.fail++; S.firstError = 'Stopped before transferring: ' + msg; if (opts.dry) console.log('  ! ' + msg); toUp.length = 0; toDown.length = 0; }
  }
  prog({ phase: toUp.length ? 'uploading' : 'downloading', files_total: toUp.length + toDown.length, files_done: 0, bytes_total: toUp.reduce((n, [, l]) => n + l.size, 0) + toDown.reduce((n, [, c]) => n + c.size, 0), skipped: S.skip, note: '' }, true);
  if (opts.dry) { toUp.forEach(([r]) => console.log('  upload   ' + r)); toDown.forEach(([r]) => console.log('  download ' + r)); return S; }
  const conc = Math.min(4, Math.max(1, Number(job.threads) || Number(job.concurrency) || 2)), made = new Map();
  let lastSave = Date.now(); const save = () => { writeJson(stFile, state); lastSave = Date.now(); };
  /* uploads */
  await pool(toUp, conc, async ([rel, l, old]) => {
    if (PG.stop) return; prog({ file: rel });
    try {
      const dir = path.posix.dirname(rel); let full = path.join(local, l.src || rel), tmpEnc = '';
      let folderId = rootId;
      if (dir !== '.') { if (!made.has(dir)) made.set(dir, api('ensure_path', { path: job.cloud + '/' + dir }).then((d) => d.id)); folderId = await made.get(dir); }
      const name = path.posix.basename(rel);
      const st0 = await fsp.stat(full); if (st0.size !== (l.plain || l.size) || Math.floor(st0.mtimeMs) !== l.mtime) { S.skip++; log('warn', 'Changed while reading, next run', { path: rel }); return; }
      if (M) { tmpEnc = await encryptToTmp(full, M); full = tmpEnc; }
      try {
      /* an upload that stopped half way (network drop, computer asleep) continues with the parts that are still missing, for up to 11 hours */
      state.pending = state.pending || {}; let start = null, parts = [], keepOpen = false;
      const pend = !M && state.pending[rel];
      if (pend && pend.size === l.size && pend.mtime === l.mtime && Date.now() - pend.t < 11 * 3600000) {
        try { const r = await api('upload_resume', { file_id: pend.file_id }); start = { file_id: r.file_id, mode: 'multipart', part_size: r.part_size, total_parts: r.total_parts, content_type: pend.ct }; parts = pend.parts.slice(); log('info', 'Continuing an upload that stopped', { path: rel, partsDone: parts.length, of: r.total_parts }); } catch (_) { delete state.pending[rel]; }
      } else if (pend) delete state.pending[rel];
      if (!start) start = await api('upload_start', { name, size: l.size, folder: folderId });
      try {
        if (start.mode === 'multipart') {
          if (!M) state.pending[rel] = { file_id: start.file_id, size: l.size, mtime: l.mtime, t: Date.now(), ct: start.content_type, parts }; keepOpen = !M;
          const fh = await fsp.open(full, 'r'); const donePart = new Set(parts.map((x) => x.part_number));
          try {
            for (let n = 1; n <= start.total_parts; n += 8) {
              const nums = []; for (let k = n; k < n + 8 && k <= start.total_parts; k++) if (!donePart.has(k)) nums.push(k);
              if (!nums.length) continue;
              const urls = (await api('upload_parts', { file_id: start.file_id, parts: nums })).urls;
              for (const k of nums) {
                const buf = Buffer.alloc(Math.min(start.part_size, l.size - (k - 1) * start.part_size)); await fh.read(buf, 0, buf.length, (k - 1) * start.part_size);
                const tp = Date.now(); parts.push({ part_number: k, etag: (await putBytes(urls[String(k)], start.content_type, buf)).replace(/"/g, '') }); prog({ bytes_done: PG.s.bytes_done + buf.length }); await throttle(buf.length, tp);
                if (PG.stop) throw new Error('Stopped by you');
                if (keepOpen) { state.pending[rel].parts = parts; save(); }
              }
            }
          } finally { await fh.close(); }
          parts.sort((x, y) => x.part_number - y.part_number);
          await api('upload_complete', { file_id: start.file_id, parts });
        } else { const tp = Date.now(), data = await fsp.readFile(full); await putBytes(start.upload_url, start.content_type, data); prog({ bytes_done: PG.s.bytes_done + data.length }); await throttle(data.length, tp); }
        const done = await api('upload_finish', { file_id: start.file_id });
        if (done.size && done.size !== l.size) throw new Error('Size on the Cloud differs');
        if (old) await api('trash', { ids: [old.id] }).catch(() => { /* the old copy stays; harmless */ });
        delete state.pending[rel];
        state.files[rel] = { size: l.size, mtime: l.mtime, cloudId: start.file_id, cloudSize: l.size };
        S.up++; S.bytesUp += l.size; prog({ files_done: PG.s.files_done + 1 }); log('info', 'Uploaded', { path: rel, bytes: l.size });
      } catch (e) { if (keepOpen && e.status !== 404 && !/refused|Incomplete|Invalid/i.test(e.message)) { save(); log('warn', 'Upload stopped, it continues at the next run', { path: rel, partsDone: parts.length }); } else { delete state.pending[rel]; await api('upload_abort', { file_id: start.file_id }).catch(() => {}); } throw e; }
      } finally { if (tmpEnc) await fsp.unlink(tmpEnc).catch(() => {}); }
    } catch (e) { fail(rel, e); if (e.status === 429 && /refused/i.test(e.message)) throw e; }
    if (Date.now() - lastSave > 30000) save();
  }).catch((e) => { log('error', 'Stopped early', { error: e.message }); S.firstError = S.firstError || e.message; });
  /* downloads, 50 links at a time */
  if (toDown.length) prog({ phase: 'downloading' }, true);
  for (let i = 0; i < toDown.length && !PG.stop; i += 25) {
    const batch = toDown.slice(i, i + 25); let links = [];
    try { links = (await api('download', { ids: batch.map((b) => b[1].id) })).files; } catch (e) { batch.forEach((b) => fail(b[0], e)); continue; }
    const byId = new Map(links.map((x) => [x.id, x.url]));
    await pool(batch, conc, async ([rel, c, conflict]) => {
      if (PG.stop) return; prog({ file: rel });
      try {
        const safe0 = safeRel(rel); if (!safe0) throw new Error('unsafe path'); if (M && !/\.pze$/.test(safe0)) { S.skip++; return; }
        const safe = M ? safe0.replace(/\.pze$/, '') : safe0;
        let target = path.join(local, safe);
        if (conflict) { const ext = path.extname(target); target = target.slice(0, target.length - ext.length) + ' (Cloud copy ' + day() + ')' + ext; }
        if (!path.resolve(target).startsWith(local + path.sep)) throw new Error('path escapes the folder');
        const url = byId.get(c.id); if (!url) throw new Error('no download link');
        ensureDir(path.dirname(target)); const tmp = target + '.pzpart';
        const res = await fetch(url); if (!res.ok) throw new Error('Download refused (' + res.status + ')');
        if (M) { const buf = Buffer.from(await res.arrayBuffer()); if (buf.length !== c.size) throw new Error('Downloaded size differs'); await fsp.writeFile(tmp, decryptBuf(buf, M)); }
        else {   // straight to disk, so a very big file never has to fit in memory
          try { await require('stream/promises').pipeline(require('stream').Readable.fromWeb(res.body), fs.createWriteStream(tmp)); if ((await fsp.stat(tmp)).size !== c.size) throw new Error('Downloaded size differs'); } catch (e) { await fsp.unlink(tmp).catch(() => {}); throw e; }
        }
        await fsp.rename(tmp, target);
        if (c.mtime) { const t = new Date(c.mtime * 1000); await fsp.utimes(target, t, t).catch(() => {}); }
        if (!conflict) { const st = await fsp.stat(target); state.files[rel] = { size: M ? encSize(st.size) : st.size, mtime: Math.floor(st.mtimeMs), cloudId: c.id, cloudSize: c.size }; }
        S.down++; S.bytesDown += c.size; prog({ files_done: PG.s.files_done + 1, bytes_done: PG.s.bytes_done + c.size }); log('info', conflict ? 'Downloaded as Cloud copy' : 'Downloaded', { path: rel, bytes: c.size });
      } catch (e) { fail(rel, e); }
    });
  }
  /* prune: only ever moves things to a trash */
  const guardOk = (n, total) => { const g = job.guardPct == null ? 25 : Number(job.guardPct); if (S.fail) { S.warn = 'Nothing was moved to the trash because some files failed.'; } else if (n && (!total || (g > 0 && n * 100 / total > g))) { S.warn = 'Nothing was moved to the trash: ' + n + ' of ' + total + ' files would go, which is more than the safety limit' + (g > 0 ? ' of ' + g + '%' : '') + '. Check that the right folder (and drive) is connected.'; } else return true; log('warn', S.warn); return false; };
  if (job.prune && !PG.stop) {
    prog({ phase: 'cleaning', file: '' }, true);
    if (push) { const gone = [...cloud].filter(([r]) => !here.has(r)).map(([, c]) => c.id); if (gone.length && guardOk(gone.length, cloud.size)) for (let i = 0; i < gone.length; i += 100) await api('trash', { ids: gone.slice(i, i + 100) }).then(() => log('info', 'Moved to the Cloud trash', { count: gone.slice(i, i + 100).length })).catch((e) => fail('prune', e)); }
    if (pull && !push) { const extra = [...here].filter(([r]) => !cloud.has(r)).length; if (extra && guardOk(extra, here.size) && cloud.size) for (const [rel] of here) if (!cloud.has(rel)) { try { const to = path.join(local, '.photozone-trash', day(), rel); ensureDir(path.dirname(to)); await fsp.rename(path.join(local, (here.get(rel) || {}).src || rel), to); log('info', 'Moved to .photozone-trash', { path: rel }); } catch (e) { fail(rel, e); } } }
  }
  save();
  const secs = Math.round((Date.now() - t0) / 1000);
  log('info', 'Finished', { up: S.up, down: S.down, skipped: S.skip, failed: S.fail, secs });
  await api('sync_report', { job: name, direction: mode === 'backup' ? 'push' : mode === 'restore' ? 'pull' : 'both', secs, uploaded: S.up, downloaded: S.down, skipped: S.skip, failed: S.fail, bytes_up: S.bytesUp, bytes_down: S.bytesDown, host: os.hostname(), version: VERSION, note: S.firstError || S.warn || '' }).catch((e) => log('warn', 'Could not send the report', { error: e.message }));
  return S;
}

/* ---------- end-to-end encryption: AES-256-GCM in 1 MiB blocks, a fresh key per file, tampering is detected ---------- */
const CH = 1048576, MAGIC = Buffer.from('PZE1');
const encSize = (n) => 20 + n + 16 * Math.max(1, Math.ceil(n / CH));
let masterKey = null;
function master(job) {
  if (masterKey) return masterKey;
  let pass = process.env.PZ_PASSPHRASE || '';
  if (!pass && job && job.keyfile) { try { pass = fs.readFileSync(job.keyfile, 'utf8').split(/\r?\n/)[0]; } catch (_) { throw new Error('Cannot read the key file ' + job.keyfile); } }
  if (pass.length < 8) throw new Error('Encrypted job: set PZ_PASSPHRASE or use --keyfile (at least 8 characters)');
  masterKey = crypto.scryptSync(pass, 'photozone-sync-v1', 32, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }); return masterKey;
}
const fileKey = (m, salt) => Buffer.from(crypto.hkdfSync('sha256', m, salt, 'pze1', 32));
const ivFor = (i) => { const b = Buffer.alloc(12); b.writeUInt32BE(i, 8); return b; };
async function encryptToTmp(src, m) {
  const tmp = path.join(os.tmpdir(), 'pze-' + crypto.randomBytes(8).toString('hex')), salt = crypto.randomBytes(16), key = fileKey(m, salt);
  const size = (await fsp.stat(src)).size, fi = await fsp.open(src, 'r'), fo = await fsp.open(tmp, 'w', 0o600);
  try {
    await fo.write(Buffer.concat([MAGIC, salt])); let pos = 0, i = 0;
    do {
      const buf = Buffer.alloc(Math.min(CH, size - pos)); const { bytesRead } = await fi.read(buf, 0, buf.length, pos); if (bytesRead !== buf.length) throw new Error('File changed while locking it');
      const last = pos + buf.length >= size, c = crypto.createCipheriv('aes-256-gcm', key, ivFor(i)); c.setAAD(Buffer.from(last ? 'L' : 'M'));
      await fo.write(Buffer.concat([c.update(buf), c.final(), c.getAuthTag()])); pos += buf.length; i++;
    } while (pos < size);
  } catch (e) { await fo.close(); await fsp.unlink(tmp).catch(() => {}); throw e; } finally { await fi.close(); }
  await fo.close(); return tmp;
}
function decryptBuf(buf, m) {
  if (buf.length < 37 || !buf.subarray(0, 4).equals(MAGIC)) throw new Error('Not an encrypted PhotoZone file');
  const key = fileKey(m, buf.subarray(4, 20)), out = []; let pos = 20, i = 0;
  while (pos < buf.length) {
    const len = Math.min(CH + 16, buf.length - pos), last = pos + len >= buf.length; if (len < 17) throw new Error('File is cut short');
    const d = crypto.createDecipheriv('aes-256-gcm', key, ivFor(i)); d.setAAD(Buffer.from(last ? 'L' : 'M')); d.setAuthTag(buf.subarray(pos + len - 16, pos + len));
    try { out.push(d.update(buf.subarray(pos, pos + len - 16)), d.final()); } catch (_) { throw new Error('Wrong passphrase or the file was changed'); }
    pos += len; i++;
  }
  return Buffer.concat(out);
}

/* ---------- jobs made on the website ---------- */
async function serverJobs() { try { return new Map(((await api('sync_jobs')).jobs || []).map((j) => [j.name, j])); } catch (e) { log('warn', 'Could not read the website jobs', { error: e.message }); return null; } }
function applyServer(job, def) { return Object.assign({}, job, { cloud: def.cloud, mode: def.mode, prune: def.prune, exclude: def.exclude, include: def.include, maxMb: def.maxMb, limitMbps: def.limitMbps, encrypt: !!def.encrypt, skipHidden: !!def.skipHidden, settleMin: def.settleMin, maxFiles: def.maxFiles, guardPct: def.guardPct, threads: def.threads }); }
async function runNamed(c, n, dry, defs, quick) {
  let job = c.jobs[n];
  if (job.server) {
    const def = defs && defs.get(n);
    if (!def) { log('warn', 'The website no longer has this job, skipped', { name: n }); return { fail: 0 }; }
    if (!def.enabled) { log('info', 'Paused on the website, skipped'); return { fail: 0 }; }
    job = applyServer(job, def);
  }
  let s; try { s = await runJob(n, job, { dry, quick: !!quick }); } catch (e) { await progEnd('error', e.message); throw e; }
  await progEnd('done', s.fail ? s.firstError : PG.stop ? 'Stopped by you. What was already copied is kept.' : (s.warn || ''));
  if (job.server && !dry) await api('sync_job_done', { name: n }).catch(() => {});
  return s;
}
/* the moment a daily job was last due: today at its time, or yesterday's if that time has not come yet */
function lastDue(at, nowMs, days) { const [h, m] = at.split(':').map(Number), t = new Date(nowMs); t.setHours(h, m, 0, 0); if (t.getTime() > nowMs) t.setDate(t.getDate() - 1); if (days && days.length) for (let i = 0; i < 7 && !days.includes(t.getDay()); i++) t.setDate(t.getDate() - 1); return t.getTime(); }
/* quiet hours (for example 09:00 to 18:00) and chosen weekdays: a timed run waits, the website's Run now does not */
function quietNow(from, to, d) { if (!from || !to || from === to) return false; const n = d.getHours() * 60 + d.getMinutes(), a = Number(from.slice(0, 2)) * 60 + Number(from.slice(3)), b = Number(to.slice(0, 2)) * 60 + Number(to.slice(3)); return a < b ? n >= a && n < b : n >= a || n < b; }
function pidAlive(file) { try { const p = Number(fs.readFileSync(file, 'utf8')); if (!p) return false; try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } } catch (_) { return false; } }
async function watch(c) {
  ensureDir(HOME);
  if (pidAlive(WLOCK)) { console.log('Already watching in another window or as a service.'); return; }
  fs.writeFileSync(WLOCK, String(process.pid)); const rmW = () => { try { fs.unlinkSync(WLOCK); } catch (_) { /* gone */ } }; process.on('exit', rmW); process.on('SIGINT', () => { rmW(); process.exit(130); }); process.on('SIGTERM', () => { rmW(); process.exit(0); });
  log('info', 'Watching website jobs (stop with Ctrl+C)'); const WS = path.join(HOME, 'watch.json'), lastRun = readJson(WS, {}), cool = {};
  const save = () => { try { writeJson(WS, lastRun); } catch (_) { /* not important */ } };
  for (;;) {
    try { fs.writeFileSync(BEAT, String(Date.now())); } catch (_) { /* not important */ }
    const defs = await serverJobs();   // null while offline (just after waking up, for example): tried again in a minute
    if (defs) for (const [n, job] of Object.entries(cfg().jobs)) {
      if (!job.server || !defs.has(n)) continue; const d = defs.get(n); if (!d.enabled) continue;
      const nowMs = Date.now(), every = Number(d.every) > 0 ? Math.max(30, Number(d.every)) : 0;   // never more often than every 30 minutes
      if (!every && d.at && !lastRun[n] && !d.runNow) { lastRun[n] = nowMs; save(); continue; }   // a new job waits for its first time
      const days = Array.isArray(d.days) ? d.days : [];
      if (!d.runNow && (quietNow(d.quietFrom, d.quietTo, new Date(nowMs)) || (every && days.length && !days.includes(new Date(nowMs).getDay())))) continue;
      const due = d.runNow || (every ? nowMs - (lastRun[n] || 0) >= every * 60000 : d.at && (lastRun[n] || 0) < lastDue(d.at, nowMs, days));   // a missed time is made up as soon as the computer is awake
      if (!due || (cool[n] && nowMs < cool[n] && !d.runNow)) continue;   // Run now ignores the 10 minute wait after a failure
      if (pidAlive(LOCK)) continue;                                  // a run started by hand is still going: next minute
      fs.writeFileSync(LOCK, String(process.pid)); const before = lastRun[n] || 0; lastRun[n] = nowMs; save();
      try { const s = await runNamed(cfg(), n, false, defs, every > 0 && !d.runNow); if (s && s.fail) { lastRun[n] = before; cool[n] = Date.now() + 10 * 60000; save(); } }
      catch (e) { lastRun[n] = before; cool[n] = Date.now() + 10 * 60000; save(); log('error', 'Job failed, trying again in 10 minutes', { error: e.message }); await api('sync_job_done', { name: n }).catch(() => {}); await api('sync_report', { job: n, failed: 1, host: os.hostname(), version: VERSION, note: e.message }).catch(() => {}); }
      finally { try { fs.unlinkSync(LOCK); } catch (_) { /* gone */ } }
    }
    await sleep(15000);   // short, so "Run now" on the website starts within seconds
  }
}

/* ---------- service: start by itself, restart if it stops ---------- */
function service(action) {
  const node = process.execPath, me = path.resolve(process.argv[1]), plat = process.platform;
  const ps = (cmd) => cp.execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], { encoding: 'utf8' });
  if (action === 'status') {
    const beat = Number(readJson(BEAT, 0) || (fs.existsSync(BEAT) ? fs.readFileSync(BEAT, 'utf8') : 0)), alive = pidAlive(WLOCK);
    console.log((alive ? 'Watching now' : 'Not running') + (beat ? '. Last check ' + Math.round((Date.now() - beat) / 1000) + ' s ago.' : '.'));
    if (plat === 'win32') { try { console.log(ps("(Get-ScheduledTask -TaskName 'PhotoZone Sync Watch' -ErrorAction Stop).State").trim() + ' (Task Scheduler: PhotoZone Sync Watch)'); } catch (_) { console.log('No automatic start is set up. Run: photozone-sync service install'); } }
    return;
  }
  if (action !== 'install' && action !== 'remove') die('Usage: service install | remove | status');
  if (plat === 'win32') {
    const vbs = path.join(HOME, 'bin', 'watch.vbs'); ensureDir(path.dirname(vbs));
    if (action === 'remove') { try { ps("Unregister-ScheduledTask -TaskName 'PhotoZone Sync Watch' -Confirm:$false"); } catch (_) { /* none */ } return console.log('Removed. A watch that is running keeps going until you close it or restart.'); }
    fs.writeFileSync(vbs, 'CreateObject("Wscript.Shell").Run """' + node + '"" ""' + me + '"" watch", 0, False\r\n');   // no window at all
    ps("$a = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument '\"" + vbs + "\"'; " +
       "$t1 = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME; $t2 = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 15); " +
       "$s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Seconds 0) -RestartCount 99 -RestartInterval (New-TimeSpan -Minutes 1); " +
       "$p = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited; " +
       "Register-ScheduledTask -TaskName 'PhotoZone Sync Watch' -Action $a -Trigger @($t1, $t2) -Settings $s -Principal $p -Force | Out-Null; Start-ScheduledTask -TaskName 'PhotoZone Sync Watch'");
    return console.log('Done. PhotoZone Sync now starts by itself when you sign in to Windows, has no window, is restarted if it stops, and makes up missed runs after the computer was off or asleep. It runs while you are signed in. Check: photozone-sync service status');
  }
  if (plat === 'darwin') {
    const plist = path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.photozone.sync.plist');
    if (action === 'remove') { try { cp.execFileSync('launchctl', ['unload', plist]); } catch (_) { /* not loaded */ } try { fs.unlinkSync(plist); } catch (_) { /* none */ } return console.log('Removed.'); }
    ensureDir(path.dirname(plist));
    fs.writeFileSync(plist, '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>Label</key><string>com.photozone.sync</string><key>ProgramArguments</key><array><string>' + node + '</string><string>' + me + '</string><string>watch</string></array><key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>30</integer><key>ProcessType</key><string>Background</string><key>StandardErrorPath</key><string>' + path.join(HOME, 'service.err') + '</string></dict></plist>\n');
    try { cp.execFileSync('launchctl', ['unload', plist], { stdio: 'ignore' }); } catch (_) { /* not loaded */ } cp.execFileSync('launchctl', ['load', plist]);
    return console.log('Done. PhotoZone Sync starts when you sign in and restarts if it stops.');
  }
  // Linux: a systemd user service, or cron when systemd is not there
  const unit = path.join(os.homedir(), '.config', 'systemd', 'user', 'photozone-sync.service');
  const hasSystemd = fs.existsSync('/run/systemd/system');
  if (hasSystemd) {
    if (action === 'remove') { try { cp.execFileSync('systemctl', ['--user', 'disable', '--now', 'photozone-sync']); } catch (_) { /* none */ } try { fs.unlinkSync(unit); } catch (_) { /* none */ } return console.log('Removed.'); }
    ensureDir(path.dirname(unit)); fs.writeFileSync(unit, '[Unit]\nDescription=PhotoZone Sync\nAfter=network-online.target\n\n[Service]\nExecStart="' + node + '" "' + me + '" watch\nRestart=always\nRestartSec=30\n\n[Install]\nWantedBy=default.target\n');
    cp.execFileSync('systemctl', ['--user', 'daemon-reload']); cp.execFileSync('systemctl', ['--user', 'enable', '--now', 'photozone-sync']);
    return console.log('Done. It starts when you sign in and restarts if it stops. To keep it running when you are signed out too: sudo loginctl enable-linger $USER');
  }
  let cur = ''; try { cur = cp.execFileSync('crontab', ['-l'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (_) { /* none yet */ }
  const tag = '# photozone-sync watch', keep = cur.split('\n').filter((l) => l && !l.endsWith(tag));
  if (action === 'install') { keep.push('@reboot "' + node + '" "' + me + '" watch >/dev/null 2>&1 ' + tag); keep.push('*/15 * * * * "' + node + '" "' + me + '" watch >/dev/null 2>&1 ' + tag); }
  cp.execFileSync('crontab', ['-'], { input: keep.join('\n') + '\n' }); console.log(action === 'install' ? 'Done (cron). It starts at boot and is checked every 15 minutes.' : 'Removed.');
}

/* ---------- commands ---------- */
function lock() { try { const p = Number(fs.readFileSync(LOCK, 'utf8')); if (p) { try { process.kill(p, 0); die('Another sync is still running.'); } catch (e) { if (e.code === 'EPERM') die('Another sync is still running.'); } } } catch (_) { /* no lock */ } ensureDir(HOME); fs.writeFileSync(LOCK, String(process.pid)); const rm = () => { try { fs.unlinkSync(LOCK); } catch (_) { /* gone */ } }; process.on('exit', rm); process.on('SIGINT', () => { rm(); process.exit(130); }); }
async function prompt(q, hidden) { const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout }); return new Promise((res) => rl.question(q, (a) => { rl.close(); res(a.trim()); })); }
function schedule(name, at) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) die('Time must look like 02:30');
  if (!/^[a-z0-9_-]{1,40}$/i.test(name)) die('Job names use letters, numbers, - and _');
  const node = process.execPath, me = path.resolve(process.argv[1]);
  if (process.platform === 'win32') {
    cp.execFileSync('schtasks', ['/Create', '/F', '/SC', 'DAILY', '/ST', at, '/TN', 'PhotoZone Sync ' + name, '/TR', '"' + node + '" "' + me + '" run ' + name], { stdio: 'inherit' });
  } else {
    let cur = ''; try { cur = cp.execFileSync('crontab', ['-l'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (_) { /* none yet */ }
    const tag = '# photozone-sync ' + name, keep = cur.split('\n').filter((l) => l && !l.endsWith(tag));
    keep.push(at.slice(3).replace(/^0/, '') + ' ' + at.slice(0, 2).replace(/^0/, '') + ' * * * "' + node + '" "' + me + '" run ' + name + ' >/dev/null 2>&1 ' + tag);
    cp.execFileSync('crontab', ['-'], { input: keep.join('\n') + '\n' });
  }
  console.log('Scheduled "' + name + '" every day at ' + at + '.');
}
/* log lines are saved with UTC times; they are shown in this computer's own time zone */
function localLine(line) {
  try {
    const o = JSON.parse(line), d = new Date(o.t), p = (v) => String(v).padStart(2, '0'), t = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    const { level, job, action } = o; delete o.t; delete o.level; delete o.job; delete o.action;
    return t + ' ' + String(level).toUpperCase().padEnd(5) + (job ? ' [' + job + ']' : '') + ' ' + action + (Object.keys(o).length ? ' ' + JSON.stringify(o) : '');
  } catch (_) { return line; }
}
/* a window that lets you choose (or make) a folder, so nobody has to type a path */
function pickFolder() {
  const cp = require('child_process'), title = 'Choose the folder on this computer';
  try {
    if (process.platform === 'win32') return cp.execFileSync('powershell', ['-NoProfile', '-STA', '-Command', "Add-Type -AssemblyName System.Windows.Forms; $f=New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description='" + title + "'; $f.ShowNewFolderButton=$true; $o=New-Object System.Windows.Forms.Form; $o.TopMost=$true; if($f.ShowDialog($o) -eq 'OK'){[Console]::Out.Write($f.SelectedPath)}"], { encoding: 'utf8' }).trim();
    if (process.platform === 'darwin') return cp.execFileSync('osascript', ['-e', 'POSIX path of (choose folder with prompt "' + title + '")'], { encoding: 'utf8' }).trim();
    for (const [b, a] of [['zenity', ['--file-selection', '--directory', '--title=' + title]], ['kdialog', ['--getexistingdirectory', os.homedir()]]]) { try { return cp.execFileSync(b, a, { encoding: 'utf8' }).trim(); } catch (e) { if (e.code !== 'ENOENT') return ''; } }
  } catch (_) { /* cancelled or no window system */ }
  return '';
}
async function chooseLocal(name) {
  console.log('A window opens now. Choose (or make) the folder on this computer for "' + name + '".');
  let f = pickFolder(); if (!f) f = (await prompt('No window could open. Type the folder path: ')).trim().replace(/^"|"$/g, '');
  if (!f) die('No folder chosen. Nothing was changed.');
  f = path.resolve(f); if (f === path.parse(f).root) die('Choose a folder, not a whole drive.');
  if (!fs.existsSync(f)) { if ((await prompt('That folder does not exist. Make it? (y/n) ')).trim().toLowerCase() !== 'y') die('Nothing was changed.'); ensureDir(f); }
  return f;
}
function linkJob(c, name, local, keyfile, def) {
  c.jobs[name] = { local, server: true, concurrency: 2, keyfile: keyfile ? path.resolve(keyfile) : undefined }; saveCfg(c);
  console.log('Linked "' + name + '" to ' + local + (def && def.encrypt && !keyfile && !process.env.PZ_PASSPHRASE ? '\n  This job is encrypted: set PZ_PASSPHRASE or link again with --keyfile FILE (first line is the passphrase).' : ''));
}
async function main() {
  const [cmd, ...args] = process.argv.slice(2); const c = cfg();
  if (cmd === 'login') {
    const t = args[0] && TOKEN_RE.test(args[0]) ? args[0] : await prompt('Paste your PhotoZone Cloud API token: ');
    if (!TOKEN_RE.test(t)) die('That does not look like a PhotoZone token.');
    process.env.PZ_TOKEN = t; const who = await api('whoami'); c.token = t; saveCfg(c);
    for (const need of ['files:read', 'files:write', 'files:upload']) if (!who.scopes.includes(need)) console.log('Note: the token cannot do "' + need + '". Backups need all three.');
    return console.log('Saved. Token limits: ' + (who.folder ? 'one folder only' : 'whole Cloud') + '. Next: photozone-sync add NAME --local DIR --cloud "Backups/NAME" --mode backup');
  }
  if (cmd === 'add') {
    const name = args[0]; if (!name || !/^[a-z0-9_-]{1,40}$/i.test(name)) die('Usage: add NAME --local DIR --cloud PATH --mode backup|restore|sync [--at 02:00] [--prune]');
    const local = arg(args, 'local'), cl = arg(args, 'cloud'), mode = arg(args, 'mode', 'backup');
    if (!local || !cl || !['backup', 'restore', 'sync'].includes(mode)) die('Need --local, --cloud and --mode backup|restore|sync');
    if (path.resolve(local) === path.parse(path.resolve(local)).root) die('Choose a folder, not a whole drive.');
    c.jobs[name] = { local: path.resolve(local), cloud: cl.replace(/^\/+|\/+$/g, ''), mode, prune: has(args, 'prune'), encrypt: has(args, 'encrypt'), keyfile: arg(args, 'keyfile') ? path.resolve(arg(args, 'keyfile')) : undefined, concurrency: Number(arg(args, 'threads', 2)), exclude: (arg(args, 'exclude', '') || '').split(',').map((x) => x.trim()).filter(Boolean), include: (arg(args, 'include', '') || '').split(',').map((x) => x.trim()).filter(Boolean), maxMb: Number(arg(args, 'max-mb', 0)), limitMbps: Number(arg(args, 'limit-mbps', 0)) }; saveCfg(c);
    console.log('Added "' + name + '". Test it first: photozone-sync run ' + name + ' --dry-run'); if (arg(args, 'at')) schedule(name, arg(args, 'at')); return;
  }
  if (cmd === 'link') {
    const name = args[0]; if (!name || name.startsWith('--')) die('Usage: link NAME   (a window opens to choose the folder)  or  link NAME --local DIR');
    const defs = await serverJobs(); if (!defs || !defs.has(name)) die('The website has no job called "' + name + '". Make it in Settings, Backup and Sync.');
    const local = arg(args, 'local') || await chooseLocal(name);
    if (path.resolve(local) === path.parse(path.resolve(local)).root) die('Choose a folder, not a whole drive.');
    c.jobs[name] = { local: path.resolve(local), server: true, concurrency: 2, keyfile: arg(args, 'keyfile') ? path.resolve(arg(args, 'keyfile')) : undefined };
    if (defs.get(name).encrypt && !arg(args, 'keyfile') && !process.env.PZ_PASSPHRASE) console.log('This job is encrypted. Before running, set PZ_PASSPHRASE or link again with --keyfile FILE (first line is the passphrase).'); saveCfg(c);
    return console.log('Linked "' + name + '". Everything else (Cloud folder, mode, time, filters) comes from the website. Test: photozone-sync run ' + name + ' --dry-run   Keep it running: photozone-sync watch');
  }
  if (cmd === 'setup') {
    const defs = await serverJobs(); if (!defs || !defs.size) die('No jobs on the website yet. Make one in Settings, Backup and Sync, then run this again.');
    let n = 0;
    for (const [name, d] of defs) {
      const cur = cfg(); if (cur.jobs[name] && cur.jobs[name].server && fs.existsSync(cur.jobs[name].local)) { console.log('"' + name + '" is already linked to ' + cur.jobs[name].local); continue; }
      console.log('\nJob "' + name + '" (' + d.mode + ', Cloud folder ' + d.cloud + ')'); const f = await chooseLocal(name); linkJob(cur, name, f, null, d); n++;
    }
    console.log('\n' + (n ? n + ' job(s) linked. ' : 'Nothing new to link. ') + 'Next: photozone-sync run NAME --dry-run (a safe test), then photozone-sync service install (so it keeps running).'); return;
  }
  if (cmd === 'doctor') {
    const ok = (t) => console.log('  OK  ' + t), bad = (t) => console.log('  !!  ' + t); let issues = 0; const no = (t) => { issues++; bad(t); };
    console.log('PhotoZone Sync ' + VERSION + ' on ' + os.platform() + ' ' + os.arch());
    Number(process.versions.node.split('.')[0]) >= 18 ? ok('Node ' + process.versions.node) : no('Node 18 or newer is needed (you have ' + process.versions.node + ')');
    let who = null; try { who = await api('whoami'); ok('Token works. It may: ' + who.scopes.join(', ')); for (const need of ['files:read', 'files:write', 'files:upload']) if (!who.scopes.includes(need)) no('The token cannot do "' + need + '". Make a new one with Quick setup, Backups and sync.'); } catch (e) { no('Cannot reach PhotoZone Cloud with this token: ' + e.message); }
    let defs = null; if (who) { defs = await serverJobs(); defs ? ok(defs.size + ' job(s) on the website') : no('Could not read the website jobs'); }
    if (defs) for (const [name, d] of defs) { const j = c.jobs[name]; if (!j || !j.server) { no('"' + name + '" is not linked to a folder. Run: photozone-sync link ' + name); continue; } if (!fs.existsSync(j.local)) { no('"' + name + '": the folder is missing: ' + j.local + ' (is the drive connected?)'); continue; } let free = ''; try { const sf = fs.statfsSync(j.local); free = ', ' + human(Number(sf.bavail) * Number(sf.bsize)) + ' free on this drive'; } catch (_) { /* old Node */ } ok('"' + name + '" -> ' + j.local + free + (d.enabled ? '' : ' (paused on the website)')); }
    let beat = 0; try { beat = Number(fs.readFileSync(BEAT, 'utf8')); } catch (_) { /* never ran */ }
    Date.now() - beat < 180000 ? ok('The watcher is running (it checks the website every minute)') : no('The watcher is not running, so timed backups and "Run now" do not start. Run: photozone-sync service install');
    console.log(issues ? '\n' + issues + ' thing(s) to fix.' : '\nEverything looks good.'); return;
  }
  if (cmd === 'decrypt') { if (!args[0] || !args[1]) die('Usage: decrypt FILE.pze OUT'); const m = master({}); fs.writeFileSync(args[1], decryptBuf(fs.readFileSync(args[0]), m)); return console.log('Saved ' + args[1]); }
  if (cmd === 'watch') return watch(c);
  if (cmd === 'service') return service(args[0]);
  if (cmd === 'list') { const n = Object.keys(c.jobs); return console.log(n.length ? n.map((k) => k + ': ' + (c.jobs[k].server ? 'website job' : c.jobs[k].mode) + ' ' + c.jobs[k].local + (c.jobs[k].server ? '' : ' <-> ' + c.jobs[k].cloud) + (c.jobs[k].prune ? ' (prune)' : '')).join('\n') : 'No jobs yet.'); }
  if (cmd === 'remove') { delete c.jobs[args[0]]; saveCfg(c); return console.log('Removed. A scheduled task, if any, must be removed from your system scheduler.'); }
  if (cmd === 'schedule') { if (!c.jobs[args[0]]) die('Unknown job.'); return schedule(args[0], arg(args, 'at', '02:00')); }
  if (cmd === 'logs') { const n = Number(arg(args, 'n', 50)); const f = fs.existsSync(LOGS) ? fs.readdirSync(LOGS).sort().slice(-3) : []; const lines = f.flatMap((x) => fs.readFileSync(path.join(LOGS, x), 'utf8').split('\n').filter(Boolean)).slice(-n).map(localLine); return console.log(lines.join('\n') || 'No logs yet. Folder: ' + LOGS); }
  if (cmd === 'status') { console.log('Config folder: ' + HOME + '\nJobs: ' + Object.keys(c.jobs).length); try { const w = await api('whoami'); console.log('Token works. It may: ' + w.scopes.join(', ')); const u = await api('usage'); console.log('Cloud: ' + u.files + ' files, ' + human(u.bytes || 0)); } catch (e) { console.log('Token problem: ' + e.message); } return; }
  if (cmd === 'run') {
    const names = has(args, 'all') || !args[0] || args[0].startsWith('--') ? Object.keys(c.jobs) : [args[0]];
    if (!names.length) die('No jobs. Add one first.'); lock(); pruneLogs(); let bad = 0;
    const defs = names.some((x) => c.jobs[x] && c.jobs[x].server) ? await serverJobs() : null;
    for (const n of names) { if (!c.jobs[n]) die('Unknown job: ' + n); try { const s = await runNamed(c, n, has(args, 'dry-run'), defs); if (s.fail) bad++; } catch (e) { bad++; log('error', 'Job failed', { error: e.message }); await api('sync_report', { job: n, failed: 1, host: os.hostname(), version: VERSION, note: e.message }).catch(() => {}); } }
    process.exit(bad ? 2 : 0);
  }
  console.log('PhotoZone Sync ' + VERSION + '\n  login | setup | link | doctor | add | decrypt | run | watch | service | schedule | list | remove | logs | status\nSee the top of this file or Settings > PhotoZone Cloud > Backups.');
}
main().catch((e) => { log('error', 'Fatal', { error: e.message }); die(e.message); });
