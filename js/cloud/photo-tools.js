/**
 * PhotoZone Cloud — tools that work with files already in the Cloud. Everything runs on this device and originals are never changed.
 *   PZCPhotoTools.createPdf(ids, ctx)        send selected photos, in order, to the Image to PDF editor
 *   PZCPhotoTools.extractPages(file, ctx)    chosen PDF pages -> images in a chosen folder
 *   PZCPhotoTools.exportCopies(source, ctx)  reusable export presets: width, JPEG quality, file names, watermark, GPS removal
 */
(function () {
  'use strict';
  const PZC = window.PZC, h = PZC.h;
  const PDF_IMG = /\.(jpe?g|png|webp|gif|bmp)$/i;
  const EXPORTABLE = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const toBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
  const field = (label, control) => h('label', { class: 'pzt-field' }, h('span', { text: label }), control);
  const safeName = (s) => s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').replace(/^\.+/, '').trim().slice(0, 180);

  /** id -> name for the chosen files, in the chosen order (some may not be loaded on screen yet). */
  async function named(ids, ctx) {
    const have = new Map(ids.map((id) => [id, (ctx.file(id) || {}).name]));
    const missing = ids.filter((id) => !have.get(id));
    if (missing.length) (await PZC.api('export-list.php', { body: { file_ids: missing } })).files.forEach((f) => have.set(f.id, f.name));
    return ids.map((id) => ({ id, name: have.get(id) })).filter((f) => f.name);
  }

  /* =========================================================== create PDF */
  async function createPdf(ids, ctx) {
    const tab = window.open('about:blank', '_blank');                     // opened straight from the click, so it is not blocked
    try {
      const all = await named(ids, ctx), files = all.filter((f) => PDF_IMG.test(f.name));
      if (!files.length) throw new Error('Choose JPG, PNG, WebP, GIF or BMP photos.');
      if (files.length > 200) throw new Error('Choose 200 photos or fewer for one PDF.');
      if (files.length < all.length) PZC.toast(plural(all.length - files.length, 'file') + ' left out: not a photo the PDF editor can open.');
      const now = Date.now(), id = now.toString(36) + Math.random().toString(36).slice(2, 10);
      Object.keys(localStorage).filter((k) => k.startsWith('pzc_pdfjob_')).forEach((k) => { try { if (now - JSON.parse(localStorage.getItem(k)).at > 86400000) localStorage.removeItem(k); } catch (_) { localStorage.removeItem(k); } });
      localStorage.setItem('pzc_pdfjob_' + id, JSON.stringify({ at: now, files }));
      const url = '/tools/converter/img2pdf?cloudjob=' + id;
      if (tab) tab.location = url; else location.href = url;
    } catch (e) { if (tab) tab.close(); PZC.toast(e.message || 'Could not open the PDF editor.', 'err'); }
  }

  /* =========================================================== a destination folder */
  async function folderName(id, ctx) {
    if (id === null) return 'Library (top level)';
    const tree = await ctx.loadTree(), by = new Map(tree.map((f) => [+f.id, f])), out = [];
    for (let f = by.get(id), i = 0; f && i < 30; f = by.get(+f.parent_id), i++) out.unshift(f.name);
    return out.join(' / ') || 'Folder';
  }
  function destination(ctx, start, onChange) {
    let value = start;
    const name = h('b', { class: 'pzt-dest-name', text: 'Not chosen yet' });
    const set = async (v) => { value = v; name.textContent = v === undefined ? 'Not chosen yet' : await folderName(v, ctx); if (onChange) onChange(v); };
    const el = h('div', { class: 'pzt-dest' }, h('span', { text: 'Save into:' }), name,
      h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Choose folder', onclick: async () => { const v = await ctx.pickFolder({ title: 'Save into', ok: 'Choose' }); if (v !== undefined) set(v); } }));
    set(start);
    return { el, get: () => value };
  }

  /** Progress window with a Stop button. */
  function progress(title) {
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Starting…' }), ctl = { stop: false, finished: false };
    const m = PZC.modal({ title, body: h('div', null, h('div', { class: 'pzc-bar' }, fill), txt), onClose: () => { if (!ctl.finished) ctl.stop = true; }, actions: [{ label: 'Stop' }] });
    ctl.set = (done, total, note) => { fill.style.width = (total ? (done / total) * 100 : 0) + '%'; txt.textContent = note || done + ' of ' + total; };
    ctl.end = () => { ctl.finished = true; m.close(true); };
    return ctl;
  }
  const waitForRoom = async (ctx, ctl) => { while (!ctl.stop && ctx.pending() > 6) await sleep(400); };     // keeps memory low on big jobs

  /* =========================================================== extract PDF pages */
  async function extractPages(file, ctx) {
    const info = (await PZC.api('file-details.php', { method: 'GET', query: { id: file.id } })).file;
    const grid = h('div', { class: 'pzt-pages' }, h('p', { class: 'pzc-hint', text: 'Opening the PDF…' }));
    const count = h('span', { class: 'pzc-hint' }), chosen = new Set();
    let doc = null, observer = null;
    const format = h('select', { class: 'pzc-select' }, [['image/jpeg', 'JPEG'], ['image/png', 'PNG'], ['image/webp', 'WebP']].map(([v, t]) => h('option', { value: v, text: t })));
    const detail = h('select', { class: 'pzc-select' }, [[1.5, 'Standard'], [2.2, 'Sharp'], [3.2, 'Print']].map(([v, t]) => h('option', { value: v, text: t })));
    detail.value = '2.2';
    const dest = destination(ctx, info.folder_id);
    const paintCount = () => { count.textContent = doc ? chosen.size + ' of ' + doc.numPages + ' pages chosen · ' + plural(chosen.size, 'new image') : ''; };
    const boxes = [];
    const all = (on) => { boxes.forEach((b, i) => { b.checked = on; on ? chosen.add(i + 1) : chosen.delete(i + 1); }); paintCount(); };

    const save = async () => {
      if (!doc) throw new Error('The PDF is still opening.');
      if (!chosen.size) throw new Error('Tick the pages you need.');
      const folder = dest.get();
      if (folder === undefined) throw new Error('Choose where to save.');
      const pages = [...chosen].sort((a, b) => a - b), type = format.value, ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
      const base = file.name.replace(/\.pdf$/i, ''), pad = String(doc.numPages).length, scale = +detail.value, started = Date.now();
      setTimeout(async () => {
        const ctl = progress('Saving pages');
        let done = 0;
        try {
          for (const n of pages) {
            if (ctl.stop) break;
            ctl.set(done, pages.length, 'Page ' + n + ' · ' + done + ' of ' + pages.length + ' done');
            const page = await doc.getPage(n), vp = page.getViewport({ scale }), c = document.createElement('canvas');
            const fit = Math.min(1, Math.sqrt(36e6 / (vp.width * vp.height)));          // very large pages are kept within what a browser can draw
            const v = fit < 1 ? page.getViewport({ scale: scale * fit }) : vp;
            c.width = Math.round(v.width); c.height = Math.round(v.height);
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
            await page.render({ canvasContext: x, viewport: v }).promise;
            const blob = await toBlob(c, type, 0.92);
            if (!blob || blob.type !== type) throw new Error('Your browser cannot make ' + ext.toUpperCase() + ' images.');
            await waitForRoom(ctx, ctl);
            // newest first in the library, so page 1 gets the latest time and the pages read in order
            await ctx.upload([new File([blob], base + '-page-' + String(n).padStart(pad, '0') + '.' + ext, { type, lastModified: started - done * 1000 })], folder);
            done++;
          }
          PZC.toast(done ? plural(done, 'page') + ' uploading. The PDF is unchanged.' : 'Nothing was saved.', done ? 'ok' : undefined);
        } catch (e) { PZC.toast(e.message || 'Could not extract the pages.', 'err'); }
        ctl.end();
      }, 0);
    };

    PZC.modal({
      title: 'Extract pages · ' + file.name, wide: true,
      body: h('div', { class: 'pzt' }, h('div', { class: 'pzc-row' }, h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Select all', onclick: () => all(true) }), h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Select none', onclick: () => all(false) }), count),
        grid, h('div', { class: 'pzt-grid' }, field('Image type', format), field('Detail', detail)), dest.el),
      onClose: () => { if (observer) observer.disconnect(); },
      actions: [{ label: 'Cancel' }, { label: 'Save pages', primary: true, onClick: save }],
    });

    try {
      const lib = await window.PZCTransform.pdfjs();
      const bytes = await (await fetch(await ctx.url(file.id))).arrayBuffer();
      doc = await lib.getDocument({ data: bytes }).promise;
      grid.replaceChildren();
      observer = new IntersectionObserver((entries) => entries.forEach(async (en) => {      // small pictures are drawn only when scrolled to
        if (!en.isIntersecting) return;
        observer.unobserve(en.target);
        const page = await doc.getPage(+en.target.dataset.page), one = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 150 / one.width }), c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        en.target.querySelector('.pzt-thumb').replaceChildren(c);
      }), { root: grid, rootMargin: '200px' });
      for (let i = 1; i <= doc.numPages; i++) {
        const box = h('input', { type: 'checkbox' });
        box.checked = true; chosen.add(i); boxes.push(box);
        box.addEventListener('change', () => { box.checked ? chosen.add(i) : chosen.delete(i); paintCount(); });
        const el = h('label', { class: 'pzt-page', 'data-page': String(i) }, h('span', { class: 'pzt-thumb' }), h('span', null, box, ' Page ' + i));
        grid.append(el); observer.observe(el);
      }
      paintCount();
    } catch (e) { grid.replaceChildren(h('p', { class: 'pzc-hint', text: 'This PDF could not be opened. ' + (e.name === 'PasswordException' ? 'It is protected with a password.' : e.message || '') })); }
  }

  /* =========================================================== camera details (EXIF) */
  /** The EXIF block of a JPEG, cleaned for a new copy: upright, no embedded small picture, location removed when asked. null if it cannot be read safely. */
  function cleanExif(buffer, removeGps) {
    try {
      const src = new Uint8Array(buffer);
      if (src[0] !== 0xff || src[1] !== 0xd8) return null;
      let at = 2, seg = null;
      while (at + 4 < src.length && src[at] === 0xff) {
        const marker = src[at + 1], len = (src[at + 2] << 8) | src[at + 3];
        if (marker === 0xda || len < 2) break;
        if (marker === 0xe1 && String.fromCharCode(...src.subarray(at + 4, at + 10)) === 'Exif\0\0') { seg = src.slice(at, at + 2 + len); break; }
        at += 2 + len;
      }
      if (!seg) return null;
      const t = seg.subarray(10), view = new DataView(t.buffer, t.byteOffset, t.byteLength);
      const le = view.getUint16(0) === 0x4949;
      const u16 = (o) => view.getUint16(o, le), u32 = (o) => view.getUint32(o, le);
      if (u16(2) !== 42) return null;
      const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
      const wipe = (from, len) => { if (from < 0 || from + len > t.length) throw new Error('bad offset'); t.fill(0, from, from + len); };
      const ifd0 = u32(4), n = u16(ifd0);
      for (let i = 0; i < n; i++) {
        const e = ifd0 + 2 + i * 12, tag = u16(e);
        if (tag === 0x0112) view.setUint16(e + 8, 1, le);                                  // the picture is already upright
        if (tag === 0x8825 && removeGps) {
          const gps = u32(e + 8), m = u16(gps);
          for (let k = 0; k < m; k++) {
            const g = gps + 2 + k * 12, bytes = (SIZE[u16(g + 2)] || 1) * u32(g + 4);
            if (bytes > 4) wipe(u32(g + 8), bytes);
          }
          wipe(gps, 2 + m * 12 + 4);
        }
      }
      // the second directory holds a small copy of the ORIGINAL picture (no watermark): remove it
      const next = ifd0 + 2 + n * 12, ifd1 = u32(next);
      if (ifd1) {
        let off = 0, len = 0;
        for (let i = 0, m = u16(ifd1); i < m; i++) { const e = ifd1 + 2 + i * 12; if (u16(e) === 0x0201) off = u32(e + 8); if (u16(e) === 0x0202) len = u32(e + 8); }
        if (off && len) wipe(off, len);
        view.setUint32(next, 0, le);
      }
      return seg;
    } catch (_) { return null; }                                                          // unsure -> copy nothing, so no location can slip through
  }
  async function withExif(jpeg, exif) {
    if (!exif) return jpeg;
    return new Blob([jpeg.slice(0, 2), exif, jpeg.slice(2)], { type: 'image/jpeg' });
  }

  /* =========================================================== export presets */
  const DEFAULT = { maxWidth: 2048, quality: 85, pattern: '{name}-web', wmText: '', wmPosition: 'br', wmSize: 4, wmOpacity: 0.6, removeGps: true };

  async function render(blob, d) {
    const bmp = await createImageBitmap(blob);
    const k = d.maxWidth ? Math.min(1, d.maxWidth / bmp.width) : 1;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    if (d.wmText) window.PZCEditor.drawWatermark(x, c.width, c.height, { text: d.wmText, position: d.wmPosition, size: d.wmSize, opacity: d.wmOpacity });
    const out = await toBlob(c, 'image/jpeg', d.quality / 100);
    if (!out) throw new Error('This photo is too large for your browser to process.');
    const exif = cleanExif(await blob.slice(0, 262144).arrayBuffer(), d.removeGps);
    return { blob: await withExif(out, exif), width: c.width, height: c.height };
  }
  function outputName(pattern, source, index, total, preset, width, used) {
    const stem = source.replace(/\.[^.]+$/, '');
    let name = safeName((pattern || '{name}')
      .replace(/\{name\}/gi, stem).replace(/\{n\}/gi, String(index + 1).padStart(Math.max(3, String(total).length), '0'))
      .replace(/\{date\}/gi, PZC.localDateTime(new Date()).slice(0, 10)).replace(/\{preset\}/gi, preset).replace(/\{width\}/gi, String(width))) || stem;
    name = name.replace(/\.jpe?g$/i, '');
    let full = name + '.jpg';
    for (let i = 2; used.has(full.toLowerCase()); i++) full = name + '-' + i + '.jpg';
    used.add(full.toLowerCase());
    return full;
  }

  /** source = { ids: [...] } or { folderId, name } */
  async function exportCopies(source, ctx) {
    const saved = (await PZC.api('presets.php', { method: 'GET' })).presets;
    let files = [], skipped = 0, sourceFolder = null, rel = new Map();
    if (source.folderId !== undefined) {
      const list = (await PZC.api('export-list.php', { body: { folder_ids: [source.folderId] } })).files;
      sourceFolder = source.folderId;
      const root = await folderName(source.folderId, ctx), prefix = root.split(' / ').join('/');
      files = list.filter((f) => EXPORTABLE.test(f.name)).sort((a, b) => a.path.localeCompare(b.path) || a.name.localeCompare(b.name));
      files.forEach((f) => { rel.set(f.id, f.path === prefix ? '' : f.path.startsWith(prefix + '/') ? f.path.slice(prefix.length + 1) : ''); });
      skipped = list.length - files.length;
    } else {
      const all = await named(source.ids, ctx);
      files = all.filter((f) => EXPORTABLE.test(f.name));
      skipped = all.length - files.length;
    }
    if (!files.length) return PZC.toast('There are no JPG, PNG, WebP, GIF, BMP or AVIF photos here.', 'err');

    let presets = saved, current = presets[0] || null, sample = null, timer = 0, run = 0;
    const pick = h('select', { class: 'pzc-select', 'aria-label': 'Preset' });
    const name = h('input', { class: 'pzc-input', maxlength: '60', placeholder: 'Client web copies' });
    const width = h('input', { class: 'pzc-input', type: 'number', min: '100', max: '20000', placeholder: 'Keep original width' });
    const quality = h('input', { type: 'range', min: '40', max: '100' }), qv = h('b');
    const pattern = h('input', { class: 'pzc-input', maxlength: '120' });
    const wm = h('input', { class: 'pzc-input', maxlength: '80', placeholder: 'Leave empty for no watermark' });
    const pos = h('select', { class: 'pzc-select' }, [['br', 'Bottom right'], ['bl', 'Bottom left'], ['tr', 'Top right'], ['tl', 'Top left'], ['center', 'Centre'], ['tile', 'Repeated across']].map(([v, t]) => h('option', { value: v, text: t })));
    const size = h('input', { type: 'range', min: '2', max: '12' }), strength = h('input', { type: 'range', min: '15', max: '100' });
    const gps = h('input', { type: 'checkbox' });
    const preview = h('div', { class: 'pzt-preview' }, h('span', { class: 'pzc-hint', text: 'Making a preview…' })), previewNote = h('p', { class: 'pzc-hint' });
    const read = () => ({ maxWidth: width.value ? Math.min(20000, Math.max(100, Math.round(+width.value))) : 0, quality: +quality.value, pattern: pattern.value.trim() || '{name}', wmText: wm.value.trim(), wmPosition: pos.value, wmSize: +size.value, wmOpacity: strength.value / 100, removeGps: gps.checked });
    const fill = () => {
      const d = Object.assign({}, DEFAULT, current ? current.data : {});
      name.value = current ? current.name : 'Client web copies';
      width.value = d.maxWidth || ''; quality.value = d.quality; qv.textContent = d.quality + '%'; pattern.value = d.pattern;
      wm.value = d.wmText; pos.value = d.wmPosition; size.value = d.wmSize; strength.value = Math.round(d.wmOpacity * 100); gps.checked = d.removeGps;
      del.hidden = !current;
    };
    const list = () => { pick.replaceChildren(...presets.map((p) => h('option', { value: String(p.id), text: p.name })), h('option', { value: '0', text: 'New preset' })); pick.value = current ? String(current.id) : '0'; };
    const savePreset = async () => {
      if (!name.value.trim()) throw new Error('Give the preset a name.');
      const r = await PZC.api('presets.php', { body: { action: 'save', id: current ? current.id : 0, name: name.value.trim(), data: read() } });
      presets = r.presets; current = presets.find((p) => p.id === r.id) || null; list(); del.hidden = !current;
      PZC.toast('Preset saved', 'ok');
    };
    const del = h('button', {
      type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Delete preset', onclick: async () => {
        if (!current || !(await PZC.confirm('Delete the preset “' + current.name + '”? Your photos are not affected.', { title: 'Delete preset?', ok: 'Delete', danger: true }))) return;
        presets = (await PZC.api('presets.php', { body: { action: 'delete', id: current.id } })).presets; current = presets[0] || null; list(); fill(); refresh();
      }
    });

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const my = ++run, d = read();
        try {
          if (!sample) sample = await (await fetch(await ctx.url(files[0].id))).blob();
          const out = await render(sample, d);
          if (my !== run) return;
          const url = URL.createObjectURL(out.blob), img = h('img', { src: url, alt: 'Preview of the first copy' });
          img.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
          preview.replaceChildren(img);
          previewNote.textContent = outputName(d.pattern, files[0].name, 0, files.length, name.value.trim(), out.width, new Set()) + ' · ' + out.width + ' × ' + out.height + ' · ' + PZC.fmtBytes(out.blob.size);
        } catch (e) { if (my === run) { preview.replaceChildren(h('span', { class: 'pzc-hint', text: e.message })); previewNote.textContent = ''; } }
      }, 250);
    };
    pick.addEventListener('change', () => { current = presets.find((p) => String(p.id) === pick.value) || null; fill(); refresh(); });
    quality.addEventListener('input', () => { qv.textContent = quality.value + '%'; });
    [name, width, quality, pattern, wm, pos, size, strength, gps].forEach((el) => el.addEventListener('input', refresh));
    const dest = destination(ctx, undefined);

    const start = async () => {
      const folder = dest.get();
      if (folder === undefined) throw new Error('Choose where the copies should go.');
      const d = read(), presetName = name.value.trim() || 'copies';
      setTimeout(async () => {
        const ctl = progress('Making ' + plural(files.length, 'copy').replace('copys', 'copies'));
        const used = new Set(), started = Date.now(), failed = [];
        let done = 0;
        try {
          const folders = new Map([['', folder]]), dirs = [...new Set(files.map((f) => rel.get(f.id) || '').filter(Boolean))];
          if (dirs.length) {
            const map = (await PZC.api('folders.php', { body: { action: 'ensure_paths', parent_id: folder, paths: dirs } })).map;
            dirs.forEach((p) => folders.set(p, map[p] === undefined ? folder : map[p]));
            ctx.invalidateTree();
          }
          for (let i = 0; i < files.length && !ctl.stop; i += 20) {
            const items = await ctx.fetchItems(files.slice(i, i + 20).map((f) => f.id));
            const byId = new Map(items.map((x) => [x.id, x]));
            for (let k = i; k < Math.min(i + 20, files.length) && !ctl.stop; k++) {
              const f = files[k];
              try {
                const res = await fetch(byId.get(f.id).url);
                if (!res.ok) throw new Error('Could not read the original.');
                const out = await render(await res.blob(), d);
                await waitForRoom(ctx, ctl);
                await ctx.upload([new File([out.blob], outputName(d.pattern, f.name, k, files.length, presetName, out.width, used), { type: 'image/jpeg', lastModified: started - k * 1000 })], folders.get(rel.get(f.id) || ''));
                done++;
              } catch (e) { failed.push(f.name); }
              ctl.set(k + 1, files.length, (k + 1) + ' of ' + files.length);
            }
          }
          PZC.toast(done + (done === 1 ? ' copy' : ' copies') + ' uploading. Originals are unchanged.' + (failed.length ? ' ' + failed.length + ' could not be processed, for example ' + failed[0] + '.' : ''), failed.length ? 'err' : 'ok', 8000);
        } catch (e) { PZC.toast(e.message || 'Could not make the copies.', 'err'); }
        ctl.end();
      }, 0);
    };

    list();
    const summary = h('p', { class: 'pzt-summary', text: plural(files.length, 'photo') + (source.name ? ' in “' + source.name + '” and its subfolders' : '') + ' → ' + files.length + ' new JPEG ' + (files.length === 1 ? 'file' : 'files') + '.' + (skipped ? ' ' + plural(skipped, 'other file') + ' left out.' : '') });
    PZC.modal({
      title: 'Export copies', wide: true,
      body: h('div', { class: 'pzt pzt-export' },
        h('div', { class: 'pzt-form' },
          h('div', { class: 'pzc-row' }, pick, h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Save preset', onclick: () => savePreset().catch((e) => PZC.toast(e.message, 'err')) }), del),
          field('Preset name', name), field('Maximum width (px)', width), field('JPEG quality', h('span', { class: 'pzc-row' }, quality, qv)),
          field('File names', pattern), h('p', { class: 'pzc-hint', text: 'Use {name} original name, {n} number, {date}, {preset}, {width}.' }),
          field('Watermark text', wm), h('div', { class: 'pzt-grid' }, field('Position', pos), field('Size', size), field('Strength', strength)),
          h('label', { class: 'pzt-check' }, gps, h('span', { text: 'Remove location (GPS) from the copies' }))),
        h('div', { class: 'pzt-side' }, preview, previewNote, summary, dest.el, h('p', { class: 'pzc-hint', text: 'Copies are made on this device, so keep this page open. Originals are not changed.' }))),
      actions: [{ label: 'Cancel' }, { label: 'Export', primary: true, onClick: start }],
    });
    fill(); refresh();
  }

  window.PZCPhotoTools = { createPdf, extractPages, exportCopies, cleanExif, PDF_IMG, EXPORTABLE };
})();
