(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- broken image fallbacks (staff photos, contributor avatars) ---- */
  function initials(t) {
    return (t || '').split(',')[0].trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.closest('.av, .juror-photo')) return;
    img.style.display = 'none';
    var p = img.parentElement;
    if (p.classList.contains('juror-photo')) { p.classList.add('noimg'); p.setAttribute('data-i', initials(img.alt)); }
  }, true);

  /* ---- reveal ---- */
  var rs = $$('[data-r]');
  function show(el) { el.classList.add('in'); setTimeout(function () { el.removeAttribute('data-r'); }, 1200); }
  if (rs.length) {
    if ('IntersectionObserver' in window) {
      var ro = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { ro.unobserve(x.target); show(x.target); } });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      rs.forEach(function (r) { ro.observe(r); });
    } else rs.forEach(show);
  }

  /* ---- count-up ---- */
  function run(el) {
    var to = Number(el.getAttribute('data-count')) || 0, t0 = null, dur = 1400;
    function f(t) {
      t0 = t0 || t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString();
      if (p < 1) requestAnimationFrame(f); else el.textContent = to.toLocaleString();
    }
    requestAnimationFrame(f);
  }
  var nums = $$('[data-count]');
  if (nums.length && 'IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { co.unobserve(x.target); run(x.target); } });
    }, { threshold: 0.4 });
    nums.forEach(function (n) { n.textContent = '0'; co.observe(n); });
  }

  /* ---- community map ---- */
  function initMap() {
    var container = $('#communityMap');
    if (!container || container.dataset.initialized) return;
    container.dataset.initialized = 'true';
    var wrapper = container.closest('.map-wrap');
    var statusEl = $('#mapStatus');
    var fallback = $('#communityMapFallback');
    var markerGroup = $('#fallbackMarkers');
    var countryList = $('#communityCountryList');
    var colors = { user: '#2563eb', visitor: '#b58110', both: '#0b6e5c' };
    var labels = { user: 'Registered members', visitor: 'Visitors', both: 'Members & visitors' };
    var countryStatus = {};
    try {
      var parsed = JSON.parse(($('#communityMapCountries') || {}).textContent || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) countryStatus = parsed;
    } catch (_) { }
    var names = Object.keys(countryStatus).filter(function (n) { return Object.prototype.hasOwnProperty.call(colors, countryStatus[n]); });
    var features = [], map, ready = false, stopped = false, resizeObserver, loadTimer;
    var state = names.length ? 'loading' : 'empty';

    function updateStatus() {
      var view = ready ? 'Interactive map' : 'World overview';
      var detail = state === 'loading' ? 'loading country markers'
        : state === 'failed' ? 'country locations unavailable'
        : state === 'empty' ? 'no country data yet'
        : features.length + ' of ' + names.length + ' countries located';
      if (statusEl) statusEl.textContent = view + ' \u00b7 ' + detail;
    }
    updateStatus();

    names.sort(function (a, b) { return a.localeCompare(b); }).forEach(function (n) {
      var li = document.createElement('li');
      li.textContent = n + ' \u00b7 ' + labels[countryStatus[n]];
      countryList.appendChild(li);
    });
    if (names.length) countryList.closest('details').hidden = false;

    function setDots(ti) { if (markerGroup) $$('circle', markerGroup).forEach(function (d) { d.setAttribute('tabindex', ti); }); }

    function showFallback() {
      ready = false;
      wrapper.classList.remove('is-interactive');
      container.setAttribute('aria-hidden', 'true');
      container.setAttribute('inert', '');
      if (fallback) fallback.removeAttribute('aria-hidden');
      setDots('0');
      updateStatus();
    }
    function resizeMap() { if (map && !stopped) map.resize(); }
    function stopMap() {
      if (stopped) return;
      stopped = true;
      clearTimeout(loadTimer);
      showFallback();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resizeMap);
      try { if (map) map.remove(); } catch (_) { }
    }

    function drawFallbackMarkers() {
      if (!markerGroup) return;
      var ns = 'http://www.w3.org/2000/svg';
      while (markerGroup.firstChild) markerGroup.removeChild(markerGroup.firstChild);
      features.forEach(function (f) {
        var name = f.properties.name, status = f.properties.status;
        var c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', (f.geometry.coordinates[0] + 180) * 1000 / 360);
        c.setAttribute('cy', (90 - f.geometry.coordinates[1]) * 500 / 180);
        c.setAttribute('r', '5');
        c.setAttribute('fill', colors[status]);
        c.setAttribute('stroke', '#fff');
        c.setAttribute('stroke-width', '1.5');
        c.setAttribute('class', 'fallback-marker');
        c.setAttribute('tabindex', ready ? '-1' : '0');
        c.setAttribute('role', 'button');
        c.setAttribute('aria-label', name + ': ' + labels[status]);
        var t = document.createElementNS(ns, 'title');
        t.textContent = name + ' \u00b7 ' + labels[status];
        c.appendChild(t);
        var select = function () { if (statusEl) statusEl.textContent = t.textContent; };
        c.addEventListener('click', select);
        c.addEventListener('focus', select);
        c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); } });
        markerGroup.appendChild(c);
      });
    }

    function syncMarkers() {
      if (!map || !ready || stopped) return;
      var data = { type: 'FeatureCollection', features: features };
      var src = map.getSource('pzg-countries');
      if (src) { src.setData(data); return; }
      map.addSource('pzg-countries', { type: 'geojson', data: data });
      map.addLayer({
        id: 'pzg-country-dots', type: 'circle', source: 'pzg-countries',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 5, 5, 8],
          'circle-color': ['match', ['get', 'status'], 'user', colors.user, 'visitor', colors.visitor, colors.both],
          'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff'
        }
      });
      var popup = new window.maplibregl.Popup({ closeButton: true, closeOnClick: true, offset: 12 });
      var open = function (e) {
        var f = e.features && e.features[0];
        if (!f) return;
        popup.setLngLat(f.geometry.coordinates).setText(f.properties.name + ' \u00b7 ' + labels[f.properties.status]).addTo(map);
      };
      map.on('click', 'pzg-country-dots', open);
      map.on('mouseenter', 'pzg-country-dots', function (e) { map.getCanvas().style.cursor = 'pointer'; open(e); });
      map.on('mouseleave', 'pzg-country-dots', function () { map.getCanvas().style.cursor = ''; });
    }

    if (names.length) {
      var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 12000);
      fetch('https://cdn.photozonegraphy.com/data/country_coordinates.json', { signal: ctl.signal, credentials: 'omit' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (coords) {
          clearTimeout(timer);
          if (!coords || typeof coords !== 'object') throw new Error('Invalid coordinates');
          var norm = function (v) { return v.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
          var lookup = {};
          Object.keys(coords).forEach(function (k) { lookup[norm(k)] = coords[k]; });
          features = names.reduce(function (acc, n) {
            var p = lookup[norm(n)];
            if (!Array.isArray(p) || p.length < 2) return acc;
            var lon = p[0], lat = p[1];
            if (!isFinite(lon) || !isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return acc;
            acc.push({ type: 'Feature', properties: { name: n, status: countryStatus[n] }, geometry: { type: 'Point', coordinates: [lon, lat] } });
            return acc;
          }, []);
          state = 'loaded';
          drawFallbackMarkers(); syncMarkers(); updateStatus();
        }).catch(function () { state = 'failed'; updateStatus(); });
    }

    if (!window.maplibregl) return;
    try {
      map = new window.maplibregl.Map({
        container: container, style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [10, 20], zoom: 1.1, minZoom: 0.5,
        attributionControl: { compact: true }, cooperativeGestures: true
      });
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
      loadTimer = setTimeout(function () { if (!ready) stopMap(); }, 15000);
      map.on('load', function () {
        if (stopped) return;
        clearTimeout(loadTimer);
        ready = true;
        syncMarkers();
        wrapper.classList.add('is-interactive');
        container.removeAttribute('aria-hidden');
        container.removeAttribute('inert');
        if (fallback) fallback.setAttribute('aria-hidden', 'true');
        setDots('-1');
        resizeMap();
        updateStatus();
      });
      map.on('error', stopMap);
      map.on('webglcontextlost', stopMap);
      if ('ResizeObserver' in window) { resizeObserver = new ResizeObserver(resizeMap); resizeObserver.observe(container); }
      else window.addEventListener('resize', resizeMap, { passive: true });
    } catch (_) { stopMap(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMap, { once: true });
  else initMap();
})();
