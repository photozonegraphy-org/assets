/* PhotoZone Graphy — juror page editor. Config comes from window.PZE (set by juror_edit.php). */
(function () {
  'use strict';
  var E = window.PZE, cfg = E.cfg;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ───────── tiny DOM helper (text always via textContent: nothing user-supplied is ever parsed as HTML) ───────── */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag), val;
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'value') val = v;
      else if (k === 'checked') e.checked = !!v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c == null || c === false) return; e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); });
    if (val !== undefined) e.value = val;
    return e;
  }
  function opts(list, cur) { return list.map(function (o) { return h('option', { value: o[0], text: o[1], selected: String(o[0]) === String(cur) }); }); }
  function fmtKB(b) { return b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.round(b / 1024) + ' KB'; }

  var toastT;
  function toast(msg, type) {
    var t = $('#toast'); t.textContent = msg; t.className = 'pe-toast show' + (type === 'err' ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'pe-toast'; }, type === 'err' ? 5200 : 2200);
  }
  function api(action, data) {
    var fd = new FormData();
    fd.append('owner_action', action); fd.append('slug', E.slug); fd.append('csrf_token', E.csrf);
    Object.keys(data || {}).forEach(function (k) { var v = data[k]; fd.append(k, v !== null && typeof v === 'object' ? JSON.stringify(v) : (v == null ? '' : v)); });
    return fetch(E.url, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Network error. Please try again.' }; });
  }
  function busy(btn, p) { if (btn) btn.disabled = true; return p.then(function (r) { if (btn) btn.disabled = false; return r; }); }
  function refreshPreview() { var p = $('#pvPane'); if (p && !p.hidden && window.pvLoad) window.pvLoad(); }
  function saveCfg(btn, msg) {
    return busy(btn, api('save_config', { config: cfg })).then(function (r) {
      if (r.ok) { if (r.cfg) { cfg = r.cfg; E.cfg = cfg; } toast(msg || 'Saved'); refreshPreview(); } else toast(r.error || 'Could not save.', 'err');
      return r;
    });
  }

  /* ───────── images: crop + compress in the browser, then upload ───────── */
  function loadBitmap(file) {
    if (window.createImageBitmap) return createImageBitmap(file).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That file could not be read as an image.')); };
      i.src = u;
    });
  }
  function toBlob(cv, q) { return new Promise(function (r) { cv.toBlob(r, 'image/webp', q); }); }
  async function fitWebp(file, o) {
    var src = await loadBitmap(file);
    var iw = src.width || src.naturalWidth, ih = src.height || src.naturalHeight;
    var sx = 0, sy = 0, sw = iw, sh = ih;
    if (o.aspect) {
      if (sw / sh > o.aspect) { sw = Math.round(sh * o.aspect); sx = Math.round((iw - sw) / 2); }
      else { sh = Math.round(sw / o.aspect); sy = Math.round((ih - sh) * o.focus); }
    }
    var s = Math.min(1, o.maxDim / Math.max(sw, sh));
    var w = Math.round(sw * s), hh = Math.round(sh * s);
    for (var pass = 0; pass < 14; pass++) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
      var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, sx, sy, sw, sh, 0, 0, w, hh);
      var top = await toBlob(cv, 0.92);
      if (!top) throw new Error('This browser cannot encode WebP. Use Chrome, Edge or Firefox.');
      if (top.size <= o.maxBytes) return { blob: top, width: w, height: hh };
      var low = await toBlob(cv, 0.5);
      if (low && low.size <= o.maxBytes) {
        var lo = 0.5, hi = 0.92, best = low;
        for (var i = 0; i < 6; i++) { var mid = (lo + hi) / 2, b = await toBlob(cv, mid); if (b && b.size <= o.maxBytes) { best = b; lo = mid; } else hi = mid; }
        return { blob: best, width: w, height: hh };
      }
      w = Math.round(w * 0.88); hh = Math.round(hh * 0.88);
      if (Math.min(w, hh) < 160) break;
    }
    throw new Error('This image could not be used. Please try another one.');
  }
  function uploadBlob(blob, folder, onp) {
    return new Promise(function (resolve, reject) {
      var fd = new FormData();
      fd.append('owner_upload', '1'); fd.append('slug', E.slug); fd.append('csrf_token', E.csrf); fd.append('folder', folder); fd.append('file', blob, folder + '.webp');
      var x = new XMLHttpRequest(); x.open('POST', E.url);
      x.upload.onprogress = function (e) { if (e.lengthComputable && onp) onp(Math.round(e.loaded / e.total * 100)); };
      x.onload = function () { var r = {}; try { r = JSON.parse(x.responseText); } catch (e) { } if (x.status === 200 && r.ok) resolve(r); else reject(new Error(r.error || 'Upload failed.')); };
      x.onerror = function () { reject(new Error('Network error while uploading.')); };
      x.send(fd);
    });
  }
  /* o: {folder, aspect, maxDim, maxBytes, current, button, onUploaded(url) → Promise|undefined} */
  function imageStage(o) {
    var st = { blob: null, file: null };
    var prev = h('img', { class: 'pv', alt: '' });
    if (o.current) prev.src = o.current; else prev.hidden = true;
    var input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    var focus = o.aspect ? h('input', { type: 'range', min: 0, max: 100, value: 50 }) : null;
    var status = h('div', { class: 'st' });
    var go = h('button', { type: 'button', class: 'pe-btn sm', text: o.button || 'Upload and use this image', disabled: true });
    function say(t, c) { status.textContent = t; status.className = 'st' + (c ? ' ' + c : ''); }
    async function process() {
      if (!st.file) return;
      if (st.file.size > (E.inputMax || 52428800)) { st.blob = null; go.disabled = true; say('That file is over 50 MB. Please choose a smaller one.', 'err'); return; }
      go.disabled = true; say('Preparing the image…');
      try {
        var r = await fitWebp(st.file, { aspect: o.aspect, focus: focus ? focus.value / 100 : 0.5, maxDim: o.maxDim, maxBytes: o.maxBytes });
        st.blob = r.blob; prev.src = URL.createObjectURL(r.blob); prev.hidden = false;
        say('Ready to upload · ' + r.width + ' × ' + r.height + ' px', 'ok'); go.disabled = false;
      } catch (e) { st.blob = null; say(e.message, 'err'); }
    }
    input.addEventListener('change', function () { st.file = input.files[0] || null; process(); });
    if (focus) focus.addEventListener('change', process);
    go.addEventListener('click', function () {
      if (!st.blob) return;
      go.disabled = true; say('Uploading… 0%');
      uploadBlob(st.blob, o.folder, function (p) { say('Uploading… ' + p + '%'); }).then(function (res) {
        return Promise.resolve(o.onUploaded ? o.onUploaded(res.url) : null).then(function () { say('Saved.', 'ok'); st.blob = null; });
      }).catch(function (e) { say(e.message || 'Upload failed.', 'err'); go.disabled = false; });
    });
    return h('div', { class: 'pe-stage' }, [prev,
      h('div', { class: 'pe-f' }, [h('span', { text: o.label || 'Choose an image' }), input]),
      focus ? h('div', { class: 'pe-f', style: 'margin-top:10px' }, [h('span', { text: 'Which part to keep when cropping (top ↔ bottom)' }), focus]) : null,
      h('div', { class: 'pe-bar', style: 'border:0;margin:8px 0 0;padding:0' }, [go]), status]);
  }

var ICONS = [["fas fa-trophy", "Trophy"], ["fas fa-award", "Award"], ["fas fa-medal", "Medal"], ["fas fa-ribbon", "Ribbon"], ["fas fa-certificate", "Certificate"], ["fas fa-crown", "Crown"], ["fas fa-gem", "Gem"], ["fas fa-star", "Star"], ["fas fa-thumbs-up", "Thumbs up"], ["fas fa-heart", "Heart"], ["fas fa-camera", "Camera"], ["fas fa-camera-retro", "Retro camera"], ["fas fa-video", "Video"], ["fas fa-film", "Film"], ["fas fa-image", "Photo"], ["fas fa-images", "Photos"], ["fas fa-palette", "Palette"], ["fas fa-paintbrush", "Brush"], ["fas fa-wand-magic-sparkles", "Magic"], ["fas fa-lightbulb", "Idea"], ["fas fa-eye", "Eye"], ["fas fa-bullseye", "Target"], ["fas fa-compass", "Compass"], ["fas fa-map", "Map"], ["fas fa-location-dot", "Place"], ["fas fa-globe", "Globe"], ["fas fa-earth-americas", "World"], ["fas fa-plane", "Travel"], ["fas fa-mountain-sun", "Landscape"], ["fas fa-sun", "Sun"], ["fas fa-moon", "Night"], ["fas fa-cloud", "Cloud"], ["fas fa-bolt", "Lightning"], ["fas fa-fire", "Fire"], ["fas fa-leaf", "Nature"], ["fas fa-tree", "Tree"], ["fas fa-water", "Water"], ["fas fa-paw", "Wildlife"], ["fas fa-dove", "Bird"], ["fas fa-user", "Person"], ["fas fa-users", "People"], ["fas fa-user-tie", "Professional"], ["fas fa-child", "Child"], ["fas fa-graduation-cap", "Education"], ["fas fa-book", "Book"], ["fas fa-book-open", "Open book"], ["fas fa-newspaper", "News"], ["fas fa-microphone", "Talk"], ["fas fa-chalkboard-user", "Teaching"], ["fas fa-handshake", "Partners"], ["fas fa-briefcase", "Work"], ["fas fa-building", "Building"], ["fas fa-flag", "Flag"], ["fas fa-clock", "Time"], ["fas fa-calendar", "Date"], ["fas fa-check", "Done"], ["fas fa-shield-halved", "Trust"], ["fas fa-rocket", "Launch"], ["fas fa-gift", "Gift"], ["fas fa-music", "Music"], ["fas fa-tv", "Screen"], ["fas fa-print", "Print"], ["fas fa-sliders", "Settings"], ["fas fa-circle-dot", "Lens"], ["fas fa-layer-group", "Layers"], ["fas fa-expand", "Frame"], ["fas fa-chart-line", "Growth"], ["fas fa-hashtag", "Tag"], ["fas fa-envelope", "Mail"], ["fas fa-link", "Link"]];
  function iconPicker(cur, onPick) {
    var wrap = h('div', { class: 'pe-ip' }), grid = h('div', { class: 'pe-ip-g', hidden: true });
    var shown = h('i', { class: cur || 'fas fa-circle', 'aria-hidden': 'true' });
    var nameEl = h('span', { text: '' });
    function nameOf(c) { for (var i = 0; i < ICONS.length; i++) if (ICONS[i][0] === c) return ICONS[i][1]; return c ? 'Custom' : 'None'; }
    nameEl.textContent = nameOf(cur);
    var tog = h('button', { type: 'button', class: 'pe-ip-t' }, [shown, nameEl, h('em', { text: 'Change' })]);
    tog.addEventListener('click', function () { grid.hidden = !grid.hidden; });
    ICONS.forEach(function (ic) {
      var b = h('button', { type: 'button', class: 'pe-ip-b' + (ic[0] === cur ? ' on' : ''), title: ic[1], 'aria-label': ic[1] }, [h('i', { class: ic[0], 'aria-hidden': 'true' }), h('small', { text: ic[1] })]);
      b.addEventListener('click', function () {
        cur = ic[0]; shown.className = cur; nameEl.textContent = ic[1];
        Array.prototype.forEach.call(grid.children, function (x) { x.classList.remove('on'); }); b.classList.add('on');
        grid.hidden = true; onPick(cur);
      });
      grid.appendChild(b);
    });
    wrap.appendChild(tog); wrap.appendChild(grid);
    return wrap;
  }

  /* ───────── layout helpers ───────── */
  function title(t, p) { return h('div', { class: 'pe-title' }, [h('h2', { text: t }), p ? h('p', { text: p }) : null]); }
  function card(t, hint, kids) { return h('div', { class: 'pe-card' }, [t ? h('h3', { text: t }) : null, hint ? h('p', { class: 'hint', text: hint }) : null].concat(kids || [])); }
  function fld(label, input, hint, full) { return h('label', { class: 'pe-f' + (full ? ' full' : '') }, [h('span', { text: label }), input, hint ? h('small', { text: hint }) : null]); }
  function seg(list, cur, onPick) {
    var wrap = h('div', { class: 'pe-seg', role: 'group' });
    list.forEach(function (o) {
      var b = h('button', { type: 'button', class: o[0] === cur ? 'on' : '', text: o[1] });
      b.addEventListener('click', function () { Array.prototype.forEach.call(wrap.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); onPick(o[0]); });
      wrap.appendChild(b);
    });
    return wrap;
  }
  function sortable(list, onDone) {
    var drag = null;
    list.addEventListener('dragstart', function (e) { drag = e.target.closest('li[data-id]'); if (drag) { drag.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.dataset.id); } });
    list.addEventListener('dragend', function () { if (drag) drag.classList.remove('drag'); Array.prototype.forEach.call(list.children, function (l) { l.classList.remove('over'); }); drag = null; onDone(); });
    list.addEventListener('dragover', function (e) {
      e.preventDefault(); var t = e.target.closest('li[data-id]'); if (!t || !drag || t === drag) return;
      Array.prototype.forEach.call(list.children, function (l) { l.classList.remove('over'); }); t.classList.add('over');
      var r = t.getBoundingClientRect(); list.insertBefore(drag, (e.clientY - r.top) < r.height / 2 ? t : t.nextSibling);
    });
  }
  function moveBtns(li, onDone) {
    return [h('button', { type: 'button', class: 'pe-mv', 'aria-label': 'Move up', text: '↑', onclick: function () { var p = li.previousElementSibling; if (p) { li.parentNode.insertBefore(li, p); onDone(); } } }),
            h('button', { type: 'button', class: 'pe-mv', 'aria-label': 'Move down', text: '↓', onclick: function () { var n = li.nextElementSibling; if (n) { li.parentNode.insertBefore(n, li); onDone(); } } })];
  }

  /* ═════════════ PANEL: page layout ═════════════ */
  var BG = [['auto', 'Automatic'], ['white', 'White'], ['fog', 'Soft blue'], ['sage', 'Sage'], ['dark', 'Dark']];
  var EDGE = [['auto', 'Automatic'], ['none', 'Straight'], ['dome', 'Dome'], ['perf', 'Perforated'], ['slant', 'Slant'], ['wave', 'Wave'], ['bowl', 'Bowl'], ['prism', 'Prism'], ['slantR', 'Slant (reverse)']];
  function labelFor(k) {
    if (E.labels[k]) return E.labels[k];
    var id = parseInt(k.split(':')[1], 10);
    var r = E.data.sections.filter(function (x) { return +x.id === id; })[0];
    return r ? ('Custom: ' + (r.title || kindName(r.kind))) : 'Custom section';
  }
  function kindName(k) { return { text: 'Text', media_text: 'Image + text', cards: 'Cards', quote: 'Quote', video: 'Video', links: 'Link buttons' }[k] || 'Section'; }

  function pLayout(root) {
    root.appendChild(title('Page layout', 'Drag sections to reorder them (or use the arrows), hide what you do not need, and choose how each one looks. The hero is always first.'));
    var list = h('ul', { class: 'pe-list' });
    cfg.sections.forEach(function (s) {
      var li = h('li', { class: 'pe-row', 'data-id': s.k, draggable: 'true' });
      var on = h('input', { type: 'checkbox', checked: !!s.on });
      on.addEventListener('change', function () { s.on = on.checked ? 1 : 0; });
      var bg = h('select', {}, opts(BG, s.bg)); bg.addEventListener('change', function () { s.bg = bg.value; });
      var ed = h('select', {}, opts(EDGE, s.edge)); ed.addEventListener('change', function () { s.edge = ed.value; });
      var al = h('select', {}, opts([['center', 'Centred heading'], ['left', 'Left heading']], s.align)); al.addEventListener('change', function () { s.align = al.value; });
      var t = h('input', { type: 'text', placeholder: 'Custom heading', value: s.t || '', maxlength: 120 }); t.addEventListener('input', function () { s.t = t.value; });
      var sb = h('input', { type: 'text', placeholder: 'Custom sub-heading', value: s.s || '', maxlength: 240 }); sb.addEventListener('input', function () { s.s = sb.value; });
      li.appendChild(h('div', { class: 'pe-row-h' }, [h('span', { class: 'pe-handle', 'aria-hidden': 'true', text: '⠿' }),
        h('div', { class: 'pe-sum' }, [h('b', { text: labelFor(s.k) })]),
        h('label', { class: 'pe-chk' }, [on, 'Show'])].concat(moveBtns(li, function () { }))));
      li.appendChild(h('div', { class: 'pe-row-opts' }, [h('label', {}, ['Background ', bg]), h('label', {}, ['Edge shape ', ed]), h('label', {}, ['Heading ', al]), t, sb]));
      list.appendChild(li);
    });
    sortable(list, function () { });
    root.appendChild(list);
    var save = h('button', { type: 'button', class: 'pe-btn', text: 'Save layout' });
    save.addEventListener('click', function () {
      var order = Array.prototype.map.call(list.children, function (li) { return li.dataset.id; });
      cfg.sections = order.map(function (k) { return cfg.sections.filter(function (x) { return x.k === k; })[0]; });
      saveCfg(save, 'Layout saved');
    });
    root.appendChild(h('div', { class: 'pe-bar' }, [save, h('span', { class: 'hint', text: 'Sections with nothing in them are skipped automatically.' })]));
  }

  /* ═════════════ PANEL: look & feel ═════════════ */
  function pLook(root) {
    root.appendChild(title('Look and feel', 'Colours, hero and the way your photo sits next to your story.'));
    var sw = h('div', { class: 'pe-swatches' });
    var color = h('input', { type: 'color', value: cfg.accent });
    ['#0b6e5c', '#1d4ed8', '#7c3aed', '#be123c', '#b45309', '#0f766e', '#334155', '#15803d'].forEach(function (c) {
      var b = h('button', { type: 'button', class: 'pe-sw' + (c === cfg.accent ? ' on' : ''), style: 'background:' + c, 'aria-label': 'Accent ' + c });
      b.addEventListener('click', function () { cfg.accent = c; color.value = c; Array.prototype.forEach.call(sw.querySelectorAll('.pe-sw'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); });
      sw.appendChild(b);
    });
    color.addEventListener('input', function () { cfg.accent = color.value; });
    sw.appendChild(color);
    root.appendChild(card('Accent colour', 'Used for buttons, numbers and highlights. Very light colours are darkened automatically so text stays readable.', [sw]));

    function heroColor() {
      var wrap = h('div', { class: 'pe-swatches' }), cur = cfg.hero.color || '', pick = h('input', { type: 'color', value: cur || '#ffffff' });
      [['', 'Default', '#ffffff'], ['#111111', 'Black', '#111111'], ['#f2c230', 'Gold', '#f2c230'], ['#8fd3c4', 'Mint', '#8fd3c4'], ['#9ec5ff', 'Sky', '#9ec5ff'], ['#ff9e9e', 'Rose', '#ff9e9e']].forEach(function (c) {
        var b = h('button', { type: 'button', class: 'pe-sw' + (c[0] === cur ? ' on' : ''), style: 'background:' + c[2], title: c[1], 'aria-label': 'Text colour ' + c[1] });
        b.addEventListener('click', function () { cfg.hero.color = c[0]; if (c[0]) pick.value = c[0]; Array.prototype.forEach.call(wrap.querySelectorAll('.pe-sw'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); });
        wrap.appendChild(b);
      });
      pick.addEventListener('input', function () { cfg.hero.color = pick.value; Array.prototype.forEach.call(wrap.querySelectorAll('.pe-sw'), function (x) { x.classList.remove('on'); }); });
      wrap.appendChild(pick); return wrap;
    }
    var ov = h('input', { type: 'range', min: 0, max: 90, value: cfg.hero.overlay }); ov.addEventListener('input', function () { cfg.hero.overlay = +ov.value; });
    var fo = h('input', { type: 'range', min: 0, max: 100, value: cfg.hero.focus }); fo.addEventListener('input', function () { cfg.hero.focus = +fo.value; });
    root.appendChild(card('Hero', 'The big photo at the top of your page.', [h('div', { class: 'pe-grid' }, [
      fld('Text position', seg([['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], cfg.hero.align, function (v) { cfg.hero.align = v; })),
      fld('Height', seg([['tall', 'Tall'], ['medium', 'Medium']], cfg.hero.height, function (v) { cfg.hero.height = v; })),
      fld('Text colour on the photo', heroColor()),
      fld('Photo darkening behind the text', ov), fld('Which part of the photo stays in view', fo, 'Top ↔ bottom (for photos that are not 16:9)')])]));

    root.appendChild(card('About section', 'Move your portrait to either side and pick its shape.', [h('div', { class: 'pe-grid' }, [
      fld('Portrait position', seg([['left', 'Photo left, text right'], ['right', 'Text left, photo right']], cfg.about.photo_side, function (v) { cfg.about.photo_side = v; })),
      fld('Portrait shape', seg([['arch', 'Arch'], ['round', 'Round'], ['soft', 'Soft'], ['square', 'Square']], cfg.about.photo_shape, function (v) { cfg.about.photo_shape = v; }))])]));

    var save = h('button', { type: 'button', class: 'pe-btn', text: 'Save look and feel' });
    save.addEventListener('click', function () { saveCfg(save); });
    root.appendChild(h('div', { class: 'pe-bar' }, [save]));
  }

  /* ═════════════ PANEL: hero & portrait photos ═════════════ */
  function pPhotos(root) {
    root.appendChild(title('Hero and portrait', 'Choose a photo, then pick which part to keep. Files up to 50 MB are fine.'));
    root.appendChild(card('Hero photo', 'The big photo at the top of your page. Wide photos work best.', [imageStage({
      label: 'Choose the hero photo', folder: 'hero', aspect: 16 / 9, maxDim: 1920, maxBytes: E.caps.hero, current: E.hero, button: 'Upload and use as hero',
      onUploaded: function (url) { return api('set_image', { field: 'hero', url: url }).then(function (r) { if (!r.ok) throw new Error(r.error); E.hero = r.url; toast('Hero updated'); refreshPreview(); }); }
    })]));
    root.appendChild(card('Portrait', 'Your portrait next to your story. Tall photos work best.', [imageStage({
      label: 'Choose your portrait', folder: 'portrait', aspect: 3 / 4, maxDim: 1400, maxBytes: E.caps.portrait, current: E.portrait, button: 'Upload and use as portrait',
      onUploaded: function (url) { return api('set_image', { field: 'portrait', url: url }).then(function (r) { if (!r.ok) throw new Error(r.error); E.portrait = r.url; toast('Portrait updated'); refreshPreview(); }); }
    })]));
  }

  /* ═════════════ PANEL: bio & tagline ═════════════ */
  function pBio(root) {
    root.appendChild(title('Bio and tagline', 'Your name, country, role and thank-you note are managed by the administration team.'));
    var tag = h('input', { type: 'text', maxlength: 140, value: E.text.tagline || '' });
    var tas = E.text.bio.map(function (b, i) { return h('textarea', { rows: 4, maxlength: 3000, placeholder: i === 0 ? 'Introduction paragraph' : 'Paragraph ' + (i + 1), text: b || '' }); });
    root.appendChild(card(null, null, [h('div', { class: 'pe-grid' }, [fld('Tagline (under your name)', tag, null, true)].concat(tas.map(function (t, i) { return fld('Paragraph ' + (i + 1), t, null, true); })))]));
    var draft = h('button', { type:'button',class:'pe-btn',text:'Draft introduction from awards' });
    draft.onclick=function(){
      var facts=(E.data.awards||[]).filter(function(a){return !Number(a.is_hidden)&&a.certificate_url;}).map(function(a){return [a.award_year,a.award_title].join(' ');});
      if(window.pzgWriteDraft)window.pzgWriteDraft('juror',tas[0],facts.join('\n'));
    };
    root.appendChild(draft);
    var save = h('button', { type: 'button', class: 'pe-btn', text: 'Save bio' });
    save.addEventListener('click', function () {
      var d = { tagline: tag.value }; tas.forEach(function (t, i) { d['bio_' + (i + 1)] = t.value; });
      busy(save, api('save_text', d)).then(function (r) { if (r.ok) { E.text.tagline = tag.value; E.text.bio = tas.map(function (t) { return t.value; }); toast('Bio saved'); refreshPreview(); } else toast(r.error, 'err'); });
    });
    root.appendChild(h('div', { class: 'pe-bar' }, [save]));
  }

  /* ═════════════ generic list editor (socials, stats, awards, talks, FAQ, custom sections …) ═════════════ */
  var PLAT = Object.keys(E.platforms).map(function (k) { return [k, E.platforms[k]]; });
  var SCHEMAS = {
    socials: { title: 'Social links', intro: 'Links shown under your bio. Use full https:// addresses.', add: 'Add a link', sort: true,
      defaults: { platform: 'website', is_active: 1 },
      sum: function (r) { return [r.label || E.platforms[r.platform] || r.platform, r.url]; },
      fields: [{ k: 'platform', l: 'Platform', t: 'select', o: PLAT }, { k: 'url', l: 'Link', t: 'url', ph: 'https://…' }, { k: 'label', l: 'Custom label (optional)', t: 'text' }, { k: 'is_active', l: 'Show on my page', t: 'check' }] },
    stats: { title: 'Achievements', intro: 'Numbers that count up on your page.', add: 'Add an achievement', sort: true, defaults: { icon: 'fas fa-trophy', suffix: '+', count_value: 0 },
      sum: function (r) { return [r.count_value + (r.suffix || '') + ' ' + r.label, r.icon]; },
      fields: [{ k: 'label', l: 'Label', t: 'text', full: 1 }, { k: 'count_value', l: 'Number', t: 'number' }, { k: 'suffix', l: 'Suffix', t: 'text', max: 6 }, { k: 'icon', l: 'Icon', t: 'icon', full: 1 }] },
    media: { title: 'Featured in', intro: 'Publications and organisations that featured you.', add: 'Add a name', sort: true, defaults: {},
      sum: function (r) { return [r.name, '']; }, fields: [{ k: 'name', l: 'Publication or organisation', t: 'text', full: 1 }] },
    style: { title: 'Photography style', intro: 'Short cards describing how you shoot.', add: 'Add a card', sort: true, defaults: { icon: 'fas fa-camera' },
      sum: function (r) { return [r.title, r.description]; },
      fields: [{ k: 'title', l: 'Title', t: 'text' }, { k: 'icon', l: 'Icon', t: 'icon' }, { k: 'description', l: 'Description', t: 'textarea', full: 1 }] },
    equip: { title: 'Equipment', intro: 'Cameras, lenses and tools shown with your bio.', add: 'Add equipment', sort: true, defaults: { icon: 'fas fa-camera' },
      sum: function (r) { return [r.label, r.icon]; }, fields: [{ k: 'label', l: 'Name', t: 'text' }, { k: 'icon', l: 'Icon', t: 'icon' }] },
    awards: { title: 'Awards and certificates', intro: 'Your awards and recognitions. Add a certificate image to each one.', add: 'Add an award', sort: true, defaults: { is_hidden: 0 },
      sum: function (r) { return [(r.award_year ? r.award_year + ' · ' : '') + r.award_title, r.certificate_url ? 'Certificate attached' : '']; },
      fields: [{ k: 'award_year', l: 'Year', t: 'text', max: 10 }, { k: 'is_hidden', l: 'Hide behind “Show more”', t: 'check' }, { k: 'award_title', l: 'Award', t: 'textarea', full: 1 },
        { k: 'certificate_url', l: 'Certificate image (optional)', t: 'image', folder: 'cert', maxDim: 2000, cap: 'cert', full: 1 }] },
    talks: { title: 'Videos', intro: 'YouTube or Vimeo videos. Add your own thumbnail, or leave it empty and we pick one for you.', add: 'Add a video', sort: true, defaults: {},
      sum: function (r) { return [r.title, r.video_embed_url]; },
      fields: [{ k: 'title', l: 'Title', t: 'text', full: 1 }, { k: 'video_embed_url', l: 'YouTube or Vimeo link', t: 'url', full: 1 },
        { k: 'thumbnail_url', l: 'Thumbnail (optional)', t: 'image', folder: 'talk', maxDim: 1600, cap: 'talk', full: 1 }] },
    faq: { title: 'Questions and answers', intro: 'Shown as an expandable list and used for search engines.', add: 'Add a question', sort: true, defaults: {},
      sum: function (r) { return [r.question, r.answer]; }, fields: [{ k: 'question', l: 'Question', t: 'text', full: 1 }, { k: 'answer', l: 'Answer', t: 'textarea', full: 1 }] },
    sections: { title: 'Custom sections', intro: 'Add your own sections anywhere on the page. Order them in “Page layout”.', add: 'Add a section', sort: true,
      defaults: { kind: 'text', image_side: 'left', is_active: 1, items_json: '[]' },
      sum: function (r) { return [kindName(r.kind) + (r.title ? ': ' + r.title : ''), r.body || '']; },
      fields: [
        { k: 'kind', l: 'Type', t: 'select', o: [['text', 'Text'], ['media_text', 'Image + text'], ['cards', 'Cards'], ['quote', 'Quote'], ['video', 'Video'], ['links', 'Link buttons']] },
        { k: 'is_active', l: 'Show on my page', t: 'check' },
        { k: 'eyebrow', l: 'Small label above the heading', t: 'text', showIf: function (v) { return v.kind !== 'quote'; } },
        { k: 'title', l: 'Heading (for a quote: who said it)', t: 'text' },
        { k: 'body', l: 'Text (blank line = new paragraph)', t: 'textarea', full: 1, showIf: function (v) { return ['text', 'media_text', 'quote', 'video'].indexOf(v.kind) > -1; } },
        { k: 'image_url', l: 'Image', t: 'image', folder: 'section', maxDim: 1600, cap: 'section', full: 1, showIf: function (v) { return v.kind === 'media_text'; } },
        { k: 'image_alt', l: 'Image description (alt text)', t: 'text', full: 1, showIf: function (v) { return v.kind === 'media_text'; } },
        { k: 'image_side', l: 'Image position', t: 'select', o: [['left', 'Image left'], ['right', 'Image right']], showIf: function (v) { return v.kind === 'media_text'; } },
        { k: 'video_url', l: 'YouTube or Vimeo link', t: 'url', full: 1, showIf: function (v) { return v.kind === 'video'; } },
        { k: 'items_json', l: 'Items', t: 'items', full: 1, showIf: function (v) { return v.kind === 'cards' || v.kind === 'links'; } },
        { k: 'btn_label', l: 'Button text (optional)', t: 'text', showIf: function (v) { return ['text', 'media_text', 'video'].indexOf(v.kind) > -1; } },
        { k: 'btn_url', l: 'Button link', t: 'url', showIf: function (v) { return ['text', 'media_text', 'video'].indexOf(v.kind) > -1; } }] }
  };

  function makeField(f, vals, onChange) {
    var el, ctl;
    if (f.t === 'check') {
      ctl = h('input', { type: 'checkbox', checked: !!+vals[f.k] });
      ctl.addEventListener('change', function () { vals[f.k] = ctl.checked ? 1 : 0; onChange(); });
      el = h('label', { class: 'pe-f', style: 'justify-content:flex-end' }, [h('span', { class: 'pe-chk' }, [ctl, f.l])]);
    } else if (f.t === 'select') {
      ctl = h('select', {}, opts(f.o, vals[f.k]));
      if (vals[f.k] == null || vals[f.k] === '') vals[f.k] = f.o[0][0];
      ctl.addEventListener('change', function () { vals[f.k] = ctl.value; onChange(); });
      el = fld(f.l, ctl, f.hint, f.full);
    } else if (f.t === 'textarea') {
      ctl = h('textarea', { rows: 4, text: vals[f.k] || '' });
      ctl.addEventListener('input', function () { vals[f.k] = ctl.value; });
      el = fld(f.l, ctl, f.hint, f.full);
    } else if (f.t === 'icon') {
      el = h('div', { class: 'pe-f' + (f.full ? ' full' : '') }, [h('span', { text: f.l }), iconPicker(vals[f.k] || '', function (v) { vals[f.k] = v; onChange(); })]);
    } else if (f.t === 'image') {
      var cur = vals[f.k] || '';
      var info = h('small', { text: cur ? 'An image is attached. Upload a new one to replace it.' : 'No image yet.' });
      var clear = h('button', { type: 'button', class: 'pe-btn sm danger', text: 'Remove image', onclick: function () { vals[f.k] = ''; info.textContent = 'Image removed. Save to apply.'; } });
      var st = imageStage({ label: f.l, folder: f.folder, maxDim: f.maxDim, maxBytes: E.caps[f.cap], current: cur, button: 'Upload this image',
        onUploaded: function (url) { vals[f.k] = url; info.textContent = 'Uploaded. Press Save to attach it.'; } });
      el = h('div', { class: 'pe-f' + (f.full ? ' full' : '') }, [st, h('div', { class: 'pe-bar', style: 'border:0;margin:6px 0 0;padding:0' }, [clear]), info]);
    } else if (f.t === 'items') {
      var wrap = h('div', { class: 'pe-f full' }), kindShown = null;
      var render = function () {
        var kind = vals.kind; kindShown = kind; wrap.textContent = '';
        var items = []; try { items = JSON.parse(vals[f.k] || '[]'); } catch (e) { items = []; }
        var sub = kind === 'links' ? [['title', 'Button text'], ['url', 'Link (https://…)']] : [['icon', 'Icon class'], ['title', 'Title'], ['text', 'Text']];
        var sync = function () { vals[f.k] = JSON.stringify(items); };
        wrap.appendChild(h('span', { text: kind === 'links' ? 'Buttons (up to 12)' : 'Cards (up to 12)', style: 'font:700 .78rem var(--f-d)' }));
        items.forEach(function (it, i) {
          var rowEl = h('div', { class: 'pe-grid', style: 'padding:10px;border:1px solid var(--line);border-radius:10px;margin-top:8px' });
          sub.forEach(function (sf) {
            if (sf[0] === 'icon') { rowEl.appendChild(h('div', { class: 'pe-f full' }, [h('span', { text: 'Icon' }), iconPicker(it.icon || '', function (v) { it.icon = v; sync(); })])); return; }
            var inp = h('input', { type: 'text', value: it[sf[0]] || '', placeholder: sf[1] }); inp.addEventListener('input', function () { it[sf[0]] = inp.value; sync(); });
            rowEl.appendChild(h('label', { class: 'pe-f' + (sf[0] === 'text' ? ' full' : '') }, [h('span', { text: sf[1] }), inp]));
          });
          rowEl.appendChild(h('button', { type: 'button', class: 'pe-btn sm danger', text: 'Remove', onclick: function () { items.splice(i, 1); sync(); render(); } }));
          wrap.appendChild(rowEl);
        });
        if (items.length < 12) wrap.appendChild(h('div', { class: 'pe-bar', style: 'border:0;margin:8px 0 0;padding:0' }, [h('button', { type: 'button', class: 'pe-btn sm ghost', text: '+ Add', onclick: function () { items.push(kind === 'links' ? { title: '', url: '' } : { icon: 'fas fa-star', title: '', text: '' }); sync(); render(); } })]));
      };
      render();
      return { el: wrap, onRefresh: function () { if (kindShown !== vals.kind) render(); } };
    } else {
      ctl = h('input', { type: f.t === 'url' ? 'url' : (f.t === 'number' ? 'number' : 'text'), value: vals[f.k] == null ? '' : vals[f.k], placeholder: f.ph || '', maxlength: f.max || null });
      ctl.addEventListener('input', function () { vals[f.k] = ctl.value; });
      el = fld(f.l, ctl, f.hint, f.full);
    }
    return { el: el };
  }

  function listPanel(root, type) {
    var S = SCHEMAS[type], rows = E.data[type];
    root.appendChild(title(S.title, S.intro));
    var list = h('ul', { class: 'pe-list' });
    var addHolder = h('div', { class: 'pe-card', hidden: true });
    function reorder() {
      var ids = Array.prototype.map.call(list.querySelectorAll('li[data-id]'), function (li) { return +li.dataset.id; });
      E.data[type] = ids.map(function (id) { return E.data[type].filter(function (r) { return +r.id === id; })[0]; }).filter(Boolean); rows = E.data[type];
      api('collection_reorder', { type: type, ids: ids }).then(function (r) { if (r.ok) { toast('Order saved'); refreshPreview(); } else toast(r.error, 'err'); });
    }
    function buildForm(row, onSaved, onCancel) {
      var vals = Object.assign({}, S.defaults || {}, row || {}), els = [];
      var grid = h('div', { class: 'pe-grid' });
      var refresh = function () { S.fields.forEach(function (f, i) { var w = els[i]; if (f.showIf) w.el.hidden = !f.showIf(vals); if (w.onRefresh) w.onRefresh(); }); };
      S.fields.forEach(function (f) { var w = makeField(f, vals, refresh); els.push(w); grid.appendChild(w.el); });
      refresh();
      var save = h('button', { type: 'button', class: 'pe-btn sm', text: 'Save' });
      save.addEventListener('click', function () {
        busy(save, api('collection_save', { type: type, id: row ? row.id : 0, data: vals })).then(function (r) {
          if (!r.ok) { toast(r.error || 'Could not save.', 'err'); return; }
          toast('Saved'); refreshPreview(); onSaved(r.row);
        });
      });
      return h('div', { class: 'pe-form' }, [grid, h('div', { class: 'pe-bar' }, [save, h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Cancel', onclick: onCancel })])]);
    }
    function rowEl(r) {
      var li = h('li', { class: 'pe-row', 'data-id': r.id, draggable: 'true' });
      var sum = S.sum(r), formBox = null;
      var main = h('b', { text: sum[0] || '(untitled)' }), sub = h('span', { text: String(sum[1] || '').slice(0, 140) });
      var edit = h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Edit' });
      var del = h('button', { type: 'button', class: 'pe-btn sm danger', text: 'Delete' });
      li.appendChild(h('div', { class: 'pe-row-h' }, [h('span', { class: 'pe-handle', 'aria-hidden': 'true', text: '⠿' }), h('div', { class: 'pe-sum' }, [main, sub])].concat(moveBtns(li, reorder), [edit, del])));
      edit.addEventListener('click', function () {
        if (formBox) { li.removeChild(formBox); formBox = null; return; }
        formBox = buildForm(r, function (nr) {
          var i = rows.indexOf(r); if (i > -1) rows[i] = nr;
          if (type === 'sections') { /* keep layout labels fresh */ }
          li.parentNode.replaceChild(rowEl(nr), li);
        }, function () { li.removeChild(formBox); formBox = null; });
        li.appendChild(formBox);
      });
      del.addEventListener('click', function () {
        if (!confirm('Delete this item?')) return;
        api('collection_delete', { type: type, id: r.id }).then(function (x) {
          if (!x.ok) { toast(x.error, 'err'); return; }
          E.data[type] = E.data[type].filter(function (y) { return y !== r; }); rows = E.data[type];
          if (type === 'sections') cfg.sections = cfg.sections.filter(function (s) { return s.k !== 'custom:' + r.id; });
          li.parentNode.removeChild(li); toast('Deleted'); refreshPreview();
        });
      });
      return li;
    }
    rows.forEach(function (r) { list.appendChild(rowEl(r)); });
    sortable(list, reorder);
    root.appendChild(list);
    if (!rows.length) root.appendChild(h('p', { class: 'hint', text: 'Nothing here yet.' }));
    var addBtn = h('button', { type: 'button', class: 'pe-btn', text: S.add, style: 'margin-top:14px' });
    addBtn.addEventListener('click', function () {
      addBtn.hidden = true; addHolder.hidden = false; addHolder.textContent = '';
      addHolder.appendChild(h('h3', { text: S.add }));
      addHolder.appendChild(buildForm(null, function (nr) {
        E.data[type].push(nr); rows = E.data[type];
        if (type === 'sections') cfg.sections.push({ k: 'custom:' + nr.id, on: 1, bg: 'auto', edge: 'auto', align: 'center', t: '', s: '' });
        render(); toast(type === 'sections' ? 'Section added. Move it where you want in Page layout.' : 'Added');
      }, function () { addHolder.hidden = true; addBtn.hidden = false; }));
    });
    root.appendChild(addBtn); root.appendChild(addHolder);
    function render() { show(current); }
  }

  /* ═════════════ PANEL: gallery ═════════════ */
  function pGallery(root) {
    root.appendChild(title('Gallery', 'Your gallery is built from photos added by the administration team and your photos from the upload page.'));
    root.appendChild(h('div', { class: 'pe-bar', style: 'margin:0 0 14px;padding:0;border:0' }, [h('a', { class: 'pe-btn', href: E.uploadUrl, target: '_blank', rel: 'noopener' }, [h('i', { class: 'fas fa-arrow-up-from-bracket', 'aria-hidden': 'true' }), 'Upload a photo'])]));
    root.appendChild(h('p', { class: 'pe-star', text: '* New uploads appear on your page at once and are also checked in the visuals queue.' }));
    var sync = h('input', { type: 'checkbox', checked: !!cfg.gallery.sync }); sync.addEventListener('change', function () { cfg.gallery.sync = sync.checked ? 1 : 0; });
    var sort = h('select', {}, opts([['pinned', 'Added-by-admin photos first'], ['synced', 'Upload-page photos first']], cfg.gallery.sort)); sort.addEventListener('change', function () { cfg.gallery.sort = sort.value; });
    var sv = h('button', { type: 'button', class: 'pe-btn sm', text: 'Save gallery settings' }); sv.addEventListener('click', function () { saveCfg(sv); });
    root.appendChild(card('Where photos come from', E.hasOwnerUser ? null : 'No account is linked to this page yet, so only administrator-added photos can appear.', [
      h('label', { class: 'pe-chk' }, [sync, 'Show my approved photos from the upload page']), h('div', { class: 'pe-f', style: 'margin-top:12px;max-width:340px' }, [h('span', { text: 'Order' }), sort]), h('div', { class: 'pe-bar' }, [sv])]));

    var grid = h('div', { class: 'pe-gal' });
    E.gallery.forEach(function (g) {
      var box = h('div', { class: 'pe-gi' + (g.hidden ? ' off' : '') });
      var meta = [g.src === 'synced' ? 'From upload page' : 'Added by admin', g.v + ' views'].filter(Boolean).join(' · ');
      var btn = h('button', { type: 'button', class: 'pe-btn sm ghost', text: g.hidden ? 'Show on my page' : 'Hide from my page' });
      var body = h('div', { class: 'pe-gi-b' }, [h('b', { text: g.title || 'Photograph' }), h('span', { text: meta }), btn]);
      btn.addEventListener('click', function () {
        var hide = !g.hidden;
        var p = g.src === 'synced' ? api('gallery_hide', { image_id: g.id, hidden: hide ? 1 : 0 }) : api('gallery_item_save', { id: g.id, title: g.title, alt_text: g.alt, is_active: hide ? 0 : 1 });
        busy(btn, p).then(function (r) { if (!r.ok) { toast(r.error, 'err'); return; } g.hidden = hide; box.classList.toggle('off', hide); btn.textContent = hide ? 'Show on my page' : 'Hide from my page'; refreshPreview(); });
      });
      if (g.src === 'pinned') {
        var t = h('input', { type: 'text', value: g.title || '', placeholder: 'Title', style: 'width:100%;margin-bottom:6px;padding:6px 8px;border:1px solid #bccac3;border-radius:8px' });
        var a = h('input', { type: 'text', value: g.alt || '', placeholder: 'Alt text', style: 'width:100%;margin-bottom:6px;padding:6px 8px;border:1px solid #bccac3;border-radius:8px' });
        var sv2 = h('button', { type: 'button', class: 'pe-btn sm', text: 'Save text', style: 'margin-right:6px' });
        sv2.addEventListener('click', function () { g.title = t.value; g.alt = a.value; busy(sv2, api('gallery_item_save', { id: g.id, title: t.value, alt_text: a.value, is_active: g.hidden ? 0 : 1 })).then(function (r) { if (r.ok) { toast('Saved'); refreshPreview(); } else toast(r.error, 'err'); }); });
        body.insertBefore(t, btn); body.insertBefore(a, btn); body.insertBefore(sv2, btn);
      }
      box.appendChild(h('img', { src: g.thumb, alt: '', loading: 'lazy' })); box.appendChild(body); grid.appendChild(box);
    });
    root.appendChild(card('Your photos (' + E.gallery.length + ')', 'Hide a photo to keep it off your page without deleting it. New photos are added from the upload page.', [E.gallery.length ? grid : h('p', { class: 'hint', text: 'No photos yet.' })]));
  }

  /* ═════════════ PANEL: analytics ═════════════ */
  function pAnalytics(root) {
    root.appendChild(title('Analytics', 'Views are counted once per visitor per 30 minutes; opens and link clicks once per visitor per 24 hours. Your own visits are never counted. Numbers are identical wherever a photo appears on the site.'));
    var box = h('div', {}, [h('p', { class: 'hint', text: 'Loading…' })]); root.appendChild(box);
    api('analytics').then(function (r) {
      box.textContent = '';
      if (!r.ok) { box.appendChild(h('p', { class: 'hint', text: r.error || 'Could not load.' })); return; }
      var d = r.data, max = Math.max.apply(null, d.daily.map(function (x) { return x.v; }).concat([1]));
      box.appendChild(h('div', { class: 'pe-stat' }, [h('div', {}, [h('b', { text: d.profile.v.toLocaleString() }), h('span', { text: 'Profile views (all time)' })]),
        h('div', {}, [h('b', { text: d.daily.reduce(function (a, x) { return a + x.v; }, 0).toLocaleString() }), h('span', { text: 'Profile views, last 30 days' })])]));
      box.appendChild(card('Profile views per day', null, [h('div', { class: 'pe-bars' }, d.daily.map(function (x) { return h('i', { style: 'height:' + Math.max(2, Math.round(x.v / max * 100)) + '%', title: x.d + ': ' + x.v }); }))]));
      var tb = h('table', { class: 'pe-table' }, [h('tr', {}, [h('th', { text: 'Photo' }), h('th', { text: 'Views' }), h('th', { text: 'Opens' })])]);
      d.images.forEach(function (i) { tb.appendChild(h('tr', {}, [h('td', { text: i.title + (i.hidden ? ' (hidden)' : '') }), h('td', { class: 'n', text: i.v }), h('td', { class: 'n', text: i.c })])); });
      box.appendChild(card('Top photos', null, [d.images.length ? tb : h('p', { class: 'hint', text: 'No photos yet.' })]));
      var tb2 = h('table', { class: 'pe-table' }, [h('tr', {}, [h('th', { text: 'Item' }), h('th', { text: 'Type' }), h('th', { text: 'Clicks' })])]);
      var kn = { juror_link: 'Link', juror_talk: 'Talk', juror_cert: 'Certificate' };
      d.other.forEach(function (o) { tb2.appendChild(h('tr', {}, [h('td', { text: o.name }), h('td', { text: kn[o.kind] || o.kind }), h('td', { class: 'n', text: o.c })])); });
      box.appendChild(card('Links, talks and certificates', null, [d.other.length ? tb2 : h('p', { class: 'hint', text: 'No clicks yet.' })]));
    });
  }



  function loadQR(cb) {
    if (window.QRCode) return cb();
    var sc = document.createElement('script'); sc.src = 'https://cdn.photozonegraphy.com/vendor/qrcode/1.5.1/qrcode.js'; sc.onload = cb; document.head.appendChild(sc);
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { toast('Link copied'); });
    var i = h('input', { value: t }); document.body.appendChild(i); i.select(); try { document.execCommand('copy'); toast('Link copied'); } catch (e) { } i.remove(); return Promise.resolve();
  }
  function checklist() {
    var d = E.data || {}, bio = (E.text && E.text.bio && E.text.bio[0]) || '';
    var items = [
      ['Hero photo', !!E.hero, 'photos'], ['Portrait', !!E.portrait, 'photos'], ['Tagline', !!(E.text && E.text.tagline), 'bio'], ['A short bio', bio.length > 60, 'bio'],
      ['A social link', (d.socials || []).length > 0, 'socials'], ['An award with a certificate', (d.awards || []).some(function (a) { return a.certificate_url; }), 'awards'],
      ['A video', (d.talks || []).length > 0, 'talks'], ['Six photos or more', E.gallery.length >= 6, 'gallery'], ['Contact button on', !!cfg.contact && E.contactAdmin, 'overview']];
    var done = items.filter(function (x) { return x[1]; }).length, pct = Math.round(done / items.length * 100);
    var list = h('ul', { class: 'pe-ck' }, items.map(function (x) {
      return h('li', { class: x[1] ? 'ok' : '' }, [h('i', { class: 'fas ' + (x[1] ? 'fa-circle-check' : 'fa-circle'), 'aria-hidden': 'true' }), x[1] ? h('span', { text: x[0] }) : h('button', { type: 'button', text: x[0], onclick: function () { show(x[2]); } })]);
    }));
    return card('Your page is ' + pct + '% complete', 'A full page gets more visitors and more messages.', [h('div', { class: 'pe-meter' }, [h('i', { style: 'width:' + pct + '%' })]), list]);
  }
  function shareKit() {
    var url = E.fullUrl || (location.origin + E.pageUrl), cv = h('canvas', { width: 160, height: 160, class: 'pe-qr', 'aria-label': 'QR code of your page' });
    loadQR(function () { try { QRCode.toCanvas(cv, url, { width: 160, margin: 1 }); } catch (e) { } });
    var inp = h('input', { type: 'text', value: url, readonly: true });
    var enc = encodeURIComponent(url), nm = encodeURIComponent(E.name);
    function a(label, ic, href) { return h('a', { class: 'pe-btn sm ghost', href: href, target: '_blank', rel: 'noopener' }, [h('i', { class: ic, 'aria-hidden': 'true' }), label]); }
    return card('Share your page', 'Send your page link or print the QR code.', [h('div', { class: 'pe-share' }, [cv, h('div', { class: 'pe-share-r' }, [
      h('div', { class: 'pe-f' }, [h('span', { text: 'Page link' }), inp]),
      h('div', { class: 'pe-bar', style: 'border:0;margin:0;padding:0' }, [
        h('button', { type: 'button', class: 'pe-btn sm', text: 'Copy link', onclick: function () { copyText(url); } }),
        h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Download QR', onclick: function () { var l = h('a', { href: cv.toDataURL('image/png'), download: 'qr-' + E.slug + '.png' }); document.body.appendChild(l); l.click(); l.remove(); } })]),
      h('div', { class: 'pe-bar', style: 'border:0;margin:0;padding:0' }, [a('Facebook', 'fab fa-facebook-f', 'https://www.facebook.com/sharer/sharer.php?u=' + enc), a('WhatsApp', 'fab fa-whatsapp', 'https://wa.me/?text=' + nm + '%20' + enc), a('X', 'fab fa-x-twitter', 'https://twitter.com/intent/tweet?url=' + enc + '&text=' + nm), a('Email', 'fas fa-envelope', 'mailto:?subject=' + nm + '&body=' + enc)])])])]);
  }

  /* ═════════════ PANEL: overview ═════════════ */
  function pOverview(root) {
    root.appendChild(title('Overview', 'How your page is doing, and the settings that matter most.'));
    root.appendChild(checklist());
    var box = h('div', {}, [h('p', { class: 'hint', text: 'Loading…' })]);
    var c = E.contact || {}, ck = h('input', { type: 'checkbox', checked: !!cfg.contact, disabled: !E.contactAdmin });
    var sub = !E.contactAdmin ? 'The administration team has turned this off for your page.' : 'Visitors can write to you from a form on your page. They never see your email address or your account name.';
    var warn = (E.contactAdmin && cfg.contact && !c.show) ? 'The button is hidden for now because your own contact form is switched off in your Clients settings.' : null;
    var cs = h('button', { type: 'button', class: 'pe-btn sm', text: 'Save', disabled: !E.contactAdmin });
    cs.addEventListener('click', function () { cfg.contact = ck.checked ? 1 : 0; saveCfg(cs, 'Contact setting saved'); });
    root.appendChild(card('Contact button', null, [
      h('label', { class: 'pe-chk' }, [ck, 'Let visitors contact me through my page ', h('span', { class: 'pe-pill', text: 'Recommended' })]),
      h('p', { class: 'hint', style: 'margin:8px 0 0', text: sub }),
      warn ? h('p', { class: 'pe-star', text: '* ' + warn }) : null,
      h('div', { class: 'pe-bar' }, [cs])]));
    root.appendChild(shareKit());
    root.appendChild(box);
    api('analytics').then(function (r) {
      box.textContent = '';
      if (!r.ok) { box.appendChild(h('p', { class: 'hint', text: r.error || 'Could not load.' })); return; }
      var d = r.data, t = d.totals || {}, n = function (x) { return (x || 0).toLocaleString(); };
      var last30 = d.daily.reduce(function (a, x) { return a + x.v; }, 0), max = Math.max.apply(null, d.daily.map(function (x) { return x.v; }).concat([1]));
      function tile(v, l) { return h('div', {}, [h('b', { text: n(v) }), h('span', { text: l })]); }
      box.appendChild(h('div', { class: 'pe-stat' }, [tile(d.profile.v, 'Page views'), tile(last30, 'Page views, 30 days'), tile(t.photoViews, 'Photo views'), tile(t.photoOpens, 'Photo opens'), tile(t.likes, 'Likes'), tile(t.live, 'Photos on page')]));
      box.appendChild(card('Page views, last 30 days', null, [h('div', { class: 'pe-bars' }, d.daily.map(function (x) { return h('i', { style: 'height:' + Math.max(2, Math.round(x.v / max * 100)) + '%', title: x.d + ': ' + x.v }); }))]));
      var tb = h('table', { class: 'pe-table' }, [h('tr', {}, [h('th', { text: 'Photo' }), h('th', { text: 'Views' }), h('th', { text: 'Opens' })])]);
      d.images.slice(0, 5).forEach(function (i) { tb.appendChild(h('tr', {}, [h('td', { text: i.title }), h('td', { class: 'n', text: i.v }), h('td', { class: 'n', text: i.c })])); });
      box.appendChild(card('Top photos', null, [d.images.length ? tb : h('p', { class: 'hint', text: 'No photos yet.' })]));
      if (d.sources.length) {
        var sb = h('table', { class: 'pe-table' }, [h('tr', {}, [h('th', { text: 'Where visitors came from' }), h('th', { text: 'Views' })])]);
        d.sources.slice(0, 6).forEach(function (x) { sb.appendChild(h('tr', {}, [h('td', { text: x.s || 'Direct' }), h('td', { class: 'n', text: x.v })])); });
        box.appendChild(card('Sources', null, [sb]));
      }
      box.appendChild(h('div', { class: 'pe-bar', style: 'border:0' }, [
        h('a', { class: 'pe-btn', href: E.uploadUrl, target: '_blank', rel: 'noopener', text: 'Upload a photo' }),
        h('button', { type: 'button', class: 'pe-btn ghost', text: 'See all analytics', onclick: function () { show('analytics'); } })]));
    });
  }

  /* ═════════════ shell: navigation + routing ═════════════ */
  var PANELS = [
    ['Start', [['overview', 'Overview', 'fa-house', pOverview]]],
    ['Page', [['layout', 'Page layout', 'fa-table-columns', pLayout], ['look', 'Look and feel', 'fa-palette', pLook]]],
    ['Profile', [['photos', 'Hero and portrait', 'fa-image', pPhotos], ['bio', 'Bio and tagline', 'fa-align-left', pBio], ['socials', 'Social links', 'fa-share-nodes', function (r) { listPanel(r, 'socials'); }]]],
    ['Sections', [['stats', 'Achievements', 'fa-chart-simple', function (r) { listPanel(r, 'stats'); }], ['media', 'Featured in', 'fa-newspaper', function (r) { listPanel(r, 'media'); }],
      ['style', 'Photography style', 'fa-wand-magic-sparkles', function (r) { listPanel(r, 'style'); }], ['equip', 'Equipment', 'fa-camera', function (r) { listPanel(r, 'equip'); }],
      ['awards', 'Awards and certificates', 'fa-trophy', function (r) { listPanel(r, 'awards'); }], ['talks', 'Videos', 'fa-video', function (r) { listPanel(r, 'talks'); }],
      ['faq', 'Questions', 'fa-circle-question', function (r) { listPanel(r, 'faq'); }], ['sections', 'Custom sections', 'fa-puzzle-piece', function (r) { listPanel(r, 'sections'); }]]],
    ['Gallery', [['gallery', 'Photos', 'fa-images', pGallery]]],
    ['Insights', [['analytics', 'Analytics', 'fa-chart-line', pAnalytics]]]
  ];
  var byId = {}, current = 'overview';
  var nav = $('#peNav'), pane = $('#pane');
  PANELS.forEach(function (g) {
    nav.appendChild(h('div', { class: 'pe-grp', text: g[0] }));
    g[1].forEach(function (p) {
      byId[p[0]] = p;
      nav.appendChild(h('button', { type: 'button', class: 'pe-nav', 'data-p': p[0], onclick: function () { show(p[0]); } }, [h('i', { class: 'fas ' + p[2], 'aria-hidden': 'true' }), p[1]]));
    });
  });
  function show(id) {
    if (!byId[id]) id = 'overview';
    current = id;
    Array.prototype.forEach.call(nav.querySelectorAll('.pe-nav'), function (b) { b.classList.toggle('on', b.getAttribute('data-p') === id); });
    pane.textContent = '';
    pane.classList.remove('pe-in'); void pane.offsetWidth; pane.classList.add('pe-in');
    byId[id][3](pane);
    if (window.pvApply0) window.pvApply0();
    if (location.hash !== '#' + id) { try { history.replaceState(null, '', '#' + id); } catch (e) { } }
    window.scrollTo({ top: 0 });
  }
  /* ───────── preview: this section, or the full page ───────── */
  var SECMAP = { photos: 'top', bio: 'about', socials: 'about', stats: 'stats', media: 'media', style: 'style', equip: 'equip', awards: 'awards', talks: 'talks', faq: 'faq', gallery: 'gallery' };
  var PV = { mode: 'section', dev: 'desktop', loaded: false };
  var pvPane = $('#pvPane'), pvFrame = $('#pvFrame'), pvWrap = $('#pvWrap');
  function pvApply() {
    var d; try { d = pvFrame.contentDocument; } catch (e) { return; }
    if (!d || !d.body || d.location.href === 'about:blank') return;
    d.body.classList.add('pv');
    var old = d.getElementById('pvOnly'); if (old) old.remove();
    var id = SECMAP[current], el = id && d.getElementById(id), st = d.createElement('style'); st.id = 'pvOnly';
    st.textContent = '.jv-progress,.jv-top,.jv-toast{display:none!important}';
    if (PV.mode === 'section' && el) {
      st.textContent += id === 'top' ? 'section.sec{display:none!important}' : 'section.sec:not(#' + id + '){display:none!important}header.hero{display:' + (id === 'top' ? 'block' : 'none') + '!important}';
      d.head.appendChild(st); try { pvFrame.contentWindow.scrollTo(0, 0); } catch (e) { }
    } else {
      d.head.appendChild(st);
      if (el) { try { el.scrollIntoView(); } catch (e) { } }
    }
  }
  window.pvLoad = function () { PV.loaded = true; pvFrame.src = E.previewUrl + '&t=' + Date.now(); };
  pvFrame.addEventListener('load', pvApply);
  var on = function (q, fn) { var el = $(q); if (el) el.addEventListener('click', fn); return el; };
  function pvOpen(on) {
    pvPane.hidden = !on; $('.pe-shell').classList.toggle('pv', on); $('#pvToggle').classList.toggle('on', on);
    if (on) { if (!PV.loaded) window.pvLoad(); else pvApply(); }
  }
  on('#pvToggle', function () { pvOpen(pvPane.hidden); });
  on('#pvReload', function () { window.pvLoad(); });
  on('#pvMode', function (e) {
    var b = e.target.closest('button'); if (!b) return; PV.mode = b.getAttribute('data-m');
    Array.prototype.forEach.call(($('#pvMode') || { children: [] }).children, function (x) { x.classList.toggle('on', x === b); }); pvApply();
  });
  on('#pvDev', function (e) {
    var b = e.target.closest('button'); if (!b) return; PV.dev = b.getAttribute('data-d');
    Array.prototype.forEach.call(($('#pvDev') || { children: [] }).children, function (x) { x.classList.toggle('on', x === b); }); pvWrap.classList.toggle('phone', PV.dev === 'phone');
  });
  window.addEventListener('beforeunload', function () { /* all saves are explicit and immediate; nothing is held back */ });
  window.pvApply0 = pvApply;
  show(location.hash.slice(1) || 'overview');
  if (window.innerWidth >= 1280) pvOpen(true);
})();
