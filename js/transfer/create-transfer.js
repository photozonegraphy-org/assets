/**
 * transfer/assets/create-transfer.js  (v3)
 *
 * v3 CHANGES FROM v2:
 *   - TRUE parallel uploads: v2 uploaded files one at a time in a
 *     sequential for-loop (await inside the loop, so file 2 only
 *     started once file 1's upload finished). v3 kicks off every
 *     file's upload concurrently via Promise.all, with a concurrency
 *     cap (see MAX_CONCURRENT_UPLOADS) so a 50-file transfer doesn't
 *     open 50 simultaneous XHRs and choke the connection — files
 *     queue and start as slots free up, and EVERY row's progress bar
 *     animates independently and simultaneously, which is what
 *     actually reads as "uploading together" rather than one-by-one.
 *   - New Pro fields: pinning toggle, per-file download-limit input.
 *   - Turnstile widget conditionally rendered/skipped based on
 *     window.PZT_LIMITS.skip_turnstile (server-provided, Pro-aware).
 */
(function () {
    'use strict';

    const CACHE_KEY = 'pzt_last_transfer_cache_v1';
    const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
    const MAX_CONCURRENT_UPLOADS = 4;

    const state = { files: [], folders: [] };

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
        pinToggle: document.getElementById('pztPinToggle'),
        downloadCapInput: document.getElementById('pztDownloadCap'),
        createBtn: document.getElementById('pztCreateBtn'),
        errorBanner: document.getElementById('pztErrorBanner'),
        formCard: document.getElementById('pztFormCard'),
        resultCard: document.getElementById('pztResultCard'),
        quotaBarFill: document.getElementById('pztQuotaBarFill'),
        quotaLabel: document.getElementById('pztQuotaLabel'),
        upgradeBanner: document.getElementById('pztUpgradeBanner'),
        recentList: document.getElementById('pztRecentList'),
        transferAnotherBtn: document.getElementById('pztTransferAnotherBtn'),
        overallProgress: document.getElementById('pztOverallProgress'),
        overallProgressFill: document.getElementById('pztOverallProgressFill'),
        overallProgressLabel: document.getElementById('pztOverallProgressLabel'),
    };

    const tier = window.PZT_TIER || 'free';
    const limits = window.PZT_LIMITS || {};

    init();

    async function init() {
        applyTierUI();
        bindDropzone();
        bindPasswordToggle();
        els.createBtn.addEventListener('click', handleCreateClick);
        if (els.transferAnotherBtn) els.transferAnotherBtn.addEventListener('click', handleTransferAnother);

        await loadQuotaStatus();
        if (limits.folders_allowed) await loadFolders();

        restoreCachedResultIfFresh();
        loadRecentTransfers();
    }

    // ---------------- Tier-based UI ----------------

    function applyTierUI() {
        if (tier === 'free') {
            if (els.upgradeBanner) {
                els.upgradeBanner.style.display = 'block';
                els.upgradeBanner.innerHTML =
                    '<strong>You\'re on the Free plan.</strong> Upgrade to PhotoZone Pro for 30GB transfers, ' +
                    '150GB monthly quota, password protection, folders, analytics, pinning, download limits, ' +
                    'custom branding, and no Turnstile checks. <a href="/pro/upgrade">Try Pro</a>';
            }
            hideRow('pztFolderRow');
            hideRow('pztMessageField');
            hideRow('pztTemplateRow');
            hideRow('pztPinRow');
            hideRow('pztDownloadCapRow');
            hideIfPresent(document.getElementById('pztShortLinkNote'));

            const pwRow = document.getElementById('pztPasswordRow');
            if (pwRow) pwRow.innerHTML = '<span class="pzt-badge pzt-badge-locked">Pro feature</span> Password protection <a href="/pro/upgrade">— Upgrade</a>';
        }

        // v3: Turnstile widget only rendered when actually required —
        // Pro skips it at creation time entirely.
        const turnstileContainer = document.querySelector('.cf-turnstile');
        if (turnstileContainer && limits.skip_turnstile) {
            turnstileContainer.style.display = 'none';
        }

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

    function hideRow(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    }
    function hideIfPresent(el) { if (el) el.style.display = 'none'; }

    // ---------------- File selection ----------------

    function bindDropzone() {
        els.dropzone.addEventListener('click', () => els.fileInput.click());
        els.fileInput.addEventListener('change', (e) => addFiles(e.target.files));
        ['dragenter', 'dragover'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => { e.preventDefault(); els.dropzone.classList.add('pzt-dragover'); })
        );
        ['dragleave', 'drop'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => { e.preventDefault(); els.dropzone.classList.remove('pzt-dragover'); })
        );
        els.dropzone.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
    }

    function addFiles(fileList) {
        for (const file of fileList) {
            state.files.push({ file, id: 'f_' + Math.random().toString(36).slice(2), progress: 0, done: false });
        }
        renderFileList();
    }

    function removeFile(id) {
        state.files = state.files.filter((f) => f.id !== id);
        renderFileList();
    }

    function renderFileList() {
        els.fileList.innerHTML = '';
        let total = 0;
        const COLLAPSE_THRESHOLD = 6;
        const showAll = els.fileList.dataset.showAll === '1';
        const visibleFiles = showAll ? state.files : state.files.slice(0, COLLAPSE_THRESHOLD);

        for (const entry of visibleFiles) {
            total += entry.file.size;
            els.fileList.appendChild(buildFileRow(entry));
        }
        for (let i = visibleFiles.length; i < state.files.length; i++) total += state.files[i].file.size;

        if (!showAll && state.files.length > COLLAPSE_THRESHOLD) {
            const moreBtn = document.createElement('button');
            moreBtn.type = 'button';
            moreBtn.className = 'pzt-btn pzt-btn-ghost';
            moreBtn.style.width = '100%';
            moreBtn.textContent = `Show all ${state.files.length} files`;
            moreBtn.addEventListener('click', () => { els.fileList.dataset.showAll = '1'; renderFileList(); });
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
        row.style.setProperty('--pzt-row-progress', entry.progress + '%');

        const icon = document.createElement('div');
        icon.className = 'pzt-file-icon';
        icon.textContent = fileTypeIcon(entry.file.type);

        const info = document.createElement('div');
        info.className = 'pzt-file-info';
        const nameEl = document.createElement('span');
        nameEl.className = 'pzt-file-name';
        nameEl.textContent = entry.file.name;
        nameEl.title = entry.file.name;
        const metaEl = document.createElement('span');
        metaEl.className = 'pzt-file-meta';
        metaEl.innerHTML = formatBytes(entry.file.size) + ' <span class="pzt-file-pct">' + (entry.done ? '' : (entry.progress ? entry.progress + '%' : '')) + '</span>';
        info.appendChild(nameEl);
        info.appendChild(metaEl);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'pzt-file-remove';
        removeBtn.setAttribute('aria-label', 'Remove');
        removeBtn.textContent = '\u00D7';
        removeBtn.addEventListener('click', () => removeFile(entry.id));

        row.appendChild(icon);
        row.appendChild(info);
        row.appendChild(removeBtn);
        if (entry.done) row.classList.add('pzt-file-done');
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
            if (limits.password_allowed) els.passwordField.style.display = els.passwordToggle.checked ? 'block' : 'none';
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
            els.quotaLabel.textContent = formatBytes(data.quota_used_bytes) + ' of ' + formatBytes(data.quota_total_bytes) + ' used this month';
        } catch (e) { /* non-critical */ }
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

    // ---------------- Recent uploads (24h cache) ----------------

    function restoreCachedResultIfFresh() {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return;
            const cached = JSON.parse(raw);
            if (!cached || Date.now() - cached.savedAt > CACHE_TTL_MS) { localStorage.removeItem(CACHE_KEY); return; }
            showResult(cached.data);
        } catch (e) { localStorage.removeItem(CACHE_KEY); }
    }

    function cacheResult(data) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data })); } catch (e) { /* non-critical */ }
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
                els.recentList.innerHTML = '<p style="font-size:0.82rem;color:var(--ink-4);">No recent transfers yet.</p>';
                return;
            }

            // Pinned transfers float to the top (Pro feature) —
            // server already orders by pin status, this is a
            // presentational grouping only.
            data.transfers.forEach((t) => {
                const row = document.createElement('div');
                row.className = 'pzt-recent-row';
                const pinIcon = t.is_pinned ? '📌 ' : '';
                const statusBadge = `<span class="pzt-badge pzt-status-${t.status}">${t.status}</span>`;
                const nameHtml = pinIcon + escapeHtml(t.title || 'Untitled transfer');
                const linkHtml = t.short_link
                    ? `<a href="${escapeHtml(t.short_link)}" target="_blank" rel="noopener">${escapeHtml(t.short_link)}</a>`
                    : '<span style="color:var(--ink-4);">Link only shown once at creation</span>';
                const analyticsLink = (limits.analytics_allowed && t.status === 'active') ? ` · <a href="/transfer/analytics.php?id=${t.id}">Analytics</a>` : '';
                const manageLinks = (t.status === 'active')
                    ? ` · <a href="#" data-pzt-action="revoke" data-transfer-id="${t.id}">Revoke</a> · <a href="#" data-pzt-action="regenerate" data-transfer-id="${t.id}">New link</a>` +
                      (limits.pinning_allowed ? ` · <a href="#" data-pzt-action="${t.is_pinned ? 'unpin' : 'pin'}" data-transfer-id="${t.id}">${t.is_pinned ? 'Unpin' : 'Pin'}</a>` : '')
                    : (['pending', 'expired', 'failed'].includes(t.status)) ? ` · <a href="#" data-pzt-action="delete" data-transfer-id="${t.id}">Delete</a>` : '';

                row.innerHTML = `
                    <div class="pzt-recent-main"><span class="pzt-recent-name">${nameHtml}</span>${statusBadge}</div>
                    <div class="pzt-recent-meta">${linkHtml} · ${t.file_count} file(s) · ${formatBytes(t.total_bytes)} · Expires ${escapeHtml(t.expires_at)}${analyticsLink}${manageLinks}</div>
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
                            const newUrl = data.short_code ? `https://photozonegraphy.com/transfer/${data.short_code}` : `https://photozonegraphy.com/transfer/${data.transfer_token}`;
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

    // ---------------- Create + upload flow (v3: TRUE parallelism) ----------------

    async function handleCreateClick() {
        clearError();
        if (state.files.length === 0) return;

        els.createBtn.disabled = true;
        els.createBtn.textContent = 'Creating transfer...';
        if (els.overallProgress) els.overallProgress.style.display = 'block';

        try {
            const filesMeta = state.files.map((f) => ({ name: f.file.name, size: f.file.size, type: f.file.type || 'application/octet-stream' }));

            const turnstileToken = (!limits.skip_turnstile && typeof turnstile !== 'undefined' && document.querySelector('.cf-turnstile'))
                ? turnstile.getResponse() : '';

            const wantsExifStrip = !!(els.exifToggle && els.exifToggle.checked);

            const payload = {
                csrf_token: window.PZT_CSRF_TOKEN,
                turnstile_token: turnstileToken,
                title: els.titleInput.value.trim(),
                expiry: els.expirySelect.value,
                password: (limits.password_allowed && els.passwordToggle && els.passwordToggle.checked) ? els.passwordField.querySelector('input').value : '',
                files: filesMeta,
                strip_exif: wantsExifStrip,
            };

            if (limits.message_allowed && els.messageInput) payload.message = els.messageInput.value.trim();
            if (limits.folders_allowed && els.folderSelect && els.folderSelect.value) payload.folder_id = parseInt(els.folderSelect.value, 10);
            if (limits.custom_branding_allowed && els.templateSelect && els.templateSelect.value) payload.template_id = els.templateSelect.value;
            if (limits.pinning_allowed && els.pinToggle) payload.is_pinned = els.pinToggle.checked;
            if (limits.download_cap_allowed && els.downloadCapInput && els.downloadCapInput.value) payload.max_downloads_per_file = parseInt(els.downloadCapInput.value, 10);

            const createRes = await fetch('/transfer/api/create.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
            });
            const createData = await createRes.json();
            if (!createRes.ok) throw new Error(createData.error || 'Failed to create transfer');

            await uploadAllFilesInParallel(createData);

            const finalizeRes = await fetch('/transfer/api/finalize.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZT_CSRF_TOKEN, transfer_id: createData.transfer_id }),
            });
            const finalizeData = await finalizeRes.json();
            if (!finalizeRes.ok) throw new Error(finalizeData.error || 'Failed to finalize transfer');

            const resultPayload = { token: createData.transfer_token, shortCode: createData.short_code, finalizeData };
            showResult(resultPayload);
            cacheResult(resultPayload);
            loadRecentTransfers();
        } catch (err) {
            showError(err.message || 'Something went wrong. Please try again.');
            els.createBtn.disabled = false;
            els.createBtn.textContent = 'Create Transfer';
        }
    }

    /**
     * v3 core change: uploads run with real concurrency (up to
     * MAX_CONCURRENT_UPLOADS at once) instead of v2's sequential
     * for-loop. A simple worker-pool pattern: MAX_CONCURRENT_UPLOADS
     * "lanes" each pull the next unstarted file off the queue as soon
     * as they finish their current one. Every row's progress bar
     * updates independently and simultaneously — this is what
     * actually produces the "uploading together" visual instead of a
     * single spinner marching down the list one at a time.
     */
    async function uploadAllFilesInParallel(createData) {
        const plan = createData.upload_plan;
        let nextIndex = 0;
        let completedBytes = 0;
        const totalBytes = state.files.reduce((sum, f) => sum + f.file.size, 0);

        updateOverallProgress(0, totalBytes);

        async function lane() {
            while (nextIndex < plan.length) {
                const myIndex = nextIndex++;
                const planEntry = plan[myIndex];
                const entry = state.files[planEntry.file_index];

                let uploadFile = entry.file;
                if (planEntry.strip_exif && window.PZTExif) {
                    uploadFile = await window.PZTExif.stripExifIfRequested(entry.file, true);
                }

                const onProgress = (pct) => {
                    updateFileProgress(entry.id, pct);
                };

                if (planEntry.mode === 'single') {
                    await uploadSingle(planEntry.upload_url, uploadFile, onProgress);
                } else {
                    await uploadMultipart(createData.transfer_id, planEntry, uploadFile, onProgress);
                }

                entry.done = true;
                entry.progress = 100;
                updateFileProgress(entry.id, 100, true);
                completedBytes += entry.file.size;
                updateOverallProgress(completedBytes, totalBytes);
            }
        }

        const lanes = [];
        for (let i = 0; i < Math.min(MAX_CONCURRENT_UPLOADS, plan.length); i++) {
            lanes.push(lane());
        }
        await Promise.all(lanes);
    }

    function updateOverallProgress(completed, total) {
        if (!els.overallProgressFill) return;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        els.overallProgressFill.style.width = pct + '%';
        if (els.overallProgressLabel) els.overallProgressLabel.textContent = `Uploading... ${pct}%`;
    }

    function uploadSingle(url, file, onProgress) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', url);
            xhr.upload.addEventListener('progress', (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); });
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
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZT_CSRF_TOKEN, transfer_id: transferId, key, upload_id: uploadId, part_number: partNumber }),
            });
            const signData = await signRes.json();
            if (!signRes.ok) throw new Error(signData.error || 'Failed to sign upload part');

            const etag = await uploadPart(signData.upload_url, blob);
            parts.push({ partNumber, etag });
            onProgress(Math.round((partNumber / partCount) * 100));
        }

        const completeRes = await fetch('/transfer/api/complete-part-upload.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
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
                } else reject(new Error('Part upload failed'));
            };
            xhr.onerror = () => reject(new Error('Network error during part upload'));
            xhr.send(blob);
        });
    }

    function updateFileProgress(fileId, pct, done) {
        const entry = state.files.find((f) => f.id === fileId);
        if (entry) entry.progress = pct;

        const row = els.fileList.querySelector(`[data-file-id="${fileId}"]`);
        if (!row) return;
        row.style.setProperty('--pzt-row-progress', pct + '%');
        const pctEl = row.querySelector('.pzt-file-pct');
        if (pctEl) pctEl.textContent = done ? '' : (pct ? pct + '%' : '');
        if (done) row.classList.add('pzt-file-done');
    }

    // ---------------- Result screen ----------------

    function showResult({ token, shortCode, finalizeData }) {
        els.formCard.style.display = 'none';
        els.resultCard.style.display = 'block';
        if (els.overallProgress) els.overallProgress.style.display = 'none';

        const url = shortCode ? `https://photozonegraphy.com/transfer/${shortCode}` : `https://photozonegraphy.com/transfer/${token}`;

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

    function showError(msg) { els.errorBanner.textContent = msg; els.errorBanner.style.display = 'block'; }
    function clearError() { els.errorBanner.style.display = 'none'; }
})();
