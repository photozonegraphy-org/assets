(function () {
  // New segmented Monthly/Yearly control lives inside the Pro Local card.
  // Replaces the old page-level drag-slider entirely — no more track/thumb,
  // no drag math, just two buttons toggling one card's price display.
  const card = document.getElementById('plan-pro-local');
  if (!card) return;

  const monthlyBtn = document.getElementById('localMonthlyBtn');
  const yearlyBtn = document.getElementById('localYearlyBtn');
  const bonusRow = document.getElementById('bonusRow');
  const monthlyBlock = card.querySelector('.price-monthly');
  const yearlyBlock = card.querySelector('.price-yearly');
  if (!monthlyBtn || !yearlyBtn || !monthlyBlock || !yearlyBlock) return;

  function set(yearly) {
    monthlyBtn.classList.toggle('active', !yearly);
    yearlyBtn.classList.toggle('active', yearly);
    monthlyBtn.setAttribute('aria-selected', String(!yearly));
    yearlyBtn.setAttribute('aria-selected', String(yearly));
    monthlyBlock.style.display = yearly ? 'none' : 'block';
    yearlyBlock.style.display = yearly ? 'block' : 'none';
    if (bonusRow) bonusRow.style.display = yearly ? 'flex' : 'none';
  }

  monthlyBtn.addEventListener('click', () => set(false));
  yearlyBtn.addEventListener('click', () => set(true));

  // Arrow-key support between the two tabs, matching role="tablist" semantics.
  [monthlyBtn, yearlyBtn].forEach(btn => {
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); yearlyBtn.focus(); set(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); monthlyBtn.focus(); set(false); }
    });
  });
})();

(function () {
  // Mobile plan-tab selector. Only visible below the 860px breakpoint (CSS
  // hides .pt-tabs above that), but the listener is harmless to attach
  // regardless of viewport — it just won't be reachable until the tabs
  // are visible. Toggles data-active-plan on the table wrapper, which the
  // CSS uses to show/hide the matching plan column.
  const tabs = document.getElementById('ptTabs');
  const wrap = document.getElementById('plans-grid');
  if (!tabs || !wrap) return;

  const buttons = Array.from(tabs.querySelectorAll('.pt-tab'));

  function activate(plan) {
    wrap.setAttribute('data-active-plan', plan);
    buttons.forEach(b => {
      const isActive = b.dataset.targetPlan === plan;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', String(isActive));
    });
  }

  buttons.forEach(b => {
    b.addEventListener('click', () => activate(b.dataset.targetPlan));
  });
})();

(function () {
  const obs = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vis'); obs.unobserve(e.target) }
  }), { threshold: .1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
})();

document.querySelectorAll('.faq-q').forEach(q => {
  q.addEventListener('click', () => {
    const item = q.parentElement;
    const open = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
    if (!open) item.classList.add('open');
  });
});
