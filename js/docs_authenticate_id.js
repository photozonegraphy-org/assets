(function () {
    'use strict';

    var copyLinkBtn = document.getElementById('copyLink');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', function () {
            var btn = this;
            copyText(PAGE_URL, function () {
                toast('Verification link copied!');
                flashCopied(btn);
            });
        });
    }

    var copyIdBtn = document.getElementById('copyDocIdBtn');
    if (copyIdBtn) {
        copyIdBtn.addEventListener('click', function () {
            var btn = this;
            var val = btn.getAttribute('data-copy') || '';
            copyText(val, function () {
                toast('Document ID copied!');
                flashCopied(btn);
            });
        });
    }

    function flashCopied(btn) {
        var icon = btn.querySelector('i');
        var label = btn.querySelector('span');
        var origIconClass = icon ? icon.className : null;
        var origLabel = label ? label.textContent : null;
        btn.classList.add('copied');
        if (icon) icon.className = 'fa-solid fa-check';
        if (label) label.textContent = 'Copied!';
        setTimeout(function () {
            btn.classList.remove('copied');
            if (icon && origIconClass) icon.className = origIconClass;
            if (label && origLabel) label.textContent = origLabel;
        }, 1600);
    }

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

    /* ── QR SCANNER — scoped strictly to /docs/authenticate/ links.
       A QR encoding a certificate URL, a profile URL, or any other
       photozonegraphy.com path is deliberately rejected here even though
       the domain matches, since this scanner must only ever open documents. */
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
            if (u.hostname !== DOC_HOST && u.hostname !== 'www.' + DOC_HOST) throw new Error('domain');

            // Must be a /docs/authenticate/ path specifically — reject
            // certificate links, profile links, or any other section even
            // though they share the same domain.
            var path = u.pathname.replace(/\/+$/, ''); // strip trailing slash
            var pathParts = path.split('/').filter(Boolean);
            var isDocPath = pathParts[0] === 'docs' && pathParts[1] === 'authenticate';
            if (!isDocPath) throw new Error('scope');

            var id = u.searchParams.get('doc') || pathParts[2];
            if (!id) throw new Error('noid');
            id = id.toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!id) throw new Error('noid');

            setSS('ok', '✓ Found! Redirecting…');
            setTimeout(function () { closeScanner(); window.location.href = '/docs/authenticate/' + id; }, 600);
        } catch (e) {
            var msg = 'Could not read a valid document ID.';
            if (e.message === 'domain') msg = 'QR is not from PhotoZone Graphy.';
            else if (e.message === 'scope') msg = 'This QR is not a document verification code.';
            setSS('err', msg);
            setTimeout(function () {
                if (SO.classList.contains('active')) { sAct = true; setSS('scanning', 'Point camera at the QR code…'); sLoop(); }
            }, 2200);
        }
    }
})();
