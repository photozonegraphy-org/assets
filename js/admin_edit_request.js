function openModal(src) { document.getElementById('modalImg').src = src; document.getElementById('imgModal').classList.add('open'); document.body.style.overflow = 'hidden'; }
        function closeModal() { document.getElementById('imgModal').classList.remove('open'); document.body.style.overflow = ''; }
        function handleModalClick(e) { if (e.target === document.getElementById('imgModal')) closeModal(); }
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

        let toastTimer;
        function toast(msg, type = 'success') {
            const el = document.getElementById('toast');
            el.textContent = msg;
            el.className = 'toast show ' + type;
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => { el.className = 'toast'; }, 3000);
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('approved')) toast('Edit approved and applied.', 'success');
        if (params.get('rejected')) toast('Edit request rejected.', 'error');
