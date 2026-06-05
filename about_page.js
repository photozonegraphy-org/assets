const dotsEl = document.getElementById('h-dots');
if (dotsEl) {
    for (let i = 0; i < 42; i++) {
        const s = document.createElement('span'); dotsEl.appendChild(s);
    }
}

const rObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); }
    });
}, { threshold: .08, rootMargin: '0px 0px -36px 0px' });
document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));

if (window.matchMedia('(min-width:900px) and (pointer:fine)').matches) {
    const heroImg = document.querySelector('.hero-img-frame img');
    if (heroImg) {
        window.addEventListener('scroll', () => {
            heroImg.style.transform = `translateY(${window.scrollY * 0.05}px)`;
        }, { passive: true });
    }
}

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpZad5P5YkjubitrllbK1lE_VyhyWfICIhYtZjvGSDmkt8idDtqpWeDSF4HweoDOptlA0DgOENev6E/pub?gid=0&single=true&output=csv';
const CACHE_KEY = 'photozone_home_stats';
const CACHE_TIMESTAMP_KEY = 'photozone_home_stats_timestamp';
const CACHE_HASH_KEY = 'photozone_home_stats_hash';
const CACHE_DURATION = 30 * 60 * 1000;

async function getContentHash(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function parseStatsFromCSV(csvText) {
    const rows = csvText.trim().split('\n').map(row => {
        const match = row.match(/(".*?"|[^,]+)(?=\s*,|\s*$)/g);
        if (!match) return [];
        return match.map(val => val.replace(/^"|"$/g, '').trim());
    });

    const statsMap = {};
    rows.forEach(row => {
        if (row.length >= 2) {
            const label = row[0].trim();
            const value = parseInt(row[1], 10);
            if (!isNaN(value)) {
                statsMap[label] = value;
            }
        }
    });

    console.log('📊 Parsed homepage stats from CSV:', statsMap);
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
            element.setAttribute('data-animated', 'true');
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 20);
}
function updateStatsUIHome(stats) {
    console.log('🎯 Updating ALL stats with live data:', stats);

    const statMappings = [
        { csvLabel: 'Photographers Joined', selector: '.stats-grid .s-card:nth-child(1) .s-card-num', fallbackTarget: 4882, context: 'Photographers Participated' },
        { csvLabel: 'Countries', selector: '.stats-grid .s-card:nth-child(2) .s-card-num', fallbackTarget: 44, context: 'Countries Reached' },
        { csvLabel: 'Certificates Issued', selector: '.stats-grid .s-card:nth-child(3) .s-card-num', fallbackTarget: 200, context: 'Certificates Issued' },
        { csvLabel: 'Images Published', selector: '.stats-grid .s-card:nth-child(4) .s-card-num', fallbackTarget: 350, context: 'Photos Showcased' },
        { csvLabel: 'Followers', selector: '.stats-grid .s-card:nth-child(5) .s-card-num', fallbackTarget: 965, context: 'Instagram Followers' },
        { csvLabel: 'Jurors', selector: '.stats-grid .s-card:nth-child(6) .s-card-num', fallbackTarget: 6, context: 'International Jurors' },
        { csvLabel: 'Website Visits', selector: '.stats-grid .s-card:nth-child(7) .s-card-num', fallbackTarget: 17, context: 'Website Visits' },
        { csvLabel: 'Website Event Count', selector: '.stats-grid .s-card:nth-child(8) .s-card-num', fallbackTarget: 36241, context: 'Total Platform Events' }
    ];

    const heroFloatNum = document.querySelector('.h-float-1 .hf-num');
    if (heroFloatNum && stats['Photographers Joined']) {
        animateNumberHome(heroFloatNum, stats['Photographers Joined']);
    }

    const countryPill = document.querySelector('.h-float-2 .hf-pill');
    if (countryPill && stats['Countries']) {
        countryPill.innerHTML = `<span class="hf-pill-dot"></span> ${stats['Countries']} Countries Active`;
    }

    const countriesFeature = document.querySelector('.feat-grid .feat:nth-child(2) span');
    if (countriesFeature && stats['Countries']) {
        countriesFeature.textContent = `${stats['Countries']} countries worldwide`;
    }

    const certificatesFeature = document.querySelector('.feat-grid .feat:nth-child(3) span');
    if (certificatesFeature && stats['Certificates Issued']) {
        certificatesFeature.textContent = `${stats['Certificates Issued']}+ issued to winners`;
    }

    statMappings.forEach((mapping, index) => {
        let statValue = stats[mapping.csvLabel];

        if (mapping.csvLabel === 'Countries' && index === 6) {
            statValue = stats['Countries'];
        }

        const element = document.querySelector(mapping.selector);
        if (element && statValue !== undefined && statValue !== null) {
            console.log(`✅ Updating ${mapping.context}: ${statValue}`);
            const targetNum = parseInt(statValue, 10);
            if (!isNaN(targetNum)) {
                element.setAttribute('data-target', targetNum);
                element.textContent = '0';
                // Animate when visible
                const rect = element.closest('.s-card')?.getBoundingClientRect();
                const isVisible = rect ? (rect.top < window.innerHeight - 100 && rect.bottom > 0) : false;
                if (isVisible) {
                    animateNumberHome(element, targetNum);
                } else {
                    const observer = new IntersectionObserver((entries) => {
                        entries.forEach(entry => {
                            if (entry.isIntersecting) {
                                animateNumberHome(element, targetNum);
                                observer.unobserve(element);
                            }
                        });
                    }, { threshold: 0.3 });
                    observer.observe(element);
                }
            }
        } else if (element && mapping.fallbackTarget) {
            console.warn(`⚠️ No stat for ${mapping.csvLabel}, using fallback: ${mapping.fallbackTarget}`);
            element.setAttribute('data-target', mapping.fallbackTarget);
        }
    });

    const aboutCountriesText = document.querySelector('.about-text .hl.green');
    if (aboutCountriesText && stats['Countries']) {
        aboutCountriesText.textContent = stats['Countries'];
    }

    const juryCountriesCount = document.querySelector('.jury-grid');
    if (juryCountriesCount && stats['Countries']) {
    }
}

async function loadHomeStats() {
    const now = Date.now();
    const cachedTimestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    const cachedHash = localStorage.getItem(CACHE_HASH_KEY);
    const cachedData = localStorage.getItem(CACHE_KEY);

    let shouldFetch = true;
    let stats = null;

    if (cachedData && cachedTimestamp && (now - parseInt(cachedTimestamp)) < CACHE_DURATION) {
        stats = JSON.parse(cachedData);
        shouldFetch = false;
        console.log('📦 Using cached stats from', new Date(parseInt(cachedTimestamp)).toLocaleTimeString());
        updateStatsUIHome(stats);
    }

    if (shouldFetch) {
        try {
            console.log('🌐 Fetching fresh stats from Google Sheets CSV...');
            const response = await fetch(SHEET_CSV_URL);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const csvText = await response.text();
            const newHash = await getContentHash(csvText);

            if (cachedHash === newHash && cachedData) {
                console.log('✅ Content unchanged, updating timestamp only');
                localStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());
                stats = JSON.parse(cachedData);
            } else {
                console.log('🔄 Content changed, updating cache');
                stats = parseStatsFromCSV(csvText);
                localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
                localStorage.setItem(CACHE_HASH_KEY, newHash);
                localStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());
            }
            updateStatsUIHome(stats);
        } catch (error) {
            console.error('❌ Error fetching sheet data:', error);
            if (cachedData) {
                console.log('⚠️ Using expired cache as fallback');
                stats = JSON.parse(cachedData);
                updateStatsUIHome(stats);
            } else {
                console.log('⚠️ No cache available, using static values');
                document.querySelectorAll('.stats-grid .s-card-num[data-target]').forEach(el => {
                    const target = parseInt(el.getAttribute('data-target'), 10);
                    if (target && !isNaN(target) && target > 0) {
                        animateNumberHome(el, target);
                    }
                });
            }
        }
    }
}

setInterval(() => {
    if (!document.hidden) {
        console.log('🔄 Background refresh checking for updates...');
        loadHomeStats();
    }
}, CACHE_DURATION);

document.addEventListener('DOMContentLoaded', () => {
    loadHomeStats();
});