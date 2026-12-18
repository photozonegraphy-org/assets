/**
 * pz-cloud-send.js  (PhotoZone Graphy)   v1
 *
 * Upload to: https://cdn.photozonegraphy.com/js/pz-cloud-send.js
 *
 * Saves files from the visitor's browser into THEIR OWN PhotoZone Cloud and makes one share link, the same way the Cloud itself does:
 * thumbnails are made in the browser by the Cloud's own generator (images, video poster, first page of a PDF), originals are not compressed.
 *
 *   PZCloudSend.kind(file)  -> 'image' | 'video' | 'pdf' | ''      (only these are accepted)
 *   PZCloudSend.upload({files:[File], path:'clients-upload/name', label, days, onStatus(text), onProgress(0..100)})
 *        -> Promise<{url, expires_ts, n}>.  Rejects with Error(message); err.full === true when the Cloud is full.
 */
(function () {
  'use strict';
  if (window.PZCloudSend) return;
  var PREVIEW_JS = 'https://cdn.photozonegraphy.com/js/cloud/preview-gen.js?v=1';
  var EXT = { image: /\.(jpe?g|png|webp|gif|avif)$/i, video: /\.(mp4|m4v|mov|webm)$/i, pdf: /\.pdf$/i };
  var csrf = '';

  function kind(f) {
    var n = f && f.name || '';
    if (EXT.pdf.test(n)) return 'pdf';
    if (EXT.image.test(n)) return 'image';
    if (EXT.video.test(n)) return 'video';
    return '';
  }
  function cloudFetch(path, o) {
    return import(location.origin + '/cloud/tool-access.js?v=1').then(function (m) { return m.cloudFetch(path, o); });
  }
  function api(ep, body) {
    function go() {
      return cloudFetch('/cloud/api/' + ep, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ csrf_token: csrf }, body)) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false || j.error) { var e = new Error(j.error || 'Request failed'); e.data = j; throw e; } return j; }); });
    }
    if (csrf) return go();
    return cloudFetch('/cloud/api/tool-csrf.php', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) { csrf = j.token || ''; return go(); });
  }
  function put(url, blob, ct, prog) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest(); x.open('PUT', url); if (ct) x.setRequestHeader('Content-Type', ct);
      if (prog && x.upload) x.upload.onprogress = function (e) { if (e.lengthComputable) prog(e.loaded); };
      x.onload = function () { x.status < 300 ? res(x.getResponseHeader('ETag')) : rej(new Error('Upload failed (' + x.status + ')')); };
      x.onerror = function () { rej(new Error('Network error during upload')); };
      x.send(blob);
    });
  }
  function multipart(fileId, o, blob, prog) {
    var parts = [], n = 1, done = 0;
    function next() {
      if (n > o.total_parts) return api('complete-multipart.php', { file_id: fileId, parts: parts });
      var pn = n, tries = 0;
      function one() {
        return api('sign-parts.php', { file_id: fileId, part_numbers: [pn] }).then(function (j) {
          var sl = blob.slice((pn - 1) * o.part_size, Math.min(blob.size, pn * o.part_size));
          return put(j.urls[String(pn)], sl, null, function (l) { prog(done + l); }).then(function (et) { if (!et) throw new Error('Upload failed.'); done += sl.size; parts.push({ part_number: pn, etag: et }); });
        }).catch(function (e) { if (++tries > 2) throw e; return new Promise(function (r) { setTimeout(r, 1200 * tries); }).then(one); });
      }
      return one().then(function () { n++; return next(); });
    }
    return next();
  }
  function loadGen() {
    if (window.PZCPreview) return Promise.resolve(true);
    return new Promise(function (r) { var s = document.createElement('script'); s.src = PREVIEW_JS; s.onload = function () { r(!!window.PZCPreview); }; s.onerror = function () { r(false); }; document.head.appendChild(s); });
  }
  function preview(file) {
    var k = kind(file); if (!k || !window.PZCPreview) return Promise.resolve(null);
    return window.PZCPreview.generate(file, k === 'pdf' ? 'document' : k, 1).then(function (r) { return r && r.blob ? r : null; }).catch(function () { return null; });
  }
  var FULL = 'Your Cloud is full. Delete the \u201cclients-upload\u201d folder in your Cloud (or free some space) and try again.';
  function fullErr() { var e = new Error(FULL); e.full = true; return e; }

  function upload(o) {
    var files = o.files.slice(), say = o.onStatus || function () {}, prog = o.onProgress || function () {};
    var total = files.reduce(function (a, f) { return a + f.size; }, 0) || 1, sent = 0, ids = [];
    say('Preparing\u2026');
    return loadGen().then(function () { return api('folders.php', { action: 'ensure_paths', paths: [o.path] }); }).then(function (m) {
      var fid = m.map && m.map[o.path]; if (!fid) throw new Error('Could not make the folder in your Cloud.');
      return Promise.all(files.map(preview)).then(function (prev) {
        return api('create-upload.php', { folder_id: fid, files: files.map(function (f, i) { return { name: f.name, size: f.size, preview_size: prev[i] ? prev[i].blob.size : 0, preview_mime: prev[i] ? prev[i].mime : 'image/webp', width: prev[i] ? prev[i].srcWidth || 0 : 0, height: prev[i] ? prev[i].srcHeight || 0 : 0 }; }) }).then(function (d) {
          var rj = d.rejected || [];
          if (rj.some(function (x) { return x.reason === 'quota'; })) throw fullErr();
          if (rj.length) throw new Error(rj[0].reason === 'type_not_allowed' ? 'This file type is not allowed: .' + (rj[0].ext || '') : rj[0].reason === 'too_large' ? 'A file is larger than your Cloud allows.' : 'The files could not be saved.');
          var plan = d.upload_plan, idx = 0, lanes = [];
          function worker() {
            if (idx >= plan.length) return Promise.resolve();
            var e = plan[idx++], f = files[e.index];
            var p = function (l) { var pct = Math.min(100, Math.round((sent + l) / total * 100)); prog(pct); say('Uploading ' + pct + '%'); };
            var up = e.original.mode === 'multipart' ? multipart(e.file_id, e.original, f, p) : put(e.original.upload_url, f, e.original.content_type, p);
            return up.then(function () { return e.preview && prev[e.index] ? put(e.preview.upload_url, prev[e.index].blob, e.preview.content_type) : null; })
              .then(function () { sent += f.size; ids.push(e.file_id); return worker(); });
          }
          for (var k = 0; k < 3; k++) lanes.push(worker());
          return Promise.all(lanes);
        });
      });
    }).then(function () {
      say('Checking the files\u2026');
      return api('finalize-upload.php', { file_ids: ids });
    }).then(function (fin) {
      var ok = (fin.succeeded || []).map(function (x) { return typeof x === 'object' ? x.id || x.file_id : x; });
      if (ok.length < files.length) throw new Error('Some files could not be verified. Please try again.');
      say('Making the link\u2026');
      return api('shares.php', { action: 'create', file_ids: ok, hours: Math.max(1, o.days || 30) * 24, allow_download: 1, label: String(o.label || 'Files').slice(0, 120) });
    }).then(function (j) { return { url: j.url, expires_ts: j.expires_ts, n: files.length }; })
      .catch(function (e) { if (e && e.data && (e.data.storage_full || /full|not enough/i.test(String(e.message)))) throw fullErr(); throw e; });
  }

  window.PZCloudSend = { kind: kind, upload: upload, FULL: FULL };
})();
