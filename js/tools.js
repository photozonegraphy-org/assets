 window.addEventListener('scroll', () => { const d = document.documentElement.scrollHeight - window.innerHeight; document.getElementById('readProgress').style.width = (d > 0 ? (window.scrollY / d) * 100 : 0) + '%'; }, { passive: true });
        const rObs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); } }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
        document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));
        function filterTools(cat, btn) {
            document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.querySelectorAll('.tool-card').forEach(card => {
                if (cat === 'all' || card.dataset.cat === cat) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        }
        (function () {
            const searchInput = document.getElementById('searchInput');
            const clearBtn = document.getElementById('clearSearchBtn');
            const resultsCountSpan = document.getElementById('searchResultsCount');
            const toolsGrid = document.getElementById('toolsGrid');
            const filterChips = document.querySelectorAll('.filter-chip');
            let allToolCards = [];
            let activeFilter = 'all'
            function getToolTitle(card) {
                const toolNameEl = card.querySelector('.tool-name');
                return toolNameEl ? toolNameEl.textContent.trim().toLowerCase() : '';
            }
            function initToolCards() {
                allToolCards = Array.from(document.querySelectorAll('.tool-card'));
            }
            function getActiveCategory() {
                const activeChip = document.querySelector('.filter-chip.active');
                if (activeChip) {
                    const filterText = activeChip.textContent.trim().toLowerCase();
                    if (filterText === 'all tools') return 'all';
                    if (filterText === 'conversion') return 'conversion';
                    if (filterText === 'generator') return 'generator';
                    if (filterText === 'coming soon') return 'coming';
                }
                return 'all';
            }
            function performSearch() {
                const searchTerm = searchInput.value.trim().toLowerCase();
                const currentCategory = getActiveCategory();
                let visibleCount = 0;
                let hasVisibleTools = false;
                allToolCards.forEach(card => {
                    const toolTitle = getToolTitle(card);
                    const cardCategory = card.dataset.cat;
                    const categoryMatch = currentCategory === 'all' || cardCategory === currentCategory;
                    const searchMatch = searchTerm === '' || toolTitle.includes(searchTerm);
                    if (categoryMatch && searchMatch) {
                        card.style.display = 'flex';
                        visibleCount++;
                        hasVisibleTools = true;
                    } else {
                        card.style.display = 'none';
                    }
                });
                if (searchTerm === '') {
                    resultsCountSpan.textContent = `Showing ${visibleCount} tool${visibleCount !== 1 ? 's' : ''}`;
                } else {
                    resultsCountSpan.innerHTML = `<i class="fa-solid fa-search" style="font-size:0.7rem;"></i> Found ${visibleCount} tool${visibleCount !== 1 ? 's' : ''} matching "${searchTerm}"`;
                }
                const existingNoResults = toolsGrid.querySelector('.no-results');
                if (!hasVisibleTools && visibleCount === 0) {
                    if (!existingNoResults) {
                        const noResultsDiv = document.createElement('div');
                        noResultsDiv.className = 'no-results';
                        noResultsDiv.innerHTML = `
                    <i class="fa-solid fa-sad-tear"></i>
                    <p>No tools found matching "<strong>${escapeHtml(searchTerm)}</strong>"</p>
                    <p style="font-size:0.8rem; margin-top:8px;">Try a different search term or browse all tools</p>
                `;
                        toolsGrid.appendChild(noResultsDiv);
                    } else {
                        existingNoResults.style.display = 'block';
                        const strongEl = existingNoResults.querySelector('strong');
                        if (strongEl) strongEl.textContent = searchTerm;
                    }
                } else {
                    if (existingNoResults) {
                        existingNoResults.style.display = 'none';
                    }
                }

                if (searchTerm !== '') {
                    clearBtn.style.display = 'block';
                } else {
                    clearBtn.style.display = 'none';
                }
            }

            function escapeHtml(str) {
                if (!str) return '';
                return str.replace(/[&<>]/g, function (m) {
                    if (m === '&') return '&amp;';
                    if (m === '<') return '&lt;';
                    if (m === '>') return '&gt;';
                    return m;
                });
            }

            function clearSearch() {
                searchInput.value = '';
                performSearch();
                searchInput.focus();
            }

            let debounceTimer;
            function debounceSearch() {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    performSearch();
                }, 200);
            }

            window.filterTools = function (cat, btn) {
                document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                activeFilter = cat;
                performSearch();
            };

            function setupNeonEffects() {
                const searchWrapper = document.getElementById('searchWrapper');
                const searchInputEl = document.getElementById('searchInput');

                searchInputEl.addEventListener('focus', () => {
                    searchWrapper.classList.add('neon-glow');
                    searchInputEl.classList.add('neon-effect');
                });

                searchInputEl.addEventListener('blur', () => {
                    searchWrapper.classList.remove('neon-glow');
                });

                setInterval(() => {
                    if (document.activeElement !== searchInputEl) {
                        searchInputEl.style.transition = 'all 0.3s ease';
                    }
                }, 100);
            }

            function bindEvents() {
                searchInput.addEventListener('input', debounceSearch);
                clearBtn.addEventListener('click', clearSearch);
                searchInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') {
                        clearSearch();
                    }
                });
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => {
                    initToolCards();
                    bindEvents();
                    setupNeonEffects();
                    performSearch(); 
                });
            } else {
                initToolCards();
                bindEvents();
                setupNeonEffects();
                performSearch();
            }

            const observer = new MutationObserver(function (mutations) {
                mutations.forEach(function (mutation) {
                    if (mutation.type === 'childList') {
                        initToolCards();
                        performSearch();
                    }
                });
            });

            if (toolsGrid) {
                observer.observe(toolsGrid, { childList: true, subtree: false });
            }
        })();
