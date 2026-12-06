/* PhotoZone Cloud — duplicate checking and compare viewer. Everything runs in the browser.
   The server only suggests look-alike candidates. Here each original is opened and compared:
   1) identical bytes (SHA-256), 2) pixel comparison area by area, so changed text, faces or small objects are caught
   even when the rest of the picture is the same. Only "identical" and "same picture" copies are ever pre-selected. */
(function () {
  'use strict';
  const PZC = window.PZC; if (!PZC) return;
  const h = PZC.h;
  const SIDE = 768, TILE = 16, PIXEL = 42, TILE_SHARE = 0.07, MAX_FETCH = 40 * 1048576;
  const cache = new Map();                                   // id -> signature (memory only, nothing is kept on the computer)

  /* ---------- signatures ---------- */
  function toGray(data, w, hh) {
    const g = new Float32Array(w * hh); let sum = 0, sq = 0;
    for (let i = 0, p = 0; i < g.length; i++, p += 4) { const v = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114; g[i] = v; sum += v; sq += v * v; }
    const mean = sum / g.length, sd = Math.sqrt(Math.max(1, sq / g.length - mean * mean));
    return { g, mean, sd };
  }
  function blur(g, w, hh) {                                   // 3x3, hides compression noise and resize shimmer
    const t = new Float32Array(g.length), o = new Float32Array(g.length);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (g[x ? i - 1 : i] + g[i] + g[x < w - 1 ? i + 1 : i]) / 3; }
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (t[y ? i - w : i] + t[i] + t[y < hh - 1 ? i + w : i]) / 3; }
    return o;
  }
  function draw(src, w, hh) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, hh);
    return { c, data: x.getImageData(0, 0, w, hh).data };
  }
  async function signature(file, url, full) {
    const res = await fetch(url); if (!res.ok) throw new Error('fetch');
    const blob = await res.blob();
    let sha = '';
    if (full && window.crypto && crypto.subtle) sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const bmp = await createImageBitmap(blob);
    const sc = Math.min(1, SIDE / Math.max(bmp.width, bmp.height));
    const base = draw(bmp, Math.max(TILE, Math.round(bmp.width * sc)), Math.max(TILE, Math.round(bmp.height * sc))).c;
    const sig = { sha, full, w: bmp.width, h: bmp.height, base, url };
    if (bmp.close) bmp.close();
    return sig;
  }

  /* ---------- comparing two signatures ---------- */
  function compare(A, B) {
    if (A.sha && A.sha === B.sha) return { tier: 'identical', areas: [] };
    const ra = A.w / A.h, rb = B.w / B.h;
    if (Math.abs(ra - rb) / Math.max(ra, rb) > 0.02) return { tier: 'different', areas: [] };
    const w = Math.min(A.base.width, B.base.width), hh = Math.min(A.base.height, B.base.height);
    const da = draw(A.base, w, hh).data, db = draw(B.base, w, hh).data;
    const a = toGray(da, w, hh), b = toGray(db, w, hh);
    const gain = Math.min(1.25, Math.max(0.8, a.sd / b.sd));                     // forgive a slightly different export brightness
    const bn = new Float32Array(b.g.length); for (let i = 0; i < bn.length; i++) bn[i] = (b.g[i] - b.mean) * gain + a.mean;
    const x = blur(a.g, w, hh), y = blur(bn, w, hh);
    const areas = []; let tiles = 0, colour = 0;
    for (let ty = 0; ty < hh; ty += TILE) for (let tx = 0; tx < w; tx += TILE) {
      let hit = 0, n = 0, cr = 0, cg = 0, cb = 0;
      for (let py = ty; py < Math.min(ty + TILE, hh); py++) for (let px = tx; px < Math.min(tx + TILE, w); px++) {
        const i = py * w + px, p = i * 4; n++;
        if (Math.abs(x[i] - y[i]) > PIXEL) hit++;
        cr += da[p] - db[p]; cg += da[p + 1] - db[p + 1]; cb += da[p + 2] - db[p + 2];
      }
      tiles++;
      const shift = Math.max(Math.abs(cr), Math.abs(cg), Math.abs(cb)) / n;
      if (shift > 14) colour++;
      if (hit / n > TILE_SHARE || shift > 34) areas.push([tx / w, ty / hh, Math.min(TILE, w - tx) / w, Math.min(TILE, hh - ty) / hh]);
    }
    const share = areas.length / tiles;
    if (!areas.length) return { tier: colour / tiles > 0.35 ? 'edited' : 'same', areas, note: colour / tiles > 0.35 ? 'Colours differ' : '' };
    return { tier: share <= 0.3 ? 'edited' : 'different', areas };
  }
  const LABEL = { identical: 'Identical file', same: 'Same picture', edited: 'Something differs', different: 'Different shot' };

  /* ---------- reading the originals ---------- */
  async function load(files, onStep) {
    const need = files.filter((f) => !cache.has(f.id));
    const canFull = (f) => f.type === 'image' && /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(f.name) && f.size_bytes <= MAX_FETCH;
    const full = need.filter(canFull), urls = new Map();
    for (let i = 0; i < full.length; i += 100) {
      try { const r = await PZC.api('download.php', { body: { file_ids: full.slice(i, i + 100).map((f) => f.id), mode: 'view' } }); r.items.forEach((it) => urls.set(Number(it.id), it.url)); } catch (_) { }
    }
    let next = 0, done = 0;
    const worker = async () => {
      while (next < need.length) {
        const f = need[next++], u = urls.get(f.id);
        try { cache.set(f.id, await signature(f, u || f.preview_url, !!u)); }
        catch (_) { try { if (f.preview_url) cache.set(f.id, await signature(f, f.preview_url, false)); } catch (__) { } }
        onStep(++done, need.length);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  /* split one candidate group into versions: only files with the same picture belong together */
  function versions(files) {
    const sorted = [...files].sort((a, b) => ((b.width * b.height) || 0) - ((a.width * a.height) || 0) || b.size_bytes - a.size_bytes || String(a.sort_at).localeCompare(String(b.sort_at)));
    const out = [];
    for (const f of sorted) {
      const s = cache.get(f.id); let placed = false;
      if (s) for (const v of out) {
        const k = cache.get(v[0].file.id); if (!k) continue;
        const r = compare(k, s);
        if ((r.tier === 'identical' || r.tier === 'same') && k.full === s.full) { v.push({ file: f, result: r }); placed = true; break; }
      }
      if (!placed) out.push([{ file: f, result: out.length && s && cache.get(out[0][0].file.id) ? compare(cache.get(out[0][0].file.id), s) : null }]);
    }
    return out;
  }

  /* ---------- compare viewer ---------- */
  function viewer(files, startA, startB, marks) {
    let ia = startA, ib = startB, mode = 'side', zoom = 1, ox = 0, oy = 0, timer = null, blinkOn = false;
    const stage = h('div', { class: 'pzd-stage' }), info = h('div', { class: 'pzd-info' }), strip = h('div', { class: 'pzd-strip' }), verdict = h('p', { class: 'pzd-verdict', 'aria-live': 'polite' });
    const modes = [['side', 'Side by side'], ['slide', 'Slider'], ['blink', 'Blink'], ['diff', 'Differences']];
    const seg = h('div', { class: 'pzd-seg' }, modes.map(([k, t]) => h('button', { type: 'button', 'data-m': k, text: t, onclick: () => { mode = k; paint(); } })));
    const close = () => { clearInterval(timer); document.removeEventListener('keydown', key, true); box.remove(); };
    const box = h('div', { class: 'pzd-viewer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Compare photos' },
      h('div', { class: 'pzd-bar' }, seg, h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Reset zoom', onclick: () => { zoom = 1; ox = oy = 0; apply(); } }), h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm pzc-btn-primary', text: 'Done', onclick: close })),
      verdict, stage, strip, info);
    const srcOf = (f) => (cache.get(f.id) || {}).url || f.preview_url;
    const apply = () => stage.querySelectorAll('.pzd-move').forEach((m) => { m.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + zoom + ')'; });
    const pic = (f, extra) => h('div', { class: 'pzd-move' }, h('img', { src: srcOf(f), alt: f.name, draggable: 'false' }), extra || null);
    const pane = (f, tag, extra) => h('div', { class: 'pzd-pane' }, pic(f, extra), h('span', { class: 'pzd-tag', text: tag + ' · ' + f.name }));
    function highlight(areas, f) {
      const s = cache.get(f.id), c = h('canvas', { class: 'pzd-marks', width: s.base.width, height: s.base.height }), x = c.getContext('2d');
      x.fillStyle = 'rgba(226,35,60,.38)';
      areas.forEach(([px, py, w, hh]) => x.fillRect(px * c.width, py * c.height, w * c.width + 0.5, hh * c.height + 0.5));
      return c;
    }
    function fit() {                                          // keeps the highlight canvas exactly over the picture
      stage.querySelectorAll('.pzd-marks').forEach((c) => {
        const img = c.previousElementSibling, set = () => {
          const k = Math.min(img.clientWidth / c.width, img.clientHeight / c.height), w = c.width * k, hh = c.height * k;
          c.style.width = w + 'px'; c.style.height = hh + 'px'; c.style.left = img.offsetLeft + (img.clientWidth - w) / 2 + 'px'; c.style.top = img.offsetTop + (img.clientHeight - hh) / 2 + 'px';
        };
        if (img.complete && img.clientWidth) set(); else img.addEventListener('load', set, { once: true });
      });
    }
    function paint() {
      clearInterval(timer);
      const a = files[ia], b = files[ib], sa = cache.get(a.id), sb = cache.get(b.id);
      const r = sa && sb ? compare(sa, sb) : null;
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === mode));
      verdict.textContent = !r ? 'These two could not be compared.' : LABEL[r.tier] + (r.note ? ' · ' + r.note : '') + (r.areas.length ? ' · ' + r.areas.length + ' changed ' + (r.areas.length === 1 ? 'area' : 'areas') + (r.tier === 'edited' ? ', see Differences' : '') : '') + (sa.full && sb.full ? '' : ' · checked from previews only');
      stage.dataset.mode = mode;
      if (mode === 'side') stage.replaceChildren(pane(a, 'A'), pane(b, 'B'));
      else if (mode === 'diff') stage.replaceChildren(pane(a, 'A', r && r.areas.length ? highlight(r.areas, a) : null), pane(b, 'B', r && r.areas.length ? highlight(r.areas, b) : null));
      else if (mode === 'blink') {
        const one = pane(a, 'A'); stage.replaceChildren(one);
        const img = one.querySelector('img'), tag = one.querySelector('.pzd-tag');
        timer = setInterval(() => { blinkOn = !blinkOn; const f = blinkOn ? b : a; img.src = srcOf(f); tag.textContent = (blinkOn ? 'B' : 'A') + ' · ' + f.name; }, 700);
      } else {
        const top = h('div', { class: 'pzd-over' }, pic(b)), line = h('i', { class: 'pzd-line' }), range = h('input', { type: 'range', class: 'pzd-range', min: 0, max: 100, value: 50, 'aria-label': 'Slide between A and B' });
        const set = () => { top.style.clipPath = 'inset(0 0 0 ' + range.value + '%)'; line.style.left = range.value + '%'; };
        range.addEventListener('input', set); set();
        stage.replaceChildren(h('div', { class: 'pzd-pane' }, pic(a), top, line, h('span', { class: 'pzd-tag', text: 'A left · B right' }), range));
      }
      apply(); if (mode === 'diff') requestAnimationFrame(fit);
      const row = (k, va, vb) => h('tr', { class: va !== vb ? 'diff' : '' }, h('th', { text: k }), h('td', { text: va }), h('td', { text: vb }));
      const dim = (f) => (f.width ? f.width + ' × ' + f.height : '—');
      const pick = (f, tag) => { const cb = h('input', { type: 'checkbox' }); cb.checked = !!marks.get(f.id); cb.addEventListener('change', () => marks.set(f.id, cb.checked)); return h('label', { class: 'pzd-pick' }, cb, 'Remove ' + tag); };
      info.replaceChildren(h('table', null, h('tr', null, h('th'), h('th', null, pick(a, 'A')), h('th', null, pick(b, 'B'))),
        row('Size', PZC.fmtBytes(a.size_bytes), PZC.fmtBytes(b.size_bytes)), row('Dimensions', dim(a), dim(b)), row('Taken', PZC.fmtDateTime(a.sort_at), PZC.fmtDateTime(b.sort_at)), row('Added', PZC.fmtTs(a.created_ts), PZC.fmtTs(b.created_ts))));
      strip.hidden = files.length < 3;
      strip.replaceChildren(h('small', { text: 'Choose B:' }), ...files.map((f, i) => h('button', { type: 'button', class: i === ib ? 'on' : (i === ia ? 'a' : ''), title: f.name, onclick: () => { if (i === ia) ia = ib; ib = i; paint(); } }, h('img', { src: f.preview_url || srcOf(f), alt: f.name }))));
    }
    /* wheel, drag and pinch move both pictures together */
    const points = new Map(); let pinch = 0;
    const clampZoom = (z) => Math.min(8, Math.max(1, z));
    stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clampZoom(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); if (zoom === 1) ox = oy = 0; apply(); }, { passive: false });
    stage.addEventListener('pointerdown', (e) => { if (e.target.classList.contains('pzd-range')) return; points.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', (e) => {
      const p = points.get(e.pointerId); if (!p) return;
      if (points.size === 2) { points.set(e.pointerId, [e.clientX, e.clientY]); const [q, s] = [...points.values()], d = Math.hypot(q[0] - s[0], q[1] - s[1]); if (pinch) zoom = clampZoom(zoom * (d / pinch)); pinch = d; if (zoom === 1) ox = oy = 0; }
      else if (zoom > 1) { ox += e.clientX - p[0]; oy += e.clientY - p[1]; points.set(e.pointerId, [e.clientX, e.clientY]); }
      apply();
    });
    ['pointerup', 'pointercancel'].forEach((ev) => stage.addEventListener(ev, (e) => { points.delete(e.pointerId); pinch = 0; }));
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const n = files.length; do { ib = (ib + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; } while (n > 1 && ib === ia); paint(); } }
    document.addEventListener('keydown', key, true);
    (document.getElementById('pzcOverlays') || document.body).append(box);
    paint();
    const wait = setInterval(() => { if (!box.isConnected) { clearInterval(wait); clearInterval(timer); document.removeEventListener('keydown', key, true); } }, 1000);
    const done = box.querySelector('.pzc-btn-primary'); done.focus();
    return { box, onClose: (fn) => { const mo = new MutationObserver(() => { if (!box.isConnected) { mo.disconnect(); fn(); } }); mo.observe(box.parentNode, { childList: true }); } };
  }

  /* ---------- the Duplicates page ---------- */
  async function show(root, head, groups, ctx) {
    const fill = h('div', { class: 'pzc-bar-fill' }), txt = h('p', { class: 'pzc-hint', text: 'Opening your photos…' });
    PZC.fill(root, head, h('div', { class: 'pzc-empty' }, h('h2', { text: 'Checking look-alikes closely' }), h('div', { class: 'pzc-bar', style: 'max-width:360px;margin:14px auto' }, fill), txt,
      h('p', { class: 'pzc-hint', text: 'This runs on your device. Text, faces and small objects are compared area by area.' })));
    const all = groups.flatMap((g) => g.files);
    await load(all, (n, of) => { if (!ctx.alive()) throw Object.assign(new Error('left'), { aborted: true }); fill.style.width = (n / of) * 100 + '%'; txt.textContent = 'Checked ' + n + ' of ' + of + ' photos'; });
    if (!ctx.alive()) return;
    const list = h('div', { class: 'pzd-list' }), summary = h('p', { class: 'pzd-summary' });
    let copies = 0, bytes = 0;
    /* where each copy is used: filled in after the cards are drawn */
    let usage = null;
    const redraws = [];
    const linked = (id) => ((usage && usage[id] && usage[id].uses) || []).filter((u) => u.live);
    const usageBox = (f) => {
      if (!usage) return h('div', { class: 'pzd-uses' }, h('span', { class: 'pzd-use quiet', text: 'Checking where it is used…' }));
      const u = usage[f.id] || { uses: [] };
      const rows = u.uses.map((x) => (x.url ? h('a', { class: 'pzd-use' + (x.live ? ' live' : ''), href: x.url, target: '_blank', rel: 'noopener', title: 'Open to check', text: x.label }) : h('span', { class: 'pzd-use' + (x.live ? ' live' : ''), text: x.label })));
      if (rows.length > 4) {                                   // long lists stay folded
        const rest = rows.splice(3);
        const more = h('button', { type: 'button', class: 'pzd-more', text: '+ ' + rest.length + ' more', onclick: () => more.replaceWith(...rest) });
        rows.push(more);
      }
      if (!u.uses.some((x) => x.type !== 'import' && x.type !== 'favorite')) rows.push(h('span', { class: 'pzd-use quiet', text: 'Not shared or in a gallery' }));
      return h('div', { class: 'pzd-uses' }, h('span', { class: 'pzd-use quiet', text: 'Folder: ' + (u.folder || 'top level') }), rows);
    };
    /* before a shared file goes to the trash: show the links so they can be opened and checked */
    const checkLinks = (picked) => new Promise((res) => {
      const hit = picked.filter((f) => linked(f.id).length);
      if (!hit.length) return res('none');
      let answer = false;
      const body = h('div', { class: 'pzd-warn' }, h('p', { text: 'These files can be seen by other people right now. Open a link to check it first. Moving a file to the trash removes it from that link.' }),
        hit.map((f) => h('div', { class: 'pzd-warn-file' }, h('b', { text: f.name }), linked(f.id).map((u) => h('div', { class: 'pzc-row' }, h('span', { text: u.label }),
          u.url ? h('a', { class: 'pzc-btn pzc-btn-sm', href: u.url, target: '_blank', rel: 'noopener', text: 'Open' }) : null,
          u.id ? h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Settings', onclick: () => { m.close(); ctx.openAccess(u.type, u.id); } }) : null)))));
      const m = PZC.modal({
        title: 'Part of a shared link', body, onClose: () => { if (!answer) res(false); },
        actions: [{ label: 'Keep for now' }, { label: 'Move to trash anyway', danger: true, onClick: () => { answer = true; res(true); } }]
      });
    });
    groups.forEach((grp) => {
      const vs = versions(grp.files), files = vs.flatMap((v) => v.map((e) => e.file)), marks = new Map();
      vs.forEach((v) => v.forEach((e, i) => { const mark = i > 0 && (cache.get(e.file.id) || {}).full === true; marks.set(e.file.id, mark); if (mark) { copies++; bytes += e.file.size_bytes; } }));
      const card = h('section', { class: 'pzc-dupcard' }), grid = h('div', { class: 'pzd-versions' });
      const count = h('span', { class: 'pzc-hint' }), go = h('button', { type: 'button', class: 'pzc-btn pzc-btn-danger pzc-btn-sm' });
      const sync = () => { const n = files.filter((f) => marks.get(f.id)).length; go.textContent = n ? 'Move ' + n + ' to trash' : 'Nothing selected'; go.disabled = !n; count.textContent = files.length + ' look-alikes · ' + vs.length + (vs.length === 1 ? ' version' : ' different versions'); };
      const openAt = (f) => { const i = files.indexOf(f), view = viewer(files, 0, i === 0 ? 1 : i, marks); view.onClose(() => { render(); sync(); }); };
      function render() {
        grid.replaceChildren(...vs.map((v, n) => h('div', { class: 'pzd-version' },
          h('h4', { text: (vs.length > 1 ? 'Version ' + (n + 1) : 'Same picture') + (v.length > 1 ? ' · ' + v.length + ' copies' : (n ? ' · not a copy' : '')) }),
          h('div', { class: 'pzd-row' }, v.map((e, i) => {
            const f = e.file, s = cache.get(f.id), cb = h('input', { type: 'checkbox' });
            cb.checked = !!marks.get(f.id); cb.addEventListener('change', () => { marks.set(f.id, cb.checked); fig.classList.toggle('marked', cb.checked); sync(); });
            const tag = !s ? 'Not checked' : (i > 0 ? LABEL[e.result.tier] : (n > 0 && e.result ? LABEL[e.result.tier] : 'Best copy'));
            const fig = h('figure', { class: 'pzd-item' + (marks.get(f.id) ? ' marked' : '') },
              h('button', { type: 'button', class: 'pzd-thumb', 'aria-label': 'Compare ' + f.name, onclick: () => openAt(f) }, f.preview_url ? h('img', { src: f.preview_url, alt: '', loading: 'lazy' }) : h('span', { text: 'No preview' })),
              h('figcaption', null, h('em', { class: s && i > 0 ? e.result.tier : '', text: tag + (s && !s.full ? ' (preview only)' : '') }), h('b', { text: f.name }),
                h('small', { text: PZC.fmtBytes(f.size_bytes) + (f.width ? ' · ' + f.width + '×' + f.height : '') }), usageBox(f), h('label', { class: 'pzd-pick' }, cb, 'Remove')));
            return fig;
          })))));
      }
      go.addEventListener('click', async () => {
        const ids = files.filter((f) => marks.get(f.id)).map((f) => f.id);
        if (ids.length >= files.length) return PZC.toast('Keep at least one photo.', 'err');
        go.disabled = true;
        try {
          const said = await checkLinks(files.filter((f) => marks.get(f.id)));
          if (said && await ctx.trash(ids, said === true)) { card.remove(); PZC.toast(ids.length + (ids.length === 1 ? ' file' : ' files') + ' moved to trash', 'ok'); }
        }
        catch (e) { PZC.toast(e.message || 'Something went wrong.', 'err'); }
        finally { go.disabled = false; }
      });
      redraws.push(render);
      render(); sync();
      card.append(h('div', { class: 'pzd-head' }, count, h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Compare', onclick: () => openAt(vs.length > 1 ? vs[1][0].file : files[1]) }), go), grid);
      list.append(card);
    });
    summary.textContent = copies ? copies + (copies === 1 ? ' true copy' : ' true copies') + ' found · removing them frees about ' + PZC.fmtBytes(bytes) : 'No true copies. The groups below only look alike, so nothing is selected.';
    PZC.fill(root, head, summary, list);
    if (ctx.usage) {
      try { usage = await ctx.usage(all.map((f) => f.id)); } catch (e) { usage = {}; PZC.toast('Could not check where the copies are used.', 'err'); }
      if (ctx.alive()) redraws.forEach((r) => r());
    }
  }

  window.PZCDedupe = { show, compare, signature };
})();
