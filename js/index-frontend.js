/**
 * PhotoZone Graphy — Frontend JS
 * Fully standalone. No PHP dependencies. Deploy via Cloudflare.
 * https://cdn.photozonegraphy.com/js/index-frontend.js
 */

(function () {
  'use strict';

  /* ═══════════════════════════════════════════
     1. SCROLL-BASED ANIMATIONS
     ═══════════════════════════════════════════ */
  function initScrollAnimations() {
    const THRESHOLD = 0.12;
    const ROOT_MARGIN = '0px 0px -60px 0px';

    const animEls = document.querySelectorAll('[data-anim]');
    const staggerEls = document.querySelectorAll('.stagger-children');

    const setAnimState = (el, state) => {
      el.classList.remove('in-view', 'exit-up', 'exit-down');
      if (state) el.classList.add(state);
    };

    const makeObs = (threshold, rootMargin) =>
      new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const rect = entry.boundingClientRect;
          if (entry.isIntersecting) {
            setAnimState(entry.target, 'in-view');
          } else {
            setAnimState(entry.target, rect.top < 0 ? 'exit-up' : 'exit-down');
          }
        });
      }, { threshold, rootMargin });

    const animObs = makeObs(THRESHOLD, ROOT_MARGIN);
    const staggerObs = makeObs(0.08, '0px 0px -40px 0px');

    animEls.forEach((el) => animObs.observe(el));
    staggerEls.forEach((el) => staggerObs.observe(el));
  }

  /* ═══════════════════════════════════════════
     2. PARALLAX HERO
     ═══════════════════════════════════════════ */
  function initParallax() {
    const heroImg = document.getElementById('hero-image');
    if (!heroImg) return;

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const y = window.scrollY;
          if (y < window.innerHeight * 1.6) {
            heroImg.style.transform = `translateY(${y * 0.26}px)`;
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ═══════════════════════════════════════════
     3. 3D CARD TILT
     ═══════════════════════════════════════════ */
  function initCardTilt() {
    const cards = document.querySelectorAll('.judge-card, .tool-card, .action-btn, .small-box');
    const INTENSITY = 8;

    cards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * INTENSITY;
        const y = ((e.clientY - r.top) / r.height - 0.5) * INTENSITY;
        card.style.transform = `perspective(700px) rotateY(${x}deg) rotateX(${-y}deg) scale(1.018)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ═══════════════════════════════════════════
     4. MAGNETIC BUTTONS
     ═══════════════════════════════════════════ */
  function initMagneticButtons() {
    const btns = document.querySelectorAll('.btn-gold, .btn-outline, .btn-dark');
    btns.forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.22;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ═══════════════════════════════════════════
     5. LAZY IMAGE FADE-IN
     ═══════════════════════════════════════════ */
  function initLazyImages() {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      img.classList.add('lazy-fade');
      if (img.complete) {
        img.classList.add('img-loaded');
      } else {
        img.addEventListener('load', () => img.classList.add('img-loaded'));
      }
    });
  }

  /* ═══════════════════════════════════════════
     6. REVIEW MODAL
     ═══════════════════════════════════════════ */
  function initReviewModal() {
    const modal = document.getElementById('reviewModal');
    if (!modal) return;

    const openBtn = document.getElementById('openReviewModal');
    const closeBtn = document.getElementById('closeReviewModal');

    const open = () => modal.classList.add('open');
    const close = () => modal.classList.remove('open');

    openBtn?.addEventListener('click', open);
    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ═══════════════════════════════════════════
     7. YOUTUBE THUMBNAIL + LIGHTBOX PLAYER
     ═══════════════════════════════════════════ */
  function initYouTubePlayers() {
    document.querySelectorAll('[data-yt-id]').forEach((wrapper) => {
      const id = wrapper.dataset.ytId;
      if (!id) return;

      // Build thumbnail overlay
      const thumb = document.createElement('img');
      thumb.src = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
      thumb.alt = 'Video thumbnail';
      thumb.className = 'yt-thumb lazy-fade';
      thumb.loading = 'lazy';
      thumb.addEventListener('load', () => thumb.classList.add('img-loaded'));

      const playBtn = document.createElement('div');
      playBtn.className = 'yt-play';
      playBtn.setAttribute('role', 'button');
      playBtn.setAttribute('aria-label', 'Play video');
      playBtn.tabIndex = 0;
      playBtn.innerHTML = `
        <div class="yt-play-icon">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </div>`;

      wrapper.appendChild(thumb);
      wrapper.appendChild(playBtn);

      const loadIframe = () => {
        // Remove overlay, inject iframe
        thumb.remove();
        playBtn.remove();
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
        iframe.title = wrapper.closest('.video-wrapper')?.getAttribute('aria-label') || 'YouTube video';
        iframe.allow = 'autoplay; fullscreen; picture-in-picture';
        iframe.allowFullscreen = true;
        wrapper.appendChild(iframe);
      };

      playBtn.addEventListener('click', loadIframe);
      playBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); loadIframe(); }
      });
    });
  }

  /* ═══════════════════════════════════════════
     8. REVIEWS TICKER — pause on hover (handled via CSS),
        but we also manage reduced-motion override
     ═══════════════════════════════════════════ */
  function initReviewsTicker() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const track = document.getElementById('reviewsTrack');
      if (track) track.style.animationPlayState = 'paused';
    }
  }

  /* ═══════════════════════════════════════════
     9. PARTICLE / CANVAS ANIMATION (hero bg)
        Lightweight dot-field with gold tones
     ═══════════════════════════════════════════ */
  function initCanvas() {
    const canvas = document.getElementById('science-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    const PARTICLE_COUNT = 45;
    const particles = [];

    const rand = (min, max) => Math.random() * (max - min) + min;

    class Particle {
      constructor() { this.reset(); }
      reset() {
        this.x  = rand(0, canvas.width);
        this.y  = rand(0, canvas.height);
        this.r  = rand(1, 2.5);
        this.vx = rand(-0.25, 0.25);
        this.vy = rand(-0.35, -0.1);
        this.alpha = rand(0.15, 0.55);
        this.da = rand(-0.003, 0.003);
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha += this.da;
        if (this.alpha < 0.05) this.da = Math.abs(this.da);
        if (this.alpha > 0.6)  this.da = -Math.abs(this.da);
        if (this.y < -10 || this.x < -10 || this.x > canvas.width + 10) this.reset();
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210,175,90,${this.alpha})`;
        ctx.fill();
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

    let raf;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => { p.update(); p.draw(); });
      raf = requestAnimationFrame(loop);
    };

    // Pause when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else loop();
    });

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      loop();
    }
  }

  /* ═══════════════════════════════════════════
     10. FOOTER YEAR
     ═══════════════════════════════════════════ */
  function initFooterYear() {
    const el = document.getElementById('current-year');
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ═══════════════════════════════════════════
     11. SCROLL PROGRESS BAR
     ═══════════════════════════════════════════ */
  function initScrollProgress() {
    const bar = document.getElementById('scroll-progress');
    if (!bar) return;
    window.addEventListener('scroll', () => {
      const scrolled = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = `${(scrolled / total) * 100}%`;
    }, { passive: true });
  }

  /* ═══════════════════════════════════════════
     INIT
     ═══════════════════════════════════════════ */
  function init() {
    initScrollAnimations();
    initParallax();
    initCardTilt();
    initMagneticButtons();
    initLazyImages();
    initReviewModal();
    initYouTubePlayers();
    initReviewsTicker();
    initCanvas();
    initFooterYear();
    initScrollProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
