/* ==========================================================================
   PhotoZone Graphy — Contact Page logic (v4: tabs + sectioned help system)
   Depends on window.PZG_CONTACT_CONFIG (inlined by contact.php): topicsUrl,
   isLoggedIn, formSuccess, topicFaqHints, allFaqs, helpSections
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.PZG_CONTACT_CONFIG || {};
  const TOPICS_URL = CFG.topicsUrl || 'contact-topics-lookup';

  /* ── Rain canvas background (unchanged) ── */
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

  /* ══════════════════════════════════════════════════════════════════════
     TAB SWITCHER — "Send a Message" / "Browse Help Topics"
     Deep-linkable via #form / #help, kept in sync with hashchange.
     ══════════════════════════════════════════════════════════════════════ */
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
  applyHash(true); // initial load: don't auto-scroll away from wherever the page naturally opens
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

  /* ══════════════════════════════════════════════════════════════════════
     HELP TOC — desktop sidebar scrollspy + mobile slide-out drawer
     ══════════════════════════════════════════════════════════════════════ */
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

  /* ── Identity switch (logged-in user submitting from another email) ── */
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

  /* ══════════════════════════════════════════════════════════════════════
     Topic / Subtopic cascading pickers.
     Subtopic <select> is ALWAYS visible; it starts disabled/"locked" with
     a "Choose a topic first" option and helper line, and unlocks once a
     topic is picked.
     ══════════════════════════════════════════════════════════════════════ */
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
      if (!stId) return;

      const st = subtopicCache.find(s => String(s.id) === String(stId));
      if (!st) return;

      if (!userEditedSubject && st.subject_template) {
        subjectField.value = st.subject_template;
      }
      if (!userEditedMessage && st.message_template) {
        messageField.value = st.message_template;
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

  /* ══════════════════════════════════════════════════════════════════════
     GLOBAL HELP SEARCH — searches across every FAQ regardless of section,
     ranked by keyword overlap (question matches weighted higher). Clicking
     a result jumps to and opens that FAQ in its actual section, so the
     sectioned browsing structure stays the single source of truth.
     ══════════════════════════════════════════════════════════════════════ */
  const helpSearchInput = document.getElementById('helpSearchInput');
  const helpSearchClear = document.getElementById('helpSearchClear');
  const helpSearchResults = document.getElementById('helpSearchResults');
  const helpSearchStats = document.getElementById('helpSearchStats');
  const helpSectionsEl = document.getElementById('helpSections');
  const ALL_FAQS = CFG.allFaqs || [];

  function scoreFaq(faq, queryWords) {
    const qLower = faq.q.toLowerCase();
    const aLower = faq.a.toLowerCase();
    let score = 0;
    queryWords.forEach(w => {
      if (qLower.includes(w)) score += 3;
      else if (aLower.includes(w)) score += 1;
    });
    return score;
  }

  function highlight(text, queryWords) {
    let out = escHtml(text);
    queryWords.forEach(w => {
      if (!w) return;
      const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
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

    const queryWords = q.split(/\s+/).filter(w => w.length > 1);
    const scored = ALL_FAQS
      .map((f, idx) => ({ f, idx, score: scoreFaq(f, queryWords) }))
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

  if (helpSearchInput) {
    let searchTimer = null;
    helpSearchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      const val = this.value;
      searchTimer = setTimeout(() => runHelpSearch(val), 180);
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
