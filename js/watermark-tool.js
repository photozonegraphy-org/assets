(function () {
    'use strict';

    const FONT_CATALOGUE = {
        "Signature / Stylish": [
            "Great Vibes", "Dancing Script", "Alex Brush", "Pacifico", "Sacramento",
            "Allura", "Parisienne", "Mrs Saint Delafield", "Yellowtail", "Satisfy",
            "Kaushan Script", "Tangerine", "Cookie", "Marck Script", "Herr Von Muellerhoff",
            "Pinyon Script", "Playball", "Rouge Script", "Meddon", "Lovers Quarrel",
            "Italianno", "Petit Formal Script", "Euphoria Script", "Mea Culpa", "Ballet"
        ],
        "Handwriting": [
            "Caveat", "Shadows Into Light", "Indie Flower", "Amatic SC", "Permanent Marker",
            "Kalam", "Patrick Hand", "Gochi Hand", "Homemade Apple", "Reenie Beanie",
            "Architects Daughter", "Nanum Pen Script", "Neucha", "Covered By Your Grace",
            "Coming Soon", "Shadows Into Light Two", "Waiting for the Sunrise", "Crafty Girls"
        ],
        "Formal / Serif": [
            "Playfair Display", "Cormorant Garamond", "Cormorant", "Libre Baskerville",
            "EB Garamond", "Lora", "Prata", "Marcellus", "Cinzel", "Spectral",
            "Crimson Text", "Bodoni Moda", "Fraunces", "Bitter", "Domine",
            "Vollkorn", "Frank Ruhl Libre", "Noto Serif", "Zilla Slab", "PT Serif"
        ],
        "Bold / Display": [
            "Anton", "Bebas Neue", "Oswald", "Archivo Black", "Passion One",
            "Alfa Slab One", "Bungee", "Fjalla One", "Teko", "Staatliches",
            "Rubik Mono One", "Righteous", "Luckiest Guy", "Black Ops One", "Bangers",
            "Big Shoulders Display", "Squada One", "Titan One", "Racing Sans One"
        ],
        "Modern Sans": [
            "Poppins", "Montserrat", "Inter", "Nunito", "Raleway", "Manrope",
            "Work Sans", "DM Sans", "Outfit", "Sora", "Lexend", "Urbanist",
            "Space Grotesk", "Plus Jakarta Sans", "Karla", "Josefin Sans", "Quicksand"
        ],
        "Monospace / Tech": [
            "JetBrains Mono", "Space Mono", "IBM Plex Mono", "Roboto Mono",
            "Source Code Pro", "Fira Code", "Courier Prime", "Inconsolata", "VT323"
        ],
        "Elegant Condensed": [
            "Cinzel Decorative", "Marcellus SC", "Julius Sans One", "Cormorant Infant",
            "Tenor Sans", "Antic Didone", "Abril Fatface", "Yeseva One", "Unica One"
        ]
    };
    let loadedFonts = new Set(['Nunito']);
    const ALL_FONTS = Object.entries(FONT_CATALOGUE).flatMap(([cat, list]) => list.map(f => ({ font: f, cat })));

    function ensureFontLoaded(fontName) {
        if (loadedFonts.has(fontName)) return Promise.resolve();
        loadedFonts.add(fontName);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/ /g, '+')}:wght@400;700&display=swap`;
        document.head.appendChild(link);
        if (document.fonts && document.fonts.load) {
            return Promise.all([
                document.fonts.load(`700 40px "${fontName}"`),
                document.fonts.load(`400 40px "${fontName}"`)
            ]).catch(() => { });
        }
        return new Promise(res => setTimeout(res, 300));
    }

    const state = {
        images: [], // {id, name, img, w, h}
        activeIndex: 0,
        mode: 'text', // 'text' | 'logo'
        text: 'PhotoZone Graphy',
        font: 'Great Vibes',
        fontSize: 8, // % of image width
        bold: false,
        italic: false,
        color: '#ffffff',
        opacity: 70,
        rotation: -18,
        outline: true,
        outlineColor: '#000000',
        shadow: true,
        posX: 50, // % across image
        posY: 50,
        tile: false,
        tileSpacing: 220,
        logoImg: null,
        logoName: '',
        logoScale: 22, // % of image width
        logoTint: false,
        logoTintColor: '#ffffff'
    };

    const canvas = document.getElementById('wmCanvas');
    const ctx = canvas.getContext('2d');
    let dragging = false;
    let dragOffset = { x: 0, y: 0 };

    function hexToRgba(hex, alphaPct) {
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${alphaPct / 100})`;
    }

    function toast(msg, type) {
        const t = document.getElementById('toast');
        const icon = document.getElementById('toastIcon');
        const m = document.getElementById('toastMsg');
        t.className = 'toast show ' + (type || 'ok');
        icon.className = type === 'err' ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-circle-check';
        m.textContent = msg;
        clearTimeout(window._toastTimer);
        window._toastTimer = setTimeout(() => { t.classList.remove('show'); }, 2600);
    }

    function currentImage() {
        return state.images[state.activeIndex];
    }

    async function render() {
        const entry = currentImage();
        if (!entry) return;
        canvas.width = entry.w;
        canvas.height = entry.h;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(entry.img, 0, 0, canvas.width, canvas.height);

        if (state.mode === 'text' && state.text.trim()) {
            await ensureFontLoaded(state.font);
            drawTextWatermark();
        } else if (state.mode === 'logo' && state.logoImg) {
            drawLogoWatermark();
        }
    }

    function drawTextWatermark() {
        const fontPx = Math.max(10, canvas.width * (state.fontSize / 100));
        const weight = state.bold ? '700' : '400';
        const style = state.italic ? 'italic' : 'normal';
        ctx.font = `${style} ${weight} ${fontPx}px "${state.font}"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const drawOne = (cx, cy) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((state.rotation * Math.PI) / 180);
            if (state.shadow) {
                ctx.shadowColor = 'rgba(0,0,0,.45)';
                ctx.shadowBlur = fontPx * 0.12;
                ctx.shadowOffsetX = fontPx * 0.02;
                ctx.shadowOffsetY = fontPx * 0.03;
            }
            if (state.outline) {
                ctx.lineWidth = Math.max(1, fontPx * 0.045);
                ctx.strokeStyle = hexToRgba(state.outlineColor, Math.min(100, state.opacity + 15));
                ctx.strokeText(state.text, 0, 0);
            }
            ctx.fillStyle = hexToRgba(state.color, state.opacity);
            ctx.fillText(state.text, 0, 0);
            ctx.restore();
        };

        if (state.tile) {
            const spacing = Math.max(60, state.tileSpacing);
            const diagStep = spacing;
            for (let y = -spacing; y < canvas.height + spacing; y += diagStep * 0.7) {
                for (let x = -spacing; x < canvas.width +
                    spacing; x += diagStep) {
                    const offset = (Math.round(y / (diagStep * 0.7)) % 2) * (diagStep / 2); drawOne(x + offset,
                        y);
                }
            }
        } else {
            const cx = (state.posX / 100) * canvas.width; const cy = (state.posY / 100) * canvas.height;
            drawOne(cx, cy);
        }
    } function drawLogoWatermark() {
        const logo = state.logoImg; const targetW = canvas.width *
            (state.logoScale / 100); const ratio = logo.height / logo.width; const targetH = targetW * ratio; const drawOne = (cx,
                cy) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate((state.rotation * Math.PI) / 180);
                ctx.globalAlpha = state.opacity / 100;
                if (state.shadow) {
                    ctx.shadowColor = 'rgba(0,0,0,.4)';
                    ctx.shadowBlur = targetW * 0.05;
                }
                if (state.logoTint) {
                    const off = document.createElement('canvas');
                    off.width = logo.width; off.height = logo.height;
                    const octx = off.getContext('2d');
                    octx.drawImage(logo, 0, 0);
                    octx.globalCompositeOperation = 'source-in';
                    octx.fillStyle = state.logoTintColor;
                    octx.fillRect(0, 0, off.width, off.height);
                    ctx.drawImage(off, -targetW / 2, -targetH / 2, targetW, targetH);
                } else {
                    ctx.drawImage(logo, -targetW / 2, -targetH / 2, targetW, targetH);
                }
                ctx.restore();
            };

        if (state.tile) {
            const spacing = Math.max(80, state.tileSpacing);
            for (let y = -spacing; y < canvas.height + spacing; y += spacing * 0.8) {
                for (let x = -spacing; x < canvas.width +
                    spacing; x += spacing) {
                    const offset = (Math.round(y / (spacing * 0.8)) % 2) * (spacing / 2); drawOne(x + offset,
                        y);
                }
            }
        } else {
            const cx = (state.posX / 100) * canvas.width; const cy = (state.posY / 100) * canvas.height;
            drawOne(cx, cy);
        }
    } function loadImageFile(file) {
        return new
            Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => {
                    const img = new Image();
                    img.onload = () => resolve({
                        id: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                        name: file.name,
                        img, w: img.naturalWidth, h: img.naturalHeight
                    });
                    img.onerror = reject;
                    img.src = e.target.result;
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
    }

    async function handleFiles(fileList) {
        const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
        if (!files.length) { toast('Please choose an image file', 'err'); return; }
        for (const f of files) {
            try {
                const entry = await loadImageFile(f);
                state.images.push(entry);
            } catch (e) { console.error(e); }
        }
        state.activeIndex = state.images.length - 1;
        document.getElementById('dropZone').classList.add('loaded');
        document.getElementById('resultsWrap').classList.add('visible');
        renderThumbStrip();
        render();
        updateBatchCount();
    }

    function renderThumbStrip() {
        const dz = document.getElementById('dropZone');
        let strip = document.getElementById('thumbStrip');
        if (!strip) {
            dz.innerHTML = '';
            strip = document.createElement('div');
            strip.className = 'thumb-strip';
            strip.id = 'thumbStrip';
            dz.appendChild(strip);
        }
        strip.innerHTML = `<span class="ts-label"><i class="fa-solid fa-circle-check"></i> ${state.images.length}
            photo${state.images.length > 1 ? 's' : ''} loaded</span>`;
        state.images.forEach((entry, i) => {
            const th = document.createElement('img');
            th.className = 'ts-thumb' + (i === state.activeIndex ? ' active' : '');
            th.src = entry.img.src;
            th.title = entry.name;
            th.onclick = (ev) => { ev.stopPropagation(); state.activeIndex = i; renderThumbStrip(); render(); };
            strip.appendChild(th);
        });
        const addBtn = document.createElement('label');
        addBtn.className = 'ts-add';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i>';
        addBtn.onclick = (ev) => ev.stopPropagation();
        const addInput = document.createElement('input');
        addInput.type = 'file';
        addInput.accept = 'image/*';
        addInput.multiple = true;
        addInput.style.cssText = 'position:absolute;opacity:0;width:0;height:0;';
        addInput.onchange = (ev) => { ev.stopPropagation(); handleFiles(ev.target.files); };
        addBtn.appendChild(addInput);
        strip.appendChild(addBtn);
    }

    function updateBatchCount() {
        const el = document.getElementById('batchCount');
        if (el) el.textContent = state.images.length;
        const list = document.getElementById('batchList');
        if (list) {
            list.innerHTML = state.images.map(e =>
                `<div class="batch-item"><img src="${e.img.src}"><span>${e.name}</span><i class="fa-solid fa-circle-check"></i>
        </div>`
            ).join('');
        }
        document.getElementById('downloadAllBtn').disabled = state.images.length < 2;
    }
    const dropZone = document.getElementById('dropZone'); const
        fileInput = document.getElementById('fileInput');['dragenter', 'dragover'].forEach(evt =>
            dropZone.addEventListener(evt, e => {
                e.preventDefault(); dropZone.classList.add('dragover');
            }));
    ['dragleave', 'drop'].forEach(evt => dropZone.addEventListener(evt, e => {
        e.preventDefault(); dropZone.classList.remove('dragover');
    }));
    dropZone.addEventListener('drop', e => { handleFiles(e.dataTransfer.files); });
    fileInput.addEventListener('change', e => handleFiles(e.target.files));

    function getCanvasPos(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const x = ((clientX - rect.left) / rect.width) * canvas.width;
        const y = ((clientY - rect.top) / rect.height) * canvas.height;
        return { x, y };
    }

    canvas.addEventListener('pointerdown', e => {
        if (state.tile) return;
        dragging = true;
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
        if (!dragging) return;
        const p = getCanvasPos(e.clientX, e.clientY);
        state.posX = Math.min(100, Math.max(0, (p.x / canvas.width) * 100));
        state.posY = Math.min(100, Math.max(0, (p.y / canvas.height) * 100));
        document.querySelectorAll('.pos-cell').forEach(c => c.classList.remove('active'));
        render();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('pointercancel', () => { dragging = false; });

    document.querySelectorAll('.acc-head').forEach(head => {
        head.addEventListener('click', () => {
            head.parentElement.classList.toggle('open');
        });
    });

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.mode = btn.dataset.mode;
            document.getElementById('textControls').style.display = state.mode === 'text' ? 'block' : 'none';
            document.getElementById('logoControls').style.display = state.mode === 'logo' ? 'block' : 'none';
            render();
        });
    });

    const textInput = document.getElementById('wmText');
    textInput.addEventListener('input', () => { state.text = textInput.value; render(); });

    const fontSearch = document.getElementById('fontSearch');
    const fontDropdown = document.getElementById('fontDropdown');
    function buildFontDropdown(filter) {
        const f = (filter || '').toLowerCase();
        let html = '';
        Object.entries(FONT_CATALOGUE).forEach(([cat, fonts]) => {
            const matches = fonts.filter(fn => fn.toLowerCase().includes(f));
            if (!matches.length) return;
            html += `<div class="font-cat-label">${cat}</div>`;
            matches.forEach(fn => {
                html += `<div class="font-opt" data-font="${fn}" style="font-family:'${fn}',cursive">${fn}<span
                    class="fo-tag">Aa</span></div>`;
            });
        });
        fontDropdown.innerHTML = html || '<div class="font-opt">No fonts found</div>';
        fontDropdown.querySelectorAll('.font-opt[data-font]').forEach(opt => {
            opt.addEventListener('click', async () => {
                const fn = opt.dataset.font;
                fontSearch.value = fn;
                state.font = fn;
                fontDropdown.classList.remove('show');
                await ensureFontLoaded(fn);
                render();
            });
            ensureFontLoaded(opt.dataset.font);
        });
    }
    fontSearch.addEventListener('focus', () => {
        buildFontDropdown(fontSearch.value);
        fontDropdown.classList.add('show');
    });
    fontSearch.addEventListener('input', () => {
        buildFontDropdown(fontSearch.value);
        fontDropdown.classList.add('show');
    });
    document.addEventListener('click', e => {
        if (!e.target.closest('.font-search-wrap')) fontDropdown.classList.remove('show');
    });

    document.getElementById('boldBtn').addEventListener('click', function () {
        state.bold = !state.bold; this.classList.toggle('active', state.bold); render();
    });
    document.getElementById('italicBtn').addEventListener('click', function () {
        state.italic = !state.italic; this.classList.toggle('active', state.italic); render();
    });

    const fontSizeRange = document.getElementById('fontSizeRange');
    fontSizeRange.addEventListener('input', () => {
        state.fontSize = +fontSizeRange.value;
        document.getElementById('fontSizeVal').textContent = state.fontSize + '%';
        render();
    });

    const PRESET_COLORS = ['#ffffff', '#000000', '#c0491f', '#3a6e50', '#2855a0', '#b8760a', '#6b3fa0',
        '#ffd700'];
    function buildSwatches(containerId, onPick, activeColor) {
        const el = document.getElementById(containerId);
        el.innerHTML = '';
        PRESET_COLORS.forEach(c => {
            const sw = document.createElement('div');
            sw.className = 'swatch' + (c === activeColor ? ' active' : '');
            sw.style.background = c;
            sw.addEventListener('click', () => { onPick(c); buildSwatches(containerId, onPick, c); });
            el.appendChild(sw);
        });
        const native = document.createElement('input');
        native.type = 'color';
        native.className = 'color-input-native';
        native.value = activeColor;
        native.addEventListener('input', () => onPick(native.value));
        el.appendChild(native);
    }
    buildSwatches('textColorSwatches', c => { state.color = c; render(); }, state.color);
    buildSwatches('outlineColorSwatches', c => { state.outlineColor = c; render(); }, state.outlineColor);
    buildSwatches('logoTintSwatches', c => { state.logoTintColor = c; render(); }, state.logoTintColor);

    const opacityRange = document.getElementById('opacityRange');
    opacityRange.addEventListener('input', () => {
        state.opacity = +opacityRange.value;
        document.getElementById('opacityVal').textContent = state.opacity + '%';
        render();
    });
    const rotationRange = document.getElementById('rotationRange');
    rotationRange.addEventListener('input', () => {
        state.rotation = +rotationRange.value;
        document.getElementById('rotationVal').textContent = state.rotation + '°';
        render();
    });

    document.getElementById('outlineToggle').addEventListener('change', function () {
        state.outline = this.checked;
        document.getElementById('outlineColorRow').style.display = this.checked ? 'block' : 'none';
        render();
    });
    document.getElementById('shadowToggle').addEventListener('change', function () {
        state.shadow = this.checked; render();
    });

    const POS_MAP = {
        tl: [10, 10], tc: [50, 10], tr: [90, 10],
        ml: [10, 50], mc: [50, 50], mr: [90, 50],
        bl: [10, 90], bc: [50, 90], br: [90, 90]
    };
    document.querySelectorAll('.pos-cell').forEach(cell => {
        cell.addEventListener('click', () => {
            document.querySelectorAll('.pos-cell').forEach(c => c.classList.remove('active'));
            cell.classList.add('active');
            const [x, y] = POS_MAP[cell.dataset.pos];
            state.posX = x; state.posY = y;
            render();
        });
    });

    document.getElementById('tileToggle').addEventListener('change', function () {
        state.tile = this.checked;
        document.getElementById('tileSpacingRow').style.display = this.checked ? 'block' : 'none';
        document.getElementById('positionSection').style.opacity = this.checked ? '.4' : '1';
        document.getElementById('positionSection').style.pointerEvents = this.checked ? 'none' : 'auto';
        render();
    });
    const tileSpacingRange = document.getElementById('tileSpacingRange');
    tileSpacingRange.addEventListener('input', () => {
        state.tileSpacing = +tileSpacingRange.value;
        render();
    });

    const logoInput = document.getElementById('logoInput');
    logoInput.addEventListener('change', async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const entry = await loadImageFile(file);
            state.logoImg = entry.img;
            state.logoName = file.name;
            document.getElementById('logoDropArea').style.display = 'none';
            document.getElementById('logoPreviewRow').style.display = 'flex';
            document.getElementById('logoPreviewImg').src = entry.img.src;
            document.getElementById('logoPreviewName').textContent = file.name;
            render();
        } catch (err) { toast('Could not read that logo file', 'err'); }
    });
    document.getElementById('logoRemoveBtn').addEventListener('click', () => {
        state.logoImg = null;
        document.getElementById('logoDropArea').style.display = 'block';
        document.getElementById('logoPreviewRow').style.display = 'none';
        logoInput.value = '';
        render();
    });
    const logoScaleRange = document.getElementById('logoScaleRange');
    logoScaleRange.addEventListener('input', () => {
        state.logoScale = +logoScaleRange.value;
        document.getElementById('logoScaleVal').textContent = state.logoScale + '%';
        render();
    });
    document.getElementById('logoTintToggle').addEventListener('change', function () {
        state.logoTint = this.checked;
        document.getElementById('logoTintRow').style.display = this.checked ? 'block' : 'none';
        render();
    });

    document.querySelectorAll('.preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const preset = chip.dataset.preset;
            if (preset === 'signature') {
                state.font = 'Great Vibes'; fontSearch.value = state.font;
                state.fontSize = 9; fontSizeRange.value = 9; document.getElementById('fontSizeVal').textContent = '9%';
                state.color = '#ffffff'; state.opacity = 85; opacityRange.value = 85;
                document.getElementById('opacityVal').textContent = '85%';
                state.rotation = 0; rotationRange.value = 0; document.getElementById('rotationVal').textContent = '0°';
                state.outline = false; document.getElementById('outlineToggle').checked = false;
                state.tile = false; document.getElementById('tileToggle').checked = false;
                state.posX = 90; state.posY = 90;
            } else if (preset === 'diagonal-stamp') {
                state.font = 'Anton'; fontSearch.value = state.font;
                state.fontSize = 7; fontSizeRange.value = 7; document.getElementById('fontSizeVal').textContent = '7%';
                state.color = '#ffffff'; state.opacity = 35; opacityRange.value = 35;
                document.getElementById('opacityVal').textContent = '35%';
                state.rotation = -30; rotationRange.value = -30; document.getElementById('rotationVal').textContent =
                    '-30°';
                state.outline = false; document.getElementById('outlineToggle').checked = false;
                state.tile = true; document.getElementById('tileToggle').checked = true;
                state.tileSpacing = 260; tileSpacingRange.value = 260;
                document.getElementById('tileSpacingRow').style.display = 'block';
            } else if (preset === 'formal-corner') {
                state.font = 'Cormorant Garamond'; fontSearch.value = state.font;
                state.fontSize = 5; fontSizeRange.value = 5; document.getElementById('fontSizeVal').textContent = '5%';
                state.color = '#ffffff'; state.opacity = 90; opacityRange.value = 90;
                document.getElementById('opacityVal').textContent = '90%';
                state.rotation = 0; rotationRange.value = 0; document.getElementById('rotationVal').textContent = '0°';
                state.outline = true; state.outlineColor = '#000000'; document.getElementById('outlineToggle').checked =
                    true;
                state.tile = false; document.getElementById('tileToggle').checked = false;
                state.posX = 88; state.posY = 92;
            } else if (preset === 'bold-center') {
                state.font = 'Bebas Neue'; fontSearch.value = state.font;
                state.fontSize = 12; fontSizeRange.value = 12; document.getElementById('fontSizeVal').textContent = '12%';
                state.color = '#ffffff'; state.opacity = 55; opacityRange.value = 55;
                document.getElementById('opacityVal').textContent = '55%';
                state.rotation = -15; rotationRange.value = -15; document.getElementById('rotationVal').textContent =
                    '-15°';
                state.outline = false; document.getElementById('outlineToggle').checked = false;
                state.tile = false; document.getElementById('tileToggle').checked = false;
                state.posX = 50; state.posY = 50;
            }
            document.getElementById('outlineColorRow').style.display = state.outline ? 'block' : 'none';
            document.getElementById('positionSection').style.opacity = state.tile ? '.4' : '1';
            document.getElementById('positionSection').style.pointerEvents = state.tile ? 'none' : 'auto';
            document.querySelectorAll('.pos-cell').forEach(c => c.classList.remove('active'));
            ensureFontLoaded(state.font).then(render);
            toast('Style preset applied');
        });
    });

    let zoomLevel = 1;
    document.getElementById('zoomInBtn').addEventListener('click', () => {
        zoomLevel = Math.min(2.5, zoomLevel + 0.25);
        canvas.style.transform = `scale(${zoomLevel})`;
    });
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
        zoomLevel = Math.max(0.4, zoomLevel - 0.25);
        canvas.style.transform = `scale(${zoomLevel})`;
    });
    document.getElementById('zoomResetBtn').addEventListener('click', () => {
        zoomLevel = 1; canvas.style.transform = 'scale(1)';
    });

    document.getElementById('resetAllBtn').addEventListener('click', () => {
        state.text = 'PhotoZone Graphy'; textInput.value = state.text;
        state.font = 'Great Vibes'; fontSearch.value = state.font;
        state.fontSize = 8; fontSizeRange.value = 8; document.getElementById('fontSizeVal').textContent = '8%';
        state.bold = false; document.getElementById('boldBtn').classList.remove('active');
        state.italic = false; document.getElementById('italicBtn').classList.remove('active');
        state.color = '#ffffff'; state.opacity = 70; opacityRange.value = 70;
        document.getElementById('opacityVal').textContent = '70%';
        state.rotation = -18; rotationRange.value = -18; document.getElementById('rotationVal').textContent =
            '-18°';
        state.outline = true; document.getElementById('outlineToggle').checked = true;
        state.outlineColor = '#000000';
        state.shadow = true; document.getElementById('shadowToggle').checked = true;
        state.posX = 50; state.posY = 50;
        state.tile = false; document.getElementById('tileToggle').checked = false;
        document.getElementById('tileSpacingRow').style.display = 'none';
        document.getElementById('outlineColorRow').style.display = 'block';
        document.getElementById('positionSection').style.opacity = '1';
        document.getElementById('positionSection').style.pointerEvents = 'auto';
        document.querySelectorAll('.pos-cell').forEach(c => c.classList.remove('active'));
        buildSwatches('textColorSwatches', c => { state.color = c; render(); }, state.color);
        buildSwatches('outlineColorSwatches', c => { state.outlineColor = c; render(); }, state.outlineColor);
        ensureFontLoaded(state.font).then(render);
        toast('Settings reset');
    });

    document.getElementById('downloadBtn').addEventListener('click', async () => {
        await render();
        const entry = currentImage();
        canvas.toBlob(blob => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            const base = entry.name.replace(/\.[^.]+$/, '');
            a.download = `${base}-watermarked.png`;
            a.click();
            toast('Image downloaded');
        }, 'image/png', 1);
    });

    async function renderImageToBlob(entry) {
        const off = document.createElement('canvas');
        off.width = entry.w; off.height = entry.h;
        const octx = off.getContext('2d');
        octx.drawImage(entry.img, 0, 0, entry.w, entry.h);
        const savedActive = state.activeIndex;
        const idx = state.images.indexOf(entry);
        state.activeIndex = idx;
        const prevCanvasW = canvas.width, prevCanvasH = canvas.height;
        canvas.width = entry.w; canvas.height = entry.h;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(entry.img, 0, 0, canvas.width, canvas.height);
        if (state.mode === 'text' && state.text.trim()) {
            await ensureFontLoaded(state.font);
            drawTextWatermark();
        } else if (state.mode === 'logo' && state.logoImg) {
            drawLogoWatermark();
        }
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png', 1));
        state.activeIndex = savedActive;
        return blob;
    }

    document.getElementById('downloadAllBtn').addEventListener('click', async () => {
        if (state.images.length < 2) return; toast('Preparing your download…'); try {
            (store - only, no compression) so we don't need an external library const parts=[]; let offset=0; const
    central = []; const encoder = new TextEncoder(); function crc32(buf) {
        let c, crc = 0xFFFFFFFF; for (let i = 0;
            i < buf.length; i++) {
            c = (crc ^ buf[i]) & 0xFF; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >
                >> 1)) : (c >>> 1);
            crc = (crc >>> 8) ^ c;
        }
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    for (const entry of state.images) {
        const blob = await renderImageToBlob(entry);
        const buf = new Uint8Array(await blob.arrayBuffer());
        const base = entry.name.replace(/\.[^.]+$/, '');
        const filename = `${base}-watermarked.png`;
        const nameBytes = encoder.encode(filename);
        const crc = crc32(buf);

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const dv = new DataView(localHeader.buffer);
        dv.setUint32(0, 0x04034b50, true);
        dv.setUint16(4, 20, true);
        dv.setUint16(6, 0, true);
        dv.setUint16(8, 0, true);
        dv.setUint16(10, 0, true);
        dv.setUint16(12, 0, true);
        dv.setUint32(14, crc, true);
        dv.setUint32(18, buf.length, true);
        dv.setUint32(22, buf.length, true);
        dv.setUint16(26, nameBytes.length, true);
        dv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        parts.push(localHeader, buf);

        central.push({ nameBytes, crc, size: buf.length, offset });
        offset += localHeader.length + buf.length;
    }

    const centralParts = [];
    let centralSize = 0;
    for (const c of central) {
        const ch = new Uint8Array(46 + c.nameBytes.length);
        const dv = new DataView(ch.buffer);
        dv.setUint32(0, 0x02014b50, true);
        dv.setUint16(4, 20, true);
        dv.setUint16(6, 20, true);
        dv.setUint16(8, 0, true);
        dv.setUint16(10, 0, true);
        dv.setUint16(12, 0, true);
        dv.setUint16(14, 0, true);
        dv.setUint32(16, c.crc, true);
        dv.setUint32(20, c.size, true);
        dv.setUint32(24, c.size, true);
        dv.setUint16(28, c.nameBytes.length, true);
        dv.setUint16(30, 0, true);
        dv.setUint16(32, 0, true);
        dv.setUint16(34, 0, true);
        dv.setUint16(36, 0, true);
        dv.setUint32(38, 0, true);
        dv.setUint32(42, c.offset, true);
        ch.set(c.nameBytes, 46);
        centralParts.push(ch);
        centralSize += ch.length;
    }

    const end = new Uint8Array(22);
    const edv = new DataView(end.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, central.length, true);
    edv.setUint16(10, central.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    const zipBlob = new Blob([...parts, ...centralParts, end], { type: 'application/zip' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = 'photozonegraphy-watermarked.zip';
    a.click();
    toast(`Downloaded ${state.images.length} watermarked photos`);
} catch (e) {
    console.error(e);
    toast('Something went wrong preparing the ZIP', 'err');
}
                });

document.getElementById('clearAllBtn').addEventListener('click', () => {
    state.images = [];
    state.activeIndex = 0;
    document.getElementById('resultsWrap').classList.remove('visible');
    dropZone.classList.remove('loaded');
    dropZone.innerHTML = `
                <input type="file" id="fileInput" accept="image/jpeg,image/png,image/webp" multiple />
                <div class="dz-icon"><i class="fa-solid fa-stamp"></i></div>
                <div class="dz-title">Drop photos to add your watermark</div>
                <div class="dz-sub">or click to browse · free, instant, no upload · batch multiple photos at once</div>
                <div class="dz-formats"><span class="dz-fmt">JPG</span><span class="dz-fmt">PNG</span><span
                        class="dz-fmt">WebP</span></div>`;
    document.getElementById('fileInput').addEventListener('change', e => handleFiles(e.target.files));
    toast('Cleared all photos');
});

document.getElementById('fontSearch').value = state.font;
ensureFontLoaded(state.font);
ensureFontLoaded('Anton');
ensureFontLoaded('Cormorant Garamond');
ensureFontLoaded('Bebas Neue');
const revealEls = document.querySelectorAll('[data-r]');
const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
}, { threshold: 0.1 });
revealEls.forEach(el => io.observe(el));

window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
    const bar = document.getElementById('readProgress');
    if (bar) bar.style.width = pct + '%';
});

                }) ();
