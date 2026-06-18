        const tabs = document.querySelectorAll('.tab-btn');
        const cards = document.querySelectorAll('.appeal-card');
        function filterCards(status) {
            cards.forEach(card => {
                card.classList.toggle('hidden', status !== 'all' && card.dataset.status !== status);
            });
        }
        tabs.forEach(tab => {
            tab.addEventListener('click', function () {
                tabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                filterCards(this.dataset.tab);
            });
        });

        filterCards('pending'); 
        function confirmAction(event, form) {
            const btn = event.submitter;
            const action = btn?.value;
            if (!action) return true;
            const msg = action === 'approve'
                ? 'Approve this appeal and restore the image?'
                : 'Reject this appeal? The user will be notified.';
            if (!confirm(msg)) { event.preventDefault(); return false; }
            return true;
        }

        function openModal(src) {
            document.getElementById('modalImg').src = src;
            document.getElementById('imgModal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeModal(e) {
            if (e.target === document.getElementById('imgModal')) closeModalBtn();
        }

        function closeModalBtn() {
            document.getElementById('imgModal').classList.remove('open');
            document.body.style.overflow = '';
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeModalBtn();
        });

        let toastTimer;
        function toast(msg, type = 'success') {
            const el = document.getElementById('toast');
            el.textContent = msg;
            el.className = 'toast show ' + type;
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => { el.className = 'toast'; }, 2800);
        }

        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('success') === '1') toast('Appeal processed successfully.', 'success');
        if (urlParams.get('error') === '1') toast('Something went wrong. Try again.', 'error');
