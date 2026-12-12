/* PhotoZone edit request modal. window.pzgEditRequest.open(imageId). Works on the gallery, curated gallery and profile.
   The member changes the title, categories and tags. A moderator reads the request before anything changes. */
(function () {
  'use strict';
  if (window.pzgEditRequest) return;
  var ENDPOINT = '/request_edit.php', VOCAB = '/get_tags_categories.php';
  var S = { id: 0, csrf: '', title: '', cats: [], tags: [], oTitle: '', oCats: [], oTags: [], vocab: null, q: { cat: '', tag: '' }, busy: false };
  var root = null;

  var css = '' +
    '.pzer-bg{position:fixed;inset:0;z-index:100000;background:rgba(15,15,20,.55);display:none;align-items:center;justify-content:center;padding:16px}' +
    '.pzer-bg.open{display:flex}' +
    '.pzer{background:#fff;color:#1a1a1f;width:100%;max-width:560px;max-height:92vh;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;font-family:inherit}' +
    '.pzer-h{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid #ececf0}' +
    '.pzer-h h2{margin:0;font-size:17px;font-weight:700;flex:1}' +
    '.pzer-x{width:34px;height:34px;border:0;background:transparent;border-radius:8px;cursor:pointer;font-size:18px;color:#555}.pzer-x:hover{background:#f1f1f4}' +
    '.pzer-b{padding:16px 20px;overflow-y:auto;flex:1;scrollbar-width:thin}' +
    '.pzer-top{display:flex;gap:12px;align-items:center;margin:0 0 14px}.pzer-top img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #ececf0;background:#f4f4f6}' +
    '.pzer-top p{margin:0;font-size:13px;color:#555;line-height:1.5}' +
    '.pzer-l{display:flex;justify-content:space-between;align-items:baseline;margin:14px 0 6px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b6b76}.pzer-l span{font-weight:500;text-transform:none;letter-spacing:0;color:#8a8a95}' +
    '.pzer input[type=text]{width:100%;box-sizing:border-box;border:1px solid #d9d9e0;border-radius:9px;padding:10px 12px;font:inherit;font-size:14.5px;color:inherit;background:#fff}' +
    '.pzer input[type=text]:focus{outline:2px solid #1a1a1f;outline-offset:-1px;border-color:#1a1a1f}' +
    '.pzer-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}' +
    '.pzer-chip{display:inline-flex;align-items:center;gap:6px;background:#1a1a1f;color:#fff;border:0;border-radius:999px;padding:5px 8px 5px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}.pzer-chip i{font-style:normal;opacity:.7;font-size:14px;line-height:1}' +
    '.pzer-pool{display:flex;flex-wrap:wrap;gap:6px;max-height:112px;overflow-y:auto;margin-top:8px;scrollbar-width:thin}' +
    '.pzer-pill{border:1px solid #d9d9e0;background:#fff;color:#1a1a1f;border-radius:999px;padding:5px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}.pzer-pill:hover{border-color:#1a1a1f}' +
    '.pzer-none{font-size:12.5px;color:#8a8a95;margin:8px 0}' +
    '.pzer-star{margin:14px 0 0;font-size:12.5px;color:#b3541e;line-height:1.5}' +
    '.pzer-err{margin:12px 0 0;font-size:13px;color:#b42318;display:none}.pzer-err.on{display:block}' +
    '.pzer-f{display:flex;gap:10px;justify-content:flex-end;padding:14px 20px;border-top:1px solid #ececf0;background:#fafafb}' +
    '.pzer-btn{min-height:40px;padding:0 18px;border-radius:9px;border:1px solid #d9d9e0;background:#fff;color:#1a1a1f;font:inherit;font-size:14px;font-weight:600;cursor:pointer}.pzer-btn:hover{background:#f4f4f6}' +
    '.pzer-btn.go{background:#1a1a1f;border-color:#1a1a1f;color:#fff}.pzer-btn.go:hover{background:#34343c}.pzer-btn:disabled{opacity:.45;cursor:default}' +
    '.pzer-msg{padding:28px 8px;text-align:center;font-size:14px;color:#444;line-height:1.6}' +
    '@media(max-width:560px){.pzer-bg{align-items:flex-end;padding:0}.pzer{max-width:none;max-height:94vh;border-radius:16px 16px 0 0}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function same(a, b) { return JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); }

  function build() {
    if (root) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'pzer-bg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Request an edit');
    root.innerHTML = '<div class="pzer"><div class="pzer-h"><h2>Request an edit</h2><button type="button" class="pzer-x" aria-label="Close">&times;</button></div><div class="pzer-b" id="pzerBody"></div><div class="pzer-f" id="pzerFoot"></div></div>';
    document.body.appendChild(root);
    root.addEventListener('mousedown', function (e) { if (e.target === root) close(); });
    root.querySelector('.pzer-x').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('open')) { e.stopPropagation(); close(); } }, true);
  }
  function close() { if (!root) return; root.classList.remove('open'); document.documentElement.style.overflow = S._ov || ''; }

  function foot(html) { document.getElementById('pzerFoot').innerHTML = html; }
  function bodyEl() { return document.getElementById('pzerBody'); }

  function open(id) {
    build(); S.id = +id; S.busy = false;
    S._ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    root.classList.add('open');
    bodyEl().innerHTML = '<div class="pzer-msg">Loading…</div>'; foot('<button type="button" class="pzer-btn" id="pzerCancel">Close</button>');
    document.getElementById('pzerCancel').onclick = close;
    fetch(ENDPOINT + '?action=load&id=' + encodeURIComponent(id), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.success) { bodyEl().innerHTML = '<div class="pzer-msg">' + esc((d && d.error) || 'This photo could not be loaded.') + '</div>'; return; }
        S.csrf = d.csrf; S.oTitle = d.title || ''; S.oCats = d.categories || []; S.oTags = d.tags || [];
        S.title = S.oTitle; S.cats = S.oCats.slice(); S.tags = S.oTags.slice(); S.q = { cat: '', tag: '' }; S.thumb = d.thumb || '';
        if (d.pending) { bodyEl().innerHTML = '<div class="pzer-msg">You already have an edit request waiting for this photo.<br>A moderator will read it soon. You can send a new one after the decision.</div>'; return; }
        return loadVocab().then(render);
      })
      .catch(function () { bodyEl().innerHTML = '<div class="pzer-msg">Something went wrong. Please try again.</div>'; });
  }

  function loadVocab() {
    if (S.vocab) return Promise.resolve();
    try { var c = JSON.parse(sessionStorage.getItem('pzg_vocab') || 'null'); if (c && c.exp > Date.now()) { S.vocab = c.v; return Promise.resolve(); } } catch (e) {}
    return fetch(VOCAB).then(function (r) { return r.json(); }).then(function (d) {
      S.vocab = { cats: (d.categories || []).map(function (x) { return typeof x === 'string' ? x : (x.value || x.label || ''); }).filter(Boolean), tags: (d.tags || []).map(function (x) { return typeof x === 'string' ? x : (x.value || x.label || ''); }).filter(Boolean) };
      try { sessionStorage.setItem('pzg_vocab', JSON.stringify({ v: S.vocab, exp: Date.now() + 3600000 })); } catch (e) {}
    }).catch(function () { S.vocab = { cats: [], tags: [] }; });
  }

  function section(kind, label, max, list) {
    var sel = kind === 'cat' ? S.cats : S.tags, q = S.q[kind].toLowerCase();
    var pool = list.filter(function (v) { return sel.indexOf(v) < 0 && (!q || v.toLowerCase().indexOf(q) >= 0); }).slice(0, 80);
    return '<div class="pzer-l">' + label + '<span>' + sel.length + ' of ' + max + '</span></div>' +
      '<div class="pzer-chips">' + (sel.length ? sel.map(function (v) { return '<button type="button" class="pzer-chip" data-rm="' + kind + '" data-v="' + esc(v) + '">' + esc(v) + ' <i>&times;</i></button>'; }).join('') : '<span class="pzer-none">None selected</span>') + '</div>' +
      '<input type="text" data-q="' + kind + '" placeholder="Search ' + (kind === 'cat' ? 'categories' : 'tags') + '" value="' + esc(S.q[kind]) + '" autocomplete="off">' +
      '<div class="pzer-pool">' + (pool.length ? pool.map(function (v) { return '<button type="button" class="pzer-pill" data-add="' + kind + '" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') : '<span class="pzer-none">Nothing found</span>') + '</div>';
  }

  function render() {
    var keepFocus = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-q') : null;
    bodyEl().innerHTML =
      '<div class="pzer-top">' + (S.thumb ? '<img src="' + esc(S.thumb) + '" alt="">' : '') + '<p>Change the title, categories or tags of this photo. A moderator reads your request first, so nothing changes until it is approved.</p></div>' +
      '<div class="pzer-l">Title<span id="pzerCount">' + S.title.length + ' / 100</span></div><input type="text" id="pzerTitle" maxlength="100" value="' + esc(S.title) + '" placeholder="Photo title">' +
      section('cat', 'Categories', 10, S.vocab.cats) + section('tag', 'Tags', 20, S.vocab.tags) +
      '<p class="pzer-star">* You can send one request at a time for each photo.</p><div class="pzer-err" id="pzerErr" role="alert"></div>';
    foot('<button type="button" class="pzer-btn" id="pzerCancel">Cancel</button><button type="button" class="pzer-btn go" id="pzerSend">Send request</button>');
    document.getElementById('pzerCancel').onclick = close;
    document.getElementById('pzerSend').onclick = send;
    var t = document.getElementById('pzerTitle');
    t.addEventListener('input', function () { S.title = t.value; document.getElementById('pzerCount').textContent = t.value.length + ' / 100'; });
    bodyEl().querySelectorAll('[data-q]').forEach(function (inp) { inp.addEventListener('input', function () { S.q[inp.getAttribute('data-q')] = inp.value; render(); }); });
    bodyEl().querySelectorAll('[data-add]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-add'), a = k === 'cat' ? S.cats : S.tags, max = k === 'cat' ? 10 : 20; if (a.length >= max) { err('You can choose up to ' + max + ' ' + (k === 'cat' ? 'categories' : 'tags') + '.'); return; } a.push(b.getAttribute('data-v')); S.q[k] = ''; render(); }); });
    bodyEl().querySelectorAll('[data-rm]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-rm'), a = k === 'cat' ? S.cats : S.tags, i = a.indexOf(b.getAttribute('data-v')); if (i >= 0) a.splice(i, 1); render(); }); });
    if (keepFocus) { var f = bodyEl().querySelector('[data-q="' + keepFocus + '"]'); if (f) { f.focus(); var n = f.value.length; try { f.setSelectionRange(n, n); } catch (e) {} } }
  }
  function err(m) { var e = document.getElementById('pzerErr'); if (!e) return; e.textContent = m; e.className = 'pzer-err' + (m ? ' on' : ''); }

  function send() {
    if (S.busy) return;
    var title = S.title.trim();
    if (!title) { err('Please write a title.'); return; }
    if (!S.cats.length) { err('Choose at least one category.'); return; }
    if (!S.tags.length) { err('Choose at least one tag.'); return; }
    if (title === S.oTitle.trim() && same(S.cats, S.oCats) && same(S.tags, S.oTags)) { err('Nothing was changed yet.'); return; }
    S.busy = true; var btn = document.getElementById('pzerSend'); btn.disabled = true; btn.textContent = 'Sending…'; err('');
    var fd = new FormData(); fd.append('action', 'submit'); fd.append('csrf_token', S.csrf); fd.append('image_id', S.id); fd.append('title', title);
    fd.append('categories', JSON.stringify(S.cats)); fd.append('tags', JSON.stringify(S.tags));
    fetch(ENDPOINT, { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.busy = false;
        if (d && d.success) {
          bodyEl().innerHTML = '<div class="pzer-msg"><b>Request sent.</b><br>A moderator will read it soon. We will notify you when there is a decision.</div>';
          foot('<button type="button" class="pzer-btn go" id="pzerDone">Done</button>'); document.getElementById('pzerDone').onclick = close;
          if (window.showToast) try { window.showToast('Edit request sent', 'ok'); } catch (e) {}
        } else { btn.disabled = false; btn.textContent = 'Send request'; err((d && d.error) || 'Could not send the request.'); }
      })
      .catch(function () { S.busy = false; btn.disabled = false; btn.textContent = 'Send request'; err('Something went wrong. Please try again.'); });
  }

  window.pzgEditRequest = { open: open, close: close };
})();
