/* PhotoZone edit request modal. window.pzgEditRequest.open(imageId). Works on the gallery, curated gallery and profile.
   The member changes the title, categories and tags. A moderator reads the request before anything changes. */
(function () {
  'use strict';
  if (window.pzgEditRequest) return;
  var ENDPOINT = '/request_edit.php', VOCAB = '/get_tags_categories.php';
  var S = { id: 0, csrf: '', title: '', cats: [], tags: [], oTitle: '', oCats: [], oTags: [], vocab: null, q: { cat: '', tag: '' }, busy: false };
  var root = null;

  /* Same look as the profile windows: blurred backdrop, 22px card, photo on the left, bottom sheet on phones. */
  var css = '' +
    '.pzer-bg{position:fixed;inset:0;z-index:100000;background:rgba(18,20,23,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:20px;font-family:Manrope,Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}' +
    '.pzer-bg.open{display:flex}' +
    '.pzer{background:#fff;color:#121417;width:100%;max-width:900px;height:min(640px,92vh);border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.3);display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);overflow:hidden}' +
    '.pzer-ph{background:#f4f5f7;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:22px;gap:12px;min-height:0}' +
    '.pzer-ph img{max-width:100%;max-height:calc(100% - 30px);object-fit:contain;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.12);background:#eaecf0}' +
    '.pzer-ph small{font-size:12px;font-weight:600;color:#79808b;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pzer-main{display:flex;flex-direction:column;min-width:0;min-height:0}' +
    '.pzer-h{display:flex;align-items:flex-start;gap:10px;padding:22px 24px 6px}' +
    '.pzer-h div{flex:1}.pzer-h h2{margin:0;font-size:21px;font-weight:800;letter-spacing:-.01em}.pzer-h p{margin:6px 0 0;font-size:13.5px;line-height:1.55;color:#4a505a}' +
    '.pzer-x{width:36px;height:36px;border:0;background:#f4f5f7;border-radius:50%;cursor:pointer;font-size:20px;line-height:1;color:#4a505a;flex:none}.pzer-x:hover{background:#eaecf0}' +
    '.pzer-b{padding:8px 24px 18px;overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin}' +
    '.pzer-l{display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px;font-size:13.5px;font-weight:700;color:#121417}' +
    '.pzer-l span{font-size:12px;font-weight:600;color:#4a505a;background:#f4f5f7;border-radius:999px;padding:3px 10px}' +
    '.pzer input[type=text]{width:100%;box-sizing:border-box;border:1.5px solid #e6e8ec;border-radius:12px;padding:0 14px;height:46px;font:inherit;font-size:14.5px;color:inherit;background:#fff;transition:border-color .15s,box-shadow .15s}' +
    '.pzer input[type=text]:hover{border-color:#d3d7de}.pzer input[type=text]:focus{outline:0;border-color:#121417;box-shadow:0 0 0 4px rgba(18,20,23,.08)}' +
    '.pzer-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}' +
    '.pzer-chip{display:inline-flex;align-items:center;gap:6px;background:#121417;color:#fff;border:0;border-radius:999px;padding:6px 8px 6px 13px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit}.pzer-chip i{font-style:normal;opacity:.65;font-size:15px;line-height:1}.pzer-chip:hover i{opacity:1}' +
    '.pzer-pool{display:flex;flex-wrap:wrap;gap:6px;max-height:104px;overflow-y:auto;margin-top:10px;scrollbar-width:thin}' +
    '.pzer-pill{border:1.5px solid #e6e8ec;background:#fff;color:#121417;border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:500;cursor:pointer;font-family:inherit;transition:border-color .12s,background .12s}.pzer-pill:hover{border-color:#121417;background:#f4f5f7}' +
    '.pzer-none{font-size:12.5px;color:#79808b;padding:3px 0}' +
    '.pzer-star{margin:16px 0 0;font-size:12.5px;color:#79808b;line-height:1.5}' +
    '.pzer-err{margin:12px 0 0;font-size:13px;font-weight:600;color:#c4372d;background:#fdeceb;border-radius:10px;padding:9px 12px;display:none}.pzer-err.on{display:block}' +
    '.pzer-f{display:flex;gap:10px;justify-content:flex-end;padding:14px 24px 20px;border-top:1px solid #e6e8ec}' +
    '.pzer-btn{height:44px;padding:0 22px;border-radius:12px;border:1.5px solid #e6e8ec;background:#fff;color:#121417;font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:background .12s}.pzer-btn:hover{background:#f4f5f7}' +
    '.pzer-btn.go{background:#121417;border-color:#121417;color:#fff}.pzer-btn.go:hover{background:#2b2f36}.pzer-btn:disabled{opacity:.45;cursor:default}' +
    '.pzer-msg{padding:56px 10px;text-align:center;font-size:14.5px;color:#4a505a;line-height:1.7}.pzer-msg b{display:block;font-size:19px;color:#121417;margin-bottom:6px}' +
    '@media(max-width:720px){.pzer-bg{align-items:flex-end;padding:0}.pzer{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);height:94vh;max-width:none;border-radius:22px 22px 0 0}' +
    '.pzer-ph{padding:14px;flex-direction:row;height:112px}.pzer-ph img{max-height:84px;max-width:40%}.pzer-ph small{white-space:normal;font-size:12.5px}.pzer-h{padding:16px 18px 4px}.pzer-b{padding:6px 18px 14px}.pzer-f{padding:12px 18px 18px}}' +
    '@media(prefers-reduced-motion:no-preference){.pzer{animation:pzerIn .2s ease-out}@keyframes pzerIn{from{opacity:0;transform:translateY(10px)}}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function same(a, b) { return JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); }

  function build() {
    if (root) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'pzer-bg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Request an edit');
    root.innerHTML = '<div class="pzer"><div class="pzer-ph" id="pzerPh"></div><div class="pzer-main"><div class="pzer-h"><div><h2>Edit photo details</h2><p>A moderator reads your request first, so nothing changes until it is approved.</p></div><button type="button" class="pzer-x" aria-label="Close">&times;</button></div><div class="pzer-b" id="pzerBody"></div><div class="pzer-f" id="pzerFoot"></div></div></div>';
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
    document.getElementById('pzerPh').innerHTML = '';
    bodyEl().innerHTML = '<div class="pzer-msg">Loading…</div>'; foot('<button type="button" class="pzer-btn" id="pzerCancel">Close</button>');
    document.getElementById('pzerCancel').onclick = close;
    fetch(ENDPOINT + '?action=load&id=' + encodeURIComponent(id), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.success) { bodyEl().innerHTML = '<div class="pzer-msg">' + esc((d && d.error) || 'This photo could not be loaded.') + '</div>'; return; }
        S.csrf = d.csrf; S.oTitle = d.title || ''; S.oCats = d.categories || []; S.oTags = d.tags || [];
        S.title = S.oTitle; S.cats = S.oCats.slice(); S.tags = S.oTags.slice(); S.q = { cat: '', tag: '' }; S.thumb = d.full || d.thumb || '';
        document.getElementById('pzerPh').innerHTML = S.thumb ? '<img src="' + esc(S.thumb) + '" alt=""><small>' + esc(S.oTitle) + '</small>' : '';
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
      '<div class="pzer-l">Title<span id="pzerCount">' + S.title.length + ' / 100</span></div><input type="text" id="pzerTitle" maxlength="100" value="' + esc(S.title) + '" placeholder="Photo title">' +
      section('cat', 'Categories', 10, S.vocab.cats) + section('tag', 'Tags', 20, S.vocab.tags) +
      '<p class="pzer-star">You can send one request at a time for each photo.</p><div class="pzer-err" id="pzerErr" role="alert"></div>';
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
          bodyEl().innerHTML = '<div class="pzer-msg"><b>Request sent</b>A moderator will read it soon. We will notify you when there is a decision.</div>';
          foot('<button type="button" class="pzer-btn go" id="pzerDone">Done</button>'); document.getElementById('pzerDone').onclick = close;
          if (window.showToast) try { window.showToast('Edit request sent', 'ok'); } catch (e) {}
        } else { btn.disabled = false; btn.textContent = 'Send request'; err((d && d.error) || 'Could not send the request.'); }
      })
      .catch(function () { S.busy = false; btn.disabled = false; btn.textContent = 'Send request'; err('Something went wrong. Please try again.'); });
  }

  window.pzgEditRequest = { open: open, close: close };
})();
