/* admin_queue_history: every photograph that went through the queue, 30 at a time while scrolling. Live search. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $('qhForm'), list = $('qhList'), count = $('qhCount'), more = $('qhMore'), stats = $('qhStats');
  if (!form) return;
  var page = 0, hasMore = false, loading = false, run = 0, seen = {}, timer, near = false;
  var fields = [['q', 'qhQ'], ['by', 'qhBy'], ['status', 'qhStatus'], ['sort', 'qhSort'], ['from', 'qhFrom'], ['to', 'qhTo']];

  function query() {
    var p = new URLSearchParams();
    fields.forEach(function (x) { var v = $(x[1]).value.trim(); if (v) p.set(x[0], v); });
    if ($('qhCur').checked) p.set('curated', '1');
    return p;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== '') e.textContent = text; return e; }
  function safe(u) { return /^(\/(?![\/\\])|https:\/\/)/.test(u || '') ? u : ''; }
  function link(href, text) { var a = el('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
  /* "2026-12-12 10:30:00" comes from the server in UTC+0 database time: show it in the viewer's own zone only when it has a zone; otherwise plain */
  function when(s) {
    if (!s) return '';
    var d = new Date(s.replace(' ', 'T') + 'Z');
    if (isNaN(d)) return s;
    return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function span(mins) {
    if (mins < 1) return 'under a minute';
    if (mins < 60) return mins + ' min';
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h < 48) return h + ' h' + (m ? ' ' + m + ' min' : '');
    return Math.floor(h / 24) + ' days ' + (h % 24) + ' h';
  }
  function fact(box, name, value) {
    if (!value) return;
    var p = el('p'); p.appendChild(el('strong', '', name + ': ')); p.appendChild(document.createTextNode(value)); box.appendChild(p);
  }

  function row(it) {
    var item = el('article', 'vh-item qh-item');
    var pic = safe(it.url) ? link(it.url, '') : el('span');
    pic.className = 'vh-pic'; pic.title = 'Open the full picture';
    var img = new Image(); img.loading = 'lazy'; img.decoding = 'async'; img.alt = it.alt || it.title || 'Photograph';
    img.src = safe(it.thumb) || safe(it.url);
    img.onerror = function () { pic.classList.add('vh-broken'); pic.textContent = 'No picture'; };
    pic.appendChild(img); item.appendChild(pic);

    var body = el('div', 'vh-body');
    var h = el('h2', '', it.title || 'Untitled');
    h.appendChild(el('span', 'qh-badge qh-' + it.status, it.status === 'pending' ? 'Waiting' : it.status === 'approved' ? 'Approved' : 'Rejected'));
    if (it.curated) h.appendChild(el('span', 'qh-badge qh-cur', 'Curated'));
    body.appendChild(h);

    var f = el('p', 'vh-facts');
    var facts = ['ID ' + it.id];
    if (it.uid) facts.push('UID ' + it.uid);
    facts.push((it.owner || it.user) + (it.user ? ' (@' + it.user + ', user ' + it.user_id + ')' : ''));
    if (it.lane) facts.push('Lane: ' + it.lane);
    facts.forEach(function (t) { f.appendChild(el('span', '', t)); });
    body.appendChild(f);

    var t = el('p', 'qh-times');
    t.appendChild(el('span', '', 'Uploaded ' + when(it.submitted)));
    if (it.decided) t.appendChild(el('span', '', (it.status === 'approved' ? 'Approved ' : 'Rejected ') + when(it.decided) + (it.by ? ' by ' + it.by : '')));
    t.appendChild(el('span', 'qh-wait', (it.decided ? 'Wait ' : 'Waiting ') + span(it.wait_min)));
    body.appendChild(t);

    if (it.note) { var n = el('p', 'qh-note'); n.appendChild(el('strong', '', '* Rejection note: ')); n.appendChild(document.createTextNode(it.note)); body.appendChild(n); }

    var det = el('details'); det.appendChild(el('summary', '', 'Tags, categories and texts'));
    var box = el('div', 'vh-texts');
    fact(box, 'Categories', (it.categories || []).join(', '));
    fact(box, 'Tags', (it.tags || []).join(', '));
    fact(box, 'Alt text', it.alt);
    fact(box, 'Visual summary', it.summary);
    if (!box.firstChild) box.appendChild(el('p', '', 'Nothing saved yet.'));
    det.appendChild(box); body.appendChild(det);

    var act = el('p', 'vh-links');
    if (safe(it.page)) act.appendChild(link(it.page, 'Open the page'));
    if (it.user) act.appendChild(link('/@' + encodeURIComponent(it.user), 'Open the profile'));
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
    fetch('admin_queue_history?' + p.toString(), { credentials: 'same-origin' }).then(function (r) {
      return r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok: 0, error: 'Server error ' + r.status + '. Look at the PHP error log.' }; } });
    }).then(function (d) {
      if (mine !== run) return;
      loading = false;
      if (!d.ok) { count.textContent = d.error || 'Could not load.'; more.hidden = false; more.textContent = 'Try again'; hasMore = false; return; }
      page = d.page; hasMore = d.more;
      count.textContent = d.total ? d.total + (d.total === 1 ? ' photograph' : ' photographs') : 'Nothing found.';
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
    history.replaceState(null, '', 'admin_queue_history' + (s ? '?' + s : ''));
    load();
  }

  function loadStats() {
    fetch('admin_queue_history?ajax=1&stats=1', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      var s = d && d.stats; if (!s || s.pending === undefined) return;
      var parts = [['Waiting now', s.pending || 0], ['Approved, last 7 days', s.ok7 || 0], ['Rejected, last 7 days', s.no7 || 0],
        ['Average wait, last 7 days', s.avg_min === null || s.avg_min === undefined ? 'no data' : span(Math.round(s.avg_min))]];
      stats.textContent = '';
      parts.forEach(function (x) { var b = el('div', 'qh-stat'); b.appendChild(el('b', '', String(x[1]))); b.appendChild(el('small', '', x[0])); stats.appendChild(b); });
    }).catch(function () {});
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); restart(); });
  $('qhQ').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(restart, 450); });
  ['qhBy', 'qhStatus', 'qhSort', 'qhFrom', 'qhTo', 'qhCur'].forEach(function (id) { $(id).addEventListener('change', restart); });
  more.addEventListener('click', load);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { near = entries[0].isIntersecting; if (near && hasMore) load(); }, { rootMargin: '500px' }).observe(document.querySelector('.vh-foot'));
  }
  loadStats(); restart();
})();
