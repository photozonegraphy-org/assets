/**
 * PhotoZone Cloud — People & pets (OPT-IN, runs entirely in the browser).
 *
 * Nothing here is downloaded or run until a person switches "People & pets" on in Settings.
 * Models are open source (MIT), self-hosted on your CDN under /vendor, tried in this order and switched automatically when one fails:
 *   1. Human + BlazeFace + FaceRes (faces) + CenterNet COCO (animals)
 *   2. Human + BlazeFace + FaceRes (faces) + NanoDet COCO (animals)      <- backup animal model
 *   3. face-api.js TinyFaceDetector + FaceRecognitionNet (faces only)   <- backup if Human cannot run at all
 * Face "fingerprints" never leave the device (IndexedDB). Only plain pet labels (dog, cat…) can optionally be added as normal tags.
 * Photos are analysed from their small previews, so very small faces in big group shots can be missed.
 */
(function () {
'use strict';
const PZC = window.PZC, C = PZC.config;
const BASE = String(C.visionBase || '/js/cloud/vendor').replace(/\/$/, '');
const ANIMALS = ['bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe'];
const DATA_V = 1;

/* ---------------- IndexedDB (device-only storage) ---------------- */
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open('pzc_vision', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('scans', { keyPath: 'id' }); r.result.createObjectStore('meta', { keyPath: 'k' }); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const rq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const os = async (n, m) => (await db()).transaction(n, m).objectStore(n);
const idb = {
  get: async (n, k) => rq((await os(n, 'readonly')).get(k)), put: async (n, v) => rq((await os(n, 'readwrite')).put(v)),
  all: async (n) => rq((await os(n, 'readonly')).getAll()), clear: async (n) => rq((await os(n, 'readwrite')).clear()), count: async (n) => rq((await os(n, 'readonly')).count()),
};

/* ---------------- engines with automatic fallback ---------------- */
const loadScript = (src) => new Promise((res, rej) => {
  if (document.querySelector('script[data-pzc-v="' + src + '"]')) return res();
  const s = document.createElement('script'); s.src = src; s.async = true; s.dataset.pzcV = src;
  const t = setTimeout(() => rej(new Error('Timed out loading ' + src)), 30000);          // a stuck download must never block the fallback models
  s.onload = () => { clearTimeout(t); res(); }; s.onerror = () => { clearTimeout(t); s.remove(); rej(new Error('Could not load ' + src)); }; document.head.append(s);
});
const HumanCtor = () => window.Human && (window.Human.Human || window.Human);
async function startHuman(objModel) {
  await loadScript(BASE + '/human/human.js');
  const H = HumanCtor(); if (!H) throw new Error('Human is not available');
  const make = (backend) => new H({ modelBasePath: BASE + '/human/models/', backend, async: true, warmup: 'none', filter: { enabled: false },
    face: { enabled: true, detector: { modelPath: 'blazeface.json', rotation: false, maxDetected: 12, minConfidence: 0.45 }, mesh: { enabled: false }, iris: { enabled: false },
      description: { enabled: true, modelPath: 'faceres.json' }, emotion: { enabled: false }, antispoof: { enabled: false }, liveness: { enabled: false } },
    body: { enabled: false }, hand: { enabled: false }, gesture: { enabled: false }, segmentation: { enabled: false },
    object: { enabled: true, modelPath: objModel, minConfidence: 0.45, maxDetected: 12 } });
  let human = make('webgl');
  try { await human.load(); } catch (_) { human = make('cpu'); await human.load(); }      // no GPU? use the CPU
  return human;
}
async function startFaceApi() {
  await loadScript(BASE + '/face-api/face-api.js');
  const f = window.faceapi; if (!f) throw new Error('face-api is not available');
  const uri = BASE + '/face-api/models';
  await Promise.all([f.nets.tinyFaceDetector.loadFromUri(uri), f.nets.faceLandmark68TinyNet.loadFromUri(uri), f.nets.faceRecognitionNet.loadFromUri(uri)]);
  return f;
}
const dims = (src) => [src.width || src.videoWidth || 1, src.height || src.videoHeight || 1];
async function runHuman(h, src) {
  const r = await h.detect(src), [w, hh] = dims(src);
  return {
    faces: (r.face || []).filter((x) => x.embedding && x.embedding.length).map((x) => ({ b: [x.box[0] / w, x.box[1] / hh, x.box[2] / w, x.box[3] / hh], e: Float32Array.from(x.embedding), s: x.score })),
    pets: (r.object || []).filter((o) => ANIMALS.includes(o.label)).map((o) => ({ l: o.label, s: o.score, b: [o.box[0] / w, o.box[1] / hh, o.box[2] / w, o.box[3] / hh] })),
  };
}
async function runFaceApi(f, src) {
  const [w, hh] = dims(src);
  const out = await f.detectAllFaces(src, new f.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 })).withFaceLandmarks(true).withFaceDescriptors();
  return { faces: out.map((x) => ({ b: [x.detection.box.x / w, x.detection.box.y / hh, x.detection.box.width / w, x.detection.box.height / hh], e: Float32Array.from(x.descriptor), s: x.detection.score })), pets: [] };
}
const CHAIN = [
  { name: 'human-centernet', model: 'human', pets: true, start: () => startHuman('centernet.json'), run: runHuman },
  { name: 'human-nanodet', model: 'human', pets: true, start: () => startHuman('nanodet.json'), run: runHuman },
  { name: 'face-api', model: 'faceapi', pets: false, start: startFaceApi, run: runFaceApi },
];
let ci = 0, engine = null, fails = 0, lastError = '';
async function ensureEngine() {
  while (!engine && ci < CHAIN.length) {
    try { engine = await CHAIN[ci].start(); fails = 0; }
    catch (e) { lastError = e.message; console.warn('[PZC vision] ' + CHAIN[ci].name + ' failed:', e); engine = null; ci++; }
  }
  if (!engine) throw new Error('No face model could be loaded' + (lastError ? ' (' + lastError + ')' : '') + '. Check that the vendor folder is uploaded to your CDN.');
  return CHAIN[ci];
}
async function analyze(src) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const c = await ensureEngine();
    try { const r = await c.run(engine, src); fails = 0; return Object.assign(r, { model: c.model, engine: c.name }); }
    catch (e) { lastError = e.message; console.warn('[PZC vision] detect failed on ' + c.name, e); if (++fails >= 2) { engine = null; ci++; fails = 0; } }
  }
  throw new Error('Face detection failed on every available model.');
}

/* ---------------- similarity (same-person test) ---------------- */
let humanMatcher = null;
async function matcher() {
  if (humanMatcher) return humanMatcher;
  try { await loadScript(BASE + '/human/human.js'); const H = HumanCtor(); humanMatcher = new H({ backend: 'cpu' }).match; } catch (_) { humanMatcher = false; }
  return humanMatcher;
}
const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };
function simFn(model, m) {
  if (model === 'faceapi') return (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return 1 - Math.sqrt(s) / 1.2; };     // distance 0.6 -> 0.5
  if (m && m.similarity) return (a, b) => m.similarity(a, b);
  return (a, b) => cosine(a, b) - 0.2;
}
const THRESH = { strict: 0.7, balanced: 0.6, loose: 0.5 };

/* ---------------- scanning ---------------- */
const state = { running: false, stop: false, done: 0, total: 0, engine: '', error: '' };
async function previewBitmap(url) { const r = await fetch(url); if (!r.ok) throw new Error('preview'); return createImageBitmap(await r.blob()); }

async function scanLibrary(opts) {
  const o = opts || {};
  if (state.running) return;
  Object.assign(state, { running: true, stop: false, done: 0, total: 0, error: '' });
  const petBatch = {};
  const flushTags = async () => {
    if (!o.autoTag) return;
    for (const [sp, ids] of Object.entries(petBatch)) { while (ids.length) { const part = ids.splice(0, 200); try { await PZC.api('bulk.php', { body: { action: 'add_tags', file_ids: part, tags: [sp] } }); } catch (_) {} } }
  };
  try {
    await ensureEngine();
    let cursor = '';
    for (;;) {
      if (state.stop) break;
      const r = await PZC.api('browse.php', { method: 'GET', query: { scope: 'all', type: 'media', sort: 'added', dir: 'desc', limit: 60, cursor } });
      if (!cursor) state.total = r.total || 0;
      for (const f of r.files) {
        if (state.stop) break;
        state.done++;
        if (o.onProgress) o.onProgress(state.done, state.total);
        if (!f.preview_url || (await idb.get('scans', f.id))) continue;
        try {
          const bmp = await previewBitmap(f.preview_url);
          const res = await analyze(bmp); if (bmp.close) bmp.close();
          state.engine = res.engine;
          await idb.put('scans', { id: f.id, v: DATA_V, m: res.model, t: Date.now(), faces: res.faces, pets: res.pets.map((p) => ({ l: p.l, s: p.s, b: p.b })) });
          new Set(res.pets.map((p) => p.l)).forEach((sp) => { (petBatch[sp] = petBatch[sp] || []).push(f.id); });
        } catch (e) { state.error = e.message; if (/No face model|every available/.test(e.message)) throw e; }
        if (state.done % 25 === 0) await flushTags();
        await new Promise((res) => setTimeout(res, 0));                       // keep the page responsive
      }
      cursor = r.next_cursor || '';
      if (!r.has_more || !cursor) break;
    }
    await flushTags();
  } catch (e) { state.error = e.message; throw e; }
  finally { state.running = false; peopleCache = null; }
}

/* ---------------- grouping into people ---------------- */
let peopleCache = null;
async function getNames() { const r = await idb.get('meta', 'names'); return (r && r.map) || {}; }
async function setName(key, name) { const map = await getNames(); if (name) map[key] = name; else delete map[key]; await idb.put('meta', { k: 'names', map }); peopleCache = null; }

async function buildPeople(strictness) {
  const key = strictness || 'balanced';
  if (peopleCache && peopleCache.key === key) return peopleCache.data;
  const scans = await idb.all('scans'), names = await getNames(), m = await matcher();
  scans.sort((a, b) => a.id - b.id);
  const clusters = [];
  for (const sc of scans) {
    (sc.faces || []).forEach((f, i) => {
      if (!f.e || f.s < 0.5) return;
      const sim = simFn(sc.m, m), thr = THRESH[key] - (sc.m === 'faceapi' ? 0.1 : 0);
      let best = null, bs = -1;
      for (const c of clusters) { if (c.m !== sc.m) continue; const s = sim(f.e, c.c); if (s > bs) { bs = s; best = c; } }
      const mem = { fid: sc.id, i, b: f.b };
      if (best && bs >= thr) { best.members.push(mem); const n = best.members.length; for (let k = 0; k < best.c.length; k++) best.c[k] += (f.e[k] - best.c[k]) / n; }
      else clusters.push({ m: sc.m, c: Float32Array.from(f.e), members: [mem] });
    });
  }
  const people = clusters.map((c) => {
    const photos = [...new Set(c.members.map((x) => x.fid))], rep = c.members.reduce((a, b) => (b.b[2] * b.b[3] > a.b[2] * a.b[3] ? b : a)), anchor = c.members[0].fid + ':' + c.members[0].i;
    return { key: anchor, name: names[anchor] || '', photos, rep };
  }).filter((p) => p.photos.length >= 2).sort((a, b) => b.photos.length - a.photos.length);
  const pets = {};
  scans.forEach((sc) => (sc.pets || []).forEach((p) => { if (p.s >= 0.5) { (pets[p.l] = pets[p.l] || new Set()).add(sc.id); } }));
  const data = { people, pets: Object.entries(pets).map(([label, set]) => ({ label, photos: [...set] })).sort((a, b) => b.photos.length - a.photos.length), scanned: scans.length };
  peopleCache = { key, data };
  return data;
}

/** Square face thumbnail (data URL) from a preview and a relative box. */
async function crop(url, box) {
  const bmp = await previewBitmap(url), W = bmp.width, H = bmp.height;
  const cx = (box[0] + box[2] / 2) * W, cy = (box[1] + box[3] / 2) * H, side = Math.max(box[2] * W, box[3] * H) * 1.6;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  c.getContext('2d').drawImage(bmp, Math.max(0, cx - side / 2), Math.max(0, cy - side / 2), Math.min(side, W), Math.min(side, H), 0, 0, 96, 96);
  if (bmp.close) bmp.close();
  return c.toDataURL('image/jpeg', 0.8);
}

async function clearAll() { await idb.clear('scans'); await idb.clear('meta'); peopleCache = null; }
async function info() { let n = 0; try { n = await idb.count('scans'); } catch (_) {} return { scanned: n, engine: state.engine || (engine ? CHAIN[ci].name : ''), error: state.error, running: state.running }; }
function stop() { state.stop = true; }

window.PZCVision = { scanLibrary, buildPeople, crop, setName, clearAll, info, stop, state, THRESH, supported: () => !!(window.indexedDB && window.createImageBitmap) };
})();
