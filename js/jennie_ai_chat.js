/**
 * jennie_ai_chat.js
 * ───────────────────
 * All client-side behavior for JennieAI.php. Vanilla JS, no build step,
 * no framework — per product requirement. Talks to:
 *   - jennie_ai_chat.php   (POST, SSE stream) for sending messages
 *   - jennie_ai_balance.php (GET, JSON) for refreshing the token pill
 *   - /api/jennie_status    (GET, JSON) for the online/offline dot,
 *     reusing the existing heartbeat-backed status endpoint
 *
 * Structure:
 *   1. Tiny markdown renderer (headings, bold/italic, lists, links,
 *      inline code, fenced code blocks with copy buttons, blockquotes).
 *      Deliberately not a full CommonMark implementation — just enough
 *      to render what an LLM actually produces, kept dependency-free.
 *   2. Chat state + rendering (messages array, DOM building).
 *   3. Streaming via fetch + ReadableStream (SSE parsing done by hand,
 *      since EventSource doesn't support POST bodies).
 *   4. "Thinking" phrase rotator for the pre-first-token wait, so the
 *      pause never reads as a stall.
 *   5. UI wiring: composer auto-grow, send/stop, theme toggle, chips,
 *      message actions (copy/regenerate/thumbs), token pill, status dot.
 */

(function () {
    'use strict';

    const CFG = window.JENNIE_CFG;

    // ── DOM refs ──
    const chatScroll = document.getElementById('chatScroll');
    const chatInner = document.getElementById('chatInner');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const messagesEl = document.getElementById('messages');
    const composerInput = document.getElementById('composerInput');
    const sendBtn = document.getElementById('sendBtn');
    const sendIcon = document.getElementById('sendIcon');
    const suggestionChips = document.getElementById('suggestionChips');
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeIcon');
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const tokenBarFill = document.getElementById('tokenBarFill');
    const tokenLabel = document.getElementById('tokenLabel');

    let sessionId = null;
    let isStreaming = false;
    let currentAbortController = null;
    let tokensRemaining = CFG.tokensRemaining;
    let tokensLimit = CFG.tokensLimit || 1;

    // ═══════════════════════════════════════════════════════════
    // Session ID — persisted per-tab so a page refresh continues
    // the same conversation server-side history if the backend
    // supports it; a fresh tab gets a fresh id.
    // ═══════════════════════════════════════════════════════════
    function makeSessionId() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let id = '';
        for (let i = 0; i < 32; i++) id += chars[Math.floor(Math.random() * chars.length)];
        return id;
    }
    sessionId = sessionStorage.getItem('jennie_session_id');
    if (!sessionId) {
        sessionId = makeSessionId();
        sessionStorage.setItem('jennie_session_id', sessionId);
    }

    // ═══════════════════════════════════════════════════════════
    // 1. Minimal markdown renderer
    // ═══════════════════════════════════════════════════════════
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderInline(text) {
        let out = escapeHtml(text);
        // Bold+italic, bold, italic
        out = out.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
        out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        out = out.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
        // Inline code
        out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
        // Links [text](url)
        out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
        return out;
    }

    function renderMarkdown(raw) {
        const lines = raw.replace(/\r\n/g, '\n').split('\n');
        let html = '';
        let i = 0;
        let inUl = false, inOl = false;

        function closeLists() {
            if (inUl) { html += '</ul>'; inUl = false; }
            if (inOl) { html += '</ol>'; inOl = false; }
        }

        while (i < lines.length) {
            const line = lines[i];

            // Fenced code block
            const fenceMatch = line.match(/^```(\w*)\s*$/);
            if (fenceMatch) {
                closeLists();
                const lang = fenceMatch[1] || 'text';
                const codeLines = [];
                i++;
                while (i < lines.length && !/^```\s*$/.test(lines[i])) {
                    codeLines.push(lines[i]);
                    i++;
                }
                i++; // skip closing fence
                const codeContent = codeLines.join('\n');
                const codeId = 'code_' + Math.random().toString(36).slice(2, 9);
                html += `<div class="code-block">
                    <div class="code-block-header">
                        <span class="code-block-lang">${escapeHtml(lang)}</span>
                        <button class="code-copy-btn" data-code-target="${codeId}"><i class="fa-regular fa-copy"></i> Copy</button>
                    </div>
                    <pre id="${codeId}">${escapeHtml(codeContent)}</pre>
                </div>`;
                continue;
            }

            // Headings
            const hMatch = line.match(/^(#{1,3})\s+(.*)$/);
            if (hMatch) {
                closeLists();
                const level = hMatch[1].length;
                html += `<h${level}>${renderInline(hMatch[2])}</h${level}>`;
                i++;
                continue;
            }

            // Blockquote
            if (/^>\s?/.test(line)) {
                closeLists();
                const quoteLines = [];
                while (i < lines.length && /^>\s?/.test(lines[i])) {
                    quoteLines.push(lines[i].replace(/^>\s?/, ''));
                    i++;
                }
                html += `<blockquote>${renderInline(quoteLines.join(' '))}</blockquote>`;
                continue;
            }

            // Unordered list
            if (/^[-*]\s+/.test(line)) {
                if (!inUl) { closeLists(); html += '<ul>'; inUl = true; }
                html += `<li>${renderInline(line.replace(/^[-*]\s+/, ''))}</li>`;
                i++;
                continue;
            }

            // Ordered list
            if (/^\d+\.\s+/.test(line)) {
                if (!inOl) { closeLists(); html += '<ol>'; inOl = true; }
                html += `<li>${renderInline(line.replace(/^\d+\.\s+/, ''))}</li>`;
                i++;
                continue;
            }

            closeLists();

            // Blank line = paragraph break
            if (line.trim() === '') {
                i++;
                continue;
            }

            // Regular paragraph — gather until blank line or a block-starting line
            const paraLines = [line];
            i++;
            while (
                i < lines.length &&
                lines[i].trim() !== '' &&
                !/^```/.test(lines[i]) &&
                !/^#{1,3}\s/.test(lines[i]) &&
                !/^[-*]\s+/.test(lines[i]) &&
                !/^\d+\.\s+/.test(lines[i]) &&
                !/^>\s?/.test(lines[i])
            ) {
                paraLines.push(lines[i]);
                i++;
            }
            html += `<p>${renderInline(paraLines.join(' '))}</p>`;
        }
        closeLists();
        return html;
    }

    function wireCodeCopyButtons(scopeEl) {
        scopeEl.querySelectorAll('.code-copy-btn').forEach((btn) => {
            if (btn.dataset.wired) return;
            btn.dataset.wired = '1';
            btn.addEventListener('click', () => {
                const target = document.getElementById(btn.dataset.codeTarget);
                if (!target) return;
                navigator.clipboard.writeText(target.textContent).then(() => {
                    const original = btn.innerHTML;
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
                    btn.classList.add('copied');
                    setTimeout(() => { btn.innerHTML = original; btn.classList.remove('copied'); }, 1800);
                });
            });
        });
    }

    // ═══════════════════════════════════════════════════════════
    // 2. Message rendering
    // ═══════════════════════════════════════════════════════════
    function scrollToBottom(smooth) {
        chatScroll.scrollTo({ top: chatScroll.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    }

    function isNearBottom() {
        return chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight < 120;
    }

    function hideWelcome() {
        if (welcomeScreen && welcomeScreen.style.display !== 'none') {
            welcomeScreen.style.display = 'none';
        }
    }

    function addUserMessage(text) {
        hideWelcome();
        const row = document.createElement('div');
        row.className = 'msg-row user';
        const avatarHtml = CFG.avatarUrl
            ? `<img src="${escapeHtml(CFG.avatarUrl)}" alt="">`
            : '<i class="fa-solid fa-user"></i>';
        row.innerHTML = `
            <div class="msg-avatar">${avatarHtml}</div>
            <div class="msg-col"><div class="msg-bubble">${escapeHtml(text)}</div></div>
        `;
        messagesEl.appendChild(row);
        scrollToBottom(true);
    }

    let thinkingTimer = null;
    const THINKING_PHRASES = [
        'Thinking…', 'Pondering your question…', 'Looking into it…',
        'Gathering thoughts…', 'One moment…', 'Working on it…'
    ];

    function addThinkingRow() {
        const row = document.createElement('div');
        row.className = 'thinking-row';
        row.id = 'thinkingRow';
        row.innerHTML = `
            <div class="msg-avatar" style="background:linear-gradient(135deg, var(--accent), var(--cobalt)); color:#fff;">
                <i class="fa-solid fa-sparkles"></i>
            </div>
            <div class="thinking-bubble">
                <span class="thinking-text" id="thinkingText">${THINKING_PHRASES[0]}</span>
                <span class="typing-dots"><span></span><span></span><span></span></span>
            </div>
        `;
        messagesEl.appendChild(row);
        scrollToBottom(true);

        let idx = 0;
        thinkingTimer = setInterval(() => {
            idx = (idx + 1) % THINKING_PHRASES.length;
            const el = document.getElementById('thinkingText');
            if (el) el.textContent = THINKING_PHRASES[idx];
        }, 2200);
    }

    function removeThinkingRow() {
        if (thinkingTimer) { clearInterval(thinkingTimer); thinkingTimer = null; }
        const row = document.getElementById('thinkingRow');
        if (row) row.remove();
    }

    function addAssistantRow() {
        hideWelcome();
        const row = document.createElement('div');
        row.className = 'msg-row assistant';
        const msgId = 'msg_' + Math.random().toString(36).slice(2, 9);
        row.innerHTML = `
            <div class="msg-avatar"><i class="fa-solid fa-sparkles"></i></div>
            <div class="msg-col">
                <div class="msg-bubble" id="${msgId}"><span class="stream-cursor"></span></div>
                <div class="msg-actions" id="${msgId}_actions">
                    <button class="msg-action-btn" data-action="copy" title="Copy"><i class="fa-regular fa-copy"></i></button>
                    <button class="msg-action-btn" data-action="regenerate" title="Regenerate"><i class="fa-solid fa-rotate-right"></i></button>
                    <button class="msg-action-btn" data-action="up" title="Good response"><i class="fa-regular fa-thumbs-up"></i></button>
                    <button class="msg-action-btn" data-action="down" title="Bad response"><i class="fa-regular fa-thumbs-down"></i></button>
                </div>
            </div>
        `;
        messagesEl.appendChild(row);
        scrollToBottom(true);
        return msgId;
    }

    function wireMessageActions(msgId, getRawText, retryFn) {
        const actionsEl = document.getElementById(msgId + '_actions');
        if (!actionsEl) return;
        actionsEl.querySelectorAll('.msg-action-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                if (action === 'copy') {
                    navigator.clipboard.writeText(getRawText()).then(() => {
                        const icon = btn.querySelector('i');
                        const orig = icon.className;
                        icon.className = 'fa-solid fa-check';
                        btn.classList.add('copied');
                        setTimeout(() => { icon.className = orig; btn.classList.remove('copied'); }, 1500);
                    });
                } else if (action === 'regenerate') {
                    if (retryFn) retryFn();
                } else if (action === 'up') {
                    btn.classList.toggle('active-up');
                    actionsEl.querySelector('[data-action="down"]').classList.remove('active-down');
                } else if (action === 'down') {
                    btn.classList.toggle('active-down');
                    actionsEl.querySelector('[data-action="up"]').classList.remove('active-up');
                }
            });
        });
    }

    function addErrorCard(message, retryFn) {
        hideWelcome();
        const row = document.createElement('div');
        row.className = 'msg-row assistant';
        row.innerHTML = `
            <div class="msg-avatar" style="background:var(--danger-soft); color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
            <div class="msg-col">
                <div class="error-card">
                    <i class="fa-solid fa-circle-exclamation"></i>
                    <div class="error-card-text">
                        ${escapeHtml(message)}
                        <div><button class="error-card-retry"><i class="fa-solid fa-rotate-right"></i> Try again</button></div>
                    </div>
                </div>
            </div>
        `;
        messagesEl.appendChild(row);
        row.querySelector('.error-card-retry').addEventListener('click', () => {
            row.remove();
            if (retryFn) retryFn();
        });
        scrollToBottom(true);
    }

    function addLimitCard(message) {
        hideWelcome();
        const row = document.createElement('div');
        row.className = 'msg-row assistant';
        row.innerHTML = `
            <div class="msg-avatar" style="background:var(--accent-soft); color:var(--accent);"><i class="fa-solid fa-hourglass-half"></i></div>
            <div class="msg-col">
                <div class="limit-card">
                    <i class="fa-solid fa-bolt"></i>
                    <div class="limit-card-text"><strong>Out of tokens for now</strong>${escapeHtml(message)}</div>
                </div>
            </div>
        `;
        messagesEl.appendChild(row);
        scrollToBottom(true);
    }

    // ═══════════════════════════════════════════════════════════
    // 3. Sending + streaming
    // ═══════════════════════════════════════════════════════════
    function setSendingState(streaming) {
        isStreaming = streaming;
        if (streaming) {
            sendIcon.className = 'fa-solid fa-stop';
            sendBtn.classList.add('stop-mode');
            sendBtn.disabled = false;
        } else {
            sendIcon.className = 'fa-solid fa-arrow-up';
            sendBtn.classList.remove('stop-mode');
            sendBtn.disabled = composerInput.value.trim() === '';
        }
    }

    async function sendMessage(text) {
        if (isStreaming) return;
        text = text.trim();
        if (!text) return;

        addUserMessage(text);
        composerInput.value = '';
        composerInput.style.height = 'auto';
        setSendingState(true);
        addThinkingRow();

        currentAbortController = new AbortController();

        let msgId = null;
        let rawText = '';
        let firstTokenReceived = false;

        try {
            const response = await fetch(CFG.chatEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    session_id: sessionId,
                    csrf_token: CFG.csrfToken
                }),
                signal: currentAbortController.signal
            });

            if (!response.ok) {
                let errPayload = null;
                try { errPayload = await response.json(); } catch (e) { /* not JSON */ }
                removeThinkingRow();
                setSendingState(false);

                if (response.status === 429 && errPayload && errPayload.error === 'token_limit_reached') {
                    addLimitCard(' ' + (errPayload.message || 'Please wait for your allowance to reset.'));
                    refreshBalance();
                    return;
                }
                const msg = (errPayload && (errPayload.message || errPayload.error)) || `Something went wrong (HTTP ${response.status}).`;
                addErrorCard(msg, () => sendMessage(text));
                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });

                const parts = buffer.split('\n\n');
                buffer = parts.pop(); // last part may be incomplete

                for (const part of parts) {
                    const line = part.trim();
                    if (!line.startsWith('data:')) continue;
                    let payload;
                    try {
                        payload = JSON.parse(line.slice(5).trim());
                    } catch (e) {
                        continue;
                    }

                    if (payload.delta) {
                        if (!firstTokenReceived) {
                            firstTokenReceived = true;
                            removeThinkingRow();
                            msgId = addAssistantRow();
                        }
                        rawText += payload.delta;
                        const bubble = document.getElementById(msgId);
                        if (bubble) {
                            bubble.innerHTML = renderMarkdown(rawText) + '<span class="stream-cursor"></span>';
                            wireCodeCopyButtons(bubble);
                        }
                        if (isNearBottom()) scrollToBottom(false);
                    } else if (payload.error) {
                        removeThinkingRow();
                        setSendingState(false);
                        if (msgId) {
                            const bubble = document.getElementById(msgId);
                            if (bubble) bubble.innerHTML = renderMarkdown(rawText || '');
                        }
                        addErrorCard(payload.error, () => sendMessage(text));
                        return;
                    } else if (payload.done) {
                        // final event — nothing extra needed, cursor removal happens below
                    }
                }
            }

            removeThinkingRow();
            if (msgId) {
                const bubble = document.getElementById(msgId);
                if (bubble) {
                    bubble.innerHTML = renderMarkdown(rawText);
                    wireCodeCopyButtons(bubble);
                }
                wireMessageActions(msgId, () => rawText, () => sendMessage(text));
                document.getElementById(msgId + '_actions').classList.add('always-show-once');
            } else {
                // Stream ended with no content and no error — treat as a soft failure.
                addErrorCard('JennieAI didn\u2019t return a response. Please try again.', () => sendMessage(text));
            }

            setSendingState(false);
            refreshBalance();
        } catch (err) {
            removeThinkingRow();
            setSendingState(false);
            if (err.name === 'AbortError') {
                if (msgId) {
                    const bubble = document.getElementById(msgId);
                    if (bubble) bubble.innerHTML = renderMarkdown(rawText || '_Stopped._');
                }
                return;
            }
            addErrorCard('Could not reach JennieAI. Check your connection and try again.', () => sendMessage(text));
        }
    }

    function stopStreaming() {
        if (currentAbortController) {
            currentAbortController.abort();
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 4. Token pill + status dot
    // ═══════════════════════════════════════════════════════════
    function renderTokenPill() {
        const pct = tokensLimit > 0 ? Math.max(0, Math.min(100, (tokensRemaining / tokensLimit) * 100)) : 0;
        tokenBarFill.style.width = pct + '%';
        tokenBarFill.classList.toggle('low', pct < 15);
        tokenLabel.textContent = `${formatTokenCount(tokensRemaining)} left`;
    }

    function formatTokenCount(n) {
        if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'k';
        return String(n);
    }

    async function refreshBalance() {
        try {
            const res = await fetch(CFG.balanceEndpoint, { headers: { 'Accept': 'application/json' } });
            if (!res.ok) return;
            const data = await res.json();
            if (typeof data.tokens_remaining === 'number') tokensRemaining = data.tokens_remaining;
            if (typeof data.tokens_limit === 'number') tokensLimit = data.tokens_limit;
            renderTokenPill();
        } catch (e) { /* silent — pill just keeps its last known value */ }
    }

    async function refreshStatus() {
        try {
            const res = await fetch(CFG.statusEndpoint, { headers: { 'Accept': 'application/json' } });
            const data = await res.json();
            const online = !!data.online;
            statusDot.className = 'status-dot ' + (online ? 'online' : 'offline');
            statusText.className = 'status-text ' + (online ? 'online' : 'offline');
            statusText.textContent = online ? 'Online' : 'Offline';
        } catch (e) {
            statusDot.className = 'status-dot offline';
            statusText.className = 'status-text offline';
            statusText.textContent = 'Offline';
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 5. Theme toggle (persisted)
    // ═══════════════════════════════════════════════════════════
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        themeIcon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        localStorage.setItem('jennie_theme', theme);
    }
    (function initTheme() {
        const saved = localStorage.getItem('jennie_theme');
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(saved || (prefersDark ? 'dark' : 'light'));
    })();
    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // ═══════════════════════════════════════════════════════════
    // 6. Composer wiring
    // ═══════════════════════════════════════════════════════════
    composerInput.addEventListener('input', () => {
        composerInput.style.height = 'auto';
        composerInput.style.height = Math.min(composerInput.scrollHeight, 200) + 'px';
        sendBtn.disabled = composerInput.value.trim() === '' && !isStreaming;
    });

    composerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isStreaming && composerInput.value.trim()) {
                sendMessage(composerInput.value);
            }
        }
    });

    sendBtn.addEventListener('click', () => {
        if (isStreaming) {
            stopStreaming();
        } else if (composerInput.value.trim()) {
            sendMessage(composerInput.value);
        }
    });

    if (suggestionChips) {
        suggestionChips.querySelectorAll('.chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                sendMessage(chip.dataset.prompt);
            });
        });
    }

    // Future-feature placeholders — wired to a gentle no-op notice rather
    // than silently doing nothing, so the affordance doesn't feel broken.
    document.getElementById('attachBtn').addEventListener('click', () => {
        composerInput.placeholder = 'Image uploads are coming soon…';
        setTimeout(() => { composerInput.placeholder = 'Message JennieAI…'; }, 2200);
    });
    document.getElementById('voiceBtn').addEventListener('click', () => {
        composerInput.placeholder = 'Voice input is coming soon…';
        setTimeout(() => { composerInput.placeholder = 'Message JennieAI…'; }, 2200);
    });

    // ═══════════════════════════════════════════════════════════
    // Init
    // ═══════════════════════════════════════════════════════════
    renderTokenPill();
    refreshStatus();
    setInterval(refreshStatus, 30000);
})();
