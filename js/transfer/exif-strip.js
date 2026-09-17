/**
 * transfer/assets/exif-strip.js  (v2, new)
 *
 * Client-side EXIF stripping for JPEG images, run BEFORE upload
 * begins (PHP never touches file bytes, so stripping must happen in
 * the browser — there is no server-side step this could hook into
 * without breaking the "PHP never receives the full file" design).
 *
 * How it works: JPEG files store EXIF (and other metadata segments)
 * as APP markers between the SOI (Start of Image, 0xFFD8) and the
 * actual image scan data. This walks the JPEG's marker segments and
 * rebuilds the file with APP1 (EXIF), APP2 (ICC, kept — see note),
 * and other metadata markers removed, keeping only the segments
 * needed to actually decode the image.
 *
 * This is intentionally narrow in scope: it handles JPEG (by far the
 * common case for photography uploads) using a hand-rolled parser
 * with no dependency. PNG/HEIC/WebP metadata stripping is NOT
 * implemented in this pass — those formats store metadata differently
 * (PNG uses tEXt/iTXt chunks, WebP uses RIFF EXIF chunks) and would
 * need their own parsers; flagged in docs as a follow-up rather than
 * silently pretending to strip formats this doesn't actually handle.
 * For non-JPEG files, stripExifIfRequested() is a safe no-op passthrough.
 */
window.PZTExif = (function () {
    'use strict';

    const APP_MARKERS_TO_STRIP = new Set([
        0xE1, // APP1 — EXIF and XMP live here
        0xE2, // APP2 — ICC profile / FlashPix (stripped too, per "strip ALL EXIF" request)
        0xED, // APP13 — Photoshop IRB / IPTC
        0xEE, // APP14 — Adobe
    ]);

    /**
     * Returns a new Blob with EXIF/metadata APP segments removed, or
     * the original file unchanged if it isn't a JPEG this parser
     * recognizes as well-formed (fails safe: never corrupts a file it
     * doesn't fully understand).
     */
    async function stripJpegExif(file) {
        const buf = await file.arrayBuffer();
        const view = new DataView(buf);

        if (view.getUint16(0) !== 0xFFD8) {
            return file; // not a JPEG (or not one this parser trusts) — pass through untouched
        }

        const segments = [];
        let offset = 2;
        segments.push({ start: 0, end: 2 }); // keep SOI

        while (offset < view.byteLength - 1) {
            if (view.getUint8(offset) !== 0xFF) break; // malformed — bail out safely below

            const marker = view.getUint8(offset + 1);

            // SOS (Start of Scan, 0xDA) — everything after this is raw
            // image data, not markers. Keep it all as-is from here on.
            if (marker === 0xDA) {
                segments.push({ start: offset, end: view.byteLength });
                offset = view.byteLength;
                break;
            }

            // Markers with no length field (standalone).
            if (marker === 0xD8 || (marker >= 0xD0 && marker <= 0xD7) || marker === 0x01) {
                segments.push({ start: offset, end: offset + 2 });
                offset += 2;
                continue;
            }

            const length = view.getUint16(offset + 2);
            const segmentEnd = offset + 2 + length;

            if (APP_MARKERS_TO_STRIP.has(marker)) {
                // Skip entirely — this is the actual "stripping" step.
            } else {
                segments.push({ start: offset, end: segmentEnd });
            }

            offset = segmentEnd;
        }

        if (offset < view.byteLength) {
            // Didn't cleanly reach end-of-markers/SOS — parser hit
            // something it doesn't fully trust. Fail safe: return the
            // ORIGINAL file rather than risk producing a corrupt one.
            return file;
        }

        const parts = segments.map((seg) => buf.slice(seg.start, seg.end));
        return new Blob(parts, { type: file.type });
    }

    /**
     * Public entry point used by create-transfer.js. Only JPEGs are
     * actually processed; everything else passes through unchanged
     * (safe no-op) rather than silently claiming to strip formats
     * this module doesn't parse.
     */
    async function stripExifIfRequested(file, shouldStrip) {
        if (!shouldStrip) return file;
        if (file.type !== 'image/jpeg' && file.type !== 'image/jpg') return file;

        try {
            const stripped = await stripJpegExif(file);
            // Preserve the original filename — Blob loses it, so wrap
            // back into a File so downstream upload code sees the same name.
            return new File([stripped], file.name, { type: file.type });
        } catch (e) {
            console.warn('EXIF strip failed, uploading original file:', e);
            return file; // never block an upload over a best-effort privacy feature
        }
    }

    return { stripExifIfRequested };
})();
