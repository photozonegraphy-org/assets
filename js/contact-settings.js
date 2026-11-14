/**
 * contact-settings.js  (PhotoZone Graphy)   v1
 * Upload to: https://cdn.photozonegraphy.com/js/contact-settings.js
 * Draws the "Contact and booking" panel inside #pzbSettings on /user/settings.
 * Uses the existing settings.css classes (.group, .row, .field, .chip, .btn, .sw, .pill, .hint).
 * Needs window.CFG.csrf and window.CFG.username (already set by settings.php) and contact-nudge.js for Preview.
 */
(function () {
  'use strict';
  var root = document.getElementById('pzbSettings');
  if (!root) return;
  var API = '/auth/contact-ajax.php';
  var CSRF = (window.CFG && window.CFG.csrf) || '';
  var USER = (window.CFG && window.CFG.username) || '';
  var DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [7, 'Sun']];
  var MTL = { online: 'Online meeting', call: 'Phone call', offline: 'In person' };
  var S = { cfg: null, enabled: true, eligible: false, saved: false, opts: { platforms: [], templates: [] }, busy: false, msg: '', ok: true };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() {
    if (document.getElementById('pzb-set-css')) return;
    var s = document.createElement('style'); s.id = 'pzb-set-css';
    s.textContent = '.pzb-locked{opacity:.55;pointer-events:none;user-select:none}.pzb-lockbox{margin:0 0 20px;padding:16px 18px;border:1px solid #e5eaf2;border-radius:14px;background:#f7f9fc}' +
      '.pzb-lockbox b{display:block;margin:0 0 4px}.pzb-lockbox p{margin:0 0 12px;font-size:13.5px;color:#4b5667}.pzb-set-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
      '.pzb-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.pzb-set-grid .field{margin:0}' +
      '.pzb-add{display:flex;gap:8px;margin-top:10px;max-width:420px}.pzb-add input{flex:1;min-width:0}.pzb-x{margin-left:6px;opacity:.6;font-weight:700}' +
      '.pzb-status{margin:14px 0 0;font-size:13px}.pzb-status.ok{color:#1d6b43}.pzb-status.bad{color:#a13434}';
    document.head.appendChild(s);
  }
  function sw(k, on, label) {
    return '<label class="sw"><input type="checkbox" data-k="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="sw-track"></span><span class="sw-thumb"></span></label>';
  }
  function row(title, desc, ctl) {
    return '<div class="row"><div class="row-text"><div class="row-title">' + title + '</div>' + (desc ? '<div class="row-desc">' + desc + '</div>' : '') + '</div>' + ctl + '</div>';
  }
  function chips(arr, items, attr) { // items: [[value,label],...]
    return '<div class="chips">' + items.map(function (it) {
      return '<button type="button" class="chip' + (S.cfg[arr].indexOf(it[0]) > -1 ? ' active' : '') + '" data-arr="' + arr + '" data-val="' + esc(it[0]) + '"' + (attr || '') + '>' + esc(it[1]) + '</button>';
    }).join('') + '</div>';
  }
  function sel(k, vals, fmt) {
    return '<select data-k="' + k + '" data-num="1">' + vals.map(function (v) { return '<option value="' + v + '"' + (+S.cfg[k] === v ? ' selected' : '') + '>' + fmt(v) + '</option>'; }).join('') + '</select>';
  }
  function tzOptions() {
    var list = [];
    try { list = Intl.supportedValuesOf('timeZone'); } catch (e) { /* older browsers */ }
    if (!list.length) list = ['UTC', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'];
    if (list.indexOf('UTC') < 0) list.unshift('UTC');
    if (list.indexOf(S.cfg.timezone) < 0) list.unshift(S.cfg.timezone);
    return '<select data-k="timezone">' + list.map(function (z) { return '<option' + (z === S.cfg.timezone ? ' selected' : '') + '>' + esc(z) + '</option>'; }).join('') + '</select>';
  }

  function draw() {
    var c = S.cfg, h = '';
    if (!S.eligible) {
      h += '<div class="pzb-lockbox"><b>Contact and booking is a Pro and Verified feature</b><p>Let clients and fellow photographers message you or book a meeting from your profile. You choose your hours, meeting types and topics. Replies come to your email, which stays private until you answer.</p>' +
        '<div class="pzb-set-row"><a class="btn btn-sm btn-primary" href="/membership">View plans</a><button type="button" class="btn btn-sm" data-act="preview">Preview the form</button></div></div>';
    } else {
      h += '<p class="group-desc" style="margin:0 0 16px">Visitors who are signed in can contact you from your profile. Messages reach your account email from clients@photozonegraphy.com, and you get a notification here too. Your email is never shown to them.</p>';
    }
    h += '<div class="' + (S.eligible ? '' : 'pzb-locked') + '">';

    h += '<div class="group"><div class="list">' +
      row('Accept contact requests', 'Turn this off to hide the Contact button on your profile.', sw('enabled', S.enabled, 'Accept contact requests')) +
      row('Meeting scheduling', 'Let visitors pick a day, time and meeting type.', sw('schedule_on', c.schedule_on, 'Meeting scheduling')) +
      row('Custom messages', 'Allow written messages. Our team checks these before they reach you. Templates are always sent right away.', sw('custom_on', c.custom_on, 'Custom messages')) +
      row('Ask for a budget', 'Adds an optional budget field.', sw('ask_budget', c.ask_budget, 'Ask for a budget')) + '</div></div>';

    h += '<div class="group"><h3 class="group-title">Form text</h3><div class="fields"><div class="field full"><label for="pzbHead">Short note above the form</label>' +
      '<input type="text" id="pzbHead" data-k="headline" maxlength="120" value="' + esc(c.headline) + '" placeholder="For example: I reply within two days."></div></div></div>';

    h += '<div class="group"><h3 class="group-title">Topics</h3><p class="group-desc">Up to 8. Visitors pick one.</p><div class="chips">' +
      c.topics.map(function (t, i) { return '<button type="button" class="chip active" data-rm-topic="' + i + '">' + esc(t) + '<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="text" id="pzbTopicIn" maxlength="40" placeholder="Add a topic"><button type="button" class="btn btn-sm" data-act="addtopic">Add</button></div></div>';

    h += '<div class="group"><h3 class="group-title">Availability</h3><p class="group-desc">Times are shown to visitors in their own timezone.</p>' +
      '<div class="pzb-set-grid"><div class="field"><label>Timezone</label>' + tzOptions() + '</div>' +
      '<div class="field"><label for="pzbStart">From</label><input type="time" id="pzbStart" data-k="start" value="' + esc(c.start) + '"></div>' +
      '<div class="field"><label for="pzbEnd">Until</label><input type="time" id="pzbEnd" data-k="end" value="' + esc(c.end) + '"></div>' +
      '<div class="field"><label>Slot spacing</label>' + sel('slot_min', [15, 20, 30, 45, 60], function (v) { return v + ' min'; }) + '</div>' +
      '<div class="field"><label>Minimum notice</label>' + sel('min_notice_h', [1, 2, 6, 12, 24, 48, 72], function (v) { return v < 24 ? v + ' hour' + (v > 1 ? 's' : '') : (v / 24) + ' day' + (v > 24 ? 's' : ''); }) + '</div>' +
      '<div class="field"><label>Book up to</label>' + sel('max_days', [7, 14, 30, 60], function (v) { return v + ' days ahead'; }) + '</div></div>' +
      '<div class="field" style="margin-top:14px"><label>Days</label>' + chips('days', DAYS.map(function (d) { return [d[0], d[1]]; }), ' data-num="1"') + '</div>' +
      '<div class="field" style="margin-top:14px"><label>Meeting lengths</label>' + chips('durations', [15, 30, 45, 60, 90].map(function (v) { return [v, v + ' min']; }), ' data-num="1"') + '</div>' +
      '<div class="field" style="margin-top:14px"><label>Days off</label><div class="chips">' +
      c.blocked_dates.map(function (d, i) { return '<button type="button" class="chip active" data-rm-date="' + i + '">' + esc(d) + '<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="date" id="pzbDateIn"><button type="button" class="btn btn-sm" data-act="adddate">Add day off</button></div></div></div>';

    h += '<div class="group"><h3 class="group-title">Meetings</h3><div class="field"><label>Meeting types</label>' + chips('meeting_types', [['online', MTL.online], ['call', MTL.call], ['offline', MTL.offline]]) + '</div>' +
      '<p class="hint" style="margin-top:6px">In-person meetings are offered to visitors in your country. Verified and Pro visitors can request one from anywhere.</p>' +
      '<div class="field" style="margin-top:14px"><label>Online platforms</label>' + chips('platforms', S.opts.platforms.map(function (p) { return [p, p]; })) + '</div>' +
      '<div class="field" style="margin-top:14px;max-width:420px"><label for="pzbArea2">Where you meet in person (shown to visitors)</label><input type="text" id="pzbArea2" data-k="offline_area" maxlength="120" value="' + esc(c.offline_area) + '" placeholder="For example: Sylhet city"></div></div>';

    h += '<div class="group"><h3 class="group-title">Quick templates</h3><p class="group-desc">Visitors can send these instantly. Pick the ones you want to offer.</p>' +
      chips('templates', S.opts.templates.map(function (t) { return [t.key, t.label]; })) + '</div>';
    h += '</div>';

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

  root.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    var c = S.cfg, arr = t.getAttribute('data-arr');
    if (arr) {
      var raw = t.getAttribute('data-val'), v = t.getAttribute('data-num') ? +raw : raw, i = c[arr].indexOf(v);
      if (i > -1) c[arr].splice(i, 1); else c[arr].push(v);
      draw(); return;
    }
    if (t.hasAttribute('data-rm-topic')) { c.topics.splice(+t.getAttribute('data-rm-topic'), 1); draw(); return; }
    if (t.hasAttribute('data-rm-date')) { c.blocked_dates.splice(+t.getAttribute('data-rm-date'), 1); draw(); return; }
    var a = t.getAttribute('data-act');
    if (a === 'addtopic') {
      var el = root.querySelector('#pzbTopicIn'), val = el.value.trim();
      if (val && c.topics.length < 8 && c.topics.indexOf(val) < 0) { c.topics.push(val); draw(); }
    } else if (a === 'adddate') {
      var dv = root.querySelector('#pzbDateIn').value;
      if (dv && c.blocked_dates.indexOf(dv) < 0) { c.blocked_dates.push(dv); c.blocked_dates.sort(); draw(); }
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
    S.cfg = r.config; S.enabled = r.enabled; S.eligible = r.eligible; S.saved = r.saved; S.opts = r.options;
    if (r.eligible && !r.saved) { try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz) S.cfg.timezone = tz; } catch (e) { /* keep UTC */ } }
    draw();
  }).catch(function () { root.innerHTML = '<p class="hint">Could not load your settings.</p>'; });
})();
