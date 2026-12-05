/**
 * PhotoZone Cloud — uploader.
 *   pre-check → EXIF + WebP preview → register (≤25 files / request) → parallel PUTs → finalize (verified in R2)
 * Speed:  6 simultaneous connections shared by every file; previews first, then small files, then big-file parts;
 *         big files are split into 10/32 MB parts uploaded 4 at a time; part URLs are signed 8 per request.
 * Honesty: progress is real bytes from XHR upload events. A file only counts as 100 % after the server verified it.
 */
(function () {
'use strict';
const PZC = window.PZC, C = PZC.config;
const MAX_CONN = 10, PART_LANES = 6, SIGN_BATCH = 16, FIN_BATCH = 100, REG_DELAY = 100, MAX_INFLIGHT = 200;
const PREP_LANES = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 3;   // weak devices prepare one photo at a time
const QUOTA_MSG = 'Not enough storage left. Free up space (empty the trash too) or add storage.';
const ISSUES = {
  original_not_uploaded: 'The file did not arrive completely. Please retry.',
  bad_size: 'The uploaded file has an invalid size.',
  unsafe_content: 'Rejected: the file content does not match its type.',
  verification_unavailable: 'Could not verify the file. Please retry.',
  quota: QUOTA_MSG,
};
const REASONS = {
  too_large: (r) => 'Too large (limit ' + PZC.fmtBytes(r.max_bytes || C.maxFileBytes) + ').',
  type_not_allowed: (r) => 'File type .' + (r.ext || '') + ' is not allowed.',
  quota: () => QUOTA_MSG, invalid: () => 'Invalid file.', storage_unavailable: () => 'Storage is busy. Please retry.',
};

const U = { items: [], onChange: null, onCommitted: null };
window.PZCUploader = U;
let seq = 1, taskSeq = 0, activeConn = 0, prepActive = 0, rawActive = 0, regBusy = false, regTimer = null, finBusy = false, finTimer = null;
const tasks = [];
const samples = [];

/* ---------- change notification ---------- */
let notifyQueued = false;
function notify() {
  if (notifyQueued) return;
  notifyQueued = true;
  requestAnimationFrame(() => { notifyQueued = false; if (U.onChange) U.onChange(); });
}
const isLive = (it) => !['done', 'error', 'canceled'].includes(it.status);

/* ---------- scheduler (global connection cap, priority order) ---------- */
function schedule(item, prio, run) {
  return new Promise((resolve, reject) => {
    tasks.push({ prio, seq: taskSeq++, item, run, resolve, reject });
    tasks.sort((a, b) => a.prio - b.prio || a.seq - b.seq);
    pump();
  });
}
function pump() {
  while (activeConn < MAX_CONN && tasks.length) {
    const t = tasks.shift();
    if (t.item.aborted) { t.reject(Object.assign(new Error('Canceled'), { aborted: true })); continue; }
    activeConn++;
    Promise.resolve().then(t.run).then(t.resolve, t.reject).finally(() => { activeConn--; pump(); });
  }
}

/* ---------- network ---------- */
function put(item, url, blob, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    item.xhrs.add(xhr);
    const done = () => item.xhrs.delete(xhr);
    xhr.open('PUT', url);
    if (contentType) xhr.setRequestHeader('Content-Type', contentType);
    xhr.timeout = 45 * 60 * 1000;
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) { onProgress(e.loaded); notify(); } };
    xhr.onload = () => {
      done();
      if (xhr.status >= 200 && xhr.status < 300) resolve({ etag: xhr.getResponseHeader('ETag') });
      else reject(Object.assign(new Error('Upload failed (' + xhr.status + ')'), { status: xhr.status }));
    };
    xhr.onerror = () => { done(); reject(new Error('Network error during upload.')); };
    xhr.ontimeout = () => { done(); reject(new Error('Upload timed out.')); };
    xhr.onabort = () => { done(); reject(Object.assign(new Error('Canceled'), { aborted: true })); };
    xhr.send(blob);
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function withRetry(item, fn, { tries = 3, retry403 = false } = {}) {
  let last;
  for (let a = 0; a < tries; a++) {
    if (item.aborted) throw Object.assign(new Error('Canceled'), { aborted: true });
    try { return await fn(a); }
    catch (e) {
      last = e;
      if (e.aborted || item.aborted) throw e;
      if (e.status && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429 && !(e.status === 403 && retry403)) throw e;
      await sleep(700 * Math.pow(2, a));
    }
  }
  throw last;
}

/* ---------- 1) enqueue + pre-check ---------- */
async function enqueue(files, folderId) {
  const list = Array.from(files || []);
  U.quotaFull = false;
  let rejected = 0;
  for (const file of list) {
    const category = PZC.categoryOf(file.name);
    const item = {
      id: seq++, file, name: file.name, size: file.size, category, folderId: folderId == null ? null : folderId, status: 'queued', error: null,
      origLoaded: 0, prevLoaded: 0, xhrs: new Set(), aborted: false, fileId: null, prepared: false, previewBlob: null, thumbUrl: null,
      partLoaded: {}, partUrls: new Map(), partSign: new Map(), etags: new Map(),
    };
    let err = null;
    if (!file.size) err = 'The file is empty.';
    else if (!category) err = 'File type .' + (PZC.extOf(file.name) || '?') + ' is not allowed.';
    else if (file.size > C.maxFileBytes) err = 'Too large (limit ' + PZC.fmtBytes(C.maxFileBytes) + ').';
    else if (await PZC.sniffExecutable(file)) err = 'Rejected: executable content is not allowed.';
    if (err) { item.status = 'error'; item.error = err; item.rejected = true; rejected++; }
    U.items.push(item);
  }
  notify();
  pumpPrep();
  return { added: list.length - rejected, rejected };
}
U.enqueue = enqueue;

/* ---------- 2) prepare (EXIF + preview) ---------- */
function pumpPrep() {
  for (const item of U.items) {
    if (prepActive >= PREP_LANES) break;
    if (item.status !== 'queued') continue;
    if (item.category === 'raw' && rawActive >= 1) continue;     // RAW files are read fully: one at a time
    runPrep(item);
  }
}
async function runPrep(item) {
  item.status = 'preparing';
  prepActive++;
  if (item.category === 'raw') rawActive++;
  notify();
  try {
    if (!item.prepared) {
      const meta = await window.PZCExif.read(item.file);
      item.exif = meta.exif; item.takenAt = meta.takenAt;
      if (['image', 'raw', 'video', 'code'].includes(item.category) || (item.category === 'document' && /\.(txt|md|csv|pdf)$/i.test(item.name))) {
        const p = await window.PZCPreview.generate(item.file, item.category, item.exif.orientation);
        if (p) {
          item.previewBlob = p.blob; item.previewMime = p.mime;
          item.width = item.exif.width || p.srcWidth || null; item.height = item.exif.height || p.srcHeight || null;
          item.exif = window.PZCExif.mergeNormalized(item.exif, p.embeddedExif);
          item.takenAt = item.exif.date_original || item.takenAt;
          try { item.phash = await window.PZCPreview.dhash(p.blob); } catch (_) {}
          item.thumbUrl = URL.createObjectURL(p.blob);
        }
      }
      item.prepared = true;
    }
    if (item.aborted) return;
    item.status = 'ready';
  } catch (e) {
    item.prepared = true;
    if (!item.aborted) item.status = 'ready';          // metadata/preview problems never block the upload
  } finally {
    prepActive--;
    if (item.category === 'raw') rawActive--;
    notify();
    scheduleRegister();
    pumpPrep();
  }
}

/* ---------- 3) register (create-upload) ---------- */
function scheduleRegister() {
  if (regTimer || regBusy) return;
  regTimer = setTimeout(() => { regTimer = null; register(); }, REG_DELAY);
}
let regWait = 0;
const inflight = () => U.items.filter((i) => ['registering', 'uploading', 'finalizing'].includes(i.status)).length;
async function register() {
  if (regBusy) return;
  regBusy = true;
  try {
    for (;;) {
      if (Date.now() < regWait) await sleep(regWait - Date.now());
      const room = MAX_INFLIGHT - inflight();                       // back-pressure: never flood the server with a huge queue
      if (room <= 0) break;
      const ready = U.items.filter((i) => i.status === 'ready' && !i.aborted);
      if (!ready.length) break;
      if (U.quotaFull) { ready.forEach((i) => fail(i, QUOTA_MSG)); break; }   // storage is full: stop early, no wasted work
      const folder = ready[0].folderId;
      const batch = ready.filter((i) => i.folderId === folder).slice(0, Math.min(C.maxFilesPerBatch || 25, room));
      batch.forEach((i) => { i.status = 'registering'; });
      notify();
      let res;
      try {
        res = await PZC.api('create-upload.php', { body: { folder_id: folder, files: batch.map((i) => ({
          name: i.name, size: i.size, taken_at: i.takenAt, width: i.width || null, height: i.height || null, exif: i.exif || {},
          preview_size: i.previewBlob ? i.previewBlob.size : 0, preview_mime: i.previewMime || null, phash: i.phash || null })) } });
      } catch (e) {
        if (e.status === 429 || e.network || (e.status && e.status >= 500)) {            // busy: wait a little and retry, never fail the files
          batch.forEach((i) => { i.status = 'ready'; });
          regWait = Date.now() + 4000;
          continue;
        }
        if (e.data && e.data.storage_full) U.quotaFull = true;
        batch.forEach((i) => fail(i, e.message || 'Could not start the upload.'));
        if (U.quotaFull) { U.items.filter((i) => i.status === 'ready').forEach((i) => fail(i, QUOTA_MSG)); break; }
        continue;
      }
      const planByIndex = new Map(res.upload_plan.map((p) => [p.index, p]));
      const rejByIndex = new Map((res.rejected || []).map((r) => [r.index, r]));
      batch.forEach((item, idx) => {
        const plan = planByIndex.get(idx);
        if (plan) { item.fileId = plan.file_id; startUpload(item, plan); }
        else { const r = rejByIndex.get(idx) || {}; if (r.reason === 'quota') U.quotaFull = true; fail(item, (REASONS[r.reason] || (() => 'Could not be uploaded.'))(r)); }
      });
    }
  } finally {
    regBusy = false;
    if (U.items.some((i) => i.status === 'ready') && inflight() < MAX_INFLIGHT && !U.quotaFull) scheduleRegister();
  }
}

/* ---------- 4) upload ---------- */
function fail(item, message) {
  item.status = 'error'; item.error = message;
  item.xhrs.forEach((x) => x.abort());
  notify();
  scheduleRegister();
}

async function startUpload(item, plan) {
  item.status = 'uploading';
  item.plan = plan;
  notify();
  try {
    const jobs = [];
    if (plan.preview && item.previewBlob) {
      jobs.push(withRetry(item, () => schedule(item, 0, () => put(item, plan.preview.upload_url, item.previewBlob, plan.preview.content_type,
        (l) => { item.prevLoaded = l; })), { tries: 2 }).catch((e) => { if (e.aborted) throw e; item.prevLoaded = 0; item.previewFailed = true; }));
    }
    jobs.push(plan.original.mode === 'multipart' ? uploadMultipart(item, plan.original) : uploadSingle(item, plan.original));
    await Promise.all(jobs);
    if (item.aborted) return;
    item.origLoaded = item.size;
    item.status = 'finalizing';
    notify();
    queueFinalize(item);
  } catch (e) {
    if (e.aborted || item.aborted) return;
    fail(item, e.message || 'Upload failed.');
    abortOnServer([item.fileId]);
  }
}

function uploadSingle(item, o) {
  return withRetry(item, () => schedule(item, 1, () => put(item, o.upload_url, item.file, o.content_type, (l) => { item.origLoaded = l; })).catch((e) => { item.origLoaded = 0; throw e; }));
}

async function signParts(item, n, total) {
  if (item.partUrls.has(n)) return item.partUrls.get(n);
  if (!item.partSign.has(n)) {
    const nums = [];
    for (let k = n; k <= total && nums.length < SIGN_BATCH; k++) if (!item.partUrls.has(k) && !item.partSign.has(k)) nums.push(k);
    const p = PZC.api('sign-parts.php', { body: { file_id: item.fileId, part_numbers: nums } }).then((r) => {
      for (const k of nums) { item.partUrls.set(k, r.urls[String(k)]); item.partSign.delete(k); }
    }, (e) => { nums.forEach((k) => item.partSign.delete(k)); throw e; });
    nums.forEach((k) => item.partSign.set(k, p));
  }
  await item.partSign.get(n);
  return item.partUrls.get(n);
}

async function uploadMultipart(item, o) {
  const total = o.total_parts, size = o.part_size;
  let next = 1;
  const lane = async () => {
    while (!item.aborted) {
      const n = next++;
      if (n > total) return;
      const blob = item.file.slice((n - 1) * size, Math.min(item.size, n * size));
      await withRetry(item, async () => {
        const url = await signParts(item, n, total);
        try {
          const r = await schedule(item, 2, () => put(item, url, blob, null, (l) => { item.partLoaded[n] = l; item.origLoaded = sumParts(item); }));
          if (!r.etag) throw new Error('The storage bucket must expose the ETag header (CORS ExposeHeaders).');
          item.etags.set(n, r.etag);
          item.partLoaded[n] = blob.size; item.origLoaded = sumParts(item);
        } catch (e) { item.partLoaded[n] = 0; item.origLoaded = sumParts(item); item.partUrls.delete(n); throw e; }
      }, { tries: 4, retry403: true });
    }
  };
  await Promise.all(Array.from({ length: Math.min(PART_LANES, total) }, lane));
  if (item.aborted) throw Object.assign(new Error('Canceled'), { aborted: true });
  const parts = [];
  for (let n = 1; n <= total; n++) parts.push({ part_number: n, etag: item.etags.get(n) });
  await withRetry(item, () => PZC.api('complete-multipart.php', { body: { file_id: item.fileId, parts } }), { tries: 3 });
}
const sumParts = (item) => Object.values(item.partLoaded).reduce((a, b) => a + b, 0);

/* ---------- 5) finalize (batched) ---------- */
const finQueue = [];
function queueFinalize(item) {
  finQueue.push(item);
  if (finQueue.length >= FIN_BATCH) { flushFinalize(); return; }
  clearTimeout(finTimer);
  finTimer = setTimeout(flushFinalize, 700);
}
async function flushFinalize() {
  clearTimeout(finTimer);
  if (finBusy || !finQueue.length) return;
  finBusy = true;
  const batch = finQueue.splice(0, FIN_BATCH).filter((i) => !i.aborted);
  try {
    if (batch.length) {
      let res = null, lastErr = null;
      for (let a = 0; a < 3 && !res; a++) {
        try { res = await PZC.api('finalize-upload.php', { body: { file_ids: batch.map((i) => i.fileId) } }); }
        catch (e) { lastErr = e; if (e.status && e.status < 500) break; await sleep(800 * (a + 1)); }
      }
      if (!res) batch.forEach((i) => fail(i, (lastErr && lastErr.message) || 'Could not verify the upload.'));
      else {
        const ok = new Set(res.succeeded);
        const bad = new Map((res.failed || []).map((f) => [f.file_id, f.issue]));
        batch.forEach((i) => {
          if (ok.has(i.fileId)) { i.status = 'done'; i.origLoaded = i.size; i.prevLoaded = i.previewBlob ? i.previewBlob.size : 0; }
          else fail(i, ISSUES[bad.get(i.fileId)] || 'The upload could not be completed.');
        });
        const doneNow = batch.filter((i) => i.status === 'done').length;
        if (doneNow && U.onCommitted) U.onCommitted(doneNow);
        if (doneNow) window.dispatchEvent(new CustomEvent('pzc:uploads-done'));
      }
      notify();
      scheduleRegister();
    }
  } finally {
    finBusy = false;
    if (finQueue.length) flushFinalize();
  }
}

/* ---------- cancel / retry / housekeeping ---------- */
function abortOnServer(ids) {
  ids = ids.filter(Boolean);
  if (ids.length) PZC.api('abort-upload.php', { body: { file_ids: ids } }).catch(() => {});
}
U.cancel = function (id) {
  const it = U.items.find((i) => i.id === id);
  if (!it || !isLive(it)) return;
  it.aborted = true; it.status = 'canceled';
  it.xhrs.forEach((x) => x.abort());
  const qi = finQueue.indexOf(it); if (qi >= 0) finQueue.splice(qi, 1);
  abortOnServer([it.fileId]);
  notify();
};
U.cancelAll = function () {
  const ids = [];
  U.items.forEach((it) => { if (isLive(it)) { it.aborted = true; it.status = 'canceled'; it.xhrs.forEach((x) => x.abort()); if (it.fileId) ids.push(it.fileId); } });
  finQueue.length = 0;
  for (let i = 0; i < ids.length; i += 50) abortOnServer(ids.slice(i, i + 50));
  notify();
};
U.retry = async function (id) {
  const it = U.items.find((i) => i.id === id);
  if (!it || it.status !== 'error' || it.rejected) return;
  if (it.fileId) { try { await PZC.api('abort-upload.php', { body: { file_ids: [it.fileId] } }); } catch (_) {} }
  Object.assign(it, { status: 'queued', error: null, fileId: null, aborted: false, origLoaded: 0, prevLoaded: 0, partLoaded: {}, partUrls: new Map(),
    partSign: new Map(), etags: new Map(), previewFailed: false });
  notify(); pumpPrep();
};
U.retryAll = function () { U.items.filter((i) => i.status === 'error' && !i.rejected).forEach((i) => U.retry(i.id)); };
U.clearFinished = function () {
  U.items = U.items.filter((i) => {
    if (isLive(i)) return true;
    if (i.thumbUrl) URL.revokeObjectURL(i.thumbUrl);
    return false;
  });
  notify();
};

/* ---------- summary for the tray ---------- */
U.summary = function () {
  const now = performance.now();
  let total = 0, loaded = 0, done = 0, failed = 0, active = 0, count = 0;
  for (const it of U.items) {
    if (it.status === 'canceled' || it.rejected) continue;
    count++;
    if (it.status === 'error') { failed++; continue; }
    const t = it.size + (it.previewBlob ? it.previewBlob.size : 0);
    total += t;
    if (it.status === 'done') { done++; loaded += t; continue; }
    active++;
    loaded += Math.min(t, it.origLoaded + it.prevLoaded);
  }
  samples.push([now, loaded]);
  while (samples.length > 2 && now - samples[0][0] > 4000) samples.shift();
  let speed = 0;
  if (samples.length > 1) {
    const dt = (samples[samples.length - 1][0] - samples[0][0]) / 1000;
    if (dt > 0.3) speed = Math.max(0, (samples[samples.length - 1][1] - samples[0][1]) / dt);
  }
  if (!active) samples.length = 0;
  const percent = !active ? (count ? 100 : 0) : Math.min(99, total ? (loaded / total) * 100 : 0);
  return { count, done, failed, active, total, loaded, speed, percent, eta: speed > 1024 ? (total - loaded) / speed : Infinity,
    rejected: U.items.filter((i) => i.rejected).length };
};
U.isBusy = () => U.items.some(isLive);
window.addEventListener('beforeunload', (e) => { if (U.isBusy()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- drag & drop (files and whole folders) ---------- */
U.collectFromDataTransfer = async function (dt) {
  const out = [];
  const items = dt.items ? Array.from(dt.items) : [];
  const entries = items.map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null));
  if (!entries.length || entries.every((e) => !e)) return Array.from(dt.files || []);
  const readAll = (reader) => new Promise((res, rej) => {
    const acc = [];
    (function next() { reader.readEntries((b) => { if (!b.length) res(acc); else { acc.push(...b); next(); } }, rej); })();
  });
  async function walk(entry) {
    if (out.length >= 5000 || !entry) return;
    if (entry.isFile) await new Promise((res) => entry.file((f) => { try { f._relPath = String(entry.fullPath || '').replace(/^\//, ''); } catch (_) {} out.push(f); res(); }, () => res()));
    else if (entry.isDirectory) for (const child of await readAll(entry.createReader())) await walk(child);
  }
  for (const e of entries) await walk(e);
  return out;
};
})();
