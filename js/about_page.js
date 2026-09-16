/* PhotoZone Graphy About page. The embedded world outline is always the baseline. */
(() => {
  'use strict';
  const start = () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelectorAll('img.staff-photo').forEach(img => {
      const replace = () => {
        if (img.hidden) return;
        img.hidden = true;
        const placeholder = document.createElement('div');
        placeholder.className = 'staff-photo photo-placeholder';
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', img.alt || 'Team member portrait unavailable');
        placeholder.textContent = (img.alt.split(',')[0] || '?').trim().split(/\s+/).slice(0, 3).map(word => word[0]).join('');
        img.after(placeholder);
      };
      img.addEventListener('error', replace, { once: true });
      if (img.complete && !img.naturalWidth) replace();
    });
    const dots = document.getElementById('h-dots');
    if (dots && !dots.childElementCount) {
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < 42; i++) fragment.appendChild(document.createElement('span'));
      dots.appendChild(fragment);
    }

    // Content is visible before animation, even if observers are unavailable.
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        });
      }, { threshold: .08, rootMargin: '0px 0px -36px 0px' });
      document.querySelectorAll('[data-r]').forEach(el => observer.observe(el));
    }

    const heroImage = document.querySelector('.hero-img-frame img');
    const finePointer = window.matchMedia('(min-width:900px) and (pointer:fine)');
    if (heroImage) {
      let scheduled = false;
      const update = () => {
        heroImage.style.transform = !reducedMotion.matches && finePointer.matches
          ? `translateY(${Math.min(window.scrollY * .05, 18)}px)` : '';
        scheduled = false;
      };
      window.addEventListener('scroll', () => {
        if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
      }, { passive: true });
      reducedMotion.addEventListener('change', update);
      finePointer.addEventListener('change', update);
    }

    // Render real values immediately; no dependency on scrolling or animation.
    document.querySelectorAll('[data-stat]').forEach(el => {
      const value = Number(el.dataset.target);
      el.textContent = Number.isFinite(value) ? value.toLocaleString() : '0';
    });

    // Native <details> also works with JavaScript disabled.
    const faqItems = document.querySelectorAll('details.faq-item');
    faqItems.forEach(item => item.addEventListener('toggle', () => {
      if (item.open) faqItems.forEach(other => { if (other !== item) other.open = false; });
    }));

    initMap();
  };

  async function fetchJSON(url, timeout = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  function initMap() {
    const container = document.getElementById('communityMap');
    if (!container || container.dataset.initialized) return;
    container.dataset.initialized = 'true';
    const wrapper = container.closest('.map-wrap');
    const statusEl = document.getElementById('mapStatus');
    const fallback = document.getElementById('communityMapFallback');
    const markerGroup = document.getElementById('fallbackMarkers');
    const countryList = document.getElementById('communityCountryList');
    const colors = { user: '#2563eb', visitor: '#b58110', both: '#1f6b45' };
    const labels = { user: 'Registered members', visitor: 'Visitors', both: 'Members & visitors' };
    let countryStatus = {};
    try {
      const parsed = JSON.parse(document.getElementById('communityMapCountries')?.textContent || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) countryStatus = parsed;
    } catch (_) { /* Base map is independent of the optional country data. */ }
    const names = Object.keys(countryStatus).filter(name => Object.hasOwn(colors, countryStatus[name]));
    let features = [];
    let map;
    let ready = false;
    let stopped = false;
    let resizeObserver;
    let loadTimer;
    let coordinateState = names.length ? 'loading' : 'empty';

    function updateStatus() {
      const view = ready ? 'Interactive map' : 'World overview';
      const detail = coordinateState === 'loading' ? 'loading country markers'
        : coordinateState === 'failed' ? 'country locations unavailable'
        : coordinateState === 'empty' ? 'no country data yet'
        : `${features.length} of ${names.length} countries located`;
      statusEl.textContent = `${view} · ${detail}`;
    }
    updateStatus();
    names.sort((a, b) => a.localeCompare(b)).forEach(name => {
      const li = document.createElement('li');
      li.textContent = `${name} · ${labels[countryStatus[name]]}`;
      countryList.appendChild(li);
    });
    if (names.length) countryList.closest('details').hidden = false;

    function showFallback() {
      ready = false;
      wrapper.classList.remove('is-interactive');
      container.setAttribute('aria-hidden', 'true');
      container.setAttribute('inert', '');
      fallback.removeAttribute('aria-hidden');
      markerGroup.querySelectorAll('circle').forEach(dot => dot.setAttribute('tabindex', '0'));
      updateStatus();
    }

    function stopMap() {
      if (stopped) return;
      stopped = true;
      clearTimeout(loadTimer);
      showFallback();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resizeMap);
      try { map?.remove(); } catch (_) { /* The SVG remains available. */ }
    }

    function resizeMap() { if (map && !stopped) map.resize(); }

    function drawFallbackMarkers() {
      const ns = 'http://www.w3.org/2000/svg';
      markerGroup.replaceChildren();
      features.forEach(feature => {
        const { name, status } = feature.properties;
        const [lon, lat] = feature.geometry.coordinates;
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', (lon + 180) * 1000 / 360);
        circle.setAttribute('cy', (90 - lat) * 500 / 180);
        circle.setAttribute('r', '5');
        circle.setAttribute('fill', colors[status]);
        circle.setAttribute('stroke', '#fff');
        circle.setAttribute('stroke-width', '1.5');
        circle.setAttribute('class', 'fallback-marker');
        circle.setAttribute('tabindex', ready ? '-1' : '0');
        circle.setAttribute('role', 'button');
        circle.setAttribute('aria-label', `${name}: ${labels[status]}`);
        const title = document.createElementNS(ns, 'title');
        title.textContent = `${name} · ${labels[status]}`;
        circle.appendChild(title);
        const select = () => { statusEl.textContent = title.textContent; };
        circle.addEventListener('click', select);
        circle.addEventListener('focus', select);
        circle.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
        });
        markerGroup.appendChild(circle);
      });
    }

    function syncMarkers() {
      if (!map || !ready || stopped) return;
      const data = { type: 'FeatureCollection', features };
      const source = map.getSource('pzg-countries');
      if (source) { source.setData(data); return; }
      map.addSource('pzg-countries', { type: 'geojson', data });
      map.addLayer({
        id: 'pzg-country-dots', type: 'circle', source: 'pzg-countries',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 5, 5, 8],
          'circle-color': ['match', ['get', 'status'], 'user', colors.user, 'visitor', colors.visitor, colors.both],
          'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff'
        }
      });
      const popup = new window.maplibregl.Popup({ closeButton: true, closeOnClick: true, offset: 12 });
      const showPopup = event => {
        const feature = event.features?.[0];
        if (!feature) return;
        popup.setLngLat(feature.geometry.coordinates)
          .setText(`${feature.properties.name} · ${labels[feature.properties.status]}`).addTo(map);
      };
      map.on('click', 'pzg-country-dots', showPopup);
      map.on('mouseenter', 'pzg-country-dots', event => {
        map.getCanvas().style.cursor = 'pointer';
        showPopup(event);
      });
      map.on('mouseleave', 'pzg-country-dots', () => { map.getCanvas().style.cursor = ''; });
    }

    // Coordinates enhance both map versions; they never gate the base map.
    if (names.length) {
      fetchJSON('https://cdn.photozonegraphy.com/data/country_coordinates.json')
        .then(coords => {
          if (!coords || typeof coords !== 'object') throw new Error('Invalid coordinates');
          const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const lookup = new Map(Object.entries(coords).map(([name, point]) => [normalize(name), point]));
          features = names.flatMap(name => {
            const point = lookup.get(normalize(name));
            if (!Array.isArray(point) || point.length < 2) return [];
            const [lon, lat] = point;
            if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return [];
            return [{ type: 'Feature', properties: { name, status: countryStatus[name] }, geometry: { type: 'Point', coordinates: [lon, lat] } }];
          });
          coordinateState = 'loaded';
          drawFallbackMarkers();
          syncMarkers();
          updateStatus();
        }).catch(() => { coordinateState = 'failed'; updateStatus(); });
    }

    // The library is deferred before this file; no timing poll or four-second race.
    if (!window.maplibregl) return;
    try {
      map = new window.maplibregl.Map({
        container, style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [10, 20], zoom: 1.1, minZoom: .5,
        attributionControl: { compact: true }, cooperativeGestures: true
      });
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
      loadTimer = setTimeout(() => { if (!ready) stopMap(); }, 15000);
      map.on('load', () => {
        if (stopped) return;
        clearTimeout(loadTimer);
        ready = true;
        syncMarkers();
        wrapper.classList.add('is-interactive');
        container.removeAttribute('aria-hidden');
        container.removeAttribute('inert');
        fallback.setAttribute('aria-hidden', 'true');
        markerGroup.querySelectorAll('circle').forEach(dot => dot.setAttribute('tabindex', '-1'));
        resizeMap();
        updateStatus();
      });
      // Return to the embedded outline if tiles fail or the graphics context is lost.
      map.on('error', stopMap);
      map.on('webglcontextlost', stopMap);
      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(resizeMap);
        resizeObserver.observe(container);
      } else window.addEventListener('resize', resizeMap, { passive: true });
    } catch (_) { stopMap(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
