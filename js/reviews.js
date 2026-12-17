/* https://cdn.photozonegraphy.com/js/reviews.js
 * Reviews page: balanced multi-column feed, search + sort, infinite scroll,
 * a thread drawer with a lazily loaded reply tree, and the write/edit forms.
 * All review HTML comes from the server (reviews_render.php); this file only
 * inserts it and wires up actions. */
(function () {
  'use strict';
  var CFG = window.PZG_REVIEWS;
  if (!CFG) return;

  var AJAX = 'reviews_ajax';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var feed = $('#reviewsFeed');
  var moreWrap = $('#loadMoreWrap');
  var moreBtn = $('#loadMoreBtn');
  var sentinel = $('#feedSentinel');
  var emptyEl = $('#emptyState');
  var sortSel = $('#sortSelect');
  var searchIn = $('#searchInput');
  var filterForm = $('#filterForm');
  var countEl = $('#filterCount');
  var formArea = $('#formArea');
  var toastEl = $('#toast');

  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var toastTimer;
  function toast(msg, isError) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3600);
  }

  function toFormData(obj) {
    var fd = new FormData();
    Object.keys(obj || {}).forEach(function (k) { if (obj[k] != null) fd.append(k, obj[k]); });
    return fd;
  }

  /* One place for every request. Always resolves to an object with .ok */
  function api(method, action, data) {
    var url = AJAX, opts = { credentials: 'same-origin', headers: { 'Accept': 'application/json' } };
    if (method === 'GET') {
      var p = new URLSearchParams(data || {});
      p.set('action', action);
      url += '?' + p.toString();
    } else {
      var fd = data instanceof FormData ? data : toFormData(data);
      fd.set('action', action);
      fd.set('csrf_token', CFG.csrf);
      opts.method = 'POST';
      opts.body = fd;
    }
    return fetch(url, opts)
      .then(function (r) {
        return r.text().then(function (t) {
          try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'Server error (' + r.status + '). Please try again.' }; }
        });
      })
      .catch(function () { return { ok: false, error: 'Network error. Please check your connection.' }; });
  }

  function nodes(html) {
    var t = document.createElement('template');
    t.innerHTML = html || '';
    return Array.prototype.slice.call(t.content.children);
  }

  function child(node, cls) {
    for (var i = 0; i < node.children.length; i++) if (node.children[i].classList.contains(cls)) return node.children[i];
    return null;
  }

  /* ───────────── Balanced columns ─────────────
   * Each new card goes to the currently shortest column, so cards never move
   * between columns once placed (infinite scroll stays stable) and short cards
   * fill the gaps that tall ones leave. */
  var Masonry = (function () {
    var GAP = 16, MIN = 340, MAXCOLS = 3;
    var cards = [], cols = [], n = 0;

    function count() {
      var w = feed.clientWidth || (feed.parentNode && feed.parentNode.clientWidth) || 0;
      return Math.max(1, Math.min(MAXCOLS, Math.floor((w + GAP) / (MIN + GAP))));
    }
    function build(num) {
      feed.textContent = '';
      cols = [];
      for (var i = 0; i < num; i++) {
        var c = document.createElement('div');
        c.className = 'rv-col';
        feed.appendChild(c);
        cols.push(c);
      }
      n = num;
    }
    function shortest() {
      var best = cols[0], h = best.offsetHeight;
      for (var i = 1; i < cols.length; i++) {
        var ch = cols[i].offsetHeight;
        if (ch < h) { best = cols[i]; h = ch; }
      }
      return best;
    }
    function place(list) { list.forEach(function (c) { shortest().appendChild(c); }); }

    return {
      init: function () {
        cards = $$('.review-card', feed);
        feed.classList.add('is-masonry');
        build(count());
        place(cards);
        window.addEventListener('resize', debounce(function () {
          if (count() !== n) { build(count()); place(cards); }
        }, 150));
      },
      reset: function (list) { cards = list.slice(); build(count()); place(cards); },
      add: function (list) { cards = cards.concat(list); place(list); },
      size: function () { return cards.length; }
    };
  })();

  /* ───────────── Feed: load, search, sort ───────────── */
  var state = { sort: CFG.sort, q: CFG.q, offset: CFG.nextOffset, hasMore: CFG.hasMore, loading: false, seq: 0 };
  var seen = {};
  $$('.review-card', feed).forEach(function (c) { seen[c.dataset.reviewId] = true; });

  function setCount(total) { if (countEl) countEl.textContent = total.toLocaleString() + (total === 1 ? ' review' : ' reviews'); }
  function syncMore() { moreWrap.hidden = !state.hasMore; }

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.sort !== 'recommended') p.set('sort', state.sort);
    if (state.q) p.set('q', state.q);
    var s = p.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) { }
  }

  function loadList(reset) {
    if (!reset && (state.loading || !state.hasMore)) return;
    var seq = ++state.seq;
    state.loading = true;
    if (reset) feed.classList.add('is-loading');
    moreBtn.disabled = true;
    moreBtn.textContent = 'Loading…';
    api('GET', 'list', { sort: state.sort, q: state.q, offset: reset ? 0 : state.offset }).then(function (d) {
      if (seq !== state.seq) return;                 // a newer request replaced this one
      state.loading = false;
      feed.classList.remove('is-loading');
      moreBtn.disabled = false;
      moreBtn.textContent = 'Load more reviews';
      if (!d.ok) { toast(d.error || 'Could not load reviews.', true); return; }
      var els = nodes(d.html);
      if (reset) {
        seen = {};
        els = els.filter(function (el) { seen[el.dataset.reviewId] = true; return true; });
        Masonry.reset(els);
      } else {
        els = els.filter(function (el) { if (seen[el.dataset.reviewId]) return false; seen[el.dataset.reviewId] = true; return true; });
        Masonry.add(els);
      }
      state.offset = d.next_offset;
      state.hasMore = d.has_more;
      syncMore();
      setCount(d.total);
      emptyEl.hidden = Masonry.size() > 0;
      if (reset) syncUrl();
    });
  }

  if (feed) {
    Masonry.init();
    syncMore();
    moreBtn.addEventListener('click', function () { loadList(false); });
    if ('IntersectionObserver' in window && sentinel) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) loadList(false);
      }, { rootMargin: '700px 0px' }).observe(sentinel);
    }
    sortSel.addEventListener('change', function () { state.sort = sortSel.value; loadList(true); });
    var onSearch = debounce(function () {
      var v = searchIn.value.trim();
      if (v === state.q) return;
      state.q = v;
      loadList(true);
    }, 350);
    searchIn.addEventListener('input', onSearch);
    filterForm.addEventListener('submit', function (e) { e.preventDefault(); state.q = searchIn.value.trim(); loadList(true); });
  }

  /* ───────────── Read more (cards, previews, replies) ───────────── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.tx-toggle');
    if (!b) return;
    var box = b.parentNode;
    var s = $('.tx-short', box), f = $('.tx-full', box);
    var open = f.hidden;
    s.hidden = open;
    f.hidden = !open;
    b.textContent = open ? 'Show less' : 'Read more';
  });

  /* ───────────── Thread drawer ───────────── */
  var Drawer = (function () {
    var ov = $('#thOv'), dr = $('#thDrawer'), bodyEl = $('#thBody'), closeBtn = $('#thClose');
    var current = 0, lastFocus = null, observer = null;

    function setHash(id, replyId) {
      try { history.replaceState(null, '', location.pathname + location.search + '#review-' + id + (replyId ? '-reply-' + replyId : '')); } catch (e) { }
    }
    function clearHash() {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    }
    function listEl() { return $('#thList', dr); }

    function appendNodes(container, html, prepend) {
      var els = nodes(html);
      if (prepend) els.reverse();
      els.forEach(function (el) {
        if (el.id && $('#' + el.id, dr)) return;      // already on screen
        if (prepend) container.insertBefore(el, container.firstChild);
        else container.appendChild(el);
      });
    }

    /* top-level replies: auto-load when the end of the list scrolls into view */
    function stopObserver() { if (observer) { observer.disconnect(); observer = null; } }
    function watchEnd() {
      stopObserver();
      var s = $('#thSentinel', dr);
      if (!s || !('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver(function (en) { if (en[0].isIntersecting) loadMoreRoots(); }, { root: dr, rootMargin: '300px' });
      observer.observe(s);
    }

    function loadMoreRoots() {
      var list = listEl();
      if (!list || list.dataset.busy === '1' || list.dataset.done === '1') return;
      var btn = $('.js-th-more', dr);
      list.dataset.busy = '1';
      if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
      api('GET', 'replies', { review_id: current, parent_id: 0, offset: list.dataset.next || 0, focus: list.dataset.focus || 0 }).then(function (d) {
        list.dataset.busy = '0';
        if (btn) { btn.disabled = false; btn.textContent = 'Load more replies'; }
        if (!d.ok) { toast(d.error || 'Could not load replies.', true); return; }
        appendNodes(list, d.html);
        list.dataset.next = d.next_offset;
        if (d.has_more) { if (btn) btn.hidden = false; watchEnd(); }
        else { list.dataset.done = '1'; if (btn) btn.hidden = true; stopObserver(); }
      });
    }

    /* children of one reply, loaded on demand */
    function loadChildren(node, focusId) {
      var btn = child(node, 'rp-expand'), box = child(node, 'rp-children');
      if (!box || box.dataset.busy === '1') return Promise.resolve();
      if (focusId) box.dataset.focus = focusId;
      box.dataset.busy = '1';
      if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
      return api('GET', 'replies', { review_id: current, parent_id: node.dataset.replyId, offset: box.dataset.next || 0, focus: box.dataset.focus || 0 }).then(function (d) {
        box.dataset.busy = '0';
        if (!d.ok) {
          toast(d.error || 'Could not load replies.', true);
          if (btn) { btn.disabled = false; btn.textContent = 'Show replies'; }
          return;
        }
        appendNodes(box, d.html);
        box.dataset.next = d.next_offset;
        if (btn) {
          if (d.has_more) { btn.disabled = false; btn.textContent = 'Show ' + plural(d.total - d.next_offset, 'more reply', 'more replies'); }
          else btn.remove();
        }
      });
    }

    function focusNode(id, expand) {
      var node = $('#reply-' + id, dr);
      if (!node) return;
      node.classList.add('is-focus');
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (expand) loadChildren(node);
    }

    function expandPath(path, i) {
      var node = $('#reply-' + path[i], dr);
      if (!node) return;
      if (i === path.length - 1) { focusNode(path[i], false); return; }
      loadChildren(node, path[i + 1]).then(function () { expandPath(path, i + 1); });
    }

    function open(id, o) {
      o = o || {};
      current = id;
      lastFocus = document.activeElement;
      bodyEl.innerHTML = '<p class="dr-loading">Loading…</p>';
      dr.classList.add('on');
      ov.classList.add('on');
      dr.setAttribute('aria-hidden', 'false');
      document.body.classList.add('dr-open');
      closeBtn.focus();
      setHash(id, o.focus && !o.expand ? o.focus : 0);

      api('GET', 'thread', { id: id, focus: o.focus || 0 }).then(function (d) {
        if (current !== id) return;
        if (!d.ok) { bodyEl.innerHTML = '<p class="dr-loading">' + esc(d.error || 'This review could not be loaded.') + '</p>'; return; }
        bodyEl.innerHTML = d.head
          + '<h3 class="th-title">Replies</h3>'
          + '<div class="th-list" id="thList" data-next="' + d.next_offset + '" data-focus="' + (d.focus_root || 0) + '">' + d.html + '</div>'
          + (d.total === 0 ? '<p class="muted th-empty" id="thEmpty">No replies yet. Be the first to reply.</p>' : '')
          + '<div class="th-foot"><button type="button" class="btn-out js-th-more"' + (d.has_more ? '' : ' hidden') + '>Load more replies</button><div id="thSentinel"></div></div>';
        if (d.has_more) watchEnd();
        var ta = $('#thTopText', dr);
        if (ta) {
          var cnt = $('#thTopCount', dr), max = ta.maxLength;
          ta.addEventListener('input', function () { cnt.textContent = ta.value.length + ' / ' + max; });
        }
        if (o.compose && ta) ta.focus();
        if (d.path && d.path.length > 1) expandPath(d.path, 0);
        else if (d.path && d.path.length === 1) focusNode(d.path[0], !!o.expand);
      });
    }

    function close() {
      if (!current) return;
      current = 0;
      stopObserver();
      dr.classList.remove('on');
      ov.classList.remove('on');
      dr.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('dr-open');
      clearHash();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    /* replies: post, toggle form, delete */
    function toggleForm(node) {
      var f = node.querySelector('.rp-form');
      if (!f) return;
      f.hidden = !f.hidden;
      if (!f.hidden) f.querySelector('textarea').focus();
    }

    function postNested(btn) {
      var node = btn.closest('.rp');
      var ta = node.querySelector('.rp-form textarea');
      var text = ta.value.trim();
      if (!text) return;
      btn.disabled = true;
      api('POST', 'reply', { review_id: current, parent_reply_id: node.dataset.replyId, body: text }).then(function (d) {
        btn.disabled = false;
        if (!d.ok) { toast(d.error || 'Could not post your reply.', true); return; }
        ta.value = '';
        node.querySelector('.rp-form').hidden = true;
        appendNodes(child(node, 'rp-children'), d.html, true);
        toast(d.message);
      });
    }

    function postTop(btn) {
      var ta = $('#thTopText', dr);
      var text = ta.value.trim();
      if (!text) return;
      btn.disabled = true;
      api('POST', 'reply', { review_id: current, body: text }).then(function (d) {
        btn.disabled = false;
        if (!d.ok) { toast(d.error || 'Could not post your reply.', true); return; }
        ta.value = '';
        var cnt = $('#thTopCount', dr); if (cnt) cnt.textContent = '0 / ' + ta.maxLength;
        var empty = $('#thEmpty', dr); if (empty) empty.remove();
        appendNodes(listEl(), d.html, true);
        toast(d.message);
      });
    }

    function deleteReply(btn) {
      var node = btn.closest('.rp');
      if (!confirm('Delete this reply? Replies under it will be hidden too.')) return;
      api('POST', 'delete_reply', { reply_id: node.dataset.replyId }).then(function (d) {
        if (!d.ok) { toast(d.error || 'Could not delete.', true); return; }
        node.remove();
        toast(d.message);
      });
    }

    dr.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('.js-th-more'))) { loadMoreRoots(); return; }
      if ((b = e.target.closest('.js-load-children'))) { loadChildren(b.closest('.rp')); return; }
      if ((b = e.target.closest('.js-reply-to'))) { toggleForm(b.closest('.rp')); return; }
      if ((b = e.target.closest('.js-cancel-reply'))) { b.closest('.rp-form').hidden = true; return; }
      if ((b = e.target.closest('.js-post-reply'))) { postNested(b); return; }
      if ((b = e.target.closest('.js-post-top'))) { postTop(b); return; }
      if ((b = e.target.closest('.js-del-reply'))) { deleteReply(b); return; }
    });
    ov.addEventListener('click', close);
    closeBtn.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) close(); });

    return { open: open, close: close };
  })();

  /* ───────────── Report a review or reply ───────────── */
  var REPORT_REASONS = [['spam', 'Spam or promotion'], ['harassment', 'Harassment or bullying'], ['hate_speech', 'Hate speech'], ['nudity', 'Sexual or explicit'], ['misleading', 'Fake or misleading'], ['self_harm', 'Self-harm'], ['other', 'Something else']];
  function openReport(kind, id) {
    if (!CFG.isLoggedIn) { toast('Please log in to report.', true); return; }
    var old = $('#pzgReportBox'); if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'pzgReportBox'; box.className = 'rpt-ov'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Report');
    box.innerHTML = '<div class="rpt-card"><h3>Report this ' + (kind === 'reply' ? 'reply' : 'review') + '</h3>' +
      '<p>Tell us what is wrong. Our team checks every report.</p><div class="rpt-list">' +
      REPORT_REASONS.map(function (r, i) { return '<label><input type="radio" name="rptReason" value="' + r[0] + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(r[1]) + '</label>'; }).join('') +
      '</div><textarea maxlength="500" placeholder="More details (optional)"></textarea>' +
      '<div class="rpt-act"><button type="button" class="btn-out rpt-x">Cancel</button><button type="button" class="btn-fill rpt-go">Send report</button></div></div>';
    document.body.appendChild(box);
    function close() { box.remove(); }
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.rpt-x')) close(); });
    $('.rpt-go', box).addEventListener('click', function () {
      var btn = this; btn.disabled = true;
      api('POST', 'report', { kind: kind, id: id, reason: ($('input[name=rptReason]:checked', box) || {}).value, notes: $('textarea', box).value }).then(function (d) {
        btn.disabled = false;
        if (!d.ok) { toast(d.error || 'Could not send the report.', true); return; }
        close(); toast(d.message || 'Thank you.');
      });
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.js-report');
    if (b) openReport(b.dataset.kind, parseInt(b.dataset.id, 10));
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('.js-open-thread');
    if (!b) return;
    var card = b.closest('.review-card');
    if (!card) return;
    var focus = parseInt(b.dataset.focus || '0', 10);
    Drawer.open(parseInt(card.dataset.reviewId, 10), {
      compose: b.dataset.compose === '1',
      focus: focus,
      expand: b.classList.contains('pv-sub')
    });
  });

  function openFromHash() {
    var m = /^#review-(\d+)(?:-reply-(\d+))?$/.exec(location.hash);
    if (m) Drawer.open(parseInt(m[1], 10), { focus: m[2] ? parseInt(m[2], 10) : 0 });
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* ───────────── Write form (2 steps) ───────────── */
  function initWriteForm() {
    var picker = $('#starPicker');
    if (!picker) return;
    var ratingInput = $('#ratingInput'), label = $('#starLabel'), next = $('#toStep2Btn'), back = $('#backToStep1Btn');
    var submit = $('#submitReviewBtn'), comment = $('#commentInput'), counter = $('#charCounter'), agree = $('#agreeTerms');
    var p1 = $('#wcPanel1'), p2 = $('#wcPanel2'), d1 = $('#stepDot1'), d2 = $('#stepDot2'), l1 = $('#stepLine1');
    var LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };
    var max = CFG.reviewLen || 2000;

    function paint(val) {
      $$('button', picker).forEach(function (b) { b.classList.toggle('active', parseInt(b.dataset.val, 10) <= val); });
      label.textContent = val > 0 ? LABELS[val] : 'Select a star to rate your experience';
      next.disabled = !(val > 0);
    }
    $$('button', picker).forEach(function (b) {
      b.addEventListener('click', function () { ratingInput.value = b.dataset.val; paint(parseInt(b.dataset.val, 10)); });
    });
    function step(n) {
      p1.classList.toggle('active', n === 1);
      p2.classList.toggle('active', n === 2);
      d1.classList.toggle('done', n === 2);
      d1.classList.toggle('current', n === 1);
      d2.classList.toggle('current', n === 2);
      l1.classList.toggle('done', n === 2);
      if (n === 2) comment.focus();
    }
    next.addEventListener('click', function () { step(2); });
    back.addEventListener('click', function () { step(1); });

    function refresh() {
      var len = comment.value.length;
      counter.textContent = len + ' / ' + max;
      counter.className = 'char-counter' + (len > max * 0.9 ? ' over' : (len > max * 0.75 ? ' warn' : ''));
      submit.disabled = !(len > 0 && parseInt(ratingInput.value, 10) > 0 && agree.checked);
    }
    comment.addEventListener('input', refresh);
    agree.addEventListener('change', refresh);

    $('#reviewForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submit.disabled = true;
      api('POST', 'submit', new FormData(this)).then(function (d) {
        if (d.ok) { toast(d.message); if (d.panel_html) formArea.innerHTML = d.panel_html; return; }
        if (d.error === 'already_reviewed' && d.panel_html) { formArea.innerHTML = d.panel_html; toast(d.message, true); return; }
        toast(d.error || 'Something went wrong.', true);
        submit.disabled = false;
      });
    });
  }
  initWriteForm();

  /* ───────────── My review panel (edit, delete, restore, city) ───────────── */
  formArea.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('.js-my-edit'))) {
      var f = $('.my-edit', formArea);
      f.hidden = false;
      $('textarea', f).focus();
      return;
    }
    if ((b = e.target.closest('.js-my-cancel'))) { $('.my-edit', formArea).hidden = true; return; }
    if ((b = e.target.closest('.js-my-save'))) {
      var form = b.closest('.my-edit');
      var text = $('textarea', form).value.trim();
      if (!text) return;
      b.disabled = true;
      api('POST', 'edit', { review_id: form.dataset.reviewId, comment: text }).then(function (d) {
        b.disabled = false;
        if (!d.ok) { toast(d.error || 'Could not save.', true); return; }
        toast(d.message);
        if (d.panel_html) formArea.innerHTML = d.panel_html;
      });
      return;
    }
    if ((b = e.target.closest('.js-my-delete'))) {
      if (!confirm('Delete your review? You can restore it later.')) return;
      api('POST', 'delete', { review_id: b.dataset.reviewId }).then(function (d) {
        if (!d.ok) { toast(d.error || 'Could not delete.', true); return; }
        toast(d.message);
        if (d.panel_html) formArea.innerHTML = d.panel_html;
      });
      return;
    }
    if ((b = e.target.closest('.js-my-restore'))) {
      api('POST', 'restore', { review_id: b.dataset.reviewId }).then(function (d) {
        if (!d.ok) { toast(d.error || 'Could not restore.', true); return; }
        toast(d.message);
        if (d.panel_html) formArea.innerHTML = d.panel_html;
      });
    }
  });

})();