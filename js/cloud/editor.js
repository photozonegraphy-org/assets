/**
 * PhotoZone Cloud — photo editor (crop, rotate, flip, filters). Works in the browser; the original is never changed.
 * "Save as copy" uploads the edited photo as a new file. PZCEditor.open({ name, source: async () => Blob, onSave: (File) => void })
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h;
  const PRESETS = [['none', 'Original', ''], ['bw', 'Black & white', 'grayscale(1)'], ['sepia', 'Sepia', 'sepia(.8)'], ['warm', 'Warm', 'sepia(.25) saturate(1.3) hue-rotate(-10deg)'], ['cool', 'Cool', 'saturate(1.1) hue-rotate(15deg) brightness(1.03)'], ['vivid', 'Vivid', 'saturate(1.6) contrast(1.1)'], ['fade', 'Fade', 'contrast(.85) brightness(1.1) saturate(.8)']];
  const ASPECTS = [[0, 'Free'], [1, '1:1'], [4 / 3, '4:3'], [3 / 2, '3:2'], [16 / 9, '16:9'], [3 / 4, '3:4'], [9 / 16, '9:16']];

  async function open(o) {
    let bmp;
    try { bmp = await createImageBitmap(await o.source()); } catch (e) { return PZC.toast(e.message || 'Could not open this photo.', 'err'); }
    const st = { rot: 0, flip: false, aspect: 0, zoom: 1, px: 0.5, py: 0.5, b: 100, c: 100, s: 100, preset: 'none' };
    const view = h('canvas', { class: 'pzed-canvas' });
    const supportsFilter = 'filter' in view.getContext('2d');

    const rotated = (maxSide) => {                                         // the whole image, rotated/flipped, at most maxSide px
      const sc = Math.min(1, maxSide / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * sc), hh = Math.round(bmp.height * sc), turn = st.rot % 180 !== 0;
      const c = document.createElement('canvas'); c.width = turn ? hh : w; c.height = turn ? w : hh;
      const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate((st.rot * Math.PI) / 180); if (st.flip) x.scale(-1, 1); x.drawImage(bmp, -w / 2, -hh / 2, w, hh);
      return c;
    };
    const render = (target, maxSide) => {
      const rc = rotated(maxSide), a = st.aspect || rc.width / rc.height;
      let cw = rc.width, ch = cw / a; if (ch > rc.height) { ch = rc.height; cw = ch * a; }
      cw /= st.zoom; ch /= st.zoom;
      const sx = (rc.width - cw) * st.px, sy = (rc.height - ch) * st.py, sc = Math.min(1, maxSide / Math.max(cw, ch));
      target.width = Math.max(1, Math.round(cw * sc)); target.height = Math.max(1, Math.round(ch * sc));
      const x = target.getContext('2d'); if (supportsFilter) x.filter = 'brightness(' + st.b + '%) contrast(' + st.c + '%) saturate(' + st.s + '%) ' + (PRESETS.find((p) => p[0] === st.preset) || [0, 0, ''])[2];
      x.drawImage(rc, sx, sy, cw, ch, 0, 0, target.width, target.height);
    };
    let raf = 0; const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => render(view, 1100)); };

    const slider = (label, key, min, max, step) => { const i = h('input', { type: 'range', min, max, step: step || 1, value: st[key] }); i.addEventListener('input', () => { st[key] = Number(i.value); redraw(); }); return h('label', { class: 'pzed-row' }, h('span', { text: label }), i); };
    const aspectSel = h('select', { class: 'pzc-select' }, ASPECTS.map(([v, t]) => h('option', { value: v, text: t }))); aspectSel.addEventListener('change', () => { st.aspect = Number(aspectSel.value); st.zoom = 1; st.px = st.py = 0.5; reset(); redraw(); });
    const sliders = [slider('Zoom', 'zoom', 1, 4, 0.05), slider('Left ↔ right', 'px', 0, 1, 0.01), slider('Up ↕ down', 'py', 0, 1, 0.01), slider('Brightness', 'b', 40, 180), slider('Contrast', 'c', 40, 180), slider('Colour', 's', 0, 220)];
    const keys = ['zoom', 'px', 'py', 'b', 'c', 's'];
    const reset = () => sliders.forEach((l, i) => { l.lastChild.value = st[keys[i]]; });
    const btn = (txt, fn) => h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', onclick: fn }, txt);
    const presets = h('div', { class: 'pzed-presets' }, PRESETS.map(([k, t]) => btn(t, () => { st.preset = k; redraw(); })));
    const panel = h('div', { class: 'pzed-panel' },
      h('div', { class: 'pzc-row' }, btn('⟲ Rotate', () => { st.rot = (st.rot + 270) % 360; redraw(); }), btn('⟳ Rotate', () => { st.rot = (st.rot + 90) % 360; redraw(); }), btn('⇋ Flip', () => { st.flip = !st.flip; redraw(); })),
      h('label', { class: 'pzed-row' }, h('span', { text: 'Crop shape' }), aspectSel), ...sliders, h('div', { class: 'pzed-sub', text: 'Looks' }), presets,
      supportsFilter ? null : h('p', { class: 'pzc-hint', text: 'Your browser does not support colour filters in the editor; crop and rotate still work.' }),
      btn('Reset everything', () => { Object.assign(st, { rot: 0, flip: false, aspect: 0, zoom: 1, px: 0.5, py: 0.5, b: 100, c: 100, s: 100, preset: 'none' }); aspectSel.value = '0'; reset(); redraw(); }));

    PZC.modal({
      title: 'Edit · ' + o.name, wide: true, body: h('div', { class: 'pzed' }, h('div', { class: 'pzed-stage' }, view), panel),
      onClose: () => { if (bmp.close) bmp.close(); },
      actions: [{ label: 'Cancel' }, {
        label: 'Save as copy', primary: true, onClick: () => {
          const out = document.createElement('canvas'); render(out, 4096);
          const png = /\.png$/i.test(o.name), type = png ? 'image/png' : 'image/jpeg', base = o.name.replace(/\.[^.]+$/, '');
          out.toBlob((b) => { if (!b) return PZC.toast('Could not save the edited photo.', 'err'); o.onSave(new File([b], base + '-edited.' + (png ? 'png' : 'jpg'), { type })); PZC.toast('Uploading your edited copy…'); }, type, 0.92);
        }
      }]
    });
    redraw();
  }
  function drawWatermark(x, cw, ch, o) {
    const c = { width: cw, height: ch };
    x.save();
    const fs = Math.max(14, Math.round(Math.min(c.width, c.height) * (o.size / 100)));
    x.font = '600 ' + fs + 'px system-ui, -apple-system, Segoe UI, sans-serif'; x.textBaseline = 'middle'; x.globalAlpha = o.opacity; x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = fs / 6;
    const tw = x.measureText(o.text).width, pad = fs * 0.9;
    if (o.position === 'tile') {
      x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 6);
      const sx = tw + fs * 3, sy = fs * 4.2; let row = 0;
      for (let yy = -c.height; yy < c.height; yy += sy, row++) for (let xx = -c.width; xx < c.width; xx += sx) x.fillText(o.text, xx + (row % 2 ? sx / 2 : 0), yy);
      x.restore();
    } else { const p = { br: [c.width - tw - pad, c.height - pad], bl: [pad, c.height - pad], tr: [c.width - tw - pad, pad], tl: [pad, pad], center: [(c.width - tw) / 2, c.height / 2] }[o.position] || [pad, pad]; x.fillText(o.text, p[0], p[1]); }
    x.restore();
  }
  /** Text watermark on a photo; position: br | bl | tr | tl | center | tile. maxSide shrinks big photos (0 = keep size). Returns a JPEG blob. */
  async function watermark(blob, o) {
    const bmp = await createImageBitmap(blob), sc = o.maxSide ? Math.min(1, o.maxSide / Math.max(bmp.width, bmp.height)) : 1;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
    drawWatermark(x, c.width, c.height, o);
    return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
  }
  window.PZCEditor = { open, watermark, drawWatermark };
})();
