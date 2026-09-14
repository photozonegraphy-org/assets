function toast(msg, type) {
  const wrap = document.getElementById('toasts');
  if (!wrap) return;
  const d = document.createElement('div');
  d.className = 'toast' + (type === 'err' ? ' err' : '');
  d.textContent = msg;
  wrap.appendChild(d);
  setTimeout(function () { d.remove(); }, 3200);
}

function toggleDetails(btn) {
  const card = btn.closest('.report-card');
  const details = card.querySelector('.rc-details');
  const open = details.classList.toggle('open');
  btn.classList.toggle('open', open);
}

async function postAction(payload) {
  const fd = new FormData();
  Object.keys(payload).forEach(function (k) { fd.append(k, payload[k]); });
  fd.append('csrf_token', CSRF_TOKEN);
  const res = await fetch(window.location.pathname, { method: 'POST', body: fd });
  return res.json();
}

async function dismissReport(reportId, btn) {
  try {
    const data = await postAction({ action: 'dismiss', report_id: reportId });
    if (data.success) {
      const row = btn.closest('.report-row');
      if (row) row.remove();
      toast('Report dismissed');
      updateCardReportCount(btn);
    } else {
      toast(data.error || 'Failed', 'err');
    }
  } catch (e) {
    toast('Network error', 'err');
  }
}

async function dismissAllForImage(imageId, btn) {
  if (!confirm('Dismiss all reports for this image? The image itself will not be affected.')) return;
  try {
    const data = await postAction({ action: 'dismiss_all_for_image', image_id: imageId });
    if (data.success) {
      const card = btn.closest('.report-card');
      if (card) { card.style.opacity = '0'; setTimeout(function () { card.remove(); }, 250); }
      toast('All reports dismissed for this image');
    } else {
      toast(data.error || 'Failed', 'err');
    }
  } catch (e) {
    toast('Network error', 'err');
  }
}

async function deleteImage(imageId, btn) {
  if (!confirm('Permanently delete this image and all its reports? This cannot be undone.')) return;
  try {
    const data = await postAction({ action: 'delete_image', image_id: imageId });
    if (data.success) {
      const card = btn.closest('.report-card');
      if (card) { card.style.opacity = '0'; setTimeout(function () { card.remove(); }, 250); }
      toast('Image deleted');
    } else {
      toast(data.error || 'Failed', 'err');
    }
  } catch (e) {
    toast('Network error', 'err');
  }
}

function updateCardReportCount(btnInsideRow) {
  const card = btnInsideRow.closest('.report-card');
  if (!card) return;
  const badge = card.querySelector('.rc-report-badge');
  const remainingRows = card.querySelectorAll('.report-row').length;
  if (badge) {
    badge.innerHTML = '<i class="fa-solid fa-flag"></i> ' + remainingRows + ' report' + (remainingRows !== 1 ? 's' : '');
  }
  if (remainingRows === 0) {
    card.style.opacity = '0';
    setTimeout(function () { card.remove(); }, 250);
  }
}
