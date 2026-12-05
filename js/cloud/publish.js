/**
 * PhotoZone Cloud — publish a website in one step: drop a ZIP or a folder, check it, publish.
 * The ZIP is opened here in the browser (nothing is unpacked on the server). The files go into Cloud → Websites/<name>
 * through the normal upload checks, then that folder is turned into a website.
 */
(function () {
'use strict';
const PZC = window.PZC, h = PZC.h;
const MAX_FILES = 600, MAX_TOTAL = 200 * 1048576, SITE_FILE = 2 * 1048576;
const SKIP = /(^|\/)(\.[^/]*|__MACOSX|node_modules|Thumbs\.db|desktop\.ini)(\/|$)/i;
const BIG_OK = /\.(jpe?g|png|gif|webp|avif|ico|mp4|webm|mp3|pdf)$/i;

/** A path from a ZIP or folder is only kept when it cannot point outside the website folder. */
function cleanPath(p) {
  const parts = String(p || '').replace(/\\/g, '/').split('/').filter((s) => s !== '' && s !== '.');
  if (!parts.length || parts.length > 20 || parts.some((s) => s === '..' || s.length > 150 || /[\u0000-\u001f<>:"|?*]/.test(s))) return null;
  return parts.join('/');
}

async function inflate(blob, expected) {
  const reader = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > expected) { reader.cancel(); throw new Error('This ZIP is damaged or unsafe (a file is bigger than it says).'); }
    parts.push(value);
  }
  return new Blob(parts);
}

async function readZip(file) {
  if (!window.DecompressionStream) throw new Error('This browser cannot open ZIP files. Unzip it and choose the folder instead.');
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer());
  let e = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This is not a ZIP file.');
  const count = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdAt = tail.getUint32(e + 16, true);
  if (count === 0xffff || cdAt === 0xffffffff || count > 5000) throw new Error('This ZIP is too large.');
  const cd = new DataView(await file.slice(cdAt, cdAt + cdSize).arrayBuffer()), dec = new TextDecoder(), list = [];
  let p = 0, total = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > cd.byteLength || cd.getUint32(p, true) !== 0x02014b50) throw new Error('This ZIP is damaged.');
    const flags = cd.getUint16(p + 8, true), method = cd.getUint16(p + 10, true), packed = cd.getUint32(p + 20, true), size = cd.getUint32(p + 24, true);
    const nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), at = cd.getUint32(p + 42, true);
    const raw = dec.decode(new Uint8Array(cd.buffer, p + 46, nl));
    p += 46 + nl + xl + cl;
    if (raw.endsWith('/') || SKIP.test(raw)) continue;
    const path = cleanPath(raw);
    if (!path) continue;
    if (flags & 1) throw new Error('This ZIP has a password. Make one without a password.');
    if (method !== 0 && method !== 8) throw new Error('This ZIP uses a compression that is not supported.');
    total += size;
    if (list.length >= MAX_FILES || total > MAX_TOTAL) throw new Error('A website can have up to ' + MAX_FILES + ' files and ' + PZC.fmtBytes(MAX_TOTAL) + '.');
    list.push({ path, method, packed, size, at });
  }
  const out = [];
  for (const x of list) {
    const head = new DataView(await file.slice(x.at, x.at + 30).arrayBuffer());
    if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw new Error('This ZIP is damaged.');
    const start = x.at + 30 + head.getUint16(26, true) + head.getUint16(28, true), data = file.slice(start, start + x.packed);
    out.push({ path: x.path, blob: x.method === 8 ? await inflate(data, x.size) : data });
  }
  return out;
}

/** Removes a single wrapping folder (very common in ZIP files) so index.html sits at the top. */
function unwrap(list) {
  while (list.length && list.every((x) => x.path.includes('/')) && new Set(list.map((x) => x.path.split('/')[0])).size === 1) list = list.map((x) => ({ path: x.path.slice(x.path.indexOf('/') + 1), blob: x.blob }));
  return list;
}

function fromFiles(files) {
  const list = [];
  for (const f of files) {
    const rel = f._relPath || f.webkitRelativePath || f.name;
    if (SKIP.test(rel)) continue;
    const path = cleanPath(rel);
    if (path) list.push({ path, blob: f });
  }
  return list;
}

/* replace = { id, name } uploads a new version of an existing website into a fresh folder; the address stays the same. */
function open(done, replace) {
  let items = [], skipped = [], busy = false;
  const name = h('input', { class: 'pzc-input', maxlength: '60', placeholder: 'my-website' });
  if (replace) { name.value = replace.name; name.readOnly = true; }
  const info = h('div', { class: 'pzc-pub-info' });
  const pick = (attrs, handler) => { const i = h('input', Object.assign({ type: 'file', hidden: true }, attrs)); i.addEventListener('change', () => { const f = [...i.files]; i.remove(); if (f.length) handler(f); }); document.body.append(i); i.click(); };

  async function take(files) {
    try {
      PZC.fill(info, h('p', { class: 'pzc-hint', text: 'Reading your files…' }));
      const zip = files.length === 1 && /\.zip$/i.test(files[0].name);
      let list = zip ? await readZip(files[0]) : fromFiles(files);
      list = unwrap(list);
      if (!name.value) name.value = (zip ? files[0].name.replace(/\.zip$/i, '') : String(files[0]._relPath || files[0].webkitRelativePath || '').split('/')[0] || 'my-website').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'my-website';
      skipped = list.filter((x) => !PZC.categoryOf(x.path) || !x.blob.size);
      items = list.filter((x) => PZC.categoryOf(x.path) && x.blob.size);
      if (items.length > MAX_FILES || items.reduce((n, x) => n + x.blob.size, 0) > MAX_TOTAL) { items = []; throw new Error('A website can have up to ' + MAX_FILES + ' files and ' + PZC.fmtBytes(MAX_TOTAL) + '.'); }
      // One page that is not called index.html is clearly the home page.
      const pages = items.filter((x) => /^[^/]+\.html?$/i.test(x.path));
      if (!items.some((x) => x.path.toLowerCase() === 'index.html') && pages.length === 1) pages[0].path = 'index.html';
      paint();
    } catch (e) { items = []; PZC.fill(info, h('p', { class: 'pzc-hint pzc-warntext', text: '* ' + e.message })); }
  }
  function paint() {
    if (!items.length) return PZC.fill(info, h('p', { class: 'pzc-hint pzc-warntext', text: '* No website files were found.' }));
    const hasIndex = items.some((x) => x.path.toLowerCase() === 'index.html'), big = items.filter((x) => x.blob.size > SITE_FILE && !BIG_OK.test(x.path));
    PZC.fill(info, h('p', { class: 'pzc-hint', text: items.length + ' files · ' + PZC.fmtBytes(items.reduce((n, x) => n + x.blob.size, 0)) }),
      h('p', { class: 'pzc-hint' + (hasIndex ? '' : ' pzc-warntext'), text: hasIndex ? 'Home page: index.html' : '* There is no index.html at the top. Add one, or the home address will show “Not found”.' }),
      big.length ? h('p', { class: 'pzc-hint pzc-warntext', text: '* Over 2 MB, will not load: ' + big.slice(0, 3).map((x) => x.path).join(', ') + (big.length > 3 ? '…' : '') }) : null,
      skipped.length ? h('p', { class: 'pzc-hint pzc-warntext', text: '* Left out (empty or type not allowed): ' + skipped.slice(0, 4).map((x) => x.path).join(', ') + (skipped.length > 4 ? ' and ' + (skipped.length - 4) + ' more' : '') }) : null);
  }

  const drop = h('div', { class: 'pzc-pub-drop' }, h('p', { text: 'Drop a ZIP or a folder here' }),
    h('div', { class: 'pzc-row' },
      h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Choose ZIP', onclick: () => pick({ accept: '.zip' }, take) }),
      h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Choose folder', onclick: () => pick({ webkitdirectory: true, multiple: true }, take) }),
      h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Choose files', onclick: () => pick({ multiple: true }, take) })));
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.add('on'); }));
  drop.addEventListener('dragleave', () => drop.classList.remove('on'));
  drop.addEventListener('drop', async (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('on'); const files = await window.PZCUploader.collectFromDataTransfer(e.dataTransfer); if (files.length) take(files); });

  async function publish(modal) {
    if (busy) return false;
    const site = name.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    if (!site) throw new Error('Give the website a name.');
    if (!items.length) throw new Error('Choose your website files first.');
    busy = true;
    const say = (t) => PZC.fill(info, h('p', { class: 'pzc-hint', text: t }));
    try {
      const stamp = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
      const base = 'Websites/' + site + (replace ? '-' + stamp : ''), dirOf = (p) => (p.includes('/') ? base + '/' + p.slice(0, p.lastIndexOf('/')) : base);
      const paths = [...new Set([base, ...items.map((x) => dirOf(x.path))])];
      say('Making folders…');
      const map = (await PZC.api('folders.php', { body: { action: 'ensure_paths', paths } })).map;
      if (!map || !map[base]) throw new Error('The website folder could not be made.');
      const U = window.PZCUploader, byDir = new Map();
      items.forEach((x) => { const d = dirOf(x.path); if (!byDir.has(d)) byDir.set(d, []); byDir.get(d).push(new File([x.blob], x.path.slice(x.path.lastIndexOf('/') + 1), { lastModified: Date.now() })); });
      const mine = [];
      for (const [dir, files] of byDir) {
        if (!map[dir]) throw new Error('A folder could not be made: ' + dir);
        const start = U.items.length; await U.enqueue(files, map[dir]); mine.push(...U.items.slice(start));
      }
      while (mine.some((i) => !['done', 'error', 'canceled'].includes(i.status))) { say('Uploading ' + mine.filter((i) => i.status === 'done').length + ' of ' + mine.length + '…'); await new Promise((r) => setTimeout(r, 600)); }
      const failed = mine.filter((i) => i.status !== 'done');
      if (failed.length) throw new Error(failed.length + ' file(s) did not upload (' + failed[0].name + ': ' + (failed[0].error || 'stopped') + '). Press Publish to try again.');
      modal.close(true);
      if (replace) {
        await PZC.api('hosting.php', { body: { action: 'site_replace', id: replace.id, folder_id: map[base] } });
        PZC.toast('New version published. It can take a few minutes to appear.', 'ok'); if (done) done();
      } else await window.PZCSites.publish(map[base], site, done);                 // address name, questions the first time, result
      return false;
    } catch (e) { paint(); throw e; } finally { busy = false; }
  }

  PZC.modal({
    title: replace ? 'Upload a new version' : 'Publish a website',
    body: h('div', null, h('label', { class: 'pzc-label', text: 'Website name' }), name, drop, info,
      h('p', { class: 'pzc-hint', text: replace ? 'Upload the whole website again (ZIP or folder). It goes into a new Cloud folder under “Websites”, and the old version stays in the history. You can delete the old Cloud folder later.' : 'HTML, CSS, JavaScript, pictures and fonts. PHP and other server code are not run. Publishing the same name again updates the website.' })),
    actions: [{ label: 'Cancel' }, { label: 'Publish', primary: true, onClick: publish }],
  });
}

function copyButton(text) { return h('button', { type: 'button', class: 'pzc-btn pzc-btn-sm', text: 'Copy', onclick: async () => { await PZC.copyText(text); PZC.toast('Copied', 'ok'); } }); }

window.PZCPublish = { open, copyButton, cleanPath, readZip, unwrap };
})();
