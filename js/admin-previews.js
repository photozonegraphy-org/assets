/*! PhotoZone admin home: filter + animated previews. Upload to https://cdn.photozonegraphy.com/js/admin-previews.js
 * Same look as /tools (css/tools.css, .pzd-*). Each card has data-scene, data-v (colour or small detail) and data-caption.
 * The picture stands still (a settled frame) until the pointer is over the card, or the picture is pressed. Reduced motion: stays still.
 * Scenes: list chart cards shield photo doc mail cloud server trophy card layout gear chat sparkle pulse
 */
(() => {
  'use strict';
  const root = document.getElementById('admin-directory');
  if (!root) return;

  /* ---------- filter (same behaviour as tools.js) ---------- */
  const form = root.querySelector('form'), q = form.elements.q, group = form.elements.category;
  const norm = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const cards = Array.from(root.querySelectorAll('article'), (node) => ({
    node, terms: norm(node.textContent + ' ' + node.dataset.terms + ' ' + node.dataset.group),
  }));
  function update() {
    const tokens = norm(q.value).split(' ').filter(Boolean);
    let n = 0;
    for (const { node, terms } of cards) {
      node.hidden = !!((group.value && group.value !== node.dataset.group) || !tokens.every((t) => terms.includes(t)));
      if (!node.hidden) n++;
    }
    root.querySelector('[role=status]').textContent = n + ' of ' + cards.length + ' panels';
    root.querySelector('.pzd-empty').hidden = n !== 0;
  }
  form.hidden = false;
  const params = new URLSearchParams(location.search);
  q.value = (params.get('q') || '').slice(0, 120);
  if (params.has('category')) group.value = params.get('category');
  if (group.selectedIndex < 0) group.selectedIndex = 0;
  form.oninput = update; form.onchange = update;
  form.onreset = () => requestAnimationFrame(update);
  form.onsubmit = (e) => { e.preventDefault(); update(); };
  update();

  /* ---------- pictures ---------- */
  const C = { ink: '#172f46', muted: '#526679', line: '#cfdbe2', soft: '#eef4f7', white: '#fff', teal: '#00795f', blue: '#265ed4', red: '#c73343', gold: '#fdb44b' };
  const accent = (v) => ({ teal: C.teal, blue: C.blue, red: C.red, gold: C.gold }[v] || null);

  const style = document.createElement('style');
  style.textContent = `
.pzs .a{animation-duration:4s;animation-iteration-count:infinite;animation-play-state:paused;animation-timing-function:ease-in-out;transform-box:fill-box;transform-origin:center}
.pzd-demo.on .pzs .a{animation-play-state:running}
@media (prefers-reduced-motion:reduce){.pzs .a{animation:none!important}}
@keyframes pzs-slide{0%{opacity:0;transform:translateX(-26px)}28%,78%{opacity:1;transform:none}92%,100%{opacity:0;transform:translateX(18px)}}
@keyframes pzs-pop{0%,10%{opacity:0;transform:scale(.4)}34%{opacity:1;transform:scale(1.15)}46%,80%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.6)}}
@keyframes pzs-grow{0%{transform:scaleY(.08)}40%,82%{transform:scaleY(1)}100%{transform:scaleY(.08)}}
@keyframes pzs-line{0%{transform:scaleX(0)}40%,82%{transform:scaleX(1)}100%{transform:scaleX(0)}}
@keyframes pzs-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
@keyframes pzs-ring{0%{opacity:.7;transform:scale(.8)}100%{opacity:0;transform:scale(1.35)}}
@keyframes pzs-spin{to{transform:rotate(360deg)}}
@keyframes pzs-spinr{to{transform:rotate(-360deg)}}
@keyframes pzs-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes pzs-fly{0%{opacity:0;transform:translate(-70px,26px)}22%{opacity:1}60%{opacity:1;transform:translate(10px,-6px)}86%,100%{opacity:0;transform:translate(70px,-30px)}}
@keyframes pzs-draw{0%{stroke-dashoffset:var(--l)}45%,85%{stroke-dashoffset:0}100%{stroke-dashoffset:var(--l)}}
@keyframes pzs-blink{0%,40%,100%{opacity:1}50%,90%{opacity:.15}}
@keyframes pzs-sweep{0%{transform:translateX(-70px);opacity:0}15%,85%{opacity:.9}100%{transform:translateX(70px);opacity:0}}
@keyframes pzs-type{0%,100%{transform:translateY(0);opacity:.35}30%{transform:translateY(-4px);opacity:1}}
@keyframes pzs-drop{0%{opacity:0;transform:translateY(-34px)}35%,70%{opacity:1;transform:none}100%{opacity:0;transform:translateY(12px)}}
@keyframes pzs-tilt{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}`;
  document.head.appendChild(style);

  // a: an animated group. kf = keyframe name, i = step number (staggers the start; negative delays keep the still frame "settled")
  const a = (kf, i, inner, extra = '') => `<g class="a" style="animation-name:pzs-${kf};animation-delay:${(-2 + i * 0.18).toFixed(2)}s;${extra}">${inner}</g>`;
  const rect = (x, y, w, h, fill, r = 3, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const line = (x1, y1, x2, y2, stroke = C.line, w = 2.5) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const frame = (inner) => `<svg class="pzs" viewBox="0 0 292 190" aria-hidden="true" focusable="false"><rect width="292" height="190" fill="#fff"/><rect x="10" y="10" width="272" height="170" rx="10" fill="${C.soft}"/>${inner}</svg>`;
  const win = (inner, x = 40, y = 24, w = 212, h = 142) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#fff" stroke="${C.line}"/><rect x="${x}" y="${y}" width="${w}" height="16" rx="9" fill="${C.line}"/><rect x="${x}" y="${y + 8}" width="${w}" height="8" fill="${C.line}"/><circle cx="${x + 11}" cy="${y + 8}" r="2.6" fill="${C.red}"/><circle cx="${x + 20}" cy="${y + 8}" r="2.6" fill="${C.gold}"/><circle cx="${x + 29}" cy="${y + 8}" r="2.6" fill="${C.teal}"/>${inner}`;

  const marks = {
    check: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><path d="M${x - 4} ${y}l3 3 6-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    flag: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.red}"/><path d="M${x - 3} ${y + 5}V${y - 5}h7l-2 3 2 3h-7" stroke="#fff" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
    clock: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.blue}"/><path d="M${x} ${y - 5}V${y}l4 3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    x: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.red}"/><path d="M${x - 4} ${y - 4}l8 8m0-8l-8 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
    pair: (x, y, c) => `<rect x="${x - 9}" y="${y - 8}" width="11" height="11" rx="2" fill="${C.gold}"/><rect x="${x - 3}" y="${y - 3}" width="11" height="11" rx="2" fill="${C.teal}" opacity=".9"/>`,
    reply: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.blue}"/><path d="M${x + 3} ${y + 3}v-3q0-3-3-3h-4m2-3l-3 3 3 3" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    pen: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.gold}"/><path d="M${x - 4} ${y + 4}l1-4 6-6 3 3-6 6z" fill="#fff"/>`,
    dot: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`,
  };

  const scenes = {
    list(v) {
      const mk = marks[v] || marks.check, col = v === 'flag' || v === 'x' ? C.red : v === 'clock' || v === 'reply' ? C.blue : C.teal;
      let rows = '';
      for (let i = 0; i < 4; i++) {
        const y = 46 + i * 29;
        rows += a('slide', i, rect(50, y, 192, 23, C.soft, 5) + rect(55, y + 4, 21, 15, i % 2 ? C.gold : C.line, 3) + line(84, y + 9, 84 + 70 - i * 6, y + 9, C.muted, 3) + line(84, y + 16, 84 + 44, y + 16, C.line, 2.5));
        rows += a('pop', i + 3, mk(226, y + 11.5, col));
      }
      return win(rows);
    },
    chart(v) {
      const c = accent(v) || C.blue, h = [34, 58, 44, 78, 96];
      let bars = '';
      h.forEach((n, i) => { bars += a('grow', i, rect(66 + i * 36, 150 - n, 22, n, i === 4 ? c : C.line, 3), 'transform-origin:50% 100%'); });
      const path = 'M77 110L113 90L149 100L185 70L221 52';
      return win(`<path d="M52 150H246" stroke="${C.line}" stroke-width="2"/>${bars}<path class="a" d="${path}" stroke="${C.ink}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round" style="--l:200;stroke-dasharray:200;animation-name:pzs-draw;animation-delay:-2s"/>${a('pop', 4, `<circle cx="221" cy="52" r="5" fill="${c}"/>`)}`);
    },
    cards(v) {
      const c = accent(v) || C.teal;
      let out = '';
      for (let i = 0; i < 3; i++) {
        const x = 40 + i * 72;
        out += a('pop', i, rect(x, 50, 62, 96, '#fff', 8, `stroke="${C.line}"`) + `<circle cx="${x + 31}" cy="76" r="14" fill="${i === 1 ? c : C.line}"/><path d="M${x + 24} 80q7-12 14 0" fill="${C.white}" opacity=".7"/>` + line(x + 12, 104, x + 50, 104, C.muted, 3) + line(x + 18, 114, x + 44, 114, C.line, 2.5) + rect(x + 14, 126, 34, 9, i === 1 ? c : C.soft, 4.5));
      }
      return out;
    },
    shield(v) {
      const c = accent(v) || (v === 'lock' ? C.blue : C.teal);
      const inner = v === 'lock'
        ? `<rect x="130" y="86" width="32" height="26" rx="5" fill="#fff"/><path d="M137 86v-7a9 9 0 0118 0v7" stroke="#fff" stroke-width="4" fill="none"/>`
        : `<path d="M133 92l9 10 18-20" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<circle class="a" cx="146" cy="95" r="52" fill="none" stroke="${c}" stroke-width="3" style="animation-name:pzs-ring;animation-delay:-1s"/>`
        + a('pulse', 0, `<path d="M146 36l52 18v38q0 36-52 62-52-26-52-62V54z" fill="${c}"/>${inner}`)
        + `<g class="a" style="animation-name:pzs-sweep;animation-delay:-2s"><rect x="143" y="44" width="6" height="104" rx="3" fill="#fff" opacity=".35"/></g>`;
    },
    photo(v) {
      const c = accent(v) || C.teal;
      const tag = v === 'lock' ? a('pop', 3, `<rect x="212" y="108" width="28" height="22" rx="5" fill="${C.ink}"/><path d="M219 108v-5a7 7 0 0114 0v5" stroke="${C.ink}" stroke-width="3" fill="none"/>`)
        : v === 'red' ? a('pop', 3, marks.flag(226, 52, C.red)) : a('pop', 3, `<circle cx="226" cy="52" r="9" fill="${c}"/><path d="M222 52l3 3 5-6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
      return win(`<rect x="54" y="46" width="184" height="80" rx="6" fill="#bcd3e4"/>${a('float', 0, '<circle cx="204" cy="68" r="13" fill="#fff3ce"/>')}<path d="M54 126L102 78l30 34 26-24 80 38v0H54z" fill="#4e7a99"/><path d="M54 126l60-34 36 24 88-14v24z" fill="#2e5470"/>`
        + a('line', 1, line(54, 140, 170, 140, C.muted, 3.5), 'transform-origin:0 50%') + a('line', 2, line(54, 150, 130, 150, C.line, 3), 'transform-origin:0 50%') + tag);
    },
    doc(v) {
      const c = accent(v) || C.blue;
      let lines = '';
      for (let i = 0; i < 5; i++) lines += a('line', i, line(100, 70 + i * 17, 100 + (i === 4 ? 50 : 92), 70 + i * 17, i === 0 ? C.ink : C.line, i === 0 ? 4 : 3), 'transform-origin:0 50%');
      const stamp = v === 'stamp' ? a('pop', 5, `<circle cx="196" cy="140" r="17" fill="none" stroke="${C.red}" stroke-width="3"/><path d="M188 140l6 6 11-12" stroke="${C.red}" stroke-width="3" fill="none" stroke-linecap="round"/>`)
        : v === 'stars' ? a('pop', 5, '<path d="M170 138l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="' + C.gold + '"/>') : a('pop', 5, marks.pen(206, 140, c));
      return `${a('pulse', 0, rect(76, 30, 140, 132, '#fff', 8, `stroke="${C.line}"`) + rect(76, 30, 140, 10, c, 8) + rect(76, 36, 140, 6, c, 0))}${lines}${stamp}`;
    },
    mail(v) {
      const c = accent(v) || C.blue;
      const extra = v === 'bell' ? a('pop', 3, `<circle cx="214" cy="52" r="15" fill="${C.gold}"/><path d="M214 44a6 6 0 016 6v5l3 3h-18l3-3v-5a6 6 0 016-6zm-3 17h6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)
        : v === 'wave' ? `<g class="a" style="animation-name:pzs-ring;animation-delay:-1s"><circle cx="146" cy="100" r="60" fill="none" stroke="${c}" stroke-width="3"/></g><g class="a" style="animation-name:pzs-ring;animation-delay:-2.2s"><circle cx="146" cy="100" r="60" fill="none" stroke="${c}" stroke-width="3"/></g>`
        : a('fly', 0, `<path d="M0 0l30 12-30 12 6-12z" fill="${c}" transform="translate(190 56)"/>`);
      return `${a('pulse', 0, rect(76, 74, 140, 82, '#fff', 8, `stroke="${C.line}"`) + `<path d="M80 80l66 46 66-46" stroke="${C.muted}" stroke-width="3" fill="none" stroke-linejoin="round"/>` + line(96, 146, 132, 146, C.line, 3) + line(160, 146, 196, 146, C.line, 3))}${extra}`;
    },
    cloud(v) {
      const c = accent(v) || C.blue;
      const arrow = v === 'down' ? a('float', 0, `<path d="M146 80v36m-12-12l12 12 12-12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
        : a('float', 0, `<path d="M146 116V80m-12 12l12-12 12 12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      const bar = v === 'bar' ? rect(86, 148, 120, 9, C.line, 4.5) + a('line', 2, rect(86, 148, 78, 9, C.teal, 4.5), 'transform-origin:0 50%') : '';
      return `${a('pulse', 0, `<path d="M96 126a26 26 0 010-52 36 36 0 0170-8 30 30 0 0124 60z" fill="${c}"/>`)}${arrow}${bar}`;
    },
    server(v) {
      let out = '';
      for (let i = 0; i < 3; i++) {
        const y = 40 + i * 40;
        out += a('slide', i, rect(70, y, 152, 32, '#fff', 7, `stroke="${C.line}"`) + rect(80, y + 10, 62, 12, C.soft, 3) + `<g class="a" style="animation-name:pzs-blink;animation-delay:${-0.7 * i}s"><circle cx="194" cy="${y + 16}" r="5" fill="${C.teal}"/></g><circle cx="208" cy="${y + 16}" r="5" fill="${i === 1 ? C.gold : C.line}"/>`);
      }
      return out;
    },
    trophy(v) {
      const c = accent(v) || C.gold;
      return a('pulse', 0, `<path d="M112 46h68v34q0 30-34 34-34-4-34-34z" fill="${c}"/><path d="M112 54H94q-4 26 22 34M180 54h18q4 26-22 34" stroke="${c}" stroke-width="6" fill="none"/><rect x="140" y="112" width="12" height="22" fill="${c}"/><rect x="118" y="134" width="56" height="12" rx="4" fill="${C.ink}"/>`)
        + a('pop', 1, '<path d="M60 66l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="' + C.gold + '"/>')
        + a('pop', 2, '<path d="M232 90l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z" fill="' + C.teal + '"/>')
        + a('pop', 3, `<circle cx="146" cy="70" r="10" fill="#fff" opacity=".5"/>`);
    },
    card(v) {
      const c = accent(v) || C.blue;
      return a('tilt', 0, rect(62, 56, 168, 100, c, 12) + rect(62, 78, 168, 16, C.ink, 0, 'opacity=".85"') + line(78, 124, 130, 124, '#fff', 4) + line(78, 138, 108, 138, '#fff', 3) + rect(190, 118, 26, 20, C.gold, 5))
        + a('drop', 1, `<circle cx="226" cy="48" r="13" fill="${C.gold}"/><path d="M220 48h12m-6-6v12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`)
        + a('pop', 4, marks.check(70, 52, C.teal));
    },
    layout(v) {
      const c = accent(v) || C.blue;
      return win(a('slide', 0, rect(52, 46, 188, 22, c, 5)) + a('slide', 1, rect(52, 74, 90, 52, C.line, 5)) + a('slide', 2, rect(148, 74, 92, 24, C.soft, 5, `stroke="${C.line}"`))
        + a('slide', 3, rect(148, 104, 92, 22, C.soft, 5, `stroke="${C.line}"`)) + a('slide', 4, line(52, 140, 240, 140, C.line, 3) + line(52, 150, 170, 150, C.line, 3))
        + a('pop', 5, '<path d="M200 112l0 24 7-6 6 12 5-3-6-11 9-1z" fill="' + C.ink + '"/>'));
    },
    gear(v) {
      const c = accent(v) || C.blue;
      const g = (cx, cy, r, col, anim) => { let t = ''; for (let i = 0; i < 8; i++) t += `<rect x="${cx - 5}" y="${cy - r - 8}" width="10" height="14" rx="2" fill="${col}" transform="rotate(${i * 45} ${cx} ${cy})"/>`; return `<g class="a" style="animation-name:${anim};animation-duration:6s;animation-timing-function:linear;transform-origin:${cx}px ${cy}px;transform-box:view-box;animation-delay:-1s">${t}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/><circle cx="${cx}" cy="${cy}" r="${r / 2.4}" fill="${C.soft}"/></g>`; };
      return g(122, 98, 30, c, 'pzs-spin') + g(184, 70, 20, C.gold, 'pzs-spinr') + a('pop', 3, marks.check(214, 140, C.teal));
    },
    chat(v) {
      const c = accent(v) || C.teal;
      return a('slide', 0, rect(50, 44, 128, 34, '#fff', 12, `stroke="${C.line}"`) + line(64, 56, 150, 56, C.muted, 3) + line(64, 67, 118, 67, C.line, 2.5))
        + a('slide', 1, rect(114, 88, 128, 34, c, 12) + line(128, 100, 214, 100, '#fff', 3) + line(128, 111, 180, 111, '#fff', 2.5))
        + a('slide', 2, rect(50, 132, 70, 28, '#fff', 12, `stroke="${C.line}"`) + [0, 1, 2].map((i) => `<g class="a" style="animation-name:pzs-type;animation-duration:1.2s;animation-delay:${-i * 0.2}s"><circle cx="${68 + i * 16}" cy="146" r="4" fill="${C.muted}"/></g>`).join(''));
    },
    sparkle(v) {
      const c = accent(v) || C.blue;
      const star = (x, y, s, col) => `<path d="M${x} ${y - s}q2 ${s - 2} ${s} ${s}-${s - 2} 2-${s} ${s}-2-${s - 2}-${s}-${s} ${s - 2}-2 ${s}-${s}z" fill="${col}"/>`;
      return a('pulse', 0, star(146, 96, 46, c)) + `<g class="a" style="animation-name:pzs-spin;animation-duration:8s;animation-timing-function:linear;transform-origin:146px 96px;transform-box:view-box">${star(214, 54, 14, C.gold)}</g>`
        + a('pop', 2, star(80, 138, 16, C.teal)) + a('float', 3, star(220, 140, 10, C.blue));
    },
    pulse(v) {
      const c = accent(v) || C.teal;
      return win(`<path d="M52 108H92l12-28 18 58 16-44 12 14h44" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round" class="a" style="--l:340;stroke-dasharray:340;animation-name:pzs-draw;animation-delay:-2s"/>${a('pop', 3, `<circle cx="228" cy="108" r="6" fill="${c}"/>`)}${line(52, 146, 120, 146, C.line, 3)}${line(52, 156, 90, 156, C.line, 2.5)}`);
    },
  };

  /* ---------- fill the cards ---------- */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let current = null;
  const stop = () => { if (current) { current.classList.remove('on'); current.setAttribute('aria-pressed', 'false'); current = null; } };
  const play = (btn) => { if (reduced.matches) return; if (current && current !== btn) stop(); btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); current = btn; };
  for (const card of root.querySelectorAll('article[data-scene]')) {
    const btn = card.querySelector('.pzd-demo'), make = scenes[card.dataset.scene] || scenes.layout;
    btn.innerHTML = frame(make(card.dataset.v || '')) + `<span class="pz-caption"><b>${esc((card.dataset.group || '').split(' ')[0].toUpperCase())}</b> ${esc(card.dataset.caption || '')}</span>`;
    btn.setAttribute('aria-label', 'Animate the preview of ' + card.querySelector('h3').textContent.trim());
    btn.setAttribute('aria-pressed', 'false');
    btn.hidden = false;
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(btn); });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && current === btn) stop(); });
    btn.addEventListener('click', () => { if (current === btn) stop(); else play(btn); });
    btn.addEventListener('blur', () => { if (current === btn) stop(); });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  form.addEventListener('input', stop);
})();
