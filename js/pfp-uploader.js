/* ==========================================================================
   pfp-uploader.js — PhotoZone Graphy profile picture upload (settings page)

   What it does when the member presses "Change picture":
     1. accepts almost any photo up to 50 MB: JPG, PNG, WebP, GIF, BMP, AVIF, HEIC/HEIF (and TIFF where the browser can read it)
     2. reads it on the device and shows a round crop box (Cropper.js, already loaded by settings.php)
     3. exports a sharp square (up to 3072 px) and sends only that to user/avatar_upload.php
        - so a 50 MB original becomes a few MB on the wire
     4. the server checks and re-encodes it into the two WebP files (thumbnail about 60 KB, full quality up to 3 MB),
        stores them in R2, updates the database and deletes the old files
     5. updates the page without a reload

   It takes over #avatarPick and #avatarInput by itself, so settings.js does not need any change.
   Optional settings (window.CFG, already printed by settings.php):  avatarEndpoint, avatarMaxMB, heicScript
   ========================================================================== */
;(function () {
  'use strict';

  var CFG = window.CFG || {};
  var ENDPOINT = CFG.avatarEndpoint || '/user/avatar_upload.php';
  var MAX_MB = Number(CFG.avatarMaxMB) || 50;
  var WORK_MAX = 3840;                 /* longest side kept while cropping (also safe for iPhones' canvas limit) */
  var OUT_MAX = 3072;                  /* side of the square that is sent */
  var SEND_MAX = 8 * 1024 * 1024;      /* must stay below the server limit (9 MB) */
  var HEIC_URL = CFG.heicScript || 'https://cdn.photozonegraphy.com/vendor/heic2any/0.0.4/heic2any.min.js';
  var ACCEPT = 'image/*,.heic,.heif,.avif,.webp,.bmp,.tif,.tiff';
  var busy = false;

  /* ---------- small helpers ---------- */
  function $(id) { return document.getElementById(id); }

  function UserError(message) { this.message = message; this.user = true; }

  function status(msg, kind) {
    var el = $('uploadStatus');
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = msg;
    el.className = 'hint' + (kind === 'ok' ? ' ok' : '');
    el.style.color = kind === 'err' ? '#cf222e' : '';
  }

  function setBusy(on) {
    busy = on;
    var b = $('avatarPick');
    if (b) b.disabled = on;
  }

  function sniff(b) {
    function s(i, n) { return String.fromCharCode.apply(null, Array.prototype.slice.call(b, i, i + n)); }
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'jpeg';
    if (b[0] === 0x89 && s(1, 3) === 'PNG') return 'png';
    if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return 'webp';
    if (s(0, 3) === 'GIF') return 'gif';
    if (b[0] === 0x42 && b[1] === 0x4D) return 'bmp';
    if (s(4, 4) === 'ftyp') {
      var brand = s(8, 4);
      if (brand === 'avif' || brand === 'avis') return 'avif';
      if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(brand)) return 'heic';
    }
    if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2A && b[3] === 0) || (b[0] === 0x4D && b[1] === 0x4D && b[2] === 0 && b[3] === 0x2A)) return 'tiff';
    return null;
  }

  function loadScript(url) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = url; s.async = true;
      s.onload = ok; s.onerror = function () { no(new Error('script')); };
      document.head.appendChild(s);
    });
  }

  function heicToJpeg(file) {
    var ready = window.heic2any ? Promise.resolve() : loadScript(HEIC_URL);
    return ready.then(function () {
      return window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.95 });
    }).then(function (out) { return Array.isArray(out) ? out[0] : out; });
  }

  function toBlob(canvas, type, quality) {
    return new Promise(function (res) { canvas.toBlob(res, type, quality); });
  }

  /* ---------- 1. read the photo into a working canvas ---------- */
  function decodeToCanvas(file, kind) {
    function viaBitmap(blob) {
      if (!window.createImageBitmap) return Promise.resolve(null);
      return createImageBitmap(blob, { imageOrientation: 'from-image' })
        .catch(function () { return createImageBitmap(blob); })
        .catch(function () { return null; });
    }
    function viaImg(blob) {
      return new Promise(function (res) {
        var url = URL.createObjectURL(blob);
        var im = new Image();
        im.onload = function () { res({ img: im, url: url }); };
        im.onerror = function () { URL.revokeObjectURL(url); res(null); };
        im.src = url;
      });
    }

    var cleanup = null;
    return viaBitmap(file).then(function (bmp) {
      if (bmp) return bmp;
      return viaImg(file).then(function (r) { if (!r) return null; cleanup = r.url; return r.img; });
    }).then(function (src) {
      if (src || kind !== 'heic') return src;
      status('Converting HEIC photo...');
      return heicToJpeg(file).catch(function () {
        throw new UserError('We could not convert this HEIC photo. Export it as JPG from your photos app and try again.');
      }).then(function (jpg) {
        return viaBitmap(jpg).then(function (bmp) {
          if (bmp) return bmp;
          return viaImg(jpg).then(function (r) { if (!r) return null; cleanup = r.url; return r.img; });
        });
      });
    }).then(function (src) {
      if (!src) throw new UserError('We could not read this photo. Try a JPG, PNG or WebP.');
      var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
      if (!w || !h) throw new UserError('We could not read this photo. Try a JPG, PNG or WebP.');
      var k = Math.min(1, WORK_MAX / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new UserError('This photo is too large for your device. Try a smaller one.');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, cw, ch);
      if (src.close) src.close();
      if (cleanup) URL.revokeObjectURL(cleanup);
      if (Math.min(cw, ch) < 64) throw new UserError('That photo is too small. Use at least 64 x 64 pixels.');
      return canvas;
    });
  }

  /* ---------- 2. crop dialog ---------- */
  function injectCss() {
    if ($('pfpCss')) return;
    var st = document.createElement('style');
    st.id = 'pfpCss';
    st.textContent =
      '.pfp-ov{position:fixed;inset:0;z-index:100020;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(31,35,40,.5)}' +
      '.pfp-card{width:min(100%,520px);max-height:100%;display:flex;flex-direction:column;background:#fff;border:1px solid #d1d9e0;border-radius:12px;padding:18px 18px 16px;box-shadow:0 12px 32px rgba(31,35,40,.25)}' +
      '.pfp-card h2{margin:0 0 12px;font-size:18px;font-weight:600;color:#1f2328}' +
      '.pfp-stage{position:relative;height:min(58vh,420px);background:#f6f8fa;border-radius:8px;overflow:hidden}' +
      '.pfp-stage img{display:block;max-width:100%}' +
      '.pfp-stage .cropper-view-box,.pfp-stage .cropper-face{border-radius:50%}' +
      '.pfp-note{margin:10px 0 0;font-size:13px;color:#59636e}' +
      '.pfp-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:14px}';
    document.head.appendChild(st);
  }

  function askCrop(work) {
    return new Promise(function (resolve) {
      var side = Math.min(work.width, work.height);
      var centre = { x: Math.round((work.width - side) / 2), y: Math.round((work.height - side) / 2), size: side };
      if (!window.Cropper) { resolve(centre); return; }

      work.toBlob(function (blob) {
        if (!blob) { resolve(centre); return; }
        injectCss();
        var url = URL.createObjectURL(blob);
        var ov = document.createElement('div');
        ov.className = 'pfp-ov';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', 'Crop picture');
        ov.innerHTML = '<div class="pfp-card"><h2>Crop picture</h2><div class="pfp-stage"><img alt=""></div>' +
          '<p class="pfp-note">Drag to move. Scroll or pinch to zoom.</p>' +
          '<div class="pfp-actions"><button type="button" class="btn" data-x>Cancel</button>' +
          '<button type="button" class="btn btn-primary" data-ok disabled>Use picture</button></div></div>';
        document.body.appendChild(ov);
        var prevOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';

        var img = ov.querySelector('img');
        var okBtn = ov.querySelector('[data-ok]');
        var cancelBtn = ov.querySelector('[data-x]');
        var cropper = null;

        function done(result) {
          document.removeEventListener('keydown', onKey, true);
          if (cropper) { try { cropper.destroy(); } catch (e) {} }
          URL.revokeObjectURL(url);
          document.documentElement.style.overflow = prevOverflow;
          ov.remove();
          resolve(result);
        }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); done(null); }
          else if (e.key === 'Tab') {
            var items = [cancelBtn, okBtn].filter(function (b) { return !b.disabled; });
            if (!items.length) return;
            var i = items.indexOf(document.activeElement);
            e.preventDefault();
            items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
          }
        }
        document.addEventListener('keydown', onKey, true);
        cancelBtn.addEventListener('click', function () { done(null); });
        okBtn.addEventListener('click', function () {
          var d = cropper.getData(true);
          var size = Math.max(1, Math.min(d.width, d.height));
          var x = Math.min(Math.max(0, d.x), work.width - size);
          var y = Math.min(Math.max(0, d.y), work.height - size);
          done({ x: x, y: y, size: size });
        });

        img.onload = function () {
          cropper = new window.Cropper(img, {
            aspectRatio: 1, viewMode: 1, dragMode: 'move', autoCropArea: 0.92,
            guides: false, center: false, highlight: false, background: false,
            rotatable: false, scalable: false, checkOrientation: false, toggleDragModeOnDblclick: false,
            ready: function () { okBtn.disabled = false; okBtn.focus(); }
          });
        };
        img.src = url;
        cancelBtn.focus();
      }, 'image/jpeg', 0.9);
    });
  }

  /* ---------- 3. sharp square, small enough to send ---------- */
  function exportSquare(work, crop) {
    if (crop.size < 64) return Promise.reject(new UserError('Pick a larger area. The picture must be at least 64 x 64 pixels.'));
    var side = Math.min(crop.size, OUT_MAX);

    function attempt() {
      var c = document.createElement('canvas');
      c.width = c.height = side;
      var x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, side, side);
      x.imageSmoothingQuality = 'high';
      x.drawImage(work, crop.x, crop.y, crop.size, crop.size, 0, 0, side, side);

      var q = 0.94;
      return toBlob(c, 'image/webp', q).then(function (blob) {
        if (blob && blob.type === 'image/webp') return blob;
        return toBlob(c, 'image/jpeg', q);          /* Safari cannot write WebP: the server converts it */
      }).then(function shrink(blob) {
        if (!blob) throw new UserError('We could not prepare this photo. Try another one.');
        if (blob.size <= SEND_MAX) return blob;
        if (q > 0.72) { q -= 0.06; return toBlob(c, blob.type, q).then(shrink); }
        side = Math.floor(side * 0.85);
        if (side < 256) throw new UserError('We could not prepare this photo. Try another one.');
        return attempt();
      });
    }
    return attempt();
  }

  /* ---------- 4. upload ---------- */
  function upload(blob) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', ENDPOINT);
      x.responseType = 'json';
      x.timeout = 120000;
      x.withCredentials = true;
      x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
      x.setRequestHeader('X-CSRF-Token', CFG.csrf || '');
      x.upload.onprogress = function (e) {
        if (e.lengthComputable) status('Uploading ' + Math.min(99, Math.round(e.loaded / e.total * 100)) + '%');
      };
      x.onload = function () {
        var r = x.response;
        if (x.status >= 200 && x.status < 300 && r && r.ok) resolve(r);
        else reject(new UserError((r && r.error) || ('The upload failed (' + x.status + '). Please try again.')));
      };
      x.onerror = function () { reject(new UserError('Network problem. Check your connection and try again.')); };
      x.ontimeout = function () { reject(new UserError('The upload took too long. Try again on a faster connection.')); };
      x.send(blob);
    });
  }

  /* ---------- 5. update the page ---------- */
  function setAvatar(box, url, keepId) {
    if (!box) return;
    box.textContent = '';
    var im = document.createElement('img');
    im.alt = '';
    im.src = url;
    if (keepId) im.id = 'avatarImg';
    box.appendChild(im);
  }

  function applyResult(r) {
    var url = r.thumb || r.full;
    setAvatar($('avatarPreview'), url, true);
    var heads = document.querySelectorAll('.st-user .avatar');
    for (var i = 0; i < heads.length; i++) setAvatar(heads[i], url, false);
    var hid = $('avatarUrl');
    if (hid) hid.value = r.full || '';     /* the old save code still reads this field: keep it equal to what is already saved */
  }

  /* ---------- main flow ---------- */
  function handleFile(file) {
    if (busy) return;
    setBusy(true);
    var work = null;
    status('Reading photo...');
    Promise.resolve().then(function () {
      if (file.size > MAX_MB * 1048576) throw new UserError('That photo is larger than ' + MAX_MB + ' MB.');
      if (file.size < 200) throw new UserError('That file is empty.');
      return file.slice(0, 32).arrayBuffer();
    }).then(function (buf) {
      var kind = sniff(new Uint8Array(buf));
      if (!kind) throw new UserError('Unsupported file. Use JPG, PNG, WebP, HEIC, AVIF, GIF or BMP.');
      return decodeToCanvas(file, kind);
    }).then(function (canvas) {
      work = canvas;
      status('');
      return askCrop(work);
    }).then(function (crop) {
      if (!crop) { status(''); return null; }
      status('Optimizing...');
      return exportSquare(work, crop).then(function (blob) {
        status('Uploading 0%');
        return upload(blob);
      }).then(function (r) {
        applyResult(r);
        status('Picture updated.', 'ok');
        return r;
      });
    }).catch(function (e) {
      status(e && e.user ? e.message : 'We could not process this photo. Try a JPG, PNG or WebP.', 'err');
      if (!(e && e.user) && window.console) console.error('[pfp]', e);
    }).then(function () {
      work = null;
      setBusy(false);
    });
  }

  /* ---------- take over the existing controls ----------
     Listening on window in the capture phase means this runs before ANY other script's listener, whatever the load order,
     and whether that script listens on the button, the input, or the whole document. */
  window.addEventListener('click', function (e) {
    var t = e.target;
    var pick = t && t.closest ? t.closest('#avatarPick') : null;
    if (!pick) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var input = $('avatarInput');
    if (!busy && input) input.click();
  }, true);

  function takeFile(e) {
    var t = e.target;
    if (!t || t.id !== 'avatarInput') return;
    e.stopImmediatePropagation();
    if (e.type !== 'change') return;            /* the file is handled once, on "change" */
    var file = t.files && t.files[0];
    t.value = '';
    if (file) handleFile(file);
  }
  window.addEventListener('change', takeFile, true);
  window.addEventListener('input', takeFile, true);

  /* a visible sign that this script is running: type  document.documentElement.dataset.pfp  in the browser console */
  document.documentElement.setAttribute('data-pfp', '1');
  if (window.console && console.info) console.info('[pfp] new profile picture uploader is active');

  function prepareInput() {
    var input = $('avatarInput');
    if (input) input.setAttribute('accept', ACCEPT);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepareInput);
  else prepareInput();
})();
