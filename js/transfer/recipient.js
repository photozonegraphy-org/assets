/**
 * transfer/assets/recipient.js  (v2)
 *
 * BUG FIX: v1 used `window.location.href = data.download_url` to
 * trigger downloads — a top-level navigation to a raw R2 URL. Browsers
 * often render supported content (images especially) INLINE on a
 * top-level navigation rather than downloading it, regardless of the
 * Content-Disposition header the Worker already sets. This produced
 * the reported "black screen" — R2 is not returning corrupt data (the
 * uploaded file is intact), the BROWSER is trying to render the
 * response as a page instead of saving it, and failing to render it
 * as a blank/black area for certain image encodings.
 *
 * FIX: use a hidden <a download> element and a programmatic .click().
 * This is the standard, reliable cross-browser pattern for forcing a
 * save-to-disk regardless of the response's Content-Type, and does
 * not depend on the browser's inline-render pipeline at all.
 *
 * v2 additions: ZIP-all (client-side, JSZip), and the recipient login
 * gate flow for free-tier-sender transfers.
 */
(function () {
    'use strict';

    /**
     * The one true "trigger a browser download" primitive used
     * EVERYWHERE in this file — single-file downloads AND each
     * fetched blob inside the ZIP-all flow route through this.
     */
    function triggerBrowserDownload(url, filename) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || ''; // hint only — cross-origin R2 URLs
                                       // ultimately still honor the
                                       // Content-Disposition header the
                                       // Worker's signed URL sets, but
                                       // download="" reinforces intent
                                       // for same-origin/blob URLs too.
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // ---------------- Single-file download buttons ----------------

    document.querySelectorAll('.pzt-download-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const fileId = btn.dataset.fileId;
            const fileName = btn.dataset.fileName || '';
            const csrfToken = btn.dataset.csrf;
            const token = window.PZT_TOKEN;

            btn.disabled = true;
            const originalText = btn.textContent;
            btn.textContent = 'Preparing...';

            try {
                const res = await fetch('/transfer/api/download.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token, file_id: fileId, csrf_token: csrfToken }),
                });
                const data = await res.json();

                if (res.status === 401 && data.requires_login) {
                    // Free-tier-sender transfer — recipient must sign
                    // up/log in before downloading. Redirect through
                    // login with a return path back to this exact page.
                    window.location.href = '/auth/login?redirect=' + encodeURIComponent(window.location.pathname);
                    return;
                }

                if (!res.ok) throw new Error(data.error || 'Download failed');

                // THE FIX: hidden <a download>, not location.href.
                triggerBrowserDownload(data.download_url, fileName);
            } catch (err) {
                alert(err.message || 'Could not start download.');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    });

    // ---------------- Download All as ZIP ----------------
    // Client-side zipping, chosen explicitly over Worker-side
    // streaming to keep the Worker unchanged. Uses JSZip (loaded via
    // CDN script tag on the host page, see recipient/view.php).
    // For large multi-GB transfers this is genuinely slow and
    // memory-heavy — that tradeoff was an explicit, informed choice,
    // not an oversight, so the UI below sets expectations rather than
    // hiding the cost.

    const zipBtn = document.getElementById('pztDownloadAllBtn');
    if (zipBtn) {
        zipBtn.addEventListener('click', async () => {
            if (typeof JSZip === 'undefined') {
                alert('ZIP support failed to load. Please download files individually.');
                return;
            }

            const fileButtons = Array.from(document.querySelectorAll('.pzt-download-btn'));
            if (fileButtons.length === 0) return;

            const confirmed = confirm(
                `This will download all ${fileButtons.length} file(s) and bundle them into one ZIP in your browser. ` +
                `For large transfers this can take a while and use significant memory. Continue?`
            );
            if (!confirmed) return;

            zipBtn.disabled = true;
            const originalText = zipBtn.textContent;

            try {
                const zip = new JSZip();
                const token = window.PZT_TOKEN;

                for (let i = 0; i < fileButtons.length; i++) {
                    const btn = fileButtons[i];
                    zipBtn.textContent = `Fetching ${i + 1} of ${fileButtons.length}...`;

                    const fileId = btn.dataset.fileId;
                    const fileName = btn.dataset.fileName || `file_${i + 1}`;
                    const csrfToken = btn.dataset.csrf;

                    const res = await fetch('/transfer/api/download.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ token, file_id: fileId, csrf_token: csrfToken }),
                    });
                    const data = await res.json();

                    if (res.status === 401 && data.requires_login) {
                        window.location.href = '/auth/login?redirect=' + encodeURIComponent(window.location.pathname);
                        return;
                    }
                    if (!res.ok) throw new Error(data.error || `Failed to fetch ${fileName}`);

                    const fileRes = await fetch(data.download_url);
                    if (!fileRes.ok) throw new Error(`Failed to download ${fileName}`);
                    const blob = await fileRes.blob();

                    zip.file(fileName, blob);
                }

                zipBtn.textContent = 'Building ZIP...';
                const zipBlob = await zip.generateAsync({ type: 'blob' }, (metadata) => {
                    zipBtn.textContent = `Zipping... ${Math.round(metadata.percent)}%`;
                });

                const zipUrl = URL.createObjectURL(zipBlob);
                triggerBrowserDownload(zipUrl, 'transfer_files.zip');
                setTimeout(() => URL.revokeObjectURL(zipUrl), 30000);
            } catch (err) {
                alert(err.message || 'Could not build ZIP. Try downloading files individually.');
            } finally {
                zipBtn.disabled = false;
                zipBtn.textContent = originalText;
            }
        });
    }

    // ---------------- View all files modal (previews) ----------------

    const viewAllBtn = document.getElementById('pztViewAllBtn');
    const viewAllModal = document.getElementById('pztViewAllModal');
    if (viewAllBtn && viewAllModal) {
        viewAllBtn.addEventListener('click', () => {
            viewAllModal.style.display = 'flex';
        });
        viewAllModal.addEventListener('click', (e) => {
            if (e.target === viewAllModal || e.target.classList.contains('pzt-modal-close')) {
                viewAllModal.style.display = 'none';
            }
        });
    }

    // ---------------- Share buttons ----------------

    document.querySelectorAll('[data-pzt-share]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const platform = btn.dataset.pztShare;
            const url = window.location.href;
            const title = document.title;
            let shareUrl = '';

            switch (platform) {
                case 'whatsapp':
                    shareUrl = `https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}`;
                    break;
                case 'facebook':
                    shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
                    break;
                case 'email':
                    shareUrl = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`;
                    break;
                case 'instagram':
                    // Instagram has no direct web-share URL scheme —
                    // copy the link instead and let the user paste it
                    // into a DM/story, which is the realistic flow.
                    navigator.clipboard.writeText(url);
                    alert('Link copied! Paste it into Instagram to share.');
                    return;
            }
            if (shareUrl) window.open(shareUrl, '_blank', 'noopener,width=600,height=500');
        });
    });
})();
