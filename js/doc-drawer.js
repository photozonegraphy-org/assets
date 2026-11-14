/* ==========================================================================
   doc-drawer.js — PhotoZone Graphy
   On small screens the page sidebar (.toc-sidebar) becomes a floating topics
   panel. A small button at the top-left opens it. The button appears while the
   visitor scrolls or touches the screen and disappears after 3 seconds of no
   movement.

   SAFE TO PASTE AT THE END OF footer.js: it only runs on pages that load
   legal-pages.css and have a .toc-sidebar (legal pages and the Help Center),
   and does nothing anywhere else.

   Button text is chosen automatically:
     Help Center pages (<body class="hc-page">)  ->  "Help topics"
     Other pages                                 ->  first word of the page title + " topics"
                                                      (Terms topics, Privacy topics, Refund topics, AI topics)
   Override with:  <aside class="toc-sidebar" data-drawer-label="Policy topics">
   ========================================================================== */
;(function () {
  'use strict';

  var IDLE_MS = 3000;                        /* how long the button stays after the last movement */
  var root = document.documentElement;

  function init() {
    /* only on pages that use the shared document stylesheet */
    if (!document.querySelector('link[rel~="stylesheet"][href*="legal-pages"]')) return;
    var sb = document.querySelector('.toc-sidebar');
    if (!sb || sb.getAttribute('data-dd') === '1') return;
    sb.setAttribute('data-dd', '1');

    var mq = window.matchMedia('(max-width: 1080px)');

    /* label */
    var label = sb.getAttribute('data-drawer-label');
    if (!label) {
      if (document.body.classList.contains('hc-page')) {
        label = 'Help topics';
      } else {
        var h1 = document.querySelector('.ph-title') || document.querySelector('h1');
        var first = h1 ? h1.textContent.trim().split(/\s+/)[0] : '';
        label = first ? first + ' topics' : 'Topics';
      }
    }

    /* elements */
    if (!sb.id) sb.id = 'pz-sidebar';
    sb.setAttribute('aria-label', label);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd-toggle';
    btn.textContent = label;
    btn.setAttribute('aria-controls', sb.id);
    btn.setAttribute('aria-expanded', 'false');

    var backdrop = document.createElement('div');
    backdrop.className = 'dd-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    var head = document.createElement('div');
    head.className = 'dd-head';
    var title = document.createElement('span');
    title.className = 'dd-title';
    title.textContent = label;
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'dd-close';
    closeBtn.textContent = 'Close';
    head.appendChild(title);
    head.appendChild(closeBtn);
    sb.insertBefore(head, sb.firstChild);

    document.body.appendChild(backdrop);
    document.body.appendChild(btn);

    /* open / close */
    function isOpen() { return root.classList.contains('dd-open'); }

    function centerActive() {
      var a = sb.querySelector('.toc-link.active');
      if (!a) return;
      var offset = a.getBoundingClientRect().top - sb.getBoundingClientRect().top;
      sb.scrollTop += offset - sb.clientHeight / 2;
    }

    function open() {
      if (!mq.matches || isOpen()) return;
      clearTimeout(hideTimer);
      root.classList.add('dd-open');
      btn.setAttribute('aria-expanded', 'true');
      centerActive();
      try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      root.classList.remove('dd-open');
      btn.setAttribute('aria-expanded', 'false');
      if (returnFocus) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
      reveal();
    }

    /* the button shows on movement and hides after IDLE_MS without movement */
    var hideTimer = null;
    function reveal() {
      if (!mq.matches || isOpen()) return;
      root.classList.add('dd-show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        var busy = document.activeElement === btn || (btn.matches && btn.matches(':hover'));
        if (busy) { reveal(); return; }                 /* still being pointed at: keep it */
        root.classList.remove('dd-show');
      }, IDLE_MS);
    }

    ['scroll', 'touchstart', 'touchmove', 'wheel'].forEach(function (ev) {
      window.addEventListener(ev, reveal, { passive: true });
    });

    btn.addEventListener('click', open);
    closeBtn.addEventListener('click', function () { close(true); });
    backdrop.addEventListener('click', function () { close(false); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) close(true);
    });

    /* Tapping a topic or a section closes the panel first (capture phase), so the page's own
       scroll code runs on an unlocked page. The small arrow on a parent topic only expands it. */
    sb.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a.toc-link') : null;
      if (link) close(false);
    }, true);

    /* leaving the small layout (rotate, resize) resets everything */
    function onChange() {
      if (!mq.matches) {
        clearTimeout(hideTimer);
        root.classList.remove('dd-open', 'dd-show');
        btn.setAttribute('aria-expanded', 'false');
      } else {
        reveal();
      }
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);

    /* coming back with the browser's back button must not show an open panel */
    window.addEventListener('pageshow', function () { root.classList.remove('dd-open'); reveal(); });

    /* show the button briefly on arrival so visitors notice it */
    reveal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
