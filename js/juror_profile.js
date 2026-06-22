 (function(){
    'use strict';

    const GALLERY = <?= $gallery_json ?>;
    const rObs = new IntersectionObserver(entries => {
        entries.forEach(e => {
            const above = e.boundingClientRect.top < 0;
            if (e.isIntersecting) {
                e.target.classList.remove('ou','od');
                e.target.classList.add('in');
            } else {
                e.target.classList.remove('in');
                e.target.classList.add(above ? 'ou' : 'od');
            }
        });
    }, {threshold: 0.1, rootMargin: '0px 0px -40px 0px'});
    document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));

    /* ── Back to top & scroll events ── */
    const btt = document.getElementById('btt');
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        btt.classList.toggle('vis', y > 400);
        lastScroll = y;
    }, {passive: true});
    btt?.addEventListener('click', () => window.scrollTo({top:0,behavior:'smooth'}));

    /* ── Stat counters (triggered once on intersect) ── */
    const cntObs = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const el = e.target;
            const target = +el.dataset.count;
            const suf    = el.dataset.suf || '+';
            if (target === 0) { el.textContent = '0' + suf; return; }
            let current  = 0;
            const step   = target / 60;
            const timer  = setInterval(() => {
                current += step;
                if (current >= target) {
                    el.textContent = target + suf;
                    clearInterval(timer);
                } else {
                    el.textContent = Math.floor(current) + suf;
                }
            }, 20);
            cntObs.unobserve(el);
        });
    }, {threshold: 0.5});
    document.querySelectorAll('[data-count]').forEach(el => cntObs.observe(el));

    /* ── Load More Awards ── */
    const loadMoreBtn = document.getElementById('loadMore');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', function() {
            const hidden = document.querySelectorAll('.tl-item.js-hide');
            const batch  = Math.min(6, hidden.length);
            for (let i = 0; i < batch; i++) {
                const item = hidden[i];
                item.classList.remove('js-hide');
                // Trigger reveal animation with stagger
                setTimeout(() => {
                    item.classList.add('in');
                    item.style.opacity = '';
                    item.style.transform = '';
                    rObs.observe(item);
                }, i * 80);
            }
            const remaining = hidden.length - batch;
            if (remaining <= 0) {
                this.textContent = 'All awards shown';
                this.disabled = true;
            } else {
                this.textContent = `Load More Awards (${remaining} remaining)`;
            }
        });
    }

    /* ── FAQ accordion ── */
    document.querySelectorAll('.faq-q').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.closest('.faq-item');
            const ans  = item.querySelector('.faq-ans');
            const open = item.classList.contains('open');
            // Close all
            document.querySelectorAll('.faq-item.open').forEach(i => {
                i.classList.remove('open');
                i.querySelector('.faq-ans').style.maxHeight = '0';
                i.querySelector('.faq-q').setAttribute('aria-expanded','false');
            });
            // Open clicked
            if (!open) {
                item.classList.add('open');
                ans.style.maxHeight = ans.scrollHeight + 'px';
                btn.setAttribute('aria-expanded','true');
            }
        });
    });

    /* ── Particles (thank you section) ── */
    const pc = document.getElementById('particles');
    if (pc) {
        const frag = document.createDocumentFragment();
        for (let i = 0; i < 24; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            const s = Math.random() * 9 + 3;
            p.style.cssText = `width:${s}px;height:${s}px;left:${Math.random()*100}%;top:${Math.random()*100}%;animation-duration:${Math.random()*14+10}s;animation-delay:${Math.random()*7}s`;
            frag.appendChild(p);
        }
        pc.appendChild(frag);
    }

    /* ── Lazy-load gallery images ── */
    const imgObs = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const img = e.target.querySelector('img[data-src]');
            if (img) {
                img.src = img.dataset.src;
                img.addEventListener('load', () => img.classList.add('lz'), {once:true});
                img.removeAttribute('data-src');
            }
            imgObs.unobserve(e.target);
        });
    }, {rootMargin: '300px'});
    document.querySelectorAll('.gal-item').forEach(el => imgObs.observe(el));

    /* ── Lightbox ── */
    const lb    = document.getElementById('lb');
    const lbImg = document.getElementById('lbImg');
    const lbCnt = document.getElementById('lbCnt');
    let lbIdx   = 0;

    function openLb(i) {
        lbIdx = ((i % GALLERY.length) + GALLERY.length) % GALLERY.length;
        lb.classList.add('op');
        document.body.style.overflow = 'hidden';
        loadLb();
    }
    function closeLb() {
        lb.classList.remove('op');
        document.body.style.overflow = '';
    }
    function loadLb() {
        lbImg.classList.remove('rdy');
        const item = GALLERY[lbIdx];
        lbImg.src  = item.url;
        lbImg.alt  = item.alt || '';
        lbCnt.textContent = (lbIdx + 1) + ' / ' + GALLERY.length;
        lbImg.onload = () => lbImg.classList.add('rdy');
    }
    function lbNav(dir) {
        lbIdx = ((lbIdx + dir + GALLERY.length) % GALLERY.length);
        loadLb();
    }

    document.getElementById('lbClose')?.addEventListener('click', closeLb);
    document.getElementById('lbPrev')?.addEventListener('click',  () => lbNav(-1));
    document.getElementById('lbNext')?.addEventListener('click',  () => lbNav(1));
    lb?.addEventListener('click', e => { if(e.target === lb) closeLb(); });

    document.querySelectorAll('.gal-item').forEach(el => {
        el.addEventListener('click',   () => openLb(+el.dataset.idx));
        el.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(+el.dataset.idx); }
        });
    });

    // Keyboard navigation
    document.addEventListener('keydown', e => {
        if (lb.classList.contains('op')) {
            if (e.key === 'ArrowLeft')  lbNav(-1);
            if (e.key === 'ArrowRight') lbNav(1);
            if (e.key === 'Escape')     closeLb();
        }
        if (document.getElementById('vmod').classList.contains('op') && e.key === 'Escape') closeVid();
    });

    // Touch swipe for lightbox
    let touchStartX = null;
    lb?.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, {passive:true});
    lb?.addEventListener('touchend',   e => {
        if (touchStartX === null) return;
        const d = touchStartX - e.changedTouches[0].clientX;
        if (Math.abs(d) > 48) lbNav(d > 0 ? 1 : -1);
        touchStartX = null;
    }, {passive:true});

    // Open cert in lightbox
    window.openCert = function(url) {
        lbImg.classList.remove('rdy');
        lb.classList.add('op');
        document.body.style.overflow = 'hidden';
        lbImg.src = url;
        lbImg.alt = 'Certificate';
        lbCnt.textContent = 'Certificate';
        lbImg.onload = () => lbImg.classList.add('rdy');
    };

    /* ── Video modal ── */
    const vmod = document.getElementById('vmod');
    const vfr  = document.getElementById('vFrame');
    function openVid(url) {
        vfr.src = url.includes('?') ? url + '&autoplay=1' : url + '?autoplay=1';
        vmod.classList.add('op');
        document.body.style.overflow = 'hidden';
    }
    function closeVid() {
        vfr.src = '';
        vmod.classList.remove('op');
        document.body.style.overflow = '';
    }
    window.openVid = openVid;
    document.getElementById('vClose')?.addEventListener('click', closeVid);
    vmod?.addEventListener('click', e => { if(e.target === vmod) closeVid(); });

    // Keyboard for talk cards
    document.querySelectorAll('.talk-card').forEach(el => {
        el.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                el.click();
            }
        });
    });

    })();
