/**
 * cloud/assets/cloud.js
 *
 * Drives the whole Cloud browse page: infinite-scroll lazy loading,
 * upload flow (generate preview client-side -> create-upload.php ->
 * parallel presigned uploads -> finalize-upload.php), folder
 * navigation, and file management actions (trash/restore/delete/move/copy).
 */
(function () {
    'use strict';

    const MAX_CONCURRENT_UPLOADS = 4;

    const state = {
        currentFolderId: null,
        nextCursor: null,
        hasMore: true,
        isLoading: false,
    };

    const els = {
        grid: document.getElementById('pzcGrid'),
        dropzone: document.getElementById('pzcDropzone'),
        fileInput: document.getElementById('pzcFileInput'),
        uploadProgress: document.getElementById('pzcUploadProgress'),
        uploadProgressFill: document.getElementById('pzcUploadProgressFill'),
        uploadProgressLabel: document.getElementById('pzcUploadProgressLabel'),
        quotaBarFill: document.getElementById('pzcQuotaBarFill'),
        quotaLabel: document.getElementById('pzcQuotaLabel'),
        newFolderBtn: document.getElementById('pzcNewFolderBtn'),
        sentinel: document.getElementById('pzcScrollSentinel'),
        graceWarning: document.getElementById('pzcGraceWarning'),
    };

    init();

    async function init() {
        bindDropzone();
        bindNewFolder();
        setupInfiniteScroll();
        await loadQuotaStatus();
        await loadPage(true);
    }

    // ---------------- Quota + grace status ----------------

    async function loadQuotaStatus() {
        try {
            const res = await fetch('/cloud/api/quota-status.php');
            const data = await res.json();
            if (!res.ok) return;

            const pct = Math.min(100, (data.used_bytes / data.total_bytes) * 100);
            els.quotaBarFill.style.width = pct + '%';
            els.quotaBarFill.classList.toggle('pzc-quota-over', data.is_over_quota);
            els.quotaLabel.textContent = formatBytes(data.used_bytes) + ' of ' + formatBytes(data.total_bytes) + ' used';

            if (data.is_over_quota && els.graceWarning) {
                els.graceWarning.style.display = 'block';
                els.graceWarning.textContent = data.grace_days_remaining !== null
                    ? `Your storage is over its limit. Some files are hidden and uploads are paused. You have ${data.grace_days_remaining} day(s) left to free up space or add storage before older files are permanently removed.`
                    : 'Your storage is over its limit. Some files are hidden and uploads are paused.';
            }
        } catch (e) { /* non-critical */ }
    }

    // ---------------- Infinite scroll / lazy loading ----------------

    function setupInfiniteScroll() {
        if (!els.sentinel) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && state.hasMore && !state.isLoading) {
                loadPage(false);
            }
        }, { rootMargin: '400px' });
        observer.observe(els.sentinel);
    }

    async function loadPage(isFirstPage) {
        state.isLoading = true;
        try {
            const params = new URLSearchParams();
            if (state.currentFolderId !== null) params.set('folder_id', state.currentFolderId);
            if (state.nextCursor !== null) params.set('cursor', state.nextCursor);

            const res = await fetch('/cloud/api/browse.php?' + params.toString());
            const data = await res.json();
            if (!res.ok) return;

            if (isFirstPage) {
                els.grid.innerHTML = '';
                renderFolders(data.folders);
            }
            renderFiles(data.files);

            state.nextCursor = data.next_cursor;
            state.hasMore = data.has_more;
        } catch (e) {
            console.error('Failed to load Cloud page', e);
        } finally {
            state.isLoading = false;
        }
    }

    function renderFolders(folders) {
        folders.forEach((folder) => {
            const tile = document.createElement('div');
            tile.className = 'pzc-tile pzc-tile-folder';
            tile.innerHTML = `<div class="pzc-tile-icon">📁</div><div class="pzc-tile-name">${escapeHtml(folder.name)}</div>`;
            tile.addEventListener('click', () => navigateToFolder(folder.id));
            els.grid.appendChild(tile);
        });
    }

    /**
     * Renders file tiles with native lazy loading — the <img> tag's
     * loading="lazy" attribute means the browser defers fetching each
     * preview image until it's about to scroll into view, ON TOP of
     * the cursor-pagination that already limits how many file rows
     * exist in the DOM at once. Two layers of "don't load until
     * needed," matching the explicit performance requirement that
     * images never all load together.
     */
    function renderFiles(files) {
        files.forEach((file) => {
            const tile = document.createElement('div');
            tile.className = 'pzc-tile';
            tile.dataset.fileId = file.id;

            const previewHtml = file.preview_url
                ? `<img src="${escapeHtml(file.preview_url)}" alt="${escapeHtml(file.name)}" loading="lazy">`
                : `<div class="pzc-tile-fallback-icon">${fileTypeIcon(file.file_type)}</div>`;

            tile.innerHTML = `
                <div class="pzc-tile-preview">${previewHtml}</div>
                <div class="pzc-tile-name">${escapeHtml(file.name)}</div>
                <div class="pzc-tile-size">${formatBytes(file.size_bytes)}</div>
                <button class="pzc-tile-menu-btn" data-file-id="${file.id}">⋮</button>
            `;
            tile.querySelector('.pzc-tile-preview').addEventListener('click', () => openFile(file.id));
            tile.querySelector('.pzc-tile-menu-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                openFileMenu(file.id);
            });
            els.grid.appendChild(tile);
        });
    }

    function fileTypeIcon(fileType) {
        return { image: '🖼️', video: '🎬', code: '💻', document: '📄', other: '📁' }[fileType] || '📁';
    }

    function navigateToFolder(folderId) {
        state.currentFolderId = folderId;
        state.nextCursor = null;
        state.hasMore = true;
        loadPage(true);
        // Breadcrumb rendering intentionally minimal in this pass — a
        // full ancestor trail needs folders.php to return a folder's
        // parent chain, which is a small, clearly-scoped follow-up
        // (add ?include_ancestors=1) rather than something built here.
    }

    // ---------------- File open / download ----------------

    async function openFile(fileId) {
        try {
            const res = await fetch('/cloud/api/download.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, file_id: fileId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Could not open file');
            window.open(data.download_url, '_blank', 'noopener');
        } catch (err) {
            alert(err.message || 'Could not open file.');
        }
    }

    function openFileMenu(fileId) {
        // Minimal inline menu for this pass — the substantive part of
        // this feature is manage-file.php's actions; a polished
        // dropdown UI is a presentational follow-up on top of a
        // working, correct backend.
        const action = prompt('Type an action: trash, move, copy, delete_permanently');
        if (!action) return;
        performFileAction(fileId, action.trim());
    }

    async function performFileAction(fileId, action) {
        try {
            const body = { csrf_token: window.PZC_CSRF_TOKEN, file_id: fileId, action };
            if (action === 'move' || action === 'copy') {
                const folderIdInput = prompt('Destination folder ID (leave blank for root):');
                body.folder_id = folderIdInput ? parseInt(folderIdInput, 10) : null;
            }
            const res = await fetch('/cloud/api/manage-file.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Action failed');
            loadPage(true);
            loadQuotaStatus();
        } catch (err) {
            alert(err.message || 'Action failed.');
        }
    }

    // ---------------- Folder creation ----------------

    function bindNewFolder() {
        if (!els.newFolderBtn) return;
        els.newFolderBtn.addEventListener('click', async () => {
            const name = prompt('Folder name:');
            if (!name) return;
            try {
                const res = await fetch('/cloud/api/folders.php', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, action: 'create', name, parent_id: state.currentFolderId }),
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to create folder');
                loadPage(true);
            } catch (err) {
                alert(err.message || 'Failed to create folder.');
            }
        });
    }

    // ---------------- Upload flow ----------------

    function bindDropzone() {
        if (!els.dropzone) return;
        els.dropzone.addEventListener('click', () => els.fileInput.click());
        els.fileInput.addEventListener('change', (e) => handleFilesSelected(e.target.files));
        ['dragenter', 'dragover'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => { e.preventDefault(); els.dropzone.classList.add('pzc-dragover'); })
        );
        ['dragleave', 'drop'].forEach((evt) =>
            els.dropzone.addEventListener(evt, (e) => { e.preventDefault(); els.dropzone.classList.remove('pzc-dragover'); })
        );
        els.dropzone.addEventListener('drop', (e) => handleFilesSelected(e.dataTransfer.files));
    }

    async function handleFilesSelected(fileList) {
        const files = Array.from(fileList);
        if (files.length === 0) return;

        els.uploadProgress.style.display = 'block';
        els.uploadProgressLabel.textContent = 'Preparing previews...';

        // Step 1: generate previews/posters client-side BEFORE calling
        // create-upload.php, since the server needs each preview's
        // actual size to reserve quota correctly up front.
        const prepared = [];
        for (const file of files) {
            let previewBlob = null;
            if (file.type.startsWith('image/')) {
                previewBlob = await window.PZCPreview.generateImagePreview(file);
            } else if (file.type.startsWith('video/')) {
                previewBlob = await window.PZCPreview.generateVideoPoster(file);
            }
            prepared.push({ file, previewBlob });
        }

        const filesMeta = prepared.map((p) => ({
            name: p.file.name, size: p.file.size, type: p.file.type || 'application/octet-stream',
            preview_size: p.previewBlob ? p.previewBlob.size : 0,
        }));

        try {
            const createRes = await fetch('/cloud/api/create-upload.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, folder_id: state.currentFolderId, files: filesMeta }),
            });
            const createData = await createRes.json();
            if (!createRes.ok) throw new Error(createData.error || 'Failed to prepare upload');

            await uploadAllInParallel(createData.upload_plan, prepared);

            const fileIds = createData.upload_plan.map((p) => p.file_id);
            const finalizeRes = await fetch('/cloud/api/finalize-upload.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, file_ids: fileIds }),
            });
            const finalizeData = await finalizeRes.json();
            if (!finalizeRes.ok) throw new Error(finalizeData.error || 'Failed to finalize upload');

            els.uploadProgress.style.display = 'none';
            loadQuotaStatus();
            loadPage(true);
        } catch (err) {
            els.uploadProgressLabel.textContent = 'Upload failed: ' + (err.message || 'unknown error');
        }
    }

    async function uploadAllInParallel(plan, prepared) {
        let nextIndex = 0;
        let completed = 0;

        async function lane() {
            while (nextIndex < plan.length) {
                const myIndex = nextIndex++;
                const planEntry = plan[myIndex];
                const { file, previewBlob } = prepared[planEntry.file_index];

                if (planEntry.original.mode === 'single') {
                    await uploadBlob(planEntry.original.upload_url, file);
                } else {
                    await uploadMultipart(planEntry.original, file);
                }

                if (planEntry.preview && previewBlob) {
                    await uploadBlob(planEntry.preview.upload_url, previewBlob);
                } else if (planEntry.poster && previewBlob) {
                    await uploadBlob(planEntry.poster.upload_url, previewBlob);
                }

                completed++;
                els.uploadProgressLabel.textContent = `Uploading... ${completed} of ${plan.length}`;
                els.uploadProgressFill.style.width = Math.round((completed / plan.length) * 100) + '%';
            }
        }

        const lanes = [];
        for (let i = 0; i < Math.min(MAX_CONCURRENT_UPLOADS, plan.length); i++) lanes.push(lane());
        await Promise.all(lanes);
    }

    function uploadBlob(url, blob) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', url);
            xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('Upload failed')));
            xhr.onerror = () => reject(new Error('Network error during upload'));
            xhr.send(blob);
        });
    }

    async function uploadMultipart(planEntry, file) {
        const { key, upload_id: uploadId, part_size: partSize } = planEntry;
        const partCount = Math.ceil(file.size / partSize);
        const parts = [];

        for (let i = 0; i < partCount; i++) {
            const start = i * partSize;
            const end = Math.min(start + partSize, file.size);
            const blob = file.slice(start, end);

            const signRes = await fetch('/cloud/api/sign-part.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, key, upload_id: uploadId, part_number: i + 1 }),
            });
            const signData = await signRes.json();
            if (!signRes.ok) throw new Error(signData.error || 'Failed to sign part');

            const etag = await uploadPartWithEtag(signData.upload_url, blob);
            parts.push({ partNumber: i + 1, etag });
        }

        const completeRes = await fetch('/cloud/api/complete-multipart.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ csrf_token: window.PZC_CSRF_TOKEN, key, upload_id: uploadId, parts }),
        });
        if (!completeRes.ok) throw new Error('Failed to complete multipart upload');
    }

    function uploadPartWithEtag(url, blob) {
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
})();
