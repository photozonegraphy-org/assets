/* PhotoZone Graphy: staff page editor. Config comes from window.PZE (set by staff_edit.php). */
(function () {
  'use strict';
  var E = window.PZE;
  var $ = function (s, r) { return (r || document).querySelector(s); };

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
  var toastT;
  function toast(msg, type) {
    var t = $('#toast'); t.textContent = msg; t.className = 'pe-toast show' + (type === 'err' ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'pe-toast'; }, type === 'err' ? 5200 : 2200);
  }
  function api(action, data) {
    var fd = new FormData();
    fd.append('owner_action', action); fd.append('u', E.u); fd.append('csrf_token', E.csrf);
    Object.keys(data || {}).forEach(function (k) { var v = data[k]; fd.append(k, v !== null && typeof v === 'object' ? JSON.stringify(v) : (v == null ? '' : v)); });
    return fetch(E.url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'Network error. Please try again.' }; });
  }
  function busy(btn, p) { if (btn) btn.disabled = true; return p.then(function (r) { if (btn) btn.disabled = false; return r; }); }
  function refreshPreview() { var p = $('#pvPane'); if (p && !p.hidden && window.pvLoad) window.pvLoad(); }
  function saved(r, msg) { if (r.ok) { toast(msg || 'Saved'); refreshPreview(); } else toast(r.error || 'Could not save.', 'err'); return r; }

  /* ───────── images: crop and prepare in the browser, then upload ───────── */
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That file could not be read as an image.')); };
      i.src = u;
    });
  }
  function loadBitmap(file) { return window.createImageBitmap ? createImageBitmap(file).catch(function () { return viaImg(file); }) : viaImg(file); }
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
      if (!top) throw new Error('This browser cannot prepare the image. Use Chrome, Edge or Firefox.');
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
      fd.append('owner_upload', '1'); fd.append('u', E.u); fd.append('csrf_token', E.csrf); fd.append('folder', folder); fd.append('file', blob, folder + '.webp');
      var x = new XMLHttpRequest(); x.open('POST', E.url);
      x.upload.onprogress = function (e) { if (e.lengthComputable && onp) onp(Math.round(e.loaded / e.total * 100)); };
      x.onload = function () { var r = {}; try { r = JSON.parse(x.responseText); } catch (e) { } if (x.status === 200 && r.ok) resolve(r); else reject(new Error(r.error || 'Upload failed.')); };
      x.onerror = function () { reject(new Error('Network error while uploading.')); };
      x.send(fd);
    });
  }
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

  /* ───────── layout helpers ───────── */
  function title(t, p) { return h('div', { class: 'pe-title' }, [h('h2', { text: t }), p ? h('p', { text: p }) : null]); }
  function card(t, hint, kids) { return h('div', { class: 'pe-card' }, [t ? h('h3', { text: t }) : null, hint ? h('p', { class: 'hint', text: hint }) : null].concat(kids || [])); }
  function fld(label, input, hint, full) { return h('label', { class: 'pe-f' + (full ? ' full' : '') }, [h('span', { text: label }), input, hint ? h('small', { text: hint }) : null]); }
  function star(t) { return h('p', { class: 'pe-star', text: '* ' + t }); }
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

  /* ═════════════ PANELS ═════════════ */
  function pOverview(root) {
    var p = E.photo || {};
    root.appendChild(title('Your staff page', 'Everything on your page is edited here. Your name, role and department are set by our team.'));
    root.appendChild(card('At a glance', '', [h('ul', { class: 'pe-facts' }, [
      h('li', {}, [h('b', { text: String(p.approved || 0) }), h('span', { text: 'approved photos on your page' })]),
      h('li', {}, [h('b', { text: String(p.pending || 0) }), h('span', { text: 'photos waiting for moderators' })]),
      h('li', {}, [h('b', { text: String((E.awards || []).length) }), h('span', { text: 'awards' })]),
      h('li', {}, [h('b', { text: String((E.talks || []).length) }), h('span', { text: 'videos' })]),
      h('li', {}, [h('b', { text: String((E.faq || []).length) }), h('span', { text: 'questions' })])])]));
    root.appendChild(card('Where to start', '', [h('div', { class: 'pe-bar', style: 'border:0;margin:0;padding:0' }, [
      h('button', { type: 'button', class: 'pe-btn sm', text: 'Write your story', onclick: function () { show('text'); } }),
      h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Change your photos', onclick: function () { show('images'); } }),
      h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Add awards', onclick: function () { show('awards'); } })])]));
  }

  function pText(root) {
    root.appendChild(title('Your story', 'The short line under your name and the paragraphs on your page.'));
    var tag = h('input', { type: 'text', maxlength: 140, value: E.text.tagline || '' });
    var bios = E.text.bio.map(function (b, i) { return h('textarea', { rows: 5, maxlength: 3000, value: b || '', placeholder: i === 0 ? 'Who you are and how you started in photography' : 'Another paragraph (optional)' }); });
    var qt = h('textarea', { rows: 3, maxlength: 500, value: E.text.quote || '', placeholder: 'A line you like to be known for (optional)' });
    var qb = h('input', { type: 'text', maxlength: 160, value: E.text.quoteBy || '' });
    var ac = h('textarea', { rows: 5, maxlength: 600, value: E.text.achievements || '', placeholder: 'One highlight on each line' });
    var btn = h('button', { type: 'button', class: 'pe-btn', text: 'Save' });
    btn.addEventListener('click', function () {
      var d = { tagline: tag.value, featured_quote: qt.value, featured_quote_attr: qb.value, achievements: ac.value }; bios.forEach(function (t, i) { d['bio_' + (i + 1)] = t.value; });
      busy(btn, api('save_text', d)).then(function (r) { if (r.ok) { E.text.tagline = tag.value; E.text.quote = qt.value; E.text.quoteBy = qb.value; E.text.achievements = ac.value; E.text.bio = bios.map(function (t) { return t.value; }); } saved(r); });
    });
    var g = h('div', { class: 'pe-grid' }, [fld('Short line under your name', tag, 'Up to 140 characters.', true)].concat(bios.map(function (t, i) { return fld('Paragraph ' + (i + 1), t, '', true); }),
      [fld('Highlights', ac, 'Short points shown as chips, one on each line (up to 12).', true), fld('Quote (optional)', qt, '', true), fld('Who said it', qb, '', true)]));
    root.appendChild(card('', '', [g, h('div', { class: 'pe-bar' }, [btn])]));
  }

  function pImages(root) {
    root.appendChild(title('Your pictures', 'The big photo at the top and your portrait. They change on your page straight away.'));
    root.appendChild(card('Hero photo', 'Wide photos work best.', [imageStage({
      label: 'Choose the hero photo', folder: 'hero', aspect: 16 / 9, maxDim: 1920, maxBytes: E.caps.hero, current: E.hero, button: 'Upload and use as hero',
      onUploaded: function (url) { return api('set_image', { field: 'hero', url: url }).then(function (r) { if (!r.ok) throw new Error(r.error); E.hero = r.url; toast('Hero updated'); refreshPreview(); }); }
    })]));
    root.appendChild(card('Portrait', 'Tall photos work best.', [imageStage({
      label: 'Choose your portrait', folder: 'portrait', aspect: 3 / 4, maxDim: 1400, maxBytes: E.caps.portrait, current: E.portrait, button: 'Upload and use as portrait',
      onUploaded: function (url) { return api('set_image', { field: 'portrait', url: url }).then(function (r) { if (!r.ok) throw new Error(r.error); E.portrait = r.url; toast('Portrait updated'); refreshPreview(); }); }
    })]));
  }

  /* generic list editor: awards and videos */
  function listEditor(root, o) {
    var rows = E[o.key];
    var ul = h('ul', { class: 'pe-list' });
    function sum(r) { return o.sum(r); }
    function renderRow(r) {
      var li = h('li', { class: 'pe-row', 'data-id': r.id, draggable: 'true' });
      var s = sum(r);
      var head = h('div', { class: 'pe-row-h' }, [h('span', { class: 'pe-handle', 'aria-hidden': 'true', text: '⋮⋮' }),
        h('div', { class: 'pe-sum' }, [h('b', { text: s[0] }), h('span', { text: s[1] })])].concat(moveBtns(li, saveOrder)).concat([
        h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Edit', onclick: function () { toggle(); } })]));
      var form = null;
      function toggle() {
        if (form) { form.remove(); form = null; return; }
        form = buildForm(r, function (nr) { var nl = renderRow(nr); li.replaceWith(nl); }, function () { li.remove(); E[o.key] = E[o.key].filter(function (x) { return +x.id !== +r.id; }); });
        li.appendChild(form);
      }
      li.appendChild(head);
      return li;
    }
    function buildForm(r, onSaved, onDeleted) {
      var vals = {}; o.fields.forEach(function (f) { vals[f.k] = r ? r[f.k] : (f.t === 'check' ? 0 : ''); });
      var kids = o.fields.map(function (f) {
        if (f.t === 'image') {
          var info = h('small', { text: vals[f.k] ? 'An image is attached.' : 'No image yet.' });
          var clear = h('button', { type: 'button', class: 'pe-btn sm ghost', text: 'Remove image', onclick: function () { vals[f.k] = ''; info.textContent = 'Image removed. Press Save.'; } });
          var stg = imageStage({ label: f.l, folder: f.folder, maxDim: f.maxDim, maxBytes: E.caps[f.cap], current: vals[f.k], button: 'Upload this image',
            onUploaded: function (url) { vals[f.k] = url; info.textContent = 'Uploaded. Press Save to attach it.'; } });
          return h('div', { class: 'pe-f full' }, [stg, h('div', { class: 'pe-bar', style: 'border:0;margin:6px 0 0;padding:0' }, [clear]), info]);
        }
        if (f.t === 'check') {
          var cb = h('input', { type: 'checkbox', checked: !!+vals[f.k] }); cb.addEventListener('change', function () { vals[f.k] = cb.checked ? 1 : 0; });
          return h('label', { class: 'pe-chk full' }, [cb, h('span', { text: f.l })]);
        }
        if (f.t === 'area') {
          var ta = h('textarea', { rows: 5, maxlength: f.max || 3000, value: vals[f.k] || '', placeholder: f.ph || '' });
          ta.addEventListener('input', function () { vals[f.k] = ta.value; });
          return fld(f.l, ta, f.hint, true);
        }
        var inp = h('input', { type: 'text', value: vals[f.k] || '', maxlength: f.max || 200, placeholder: f.ph || '' });
        inp.addEventListener('input', function () { vals[f.k] = inp.value; });
        return fld(f.l, inp, f.hint, !!f.full);
      });
      var save = h('button', { type: 'button', class: 'pe-btn sm', text: 'Save' });
      save.addEventListener('click', function () {
        busy(save, api('collection_save', { type: o.type, id: r ? r.id : 0, data: vals })).then(function (res) {
          saved(res); if (!res.ok) return;
          if (r) { E[o.key] = E[o.key].map(function (x) { return +x.id === +res.row.id ? res.row : x; }); } else { E[o.key].push(res.row); }
          onSaved(res.row);
        });
      });
      var bar = [save];
      if (r) bar.push(h('button', { type: 'button', class: 'pe-btn sm danger', text: 'Delete', onclick: function () {
        if (!confirm('Delete this item?')) return;
        api('collection_delete', { type: o.type, id: r.id }).then(function (res) { saved(res, 'Deleted'); if (res.ok) onDeleted(); });
      } }));
      return h('div', { class: 'pe-form' }, [h('div', { class: 'pe-grid' }, kids), h('div', { class: 'pe-bar' }, bar)]);
    }
    function saveOrder() {
      var ids = Array.prototype.map.call(ul.children, function (l) { return +l.getAttribute('data-id'); });
      api('collection_reorder', { type: o.type, ids: ids }).then(function (r) { saved(r, 'Order saved'); });
    }
    rows.forEach(function (r) { ul.appendChild(renderRow(r)); });
    sortable(ul, saveOrder);
    var addBox = h('div', { class: 'pe-card', hidden: true });
    var addBtn = h('button', { type: 'button', class: 'pe-btn', text: o.addLabel });
    addBtn.addEventListener('click', function () {
      addBox.hidden = false; addBox.innerHTML = '';
      addBox.appendChild(h('h3', { text: o.addLabel }));
      addBox.appendChild(buildForm(null, function (nr) { ul.appendChild(renderRow(nr)); addBox.hidden = true; addBox.innerHTML = ''; }, function () { }));
    });
    root.appendChild(ul);
    root.appendChild(h('div', { class: 'pe-bar', style: 'border:0' }, [addBtn]));
    root.appendChild(addBox);
  }

  function pAwards(root) {
    root.appendChild(title('Awards and certificates', 'Add your awards. A certificate picture is optional; awards with a certificate are shown in the moving certificate row on your page.'));
    root.appendChild(star('Hidden awards stay behind a "Show more" button on your page.'));
    listEditor(root, { key: 'awards', type: 'awards', addLabel: 'Add an award',
      sum: function (r) { return [r.award_title, (r.award_year || '') + (r.certificate_url ? (r.award_year ? ' · ' : '') + 'certificate attached' : '') + (+r.is_hidden ? ' · hidden' : '')]; },
      fields: [{ k: 'award_year', l: 'Year', max: 10, ph: '2026' }, { k: 'award_title', l: 'Award', max: 400, full: true, ph: 'Name of the award' },
        { k: 'certificate_url', l: 'Certificate picture (optional)', t: 'image', folder: 'cert', cap: 'cert', maxDim: 2000 }, { k: 'is_hidden', l: 'Hide behind "Show more"', t: 'check' }] });
  }

  function pFaq(root) {
    root.appendChild(title('Questions and answers', 'Common questions visitors may have. They show on your page and help people find you.'));
    listEditor(root, { key: 'faq', type: 'faq', addLabel: 'Add a question',
      sum: function (r) { return [r.question, (r.answer || '').slice(0, 80)]; },
      fields: [{ k: 'question', l: 'Question', max: 300, full: true }, { k: 'answer', l: 'Answer', t: 'area', max: 3000 }] });
  }

  function pVideos(root) {
    root.appendChild(title('Videos', 'Talks and presentations. Use a YouTube or Vimeo link.'));
    listEditor(root, { key: 'talks', type: 'talks', addLabel: 'Add a video',
      sum: function (r) { return [r.title, r.video_embed_url]; },
      fields: [{ k: 'title', l: 'Title', max: 200, full: true }, { k: 'video_embed_url', l: 'YouTube or Vimeo link', max: 500, full: true, ph: 'https://www.youtube.com/watch?v=…' },
        { k: 'event_name', l: 'Event (optional)', max: 160 }, { k: 'event_year', l: 'Year (optional)', max: 4, ph: '2026' },
        { k: 'thumbnail_url', l: 'Thumbnail (optional, YouTube videos get one automatically)', t: 'image', folder: 'talk', cap: 'talk', maxDim: 1280 }] });
  }

  var LINKS = [['website_url', 'Website'], ['instagram_url', 'Instagram'], ['facebook_url', 'Facebook'], ['twitter_url', 'X (Twitter)'], ['linkedin_url', 'LinkedIn'], ['youtube_url', 'YouTube']];
  function pLinks(root) {
    root.appendChild(title('Links', 'Where people can find you online. Leave a box empty to hide it.'));
    var inputs = {};
    var g = h('div', { class: 'pe-grid' }, LINKS.map(function (l) { inputs[l[0]] = h('input', { type: 'url', maxlength: 500, value: E.links[l[0]] || '', placeholder: 'https://' }); return fld(l[1], inputs[l[0]], '', true); }));
    var btn = h('button', { type: 'button', class: 'pe-btn', text: 'Save' });
    btn.addEventListener('click', function () {
      var d = {}; LINKS.forEach(function (l) { d[l[0]] = inputs[l[0]].value; });
      busy(btn, api('save_links', { links: d })).then(function (r) { if (r.ok) E.links = r.links; saved(r); });
    });
    root.appendChild(card('', '', [g, h('div', { class: 'pe-bar' }, [btn])]));
  }

  function pThanks(root) {
    root.appendChild(title('Thank you note', 'A few warm words shown at the bottom of your page.'));
    var t = h('textarea', { rows: 7, maxlength: 3000, value: E.closing || '', placeholder: 'Thank the people who helped you on your way' });
    var btn = h('button', { type: 'button', class: 'pe-btn', text: 'Save' });
    btn.addEventListener('click', function () { busy(btn, api('save_thanks', { closing_text: t.value })).then(function (r) { if (r.ok) E.closing = t.value; saved(r); }); });
    root.appendChild(card('', '', [fld('Your note', t, '', true), h('div', { class: 'pe-bar' }, [btn])]));
  }

  function pContact(root) {
    root.appendChild(title('Contact button', 'Lets visitors send you a message or a booking request from your page.'));
    var c = E.contact || {};
    var cb = h('input', { type: 'checkbox', checked: c.owner !== false });
    var note = h('p', { class: 'pe-star' });
    function say(c2) {
      note.textContent = !c2.admin ? '* Our team has turned the contact button off for your page.'
        : (!c2.owner ? '* The button is hidden on your page.'
        : (c2.show ? '* The button is showing on your page.' : '* The button shows only after you turn on bookings in your Clients settings.'));
    }
    say(c);
    cb.addEventListener('change', function () { api('save_contact', { on: cb.checked ? 1 : 0 }).then(function (r) { saved(r); if (r.ok) { E.contact = r.contact; say(r.contact); } }); });
    root.appendChild(card('', '', [h('label', { class: 'pe-chk' }, [cb, h('span', { text: 'Show the contact button on my page' })]), note,
      h('div', { class: 'pe-bar' }, [h('a', { class: 'pe-btn sm ghost', href: '/clients', text: 'Open Clients settings' })])]));
  }

  function pPhotos(root) {
    var p = E.photo || {};
    root.appendChild(title('Photos', 'Your gallery comes from your normal uploads.'));
    root.appendChild(star('New photos go to our moderators first. They show on your page only after they are approved.'));
    root.appendChild(card('', '', [h('ul', { class: 'pe-facts' }, [
      h('li', {}, [h('b', { text: String(p.approved || 0) }), h('span', { text: 'approved and showing' })]),
      h('li', {}, [h('b', { text: String(p.pending || 0) }), h('span', { text: 'waiting for moderators' })]),
      h('li', {}, [h('b', { text: String(p.rejected || 0) }), h('span', { text: 'not approved' })])]),
      h('div', { class: 'pe-bar' }, [h('a', { class: 'pe-btn', href: E.uploadUrl, text: 'Upload a photo' }), h('a', { class: 'pe-btn ghost', href: E.pageUrl + '#gallery', text: 'See my gallery' })])]));
  }

  var PANELS = [
    ['Page', [['overview', 'Overview', 'fa-house', pOverview], ['text', 'Story', 'fa-pen-nib', pText], ['images', 'Pictures', 'fa-image', pImages]]],
    ['Sections', [['awards', 'Awards', 'fa-award', pAwards], ['videos', 'Videos', 'fa-circle-play', pVideos], ['faq', 'Questions', 'fa-circle-question', pFaq], ['photos', 'Photos', 'fa-camera', pPhotos], ['thanks', 'Thank you', 'fa-heart', pThanks]]],
    ['Reach you', [['links', 'Links', 'fa-link', pLinks], ['contact', 'Contact button', 'fa-envelope', pContact]]]
  ];
  var map = {}, nav = $('#peNav'), pane = $('#pane');
  PANELS.forEach(function (g) {
    nav.appendChild(h('div', { class: 'pe-grp', text: g[0] }));
    g[1].forEach(function (p) {
      map[p[0]] = p;
      nav.appendChild(h('button', { type: 'button', class: 'pe-nav', 'data-k': p[0], onclick: function () { show(p[0]); } }, [h('i', { class: 'fas ' + p[2], 'aria-hidden': 'true' }), p[1]]));
    });
  });
  function show(k) {
    if (!map[k]) k = 'overview';
    Array.prototype.forEach.call(nav.querySelectorAll('.pe-nav'), function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
    pane.innerHTML = ''; pane.className = 'pe-main pe-in';
    map[k][3](pane);
    if (location.hash.slice(1) !== k) history.replaceState(null, '', '#' + k);
    window.scrollTo(0, 0);
  }

  /* ───────── preview pane ───────── */
  var pvPane = $('#pvPane'), pvFrame = $('#pvFrame'), pvWrap = $('#pvWrap'), PV = { loaded: false, dev: 'desktop' };
  window.pvLoad = function () { PV.loaded = true; pvFrame.src = E.previewUrl + '&t=' + Date.now(); };
  function pvOpen(on) {
    pvPane.hidden = !on; $('.pe-shell').classList.toggle('pv', on); $('#pvToggle').classList.toggle('on', on);
    if (on && !PV.loaded) window.pvLoad();
  }
  $('#pvToggle').addEventListener('click', function () { pvOpen(pvPane.hidden); });
  $('#pvReload').addEventListener('click', function () { window.pvLoad(); });
  $('#pvDev').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; PV.dev = b.getAttribute('data-d');
    Array.prototype.forEach.call($('#pvDev').children, function (x) { x.classList.toggle('on', x === b); });
    pvWrap.classList.toggle('phone', PV.dev === 'phone');
  });
  show(location.hash.slice(1) || 'overview');
  if (window.innerWidth >= 1280) pvOpen(true);
})();
