(function () {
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
  [monthlyBtn, yearlyBtn].forEach(btn => {
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); yearlyBtn.focus(); set(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); monthlyBtn.focus(); set(false); }
    });
  });
})();
(function () {
  // Pro Foreign monthly/yearly toggle — same pattern as Pro Local above,
  // but scoped to #plan-pro-foreign's own price blocks and buttons, and
  // with no bonus-row tie-in (that bonus is Pro Local only).
  const card = document.getElementById('plan-pro-foreign');
  if (!card) return;
  const monthlyBtn = document.getElementById('foreignMonthlyBtn');
  const yearlyBtn = document.getElementById('foreignYearlyBtn');
  const monthlyBlock = card.querySelector('.price-monthly-foreign');
  const yearlyBlock = card.querySelector('.price-yearly-foreign');
  if (!monthlyBtn || !yearlyBtn || !monthlyBlock || !yearlyBlock) return;
  function set(yearly) {
    monthlyBtn.classList.toggle('active', !yearly);
    yearlyBtn.classList.toggle('active', yearly);
    monthlyBtn.setAttribute('aria-selected', String(!yearly));
    yearlyBtn.setAttribute('aria-selected', String(yearly));
    monthlyBlock.style.display = yearly ? 'none' : 'block';
    yearlyBlock.style.display = yearly ? 'block' : 'none';
  }
  monthlyBtn.addEventListener('click', () => set(false));
  yearlyBtn.addEventListener('click', () => set(true));
  [monthlyBtn, yearlyBtn].forEach(btn => {
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); yearlyBtn.focus(); set(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); monthlyBtn.focus(); set(false); }
    });
  });
})();
(function () {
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
