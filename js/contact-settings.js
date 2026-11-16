/**
 * contact-settings.js  (PhotoZone Graphy)   v2
 * Upload to: https://cdn.photozonegraphy.com/js/contact-settings.js
 * Draws the "Contact and booking" panel inside #pzbSettings on /user/settings.
 * Uses the existing settings.css classes (.group, .row, .field, .chip, .btn, .sw, .pill, .hint).
 * Needs window.CFG.csrf and window.CFG.username (already set by settings.php) and contact-nudge.js for Preview.
 *
 * Left-panel image: any image up to 50 MB is resized and compressed in the browser to a WebP of at most 5 MB,
 * uploaded to the image host (folder profile_contact_images), and only its URL is saved here.
 */
(function () {
  'use strict';
  var root = document.getElementById('pzbSettings');
  if (!root) return;
  var API = '/auth/contact-ajax.php';
  var UPLOAD_URL = 'https://img.photozonegraphy.com/';
  var CSRF = (window.CFG && window.CFG.csrf) || '';
  var USER = (window.CFG && window.CFG.username) || '';
  var DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [7, 'Sun']];
  var MTL = { online: 'Online meeting', call: 'Phone call', offline: 'In person' };
  var PRESET_DUR = [15, 20, 30, 45, 60, 90, 120];
  var S = { cfg: null, enabled: true, eligible: false, saved: false, busy: false, msg: '', ok: true, avatar: '', img: { key: '', folder: '' },
            opts: { platforms: [], templates: [], topic_presets: {} }, from: 'clients@photozonegraphy.com', support: 'info@photozonegraphy.com',
            imgMsg: '', imgBusy: false, email: null, emailBusy: false };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() {
    if (document.getElementById('pzb-set-css')) return;
    var s = document.createElement('style'); s.id = 'pzb-set-css';
    s.textContent = '.pzb-locked{opacity:.55;pointer-events:none;user-select:none}.pzb-lockbox{margin:0 0 20px;padding:16px 18px;border:1px solid #e5eaf2;border-radius:14px;background:#f7f9fc}' +
      '.pzb-lockbox b{display:block;margin:0 0 4px}.pzb-lockbox p{margin:0 0 12px;font-size:13.5px;color:#4b5667}.pzb-set-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
      '.pzb-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.pzb-set-grid .field{margin:0}' +
      '.pzb-add{display:flex;gap:8px;margin-top:10px;max-width:420px}.pzb-add input{flex:1;min-width:0}.pzb-x{margin-left:6px;opacity:.6;font-weight:700}' +
      '.pzb-status{margin:14px 0 0;font-size:13px}.pzb-status.ok{color:#1d6b43}.pzb-status.bad{color:#a13434}' +
      '.pzb-img{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.pzb-thumb{flex:none;width:96px;height:120px;border-radius:12px;background:#e6ebf3 center/cover no-repeat;border:1px solid #e5eaf2}' +
      '.pzb-sub{margin:14px 0 6px;font-size:12.5px;font-weight:700;color:#4b5667}' +
      '.pzb-mail{border:1px solid #e5eaf2;border-radius:12px;background:#fff;width:100%;height:640px;margin-top:12px}' +
      '.pzb-box{margin:10px 0 0;padding:12px 14px;border-radius:12px;background:#f7f9fc;border:1px solid #e5eaf2;font-size:13px;line-height:1.6;color:#4b5667}.pzb-box b{color:#121620}.pzb-box ul{margin:6px 0 0;padding-left:18px}';
    document.head.appendChild(s);
  }
  function sw(k, on, label) { return '<label class="sw"><input type="checkbox" data-k="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="sw-track"></span><span class="sw-thumb"></span></label>'; }
  function row(title, desc, ctl) { return '<div class="row"><div class="row-text"><div class="row-title">' + title + '</div>' + (desc ? '<div class="row-desc">' + desc + '</div>' : '') + '</div>' + ctl + '</div>'; }
  function chips(arr, items, attr) {
    return '<div class="chips">' + items.map(function (it) { return '<button type="button" class="chip' + (S.cfg[arr].indexOf(it[0]) > -1 ? ' active' : '') + '" data-arr="' + arr + '" data-val="' + esc(it[0]) + '"' + (attr || '') + '>' + esc(it[1]) + '</button>'; }).join('') + '</div>';
  }
  function sel(k, vals, fmt) { return '<select data-k="' + k + '" data-num="1">' + vals.map(function (v) { return '<option value="' + v + '"' + (+S.cfg[k] === v ? ' selected' : '') + '>' + fmt(v) + '</option>'; }).join('') + '</select>'; }
  function tzOptions() {
    var list = [];
    try { list = Intl.supportedValuesOf('timeZone'); } catch (e) { /* older browsers */ }
    if (!list.length) list = ['UTC', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'];
    if (list.indexOf('UTC') < 0) list.unshift('UTC');
    if (list.indexOf(S.cfg.timezone) < 0) list.unshift(S.cfg.timezone);
    return '<select data-k="timezone">' + list.map(function (z) { return '<option' + (z === S.cfg.timezone ? ' selected' : '') + '>' + esc(z) + '</option>'; }).join('') + '</select>';
  }

  function draw() {
    var c = S.cfg, h = '', presetTopics = [];
    if (!S.eligible) {
      h += '<div class="pzb-lockbox"><b>Contact and booking is a Pro and Verified feature</b><p>Let clients and fellow photographers message you or book a meeting from your profile. You choose your hours, meeting types, topics and look. Messages reach your email from ' + esc(S.from) + ', and your own address stays private until you answer.</p>' +
        '<div class="pzb-set-row"><a class="btn btn-sm btn-primary" href="/membership">View plans</a><button type="button" class="btn btn-sm" data-act="preview">Preview the form</button></div></div>';
    } else {
      h += '<p class="group-desc" style="margin:0 0 16px">Visitors who are signed in can contact you from your profile. Logged-out visitors see a log in or sign up prompt. Messages reach your account email from ' + esc(S.from) + ' with a reference number, and you get a notification here too. Your email is never shown to them.</p>';
    }
    h += '<div class="' + (S.eligible ? '' : 'pzb-locked') + '">';

    h += '<div class="group"><div class="list">' +
      row('Accept contact requests', 'Turn this off to hide the Contact button on your profile.', sw('enabled', S.enabled, 'Accept contact requests')) +
      row('Meeting scheduling', 'Let visitors pick a day, time and meeting type.', sw('schedule_on', c.schedule_on, 'Meeting scheduling')) +
      row('Custom messages', 'Allow written messages, or edited templates. Our team checks these before they reach you. Unedited templates are sent right away.', sw('custom_on', c.custom_on, 'Custom messages')) +
      row('In-person meetings for people from other countries', 'Off by default: in-person meetings are offered only to visitors in your country. Turn on to allow everyone.', sw('offline_foreign', c.offline_foreign, 'In-person meetings for foreigners')) +
      row('Ask for a budget', 'Adds an optional budget field.', sw('ask_budget', c.ask_budget, 'Ask for a budget')) + '</div></div>';

    var thumb = c.image || S.avatar;
    h += '<div class="group"><h3 class="group-title">Form image</h3><p class="group-desc">Shown on the left of the form. By default it is your profile picture. Upload any image up to 50 MB: it is optimised to a WebP of at most 5 MB.</p>' +
      '<div class="pzb-img"><div class="pzb-thumb" style="' + (thumb ? 'background-image:url(\'' + esc(thumb) + '\')' : '') + '"></div><div><div class="pzb-set-row">' +
      '<input type="file" id="pzbImgFile" accept="image/*" hidden><button type="button" class="btn btn-sm" data-act="img-pick"' + (S.imgBusy || !S.eligible ? ' disabled' : '') + '>' + (S.imgBusy ? 'Uploading...' : 'Upload image') + '</button>' +
      (c.image ? '<button type="button" class="btn btn-sm btn-danger-outline" data-act="img-clear"' + (S.imgBusy ? ' disabled' : '') + '>Use my profile picture</button>' : '') + '</div>' +
      (S.imgMsg ? '<p class="hint" style="margin-top:8px">' + esc(S.imgMsg) + '</p>' : '') + '</div></div></div>';

    h += '<div class="group"><h3 class="group-title">Form text</h3><div class="fields"><div class="field full"><label for="pzbHead">Short note above the form</label>' +
      '<input type="text" id="pzbHead" data-k="headline" maxlength="120" value="' + esc(c.headline) + '" placeholder="For example: I reply within two days."></div></div></div>';

    h += '<div class="group"><h3 class="group-title">Topics <span class="hint" style="margin-left:6px">' + c.topics.length + ' / 12</span></h3><p class="group-desc">Visitors pick one. Tap to add or remove, or add your own.</p>';
    Object.keys(S.opts.topic_presets).forEach(function (g) {
      h += '<div class="pzb-sub">' + esc(g) + '</div><div class="chips">' + S.opts.topic_presets[g].map(function (t) {
        presetTopics.push(t); return '<button type="button" class="chip' + (c.topics.indexOf(t) > -1 ? ' active' : '') + '" data-topic="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    });
    var mine = c.topics.filter(function (t) { return presetTopics.indexOf(t) < 0; });
    if (mine.length) h += '<div class="pzb-sub">Your own topics</div><div class="chips">' + mine.map(function (t) { return '<button type="button" class="chip active" data-topic="' + esc(t) + '">' + esc(t) + '<span class="pzb-x">&times;</span></button>'; }).join('') + '</div>';
    h += '<div class="pzb-add"><input type="text" id="pzbTopicIn" maxlength="40" placeholder="Add your own topic"><button type="button" class="btn btn-sm" data-act="addtopic">Add</button></div></div>';

    var customDur = c.durations.filter(function (m) { return PRESET_DUR.indexOf(m) < 0; });
    h += '<div class="group"><h3 class="group-title">Availability</h3><p class="group-desc">Times are shown to visitors in their own timezone.</p>' +
      '<div class="pzb-set-grid"><div class="field"><label>Timezone</label>' + tzOptions() + '</div>' +
      '<div class="field"><label for="pzbStart">From</label><input type="time" id="pzbStart" data-k="start" value="' + esc(c.start) + '"></div>' +
      '<div class="field"><label for="pzbEnd">Until</label><input type="time" id="pzbEnd" data-k="end" value="' + esc(c.end) + '"></div>' +
      '<div class="field"><label>Slot spacing</label>' + sel('slot_min', [10, 15, 20, 30, 45, 60], function (v) { return v + ' min'; }) + '</div>' +
      '<div class="field"><label>Minimum notice</label>' + sel('min_notice_h', [1, 2, 6, 12, 24, 48, 72, 168], function (v) { return v < 24 ? v + ' hour' + (v > 1 ? 's' : '') : (v / 24) + ' day' + (v > 24 ? 's' : ''); }) + '</div>' +
      '<div class="field"><label>Book up to</label>' + sel('max_days', [7, 14, 30, 60, 90, 180], function (v) { return v + ' days ahead'; }) + '</div></div>' +
      '<div class="field" style="margin-top:14px"><label>Days</label>' + chips('days', DAYS, ' data-num="1"') + '</div>' +
      '<div class="pzb-set-grid" style="margin-top:14px;max-width:460px"><div class="field"><label for="pzbDF">Take bookings from <span class="hint">optional</span></label><input type="date" id="pzbDF" data-k="date_from" value="' + esc(c.date_from) + '"></div>' +
      '<div class="field"><label for="pzbDT">Until <span class="hint">optional</span></label><input type="date" id="pzbDT" data-k="date_to" value="' + esc(c.date_to) + '"></div></div>' +
      '<p class="hint" style="margin-top:6px">Leave both empty to take bookings any time inside the booking window. Dates use your timezone.</p>' +
      '<div class="field" style="margin-top:14px"><label>Meeting lengths <span class="hint">up to 8</span></label><div class="chips">' +
      PRESET_DUR.map(function (m) { return '<button type="button" class="chip' + (c.durations.indexOf(m) > -1 ? ' active' : '') + '" data-dur="' + m + '">' + m + ' min</button>'; }).join('') +
      customDur.map(function (m) { return '<button type="button" class="chip active" data-dur="' + m + '">' + m + ' min<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="number" id="pzbDurIn" min="5" max="480" placeholder="Custom minutes (5 to 480)"><button type="button" class="btn btn-sm" data-act="adddur">Add length</button></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Days off</label><div class="chips">' +
      c.blocked_dates.map(function (d, i) { return '<button type="button" class="chip active" data-rm-date="' + i + '">' + esc(d) + '<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="date" id="pzbDateIn"><button type="button" class="btn btn-sm" data-act="adddate">Add day off</button></div></div></div>';

    h += '<div class="group"><h3 class="group-title">Meetings</h3><div class="field"><label>Meeting types</label>' + chips('meeting_types', [['online', MTL.online], ['call', MTL.call], ['offline', MTL.offline]]) + '</div>' +
      '<div class="field" style="margin-top:14px"><label>Online platforms</label>' + chips('platforms', S.opts.platforms.map(function (p) { return [p, p]; })) + '</div>' +
      '<div class="field" style="margin-top:14px;max-width:420px"><label for="pzbArea2">Where you meet in person (shown to visitors)</label><input type="text" id="pzbArea2" data-k="offline_area" maxlength="120" value="' + esc(c.offline_area) + '" placeholder="For example: Sylhet city"></div></div>';

    h += '<div class="group"><h3 class="group-title">Quick templates</h3><p class="group-desc">Visitors can send these instantly. If they change the wording it becomes a custom message and is checked first. Pick the ones you want to offer.</p>' +
      chips('templates', S.opts.templates.map(function (t) { return [t.key, t.label]; })) + '</div>';
    h += '</div>';

    h += '<div class="group"><h3 class="group-title">The email you receive</h3><p class="group-desc">See what a request looks like in your inbox, and which address to use.</p>' +
      '<div class="pzb-box"><b>Which address to write to</b><ul>' +
      '<li><b>Do not reply to the email itself.</b> It comes from ' + esc(S.from) + ', a mailbox nobody reads.</li>' +
      '<li><b>To answer the person</b>, write to the address shown inside the email under &ldquo;Email (use this to reply)&rdquo;.</li>' +
      '<li><b>If something is wrong</b> (spam, abuse, a message that should not have been sent), write to <b>' + esc(S.support) + '</b> and include the reference number (PZC-XXXX-XXXX) from the email.</li></ul></div>' +
      '<div class="pzb-set-row" style="margin-top:12px"><button type="button" class="btn btn-sm" data-act="mail"' + (S.emailBusy ? ' disabled' : '') + '>' + (S.email ? 'Refresh email preview' : 'Show email preview') + '</button></div>' +
      (S.email ? '<p class="hint" style="margin-top:10px">Subject: <b>' + esc(S.email.subject) + '</b></p><iframe class="pzb-mail" sandbox="" title="Email preview" srcdoc="' + esc(S.email.html) + '"></iframe>' : '') + '</div>';

    h += '<div class="panel-actions"><button type="button" class="btn btn-sm" data-act="preview">Preview form</button>' +
      '<button type="button" class="btn btn-primary" data-act="save"' + (S.eligible && !S.busy ? '' : ' disabled') + '>' + (S.busy ? 'Saving...' : 'Save changes') + '</button></div>' +
      (S.msg ? '<p class="pzb-status ' + (S.ok ? 'ok' : 'bad') + '" role="status">' + esc(S.msg) + '</p>' : '');
    root.innerHTML = h;
  }

  function post(action, data) {
    var fd = new FormData(); fd.append('action', action); fd.append('csrf_token', CSRF);
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    return fetch(API, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); });
  }

  /* ---- image: resize + compress in the browser, upload to the image host, save only the URL ---- */
  function encodeImage(img) {
    var scales = [1, 0.8, 0.65, 0.5, 0.4], si = 0;
    return new Promise(function (resolve, reject) {
      function attempt() {
        var long = Math.max(img.naturalWidth, img.naturalHeight), base = Math.min(1, 3200 / long), sc = base * scales[si];
        var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.naturalWidth * sc)); cv.height = Math.max(1, Math.round(img.naturalHeight * sc));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var q = 0.92;
        (function step() {
          cv.toBlob(function (b) {
            if (!b) { reject(new Error('Could not process the image')); return; }
            if (b.size > 5 * 1024 * 1024) {
              if (q > 0.52) { q = Math.max(0.5, q - 0.08); step(); return; }
              if (si + 1 < scales.length) { si++; attempt(); return; }
              reject(new Error('Could not shrink that image enough')); return;
            }
            resolve(b);
          }, 'image/webp', q);
        })();
      }
      attempt();
    });
  }
  function handleImage(file) {
    if (!file || S.imgBusy) return;
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if ((file.type || '').indexOf('image/') !== 0 && ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'].indexOf(ext) < 0) { S.imgMsg = 'Please choose an image file.'; draw(); return; }
    if (file.size > 50 * 1024 * 1024) { S.imgMsg = 'That file is too large. The maximum is 50 MB.'; draw(); return; }
    S.imgBusy = true; S.imgMsg = 'Optimising your image...'; draw();
    var url = URL.createObjectURL(file), img = new Image();
    img.onerror = function () { URL.revokeObjectURL(url); S.imgBusy = false; S.imgMsg = 'Your browser cannot open this image type. Try a JPG or PNG.'; draw(); };
    img.onload = function () {
      URL.revokeObjectURL(url);
      encodeImage(img).then(function (blob) {
        S.imgMsg = 'Uploading (' + (blob.size / 1048576).toFixed(1) + ' MB)...'; draw();
        var fd = new FormData();
        fd.append('file', blob, 'contact.webp'); fd.append('type', 'profile_contact'); fd.append('folder', S.img.folder); fd.append('key', S.img.key);
        return fetch(UPLOAD_URL, { method: 'POST', body: fd }).then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return r.json(); });
      }).then(function (res) {
        if (!res || !res.url) throw new Error('The image host did not return an address');
        var u = res.url + (res.url.indexOf('?') > -1 ? '' : '?v=' + Date.now());
        return post('settings_image', { url: u }).then(function (j) { if (!j.success) throw new Error(j.error || 'Could not save the image'); S.cfg.image = j.image; });
      }).then(function () { S.imgBusy = false; S.imgMsg = 'Image saved.'; draw(); })
        .catch(function (e) { S.imgBusy = false; S.imgMsg = e.message || 'Upload failed.'; draw(); });
    };
    img.src = url;
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    var c = S.cfg, arr = t.getAttribute('data-arr');
    if (arr) {
      var raw = t.getAttribute('data-val'), v = t.getAttribute('data-num') ? +raw : raw, i = c[arr].indexOf(v);
      if (i > -1) c[arr].splice(i, 1); else c[arr].push(v);
      draw(); return;
    }
    if (t.hasAttribute('data-topic')) {
      var tp = t.getAttribute('data-topic'), ti = c.topics.indexOf(tp);
      if (ti > -1) { if (c.topics.length > 1) c.topics.splice(ti, 1); } else if (c.topics.length < 12) c.topics.push(tp);
      draw(); return;
    }
    if (t.hasAttribute('data-dur')) {
      var dm = +t.getAttribute('data-dur'), di = c.durations.indexOf(dm);
      if (di > -1) { if (c.durations.length > 1) c.durations.splice(di, 1); } else if (c.durations.length < 8) { c.durations.push(dm); c.durations.sort(function (a, b) { return a - b; }); }
      draw(); return;
    }
    if (t.hasAttribute('data-rm-date')) { c.blocked_dates.splice(+t.getAttribute('data-rm-date'), 1); draw(); return; }
    var a = t.getAttribute('data-act');
    if (a === 'addtopic') {
      var el = root.querySelector('#pzbTopicIn'), val = el.value.trim().slice(0, 40);
      if (val && c.topics.length < 12 && c.topics.indexOf(val) < 0) { c.topics.push(val); draw(); }
    } else if (a === 'adddur') {
      var m = parseInt(root.querySelector('#pzbDurIn').value, 10);
      if (m >= 5 && m <= 480 && c.durations.indexOf(m) < 0 && c.durations.length < 8) { c.durations.push(m); c.durations.sort(function (x, y) { return x - y; }); draw(); }
    } else if (a === 'adddate') {
      var dv = root.querySelector('#pzbDateIn').value;
      if (dv && c.blocked_dates.indexOf(dv) < 0) { c.blocked_dates.push(dv); c.blocked_dates.sort(); draw(); }
    } else if (a === 'img-pick') {
      root.querySelector('#pzbImgFile').click();
    } else if (a === 'img-clear') {
      S.imgBusy = true; S.imgMsg = ''; draw();
      post('settings_image', { url: '' }).then(function (j) { S.imgBusy = false; if (j.success) { S.cfg.image = ''; S.imgMsg = 'Using your profile picture.'; } else S.imgMsg = j.error || 'Could not change the image.'; draw(); })
        .catch(function () { S.imgBusy = false; S.imgMsg = 'Network error.'; draw(); });
    } else if (a === 'mail') {
      S.emailBusy = true; draw();
      fetch(API + '?action=email_preview', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (r) {
        S.emailBusy = false; if (r.success) S.email = { subject: r.subject, html: r.html }; draw();
      }).catch(function () { S.emailBusy = false; draw(); });
    } else if (a === 'preview') {
      if (window.PZBContact) window.PZBContact.open(USER, { preview: true });
    } else if (a === 'save') {
      if (S.busy || !S.eligible) return;
      S.busy = true; S.msg = ''; draw();
      post('settings_save', { config: JSON.stringify(c), enabled: S.enabled ? '1' : '' }).then(function (r) {
        S.busy = false;
        if (r.success) { S.cfg = r.config; S.enabled = r.enabled; S.saved = true; S.ok = true; S.msg = 'Saved. Your form is live on your profile.'; }
        else { S.ok = false; S.msg = r.error || 'Could not save.'; }
        draw();
      }).catch(function () { S.busy = false; S.ok = false; S.msg = 'Network error. Please try again.'; draw(); });
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'pzbImgFile') { var f = e.target.files && e.target.files[0]; e.target.value = ''; handleImage(f); return; }
    var k = e.target.getAttribute('data-k'); if (!k) return;
    var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (e.target.getAttribute('data-num')) v = +v;
    if (k === 'enabled') S.enabled = v; else S.cfg[k] = v;
    if (k === 'schedule_on' || k === 'custom_on') draw();
  });
  root.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k');
    if (k && (k === 'headline' || k === 'offline_area')) S.cfg[k] = e.target.value;
  });

  css();
  root.innerHTML = '<p class="hint">Loading...</p>';
  fetch(API + '?action=settings_get', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (r) {
    if (!r.success) { root.innerHTML = '<p class="hint">Could not load your settings.</p>'; return; }
    S.cfg = r.config; S.enabled = r.enabled; S.eligible = r.eligible; S.saved = r.saved; S.opts = r.options; S.avatar = r.avatar || '';
    S.img = r.image; S.from = r.from; S.support = r.support;
    if (r.eligible && !r.saved) { try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz) S.cfg.timezone = tz; } catch (e) { /* keep UTC */ } }
    draw();
  }).catch(function () { root.innerHTML = '<p class="hint">Could not load your settings.</p>'; });
})();
