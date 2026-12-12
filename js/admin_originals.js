/* admin_originals.js - the Original images admin page (admin_originals.php). No inline script: settings come from data attributes. */
(function () {
  'use strict';
  var root = document.getElementById('orRoot');
  if (!root) return;
  var CSRF = root.getAttribute('data-csrf'), EP = 'admin_originals';
  var $ = function (id) { return document.getElementById(id); };
  var state = { page: 1, loading: false, more: false, items: {}, sel: {}, skew: 0, days: parseInt(root.getAttribute('data-days'), 10) || 120, count: 0 };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtBytes(n) { n = +n || 0; if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB'; if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB'; return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function nowSec() { return Math.floor(Date.now() / 1000) + state.skew; }
  function leftText(sec) {
    if (sec <= 0) return 'Due now, removed at the next clean-up';
    var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return d + 'd ' + String(h).padStart(2, '0') + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's left';
  }
  function leftClass(sec) { return sec <= 3 * 86400 ? 'crit' : (sec <= 14 * 86400 ? 'warn' : ''); }
  function when(ts) { return new Date(ts * 1000).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function qs(o) { return Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function get(params) {
    return fetch(EP + '?' + qs(Object.assign({ ajax: 1 }, params)), { credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  function post(params) {
    var fd = new FormData(); fd.append('ajax', '1'); fd.append('csrf', CSRF);
    Object.keys(params).forEach(function (k) { fd.append(k, params[k]); });
    return fetch(EP, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  function filters() { return { q: $('orQ').value.trim(), by: $('orBy').value, status: $('orStatus').value, sort: $('orSort').value, user_id: state.userId || '' }; }

  /* ------------------------------------------------------------ tabs */
  document.querySelectorAll('.or-tab').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.or-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      var t = b.getAttribute('data-tab');
      $('orStored').hidden = t !== 'stored'; $('orProfiles').hidden = t !== 'profiles'; $('orSettings').hidden = t !== 'settings';
      if (t === 'profiles') $('orPQ').focus();
    });
  });

  /* ------------------------------------------------------------ list */
  function cardHtml(it) {
    var who = it.username ? '<a data-user="' + it.user_id + '" title="Show only this photographer">@' + esc(it.username) + '</a>' + (it.full_name ? ' · ' + esc(it.full_name) : '') : '<em>Account deleted</em>';
    var status = it.removed ? 'Removed from gallery' : (it.gallery_status === 'approved' ? 'In gallery' : 'In gallery (' + esc(it.gallery_status) + ')');
    var left = it.expires - nowSec();
    var facts = fmtBytes(it.size) + (it.w ? ' · ' + it.w + '×' + it.h : '');
    var extra = (it.optimized ? '<span>Optimized to fit 50 MB' + (it.source_size ? ' (was ' + fmtBytes(it.source_size) + ')' : '') + '</span>' : '') + (it.source === 'pulled' ? '<span>Copy of the optimized file, not the untouched original</span>' : '');
    return '<article class="or-card' + (state.sel[it.id] ? ' sel' : '') + '" data-id="' + it.id + '">'
      + '<input type="checkbox" class="or-pick" aria-label="Select"' + (state.sel[it.id] ? ' checked' : '') + '>'
      + '<button type="button" class="or-pic" data-act="view" aria-label="Open the original">' + (it.thumb ? '<img loading="lazy" decoding="async" alt="" src="' + esc(it.thumb) + '">' : 'No thumbnail') + '<span class="or-tag">' + esc(it.ext) + '</span></button>'
      + '<div class="or-body"><h3>' + esc(it.title || 'Untitled') + '</h3>'
      + '<span>' + who + '</span>'
      + '<span>' + (it.photo_uid ? 'Photo ID ' + esc(it.photo_uid) : (it.image_id ? 'Row ' + it.image_id : '')) + ' · ' + esc(status) + '</span>'
      + '<span>' + esc(facts) + '</span>' + extra
      + '<span>Uploaded ' + esc(when(it.created)) + '</span>'
      + '<span class="or-left ' + leftClass(left) + '" data-e="' + it.expires + '" title="Deleted from storage on ' + esc(when(it.expires)) + '">' + esc(leftText(left)) + '</span>'
      + (it.kept ? '<span>Kept longer by an admin</span>' : '')
      + (it.note ? '<span>Note: ' + esc(it.note) + '</span>' : '')
      + '<div class="or-acts"><button type="button" data-act="view">View</button><button type="button" data-act="dl">Download</button><button type="button" data-act="keep">Keep +30 d</button><button type="button" data-act="note">Note</button><button type="button" class="d" data-act="del">Delete</button></div>'
      + '</div></article>';
  }
  function statsHtml(all, days) {
    return '<span>Stored originals: <b>' + all.n + '</b></span><span>Space: <b>' + fmtBytes(all.bytes) + '</b></span><span>About <b>$' + (all.cost).toFixed(2) + '</b> a month in R2</span>'
      + '<span>Deleted within 7 days: <b>' + all.soon + '</b></span><span>Kept for <b>' + days + '</b> days</span>';
  }
  function load(reset) {
    if (state.loading) return;
    if (reset) state.page = 1;
    state.items = {}; state.order = []; $('orGrid').innerHTML = '';
    state.loading = true;
    get(Object.assign({ a: 'list', page: state.page }, filters())).then(function (d) {
      state.loading = false;
      if (!d.ok) { $('orGrid').innerHTML = '<p class="or-empty">' + esc(d.error || 'Could not load.') + '</p>'; return; }
      state.skew = d.now - Math.floor(Date.now() / 1000); state.days = d.days; state.more = d.more; state.count = d.count;
      $('orStats').innerHTML = statsHtml(d.all, d.days);
      $('orCount').textContent = d.count + ' result' + (d.count === 1 ? '' : 's') + ' · ' + fmtBytes(d.bytes) + (state.userId ? ' · one photographer (type in the search box to show everyone)' : '');
      var html = '';
      d.items.forEach(function (it) { state.items[it.id] = it; state.order.push(it.id); html += cardHtml(it); });
      if (reset && !d.items.length) html = '<p class="or-empty">Nothing here yet. Originals appear after the next photo upload, or copy older photos in "Find in profiles".</p>';
      $('orGrid').insertAdjacentHTML('beforeend', html);
      state.pages = Math.max(1, Math.ceil(d.count / 12));
      drawPager();
      syncBar();
    }).catch(function () { state.loading = false; $('orGrid').innerHTML = '<p class="or-empty">Could not load. Check your connection and try again.</p>'; });
  }
  function drawPager() {
    var h = '';
    if (state.pages > 1) h = '<button type="button" class="or-pg" data-go="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Back</button><span class="on">Page ' + state.page + ' of ' + state.pages + '</span><button type="button" class="or-pg" data-go="' + (state.page + 1) + '"' + (state.page >= state.pages ? ' disabled' : '') + '>Next</button>';
    $('orPager').innerHTML = h; $('orPagerTop').innerHTML = h;
  }
  function pgClick(e) { var b = e.target.closest('[data-go]'); if (!b || b.disabled) return; state.page = +b.getAttribute('data-go'); load(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  $('orPager').addEventListener('click', pgClick); $('orPagerTop').addEventListener('click', pgClick);
  var t0 = null;
  $('orQ').addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(function () { state.userId = ''; load(true); }, 300); });
  ['orBy', 'orStatus', 'orSort'].forEach(function (id) { $(id).addEventListener('change', function () { load(true); }); });

  /* live countdown */
  setInterval(function () {
    var n = nowSec();
    document.querySelectorAll('.or-left[data-e]').forEach(function (el) {
      var s = parseInt(el.getAttribute('data-e'), 10) - n;
      el.textContent = leftText(s); el.className = 'or-left ' + leftClass(s);
    });
  }, 1000);

  /* ------------------------------------------------------------ selection and actions */
  function selIds() { return Object.keys(state.sel).filter(function (k) { return state.sel[k]; }); }
  function syncBar() {
    var n = selIds().length;
    $('orZipSel').disabled = !n; $('orDelSel').disabled = !n;
    $('orZipSel').textContent = n ? 'Download ' + n + ' selected as zip' : 'Download selected as zip';
    $('orDelSel').textContent = n ? 'Delete ' + n + ' selected now' : 'Delete selected now';
  }
  $('orAllPage').addEventListener('change', function () {
    var on = this.checked;
    document.querySelectorAll('#orGrid .or-card').forEach(function (c) { state.sel[c.getAttribute('data-id')] = on; c.classList.toggle('sel', on); c.querySelector('.or-pick').checked = on; });
    syncBar();
  });
  function cardOf(el) { var c = el.closest('.or-card'); return c ? state.items[c.getAttribute('data-id')] : null; }
  function dlLink(url) { var a = document.createElement('a'); a.href = url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
  function refreshCard(id) {
    var it = state.items[id], c = document.querySelector('.or-card[data-id="' + id + '"]');
    if (it && c) c.outerHTML = cardHtml(it);
  }

  $('orGrid').addEventListener('change', function (e) {
    if (!e.target.classList.contains('or-pick')) return;
    var c = e.target.closest('.or-card'), id = c.getAttribute('data-id');
    state.sel[id] = e.target.checked; c.classList.toggle('sel', e.target.checked); syncBar();
  });
  $('orGrid').addEventListener('click', function (e) {
    var u = e.target.closest('a[data-user]');
    if (u) { state.userId = u.getAttribute('data-user'); $('orQ').value = ''; load(true); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var it = cardOf(b); if (!it) return;
    var act = b.getAttribute('data-act');
    if (act === 'view') openModal(it);
    else if (act === 'dl') get({ a: 'sign', id: it.id, dl: 1 }).then(function (d) { if (d.ok) dlLink(d.download); else alert(d.error); });
    else if (act === 'keep') post({ a: 'keep', id: it.id, days: 30 }).then(function (d) { if (d.ok) { it.expires = d.expires; it.kept = d.kept; refreshCard(it.id); } else alert(d.error); });
    else if (act === 'note') {
      var n = prompt('Note for this original (max 500 characters):', it.note || '');
      if (n !== null) post({ a: 'note', id: it.id, note: n }).then(function (d) { if (d.ok) { it.note = n.trim(); refreshCard(it.id); } else alert(d.error); });
    } else if (act === 'del') {
      if (!confirm('Delete this original from storage now? The gallery photo is not affected. This cannot be undone.')) return;
      post({ a: 'delete', ids: it.id }).then(function (d) { if (d.ok && d.deleted) { delete state.items[it.id]; delete state.sel[it.id]; var c = document.querySelector('.or-card[data-id="' + it.id + '"]'); if (c) c.remove(); syncBar(); load(true); } else alert(d.error || 'Could not delete it. Try again.'); });
    }
  });
  $('orDelSel').addEventListener('click', function () {
    var ids = selIds(); if (!ids.length) return;
    if (!confirm('Delete ' + ids.length + ' original(s) from storage now? The gallery photos are not affected. This cannot be undone.')) return;
    var chunks = [], i; for (i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
    var failed = 0;
    chunks.reduce(function (p, ch) { return p.then(function () { return post({ a: 'delete', ids: ch.join(',') }).then(function (d) { failed += d.failed || 0; }); }); }, Promise.resolve())
      .then(function () { state.sel = {}; $('orAllPage').checked = false; load(true); if (failed) alert(failed + ' could not be deleted. They stay in the list; try again.'); });
  });

  /* ------------------------------------------------------------ full view */
  function openModal(it) {
    state.cur = it.id; var ix = (state.order || []).indexOf(it.id);
    $('orPrev').disabled = ix <= 0; $('orNext').disabled = ix < 0 || ix >= state.order.length - 1;
    $('orModal').hidden = false;
    $('orModalPic').textContent = 'Loading the original…';
    $('orModalInfo').innerHTML = '<span>' + esc(it.title || 'Untitled') + '</span><span>@' + esc(it.username || '') + '</span><span>' + fmtBytes(it.size) + (it.w ? ' · ' + it.w + '×' + it.h : '') + ' · ' + esc(it.ext) + '</span><span class="or-left" data-e="' + it.expires + '"></span>';
    get({ a: 'sign', id: it.id }).then(function (d) {
      if (!d.ok) { $('orModalPic').textContent = d.error || 'Could not open it.'; return; }
      var img = new Image();
      img.alt = it.title || '';
      img.onload = function () { $('orModalPic').textContent = ''; $('orModalPic').appendChild(img); };
      img.onerror = function () { $('orModalPic').textContent = 'This browser cannot show the ' + it.ext.toUpperCase() + ' format. Download it to open it on your computer.'; };
      img.src = d.view;
      $('orModalInfo').insertAdjacentHTML('beforeend', '<a href="' + esc(d.view) + '" target="_blank" rel="noopener">Open in a new tab</a><button type="button" id="orModalDl">Download</button>');
      $('orModalDl').addEventListener('click', function () { get({ a: 'sign', id: it.id, dl: 1 }).then(function (x) { if (x.ok) dlLink(x.download); }); });
    });
  }
  function stepModal(d) { var ix = (state.order || []).indexOf(state.cur), n = state.items[(state.order || [])[ix + d]]; if (n) openModal(n); }
  $('orPrev').addEventListener('click', function () { stepModal(-1); }); $('orNext').addEventListener('click', function () { stepModal(1); });
  function closeModal() { $('orModal').hidden = true; $('orModalPic').textContent = ''; }
  $('orClose').addEventListener('click', closeModal);
  $('orModal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  document.addEventListener('keydown', function (e) { if ($('orModal').hidden) return; if (e.key === 'Escape') closeModal(); else if (e.key === 'ArrowLeft') stepModal(-1); else if (e.key === 'ArrowRight') stepModal(1); });

  /* ------------------------------------------------------------ zip (built in the browser: nothing heavy runs on the host) */
  var CRC = (function () { var t = new Uint32Array(256), n, k, c; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF, i; for (i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  function dos(ts) { var d = new Date((ts || Date.now() / 1000) * 1000); return { t: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), d: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  function ZipWriter() { this.chunks = []; this.central = []; this.offset = 0; }
  ZipWriter.prototype.add = function (path, data, ts) {
    var name = enc.encode(path), crc = crc32(data), x = dos(ts);
    var h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, x.t, true); h.setUint16(12, x.d, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    this.chunks.push(h.buffer, name, data);
    var c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, x.t, true); c.setUint16(14, x.d, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, this.offset, true);
    this.central.push(c.buffer, name);
    this.offset += 30 + name.length + data.length;
  };
  ZipWriter.prototype.finish = function () {
    var size = 0, i, n = this.central.length / 2;
    for (i = 0; i < this.central.length; i++) size += this.central[i].byteLength !== undefined ? this.central[i].byteLength : this.central[i].length;
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, this.offset, true);
    return new Blob(this.chunks.concat(this.central, [e.buffer]), { type: 'application/zip' });
  };
  function fetchFile(url) {
    function once(k) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); })
        .catch(function (err) { if (k < 2) return new Promise(function (res) { setTimeout(res, 800); }).then(function () { return once(k + 1); }); throw err; });
    }
    return once(0);
  }
  function prog(t) { var p = $('orProg'); p.hidden = !t; p.textContent = t || ''; }
  var PART_BYTES = 700 * 1048576, busy = false;
  function runZip(params) {
    if (busy) return; busy = true; prog('Preparing the list…');
    post(Object.assign({ a: 'zip' }, params)).then(function (d) {
      if (!d.ok) throw new Error(d.error || 'Could not prepare the zip.');
      var parts = [], cur = [], sum = 0;
      d.items.forEach(function (it) { if (sum + it.size > PART_BYTES && cur.length) { parts.push(cur); cur = []; sum = 0; } cur.push(it); sum += it.size; });
      if (cur.length) parts.push(cur);
      var total = d.items.length, doneN = 0, stamp = new Date().toISOString().slice(0, 10);
      return parts.reduce(function (p, items, pi) {
        return p.then(function () {
          var z = new ZipWriter();
          z.add('README.txt', enc.encode(d.readme), 0); z.add('details.csv', enc.encode(d.csv), 0);
          return items.reduce(function (q, it) {
            return q.then(function () { return fetchFile(it.url); }).then(function (data) {
              z.add(it.path, data, it.ts); doneN++;
              prog('Packing ' + doneN + ' of ' + total + ' (' + fmtBytes(data.length) + ' last)' + (parts.length > 1 ? ' · zip ' + (pi + 1) + ' of ' + parts.length : '') + '. Keep this tab open.');
            });
          }, Promise.resolve()).then(function () {
            var blob = z.finish(), url = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = url; a.download = 'photozone-originals-' + stamp + (parts.length > 1 ? '-part' + (pi + 1) : '') + '.zip';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            return new Promise(function (res) { setTimeout(res, 600); });
          });
        });
      }, Promise.resolve()).then(function () { prog('Done: ' + total + ' file(s) in ' + parts.length + ' zip(s). details.csv inside lists every photographer.'); });
    }).catch(function (err) {
      prog('Zip stopped: ' + err.message + '. If a file could not be read, check the CORS rule on the originals bucket (it must allow GET from https://photozonegraphy.com).');
    }).then(function () { busy = false; });
  }
  $('orZipSel').addEventListener('click', function () { runZip({ ids: selIds().join(',') }); });
  $('orZipAll').addEventListener('click', function () {
    if (!state.count) return;
    if (state.count > 300 && !confirm('This packs ' + state.count + ' files in several zips and needs a lot of memory. Narrow the search first if you can. Continue?')) return;
    runZip(Object.assign({ all: 1 }, filters()));
  });

  /* ------------------------------------------------------------ find in profiles */
  var t1 = null;
  function pCard(it) {
    var b = it.have ? '<span>Already stored</span>' : '<button type="button" data-pull="' + it.image_id + '">Copy into originals</button>';
    return '<article class="or-card"><a class="or-pic" href="' + esc(it.file) + '" target="_blank" rel="noopener" aria-label="Open the current file"><img loading="lazy" decoding="async" alt="" src="' + esc(it.thumb) + '"></a>'
      + '<div class="or-body"><h3>' + esc(it.title || 'Untitled') + '</h3><span>@' + esc(it.username || '') + (it.full_name ? ' · ' + esc(it.full_name) : '') + '</span>'
      + '<span>' + (it.photo_uid ? 'Photo ID ' + esc(it.photo_uid) + ' · ' : '') + 'Row ' + it.image_id + ' · ' + esc(it.status || '') + '</span>'
      + '<span>' + (it.w ? it.w + '×' + it.h + ' · ' : '') + fmtBytes(it.size) + ' (optimized file)</span>'
      + '<div class="or-acts">' + b + '<a href="' + esc(it.file) + '" target="_blank" rel="noopener">Open file</a></div></div></article>';
  }
  $('orPQ').addEventListener('input', function () {
    clearTimeout(t1); var q = this.value.trim();
    t1 = setTimeout(function () {
      if (!q) { $('orPGrid').innerHTML = ''; return; }
      get({ a: 'profile_search', q: q }).then(function (d) {
        $('orPGrid').innerHTML = d.ok ? (d.items.length ? d.items.map(pCard).join('') : '<p class="or-empty">No gallery photo matches.</p>') : '<p class="or-empty">' + esc(d.error) + '</p>';
      });
    }, 300);
  });
  $('orPGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pull]'); if (!b) return;
    b.disabled = true; b.textContent = 'Copying…';
    post({ a: 'pull', image_id: b.getAttribute('data-pull') }).then(function (d) {
      if (d.ok) { b.outerHTML = '<span>Stored. See "Stored originals".</span>'; load(true); } else { b.disabled = false; b.textContent = 'Copy into originals'; alert(d.error); }
    });
  });

  /* ------------------------------------------------------------ settings */
  $('orSaveDays').addEventListener('click', function () {
    var v = parseInt($('orDays').value, 10);
    if (!(v >= 1 && v <= 365)) { alert('Enter a number from 1 to 365.'); return; }
    post({ a: 'settings', days: v }).then(function (d) { if (d.ok) { load(true); alert('Saved. Originals are now deleted after ' + d.days + ' days (unless kept longer by hand).'); } else alert(d.error); });
  });

  /* ------------------------------------------------------------ store test */
  $('orDiag').addEventListener('click', function () {
    var out = $('orDiagOut'), btn = this; btn.disabled = true; out.innerHTML = '<p class="or-note">Testing...</p>';
    function line(ok, name, detail) { return '<div class="or-diag-row ' + (ok ? 'ok' : 'bad') + '"><b>' + (ok ? 'OK' : 'Problem') + '</b> ' + esc(name) + (detail ? '<span>' + esc(detail) + '</span>' : '') + '</div>'; }
    fetch(EP + '?ajax=1&a=diag', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { out.innerHTML = '<p class="or-note">' + esc(d.error || 'The test could not run.') + '</p>'; btn.disabled = false; return; }
      var h = '<h3>From the server</h3>' + d.steps.map(function (s) { return line(s.ok, s.name, s.detail); }).join('');
      var done = function (extra) {
        h += extra;
        h += '<h3>Problems reported by upload pages</h3>' + (d.errors && d.errors.length ? d.errors.map(function (e) { return '<div class="or-diag-row bad"><span>' + esc(e.t) + ' UTC, member ' + esc(e.u) + ': ' + esc(e.m) + '</span></div>'; }).join('') : '<p class="or-note">None reported yet.</p>');
        out.innerHTML = h; btn.disabled = false;
      };
      if (!d.browser_put) { done(''); return; }
      fetch(d.browser_put, { method: 'PUT', body: 'photozone originals browser test', headers: { 'Content-Type': 'text/plain' } }).then(function (r) {
        var ok = r.status >= 200 && r.status < 300;
        var extra = '<h3>From your browser (what an upload does)</h3>' + line(ok, 'Write a test file straight to R2', 'HTTP ' + r.status + (ok ? '' : ' (the R2 key does not allow this bucket, or the signature is wrong)'));
        post({ a: 'diag_clean', key: d.browser_key }).then(function () { done(extra); });
      }).catch(function (e) {
        done('<h3>From your browser (what an upload does)</h3>' + line(false, 'Write a test file straight to R2', 'The browser was blocked before R2 answered. This is the CORS rule of the bucket or the site security policy (CSP). ' + (e && e.message ? e.message : '')));
      });
    }).catch(function () { out.innerHTML = '<p class="or-note">The test could not run. Reload the page and try again.</p>'; btn.disabled = false; });
  });

  load(true);
})();
