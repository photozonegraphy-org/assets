 const GALLERY = <?= $gallery_json ?>;
    let lbIdx = 0;

    const bttEl = document.getElementById('btt');
    bttEl.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    const revObs = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('vis'); });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('[data-r]').forEach(el => revObs.observe(el));
    const imgObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const item = entry.target;
        const img = item.querySelector('.gal-item-img');
        if (!img || !img.dataset.src) return;
        const tmp = new Image();
        tmp.onload = () => {
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('loaded')));
        };
        tmp.src = img.dataset.src;
        imgObs.unobserve(item);
      });
    }, { rootMargin: '450px 0px' });
    document.querySelectorAll('.gal-item').forEach(el => {
      el.addEventListener('click', () => openLb(+el.dataset.idx));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(+el.dataset.idx); } });
      imgObs.observe(el);
    });

    const lbEl = document.getElementById('lb');
    const lbImg = document.getElementById('lbImg');
    const lbCap = document.getElementById('lbCap');
    const lbCnt = document.getElementById('lbCnt');
    function openLb(i) { lbIdx = ((i % GALLERY.length) + GALLERY.length) % GALLERY.length; lbEl.classList.add('on'); document.body.style.overflow = 'hidden'; loadLb(); }
    function closeLb() { lbEl.classList.remove('on'); document.body.style.overflow = ''; }
    function loadLb() {
      lbImg.classList.remove('rdy');
      const g = GALLERY[lbIdx];
      lbImg.src = g.url;
      lbCap.textContent = g.caption || '';
      lbCnt.textContent = (lbIdx + 1) + ' / ' + GALLERY.length;
      lbImg.onload = () => lbImg.classList.add('rdy');
    }
    function lbNav(d) { lbIdx = ((lbIdx + d + GALLERY.length) % GALLERY.length); loadLb(); }
    document.getElementById('lbClose').addEventListener('click', closeLb);
    document.getElementById('lbPrev').addEventListener('click', () => lbNav(-1));
    document.getElementById('lbNext').addEventListener('click', () => lbNav(1));
    lbEl.addEventListener('click', e => { if (e.target === lbEl) closeLb(); });
    document.addEventListener('keydown', e => {
      if (!lbEl.classList.contains('on')) return;
      if (e.key === 'ArrowLeft') lbNav(-1);
      if (e.key === 'ArrowRight') lbNav(1);
    });
    let txS = null;
    lbEl.addEventListener('touchstart', e => { txS = e.touches[0].clientX; }, { passive: true });
    lbEl.addEventListener('touchend', e => {
      if (txS === null) return;
      const dx = txS - e.changedTouches[0].clientX;
      if (Math.abs(dx) > 50) lbNav(dx > 0 ? 1 : -1);
      txS = null;
    }, { passive: true });

    const vmod = document.getElementById('vmod');
    const vFrame = document.getElementById('vFrame');

    function openVid(url) {
      const cleanUrl = url.split('?')[0];
      const sep = '?';
      vFrame.src = cleanUrl + sep + 'autoplay=1';
      vmod.classList.add('op');               
      document.body.style.overflow = 'hidden';
    }
    function closeVid() {
      vFrame.src = '';         
      vmod.classList.remove('op');
      document.body.style.overflow = '';
    }

    document.getElementById('vClose').addEventListener('click', closeVid);
    vmod.addEventListener('click', e => { if (e.target === vmod) closeVid(); });

    document.querySelectorAll('.talk-card').forEach(c => {
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
    });

    function toggleFaq(btn) {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
      document.querySelectorAll('.faq-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));
      if (!isOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    }
