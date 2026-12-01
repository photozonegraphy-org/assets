/* =====================================================================
   PhotoZone Graphy — banner picker for the Settings page (settings_banner.js)
   Upload to the CDN as  js/settings_banner.js  and load it in settings.php (after the cropperjs script).
   Self-contained: it makes its own crop window, so it never touches the profile-photo crop window in settings.js.
   Talks to the existing endpoints:  https://img.photozonegraphy.com/  (upload)  and  update_banner  (choose 0 none / 1 template / 2 custom).
   ===================================================================== */
(function () {
    'use strict';
    var root = document.getElementById('bannerSet');
    if (!root) return;
    var D = root.dataset;
    var state = { selected: parseInt(D.selected || '0', 10) || 0, image: D.image || '' };
    var RATIO = 4.35, busy = false, cropper = null;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var esc = function (s) { var d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; };

    function say(msg, type) {
        if (typeof window.toast === 'function') { try { window.toast(msg, type || 'info'); return; } catch (e) { } }
        var t = document.createElement('div'); t.className = 'bs-toast bs-toast-' + (type || 'info'); t.textContent = msg; document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3200);
    }

    /* ---- styles (kept here so the page needs no new stylesheet) ---- */
    var css = document.createElement('style');
    css.textContent =
        '.bs-prev{position:relative;aspect-ratio:4.35/1;min-height:96px;border-radius:14px;overflow:hidden;background:linear-gradient(135deg,#f3f4f6,#e5e7eb);border:1px solid rgba(128,128,128,.25)}' +
        '.bs-prev img,.bs-prev iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;pointer-events:none}' +
        '.bs-prev-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13px;opacity:.6}' +
        '.bs-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:14px}' +
        '.bs-opt{display:flex;flex-direction:column;gap:3px;text-align:left;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(128,128,128,.28);background:transparent;color:inherit;font:inherit;cursor:pointer}' +
        '.bs-opt:hover:not([disabled]){border-color:currentColor}' +
        '.bs-opt[aria-pressed="true"]{border-color:#0f1216;box-shadow:0 0 0 1px #0f1216 inset}' +
        '.bs-opt[disabled]{opacity:.5;cursor:not-allowed}' +
        '.bs-opt b{font-size:14px}.bs-opt small{font-size:12px;opacity:.7;line-height:1.4}' +
        '.bs-status{margin-top:10px;font-size:13px;min-height:18px;opacity:.8}' +
        '.bs-modal{position:fixed;inset:0;z-index:5000;background:rgba(15,18,22,.6);display:flex;align-items:center;justify-content:center;padding:16px}' +
        '.bs-box{background:#fff;color:#0f1216;width:100%;max-width:820px;max-height:94vh;display:flex;flex-direction:column;border-radius:16px;overflow:hidden}' +
        '.bs-box h3{margin:0;padding:16px 20px;font-size:17px;border-bottom:1px solid #e8eaee}' +
        '.bs-crop{flex:1;min-height:0;background:#111;padding:0;display:flex;align-items:center;justify-content:center;max-height:62vh;overflow:hidden}' +
        '.bs-crop img{max-width:100%;display:block}' +
        '.bs-note{margin:0;padding:10px 20px;font-size:12.5px;color:#5b6370}' +
        '.bs-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:1px solid #e8eaee}' +
        '.bs-foot button{height:38px;padding:0 16px;border-radius:10px;border:1px solid #d6dae1;background:#fff;color:#0f1216;font:600 13.5px system-ui,sans-serif;cursor:pointer}' +
        '.bs-foot button.bs-go{background:#0f1216;border-color:#0f1216;color:#fff}.bs-foot button[disabled]{opacity:.55;cursor:default}' +
        '.bs-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f1216;color:#fff;padding:10px 18px;border-radius:999px;font:500 13.5px system-ui,sans-serif;z-index:6000}.bs-toast-error{background:#c0352b}';
    document.head.appendChild(css);

    /* ---- preview + option buttons ---- */
    function paint() {
        var p = $('#bsPrev');
        if (state.selected === 1 && D.verified === '1') p.innerHTML = '<iframe src="photozone_banner?v=2" sandbox title="" tabindex="-1" aria-hidden="true"></iframe>';
        else if (state.selected === 2 && state.image) p.innerHTML = '<img src="' + esc(state.image) + '" alt="">';
        else p.innerHTML = '<div class="bs-prev-empty">No banner: visitors see a plain header</div>';
        var map = { '0': 'none', '1': 'tpl', '2': 'custom' };
        root.querySelectorAll('.bs-opt').forEach(function (b) { b.setAttribute('aria-pressed', String(map[String(state.selected)] === b.getAttribute('data-opt'))); });
    }
    function status(t) { var s = $('#bsStatus'); if (s) s.textContent = t || ''; }

    function choose(id, url) {
        if (busy) return Promise.resolve(false);
        busy = true;
        var body = { banner_id: id, csrf_token: D.csrf || '' };
        if (id === 2 && url) body.banner_url = url;
        return fetch('update_banner', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json(); })
            .then(function (r) {
                if (!r.success) { say(r.error || 'Could not change the banner.', 'error'); return false; }
                state.selected = id; if (id === 2 && url) state.image = url; paint();
                say(id === 0 ? 'Banner removed' : 'Banner updated', 'success'); return true;
            })
            .catch(function () { say('Network error. Please try again.', 'error'); return false; })
            .then(function (ok) { busy = false; return ok; });
    }

    root.addEventListener('click', function (e) {
        var b = e.target.closest('.bs-opt'); if (!b || b.disabled) return;
        var o = b.getAttribute('data-opt');
        if (o === 'none') choose(0);
        else if (o === 'tpl') choose(1);
        else if (o === 'custom') {
            if (state.image && state.selected !== 2) choose(2, state.image);       // reuse the picture already uploaded
            else $('#bsFile').click();
        } else if (o === 'upload') $('#bsFile').click();
    });

    /* ---- choose a picture, crop it, upload it ---- */
    var file = $('#bsFile');
    file.addEventListener('change', function () {
        var f = file.files && file.files[0]; file.value = '';
        if (!f) return;
        if (!/^image\/(jpeg|png|webp)$/i.test(f.type)) { say('Please choose a JPG, PNG or WebP picture.', 'error'); return; }
        if (f.size > 20 * 1024 * 1024) { say('That file is too large (20 MB at most).', 'error'); return; }
        if (typeof window.Cropper !== 'function') { say('The picture editor did not load. Reload the page and try again.', 'error'); return; }
        openCrop(URL.createObjectURL(f));
    });

    function openCrop(src) {
        var m = document.createElement('div'); m.className = 'bs-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
        m.innerHTML = '<div class="bs-box"><h3>Crop your banner</h3><div class="bs-crop"><img id="bsImg" alt=""></div>' +
            '<p class="bs-note">Drag to move, scroll to zoom. The crop matches the banner shape on your profile, so nothing gets stretched.</p>' +
            '<div class="bs-foot"><button type="button" id="bsCancel">Cancel</button><button type="button" class="bs-go" id="bsUse">Use this banner</button></div></div>';
        document.body.appendChild(m); document.body.style.overflow = 'hidden';
        var img = m.querySelector('#bsImg');
        function close() { if (cropper) { cropper.destroy(); cropper = null; } URL.revokeObjectURL(src); m.remove(); document.body.style.overflow = ''; }
        img.onload = function () { cropper = new window.Cropper(img, { aspectRatio: RATIO, viewMode: 1, dragMode: 'move', autoCropArea: 1, responsive: true, background: false, checkCrossOrigin: false }); };
        img.src = src;
        m.querySelector('#bsCancel').onclick = close;
        m.addEventListener('mousedown', function (e) { if (e.target === m) close(); });
        var use = m.querySelector('#bsUse');
        use.onclick = function () {
            if (!cropper || busy) return;
            use.disabled = true; use.textContent = 'Uploading…';
            var canvas = cropper.getCroppedCanvas({ width: 2000, height: Math.round(2000 / RATIO), imageSmoothingQuality: 'high' });
            toWebp(canvas, 1024 * 1024).then(upload).then(function (url) { return choose(2, url + (url.indexOf('?') > -1 ? '&' : '?') + 'v=' + Date.now()); })
                .then(function (ok) { if (ok) close(); else { use.disabled = false; use.textContent = 'Use this banner'; } })
                .catch(function (err) { say('Upload failed: ' + (err && err.message ? err.message : 'try again'), 'error'); use.disabled = false; use.textContent = 'Use this banner'; });
        };
    }

    function toWebp(canvas, maxBytes) {       // smaller and smaller quality until the file is under the limit
        return new Promise(function (resolve, reject) {
            var q = 0.92;
            (function next() {
                canvas.toBlob(function (b) {
                    if (!b) { reject(new Error('could not prepare the picture')); return; }
                    if (b.size <= maxBytes || q <= 0.45) resolve(b); else { q -= 0.1; next(); }
                }, 'image/webp', q);
            })();
        });
    }
    function upload(blob) {
        var key = D.folder + '/' + D.username + '_banner_' + D.suffix + '.webp';
        var fd = new FormData(); fd.append('file', blob, 'banner.webp'); fd.append('type', 'banner'); fd.append('key', key);
        status('Uploading…');
        return fetch('https://img.photozonegraphy.com/', { method: 'POST', body: fd })
            .then(function (r) { if (!r.ok) throw new Error('upload failed (' + r.status + ')'); return r.json(); })
            .then(function (j) { if (!j.url) throw new Error('no address returned'); return j.url; })
            .then(function (u) { status(''); return u; }, function (e) { status(''); throw e; });
    }

    paint();
})();