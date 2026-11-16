(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString();
const bytes = n => { n = Number(n || 0); for (const [l, s] of [['TB', 1099511627776], ['GB', 1073741824], ['MB', 1048576], ['KB', 1024]]) if (n >= s) return (n / s).toFixed(2) + ' ' + l; return Math.round(n) + ' B'; };
const OUT = { 0: '', 1: 'clicked', 2: 'Enter', 3: 'left', 5: 'auto-go' };
const SECS = [['overview', 'Overview'], ['queries', 'Queries'], ['live', 'Live feed'], ['users', 'Users'], ['rules', 'Rules'], ['dict', 'Dictionary'], ['suggest', 'Popular searches'], ['protect', 'Protection'], ['cloud', 'Cloud'], ['settings', 'Settings']];
const TITLES = { overview: 'Overview', queries: 'Queries', live: 'Live feed', users: 'Users', rules: 'Rules', dict: 'Dictionary', suggest: 'Popular searches', protect: 'Protection', cloud: 'Cloud', settings: 'Settings' };
const st = { sec: 'overview', range: '7d', from: '', to: '', tf: 'humans', qtab: 'top', timer: 0, my: 0 };
let toastT;

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
async function call(url, opt) {
  const r = await fetch(url, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, opt));
  let j = null; try { j = await r.json(); } catch (e) { }
  if (!r.ok || !j || j.error) throw new Error((j && j.error) || 'Request failed.');
  return j;
}
const api = (a, x) => call('?' + new URLSearchParams(Object.assign({ a, range: st.range, tf: st.tf }, st.range === 'custom' ? { from: st.from, to: st.to } : {}, x || {})));
const post = (a, b) => call('?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ csrf: SX.csrf, range: st.range, tf: st.tf }, b || {})) });
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };

/* ---------- small UI pieces ---------- */
function delta(c, p, invert) { if (p == null || !p) return ''; const d = Math.round((c - p) / p * 100); if (!d) return '<span class="dl mu">no change</span>'; const good = invert ? d < 0 : d > 0; return `<span class="dl ${good ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}% vs before</span>`; }
const kpi = (l, v, d) => `<div class="card kpi"><small>${l}</small><b>${v}</b>${d || ''}</div>`;
function bars(rows, lab, val, opt) {
  opt = opt || {}; const max = Math.max(1, ...rows.map(r => +r[val] || 0));
  return rows.length ? `<div class="bars">${rows.map(r => `<div class="row"><span class="lab" title="${esc(r[lab])}">${opt.link ? `<a href="#" data-act="${opt.link}" data-q="${esc(r.qn || r[lab])}">${esc(r[lab])}</a>` : esc(r[lab])}</span><b class="num">${fmt(r[val])}</b><div class="bar"><i style="width:${(+r[val] || 0) / max * 100}%"></i></div></div>`).join('')}</div>` : '<div class="empty">Nothing yet</div>';
}
function line(labels, series) {
  const W = 640, H = 220, pl = 38, pr = 8, pt = 10, pb = 22, n = labels.length;
  if (!n) return '<div class="empty">No data</div>';
  const max = Math.max(1, ...series.flatMap(s => s.d)), X = i => pl + (n < 2 ? (W - pl - pr) / 2 : i / (n - 1) * (W - pl - pr)), Y = v => pt + (1 - v / max) * (H - pt - pb);
  let g = ''; for (let i = 0; i <= 4; i++) { const y = pt + i / 4 * (H - pt - pb); g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl - 6}" y="${y + 3}" text-anchor="end">${fmt(Math.round(max * (1 - i / 4)))}</text>`; }
  const tl = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(labels[i].replace(/^\d{4}-/, ''))}</text>`).join('');
  const paths = series.map(s => `<polyline fill="none" stroke="${s.c}" stroke-width="2" points="${s.d.map((v, i) => X(i) + ',' + Y(v)).join(' ')}"/>` + (n <= 60 ? s.d.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="${s.c}" fill-opacity="0"><title>${esc(labels[i])} · ${esc(s.n)}: ${fmt(v)}</title></circle>`).join('') : '')).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}${tl}${paths}</svg><div class="mu" style="font-size:12px;margin-top:6px">${series.map(s => `<span style="color:${s.c}">●</span> ${esc(s.n)}`).join('  &nbsp; ')}</div>`;
}
function modal(html) { $('#mbox').innerHTML = html; $('#mdl').classList.add('on'); }
function closeModal() { $('#mdl').classList.remove('on'); $('#mbox').innerHTML = ''; }
function drawer(html) { $('#drawer').innerHTML = html; $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#drawer').scrollTop = 0; }
function closeDrawer() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }
const pillFor = (r) => r.zero == 1 ? '<span class="pill bad">no results</span>' : r.via ? `<span class="pill info" title="${esc(r.dw)}">${esc(r.via === 'rule' ? 'rule' : r.via === 'typo' ? 'typo fixed' : r.via === 'dt' ? 'typo + dictionary' : 'dictionary')}</span>` : '';
const srcPills = s => String(s || '').split(',').filter(Boolean).map(x => `<span class="pill">${esc(x.replace(':', ' '))}</span>`).join(' ');
function who(r) { return r.uid ? `<a href="#" data-act="user" data-uid="${r.uid}">${esc(r.who)}</a>` : (r.did ? `<a href="#" data-act="user" data-did="${esc(r.did)}">${esc(r.who)}</a>` : esc(r.who || 'guest')); }
const loading = () => { $('#view').innerHTML = '<div class="empty">Loading…</div>'; };

/* ---------- navigation ---------- */
function buildNav() { $('#nav').innerHTML = SECS.map(([k, l]) => `<a href="#${k}" data-sec="${k}" class="${k === st.sec ? 'on' : ''}">${l}</a>`).join(''); }
function go(sec) { clearInterval(st.timer); st.sec = sec; st.my++; buildNav(); $('#title').textContent = TITLES[sec]; $('#side').classList.remove('on'); $('#ctl').style.display = (sec === 'settings' || sec === 'protect' || sec === 'suggest' || sec === 'cloud') ? 'none' : ''; ({ overview, queries, live, users, rules, dict, suggest, protect, cloud, settings })[sec](); }
window.addEventListener('hashchange', () => { const s = location.hash.slice(1); if (TITLES[s]) go(s); });

/* ═════════════ overview ═════════════ */
const overview = guard(async function () {
  loading(); const my = st.my, d = await api('ov'); if (my !== st.my) return;
  const K = d.kpis, P = d.prev;
  const srcRows = Object.keys(d.sources).map(k => ({ k: ({ pages: 'Pages', help: 'Help articles', settings: 'Account settings', contests: 'Contests', team: 'Team and jury', members: 'Members', cert: 'Certificates', onpage: 'Text on the page', rule: 'Your rules', intent: 'Quick answers' })[k] || k, c: d.sources[k] }));
  const hist = ['<50 ms', '50-100', '100-200', '200-400', '400-800', '800+ ms'].map((k, i) => ({ k, c: d.hist[i] }));
  $('#view').innerHTML = `
  <div class="grid g4">
    ${kpi('Searches', fmt(K.n), delta(K.n, P && P.n))}${kpi('Searchers', fmt(K.u), delta(K.u, P && P.u))}
    ${kpi('Found nothing', K.zr + '%', delta(K.zr, P && P.zr, true))}${kpi('Avg speed', K.ms + ' ms', delta(K.ms, P && P.ms, true))}
    ${kpi('Click-through', K.ctr + '%', delta(K.ctr, P && P.ctr))}${kpi('Rescued internally', fmt(K.rescued), '<span class="dl mu">dictionary / typo repair</span>')}
    ${kpi('Rule hits', fmt(K.ruled), `<span class="dl mu">${d.rules} active rules</span>`)}${kpi('Paused visitors', fmt(d.blocks), '<a href="#protect" class="dl">Open protection</a>')}
  </div>
  ${d.insights.length ? `<div class="card"><h3>What to do next</h3>${d.insights.map(i => `<div class="ins ${i[0]}"><div><b>${esc(i[1])}</b><span>${esc(i[2])}</span></div></div>`).join('')}</div>` : ''}
  <div class="card"><h3>Searches over time <small>${esc(d.win.label)}</small></h3>${line(d.trend.labels, [{ n: 'Searches', c: 'var(--ac)', d: d.trend.a }, { n: 'Found nothing', c: 'var(--bad)', d: d.trend.z }])}</div>
  <div class="grid g2">
    <div class="card"><h3>Most searched</h3>${bars(d.top, 'q', 'n', { link: 'qd' })}<p><a href="#queries">See all queries</a></p></div>
    <div class="card"><h3>Found nothing <small>fix these first</small></h3>${bars(d.zero, 'q', 'n', { link: 'qd' })}<p><a href="#queries" data-tab="zero">See all</a></p></div>
    <div class="card"><h3>What answered the search</h3>${bars(srcRows, 'k', 'c')}</div>
    <div class="card"><h3>Where people clicked</h3>${bars(d.csrc.map(r => ({ k: r.k, c: r.c })), 'k', 'c')}<h3 style="margin-top:14px">Top destinations</h3>${bars(d.dest, 'k', 'c')}</div>
    <div class="card"><h3>Speed <small>time from last keystroke to results</small></h3>${bars(hist, 'k', 'c')}</div>
    <div class="card"><h3>Where it was used</h3>${bars(d.surf.map(r => ({ k: +r.k ? 'Phone / full-screen search' : 'Desktop search bar', c: r.c })), 'k', 'c')}<p class="mu" style="font-size:12.5px">Export: <a href="?a=csv&type=queries&range=${st.range}&tf=${st.tf}${st.range === 'custom' ? '&from=' + st.from + '&to=' + st.to : ''}">queries CSV</a> · <a href="?a=csv&type=events&range=${st.range}&tf=${st.tf}${st.range === 'custom' ? '&from=' + st.from + '&to=' + st.to : ''}">every search CSV</a></p></div>
  </div>`;
});

/* ═════════════ queries ═════════════ */
const queries = guard(async function () {
  const f = (($('#qf') || {}).value || '');
  $('#view').innerHTML = `<div class="tabs" id="qtabs">${[['top', 'Most searched'], ['zero', 'No results'], ['trend', 'Trending'], ['lowctr', 'Shown but never clicked'], ['slow', 'Slowest']].map(([k, l]) => `<button data-tab="${k}" class="${k === st.qtab ? 'on' : ''}">${l}</button>`).join('')}</div>
    <input type="search" id="qf" placeholder="Filter queries…" value="${esc(f)}" style="max-width:340px"><div class="card tw" id="qt"><div class="empty">Loading…</div></div>`;
  qLoad();
});
const qLoad = guard(async function () {
  const my = st.my, d = await api('q', { tab: st.qtab, f: ($('#qf') || {}).value || '' }); if (my !== st.my || !$('#qt')) return;
  const tr = st.qtab === 'trend';
  $('#qt').innerHTML = d.rows.length ? `<table><thead><tr><th>Search</th><th class="num">Searches</th><th class="num">People</th><th class="num">No results</th>${tr ? '<th class="num">Change</th>' : ''}<th class="num">ms</th><th class="num">Clicks</th><th>Usual destination</th><th></th></tr></thead><tbody>${d.rows.map(r => `<tr class="click" data-act="qd" data-q="${esc(r.qn)}"><td><b>${esc(r.q)}</b> ${r.rid > 0 ? '<span class="pill info">rule</span>' : ''} ${r.via ? '<span class="pill info">' + esc(r.via) + '</span>' : ''}</td><td class="num">${fmt(r.n)}</td><td class="num">${fmt(r.u)}</td><td class="num ${r.z > 0 ? 'dn' : ''}">${fmt(r.z)}</td>${tr ? `<td class="num ${r.delta > 0 ? 'up' : 'dn'}">${r.delta === 999 ? 'new' : (r.delta > 0 ? '+' : '') + r.delta + '%'}</td>` : ''}<td class="num">${r.ms}</td><td class="num">${fmt(r.cl)}</td><td class="mu">${esc(r.href)}</td>
      <td style="white-space:nowrap"><button class="btn sm" data-act="mkrule" data-q="${esc(r.q)}">Rule</button> <button class="btn sm" data-act="mkdict" data-q="${esc(r.qn)}">Synonym</button> <button class="btn sm" data-act="mksug" data-q="${esc(r.q)}">Popular</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nothing in this tab for the selected range.</div>';
});
const qDetail = guard(async function (qn) {
  const d = await api('qdetail', { qn });
  modal(`<h2>“${esc(qn)}” <small class="mu">latest searches</small></h2><div class="tw"><table><thead><tr><th>Time</th><th>Who</th><th>Typed</th><th class="num">Results</th><th>Answered by</th><th>Outcome</th></tr></thead><tbody>${d.rows.map(r => `<tr><td class="mu">${esc(r.created_at)}</td><td>${who(r)}</td><td>${esc(r.q)}</td><td class="num">${r.n}</td><td>${srcPills(r.srcs)} ${pillFor(r)}</td><td>${esc(OUT[r.outcome] || '')} <span class="mu">${esc(r.c_href || '')}</span></td></tr>`).join('')}</tbody></table></div><div style="text-align:right"><button class="btn" data-act="close">Close</button></div>`);
});

/* ═════════════ live ═════════════ */
const live = guard(async function () {
  $('#view').innerHTML = '<div class="card tw"><h3><span class="live-dot"></span>Live <small>updates every 6 seconds</small></h3><div id="lv"></div></div>';
  const draw = async () => { const my = st.my, d = await api('live'); if (my !== st.my || !$('#lv')) return;
    $('#lv').innerHTML = `<table><thead><tr><th>Time</th><th>Who</th><th>Typed</th><th class="num">Results</th><th class="num">ms</th><th>Answered by</th><th>Outcome</th></tr></thead><tbody>${d.rows.map(r => `<tr><td class="mu">${esc(r.created_at.slice(11))}</td><td>${who(r)}</td><td><b>${esc(r.q)}</b></td><td class="num">${r.n}</td><td class="num">${r.ms2}</td><td>${srcPills(r.srcs)} ${pillFor(r)}</td><td>${esc(OUT[r.outcome] || '')} <span class="mu">${esc(r.c_href || '')}</span></td></tr>`).join('')}</tbody></table>`; };
  await draw(); st.timer = setInterval(() => { if (!document.hidden) draw().catch(() => { }); }, 6000);
});

/* ═════════════ users ═════════════ */
const users = guard(async function () {
  $('#view').innerHTML = '<input type="search" id="uf" placeholder="Search a username, name, visitor id or something they searched…" style="max-width:440px"><div class="card tw" id="ut"><div class="empty">Loading…</div></div>';
  uLoad();
});
const uLoad = guard(async function () {
  const my = st.my, d = await api('users', { f: ($('#uf') || {}).value || '' }); if (my !== st.my || !$('#ut')) return;
  $('#ut').innerHTML = d.rows.length ? `<table><thead><tr><th>Who</th><th class="num">Searches</th><th class="num">Sessions</th><th class="num">No results</th><th class="num">ms</th><th>Recent</th><th>Last</th></tr></thead><tbody>${d.rows.map(r => `<tr class="click" data-act="user" ${r.uid ? 'data-uid="' + r.uid + '"' : 'data-did="' + esc(r.did) + '"'}><td><b>${r.username ? '@' + esc(r.username) : (r.did ? 'guest ' + esc(r.did.slice(0, 6)) : 'guest (no id)')}</b>${r.name ? '<br><span class="mu">' + esc(r.name) + '</span>' : ''}</td><td class="num">${fmt(r.n)}</td><td class="num">${fmt(r.ses)}</td><td class="num">${fmt(r.z)}</td><td class="num">${r.ms}</td><td class="mu">${esc(String(r.recent || '').split('|').join(' · '))}</td><td class="mu">${esc(r.last)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No searchers in this range.</div>';
});
const openUser = guard(async function (x) {
  drawer('<div class="empty">Loading…</div>');
  const d = await api('user', x), p = d.profile, c = d.cloud, dv = d.device, T = d.tot || {};
  const title = p ? `@${esc(p.username)} <span class="mu">${esc(p.full_name || '')}</span>` : 'Guest ' + esc((x.did || (d.dids && d.dids[0]) || '').slice(0, 8));
  const sess = d.sessions.map(s => {
    let prev = null;
    return `<div class="card"><h3>${esc(s[0].created_at)} <small>${s.length} search${s.length > 1 ? 'es' : ''}</small></h3><div class="tl">${s.map((e, i) => {
      const t = Date.parse(e.created_at.replace(' ', 'T')), gap = prev ? Math.round((t - prev) / 1000) : 0; prev = t;
      return `${i && gap ? `<div class="gap">${gap}s later</div>` : ''}<div class="ev ${e.zero == 1 ? 'z' : e.outcome == 3 ? 'ab' : ''}"><b>${esc(e.q)}</b> ${pillFor(e)} <span class="mu">${e.n} results · ${e.ms2} ms</span>${e.outcome == 1 || e.outcome == 2 || e.outcome == 5 ? `<br><span class="pill ok">${esc(OUT[e.outcome])}</span> <span class="mu">${esc(e.c_href || '')}</span>` : e.outcome == 3 ? ' <span class="pill">left</span>' : (i < s.length - 1 ? ' <span class="pill">changed it</span>' : '')}</div>`;
    }).join('')}</div></div>`;
  }).join('');
  drawer(`<div style="display:flex;gap:10px;align-items:center"><h2 style="margin:0;flex:1">${title}</h2><button class="btn" data-act="closed">Close</button></div>
  <div class="grid g4"><div class="card kpi"><small>Searches</small><b>${fmt(T.n)}</b></div><div class="card kpi"><small>Sessions</small><b>${fmt(T.ses)}</b></div><div class="card kpi"><small>No results</small><b>${fmt(T.z)}</b></div><div class="card kpi"><small>Clicks</small><b>${fmt(T.cl)}</b></div></div>
  ${p ? `<div class="card"><h3>Account</h3><div class="tiles"><div class="tile"><small>Plan</small><b>${+p.is_pro ? 'Pro' : +p.is_verified ? 'Verified' : 'Free'}</b></div><div class="tile"><small>Status</small><b>${esc(p.account_status)}</b></div><div class="tile"><small>Role</small><b>${esc(p.role)}</b></div><div class="tile"><small>Country</small><b>${esc(p.country || '-')}</b></div><div class="tile"><small>Joined</small><b>${esc(String(p.created_at).slice(0, 10))}</b></div><div class="tile"><small>Last active</small><b>${esc(p.last_active || '-')}</b></div></div><p><a href="/admin/admin_user_cognitive#u=${p.id}">Open in User monitor</a> · <a href="/profile/${encodeURIComponent(p.username)}" target="_blank" rel="noopener">Public profile</a></p></div>` : ''}
  ${c ? `<div class="card"><h3>Cloud</h3><div class="meter"><i class="${c.over ? 'over' : ''}" style="width:${Math.min(100, c.pct)}%"></i></div><p class="mu">${bytes(c.used)} of ${bytes(c.total)} (${c.pct}%) · ${fmt(c.files)} files · ${fmt(c.trash)} in trash</p><button class="btn sm" data-act="cloudopen" data-id="${c.id}">Manage storage</button> <a class="btn sm" href="/admin/admin_storage_user#u=${c.id}">Files</a></div>` : ''}
  ${dv ? `<div class="card"><h3>Device <small>from analytics</small></h3><div class="tiles"><div class="tile"><small>Device</small><b>${esc([dv.device_brand, dv.device_model].filter(Boolean).join(' ') || dv.device_type || '-')}</b></div><div class="tile"><small>Browser</small><b>${esc(dv.browser || '-')} · ${esc(dv.os || '')}</b></div><div class="tile"><small>Location</small><b>${esc([dv.city, dv.country_name].filter(Boolean).join(', ') || '-')}</b></div><div class="tile"><small>Page views</small><b>${fmt(dv.page_views)}</b></div><div class="tile"><small>First seen</small><b>${esc(String(dv.first_seen).slice(0, 10))}</b></div><div class="tile"><small>Last seen</small><b>${esc(dv.last_seen)}</b></div></div></div>` : ''}
  <div class="card"><h3>Search protection</h3>${d.blocks.length ? d.blocks.map(b => `<p><span class="pill bad">paused until ${esc(b.blocked_until)}</span> <span class="mu">${esc(b.reason)} · strike ${b.strikes}</span> <button class="btn sm" data-act="unblock" data-k="${esc(b.k)}">Unpause</button></p>`).join('') : '<p class="mu">Not paused.</p>'}
    ${d.block_key ? `<button class="btn sm" data-act="blockk" data-k="${esc(d.block_key)}">Pause search for 1 hour</button> <button class="btn sm d" data-act="purge" ${p ? 'data-uid="' + p.id + '"' : 'data-did="' + esc((d.dids || [])[0] || x.did || '') + '"'}>Delete search history</button>` : ''}</div>
  <div class="card"><h3>Top searches</h3>${bars(d.top.map(r => ({ q: r.q, n: r.n })), 'q', 'n')}</div>
  <h3 style="margin:4px 0">Search history <small class="mu">newest session first</small></h3>${sess || '<div class="empty">No searches recorded.</div>'}`);
});

/* ═════════════ rules ═════════════ */
let RULES = [], DICT = [];
const rules = guard(async function () {
  loading(); const my = st.my; const [d, dd] = await Promise.all([api('rules'), api('dict')]); if (my !== st.my) return; RULES = d.rows; DICT = dd.rows; window.SXICONS = d.icons;
  $('#view').innerHTML = `<div class="card"><h3>Try a search <small>see which rules and dictionary words would react</small></h3>
    <div class="ctl"><input type="text" id="tq" placeholder="e.g. how can i recieve a certificate" style="flex:1;min-width:240px"><select id="ta"><option value="guest">as a guest</option><option value="member">as a member</option><option value="pro">as a Pro member</option></select></div><div id="tres" class="mu" style="margin-top:10px"></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center"><span class="mu">Rules run top to bottom (lowest priority number first). Changes reach visitors within ~10 minutes.</span><button class="btn p" data-act="newrule">New rule</button></div>
  <div class="card tw">${d.rows.length ? `<table><thead><tr><th>On</th><th>Name</th><th>When someone types</th><th>Then</th><th>Who</th><th class="num">Shown</th><th class="num">Clicks</th><th></th></tr></thead><tbody>${d.rows.map(r => `<tr><td><input type="checkbox" data-act="rtoggle" data-id="${r.id}" ${+r.enabled ? 'checked' : ''}></td><td><b>${esc(r.name)}</b><br><span class="mu">priority ${r.prio}${r.note ? ' · ' + esc(r.note) : ''}</span></td>
      <td><span class="pill">${({ exact: 'exactly', prefix: 'starts with', ahead: 'is typing', contains: 'contains', all: 'has all words', any: 'has any word' })[r.mt]}</span> ${esc(r.patterns.split('\n').slice(0, 3).join(' · '))}${r.patterns.split('\n').length > 3 ? ' …' : ''}</td>
      <td>${r.act === 'show' ? 'Show ' + ((r.target.items || []).length) + ' pinned result(s)' : r.act === 'redirect' ? 'Go to <b>' + esc(r.target.h || '') + '</b> (' + (r.rm === 'auto' ? 'automatically' : 'on Enter') + ')' : 'Search for “' + esc(r.target.q || '') + '” instead'}</td>
      <td>${esc(r.aud)}</td><td class="num">${fmt(r.hits)}</td><td class="num">${fmt(r.clicks)}</td><td style="white-space:nowrap"><button class="btn sm" data-act="editrule" data-id="${r.id}">Edit</button> <button class="btn sm d" data-act="delrule" data-id="${r.id}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No rules yet. Create one for the searches that find nothing.</div>'}</div>`;
});
function cfgFromAdmin() {
  return { rules: RULES.filter(r => +r.enabled).map(r => ({ id: +r.id, n: r.name, p: +r.prio, mt: r.mt, pt: r.patterns.split('\n').filter(Boolean), fz: +r.fz, a: r.act, rm: r.rm, aud: r.aud, s: 0, e: 0, t: r.target })).sort((a, b) => a.p - b.p), D: SXCore().buildDict(DICT.filter(x => +x.enabled).map(x => ({ k: x.kind, w: x.words.slice() }))) };
}
const SXCore = () => window.PZGSXCore;
function tryQuery() {
  const q = $('#tq').value.trim(), out = $('#tres'); if (!q) { out.innerHTML = ''; return; }
  const C = SXCore(); if (!C) { out.textContent = 'The test needs js/navbar-search.js on the CDN.'; return; }
  const cfg = cfgFromAdmin(), a = $('#ta').value, hit = C.rulesFor(q, { rules: cfg.rules, now: Date.now(), loggedIn: a !== 'guest', pro: a === 'pro', D: cfg.D, dc: 1 });
  const vs = C.variants(q, { D: cfg.D, dc: 1, fz: 0, max: 10 });
  out.innerHTML = `<p><b>Rules:</b> ${hit.length ? hit.map(h => `<span class="pill ok">${esc(h.n)} → ${esc(h.a)}</span>`).join(' ') : '<span class="pill">none match</span>'}</p><p><b>Dictionary tries:</b> ${vs.length ? vs.map(v => `<span class="pill info" title="${esc(C.dwOf(v.why))}">${esc(v.q)}</span>`).join(' ') : '<span class="pill">no similar words</span>'}</p><p class="mu" style="font-size:12.5px">Typo repair uses the words found on the live site, so it only shows in the real search box.</p>`;
}
function ruleForm(r) {
  r = r || { name: '', enabled: 1, prio: 100, mt: 'all', patterns: '', fz: 0, act: 'show', rm: 'enter', target: { items: [{}] }, aud: 'all', note: '' };
  const t = r.target || {}, items = (t.items && t.items.length ? t.items : [{}]).slice(0, 5); while (items.length < 3) items.push({});
  const ic = (sel) => `<select data-f="ic"><option value="">auto</option>${(window.SXICONS || []).map(i => `<option ${i === sel ? 'selected' : ''}>${i}</option>`).join('')}</select>`;
  const dt = v => v ? String(v).replace(' ', 'T').slice(0, 16) : '';
  modal(`<h2>${r.id ? 'Edit rule' : 'New rule'}</h2>
  <div class="row2"><div class="f"><label>Name (only you see this)</label><input type="text" id="r_name" value="${esc(r.name)}" maxlength="80"></div><div class="f"><label>Priority <small>lower runs first</small></label><input type="number" id="r_prio" value="${r.prio}"></div></div>
  <div class="row2"><div class="f"><label>Match</label><select id="r_mt">${[['all', 'Has all of these words (any order)'], ['any', 'Has any of these words'], ['contains', 'Contains this phrase'], ['exact', 'Is exactly this'], ['prefix', 'Starts with this'], ['ahead', 'Is the start of this (as they type)']].map(([k, l]) => `<option value="${k}" ${k === r.mt ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="f"><label>Who sees it</label><select id="r_aud">${[['all', 'Everyone'], ['guest', 'Visitors not logged in'], ['member', 'Logged-in members'], ['free', 'Free members'], ['pro', 'Pro members']].map(([k, l]) => `<option value="${k}" ${k === r.aud ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <div class="f"><label>Words or sentences to match (one per line)</label><textarea id="r_pt" rows="4" placeholder="claim certificate&#10;get my certificate">${esc(r.patterns)}</textarea><small>Capitals, punctuation and plurals don't matter. Similar words from the Dictionary count too.</small></div>
  <label class="switch"><input type="checkbox" id="r_fz" ${+r.fz ? 'checked' : ''}> Also accept small typing mistakes</label>
  <div class="f" style="margin-top:12px"><label>Then</label><select id="r_act"><option value="show" ${r.act === 'show' ? 'selected' : ''}>Show these results at the top</option><option value="redirect" ${r.act === 'redirect' ? 'selected' : ''}>Take them to a page</option><option value="rewrite" ${r.act === 'rewrite' ? 'selected' : ''}>Search for something else instead (they never see it)</option></select></div>
  <div id="a_show">${items.map(it => `<div class="card" style="margin-bottom:8px"><div class="row2"><div class="f"><label>Title</label><input type="text" data-f="l" value="${esc(it.l || '')}" maxlength="80"></div><div class="f"><label>Link</label><input type="text" data-f="h" value="${esc(it.h || '')}" placeholder="/membership"></div></div><div class="row2"><div class="f"><label>Description (optional)</label><input type="text" data-f="s" value="${esc(it.s || '')}" maxlength="120"></div><div class="f"><label>Icon</label>${ic(it.ic)}</div></div></div>`).join('')}<small class="mu">Leave a block empty to skip it. Up to 5 results.</small></div>
  <div id="a_red" hidden><div class="row2"><div class="f"><label>Link</label><input type="text" id="r_h" value="${esc(t.h || '')}" placeholder="/certificates/my_certificates"></div><div class="f"><label>Name shown in the row</label><input type="text" id="r_l" value="${esc(t.l || '')}" maxlength="80"></div></div>
    <div class="row2"><div class="f"><label>How</label><select id="r_rm"><option value="enter" ${r.rm !== 'auto' ? 'selected' : ''}>A "Go to…" row at the top (Enter takes them there)</option><option value="auto" ${r.rm === 'auto' ? 'selected' : ''}>Automatically after a short pause (Esc cancels)</option></select></div><div class="f"><label>Icon</label>${ic(t.ic)}</div></div></div>
  <div id="a_rw" hidden><div class="f"><label>Search for this instead</label><input type="text" id="r_q" value="${esc(t.q || '')}" maxlength="100"></div></div>
  <div class="row2"><div class="f"><label>Starts (optional)</label><input type="datetime-local" id="r_s" value="${dt(r.starts_at)}"></div><div class="f"><label>Ends (optional)</label><input type="datetime-local" id="r_e" value="${dt(r.ends_at)}"></div></div>
  <div class="f"><label>Note (optional)</label><input type="text" id="r_note" value="${esc(r.note || '')}" maxlength="255"></div>
  <label class="switch"><input type="checkbox" id="r_on" ${+r.enabled ? 'checked' : ''}> Rule is on</label>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="saverule" data-id="${r.id || 0}">Save rule</button></div>`);
  const sync = () => { const a = $('#r_act').value; $('#a_show').hidden = a !== 'show'; $('#a_red').hidden = a !== 'redirect'; $('#a_rw').hidden = a !== 'rewrite'; }; $('#r_act').onchange = sync; sync();
}
const saveRule = guard(async function (id) {
  const a = $('#r_act').value, target = a === 'show' ? { items: [...document.querySelectorAll('#a_show .card')].map(c => ({ l: c.querySelector('[data-f=l]').value, h: c.querySelector('[data-f=h]').value, s: c.querySelector('[data-f=s]').value, ic: c.querySelector('[data-f=ic]').value })) }
    : a === 'redirect' ? { h: $('#r_h').value, l: $('#r_l').value, ic: $('#a_red [data-f=ic]').value } : { q: $('#r_q').value };
  await post('rule_save', { id, name: $('#r_name').value, prio: $('#r_prio').value, mt: $('#r_mt').value, aud: $('#r_aud').value, patterns: $('#r_pt').value, fz: $('#r_fz').checked ? 1 : 0, act: a, rm: $('#r_rm').value, target, starts_at: $('#r_s').value, ends_at: $('#r_e').value, note: $('#r_note').value, enabled: $('#r_on').checked ? 1 : 0 });
  closeModal(); toast('Rule saved'); rules();
});

/* ═════════════ dictionary ═════════════ */
const dict = guard(async function () {
  loading(); const my = st.my; const [d, m, r] = await Promise.all([api('dict'), api('dict_mine'), api('dict_rescue')]); if (my !== st.my) return; DICT = d.rows;
  $('#view').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="mu">When a search finds nothing, similar words are tried internally. What the visitor typed never changes on screen.</span><span><button class="btn" data-act="bulkdict">Bulk add</button> <button class="btn p" data-act="newdict">New group</button></span></div>
  <div class="card tw"><h3>Word groups</h3>${d.rows.length ? `<table><thead><tr><th>On</th><th>Type</th><th>Words</th><th>Note</th><th></th></tr></thead><tbody>${d.rows.map(g => `<tr><td><input type="checkbox" data-act="dtoggle" data-id="${g.id}" ${+g.enabled ? 'checked' : ''}></td><td><span class="pill ${g.kind === 'typo' ? 'warn' : 'info'}">${g.kind === 'typo' ? 'typo → correct' : 'similar'}</span></td><td>${g.words.map((w, i) => `<span class="pill ${i === 0 ? 'ok' : ''}">${esc(w)}</span>`).join(' ')}</td><td class="mu">${esc(g.note)}</td><td style="white-space:nowrap"><button class="btn sm" data-act="editdict" data-id="${g.id}">Edit</button> <button class="btn sm d" data-act="deldict" data-id="${g.id}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">No groups yet.</div>'}</div>
  <div class="grid g2"><div class="card tw"><h3>Words people used that we don't know <small>from searches that found nothing</small></h3>${m.rows.length ? `<table><thead><tr><th>Word</th><th class="num">Times</th><th>Example</th><th></th></tr></thead><tbody>${m.rows.map(x => `<tr><td><b>${esc(x.w)}</b></td><td class="num">${x.n}</td><td class="mu">${esc(x.ex)}</td><td><button class="btn sm" data-act="mkdict" data-q="${esc(x.w)}">Add meaning</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nothing to learn from yet.</div>'}</div>
  <div class="card tw"><h3>Rescues <small>searches saved by the dictionary or typo repair</small></h3>${r.rows.length ? `<table><thead><tr><th>Used</th><th>Substitution</th><th class="num">Times</th><th class="num">Found</th><th class="num">Clicked</th></tr></thead><tbody>${r.rows.map(x => `<tr><td><span class="pill info">${esc(x.via)}</span></td><td>${esc(x.dw)}</td><td class="num">${x.c}</td><td class="num">${x.ok}</td><td class="num">${x.cl}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No rescues in this range.</div>'}</div></div>`;
});
function dictForm(g, pre) {
  g = g || { kind: 'syn', words: pre ? [pre] : [], enabled: 1, note: '' };
  modal(`<h2>${g.id ? 'Edit group' : 'New word group'}</h2><div class="f"><label>Type</label><select id="d_kind"><option value="syn" ${g.kind !== 'typo' ? 'selected' : ''}>Similar words (any of them can stand in for the others)</option><option value="typo" ${g.kind === 'typo' ? 'selected' : ''}>Misspellings (first word is the correct one)</option></select></div>
  <div class="f"><label>Words or short phrases, separated by commas</label><textarea id="d_w" rows="3" placeholder="claim, receive, get, obtain">${esc(g.words.join(', '))}</textarea><small>Example: if people search “receive certificate” and nothing matches, the search quietly tries “claim certificate”, “get certificate”… and uses the first one that finds something.</small></div>
  <div class="f"><label>Note (optional)</label><input type="text" id="d_note" value="${esc(g.note || '')}" maxlength="120"></div><label class="switch"><input type="checkbox" id="d_on" ${+g.enabled ? 'checked' : ''}> On</label>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="savedict" data-id="${g.id || 0}">Save</button></div>`);
}
const saveDict = guard(async function (id) { await post('dict_save', { id, kind: $('#d_kind').value, words: $('#d_w').value, note: $('#d_note').value, enabled: $('#d_on').checked ? 1 : 0 }); closeModal(); toast('Saved'); dict(); });
function bulkDict() {
  modal(`<h2>Bulk add</h2><div class="f"><label>One group per line, words separated by commas</label><textarea id="b_t" rows="9" placeholder="claim, receive, get, obtain&#10;refund, money back, reimburse"></textarea></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="savebulk">Add all</button></div>`);
}
const saveBulk = guard(async function () {
  const lines = $('#b_t').value.split(/\n/).map(x => x.trim()).filter(Boolean); let n = 0;
  for (const l of lines) { try { await post('dict_save', { id: 0, kind: 'syn', words: l, enabled: 1, note: 'bulk' }); n++; } catch (e) { toast('Skipped: ' + l.slice(0, 30) + ' (' + e.message + ')'); } }
  closeModal(); toast(n + ' group(s) added'); dict();
});

/* ═════════════ popular searches ═════════════ */
const suggest = guard(async function () {
  loading(); const my = st.my, d = await api('sug', { days: '7' }); if (my !== st.my) return;
  $('#view').innerHTML = `<div class="card"><h3>Shown to visitors when they open the search box <small>top 5 are used, in this order</small></h3>${d.rows.length ? `<table id="sugt"><thead><tr><th>On</th><th>Label</th><th>Does</th><th>Who</th><th></th></tr></thead><tbody>${d.rows.map((s, i) => `<tr data-id="${s.id}"><td><input type="checkbox" data-act="stoggle" data-id="${s.id}" ${+s.enabled ? 'checked' : ''}></td><td><b>${esc(s.label)}</b></td><td>${s.href ? 'Goes to <span class="mu">' + esc(s.href) + '</span>' : 'Searches <span class="mu">“' + esc(s.q) + '”</span>'}</td><td>${esc(s.aud)}</td>
    <td style="white-space:nowrap"><button class="btn sm" data-act="sup" data-id="${s.id}" ${i === 0 ? 'disabled' : ''}>↑</button> <button class="btn sm" data-act="sdown" data-id="${s.id}" ${i === d.rows.length - 1 ? 'disabled' : ''}>↓</button> <button class="btn sm" data-act="editsug" data-id="${s.id}">Edit</button> <button class="btn sm d" data-act="delsug" data-id="${s.id}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nothing approved yet, so visitors see the built-in suggestions.</div>'}<p><button class="btn p" data-act="newsug">Add manually</button></p></div>
  <div class="card tw"><h3>Suggested from real searches <small>last 7 days · found results · at least 2 people</small></h3>${d.cands.length ? `<table><thead><tr><th>Search</th><th class="num">Searches</th><th class="num">People</th><th class="num">Clicks</th><th></th></tr></thead><tbody>${d.cands.map(r => `<tr><td><b>${esc(r.q)}</b></td><td class="num">${r.n}</td><td class="num">${r.u}</td><td class="num">${r.cl}</td><td><button class="btn sm p" data-act="approve" data-q="${esc(r.q)}">Approve</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Not enough data yet.</div>'}</div>`;
  window.SUGROWS = d.rows;
});
function sugForm(s, pre) {
  s = s || { label: pre || '', q: pre || '', href: '', aud: 'all', enabled: 1, pos: 100 };
  modal(`<h2>${s.id ? 'Edit suggestion' : 'New suggestion'}</h2><div class="row2"><div class="f"><label>Label shown to visitors</label><input type="text" id="s_l" value="${esc(s.label)}" maxlength="80"></div><div class="f"><label>Search text <small>(clicking it searches this)</small></label><input type="text" id="s_q" value="${esc(s.q)}" maxlength="80"></div></div>
  <div class="f"><label>Or go straight to a page (optional, replaces the search)</label><input type="text" id="s_h" value="${esc(s.href)}" placeholder="/membership"></div>
  <div class="f"><label>Who sees it</label><select id="s_a">${[['all', 'Everyone'], ['guest', 'Not logged in'], ['member', 'Logged in'], ['free', 'Free members'], ['pro', 'Pro members']].map(([k, l]) => `<option value="${k}" ${k === s.aud ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <label class="switch"><input type="checkbox" id="s_on" ${+s.enabled ? 'checked' : ''}> On</label><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="savesug" data-id="${s.id || 0}" data-pos="${s.pos || 100}" data-data="${s.fromData ? 1 : 0}">Save</button></div>`);
}
const saveSug = guard(async function (id, pos, fd) { await post('sug_save', { id, label: $('#s_l').value, q: $('#s_q').value, href: $('#s_h').value, aud: $('#s_a').value, enabled: $('#s_on').checked ? 1 : 0, pos, from_data: fd }); closeModal(); toast('Saved'); suggest(); });
const moveSug = guard(async function (id, dir) { const ids = window.SUGROWS.map(s => +s.id), i = ids.indexOf(+id), j = i + dir; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; await post('sug_order', { ids }); suggest(); });

/* ═════════════ protection ═════════════ */
const protect = guard(async function () {
  loading(); const my = st.my, d = await api('blocks'), s = (await api('settings')).s; if (my !== st.my) return;
  $('#view').innerHTML = `<div class="card"><h3>How it works</h3><p class="mu" style="margin:0">A device that records more than <b>${s.rl_min}</b> searches in a minute, <b>${s.rl_10m}</b> in 10 minutes, or the same search <b>${s.rl_same}</b> times in a minute is paused (${esc(s.blocks)} minutes, getting longer each time within 24 hours). One IP address gets 4× the limit so offices and schools are safe. Admins are never paused. Change the numbers in Settings.</p></div>
  <div class="card tw"><h3>Paused visitors and recent strikes</h3>${d.rows.length ? `<table><thead><tr><th>Who</th><th>Reason</th><th class="num">Strike</th><th>Until</th><th></th></tr></thead><tbody>${d.rows.map(r => `<tr><td>${r.username ? '@' + esc(r.username) : '<span class="mu">' + ({ i: 'IP hash ', d: 'Device ', u: 'User ' })[r.kind] + '</span>' + esc(r.k.slice(2, 12))}</td><td>${esc(r.reason)} ${+r.manual ? '<span class="pill">manual</span>' : ''}</td><td class="num">${r.strikes}</td><td>${r.left > 0 ? '<span class="pill bad">paused ' + Math.ceil(r.left / 60) + ' min</span>' : '<span class="pill">ended</span>'} <span class="mu">${esc(r.blocked_until)}</span></td><td><button class="btn sm" data-act="unblock" data-k="${esc(r.k)}">Remove</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Nobody has been paused. Good.</div>'}</div>
  <div class="card"><h3>Pause someone manually</h3><div class="ctl"><select id="mk"><option value="u">User ID</option><option value="d">Visitor ID (32 characters)</option></select><input type="text" id="mv" placeholder="123" style="min-width:260px"><input type="number" id="mm" value="60" style="width:100px"> minutes <button class="btn p" data-act="manblock">Pause</button></div></div>`;
});

/* ═════════════ cloud ═════════════ */
const cl = { f: 'all', s: 'used_desc', q: '', p: 0 };
const cloud = guard(async function () {
  if (!SX.cloud) { $('#view').innerHTML = '<div class="empty">cloud/config.php was not found, so the Cloud tab is off.</div>'; return; }
  loading(); const my = st.my, d = await api('cloud_sum'); if (my !== st.my) return;
  const pct = d.total_users ? (d.cloud_users / d.total_users * 100).toFixed(1) : 0;
  $('#view').innerHTML = `<div class="grid g4">${kpi('All users', fmt(d.total_users))}${kpi('Using Cloud', fmt(d.cloud_users), `<span class="dl mu">${pct}% of users</span>`)}${kpi('Storage used', bytes(d.used_bytes), `<span class="dl mu">avg ${bytes(d.cloud_users ? d.used_bytes / d.cloud_users : 0)}</span>`)}${kpi('Bought + granted', bytes(d.extra_bytes), `<span class="dl mu">admin: ${bytes(d.admin_bytes)}</span>`)}${kpi('Over quota', fmt(d.over_quota))}</div>
  <div class="ctl"><input type="search" id="cq" placeholder="Search name, username, email or ID" style="min-width:260px" value="${esc(cl.q)}"><select id="cf">${[['all', 'All users'], ['using', 'Using Cloud'], ['over', 'Over quota'], ['bonus', 'Has admin bonus'], ['pro', 'Pro'], ['verified', 'Verified'], ['free', 'Free']].map(([k, l]) => `<option value="${k}" ${k === cl.f ? 'selected' : ''}>${l}</option>`).join('')}</select><select id="cs">${[['used_desc', 'Most used'], ['newest', 'Newest'], ['active', 'Last active']].map(([k, l]) => `<option value="${k}" ${k === cl.s ? 'selected' : ''}>${l}</option>`).join('')}</select><a class="btn" href="/admin/admin_storage_user">Open file browser</a></div><div class="card tw" id="clt"><div class="empty">Loading…</div></div>`;
  clLoad();
});
const clLoad = guard(async function () {
  const my = st.my, d = await api('cloud_users', { q: cl.q, filter: cl.f, sort: cl.s, page: cl.p }); if (my !== st.my || !$('#clt')) return;
  $('#clt').innerHTML = d.rows.length ? `<table><thead><tr><th>User</th><th>Plan</th><th>Usage</th><th class="num">Used</th><th class="num">Total</th><th class="num">Bonus</th></tr></thead><tbody>${d.rows.map(r => `<tr class="click" data-act="cloudopen" data-id="${r.id}"><td><b>@${esc(r.username)}</b><br><span class="mu">${esc(r.name || '')}</span></td><td>${r.is_pro ? 'Pro' : r.is_verified ? 'Verified' : 'Free'}</td><td style="min-width:140px"><div class="meter"><i class="${r.over ? 'over' : ''}" style="width:${Math.min(100, r.pct)}%"></i></div></td><td class="num">${bytes(r.used)}</td><td class="num">${bytes(r.total)}</td><td class="num">${bytes(r.bonus)}</td></tr>`).join('')}</tbody></table><p style="display:flex;gap:8px;padding:10px"><button class="btn sm" data-act="clprev" ${cl.p ? '' : 'disabled'}>Previous</button><button class="btn sm" data-act="clnext" ${d.more ? '' : 'disabled'}>Next</button></p>` : '<div class="empty">No users match.</div>';
});
const cloudOpen = guard(async function (id) {
  const d = await api('cloud_user', { id }), c = d.row; if (!c) { toast('User not found'); return; }
  modal(`<h2>@${esc(c.username)} <span class="mu" style="font-size:14px">${esc(c.name || '')}</span></h2><div class="meter"><i class="${c.over ? 'over' : ''}" style="width:${Math.min(100, c.pct)}%"></i></div><p class="mu">${bytes(c.used)} of ${bytes(c.total)} (${c.pct}%) · ${fmt(c.files)} files · ${fmt(c.trash)} in trash</p>
  <div class="tiles"><div class="tile"><small>Plan base</small><b>${bytes(c.base)}</b></div><div class="tile"><small>Purchased</small><b>${bytes(c.purchased)}</b></div><div class="tile"><small>Subscriptions</small><b>${bytes(c.sub)}</b></div><div class="tile"><small>Admin bonus</small><b>${bytes(c.bonus)}</b></div></div>
  <div class="f" style="margin-top:14px"><label>Admin bonus storage (GB) <small>total bonus, added on top of the plan</small></label><div class="ctl"><input type="number" id="g_gb" min="0" step="any" value="${+(c.bonus / 1073741824).toFixed(3)}" style="width:140px"><button class="btn sm" data-add="10">+10</button><button class="btn sm" data-add="50">+50</button><button class="btn sm" data-add="100">+100</button><button class="btn sm" data-add="-1">Remove</button><button class="btn p" data-act="grant" data-id="${c.id}">Save</button></div></div>
  <p><a href="/admin/admin_storage_user#u=${c.id}">Browse their files</a> · <a href="/admin/admin_user_cognitive#u=${c.id}">User monitor</a></p><div style="text-align:right"><button class="btn" data-act="close">Close</button></div>`);
});

/* ═════════════ settings ═════════════ */
const settings = guard(async function () {
  loading(); const my = st.my, s = (await api('settings')).s; if (my !== st.my) return;
  const num = (k, l, h) => `<div class="f"><label>${l}</label><input type="number" id="st_${k}" value="${esc(s[k])}"><small>${h}</small></div>`, chk = (k, l, h) => `<div class="f"><label class="switch"><input type="checkbox" id="st_${k}" ${s[k] === '1' ? 'checked' : ''}> ${l}</label><small>${h}</small></div>`;
  $('#view').innerHTML = `<div class="card"><h3>Recording</h3><div class="grid g2"><div>${chk('rec', 'Record searches', 'Turn off to stop collecting. Rules and the dictionary still work.')}${num('delay', 'Wait after typing (ms)', 'A search is recorded once the person pauses this long (400 to 3000). Typing is never recorded letter by letter.')}${num('minlen', 'Shortest search to record (letters)', '1 records even a single letter after a pause.')}</div>
    <div>${num('retention', 'Keep searches for (days)', 'Older ones are deleted automatically.')}${chk('gpc', 'Respect the browser privacy signal (Global Privacy Control)', 'When on, those visitors are recorded without their account or device id.')}<button class="btn d" data-act="purgeold">Delete older than the retention period now</button></div></div></div>
  <div class="card"><h3>Smart search</h3><div class="grid g2"><div>${chk('dict', 'Use the dictionary', 'Try similar words when nothing is found.')}${chk('fuzzy', 'Repair typing mistakes', 'Uses the words that exist on the site.')}</div><div>${chk('autored', 'Allow automatic redirects', 'Rules set to "automatically" only work when this is on.')}${num('maxv', 'Alternatives tried per search', 'More is smarter but slightly slower (4 to 40).')}</div></div></div>
  <div class="card"><h3>Protection</h3><div class="grid g2"><div>${num('rl_min', 'Searches per minute (one device)', 'A person cannot do more than about 15, so 30 leaves a wide margin.')}${num('rl_10m', 'Searches per 10 minutes', '')}</div><div>${num('rl_same', 'Same search repeated per minute', '')}<div class="f"><label>Pause lengths in minutes (each strike goes one step up)</label><input type="text" id="st_blocks" value="${esc(s.blocks)}"><small>Example: 2,10,60,360,1440. Strikes reset after 24 quiet hours.</small></div></div></div></div>
  <div><button class="btn p" data-act="savesettings">Save settings</button></div>`;
});

/* ═════════════ events ═════════════ */
document.addEventListener('click', guard(async function (e) {
  const t = e.target.closest('[data-act],[data-sec],[data-tab],[data-add]'); if (!t) { if (e.target.id === 'scrim') closeDrawer(); if (e.target.id === 'mdl') closeModal(); return; }
  if (t.dataset.add !== undefined && $('#g_gb')) { const v = $('#g_gb'); v.value = t.dataset.add === '-1' ? 0 : +((parseFloat(v.value) || 0) + Number(t.dataset.add)).toFixed(3); return; }
  if (t.dataset.sec) return;
  if (t.dataset.tab && !t.dataset.act) { e.preventDefault(); if (st.sec !== 'queries') { st.qtab = t.dataset.tab; location.hash = '#queries'; if (st.sec === 'queries') go('queries'); return; } st.qtab = t.dataset.tab; document.querySelectorAll('#qtabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === st.qtab)); qLoad(); return; }
  const a = t.dataset.act, id = +t.dataset.id || 0, d = t.dataset;
  if (['qd', 'user', 'mkrule', 'mkdict', 'mksug', 'approve', 'close', 'closed', 'newrule', 'editrule', 'newdict', 'bulkdict', 'newsug', 'cloudopen'].indexOf(a) > -1 || t.tagName === 'A') { if (t.tagName === 'A' && t.getAttribute('href') === '#') e.preventDefault(); }
  if (a === 'close') return closeModal();
  if (a === 'closed') return closeDrawer();
  if (a === 'qd') { if (e.target.closest('button')) return; return qDetail(d.q); }
  if (a === 'user') { closeModal(); return openUser(d.uid ? { uid: d.uid } : { did: d.did }); }
  if (a === 'mkrule') return ruleForm({ name: '', enabled: 1, prio: 100, mt: 'all', patterns: d.q, fz: 0, act: 'show', rm: 'enter', target: { items: [{}] }, aud: 'all', note: '' }) || (RULES.length || (await Promise.all([api('rules'), api('dict')]).then(([r, x]) => { RULES = r.rows; DICT = x.rows; window.SXICONS = r.icons; ruleForm({ name: '', enabled: 1, prio: 100, mt: 'all', patterns: d.q, fz: 0, act: 'show', rm: 'enter', target: { items: [{}] }, aud: 'all', note: '' }); })));
  if (a === 'mkdict') return dictForm(null, d.q);
  if (a === 'mksug' || a === 'approve') { const s = { label: d.q, q: d.q, href: '', aud: 'all', enabled: 1, pos: 100, fromData: a === 'approve' }; return sugForm(s); }
  if (a === 'newrule') return ruleForm();
  if (a === 'editrule') return ruleForm(RULES.find(r => +r.id === id));
  if (a === 'saverule') return saveRule(id);
  if (a === 'delrule') { if (!confirm('Delete this rule?')) return; await post('rule_delete', { id }); toast('Deleted'); return rules(); }
  if (a === 'rtoggle') { await post('rule_toggle', { id, on: t.checked ? 1 : 0 }); toast(t.checked ? 'Rule on' : 'Rule off'); return; }
  if (a === 'newdict') return dictForm();
  if (a === 'editdict') return dictForm(DICT.find(g => +g.id === id));
  if (a === 'savedict') return saveDict(id);
  if (a === 'bulkdict') return bulkDict();
  if (a === 'savebulk') return saveBulk();
  if (a === 'dtoggle') { await post('dict_toggle', { id, on: t.checked ? 1 : 0 }); toast('Saved'); return; }
  if (a === 'deldict') { if (!confirm('Delete this word group?')) return; await post('dict_delete', { id }); toast('Deleted'); return dict(); }
  if (a === 'newsug') return sugForm();
  if (a === 'editsug') return sugForm(window.SUGROWS.find(s => +s.id === id));
  if (a === 'savesug') return saveSug(id, +d.pos, +d.data);
  if (a === 'delsug') { if (!confirm('Delete this suggestion?')) return; await post('sug_delete', { id }); return suggest(); }
  if (a === 'stoggle') { const s = window.SUGROWS.find(x => +x.id === id); await post('sug_save', { id, label: s.label, q: s.q, href: s.href, aud: s.aud, enabled: t.checked ? 1 : 0, pos: s.pos }); toast('Saved'); return; }
  if (a === 'sup') return moveSug(id, -1);
  if (a === 'sdown') return moveSug(id, 1);
  if (a === 'unblock') { await post('block_clear', { k: d.k }); toast('Removed'); return st.sec === 'protect' ? protect() : null; }
  if (a === 'blockk') { await post('block_set', { k: d.k, mins: 60 }); toast('Paused for 1 hour'); return; }
  if (a === 'manblock') { const v = $('#mv').value.trim(), k = $('#mk').value === 'u' ? 'u:' + v : 'd:' + v; await post('block_set', { k, mins: +$('#mm').value || 60 }); toast('Paused'); return protect(); }
  if (a === 'purge') { if (!confirm('Delete this visitor\'s whole search history? This cannot be undone.')) return; const r = await post('purge_user', d.uid ? { uid: d.uid } : { did: d.did }); toast(r.deleted + ' searches deleted'); return closeDrawer(); }
  if (a === 'purgeold') { const days = +$('#st_retention').value || 180; if (!confirm('Delete every search older than ' + days + ' days?')) return; const r = await post('purge_old', { days }); toast(r.deleted + ' deleted'); return; }
  if (a === 'savesettings') { const b = {}; ['delay', 'minlen', 'retention', 'rl_min', 'rl_10m', 'rl_same', 'maxv'].forEach(k => b[k] = $('#st_' + k).value); ['rec', 'fuzzy', 'dict', 'autored', 'gpc'].forEach(k => b[k] = $('#st_' + k).checked ? 1 : 0); b.blocks = $('#st_blocks').value; await post('settings_save', b); toast('Saved'); return; }
  if (a === 'cloudopen') return cloudOpen(id);
  if (a === 'grant') { const r = await post('cloud_grant', { user_id: id, gb: $('#g_gb').value }); toast('Saved'); closeModal(); return st.sec === 'cloud' ? cloud() : null; }
  if (a === 'clprev') { cl.p = Math.max(0, cl.p - 1); return clLoad(); }
  if (a === 'clnext') { cl.p++; return clLoad(); }
}));
document.addEventListener('input', e => {
  if (e.target.id === 'qf') { clearTimeout(window._qt); window._qt = setTimeout(qLoad, 300); }
  if (e.target.id === 'uf') { clearTimeout(window._ut); window._ut = setTimeout(uLoad, 300); }
  if (e.target.id === 'tq') tryQuery();
  if (e.target.id === 'cq') { clearTimeout(window._ct); window._ct = setTimeout(() => { cl.q = e.target.value.trim(); cl.p = 0; clLoad(); }, 300); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'ta') tryQuery();
  if (e.target.id === 'cf') { cl.f = e.target.value; cl.p = 0; clLoad(); }
  if (e.target.id === 'cs') { cl.s = e.target.value; cl.p = 0; clLoad(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeDrawer(); } });

$('#range').onchange = () => { st.range = $('#range').value; $('#cust').hidden = st.range !== 'custom'; if (st.range !== 'custom') go(st.sec); };
const cust = () => { st.from = $('#dFromT').value; st.to = $('#dToT').value; if (/^\d{4}-\d{2}-\d{2}$/.test(st.from) && /^\d{4}-\d{2}-\d{2}$/.test(st.to)) go(st.sec); };
$('#dFromT').onchange = cust; $('#dToT').onchange = cust;
$('#tf').onchange = () => { st.tf = $('#tf').value; go(st.sec); };
$('#refresh').onclick = () => go(st.sec);
$('#menuBtn').onclick = () => $('#side').classList.toggle('on');
$('#theme').onclick = () => { const r = document.documentElement, dark = r.getAttribute('data-theme') !== 'dark'; r.setAttribute('data-theme', dark ? 'dark' : 'light'); try { localStorage.setItem('pzg_an_theme', dark ? 'dark' : 'light'); } catch (e) { } };

if (SX.installErr && SX.installErr.length) toast('Could not create tables: ' + SX.installErr[0]);
go(TITLES[location.hash.slice(1)] ? location.hash.slice(1) : 'overview');
})();
