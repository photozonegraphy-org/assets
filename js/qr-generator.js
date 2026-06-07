    const nav = document.getElementById('nav');
    window.addEventListener('scroll', () => nav.classList.toggle('stuck', window.scrollY > 24), { passive: true });
    const ham = document.getElementById('ham'), mobNav = document.getElementById('mob-nav');
    ham.addEventListener('click', () => { ham.classList.toggle('open'); mobNav.classList.toggle('open'); document.body.style.overflow = mobNav.classList.contains('open') ? 'hidden' : ''; });
    window.addEventListener('scroll', () => { const d = document.documentElement.scrollHeight - window.innerHeight; document.getElementById('readProgress').style.width = (d > 0 ? (window.scrollY / d) * 100 : 0) + '%'; }, { passive: true });
    const rObs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rObs.unobserve(e.target); } }), { threshold: .06, rootMargin: '0px 0px -28px 0px' });
    document.querySelectorAll('[data-r]').forEach(el => rObs.observe(el));
    function hideBrandText(img) { const tf = img.closest('.brand-logo-container')?.querySelector('.brand-text-fallback'); if (img.complete && img.naturalHeight !== 0) { if (tf) tf.style.display = 'none'; img.style.display = 'block'; } }
    function showBrandText(img) { const tf = img.closest('.brand-logo-container')?.querySelector('.brand-text-fallback'); if (tf) tf.style.display = 'flex'; img.style.display = 'none'; }
    function hideFooterBrandText(img) { if (img.complete && img.naturalHeight !== 0) img.style.display = 'block'; else img.style.display = 'none'; }
    function showFooterBrandText(img) { img.style.display = 'none'; const fb = document.getElementById('footerBrandText'); if (fb) fb.style.display = 'flex'; }
    document.addEventListener('DOMContentLoaded', () => { const li = document.querySelector('.brand-logo-img'); if (li && li.complete) { if (li.naturalHeight === 0) showBrandText(li); else hideBrandText(li); } });
    let currentType = 'url';
    let currentSize = 300;
    let currentCanvas = null;
    let currentQR = null;

    const typeConfig = {
      url: { icon: 'fa-solid fa-link', title: 'URL QR Code', sub: 'Enter a website or link', label: 'URL', placeholder: 'https://photozonegraphy.com' },
      text: { icon: 'fa-solid fa-font', title: 'Text QR Code', sub: 'Enter any plain text', label: 'Text', placeholder: 'Your text here…' },
      messaging: { icon: 'fa-solid fa-comment-dots', title: 'Messaging App QR Code', sub: 'Click Configure to set up your message', label: 'Generated Link', placeholder: 'Use the Configure button below to build your link' },
      email: { icon: 'fa-solid fa-envelope', title: 'Email QR Code', sub: 'Click Configure to set up your email', label: 'Generated Link', placeholder: 'Use the Configure button below to build your link' },
    };

    function setType(type, btn) {
      currentType = type;
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cfg = typeConfig[type];
      document.getElementById('cardIcon').innerHTML = `<i class="${cfg.icon}"></i>`;
      document.getElementById('cardTitle').textContent = cfg.title;
      document.getElementById('cardSub').textContent = cfg.sub;
      document.getElementById('inputLabel').textContent = cfg.label;
      document.getElementById('urlInput').placeholder = cfg.placeholder;
      const banner = document.getElementById('typeBanner');
      if (type === 'messaging') {
        banner.style.display = 'flex';
        document.getElementById('typeBannerText').textContent = 'Select an app, enter the phone number and optional message, then copy the generated link into the field above.';
      } else if (type === 'email') {
        banner.style.display = 'flex';
        document.getElementById('typeBannerText').textContent = 'Configure the recipient, subject, and message body — then copy the generated mailto: link into the field above.';
      } else {
        banner.style.display = 'none';
      }
    }

    function openModal() {
      if (currentType === 'messaging') document.getElementById('messagingModal').classList.add('open');
      else if (currentType === 'email') { document.getElementById('emailCcField').style.display = 'none'; document.getElementById('emailModal').classList.add('open'); }
      document.body.style.overflow = 'hidden';
    }
    function closeModal(id) { document.getElementById(id).classList.remove('open'); document.body.style.overflow = ''; }
    document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) closeModal(o.id); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.querySelectorAll('.modal-overlay.open').forEach(o => closeModal(o.id)); } });
    let selectedApp = 'whatsapp';
    const appIcons = { whatsapp: { emoji: '📱', color: '#25d366,#128c5e', fa: 'fa-brands fa-whatsapp' }, telegram: { emoji: '✈️', color: '#2ca5e0,#1a7ab8', fa: 'fa-brands fa-telegram' }, signal: { emoji: '🔒', color: '#3a76f0,#2454b6', fa: 'fa-solid fa-lock' }, viber: { emoji: '💬', color: '#7360f2,#5040c0', fa: 'fa-brands fa-viber' }, sms: { emoji: '💭', color: '#4a4a4a,#2a2a2a', fa: 'fa-solid fa-comment-sms' }, skype: { emoji: '🌐', color: '#00aff0,#0080b0', fa: 'fa-brands fa-skype' } };
    const appUrls = {
      whatsapp: (phone, msg) => `https://wa.me/${phone.replace(/\D/g, '')}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`,
      telegram: (phone, msg) => `https://t.me/${phone.replace(/\D/g, '')}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`,
      signal: (phone, msg) => `sms:${phone}${msg ? `?body=${encodeURIComponent(msg)}` : ''}`,
      viber: (phone, msg) => `viber://chat?number=${phone.replace(/\D/g, '')}`,
      sms: (phone, msg) => `sms:${phone}${msg ? `?body=${encodeURIComponent(msg)}` : ''}`,
      skype: (phone, msg) => `skype:${phone.replace(/\D/g, '')}?call`,
    };

    function selectApp(el) {
      document.querySelectorAll('.app-chip').forEach(c => c.classList.remove('active'));
      el.classList.add('active');
      selectedApp = el.dataset.app;
      const a = appIcons[selectedApp];
      document.getElementById('msgModalIcon').style.background = `linear-gradient(135deg,${a.color})`;
      document.getElementById('msgModalIcon').innerHTML = `<i class="${a.fa}"></i>`;
      document.getElementById('msgTextField').style.display = (selectedApp === 'skype') ? 'none' : 'block';
    }

    function generateMessagingLink() {
      const phone = document.getElementById('msgPhone').value.trim();
      const msg = document.getElementById('msgText').value.trim();
      if (!phone) { alert('Please enter a phone number.'); return; }
      const link = appUrls[selectedApp](phone, msg);
      document.getElementById('msgGeneratedLink').value = link;
      document.getElementById('msgSuccessBanner').classList.add('show');
      document.getElementById('msgSuccessBanner').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function generateEmailLink() {
      const to = document.getElementById('emailTo').value.trim();
      if (!to) { alert('Please enter a recipient email address.'); return; }
      const cc = document.getElementById('emailCc').value.trim();
      const sub = document.getElementById('emailSubject').value.trim();
      const body = document.getElementById('emailBody').value.trim();
      let link = `mailto:${to}`;
      const params = [];
      if (cc) params.push(`cc=${encodeURIComponent(cc)}`);
      if (sub) params.push(`subject=${encodeURIComponent(sub)}`);
      if (body) params.push(`body=${encodeURIComponent(body)}`);
      if (params.length) link += '?' + params.join('&');
      document.getElementById('emailGeneratedLink').value = link;
      document.getElementById('emailSuccessBanner').classList.add('show');
      document.getElementById('emailSuccessBanner').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function copyLink(inputId, btnId) {
      const input = document.getElementById(inputId);
      const btn = document.getElementById(btnId);
      navigator.clipboard.writeText(input.value).then(() => {
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        btn.classList.add('copied');
        document.getElementById('urlInput').value = input.value;
        setTimeout(() => { btn.innerHTML = '<i class="fa-solid fa-copy"></i> Copy'; btn.classList.remove('copied'); }, 2000);
      }).catch(() => { input.select(); document.execCommand('copy'); btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!'; btn.classList.add('copied'); document.getElementById('urlInput').value = input.value; setTimeout(() => { btn.innerHTML = '<i class="fa-solid fa-copy"></i> Copy'; btn.classList.remove('copied'); }, 2000); });
    }

    const urlInput = document.getElementById('urlInput');
    const statusMsg = document.getElementById('statusMsg');
    const qrInner = document.getElementById('qrInner');
    const qrContainer = document.getElementById('qrcodeContainer');
    const qrPlaceholder = document.getElementById('qrPlaceholder');
    const qrCaption = document.getElementById('qrCaption');

    document.querySelectorAll('.size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentSize = parseInt(btn.dataset.size);
        if (urlInput.value.trim()) generateQR();
      });
    });

    function setStatus(msg, type) {
      statusMsg.textContent = msg; statusMsg.className = 'status-msg ' + (type || '');
      if (type === 'ok') setTimeout(() => { if (statusMsg.textContent === msg) { statusMsg.textContent = ''; statusMsg.className = 'status-msg'; } }, 3000);
    }

    function clearQR() {
      while (qrContainer.firstChild) qrContainer.removeChild(qrContainer.firstChild);
      if (currentQR) { try { currentQR.clear(); } catch (e) { } currentQR = null; }
      currentCanvas = null;
    }

    function generateQR() {
      const text = urlInput.value.trim();
      if (!text) { setStatus('Please enter a URL, text, or use the Configure button to build a link.', 'err'); return; }
      clearQR();
      qrContainer.style.display = 'none';
      qrPlaceholder.style.display = 'flex';
      qrCaption.style.display = 'none';
      const fg = document.getElementById('fgColor').value;
      qrInner.classList.remove('generating'); void qrInner.offsetWidth; qrInner.classList.add('generating');
      setTimeout(() => qrInner.classList.remove('generating'), 600);
      try {
        currentQR = new QRCode(qrContainer, { text, width: currentSize, height: currentSize, colorDark: fg, colorLight: 'rgba(0,0,0,0)', correctLevel: QRCode.CorrectLevel.H });
        setTimeout(() => {
          const c = qrContainer.querySelector('canvas');
          if (c) { c.style.background = 'transparent'; currentCanvas = c; }
          qrPlaceholder.style.display = 'none'; qrContainer.style.display = 'block'; qrCaption.style.display = 'block';
          setStatus('QR code generated successfully.', 'ok');
        }, 60);
      } catch (e) { setStatus('Error: ' + e.message, 'err'); }
    }

    function getCanvas() {
      if (currentCanvas && currentCanvas.parentNode) return currentCanvas;
      const c = qrContainer.querySelector('canvas'); if (c) { currentCanvas = c; return c; } return null;
    }

    document.getElementById('downloadPngBtn').addEventListener('click', () => {
      const c = getCanvas(); if (!c) { setStatus('Generate a QR code first.', 'err'); return; }
      const a = document.createElement('a'); a.download = `qrcode_transparent_${Date.now()}.png`; a.href = c.toDataURL('image/png'); a.click(); setStatus('PNG downloaded — transparent background.', 'ok');
    });
    document.getElementById('downloadJpgBtn').addEventListener('click', () => {
      const c = getCanvas(); if (!c) { setStatus('Generate a QR code first.', 'err'); return; }
      const bg = document.getElementById('bgColorPicker').value;
      const off = document.createElement('canvas'); off.width = c.width; off.height = c.height;
      const ctx = off.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, off.width, off.height); ctx.drawImage(c, 0, 0);
      const a = document.createElement('a'); a.download = `qrcode_${Date.now()}.jpg`; a.href = off.toDataURL('image/jpeg', 1.0); a.click(); setStatus('JPG downloaded — solid background.', 'ok');
    });
    document.getElementById('downloadWebpBtn').addEventListener('click', () => {
      const c = getCanvas(); if (!c) { setStatus('Generate a QR code first.', 'err'); return; }
      const webp = c.toDataURL('image/webp', 1.0);
      const a = document.createElement('a');
      if (webp.startsWith('data:image/webp')) { a.download = `qrcode_transparent_${Date.now()}.webp`; a.href = webp; a.click(); setStatus('WebP downloaded — transparent background.', 'ok'); }
      else { a.download = `qrcode_transparent_${Date.now()}.png`; a.href = c.toDataURL('image/png'); a.click(); setStatus('WebP not supported in this browser — saved as PNG.', 'ok'); }
    });

    urlInput.addEventListener('keypress', e => { if (e.key === 'Enter') { e.preventDefault(); generateQR(); } });
    document.getElementById('generateBtn').addEventListener('click', generateQR);

    new MutationObserver(() => { const c = qrContainer.querySelector('canvas'); if (c) { c.style.background = 'transparent'; currentCanvas = c; } }).observe(qrContainer, { childList: true, subtree: true });
    document.getElementById('emailCcField').style.display = 'none';
