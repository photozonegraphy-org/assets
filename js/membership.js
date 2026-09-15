(() => {
    'use strict';

    // Existing IDs and price classes remain compatible with the page markup.
    function billingToggle(plan, monthlyClass, yearlyClass) {
        const card = document.getElementById(`plan-pro-${plan}`);
        const monthly = document.getElementById(`${plan}MonthlyBtn`);
        const yearly = document.getElementById(`${plan}YearlyBtn`);
        const monthPrice = card?.querySelector(monthlyClass);
        const yearPrice = card?.querySelector(yearlyClass);
        if (!monthly || !yearly || !monthPrice || !yearPrice) return;
        const buttons = [monthly, yearly];
        function set(isYearly) {
            buttons.forEach((button, index) => {
                const active = index === (isYearly ? 1 : 0);
                button.classList.toggle('active', active);
                button.setAttribute('aria-pressed', String(active));
            });
            monthPrice.style.display = isYearly ? 'none' : 'block';
            yearPrice.style.display = isYearly ? 'block' : 'none';
            const bonusRow = plan === 'local' ? document.getElementById('bonusRow') : null;
            if (bonusRow) bonusRow.style.display = isYearly ? 'flex' : 'none';
        }
        buttons.forEach((button, index) => {
            button.addEventListener('click', () => set(index === 1));
            button.addEventListener('keydown', event => {
                if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
                buttons[next].focus();
                set(next === 1);
            });
        });
        set(yearly.classList.contains('active'));
    }

    function init() {
        billingToggle('local', '.price-monthly', '.price-yearly');
        billingToggle('foreign', '.price-monthly-foreign', '.price-yearly-foreign');

        const tabs = document.getElementById('ptTabs');
        const wrap = document.getElementById('plans-grid');
        if (tabs && wrap) {
            const buttons = Array.from(tabs.querySelectorAll('.pt-tab'));
            const mobile = window.matchMedia('(max-width: 860px)');
            const updateSpans = () => wrap.querySelectorAll('.pt-group-row td').forEach(cell => {
                cell.colSpan = mobile.matches ? 2 : 4;
            });
            function activate(plan) {
                if (!buttons.some(button => button.dataset.targetPlan === plan)) return;
                wrap.dataset.activePlan = plan;
                buttons.forEach(button => {
                    const active = button.dataset.targetPlan === plan;
                    button.classList.toggle('active', active);
                    button.setAttribute('aria-pressed', String(active));
                });
            }
            buttons.forEach((button, index) => {
                button.addEventListener('click', () => activate(button.dataset.targetPlan));
                button.addEventListener('keydown', event => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
                        : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
                    buttons[next].focus();
                    activate(buttons[next].dataset.targetPlan);
                });
            });
            function activateLinkedPlan() {
                const linkedPlan = window.location.hash === '#plan-pro-local' ? 'local'
                    : window.location.hash === '#plan-pro-foreign' ? 'foreign' : null;
                if (!linkedPlan) return false;
                activate(linkedPlan);
                const heading = document.getElementById(`plan-pro-${linkedPlan}`);
                if (heading) heading.scrollIntoView({ block: 'start' });
                return true;
            }
            activate(wrap.dataset.activePlan || 'foreign');
            tabs.dataset.tabsReady = 'true';
            wrap.dataset.tabsReady = 'true';
            updateSpans();
            activateLinkedPlan();
            window.addEventListener('hashchange', activateLinkedPlan);
            mobile.addEventListener('change', updateSpans);
            window.addEventListener('beforeprint', () => wrap.querySelectorAll('.pt-group-row td').forEach(cell => cell.colSpan = 4));
            window.addEventListener('afterprint', updateSpans);
        }

        const faqList = document.querySelector('.faq-list');
        if (faqList) {
            const questions = Array.from(faqList.querySelectorAll('.faq-q'));
            questions.forEach(question => {
                question.addEventListener('click', () => {
                    const shouldOpen = question.getAttribute('aria-expanded') !== 'true';
                    questions.forEach(other => {
                        const open = other === question && shouldOpen;
                        other.setAttribute('aria-expanded', String(open));
                        other.parentElement.classList.toggle('open', open);
                        const answer = document.getElementById(other.getAttribute('aria-controls'));
                        if (answer) answer.hidden = !open;
                    });
                });
            });
            faqList.dataset.faqReady = 'true';
        }

        // Keep content visible even when observers or animations are unavailable.
        document.querySelectorAll('.reveal').forEach(element => element.classList.add('vis'));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
