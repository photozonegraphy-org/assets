/* =====================================================================
   PhotoZone Graphy — profile page script (profile_v3.js)
   Reads window.CFG (set by profile.php). Plain JavaScript, no libraries (the QR code library loads only when Share is opened).
   Windows follow the lifecycle of the login / profile-setup windows: fade + slide in, page scroll lock, focus on the card, Esc,
   Tab stays inside, click outside closes, focus returns to the button that opened it.
   Upload to the CDN as  js/profile_v3.js
   ===================================================================== */
(function () {
    'use strict';
    var CFG = window.CFG || {};
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    if (!window.esc) window.esc = esc;

    /* toast(message, isError, {label, fn}) : the optional third argument adds a text button (Undo) beside the message and keeps the toast a little longer */
    function toast(msg, isErr, act) {
        var box = $('#pvToasts'); if (!box) return;
        var t = document.createElement('div'); t.className = 'pv-toast' + (isErr ? ' is-err' : '') + (act ? ' has-act' : '');
        var m = document.createElement('span'); m.textContent = msg; t.appendChild(m);
        var tm = setTimeout(function () { t.remove(); }, act ? 7000 : 3200);
        if (act) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'pv-toast-act'; b.textContent = act.label || 'Undo';
            b.addEventListener('click', function () { clearTimeout(tm); t.remove(); act.fn(); });
            t.appendChild(b);
        }
        box.appendChild(t);
    }
    if (!window.toast) window.toast = function (m, type) { toast(m, type === 'error'); };

    function post(url, body) {
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Unexpected answer from the server.' }; }); });
    }
    function getJson(url) { return fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }); }
    function fmt(n) {
        n = +n || 0;
        if (n < 1000) return String(n);
        var u = n >= 1e6 ? [1e6, 'M'] : [1e3, 'k'], v = n / u[0];
        return (v < 10 ? Math.floor(v * 100) / 100 : v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)) + u[1];
    }
    function loginUrl() { return CFG.loginUrl || '/auth/login'; }

    /* ------------------------------------------------------------ windows */
    var openStack = [], lastFocus = null, FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]):not(.pv-hp), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    function lockBody() { document.body.classList.toggle('pv-lock', openStack.length > 0 || viewerOpen); }
    function openModal(id) {
        var m = document.getElementById(id); if (!m || openStack.indexOf(m) > -1) return;
        if (!openStack.length) lastFocus = document.activeElement;
        m.hidden = false; openStack.push(m); lockBody();
        requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('pv-in'); }); });
        var card = m.querySelector('.pv-sheet');
        setTimeout(function () {
            var f = m.querySelector('textarea, input[type=text], input[type=url]'); if (!f && card) f = card;
            try { (f || m).focus({ preventScroll: true }); } catch (e) { }
        }, 60);
    }
    function closeModal(m) {
        if (!m || m.hidden || !openStack.length) return;
        openStack = openStack.filter(function (x) { return x !== m; });
        m.classList.remove('pv-in'); lockBody();
        setTimeout(function () { if (!m.classList.contains('pv-in')) m.hidden = true; }, 280);
        if (!openStack.length && lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
    }
    document.addEventListener('click', function (e) {
        var o = e.target.closest('[data-open]');
        if (o) { e.preventDefault(); var id = o.getAttribute('data-open'); closeMenu(); openModal(id); if (id === 'pvShare') prepShare(); return; }
        var c = e.target.closest('[data-close]'); if (c) { closeModal(c.closest('.pv-modal')); return; }
        if (e.target.classList && e.target.classList.contains('pv-modal')) closeModal(e.target);
        if (!e.target.closest('.pv-more')) closeMenu(); else if (e.target.closest('#pvMenu button')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            if (openStack.length) { closeModal(openStack[openStack.length - 1]); closeMenu(); return; }
            if (viewerOpen) { closeViewer(true); return; }
            closeMenu();
        }
        if (e.key === 'Tab' && openStack.length) {        // Tab stays inside the open window
            var top = openStack[openStack.length - 1], f = $$(FOCUSABLE, top).filter(function (x) { return x.offsetParent !== null; });
            if (!f.length) { e.preventDefault(); return; }
            var first = f[0], last = f[f.length - 1], act = document.activeElement;
            if (e.shiftKey && (act === first || !top.contains(act) || act.classList.contains('pv-sheet'))) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (act === last || !top.contains(act))) { e.preventDefault(); first.focus(); }
        }
        if (viewerOpen && !openStack.length && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) {
            if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
        }
    });

    /* ------------------------------------------------------------ more menu */
    var moreBtn = $('#pvMoreBtn'), menu = $('#pvMenu');
    function closeMenu() { if (menu && !menu.hidden) { menu.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); } }
    if (moreBtn) moreBtn.addEventListener('click', function (e) { e.stopPropagation(); var open = menu.hidden; menu.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open)); });

    /* ------------------------------------------------------------ bio */
    var bioMore = $('#pvBioMore');
    if (bioMore) bioMore.addEventListener('click', function () { var b = $('#pvBio'), on = b.classList.toggle('is-clamped'); bioMore.textContent = on ? 'Read more' : 'Show less'; bioMore.setAttribute('aria-expanded', String(!on)); });

    /* ------------------------------------------------------------ follow */
    var followBtn = $('#pvFollow'), followers = +CFG.followers || 0;
    if (followBtn && followBtn.tagName === 'BUTTON') followBtn.addEventListener('click', function () {
        var was = followBtn.classList.contains('is-following'), action = was ? 'unfollow' : 'follow';
        var setF = function (on) { followBtn.classList.toggle('is-following', on); followBtn.classList.toggle('pv-btn-primary', !on); followBtn.setAttribute('aria-pressed', String(on)); };
        setF(!was); followBtn.disabled = true;
        setFollowers(followers + (was ? -1 : 1));
        post('follow_action', { user_id: CFG.profileUid, action: action }).then(function (r) {
            followBtn.disabled = false;
            if (!r.success) { setF(was); setFollowers(followers + (was ? 1 : -1)); toast(r.error || 'Could not update follow', true); return; }
            if (typeof r.followers_count === 'number') setFollowers(r.followers_count);
        }).catch(function () { followBtn.disabled = false; setF(was); setFollowers(followers + (was ? 1 : -1)); toast('Network error', true); });
    });
    function setFollowers(n) { followers = Math.max(0, n); var el = $('#stat-followers'); if (el) el.textContent = fmt(followers); }

    /* ------------------------------------------------------------ followers / following list (signed-in members only, loaded a page at a time) */
    var tierIcon = function (t, v) {
        return (v ? '<span class="pv-ti pv-ti-ver" title="Verified"><svg viewBox="0 0 24 24"><path fill="#1d9bf0" d="M12 1.6l2.6 1.7 3.1-.2 1.3 2.8 2.7 1.6-.5 3.1 1.4 2.8-2 2.3.1 3.1-3 .9-1.8 2.6-2.9-1L9 22.6l-1.8-2.6-3-.9.1-3.1-2-2.3 1.4-2.8-.5-3.1 2.7-1.6 1.3-2.8 3.1.2z"/><path fill="#fff" d="M10.6 15.8l-3.1-3.1 1.3-1.3 1.8 1.8 4.7-4.7 1.3 1.3z"/></svg></span>' : '') +
            (t === 'plus' ? '<span class="pv-ti pv-ti-plus" title="Plus member"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#b9773a"/><path fill="#fff" d="M10.6 5.5h2.8v5.1h5.1v2.8h-5.1v5.1h-2.8v-5.1H5.5v-2.8h5.1z"/></svg></span>' : '') +
            (t === 'max' ? '<span class="pv-ti pv-ti-max" title="Max member"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e9b616" stroke="#a87908" stroke-width="1"/><path fill="#3a2a04" d="M5.4 17 4.6 7.9l4.1 3.3L12 5.8l3.3 5.4 4.1-3.3-.8 9.1z"/><rect x="5.8" y="18" width="12.4" height="1.7" rx=".6" fill="#3a2a04"/><path fill="#ffe7a0" d="M12 9.3l1.9 2.3-1.9 2.7-1.9-2.7z"/></svg></span>' :
                t === 'pro' ? '<span class="pv-ti pv-ti-pro" title="Pro member"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#5b4fe0"/><path fill="#fff" d="M7.4 6.6h9.2l2.8 4.1L12 19.2 4.6 10.7z"/><path fill="#5b4fe0" d="M13.2 7.7 9.1 12.6h2.5l-.7 3.9 4.2-5.1h-2.6z"/></svg></span>' : '');
    };
    var listState = null, listSeed = Math.floor(Math.random() * 2147483000);
    function listRow(u) {
        var me = CFG.currentUid && +u.id === +CFG.currentUid;
        var btn = (!me && CFG.currentUid) ? '<button type="button" class="pv-btn' + (u.is_following ? '' : ' pv-btn-primary') + '" data-fl="' + (+u.id) + '" data-on="' + (u.is_following ? 1 : 0) + '" data-back="' + (u.follows_you ? 1 : 0) + '">' + (u.is_following ? 'Following' : (u.follows_you ? 'Follow back' : 'Follow')) + '</button>' : '';
        return '<div class="pv-li"><a class="pv-li-who" href="/@' + encodeURIComponent(u.username) + '">' +
            (u.profile_image ? '<img src="' + esc(u.profile_image) + '" alt="" loading="lazy" decoding="async">' : '<span class="pv-li-ph">' + esc((u.full_name || u.username || '?').charAt(0).toUpperCase()) + '</span>') +
            '<div style="min-width:0"><b>' + esc(u.full_name || u.username) + tierIcon(u.tier, u.verified) + '</b><span class="pv-li-s">@' + esc(u.username) + (u.note ? ' · ' + esc(u.note) : '') + '</span></div></a>' + btn + '</div>';
    }
    function listLoad() {
        var st = listState; if (!st || st.busy || !st.more) return; st.busy = true;
        var body = $('#pvListBody'), spin = document.createElement('div'); spin.className = 'pv-loading'; spin.innerHTML = '<span class="pv-spin"></span>'; body.appendChild(spin);
        getJson('profile_follow_list?action=list&user_id=' + encodeURIComponent(CFG.profileUid) + '&type=' + st.type + '&offset=' + st.offset + '&seed=' + listSeed).then(function (d) {
            spin.remove();
            if (d.login) { (window.PZGAuth ? window.PZGAuth.require() : (location.href = loginUrl())); return; }
            if (!d.success) throw new Error(d.error || 'failed');
            if (st.offset === 0) {
                body.innerHTML = '';
                if (d.private) body.insertAdjacentHTML('beforeend', '<p class="pv-list-note">' + (d.owner ? '' : 'This list is private. You can see the people you are connected with.') + '</p>');
            }
            if (st.offset === 0 && !d.users.length) { body.insertAdjacentHTML('beforeend', '<p class="pv-hint" style="text-align:center;padding:26px">' + (d.private ? 'Nobody you are connected with is on this list.' : 'Nobody here yet.') + '</p>'); }
            var html = '';
            d.users.forEach(function (u) {
                var grp = u.group || 'all';
                if (grp !== st.lastGroup) { if (grp === 'mutual') html += '<div class="pv-cap">Mutual</div>'; else if (st.lastGroup === 'mutual') html += '<div class="pv-cap">Everyone</div>'; st.lastGroup = grp; }
                html += listRow(u);
            });
            body.insertAdjacentHTML('beforeend', html);
            st.offset = d.next; st.more = !!d.has_more;
        }).catch(function () { spin.remove(); st.more = false; if (st.offset === 0) body.innerHTML = '<p class="pv-hint" style="text-align:center;padding:26px">Could not load the list.</p>'; })
            .then(function () { st.busy = false; if (st.more && nearEnd()) listLoad(); });
    }
    function nearEnd() { var sc = $('#pvListScroll'), se = $('#pvListSent'); if (!sc || !se) return false; return se.getBoundingClientRect().top < sc.getBoundingClientRect().bottom + 240; }
    (function () { var sc = $('#pvListScroll'); if (sc) sc.addEventListener('scroll', function () { if (nearEnd()) listLoad(); }, { passive: true }); })();
    $$('[data-list]').forEach(function (b) {
        b.addEventListener('click', function () {
            if (!CFG.currentUid) { (window.PZGAuth ? window.PZGAuth.require() : (location.href = loginUrl())); return; }
            var type = b.getAttribute('data-list');
            $('#pvListT').textContent = type === 'followers' ? 'Followers' : 'Following';
            $('#pvListBody').innerHTML = ''; listSeed = Math.floor(Math.random() * 2147483000);
            listState = { type: type, offset: 0, more: true, busy: false, lastGroup: '' };
            openModal('pvList'); listLoad();
        });
    });
    document.addEventListener('click', function (e) {
        var b = e.target.closest('[data-fl]'); if (!b) return;
        var on = b.getAttribute('data-on') === '1', id = +b.getAttribute('data-fl'); b.disabled = true;
        post('follow_action', { user_id: id, action: on ? 'unfollow' : 'follow' }).then(function (r) {
            b.disabled = false; if (!r.success) { toast(r.error || 'Could not update follow', true); return; }
            b.setAttribute('data-on', on ? '0' : '1'); b.textContent = on ? (b.getAttribute('data-back') === '1' ? 'Follow back' : 'Follow') : 'Following'; b.classList.toggle('pv-btn-primary', on);
        }).catch(function () { b.disabled = false; toast('Network error', true); });
    });

    /* ------------------------------------------------------------ "Followed by ..." line (signed-in visitors) */
    var mutEl = $('#pvMutual');
    if (mutEl) getJson('profile_follow_list?action=mutual&user_id=' + encodeURIComponent(CFG.profileUid)).then(function (d) {
        if (!d.success || !d.total) return;
        var names = d.people.map(function (p) { return '<b>' + esc(p.full_name || p.username) + '</b>'; });
        var more = d.total - d.people.length, txt = 'Followed by ' + (names.length > 1 ? names.slice(0, -1).join(', ') + (more > 0 ? ', ' + names[names.length - 1] : ' and ' + names[names.length - 1]) : names[0]) + (more > 0 ? ' and ' + more + ' other' + (more === 1 ? '' : 's') + ' you know' : '');
        var av = d.people.map(function (p) { return p.profile_image ? '<img src="' + esc(p.profile_image) + '" alt="">' : '<span>' + esc((p.full_name || '?').charAt(0).toUpperCase()) + '</span>'; }).join('');
        mutEl.innerHTML = '<span class="pv-mutual-av">' + av + '</span><span>' + txt + '</span>'; mutEl.hidden = false; stickySide();
    }).catch(function () { });

    /* ------------------------------------------------------------ suggested profiles
       Up to 40, brought in 8 at a time: the first batch when the browser is idle, the next ones a little later or when the row is scrolled
       near its end. The eye icon next to Share turns the whole strip on or off (remembered on this device). */
    var sug = $('#pvSug'), sugTog = $('#pvSugToggle');
    if (sug) {
        var sRow = $('#pvSugRow'), SKEY = 'pv_sug', sOn = true, sOff = 0, sMore = true, sBusy = false, sTimer = 0, sSeed = Math.floor(Math.random() * 2147483000), sCount = 0, sStarted = false;
        try { sOn = localStorage.getItem(SKEY) !== '0'; } catch (e) { }
        var sugPaint = function () {
            sug.hidden = !sOn; if (sugTog) { sugTog.setAttribute('aria-pressed', String(sOn)); sugTog.setAttribute('aria-label', 'Suggested profiles: ' + (sOn ? 'on. Press to hide.' : 'off. Press to show.')); sugTog.title = sOn ? 'Hide suggested profiles' : 'Show suggested profiles'; }
        };
        var noKey = 'pv_sug_no', noList = []; try { noList = JSON.parse(localStorage.getItem(noKey) || '[]') || []; } catch (e) { }
        var xIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        var sugCard = function (u, pos) {
            var me = CFG.currentUid && +u.id === +CFG.currentUid, back = u.kind === 'follows_you';
            var lab = back ? 'Follow back' : 'Follow';
            var btn = me ? '' : (CFG.currentUid ? '<button type="button" class="pv-btn pv-btn-primary" data-fl="' + (+u.id) + '" data-on="0" data-back="' + (back ? 1 : 0) + '">' + lab + '</button>' : '<a class="pv-btn pv-btn-primary" href="' + esc(loginUrl()) + '">' + lab + '</a>');
            return '<div class="pv-sg" data-sg="' + (+u.id) + '" data-imgt-id="' + (+u.id) + '" data-imgt-ent="profile" data-imgt-surface="profsug" data-imgt-src="suggest" data-imgt-pos="' + pos + '">' +
                '<button type="button" class="pv-sg-x" data-sg-x="' + (+u.id) + '" aria-label="Do not suggest ' + esc(u.full_name || u.username) + ' again" title="Do not suggest this profile">' + xIcon + '</button>' +
                '<a class="pv-sg-who" href="/@' + encodeURIComponent(u.username) + '">' +
                (u.profile_image ? '<img src="' + esc(u.profile_image) + '" alt="" loading="lazy" decoding="async">' : '<span class="pv-sg-ph">' + esc((u.full_name || u.username || '?').charAt(0).toUpperCase()) + '</span>') +
                '<b>' + esc(u.full_name || u.username) + tierIcon(u.tier, u.verified) + '</b><span class="pv-sg-u">@' + esc(u.username) + '</span>' +
                (u.place ? '<span class="pv-sg-p"><i class="fa-solid fa-location-dot" aria-hidden="true"></i>' + esc(u.place) + '</span>' : '') +
                (u.why ? '<span class="pv-sg-why">' + esc(u.why) + '</span>' : '') + '</a>' + btn + '</div>';
        };
        var sugSave = function () { try { localStorage.setItem(noKey, JSON.stringify(noList.slice(-300))); } catch (er) { } };
        sRow.addEventListener('click', function (e) {
            var x = e.target.closest('[data-sg-x]'); if (!x) return; e.preventDefault();
            var id = +x.getAttribute('data-sg-x'), card = x.closest('.pv-sg'), after = card.nextElementSibling;
            if (noList.indexOf(id) < 0) { noList.push(id); sugSave(); }
            if (CFG.currentUid) post('profile_suggestions', { csrf_token: CFG.csrfToken, action: 'dismiss', user_id: id }).catch(function () { });
            card.classList.add('is-out');
            setTimeout(function () { card.remove(); sCount = Math.max(0, sCount - 1); if (!sRow.querySelector('.pv-sg') && !sMore) sug.hidden = true; if (sMore && sRow.querySelectorAll('.pv-sg').length < 6) sugLoad(); }, 230);
            toast('Okay, we will not suggest them again', false, {
                label: 'Undo', fn: function () {
                    var i = noList.indexOf(id); if (i > -1) { noList.splice(i, 1); sugSave(); }
                    if (CFG.currentUid) post('profile_suggestions', { csrf_token: CFG.csrfToken, action: 'undo', user_id: id }).catch(function () { });
                    card.classList.remove('is-out'); sug.hidden = !sOn;
                    if (after && after.parentNode === sRow) sRow.insertBefore(card, after); else sRow.appendChild(card);
                    sCount++; card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
                }
            });
        });
        var sugLoad = function () {
            if (!sOn || sBusy || !sMore) return; sBusy = true; clearTimeout(sTimer);
            getJson('profile_suggestions?profile_id=' + encodeURIComponent(CFG.profileUid) + '&offset=' + sOff + '&limit=8&seed=' + sSeed).then(function (d) {
                if (!d.success) throw new Error();
                var skel = $$('.pv-sg-skel', sRow); skel.forEach(function (x) { x.remove(); });
                if (!d.users || !d.users.length) { if (!sCount) sug.hidden = true; sMore = false; return; }
                var fresh = d.users.filter(function (u) { return noList.indexOf(+u.id) < 0; });
                var tmp = document.createElement('div'); tmp.innerHTML = fresh.map(function (u, i) { return sugCard(u, sCount + i); }).join('');
                while (tmp.firstChild) sRow.appendChild(tmp.firstChild);
                sCount += fresh.length; sOff = d.next; sMore = !!d.has_more;
            }).catch(function () { $$('.pv-sg-skel', sRow).forEach(function (x) { x.remove(); }); if (!sCount) sug.hidden = true; sMore = false; })
                .then(function () { sBusy = false; if (sMore && sOn) sTimer = setTimeout(function () { if (!document.hidden) sugLoad(); else sTimer = setTimeout(sugLoad, 3000); }, 1800); });
        };
        var sugStart = function () {
            if (sStarted || !sOn) return; sStarted = true;
            sRow.innerHTML = '<div class="pv-sg-skel"></div><div class="pv-sg-skel"></div><div class="pv-sg-skel"></div><div class="pv-sg-skel"></div><div class="pv-sg-skel"></div>';
            sugLoad();
        };
        sugPaint();
        if (sOn) { if ('requestIdleCallback' in window) requestIdleCallback(sugStart, { timeout: 1500 }); else setTimeout(sugStart, 250); }
        if (sugTog) sugTog.addEventListener('click', function () {
            sOn = !sOn; try { localStorage.setItem(SKEY, sOn ? '1' : '0'); } catch (e) { }
            sugPaint(); if (sOn) { sugStart(); if (sStarted && sMore) sugLoad(); toast('Suggested profiles are on'); } else { clearTimeout(sTimer); toast('Suggested profiles are off'); }
            stickySide();
        });
        var sBy = function (dir) { sRow.scrollBy({ left: dir * Math.max(200, sRow.clientWidth * .8), behavior: 'smooth' }); };
        $('#pvSugPrev').addEventListener('click', function () { sBy(-1); }); $('#pvSugNext').addEventListener('click', function () { sBy(1); if (sMore) sugLoad(); });
        sRow.addEventListener('scroll', function () { if (sMore && sRow.scrollLeft + sRow.clientWidth > sRow.scrollWidth - 320) sugLoad(); }, { passive: true });
    }

    /* ------------------------------------------------------------ share */
    var qrReady = false, permaUrl = CFG.uidUrl || CFG.canonical;
    function copyText(text, okMsg, node) {
        var done = function () { toast(okMsg || 'Copied'); };
        var fallback = function () {
            var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy') ? done() : toast('Press Ctrl+C to copy', true); } catch (e) { toast('Press Ctrl+C to copy', true); }
            ta.remove();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    }
    function prepShare() {
        var url = permaUrl, title = CFG.name + ' on PhotoZone Graphy';
        var enc = encodeURIComponent, set = function (k, h) { var a = $('[data-app="' + k + '"]'); if (a) a.href = h; };
        set('wa', 'https://wa.me/?text=' + enc(title + ' ' + url)); set('fb', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)); set('li', 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url));
        set('x', 'https://twitter.com/intent/tweet?url=' + enc(url) + '&text=' + enc(title)); set('tg', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(title));
        set('mail', 'mailto:?subject=' + enc(title) + '&body=' + enc(url));
        var nsb = $('#pvNativeShare'); if (nsb && navigator.share) nsb.hidden = false;
        if (qrReady) return; qrReady = true;
        if (window.qrcode) { drawQr(); return; }
        var s = document.createElement('script');
        s.src = 'https://cdn.photozonegraphy.com/vendor/qrcode-generator/1.4.4/qrcode.js'; s.onload = drawQr; s.onerror = function () { qrReady = false; }; document.head.appendChild(s);
    }
    function drawQr() {
        if (!window.qrcode) return;
        var qr = window.qrcode(0, 'Q'); qr.addData(permaUrl); qr.make();       // the QR code always carries the member-ID link, never the @username
        var cv = $('#pvQr'), ctx = cv.getContext('2d'), n = qr.getModuleCount(), cell = Math.floor(cv.width / (n + 2)), off = Math.floor((cv.width - cell * n) / 2);
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#121417';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
    }
    document.addEventListener('click', function (e) {
        var cu = e.target.closest('[data-copy-url]');
        if (cu) { copyText(cu.getAttribute('data-copy-url') === 'uid' ? permaUrl : CFG.canonical, 'Link copied'); return; }
        var cp = e.target.closest('[data-copy]');
        if (cp) {
            copyText(cp.getAttribute('data-copy'), 'Member ID copied');
            if (cp.classList.contains('pv-uid')) { cp.classList.add('is-done'); setTimeout(function () { cp.classList.remove('is-done'); }, 1400); }
        }
    });
    var ns = $('#pvNativeShare'); if (ns) ns.addEventListener('click', function () { navigator.share({ title: CFG.name + ' on PhotoZone Graphy', url: permaUrl }).catch(function () { }); });
    /* Save the card: logo on top, QR, name, username and ID, drawn on one picture. If the logo cannot be read (no CORS), the card is saved without it. */
    var qs = $('#pvQrSave'); if (qs) qs.addEventListener('click', function () {
        var W = 760, H = 920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
        var F = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        function finish(logo) {
            c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e6e8ec'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
            var y = 70;
            if (logo) { var lh = 56, lw = Math.min(520, logo.width / logo.height * lh); c.drawImage(logo, (W - lw) / 2, y - 10, lw, lh); }
            var q = $('#pvQr'), qs2 = 540; c.drawImage(q, (W - qs2) / 2, 150, qs2, qs2);
            c.textAlign = 'center'; c.fillStyle = '#121417'; c.font = '700 40px ' + F; c.fillText(CFG.name, W / 2, 786, W - 80);
            c.fillStyle = '#79808b'; c.font = '400 28px ' + F; c.fillText('@' + CFG.username, W / 2, 832);
            c.font = '600 26px ui-monospace, Menlo, Consolas, monospace'; if (CFG.uidDigits) c.fillText(CFG.uidDigits.replace(/(\d{4})(?=\d)/g, '$1 '), W / 2, 880);
            try { var a = document.createElement('a'); a.download = 'photozone-' + (CFG.uidDigits || CFG.username) + '.png'; a.href = cv.toDataURL('image/png'); a.click(); } catch (e) { toast('Could not save the card', true); }
        }
        var img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = function () { finish(img); }; img.onerror = function () { finish(null); };
        img.src = (($('#pvShare .pv-vis-logo') || {}).src) || '';
    });

    /* ------------------------------------------------------------ report (once per profile) */
    var rf = $('#pvReportForm');
    function markReported() {
        CFG.reportedByMe = true;
        var it = $('#pvReportItem'); if (it) { it.disabled = true; it.removeAttribute('data-open'); it.innerHTML = '<i class="fa-solid fa-flag-checkered" aria-hidden="true"></i>Report sent'; }
    }
    if (rf) {
        var boxes = $$('input[name=reasons]', rf), cnt = $('#pvReasonN'), req = $('#pvReportReq');
        var sync = function () {
            var on = boxes.filter(function (b) { return b.checked; });
            boxes.forEach(function (b) { b.disabled = !b.checked && on.length >= 3; });
            if (cnt) cnt.textContent = on.length ? on.length + ' of 3 chosen' : 'Choose up to 3';
            var other = on.some(function (b) { return b.value === 'other'; });
            if (req) req.textContent = other ? 'required for “Something else”' : 'optional';
        };
        boxes.forEach(function (b) { b.addEventListener('change', sync); });
        rf.addEventListener('submit', function (e) {
            e.preventDefault();
            var reasons = boxes.filter(function (i) { return i.checked; }).map(function (i) { return i.value; }), msg = $('#pvReportMsg'), go = $('#pvReportGo');
            var show = function (t, ok) { msg.hidden = false; msg.textContent = t; msg.classList.toggle('is-ok', !!ok); };
            if (CFG.reportedByMe) return show('You have already reported this profile.');
            if (!reasons.length) return show('Please choose at least one reason.');
            var text = $('#pvReportText').value.trim();
            if (reasons.indexOf('other') > -1 && text.length < 10) return show('Please explain the problem in a few words.');
            go.disabled = true;
            post('report_profile', { csrf_token: CFG.csrfToken, reported_id: CFG.profileUid, reasons: reasons, text: text, website: $('input[name=website]', rf).value }).then(function (r) {
                if (r.success || r.already) {
                    markReported(); show(r.message || 'Thank you. Our team will review your report.', true);
                    setTimeout(function () { closeModal($('#pvReport')); rf.reset(); sync(); msg.hidden = true; go.disabled = false; }, 1500);
                } else { go.disabled = false; show(r.error || 'Could not send your report.'); }
            }).catch(function () { go.disabled = false; show('Network error. Please try again.'); });
        });
    }

    /* ------------------------------------------------------------ the name stays on one line when it can: the type shrinks a little before it wraps */
    function fitName() {            // big name, at most two lines: the type only shrinks when a third line would be needed
        var h = $('#pvName'); if (!h) return;
        h.style.fontSize = '';
        var cs = getComputedStyle(h), size = parseFloat(cs.fontSize) || 36, min = 22;
        var lines = function () { var lh = parseFloat(getComputedStyle(h).lineHeight) || size * 1.1; return Math.round(h.getBoundingClientRect().height / lh); };
        while (lines() > 2 && size > min) { size -= 1; h.style.fontSize = size + 'px'; }
    }
    window.addEventListener('load', fitName); fitName();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);

    /* ------------------------------------------------------------ tabs */
    var loaded = {};
    function showTab(name, push) {
        $$('.pv-tab').forEach(function (t) { var on = t.getAttribute('data-tab') === name; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', String(on)); });
        $$('.pv-panel').forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-panel') === name); });
        if (push) { var u = new URL(location.href); if (name === 'photos') u.searchParams.delete('tab'); else u.searchParams.set('tab', name); u.searchParams.delete('photo'); history.replaceState(null, '', u); }
        if (loaded[name]) { if (name === 'photos') grids.main.layout(); if (name === 'curated') grids.curated && grids.curated.layout(); return; }
        loaded[name] = true;
        if (name === 'curated') initGrid('curated', '#pvColsCurated', '#pvSentinelCurated', '#pvLoadingCurated', 'curated');
        if (name === 'certs') loadCerts();
        if (name === 'stats') loadStats();
    }
    $$('.pv-tab').forEach(function (t) { t.addEventListener('click', function () { showTab(t.getAttribute('data-tab'), true); }); });

    /* ------------------------------------------------------------ photo grids (columns placed by shortest height, never reshuffled) */
    var grids = {}, viewList = [];
    function colCount(el) { var w = el.clientWidth || 800, n = +CFG.cols || 3; if (w < 560) n = Math.min(n, 2); return Math.max(2, Math.min(4, n)); }
    function Grid(root, key) {
        this.root = root; this.key = key; this.items = []; this.n = 0; this.cols = []; this.h = []; this.uniform = false;
    }
    Grid.prototype.build = function () {
        this.n = colCount(this.root); this.root.innerHTML = ''; this.cols = []; this.h = [];
        for (var i = 0; i < this.n; i++) { var c = document.createElement('div'); c.className = 'pv-col'; this.root.appendChild(c); this.cols.push(c); this.h.push(0); }
    };
    Grid.prototype.place = function (it) {
        var k = 0; for (var i = 1; i < this.h.length; i++) if (this.h[i] < this.h[k]) k = i;
        this.cols[k].appendChild(it.el); this.h[k] += (this.uniform ? 1 : 1 / it.ratio) + 0.02;
    };
    Grid.prototype.add = function (arr) { if (!this.cols.length) this.build(); for (var i = 0; i < arr.length; i++) { this.items.push(arr[i]); this.place(arr[i]); } };
    Grid.prototype.layout = function () { if (!this.root.clientWidth) return; if (colCount(this.root) !== this.n) { this.build(); for (var i = 0; i < this.items.length; i++) this.place(this.items[i]); } };
    Grid.prototype.setUniform = function (on) { this.uniform = !!on; this.root.classList.toggle('is-grid', this.uniform); if (this.cols.length) { this.build(); for (var i = 0; i < this.items.length; i++) this.place(this.items[i]); } };
    Grid.prototype.clear = function () { this.items = []; this.build(); };
    function relayout() { for (var k in grids) grids[k].layout(); fitName(); stickySide(); }
    /* The page watches its own width, so opening the site sidebar or the AI panel re-flows it (a window resize would not fire). */
    var rt = null, pvEl = $('#pv');
    function queueRelayout() { clearTimeout(rt); rt = setTimeout(relayout, 90); }
    if (window.ResizeObserver && pvEl) new ResizeObserver(queueRelayout).observe(pvEl); else window.addEventListener('resize', queueRelayout);
    window.addEventListener('resize', queueRelayout);

    /* The info column stays in view while the photos scroll, but only when it fits the screen (a tall column would hide its own bottom). */
    function stickySide() {
        var side = $('#pvSide'); if (!side || !pvEl) return;
        var wide = pvEl.clientWidth >= 980;
        side.classList.remove('is-sticky');
        var fits = wide && side.offsetHeight + 52 + 76 + 16 <= window.innerHeight;
        var main = $('.pv-main'); if (fits && main && main.offsetHeight < side.offsetHeight + 120) fits = false;
        side.classList.toggle('is-sticky', fits);
    }
    window.addEventListener('load', stickySide); setTimeout(stickySide, 400);

    function makeCard(img, pos, surface) {
        var w = img.w || 4, h = img.h || 3, ratio = Math.max(0.66, Math.min(1.8, w / h));
        var ok = img.status === 'approved', el = document.createElement(ok ? 'a' : 'button');
        el.className = 'pv-card'; el.style.aspectRatio = String(ratio); el.id = 'image-' + img.id; el.setAttribute('data-id', img.id);
        if (ok && img.code) el.href = '/gallery/' + encodeURIComponent(img.code); else if (!ok) el.type = 'button';
        el.setAttribute('data-imgt-id', img.id); el.setAttribute('data-imgt-surface', 'profile'); el.setAttribute('data-imgt-src', surface); el.setAttribute('data-imgt-variant', 'thumb'); el.setAttribute('data-imgt-pos', pos);
        el.setAttribute('aria-label', (img.title || 'Photo') + (ok ? '' : ' (' + img.status + ')'));
        var chip = ok ? '' : '<span class="pv-chip pv-chip-' + esc(img.status) + '">' + (img.status === 'pending' ? 'Pending review' : img.status === 'rejected' ? 'Not approved' : esc(img.status)) + '</span>';
        el.innerHTML = '<img alt="' + esc(img.alt || img.title || '') + '" loading="lazy" decoding="async" width="' + w + '" height="' + h + '">' + chip +
            '<span class="pv-card-meta"><span class="pv-card-t">' + esc(img.title || '') + '</span>' + (ok ? '<span class="pv-card-l"><i class="fa-solid fa-heart" aria-hidden="true"></i><span data-likes>' + fmt(img.likes) + '</span></span>' : '') + '</span>';
        var im = el.firstChild; im.onload = function () { im.classList.add('is-in'); }; im.onerror = function () { if (img.full && im.src !== img.full) im.src = img.full; };
        im.src = img.thumb || img.full; if (im.complete && im.naturalWidth) im.classList.add('is-in');
        el.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; e.preventDefault(); viewList = grids[img._grid].items.map(function (x) { return x.img; }); openViewer(img.id); });
        return { el: el, ratio: ratio, img: img };
    }

    function initGrid(key, rootSel, sentSel, loadSel, filter) {
        var root = $(rootSel); if (!root) return;
        var g = new Grid(root, key); grids[key === 'main' ? 'main' : key] = g;
        var lay = (CFG.layout === 'grid') ? 'grid' : 'masonry'; try { var sl = localStorage.getItem('pv_layout'); if (sl === 'grid' || sl === 'masonry') lay = sl; } catch (e) { }
        if (lay === 'grid') { g.uniform = true; root.classList.add('is-grid'); }
        var state = { offset: 0, more: true, busy: false, filter: filter || 'all', first: true };
        var sent = $(sentSel), spin = $(loadSel), empty = key === 'main' ? $('#pvEmpty') : null;
        function add(images) {
            var cards = images.map(function (im, i) { im._grid = key === 'main' ? 'main' : key; return makeCard(im, g.items.length + i, key); });
            g.add(cards);
            if (empty) empty.hidden = g.items.length > 0;
            stickySide();
        }
        function load() {
            if (state.busy || !state.more) return; state.busy = true; if (spin) spin.hidden = false;
            var q = 'profile_api?action=images&user_id=' + encodeURIComponent(CFG.profileUid) + '&offset=' + state.offset + '&limit=24' + (state.filter !== 'all' ? '&filter=' + state.filter : '');
            getJson(q).then(function (d) {
                if (!d.success) throw new Error(d.error || 'failed');
                add(d.images); state.offset = d.next; state.more = !!d.has_more;
            }).catch(function () { toast('Could not load more photos', true); state.more = false; })
                .then(function () { state.busy = false; if (spin) spin.hidden = true; if (state.more && sent && near()) load(); });
        }
        function near() { var r = sent.getBoundingClientRect(); return r.top < innerHeight + 600; }
        if ('IntersectionObserver' in window && sent) new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { rootMargin: '700px 0px' }).observe(sent);
        else window.addEventListener('scroll', function () { if (near()) load(); }, { passive: true });
        g.reset = function (f) { state = { offset: 0, more: true, busy: false, filter: f, first: false }; g.clear(); if (empty) empty.hidden = true; load(); };
        if (key === 'main' && Array.isArray(CFG.firstImages)) { add(CFG.firstImages); state.offset = CFG.firstImages.length; state.more = !!CFG.firstHasMore; if (state.more && near()) load(); }
        else load();
    }
    initGrid('main', '#pvCols', '#pvSentinel', '#pvLoading', 'all');
    if (CFG.activeTab && CFG.activeTab !== 'photos') showTab(CFG.activeTab, false);

    var vt = $('#pvViewTog');
    if (vt) {
        var curLay = (grids.main && grids.main.uniform) ? 'grid' : 'masonry';
        $$('button', vt).forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-layout') === curLay); });
        vt.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-layout]'); if (!b) return; var l = b.getAttribute('data-layout');
            $$('button', vt).forEach(function (x) { x.classList.toggle('is-on', x === b); });
            try { localStorage.setItem('pv_layout', l); } catch (er) { }
            ['main', 'curated'].forEach(function (k) { if (grids[k]) grids[k].setUniform(l === 'grid'); }); stickySide();
        });
    }
    var filt = $('#pvFilter');
    if (filt) filt.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', filt).forEach(function (x) { x.classList.toggle('is-on', x === b); }); grids.main.reset(b.getAttribute('data-filter')); });

    /* ------------------------------------------------------------ photo window */
    var viewerOpen = false, current = null, detailCache = {}, prevUrl = null;
    var V = { el: $('#pvViewer'), stage: $('#pvStage'), thumb: $('#pvPhotoThumb'), full: $('#pvPhoto'), info: $('#pvInfo'), prev: $('#pvPrev'), next: $('#pvNext') };
    function idxOf(id) { for (var i = 0; i < viewList.length; i++) if (+viewList[i].id === +id) return i; return -1; }
    function step(d) { var i = idxOf(current); if (i < 0) return; var n = viewList[i + d]; if (n) showPhoto(n.id); }
    if (V.prev) V.prev.addEventListener('click', function () { step(-1); }); if (V.next) V.next.addEventListener('click', function () { step(1); });
    var vc = $('#pvVClose'); if (vc) vc.addEventListener('click', function () { closeViewer(true); });
    if (V.el) V.el.addEventListener('mousedown', function (e) { if (e.target === V.el) closeViewer(true); });
    document.addEventListener('click', function (e) {
        var t = e.target.closest('[data-open-photo]'); if (!t) return; e.preventDefault();
        var id = +t.getAttribute('data-open-photo'); viewList = (CFG.pinned || []).map(function (p) { return { id: p.id, thumb: p.thumb, full: p.full, title: p.title, status: 'approved' }; }); openViewer(id);
    });

    function openViewer(id, fromUrl) {
        if (!V.el) return; var first = !viewerOpen; viewerOpen = true; V.el.hidden = false; lockBody();
        if (first) { lastFocus = document.activeElement; prevUrl = location.href; }
        showPhoto(id, fromUrl);
        if (first) setTimeout(function () { if (vc) vc.focus({ preventScroll: true }); }, 30);
    }
    function closeViewer(back) {
        if (!viewerOpen) return; viewerOpen = false; V.el.hidden = true; lockBody();
        V.full.removeAttribute('src'); current = null;
        var u = new URL(location.href); if (u.searchParams.has('photo')) { u.searchParams.delete('photo'); history.replaceState(null, '', u); }
        if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
    }
    window.addEventListener('popstate', function () { if (viewerOpen && !new URL(location.href).searchParams.has('photo')) closeViewer(false); });

    function showPhoto(id, replace) {
        current = +id; var i = idxOf(id), item = i >= 0 ? viewList[i] : null;
        V.prev.disabled = !(i > 0); V.next.disabled = !(i >= 0 && i < viewList.length - 1);
        V.stage.classList.remove('is-loaded'); V.full.classList.remove('is-in');
        V.thumb.src = (item && (item.thumb || item.full)) || ''; V.thumb.alt = ''; V.full.alt = (item && (item.alt || item.title)) || 'Photo';
        var token = current, src = item && item.full;
        var onFull = function (url) { var im = new Image(); im.onload = function () { if (current !== token) return; V.full.src = url; V.full.classList.add('is-in'); V.stage.classList.add('is-loaded'); }; im.onerror = function () { if (current === token) V.stage.classList.add('is-loaded'); }; im.src = url; };
        if (src) onFull(src);
        V.info.innerHTML = '<div class="pv-loading"><span class="pv-spin"></span></div>'; V.info.scrollTop = 0;
        var go = function (d) {
            if (current !== token) return;
            if (!d) { V.info.innerHTML = '<p class="pv-hint">This photo is not available.</p>'; return; }
            if (!src) onFull(d.full); renderInfo(d);
            var u = new URL(location.href); u.searchParams.set('photo', d.uid || d.code || d.id); (replace || u.searchParams.get('photo') === new URL(location.href).searchParams.get('photo')) ? history.replaceState(null, '', u) : history.pushState(null, '', u);
        };
        if (detailCache[id]) go(detailCache[id]);
        else getJson('profile_api?action=detail&id=' + encodeURIComponent(id)).then(function (r) { if (r.success) { detailCache[id] = r.image; go(r.image); } else go(null); }).catch(function () { go(null); });
    }

    function exifLine(x) { if (!x) return []; var o = []; if (x.focal_length_mm) o.push(['Focal length', x.focal_length_mm + ' mm']); if (x.aperture) o.push(['Aperture', 'f/' + x.aperture]); if (x.shutter) o.push(['Shutter', x.shutter + (/s$/.test(x.shutter) ? '' : ' s')]); if (x.iso) o.push(['ISO', x.iso]); if (x.focal_length_35mm) o.push(['Focal length (35 mm)', x.focal_length_35mm + ' mm']); if (x.exposure_bias) o.push(['Exposure bias', x.exposure_bias + ' EV']); if (x.white_balance) o.push(['White balance', x.white_balance]); if (x.metering) o.push(['Metering', x.metering]); if (x.flash) o.push(['Flash', x.flash]); if (x.color_space) o.push(['Colour space', x.color_space]); if (x.software) o.push(['Software', x.software]); if (x.taken_at) o.push(['Taken', String(x.taken_at).slice(0, 10)]); return o; }
    function leftTxt(sec) { sec = Math.max(0, +sec || 0); if (sec <= 0) return 'any moment now'; var dd = Math.floor(sec / 86400), hh = Math.floor(sec % 86400 / 3600), mm = Math.floor(sec % 3600 / 60); return (dd ? dd + (dd === 1 ? ' day ' : ' days ') : '') + hh + (hh === 1 ? ' hour' : ' hours') + (dd ? '' : ' ' + mm + ' min'); }
    function bigSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
    var leftTimer = 0;
    function renderInfo(d) {
        var by = d.owner || {}, h = '', cats = d.categories || [];
        if (cats.length) h += '<div class="gm-kicker">' + cats.map(function (c) { return '<a class="gm-cat" href="/gallery?category=' + encodeURIComponent(c) + '" title="Show this category in the gallery">' + esc(c) + '</a>'; }).join('') + '</div>';
        if (!d.public) h += '<span class="gm-status ' + esc(d.status) + '">' + (d.status === 'pending' ? 'Pending review' : d.status === 'rejected' ? 'Not approved' : esc(d.status)) + '</span>';
        h += '<h2 class="gm-title">' + esc(d.title || 'Untitled') + '</h2>';
        h += '<div class="gm-person"><span class="gm-av">' + (by.avatar ? '<img src="' + esc(by.avatar) + '" alt="">' : '<i class="fa-solid fa-user" aria-hidden="true"></i>') + '</span>' +
            '<div class="gm-pn"><a href="/@' + encodeURIComponent(by.username || '') + '">' + esc(by.name || by.username || '') + (by.verified ? ' <i class="fa-solid fa-circle-check" style="color:var(--mx);font-size:.8em" title="Verified"></i>' : '') + '</a>' +
            '<small>@' + esc(by.username || '') + '</small></div></div>';
        if (d.public && d.approved_by && d.approved_by.username) {
            var rv = d.approved_by;
            h += '<p class="gm-rev"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>' + (d.is_curated ? 'Approved and curated by ' : 'Approved by ') +
                '<a href="/@' + encodeURIComponent(rv.username) + '">' + esc(rv.name || rv.username) + '</a><small>@' + esc(rv.username) + (rv.country ? ' · ' + esc(rv.country) : '') + '</small></p>';
        }
        if (d.public) {
            h += '<dl class="gm-stats"><div><dt>Views</dt><dd>' + fmt(d.views) + '</dd></div><div><dt>Likes</dt><dd id="pvLikeN2">' + fmt(d.likes) + '</dd></div>' +
                '<div><dt>Uploaded</dt><dd style="font-size:.95rem">' + esc(dateLabel(d.created)) + '</dd></div></dl>';
        } else {
            h += '<dl class="gm-stats"><div><dt>Uploaded</dt><dd style="font-size:.95rem">' + esc(dateLabel(d.created)) + '</dd></div></dl>';
        }
        if (d.rejection) {
            var rb = d.rejection.by, ai = d.appeal_info, who = function (b) { return esc(b.name) + (b.role ? ' (' + esc(b.role) + ')' : '') + (b.country ? ' from ' + esc(b.country) : ''); };
            h += '<div class="gm-reject"><b>Why it was not approved</b>' + esc(d.rejection.note || 'No reason was added.').replace(/\n/g, '<br>') + '<small>' +
                (rb ? 'Reviewed by ' + who(rb) + ' · ' : '') + esc(dateLabel(d.rejection.at)) + '</small></div>';
            if (d.main_deleted) {
                h += '<div class="gm-appeal"><b>The full photo was deleted</b><p>The full photo was deleted ' + esc(dateLabel(d.main_deleted_at)) + ', 60 days after it was rejected. The picture you see here is the saved preview. It stays on your profile for your reference, together with the reason above. This decision can no longer be appealed.</p></div>';
            }
            if (d.main_deleted) {
                /* no appeal button once the full photo is gone */
            } else if (d.appeal === 'pending') {
                h += '<div class="gm-appeal"><b>Your appeal is waiting</b><p>Sent ' + esc(dateLabel(ai && ai.sent)) + '. A reviewer reads it again. We email you as soon as there is a decision.</p></div>';
            } else if (d.appeal === 'approved') {
                h += '<div class="gm-appeal ok"><b>Your appeal was approved</b><p>' + (ai && ai.by ? 'Reviewed by ' + who(ai.by) + (ai.at ? ' · ' + esc(dateLabel(ai.at)) : '') + '.' : 'The photo was approved.') + '</p>' +
                    (ai && ai.note ? '<p class="gm-appeal-note">' + esc(ai.note).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
            } else if (d.appeal === 'denied' || d.appeal === 'rejected') {
                h += '<div class="gm-appeal no"><b>Your appeal was reviewed</b><p>' + (ai && ai.by ? 'Reviewed by ' + who(ai.by) + (ai.at ? ' · ' + esc(dateLabel(ai.at)) : '') + '. ' : '') + 'The first decision stays. Each photo has one appeal.</p>' +
                    (ai && ai.note ? '<p class="gm-appeal-note">' + esc(ai.note).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
            } else {
                h += '<button type="button" class="gm-btn" id="pvAppealBtn" style="align-self:flex-start">Appeal this decision</button><p class="gm-star">* You can appeal once for each photo. The full photo stays for 60 days after the rejection, then only the saved preview is kept.</p>';
            }
        }
        if (d.alt) h += '<section class="gm-sec"><h3 class="gm-h">Alt text</h3><p>' + esc(d.alt) + '</p></section>';
        var lf = [];
        if (d.main_left != null) lf.push(['Full photo is deleted in', d.main_left, 'The full photo is removed 60 days after the rejection. The saved preview stays.']);
        if (d.orig && d.orig.left != null) lf.push(['Original file is kept for', d.orig.left, '']);
        if (lf.length) h += '<section class="gm-sec"><h3 class="gm-h">Time left</h3>' + lf.map(function (x) { return '<p class="gm-left" data-left="' + (+x[1]) + '" data-at="' + Date.now() + '"><span>' + esc(x[0]) + '</span><b>' + esc(leftTxt(x[1])) + '</b></p>' + (x[2] ? '<p class="gm-star">* ' + esc(x[2]) + '</p>' : ''); }).join('') + '</section>';
        var sp = []; if (d.code) sp.push(['Photo ID', d.code]); if (d.camera) sp.push(['Camera', d.camera]); if (d.lens) sp.push(['Lens', d.lens]); sp = sp.concat(exifLine(d.exif)); if (d.place) sp.push(['Place', d.place]);
        if (d.w && d.h) { sp.push(['Resolution', d.w + ' × ' + d.h + ' px']); sp.push(['Megapixels', (d.w * d.h / 1e6).toFixed(1) + ' MP']); var gg = function (a, b) { return b ? gg(b, a % b) : a; }, g0 = gg(d.w, d.h); sp.push(['Aspect ratio', d.w / g0 > 40 ? (d.w / d.h).toFixed(2) + ' : 1' : (d.w / g0) + ' : ' + (d.h / g0)]); }
        if (d.orig) { sp.push(['Original file', bigSize(d.orig.bytes) + (d.orig.ext ? ' · ' + d.orig.ext : '')]); if (d.orig.w && d.orig.h) sp.push(['Original size', d.orig.w + ' × ' + d.orig.h + ' px']); }
        if (d.bytes) sp.push([d.orig ? 'Shown file' : 'File size', (d.bytes / 1048576).toFixed(1) + ' MB']);
        if (sp.length) h += '<section class="gm-sec"><h3 class="gm-h">Photo details</h3><dl class="gm-specs">' + sp.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl></section>';
        if (d.tags && d.tags.length) h += '<section class="gm-sec"><h3 class="gm-h">Tags</h3><div class="gm-chips">' + d.tags.slice(0, 14).map(function (t) { return '<a href="/gallery?tag=' + encodeURIComponent(t) + '" title="Show this tag in the gallery">#' + esc(t) + '</a>'; }).join('') + '</div></section>';
        h += '<div class="gm-btns">';
        if (d.public) {
            h += '<button type="button" class="gm-btn pv-like' + (d.liked ? ' is-on' : '') + '" id="pvLike"' + (d.is_owner ? ' disabled title="You cannot like your own photo"' : '') + '><i class="' + (d.liked ? 'fa-solid' : 'fa-regular') + ' fa-heart" aria-hidden="true"></i><span id="pvLikeN">' + fmt(d.likes) + '</span></button>' +
                '<button type="button" class="gm-btn" id="pvCopyPhoto"><i class="fa-solid fa-link" aria-hidden="true"></i>Copy link</button>' +
                (d.curated_url ? '<a class="gm-btn" href="' + esc(d.curated_url) + '"><i class="fa-solid fa-star" aria-hidden="true"></i>Curated Gallery</a>' : '') +
                (d.download ? '<button type="button" class="gm-btn" id="pvDl"><i class="fa-solid fa-download" aria-hidden="true"></i>Download</button>' : '');
        }
        if (d.is_owner) {
            h += '<a class="gm-btn" id="pvEditBtn" href="edit_image?id=' + (+d.id) + '"><i class="fa-solid fa-pen" aria-hidden="true"></i>Edit</a>' +
                '<button type="button" class="gm-btn" id="pvArchive"><i class="fa-solid fa-box-archive" aria-hidden="true"></i>Archive</button>' +
                '<button type="button" class="gm-btn danger" id="pvDelete"><i class="fa-solid fa-trash" aria-hidden="true"></i>Delete</button>';
        }
        h += '</div>';
        V.info.innerHTML = h; wireInfo(d);
        clearInterval(leftTimer);
        if (V.info.querySelector('.gm-left')) leftTimer = setInterval(function () { V.info.querySelectorAll('.gm-left').forEach(function (p) { var s = (+p.dataset.left) - Math.floor((Date.now() - (+p.dataset.at)) / 1000); p.lastChild.textContent = leftTxt(s); }); }, 30000);
    }
    function dateLabel(s) { if (!s) return ''; var d = new Date(String(s).replace(' ', 'T')); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }

    function setLikeUi(d, liked, count) {
        d.liked = liked; d.likes = count; var b = $('#pvLike'); if (!b) return;
        b.classList.toggle('is-on', liked); b.firstChild.className = (liked ? 'fa-solid' : 'fa-regular') + ' fa-heart'; $('#pvLikeN').textContent = fmt(count); var n2 = $('#pvLikeN2'); if (n2) n2.textContent = fmt(count);
        var card = document.getElementById('image-' + d.id); if (card) { var s = card.querySelector('[data-likes]'); if (s) s.textContent = fmt(count); }
    }
    function wireInfo(d) {
        var like = $('#pvLike');
        if (like && !d.is_owner) like.addEventListener('click', function () {
            if (!CFG.currentUid) { (window.PZGAuth ? window.PZGAuth.require() : (location.href = loginUrl())); return; }
            var next = !d.liked, c0 = d.likes; setLikeUi(d, next, c0 + (next ? 1 : -1)); like.disabled = true;
            post('like_action', { image_id: d.id, action: next ? 'like' : 'unlike' }).then(function (r) { like.disabled = false; if (!r.success) { setLikeUi(d, !next, c0); toast(r.error || 'Could not update like', true); } else if (typeof r.likes_count === 'number') setLikeUi(d, next, r.likes_count); })
                .catch(function () { like.disabled = false; setLikeUi(d, !next, c0); toast('Network error', true); });
        });
        var cp = $('#pvCopyPhoto'); if (cp) cp.addEventListener('click', function () { var url = location.origin + (d.gallery_url || ('/@' + CFG.username + '?photo=' + (d.uid || d.id))); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied'); }, function () { toast(url); }); });
        var dl = $('#pvDl'); if (dl) dl.addEventListener('click', function () {
            var slug = function (s, n) { return String(s || '').trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, n); };
            var ext = (String(d.download.url).split('?')[0].split('.').pop() || 'jpg').toLowerCase(); if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].indexOf(ext) < 0) ext = 'jpg';
            var name = [slug(d.title, 40) || 'photo', 'by_' + slug(d.owner.name, 30), 'id' + d.id].join('_') + '.' + ext;
            var a = document.createElement('a'); a.href = '/download_proxy?url=' + encodeURIComponent(d.download.url) + '&filename=' + encodeURIComponent(name); a.download = name; document.body.appendChild(a); a.click(); a.remove();
            fetch('general_gallery_api?action=download&id=' + d.id, { method: 'POST', credentials: 'same-origin' }).catch(function () { });
        });
        var eb = $('#pvEditBtn');
        if (eb) eb.addEventListener('click', function (e) {
            e.preventDefault();
            var go = function () { window.pzgEditRequest.open(d.id); };
            if (window.pzgEditRequest) { go(); return; }
            var s = document.createElement('script'); s.src = 'https://cdn.photozonegraphy.com/js/edit_request_modal.js?v=20261217a'; s.onload = go; s.onerror = function () { location.href = eb.getAttribute('href'); };
            document.head.appendChild(s);
        });
        var ap = $('#pvAppealBtn'); if (ap) ap.addEventListener('click', function () { $('#pvAppeal').setAttribute('data-id', d.id); $('#pvAppealText').value = ''; openModal('pvAppeal'); });
        var ar = $('#pvArchive'); if (ar) ar.addEventListener('click', function () {
            if (!confirm('Archive this photo? It leaves your profile grid but is not deleted.')) return; ar.disabled = true;
            post('update_archive_status', { csrf_token: CFG.csrfToken, image_id: d.id, archived: true }).then(function (r) { if (r.success) { removeFromGrids(d.id); closeViewer(true); toast('Photo archived'); } else { ar.disabled = false; toast(r.error || 'Could not archive', true); } });
        });
        var de = $('#pvDelete'); if (de) de.addEventListener('click', function () {
            if (!confirm('Delete this photo permanently? This cannot be undone.')) return; de.disabled = true;
            post('delete_image', { image_id: d.id }).then(function (r) { if (r.success) { removeFromGrids(d.id); closeViewer(true); toast('Photo deleted'); } else { de.disabled = false; toast(r.error || 'Could not delete', true); } });
        });
    }
    function removeFromGrids(id) {
        ['main', 'curated'].forEach(function (k) { var g = grids[k]; if (!g) return; g.items = g.items.filter(function (it) { if (+it.img.id === +id) { it.el.remove(); return false; } return true; }); });
        delete detailCache[id];
    }
    var at0 = $('#pvAppealText'); if (at0) at0.addEventListener('input', function () { var c = $('#pvAppealCnt'); if (c) c.textContent = at0.value.length; });
    var af = $('#pvAppealForm');
    if (af) af.addEventListener('submit', function (e) {
        e.preventDefault(); var msg = $('#pvAppealText').value.trim(), id = +$('#pvAppeal').getAttribute('data-id'); if (msg.length < 10) { toast('Please explain in a few words', true); return; }
        var fi = $('#pvAppealFile'), file = fi && fi.files && fi.files[0], btn = $('#pvAppealSend'), prog = $('#pvAppealProg');
        function finish(extra) {
            var body = { image_id: id, appeal_message: msg }; if (extra) { body.raw_key = extra.key; body.raw_name = extra.name; }
            post('submit_appeal', body).then(function (r) {
                if (r.success) { toast('Appeal sent'); closeModal($('#pvAppeal')); delete detailCache[id]; if (current === id) showPhoto(id, true); }
                else toast(r.error || 'Could not send appeal', true);
                btn.disabled = false; btn.textContent = 'Send appeal'; if (prog) prog.hidden = true;
            }).catch(function () { btn.disabled = false; btn.textContent = 'Send appeal'; toast('Could not send appeal', true); });
        }
        btn.disabled = true;
        if (!file) { finish(null); return; }
        if (file.size > 100 * 1024 * 1024) { btn.disabled = false; toast('The file must be 100 MB or smaller', true); return; }
        btn.textContent = 'Uploading…';
        post('appeal_raw', { csrf_token: CFG.csrfToken, image_id: id, name: file.name, size: file.size }).then(function (s) {
            if (!s.ok) { btn.disabled = false; btn.textContent = 'Send appeal'; toast(s.error || 'Could not upload the file', true); return; }
            var x = new XMLHttpRequest(); x.open('PUT', s.put_url, true);
            if (prog) { prog.hidden = false; prog.firstElementChild.style.width = '0%'; }
            x.upload.onprogress = function (ev) { if (ev.lengthComputable && prog) prog.firstElementChild.style.width = Math.round(ev.loaded * 100 / ev.total) + '%'; };
            x.onload = function () { if (x.status >= 200 && x.status < 300) finish({ key: s.key, name: file.name }); else { btn.disabled = false; btn.textContent = 'Send appeal'; toast('The file could not be uploaded. You can send the appeal without it.', true); } };
            x.onerror = function () { btn.disabled = false; btn.textContent = 'Send appeal'; toast('The file could not be uploaded. You can send the appeal without it.', true); };
            x.send(file);
        }).catch(function () { btn.disabled = false; btn.textContent = 'Send appeal'; toast('Could not start the upload', true); });
    });

    /* ------------------------------------------------------------ certificates, stats */
    var certOff = 0, certBusy = false;
    function loadCerts() {
        if (certBusy) return; certBusy = true;
        var grid = $('#pvCerts'), more = $('#pvCertMoreWrap');
        getJson('profile_certificates_ajax?username=' + encodeURIComponent(CFG.username) + '&offset=' + certOff).then(function (d) {
            if (!d.success) throw new Error();
            (d.certificates || []).forEach(function (c) {
                var a = document.createElement('button'); a.type = 'button'; a.className = 'pv-cert';
                a.innerHTML = '<span class="pv-cert-img">' + (c.image_url ? '<img src="' + esc(c.image_url) + '" alt="' + esc(c.certificate_type) + '" loading="lazy" decoding="async">' : '') + '</span>' +
                    '<span class="pv-cert-body"><span class="pv-cert-type">' + esc(c.certificate_type) + '</span><span class="pv-cert-ev">' + esc(c.event_name) + '</span>' + (c.event_date ? '<span class="pv-cert-dt">' + esc(c.event_date) + '</span>' : '') + '</span>';
                a.addEventListener('click', function () {
                    $('#pvCertT').textContent = c.certificate_type || 'Certificate';
                    $('#pvCertBody').innerHTML = '<div class="pv-cert-view">' + (c.image_url ? '<img src="' + esc(c.image_url) + '" alt="' + esc(c.certificate_type) + '">' : '') + '<p>' + esc(c.event_name) + (c.event_date ? ' · ' + esc(c.event_date) : '') + '</p>' +
                        (c.verify_url ? '<a class="pv-btn pv-btn-primary" href="' + esc(c.verify_url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i>Verify certificate</a>' : '') + '</div>';
                    openModal('pvCert');
                });
                grid.appendChild(a);
            });
            certOff += (d.certificates || []).length; more.hidden = !d.has_more;
        }).catch(function () { grid.innerHTML = '<p class="pv-hint">Could not load certificates.</p>'; }).then(function () { certBusy = false; });
    }
    var cm = $('#pvCertMore'); if (cm) cm.addEventListener('click', loadCerts);

    function loadStats() {
        var box = $('#pvStatsBody'); if (!box) return;
        getJson('profile_api?action=stats&user_id=' + encodeURIComponent(CFG.profileUid)).then(function (d) {
            if (!d.success) { box.innerHTML = '<p class="pv-hint">Stats are not available.</p>'; return; }
            var s = d.stats, num = function (v) { return v == null ? '–' : fmt(v); };
            var tile = function (k, v) { return '<div><dd>' + v + '</dd><dt>' + k + '</dt></div>'; };
            var h = '<div class="pv-st-sec"><h3 class="pv-st-h">Overview</h3><dl class="pv-statgrid">' +
                tile('Public photos', num(s.photos)) + tile('Photo views', num(s.views)) + tile('Likes received', num(s.likes)) + tile('Downloads', num(s.downloads)) +
                tile('Curated photos', num(s.curated)) + tile('Certificates', num(s.certificates)) + tile('Followers', num(s.followers)) + tile('Following', num(s.following)) + '</dl></div>';
            h += '<div class="pv-st-sec"><h3 class="pv-st-h">Performance</h3><dl class="pv-statgrid">' +
                tile('Avg. likes per photo', s.avg_likes == null ? '–' : s.avg_likes) + tile('Avg. views per photo', num(s.avg_views)) +
                tile('Approval rate', s.approval_rate == null ? '–' : s.approval_rate + '%') + tile('Photos this month', num(s.this_month)) +
                tile(s.best_month ? 'Best month · ' + s.best_month.n + ' photos' : 'Best month', s.best_month ? esc(s.best_month.label) : '–') + tile('Member since', esc(s.member_since || '–')) + '</dl></div>';
            var months = s.months || [], max = Math.max.apply(null, months.map(function (m) { return m.n; }).concat([1]));
            var cats = s.categories || [], cmax = Math.max.apply(null, cats.map(function (c) { return c.n; }).concat([1]));
            h += '<div class="pv-st-sec pv-st-two"><div class="pv-st-box"><h3 class="pv-st-h">Photos added, last 12 months</h3><div class="pv-months">' +
                months.map(function (m) { return '<div title="' + esc(m.label) + ': ' + m.n + '">' + (m.n ? '<em>' + m.n + '</em>' : '') + '<i style="height:' + Math.max(2, Math.round(m.n / max * 88)) + 'px"></i><span>' + esc(m.short) + '</span></div>'; }).join('') + '</div></div>' +
                '<div class="pv-st-box"><h3 class="pv-st-h">Top categories</h3>' + (cats.length ? '<ul class="pv-cats">' + cats.map(function (c) { return '<li><span>' + esc(c.name) + '</span><span>' + c.n + '</span><i style="--w:' + Math.round(c.n / cmax * 100) + '%"></i></li>'; }).join('') + '</ul>' : '<p class="pv-hint">No categories yet.</p>') + '</div></div>';
            if (s.best) h += '<div class="pv-st-sec"><h3 class="pv-st-h">Most liked photo</h3><div class="pv-st-box"><a class="pv-best" href="' + esc(s.best.url) + '"><img src="' + esc(s.best.thumb) + '" alt="" loading="lazy"><span><b>' + esc(s.best.title || 'Untitled') + '</b><span>' + fmt(s.best.likes) + ' likes</span></span></a></div></div>';
            box.innerHTML = h;
        }).catch(function () { box.innerHTML = '<p class="pv-hint">Could not load stats.</p>'; });
    }

    /* ------------------------------------------------------------ pick photos (featured, add to album) */
    var picker = { off: 0, selected: [], mode: '', more: false };
    function pickerOpen(mode, title, sub) {
        picker = { off: 0, selected: mode === 'pin' ? (CFG.pinnedIds || []).slice() : [], mode: mode, more: false };
        $('#pvPinsT').textContent = title; var sl = $('#pvPins .pv-subline'); if (sl) sl.textContent = sub; $('#pvPinGrid').innerHTML = ''; $('#pvPinSave').hidden = mode !== 'pin'; openModal('pvPins'); pickerLoad();
    }
    function pickerLoad() {
        getJson('get_eligible_images?offset=' + picker.off).then(function (d) {
            if (!d.success) return; var grid = $('#pvPinGrid');
            d.images.forEach(function (img) {
                var b = document.createElement('button'); b.type = 'button'; b.className = 'pv-pick-item' + (picker.selected.indexOf(img.id) > -1 ? ' is-on' : '');
                b.innerHTML = '<img src="' + esc(img.thumb_url || img.image_url) + '" alt="' + esc(img.title || '') + '" loading="lazy">';
                b.addEventListener('click', function () {
                    if (picker.mode === 'pin') {
                        var i = picker.selected.indexOf(img.id);
                        if (i > -1) picker.selected.splice(i, 1); else if (picker.selected.length >= 3) { toast('You can feature up to 3 photos', true); return; } else picker.selected.push(img.id);
                        b.classList.toggle('is-on', i < 0);
                    } else {
                        post('albums_ajax?action=add_image', { csrf_token: CFG.csrfToken, album_id: currentAlbum, image_id: img.id }).then(function (r) { if (r.success) { b.classList.add('is-on'); toast('Added to album'); } else toast(r.error || 'Could not add', true); });
                    }
                });
                grid.appendChild(b);
            });
            picker.off += d.images.length; picker.more = !!d.has_more; $('#pvPinMore').hidden = !picker.more;
        });
    }
    var pe = $('#pvPinEdit'); if (pe) pe.addEventListener('click', function () { pickerOpen('pin', 'Choose featured photos', 'Pick up to 3. They appear first on your profile.'); });
    var pm = $('#pvPinMore'); if (pm) pm.addEventListener('click', pickerLoad);
    var ps = $('#pvPinSave'); if (ps) ps.addEventListener('click', function () {
        ps.disabled = true; post('update_pinned_images', { csrf_token: CFG.csrfToken, image_ids: picker.selected }).then(function (r) { ps.disabled = false; if (r.success) { toast('Featured photos saved'); setTimeout(function () { location.reload(); }, 600); } else toast(r.error || 'Could not save', true); });
    });

    /* ------------------------------------------------------------ albums */
    var currentAlbum = 0;
    $$('[data-album]').forEach(function (b) { b.addEventListener('click', function () { openAlbum(+b.getAttribute('data-album'), b.getAttribute('data-title')); }); });
    function openAlbum(id, title) {
        currentAlbum = id; $('#pvAlbumT').textContent = title; var grid = $('#pvAlbumGrid'); grid.innerHTML = '<div class="pv-loading"><span class="pv-spin"></span></div>'; openModal('pvAlbum');
        getJson('albums_ajax?action=list_images&album_id=' + id + '&offset=0').then(function (d) {
            if (!d.success || !d.images.length) { grid.innerHTML = '<p class="pv-hint">No photos in this album yet.</p>'; return; }
            grid.innerHTML = '';
            d.images.forEach(function (img) {
                var b = document.createElement('button'); b.type = 'button'; b.className = 'pv-pick-item'; b.innerHTML = '<img src="' + esc(img.thumb_url || img.image_url) + '" alt="' + esc(img.title || '') + '" loading="lazy">';
                b.addEventListener('click', function () { viewList = d.images.map(function (x) { return { id: x.image_id, thumb: x.thumb_url || x.image_url, full: x.image_url, title: x.title, status: 'approved' }; }); closeModal($('#pvAlbum')); openViewer(img.image_id); });
                if (CFG.isOwner) { var x = document.createElement('span'); x.className = 'pv-linkbtn'; x.style.cssText = 'position:absolute;right:6px;top:6px;background:#fff;border-radius:99px;padding:2px 8px;font-size:11px;text-decoration:none'; x.textContent = 'Remove'; x.addEventListener('click', function (ev) { ev.stopPropagation(); post('albums_ajax?action=remove_image', { csrf_token: CFG.csrfToken, album_id: id, image_id: img.image_id }).then(function (r) { if (r.success) b.remove(); else toast(r.error || 'Could not remove', true); }); }); b.appendChild(x); }
                grid.appendChild(b);
            });
        }).catch(function () { grid.innerHTML = '<p class="pv-hint">Could not load the album.</p>'; });
    }
    var na = $('#pvNewAlbum'); if (na) na.addEventListener('click', function () { openModal('pvAlbumNew'); });
    var naf = $('#pvAlbumNewForm'); if (naf) naf.addEventListener('submit', function (e) {
        e.preventDefault(); var t = $('#pvAlbumTitle').value.trim(); if (!t) return;
        post('albums_ajax?action=create', { csrf_token: CFG.csrfToken, title: t, description: $('#pvAlbumDesc').value.trim() || null }).then(function (r) { if (r.success) { toast('Album created'); setTimeout(function () { location.href = location.pathname + '?tab=albums'; }, 500); } else toast(r.error || 'Could not create album', true); });
    });
    var ad = $('#pvAlbumDel'); if (ad) ad.addEventListener('click', function () {
        if (!confirm('Delete this album? The photos stay on your profile.')) return;
        post('albums_ajax?action=delete', { csrf_token: CFG.csrfToken, album_id: currentAlbum }).then(function (r) { if (r.success) { toast('Album deleted'); setTimeout(function () { location.href = location.pathname + '?tab=albums'; }, 500); } else toast(r.error || 'Could not delete', true); });
    });
    var aa = $('#pvAlbumAdd'); if (aa) aa.addEventListener('click', function () { closeModal($('#pvAlbum')); pickerOpen('album', 'Add photos to this album', 'Tap a photo to add it.'); });

    /* Profile views are counted by ImgTrack (the data-imgt-view attributes on the name), so nothing is sent from here. */

    /* ------------------------------------------------------------ open a photo from the address (?photo=CODE or ID) */
    var wantEdit = new URL(location.href).searchParams.get('edit');   // old edit_image links land here and open the edit window
    if (wantEdit && CFG.isOwner) {
        var es = document.createElement('script'); es.src = 'https://cdn.photozonegraphy.com/js/edit_request_modal.js?v=20261217a';
        es.onload = function () { window.pzgEditRequest.open(wantEdit); history.replaceState(null, '', location.pathname + location.search.replace(/[?&]edit=[^&]*/, '').replace(/^&/, '?')); };
        document.head.appendChild(es);
    }
    var want = new URL(location.href).searchParams.get('photo');
    if (want) {
        var isUid = /^\d{10,16}$/.test(want), isId = !isUid && /^\d+$/.test(want);   // the permanent Photo ID is the public way in; the old number and short code still work
        getJson('profile_api?action=detail&' + (isUid ? 'uid=' : isId ? 'id=' : 'code=') + encodeURIComponent(want)).then(function (r) {
            if (!r.success || +r.image.owner.id !== +CFG.profileUid) return; var d = r.image; detailCache[d.id] = d; viewList = [{ id: d.id, thumb: d.thumb, full: d.full, title: d.title, status: d.status }]; openViewer(d.id, true);
        }).catch(function () { });
    }
})();