/* ==========================================================================
   PhotoZone Graphy — Contact Page logic
   Depends on window.PZG_CONTACT_CONFIG (inlined by contact.php): topicsUrl, isLoggedIn, formSuccess
   ========================================================================== */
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

  /* ── FAQ toggles (top panel + bottom full FAQ section) ── */
  window.toggleFaq = function (i) {
    const item = document.getElementById('fi-' + i);
    const btn = item.querySelector('.faq-btn');
    const open = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach(el => {
      el.classList.remove('open');
      el.querySelector('.faq-btn').setAttribute('aria-expanded', 'false');
    });
    if (!open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  };

  window.toggleCFaq = function (i) {
    const item = document.getElementById('cfaq-' + i);
    const btn = item.querySelector('.faq-btn');
    const open = item.classList.contains('open');
    document.querySelectorAll('#contact-faq .faq-item.open').forEach(el => {
      el.classList.remove('open');
      el.querySelector('.faq-btn').setAttribute('aria-expanded', 'false');
    });
    if (!open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  };

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(r => obs.observe(r));

  if (CFG.formSuccess) {
    (function () {
      const t = document.getElementById('toast');
      if (!t) return;
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 4500);
      history.replaceState(null, '', 'contact');
    })();
  }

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

  /* ── Topic / Subtopic cascading pickers ── */
  const topicSelect = document.getElementById('topic_select');
  const topicIdField = document.getElementById('topic_id_field');
  const subtopicWrap = document.getElementById('subtopicWrap');
  const subtopicSelect = document.getElementById('subtopic_select');
  const subtopicIdField = document.getElementById('subtopic_id_field');
  const subjectField = document.getElementById('subject');
  const messageField = document.getElementById('message');

  let subtopicCache = [];
  let userEditedSubject = false;
  let userEditedMessage = false;

  if (subjectField) subjectField.addEventListener('input', () => { userEditedSubject = true; });
  if (messageField) messageField.addEventListener('input', () => { userEditedMessage = true; });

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
      subtopicIdField.value = '';
      subtopicSelect.innerHTML = '<option value="">Loading…</option>';
      showQuickHelp(topicId);

      if (!topicId) {
        subtopicWrap.style.display = 'none';
        return;
      }

      fetch(TOPICS_URL + '?list=subtopics&topic_id=' + encodeURIComponent(topicId))
        .then(r => r.json())
        .then(data => {
          subtopicCache = (data.ok && data.subtopics) ? data.subtopics : [];
          subtopicSelect.innerHTML = '<option value="">Choose a subtopic…</option>' +
            subtopicCache.map(st => `<option value="${st.id}">${escHtml(st.name)}</option>`).join('');
          subtopicWrap.style.display = subtopicCache.length ? 'flex' : 'none';
        })
        .catch(() => {
          subtopicSelect.innerHTML = '<option value="">Could not load subtopics</option>';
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

      // Only auto-fill fields the user hasn't already hand-edited, so
      // switching subtopics after typing a custom message never clobbers it.
      if (!userEditedSubject && st.subject_template) {
        subjectField.value = st.subject_template;
      }
      if (!userEditedMessage && st.message_template) {
        messageField.value = st.message_template;
        // Programmatic fill shouldn't itself count as a user edit —
        // but a real subsequent edit still should, so reset the flags
        // via a one-time listener swap isn't needed: the input event
        // only fires on actual user interaction with the field, not
        // on .value assignment, so userEditedMessage stays false here.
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
        name = 'ok'; email = 'ok@ok.com'; // account-backed identity, always valid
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

  /* ── FAQ fuzzy search (client-side, no API) ──
     Simple scored word-overlap search across the full FAQ dataset already
     present in the page. Typing shows ranked matches with expandable
     answers; clearing the box restores the default short FAQ list. */
  const faqSearchInput = document.getElementById('faqSearchInput');
  const faqSearchResults = document.getElementById('faqSearchResults');
  const faqDefaultBody = document.getElementById('faqDefaultBody');
  const ALL_FAQS = CFG.allFaqs || [];

  function scoreFaq(faq, queryWords) {
    const haystack = (faq.q + ' ' + faq.a).toLowerCase();
    let score = 0;
    queryWords.forEach(w => {
      if (haystack.includes(w)) score += faq.q.toLowerCase().includes(w) ? 3 : 1;
    });
    return score;
  }

  function runFaqSearch(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      faqSearchResults.style.display = 'none';
      faqSearchResults.innerHTML = '';
      if (faqDefaultBody) faqDefaultBody.style.display = '';
      return;
    }
    const queryWords = q.split(/\s+/).filter(w => w.length > 1);
    const scored = ALL_FAQS
      .map(f => ({ f, score: scoreFaq(f, queryWords) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    if (faqDefaultBody) faqDefaultBody.style.display = 'none';
    faqSearchResults.style.display = 'block';

    if (!scored.length) {
      faqSearchResults.innerHTML = '<p class="faq-empty">No matching questions found. Try different words, or use the contact form above.</p>';
      return;
    }

    faqSearchResults.innerHTML = scored.map((x, i) => `
      <div class="faq-item search-result">
        <button class="faq-btn" data-search-toggle="${i}" aria-expanded="false">
          <span class="faq-btn-text">${escHtml(x.f.q)}</span>
          <span class="faq-toggle" aria-hidden="true"></span>
        </button>
        <div class="faq-answer-wrap" id="sr-${i}">
          <div class="faq-answer-inner">
            <div class="faq-answer">${escHtml(x.f.a)}</div>
          </div>
        </div>
      </div>
    `).join('');
  }

  if (faqSearchInput) {
    let searchTimer = null;
    faqSearchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      const val = this.value;
      searchTimer = setTimeout(() => runFaqSearch(val), 180);
    });
  }

  if (faqSearchResults) {
    faqSearchResults.addEventListener('click', e => {
      const btn = e.target.closest('[data-search-toggle]');
      if (!btn) return;
      const item = btn.closest('.faq-item');
      const open = item.classList.contains('open');
      faqSearchResults.querySelectorAll('.faq-item.open').forEach(el => {
        el.classList.remove('open');
        el.querySelector('.faq-btn').setAttribute('aria-expanded', 'false');
      });
      if (!open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  }
})();
