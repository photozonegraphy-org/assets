/* PhotoZone Graphy - Settings: Backup and Sync (own section under PhotoZone Cloud).
   Jobs are made here and linked to a folder on the computer by the PhotoZone Sync tool. "Run now" starts within seconds and the page shows live progress.
   Talks to /cloud/api/sync-jobs.php. The Cloud PIN (or passkey) is asked in a window right here: /cloud/tool-access.js, the same check and the same limits as inside Cloud.
   Background checks never open that window (they only show the lock note), so it cannot pop up by itself. */
(function () {
  'use strict';
  var panel = document.getElementById('panel-backup'), box = document.getElementById('syncJobs'), form = document.getElementById('syncJobForm');
  if (!panel || !box || !form) return;
  var CFG = window.CFG || {}, URL_ = '/cloud/api/sync-jobs.php', NOTE = '#9a6700', BAD = '#b3392c';
  function $(s) { return document.getElementById(s); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg, type) {
    var b = $('toastStack'); if (!b) return;
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'info'); t.textContent = msg; b.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  var MODES = { backup: 'Backup', restore: 'Restore', sync: 'Sync' }, NOW = { backup: 'Back up now', restore: 'Restore now', sync: 'Sync now' };
  var EVERY = { 30: 'every 30 minutes', 60: 'every hour', 360: 'every 6 hours', 720: 'every 12 hours' };
  var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var PH = { queued: 'Waiting for your computer', scanning: 'Looking at the files on your computer', comparing: 'Comparing with your Cloud', checking: 'Checking space', uploading: 'Uploading', downloading: 'Downloading', cleaning: 'Tidying up', done: 'Finished', error: 'Stopped' };
  var state = { jobs: [], access: { ok: panel.dataset.locked !== '1' }, quota: null, online: false, poll: 0, live: {}, locked: false };
  function hb(n) { n = Number(n) || 0; return n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }
  function localTime(v) { var d = new Date(String(v).indexOf('T') > -1 ? v : String(v).replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function localDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function rel(ts) { var s = Math.max(0, Math.round(Date.now() / 1000 - ts)); return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' minutes ago' : s < 172800 ? Math.round(s / 3600) + ' hours ago' : Math.round(s / 86400) + ' days ago'; }
  function dur(s) { s = Math.round(s); return s < 90 ? s + ' sec' : s < 5400 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' hours'; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function msg(t, bad) { var m = $('sjMsg'); m.textContent = t; m.style.color = bad ? BAD : ''; }

  /* ---- talking to the server */
  function rawPost(body, quiet) {
    var opt = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: CFG.csrf }, body)) };
    var plain = function () { return fetch(URL_, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, opt)); };
    if (true) return plain();   // the PIN is asked in the lock card on this page, never in a pop-up
    return import('/cloud/tool-access.js').then(function (m) { return m.cloudFetch(URL_, opt); }, function (e) { toast('Could not load the unlock window: ' + ((e && e.message) || e), 'err'); return plain(); });   // the PIN / passkey window opens here when Cloud is locked
  }
  function setLocked(v) { state.locked = v; $('bsLocked').hidden = !v; }
  function post(body, quiet) {
    return rawPost(body, quiet).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) { if (state.locked) setLocked(false); return j; }
        if (r.status === 423) { if (!quiet) toast('Cloud is still locked (' + ((j && (j.code || j.error)) || '423') + '). If no PIN window opened, tell support what this says.', 'err'); setLocked(true); var e = new Error('Cloud is locked. Press Unlock.'); e.status = 423; throw e; }
        if (j && j.reauth && window.__pzsCall) return window.__pzsCall(URL_, body);   // "confirm with your PIN" for save and delete
        var x = new Error((j && j.error) || 'Something went wrong.'); x.status = r.status; throw x;
      });
    }, function (e) { if (e && e.name === 'AbortError') { setLocked(true); } else if (!quiet) { toast((e && e.message) || 'Request failed.', 'err'); } throw e; });
  }

  /* ---- connection line, setup box */
  function drawStatus() {
    var t = $('bsConnText'), c = $('syncOnline'), n = state.jobs.length;
    c.className = 'bs-conn ' + (state.online ? 'on' : 'off');
    if (state.online) t.textContent = 'Your computer is connected (seen ' + rel(state.poll) + ')';
    else if (state.poll) t.textContent = 'Your computer is not connected (last seen ' + rel(state.poll) + '). Timed backups and Run now wait until PhotoZone Sync runs again.';
    else t.textContent = 'No computer connected yet. Follow "Set up the computer" below.';
    $('bsSetupSub').textContent = state.poll ? 'Done once per computer. Open it again for a second computer.' : '3 short steps, about 5 minutes';
    if (!state.poll && !n) $('bsSetup').open = true;
  }
  function applyLock() {
    $('syncLock').hidden = !!state.access.ok;
    Array.prototype.forEach.call(form.querySelectorAll('input,select,button'), function (c) { c.disabled = !state.access.ok; });
    $('bsNew').disabled = !state.access.ok;
  }

  /* ---- jobs */
  function infoLine(j) {
    var when = j.every ? EVERY[j.every] || 'every ' + j.every + ' minutes' : j.at ? 'every day at ' + j.at : 'only when you press the button';
    var days = j.days && j.days.length ? j.days.map(function (d) { return DAYN[d]; }).join(', ') : '';
    var bits = [MODES[j.mode] || j.mode, j.cloud, when, days && 'only ' + days, j.quietFrom && j.quietTo ? 'not between ' + j.quietFrom + ' and ' + j.quietTo : '', j.encrypt ? 'locked (encrypted)' : '', j.prune ? 'removals go to trash' : '', j.enabled ? '' : 'paused'];
    return bits.filter(Boolean).map(esc).join(' · ');
  }
  function draw(jobs) {
    state.jobs = jobs; box._jobs = jobs;
    if (!jobs.length) { box.innerHTML = '<div class="bs-empty">No jobs yet. Press <b>New job</b>, choose a Cloud folder and what it should do.</div>'; drawStatus(); return; }
    var ok = state.access.ok;
    box.innerHTML = jobs.map(function (j) {
      var l = j.last, st = !j.enabled ? '<span class="pill">Paused</span>' : l ? (l.failed ? '<span class="pill">' + l.failed + ' failed</span>' : '<span class="pill ok">OK</span>') : '<span class="pill">Not linked yet</span>';
      var last = l ? 'Last run ' + esc(localTime(l.at)) + ' on ' + esc(l.host) + ': ' + l.up + ' up, ' + l.down + ' down' : '<span style="color:' + NOTE + '">* Not run yet. On the computer run <code>photozone-sync setup</code> to choose its folder.</span>';
      return '<div class="bs-job" data-job="' + esc(j.name) + '"><div class="bs-job-top"><div class="bs-name">' + esc(j.name) + ' ' + st + '</div>'
        + '<div class="bs-btns"><button type="button" class="btn btn-primary btn-sm" data-act="run"' + (j.enabled && ok ? '' : ' disabled') + '>' + (NOW[j.mode] || 'Run now') + '</button><button type="button" class="btn btn-sm" data-act="stop" hidden>Stop</button></div></div>'
        + '<div class="bs-info">' + infoLine(j) + '</div><div class="bs-last">' + last + '</div>'
        + '<div class="bs-live" hidden><div class="bs-ltop"><b class="bs-phase"></b><span class="bs-pct"></span></div><div class="bs-prog"><i></i></div><div class="bs-meta"></div><div class="bs-file"></div></div>'
        + '<div class="bs-acts"><button type="button" class="bs-link" data-act="edit"' + (ok ? '' : ' disabled') + '>Edit</button><button type="button" class="bs-link" data-act="toggle" data-on="' + (j.enabled ? 0 : 1) + '"' + (!j.enabled && !ok ? ' disabled' : '') + '>' + (j.enabled ? 'Pause' : 'Resume') + '</button><button type="button" class="bs-link bs-del" data-act="del">Delete</button></div></div>';
    }).join('');
    drawStatus(); drawLive();
  }

  /* ---- live progress */
  function isActive(L) { return L && L.phase !== 'done' && L.phase !== 'error'; }
  function drawLive() {
    Array.prototype.forEach.call(box.querySelectorAll('.bs-job'), function (el) {
      var name = el.dataset.job, L = state.live[name], live = el.querySelector('.bs-live'), run = el.querySelector('[data-act="run"]'), stop = el.querySelector('[data-act="stop"]');
      var j = (state.jobs || []).filter(function (x) { return x.name === name; })[0] || {};
      var act = isActive(L), recent = L && !act && L.age < 900;
      live.hidden = !(act || recent); stop.hidden = !act; stop.disabled = !!(L && L.stopping);
      run.disabled = act || !j.enabled || !state.access.ok; if (act) run.textContent = 'Running...'; else run.textContent = NOW[j.mode] || 'Run now';
      if (!(act || recent)) return;
      var ph = live.querySelector('.bs-phase'), pct = live.querySelector('.bs-pct'), bar = live.querySelector('.bs-prog'), meta = live.querySelector('.bs-meta'), file = live.querySelector('.bs-file');
      live.className = 'bs-live' + (L.phase === 'error' || (L.phase === 'done' && L.failed) ? ' bad' : L.phase === 'done' ? ' good' : '');
      var frac = L.bytesTotal > 0 ? L.bytesDone / L.bytesTotal : L.filesTotal > 0 ? L.filesDone / L.filesTotal : 0; frac = Math.max(0, Math.min(1, frac));
      var working = L.phase === 'uploading' || L.phase === 'downloading', stalled = act && L.phase !== 'queued' && L.age > 90;
      bar.className = 'bs-prog' + (working && !stalled ? '' : act ? ' ind' : ' full'); bar.firstChild.style.width = working ? Math.round(frac * 100) + '%' : act ? '' : '100%';
      var m = [];
      if (stalled) { ph.textContent = 'No news from your computer for ' + dur(L.age); meta.textContent = 'It may be asleep, offline or PhotoZone Sync was closed. The job carries on from where it stopped when the computer is back.'; pct.textContent = ''; file.textContent = ''; return; }
      if (L.phase === 'queued') {
        ph.textContent = L.stopping ? 'Cancelling...' : PH.queued; pct.textContent = '';
        meta.textContent = L.age > 120 && !state.online ? 'Your computer is not connected. Start PhotoZone Sync on it (photozone-sync watch, or photozone-sync service install to make it automatic) and this job begins by itself.' : 'It starts within about 15 seconds while PhotoZone Sync is running on your computer. If nothing happens, check the job is linked on that computer (photozone-sync setup).';
        file.textContent = ''; return;
      }
      ph.textContent = (L.stopping && act ? 'Stopping... ' : '') + (PH[L.phase] || L.phase);
      pct.textContent = working ? Math.round(frac * 100) + '%' : '';
      if (L.filesTotal) m.push(L.filesDone.toLocaleString() + ' of ' + L.filesTotal.toLocaleString() + ' files');
      if (L.bytesTotal) m.push(hb(L.bytesDone) + ' of ' + hb(L.bytesTotal));
      if (act && working && L.speed > 0) { m.push(hb(L.speed) + '/s'); if (L.bytesTotal > L.bytesDone) m.push('about ' + dur((L.bytesTotal - L.bytesDone) / L.speed) + ' left'); }
      if (L.skipped) m.push(L.skipped.toLocaleString() + ' unchanged');
      if (L.failed) m.push(L.failed + ' failed');
      if (!act && L.secs) m.push('took ' + dur(L.secs));
      meta.textContent = (m.join(' · ') || (act ? 'Working...' : '')) + (L.note ? (m.length ? ' · ' : '') + L.note : '');
      file.textContent = act && L.file ? L.file : '';
    });
  }
  var live = { on: false, timer: 0, was: false, until: 0 };
  function liveStart(forMs) { if (forMs) live.until = Date.now() + forMs; if (live.on) return; live.on = true; liveTick(); }
  function liveTick() {
    clearTimeout(live.timer); if (!live.on) return;
    if (document.hidden || !panelOn() || state.locked) { live.timer = setTimeout(liveTick, 4000); return; }
    post({ action: 'live' }, true).then(function (d) {
      var next = {}; (d.live || []).forEach(function (L) { next[L.job] = L; }); state.live = next; drawLive();
      var act = (d.live || []).some(isActive);
      if (live.was && !act) { refresh(); }
      live.was = act;
      if (!act && Date.now() > live.until) { live.on = false; return; }
      live.timer = setTimeout(liveTick, 2000);
    }).catch(function (e) { if (e && e.status === 423) { live.on = false; return; } live.timer = setTimeout(liveTick, e && e.status === 429 ? 20000 : 4000); });
  }

  /* ---- last 30 days */
  function report() {
    var el = $('syncReport'); if (!el) return;
    post({ action: 'report' }).then(function (d) {
      var byDay = {}, byJob = {}, now = new Date(), keys = [];
      for (var i = 29; i >= 0; i--) { var dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); keys.push(localDay(dd)); byDay[localDay(dd)] = { up: 0, down: 0, fails: 0, runs: 0 }; }
      (d.runs || []).forEach(function (r) {
        var k = localDay(new Date(r.at)), x = byDay[k], j = byJob[r.job] || (byJob[r.job] = { runs: 0, up: 0, down: 0, fails: 0 });
        if (x) { x.up += +r.bytes_up; x.down += +r.bytes_down; x.fails += +r.fail_n; x.runs++; }
        j.runs++; j.up += +r.bytes_up; j.down += +r.bytes_down; j.fails += +r.fail_n;
      });
      var days = keys.filter(function (k) { return byDay[k].runs; }), mx = 1; days.forEach(function (k) { mx = Math.max(mx, byDay[k].up + byDay[k].down); });
      var h = '<p>In your Cloud: ' + d.storage.files + ' files, ' + hb(d.storage.bytes) + '. Trash: ' + d.storage.trash_files + ' files, ' + hb(d.storage.trash_bytes) + '.</p>';
      if (!days.length) { el.innerHTML = h + '<p>No runs yet.</p>'; return; }
      h += '<div class="bs-chart" aria-label="Data moved per day">' + keys.map(function (k) { var x = byDay[k], t = x.up + x.down; return '<div title="' + esc(k) + ': ' + hb(x.up) + ' up, ' + hb(x.down) + ' down' + (x.fails ? ', ' + x.fails + ' failed' : '') + '" style="height:' + (x.runs ? Math.max(3, Math.round(t / mx * 70)) : 1) + 'px;background:' + (x.fails ? BAD : '#111') + (x.runs ? '' : ';opacity:.15') + '"></div>'; }).join('') + '</div>';
      h += '<table class="bs-table"><tr><th>Job</th><th>Runs</th><th>Up</th><th>Down</th><th>Failed</th></tr>' + Object.keys(byJob).map(function (n) { var j = byJob[n]; return '<tr><td>' + esc(n) + '</td><td>' + j.runs + '</td><td>' + hb(j.up) + '</td><td>' + hb(j.down) + '</td><td>' + j.fails + '</td></tr>'; }).join('') + '</table>';
      el.innerHTML = h;
    }).catch(function (e) { el.textContent = e.message; });
  }

  /* ---- recent runs: the newest 5 here, everything in a window that loads more on request */
  function runRow(r) {
    var f = +r.fail_n;
    return '<div class="bs-run"><div class="bs-name">' + esc(r.job || 'Backup') + ' <span class="pill' + (f ? '' : ' ok') + '">' + (f ? f + ' failed' : 'OK') + '</span></div><div class="bs-info">' + esc(localTime(r.at)) + ' · ' + esc(r.host) + ' · ' + r.up_n + ' up (' + hb(r.bytes_up) + '), ' + r.down_n + ' down (' + hb(r.bytes_down) + '), ' + r.skip_n + ' unchanged, ' + r.secs + ' s' + (r.note ? '<br><span style="color:' + NOTE + '">* ' + esc(r.note) + '</span>' : '') + '</div></div>';
  }
  function loadRuns() {
    var el = $('syncRuns'); if (!el) return;
    post({ action: 'runs', offset: 0, limit: 5 }, state.locked).then(function (d) {
      el.innerHTML = d.runs.length ? d.runs.map(runRow).join('') : '<div class="bs-empty">No runs yet.</div>';
      $('syncRunsMoreWrap').hidden = !d.more;
    }).catch(function (e) { el.innerHTML = '<div class="bs-empty" style="color:' + BAD + '">' + esc(e.message) + '</div>'; });
  }
  var sr = { off: 0, busy: false };
  function srLoad(reset) {
    if (sr.busy) return; sr.busy = true;
    if (reset) { sr.off = 0; $('srList').innerHTML = ''; }
    var btn = $('srMore'); btn.disabled = true; btn.textContent = 'Loading...';
    post({ action: 'runs', offset: sr.off, limit: 20, job: $('srJob').value }).then(function (d) {
      $('srList').insertAdjacentHTML('beforeend', d.runs.map(runRow).join('') || (sr.off ? '' : '<div class="bs-empty">No runs yet.</div>'));
      sr.off = d.next; $('srMoreWrap').hidden = !d.more;
    }).catch(function (e) { $('srList').insertAdjacentHTML('beforeend', '<div class="bs-empty" style="color:' + BAD + '">' + esc(e.message) + '</div>'); })
      .then(function () { sr.busy = false; btn.disabled = false; btn.textContent = 'Load more'; });
  }
  $('syncRunsMore').addEventListener('click', function () {
    var sel = $('srJob'); sel.innerHTML = '<option value="">All jobs</option>' + state.jobs.map(function (j) { return '<option value="' + esc(j.name) + '">' + esc(j.name) + '</option>'; }).join('');
    if (window.__pzsModal) window.__pzsModal.open('syncRunsModal'); srLoad(true);
  });
  $('srMore').addEventListener('click', function () { srLoad(false); });
  $('srJob').addEventListener('change', function () { srLoad(true); });

  /* ---- Cloud folder picker (with "make a folder") */
  var fp = { stack: [{ id: null, name: 'Cloud' }] };
  function cur() { return fp.stack[fp.stack.length - 1]; }
  function fpPath() { return fp.stack.slice(1).map(function (x) { return x.name; }).join('/'); }
  function fpDraw(list) {
    $('sfCrumb').textContent = fp.stack.map(function (x) { return x.name; }).join(' / ');
    $('sfUse').disabled = fp.stack.length < 2; $('sfUse').textContent = fp.stack.length < 2 ? 'Open a folder first' : 'Use ' + fpPath();
    var h = fp.stack.length > 1 ? '<div class="row row-btn"><div class="row-text"><div class="row-title">Back</div></div><div class="row-actions"><button type="button" class="btn btn-sm" data-sf="up">Up one level</button></div></div>' : '';
    h += list.length ? list.map(function (f, i) { return '<div class="row row-btn"><div class="row-text"><div class="row-title">' + esc(f.name) + '</div><div class="row-desc">' + (f.kids ? plural(f.kids, 'folder') + ' inside' : 'No folders inside') + '</div></div><div class="row-actions"><button type="button" class="btn btn-sm" data-sf="open" data-i="' + i + '">Open</button><button type="button" class="btn btn-sm btn-primary" data-sf="use" data-i="' + i + '">Use</button></div></div>'; }).join('') : '<div class="plist-empty">No folders here yet. Make one below.</div>';
    $('sfList').innerHTML = h; $('sfList')._f = list;
  }
  function fpLoad() { $('sfList').innerHTML = '<div class="plist-empty">Loading...</div>'; $('sfMsg').textContent = ''; post({ action: 'folders', parent: cur().id }).then(function (d) { fpDraw(d.folders || []); }).catch(function (e) { $('sfList').innerHTML = '<div class="plist-empty">' + esc(e.message) + '</div>'; }); }
  function fpPick(path) { $('sjCloud').value = path; if (window.__pzsModal) window.__pzsModal.close('syncFolderModal'); }
  $('sjPickCloud').addEventListener('click', function () { fp.stack = [{ id: null, name: 'Cloud' }]; if (window.__pzsModal) window.__pzsModal.open('syncFolderModal'); fpLoad(); });
  $('sfList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sf]'); if (!b) return; var a = b.dataset.sf, f = ($('sfList')._f || [])[Number(b.dataset.i)];
    if (a === 'up') { fp.stack.pop(); fpLoad(); } else if (a === 'open' && f) { fp.stack.push({ id: f.id, name: f.name }); fpLoad(); } else if (a === 'use' && f) { fpPick(fpPath() ? fpPath() + '/' + f.name : f.name); }
  });
  $('sfUse').addEventListener('click', function () { if (fp.stack.length > 1) fpPick(fpPath()); });
  $('sfMake').addEventListener('click', function () {
    var nm = $('sfNew').value.trim(), m = $('sfMsg'); if (!nm) { m.textContent = 'Type a name for the new folder.'; return; }
    this.disabled = true; var btn = this;
    post({ action: 'mkfolder', parent: cur().id, folder_name: nm }).then(function (d) { $('sfNew').value = ''; fp.stack.push({ id: d.id, name: d.name }); fpLoad(); }).catch(function (x) { m.style.color = BAD; m.textContent = x.message; }).then(function () { btn.disabled = false; });
  });

  /* ---- a folder on this computer: only counted in the browser, nothing leaves it */
  function scan(root) {
    var t0 = Date.now(), files = 0, bytes = 0, capped = false;
    function walk(dir) {
      return (async function () {
        for await (var ent of dir.values()) {
          if (files >= 20000 || Date.now() - t0 > 20000) { capped = true; return; }
          if (ent.kind === 'file') { try { var f = await ent.getFile(); files++; bytes += f.size; } catch (e) { /* unreadable */ } }
          else { await walk(ent); if (capped) return; }
        }
      })();
    }
    return walk(root).then(function () { return { files: files, bytes: bytes, capped: capped }; });
  }
  $('sjPickLocal').addEventListener('click', function () {
    var info = $('sjLocalInfo'), prev = info.textContent; info.style.color = '';
    if (!window.showDirectoryPicker) { info.style.color = NOTE; info.textContent = '* This browser cannot open folders. Use Chrome or Edge, or skip this: the tool opens a folder window when you link the job.'; return; }
    window.showDirectoryPicker({ mode: 'read' }).then(function (h) {
      info.textContent = 'Counting...';
      return scan(h).then(function (r) {
        var txt = '"' + h.name + '": ' + (r.capped ? 'at least ' : '') + r.files.toLocaleString() + ' files, ' + hb(r.bytes) + '.', warn = '';
        var free = state.quota ? state.quota.free : null;
        if (free != null && $('sjMode').value !== 'restore' && r.bytes > free) warn = ' * This is more than the free space in your Cloud (' + hb(free) + '). Get more storage first.';
        info.style.color = warn ? NOTE : ''; info.textContent = txt + warn;
        var slug = h.name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
        if (!$('sjName').value.trim() && !$('sjName').readOnly) $('sjName').value = slug;
        if (!$('sjCloud').value.trim()) $('sjCloud').value = 'Backups/' + h.name.replace(/[\\/]+/g, '-');
      });
    }).catch(function (e) { if (e && e.name === 'AbortError') { info.textContent = prev; return; } info.style.color = NOTE; info.textContent = '* ' + ((e && e.message) || 'Could not read the folder.'); });
  });

  /* ---- load and refresh */
  var started = false;
  function load() {
    return post({ action: 'list' }).then(function (d) {
      state.access = d.access || { ok: true }; state.quota = d.quota || null; state.online = !!d.online; state.poll = d.poll || 0;
      applyLock(); draw(d.jobs || []);
    }).catch(function (e) { if (e.status !== 423) box.innerHTML = '<div class="bs-empty" style="color:' + BAD + '">' + esc(e.message) + '</div>'; });
  }
  function refresh() { load().then(function () { if (!state.locked) { loadRuns(); report(); } }); }
  function start() {
    if (started) return; started = true; refresh(); liveStart();
    post({ action: 'digest' }, true).then(function (d) { var c = $('sjDigest'); if (c) c.checked = !!d.on; }).catch(function () { });
  }
  function pinMsg(t) { $('bsPinMsg').textContent = t || ''; }
  $('bsPinForm').addEventListener('submit', function (e) {
    e.preventDefault(); var pin = $('bsPin').value.trim(), b = $('bsUnlock');
    if (!/^\d{4,6}$/.test(pin)) { pinMsg('Enter your 4 or 6 digit PIN.'); return; }
    b.disabled = true; pinMsg('Checking...');
    fetch('/cloud/api/pin.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ csrf_token: CFG.csrf, action: 'verify', pin: pin }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && !j.error, j: j }; }); })
      .then(function (x) { if (!x.ok) { pinMsg(x.j.error || 'That PIN did not work.'); return; } $('bsPin').value = ''; pinMsg(''); setLocked(false); started = false; start(); })
      .catch(function () { pinMsg('Could not reach the server. Try again.'); }).then(function () { b.disabled = false; });
  });
  $('bsPasskey').addEventListener('click', function () {
    pinMsg('Opening the passkey check...');
    import('/cloud/tool-access.js').then(function (m) { return m.cloudFetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ csrf_token: CFG.csrf, action: 'pulse' }) }); })
      .then(function (r) { if (r.ok) { pinMsg(''); setLocked(false); started = false; start(); } else pinMsg('Still locked.'); })
      .catch(function (e) { pinMsg((e && e.message) || 'Passkey check failed.'); });
  });
  var dg = $('sjDigest'); if (dg) dg.addEventListener('change', function () { var on = dg.checked; post({ action: 'digest', on: on }).then(function () { toast(on ? 'The daily summary email is on.' : 'The daily summary email is off.', 'ok'); }).catch(function (x) { dg.checked = !on; toast(x.message, 'err'); }); });

  /* ---- the quick check (about every 8 seconds, slower when nothing changes) */
  var pz = { sig: null, tok: null }, unchanged = 0, timer = 0, busy = false;
  function panelOn() { return !document.hidden && panel.classList.contains('active'); }
  function gap() { return unchanged >= 12 ? 40000 : unchanged >= 5 ? 20000 : 8000; }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(tick, ms == null ? gap() : ms); }
  function tick() {
    if (!panelOn() || busy || state.locked) { schedule(state.locked ? 20000 : null); return; }
    if (!started) { start(); schedule(); return; }
    busy = true;
    post({ action: 'pulse' }, true).then(function (d) {
      var ch = false;
      if (pz.sig !== null && d.sig !== pz.sig) { ch = true; refresh(); }
      pz.sig = d.sig; state.online = !!d.online; state.poll = d.poll || 0; drawStatus();
      if (d.active > 0) liveStart();
      unchanged = ch ? 0 : unchanged + 1;
    }).catch(function (e) { if (e && e.status === 423) return; unchanged = e && e.status === 429 ? 30 : unchanged + 1; }).then(function () { busy = false; schedule(); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { unchanged = 0; schedule(200); if (started) liveStart(); } });
  Array.prototype.forEach.call(document.querySelectorAll('.settings-nav-item'), function (b) { b.addEventListener('click', function () { unchanged = 0; schedule(400); }); });
  schedule(300);

  /* ---- setup box: operating system tabs and copy buttons */
  panel.addEventListener('click', function (e) {
    var tab = e.target.closest('.bs-tab');
    if (tab) { Array.prototype.forEach.call(panel.querySelectorAll('.bs-tab'), function (t) { t.classList.toggle('on', t === tab); }); Array.prototype.forEach.call(panel.querySelectorAll('.bs-cmd'), function (c) { c.hidden = c.dataset.for !== tab.dataset.os; }); return; }
    var cp = e.target.closest('[data-copy]');
    if (cp) { var txt = cp.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1600); }, function () { toast('Select the line and copy it by hand.', 'err'); }); }
  });

  /* ---- the form */
  function syncAt() { $('sjAt').hidden = $('sjEvery').value !== 'daily'; }
  $('sjEvery').addEventListener('change', syncAt);
  function openForm(on) { form.hidden = !on; if (on) form.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function resetForm() { form.reset(); $('sjName').readOnly = false; $('sjFormTitle').textContent = 'New job'; $('sjLocalInfo').textContent = 'Optional. Counted in your browser. Nothing is uploaded.'; $('sjLocalInfo').style.color = ''; $('sjMore').open = false; syncAt(); openForm(false); }
  $('bsNew').addEventListener('click', function () { if (!form.hidden && !$('sjName').readOnly) { openForm(false); return; } form.reset(); $('sjName').readOnly = false; $('sjFormTitle').textContent = 'New job'; syncAt(); msg(''); openForm(true); $('sjName').focus(); });
  $('sjReset').addEventListener('click', function () { resetForm(); msg(''); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var row = b.closest('[data-job]'), name = row.dataset.job, act = b.dataset.act;
    if (act === 'edit') {
      var j = (box._jobs || []).filter(function (x) { return x.name === name; })[0]; if (!j) return;
      $('sjName').value = j.name; $('sjName').readOnly = true; $('sjCloud').value = j.cloud; $('sjMode').value = j.mode;
      $('sjEvery').value = j.every ? String(j.every) : j.at ? 'daily' : 'manual'; $('sjAt').value = j.at || '02:00'; syncAt();
      $('sjExcl').value = (j.exclude || []).join(','); $('sjIncl').value = (j.include || []).join(','); $('sjMax').value = j.maxMb || ''; $('sjLim').value = j.limitMbps || ''; $('sjMaxFiles').value = j.maxFiles || '';
      $('sjThreads').value = String(j.threads || 2); $('sjSettle').value = String(j.settleMin == null ? 2 : j.settleMin); $('sjGuard').value = String(j.guardPct == null ? 25 : j.guardPct);
      $('sjQf').value = j.quietFrom || ''; $('sjQt').value = j.quietTo || '';
      Array.prototype.forEach.call(document.querySelectorAll('.sjDay'), function (c) { c.checked = (j.days || []).indexOf(Number(c.value)) > -1; });
      $('sjPrune').checked = !!j.prune; $('sjHidden').checked = !!j.skipHidden; $('sjNotify').checked = j.notifyFail !== false; $('sjEnc').checked = !!j.encrypt;
      $('sjFormTitle').textContent = 'Edit: ' + j.name; msg(''); openForm(true); return;
    }
    if (act === 'del' && !window.confirm('Delete the job "' + name + '"? Files already backed up stay in your Cloud.')) return;
    b.disabled = true;
    if (act === 'run') {
      post({ action: 'run_now', name: name }).then(function () {
        state.live[name] = { job: name, phase: 'queued', file: '', filesTotal: 0, filesDone: 0, bytesTotal: 0, bytesDone: 0, skipped: 0, failed: 0, speed: 0, note: '', stopping: false, secs: 0, age: 0 };
        drawLive(); liveStart(180000);
      }).catch(function (x) { toast(x.message, 'err'); drawLive(); });
      return;
    }
    if (act === 'stop') {
      post({ action: 'stop', name: name }).then(function () { if (state.live[name]) state.live[name].stopping = true; drawLive(); liveStart(20000); toast('Stopping. What was already copied is kept.', 'ok'); }).catch(function (x) { toast(x.message, 'err'); b.disabled = false; });
      return;
    }
    var body = act === 'toggle' ? { action: 'toggle', name: name, on: b.dataset.on === '1' } : { action: 'delete', name: name };
    post(body).then(function () { return load(); }).catch(function (x) { toast(x.message, 'err'); b.disabled = false; });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var btn = $('sjSave'), editing = $('sjName').readOnly; btn.disabled = true; msg('Saving...');
    var days = Array.prototype.filter.call(document.querySelectorAll('.sjDay'), function (c) { return c.checked; }).map(function (c) { return Number(c.value); });
    var ev = $('sjEvery').value, every = /^\d+$/.test(ev) ? Number(ev) : 0, at = ev === 'daily' ? $('sjAt').value : '';
    if (ev === 'daily' && !at) { msg('Choose the time of day.', true); btn.disabled = false; return; }
    post({ action: 'save', name: $('sjName').value, cloud: $('sjCloud').value, mode: $('sjMode').value, at: at, every: every, exclude: $('sjExcl').value, include: $('sjIncl').value,
      max_mb: Number($('sjMax').value) || 0, limit_mbps: Number($('sjLim').value) || 0, max_files: Number($('sjMaxFiles').value) || 0, threads: Number($('sjThreads').value) || 2, settle_min: Number($('sjSettle').value), guard_pct: Number($('sjGuard').value),
      quiet_from: $('sjQf').value, quiet_to: $('sjQt').value, days: days, prune: $('sjPrune').checked, skip_hidden: $('sjHidden').checked, notify_fail: $('sjNotify').checked, encrypt: $('sjEnc').checked })
      .then(function () { var nm = $('sjName').value.trim().toLowerCase(); resetForm(); msg(''); toast(editing ? 'Saved. The computer picks up the change within seconds.' : 'Saved. Now, on the computer, run: photozone-sync setup (it asks for the folder of "' + nm + '").', 'ok'); return load(); })
      .catch(function (x) { msg(x.message, true); }).then(function () { btn.disabled = !state.access.ok; });
  });
  syncAt();
})();
