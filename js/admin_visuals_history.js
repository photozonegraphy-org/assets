/* admin_visuals_history: pictures with saved visual texts, 24 at a time while scrolling. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $('vhForm'), list = $('vhList'), count = $('vhCount'), more = $('vhMore');
  if (!form) return;
  var page = 0, hasMore = false, loading = false, run = 0, seen = {}, timer, near = false;

  function query() {
    var p = new URLSearchParams();
    [['q', 'vhQ'], ['by', 'vhBy'], ['kind', 'vhKind'], ['sort', 'vhSort']].forEach(function (x) { var v = $(x[1]).value.trim(); if (v) p.set(x[0], v); });
    return p;
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function link(href, text) { var a = el('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
  /* only our own pages and https pictures become links */
  function safe(u) { return /^(\/(?![\/\\])|https:\/\/)/.test(u || '') ? u : ''; }

  function textRow(box, name, value) {
    if (!value) return;
    var p = el('p'); p.appendChild(el('strong', '', name + ': ')); p.appendChild(document.createTextNode(value)); box.appendChild(p);
  }

  function row(it) {
    var item = el('article', 'vh-item');
    var pic = safe(it.url) ? link(it.url, '') : el('span');
    pic.className = 'vh-pic'; pic.title = 'Open the full picture';
    var img = new Image(); img.loading = 'lazy'; img.decoding = 'async'; img.alt = it.alt || it.title || it.kind;
    img.src = safe(it.thumb) || safe(it.url);
    img.onerror = function () { pic.classList.add('vh-broken'); pic.textContent = 'No picture'; };
    pic.appendChild(img); item.appendChild(pic);

    var body = el('div', 'vh-body');
    body.appendChild(el('h2', '', it.title || it.owner || it.kind));
    var facts = [it.kind, 'ID ' + it.id];
    if (it.uid) facts.push('UID ' + it.uid);
    if (it.owner) facts.push(it.owner + (it.user ? ' (@' + it.user + ', user ' + it.user_id + ')' : ''));
    var f = el('p', 'vh-facts');
    facts.forEach(function (t) { f.appendChild(el('span', '', t)); });
    body.appendChild(f);
    body.appendChild(el('p', 'vh-when', 'Saved ' + (it.saved || 'at an unknown time') + (it.saved_by ? ' by ' + it.saved_by : '')));
    body.appendChild(el('p', 'vh-preview', it.summary || it.alt || it.visuals));

    var det = el('details'); det.appendChild(el('summary', '', 'All saved texts'));
    var box = el('div', 'vh-texts');
    textRow(box, 'Visual text', it.visuals); textRow(box, 'Alt text', it.alt); textRow(box, 'Summary', it.summary);
    textRow(box, 'Subjects', it.subjects); textRow(box, 'Details', it.extra);
    det.appendChild(box); body.appendChild(det);

    var act = el('p', 'vh-links');
    if (safe(it.edit)) { var e = el('a', '', 'Edit texts'); e.href = it.edit; act.appendChild(e); }
    if (safe(it.page)) act.appendChild(link(it.page, 'Open the page'));
    body.appendChild(act);
    item.appendChild(body);
    return item;
  }

  function load() {
    if (loading) return;
    loading = true; more.hidden = true;
    var mine = run, p = query();
    p.set('ajax', '1'); p.set('page', String(page + 1));
    if (!page) count.textContent = 'Loading…';
    fetch('admin_visuals_history?' + p.toString(), { credentials: 'same-origin' }).then(function (r) {
      return r.text().then(function (t) {
        try { return JSON.parse(t); } catch (e) { return { ok: 0, error: 'Server error ' + r.status + '. Look at the PHP error log.' }; }
      });
    }).then(function (d) {
      if (mine !== run) return;                       // the search changed meanwhile
      loading = false;
      if (!d.ok) { count.textContent = d.error || 'Could not load.'; more.hidden = false; more.textContent = 'Try again'; hasMore = false; return; }
      page = d.page; hasMore = d.more;
      count.textContent = d.total ? d.total + (d.total === 1 ? ' picture' : ' pictures') : 'Nothing found.';
      d.items.forEach(function (it) { if (!seen[it.key]) { seen[it.key] = 1; list.appendChild(row(it)); } });
      more.textContent = 'Show more'; more.hidden = !hasMore;
      if (hasMore && near) setTimeout(function () { if (mine === run && near) load(); }, 150);
    }).catch(function () {
      if (mine !== run) return;
      loading = false; count.textContent = 'Could not reach the server.'; more.hidden = false; more.textContent = 'Try again';
    });
  }

  function restart() {
    run++; page = 0; hasMore = false; loading = false; seen = {}; list.textContent = '';
    var s = query().toString();
    history.replaceState(null, '', 'admin_visuals_history' + (s ? '?' + s : ''));
    load();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); restart(); });
  $('vhQ').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(restart, 450); });
  ['vhBy', 'vhKind', 'vhSort'].forEach(function (id) { $(id).addEventListener('change', restart); });
  more.addEventListener('click', load);

  /* the next page is read when the end of the list comes near */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      near = entries[0].isIntersecting;
      if (near && hasMore) load();
    }, { rootMargin: '500px' }).observe(document.querySelector('.vh-foot'));
  }
  load();
})();
