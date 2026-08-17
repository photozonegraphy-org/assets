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
  const obs = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vis'); obs.unobserve(e.target) }
  }), { threshold: .1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
})();

document.querySelectorAll('.cta').forEach(btn => {
  btn.addEventListener('click', e => {
    const r = btn.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'ripple';
    const sz = Math.max(r.width, r.height) * .8;
    s.style.cssText = `width:${sz}px;height:${sz}px;left:${e.clientX - r.left - sz / 2}px;top:${e.clientY - r.top - sz / 2}px`;
    btn.appendChild(s);
    setTimeout(() => s.remove(), 700);
  });
});

if (window.innerWidth > 720) {
  document.querySelectorAll('.plan').forEach(c => {
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect();
      const cx = (e.clientX - r.left) / r.width - .5;
      const cy = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `translateY(-3px) rotateY(${cx * 3}deg) rotateX(${-cy * 2}deg)`;
    });
    c.addEventListener('mouseleave', () => c.style.transform = '');
  });
}

document.querySelectorAll('.faq-q').forEach(q => {
  q.addEventListener('click', () => {
    const item = q.parentElement;
    const open = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
    if (!open) item.classList.add('open');
  });
});
