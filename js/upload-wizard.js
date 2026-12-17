/**
 * upload-wizard.js  (PhotoZone Graphy)  "Upload a photo, step by step"   v2  (complete replacement)
 *
 * Upload to:  https://cdn.photozonegraphy.com/js/upload-wizard.js
 *   <script src="https://cdn.photozonegraphy.com/js/upload-wizard.js" defer></script>
 * Include site-wide (profile page, navbar pages). Needs auth/upload-wizard-ajax.php.
 *
 * It NEVER opens by itself. It opens only when someone clicks a link to /upload_image (or any element with
 * data-pzg-upload), or when code calls PZGUploadWizard.open(). Ctrl/Cmd/Shift/middle-click and target=_blank still
 * go to the full page, and the wizard always offers "Use the full page". On /upload_image itself it does nothing.
 *
 * Steps: Photo > Title (+PhotoZone AI) > Categories > Tags > Details (location, camera, monthly awards) > Review
 * Same rules as the upload page: limits and sizes come from get_upload_quota (nothing hardcoded here), a 38 KB
 * thumbnail is made on the device, the safety check runs once at submit (the server decides if this account needs one),
 * PhotoZone AI reads the optimized main photo. Drafts use the same localStorage key as the upload page.
 *
 * API     PZGUploadWizard.open()
 * EVENTS  window 'pzg:upload-wizard' -> shown | submitted | dismissed
 */
(function () {
  'use strict';

  if (window.__pzgUploadWizardLoaded) return;
  window.__pzgUploadWizardLoaded = true;
  if (window.top !== window.self) return;

  var MB = 1048576;
  var CONFIG = {
    initUrl: '/auth/upload-wizard-ajax.php',
    uploadPage: '/upload_image',
    workerUrl: 'https://img.photozonegraphy.com',
    logoUrl: 'https://img.photozonegraphy.com/assets/dark_logo.png',
    imageUrl: 'https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp',
    libs: {
      cropperJs: 'https://cdn.photozonegraphy.com/vendor/cropperjs/1.6.2/cropper.min.js',
      cropperCss: 'https://cdn.photozonegraphy.com/vendor/cropperjs/1.6.2/cropper.min.css',
      exifreader: 'https://cdn.photozonegraphy.com/vendor/exifreader/4.41.3/exif-reader.js',
      exifr: 'https://cdn.photozonegraphy.com/vendor/exifr/7.1.3/full.umd.js',
      piexif: 'https://cdn.photozonegraphy.com/vendor/piexifjs/1.0.6/piexif.js'
    },
    defaultMaxBytes: 20 * MB,
    maxDimension: 4000,
    thumbMax: 38 * 1024,
    draftKey: 'pzg_upload_drafts',
    maxDrafts: 3,
    aiKey: 'pzg_gensoki_settings',
    catCacheKey: 'pzg_tags_categories_cache',
    catCacheTtl: 4 * 60 * 60 * 1000
  };

  var STEPS = [
    { k: 'photo', label: 'Photo' }, { k: 'title', label: 'Title' }, { k: 'cats', label: 'Categories' },
    { k: 'tags', label: 'Tags' }, { k: 'extras', label: 'Details' }, { k: 'review', label: 'Review' }
  ];
  var PHASES = ['Checking your limits', 'Checking for duplicates', 'Checking your photo', 'Uploading your photo', 'Saving the details'];

  // Same descriptions as the upload page's "Which category?" guide.
  var CAT_HELP = {
    "Portrait": "A person or small group is the clear main subject — face and expression are the focus.",
    "Landscape": "Wide natural scenery — fields, hills, coastlines, general outdoor views.",
    "Street": "Candid, unposed moments of everyday life shot in public spaces.",
    "Wildlife": "Wild animals in their natural habitat — birds, mammals, reptiles, insects.",
    "Astrophotography": "Night sky subjects — stars, the Milky Way, planets, the moon, star trails.",
    "Abstract": "Shape, color, pattern or texture matter more than a recognizable subject.",
    "Macro": "Extreme close-up photography revealing fine detail.",
    "Architecture": "Buildings and structures are the subject — exteriors, interiors, details.",
    "Fashion": "Clothing, styling, or a model is the intentional focus.",
    "Food": "Dishes, ingredients, or drinks styled or photographed as the main subject.",
    "Sports": "Athletes or sporting events in action.",
    "Travel": "A place, culture, or experience encountered while traveling.",
    "Underwater": "Shot below the water's surface.",
    "Aerial / Drone": "Shot from an elevated or drone viewpoint.",
    "Night Photography": "Shot after dark, lit mainly by ambient or artificial night light.",
    "Black and White": "Monochrome as a deliberate creative choice.",
    "Documentary": "An unstaged, real-world story or situation.",
    "Fine Art": "Created mainly as creative expression rather than to record something literally.",
    "Wedding": "Any moment from a wedding day.",
    "Event": "A gathering or occasion other than a wedding — concerts, festivals, conferences.",
    "Product": "A commercial product is the deliberate subject.",
    "Nature": "Natural-world subjects that aren't specifically wildlife, landscape or macro.",
    "Seascape": "The ocean or sea itself is the main subject.",
    "Mountain Landscape": "Mountains, peaks or alpine terrain dominate the frame.",
    "Urban Landscape": "A city or built environment as a wide scene.",
    "Panorama": "A wide-format image showing a much broader field of view.",
    "Minimalism": "Very few elements, deliberate empty space.",
    "Conceptual": "Built around an idea or metaphor rather than a literal scene.",
    "Environmental Portrait": "A person shown in a setting that says something about who they are.",
    "Studio Portrait": "A portrait shot in a controlled studio with deliberate lighting.",
    "Photojournalism": "A real news-worthy or socially significant moment, unposed and unaltered.",
    "Travel Portrait": "A portrait of a person encountered while traveling.",
    "Concert Photography": "Live music performance — artists on stage, crowd energy.",
    "Real Estate": "Interior or exterior of a property, shot to show the space itself.",
    "Still Life": "An arranged, non-living subject composed deliberately.",
    "Automotive": "Cars, motorcycles or other vehicles are the deliberate subject.",
    "Long Exposure": "A slow shutter used deliberately to blur motion.",
    "Monochrome": "Single-color tonal treatment as a deliberate stylistic choice.",
    "Other": "Doesn't clearly fit any category above — use sparingly."
  };

  /* ---------------- small utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a); }, ms); }; }
  function slugify(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').substring(0, 50);
  }
  function fmtSize(b) {
    b = Number(b) || 0;
    return b >= 1024 * MB ? (b / (1024 * MB)).toFixed(1) + ' GB' : (b >= MB ? (b / MB).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  }
  function todayStamp() { var d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function humanDate() { return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }
  function levenshtein(a, b) {
    var m = [], i, j;
    for (i = 0; i <= b.length; i++) m[i] = [i];
    for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++)
      m[i][j] = b[i - 1] === a[j - 1] ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
    return m[b.length][a.length];
  }
  function fuzzy(list, q) {
    if (!q || !q.trim()) return list;
    q = q.toLowerCase().trim();
    var a = [], b = [], c = [];
    list.forEach(function (it) {
      var l = it.toLowerCase();
      if (l.indexOf(q) === 0) a.push(it); else if (l.indexOf(q) > -1) b.push(it); else if (levenshtein(l, q) <= 2) c.push(it);
    });
    return a.concat(b, c);
  }
  function getJson(url) {
    return fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); });
  }
  function postForm(url, fd) {
    return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' });
  }
  function loadScript(src, test) {
    return new Promise(function (resolve) {
      if (test()) { resolve(true); return; }
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { resolve(!!test()); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }
  function ensureCropper() {
    if (!window.Cropper && !document.getElementById('pzu-cropper-css')) {
      var l = document.createElement('link'); l.id = 'pzu-cropper-css'; l.rel = 'stylesheet'; l.href = CONFIG.libs.cropperCss;
      document.head.appendChild(l);
    }
    return loadScript(CONFIG.libs.cropperJs, function () { return !!window.Cropper; });
  }

  /* ---------------- image helpers (same rules as upload_image.js) ---------------- */
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Image load failed')); };
      img.src = url;
    });
  }
  function compressToWebP(file, targetBytes, dimsOut) {
    return loadImage(file).then(function (img) {
      var w = img.naturalWidth, h = img.naturalHeight, max = CONFIG.maxDimension;
      if (w > max || h > max) { var r = Math.min(max / w, max / h); w = Math.round(w * r); h = Math.round(h * r); }
      if (dimsOut) { dimsOut.width = w; dimsOut.height = h; }
      var canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
      return new Promise(function (resolve, reject) {
        var q = 0.92, guard = 0;
        (function step() {
          canvas.toBlob(function (b) {
            if (!b) { reject(new Error('Image processing failed')); return; }
            if (b.size > targetBytes && guard++ < 14 && q > 0.5) { q = Math.max(0.5, q - 0.08); step(); return; }
            resolve(b);
          }, 'image/webp', q);
        })();
      });
    });
  }
  // Thumbnail: under ~38 KB, never watermarked. Also what the safety check looks at.
  function makeThumb(file) {
    return loadImage(file).then(function (img) {
      var sides = [640, 576, 512, 448, 384, 320, 256, 192], i = 0;
      function attempt() {
        var sc = Math.min(1, sides[i] / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
        return new Promise(function (resolve, reject) {
          var q = 0.82;
          (function step() {
            c.toBlob(function (b) {
              if (!b) { reject(new Error('Thumbnail failed')); return; }
              if (b.size > CONFIG.thumbMax && q > 0.45) { q = Math.max(0.45, q - 0.08); step(); return; }
              resolve({ blob: b, w: w, h: h });
            }, 'image/webp', q);
          })();
        }).then(function (r) { if (r.blob.size > CONFIG.thumbMax && i < sides.length - 1) { i++; return attempt(); } return r; });
      }
      return attempt();
    });
  }
  function stripExifViaCanvas(file) {
    return loadImage(file).then(function (img) {
      var canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (b) { if (!b) reject(new Error('EXIF strip failed')); else resolve(b); }, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.98);
      });
    });
  }
  function normCam(make, model, lens) {
    make = (make || '').toString().trim(); model = (model || '').toString().trim(); lens = (lens || '').toString().trim();
    var cam = model;
    if (make && model && model.toLowerCase().indexOf(make.toLowerCase()) < 0) cam = make + ' ' + model;
    else if (make && !model) cam = make;
    return { camera: cam.trim(), lens: lens };
  }
  function readExif(file) {
    var L = CONFIG.libs;
    function tryReader() {
      return loadScript(L.exifreader, function () { return typeof ExifReader !== 'undefined'; }).then(function (ok) {
        if (!ok) return null;
        return ExifReader.load(file, { expanded: true }).then(function (tags) {
          var e = tags.exif || tags, g = function (t) { return t && (t.description != null ? t.description : t.value); };
          var mk = g(e.Make), md = g(e.Model), ln = g(e.LensModel) || g(e.Lens) || g(e.LensInfo) || g(e['Lens Model']);
          return (mk || md || ln) ? normCam(mk, md, ln) : null;
        }).catch(function () { return null; });
      });
    }
    function tryExifr() {
      return loadScript(L.exifr, function () { return typeof exifr !== 'undefined'; }).then(function (ok) {
        if (!ok) return null;
        return exifr.parse(file, { tiff: true, ifd0: true, exif: true, gps: false, xmp: false, icc: false, jfif: false, iptc: false }).then(function (o) {
          if (!o) return null;
          var ln = o.LensModel || o.LensInfo || o.Lens;
          return (o.Make || o.Model || ln) ? normCam(o.Make, o.Model, ln) : null;
        }).catch(function () { return null; });
      });
    }
    function tryPiexif() {
      if (!/jpe?g$/i.test(file.name) && file.type !== 'image/jpeg') return Promise.resolve(null);
      return loadScript(L.piexif, function () { return typeof piexif !== 'undefined'; }).then(function (ok) {
        if (!ok) return null;
        return new Promise(function (resolve) {
          var fr = new FileReader();
          fr.onload = function () {
            try {
              var o = piexif.load(fr.result), z = o['0th'] || {}, x = o['Exif'] || {};
              var mk = z[piexif.ImageIFD.Make], md = z[piexif.ImageIFD.Model], ln = x[piexif.ExifIFD.LensModel];
              resolve((mk || md || ln) ? normCam(mk, md, ln) : null);
            } catch (e) { resolve(null); }
          };
          fr.onerror = function () { resolve(null); };
          fr.readAsBinaryString(file);
        });
      });
    }
    var has = function (r) { return r && (r.camera || r.lens); };
    return tryReader().then(function (r) { return has(r) ? r : tryExifr(); }).then(function (r) { return has(r) ? r : tryPiexif(); }).then(function (r) { return has(r) ? r : null; });
  }


  // ---- every EXIF / XMP / IPTC / ICC field, for the server's private records (the uploaded files carry none of it) ----
  function pzExifSafe(v, depth) {
    if (v == null) return v;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v.toISOString();
    if (typeof v === 'string') return v.length > 1500 ? v.slice(0, 1500) + '…' : v;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'boolean') return v;
    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) return '[binary ' + (v.byteLength || v.length || 0) + ' bytes]';
    if (depth > 5) return '[nested]';
    if (Array.isArray(v)) return v.slice(0, 200).map(function (x) { return pzExifSafe(x, depth + 1); });
    if (typeof v === 'object') { var o = {}, n = 0; for (var k in v) { if (n++ > 400) break; o[k] = pzExifSafe(v[k], depth + 1); } return o; }
    return null;
  }
  async function readExifFull(file) {
    if (!file) return null;
    await loadScript(CONFIG.libs.exifr, function () { return typeof exifr !== 'undefined'; });
    if (!window.exifr || !window.exifr.parse) return null;
    try {
      var raw = await window.exifr.parse(file, { tiff: true, ifd0: true, ifd1: true, exif: true, gps: true, interop: true, makerNote: true, userComment: true, xmp: true, icc: true, iptc: true, jfif: true, ihdr: true, mergeOutput: false, translateKeys: true, translateValues: true, reviveValues: true, sanitize: true, silentErrors: true });
      if (!raw) return null;
      var out = pzExifSafe(raw, 0);
      if (JSON.stringify(out).length > 200000) {
        Object.keys(out).filter(function (k) { return ['ifd0', 'exif', 'gps'].indexOf(k) < 0; })
          .sort(function (a, b) { return JSON.stringify(out[b]).length - JSON.stringify(out[a]).length; })
          .some(function (k) { delete out[k]; return JSON.stringify(out).length <= 200000; });
      }
      return Object.keys(out).length ? out : null;
    } catch (e) { return null; }
  }

  /* ---------------- drafts (same key + shape as the upload page) ---------------- */
  function getDrafts() { try { var r = localStorage.getItem(CONFIG.draftKey); return r ? JSON.parse(r) : []; } catch (e) { return []; } }
  function setDrafts(d) { try { localStorage.setItem(CONFIG.draftKey, JSON.stringify(d)); } catch (e) { /* full or blocked */ } }
  function loadAiSettings() {
    var d = { altText: true, captions: true, tags: true, categories: true };
    try { var r = localStorage.getItem(CONFIG.aiKey); if (r) return Object.assign(d, JSON.parse(r)); } catch (e) { /* defaults */ }
    return d;
  }

  /* ---------------- styles ---------------- */
  var CSS = `
.pzu-overlay{position:fixed;inset:0;z-index:99985;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(16,22,34,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .3s ease;
  font-family:"Manrope",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
.pzu-overlay *,.pzu-overlay *::before,.pzu-overlay *::after{box-sizing:border-box;}
.pzu-overlay [hidden]{display:none !important;}
.pzu-overlay.pzu-in{opacity:1;}
.pzu-card{position:relative;display:grid;grid-template-columns:330px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;max-width:980px;height:min(92vh,780px);background:#fff;color:#121620;border-radius:22px;overflow:hidden;outline:none;
  box-shadow:0 0 0 1px rgba(18,22,32,.06),0 1px 2px rgba(18,22,32,.04),0 30px 70px -20px rgba(18,28,50,.45);transform:translateY(16px) scale(.985);opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s ease;}
.pzu-overlay.pzu-in .pzu-card{transform:none;opacity:1;}
.pzu-close{position:absolute;top:14px;right:14px;z-index:6;width:34px;height:34px;border:0;border-radius:50%;background:#f1f4f9;color:#566072;display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s ease,color .15s ease;}
.pzu-close:hover{background:#e6ebf3;color:#121620;}
.pzu-close svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}

.pzu-visual{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:26px;background:#0f1420 url(__IMG__) center top/cover no-repeat;}
.pzu-visual::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(10,16,30,.25) 0%,rgba(10,16,30,0) 26%,rgba(10,16,30,.9) 100%);}
.pzu-visual.pzu-has{background:#0b1020;}
.pzu-visual.pzu-has::before{background:linear-gradient(180deg,rgba(10,16,30,.35) 0%,rgba(10,16,30,0) 22%,rgba(10,16,30,0) 70%,rgba(10,16,30,.75) 100%);}
.pzu-logo{position:absolute;top:24px;left:24px;z-index:3;display:block;height:24px;width:auto;max-width:150px;box-sizing:content-box;background:#fff;padding:7px 12px;border-radius:999px;box-shadow:0 2px 10px rgba(10,16,30,.2);}
.pzu-prev{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:0;padding:64px 14px 54px;}
.pzu-vcap{position:relative;z-index:2;color:#fff;font-size:12px;font-weight:600;text-shadow:0 1px 8px rgba(10,16,30,.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.pzu-tips{position:relative;z-index:2;color:#fff;text-shadow:0 1px 8px rgba(10,16,30,.55);}
.pzu-tips p{margin:0 0 12px;font-size:15px;font-weight:800;letter-spacing:-.01em;}
.pzu-tips ul{margin:0;padding:0;list-style:none;display:grid;gap:10px;}
.pzu-tips li{display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.45;font-weight:600;}
.pzu-tips svg{flex:none;width:16px;height:16px;margin-top:1px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}

.pzu-body{position:relative;display:flex;flex-direction:column;min-height:0;min-width:0;}
.pzu-head{flex:none;padding:26px 40px 0;}
.pzu-scroll{flex:1;min-height:0;overflow-y:scroll;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 30px 0 40px;}
.pzu-scroll::-webkit-scrollbar{width:10px;}
.pzu-scroll::-webkit-scrollbar-track{background:#f1f4f9;border-radius:99px;margin:4px 0;}
.pzu-scroll::-webkit-scrollbar-thumb{background:#b4c1d6;border-radius:99px;border:2px solid #f1f4f9;}
.pzu-scroll::-webkit-scrollbar-thumb:hover{background:#8fa2c2;}
@-moz-document url-prefix(){.pzu-scroll{scrollbar-width:thin;scrollbar-color:#b4c1d6 #f1f4f9;}}
.pzu-inner{width:100%;max-width:470px;margin:0 auto;padding:6px 0 18px;}
.pzu-foot{flex:none;padding:14px 40px 22px;border-top:1px solid #edf0f5;background:#fff;}
.pzu-foot-in{display:flex;align-items:center;gap:10px;width:100%;max-width:470px;margin:0 auto;}
.pzu-saved{margin-right:auto;font-size:12px;color:#7a8494;}
.pzu-head-in{max-width:470px;margin:0 auto;}
.pzu-progress{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 38px 2px 0;font-size:12.5px;font-weight:700;color:#566072;}
.pzu-fullbtn{background:none;border:0;padding:0;font:inherit;font-size:12px;font-weight:700;color:#2855a0;text-decoration:underline;text-underline-offset:2px;white-space:nowrap;cursor:pointer;}
.pzu-full{font-size:12px;font-weight:700;color:#2855a0;text-decoration:underline;text-underline-offset:2px;white-space:nowrap;}
.pzu-dots{display:flex;gap:6px;margin:0 0 4px;}
.pzu-dot{flex:1;height:16px;padding:6px 0;border:0;background:none;cursor:pointer;}
.pzu-dot:disabled{cursor:default;}
.pzu-dot::before{content:"";display:block;height:4px;border-radius:99px;background:#e6ebf3;transition:background .15s ease;}
.pzu-dot.pzu-done::before{background:#2855a0;}
.pzu-dot.pzu-cur::before{background:#8fb0e6;}
.pzu-dot.pzu-done.pzu-cur::before{background:#2855a0;box-shadow:0 0 0 2px #cfdcf3;}

.pzu-title{margin:10px 0 8px;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#0f1420;outline:none;}
.pzu-lede{margin:0 0 14px;font-size:14px;line-height:1.6;color:#4b5667;}
.pzu-lede strong{color:#121620;}
.pzu-lede a,.pzu-note a,.pzu-fine a{color:#2855a0;text-decoration:underline;text-underline-offset:2px;}
.pzu-error{display:none;margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f4cfcf;color:#a13434;font-size:13px;line-height:1.45;}
.pzu-error.pzu-show{display:block;}
.pzu-note{margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:12.5px;line-height:1.5;color:#4b5667;}
.pzu-note.pzu-warn{background:#fff8ec;border-color:#f3dfb8;color:#7a5410;}
.pzu-fine{margin:12px 0 0;font-size:11.5px;line-height:1.6;color:#7a8494;}
.pzu-state{display:flex;gap:10px;align-items:center;margin:0 0 12px;padding:11px 13px;border-radius:12px;background:#f1f7f3;border:1px solid #d9eadf;font-size:13px;color:#14402b;font-weight:600;}
.pzu-state.pzu-neutral{background:#f7f9fc;border-color:#e5eaf2;color:#4b5667;}
.pzu-state svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}
.pzu-state span{min-width:0;overflow-wrap:anywhere;}

.pzu-drop{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:34px 18px;margin:0 0 14px;border:1.5px dashed #c5cfdf;border-radius:18px;background:#fafbfd;cursor:pointer;transition:border-color .15s ease,background .15s ease;}
.pzu-drop:hover,.pzu-drop.pzu-over{border-color:#2855a0;background:#eef3fb;}
.pzu-drop.pzu-disabled{opacity:.5;pointer-events:none;}
.pzu-drop-ic{width:52px;height:52px;border-radius:50%;background:#eaf0fb;color:#2855a0;display:grid;place-items:center;margin-bottom:4px;}
.pzu-drop-ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
.pzu-drop b{font-size:15px;color:#0f1420;}
.pzu-drop span{font-size:13px;color:#6b7686;}
.pzu-badges{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:6px;}
.pzu-badges i{font-style:normal;padding:3px 9px;border-radius:999px;background:#eef1f6;font-size:11px;font-weight:700;color:#566072;}

.pzu-field{margin:0 0 14px;}
.pzu-field>label,.pzu-lab{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 6px;font-size:12.5px;font-weight:700;color:#121620;}
.pzu-lab small,.pzu-field>label small{font-weight:600;color:#7a8494;}
.pzu-input,.pzu-select,.pzu-textarea{display:block;width:100%;border:1px solid #d9dfe9;border-radius:12px;background:#fff;color:#121620;font:500 15px/1.4 "Manrope",system-ui,sans-serif;transition:border-color .15s ease,box-shadow .15s ease;}
.pzu-input,.pzu-select{height:44px;padding:0 14px;}
.pzu-textarea{padding:11px 14px;resize:vertical;min-height:84px;}
.pzu-textarea[readonly]{background:#f7f9fc;color:#4b5667;}
.pzu-input::placeholder,.pzu-textarea::placeholder{color:#a0a9b8;}
.pzu-input:focus,.pzu-select:focus,.pzu-textarea:focus{outline:none;border-color:#2855a0;box-shadow:0 0 0 3px rgba(40,85,160,.14);}

.pzu-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:0;border-radius:12px;padding:12px 18px;cursor:pointer;text-decoration:none;font:700 14px/1.2 "Manrope",system-ui,sans-serif;transition:background .15s ease,transform .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent;}
.pzu-primary{flex:1;background:#2855a0;color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 10px 22px -10px rgba(40,85,160,.7);}
.pzu-primary:hover:not(:disabled){background:#214a8f;transform:translateY(-1px);}
.pzu-primary:disabled{opacity:.5;cursor:default;box-shadow:none;}
.pzu-ghost{background:transparent;color:#566072;padding:12px 14px;}
.pzu-ghost:hover:not(:disabled){background:#f1f4f9;color:#121620;}
.pzu-soft{background:#eef3fb;color:#1d3f78;padding:10px 14px;font-size:13px;}
.pzu-soft:hover:not(:disabled){background:#e1eaf8;}
.pzu-danger{background:#fdeeee;color:#a13434;padding:10px 14px;font-size:13px;}
.pzu-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;}
.pzu-link{border:0;background:none;padding:2px 0;cursor:pointer;font:600 12.5px/1.4 "Manrope",system-ui,sans-serif;color:#2855a0;text-decoration:underline;text-underline-offset:2px;}

.pzu-quota{display:grid;grid-template-columns:repeat(auto-fit,minmax(136px,1fr));gap:10px;margin:0 0 16px;}
.pzu-qt{display:flex;align-items:center;gap:11px;min-width:0;padding:11px 12px;border:1px solid #e5eaf2;border-radius:14px;background:#fff;}
.pzu-ring{position:relative;flex:none;width:48px;height:48px;}
.pzu-ring svg{display:block;width:100%;height:100%;transform:rotate(-90deg);}
.pzu-ring circle{fill:none;stroke-width:5;}
.pzu-r0{stroke:#e6ebf3;}
.pzu-r1{stroke:#2855a0;stroke-linecap:round;}
.pzu-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;font-weight:800;color:#121620;}
.pzu-qt.pzu-near .pzu-r1{stroke:#c98a1b;}
.pzu-qt.pzu-fullq .pzu-r1{stroke:#c0392b;}
.pzu-qt.pzu-fullq .pzu-ring b{color:#c0392b;}
.pzu-qt div{min-width:0;}
.pzu-qt strong{display:block;font-size:12.5px;font-weight:700;color:#121620;line-height:1.3;}
.pzu-qt small{display:block;margin-top:1px;font-size:11.5px;color:#6b7686;line-height:1.35;}
.pzu-working{display:flex;align-items:center;gap:14px;margin:20px 0 14px;padding:16px;border:1px solid #e5eaf2;border-radius:16px;background:#f7f9fc;}
.pzu-working b{display:block;font-size:15px;font-weight:700;color:#121620;}
.pzu-working .pzu-spin{width:24px;height:24px;border-width:3px;flex:none;}
.pzu-working small{display:block;margin-top:2px;font-size:12.5px;color:#6b7686;}
.pzu-pbar{height:6px;border-radius:99px;background:#e6ebf3;overflow:hidden;}
.pzu-pbar i{display:block;height:100%;border-radius:99px;background:#2855a0;transition:width .5s ease;}
.pzu-bar-top{display:flex;justify-content:space-between;margin:0 0 5px;font-size:12px;font-weight:700;color:#566072;}
.pzu-bar{height:6px;border-radius:99px;background:#e6ebf3;overflow:hidden;}
.pzu-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2855a0,#4c86e0);}
.pzu-bar i.pzu-full{background:#c98a1b;}

.pzu-sw{position:relative;display:inline-block;flex:none;width:42px;height:24px;}
.pzu-sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1;}
.pzu-sw span{position:absolute;inset:0;border-radius:99px;background:#d4dae5;transition:background .15s ease;}
.pzu-sw span::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s ease;}
.pzu-sw input:checked+span{background:#2855a0;}
.pzu-sw input:checked+span::after{transform:translateX(18px);}
.pzu-sw input:disabled{cursor:default;}
.pzu-sw input:disabled+span{opacity:.5;}
.pzu-swrow{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;margin:0 0 12px;border:1px solid #e5eaf2;border-radius:14px;}
.pzu-swrow b{display:block;font-size:13.5px;color:#121620;}
.pzu-swrow small{display:block;margin-top:2px;font-size:12px;line-height:1.45;color:#6b7686;}

.pzu-pills{display:flex;flex-wrap:wrap;gap:7px;max-height:230px;overflow-y:auto;padding:2px 2px 4px;margin:0 0 12px;scrollbar-width:thin;}
.pzu-pill{padding:7px 12px;border:1px solid #d9dfe9;border-radius:999px;background:#fff;color:#121620;cursor:pointer;font:600 13px/1.2 "Manrope",system-ui,sans-serif;transition:background .12s ease,border-color .12s ease;}
.pzu-pill:hover{border-color:#b8c4d8;background:#f6f8fb;}
.pzu-pill[aria-pressed="true"]{border-color:#2855a0;background:#eef3fb;color:#1d3f78;}
.pzu-chips{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 12px;}
.pzu-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 8px 6px 12px;border:1px solid #c9d8f0;border-radius:999px;background:#eef3fb;color:#1d3f78;font:600 12.5px/1.2 "Manrope",system-ui,sans-serif;}
.pzu-chip button{border:0;background:none;padding:0 2px;cursor:pointer;color:#566072;font-size:15px;line-height:1;}
.pzu-empty{font-size:12.5px;color:#8a95a8;}
.pzu-hint{margin:0 0 12px;font-size:12.5px;line-height:1.5;color:#566072;min-height:19px;}
.pzu-count{margin:0 0 6px;font-size:12px;font-weight:700;color:#566072;}

.pzu-ai{margin:0 0 14px;padding:14px;border-radius:16px;background:linear-gradient(180deg,#f4f8ff,#eef4fd);border:1px solid #d8e4f6;}
.pzu-ai h3{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px;font-size:13px;font-weight:800;color:#1d3f78;}
.pzu-ai-set{margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #d8e4f6;display:grid;gap:8px;}
.pzu-ai-set label{display:flex;align-items:center;gap:9px;font-size:12.5px;color:#4b5667;cursor:pointer;}
.pzu-ai-set input{width:16px;height:16px;margin:0;accent-color:#2855a0;}
.pzu-status{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#4b5667;}
.pzu-status.pzu-ok{color:#1d6b43;font-weight:600;}
.pzu-status.pzu-bad{color:#a13434;}
.pzu-caps{display:grid;gap:7px;margin:10px 0 0;}
.pzu-cap{padding:10px 12px;border:1px solid #d9dfe9;border-radius:10px;background:#fff;font-size:13px;line-height:1.45;cursor:pointer;text-align:left;font-family:inherit;color:#121620;}
.pzu-cap:hover{border-color:#b8c4d8;}
.pzu-cap[aria-pressed="true"]{border-color:#2855a0;background:#eef3fb;}
.pzu-spin{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;animation:pzu-spin .8s linear infinite;}
.pzu-spin.pzu-dark{border-color:#dfe6f2;border-top-color:#2855a0;}
@keyframes pzu-spin{to{transform:rotate(360deg);}}

.pzu-res{display:grid;gap:4px;margin:0 0 10px;}
.pzu-res button{display:block;width:100%;text-align:left;padding:10px 12px;border:1px solid #e5eaf2;border-radius:10px;background:#fff;cursor:pointer;font:600 13px/1.4 "Manrope",system-ui,sans-serif;color:#121620;}
.pzu-res button:hover{background:#f6f8fb;border-color:#c9d2e0;}
.pzu-sub{margin:0 0 10px;font-size:12px;font-weight:700;color:#566072;}

.pzu-sum{border:1px solid #e5eaf2;border-radius:14px;margin:0 0 12px;overflow:hidden;}
.pzu-sumrow{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;border-bottom:1px solid #f0f3f8;}
.pzu-sumrow:last-child{border-bottom:0;}
.pzu-sumrow>div{flex:1;min-width:0;}
.pzu-sumrow small{display:block;font-size:11.5px;font-weight:700;color:#7a8494;letter-spacing:.03em;text-transform:uppercase;margin-bottom:2px;}
.pzu-sumrow p{margin:0;font-size:13.5px;line-height:1.45;color:#121620;overflow-wrap:anywhere;}
.pzu-sumrow button{flex:none;border:0;background:#f1f4f9;color:#1d3f78;border-radius:9px;padding:6px 11px;cursor:pointer;font:700 12px/1 "Manrope",system-ui,sans-serif;}
.pzu-thumb{flex:none;width:54px;height:54px;border-radius:10px;object-fit:cover;background:#eef1f6;}

.pzu-phases{margin:6px 0 14px;padding:0;list-style:none;display:grid;gap:10px;}
.pzu-phases li{display:flex;align-items:center;gap:11px;font-size:13.5px;color:#8a95a8;font-weight:600;}
.pzu-phases li.pzu-act{color:#121620;}
.pzu-phases li.pzu-ok{color:#1d6b43;}
.pzu-pi{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#eef1f6;}
.pzu-phases li.pzu-ok .pzu-pi{background:#def3e6;}
.pzu-pi svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;}
.pzu-big{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;margin:8px 0 14px;background:#def3e6;color:#1d6b43;}
.pzu-big.pzu-warn{background:#fdf0dc;color:#9a6412;}
.pzu-big svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}

.pzu-croplayer{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;background:#0b1020;}
.pzu-crop-wrap{flex:1;min-height:0;position:relative;}
.pzu-crop-wrap img{display:block;max-width:100%;}
.pzu-crop-bar{flex:none;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px;background:#fff;}
.pzu-crop-bar .pzu-btn{padding:9px 13px;font-size:13px;}
.pzu-crop-sp{flex:1;}
.pzu-overlay :focus-visible{outline:2px solid #2855a0;outline-offset:2px;}
body.pzu-lock{overflow:hidden;}

@media (max-width:860px){
  .pzu-card{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);max-width:540px;height:min(94vh,780px);}
  .pzu-visual{height:92px;padding:12px 18px;}
  .pzu-prev{padding:10px 10px 10px 130px;}
  .pzu-tips,.pzu-vcap{display:none;}
  .pzu-logo{top:14px;left:18px;}
  .pzu-head{padding:16px 22px 0;}
  .pzu-scroll{padding:0 12px 0 22px;}
  .pzu-foot{padding:12px 22px calc(14px + env(safe-area-inset-bottom));}
  .pzu-input,.pzu-select,.pzu-textarea{font-size:16px;}
}
@media (max-width:560px){
  .pzu-overlay{align-items:flex-end;padding:0;}
  .pzu-card{max-width:none;height:94vh;border-radius:22px 22px 0 0;transform:translateY(100%);}
  .pzu-title{font-size:21px;}
}
@media (prefers-reduced-motion:reduce){.pzu-overlay,.pzu-card{transition:none !important;}.pzu-spin{animation-duration:1.8s;}}
`.replace('__IMG__', CONFIG.imageUrl);

  function injectAssets() {
    if (!document.getElementById('pzu-styles')) {
      var st = document.createElement('style'); st.id = 'pzu-styles'; st.textContent = CSS; document.head.appendChild(st);
    }
    if (!document.querySelector('link[href*="family=Manrope"]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://cdn.photozonegraphy.com/css/fonts/manrope.css';
      document.head.appendChild(l);
    }
  }

  var ICON = {
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }

  /* ---------------- shared data (survives "Upload another" and re-opening) ---------------- */
  var M = { quota: null, cats: [], tags: [], themes: null };

  function maxUpload() { return (M.quota && M.quota.clientMax) || CONFIG.defaultMaxBytes; }
  function fetchQuota() {
    return getJson('/get_upload_quota').then(function (d) {
      if (d && d.success) M.quota = {
        special: !!d.special, dailyLimit: d.daily_limit, weeklyLimit: d.weekly_limit, usedToday: d.used_today, usedWeek: d.used_this_week,
        storageUsed: d.storage_used || 0, storageLimit: d.storage_limit || 0,
        clientMax: d.client_max_upload_bytes || CONFIG.defaultMaxBytes,
        ceiling: d.main_ceiling_bytes || d.compress_target_bytes || 3 * MB
      };
    }).catch(function () { /* non-critical */ });
  }
  function fetchCats() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CONFIG.catCacheKey) || 'null');
      if (c && c.expiresAt > Date.now() && Array.isArray(c.tags) && Array.isArray(c.categories)) { M.tags = c.tags; M.cats = c.categories; return Promise.resolve(); }
    } catch (e) { /* fall through */ }
    return getJson('/get_tags_categories').then(function (d) {
      if (d && d.success) {
        M.tags = d.tags || []; M.cats = d.categories || [];
        try { sessionStorage.setItem(CONFIG.catCacheKey, JSON.stringify({ tags: M.tags, categories: M.cats, expiresAt: Date.now() + CONFIG.catCacheTtl })); } catch (e) { /* ignore */ }
      }
    }).catch(function () { /* non-critical */ });
  }
  function fetchThemes() {
    return getJson('/get_monthly_themes').then(function (d) {
      if (d && d.success) M.themes = { list: d.themes || [], label: d.month_label || '', used: d.used_this_month || 0, limit: d.monthly_limit || 3 };
    }).catch(function () { /* non-critical */ });
  }

  /* ---------------- wizard ---------------- */
  var isOpen = false;

  function emit(action) {
    try { window.dispatchEvent(new CustomEvent('pzg:upload-wizard', { detail: { action: action } })); } catch (e) { /* old browsers */ }
  }

  function start(user) {
    injectAssets();

    var W, overlay, card, main, headEl, footEl, visual, fileInput, prevFocus = document.activeElement, closed = false;

    function freshW() {
      return {
        user: user, csrf: user.csrfToken, step: 0, mode: 'step',
        original: null, file: null, previewUrl: null, dims: null, cropped: false, cropper: null, cropUrl: null, aiBlob: null, exifFullP: null,
        exif: { camera: '', lens: '', detected: false, scanning: false }, strip: true, manualCam: '', manualLens: '',
        title: '', alt: '', altSource: 'manual', altAiOriginal: null, altEdit: false, captionOptions: [], captionAi: false, captionPick: -1,
        cats: [], tags: [], catQ: '', tagQ: '', catHint: '',
        loc: null, locQ: '', locResults: null, locRecent: null,
        monthlyOn: false, themeId: '',
        ai: { model:'M4', settings: loadAiSettings(), showSet: false, busy: false, status: '', statusType: '' },
        sub: { busy: false, idx: 0, dup: null, dupResolve: null, dupReject: null },
        nsfwAllowed: true, nsfwVerdict: null, nsfwSurety: null, safetyToken: null,
        draftId: null, draftSaved: false, info: '', quotaHit: false, result: null, aiLogIds: []
      };
    }
    W = freshW();

    var shell = document.createElement('div');
    shell.innerHTML =
      '<div class="pzu-overlay pzg-nudge-overlay" role="presentation"><div class="pzu-card" role="dialog" aria-modal="true" aria-labelledby="pzuTitle" tabindex="-1">' +
      '<button type="button" class="pzu-close" data-act="close" aria-label="Close">' + svg('x') + '</button>' +
      '<aside class="pzu-visual" id="pzuVisual"></aside>' +
      '<div class="pzu-body"><div class="pzu-head" id="pzuHead"></div><div class="pzu-scroll" id="pzuScroll"><div class="pzu-inner" id="pzuMain" aria-live="polite"></div></div><div class="pzu-foot" id="pzuFoot"></div></div>' +
      '<input type="file" id="pzuFile" accept="image/*,.heic,.heif,.avif,.tif,.tiff,.bmp,.gif,.webp" hidden>' +
      '</div></div>';
    overlay = shell.firstChild;
    card = overlay.querySelector('.pzu-card');
    main = overlay.querySelector('#pzuMain');
    headEl = overlay.querySelector('#pzuHead');
    footEl = overlay.querySelector('#pzuFoot');
    visual = overlay.querySelector('#pzuVisual');
    fileInput = overlay.querySelector('#pzuFile');
    var scrollEl = overlay.querySelector('#pzuScroll');

    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    var prevPad = document.body.style.paddingRight;
    document.body.appendChild(overlay);
    document.body.classList.add('pzu-lock');
    if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';
    isOpen = true;
    window.__pzgUploadWizardOpen = true;
    /* Settings > AI: the same choice on every upload page */
    getJson('/ai_settings').then(function (d) {
      if (!d || !d.success || !d.saved) return;
      ['altText', 'captions', 'tags', 'categories'].forEach(function (k) { W.ai.settings[k] = !!d.content[k]; });
      try { localStorage.setItem(CONFIG.aiKey, JSON.stringify(W.ai.settings)); } catch (e) { /* ignore */ }
      renderAi();
    }).catch(function () { /* keep the local choice */ });
    emit('shown');

    /* save_image.php starts a new security token after every successful upload, so the wizard asks for the current one. */
    function refreshCsrf() {
      return getJson(CONFIG.initUrl).then(function (u) {
        if (u && u.loggedIn && u.csrfToken) { user.csrfToken = u.csrfToken; W.csrf = u.csrfToken; }
      }).catch(function () { /* keep the old one */ });
    }

    /* ---- derived state ---- */
    function has(arr, v) { return arr.indexOf(v) > -1; }
    function quotaBlocked() {
      var q = M.quota;
      return W.quotaHit || !!(q && ((q.dailyLimit > 0 && q.usedToday >= q.dailyLimit) || (q.weeklyLimit > 0 && q.usedWeek >= q.weeklyLimit) || (q.storageLimit > 0 && q.storageUsed >= q.storageLimit)));
    }
    function themeLimitHit() { return !!(M.themes && M.themes.used >= M.themes.limit); }
    function canStep(i) {
      if (i === 0) return !!W.file && !quotaBlocked();
      if (i === 1) return W.title.trim().length > 0;
      if (i === 2) return W.cats.length > 0;
      if (i === 3) return W.tags.length > 0;
      if (i === 4) return !W.monthlyOn || !!W.themeId;
      return true;
    }
    function canGo(i) { for (var j = 0; j < i; j++) if (!canStep(j)) return false; return true; }
    function buildAlt(title) {
      var parts = [title || 'Untitled', 'Captured by ' + user.fullName];
      if (user.country) parts.push(user.country);
      parts.push(humanDate()); parts.push('PhotoZoneGraphy');
      return parts.join(' \u2014 ').substring(0, 1000);
    }
    function buildKey(title, firstCat) {
      return 'gallery-images/' + (slugify(title) || 'untitled') + '_' + (slugify(user.username) || 'photographer') + '_' + (slugify(firstCat) || 'general') + '_' + todayStamp() + '_' + (Math.floor(Math.random() * 900) + 100) + '.webp';
    }
    function camVal() { return (W.exif.detected && W.exif.camera) ? W.exif.camera : W.manualCam.trim(); }
    function lensVal() { return (W.exif.detected && W.exif.lens) ? W.exif.lens : W.manualLens.trim(); }

    /* ---- chrome ---- */
    function errBox() { return '<div class="pzu-error" id="pzuErr" role="alert"></div>'; }
    function showErr(m) { var e = main.querySelector('#pzuErr'); if (e) { e.textContent = m; e.classList.add('pzu-show'); try { e.scrollIntoView({ block: 'nearest' }); } catch (x) { /* ignore */ } } }
    function clearErr() { var e = main.querySelector('#pzuErr'); if (e) { e.textContent = ''; e.classList.remove('pzu-show'); } }
    function h2(t) { return '<h2 class="pzu-title" id="pzuTitle" tabindex="-1">' + t + '</h2>'; }

    function renderVisual() {
      var logo = '<img class="pzu-logo" src="' + CONFIG.logoUrl + '" alt="">';
      if (W.previewUrl) {
        visual.classList.add('pzu-has');
        visual.innerHTML = logo + '<img class="pzu-prev" src="' + esc(W.previewUrl) + '" alt="Preview of your photo"><div class="pzu-vcap">' + esc(W.original ? W.original.name : '') + '</div>';
      } else {
        visual.classList.remove('pzu-has');
        visual.innerHTML = logo + '<div class="pzu-tips"><p>A great upload</p><ul>' +
          '<li>' + svg('check') + '<span>Only your own original work</span></li>' +
          '<li>' + svg('check') + '<span>A clear title: it is your caption and what search engines show</span></li>' +
          '<li>' + svg('check') + '<span>At least one category and one tag so people can find it</span></li>' +
          '<li>' + svg('check') + '<span>Photos go to moderation before they appear in the gallery</span></li></ul></div>';
      }
      var lg = visual.querySelector('.pzu-logo');
      if (lg) lg.addEventListener('error', function () { lg.style.display = 'none'; });
    }
    function renderHead() {
      if (W.mode !== 'step') { headEl.innerHTML = ''; return; }
      var dots = '';
      for (var i = 0; i < STEPS.length; i++) {
        var done = i < W.step && canStep(i);
        dots += '<button type="button" class="pzu-dot ' + (done ? 'pzu-done ' : '') + (i === W.step ? 'pzu-cur' : '') + '" data-act="goto" data-i="' + i + '" aria-label="Step ' + (i + 1) + ': ' + STEPS[i].label + '"' + ((i === W.step || !canGo(i)) ? ' disabled' : '') + '></button>';
      }
      headEl.innerHTML = '<div class="pzu-head-in"><div class="pzu-progress"><span>Step ' + (W.step + 1) + ' of ' + STEPS.length + ' \u00b7 ' + STEPS[W.step].label + '</span>' +
        '<button type="button" class="pzu-fullbtn" data-act="fullpage">Upload on the full page</button></div><div class="pzu-dots">' + dots + '</div></div>';
    }
    function renderFoot() {
      if (W.mode !== 'step') { footEl.innerHTML = ''; footEl.hidden = true; return; }
      footEl.hidden = false;
      var last = W.step === STEPS.length - 1;
      footEl.innerHTML = '<div class="pzu-foot-in">' + (W.step > 0 ? '<button type="button" class="pzu-btn pzu-ghost" data-act="back">Back</button>' : '') +
        '<span class="pzu-saved" id="pzuSaved">' + (W.draftSaved ? 'Draft saved' : '') + '</span>' +
        '<button type="button" class="pzu-btn pzu-primary" id="pzuPrimary" data-act="' + (last ? 'submit' : 'next') + '">' + (last ? 'Submit to PhotoZone Graphy' : 'Next') + '</button></div>';
      refreshNav();
    }
    function refreshNav() {
      var p = footEl.querySelector('#pzuPrimary');
      if (p) p.disabled = W.step === STEPS.length - 1 ? (quotaBlocked() || W.sub.busy) : !canStep(W.step);
      if (W.mode === 'step') renderHead();
    }
    let entryLoad;
    function entryOptions(){
      if(W.mode!=='step'||![0,4,5].includes(W.step))return;
      const host=document.createElement('div');main.append(host);
      if(!entryLoad)entryLoad=window.PZEntry?Promise.resolve():new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://cdn.photozonegraphy.com/js/entry-sources.js?v=cloud2';
        script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
      entryLoad.then(()=>{
        if(!host.isConnected)return;
        PZEntry.chooser(host,W.contestChoice??={},quotaBlocked(),()=>[...W.cats,...W.tags]);
        if(!W.step&&!W.file&&!quotaBlocked())PZEntry.sources(host,handleFile);
      }).catch(()=>{entryLoad=null;host.textContent='Cloud and contest choices could not load. Try the full upload page.';});
    }
    function render(focusTitle) {
      renderVisual(); renderHead(); renderFoot();
      if (W.mode === 'step') {
        var v = [viewPhoto, viewTitle, function () { return viewPick('cat'); }, function () { return viewPick('tag'); }, viewExtras, viewReview][W.step];
        main.innerHTML = v();
      } else if (W.mode === 'submitting') main.innerHTML = viewSubmitting();
      else if (W.mode === 'blocked') main.innerHTML = viewBlocked();
      else if (W.mode === 'done') main.innerHTML = viewDone();
      else if (W.mode === 'discard') main.innerHTML = viewDiscard();
      scrollEl.scrollTop = 0;
      if (W.mode === 'step') {afterRender();entryOptions();}
      if (focusTitle !== false) { var t = main.querySelector('#pzuTitle'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }
    }
    function renderIfIdle() {
      var a = document.activeElement;
      if (a && main.contains(a) && /^(input|textarea|select)$/i.test(a.tagName)) return;
      if (W.mode === 'step' && !W.cropper) { var y = scrollEl.scrollTop; render(false); scrollEl.scrollTop = y; }
    }
    function afterRender() {
      if (W.step === 1) { updateTitleCount(); updateAltCount(); }
      if (W.step === 4 && W.locRecent === null) loadRecent();
    }

    /* ---- drafts ---- */
    var draftTimer = null;
    function scheduleDraft() { clearTimeout(draftTimer); draftTimer = setTimeout(saveDraft, 900); }
    function saveDraft() {
      if (closed || W.mode === 'done') return;
      var title = W.title.trim(), alt = W.alt.trim();
      if (!title && !alt && !W.cats.length && !W.tags.length) return;
      var drafts = getDrafts();
      var p = { id: W.draftId || ('draft_' + Date.now()), title: title, altText: alt, categories: W.cats.slice(), tags: W.tags.slice(), hasImage: !!W.original, imageName: W.original ? W.original.name : null, savedAt: Date.now() };
      W.draftId = p.id;
      var i = drafts.findIndex(function (d) { return d.id === p.id; });
      if (i >= 0) drafts[i] = p; else drafts.unshift(p);
      setDrafts(drafts.slice(0, CONFIG.maxDrafts));
      W.draftSaved = true;
      var s = footEl.querySelector('#pzuSaved'); if (s) s.textContent = 'Draft saved';
    }
    function draftsHtml() {
      var d = getDrafts();
      if (!d.length) return '';
      return '<div class="pzu-sub">Saved drafts</div><div class="pzu-sum">' + d.map(function (x) {
        return '<div class="pzu-sumrow"><div><p>' + esc(x.title || 'Untitled') + '</p><small style="text-transform:none;letter-spacing:0;">' + (x.categories || []).length + ' categories \u00b7 ' + (x.tags || []).length + ' tags</small></div>' +
          '<button type="button" data-act="draft-resume" data-id="' + esc(x.id) + '">Resume</button><button type="button" data-act="draft-del" data-id="' + esc(x.id) + '">Delete</button></div>';
      }).join('') + '</div><p class="pzu-fine">Drafts keep your text only. You\u2019ll choose the photo again.</p>';
    }
    function resumeDraft(id) {
      var d = getDrafts().filter(function (x) { return x.id === id; })[0];
      if (!d) return;
      W.draftId = d.id; W.title = d.title || ''; W.alt = d.altText || ''; W.cats = (d.categories || []).slice(); W.tags = (d.tags || []).slice();
      W.altSource = 'manual'; W.altAiOriginal = null;
      W.info = 'Draft restored' + (d.hasImage ? '. Choose ' + (d.imageName || 'your photo') + ' again to continue.' : '.');
      render();
    }

    /* ---- STEP 1: photo ---- */
    function limitNote() {
      var q = M.quota, m = 'You\u2019ve reached your upload limit.';
      if (q) {
        if (q.storageLimit > 0 && q.storageUsed >= q.storageLimit) m = 'You\u2019ve used all of your photo storage.';
        else if (q.weeklyLimit > 0 && q.usedWeek >= q.weeklyLimit) m = 'You\u2019ve reached your weekly upload limit (' + q.weeklyLimit + ').';
        else if (q.dailyLimit > 0 && q.usedToday >= q.dailyLimit) m = 'You\u2019ve reached your daily upload limit (' + q.dailyLimit + ').';
      }
      return '<div class="pzu-note pzu-warn">' + m + '</div>';
    }
    function quotaBars() {
      var q = M.quota;
      if (!q || q.special) return '';
      var C = 125.66;
      function tile(used, lim, title, sub, center) {
        var p = lim > 0 ? Math.min(1, used / lim) : 0, cls = used >= lim ? ' pzu-fullq' : (p >= 0.8 ? ' pzu-near' : '');
        return '<div class="pzu-qt' + cls + '"><span class="pzu-ring"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="pzu-r0" cx="24" cy="24" r="20"/><circle class="pzu-r1" cx="24" cy="24" r="20" stroke-dasharray="' + (p * C).toFixed(1) + ' ' + C + '"/></svg><b>' + center + '</b></span>' +
          '<div><strong>' + title + '</strong><small>' + sub + '</small></div></div>';
      }
      var t = '';
      if (q.dailyLimit > 0) t += tile(q.usedToday, q.dailyLimit, 'Today', q.usedToday + ' of ' + q.dailyLimit + ' used', Math.max(0, q.dailyLimit - q.usedToday));
      if (q.weeklyLimit > 0) t += tile(q.usedWeek, q.weeklyLimit, 'This week', q.usedWeek + ' of ' + q.weeklyLimit + ' used', Math.max(0, q.weeklyLimit - q.usedWeek));
      if (q.storageLimit > 0) t += tile(q.storageUsed, q.storageLimit, 'Storage', fmtSize(q.storageUsed) + ' of ' + fmtSize(q.storageLimit), Math.min(100, Math.round(q.storageUsed / q.storageLimit * 100)) + '%');
      return t ? '<div class="pzu-quota" aria-label="Your upload limits">' + t + '</div>' : '';
    }
    function viewPhoto() {
      var blocked = quotaBlocked(), h = h2(W.file ? 'Your photo' : 'Choose your photo') + errBox();
      if (W.info) { h += '<p class="pzu-note">' + esc(W.info) + '</p>'; W.info = ''; }
      if (!W.file) {
        h += '<p class="pzu-lede">Share only your finest captures. Photos go to our moderation team before they appear in the gallery.</p>' + (blocked ? limitNote() : '') +
          '<div class="pzu-drop' + (blocked ? ' pzu-disabled' : '') + '" id="pzuDrop" data-act="pick" role="button" tabindex="0"><div class="pzu-drop-ic">' + svg('upload') + '</div><b>Drop your photo here</b><span>or click to browse your captures</span>' +
          '<div class="pzu-badges"><i>JPEG</i><i>PNG</i><i>WEBP</i><i>HEIC</i><i>AVIF</i><i>TIFF</i><i>GIF</i><i>BMP</i><i>' + fmtSize(maxUpload()) + ' max</i></div></div>' + quotaBars() + draftsHtml();
        return h;
      }
      h += '<p class="pzu-lede">Crop it, swap it, or carry on. Nothing is uploaded until you submit at the end.</p>' +
        '<div class="pzu-state">' + svg('check') + '<span>' + esc(W.original.name) + (W.cropped ? ' (cropped)' : '') + ' \u00b7 ' + fmtSize(W.file.size) + (W.dims ? ' \u00b7 ' + W.dims.w + '\u00d7' + W.dims.h : '') + '</span></div>';
      if (W.exif.scanning) h += '<p class="pzu-note">Reading photo metadata\u2026</p>';
      else if (W.exif.detected) {
        h += '<div class="pzu-state pzu-neutral"><span>' + (W.exif.camera ? '<b>Camera</b> ' + esc(W.exif.camera) : '') + (W.exif.camera && W.exif.lens ? '<br>' : '') + (W.exif.lens ? '<b>Lens</b> ' + esc(W.exif.lens) : '') + '</span></div>' +
          '<div class="pzu-swrow"><div><b>Remove metadata from the photo file</b><small>On by default. Your camera details are always saved privately on our server; this only removes them from the photo file people can download.</small></div><label class="pzu-sw"><input type="checkbox" id="pzuStrip"' + (W.strip ? ' checked' : '') + '><span></span></label></div>';
      } else h += '<p class="pzu-note">No camera or lens metadata found in this photo. You can add it yourself on the Details step.</p>';
      h += (blocked ? limitNote() : '') + '<div class="pzu-row"><button type="button" class="pzu-btn pzu-soft" data-act="crop">Crop</button><button type="button" class="pzu-btn pzu-soft" data-act="pick">Choose another</button><button type="button" class="pzu-btn pzu-danger" data-act="remove">Remove</button></div>';
      return h;
    }
    function handleFile(f) {
      if (!f) return;
      var bad = function (m) { if (W.step !== 0) { W.step = 0; render(); } showErr(m); };
      if (/svg/i.test(f.type) || /\.svgz?$/i.test(f.name)) { bad('Please choose a photo, not a vector file.'); return; }
      if (f.type.indexOf('image/') !== 0 && !/\.(heic|heif|avif|tiff?|bmp|gif|jpe?g|png|webp)$/i.test(f.name)) { bad('Please choose a photo (JPEG, PNG, WEBP, HEIC, AVIF, TIFF, GIF or BMP).'); return; }
      if (f.size > maxUpload()) { bad('That file is too large. The maximum is ' + fmtSize(maxUpload()) + '.'); return; }
      loadImage(f).then(function (img) {
        if (closed) return;
        if (W.previewUrl) URL.revokeObjectURL(W.previewUrl);
        W.original = f; W.file = f; W.cropped = false; W.aiBlob = null; W.dims = { w: img.naturalWidth, h: img.naturalHeight };
        W.previewUrl = URL.createObjectURL(f);
        if (W.altAiOriginal !== null) W.alt = '';
        W.altAiOriginal = null; W.altSource = 'manual'; W.altEdit = false; W.captionOptions = []; W.captionAi = false; W.captionPick = -1;
        W.ai.status = ''; W.nsfwAllowed = true; W.nsfwVerdict = null; W.nsfwSurety = null; W.safetyToken = null; W.quotaHit = false;
        W.exif = { camera: '', lens: '', detected: false, scanning: true };
        W.exifFullP = readExifFull(f);   // everything, in the background
        W.step = 0; render();
        readExif(f).then(function (r) {
          if (closed || W.original !== f) return;
          W.exif = { camera: r ? r.camera : '', lens: r ? r.lens : '', detected: !!r, scanning: false };
          renderVisual(); if (W.mode === 'step' && W.step === 0) { renderIfIdle(); }
        });
      }).catch(function () { bad('Your browser can\u2019t open that image. Try another browser, or save it as JPEG or PNG first.'); });
    }
    function removeFile() {
      if (W.previewUrl) URL.revokeObjectURL(W.previewUrl);
      W.original = null; W.file = null; W.previewUrl = null; W.dims = null; W.cropped = false; W.strip = true; W.aiBlob = null;
      W.exif = { camera: '', lens: '', detected: false, scanning: false };
      W.nsfwAllowed = true; W.nsfwVerdict = null; W.nsfwSurety = null; W.safetyToken = null; W.quotaHit = false;
      W.mode = 'step'; W.step = 0; render();
    }

    /* ---- crop layer ---- */
    function openCrop() {
      if (!W.original || W.cropper || document.getElementById('pzuCrop')) return;
      var layer = document.createElement('div');
      layer.className = 'pzu-croplayer'; layer.id = 'pzuCrop';
      layer.innerHTML = '<div class="pzu-crop-wrap" id="pzuCropWrap" style="overflow:hidden"><img id="pzuCropImg" alt="Crop your photo"></div>' +
        '<div class="pzu-crop-bar"><button type="button" class="pzu-btn pzu-soft" data-act="crop-rot" data-d="-90">\u21ba Rotate</button><button type="button" class="pzu-btn pzu-soft" data-act="crop-rot" data-d="90">\u21bb Rotate</button>' +
        '<button type="button" class="pzu-btn pzu-soft" data-act="crop-zoom" data-d="0.1">+ Zoom</button><button type="button" class="pzu-btn pzu-soft" data-act="crop-zoom" data-d="-0.1">\u2212 Zoom</button><button type="button" class="pzu-btn pzu-soft" data-act="crop-reset">Reset</button>' +
        '<span class="pzu-crop-sp"></span><button type="button" class="pzu-btn pzu-ghost" data-act="crop-cancel">Cancel</button><button type="button" class="pzu-btn pzu-primary" style="flex:none" data-act="crop-apply">Apply crop</button></div>';
      card.appendChild(layer);
      W.cropUrl = URL.createObjectURL(W.original);
      ensureCropper().then(function (ok) {
        if (!document.getElementById('pzuCrop')) return;
        if (!ok) { closeCrop(); showErr('We couldn\u2019t load the crop tool. Check your connection and try again.'); return; }
        var img = layer.querySelector('#pzuCropImg');
        img.onload = function () {
          if (W.cropper) W.cropper.destroy();
          W.cropper = new window.Cropper(img, { viewMode: 1, dragMode: 'move', autoCropArea: 1, background: false, responsive: true, checkOrientation: true, zoomOnWheel: true, zoomOnTouch: true, wheelZoomRatio: 0.08, minCropBoxWidth: 40, minCropBoxHeight: 40, guides: true, center: true, highlight: true, toggleDragModeOnDblclick: false });
        };
        img.src = W.cropUrl;
      });
    }
    function closeCrop() {
      if (W.cropper) { try { W.cropper.destroy(); } catch (e) { /* ignore */ } W.cropper = null; }
      if (W.cropUrl) { URL.revokeObjectURL(W.cropUrl); W.cropUrl = null; }
      var l = document.getElementById('pzuCrop'); if (l && l.parentNode) l.parentNode.removeChild(l);
    }
    function applyCrop() {
      if (!W.cropper) return;
      var canvas = W.cropper.getCroppedCanvas({ maxWidth: 6000, maxHeight: 6000, imageSmoothingQuality: 'high' });
      if (!canvas) { closeCrop(); showErr('Crop failed. Please try again.'); return; }
      canvas.toBlob(function (blob) {
        if (!blob) { closeCrop(); showErr('Crop failed. Please try again.'); return; }
        var f = new File([blob], W.original.name, { type: 'image/webp' });
        loadImage(f).then(function (img) { W.dims = { w: img.naturalWidth, h: img.naturalHeight }; }).catch(function () { /* keep old dims */ }).then(function () {
          if (closed) return;
          if (W.previewUrl) URL.revokeObjectURL(W.previewUrl);
          W.file = f; W.cropped = true; W.aiBlob = null; W.previewUrl = URL.createObjectURL(f);
          closeCrop(); render(false);
        });
      }, 'image/webp', 0.97);
    }

    /* ---- STEP 2: title + PhotoZone AI + alt text ---- */
    function aiHtml() {
      if (user.aiOff) return '';
      var a = W.ai, s = a.settings;
      var opt = function (key, label) { return '<label><input type="checkbox" data-gs="' + key + '"' + (s[key] ? ' checked' : '') + '>' + label + '</label>'; };
      return '<div class="pzu-ai" id="pzuAi"><h3><span>\u2726 PhotoZone AI</span><button type="button" class="pzu-link" data-act="ai-opts">' + (a.showSet ? 'Hide options' : 'Options') + '</button></h3>' +
        '<label style="display:grid;gap:6px;margin:10px 0 14px;font-size:13px;font-weight:600">PhotoZone Vision<select ' + (a.busy ? 'disabled' : '') + ' id="pzuVision" style="font:inherit;padding:10px;border:1px solid #99aaa9;border-radius:10px;width:100%;min-width:0;color:inherit;background:inherit"><option value="M4">M4 · Detailed · 1.5× token rate</option><option value="M3"' + (a.model==='M3'?' selected':'') + '>M3 · Standard · 1× token rate</option></select></label>' +
        (a.showSet ? '<div class="pzu-ai-set">' + opt('altText', 'Alt text') + opt('captions', 'Title suggestions (5 options)') + opt('tags', 'Suggested tags') + opt('categories', 'Suggested categories') + '<span class="pzu-fine" style="margin:0">Saved on this device. You can turn AI off in Settings.</span></div>' : '') +
        '<button type="button" class="pzu-btn pzu-primary" style="width:100%" data-act="ai-gen"' + (a.busy ? ' disabled' : '') + '>' + (a.busy ? '<span class="pzu-spin"></span> Generating\u2026' : 'Generate with PhotoZone AI') + '</button>' +
        (a.status ? '<div class="pzu-status ' + (a.statusType === 'ok' ? 'pzu-ok' : (a.statusType === 'bad' ? 'pzu-bad' : '')) + '">' + esc(a.status) + '</div>' : '') +
        (W.captionOptions.length ? '<div class="pzu-sub" style="margin:12px 0 0">Choose a title</div><div class="pzu-caps">' + W.captionOptions.map(function (c, i) { return '<button type="button" class="pzu-cap" data-act="caption" data-i="' + i + '" aria-pressed="' + (W.captionPick === i) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '') +
        '<p class="pzu-fine">By using this feature you agree to <a href="/terms#photozone-ai" target="_blank" rel="noopener">PhotoZone AI\u2019s terms of use</a>.</p></div>';
    }
    main.addEventListener('change',function(e){if(e.target.id==='pzuVision'&&!W.ai.busy)W.ai.model=e.target.value;});
    function renderAi() { var el = main.querySelector('#pzuAi'); if (el) el.outerHTML = aiHtml(); }
    function viewTitle() {
      var aiLocked = W.altAiOriginal !== null && !W.altEdit;
      return h2('Name your photo') + errBox() +
        '<p class="pzu-lede">A clear title is your caption and what search engines show.' + (user.aiOff ? '' : ' Need ideas? Let PhotoZone AI suggest some.') + '</p>' +
        '<div class="pzu-field"><label for="pzuTitleIn">Title <small id="pzuTitleCount">0 / 100</small></label><input type="text" class="pzu-input" id="pzuTitleIn" maxlength="100" placeholder="Give your photo a clear, meaningful title" value="' + esc(W.title) + '"></div>' +
        aiHtml() +
        '<div class="pzu-field"><label for="pzuAltIn">Alt text <small>optional \u00b7 <span id="pzuAltCount">0 / 1000</span></small></label>' +
        (W.altAiOriginal !== null ? '<div class="pzu-swrow" style="padding:8px 12px;margin-bottom:8px"><b style="font-size:12.5px">Edit alt text</b><label class="pzu-sw"><input type="checkbox" id="pzuAltEdit"' + (W.altEdit ? ' checked' : '') + '><span></span></label></div>' : '') +
        '<textarea class="pzu-textarea" id="pzuAltIn" maxlength="1000"' + (aiLocked ? ' readonly' : '') + ' placeholder="Describe the image for screen readers and search engines. Leave blank and we\u2019ll write one from your title, name, country and date.">' + esc(W.alt) + '</textarea>' +
        '<p class="pzu-fine" id="pzuAltHelp"' + (W.alt.trim() ? ' hidden' : '') + '><span id="pzuAltAuto"></span></p></div>';
    }
    function updateTitleCount() {
      var c = main.querySelector('#pzuTitleCount'); if (c) c.textContent = W.title.length + ' / 100';
      var a = main.querySelector('#pzuAltAuto'); if (a) a.textContent = 'A description can be added during visual review.';
    }
    function updateAltCount() {
      var c = main.querySelector('#pzuAltCount'); if (c) c.textContent = W.alt.length + ' / 1000';
      var hlp = main.querySelector('#pzuAltHelp'); if (hlp) hlp.hidden = !!W.alt.trim();
    }
    function genAi() {
      var a = W.ai;
      if (a.busy || user.aiOff) return;
      if (!W.file) { a.status = 'Choose a photo first.'; a.statusType = 'bad'; renderAi(); return; }
      var s = a.settings, comps = [];
      if (s.altText) comps.push('alt_text');
      if (s.captions) comps.push('captions');
      if (s.tags) comps.push('tags');
      if (s.categories) comps.push('categories');
      if (!comps.length) { a.status = 'Nothing is switched on in Options. Enable at least one.'; a.statusType = 'bad'; renderAi(); return; }
      a.busy = true; a.status = 'PhotoZone AI is looking at your photo\u2026'; a.statusType = ''; renderAi();
      const source=W.file,model=a.model;
      const getBlob=model==='M3'?makeThumb(source).then(t=>t.blob)
        :import(location.origin+'/vision-copy.js?v=1').then(m=>m.visionCopy(source,model));
      getBlob.then(function (blob) {
        if(closed||source!==W.file)return null;
        var fd = new FormData();
        fd.append('file', blob, 'photo.webp'); fd.append('csrf_token', W.csrf); fd.append('components', comps.join(',')); fd.append('vision_model',model);
        if (camVal()) fd.append('camera_model', camVal());
        if (lensVal()) fd.append('lens_model', lensVal());
        if (W.loc) fd.append('location_name', W.loc.display_name);
        return postForm('/generate_ai_content', fd).then(function (r) {
          return r.text().then(function (t) {
            try { return JSON.parse(t); }
            catch (e) { console.error('[PhotoZone AI] not JSON (HTTP ' + r.status + '):', t.slice(0, 300)); return { success: false, error: 'Photo details are temporarily unavailable. Please try again.' }; }
          });
        });
      }).then(function (d) {
        if (closed) return;
        a.busy = false;
        if(source!==W.file||!d){renderAi();return;}
        if (!d.success && !a._retried && /csrf|security validation/i.test(String(d.error || ''))) {
          a._retried = true; a.busy = false;                  // stale token: fetch the current one and try once more
          refreshCsrf().then(function () { if (!closed) genAi(); });
          return;
        }
        if (!d.success) {
          a.status = (d.error === 'INSUFFICIENT_TOKENS' || d.code === 'LIMIT_REACHED')
            ? ("You've used your " + (d.scope || '') + ' PhotoZone AI allowance.')
            : ((d.error || 'Could not generate right now.') + (d.debug ? '  [admin: ' + d.debug + ']' : ''));
          a.statusType = 'bad'; renderAi(); return;
        }
        var r = d.result || {}, addedT = 0, addedC = 0;
        if (d.log_id) W.aiLogIds.push(d.log_id);
        if (r.alt_text) { W.alt = r.alt_text; W.altAiOriginal = r.alt_text; W.altSource = 'ai_generated'; W.altEdit = false; }
        if (r.captions && r.captions.length) { W.captionOptions = r.captions; W.captionPick = -1; }
        (r.tags || []).forEach(function (t) { if (!has(W.tags, t)) { W.tags.push(t); addedT++; } });
        (r.categories || []).forEach(function (c) { if (!has(W.cats, c)) { W.cats.push(c); addedC++; } });
        a.status = 'Generated by ' + (r.vision_model || 'PhotoZone AI') + (d.cached ? ' · Cached, no tokens used' : '') + (addedC || addedT ? ' Added ' + addedC + ' categories and ' + addedT + ' tags. You can review them in the next steps.' : '') + (d.usage && d.usage.notice ? ' ' + d.usage.notice : '');
        a.statusType = 'ok';
        scheduleDraft();
        if (W.mode === 'step' && W.step === 1) { renderAi(); updateAltCount(); var al = main.querySelector('#pzuAltIn'); if (al) { al.value = W.alt; al.readOnly = W.altAiOriginal !== null && !W.altEdit; } }
        refreshNav();
      }).catch(function () {
        if (closed) return;
        a.busy = false; a.status = 'Could not reach PhotoZone AI. Please check your connection and try again.'; a.statusType = 'bad'; renderAi();
      });
    }

    /* ---- STEPS 3 and 4: categories / tags ---- */
    function pillsHtml(type) {
      var isCat = type === 'cat', list = isCat ? M.cats : M.tags, sel = isCat ? W.cats : W.tags, q = isCat ? W.catQ : W.tagQ;
      if (!list.length) return '<span class="pzu-empty">Loading\u2026</span>';
      var items = fuzzy(list, q);
      if (!items.length) return '<span class="pzu-empty">No matches found</span>';
      return items.slice(0, 400).map(function (it) {
        return '<button type="button" class="pzu-pill" data-act="pick-' + type + '" data-v="' + esc(it) + '" aria-pressed="' + has(sel, it) + '"' + (isCat && CAT_HELP[it] ? ' title="' + esc(CAT_HELP[it]) + '"' : '') + '>' + esc(it) + '</button>';
      }).join('');
    }
    function chipsHtml(type) {
      var sel = type === 'cat' ? W.cats : W.tags;
      if (!sel.length) return '<span class="pzu-empty">None selected</span>';
      return sel.map(function (v) { return '<span class="pzu-chip">' + esc(v) + '<button type="button" data-act="unpick" data-t="' + type + '" data-v="' + esc(v) + '" aria-label="Remove ' + esc(v) + '">&times;</button></span>'; }).join('');
    }
    function viewPick(type) {
      var isCat = type === 'cat', sel = isCat ? W.cats : W.tags;
      return h2(isCat ? 'Pick categories' : 'Add tags') + errBox() +
        '<p class="pzu-lede">' + (isCat ? 'Choose <strong>at least one</strong> category. Most photos fit more than one. Tap a category to see what it\u2019s for.' : 'Choose <strong>at least one</strong> tag. Tags help people and search engines find your photo.') + '</p>' +
        '<div class="pzu-field"><input type="text" class="pzu-input" id="pzuQ" data-type="' + type + '" placeholder="Search ' + (isCat ? 'categories' : 'tags') + '\u2026" autocomplete="off" value="' + esc(isCat ? W.catQ : W.tagQ) + '"></div>' +
        '<div class="pzu-pills" id="pzuPills">' + pillsHtml(type) + '</div>' +
        (isCat ? '<p class="pzu-hint" id="pzuHint">' + esc(W.catHint) + '</p>' : '') +
        '<div class="pzu-count" id="pzuSelCount">Selected (' + sel.length + ')</div><div class="pzu-chips" id="pzuChips">' + chipsHtml(type) + '</div>';
    }
    function refreshPick(type) {
      var sel = type === 'cat' ? W.cats : W.tags;
      var c = main.querySelector('#pzuChips'); if (c) c.innerHTML = chipsHtml(type);
      var n = main.querySelector('#pzuSelCount'); if (n) n.textContent = 'Selected (' + sel.length + ')';
      var hnt = main.querySelector('#pzuHint'); if (hnt) hnt.textContent = W.catHint;
      main.querySelectorAll('#pzuPills .pzu-pill').forEach(function (b) { b.setAttribute('aria-pressed', has(sel, b.getAttribute('data-v')) ? 'true' : 'false'); });
      refreshNav(); scheduleDraft();
    }
    function togglePick(type, v) {
      var sel = type === 'cat' ? W.cats : W.tags, i = sel.indexOf(v);
      if (i > -1) sel.splice(i, 1); else { sel.push(v); if (type === 'cat') W.catHint = v + ': ' + (CAT_HELP[v] || ''); }
      refreshPick(type);
    }

    /* ---- STEP 5: details ---- */
    function loadRecent() {
      W.locRecent = [];
      getJson('/recent_locations?action=list').then(function (d) {
        if (closed) return;
        W.locRecent = (d && d.success && d.results) ? d.results : [];
        if (W.mode === 'step' && W.step === 4 && !W.loc) { var el = main.querySelector('#pzuLocRecent'); if (el) el.innerHTML = recentHtml(); }
      }).catch(function () { /* non-critical */ });
    }
    function recentHtml() {
      if (!W.locRecent || !W.locRecent.length) return '';
      return '<div class="pzu-sub">Your recent locations</div><div class="pzu-chips">' + W.locRecent.map(function (r, i) { return '<button type="button" class="pzu-pill" data-act="loc-recent" data-i="' + i + '">' + esc(r.display_name) + '</button>'; }).join('') + '</div>';
    }
    function pickLoc(loc) {
      W.loc = { id: loc.id, display_name: loc.display_name };
      var fd = new FormData(); fd.append('action', 'record'); fd.append('location_id', loc.id); fd.append('csrf_token', W.csrf);
      postForm('/recent_locations', fd).catch(function () { /* non-critical */ });
      render(false);
    }
    var searchLoc = debounce(function (q) {
      var box = main.querySelector('#pzuLocRes'); if (!box) return;
      if (q.length < 3) { box.innerHTML = ''; return; }
      box.innerHTML = '<span class="pzu-empty">Searching\u2026</span>';
      getJson('/search_location?q=' + encodeURIComponent(q)).then(function (d) {
        if (closed || !main.querySelector('#pzuLocRes')) return;
        if (!d || !d.success || !d.results.length) { box.innerHTML = '<span class="pzu-empty">No matches found</span>'; return; }
        W.locResults = d.results;
        box.innerHTML = '<div class="pzu-res">' + d.results.map(function (r, i) { return '<button type="button" data-act="loc-pick" data-i="' + i + '">\ud83d\udccd ' + esc(r.display_name) + '</button>'; }).join('') + '</div>';
      }).catch(function () { box.innerHTML = '<span class="pzu-empty">Search failed. Please try again.</span>'; });
    }, 300);
    function monthlyHtml() {
      var T = M.themes, pending = !!user.profileSetupPending && !!W.user.profileSetupPending, h = '';
      var disabled = pending || !T || !T.list.length || themeLimitHit();
      h += '<div class="pzu-swrow"><div><b>Enter ' + esc(T && T.label ? T.label : 'this month\u2019s') + ' awards</b><small>Submit this photo to the current monthly theme contest (optional).</small></div><label class="pzu-sw"><input type="checkbox" id="pzuMonthly"' + (W.monthlyOn && !disabled ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span></span></label></div>';
      if (pending) h += '<div class="pzu-note pzu-warn">To enter contests you need a profile photo and a public social link first. <button type="button" class="pzu-link" data-act="setup">Finish profile setup</button></div>';
      else if (T && themeLimitHit()) h += '<p class="pzu-note">You\u2019ve used all ' + T.limit + ' monthly entries for ' + esc(T.label) + '.</p>';
      else if (T && !T.list.length) h += '<p class="pzu-note">No monthly themes are open right now.</p>';
      else if (W.monthlyOn && T) {
        h += '<div class="pzu-field"><label for="pzuTheme">Theme <small>' + T.used + ' / ' + T.limit + ' entries used \u00b7 pick one</small></label><select class="pzu-select" id="pzuTheme"><option value="">Select a theme\u2026</option>' +
          T.list.map(function (t) { return '<option value="' + t.id + '"' + (String(W.themeId) === String(t.id) ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></div>';
      }
      return h;
    }
    function viewExtras() {
      var h = h2('A few extra details') + errBox() + '<p class="pzu-lede">All optional. Add where it was taken, your gear, or enter this month\u2019s awards.</p>';
      if (W.loc) h += '<div class="pzu-state"><span>\ud83d\udccd ' + esc(W.loc.display_name) + '</span><button type="button" class="pzu-link" data-act="loc-clear" style="margin-left:auto">Remove</button></div>';
      else h += '<div class="pzu-field"><label for="pzuLocQ">Location <small>optional</small></label><input type="text" class="pzu-input" id="pzuLocQ" placeholder="Where was this taken? (3+ letters)" autocomplete="off" value="' + esc(W.locQ) + '"></div><div id="pzuLocRes"></div><div id="pzuLocRecent">' + recentHtml() + '</div>';
      if (!W.exif.detected) h += '<div class="pzu-field"><label for="pzuCam">Camera <small>optional</small></label><input type="text" class="pzu-input" id="pzuCam" maxlength="100" placeholder="e.g. Canon EOS R5" value="' + esc(W.manualCam) + '"></div>' +
        '<div class="pzu-field"><label for="pzuLens">Lens <small>optional</small></label><input type="text" class="pzu-input" id="pzuLens" maxlength="100" placeholder="e.g. RF 24-70mm f/2.8L" value="' + esc(W.manualLens) + '"></div>';
      return h + '<div id="pzuMonthlyBox">' + monthlyHtml() + '</div>';
    }

    /* ---- STEP 6: review ---- */
    function viewReview() {
      var row = function (label, html, step) { return '<div class="pzu-sumrow"><div><small>' + label + '</small>' + html + '</div>' + (step != null ? '<button type="button" data-act="goto" data-i="' + step + '">Edit</button>' : '') + '</div>'; };
      var theme = ''; if (W.monthlyOn && M.themes) { var t = M.themes.list.filter(function (x) { return String(x.id) === String(W.themeId); })[0]; theme = t ? t.name : ''; }
      return h2('Ready to submit?') + errBox() +
        '<p class="pzu-lede">Have a last look. After you submit, your photo goes to our moderation team and appears in the gallery once approved.</p>' + (quotaBlocked() ? limitNote() : '') +
        '<div class="pzu-sum">' +
        '<div class="pzu-sumrow"><img class="pzu-thumb" src="' + esc(W.previewUrl || '') + '" alt=""><div><small>Photo</small><p>' + esc(W.original ? W.original.name : '') + (W.cropped ? ' (cropped)' : '') + '</p><p style="color:#6b7686;font-size:12px">' + fmtSize(W.file.size) + (W.dims ? ' \u00b7 ' + W.dims.w + '\u00d7' + W.dims.h : '') + (W.strip ? ' \u00b7 metadata removed' : '') + '</p></div><button type="button" data-act="goto" data-i="0">Edit</button></div>' +
        row('Title', '<p>' + esc(W.title.trim()) + '</p>', 1) +
        row('Alt text', '<p>' + esc((W.alt.trim() || 'Awaiting visual review').substring(0, 160)) + '</p>', 1) +
        row('Categories', '<p>' + esc(W.cats.join(', ')) + '</p>', 2) +
        row('Tags', '<p>' + esc(W.tags.join(', ')) + '</p>', 3) +
        row('Details', '<p>' + (W.loc ? '\ud83d\udccd ' + esc(W.loc.display_name) : 'No location') + '</p>' + ((camVal() || lensVal()) ? '<p style="color:#6b7686;font-size:12px">' + esc([camVal(), lensVal()].filter(Boolean).join(' \u00b7 ')) + '</p>' : ''), 4) +
        (W.monthlyOn ? row('Monthly awards', '<p>' + esc(theme) + '</p>', 4) : '') + '</div>' +
        '<p class="pzu-fine">By submitting you confirm this is your own original work, as required by <a href="/legal/terms" target="_blank" rel="noopener">PhotoZone Graphy\u2019s Terms</a>.</p>';
    }

    /* ---- submitting / blocked / done / discard views ---- */
    function viewSubmitting() {
      var s = W.sub;
      if (s.dup) {
        return h2('This looks familiar') + '<div style="display:flex;gap:8px"><img width="100" src="' + esc(W.previewUrl) + '" alt="Your selection"><img width="100" src="' + esc(s.dup.match_preview || '') + '" alt="Earlier approved upload"></div>' + '<div class="pzu-note pzu-warn">' + (s.dup.is_exact_duplicate ? 'This looks identical to a photo you\u2019ve already uploaded.' : 'This looks very similar to a photo you\u2019ve already uploaded.') + ' Uploading is paused. Continue only if this is intentional.</div>' +
          '<div class="pzu-row"><button type="button" class="pzu-btn pzu-primary" data-act="dup-continue">Continue anyway</button><button type="button" class="pzu-btn pzu-ghost" data-act="dup-cancel">Cancel upload</button></div>';
      }
      var steps = PHASES.length, pct = Math.min(96, Math.round((s.idx + 0.5) / steps * 100));
      return h2('Submitting your photo') + '<p class="pzu-lede">This only takes a moment. Please keep this window open.</p>' +
        '<div class="pzu-working" role="status"><span class="pzu-spin pzu-dark"></span><div><b>' + esc(PHASES[Math.min(s.idx, steps - 1)]) + '</b><small>Please wait</small></div></div>' +
        '<div class="pzu-pbar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    }
    function viewBlocked() {
      return '<div class="pzu-big pzu-warn">' + svg('alert') + '</div>' + h2('Upload not eligible') +
        '<p class="pzu-lede">Our system has detected this image contains harmful, sexual or otherwise policy-breaking content, so you are not eligible to upload it. If you think this is a mistake, please go to the <a href="/contact" target="_blank" rel="noopener">contact page</a> and open the live chat to talk with the administration team. For now, please try a different image. We apologise for the inconvenience.</p>' +
        '<button type="button" class="pzu-btn pzu-primary" style="width:100%" data-act="try-other">Try a different photo</button>';
    }
    function viewDone() {
      var r = W.result || {}, msg = 'Your photo is in the moderation queue. It will appear after review.';
      if (r.monthly === 'MONTHLY_ENTERED') msg = 'Your photo is in the moderation queue and entered into this month\u2019s awards.';
      var warn = '';
      if (r.monthly === 'MONTHLY_LIMIT_REACHED') warn = 'Your photo was uploaded, but you\u2019ve already used your monthly award entries.';
      else if (r.monthly === 'MONTHLY_INVALID_THEME') warn = 'Your photo was uploaded, but that theme is no longer open. Pick another next time.';
      else if (r.monthly === 'MONTHLY_ERROR') warn = 'Your photo was uploaded, but entering the awards failed. Contact support if this repeats.';
      return '<div class="pzu-big">' + svg('check') + '</div>' + h2('Uploaded!') + '<p class="pzu-lede">' + msg + '</p>' + (warn ? '<div class="pzu-note pzu-warn">' + esc(warn) + '</div>' : '') +
        '<div class="pzu-row"><button type="button" class="pzu-btn pzu-primary" style="flex:1" data-act="another">Upload another photo</button><a class="pzu-btn pzu-soft" href="/@' + encodeURIComponent(user.username) + '">View my profile</a><button type="button" class="pzu-btn pzu-ghost" data-act="close-now">Close</button></div>';
    }
    function viewDiscard() {
      return '<div class="pzu-big pzu-warn">' + svg('alert') + '</div>' + h2('Leave without uploading?') +
        '<p class="pzu-lede">Your photo hasn\u2019t been uploaded yet. If you leave, you\u2019ll need to choose it again. We\u2019ll keep your title, categories and tags as a draft.</p>' +
        '<div class="pzu-row"><button type="button" class="pzu-btn pzu-primary" style="flex:1" data-act="keep">Keep editing</button><button type="button" class="pzu-btn pzu-danger" data-act="discard">Leave</button></div>';
    }

    /* ---- submit pipeline (same order as upload_image.js) ---- */
    function setPhase(i) { W.sub.idx = i; if (W.mode === 'submitting') main.innerHTML = viewSubmitting(); }
    function checkDuplicate(blob) {
      var fd = new FormData(); fd.append('file', blob, 'check.webp'); fd.append('csrf_token', W.csrf);
      return postForm('/check_duplicate', fd).then(function (r) { return r.json(); }).then(function (d) { return d && d.success ? d : null; }).catch(function () { return null; });
    }
    function waitDup(dup) {
      return new Promise(function (res, rej) { W.sub.dup = dup; W.sub.dupResolve = res; W.sub.dupReject = rej; main.innerHTML = viewSubmitting(); scrollEl.scrollTop = 0; });
    }
    function safetyCheck(thumbBlob) {      // runs on the small thumbnail; the server decides if this account needs a check at all
      W.nsfwAllowed = true; W.nsfwVerdict = null; W.nsfwSurety = null; W.safetyToken = null;
      var fd = new FormData(); fd.append('file', thumbBlob, 'safety_check.webp'); fd.append('csrf_token', W.csrf);
      return postForm('/check_content_safety', fd).then(function (r) { return r.text(); }).then(function (raw) {
        var d; try { d = JSON.parse(raw); } catch (e) { W.nsfwVerdict = 'check_failed'; return; }   // fail open
        if (!d.success) { W.nsfwVerdict = 'check_failed'; return; }
        W.nsfwSurety = d.surety_percent; W.nsfwVerdict = d.verdict;
        W.safetyToken = d.safety_token || null;
        if (d.verdict === 'blocked') W.nsfwAllowed = false;
      }).catch(function () { W.nsfwVerdict = 'check_failed'; W.nsfwAllowed = true; });
    }
    function uploadOne(blob, key) {
      var fd = new FormData();
      fd.append('file', blob, key.split('/').pop()); fd.append('type', 'gallery'); fd.append('key', key);
      return fetch(CONFIG.workerUrl, { method: 'POST', body: fd, mode: 'cors' }).then(function (r) {
        if (!r.ok) throw new Error('Worker ' + r.status);
        return r.json();
      }).then(function (j) { if (!j.url) throw new Error('Worker returned no URL'); return j; });
    }
    /* ---- original kept for admins (private store, max 50 MB, same format; never blocks the upload) ---- */
    var ORIG_MAX = 50 * MB, ORIG_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff' };
    function openBitmap(file) {
      if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return loadImage(file); });
      return loadImage(file);
    }
    function canvasBlob(c, type, q) { return new Promise(function (r) { c.toBlob(function (b) { r(b); }, type, q); }); }
    async function fitOriginal(file) {
      var ext0 = (file.name.split('.').pop() || '').toLowerCase(), type0 = file.type || ORIG_TYPES[ext0] || '', bmp = null, w = null, h = null;
      try { bmp = await openBitmap(file); w = bmp.naturalWidth || bmp.width; h = bmp.naturalHeight || bmp.height; } catch (e) { bmp = null; }
      if (file.size <= ORIG_MAX) { if (bmp && bmp.close) { try { bmp.close(); } catch (e) { } } return { blob: file, name: file.name, type: type0, optimized: false, sourceSize: file.size, width: w, height: h }; }
      if (!bmp) return null;
      var keep = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }, outType = keep[type0] ? type0 : 'image/jpeg', lossy = outType !== 'image/png';
      var scale = 1, best = null, bw = w, bh = h;
      for (var round = 0; round < 12 && !best; round++) {
        bw = Math.max(1, Math.round(w * scale)); bh = Math.max(1, Math.round(h * scale));
        var c = document.createElement('canvas'); c.width = bw; c.height = bh;
        var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, bw, bh);
        if (lossy) {
          var b = await canvasBlob(c, outType, 0.95);
          if (b && b.size <= ORIG_MAX) { best = b; break; }
          var lo = 0.6, hi = 0.95, lowB = await canvasBlob(c, outType, lo);
          if (lowB && lowB.size <= ORIG_MAX) {
            best = lowB;
            for (var i = 0; i < 5; i++) { var mid = (lo + hi) / 2, m = await canvasBlob(c, outType, mid); if (m && m.size <= ORIG_MAX) { best = m; lo = mid; } else hi = mid; }
            break;
          }
        } else { var pb = await canvasBlob(c, outType); if (pb && pb.size <= ORIG_MAX) { best = pb; break; } }
        scale *= 0.86;
      }
      if (bmp.close) { try { bmp.close(); } catch (e) { } }
      if (!best) return null;
      return { blob: best, name: (file.name.replace(/\.[^.]+$/, '') || 'photo') + '.' + keep[outType], type: outType, optimized: true, sourceSize: file.size, width: bw, height: bh };
    }
    function putToStore(url, blob, type) {
      return new Promise(function (res, rej) {
        var x = new XMLHttpRequest(); x.open('PUT', url, true);
        if (type) x.setRequestHeader('Content-Type', type);
        x.onload = function () { (x.status >= 200 && x.status < 300) ? res() : rej(new Error('Store ' + x.status)); };
        x.onerror = function () { rej(new Error('Store network error')); };
        x.send(blob);
      });
    }
    function reportOrig(msg) {      // tells the admin page (Original images > Settings) why an original was not kept
      try { fetch('/original_sign', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: W.csrf, report: String(msg).slice(0, 170) }) }).catch(function () { }); } catch (e) { }
    }
    async function keepOriginal(file, thumbBlob) {
      try {
        if (!file) return null;
        var fit = await fitOriginal(file);
        if (!fit || !fit.blob || fit.blob.size > ORIG_MAX) { reportOrig('Wizard: could not prepare the file (' + (file.type || 'no type') + ', ' + file.size + ' bytes)'); return null; }
        var sign = await fetch('/original_sign', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csrf_token: W.csrf, name: fit.name, type: fit.type, size: fit.blob.size })
        }).then(function (r) { return r.json(); }).catch(function () { return null; });
        if (!sign || !sign.ok) { reportOrig('Wizard: signing failed: ' + (sign && sign.error ? sign.error : 'no answer')); return null; }
        await putToStore(sign.put_url, fit.blob, fit.type);
        if (thumbBlob && sign.thumb_put_url) { try { await putToStore(sign.thumb_put_url, thumbBlob, thumbBlob.type || 'image/webp'); } catch (e) { /* the admin page works without it */ } }
        return { key: sign.key, name: fit.name, type: fit.type, size: fit.blob.size, width: fit.width, height: fit.height, optimized: fit.optimized, source_size: fit.sourceSize };
      } catch (e) { console.warn('Original not kept:', e); reportOrig('Wizard: ' + (e && e.message ? e.message : e)); return null; }
    }
    function runSubmit() {
      if (W.sub.busy || !canStep(0)) return;
      W.sub = { busy: true, idx: 0, dup: null, dupResolve: null, dupReject: null };
      W.mode = 'submitting'; render();
      var title = W.title.trim(), firstCat = W.cats[0] || '', receipt = null, exactHash = null, phash = null, dims = {}, blob, thumb, savedRes, ups;
      return (async function () {
        var pre = await getJson('/check_can_upload').catch(function () { return null; });
        if (pre && pre.success && pre.can_upload === false) throw new Error('QUOTA_BLOCKED');
        var source = W.file;
        setPhase(1);
        var dup = await checkDuplicate(source);
        if (dup) { exactHash = dup.exact_hash || null; phash = dup.phash || null; if (dup.is_exact_duplicate || dup.is_similar) { await waitDup(dup); receipt = dup.receipt; W.sub.dup = null; } }
        setPhase(2);
        thumb = await makeThumb(source);
        await safetyCheck(thumb.blob);
        if (!W.nsfwAllowed) throw new Error('NSFW_BLOCKED');
        setPhase(3);
        blob = W.strip ? await compressToWebP(source, (M.quota && M.quota.ceiling) || 3 * MB, dims) : await compressToWebP(source, (M.quota && M.quota.ceiling) || 3 * MB, dims);
        var key = buildKey(title, firstCat), tkey = key.replace(/\.webp$/, '_thumb.webp');
        var originalJob = keepOriginal(source, thumb.blob);      // never rejects; null when it could not be kept
        ups = await Promise.all([uploadOne(blob, key), uploadOne(thumb.blob, tkey)]);
        var origKept = await originalJob;
        setPhase(4);
        var altInput = W.alt.trim(), altText = altInput.substring(0, 1000);
        var cam = camVal(), lens = lensVal();
        var camAuto = W.exif.detected && !!W.exif.camera && cam === W.exif.camera;
        var capAi = W.captionAi && W.captionOptions.indexOf(title) > -1;
        var exifFull = !W.exifFullP ? null : await W.exifFullP;   // always saved; the switch only controls the photo file
        var res = await fetch('/save_image', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
          body: JSON.stringify({
            image_url: ups[0].url, file_key: ups[0].key || key, orig: origKept,
            thumb_url: ups[1].url, thumb_width: thumb.w, thumb_height: thumb.h, thumb_file_size_bytes: thumb.blob.size,
            alt_text: altText, alt_text_source: W.altSource, alt_text_ai_original: W.altAiOriginal,
            caption_source: capAi ? 'ai_generated' : 'manual', caption_ai_options: (capAi && W.captionOptions.length) ? JSON.stringify(W.captionOptions) : null,
            location_id: W.loc ? W.loc.id : null, title: title, categories: W.cats, tags: W.tags, camera_model: cam, lens_model: lens,
            metadata_source: (!altInput.length && camAuto) ? 'auto' : 'manual', strip_exif: !!W.strip, duplicate_receipt: receipt, exact_hash: exactHash, phash: phash,
            image_width: dims.width || null, image_height: dims.height || null, image_file_size_bytes: blob.size || null,
            monthly_theme_id: (W.monthlyOn && W.themeId) ? parseInt(W.themeId, 10) : null,
            exif_full: exifFull, ai_log_ids: W.aiLogIds, safety_token: W.safetyToken || null, csrf_token: W.csrf
          })
        });
        var lines = (await res.text()).trim().split('\n').map(function (l) { return l.trim(); });
        if (lines[0] === 'DAILY_LIMIT_REACHED' || lines[0] === 'WEEKLY_LIMIT_REACHED' || lines[0] === 'STORAGE_LIMIT_REACHED') throw new Error('QUOTA_BLOCKED');
        if (lines[0] === 'NSFW_BLOCKED') throw new Error('NSFW_BLOCKED');
        if (lines[0] !== 'SUCCESS') throw new Error(lines[0] || 'Unknown server error');
        savedRes = { monthly: lines[1] || null };
      })().then(function () {
        if (closed) return;
        W.sub.busy = false; W.result = savedRes; W.mode = 'done';
        if (M.quota) { M.quota.usedToday++; M.quota.usedWeek++; M.quota.storageUsed += (blob ? blob.size : 0) + (thumb ? thumb.blob.size : 0); }
        if (savedRes.monthly === 'MONTHLY_ENTERED' && M.themes) M.themes.used++;
        if (W.draftId) { setDrafts(getDrafts().filter(function (d) { return d.id !== W.draftId; })); W.draftId = null; }
        window.removeEventListener('beforeunload', onBeforeUnload);
        refreshCsrf();
        render(); emit('submitted');window.PZEntry?.saved(W.contestChoice,W.file,W.title,main);
      }).catch(function (e) {
        if (closed) return;
        W.sub.busy = false;
        var m = e && e.message;
        if (m === 'NSFW_BLOCKED') { W.mode = 'blocked'; render(); return; }
        W.mode = 'step'; W.step = 5;
        if (m === 'QUOTA_BLOCKED') W.quotaHit = true;
        render();
        if (m === 'CANCELLED') return;
        if (m !== 'QUOTA_BLOCKED') { console.error('[PZ upload wizard]', e); showErr('Upload failed. Please check your connection and try again.'); }
      });
    }

    /* ---- closing ---- */
    function onBeforeUnload(e) { if (W.file && W.mode !== 'done') { e.preventDefault(); e.returnValue = ''; } }
    window.addEventListener('beforeunload', onBeforeUnload);
    function onSetupEvent(e) {
      var a = e && e.detail && e.detail.action;
      if (a !== 'completed' && a !== 'dismissed') return;
      getJson(CONFIG.initUrl).then(function (u) {
        if (closed || !u || !u.loggedIn) return;
        W.user.profileSetupPending = !!u.profileSetupPending; user.profileSetupPending = !!u.profileSetupPending;
        if (W.mode === 'step' && W.step === 4) { var b = main.querySelector('#pzuMonthlyBox'); if (b) b.innerHTML = monthlyHtml(); }
      }).catch(function () { /* ignore */ });
    }
    window.addEventListener('pzg:profile-setup', onSetupEvent);
    /* "Upload on the full page": keeps the typed text as a draft, lets the browser leave without the "unsaved" question, and goes to the page. */
    function goFullPage() {
      try { saveDraft(); } catch (e) { /* the page works without it */ }
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.location.href = CONFIG.uploadPage;
    }
    function requestClose() {
      if (W.sub.busy && !W.sub.dup) return;
      if (W.mode === 'step' && (W.file || W.title.trim())) { saveDraft(); W.mode = 'discard'; render(); return; }
      closeNow('dismissed');
    }
    function closeNow(reason) {
      if (closed) return;
      closed = true;
      closeCrop();
      clearTimeout(draftTimer);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pzg:profile-setup', onSetupEvent);
      if (W.previewUrl) URL.revokeObjectURL(W.previewUrl);
      overlay.classList.remove('pzu-in');
      document.body.classList.remove('pzu-lock');
      document.body.style.paddingRight = prevPad;
      isOpen = false; window.__pzgUploadWizardOpen = false;
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 320);
      try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      emit(reason || 'dismissed');
    }
    function onKey(e) {
      if (document.querySelector('dialog[data-cloud-unlock][open]')) return;
      if (window.__pzgProfileSetupOpen || window.__pzgLocationNudgeOpen) return;   // nudges on top own the keys
      if (e.key === 'Escape') {
        e.preventDefault();
        if (document.getElementById('pzuCrop')) closeCrop(); else if (W.mode === 'discard') { W.mode = 'step'; render(); } else requestClose();
        return;
      }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href],button:not([disabled]):not([hidden]),input:not([disabled]):not([hidden]),select:not([disabled]),textarea:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) requestClose(); });

    /* ---- events ---- */
    card.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t || t.disabled) return;
      var act = t.getAttribute('data-act'), v = t.getAttribute('data-v'), i = parseInt(t.getAttribute('data-i'), 10);
      switch (act) {
        case 'fullpage': goFullPage(); break;
        case 'close': requestClose(); break;
        case 'close-now': closeNow('dismissed'); break;
        case 'keep': W.mode = 'step'; render(); break;
        case 'discard': closeNow('dismissed'); break;
        case 'next': if (canStep(W.step) && W.step < STEPS.length - 1) { W.step++; render(); } break;
        case 'back': if (W.step > 0) { W.step--; render(); } break;
        case 'goto': if (i !== W.step && canGo(i)) { W.step = i; render(); } break;
        case 'submit': if (canStep(0) && !quotaBlocked()) runSubmit(); break;
        case 'pick': if (!quotaBlocked()) fileInput.click(); break;
        case 'remove': removeFile(); break;
        case 'try-other': removeFile(); break;
        case 'crop': openCrop(); break;
        case 'crop-rot': if (W.cropper) W.cropper.rotate(parseFloat(t.getAttribute('data-d'))); break;
        case 'crop-zoom': if (W.cropper) W.cropper.zoom(parseFloat(t.getAttribute('data-d'))); break;
        case 'crop-reset': if (W.cropper) W.cropper.reset(); break;
        case 'crop-cancel': closeCrop(); break;
        case 'crop-apply': applyCrop(); break;
        case 'draft-resume': resumeDraft(t.getAttribute('data-id')); break;
        case 'draft-del': setDrafts(getDrafts().filter(function (d) { return d.id !== t.getAttribute('data-id'); })); render(false); break;
        case 'ai-opts': W.ai.showSet = !W.ai.showSet; renderAi(); break;
        case 'ai-gen': W.ai._retried = false; genAi(); break;
        case 'caption':
          W.title = W.captionOptions[i] || W.title; W.captionAi = true; W.captionPick = i;
          var ti = main.querySelector('#pzuTitleIn'); if (ti) ti.value = W.title;
          updateTitleCount(); renderAi(); refreshNav(); scheduleDraft(); break;
        case 'pick-cat': togglePick('cat', v); break;
        case 'pick-tag': togglePick('tag', v); break;
        case 'unpick': var arr = t.getAttribute('data-t') === 'cat' ? W.cats : W.tags; arr.splice(arr.indexOf(v), 1); refreshPick(t.getAttribute('data-t')); break;
        case 'loc-pick': if (W.locResults && W.locResults[i]) pickLoc(W.locResults[i]); break;
        case 'loc-recent': if (W.locRecent && W.locRecent[i]) pickLoc(W.locRecent[i]); break;
        case 'loc-clear': W.loc = null; W.locQ = ''; W.locResults = null; render(false); break;
        case 'setup': if (window.PZGProfileSetup) window.PZGProfileSetup.open({ reason: 'contest', noReload: true }); else window.open('/user/settings', '_blank'); break;
        case 'dup-continue': if (W.sub.dupResolve) { var r1 = W.sub.dupResolve; W.sub.dup = null; W.sub.dupResolve = null; main.innerHTML = viewSubmitting(); r1(); } break;
        case 'dup-cancel': if (W.sub.dupReject) { var r2 = W.sub.dupReject; W.sub.dupReject = null; W.sub.dup = null; r2(new Error('CANCELLED')); } break;
        case 'another':
          if (W.previewUrl) URL.revokeObjectURL(W.previewUrl);
          window.removeEventListener('beforeunload', onBeforeUnload); window.addEventListener('beforeunload', onBeforeUnload);
          refreshCsrf().then(function () { if (closed) return; W = freshW(); fetchQuota().then(function () { if (!closed) renderIfIdle(); }); render(); });
          break;
      }
    });
    card.addEventListener('change', function (e) {
      var t = e.target, id = t.id;
      if (id === 'pzuFile') { var f = t.files && t.files[0]; t.value = ''; handleFile(f); }
      else if (id === 'pzuStrip') W.strip = t.checked;
      else if (id === 'pzuAltEdit') {
        W.altEdit = t.checked; var al = main.querySelector('#pzuAltIn'); if (al) { al.readOnly = !t.checked; if (t.checked) al.focus(); }
        if (t.checked && W.altAiOriginal !== null) W.altSource = 'ai_edited'; else if (!t.checked && W.altAiOriginal !== null && W.alt === W.altAiOriginal) W.altSource = 'ai_generated';
      }
      else if (t.getAttribute && t.getAttribute('data-gs')) {
        W.ai.settings[t.getAttribute('data-gs')] = t.checked; try { localStorage.setItem(CONFIG.aiKey, JSON.stringify(W.ai.settings)); } catch (x) { /* ignore */ }
        fetch('/ai_settings', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: W.csrf, content: W.ai.settings }) }).catch(function () { });
      }
      else if (id === 'pzuMonthly') { W.monthlyOn = t.checked; if (!t.checked) W.themeId = ''; var b = main.querySelector('#pzuMonthlyBox'); if (b) b.innerHTML = monthlyHtml(); refreshNav(); }
      else if (id === 'pzuTheme') { W.themeId = t.value; refreshNav(); }
    });
    card.addEventListener('input', function (e) {
      var id = e.target.id, val = e.target.value;
      if (id === 'pzuTitleIn') { W.title = val; updateTitleCount(); refreshNav(); scheduleDraft(); }
      else if (id === 'pzuAltIn') {
        W.alt = val;
        if (W.altAiOriginal === null) W.altSource = 'manual'; else W.altSource = val !== W.altAiOriginal ? 'ai_edited' : 'ai_generated';
        updateAltCount(); scheduleDraft();
      }
      else if (id === 'pzuQ') {
        var type = e.target.getAttribute('data-type'); if (type === 'cat') W.catQ = val; else W.tagQ = val;
        debounceQ(type);
      }
      else if (id === 'pzuLocQ') { W.locQ = val; searchLoc(val.trim()); }
      else if (id === 'pzuCam') W.manualCam = val;
      else if (id === 'pzuLens') W.manualLens = val;
    });
    var debounceQ = debounce(function (type) { var box = main.querySelector('#pzuPills'); if (box) box.innerHTML = pillsHtml(type); }, 80);
    card.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'pzuDrop') { e.preventDefault(); if (!quotaBlocked()) fileInput.click(); }
    });
    ['dragover', 'dragleave', 'drop'].forEach(function (ev) {
      card.addEventListener(ev, function (e) {
        var z = e.target.closest && e.target.closest('#pzuDrop');
        if (!z || quotaBlocked()) return;
        e.preventDefault();
        if (ev === 'dragover') z.classList.add('pzu-over');
        else { z.classList.remove('pzu-over'); if (ev === 'drop') { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleFile(f); } }
      });
    });

    /* ---- go ---- */
    render();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('pzu-in');
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      });
    });
    Promise.all([fetchQuota(), fetchCats(), fetchThemes()]).then(function () { if (!closed) renderIfIdle(); });
  }

  /* ---------------- entry points ---------------- */
  function openWizard(fallbackHref) {
    if (isOpen) return Promise.resolve();
    var go = function () { window.location.href = fallbackHref || CONFIG.uploadPage; };
    return getJson(CONFIG.initUrl).then(function (u) {
      if (!u || !u.loggedIn) { go(); return; }   // the upload page handles login + redirect-back itself
      start(u);
    }).catch(go);
  }

  function isUploadLink(a) {
    if (!a) return false;
    if (a.hasAttribute('data-pzg-upload')) return a.getAttribute('data-pzg-upload') !== 'off';
    if (!a.getAttribute('href') || (a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
    try {
      var u = new URL(a.href, window.location.href);
      return u.origin === window.location.origin && /^\/upload_image(\.php)?\/?$/i.test(u.pathname);
    } catch (e) { return false; }
  }

  // Opens only on a deliberate click. Modified clicks (new tab etc.) still go to the full page.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (/^\/upload_image(\.php)?\/?$/i.test(window.location.pathname)) return;   // already on the full page
    var a = e.target.closest ? e.target.closest('a[href],[data-pzg-upload]') : null;
    if (!isUploadLink(a)) return;
    if (a.closest && a.closest('.pzu-overlay,.pzu-card,[class^="pzu-"]')) return;   // links inside the wizard itself go where they say
    e.preventDefault();
    openWizard(a.getAttribute('href') || CONFIG.uploadPage);
  });

  window.PZGUploadWizard = { open: function () { return openWizard(CONFIG.uploadPage); } };
})();