(() => {
    'use strict';

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /* ------------------------------------------------------------------
     * Monthly / yearly toggles.
     * <div class="bill-toggle" data-billing-target="#id"> sets data-billing
     * on the target; CSS shows the matching .pv-monthly / .pv-yearly view.
     * ---------------------------------------------------------------- */
    function initBilling() {
        const groups = $$('.bill-toggle[data-billing-target]');

        groups.forEach(group => {
            const target = $(group.dataset.billingTarget);
            if (!target) return;
            const buttons = $$('[data-billing]', group);

            const set = mode => {
                target.dataset.billing = mode;
                buttons.forEach(button => {
                    const active = button.dataset.billing === mode;
                    button.classList.toggle('active', active);
                    button.setAttribute('aria-pressed', String(active));
                });
            };

            buttons.forEach((button, index) => {
                button.addEventListener('click', () => set(button.dataset.billing));
                button.addEventListener('keydown', event => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === 'Home' ? 0
                        : event.key === 'End' ? buttons.length - 1
                        : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
                    buttons[next].focus();
                    set(buttons[next].dataset.billing);
                });
            });

            set(target.dataset.billing || 'yearly');
        });

        // "Switch to yearly and save X%" links inside the monthly price view
        $$('[data-switch]').forEach(link => {
            link.addEventListener('click', () => {
                const container = link.closest('[data-billing]');
                const group = groups.find(g => $(g.dataset.billingTarget) === container);
                const button = group && $(`[data-billing="${link.dataset.switch}"]`, group);
                if (button) button.click();
            });
        });
    }

    /* ------------------------------------------------------------------
     * "Show only differences": hides rows flagged data-common and any
     * group heading left with no visible rows.
     * ---------------------------------------------------------------- */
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

            let shownTotal = 0;
            groups.forEach(group => {
                let shown = 0;
                group.rows.forEach(row => {
                    const hide = only && row.hasAttribute('data-common');
                    row.hidden = hide;
                    if (!hide) shown++;
                });
                group.head.hidden = shown === 0;
                shownTotal += shown;
            });

            if (status) {
                status.textContent = only
                    ? `Showing ${shownTotal} features that differ between Free and Pro.`
                    : 'Showing all features.';
            }
        };

        box.addEventListener('change', apply);
        apply();
    }

    /* ------------------------------------------------------------------
     * FAQ accordion (one open at a time; deep links open their answer).
     * Without JS every answer stays visible (see CSS).
     * ---------------------------------------------------------------- */
    function initFaq() {
        const list = $('.faq-list');
        if (!list) return;
        const questions = $$('.faq-q', list);

        const toggle = (question, open) => {
            question.setAttribute('aria-expanded', String(open));
            question.closest('.faq-item').classList.toggle('open', open);
            const answer = document.getElementById(question.getAttribute('aria-controls'));
            if (answer) answer.hidden = !open;
        };

        questions.forEach(question => {
            question.addEventListener('click', () => {
                const open = question.getAttribute('aria-expanded') !== 'true';
                questions.forEach(other => toggle(other, other === question && open));
            });
        });

        const openFromHash = () => {
            const id = window.location.hash.slice(1);
            if (!id.startsWith('faq-answer-')) return;
            const question = questions.find(q => q.getAttribute('aria-controls') === id);
            if (question) {
                questions.forEach(other => toggle(other, other === question));
                question.scrollIntoView({ block: 'center' });
            }
        };

        list.dataset.ready = 'true';
        questions.forEach(question => toggle(question, false));
        openFromHash();
        window.addEventListener('hashchange', openFromHash);
    }

    /* ------------------------------------------------------------------
     * Sub-navigation: highlight the section currently in view.
     * ---------------------------------------------------------------- */
    function initScrollSpy() {
        const links = $$('.subnav a[href^="#"]');
        if (!links.length || !('IntersectionObserver' in window)) return;

        const sections = links
            .map(link => ({ link, section: document.getElementById(link.getAttribute('href').slice(1)) }))
            .filter(item => item.section);

        const setCurrent = link => links.forEach(other => {
            if (other === link) {
                other.setAttribute('aria-current', 'true');
                // keep the active chip visible in the horizontally scrolling bar on phones
                const bar = other.parentElement;
                const left = other.offsetLeft - (bar.clientWidth - other.offsetWidth) / 2;
                if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left, behavior: 'smooth' });
            } else {
                other.removeAttribute('aria-current');
            }
        });

        const visible = new Map();
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => visible.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0));
            let best = null;
            let bestRatio = 0;
            sections.forEach(item => {
                const ratio = visible.get(item.section) || 0;
                if (ratio > bestRatio) { best = item; bestRatio = ratio; }
            });
            if (best) setCurrent(best.link);
        }, { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.1, 0.25, 0.5, 1] });

        sections.forEach(item => observer.observe(item.section));
    }

    /* ------------------------------------------------------------------
     * Social-link gate modal: close button, Esc, backdrop click.
     * ---------------------------------------------------------------- */
    function initModal() {
        const modal = $('#socialGateModal');
        if (!modal) return;
        const previous = document.activeElement;
        const close = () => {
            modal.classList.remove('is-open');
            document.removeEventListener('keydown', onKey);
            if (previous && previous.focus) previous.focus();
        };
        const onKey = event => { if (event.key === 'Escape') close(); };

        $$('[data-close-modal]', modal).forEach(button => button.addEventListener('click', close));
        modal.addEventListener('click', event => { if (event.target === modal) close(); });
        document.addEventListener('keydown', onKey);
        const first = $('a, button', modal);
        if (first) first.focus();
    }

    /* Mobile comparison tabs: show one plan column at a time (like the classic table). */
    function initTabs() {
        const tabs = $('#ptTabs');
        const wrap = $('#plans-grid');
        if (!tabs || !wrap) return;
        const buttons = $$('.pt-tab', tabs);
        const mobile = window.matchMedia('(max-width: 760px)');
        const spans = () => $$('.pt-group-row td', wrap).forEach(cell => { cell.colSpan = mobile.matches ? 2 : 3; });
        const set = plan => {
            wrap.dataset.activePlan = plan;
            buttons.forEach(button => {
                const on = button.dataset.plan === plan;
                button.classList.toggle('active', on);
                button.setAttribute('aria-pressed', String(on));
            });
        };
        buttons.forEach(button => button.addEventListener('click', () => set(button.dataset.plan)));
        set(wrap.dataset.activePlan || 'pro');
        tabs.dataset.ready = 'true';
        wrap.dataset.tabsReady = 'true';
        spans();
        mobile.addEventListener('change', spans);
        window.addEventListener('beforeprint', () => $$('.pt-group-row td', wrap).forEach(c => { c.colSpan = 3; }));
        window.addEventListener('afterprint', spans);
    }

    function init() {
        initBilling();
        initDifferences();
        initTabs();
        initFaq();
        initScrollSpy();
        initModal();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
