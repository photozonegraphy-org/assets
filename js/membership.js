(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const RANK = { free: 0, pro: 1, max: 2 };

  /* Billing period: changes the prices on the cards, in the table header and in every checkout link. */
  function setInterval_(interval, remember) {
    const page = $('.page');
    if (page) page.dataset.interval = interval;
    $$('#intervalToggle .tg').forEach(b => {
      const on = b.dataset.i === interval;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $$('[data-cta]').forEach(a => {
      a.href = '/checkout?plan=' + encodeURIComponent(a.dataset.cta) + '&interval=' + encodeURIComponent(interval);
    });
    if (remember && window.history && history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set('interval', interval);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }
  function initInterval() {
    const group = $('#intervalToggle');
    const page = $('.page');
    if (!group || !page) return;
    const buttons = $$('.tg', group);
    buttons.forEach((b, index) => {
      b.addEventListener('click', () => setInterval_(b.dataset.i, true));
      b.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
          : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].focus();
        setInterval_(buttons[next].dataset.i, true);
      });
    });
    setInterval_(page.dataset.interval || 'yearly', false);
  }

  /* Phones: one plan at a time. Tabs, or swipe left and right. Wider screens show every card. */
  function showPlan(plan) {
    $$('.plan').forEach(p => p.classList.toggle('is-active', p.dataset.plan === plan));
    $$('#planTabs .pt').forEach(b => {
      const on = b.dataset.plan === plan;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function initTabs() {
    const tabs = $('#planTabs');
    const grid = $('#plans-grid');
    if (!tabs || !grid) return;
    const order = $$('.pt', tabs).map(b => b.dataset.plan);
    $$('.pt', tabs).forEach(b => b.addEventListener('click', () => showPlan(b.dataset.plan)));
    let x0 = 0, y0 = 0;
    grid.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    grid.addEventListener('touchend', e => {
      if (!window.matchMedia('(max-width: 700px)').matches) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 60 || Math.abs(dy) > 45) return;
      const cur = $('.plan.is-active', grid);
      const i = order.indexOf(cur ? cur.dataset.plan : order[0]);
      const next = order[Math.max(0, Math.min(order.length - 1, i + (dx < 0 ? 1 : -1)))];
      showPlan(next);
    }, { passive: true });
  }

  /* Find your plan: the highest tier any answer needs, with the reasons. */
  function initFinder() {
    const form = $('#finder');
    const out = $('#finderResult');
    if (!form || !out) return;
    const count = $('#finderCount');
    const total = $$('fieldset.q', form).length;

    const update = () => {
      const checked = $$('input:checked', form);
      let best = null;
      checked.forEach(i => { if (best === null || RANK[i.value] > RANK[best]) best = i.value; });
      const answered = $$('fieldset.q', form).filter(f => $('input:checked', f)).length;
      if (count) count.textContent = 'Answered ' + answered + ' of ' + total;

      $$('.res', out).forEach(r => {
        const show = best !== null && r.dataset.tier === best;
        r.hidden = !show;
        if (show) {
          const list = $('.why', r);
          if (list) {
            list.textContent = '';
            const reasons = checked.filter(i => i.value === best && i.dataset.why);
            reasons.forEach(i => { const li = document.createElement('li'); li.textContent = i.dataset.why + '.'; list.appendChild(li); });
          }
        }
      });
      $$('.plan').forEach(p => p.classList.toggle('rec', best !== null && p.dataset.plan === best));
      if (best) showPlan(best);
    };
    form.addEventListener('change', update);
    const clear = $('#finderClear');
    if (clear) clear.addEventListener('click', () => { $$('input', form).forEach(i => { i.checked = false; }); update(); });
  }

  /* FAQ: on wide screens the two answers in a row open and close together, so neither side is left empty. */
  function initFaq() {
    const wide = window.matchMedia('(min-width: 861px)');
    $$('.faq-row').forEach(row => {
      const items = $$('details', row);
      if (items.length < 2) return;
      let busy = false;
      items.forEach(d => d.addEventListener('toggle', () => {
        if (busy || !wide.matches) return;
        busy = true;
        items.forEach(o => { if (o !== d) o.open = d.open; });
        busy = false;
      }));
    });
  }

  /* Comparison table: hide rows that are the same on every plan. */
  function initDifferences() {
    const box = $('#diffOnly');
    const table = $('#compareTable');
    const status = $('#diffStatus');
    if (!box || !table) return;
    const apply = () => {
      const only = box.checked;
      const groups = [];
      $$('tbody tr', table).forEach(row => {
        if (row.classList.contains('grp')) groups.push({ head: row, rows: [] });
        else if (groups.length) groups[groups.length - 1].rows.push(row);
      });
      let total = 0;
      groups.forEach(g => {
        let shown = 0;
        g.rows.forEach(row => {
          const hide = only && row.hasAttribute('data-common');
          row.hidden = hide;
          if (!hide) shown++;
        });
        g.head.hidden = shown === 0;
        total += shown;
      });
      if (status) status.textContent = only ? 'Showing ' + total + ' features that differ between plans.' : 'Showing all features.';
    };
    box.addEventListener('change', apply);
    apply();
  }

  /* Highlight the section you are reading in the sticky bar. */
  function initScrollSpy() {
    const links = $$('.subnav a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const items = links
      .map(link => ({ link, section: document.getElementById(link.getAttribute('href').slice(1)) }))
      .filter(i => i.section);
    const setCurrent = link => links.forEach(other => {
      if (other === link) {
        other.setAttribute('aria-current', 'true');
        const bar = other.parentElement;
        if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: other.offsetLeft - (bar.clientWidth - other.offsetWidth) / 2, behavior: 'smooth' });
      } else other.removeAttribute('aria-current');
    });
    const seen = new Map();
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
      let best = null, bestRatio = 0;
      items.forEach(i => { const r = seen.get(i.section) || 0; if (r > bestRatio) { best = i; bestRatio = r; } });
      if (best) setCurrent(best.link);
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.1, 0.25, 0.5, 1] });
    items.forEach(i => io.observe(i.section));
  }

  /* Social link reminder shown after a submission. */
  function initModal() {
    const modal = $('#socialGateModal');
    if (!modal) return;
    const previous = document.activeElement;
    const close = () => {
      modal.classList.remove('is-open');
      document.removeEventListener('keydown', onKey);
      if (previous && previous.focus) previous.focus();
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    $$('[data-close-modal]', modal).forEach(b => b.addEventListener('click', close));
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', onKey);
    const first = $('a, button', modal);
    if (first) first.focus();
  }

  function init() { initInterval(); initTabs(); initFinder(); initFaq(); initDifferences(); initScrollSpy(); initModal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();