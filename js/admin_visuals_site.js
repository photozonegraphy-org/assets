/* admin_visuals_site: write the alt and visual texts of pictures outside the main gallery. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var pick = $('vsSrc');
  if (pick) pick.addEventListener('change', function () { location.href = 'admin_visuals_site?src=' + encodeURIComponent(pick.value); });
  var item = $('vsItem');
  if (!item) return;
  var src = item.getAttribute('data-src'), id = item.getAttribute('data-id'), csrf = item.getAttribute('data-csrf');
  var timer;
  function toast(msg, type) { var t = $('toast'); t.textContent = msg; t.className = 'toast show ' + (type || 'success'); clearTimeout(timer); timer = setTimeout(function () { t.className = 'toast'; }, 3000); }
  function status(msg, type) { var s = $('vsStatus'); s.style.display = msg ? 'flex' : 'none'; s.className = 'visuals-status' + (type ? ' ' + type : ''); s.textContent = msg || ''; }
  function send(action, extra) {
    var fd = new FormData();
    fd.append('action', action); fd.append('src', src); fd.append('id', id); fd.append('csrf_token', csrf);
    Object.keys(extra || {}).forEach(function (k) { fd.append(k, extra[k]); });
    return fetch('admin_visuals_site', { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) {
      return r.text().then(function (t) {
        try { return JSON.parse(t); } catch (e) {
          var said = t.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
          return { ok: 0, error: 'Server error ' + r.status + (said ? ': ' + said : '. Look at the PHP error log.') };
        }
      });
    });
  }
  function busy(on) { ['vsGenerate', 'vsSave', 'vsSkip'].forEach(function (b) { if ($(b)) $(b).disabled = on; }); }
  $('vsGenerate').addEventListener('click', function () {
    busy(true); $('vsGenLabel').textContent = 'Generating…'; status('Reading the picture…');
    send('generate').then(function (d) {
      if (!d.ok) { status(d.error || 'Could not generate.', 'error'); return; }
      $('vsAlt').value = d.alt_text || ''; $('vsVisuals').value = d.visuals || ''; $('vsSummary').value = d.summary || ''; $('vsSubjects').value = d.subjects || '';
      $('vsMood').value = d.mood || ''; $('vsTime').value = d.time_of_day || ''; $('vsComp').value = d.composition || ''; $('vsColors').value = d.colors || '';
      status('Generated. Sent to AI: ' + d.sent + '. Read it and edit before saving.', 'success');
    }).catch(function () { status('Could not reach the generator. Try again.', 'error'); })
      .then(function () { busy(false); $('vsGenLabel').textContent = 'Generate with GenSoki Expendro'; });
  });
  function done(d, msg) {
    if (!d.ok) { toast(d.error || 'Could not save.', 'error'); status(d.error || 'Could not save.', 'error'); busy(false); return; }
    toast(d.warn || msg, d.warn ? 'info' : 'success');
    setTimeout(function () { location.href = item.getAttribute('data-edit') ? 'admin_visuals_history' : 'admin_visuals_site?src=' + encodeURIComponent(src); }, d.warn ? 2500 : 600);
  }
  function fail() { toast('Could not reach the server.', 'error'); busy(false); }
  $('vsSave').addEventListener('click', function () {
    busy(true);
    send('save', { alt_text: $('vsAlt').value, visuals: $('vsVisuals').value, summary: $('vsSummary').value, subjects: $('vsSubjects').value, mood: $('vsMood').value, time_of_day: $('vsTime').value, composition: $('vsComp').value, colors: $('vsColors').value }).then(function (d) { done(d, 'Saved'); }, fail);
  });
  if ($('vsSkip')) $('vsSkip').addEventListener('click', function () {
    if (!confirm('Skip this picture? It leaves the queue.')) return;
    busy(true);
    send('skip').then(function (d) { done(d, 'Skipped'); }, fail);
  });
})();
