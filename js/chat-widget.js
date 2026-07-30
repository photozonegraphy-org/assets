/*!
 * PhotoZone Graphy — AI Assistant Widget
 * Self-contained vanilla JS. No dependencies, no build step.
 *
 * BACKEND CONTRACT — UNCHANGED, DO NOT MODIFY:
 *   POST {apiUrl}  body: { message: string }
 *   response JSON: { answer: string }
 * This file only changes presentation/UX. Every existing public
 * method on window.ChatWidget is preserved.
 *
 * Embed with:
 *   <link rel="stylesheet" href="chat-widget.css">
 *   <script src="chat-widget.js" defer></script>
 *
 * Configure BEFORE the script tag (optional):
 *   <script>
 *     window.CAW_CONFIG = {
 *       apiUrl: "https://photozone-ai.photozonegraphy.workers.dev",
 *       title: "PhotoZone Graphy AI",
 *       subtitle: "Powered by PhotoZone Graphy AI",
 *       welcomeMessage: "Hi! How can I help you today?",
 *       theme: "auto",        // "light" | "dark" | "auto"
 *       logoUrl: "https://img.photozonegraphy.com/assets/light_logo.png",
 *       storageKey: "caw_chat_history",
 *       initialBadgeCount: 0,
 *       suggestedPrompts: [ "Tell me about PhotoZone Graphy", ... ]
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
    title: userConfig.title || "PhotoZone Graphy AI",
    subtitle: userConfig.subtitle || "Powered by PhotoZone Graphy AI",
    welcomeMessage:
      userConfig.welcomeMessage ||
      "Hi there! Ask me anything about PhotoZone Graphy and I'll do my best to help.",
    theme: userConfig.theme || "auto", // 'light' | 'dark' | 'auto'
    logoUrl:
      userConfig.logoUrl ||
      "https://img.photozonegraphy.com/assets/light_logo.png",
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
    notificationSound:
      typeof userConfig.notificationSound === "boolean"
        ? userConfig.notificationSound
        : false,
    suggestedPrompts:
      Array.isArray(userConfig.suggestedPrompts) &&
      userConfig.suggestedPrompts.length
        ? userConfig.suggestedPrompts
        : [
            "Tell me about PhotoZone Graphy",
            "How do certificates work?",
            "Photography contest rules",
            "Who are the jurors?",
            "Latest contests",
            "Gallery",
          ],
  };

  /* ========================================================
     2. ICONS (inline SVG strings)
     ======================================================== */
  var ICONS = {
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    minimize:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    settings:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    send:
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.6l17.45-8.35a1 1 0 0 0 0-1.8L3.4 2.1a1 1 0 0 0-1.39 1.14l1.9 7.06 10.94 1.2-10.94 1.2-1.9 7.06A1 1 0 0 0 3.4 20.6z"/></svg>',
    copy:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    alert:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    wifiOff:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
    arrowDown:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
    paperclip:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    mic:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    sparkle:
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.6 5.8L19.4 9.6l-5.8 1.6L12 17l-1.6-5.8L4.6 9.6l5.8-1.6L12 2z"/></svg>',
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
    online: typeof navigator !== "undefined" ? navigator.onLine !== false : true,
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
      state.open = !!saved.open;
    }
  }

  function saveUiState() {
    storage.set(CONFIG.stateStorageKey, {
      badgeCount: state.badgeCount,
      minimized: state.minimized,
      open: state.open,
    });
  }

  /* ========================================================
     5. THEME (explicit + auto system + adaptive-to-page)
     ======================================================== */
  function resolveTheme() {
    var saved = storage.get(CONFIG.themeStorageKey);
    if (saved === "light" || saved === "dark") return saved;
    if (CONFIG.theme === "light" || CONFIG.theme === "dark")
      return CONFIG.theme;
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

  /* --- Adaptive-to-background luminance sampling -----------------------
     We cannot read arbitrary cross-origin pixels behind the widget, but we
     CAN read the computed background-color/background-image of the actual
     DOM element stack sitting under the launcher's anchor point (same-origin
     host page). We walk up from that point, find the first element with a
     resolvable solid background color, estimate its luminance, and use that
     to nudge glass opacity + text contrast — without ever touching the
     user's declared light/dark theme choice (that always wins). This is a
     best-effort progressive enhancement, not a full page-behind sampler. */
  function parseRgb(str) {
    if (!str) return null;
    var m = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
    if (!m) return null;
    var a = m[4] === undefined ? 1 : parseFloat(m[4]);
    if (a === 0) return null; // fully transparent, keep walking up
    return { r: +m[1], g: +m[2], b: +m[3], a: a };
  }

  function relLuminance(rgb) {
    // Perceptual luminance approximation (sRGB, no gamma correction needed
    // at this precision level for a UI heuristic).
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  }

  function sampleHostLuminance() {
    try {
      var anchorX = window.innerWidth - 40;
      var anchorY = window.innerHeight - 90;
      var stack = document.elementsFromPoint
        ? document.elementsFromPoint(anchorX, anchorY)
        : [];
      for (var i = 0; i < stack.length; i++) {
        var elNode = stack[i];
        if (elNode.closest && elNode.closest("#caw-root")) continue;
        var cs = window.getComputedStyle(elNode);
        var rgb = parseRgb(cs.backgroundColor);
        if (rgb) return relLuminance(rgb);
      }
      // Fall back to <body>/<html>
      var bodyRgb =
        parseRgb(window.getComputedStyle(document.body).backgroundColor) ||
        parseRgb(window.getComputedStyle(document.documentElement).backgroundColor);
      if (bodyRgb) return relLuminance(bodyRgb);
    } catch (e) {
      /* cross-origin iframe context or unsupported API — skip adaptation */
    }
    return null;
  }

  function applyAdaptiveGlass() {
    var lum = sampleHostLuminance();
    if (lum === null) return;
    // Map luminance to a glass-intensity token the CSS reads. We only ever
    // adjust *glass opacity/tint strength*, never swap light/dark palettes —
    // that keeps text contrast guaranteed by the chosen theme's own tokens.
    var intensity = lum > 0.6 ? "on-light" : lum < 0.25 ? "on-dark" : "on-mid";
    root.setAttribute("data-caw-surface", intensity);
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

  function renderMarkdown(raw) {
    var text = String(raw == null ? "" : raw);

    var codeBlocks = [];
    text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, function (m, lang, code) {
      var idx = codeBlocks.length;
      codeBlocks.push({ lang: lang || "text", code: code.replace(/\n$/, "") });
      return "\u0000CODEBLOCK" + idx + "\u0000";
    });

    text = escapeHtml(text);

    var inlineCodeStore = [];
    text = text.replace(/`([^`\n]+)`/g, function (m, code) {
      var idx = inlineCodeStore.length;
      inlineCodeStore.push(code);
      return "\u0001INLINECODE" + idx + "\u0001";
    });

    text = text.replace(/^###\s?(.*)$/gm, "<h3>$1</h3>");
    text = text.replace(/^##\s?(.*)$/gm, "<h2>$1</h2>");
    text = text.replace(/^#\s?(.*)$/gm, "<h1>$1</h1>");

    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

    text = text.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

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

    text = text.replace(/\u0001INLINECODE(\d+)\u0001/g, function (m, idx) {
      return (
        '<code class="caw-inline-code">' +
        inlineCodeStore[parseInt(idx, 10)] +
        "</code>"
      );
    });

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
     7. FAKE THINKING EXPERIENCE (frontend-only, contextual)
     ======================================================== */
  var THINKING_GENERIC = [
    "Understanding your question…",
    "Searching PhotoZone Graphy knowledge…",
    "Checking platform documentation…",
    "Preparing the best answer…",
    "Almost done…",
    "Finalizing response…",
  ];

  var THINKING_TOPICAL = [
    { test: /photo|image|shot|camera|lens/i, msg: "Analyzing photography-related information…" },
    { test: /certificat/i, msg: "Searching certificate records…" },
    { test: /contest|competition|submission|entry/i, msg: "Looking through contest details…" },
    { test: /jur(y|or)/i, msg: "Searching jury information…" },
    { test: /gallery|showcase/i, msg: "Looking through showcased photographs…" },
    { test: /support|contact|help/i, msg: "Checking support resources…" },
  ];

  function buildThinkingSequence(userText) {
    var sequence = ["Understanding your question…"];
    var topical = THINKING_TOPICAL.find(function (t) {
      return t.test.test(userText);
    });
    if (topical) sequence.push(topical.msg);
    // Fill with a couple of generic, shuffled, non-repeating lines.
    var pool = THINKING_GENERIC.slice(1, -1).filter(function (m) {
      return sequence.indexOf(m) === -1;
    });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    sequence = sequence.concat(pool.slice(0, 2));
    sequence.push("Finalizing response…");
    return sequence;
  }

  /* ========================================================
     8. DOM BUILD
     ======================================================== */
  var root = document.createElement("div");
  root.id = "caw-root";
  root.innerHTML =
    '<button type="button" class="caw-launcher" aria-haspopup="dialog" aria-expanded="false" aria-label="Open PhotoZone Graphy AI assistant">' +
    '<span class="caw-launcher-ring" aria-hidden="true"></span>' +
    '<span class="caw-launcher-glow" aria-hidden="true"></span>' +
    '<span class="caw-launcher-face">' +
    '<span class="caw-launcher-logo-wrap">' +
    '<img class="caw-launcher-logo" alt="" src="' + escapeHtml(CONFIG.logoUrl) + '">' +
    "</span>" +
    '<span class="caw-launcher-ai-tag">AI</span>' +
    "</span>" +
    '<span class="caw-launcher-close-face">' + ICONS.close + "</span>" +
    '<span class="caw-badge caw-badge-hidden" aria-hidden="true"></span>' +
    "</button>" +
    '<section class="caw-panel" role="dialog" aria-modal="false" aria-label="' +
    escapeHtml(CONFIG.title) +
    ' chat" aria-hidden="true">' +
    '<div class="caw-panel-bg" aria-hidden="true">' +
    '<canvas class="caw-particles"></canvas>' +
    "</div>" +
    '<header class="caw-header">' +
    '<div class="caw-header-avatar">' +
    '<img class="caw-header-logo" alt="" src="' + escapeHtml(CONFIG.logoUrl) + '">' +
    '<span class="caw-status-dot" aria-hidden="true"></span>' +
    "</div>" +
    '<div class="caw-header-text">' +
    '<div class="caw-header-title-row">' +
    '<span class="caw-header-title"></span>' +
    '<span class="caw-ai-badge"><span class="caw-ai-badge-spark">' + ICONS.sparkle + '</span>AI</span>' +
    "</div>" +
    '<div class="caw-header-subtitle"></div>' +
    "</div>" +
    '<div class="caw-header-actions">' +
    '<button type="button" class="caw-icon-btn caw-btn-theme" aria-label="Switch theme" title="Switch theme"></button>' +
    '<button type="button" class="caw-icon-btn caw-btn-settings" aria-label="Settings" title="Settings">' +
    ICONS.settings +
    "</button>" +
    '<button type="button" class="caw-icon-btn caw-btn-minimize" aria-label="Minimize" title="Minimize">' +
    ICONS.minimize +
    "</button>" +
    '<button type="button" class="caw-icon-btn caw-btn-close" aria-label="Close chat" title="Close">' +
    ICONS.close +
    "</button>" +
    "</div>" +
    "</header>" +
    '<div class="caw-offline-banner" aria-hidden="true">' + ICONS.wifiOff + "<span>You're offline — messages will fail to send</span></div>" +
    '<div class="caw-body" role="log" aria-live="polite"></div>' +
    '<button type="button" class="caw-scroll-latest" aria-label="Scroll to latest messages">' +
    ICONS.arrowDown +
    "<span>New messages</span>" +
    "</button>" +
    '<footer class="caw-footer">' +
    '<div class="caw-error-area"></div>' +
    '<div class="caw-input-row">' +
    '<button type="button" class="caw-input-affix caw-attach-btn" aria-label="Attach a file (coming soon)" title="Attach a file (coming soon)" disabled>' +
    ICONS.paperclip +
    "</button>" +
    '<textarea class="caw-textarea" rows="1" maxlength="4000" placeholder="Type your message…" aria-label="Message"></textarea>' +
    '<button type="button" class="caw-input-affix caw-mic-btn" aria-label="Voice input (coming soon)" title="Voice input (coming soon)" disabled>' +
    ICONS.mic +
    "</button>" +
    '<button type="button" class="caw-send-btn" aria-label="Send message" disabled>' +
    '<span class="caw-send-ripple" aria-hidden="true"></span>' +
    ICONS.send +
    "</button>" +
    "</div>" +
    '<div class="caw-footer-meta">' +
    '<span class="caw-footer-hint"><kbd>Enter</kbd> to send &nbsp;·&nbsp; <kbd>Shift</kbd>+<kbd>Enter</kbd> for new line</span>' +
    '<span class="caw-char-counter">0/4000</span>' +
    "</div>" +
    "</footer>" +
    "</section>";

  document.body.appendChild(root);

  var el = {
    launcher: root.querySelector(".caw-launcher"),
    badge: root.querySelector(".caw-badge"),
    panel: root.querySelector(".caw-panel"),
    headerTitle: root.querySelector(".caw-header-title"),
    headerSubtitle: root.querySelector(".caw-header-subtitle"),
    btnTheme: root.querySelector(".caw-btn-theme"),
    btnSettings: root.querySelector(".caw-btn-settings"),
    btnMinimize: root.querySelector(".caw-btn-minimize"),
    btnClose: root.querySelector(".caw-btn-close"),
    body: root.querySelector(".caw-body"),
    offlineBanner: root.querySelector(".caw-offline-banner"),
    scrollLatestBtn: root.querySelector(".caw-scroll-latest"),
    errorArea: root.querySelector(".caw-error-area"),
    textarea: root.querySelector(".caw-textarea"),
    charCounter: root.querySelector(".caw-char-counter"),
    sendBtn: root.querySelector(".caw-send-btn"),
    attachBtn: root.querySelector(".caw-attach-btn"),
    micBtn: root.querySelector(".caw-mic-btn"),
    particles: root.querySelector(".caw-particles"),
  };

  el.headerTitle.textContent = CONFIG.title;
  el.headerSubtitle.textContent = CONFIG.subtitle;

  /* ========================================================
     9. RENDERING MESSAGES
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

  function updateScrollLatestVisibility() {
    var shouldShow = !isNearBottom() && state.messages.length > 0;
    el.scrollLatestBtn.classList.toggle("caw-visible", shouldShow);
  }

  function scrollToBottom(force) {
    if (force || isNearBottom()) {
      el.body.scrollTop = el.body.scrollHeight;
    }
    updateScrollLatestVisibility();
  }

  el.body.addEventListener("scroll", updateScrollLatestVisibility, { passive: true });
  el.scrollLatestBtn.addEventListener("click", function () {
    scrollToBottom(true);
  });

  function sendSuggestedPrompt(text) {
    if (state.isSending) return;
    el.textarea.value = text;
    sendMessage();
  }

  function renderWelcome() {
    if (state.messages.length > 0) return;
    var wrap = document.createElement("div");
    wrap.className = "caw-welcome";

    var logo = document.createElement("div");
    logo.className = "caw-welcome-logo";
    logo.innerHTML = '<img src="' + escapeHtml(CONFIG.logoUrl) + '" alt="">';
    wrap.appendChild(logo);

    var title = document.createElement("strong");
    title.textContent = CONFIG.title;
    wrap.appendChild(title);

    var intro = document.createElement("p");
    intro.className = "caw-welcome-intro";
    intro.textContent = CONFIG.welcomeMessage;
    wrap.appendChild(intro);

    if (CONFIG.suggestedPrompts.length) {
      var promptsWrap = document.createElement("div");
      promptsWrap.className = "caw-suggested-prompts";
      CONFIG.suggestedPrompts.forEach(function (prompt, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "caw-prompt-chip";
        btn.style.setProperty("--caw-chip-delay", i * 45 + "ms");
        btn.textContent = prompt;
        btn.addEventListener("click", function () {
          sendSuggestedPrompt(prompt);
        });
        promptsWrap.appendChild(btn);
      });
      wrap.appendChild(promptsWrap);
    }

    el.body.appendChild(wrap);
  }

  function buildMessageNode(msg) {
    var row = document.createElement("div");
    row.className = "caw-msg " + (msg.role === "user" ? "caw-msg-user" : "caw-msg-ai");
    row.dataset.id = msg.id;

    var bubble = document.createElement("div");
    bubble.className = "caw-bubble";

    if (msg.role === "user") {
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
    else updateScrollLatestVisibility();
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

  /* --- Thinking card (frontend-only illusion, no real streaming) ------ */
  var thinkingTimer = null;

  function showThinkingCard(userText) {
    hideThinkingCard();
    var sequence = buildThinkingSequence(userText);
    var row = document.createElement("div");
    row.className = "caw-msg caw-msg-ai";
    row.id = "caw-thinking-row";
    row.innerHTML =
      '<div class="caw-bubble caw-bubble-thinking">' +
      '<span class="caw-thinking-icon">' + ICONS.sparkle + "</span>" +
      '<span class="caw-thinking-text"></span>' +
      '<span class="caw-thinking-dots"><span></span><span></span><span></span></span>' +
      "</div>";
    el.body.appendChild(row);
    scrollToBottom(true);

    var textEl = row.querySelector(".caw-thinking-text");
    var step = 0;
    function showStep() {
      if (!textEl) return;
      textEl.classList.remove("caw-in");
      // Force reflow so the fade-out/in transition restarts every step.
      void textEl.offsetWidth;
      textEl.textContent = sequence[step % sequence.length];
      textEl.classList.add("caw-in");
      step++;
    }
    showStep();
    thinkingTimer = setInterval(showStep, 1400);
  }

  function hideThinkingCard() {
    if (thinkingTimer) {
      clearInterval(thinkingTimer);
      thinkingTimer = null;
    }
    var row = document.getElementById("caw-thinking-row");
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
     10. AMBIENT PARTICLES (subtle, canvas, capped work per frame)
     ======================================================== */
  var particleCtx = null;
  var particles = [];
  var particleRAF = null;
  var particlePointer = { x: -9999, y: -9999 };
  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setupParticles() {
    if (prefersReducedMotion) return;
    var canvas = el.particles;
    particleCtx = canvas.getContext("2d", { alpha: true });
    resizeParticleCanvas();
    var count = window.innerWidth < 480 ? 10 : 16;
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push(spawnParticle(canvas));
    }
    canvas.parentElement.addEventListener("mousemove", function (e) {
      var rect = canvas.getBoundingClientRect();
      particlePointer.x = e.clientX - rect.left;
      particlePointer.y = e.clientY - rect.top;
    });
    canvas.parentElement.addEventListener("mouseleave", function () {
      particlePointer.x = -9999;
      particlePointer.y = -9999;
    });
  }

  function spawnParticle(canvas) {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -0.05 - Math.random() * 0.12,
      alpha: 0.08 + Math.random() * 0.18,
    };
  }

  function resizeParticleCanvas() {
    var canvas = el.particles;
    var rect = canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    if (particleCtx) particleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function tickParticles() {
    if (!particleCtx || !state.open || state.minimized) {
      particleRAF = requestAnimationFrame(tickParticles);
      return;
    }
    var canvas = el.particles;
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    particleCtx.clearRect(0, 0, w, h);
    particleCtx.fillStyle = state.theme === "dark" ? "255,255,255" : "80,70,180";

    particles.forEach(function (p) {
      // Gentle mouse-repel for a living, ambient feel — never distracting.
      var dx = p.x - particlePointer.x;
      var dy = p.y - particlePointer.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 60) {
        p.x += (dx / (dist || 1)) * 0.6;
        p.y += (dy / (dist || 1)) * 0.6;
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      particleCtx.beginPath();
      particleCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      particleCtx.fillStyle = "rgba(" + particleCtx.fillStyle.replace(/^#?/, "") + ")";
      particleCtx.globalAlpha = p.alpha;
      particleCtx.fill();
    });
    particleCtx.globalAlpha = 1;

    particleRAF = requestAnimationFrame(tickParticles);
  }

  /* ========================================================
     11. CLIPBOARD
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

  el.body.addEventListener("click", function (e) {
    var btn = e.target.closest(".caw-code-copy-btn");
    if (!btn) return;
    var block = btn.closest(".caw-code-block");
    var codeEl = block && block.querySelector("pre code");
    if (!codeEl) return;
    copyTextToClipboard(codeEl.textContent, btn);
  });

  /* ========================================================
     12. NOTIFICATION SOUND (tiny inline WebAudio blip, optional)
     ======================================================== */
  function playNotificationSound() {
    if (!CONFIG.notificationSound) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1160, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
      osc.onended = function () {
        ctx.close();
      };
    } catch (e) {
      /* WebAudio unavailable — silently skip */
    }
  }

  /* ========================================================
     13. PANEL OPEN / CLOSE / MINIMIZE
     ======================================================== */
  function setBadge(count) {
    state.badgeCount = count;
    saveUiState();
    if (count > 0) {
      el.badge.textContent = count > 99 ? "99+" : String(count);
      el.badge.classList.remove("caw-badge-hidden");
      el.launcher.classList.remove("caw-launcher-bounce");
      void el.launcher.offsetWidth;
      el.launcher.classList.add("caw-launcher-bounce");
    } else {
      el.badge.classList.add("caw-badge-hidden");
    }
  }

  function openPanel() {
    state.open = true;
    saveUiState();
    root.classList.add("caw-open");
    el.launcher.setAttribute("aria-expanded", "true");
    el.panel.setAttribute("aria-hidden", "false");
    setBadge(0);
    applyAdaptiveGlass();
    setTimeout(function () {
      if (!state.minimized) el.textarea.focus();
    }, 320);
    scrollToBottom(true);
  }

  function closePanel() {
    state.open = false;
    saveUiState();
    root.classList.remove("caw-open");
    el.launcher.setAttribute("aria-expanded", "false");
    el.panel.setAttribute("aria-hidden", "true");
    el.launcher.focus();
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
    el.btnMinimize.setAttribute("aria-label", min ? "Expand" : "Minimize");
    el.btnMinimize.title = min ? "Expand" : "Minimize";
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
     14. SENDING MESSAGES / API  (contract unchanged)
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
    el.sendBtn.disabled = !hasText || state.isSending || !state.online;
  }

  function updateCharCounter() {
    var len = el.textarea.value.length;
    el.charCounter.textContent = len + "/4000";
    el.charCounter.classList.toggle("caw-char-counter-warn", len > 3600);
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
    if (!text || state.isSending || !state.online) return;

    clearError();
    pushMessage("user", text);
    el.textarea.value = "";
    autosizeTextarea();
    updateCharCounter();
    updateSendButtonState();

    requestAiReply(text);
  }

  function requestAiReply(userText) {
    setSending(true);
    showThinkingCard(userText);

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
        hideThinkingCard();
        setSending(false);
        var answer =
          data && typeof data.answer === "string" && data.answer.length
            ? data.answer
            : "Sorry, I didn't get a valid response. Please try again.";
        pushMessage("ai", answer);
        if (!state.open) {
          setBadge(state.badgeCount + 1);
          playNotificationSound();
        }
      })
      .catch(function (err) {
        if (timeoutId) clearTimeout(timeoutId);
        hideThinkingCard();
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
     15. ONLINE / OFFLINE DETECTION
     ======================================================== */
  function setOnlineState(online) {
    state.online = online;
    el.offlineBanner.classList.toggle("caw-visible", !online);
    el.offlineBanner.setAttribute("aria-hidden", online ? "true" : "false");
    updateSendButtonState();
  }

  window.addEventListener("online", function () {
    setOnlineState(true);
  });
  window.addEventListener("offline", function () {
    setOnlineState(false);
  });

  /* ========================================================
     16. EVENT BINDINGS
     ======================================================== */
  el.launcher.addEventListener("click", togglePanel);
  el.btnClose.addEventListener("click", closePanel);
  el.btnMinimize.addEventListener("click", toggleMinimize);
  el.btnTheme.addEventListener("click", toggleTheme);
  el.btnSettings.addEventListener("click", function () {
    // Reserved for future use (per spec). Currently a no-op placeholder
    // so the button is visibly present without implying unfinished work.
  });
  el.sendBtn.addEventListener("click", sendMessage);

  el.launcher.addEventListener("mousemove", function (e) {
    if (prefersReducedMotion) return;
    var rect = el.launcher.getBoundingClientRect();
    var relX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    var relY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    var pull = 5; // px — subtle magnetic hover, never far from origin
    el.launcher.style.setProperty("--caw-magnet-x", (relX * pull).toFixed(2) + "px");
    el.launcher.style.setProperty("--caw-magnet-y", (relY * pull).toFixed(2) + "px");
  });
  el.launcher.addEventListener("mouseleave", function () {
    el.launcher.style.setProperty("--caw-magnet-x", "0px");
    el.launcher.style.setProperty("--caw-magnet-y", "0px");
  });
  el.launcher.addEventListener("pointerdown", function (e) {
    var rect = el.launcher.getBoundingClientRect();
    el.launcher.style.setProperty("--caw-ripple-x", e.clientX - rect.left + "px");
    el.launcher.style.setProperty("--caw-ripple-y", e.clientY - rect.top + "px");
    el.launcher.classList.remove("caw-rippling");
    void el.launcher.offsetWidth;
    el.launcher.classList.add("caw-rippling");
  });

  el.textarea.addEventListener("input", function () {
    autosizeTextarea();
    updateSendButtonState();
    updateCharCounter();
  });

  el.textarea.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.open) {
      closePanel();
    }
  });

  // Outside click closes the panel (per spec), ignoring clicks on the
  // launcher itself (which has its own toggle handler).
  document.addEventListener("click", function (e) {
    if (!state.open) return;
    if (root.contains(e.target)) return;
    closePanel();
  });

  root.addEventListener("click", function (e) {
    e.stopPropagation();
  });

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var mqHandler = function (e) {
      var savedPref = storage.get(CONFIG.themeStorageKey);
      if (savedPref === "light" || savedPref === "dark") return;
      if (CONFIG.theme !== "auto") return;
      applyTheme(e.matches ? "dark" : "light");
    };
    if (mq.addEventListener) mq.addEventListener("change", mqHandler);
    else if (mq.addListener) mq.addListener(mqHandler);
  }

  var resizeRAF = null;
  window.addEventListener(
    "resize",
    function () {
      if (resizeRAF) cancelAnimationFrame(resizeRAF);
      resizeRAF = requestAnimationFrame(function () {
        if (particleCtx) resizeParticleCanvas();
      });
    },
    { passive: true }
  );

  /* ========================================================
     17. INIT
     ======================================================== */
  function init() {
    loadUiState();
    loadHistory();
    applyTheme(resolveTheme());
    renderAllMessages();
    updateSendButtonState();
    updateCharCounter();
    setOnlineState(state.online);
    el.panel.classList.toggle("caw-minimized", state.minimized);

    if (state.open) {
      root.classList.add("caw-open");
      el.launcher.setAttribute("aria-expanded", "true");
      el.panel.setAttribute("aria-hidden", "false");
    }

    setupParticles();
    if (!prefersReducedMotion) {
      particleRAF = requestAnimationFrame(tickParticles);
    }

    if (state.badgeCount > 0) {
      el.badge.textContent = state.badgeCount > 99 ? "99+" : String(state.badgeCount);
      el.badge.classList.remove("caw-badge-hidden");
    }
  }

  init();

  /* ========================================================
     18. PUBLIC API (unchanged surface, kept for host-page integration)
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
