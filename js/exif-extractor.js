 'use strict';
        const ro = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); ro.unobserve(x.target); } }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
        document.querySelectorAll('[data-r]').forEach(el => ro.observe(el));
        function hideBT(img) { const tf = img.closest('.brand-logo-container')?.querySelector('.brand-text-fallback'); if (img.naturalHeight > 0) { if (tf) tf.style.display = 'none'; img.style.display = 'block'; } }
        function showBT(img) { const tf = img.closest('.brand-logo-container')?.querySelector('.brand-text-fallback'); if (tf) tf.style.display = 'flex'; img.style.display = 'none'; }
        let toastTm;
        function toast(msg, type = 'ok') { const t = document.getElementById('toast'), i = document.getElementById('toastIcon'), m = document.getElementById('toastMsg'); i.className = type === 'ok' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'; m.textContent = msg; t.className = 'toast ' + type + ' show'; clearTimeout(toastTm); toastTm = setTimeout(() => t.classList.remove('show'), 3400); }
        function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }
        const dz = document.getElementById('dropZone');
        const fi = document.getElementById('fileInput');
        dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
        dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
        dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]); });
        fi.addEventListener('change', e => { if (e.target.files[0]) processFile(e.target.files[0]); e.target.value = ''; });

        /* ─── STATE ─── */
        let currentFile = null, currentBuffer = null, allSections = [], gpsLat = null, gpsLon = null;

        /* ─── PROCESS FILE ─── */
        function processFile(file) {
            if (!file.type.startsWith('image/')) { toast('Please select an image file.', 'err'); return; }
            currentFile = file;
            // preview
            const url = URL.createObjectURL(file);
            document.getElementById('previewImg').src = url;
            document.getElementById('imgName').textContent = file.name;
            document.getElementById('imgSize').textContent = fmtBytes(file.size);
            document.getElementById('imgType').textContent = file.type;
            dz.classList.add('loaded');
            document.getElementById('dzTitle').textContent = file.name;
            // read dimensions
            const img = new Image();
            img.onload = () => document.getElementById('imgDims').textContent = img.naturalWidth + '×' + img.naturalHeight + ' px';
            img.src = url;
            // read buffer for EXIF
            const reader = new FileReader();
            reader.onload = e => {
                currentBuffer = e.target.result;
                const exifData = parseAllExif(currentBuffer, file);
                buildUI(exifData, file, img);
                document.getElementById('resultsWrap').classList.add('visible');
                document.getElementById('resultsWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            reader.readAsArrayBuffer(file);
        }

        /* ════════════════════════════════════════════
           EXIF BINARY PARSER (pure JS, no library)
           Reads JPEG APP1 EXIF segment + XMP APP1
        ════════════════════════════════════════════ */
        function parseAllExif(buffer, file) {
            const view = new DataView(buffer);
            const result = {};
            // File basics
            result._file = {
                'File Name': file.name,
                'File Size': fmtBytes(file.size),
                'File Type': file.type || getTypeFromName(file.name),
                'MIME Type': file.type,
                'Last Modified': file.lastModified ? new Date(file.lastModified).toLocaleString() : '—',
            };
            if (file.type !== 'image/jpeg' && file.type !== 'image/jpg') {
                // Limited support for non-JPEG
                result._noExif = true;
                return result;
            }
            // Scan JPEG markers
            let offset = 0;
            if (view.getUint16(0) !== 0xFFD8) { result._noExif = true; return result; }
            offset = 2;
            let app1Data = null, xmpData = null;
            while (offset < view.byteLength - 1) {
                const marker = view.getUint16(offset);
                if (marker === 0xFFD9 || marker === 0xFFDA) break;
                if ((marker & 0xFF00) !== 0xFF00) { offset++; continue; }
                const segLen = view.getUint16(offset + 2);
                if (marker === 0xFFE1) {
                    // Check for Exif header
                    const hdr = getString(view, offset + 4, 4);
                    if (hdr === 'Exif') app1Data = { offset: offset + 10, len: segLen - 8 };
                    // Check for XMP header
                    const xmpHdr = getString(view, offset + 4, 28);
                    if (xmpHdr.startsWith('http://ns.adobe.com/xap/1.0/')) {
                        const xmpStart = offset + 4 + 29;
                        xmpData = getString(view, xmpStart, segLen - 2 - 29);
                    }
                }
                offset += 2 + segLen;
            }
            if (app1Data) parseIFD(view, app1Data.offset, result);
            if (xmpData) parseXMP(xmpData, result);
            return result;
        }
        function getTypeFromName(name) {
            const e = name.split('.').pop().toLowerCase();
            const m = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', tiff: 'image/tiff' };
            return m[e] || 'image/' + e;
        }
        function getString(view, offset, len) {
            let s = '';
            for (let i = 0; i < len && offset + i < view.byteLength; i++) s += String.fromCharCode(view.getUint8(offset + i));
            return s;
        }
        function getStringUTF8(view, offset, len) {
            const bytes = new Uint8Array(view.buffer, offset, Math.min(len, view.byteLength - offset));
            try { return new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/\0/g, '').trim(); } catch (e) { return getString(view, offset, len).replace(/\0/g, '').trim(); }
        }

        /* IFD parser */
        const EXIF_TAGS = {
            0x010E: 'Image Description', 0x010F: 'Camera Brand', 0x0110: 'Camera Model',
            0x0112: 'Orientation', 0x011A: 'X Resolution', 0x011B: 'Y Resolution',
            0x0128: 'Resolution Unit', 0x0131: 'Software Used', 0x0132: 'Date Modified',
            0x013B: 'Artist Name', 0x013E: 'White Point', 0x013F: 'Primary Chromaticities',
            0x0213: 'YCbCr Positioning', 0x8298: 'Copyright Information',
            0x8769: 'ExifIFD', 0x8825: 'GPSIFD',
            0x9003: 'Date Taken', 0x9004: 'Date Digitized',
            0x9010: 'Timezone Information', 0x9011: 'Sub-second Date Taken', 0x9012: 'Sub-second Date Digitized',
            0x9101: 'Components Configuration', 0x9102: 'Compressed Bits Per Pixel',
            0x9201: 'Shutter Speed', 0x9202: 'Aperture / F-Number',
            0x9203: 'Brightness Value', 0x9204: 'Exposure Compensation',
            0x9205: 'Max Aperture', 0x9206: 'Focus Distance',
            0x9207: 'Metering Mode', 0x9208: 'Light Source',
            0x9209: 'Flash Status', 0x920A: 'Focal Length',
            0x9214: 'Subject Area', 0x927C: 'Maker Note',
            0x9286: 'User Comment', 0x9290: 'Sub-second Timestamp',
            0x9291: 'Sub-second Date Taken', 0x9292: 'Sub-second Date Digitized',
            0xA000: 'FlashPix Version', 0xA001: 'Color Space',
            0xA002: 'Image Width', 0xA003: 'Image Height',
            0xA004: 'Components Config', 0xA005: 'Flash Energy',
            0xA20E: 'Focal Plane X Res', 0xA20F: 'Focal Plane Y Res',
            0xA210: 'Focal Plane Res Unit', 0xA214: 'Subject Location',
            0xA215: 'Exposure Index', 0xA217: 'Sensing Method',
            0xA300: 'File Source', 0xA301: 'Scene Type',
            0xA302: 'CFA Pattern', 0xA401: 'Custom Rendered',
            0xA402: 'Exposure Mode', 0xA403: 'White Balance',
            0xA404: 'Digital Zoom Ratio', 0xA405: '35mm Equivalent Focal Length',
            0xA406: 'Scene Capture Type', 0xA407: 'Gain Control',
            0xA408: 'Contrast', 0xA409: 'Saturation',
            0xA40A: 'Sharpness', 0xA40B: 'Device Settings',
            0xA40C: 'Subject Distance Range', 0xA420: 'Image ID',
            0xA430: 'Camera Owner Name', 0xA431: 'Camera Serial Number',
            0xA432: 'Lens Info', 0xA433: 'Lens Manufacturer',
            0xA434: 'Lens Model', 0xA435: 'Lens Serial Number',
            0xA460: 'Composite Image', 0xA461: 'Source Image Count',
            0xA462: 'Composite Image Exposure', 0x829A: 'Exposure Time',
            0x829D: 'F-Number', 0x8822: 'Exposure Program',
            0x8824: 'Spectral Sensitivity', 0x8827: 'ISO Speed',
            0x8828: 'OECF', 0x882A: 'Timezone Information',
            0x882B: 'Self Timer Mode',
        };
        const GPS_TAGS = {
            0: 'GPS Version', 1: 'GPS Latitude Ref', 2: 'GPS Latitude', 3: 'GPS Longitude Ref', 4: 'GPS Longitude',
            5: 'GPS Altitude Ref', 6: 'GPS Altitude', 7: 'GPS Timestamp', 8: 'GPS Satellites', 9: 'GPS Status',
            10: 'GPS Measure Mode', 11: 'GPS DOP', 12: 'GPS Speed Ref', 13: 'GPS Speed', 14: 'GPS Direction Ref',
            15: 'GPS Direction', 16: 'GPS Image Direction Ref', 17: 'GPS Image Direction', 18: 'GPS Map Datum',
            19: 'GPS Dest Latitude Ref', 20: 'GPS Dest Latitude', 21: 'GPS Dest Longitude Ref', 22: 'GPS Dest Longitude',
            23: 'GPS Dest Bearing Ref', 24: 'GPS Dest Bearing', 25: 'GPS Dest Distance Ref', 26: 'GPS Dest Distance',
            27: 'GPS Processing Method', 28: 'GPS Area Information', 29: 'GPS Date', 30: 'GPS Differential', 31: 'GPS H Positioning Error',
        };

        function parseIFD(view, tiffOffset, result) {
            let le = false;
            const order = view.getUint16(tiffOffset);
            if (order === 0x4949) le = true;
            else if (order === 0x4D4D) le = false;
            else return;
            const ifd0 = tiffOffset + view.getUint32(tiffOffset + 4, le);
            readIFD(view, ifd0, tiffOffset, le, result, false);
        }

        function readIFD(view, ifdOffset, tiffBase, le, result, isGPS) {
            if (ifdOffset + 2 > view.byteLength) return;
            const numEntries = view.getUint16(ifdOffset, le);
            for (let i = 0; i < numEntries; i++) {
                const o = ifdOffset + 2 + i * 12;
                if (o + 12 > view.byteLength) break;
                const tag = view.getUint16(o, le);
                const type = view.getUint16(o + 2, le);
                const count = view.getUint32(o + 4, le);
                const valOffset = view.getUint32(o + 8, le);
                // Sub-IFDs
                if (!isGPS && tag === 0x8769) { readIFD(view, tiffBase + valOffset, tiffBase, le, result, false); continue; }
                if (!isGPS && tag === 0x8825) { readIFD(view, tiffBase + valOffset, tiffBase, le, result, true); continue; }
                // Thumbnail IFD (skip for now — handled separately)
                const tagName = isGPS ? GPS_TAGS[tag] : (EXIF_TAGS[tag] || null);
                if (!tagName) continue;
                const val = readTagValue(view, type, count, o + 8, tiffBase, le);
                if (val === null) continue;
                const section = isGPS ? '_gps' : '_exif';
                if (!result[section]) result[section] = {};
                result[section][tagName] = val;
            }
        }

        function readTagValue(view, type, count, valOff, tiffBase, le) {
            // Determine data location (inline if ≤4 bytes, else at offset)
            const TYPE_SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
            const tsize = TYPE_SIZES[type] || 0;
            const totalSize = tsize * count;
            let dataOffset;
            if (totalSize <= 4) dataOffset = valOff;
            else dataOffset = tiffBase + view.getUint32(valOff, le);
            if (dataOffset + totalSize > view.byteLength) return null;
            try {
                if (type === 2) {// ASCII
                    return getStringUTF8(view, dataOffset, count);
                }
                if (type === 7) {// UNDEFINED — try to parse as ASCII or return hex
                    const s = getStringUTF8(view, dataOffset, Math.min(count, 256));
                    return s.trim() || '(binary data)';
                }
                if (type === 5 || type === 10) {// RATIONAL / SRATIONAL
                    const vals = [];
                    for (let i = 0; i < Math.min(count, 4); i++) {
                        const n = type === 5 ? view.getUint32(dataOffset + i * 8, le) : view.getInt32(dataOffset + i * 8, le);
                        const d = type === 5 ? view.getUint32(dataOffset + i * 8 + 4, le) : view.getInt32(dataOffset + i * 8 + 4, le);
                        vals.push({ n, d });
                    }
                    return vals.length === 1 ? vals[0] : vals;
                }
                if (type === 4 || type === 9) {// LONG / SLONG
                    const vals = [];
                    for (let i = 0; i < Math.min(count, 8); i++) vals.push(type === 4 ? view.getUint32(dataOffset + i * 4, le) : view.getInt32(dataOffset + i * 4, le));
                    return vals.length === 1 ? vals[0] : vals;
                }
                if (type === 3 || type === 8) {// SHORT / SSHORT
                    const vals = [];
                    for (let i = 0; i < Math.min(count, 16); i++) vals.push(type === 3 ? view.getUint16(dataOffset + i * 2, le) : view.getInt16(dataOffset + i * 2, le));
                    return vals.length === 1 ? vals[0] : vals;
                }
                if (type === 1 || type === 6) {// BYTE / SBYTE
                    const vals = [];
                    for (let i = 0; i < Math.min(count, 16); i++) vals.push(type === 1 ? view.getUint8(dataOffset + i) : view.getInt8(dataOffset + i));
                    return vals.length === 1 ? vals[0] : vals;
                }
            } catch (e) { return null; }
            return null;
        }

        /* ─── Value formatters ─── */
        function fmtVal(key, raw) {
            if (raw === null || raw === undefined) return null;
            if (typeof raw === 'string') return raw.trim() || null;
            // Rational
            if (raw && typeof raw === 'object' && 'n' in raw && 'd' in raw) {
                const { n, d } = raw;
                if (d === 0) return '0';
                if (key === 'Exposure Time' || key === 'Shutter Speed') {
                    if (n / d < 1) return '1/' + Math.round(d / n) + ' s';
                    return (n / d).toFixed(4) + ' s';
                }
                if (key === 'Aperture / F-Number' || key === 'F-Number' || key === 'Max Aperture') {
                    const f = n / d;
                    // APEX value
                    if (key === 'Max Aperture' && n > 1) return 'f/' + Math.pow(Math.SQRT2, n / d).toFixed(1);
                    return 'f/' + f.toFixed(1);
                }
                if (key === 'Focal Length' || key === '35mm Equivalent Focal Length') return (n / d).toFixed(0) + ' mm';
                if (key === 'Focus Distance') return (n / d).toFixed(2) + ' m';
                if (key === 'Digital Zoom Ratio') return (n / d).toFixed(2) + '×';
                if (key === 'X Resolution' || key === 'Y Resolution') return (n / d).toFixed(0) + ' DPI';
                if (key === 'Exposure Compensation') return (n / d > 0 ? '+' : '') + (n / d).toFixed(1) + ' EV';
                if (key === 'Brightness Value') return (n / d).toFixed(2);
                if (key === 'GPS Altitude') return (n / d).toFixed(1) + ' m';
                if (key === 'GPS Speed') return (n / d).toFixed(2);
                if (key === 'GPS Direction' || key === 'GPS Image Direction') return (n / d).toFixed(2) + '°';
                return n + '/' + d + ' (' + (n / d).toFixed(4) + ')';
            }
            // Array of rationals (GPS lat/lon)
            if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'object' && 'n' in raw[0]) {
                if (key.includes('Latitude') || key.includes('Longitude')) {
                    const deg = raw[0].n / raw[0].d;
                    const min = raw[1].n / raw[1].d;
                    const sec = raw[2].n / raw[2].d;
                    return deg + '° ' + min.toFixed(0) + "' " + sec.toFixed(2) + '"';
                }
                if (key === 'GPS Timestamp') {
                    const h = raw[0].n / raw[0].d, m = raw[1].n / raw[1].d, s = raw[2].n / raw[2].d;
                    return pad(h) + ':' + pad(m) + ':' + pad(s);
                }
                return raw.map(r => 'n' in r ? r.n + '/' + r.d : r).join(', ');
            }
            // Decode lookup tables
            const lookups = {
                'Orientation': { 1: 'Horizontal (Normal)', 2: 'Mirror Horizontal', 3: 'Rotate 180°', 4: 'Mirror Vertical', 5: 'Mirror Horizontal & Rotate 270°', 6: 'Rotate 90° CW', 7: 'Mirror Horizontal & Rotate 90°', 8: 'Rotate 270° CW' },
                'Metering Mode': { 0: 'Unknown', 1: 'Average', 2: 'Center Weighted', 3: 'Spot', 4: 'Multi-Spot', 5: 'Pattern', 6: 'Partial', 255: 'Other' },
                'Light Source': { 0: 'Auto', 1: 'Daylight', 2: 'Fluorescent', 3: 'Tungsten', 4: 'Flash', 9: 'Fine Weather', 10: 'Cloudy', 11: 'Shade', 12: 'Daylight Fluorescent', 13: 'Day White Fluorescent', 14: 'Cool White Fluorescent', 15: 'White Fluorescent', 17: 'Standard A', 18: 'Standard B', 19: 'Standard C', 20: 'D55', 21: 'D65', 22: 'D75', 23: 'D50', 24: 'ISO Studio Tungsten', 255: 'Other' },
                'Flash Status': { 0: 'No Flash', 1: 'Flash Fired', 5: 'Flash Fired, No Strobe Return', 7: 'Flash Fired, Strobe Return', 9: 'Flash Fired, Compulsory', 13: 'Flash Fired, Compulsory, No Strobe', 15: 'Flash Fired, Compulsory, Strobe', 16: 'No Flash, Compulsory', 24: 'No Flash, Auto', 25: 'Flash Fired, Auto', 29: 'Flash Fired, Auto, No Strobe', 31: 'Flash Fired, Auto, Strobe Return', 32: 'No Flash Function', 65: 'Flash Fired, Red-Eye Reduction', 69: 'Flash Fired, Red-Eye, No Strobe', 71: 'Flash Fired, Red-Eye, Strobe', 73: 'Flash Fired, Compulsory, Red-Eye', 77: 'Flash Fired, Compulsory, Red-Eye, No Strobe', 79: 'Flash Fired, Compulsory, Red-Eye, Strobe', 89: 'Flash Fired, Auto, Red-Eye', 93: 'Flash Fired, Auto, Red-Eye, No Strobe', 95: 'Flash Fired, Auto, Red-Eye, Strobe' },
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
                'Sensing Method': { 1: 'Not Defined', 2: 'One-chip Color Area', 3: 'Two-chip Color Area', 4: 'Three-chip Color Area', 5: 'Color Sequential Area', 7: 'Trilinear', 8: 'Color Sequential Linear' },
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

        /* ─── GPS decimal ─── */
        function gpsDecimal(dms, ref) {
            if (!Array.isArray(dms) || dms.length < 3) return null;
            const deg = dms[0].n / dms[0].d;
            const min = dms[1].n / dms[1].d;
            const sec = dms[2].n / dms[2].d;
            let d = deg + min / 60 + sec / 3600;
            if (ref === 'S' || ref === 'W') d = -d;
            return d;
        }

        /* ─── XMP Parser (regex-based, covers main fields) ─── */
        function parseXMP(xmp, result) {
            if (!xmp) return;
            result._xmp = {};
            const fields = {
                'Software Used': /<(dc:creator|xmp:CreatorTool|photoshop:History)[^>]*>([^<]+)/gi,
            };
            // Generic pattern to grab all known XMP values
            const patterns = [
                ['Software Used', /<xmp:CreatorTool>([^<]+)/i],
                ['Artist Name', /<dc:creator>[^<]*<rdf:li>([^<]+)/i],
                ['Copyright Information', /<dc:rights>[^<]*<rdf:li[^>]*>([^<]+)/i],
                ['Image Description', /<dc:description>[^<]*<rdf:li[^>]*>([^<]+)/i],
                ['Image Title', /<dc:title>[^<]*<rdf:li[^>]*>([^<]+)/i],
                ['Date Taken', /<xmp:CreateDate>([^<]+)/i],
                ['Date Modified', /<xmp:ModifyDate>([^<]+)/i],
                ['Date Digitized', /<xmp:MetadataDate>([^<]+)/i],
                ['Rating', /<xmp:Rating>([^<]+)/i],
                ['Label', /<xmp:Label>([^<]+)/i],
                ['Camera Brand', /<tiff:Make>([^<]+)/i],
                ['Camera Model', /<tiff:Model>([^<]+)/i],
                ['Lens Model', /<aux:Lens>([^<]+)/i],
                ['Lens Manufacturer', /<exifEX:LensManufacturer>([^<]+)/i],
                ['Camera Serial Number', /<aux:SerialNumber>([^<]+)/i],
                ['Lens Serial Number', /<aux:LensSerialNumber>([^<]+)/i],
                ['Firmware Version', /<aux:Firmware>([^<]+)/i],
                ['Owner Name', /<aux:OwnerName>([^<]+)/i],
                ['ISO Speed', /<exif:ISOSpeedRatings>[^<]*<rdf:li>([^<]+)/i],
                ['GPS Altitude', /<exif:GPSAltitude>([^<]+)/i],
                ['HDR Information', /<crs:HDREditMode>([^<]+)/i],
                ['Adobe Lightroom Data', /<crs:Version>([^<]+)/i],
                ['Panorama Information', /<GPano:FullPanoWidthPixels>([^<]+)/i],
                ['Noise Reduction Data', /<crs:LuminanceSmoothing>([^<]+)/i],
                ['Sharpness', /<crs:Sharpness>([^<]+)/i],
                ['Contrast', /<crs:Contrast>([^<]+)/i],
                ['Saturation', /<crs:Saturation>([^<]+)/i],
                ['Dynamic Range Data', /<crs:Exposure2012>([^<]+)/i],
                ['Export History', /<xmpMM:History/i],
                ['Photoshop Metadata', /<photoshop:DateCreated>([^<]+)/i],
                ['Edit History', /<rdf:li\s+stEvt:action="([^"]+)"/gi],
                ['Keywords/Tags', /<dc:subject>[^<]*(<rdf:li>[^<]+<\/rdf:li>)+/i],
                ['Crop Information', /<crs:HasCrop>([^<]+)/i],
                ['Rotation Information', /<tiff:Orientation>([^<]+)/i],
                ['Filter Information', /<crs:ToneCurveName>([^<]+)/i],
            ];
            for (const [key, pat] of patterns) {
                if (typeof pat.test === 'function') {
                    const m = xmp.match(pat);
                    if (m && m[1] && m[1].trim()) result._xmp[key] = m[1].trim();
                }
            }
            // Keywords multi
            const kwMatch = xmp.match(/<dc:subject>([\s\S]*?)<\/dc:subject>/i);
            if (kwMatch) {
                const tags = [...kwMatch[1].matchAll(/<rdf:li[^>]*>([^<]+)<\/rdf:li>/gi)].map(m => m[1].trim());
                if (tags.length) result._xmp['Keywords/Tags'] = tags.join(', ');
            }
            // Edit history
            const hist = [...xmp.matchAll(/stEvt:action="([^"]+)"/gi)].map(m => m[1]);
            if (hist.length) result._xmp['Edit History'] = hist.join(' → ');
            // Lightroom version
            const lrm = xmp.match(/lightroom:Version="?([^">\s]+)/i) || xmp.match(/<crs:Version>([^<]+)/i);
            if (lrm) result._xmp['Adobe Lightroom Data'] = 'Lightroom ' + lrm[1];
            // Snapseed
            if (xmp.includes('Snapseed') || xmp.includes('snapseed')) result._xmp['Snapseed Metadata'] = 'Processed with Snapseed';
            // Canva
            if (xmp.includes('Canva')) result._xmp['Canva Metadata'] = 'Created with Canva';
            // Photoshop
            if (xmp.includes('photoshop:')) result._xmp['Photoshop Metadata'] = 'Contains Photoshop XMP';
            // Panorama
            if (xmp.includes('GPano:')) result._xmp['Panorama Information'] = 'Google Photo Sphere / 360° panorama detected';
            // HDR
            if (xmp.includes('HDR') || xmp.includes('hdr')) result._xmp['HDR Information'] = 'HDR metadata present';
            // Remove empty
            Object.keys(result._xmp).forEach(k => { if (!result._xmp[k] || result._xmp[k] === '') delete result._xmp[k]; });
        }

        /* ════════════════════════════════════════════
           BUILD UI
        ════════════════════════════════════════════ */
        const CATEGORIES = [
            { id: 'all', label: 'All', icon: 'fa-solid fa-list' },
            { id: 'camera', label: 'Camera', icon: 'fa-solid fa-camera', color: '#6b3fa0' },
            { id: 'shot', label: 'Shot Settings', icon: 'fa-solid fa-aperture', color: '#2855a0' },
            { id: 'datetime', label: 'Date & Time', icon: 'fa-solid fa-clock', color: '#b8760a' },
            { id: 'image', label: 'Image', icon: 'fa-solid fa-image', color: '#3a6e50' },
            { id: 'gps', label: 'GPS', icon: 'fa-solid fa-location-dot', color: '#c0491f' },
            { id: 'edit', label: 'Editing', icon: 'fa-solid fa-wand-magic-sparkles', color: '#6b3fa0' },
            { id: 'file', label: 'File', icon: 'fa-solid fa-file', color: '#4d4035' },
        ];

        // Category assignment for each field
        const FIELD_CATS = {
            'Camera Brand': 'camera', 'Camera Model': 'camera', 'Lens Model': 'camera', 'Lens Manufacturer': 'camera',
            'Lens Serial Number': 'camera', 'Camera Serial Number': 'camera', 'Firmware Version': 'camera',
            'Owner Name': 'camera', 'Camera Owner Name': 'camera', 'Lens Info': 'camera',
            'ISO Speed': 'shot', 'Shutter Speed': 'shot', 'Exposure Time': 'shot', 'Aperture / F-Number': 'shot',
            'F-Number': 'shot', 'Exposure Compensation': 'shot', 'Exposure Mode': 'shot', 'Exposure Program': 'shot',
            'Metering Mode': 'shot', 'Brightness Value': 'shot', 'Light Source': 'shot', 'White Balance': 'shot',
            'Flash Status': 'shot', 'Scene Type': 'shot', 'Scene Capture Type': 'shot', 'Gain Control': 'shot',
            'Contrast': 'shot', 'Saturation': 'shot', 'Sharpness': 'shot', 'Digital Zoom Ratio': 'shot',
            'Focal Length': 'shot', '35mm Equivalent Focal Length': 'shot', 'Focus Distance': 'shot',
            'Max Aperture': 'shot', 'Custom Rendered': 'shot', 'Sensing Method': 'shot',
            'Date Taken': 'datetime', 'Date Modified': 'datetime', 'Date Digitized': 'datetime',
            'Timezone Information': 'datetime', 'Sub-second Timestamp': 'datetime',
            'Sub-second Date Taken': 'datetime', 'Sub-second Date Digitized': 'datetime',
            'GPS Date': 'datetime', 'GPS Timestamp': 'datetime',
            'Image Width': 'image', 'Image Height': 'image', 'X Resolution': 'image', 'Y Resolution': 'image',
            'Resolution Unit': 'image', 'Orientation': 'image', 'Color Space': 'image',
            'Image Description': 'image', 'User Comment': 'image', 'Artist Name': 'image',
            'Copyright Information': 'image', 'Software Used': 'image', 'Image ID': 'image',
            'FlashPix Version': 'image', 'Components Config': 'image', 'Compressed Bits Per Pixel': 'image',
            'GPS Latitude': 'gps', 'GPS Longitude': 'gps', 'GPS Altitude': 'gps', 'GPS Speed': 'gps',
            'GPS Direction': 'gps', 'GPS Image Direction': 'gps', 'GPS Map Datum': 'gps',
            'GPS Processing Method': 'gps', 'GPS Satellites': 'gps', 'GPS Status': 'gps',
            'GPS Latitude Ref': 'gps', 'GPS Longitude Ref': 'gps', 'GPS Altitude Ref': 'gps',
            'GPS Speed Ref': 'gps', 'GPS Direction Ref': 'gps', 'GPS Image Direction Ref': 'gps',
            'GPS Measure Mode': 'gps', 'GPS DOP': 'gps', 'GPS Version': 'gps',
            'GPS Dest Latitude': 'gps', 'GPS Dest Longitude': 'gps', 'GPS Dest Latitude Ref': 'gps',
            'GPS Dest Longitude Ref': 'gps', 'GPS Dest Bearing': 'gps', 'GPS Dest Bearing Ref': 'gps',
            'GPS Dest Distance': 'gps', 'GPS Dest Distance Ref': 'gps', 'GPS H Positioning Error': 'gps',
            'GPS Area Information': 'gps',
            'Adobe Lightroom Data': 'edit', 'Photoshop Metadata': 'edit', 'Snapseed Metadata': 'edit',
            'Canva Metadata': 'edit', 'Export History': 'edit', 'Edit History': 'edit',
            'Filter Information': 'edit', 'Crop Information': 'edit', 'Rotation Information': 'edit',
            'HDR Information': 'edit', 'Panorama Information': 'edit', 'Noise Reduction Data': 'edit',
            'Dynamic Range Data': 'edit', 'Rating': 'edit', 'Label': 'edit',
            'File Name': 'file', 'File Size': 'file', 'File Type': 'file', 'MIME Type': 'file',
            'Last Modified': 'file', 'File Source': 'file',
            // image extras
            'Image Title': 'image', 'Keywords/Tags': 'image',
            'Artist Name': 'image', 'Copyright Information': 'image',
        };

        function getCat(key) { return FIELD_CATS[key] || 'camera'; }

        // Fields to always show (even if not in EXIF, show as N/A)
        const ALWAYS_SHOW = [
            { sec: 'Camera', fields: ['Camera Brand', 'Camera Model', 'Lens Model', 'Lens Manufacturer', 'Lens Serial Number', 'Camera Serial Number', 'Firmware Version', 'Owner Name'] },
            { sec: 'Shot Settings', fields: ['ISO Speed', 'Exposure Time', 'Shutter Speed', 'Aperture / F-Number', 'Exposure Compensation', 'Exposure Program', 'Metering Mode', 'White Balance', 'Flash Status', 'Focal Length', '35mm Equivalent Focal Length', 'Focus Distance', 'Scene Capture Type', 'Gain Control', 'Contrast', 'Saturation', 'Sharpness', 'Digital Zoom Ratio'] },
            { sec: 'Date & Time', fields: ['Date Taken', 'Date Modified', 'Date Digitized', 'Sub-second Timestamp', 'Timezone Information'] },
            { sec: 'Image Info', fields: ['Image Width', 'Image Height', 'X Resolution', 'Y Resolution', 'Resolution Unit', 'Color Space', 'Orientation', 'Image Description', 'User Comment', 'Artist Name', 'Copyright Information', 'Software Used', 'Keywords/Tags', 'Image Title'] },
            { sec: 'GPS', fields: ['GPS Latitude', 'GPS Latitude Ref', 'GPS Longitude', 'GPS Longitude Ref', 'GPS Altitude', 'GPS Altitude Ref', 'GPS Speed', 'GPS Direction', 'GPS Timestamp', 'GPS Date', 'GPS Map Datum', 'GPS Processing Method', 'GPS Satellites', 'GPS Status'] },
            { sec: 'Editing Software', fields: ['Adobe Lightroom Data', 'Photoshop Metadata', 'Snapseed Metadata', 'Canva Metadata', 'Edit History', 'Export History', 'Filter Information', 'Crop Information', 'Rotation Information', 'HDR Information', 'Panorama Information', 'Noise Reduction Data', 'Dynamic Range Data'] },
            { sec: 'File Info', fields: ['File Name', 'File Size', 'File Type', 'MIME Type', 'Last Modified', 'File Source'] },
        ];

        let allRows = [];
        let activeCat = 'all';

        function buildUI(exifData, file, imgEl) {
            allRows = [];
            gpsLat = null; gpsLon = null;

            // Flatten all exif values into a lookup
            const flat = {};
            function mergeIn(obj) { if (!obj || typeof obj !== 'object') return; Object.entries(obj).forEach(([k, v]) => { if (k.startsWith('_')) return; if (v !== null && v !== undefined) flat[k] = v; }); }
            mergeIn(exifData._exif);
            mergeIn(exifData._gps);
            mergeIn(exifData._xmp);
            mergeIn(exifData._file);

            // Format GPS
            if (flat['GPS Latitude'] && flat['GPS Latitude Ref'] && flat['GPS Longitude'] && flat['GPS Longitude Ref']) {
                gpsLat = gpsDecimal(flat['GPS Latitude'], flat['GPS Latitude Ref']);
                gpsLon = gpsDecimal(flat['GPS Longitude'], flat['GPS Longitude Ref']);
            }

            // Build row list
            ALWAYS_SHOW.forEach(({ sec, fields }) => {
                fields.forEach(key => {
                    const raw = flat[key] ?? null;
                    let display = raw !== null ? fmtVal(key, raw) : null;
                    // Special GPS display
                    const isGPS = key.startsWith('GPS Lat') || key.startsWith('GPS Lon');
                    allRows.push({ key, sec, display, available: display !== null, isGPS: isGPS && display !== null, cat: getCat(key) });
                });
            });
            // Add any extra fields found in EXIF not in ALWAYS_SHOW
            Object.keys(flat).forEach(key => {
                if (!allRows.find(r => r.key === key)) {
                    const display = fmtVal(key, flat[key]);
                    if (display) allRows.push({ key, sec: 'Other', display, available: true, cat: getCat(key) });
                }
            });

            // Count per category
            const counts = { all: allRows.filter(r => r.available).length };
            CATEGORIES.slice(1).forEach(c => { counts[c.id] = allRows.filter(r => r.available && r.cat === c.id).length; });

            // Build category tabs
            const tabsEl = document.getElementById('catTabs');
            tabsEl.innerHTML = '';
            CATEGORIES.forEach(c => {
                const btn = document.createElement('button');
                btn.className = 'cat-tab' + (c.id === 'all' ? ' active' : '');
                btn.innerHTML = `<i class="${c.icon}"></i> ${c.label} <span class="tab-count">${counts[c.id] || 0}</span>`;
                btn.addEventListener('click', () => setActiveCat(c.id, btn));
                tabsEl.appendChild(btn);
            });

            const total = allRows.length, avail = allRows.filter(r => r.available).length;
            document.getElementById('panelStats').textContent = avail + ' fields found of ' + total + ' checked';

            activeCat = 'all';
            renderRows();

            // Show no-EXIF banner if applicable
            if (exifData._noExif || avail < 5) {
                const body = document.getElementById('dataBody');
                body.innerHTML = '<div class="no-exif-banner"><div class="no-exif-icon"><i class="fa-solid fa-triangle-exclamation"></i></div><div><strong style="display:block;font-weight:800;color:var(--amber);margin-bottom:4px">Limited EXIF data found</strong><span style="font-size:.82rem;color:var(--ink4);font-family:var(--font-serif)">This file type (' + file.type + ') stores minimal metadata. JPEG files contain the richest EXIF data. File info and any available data is shown below.</span></div></div>' + body.innerHTML;
            }
        }

        function setActiveCat(id, btn) {
            activeCat = id;
            document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderRows();
        }

        function filterRows() {
            renderRows();
        }

        function renderRows() {
            const q = document.getElementById('searchInput').value.toLowerCase();
            const body = document.getElementById('dataBody');
            body.innerHTML = '';

            const filtered = allRows.filter(r => {
                if (activeCat !== 'all' && r.cat !== activeCat) return false;
                if (q) {
                    const inKey = r.key.toLowerCase().includes(q);
                    const inVal = (r.display || '').toLowerCase().includes(q);
                    if (!inKey && !inVal) return false;
                }
                return true;
            });

            if (!filtered.length) {
                body.innerHTML = '<div class="empty-cat">No matching fields found</div>';
                return;
            }

            // Group by section
            const sections = {};
            filtered.forEach(r => {
                const s = r.sec || 'Other';
                if (!sections[s]) sections[s] = [];
                sections[s].push(r);
            });

            const SECTION_COLORS = {
                'Camera': '#6b3fa0', 'Shot Settings': '#2855a0', 'Date & Time': '#b8760a',
                'Image Info': '#3a6e50', 'GPS': '#c0491f', 'Editing Software': '#6b3fa0',
                'File Info': '#4d4035', 'Other': '#7a6b5e',
            };
            const SECTION_ICONS = {
                'Camera': 'fa-solid fa-camera', 'Shot Settings': 'fa-solid fa-sliders',
                'Date & Time': 'fa-solid fa-clock', 'Image Info': 'fa-solid fa-image',
                'GPS': 'fa-solid fa-location-dot', 'Editing Software': 'fa-solid fa-wand-magic-sparkles',
                'File Info': 'fa-solid fa-file', 'Other': 'fa-solid fa-tag',
            };

            Object.entries(sections).forEach(([sec, rows]) => {
                const hdr = document.createElement('div');
                hdr.className = 'section-heading';
                const color = SECTION_COLORS[sec] || '#7a6b5e';
                const icon = SECTION_ICONS[sec] || 'fa-solid fa-tag';
                hdr.innerHTML = `<div class="sh-icon" style="background:${color}"><i class="${icon}"></i></div>${sec}`;
                body.appendChild(hdr);

                rows.forEach(r => {
                    const row = document.createElement('div');
                    row.className = 'data-row';
                    const SENSITIVE = ['GPS Latitude', 'GPS Longitude', 'GPS Altitude', 'GPS Timestamp', 'GPS Date', 'Camera Serial Number', 'Lens Serial Number', 'Owner Name'];
                    const badge = SENSITIVE.includes(r.key) ? `<span class="dr-badge badge-sensitive"><i class="fa-solid fa-lock" style="font-size:.5rem"></i> Sensitive</span>` : '';
                    let valHtml = '';
                    if (!r.available) {
                        valHtml = '<span class="dr-val unknown">Not available in this file</span>';
                    } else if (r.isGPS && gpsLat && gpsLon) {
                        valHtml = `<span class="dr-val gps-val" onclick="showGPS()" title="Click to view on map"><i class="fa-solid fa-location-dot" style="margin-right:4px;font-size:.75rem"></i>${escH(r.display)}</span>`;
                    } else {
                        valHtml = `<span class="dr-val${r.key === 'Camera Model' || r.key === 'Camera Brand' ? ' highlight' : ''}">${escH(r.display)}${badge}</span>`;
                    }
                    row.innerHTML = `<div class="dr-key">${escH(r.key)}</div>${valHtml}`;
                    body.appendChild(row);
                });
            });
        }

        function escH(s) { return s ? String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '—'; }

        /* ─── GPS MAP ─── */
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

        /* ─── REMOVE EXIF ─── */
        function removeExif() {
            if (!currentBuffer) { toast('No image loaded.', 'err'); return; }
            if (currentFile.type !== 'image/jpeg' && currentFile.type !== 'image/jpg') {
                // For non-JPEG: redraw through canvas (strips all metadata)
                const img = document.getElementById('previewImg');
                const c = document.createElement('canvas');
                c.width = img.naturalWidth; c.height = img.naturalHeight;
                c.getContext('2d').drawImage(img, 0, 0);
                c.toBlob(blob => {
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'clean_' + currentFile.name;
                    a.click();
                    toast('EXIF removed and downloaded — free!', 'ok');
                }, currentFile.type, 0.95);
                return;
            }
            // JPEG: strip APP1 EXIF segments, keep image data
            const view = new DataView(currentBuffer);
            const chunks = [];
            // Keep SOI
            chunks.push(new Uint8Array(currentBuffer, 0, 2));
            let offset = 2;
            while (offset < view.byteLength - 1) {
                const marker = view.getUint16(offset);
                if (marker === 0xFFD9) { chunks.push(new Uint8Array(currentBuffer, offset, 2)); break; }
                if (marker === 0xFFDA) {// SOS — rest is image data
                    chunks.push(new Uint8Array(currentBuffer, offset));
                    break;
                }
                if ((marker & 0xFF00) !== 0xFF00) { offset++; continue; }
                const segLen = view.getUint16(offset + 2);
                // Skip APP1 (EXIF/XMP) and APP13 (IPTC/Photoshop)
                if (marker === 0xFFE1 || marker === 0xFFED) { offset += 2 + segLen; continue; }
                chunks.push(new Uint8Array(currentBuffer, offset, 2 + segLen));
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
            toast('All EXIF removed! Clean image downloaded — free.', 'ok');
        }

        /* ─── EXPORTS ─── */
        function buildExportObj() {
            const obj = {};
            allRows.forEach(r => { if (r.available) obj[r.key] = r.display; });
            return obj;
        }
        function exportJSON() {
            if (!allRows.length) { toast('No data to export.', 'err'); return; }
            const blob = new Blob([JSON.stringify(buildExportObj(), null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '_exif.json';
            a.click(); toast('JSON exported — free!', 'ok');
        }
        function exportCSV() {
            if (!allRows.length) { toast('No data to export.', 'err'); return; }
            const rows = [['Field', 'Value'], ...allRows.filter(r => r.available).map(r => [r.key, r.display || ''])];
            const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = (currentFile ? currentFile.name.replace(/\.[^.]+$/, '') : 'image') + '_exif.csv';
            a.click(); toast('CSV exported — free!', 'ok');
        }
