/* ==========================================================================
   PhotoZone Graphy — Contact Admin panel logic
   Depends on window.PZG_CONTACT_ADMIN_CONFIG: detailUrl, actionsUrl,
   currentAdminId, adminList, statusLabels
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.PZG_CONTACT_ADMIN_CONFIG || {};
  const DETAIL_URL = CFG.detailUrl || 'admin-contact-detail';
  const ACTIONS_URL = CFG.actionsUrl || 'admin-contact-actions';
  const STATUS_LABELS = CFG.statusLabels || {};
  const ADMIN_LIST = CFG.adminList || [];

  function esc(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }

  function showToast(msg, type) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove('show'), 3200);
  }

  /* ── Panel switching (sidebar) ── */
  const PANELS = ['dashboard', 'messages', 'topics', 'faqs', 'footer_links', 'settings'];
  window.go = function (name) {
    PANELS.forEach(p => {
      const el = document.getElementById('panel-' + p);
      if (el) el.classList.remove('on');
      document.querySelectorAll(`[onclick="go('${p}')"]`).forEach(b => b.classList.remove('act'));
    });
    const t = document.getElementById('panel-' + name);
    if (t) t.classList.add('on');
    document.querySelectorAll(`[onclick="go('${name}')"]`).forEach(b => b.classList.add('act'));
    history.replaceState(null, '', '?_panel=' + name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'dashboard') loadAnalytics();
  };

  /* ── Row selection + bulk bar (Tickets panel) ── */
  const headChk = document.getElementById('headChk');
  const bulkBar = document.getElementById('bulkBar');
  const bulkCount = document.getElementById('bulkCount');

  function getRowChecks() { return Array.from(document.querySelectorAll('.row-chk')); }
  function getSelectedIds() { return getRowChecks().filter(c => c.checked).map(c => c.value); }
  function updateBulkBar() {
    const ids = getSelectedIds();
    if (!bulkBar) return;
    bulkBar.classList.toggle('show', ids.length > 0);
    if (bulkCount) bulkCount.textContent = ids.length + ' selected';
    if (headChk) {
      headChk.checked = ids.length > 0 && ids.length === getRowChecks().length;
      headChk.indeterminate = ids.length > 0 && ids.length < getRowChecks().length;
    }
  }
  if (headChk) headChk.addEventListener('change', () => { getRowChecks().forEach(c => c.checked = headChk.checked); updateBulkBar(); });
  document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('row-chk')) updateBulkBar(); });

  const bulkClearBtn = document.getElementById('bulkClearBtn');
  if (bulkClearBtn) bulkClearBtn.addEventListener('click', () => {
    getRowChecks().forEach(c => c.checked = false);
    if (headChk) { headChk.checked = false; headChk.indeterminate = false; }
    updateBulkBar();
  });

  const bulkStatusBtn = document.getElementById('bulkStatusBtn');
  if (bulkStatusBtn) bulkStatusBtn.addEventListener('click', async () => {
    const ids = getSelectedIds();
    const status = document.getElementById('bulkStatusSel').value;
    if (!ids.length || !status) return;
    bulkStatusBtn.disabled = true;
    try {
      const fd = new FormData();
      fd.append('action', 'bulk_status'); fd.append('ids', ids.join(',')); fd.append('status', status);
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) { showToast(j.count + ' ticket(s) updated.', 'ok'); setTimeout(() => location.reload(), 800); }
      else showToast('Bulk update failed.', 'err');
    } catch (_) { showToast('Network error.', 'err'); }
    finally { bulkStatusBtn.disabled = false; }
  });

  const bulkAssignBtn = document.getElementById('bulkAssignBtn');
  if (bulkAssignBtn) bulkAssignBtn.addEventListener('click', async () => {
    const ids = getSelectedIds();
    const adminSel = document.getElementById('bulkAssignSel').value;
    if (!ids.length || adminSel === '') return;
    bulkAssignBtn.disabled = true;
    try {
      const fd = new FormData();
      fd.append('action', 'bulk_assign'); fd.append('ids', ids.join(',')); fd.append('admin_id', adminSel);
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) { showToast(j.count + ' ticket(s) reassigned.', 'ok'); setTimeout(() => location.reload(), 800); }
      else showToast('Bulk assign failed.', 'err');
    } catch (_) { showToast('Network error.', 'err'); }
    finally { bulkAssignBtn.disabled = false; }
  });

  /* ── Ticket detail modal ── */
  window.openModal = function (id) {
    document.getElementById('mbg').classList.add('open');
    document.body.style.overflow = 'hidden';
    document.getElementById('mname').textContent = 'Loading…';
    document.getElementById('mbody').innerHTML = '<div class="loading-block">Loading…</div>';

    const fd = new FormData();
    fd.append('action', 'get'); fd.append('id', id);
    fetch(DETAIL_URL, { method: 'POST', body: fd })
      .then(r => r.json())
      .then(renderTicket)
      .catch(() => { document.getElementById('mbody').innerHTML = '<div class="loading-block err">Failed to load ticket.</div>'; });
  };
  window.closeModal = function () {
    document.getElementById('mbg').classList.remove('open');
    document.body.style.overflow = '';
  };
  document.addEventListener('click', e => {
    const viewBtn = e.target.closest('[data-view-id]');
    if (viewBtn) openModal(viewBtn.dataset.viewId);
  });
  const mbgEl = document.getElementById('mbg');
  if (mbgEl) mbgEl.addEventListener('click', e => { if (e.target === mbgEl) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  function renderTicket(t) {
    if (t.error) { document.getElementById('mbody').innerHTML = '<div class="loading-block err">' + esc(t.error) + '</div>'; return; }

    document.getElementById('mname').textContent = t.full_name || '—';
    document.getElementById('msub').textContent = (t.topic_name || 'General') + (t.subtopic_name ? ' / ' + t.subtopic_name : '') + ' · ' + t.submitted_at;

    const adminOptions = '<option value="">Unassigned</option>' + ADMIN_LIST.map(a =>
      `<option value="${a.id}" ${String(t.assigned_admin_id) === String(a.id) ? 'selected' : ''}>${esc(a.full_name || a.username)}</option>`
    ).join('');

    const statusOptions = Object.keys(STATUS_LABELS).map(s =>
      `<option value="${s}" ${s === t.status ? 'selected' : ''}>${esc(STATUS_LABELS[s])}</option>`
    ).join('');

    function row(k, v) { return v ? `<div class="mrow"><span class="mk">${esc(k)}</span><span class="mv">${v}</span></div>` : ''; }

    function notesHtml(notes) {
      if (!notes || !notes.length) return '<p class="muted-txt">No internal notes yet.</p>';
      return notes.map(n => `
        <div class="note-item" data-note-id="${n.id}">
          <div class="note-head"><b>${esc(n.admin_name || 'Admin')}</b><span>${esc(n.created_at)}</span>
            <button class="note-del-btn" data-note-id="${n.id}" title="Delete note">&times;</button>
          </div>
          <div class="note-body">${esc(n.note)}</div>
        </div>`).join('');
    }

    function logHtml(log) {
      if (!log || !log.length) return '<p class="muted-txt" style="font-size:.72rem">No activity yet.</p>';
      return log.map(l => {
        let label = l.action === 'status_change'
          ? `Status: ${esc(l.old_value || '—')} → ${esc(l.new_value || '—')}`
          : l.action === 'assigned'
            ? `Assigned to ${esc(l.new_value ? (ADMIN_LIST.find(a => String(a.id) === String(l.new_value)) || {}).full_name || ('#' + l.new_value) : 'nobody')}`
            : esc(l.action);
        return `<div class="log-item"><span class="log-time">${esc(l.created_at)}</span> ${label} — <i>${esc(l.admin_name || '')}</i></div>`;
      }).join('');
    }

    const geoLine = [t.detected_city, t.detected_region, t.detected_country].filter(Boolean).join(', ') || 'Unknown';
    const phoneLine = (t.phone_country_code || t.phone_number) ? `${t.phone_country_code || ''} ${t.phone_number || ''}`.trim() : '';

    document.getElementById('mbody').innerHTML = `
      <div class="mgrid">
        <div>
          <div class="msec">
            <div class="msec-t">Message</div>
            ${row('From', `${esc(t.full_name)} &lt;<a href="mailto:${esc(t.email)}">${esc(t.email)}</a>&gt;`)}
            ${phoneLine ? row('Phone', esc(phoneLine)) : ''}
            ${row('Subject', esc(t.subject || '(no subject)'))}
            <div class="txt-block">${esc(t.message || '')}</div>
          </div>
          <div class="msec">
            <div class="msec-t">Location &amp; Technical</div>
            ${row('Location', esc(geoLine))}
            ${row('IP Address', `<span class="mono-cell">${esc(t.ip_address || '')}</span>`)}
            ${row('ISP', esc(t.detected_isp || '—'))}
            ${row('Timezone', esc(t.detected_timezone || '—'))}
          </div>
          <div class="msec">
            <div class="msec-t">Activity Log</div>
            <div class="log-list">${logHtml(t._log)}</div>
          </div>
        </div>
        <div>
          <div class="msec">
            <div class="msec-t">Ticket Controls</div>
            <div class="mrow">
              <span class="mk">Status</span>
              <span class="mv"><select class="ssel" id="statusSel">${statusOptions}</select></span>
            </div>
            <div class="mrow">
              <span class="mk">Assigned To</span>
              <span class="mv"><select class="ssel" id="assignSel">${adminOptions}</select></span>
            </div>
            <div class="mrow">
              <span class="mk">Category</span>
              <span class="mv"><input type="text" class="cat-input" id="categoryInput" value="${esc(t.category || '')}" placeholder="e.g. Certificate Issue"/></span>
            </div>
            <div class="mrow">
              <span class="mk">Satisfaction</span>
              <span class="mv"><div class="rating-picker" id="ratingPicker" data-value="${t.admin_rating || 0}">
                ${[1,2,3,4,5].map(n => `<span class="rstar ${n <= (t.admin_rating||0) ? 'on' : ''}" data-n="${n}">&#9733;</span>`).join('')}
              </div></span>
            </div>
            <div class="mrow">
              <span class="mk">Resolution Note</span>
              <span class="mv"><textarea class="note-ta" id="resolutionNote" placeholder="What was the outcome?">${esc(t.resolution_note || '')}</textarea></span>
            </div>
            <div class="save-row">
              <button class="btn bp sm" id="saveTicketBtn">Save Changes</button>
              <span class="save-ok" id="saveOk">&#10003; Saved</span>
            </div>
          </div>
          <div class="msec">
            <div class="msec-t">Internal Notes</div>
            <div class="notes-list" id="notesList">${notesHtml(t._notes)}</div>
            <textarea class="note-ta" id="newNoteTa" placeholder="Add an internal note (not visible to the user)…" style="margin-top:8px"></textarea>
            <button class="btn bs sm" id="addNoteBtn" style="margin-top:6px">Add Note</button>
          </div>
        </div>
      </div>`;

    const assignSel = document.getElementById('assignSel');
    assignSel.addEventListener('change', async () => {
      const fd = new FormData();
      fd.append('action', 'assign'); fd.append('id', t.id); fd.append('admin_id', assignSel.value || '0');
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      showToast(j.ok ? 'Assignment updated.' : 'Failed to update assignment.', j.ok ? 'ok' : 'err');
    });

    const ratingPicker = document.getElementById('ratingPicker');
    ratingPicker.querySelectorAll('.rstar').forEach(star => {
      star.addEventListener('click', () => {
        const n = parseInt(star.dataset.n, 10);
        ratingPicker.dataset.value = String(n);
        ratingPicker.querySelectorAll('.rstar').forEach(s => s.classList.toggle('on', parseInt(s.dataset.n, 10) <= n));
      });
    });

    document.getElementById('saveTicketBtn').addEventListener('click', async () => {
      const btn = document.getElementById('saveTicketBtn');
      btn.disabled = true;
      try {
        const fd = new FormData();
        fd.append('action', 'status');
        fd.append('id', t.id);
        fd.append('status', document.getElementById('statusSel').value);
        fd.append('resolution_note', document.getElementById('resolutionNote').value);
        fd.append('admin_rating', ratingPicker.dataset.value || '');
        const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
        const j = await r.json();
        if (j.ok) {
          const catFd = new FormData();
          catFd.append('action', 'category'); catFd.append('id', t.id); catFd.append('category', document.getElementById('categoryInput').value);
          await fetch(DETAIL_URL, { method: 'POST', body: catFd });
          const ok = document.getElementById('saveOk');
          ok.style.display = 'inline'; setTimeout(() => ok.style.display = 'none', 2200);
          showToast('Ticket updated.', 'ok');
        } else {
          showToast('Failed to save changes.', 'err');
        }
      } catch (_) { showToast('Network error.', 'err'); }
      finally { btn.disabled = false; }
    });

    document.getElementById('addNoteBtn').addEventListener('click', async () => {
      const ta = document.getElementById('newNoteTa');
      const note = ta.value.trim();
      if (!note) return;
      const fd = new FormData();
      fd.append('action', 'add_note'); fd.append('id', t.id); fd.append('note', note);
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) {
        const list = document.getElementById('notesList');
        const div = document.createElement('div');
        div.innerHTML = notesHtml([j.note]);
        list.prepend(div.firstElementChild);
        ta.value = '';
        showToast('Note added.', 'ok');
      } else {
        showToast('Failed to add note.', 'err');
      }
    });

    document.getElementById('mbody').addEventListener('click', async e => {
      const delBtn = e.target.closest('.note-del-btn');
      if (!delBtn) return;
      if (!confirm('Delete this note?')) return;
      const fd = new FormData();
      fd.append('action', 'delete_note'); fd.append('note_id', delBtn.dataset.noteId);
      const r = await fetch(DETAIL_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) delBtn.closest('.note-item').remove();
    });
  }

  /* ── Topics & Subtopics manager ── */
  const addTopicForm = document.getElementById('addTopicForm');
  if (addTopicForm) {
    addTopicForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData();
      fd.append('action', 'add_topic');
      fd.append('name', document.getElementById('newTopicName').value.trim());
      fd.append('display_order', document.getElementById('newTopicOrder').value || '0');
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to add topic.', 'err');
    });
  }

  document.addEventListener('click', async e => {
    const editTopicBtn = e.target.closest('.topic-edit-btn');
    if (editTopicBtn) {
      const name = prompt('Topic name:', editTopicBtn.dataset.name);
      if (name === null) return;
      const fd = new FormData();
      fd.append('action', 'edit_topic'); fd.append('id', editTopicBtn.dataset.id);
      fd.append('name', name); fd.append('display_order', editTopicBtn.dataset.order);
      fd.append('is_active', editTopicBtn.dataset.active === '1' ? '1' : '');
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) location.reload(); else showToast('Failed to update topic.', 'err');
      return;
    }

    const delTopicBtn = e.target.closest('.topic-delete-btn');
    if (delTopicBtn) {
      if (!confirm(`Delete topic "${delTopicBtn.dataset.name}" and all its subtopics? This cannot be undone.`)) return;
      const fd = new FormData();
      fd.append('action', 'delete_topic'); fd.append('id', delTopicBtn.dataset.id);
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) location.reload(); else showToast('Failed to delete topic.', 'err');
      return;
    }

    const saveRelBtn = e.target.closest('.related-answer-save-btn');
    if (saveRelBtn) {
      const topicId = saveRelBtn.dataset.topicId;
      const ta = document.querySelector(`.related-answer-ta[data-topic-id="${topicId}"]`);
      saveRelBtn.disabled = true;
      try {
        const fd = new FormData();
        fd.append('action', 'set_topic_related_answer');
        fd.append('id', topicId);
        fd.append('related_answer_override', ta ? ta.value : '');
        const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
        const j = await r.json();
        if (j.ok) {
          showToast('Related answer saved.', 'ok');
          setTimeout(() => location.reload(), 700);
        } else {
          showToast(j.msg || 'Failed to save.', 'err');
        }
      } catch (_) { showToast('Network error.', 'err'); }
      finally { saveRelBtn.disabled = false; }
      return;
    }

    const clearRelBtn = e.target.closest('.related-answer-clear-btn');
    if (clearRelBtn) {
      if (!confirm('Clear the custom override and go back to the auto-matched answer for this topic?')) return;
      const topicId = clearRelBtn.dataset.topicId;
      const fd = new FormData();
      fd.append('action', 'set_topic_related_answer');
      fd.append('id', topicId);
      fd.append('related_answer_override', '');
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) { showToast('Override cleared.', 'ok'); setTimeout(() => location.reload(), 700); }
      else showToast('Failed to clear override.', 'err');
      return;
    }

    const addSubBtn = e.target.closest('.add-subtopic-btn');
    if (addSubBtn) {
      openSubtopicModal({ topic_id: addSubBtn.dataset.topicId, topic_name: addSubBtn.dataset.topicName });
      return;
    }

    const editSubBtn = e.target.closest('.subtopic-edit-btn');
    if (editSubBtn) {
      openSubtopicModal({
        id: editSubBtn.dataset.id, name: editSubBtn.dataset.name, order: editSubBtn.dataset.order,
        active: editSubBtn.dataset.active, subject: editSubBtn.dataset.subject, message: editSubBtn.dataset.message,
      });
      return;
    }

    const delSubBtn = e.target.closest('.subtopic-delete-btn');
    if (delSubBtn) {
      if (!confirm(`Delete subtopic "${delSubBtn.dataset.name}"?`)) return;
      const fd = new FormData();
      fd.append('action', 'delete_subtopic'); fd.append('id', delSubBtn.dataset.id);
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) location.reload(); else showToast('Failed to delete subtopic.', 'err');
      return;
    }
  });

  function openSubtopicModal(data) {
    document.getElementById('subtopicModalTitle').textContent = data.id ? 'Edit Subtopic' : `Add Subtopic — ${data.topic_name || ''}`;
    document.getElementById('stId').value = data.id || '';
    document.getElementById('stTopicId').value = data.topic_id || '';
    document.getElementById('stName').value = data.name || '';
    document.getElementById('stSubject').value = data.subject || '';
    document.getElementById('stMessage').value = data.message || '';
    document.getElementById('stOrder').value = data.order || '0';
    document.getElementById('stActive').checked = data.active === undefined || data.active === '1';
    document.getElementById('subtopicMbg').classList.add('open');
  }
  window.closeSubtopicModal = function () { document.getElementById('subtopicMbg').classList.remove('open'); };

  const subtopicForm = document.getElementById('subtopicForm');
  if (subtopicForm) {
    subtopicForm.addEventListener('submit', async e => {
      e.preventDefault();
      const id = document.getElementById('stId').value;
      const fd = new FormData();
      fd.append('action', id ? 'edit_subtopic' : 'add_subtopic');
      if (id) fd.append('id', id); else fd.append('topic_id', document.getElementById('stTopicId').value);
      fd.append('name', document.getElementById('stName').value.trim());
      fd.append('subject_template', document.getElementById('stSubject').value);
      fd.append('message_template', document.getElementById('stMessage').value);
      fd.append('display_order', document.getElementById('stOrder').value || '0');
      if (document.getElementById('stActive').checked) fd.append('is_active', '1');
      const r = await fetch(ACTIONS_URL, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to save subtopic.', 'err');
    });
  }

  const subtopicMbgEl = document.getElementById('subtopicMbg');
  if (subtopicMbgEl) subtopicMbgEl.addEventListener('click', e => { if (e.target === subtopicMbgEl) closeSubtopicModal(); });

  /* ── Analytics (inline SVG charts, no external library) ── */
  const analyticsRangeSel = document.getElementById('analyticsRange');
  if (analyticsRangeSel) analyticsRangeSel.addEventListener('change', loadAnalytics);

  function loadAnalytics() {
    const rangeSel = document.getElementById('analyticsRange');
    const days = rangeSel ? rangeSel.value : 30;
    fetch(ACTIONS_URL + '?analytics=1&range=' + encodeURIComponent(days))
      .then(r => r.json())
      .then(renderAnalytics)
      .catch(() => {});
  }

  function renderAnalytics(d) {
    if (!d.ok) return;
    setText('astatVolume', d.total_in_range);
    setText('astatResRate', d.resolution_rate + '%');
    setText('astatRating', d.avg_rating !== null ? d.avg_rating + ' / 5' : '—');
    setText('astatResponse', d.avg_response_minutes !== null ? fmtMinutes(d.avg_response_minutes) : '—');

    drawVolumeChart(d.volume || []);
    drawBarList('statusBreakdownBars', (d.status_breakdown || []).map(r => ({ label: r.status, value: parseInt(r.c, 10) })), STATUS_LABELS);
    drawBarList('topCategoriesBars', (d.top_categories || []).map(r => ({ label: r.category, value: parseInt(r.c, 10) })));
    drawBarList('topCountriesBars', (d.top_countries || []).map(r => ({ label: r.country, value: parseInt(r.c, 10) })));
  }

  function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
  function fmtMinutes(m) {
    if (m < 60) return Math.round(m) + 'm';
    const h = m / 60;
    if (h < 48) return h.toFixed(1) + 'h';
    return (h / 24).toFixed(1) + 'd';
  }

  function drawVolumeChart(rows) {
    const svg = document.getElementById('volumeChart');
    if (!svg) return;
    if (!rows.length) { svg.innerHTML = '<text x="300" y="100" text-anchor="middle" fill="#9ca3af" font-size="13">No data in this range.</text>'; return; }

    const W = 600, H = 200, padL = 30, padB = 24, padT = 10, padR = 10;
    const max = Math.max(1, ...rows.map(r => parseInt(r.c, 10)));
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const stepX = rows.length > 1 ? innerW / (rows.length - 1) : 0;

    const points = rows.map((r, i) => {
      const x = padL + i * stepX;
      const y = padT + innerH - (parseInt(r.c, 10) / max) * innerH;
      return [x, y];
    });

    const pathD = points.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const areaD = pathD + ` L${points[points.length - 1][0].toFixed(1)},${(padT + innerH).toFixed(1)} L${points[0][0].toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const y = padT + innerH * f;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5dfd2" stroke-width="1"/>`;
    }).join('');

    const labelEvery = Math.max(1, Math.ceil(rows.length / 6));
    const xLabels = rows.map((r, i) => {
      if (i % labelEvery !== 0 && i !== rows.length - 1) return '';
      const x = padL + i * stepX;
      const d = new Date(r.d);
      const lbl = isNaN(d) ? r.d : (d.getMonth() + 1) + '/' + d.getDate();
      return `<text x="${x}" y="${H - 6}" font-size="9" fill="#8a7a63" text-anchor="middle">${lbl}</text>`;
    }).join('');

    svg.innerHTML = `
      ${gridLines}
      <path d="${areaD}" fill="rgba(196,154,42,.12)" stroke="none"/>
      <path d="${pathD}" fill="none" stroke="#c49a2a" stroke-width="2"/>
      ${points.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.4" fill="#c49a2a"/>`).join('')}
      ${xLabels}
    `;
  }

  function drawBarList(containerId, items, labelMap) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!items.length) { el.innerHTML = '<p class="muted-txt" style="font-size:.78rem">No data in this range.</p>'; return; }
    const max = Math.max(1, ...items.map(i => i.value));
    el.innerHTML = items.map(i => {
      const pct = Math.round((i.value / max) * 100);
      const label = labelMap && labelMap[i.label] ? labelMap[i.label] : (i.label || 'Unknown');
      return `
        <div class="bar-row">
          <div class="bar-label">${esc(label)}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <div class="bar-value">${i.value}</div>
        </div>`;
    }).join('');
  }

  // Load analytics on first paint if the dashboard is the active panel.
  if (document.getElementById('panel-dashboard') && document.getElementById('panel-dashboard').classList.contains('on')) {
    loadAnalytics();
  }
})();
