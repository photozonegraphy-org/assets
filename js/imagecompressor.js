 'use strict';


        function $(id) { return document.getElementById(id); }

        window.addEventListener('scroll', () => {
            const d = document.documentElement.scrollHeight - innerHeight;
            $('readProgress').style.width = (d > 0 ? scrollY / d * 100 : 0) + '%';
        }, { passive: true });

        const ro = new IntersectionObserver(e => e.forEach(x => {
            if (x.isIntersecting) { x.target.classList.add('in'); ro.unobserve(x.target); }
        }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
        document.querySelectorAll('[data-r]').forEach(el => ro.observe(el));

        /* ── Toast ── */
        let toastTm;
        function toast(msg, type = 'ok') {
            const t = $('toast'), ic = $('toastIcon'), m = $('toastMsg');
            ic.className = type === 'ok' ? 'fa-solid fa-circle-check' : type === 'warn' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-circle-xmark';
            m.textContent = msg; t.className = 'toast ' + type + ' show';
            clearTimeout(toastTm); toastTm = setTimeout(() => t.classList.remove('show'), 3400);
        }

        function fmtBytes(b) {
            if (b < 1024) return b + ' B';
            if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
            return (b / 1048576).toFixed(2) + ' MB';
        }

        /* ── State ── */
        let baseCanvas = null, workCanvas = null, compCanvas = null;
        let compressedBlob = null, compressedDataUrl = null;
        let outputFmt = 'jpeg', lockAR = false, arRatio = null;
        let origFile = null, origImg = null;
        let sliderPos = 50, zoomK = 1, panX = 0, panY = 0;
        let sliderBeforeCanvas = null, sliderAfterCanvas = null, sliderRendered = false;
        let sliderRafId = null, isPanning = false, panSX = 0, panSY = 0, lqTimer = null;
        let activeFilterId = 'none';
        let adjBr = 0, adjCo = 0, adjSa = 0, adjHu = 0, adjSh = 0;
        let filterRafId = null, filtersComparing = false;
        let filterSrcData = null, filterSrcId = 0, compCanvasId = 0;
        let txComparing = false, txBeforeCanvas = null;
        let batchItems = [], activeItemIdx = -1;
        let fnMode = 'default';
        let lastCompressParams = null;   // {w,h,fmt,q} of the currently-valid preview
        let sliderEventsBound = false;   // ensure slider drag/zoom listeners attach only once
        let cropEventsBound = false;     // ensure crop drag listeners attach only once
        let lqSeq = 0;                   // sequence guard against out-of-order live-quality decodes
        let resizeTm = null;             // debounce handle for window resize

        /* ── Preview invalidation ──
           Whenever a setting that affects the COMPRESSED output (format, target
           size, quality) or the source image itself (crop/transform) changes
           after a compression already happened, the old compressedDataUrl /
           compCanvas no longer match the current settings. Rather than leaving
           a stale preview on screen (which could be downloaded with a wrong
           extension/size), hide it and ask the user to re-compress. */
        function invalidatePreview(msg) {
            if (!compressedDataUrl && !compCanvas) { return; }
            compressedBlob = null; compressedDataUrl = null; compCanvas = null; sliderRendered = false;
            $('previewOuter').classList.remove('visible');
            $('sizeWarn').classList.remove('show');
            if (activeItemIdx >= 0 && batchItems[activeItemIdx]) {
                batchItems[activeItemIdx].compressedBlob = null;
                batchItems[activeItemIdx].compressedDataUrl = null;
                batchItems[activeItemIdx].saving = null;
                renderBatchGrid();
            }
            buildFilterThumbs(); schedFilterDraw();
            if (msg) toast(msg, 'warn');
        }

        /* Draw `src` into a dw×dh box, scaled to fit (preserving aspect ratio),
           letterboxing with `bg` if the aspect ratios differ. Used so the
           before/after slider never stretches/distorts either image even when
           a custom (non-locked) resize changes the output's aspect ratio. */
        function drawContain(ctx, src, dw, dh, bg) {
            const scale = Math.min(dw / src.width, dh / src.height);
            const sw = src.width * scale, sh = src.height * scale;
            const ox = (dw - sw) / 2, oy = (dh - sh) / 2;
            if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, dw, dh); }
            ctx.drawImage(src, ox, oy, sw, sh);
        }

        /* ── Drop Zone Setup ── */
        const dropZone = $('dropZone');
        const fileInput = $('fileInputHidden');

        dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', e => {
            e.preventDefault(); dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) loadFiles(e.dataTransfer.files);
        });
        dropZone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', e => { if (e.target.files.length) loadFiles(e.target.files); e.target.value = ''; });

        function addMoreFiles() { fileInput.click(); }

        /* ── Load Files ── */
        async function loadFiles(files) {
            const imgs = [...files].filter(f => f.type.startsWith('image/'));
            if (!imgs.length) { toast('No valid images selected.', 'err'); return; }
            if (imgs.length === 1 && batchItems.length === 0) {
                await loadSingleImage(imgs[0]);
            } else {
                for (const f of imgs) await addToBatch(f);
                renderBatchGrid();
                $('batchSection').classList.add('visible');
                dropZone.classList.add('has-file');
                $('dzTitle').textContent = batchItems.length + ' image' + (batchItems.length > 1 ? 's' : '') + ' loaded';
                if (batchItems.length === 1) setActiveItem(0);
            }
        }

        function loadSingleImage(file) {
            return new Promise(res => {
                const reader = new FileReader();
                reader.onload = e => {
                    const img = new Image();
                    img.onload = () => {
                        origFile = file; origImg = img;
                        baseCanvas = imgToCanvas(img);
                        workCanvas = cloneCanvas(baseCanvas);
                        arRatio = workCanvas.width / workCanvas.height;
                        $('resW').value = workCanvas.width; $('resH').value = workCanvas.height;
                        $('toolCard').classList.add('visible');
                        dropZone.classList.add('has-file');
                        $('dzTitle').textContent = file.name + ' — ' + fmtBytes(file.size);
                        populateMeta(file, img); readExif(file);
                        initCrop(); resetFilterState(); resetTxPreview(); updateFnPreview();
                        $('previewOuter').classList.remove('visible');
                        compressedBlob = null; compressedDataUrl = null; compCanvas = null;
                        sliderRendered = false; compCanvasId = 0; filterSrcId = 0; filterSrcData = null;
                        $('sizeWarn').classList.remove('show');
                        $('toolCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
                        res();
                    };
                    img.onerror = () => { toast('Failed to load image.', 'err'); res(); };
                    img.src = e.target.result;
                };
                reader.onerror = () => { toast('Failed to read file.', 'err'); res(); };
                reader.readAsDataURL(file);
            });
        }

        function imgToCanvas(img) {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = img.naturalHeight;
            c.getContext('2d').drawImage(img, 0, 0); return c;
        }
        function cloneCanvas(src) {
            const c = document.createElement('canvas');
            c.width = src.width; c.height = src.height;
            c.getContext('2d').drawImage(src, 0, 0); return c;
        }

        /* ══ BATCH ══ */
        function addToBatch(file) {
            return new Promise(res => {
                const reader = new FileReader();
                reader.onload = e => {
                    const img = new Image();
                    img.onload = () => {
                        batchItems.push({ file, origImg: img, workCanvas: imgToCanvas(img), compressedBlob: null, compressedDataUrl: null, saving: null });
                        res();
                    };
                    img.onerror = () => res();
                    img.src = e.target.result;
                };
                reader.onerror = () => res();
                reader.readAsDataURL(file);
            });
        }

        function renderBatchGrid() {
            const grid = $('batchGrid'); grid.innerHTML = '';
            batchItems.forEach((item, i) => {
                const div = document.createElement('div');
                div.className = 'batch-thumb' + (i === activeItemIdx ? ' selected' : '');
                div.dataset.idx = i;
                const url = URL.createObjectURL(item.file);
                div.innerHTML = `<img src="${url}" alt="${item.file.name}" onload="URL.revokeObjectURL(this.src)"/>
<div class="batch-thumb-overlay"><div class="batch-thumb-name">${item.file.name}</div>
<div class="batch-thumb-size">${fmtBytes(item.file.size)}${item.compressedBlob ? ' → ' + fmtBytes(item.compressedBlob.size) : ''}</div></div>
${item.saving !== null ? `<div class="batch-thumb-saving">${item.saving}% saved</div>` : ''}
<div class="batch-thumb-status"><i class="fa-solid fa-spinner fa-spin"></i></div>
<button class="batch-thumb-del" onclick="removeBatchItem(${i},event)"><i class="fa-solid fa-xmark"></i></button>`;
                div.addEventListener('click', () => setActiveItem(i));
                grid.appendChild(div);
            });
            $('batchTitle').textContent = batchItems.length + ' image' + (batchItems.length !== 1 ? 's' : '') + ' loaded';
        }

        function removeBatchItem(i, e) {
            e.stopPropagation(); batchItems.splice(i, 1);
            if (activeItemIdx === i) { activeItemIdx = -1; $('toolCard').classList.remove('visible'); $('previewOuter').classList.remove('visible'); }
            else if (activeItemIdx > i) activeItemIdx--;
            renderBatchGrid(); if (batchItems.length === 0) clearAll();
        }

        function setActiveItem(i) {
            activeItemIdx = i; const item = batchItems[i];
            origFile = item.file; origImg = item.origImg;
            baseCanvas = imgToCanvas(item.origImg); workCanvas = cloneCanvas(item.workCanvas);
            arRatio = workCanvas.width / workCanvas.height;
            compressedBlob = item.compressedBlob || null; compressedDataUrl = item.compressedDataUrl || null;
            $('resW').value = workCanvas.width; $('resH').value = workCanvas.height;
            $('toolCard').classList.add('visible');
            populateMeta(origFile, origImg); readExif(origFile);
            initCrop(); resetFilterState(); resetTxPreview(); updateFnPreview();
            if (compressedDataUrl) {
                lastCompressParams = { w: workCanvas.width, h: workCanvas.height, fmt: outputFmt, q: parseInt($('qualitySlider').value) };
                decodeCompressedCanvas(compressedDataUrl, () => {
                    renderSlider(); $('previewOuter').classList.add('visible');
                    updateStats(item.file.size, item.compressedBlob.size, compCanvas);
                    const isLarger = item.compressedBlob.size > item.file.size;
                    $('sizeWarn').classList.toggle('show', isLarger);
                    $('statSaveChip').className = isLarger ? 'stat-chip warn' : 'stat-chip green';
                    if (isLarger) $('sizeWarnMsg').textContent = outputFmt === 'png' ? 'PNG is lossless — output is larger. Try WebP.' : 'Output is larger. Try lower quality or WebP.';
                });
            } else {
                compCanvas = null; lastCompressParams = null;
                $('previewOuter').classList.remove('visible');
                $('sizeWarn').classList.remove('show');
            }
            renderBatchGrid();
            $('toolCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        async function batchCompressAll() {
            if (!batchItems.length) { toast('No images loaded.', 'err'); return; }
            const btn = $('batchCompressAllBtn'); btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Compressing…';
            const quality = parseInt($('qualitySlider').value) / 100;
            for (let i = 0; i < batchItems.length; i++) {
                const item = batchItems[i];
                const thumb = document.querySelector(`.batch-thumb[data-idx="${i}"]`);
                if (thumb) thumb.classList.add('processing'); await sleep(10);
                const rw = parseInt($('resW').value) || item.workCanvas.width;
                const rh = parseInt($('resH').value) || item.workCanvas.height;
                const result = compressCanvas(item.workCanvas, rw, rh, outputFmt, quality);
                item.compressedBlob = result.blob; item.compressedDataUrl = result.dataUrl;
                item.saving = result.savePct(item.file.size);
                if (i === activeItemIdx) {
                    compressedBlob = result.blob; compressedDataUrl = result.dataUrl;
                    lastCompressParams = { w: rw, h: rh, fmt: outputFmt, q: parseInt($('qualitySlider').value) };
                }
                if (thumb) thumb.classList.remove('processing'); renderBatchGrid(); await sleep(10);
            }
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Compress All';
            $('batchZipBtn').style.display = 'flex';
            toast('All ' + batchItems.length + ' images compressed!', 'ok');
            if (activeItemIdx >= 0 && batchItems[activeItemIdx].compressedDataUrl) {
                decodeCompressedCanvas(batchItems[activeItemIdx].compressedDataUrl, () => {
                    renderSlider(); $('previewOuter').classList.add('visible');
                    updateStats(batchItems[activeItemIdx].file.size, batchItems[activeItemIdx].compressedBlob.size, batchItems[activeItemIdx].workCanvas);
                });
            }
        }

        function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

        async function downloadZip() {
            if (typeof JSZip === 'undefined') { toast('JSZip not loaded. Please refresh.', 'err'); return; }
            const ready = batchItems.filter(x => x.compressedBlob);
            if (!ready.length) { toast('Compress first.', 'err'); return; }
            const btn = $('batchZipBtn'); btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Zipping…';
            try {
                const zip = new JSZip(); const ext = outputFmt === 'jpeg' ? 'jpg' : outputFmt;
                ready.forEach((item, i) => {
                    const base = item.file.name.replace(/\.[^.]+$/, '') || ('image' + i);
                    zip.file(buildFilename(base, ext), item.compressedBlob);
                });
                const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 1 } });
                const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'compressed_images.zip'; a.click(); URL.revokeObjectURL(url);
                toast('ZIP downloaded!', 'ok');
            } catch (err) { toast('ZIP error: ' + err.message, 'err'); }
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-zipper"></i> Download ZIP';
        }

        function clearAll() {
            batchItems = []; activeItemIdx = -1;
            origFile = null; origImg = null; baseCanvas = null; workCanvas = null; compCanvas = null;
            compressedBlob = null; compressedDataUrl = null; sliderBeforeCanvas = null; sliderAfterCanvas = null; sliderRendered = false;
            filterSrcData = null; filterSrcId = 0; compCanvasId = 0;
            $('batchSection').classList.remove('visible'); $('toolCard').classList.remove('visible');
            $('previewOuter').classList.remove('visible'); dropZone.classList.remove('has-file');
            $('dzTitle').textContent = 'Drop images here — single or multiple';
            $('batchGrid').innerHTML = ''; $('batchZipBtn').style.display = 'none'; $('sizeWarn').classList.remove('show');
        }

        /* ── Tabs ── */
        function switchTab(name, btn) {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            btn.classList.add('active'); document.getElementById('tab-' + name).classList.add('active');
            if (name === 'crop') initCrop();
            if (name === 'filters') { buildFilterThumbs(); schedFilterDraw(); }
            if (name === 'transform') drawTxPreview();
        }

        /* ── Quality UI ── */
        const QD = [[1, 20, 'Very low — strong artefacts'], [21, 40, 'Low — visible compression'], [41, 60, 'Medium — some detail loss'], [61, 75, 'Good — slight quality loss'], [76, 88, 'Great for web'], [89, 95, 'High — near lossless'], [96, 100, 'Maximum quality']];
        function updateQualityUI(v) {
            v = +v; $('qualitySlider').style.setProperty('--pct', v + '%'); $('qualityVal').textContent = v + '%';
            const d = QD.find(([lo, hi]) => v >= lo && v <= hi); $('qualityDesc').textContent = '— ' + (d ? d[2] : '');
        }
        $('qualitySlider').addEventListener('input', function () {
            updateQualityUI(this.value);
            if (compressedDataUrl && lastCompressParams && +this.value !== lastCompressParams.q) {
                invalidatePreview('Quality changed — click Compress to update, or use the Live Quality slider in the preview for instant updates.');
            }
        });

        function setFormat(fmt, btn) {
            if (compressedDataUrl && fmt !== outputFmt) invalidatePreview('Format changed — click Compress to update the preview & download.');
            outputFmt = fmt; document.querySelectorAll('.fmt-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
            $('pngWarn').classList.toggle('show', fmt === 'png'); updateFnPreview();
        }
        function switchToWebP() { setFormat('webp', document.querySelector('.fmt-btn[data-fmt="webp"]')); }

        function setFnMode(mode, btn) {
            fnMode = mode; document.querySelectorAll('.fn-opt-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
            $('customNameRow').style.display = mode === 'custom' ? 'block' : 'none'; updateFnPreview();
        }
        function updateFnPreview() {
            const el = $('fnPreview'); if (!origFile) { el.textContent = '— load an image to preview'; return; }
            const ext = outputFmt === 'jpeg' ? 'jpg' : outputFmt;
            const base = origFile.name.replace(/\.[^.]+$/, '') || 'image';
            el.innerHTML = '<strong>' + buildFilename(base, ext) + '</strong>';
        }
        function buildFilename(base, ext) {
            if (fnMode === 'custom') { const c = $('customNameInput').value.trim(); return (c || base) + '.' + ext; }
            if (fnMode === 'clean') return base + '_compressed.' + ext;
            return base + '_photozonegraphy_compressed.' + ext;
        }

        /* ── Compress ── */
        function compressCanvas(srcCanvas, outW, outH, fmt, quality) {
            const c = document.createElement('canvas'); c.width = outW; c.height = outH;
            const ctx = c.getContext('2d');
            if (fmt === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, outW, outH); }
            ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(srcCanvas, 0, 0, outW, outH);
            const mime = 'image/' + fmt; const dataUrl = c.toDataURL(mime, quality);
            const arr = dataUrl.split(','), bin = atob(arr[1]); const ia = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) ia[i] = bin.charCodeAt(i);
            const blob = new Blob([ia], { type: mime });
            return { blob, dataUrl, canvas: c, savePct: (os) => ((os - blob.size) / os * 100).toFixed(1) };
        }

        /* ══════════════════════════════════════════
           FIX #2: decodeCompressedCanvas now correctly calls cb after image loads
        ══════════════════════════════════════════ */
        function decodeCompressedCanvas(dataUrl, cb) {
            const img = new Image();
            img.onload = () => {
                compCanvas = imgToCanvas(img);
                compCanvasId++;
                filterSrcData = null;
                if (typeof cb === 'function') cb();   // <-- was missing
            };
            img.onerror = () => { if (typeof cb === 'function') cb(); };
            img.src = dataUrl;
        }

        function startProgress() {
            const w = $('progressWrap'), f = $('progressFill'); w.style.display = 'block'; f.style.width = '0%';
            let p = 0; const iv = setInterval(() => { p = Math.min(p + Math.random() * 22, 88); f.style.width = p + '%'; }, 55);
            return () => { clearInterval(iv); f.style.width = '100%'; setTimeout(() => { w.style.display = 'none'; f.style.width = '0%'; }, 300); };
        }

        function runCompress() {
            if (!workCanvas) { toast('Upload an image first.', 'err'); return; }
            const btn = $('compressBtn'); btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Compressing…';
            const done = startProgress();
            const quality = parseInt($('qualitySlider').value) / 100;
            const outW = parseInt($('resW').value) || workCanvas.width;
            const outH = parseInt($('resH').value) || workCanvas.height;
            setTimeout(() => {
                try {
                    const result = compressCanvas(workCanvas, outW, outH, outputFmt, quality);
                    compressedBlob = result.blob; compressedDataUrl = result.dataUrl;
                    lastCompressParams = { w: outW, h: outH, fmt: outputFmt, q: parseInt($('qualitySlider').value) };
                    if (activeItemIdx >= 0) {
                        batchItems[activeItemIdx].compressedBlob = compressedBlob;
                        batchItems[activeItemIdx].compressedDataUrl = compressedDataUrl;
                        batchItems[activeItemIdx].saving = result.savePct(origFile.size);
                        renderBatchGrid();
                        if (batchItems.filter(x => x.compressedBlob).length === batchItems.length) $('batchZipBtn').style.display = 'flex';
                    }
                    done(); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Compress Image — Free';
                    const isLarger = compressedBlob.size > origFile.size;
                    const sw = $('sizeWarn'), chip = $('statSaveChip');
                    sw.classList.toggle('show', isLarger); chip.className = isLarger ? 'stat-chip warn' : 'stat-chip green';
                    if (isLarger) {
                        $('sizeWarnMsg').textContent = outputFmt === 'png' ? 'PNG is lossless — output is larger. Try WebP.' : 'Output is larger. Try lower quality or WebP.';
                        toast('Output larger than original — try WebP!', 'warn');
                    } else toast('Compressed! ' + result.savePct(origFile.size) + '% saved.', 'ok');
                    updateStats(origFile.size, compressedBlob.size, result.canvas);
                    decodeCompressedCanvas(compressedDataUrl, () => {
                        resetFilterState();
                        renderSlider();
                        $('previewOuter').classList.add('visible');
                        $('previewOuter').scrollIntoView({ behavior: 'smooth', block: 'start' });
                        const qv = parseInt($('qualitySlider').value);
                        $('liveQualitySlider').value = qv; $('liveQualitySlider').style.setProperty('--pct', qv + '%'); $('lqVal').textContent = qv + '%';
                    });
                } catch (err) {
                    done(); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Compress Image — Free';
                    toast('Error: ' + err.message, 'err');
                }
            }, 120);
        }

        function updateStats(origSize, compSize, outCanvas) {
            const pct = ((origSize - compSize) / origSize * 100).toFixed(1);
            $('statOrig').textContent = fmtBytes(origSize); $('statComp').textContent = fmtBytes(compSize);
            $('statSave').textContent = (compSize > origSize ? '+' : '') + Math.abs(pct) + '%' + (compSize > origSize ? ' larger' : ' saved');
            $('statDim').textContent = outCanvas.width + '×' + outCanvas.height;
        }

        /* ── Slider Preview ── */
        function renderSlider() {
            if (!compressedDataUrl || !workCanvas) return;
            const afterImg = new Image();
            afterImg.onload = () => {
                sliderBeforeCanvas = cloneCanvas(workCanvas);
                const ac = document.createElement('canvas'); ac.width = afterImg.naturalWidth; ac.height = afterImg.naturalHeight;
                ac.getContext('2d').drawImage(afterImg, 0, 0); sliderAfterCanvas = ac;
                sliderRendered = true;
                fitSliderCanvas(true);
                initSliderEvents();
            };
            afterImg.src = compressedDataUrl;
        }

        /* Size #sliderCanvas to fit its container, based on the "before" image's
           aspect ratio. Called on first render and on window resize.
           resetView=true also resets pan/zoom (used after a fresh compress). */
        function fitSliderCanvas(resetView) {
            if (!sliderRendered || !sliderBeforeCanvas) return;
            const wrap = $('sliderCompare'); const maxW = wrap.parentElement.offsetWidth || 860;
            const maxH = Math.min(500, window.innerHeight * 0.58);
            const scale = Math.min(maxW / sliderBeforeCanvas.width, maxH / sliderBeforeCanvas.height, 1);
            const dw = Math.round(sliderBeforeCanvas.width * scale), dh = Math.round(sliderBeforeCanvas.height * scale);
            const sc = $('sliderCanvas');
            if (sc.width !== dw || sc.height !== dh) { sc.width = dw; sc.height = dh; sc.style.width = dw + 'px'; sc.style.height = dh + 'px'; }
            wrap.style.height = dh + 'px'; wrap.style.overflow = 'hidden';
            if (resetView) { panX = 0; panY = 0; zoomK = 1; sc.style.transform = ''; $('zoomLbl').textContent = '100%'; }
            else { applyPanZoom(); }
            schedSliderDraw();
        }

        function schedSliderDraw() { if (sliderRafId) cancelAnimationFrame(sliderRafId); sliderRafId = requestAnimationFrame(drawSliderFrame); }
        function drawSliderFrame() {
            sliderRafId = null; if (!sliderRendered || !sliderBeforeCanvas || !sliderAfterCanvas) return;
            const sc = $('sliderCanvas'), ctx = sc.getContext('2d'), w = sc.width, h = sc.height;
            const split = Math.round(w * (sliderPos / 100));
            const LETTERBOX = '#1a1612';
            // "before" always shares its aspect ratio with the canvas (by
            // construction in fitSliderCanvas), so contain == full fill here.
            drawContain(ctx, sliderBeforeCanvas, w, h, LETTERBOX);
            ctx.save(); ctx.beginPath(); ctx.rect(split, 0, w - split, h); ctx.clip();
            // "after" may have a different aspect ratio (custom unlocked resize),
            // so it's letterboxed within the same frame rather than stretched.
            drawContain(ctx, sliderAfterCanvas, w, h, LETTERBOX);
            ctx.restore();
            $('sliderDiv').style.left = sliderPos + '%'; $('sliderHandle').style.left = sliderPos + '%';
        }

        /* Drag/zoom/pan handlers — attached ONCE. Previously these were
           re-registered on every render via a clone-and-replace of #sliderCompare,
           which silently piled up duplicate window-level listeners (mousemove,
           mouseup, touchmove, touchend) every time the user compressed an image,
           causing increasingly jumpy/duplicated drag behavior. */
        function initSliderEvents() {
            if (sliderEventsBound) return;
            sliderEventsBound = true;
            const wrap = $('sliderCompare'); let mode = null, slDrag = false;
            function pct(e) { const r = wrap.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX; return Math.max(0, Math.min(100, (cx - r.left) / r.width * 100)); }
            function nearDiv(e) { const r = wrap.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX; return Math.abs(cx - (r.left + r.width * (sliderPos / 100))) < 24; }
            wrap.addEventListener('mousedown', e => {
                if (e.altKey) { mode = 'pan'; isPanning = true; panSX = e.clientX - panX; panSY = e.clientY - panY; wrap.style.cursor = 'grabbing'; }
                else { mode = 'slider'; slDrag = true; if (!nearDiv(e)) { sliderPos = pct(e); schedSliderDraw(); } }
                e.preventDefault();
            });
            document.addEventListener('mousemove', e => {
                if (mode === 'pan' && isPanning) { panX = e.clientX - panSX; panY = e.clientY - panSY; applyPanZoom(); }
                else if (mode === 'slider' && slDrag) { sliderPos = pct(e); schedSliderDraw(); }
            }, { passive: true });
            document.addEventListener('mouseup', () => { mode = null; isPanning = false; slDrag = false; wrap.style.cursor = 'col-resize'; });
            let pinching = false, lastDist = 0;
            wrap.addEventListener('touchstart', e => {
                if (e.touches.length === 2) { pinching = true; lastDist = touchDist(e.touches); }
                else { mode = nearDiv(e) ? 'slider' : 'pan'; slDrag = mode === 'slider'; if (mode === 'pan') { isPanning = true; panSX = e.touches[0].clientX - panX; panSY = e.touches[0].clientY - panY; } }
            }, { passive: true });
            wrap.addEventListener('touchmove', e => {
                if (pinching && e.touches.length === 2) { const d = touchDist(e.touches); doZoomRaw((d - lastDist) * 0.008); lastDist = d; }
                else if (mode === 'slider' && slDrag) { sliderPos = pct(e); schedSliderDraw(); }
                else if (mode === 'pan' && isPanning && e.touches.length === 1) { panX = e.touches[0].clientX - panSX; panY = e.touches[0].clientY - panSY; applyPanZoom(); }
            }, { passive: true });
            wrap.addEventListener('touchend', () => { mode = null; isPanning = false; slDrag = false; pinching = false; });
            wrap.addEventListener('wheel', e => {
                e.preventDefault(); let d = e.deltaY; if (e.deltaMode === 1) d *= 20; if (e.deltaMode === 2) d *= 300; doZoomRaw(-Math.sign(d) * 0.12);
            }, { passive: false });
        }

        function touchDist(t) { const dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); }
        function doZoomRaw(d) { zoomK = Math.max(0.25, Math.min(5, zoomK + d)); applyPanZoom(); $('zoomLbl').textContent = Math.round(zoomK * 100) + '%'; }
        function doZoom(d) { doZoomRaw(d); }
        function applyPanZoom() {
            const sc = $('sliderCanvas');
            // Clamp pan so the zoomed image can't be dragged entirely out of
            // view (and so pan is a no-op at 100% zoom, where it would do
            // nothing useful anyway).
            const maxPanX = sc.width * (zoomK - 1) / 2;
            const maxPanY = sc.height * (zoomK - 1) / 2;
            panX = clamp(panX, -maxPanX, maxPanX);
            panY = clamp(panY, -maxPanY, maxPanY);
            sc.style.transform = `translate(${panX}px,${panY}px) scale(${zoomK})`;
            sc.style.transformOrigin = 'center center';
        }
        function fitZoom() { zoomK = 1; panX = 0; panY = 0; applyPanZoom(); $('zoomLbl').textContent = '100%'; }


        function onLiveQuality(v) {
            v = +v; $('liveQualitySlider').style.setProperty('--pct', v + '%'); $('lqVal').textContent = v + '%';
            $('qualitySlider').value = v; updateQualityUI(v); $('lqUpdating').textContent = 'Updating…';
            clearTimeout(lqTimer); lqTimer = setTimeout(() => applyLiveQuality(v), 320);
        }
        function applyLiveQuality(v) {
            if (!workCanvas || !sliderRendered) return;
            const seq = ++lqSeq;
            const quality = v / 100; const outW = parseInt($('resW').value) || workCanvas.width; const outH = parseInt($('resH').value) || workCanvas.height;
            const result = compressCanvas(workCanvas, outW, outH, outputFmt, quality);
            compressedBlob = result.blob; compressedDataUrl = result.dataUrl;
            if (lastCompressParams) lastCompressParams.q = v;
            const img = new Image();
            img.onload = () => {
                if (seq !== lqSeq) return; // a newer live-quality request finished first; discard this stale one
                sliderAfterCanvas = imgToCanvas(img); schedSliderDraw();
                updateStats(origFile.size, compressedBlob.size, result.canvas); $('lqUpdating').textContent = '';
                const isLarger = compressedBlob.size > origFile.size;
                $('sizeWarn').classList.toggle('show', isLarger); $('statSaveChip').className = isLarger ? 'stat-chip warn' : 'stat-chip green';
                if (isLarger) $('sizeWarnMsg').textContent = outputFmt === 'png' ? 'PNG is lossless — output is larger. Try WebP.' : 'Output is larger. Try lower quality or WebP.';
                decodeCompressedCanvas(compressedDataUrl, () => { if (seq === lqSeq) { buildFilterThumbs(); schedFilterDraw(); } });
                if (activeItemIdx >= 0) { batchItems[activeItemIdx].compressedBlob = compressedBlob; batchItems[activeItemIdx].compressedDataUrl = compressedDataUrl; batchItems[activeItemIdx].saving = result.savePct(origFile.size); renderBatchGrid(); }
            };
            img.src = compressedDataUrl;
        }

        function downloadCompressed() {
            if (!compressedDataUrl) { toast('Compress an image first.', 'err'); return; }
            const ext = outputFmt === 'jpeg' ? 'jpg' : outputFmt;
            const base = origFile ? origFile.name.replace(/\.[^.]+$/, '') : 'image';
            const fn = buildFilename(base, ext);
            const a = document.createElement('a'); a.download = fn; a.href = compressedDataUrl; a.click();
            toast('Downloaded: ' + fn, 'ok');
        }
        function downloadOriginal() {
            if (!origFile) { toast('No image loaded.', 'err'); return; }
            const url = URL.createObjectURL(origFile); const a = document.createElement('a'); a.href = url; a.download = origFile.name; a.click(); URL.revokeObjectURL(url);
        }
        function resetAll() { clearAll(); }

        /* ── Filters ── */
        function startCompare(tab) { if (tab === 'filters') filtersComparing = true; else if (tab === 'transform') txComparing = true; schedFilterDraw(); drawTxPreview(); }
        function endCompare(tab) { if (tab === 'filters') filtersComparing = false; else if (tab === 'transform') txComparing = false; schedFilterDraw(); drawTxPreview(); }
        function getEditSrc() { return compCanvas || workCanvas; }

        const FILTER_PRESETS = [
            { id: 'none', name: 'Original', br: 0, co: 0, sa: 0, hu: 0 },
            { id: 'vivid', name: 'Vivid', br: 10, co: 30, sa: 60, hu: 0 },
            { id: 'warm', name: 'Warm', br: 5, co: 10, sa: 20, hu: -15 },
            { id: 'cool', name: 'Cool', br: 0, co: 5, sa: 10, hu: 30 },
            { id: 'grayscale', name: 'Grayscale', br: 0, co: 10, sa: -100, hu: 0 },
            { id: 'sepia', name: 'Sepia', br: 0, co: 5, sa: -70, hu: -30 },
            { id: 'dramatic', name: 'Dramatic', br: -10, co: 60, sa: -20, hu: 0 },
            { id: 'matte', name: 'Matte', br: 5, co: -20, sa: -30, hu: 0 },
            { id: 'fade', name: 'Fade', br: 20, co: -30, sa: -20, hu: 0 },
            { id: 'invert', name: 'Invert', br: 0, co: 0, sa: 0, hu: 180 },
        ];

        function resetFilterState() {
            activeFilterId = 'none'; adjBr = 0; adjCo = 0; adjSa = 0; adjHu = 0; adjSh = 0;
            filtersComparing = false; filterSrcData = null; filterSrcId = 0;
            ['adjBr', 'adjCo', 'adjSa', 'adjHu', 'adjSh'].forEach(id => { const el = $(id); if (el) el.value = 0; });
            updateAdjUI(); $('filterGrid').innerHTML = ''; buildFilterThumbs(); schedFilterDraw();
        }

        function buildFilterThumbs() {
            const grid = $('filterGrid'); grid.innerHTML = '';
            const src = getEditSrc(); let baseThumbUrl = '';
            if (src) {
                const TH = 80; const tc = document.createElement('canvas'); tc.width = TH; tc.height = TH;
                const sw = src.width, sh = src.height, s = Math.min(sw, sh);
                tc.getContext('2d').drawImage(src, (sw - s) / 2, (sh - s) / 2, s, s, 0, 0, TH, TH);
                baseThumbUrl = tc.toDataURL('image/jpeg', 0.8);
            }
            FILTER_PRESETS.forEach(preset => {
                const btn = document.createElement('button');
                btn.className = 'filter-thumb-btn' + (preset.id === activeFilterId ? ' active' : '');
                const parts = [];
                if (preset.br !== 0) parts.push(`brightness(${1 + preset.br / 100})`);
                if (preset.co !== 0) parts.push(`contrast(${1 + preset.co / 100})`);
                if (preset.sa !== 0) parts.push(`saturate(${Math.max(0, 1 + preset.sa / 100)})`);
                if (preset.hu !== 0) parts.push(`hue-rotate(${preset.hu}deg)`);
                if (preset.id === 'invert') parts.push('invert(1)');
                const cssF = parts.join(' ') || 'none';
                const img = document.createElement('img'); img.className = 'filter-thumb-img';
                img.style.filter = cssF;
                if (baseThumbUrl) img.src = baseThumbUrl;
                const nm = document.createElement('span'); nm.className = 'filter-thumb-name'; nm.textContent = preset.name;
                btn.appendChild(img); btn.appendChild(nm);
                btn.onclick = () => {
                    activeFilterId = preset.id;
                    const p = FILTER_PRESETS.find(x => x.id === preset.id);
                    $('adjBr').value = p.br; $('adjCo').value = p.co; $('adjSa').value = p.sa; $('adjHu').value = p.hu;
                    adjBr = p.br; adjCo = p.co; adjSa = p.sa; adjHu = p.hu; updateAdjUI();
                    document.querySelectorAll('.filter-thumb-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
                    schedFilterDraw();
                };
                grid.appendChild(btn);
            });
        }

        function updateAdjUI() {
            [['Br', adjBr], ['Co', adjCo], ['Sa', adjSa], ['Hu', adjHu], ['Sh', adjSh]].forEach(([k, v]) => {
                const sl = $('adj' + k), val = $('adj' + k + 'Val');
                if (sl) {
                    if (k === 'Sh') sl.style.setProperty('--pct', (v / 10 * 100) + '%');
                    else if (k === 'Hu') sl.style.setProperty('--pct', ((v + 180) / 360 * 100) + '%');
                    else sl.style.setProperty('--pct', ((v + 100) / 200 * 100) + '%');
                }
                if (val) val.textContent = k === 'Hu' ? v + '°' : v > 0 ? '+' + v : v;
            });
        }

        function onAdjInput() {
            adjBr = parseInt($('adjBr').value) || 0; adjCo = parseInt($('adjCo').value) || 0;
            adjSa = parseInt($('adjSa').value) || 0; adjHu = parseInt($('adjHu').value) || 0; adjSh = parseInt($('adjSh').value) || 0;
            updateAdjUI(); schedFilterDraw();
        }

        function buildCSSFilter() {
            const parts = [];
            if (adjBr !== 0) parts.push(`brightness(${1 + adjBr / 100})`);
            if (adjCo !== 0) parts.push(`contrast(${1 + adjCo / 100})`);
            if (adjSa !== 0) parts.push(`saturate(${Math.max(0, 1 + adjSa / 100)})`);
            if (adjHu !== 0) parts.push(`hue-rotate(${adjHu}deg)`);
            if (activeFilterId === 'invert') parts.push('invert(1)');
            return parts.length ? parts.join(' ') : 'none';
        }

        function applyPixelFilterToCanvas(srcCanvas) {
            const out = document.createElement('canvas'); out.width = srcCanvas.width; out.height = srcCanvas.height;
            const ctx = out.getContext('2d'); ctx.filter = buildCSSFilter(); ctx.drawImage(srcCanvas, 0, 0); ctx.filter = 'none';
            if (adjSh > 0) { const d = ctx.getImageData(0, 0, out.width, out.height); sharpenData(d.data, out.width, out.height, adjSh / 10 * 1.4); ctx.putImageData(d, 0, 0); }
            return out;
        }

        function schedFilterDraw() { if (filterRafId) cancelAnimationFrame(filterRafId); filterRafId = requestAnimationFrame(drawFiltersPreview); }
        function drawFiltersPreview() {
            filterRafId = null;
            const src = getEditSrc(); const cv = $('filtersCanvas'), ph = $('filtersPlaceholder');
            if (!src) { ph.style.display = 'flex'; cv.style.display = 'none'; return; }
            ph.style.display = 'none'; cv.style.display = 'block';
            const wrap = $('filtersPreviewWrap'); const maxW = wrap.clientWidth || 700, maxH = 400;
            const sc = Math.min(maxW / src.width, maxH / src.height, 1);
            const dw = Math.round(src.width * sc), dh = Math.round(src.height * sc);
            if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; }
            const ctx = cv.getContext('2d');
            if (filtersComparing) { ctx.filter = 'none'; ctx.drawImage(src, 0, 0, dw, dh); }
            else { ctx.filter = buildCSSFilter(); ctx.drawImage(src, 0, 0, dw, dh); ctx.filter = 'none'; }
        }

        function sharpenData(data, w, h, amount) {
            const copy = new Uint8ClampedArray(data); const k = Math.min(amount, 2) * .5;
            for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
                const i = (y * w + x) * 4;
                for (let c = 0; c < 3; c++) {
                    const v = copy[i + c] * 5 - copy[((y - 1) * w + x) * 4 + c] - copy[((y + 1) * w + x) * 4 + c] - copy[(y * w + x - 1) * 4 + c] - copy[(y * w + x + 1) * 4 + c];
                    data[i + c] = Math.max(0, Math.min(255, copy[i + c] * (1 - k) + v * k));
                }
            }
        }

        function downloadFiltered() {
            const src = getEditSrc();
            if (!src) { toast('Compress an image first, then apply filters.', 'err'); return; }
            const hasFilter = adjBr !== 0 || adjCo !== 0 || adjSa !== 0 || adjHu !== 0 || adjSh !== 0 || activeFilterId !== 'none';
            if (!hasFilter) { toast('No filter applied — adjust sliders first.', 'warn'); return; }
            const ext = outputFmt === 'jpeg' ? 'jpg' : outputFmt;
            const base = origFile ? origFile.name.replace(/\.[^.]+$/, '') : 'image';
            const fn = buildFilename(base + '_filtered', ext);
            const out = applyPixelFilterToCanvas(src);
            const quality = parseInt($('qualitySlider').value) / 100;
            const dataUrl = out.toDataURL('image/' + outputFmt, quality);
            const a = document.createElement('a'); a.download = fn; a.href = dataUrl; a.click();
            toast('Downloaded filtered: ' + fn, 'ok');
        }

        function resetFilters() {
            adjBr = 0; adjCo = 0; adjSa = 0; adjHu = 0; adjSh = 0; activeFilterId = 'none';
            ['adjBr', 'adjCo', 'adjSa', 'adjHu', 'adjSh'].forEach(id => { const el = $(id); if (el) el.value = 0; });
            updateAdjUI(); filterSrcData = null;
            document.querySelectorAll('.filter-thumb-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
            schedFilterDraw(); toast('Filters reset.', 'ok');
        }

        /* ── Transform ── */
        function resetTxPreview() { txBeforeCanvas = null; txComparing = false; drawTxPreview(); }
        function drawTxPreview() {
            const src = workCanvas; const cv = $('txCanvas'), ph = $('txPlaceholder');
            if (!src) { ph.style.display = 'flex'; cv.style.display = 'none'; return; }
            ph.style.display = 'none'; cv.style.display = 'block';
            const wrap = $('txPreviewWrap'); const maxW = wrap.clientWidth || 700, maxH = 300;
            const sc = Math.min(maxW / src.width, maxH / src.height, 1);
            const dw = Math.round(src.width * sc), dh = Math.round(src.height * sc);
            cv.width = dw; cv.height = dh; cv.style.width = dw + 'px'; cv.style.height = dh + 'px';
            const ctx = cv.getContext('2d');
            const showSrc = txComparing && txBeforeCanvas ? txBeforeCanvas : src;
            const sc2 = Math.min(dw / showSrc.width, dh / showSrc.height, 1);
            const sw = Math.round(showSrc.width * sc2), sh = Math.round(showSrc.height * sc2);
            ctx.fillStyle = '#111'; ctx.fillRect(0, 0, dw, dh); ctx.drawImage(showSrc, (dw - sw) / 2, (dh - sh) / 2, sw, sh);
        }

        function applyTransform(type) {
            if (!workCanvas) { toast('Upload an image first.', 'err'); return; }
            txBeforeCanvas = cloneCanvas(workCanvas);
            const s = workCanvas, w = s.width, h = s.height;
            const out = document.createElement('canvas'); const ctx = out.getContext('2d');
            if (type === 'cw') { out.width = h; out.height = w; ctx.translate(h, 0); ctx.rotate(Math.PI / 2); }
            else if (type === 'ccw') { out.width = h; out.height = w; ctx.translate(0, w); ctx.rotate(-Math.PI / 2); }
            else if (type === '180') { out.width = w; out.height = h; ctx.translate(w, h); ctx.rotate(Math.PI); }
            else if (type === 'flipH') { out.width = w; out.height = h; ctx.translate(w, 0); ctx.scale(-1, 1); }
            else { out.width = w; out.height = h; ctx.translate(0, h); ctx.scale(1, -1); }
            ctx.drawImage(s, 0, 0);
            workCanvas = out; arRatio = out.width / out.height;
            $('resW').value = out.width; $('resH').value = out.height;
            if (activeItemIdx >= 0) batchItems[activeItemIdx].workCanvas = cloneCanvas(workCanvas);
            if (sliderRendered) { sliderBeforeCanvas = cloneCanvas(workCanvas); schedSliderDraw(); }
            initCrop(); drawTxPreview();
            toast('Transform applied! Re-compress to bake into output.', 'ok');
        }

        /* ── Crop ── */
        let cropRatio = 'free', cropRect = null, cropDragMode = 'create';
        let cropMx = 0, cropMy = 0, cropRectAtStart = null, cropCW = 0, cropCH = 0;
        const HANDLE_SIZE = 10;

        function initCrop() {
            if (!workCanvas) return;
            const ws = $('cropWorkspace'), cc = $('cropCanvas'), oc = $('cropOverlayCanvas');
            const maxW = ws.offsetWidth || 740, maxH = 400;
            const sc = Math.min(maxW / workCanvas.width, maxH / workCanvas.height, 1);
            cropCW = Math.round(workCanvas.width * sc); cropCH = Math.round(workCanvas.height * sc);
            cc.width = cropCW; cc.height = cropCH; cc.style.width = cropCW + 'px'; cc.style.height = cropCH + 'px';
            oc.width = cropCW; oc.height = cropCH; oc.style.width = cropCW + 'px'; oc.style.height = cropCH + 'px';
            cc.getContext('2d').drawImage(workCanvas, 0, 0, cropCW, cropCH);
            cropRect = null; drawCropOverlay(); setupCropEvents(oc);
        }

        function drawCropOverlay() {
            const oc = $('cropOverlayCanvas'); if (!oc) return;
            const ctx = oc.getContext('2d'); ctx.clearRect(0, 0, cropCW, cropCH);
            if (!cropRect || cropRect.w < 2 || cropRect.h < 2) { $('cropInfo').textContent = 'Draw a crop area by dragging on the image'; return; }
            const { x, y, w, h } = cropRect;
            ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, cropCW, cropCH); ctx.clearRect(x, y, w, h);
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
            ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.8;
            for (let i = 1; i < 3; i++) {
                ctx.beginPath(); ctx.moveTo(x + w * i / 3, y); ctx.lineTo(x + w * i / 3, y + h); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x, y + h * i / 3); ctx.lineTo(x + w, y + h * i / 3); ctx.stroke();
            }
            ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(192,73,31,.9)'; ctx.lineWidth = 1.5;
            getHandles().forEach(({ hx, hy }) => { ctx.beginPath(); ctx.arc(hx, hy, HANDLE_SIZE / 2 + 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
            const scX = workCanvas.width / cropCW, scY = workCanvas.height / cropCH;
            $('cropInfo').textContent = `Selection: ${Math.round(cropRect.w * scX)} × ${Math.round(cropRect.h * scY)} px`;
        }

        function getHandles() {
            if (!cropRect) return []; const { x, y, w, h } = cropRect;
            return [{ id: 'nw', hx: x, hy: y }, { id: 'n', hx: x + w / 2, hy: y }, { id: 'ne', hx: x + w, hy: y }, { id: 'e', hx: x + w, hy: y + h / 2 }, { id: 'se', hx: x + w, hy: y + h }, { id: 's', hx: x + w / 2, hy: y + h }, { id: 'sw', hx: x, hy: y + h }, { id: 'w', hx: x, hy: y + h / 2 }];
        }
        function hitHandle(mx, my) { const R = HANDLE_SIZE + 4; for (const h of getHandles()) if (Math.abs(mx - h.hx) <= R && Math.abs(my - h.hy) <= R) return h.id; return null; }
        function inRect(mx, my) { if (!cropRect) return false; const { x, y, w, h } = cropRect; return mx >= x && mx <= x + w && my >= y && my <= y + h; }

        function setupCropEvents(oc) {
            const nc = oc.cloneNode(true); oc.parentNode.replaceChild(nc, oc);
            const el = $('cropOverlayCanvas'); let dragging = false;
            function pos(e) { const r = el.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX, cy = e.touches ? e.touches[0].clientY : e.clientY; return { x: Math.max(0, Math.min(cropCW, cx - r.left)), y: Math.max(0, Math.min(cropCH, cy - r.top)) }; }
            function setCur(e) { const { x, y } = pos(e); if (!cropRect) { el.style.cursor = 'crosshair'; return; } const h = hitHandle(x, y); if (h) el.style.cursor = h === 'n' || h === 's' ? 'ns-resize' : h === 'e' || h === 'w' ? 'ew-resize' : h === 'nw' || h === 'se' ? 'nwse-resize' : 'nesw-resize'; else if (inRect(x, y)) el.style.cursor = 'move'; else el.style.cursor = 'crosshair'; }
            el.addEventListener('mousemove', setCur);
            el.addEventListener('mousedown', e => { e.preventDefault(); dragging = true; const p = pos(e); cropMx = p.x; cropMy = p.y; cropRectAtStart = cropRect ? { ...cropRect } : null; const h = cropRect ? hitHandle(p.x, p.y) : null; if (h) cropDragMode = h; else if (cropRect && inRect(p.x, p.y)) cropDragMode = 'move'; else { cropDragMode = 'create'; cropRect = { x: p.x, y: p.y, w: 0, h: 0 }; } });
            el.addEventListener('touchstart', e => { const p = pos(e); dragging = true; cropMx = p.x; cropMy = p.y; cropRectAtStart = cropRect ? { ...cropRect } : null; const h = cropRect ? hitHandle(p.x, p.y) : null; if (h) cropDragMode = h; else if (cropRect && inRect(p.x, p.y)) cropDragMode = 'move'; else { cropDragMode = 'create'; cropRect = { x: p.x, y: p.y, w: 0, h: 0 }; } }, { passive: true });
            function onMove(e) {
                if (!dragging) return; const p = pos(e); const dx = p.x - cropMx, dy = p.y - cropMy; const ar = getAR();
                if (cropDragMode === 'create') { let w = p.x - cropRect.x, h = p.y - cropRect.y; if (ar) { const aw = Math.abs(w), ah = Math.abs(h); if (aw / ah > ar) h = (w < 0 ? -1 : 1) * aw / ar; else w = (h < 0 ? -1 : 1) * ah * ar; } cropRect.w = w; cropRect.h = h; normRect(); }
                else if (cropDragMode === 'move') { const R = cropRectAtStart; cropRect = { ...R, x: clamp(R.x + dx, 0, cropCW - R.w), y: clamp(R.y + dy, 0, cropCH - R.h) }; }
                else { resizeHandle(cropDragMode, dx, dy, ar); }
                drawCropOverlay();
            }
            window.addEventListener('mousemove', onMove); window.addEventListener('touchmove', onMove, { passive: true });
            window.addEventListener('mouseup', () => dragging = false); window.addEventListener('touchend', () => dragging = false);
        }

        function getAR() { if (cropRatio === 'free') return null; const [rw, rh] = cropRatio.split(':').map(Number); return rw / rh; }
        function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
        function normRect() {
            if (!cropRect) return; let { x, y, w, h } = cropRect;
            if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
            x = clamp(x, 0, cropCW); y = clamp(y, 0, cropCH); w = clamp(w, 0, cropCW - x); h = clamp(h, 0, cropCH - y); cropRect = { x, y, w, h };
        }
        function resizeHandle(id, dx, dy, ar) {
            let { x, y, w, h } = cropRectAtStart;
            if (id.includes('n')) { y += dy; h -= dy; } if (id.includes('s')) h += dy;
            if (id.includes('w')) { x += dx; w -= dx; } if (id.includes('e')) w += dx;
            if (w < 10) w = 10; if (h < 10) h = 10;
            x = clamp(x, 0, cropCW); y = clamp(y, 0, cropCH); w = Math.min(w, cropCW - x); h = Math.min(h, cropCH - y); cropRect = { x, y, w, h };
        }
        function setCropRatio(ratio, btn) {
            cropRatio = ratio; document.querySelectorAll('.crop-preset').forEach(b => b.classList.remove('active')); btn.classList.add('active');
            if (cropRect && cropRect.w > 10 && cropRect.h > 10 && ratio !== 'free') { const [rw, rh] = ratio.split(':').map(Number); cropRect.h = cropRect.w / (rw / rh); normRect(); drawCropOverlay(); }
        }
        function applyCrop() {
            if (!cropRect || cropRect.w < 5 || cropRect.h < 5) { toast('Draw a crop area first.', 'err'); return; }
            const scX = workCanvas.width / cropCW, scY = workCanvas.height / cropCH;
            const sx = Math.round(cropRect.x * scX), sy = Math.round(cropRect.y * scY);
            const sw2 = Math.round(cropRect.w * scX), sh2 = Math.round(cropRect.h * scY);
            const out = document.createElement('canvas'); out.width = sw2; out.height = sh2;
            out.getContext('2d').drawImage(workCanvas, sx, sy, sw2, sh2, 0, 0, sw2, sh2);
            workCanvas = out; arRatio = out.width / out.height;
            $('resW').value = out.width; $('resH').value = out.height;
            if (activeItemIdx >= 0) batchItems[activeItemIdx].workCanvas = cloneCanvas(workCanvas);
            if (sliderRendered) { sliderBeforeCanvas = cloneCanvas(workCanvas); schedSliderDraw(); }
            cropRect = null; initCrop(); toast('Crop applied! Re-compress to bake.', 'ok');
        }
        function resetCrop() {
            if (!baseCanvas) return;
            workCanvas = cloneCanvas(baseCanvas);
            if (activeItemIdx >= 0) batchItems[activeItemIdx].workCanvas = cloneCanvas(workCanvas);
            arRatio = workCanvas.width / workCanvas.height;
            $('resW').value = workCanvas.width; $('resH').value = workCanvas.height;
            cropRect = null; initCrop();
            if (sliderRendered) { sliderBeforeCanvas = cloneCanvas(workCanvas); schedSliderDraw(); }
            toast('Reset to original.', 'ok');
        }

        /* ── Resize ── */
        function setResizePreset(w, h, btn) { document.querySelectorAll('.resize-chip').forEach(c => c.classList.remove('active')); btn.classList.add('active'); $('resW').value = w; $('resH').value = h; updateResPct(); }
        function onResW() { if (lockAR) { const w = +$('resW').value; if (w && arRatio) $('resH').value = Math.round(w / arRatio); } updateResPct(); }
        function onResH() { if (lockAR) { const h = +$('resH').value; if (h && arRatio) $('resW').value = Math.round(h * arRatio); } updateResPct(); }
        function updateResPct() { if (!workCanvas) return; const w = +$('resW').value; $('resPct').textContent = w ? Math.round(w / workCanvas.width * 100) + '% of original' : ''; }
        function toggleLock() { lockAR = !lockAR; if (lockAR && workCanvas) arRatio = workCanvas.width / workCanvas.height; $('lockBtn').classList.toggle('locked', lockAR); $('lockIcon').className = lockAR ? 'fa-solid fa-lock' : 'fa-solid fa-lock-open'; }

        /* ── Meta / EXIF ── */
        function populateMeta(file, img) {
            const rows = [['File Name', file.name], ['Type', file.type || 'Unknown'], ['Size', fmtBytes(file.size)], ['Width', img.naturalWidth + ' px'], ['Height', img.naturalHeight + ' px'], ['Aspect Ratio', (img.naturalWidth / img.naturalHeight).toFixed(3)], ['Megapixels', (img.naturalWidth * img.naturalHeight / 1e6).toFixed(2) + ' MP'], ['Last Modified', new Date(file.lastModified).toLocaleString()]];
            $('metaBasicContent').innerHTML = rows.map(([k, v]) => `<div class="meta-row"><span class="meta-key">${k}</span><span class="meta-val">${v}</span></div>`).join('');
            $('exifSection').style.display = 'none'; $('metaNoExif').style.display = 'none';
        }
        function readExif(file) {
            if (!file.type.includes('jpeg') && !file.type.includes('jpg')) { $('metaNoExif').style.display = 'block'; return; }
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    const buf = e.target.result; const view = new DataView(buf);
                    if (view.getUint16(0) !== 0xFFD8) { $('metaNoExif').style.display = 'block'; return; }
                    let offset = 2;
                    while (offset < buf.byteLength - 2) {
                        const marker = view.getUint16(offset);
                        if (marker === 0xFFE1) {
                            const exifData = parseExif(view, offset + 4);
                            if (exifData && Object.keys(exifData).length > 0) { $('exifSection').style.display = 'block'; $('metaExifContent').innerHTML = Object.entries(exifData).map(([k, v]) => `<div class="meta-row"><span class="meta-key">${k}</span><span class="meta-val">${v}</span></div>`).join(''); }
                            else $('metaNoExif').style.display = 'block';
                            return;
                        }
                        if (offset + 2 >= buf.byteLength) break;
                        offset += 2 + view.getUint16(offset + 2);
                    }
                    $('metaNoExif').style.display = 'block';
                } catch (err) { $('metaNoExif').style.display = 'block'; }
            };
            reader.readAsArrayBuffer(file.slice(0, 65536));
        }
        function parseExif(view, start) {
            const result = {};
            try {
                const sig = String.fromCharCode(view.getUint8(start), view.getUint8(start + 1), view.getUint8(start + 2), view.getUint8(start + 3));
                if (sig !== 'Exif') return result;
                const tiffStart = start + 6; const little = view.getUint16(tiffStart) === 0x4949;
                const ifdOffset = view.getUint32(tiffStart + 4, little); const numEntries = view.getUint16(tiffStart + ifdOffset, little);
                const TAGS = { 0x010F: 'Camera Make', 0x0110: 'Camera Model', 0x0112: 'Orientation', 0x8769: 'ExifIFD', 0x9003: 'Date Taken', 0x8827: 'ISO', 0x9201: 'Shutter Speed', 0x9202: 'Aperture', 0x920A: 'Focal Length', 0xA434: 'Lens Model' };
                for (let i = 0; i < numEntries; i++) {
                    const entryOffset = tiffStart + ifdOffset + 2 + i * 12; const tag = view.getUint16(entryOffset, little);
                    const type = view.getUint16(entryOffset + 2, little); const count = view.getUint32(entryOffset + 4, little); const valOffset = entryOffset + 8;
                    if (!TAGS[tag]) continue;
                    if (TAGS[tag] === 'ExifIFD') {
                        const subOff = view.getUint32(valOffset, little); const subNum = view.getUint16(tiffStart + subOff, little);
                        const SUB = { 0x8827: 'ISO', 0x9003: 'Date Taken', 0x9201: 'Shutter Speed', 0x9202: 'Aperture', 0x920A: 'Focal Length', 0xA434: 'Lens Model' };
                        for (let j = 0; j < subNum; j++) { const se = tiffStart + subOff + 2 + j * 12; const stag = view.getUint16(se, little); if (!SUB[stag]) continue; const sv = readTagValue(view, view.getUint16(se + 2, little), view.getUint32(se + 4, little), se + 8, tiffStart, little); if (sv !== null) result[SUB[stag]] = formatExifVal(SUB[stag], sv); }
                        continue;
                    }
                    const val = readTagValue(view, type, count, valOffset, tiffStart, little); if (val !== null) result[TAGS[tag]] = formatExifVal(TAGS[tag], val);
                }
            } catch (e) { } return result;
        }
        function readTagValue(view, type, count, offset, tiffStart, little) {
            try {
                if (type === 2) { const dataOffset = (count > 4) ? view.getUint32(offset, little) + tiffStart : offset; let str = ''; for (let i = 0; i < count - 1; i++) str += String.fromCharCode(view.getUint8(dataOffset + i)); return str.trim() || null; }
                if (type === 3) return view.getUint16(offset, little);
                if (type === 4) return view.getUint32(offset, little);
                if (type === 5) { const off = view.getUint32(offset, little) + tiffStart; const num = view.getUint32(off, little), den = view.getUint32(off + 4, little); return den !== 0 ? num / den : null; }
                if (type === 10) { const off = view.getUint32(offset, little) + tiffStart; const num = view.getInt32(off, little), den = view.getInt32(off + 4, little); return den !== 0 ? num / den : null; }
            } catch (e) { } return null;
        }
        function formatExifVal(name, val) {
            if (name === 'Shutter Speed') { const v = Math.abs(val); return v < 1 ? '1/' + Math.round(1 / v) + 's' : v.toFixed(1) + 's'; }
            if (name === 'Aperture') return 'f/' + val.toFixed(1);
            if (name === 'Focal Length') return val.toFixed(1) + ' mm';
            if (name === 'ISO') return String(val);
            if (typeof val === 'number') return val.toFixed(2);
            return String(val);
        }

        /* ── Init ── */
        updateQualityUI(82);
