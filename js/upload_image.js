const categories = [
        "Portrait","Landscape","Street","Wildlife","Astro","Abstract",
        "Macro","Architecture","Fashion","Food","Sports","Travel",
        "Underwater","Aerial","Night","Black and White","Documentary",
        "Fine Art","Wedding","Event","Product","Commercial"
    ];
    const tags = [
        "nature","night","golden hour","black and white","minimal",
        "urban","portrait","vintage","modern","creative","dramatic",
        "soft","vibrant","moody","cinematic","hdr","long exposure",
        "silhouette","reflection","symmetry","pattern","texture",
        "bokeh","sunset","sunrise","blue hour","clouds","water",
        "mountain","forest","beach","city","people","animals",
        "flowers","architecture","transportation","technology"
    ];

    let webpBlob       = null;  
    let originalFile   = null;   
    let selectedCategories = new Set();
    let selectedTags       = new Set();

    function slugify(str) {
        return str
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .substring(0, 50);
    }
    function pad3(n) { return String(Math.floor(Math.random() * 900) + 100); }
    function todayStamp() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth()+1).padStart(2,'0');
        const day = String(d.getDate()).padStart(2,'0');
        return `${y}${m}${day}`;
    }

    function buildFileKey(title, firstCategory) {
        const titleSlug = slugify(title)    || 'untitled';
        const userSlug  = slugify(PZ_USER.username) || 'photographer';
        const catSlug   = slugify(firstCategory)    || 'general';
        const rand3     = pad3();
        const date      = todayStamp();
        return `gallery-images/${titleSlug}_${userSlug}_${catSlug}_${date}_${rand3}.webp`;
    }

    function buildAltText(title) {
        const parts = [title, `Captured by ${PZ_USER.fullName}`];
        if (PZ_USER.country) parts.push(PZ_USER.country);
        parts.push('PhotoZoneGraphy');
        return parts.join(' — ');
    }

    const WEBP_QUALITY = 0.85;
    const MAX_DIMENSION = 4000;
    function compressToWebP(file) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const objectUrl = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(objectUrl);
                let { naturalWidth: w, naturalHeight: h } = img;
                if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
                    const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }

                const canvas = document.createElement('canvas');
                canvas.width  = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);

                canvas.toBlob(blob => {
                    if (!blob) { reject(new Error('WebP conversion failed')); return; }
                    resolve(blob);
                }, 'image/webp', WEBP_QUALITY);
            };
            img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
            img.src = objectUrl;
        });
    }

    function toast(type, title, body) {
        const c  = document.getElementById('toastContainer');
        const el = document.createElement('div');
        el.className = 'toast ' + type;
        el.innerHTML = `<div class="toast-icon">${type === 'success' ? '✓' : '✕'}</div><div><div class="toast-title">${title}</div>${body ? `<div class="toast-body">${body}</div>` : ''}</div>`;
        c.appendChild(el);
        setTimeout(() => { el.classList.add('out'); el.addEventListener('animationend', () => el.remove()); }, 4500);
    }

    function updateSteps() {
        const states = [
            !!webpBlob,
            document.getElementById('title').value.trim().length > 0,
            selectedCategories.size > 0 && selectedTags.size > 0,
            false
        ];
        document.querySelectorAll('.step').forEach((s, i) => {
            s.classList.remove('active','done');
            const dot = s.querySelector('.step-dot');
            if (states[i]) { s.classList.add('done'); dot.textContent = '✓'; }
            else { if (states.slice(0,i).every(Boolean)) s.classList.add('active'); dot.textContent = i+1; }
        });
        ['line1','line2','line3'].forEach((id, i) =>
            document.getElementById(id).classList.toggle('done', states[i]));
    }

    const dropZone = document.getElementById('dropZone');
    dropZone.addEventListener('dragover',  e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault(); dropZone.classList.remove('drag-over');
        const f = e.dataTransfer.files[0]; if (f) processFile(f);
    });
    document.getElementById('fileInput').onchange = e => { if (e.target.files[0]) processFile(e.target.files[0]); };

    async function processFile(f) {
        if (!f.type.startsWith('image/')) { toast('error','Invalid file type','Please select JPEG, PNG, or WEBP'); return; }
        if (f.size > 15 * 1024 * 1024)   { toast('error','File too large','Maximum file size is 15 MB'); return; }
        originalFile = f;
        webpBlob = null;
        const objUrl = URL.createObjectURL(f);
        document.getElementById('preview').src = objUrl;
        document.getElementById('previewWrapper').classList.add('show');
        dropZone.style.display = 'none';
        updateSummary(); updateSteps();
        const statusEl = document.getElementById('compressStatus');
        const textEl   = document.getElementById('compressText');
        statusEl.className = 'compress-status show';
        textEl.textContent = 'Converting to WebP…';

        try {
            const blob = await compressToWebP(f);
            webpBlob = blob;

            const origKB = (f.size   / 1024).toFixed(0);
            const newKB  = (blob.size / 1024).toFixed(0);
            const saving = Math.max(0, Math.round((1 - blob.size / f.size) * 100));

            statusEl.className = 'compress-status show done';
            textEl.textContent = `WebP ready — ${newKB} KB (saved ${saving}% vs original ${origKB} KB)`;

            document.getElementById('fileMeta').textContent =
                f.name + '  ·  WebP ' + (blob.size / 1024 / 1024).toFixed(2) + ' MB';

            updateSteps();
        } catch (err) {
            console.warn('WebP conversion failed, using original:', err);
            webpBlob = f;
            statusEl.className = 'compress-status show done';
            textEl.textContent = 'Using original — conversion unavailable for this file';
            updateSteps();
        }

        URL.revokeObjectURL(objUrl);
    }

    function removeFile() {
        webpBlob = null; originalFile = null;
        document.getElementById('preview').src = '';
        document.getElementById('previewWrapper').classList.remove('show');
        document.getElementById('fileInput').value = '';
        document.getElementById('compressStatus').className = 'compress-status';
        dropZone.style.display = '';
        updateSummary(); updateSteps();
    }

    document.getElementById('title').addEventListener('input', function () {
        const cc = document.getElementById('charCount');
        cc.textContent = this.value.length + ' / 100';
        cc.classList.toggle('warning', this.value.length > 100);
        updateSteps(); updateSummary();
    });

    document.querySelectorAll('.card').forEach(card => {
        card.querySelectorAll('input').forEach(inp => {
            inp.addEventListener('focus', () => card.classList.add('focused'));
            inp.addEventListener('blur',  () => card.classList.remove('focused'));
        });
    });

    function fuzzyMatch(list, query) {
        if (!query || !query.trim()) return list;
        query = query.toLowerCase().trim();
        const a = [], b = [], c = [];
        for (const item of list) {
            const l = item.toLowerCase();
            if (l.startsWith(query)) a.push(item);
            else if (l.includes(query)) b.push(item);
            else if (levenshtein(l, query) <= 2) c.push(item);
        }
        return [...a, ...b, ...c];
    }
    function levenshtein(a, b) {
        const m = [];
        for (let i = 0; i <= b.length; i++) m[i] = [i];
        for (let j = 0; j <= a.length; j++) m[0][j] = j;
        for (let i = 1; i <= b.length; i++)
            for (let j = 1; j <= a.length; j++)
                m[i][j] = b[i-1]===a[j-1] ? m[i-1][j-1] : Math.min(m[i-1][j-1]+1, m[i][j-1]+1, m[i-1][j]+1);
        return m[b.length][a.length];
    }
    function debounce(fn, ms) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }

    function renderPills(cid, items, sel, toggleFn) {
        const box = document.getElementById(cid);
        if (!items.length) { box.innerHTML = '<div class="no-results">No matches found</div>'; return; }
        box.innerHTML = '';
        items.forEach((item, i) => {
            const el = document.createElement('div');
            el.className = 'pill' + (sel.has(item) ? ' selected' : '');
            el.textContent = item;
            el.style.animationDelay = `${i * 20}ms`;
            el.addEventListener('click', () => toggleFn(item));
            box.appendChild(el);
        });
    }

    function renderCats(q='') { renderPills('catBox', fuzzyMatch(categories, q), selectedCategories, toggleCat); }
    function renderTags(q='') { renderPills('tagBox', fuzzyMatch(tags, q), selectedTags, toggleTag); }

    function toggleCat(cat) {
        selectedCategories.has(cat) ? selectedCategories.delete(cat) : selectedCategories.add(cat);
        renderCats(document.getElementById('catSearch').value);
        renderChips('catChips', selectedCategories, toggleCat);
        updateSteps(); updateSummary();
    }
    function toggleTag(tag) {
        selectedTags.has(tag) ? selectedTags.delete(tag) : selectedTags.add(tag);
        renderTags(document.getElementById('tagSearch').value);
        renderChips('tagChips', selectedTags, toggleTag);
        updateSteps(); updateSummary();
    }

    function renderChips(cid, set, toggleFn) {
        const box = document.getElementById(cid);
        if (!set.size) { box.innerHTML = '<span class="empty-chips">None selected</span>'; return; }
        box.innerHTML = '';
        set.forEach(item => {
            const el = document.createElement('span');
            el.className = 'chip';
            el.innerHTML = `${item}<svg class="chip-x" viewBox="0 0 12 12"><line x1="1" y1="1" x2="11" y2="11"/><line x1="11" y1="1" x2="1" y2="11"/></svg>`;
            el.addEventListener('click', () => toggleFn(item));
            box.appendChild(el);
        });
    }

    function clearSearch(type) {
        const inp = document.getElementById(type+'Search');
        inp.value = ''; document.getElementById(type+'Clear').classList.remove('show');
        type === 'cat' ? renderCats() : renderTags(); inp.focus();
    }

    const dCat = debounce(q => renderCats(q), 80);
    const dTag = debounce(q => renderTags(q), 80);
    document.getElementById('catSearch').addEventListener('input', function () {
        document.getElementById('catClear').classList.toggle('show', this.value.length > 0); dCat(this.value);
    });
    document.getElementById('tagSearch').addEventListener('input', function () {
        document.getElementById('tagClear').classList.toggle('show', this.value.length > 0); dTag(this.value);
    });


    function updateSummary() {
        document.getElementById('summaryFile').textContent = originalFile ? originalFile.name : '—';
        document.getElementById('summaryCats').textContent = selectedCategories.size ? selectedCategories.size + ' selected' : '—';
        document.getElementById('summaryTags').textContent = selectedTags.size ? selectedTags.size + ' selected' : '—';
    }

    function setProgress(pct, label) {
        document.getElementById('progressFill').style.width  = pct + '%';
        document.getElementById('progressPct').textContent   = pct + '%';
        document.getElementById('progressLabel').textContent = label;
        document.getElementById('progressWrap').classList.add('show');
    }
    function hideProgress() { document.getElementById('progressWrap').classList.remove('show'); }


    const WORKER_URL = 'https://img.photozonegraphy.com';
    const BTN_RESET_HTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> Submit to PhotoZone Graphy`;

    function resetBtn() {
        const btn = document.getElementById('submitBtn');
        btn.disabled = false;
        document.getElementById('btnInner').innerHTML = BTN_RESET_HTML;
        hideProgress();
    }

    async function upload() {
        if (!webpBlob) {
            toast('error', 'No image selected', 'Please choose a photo to upload'); return;
        }
        const title = document.getElementById('title').value.trim();
        if (!title)                   { toast('error', 'Title required',       'Give your photo a title before publishing'); return; }
        if (!selectedCategories.size) { toast('error', 'No category selected', 'Select at least one category'); return; }
        if (!selectedTags.size)       { toast('error', 'No tags selected',     'Select at least one tag'); return; }
        const firstCategory = [...selectedCategories][0];
        const fileKey       = buildFileKey(title, firstCategory);
        const altText       = buildAltText(title);

        const btn      = document.getElementById('submitBtn');
        const btnInner = document.getElementById('btnInner');
        btn.disabled = true;
        btnInner.innerHTML = '<div class="spinner"></div> Uploading…';
        setProgress(10, 'Uploading to cloud storage…');
        let uploadData;
        try {
            const fd = new FormData();
            fd.append('file', webpBlob, fileKey.split('/').pop());
            fd.append('type', 'gallery');
            fd.append('key',  fileKey);

            const uploadRes = await fetch(WORKER_URL, {
                method: 'POST',
                body: fd,
                mode: 'cors',
            });

            if (!uploadRes.ok) {
                let detail = '';
                try { detail = await uploadRes.text(); } catch (_) {}
                throw new Error(`Worker ${uploadRes.status}: ${detail || uploadRes.statusText}`);
            }

            uploadData = await uploadRes.json();
            if (!uploadData.url) throw new Error('Worker returned no URL');

        } catch (err) {
            const msg = err.message.includes('fetch')
                ? 'Cannot reach upload server. Check your connection or try again.'
                : err.message;
            toast('error', 'Upload failed', msg);
            console.error('[PZ upload] Worker fetch error:', err);
            resetBtn(); return;
        }
        setProgress(60, 'Saving to database…');
        try {
            const saveRes = await fetch('save_image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    image_url  : uploadData.url,
                    file_key   : uploadData.key || fileKey,
                    alt_text   : altText,
                    title,
                    categories : [...selectedCategories],
                    tags       : [...selectedTags],
                    csrf_token : document.getElementById('csrf_token').value,
                }),
            });

            setProgress(90, 'Finalizing…');
            const result = (await saveRes.text()).trim();

            if (result === 'SUCCESS') {
                setProgress(100, 'Done!');
                toast('success', 'Uploaded!', 'Your Art will appear after moderation.');
                setTimeout(() => location.reload(), 1800);
            } else {
                throw new Error(result || 'Unknown server error');
            }

        } catch (err) {
            toast('error', 'Save failed', err.message);
            console.error('[PZ upload] save_image error:', err);
            resetBtn();
        }
    }

    renderCats(); renderTags();
    renderChips('catChips', selectedCategories, toggleCat);
    renderChips('tagChips', selectedTags, toggleTag);
    updateSummary(); updateSteps();
