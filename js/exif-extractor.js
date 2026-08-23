'use strict';
const ro = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); ro.unobserve(x.target); } }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
document.querySelectorAll('[data-r]').forEach(el => ro.observe(el));

window.addEventListener('scroll', () => {
    const d = document.documentElement.scrollHeight - innerHeight;
    document.getElementById('readProgress').style.width = (d > 0 ? scrollY / d * 100 : 0) + '%';
}, { passive: true });

let toastTm;
function toast(msg, type = 'ok') {
    const t = document.getElementById('toast'), i = document.getElementById('toastIcon'), m = document.getElementById('toastMsg');
    i.className = type === 'ok' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark';
    m.textContent = msg; t.className = 'toast ' + type + ' show';
    clearTimeout(toastTm); toastTm = setTimeout(() => t.classList.remove('show'), 3400);
}
function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }

const dz = document.getElementById('dropZone');
const fi = document.getElementById('fileInput');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); });
dz.addEventListener('click', () => fi.click());
fi.addEventListener('change', e => { if (e.target.files.length) handleFiles(e.target.files); e.target.value = ''; });

let batchItems = [];
let activeIdx = -1;

function handleFiles(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith('image/'));
    if (!files.length) { toast('Please select image files.', 'err'); return; }
    files.forEach(f => batchItems.push({ file: f, url: URL.createObjectURL(f), exifData: null, allRows: null, gpsLat: null, gpsLon: null, thumbBlob: null, hash: null }));
    renderBatchStrip();
    setActive(batchItems.length - files.length);
    dz.classList.add('loaded');
    document.getElementById('dzTitle').textContent = batchItems.length + ' photo' + (batchItems.length > 1 ? 's' : '') + ' loaded';
}

function renderBatchStrip() {
    const strip = document.getElementById('batchStrip');
    if (batchItems.length < 2) { strip.classList.remove('visible'); strip.innerHTML = ''; return; }
    strip.classList.add('visible');
    strip.innerHTML = '';
    batchItems.forEach((item, i) => {
        const chip = document.createElement('div');
        chip.className = 'batch-chip' + (i === activeIdx ? ' active' : '');
        chip.innerHTML = `<img src="${item.url}" alt=""><span>${escH(item.file.name.length > 18 ? item.file.name.slice(0, 16) + '…' : item.file.name)}</span>`;
        chip.addEventListener('click', () => setActive(i));
        strip.appendChild(chip);
    });
}

async function setActive(idx) {
    activeIdx = idx;
    renderBatchStrip();
    const item = batchItems[idx];
    await processItem(item);
}

async function processItem(item) {
    const file = item.file;
    document.getElementById('previewImg').src = item.url;
    document.getElementById('imgName').textContent = file.name;
    document.getElementById('imgSize').textContent = fmtBytes(file.size);
    document.getElementById('imgType').textContent = file.type || getTypeFromName(file.name);
    document.getElementById('hashRow').style.display = 'none';
    document.getElementById('mapEmbed').style.display = 'none';
    document.getElementById('thumbBtn').disabled = true;

    const img = new Image();
    img.onload = () => { document.getElementById('imgDims').textContent = img.naturalWidth + '×' + img.naturalHeight + ' px'; };
    img.src = item.url;

    if (!item.exifData) {
        const buffer = await file.arrayBuffer();
        item.buffer = buffer;
        item.exifData = parseAllExif(buffer, file);
        computeHash(buffer).then(h => { item.hash = h; if (batchItems[activeIdx] === item) showHash(h); });
    } else if (item.hash) {
        showHash(item.hash);
    }

    buildUI(item, file, img);
    document.getElementById('resultsWrap').classList.add('visible');
    document.getElementById('resultsWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showHash(h) {
    document.getElementById('hashRow').style.display = 'block';
    document.getElementById('hashVal').textContent = h;
}
async function computeHash(buffer) {
    try {
        const digest = await crypto.subtle.digest('SHA-256', buffer);
        return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return null; }
}

function parseAllExif(buffer, file) {
    const view = new DataView(buffer);
    const result = {};
    result._file = {
        'File Name': file.name,
        'File Size': fmtBytes(file.size),
        'File Type': file.type || getTypeFromName(file.name),
        'MIME Type': file.type,
        'Last Modified': file.lastModified ? new Date(file.lastModified).toLocaleString() : 'Not available',
    };
    const isJpeg = (file.type === 'image/jpeg' || file.type === 'image/jpg' || /\.(jpe?g)$/i.test(file.name));
    const isTiff = (file.type === 'image/tiff' || /\.tiff?$/i.test(file.name));

    if (isTiff) {
        try { parseIFD(view, 0, result); } catch (e) { }
        return result;
    }
    if (!isJpeg) { result._noExif = true; return result; }

    if (view.byteLength < 4 || view.getUint16(0) !== 0xFFD8) { result._noExif = true; return result; }
    let offset = 2;
    let app1Data = null, xmpData = null;
    while (offset < view.byteLength - 1) {
        const marker = view.getUint16(offset);
        if (marker === 0xFFD9 || marker === 0xFFDA) break;
        if ((marker & 0xFF00) !== 0xFF00) { offset++; continue; }
        if (offset + 4 > view.byteLength) break;
        const segLen = view.getUint16(offset + 2);
        if (segLen < 2) break;
        if (marker === 0xFFE1) {
            const hdr = getString(view, offset + 4, 4);
            if (hdr === 'Exif') app1Data = { offset: offset + 10, len: segLen - 8 };
            const xmpHdr = getString(view, offset + 4, 29);
            if (xmpHdr.startsWith('http://ns.adobe.com/xap/1.0/')) {
                const xmpStart = offset + 4 + 29;
                xmpData = getString(view, xmpStart, Math.max(0, segLen - 2 - 29));
            }
        }
        offset += 2 + segLen;
    }
    if (app1Data) {
        try { parseIFD(view, app1Data.offset, result); } catch (e) { console.warn('EXIF parse issue', e); }
    }
    if (xmpData) { try { parseXMP(xmpData, result); } catch (e) { } }
    if (!app1Data && !xmpData) result._noExif = true;
    return result;
}

function getTypeFromName(name) {
    const e = (name.split('.').pop() || '').toLowerCase();
    const m = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff' };
    return m[e] || 'image/' + e;
}
function getString(view, offset, len) {
    let s = '';
    for (let i = 0; i < len && offset + i < view.byteLength; i++) s += String.fromCharCode(view.getUint8(offset + i));
    return s;
}
function getStringUTF8(view, offset, len) {
    if (offset < 0 || offset >= view.byteLength) return '';
    const safeLen = Math.max(0, Math.min(len, view.byteLength - offset));
    const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, safeLen);
    try { return new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/\0/g, '').trim(); }
    catch (e) { return getString(view, offset, len).replace(/\0/g, '').trim(); }
}
function looksBinary(bytes) {
    if (!bytes.length) return false;
    let printable = 0;
    for (let i = 0; i < Math.min(bytes.length, 64); i++) {
        const c = bytes[i];
        if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) printable++;
    }
    return (printable / Math.min(bytes.length, 64)) < 0.85;
}

const EXIF_TAGS = {
    0x010E: 'Image Description', 0x010F: 'Camera Brand', 0x0110: 'Camera Model',
    0x0112: 'Orientation', 0x011A: 'X Resolution', 0x011B: 'Y Resolution',
    0x0128: 'Resolution Unit', 0x0131: 'Software Used', 0x0132: 'Date Modified',
    0x013B: 'Artist Name', 0x8298: 'Copyright Information',
    0x8769: 'ExifIFD', 0x8825: 'GPSIFD',
    0x9003: 'Date Taken', 0x9004: 'Date Digitized',
    0x9010: 'Timezone Information', 0x9291: 'Sub-second Date Taken', 0x9292: 'Sub-second Date Digitized',
    0x9201: 'Shutter Speed', 0x9202: 'Aperture / F-Number',
    0x9203: 'Brightness Value', 0x9204: 'Exposure Compensation',
    0x9205: 'Max Aperture', 0x9206: 'Focus Distance',
    0x9207: 'Metering Mode', 0x9208: 'Light Source',
    0x9209: 'Flash Status', 0x920A: 'Focal Length',
    0x927C: 'Maker Note', 0x9286: 'User Comment', 0x9290: 'Sub-second Timestamp',
    0xA001: 'Color Space', 0xA002: 'Image Width', 0xA003: 'Image Height',
    0xA20E: 'Focal Plane X Res', 0xA20F: 'Focal Plane Y Res', 0xA210: 'Focal Plane Res Unit',
    0xA215: 'Exposure Index', 0xA217: 'Sensing Method',
    0xA300: 'File Source', 0xA301: 'Scene Type',
    0xA401: 'Custom Rendered', 0xA402: 'Exposure Mode', 0xA403: 'White Balance',
    0xA404: 'Digital Zoom Ratio', 0xA405: '35mm Equivalent Focal Length',
    0xA406: 'Scene Capture Type', 0xA407: 'Gain Control',
    0xA408: 'Contrast', 0xA409: 'Saturation', 0xA40A: 'Sharpness',
    0xA40C: 'Subject Distance Range',
    0xA430: 'Camera Owner Name', 0xA431: 'Camera Serial Number',
    0xA432: 'Lens Info', 0xA433: 'Lens Manufacturer',
    0xA434: 'Lens Model', 0xA435: 'Lens Serial Number',
    0x829A: 'Exposure Time', 0x829D: 'F-Number', 0x8822: 'Exposure Program',
    0x8824: 'Spectral Sensitivity', 0x8827: 'ISO Speed',
};
const GPS_TAGS = {
    0: 'GPS Version', 1: 'GPS Latitude Ref', 2: 'GPS Latitude', 3: 'GPS Longitude Ref', 4: 'GPS Longitude',
    5: 'GPS Altitude Ref', 6: 'GPS Altitude', 7: 'GPS Timestamp', 8: 'GPS Satellites', 9: 'GPS Status',
    10: 'GPS Measure Mode', 11: 'GPS DOP', 12: 'GPS Speed Ref', 13: 'GPS Speed', 14: 'GPS Direction Ref',
    15: 'GPS Direction', 18: 'GPS Map Datum', 27: 'GPS Processing Method', 29: 'GPS Date',
};
const THUMB_TAGS = { COMPRESSION: 0x0103, JPEG_OFFSET: 0x0201, JPEG_LENGTH: 0x0202 };

function parseIFD(view, tiffOffset, result) {
    let le;
    const order = view.getUint16(tiffOffset);
    if (order === 0x4949) le = true;
    else if (order === 0x4D4D) le = false;
    else return;
    const magic = view.getUint16(tiffOffset + 2, le);
    if (magic !== 42) return;
    const ifd0Offset = view.getUint32(tiffOffset + 4, le);
    if (ifd0Offset <= 0) return;
    const ifd0 = tiffOffset + ifd0Offset;
    const nextIfdOffset = readIFD(view, ifd0, tiffOffset, le, result, false);
    if (nextIfdOffset && nextIfdOffset > 0) {
        try { readThumbnailIFD(view, tiffOffset + nextIfdOffset, tiffOffset, le, result); } catch (e) { }
    }
}

function readIFD(view, ifdOffset, tiffBase, le, result, isGPS) {
    if (ifdOffset < 0 || ifdOffset + 2 > view.byteLength) return 0;
    const numEntries = view.getUint16(ifdOffset, le);
    for (let i = 0; i < numEntries; i++) {
        const o = ifdOffset + 2 + i * 12;
        if (o + 12 > view.byteLength) break;
        const tag = view.getUint16(o, le);
        const type = view.getUint16(o + 2, le);
        const count = view.getUint32(o + 4, le);
        const valOffset = view.getUint32(o + 8, le);
        if (!isGPS && tag === 0x8769) { readIFD(view, tiffBase + valOffset, tiffBase, le, result, false); continue; }
        if (!isGPS && tag === 0x8825) { readIFD(view, tiffBase + valOffset, tiffBase, le, result, true); continue; }
        const tagName = isGPS ? GPS_TAGS[tag] : (EXIF_TAGS[tag] || null);
        if (!tagName) continue;
        if (tagName === 'Maker Note') continue;
        const val = readTagValue(view, type, count, o + 8, tiffBase, le, tagName);
        if (val === null) continue;
        const section = isGPS ? '_gps' : '_exif';
        if (!result[section]) result[section] = {};
        result[section][tagName] = val;
    }
    const nextOffsetPos = ifdOffset + 2 + numEntries * 12;
    if (nextOffsetPos + 4 <= view.byteLength) return view.getUint32(nextOffsetPos, le);
    return 0;
}

function readThumbnailIFD(view, ifdOffset, tiffBase, le, result) {
    if (ifdOffset < 0 || ifdOffset + 2 > view.byteLength) return;
    const numEntries = view.getUint16(ifdOffset, le);
    let jpegOffset = null, jpegLength = null;
    for (let i = 0; i < numEntries; i++) {
        const o = ifdOffset + 2 + i * 12;
        if (o + 12 > view.byteLength) break;
        const tag = view.getUint16(o, le);
        if (tag === THUMB_TAGS.JPEG_OFFSET) jpegOffset = view.getUint32(o + 8, le);
        if (tag === THUMB_TAGS.JPEG_LENGTH) jpegLength = view.getUint32(o + 8, le);
    }
    if (jpegOffset !== null && jpegLength && jpegLength > 0) {
        const start = tiffBase + jpegOffset;
        if (start >= 0 && start + jpegLength <= view.byteLength) {
            result._thumbnailBytes = new Uint8Array(view.buffer, view.byteOffset + start, jpegLength);
        }
    }
}

function readTagValue(view, type, count, valOff, tiffBase, le, tagName) {
    const TYPE_SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
    const tsize = TYPE_SIZES[type] || 0;
    const totalSize = tsize * count;
    let dataOffset;
    if (totalSize <= 4) dataOffset = valOff;
    else dataOffset = tiffBase + view.getUint32(valOff, le);
    if (dataOffset < 0 || dataOffset + totalSize > view.byteLength) return null;
    try {
        if (type === 2) return getStringUTF8(view, dataOffset, count) || null;
        if (type === 7) {
            const bytes = new Uint8Array(view.buffer, view.byteOffset + dataOffset, Math.min(count, 512));
            if (looksBinary(bytes)) return null;
            const s = getStringUTF8(view, dataOffset, Math.min(count, 256));
            return s.trim() || null;
        }
        if (type === 5 || type === 10) {
            const vals = [];
            for (let i = 0; i < Math.min(count, 4); i++) {
                const n = type === 5 ? view.getUint32(dataOffset + i * 8, le) : view.getInt32(dataOffset + i * 8, le);
                const d = type === 5 ? view.getUint32(dataOffset + i * 8 + 4, le) : view.getInt32(dataOffset + i * 8 + 4, le);
                vals.push({ n, d });
            }
            return vals.length === 1 ? vals[0] : vals;
        }
        if (type === 4 || type === 9) {
            const vals = [];
            for (let i = 0; i < Math.min(count, 8); i++) vals.push(type === 4 ? view.getUint32(dataOffset + i * 4, le) : view.getInt32(dataOffset + i * 4, le));
            return vals.length === 1 ? vals[0] : vals;
        }
        if (type === 3 || type === 8) {
            const vals = [];
            for (let i = 0; i < Math.min(count, 16); i++) vals.push(type === 3 ? view.getUint16(dataOffset + i * 2, le) : view.getInt16(dataOffset + i * 2, le));
            return vals.length === 1 ? vals[0] : vals;
        }
        if (type === 1 || type === 6) {
            const vals = [];
            for (let i = 0; i < Math.min(count, 16); i++) vals.push(type === 1 ? view.getUint8(dataOffset + i) : view.getInt8(dataOffset + i));
            return vals.length === 1 ? vals[0] : vals;
        }
    } catch (e) { return null; }
    return null;
}

function fmtVal(key, raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'string') return raw.trim() || null;
    if (raw && typeof raw === 'object' && 'n' in raw && 'd' in raw) {
        const { n, d } = raw;
        if (d === 0) return null;
        if (key === 'Exposure Time' || key === 'Shutter Speed') return n / d < 1 ? '1/' + Math.round(d / n) + ' s' : (n / d).toFixed(4) + ' s';
        if (key === 'Aperture / F-Number' || key === 'F-Number' || key === 'Max Aperture') {
            if (key === 'Max Aperture' && n > 1) return 'f/' + Math.pow(Math.SQRT2, n / d).toFixed(1);
            return 'f/' + (n / d).toFixed(1);
        }
        if (key === 'Focal Length' || key === '35mm Equivalent Focal Length') return (n / d).toFixed(0) + ' mm';
        if (key === 'Focus Distance') return (n / d).toFixed(2) + ' m';
        if (key === 'Digital Zoom Ratio') return (n / d).toFixed(2) + '×';
        if (key === 'X Resolution' || key === 'Y Resolution') return (n / d).toFixed(0) + ' DPI';
        if (key === 'Exposure Compensation') return (n / d > 0 ? '+' : '') + (n / d).toFixed(1) + ' EV';
        if (key === 'Brightness Value') return (n / d).toFixed(2);
        if (key === 'GPS Altitude') return (n / d).toFixed(1) + ' m';
        if (key === 'GPS Speed') return (n / d).toFixed(2);
        if (key === 'GPS Direction') return (n / d).toFixed(2) + '°';
        return n + '/' + d;
    }
    if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'object' && 'n' in raw[0]) {
        if (key.includes('Latitude') || key.includes('Longitude')) {
            if (raw.length < 3) return null;
            const deg = raw[0].d ? raw[0].n / raw[0].d : 0;
            const min = raw[1].d ? raw[1].n / raw[1].d : 0;
            const sec = raw[2].d ? raw[2].n / raw[2].d : 0;
            return deg + '° ' + min.toFixed(0) + "' " + sec.toFixed(2) + '"';
        }
        if (key === 'GPS Timestamp') {
            if (raw.length < 3) return null;
            const h = raw[0].d ? raw[0].n / raw[0].d : 0, m = raw[1].d ? raw[1].n / raw[1].d : 0, s = raw[2].d ? raw[2].n / raw[2].d : 0;
            return pad(h) + ':' + pad(m) + ':' + pad(s) + ' UTC';
        }
        return raw.map(r => r.d ? (r.n / r.d).toFixed(2) : r.n).join(', ');
    }
    const lookups = {
        'Orientation': { 1: 'Horizontal (Normal)', 2: 'Mirror Horizontal', 3: 'Rotate 180°', 4: 'Mirror Vertical', 5: 'Mirror Horizontal & Rotate 270°', 6: 'Rotate 90° CW', 7: 'Mirror Horizontal & Rotate 90°', 8: 'Rotate 270° CW' },
        'Metering Mode': { 0: 'Unknown', 1: 'Average', 2: 'Center Weighted', 3: 'Spot', 4: 'Multi-Spot', 5: 'Pattern', 6: 'Partial', 255: 'Other' },
        'Light Source': { 0: 'Auto', 1: 'Daylight', 2: 'Fluorescent', 3: 'Tungsten', 4: 'Flash', 9: 'Fine Weather', 10: 'Cloudy', 11: 'Shade', 255: 'Other' },
        'Flash Status': { 0: 'No Flash', 1: 'Flash Fired', 9: 'Flash Fired, Compulsory', 16: 'No Flash, Compulsory', 24: 'No Flash, Auto', 25: 'Flash Fired, Auto' },
        'Exposure Mode': { 0: 'Auto Exposure', 1: 'Manual Exposure', 2: 'Auto Bracket' },
        'White Balance': { 0: 'Auto White Balance', 1: 'Manual White Balance' },
        'Scene Capture Type': { 0: 'Standard', 1: 'Landscape', 2: 'Portrait', 3: 'Night Scene' },
        'Gain Control': { 0: 'None', 1: 'Low Gain Up', 2: 'High Gain Up', 3: 'Low Gain Down', 4: 'High Gain Down' },
        'Contrast': { 0: 'Normal', 1: 'Soft', 2: 'Hard' },
        'Saturation': { 0: 'Normal', 1: 'Low Saturation', 2: 'High Saturation' },
        'Sharpness': { 0: 'Normal', 1: 'Soft', 2: 'Hard' },
        'Exposure Program': { 0: 'Not Defined', 1: 'Manual', 2: 'Normal Program', 3: 'Aperture Priority', 4: 'Shutter Priority', 5: 'Creative', 6: 'Action', 7: 'Portrait Mode', 8: 'Landscape Mode' },
        'Color Space': { 1: 'sRGB', 65535: 'Uncalibrated' },
        'Resolution Unit': { 1: 'No Absolute Unit', 2: 'Inch', 3: 'Centimeter' },
        'Scene Type': { 1: 'Directly Photographed' },
        'GPS Altitude Ref': { 0: 'Above Sea Level', 1: 'Below Sea Level' },
        'File Source': { 3: 'Digital Camera' },
        'Subject Distance Range': { 0: 'Unknown', 1: 'Macro', 2: 'Close View', 3: 'Distant View' },
        'Custom Rendered': { 0: 'Normal Process', 1: 'Custom Process' },
        'GPS Status': { 'A': 'Measurement Active', 'V': 'Measurement Void' },
        'GPS Measure Mode': { '2': '2D Measurement', '3': '3D Measurement' },
    };
    if (lookups[key] && raw in lookups[key]) return lookups[key][raw];
    if (key === 'ISO Speed') return raw + ' ISO';
    if (typeof raw === 'number') return String(raw);
    if (Array.isArray(raw)) return raw.join(', ');
    return String(raw);
}
function pad(n) { return String(Math.floor(n)).padStart(2, '0'); }

function safeRef(ref) {
    if (!ref || typeof ref !== 'string') return null;
    const c = ref.trim().charAt(0).toUpperCase();
    return ['N', 'S', 'E', 'W'].includes(c) ? c : null;
}
function gpsDecimal(dms, ref) {
    if (!Array.isArray(dms) || dms.length < 3) return null;
    const r = safeRef(ref);
    if (!r) return null;
    const deg = dms[0].d ? dms[0].n / dms[0].d : NaN;
    const min = dms[1].d ? dms[1].n / dms[1].d : NaN;
    const sec = dms[2].d ? dms[2].n / dms[2].d : NaN;
    if (!isFinite(deg) || !isFinite(min) || !isFinite(sec)) return null;
    let d = deg + min / 60 + sec / 3600;
    if (r === 'S' || r === 'W') d = -d;
    if (d < -180 || d > 180) return null;
    return d;
}

function parseXMP(xmp, result) {
    if (!xmp) return;
    result._xmp = {};
    const patterns = [
        ['Software Used', /<xmp:CreatorTool>([^<]+)/i],
        ['Artist Name', /<dc:creator>[^<]*<rdf:li[^>]*>([^<]+)/i],
        ['Copyright Information', /<dc:rights>[^<]*<rdf:li[^>]*>([^<]+)/i],
        ['Image Description', /<dc:description>[^<]*<rdf:li[^>]*>([^<]+)/i],
        ['Image Title', /<dc:title>[^<]*<rdf:li[^>]*>([^<]+)/i],
        ['Date Taken', /<xmp:CreateDate>([^<]+)/i],
        ['Date Modified', /<xmp:ModifyDate>([^<]+)/i],
        ['Rating', /<xmp:Rating>([^<]+)/i],
        ['Label', /<xmp:Label>([^<]+)/i],
        ['Camera Brand', /<tiff:Make>([^<]+)/i],
        ['Camera Model', /<tiff:Model>([^<]+)/i],
        ['Lens Model', /<aux:Lens>([^<]+)/i],
        ['Lens Manufacturer', /<exifEX:LensManufacturer>([^<]+)/i],
        ['Camera Serial Number', /<aux:SerialNumber>([^<]+)/i],
        ['Owner Name', /<aux:OwnerName>([^<]+)/i],
    ];
    for (const [key, pat] of patterns) {
        const m = xmp.match(pat);
        if (m && m[1] && m[1].trim()) result._xmp[key] = m[1].trim();
    }
    const kwMatch = xmp.match(/<dc:subject>([\s\S]*?)<\/dc:subject>/i);
    if (kwMatch) {
        const tags = [...kwMatch[1].matchAll(/<rdf:li[^>]*>([^<]+)<\/rdf:li>/gi)].map(m => m[1].trim());
        if (tags.length) result._xmp['Keywords/Tags'] = tags.join(', ');
    }
    const hist = [...xmp.matchAll(/stEvt:action="([^"]+)"/gi)].map(m => m[1]);
    if (hist.length) result._xmp['Edit History'] = hist.join(' → ');
    const lrm = xmp.match(/lightroom:Version="?([^">\s]+)/i) || xmp.match(/<crs:Version>([^<]+)/i);
    if (lrm) result._xmp['Adobe Lightroom Data'] = 'Lightroom ' + lrm[1];
    if (/snapseed/i.test(xmp)) result._xmp['Snapseed Metadata'] = 'Processed with Snapseed';
    if (/photoshop:/i.test(xmp)) result._xmp['Photoshop Metadata'] = 'Contains Photoshop XMP';
    if (/GPano:/i.test(xmp)) result._xmp['Panorama Information'] = 'Google Photo Sphere / 360° panorama detected';
    Object.keys(result._xmp).forEach(k => { if (!result._xmp[k]) delete result._xmp[k]; });
}

const CATEGORIES = [
    { id: 'camera', label: 'Camera', icon: 'fa-solid fa-camera', color: '#7c3aed' },
    { id: 'shot', label: 'Shot Settings', icon: 'fa-solid fa-aperture', color: '#2855a0' },
    { id: 'datetime', label: 'Date & Time', icon: 'fa-solid fa-clock', color: '#a8721f' },
    { id: 'image', label: 'Image', icon: 'fa-solid fa-image', color: '#1f7a52' },
    { id: 'gps', label: 'GPS', icon: 'fa-solid fa-location-dot', color: '#b3392c' },
    { id: 'edit', label: 'Editing', icon: 'fa-solid fa-wand-magic-sparkles', color: '#7c3aed' },
    { id: 'file', label: 'File', icon: 'fa-solid fa-file', color: '#4b505a' },
];
const FIELD_CATS = {
    'Camera Brand': 'camera', 'Camera Model': 'camera', 'Lens Model': 'camera', 'Lens Manufacturer': 'camera',
    'Lens Serial Number': 'camera', 'Camera Serial Number': 'camera', 'Owner Name': 'camera', 'Lens Info': 'camera', 'Camera Owner Name': 'camera',
    'ISO Speed': 'shot', 'Shutter Speed': 'shot', 'Exposure Time': 'shot', 'Aperture / F-Number': 'shot',
    'F-Number': 'shot', 'Exposure Compensation': 'shot', 'Exposure Mode': 'shot', 'Exposure Program': 'shot',
    'Metering Mode': 'shot', 'Brightness Value': 'shot', 'Light Source': 'shot', 'White Balance': 'shot',
    'Flash Status': 'shot', 'Scene Type': 'shot', 'Scene Capture Type': 'shot', 'Gain Control': 'shot',
    'Contrast': 'shot', 'Saturation': 'shot', 'Sharpness': 'shot', 'Digital Zoom Ratio': 'shot',
    'Focal Length': 'shot', '35mm Equivalent Focal Length': 'shot', 'Focus Distance': 'shot',
    'Max Aperture': 'shot', 'Custom Rendered': 'shot', 'Sensing Method': 'shot',
    'Date Taken': 'datetime', 'Date Modified': 'datetime', 'Date Digitized': 'datetime',
    'Timezone Information': 'datetime', 'Sub-second Timestamp': 'datetime', 'GPS Date': 'datetime', 'GPS Timestamp': 'datetime',
    'Image Width': 'image', 'Image Height': 'image', 'X Resolution': 'image', 'Y Resolution': 'image',
    'Resolution Unit': 'image', 'Orientation': 'image', 'Color Space': 'image', 'Image Description': 'image',
    'User Comment': 'image', 'Artist Name': 'image', 'Copyright Information': 'image', 'Software Used': 'image',
    'Keywords/Tags': 'image', 'Image Title': 'image',
    'GPS Latitude': 'gps', 'GPS Longitude': 'gps', 'GPS Altitude': 'gps', 'GPS Speed': 'gps',
    'GPS Direction': 'gps', 'GPS Map Datum': 'gps', 'GPS Processing Method': 'gps', 'GPS Status': 'gps',
    'GPS Latitude Ref': 'gps', 'GPS Longitude Ref': 'gps', 'GPS Altitude Ref': 'gps',
    'Adobe Lightroom Data': 'edit', 'Photoshop Metadata': 'edit', 'Snapseed Metadata': 'edit',
    'Edit History': 'edit', 'Panorama Information': 'edit', 'Rating': 'edit', 'Label': 'edit',
    'File Name': 'file', 'File Size': 'file', 'File Type': 'file', 'MIME Type': 'file', 'Last Modified': 'file',
};
function getCat(key) { return FIELD_CATS[key] || 'camera'; }

const ALWAYS_SHOW = [
    { sec: 'camera', fields: ['Camera Brand', 'Camera Model', 'Lens Model', 'Lens Manufacturer', 'Camera Owner Name'] },
    { sec: 'shot', fields: ['ISO Speed', 'Exposure Time', 'Shutter Speed', 'Aperture / F-Number', 'Exposure Compensation', 'Exposure Program', 'Metering Mode', 'White Balance', 'Flash Status', 'Focal Length', '35mm Equivalent Focal Length', 'Scene Capture Type', 'Contrast', 'Saturation', 'Sharpness'] },
    { sec: 'datetime', fields: ['Date Taken', 'Date Modified', 'Date Digitized'] },
    { sec: 'image', fields: ['Image Width', 'Image Height', 'X Resolution', 'Y Resolution', 'Color Space', 'Orientation', 'Image Description', 'Artist Name', 'Copyright Information', 'Software Used', 'Keywords/Tags'] },
    { sec: 'gps', fields: ['GPS Latitude', 'GPS Longitude', 'GPS Altitude', 'GPS Speed', 'GPS Direction', 'GPS Timestamp', 'GPS Date', 'GPS Processing Method'] },
    { sec: 'edit', fields: ['Adobe Lightroom Data', 'Photoshop Metadata', 'Snapseed Metadata', 'Edit History', 'Panorama Information'] },
    { sec: 'file', fields: ['File Name', 'File Size', 'File Type', 'MIME Type', 'Last Modified'] },
];
const SENSITIVE = ['GPS Latitude', 'GPS Longitude', 'GPS Altitude', 'GPS Timestamp', 'GPS Date', 'Camera Serial Number', 'Owner Name'];

let currentFile = null, allRows = [], gpsLat = null, gpsLon = null, currentThumbBlob = null;

function buildUI(item, file, imgEl) {
    currentFile = file;
    allRows = []; gpsLat = null; gpsLon = null; currentThumbBlob = null;
    const exifData = item.exifData;

    const flat = {};
    function mergeIn(obj) { if (!obj || typeof obj !== 'object') return; Object.entries(obj).forEach(([k, v]) => { if (!k.startsWith('_') && v !== null && v !== undefined) flat[k] = v; }); }
    mergeIn(exifData._exif); mergeIn(exifData._gps); mergeIn(exifData._xmp); mergeIn(exifData._file);

    if (flat['GPS Latitude'] && flat['GPS Latitude Ref'] && flat['GPS Longitude'] && flat['GPS Longitude Ref']) {
        gpsLat = gpsDecimal(flat['GPS Latitude'], flat['GPS Latitude Ref']);
        gpsLon = gpsDecimal(flat['GPS Longitude'], flat['GPS Longitude Ref']);
    }
    item.gpsLat = gpsLat; item.gpsLon = gpsLon;
    document.getElementById('gpsBtn').disabled = (gpsLat === null || gpsLon === null);

    if (exifData._thumbnailBytes) {
        currentThumbBlob = new Blob([exifData._thumbnailBytes], { type: 'image/jpeg' });
        item.thumbBlob = currentThumbBlob;
    }
    document.getElementById('thumbBtn').disabled = !currentThumbBlob;

    ALWAYS_SHOW.forEach(({ sec, fields }) => {
        fields.forEach(key => {
            const raw = flat[key] ?? null;
            const isGPS = key.startsWith('GPS Lat') || key.startsWith('GPS Lon');
            let display = raw !== null ? fmtVal(key, raw) : null;
            allRows.push({ key, display, available: display !== null, isGPS: isGPS && display !== null, cat: sec });
        });
    });
    Object.keys(flat).forEach(key => {
        if (!allRows.find(r => r.key === key)) {
            const display = fmtVal(key, flat[key]);
            if (display) allRows.push({ key, display, available: true, cat: getCat(key) });
        }
    });
    item.allRows = allRows;

    const avail = allRows.filter(r => r.available).length;
    document.getElementById('panelStats').textContent = avail + ' fields found of ' + allRows.length + ' checked';
    renderAccordion();
    if (exifData._noExif || avail < 3) {
        const acc = document.getElementById('catAccordion');
        const banner = document.createElement('div');
        banner.className = 'no-exif-banner';
        banner.innerHTML = `<div class="no-exif-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div><strong style="display:block;font-weight:800;color:var(--amber);margin-bottom:4px">Limited EXIF data found</strong><span style="font-size:.78rem;color:var(--ink3);font-family:var(--font-serif)">This file type (${escH(file.type || 'unknown')}) stores minimal metadata, or this photo had its EXIF stripped already. JPEG and TIFF files usually contain the richest data.</span></div>`;
        acc.prepend(banner);
    }
}

let openCats = new Set(['camera']);
function renderAccordion() {
    const acc = document.getElementById('catAccordion');
    acc.innerHTML = '';
    const q = document.getElementById('searchInput').value.toLowerCase();

    CATEGORIES.forEach(cat => {
        let rows = allRows.filter(r => r.cat === cat.id);
        if (q) rows = rows.filter(r => r.key.toLowerCase().includes(q) || (r.display || '').toLowerCase().includes(q));
        const availCount = rows.filter(r => r.available).length;
        if (q && !rows.length) return;

        const block = document.createElement('div');
        block.className = 'cat-block' + (openCats.has(cat.id) || q ? ' open' : '');
        const head = document.createElement('div');
        head.className = 'cat-head';
        head.innerHTML = `<div class="cat-head-icon" style="background:${cat.color}"><i class="${cat.icon}"></i></div><div class="cat-head-label">${cat.label}</div><span class="cat-head-count">${availCount}</span><i class="fa-solid fa-chevron-down cat-chevron"></i>`;
        head.addEventListener('click', () => {
            block.classList.toggle('open');
            if (block.classList.contains('open')) openCats.add(cat.id); else openCats.delete(cat.id);
        });
        block.appendChild(head);

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'cat-body-wrap';
        if (!rows.length) {
            bodyWrap.innerHTML = '<div class="empty-cat">No fields in this category</div>';
        } else {
            rows.forEach(r => {
                const row = document.createElement('div');
                row.className = 'data-row';
                const badge = SENSITIVE.includes(r.key) ? `<span class="dr-badge badge-sensitive"><i class="fa-solid fa-lock" style="font-size:.5rem"></i> Sensitive</span>` : '';
                let valHtml;
                if (!r.available) valHtml = '<span class="dr-val unknown">Not available in this file</span>';
                else if (r.isGPS && gpsLat !== null && gpsLon !== null) valHtml = `<span class="dr-val gps-val" onclick="showGPS()" title="Click to view on map"><i class="fa-solid fa-location-dot" style="margin-right:4px;font-size:.7rem"></i>${escH(r.display)}</span>`;
                else valHtml = `<span class="dr-val${r.key === 'Camera Model' || r.key === 'Camera Brand' ? ' highlight' : ''}">${escH(r.display)}${badge}</span>`;
                row.innerHTML = `<div class="dr-key">${escH(r.key)}</div>${valHtml}`;
                bodyWrap.appendChild(row);
            });
        }
        block.appendChild(bodyWrap);
        acc.appendChild(block);
    });
}
function filterRows() { renderAccordion(); }
function escH(s) { return s !== null && s !== undefined ? String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : 'Not available'; }

function showGPS() {
    const embed = document.getElementById('mapEmbed');
    const iframe = document.getElementById('mapIframe');
    if (gpsLat === null || gpsLon === null) { toast('No GPS coordinates found in this image.', 'err'); return; }
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${gpsLon - .005},${gpsLat - .005},${gpsLon + .005},${gpsLat + .005}&layer=mapnik&marker=${gpsLat},${gpsLon}`;
    iframe.src = url;
    embed.style.display = 'block';
    embed.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    toast(`GPS: ${gpsLat.toFixed(6)}, ${gpsLon.toFixed(6)}`, 'ok');
}

function downloadThumbnail() {
    if (!currentThumbBlob) { toast('No embedded thumbnail in this file.', 'err'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(currentThumbBlob);
    a.download = 'thumbnail_' + (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '.jpg';
    a.click();
    toast('Embedded thumbnail downloaded!', 'ok');
}

function removeExif() {
    if (!currentFile) { toast('No image loaded.', 'err'); return; }
    const item = batchItems[activeIdx];
    const isJpeg = currentFile.type === 'image/jpeg' || currentFile.type === 'image/jpg';
    if (!isJpeg) {
        const img = document.getElementById('previewImg');
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob(blob => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'clean_' + currentFile.name;
            a.click();
            toast('Metadata removed and image downloaded!', 'ok');
        }, currentFile.type === 'image/png' ? 'image/png' : 'image/webp', 0.95);
        return;
    }
    const buffer = item.buffer;
    if (!buffer) { toast('Image data not ready yet — try again in a moment.', 'err'); return; }
    const view = new DataView(buffer);
    const chunks = [];
    chunks.push(new Uint8Array(buffer, 0, 2));
    let offset = 2;
    while (offset < view.byteLength - 1) {
        const marker = view.getUint16(offset);
        if (marker === 0xFFD9) { chunks.push(new Uint8Array(buffer, offset, 2)); break; }
        if (marker === 0xFFDA) { chunks.push(new Uint8Array(buffer.slice(offset))); break; }
        if ((marker & 0xFF00) !== 0xFF00) { offset++; continue; }
        const segLen = view.getUint16(offset + 2);
        if (marker === 0xFFE1 || marker === 0xFFED) { offset += 2 + segLen; continue; }
        chunks.push(new Uint8Array(buffer, offset, 2 + segLen));
        offset += 2 + segLen;
    }
    const totalLen = chunks.reduce((s, c) => s + c.byteLength, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    chunks.forEach(c => { out.set(c, pos); pos += c.byteLength; });
    const blob = new Blob([out], { type: 'image/jpeg' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'clean_' + currentFile.name;
    a.click();
    toast(`All EXIF removed! ${fmtBytes(currentFile.size)} → ${fmtBytes(blob.size)}`, 'ok');
}

function buildExportObj() {
    const obj = {};
    allRows.forEach(r => { if (r.available) obj[r.key] = r.display; });
    return obj;
}
function exportJSON() {
    if (!allRows.some(r => r.available)) { toast('No data to export.', 'err'); return; }
    const payload = { file: currentFile ? currentFile.name : 'unknown', exportedAt: new Date().toISOString(), metadata: buildExportObj() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '_exif.json';
    a.click(); toast('JSON exported!', 'ok');
}

function exportCSV() {
    if (!allRows.some(r => r.available)) { toast('No data to export.', 'err'); return; }
    const q = v => '"' + String(v).replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
    const lines = [['Category', 'Field', 'Value'].map(q).join(',')];
    CATEGORIES.forEach(cat => {
        const rows = allRows.filter(r => r.cat === cat.id && r.available);
        rows.forEach(r => lines.push([cat.label, r.key, r.display].map(q).join(',')));
    });
    const csv = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '_exif.csv';
    a.click(); toast('CSV exported!', 'ok');
}

async function exportPDF() {
    if (typeof window.jspdf === 'undefined') { toast('PDF library failed to load. Please refresh.', 'err'); return; }
    if (!allRows.some(r => r.available)) { toast('No data to export.', 'err'); return; }
    toast('Generating PDF report…', 'ok');

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = 210, pageH = 297, margin = 16;
    let y = margin;

    doc.setFillColor(11, 110, 92);
    doc.rect(0, 0, pageW, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text('EXIF Metadata Report', margin, 13);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text('Generated by PhotoZone Graphy — photozonegraphy.com/tools/exif-extractor', margin, 18.5);
    y = 30;

    const imgEl = document.getElementById('previewImg');
    const boxW = pageW - margin * 2, boxH = 70;
    try {
        const dataUrl = await imageElementToDataURL(imgEl);
        const ratio = Math.min(boxW / imgEl.naturalWidth, boxH / imgEl.naturalHeight);
        const dw = imgEl.naturalWidth * ratio, dh = imgEl.naturalHeight * ratio;
        const dx = margin + (boxW - dw) / 2;
        doc.setDrawColor(220, 222, 226);
        doc.roundedRect(margin, y, boxW, boxH, 2, 2, 'S');
        doc.addImage(dataUrl, 'JPEG', dx, y + (boxH - dh) / 2, dw, dh);
    } catch (e) { }
    y += boxH + 8;

    doc.setTextColor(20, 22, 26);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
    doc.text(currentFile ? currentFile.name : 'Untitled image', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.setTextColor(110, 114, 120);
    const summaryBits = [
        currentFile ? fmtBytes(currentFile.size) : '',
        document.getElementById('imgDims').textContent,
        currentFile ? currentFile.type : ''
    ].filter(Boolean).join('   ·   ');
    doc.text(summaryBits, margin, y);
    y += 7;
    doc.setDrawColor(230, 232, 235);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    const colKeyW = 55, colValW = pageW - margin * 2 - colKeyW;
    const rowH = 5.6, sectionGap = 3;

    function ensureSpace(needed) {
        if (y + needed > pageH - margin) { doc.addPage(); y = margin; }
    }

    CATEGORIES.forEach(cat => {
        const rows = allRows.filter(r => r.cat === cat.id && r.available);
        if (!rows.length) return;
        ensureSpace(10);
        doc.setFillColor(11, 110, 92);
        doc.rect(margin, y, 3, 4.2, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
        doc.setTextColor(8, 77, 64);
        doc.text(cat.label.toUpperCase(), margin + 5, y + 3.6);
        y += 7;

        rows.forEach(r => {
            const valueLines = doc.splitTextToSize(r.display, colValW - 2);
            const thisRowH = Math.max(rowH, valueLines.length * 4.4 + 1.5);
            ensureSpace(thisRowH);
            doc.setFont('helvetica', 'bold'); doc.setFontSize(8.2);
            doc.setTextColor(75, 80, 90);
            doc.text(r.key, margin, y + 3.6, { maxWidth: colKeyW - 3 });
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2);
            doc.setTextColor(20, 22, 26);
            doc.text(valueLines, margin + colKeyW, y + 3.6);
            y += thisRowH;
            doc.setDrawColor(240, 241, 243);
            doc.line(margin, y - 1, pageW - margin, y - 1);
        });
        y += sectionGap;
    });

    const pageCount = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
        doc.setTextColor(150, 154, 160);
        doc.text(`Page ${p} of ${pageCount}`, pageW - margin, pageH - 8, { align: 'right' });
        doc.text('Generated ' + new Date().toLocaleString(), margin, pageH - 8);
    }

    const fname = (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '_exif_report.pdf';
    doc.save(fname);
    toast('PDF report downloaded!', 'ok');
}

function imageElementToDataURL(imgEl) {
    return new Promise((resolve, reject) => {
        try {
            const c = document.createElement('canvas');
            c.width = imgEl.naturalWidth; c.height = imgEl.naturalHeight;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(imgEl, 0, 0);
            resolve(c.toDataURL('image/jpeg', 0.92));
        } catch (e) { reject(e); }
    });
}
