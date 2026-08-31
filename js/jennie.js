/* ============================================================
   JENNIEAI — GenSoki Model Hub
   Dot-face intelligence visualization + interactive chart suite.

   SIZING ARCHITECTURE (fixes the "charts breaking out of cards" bug):
   Every chart canvas sits inside a fixed-height wrapper (.chart-box or
   .face-canvas-box/.face-canvas-frame). That wrapper's rendered
   getBoundingClientRect() is the ONLY source of truth for canvas pixel
   dimensions — never the canvas element's own attributes, never CSS
   percentage heights on the canvas itself. sizeCanvas() below is called
   before every single draw, so a canvas can never drift out of sync
   with its container.
============================================================ */

(function () {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);

    /* ============================================================
       SHARED: size a canvas to exactly fill its wrapper, in device
       pixels, and return the CSS-pixel width/height + context.
    ============================================================ */
    function sizeCanvas(canvas, wrapper) {
        const rect = (wrapper || canvas).getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        canvas.width = Math.floor(w * DPR);
        canvas.height = Math.floor(h * DPR);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        return { ctx, w, h };
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function hexToRgba(hex, alpha) {
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return `rgba(${r},${g},${b},${alpha})`;
    }

    function debounce(fn, ms) {
        let t;
        return function (...args) {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), ms);
        };
    }

    function cssVar(name, fallback) {
        const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return v || fallback;
    }

    /* ============================================================
       MODEL DATA
    ============================================================ */
    const MODELS = [
        {
            key: 'alt', name: 'GenSoki Yleinen', short: 'Yleinen',
            values: { vision: 88, spatial: 62, creative: 55, reasoning: 63, efficiency: 91 },
            cost: 0.60, status: 'available'
        },
        {
            key: 'exp', name: 'GenSoki Expendro', short: 'Expendro',
            values: { vision: 98, spatial: 97, creative: 70, reasoning: 76, efficiency: 70 },
            cost: 1.80, status: 'soon'
        },
        {
            key: 'poe', name: 'GenSoki Poetro', short: 'Poetro',
            values: { vision: 76, spatial: 55, creative: 98, reasoning: 78, efficiency: 82 },
            cost: 1.20, status: 'soon'
        },
        {
            key: 'gen', name: 'GenSoki Yleinen General', short: 'Yleinen Gen.',
            values: { vision: 72, spatial: 48, creative: 70, reasoning: 92, efficiency: 94 },
            cost: 0.40, status: 'soon'
        },
        {
            key: 'ele', name: 'GenSoki Elemzés', short: 'Elemzés',
            values: { vision: 74, spatial: 60, creative: 62, reasoning: 91, efficiency: 82 },
            cost: 1.00, status: 'soon'
        }
    ];

    const CAPABILITY_KEYS = ['vision', 'spatial', 'creative', 'reasoning', 'efficiency'];
    const CAPABILITY_LABELS = {
        vision: 'Visual understanding',
        spatial: 'Spatial reasoning',
        creative: 'Creative generation',
        reasoning: 'General reasoning',
        efficiency: 'Task efficiency'
    };
    function shortLabel(k) {
        return { vision: 'Vision', spatial: 'Spatial', creative: 'Creative', reasoning: 'Reasoning', efficiency: 'Efficiency' }[k] || k;
    }

    function powerScore(model) {
        const v = model.values;
        return Math.round((v.vision + v.spatial + v.creative + v.reasoning + v.efficiency) / 5);
    }

    // The five models cluster within a narrow raw-score band, so visual
    // clarity is normalized against the model set's own min/max rather than
    // the absolute 0-100 scale — otherwise every face would look nearly
    // identical. The displayed number is always the honest raw score.
    const ALL_POWERS = MODELS.map(powerScore);
    const POWER_MIN = Math.min(...ALL_POWERS);
    const POWER_MAX = Math.max(...ALL_POWERS);
    function visualPower(model) {
        const raw = powerScore(model);
        if (POWER_MAX === POWER_MIN) return 1;
        const normalized = (raw - POWER_MIN) / (POWER_MAX - POWER_MIN);
        return 0.22 + normalized * 0.78;
    }

    /* ============================================================
       DOT-FACE ENGINE
       Procedurally generated, symmetric, abstract face — not based on
       any real photo or person. More detailed than before: adds ears,
       cheek/temple contour, nose-wing shading, and iris highlights.
    ============================================================ */

    function mulberry32(seed) {
        return function () {
            seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function buildFaceTemplate(rng) {
        const pts = [];
        const headCx = 0.5, headCy = 0.50, headRx = 0.29, headRy = 0.365;

        // Head outline
        for (let i = 0; i < 100; i++) {
            const t = (i / 100) * Math.PI * 2;
            const taper = t > Math.PI * 0.12 && t < Math.PI * 0.88 ? 0.91 : 1;
            pts.push({
                x: headCx + Math.cos(t) * headRx * taper,
                y: headCy + Math.sin(t) * headRy,
                region: 'head', importance: 0.32
            });
        }

        // Head volume fill
        for (let i = 0; i < 50; i++) {
            const a = rng() * Math.PI * 2;
            const r = Math.sqrt(rng()) * 0.82;
            pts.push({
                x: headCx + Math.cos(a) * headRx * r * 0.9,
                y: headCy + Math.sin(a) * headRy * r * 0.9,
                region: 'fill', importance: 0.13
            });
        }

        // Ears
        [-1, 1].forEach(side => {
            const ex = headCx + side * headRx * 0.97, ey = headCy - 0.01;
            for (let i = 0; i < 10; i++) {
                const t = (i / 9) * Math.PI * 2;
                pts.push({
                    x: ex + Math.cos(t) * 0.026 * side,
                    y: ey + Math.sin(t) * 0.045,
                    region: 'ear', importance: 0.4
                });
            }
        });

        // Cheek / temple contour shading (subtle, low importance so it only
        // shows up clearly on higher-power faces)
        [-1, 1].forEach(side => {
            for (let i = 0; i < 9; i++) {
                const t = i / 8;
                pts.push({
                    x: headCx + side * (0.19 + t * 0.03),
                    y: 0.50 + t * 0.16,
                    region: 'cheek', importance: 0.22
                });
            }
        });

        // Eyebrows
        [-1, 1].forEach(side => {
            for (let i = 0; i < 9; i++) {
                const t = i / 8;
                pts.push({
                    x: 0.5 + side * (0.095 + t * 0.095),
                    y: 0.392 - Math.sin(t * Math.PI) * 0.013,
                    region: 'brow', importance: 0.7
                });
            }
        });

        // Eyes — socket ring, iris, pupil, highlight
        [-1, 1].forEach(side => {
            const ex = 0.5 + side * 0.145, ey = 0.435;
            for (let i = 0; i < 14; i++) {
                const t = (i / 14) * Math.PI * 2;
                pts.push({ x: ex + Math.cos(t) * 0.05, y: ey + Math.sin(t) * 0.029, region: 'eye', importance: 0.92 });
            }
            for (let i = 0; i < 6; i++) {
                const t = (i / 6) * Math.PI * 2;
                pts.push({ x: ex + Math.cos(t) * 0.021, y: ey + Math.sin(t) * 0.021, region: 'iris', importance: 0.97 });
            }
            pts.push({ x: ex, y: ey, region: 'pupil', importance: 1 });
            pts.push({ x: ex + 0.008, y: ey - 0.008, region: 'highlight', importance: 1 });
        });

        // Nose — bridge, wings, base shading
        for (let i = 0; i < 11; i++) {
            const t = i / 10;
            pts.push({ x: 0.5 + (rng() - 0.5) * 0.005, y: 0.435 + t * 0.15, region: 'nose', importance: 0.58 });
        }
        [-1, 1].forEach(side => {
            for (let i = 0; i < 6; i++) {
                const t = i / 5;
                pts.push({
                    x: 0.5 + side * (0.018 + t * 0.028),
                    y: 0.575 + t * 0.02,
                    region: 'nose', importance: 0.5
                });
            }
        });

        // Mouth
        for (let i = 0; i < 18; i++) {
            const t = i / 17;
            const x = 0.5 + (t - 0.5) * 0.20;
            const curve = Math.sin(t * Math.PI) * 0.024;
            pts.push({ x, y: 0.735 + curve, region: 'mouth', importance: 0.85 });
        }
        // subtle lower-lip shadow
        for (let i = 0; i < 10; i++) {
            const t = i / 9;
            const x = 0.5 + (t - 0.5) * 0.13;
            pts.push({ x, y: 0.752 + Math.sin(t * Math.PI) * 0.012, region: 'mouth', importance: 0.35 });
        }

        // Jawline detail
        for (let i = 0; i < 22; i++) {
            const t = (i / 21) * Math.PI;
            pts.push({
                x: headCx + Math.cos(Math.PI + t) * headRx * 0.87,
                y: headCy + 0.105 + Math.sin(t) * headRy * 0.42,
                region: 'jaw', importance: 0.42
            });
        }

        return pts;
    }

    // Per-canvas render state, so hover animation can be looped independently
    // for every face on the page without interfering with the others.
    const faceStates = new WeakMap();

    function renderFace(canvas, model, opts) {
        opts = opts || {};
        const wrapper = opts.wrapper || canvas.parentElement;
        const rawPower = powerScore(model);
        const seed = model.key.split('').reduce((a, c) => a + c.charCodeAt(0), rawPower * 7919);

        const { ctx, w, h } = sizeCanvas(canvas, wrapper);
        const size = Math.min(w, h);
        const offsetX = (w - size) / 2, offsetY = (h - size) / 2;

        const rng = mulberry32(seed);
        const template = buildFaceTemplate(rng);

        const p = visualPower(model);
        const survivalFloor = 0.35 + p * 0.6;
        const restJitter = (1 - p) * 0.045 + 0.003;
        const baseDot = opts.baseDot || (size * 0.0072);
        const accent = opts.color || cssVar('--accent', '#4D5FE3');

        const rng2 = mulberry32(seed + 1);
        const visiblePoints = template.filter(pt => {
            const threshold = 1 - survivalFloor;
            return rng2() > threshold * (1.05 - pt.importance);
        }).map(pt => ({
            ...pt,
            jx: (rng2() - 0.5) * restJitter,
            jy: (rng2() - 0.5) * restJitter,
            r: baseDot * (0.7 + pt.importance * 0.6) * (0.85 + rng2() * 0.3),
            alpha: Math.min(0.95, 0.34 + pt.importance * 0.45 + p * 0.14),
            hoverSeed: rng2() * Math.PI * 2
        }));

        const state = { canvas, ctx, w, h, size, offsetX, offsetY, points: visiblePoints, hover: 0, animT: 0 };
        faceStates.set(canvas, state);

        function draw(revealProgress, hoverAmount, time) {
            ctx.clearRect(0, 0, w, h);
            const n = Math.floor(state.points.length * revealProgress);
            for (let i = 0; i < n; i++) {
                const pt = state.points[i];
                let dx = pt.jx, dy = pt.jy;
                if (hoverAmount > 0) {
                    // gentle organic drift while hovered — each dot orbits a
                    // little around its resting position, phase-shifted per dot
                    const driftAmt = 0.014 * hoverAmount;
                    dx += Math.sin(time * 1.6 + pt.hoverSeed) * driftAmt;
                    dy += Math.cos(time * 1.3 + pt.hoverSeed * 1.7) * driftAmt;
                }
                const x = offsetX + (pt.x + dx) * size;
                const y = offsetY + (pt.y + dy) * size;
                ctx.beginPath();
                ctx.arc(x, y, pt.r, 0, Math.PI * 2);
                ctx.fillStyle = hexToRgba(accent, pt.alpha);
                ctx.fill();
            }
        }

        state.draw = draw;

        if (reducedMotion || opts.instant) {
            draw(1, 0, 0);
        } else {
            const duration = opts.duration || 1300;
            const start = performance.now();
            (function revealFrame(now) {
                const t = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                draw(eased, 0, 0);
                if (t < 1) requestAnimationFrame(revealFrame);
                else startIdleLoop(state);
            })(start);
        }

        return { power: rawPower, state };
    }

    // A single shared rAF loop drives hover-motion redraws for every face
    // currently being hovered, rather than one loop per canvas.
    const hoveredStates = new Set();
    let idleLoopRunning = false;
    function startIdleLoop() {
        if (idleLoopRunning || reducedMotion) return;
        idleLoopRunning = true;
        const t0 = performance.now();
        function loop(now) {
            const time = (now - t0) / 1000;
            hoveredStates.forEach(state => {
                state.hover += (state.hoverTarget - state.hover) * 0.12;
                if (state.hover > 0.002 || state.hoverTarget > 0) {
                    state.draw(1, state.hover, time);
                }
            });
            requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
    }

    function attachFaceHover(canvas) {
        canvas.addEventListener('mouseenter', () => {
            const state = faceStates.get(canvas);
            if (!state) return;
            state.hoverTarget = 1;
            hoveredStates.add(state);
            startIdleLoop();
        });
        canvas.addEventListener('mouseleave', () => {
            const state = faceStates.get(canvas);
            if (!state) return;
            state.hoverTarget = 0;
            // keep animating briefly so it eases back to rest, then stop
            setTimeout(() => {
                if (state.hover < 0.01) hoveredStates.delete(state);
            }, 900);
        });
    }

    /* ── Hero face: highest-power model ── */
    const heroCanvas = document.getElementById('heroFace');
    if (heroCanvas) {
        const heroModel = MODELS.reduce((a, b) => (powerScore(b) > powerScore(a) ? b : a));
        renderFace(heroCanvas, heroModel, { duration: 2000 });
        attachFaceHover(heroCanvas);

        window.addEventListener('resize', debounce(() => {
            renderFace(heroCanvas, heroModel, { instant: true });
        }, 200), { passive: true });
    }

    /* ============================================================
       MODEL OUTPUT COMPARISON — placeholder data structure.
       Replace `image` with a real URL and fill in each model's `output`
       text per prompt variant. Add more entries to `prompts` freely —
       the UI (tabs, grid, A/B pickers) is fully data-driven from this.
    ============================================================ */
    const COMPARISON = {
        image: '', // e.g. 'https://cdn.photozonegraphy.com/img/compare-sample.jpg'
        prompts: [
            {
                key: 'alt',
                label: 'Alt text',
                text: 'Describe this image in one concise sentence suitable for alt text.',
                outputs: {
                    alt: 'Replace with GenSoki Yleinen\u2019s real output for this prompt.',
                    exp: 'Replace with GenSoki Expendro\u2019s real output for this prompt.',
                    poe: 'Replace with GenSoki Poetro\u2019s real output for this prompt.',
                    gen: 'Replace with GenSoki Yleinen General\u2019s real output for this prompt.',
                    ele: 'Replace with GenSoki Elemz\u00e9s\u2019s real output for this prompt.'
                }
            },
            {
                key: 'detailed',
                label: 'Detailed description',
                text: 'Describe this image in detail, including composition, lighting and spatial layout.',
                outputs: {
                    alt: 'Replace with GenSoki Yleinen\u2019s real output for this prompt.',
                    exp: 'Replace with GenSoki Expendro\u2019s real output for this prompt.',
                    poe: 'Replace with GenSoki Poetro\u2019s real output for this prompt.',
                    gen: 'Replace with GenSoki Yleinen General\u2019s real output for this prompt.',
                    ele: 'Replace with GenSoki Elemz\u00e9s\u2019s real output for this prompt.'
                }
            },
            {
                key: 'creative',
                label: 'Creative caption',
                text: 'Write a short, evocative caption for this image, as if for a gallery exhibition.',
                outputs: {
                    alt: 'Replace with GenSoki Yleinen\u2019s real output for this prompt.',
                    exp: 'Replace with GenSoki Expendro\u2019s real output for this prompt.',
                    poe: 'Replace with GenSoki Poetro\u2019s real output for this prompt.',
                    gen: 'Replace with GenSoki Yleinen General\u2019s real output for this prompt.',
                    ele: 'Replace with GenSoki Elemz\u00e9s\u2019s real output for this prompt.'
                }
            }
        ]
    };

    const compareImageFrame = document.getElementById('compareImageFrame');
    const compareImage = document.getElementById('compareImage');
    const promptTabs = document.getElementById('promptTabs');
    const promptText = document.getElementById('promptText');
    const compareGrid = document.getElementById('compareGrid');
    const compareAB = document.getElementById('compareAB');
    const compareModelA = document.getElementById('compareModelA');
    const compareModelB = document.getElementById('compareModelB');
    const compareOutputA = document.getElementById('compareOutputA');
    const compareOutputB = document.getElementById('compareOutputB');

    let activePromptKey = COMPARISON.prompts[0] ? COMPARISON.prompts[0].key : null;

    // Weakest / strongest model, by raw power score — used as the default
    // A/B pair on narrow screens.
    const WEAKEST_MODEL = MODELS.reduce((a, b) => (powerScore(b) < powerScore(a) ? b : a));
    const STRONGEST_MODEL = MODELS.reduce((a, b) => (powerScore(b) > powerScore(a) ? b : a));

    function activePrompt() {
        return COMPARISON.prompts.find(p => p.key === activePromptKey) || COMPARISON.prompts[0];
    }

    function renderComparisonImage() {
        if (!compareImage) return;
        if (COMPARISON.image) {
            compareImage.src = COMPARISON.image;
            compareImage.alt = 'Comparison source image';
            if (compareImageFrame) compareImageFrame.querySelector('.compare-image-badge')?.remove();
        }
        // If no image is set yet, the frame shows its dashed placeholder
        // styling with the "Placeholder image" badge (see CSS) and the
        // <img> stays hidden via the CSS attribute selector.
    }

    function renderPromptTabs() {
        if (!promptTabs) return;
        promptTabs.innerHTML = COMPARISON.prompts.map(p => `
            <button type="button" class="prompt-tab ${p.key === activePromptKey ? 'act' : ''}" data-prompt="${p.key}">${p.label}</button>
        `).join('');
        promptTabs.querySelectorAll('.prompt-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                activePromptKey = btn.dataset.prompt;
                renderPromptTabs();
                renderPromptText();
                renderCompareGrid();
                renderCompareAB();
            });
        });
    }

    function renderPromptText() {
        if (!promptText) return;
        promptText.textContent = activePrompt() ? activePrompt().text : '';
    }

    function renderCompareGrid() {
        if (!compareGrid) return;
        const prompt = activePrompt();
        if (!prompt) { compareGrid.innerHTML = ''; return; }
        compareGrid.innerHTML = MODELS.map(model => {
            const isBest = model.key === STRONGEST_MODEL.key;
            return `
                <div class="compare-output-card ${isBest ? 'is-best' : ''}">
                    <div class="compare-output-head">
                        <span class="compare-output-name">${model.short}</span>
                        <span class="compare-output-score">${powerScore(model)}</span>
                    </div>
                    <div class="compare-output-text">${prompt.outputs[model.key] || 'No output set for this model yet.'}</div>
                </div>
            `;
        }).join('');
    }

    function renderCompareAB() {
        if (!compareModelA || !compareModelB) return;
        const prompt = activePrompt();
        const modelA = MODELS.find(m => m.key === compareModelA.value) || WEAKEST_MODEL;
        const modelB = MODELS.find(m => m.key === compareModelB.value) || STRONGEST_MODEL;

        [{ el: compareOutputA, model: modelA }, { el: compareOutputB, model: modelB }].forEach(({ el, model }) => {
            if (!el || !prompt) return;
            el.innerHTML = `
                <div class="compare-output-head">
                    <span class="compare-output-name">${model.short}</span>
                    <span class="compare-output-score">${powerScore(model)}</span>
                </div>
                <div class="compare-output-text">${prompt.outputs[model.key] || 'No output set for this model yet.'}</div>
            `;
        });
    }

    if (compareModelA && compareModelB) {
        const optionsHtml = MODELS.map(m => `<option value="${m.key}">${m.name}</option>`).join('');
        compareModelA.innerHTML = optionsHtml;
        compareModelB.innerHTML = optionsHtml;
        compareModelA.value = WEAKEST_MODEL.key;
        compareModelB.value = STRONGEST_MODEL.key;
        compareModelA.addEventListener('change', renderCompareAB);
        compareModelB.addEventListener('change', renderCompareAB);
    }

    if (compareGrid || compareAB) {
        renderComparisonImage();
        renderPromptTabs();
        renderPromptText();
        renderCompareGrid();
        renderCompareAB();
    }

    /* ============================================================
       SCROLL REVEAL
    ============================================================ */
    const revealSections = document.querySelectorAll('section');
    if (!reducedMotion && 'IntersectionObserver' in window) {
        const revealIO = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                    revealIO.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
        revealSections.forEach(s => revealIO.observe(s));
    } else {
        revealSections.forEach(s => s.classList.add('in-view'));
    }

    /* ============================================================
       SHARED TOOLTIP HELPER
    ============================================================ */
    function setupTooltip(tooltipEl) {
        function show(x, y, title, value) {
            tooltipEl.innerHTML = `<div class="tt-title">${title}</div><div class="tt-value">${value}</div>`;
            tooltipEl.style.left = x + 'px';
            tooltipEl.style.top = y + 'px';
            tooltipEl.classList.add('show');
        }
        function hide() { tooltipEl.classList.remove('show'); }
        return { show, hide };
    }

    /* ============================================================
       CAPABILITY BARS
    ============================================================ */
    const barMetricsEl = document.getElementById('barMetrics');
    const modelSelect = document.getElementById('modelSelect');

    function renderBars(model) {
        if (!barMetricsEl) return;
        barMetricsEl.innerHTML = CAPABILITY_KEYS.map(k => `
            <div class="metric">
                <div class="metric-header">
                    <span>${CAPABILITY_LABELS[k]}</span>
                    <span>${model.values[k]}</span>
                </div>
                <div class="bar"><div class="bar-fill" style="width:0%" data-target="${model.values[k]}"></div></div>
            </div>
        `).join('');
        requestAnimationFrame(() => {
            barMetricsEl.querySelectorAll('.bar-fill').forEach(el => {
                el.style.width = el.dataset.target + '%';
            });
        });
    }

    if (modelSelect) {
        modelSelect.innerHTML = MODELS.map(m => `<option value="${m.key}">${m.name}</option>`).join('');
        modelSelect.addEventListener('change', e => {
            const model = MODELS.find(m => m.key === e.target.value);
            renderBars(model);
            drawRadar(model);
        });
        renderBars(MODELS[0]);
    }

    /* ============================================================
       RADAR CHART
    ============================================================ */
    const radarCanvas = document.getElementById('radarCanvas');
    const radarTooltip = document.getElementById('radarTooltip');
    let radarVertices = [];

    function drawRadar(model) {
        if (!radarCanvas) return;
        const { ctx, w, h } = sizeCanvas(radarCanvas, radarCanvas.parentElement);
        ctx.clearRect(0, 0, w, h);

        const cx = w / 2, cy = h / 2;
        const maxR = Math.min(w, h) * 0.32;
        const n = CAPABILITY_KEYS.length;
        const angleFor = i => -Math.PI / 2 + (i / n) * Math.PI * 2;

        [0.25, 0.5, 0.75, 1].forEach(f => {
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const a = angleFor(i % n);
                const x = cx + Math.cos(a) * maxR * f;
                const y = cy + Math.sin(a) * maxR * f;
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = f === 1 ? 'rgba(122,117,106,.28)' : 'rgba(122,117,106,.13)';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        for (let i = 0; i < n; i++) {
            const a = angleFor(i);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
            ctx.strokeStyle = 'rgba(122,117,106,.15)';
            ctx.stroke();
        }

        radarVertices = [];
        ctx.beginPath();
        CAPABILITY_KEYS.forEach((k, i) => {
            const val = model.values[k] / 100;
            const a = angleFor(i);
            const x = cx + Math.cos(a) * maxR * val;
            const y = cy + Math.sin(a) * maxR * val;
            radarVertices.push({ x, y, key: k, value: model.values[k] });
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(77,95,227,.14)';
        ctx.fill();
        ctx.strokeStyle = '#4D5FE3';
        ctx.lineWidth = 2;
        ctx.stroke();

        radarVertices.forEach((v, i) => {
            ctx.beginPath();
            ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#4D5FE3';
            ctx.lineWidth = 2;
            ctx.stroke();

            const a = angleFor(i);
            const lx = cx + Math.cos(a) * (maxR + 22);
            const ly = cy + Math.sin(a) * (maxR + 22);
            ctx.font = '600 10px DM Sans, sans-serif';
            ctx.fillStyle = 'rgba(122,117,106,.95)';
            ctx.textAlign = Math.cos(a) > 0.3 ? 'left' : (Math.cos(a) < -0.3 ? 'right' : 'center');
            ctx.textBaseline = Math.sin(a) > 0.3 ? 'top' : (Math.sin(a) < -0.3 ? 'bottom' : 'middle');
            ctx.fillText(shortLabel(v.key), lx, ly);
        });
    }

    if (radarCanvas && radarTooltip) {
        const tt = setupTooltip(radarTooltip);
        radarCanvas.style.cursor = 'crosshair';
        radarCanvas.addEventListener('mousemove', e => {
            const rect = radarCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            let hit = null;
            for (const v of radarVertices) {
                if (Math.hypot(mx - v.x, my - v.y) < 13) { hit = v; break; }
            }
            if (hit) {
                tt.show(hit.x, hit.y, CAPABILITY_LABELS[hit.key], hit.value + ' / 100');
                radarCanvas.style.cursor = 'pointer';
            } else {
                tt.hide();
                radarCanvas.style.cursor = 'crosshair';
            }
        });
        radarCanvas.addEventListener('mouseleave', () => tt.hide());
        drawRadar(MODELS[0]);
        window.addEventListener('resize', debounce(() => drawRadar(modelSelect ? MODELS.find(m => m.key === modelSelect.value) || MODELS[0] : MODELS[0]), 200));
    }

    /* ============================================================
       HEATMAP
    ============================================================ */
    const heatmapCanvas = document.getElementById('heatmapCanvas');
    const heatmapTooltip = document.getElementById('heatmapTooltip');
    let heatCells = [];

    function drawHeatmap() {
        if (!heatmapCanvas) return;
        const wrapper = heatmapCanvas.parentElement;
        const wrapRect = wrapper.getBoundingClientRect();
        const w = Math.max(640, wrapRect.width);
        const { ctx, h } = sizeCanvasFixedWidth(heatmapCanvas, wrapper, w);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 130, padTop = 32, padRight = 20, padBottom = 10;
        const gridW = w - padLeft - padRight;
        const gridH = h - padTop - padBottom;
        const cols = CAPABILITY_KEYS.length;
        const rows = MODELS.length;
        const cellW = gridW / cols;
        const cellH = gridH / rows;

        ctx.font = '600 10px DM Sans, sans-serif';
        ctx.fillStyle = 'rgba(122,117,106,.9)';
        ctx.textAlign = 'center';
        CAPABILITY_KEYS.forEach((k, c) => {
            ctx.fillText(shortLabel(k), padLeft + c * cellW + cellW / 2, padTop - 12);
        });

        heatCells = [];
        MODELS.forEach((model, r) => {
            ctx.font = '600 10.5px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(28,27,24,.88)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(model.short, padLeft - 14, padTop + r * cellH + cellH / 2);

            CAPABILITY_KEYS.forEach((k, c) => {
                const val = model.values[k];
                const x = padLeft + c * cellW;
                const y = padTop + r * cellH;
                const t = val / 100;
                roundRect(ctx, x + 3, y + 3, cellW - 6, cellH - 6, 8);
                ctx.fillStyle = `rgba(77,95,227,${0.08 + t * 0.72})`;
                ctx.fill();

                ctx.font = '600 10px JetBrains Mono, monospace';
                ctx.fillStyle = t > 0.55 ? 'rgba(255,255,255,.95)' : 'rgba(28,27,24,.65)';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(val, x + cellW / 2, y + cellH / 2);

                heatCells.push({ x, y, w: cellW, h: cellH, model, key: k, val });
            });
        });
    }

    // Heatmap needs a minimum pixel width (it scrolls horizontally on
    // narrow screens) so it uses a slightly different sizing call that
    // fixes the CSS width explicitly rather than reading it back.
    function sizeCanvasFixedWidth(canvas, wrapper, cssWidth) {
        const rect = wrapper.getBoundingClientRect();
        const h = Math.max(1, Math.round(rect.height));
        canvas.style.width = cssWidth + 'px';
        canvas.width = Math.floor(cssWidth * DPR);
        canvas.height = Math.floor(h * DPR);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        return { ctx, w: cssWidth, h };
    }

    if (heatmapCanvas && heatmapTooltip) {
        const tt = setupTooltip(heatmapTooltip);
        heatmapCanvas.style.cursor = 'crosshair';
        heatmapCanvas.addEventListener('mousemove', e => {
            const rect = heatmapCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            const hit = heatCells.find(c => mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h);
            if (hit) {
                tt.show(mx, my - 6, `${hit.model.short} · ${CAPABILITY_LABELS[hit.key]}`, hit.val + ' / 100');
            } else {
                tt.hide();
            }
        });
        heatmapCanvas.addEventListener('mouseleave', () => tt.hide());
        drawHeatmap();
        window.addEventListener('resize', debounce(drawHeatmap, 200));
    }

    /* ============================================================
       TOKEN COST COMPARISON
    ============================================================ */
    const costCanvas = document.getElementById('costCanvas');
    const costTooltip = document.getElementById('costTooltip');
    let costBars = [];

    function drawCostChart() {
        if (!costCanvas) return;
        const { ctx, w, h } = sizeCanvas(costCanvas, costCanvas.parentElement);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 128, padRight = 66, padTop = 10, padBottom = 10;
        const gridW = w - padLeft - padRight;
        const rowH = (h - padTop - padBottom) / MODELS.length;
        const maxCost = Math.max(...MODELS.map(m => m.cost)) * 1.15;

        costBars = [];
        MODELS.forEach((model, i) => {
            const y = padTop + i * rowH;
            const barH = rowH * 0.5;
            const barY = y + (rowH - barH) / 2;
            const barW = (model.cost / maxCost) * gridW;

            ctx.font = '600 11px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(28,27,24,.88)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(model.short, padLeft - 14, y + rowH / 2);

            const grad = ctx.createLinearGradient(padLeft, 0, padLeft + barW, 0);
            grad.addColorStop(0, '#4D5FE3');
            grad.addColorStop(1, '#7B6FEB');
            roundRect(ctx, padLeft, barY, Math.max(barW, 4), barH, 7);
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.font = '600 11px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(28,27,24,.82)';
            ctx.textAlign = 'left';
            ctx.fillText('$' + model.cost.toFixed(2), padLeft + barW + 10, y + rowH / 2);

            costBars.push({ x: padLeft, y: barY, w: Math.max(barW, 4), h: barH, model });
        });
    }

    if (costCanvas && costTooltip) {
        const tt = setupTooltip(costTooltip);
        costCanvas.style.cursor = 'crosshair';
        costCanvas.addEventListener('mousemove', e => {
            const rect = costCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            const hit = costBars.find(b => mx >= b.x && mx <= b.x + b.w + 60 && my >= b.y - 4 && my <= b.y + b.h + 4);
            if (hit) {
                tt.show(mx, my - 6, hit.model.name, '$' + hit.model.cost.toFixed(2) + ' / 1M tokens (est.)');
            } else {
                tt.hide();
            }
        });
        costCanvas.addEventListener('mouseleave', () => tt.hide());
        drawCostChart();
        window.addEventListener('resize', debounce(drawCostChart, 200));
    }

    /* ── Pricing cards ── */
    const pricingCardsEl = document.getElementById('pricingCards');
    if (pricingCardsEl) {
        pricingCardsEl.innerHTML = MODELS.map(m => `
            <div class="price-card">
                <div>
                    <div class="price-name">${m.short.toUpperCase()}</div>
                    <div class="price-note">per 1M tokens · estimate</div>
                </div>
                <div class="price">$${m.cost.toFixed(2)}</div>
            </div>
        `).join('');
    }

    /* ============================================================
       ROADMAP TIMELINE
    ============================================================ */
    const PHASES = [
        { label: 'Phase 01 · Accessibility', model: 'Yleinen', progress: 100, status: 'Live' },
        { label: 'Phase 02 · Visual intelligence', model: 'Expendro', progress: 35, status: 'In progress' },
        { label: 'Phase 03 · Creative intelligence', model: 'Poetro', progress: 10, status: 'Planned' },
        { label: 'Phase 04 · General intelligence', model: 'Yleinen General', progress: 5, status: 'Planned' },
        { label: 'Phase 05 · Analytics intelligence', model: 'Elemzés', progress: 0, status: 'Planned' }
    ];

    const timelineCanvas = document.getElementById('timelineCanvas');
    const timelineTooltip = document.getElementById('timelineTooltip');
    let timelineBars = [];

    function drawTimeline() {
        if (!timelineCanvas) return;
        const { ctx, w, h } = sizeCanvas(timelineCanvas, timelineCanvas.parentElement);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 200, padRight = 56, padTop = 8, padBottom = 8;
        const gridW = w - padLeft - padRight;
        const rowH = (h - padTop - padBottom) / PHASES.length;

        timelineBars = [];
        PHASES.forEach((phase, i) => {
            const y = padTop + i * rowH;
            const barH = rowH * 0.4;
            const barY = y + (rowH - barH) / 2;

            ctx.font = '600 10.5px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(28,27,24,.88)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(phase.label, padLeft - 16, y + rowH / 2);

            roundRect(ctx, padLeft, barY, gridW, barH, 6);
            ctx.fillStyle = 'rgba(234,227,213,.7)';
            ctx.fill();

            const fillW = Math.max(4, (phase.progress / 100) * gridW);
            const grad = ctx.createLinearGradient(padLeft, 0, padLeft + fillW, 0);
            if (phase.progress >= 100) {
                grad.addColorStop(0, '#3F8F6B'); grad.addColorStop(1, '#5FB98D');
            } else {
                grad.addColorStop(0, '#4D5FE3'); grad.addColorStop(1, '#7B6FEB');
            }
            roundRect(ctx, padLeft, barY, fillW, barH, 6);
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.font = '600 10px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(28,27,24,.82)';
            ctx.textAlign = 'left';
            ctx.fillText(phase.progress + '%', padLeft + gridW + 12, y + rowH / 2);

            timelineBars.push({ x: padLeft, y: barY, w: gridW, h: barH, phase });
        });
    }

    if (timelineCanvas && timelineTooltip) {
        const tt = setupTooltip(timelineTooltip);
        timelineCanvas.style.cursor = 'crosshair';
        timelineCanvas.addEventListener('mousemove', e => {
            const rect = timelineCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            const hit = timelineBars.find(b => mx >= b.x && mx <= b.x + b.w + 50 && my >= b.y - 6 && my <= b.y + b.h + 6);
            if (hit) {
                tt.show(mx, my - 6, hit.phase.label, hit.phase.status + ' · ' + hit.phase.progress + '% complete');
            } else {
                tt.hide();
            }
        });
        timelineCanvas.addEventListener('mouseleave', () => tt.hide());
        drawTimeline();
        window.addEventListener('resize', debounce(drawTimeline, 200));
    }

    /* ============================================================
       PROJECTED CAPABILITY GROWTH
    ============================================================ */
    const growthCanvas = document.getElementById('growthCanvas');
    const growthTooltip = document.getElementById('growthTooltip');
    let growthPoints = [];

    function computeGrowthSeries() {
        const order = ['alt', 'exp', 'poe', 'gen', 'ele'];
        let acc = [];
        return order.map((key, i) => {
            const model = MODELS.find(m => m.key === key);
            acc.push(powerScore(model));
            const avg = acc.reduce((a, b) => a + b, 0) / acc.length;
            return { phase: 'P' + (i + 1), label: PHASES[i].label, value: Math.round(avg) };
        });
    }

    function drawGrowth() {
        if (!growthCanvas) return;
        const { ctx, w, h } = sizeCanvas(growthCanvas, growthCanvas.parentElement);
        ctx.clearRect(0, 0, w, h);

        const series = computeGrowthSeries();
        const padLeft = 40, padRight = 20, padTop = 22, padBottom = 30;
        const gridW = w - padLeft - padRight;
        const gridH = h - padTop - padBottom;
        const maxVal = 100;

        [0, 25, 50, 75, 100].forEach(v => {
            const y = padTop + gridH - (v / maxVal) * gridH;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(w - padRight, y);
            ctx.strokeStyle = 'rgba(122,117,106,.12)';
            ctx.stroke();
            ctx.font = '9px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(122,117,106,.7)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(v, padLeft - 8, y);
        });

        growthPoints = series.map((s, i) => ({
            x: padLeft + (i / (series.length - 1)) * gridW,
            y: padTop + gridH - (s.value / maxVal) * gridH,
            ...s
        }));

        ctx.beginPath();
        ctx.moveTo(growthPoints[0].x, padTop + gridH);
        growthPoints.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(growthPoints[growthPoints.length - 1].x, padTop + gridH);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + gridH);
        areaGrad.addColorStop(0, 'rgba(77,95,227,.26)');
        areaGrad.addColorStop(1, 'rgba(77,95,227,0)');
        ctx.fillStyle = areaGrad;
        ctx.fill();

        ctx.beginPath();
        growthPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = '#4D5FE3';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        growthPoints.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#4D5FE3';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.font = '600 9.5px DM Sans, sans-serif';
            ctx.fillStyle = 'rgba(122,117,106,.85)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(p.phase, p.x, h - padBottom + 10);
        });
    }

    if (growthCanvas && growthTooltip) {
        const tt = setupTooltip(growthTooltip);
        growthCanvas.style.cursor = 'crosshair';
        growthCanvas.addEventListener('mousemove', e => {
            const rect = growthCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            let hit = null;
            for (const p of growthPoints) {
                if (Math.hypot(mx - p.x, my - p.y) < 14) { hit = p; break; }
            }
            if (hit) {
                tt.show(hit.x, hit.y - 6, hit.label, 'Ecosystem index · ' + hit.value + ' / 100');
            } else {
                tt.hide();
            }
        });
        growthCanvas.addEventListener('mouseleave', () => tt.hide());
        drawGrowth();
        window.addEventListener('resize', debounce(drawGrowth, 200));
    }

})();
