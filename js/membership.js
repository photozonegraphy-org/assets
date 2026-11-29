(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* Billing period: monthly, every 4 months or yearly. Changes the prices shown and the checkout links. */
  function initInterval() {
    const group = $('#intervalToggle');
    const grid = $('#plans-grid');
    if (!group || !grid) return;
    const buttons = $$('.tg', group);

    const set = (interval, remember) => {
      grid.dataset.interval = interval;
      buttons.forEach(b => {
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
    };

    buttons.forEach((b, index) => {
      b.addEventListener('click', () => set(b.dataset.i, true));
      b.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
          : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].focus();
        set(buttons[next].dataset.i, true);
      });
    });
    set(grid.dataset.interval || 'yearly', false);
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

  function init() { initInterval(); initDifferences(); initScrollSpy(); initModal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();