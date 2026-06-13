(function () {
    'use strict';
    document.getElementById('shareFb').href =
        'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(PAGE_URL);
    document.getElementById('shareWa').href =
        'https://wa.me/?text=' + encodeURIComponent(
            'I just got a ' + CD.type + ' from PhotoZone Graphy for "' + CD.event + '"! Verify it here: ' + PAGE_URL
        );
    document.getElementById('shareNative').addEventListener('click', function () {
        var shareData = {
            title: 'PhotoZone Graphy Certificate',
            text: CD.name + ' — ' + CD.type + ' for "' + CD.event + '"',
            url: PAGE_URL
        };
        if (navigator.share) {
            navigator.share(shareData).catch(function () { });
        } else {
            copyText(PAGE_URL);
            toast('Link copied — sharing not available on this browser/device.');
        }
    });
    document.getElementById('copyLink').addEventListener('click', function () {
        copyText(PAGE_URL, function () { toast('Link copied!'); });
    });

    var _t = document.getElementById('toast'), _tt;
    function toast(m) {
        _t.textContent = m;
        _t.classList.add('show');
        clearTimeout(_tt);
        _tt = setTimeout(function () { _t.classList.remove('show'); }, 2800);
    }

    function copyText(text, cb) {
        function fb() {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;top:-9999px';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); if (cb) cb(); }
            catch (e) { prompt('Copy:', text); }
            document.body.removeChild(ta);
        }
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { if (cb) cb(); }).catch(fb);
        else fb();
    }

    if ('IntersectionObserver' in window) {
        var ro = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('vis'); ro.unobserve(e.target); }
            });
        }, { threshold: 0.04 });
        document.querySelectorAll('[data-r]').forEach(function (el) { ro.observe(el); });
    } else {
        document.querySelectorAll('[data-r]').forEach(function (el) { el.classList.add('vis'); });
    }
    var SO = document.getElementById('scanOv');
    var SV = document.getElementById('sv');
    var SS = document.getElementById('scanSt');
    var SVP = document.getElementById('scanVP');
    var SD = document.getElementById('scanDenied');
    var sStr = null, sFr = null, sAct = false, sCv = null, sCx = null;
    function openScanner() { SO.classList.add('active'); document.body.style.overflow = 'hidden'; startScan(); }
    function closeScanner() {
        SO.classList.remove('active');
        document.body.style.overflow = '';
        stopScan();
        SVP.style.display = 'block';
        SD.style.display = 'none';
        setSS('scanning', 'Initialising camera…');
    }
    function setSS(c, t) { SS.className = 'ss ' + c; SS.textContent = t; }

    document.getElementById('scanQrBtn').addEventListener('click', openScanner);
    document.getElementById('scanClose').addEventListener('click', closeScanner);
    SO.addEventListener('click', function (e) { if (e.target === SO) closeScanner(); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && SO.classList.contains('active')) closeScanner();
    });

    function startScan() {
        sAct = false;
        setSS('scanning', 'Requesting camera…');
        if (!sCv) { sCv = document.createElement('canvas'); sCx = sCv.getContext('2d', { willReadFrequently: true }); }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            SVP.style.display = 'none'; SD.style.display = 'flex';
            setSS('err', 'Camera not supported.'); return;
        }
        navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
        })
            .then(function (s) {
                sStr = s; SV.srcObject = s; SV.play();
                sAct = true; setSS('scanning', 'Point camera at the QR code…'); sLoop();
            })
            .catch(function () {
                SVP.style.display = 'none'; SD.style.display = 'flex';
                setSS('err', 'Camera access denied.');
            });
    }

    function stopScan() {
        sAct = false;
        if (sFr) { cancelAnimationFrame(sFr); sFr = null; }
        if (sStr) { sStr.getTracks().forEach(function (t) { t.stop(); }); sStr = null; }
        SV.srcObject = null;
    }

    function sLoop() {
        if (!sAct) return;
        if (SV.readyState >= 2 && SV.videoWidth > 0) {
            sCv.width = SV.videoWidth; sCv.height = SV.videoHeight;
            sCx.drawImage(SV, 0, 0, sCv.width, sCv.height);
            if (typeof jsQR !== 'undefined') {
                var c = jsQR(sCx.getImageData(0, 0, sCv.width, sCv.height).data, sCv.width, sCv.height, { inversionAttempts: 'dontInvert' });
                if (c && c.data) { handleScan(c.data); return; }
            }
        }
        sFr = requestAnimationFrame(sLoop);
    }

    function handleScan(raw) {
        sAct = false;
        try {
            var u = new URL(raw.trim());
            if (u.hostname !== CERT_HOST && u.hostname !== 'www.' + CERT_HOST) throw new Error('domain');
            var id = u.searchParams.get('cert') || u.pathname.split('/').filter(Boolean).pop();
            if (!id || id === 'verify' || id === 'verify.php') throw new Error('noid');
            id = id.toUpperCase().replace(/[^A-Z0-9]/g, '');
            setSS('ok', '✓ Found! Redirecting…');
            setTimeout(function () { closeScanner(); window.location.href = '/certificates/verify/' + id; }, 600);
        } catch (e) {
            setSS('err', e.message === 'domain' ? 'QR is not from PhotoZone Graphy.' : 'Could not read certificate ID.');
            setTimeout(function () {
                if (SO.classList.contains('active')) { sAct = true; setSS('scanning', 'Point camera at the QR code…'); sLoop(); }
            }, 2200);
        }
    }
    var LO = document.getElementById('loadOv');
    var LS = document.getElementById('loadSub');
    var PB = document.getElementById('progBar');
    var PP = document.getElementById('progPct');

    function prog(pct, msg) {
        PB.style.width = pct + '%';
        PP.textContent = pct + '%';
        if (msg) LS.textContent = msg;
    }

    function ab64(buf) {
        var b = '', u = new Uint8Array(buf), chunk = 1024;
        for (var i = 0; i < u.byteLength; i += chunk)
            b += String.fromCharCode.apply(null, u.subarray(i, Math.min(i + chunk, u.byteLength)));
        return btoa(b);
    }

    function img64(url) {
        return new Promise(function (res, rej) {
            var img = new Image(); img.crossOrigin = 'Anonymous';
            img.onload = function () {
                var c = document.createElement('canvas');
                c.width = img.width; c.height = img.height;
                c.getContext('2d').drawImage(img, 0, 0);
                res(c.toDataURL('image/png'));
            };
            img.onerror = rej;
            img.src = url + '?t=' + Date.now();
        });
    }

    function makeQRpdf(text, sz) {
        return new Promise(function (res, rej) {
            try {
                var qr = qrcode(0, 'M'); qr.addData(text); qr.make();
                var mod = qr.getModuleCount(), cell = Math.floor((sz || 160) / mod);
                var cv = document.createElement('canvas'); cv.width = cv.height = cell * mod;
                var ctx = cv.getContext('2d');
                ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
                ctx.fillStyle = '#003366';
                for (var r = 0; r < mod; r++)
                    for (var c = 0; c < mod; c++)
                        if (qr.isDark(r, c)) ctx.fillRect(c * cell, r * cell, cell, cell);
                res(cv.toDataURL('image/png'));
            } catch (e) {
                if (typeof QRCode !== 'undefined') {
                    var cv2 = document.createElement('canvas');
                    QRCode.toCanvas(cv2, text, { width: sz || 160, margin: 2, color: { dark: '#003366', light: '#ffffff' } },
                        function (err) { err ? rej(err) : res(cv2.toDataURL('image/png')); });
                } else rej(e);
            }
        });
    }

    function loadFonts() {
        var b = 'https://cdn.jsdelivr.net/npm/@canvas-fonts/times-new-roman@1.0.4/';
        return Promise.all([
            fetch(b + 'Times%20New%20Roman.ttf').then(function (r) { return r.arrayBuffer(); }),
            fetch(b + 'Times%20New%20Roman%20Bold.ttf').then(function (r) { return r.arrayBuffer(); }),
            fetch(b + 'Times%20New%20Roman%20Italic.ttf').then(function (r) { return r.arrayBuffer(); })
        ]).then(function (a) { return { r: a[0], b: a[1], i: a[2] }; });
    }

    document.getElementById('downloadPdf').addEventListener('click', genPDF);

    function genPDF() {
        if (typeof window.jspdf === 'undefined') { toast('PDF library not ready. Refresh and try again.'); return; }
        LO.classList.add('active'); prog(0, 'Starting…');

        var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
        var pw = doc.internal.pageSize.getWidth();
        var ph = doc.internal.pageSize.getHeight();
        var mg = 70, uw = pw - mg * 2;
        var certID = CD.cert_id;
        var verURL = 'https://photozonegraphy.com/certificates/verify/' + certID;

        prog(5, 'Loading fonts…');
        loadFonts().then(function (f) {
            prog(26, 'Registering fonts…');
            try {
                doc.addFileToVFS('Times-New-Roman-Regular.ttf', ab64(f.r)); doc.addFont('Times-New-Roman-Regular.ttf', 'TimesNewRoman', 'normal');
                doc.addFileToVFS('Times-New-Roman-Bold.ttf', ab64(f.b)); doc.addFont('Times-New-Roman-Bold.ttf', 'TimesNewRoman', 'bold');
                doc.addFileToVFS('Times-New-Roman-Italic.ttf', ab64(f.i)); doc.addFont('Times-New-Roman-Italic.ttf', 'TimesNewRoman', 'italic');
            } catch (fe) { console.warn('Font reg:', fe); }
            return true;
        }).catch(function () { prog(26, 'Fonts unavailable…'); return false; })

            .then(function () {
                prog(36, 'Building layout…');
                doc.setFillColor(235, 245, 255); doc.rect(0, 0, pw, ph, 'F');
                doc.setFillColor(220, 235, 255); doc.rect(0, 0, pw, 120, 'F');
                doc.setFillColor(210, 225, 250); doc.rect(0, ph - 120, pw, 120, 'F');
                var pm = 30, pr = 25;
                doc.setFillColor(255, 255, 255); doc.roundedRect(pm, pm, pw - pm * 2, ph - pm * 2, pr, pr, 'F');
                doc.setDrawColor(180, 200, 230); doc.setLineWidth(1.5); doc.roundedRect(pm, pm, pw - pm * 2, ph - pm * 2, pr, pr);
                doc.setFillColor(200, 220, 255);
                doc.triangle(pm, pm, pm + 80, pm, pm, pm + 80, 'F');
                doc.triangle(pw - pm, pm, pw - pm - 80, pm, pw - pm, pm + 80, 'F');
                doc.triangle(pm, ph - pm, pm, ph - pm - 80, pm + 80, ph - pm, 'F');
                doc.triangle(pw - pm, ph - pm, pw - pm - 80, ph - pm, pw - pm, ph - pm - 80, 'F');
                doc.setFont('TimesNewRoman', 'bold'); doc.setFontSize(32); doc.setTextColor(0, 51, 102);
                doc.text('PhotoZone Graphy', mg, mg + 35);
                doc.setFont('TimesNewRoman', 'normal'); doc.setFontSize(18); doc.setTextColor(70, 70, 180);
                doc.text('Official Certificate Authenticity Confirmation Document', mg, mg + 65);
                doc.setFont('TimesNewRoman', 'normal'); doc.setFontSize(13); doc.setTextColor(20, 20, 20);
                var mainText =
                    'This is to formally verify that ' + CD.name + ' from ' + CD.nationality +
                    ' has been recognized for their valuable contribution to the event "' + CD.event +
                    '", hosted by PhotoZone Graphy.\n\n' +
                    'During their involvement, they demonstrated exceptional enthusiasm, creativity, and dedication. ' +
                    'Their participation and efforts have positively impacted the PhotoZone Graphy community, reflecting ' +
                    'strong engagement in collaboration, learning, and creative development in photography.\n\n' +
                    'We sincerely appreciate their contributions and believe they have the potential to continue making ' +
                    'meaningful impacts in photography, contests, community initiatives, and creative projects.\n\n';

                var detailsText =
                    'Issued to: ' + CD.name + '\n' +
                    'Country: ' + CD.nationality + '\n' +
                    'Certificate ID: ' + certID + '\n' +
                    'Event: ' + CD.event + '\n' +
                    'Certificate Type: ' + CD.type + '\n' +
                    'Issued by: ' + CD.issuer + '\n' +
                    'Issued on: ' + CD.date + '\n\n' +
                    'Note:\n' +
                    'This document serves as a verified confirmation copy and is intended for recognition purposes. ' +
                    'It is not the original certificate.\n\n' +
                    'For independent verification of this recognition, please Scan the QR Code or visit:\n' +
                    'https://photozonegraphy.com/certificates/verify\n' +
                    'and enter the Certificate ID provided above.\n\n';

                var splitMain = doc.splitTextToSize(mainText, uw);
                doc.text(splitMain, mg, mg + 100);
                doc.setTextColor(80, 30, 30);
                var splitDetails = doc.splitTextToSize(detailsText, uw);
                var detailsY = mg + 100 + splitMain.length * 15;
                doc.text(splitDetails, mg, detailsY);

                prog(46, 'Text placed…');
                prog(50, 'Generating QR code…');
                return makeQRpdf(verURL, 150);
            })

            .then(function (qi) {
                prog(64, 'QR placed…');
                var qsz = 100, qx = mg + 20, qy = ph - mg - 160;
                doc.addImage(qi, 'PNG', qx, qy, qsz, qsz);
                doc.setFont('TimesNewRoman', 'bold'); doc.setFontSize(9); doc.setTextColor(0, 51, 102);
                doc.text('VERIFICATION QR CODE', qx - 3, qy - 3);
                doc.setFont('TimesNewRoman', 'italic'); doc.setFontSize(8); doc.setTextColor(100, 100, 100);
                doc.text('Scan with any QR Scanner', qx + 7, qy + qsz + 12);
                prog(70, 'Loading signature…');
                return img64(SIGN_URL);
            })

            .then(function (si) {
                prog(88, 'Signature placed…');
                var iw = 120, ih = 50, sx = pw - mg - iw - 40, sy = ph - mg - ih - 30;
                doc.addImage(si, 'PNG', sx, sy, iw, ih);
                doc.setFont('TimesNewRoman', 'normal'); doc.setFontSize(11); doc.setTextColor(20, 20, 60);
                doc.text('Istiak Ahmed Mozumder', sx + (iw / 2) - 50, sy + ih + 10);
                doc.text('Founder & Director, PhotoZone Graphy', sx + (iw / 2) - 80, sy + ih + 24);
            })

            .catch(function (e) {
                console.warn('Signature step:', e);
                try {
                    var sx = pw - mg - 160, sy = ph - mg - 60;
                    doc.setFont('TimesNewRoman', 'italic'); doc.setFontSize(28); doc.setTextColor(30, 30, 80);
                    doc.text('Istiak', sx, sy);
                    doc.setFont('TimesNewRoman', 'normal'); doc.setFontSize(11); doc.setTextColor(20, 20, 60);
                    doc.text('Istiak Ahmed Mozumder', sx, sy + 20);
                    doc.text('Founder, PhotoZone Graphy', sx, sy + 34);
                } catch (_) { }
            })

            .then(function () {
                prog(96, 'Saving…');
                return new Promise(function (res) {
                    setTimeout(function () {
                        doc.save('PhotoZone_Graphy_Authenticity_Copy_for-' +
                            CD.name.replace(/[^a-zA-Z0-9 ]/g, '_') + '_' + certID + '.pdf');
                        res();
                    }, 200);
                });
            })

            .then(function () {
                prog(100, 'Done!');
                setTimeout(function () { LO.classList.remove('active'); toast('PDF generated successfully!'); }, 500);
            })

            .catch(function (err) {
                console.error('PDF failed:', err);
                LO.classList.remove('active'); toast('Error generating PDF. Please try again.');
            });
    }

})();
