const dotsEl = document.getElementById('h-dots');
if (dotsEl) {
    for (let i = 0; i < 42; i++) {
        const s = document.createElement('span'); dotsEl.appendChild(s);
    }
}
const rObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); }
    });
}, { threshold: .08, rootMargin: '0px 0px -36px 0px' });
document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));
if (window.matchMedia('(min-width:900px) and (pointer:fine)').matches) {
    const heroImg = document.querySelector('.hero-img-frame img');
    if (heroImg) {
        window.addEventListener('scroll', () => {
            heroImg.style.transform = `translateY(${window.scrollY * 0.05}px)`;
        }, { passive: true });
    }
}
