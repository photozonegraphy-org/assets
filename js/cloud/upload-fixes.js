/**
 * PhotoZone Cloud — upload fixes (load AFTER pzc-core.js, preview-gen.js and uploader.js)
 *  1. Order: files keep the order the person selected them in (page1, page2 …), in the grid and in shares. Files with no capture date get a date one second apart,
 *     first selected = newest, so the "newest first" sort shows them in selection order.
 *  2. Thumbnails: if a video or phone picture gives no preview (background tab, slow seek, HEIC), a second, more patient method is tried.
 */
(function () {
'use strict';
const U = window.PZCUploader, P = window.PZCPreview, PZC = window.PZC; if (!U || !PZC) return;
const enq = U.enqueue;
U.enqueue = async function (files, folderId) {
  const before = U.items.length, base = Date.now(), res = await enq.call(U, files, folderId);
  U.items.slice(before).forEach((it, i) => { const synthetic = PZC.localDateTime ? PZC.localDateTime(new Date(base - i * 1000)) : null; let real = it.takenAt || null;
    Object.defineProperty(it, 'takenAt', { configurable: true, enumerable: true, get() { return real || synthetic; }, set(v) { real = v; } }); });
  return res;
};
if (P && P.generate) {
  const gen = P.generate.bind(P);
  const grabVideo = (file) => new Promise((resolve) => {
    const v = document.createElement('video'), url = URL.createObjectURL(file); let done = false;
    const finish = (b) => { if (done) return; done = true; clearTimeout(kill); URL.revokeObjectURL(url); v.removeAttribute('src'); try { v.load(); } catch (_) {} resolve(b); }, kill = setTimeout(() => finish(null), 30000);
    const draw = () => { try { if (!v.videoWidth || v.readyState < 2) return; const s = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => finish(b), 'image/png'); } catch (_) { finish(null); } };
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = isFinite(v.duration) && v.duration > 2 ? Math.min(1, v.duration / 3) : 0; } catch (_) {} });
    v.addEventListener('seeked', draw); v.addEventListener('loadeddata', () => setTimeout(draw, 1500)); v.addEventListener('canplay', () => setTimeout(draw, 1800)); v.addEventListener('error', () => finish(null));
    v.src = url; v.play().then(() => v.pause()).catch(() => {});
  });
  const grabImage = (file) => new Promise((resolve) => { const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { try { const s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob((b) => { URL.revokeObjectURL(url); resolve(b); }, 'image/png'); } catch (_) { URL.revokeObjectURL(url); resolve(null); } };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); }; img.src = url; });
  P.generate = async function (file, category, orient) {
    let r = await gen(file, category, orient); if (r || (category !== 'video' && category !== 'image')) return r;
    const frame = await (category === 'video' ? grabVideo(file) : grabImage(file)); return frame ? gen(frame, 'image', 1) : null;
  };
}
})();
