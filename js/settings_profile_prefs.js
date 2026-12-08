/* settings_profile_prefs.js  -  followers/following privacy switch and the Pro/Max "Profile style" card on the Settings page.
   Upload to the CDN as  js/settings_profile_prefs.js  and load it after settings.js (see the instructions). Uses CFG.csrf from settings.js. */
(function () {
    'use strict';
    function csrf() { try { if (typeof CFG !== 'undefined' && CFG.csrf) return CFG.csrf; } catch (e) { } var i = document.querySelector('input[name=csrf_token]'); return i ? i.value : ''; }
    function say(msg, type) { if (typeof toast === 'function') { try { toast(msg, type || 'success'); return; } catch (e) { } } var m = document.getElementById('psMsg'); if (m) m.textContent = msg; }
    function save(body) {
        body.csrf_token = csrf();
        return fetch('/update_profile_prefs', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected answer from the server.' }; }); });
    }

    /* followers / following lists: public or private */
    document.addEventListener('change', function (e) {
        var el = e.target; if (!el.matches || !el.matches('[data-pref="follow_list_public"]')) return;
        save({ follow_list_public: el.checked ? 1 : 0 }).then(function (r) {
            if (!r.success) { el.checked = !el.checked; say(r.error || 'Could not save that.', 'error'); } else say(el.checked ? 'Your lists are public.' : 'Your lists are private.');
        }).catch(function () { el.checked = !el.checked; say('Network error.', 'error'); });
    });

    /* profile style */
    var box = document.getElementById('profileStyle'); if (!box) return;
    var acc = document.getElementById('psAccent'), custom = document.getElementById('psAccentCustom'), st = document.getElementById('psStatus'), stc = document.getElementById('psStatusCustom');
    function setAcc(c) { acc.setAttribute('data-value', c); acc.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-c').toLowerCase() === c.toLowerCase())); }); if (custom) custom.value = c; }
    acc.addEventListener('click', function (e) { var b = e.target.closest('button[data-c]'); if (b) setAcc(b.getAttribute('data-c')); });
    if (custom) custom.addEventListener('input', function () { setAcc(custom.value); });
    if (st && stc) st.addEventListener('change', function () { stc.style.display = st.value === '__custom' ? '' : 'none'; if (st.value === '__custom') stc.focus(); });
    /* name font preview (premium fonts load only when picked) */
    var ff = document.getElementById('psFont'), fpn = document.getElementById('psFontPrevN'), fpa = document.getElementById('psFontPrevA'), fp = fpn, loadedG = {};
    function fontPrev() {
        if (!ff || !fp) return; var o = ff.options[ff.selectedIndex], st = o.getAttribute('data-stack') || '', g = o.getAttribute('data-g') || '';
        fpn.style.fontFamily = st || ''; fpn.style.fontWeight = st ? '600' : '800'; if (fpa) fpa.style.fontFamily = st || '';
        if (g && !loadedG[g]) { loadedG[g] = 1; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.photozonegraphy.com/css/fonts/' + decodeURIComponent(g.split(':')[0]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.css'; document.head.appendChild(l); }
    }
    if (ff) { ff.addEventListener('change', fontPrev); fontPrev(); }
    function collect() {
        var o = { accent: acc.getAttribute('data-value') };
        box.querySelectorAll('[data-ps]').forEach(function (el) { if (el.disabled) return; o[el.getAttribute('data-ps')] = el.value; });
        if (o.status === '__custom') o.status = stc ? stc.value : '';
        return o;
    }
    document.getElementById('psSave').addEventListener('click', function () {
        var b = this; b.disabled = true;
        save({ style: collect() }).then(function (r) { b.disabled = false; say(r.success ? 'Profile style saved.' : (r.error || 'Could not save.'), r.success ? 'success' : 'error'); })
            .catch(function () { b.disabled = false; say('Network error.', 'error'); });
    });
    document.getElementById('psReset').addEventListener('click', function () {
        if (!confirm('Go back to the standard look?')) return;
        save({ style: {} }).then(function (r) { if (r.success) { say('Profile style reset.'); setTimeout(function () { location.reload(); }, 600); } else say(r.error || 'Could not reset.', 'error'); });
    });
})();