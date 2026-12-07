/* ==========================================================================
   PhotoZone Graphy — Contact Admin panel logic (v2)
   Depends on window.PZG_CONTACT_ADMIN_CONFIG: ajaxUrl, currentAdminId,
   adminList, statusLabels, helpSections
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.PZG_CONTACT_ADMIN_CONFIG || {};
  const AJAX_URL = CFG.ajaxUrl || 'admin_contact_ajax';
  const STATUS_LABELS = CFG.statusLabels || {};
  const ADMIN_LIST = CFG.adminList || [];

  function esc(s) { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }
  function debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; }

  function showToast(msg, type) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove('show'), 3200);
  }

  async function postAction(action, fields) {
    const fd = new FormData();
    fd.append('action', action);
    Object.entries(fields || {}).forEach(([k, v]) => fd.append(k, v));
    const r = await fetch(AJAX_URL, { method: 'POST', body: fd });
    return r.json();
  }

  /* ── Panel switching (sidebar) ── */
  const PANELS = ['dashboard', 'messages', 'livechat', 'search', 'topics', 'faqs', 'sections', 'settings', 'cache'];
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
    if (name === 'cache') loadCacheStatus();
    if (window.PZGLiveChatAdmin) window.PZGLiveChatAdmin.activate(name === 'livechat');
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
      const j = await postAction('bulk_status', { ids: ids.join(','), status });
      if (j.ok) { showToast(j.count + ' ticket(s) updated.', 'ok'); setTimeout(() => location.reload(), 800); }
      else showToast('Bulk update failed.', 'err');
    } catch (_) { showToast('Network error.', 'err'); }
    finally { bulkStatusBtn.disabled = false; }
  });

  const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
  if (bulkDeleteBtn) bulkDeleteBtn.addEventListener('click', async () => {
    const ids = getSelectedIds(); if (!ids.length) return;
    if (!confirm('Delete ' + ids.length + ' enquir' + (ids.length > 1 ? 'ies' : 'y') + ' and their pictures? This cannot be undone.')) return;
    bulkDeleteBtn.disabled = true;
    try {
      const j = await postAction('delete_tickets', { ids: ids.join(',') });
      if (j.ok) { showToast(j.deleted + ' enquiry(ies) deleted.', 'ok'); setTimeout(() => location.reload(), 800); }
      else showToast(j.error || 'Delete failed.', 'err');
    } catch (_) { showToast('Network error.', 'err'); }
    finally { bulkDeleteBtn.disabled = false; }
  });

  const bulkAssignBtn = document.getElementById('bulkAssignBtn');
  if (bulkAssignBtn) bulkAssignBtn.addEventListener('click', async () => {
    const ids = getSelectedIds();
    const adminSel = document.getElementById('bulkAssignSel').value;
    if (!ids.length || adminSel === '') return;
    bulkAssignBtn.disabled = true;
    try {
      const j = await postAction('bulk_assign', { ids: ids.join(','), admin_id: adminSel });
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
    postAction('get', { id }).then(renderTicket).catch(() => {
      document.getElementById('mbody').innerHTML = '<div class="loading-block err">Failed to load ticket.</div>';
    });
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeSubtopicModal(); closeFaqModal(); closeSectionModal(); closePdfModal(); } });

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

    function filesHtml(files) {
      if (!files || !files.length) return '';
      return '<div class="ct-ph" id="ctPh">' + files.map(f => `<div class="pi" data-fid="${f.id}"><img src="${esc(f.t || f.u)}" data-big="${esc(f.u)}" alt="${esc(f.n || 'Picture')}" loading="lazy"><button type="button" class="pd" data-fdel="${f.id}">Delete</button></div>`).join('') + '</div><p class="muted-txt" style="font-size:.72rem;margin:6px 0 0">Pictures are removed from storage automatically after the retention period.</p>';
    }
    function senderHtml() {
      const b = t._blocked, plan = t._member_plan;
      return `<div class="msec"><div class="msec-t">Sender</div>
        ${plan ? `<div class="mrow"><span class="mk">Plan</span><span class="mv">${esc(plan.charAt(0).toUpperCase() + plan.slice(1))}${plan !== 'free' ? ' (priority)' : ''}</span></div>` : ''}
        ${b ? `<div class="mrow"><span class="mk">Blocked</span><span class="mv">${esc(b.kind)}, until ${new Date(b.until * 1000).toLocaleString()} <button class="btn bs sm" id="unblockBtn" style="margin-left:6px">Unblock</button></span></div>` : `<div class="blk-row">
          <select id="blkKind" class="ssel"><option value="ip">IP address</option><option value="email">Email</option>${t.submitted_as_user_id ? '<option value="user">Member account</option>' : ''}</select>
          <select id="blkScope" class="ssel"><option value="all">Form and chat</option><option value="form">Form only</option><option value="chat">Chat only</option></select>
          <select id="blkHrs" class="ssel"><option value="6">6 hours</option><option value="12">12 hours</option><option value="24" selected>1 day</option><option value="72">3 days</option><option value="168">7 days</option></select>
          <button class="btn bs sm" id="blockBtn">Block</button></div>
          <p class="muted-txt" style="font-size:.72rem;margin:6px 0 0">* Blocking an IP address blocks every member and guest using it.</p>`}
        <div style="margin-top:10px"><button class="btn bs sm" id="delTicketBtn" style="color:#b3392c">Delete this enquiry</button></div></div>`;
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
            <div class="txt-block">${esc(t.message || '').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>')}</div>
            ${filesHtml(t._files)}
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
              <a class="btn bs sm" href="${AJAX_URL}?export=pdf_ticket_single&id=${t.id}" target="_blank"><i class="fa-solid fa-file-pdf"></i> Export PDF</a>
              <span class="save-ok" id="saveOk">&#10003; Saved</span>
            </div>
          </div>
          ${senderHtml()}
          <div class="msec">
            <div class="msec-t">Internal Notes</div>
            <div class="notes-list" id="notesList">${notesHtml(t._notes)}</div>
            <textarea class="note-ta" id="newNoteTa" placeholder="Add an internal note (not visible to the user)…" style="margin-top:8px"></textarea>
            <button class="btn bs sm" id="addNoteBtn" style="margin-top:6px">Add Note</button>
          </div>
        </div>
      </div>`;

    const mb = document.getElementById('mbody');
    mb.querySelectorAll('img[data-big]').forEach(im => im.addEventListener('click', () => { const u = im.dataset.big; if (!/^https:\/\/img\.photozonegraphy\.com\//.test(u)) return; const d = document.createElement('div'); d.className = 'ct-lbx'; d.innerHTML = '<img alt="" src="' + esc(u) + '">'; d.addEventListener('click', () => d.remove()); document.body.appendChild(d); }));
    mb.querySelectorAll('[data-fdel]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Delete this picture from storage? This cannot be undone.')) return; b.disabled = true;
      try { const j = await postAction('delete_file', { file_id: b.dataset.fdel }); if (j.ok) { b.closest('.pi').remove(); showToast('Picture deleted.', 'ok'); } else { showToast(j.error || 'Could not delete the picture.', 'err'); b.disabled = false; } } catch (_) { showToast('Network error.', 'err'); b.disabled = false; }
    }));
    const blockBtn = document.getElementById('blockBtn');
    if (blockBtn) blockBtn.addEventListener('click', async () => {
      blockBtn.disabled = true;
      try { const j = await postAction('block_sender', { id: t.id, kind: document.getElementById('blkKind').value, scope: document.getElementById('blkScope').value, hours: document.getElementById('blkHrs').value, reason: 'Blocked from enquiry #' + t.id }); showToast(j.ok ? 'Blocked.' : (j.error || 'Could not block.'), j.ok ? 'ok' : 'err'); if (j.ok) openModal(t.id); else blockBtn.disabled = false; } catch (_) { showToast('Network error.', 'err'); blockBtn.disabled = false; }
    });
    const unb = document.getElementById('unblockBtn');
    if (unb) unb.addEventListener('click', async () => { const j = await postAction('unblock_sender', { id: t.id }); showToast(j.ok ? 'Unblocked.' : 'Failed.', j.ok ? 'ok' : 'err'); if (j.ok) openModal(t.id); });
    const delT = document.getElementById('delTicketBtn');
    if (delT) delT.addEventListener('click', async () => {
      if (!confirm('Delete this enquiry and its pictures? This cannot be undone.')) return; delT.disabled = true;
      try { const j = await postAction('delete_tickets', { ids: String(t.id) }); if (j.ok) { showToast('Deleted.', 'ok'); closeModal(); setTimeout(() => location.reload(), 600); } else { showToast(j.error || 'Delete failed.', 'err'); delT.disabled = false; } } catch (_) { showToast('Network error.', 'err'); delT.disabled = false; }
    });
    const assignSel = document.getElementById('assignSel');
    assignSel.addEventListener('change', async () => {
      const j = await postAction('assign', { id: t.id, admin_id: assignSel.value || '0' });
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
        const j = await postAction('status', {
          id: t.id,
          status: document.getElementById('statusSel').value,
          resolution_note: document.getElementById('resolutionNote').value,
          admin_rating: ratingPicker.dataset.value || '',
        });
        if (j.ok) {
          await postAction('category', { id: t.id, category: document.getElementById('categoryInput').value });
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
      const j = await postAction('add_note', { id: t.id, note });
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
      const j = await postAction('delete_note', { note_id: delBtn.dataset.noteId });
      if (j.ok) delBtn.closest('.note-item').remove();
    });
  }

  /* ── Topics & Subtopics manager ── */
  const addTopicForm = document.getElementById('addTopicForm');
  if (addTopicForm) {
    addTopicForm.addEventListener('submit', async e => {
      e.preventDefault();
      const j = await postAction('add_topic', {
        name: document.getElementById('newTopicName').value.trim(),
        display_order: document.getElementById('newTopicOrder').value || '0',
      });
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to add topic.', 'err');
    });
  }

  document.addEventListener('click', async e => {
    const editTopicBtn = e.target.closest('.topic-edit-btn');
    if (editTopicBtn) {
      const name = prompt('Topic name:', editTopicBtn.dataset.name);
      if (name === null) return;
      const j = await postAction('edit_topic', {
        id: editTopicBtn.dataset.id, name, display_order: editTopicBtn.dataset.order,
        is_active: editTopicBtn.dataset.active === '1' ? '1' : '',
      });
      if (j.ok) location.reload(); else showToast('Failed to update topic.', 'err');
      return;
    }

    const delTopicBtn = e.target.closest('.topic-delete-btn');
    if (delTopicBtn) {
      if (!confirm(`Delete topic "${delTopicBtn.dataset.name}" and all its subtopics? This cannot be undone.`)) return;
      const j = await postAction('delete_topic', { id: delTopicBtn.dataset.id });
      if (j.ok) location.reload(); else showToast('Failed to delete topic.', 'err');
      return;
    }

    const saveRelBtn = e.target.closest('.related-answer-save-btn');
    if (saveRelBtn) {
      const topicId = saveRelBtn.dataset.topicId;
      const ta = document.querySelector(`.related-answer-ta[data-topic-id="${topicId}"]`);
      saveRelBtn.disabled = true;
      try {
        const j = await postAction('set_topic_related_answer', { id: topicId, related_answer_override: ta ? ta.value : '' });
        if (j.ok) { showToast('Related answer saved.', 'ok'); setTimeout(() => location.reload(), 700); }
        else showToast(j.msg || 'Failed to save.', 'err');
      } catch (_) { showToast('Network error.', 'err'); }
      finally { saveRelBtn.disabled = false; }
      return;
    }

    const clearRelBtn = e.target.closest('.related-answer-clear-btn');
    if (clearRelBtn) {
      if (!confirm('Clear the custom override and go back to the auto-matched answer for this topic?')) return;
      const j = await postAction('set_topic_related_answer', { id: clearRelBtn.dataset.topicId, related_answer_override: '' });
      if (j.ok) { showToast('Override cleared.', 'ok'); setTimeout(() => location.reload(), 700); }
      else showToast('Failed to clear override.', 'err');
      return;
    }

    const addSubBtn = e.target.closest('.add-subtopic-btn');
    if (addSubBtn) { openSubtopicModal({ topic_id: addSubBtn.dataset.topicId, topic_name: addSubBtn.dataset.topicName }); return; }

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
      const j = await postAction('delete_subtopic', { id: delSubBtn.dataset.id });
      if (j.ok) location.reload(); else showToast('Failed to delete subtopic.', 'err');
      return;
    }

    /* FAQ actions */
    const faqEditBtn = e.target.closest('.faq-edit-btn');
    if (faqEditBtn) {
      openFaqModal({
        id: faqEditBtn.dataset.id, question: faqEditBtn.dataset.question, answer: faqEditBtn.dataset.answer,
        section: faqEditBtn.dataset.section, order: faqEditBtn.dataset.order, active: faqEditBtn.dataset.active,
      });
      return;
    }
    const faqDelBtn = e.target.closest('.faq-delete-btn');
    if (faqDelBtn) {
      if (!confirm('Delete this FAQ?')) return;
      const j = await postAction('delete_faq', { id: faqDelBtn.dataset.id });
      if (j.ok) location.reload(); else showToast('Failed to delete FAQ.', 'err');
      return;
    }

    /* Section actions */
    const secEditBtn = e.target.closest('.section-edit-btn');
    if (secEditBtn) {
      openSectionModal({
        id: secEditBtn.dataset.id, key: secEditBtn.dataset.key, label: secEditBtn.dataset.label,
        sub: secEditBtn.dataset.sub, icon: secEditBtn.dataset.icon, order: secEditBtn.dataset.order, active: secEditBtn.dataset.active,
      });
      return;
    }
    const secDelBtn = e.target.closest('.section-delete-btn');
    if (secDelBtn) {
      if (!confirm(`Delete section "${secDelBtn.dataset.label}"?`)) return;
      const j = await postAction('delete_section', { id: secDelBtn.dataset.id });
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to delete section.', 'err');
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
  window.closeSubtopicModal = function () { const m = document.getElementById('subtopicMbg'); if (m) m.classList.remove('open'); };

  const subtopicForm = document.getElementById('subtopicForm');
  if (subtopicForm) {
    subtopicForm.addEventListener('submit', async e => {
      e.preventDefault();
      const id = document.getElementById('stId').value;
      const fields = {
        name: document.getElementById('stName').value.trim(),
        subject_template: document.getElementById('stSubject').value,
        message_template: document.getElementById('stMessage').value,
        display_order: document.getElementById('stOrder').value || '0',
      };
      if (id) fields.id = id; else fields.topic_id = document.getElementById('stTopicId').value;
      if (document.getElementById('stActive').checked) fields.is_active = '1';
      const j = await postAction(id ? 'edit_subtopic' : 'add_subtopic', fields);
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to save subtopic.', 'err');
    });
  }
  const subtopicMbgEl = document.getElementById('subtopicMbg');
  if (subtopicMbgEl) subtopicMbgEl.addEventListener('click', e => { if (e.target === subtopicMbgEl) closeSubtopicModal(); });

  /* ── FAQ add/edit modal ── */
  function openFaqModal(data) {
    document.getElementById('faqModalTitle').textContent = data.id ? 'Edit FAQ' : 'Add FAQ';
    document.getElementById('faqId').value = data.id || '';
    document.getElementById('faqQuestion').value = data.question || '';
    document.getElementById('faqAnswer').value = data.answer || '';
    document.getElementById('faqSection').value = data.section || 'general';
    document.getElementById('faqOrder').value = data.order || '0';
    document.getElementById('faqActive').checked = data.active === undefined || data.active === '1';
    document.getElementById('faqMbg').classList.add('open');
  }
  window.closeFaqModal = function () { const m = document.getElementById('faqMbg'); if (m) m.classList.remove('open'); };

  const addFaqForm = document.getElementById('addFaqForm');
  if (addFaqForm) {
    addFaqForm.addEventListener('submit', async e => {
      e.preventDefault();
      const j = await postAction('add_faq', {
        question: document.getElementById('newFaqQuestion').value.trim(),
        answer: document.getElementById('newFaqAnswer').value.trim(),
        section_key: document.getElementById('newFaqSection').value,
        display_order: document.getElementById('newFaqOrder').value || '0',
      });
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to add FAQ.', 'err');
    });
  }
  const faqEditForm = document.getElementById('faqEditForm');
  if (faqEditForm) {
    faqEditForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fields = {
        id: document.getElementById('faqId').value,
        question: document.getElementById('faqQuestion').value.trim(),
        answer: document.getElementById('faqAnswer').value.trim(),
        section_key: document.getElementById('faqSection').value,
        display_order: document.getElementById('faqOrder').value || '0',
      };
      if (document.getElementById('faqActive').checked) fields.is_active = '1';
      const j = await postAction('edit_faq', fields);
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to save FAQ.', 'err');
    });
  }
  const faqMbgEl = document.getElementById('faqMbg');
  if (faqMbgEl) faqMbgEl.addEventListener('click', e => { if (e.target === faqMbgEl) closeFaqModal(); });

  /* ── Help Section add/edit modal ── */
  function openSectionModal(data) {
    document.getElementById('sectionModalTitle').textContent = data.id ? 'Edit Section' : 'Add Section';
    document.getElementById('secId').value = data.id || '';
    document.getElementById('secKey').value = data.key || '';
    document.getElementById('secKey').readOnly = !!data.id;
    document.getElementById('secLabel').value = data.label || '';
    document.getElementById('secSub').value = data.sub || '';
    document.getElementById('secIcon').value = data.icon || 'info';
    document.getElementById('secOrder').value = data.order || '0';
    document.getElementById('secActive').checked = data.active === undefined || data.active === '1';
    document.getElementById('sectionMbg').classList.add('open');
  }
  window.closeSectionModal = function () { const m = document.getElementById('sectionMbg'); if (m) m.classList.remove('open'); };

  const addSectionForm = document.getElementById('addSectionForm');
  if (addSectionForm) {
    addSectionForm.addEventListener('submit', async e => {
      e.preventDefault();
      const j = await postAction('add_section', {
        section_key: document.getElementById('newSectionKey').value.trim(),
        label: document.getElementById('newSectionLabel').value.trim(),
        sub: document.getElementById('newSectionSub').value.trim(),
        icon_key: document.getElementById('newSectionIcon').value,
        display_order: document.getElementById('newSectionOrder').value || '0',
      });
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to add section.', 'err');
    });
  }
  const sectionEditForm = document.getElementById('sectionEditForm');
  if (sectionEditForm) {
    sectionEditForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fields = {
        id: document.getElementById('secId').value,
        label: document.getElementById('secLabel').value.trim(),
        sub: document.getElementById('secSub').value.trim(),
        icon_key: document.getElementById('secIcon').value,
        display_order: document.getElementById('secOrder').value || '0',
      };
      if (document.getElementById('secActive').checked) fields.is_active = '1';
      const j = await postAction('edit_section', fields);
      if (j.ok) location.reload(); else showToast(j.msg || 'Failed to save section.', 'err');
    });
  }
  const sectionMbgEl = document.getElementById('sectionMbg');
  if (sectionMbgEl) sectionMbgEl.addEventListener('click', e => { if (e.target === sectionMbgEl) closeSectionModal(); });

  /* ── Settings form ── */
  const settingsForm = document.getElementById('settingsForm');
  if (settingsForm) {
    settingsForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(settingsForm);
      const fields = {};
      fd.forEach((v, k) => fields[k] = v);
      const j = await postAction('save_settings', fields);
      showToast(j.ok ? 'Settings saved.' : 'Failed to save settings.', j.ok ? 'ok' : 'err');
    });
  }

  /* ── PDF export modal ── */
  window.openPdfModal = function () {
    const range = document.getElementById('analyticsRange') ? document.getElementById('analyticsRange').value : 30;
    document.getElementById('pdfChoiceSummary').href = `${AJAX_URL}?export=pdf_summary&range=${encodeURIComponent(range)}`;
    document.getElementById('pdfMbg').classList.add('open');
  };
  window.closePdfModal = function () { const m = document.getElementById('pdfMbg'); if (m) m.classList.remove('open'); };
  const exportPdfBtn = document.getElementById('exportPdfBtn');
  if (exportPdfBtn) exportPdfBtn.addEventListener('click', openPdfModal);
  const pdfMbgEl = document.getElementById('pdfMbg');
  if (pdfMbgEl) pdfMbgEl.addEventListener('click', e => { if (e.target === pdfMbgEl) closePdfModal(); });

  /* ── Cache panel ── */
  async function loadCacheStatus() {
    const box = document.getElementById('cacheStatusBox');
    if (!box) return;
    box.textContent = 'Loading…';
    try {
      const r = await fetch(AJAX_URL + '?cache_status=1');
      const j = await r.json();
      if (!j.ok) { box.textContent = 'Could not load cache status.'; return; }
      if (!j.exists) { box.innerHTML = '<span class="badge binact">Not cached</span> The next visitor will trigger a fresh build.'; return; }
      const hrsLeft = Math.round((j.expires_in_seconds || 0) / 3600);
      box.innerHTML = `<span class="badge bact">Cached</span> Built ${esc(j.built_at)} &middot; expires in ~${hrsLeft}h`;
    } catch (_) { box.textContent = 'Network error loading cache status.'; }
  }
  const clearCacheBtn = document.getElementById('clearCacheBtn');
  if (clearCacheBtn) clearCacheBtn.addEventListener('click', async () => {
    clearCacheBtn.disabled = true;
    try {
      const j = await postAction('clear_cache', {});
      showToast(j.ok ? 'Cache cleared.' : 'Failed to clear cache.', j.ok ? 'ok' : 'err');
      loadCacheStatus();
    } finally { clearCacheBtn.disabled = false; }
  });

  /* ── Search panel ── */
  const peopleSearchInput = document.getElementById('peopleSearchInput');
  const peopleSearchCountry = document.getElementById('peopleSearchCountry');
  const peopleSearchResults = document.getElementById('peopleSearchResults');
  const peopleSearchTbody = document.getElementById('peopleSearchTbody');
  const peopleSearchEmpty = document.getElementById('peopleSearchEmpty');

  const runPeopleSearch = debounce(async () => {
    const q = peopleSearchInput ? peopleSearchInput.value.trim() : '';
    const country = peopleSearchCountry ? peopleSearchCountry.value : '';
    if (q.length < 2 && !country) { peopleSearchResults.style.display = 'none'; peopleSearchEmpty.style.display = 'none'; return; }
    const r = await fetch(`${AJAX_URL}?search_people=1&q=${encodeURIComponent(q)}&country=${encodeURIComponent(country)}`);
    const j = await r.json();
    const rows = (j.ok && j.rows) ? j.rows : [];
    if (!rows.length) { peopleSearchResults.style.display = 'none'; peopleSearchEmpty.style.display = 'block'; return; }
    peopleSearchEmpty.style.display = 'none';
    peopleSearchResults.style.display = 'block';
    peopleSearchTbody.innerHTML = rows.map(r => {
      const loc = [r.detected_city, r.detected_country].filter(Boolean).join(', ') || '—';
      return `<tr>
        <td class="mono-cell">${r.id}</td>
        <td><div class="tk-name">${esc(r.full_name)}</div><div class="tk-sub">${esc(r.email)}</div></td>
        <td>${esc(loc)}</td>
        <td>${esc(r.topic_name || '—')}</td>
        <td><span class="badge status-${esc(r.status)}">${esc(STATUS_LABELS[r.status] || r.status)}</span></td>
        <td class="mono-cell">${esc((r.submitted_at || '').slice(0, 10))}</td>
        <td><button class="btn bs xs" data-view-id="${r.id}">View &rarr;</button></td>
      </tr>`;
    }).join('');
  }, 300);

  if (peopleSearchInput) peopleSearchInput.addEventListener('input', runPeopleSearch);
  if (peopleSearchCountry) peopleSearchCountry.addEventListener('change', runPeopleSearch);

  const topicSearchInput = document.getElementById('topicSearchInput');
  const topicSearchResults = document.getElementById('topicSearchResults');
  const runTopicSearch = debounce(async () => {
    const q = topicSearchInput.value.trim();
    if (!q) { topicSearchResults.innerHTML = ''; return; }
    const r = await fetch(`${AJAX_URL}?search_topics=1&q=${encodeURIComponent(q)}`);
    const j = await r.json();
    if (!j.ok) return;
    const items = [
      ...j.topics.map(t => `<div class="search-result-item"><b>${esc(t.name)}</b><div class="sri-meta">Topic</div></div>`),
      ...j.subtopics.map(s => `<div class="search-result-item"><b>${esc(s.name)}</b><div class="sri-meta">Subtopic of ${esc(s.topic_name || '—')}</div></div>`),
    ];
    topicSearchResults.innerHTML = items.length ? items.join('') : '<div class="empty">No matches.</div>';
  }, 250);
  if (topicSearchInput) topicSearchInput.addEventListener('input', runTopicSearch);

  const faqSearchInput = document.getElementById('faqSearchInput');
  const faqSearchResults = document.getElementById('faqSearchResults');
  const runFaqSearch = debounce(async () => {
    const q = faqSearchInput.value.trim();
    if (!q) { faqSearchResults.innerHTML = ''; return; }
    const r = await fetch(`${AJAX_URL}?search_faqs=1&q=${encodeURIComponent(q)}`);
    const j = await r.json();
    if (!j.ok) return;
    faqSearchResults.innerHTML = j.rows.length ? j.rows.map(f =>
      `<div class="search-result-item"><b>${esc(f.question)}</b><div class="sri-meta">${esc((f.answer || '').slice(0, 120))}…</div></div>`
    ).join('') : '<div class="empty">No matches.</div>';
  }, 250);
  if (faqSearchInput) faqSearchInput.addEventListener('input', runFaqSearch);

  /* ══ Analytics (canvas line chart + bar lists) ══ */
  const analyticsRangeSel = document.getElementById('analyticsRange');
  if (analyticsRangeSel) analyticsRangeSel.addEventListener('change', loadAnalytics);

  function loadAnalytics() {
    const rangeSel = document.getElementById('analyticsRange');
    const days = rangeSel ? rangeSel.value : 30;
    fetch(AJAX_URL + '?analytics=1&range=' + encodeURIComponent(days))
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
    setText('volumeChartSub', `${d.volume.length} days`);

    drawVolumeChart(d.volume || []);
    drawBarList('statusBreakdownBars', (d.status_breakdown || []).map(r => ({ label: r.status, value: r.c })), STATUS_LABELS);
    drawBarList('topCategoriesBars', (d.top_categories || []).map(r => ({ label: r.category, value: r.c })));
    drawBarList('topTopicsBars', (d.top_topics || []).map(r => ({ label: r.topic, value: r.c })));
    drawBarList('topCountriesBars', (d.top_countries || []).map(r => ({ label: r.country, value: r.c })));
  }

  function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
  function fmtMinutes(m) {
    if (m < 60) return Math.round(m) + 'm';
    const h = m / 60;
    if (h < 48) return h.toFixed(1) + 'h';
    return (h / 24).toFixed(1) + 'd';
  }

  /* Canvas-based line chart (replaces the old inline-SVG version) with a
     hover tooltip, device-pixel-ratio-aware rendering so it stays crisp
     on retina displays without the chart getting heavier. */
  function drawVolumeChart(rows) {
    const wrap = document.getElementById('volumeChart') && document.getElementById('volumeChart').parentElement;
    const canvas = document.getElementById('volumeChart');
    const tip = document.getElementById('volumeTip');
    if (!canvas || !wrap) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = wrap.getBoundingClientRect();
    const W = Math.max(200, rect.width);
    const H = Math.max(120, rect.height);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (!rows.length) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data in this range.', W / 2, H / 2);
      return;
    }

    const padL = 34, padB = 22, padT = 8, padR = 8;
    const max = Math.max(1, ...rows.map(r => r.c));
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const stepX = rows.length > 1 ? innerW / (rows.length - 1) : 0;
    const points = rows.map((r, i) => ({ x: padL + i * stepX, y: padT + innerH - (r.c / max) * innerH, d: r.d, c: r.c }));

    // Grid
    ctx.strokeStyle = '#e5dfd2';
    ctx.lineWidth = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(f => {
      const y = padT + innerH * f;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    });

    // Area
    ctx.beginPath();
    points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, padT + innerH);
    ctx.lineTo(points[0].x, padT + innerH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(196,154,42,.12)';
    ctx.fill();

    // Line
    ctx.beginPath();
    points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#c49a2a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Points
    ctx.fillStyle = '#c49a2a';
    points.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill(); });

    // X labels
    ctx.fillStyle = '#8a7a63';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    const labelEvery = Math.max(1, Math.ceil(rows.length / 6));
    points.forEach((p, i) => {
      if (i % labelEvery !== 0 && i !== points.length - 1) return;
      const dt = new Date(p.d);
      const lbl = isNaN(dt) ? p.d : (dt.getMonth() + 1) + '/' + dt.getDate();
      ctx.fillText(lbl, p.x, H - 6);
    });

    // Hover tooltip
    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      let nearest = points[0], minD = Infinity;
      points.forEach(p => { const dd = Math.abs(p.x - mx); if (dd < minD) { minD = dd; nearest = p; } });
      if (tip) {
        tip.textContent = `${nearest.d}: ${nearest.c}`;
        tip.style.left = nearest.x + 'px';
        tip.style.top = nearest.y + 'px';
        tip.classList.add('show');
      }
    };
    canvas.onmouseleave = function () { if (tip) tip.classList.remove('show'); };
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
  if (document.getElementById('panel-cache') && document.getElementById('panel-cache').classList.contains('on')) {
    loadCacheStatus();
  }

  window.addEventListener('resize', debounce(() => {
    if (document.getElementById('panel-dashboard') && document.getElementById('panel-dashboard').classList.contains('on')) loadAnalytics();
  }, 200));
})();
