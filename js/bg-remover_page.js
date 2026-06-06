        window.addEventListener('scroll', () => {
            const d = document.documentElement.scrollHeight - innerHeight;
            document.getElementById('readProgress').style.width = (d > 0 ? scrollY / d * 100 : 0) + '%';
        }, { passive: true });

        const rObs = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); }
        }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
        document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));

        function showToast(msg, dur = 2800) {
            const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
            setTimeout(() => t.classList.remove('show'), dur);
        }
        function setStatus(type, text) {
            document.getElementById('statusDot').className = 'status-dot ' + type;
            document.getElementById('statusText').textContent = text;
        }
        function setProcSub(t) { document.getElementById('procSubText').textContent = t; }
        function setProcBar(p) { document.getElementById('procBar').style.width = Math.min(100, p) + '%'; }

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
        let glowEnabled = true, glowAnimId = null, glowPhase = 0;
        let glowParams = { intensity: 60, speed: 1, colors: ['rgba(168,85,247,', 'rgba(99,102,241,', 'rgba(196,181,253,'] };
        let flipH = false, flipV = false, rotation = 0;
        let customDownloadBg = 'transparent';
        let historyItems = [];
        let adjState = { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, opacity: 100 };
        const uploadZone = document.getElementById('uploadZone');
        const workspace = document.getElementById('workspace');
        const fileInput = document.getElementById('fileInput');
        const previewCanvas = document.getElementById('previewCanvas');
        const ctx = previewCanvas.getContext('2d');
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
            if (!file || !file.type.startsWith('image/')) { showToast('Please select a valid image file.'); return; }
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
            processImage(file);
        }

        async function processImage(file) {
            resultBlob = null; resultImg = null;
            processingOverlay.classList.add('show');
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
                    showToast('✓ Background removed!');
                    addToHistory(blob);
                    startGlow();
                };
                resultImg.src = URL.createObjectURL(blob);
            } catch (err) {
                processingOverlay.classList.remove('show');
                setStatus('error', 'Error: ' + err.message);
                showToast('Processing failed. Try a different image.');
                console.error(err);
            }
        }

        function drawResult() {
            if (!resultImg) return;
            const maxW = (previewWrap.clientWidth || 700);
            const maxH = 500;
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
            ctx.drawImage(resultImg, 0, 0, cw, ch);
            resizeGlowCanvas(cw, ch);
        }

        function buildFilterString() {
            return `brightness(${adjState.brightness}%) contrast(${adjState.contrast}%) saturate(${adjState.saturation}%) hue-rotate(${adjState.hue}deg) blur(${adjState.blur}px)`;
        }

        function resizeGlowCanvas(cw, ch) {
            const wr = previewWrap.getBoundingClientRect();
            glowCanvas.width = wr.width || 700;
            glowCanvas.height = wr.height || 420;
        }

        function startGlow() {
            if (glowAnimId) cancelAnimationFrame(glowAnimId);
            if (!glowEnabled) return;
            animateGlow();
        }

        function animateGlow() {
            if (!glowEnabled || !resultImg) return;
            glowPhase += 0.012 * glowParams.speed;
            drawGlow();
            glowAnimId = requestAnimationFrame(animateGlow);
        }

        function drawGlow() {
            const W = glowCanvas.width, H = glowCanvas.height;
            if (!W || !H) return;
            glowCtx.clearRect(0, 0, W, H);

            const intensity = glowParams.intensity / 100;
            const c = glowParams.colors;

            const orbs = [
                { x: 0.25 + 0.2 * Math.sin(glowPhase * 0.7), y: 0.3 + 0.2 * Math.cos(glowPhase * 0.9), r: W * 0.45, alpha: 0.55 * intensity, ci: 0 },
                { x: 0.7 + 0.2 * Math.cos(glowPhase * 0.55 + 1.4), y: 0.55 + 0.18 * Math.sin(glowPhase * 0.8 + 0.5), r: W * 0.4, alpha: 0.45 * intensity, ci: 1 },
                { x: 0.5 + 0.15 * Math.sin(glowPhase * 1.1 + 2.1), y: 0.8 + 0.12 * Math.cos(glowPhase * 0.65 + 1), r: W * 0.35, alpha: 0.4 * intensity, ci: 2 },
                { x: 0.15 + 0.18 * Math.cos(glowPhase * 0.85 + 3), y: 0.65 + 0.16 * Math.sin(glowPhase * 0.75 + 2), r: W * 0.3, alpha: 0.38 * intensity, ci: 0 },
            ];

            orbs.forEach(orb => {
                const cx = orb.x * W, cy = orb.y * H;
                const grad = glowCtx.createRadialGradient(cx, cy, 0, cx, cy, orb.r);
                grad.addColorStop(0, c[orb.ci] + (orb.alpha).toFixed(2) + ')');
                grad.addColorStop(0.5, c[orb.ci] + (orb.alpha * 0.4).toFixed(2) + ')');
                grad.addColorStop(1, c[orb.ci] + '0)');
                glowCtx.fillStyle = grad;
                glowCtx.fillRect(0, 0, W, H);
            });
        }

        window.toggleGlow = () => {
            glowEnabled = document.getElementById('glowSwitch').checked;
            document.getElementById('glowToggleBtn').classList.toggle('on', glowEnabled);
            if (glowEnabled) startGlow();
            else { if (glowAnimId) cancelAnimationFrame(glowAnimId); glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height); }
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
            };
            glowParams.colors = schemes[scheme] || schemes.purple;
        };

        window.applyAdjustments = () => {
            adjState.brightness = parseInt(document.getElementById('adjBrightness').value);
            adjState.contrast = parseInt(document.getElementById('adjContrast').value);
            adjState.saturation = parseInt(document.getElementById('adjSaturation').value);
            adjState.hue = parseInt(document.getElementById('adjHue').value);
            adjState.blur = parseInt(document.getElementById('adjBlur').value);
            adjState.opacity = parseInt(document.getElementById('adjOpacity').value);
            document.getElementById('adjBrVal').textContent = adjState.brightness + '%';
            document.getElementById('adjConVal').textContent = adjState.contrast + '%';
            document.getElementById('adjSatVal').textContent = adjState.saturation + '%';
            document.getElementById('adjHueVal').textContent = adjState.hue + '°';
            document.getElementById('adjBlurVal').textContent = adjState.blur + 'px';
            document.getElementById('adjOpacVal').textContent = adjState.opacity + '%';
            if (resultImg) { previewCanvas.style.filter = buildFilterString(); previewCanvas.style.opacity = adjState.opacity / 100; }
        };
        window.resetAdj = (type) => {
            const defaults = { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, opacity: 100 };
            const map = { brightness: 'adjBrightness', contrast: 'adjContrast', saturation: 'adjSaturation', hue: 'adjHue', blur: 'adjBlur', opacity: 'adjOpacity' };
            document.getElementById(map[type]).value = defaults[type];
            applyAdjustments();
        };
        window.resetAllAdj = (redraw = true) => {
            ['adjBrightness', 'adjContrast', 'adjSaturation', 'adjHue', 'adjBlur', 'adjOpacity'].forEach(id => {
                const el = document.getElementById(id); el.value = el.defaultValue;
            });
            if (redraw) applyAdjustments();
        };

        window.flipImage = (axis) => { if (!resultImg) return; if (axis === 'h') flipH = !flipH; else flipV = !flipV; drawResult(); };
        window.rotateImage = (deg) => { if (!resultImg) return; rotation = (rotation + deg + 360) % 360; drawResult(); };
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

        window.reprocess = async () => { if (!originalFile) return; cancelCrop(); currentZoom = 1; resetAllAdj(false); flipH = false; flipV = false; rotation = 0; await processImage(originalFile); };

        window.newImage = () => {
            cancelCrop();
            if (glowAnimId) cancelAnimationFrame(glowAnimId);
            workspace.classList.remove('active'); uploadZone.style.display = '';
            resultBlob = null; resultImg = null; originalFile = null; origImgSrc = null;
            currentZoom = 1; showingOriginal = false; flipH = false; flipV = false; rotation = 0;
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
        document.addEventListener('mouseup', e => {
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
            if (!resultImg || Math.abs(cropBoxRaw.w) < 4) { showToast('Draw a crop selection first.'); return; }
            const cRect = previewCanvas.getBoundingClientRect(), oRect = cropOverlay.getBoundingClientRect();
            const offX = cRect.left - oRect.left, offY = cRect.top - oRect.top;
            const sx = resultImg.naturalWidth / previewCanvas.width, sy = resultImg.naturalHeight / previewCanvas.height;
            let { x, y, w, h } = cropBoxRaw;
            if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
            cropRect = { x: Math.max(0, (x - offX) * sx), y: Math.max(0, (y - offY) * sy), w: Math.min(resultImg.naturalWidth, w * sx), h: Math.min(resultImg.naturalHeight, h * sy) };
            cancelCrop(); downloadResult('png-crop');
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
                    resultImg = new Image(); resultImg.onload = () => { drawResult(); startGlow(); }; resultImg.src = img.src; resultBlob = blob;
                };
                strip.appendChild(div);
            });
        }

        window.downloadResult = async (fmt) => {
            if (!resultImg) { showToast('Please process an image first.'); return; }
            const natW = resultImg.naturalWidth, natH = resultImg.naturalHeight;
            const off = document.createElement('canvas'); const oc = off.getContext('2d');

            if (fmt === 'png-crop') {
                if (!cropRect.w) { showToast('Use the Crop tool to make a selection first.'); return; }
                off.width = Math.round(cropRect.w); off.height = Math.round(cropRect.h);
                oc.clearRect(0, 0, off.width, off.height);
                oc.drawImage(resultImg, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, off.width, off.height);
                triggerDownload(off.toDataURL('image/png'), 'bg-removed-crop.png');
                showToast('Cropped PNG downloaded!'); return;
            }

            if (fmt === 'png-glow') {
                off.width = natW; off.height = natH;
                // Render glow at full resolution
                const tmpGlow = document.createElement('canvas'); tmpGlow.width = natW; tmpGlow.height = natH;
                const tgCtx = tmpGlow.getContext('2d');
                // Dark base
                tgCtx.fillStyle = '#0a0a1a'; tgCtx.fillRect(0, 0, natW, natH);
                // Glow orbs
                const W = natW, H = natH, intensity = glowParams.intensity / 100, c = glowParams.colors;
                const orbs = [
                    { x: 0.25 + 0.2 * Math.sin(glowPhase * 0.7), y: 0.3 + 0.2 * Math.cos(glowPhase * 0.9), r: W * 0.45, alpha: 0.7 * intensity, ci: 0 },
                    { x: 0.7 + 0.2 * Math.cos(glowPhase * 0.55 + 1.4), y: 0.55 + 0.18 * Math.sin(glowPhase * 0.8 + 0.5), r: W * 0.4, alpha: 0.6 * intensity, ci: 1 },
                    { x: 0.5 + 0.15 * Math.sin(glowPhase * 1.1 + 2.1), y: 0.8 + 0.12 * Math.cos(glowPhase * 0.65 + 1), r: W * 0.35, alpha: 0.5 * intensity, ci: 2 },
                ];
                orbs.forEach(orb => {
                    const cx = orb.x * W, cy = orb.y * H;
                    const grad = tgCtx.createRadialGradient(cx, cy, 0, cx, cy, orb.r);
                    grad.addColorStop(0, c[orb.ci] + orb.alpha.toFixed(2) + ')');
                    grad.addColorStop(0.5, c[orb.ci] + (orb.alpha * 0.4).toFixed(2) + ')');
                    grad.addColorStop(1, c[orb.ci] + '0)');
                    tgCtx.fillStyle = grad; tgCtx.fillRect(0, 0, W, H);
                });
                oc.drawImage(tmpGlow, 0, 0, natW, natH);
                oc.filter = buildFilterString(); oc.globalAlpha = adjState.opacity / 100;
                oc.save(); oc.translate(natW / 2, natH / 2);
                if (rotation) oc.rotate(rotation * Math.PI / 180);
                if (flipH) oc.scale(-1, 1); if (flipV) oc.scale(1, -1);
                oc.drawImage(resultImg, -natW / 2, -natH / 2, natW, natH); oc.restore();
                triggerDownload(off.toDataURL('image/png'), `bg-glow-${Date.now()}.png`);
                showToast('Glow composite downloaded!'); return;
            }

            off.width = natW; off.height = natH;
            if (fmt !== 'png' && fmt !== 'webp') {
                oc.fillStyle = customDownloadBg === 'transparent' ? '#ffffff' : customDownloadBg;
                oc.fillRect(0, 0, natW, natH);
            }
            oc.filter = buildFilterString(); oc.globalAlpha = adjState.opacity / 100;
            oc.save(); oc.translate(natW / 2, natH / 2);
            if (rotation) oc.rotate(rotation * Math.PI / 180);
            if (flipH) oc.scale(-1, 1); if (flipV) oc.scale(1, -1);
            oc.drawImage(resultImg, -natW / 2, -natH / 2, natW, natH); oc.restore();

            if (fmt === 'png') { triggerDownload(off.toDataURL('image/png'), `bg-removed-${Date.now()}.png`); }
            else if (fmt === 'jpg') { triggerDownload(off.toDataURL('image/jpeg', .95), `bg-removed-${Date.now()}.jpg`); }
            else if (fmt === 'webp') {
                const data = off.toDataURL('image/webp', .95);
                triggerDownload(data.startsWith('data:image/webp') ? data : off.toDataURL('image/png'), `bg-removed-${Date.now()}.${data.startsWith('data:image/webp') ? 'webp' : 'png'}`);
            }
            showToast('Download started!');
        };

        function triggerDownload(dataUrl, filename) {
            const a = document.createElement('a'); a.href = dataUrl; a.download = filename; a.click();
        }

        window.addEventListener('resize', () => { if (resultImg) drawResult(); });
