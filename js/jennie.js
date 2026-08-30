/* ============================================================
   JENNIEAI — GenSoki Model Hub
   Dot-face intelligence visualization + interactive chart suite.
   All charts are Canvas 2D, dependency-free, capped DPR, and
   pause/skip animation when off-screen or reduced-motion is set.
============================================================ */

(function () {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);

    /* ============================================================
       MODEL DATA — single source of truth for every chart on the page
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

    function powerScore(model) {
        const v = model.values;
        const avg = (v.vision + v.spatial + v.creative + v.reasoning + v.efficiency) / 5;
        return Math.round(avg);
    }

    // The five GenSoki models all score within a fairly narrow band (roughly
    // 70-85) on this 0-100 scale, so mapping raw score directly to visual
    // clarity would make every face look nearly identical. Instead, each
    // face's visual resolution is normalized against the actual spread across
    // the model set — the weakest model anchors the loosest end of the visual
    // range, the strongest anchors the sharpest end — while the displayed
    // number under each face is always the honest, un-stretched raw score.
    const ALL_POWERS = MODELS.map(powerScore);
    const POWER_MIN = Math.min(...ALL_POWERS);
    const POWER_MAX = Math.max(...ALL_POWERS);
    function visualPower(model) {
        const raw = powerScore(model);
        if (POWER_MAX === POWER_MIN) return 1;
        const normalized = (raw - POWER_MIN) / (POWER_MAX - POWER_MIN);
        return 0.22 + normalized * 0.78; // keep even the weakest model recognizably face-like
    }

    /* ============================================================
       DOT-FACE ENGINE
       Procedurally generated, symmetric, abstract face — not based on
       any real photo or person. Power score (0-100) controls dot count,
       positional jitter, and how much feature detail (eyes/nose/mouth)
       resolves versus generic scattered head-area dots.
    ============================================================ */

    function mulberry32(seed) {
        return function () {
            seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Returns an array of face template points in normalized [0,1] space,
    // each tagged with a region so we can decide which points survive at
    // low power (head-outline always partially present; eyes/nose/mouth
    // detail only resolves as power increases).
    function buildFaceTemplate(rng) {
        const pts = [];

        // Head outline (ellipse ring, denser sampling = smoother edge)
        const headRx = 0.30, headRy = 0.37, headCx = 0.5, headCy = 0.50;
        for (let i = 0; i < 90; i++) {
            const t = (i / 90) * Math.PI * 2;
            // slight jaw taper: narrow the ellipse a bit in the lower half
            const taper = t > Math.PI * 0.15 && t < Math.PI * 0.85 ? 0.90 : 1;
            pts.push({
                x: headCx + Math.cos(t) * headRx * taper,
                y: headCy + Math.sin(t) * headRy,
                region: 'head', importance: 0.35
            });
        }

        // Head fill (sparse interior dots for volume)
        for (let i = 0; i < 46; i++) {
            const a = rng() * Math.PI * 2;
            const r = Math.sqrt(rng()) * 0.85;
            pts.push({
                x: headCx + Math.cos(a) * headRx * r * 0.92,
                y: headCy + Math.sin(a) * headRy * r * 0.92,
                region: 'fill', importance: 0.15
            });
        }

        // Eyebrows
        [-1, 1].forEach(side => {
            for (let i = 0; i < 8; i++) {
                const t = i / 7;
                pts.push({
                    x: 0.5 + side * (0.10 + t * 0.09),
                    y: 0.395 - Math.sin(t * Math.PI) * 0.012,
                    region: 'brow', importance: 0.7
                });
            }
        });

        // Eyes (ring of dots per eye)
        [-1, 1].forEach(side => {
            const ex = 0.5 + side * 0.145, ey = 0.435;
            for (let i = 0; i < 12; i++) {
                const t = (i / 12) * Math.PI * 2;
                pts.push({
                    x: ex + Math.cos(t) * 0.048,
                    y: ey + Math.sin(t) * 0.028,
                    region: 'eye', importance: 0.95
                });
            }
            // pupil
            pts.push({ x: ex, y: ey, region: 'pupil', importance: 1 });
        });

        // Nose (bridge + base)
        for (let i = 0; i < 10; i++) {
            const t = i / 9;
            pts.push({
                x: 0.5 + (rng() - 0.5) * 0.006,
                y: 0.44 + t * 0.145,
                region: 'nose', importance: 0.6
            });
        }
        for (let i = 0; i < 10; i++) {
            const t = (i / 9) * Math.PI;
            pts.push({
                x: 0.5 + Math.cos(t) * 0.045 * (i < 5 ? -1 : 1) * (i < 5 ? (i / 5) : (1 - (i - 5) / 5)),
                y: 0.585 + Math.sin(t) * 0.012,
                region: 'nose', importance: 0.55
            });
        }

        // Mouth
        for (let i = 0; i < 16; i++) {
            const t = i / 15;
            const x = 0.5 + (t - 0.5) * 0.19;
            const curve = Math.sin(t * Math.PI) * 0.022;
            pts.push({ x, y: 0.735 + curve, region: 'mouth', importance: 0.85 });
        }

        // Jawline detail (adds definition at high power)
        for (let i = 0; i < 20; i++) {
            const t = (i / 19) * Math.PI;
            pts.push({
                x: headCx + Math.cos(Math.PI + t) * headRx * 0.88,
                y: headCy + 0.10 + Math.sin(t) * headRy * 0.42,
                region: 'jaw', importance: 0.45
            });
        }

        return pts;
    }

    function renderFace(canvas, model, opts) {
        opts = opts || {};
        const rawPower = powerScore(model);
        const rng = mulberry32(model.key.split('').reduce((a, c) => a + c.charCodeAt(0), rawPower * 7919));
        const template = buildFaceTemplate(rng);

        const rect = canvas.getBoundingClientRect();
        const size = Math.max(1, rect.width || opts.fallbackSize || 300);
        canvas.width = Math.floor(size * DPR);
        canvas.height = Math.floor(size * DPR);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

        // p drives the actual visual resolution (dot survival, jitter). It's
        // normalized across the model set (see visualPower above), not the
        // raw 0-100 score, so the five faces are actually distinguishable.
        const p = visualPower(model);
        const survivalFloor = 0.35 + p * 0.6;
        const jitterAmount = (1 - p) * 0.045 + 0.003;
        const baseDot = opts.baseDot || (size * 0.0075);

        const accent = opts.color || getComputedStyle(document.documentElement).getPropertyValue('--blue').trim() || '#6d8bff';

        const visiblePoints = template.filter(pt => {
            // Higher-importance (feature) points need higher power to reliably render
            const threshold = 1 - survivalFloor;
            return rng() > threshold * (1.05 - pt.importance);
        });

        function draw(progress) {
            ctx.clearRect(0, 0, size, size);
            const n = Math.floor(visiblePoints.length * progress);
            for (let i = 0; i < n; i++) {
                const pt = visiblePoints[i];
                const jx = (rng() - 0.5) * jitterAmount;
                const jy = (rng() - 0.5) * jitterAmount;
                const x = (pt.x + jx) * size;
                const y = (pt.y + jy) * size;
                const r = baseDot * (0.7 + pt.importance * 0.6) * (0.85 + rng() * 0.3);
                const alpha = 0.35 + pt.importance * 0.45 + p * 0.15;

                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fillStyle = hexToRgba(accent, Math.min(alpha, 0.95));
                ctx.fill();
            }
        }

        if (reducedMotion || opts.instant) {
            draw(1);
        } else {
            const duration = opts.duration || 1400;
            const start = performance.now();
            function frame(now) {
                const t = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                draw(eased);
                if (t < 1) requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        }

        return rawPower;
    }

    function hexToRgba(hex, alpha) {
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return `rgba(${r},${g},${b},${alpha})`;
    }

    /* ── Hero face: the highest-power model, larger, slower reveal ── */
    const heroCanvas = document.getElementById('heroFace');
    if (heroCanvas) {
        const heroModel = MODELS.reduce((a, b) => (powerScore(b) > powerScore(a) ? b : a));
        renderFace(heroCanvas, heroModel, { duration: 2200 });
    }

    /* ── Showcase grid: one face per model ── */
    const faceGrid = document.getElementById('faceGrid');
    if (faceGrid) {
        MODELS.forEach(model => {
            const card = document.createElement('div');
            card.className = 'face-card';
            const power = powerScore(model);
            card.innerHTML = `
                <canvas></canvas>
                <div class="face-card-name">${model.short}</div>
                <div class="face-card-power">Capability index · <b>${power}</b>/100</div>
            `;
            faceGrid.appendChild(card);
            const canvas = card.querySelector('canvas');

            const io = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        renderFace(canvas, model, { duration: 1300 });
                        io.disconnect();
                    }
                });
            }, { threshold: 0.3 });
            io.observe(canvas);
        });
    }

    /* Re-render hero face once on resize (debounced) — keeps it crisp */
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (heroCanvas) {
                const heroModel = MODELS.reduce((a, b) => (powerScore(b) > powerScore(a) ? b : a));
                renderFace(heroCanvas, heroModel, { instant: true });
            }
        }, 200);
    }, { passive: true });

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
    function setupTooltip(tooltipEl, wrapEl) {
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
       CAPABILITY BARS (existing panel, richer + animated)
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
       RADAR CHART — polished, with hover vertex tooltips
    ============================================================ */
    const radarCanvas = document.getElementById('radarCanvas');
    const radarTooltip = document.getElementById('radarTooltip');
    let radarVertices = [];

    function drawRadar(model) {
        if (!radarCanvas) return;
        const rect = radarCanvas.getBoundingClientRect();
        const size = Math.max(1, rect.width);
        radarCanvas.width = Math.floor(size * DPR);
        radarCanvas.height = Math.floor(size * DPR);
        const ctx = radarCanvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, size, size);

        const cx = size / 2, cy = size / 2;
        const maxR = size * 0.36;
        const n = CAPABILITY_KEYS.length;
        const angleFor = i => -Math.PI / 2 + (i / n) * Math.PI * 2;

        // grid rings
        const rings = [0.25, 0.5, 0.75, 1];
        rings.forEach(f => {
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const a = angleFor(i % n);
                const x = cx + Math.cos(a) * maxR * f;
                const y = cy + Math.sin(a) * maxR * f;
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = f === 1 ? 'rgba(154,163,192,.22)' : 'rgba(154,163,192,.10)';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        // spokes
        for (let i = 0; i < n; i++) {
            const a = angleFor(i);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
            ctx.strokeStyle = 'rgba(154,163,192,.12)';
            ctx.stroke();
        }

        // data polygon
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
        ctx.fillStyle = 'rgba(109,139,255,.16)';
        ctx.fill();
        ctx.strokeStyle = '#6d8bff';
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(109,139,255,.5)';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // vertex dots + labels
        radarVertices.forEach((v, i) => {
            ctx.beginPath();
            ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#eef1fb';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#6d8bff';
            ctx.lineWidth = 2;
            ctx.stroke();

            const a = angleFor(i);
            const lx = cx + Math.cos(a) * (maxR + 20);
            const ly = cy + Math.sin(a) * (maxR + 20);
            ctx.font = '9.5px DM Sans, sans-serif';
            ctx.fillStyle = 'rgba(154,163,192,.9)';
            ctx.textAlign = Math.cos(a) > 0.3 ? 'left' : (Math.cos(a) < -0.3 ? 'right' : 'center');
            ctx.textBaseline = Math.sin(a) > 0.3 ? 'top' : (Math.sin(a) < -0.3 ? 'bottom' : 'middle');
            ctx.fillText(shortLabel(v.key), lx, ly);
        });
    }

    function shortLabel(k) {
        return { vision: 'Vision', spatial: 'Spatial', creative: 'Creative', reasoning: 'Reasoning', efficiency: 'Efficiency' }[k] || k;
    }

    if (radarCanvas && radarTooltip) {
        const tt = setupTooltip(radarTooltip);
        radarCanvas.addEventListener('mousemove', e => {
            const rect = radarCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            let hit = null;
            for (const v of radarVertices) {
                if (Math.hypot(mx - v.x, my - v.y) < 12) { hit = v; break; }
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
    }

    /* ============================================================
       HEATMAP — models × capabilities grid
    ============================================================ */
    const heatmapCanvas = document.getElementById('heatmapCanvas');
    const heatmapTooltip = document.getElementById('heatmapTooltip');
    let heatCells = [];

    function drawHeatmap() {
        if (!heatmapCanvas) return;
        const rect = heatmapCanvas.getBoundingClientRect();
        const w = Math.max(640, rect.width);
        const h = 300;
        heatmapCanvas.width = Math.floor(w * DPR);
        heatmapCanvas.height = Math.floor(h * DPR);
        heatmapCanvas.style.height = h + 'px';
        const ctx = heatmapCanvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 128, padTop = 34, padRight = 20, padBottom = 10;
        const gridW = w - padLeft - padRight;
        const gridH = h - padTop - padBottom;
        const cols = CAPABILITY_KEYS.length;
        const rows = MODELS.length;
        const cellW = gridW / cols;
        const cellH = gridH / rows;

        // column headers
        ctx.font = '600 10px DM Sans, sans-serif';
        ctx.fillStyle = 'rgba(154,163,192,.85)';
        ctx.textAlign = 'center';
        CAPABILITY_KEYS.forEach((k, c) => {
            ctx.fillText(shortLabel(k), padLeft + c * cellW + cellW / 2, padTop - 12);
        });

        heatCells = [];
        MODELS.forEach((model, r) => {
            // row label
            ctx.font = '600 10.5px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(238,241,251,.9)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(model.short, padLeft - 14, padTop + r * cellH + cellH / 2);

            CAPABILITY_KEYS.forEach((k, c) => {
                const val = model.values[k];
                const x = padLeft + c * cellW;
                const y = padTop + r * cellH;
                const t = val / 100;
                const rad = 8;
                roundRect(ctx, x + 3, y + 3, cellW - 6, cellH - 6, rad);
                ctx.fillStyle = `rgba(109,139,255,${0.10 + t * 0.72})`;
                ctx.fill();

                ctx.font = '600 10px JetBrains Mono, monospace';
                ctx.fillStyle = t > 0.55 ? 'rgba(255,255,255,.95)' : 'rgba(238,241,251,.55)';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(val, x + cellW / 2, y + cellH / 2);

                heatCells.push({ x, y, w: cellW, h: cellH, model, key: k, val });
            });
        });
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

    if (heatmapCanvas && heatmapTooltip) {
        const tt = setupTooltip(heatmapTooltip);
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
       TOKEN COST COMPARISON — horizontal bar chart
    ============================================================ */
    const costCanvas = document.getElementById('costCanvas');
    const costTooltip = document.getElementById('costTooltip');
    let costBars = [];

    function drawCostChart() {
        if (!costCanvas) return;
        const rect = costCanvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = 260;
        costCanvas.width = Math.floor(w * DPR);
        costCanvas.height = Math.floor(h * DPR);
        costCanvas.style.height = h + 'px';
        const ctx = costCanvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 130, padRight = 70, padTop = 10, padBottom = 10;
        const gridW = w - padLeft - padRight;
        const rowH = (h - padTop - padBottom) / MODELS.length;
        const maxCost = Math.max(...MODELS.map(m => m.cost)) * 1.15;

        costBars = [];
        MODELS.forEach((model, i) => {
            const y = padTop + i * rowH;
            const barH = rowH * 0.52;
            const barY = y + (rowH - barH) / 2;
            const barW = (model.cost / maxCost) * gridW;

            ctx.font = '600 11px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(238,241,251,.9)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(model.short, padLeft - 14, y + rowH / 2);

            const grad = ctx.createLinearGradient(padLeft, 0, padLeft + barW, 0);
            grad.addColorStop(0, '#6d8bff');
            grad.addColorStop(1, '#a487f0');
            roundRect(ctx, padLeft, barY, Math.max(barW, 4), barH, 7);
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.font = '600 11px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(238,241,251,.85)';
            ctx.textAlign = 'left';
            ctx.fillText('$' + model.cost.toFixed(2), padLeft + barW + 10, y + rowH / 2);

            costBars.push({ x: padLeft, y: barY, w: Math.max(barW, 4), h: barH, model });
        });
    }

    if (costCanvas && costTooltip) {
        const tt = setupTooltip(costTooltip);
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

    /* ── Pricing cards (compact list beside the cost chart) ── */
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
       ROADMAP TIMELINE — phase progress bars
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
        const rect = timelineCanvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = 220;
        timelineCanvas.width = Math.floor(w * DPR);
        timelineCanvas.height = Math.floor(h * DPR);
        timelineCanvas.style.height = h + 'px';
        const ctx = timelineCanvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const padLeft = 210, padRight = 60, padTop = 8, padBottom = 8;
        const gridW = w - padLeft - padRight;
        const rowH = (h - padTop - padBottom) / PHASES.length;

        timelineBars = [];
        PHASES.forEach((phase, i) => {
            const y = padTop + i * rowH;
            const barH = rowH * 0.42;
            const barY = y + (rowH - barH) / 2;

            ctx.font = '600 10.5px Space Grotesk, sans-serif';
            ctx.fillStyle = 'rgba(238,241,251,.9)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(phase.label, padLeft - 16, y + rowH / 2);

            roundRect(ctx, padLeft, barY, gridW, barH, 6);
            ctx.fillStyle = 'rgba(35,41,63,.9)';
            ctx.fill();

            const fillW = Math.max(4, (phase.progress / 100) * gridW);
            const grad = ctx.createLinearGradient(padLeft, 0, padLeft + fillW, 0);
            if (phase.progress >= 100) {
                grad.addColorStop(0, '#34d399'); grad.addColorStop(1, '#4fd6e8');
            } else {
                grad.addColorStop(0, '#6d8bff'); grad.addColorStop(1, '#a487f0');
            }
            roundRect(ctx, padLeft, barY, fillW, barH, 6);
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.font = '600 10px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(238,241,251,.85)';
            ctx.textAlign = 'left';
            ctx.fillText(phase.progress + '%', padLeft + gridW + 12, y + rowH / 2);

            timelineBars.push({ x: padLeft, y: barY, w: gridW, h: barH, phase });
        });
    }

    if (timelineCanvas && timelineTooltip) {
        const tt = setupTooltip(timelineTooltip);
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
       PROJECTED CAPABILITY GROWTH — area/line chart across phases
    ============================================================ */
    const growthCanvas = document.getElementById('growthCanvas');
    const growthTooltip = document.getElementById('growthTooltip');
    let growthPoints = [];

    // Illustrative: cumulative average capability of the ecosystem as each
    // phase's model becomes available, weighted by that model's power score.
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
        const rect = growthCanvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = 220;
        growthCanvas.width = Math.floor(w * DPR);
        growthCanvas.height = Math.floor(h * DPR);
        growthCanvas.style.height = h + 'px';
        const ctx = growthCanvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const series = computeGrowthSeries();
        const padLeft = 44, padRight = 24, padTop = 24, padBottom = 34;
        const gridW = w - padLeft - padRight;
        const gridH = h - padTop - padBottom;
        const maxVal = 100;

        // horizontal gridlines
        [0, 25, 50, 75, 100].forEach(v => {
            const y = padTop + gridH - (v / maxVal) * gridH;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(w - padRight, y);
            ctx.strokeStyle = 'rgba(154,163,192,.10)';
            ctx.stroke();
            ctx.font = '9px JetBrains Mono, monospace';
            ctx.fillStyle = 'rgba(154,163,192,.6)';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(v, padLeft - 8, y);
        });

        growthPoints = series.map((s, i) => ({
            x: padLeft + (i / (series.length - 1)) * gridW,
            y: padTop + gridH - (s.value / maxVal) * gridH,
            ...s
        }));

        // area fill
        ctx.beginPath();
        ctx.moveTo(growthPoints[0].x, padTop + gridH);
        growthPoints.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(growthPoints[growthPoints.length - 1].x, padTop + gridH);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + gridH);
        areaGrad.addColorStop(0, 'rgba(109,139,255,.32)');
        areaGrad.addColorStop(1, 'rgba(109,139,255,0)');
        ctx.fillStyle = areaGrad;
        ctx.fill();

        // line
        ctx.beginPath();
        growthPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = '#6d8bff';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(109,139,255,.5)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // points + x labels
        growthPoints.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#0a0d16';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#6d8bff';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.font = '600 9.5px DM Sans, sans-serif';
            ctx.fillStyle = 'rgba(154,163,192,.85)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(p.phase, p.x, h - padBottom + 10);
        });
    }

    if (growthCanvas && growthTooltip) {
        const tt = setupTooltip(growthTooltip);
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

    /* ============================================================
       UTIL
    ============================================================ */
    function debounce(fn, ms) {
        let t;
        return function (...args) {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), ms);
        };
    }

})();
