/* PhotoZone Graphy. All rights reserved. */
/* Settings: after a reload the same section opens, the same dropdowns are open and the page is at the same place. A link ending in #id (for example #svcBackups) opens that dropdown and goes there. */
(function () {
  'use strict';
  var KEY = 'pzs_view_v1', restoring = true, userMoved = false, timer = 0;
  function navType() { try { var n = performance.getEntriesByType('navigation')[0]; return n ? n.type : ''; } catch (e) { return ''; } }
  function read() { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function write(o) { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private mode: nothing is remembered */ } }
  function section() { var p = document.querySelector('.st-panel.active'); return p ? p.dataset.panel : ''; }
  function keyOf(d) {
    if (d.id) return d.id;
    var p = d.closest('.st-panel'); if (!p) return '';
    return p.dataset.panel + ':' + Array.prototype.indexOf.call(p.querySelectorAll('details'), d);
  }
  function byKey(k) {
    var el = document.getElementById(k); if (el && el.tagName === 'DETAILS') return el;
    var m = /^([a-z]+):(\d+)$/.exec(k); if (!m) return null;
    var p = document.querySelector('.st-panel[data-panel="' + m[1] + '"]'); return p ? p.querySelectorAll('details')[Number(m[2])] || null : null;
  }
  function save() {
    if (restoring) return;
    var open = []; Array.prototype.forEach.call(document.querySelectorAll('.st-panel details[open]'), function (d) { var k = keyOf(d); if (k) open.push(k); });
    write({ section: section(), open: open, y: Math.round(window.scrollY || 0) });
  }
  function later() { clearTimeout(timer); timer = setTimeout(save, 250); }
  function showSection(name) { var b = document.querySelector('.settings-nav-item[data-section="' + name + '"]'); if (b && section() !== name) b.click(); }
  function openChain(el) { var d = el.closest ? el.closest('details') : null; while (d) { d.open = true; d = d.parentElement ? d.parentElement.closest('details') : null; } }

  function restore() {
    var h = decodeURIComponent((location.hash || '').slice(1)), target = h ? document.getElementById(h) : null;
    if (target) {
      var panel = target.closest('.st-panel'); if (panel) showSection(panel.dataset.panel);
      openChain(target); if (target.tagName === 'DETAILS') target.open = true;
      setTimeout(function () { try { target.scrollIntoView({ block: 'start' }); } catch (e) { } }, 120);
      return;
    }
    var t = navType(); if (t !== 'reload' && t !== 'back_forward') return;
    var st = read(); if (!st.section) return;
    if (!/[?&]section=/.test(location.search)) showSection(st.section);
    if (st.section !== section()) return;
    (st.open || []).forEach(function (k) { var d = byKey(k); if (d && d.closest('.st-panel.active')) d.open = true; });
    var tries = 0;
    (function go() { if (userMoved || tries++ > 4) return; window.scrollTo(0, st.y || 0); setTimeout(go, tries === 1 ? 150 : 450); })();
  }

  document.addEventListener('toggle', function (e) {
    var d = e.target; if (restoring || !d || d.tagName !== 'DETAILS') return;
    if (d.open && d.id && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.search + '#' + d.id); } catch (x) { } }
    else if (!d.open && d.id && location.hash === '#' + d.id && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.search); } catch (x) { } }
    later();
  }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.settings-nav-item')) { if (location.hash && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.search); } catch (x) { } } setTimeout(save, 400); } });
  window.addEventListener('scroll', later, { passive: true });
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (n) { window.addEventListener(n, function () { userMoved = true; }, { passive: true, once: true }); });
  window.addEventListener('pagehide', function () { restoring = false; save(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { restoring = false; save(); } });

  function init() { restore(); setTimeout(function () { restoring = false; save(); }, 700); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
