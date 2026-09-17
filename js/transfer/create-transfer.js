/**
 * transfer/assets/create-transfer.js  (v2)
 *
 * v2 CHANGES FROM v1:
 *   - Tier-aware: reads window.PZT_TIER + window.PZT_LIMITS (rendered
 *     server-side by create.php) to show/hide Pro-only controls and
 *     enforce client-side limits that mirror the server's (server
 *     remains the actual enforcement boundary — this is UX only).
 *   - Cleaner file-list rendering: replaced the old flat repeated
 *     <span class="pzt-file-name"> row style with a proper card list
 *     (see the DOM structure below) so multi-file selections don't
 *     read as a wall of raw markup-adjacent text.
 *   - EXIF-strip toggle wired to exif-strip.js, run per-file just
 *     before that file's upload begins.
 *   - Recent-uploads list: fetched from api/recent-transfers.php,
 *     cached in localStorage for 24h, and restored on page load so a
 *     reload shows the last transfer's details instantly. Cleared
 *     when the user clicks "Transfer Another File."
 *   - Folder selector, message field, template picker — all rendered
 *     conditionally based on tier.
 */
(function () {
    'use strict';

    const CACHE_KEY = 'pzt_last_transfer_cache_v1';
    const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 1 day, per product spec

    const state = {
        files: [], // { file: File, id: string }
        folders: [],
    };

    const els = {
        dropzone: document.getElementById('pztDropzone'),
        fileInput: document.getElementById('pztFileInput'),
        fileList: document.getElementById('pztFileList'),
        totalSize: document.getElementById('pztTotalSize'),
        expirySelect: document.getElementById('pztExpiry'),
        passwordToggle: document.getElementById('pztPasswordToggle'),
        passwordField: document.getElementById('pztPasswordField'),
        titleInput: document.getElementById('pztTitle'),
        messageField: document.getElementById('pztMessageField'),
        messageInput: document.getElementById('pztMessage'),
        folderSelect: document.getElementById('pztFolderSelect'),
        templateSelect: document.getElementById('pztTemplateSelect'),
        exifToggle: document.getElementById('pztExifToggle'),
        createBtn: document.getElementById('pztCreateBtn'),
        errorBanner: document.getElementById('pztErrorBanner'),
        formCard: document.getElementById('pztFormCard'),
        resultCard: document.getElementById('pztResultCard'),
        quotaBarFill: document.getElementById('pztQuotaBarFill'),
        quotaLabel: document.getElementById('pztQuotaLabel'),
        upgradeBanner: document.getElementById('pztUpgradeBanner'),
        recentList: document.getElementById('pztRecentList'),
        transferAnotherBtn: document.getElementById('pztTransferAnotherBtn'),
    };

    const tier = window.PZT_TIER || 'free';
    const limits = window.PZT_LIMITS || {};

    init();

    async function init() {
        applyTierUI();
        bindDropzone();
        bindPasswordToggle();
        els.createBtn.addEventListener('click', handleCreateClick);
        if (els.transferAnotherBtn) {
            els.transferAnotherBtn.addEventListener('click', handleTransferAnother);
        }

        await loadQuotaStatus();
        if (limits.folders_allowed) await loadFolders();

        restoreCachedResultIfFresh();
        loadRecentTransfers();
    }

    // ---------------- Tier-based UI ----------------

    function applyTierUI() {
        if (tier === 'free') {
            // Uploader page is NEVER gatekept for free users (product
            // requirement) — instead, Pro-only controls are hidden and
            // a soft upgrade nudge is shown, rather than blocking the
            // page entirely.
            if (els.upgradeBanner) {
                els.upgradeBanner.style.display = 'block';
                els.upgradeBanner.innerHTML =
                    '<strong>You\'re on the Free plan.</strong> Upgrade to PhotoZone Pro for 30GB transfers, ' +
                    '150GB monthly quota, password protection, folders, analytics, custom branding, and more. ' +
                    '<a href="/pro/upgrade">Try Pro</a>';
            }
            hideIfPresent(els.folderSelect, 'pztFolderRow');
            hideIfPresent(els.messageField);
            hideIfPresent(els.templateSelect, 'pztTemplateRow');
            hideIfPresent(document.getElementById('pztShortLinkNote'));

            const pwRow = document.getElementById('pztPasswordRow');
            if (pwRow) {
                pwRow.innerHTML = '<span class="pzt-badge pzt-badge-locked">Pro feature</span> Password protection <a href="/pro/upgrade">— Upgrade</a>';
            }
        }

        // Populate expiry options from the server-provided tier limits
        // so free users only ever see options they're actually allowed.
        if (limits.expiry_options && els.expirySelect) {
            els.expirySelect.innerHTML = '';
            Object.keys(limits.expiry_options).forEach((key) => {
                const label = { '24h': '24 hours', '3d': '3 days', '7d': '7 days', '15d': '15 days' }[key] || key;
                const opt = document.createElement('option');
                opt.value = key;
                opt.textContent = label;
                els.expirySelect.appendChild(opt);
            });
        }
    }

    function hideIfPresent(el, wrapperId) {
        const target = wrapperId ? document.getElementById(wrapperId) : el;
        if (target) target.style.display = 'none';
    }

    // ---------------- File selection ----------------

    function bindDropzone() {
        els.dropzone.addEventListener('click', () => els.fileInput.click());
        els.fileInput.addEventListener('change', (e) => addFiles(e.target.files));

        ['dragenter', 'dragover'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                els.dropzone.classList.add('pzt-dragover');
            })
        );
        ['dragleave', 'drop'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                els.dropzone.classList.remove('pzt-dragover');
            })
        );
        els.dropzone.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
    }

    function addFiles(fileList) {
        for (const file of fileList) {
            state.files.push({ file, id: 'f_' + Math.random().toString(36).slice(2) });
        }
        renderFileList();
    }

    function removeFile(id) {
        state.files = state.files.filter((f) => f.id !== id);
        renderFileList();
    }

    /**
     * v2: proper card-list rendering. The v1 layout put a raw
     * <span class="pzt-file-name"> directly inline with everything
     * else on the row, which — especially with many files selected —
     * read as an unstyled wall of markup-adjacent text. This renders
     * each file as a self-contained row with a file-type icon, a
     * truncated name, size, and a remove control, and collapses long
     * lists behind a "show all N files" toggle past 5 files so a
     * 50-file selection doesn't turn the page into a scroll of names.
     */
    function renderFileList() {
        els.fileList.innerHTML = '';
        let total = 0;

        const COLLAPSE_THRESHOLD = 5;
        const showAll = els.fileList.dataset.showAll === '1';
        const visibleFiles = showAll ? state.files : state.files.slice(0, COLLAPSE_THRESHOLD);

        for (const entry of visibleFiles) {
            total += entry.file.size;
            els.fileList.appendChild(buildFileRow(entry));
        }

        // running total still counts every file, even hidden ones
        for (let i = visibleFiles.length; i < state.files.length; i++) {
            total += state.files[i].file.size;
        }

        if (!showAll && state.files.length > COLLAPSE_THRESHOLD) {
            const moreBtn = document.createElement('button');
            moreBtn.type = 'button';
            moreBtn.className = 'pzt-btn pzt-btn-ghost';
            moreBtn.style.width = '100%';
            moreBtn.textContent = `Show all ${state.files.length} files`;
            moreBtn.addEventListener('click', () => {
                els.fileList.dataset.showAll = '1';
                renderFileList();
            });
            els.fileList.appendChild(moreBtn);
        }

        els.totalSize.textContent = formatBytes(total);
        const maxTransfer = limits.max_transfer_bytes || Infinity;
        els.createBtn.disabled = state.files.length === 0 || total > maxTransfer;
    }

    function buildFileRow(entry) {
        const row = document.createElement('div');
        row.className = 'pzt-file-row';
        row.dataset.fileId = entry.id;

        const icon = document.createElement('div');
        icon.className = 'pzt-file-icon';
        icon.textContent = fileTypeIcon(entry.file.type);

        const info = document.createElement('div');
        info.className = 'pzt-file-info';

        const nameEl = document.createElement('span');
        nameEl.className = 'pzt-file-name';
        nameEl.textContent = entry.file.name;
        nameEl.title = entry.file.name;

        const sizeEl = document.createElement('span');
        sizeEl.className = 'pzt-file-size';
        sizeEl.textContent = formatBytes(entry.file.size);

        info.appendChild(nameEl);
        info.appendChild(sizeEl);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'pzt-file-remove';
        removeBtn.setAttribute('aria-label', 'Remove');
        removeBtn.textContent = '\u00D7';
        removeBtn.addEventListener('click', () => removeFile(entry.id));

        row.appendChild(icon);
        row.appendChild(info);
        row.appendChild(removeBtn);
        return row;
    }

    function fileTypeIcon(mime) {
        if (mime.startsWith('image/')) return '🖼️';
        if (mime.startsWith('video/')) return '🎬';
        if (mime === 'application/pdf') return '📄';
        if (mime.startsWith('audio/')) return '🎵';
        return '📁';
    }

    function bindPasswordToggle() {
        if (!els.passwordToggle) return;
        els.passwordToggle.addEventListener('change', () => {
            if (limits.password_allowed) {
                els.passwordField.style.display = els.passwordToggle.checked ? 'block' : 'none';
            }
        });
    }

    // ---------------- Quota + folders ----------------

    async function loadQuotaStatus() {
        try {
            const res = await fetch('/transfer/api/quota-status.php');
            const data = await res.json();
            if (!res.ok) return;

            const pct = Math.min(100, (data.quota_used_bytes / data.quota_total_bytes) * 100);
            els.quotaBarFill.style.width = pct + '%';
            els.quotaLabel.textContent =
                formatBytes(data.quota_used_bytes) + ' of ' + formatBytes(data.quota_total_bytes) + ' used this month';
        } catch (e) { /* non-critical, real enforcement is server-side */ }
    }

    async function loadFolders() {
        if (!els.folderSelect) return;
        try {
            const res = await fetch('/transfer/api/folders.php');
            const data = await res.json();
            if (!res.ok) return;
            state.folders = data.folders || [];

            els.folderSelect.innerHTML = '<option value="">No folder</option>';
            state.folders.forEach((f) => {
                const opt = document.createElement('option');
                opt.value = f.id;
                opt.textContent = f.name + ' (' + f.transfer_count + ')';
                els.folderSelect.appendChild(opt);
            });
        } catch (e) { /* non-critical */ }
    }

    // ---------------- Recent uploads (with 24h localStorage cache) ----------------

    function restoreCachedResultIfFresh() {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return;
            const cached = JSON.parse(raw);
            if (!cached || Date.now() - cached.savedAt > CACHE_TTL_MS) {
                localStorage.removeItem(CACHE_KEY);
                return;
            }
            // Restore the result screen exactly as it looked after
            // creation, until the user explicitly clicks "Transfer
            // Another File" or the 24h window elapses.
            showResultFromCache(cached.data);
        } catch (e) {
            localStorage.removeItem(CACHE_KEY);
        }
    }

    function cacheResult(data) {
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
        } catch (e) { /* storage full/unavailable — non-critical */ }
    }

    function handleTransferAnother() {
        localStorage.removeItem(CACHE_KEY);
        els.resultCard.style.display = 'none';
        els.formCard.style.display = 'block';
        state.files = [];
        renderFileList();
        els.createBtn.disabled = false;
        els.createBtn.textContent = 'Create Transfer';
    }

    async function loadRecentTransfers() {
        if (!els.recentList) return;
        try {
            const res = await fetch('/transfer/api/recent-transfers.php');
            const data = await res.json();
            if (!res.ok) return;

            els.recentList.innerHTML = '';
            if (!data.transfers || data.transfers.length === 0) {
                els.recentList.innerHTML = '<p style="font-size:0.82rem;color:var(--pzt-ink-3);">No recent transfers yet.</p>';
                return;
            }

            data.transfers.forEach((t) => {
                const row = document.createElement('div');
                row.className = 'pzt-recent-row';

                const statusBadge = `<span class="pzt-badge pzt-status-${t.status}">${t.status}</span>`;
                const nameHtml = escapeHtml(t.title || 'Untitled transfer');
                const linkHtml = t.short_link
                    ? `<a href="${escapeHtml(t.short_link)}" target="_blank" rel="noopener">${escapeHtml(t.short_link)}</a>`
                    : '<span class="pzt-ink-3">Link only shown once at creation</span>';
                const analyticsLink = (limits.analytics_allowed && t.status === 'active')
                    ? ` &middot; <a href="/transfer/analytics.php?id=${t.id}">Analytics</a>` : '';
                const manageLinks = (t.status === 'active')
                    ? ` &middot; <a href="#" data-pzt-action="revoke" data-transfer-id="${t.id}">Revoke</a> &middot; <a href="#" data-pzt-action="regenerate" data-transfer-id="${t.id}">New link</a>`
                    : (t.status === 'pending' || t.status === 'expired' || t.status === 'failed')
                        ? ` &middot; <a href="#" data-pzt-action="delete" data-transfer-id="${t.id}">Delete</a>` : '';

                row.innerHTML = `
                    <div class="pzt-recent-main">
                        <span class="pzt-recent-name">${nameHtml}</span>
                        ${statusBadge}
                    </div>
                    <div class="pzt-recent-meta">
                        ${linkHtml} &middot; ${t.file_count} file(s) &middot; ${formatBytes(t.total_bytes)} &middot; Expires ${escapeHtml(t.expires_at)}${analyticsLink}${manageLinks}
                    </div>
                `;
                els.recentList.appendChild(row);
            });

            els.recentList.querySelectorAll('[data-pzt-action]').forEach((link) => {
                link.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const action = link.dataset.pztAction;
                    const transferId = parseInt(link.dataset.transferId, 10);

                    if (action === 'revoke' && !confirm('Revoke this link? It will stop working immediately.')) return;
                    if (action === 'delete' && !confirm('Delete this transfer permanently?')) return;

                    try {
                        const res = await fetch('/transfer/api/manage-transfer.php', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ csrf_token: window.PZT_CSRF_TOKEN, transfer_id: transferId, action }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || 'Action failed');

                        if (action === 'regenerate' && data.transfer_token) {
                            const newUrl = data.short_code
                                ? `https://photozonegraphy.com/transfer/${data.short_code}`
                                : `https://photozonegraphy.com/transfer/${data.transfer_token}`;
                            alert('New link generated:\n' + newUrl + '\n\nThe old link no longer works.');
                        }
                        loadRecentTransfers();
                    } catch (err) {
                        alert(err.message || 'Action failed.');
                    }
                });
            });
        } catch (e) { /* non-critical */ }
    }

    // ---------------- Create + upload flow ----------------

    async function handleCreateClick() {
        clearError();
        if (state.files.length === 0) return;

        els.createBtn.disabled = true;
        els.createBtn.textContent = 'Creating transfer...';

        try {
            const filesMeta = state.files.map((f) => ({
                name: f.file.name,
                size: f.file.size,
                type: f.file.type || 'application/octet-stream',
            }));

            const turnstileToken = (typeof turnstile !== 'undefined' && document.querySelector('.cf-turnstile'))
                ? turnstile.getResponse()
                : '';

            const wantsExifStrip = !!(els.exifToggle && els.exifToggle.checked);

            const payload = {
                csrf_token: window.PZT_CSRF_TOKEN,
                turnstile_token: turnstileToken,
                title: els.titleInput.value.trim(),
                expiry: els.expirySelect.value,
                password: (limits.password_allowed && els.passwordToggle && els.passwordToggle.checked)
                    ? els.passwordField.querySelector('input').value : '',
                files: filesMeta,
                strip_exif: wantsExifStrip,
            };

            if (limits.message_allowed && els.messageInput) payload.message = els.messageInput.value.trim();
            if (limits.folders_allowed && els.folderSelect && els.folderSelect.value) payload.folder_id = parseInt(els.folderSelect.value, 10);
            if (limits.custom_branding_allowed && els.templateSelect && els.templateSelect.value) payload.template_id = els.templateSelect.value;

            const createRes = await fetch('/transfer/api/create.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const createData = await createRes.json();
            if (!createRes.ok) throw new Error(createData.error || 'Failed to create transfer');

            for (const plan of createData.upload_plan) {
                const entry = state.files[plan.file_index];
                updateFileProgress(entry.id, 0);

                // Run EXIF strip (JPEG only, safe no-op otherwise)
                // BEFORE upload, per plan.strip_exif from the server
                // (server decided per-file whether stripping applies,
                // based on mime type — see create.php).
                let uploadFile = entry.file;
                if (plan.strip_exif && window.PZTExif) {
                    uploadFile = await window.PZTExif.stripExifIfRequested(entry.file, true);
                }

                if (plan.mode === 'single') {
                    await uploadSingle(plan.upload_url, uploadFile, (pct) => updateFileProgress(entry.id, pct));
                } else {
                    await uploadMultipart(createData.transfer_id, plan, uploadFile, (pct) => updateFileProgress(entry.id, pct));
                }
                updateFileProgress(entry.id, 100);
            }

            const finalizeRes = await fetch('/transfer/api/finalize.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZT_CSRF_TOKEN, transfer_id: createData.transfer_id }),
            });
            const finalizeData = await finalizeRes.json();
            if (!finalizeRes.ok) throw new Error(finalizeData.error || 'Failed to finalize transfer');

            const resultPayload = {
                token: createData.transfer_token,
                shortCode: createData.short_code,
                finalizeData,
            };
            showResult(resultPayload);
            cacheResult(resultPayload);
            loadRecentTransfers();
        } catch (err) {
            showError(err.message || 'Something went wrong. Please try again.');
            els.createBtn.disabled = false;
            els.createBtn.textContent = 'Create Transfer';
        }
    }

    function uploadSingle(url, file, onProgress) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', url);
            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
            });
            xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('Upload failed')));
            xhr.onerror = () => reject(new Error('Network error during upload'));
            xhr.send(file);
        });
    }

    async function uploadMultipart(transferId, plan, file, onProgress) {
        const { key, upload_id: uploadId, part_size: partSize, part_count: partCount } = plan;
        const parts = [];

        for (let i = 0; i < partCount; i++) {
            const partNumber = i + 1;
            const start = i * partSize;
            const end = Math.min(start + partSize, file.size);
            const blob = file.slice(start, end);

            const signRes = await fetch('/transfer/api/sign-part.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    csrf_token: window.PZT_CSRF_TOKEN, transfer_id: transferId, key, upload_id: uploadId, part_number: partNumber,
                }),
            });
            const signData = await signRes.json();
            if (!signRes.ok) throw new Error(signData.error || 'Failed to sign upload part');

            const etag = await uploadPart(signData.upload_url, blob);
            parts.push({ partNumber, etag });
            onProgress(Math.round((partNumber / partCount) * 100));
        }

        const completeRes = await fetch('/transfer/api/complete-part-upload.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ csrf_token: window.PZT_CSRF_TOKEN, transfer_id: transferId, key, upload_id: uploadId, parts }),
        });
        const completeData = await completeRes.json();
        if (!completeRes.ok) throw new Error(completeData.error || 'Failed to complete file upload');
    }

    function uploadPart(url, blob) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', url);
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    const etag = xhr.getResponseHeader('ETag');
                    resolve(etag ? etag.replace(/"/g, '') : '');
                } else {
                    reject(new Error('Part upload failed'));
                }
            };
            xhr.onerror = () => reject(new Error('Network error during part upload'));
            xhr.send(blob);
        });
    }

    function updateFileProgress(fileId, pct) {
        const row = els.fileList.querySelector(`[data-file-id="${fileId}"]`);
        if (!row) return;
        let track = row.querySelector('.pzt-progress-track');
        if (!track) {
            track = document.createElement('div');
            track.className = 'pzt-progress-track';
            track.innerHTML = '<div class="pzt-progress-fill"></div>';
            row.appendChild(track);
        }
        track.querySelector('.pzt-progress-fill').style.width = pct + '%';
    }

    // ---------------- Result screen ----------------

    function showResult({ token, shortCode, finalizeData }) {
        els.formCard.style.display = 'none';
        els.resultCard.style.display = 'block';

        const url = shortCode
            ? `https://photozonegraphy.com/transfer/${shortCode}`
            : `https://photozonegraphy.com/transfer/${token}`;

        document.getElementById('pztResultUrl').value = url;
        document.getElementById('pztResultSize').textContent = formatBytes(finalizeData.total_bytes);
        document.getElementById('pztResultCount').textContent = finalizeData.file_count + ' file(s)';
        document.getElementById('pztResultExpiry').textContent = new Date(finalizeData.expires_at.replace(' ', 'T')).toLocaleString();

        const copyBtn = document.getElementById('pztCopyBtn');
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(url);
            copyBtn.textContent = 'Copied!';
            setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
        };
    }

    function showResultFromCache(cached) {
        showResult(cached);
    }

    // ---------------- Utilities ----------------

    function formatBytes(bytes) {
        if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
        if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
        if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return bytes + ' B';
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function showError(msg) {
        els.errorBanner.textContent = msg;
        els.errorBanner.style.display = 'block';
    }
    function clearError() {
        els.errorBanner.style.display = 'none';
    }
})();
