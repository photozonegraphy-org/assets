(function () {
  'use strict';
  const CFG = window.PZG_CONTACT_CONFIG || {};
  const TOPICS_URL = CFG.topicsUrl || 'contact-topics-lookup';

  /* ── Rain canvas background ── */
  (function () {
    const cv = document.getElementById('rainCanvas');
    if (!cv) return;
    const cx = cv.getContext('2d');
    let W, H, drops = [];
    function resize() { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', () => { resize(); init(); });
    function init() {
      drops = [];
      const n = Math.floor(W / 14);
      for (let i = 0; i < n; i++) drops.push({
        x: Math.random() * W, y: Math.random() * H,
        len: Math.random() * 13 + 5, spd: Math.random() * 1.8 + 1.2,
        op: Math.random() * 0.18 + 0.04, w: Math.random() * 0.8 + 0.2,
      });
    }
    init();
    function frame() {
      cx.clearRect(0, 0, W, H);
      drops.forEach(d => {
        const g = cx.createLinearGradient(d.x, d.y, d.x + 1.2, d.y + d.len);
        g.addColorStop(0, 'rgba(29,61,92,0)');
        g.addColorStop(1, `rgba(29,61,92,${d.op})`);
        cx.beginPath(); cx.strokeStyle = g; cx.lineWidth = d.w;
        cx.moveTo(d.x, d.y); cx.lineTo(d.x + 1.2, d.y + d.len); cx.stroke();
        d.y += d.spd;
        if (d.y > H + d.len) { d.y = -d.len; d.x = Math.random() * W; }
      });
      requestAnimationFrame(frame);
    }
    frame();
  })();

  /* ── Reveal-on-scroll ── */
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  function observeReveals(root) {
    (root || document).querySelectorAll('.reveal:not(.visible)').forEach(r => obs.observe(r));
  }
  observeReveals(document);

  if (CFG.formSuccess) {
    (function () {
      const t = document.getElementById('toast');
      if (!t) return;
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 4500);
      history.replaceState(null, '', 'contact');
    })();
  }

  /* ══ TAB SWITCHER ══ */
  const tabBtnForm = document.getElementById('tabBtnForm');
  const tabBtnHelp = document.getElementById('tabBtnHelp');
  const viewForm = document.getElementById('viewForm');
  const viewHelp = document.getElementById('viewHelp');

  function switchTab(view, opts) {
    opts = opts || {};
    const toHelp = view === 'help';
    if (tabBtnForm) { tabBtnForm.classList.toggle('active', !toHelp); tabBtnForm.setAttribute('aria-selected', String(!toHelp)); }
    if (tabBtnHelp) { tabBtnHelp.classList.toggle('active', toHelp); tabBtnHelp.setAttribute('aria-selected', String(toHelp)); }
    if (viewForm) viewForm.classList.toggle('active', !toHelp);
    if (viewHelp) viewHelp.classList.toggle('active', toHelp);

    if (!opts.skipHash) {
      const hash = '#' + view;
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }
    observeReveals(toHelp ? viewHelp : viewForm);
    if (!opts.skipScroll) {
      const anchor = document.getElementById('contact-anchor');
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (tabBtnForm) tabBtnForm.addEventListener('click', () => switchTab('form'));
  if (tabBtnHelp) tabBtnHelp.addEventListener('click', () => switchTab('help'));

  document.querySelectorAll('[data-switch-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-switch-tab')));
  });

  function applyHash(skipScroll) {
    const h = (location.hash || '').replace('#', '');
    if (h === 'help' || h === 'form') {
      switchTab(h, { skipHash: true, skipScroll: !!skipScroll });
    }
  }
  applyHash(true);
  window.addEventListener('hashchange', () => applyHash(false));

  /* ── FAQ toggles inside sectioned help view ── */
  window.toggleHelpFaq = function (i) {
    const item = document.getElementById('hfi-' + i);
    if (!item) return;
    const btn = item.querySelector('.faq-btn');
    const open = item.classList.contains('open');
    if (!open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    else { item.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  };

  /* ══ HELP TOC — scrollspy + mobile drawer ══ */
  function scrollToSection(targetId) {
    const sec = document.getElementById(targetId);
    if (!sec) return;
    const navH = 78;
    const top = sec.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  document.querySelectorAll('.help-toc-link[data-target]').forEach(link => {
    link.addEventListener('click', () => {
      scrollToSection(link.getAttribute('data-target'));
      closeDrawer();
    });
  });

  (function scrollSpy() {
    const links = Array.from(document.querySelectorAll('.help-toc .help-toc-link[data-target]'));
    if (!links.length) return;
    const sections = links.map(l => ({ link: l, el: document.getElementById(l.getAttribute('data-target')) })).filter(x => x.el);
    let ticking = false;
    function update() {
      const navH = 96;
      let current = sections[0];
      for (const s of sections) {
        if (s.el.getBoundingClientRect().top <= navH) current = s;
      }
      links.forEach(l => l.classList.remove('active'));
      if (current) current.link.classList.add('active');
      ticking = false;
    }
    window.addEventListener('scroll', () => {
      if (viewHelp && !viewHelp.classList.contains('active')) return;
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  })();

  const helpTocTrigger = document.getElementById('helpTocTrigger');
  const helpDrawer = document.getElementById('helpDrawer');
  const helpDrawerOverlay = document.getElementById('helpDrawerOverlay');
  const helpDrawerClose = document.getElementById('helpDrawerClose');

  function openDrawer() {
    if (!helpDrawer) return;
    helpDrawer.classList.add('open');
    helpDrawerOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    if (!helpDrawer) return;
    helpDrawer.classList.remove('open');
    helpDrawerOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  if (helpTocTrigger) helpTocTrigger.addEventListener('click', openDrawer);
  if (helpDrawerClose) helpDrawerClose.addEventListener('click', closeDrawer);
  if (helpDrawerOverlay) helpDrawerOverlay.addEventListener('click', closeDrawer);

  /* ── Identity switch ── */
  const identitySwitchBtn = document.getElementById('identitySwitchBtn');
  const identityAltFields = document.getElementById('identityAltFields');
  const identityBlock = document.getElementById('identityBlock');
  const submitAsOtherField = document.getElementById('submitAsOtherField');
  const altFullName = document.getElementById('alt_full_name');
  const altEmail = document.getElementById('alt_email');
  let usingAltIdentity = false;

  if (identitySwitchBtn) {
    identitySwitchBtn.addEventListener('click', () => {
      usingAltIdentity = !usingAltIdentity;
      identityAltFields.style.display = usingAltIdentity ? 'flex' : 'none';
      submitAsOtherField.value = usingAltIdentity ? '1' : '0';
      identitySwitchBtn.textContent = usingAltIdentity
        ? 'Use my account details instead'
        : 'Submit from a different email instead';
      if (identityBlock) identityBlock.classList.toggle('dim', usingAltIdentity);
      if (usingAltIdentity) {
        altFullName.setAttribute('required', 'required');
        altEmail.setAttribute('required', 'required');
      } else {
        altFullName.removeAttribute('required');
        altEmail.removeAttribute('required');
      }
    });
  }

  /* ══ Topic / Subtopic cascading pickers ══
     Subtopic <select> is always visible, disabled/"locked" until a topic
     is picked. Re-selecting the blank "Choose a subtopic…" option clears
     only what THIS script auto-filled into subject/message (tracked via
     lastAutoSubject/lastAutoMessage), never text the user typed. */
  const topicSelect = document.getElementById('topic_select');
  const topicIdField = document.getElementById('topic_id_field');
  const subtopicSelect = document.getElementById('subtopic_select');
  const subtopicIdField = document.getElementById('subtopic_id_field');
  const subtopicLockMsg = document.getElementById('subtopicLockMsg');
  const subjectField = document.getElementById('subject');
  const messageField = document.getElementById('message');

  let subtopicCache = [];
  let userEditedSubject = false;
  let userEditedMessage = false;
  let lastAutoSubject = null;
  let lastAutoMessage = null;

  if (subjectField) subjectField.addEventListener('input', () => { userEditedSubject = true; });
  if (messageField) messageField.addEventListener('input', () => { userEditedMessage = true; });

  function lockSubtopic(message) {
    if (!subtopicSelect) return;
    subtopicSelect.disabled = true;
    subtopicSelect.classList.add('locked');
    subtopicSelect.innerHTML = '<option value="">' + (message || 'Choose a topic first…') + '</option>';
    subtopicIdField.value = '';
    if (subtopicLockMsg) subtopicLockMsg.classList.add('show');
  }
  function unlockSubtopic() {
    if (!subtopicSelect) return;
    subtopicSelect.disabled = false;
    subtopicSelect.classList.remove('locked');
    if (subtopicLockMsg) subtopicLockMsg.classList.remove('show');
  }

  function clearAutoFilledFields() {
    if (subjectField && lastAutoSubject !== null && subjectField.value === lastAutoSubject) {
      subjectField.value = '';
      userEditedSubject = false;
    }
    if (messageField && lastAutoMessage !== null && messageField.value === lastAutoMessage) {
      messageField.value = '';
      userEditedMessage = false;
    }
    lastAutoSubject = null;
    lastAutoMessage = null;
  }

  const quickHelp = document.getElementById('quickHelp');
  const quickHelpText = document.getElementById('quickHelpText');
  const quickHelpMore = document.getElementById('quickHelpMore');
  const topicFaqHints = CFG.topicFaqHints || {};
  const QUICK_HELP_PREVIEW_LEN = 220;
  let quickHelpFullText = '';
  let quickHelpExpanded = false;

  function renderQuickHelp() {
    if (!quickHelpText) return;
    if (quickHelpExpanded || quickHelpFullText.length <= QUICK_HELP_PREVIEW_LEN) {
      quickHelpText.textContent = quickHelpFullText;
      quickHelpMore.style.display = 'none';
    } else {
      quickHelpText.textContent = quickHelpFullText.slice(0, QUICK_HELP_PREVIEW_LEN).trim() + '…';
      quickHelpMore.style.display = 'inline-block';
      quickHelpMore.textContent = 'Read more';
    }
  }

  if (quickHelpMore) {
    quickHelpMore.addEventListener('click', () => {
      quickHelpExpanded = !quickHelpExpanded;
      if (quickHelpExpanded) {
        quickHelpText.textContent = quickHelpFullText;
        quickHelpMore.textContent = 'Show less';
      } else {
        renderQuickHelp();
      }
    });
  }

  function showQuickHelp(topicId) {
    const hint = topicFaqHints[topicId];
    if (quickHelp && hint) {
      quickHelpFullText = hint;
      quickHelpExpanded = false;
      renderQuickHelp();
      quickHelp.style.display = 'block';
    } else if (quickHelp) {
      quickHelp.style.display = 'none';
    }
  }

  if (topicSelect) {
    topicSelect.addEventListener('change', function () {
      const topicId = this.value;
      topicIdField.value = topicId;
      showQuickHelp(topicId);
      clearAutoFilledFields();

      if (!topicId) {
        lockSubtopic('Choose a topic first…');
        return;
      }

      lockSubtopic('Loading…');
      fetch(TOPICS_URL + '?list=subtopics&topic_id=' + encodeURIComponent(topicId))
        .then(r => r.json())
        .then(data => {
          subtopicCache = (data.ok && data.subtopics) ? data.subtopics : [];
          if (!subtopicCache.length) {
            lockSubtopic('No subtopics for this topic');
            return;
          }
          subtopicSelect.innerHTML = '<option value="">Choose a subtopic…</option>' +
            subtopicCache.map(st => `<option value="${st.id}">${escHtml(st.name)}</option>`).join('');
          unlockSubtopic();
        })
        .catch(() => {
          lockSubtopic('Could not load — try again');
        });
    });
  }

  if (subtopicSelect) {
    subtopicSelect.addEventListener('change', function () {
      const stId = this.value;
      subtopicIdField.value = stId;

      if (!stId) {
        clearAutoFilledFields();
        return;
      }

      const st = subtopicCache.find(s => String(s.id) === String(stId));
      if (!st) return;

      if (!userEditedSubject && st.subject_template) {
        subjectField.value = st.subject_template;
        lastAutoSubject = st.subject_template;
      }
      if (!userEditedMessage && st.message_template) {
        messageField.value = st.message_template;
        lastAutoMessage = st.message_template;
      }
    });
  }

  function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s ?? '';
    return d.innerHTML;
  }

  /* ── Client-side validation before submit ── */
  const cForm = document.getElementById('cForm');
  if (cForm) {
    cForm.addEventListener('submit', function (e) {
      const usingAlt = submitAsOtherField && submitAsOtherField.value === '1';
      const notLoggedIn = !CFG.isLoggedIn;

      let name = '', email = '';
      if (notLoggedIn) {
        name = (this.full_name.value || '').trim();
        email = (this.email.value || '').trim();
      } else if (usingAlt) {
        name = (altFullName.value || '').trim();
        email = (altEmail.value || '').trim();
      } else {
        name = 'ok'; email = 'ok@ok.com';
      }

      const msg = this.message.value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !email || !msg || !emailOk) {
        e.preventDefault();
        const t = document.getElementById('toast');
        document.getElementById('toastText').textContent = 'Please fill in all required fields correctly.';
        t.classList.add('err', 'show');
        setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.classList.remove('err'), 400); }, 3500);
        return;
      }
      const b = document.getElementById('submitBtn');
      b.disabled = true;
      b.querySelector('span').textContent = 'Sending\u2026';
    });
  }

  /* ══ GLOBAL HELP SEARCH — fuzzy, typo-tolerant, ranked ══ */
  const helpSearchInput = document.getElementById('helpSearchInput');
  const helpSearchClear = document.getElementById('helpSearchClear');
  const helpSearchResults = document.getElementById('helpSearchResults');
  const helpSearchStats = document.getElementById('helpSearchStats');
  const helpSectionsEl = document.getElementById('helpSections');
  const ALL_FAQS = CFG.allFaqs || [];

  function tokenize(str) {
    return (str.toLowerCase().match(/[a-z0-9']+/g) || []);
  }

  const FAQ_WORD_CACHE = ALL_FAQS.map(f => ({
    qWords: tokenize(f.q),
    aWords: tokenize(f.a),
  }));

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (al === 0) return bl;
    if (bl === 0) return al;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= bl; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      [prev, curr] = [curr, prev];
    }
    return prev[bl];
  }

  function bestWordScore(queryWord, targetWords) {
    let best = 0;
    for (const w of targetWords) {
      if (w === queryWord) return 1;
      if (w.startsWith(queryWord) || queryWord.startsWith(w)) { best = Math.max(best, 0.92); continue; }
      if (w.includes(queryWord)) { best = Math.max(best, 0.85); continue; }
      const maxLen = Math.max(w.length, queryWord.length);
      if (maxLen < 3) continue;
      const dist = levenshtein(queryWord, w);
      const allowed = maxLen <= 4 ? 1 : (maxLen <= 7 ? 2 : 3);
      if (dist <= allowed) {
        const score = 0.78 * (1 - dist / (maxLen + 1));
        best = Math.max(best, score);
      }
    }
    return best;
  }

  function scoreFaqFuzzy(faqIdx, queryWords) {
    const cache = FAQ_WORD_CACHE[faqIdx];
    let score = 0;
    let anyMatch = false;
    queryWords.forEach(qw => {
      const qScore = bestWordScore(qw, cache.qWords);
      const aScore = bestWordScore(qw, cache.aWords);
      const wordBest = Math.max(qScore * 3, aScore * 1);
      if (wordBest > 0.35) anyMatch = true;
      score += wordBest;
    });
    return anyMatch ? score : 0;
  }

  function highlight(text, queryWords) {
    let out = escHtml(text);
    const textWords = Array.from(new Set(tokenize(text)));
    queryWords.forEach(qw => {
      if (!qw) return;
      let bestWord = null, bestScore = 0;
      textWords.forEach(tw => {
        const s = bestWordScore(qw, [tw]);
        if (s > bestScore) { bestScore = s; bestWord = tw; }
      });
      const toHighlight = bestScore >= 0.6 ? bestWord : qw;
      if (!toHighlight) return;
      const re = new RegExp('(' + toHighlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  function findSectionForIndex(idx) {
    const sections = CFG.helpSections || [];
    for (const s of sections) {
      if (s.items && s.items.includes(idx)) return s.key;
    }
    return null;
  }
  function sectionLabelFor(key) {
    const sections = CFG.helpSections || [];
    const s = sections.find(s => s.key === key);
    return s ? s.label : 'General';
  }

  function runHelpSearch(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      helpSearchResults.style.display = 'none';
      helpSearchResults.innerHTML = '';
      helpSearchStats.textContent = '';
      helpSearchClear.classList.remove('visible');
      if (helpSectionsEl) helpSectionsEl.style.display = '';
      return;
    }
    helpSearchClear.classList.add('visible');
    if (helpSectionsEl) helpSectionsEl.style.display = 'none';

    const queryWords = tokenize(q).filter(w => w.length > 1);
    if (!queryWords.length) {
      helpSearchResults.style.display = 'block';
      helpSearchResults.innerHTML = '<div class="help-search-empty">Keep typing…</div>';
      helpSearchStats.textContent = '';
      return;
    }

    const scored = ALL_FAQS
      .map((f, idx) => ({ f, idx, score: scoreFaqFuzzy(idx, queryWords) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    helpSearchResults.style.display = 'block';
    helpSearchStats.textContent = scored.length
      ? `${scored.length} result${scored.length !== 1 ? 's' : ''} for "${query.trim()}"`
      : '';

    if (!scored.length) {
      helpSearchResults.innerHTML = '<div class="help-search-empty">No matching topics found. Try different words, or send us a message directly.</div>';
      return;
    }

    helpSearchResults.innerHTML = scored.map(x => {
      const sectionKey = findSectionForIndex(x.idx);
      const sectionLabel = sectionKey ? sectionLabelFor(sectionKey) : 'General';
      return `
        <div class="help-search-result-item" data-jump-idx="${x.idx}" data-jump-section="${sectionKey || ''}">
          <div class="hsr-section">${escHtml(sectionLabel)}</div>
          <div class="hsr-q">${highlight(x.f.q, queryWords)}</div>
          <div class="hsr-a">${highlight(x.f.a.slice(0, 160), queryWords)}${x.f.a.length > 160 ? '…' : ''}</div>
        </div>`;
    }).join('');
  }

  if (helpSearchInput) {
    let searchTimer = null;
    helpSearchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      const val = this.value;
      searchTimer = setTimeout(() => runHelpSearch(val), 160);
    });
  }
  if (helpSearchClear) {
    helpSearchClear.addEventListener('click', () => {
      helpSearchInput.value = '';
      runHelpSearch('');
      helpSearchInput.focus();
    });
  }

  if (helpSearchResults) {
    helpSearchResults.addEventListener('click', e => {
      const item = e.target.closest('[data-jump-idx]');
      if (!item) return;
      const idx = item.getAttribute('data-jump-idx');
      const sectionKey = item.getAttribute('data-jump-section');

      helpSearchInput.value = '';
      runHelpSearch('');

      if (sectionKey) scrollToSection('help-sec-' + sectionKey);
      setTimeout(() => {
        const faqItem = document.getElementById('hfi-' + idx);
        if (faqItem && !faqItem.classList.contains('open')) {
          window.toggleHelpFaq(idx);
        }
        if (faqItem) faqItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
    });
  }
})();
