const SHEET_CSV_URL       = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpZad5P5YkjubitrllbK1lE_VyhyWfICIhYtZjvGSDmkt8idDtqpWeDSF4HweoDOptlA0DgOENev6E/pub?gid=0&single=true&output=csv';
        const CACHE_KEY           = 'photozone_home_stats';
        const CACHE_TIMESTAMP_KEY = 'photozone_home_stats_timestamp';
        const CACHE_HASH_KEY      = 'photozone_home_stats_hash';
        const CACHE_DURATION      = 30 * 60 * 1000;
        async function getContentHash(text) {
            const data = new TextEncoder().encode(text);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2,'0')).join('');
        }

        function parseStatsFromCSV(csvText) {
            const statsMap = {};
            csvText.trim().split('\n').forEach(row => {
                const match = row.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g);
                if (!match || match.length < 2) return;
                const label = match[0].replace(/^"|"$/g,'').trim();
                const value = parseInt(match[1].replace(/^"|"$/g,'').trim(), 10);
                if (!isNaN(value)) statsMap[label] = value;
            });
            return statsMap;
        }

        function animateNumberHome(element, targetValue) {
            if (!element) return;
            if (element._animationInterval) clearInterval(element._animationInterval);
            let current = 0;
            const step = targetValue / 50;
            element._animationInterval = setInterval(() => {
                current += step;
                if (current >= targetValue) {
                    element.textContent = targetValue.toLocaleString();
                    clearInterval(element._animationInterval);
                    element._animationInterval = null;
                } else {
                    element.textContent = Math.floor(current).toLocaleString();
                }
            }, 20);
        }

        function updateStatsUIHome(stats) {
            const labelMappings = {
                'jury members':         'Jurors',
                'photographers joined': 'Photographers Joined',
                'notification panel':   'Notification Panel',
                'images published':     'Images Published',
                'website visits':       'Website Visits',
                'instagram followers':  'Followers'
            };
            const statsLookup = {};
            Object.keys(stats).forEach(k => { statsLookup[k.toLowerCase()] = stats[k]; });

            document.querySelectorAll('#stats-grid .stat-box').forEach(box => {
                const h3 = box.querySelector('h3');
                const numberDiv = box.querySelector('.number');
                const p = box.querySelector('p');
                if (!h3 || !numberDiv) return;
                const label = h3.innerText.trim().toLowerCase();
                let val = stats[labelMappings[label]] ?? statsLookup[label];
                if (label === 'instagram followers') val = stats['Followers'] ?? val;
                if (val === undefined || val === null) return;

                numberDiv.setAttribute('data-target', val);
                numberDiv.textContent = '0';

                const rect = box.getBoundingClientRect();
                if (rect.top < window.innerHeight - 100 && rect.bottom > 0) {
                    animateNumberHome(numberDiv, val);
                } else {
                    const obs = new IntersectionObserver(entries => {
                        entries.forEach(entry => {
                            if (entry.isIntersecting) { animateNumberHome(numberDiv, val); obs.unobserve(numberDiv); }
                        });
                    }, { threshold: 0.3 });
                    obs.observe(numberDiv);
                }

                if (label === 'photographers joined' && p && stats['Countries']) {
                    p.textContent = `From ${stats['Countries']} countries worldwide`;
                }
            });
        }

        async function loadHomeStats() {
            const now = Date.now();
            const cachedTimestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
            const cachedHash      = localStorage.getItem(CACHE_HASH_KEY);
            const cachedData      = localStorage.getItem(CACHE_KEY);
            if (cachedData && cachedTimestamp && (now - parseInt(cachedTimestamp)) < CACHE_DURATION) {
                updateStatsUIHome(JSON.parse(cachedData)); return;
            }
            try {
                const response = await fetch(SHEET_CSV_URL);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const csvText = await response.text();
                const newHash = await getContentHash(csvText);
                let stats;
                if (cachedHash === newHash && cachedData) {
                    stats = JSON.parse(cachedData);
                    localStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());
                } else {
                    stats = parseStatsFromCSV(csvText);
                    localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
                    localStorage.setItem(CACHE_HASH_KEY, newHash);
                    localStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());
                }
                updateStatsUIHome(stats);
            } catch(e) {
                if (cachedData) updateStatsUIHome(JSON.parse(cachedData));
            }
        }

        loadHomeStats();
        setInterval(() => { if (!document.hidden) loadHomeStats(); }, CACHE_DURATION);
