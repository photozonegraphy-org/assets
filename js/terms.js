  const dotsEl = document.getElementById('ph-dots');
        if (dotsEl) { for (let i = 0; i < 54; i++) { const s = document.createElement('span'); dotsEl.appendChild(s); } }
        const rObs = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); } });
        }, { threshold: .06, rootMargin: '0px 0px -28px 0px' });
        document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));
        function toggleSection(header) {
            header.parentElement.classList.toggle('open');
        }
        const progressBar = document.getElementById('readProgress');
        window.addEventListener('scroll', () => {
            const docH = document.documentElement.scrollHeight - window.innerHeight;
            progressBar.style.width = (docH > 0 ? (window.scrollY / docH) * 100 : 0) + '%';
        }, { passive: true });
        (function initTOCSpyAndClicks() {
            const tocLinks = document.querySelectorAll('.toc-link[data-target]');
            const sections = [];
            tocLinks.forEach(link => {
                const sec = document.getElementById(link.dataset.target);
                if (sec) sections.push({ link, sec });
            });
            tocLinks.forEach(link => {
                link.addEventListener('click', e => {
                    e.preventDefault();
                    const sec = document.getElementById(link.dataset.target);
                    if (!sec) return;
                    if (!sec.classList.contains('open')) sec.classList.add('open');
                    const top = sec.getBoundingClientRect().top + window.scrollY - 88;
                    window.scrollTo({ top, behavior: 'smooth' });
                });
            });
            let ticking = false;
            function updateActive() {
                const navH = 88;
                let current = sections[0];
                for (const item of sections) {
                    if (item.sec.getBoundingClientRect().top <= navH + 60) current = item;
                }
                tocLinks.forEach(l => l.classList.remove('active'));
                if (current) current.link.classList.add('active');
                ticking = false;
            }
            window.addEventListener('scroll', () => {
                if (!ticking) { requestAnimationFrame(updateActive); ticking = true; }
            }, { passive: true });

            if (window.location.hash) {
                const targetId = window.location.hash.slice(1);
                const sec = document.getElementById(targetId);
                if (sec && sec.classList.contains('term-section')) {
                    document.querySelectorAll('.term-section').forEach(s => s.classList.remove('open'));
                    sec.classList.add('open');
                    setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                }
            }
            updateActive();
        })();
        (function initSearch() {
            const searchInput = document.getElementById('searchInput');
            const searchStats = document.getElementById('searchStats');
            const searchClearBtn = document.getElementById('searchClearBtn');
            const searchNav = document.getElementById('searchNav');
            const searchPrevBtn = document.getElementById('searchPrevBtn');
            const searchNextBtn = document.getElementById('searchNextBtn');
            const searchCountSpan = document.getElementById('searchCount');
            let currentMatches = [];
            let currentIndex = -1;
            let originalContent = new Map();
            let debounceTimer = null;
            let highlightTimer = null;
            const dropdown = document.createElement('div');
            dropdown.className = 'search-dropdown';
            const searchContainer = document.querySelector('.search-container');
            if (searchContainer) searchContainer.appendChild(dropdown);
            const searchableContainers = document.querySelectorAll(
                '.term-section-body, .intro-notice p, .update-bar, .normal-text p, .ts-text'
            );
            searchableContainers.forEach(c => originalContent.set(c, c.innerHTML));
            function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
            function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
            function getVisibleText(html) { const t = document.createElement('div'); t.innerHTML = html; return t.textContent || ''; }
            function highlightTextOnly(container, searchTerm) {
                const regex = new RegExp(`(${escapeRegex(searchTerm)})`, 'gi');
                const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
                    acceptNode(node) {
                        const p = node.parentElement;
                        if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) return NodeFilter.FILTER_REJECT;
                        return NodeFilter.FILTER_ACCEPT;
                    }
                });
                const textNodes = [];
                while (walker.nextNode()) textNodes.push(walker.currentNode);
                textNodes.forEach(node => {
                    const orig = node.textContent;
                    if (regex.test(orig)) {
                        regex.lastIndex = 0;
                        const hl = orig.replace(regex, m => `<span class="search-highlight" data-search-match="true">${m}</span>`);
                        const span = document.createElement('span');
                        span.innerHTML = hl;
                        node.parentNode.replaceChild(span, node);
                    }
                });
            }
            function restoreOriginalContent() {
                searchableContainers.forEach(c => { if (originalContent.has(c)) c.innerHTML = originalContent.get(c); });
            }
            function clearHighlightsAndDropdown() {
                restoreOriginalContent();
                currentMatches = []; currentIndex = -1;
                if (dropdown) dropdown.style.display = 'none';
                if (searchNav) searchNav.style.display = 'none';
                if (searchStats) searchStats.textContent = '';
                if (searchClearBtn) searchClearBtn.style.display = 'none';
            }
            function getContextAround(fullText, matchStart, matchEnd, contextLen = 65) {
                let start = Math.max(0, matchStart - contextLen);
                let end = Math.min(fullText.length, matchEnd + contextLen);
                let ctx = fullText.substring(start, end);
                if (start > 0) ctx = '…' + ctx;
                if (end < fullText.length) ctx += '…';
                return ctx;
            }
            function buildDropdown(matches, searchTerm) {
                if (!dropdown) return;
                dropdown.innerHTML = '';
                if (matches.length === 0) {
                    const noResult = document.createElement('div');
                    noResult.className = 'search-dropdown-item no-result';
                    noResult.innerHTML = `<i class="fa-solid fa-search" style="margin-right:8px;"></i>No results for "<strong>${escapeHtml(searchTerm)}</strong>"`;
                    dropdown.appendChild(noResult);
                    dropdown.style.display = 'block';
                    return;
                }
                const maxToShow = Math.min(matches.length, 40);
                for (let idx = 0; idx < maxToShow; idx++) {
                    const match = matches[idx];
                    const container = match.container;
                    const originalHtml = originalContent.get(container);
                    const visibleText = getVisibleText(originalHtml);
                    const termLower = searchTerm.toLowerCase();
                    const textLower = visibleText.toLowerCase();
                    let matchStart = -1, occ = 0, pos = 0;
                    while ((pos = textLower.indexOf(termLower, pos)) !== -1) {
                        if (occ === match.index) { matchStart = pos; break; }
                        occ++; pos += termLower.length;
                    }
                    if (matchStart !== -1) {
                        const matchEnd = matchStart + searchTerm.length;
                        const context = getContextAround(visibleText, matchStart, matchEnd, 60);
                        const section = container.closest('.term-section');
                        const sectionTitle = section ? (section.querySelector('.ts-title')?.textContent || 'Section') : 'General';
                        const hlContext = context.replace(new RegExp(`(${escapeRegex(searchTerm)})`, 'gi'), '<mark>$1</mark>');
                        const item = document.createElement('div');
                        item.className = 'search-dropdown-item';
                        if (idx === currentIndex) item.classList.add('active');
                        item.innerHTML = `
                        <div class="dropdown-section"><i class="fa-solid fa-folder-open" style="font-size:10px;margin-right:6px;"></i>${escapeHtml(sectionTitle)}</div>
                        <div class="dropdown-context">${hlContext}</div>
                        <div class="dropdown-meta"><i class="fa-solid fa-hashtag" style="font-size:9px;"></i> Match ${idx + 1} of ${matches.length}</div>`;
                        item.addEventListener('click', (function (matchIdx) {
                            return function () { goToMatch(matchIdx); if (dropdown) dropdown.style.display = 'none'; };
                        })(idx));
                        dropdown.appendChild(item);
                    }
                }
                dropdown.style.display = 'block';
            }
            function goToMatch(index) {
                if (index < 0 || index >= currentMatches.length) return;
                document.querySelectorAll('.search-highlight').forEach(el => el.classList.remove('search-highlight-current'));
                const match = currentMatches[index];
                const spans = match.container.querySelectorAll('.search-highlight');
                if (spans[match.index]) {
                    spans[match.index].classList.add('search-highlight-current');
                    spans[match.index].scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                currentIndex = index;
                if (searchPrevBtn) searchPrevBtn.disabled = currentIndex <= 0;
                if (searchNextBtn) searchNextBtn.disabled = currentIndex >= currentMatches.length - 1;
                if (searchCountSpan) searchCountSpan.textContent = `${currentIndex + 1} of ${currentMatches.length}`;
                const section = match.container.closest('.term-section');
                if (section && !section.classList.contains('open')) section.classList.add('open');
                if (dropdown) {
                    dropdown.querySelectorAll('.search-dropdown-item').forEach((item, idx) => {
                        if (idx === index && !item.classList.contains('no-result')) {
                            item.classList.add('active');
                            item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        } else { item.classList.remove('active'); }
                    });
                }
            }

            function updateNavButtons() {
                if (searchPrevBtn) searchPrevBtn.disabled = currentIndex <= 0;
                if (searchNextBtn) searchNextBtn.disabled = currentIndex >= currentMatches.length - 1;
                if (searchCountSpan) searchCountSpan.textContent = `${currentIndex + 1} of ${currentMatches.length}`;
            }

            function nextMatch() { if (currentIndex < currentMatches.length - 1) goToMatch(currentIndex + 1); }
            function prevMatch() { if (currentIndex > 0) goToMatch(currentIndex - 1); }

            function performSearch(searchTerm) {
                if (debounceTimer) clearTimeout(debounceTimer);
                if (highlightTimer) clearTimeout(highlightTimer);
                restoreOriginalContent();
                currentMatches = []; currentIndex = -1;
                if (dropdown) dropdown.style.display = 'none';
                const term = searchTerm.trim();
                if (!term || term.length < 1) {
                    if (searchStats) searchStats.textContent = '';
                    if (searchClearBtn) searchClearBtn.style.display = 'none';
                    if (searchNav) searchNav.style.display = 'none';
                    return;
                }
                const termLower = term.toLowerCase();
                let totalMatches = 0;
                let matchPositions = [];
                searchableContainers.forEach(container => {
                    const originalHtml = originalContent.get(container);
                    if (!originalHtml) return;
                    const visibleText = getVisibleText(originalHtml);
                    const textLower = visibleText.toLowerCase();
                    let count = 0, pos = 0;
                    while ((pos = textLower.indexOf(termLower, pos)) !== -1) { count++; pos += termLower.length; }
                    if (count > 0) {
                        totalMatches += count;
                        for (let i = 0; i < count; i++) matchPositions.push({ container, index: i });
                    }
                });
                if (totalMatches > 0) {
                    currentMatches = matchPositions;
                    highlightTimer = setTimeout(() => {
                        searchableContainers.forEach(container => {
                            const originalHtml = originalContent.get(container);
                            if (!originalHtml) return;
                            if (getVisibleText(originalHtml).toLowerCase().includes(termLower)) {
                                container.innerHTML = originalHtml;
                                highlightTextOnly(container, term);
                            }
                        });
                    }, 10);
                    if (searchStats) searchStats.innerHTML = `<i class="fa-solid fa-magnifying-glass" style="margin-right:6px;"></i>Found ${totalMatches} result${totalMatches !== 1 ? 's' : ''} for "<strong>${escapeHtml(term)}</strong>"`;
                    if (searchNav) searchNav.style.display = 'flex';
                    if (searchClearBtn) searchClearBtn.style.display = 'block';
                    debounceTimer = setTimeout(() => buildDropdown(matchPositions, term), 80);
                    currentIndex = 0;
                    updateNavButtons();
                    setTimeout(() => {
                        const first = currentMatches[0];
                        if (first) {
                            const spans = first.container.querySelectorAll('.search-highlight');
                            if (spans[first.index]) spans[first.index].classList.add('search-highlight-current');
                        }
                    }, 30);
                } else {
                    if (searchStats) searchStats.innerHTML = `<i class="fa-solid fa-circle-exclamation" style="margin-right:6px;"></i>No results for "<strong>${escapeHtml(term)}</strong>"`;
                    if (searchNav) searchNav.style.display = 'none';
                    if (searchClearBtn) searchClearBtn.style.display = 'block';
                    buildDropdown([], term);
                }
            }

            let searchDebounce;
            function debouncedSearch(value) {
                if (searchDebounce) clearTimeout(searchDebounce);
                searchDebounce = setTimeout(() => performSearch(value), 250);
            }

            function clearSearch() {
                if (searchDebounce) clearTimeout(searchDebounce);
                if (debounceTimer) clearTimeout(debounceTimer);
                if (highlightTimer) clearTimeout(highlightTimer);
                searchInput.value = '';
                clearHighlightsAndDropdown();
                searchInput.focus();
            }

            document.addEventListener('click', e => {
                const container = document.querySelector('.search-container');
                if (container && !container.contains(e.target) && dropdown) dropdown.style.display = 'none';
            });

            if (searchInput) {
                searchInput.addEventListener('input', e => debouncedSearch(e.target.value));
                searchInput.addEventListener('focus', () => {
                    if (currentMatches.length > 0 && searchInput.value.trim().length > 0 && dropdown) dropdown.style.display = 'block';
                });
                searchInput.addEventListener('keydown', e => {
                    if (e.key === 'Escape') { clearSearch(); if (dropdown) dropdown.style.display = 'none'; }
                    else if (e.key === 'ArrowDown') { e.preventDefault(); nextMatch(); }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); prevMatch(); }
                    else if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey) prevMatch(); else nextMatch(); }
                });
            }
            const scrollTopBtn = document.getElementById('scrollTopBtn');
            const scrollBottomBtn = document.getElementById('scrollBottomBtn');

            if (scrollTopBtn) {
                scrollTopBtn.addEventListener('click', () => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                });
            }

            if (scrollBottomBtn) {
                scrollBottomBtn.addEventListener('click', () => {
                    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                });
            }

            if (searchClearBtn) searchClearBtn.addEventListener('click', clearSearch);
            if (searchPrevBtn) searchPrevBtn.addEventListener('click', prevMatch);
            if (searchNextBtn) searchNextBtn.addEventListener('click', nextMatch);
        })();
