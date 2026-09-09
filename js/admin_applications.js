/* ==========================================================================
   PhotoZone Graphy — Applications Admin logic
   Depends on window.PZG_ADMIN_CONFIG (inlined by admin_applications.php):
     detailUrl, actionsUrl, roleLabels, bulkZipMax, rowIds, currentQuery
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.PZG_ADMIN_CONFIG || {};
  const DETAIL_URL  = CFG.detailUrl  || 'admin-applications-detail.php';
  const ACTIONS_URL = CFG.actionsUrl || 'admin-applications-actions.php';
  const ROLES = CFG.roleLabels || {};
  const STATUSES = ['pending', 'reviewing', 'approved', 'rejected', 'waitlisted'];
  const BULK_ZIP_MAX = CFG.bulkZipMax || 25;
  const ROW_IDS = CFG.rowIds || [];
  const SAVED_VIEWS_KEY = 'pzg_admin_saved_views_v1';

  function esc(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }
  function fmtB(b) {
    b = Number(b) || 0;
    if (!b) return '0 B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }
  function parseArr(v) {
    try { const r = JSON.parse(v); return Array.isArray(r) ? r : (r ? [r] : []); }
    catch (_) { return v ? [v] : []; }
  }
  function urlFileName(u) {
    try { return decodeURIComponent(u.split('/').pop()); } catch (_) { return u.split('/').pop(); }
  }

  /* ────────────────────────────────────────────────────────────
     TOAST
     ──────────────────────────────────────────────────────────── */
  function showToast(msg, type, dur) {
    dur = dur || 3200;
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove('show'), dur);
  }

  /* ────────────────────────────────────────────────────────────
     MOBILE SIDEBAR DRAWER
     ──────────────────────────────────────────────────────────── */
  const menuBtn = document.getElementById('mobileMenuBtn');
  const side = document.getElementById('sideNav');
  const scrim = document.getElementById('sideScrim');
  if (menuBtn && side && scrim) {
    menuBtn.addEventListener('click', () => { side.classList.add('open'); scrim.classList.add('show'); });
    scrim.addEventListener('click', () => { side.classList.remove('open'); scrim.classList.remove('show'); });
  }

  /* ────────────────────────────────────────────────────────────
     SAVED VIEWS (localStorage, personal to this browser)
     A "view" is a saved query string (status/role/q/sort/dir) with a
     short admin-given label, so recurring filters (e.g. "pending
     jurors this month") are one click instead of re-picking filters
     every time.
     ──────────────────────────────────────────────────────────── */
  function loadSavedViews() {
    try {
      const raw = localStorage.getItem(SAVED_VIEWS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }
  function storeSavedViews(list) {
    try { localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(list)); } catch (_) { /* storage unavailable */ }
  }
  function currentQueryString() {
    const q = CFG.currentQuery || {};
    const params = new URLSearchParams();
    ['status', 'role', 'q', 'sort', 'dir'].forEach(k => { if (q[k]) params.set(k, q[k]); });
    const s = params.toString();
    return s ? ('?' + s) : (window.location.pathname.split('/').pop() || '');
  }
  function describeCurrentFilters() {
    const q = CFG.currentQuery || {};
    const bits = [];
    if (q.status) bits.push(q.status);
    if (q.role) bits.push(ROLES[q.role] || q.role);
    if (q.q) bits.push('"' + q.q + '"');
    return bits.length ? bits.join(' · ') : 'All applications';
  }
  function renderSavedViews() {
    const list = loadSavedViews();
    const box = document.getElementById('savedViewsList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="saved-views-empty">No saved views yet. Set your filters, then use "Save current view" below.</div>';
      return;
    }
    box.innerHTML = '';
    list.forEach((v, idx) => {
      const row = document.createElement('div');
      row.className = 'saved-view-row';
      const a = document.createElement('a');
      a.href = v.qs;
      a.textContent = v.label;
      a.title = v.label;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'svr-del';
      del.setAttribute('aria-label', 'Delete saved view ' + v.label);
      del.innerHTML = '&times;';
      del.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const cur = loadSavedViews();
        cur.splice(idx, 1);
        storeSavedViews(cur);
        renderSavedViews();
      });
      row.appendChild(a); row.appendChild(del);
      box.appendChild(row);
    });
  }
  const saveViewBtn = document.getElementById('saveViewBtn');
  if (saveViewBtn) {
    saveViewBtn.addEventListener('click', () => {
      const suggested = describeCurrentFilters();
      const label = window.prompt('Name this view:', suggested);
      if (label === null) return;
      const trimmed = label.trim() || suggested;
      const list = loadSavedViews();
      list.push({ label: trimmed.slice(0, 60), qs: currentQueryString() });
      storeSavedViews(list);
      renderSavedViews();
      showToast('View saved: ' + trimmed, 'ok', 2400);
    });
  }
  renderSavedViews();

  /* ────────────────────────────────────────────────────────────
     DUPLICATE-APPLICANT PANEL toggle
     ──────────────────────────────────────────────────────────── */
  const dupePanel = document.getElementById('dupePanel');
  const dupeBannerToggle = document.getElementById('dupeBannerToggle');
  const dupePanelClose = document.getElementById('dupePanelClose');
  if (dupeBannerToggle && dupePanel) {
    dupeBannerToggle.addEventListener('click', () => {
      dupePanel.style.display = dupePanel.style.display === 'none' ? 'block' : 'none';
    });
  }
  if (dupePanelClose && dupePanel) {
    dupePanelClose.addEventListener('click', () => { dupePanel.style.display = 'none'; });
  }

  /* ────────────────────────────────────────────────────────────
     ROW SELECTION + BULK ACTION BAR
     ──────────────────────────────────────────────────────────── */
  const headChk = document.getElementById('headChk');
  const bulkBar = document.getElementById('bulkBar');
  const bulkCount = document.getElementById('bulkCount');
  const bulkStatusSel = document.getElementById('bulkStatusSel');

  function getRowChecks() { return Array.from(document.querySelectorAll('.row-chk')); }
  function getSelectedIds() {
    return getRowChecks().filter(c => c.checked).map(c => c.value);
  }
  function updateBulkBar() {
    const ids = getSelectedIds();
    if (!bulkBar) return;
    if (ids.length > 0) {
      bulkBar.classList.add('show');
      bulkCount.textContent = ids.length + ' selected';
    } else {
      bulkBar.classList.remove('show');
    }
    getRowChecks().forEach(c => {
      const tr = c.closest('tr');
      if (tr) tr.classList.toggle('sel', c.checked);
    });
    if (headChk) {
      headChk.checked = ids.length > 0 && ids.length === getRowChecks().length;
      headChk.indeterminate = ids.length > 0 && ids.length < getRowChecks().length;
    }
  }
  if (headChk) {
    headChk.addEventListener('change', () => {
      getRowChecks().forEach(c => { c.checked = headChk.checked; });
      updateBulkBar();
    });
  }
  document.addEventListener('change', (e) => {
    if (e.target.classList && e.target.classList.contains('row-chk')) updateBulkBar();
  });

  const bulkClearBtn = document.getElementById('bulkClearBtn');
  if (bulkClearBtn) {
    bulkClearBtn.addEventListener('click', () => {
      getRowChecks().forEach(c => { c.checked = false; });
      if (headChk) { headChk.checked = false; headChk.indeterminate = false; }
      updateBulkBar();
    });
  }

  const bulkApplyBtn = document.getElementById('bulkApplyBtn');
  if (bulkApplyBtn) {
    bulkApplyBtn.addEventListener('click', async () => {
      const ids = getSelectedIds();
      const status = bulkStatusSel.value;
      if (!ids.length || !status) return;
      bulkApplyBtn.disabled = true;
      try {
        const fd = new FormData();
        fd.append('action', 'bulk_status');
        fd.append('ids', ids.join(','));
        fd.append('status', status);
        const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
        const j = await r.json();
        if (j.ok) {
          showToast(j.count + ' application' + (j.count === 1 ? '' : 's') + ' updated to "' + status + '"', 'ok');
          setTimeout(() => location.reload(), 900);
        } else {
          showToast('Bulk update failed: ' + (j.msg || 'unknown error'), 'err');
        }
      } catch (_) {
        showToast('Network error during bulk update.', 'err');
      } finally {
        bulkApplyBtn.disabled = false;
      }
    });
  }

  const bulkZipBtn = document.getElementById('bulkZipBtn');
  if (bulkZipBtn) {
    bulkZipBtn.addEventListener('click', () => {
      const ids = getSelectedIds();
      if (!ids.length) return;
      if (ids.length > BULK_ZIP_MAX) {
        showToast('Please select ' + BULK_ZIP_MAX + ' or fewer for a bulk download (you have ' + ids.length + ').', 'err', 4200);
        return;
      }
      showOpOverlay('Preparing ZIP\u2026', 'Fetching files for ' + ids.length + ' application' + (ids.length === 1 ? '' : 's') + '\u2026');
      const url = ACTIONS_URL + '?bulkzip=1&ids=' + encodeURIComponent(ids.join(','));
      window.location.href = url;
      setTimeout(hideOpOverlay, 4000);
    });
  }

  /* ────────────────────────────────────────────────────────────
     QUICK APPROVE / REJECT (inline, no modal needed)
     ──────────────────────────────────────────────────────────── */
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-quick-status]');
    if (!btn) return;
    const id = btn.dataset.quickStatus;
    const status = btn.dataset.status;
    const row = btn.closest('tr');
    const group = btn.parentElement;
    Array.from(group.querySelectorAll('[data-quick-status]')).forEach(b => b.disabled = true);
    try {
      const fd = new FormData();
      fd.append('action', 'status'); fd.append('id', id); fd.append('status', status);
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) {
        showToast('Application #' + id + ' marked ' + status, 'ok', 2400);
        if (row) {
          const badge = row.querySelector('.sbadge');
          if (badge) {
            badge.className = 'sbadge b-' + status;
            badge.innerHTML = '<span class="dot" style="background:currentColor"></span>' + status.charAt(0).toUpperCase() + status.slice(1);
          }
          Array.from(group.querySelectorAll('[data-quick-status]')).forEach(b => b.remove());
        }
      } else {
        showToast('Could not update status.', 'err');
        Array.from(group.querySelectorAll('[data-quick-status]')).forEach(b => b.disabled = false);
      }
    } catch (_) {
      showToast('Network error updating status.', 'err');
      Array.from(group.querySelectorAll('[data-quick-status]')).forEach(b => b.disabled = false);
    }
  });

  /* ────────────────────────────────────────────────────────────
     OPERATION OVERLAY (bulk zip / export in progress)
     ──────────────────────────────────────────────────────────── */
  function showOpOverlay(title, sub) {
    const ov = document.getElementById('opOverlay');
    if (!ov) return;
    document.getElementById('opTitle').textContent = title;
    document.getElementById('opSub').textContent = sub || '';
    ov.classList.add('open');
  }
  function hideOpOverlay() {
    const ov = document.getElementById('opOverlay');
    if (ov) ov.classList.remove('open');
  }

  /* ────────────────────────────────────────────────────────────
     MODAL — open / close / render / prev-next navigation
     ──────────────────────────────────────────────────────────── */
  let noteDirty = false;
  let currentAppId = null;

  function currentRowIndex() { return ROW_IDS.indexOf(Number(currentAppId)); }
  function updateNavButtons() {
    const idx = currentRowIndex();
    const prevBtn = document.getElementById('mPrevApp');
    const nextBtn = document.getElementById('mNextApp');
    if (!prevBtn || !nextBtn) return;
    const known = idx !== -1;
    prevBtn.style.display = ROW_IDS.length > 1 ? 'flex' : 'none';
    nextBtn.style.display = ROW_IDS.length > 1 ? 'flex' : 'none';
    prevBtn.disabled = !known || idx <= 0;
    nextBtn.disabled = !known || idx === -1 || idx >= ROW_IDS.length - 1;
  }

  window.openModal = function (id) {
    currentAppId = id;
    document.getElementById('mbg').classList.add('open');
    document.body.style.overflow = 'hidden';
    document.getElementById('mname').textContent = 'Loading\u2026';
    document.getElementById('mbody').innerHTML = '<div style="padding:40px;text-align:center;color:var(--ink4)">Loading\u2026</div>';
    noteDirty = false;
    updateNavButtons();

    const fd = new FormData();
    fd.append('action', 'get');
    fd.append('id', id);
    fetch(DETAIL_URL, { method: 'POST', body: fd })
      .then(r => r.json())
      .then(renderModal)
      .catch(() => {
        document.getElementById('mbody').innerHTML = '<div style="padding:40px;text-align:center;color:var(--red)">Failed to load application.</div>';
      });
  };

  window.closeModal = function (skipGuard) {
    if (!skipGuard && noteDirty) {
      const proceed = window.confirm('You have an unsaved admin note. Close without saving?');
      if (!proceed) return;
    }
    document.getElementById('mbg').classList.remove('open');
    document.body.style.overflow = '';
    noteDirty = false;
    currentAppId = null;
  };

  function navigateModal(dir) {
    const idx = currentRowIndex();
    if (idx === -1) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= ROW_IDS.length) return;
    if (noteDirty && !window.confirm('You have an unsaved admin note. Continue without saving?')) return;
    openModal(ROW_IDS[nextIdx]);
  }
  const mPrevApp = document.getElementById('mPrevApp');
  const mNextApp = document.getElementById('mNextApp');
  if (mPrevApp) mPrevApp.addEventListener('click', () => navigateModal(-1));
  if (mNextApp) mNextApp.addEventListener('click', () => navigateModal(1));
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('mbg').classList.contains('open')) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') navigateModal(-1);
    if (e.key === 'ArrowRight') navigateModal(1);
  });

  function renderModal(a) {
    if (a.error) {
      document.getElementById('mbody').innerHTML = '<div style="padding:40px;text-align:center;color:var(--red)">' + esc(a.error) + '</div>';
      return;
    }
    document.getElementById('mname').textContent = a.full_name || '\u2014';
    document.getElementById('msub').textContent = (ROLES[a.role] || a.role) + ' \u00b7 ' + a.created_at;
    updateNavButtons();

    if (a.file_profile_picture) {
      const img = document.getElementById('mav');
      img.src = a.file_profile_picture;
      img.style.display = 'block';
      document.getElementById('mavph').style.display = 'none';
    } else {
      document.getElementById('mav').style.display = 'none';
      document.getElementById('mavph').style.display = 'flex';
    }

    document.getElementById('mCopyEmail').dataset.email = a.email || '';

    const allImgs = [...new Set([
      ...(a.file_profile_picture ? [a.file_profile_picture] : []),
      ...parseArr(a.file_certificates),
      ...parseArr(a.file_portfolio_samples),
    ])];
    const allPdfs = [...new Set([
      ...parseArr(a.file_achievements),
      ...parseArr(a.file_additional),
    ])];

    const dlAll = document.getElementById('mDlAll');
    if (allImgs.length || allPdfs.length) {
      dlAll.href = ACTIONS_URL + '?zip=' + a.id;
      dlAll.style.display = 'inline-flex';
    } else {
      dlAll.style.display = 'none';
    }

    function row(k, v) { return v ? '<div class="mrow"><span class="mk">' + esc(k) + '</span><span class="mv">' + v + '</span></div>' : ''; }
    function arow(k, v) { return v ? '<div class="mrow"><span class="mk">' + esc(k) + '</span><span class="mv"><a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v) + '</a></span></div>' : ''; }

    function thumbs(urls) {
      if (!urls.length) return '<p style="font-size:.75rem;color:var(--ink4)">None uploaded.</p>';
      return '<div class="fgal">' + urls.map(u => {
        const nm = urlFileName(u);
        return '<div class="fthumb" data-url="' + esc(u) + '">' +
          '<img src="' + esc(u) + '" alt="' + esc(nm) + '" loading="lazy">' +
          '<a class="fthumb-dl" href="' + ACTIONS_URL + '?dl=' + encodeURIComponent(u) + '" title="Download" data-stop="1">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
          '</a></div>';
      }).join('') + '</div>';
    }

    function pdfLinks(urls) {
      if (!urls.length) return '<p style="font-size:.75rem;color:var(--ink4)">None uploaded.</p>';
      return urls.map(u => {
        const nm = urlFileName(u);
        return '<div class="pdf-row">' +
          '<span class="pdf-row-ic"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span>' +
          '<a class="pdf-row-name" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(nm) + '</a>' +
          '<a class="pdf-row-open" href="' + ACTIONS_URL + '?dl=' + encodeURIComponent(u) + '" title="Download">\u2193 Download</a>' +
          '</div>';
      }).join('');
    }

    function historyList(hist) {
      if (!hist || !hist.length) return '<p style="font-size:.72rem;color:var(--ink4)">No activity logged yet.</p>';
      return hist.map(h => {
        let label = h.action === 'status_change'
          ? 'Status changed ' + (h.old_value ? esc(h.old_value) + ' \u2192 ' : '') + esc(h.new_value || '')
          : (h.action === 'viewed' ? 'Viewed' : esc(h.action));
        return '<div class="mrow" style="margin-bottom:5px"><span class="mk" style="min-width:auto;font-size:.68rem">' + esc(h.created_at) + '</span>' +
          '<span class="mv" style="font-size:.72rem">' + label + (h.admin_user_id ? ' \u2014 admin #' + esc(String(h.admin_user_id)) : '') + '</span></div>';
      }).join('');
    }

    function otherSubs(list) {
      if (!list || !list.length) return '';
      const rows = list.map(o => {
        const st = o.status || 'unknown';
        return '<div class="other-subs-row">' +
          '<span>#' + esc(String(o.id)) + ' \u2014 <span class="sbadge b-' + esc(st) + '">' + esc(st.charAt(0).toUpperCase() + st.slice(1)) + '</span> \u2014 ' + esc(o.created_at) + '</span>' +
          '<button type="button" class="btn bs xs" data-view-id="' + esc(String(o.id)) + '">View</button>' +
          '</div>';
      }).join('');
      return '<div class="msec"><div class="msec-t">Other Submissions From This Email (' + list.length + ')</div>' + rows + '</div>';
    }

    document.getElementById('mbody').innerHTML = `
    <div class="mgrid">
      <div>
        <div class="msec">
          <div class="msec-t">Personal</div>
          ${row('Full Name', esc(a.full_name))}
          ${row('Email', `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>`)}
          ${a.phone ? row('Phone', `<a href="tel:${esc(a.phone)}">${esc(a.phone)}</a>`) : ''}
          ${row('Date of Birth', esc(a.date_of_birth))}
          ${row('Gender', esc((a.gender || '').replace(/_/g, ' ')))}
          ${row('Nationality', esc(a.nationality))}
        </div>
        <div class="msec">
          <div class="msec-t">Detected Location</div>
          ${row('IP', `<span style="font-family:var(--font-mono);font-size:.74rem">${esc(a.ip_address)}</span>`)}
          ${row('City', esc(a.detected_city))}
          ${row('Region', esc(a.detected_region))}
          ${row('Country', esc(a.detected_country))}
          ${row('Timezone', esc(a.detected_timezone))}
          ${row('ISP', esc(a.detected_isp))}
        </div>
        <div class="msec">
          <div class="msec-t">Photography</div>
          ${row('Role', esc(ROLES[a.role] || a.role))}
          ${row('Experience', esc(a.photography_experience))}
          ${row('Genres', esc(a.photography_genres))}
        </div>
        <div class="msec">
          <div class="msec-t">Online Presence</div>
          ${arow('Portfolio', a.portfolio_url)}
          ${row('Instagram', esc(a.instagram_handle))}
          ${arow('Facebook', a.facebook_url)}
          ${arow('LinkedIn', a.linkedin_url)}
        </div>
      </div>
      <div>
        <div class="msec">
          <div class="msec-t">Admin Controls</div>
          <div class="mrow">
            <span class="mk">Status</span>
            <span class="mv" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
              <select class="ssel" id="ssel-${a.id}">
                ${STATUSES.map(s => `<option value="${s}" ${s === a.status ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}
              </select>
              <button class="btn bp sm" id="saveStatusBtn-${a.id}">Save</button>
            </span>
          </div>
          ${row('Upload Size', fmtB(a.total_upload_bytes || 0))}
          ${row('Submitted', esc(a.created_at))}
          ${a.reviewed_at ? row('Reviewed', esc(a.reviewed_at)) : ''}
          <div style="margin-top:12px">
            <div style="font-size:.68rem;color:var(--ink4);margin-bottom:5px;display:flex;align-items:center;gap:6px">
              Admin Notes <span class="unsaved-dot" id="unsavedDot-${a.id}" title="Unsaved changes"></span>
            </div>
            <textarea class="note-ta" id="noteta-${a.id}" placeholder="Internal notes...">${esc(a.admin_notes || '')}</textarea>
            <div class="save-row">
              <button class="btn bp sm" id="saveNoteBtn-${a.id}">Save Note</button>
              <span class="save-ok" id="noteok-${a.id}">&#10003; Saved</span>
            </div>
          </div>
        </div>
        ${a.bio ? `<div class="msec"><div class="msec-t">Bio</div><div class="txt-block">${esc(a.bio)}</div></div>` : ''}
        ${a.motivation ? `<div class="msec"><div class="msec-t">Motivation</div><div class="txt-block">${esc(a.motivation)}</div></div>` : ''}
        ${a.additional_info ? `<div class="msec"><div class="msec-t">Additional Info</div><div class="txt-block">${esc(a.additional_info)}</div></div>` : ''}
        ${a.r2_folder ? `<div class="msec"><div class="msec-t">Storage Folder</div><div class="folder-block">${esc(a.r2_folder)}</div></div>` : ''}
        ${otherSubs(a._other_submissions)}
        <div class="msec">
          <div class="msec-t">Recent Activity</div>
          ${historyList(a._history)}
        </div>
      </div>
    </div>
    ${allImgs.length ? `<div class="msec"><div class="msec-t">Uploaded Images (${allImgs.length})</div>${thumbs(allImgs)}</div>` : ''}
    ${allPdfs.length ? `<div class="msec"><div class="msec-t">Uploaded PDFs (${allPdfs.length})</div>${pdfLinks(allPdfs)}</div>` : ''}
    `;

    const saveStatusBtn = document.getElementById('saveStatusBtn-' + a.id);
    if (saveStatusBtn) saveStatusBtn.addEventListener('click', () => saveStatus(a.id));

    const noteTa = document.getElementById('noteta-' + a.id);
    const unsavedDot = document.getElementById('unsavedDot-' + a.id);
    if (noteTa) {
      const initialValue = noteTa.value;
      noteTa.addEventListener('input', () => {
        noteDirty = noteTa.value !== initialValue;
        if (unsavedDot) unsavedDot.style.display = noteDirty ? 'block' : 'none';
      });
    }
    const saveNoteBtn = document.getElementById('saveNoteBtn-' + a.id);
    if (saveNoteBtn) saveNoteBtn.addEventListener('click', () => saveNote(a.id));

    document.querySelectorAll('.fthumb').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-stop]')) return;
        openLbx(el.dataset.url);
      });
    });
  }

  /* ────────────────────────────────────────────────────────────
     SAVE STATUS / NOTE
     ──────────────────────────────────────────────────────────── */
  async function saveStatus(id) {
    const sel = document.getElementById('ssel-' + id);
    const btn = document.getElementById('saveStatusBtn-' + id);
    if (!sel) return;
    if (btn) btn.disabled = true;
    try {
      const fd = new FormData();
      fd.append('action', 'status'); fd.append('id', id); fd.append('status', sel.value);
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) showToast('Status updated to "' + sel.value + '"', 'ok');
      else showToast('Failed to update status.', 'err');
    } catch (_) {
      showToast('Network error while updating status.', 'err');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function saveNote(id) {
    const ta = document.getElementById('noteta-' + id);
    const ok = document.getElementById('noteok-' + id);
    const btn = document.getElementById('saveNoteBtn-' + id);
    const dot = document.getElementById('unsavedDot-' + id);
    if (!ta) return;
    if (btn) btn.disabled = true;
    try {
      const fd = new FormData();
      fd.append('action', 'note'); fd.append('id', id); fd.append('note', ta.value);
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) {
        ok.style.display = 'inline';
        setTimeout(() => { ok.style.display = 'none'; }, 2500);
        noteDirty = false;
        if (dot) dot.style.display = 'none';
      } else {
        showToast('Failed to save note.', 'err');
      }
    } catch (_) {
      showToast('Network error while saving the note.', 'err');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ────────────────────────────────────────────────────────────
     COPY EMAIL quick action
     ──────────────────────────────────────────────────────────── */
  const copyEmailBtn = document.getElementById('mCopyEmail');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = copyEmailBtn.dataset.email;
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        showToast('Email copied: ' + email, 'ok', 2200);
      } catch (_) {
        showToast('Could not copy \u2014 clipboard access blocked.', 'err');
      }
    });
  }

  /* ────────────────────────────────────────────────────────────
     LIGHTBOX
     ──────────────────────────────────────────────────────────── */
  let lbxUrls = [], lbxIdx = 0;

  window.openLbx = function (url) {
    lbxUrls = Array.from(document.querySelectorAll('.fthumb img')).map(i => i.src);
    lbxIdx = lbxUrls.indexOf(url);
    if (lbxIdx < 0) { lbxUrls = [url]; lbxIdx = 0; }
    lbxShow();
  };
  function lbxShow() {
    const lbx = document.getElementById('lbx');
    const img = document.getElementById('lbxImg');
    const prev = document.getElementById('lbxPrev');
    const next = document.getElementById('lbxNext');
    img.src = lbxUrls[lbxIdx];
    prev.disabled = lbxIdx === 0;
    next.disabled = lbxIdx === lbxUrls.length - 1;
    prev.style.display = next.style.display = lbxUrls.length < 2 ? 'none' : 'flex';
    lbx.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  window.lbxNav = function (dir) {
    lbxIdx = Math.max(0, Math.min(lbxUrls.length - 1, lbxIdx + dir));
    lbxShow();
  };
  window.closeLbx = function () {
    document.getElementById('lbx').classList.remove('open');
    document.getElementById('lbxImg').src = '';
    document.body.style.overflow = '';
  };

  document.addEventListener('keydown', e => {
    const lbxOpen = document.getElementById('lbx').classList.contains('open');
    const modalOpen = document.getElementById('mbg').classList.contains('open');
    if (e.key === 'Escape') {
      if (lbxOpen) { closeLbx(); return; }
      if (modalOpen) { closeModal(); return; }
    }
    if (lbxOpen) {
      if (e.key === 'ArrowLeft') lbxNav(-1);
      if (e.key === 'ArrowRight') lbxNav(1);
    }
  });

  const mbgEl = document.getElementById('mbg');
  if (mbgEl) mbgEl.addEventListener('click', (e) => { if (e.target === mbgEl) closeModal(); });

  const lbxBackdrop = document.querySelector('.lbx-backdrop');
  if (lbxBackdrop) lbxBackdrop.addEventListener('click', closeLbx);

  /* Row "View" buttons (table + duplicate panel + "other submissions" in
     modal) use event delegation so re-rendered content doesn't need
     re-binding. */
  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view-id]');
    if (viewBtn) { openModal(viewBtn.dataset.viewId); }
  });
})();
