'use strict';
(() => {
    const feed = document.querySelector('[data-feed]');
    if (feed && 'IntersectionObserver' in window) {
        let busy = false;
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) load();
        }, { rootMargin: '100px' });
        function observeNext() {
            const next = feed.querySelector('[data-more]');
            if (next) observer.observe(next);
        }
        async function load() {
            const next = feed.querySelector('[data-more]');
            if (!next || busy) return;
            busy = true;
            observer.unobserve(next);
            try {
                const url = new URL(next.href);
                url.searchParams.set('slice', '1');
                const response = await fetch(url, { credentials: 'same-origin' });
                if (!response.ok || response.redirected) return;
                const fragment = new DOMParser().parseFromString(await response.text(), 'text/html');
                const items = fragment.querySelector('[data-items]');
                if (!items) return;
                feed.querySelector('[data-items]').append(...Array.from(items.children));
                const more = fragment.querySelector('[data-more]');
                if (more) next.replaceWith(more); else next.remove();
                observeNext();
            } catch { /* The link still opens the next page. */ }
            finally { busy = false; }
        }
        observeNext();
    }

    const invite = document.getElementById('invitation');
    if (!invite) return;
    const { name, handle, uid, country, link, avatar } = invite.dataset;
    const card = document.getElementById('invite-card');
    const qr = document.getElementById('invite-qr');
    const status = invite.querySelector('[data-message]');
    const dialog = document.getElementById('invite-share');
    document.getElementById('invite-open').onclick = () => dialog.showModal();
    const native = document.getElementById('invite-native');
    if (navigator.share) {
        native.hidden = false;
        native.onclick = () => navigator.share({ title: 'PhotoZone Graphy invitation', url: link })
            .catch(error => { if (error.name !== 'AbortError') status.textContent = 'Choose another sharing option.'; });
    }
    document.getElementById('invite-copy').onclick = async event => {
        try { await navigator.clipboard.writeText(link); event.target.textContent = 'Link copied'; }
        catch {
            dialog.close(); const selection = getSelection(); const range = document.createRange();
            range.selectNodeContents(invite.querySelector('.ref-url')); selection.removeAllRanges(); selection.addRange(range);
            status.textContent = 'Your link is selected. Use Copy to share it.';
        }
    };

    function picture(url) {
        return new Promise(resolve => {
            if (!url) return resolve(null);
            const image = new Image();
            const timeout = setTimeout(() => resolve(null), 8000);
            image.crossOrigin = 'anonymous';
            image.onload = () => { clearTimeout(timeout); resolve(image); };
            image.onerror = () => { clearTimeout(timeout); resolve(null); };
            image.src = url;
        });
    }

    async function draw() {
        if (!window.QRCode) throw Error('QR code unavailable');
        await QRCode.toCanvas(qr, link, { width: 468, margin: 4, errorCorrectionLevel: 'M' });
        const photo = await picture(avatar);
        const ctx = card.getContext('2d');
        function label(value, x, y, size, width, font = 'Arial', color = '#183831') {
            ctx.fillStyle = color;
            ctx.font = size + 'px ' + font;
            while (ctx.measureText(value).width > width && size > 16) ctx.font = (--size) + 'px ' + font;
            ctx.fillText(value, x, y, width);
        }
        ctx.fillStyle = '#faf7ef'; ctx.fillRect(0, 0, 2400, 1500);
        ctx.fillStyle = '#173e34'; ctx.fillRect(0, 0, 2400, 230);
        label('PhotoZone Graphy', 110, 152, 104, 1500, 'Georgia', '#fff');
        label('MEMBER INVITATION', 1700, 142, 48, 590, 'Arial', '#eceddb');
        ctx.save(); ctx.beginPath(); ctx.arc(315, 566, 207, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#d7e2d6'; ctx.fillRect(108, 359, 414, 414);
        if (photo) {
            const side = Math.min(photo.naturalWidth, photo.naturalHeight);
            ctx.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, 108, 359, 414, 414);
        } else label((name || handle).trim().slice(0, 1).toUpperCase(), 243, 633, 188, 200, 'Georgia');
        ctx.restore();
        label(name || handle, 108, 952, 134, 1450, 'Georgia');
        label(handle, 110, 1052, 66, 1390);
        label([uid ? 'UID ' + uid : '', country].filter(Boolean).join('   ·   '), 110, 1170, 50, 1430);
        ctx.drawImage(qr, 1670, 515, 580, 580);
        label('Scan to join PhotoZone', 1650, 1170, 56, 660);
        ctx.fillStyle = '#aebcae'; ctx.fillRect(110, 1275, 2180, 3);
        label(link, 110, 1398, 50, 2170);
        if (!photo && avatar) status.textContent = 'Your profile image could not be loaded for export. The card uses your initial.';
        invite.querySelectorAll('[data-export]').forEach(b => b.disabled = false);
    }

    function pdf(canvas) {
        const jpeg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.97).split(',')[1]), c => c.charCodeAt(0));
        const encoder = new TextEncoder(), parts = [], offsets = [0];
        let length = 0;
        function add(value) { const bytes = typeof value === 'string' ? encoder.encode(value) : value; parts.push(bytes); length += bytes.length; }
        function object(id, body) { offsets[id] = length; add(id + ' 0 obj\n'); for (const part of body) add(part); add('\nendobj\n'); }
        add('%PDF-1.4\n');
        object(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
        object(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
        object(3, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 360] /Resources << /XObject << /Card 4 0 R >> >> /Contents 5 0 R >>']);
        object(4, ['<< /Type /XObject /Subtype /Image /Width 2400 /Height 1500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n', jpeg, '\nendstream']);
        const paint = 'q 576 0 0 360 0 0 cm /Card Do Q\n';
        object(5, ['<< /Length ' + paint.length + ' >>\nstream\n', paint, 'endstream']);
        const start = length;
        add('xref\n0 6\n0000000000 65535 f \n');
        for (const offset of offsets.slice(1)) add(String(offset).padStart(10, '0') + ' 00000 n \n');
        add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
        return new Blob(parts, { type: 'application/pdf' });
    }
    invite.querySelectorAll('[data-export]').forEach(button => button.onclick = async () => {
        try {
            const type = button.dataset.export;
            const blob = type === 'pdf' ? pdf(card) : await new Promise(resolve => card.toBlob(resolve, 'image/png'));
            if (!blob) throw Error();
            const href = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = href; a.download = 'PhotoZone-' + handle.slice(1) + '-invitation.' + type;
            document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 60000);
        } catch { status.textContent = 'Download failed. Your invitation link is still available.'; }
    });
    draw().catch(() => { status.textContent = 'The invitation artwork could not load. You can still share your link.'; });
})();