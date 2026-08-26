/* ==========================================================================
   PhotoZone Graphy — Tools: AI Background Blur Editor (Editor Shell v2)
   Real desktop-editor interaction model: left rail switches which panel
   shows on the right; canvas stage has its own independent zoom/pan;
   opening/closing panels never resizes or reflows the canvas.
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

/* ==========================================================================
   LEFT-RAIL / RIGHT-RAIL PANEL SWITCHING
   ========================================================================== */
window.switchPanel = (name) => {
    document.querySelectorAll('.rail-btn').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
    document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    // On mobile the right rail is an overlay drawer — opening a panel should reveal it.
    if (window.innerWidth <= 820) {
        document.getElementById('railRight').classList.add('open');
    }
    if (name === 'crop') updateCropUiVisibility();
};
window.toggleRightRailMobile = () => {
    document.getElementById('railRight').classList.toggle('open');
};

/* ==========================================================================
   MODEL LOADING — 4 detection categories
   human   -> MediaPipe Selfie Segmentation (small, purpose-built for people)
   object  -> @imgly/background-removal (general-purpose salient object)
   sky     -> color/position heuristic (no reliable free CDN sky model exists;
              this is disclosed to the user in the UI, not presented as ML)
   auto    -> tries human first, falls back to object if that backend errors
              or the resulting mask looks implausible (near-empty)
   ========================================================================== */
const MODEL_BACKEND = { NONE: 'none', MEDIAPIPE: 'mediapipe', IMGLY: 'imgly' };
let modelBackend = MODEL_BACKEND.NONE;   // which backend actually loaded successfully
let modelReadyPromise = null;
let mpSegmenter = null;
let imglyRemoveBg = null;
let detectionModel = 'auto';             // user's chosen category: auto | human | object | sky

function preloadModels() {
    if (modelReadyPromise) return modelReadyPromise;
    setModelStatus('loading', 'Loading AI models in the background…');
    modelReadyPromise = (async () => {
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
            setModelStatus('ready', 'Human detection model ready. Object model loads on first use.');
            return true;
        } catch (err) {
            console.warn('MediaPipe segmenter unavailable, will try fallback:', err);
        }
        try {
            const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
            imglyRemoveBg = mod.removeBackground;
            modelBackend = MODEL_BACKEND.IMGLY;
            setModelStatus('ready', 'Object detection model ready.');
            return true;
        } catch (err) {
            console.warn('imgly background-removal unavailable, falling back to heuristic detection:', err);
        }
        modelBackend = MODEL_BACKEND.NONE;
        setModelStatus('ready', 'AI models unavailable — smart heuristic detection will be used instead.');
        return false;
    })();
    return modelReadyPromise;
}
preloadModels();

function setModelStatus(state, text) {
    const dot = document.getElementById('modelStatusDot');
    const txt = document.getElementById('modelStatusText');
    if (dot) dot.className = 'dot ' + state;
    if (txt) txt.textContent = text;
}

window.setDetectionModel = (model, btn) => {
    detectionModel = model;
    document.querySelectorAll('.model-card').forEach(c => c.classList.toggle('active', c.dataset.model === model));
    const notes = {
        auto: 'Tries the human model first; falls back to the object model automatically.',
        human: 'Best for portraits and people. Uses the on-device human segmentation model.',
        object: 'Best for products, pets, and general subjects. Uses the general-purpose model.',
        sky: 'Keeps the sky region sharp using a color/position heuristic — not a trained AI model.'
    };
    setModelStatus(modelBackend === MODEL_BACKEND.NONE ? 'loading' : 'ready', notes[model] || '');
};

/* ==========================================================================
   STATE
   ========================================================================== */
let originalFile = null, originalImg = null, origImgSrc = null;
let imgW = 0, imgH = 0;
let maskData = null;
let maskCanvas = null, maskCtx = null;
let hasDetection = false;

let previewCanvas, ctx, stage, stageViewport, processingOverlay, uploadZone, editorShell, fileInput;
let overlayCanvas, overlayCtx;
let canvasStack, emptyCanvasHint;

let currentZoom = 1, rotation = 0, flipH = false, flipV = false;
let panX = 0, panY = 0;
let isComparing = false;

let blurMode = 'gaussian';
let bokehShape = 'circle';
let maskTool = 'brush';
let adjTarget = 'all';
let showMaskOverlay = true;
let invertMask = false;
let isPainting = false;
let autoDownloadEnabled = false;

let historyItems = [];
let undoStack = [], redoStack = [];

const defaults = {
    blurIntensity: 15, blurQuality: 3, motionAngle: 0, bokehSize: 15,
    brushSize: 30, brushHardness: 80, brushOpacity: 100,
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
    stage = document.getElementById('stage');
    stageViewport = document.getElementById('stageViewport');
    canvasStack = document.getElementById('canvasStack');
    processingOverlay = document.getElementById('processingOverlay');
    uploadZone = document.getElementById('uploadZone');
    editorShell = document.getElementById('editorShell');
    fileInput = document.getElementById('fileInput');
    emptyCanvasHint = document.getElementById('emptyCanvasHint');

    fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

    uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
    uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
    uploadZone.addEventListener('drop', e => {
        e.preventDefault(); uploadZone.classList.remove('drag-over');
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    uploadZone.addEventListener('click', () => fileInput.click());

    // --- Painting (brush/eraser/magic/lasso) ---
    overlayCanvas.addEventListener('mousedown', startPaint);
    overlayCanvas.addEventListener('mousemove', paintMove);
    window.addEventListener('mouseup', endPaint);
    overlayCanvas.addEventListener('mouseleave', () => updateBrushCursor(null));
    overlayCanvas.addEventListener('touchstart', e => { e.preventDefault(); startPaint(touchToMouse(e)); }, { passive: false });
    overlayCanvas.addEventListener('touchmove', e => { e.preventDefault(); paintMove(touchToMouse(e)); }, { passive: false });
    overlayCanvas.addEventListener('touchend', endPaint);

    // --- Stage zoom (scroll wheel) + pan (drag with space or middle-tool) ---
    stage.addEventListener('wheel', onStageWheel, { passive: false });
    stage.addEventListener('mousedown', onStagePanStart);
    window.addEventListener('mousemove', onStagePanMove);
    window.addEventListener('mouseup', onStagePanEnd);

    // --- Crop drag mechanics ---
    initCropHandlers();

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

    window.addEventListener('resize', () => {
        if (window.innerWidth > 820) document.getElementById('railRight').classList.remove('open');
        if (originalImg) fitZoom();
    });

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

        setupMask();
        uploadZone.style.display = 'none';
        editorShell.classList.add('active');
        document.getElementById('btnRightRailToggle').style.display = window.innerWidth <= 820 ? 'flex' : 'none';

        resetAllAdjSilent();
        rotation = 0; flipH = false; flipV = false;
        undoStack = []; redoStack = []; updateUndoRedoButtons();
        historyItems = []; renderHistory();
        hasDetection = false;
        emptyCanvasHint.classList.add('show');

        // Fit-to-view happens after layout settles (editorShell just became visible).
        requestAnimationFrame(() => requestAnimationFrame(() => { fitZoom(); renderFrame(); }));
        setStatus('idle', 'Ready — choose a subject type, then Detect Subject');
        showToast('Image loaded. Pick a subject type on the left, then Detect Subject.', 3400);
    };
    img.onerror = () => showToast('Could not load that image.', 2800, 'err');
    img.src = origImgSrc;
}

function setupMask() {
    previewCanvas.width = imgW; previewCanvas.height = imgH;
    overlayCanvas.width = imgW; overlayCanvas.height = imgH;
    previewCanvas.style.width = imgW + 'px'; previewCanvas.style.height = imgH + 'px';
    overlayCanvas.style.width = imgW + 'px'; overlayCanvas.style.height = imgH + 'px';
    maskCanvas = document.createElement('canvas');
    maskCanvas.width = imgW; maskCanvas.height = imgH;
    maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    maskData = new Float32Array(imgW * imgH);
}

/* ==========================================================================
   STAGE ZOOM + PAN — independent of layout/panel state
   ========================================================================== */
function applyStageTransform() {
    canvasStack.style.transform = `translate(${panX}px, ${panY}px) scale(${currentZoom})`;
    document.getElementById('zoomReadout').textContent = Math.round(currentZoom * 100) + '%';
}

function fitZoom() {
    if (!imgW || !imgH) return;
    const rect = stageViewport.getBoundingClientRect();
    const pad = 32;
    const scaleX = (rect.width - pad) / imgW;
    const scaleY = (rect.height - pad) / imgH;
    currentZoom = Math.max(0.05, Math.min(scaleX, scaleY, 4));
    panX = 0; panY = 0;
    applyStageTransform();
}
window.fitZoom = fitZoom;

window.zoomIn = () => { currentZoom = Math.min(6, currentZoom * 1.2); applyStageTransform(); };
window.zoomOut = () => { currentZoom = Math.max(0.05, currentZoom / 1.2); applyStageTransform(); };

function onStageWheel(e) {
    if (!originalImg) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    currentZoom = Math.max(0.05, Math.min(6, currentZoom * delta));
    applyStageTransform();
}

let panState = { active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 };
function onStagePanStart(e) {
    // Only pan when clicking the empty stage background (not the canvas/overlay,
    // which need mousedown for painting) and not while actively cropping.
    if (e.target !== stage && e.target !== stageViewport) return;
    if (!originalImg) return;
    panState = { active: true, startX: e.clientX, startY: e.clientY, origPanX: panX, origPanY: panY };
    stage.classList.add('panning');
}
function onStagePanMove(e) {
    if (!panState.active) return;
    panX = panState.origPanX + (e.clientX - panState.startX);
    panY = panState.origPanY + (e.clientY - panState.startY);
    applyStageTransform();
}
function onStagePanEnd() {
    if (panState.active) { panState.active = false; stage.classList.remove('panning'); }
}

/* ==========================================================================
   AUTO DETECT SUBJECT
   ========================================================================== */
window.autoDetect = async () => {
    if (!originalImg) { showToast('Upload an image first.', 2400, 'err'); return; }
    processingOverlay.classList.remove('error');
    processingOverlay.classList.add('show');
    document.getElementById('procTitle').textContent = 'Detecting Subject…';
    setProcSub('Waiting for AI model…'); setProcBar(8);
    setStatus('processing', 'Detecting subject…');

    try {
        if (detectionModel === 'sky') {
            setProcSub('Analysing sky region…'); setProcBar(50);
            await new Promise(r => setTimeout(r, 200));
            performSkyDetection();
        } else {
            await modelReadyPromise;
            const wantsHuman = detectionModel === 'human' || detectionModel === 'auto';

            if (wantsHuman && modelBackend === MODEL_BACKEND.MEDIAPIPE) {
                setProcSub('Running human segmentation…'); setProcBar(45);
                await detectWithMediaPipe();
                if (detectionModel === 'auto' && maskLooksEmpty()) {
                    setProcSub('No clear person found — trying object model…'); setProcBar(55);
                    await ensureImglyLoaded();
                    await detectWithImgly();
                }
            } else if (modelBackend === MODEL_BACKEND.IMGLY || detectionModel === 'object') {
                setProcSub('Running object detection…'); setProcBar(45);
                await ensureImglyLoaded();
                await detectWithImgly();
            } else if (modelBackend === MODEL_BACKEND.MEDIAPIPE) {
                // human model loaded but user asked for object specifically and imgly isn't loaded yet
                setProcSub('Loading object model…'); setProcBar(30);
                await ensureImglyLoaded();
                await detectWithImgly();
            } else {
                setProcSub('AI models unavailable — using smart centered detection…'); setProcBar(45);
                await new Promise(r => setTimeout(r, 250));
                performOvalDetection();
            }
        }

        setProcBar(100);
        hasDetection = true;
        emptyCanvasHint.classList.remove('show');
        updateMaskCanvasFromData();
        renderFrame();
        processingOverlay.classList.remove('show');
        setStatus('done', 'Subject detected — refine with brush/eraser if needed');
        showToast(detectionResultLabel(), 3000, 'ok');
        saveHistorySnapshot();
        pushUndo();
    } catch (err) {
        console.error(err);
        try {
            setProcSub('Retrying with fallback detection…');
            if (detectionModel !== 'sky') {
                await ensureImglyLoaded();
                await detectWithImgly();
            } else {
                performSkyDetection();
            }
            hasDetection = true;
            emptyCanvasHint.classList.remove('show');
            updateMaskCanvasFromData();
            renderFrame();
            processingOverlay.classList.remove('show');
            setStatus('done', 'Subject detected (fallback model)');
            showToast('Used a fallback model after the primary one failed.', 3000, 'ok');
            saveHistorySnapshot();
            pushUndo();
            return;
        } catch (err2) {
            console.warn('Fallback also failed, using centered detection:', err2);
        }
        performOvalDetection();
        hasDetection = true;
        emptyCanvasHint.classList.remove('show');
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

function detectionResultLabel() {
    if (detectionModel === 'sky') return 'Sky region detected using color/position heuristic.';
    if (modelBackend === MODEL_BACKEND.MEDIAPIPE) return 'Subject detected using the human AI model.';
    if (modelBackend === MODEL_BACKEND.IMGLY) return 'Subject detected using the object AI model.';
    return 'Subject detected using smart centered detection.';
}

function maskLooksEmpty() {
    let sum = 0;
    for (let i = 0; i < maskData.length; i += 37) sum += maskData[i]; // sparse sample, fast
    return sum < (maskData.length / 37) * 0.02;
}

async function ensureImglyLoaded() {
    if (imglyRemoveBg) return;
    const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
    imglyRemoveBg = mod.removeBackground;
    if (modelBackend === MODEL_BACKEND.NONE) modelBackend = MODEL_BACKEND.IMGLY;
}

async function detectWithMediaPipe() {
    if (!mpSegmenter) throw new Error('MediaPipe segmenter not initialised');
    const src = document.createElement('canvas');
    src.width = imgW; src.height = imgH;
    src.getContext('2d').drawImage(originalImg, 0, 0, imgW, imgH);

    const result = mpSegmenter.segment(src);
    const confMasks = result.confidenceMasks;
    if (!confMasks || !confMasks.length) throw new Error('No confidence mask returned');
    const mask = confMasks[0];
    const maskW = mask.width, maskH = mask.height;
    const floatData = mask.getAsFloat32Array();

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
    const tmp = document.createElement('canvas');
    tmp.width = imgW; tmp.height = imgH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(cutout, 0, 0, imgW, imgH);
    const data = tctx.getImageData(0, 0, imgW, imgH).data;
    for (let i = 0; i < imgW * imgH; i++) maskData[i] = data[i * 4 + 3] / 255;
    URL.revokeObjectURL(cutout.src);
}

/* Sky detection heuristic: sky is typically in the upper portion of the
   frame, low color-saturation-to-brightness contrast, and blue/gray/white
   toned. This is disclosed as a heuristic, not marketed as AI, everywhere
   it's referenced in the UI. */
function performSkyDetection() {
    const src = document.createElement('canvas');
    src.width = imgW; src.height = imgH;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(originalImg, 0, 0, imgW, imgH);
    const data = sctx.getImageData(0, 0, imgW, imgH).data;

    for (let y = 0; y < imgH; y++) {
        const heightWeight = Math.max(0, 1 - (y / imgH) * 1.6); // favors upper region
        for (let x = 0; x < imgW; x++) {
            const idx = (y * imgW + x) * 4;
            const r = data[idx], g = data[idx + 1], b = data[idx + 2];
            const brightness = (r + g + b) / 3 / 255;
            const blueness = Math.max(0, (b - (r + g) / 2)) / 255;
            const isGrayish = Math.abs(r - g) < 18 && Math.abs(g - b) < 18 && Math.abs(r - b) < 18 && brightness > 0.55;
            let skyScore = heightWeight * (blueness * 2.2 + (isGrayish ? 0.6 : 0) + brightness * 0.4);
            skyScore = Math.max(0, Math.min(1, skyScore));
            maskData[y * imgW + x] = skyScore;
        }
    }
}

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
   MASK <-> CANVAS SYNC + BRUSH / ERASER / MAGIC WAND / LASSO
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
    if (pos && (maskTool === 'brush' || maskTool === 'eraser')) {
        const size = parseInt(document.getElementById('brushSize').value, 10);
        overlayCtx.beginPath();
        overlayCtx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
        overlayCtx.strokeStyle = maskTool === 'eraser' ? 'rgba(179,57,44,0.9)' : 'rgba(11,110,92,0.9)';
        overlayCtx.lineWidth = Math.max(1, imgW / 600);
        overlayCtx.stroke();
    }
    if (lassoPoints.length) drawLassoPreview();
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

let lassoPoints = [];
function startPaint(e) {
    if (!originalImg) return;
    const p = canvasPoint(e);
    if (maskTool === 'magic') { magicWand(p.x, p.y); return; }
    if (maskTool === 'lasso') { lassoPoints.push(p); drawLassoPreview(); return; }
    isPainting = true;
    paintAt(p.x, p.y);
}
function paintMove(e) {
    if (!originalImg) return;
    const p = canvasPoint(e);
    updateBrushCursor(p);
    if (isPainting && (maskTool === 'brush' || maskTool === 'eraser')) paintAt(p.x, p.y);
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
function drawLassoPreview() {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (showMaskOverlay) overlayCtx.drawImage(maskCanvas, 0, 0);
    if (lassoPoints.length < 2) {
        if (lassoPoints.length === 1) {
            overlayCtx.beginPath();
            overlayCtx.arc(lassoPoints[0].x, lassoPoints[0].y, 4, 0, Math.PI * 2);
            overlayCtx.fillStyle = 'rgba(11,110,92,0.9)';
            overlayCtx.fill();
        }
        return;
    }
    overlayCtx.beginPath();
    overlayCtx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
    for (let i = 1; i < lassoPoints.length; i++) overlayCtx.lineTo(lassoPoints[i].x, lassoPoints[i].y);
    overlayCtx.strokeStyle = 'rgba(11,110,92,0.9)';
    overlayCtx.lineWidth = Math.max(1, imgW / 500);
    overlayCtx.setLineDash([8, 6]);
    overlayCtx.stroke();
    overlayCtx.setLineDash([]);
}
window.finishLasso = () => {
    if (lassoPoints.length < 3) { lassoPoints = []; updateBrushCursor(null); return; }
    const tmp = document.createElement('canvas');
    tmp.width = imgW; tmp.height = imgH;
    const tctx = tmp.getContext('2d');
    tctx.beginPath();
    tctx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
    for (let i = 1; i < lassoPoints.length; i++) tctx.lineTo(lassoPoints[i].x, lassoPoints[i].y);
    tctx.closePath();
    tctx.fillStyle = '#fff';
    tctx.fill();
    const filled = tctx.getImageData(0, 0, imgW, imgH).data;
    for (let i = 0; i < maskData.length; i++) {
        if (filled[i * 4 + 3] > 0) maskData[i] = 1;
    }
    lassoPoints = [];
    hasDetection = true;
    updateMaskCanvasFromData();
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
    showToast('Lasso selection added.', 2000, 'ok');
};
// Double-click closes the lasso loop (standard lasso-tool convention).
document.addEventListener('dblclick', (e) => {
    if (maskTool === 'lasso' && lassoPoints.length >= 3 && e.target === overlayCanvas) window.finishLasso();
});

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
    hasDetection = true;
    emptyCanvasHint.classList.remove('show');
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
    emptyCanvasHint.classList.remove('show');
    updateMaskCanvasFromData();
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
    showToast('Magic wand applied.', 2200, 'ok');
}

window.setMaskTool = (tool, btn) => {
    maskTool = tool;
    lassoPoints = [];
    document.querySelectorAll('.mask-tool-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    overlayCanvas.style.cursor = (tool === 'magic' || tool === 'lasso') ? 'crosshair' : 'none';
    updateBrushCursor(null);
};

window.clearMask = () => {
    maskData.fill(0);
    hasDetection = false;
    emptyCanvasHint.classList.add('show');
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
/* Called from two places: the Mask panel's "Invert Mask" checkbox
   (onchange, reads the checkbox's own new state) and the Detect panel's
   standalone "Reverse Selection" button (no checkbox involved, just flips
   the current value and syncs the checkbox to match). */
window.toggleInvertMask = (fromCheckbox) => {
    const cb = document.getElementById('invertMask');
    if (fromCheckbox === true) {
        invertMask = cb.checked;
    } else {
        invertMask = !invertMask;
        cb.checked = invertMask;
    }
    renderFrame();
    saveHistorySnapshot();
    pushUndo();
    showToast(invertMask ? 'Selection reversed — subject will blur.' : 'Selection reversed — background will blur.', 2200);
};

/* ==========================================================================
   EFFECTIVE MASK (feather / choke / smooth / invert / opacity), CACHED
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
    for (let i = 0; i < maskData.length; i++) work[i] = invertMask ? 1 - maskData[i] : maskData[i];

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
   BLUR ALGORITHMS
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
        octx.save(); octx.translate(cx, cy); octx.scale(scale, scale); octx.translate(-cx, -cy);
        octx.drawImage(srcCanvas, 0, 0); octx.restore();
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
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(Math.max(0, (focusY - focusHalf) / h - 0.12), 'rgba(0,0,0,1)');
    grad.addColorStop(Math.min(1, (focusY - focusHalf) / h), 'rgba(0,0,0,0)');
    grad.addColorStop(Math.min(1, (focusY + focusHalf) / h), 'rgba(0,0,0,0)');
    grad.addColorStop(Math.min(1, (focusY + focusHalf) / h + 0.12), 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,1)');
    octx.drawImage(blurred, 0, 0);
    octx.globalCompositeOperation = 'destination-in';
    octx.fillStyle = grad;
    octx.fillRect(0, 0, w, h);
    octx.globalCompositeOperation = 'destination-over';
    octx.drawImage(srcCanvas, 0, 0);
    return out;
}
function applyBokeh(srcCanvas, radius) {
    if (radius <= 0) return srcCanvas;
    const w = srcCanvas.width, h = srcCanvas.height;
    let blurred = applyGaussianBlur(srcCanvas, radius);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    octx.drawImage(blurred, 0, 0);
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
        octx.save(); octx.translate(cx, cy); octx.scale(scale, scale); octx.translate(-cx, -cy);
        octx.drawImage(srcCanvas, 0, 0); octx.restore();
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
        case 'bokeh': return applyBokeh(srcCanvas, intensity);
        case 'zoom': return applyZoomBlur(srcCanvas, intensity);
        default: return applyGaussianBlur(srcCanvas, intensity);
    }
}

/* ==========================================================================
   ADJUSTMENTS
   ========================================================================== */
function buildCssFilter() {
    const exposure = parseInt(document.getElementById('adjExposure').value, 10);
    const brightness = parseInt(document.getElementById('adjBrightness').value, 10);
    const contrast = parseInt(document.getElementById('adjContrast').value, 10);
    const saturation = parseInt(document.getElementById('adjSaturation').value, 10);
    const hue = parseInt(document.getElementById('adjHue').value, 10);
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
        if (lum > 128 && highlights !== 0) { const f = 1 + highlights / 200; r = 128 + (r - 128) * f; g = 128 + (g - 128) * f; b = 128 + (b - 128) * f; }
        if (lum < 128 && shadows !== 0) { const f = 1 + shadows / 200; r = 128 + (r - 128) * f; g = 128 + (g - 128) * f; b = 128 + (b - 128) * f; }
        if (clarity !== 0) { const gray = (r + g + b) / 3; const f = 1 + clarity / 50; r = gray + (r - gray) * f; g = gray + (g - gray) * f; b = gray + (b - gray) * f; }
        d[i] = Math.max(0, Math.min(255, r)); d[i + 1] = Math.max(0, Math.min(255, g)); d[i + 2] = Math.max(0, Math.min(255, b));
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
    octx.fillStyle = grad; octx.fillRect(0, 0, w, h);
    return canvas;
}

/* ==========================================================================
   COMPOSITE + RENDER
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

    let bgLayer = document.createElement('canvas');
    bgLayer.width = imgW; bgLayer.height = imgH;
    let bgCtx = bgLayer.getContext('2d');
    if (filterAppliesToBg) bgCtx.filter = cssFilter;
    bgCtx.drawImage(originalImg, 0, 0, imgW, imgH);
    bgCtx.filter = 'none';
    if (filterAppliesToBg) applyHighlightsShadowsClarity(bgLayer);
    bgLayer = runBlur(bgLayer);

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
        subjCtx.clearRect(0, 0, imgW, imgH);
    }

    const final = document.createElement('canvas');
    final.width = imgW; final.height = imgH;
    const fctx = final.getContext('2d');
    fctx.drawImage(bgLayer, 0, 0);
    fctx.drawImage(subjLayer, 0, 0);

    const vignette = parseInt(document.getElementById('adjVignette').value, 10);
    applyVignette(final, vignette);

    processedCanvas = final;

    ctx.clearRect(0, 0, imgW, imgH);
    ctx.save();
    ctx.translate(imgW / 2, imgH / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(final, -imgW / 2, -imgH / 2);
    ctx.restore();
}

/* ==========================================================================
   UI WRAPPERS
   ========================================================================== */
window.setBlurMode = (mode, btn) => {
    blurMode = mode;
    document.querySelectorAll('.blur-mode-btn[data-mode]').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    document.getElementById('motionControls').style.display = mode === 'motion' ? 'block' : 'none';
    document.getElementById('bokehControls').style.display = mode === 'bokeh' ? 'block' : 'none';
    renderFrame(); pushUndo();
};
window.setBokehShape = (shape, btn) => {
    bokehShape = shape;
    document.querySelectorAll('.bokeh-shape-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderFrame(); pushUndo();
};
window.setAdjTarget = (target, btn) => {
    adjTarget = target;
    document.querySelectorAll('#panel-adjust .blur-mode-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderFrame(); pushUndo();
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
        preview.style.width = Math.max(4, size / 4) + 'px';
        preview.style.height = Math.max(4, size / 4) + 'px';
        preview.style.opacity = opacity / 100;
        preview.style.borderRadius = hardness > 50 ? '50%' : '20%';
    }
}
window.updateBrushPreview = updateBrushPreview;

window.resetAdj = (name) => {
    const map = {
        exposure: 'adjExposure', brightness: 'adjBrightness', contrast: 'adjContrast',
        highlights: 'adjHighlights', shadows: 'adjShadows', saturation: 'adjSaturation',
        hue: 'adjHue', clarity: 'adjClarity', vignette: 'adjVignette',
        feather: 'adjFeather', choke: 'adjChoke', smooth: 'adjSmooth', maskOpacity: 'adjMaskOpacity'
    };
    const id = map[name];
    const key = 'adj' + name.charAt(0).toUpperCase() + name.slice(1);
    if (id && defaults[key] !== undefined) document.getElementById(id).value = defaults[key];
    updateAllLabels();
    invalidateEffMaskCache();
    renderFrame(); pushUndo();
};
window.resetAllAdj = () => {
    resetAllAdjSilent();
    updateAllLabels();
    invalidateEffMaskCache();
    renderFrame(); pushUndo();
    showToast('All adjustments reset.', 2000);
};
function resetAllAdjSilent() {
    Object.keys(defaults).forEach(key => { const el = document.getElementById(key); if (el) el.value = defaults[key]; });
}
window.resetAll = () => {
    resetAllAdjSilent();
    if (maskData) maskData.fill(0);
    hasDetection = false;
    emptyCanvasHint.classList.add('show');
    rotation = 0; flipH = false; flipV = false;
    blurMode = 'gaussian'; bokehShape = 'circle'; adjTarget = 'all'; invertMask = false;
    document.getElementById('invertMask').checked = false;
    document.querySelectorAll('.blur-mode-btn[data-mode]').forEach(b => b.classList.remove('active'));
    document.querySelector('.blur-mode-btn[data-mode="gaussian"]')?.classList.add('active');
    document.querySelectorAll('.bokeh-shape-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.bokeh-shape-btn[data-shape="circle"]')?.classList.add('active');
    document.querySelectorAll('#panel-adjust .blur-mode-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('adjTargetAll')?.classList.add('active');
    if (maskCtx) updateMaskCanvasFromData();
    updateAllLabels();
    invalidateEffMaskCache();
    fitZoom();
    renderFrame(); pushUndo();
    showToast('Everything reset.', 2200);
};

/* ==========================================================================
   TRANSFORM / COMPARE
   ========================================================================== */
window.flipImage = (axis) => { if (!originalImg) return; if (axis === 'h') flipH = !flipH; else flipV = !flipV; renderFrame(); pushUndo(); };
window.rotateImage = (deg) => { if (!originalImg) return; rotation = (rotation + deg + 360) % 360; renderFrame(); pushUndo(); };

window.toggleCompare = () => {
    isComparing = !isComparing;
    const btn = document.getElementById('btnCompare');
    if (isComparing) {
        previewCanvas.style.display = 'none';
        const o = document.getElementById('originalImg');
        o.src = origImgSrc; o.style.display = 'block';
        o.style.width = imgW + 'px'; o.style.height = imgH + 'px';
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
    stage.className = 'stage' + (cls ? ' ' + cls : '');
};

/* ==========================================================================
   UNDO / REDO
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
    if (undoStack.length < 2) return;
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
    if (hasDetection) emptyCanvasHint.classList.remove('show'); else emptyCanvasHint.classList.add('show');
    blurMode = snap.blurMode; bokehShape = snap.bokehShape; adjTarget = snap.adjTarget; invertMask = snap.invertMask;
    rotation = snap.rotation; flipH = snap.flipH; flipV = snap.flipV;
    applyControlValues(snap.values);
    document.getElementById('invertMask').checked = invertMask;
    document.querySelectorAll('.blur-mode-btn[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === blurMode));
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
   HISTORY STRIP
   ========================================================================== */
function saveHistorySnapshot() {
    if (!processedCanvas) { renderFrame(); if (!processedCanvas) return; }
    const thumb = document.createElement('canvas');
    thumb.width = 64; thumb.height = 64;
    const tctx = thumb.getContext('2d');
    const scale = Math.min(64 / imgW, 64 / imgH);
    const dw = imgW * scale, dh = imgH * scale;
    tctx.drawImage(processedCanvas, (64 - dw) / 2, (64 - dh) / 2, dw, dh);
    historyItems.unshift(thumb.toDataURL('image/jpeg', 0.7));
    if (historyItems.length > 10) historyItems.pop();
    renderHistory();
}
function renderHistory() {
    const strip = document.getElementById('historyStrip');
    if (!historyItems.length) { strip.innerHTML = '<span class="history-empty">Process an image to see history.</span>'; return; }
    strip.innerHTML = '';
    historyItems.forEach((url, i) => {
        const div = document.createElement('div');
        div.className = 'history-thumb' + (i === 0 ? ' active' : '');
        const img = document.createElement('img'); img.src = url;
        div.appendChild(img);
        strip.appendChild(div);
    });
}

/* ==========================================================================
   CROP
   ========================================================================== */
let cropMode = false, cropRatio = 'free';
let cropBoxRaw = { x: 0, y: 0, w: 0, h: 0 };
let cropDrag = { active: false, handle: null, startX: 0, startY: 0, origBox: null };
let drawingCrop = false, drawStart = null;
let cropOverlay, cropSelection;

function initCropHandlers() {
    cropOverlay = document.getElementById('cropOverlay');
    cropSelection = document.getElementById('cropSelection');

    cropOverlay.addEventListener('mousedown', e => {
        if (!cropMode) return;
        const handle = e.target.closest('.crop-handle');
        if (handle) { e.stopPropagation(); cropDrag = { active: true, handle: handle.dataset.handle, startX: e.clientX, startY: e.clientY, origBox: { ...cropBoxRaw } }; return; }
        if (e.target === cropSelection) { cropDrag = { active: true, handle: 'move', startX: e.clientX, startY: e.clientY, origBox: { ...cropBoxRaw } }; return; }
        const r = cropOverlay.getBoundingClientRect();
        drawStart = { x: e.clientX - r.left, y: e.clientY - r.top }; drawingCrop = true;
        cropBoxRaw = { x: drawStart.x, y: drawStart.y, w: 0, h: 0 }; cropSelection.style.display = 'block';
    });
    document.addEventListener('mousemove', e => {
        if (!cropMode) return;
        if (cropDrag.active) {
            const dx = e.clientX - cropDrag.startX, dy = e.clientY - cropDrag.startY, ob = cropDrag.origBox, h = cropDrag.handle;
            if (h === 'move') { cropBoxRaw.x = ob.x + dx; cropBoxRaw.y = ob.y + dy; }
            else if (h === 'tl') { cropBoxRaw.x = ob.x + dx; cropBoxRaw.y = ob.y + dy; cropBoxRaw.w = ob.w - dx; cropBoxRaw.h = ob.h - dy; }
            else if (h === 'tc') { cropBoxRaw.y = ob.y + dy; cropBoxRaw.h = ob.h - dy; }
            else if (h === 'tr') { cropBoxRaw.y = ob.y + dy; cropBoxRaw.w = ob.w + dx; cropBoxRaw.h = ob.h - dy; }
            else if (h === 'ml') { cropBoxRaw.x = ob.x + dx; cropBoxRaw.w = ob.w - dx; }
            else if (h === 'mr') { cropBoxRaw.w = ob.w + dx; }
            else if (h === 'bl') { cropBoxRaw.x = ob.x + dx; cropBoxRaw.w = ob.w - dx; cropBoxRaw.h = ob.h + dy; }
            else if (h === 'bc') { cropBoxRaw.h = ob.h + dy; }
            else if (h === 'br') { cropBoxRaw.w = ob.w + dx; cropBoxRaw.h = ob.h + dy; }
            if (cropRatio !== 'free') enforceCropRatio();
            renderCropBox();
            return;
        }
        if (drawingCrop && drawStart) {
            const r = cropOverlay.getBoundingClientRect();
            cropBoxRaw.w = e.clientX - r.left - drawStart.x; cropBoxRaw.h = e.clientY - r.top - drawStart.y;
            if (cropRatio !== 'free') enforceCropRatio();
            renderCropBox();
        }
    });
    document.addEventListener('mouseup', () => { cropDrag.active = false; cropDrag.handle = null; drawingCrop = false; drawStart = null; });
}
function enforceCropRatio() {
    if (cropRatio === 'free') return;
    const parts = cropRatio.split(':').map(Number); const r = parts[0] / parts[1];
    if (cropBoxRaw.h > 0) cropBoxRaw.w = cropBoxRaw.h * r;
}
function renderCropBox() {
    let { x, y, w, h } = cropBoxRaw;
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    cropBoxRaw = { x, y, w, h };
    cropSelection.style.left = x + 'px'; cropSelection.style.top = y + 'px';
    cropSelection.style.width = w + 'px'; cropSelection.style.height = h + 'px';
}
window.setCropRatio = (ratio, el) => {
    cropRatio = ratio;
    document.querySelectorAll('.crop-ratio-btn').forEach(b => b.classList.remove('active'));
    if (el) el.classList.add('active');
    if (ratio !== 'free' && cropBoxRaw.w > 10) { enforceCropRatio(); renderCropBox(); }
};
window.startCropMode = () => {
    if (!originalImg) { showToast('Upload an image first.', 2400, 'err'); return; }
    cropMode = true;
    cropOverlay.classList.add('active');
    cropSelection.style.display = 'none';
    cropBoxRaw = { x: 0, y: 0, w: 0, h: 0 };
    updateCropUiVisibility();
};
window.cancelCrop = () => {
    cropMode = false;
    cropOverlay.classList.remove('active');
    cropSelection.style.display = 'none';
    cropBoxRaw = { x: 0, y: 0, w: 0, h: 0 };
    updateCropUiVisibility();
};
function updateCropUiVisibility() {
    document.getElementById('btnApplyCrop').style.display = cropMode ? 'flex' : 'none';
    document.getElementById('btnCancelCrop').style.display = cropMode ? 'flex' : 'none';
}
window.applyCrop = () => {
    if (Math.abs(cropBoxRaw.w) < 6 || Math.abs(cropBoxRaw.h) < 6) { showToast('Draw a crop selection first.', 2400, 'err'); return; }
    const canvasRect = previewCanvas.getBoundingClientRect();
    const overlayRect = cropOverlay.getBoundingClientRect();
    const offX = canvasRect.left - overlayRect.left, offY = canvasRect.top - overlayRect.top;
    const sx = imgW / canvasRect.width, sy = imgH / canvasRect.height;
    let { x, y, w, h } = cropBoxRaw;
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    const cropX = Math.max(0, (x - offX) * sx), cropY = Math.max(0, (y - offY) * sy);
    const cropW = Math.min(imgW - cropX, w * sx), cropH = Math.min(imgH - cropY, h * sy);
    if (cropW < 4 || cropH < 4) { showToast('Crop selection is outside the image.', 2600, 'err'); cancelCrop(); return; }

    // Re-crop the original image, mask, and re-init everything at new dims.
    const newImgCanvas = document.createElement('canvas');
    newImgCanvas.width = Math.round(cropW); newImgCanvas.height = Math.round(cropH);
    newImgCanvas.getContext('2d').drawImage(originalImg, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

    const newMask = new Float32Array(Math.round(cropW) * Math.round(cropH));
    const cx0 = Math.round(cropX), cy0 = Math.round(cropY), cw = Math.round(cropW), ch = Math.round(cropH);
    for (let yy = 0; yy < ch; yy++) {
        for (let xx = 0; xx < cw; xx++) {
            const srcIdx = (cy0 + yy) * imgW + (cx0 + xx);
            if (srcIdx >= 0 && srcIdx < maskData.length) newMask[yy * cw + xx] = maskData[srcIdx];
        }
    }

    const croppedImg = new Image();
    croppedImg.onload = () => {
        originalImg = croppedImg;
        imgW = cw; imgH = ch;
        setupMask();               // allocates canvases + a zeroed maskData at the new dimensions
        maskData = newMask;        // then swap in the cropped mask we computed above
        updateMaskCanvasFromData();
        cancelCrop();
        fitZoom();
        renderFrame();
        saveHistorySnapshot();
        pushUndo();
        showToast('Crop applied.', 2200, 'ok');
    };
    croppedImg.src = newImgCanvas.toDataURL('image/png');
};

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
    const a = document.createElement('a'); a.href = dataUrl; a.download = filename; a.click();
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
    rotation = 0; flipH = false; flipV = false; currentZoom = 1; panX = 0; panY = 0; isComparing = false;
    cancelCrop();

    uploadZone.style.display = '';
    editorShell.classList.remove('active');
    fileInput.value = '';
    document.getElementById('btnCompare')?.classList.remove('active');
    if (ctx) ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    if (overlayCtx) overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    setStatus('idle', 'Ready to process');
    window.scrollTo({ top: 0, behavior: 'smooth' });
};
