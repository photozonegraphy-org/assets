/* ═══════════════════════════════════════════════════════════════════
   PhotoZone Graphy — Privacy Policy
   Design: Editorial-professional. Compact top strip, scrollable
   pill-nav, single-column card stack, no sidebar.
   Fonts: Sora (display) + Nunito Sans (body) + JetBrains Mono (util)
   Theme: Light, professional, warm-neutral surfaces, blue accent.
═══════════════════════════════════════════════════════════════════ */

@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Nunito+Sans:ital,opsz,wght@0,6..12,300;0,6..12,400;0,6..12,500;0,6..12,600;0,6..12,700;1,6..12,400&family=JetBrains+Mono:wght@400;500&display=swap');

/* ── Reset & base ──────────────────────────────────────────────────*/
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
html {
  scroll-behavior: smooth;
  font-size: 16px;
  -webkit-text-size-adjust: 100%;
}
body {
  font-family: 'Nunito Sans', system-ui, sans-serif;
  background: #f0f2f5;
  color: #111827;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  line-height: 1.6;
}
a { text-decoration: none; color: inherit; }
img { display: block; max-width: 100%; }
button { font-family: inherit; cursor: pointer; }
::selection { background: #dbeafe; color: #1d4ed8; }

/* ── Design tokens ─────────────────────────────────────────────────*/
:root {
  /* Core palette */
  --white:      #ffffff;
  --bg:         #f0f2f5;
  --bg2:        #e8eaed;
  --surface:    #ffffff;
  --surface2:   #f8f9fb;
  --surface3:   #f1f3f7;

  /* Ink scale */
  --ink:        #0d1117;
  --ink2:       #1f2937;
  --ink3:       #374151;
  --ink4:       #6b7280;
  --ink5:       #9ca3af;
  --ink6:       #d1d5db;

  /* Header */
  --header-bg:  #0f1923;
  --header-bg2: #162030;

  /* Blue — primary */
  --blue:       #1a56db;
  --blue2:      #1e40af;
  --blue3:      #1d4ed8;
  --blue-lt:    #eff6ff;
  --blue-mid:   #dbeafe;
  --blue-dim:   rgba(26,86,219,.08);
  --blue-glow:  rgba(26,86,219,.20);

  /* Green */
  --green:      #047857;
  --green2:     #065f46;
  --green-lt:   #ecfdf5;
  --green-dim:  rgba(4,120,87,.08);

  /* Amber */
  --amber:      #b45309;
  --amber2:     #92400e;
  --amber-lt:   #fffbeb;
  --amber-dim:  rgba(180,83,9,.08);

  /* Red */
  --red:        #b91c1c;
  --red2:       #991b1b;
  --red-lt:     #fef2f2;
  --red-dim:    rgba(185,28,28,.08);

  /* Violet */
  --violet:     #6d28d9;
  --violet-lt:  #f5f3ff;
  --violet-dim: rgba(109,40,217,.08);

  /* Borders */
  --border:     #e5e7eb;
  --border2:    #f3f4f6;
  --border3:    #d1d5db;

  /* Shadows */
  --sh-xs: 0 1px 3px rgba(0,0,0,.06);
  --sh-sm: 0 2px 8px rgba(0,0,0,.07), 0 1px 3px rgba(0,0,0,.04);
  --sh-md: 0 6px 20px rgba(0,0,0,.09), 0 2px 6px rgba(0,0,0,.05);
  --sh-lg: 0 14px 40px rgba(0,0,0,.11), 0 4px 12px rgba(0,0,0,.06);

  /* Radius scale */
  --r4:  4px;
  --r6:  6px;
  --r8:  8px;
  --r12: 12px;
  --r16: 16px;
  --r20: 20px;
  --r24: 24px;
  --r32: 32px;
  --rpill: 999px;

  /* Type */
  --font-display: 'Sora', system-ui, sans-serif;
  --font-body:    'Nunito Sans', system-ui, sans-serif;
  --font-mono:    'JetBrains Mono', 'Fira Code', monospace;

  /* Easing */
  --ease: cubic-bezier(.4,0,.2,1);
  --ease-out: cubic-bezier(.16,1,.3,1);
  --ease-spring: cubic-bezier(.34,1.56,.64,1);
}

/* ── Global layout wrapper ─────────────────────────────────────────*/
.wrap {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 0 clamp(16px, 4vw, 40px);
}
.wrap--wide {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 clamp(16px, 4vw, 40px);
}

/* ── Read-progress bar ─────────────────────────────────────────────*/
.read-progress {
  position: fixed;
  top: 0; left: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--blue), #60a5fa, var(--green));
  background-size: 200% 100%;
  z-index: 9999;
  width: 0%;
  transition: width .08s linear;
  animation: progress-shimmer 3s linear infinite;
}
@keyframes progress-shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ════════════════════════════════════════════════════════════════════
   PAGE HERO — compact, no wasted space
════════════════════════════════════════════════════════════════════ */
.page-hero {
  background: var(--header-bg);
  position: relative;
  overflow: hidden;
  padding: clamp(36px, 6vw, 64px) 0 clamp(28px, 4vw, 48px);
}

/* Decorative: geometric mesh — unique, not rings */
.page-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 80% 60% at 70% -10%, rgba(26,86,219,.28) 0%, transparent 60%),
    radial-gradient(ellipse 50% 80% at 95% 80%, rgba(4,120,87,.14) 0%, transparent 55%);
  pointer-events: none;
}

/* Dot grid decoration — bottom-left quadrant */
.ph-dots-wrap {
  position: absolute;
  bottom: 20px;
  right: clamp(20px, 6vw, 80px);
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 7px;
  opacity: .12;
  pointer-events: none;
}
.ph-dots-wrap span {
  width: 3px; height: 3px;
  border-radius: 50%;
  background: #fff;
  display: block;
}

/* Remove the unused ring elements */
.ph-ring, .ph-icon-visual, .ph-icon-box { display: none; }

/* Inner layout */
.page-hero-inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Breadcrumb */
.ph-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-body);
  font-size: .72rem;
  font-weight: 500;
  color: rgba(255,255,255,.45);
  opacity: 0;
  animation: fadeUp .45s .05s var(--ease-out) forwards;
}
.ph-breadcrumb a {
  color: rgba(255,255,255,.6);
  transition: color .18s;
}
.ph-breadcrumb a:hover { color: #fff; }
.ph-breadcrumb i { font-size: .44rem; opacity: .5; }

/* Eyebrow */
.ph-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: .66rem;
  font-weight: 500;
  letter-spacing: .14em;
  text-transform: uppercase;
  color: #60a5fa;
  opacity: 0;
  animation: fadeUp .5s .12s var(--ease-out) forwards;
}
.ph-eyebrow::before {
  content: '';
  display: block;
  width: 16px; height: 1.5px;
  background: #60a5fa;
  border-radius: 2px;
  flex-shrink: 0;
}

/* Title */
.ph-title {
  font-family: var(--font-display);
  font-size: clamp(2rem, 5.5vw, 3.4rem);
  font-weight: 700;
  line-height: 1.08;
  color: #fff;
  letter-spacing: -.02em;
  opacity: 0;
  animation: fadeUp .6s .2s var(--ease-out) forwards;
}
.ph-title em {
  font-style: normal;
  color: #60a5fa;
  position: relative;
}

/* Meta chips row */
.ph-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  opacity: 0;
  animation: fadeUp .6s .3s var(--ease-out) forwards;
}
.ph-meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-body);
  font-size: .69rem;
  font-weight: 600;
  color: rgba(255,255,255,.65);
  background: rgba(255,255,255,.08);
  border: 1px solid rgba(255,255,255,.12);
  border-radius: var(--rpill);
  padding: 4px 11px;
  white-space: nowrap;
  backdrop-filter: blur(4px);
}
.ph-meta-chip i { font-size: .58rem; color: #60a5fa; }
.ph-meta-chip.active-chip {
  background: rgba(4,120,87,.22);
  color: #6ee7b7;
  border-color: rgba(110,231,183,.2);
}
.ph-meta-chip.active-chip i { color: #6ee7b7; }

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: none; }
}

/* ════════════════════════════════════════════════════════════════════
   COMMITMENT STRIP — 4 pillars, compact, no borders dividers
════════════════════════════════════════════════════════════════════ */
.commitment-strip {
  background: var(--white);
  border-bottom: 1px solid var(--border);
  padding: clamp(20px, 3vw, 32px) 0;
}
.commitment-orb { display: none; }

.commitment-inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: clamp(16px, 2.5vw, 32px);
}
.commitment-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 0;
}
.ci-icon {
  width: 36px; height: 36px;
  border-radius: var(--r12);
  background: var(--blue-lt);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: .8rem;
  color: var(--blue);
  flex-shrink: 0;
}
.commitment-item:nth-child(2) .ci-icon { background: var(--red-lt);    color: var(--red); }
.commitment-item:nth-child(3) .ci-icon { background: var(--green-lt);  color: var(--green); }
.commitment-item:nth-child(4) .ci-icon { background: var(--amber-lt);  color: var(--amber); }

.ci-title {
  font-family: var(--font-display);
  font-size: .78rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 2px;
  line-height: 1.3;
}
.ci-desc {
  font-size: .69rem;
  color: var(--ink5);
  line-height: 1.5;
}

/* ════════════════════════════════════════════════════════════════════
   PILL NAV — sticky tab strip. The signature element.
════════════════════════════════════════════════════════════════════ */
.pill-nav-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255,255,255,.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 12px rgba(0,0,0,.06);
}
.pill-nav-inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 clamp(16px, 4vw, 40px);
  display: flex;
  align-items: center;
  gap: 0;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}
.pill-nav-inner::-webkit-scrollbar { display: none; }

.pill-nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 14px 14px;
  font-family: var(--font-body);
  font-size: .74rem;
  font-weight: 600;
  color: var(--ink5);
  white-space: nowrap;
  border-bottom: 2px solid transparent;
  transition: color .18s, border-color .18s;
  cursor: pointer;
  flex-shrink: 0;
}
.pill-nav-link i { font-size: .62rem; }
.pill-nav-link:hover { color: var(--ink3); }
.pill-nav-link.active {
  color: var(--blue);
  border-bottom-color: var(--blue);
}

/* ════════════════════════════════════════════════════════════════════
   MAIN CONTENT — single column, max-width constrained
════════════════════════════════════════════════════════════════════ */
.content-area {
  padding: clamp(32px, 5vw, 64px) 0 clamp(48px, 7vw, 96px);
}

/* Remove sidebar layout — everything is single column now */
.content-grid {
  display: block;
}
.toc-sidebar { display: none; } /* replaced by pill-nav-bar */

/* ── Utility cards above the sections ──────────────────────────────*/
.meta-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  align-items: center;
  margin-bottom: 28px;
}

/* Update bar */
.update-bar {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--rpill);
  padding: 8px 16px;
  box-shadow: var(--sh-xs);
}
.update-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: .74rem;
  color: var(--ink4);
}
.update-left i { color: var(--blue); font-size: .74rem; }
.update-left strong { color: var(--ink2); font-weight: 700; }

.update-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-mono);
  font-size: .64rem;
  font-weight: 500;
  color: var(--green);
  background: var(--green-lt);
  border: 1px solid rgba(4,120,87,.18);
  border-radius: var(--rpill);
  padding: 4px 10px;
  white-space: nowrap;
  letter-spacing: .04em;
}
.update-pill-dot {
  width: 5px; height: 5px;
  border-radius: 50%;
  background: var(--green);
  animation: blink 2s ease-in-out infinite;
}
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:.2} }

/* ── Search ─────────────────────────────────────────────────────── */
.search-container {
  position: relative;
  margin-bottom: 28px;
}
.search-neon-svg { display: none; }

.search-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface);
  border: 1.5px solid var(--border3);
  border-radius: var(--r16);
  padding: 0 16px;
  box-shadow: var(--sh-xs);
  transition: border-color .2s, box-shadow .2s;
}
.search-wrapper:focus-within {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px var(--blue-dim), var(--sh-sm);
}
.search-icon {
  color: var(--ink5);
  font-size: .84rem;
  flex-shrink: 0;
}
.search-input {
  flex: 1;
  border: none;
  padding: 13px 0;
  font-family: var(--font-body);
  font-size: .875rem;
  color: var(--ink);
  background: transparent;
  outline: none;
  min-width: 0;
}
.search-input::placeholder { color: var(--ink5); }

.search-nav {
  display: flex;
  gap: 5px;
  align-items: center;
  flex-shrink: 0;
}
.search-nav-btn {
  background: var(--surface3);
  border: 1px solid var(--border);
  border-radius: var(--r8);
  padding: 5px 9px;
  font-size: .68rem;
  font-weight: 600;
  color: var(--ink4);
  transition: background .16s, color .16s, border-color .16s;
  white-space: nowrap;
}
.search-nav-btn:hover:not(:disabled) {
  background: var(--blue);
  border-color: var(--blue);
  color: #fff;
}
.search-nav-btn:disabled { opacity: .4; cursor: not-allowed; }
.search-nav-count {
  font-family: var(--font-mono);
  font-size: .68rem;
  color: var(--ink5);
  white-space: nowrap;
  padding: 0 2px;
}
.search-clear {
  background: none;
  border: none;
  color: var(--ink5);
  font-size: .74rem;
  padding: 7px;
  border-radius: 50%;
  display: none;
  transition: background .16s, color .16s;
  flex-shrink: 0;
}
.search-clear:hover { background: var(--surface3); color: var(--ink); }

.search-stats {
  font-size: .68rem;
  color: var(--ink5);
  margin-top: 6px;
  padding-left: 16px;
  font-family: var(--font-mono);
}
.search-highlight {
  background: var(--blue-mid);
  color: var(--blue2);
  font-weight: 700;
  border-radius: 3px;
  padding: 0 2px;
}
.search-highlight-current {
  background: var(--blue);
  color: #fff;
  font-weight: 700;
  border-radius: 3px;
  padding: 0 2px;
}

/* Search dropdown */
.search-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0; right: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r16);
  box-shadow: var(--sh-lg);
  max-height: 360px;
  overflow-y: auto;
  z-index: 200;
  animation: dropIn .2s var(--ease-out);
}
@keyframes dropIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:none} }
.search-dropdown-item {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border2);
  cursor: pointer;
  transition: background .15s;
}
.search-dropdown-item:last-child { border-bottom: none; }
.search-dropdown-item:hover { background: var(--surface2); }
.search-dropdown-item.active { background: var(--blue-dim); border-left: 3px solid var(--blue); }
.search-dropdown-item.no-result { color:var(--ink5); text-align:center; cursor:default; padding:20px; font-size:.82rem; }
.search-dropdown-item.no-result:hover { background:transparent; }
.dropdown-section { font-family:var(--font-mono); font-size:.64rem; font-weight:500; letter-spacing:.08em; text-transform:uppercase; color:var(--blue); margin-bottom:4px; }
.dropdown-context { font-size:.8rem; color:var(--ink3); line-height:1.5; margin-bottom:4px; word-break:break-word; }
.dropdown-context mark { background:var(--blue-mid); color:var(--blue2); font-weight:700; border-radius:2px; padding:0 2px; }
.dropdown-meta { font-family:var(--font-mono); font-size:.6rem; color:var(--ink5); }
.search-dropdown::-webkit-scrollbar { width:4px; }
.search-dropdown::-webkit-scrollbar-thumb { background:var(--border3); border-radius:2px; }

/* ── Intro notice ───────────────────────────────────────────────── */
.intro-notice {
  background: var(--blue-lt);
  border: 1px solid rgba(26,86,219,.14);
  border-radius: var(--r16);
  padding: 18px 20px;
  margin-bottom: 24px;
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
.intro-notice > i {
  color: var(--blue);
  font-size: .95rem;
  flex-shrink: 0;
  margin-top: 2px;
}
.intro-notice p {
  font-size: .875rem;
  color: var(--ink3);
  line-height: 1.75;
}
.intro-notice p strong { color: var(--blue2); font-weight: 700; }
.intro-notice p a {
  color: var(--blue);
  font-weight: 600;
  border-bottom: 1px solid rgba(26,86,219,.25);
  transition: opacity .16s;
}
.intro-notice p a:hover { opacity: .7; }

/* ════════════════════════════════════════════════════════════════════
   TERM SECTIONS — editorial card stack
   Signature: numbered left column + content right column inside card.
   The section number sits in its own narrow column, large and quiet.
════════════════════════════════════════════════════════════════════ */
.term-section {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r24);
  margin-bottom: 14px;
  overflow: hidden;
  box-shadow: var(--sh-xs);
  transition: box-shadow .28s var(--ease), border-color .28s var(--ease);
}
.term-section:hover {
  box-shadow: var(--sh-md);
  border-color: var(--border3);
}
.term-section.open {
  border-color: rgba(26,86,219,.18);
  box-shadow: var(--sh-sm), 0 0 0 1px rgba(26,86,219,.06);
}

.term-section-header {
  display: grid;
  /* num | icon | title+sub | chevron */
  grid-template-columns: 52px 46px 1fr auto;
  gap: 0;
  align-items: stretch;
  cursor: pointer;
  user-select: none;
  min-height: 70px;
  transition: background .18s;
}
.term-section-header:hover { background: var(--surface2); }

/* Column 1: number */
.ts-num {
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: .68rem;
  font-weight: 500;
  color: var(--ink6);
  border-right: 1px solid var(--border2);
  letter-spacing: .04em;
  transition: background .22s, color .22s, border-color .22s;
  flex-shrink: 0;
  min-height: 70px;
}
.term-section.open .ts-num {
  background: var(--blue);
  color: #fff;
  border-right-color: var(--blue);
}

/* Column 2: icon */
.ts-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  font-size: .82rem;
  border-right: 1px solid var(--border2);
  transition: transform .22s var(--ease-spring);
  flex-shrink: 0;
}
.term-section-header:hover .ts-icon { transform: scale(1.1) rotate(-4deg); }

/* Column 3: title + sub */
.ts-title-wrap {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px 18px;
  min-width: 0;
  gap: 2px;
}
.ts-label-group { min-width: 0; }
.ts-title {
  font-family: var(--font-display);
  font-size: .98rem;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.25;
  margin-bottom: 2px;
}
.ts-sub {
  font-size: .68rem;
  font-weight: 400;
  color: var(--ink5);
  line-height: 1.4;
}

/* Column 4: chevron */
.ts-chevron {
  display: flex;
  align-items: center;
  padding: 0 20px 0 6px;
  color: var(--ink6);
  font-size: .66rem;
  transition: transform .28s var(--ease-out), color .2s;
  flex-shrink: 0;
}
.term-section.open .ts-chevron {
  transform: rotate(180deg);
  color: var(--blue);
}

/* Section body */
.term-section-body {
  display: none;
  border-top: 1px solid var(--border2);
  padding: 28px 28px 32px 28px;
  animation: bodyIn .22s var(--ease-out);
}
.term-section.open .term-section-body { display: block; }
@keyframes bodyIn { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:none} }

/* Offset body content to align with text column (past ts-num width) */
/* On desktop, indent to match the title column start */
@media (min-width: 641px) {
  .term-section-body { padding-left: calc(52px + 46px + 18px); }
}

/* ── Text elements ───────────────────────────────────────────────── */
.ts-text {
  font-size: .9rem;
  font-weight: 400;
  color: var(--ink3);
  line-height: 1.9;
  margin-bottom: 14px;
}
.ts-text:last-child { margin-bottom: 0; }
.ts-text strong { color: var(--ink); font-weight: 700; }
.ts-text a {
  color: var(--blue);
  font-weight: 600;
  border-bottom: 1px solid rgba(26,86,219,.22);
  transition: opacity .16s;
}
.ts-text a:hover { opacity: .7; }

.ts-subhead {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: .68rem;
  font-weight: 500;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: var(--ink5);
  margin: 26px 0 12px;
}
.ts-subhead::before {
  content: '';
  width: 18px; height: 1.5px;
  background: var(--blue);
  border-radius: 2px;
  flex-shrink: 0;
}
.ts-subhead::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border2);
}

.normal-text { margin: 10px 0 14px; }
.normal-text p {
  font-size: .9rem;
  color: var(--ink3);
  line-height: 1.9;
  margin-bottom: 14px;
}
.normal-text p:last-child { margin-bottom: 0; }
.normal-text p strong { color: var(--ink); font-weight: 700; }
.normal-text p a {
  color: var(--blue);
  font-weight: 600;
  border-bottom: 1px solid rgba(26,86,219,.22);
  transition: opacity .16s;
}
.normal-text p a:hover { opacity: .7; }

/* ── Tables ─────────────────────────────────────────────────────── */
.ts-table-wrap {
  overflow-x: auto;
  margin: 16px 0 20px;
  border-radius: var(--r16);
  border: 1px solid var(--border);
  box-shadow: var(--sh-xs);
  -webkit-overflow-scrolling: touch;
  /* Scroll hint via gradient mask */
}
.ts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: .85rem;
  min-width: 400px;
}
.ts-table thead tr {
  background: var(--surface3);
}
.ts-table th {
  font-family: var(--font-body);
  font-size: .68rem;
  font-weight: 700;
  letter-spacing: .07em;
  text-transform: uppercase;
  color: var(--ink4);
  padding: 11px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
.ts-table td {
  padding: 11px 16px;
  color: var(--ink3);
  font-size: .85rem;
  border-bottom: 1px solid var(--border2);
  line-height: 1.6;
  vertical-align: top;
}
.ts-table tr:last-child td { border-bottom: none; }
.ts-table tbody tr:hover td { background: var(--surface2); }
.ts-table td strong { color: var(--ink); font-weight: 700; }

/* ── Highlights ──────────────────────────────────────────────────── */
.ts-highlight {
  border-radius: var(--r12);
  padding: 14px 16px;
  margin: 14px 0;
  display: flex;
  align-items: flex-start;
  gap: 11px;
}
.ts-highlight > i { font-size: .85rem; flex-shrink: 0; margin-top: 3px; }
.ts-highlight p { font-size: .875rem; line-height: 1.8; margin-bottom: 8px; }
.ts-highlight p:last-child { margin-bottom: 0; }
.ts-highlight p strong { font-weight: 700; }
.ts-highlight a { border-bottom: 1px solid currentColor; opacity: .8; }
.ts-highlight a:hover { opacity: 1; }

.ts-highlight.info    { background: var(--blue-lt);   border: 1px solid rgba(26,86,219,.15); }
.ts-highlight.info > i, .ts-highlight.info p, .ts-highlight.info p strong { color: var(--blue2); }
.ts-highlight.success { background: var(--green-lt);  border: 1px solid rgba(4,120,87,.15); }
.ts-highlight.success > i, .ts-highlight.success p, .ts-highlight.success p strong { color: var(--green); }
.ts-highlight.warn    { background: var(--amber-lt);  border: 1px solid rgba(180,83,9,.15); }
.ts-highlight.warn > i, .ts-highlight.warn p, .ts-highlight.warn p strong { color: var(--amber); }
.ts-highlight.danger  { background: var(--red-lt);    border: 1px solid rgba(185,28,28,.15); }
.ts-highlight.danger > i, .ts-highlight.danger p, .ts-highlight.danger p strong { color: var(--red); }

/* ── Badges / labels ─────────────────────────────────────────────── */
.hl {
  display: inline-block;
  padding: 1px 7px;
  border-radius: var(--r4);
  background: var(--blue-dim);
  color: var(--blue2);
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: .8em;
  border: 1px solid rgba(26,86,219,.14);
}
.hl.red    { background: var(--red-dim);   color: var(--red2);   border-color: rgba(185,28,28,.14); }
.hl.green  { background: var(--green-dim); color: var(--green2); border-color: rgba(4,120,87,.14); }
.hl.amber  { background: var(--amber-dim); color: var(--amber2); border-color: rgba(180,83,9,.14); }

/* ── Icon colour classes ─────────────────────────────────────────── */
.ic-cobalt  { background: var(--blue-dim);   color: var(--blue); }
.ic-terra   { background: var(--red-dim);    color: var(--red); }
.ic-sage    { background: var(--green-dim);  color: var(--green); }
.ic-amber   { background: var(--amber-dim);  color: var(--amber); }
.ic-violet  { background: var(--violet-dim); color: var(--violet); }

/* ── Rights grid ─────────────────────────────────────────────────── */
.rights-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 18px 0;
}
.right-card {
  background: var(--surface2);
  border: 1px solid var(--border);
  border-radius: var(--r16);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color .2s, box-shadow .2s, transform .2s;
}
.right-card:hover {
  border-color: var(--blue);
  box-shadow: var(--sh-sm);
  transform: translateY(-2px);
}
.rc-icon {
  width: 32px; height: 32px;
  border-radius: var(--r8);
  background: var(--blue-lt);
  border: 1px solid rgba(26,86,219,.12);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--blue);
  font-size: .74rem;
  flex-shrink: 0;
  transition: background .2s, color .2s;
}
.right-card:hover .rc-icon { background: var(--blue); color: #fff; border-color: var(--blue); }
.rc-title { font-size: .78rem; font-weight: 700; color: var(--ink); margin-bottom: 2px; }
.rc-desc  { font-size: .7rem;  font-weight: 400; color: var(--ink5); line-height: 1.55; }

/* ── Contact card ────────────────────────────────────────────────── */
.contact-card {
  background: var(--header-bg);
  border-radius: var(--r24);
  padding: clamp(32px, 5vw, 52px) clamp(24px, 4vw, 48px);
  text-align: center;
  margin-top: 24px;
  position: relative;
  overflow: hidden;
}
.contact-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 60% 70% at 80% 0%, rgba(26,86,219,.3), transparent 55%),
    radial-gradient(ellipse 40% 50% at 10% 100%, rgba(4,120,87,.18), transparent 55%);
  pointer-events: none;
}
.cc-icon {
  width: 48px; height: 48px;
  border-radius: var(--r12);
  background: var(--blue);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 1.1rem;
  margin: 0 auto 14px;
  box-shadow: 0 6px 20px var(--blue-glow);
  position: relative; z-index: 1;
}
.cc-title {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 8px;
  position: relative; z-index: 1;
  letter-spacing: -.01em;
}
.cc-sub {
  font-size: .875rem;
  color: rgba(255,255,255,.55);
  line-height: 1.75;
  max-width: 420px;
  margin: 0 auto 24px;
  position: relative; z-index: 1;
}
.cc-btns {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  position: relative; z-index: 1;
}
.btn-fill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 11px 20px;
  border-radius: var(--r12);
  background: var(--blue);
  color: #fff;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: .82rem;
  border: none;
  box-shadow: 0 4px 14px var(--blue-glow);
  transition: background .2s, transform .2s, box-shadow .2s;
  text-decoration: none;
}
.btn-fill:hover { background: var(--blue2); transform: translateY(-2px); box-shadow: 0 8px 22px var(--blue-glow); }
.btn-out {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 18px;
  border-radius: var(--r12);
  background: rgba(255,255,255,.08);
  color: rgba(255,255,255,.75);
  font-family: var(--font-body);
  font-weight: 700;
  font-size: .82rem;
  border: 1.5px solid rgba(255,255,255,.16);
  transition: background .2s, border-color .2s, color .2s;
  text-decoration: none;
}
.btn-out:hover { background: rgba(255,255,255,.14); border-color: rgba(255,255,255,.32); color: #fff; }

/* ── Related policies ────────────────────────────────────────────── */
.related-policies {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 24px;
}
.rp-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r16);
  padding: 18px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: border-color .2s, box-shadow .22s, transform .22s;
  text-decoration: none;
  color: inherit;
}
.rp-card:hover { border-color: var(--blue); box-shadow: var(--sh-md); transform: translateY(-3px); }
.rp-icon {
  width: 36px; height: 36px;
  border-radius: var(--r12);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: .8rem;
  flex-shrink: 0;
}
.rp-title { font-weight: 700; font-size: .8rem; color: var(--ink); margin-bottom: 2px; }
.rp-desc  { font-size: .68rem; color: var(--ink5); line-height: 1.5; }
.rp-arrow {
  margin-left: auto;
  color: var(--ink6);
  font-size: .64rem;
  flex-shrink: 0;
  transition: transform .2s, color .2s;
}
.rp-card:hover .rp-arrow { transform: translateX(3px); color: var(--blue); }

/* ── Scroll reveal ───────────────────────────────────────────────── */
[data-r] {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity .65s var(--ease-out), transform .65s var(--ease-out);
}
[data-r].in { opacity: 1; transform: none; }

/* ════════════════════════════════════════════════════════════════════
   RESPONSIVE
════════════════════════════════════════════════════════════════════ */

/* 1200px+ — wider, more breathing room */
@media (min-width: 1200px) {
  .wrap { max-width: 960px; }
  .rights-grid { grid-template-columns: repeat(3, 1fr); }
}

/* 1024px — tablet landscape */
@media (max-width: 1024px) {
  .commitment-inner { grid-template-columns: repeat(2, 1fr); gap: 20px; }
  .commitment-item:nth-child(odd) {
    border-right: 1px solid var(--border);
    padding-right: 20px;
  }
}

/* 900px — wide tablet */
@media (max-width: 900px) {
  .related-policies { grid-template-columns: 1fr 1fr; }
  .rights-grid { grid-template-columns: 1fr 1fr; }
}

/* 768px — tablet portrait */
@media (max-width: 768px) {
  .commitment-inner { grid-template-columns: repeat(2, 1fr); gap: 16px; }
  .commitment-item { border-right: none !important; padding-right: 0 !important; }

  .term-section-header {
    grid-template-columns: 42px 40px 1fr auto;
    min-height: 60px;
  }
  .ts-num { min-height: 60px; font-size: .64rem; }
  .ts-icon { font-size: .76rem; }
  .ts-title-wrap { padding: 13px 14px; }
  .ts-title { font-size: .92rem; }
  .ts-chevron { padding: 0 16px 0 4px; }

  .term-section-body { padding: 20px 18px 24px; }

  .ts-table { min-width: 360px; }
  .ts-table th, .ts-table td { padding: 9px 12px; font-size: .82rem; }
}

/* 640px — large mobile */
@media (max-width: 640px) {
  .commitment-inner { grid-template-columns: 1fr 1fr; gap: 12px; }

  .pill-nav-link { padding: 11px 10px; font-size: .7rem; }
  .pill-nav-link i { display: none; }

  .meta-row { grid-template-columns: 1fr; }
  .update-bar { width: 100%; justify-content: space-between; }

  .page-hero { padding: clamp(28px, 5vw, 48px) 0 clamp(22px, 4vw, 36px); }
  .ph-title { font-size: clamp(1.75rem, 7.5vw, 2.4rem); }
  .ph-meta { gap: 6px; }
  .ph-meta-chip { font-size: .65rem; padding: 3px 9px; }

  .term-section-header { grid-template-columns: 36px 36px 1fr auto; min-height: 54px; }
  .ts-num { min-height: 54px; font-size: .6rem; }
  .ts-icon { font-size: .7rem; }
  .ts-title-wrap { padding: 11px 11px; }
  .ts-title { font-size: .86rem; }
  .ts-sub { font-size: .63rem; }
  .ts-chevron { padding: 0 12px 0 3px; font-size: .6rem; }

  .term-section-body { padding: 16px 15px 20px; }

  .rights-grid { grid-template-columns: 1fr; }
  .related-policies { grid-template-columns: 1fr; }

  .search-nav { display: none; }
  .search-nav-count { display: none; }

  .ts-table { min-width: 320px; font-size: .78rem; }
  .ts-table th, .ts-table td { padding: 8px 10px; font-size: .78rem; }

  .ts-highlight { padding: 12px 13px; gap: 9px; }
  .ts-highlight p { font-size: .84rem; }

  .intro-notice { padding: 13px 14px; gap: 10px; border-radius: var(--r12); }
  .intro-notice p { font-size: .84rem; }

  .cc-title { font-size: 1.3rem; }
  .cc-sub { font-size: .82rem; }
  .btn-fill, .btn-out { font-size: .8rem; padding: 10px 14px; }
}

/* 400px — small mobile */
@media (max-width: 400px) {
  .commitment-inner { grid-template-columns: 1fr; gap: 10px; }
  .commitment-strip { padding: 16px 0; }

  .ph-meta-chip { font-size: .62rem; padding: 3px 8px; }
  .ph-breadcrumb { font-size: .66rem; }

  .term-section-header { grid-template-columns: 30px 32px 1fr auto; min-height: 50px; }
  .ts-num { min-height: 50px; font-size: .56rem; }
  .ts-icon { font-size: .64rem; }
  .ts-title-wrap { padding: 9px 9px; }
  .ts-title { font-size: .82rem; }
  .ts-sub { display: none; }
  .ts-chevron { padding: 0 10px 0 2px; }

  .term-section-body { padding: 13px 12px 16px; }
  .ts-table { min-width: 280px; }
  .ts-table th, .ts-table td { padding: 7px 9px; font-size: .74rem; }

  .rights-grid { grid-template-columns: 1fr; gap: 8px; }
  .right-card { padding: 12px 12px; }

  .rp-card { padding: 13px 12px; }
  .rp-desc { display: none; }

  .cc-title { font-size: 1.15rem; }
  .cc-sub { font-size: .78rem; }
}

/* Prefers reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
  }
  [data-r] { opacity: 1 !important; transform: none !important; }
  .read-progress { animation: none !important; }
}

/* Print */
@media print {
  .read-progress, .pill-nav-bar, .search-container,
  .commitment-strip, .related-policies, .contact-card { display: none !important; }
  body { background: #fff; }
  .page-hero { background: #fff; color: #000; padding: 20px 0; }
  .ph-title { color: #000; font-size: 24pt; }
  .ph-title em { color: #1a56db; }
  .ph-meta-chip { border: 1px solid #ccc; background: #f5f5f5; color: #333; }
  .term-section { box-shadow: none; border: 1px solid #ddd; page-break-inside: avoid; }
  .term-section-body { display: block !important; }
  .ts-num { background: #eee !important; color: #333 !important; }
}
