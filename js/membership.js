        (function () {
            const track = document.getElementById('togTrack');
            const mL = document.getElementById('monthlyLabel');
            const yL = document.getElementById('yearlyLabel');
            const bonusRow = document.getElementById('bonusRow');
            let yearly = false, dragging = false, startX = 0, curX = 0;
            const MAX = 38;

            function set(val) {
                yearly = val;
                track.classList.toggle('yearly', val);
                track.setAttribute('aria-checked', val);
                mL.classList.toggle('active', !val);
                yL.classList.toggle('active', val);
                if (bonusRow) bonusRow.style.display = val ? 'flex' : 'none';
                document.querySelectorAll('.plan').forEach(c => {
                    setTimeout(() => {
                        c.querySelector('.price-monthly').style.display = val ? 'none' : 'block';
                        c.querySelector('.price-yearly').style.display = val ? 'block' : 'none';
                    }, 140);
                });
            }

            function cx(e) { return e.touches ? e.touches[0].clientX : e.clientX }

            track.addEventListener('mousedown', e => { dragging = true; startX = cx(e); curX = yearly ? MAX : 0 });
            track.addEventListener('touchstart', e => { dragging = true; startX = cx(e); curX = yearly ? MAX : 0 }, { passive: true });

            document.addEventListener('mousemove', e => {
                if (!dragging) return;
                const dx = cx(e) - startX;
                track.querySelector('.tog-thumb').style.transform = `translateX(${Math.max(0, Math.min(MAX, curX + dx))}px)`;
            });
            document.addEventListener('touchmove', e => {
                if (!dragging) return;
                if (e.cancelable) e.preventDefault();
                const dx = cx(e) - startX;
                track.querySelector('.tog-thumb').style.transform = `translateX(${Math.max(0, Math.min(MAX, curX + dx))}px)`;
            }, { passive: false });

            function end(e) {
                if (!dragging) return;
                dragging = false;
                track.querySelector('.tog-thumb').style.transform = '';
                const dx = cx(e.changedTouches ? e : e) - startX;
                set(Math.max(0, Math.min(MAX, curX + dx)) > MAX / 2);
            }
            document.addEventListener('mouseup', end);
            document.addEventListener('touchend', end);

            track.addEventListener('click', e => { if (Math.abs(cx(e) - startX) < 4) set(!yearly) });
            track.addEventListener('keydown', e => {
                if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(!yearly) }
                if (e.key === 'ArrowRight') set(true);
                if (e.key === 'ArrowLeft') set(false);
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
                    c.style.transform = `translateY(-6px) rotateY(${cx * 4}deg) rotateX(${-cy * 3}deg)`;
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
