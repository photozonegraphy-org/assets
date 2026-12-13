(() => {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const RANK = { free: 0, plus: 1, pro: 2, max: 3 };

    /* Billing period: monthly, every 4 months or yearly. Changes the prices on the cards, in the table header and in every checkout link. */
    function setBilling(mode, remember) {
        const page = $('#main');
        if (page) page.dataset.billing = mode;
        $$('.bill-toggle .bt-btn').forEach(b => {
            const on = b.dataset.billing === mode;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
        $$('[data-cta]').forEach(a => {
            a.href = '/checkout?plan=' + encodeURIComponent(a.dataset.cta) + '&interval=' + encodeURIComponent(mode);
        });
        if (remember && window.history && history.replaceState) {
            const url = new URL(window.location.href);
            url.searchParams.set('interval', mode);
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
    }
    function initBilling() {
        const group = $('.bill-toggle');
        const page = $('#main');
        if (!group || !page) return;
        const buttons = $$('.bt-btn', group);
        buttons.forEach((b, index) => {
            b.addEventListener('click', () => setBilling(b.dataset.billing, true));
            b.addEventListener('keydown', e => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
                    : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
                buttons[next].focus();
                setBilling(buttons[next].dataset.billing, true);
            });
        });
        setBilling(page.dataset.billing || 'yearly', false);
    }

    /* Phones: one plan card at a time, with a switch or a swipe. Wider screens show every card. */
    function showPlan(plan) {
        $$('.plan-card').forEach(p => p.classList.toggle('is-active', p.dataset.plan === plan));
        $$('.plan-switch .ps-btn').forEach(b => {
            const on = b.dataset.plan === plan;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
    }
    function initPlanSwitch() {
        const sw = $('.plan-switch');
        const grid = $('#plan-cards');
        if (!sw || !grid) return;
        const order = $$('.ps-btn', sw).map(b => b.dataset.plan);
        $$('.ps-btn', sw).forEach(b => b.addEventListener('click', () => showPlan(b.dataset.plan)));
        let x0 = 0, y0 = 0;
        grid.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
        grid.addEventListener('touchend', e => {
            if (!window.matchMedia('(max-width: 700px)').matches) return;
            const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
            if (Math.abs(dx) < 60 || Math.abs(dy) > 45) return;
            const cur = $('.plan-card.is-active', grid);
            const i = order.indexOf(cur ? cur.dataset.plan : order[0]);
            showPlan(order[Math.max(0, Math.min(order.length - 1, i + (dx < 0 ? 1 : -1)))]);
        }, { passive: true });
    }

    /* Comparison table on phones: one plan column at a time. */
    function initCompareTabs() {
        const tabs = $('#ptTabs');
        const wrap = $('#compare-wrap');
        if (!tabs || !wrap) return;
        const buttons = $$('.pt-tab', tabs);
        const set = plan => {
            wrap.dataset.active3 = plan;
            $$('[data-col]', wrap).forEach(c => c.classList.toggle('col-off', c.dataset.col !== plan));
            buttons.forEach(b => {
                const on = b.dataset.plan === plan;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
        };
        buttons.forEach(b => b.addEventListener('click', () => set(b.dataset.plan)));
        set(wrap.dataset.active3 || 'pro');
        tabs.dataset.ready = 'true';
    }

    /* Find your plan: the highest tier any answer needs, with the reasons. */
    function initFinder() {
        const form = $('#finder');
        const out = $('#finderResult');
        if (!form || !out) return;
        const count = $('#finderCount');
        const total = $$('fieldset', form).length;
        const update = () => {
            const checked = $$('input:checked', form);
            let best = null;
            checked.forEach(i => { if (best === null || RANK[i.value] > RANK[best]) best = i.value; });
            const answered = $$('fieldset', form).filter(f => $('input:checked', f)).length;
            if (count) count.textContent = 'Answered ' + answered + ' of ' + total;
            $$('.res', out).forEach(r => {
                const show = best !== null && r.dataset.tier === best;
                r.hidden = !show;
                if (show) {
                    const list = $('.why', r);
                    if (list) {
                        list.textContent = '';
                        checked.filter(i => i.value === best && i.dataset.why).forEach(i => {
                            const li = document.createElement('li');
                            li.textContent = i.dataset.why + '.';
                            list.appendChild(li);
                        });
                    }
                }
            });
            if (best) showPlan(best);
        };
        form.addEventListener('change', update);
        const clear = $('#finderClear');
        if (clear) clear.addEventListener('click', () => { $$('input', form).forEach(i => { i.checked = false; }); update(); });
    }

    /* FAQ accordion */
    function initFaq() {
        const list = $('.faq-list');
        if (!list) return;
        const questions = $$('.faq-q', list);
        const toggle = (q, open) => {
            q.setAttribute('aria-expanded', String(open));
            q.closest('.faq-item').classList.toggle('open', open);
            const a = document.getElementById(q.getAttribute('aria-controls'));
            if (a) a.hidden = !open;
        };
        questions.forEach(q => q.addEventListener('click', () => {
            const open = q.getAttribute('aria-expanded') !== 'true';
            questions.forEach(o => toggle(o, o === q && open));
        }));
        const fromHash = () => {
            const id = window.location.hash.slice(1);
            if (!id.startsWith('faq-answer-')) return;
            const q = questions.find(x => x.getAttribute('aria-controls') === id);
            if (q) { questions.forEach(o => toggle(o, o === q)); q.scrollIntoView({ block: 'center' }); }
        };
        list.dataset.ready = 'true';
        questions.forEach(q => toggle(q, false));
        fromHash();
        window.addEventListener('hashchange', fromHash);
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
                if (row.classList.contains('pt-group-row')) groups.push({ head: row, rows: [] });
                else if (groups.length) groups[groups.length - 1].rows.push(row);
            });
            let total = 0;
            groups.forEach(g => {
                let shown = 0;
                g.rows.forEach(row => { const hide = only && row.hasAttribute('data-common'); row.hidden = hide; if (!hide) shown++; });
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
        if (!links.length) return;
        const items = links.map(link => ({ link, section: document.getElementById(link.getAttribute('href').slice(1)) })).filter(i => i.section);
        let current = null, queued = false;
        const update = () => {
            queued = false;
            // The current section is the last one whose top has passed the upper third of the screen.
            const mark = window.innerHeight * 0.35;
            let best = null;
            items.forEach(i => { if (i.section.getBoundingClientRect().top <= mark) best = i; });
            if (best === current) return;
            current = best;
            links.forEach(l => l.removeAttribute('aria-current'));
            if (!best) return;
            best.link.setAttribute('aria-current', 'true');
            const bar = best.link.parentElement;
            if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: best.link.offsetLeft - (bar.clientWidth - best.link.offsetWidth) / 2, behavior: 'smooth' });
        };
        const queue = () => { if (!queued) { queued = true; window.requestAnimationFrame(update); } };
        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue, { passive: true });
        update();
    }

    function initModal() {
        const modal = $('#socialGateModal');
        if (!modal) return;
        const previous = document.activeElement;
        const close = () => { modal.classList.remove('is-open'); document.removeEventListener('keydown', onKey); if (previous && previous.focus) previous.focus(); };
        const onKey = e => { if (e.key === 'Escape') close(); };
        $$('[data-close-modal]', modal).forEach(b => b.addEventListener('click', close));
        modal.addEventListener('click', e => { if (e.target === modal) close(); });
        document.addEventListener('keydown', onKey);
        const first = $('a, button', modal);
        if (first) first.focus();
    }

    function init() { initBilling(); initPlanSwitch(); initCompareTabs(); initFinder(); initFaq(); initDifferences(); initScrollSpy(); initModal(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();