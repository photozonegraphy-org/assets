/**
 * contact-settings.js  (PhotoZone Graphy)   v3
 * Upload to: https://cdn.photozonegraphy.com/js/contact-settings.js
 * Draws the "Contact and booking" panel inside #pzbSettings on /user/settings.
 * Uses the settings.css classes (.group, .row, .field, .chip, .btn, .sw, .pill, .hint). Its own few styles come from the CSS
 * block in settings-contact.css (append it to settings.css). If that block is missing, the same styles are injected as a fallback.
 * Needs window.CFG.csrf and window.CFG.username (set by settings.php) and contact-nudge.js for Preview.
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
  var TABS = [['general', 'General'], ['form', 'Form'], ['avail', 'Availability'], ['meet', 'Meetings'], ['hire', 'Hiring'], ['mail', 'Email and safety']];
  var S = {
    tab: 'general', cfg: null, hiring: null, enabled: true, eligible: false, saved: false, busy: false, msg: '', ok: true, avatar: '', img: { key: '', folder: '' },
    opts: { platforms: [], templates: [], topic_presets: {} }, from: 'clients@photozonegraphy.com', support: 'info@photozonegraphy.com', loc: { city: '', country: '' },
    received: { sent: 0, d7: 0 }, imgMsg: '', imgBusy: false, email: null, emailBusy: false, modal: '', tzRes: null, tzBusy: false, tzMsg: ''
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var CSS = '.pzb-lockbox{margin:0 0 20px;padding:18px 20px;border:1px solid var(--line,#e4e7ec);border-radius:14px;background:var(--surface-2,#f6f8fa)}' +
    '.pzb-lockbox b{display:block;margin:0 0 4px;font-size:1.02rem}.pzb-lockbox p{margin:0 0 10px;font-size:14px;color:var(--text-2,#4b5365)}.pzb-lockbox ul{margin:0 0 14px;padding-left:20px;font-size:14px;color:var(--text-2,#4b5365)}.pzb-lockbox li{margin:3px 0}' +
    '.pzb-set-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.pzb-tabs{display:flex;gap:6px;overflow-x:auto;margin:0 0 18px;padding-bottom:2px;scrollbar-width:none}.pzb-tabs::-webkit-scrollbar{display:none}' +
    '.pzb-tabs button{flex:none;padding:8px 15px;border:1px solid var(--line,#e4e7ec);border-radius:99px;background:#fff;font-size:13.5px;font-weight:600;color:var(--text-2,#4b5365);cursor:pointer}' +
    '.pzb-tabs button.on{background:var(--accent,#0b6e5c);border-color:var(--accent,#0b6e5c);color:#fff}' +
    '.pzb-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.pzb-set-grid .field{margin:0}' +
    '.pzb-add{display:flex;gap:8px;margin-top:10px;max-width:440px}.pzb-add input{flex:1;min-width:0}.pzb-x{margin-left:6px;opacity:.6;font-weight:700}' +
    '.pzb-status{margin:14px 0 0;font-size:13px}.pzb-status.ok{color:#1d6b43}.pzb-status.bad{color:#a13434}' +
    '.pzb-img{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.pzb-thumb{flex:none;width:96px;height:120px;border-radius:12px;background:#e6ebf3 center/cover no-repeat;border:1px solid var(--line,#e4e7ec)}' +
    '.pzb-sub{margin:14px 0 6px;font-size:12.5px;font-weight:700;color:var(--text-2,#4b5365)}' +
    '.pzb-mail{border:1px solid var(--line,#e4e7ec);border-radius:12px;background:#fff;width:100%;height:640px;margin-top:12px}' +
    '.pzb-box{margin:10px 0 0;padding:12px 14px;border-radius:12px;background:var(--surface-2,#f6f8fa);border:1px solid var(--line,#e4e7ec);font-size:13.5px;line-height:1.6;color:var(--text-2,#4b5365)}.pzb-box b{color:var(--text,#1d2433)}.pzb-box ul{margin:6px 0 0;padding-left:18px}' +
    '.pzb-link-card{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 18px;padding:14px 18px;border:1px solid var(--accent-line,#bfded7);border-radius:14px;background:linear-gradient(180deg,#f2faf8,#fff 80%)}' +
    '.pzb-link-card b{font-size:1.05rem}.pzb-link-card span{display:block;font-size:13.5px;color:var(--text-2,#4b5365)}' +
    '.pzb-modal{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(14,18,30,.45);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
    '.pzb-mcard{width:100%;max-width:460px;max-height:90vh;overflow-y:auto;padding:24px;border-radius:20px;background:#fff;box-shadow:0 30px 80px -20px rgba(20,24,38,.45);scrollbar-width:none}.pzb-mcard::-webkit-scrollbar{display:none}' +
    '.pzb-mcard h3{margin:0 0 8px;font-size:1.2rem}.pzb-mcard p{margin:0 0 10px;font-size:14px;line-height:1.6;color:var(--text-2,#4b5365)}.pzb-mcard ul{margin:0 0 12px;padding-left:20px;font-size:14px;color:var(--text-2,#4b5365)}' +
    '.pzb-mact{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px}' +
    '.pzb-ident{display:grid;gap:8px}.pzb-ir{display:flex;align-items:center;gap:12px;padding:11px 14px;border:1px solid var(--line,#e4e7ec);border-radius:10px;cursor:pointer;background:#fff}.pzb-ir:has(input:checked){border-color:var(--accent,#0b6e5c);background:#f3f8f6}.pzb-ir input{accent-color:var(--accent,#0b6e5c)}.pzb-it{flex:1;min-width:0}.pzb-it b{display:block;font-size:14px;word-break:break-all}.pzb-it small{color:var(--text-2,#4b5365);font-size:12.5px}.pzb-bz{font-style:normal;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:6px;background:#e7eef7;color:#33567d}' +
    '.pzb-rec{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:99px;background:#eaf5f2;color:#095a4c;font-size:12px;font-weight:650}' +
    '.pzb-tzres{margin:10px 0 0;display:grid;gap:6px}.pzb-tzres button{text-align:left;padding:9px 12px;border:1px solid var(--line,#e4e7ec);border-radius:10px;background:#fff;cursor:pointer;font-size:13.5px}.pzb-tzres button:hover{border-color:var(--accent,#0b6e5c)}' +
    '@media(max-width:640px){.pzb-modal{align-items:flex-end;padding:0}.pzb-mcard{max-width:none;border-radius:20px 20px 0 0}}';
  function ensureCss() {
    if (getComputedStyle(document.documentElement).getPropertyValue('--pzb-css').trim()) return;
    var s = document.createElement('style'); s.id = 'pzb-set-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  function sw(k, on, label) { return '<label class="sw"><input type="checkbox" data-k="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="sw-track"></span><span class="sw-thumb"></span></label>'; }
  function hsw(k, on, label) { return '<label class="sw"><input type="checkbox" data-hk="' + k + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="sw-track"></span><span class="sw-thumb"></span></label>'; }
  function row(title, desc, ctl) { return '<div class="row"><div class="row-text"><div class="row-title">' + title + '</div>' + (desc ? '<div class="row-desc">' + desc + '</div>' : '') + '</div>' + ctl + '</div>'; }
  function chips(arr, items, attr) {
    return '<div class="chips">' + items.map(function (it) { return '<button type="button" class="chip' + (S.cfg[arr].indexOf(it[0]) > -1 ? ' active' : '') + '" data-arr="' + arr + '" data-val="' + esc(it[0]) + '"' + (attr || '') + '>' + esc(it[1]) + '</button>'; }).join('') + '</div>';
  }
  function sel(k, vals, fmt) { return '<select data-k="' + k + '" data-num="1">' + vals.map(function (v) { return '<option value="' + v + '"' + (+S.cfg[k] === v ? ' selected' : '') + '>' + fmt(v) + '</option>'; }).join('') + '</select>'; }
  function zones() {
    var list = [];
    try { list = Intl.supportedValuesOf('timeZone'); } catch (e) { /* older browsers */ }
    if (!list.length) list = ['UTC', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney'];
    if (list.indexOf('UTC') < 0) list.unshift('UTC');
    if (list.indexOf(S.cfg.timezone) < 0) list.unshift(S.cfg.timezone);
    return list;
  }
  function tzNow() { try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', weekday: 'short', timeZoneName: 'short', timeZone: S.cfg.timezone }).format(new Date()); } catch (e) { return ''; } }

  /* ---------------- tabs ---------------- */
  function deliveryRows(c) {
    return row('Where requests arrive', 'Email and your Clients inbox, or the Clients inbox only (no email at all).', '<div class="row-actions"><select data-k="delivery"><option value="both"' + (c.delivery !== 'inbox' ? ' selected' : '') + '>Email and inbox</option><option value="inbox"' + (c.delivery === 'inbox' ? ' selected' : '') + '>Inbox only</option></select></div>') +
      row('In-app notification', 'A notification on PhotoZone Graphy for every delivered request.', sw('notify_inapp', c.notify_inapp, 'In-app notification'));
  }
  function generalExtras(c) {
    return '<div class="group"><h3 class="group-title">Note to senders</h3><div class="fields"><div class="field full"><label for="pzbAR">Added to the email a sender gets when their message is delivered</label><input type="text" id="pzbAR" data-k="auto_reply" maxlength="400" value="' + esc(c.auto_reply) + '" placeholder="For example: Thanks for writing. I answer from Monday to Friday."></div></div></div>' +
      '<div class="group"><h3 class="group-title">Away for a while</h3><p class="group-desc">Pause new requests (holiday, busy season). The form tells visitors when you are back.</p><div class="fields">' +
      '<div class="field"><label for="pzbPU">No requests until <span class="hint">optional</span></label><input type="date" id="pzbPU" data-k="pause_until" value="' + esc(c.pause_until) + '"></div>' +
      '<div class="field full"><label for="pzbPM">Message to visitors <span class="hint">optional</span></label><input type="text" id="pzbPM" data-k="pause_message" maxlength="160" value="' + esc(c.pause_message) + '" placeholder="For example: I am travelling and will reply after the 10th."></div></div></div>';
  }
  function hiringExtras(h) {
    var types = S.opts.hiring_types || {}, resp = S.opts.hiring_responses || {};
    return '<div class="group"><h3 class="group-title">When to show it</h3><p class="group-desc">Show the Open for hiring badge and your place on the photographers page only between these dates. Leave both empty to show it whenever Open for hiring is on.</p><div class="pzb-set-grid" style="max-width:460px">' +
      '<div class="field"><label for="pzbSF">Show from</label><input type="date" id="pzbSF" data-hk="show_from" value="' + esc(h.show_from) + '"></div><div class="field"><label for="pzbST">Show until</label><input type="date" id="pzbST" data-hk="show_to" value="' + esc(h.show_to) + '"></div></div></div>' +
      '<div class="group"><h3 class="group-title">What you are looking for</h3><div class="field"><label>Kind of work</label><div class="chips">' +
      Object.keys(types).map(function (k) { return '<button type="button" class="chip' + (h.types.indexOf(k) > -1 ? ' active' : '') + '" data-htype="' + esc(k) + '">' + esc(types[k]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="fields" style="margin-top:14px"><div class="field"><label for="pzbHAr">Where you work <span class="hint">optional</span></label><input type="text" id="pzbHAr" data-hk="areas" maxlength="160" value="' + esc(h.areas) + '" placeholder="For example: Sylhet division, Dhaka"></div>' +
      '<div class="field"><label for="pzbHL">Languages <span class="hint">optional</span></label><input type="text" id="pzbHL" data-hk="languages" maxlength="100" value="' + esc(h.languages) + '" placeholder="English, Bangla"></div>' +
      '<div class="field"><label for="pzbHM">Smallest budget you take <span class="hint">optional</span></label><input type="text" id="pzbHM" data-hk="min_budget" maxlength="60" value="' + esc(h.min_budget) + '" placeholder="For example: from 100 USD"></div>' +
      '<div class="field"><label for="pzbHRs">You usually reply</label><select id="pzbHRs" data-hk="response">' + Object.keys(resp).map(function (k) { return '<option value="' + esc(k) + '"' + (h.response === k ? ' selected' : '') + '>' + esc(resp[k]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="pzbHC">Pause hiring after</label><select id="pzbHC" data-hk="weekly_cap">' + [[0, 'No limit'], [1, '1 request a week'], [2, '2 requests a week'], [3, '3 requests a week'], [5, '5 requests a week'], [10, '10 requests a week']].map(function (o) { return '<option value="' + o[0] + '"' + (+h.weekly_cap === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><p class="hint" style="margin-top:6px">Hiring is hidden automatically when you reach it and comes back by itself.</p></div></div></div>';
  }
  function tabGeneral() {
    var c = S.cfg, h = '';
    h += '<div class="pzb-link-card"><div><b>Client management</b><span>' + (S.received.sent ? S.received.sent + ' request' + (S.received.sent === 1 ? '' : 's') + ' delivered to you, ' + S.received.d7 + ' in the last 7 days.' : 'See everything delivered to you, analytics, upcoming meetings, and your own notes.') + '</span></div><a class="btn btn-primary btn-sm" href="/clients/inbox">Open your inbox</a></div>';
    h += '<div class="group"><div class="list">' +
      row('Accept contact requests', 'Turn this off to hide the Contact button on your profile.', sw('enabled', S.enabled, 'Accept contact requests')) +
      row('Meeting scheduling', 'Let visitors pick a day, time and meeting type.', sw('schedule_on', c.schedule_on, 'Meeting scheduling')) +
      row('Custom messages', 'Allow written messages and edited templates. Unedited templates are always sent right away.', sw('custom_on', c.custom_on, 'Custom messages')) +
      row('In-person meetings for people from other countries', 'Off by default: in-person meetings are offered only to visitors in your country.', sw('offline_foreign', c.offline_foreign, 'In-person meetings for foreigners')) + '</div></div>';
    h += '<div class="group"><h3 class="group-title">How requests reach you</h3><div class="list">' +
      row('Receive requests instantly <span class="pzb-rec">Recommended: off</span>', 'Off (recommended): custom messages and first messages from new accounts are checked by our moderation team before they reach your inbox, which keeps your mailbox safer. On: everything reaches you as soon as it is filled in, with no manual check. Messages with links are always scanned first, either way.', sw('instant_on', c.instant_on, 'Receive requests instantly')) + deliveryRows(c) + '</div></div>';
    var thumb = c.image || S.avatar;
    h += '<div class="group"><h3 class="group-title">Form image</h3><p class="group-desc">Shown on the left of the form. By default it is your profile picture. Upload any image up to 50 MB: it is optimised to a WebP of at most 5 MB.</p>' +
      '<div class="pzb-img"><div class="pzb-thumb" style="' + (thumb ? 'background-image:url(\'' + esc(thumb) + '\')' : '') + '"></div><div><div class="pzb-set-row">' +
      '<input type="file" id="pzbImgFile" accept="image/*" hidden><button type="button" class="btn btn-sm" data-act="img-pick"' + (S.imgBusy ? ' disabled' : '') + '>' + (S.imgBusy ? 'Uploading...' : 'Upload image') + '</button>' +
      (c.image ? '<button type="button" class="btn btn-sm btn-danger-outline" data-act="img-clear"' + (S.imgBusy ? ' disabled' : '') + '>Use my profile picture</button>' : '') + '</div>' +
      (S.imgMsg ? '<p class="hint" style="margin-top:8px">' + esc(S.imgMsg) + '</p>' : '') + '</div></div></div>';
    h += '<div class="group"><h3 class="group-title">Texts</h3><div class="fields">' +
      '<div class="field full"><label for="pzbHead">Short note above the form</label><input type="text" id="pzbHead" data-k="headline" maxlength="120" value="' + esc(c.headline) + '" placeholder="For example: I reply within two days."></div>' +
      '<div class="field full"><label for="pzbThanks">Thank-you note after someone sends</label><input type="text" id="pzbThanks" data-k="thanks_text" maxlength="220" value="' + esc(c.thanks_text) + '" placeholder="For example: Thanks! I read every message and reply within 48 hours."></div>' +
      '<div class="field full"><label for="pzbPrep">What to prepare for a meeting</label><input type="text" id="pzbPrep" data-k="prep_note" maxlength="220" value="' + esc(c.prep_note) + '" placeholder="For example: Please share reference photos and your budget before we meet."></div></div></div>';
    h += generalExtras(c);
    return h;
  }
  function tabForm() {
    var c = S.cfg, h = '', presetTopics = [];
    h += '<div class="group"><h3 class="group-title">Topics <span class="hint" style="margin-left:6px">' + c.topics.length + ' / 12</span></h3><p class="group-desc">Visitors pick one. Tap to add or remove, or add your own.</p>';
    Object.keys(S.opts.topic_presets).forEach(function (g) {
      h += '<div class="pzb-sub">' + esc(g) + '</div><div class="chips">' + S.opts.topic_presets[g].map(function (t) {
        presetTopics.push(t); return '<button type="button" class="chip' + (c.topics.indexOf(t) > -1 ? ' active' : '') + '" data-topic="' + esc(t) + '">' + esc(t) + '</button>';
      }).join('') + '</div>';
    });
    var mine = c.topics.filter(function (t) { return presetTopics.indexOf(t) < 0; });
    if (mine.length) h += '<div class="pzb-sub">Your own topics</div><div class="chips">' + mine.map(function (t) { return '<button type="button" class="chip active" data-topic="' + esc(t) + '">' + esc(t) + '<span class="pzb-x">&times;</span></button>'; }).join('') + '</div>';
    h += '<div class="pzb-add"><input type="text" id="pzbTopicIn" maxlength="40" placeholder="Add your own topic"><button type="button" class="btn btn-sm" data-act="addtopic">Add</button></div></div>';
    h += '<div class="group"><h3 class="group-title">Quick templates</h3><p class="group-desc">Visitors can send these instantly. If they change the wording it becomes a custom message. Pick the ones you want to offer.</p>' +
      chips('templates', S.opts.templates.map(function (t) { return [t.key, t.label]; })) + '</div>';
    h += '<div class="group"><h3 class="group-title">What you ask for</h3><div class="list">' +
      row('Ask for a budget', 'Adds a budget field to the form.', sw('ask_budget', c.ask_budget, 'Ask for a budget')) +
      row('Budget is required', 'Visitors must fill in a budget.', sw('require_budget', c.require_budget, 'Budget is required')) +
      row('Phone number is required', 'Otherwise it stays optional.', sw('require_phone', c.require_phone, 'Phone number is required')) +
      row('Allow custom subjects', 'Visitors can write their own subject. Those are checked by our team first. Ready-made subjects are always allowed.', sw('custom_subject_on', c.custom_subject_on, 'Allow custom subjects')) + '</div></div>';
    h += '<div class="group"><h3 class="group-title">Who can write to you</h3><div class="list">' +
      row('Only Pro, Max and Verified members', 'Free members will see that they cannot contact you.', sw('only_privileged_senders', c.only_privileged_senders, 'Only Pro, Max and Verified members')) +
      row('Accept accounts less than 24 hours old', 'Their first messages are always checked by our team. Turn off to ignore brand-new accounts.', sw('accept_new_accounts', c.accept_new_accounts, 'Accept new accounts')) +
      row('New requests I accept per day', 'A ceiling for the last 24 hours.', '<div class="row-actions">' + sel('daily_cap', S.caps || [3, 5, 8, 10, 15], function (v) { return v === 0 ? 'My plan maximum' : v + ' per day'; }) + '</div>') + '</div></div>';
    h += '<div class="group"><h3 class="group-title">Your safety rules</h3><p class="group-desc">Your own filters, applied before a request reaches you.</p><div class="list">' +
      row('Accept messages with links', 'Off: a request that contains a link is refused at the form, with a clear message to the sender.', sw('allow_links', c.allow_links !== false, 'Accept messages with links')) +
      row('Minimum account age', 'Only accounts at least this old can write to you.', '<div class="row-actions">' + sel('min_age_days', [0, 1, 3, 7, 30], function (v) { return v === 0 ? 'Any account' : v + (v === 1 ? ' day' : ' days'); }) + '</div>') +
      row('How strict the safety score is', 'Stricter holds more requests for our team before they reach you. Strict and Maximum are best if you get a lot of spam.', '<div class="row-actions"><select data-k="strict_level"><option value="default"' + (c.strict_level === 'default' ? ' selected' : '') + '>Standard</option><option value="strict"' + (c.strict_level === 'strict' ? ' selected' : '') + '>Strict</option><option value="max"' + (c.strict_level === 'max' ? ' selected' : '') + '>Maximum</option></select></div>') + '</div></div>' +
      '<div class="group"><h3 class="group-title">Blocked words <span class="hint" style="margin-left:6px">' + (c.blocked_words || []).length + ' / 20</span></h3><p class="group-desc">A request that contains one of these words is held for our team instead of reaching you.</p><div class="chips">' +
      (c.blocked_words || []).map(function (w, i) { return '<button type="button" class="chip active" data-rm-bw="' + i + '">' + esc(w) + '<span class="pzb-x">&times;</span></button>'; }).join('') + '</div>' +
      '<div class="pzb-add"><input type="text" id="pzbBwIn" maxlength="40" placeholder="Add a word or phrase"><button type="button" class="btn btn-sm" data-act="addbw">Add</button></div></div>';
    return h;
  }
  function tabAvail() {
    var c = S.cfg, customDur = c.durations.filter(function (m) { return PRESET_DUR.indexOf(m) < 0; });
    var h = '<div class="group"><h3 class="group-title">Timezone</h3><p class="group-desc">Every time on the form is converted exactly between your timezone and the visitor\'s, with daylight saving handled. Pick the timezone of the city where you work.</p>' +
      '<div class="pzb-set-grid" style="max-width:520px"><div class="field"><label>Your timezone</label><select data-k="timezone">' + zones().map(function (z) { return '<option' + (z === c.timezone ? ' selected' : '') + '>' + esc(z) + '</option>'; }).join('') + '</select></div></div>' +
      '<p class="hint" style="margin-top:8px">Right now there: <b id="pzbTzNow">' + esc(tzNow()) + '</b></p>' +
      '<div class="pzb-set-row" style="margin-top:10px"><button type="button" class="btn btn-sm" data-act="tzfind"' + (S.tzBusy ? ' disabled' : '') + '>' + (S.tzBusy ? 'Looking up...' : 'Detect from my city' + (S.loc.city ? ' (' + esc(S.loc.city) + ')' : '')) + '</button></div>' +
      (S.tzMsg ? '<p class="hint" style="margin-top:8px">' + esc(S.tzMsg) + '</p>' : '') +
      (S.tzRes && S.tzRes.length ? '<div class="pzb-tzres">' + S.tzRes.map(function (r, i) { return '<button type="button" data-tzuse="' + i + '">Use <b>' + esc(r.tz.replace(/_/g, ' ')) + '</b> &middot; ' + esc(r.place) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    h += '<div class="group"><h3 class="group-title">Availability</h3><div class="pzb-set-grid">' +
      '<div class="field"><label for="pzbStart">From</label><input type="time" id="pzbStart" data-k="start" value="' + esc(c.start) + '"></div>' +
      '<div class="field"><label for="pzbEnd">Until</label><input type="time" id="pzbEnd" data-k="end" value="' + esc(c.end) + '"></div>' +
      '<div class="field"><label>Slot spacing</label>' + sel('slot_min', [10, 15, 20, 30, 45, 60], function (v) { return v + ' min'; }) + '</div>' +
      '<div class="field"><label>Minimum notice</label>' + sel('min_notice_h', [1, 2, 6, 12, 24, 48, 72, 168], function (v) { return v < 24 ? v + ' hour' + (v > 1 ? 's' : '') : (v / 24) + ' day' + (v > 24 ? 's' : ''); }) + '</div>' +
      '<div class="field"><label>Book up to</label>' + sel('max_days', [7, 14, 30, 60, 90, 180], function (v) { return v + ' days ahead'; }) + '</div></div>' +
      '<div class="field" style="margin-top:14px"><label>Days</label>' + chips('days', DAYS, ' data-num="1"') + '</div>' +
      '<div class="pzb-set-grid" style="margin-top:14px;max-width:460px"><div class="field"><label for="pzbDF">Take bookings from <span class="hint">optional</span></label><input type="date" id="pzbDF" data-k="date_from" value="' + esc(c.date_from) + '"></div>' +
      '<div class="field"><label for="pzbDT">Until <span class="hint">optional</span></label><input type="date" id="pzbDT" data-k="date_to" value="' + esc(c.date_to) + '"></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Meeting lengths <span class="hint">up to 8</span></label><div class="chips">' +
      PRESET_DUR.map(function (m) { return '<button type="button" class="chip' + (c.durations.indexOf(m) > -1 ? ' active' : '') + '" data-dur="' + m + '">' + m + ' min</button>'; }).join('') +
      customDur.map(function (m) { return '<button type="button" class="chip active" data-dur="' + m + '">' + m + ' min<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="number" id="pzbDurIn" min="5" max="480" placeholder="Custom minutes (5 to 480)"><button type="button" class="btn btn-sm" data-act="adddur">Add length</button></div></div>' +
      '<div class="field" style="margin-top:14px"><label>Days off</label><div class="chips">' +
      c.blocked_dates.map(function (d, i) { return '<button type="button" class="chip active" data-rm-date="' + i + '">' + esc(d) + '<span class="pzb-x">&times;</span></button>'; }).join('') +
      '</div><div class="pzb-add"><input type="date" id="pzbDateIn"><button type="button" class="btn btn-sm" data-act="adddate">Add day off</button></div></div></div>';
    return h;
  }
  function tabMeet() {
    var c = S.cfg;
    return '<div class="group"><h3 class="group-title">Meetings</h3><div class="field"><label>Meeting types</label>' + chips('meeting_types', [['online', MTL.online], ['call', MTL.call], ['offline', MTL.offline]]) + '</div>' +
      '<div class="field" style="margin-top:14px"><label>Online platforms</label>' + chips('platforms', S.opts.platforms.map(function (p) { return [p, p]; })) + '</div>' +
      '<div class="field" style="margin-top:14px;max-width:440px"><label for="pzbArea2">Where you meet in person (shown to visitors)</label><input type="text" id="pzbArea2" data-k="offline_area" maxlength="120" value="' + esc(c.offline_area) + '" placeholder="For example: Sylhet city, public places only"></div>' +
      '<p class="hint" style="margin-top:8px">Visitors who ask for an in-person meeting must give the city and the exact place or address.</p></div>';
  }
  function tabHire() {
    var h = S.hiring, presets = [], all = [];
    Object.keys(S.opts.topic_presets).forEach(function (g) { S.opts.topic_presets[g].forEach(function (t) { all.push(t); }); });
    var out = '<div class="group"><div class="list">' + row('Open for hiring', 'Shows an "Open for hiring" badge on your profile and lists you on the photographers page, nearest to the visitor first: same city, then same country, then overseas. Visitors get a Hire option in your form.', hsw('open', h.open, 'Open for hiring')) + '</div></div>';
    out += '<div class="group"><h3 class="group-title">Services you take on <span class="hint" style="margin-left:6px">' + h.services.length + ' / 10</span></h3><p class="group-desc">Visitors pick one when they hire you.</p><div class="chips">' +
      all.filter(function (t, i) { return all.indexOf(t) === i; }).map(function (t) { presets.push(t); return '<button type="button" class="chip' + (h.services.indexOf(t) > -1 ? ' active' : '') + '" data-svc="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    var mine = h.services.filter(function (t) { return presets.indexOf(t) < 0; });
    if (mine.length) out += '<div class="pzb-sub">Your own services</div><div class="chips">' + mine.map(function (t) { return '<button type="button" class="chip active" data-svc="' + esc(t) + '">' + esc(t) + '<span class="pzb-x">&times;</span></button>'; }).join('') + '</div>';
    out += '<div class="pzb-add"><input type="text" id="pzbSvcIn" maxlength="40" placeholder="Add your own service"><button type="button" class="btn btn-sm" data-act="addsvc">Add</button></div></div>';
    out += '<div class="group"><h3 class="group-title">Hiring details</h3><div class="fields">' +
      '<div class="field full"><label for="pzbHH">Headline</label><input type="text" id="pzbHH" data-hk="headline" maxlength="160" value="' + esc(h.headline) + '" placeholder="For example: Weddings and portraits across Sylhet, booking for 2027."></div>' +
      '<div class="field"><label for="pzbHR">Starting rate <span class="hint">optional</span></label><input type="text" id="pzbHR" data-hk="rate" maxlength="80" value="' + esc(h.rate) + '" placeholder="For example: From 150 USD per session"></div>' +
      '<div class="field"><label for="pzbHA">Availability <span class="hint">optional</span></label><input type="text" id="pzbHA" data-hk="avail" maxlength="120" value="' + esc(h.avail) + '" placeholder="For example: Available from March"></div></div></div>' +
      '<div class="group"><div class="list">' + row('Work can be done remotely', 'For editing, retouching or consulting.', hsw('remote', h.remote, 'Remote work')) + row('Willing to travel', 'Visitors do not need to name a local place.', hsw('travel', h.travel, 'Willing to travel')) + '</div></div>';
    out += hiringExtras(h);
    return out;
  }
  function identityGroup() {
    var ids = S.idents || []; if (!ids.length) return '';
    return '<div class="group"><h3 class="group-title">Email sender address</h3><p class="group-desc">The address your request emails come from. If it has a problem, we send from another one automatically and add a short note to the email. The default is the first one.</p><div class="pzb-ident">' +
      ids.map(function (i) { return '<label class="pzb-ir"><input type="radio" name="pzbIdent" data-ident="' + esc(i.key) + '"' + (S.cfg.mail_identity === i.key ? ' checked' : '') + (i.state === 'off' ? ' disabled' : '') + '><span class="pzb-it"><b>' + esc(i.email) + '</b><small>' + (i.state === 'ok' ? 'Working' : i.state === 'down' ? 'Temporarily unavailable' : 'Switched off') + ' &middot; ' + i.sent24 + ' emails in the last 24 hours</small></span>' + (i.busiest ? '<em class="pzb-bz">Busiest</em>' : '') + '</label>'; }).join('') + '</div></div>';
  }
  function tabMail() {
    var h = identityGroup() + '<div class="group"><h3 class="group-title">Which address to use</h3><div class="pzb-box"><ul>' +
      '<li><b>Do not reply to the email itself.</b> It is sent automatically from ' + esc(S.from) + '.</li>' +
      '<li><b>To answer the person</b>, write to the address shown inside the email under &ldquo;Email (use this to reply)&rdquo;.</li>' +
      '<li><b>If something is wrong</b> (spam, abuse, a message that should not have been sent), write to <b>' + esc(S.support) + '</b> and include the reference number (PZC-XXXX-XXXX).</li></ul></div></div>';
    h += '<div class="group"><h3 class="group-title">How we keep your inbox safe</h3><div class="pzb-box"><ul><li>Unedited templates are sent right away.</li><li>Custom messages and first messages from new accounts are checked by our moderation team (unless you chose to receive requests instantly), and are sent within ' + 5 + ' hours at most.</li><li>Messages with links wait a minute or two while we scan the links (malware, phishing, adult content and what the site is about). Safe ones are sent automatically, anything suspicious goes to our team first, even when you receive instantly.</li><li>Custom subjects, flagged words and new accounts are always checked by a person.</li><li>Members who abuse the form are restricted, and your own limits (daily cap, members only) apply.</li><li>What you do after receiving a message is your own decision and responsibility.</li></ul></div></div>';
    h += '<div class="group"><h3 class="group-title">Email preview</h3><p class="group-desc">This is how a request looks in your inbox. The sender in this sample is made up.</p><div class="pzb-set-row"><button type="button" class="btn btn-sm" data-act="mail"' + (S.emailBusy ? ' disabled' : '') + '>' + (S.email ? 'Refresh preview' : 'Show email preview') + '</button></div>' +
      (S.email ? '<p class="hint" style="margin-top:10px">Subject: <b>' + esc(S.email.subject) + '</b></p><iframe class="pzb-mail" sandbox="" title="Email preview" srcdoc="' + esc(S.email.html) + '"></iframe>' : '') + '</div>';
    return h;
  }

  function lockedView() {
    return '<div class="pzb-lockbox"><b>Contact, booking and hiring are for Pro, Max and Verified members</b><p>With them you get:</p><ul>' +
      '<li>A contact form on your profile where visitors can message you, book a meeting or hire you</li>' +
      '<li>Your own hours, timezone, meeting types, platforms, topics, quick templates and limits</li>' +
      '<li>An Open for hiring badge on your profile and a place on the photographers page, nearest visitors first</li>' +
      '<li>Moderated delivery that keeps spam out of your inbox, with link checks</li>' +
      '<li>A Clients mailbox (inbox, sent, starred, meetings, archive and a 30-day bin) with analytics and your private notes</li></ul>' +
      '<div class="pzb-set-row"><a class="btn btn-sm btn-primary" href="/membership">View plans</a><button type="button" class="btn btn-sm" data-act="preview">Preview the form</button></div></div>';
  }

  function draw() {
    var h = '';
    if (!S.eligible) { root.innerHTML = lockedView(); return; }
    h += '<div class="pzb-tabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += ({ general: tabGeneral, form: tabForm, avail: tabAvail, meet: tabMeet, hire: tabHire, mail: tabMail })[S.tab]();
    h += '<div class="panel-actions"><button type="button" class="btn btn-sm" data-act="preview" style="margin-right:8px">Preview form</button>' +
      '<button type="button" class="btn btn-primary" data-act="save"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Saving...' : 'Save changes') + '</button></div>' +
      (S.msg ? '<p class="pzb-status ' + (S.ok ? 'ok' : 'bad') + '" role="status">' + esc(S.msg) + '</p>' : '');
    if (S.modal === 'instant') h += '<div class="pzb-modal" role="dialog" aria-modal="true" aria-labelledby="pzbMt"><div class="pzb-mcard"><h3 id="pzbMt">Receive requests instantly?</h3>' +
      '<p>Turning this on sends every request to your email the moment it is filled in, <b>without a safety check</b>.</p><ul><li>You may receive spam, phishing, promotions and other unwanted emails.</li><li>Messages with links are still scanned automatically before they reach you, usually within 1 to 2 minutes.</li><li>You can turn it off at any time.</li></ul>' +
      '<p>If you keep it off, custom messages and first messages from new accounts go to our moderation team first, and only safe ones reach your inbox. <b>That is the recommended setting.</b></p>' +
      '<div class="pzb-mact"><button type="button" class="btn btn-primary" data-act="inst-off">Keep it off (recommended)</button><button type="button" class="btn btn-danger-outline" data-act="inst-on">Turn on anyway</button></div></div></div>';
    root.innerHTML = h;
  }

  function post(action, data) {
    var fd = new FormData(); fd.append('action', action); fd.append('csrf_token', CSRF);
    Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
    return fetch(API, { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); });
  }

  /* ---------------- image: resize + compress in the browser, upload to the image host, save only the URL ---------------- */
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

  /* ---------------- events ---------------- */
  function toggleIn(list, v, max, min) { var i = list.indexOf(v); if (i > -1) { if (list.length > (min || 0)) list.splice(i, 1); } else if (list.length < max) list.push(v); }
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    var c = S.cfg, arr = t.getAttribute('data-arr');
    if (t.hasAttribute('data-tab')) { S.tab = t.getAttribute('data-tab'); S.msg = ''; draw(); return; }
    if (arr) {
      var raw = t.getAttribute('data-val'), v = t.getAttribute('data-num') ? +raw : raw, i = c[arr].indexOf(v);
      if (i > -1) c[arr].splice(i, 1); else c[arr].push(v);
      draw(); return;
    }
    if (t.hasAttribute('data-topic')) { toggleIn(c.topics, t.getAttribute('data-topic'), 12, 1); draw(); return; }
    if (t.hasAttribute('data-htype')) { toggleIn(S.hiring.types, t.getAttribute('data-htype'), 5, 0); draw(); return; }
    if (t.hasAttribute('data-svc')) { toggleIn(S.hiring.services, t.getAttribute('data-svc'), 10, 0); draw(); return; }
    if (t.hasAttribute('data-dur')) { toggleIn(c.durations, +t.getAttribute('data-dur'), 8, 1); c.durations.sort(function (a, b) { return a - b; }); draw(); return; }
    if (t.hasAttribute('data-rm-bw')) { c.blocked_words.splice(+t.getAttribute('data-rm-bw'), 1); draw(); return; }
    if (t.hasAttribute('data-rm-date')) { c.blocked_dates.splice(+t.getAttribute('data-rm-date'), 1); draw(); return; }
    if (t.hasAttribute('data-tzuse')) { c.timezone = S.tzRes[+t.getAttribute('data-tzuse')].tz; S.tzMsg = 'Timezone set to ' + c.timezone.replace(/_/g, ' ') + '. Save to keep it.'; S.tzRes = null; draw(); return; }
    var a = t.getAttribute('data-act');
    if (a === 'addtopic') {
      var el = root.querySelector('#pzbTopicIn'), val = el.value.trim().slice(0, 40);
      if (val && c.topics.length < 12 && c.topics.indexOf(val) < 0) { c.topics.push(val); draw(); }
    } else if (a === 'addbw') {
      var bw = root.querySelector('#pzbBwIn').value.trim().slice(0, 40);
      if (!c.blocked_words) c.blocked_words = [];
      if (bw.length >= 2 && c.blocked_words.length < 20 && c.blocked_words.map(function (x) { return x.toLowerCase(); }).indexOf(bw.toLowerCase()) < 0) { c.blocked_words.push(bw); draw(); }
    } else if (a === 'addsvc') {
      var sv = root.querySelector('#pzbSvcIn').value.trim().slice(0, 40);
      if (sv && S.hiring.services.length < 10 && S.hiring.services.indexOf(sv) < 0) { S.hiring.services.push(sv); draw(); }
    } else if (a === 'adddur') {
      var m = parseInt(root.querySelector('#pzbDurIn').value, 10);
      if (m >= 5 && m <= 480 && c.durations.indexOf(m) < 0 && c.durations.length < 8) { c.durations.push(m); c.durations.sort(function (x, y) { return x - y; }); draw(); }
    } else if (a === 'adddate') {
      var dv = root.querySelector('#pzbDateIn').value;
      if (dv && c.blocked_dates.indexOf(dv) < 0) { c.blocked_dates.push(dv); c.blocked_dates.sort(); draw(); }
    } else if (a === 'tzfind') {
      S.tzBusy = true; S.tzMsg = ''; draw();
      fetch(API + '?action=tz_suggest', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (r) {
        S.tzBusy = false;
        if (r.success && r.results && r.results.length) { S.tzRes = r.results; S.tzMsg = 'Pick the one that matches your city:'; }
        else { S.tzRes = null; S.tzMsg = r.success ? 'No timezone found for "' + (r.city || 'your city') + '". Choose it from the list instead.' : (r.error || 'Could not look it up.'); }
        draw();
      }).catch(function () { S.tzBusy = false; S.tzMsg = 'Network error. Choose your timezone from the list.'; draw(); });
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
    } else if (a === 'inst-on') {
      c.instant_on = true; S.modal = ''; draw();
    } else if (a === 'inst-off') {
      c.instant_on = false; S.modal = ''; draw();
    } else if (a === 'preview') {
      if (window.PZBContact) window.PZBContact.open(USER, { preview: true });
    } else if (a === 'save') {
      if (S.busy || !S.eligible) return;
      S.busy = true; S.msg = ''; draw();
      post('settings_save', { config: JSON.stringify(c), hiring: JSON.stringify(S.hiring), enabled: S.enabled ? '1' : '' }).then(function (r) {
        S.busy = false;
        if (r.success) { S.cfg = r.config; S.enabled = r.enabled; if (r.hiring) S.hiring = r.hiring; S.saved = true; S.ok = true; S.msg = 'Saved. Your form is live on your profile.'; }
        else { S.ok = false; S.msg = r.error || 'Could not save.'; }
        draw();
      }).catch(function () { S.busy = false; S.ok = false; S.msg = 'Network error. Please try again.'; draw(); });
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'pzbImgFile') { var f = e.target.files && e.target.files[0]; e.target.value = ''; handleImage(f); return; }
    if (e.target.name === 'pzbIdent') { S.cfg.mail_identity = e.target.getAttribute('data-ident'); return; }
    var hk = e.target.getAttribute('data-hk');
    if (hk) { S.hiring[hk] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; return; }
    var k = e.target.getAttribute('data-k'); if (!k) return;
    var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (e.target.getAttribute('data-num')) v = +v;
    if (k === 'instant_on' && v === true) { e.target.checked = false; S.modal = 'instant'; draw(); return; }   // asks first
    if (k === 'enabled') S.enabled = v; else S.cfg[k] = v;
    if (k === 'timezone') { var n = root.querySelector('#pzbTzNow'); if (n) n.textContent = tzNow(); }
    if (k === 'schedule_on' || k === 'custom_on' || k === 'require_budget' || k === 'ask_budget') { if (k === 'require_budget' && v) S.cfg.ask_budget = true; draw(); }
  });
  root.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k'), hk = e.target.getAttribute('data-hk');
    if (hk && e.target.type !== 'checkbox') S.hiring[hk] = e.target.value;
    else if (k && ['headline', 'offline_area', 'thanks_text', 'prep_note', 'auto_reply', 'pause_message'].indexOf(k) > -1) S.cfg[k] = e.target.value;
  });

  ensureCss();
  root.innerHTML = '<p class="hint">Loading...</p>';
  fetch(API + '?action=settings_get', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (r) {
    if (!r.success) { root.innerHTML = '<p class="hint">Could not load your settings.</p>'; return; }
    S.cfg = r.config; S.hiring = r.hiring; S.enabled = r.enabled; S.eligible = r.eligible; S.saved = r.saved; S.opts = r.options; S.avatar = r.avatar || '';
    S.caps = r.daily_caps; S.plan = r.plan; S.idents = r.identities || []; S.img = r.image; S.from = r.from; S.support = r.support; S.loc = r.loc || S.loc; S.received = r.received || S.received;
    if (r.eligible && !r.saved) { try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz) S.cfg.timezone = tz; } catch (e) { /* keep UTC */ } }
    draw();
    setInterval(function () { var n = root.querySelector('#pzbTzNow'); if (n && S.cfg) n.textContent = tzNow(); }, 30000);
  }).catch(function () { root.innerHTML = '<p class="hint">Could not load your settings.</p>'; });
})();