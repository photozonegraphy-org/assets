/* PhotoZone Cloud — interface helpers: search suggestions, phone upload button, menu layout. */
(function () {
'use strict';
const PZC = window.PZC; if (!PZC) return;
const h = PZC.h, $ = (id) => document.getElementById(id);

/* centre upload button in the phone bottom bar */
const add = $('pzcTabAdd');
if (add) add.addEventListener('click', () => { const b = $('pzcUploadBtn'); if (b) b.click(); });

/* the "More" menu becomes a grid sheet on phones */
const more = document.querySelector('.pzc-tabbar [data-more]');
if (more) more.addEventListener('click', () => setTimeout(() => { const m = document.querySelector('.pzc-menu'); if (m) m.classList.add('pzc-menu-grid'); }, 0));

/* search suggestions: what the search box understands, plus the people you have named */
const input = $('pzcSearch'), form = $('pzcSearchForm');
if (!input || !form) return;
const BASE = [['videos', 'All videos'], ['photos last month', 'Recent photos'], ['this year', 'Since January'], ['last year', 'The year before'], ['favorites', 'Your stars'],
  ['over 20mb', 'Large files'], ['documents', 'PDFs and documents'], ['raws', 'RAW files'], ['portrait', 'Tall photos'], ['dog', 'After a People & pets scan'], ['cat', 'After a People & pets scan']];
let people = null, active = -1;
const box = h('div', { class: 'pzc-suggest', role: 'listbox', hidden: true });
form.append(box);
const choose = (q) => { input.value = q; box.hidden = true; input.dispatchEvent(new Event('input', { bubbles: true })); };
function paint() {
  const v = input.value.trim().toLowerCase(), words = v.split(/\s+/), last = words[words.length - 1] || '';
  const all = (people || []).map((p) => [p, 'Person']).concat(BASE);
  const list = (v ? all.filter(([q]) => q.toLowerCase() !== v && (q.toLowerCase().startsWith(last) || q.toLowerCase().includes(v))) : all).slice(0, 7);
  active = -1;
  box.replaceChildren(h('b', { text: v ? 'Add to your search' : 'Try' }), ...list.map(([q, d]) => {
    const full = v && words.length > 1 && !q.toLowerCase().includes(v) ? words.slice(0, -1).join(' ') + ' ' + q : q;
    return h('button', { type: 'button', role: 'option', onmousedown: (e) => { e.preventDefault(); choose(full); } }, PZC.icon('search', 16), full, h('small', { text: d }));
  }));
  box.hidden = !list.length;
}
async function open() {
  paint();
  if (people === null) {
    people = [];
    try { const r = await PZC.api('vision.php', { method: 'GET', query: { mode: 'summary' } }); people = (r.people || []).map((p) => p.name).filter(Boolean).slice(0, 20); } catch (_) {}
    if (document.activeElement === input) paint();
  }
}
input.addEventListener('focus', open);
input.addEventListener('input', () => { if (document.activeElement === input) paint(); });
input.addEventListener('blur', () => { box.hidden = true; });
input.addEventListener('keydown', (e) => {
  const items = [...box.querySelectorAll('button')];
  if (e.key === 'Escape') { box.hidden = true; return; }
  if (box.hidden || !items.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((b, i) => b.classList.toggle('on', i === active)); }
  else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); items[active].dispatchEvent(new MouseEvent('mousedown')); }
  else if (e.key === 'Enter') box.hidden = true;
});
})();

/* One top bar on wide screens: Cloud's search and Upload move into the site header. If the header never loads, Cloud keeps its own bar. */
(function () {
'use strict';
const PZC = window.PZC; if (!PZC) return;
const top = document.querySelector('.pzc-top'), form = document.getElementById('pzcSearchForm'), up = document.getElementById('pzcUploadBtn');
if (!top || !form || !up) return;
const wide = window.matchMedia('(min-width: 768px)');
const home = { form: [form.parentNode, form.nextSibling], up: [up.parentNode, up.nextSibling] };
const back = (node, [parent, next]) => parent.insertBefore(node, next && next.parentNode === parent ? next : null);
const LINKS = [['Home', '/'], ['Gallery', '/gallery'], ['Contests', '/contests'], ['Community', '/community'], ['Pricing', '/pricing'], ['Help', '/help/']];
let apps = null;
function place() {
  const actions = document.querySelector('.pz-header .pz-actions'); if (!actions) return false;
  if (!apps) {
    apps = PZC.h('button', { type: 'button', class: 'pzc-apps', 'aria-label': 'PhotoZone pages', title: 'PhotoZone pages' }, PZC.icon('apps', 20));
    apps.addEventListener('click', () => PZC.menu(apps, LINKS.map(([label, url]) => ({ label, onClick: () => { location.href = url; } }))));
  }
  if (wide.matches) {
    actions.prepend(form, up);
    const auth = actions.querySelector('#pzAuth'); actions.insertBefore(apps, auth || null);
    document.documentElement.classList.add('pz-docked');
  } else {
    back(up, home.up); back(form, home.form); apps.remove();
    document.documentElement.classList.remove('pz-docked');
  }
  return true;
}
if (!place()) { const mo = new MutationObserver(() => { if (place()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 20000); }
wide.addEventListener('change', place);
})();
