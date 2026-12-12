/* admin_originals_wm.js - the "Watermarked photos" tab of the Original images page: the gallery's own (watermarked) files to search, download and share. */
(function () {
  'use strict';
  var root = document.getElementById('orRoot'); if (!root) return;
  var EP = 'admin_originals';
  var $ = function (id) { return document.getElementById(id); };
  var sec = $('orWm'); if (!sec) return;
  var known = {}, state = { page: 1, pages: 1, items: {}, sel: {}, loaded: false, loading: false, userId: '' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { n = +n || 0; if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB'; if (n >= 1024) return Math.round(n / 1024) + ' KB'; return n + ' B'; }
  function qs(o) { return Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function selIds() { return Object.keys(state.sel).filter(function (k) { return state.sel[k]; }); }
  function syncBar() { var n = selIds().length; $('wmZip').disabled = n === 0; $('wmZip').textContent = n ? 'Download ' + n + ' selected as zip' : 'Download selected as zip'; }
  function dlUrl(id) { return EP + '?' + qs({ ajax: 1, a: 'wm_dl', id: id }); }
  function card(it) {
    var who = it.username ? '<a data-user="' + it.user_id + '" title="Show only this photographer">@' + esc(it.username) + '</a>' + (it.full_name ? ' · ' + esc(it.full_name) : '') : '<em>Account deleted</em>';
    return '<article class="or-card' + (state.sel[it.id] ? ' sel' : '') + '" data-id="' + it.id + '">'
      + '<input type="checkbox" class="or-pick" aria-label="Select"' + (state.sel[it.id] ? ' checked' : '') + '>'
      + '<a class="or-pic" href="' + esc(it.file) + '" target="_blank" rel="noopener" aria-label="Open the watermarked picture"><img loading="lazy" decoding="async" alt="" src="' + esc(it.thumb) + '"><span class="or-tag">' + esc(it.status) + '</span></a>'
      + '<div class="or-body"><h3>' + esc(it.title || 'Untitled') + '</h3><span>' + who + '</span>'
      + '<span>' + (it.uid ? 'Photo ID ' + esc(it.uid) : 'Row ' + it.id) + '</span>'
      + '<span>' + esc(fmt(it.size)) + (it.w ? ' · ' + it.w + '×' + it.h : '') + '</span>'
      + '<div class="or-acts"><a class="or-a" href="' + esc(dlUrl(it.id)) + '">Download</a><button type="button" data-act="copy">Copy link</button></div>'
      + '</div></article>';
  }
  function pager() {
    var h = state.pages > 1 ? '<button type="button" class="or-pg" data-go="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Back</button><span class="on">Page ' + state.page + ' of ' + state.pages + '</span><button type="button" class="or-pg" data-go="' + (state.page + 1) + '"' + (state.page >= state.pages ? ' disabled' : '') + '>Next</button>' : '';
    $('wmPager').innerHTML = h; $('wmPagerTop').innerHTML = h;
  }
  function load(reset) {
    if (state.loading) return; if (reset) state.page = 1;
    state.loading = true; $('wmGrid').innerHTML = '<p class="or-empty">Loading…</p>';
    fetch(EP + '?' + qs({ ajax: 1, a: 'wm_list', page: state.page, q: $('wmQ').value.trim(), status: $('wmStatus').value, sort: $('wmSort').value, user_id: state.userId }), { credentials: 'same-origin' })
      .then(function (r) { return r.json(); }).then(function (d) {
        state.loading = false;
        if (!d.ok) { $('wmGrid').innerHTML = '<p class="or-empty">' + esc(d.error || 'Could not load.') + '</p>'; return; }
        state.items = {}; state.pages = d.pages; state.page = d.page; var h = '';
        d.items.forEach(function (it) { state.items[it.id] = it; known[it.id] = it; h += card(it); });
        $('wmGrid').innerHTML = h || '<p class="or-empty">No pictures match.</p>';
        $('wmCount').textContent = d.total.toLocaleString() + ' picture' + (d.total === 1 ? '' : 's') + (state.userId ? ' from one photographer' : '');
        $('wmAllPage').checked = false; pager(); syncBar();
      }).catch(function () { state.loading = false; $('wmGrid').innerHTML = '<p class="or-empty">Could not load. Check your connection and try again.</p>'; });
  }
  /* tab switching: the page's own handler hides its three sections; this one shows or hides this tab */
  document.querySelectorAll('.or-tab').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('data-tab') === 'wm'; sec.hidden = !on;
      if (on) { $('orStored').hidden = true; $('orProfiles').hidden = true; $('orSettings').hidden = true; if (!state.loaded) { state.loaded = true; load(true); } $('wmQ').focus(); }
    });
  });
  var t0; $('wmQ').addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(function () { state.userId = ''; load(true); }, 300); });
  ['wmStatus', 'wmSort'].forEach(function (id) { $(id).addEventListener('change', function () { load(true); }); });
  function pg(e) { var b = e.target.closest('[data-go]'); if (!b || b.disabled) return; state.page = +b.getAttribute('data-go'); load(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  $('wmPager').addEventListener('click', pg); $('wmPagerTop').addEventListener('click', pg);
  $('wmAllPage').addEventListener('change', function () {
    var on = this.checked;
    sec.querySelectorAll('.or-card').forEach(function (c) { state.sel[c.getAttribute('data-id')] = on; c.classList.toggle('sel', on); c.querySelector('.or-pick').checked = on; });
    syncBar();
  });
  $('wmGrid').addEventListener('change', function (e) {
    if (!e.target.classList.contains('or-pick')) return;
    var c = e.target.closest('.or-card'), id = c.getAttribute('data-id'); state.sel[id] = e.target.checked; c.classList.toggle('sel', e.target.checked); syncBar();
  });
  $('wmGrid').addEventListener('click', function (e) {
    var u = e.target.closest('[data-user]'); if (u) { state.userId = u.getAttribute('data-user'); load(true); return; }
    var b = e.target.closest('[data-act="copy"]'); if (!b) return;
    var it = state.items[b.closest('.or-card').getAttribute('data-id')]; if (!it) return;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(it.file).then(done); else { window.prompt('Copy this link', it.file); }
  });
  /* zip: the same browser tool Cloud and Transfer use. The pictures come through this site (same origin), so no outside access is needed.
     If the tool cannot load, the server builds the zip instead (needs ZipArchive). */
  var ZIP_URL = 'https://cdn.photozonegraphy.com/js/cloud/zip-download.js', zipP;
  function loadZip() {
    if (window.PZCDownload) return Promise.resolve(window.PZCDownload);
    return zipP || (zipP = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = ZIP_URL;
      s.onload = function () { window.PZCDownload ? res(window.PZCDownload) : rej(new Error('x')); };
      s.onerror = function () { zipP = null; rej(new Error('x')); };
      document.head.appendChild(s);
    }));
  }
  function say(t) { var p = $('wmProg'); p.hidden = !t; p.textContent = t || ''; }
  $('wmZip').addEventListener('click', function () {
    var ids = selIds(); if (!ids.length) return;
    var btn = this; btn.disabled = true;
    loadZip().then(function (Z) {
      var items = ids.map(function (id) { var it = known[id]; return { name: it.name, url: dlUrl(id), size: it.size }; });
      return Z.downloadZip(function () { return Promise.resolve(items); }, 'watermarked-photos.zip', {
        onProgress: function (done, total) { say('Zip ' + (total ? Math.round(done / total * 100) : 0) + '% · ' + fmt(done) + ' of ' + fmt(total)); }
      }).then(function () { say('Zip finished.'); setTimeout(function () { say(''); }, 4000); });
    }).catch(function (e) {
      if (e && e.aborted) { say(''); return; }
      if (ids.length > 60) { say('The zip tool did not load. Select 60 pictures or fewer to use the server zip.'); return; }
      var a = document.createElement('a'); a.href = EP + '?' + qs({ ajax: 1, a: 'wm_zip', ids: ids.join(',') }); document.body.appendChild(a); a.click(); a.remove(); say('');
    }).then(function () { syncBar(); });
  });
})();
