/* contests_v2.js: behaviour for the contests page. Everything works without it (content is already in the HTML);
   this only adds filtering, live countdowns, the video player, the enlarged-image view and the section menu. */
(function () {
    'use strict';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    /* ───── section menu ───── */
    (function () {
        var nav = $('#jump'), btn = $('#jumpBtn'), list = $('#jumpList');
        if (!nav || !btn || !list) return;
        var secs = $$('.sec[data-nav]');
        if (secs.length < 3) return;
        list.innerHTML = secs.map(function (s) { return '<li><a href="#' + esc(s.id) + '">' + esc(s.getAttribute('data-nav')) + '</a></li>'; }).join('');
        nav.hidden = false;
        function setOpen(o) { list.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); }
        btn.addEventListener('click', function () { setOpen(list.hidden); });
        list.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
        document.addEventListener('click', function (e) { if (!nav.contains(e.target)) setOpen(false); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (en) {
                en.forEach(function (x) { if (x.isIntersecting) $$('a', list).forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
            }, { rootMargin: '-40% 0px -55% 0px' });
            secs.forEach(function (s) { io.observe(s); });
        }
    })();

    /* ───── video: load the player only when asked ───── */
    document.addEventListener('click', function (e) {
        var b = e.target.closest('.vid-play');
        if (!b) return;
        var frame = b.closest('.vid-frame'); if (!frame) return;
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.getAttribute('data-yt')) + '?autoplay=1&rel=0&modestbranding=1';
        f.title = b.getAttribute('data-title') || 'Video';
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        f.setAttribute('allowfullscreen', '');
        frame.innerHTML = ''; frame.appendChild(f);
    });

    /* ───── enlarged image (posters and certificates) ───── */
    var lb = $('#lb');
    if (lb) {
        var lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbLink = $('#lbLink');
        document.addEventListener('click', function (e) {
            var t = e.target.closest('[data-lb]');
            if (t) {
                e.preventDefault();
                if (typeof lb.showModal !== 'function') { window.open(t.getAttribute('data-lb'), '_blank', 'noopener'); return; }
                lbImg.src = t.getAttribute('data-lb');
                lbImg.alt = (t.getAttribute('data-cap') || '').split(' | ')[0];
                lbCap.textContent = (t.getAttribute('data-cap') || '').replace(' | ', ', ');
                lbLink.hidden = true;
                lb.showModal();
                return;
            }
            if (e.target === lb || e.target.closest('.lb-x')) lb.close();
        });
        lb.addEventListener('close', function () { lbImg.removeAttribute('src'); });
    }

    /* ───── certificate marquee: runs on CSS alone; this only sets the speed and saves work off-screen ───── */
    $$('[data-marquee]').forEach(function (box) {
        var track = $('.cmarq-track', box);
        if (!track) return;
        var SPEED = 46;                                   /* pixels per second */
        function setSpeed() {
            var half = track.scrollWidth / 2;
            if (half > 0) track.style.setProperty('--dur', Math.max(30, half / SPEED).toFixed(1) + 's');
        }
        setSpeed();
        var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(setSpeed, 400); });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) { box.classList.toggle('is-off', !en[0].isIntersecting); }, { rootMargin: '120px 0px' }).observe(box);
        }
        /* touch screens have no hover: holding a finger on it pauses it */
        var hold;
        box.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; clearTimeout(hold); box.classList.add('is-held'); });
        ['pointerup', 'pointercancel'].forEach(function (ev) {
            box.addEventListener(ev, function (e) { if (e.pointerType === 'mouse') return; clearTimeout(hold); hold = setTimeout(function () { box.classList.remove('is-held'); }, 1800); });
        });
    });

    /* ───── "Show another set" (featured, curated) and "Show more photos" (gallery) ───── */
    function feed(kind, seed, offset) {
        return fetch(location.pathname + '?feed=' + encodeURIComponent(kind) + '&seed=' + encodeURIComponent(seed) + '&offset=' + offset, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
            .then(function (r) { if (!r.ok) throw new Error('feed'); return r.json(); });
    }
    function newSeed() { var a = new Uint8Array(4); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    document.addEventListener('click', function (e) {
        var sh = e.target.closest('[data-shuffle]');
        if (sh) {
            var kind = sh.getAttribute('data-shuffle'), grid = $('[data-feed-grid="' + kind + '"]');
            if (!grid || sh.disabled) return;
            sh.disabled = true; grid.classList.add('busy');
            feed(kind, newSeed(), 0).then(function (d) {
                if (d.html) { grid.innerHTML = d.html; }
            }).catch(function () {}).then(function () { sh.disabled = false; grid.classList.remove('busy'); });
            return;
        }
        var more = e.target.closest('[data-gallery-more]');
        if (more) {
            var g = $('[data-feed-gallery]'); if (!g || more.disabled) return;
            more.disabled = true; g.classList.add('is-loading');
            feed('gallery', g.getAttribute('data-seed'), parseInt(g.getAttribute('data-next'), 10) || 0).then(function (d) {
                if (d.html) g.insertAdjacentHTML('beforeend', d.html);
                g.setAttribute('data-next', d.next);
                if (!d.more || !d.html) more.hidden = true;
            }).catch(function () {}).then(function () { more.disabled = false; g.classList.remove('is-loading'); });
        }
    });

    /* ───── countdowns and the visitor's own time ───── */
    function tick() {
        var now = Date.now();
        $$('[data-target]').forEach(function (el) {
            var ms = Date.parse(el.getAttribute('data-target')) - now;
            if (isNaN(ms)) return;
            if (ms <= 0) { el.textContent = el.getAttribute('data-done') || ''; return; }
            var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
            el.textContent = (el.getAttribute('data-prefix') || '') + (d ? d + 'd ' : '') + pad(h) + 'h ' + pad(m) + 'm ' + pad(x) + 's';
        });
    }
    tick(); setInterval(tick, 1000);
    $$('.lt[data-utc]').forEach(function (el) {
        try {
            var d = new Date(el.getAttribute('data-utc'));
            if (!isNaN(d)) el.textContent = 'Your time: ' + d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        } catch (e) {}
    });

    /* ───── filter, search, "show more past contests" ───── */
    var state = { f: 'all', q: '', all: false };
    var panels = $$('.cp');
    function apply() {
        var vis = 0;
        panels.forEach(function (p) {
            var okF = state.f === 'all' || (state.f === 'local' ? p.getAttribute('data-local') === '1' : p.getAttribute('data-state') === state.f);
            var okQ = !state.q || (p.getAttribute('data-q') || '').indexOf(state.q) > -1;
            var extra = p.hasAttribute('data-extra') && !state.all && state.f !== 'closed' && !state.q;
            var show = okF && okQ && !extra;
            p.hidden = !show; if (show) vis++;
        });
        $$('.cgroup').forEach(function (g) { g.hidden = !$$('.cp', g).some(function (p) { return !p.hidden; }); });
        var more = $('[data-more-past]');
        if (more) more.parentNode.hidden = state.all || state.q !== '' || state.f === 'closed' || state.f === 'open' || state.f === 'soon';
        var empty = $('[data-cf-empty]'); if (empty) empty.hidden = vis > 0;
    }
    $$('.cf-chips button').forEach(function (b) {
        b.addEventListener('click', function () {
            state.f = b.getAttribute('data-f');
            $$('.cf-chips button').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            apply();
        });
    });
    var search = $('[data-cf-search]');
    if (search) search.addEventListener('input', function () { state.q = search.value.trim().toLowerCase(); apply(); });
    var more = $('[data-more-past]');
    if (more) more.addEventListener('click', function () { state.all = true; apply(); });
    apply();

    /* ───── long descriptions: clamp, with a "Read more" button ───── */
    function clamp() {
        $$('[data-clamp]').forEach(function (el) {
            if (el.getAttribute('data-clamped')) return;
            el.classList.add('is-clamped');
            if (el.scrollHeight <= el.clientHeight + 6) { el.classList.remove('is-clamped'); return; }
            el.setAttribute('data-clamped', '1');
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'linkbtn cp-readmore'; b.textContent = 'Read the full description'; b.setAttribute('aria-expanded', 'false');
            b.addEventListener('click', function () {
                var open = el.classList.toggle('open');
                b.textContent = open ? 'Show less' : 'Read the full description';
                b.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            el.parentNode.insertBefore(b, el.nextSibling);
        });
    }
    clamp();
    window.addEventListener('load', clamp);

    /* ───── open / close every detail of a contest, share ───── */
    document.addEventListener('click', function (e) {
        var x = e.target.closest('[data-expand]');
        if (x) {
            var art = x.closest('.cp'), ds = $$('details.acc', art);
            var openIt = ds.some(function (d) { return !d.open; });
            ds.forEach(function (d) { d.open = openIt; });
            x.textContent = openIt ? 'Close all details' : 'Open all details';
            if (openIt) { var m = $('.cp-more', art); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
            return;
        }
        var s = e.target.closest('[data-share]');
        if (s) {
            var url = s.getAttribute('data-url'), title = s.getAttribute('data-title');
            if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
            var done = function () { var t = s.textContent; s.textContent = 'Link copied'; setTimeout(function () { s.textContent = t; }, 2000); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link', url); });
            else window.prompt('Copy this link', url);
        }
    });

    /* ───── arriving on #contest-12: make sure it is visible and in view ───── */
    var m = /^#contest-(\d+)$/.exec(location.hash);
    if (m) {
        var target = document.getElementById('contest-' + m[1]);
        if (target) {
            if (target.hidden || target.hasAttribute('data-extra')) { state.all = true; apply(); }
            setTimeout(function () { target.scrollIntoView({ block: 'start' }); target.classList.add('hl'); setTimeout(function () { target.classList.remove('hl'); }, 4000); }, 60);
        }
    }

    /* ───── certificate marquee: each certificate takes the real shape of its picture (portrait or landscape) ───── */
    (function () {
        function fit(img) {
            if (!img.naturalWidth || !img.naturalHeight) return;
            var li = img.closest('.cc'); if (!li) return;
            var r = Math.round(img.naturalWidth / img.naturalHeight * 10000) / 10000, id = li.getAttribute('data-cid');
            $$('.cc[data-cid]').forEach(function (x) { if (x.getAttribute('data-cid') === id) x.style.setProperty('--r', r); });
        }
        function all() { $$('.cc img[data-fit]').forEach(function (i) { if (i.complete) fit(i); else i.addEventListener('load', function () { fit(i); }, { once: true }); }); }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
    })();
})();

// Refresh the rendered list only when a deadline, state or available capacity changes.
(function(){
 const cards=[...document.querySelectorAll('.cp[data-watch]')];
 if(!cards.length)return;
 let timer,busy=false;
 async function poll(){
  clearTimeout(timer);
  if(document.hidden||busy)return;
  busy=true;
  try{
   const r=await fetch('/contests/submit_api?a=watch',{credentials:'omit',cache:'no-store'});
   const data=await r.json();if(!r.ok||!data.ok)return;
   for(const card of cards){
    const current=data.rows[card.dataset.watch];
    if(!current||current.state!==card.dataset.state){
     card.querySelectorAll('a[href*="/contests/upload/"]').forEach(a=>{a.removeAttribute('href');a.textContent='Entries closed';});
     if(!document.querySelector('dialog[open],input:focus,textarea:focus')){location.reload();return;}
     continue;
    }
    const quota=current.quota;
    if(current.state!=='open'||!quota?.limit)continue;
    const action=card.querySelector('[data-enter]');
    if(action){
     if(quota.full)action.removeAttribute('href');else action.href=action.dataset.enter;
     action.setAttribute('aria-disabled',String(quota.full));action.textContent=quota.full?'Quota full':'Participate';
     action.classList.toggle('is-off',quota.full);
    }
    for(const e of card.querySelectorAll('[data-spots]'))e.textContent=quota.full?'Quota full':quota.left+' of '+quota.limit+' left';
   }
  }catch{}finally{busy=false;if(!document.hidden)timer=setTimeout(poll,15000);}
 }
 document.addEventListener('visibilitychange',poll);
 timer=setTimeout(poll,15000);
})();
