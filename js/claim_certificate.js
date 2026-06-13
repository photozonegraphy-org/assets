        var API = "https://script.google.com/macros/s/AKfycbzlFtWudJlXxGLQfeBqm33aGRGPLsQpCHwjuelcPbnygx395ATDW_Podxw0f6O4xvRc/exec";

        async function verify() {
            var email = document.getElementById('email').value.trim();
            var certId = document.getElementById('certId').value.trim();
            if (!email || !certId) { setError('Please fill in both your email address and Certificate ID.'); return; }

            openModal('loadingModal');

            var url = API
                + '?email=' + encodeURIComponent(email)
                + '&certificateId=' + encodeURIComponent(certId);

            try {
                var response = await fetch(url, {
                    method: 'GET',
                    redirect: 'follow'
                });

                if (!response.ok) throw new Error('HTTP ' + response.status);

                var res = await response.json();
                closeModal('loadingModal');

                if (res.success) setFound(res.data, res.message);
                else setError(res.error || 'Certificate not found. Please double-check your details.');

            } catch (err) {
                closeModal('loadingModal');
                setError('Connection error: ' + err.message + '. Please try again.');
            }
        }

        function setFound(data, msg) {
            const name = data.ownerName || data.name || 'Certificate Owner';
            const id = data.certificateId || '';
            const url = data.downloadUrl || data.viewUrl || '#';
            document.getElementById('resultArea').innerHTML =
                '<div class="cert-result show">' +
                '<div class="success-strip">' +
                '<div class="s-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg></div>' +
                '<div class="s-body">' +
                '<p>' + esc(msg || 'Certificate found') + '</p>' +
                '<strong>' + esc(name) + '</strong>' +
                '<small>ID: ' + esc(id) + '</small>' +
                '</div>' +
                '</div>' +
                '<button class="btn-dl" onclick="dlCert(\'' + escA(url) + '\')" type="button">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill="currentColor"/></svg>' +
                'Download certificate' +
                '</button>' +
                '</div>';
        }

        function setError(msg) {
            document.getElementById('resultArea').innerHTML =
                '<div class="error-strip" role="alert">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>' +
                '<span>' + esc(msg) + '</span>' +
                '</div>';
        }

        function dlCert(url) {
            openModal('downloadModal');
            var fill = document.getElementById('dlFill');
            fill.style.width = '0%';
            setTimeout(function () { fill.style.width = '80%'; }, 60);
            setTimeout(function () {
                fill.style.width = '100%';
                if (url && url !== '#') window.open(url, '_blank', 'noopener');
                setTimeout(function () { closeModal('downloadModal'); }, 900);
            }, 1900);
        }

        function closeDlModal() { closeModal('downloadModal'); }

        function openModal(id) { document.getElementById(id).classList.add('open'); }
        function closeModal(id) { document.getElementById(id).classList.remove('open'); }

        document.getElementById('downloadModal').addEventListener('click', function (e) {
            if (e.target === this) closeModal('downloadModal');
        });

        document.addEventListener('DOMContentLoaded', function () {
            ['email', 'certId'].forEach(function (id) {
                document.getElementById(id).addEventListener('keydown', function (e) {
                    if (e.key === 'Enter') verify();
                });
            });
            fetchStats();
            setInterval(function () { if (!document.hidden) fetchStats(); }, 30 * 60 * 1000);
        });

        var SURL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSpZad5P5YkjubitrllbK1lE_VyhyWfICIhYtZjvGSDmkt8idDtqpWeDSF4HweoDOptlA0DgOENev6E/pub?gid=0&single=true&output=csv';
        var CK = 'pz2_s', CT = 'pz2_t', CH = 'pz2_h', TTL = 30 * 60 * 1000;

        async function sha256(t) {
            var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
            return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        }

        function parseCSV(csv) {
            var m = {};
            csv.trim().split('\n').forEach(function (row) {
                var c = row.split(',').map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
                if (c.length >= 2) { var v = parseInt(c[1], 10); if (!isNaN(v)) m[c[0]] = v; }
            });
            return { 'Certificates Issued': m['Certificates Issued'] || 130, 'Jurors': m['Jurors'] || 6 };
        }

        function animNum(el, target) {
            if (!el || !target) return;
            if (el._t) clearInterval(el._t);
            var cur = 0, step = target / 50;
            el._t = setInterval(function () {
                cur += step;
                if (cur >= target) { el.textContent = target.toLocaleString(); clearInterval(el._t); }
                else el.textContent = Math.floor(cur).toLocaleString();
            }, 20);
        }

        function applyStats(d) {
            if (!d) return;
            animNum(document.getElementById('certificates-num'), d['Certificates Issued']);
            animNum(document.getElementById('jury-num'), d['Jurors']);
        }

        async function fetchStats() {
            var now = Date.now(), ts = localStorage.getItem(CT), cached = localStorage.getItem(CK);
            if (cached && ts && (now - parseInt(ts)) < TTL) { applyStats(JSON.parse(cached)); return; }
            try {
                var r = await fetch(SURL, { mode: 'cors', cache: 'no-cache' });
                if (!r.ok) throw new Error();
                var csv = await r.text(), hash = await sha256(csv), prev = localStorage.getItem(CH), stats;
                if (prev === hash && cached) stats = JSON.parse(cached);
                else { stats = parseCSV(csv); localStorage.setItem(CK, JSON.stringify(stats)); localStorage.setItem(CH, hash); }
                localStorage.setItem(CT, now.toString());
                applyStats(stats);
            } catch (e) {
                var c = localStorage.getItem(CK); if (c) applyStats(JSON.parse(c));
            }
        }

        function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
        function escA(s) { return String(s).replace(/'/g, '&#39;').replace(/"/g, '&quot;'); }
