/**
 * PhotoZone Cloud — People & pets (OPT-IN).
 * Photos are analysed in the browser from their small previews. By default ALL models run on every photo and their answers are combined,
 * so a face or animal is only kept when the models agree (a single very confident model is also enough). Models are open source (MIT),
 * self-hosted on your CDN under /vendor. If one model cannot load or keeps failing, the others carry on.
 *   centernet : Human + BlazeFace + FaceRes (faces) + CenterNet COCO (faces & animals)
 *   nanodet   : Human + NanoDet COCO                                   (animals, second opinion)
 *   faceapi   : face-api.js TinyFace + FaceRecognition                  (faces, second opinion / backup)
 * Face fingerprints stay on this device (IndexedDB). Only derived results (who is in which photo, names, pet labels) are saved to your
 * account (api/vision.php) so every device shows the same People view.
 */
(function () {
'use strict';
const PZC = window.PZC, C = PZC.config;
const BASE = String(C.visionBase || '/js/cloud/vendor').replace(/\/$/, '');
const ANIMALS = ['bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe'];
const DATA_V = 2, ORDER = ['centernet', 'nanodet', 'faceapi'];
const LABELS = { centernet: 'Human + CenterNet (faces & animals)', nanodet: 'Human + NanoDet (animals)', faceapi: 'face-api (faces)' };

/* ---------- device-only storage ---------- */
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('pzc_vision', 1); r.onupgradeneeded = () => { r.result.createObjectStore('scans', { keyPath: 'id' }); r.result.createObjectStore('meta', { keyPath: 'k' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const rq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const os = async (n, m) => (await db()).transaction(n, m).objectStore(n);
const idb = { get: async (n, k) => rq((await os(n, 'readonly')).get(k)), put: async (n, v) => rq((await os(n, 'readwrite')).put(v)), all: async (n) => rq((await os(n, 'readonly')).getAll()), clear: async (n) => rq((await os(n, 'readwrite')).clear()), count: async (n) => rq((await os(n, 'readonly')).count()) };

/* ---------- engines ---------- */
const loadScript = (src) => new Promise((res, rej) => {
  if (document.querySelector('script[data-pzc-v="' + src + '"]')) return res();
  const s = document.createElement('script'); s.src = src; s.async = true; s.dataset.pzcV = src;
  const t = setTimeout(() => rej(new Error('Timed out loading ' + src)), 30000);
  s.onload = () => { clearTimeout(t); res(); }; s.onerror = () => { clearTimeout(t); s.remove(); rej(new Error('Could not load ' + src)); }; document.head.append(s);
});
const HumanCtor = () => window.Human && (window.Human.Human || window.Human);
async function startHuman(objModel, withFaces) {
  await loadScript(BASE + '/human/human.js');
  const H = HumanCtor(); if (!H) throw new Error('Human is not available');
  const make = (backend) => new H({ modelBasePath: BASE + '/human/models/', backend, async: true, warmup: 'none', filter: { enabled: false },
    face: { enabled: withFaces, detector: { modelPath: 'blazeface.json', rotation: false, maxDetected: 12, minConfidence: 0.45 }, mesh: { enabled: false }, iris: { enabled: false }, description: { enabled: withFaces, modelPath: 'faceres.json' }, emotion: { enabled: false }, antispoof: { enabled: false }, liveness: { enabled: false } },
    body: { enabled: false }, hand: { enabled: false }, gesture: { enabled: false }, segmentation: { enabled: false },
    object: { enabled: true, modelPath: objModel, minConfidence: 0.4, maxDetected: 12 } });
  let human = make('webgl');
  try { await human.load(); } catch (_) { human = make('cpu'); await human.load(); }
  return human;
}
async function startFaceApi() {
  await loadScript(BASE + '/face-api/face-api.js');
  const f = window.faceapi; if (!f) throw new Error('face-api is not available');
  const uri = BASE + '/face-api/models';
  await Promise.all([f.nets.tinyFaceDetector.loadFromUri(uri), f.nets.faceLandmark68TinyNet.loadFromUri(uri), f.nets.faceRecognitionNet.loadFromUri(uri)]);
  return f;
}
const ENGINES = { centernet: () => startHuman('centernet.json', true), nanodet: () => startHuman('nanodet.json', false), faceapi: startFaceApi };
const dims = (s) => [s.width || 1, s.height || 1];
async function runHuman(h, src, withFaces) {
  const r = await h.detect(src), [w, hh] = dims(src);
  return {
    faces: withFaces ? (r.face || []).filter((x) => x.embedding && x.embedding.length).map((x) => ({ b: [x.box[0] / w, x.box[1] / hh, x.box[2] / w, x.box[3] / hh], e: Float32Array.from(x.embedding), s: x.score })) : [],
    pets: (r.object || []).filter((o) => ANIMALS.includes(o.label)).map((o) => ({ l: o.label, s: o.score })),
  };
}
async function runFaceApi(f, src) {
  const [w, hh] = dims(src);
  const out = await f.detectAllFaces(src, new f.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 })).withFaceLandmarks(true).withFaceDescriptors();
  return { faces: out.map((x) => ({ b: [x.detection.box.x / w, x.detection.box.y / hh, x.detection.box.width / w, x.detection.box.height / hh], e: Float32Array.from(x.descriptor), s: x.detection.score })), pets: [] };
}
const live = {}, status = {}, fails = {};
async function getEngine(name) {
  if (live[name]) return live[name];
  if ((status[name] || '').startsWith('failed')) return null;
  status[name] = 'loading';
  try { live[name] = await ENGINES[name](); status[name] = 'ready'; }
  catch (e) { status[name] = 'failed: ' + e.message; console.warn('[PZC vision] ' + name + ' failed:', e); return null; }
  return live[name];
}
const iou = (a, b) => { const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])), i = x * y; return i / (a[2] * a[3] + b[2] * b[3] - i || 1); };

/** Run every enabled model, then combine: faces confirmed by a second model (or very confident); animals need two votes (or one very sure model). */
async function analyze(src, models) {
  const runs = {}, used = [];
  for (const name of ORDER) {
    if (!models[name]) continue;
    const eng = await getEngine(name); if (!eng) continue;
    try { runs[name] = name === 'faceapi' ? await runFaceApi(eng, src) : await runHuman(eng, src, name === 'centernet'); used.push(name); fails[name] = 0; }
    catch (e) { console.warn('[PZC vision] ' + name + ' failed on a photo', e); if ((fails[name] = (fails[name] || 0) + 1) >= 2) { status[name] = 'failed: ' + e.message; delete live[name]; } }
  }
  if (!used.length) throw new Error('No face or animal model could run. Check that the vendor folder is uploaded to your CDN.');
  let faces = [], m = 'human';
  if (runs.centernet) { faces = runs.centernet.faces; if (runs.faceapi) faces = faces.filter((f) => f.s >= 0.75 || runs.faceapi.faces.some((g) => iou(f.b, g.b) >= 0.3)); }
  else if (runs.faceapi) { faces = runs.faceapi.faces; m = 'faceapi'; }
  const petRuns = ['centernet', 'nanodet'].filter((n) => runs[n]), agg = {};
  petRuns.forEach((n) => { const seen = {}; runs[n].pets.forEach((p) => { const a = agg[p.l] = agg[p.l] || { max: 0, votes: 0 }; a.max = Math.max(a.max, p.s); if (!seen[p.l]) { seen[p.l] = 1; a.votes++; } }); });
  const pets = Object.entries(agg).filter(([, a]) => (petRuns.length >= 2 ? a.votes >= 2 || a.max >= 0.75 : a.max >= 0.55)).map(([l, a]) => ({ l, s: a.max, n: a.votes }));
  return { faces, pets, m, used };
}

/* ---------- same-person test ---------- */
let humanMatcher = null;
async function matcher() { if (humanMatcher !== null) return humanMatcher; try { await loadScript(BASE + '/human/human.js'); humanMatcher = new (HumanCtor())({ backend: 'cpu' }).match; } catch (_) { humanMatcher = false; } return humanMatcher; }
const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };
const simFn = (model, m) => model === 'faceapi' ? (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return 1 - Math.sqrt(s) / 1.2; } : (m && m.similarity ? (a, b) => m.similarity(a, b) : (a, b) => cosine(a, b) - 0.2);
const THRESH = { strict: 0.7, balanced: 0.6, loose: 0.5 };

/* ---------- scanning ---------- */
const state = { running: false, stop: false, done: 0, total: 0, error: '' };
let peopleCache = null;
const api = (body) => PZC.api('vision.php', { body });
async function previewBitmap(url) { const r = await fetch(url); if (!r.ok) throw new Error('preview'); return createImageBitmap(await r.blob()); }

async function scanLibrary(opts) {
  const o = opts || {}, models = Object.assign({ centernet: true, nanodet: true, faceapi: true }, o.models || {});
  if (state.running) return;
  Object.assign(state, { running: true, stop: false, done: 0, total: 0, error: '' });
  const pend = [], petTags = {};
  const flush = async () => {
    while (pend.length) { try { await api({ action: 'scans', items: pend.splice(0, 200) }); } catch (_) {} }
    if (o.autoTag) for (const [sp, ids] of Object.entries(petTags)) while (ids.length) { try { await PZC.api('bulk.php', { body: { action: 'add_tags', file_ids: ids.splice(0, 200), tags: [sp] } }); } catch (_) {} }
  };
  try {
    for (const n of ORDER) if (models[n]) await getEngine(n);                               // load everything first so we know which models are alive
    const want = ORDER.filter((n) => models[n] && live[n]);
    if (!want.length) throw new Error('No face or animal model could be loaded. Check that the vendor folder is uploaded to your CDN. ' + ORDER.map((n) => n + ': ' + (status[n] || '—')).join(' · '));
    let cursor = '';
    for (;;) {
      if (state.stop) break;
      const r = await PZC.api('browse.php', { method: 'GET', query: { scope: 'all', type: 'media', sort: 'added', dir: 'desc', limit: 60, cursor } });
      if (!cursor) state.total = r.total || 0;
      for (const f of r.files) {
        if (state.stop) break;
        state.done++; if (o.onProgress) o.onProgress(state.done, state.total);
        if (!f.preview_url) continue;
        const rec = await idb.get('scans', f.id);
        if (rec && rec.v === DATA_V && want.every((n) => (rec.eng || []).includes(n))) continue;
        try {
          const bmp = await previewBitmap(f.preview_url), res = await analyze(bmp, models); if (bmp.close) bmp.close();
          await idb.put('scans', { id: f.id, v: DATA_V, m: res.m, t: Date.now(), eng: res.used, faces: res.faces, pets: res.pets });
          pend.push({ id: f.id, f: res.faces.length, p: res.pets.map((p) => p.l) });
          res.pets.forEach((p) => { (petTags[p.l] = petTags[p.l] || []).push(f.id); });
        } catch (e) { state.error = e.message; if (/No face or animal/.test(e.message)) throw e; }
        if (pend.length >= 100) await flush();
        await new Promise((res) => setTimeout(res, 0));
      }
      cursor = r.next_cursor || '';
      if (!r.has_more || !cursor) break;
    }
    await flush();
    peopleCache = null; await syncPeople(o.strict);
  } catch (e) { state.error = e.message; try { await flush(); } catch (_) {} throw e; }
  finally { state.running = false; peopleCache = null; }
}

/* ---------- grouping ---------- */
async function getNames() { const r = await idb.get('meta', 'names'); return (r && r.map) || {}; }
async function setName(key, name) { const map = await getNames(); if (name) map[key] = name; else delete map[key]; await idb.put('meta', { k: 'names', map }); peopleCache = null; }
async function buildPeople(strictness) {
  const key = strictness || 'balanced';
  if (peopleCache && peopleCache.key === key) return peopleCache.data;
  const scans = (await idb.all('scans')).sort((a, b) => a.id - b.id), names = await getNames(), m = await matcher(), clusters = [];
  for (const sc of scans) {
    const sim = simFn(sc.m, m), thr = THRESH[key] - (sc.m === 'faceapi' ? 0.1 : 0);
    (sc.faces || []).forEach((f, i) => {
      if (!f.e || f.s < 0.5) return;
      let best = null, bs = -1;
      for (const c of clusters) { if (c.m !== sc.m) continue; const s = sim(f.e, c.c); if (s > bs) { bs = s; best = c; } }
      const mem = { fid: sc.id, i, b: f.b };
      if (best && bs >= thr) { best.members.push(mem); const n = best.members.length; for (let k = 0; k < best.c.length; k++) best.c[k] += (f.e[k] - best.c[k]) / n; }
      else clusters.push({ m: sc.m, c: Float32Array.from(f.e), members: [mem] });
    });
  }
  const people = clusters.map((c) => { const rep = c.members.reduce((a, b) => (b.b[2] * b.b[3] > a.b[2] * a.b[3] ? b : a)), anchor = c.members[0].fid + ':' + c.members[0].i; return { key: anchor, name: names[anchor] || '', photos: [...new Set(c.members.map((x) => x.fid))], rep }; })
    .filter((p) => p.photos.length >= 2).sort((a, b) => b.photos.length - a.photos.length);
  const data = { people, scanned: scans.length }; peopleCache = { key, data }; return data;
}
async function syncPeople(strictness) {
  const d = await buildPeople(strictness);
  await api({ action: 'people', people: d.people.slice(0, 300).map((p) => ({ key: p.key, name: p.name, rep: { fid: p.rep.fid, b: p.rep.b }, photos: p.photos.slice(0, 2000) })) });
}
const summary = () => PZC.api('vision.php', { method: 'GET', query: { mode: 'summary' } });
async function crop(url, box) {
  const bmp = await previewBitmap(url), W = bmp.width, H = bmp.height, cx = (box[0] + box[2] / 2) * W, cy = (box[1] + box[3] / 2) * H, side = Math.max(box[2] * W, box[3] * H) * 1.6;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  c.getContext('2d').drawImage(bmp, Math.max(0, cx - side / 2), Math.max(0, cy - side / 2), Math.min(side, W), Math.min(side, H), 0, 0, 96, 96);
  if (bmp.close) bmp.close(); return c.toDataURL('image/jpeg', 0.8);
}
async function clearAll() { await idb.clear('scans'); await idb.clear('meta'); peopleCache = null; try { await api({ action: 'clear' }); } catch (_) {} }
async function info() { let n = 0; try { n = await idb.count('scans'); } catch (_) {} return { scanned: n, status: Object.assign({}, status), running: state.running, error: state.error }; }

window.PZCVision = { scanLibrary, buildPeople, syncPeople, summary, crop, setName, clearAll, info, stop: () => { state.stop = true; }, state, LABELS, ORDER, supported: () => !!(window.indexedDB && window.createImageBitmap) };
})();
