/*! PhotoZone certificate reader. All pixels and QR payloads stay on the device. */
(function (root) {
  'use strict';
  function certificateId(text) {
    try {
      const u = new URL(text.trim());
      if (u.protocol !== 'https:' || u.port || u.username || u.password ||
        !/(^|\.)(photozonegraphy|photozongraphy)\.com$/i.test(u.hostname)) return null;
      const path = u.pathname.match(/^\/certificates\/verify\/([A-Za-z0-9_-]{1,64})\/?$/i);
      if (path) return path[1];
      const code = u.searchParams.get('cert');
      if (/^\/certificates\/verify(?:\.php)?\/?$/i.test(u.pathname) && code && /^[A-Za-z0-9_-]{1,64}$/.test(code)) return code;
    } catch { }
    return null;
  }
  // Use a fresh crop from the original at every scale. A white margin also restores the
  // quiet zone on QR codes close to an edge. Avoid multi-megapixel jsQR allocations.
  async function read(file, progress, active) {
    const image = await createImageBitmap(file);
    try {
      const w = image.width, h = image.height, short = Math.min(w, h);
      const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
      let native;
      try { if (root.BarcodeDetector) native = new BarcodeDetector({ formats: ['qr_code'] }); } catch { }
      let unsupported = false, step = 0;
      const tiles = [[0, 0, w, h, 1280], [0, 0, w, h, 780]];
      for (const fraction of [.52, .30]) {
        const size = Math.max(1, Math.round(short * fraction));
        const centers = fraction > .4 ? [[.5, .84], [.84, .84], [.16, .84], [.5, .5], [.16, .16], [.84, .16], [.5, .16], [.16, .5], [.84, .5]] :
          [[.5, .87], [.87, .87], [.13, .87], [.5, .5], [.13, .13], [.87, .13], [.5, .13]];
        for (const [x, y] of centers) tiles.push([Math.max(0, Math.min(w - size, Math.round(x * w - size / 2))),
        Math.max(0, Math.min(h - size, Math.round(y * h - size / 2))), size, size, fraction > .4 ? 820 : 560]);
      }
      for (const [x, y, sw, sh, limit] of tiles) {
        if (!active()) return;
        if (step++ === 2) progress('Looking for a smaller QR code in the original image…');
        await new Promise(resolve => setTimeout(resolve, 0));
        const scale = Math.min(3, limit / Math.max(sw, sh));
        const dw = Math.max(1, Math.round(sw * scale)), dh = Math.max(1, Math.round(sh * scale));
        c.width = dw + 64; c.height = dh + 64;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.imageSmoothingEnabled = scale < 1; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, x, y, sw, sh, 32, 32, dw, dh);
        if (native) {
          try {
            for (const code of await native.detect(c)) {
              const id = certificateId(code.rawValue); if (id) return id;
              unsupported = true;
            }
          } catch { native = null; }
        }
        const p = ctx.getImageData(0, 0, c.width, c.height);
        for (let pass = 0; pass < 2; pass++) {
          if (pass) {
            // A second, high-contrast pass for faded or coloured certificate backgrounds.
            for (let i = 0; i < p.data.length; i += 4) {
              const v = (p.data[i] + 2 * p.data[i + 1] + p.data[i + 2]) > 710 ? 255 : 0;
              p.data[i] = p.data[i + 1] = p.data[i + 2] = v;
            }
          }
          const code = root.jsQR(p.data, c.width, c.height, { inversionAttempts: pass ? 'dontInvert' : 'attemptBoth' });
          if (code) {
            const id = certificateId(code.data); if (id) return id;
            unsupported = true; break;
          }
        }
      }
      if (unsupported) throw Error('This QR code does not point to a supported PhotoZone certificate. No link was opened.');
      throw Error('I couldn’t read the QR code. Attach a clearer crop with a white border, or enter the printed ID below.');
    } finally { image.close(); }
  }
  const api = { certificateId, read };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PZCertificate = api;
})(globalThis);
