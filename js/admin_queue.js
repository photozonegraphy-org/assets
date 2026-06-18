 const allCategories = [
    "Portrait","Landscape","Street","Wildlife","Astro","Abstract",
    "Macro","Architecture","Fashion","Food","Sports","Travel",
    "Underwater","Aerial","Night","Black and White","Documentary",
    "Fine Art","Wedding","Event","Product","Commercial"
  ];

  const allTags = [
    "nature","night","golden hour","black and white","minimal",
    "urban","portrait","vintage","modern","creative","dramatic",
    "soft","vibrant","moody","cinematic","hdr","long exposure",
    "silhouette","reflection","symmetry","pattern","texture",
    "bokeh","sunset","sunrise","blue hour","clouds","water",
    "mountain","forest","beach","city","people","animals",
    "flowers","architecture","transportation","technology"
  ];

  const originalTitle      = <?= json_encode($current_image['title'] ?? '') ?>;
  const originalCategories = <?= json_encode(parseJsonField($current_image['categories'] ?? '')) ?>;
  const originalTags       = <?= json_encode(parseJsonField($current_image['tags'] ?? '')) ?>;
  let currentTitle      = originalTitle;
  let currentCategories = [...originalCategories];
  let currentTags       = [...originalTags];
  let undoStack = [];
  let redoStack = [];
  function saveToHistory() {
    undoStack.push({ title: currentTitle, categories: [...currentCategories], tags: [...currentTags] });
    redoStack = [];
    updateUndoRedo();
  }

  function undoChanges() {
    if (!undoStack.length) return;
    redoStack.push({ title: currentTitle, categories: [...currentCategories], tags: [...currentTags] });
    const s = undoStack.pop();
    applyState(s);
    updateUndoRedo();
    toast('Undo applied', 'info');
  }

  function redoChanges() {
    if (!redoStack.length) return;
    undoStack.push({ title: currentTitle, categories: [...currentCategories], tags: [...currentTags] });
    const s = redoStack.pop();
    applyState(s);
    updateUndoRedo();
    toast('Redo applied', 'info');
  }

  function applyState(s) {
    currentTitle      = s.title;
    currentCategories = [...s.categories];
    currentTags       = [...s.tags];
    document.getElementById('title_edit').value = currentTitle;
    renderCategories();
    renderTags();
  }

  function updateUndoRedo() {
    document.getElementById('undoBtn').disabled = undoStack.length === 0;
    document.getElementById('redoBtn').disabled = redoStack.length === 0;
  }

  function resetTitle() {
    if (currentTitle === originalTitle) return;
    saveToHistory();
    currentTitle = originalTitle;
    document.getElementById('title_edit').value = currentTitle;
    toast('Title reset', 'info');
  }

  function resetCategories() {
    if (JSON.stringify(currentCategories) === JSON.stringify(originalCategories)) return;
    saveToHistory();
    currentCategories = [...originalCategories];
    renderCategories();
    toast('Categories reset', 'info');
  }

  function resetTags() {
    if (JSON.stringify(currentTags) === JSON.stringify(originalTags)) return;
    saveToHistory();
    currentTags = [...originalTags];
    renderTags();
    toast('Tags reset', 'info');
  }

  function fuzzySearch(items, q) {
    if (!q) return items.slice(0, 20);
    q = q.toLowerCase();
    return items.filter(i => i.toLowerCase().includes(q) || levenshtein(i.toLowerCase(), q) <= 2).slice(0, 20);
  }

  function levenshtein(a, b) {
    const m = [];
    for (let i = 0; i <= b.length; i++) m[i] = [i];
    for (let j = 0; j <= a.length; j++) m[0][j] = j;
    for (let i = 1; i <= b.length; i++)
      for (let j = 1; j <= a.length; j++)
        m[i][j] = b[i-1] === a[j-1] ? m[i-1][j-1]
          : Math.min(m[i-1][j-1]+1, m[i][j-1]+1, m[i-1][j]+1);
    return m[b.length][a.length];
  }

  function renderCategories() {
    const q   = document.getElementById('category_search').value;
    const el  = document.getElementById('categories_list');
    el.innerHTML = fuzzySearch(allCategories, q).map(c =>
      `<div class="chip ${currentCategories.includes(c)?'on':''}" onclick="toggleCat('${c.replace(/'/g,"\\'")}')">${esc(c)}</div>`
    ).join('');
  }

  function renderTags() {
    const q   = document.getElementById('tag_search').value;
    const el  = document.getElementById('tags_list');
    el.innerHTML = fuzzySearch(allTags, q).map(t =>
      `<div class="chip ${currentTags.includes(t)?'on':''}" onclick="toggleTag('${t.replace(/'/g,"\\'")}')">${esc(t)}</div>`
    ).join('');
  }

  function toggleCat(c) {
    saveToHistory();
    const i = currentCategories.indexOf(c);
    i > -1 ? currentCategories.splice(i,1) : currentCategories.push(c);
    renderCategories();
  }

  function toggleTag(t) {
    saveToHistory();
    const i = currentTags.indexOf(t);
    i > -1 ? currentTags.splice(i,1) : currentTags.push(t);
    renderTags();
  }

  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function submitAction(action) {
    const title = document.getElementById('title_edit').value.trim();
    if (!title)                    { toast('Please enter a title', 'error'); return; }
    if (!currentCategories.length) { toast('Select at least one category', 'error'); return; }
    if (!currentTags.length)       { toast('Select at least one tag', 'error'); return; }

    if (action === 'reject') {
      const note = document.getElementById('rejection_note').value.trim();
      if (!note) { toast('Provide a rejection note', 'error'); return; }
      
    }

    if (action === 'approve') {
      
    }

    document.getElementById('hidden_title').value      = title;
    document.getElementById('hidden_categories').value = JSON.stringify(currentCategories);
    document.getElementById('hidden_tags').value       = JSON.stringify(currentTags);
    document.getElementById('hidden_action').value     = action;
    document.getElementById('moderateForm').submit();
  }

  function openModal() {
    const src = document.getElementById('mainImage').src;
    document.getElementById('modalImg').src = src;
    document.getElementById('imgModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(e) {
    if (e.target === document.getElementById('imgModal')) closeModalBtn();
  }

  function closeModalBtn() {
    document.getElementById('imgModal').classList.remove('open');
    document.body.style.overflow = '';
  }

  let toastTimer;
  function toast(msg, type = 'success') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 2800);
  }

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') { e.preventDefault(); undoChanges(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) { e.preventDefault(); redoChanges(); }
    if (e.key === 'Escape') closeModalBtn();
    if (document.getElementById('imgModal').classList.contains('open')) return;
    if (e.key === 'ArrowLeft') {
      const b = document.querySelector('.ctrl-nav .ctrl-btn:first-child');
      if (b && !b.classList.contains('ctrl-disabled')) window.location.href = b.href;
    }
    if (e.key === 'ArrowRight') {
      const b = document.querySelector('.ctrl-nav .ctrl-btn:last-child');
      if (b && !b.classList.contains('ctrl-disabled')) window.location.href = b.href;
    }
  });

  document.getElementById('title_edit')?.addEventListener('input', function() {
    if (this.value !== currentTitle) { saveToHistory(); currentTitle = this.value; }
  });

  document.getElementById('category_search')?.addEventListener('input', renderCategories);
  document.getElementById('tag_search')?.addEventListener('input', renderTags);

  renderCategories();
  renderTags();
  updateUndoRedo();
  saveToHistory(); 
