/* Progressive enhancement only: all content, links and FAQs work without JS. */
(() => {
  'use strict';
  const root = document.getElementById('pzg-about');
  if (!root) return;
  root.querySelectorAll('img').forEach(img => {
    const fallback = () => { img.style.visibility = 'hidden'; };
    img.addEventListener('error', fallback, { once: true });
    if (img.complete && img.naturalWidth === 0) fallback();
  });
  const button = root.querySelector('#pzg-map-button');
  const data = root.querySelector('#pzg-country-data');
  const container = root.querySelector('#pzg-map');
  const status = root.querySelector('#pzg-map-status');
  if (!button || !data || !container || !status) return;
  let countries;
  try { countries = JSON.parse(data.textContent); } catch { return; }
  if (!countries || !Object.keys(countries).length) return;
  button.hidden = false;

  function loadAsset(tag, url) {
    return new Promise((resolve, reject) => {
      const el = document.createElement(tag);
      const timer = setTimeout(() => { el.remove(); reject(new Error('Asset timeout')); }, 12000);
      el.onload = () => { clearTimeout(timer); resolve(); };
      el.onerror = () => { clearTimeout(timer); el.remove(); reject(new Error('Asset failed')); };
      if (tag === 'link') { el.rel = 'stylesheet'; el.href = url; }
      else { el.src = url; el.async = true; }
      document.head.appendChild(el);
    });
  }
  let assets;
  function loadLibrary() {
    if (!assets) assets = Promise.all([
      loadAsset('link', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'),
      window.maplibregl ? Promise.resolve() : loadAsset('script', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js')
    ]).catch(error => { assets = null; throw error; });
    return assets;
  }
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Loading the map…';
    let map;
    const controller = new AbortController();
    const fetchTimer = setTimeout(() => controller.abort(), 12000);
    try {
      const [, coordinates] = await Promise.all([
        loadLibrary(),
        fetch('https://cdn.photozonegraphy.com/data/country_coordinates.json', { signal: controller.signal })
          .then(response => { if (!response.ok) throw new Error('Coordinates unavailable'); return response.json(); })
      ]);
      clearTimeout(fetchTimer);
      const features = Object.entries(countries).flatMap(([name, kind]) => {
        const point = coordinates[name];
        return Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
          ? [{ type: 'Feature', properties: { name, kind }, geometry: { type: 'Point', coordinates: point } }]
          : [];
      });
      if (!features.length) throw new Error('No mapped countries');
      container.hidden = false;
      map = new window.maplibregl.Map({ container, style: 'https://tiles.openfreemap.org/styles/liberty', center: [10, 20], zoom: 1.1, scrollZoom: false, cooperativeGestures: true, attributionControl: { compact: true } });
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Map timeout')), 15000);
        const failed = () => { clearTimeout(timer); reject(new Error('Map failed')); };
        map.once('error', failed);
        map.once('load', () => { clearTimeout(timer); map.off('error', failed); resolve(); });
      });
      map.addSource('pzg-countries', { type: 'geojson', data: { type: 'FeatureCollection', features } });
      map.addLayer({ id: 'pzg-countries', type: 'circle', source: 'pzg-countries', paint: { 'circle-radius': 6, 'circle-color': '#206346', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' } });
      map.on('click', 'pzg-countries', event => {
        const feature = event.features && event.features[0];
        if (!feature) return;
        const kind = feature.properties.kind;
        const label = kind === 'both' ? 'Members & visitors' : kind === 'user' ? 'Members' : 'Visitors';
        new window.maplibregl.Popup().setLngLat(feature.geometry.coordinates).setText(`${feature.properties.name} · ${label}`).addTo(map);
      });
      map.on('mouseenter', 'pzg-countries', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'pzg-countries', () => { map.getCanvas().style.cursor = ''; });
      button.hidden = true;
      status.textContent = `${features.length} countries mapped. Select a marker for details. The full country list remains available above.`;
      container.tabIndex = -1;
      container.focus({ preventScroll: true });
    } catch {
      if (map) map.remove();
      container.hidden = true;
      status.textContent = 'The map could not load. You can still explore every country in the list above.';
      button.textContent = 'Try loading the map again';
      button.disabled = false;
    } finally {
      clearTimeout(fetchTimer);
      controller.abort();
    }
  });
})();
