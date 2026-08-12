/* ============================================================
   PhotoZone Graphy — Juror Profile Page
   Static, cacheable JS. Reads its per-page config (juror id,
   CSRF token, gallery data, owner-editable collections, etc.)
   from window.PZG_DATA, which Juror.php sets in one small
   inline <script> block right before this file loads. This
   file itself never changes between jurors, so it can be
   served from Cloudflare with long-lived cache headers.
   ============================================================ */
(function () {
  'use strict';

  var PZG = window.PZG_DATA || {};
  var IS_OWNER = !!PZG.isOwner;

  /* ══════════════════════════════════════════════════════
     PUBLIC PAGE BEHAVIOR — runs for every visitor
     ══════════════════════════════════════════════════════ */
  var GALLERY = Array.isArray(PZG.gallery) ? PZG.gallery : [];
  window.__PZG_GALLERY__ = GALLERY;

  var rObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var above = e.boundingClientRect.top < 0;
      if (e.isIntersecting) {
        e.target.classList.remove('ou', 'od');
        e.target.classList.add('in');
      } else {
        e.target.classList.remove('in');
        e.target.classList.add(above ? 'ou' : 'od');
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('[data-r]').forEach(function (el) { rObs.observe(el); });

  var btt = document.getElementById('btt');
  window.addEventListener('scroll', function () {
    if (btt) btt.classList.toggle('vis', window.scrollY > 400);
  }, { passive: true });
  if (btt) btt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  var cntObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var target = +el.dataset.count;
      var suf = el.dataset.suf || '+';
      if (target === 0) { el.textContent = '0' + suf; return; }
      var current = 0;
      var step = target / 60;
      var timer = setInterval(function () {
        current += step;
        if (current >= target) {
          el.textContent = target + suf;
          clearInterval(timer);
        } else {
          el.textContent = Math.floor(current) + suf;
        }
      }, 20);
      cntObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(function (el) { cntObs.observe(el); });

  var loadMoreBtn = document.getElementById('loadMore');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', function () {
      var hidden = document.querySelectorAll('.tl-item.js-hide');
      var batch = Math.min(6, hidden.length);
      for (var i = 0; i < batch; i++) {
        (function (item, idx) {
          item.classList.remove('js-hide');
          setTimeout(function () {
            item.classList.add('in');
            item.style.opacity = '';
            item.style.transform = '';
            rObs.observe(item);
          }, idx * 80);
        })(hidden[i], i);
      }
      var remaining = hidden.length - batch;
      if (remaining <= 0) {
        this.textContent = 'All awards shown';
        this.disabled = true;
      } else {
        this.textContent = 'Load More Awards (' + remaining + ' remaining)';
      }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.faq-q');
    if (!btn) return;
    var item = btn.closest('.faq-item');
    var ans = item.querySelector('.faq-ans');
    var open = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach(function (i) {
      i.classList.remove('open');
      i.querySelector('.faq-ans').style.maxHeight = '0';
      i.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
    });
    if (!open) {
      item.classList.add('open');
      ans.style.maxHeight = ans.scrollHeight + 'px';
      btn.setAttribute('aria-expanded', 'true');
    }
  });

  var pc = document.getElementById('particles');
  if (pc) {
    var frag = document.createDocumentFragment();
    for (var pi = 0; pi < 24; pi++) {
      var p = document.createElement('div');
      p.className = 'particle';
      var s = Math.random() * 9 + 3;
      p.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (Math.random() * 100) + '%;top:' + (Math.random() * 100) + '%;animation-duration:' + (Math.random() * 14 + 10) + 's;animation-delay:' + (Math.random() * 7) + 's';
      frag.appendChild(p);
    }
    pc.appendChild(frag);
  }

  var imgObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var img = e.target.querySelector('img[data-src]');
      if (img) {
        img.src = img.dataset.src;
        img.addEventListener('load', function () { img.classList.add('lz'); }, { once: true });
        img.removeAttribute('data-src');
      }
      imgObs.unobserve(e.target);
    });
  }, { rootMargin: '300px' });
  document.querySelectorAll('.gal-item').forEach(function (el) { imgObs.observe(el); });

  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbCnt = document.getElementById('lbCnt');
  var lbIdx = 0;

  function openLb(i) {
    var g = window.__PZG_GALLERY__;
    if (!g.length) return;
    lbIdx = ((i % g.length) + g.length) % g.length;
    lb.classList.add('op');
    document.body.style.overflow = 'hidden';
    loadLb();
  }
  function closeLb() {
    lb.classList.remove('op');
    document.body.style.overflow = '';
  }
  function loadLb() {
    var g = window.__PZG_GALLERY__;
    lbImg.classList.remove('rdy');
    var item = g[lbIdx];
    lbImg.src = item.url;
    lbImg.alt = item.alt || '';
    lbCnt.textContent = (lbIdx + 1) + ' / ' + g.length;
    lbImg.onload = function () { lbImg.classList.add('rdy'); };
  }
  function lbNav(dir) {
    var g = window.__PZG_GALLERY__;
    lbIdx = ((lbIdx + dir + g.length) % g.length);
    loadLb();
  }
  window.openLb = openLb;

  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lbPrev) lbPrev.addEventListener('click', function () { lbNav(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { lbNav(1); });
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  document.querySelectorAll('.gal-item').forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (e.target.closest('.gal-owner-controls')) return;
      openLb(+el.dataset.idx);
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(+el.dataset.idx); }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (lb && lb.classList.contains('op')) {
      if (e.key === 'ArrowLeft') lbNav(-1);
      if (e.key === 'ArrowRight') lbNav(1);
      if (e.key === 'Escape') closeLb();
    }
    var vmodEl = document.getElementById('vmod');
    if (vmodEl && vmodEl.classList.contains('op') && e.key === 'Escape') closeVid();
  });

  var touchStartX = null;
  if (lb) {
    lb.addEventListener('touchstart', function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchStartX === null) return;
      var d = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(d) > 48) lbNav(d > 0 ? 1 : -1);
      touchStartX = null;
    }, { passive: true });
  }

  window.openCert = function (url) {
    lbImg.classList.remove('rdy');
    lb.classList.add('op');
    document.body.style.overflow = 'hidden';
    lbImg.src = url;
    lbImg.alt = 'Certificate';
    lbCnt.textContent = 'Certificate';
    lbImg.onload = function () { lbImg.classList.add('rdy'); };
  };

  var vmod = document.getElementById('vmod');
  var vfr = document.getElementById('vFrame');
  function openVid(url) {
    vfr.src = url.indexOf('?') !== -1 ? url + '&autoplay=1' : url + '?autoplay=1';
    vmod.classList.add('op');
    document.body.style.overflow = 'hidden';
  }
  function closeVid() {
    vfr.src = '';
    vmod.classList.remove('op');
    document.body.style.overflow = '';
  }
  window.openVid = openVid;
  var vClose = document.getElementById('vClose');
  if (vClose) vClose.addEventListener('click', closeVid);
  if (vmod) vmod.addEventListener('click', function (e) { if (e.target === vmod) closeVid(); });
  document.querySelectorAll('.talk-card').forEach(function (el) {
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  });

  /* ══════════════════════════════════════════════════════
     OWNER EDIT ENGINE — only wired up when PZG.isOwner is true
     ══════════════════════════════════════════════════════ */
  if (!IS_OWNER) return;

  var JUROR_ID = PZG.jurorId;
  var CSRF_TOKEN = PZG.csrfToken;
  var FULL_NAME = PZG.fullName;
  var COUNTRY = PZG.country;

  var SOCIALS = PZG.socials || [];
  var STATS = PZG.stats || [];
  var MEDIA = PZG.media || [];
  var STYLES = PZG.styles || [];
  var EQUIP = PZG.equip || [];
  var AWARDS = PZG.awards || [];
  var TALKS = PZG.talks || [];
  var FAQS = PZG.faqs || [];
  var PLATFORM_ICONS = PZG.platformIcons || {};
  var PLATFORM_NAMES = PZG.platformNames || {};

  function escHtml(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }

  function ownerPost(action, extra) {
    var fd = new FormData();
    fd.append('owner_action', action);
    fd.append('juror_id', JUROR_ID);
    fd.append('csrf_token', CSRF_TOKEN);
    Object.keys(extra || {}).forEach(function (k) {
      fd.append(k, extra[k] === null || extra[k] === undefined ? '' : extra[k]);
    });
    return fetch(window.location.pathname + window.location.search, { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Network error. Please try again.' }; });
  }

  var overlay = document.getElementById('omodOverlay');
  function openModal(id) {
    document.querySelectorAll('.omod').forEach(function (m) { m.classList.remove('op'); });
    overlay.classList.add('op');
    document.getElementById(id).classList.add('op');
    document.body.style.overflow = 'hidden';
  }
  function closeAllModals() {
    overlay.classList.remove('op');
    document.querySelectorAll('.omod').forEach(function (m) { m.classList.remove('op'); });
    document.body.style.overflow = '';
  }
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeAllModals(); });
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeAllModals); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('op')) closeAllModals(); });

  var openProfileBtn = document.getElementById('ownerOpenProfileModal');
  if (openProfileBtn) openProfileBtn.addEventListener('click', function () { openModal('omodProfile'); renderAllProfileLists(); });

  var MAX_WEBP_BYTES = 900 * 1024;
  var MAX_INPUT_BYTES = 30 * 1024 * 1024;

  function compressToWebp(fileOrBlob, cb) {
    if (fileOrBlob.size > MAX_INPUT_BYTES) { cb(null, 'File too large. Max 30 MB.'); return; }
    var img = new Image();
    var ou = URL.createObjectURL(fileOrBlob);
    img.onload = function () {
      URL.revokeObjectURL(ou);
      var W = img.naturalWidth, H = img.naturalHeight;
      var MD = 4096;
      if (W > MD || H > MD) { var r = Math.min(MD / W, MD / H); W = Math.round(W * r); H = Math.round(H * r); }
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);
      (function tryQ(q) {
        cv.toBlob(function (b) {
          if (!b) { cb(null, 'Compression failed.'); return; }
          if (b.size > MAX_WEBP_BYTES && (q - 0.07) >= 0.30) tryQ(q - 0.07);
          else cb(b, null);
        }, 'image/webp', q);
      })(0.85);
    };
    img.onerror = function () { URL.revokeObjectURL(ou); cb(null, 'Could not load image.'); };
    img.src = ou;
  }

  function cropToCanvas(imgEl, sx, sy, sw, sh, outW, outH) {
    var cv = document.createElement('canvas'); cv.width = outW; cv.height = outH;
    var ctx = cv.getContext('2d');
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, outW, outH);
    return cv;
  }

  function uploadToR2(blob, folder, onProgress) {
    return new Promise(function (resolve, reject) {
      var fd = new FormData();
      fd.append('owner_upload', '1');
      fd.append('juror_id', JUROR_ID);
      fd.append('csrf_token', CSRF_TOKEN);
      fd.append('folder', folder);
      fd.append('file', blob, folder + '.webp');
      var xhr = new XMLHttpRequest();
      xhr.open('POST', window.location.pathname + window.location.search, true);
      xhr.upload.onprogress = function (e) { if (e.lengthComputable && onProgress) onProgress(Math.round(e.loaded / e.total * 100)); };
      xhr.onload = function () {
        var res; try { res = JSON.parse(xhr.responseText); } catch (e) { res = {}; }
        if (xhr.status === 200 && res.ok) resolve(res);
        else reject(res.error || ('HTTP ' + xhr.status));
      };
      xhr.onerror = function () { reject('Network error during upload.'); };
      xhr.send(fd);
    });
  }

  function initCropper(cfg) {
    var state = { natW: 0, natH: 0, scale: 1, minScale: 1, x: 0, y: 0, dragging: false, lastX: 0, lastY: 0 };
    function layout() {
      var boxRect = cfg.boxEl.getBoundingClientRect();
      state.minScale = Math.max(boxRect.width / state.natW, boxRect.height / state.natH);
      state.scale = state.minScale;
      applyZoomSlider();
      centerImage();
      render();
    }
    function centerImage() {
      var boxRect = cfg.boxEl.getBoundingClientRect();
      var stageRect = cfg.stageEl.getBoundingClientRect();
      var dispW = state.natW * state.scale, dispH = state.natH * state.scale;
      state.x = (boxRect.left - stageRect.left) + (boxRect.width - dispW) / 2;
      state.y = (boxRect.top - stageRect.top) + (boxRect.height - dispH) / 2;
    }
    function applyZoomSlider() { if (cfg.zoomEl) cfg.zoomEl.value = 100; }
    function render() {
      cfg.imgEl.style.width = (state.natW * state.scale) + 'px';
      cfg.imgEl.style.height = (state.natH * state.scale) + 'px';
      cfg.imgEl.style.transform = 'translate(' + state.x + 'px, ' + state.y + 'px)';
    }
    function clamp() {
      var boxRect = cfg.boxEl.getBoundingClientRect();
      var stageRect = cfg.stageEl.getBoundingClientRect();
      var dispW = state.natW * state.scale, dispH = state.natH * state.scale;
      var boxL = boxRect.left - stageRect.left, boxT = boxRect.top - stageRect.top;
      var boxR = boxL + boxRect.width, boxB = boxT + boxRect.height;
      var minX = boxR - dispW, maxX = boxL;
      var minY = boxB - dispH, maxY = boxT;
      state.x = Math.min(maxX, Math.max(minX, state.x));
      state.y = Math.min(maxY, Math.max(minY, state.y));
    }
    cfg.imgEl.addEventListener('load', function () {
      state.natW = cfg.imgEl.naturalWidth;
      state.natH = cfg.imgEl.naturalHeight;
      layout();
    });
    function startDrag(clientX, clientY) { state.dragging = true; state.lastX = clientX; state.lastY = clientY; }
    function moveDrag(clientX, clientY) {
      if (!state.dragging) return;
      state.x += clientX - state.lastX;
      state.y += clientY - state.lastY;
      state.lastX = clientX; state.lastY = clientY;
      clamp(); render();
    }
    function endDrag() { state.dragging = false; }
    cfg.stageEl.addEventListener('mousedown', function (e) { startDrag(e.clientX, e.clientY); e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { moveDrag(e.clientX, e.clientY); });
    window.addEventListener('mouseup', endDrag);
    cfg.stageEl.addEventListener('touchstart', function (e) { var t = e.touches[0]; startDrag(t.clientX, t.clientY); }, { passive: true });
    cfg.stageEl.addEventListener('touchmove', function (e) {
      if (state.dragging) e.preventDefault();
      var t = e.touches[0]; moveDrag(t.clientX, t.clientY);
    }, { passive: false });
    cfg.stageEl.addEventListener('touchend', endDrag);
    if (cfg.zoomEl) {
      cfg.zoomEl.addEventListener('input', function () {
        var pct = +this.value / 100;
        var newScale = state.minScale * pct;
        var boxRect = cfg.boxEl.getBoundingClientRect();
        var stageRect = cfg.stageEl.getBoundingClientRect();
        var cx = (boxRect.left - stageRect.left) + boxRect.width / 2;
        var cy = (boxRect.top - stageRect.top) + boxRect.height / 2;
        var relX = (cx - state.x) / state.scale;
        var relY = (cy - state.y) / state.scale;
        state.scale = newScale;
        state.x = cx - relX * state.scale;
        state.y = cy - relY * state.scale;
        clamp(); render();
      });
    }
    return {
      reset: function () { layout(); },
      getCroppedCanvas: function (outW, outH) {
        var boxRect = cfg.boxEl.getBoundingClientRect();
        var stageRect = cfg.stageEl.getBoundingClientRect();
        var boxL = boxRect.left - stageRect.left, boxT = boxRect.top - stageRect.top;
        var sx = (boxL - state.x) / state.scale;
        var sy = (boxT - state.y) / state.scale;
        var sw = boxRect.width / state.scale;
        var sh = boxRect.height / state.scale;
        return cropToCanvas(cfg.imgEl, sx, sy, sw, sh, outW, outH);
      }
    };
  }

  (function heroModal() {
    var openBtn = document.getElementById('ownerChangeHeroBtn');
    var area = document.getElementById('heroUploadArea');
    var input = document.getElementById('heroFileInput');
    var cropWrap = document.getElementById('heroCropperWrap');
    var cropImg = document.getElementById('heroCropImg');
    var saveBtn = document.getElementById('heroSaveBtn');
    var progress = document.getElementById('heroProgress');
    var progressBar = document.getElementById('heroProgressBar');
    var status = document.getElementById('heroStatus');
    var zoomEl = document.getElementById('heroZoom');
    var cropper = null;
    if (!openBtn) return;

    openBtn.addEventListener('click', function () { resetHero(); openModal('omodHero'); });
    function resetHero() {
      area.style.display = 'block'; cropWrap.style.display = 'none';
      saveBtn.disabled = true; status.textContent = ''; progress.style.display = 'none';
      input.value = '';
    }
    area.addEventListener('click', function () { input.click(); });
    area.addEventListener('dragover', function (e) { e.preventDefault(); area.classList.add('drag'); });
    area.addEventListener('dragleave', function () { area.classList.remove('drag'); });
    area.addEventListener('drop', function (e) { e.preventDefault(); area.classList.remove('drag'); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', function () { if (input.files[0]) loadFile(input.files[0]); });

    function loadFile(file) {
      if (!file.type.startsWith('image/')) { status.textContent = 'Please choose an image file.'; return; }
      area.style.display = 'none'; cropWrap.style.display = 'block';
      cropImg.src = URL.createObjectURL(file);
      saveBtn.disabled = false;
      if (!cropper) {
        cropper = initCropper({ stageEl: document.getElementById('heroCropStage'), imgEl: cropImg, boxEl: document.getElementById('heroCropBox'), zoomEl: zoomEl });
      } else {
        cropper.reset();
      }
    }
    saveBtn.addEventListener('click', function () {
      if (!cropper) return;
      saveBtn.disabled = true; status.textContent = 'Saving…'; progress.style.display = 'block'; progressBar.style.width = '10%';
      var canvas = cropper.getCroppedCanvas(1600, 900);
      canvas.toBlob(function (rawBlob) {
        compressToWebp(rawBlob, function (webpBlob, err) {
          if (err) { status.textContent = err; saveBtn.disabled = false; progress.style.display = 'none'; return; }
          progressBar.style.width = '40%';
          uploadToR2(webpBlob, 'hero', function (pct) { progressBar.style.width = (40 + pct * 0.5) + '%'; })
            .then(function (res) {
              progressBar.style.width = '95%';
              return ownerPost('update_hero', { url: res.url });
            })
            .then(function (res) {
              if (!res.ok) { status.textContent = res.error || 'Save failed.'; saveBtn.disabled = false; return; }
              document.getElementById('heroBg').style.backgroundImage = "url('" + res.url + "')";
              progressBar.style.width = '100%';
              status.textContent = 'Saved.';
              setTimeout(closeAllModals, 500);
            })
            .catch(function () { status.textContent = 'Something went wrong.'; saveBtn.disabled = false; });
        });
      }, 'image/png');
    });
  })();

  (function portraitModal() {
    var openBtn = document.getElementById('ownerChangePortraitBtn');
    var area = document.getElementById('portraitUploadArea');
    var input = document.getElementById('portraitFileInput');
    var cropWrap = document.getElementById('portraitCropperWrap');
    var cropImg = document.getElementById('portraitCropImg');
    var saveBtn = document.getElementById('portraitSaveBtn');
    var progress = document.getElementById('portraitProgress');
    var progressBar = document.getElementById('portraitProgressBar');
    var status = document.getElementById('portraitStatus');
    var zoomEl = document.getElementById('portraitZoom');
    var cropper = null;
    if (!openBtn) return;

    openBtn.addEventListener('click', function () { resetPortrait(); openModal('omodPortrait'); });
    function resetPortrait() {
      area.style.display = 'block'; cropWrap.style.display = 'none';
      saveBtn.disabled = true; status.textContent = ''; progress.style.display = 'none';
      input.value = '';
    }
    area.addEventListener('click', function () { input.click(); });
    area.addEventListener('dragover', function (e) { e.preventDefault(); area.classList.add('drag'); });
    area.addEventListener('dragleave', function () { area.classList.remove('drag'); });
    area.addEventListener('drop', function (e) { e.preventDefault(); area.classList.remove('drag'); if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', function () { if (input.files[0]) loadFile(input.files[0]); });

    function loadFile(file) {
      if (!file.type.startsWith('image/')) { status.textContent = 'Please choose an image file.'; return; }
      area.style.display = 'none'; cropWrap.style.display = 'block';
      cropImg.src = URL.createObjectURL(file);
      saveBtn.disabled = false;
      if (!cropper) {
        cropper = initCropper({ stageEl: document.getElementById('portraitCropStage'), imgEl: cropImg, boxEl: document.getElementById('portraitCropBox'), zoomEl: zoomEl });
      } else {
        cropper.reset();
      }
    }
    saveBtn.addEventListener('click', function () {
      if (!cropper) return;
      saveBtn.disabled = true; status.textContent = 'Saving…'; progress.style.display = 'block'; progressBar.style.width = '10%';
      var canvas = cropper.getCroppedCanvas(750, 1000);
      canvas.toBlob(function (rawBlob) {
        compressToWebp(rawBlob, function (webpBlob, err) {
          if (err) { status.textContent = err; saveBtn.disabled = false; progress.style.display = 'none'; return; }
          progressBar.style.width = '40%';
          uploadToR2(webpBlob, 'portrait', function (pct) { progressBar.style.width = (40 + pct * 0.5) + '%'; })
            .then(function (res) {
              progressBar.style.width = '95%';
              return ownerPost('update_portrait', { url: res.url });
            })
            .then(function (res) {
              if (!res.ok) { status.textContent = res.error || 'Save failed.'; saveBtn.disabled = false; return; }
              document.getElementById('portraitImg').src = res.url;
              progressBar.style.width = '100%';
              status.textContent = 'Saved.';
              setTimeout(closeAllModals, 500);
            })
            .catch(function () { status.textContent = 'Something went wrong.'; saveBtn.disabled = false; });
        });
      }, 'image/png');
    });
  })();

  var editBioBtn = document.getElementById('ownerEditBioBtn');
  if (editBioBtn) editBioBtn.addEventListener('click', function () { openModal('omodBio'); });
  var bioSaveBtn = document.getElementById('bioSaveBtn');
  if (bioSaveBtn) bioSaveBtn.addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    var payload = { tagline: document.getElementById('bioTaglineInput').value };
    for (var b = 1; b <= 6; b++) payload['bio_' + b] = document.getElementById('bioPara' + b + 'Input').value;
    ownerPost('update_profile_text', payload).then(function (res) {
      btn.disabled = false;
      if (!res.ok) { alert(res.error || 'Save failed.'); return; }
      var tag = document.getElementById('heroTagline');
      if (tag) tag.textContent = payload.tagline;
      var wrap = document.getElementById('bioParasWrap');
      wrap.innerHTML = '';
      for (var b2 = 1; b2 <= 6; b2++) {
        var v = payload['bio_' + b2].trim();
        if (!v) continue;
        var p = document.createElement('p');
        p.innerHTML = escHtml(v).replace(/\n/g, '<br>');
        wrap.appendChild(p);
      }
      closeAllModals();
    });
  });

  document.querySelectorAll('.omod-pnav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.omod-pnav-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.omod-psec').forEach(function (p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelector('.omod-psec[data-psec="' + btn.dataset.psec + '"]').classList.add('active');
    });
  });

  function renderAllProfileLists() {
    renderSocials(); renderStats(); renderMedia(); renderStyles(); renderEquip(); renderAwards(); renderTalks(); renderFaqs();
  }

  function buildRow(id, viewHtml, editHtml) {
    return '<div class="omod-row" data-id="' + id + '">' +
      '<div class="omod-row-view">' + viewHtml +
      '<div class="omod-row-actions">' +
      '<button type="button" class="omod-icon-btn omod-row-edit" aria-label="Edit"><i class="fas fa-pen" aria-hidden="true"></i></button>' +
      '<button type="button" class="omod-icon-btn omod-row-del" aria-label="Delete"><i class="fas fa-trash" aria-hidden="true"></i></button>' +
      '</div></div>' +
      '<div class="omod-row-edit-form" style="display:none">' + editHtml + '</div>' +
      '</div>';
  }
  function toggleRowEdit(rowEl, onOpen) {
    var view = rowEl.querySelector('.omod-row-view');
    var form = rowEl.querySelector('.omod-row-edit-form');
    var opening = form.style.display === 'none';
    view.style.display = opening ? 'none' : 'flex';
    form.style.display = opening ? 'block' : 'none';
    if (opening && onOpen) onOpen();
  }

  function renderSocials() {
    var list = document.getElementById('pSocialsList');
    if (!SOCIALS.length) { list.innerHTML = '<p class="omod-empty">No social links yet.</p>'; return; }
    var platformOptions = Object.keys(PLATFORM_NAMES).map(function (k) { return '<option value="' + k + '">' + escHtml(PLATFORM_NAMES[k]) + '</option>'; }).join('');
    list.innerHTML = SOCIALS.map(function (s) {
      var icon = PLATFORM_ICONS[s.platform] || 'fas fa-link';
      var name = PLATFORM_NAMES[s.platform] || s.platform;
      var view = '<i class="' + icon + '" aria-hidden="true"></i><div class="omod-row-text"><strong>' + escHtml(s.label || name) + '</strong><span>' + escHtml(s.url) + '</span></div>';
      var edit = '<select class="e-platform">' + platformOptions + '</select>' +
        '<input type="url" class="e-url" placeholder="URL" value="' + escHtml(s.url) + '"/>' +
        '<input type="text" class="e-label" placeholder="Custom label" value="' + escHtml(s.label || '') + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(s.id, view, edit);
    }).join('');
    wireRowActions(list, SOCIALS, {
      deleteAction: 'social_delete',
      onDeleted: function () { renderSocials(); refreshBioSocials(); },
      onOpenEdit: function (rowEl, item) { rowEl.querySelector('.e-platform').value = item.platform; },
      onSave: function (rowEl, item) {
        return {
          action: 'social_edit',
          payload: {
            id: item.id,
            platform: rowEl.querySelector('.e-platform').value,
            url: rowEl.querySelector('.e-url').value.trim(),
            label: rowEl.querySelector('.e-label').value.trim()
          },
          apply: function (p) { item.platform = p.platform; item.url = p.url; item.label = p.label; },
          after: function () { renderSocials(); refreshBioSocials(); }
        };
      }
    });
  }
  var pSocialAddBtn = document.getElementById('pSocialAddBtn');
  if (pSocialAddBtn) pSocialAddBtn.addEventListener('click', function () {
    var platform = document.getElementById('pSocialPlatform').value;
    var url = document.getElementById('pSocialUrl').value.trim();
    var label = document.getElementById('pSocialLabel').value.trim();
    if (!url) { alert('Please enter a URL.'); return; }
    ownerPost('social_add', { platform: platform, url: url, label: label }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add link.'); return; }
      SOCIALS.push({ id: res.id, platform: platform, url: url, label: label });
      document.getElementById('pSocialUrl').value = '';
      document.getElementById('pSocialLabel').value = '';
      renderSocials();
      refreshBioSocials();
    });
  });
  function refreshBioSocials() {
    var wrap = document.getElementById('bioSocialsWrap');
    wrap.innerHTML = SOCIALS.map(function (s) {
      var icon = PLATFORM_ICONS[s.platform] || 'fas fa-link';
      var name = PLATFORM_NAMES[s.platform] || s.platform;
      var label = s.label || name;
      return '<a href="' + escHtml(s.url) + '" class="social-btn" target="_blank" rel="noopener noreferrer" aria-label="' + escHtml(label) + '" role="listitem"><i class="' + icon + '" aria-hidden="true"></i>' + escHtml(label) + '</a>';
    }).join('');
  }

  function renderStats() {
    var list = document.getElementById('pStatsList');
    if (!STATS.length) { list.innerHTML = '<p class="omod-empty">No stats yet.</p>'; return; }
    list.innerHTML = STATS.map(function (s) {
      var view = '<i class="' + escHtml(s.icon) + '" aria-hidden="true"></i><div class="omod-row-text"><strong>' + s.count_value + escHtml(s.suffix) + '</strong><span>' + escHtml(s.label) + '</span></div>';
      var edit = '<input type="text" class="e-icon" placeholder="Icon class" value="' + escHtml(s.icon) + '"/>' +
        '<input type="number" class="e-count" placeholder="Number" value="' + s.count_value + '" min="0"/>' +
        '<input type="text" class="e-suffix" placeholder="Suffix" value="' + escHtml(s.suffix) + '" maxlength="6"/>' +
        '<input type="text" class="e-label" placeholder="Label" value="' + escHtml(s.label) + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(s.id, view, edit);
    }).join('');
    wireRowActions(list, STATS, {
      deleteAction: 'stat_delete',
      onDeleted: refreshStatsSection,
      onSave: function (rowEl, item) {
        return {
          action: 'stat_edit',
          payload: {
            id: item.id,
            icon: rowEl.querySelector('.e-icon').value.trim() || 'fas fa-star',
            count_value: rowEl.querySelector('.e-count').value,
            suffix: rowEl.querySelector('.e-suffix').value.trim() || '+',
            label: rowEl.querySelector('.e-label').value.trim()
          },
          apply: function (p) { item.icon = p.icon; item.count_value = +p.count_value || 0; item.suffix = p.suffix; item.label = p.label; },
          after: function () { renderStats(); refreshStatsSection(); }
        };
      }
    });
  }
  var pStatAddBtn = document.getElementById('pStatAddBtn');
  if (pStatAddBtn) pStatAddBtn.addEventListener('click', function () {
    var icon = document.getElementById('pStatIcon').value.trim() || 'fas fa-star';
    var count_value = document.getElementById('pStatCount').value;
    var suffix = document.getElementById('pStatSuffix').value.trim() || '+';
    var label = document.getElementById('pStatLabel').value.trim();
    if (!label) { alert('Please enter a label.'); return; }
    ownerPost('stat_add', { icon: icon, count_value: count_value, suffix: suffix, label: label }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add stat.'); return; }
      STATS.push({ id: res.id, icon: icon, count_value: +count_value || 0, suffix: suffix, label: label });
      document.getElementById('pStatCount').value = '';
      document.getElementById('pStatLabel').value = '';
      renderStats(); refreshStatsSection();
    });
  });
  function refreshStatsSection() {
    var sec = document.getElementById('stats');
    var grid = document.getElementById('statsGrid');
    if (STATS.length) sec.style.display = '';
    grid.innerHTML = STATS.map(function (s) {
      return '<div class="stat-card in" data-id="' + s.id + '">' +
        '<div class="stat-icon"><i class="' + escHtml(s.icon) + '" aria-hidden="true"></i></div>' +
        '<div class="stat-num">' + s.count_value + escHtml(s.suffix) + '</div>' +
        '<div class="stat-lbl">' + escHtml(s.label) + '</div></div>';
    }).join('');
    if (!STATS.length) sec.style.display = 'none';
  }

  function renderMedia() {
    var list = document.getElementById('pMediaList');
    if (!MEDIA.length) { list.innerHTML = '<p class="omod-empty">No media badges yet.</p>'; return; }
    list.innerHTML = MEDIA.map(function (m) {
      var view = '<div class="omod-row-text"><strong>' + escHtml(m.name) + '</strong></div>';
      var edit = '<input type="text" class="e-name" placeholder="Name" value="' + escHtml(m.name) + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(m.id, view, edit);
    }).join('');
    wireRowActions(list, MEDIA, {
      deleteAction: 'media_delete',
      onDeleted: refreshMediaSection,
      onSave: function (rowEl, item) {
        return {
          action: 'media_edit',
          payload: { id: item.id, name: rowEl.querySelector('.e-name').value.trim() },
          apply: function (p) { item.name = p.name; },
          after: function () { renderMedia(); refreshMediaSection(); }
        };
      }
    });
  }
  var pMediaAddBtn = document.getElementById('pMediaAddBtn');
  if (pMediaAddBtn) pMediaAddBtn.addEventListener('click', function () {
    var name = document.getElementById('pMediaName').value.trim();
    if (!name) { alert('Please enter a name.'); return; }
    ownerPost('media_add', { name: name }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add.'); return; }
      MEDIA.push({ id: res.id, name: name });
      document.getElementById('pMediaName').value = '';
      renderMedia(); refreshMediaSection();
    });
  });
  function refreshMediaSection() {
    var sec = document.getElementById('media');
    var flex = document.getElementById('mediaFlex');
    if (MEDIA.length) sec.style.display = '';
    flex.innerHTML = MEDIA.map(function (m) { return '<div class="media-badge in" data-id="' + m.id + '">' + escHtml(m.name) + '</div>'; }).join('');
    if (!MEDIA.length) sec.style.display = 'none';
  }

  function renderStyles() {
    var list = document.getElementById('pStyleList');
    if (!STYLES.length) { list.innerHTML = '<p class="omod-empty">No style cards yet.</p>'; return; }
    list.innerHTML = STYLES.map(function (s) {
      var view = '<i class="' + escHtml(s.icon) + '" aria-hidden="true"></i><div class="omod-row-text"><strong>' + escHtml(s.title) + '</strong><span>' + escHtml(s.description) + '</span></div>';
      var edit = '<input type="text" class="e-icon" placeholder="Icon class" value="' + escHtml(s.icon) + '"/>' +
        '<input type="text" class="e-title" placeholder="Title" value="' + escHtml(s.title) + '"/>' +
        '<textarea class="e-desc" placeholder="Description">' + escHtml(s.description) + '</textarea>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(s.id, view, edit);
    }).join('');
    wireRowActions(list, STYLES, {
      deleteAction: 'style_delete',
      onDeleted: refreshStyleSection,
      onSave: function (rowEl, item) {
        return {
          action: 'style_edit',
          payload: {
            id: item.id,
            icon: rowEl.querySelector('.e-icon').value.trim() || 'fas fa-camera',
            title: rowEl.querySelector('.e-title').value.trim(),
            description: rowEl.querySelector('.e-desc').value.trim()
          },
          apply: function (p) { item.icon = p.icon; item.title = p.title; item.description = p.description; },
          after: function () { renderStyles(); refreshStyleSection(); }
        };
      }
    });
  }
  var pStyleAddBtn = document.getElementById('pStyleAddBtn');
  if (pStyleAddBtn) pStyleAddBtn.addEventListener('click', function () {
    var icon = document.getElementById('pStyleIcon').value.trim() || 'fas fa-camera';
    var title = document.getElementById('pStyleTitle').value.trim();
    var description = document.getElementById('pStyleDesc').value.trim();
    if (!title) { alert('Please enter a title.'); return; }
    ownerPost('style_add', { icon: icon, title: title, description: description }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add.'); return; }
      STYLES.push({ id: res.id, icon: icon, title: title, description: description });
      document.getElementById('pStyleTitle').value = '';
      document.getElementById('pStyleDesc').value = '';
      renderStyles(); refreshStyleSection();
    });
  });
  function refreshStyleSection() {
    var sec = document.getElementById('style');
    var grid = document.getElementById('styleGrid');
    if (STYLES.length) sec.style.display = '';
    grid.innerHTML = STYLES.map(function (s) {
      return '<div class="style-card in" data-id="' + s.id + '">' +
        '<div class="style-icon"><i class="' + escHtml(s.icon) + '" aria-hidden="true"></i></div>' +
        '<h3>' + escHtml(s.title) + '</h3><p>' + escHtml(s.description) + '</p></div>';
    }).join('');
    if (!STYLES.length) sec.style.display = 'none';
  }

  function renderEquip() {
    var list = document.getElementById('pEquipList');
    if (!EQUIP.length) { list.innerHTML = '<p class="omod-empty">No equipment listed yet.</p>'; return; }
    list.innerHTML = EQUIP.map(function (e) {
      var view = '<i class="' + escHtml(e.icon) + '" aria-hidden="true"></i><div class="omod-row-text"><strong>' + escHtml(e.label) + '</strong></div>';
      var edit = '<input type="text" class="e-icon" placeholder="Icon class" value="' + escHtml(e.icon) + '"/>' +
        '<input type="text" class="e-label" placeholder="Label" value="' + escHtml(e.label) + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(e.id, view, edit);
    }).join('');
    wireRowActions(list, EQUIP, {
      deleteAction: 'equip_delete',
      onDeleted: refreshEquipSection,
      onSave: function (rowEl, item) {
        return {
          action: 'equip_edit',
          payload: {
            id: item.id,
            icon: rowEl.querySelector('.e-icon').value.trim() || 'fas fa-camera',
            label: rowEl.querySelector('.e-label').value.trim()
          },
          apply: function (p) { item.icon = p.icon; item.label = p.label; },
          after: function () { renderEquip(); refreshEquipSection(); }
        };
      }
    });
  }
  var pEquipAddBtn = document.getElementById('pEquipAddBtn');
  if (pEquipAddBtn) pEquipAddBtn.addEventListener('click', function () {
    var icon = document.getElementById('pEquipIcon').value.trim() || 'fas fa-camera';
    var label = document.getElementById('pEquipLabel').value.trim();
    if (!label) { alert('Please enter a label.'); return; }
    ownerPost('equip_add', { icon: icon, label: label }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add.'); return; }
      EQUIP.push({ id: res.id, icon: icon, label: label });
      document.getElementById('pEquipLabel').value = '';
      renderEquip(); refreshEquipSection();
    });
  });
  function refreshEquipSection() {
    var box = document.getElementById('equipBox');
    var flex = document.getElementById('gearFlex');
    if (EQUIP.length) box.style.display = '';
    flex.innerHTML = EQUIP.map(function (e) { return '<span class="gear-pill" role="listitem" data-id="' + e.id + '"><i class="' + escHtml(e.icon) + '" aria-hidden="true"></i>' + escHtml(e.label) + '</span>'; }).join('');
    if (!EQUIP.length) box.style.display = 'none';
  }

  function renderAwards() {
    var list = document.getElementById('pAwardsList');
    if (!AWARDS.length) { list.innerHTML = '<p class="omod-empty">No awards yet.</p>'; return; }
    list.innerHTML = AWARDS.map(function (a) {
      var view = '<div class="omod-row-text"><strong>' + escHtml(a.award_year) + '</strong><span>' + escHtml(a.award_title) + '</span></div>' +
        (a.certificate_url ? '<img class="omod-row-thumb" src="' + escHtml(a.certificate_url) + '" alt=""/>' : '');
      var edit = '<input type="text" class="e-year" placeholder="Year" value="' + escHtml(a.award_year) + '" maxlength="10"/>' +
        '<textarea class="e-title" placeholder="Award title">' + escHtml(a.award_title) + '</textarea>' +
        '<div class="omod-upload-area omod-upload-area-sm e-cert-area"><input type="file" class="e-cert-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden/><i class="fas fa-cloud-arrow-up" aria-hidden="true"></i><span>Replace certificate image (optional)</span></div>' +
        '<p class="omod-status omod-status-sm e-cert-status"></p>' +
        '<input type="hidden" class="e-cert-url" value="' + escHtml(a.certificate_url || '') + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(a.id, view, edit);
    }).join('');
    list.querySelectorAll('.e-cert-area').forEach(function (area) {
      var fileInput = area.querySelector('.e-cert-file');
      var status = area.closest('.omod-row-edit-form').querySelector('.e-cert-status');
      var urlField = area.closest('.omod-row-edit-form').querySelector('.e-cert-url');
      area.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () {
        var file = fileInput.files[0];
        if (!file) return;
        status.textContent = 'Uploading…';
        compressToWebp(file, function (blob, err) {
          if (err) { status.textContent = err; return; }
          uploadToR2(blob, 'certificate').then(function (res) { urlField.value = res.url; status.textContent = 'Image ready.'; })
            .catch(function (e) { status.textContent = String(e); });
        });
      });
    });
    wireRowActions(list, AWARDS, {
      deleteAction: 'award_delete',
      onDeleted: refreshAwardsSection,
      onSave: function (rowEl, item) {
        return {
          action: 'award_edit',
          payload: {
            id: item.id,
            award_year: rowEl.querySelector('.e-year').value.trim(),
            award_title: rowEl.querySelector('.e-title').value.trim(),
            certificate_url: rowEl.querySelector('.e-cert-url').value || item.certificate_url || ''
          },
          apply: function (p) { item.award_year = p.award_year; item.award_title = p.award_title; item.certificate_url = p.certificate_url; },
          after: function () { renderAwards(); refreshAwardsSection(); }
        };
      }
    });
  }
  var pAwardUploadArea = document.getElementById('pAwardUploadArea');
  var pAwardFileInput = document.getElementById('pAwardFileInput');
  var pAwardCertUrl = document.getElementById('pAwardCertUrl');
  var pAwardUploadStatus = document.getElementById('pAwardUploadStatus');
  if (pAwardUploadArea) pAwardUploadArea.addEventListener('click', function () { pAwardFileInput.click(); });
  if (pAwardFileInput) pAwardFileInput.addEventListener('change', function () {
    var file = pAwardFileInput.files[0];
    if (!file) return;
    pAwardUploadStatus.textContent = 'Uploading…';
    compressToWebp(file, function (blob, err) {
      if (err) { pAwardUploadStatus.textContent = err; return; }
      uploadToR2(blob, 'certificate').then(function (res) {
        pAwardCertUrl.value = res.url;
        pAwardUploadStatus.textContent = 'Image ready.';
      }).catch(function (e) { pAwardUploadStatus.textContent = String(e); });
    });
  });
  var pAwardAddBtn = document.getElementById('pAwardAddBtn');
  if (pAwardAddBtn) pAwardAddBtn.addEventListener('click', function () {
    var award_year = document.getElementById('pAwardYear').value.trim();
    var award_title = document.getElementById('pAwardTitle').value.trim();
    var certificate_url = pAwardCertUrl.value;
    if (!award_title) { alert('Please enter an award title.'); return; }
    ownerPost('award_add', { award_year: award_year, award_title: award_title, certificate_url: certificate_url }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add award.'); return; }
      AWARDS.push({ id: res.id, award_year: award_year, award_title: award_title, certificate_url: certificate_url, is_hidden: 0 });
      document.getElementById('pAwardYear').value = '';
      document.getElementById('pAwardTitle').value = '';
      pAwardCertUrl.value = ''; pAwardUploadStatus.textContent = '';
      renderAwards(); refreshAwardsSection();
    });
  });
  function refreshAwardsSection() {
    var sec = document.getElementById('awards');
    var tl = document.getElementById('timeline');
    if (AWARDS.length) sec.style.display = '';
    tl.innerHTML = AWARDS.filter(function (a) { return !a.is_hidden; }).map(function (a) {
      return '<div class="tl-item in" data-id="' + a.id + '"><div class="tl-box"><div class="tl-yr">' + escHtml(a.award_year) + '</div><h3>' + escHtml(a.award_title) + '</h3>' +
        (a.certificate_url ? '<img class="cert-img" src="' + escHtml(a.certificate_url) + '" alt="Certificate — ' + escHtml(a.award_title) + '" loading="lazy" onclick="openCert(\'' + escHtml(a.certificate_url).replace(/'/g, "\\'") + '\')"/>' : '') +
        '</div></div>';
    }).join('');
    if (!AWARDS.length) sec.style.display = 'none';
  }

  function renderTalks() {
    var list = document.getElementById('pTalksList');
    if (!TALKS.length) { list.innerHTML = '<p class="omod-empty">No talks yet.</p>'; return; }
    list.innerHTML = TALKS.map(function (t) {
      var view = (t.thumbnail_url ? '<img class="omod-row-thumb" src="' + escHtml(t.thumbnail_url) + '" alt=""/>' : '') +
        '<div class="omod-row-text"><strong>' + escHtml(t.title) + '</strong></div>';
      var edit = '<input type="text" class="e-title" placeholder="Title" value="' + escHtml(t.title) + '"/>' +
        '<input type="url" class="e-embed" placeholder="YouTube or Vimeo link" value="' + escHtml(t.video_embed_url) + '"/>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(t.id, view, edit);
    }).join('');
    wireRowActions(list, TALKS, {
      deleteAction: 'talk_delete',
      onDeleted: refreshTalksSection,
      onSave: function (rowEl, item) {
        return {
          action: 'talk_edit',
          payload: {
            id: item.id,
            title: rowEl.querySelector('.e-title').value.trim(),
            video_embed_url: rowEl.querySelector('.e-embed').value.trim()
          },
          apply: function (p, res) { item.title = p.title; item.video_embed_url = res.embed; item.thumbnail_url = res.thumb; },
          after: function () { renderTalks(); refreshTalksSection(); }
        };
      }
    });
  }
  var pTalkAddBtn = document.getElementById('pTalkAddBtn');
  if (pTalkAddBtn) pTalkAddBtn.addEventListener('click', function () {
    var title = document.getElementById('pTalkTitle').value.trim();
    var video_embed_url = document.getElementById('pTalkEmbed').value.trim();
    if (!title || !video_embed_url) { alert('Please enter a title and video link.'); return; }
    ownerPost('talk_add', { title: title, video_embed_url: video_embed_url }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add talk.'); return; }
      TALKS.push({ id: res.id, title: title, video_embed_url: res.embed, thumbnail_url: res.thumb });
      document.getElementById('pTalkTitle').value = '';
      document.getElementById('pTalkEmbed').value = '';
      renderTalks(); refreshTalksSection();
    });
  });
  function refreshTalksSection() {
    var sec = document.getElementById('talks');
    var grid = document.getElementById('talksGrid');
    if (TALKS.length) sec.style.display = '';
    grid.classList.toggle('single-talk', TALKS.length === 1);
    grid.innerHTML = TALKS.map(function (t) {
      var style = t.thumbnail_url ? "background-image:url('" + t.thumbnail_url + "');background-size:cover;background-position:center;" : 'background:var(--dark2);';
      var safeUrl = t.video_embed_url.replace(/'/g, "\\'");
      return '<div class="talk-card in" data-id="' + t.id + '" onclick="openVid(\'' + safeUrl + '\')" tabindex="0" role="button" aria-label="Watch: ' + escHtml(t.title) + '">' +
        '<div class="talk-thumb" style="' + style + '" role="img" aria-label="' + escHtml(t.title) + '"><div class="talk-play"><i class="fas fa-play" aria-hidden="true"></i></div></div>' +
        '<div class="talk-body"><h3>' + escHtml(t.title) + '</h3></div></div>';
    }).join('');
    if (!TALKS.length) sec.style.display = 'none';
  }

  function renderFaqs() {
    var list = document.getElementById('pFaqList');
    if (!FAQS.length) { list.innerHTML = '<p class="omod-empty">No FAQ items yet.</p>'; return; }
    list.innerHTML = FAQS.map(function (f) {
      var view = '<div class="omod-row-text"><strong>' + escHtml(f.question) + '</strong><span>' + escHtml(f.answer) + '</span></div>';
      var edit = '<input type="text" class="e-q" placeholder="Question" value="' + escHtml(f.question) + '"/>' +
        '<textarea class="e-a" placeholder="Answer">' + escHtml(f.answer) + '</textarea>' +
        '<div class="omod-row-edit-actions"><button type="button" class="omod-btn-save">Save</button><button type="button" class="omod-btn-cancel">Cancel</button></div>';
      return buildRow(f.id, view, edit);
    }).join('');
    wireRowActions(list, FAQS, {
      deleteAction: 'faq_delete',
      onDeleted: refreshFaqSection,
      onSave: function (rowEl, item) {
        return {
          action: 'faq_edit',
          payload: {
            id: item.id,
            question: rowEl.querySelector('.e-q').value.trim(),
            answer: rowEl.querySelector('.e-a').value.trim()
          },
          apply: function (p) { item.question = p.question; item.answer = p.answer; },
          after: function () { renderFaqs(); refreshFaqSection(); }
        };
      }
    });
  }
  var pFaqAddBtn = document.getElementById('pFaqAddBtn');
  if (pFaqAddBtn) pFaqAddBtn.addEventListener('click', function () {
    var question = document.getElementById('pFaqQ').value.trim();
    var answer = document.getElementById('pFaqA').value.trim();
    if (!question || !answer) { alert('Please fill in both fields.'); return; }
    ownerPost('faq_add', { question: question, answer: answer }).then(function (res) {
      if (!res.ok) { alert(res.error || 'Could not add.'); return; }
      FAQS.push({ id: res.id, question: question, answer: answer });
      document.getElementById('pFaqQ').value = '';
      document.getElementById('pFaqA').value = '';
      renderFaqs(); refreshFaqSection();
    });
  });
  function refreshFaqSection() {
    var sec = document.getElementById('faq');
    var list = document.getElementById('faqList');
    if (FAQS.length) sec.style.display = '';
    list.innerHTML = FAQS.map(function (f, idx) {
      return '<div class="faq-item" data-id="' + f.id + '"><button class="faq-q" aria-expanded="false" aria-controls="faq-ans-' + idx + '"><span>' + escHtml(f.question) + '</span><span class="faq-ic" aria-hidden="true"><i class="fas fa-plus"></i></span></button>' +
        '<div class="faq-ans" id="faq-ans-' + idx + '" role="region"><div class="faq-ai"><p>' + escHtml(f.answer) + '</p></div></div></div>';
    }).join('');
    if (!FAQS.length) sec.style.display = 'none';
  }

  function wireRowActions(listEl, items, opts) {
    var rows = listEl.querySelectorAll('.omod-row');
    rows.forEach(function (rowEl, i) {
      var item = items[i];
      var editBtn = rowEl.querySelector('.omod-row-edit');
      if (editBtn) editBtn.addEventListener('click', function () {
        toggleRowEdit(rowEl, function () { if (opts.onOpenEdit) opts.onOpenEdit(rowEl, item); });
      });
      var delBtn = rowEl.querySelector('.omod-row-del');
      if (delBtn) delBtn.addEventListener('click', function () {
        if (!confirm('Delete this item?')) return;
        ownerPost(opts.deleteAction, { id: item.id }).then(function (res) {
          if (!res.ok) { alert(res.error || 'Could not delete.'); return; }
          items.splice(i, 1);
          if (opts.onDeleted) opts.onDeleted();
        });
      });
      var cancelBtn = rowEl.querySelector('.omod-btn-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { toggleRowEdit(rowEl); });
      var saveBtn = rowEl.querySelector('.omod-btn-save');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        var spec = opts.onSave(rowEl, item);
        if (!spec) return;
        saveBtn.disabled = true;
        ownerPost(spec.action, spec.payload).then(function (res) {
          saveBtn.disabled = false;
          if (!res.ok) { alert(res.error || 'Save failed.'); return; }
          spec.apply(spec.payload, res);
          if (spec.after) spec.after();
        });
      });
    });
  }

  var galPendingUrl = null, galPendingW = 0, galPendingH = 0, galEditingId = null;

  var ownerAddGalleryBtn = document.getElementById('ownerAddGalleryBtn');
  if (ownerAddGalleryBtn) ownerAddGalleryBtn.addEventListener('click', function () { openGalleryModal(null); });
  document.querySelectorAll('.gal-owner-edit').forEach(function (btn) { btn.addEventListener('click', function () { openGalleryModal(+btn.dataset.gid); }); });
  document.querySelectorAll('.gal-owner-delete').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var gid = +btn.dataset.gid;
      if (!confirm('Delete this photo?')) return;
      ownerPost('gallery_delete', { id: gid }).then(function (res) {
        if (!res.ok) { alert(res.error || 'Could not delete.'); return; }
        var el = document.querySelector('.gal-item[data-id="' + gid + '"]');
        if (el) el.remove();
        removeFromGalleryArray(gid);
        var hint = document.getElementById('galEmptyHint');
        if (hint && !document.querySelectorAll('.gal-item').length) hint.style.display = 'block';
      });
    });
  });

  function openGalleryModal(gid) {
    galEditingId = gid; galPendingUrl = null; galPendingW = 0; galPendingH = 0;
    document.getElementById('galEditId').value = gid || '';
    document.getElementById('galUploadArea').style.display = 'block';
    document.getElementById('galExistingPreview').style.display = 'none';
    document.getElementById('galStatus').textContent = '';
    document.getElementById('galProgress').style.display = 'none';
    document.getElementById('galFileInput').value = '';
    document.getElementById('galUploadLabel').textContent = gid ? 'Upload a new image to replace this one' : 'Click or drag & drop an image';
    if (gid) {
      var el = document.querySelector('.gal-item[data-id="' + gid + '"] img');
      document.getElementById('galAltInput').value = el ? el.alt : '';
      var prev = document.getElementById('galExistingPreview');
      if (el) { prev.src = el.src || el.dataset.src; prev.style.display = 'block'; }
    } else {
      document.getElementById('galAltInput').value = '';
    }
    openModal('omodGallery');
  }

  var galArea = document.getElementById('galUploadArea');
  var galInput = document.getElementById('galFileInput');
  if (galArea) {
    galArea.addEventListener('click', function () { galInput.click(); });
    galArea.addEventListener('dragover', function (e) { e.preventDefault(); galArea.classList.add('drag'); });
    galArea.addEventListener('dragleave', function () { galArea.classList.remove('drag'); });
    galArea.addEventListener('drop', function (e) { e.preventDefault(); galArea.classList.remove('drag'); if (e.dataTransfer.files[0]) handleGalFile(e.dataTransfer.files[0]); });
  }
  if (galInput) galInput.addEventListener('change', function () { if (galInput.files[0]) handleGalFile(galInput.files[0]); });

  function handleGalFile(file) {
    if (!file.type.startsWith('image/')) { document.getElementById('galStatus').textContent = 'Please choose an image file.'; return; }
    var status = document.getElementById('galStatus');
    var progress = document.getElementById('galProgress');
    var bar = document.getElementById('galProgressBar');
    status.textContent = 'Preparing…'; progress.style.display = 'block'; bar.style.width = '10%';
    var dimImg = new Image();
    var objUrl = URL.createObjectURL(file);
    dimImg.onload = function () {
      galPendingW = dimImg.naturalWidth; galPendingH = dimImg.naturalHeight;
      URL.revokeObjectURL(objUrl);
      compressToWebp(file, function (blob, err) {
        if (err) { status.textContent = err; progress.style.display = 'none'; return; }
        bar.style.width = '45%';
        uploadToR2(blob, 'gallery', function (pct) { bar.style.width = (45 + pct * 0.45) + '%'; })
          .then(function (res) {
            galPendingUrl = res.url;
            bar.style.width = '100%';
            status.textContent = 'Image ready.';
          })
          .catch(function (e) { status.textContent = String(e); progress.style.display = 'none'; });
      });
    };
    dimImg.src = objUrl;
  }

  var galSaveBtn = document.getElementById('galSaveBtn');
  if (galSaveBtn) galSaveBtn.addEventListener('click', function () {
    var alt = document.getElementById('galAltInput').value.trim();
    var status = document.getElementById('galStatus');
    if (!galEditingId && !galPendingUrl) { status.textContent = 'Please upload a photo first.'; return; }

    if (galEditingId) {
      var payload = { id: galEditingId, alt_text: alt };
      if (galPendingUrl) { payload.image_url = galPendingUrl; payload.image_width = galPendingW; payload.image_height = galPendingH; }
      ownerPost('gallery_edit', payload).then(function (res) {
        if (!res.ok) { status.textContent = res.error || 'Save failed.'; return; }
        var el = document.querySelector('.gal-item[data-id="' + galEditingId + '"] img');
        if (el) {
          el.alt = res.alt;
          if (galPendingUrl) { el.src = galPendingUrl; el.removeAttribute('data-src'); }
        }
        updateGalleryArrayItem(galEditingId, res.alt, galPendingUrl);
        closeAllModals();
      });
    } else {
      ownerPost('gallery_add', { image_url: galPendingUrl, alt_text: alt, image_width: galPendingW, image_height: galPendingH }).then(function (res) {
        if (!res.ok) { status.textContent = res.error || 'Save failed.'; return; }
        var hint = document.getElementById('galEmptyHint');
        if (hint) hint.style.display = 'none';
        var masonry = document.getElementById('galMasonry');
        var idx = masonry.querySelectorAll('.gal-item').length;
        var div = document.createElement('div');
        div.className = 'gal-item';
        div.dataset.idx = idx;
        div.dataset.id = res.id;
        div.setAttribute('role', 'button'); div.setAttribute('tabindex', '0');
        div.innerHTML = '<img src="' + galPendingUrl + '" alt="' + escHtml(res.alt) + '" loading="lazy"/><div class="gal-ov"><i class="fas fa-expand gal-ic" aria-hidden="true"></i></div>' +
          '<div class="gal-owner-controls"><button type="button" class="gal-owner-btn gal-owner-edit" data-gid="' + res.id + '" aria-label="Edit photo details"><i class="fas fa-pen" aria-hidden="true"></i></button>' +
          '<button type="button" class="gal-owner-btn gal-owner-delete" data-gid="' + res.id + '" aria-label="Delete photo"><i class="fas fa-trash" aria-hidden="true"></i></button></div>';
        masonry.appendChild(div);
        div.querySelector('.gal-owner-edit').addEventListener('click', function (e) { e.stopPropagation(); openGalleryModal(res.id); });
        div.querySelector('.gal-owner-delete').addEventListener('click', function (e) {
          e.stopPropagation();
          if (!confirm('Delete this photo?')) return;
          ownerPost('gallery_delete', { id: res.id }).then(function (r) {
            if (!r.ok) { alert(r.error || 'Could not delete.'); return; }
            div.remove();
            removeFromGalleryArray(res.id);
          });
        });
        div.addEventListener('click', function (e) { if (!e.target.closest('.gal-owner-controls')) window.openLb(idx); });
        addToGalleryArray(res.id, galPendingUrl, res.alt, galPendingW, galPendingH);
        closeAllModals();
      });
    }
  });

  function reindexGalleryDom() {
    document.querySelectorAll('#galMasonry .gal-item').forEach(function (el, i) { el.dataset.idx = i; });
  }
  function removeFromGalleryArray(id) {
    var g = window.__PZG_GALLERY__;
    var i = g.findIndex(function (item) { return item.id === id; });
    if (i !== -1) g.splice(i, 1);
    reindexGalleryDom();
  }
  function updateGalleryArrayItem(id, alt, newUrl) {
    var g = window.__PZG_GALLERY__;
    var item = g.find(function (item) { return item.id === id; });
    if (item) { item.alt = alt; if (newUrl) item.url = newUrl; }
  }
  function addToGalleryArray(id, url, alt, w, h) {
    window.__PZG_GALLERY__.push({ id: id, url: url, alt: alt, w: w || 0, h: h || 0 });
    reindexGalleryDom();
  }

})();
