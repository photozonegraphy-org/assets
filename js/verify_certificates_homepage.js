const AH = 'photozonegraphy.com';
function goverify() { var id = document.getElementById('ci').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (id) window.location.href = '/certificates/verify/' + id; }
var lsStr = null, lsFr = null, lsAct = false, lsCv = null, lsCx = null;
var lsO = document.getElementById('lsO'), lsV = document.getElementById('lsv'), lsSt = document.getElementById('lsSt'), lsVP = document.getElementById('lsVP'), lsD = document.getElementById('lsDenied');
function openLS() { lsO.classList.add('active'); document.body.style.overflow = 'hidden'; startLS(); }
document.getElementById('lsClose').addEventListener('click', closeLS);
lsO.addEventListener('click', function (e) { if (e.target === lsO) closeLS(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lsO.classList.contains('active')) closeLS(); });
function closeLS() { lsO.classList.remove('active'); document.body.style.overflow = ''; stopLS(); lsVP.style.display = 'block'; lsD.style.display = 'none'; setSS(lsSt, 'scanning', 'Initialising camera…'); }
function setSS(el, c, t) { el.className = 'ss ' + c; el.textContent = t; }
function startLS() {
    lsAct = false; setSS(lsSt, 'scanning', 'Requesting camera…');
    if (!lsCv) { lsCv = document.createElement('canvas'); lsCx = lsCv.getContext('2d', { willReadFrequently: true }); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { lsVP.style.display = 'none'; lsD.style.display = 'flex'; setSS(lsSt, 'err', 'Camera not supported.'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        .then(function (s) { lsStr = s; lsV.srcObject = s; lsV.play(); lsAct = true; setSS(lsSt, 'scanning', 'Point camera at the QR code…'); lsLoop(); })
        .catch(function () { lsVP.style.display = 'none'; lsD.style.display = 'flex'; setSS(lsSt, 'err', 'Camera access denied.'); });
}
function stopLS() { lsAct = false; if (lsFr) { cancelAnimationFrame(lsFr); lsFr = null; } if (lsStr) { lsStr.getTracks().forEach(function (t) { t.stop(); }); lsStr = null; } lsV.srcObject = null; }
function lsLoop() {
    if (!lsAct) return;
    if (lsV.readyState >= 2 && lsV.videoWidth > 0) {
        lsCv.width = lsV.videoWidth; lsCv.height = lsV.videoHeight; lsCx.drawImage(lsV, 0, 0, lsCv.width, lsCv.height);
        if (typeof jsQR !== 'undefined') {
            var c = jsQR(lsCx.getImageData(0, 0, lsCv.width, lsCv.height).data, lsCv.width, lsCv.height, { inversionAttempts: 'dontInvert' });
            if (c && c.data) { handleLS(c.data); return; }
        }
    }
    lsFr = requestAnimationFrame(lsLoop);
}
function handleLS(raw) {
    lsAct = false;
    try {
        var u = new URL(raw.trim());
        if (u.hostname !== AH && u.hostname !== 'www.' + AH) throw new Error('domain');
        var id = u.searchParams.get('cert') || u.pathname.split('/').filter(Boolean).pop();
        if (!id || id === 'verify') throw new Error('noid');
        id = id.toUpperCase().replace(/[^A-Z0-9]/g, '');
        setSS(lsSt, 'ok', '✓ Found! Opening…');
        setTimeout(function () { closeLS(); window.location.href = '/certificates/verify/' + id; }, 600);
    } catch (e) {
        setSS(lsSt, 'err', e.message === 'domain' ? 'QR is not from PhotoZone Graphy.' : 'Could not read certificate ID.');
        setTimeout(function () { if (lsO.classList.contains('active')) { lsAct = true; setSS(lsSt, 'scanning', 'Point camera at the QR code…'); lsLoop(); } }, 2200);
    }
}
