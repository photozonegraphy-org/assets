console.log("CHAT WIDGET FILE LOADED");
/*!
 * Chat Widget — Floating AI Assistant
 * Self-contained vanilla JS. No dependencies, no build step.
 *
 * Embed with:
 *   <link rel="stylesheet" href="chat-widget.css">
 *   <script src="chat-widget.js" defer></script>
 *
 * Configure BEFORE the script tag (optional):
 *   <script>
 *     window.CAW_CONFIG = {
 *       apiUrl: "https://photozone-ai.photozonegraphy.workers.dev",
 *       title: "AI Assistant",
 *       subtitle: "Usually replies instantly",
 *       welcomeMessage: "Hi! How can I help you today?",
 *       theme: "auto",        // "light" | "dark" | "auto"
 *       storageKey: "caw_chat_history",
 *       initialBadgeCount: 0
 *     };
 *   </script>
 * -------------------------------------------------------------
 */
(function () {
  "use strict";

  /* ========================================================
     0. GUARD AGAINST DOUBLE-INIT
     ======================================================== */
  if (window.__CAW_INITIALIZED__) return;
  window.__CAW_INITIALIZED__ = true;

  /* ========================================================
     1. CONFIG
     ======================================================== */
  var userConfig = window.CAW_CONFIG || {};
  var CONFIG = {
    apiUrl: userConfig.apiUrl || "/api/chat",
    title: userConfig.title || "AI Assistant",
    subtitle: userConfig.subtitle || "Online now",
    welcomeMessage:
      userConfig.welcomeMessage ||
      "Hi there! Ask me anything and I'll do my best to help.",
    theme: userConfig.theme || "auto", // 'light' | 'dark' | 'auto'
    storageKey: userConfig.storageKey || "caw_chat_history_v1",
    themeStorageKey: userConfig.themeStorageKey || "caw_theme_pref_v1",
    stateStorageKey: userConfig.stateStorageKey || "caw_ui_state_v1",
    initialBadgeCount:
      typeof userConfig.initialBadgeCount === "number"
        ? userConfig.initialBadgeCount
        : 0,
    maxHistoryMessages:
      typeof userConfig.maxHistoryMessages === "number"
        ? userConfig.maxHistoryMessages
        : 200,
    requestTimeoutMs:
      typeof userConfig.requestTimeoutMs === "number"
        ? userConfig.requestTimeoutMs
        : 30000,
  };

  /* ========================================================
     2. ICONS (inline SVG strings)
     ======================================================== */
  var ICONS = {
    chat:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    minimize:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    send:
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.6l17.45-8.35a1 1 0 0 0 0-1.8L3.4 2.1a1 1 0 0 0-1.39 1.14l1.9 7.06 10.94 1.2-10.94 1.2-1.9 7.06A1 1 0 0 0 3.4 20.6z"/></svg>',
    copy:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    bot:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="3"/><circle cx="8.5" cy="14" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="14" r="1.3" fill="currentColor" stroke="none"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1.3" fill="currentColor" stroke="none"/></svg>',
    alert:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  };

  /* ========================================================
     3. STATE
     ======================================================== */
  var state = {
    open: false,
    minimized: false,
    theme: "light",
    messages: [], // { id, role: 'user'|'ai', text, time }
    isSending: false,
    badgeCount: CONFIG.initialBadgeCount,
  };

  /* ========================================================
     4. STORAGE HELPERS
     ======================================================== */
  var storage = {
    get: function (key) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* localStorage unavailable (private mode / quota) — fail silently */
      }
    },
  };

  function loadHistory() {
    var saved = storage.get(CONFIG.storageKey);
    if (Array.isArray(saved)) {
      state.messages = saved;
    }
  }

  function saveHistory() {
    var toSave = state.messages.slice(-CONFIG.maxHistoryMessages);
    storage.set(CONFIG.storageKey, toSave);
  }

  function loadUiState() {
    var saved = storage.get(CONFIG.stateStorageKey);
    if (saved && typeof saved === "object") {
      state.badgeCount =
        typeof saved.badgeCount === "number"
          ? saved.badgeCount
          : state.badgeCount;
      state.minimized = !!saved.minimized;
    }
  }

  function saveUiState() {
    storage.set(CONFIG.stateStorageKey, {
      badgeCount: state.badgeCount,
      minimized: state.minimized,
    });
  }

  /* ========================================================
     5. THEME
     ======================================================== */
  function resolveTheme() {
    var saved = storage.get(CONFIG.themeStorageKey);
    if (saved === "light" || saved === "dark") return saved;
    if (CONFIG.theme === "light" || CONFIG.theme === "dark")
      return CONFIG.theme;
    // auto: follow system preference
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    state.theme = theme;
    root.setAttribute("data-caw-theme", theme);
    var toggleBtn = root.querySelector(".caw-btn-theme");
    if (toggleBtn) {
      toggleBtn.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
      toggleBtn.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      toggleBtn.title = toggleBtn.getAttribute("aria-label");
    }
  }

  function toggleTheme() {
    var next = state.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    storage.set(CONFIG.themeStorageKey, next);
  }

  /* ========================================================
     6. MARKDOWN RENDERING (lightweight, safe subset)
     ======================================================== */
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Renders a restricted markdown subset to HTML:
  // fenced code blocks, inline code, bold, italic, links, headings, lists.
  // All text content is escaped first — only our own generated tags are HTML.
  function renderMarkdown(raw) {
    var text = String(raw == null ? "" : raw);

    // 1. Extract fenced code blocks first so their content is never
    //    touched by other markdown rules.
    var codeBlocks = [];
    text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, function (m, lang, code) {
      var idx = codeBlocks.length;
      codeBlocks.push({ lang: lang || "text", code: code.replace(/\n$/, "") });
      return "\u0000CODEBLOCK" + idx + "\u0000";
    });

    // 2. Escape everything else.
    text = escapeHtml(text);

    // 3. Inline code (after escaping, backticks survive as literal chars).
    var inlineCodeStore = [];
    text = text.replace(/`([^`\n]+)`/g, function (m, code) {
      var idx = inlineCodeStore.length;
      inlineCodeStore.push(code);
      return "\u0001INLINECODE" + idx + "\u0001";
    });

    // 4. Headings (### ## #) — line-based.
    text = text.replace(/^###\s?(.*)$/gm, "<h3>$1</h3>");
    text = text.replace(/^##\s?(.*)$/gm, "<h2>$1</h2>");
    text = text.replace(/^#\s?(.*)$/gm, "<h1>$1</h1>");

    // 5. Bold, italic.
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

    // 6. Links: [label](url) — only allow http(s)/mailto for safety.
    text = text.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

    // 7. Lists: group consecutive "- " or "1. " lines.
    var lines = text.split("\n");
    var htmlLines = [];
    var listBuffer = [];
    var listType = null;

    function flushList() {
      if (listBuffer.length) {
        var tag = listType === "ol" ? "ol" : "ul";
        htmlLines.push(
          "<" + tag + ">" + listBuffer.join("") + "</" + tag + ">"
        );
        listBuffer = [];
        listType = null;
      }
    }

    lines.forEach(function (line) {
      var ulMatch = line.match(/^\s*[-*]\s+(.*)$/);
      var olMatch = line.match(/^\s*\d+\.\s+(.*)$/);
      if (ulMatch) {
        if (listType && listType !== "ul") flushList();
        listType = "ul";
        listBuffer.push("<li>" + ulMatch[1] + "</li>");
      } else if (olMatch) {
        if (listType && listType !== "ol") flushList();
        listType = "ol";
        listBuffer.push("<li>" + olMatch[1] + "</li>");
      } else {
        flushList();
        htmlLines.push(line);
      }
    });
    flushList();
    text = htmlLines.join("\n");

    // 8. Paragraphs: wrap remaining bare lines / blank-line-separated blocks.
    var blocks = text.split(/\n{2,}/);
    text = blocks
      .map(function (block) {
        var trimmed = block.trim();
        if (!trimmed) return "";
        if (/^<(h1|h2|h3|ul|ol)/.test(trimmed)) return trimmed;
        if (/^\u0000CODEBLOCK\d+\u0000$/.test(trimmed)) return trimmed;
        return "<p>" + trimmed.replace(/\n/g, "<br>") + "</p>";
      })
      .join("");

    // 9. Restore inline code.
    text = text.replace(/\u0001INLINECODE(\d+)\u0001/g, function (m, idx) {
      return (
        '<code class="caw-inline-code">' +
        inlineCodeStore[parseInt(idx, 10)] +
        "</code>"
      );
    });

    // 10. Restore fenced code blocks with header + copy button.
    text = text.replace(/\u0000CODEBLOCK(\d+)\u0000/g, function (m, idx) {
      var block = codeBlocks[parseInt(idx, 10)];
      var escapedCode = escapeHtml(block.code);
      var langLabel = block.lang && block.lang !== "text" ? block.lang : "code";
      return (
        '<div class="caw-code-block">' +
        '<div class="caw-code-block-header">' +
        "<span>" +
        escapeHtml(langLabel) +
        "</span>" +
        '<button type="button" class="caw-code-copy-btn" aria-label="Copy code">' +
        ICONS.copy +
        "<span>Copy</span>" +
        "</button>" +
        "</div>" +
        "<pre><code>" +
        escapedCode +
        "</code></pre>" +
        "</div>"
      );
    });

    return text;
  }

  /* ========================================================
     7. DOM BUILD
     ======================================================== */
  var root = document.createElement("div");
  root.id = "caw-root";
  root.innerHTML =
    '<button type="button" class="caw-launcher" aria-haspopup="dialog" aria-expanded="false" aria-label="Open chat assistant">' +
    '<span class="caw-pulse" aria-hidden="true"></span>' +
    '<span class="caw-icon-chat">' + ICONS.chat + "</span>" +
    '<span class="caw-icon-close">' + ICONS.close + "</span>" +
    '<span class="caw-badge caw-badge-hidden" aria-hidden="true"></span>' +
    "</button>" +
    '<section class="caw-panel" role="dialog" aria-modal="false" aria-label="' +
    escapeHtml(CONFIG.title) +
    ' chat" aria-hidden="true">' +
    '<header class="caw-header">' +
    '<div class="caw-header-avatar">' +
    ICONS.bot +
    '<span class="caw-status-dot" aria-hidden="true"></span>' +
    "</div>" +
    '<div class="caw-header-text">' +
    '<div class="caw-header-title"></div>' +
    '<div class="caw-header-subtitle"></div>' +
    "</div>" +
    '<div class="caw-header-actions">' +
    '<button type="button" class="caw-icon-btn caw-btn-theme" aria-label="Switch theme" title="Switch theme"></button>' +
    '<button type="button" class="caw-icon-btn caw-btn-minimize" aria-label="Minimize" title="Minimize">' +
    ICONS.minimize +
    "</button>" +
    '<button type="button" class="caw-icon-btn caw-btn-close" aria-label="Close chat" title="Close">' +
    ICONS.close +
    "</button>" +
    "</div>" +
    "</header>" +
    '<div class="caw-body" role="log" aria-live="polite"></div>' +
    '<footer class="caw-footer">' +
    '<div class="caw-error-area"></div>' +
    '<div class="caw-input-row">' +
    '<textarea class="caw-textarea" rows="1" placeholder="Type your message…" aria-label="Message"></textarea>' +
    '<button type="button" class="caw-send-btn" aria-label="Send message" disabled>' +
    ICONS.send +
    "</button>" +
    "</div>" +
    '<div class="caw-footer-hint"><kbd>Enter</kbd> to send &nbsp;·&nbsp; <kbd>Shift</kbd>+<kbd>Enter</kbd> for new line</div>' +
    "</footer>" +
    "</section>";

  document.body.appendChild(root);

  // Cache element refs
  var el = {
    launcher: root.querySelector(".caw-launcher"),
    badge: root.querySelector(".caw-badge"),
    panel: root.querySelector(".caw-panel"),
    headerTitle: root.querySelector(".caw-header-title"),
    headerSubtitle: root.querySelector(".caw-header-subtitle"),
    btnTheme: root.querySelector(".caw-btn-theme"),
    btnMinimize: root.querySelector(".caw-btn-minimize"),
    btnClose: root.querySelector(".caw-btn-close"),
    body: root.querySelector(".caw-body"),
    errorArea: root.querySelector(".caw-error-area"),
    textarea: root.querySelector(".caw-textarea"),
    sendBtn: root.querySelector(".caw-send-btn"),
  };

  el.headerTitle.textContent = CONFIG.title;
  el.headerSubtitle.textContent = CONFIG.subtitle;

  /* ========================================================
     8. RENDERING MESSAGES
     ======================================================== */
  function formatTime(ts) {
    var d = new Date(ts);
    var h = d.getHours();
    var m = d.getMinutes();
    var ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    var mStr = m < 10 ? "0" + m : String(m);
    return h + ":" + mStr + " " + ampm;
  }

  function isNearBottom() {
    var threshold = 80;
    return (
      el.body.scrollHeight - el.body.scrollTop - el.body.clientHeight <
      threshold
    );
  }

  function scrollToBottom(force) {
    if (force || isNearBottom()) {
      el.body.scrollTop = el.body.scrollHeight;
    }
  }

  function renderWelcome() {
    if (state.messages.length > 0) return;
    var wrap = document.createElement("div");
    wrap.className = "caw-welcome";
    wrap.innerHTML =
      "<strong>" +
      escapeHtml(CONFIG.title) +
      "</strong>" +
      escapeHtml(CONFIG.welcomeMessage);
    el.body.appendChild(wrap);
  }

  function buildMessageNode(msg) {
    var row = document.createElement("div");
    row.className = "caw-msg " + (msg.role === "user" ? "caw-msg-user" : "caw-msg-ai");
    row.dataset.id = msg.id;

    var bubble = document.createElement("div");
    bubble.className = "caw-bubble";

    if (msg.role === "user") {
      // User text is always escaped, never rendered as markdown/HTML.
      bubble.textContent = msg.text;
    } else {
      bubble.innerHTML = renderMarkdown(msg.text);
    }

    row.appendChild(bubble);

    var meta = document.createElement("div");
    meta.className = "caw-msg-meta";

    var time = document.createElement("span");
    time.className = "caw-msg-time";
    time.textContent = formatTime(msg.time);
    meta.appendChild(time);

    if (msg.role === "ai") {
      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "caw-copy-btn";
      copyBtn.setAttribute("aria-label", "Copy message");
      copyBtn.innerHTML = ICONS.copy;
      copyBtn.addEventListener("click", function () {
        copyTextToClipboard(msg.text, copyBtn);
      });
      meta.appendChild(copyBtn);
    }

    row.appendChild(meta);
    return row;
  }

  function appendMessage(msg, opts) {
    opts = opts || {};
    var wasNearBottom = isNearBottom();
    var welcomeNode = el.body.querySelector(".caw-welcome");
    if (welcomeNode) welcomeNode.remove();
    var node = buildMessageNode(msg);
    el.body.appendChild(node);
    if (opts.forceScroll || wasNearBottom) scrollToBottom(true);
    return node;
  }

  function renderAllMessages() {
    el.body.innerHTML = "";
    renderWelcome();
    state.messages.forEach(function (msg) {
      el.body.appendChild(buildMessageNode(msg));
    });
    scrollToBottom(true);
  }

  function showTypingIndicator() {
    hideTypingIndicator();
    var row = document.createElement("div");
    row.className = "caw-msg caw-msg-ai";
    row.id = "caw-typing-row";
    var bubble = document.createElement("div");
    bubble.className = "caw-bubble caw-bubble-typing";
    bubble.innerHTML =
      '<div class="caw-typing"><span></span><span></span><span></span></div>';
    bubble.style.padding = "0";
    row.appendChild(bubble);
    el.body.appendChild(row);
    scrollToBottom(true);
  }

  function hideTypingIndicator() {
    var row = document.getElementById("caw-typing-row");
    if (row) row.remove();
  }

  function showError(message, onRetry) {
    el.errorArea.innerHTML = "";
    var banner = document.createElement("div");
    banner.className = "caw-error-banner";
    banner.innerHTML =
      ICONS.alert + "<span>" + escapeHtml(message) + "</span>";
    if (onRetry) {
      var retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "caw-retry-link";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", function () {
        clearError();
        onRetry();
      });
      banner.appendChild(retryBtn);
    }
    el.errorArea.appendChild(banner);
  }

  function clearError() {
    el.errorArea.innerHTML = "";
  }

  /* ========================================================
     9. CLIPBOARD
     ======================================================== */
  function copyTextToClipboard(text, triggerBtn) {
    var done = function (ok) {
      if (!triggerBtn) return;
      var original = triggerBtn.innerHTML;
      triggerBtn.innerHTML = ok
        ? ICONS.check + (triggerBtn.querySelector("span") ? "<span>Copied</span>" : "")
        : original;
      setTimeout(function () {
        triggerBtn.innerHTML = original;
      }, 1600);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          done(true);
        })
        .catch(function () {
          fallbackCopy(text, done);
        });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      cb(ok);
    } catch (e) {
      cb(false);
    }
  }

  // Event delegation for code-block copy buttons (created dynamically via innerHTML)
  el.body.addEventListener("click", function (e) {
    var btn = e.target.closest(".caw-code-copy-btn");
    if (!btn) return;
    var block = btn.closest(".caw-code-block");
    var codeEl = block && block.querySelector("pre code");
    if (!codeEl) return;
    copyTextToClipboard(codeEl.textContent, btn);
  });

  /* ========================================================
     10. PANEL OPEN / CLOSE / MINIMIZE
     ======================================================== */
  function setBadge(count) {
    state.badgeCount = count;
    saveUiState();
    if (count > 0) {
      el.badge.textContent = count > 99 ? "99+" : String(count);
      el.badge.classList.remove("caw-badge-hidden");
    } else {
      el.badge.classList.add("caw-badge-hidden");
    }
  }

  function openPanel() {
    state.open = true;
    root.classList.add("caw-open");
    el.launcher.setAttribute("aria-expanded", "true");
    el.panel.setAttribute("aria-hidden", "false");
    setBadge(0);
    if (state.minimized) {
      // keep minimized visual state, but panel is now visible/open
    }
    setTimeout(function () {
      if (!state.minimized) el.textarea.focus();
    }, 260);
    scrollToBottom(true);
  }

  function closePanel() {
    state.open = false;
    root.classList.remove("caw-open");
    el.launcher.setAttribute("aria-expanded", "false");
    el.panel.setAttribute("aria-hidden", "true");
  }

  function togglePanel() {
    if (state.open) {
      closePanel();
    } else {
      openPanel();
    }
  }

  function setMinimized(min) {
    state.minimized = min;
    el.panel.classList.toggle("caw-minimized", min);
    el.btnMinimize.setAttribute("aria-label", min ? "Maximize" : "Minimize");
    el.btnMinimize.title = min ? "Maximize" : "Minimize";
    saveUiState();
    if (!min) {
      setTimeout(function () {
        el.textarea.focus();
        scrollToBottom(true);
      }, 200);
    }
  }

  function toggleMinimize() {
    setMinimized(!state.minimized);
  }

  /* ========================================================
     11. SENDING MESSAGES / API
     ======================================================== */
  function genId() {
    return "m_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function autosizeTextarea() {
    el.textarea.style.height = "auto";
    el.textarea.style.height = Math.min(el.textarea.scrollHeight, 120) + "px";
  }

  function updateSendButtonState() {
    var hasText = el.textarea.value.trim().length > 0;
    el.sendBtn.disabled = !hasText || state.isSending;
  }

  function setSending(sending) {
    state.isSending = sending;
    updateSendButtonState();
    el.textarea.disabled = sending;
  }

  function pushMessage(role, text) {
    var msg = { id: genId(), role: role, text: text, time: Date.now() };
    state.messages.push(msg);
    saveHistory();
    appendMessage(msg, { forceScroll: true });
    return msg;
  }

  function sendMessage() {
    var text = el.textarea.value.trim();
    if (!text || state.isSending) return;

    clearError();
    pushMessage("user", text);
    el.textarea.value = "";
    autosizeTextarea();
    updateSendButtonState();

    requestAiReply(text);
  }

  function requestAiReply(userText) {
    setSending(true);
    showTypingIndicator();

    var controller = window.AbortController ? new AbortController() : null;
    var timeoutId = null;
    if (controller) {
      timeoutId = setTimeout(function () {
        controller.abort();
      }, CONFIG.requestTimeoutMs);
    }

    fetch(CONFIG.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userText }),
      signal: controller ? controller.signal : undefined,
    })
      .then(function (response) {
        if (timeoutId) clearTimeout(timeoutId);
        if (!response.ok) {
          throw new Error("HTTP_" + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        hideTypingIndicator();
        setSending(false);
        var answer =
          data && typeof data.answer === "string" && data.answer.length
            ? data.answer
            : "Sorry, I didn't get a valid response. Please try again.";
        pushMessage("ai", answer);
        if (!state.open) {
          setBadge(state.badgeCount + 1);
        }
      })
      .catch(function (err) {
        if (timeoutId) clearTimeout(timeoutId);
        hideTypingIndicator();
        setSending(false);

        var message = "Something went wrong. Please try again.";
        if (err && err.name === "AbortError") {
          message = "The request timed out. Please try again.";
        } else if (
          !window.navigator ||
          window.navigator.onLine === false
        ) {
          message = "You appear to be offline. Check your connection.";
        } else if (err && /HTTP_(\d+)/.test(err.message)) {
          message = "Server error. Please try again in a moment.";
        }

        showError(message, function () {
          requestAiReply(userText);
        });
      });
  }

  /* ========================================================
     12. EVENT BINDINGS
     ======================================================== */
  el.launcher.addEventListener("click", togglePanel);
  el.btnClose.addEventListener("click", closePanel);
  el.btnMinimize.addEventListener("click", toggleMinimize);
  el.btnTheme.addEventListener("click", toggleTheme);
  el.sendBtn.addEventListener("click", sendMessage);

  el.textarea.addEventListener("input", function () {
    autosizeTextarea();
    updateSendButtonState();
  });

  el.textarea.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // ESC closes the window (only when panel is open and focus is within widget,
  // or globally — per spec "ESC closes the window").
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.open) {
      closePanel();
    }
  });

  // Click outside the panel does NOT close it (standard chat-widget UX),
  // but we still stop propagation of clicks inside root for safety.
  root.addEventListener("click", function (e) {
    e.stopPropagation();
  });

  // Follow system theme changes live when in "auto" mode and user hasn't overridden.
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var mqHandler = function (e) {
      var savedPref = storage.get(CONFIG.themeStorageKey);
      if (savedPref === "light" || savedPref === "dark") return; // explicit user choice wins
      if (CONFIG.theme !== "auto") return;
      applyTheme(e.matches ? "dark" : "light");
    };
    if (mq.addEventListener) mq.addEventListener("change", mqHandler);
    else if (mq.addListener) mq.addListener(mqHandler);
  }

  /* ========================================================
     13. INIT
     ======================================================== */
  function init() {
    loadUiState();
    loadHistory();
    applyTheme(resolveTheme());
    renderAllMessages();
    updateSendButtonState();
    el.panel.classList.toggle("caw-minimized", state.minimized);

    if (state.badgeCount > 0) {
      setBadge(state.badgeCount);
    } else {
      root.classList.remove("caw-no-pulse");
    }
  }

  init();

  /* ========================================================
     14. PUBLIC API (optional, for host page integration)
     ======================================================== */
  window.ChatWidget = {
    open: openPanel,
    close: closePanel,
    toggle: togglePanel,
    setTheme: function (theme) {
      if (theme === "light" || theme === "dark") {
        applyTheme(theme);
        storage.set(CONFIG.themeStorageKey, theme);
      }
    },
    setBadgeCount: setBadge,
    clearHistory: function () {
      state.messages = [];
      saveHistory();
      renderAllMessages();
    },
    sendProgrammaticMessage: function (text) {
      if (!text || typeof text !== "string") return;
      el.textarea.value = text;
      sendMessage();
    },
  };
})();
