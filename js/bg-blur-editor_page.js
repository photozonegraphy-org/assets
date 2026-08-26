/* ==========================================================================
   PhotoZone Graphy — Tools: AI Background Blur Editor
   Mirrors the bg-remover_page.js architecture (same globals, same event
   patterns, same undo/redo snapshot approach) so the two tools feel and
   behave consistently, but this one keeps the subject SHARP and blurs
   everything else, using a real subject mask instead of a cutout.
   ========================================================================== */

window.addEventListener('scroll', () => {
    const d = document.documentElement.scrollHeight - innerHeight;
    document.getElementById('readProgress').style.width = (d > 0 ? scrollY / d * 100 : 0) + '%';
}, { passive: true });

const rObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); }
}), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));

function showToast(msg, dur = 2800, type = '') {
    const t = document.getElementById('toast'); t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove('show'), dur);
}
function setStatus(type, text) {
    document.getElementById('statusDot').className = 'status-dot ' + type;
    document.getElementById('statusText').textContent = text;
}
function setProcSub(t) { document.getElementById('procSubText').textContent = t; }
function setProcBar(p) { document.getElementById('procBar').style.width = Math.min(100, p) + '%'; }

/* Collapsible side cards (accordion) */
window.toggleSideCard = (header) => { header.parentElement.classList.toggle('open'); };

/* ==========================================================================
   MODEL LOADING — cascading fallback chain
   Order: MediaPipe Selfie Segmentation -> @imgly/background-removal -> null
   (null means the caller should fall back to the smart centered-oval mask)

   Preloading starts the moment the page loads (per product decision), but
   the model is only ever *used* once the person clicks "Auto Detect Subject".
   This overlaps the download with the time the user spends looking at the
   page / choosing a file, without surprising them with tool activity.
   ========================================================================== */
const MODEL_BACKEND = { NONE: 'none', MEDIAPIPE: 'mediapipe', IMGLY: 'imgly' };
let modelBackend = MODEL_BACKEND.NONE;
let modelReadyPromise = null;
let mpSegmenter = null;
let imglyRemoveBg = null;

function preloadModels() {
    if (modelReadyPromise) return modelReadyPromise;
    modelReadyPromise = (async () => {
        // Attempt 1: MediaPipe Selfie Segmentation (small, fast, purpose-built for
        // person/subject masking — this is what we want most of the time).
        try {
            const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
            const fileset = await vision.FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
            );
            mpSegmenter = await vision.ImageSegmenter.createFromOptions(fileset, {
                baseOptions: {
                    modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
                    delegate: 'GPU'
                },
                runningMode: 'IMAGE',
                outputCategoryMask: false,
                outputConfidenceMasks: true
            });
            modelBackend = MODEL_BACKEND.MEDIAPIPE;
            return true;
        } catch (err) {
            console.warn('MediaPipe segmenter unavailable, will try fallback:', err);
        }

        // Attempt 2: @imgly/background-removal (larger, slower, but reliable —
        // same library the bg-remover tool already uses on this site).
        try {
            const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
            imglyRemoveBg = mod.removeBackground;
            modelBackend = MODEL_BACKEND.IMGLY;
            return true;
        } catch (err) {
            console.warn('imgly background-removal unavailable, falling back to centered-oval mask:', err);
        }

        // Both CDNs failed (offline, blocked, etc.) — the smart oval fallback
        // in performOvalDetection() will be used instead. Not an error state;
        // the tool remains fully usable.
        modelBackend = MODEL_BACKEND.NONE;
        return false;
    })();
    return modelReadyPromise;
}
// Kick off preloading immediately on page load, per product decision —
// this overlaps download time with the user browsing/choosing a file.
preloadModels();

/* ==========================================================================
   STATE
   ========================================================================== */
let originalFile = null, originalImg = null, origImgSrc = null;
let imgW = 0, imgH = 0;
let maskData = null;           // Float32Array, 0 (background) .. 1 (subject), at imgW x imgH resolution
let maskCanvas = null;         // offscreen canvas mirroring maskData, used for brush/eraser painting
let maskCtx = null;
let hasDetection = false;

let previewCanvas, ctx, previewWrap, processingOverlay, uploadZone, workspace, fileInput;
let overlayCanvas, overlayCtx;   // brush cursor + interaction layer, screen-space

let currentZoom = 1, rotation = 0, flipH = false, flipV = false;
let isComparing = false;

let blurMode = 'gaussian';
let bokehShape = 'circle';
let maskTool = 'brush';
let adjTarget = 'all';
let showMaskOverlay = true;
let invertMask = false;
let isPainting = false;
let autoDownloadEnabled = false;

let historyItems = [];         // { thumbDataUrl, maskData snapshot } — visual history strip
let undoStack = [], redoStack = [];

const defaults = {
    blurIntensity: 15, blurQuality: 3, motionAngle: 0, bokehSize: 15,
    brushSize: 25, brushHardness: 80, brushOpacity: 100,
    adjFeather: 3, adjChoke: 0, adjSmooth: 0, adjMaskOpacity: 100,
    adjExposure: 0, adjBrightness: 100, adjContrast: 100,
    adjHighlights: 0, adjShadows: 0, adjSaturation: 100,
    adjHue: 0, adjClarity: 0, adjVignette: 0
};

/* ==========================================================================
   INIT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    previewCanvas = document.getElementById('previewCanvas');
    ctx = previewCanvas.getContext('2d', { willReadFrequently: true });
    overlayCanvas = document.getElementById('overlayCanvas');
    overlayCtx = overlayCanvas.getContext('2d');
    previewWrap = document.getElementById('previewWrap');
    processingOverlay = document.getElementById('processingOverlay');
    uploadZone = document.getElementById('uploadZone');
    workspace = document.getElementById('workspace');
    fileInput = document.getElementById('fileInput');

    fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

    uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
    uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
    uploadZone.addEventListener('drop', e => {
        e.preventDefault(); uploadZone.classList.remove('drag-over');
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    uploadZone.addEventListener('click', () => fileInput.click());

    overlayCanvas.addEventListener('mousedown', startPaint);
    overlayCanvas.addEventListener('mousemove', paintMove);
    window.addEventListener('mouseup', endPaint);
    overlayCanvas.addEventListener('mouseleave', () => { updateBrushCursor(null); });
    overlayCanvas.addEventListener('touchstart', e => { e.preventDefault(); startPaint(touchToMouse(e)); }, { passive: false });
    overlayCanvas.addEventListener('touchmove', e => { e.preventDefault(); paintMove(touchToMouse(e)); }, { passive: false });
    overlayCanvas.addEventListener('touchend', endPaint);

    document.addEventListener('keydown', e => {
        const tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        if (!originalImg) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); downloadResult('png'); }
        else if (e.key.toLowerCase() === 'c') { toggleCompare(); }
        else if (e.key.toLowerCase() === 'b') { setMaskTool('brush', document.getElementById('btnBrush')); }
        else if (e.key.toLowerCase() === 'e') { setMaskTool('eraser', document.getElementById('btnEraser')); }
        else if (e.key === '+' || e.key === '=') { zoomIn(); }
        else if (e.key === '-') { zoomOut(); }
    });

    window.addEventListener('resize', () => { if (originalImg) fitZoom(); });

    updateBrushPreview();
    updateAllLabels();
});

function touchToMouse(e) {
    const t = e.touches[0] || e.changedTouches[0];
    return { clientX: t.clientX, clientY: t.clientY };
}

/* ==========================================================================
   FILE HANDLING
   ========================================================================== */
function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) { showToast('Please select a valid image file.', 2800, 'err'); return; }
    originalFile = file;
    if (origImgSrc) URL.revokeObjectURL(origImgSrc);
    origImgSrc = URL.createObjectURL(file);

    const img = new Image();
    img.onload = () => {
        originalImg = img;
        imgW = img.naturalWidth; imgH = img.naturalHeight;

        const MAX_DIM = 2200;
        if (imgW > MAX_DIM || imgH > MAX_DIM) {
            const scale = MAX_DIM / Math.max(imgW, imgH);
            imgW = Math.round(imgW * scale);
            imgH = Math.round(imgH * scale);
        }

        document.getElementById('infoW').textContent = imgW + 'px';
        document.getElementById('infoH').textContent = imgH + 'px';
        document.getElementById('infoFmt').textContent = file.type.replace('image/', '').toUpperCase();
        document.getElementById('infoSize').textContent = file.size < 1048576 ? (file.size / 1024).toFixed(1) + ' KB' : (file.size / 1048576).toFixed(2) + ' MB';
        document.getElementById('imageInfoGrid').style.display = 'grid';

        setupMask();
        uploadZone.style.display = 'none';
        workspace.classList.add('active');

        resetAllAdjSilent();
        rotation = 0; flipH = false; flipV = false; currentZoom = 1;
        undoStack = []; redoStack = []; updateUndoRedoButtons();
        historyItems = []; renderHistory();
        hasDetection = false;

        fitZoom();
        renderFrame();
        setStatus('idle', 'Ready — click Auto Detect Subject to begin');
        showToast('Image loaded. Click "Auto Detect Subject" to blur the background.', 3400);
    };
    img.onerror = () => showToast('Could not load that image.', 2800, 'err');
    img.src = origImgSrc;
}

function setupMask() {
    previewCanvas.width = imgW; previewCanvas.height = imgH;
    overlayCanvas.width = imgW; overlayCanvas.height = imgH;
    maskCanvas = document.createElement('canvas');
    maskCanvas.width = imgW; maskCanvas.height = imgH;
    maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    // Start fully "background" (0) — nothing sharp until detection or painting.
    maskData = new Float32Array(imgW * imgH);
}

/* ==========================================================================
   AUTO DETECT SUBJECT — cascading chain
   ========================================================================== */
window.autoDetect = async () => {
    if (!originalImg) return;
    processingOverlay.classList.remove('error');
    processingOverlay.classList.add('show');
    document.getElementById('procTitle').textContent = 'Detecting Subject…';
    setProcSub('Waiting for AI model…'); setProcBar(8);
    setStatus('processing', 'Detecting subject…');

    try {
        await modelReadyPromise; // wait for whichever backend finished loading (or failed)

        if (modelBackend === MODEL_BACKEND.MEDIAPIPE) {
            setProcSub('Running MediaPipe segmentation…'); setProcBar(45);
            await detectWithMediaPipe();
        } else if (modelBackend === MODEL_BACKEND.IMGLY) {
            setProcSub('Running background-removal model…'); setProcBar(45);
            await detectWithImgly();
        } else {
            setProcSub('AI models unavailable — using smart centered detection…'); setProcBar(45);
            await new Promise(r => setTimeout(r, 250)); // let the message be readable
            performOvalDetection();
        }

        setProcBar(100);
        hasDetection = true;
        updateMaskCanvasFromData();
        renderFrame();
        processingOverlay.classList.remove('show');
        setStatus('done', 'Subject detected — refine with brush/eraser if needed');
        const label = modelBackend === MODEL_BACKEND.MEDIAPIPE ? 'MediaPipe AI'
            : modelBackend === MODEL_BACKEND.IMGLY ? 'AI model'
            : 'smart centered detection';
        showToast(`Subject detected using ${label}.`, 3000, 'ok');
        saveHistorySnapshot();
        pushUndo();
    } catch (err) {
        console.error(err);
        // If the chosen backend threw at runtime (not just load time), fall
        // back one more step rather than leaving the user stuck.
        if (modelBackend === MODEL_BACKEND.MEDIAPIPE) {
            console.warn('MediaPipe failed at runtime, retrying with imgly:', err);
            modelBackend = MODEL_BACKEND.IMGLY;
            try {
                const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
                imglyRemoveBg = mod.removeBackground;
                await detectWithImgly();
                hasDetection = true;
                updateMaskCanvasFromData();
                renderFrame();
                processingOverlay.classList.remove('show');
                setStatus('done', 'Subject detected (fallback model)');
                showToast('Subject detected using fallback AI model.', 3000, 'ok');
                saveHistorySnapshot();
                pushUndo();
                return;
            } catch (err2) {
                console.warn('imgly fallback also failed, using centered detection:', err2);
            }
        }
        modelBackend = MODEL_BACKEND.NONE;
        performOvalDetection();
        hasDetection = true;
        updateMaskCanvasFromData();
        renderFrame();
        processingOverlay.classList.remove('show');
        setStatus('done', 'Subject detected (centered fallback)');
        showToast('AI detection failed — used smart centered detection instead.', 3200);
        saveHistorySnapshot();
        pushUndo();
    }
};

window.retryProcess = () => { window.autoDetect(); };

async function detectWithMediaPipe() {
    if (!mpSegmenter) throw new Error('MediaPipe segmenter not initialised');
    const src = document.createElement('canvas');
    src.width = imgW; src.height = imgH;
    src.getContext('2d').drawImage(originalImg, 0, 0, imgW, imgH);

    const result = mpSegmenter.segment(src);
    const confMasks = result.confidenceMasks;
    if (!confMasks || !confMasks.length) throw new Error('No confidence mask returned');
    const mask = confMasks[0]; // category 0 = person/foreground for the selfie segmenter
    const maskW = mask.width, maskH = mask.height;
    const floatData = mask.getAsFloat32Array();

    // Resample mask (model resolution) -> maskData (image resolution)
    for (let y = 0; y < imgH; y++) {
        const sy = Math.min(maskH - 1, Math.floor((y / imgH) * maskH));
        for (let x = 0; x < imgW; x++) {
            const sx = Math.min(maskW - 1, Math.floor((x / imgW) * maskW));
            maskData[y * imgW + x] = floatData[sy * maskW + sx];
        }
    }
    confMasks.forEach(m => m.close && m.close());
}

async function detectWithImgly() {
    if (!imglyRemoveBg) throw new Error('imgly background-removal not initialised');
    const blob = await imglyRemoveBg(originalFile, {
        progress: (key, cur, tot) => { if (tot > 0) setProcBar(45 + (cur / tot) * 45); }
    });
    const cutout = new Image();
    await new Promise((resolve, reject) => {
        cutout.onload = resolve; cutout.onerror = reject;
        cutout.src = URL.createObjectURL(blob);
    });
    // imgly gives us a cutout (subject visible, background transparent) —
    // derive the mask directly from its alpha channel.
    const tmp = document.createElement('canvas');
    tmp.width = imgW; tmp.height = imgH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(cutout, 0, 0, imgW, imgH);
    const data = tctx.getImageData(0, 0, imgW, imgH).data;
    for (let i = 0; i < imgW * imgH; i++) {
        maskData[i] = data[i * 4 + 3] / 255;
    }
    URL.revokeObjectURL(cutout.src);
}

/* Smart centered-oval fallback — used only if both CDN models are
   unreachable. Deliberately NOT marketed as "AI" in the UI copy that
   follows this path (see the toast/status text above). */
function performOvalDetection() {
    const cx = imgW / 2, cy = imgH / 2;
    const aspect = imgH / imgW;
    for (let y = 0; y < imgH; y++) {
        for (let x = 0; x < imgW; x++) {
            const dx = (x - cx) / cx;
            const dy = (y - cy) / cy / aspect;
            const ellipseDist = Math.sqrt(dx * dx + dy * dy);
            let val = ellipseDist < 0.55 ? 1 : Math.max(0, 1 - (ellipseDist - 0.55) * 2.2);
            maskData[y * imgW + x] = val;
        }
    }
}

/* ==========================================================================
   MASK <-> CANVAS SYNC + BRUSH / ERASER / MAGIC WAND
   ========================================================================== */
function updateMaskCanvasFromData() {
    const imgData = maskCtx.createImageData(imgW, imgH);
    const d = imgData.data;
    for (let i = 0; i < maskData.length; i++) {
        const v = Math.round(maskData[i] * 255);
        const px = i * 4;
        d[px] = 255; d[px + 1] = 60; d[px + 2] = 60;
        d[px + 3] = showMaskOverlay ? Math.round(v * 0.5) : 0;
    }
    maskCtx.putImageData(imgData, 0, 0);
}

function updateBrushCursor(pos) {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (showMaskOverlay) overlayCtx.drawImage(maskCanvas, 0, 0);
    if (pos && maskTool !== 'magic') {
        const size = parseInt(document.getElementById('brushSize').value, 10);
        overlayCtx.beginPath();
        overlayCtx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
        overlayCtx.strokeStyle = maskTool === 'eraser' ? 'rgba(179,57,44,0.9)' : 'rgba(11,110,92,0.9)';
        overlayCtx.lineWidth = Math.max(1, imgW / 600);
        overlayCtx.stroke();
    }
}

function canvasPoint(e) {
    const rect = overlayCanvas.getBoundingClientRect();
    const scaleX = imgW / rect.width;
    const scaleY = imgH / rect.height;
    return {
        x: Math.round((e.clientX - rect.left) * scaleX),
        y: Math.round((e.clientY - rect.top) * scaleY)
    };
}

function startPaint(e) {
    if (!originalImg) return;
    const p = canvasPoint(e);
    if (maskTool === 'magic') { magicWand(p.x, p.y); return; }
    isPainting = true;
    paintAt(p.x, p.y);
}

function paintMove(e) {
    if (!originalImg) return;
    const p = canvasPoint(e);
    updateBrushCursor(p);
    if (isPainting && maskTool !== 'magic') paintAt(p.x, p.y);
}

function endPaint() {
    if (isPainting) {
        isPainting = false;
        updateMaskCanvasFromData();
        renderFrame();
        saveHistorySnapshot();
        pushUndo();
    }
}

function paintAt(cx, cy) {
    const size = parseInt(document.getElementById('brushSize').value, 10);
    const hardness = parseInt(document.getElementById('brushHardness').value, 10) / 100;
    const opacity = parseInt(document.getElementById('brushOpacity').value, 10) / 100;
    const isBrush = maskTool === 'brush';

    const x0 = Math.max(0, cx - size), x1 = Math.min(imgW - 1, cx + size);
    const y0 = Math.max(0, cy - size), y1 = Math.min(imgH - 1, cy + size);

    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            const dx = x - cx, dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > size) continue;
            let strength = 1;
            const hardEdge = size * hardness;
            if (dist > hardEdge) strength = Math.max(0, 1 - (dist - hardEdge) / (size - hardEdge + 0.01));
            strength *= opacity;
            const idx = y * imgW + x;
            if (isBrush) maskData[idx] = Math.min(1, maskData[idx] + strength);
            else maskData[idx] = Math.max(0, maskData[idx] - strength);
        }
    }
    updateMaskCanvasFromData();
    renderFrame();
}

function magicWand(x, y) {
    const src = document.createElement('canvas');
    src.width = imgW; src.height = imgH;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(originalImg, 0, 0, imgW, imgH);
    const pixels = sctx.getImageData(0, 0, imgW, imgH).data;

    const ti = (y * imgW + x) * 4;
    const tr = pixels[ti], tg = pixels[ti + 1], tb = pixels[ti + 2];
    const tolerance = 32;
    const visited = new Uint8Array(imgW * imgH);
    const stack = [y * imgW + x];

    while (stack.length) {
        const idx = stack.pop();
        if (visited[idx]) continue;
        visited[idx] = 1;
        const px = idx % imgW, py = (idx / imgW) | 0;
        const pi = idx * 4;
        const diff = Math.abs(pixels[pi] - tr) + Math.abs(pixels[pi + 1] - tg) + Math.abs(pixels[pi + 2] - tb);
        if (diff > tolerance * 3) continue;
        maskData[idx] = 1;
        if (px > 0 && !visited[idx - 1]) stack.push(idx - 1);
        if (px < imgW - 1 && !visited[idx + 1]) stack.push(idx + 1);
        if (py > 0 && !visited[idx - imgW]) stack.push(idx - imgW);
        if (py < imgH - 1 && !visited[idx + imgW]) stack.push(idx + imgW);
    }
    hasDetection = true;
    updateMaskCanvasFromData();
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
    showToast('Magic wand applied.', 2200, 'ok');
}

window.setMaskTool = (tool, btn) => {
    maskTool = tool;
    document.querySelectorAll('.mask-tool-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    overlayCanvas.style.cursor = tool === 'magic' ? 'crosshair' : 'none';
};

window.clearMask = () => {
    maskData.fill(0);
    hasDetection = false;
    updateMaskCanvasFromData();
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
    showToast('Mask cleared.', 2000);
};

window.toggleMaskOverlay = () => {
    showMaskOverlay = document.getElementById('showMaskOverlay').checked;
    updateMaskCanvasFromData();
    updateBrushCursor(null);
};

window.toggleInvertMask = () => {
    invertMask = document.getElementById('invertMask').checked;
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
};

/* ==========================================================================
   EFFECTIVE MASK (feather / choke / smooth / invert / opacity), CACHED
   Operates on a downsampled working copy for speed on large images, then
   the blur radius applied downstream smooths over any resampling seams.
   ========================================================================== */
let effMaskCache = { key: '', data: null };

function getEffectiveMask() {
    const feather = parseInt(document.getElementById('adjFeather').value, 10);
    const choke = parseInt(document.getElementById('adjChoke').value, 10);
    const smooth = parseInt(document.getElementById('adjSmooth').value, 10);
    const maskOpac = parseInt(document.getElementById('adjMaskOpacity').value, 10) / 100;
    const key = `${feather}-${choke}-${smooth}-${maskOpac}-${invertMask}`;
    if (effMaskCache.key === key && effMaskCache.data) return effMaskCache.data;

    let work = new Float32Array(maskData.length);
    for (let i = 0; i < maskData.length; i++) {
        let v = invertMask ? 1 - maskData[i] : maskData[i];
        work[i] = v;
    }

    // Choke: erode (shrink) the mask boundary inward, box-min filter.
    if (choke > 0) {
        for (let p = 0; p < choke; p++) {
            const next = new Float32Array(work.length);
            for (let y = 0; y < imgH; y++) {
                for (let x = 0; x < imgW; x++) {
                    const idx = y * imgW + x;
                    let m = work[idx];
                    if (x > 0) m = Math.min(m, work[idx - 1]);
                    if (x < imgW - 1) m = Math.min(m, work[idx + 1]);
                    if (y > 0) m = Math.min(m, work[idx - imgW]);
                    if (y < imgH - 1) m = Math.min(m, work[idx + imgW]);
                    next[idx] = m;
                }
            }
            work = next;
        }
    }

    // Smooth: light box blur pass on the alpha, removes jagged brush edges.
    if (smooth > 0) {
        for (let p = 0; p < smooth; p++) {
            const next = new Float32Array(work.length);
            for (let y = 1; y < imgH - 1; y++) {
                for (let x = 1; x < imgW - 1; x++) {
                    const idx = y * imgW + x;
                    next[idx] = (work[idx] + work[idx - 1] + work[idx + 1] + work[idx - imgW] + work[idx + imgW]) / 5;
                }
            }
            work = next;
        }
    }

    // Feather: soften edges further via CSS-canvas blur on an offscreen
    // canvas (fast, GPU-backed) rather than another manual JS convolution.
    if (feather > 0) {
        const tmp = document.createElement('canvas');
        tmp.width = imgW; tmp.height = imgH;
        const tctx = tmp.getContext('2d');
        const imgData = tctx.createImageData(imgW, imgH);
        for (let i = 0; i < work.length; i++) imgData.data[i * 4 + 3] = Math.round(work[i] * 255);
        tctx.putImageData(imgData, 0, 0);
        const out = document.createElement('canvas');
        out.width = imgW; out.height = imgH;
        const octx = out.getContext('2d', { willReadFrequently: true });
        octx.filter = `blur(${feather}px)`;
        octx.drawImage(tmp, 0, 0);
        const outData = octx.getImageData(0, 0, imgW, imgH).data;
        for (let i = 0; i < work.length; i++) work[i] = outData[i * 4 + 3] / 255;
    }

    if (maskOpac !== 1) for (let i = 0; i < work.length; i++) work[i] *= maskOpac;

    effMaskCache = { key, data: work };
    return work;
}
function invalidateEffMaskCache() { effMaskCache = { key: '', data: null }; }

/* ==========================================================================
   BLUR ALGORITHMS — all operate on a source canvas and RETURN a new
   canvas, never mutate-then-redraw-self, which is what caused the broken
   rendering in the previous version of this tool.
   ========================================================================== */
function applyGaussianBlur(srcCanvas, radius) {
    if (radius <= 0) return srcCanvas;
    const out = document.createElement('canvas');
    out.width = srcCanvas.width; out.height = srcCanvas.height;
    const octx = out.getContext('2d');
    octx.filter = `blur(${radius}px)`;
    octx.drawImage(srcCanvas, 0, 0);
    return out;
}

function applyMotionBlur(srcCanvas, radius, angleDeg) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height;
    const rad = angleDeg * Math.PI / 180;
    const dx = Math.cos(rad), dy = Math.sin(rad);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const steps = 9;
    octx.filter = `blur(${Math.max(1, radius / 3)}px)`;
    octx.globalAlpha = 1 / steps;
    for (let i = 0; i < steps; i++) {
        const t = (i - (steps - 1) / 2) * (radius / steps) * 0.6;
        octx.drawImage(srcCanvas, dx * t, dy * t);
    }
    octx.globalAlpha = 1;
    return out;
}

function applyRadialBlur(srcCanvas, radius) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height, cx = w / 2, cy = h / 2;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    octx.filter = `blur(${Math.max(1, radius / 4)}px)`;
    const steps = Math.min(14, Math.max(4, Math.round(radius / 3)));
    octx.globalAlpha = 1 / steps;
    for (let i = 0; i < steps; i++) {
        const scale = 1 + (i / steps) * (radius / 400);
        octx.save();
        octx.translate(cx, cy);
        octx.scale(scale, scale);
        octx.translate(-cx, -cy);
        octx.drawImage(srcCanvas, 0, 0);
        octx.restore();
    }
    octx.globalAlpha = 1;
    return out;
}

function applyTiltShift(srcCanvas, radius) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height;
    const blurred = applyGaussianBlur(srcCanvas, radius);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const focusY = h * 0.5, focusHalf = h * 0.14;
    const grad = octx.createLinearGradient(0, 0, 0, h);
    const top = Math.max(0, (focusY - focusHalf) / h - 0.12);
    const bot = Math.min(1, (focusY + focusHalf) / h + 0.12);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(Math.max(0, top), 'rgba(0,0,0,1)');
    grad.addColorStop(Math.min(1, (focusY - focusHalf) / h), 'rgba(0,0,0,0)');
    grad.addColorStop(Math.min(1, (focusY + focusHalf) / h), 'rgba(0,0,0,0)');
    grad.addColorStop(Math.min(1, bot), 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,1)');
    octx.drawImage(blurred, 0, 0);
    octx.globalCompositeOperation = 'destination-in';
    octx.fillStyle = grad;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'destination-over';
    octx.drawImage(srcCanvas, 0, 0);
    return out;
}

function applyBokeh(srcCanvas, radius, size, shape) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height;
    let blurred = applyGaussianBlur(srcCanvas, radius);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    octx.drawImage(blurred, 0, 0);

    // Boost bright spots so they read as bokeh discs rather than flat blur.
    const imgData = octx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (lum > 175) {
            const boost = 1 + ((lum - 175) / 80) * 0.35;
            d[i] = Math.min(255, d[i] * boost);
            d[i + 1] = Math.min(255, d[i + 1] * boost);
            d[i + 2] = Math.min(255, d[i + 2] * boost);
        }
    }
    octx.putImageData(imgData, 0, 0);
    return out;
}

function applyZoomBlur(srcCanvas, radius) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height, cx = w / 2, cy = h / 2;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const steps = Math.min(12, Math.max(4, Math.round(radius / 3)));
    octx.globalAlpha = 1 / steps;
    for (let i = 0; i < steps; i++) {
        const scale = 1 + (i / steps) * (radius / 250);
        octx.save();
        octx.translate(cx, cy);
        octx.scale(scale, scale);
        octx.translate(-cx, -cy);
        octx.drawImage(srcCanvas, 0, 0);
        octx.restore();
    }
    octx.globalAlpha = 1;
    return out;
}

function runBlur(srcCanvas) {
    const intensity = parseInt(document.getElementById('blurIntensity').value, 10);
    switch (blurMode) {
        case 'motion': return applyMotionBlur(srcCanvas, intensity, parseInt(document.getElementById('motionAngle').value, 10));
        case 'radial': return applyRadialBlur(srcCanvas, intensity);
        case 'tilt': return applyTiltShift(srcCanvas, intensity);
        case 'bokeh': return applyBokeh(srcCanvas, intensity, parseInt(document.getElementById('bokehSize').value, 10), bokehShape);
        case 'zoom': return applyZoomBlur(srcCanvas, intensity);
        default: return applyGaussianBlur(srcCanvas, intensity);
    }
}

/* ==========================================================================
   IMAGE ADJUSTMENTS (exposure / brightness / contrast / etc.)
   Applied via a single CSS filter string where possible (GPU-accelerated,
   fast) rather than per-pixel JS loops on every slider tick.
   ========================================================================== */
function buildCssFilter() {
    const exposure = parseInt(document.getElementById('adjExposure').value, 10);
    const brightness = parseInt(document.getElementById('adjBrightness').value, 10);
    const contrast = parseInt(document.getElementById('adjContrast').value, 10);
    const saturation = parseInt(document.getElementById('adjSaturation').value, 10);
    const hue = parseInt(document.getElementById('adjHue').value, 10);
    // Exposure approximated as an extra brightness multiplier (stops -> %).
    const expPct = Math.round(Math.pow(2, exposure / 100) * 100);
    return `brightness(${Math.round(brightness * expPct / 100)}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`;
}

function applyHighlightsShadowsClarity(canvas) {
    const highlights = parseInt(document.getElementById('adjHighlights').value, 10);
    const shadows = parseInt(document.getElementById('adjShadows').value, 10);
    const clarity = parseInt(document.getElementById('adjClarity').value, 10);
    if (highlights === 0 && shadows === 0 && clarity === 0) return canvas;

    const octx = canvas.getContext('2d', { willReadFrequently: true });
    const imgData = octx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r + g + b) / 3;
        if (lum > 128 && highlights !== 0) {
            const f = 1 + highlights / 200;
            r = 128 + (r - 128) * f; g = 128 + (g - 128) * f; b = 128 + (b - 128) * f;
        }
        if (lum < 128 && shadows !== 0) {
            const f = 1 + shadows / 200;
            r = 128 + (r - 128) * f; g = 128 + (g - 128) * f; b = 128 + (b - 128) * f;
        }
        if (clarity !== 0) {
            const gray = (r + g + b) / 3;
            const f = 1 + clarity / 50;
            r = gray + (r - gray) * f; g = gray + (g - gray) * f; b = gray + (b - gray) * f;
        }
        d[i] = Math.max(0, Math.min(255, r));
        d[i + 1] = Math.max(0, Math.min(255, g));
        d[i + 2] = Math.max(0, Math.min(255, b));
    }
    octx.putImageData(imgData, 0, 0);
    return canvas;
}

function applyVignette(canvas, amount) {
    if (amount <= 0) return canvas;
    const octx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const grad = octx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${amount / 100})`);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, w, h);
    return canvas;
}

/* ==========================================================================
   COMPOSITE + RENDER
   Background: original -> adjustments (if target bg/all) -> blur
   Subject:    original -> adjustments (if target subject/all), stays sharp
   Composited using the effective mask as the subject's alpha.
   Debounced via requestAnimationFrame so slider drags don't queue up
   dozens of full-resolution recomposites per second.
   ========================================================================== */
let renderRaf = null;
let processedCanvas = null;

function renderFrame() {
    if (renderRaf) cancelAnimationFrame(renderRaf);
    renderRaf = requestAnimationFrame(doRender);
}

function doRender() {
    if (!originalImg) return;
    const cssFilter = buildCssFilter();
    const filterAppliesToBg = adjTarget === 'bg' || adjTarget === 'all';
    const filterAppliesToSubject = adjTarget === 'subject' || adjTarget === 'all';

    // --- Background layer ---
    let bgLayer = document.createElement('canvas');
    bgLayer.width = imgW; bgLayer.height = imgH;
    let bgCtx = bgLayer.getContext('2d');
    if (filterAppliesToBg) bgCtx.filter = cssFilter;
    bgCtx.drawImage(originalImg, 0, 0, imgW, imgH);
    bgCtx.filter = 'none';
    applyHighlightsShadowsClarity(filterAppliesToBg ? bgLayer : bgLayer);
    bgLayer = runBlur(bgLayer);

    // --- Subject layer (stays sharp, masked in) ---
    const subjLayer = document.createElement('canvas');
    subjLayer.width = imgW; subjLayer.height = imgH;
    const subjCtx = subjLayer.getContext('2d');
    if (filterAppliesToSubject) subjCtx.filter = cssFilter;
    subjCtx.drawImage(originalImg, 0, 0, imgW, imgH);
    subjCtx.filter = 'none';
    if (filterAppliesToSubject) applyHighlightsShadowsClarity(subjLayer);

    const mask = hasDetection ? getEffectiveMask() : null;
    if (mask) {
        const maskImgData = subjCtx.createImageData(imgW, imgH);
        const md = maskImgData.data;
        for (let i = 0; i < mask.length; i++) md[i * 4 + 3] = Math.round(mask[i] * 255);
        subjCtx.globalCompositeOperation = 'destination-in';
        subjCtx.putImageData(maskImgData, 0, 0);
        subjCtx.globalCompositeOperation = 'source-over';
    } else {
        // No detection yet — nothing is "subject", so don't draw it at all;
        // the background layer (blurred, if intensity > 0) shows through.
        subjCtx.clearRect(0, 0, imgW, imgH);
    }

    // --- Composite ---
    const final = document.createElement('canvas');
    final.width = imgW; final.height = imgH;
    const fctx = final.getContext('2d');
    fctx.drawImage(bgLayer, 0, 0);
    fctx.drawImage(subjLayer, 0, 0);

    const vignette = parseInt(document.getElementById('adjVignette').value, 10);
    applyVignette(final, vignette);

    processedCanvas = final;

    // --- Draw to visible preview canvas, with transform ---
    ctx.clearRect(0, 0, imgW, imgH);
    ctx.save();
    ctx.translate(imgW / 2, imgH / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(final, -imgW / 2, -imgH / 2);
    ctx.restore();
}

/* ==========================================================================
   UI: BLUR MODE / BOKEH / ADJUSTMENTS — thin wrappers that update labels
   and trigger a debounced re-render
   ========================================================================== */
window.setBlurMode = (mode, btn) => {
    blurMode = mode;
    document.querySelectorAll('.blur-mode-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    document.getElementById('motionControls').style.display = mode === 'motion' ? 'block' : 'none';
    document.getElementById('bokehControls').style.display = mode === 'bokeh' ? 'block' : 'none';
    renderFrame();
    pushUndo();
};

window.setBokehShape = (shape, btn) => {
    bokehShape = shape;
    document.querySelectorAll('.bokeh-shape-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderFrame();
    pushUndo();
};

window.setAdjTarget = (target, btn) => {
    adjTarget = target;
    document.querySelectorAll('#cardAdjust .blur-mode-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderFrame();
    pushUndo();
};

window.updateBlur = () => { updateAllLabels(); renderFrame(); };
window.updateAdjustments = () => { updateAllLabels(); renderFrame(); };
window.updateEdge = () => { updateAllLabels(); invalidateEffMaskCache(); renderFrame(); };

function updateAllLabels() {
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('blurIntensityVal', document.getElementById('blurIntensity').value);
    setTxt('blurQualityVal', document.getElementById('blurQuality').value);
    setTxt('motionAngleVal', document.getElementById('motionAngle').value + '°');
    setTxt('bokehSizeVal', document.getElementById('bokehSize').value);
    setTxt('adjFeatherVal', document.getElementById('adjFeather').value + 'px');
    setTxt('adjChokeVal', document.getElementById('adjChoke').value + 'px');
    setTxt('adjSmoothVal', document.getElementById('adjSmooth').value === '0' ? 'Off' : document.getElementById('adjSmooth').value);
    setTxt('adjMaskOpacVal', document.getElementById('adjMaskOpacity').value + '%');
    setTxt('adjExpVal', document.getElementById('adjExposure').value);
    setTxt('adjBrVal', document.getElementById('adjBrightness').value + '%');
    setTxt('adjConVal', document.getElementById('adjContrast').value + '%');
    setTxt('adjHighVal', document.getElementById('adjHighlights').value);
    setTxt('adjShadVal', document.getElementById('adjShadows').value);
    setTxt('adjSatVal', document.getElementById('adjSaturation').value + '%');
    setTxt('adjHueVal', document.getElementById('adjHue').value + '°');
    setTxt('adjClarVal', document.getElementById('adjClarity').value);
    setTxt('adjVigVal', document.getElementById('adjVignette').value + '%');
    updateBrushPreview();
}

function updateBrushPreview() {
    const size = document.getElementById('brushSize').value;
    const hardness = document.getElementById('brushHardness').value;
    const opacity = document.getElementById('brushOpacity').value;
    document.getElementById('brushSizeVal').textContent = size;
    document.getElementById('brushHardnessVal').textContent = hardness + '%';
    document.getElementById('brushOpacityVal').textContent = opacity + '%';
    const preview = document.getElementById('brushPreview');
    if (preview) {
        preview.style.width = Math.max(4, size / 3) + 'px';
        preview.style.height = Math.max(4, size / 3) + 'px';
        preview.style.opacity = opacity / 100;
        preview.style.borderRadius = hardness > 50 ? '50%' : '20%';
    }
}

window.resetAdj = (name) => {
    const map = {
        exposure: 'adjExposure', brightness: 'adjBrightness', contrast: 'adjContrast',
        highlights: 'adjHighlights', shadows: 'adjShadows', saturation: 'adjSaturation',
        hue: 'adjHue', clarity: 'adjClarity', vignette: 'adjVignette',
        feather: 'adjFeather', choke: 'adjChoke', smooth: 'adjSmooth', maskOpacity: 'adjMaskOpacity'
    };
    const id = map[name];
    const key = 'adj' + name.charAt(0).toUpperCase() + name.slice(1);
    if (id && defaults[key] !== undefined) {
        document.getElementById(id).value = defaults[key];
    }
    updateAllLabels();
    invalidateEffMaskCache();
    renderFrame();
    pushUndo();
};

window.resetAllAdj = () => {
    resetAllAdjSilent();
    updateAllLabels();
    invalidateEffMaskCache();
    renderFrame();
    pushUndo();
    showToast('All adjustments reset.', 2000);
};
function resetAllAdjSilent() {
    Object.keys(defaults).forEach(key => {
        const id = key; // ids match default keys 1:1 (adjExposure, blurIntensity, etc.)
        const el = document.getElementById(id);
        if (el) el.value = defaults[key];
    });
}

window.resetAll = () => {
    resetAllAdjSilent();
    maskData.fill(0);
    hasDetection = false;
    rotation = 0; flipH = false; flipV = false; currentZoom = 1;
    blurMode = 'gaussian'; bokehShape = 'circle'; adjTarget = 'all';
    document.querySelectorAll('.blur-mode-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.blur-mode-btn[data-mode="gaussian"]')?.classList.add('active');
    document.querySelectorAll('.bokeh-shape-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.bokeh-shape-btn[data-shape="circle"]')?.classList.add('active');
    document.querySelectorAll('#cardAdjust .blur-mode-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('adjTargetAll')?.classList.add('active');
    updateMaskCanvasFromData();
    updateAllLabels();
    invalidateEffMaskCache();
    fitZoom();
    renderFrame();
    pushUndo();
    showToast('Everything reset.', 2200);
};

/* ==========================================================================
   TRANSFORM / ZOOM / COMPARE
   ========================================================================== */
window.flipImage = (axis) => {
    if (!originalImg) return;
    if (axis === 'h') flipH = !flipH; else flipV = !flipV;
    renderFrame(); pushUndo();
};
window.rotateImage = (deg) => {
    if (!originalImg) return;
    rotation = (rotation + deg + 360) % 360;
    renderFrame(); pushUndo();
};
window.zoomIn = () => { currentZoom = Math.min(4, currentZoom + 0.25); applyZoomTransform(); };
window.zoomOut = () => { currentZoom = Math.max(0.25, currentZoom - 0.25); applyZoomTransform(); };
window.fitZoom = fitZoom;
function fitZoom() {
    if (!imgW) return;
    const maxW = previewWrap.clientWidth - 40;
    const maxH = 460;
    currentZoom = Math.min(maxW / imgW, maxH / imgH, 1);
    applyZoomTransform();
}
function applyZoomTransform() {
    const stack = document.getElementById('canvasStack');
    if (stack) stack.style.transform = `scale(${currentZoom})`;
}

window.toggleCompare = () => {
    isComparing = !isComparing;
    const btn = document.getElementById('btnCompare');
    if (isComparing) {
        previewCanvas.style.display = 'none';
        document.getElementById('originalImg').style.display = 'block';
        btn.classList.add('active');
    } else {
        previewCanvas.style.display = 'block';
        document.getElementById('originalImg').style.display = 'none';
        btn.classList.remove('active');
    }
};

window.setPreviewBg = (cls, btn) => {
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');
    previewWrap.className = 'preview-canvas-wrap' + (cls ? ' ' + cls : '');
};

/* ==========================================================================
   UNDO / REDO — snapshot the mask + all control values (not full canvases,
   to keep memory bounded on large images / long sessions)
   ========================================================================== */
function snapshotState() {
    return {
        mask: new Float32Array(maskData),
        hasDetection,
        blurMode, bokehShape, adjTarget, invertMask,
        rotation, flipH, flipV,
        values: getAllControlValues()
    };
}
function getAllControlValues() {
    const ids = ['blurIntensity', 'blurQuality', 'motionAngle', 'bokehSize',
        'adjFeather', 'adjChoke', 'adjSmooth', 'adjMaskOpacity',
        'adjExposure', 'adjBrightness', 'adjContrast', 'adjHighlights',
        'adjShadows', 'adjSaturation', 'adjHue', 'adjClarity', 'adjVignette'];
    const out = {};
    ids.forEach(id => { const el = document.getElementById(id); if (el) out[id] = el.value; });
    return out;
}
function applyControlValues(values) {
    Object.keys(values).forEach(id => { const el = document.getElementById(id); if (el) el.value = values[id]; });
}
function pushUndo() {
    undoStack.push(snapshotState());
    if (undoStack.length > 25) undoStack.shift();
    redoStack = [];
    updateUndoRedoButtons();
}
window.doUndo = () => {
    if (undoStack.length < 2) return; // keep at least the current state
    redoStack.push(undoStack.pop());
    restoreSnapshot(undoStack[undoStack.length - 1]);
    updateUndoRedoButtons();
    showToast('Undo', 1400);
};
window.doRedo = () => {
    if (!redoStack.length) return;
    const snap = redoStack.pop();
    undoStack.push(snap);
    restoreSnapshot(snap);
    updateUndoRedoButtons();
    showToast('Redo', 1400);
};
function restoreSnapshot(snap) {
    maskData = new Float32Array(snap.mask);
    hasDetection = snap.hasDetection;
    blurMode = snap.blurMode; bokehShape = snap.bokehShape; adjTarget = snap.adjTarget; invertMask = snap.invertMask;
    rotation = snap.rotation; flipH = snap.flipH; flipV = snap.flipV;
    applyControlValues(snap.values);
    document.getElementById('invertMask').checked = invertMask;

    document.querySelectorAll('.blur-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === blurMode));
    document.querySelectorAll('.bokeh-shape-btn').forEach(b => b.classList.toggle('active', b.dataset.shape === bokehShape));
    document.getElementById('motionControls').style.display = blurMode === 'motion' ? 'block' : 'none';
    document.getElementById('bokehControls').style.display = blurMode === 'bokeh' ? 'block' : 'none';

    updateAllLabels();
    updateMaskCanvasFromData();
    invalidateEffMaskCache();
    renderFrame();
}
function updateUndoRedoButtons() {
    document.getElementById('btnUndo').disabled = undoStack.length < 2;
    document.getElementById('btnRedo').disabled = redoStack.length === 0;
}

/* ==========================================================================
   HISTORY STRIP (visual thumbnails)
   ========================================================================== */
function saveHistorySnapshot() {
    if (!processedCanvas) { renderFrame(); if (!processedCanvas) return; }
    const thumb = document.createElement('canvas');
    thumb.width = 56; thumb.height = 56;
    const tctx = thumb.getContext('2d');
    const scale = Math.min(56 / imgW, 56 / imgH);
    const dw = imgW * scale, dh = imgH * scale;
    tctx.drawImage(processedCanvas, (56 - dw) / 2, (56 - dh) / 2, dw, dh);
    historyItems.unshift(thumb.toDataURL('image/jpeg', 0.7));
    if (historyItems.length > 8) historyItems.pop();
    renderHistory();
}
function renderHistory() {
    const strip = document.getElementById('historyStrip');
    if (!historyItems.length) {
        strip.innerHTML = '<span class="history-empty">Process an image to see history.</span>';
        return;
    }
    strip.innerHTML = '';
    historyItems.forEach((url, i) => {
        const div = document.createElement('div');
        div.className = 'history-thumb' + (i === 0 ? ' active' : '');
        const img = document.createElement('img');
        img.src = url;
        div.appendChild(img);
        strip.appendChild(div);
    });
}

/* ==========================================================================
   DOWNLOAD
   ========================================================================== */
window.toggleAutoDownload = () => { autoDownloadEnabled = document.getElementById('autoDownloadSwitch').checked; };

window.downloadResult = (format) => {
    if (!processedCanvas) { showToast('Nothing to download yet.', 2400, 'err'); return; }

    if (format === 'png-mask') {
        const out = document.createElement('canvas');
        out.width = imgW; out.height = imgH;
        const octx = out.getContext('2d');
        const imgData = octx.createImageData(imgW, imgH);
        const mask = hasDetection ? getEffectiveMask() : maskData;
        for (let i = 0; i < mask.length; i++) {
            const v = Math.round(mask[i] * 255);
            imgData.data[i * 4] = v; imgData.data[i * 4 + 1] = v; imgData.data[i * 4 + 2] = v; imgData.data[i * 4 + 3] = 255;
        }
        octx.putImageData(imgData, 0, 0);
        triggerDownload(out.toDataURL('image/png'), `subject-mask-${Date.now()}.png`);
        showToast('Mask downloaded.', 2200, 'ok');
        return;
    }

    if (format === 'png-bg') {
        const bg = document.createElement('canvas');
        bg.width = imgW; bg.height = imgH;
        const bctx = bg.getContext('2d');
        bctx.filter = (adjTarget === 'bg' || adjTarget === 'all') ? buildCssFilter() : 'none';
        bctx.drawImage(originalImg, 0, 0, imgW, imgH);
        bctx.filter = 'none';
        const blurred = runBlur(bg);
        triggerDownload(blurred.toDataURL('image/png'), `blurred-background-${Date.now()}.png`);
        showToast('Blurred background downloaded.', 2200, 'ok');
        return;
    }

    // Apply current on-canvas rotation/flip to the exported image too.
    const out = document.createElement('canvas');
    out.width = imgW; out.height = imgH;
    const octx = out.getContext('2d');
    if (format === 'jpg') { octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, imgW, imgH); }
    octx.save();
    octx.translate(imgW / 2, imgH / 2);
    octx.rotate(rotation * Math.PI / 180);
    octx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    octx.drawImage(processedCanvas, -imgW / 2, -imgH / 2);
    octx.restore();

    if (format === 'png') triggerDownload(out.toDataURL('image/png'), `blurred-${Date.now()}.png`);
    else if (format === 'jpg') triggerDownload(out.toDataURL('image/jpeg', 0.95), `blurred-${Date.now()}.jpg`);
    else if (format === 'webp') {
        const data = out.toDataURL('image/webp', 0.95);
        const ok = data.startsWith('data:image/webp');
        triggerDownload(ok ? data : out.toDataURL('image/png'), `blurred-${Date.now()}.${ok ? 'webp' : 'png'}`);
    }
    showToast('Download started!', 2200, 'ok');
};

function triggerDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl; a.download = filename; a.click();
}

/* ==========================================================================
   NEW IMAGE
   ========================================================================== */
window.newImage = () => {
    if (originalImg && !confirm('Start over? All edits will be lost.')) return;
    originalImg = null; originalFile = null;
    if (origImgSrc) { URL.revokeObjectURL(origImgSrc); origImgSrc = null; }
    maskData = null; processedCanvas = null;
    hasDetection = false;
    undoStack = []; redoStack = []; updateUndoRedoButtons();
    historyItems = []; renderHistory();
    rotation = 0; flipH = false; flipV = false; currentZoom = 1; isComparing = false;

    uploadZone.style.display = '';
    workspace.classList.remove('active');
    fileInput.value = '';
    document.getElementById('imageInfoGrid').style.display = 'none';
    document.getElementById('btnCompare')?.classList.remove('active');
    if (ctx) ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    if (overlayCtx) overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    setStatus('idle', 'Ready to process');
    window.scrollTo({ top: 0, behavior: 'smooth' });
};
