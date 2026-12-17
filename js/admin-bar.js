/*! PhotoZone "Admin panels" jump button. Upload to https://cdn.photozonegraphy.com/js/admin-bar.js
 * Every admin page loads it with one script tag. It asks /admin/admin_hub_links for the panels THIS member may open
 * and shows a small button (bottom left) that opens a searchable list. Nothing is shown to people without staff access.
 */
(() => {
  'use strict';
  if (window.__pzAdminBar || window.top !== window.self) return;
  window.__pzAdminBar = 1;
  if (/^\/admin\/?(index(\.php)?)?$/.test(location.pathname)) return;   // the admin home is the list itself

  const css = `
#pzab-btn{position:fixed;left:14px;bottom:14px;z-index:9990;display:flex;align-items:center;gap:7px;padding:9px 14px;border:1px solid #cfdbe2;border-radius:999px;background:#fff;color:#172f46;font:700 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 4px 18px rgba(23,47,70,.16);cursor:pointer}
#pzab-btn:hover{background:#eef8f4;border-color:#799e91}
#pzab-btn svg{width:15px;height:15px}
#pzab-box{position:fixed;left:14px;bottom:60px;z-index:9991;width:min(380px,calc(100vw - 28px));max-height:min(72vh,560px);display:flex;flex-direction:column;background:#fff;color:#172f46;border:1px solid #cfdbe2;border-radius:12px;box-shadow:0 14px 44px rgba(23,47,70,.24);font:500 13.5px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}
#pzab-box[hidden]{display:none}
#pzab-box header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #e7ebe9}
#pzab-box input{flex:1;min-width:0;padding:8px 10px;border:1px solid #e7ebe9;border-radius:7px;background:#f4f6f5;font:inherit;color:inherit}
#pzab-box input:focus{outline:2px solid #00684d;outline-offset:1px}
#pzab-box a.home{white-space:nowrap;padding:7px 10px;border:1px solid #cfdbe2;border-radius:7px;color:#00694e;font-weight:700;text-decoration:none}
#pzab-list{overflow:auto;padding:4px 6px 8px}
#pzab-list h4{margin:10px 6px 3px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#53635e}
#pzab-list a{display:block;padding:7px 8px;border-radius:6px;color:inherit;text-decoration:none}
#pzab-list a:hover,#pzab-list a:focus-visible{background:#eef8f4;outline:0}
#pzab-list a small{display:block;color:#53635e;font-size:12px}
#pzab-list a.on{background:#dcf6ed;font-weight:700}
#pzab-list p{margin:14px 8px;color:#53635e}
@media print{#pzab-btn,#pzab-box{display:none}}`;

  const el = (tag, attrs = {}, text = '') => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; };

  fetch('/admin/admin_hub_links', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d && d.items && d.items.length) build(d); })
    .catch(() => { });

  function build(d) {
    const st = el('style'); st.textContent = css; document.head.appendChild(st);
    const btn = el('button', { id: 'pzab-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'pzab-box' });
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z"/></svg>';
    btn.appendChild(document.createTextNode('Admin panels'));
    const box = el('div', { id: 'pzab-box', role: 'dialog', 'aria-label': 'Admin panels' }); box.hidden = true;
    const head = el('header');
    const input = el('input', { type: 'search', placeholder: 'Find a panel', 'aria-label': 'Find a panel', maxlength: '80', autocomplete: 'off' });
    const home = el('a', { class: 'home', href: d.home || '/admin/' }, 'All panels');
    head.append(input, home);
    const list = el('div', { id: 'pzab-list' });
    box.append(head, list);
    document.body.append(btn, box);

    const here = location.pathname.replace(/\.php$/, '');
    const same = (u) => u.split('?')[0].replace(/\.php$/, '') === here && (!u.includes('?') || location.search.includes(u.split('?')[1]));
    const norm = (s) => s.toLowerCase();
    function draw() {
      const t = norm(input.value.trim());
      list.textContent = '';
      let last = '', n = 0;
      for (const it of d.items) {
        if (t && !(norm(it.t) + ' ' + norm(it.d) + ' ' + norm(it.g)).includes(t)) continue;
        if (it.g !== last) { list.appendChild(el('h4', {}, it.g)); last = it.g; }
        const a = el('a', { href: it.u }, it.t);
        if (same(it.u)) { a.className = 'on'; a.setAttribute('aria-current', 'page'); }
        a.appendChild(el('small', {}, it.d));
        list.appendChild(a); n++;
      }
      if (!n) list.appendChild(el('p', {}, 'No panel matches that.'));
    }
    const open = (on) => { box.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) { draw(); input.focus(); } };
    btn.addEventListener('click', () => open(box.hidden));
    input.addEventListener('input', draw);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { open(false); btn.focus(); } });
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !btn.contains(e.target)) open(false); });
  }
})();
