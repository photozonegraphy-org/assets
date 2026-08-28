(function () {
    'use strict';
    var DOC_HOST = 'photozonegraphy.com';

    window.goauth = function () {
        var v = document.getElementById('di').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!v) return;
        window.location.href = '/docs/authenticate/' + v;
    };

    var LO = document.getElementById('lsO');
    var LV = document.getElementById('lsv');
    var LSt = document.getElementById('lsSt');
    var LVP = document.getElementById('lsVP');
    var LD = document.getElementById('lsDenied');
    var lStr = null, lFr = null, lAct = false, lCv = null, lCx = null;

    window.openLS = function () { LO.classList.add('active'); document.body.style.overflow = 'hidden'; startLS(); };
    window.closeLS = function () {
        LO.classList.remove('active');
        document.body.style.overflow = '';
        stopLS();
        LVP.style.display = 'block';
        LD.style.display = 'none';
        setLSt('scanning', 'Initialising camera…');
    };
    function setLSt(c, t) { LSt.className = 'ss ' + c; LSt.textContent = t; }

    document.getElementById('lsClose').addEventListener('click', window.closeLS);
    LO.addEventListener('click', function (e) { if (e.target === LO) window.closeLS(); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && LO.classList.contains('active')) window.closeLS();
    });

    function startLS() {
        lAct = false;
        setLSt('scanning', 'Requesting camera…');
        if (!lCv) { lCv = document.createElement('canvas'); lCx = lCv.getContext('2d', { willReadFrequently: true }); }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            LVP.style.display = 'none'; LD.style.display = 'flex';
            setLSt('err', 'Camera not supported.'); return;
        }
        navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
        })
            .then(function (s) {
                lStr = s; LV.srcObject = s; LV.play();
                lAct = true; setLSt('scanning', 'Point camera at the QR code…'); lLoop();
            })
            .catch(function () {
                LVP.style.display = 'none'; LD.style.display = 'flex';
                setLSt('err', 'Camera access denied.');
            });
    }

    function stopLS() {
        lAct = false;
        if (lFr) { cancelAnimationFrame(lFr); lFr = null; }
        if (lStr) { lStr.getTracks().forEach(function (t) { t.stop(); }); lStr = null; }
        LV.srcObject = null;
    }

    function lLoop() {
        if (!lAct) return;
        if (LV.readyState >= 2 && LV.videoWidth > 0) {
            lCv.width = LV.videoWidth; lCv.height = LV.videoHeight;
            lCx.drawImage(LV, 0, 0, lCv.width, lCv.height);
            if (typeof jsQR !== 'undefined') {
                var c = jsQR(lCx.getImageData(0, 0, lCv.width, lCv.height).data, lCv.width, lCv.height, { inversionAttempts: 'dontInvert' });
                if (c && c.data) { handleLScan(c.data); return; }
            }
        }
        lFr = requestAnimationFrame(lLoop);
    }

    function handleLScan(raw) {
        lAct = false;
        try {
            var u = new URL(raw.trim());
            if (u.hostname !== DOC_HOST && u.hostname !== 'www.' + DOC_HOST) throw new Error('domain');

            var path = u.pathname.replace(/\/+$/, '');
            var pathParts = path.split('/').filter(Boolean);
            var isDocPath = pathParts[0] === 'docs' && pathParts[1] === 'authenticate';
            if (!isDocPath) throw new Error('scope');

            var id = u.searchParams.get('doc') || pathParts[2];
            if (!id) throw new Error('noid');
            id = id.toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!id) throw new Error('noid');

            setLSt('ok', '✓ Found! Redirecting…');
            setTimeout(function () { window.closeLS(); window.location.href = '/docs/authenticate/' + id; }, 600);
        } catch (e) {
            var msg = 'Could not read a valid document ID.';
            if (e.message === 'domain') msg = 'QR is not from PhotoZone Graphy.';
            else if (e.message === 'scope') msg = 'This QR is not a document verification code.';
            setLSt('err', msg);
            setTimeout(function () {
                if (LO.classList.contains('active')) { lAct = true; setLSt('scanning', 'Point camera at the QR code…'); lLoop(); }
            }, 2200);
        }
    }
})();
