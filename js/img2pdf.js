'use strict';
window.addEventListener('scroll', () => {
    const d = document.documentElement.scrollHeight - innerHeight;
    document.getElementById('readProgress').style.width = (d > 0 ? scrollY / d * 100 : 0) + '%';
}, { passive: true });

const ro = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
}), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
document.querySelectorAll('[data-r]').forEach(el => ro.observe(el));

let toastTm;
function toast(msg, type = 'ok') {
    const t = document.getElementById('toast'), i = document.getElementById('toastIcon'), m = document.getElementById('toastMsg');
    i.className = type === 'ok' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
    m.textContent = msg; t.className = 'toast ' + type + ' show';
    clearTimeout(toastTm); toastTm = setTimeout(() => t.classList.remove('show'), 3200);
}
function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }

window.togglePanel = (header) => { header.parentElement.classList.toggle('open'); };

/* ==========================================================================
   State: one entry per image. `canvas` always holds the CURRENT edited
   pixels (post crop/rotate); `originalCanvas` is kept untouched so the
   editor's "Reset to Original" genuinely restores it.
   ========================================================================== */
let images = []; // { id, file, originalCanvas, canvas, rotation, name }
let nextId = 1;
let orientation = 'portrait';
let fnMode = 'default';

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const workspace = document.getElementById('workspace');
const thumbGrid = document.getElementById('thumbGrid');

uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('dragover'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
uploadZone.addEventListener('drop', e => { e.preventDefault(); uploadZone.classList.remove('dragover'); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); });
uploadZone.addEventListener('click', (e) => { if (e.target.id !== 'uzAddBtn' && !e.target.closest('#uzAddBtn')) fileInput.click(); });
document.getElementById('uzAddBtn').addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
fileInput.addEventListener('change', e => { if (e.target.files.length) handleFiles(e.target.files); e.target.value = ''; });

const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'];

async function handleFiles(fileList) {
    const files = [...fileList].filter(f => SUPPORTED.includes(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name));
    const rejected = fileList.length - files.length;
    if (!files.length) { toast('No supported image files found.', 'err'); return; }
    if (rejected > 0) toast(`${rejected} unsupported file${rejected > 1 ? 's' : ''} skipped.`, 'err');

    for (const file of files) {
        try {
            const canvas = await fileToCanvas(file);
            images.push({
                id: nextId++, file, originalCanvas: canvas, canvas,
                rotation: 0, cropRect: null, name: file.name
            });
        } catch (e) { console.error(e); }
    }
    uploadZone.classList.add('has-file');
    document.getElementById('uzTitle').textContent = images.length + ' image' + (images.length > 1 ? 's' : '') + ' loaded';
    workspace.classList.add('active');
    renderThumbs();
    updateFnPreview();
    updateEstimate();
    document.getElementById('convertBtn').disabled = images.length === 0;
    document.getElementById('batchBtn').disabled = images.length === 0;
}

function fileToCanvas(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = img.naturalHeight;
            c.getContext('2d').drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            resolve(c);
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not decode ' + file.name)); };
        img.src = url;
    });
}

/* -----------------------------
   Thumbnail grid + drag-to-reorder
----------------------------- */
let dragSrcIdx = null;

function renderThumbs() {
    thumbGrid.innerHTML = '';
    images.forEach((img, idx) => {
        const card = document.createElement('div');
        card.className = 'thumb-card';
        card.draggable = true;
        card.dataset.idx = idx;

        const imgEl = document.createElement('img');
        imgEl.src = img.canvas.toDataURL('image/jpeg', 0.7);
        card.appendChild(imgEl);

        const badge = document.createElement('div');
        badge.className = 'thumb-order-badge';
        badge.textContent = idx + 1;
        card.appendChild(badge);

        const actions = document.createElement('div');
        actions.className = 'thumb-actions';
        actions.innerHTML = `
            <button class="thumb-action-btn" title="Edit" onclick="openEditor(${img.id})"><i class="fa-solid fa-pen"></i></button>
            <button class="thumb-action-btn danger" title="Remove" onclick="removeImage(${img.id})"><i class="fa-solid fa-xmark"></i></button>
        `;
        card.appendChild(actions);

        const overlay = document.createElement('div');
        overlay.className = 'thumb-overlay';
        overlay.innerHTML = `<div class="thumb-name">${escH(img.name)}</div><div class="thumb-size">${img.canvas.width}×${img.canvas.height}</div>`;
        card.appendChild(overlay);

        const handle = document.createElement('div');
        handle.className = 'thumb-drag-handle';
        handle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';
        card.appendChild(handle);

        card.addEventListener('dragstart', e => {
            dragSrcIdx = idx; card.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', () => { card.classList.remove('dragging'); renderThumbs(); });
        card.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drag-over'); });
        card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
        card.addEventListener('drop', e => {
            e.preventDefault(); card.classList.remove('drag-over');
            const targetIdx = idx;
            if (dragSrcIdx === null || dragSrcIdx === targetIdx) return;
            const [moved] = images.splice(dragSrcIdx, 1);
            images.splice(targetIdx, 0, moved);
            dragSrcIdx = null;
            renderThumbs();
            updateEstimate();
        });

        thumbGrid.appendChild(card);
    });

    const addCard = document.createElement('div');
    addCard.className = 'thumb-add-card';
    addCard.innerHTML = '<i class="fa-solid fa-plus"></i><span>Add more</span>';
    addCard.onclick = () => fileInput.click();
    thumbGrid.appendChild(addCard);

    document.getElementById('wsCount').textContent = images.length;
}

window.removeImage = (id) => {
    images = images.filter(i => i.id !== id);
    renderThumbs(); updateEstimate(); updateFnPreview();
    const has = images.length > 0;
    document.getElementById('convertBtn').disabled = !has;
    document.getElementById('batchBtn').disabled = !has;
    if (!has) {
        uploadZone.classList.remove('has-file');
        document.getElementById('uzTitle').textContent = 'Drop images here — single or multiple';
        workspace.classList.remove('active');
        document.getElementById('resultsPanel').classList.remove('show');
    }
};
window.clearAllImages = () => {
    if (!images.length) return;
    images = [];
    renderThumbs();
    uploadZone.classList.remove('has-file');
    document.getElementById('uzTitle').textContent = 'Drop images here — single or multiple';
    workspace.classList.remove('active');
    document.getElementById('resultsPanel').classList.remove('show');
    toast('All images removed.', 'ok');
};
window.sortAlpha = () => { images.sort((a, b) => a.name.localeCompare(b.name)); renderThumbs(); updateEstimate(); toast('Sorted alphabetically.', 'ok'); };
window.reverseOrder = () => { images.reverse(); renderThumbs(); updateEstimate(); toast('Order reversed.', 'ok'); };

function escH(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* ==========================================================================
   Per-image editor: rotate + crop. Operates on a working copy so
   "Cancel" never touches the real image state.
   ========================================================================== */
let editorImgId = null, editorWorkCanvas = null, editorRotation = 0;
let editorCropRect = null, editorDrag = null, editorScale = 1;

window.openEditor = (id) => {
    const item = images.find(i => i.id === id);
    if (!item) return;
    editorImgId = id;
    editorWorkCanvas = cloneCanvas(item.canvas);
    editorRotation = 0;
    editorCropRect = null;
    document.getElementById('editorTitle').textContent = 'Edit — ' + item.name;
    document.getElementById('editorOverlay').classList.add('show');
    drawEditorCanvas();
    setupEditorCropEvents();
};
window.closeEditor = () => { document.getElementById('editorOverlay').classList.remove('show'); editorImgId = null; };

function cloneCanvas(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0); return c;
}

function drawEditorCanvas() {
    const wrap = document.getElementById('editorCanvasWrap');
    const cv = document.getElementById('editorCanvas'), ov = document.getElementById('editorOverlayCanvas');
    const maxW = wrap.clientWidth || 560, maxH = 380;

    let srcW = editorWorkCanvas.width, srcH = editorWorkCanvas.height;
    const rotated90 = (editorRotation % 180 !== 0);
    const dispW = rotated90 ? srcH : srcW, dispH = rotated90 ? srcW : srcH;
    editorScale = Math.min(maxW / dispW, maxH / dispH, 1);
    const cw = Math.round(dispW * editorScale), ch = Math.round(dispH * editorScale);

    cv.width = cw; cv.height = ch; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    ov.width = cw; ov.height = ch; ov.style.width = cw + 'px'; ov.style.height = ch + 'px';

    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate(editorRotation * Math.PI / 180);
    ctx.drawImage(editorWorkCanvas, -srcW * editorScale / 2, -srcH * editorScale / 2, srcW * editorScale, srcH * editorScale);
    ctx.restore();

    drawEditorOverlay();
}

function drawEditorOverlay() {
    const ov = document.getElementById('editorOverlayCanvas');
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, ov.width, ov.height);
    const info = document.getElementById('editorCropInfo');
    if (!editorCropRect || editorCropRect.w < 3 || editorCropRect.h < 3) {
        info.textContent = 'Drag on the image to draw a crop selection (optional)';
        return;
    }
    const { x, y, w, h } = editorCropRect;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, ov.width, ov.height);
    ctx.clearRect(x, y, w, h);
    ctx.strokeStyle = '#0b6e5c'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    const realW = Math.round(w / editorScale), realH = Math.round(h / editorScale);
    info.textContent = `Crop selection: ${realW} × ${realH} px`;
}

let editorEventsBound = false;
function setupEditorCropEvents() {
    if (editorEventsBound) return;
    editorEventsBound = true;
    const ov = document.getElementById('editorOverlayCanvas');
    let drawing = false, start = null;
    function pos(e) {
        const r = ov.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX, cy = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: Math.max(0, Math.min(ov.width, cx - r.left)), y: Math.max(0, Math.min(ov.height, cy - r.top)) };
    }
    ov.addEventListener('mousedown', e => { const p = pos(e); drawing = true; start = p; editorCropRect = { x: p.x, y: p.y, w: 0, h: 0 }; });
    ov.addEventListener('mousemove', e => { if (!drawing) return; const p = pos(e); editorCropRect.w = p.x - start.x; editorCropRect.h = p.y - start.y; normalizeCrop(); drawEditorOverlay(); });
    window.addEventListener('mouseup', () => { drawing = false; });
    ov.addEventListener('touchstart', e => { const p = pos(e); drawing = true; start = p; editorCropRect = { x: p.x, y: p.y, w: 0, h: 0 }; }, { passive: true });
    ov.addEventListener('touchmove', e => { if (!drawing) return; const p = pos(e); editorCropRect.w = p.x - start.x; editorCropRect.h = p.y - start.y; normalizeCrop(); drawEditorOverlay(); }, { passive: true });
    ov.addEventListener('touchend', () => { drawing = false; }, { passive: true });
}
function normalizeCrop() {
    let { x, y, w, h } = editorCropRect;
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    editorCropRect = { x, y, w, h };
}

window.editorRotate = (deg) => { editorRotation = (editorRotation + deg + 360) % 360; editorCropRect = null; drawEditorCanvas(); };
window.editorClearCrop = () => { editorCropRect = null; drawEditorOverlay(); };
window.editorReset = () => {
    const item = images.find(i => i.id === editorImgId);
    if (!item) return;
    editorWorkCanvas = cloneCanvas(item.originalCanvas);
    editorRotation = 0; editorCropRect = null;
    drawEditorCanvas();
    toast('Reset to original image.', 'ok');
};

window.editorApply = () => {
    const item = images.find(i => i.id === editorImgId);
    if (!item) return;

    // Bake rotation into a fresh canvas
    let srcW = editorWorkCanvas.width, srcH = editorWorkCanvas.height;
    const rotated90 = (editorRotation % 180 !== 0);
    const outW = rotated90 ? srcH : srcW, outH = rotated90 ? srcW : srcH;
    const rotatedCanvas = document.createElement('canvas');
    rotatedCanvas.width = outW; rotatedCanvas.height = outH;
    const rctx = rotatedCanvas.getContext('2d');
    rctx.save();
    rctx.translate(outW / 2, outH / 2);
    rctx.rotate(editorRotation * Math.PI / 180);
    rctx.drawImage(editorWorkCanvas, -srcW / 2, -srcH / 2);
    rctx.restore();

    let finalCanvas = rotatedCanvas;
    if (editorCropRect && editorCropRect.w > 3 && editorCropRect.h > 3) {
        const sx = editorCropRect.x / editorScale, sy = editorCropRect.y / editorScale;
        const sw = editorCropRect.w / editorScale, sh = editorCropRect.h / editorScale;
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = Math.round(sw); cropCanvas.height = Math.round(sh);
        cropCanvas.getContext('2d').drawImage(rotatedCanvas, sx, sy, sw, sh, 0, 0, cropCanvas.width, cropCanvas.height);
        finalCanvas = cropCanvas;
    }

    item.canvas = finalCanvas;
    closeEditor();
    renderThumbs();
    updateEstimate();
    toast('Changes applied to image.', 'ok');
};

/* -----------------------------
   Settings
----------------------------- */
window.setOrientation = (o, btn) => {
    orientation = o;
    document.querySelectorAll('.orient-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateEstimate();
};
window.onQualityInput = () => {
    const v = document.getElementById('qualitySlider').value;
    document.getElementById('qualitySlider').style.setProperty('--pct', v + '%');
    document.getElementById('qualityVal').textContent = v + '%';
    updateEstimate();
};

/* -----------------------------
   Filename
----------------------------- */
window.setFnMode = (mode, btn) => {
    fnMode = mode;
    document.querySelectorAll('.fn-opt-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('customNameRow').style.display = mode === 'custom' ? 'block' : 'none';
    updateFnPreview();
};
window.updateFnPreview = () => {
    const base = buildBaseFilename();
    const label = document.getElementById('fnPreviewLabel');
    const preview = document.getElementById('fnPreview');
    if (!images.length) { label.textContent = '— add images to see preview'; preview.textContent = '—'; return; }
    label.textContent = base + '.pdf';
    preview.innerHTML = '<strong>' + escH(base) + '.pdf</strong>';
};
function buildBaseFilename() {
    if (fnMode === 'custom') {
        const c = document.getElementById('customNameInput').value.trim();
        return c || 'photozone_pdf';
    }
    if (fnMode === 'clean') return `converted_${images.length}_images`;
    return `photozonegraphy_${images.length}_images`;
}

/* ==========================================================================
   Live estimated file size — samples actual re-encoded byte sizes at the
   chosen quality rather than guessing, so the number is meaningfully close
   to the real output rather than a rough formula.
   ========================================================================== */
let estimateDebounce = null;
window.updateEstimate = () => {
    clearTimeout(estimateDebounce);
    estimateDebounce = setTimeout(computeEstimate, 200);
};
function computeEstimate() {
    const el = document.getElementById('estimateVal');
    if (!images.length) { el.textContent = '—'; return; }
    const quality = parseInt(document.getElementById('qualitySlider').value) / 100;
    let total = 0;
    images.forEach(item => {
        const dataUrl = item.canvas.toDataURL('image/jpeg', quality);
        // base64 -> byte length approximation
        total += Math.round(dataUrl.length * 0.75);
    });
    total += 2048 * images.length; // rough per-page PDF overhead
    el.textContent = '≈ ' + fmtBytes(total);
}

/* ==========================================================================
   PDF generation — combined
   ========================================================================== */
window.createCombinedPDF = async () => {
    if (!images.length) { toast('Add at least one image first.', 'err'); return; }
    const btn = document.getElementById('convertBtn');
    btn.disabled = true;
    showProgress('Preparing PDF…');
    hideError();
    try {
        const blob = await buildCombinedPdfBlob(p => setProgress(p));
        const fname = buildBaseFilename() + '.pdf';
        showResults([{ blob, fname, icon: 'fa-file-pdf', color: 'linear-gradient(135deg,#0b6e5c,#084d40)', label: 'Combined PDF', desc: images.length + ' page' + (images.length > 1 ? 's' : '') + ' · ' + fmtBytes(blob.size) }]);
        toast('PDF created!', 'ok');
    } catch (err) {
        showError('Error creating PDF: ' + err.message);
    } finally {
        hideProgress();
        btn.disabled = false;
    }
};

function buildCombinedPdfBlob(onProgress) {
    return new Promise((resolve, reject) => {
        try {
            const { jsPDF } = window.jspdf;
            const sizeOption = document.getElementById('pageSizeSelect').value;
            const marginMm = Math.max(0, parseInt(document.getElementById('marginInput').value) || 0);
            const canvasColor = document.getElementById('canvasColor').value;
            const quality = parseInt(document.getElementById('qualitySlider').value) / 100;
            const pxToMm = 25.4 / 96;

            let pdf = null;
            const total = images.length;
            images.forEach((item, i) => {
                onProgress && onProgress(Math.round((i / total) * 100));
                const canvas = item.canvas;
                const imgWidthMm = canvas.width * pxToMm, imgHeightMm = canvas.height * pxToMm;
                let pageW, pageH;
                if (sizeOption === 'fit') { pageW = imgWidthMm; pageH = imgHeightMm; }
                else {
                    const presets = { a4: [210, 297], letter: [216, 279], legal: [216, 356], a3: [297, 420] };
                    let [w, h] = presets[sizeOption] || presets.a4;
                    if (orientation === 'landscape') [w, h] = [h, w];
                    pageW = w; pageH = h;
                }
                if (!pdf) {
                    pdf = new jsPDF({ orientation: pageW > pageH ? 'landscape' : 'portrait', unit: 'mm', format: [pageW, pageH] });
                } else {
                    pdf.addPage([pageW, pageH], pageW > pageH ? 'landscape' : 'portrait');
                }
                pdf.setFillColor(canvasColor);
                pdf.rect(0, 0, pageW, pageH, 'F');
                const maxW = pageW - marginMm * 2, maxH = pageH - marginMm * 2;
                const scale = Math.min(maxW / imgWidthMm, maxH / imgHeightMm);
                const rw = imgWidthMm * scale, rh = imgHeightMm * scale;
                const x = (pageW - rw) / 2, y = (pageH - rh) / 2;
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                pdf.addImage(dataUrl, 'JPEG', x, y, rw, rh, undefined, 'FAST');
            });
            onProgress && onProgress(100);
            resolve(pdf.output('blob'));
        } catch (e) { reject(e); }
    });
}

/* -----------------------------
   Batch export — one PDF per image, zipped
----------------------------- */
window.createBatchZip = async () => {
    if (!images.length) { toast('Add at least one image first.', 'err'); return; }
    if (typeof JSZip === 'undefined') { toast('ZIP library failed to load. Please refresh.', 'err'); return; }
    const btn = document.getElementById('batchBtn');
    btn.disabled = true;
    showProgress('Building individual PDFs…');
    hideError();
    try {
        const { jsPDF } = window.jspdf;
        const marginMm = Math.max(0, parseInt(document.getElementById('marginInput').value) || 0);
        const canvasColor = document.getElementById('canvasColor').value;
        const quality = parseInt(document.getElementById('qualitySlider').value) / 100;
        const sizeOption = document.getElementById('pageSizeSelect').value;
        const pxToMm = 25.4 / 96;
        const zip = new JSZip();

        images.forEach((item, i) => {
            setProgress(Math.round((i / images.length) * 100));
            const canvas = item.canvas;
            const imgWidthMm = canvas.width * pxToMm, imgHeightMm = canvas.height * pxToMm;
            let pageW, pageH;
            if (sizeOption === 'fit') { pageW = imgWidthMm; pageH = imgHeightMm; }
            else {
                const presets = { a4: [210, 297], letter: [216, 279], legal: [216, 356], a3: [297, 420] };
                let [w, h] = presets[sizeOption] || presets.a4;
                if (orientation === 'landscape') [w, h] = [h, w];
                pageW = w; pageH = h;
            }
            const pdf = new jsPDF({ orientation: pageW > pageH ? 'landscape' : 'portrait', unit: 'mm', format: [pageW, pageH] });
            pdf.setFillColor(canvasColor);
            pdf.rect(0, 0, pageW, pageH, 'F');
            const maxW = pageW - marginMm * 2, maxH = pageH - marginMm * 2;
            const scale = Math.min(maxW / imgWidthMm, maxH / imgHeightMm);
            const rw = imgWidthMm * scale, rh = imgHeightMm * scale;
            const x = (pageW - rw) / 2, y = (pageH - rh) / 2;
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            pdf.addImage(dataUrl, 'JPEG', x, y, rw, rh, undefined, 'FAST');
            const base = item.name.replace(/\.[^.]+$/, '') || ('image_' + (i + 1));
            zip.file(base + '.pdf', pdf.output('blob'));
        });

        setProgress(90);
        const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
        setProgress(100);
        const fname = buildBaseFilename() + '_batch.zip';
        showResults([{ blob: zipBlob, fname, icon: 'fa-file-zipper', color: 'linear-gradient(135deg,#2855a0,#1a3a74)', label: 'Batch ZIP', desc: images.length + ' individual PDF' + (images.length > 1 ? 's' : '') + ' · ' + fmtBytes(zipBlob.size) }]);
        toast('Batch ZIP created!', 'ok');
    } catch (err) {
        showError('Error creating batch export: ' + err.message);
    } finally {
        hideProgress();
        btn.disabled = false;
    }
};

/* -----------------------------
   Progress / error / results UI
----------------------------- */
function showProgress(text) {
    document.getElementById('progressWrap').style.display = 'block';
    document.getElementById('progressText').textContent = text;
    setProgress(0);
}
function setProgress(p) { document.getElementById('progressFill').style.width = p + '%'; }
function hideProgress() { setTimeout(() => { document.getElementById('progressWrap').style.display = 'none'; }, 400); }
function showError(msg) { const el = document.getElementById('errorMsg'); document.getElementById('errorText').textContent = msg; el.classList.add('show'); }
function hideError() { document.getElementById('errorMsg').classList.remove('show'); }

function showResults(items) {
    const panel = document.getElementById('resultsPanel');
    const body = document.getElementById('resultsBody');
    document.getElementById('resultsSub').textContent = items.length + ' file' + (items.length > 1 ? 's' : '') + ' generated';
    body.innerHTML = '';
    items.forEach(it => {
        const url = URL.createObjectURL(it.blob);
        const row = document.createElement('div');
        row.className = 'dl-row';
        row.innerHTML = `
            <div class="dl-row-icon" style="background:${it.color}"><i class="fa-solid ${it.icon}"></i></div>
            <div class="dl-row-text"><div class="dl-row-fmt">${escH(it.label)}</div><div class="dl-row-desc">${escH(it.desc)}</div></div>
            <a class="dl-btn-final" href="${url}" download="${escH(it.fname)}"><i class="fa-solid fa-download"></i> Download</a>
        `;
        body.appendChild(row);
    });
    panel.classList.add('show');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
