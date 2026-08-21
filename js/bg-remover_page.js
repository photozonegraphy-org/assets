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

let removeBgFn = null;
async function getRemoveBg() {
    if (!removeBgFn) {
        setStatus('processing', 'Loading AI model…');
        setProcSub('Downloading AI model (first time only, ~40 MB, cached after)…');
        const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
        removeBgFn = mod.removeBackground;
    }
    return removeBgFn;
}

let originalFile = null, resultImg = null, resultBlob = null, origImgSrc = null;
let currentZoom = 1, cropMode = false, cropRatio = 'free', cropRect = { x: 0, y: 0, w: 0, h: 0 };
let glowEnabled = true, glowAnimId = null, glowPhase = 0, glowStyle = 'rim';
let glowParams = { intensity: 65, speed: 1, colors: ['rgba(168,85,247,', 'rgba(99,102,241,', 'rgba(196,181,253,'] };
let flipH = false, flipV = false, rotation = 0;
let customDownloadBg = 'transparent';
let bgImageEl = null;
let historyItems = [];
let adjState = { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, opacity: 100 };
let edgeState = { feather: 0, choke: 0, smooth: 0 };
let autoDownloadEnabled = false;

/* Undo/Redo */
let undoStack = [], redoStack = [];
function snapshotState() {
    return JSON.stringify({ flipH, flipV, rotation, adjState: { ...adjState }, edgeState: { ...edgeState } });
}
function pushHistory() {
    undoStack.push(snapshotState());
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
    updateUndoRedoButtons();
}
function restoreState(snap) {
    const s = JSON.parse(snap);
    flipH = s.flipH; flipV = s.flipV; rotation = s.rotation;
    adjState = { ...s.adjState }; edgeState = { ...s.edgeState };
    syncControlsFromState();
    invalidateEdgeCache();
    drawResult();
}
function syncControlsFromState() {
    document.getElementById('adjBrightness').value = adjState.brightness;
    document.getElementById('adjContrast').value = adjState.contrast;
    document.getElementById('adjSaturation').value = adjState.saturation;
    document.getElementById('adjHue').value = adjState.hue;
    document.getElementById('adjBlur').value = adjState.blur;
    document.getElementById('adjOpacity').value = adjState.opacity;
    document.getElementById('adjFeather').value = edgeState.feather;
    document.getElementById('adjChoke').value = edgeState.choke;
    document.getElementById('adjSmooth').value = edgeState.smooth;
    updateAdjLabels();
}
window.doUndo = () => {
    if (!undoStack.length) return;
    redoStack.push(snapshotState());
    restoreState(undoStack.pop());
    updateUndoRedoButtons();
};
window.doRedo = () => {
    if (!redoStack.length) return;
    undoStack.push(snapshotState());
    restoreState(redoStack.pop());
    updateUndoRedoButtons();
};
function updateUndoRedoButtons() {
    document.getElementById('btnUndo').disabled = undoStack.length === 0;
    document.getElementById('btnRedo').disabled = redoStack.length === 0;
}

const uploadZone = document.getElementById('uploadZone');
const workspace = document.getElementById('workspace');
const fileInput = document.getElementById('fileInput');
const previewCanvas = document.getElementById('previewCanvas');
const ctx = previewCanvas.getContext('2d', { willReadFrequently: true });
const originalImgEl = document.getElementById('originalImg');
const previewWrap = document.getElementById('previewWrap');
const processingOverlay = document.getElementById('processingOverlay');
const cropOverlay = document.getElementById('cropOverlay');
const cropSelection = document.getElementById('cropSelection');
const cropToolbar = document.getElementById('cropToolbar');
const cropDimsEl = document.getElementById('cropDims');
const glowCanvas = document.getElementById('glowCanvas');
const glowCtx = glowCanvas.getContext('2d');

uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => { e.preventDefault(); uploadZone.classList.remove('drag-over'); handleFile(e.dataTransfer.files[0]); });
uploadZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) { showToast('Please select a valid image file.', 2800, 'err'); return; }
    originalFile = file; origImgSrc = URL.createObjectURL(file);
    originalImgEl.src = origImgSrc;
    const tmp = new Image();
    tmp.onload = () => {
        document.getElementById('infoW').textContent = tmp.width + 'px';
        document.getElementById('infoH').textContent = tmp.height + 'px';
        document.getElementById('infoFmt').textContent = file.type.replace('image/', '').toUpperCase();
        document.getElementById('infoSize').textContent = file.size < 1048576 ? (file.size / 1024).toFixed(1) + ' KB' : (file.size / 1048576).toFixed(2) + ' MB';
        document.getElementById('imageInfoGrid').style.display = 'grid';
    };
    tmp.src = origImgSrc;
    uploadZone.style.display = 'none';
    workspace.classList.add('active');
    resetAllAdj(false);
    flipH = false; flipV = false; rotation = 0;
    undoStack = []; redoStack = []; updateUndoRedoButtons();
    processImage(file);
}

async function processImage(file) {
    resultBlob = null; resultImg = null;
    processingOverlay.classList.remove('error');
    processingOverlay.classList.add('show');
    document.getElementById('procTitle').textContent = 'Removing Background…';
    setProcSub('Initialising…'); setProcBar(5);
    setStatus('processing', 'Removing background…');
    try {
        const removeBg = await getRemoveBg();
        setProcSub('AI is processing your image…'); setProcBar(40);
        const blob = await removeBg(file, {
            progress: (key, cur, tot) => { if (tot > 0) setProcBar(40 + (cur / tot) * 55); }
        });
        setProcBar(100); setProcSub('Done!');
        resultBlob = blob;
        resultImg = new Image();
        resultImg.onload = () => {
            drawResult();
            processingOverlay.classList.remove('show');
            setStatus('done', 'Background removed!');
            showToast('✓ Background removed!', 2800, 'ok');
            addToHistory(blob);
            startGlow();
            if (autoDownloadEnabled) downloadResult('png');
        };
        resultImg.src = URL.createObjectURL(blob);
    } catch (err) {
        setProcBar(0);
        document.getElementById('procTitle').textContent = 'Processing Failed';
        setProcSub(err && err.message ? err.message : 'Something went wrong. Please try again.');
        processingOverlay.classList.add('error');
        setStatus('error', 'Error: ' + (err && err.message ? err.message : 'unknown'));
        showToast('Processing failed. Try a different image.', 3200, 'err');
        console.error(err);
    }
}
window.retryProcess = () => { if (originalFile) processImage(originalFile); };

/* Edge refinement: feather / choke / smooth on the alpha channel */
let edgeCache = { key: '', canvas: null };
function getEdgeRefinedCanvas() {
    if (!resultImg) return null;
    const key = `${edgeState.feather}-${edgeState.choke}-${edgeState.smooth}`;
    if (edgeState.feather === 0 && edgeState.choke === 0 && edgeState.smooth === 0) return resultImg;
    if (edgeCache.key === key && edgeCache.canvas) return edgeCache.canvas;

    const w = resultImg.naturalWidth, h = resultImg.naturalHeight;
    const src = document.createElement('canvas'); src.width = w; src.height = h;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(resultImg, 0, 0);
    const imgData = sctx.getImageData(0, 0, w, h);
    const a = imgData.data;

    if (edgeState.choke > 0) {
        const passes = edgeState.choke;
        for (let p = 0; p < passes; p++) {
            const alpha = new Uint8ClampedArray(w * h);
            for (let i = 0; i < w * h; i++) alpha[i] = a[i * 4 + 3];
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const idx = y * w + x;
                    let m = alpha[idx];
                    if (x > 0) m = Math.min(m, alpha[idx - 1]);
                    if (x < w - 1) m = Math.min(m, alpha[idx + 1]);
                    if (y > 0) m = Math.min(m, alpha[idx - w]);
                    if (y < h - 1) m = Math.min(m, alpha[idx + w]);
                    a[idx * 4 + 3] = m;
                }
            }
        }
    }

    if (edgeState.smooth > 0) {
        const passes = edgeState.smooth;
        for (let p = 0; p < passes; p++) {
            const alpha = new Uint8ClampedArray(w * h);
            for (let i = 0; i < w * h; i++) alpha[i] = a[i * 4 + 3];
            for (let y = 1; y < h - 1; y++) {
                for (let x = 1; x < w - 1; x++) {
                    const idx = y * w + x;
                    const sum = alpha[idx] + alpha[idx - 1] + alpha[idx + 1] + alpha[idx - w] + alpha[idx + w];
                    a[idx * 4 + 3] = sum / 5;
                }
            }
        }
    }

    sctx.putImageData(imgData, 0, 0);

    if (edgeState.feather > 0) {
        const out = document.createElement('canvas'); out.width = w; out.height = h;
        const octx = out.getContext('2d');
        octx.filter = `blur(${edgeState.feather}px)`;
        octx.drawImage(src, 0, 0);
        edgeCache = { key, canvas: out };
        return out;
    }

    edgeCache = { key, canvas: src };
    return src;
}
function invalidateEdgeCache() { edgeCache = { key: '', canvas: null }; }

function drawResult() {
    if (!resultImg) return;
    const maxW = (previewWrap.clientWidth || 700);
    const maxH = 460;
    const natW = resultImg.naturalWidth, natH = resultImg.naturalHeight;
    const scale = Math.min((maxW - 48) / natW, maxH / natH, 1) * currentZoom;
    const cw = Math.round(natW * scale), ch = Math.round(natH * scale);
    previewCanvas.width = cw; previewCanvas.height = ch;
    previewCanvas.style.display = 'block';
    originalImgEl.style.display = 'none';
    previewCanvas.style.filter = buildFilterString();
    previewCanvas.style.opacity = adjState.opacity / 100;
    let tx = '';
    if (flipH) tx += ' scaleX(-1)';
    if (flipV) tx += ' scaleY(-1)';
    if (rotation !== 0) tx += ` rotate(${rotation}deg)`;
    previewCanvas.style.transform = tx || '';
    ctx.clearRect(0, 0, cw, ch);
    const drawSrc = getEdgeRefinedCanvas() || resultImg;
    ctx.drawImage(drawSrc, 0, 0, cw, ch);
    resizeGlowCanvas(cw, ch);
    scheduleGlowRebuild();
}

function buildFilterString() {
    return `brightness(${adjState.brightness}%) contrast(${adjState.contrast}%) saturate(${adjState.saturation}%) hue-rotate(${adjState.hue}deg) blur(${adjState.blur}px)`;
}

function resizeGlowCanvas(cw, ch) {
    const wr = previewWrap.getBoundingClientRect();
    glowCanvas.width = wr.width || 700;
    glowCanvas.height = wr.height || 420;
}

/* Neon rim-glow engine: traces the subject's alpha silhouette and
   animates a glowing stroke along it, instead of ambient floating orbs. */
let glowMaskCache = { key: '', points: null, cw: 0, ch: 0 };

function buildGlowMask(cw, ch) {
    if (!resultImg) return null;
    const key = `${resultImg.src}-${cw}-${ch}-${flipH}-${flipV}-${rotation}`;
    if (glowMaskCache.key === key && glowMaskCache.points) return glowMaskCache;

    const gridW = Math.min(160, cw), gridH = Math.round(gridW * (ch / cw)) || 1;
    const tmp = document.createElement('canvas'); tmp.width = gridW; tmp.height = gridH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.save();
    tctx.translate(gridW / 2, gridH / 2);
    if (flipH) tctx.scale(-1, 1);
    if (flipV) tctx.scale(1, -1);
    if (rotation) tctx.rotate(rotation * Math.PI / 180);
    tctx.drawImage(resultImg, -gridW / 2, -gridH / 2, gridW, gridH);
    tctx.restore();

    const data = tctx.getImageData(0, 0, gridW, gridH).data;
    const alphaAt = (x, y) => {
        if (x < 0 || y < 0 || x >= gridW || y >= gridH) return 0;
        return data[(y * gridW + x) * 4 + 3];
    };
    const points = [];
    const THRESH = 40;
    for (let y = 0; y < gridH; y++) {
        for (let x = 0; x < gridW; x++) {
            const a = alphaAt(x, y);
            if (a < THRESH) continue;
            if (alphaAt(x + 1, y) < THRESH || alphaAt(x - 1, y) < THRESH ||
                alphaAt(x, y + 1) < THRESH || alphaAt(x, y - 1) < THRESH) {
                points.push({ x: x / gridW, y: y / gridH });
            }
        }
    }
    glowMaskCache = { key, points, cw, ch };
    return glowMaskCache;
}

let glowRebuildTimer = null;
function scheduleGlowRebuild() {
    clearTimeout(glowRebuildTimer);
    glowRebuildTimer = setTimeout(() => {
        if (glowCanvas.width && glowCanvas.height) buildGlowMask(previewCanvas.width, previewCanvas.height);
    }, 60);
}

function startGlow() {
    if (glowAnimId) cancelAnimationFrame(glowAnimId);
    if (!glowEnabled) return;
    scheduleGlowRebuild();
    animateGlow();
}

function animateGlow() {
    if (!glowEnabled || !resultImg) return;
    glowPhase += 0.014 * glowParams.speed;
    drawGlow();
    glowAnimId = requestAnimationFrame(animateGlow);
}

function hexToRgba(prefix, alpha) { return prefix + alpha.toFixed(2) + ')'; }

function drawGlow() {
    const W = glowCanvas.width, H = glowCanvas.height;
    if (!W || !H) return;
    glowCtx.clearRect(0, 0, W, H);
    if (!previewCanvas.width || !previewCanvas.height) return;

    const mask = glowMaskCache.points ? glowMaskCache : buildGlowMask(previewCanvas.width, previewCanvas.height);
    if (!mask || !mask.points || !mask.points.length) return;

    const canvasRect = previewCanvas.getBoundingClientRect();
    const wrapRect = previewWrap.getBoundingClientRect();
    const offX = canvasRect.left - wrapRect.left, offY = canvasRect.top - wrapRect.top;
    const pcW = previewCanvas.clientWidth || previewCanvas.width;
    const pcH = previewCanvas.clientHeight || previewCanvas.height;

    const intensity = glowParams.intensity / 100;
    const colors = glowParams.colors;
    let colorIdx = 0;
    if (glowStyle === 'cycle') {
        colorIdx = Math.floor((Math.sin(glowPhase * 0.4) * 0.5 + 0.5) * (colors.length - 0.001));
    }
    const baseAlpha = glowStyle === 'pulse'
        ? (0.35 + 0.35 * (Math.sin(glowPhase * 2.2) * 0.5 + 0.5)) * intensity
        : 0.55 * intensity;

    glowCtx.save();
    glowCtx.globalCompositeOperation = 'lighter';
    glowCtx.shadowBlur = 14 + 10 * intensity;
    glowCtx.shadowColor = hexToRgba(colors[colorIdx % colors.length], Math.min(1, baseAlpha + 0.25));
    glowCtx.strokeStyle = hexToRgba(colors[colorIdx % colors.length], Math.min(1, baseAlpha + 0.4));
    glowCtx.lineWidth = 2.2;

    glowCtx.beginPath();
    const step = mask.points.length > 900 ? Math.ceil(mask.points.length / 900) : 1;
    for (let i = 0; i < mask.points.length; i += step) {
        const p = mask.points[i];
        const px = offX + p.x * pcW, py = offY + p.y * pcH;
        glowCtx.moveTo(px + 0.6, py);
        glowCtx.lineTo(px, py);
    }
    glowCtx.stroke();
    glowCtx.restore();
}

window.toggleGlow = () => {
    glowEnabled = document.getElementById('glowSwitch').checked;
    document.getElementById('glowToggleBtn').classList.toggle('on', glowEnabled);
    if (glowEnabled) startGlow();
    else { if (glowAnimId) cancelAnimationFrame(glowAnimId); glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height); }
};

window.setGlowStyle = (style, el) => {
    glowStyle = style;
    document.querySelectorAll('.glow-style-btn').forEach(b => b.classList.remove('active'));
    if (el) el.classList.add('active');
};

window.updateGlowParam = () => {
    glowParams.intensity = parseFloat(document.getElementById('glowIntensity').value);
    glowParams.speed = parseFloat(document.getElementById('glowSpeed').value);
    document.getElementById('glowIntensityVal').textContent = Math.round(glowParams.intensity);
    document.getElementById('glowSpeedVal').textContent = glowParams.speed.toFixed(1) + '×';
};

window.setGlowColor = (scheme, el) => {
    document.querySelectorAll('[onclick^="setGlowColor"]').forEach(s => s.classList.remove('active'));
    if (el) el.classList.add('active');
    const schemes = {
        purple: ['rgba(168,85,247,', 'rgba(99,102,241,', 'rgba(196,181,253,'],
        blue: ['rgba(30,111,255,', 'rgba(15,165,233,', 'rgba(110,231,247,'],
        teal: ['rgba(16,185,129,', 'rgba(13,148,136,', 'rgba(110,231,220,'],
        sunset: ['rgba(245,158,11,', 'rgba(239,68,68,', 'rgba(251,207,89,'],
        pink: ['rgba(236,72,153,', 'rgba(244,63,94,', 'rgba(251,182,206,'],
        cyan: ['rgba(34,211,238,', 'rgba(59,130,246,', 'rgba(165,243,252,'],
    };
    glowParams.colors = schemes[scheme] || schemes.purple;
};

let adjRafId = null;
window.applyAdjustments = () => {
    adjState.brightness = parseInt(document.getElementById('adjBrightness').value);
    adjState.contrast = parseInt(document.getElementById('adjContrast').value);
    adjState.saturation = parseInt(document.getElementById('adjSaturation').value);
    adjState.hue = parseInt(document.getElementById('adjHue').value);
    adjState.blur = parseInt(document.getElementById('adjBlur').value);
    adjState.opacity = parseInt(document.getElementById('adjOpacity').value);
    edgeState.feather = parseInt(document.getElementById('adjFeather').value);
    edgeState.choke = parseInt(document.getElementById('adjChoke').value);
    edgeState.smooth = parseInt(document.getElementById('adjSmooth').value);
    updateAdjLabels();
    invalidateEdgeCache();
    if (resultImg) {
        previewCanvas.style.filter = buildFilterString();
        previewCanvas.style.opacity = adjState.opacity / 100;
        if (adjRafId) cancelAnimationFrame(adjRafId);
        adjRafId = requestAnimationFrame(() => { drawResult(); });
    }
};
function updateAdjLabels() {
    document.getElementById('adjBrVal').textContent = adjState.brightness + '%';
    document.getElementById('adjConVal').textContent = adjState.contrast + '%';
    document.getElementById('adjSatVal').textContent = adjState.saturation + '%';
    document.getElementById('adjHueVal').textContent = adjState.hue + '°';
    document.getElementById('adjBlurVal').textContent = adjState.blur + 'px';
    document.getElementById('adjOpacVal').textContent = adjState.opacity + '%';
    document.getElementById('adjFeatherVal').textContent = edgeState.feather + 'px';
    document.getElementById('adjChokeVal').textContent = edgeState.choke + 'px';
    document.getElementById('adjSmoothVal').textContent = edgeState.smooth === 0 ? 'Off' : edgeState.smooth;
}
window.resetAdj = (type) => {
    const defaults = { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, opacity: 100, feather: 0, choke: 0, smooth: 0 };
    const map = {
        brightness: 'adjBrightness', contrast: 'adjContrast', saturation: 'adjSaturation', hue: 'adjHue',
        blur: 'adjBlur', opacity: 'adjOpacity', feather: 'adjFeather', choke: 'adjChoke', smooth: 'adjSmooth'
    };
    document.getElementById(map[type]).value = defaults[type];
    applyAdjustments();
    pushHistory();
};
window.resetAllAdj = (redraw = true) => {
    ['adjBrightness', 'adjContrast', 'adjSaturation', 'adjHue', 'adjBlur', 'adjOpacity', 'adjFeather', 'adjChoke', 'adjSmooth'].forEach(id => {
        const el = document.getElementById(id); el.value = el.defaultValue;
    });
    if (redraw) { applyAdjustments(); pushHistory(); }
};

window.flipImage = (axis) => { if (!resultImg) return; if (axis === 'h') flipH = !flipH; else flipV = !flipV; drawResult(); pushHistory(); };
window.rotateImage = (deg) => { if (!resultImg) return; rotation = (rotation + deg + 360) % 360; drawResult(); pushHistory(); };
window.zoomIn = () => { currentZoom = Math.min(4, currentZoom + 0.25); drawResult(); };
window.zoomOut = () => { currentZoom = Math.max(0.25, currentZoom - 0.25); drawResult(); };
window.resetZoom = () => { currentZoom = 1; drawResult(); };

let showingOriginal = false;
window.toggleOriginal = () => {
    if (!origImgSrc) return;
    showingOriginal = !showingOriginal;
    const btn = document.getElementById('btnOriginal');
    if (showingOriginal) {
        originalImgEl.style.display = 'block'; previewCanvas.style.display = 'none'; glowCanvas.style.display = 'none';
        btn.classList.add('active'); btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i><span>Result</span>';
    } else {
        originalImgEl.style.display = 'none'; previewCanvas.style.display = 'block'; glowCanvas.style.display = 'block';
        btn.classList.remove('active'); btn.innerHTML = '<i class="fa-regular fa-image"></i><span>Compare</span>';
    }
};

window.reprocess = async () => { if (!originalFile) return; cancelCrop(); currentZoom = 1; resetAllAdj(false); flipH = false; flipV = false; rotation = 0; undoStack = []; redoStack = []; updateUndoRedoButtons(); await processImage(originalFile); };

window.newImage = () => {
    cancelCrop();
    if (glowAnimId) cancelAnimationFrame(glowAnimId);
    workspace.classList.remove('active'); uploadZone.style.display = '';
    resultBlob = null; resultImg = null; originalFile = null; origImgSrc = null;
    currentZoom = 1; showingOriginal = false; flipH = false; flipV = false; rotation = 0;
    undoStack = []; redoStack = []; updateUndoRedoButtons();
    bgImageEl = null; document.getElementById('bgImageThumb').style.display = 'none';
    document.getElementById('bgImageClearBtn').style.display = 'none';
    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    document.getElementById('imageInfoGrid').style.display = 'none';
    document.getElementById('btnOriginal').classList.remove('active');
    document.getElementById('btnOriginal').innerHTML = '<i class="fa-regular fa-image"></i><span>Compare</span>';
    ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    fileInput.value = '';
    setStatus('idle', 'Ready to process');
    resetAllAdj(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.setPreviewBg = (cls, btn) => {
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');
    previewWrap.className = 'preview-canvas-wrap' + (cls ? ' ' + cls : '');
};
window.setSwatchBg = (color, el) => {
    document.querySelectorAll('.bg-swatch').forEach(s => s.classList.remove('active'));
    if (el) el.classList.add('active');
    customDownloadBg = color;
    if (color !== 'transparent') document.getElementById('customBgColor').value = /^#/.test(color) ? color : '#ffffff';
};
document.getElementById('customBgColor').addEventListener('input', e => {
    customDownloadBg = e.target.value;
    document.querySelectorAll('.bg-swatch').forEach(s => s.classList.remove('active'));
});

/* Custom background image upload */
const bgImageInput = document.getElementById('bgImageInput');
bgImageInput.addEventListener('change', () => {
    const f = bgImageInput.files[0];
    if (!f || !f.type.startsWith('image/')) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
        bgImageEl = img;
        const thumb = document.getElementById('bgImageThumb');
        thumb.src = url; thumb.style.display = 'block';
        document.getElementById('bgImageClearBtn').style.display = 'flex';
        customDownloadBg = 'image';
        document.querySelectorAll('.bg-swatch').forEach(s => s.classList.remove('active'));
        showToast('Background image set — use JPG download.', 2600, 'ok');
    };
    img.src = url;
});
window.clearBgImage = () => {
    bgImageEl = null;
    document.getElementById('bgImageThumb').style.display = 'none';
    document.getElementById('bgImageClearBtn').style.display = 'none';
    if (customDownloadBg === 'image') customDownloadBg = 'transparent';
    bgImageInput.value = '';
};

/* Auto-download toggle */
window.toggleAutoDownload = () => {
    autoDownloadEnabled = document.getElementById('autoDownloadSwitch').checked;
};

/* Crop (unchanged mechanics) */
let cropDrag = { active: false, handle: null, startX: 0, startY: 0, origBox: null };
let cropBoxRaw = { x: 0, y: 0, w: 0, h: 0 };
let drawingCrop = false, drawStart = null;

window.toggleCrop = () => {
    cropMode = !cropMode;
    const btn = document.getElementById('btnCrop');
    if (cropMode) {
        cropOverlay.classList.add('active'); cropSelection.style.display = 'none';
        cropToolbar.classList.remove('show'); btn.classList.add('active');
        btn.innerHTML = '<i class="fa-solid fa-crop-simple"></i><span>Exit Crop</span>';
    } else { cancelCrop(); }
};
window.cancelCrop = () => {
    cropMode = false; cropOverlay.classList.remove('active'); cropSelection.style.display = 'none';
    cropToolbar.classList.remove('show');
    const btn = document.getElementById('btnCrop');
    if (btn) { btn.classList.remove('active'); btn.innerHTML = '<i class="fa-solid fa-crop-simple"></i><span>Crop</span>'; }
    cropBoxRaw = { x: 0, y: 0, w: 0, h: 0 }; drawingCrop = false; drawStart = null;
};
window.setCropRatio = (ratio, el) => {
    cropRatio = ratio;
    document.querySelectorAll('.crop-ratio-btn').forEach(b => b.classList.remove('active'));
    if (el) el.classList.add('active');
    if (ratio !== 'free' && cropBoxRaw.w > 10) enforceCropRatio();
};
function enforceCropRatio() {
    if (cropRatio === 'free') return;
    const parts = cropRatio.split(':').map(Number); const r = parts[0] / parts[1];
    if (cropBoxRaw.h > 0) cropBoxRaw.w = cropBoxRaw.h * r;
    renderCropBox();
}
function renderCropBox() {
    let { x, y, w, h } = cropBoxRaw;
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    cropBoxRaw = { x, y, w, h };
    cropSelection.style.left = x + 'px'; cropSelection.style.top = y + 'px';
    cropSelection.style.width = w + 'px'; cropSelection.style.height = h + 'px';
    if (resultImg) {
        const sx = resultImg.naturalWidth / previewCanvas.width, sy = resultImg.naturalHeight / previewCanvas.height;
        cropDimsEl.textContent = Math.round(w * sx) + ' × ' + Math.round(h * sy);
    }
}
cropOverlay.addEventListener('mousedown', e => {
    if (!cropMode) return;
    const handle = e.target.closest('.crop-handle');
    if (handle) { e.stopPropagation(); cropDrag = { active: true, handle: handle.dataset.handle, startX: e.clientX, startY: e.clientY, origBox: { ...cropBoxRaw } }; return; }
    if (e.target === cropSelection || e.target.closest('#cropSelection') === cropSelection) { cropDrag = { active: true, handle: 'move', startX: e.clientX, startY: e.clientY, origBox: { ...cropBoxRaw } }; return; }
    const r = cropOverlay.getBoundingClientRect();
    drawStart = { x: e.clientX - r.left, y: e.clientY - r.top }; drawingCrop = true;
    cropBoxRaw = { x: drawStart.x, y: drawStart.y, w: 0, h: 0 }; cropSelection.style.display = 'block'; cropToolbar.classList.remove('show');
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
        if (cropRatio !== 'free') enforceCropRatio(); renderCropBox(); return;
    }
    if (drawingCrop && drawStart) {
        const r = cropOverlay.getBoundingClientRect();
        cropBoxRaw.w = e.clientX - r.left - drawStart.x; cropBoxRaw.h = e.clientY - r.top - drawStart.y;
        if (cropRatio !== 'free') enforceCropRatio(); renderCropBox();
    }
});
document.addEventListener('mouseup', () => {
    if (cropDrag.active) { cropDrag.active = false; cropDrag.handle = null; if (cropBoxRaw.w !== 0) cropToolbar.classList.add('show'); return; }
    if (drawingCrop) { drawingCrop = false; drawStart = null; if (Math.abs(cropBoxRaw.w) > 10 && Math.abs(cropBoxRaw.h) > 10) cropToolbar.classList.add('show'); }
});
cropOverlay.addEventListener('touchstart', e => {
    const t = e.touches[0], r = cropOverlay.getBoundingClientRect();
    drawStart = { x: t.clientX - r.left, y: t.clientY - r.top }; drawingCrop = true;
    cropBoxRaw = { x: drawStart.x, y: drawStart.y, w: 0, h: 0 }; cropSelection.style.display = 'block'; cropToolbar.classList.remove('show');
}, { passive: true });
cropOverlay.addEventListener('touchmove', e => {
    const t = e.touches[0], r = cropOverlay.getBoundingClientRect();
    cropBoxRaw.w = t.clientX - r.left - drawStart.x; cropBoxRaw.h = t.clientY - r.top - drawStart.y;
    if (cropRatio !== 'free') enforceCropRatio(); renderCropBox();
}, { passive: true });
cropOverlay.addEventListener('touchend', () => { drawingCrop = false; if (Math.abs(cropBoxRaw.w) > 10) cropToolbar.classList.add('show'); }, { passive: true });

window.applyCrop = () => {
    if (!resultImg || Math.abs(cropBoxRaw.w) < 4) { showToast('Draw a crop selection first.', 2600, 'err'); return; }
    const cRect = previewCanvas.getBoundingClientRect(), oRect = cropOverlay.getBoundingClientRect();
    const offX = cRect.left - oRect.left, offY = cRect.top - oRect.top;
    const sx = resultImg.naturalWidth / previewCanvas.width, sy = resultImg.naturalHeight / previewCanvas.height;
    let { x, y, w, h } = cropBoxRaw;
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    cropRect = { x: Math.max(0, (x - offX) * sx), y: Math.max(0, (y - offY) * sy), w: Math.min(resultImg.naturalWidth, w * sx), h: Math.min(resultImg.naturalHeight, h * sy) };
    cancelCrop(); downloadResult('png-crop');
    pushHistory();
};

function addToHistory(blob) {
    historyItems.unshift(blob); if (historyItems.length > 6) historyItems.pop(); renderHistory();
}
function renderHistory() {
    const strip = document.getElementById('historyStrip'); strip.innerHTML = '';
    historyItems.forEach((blob, i) => {
        const div = document.createElement('div'); div.className = 'history-thumb' + (i === 0 ? ' active' : '');
        const img = document.createElement('img'); img.src = URL.createObjectURL(blob);
        div.appendChild(img); div.title = 'Result ' + (historyItems.length - i);
        div.onclick = () => {
            document.querySelectorAll('.history-thumb').forEach(t => t.classList.remove('active')); div.classList.add('active');
            resultImg = new Image(); resultImg.onload = () => { invalidateEdgeCache(); drawResult(); startGlow(); }; resultImg.src = img.src; resultBlob = blob;
        };
        strip.appendChild(div);
    });
}

window.downloadResult = async (fmt) => {
    if (!resultImg) { showToast('Please process an image first.', 2600, 'err'); return; }
    const drawSrc = getEdgeRefinedCanvas() || resultImg;
    const natW = resultImg.naturalWidth, natH = resultImg.naturalHeight;
    const off = document.createElement('canvas'); const oc = off.getContext('2d');

    if (fmt === 'png-crop') {
        if (!cropRect.w) { showToast('Use the Crop tool to make a selection first.', 2600, 'err'); return; }
        off.width = Math.round(cropRect.w); off.height = Math.round(cropRect.h);
        oc.clearRect(0, 0, off.width, off.height);
        oc.drawImage(drawSrc, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, off.width, off.height);
        triggerDownload(off.toDataURL('image/png'), 'bg-removed-crop.png');
        showToast('Cropped PNG downloaded!', 2400, 'ok'); return;
    }

    if (fmt === 'png-glow') {
        off.width = natW; off.height = natH;
        const tmpGlow = document.createElement('canvas'); tmpGlow.width = natW; tmpGlow.height = natH;
        const tgCtx = tmpGlow.getContext('2d');
        tgCtx.fillStyle = '#0a0a0f'; tgCtx.fillRect(0, 0, natW, natH);
        const mask = buildGlowMask(natW, natH);
        if (mask && mask.points && mask.points.length) {
            const intensity = glowParams.intensity / 100, colors = glowParams.colors;
            tgCtx.save();
            tgCtx.globalCompositeOperation = 'lighter';
            tgCtx.shadowBlur = 20 + 14 * intensity;
            tgCtx.shadowColor = hexToRgba(colors[0], Math.min(1, 0.6 * intensity + 0.25));
            tgCtx.strokeStyle = hexToRgba(colors[0], Math.min(1, 0.6 * intensity + 0.4));
            tgCtx.lineWidth = Math.max(2, natW * 0.003);
            tgCtx.beginPath();
            const step = mask.points.length > 1400 ? Math.ceil(mask.points.length / 1400) : 1;
            for (let i = 0; i < mask.points.length; i += step) {
                const p = mask.points[i];
                const px = p.x * natW, py = p.y * natH;
                tgCtx.moveTo(px + 0.6, py); tgCtx.lineTo(px, py);
            }
            tgCtx.stroke();
            tgCtx.restore();
        }
        oc.drawImage(tmpGlow, 0, 0, natW, natH);
        oc.filter = buildFilterString(); oc.globalAlpha = adjState.opacity / 100;
        oc.save(); oc.translate(natW / 2, natH / 2);
        if (rotation) oc.rotate(rotation * Math.PI / 180);
        if (flipH) oc.scale(-1, 1); if (flipV) oc.scale(1, -1);
        oc.drawImage(drawSrc, -natW / 2, -natH / 2, natW, natH); oc.restore();
        triggerDownload(off.toDataURL('image/png'), `bg-glow-${Date.now()}.png`);
        showToast('Glow composite downloaded!', 2400, 'ok'); return;
    }

    off.width = natW; off.height = natH;
    if (fmt !== 'png' && fmt !== 'webp') {
        if (customDownloadBg === 'image' && bgImageEl) {
            const s = Math.max(natW / bgImageEl.naturalWidth, natH / bgImageEl.naturalHeight);
            const dw = bgImageEl.naturalWidth * s, dh = bgImageEl.naturalHeight * s;
            oc.drawImage(bgImageEl, (natW - dw) / 2, (natH - dh) / 2, dw, dh);
        } else {
            oc.fillStyle = customDownloadBg === 'transparent' || customDownloadBg === 'image' ? '#ffffff' : customDownloadBg;
            oc.fillRect(0, 0, natW, natH);
        }
    }
    oc.filter = buildFilterString(); oc.globalAlpha = adjState.opacity / 100;
    oc.save(); oc.translate(natW / 2, natH / 2);
    if (rotation) oc.rotate(rotation * Math.PI / 180);
    if (flipH) oc.scale(-1, 1); if (flipV) oc.scale(1, -1);
    oc.drawImage(drawSrc, -natW / 2, -natH / 2, natW, natH); oc.restore();

    if (fmt === 'png') { triggerDownload(off.toDataURL('image/png'), `bg-removed-${Date.now()}.png`); }
    else if (fmt === 'jpg') { triggerDownload(off.toDataURL('image/jpeg', .95), `bg-removed-${Date.now()}.jpg`); }
    else if (fmt === 'webp') {
        const data = off.toDataURL('image/webp', .95);
        triggerDownload(data.startsWith('data:image/webp') ? data : off.toDataURL('image/png'), `bg-removed-${Date.now()}.${data.startsWith('data:image/webp') ? 'webp' : 'png'}`);
    }
    showToast('Download started!', 2200, 'ok');
};

function triggerDownload(dataUrl, filename) {
    const a = document.createElement('a'); a.href = dataUrl; a.download = filename; a.click();
}

/* Keyboard shortcuts */
document.addEventListener('keydown', e => {
    if (!resultImg) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y')) { e.preventDefault(); doRedo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); downloadResult('png'); }
    else if (e.key.toLowerCase() === 'c' && !cropMode) { toggleOriginal(); }
    else if (e.key === '+' || e.key === '=') { zoomIn(); }
    else if (e.key === '-') { zoomOut(); }
});

window.addEventListener('resize', () => { if (resultImg) drawResult(); });
