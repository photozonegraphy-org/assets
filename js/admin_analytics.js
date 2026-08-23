/* ══════════════════════════════════════════════════════════
   PhotoZone Graphy — Admin Analytics
   External JS. Reads window.PZG_ANALYTICS_DATA (set inline by PHP)
   for all server-provided data; everything else is DOM/AJAX driven.
══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var DATA = window.PZG_ANALYTICS_DATA || {};
  var LATEST_VISIT_ID = DATA.latestVisitId || 0;
  var CURRENT_RANGE = DATA.range || '7d';
  var TREND_DATA = DATA.trend || [];
  var HOURLY_DATA = DATA.hourly || [];
  var DEVICE_DATA = DATA.devices || [];
  var CONTINENT_DATA = DATA.continents || [];
  var COOKIE_NAME = 'pzg_admin_last_seen_id';

  /* ══════════════════════════════════════════════════════════
     Settings / theme persistence (localStorage)
  ══════════════════════════════════════════════════════════ */
  var LS_SETTINGS = 'pzg_admin_ana_settings_v1';
  var DEF_SETTINGS = {
    theme: 'dark', accent: '#0a84ff', bgPreset: '', bgOp: 50, bgBri: 100, bgSat: 100, bgBlur: 0,
    glassBlur: 28, glassOp: 70, compact: false, sbHidden: false
  };
  function getSettings() { try { return Object.assign({}, DEF_SETTINGS, JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}')); } catch (e) { return Object.assign({}, DEF_SETTINGS); } }
  function saveSettings(patch) { var s = Object.assign(getSettings(), patch); localStorage.setItem(LS_SETTINGS, JSON.stringify(s)); return s; }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
  }

  function applyAllSettings(s) {
    document.documentElement.setAttribute('data-theme', s.theme);
    document.documentElement.style.setProperty('--ac', s.accent);
    document.documentElement.style.setProperty('--ac-rgb', hexToRgb(s.accent));
    document.documentElement.style.setProperty('--glass-blur', s.glassBlur + 'px');
    applyGlassOpacityToDom(s.glassOp);
    var bgEl = document.getElementById('bgCustom');
    if (bgEl) {
      if (s.bgPreset) {
        bgEl.style.backgroundImage = "url('" + s.bgPreset + "')";
        bgEl.classList.add('on');
        document.documentElement.style.setProperty('--bgc-op', s.bgOp / 100);
        document.documentElement.style.setProperty('--bgc-bri', s.bgBri / 100);
        document.documentElement.style.setProperty('--bgc-sat', s.bgSat / 100);
        document.documentElement.style.setProperty('--bgc-blur', s.bgBlur + 'px');
        var grp = document.getElementById('grpBgAdjust');
        if (grp) grp.style.display = '';
      } else {
        bgEl.classList.remove('on');
        var grp2 = document.getElementById('grpBgAdjust');
        if (grp2) grp2.style.display = 'none';
      }
    }
    var sb = document.getElementById('sb'), main = document.getElementById('main');
    if (sb && main) {
      if (s.compact) { sb.classList.add('compact'); if (!s.sbHidden) main.classList.add('compact'); }
      else { sb.classList.remove('compact'); main.classList.remove('compact'); }
    }
    if (s.sbHidden) hideSidebar(false);
    syncSettingsUI(s);
  }

  function syncSettingsUI(s) {
    document.querySelectorAll('.tsw:not(.period-tsw)').forEach(function (el) {
      var m = el.className.match(/tsw-(\w+)/);
      el.classList.toggle('on', !!(m && m[1] === s.theme));
    });
    document.querySelectorAll('.asw').forEach(function (el) { el.classList.toggle('on', el.dataset.a === s.accent); });
    document.querySelectorAll('.bgpreset').forEach(function (el) { el.classList.toggle('on', (el.dataset.bg || '') === s.bgPreset); });
    var set = function (id, val, suffix) {
      var el = document.getElementById(id); if (el) el.value = val;
      var v = document.getElementById(id + 'Val'); if (v) v.textContent = val + (suffix || '');
    };
    set('bgOp', s.bgOp, '%'); set('bgBri', s.bgBri, '%'); set('bgSat', s.bgSat, '%'); set('bgBlur', s.bgBlur, 'px');
    set('glassBlur', s.glassBlur, 'px'); set('glassOp', s.glassOp, '%');
    var tc = document.getElementById('togCompact'); if (tc) tc.checked = !!s.compact;
  }

  window.setTheme = function (t) { applyAllSettings(saveSettings({ theme: t })); };
  window.setAccent = function (btn) { applyAllSettings(saveSettings({ accent: btn.dataset.a })); };
  window.setBgPreset = function (btn, url) { applyAllSettings(saveSettings({ bgPreset: url })); };
  window.applyBgOp = function (v) { applyAllSettings(saveSettings({ bgOp: +v })); };
  window.applyBgBri = function (v) { applyAllSettings(saveSettings({ bgBri: +v })); };
  window.applyBgSat = function (v) { applyAllSettings(saveSettings({ bgSat: +v })); };
  window.applyBgBlur = function (v) { applyAllSettings(saveSettings({ bgBlur: +v })); };
  window.applyGlassBlur = function (v) { applyAllSettings(saveSettings({ glassBlur: +v })); };
  window.applyGlassOp = function (v) { applyAllSettings(saveSettings({ glassOp: +v })); };

  var GLASS_BASE_BY_THEME = {};
  function applyGlassOpacityToDom(glassOpVal) {
    var root = document.documentElement;
    var theme = root.getAttribute('data-theme') || 'dark';
    if (!GLASS_BASE_BY_THEME[theme]) {
      ['--glass-bg', '--glass-bg-2', '--glass-bg-3'].forEach(function (v) { root.style.removeProperty(v); });
      var base = {};
      ['--glass-bg', '--glass-bg-2', '--glass-bg-3'].forEach(function (varName) {
        base[varName] = getComputedStyle(root).getPropertyValue(varName).trim();
      });
      GLASS_BASE_BY_THEME[theme] = base;
    }
    var mult = glassOpVal / 70;
    var base = GLASS_BASE_BY_THEME[theme];
    Object.keys(base).forEach(function (varName) {
      var raw = base[varName];
      var m = raw.match(/rgba?\(([^)]+)\)/);
      if (!m) return;
      var parts = m[1].split(',').map(function (x) { return x.trim(); });
      var baseAlpha = parts.length === 4 ? parseFloat(parts[3]) : 1;
      var newAlpha = Math.max(0.02, Math.min(1, baseAlpha * mult));
      root.style.setProperty(varName, 'rgba(' + parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + newAlpha.toFixed(3) + ')');
    });
  }
  window.applyCompact = function (c) {
    var s = saveSettings({ compact: c });
    var sb = document.getElementById('sb'), main = document.getElementById('main');
    if (sb) sb.classList.toggle('compact', c);
    if (main && !s.sbHidden) main.classList.toggle('compact', c);
  };
  window.resetSettings = function () { localStorage.removeItem(LS_SETTINGS); location.reload(); };

  /* ── Sidebar toggles ── */
  function hideSidebar(save) {
    var sb = document.getElementById('sb'), main = document.getElementById('main');
    if (sb) sb.classList.add('gone');
    if (main) { main.classList.add('sb-gone'); main.classList.remove('compact'); }
    if (save !== false) saveSettings({ sbHidden: true });
  }
  function showSidebar(save) {
    var sb = document.getElementById('sb'), main = document.getElementById('main');
    if (sb) sb.classList.remove('gone');
    if (main) main.classList.remove('sb-gone');
    var s = getSettings();
    if (save !== false) s = saveSettings({ sbHidden: false });
    if (main && s.compact) main.classList.add('compact');
  }
  window.sbDesktopToggle = function () { var s = getSettings(); if (s.sbHidden) showSidebar(); else hideSidebar(); };
  window.sbOpen = function () {
    var sb = document.getElementById('sb'), ov = document.getElementById('sbOv');
    if (sb) { sb.classList.remove('gone'); sb.classList.add('mob-open'); }
    if (ov) ov.classList.add('on');
  };
  window.sbClose = function () {
    var sb = document.getElementById('sb'), ov = document.getElementById('sbOv');
    if (sb) sb.classList.remove('mob-open');
    if (ov) ov.classList.remove('on');
  };
  window.sbScroll = function (btn) {
    var id = btn.dataset.sec;
    var el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 74, behavior: 'smooth' });
    document.querySelectorAll('.sb-btn[data-sec]').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    if (window.innerWidth <= 820) window.sbClose();
  };
  window.spToggle = function () {
    var p = document.getElementById('sp'), btn = document.getElementById('spBtn');
    if (!p) return;
    p.classList.toggle('open');
    if (btn) btn.classList.toggle('on', p.classList.contains('open'));
  };

  /* Section-visibility highlighting in sidebar */
  (function () {
    var ids = ['sec-stats', 'sec-trend', 'sec-hourly', 'sec-sessions', 'sec-clicks', 'sec-pages',
      'sec-continents', 'sec-countries', 'sec-cities', 'sec-devices', 'sec-browsers',
      'sec-languages', 'sec-timezones', 'sec-viewports', 'sec-campaigns'];
    var btns = document.querySelectorAll('.sb-btn[data-sec]');
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          btns.forEach(function (b) { b.classList.toggle('active', b.dataset.sec === e.target.id); });
        }
      });
    }, { threshold: .25, rootMargin: '-70px 0px -60% 0px' });
    ids.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  })();

  /* ══════════════════════════════════════════════════════════
     Trend chart (14-day line chart, canvas)
  ══════════════════════════════════════════════════════════ */
  function themeColor(varName) { return getComputedStyle(document.documentElement).getPropertyValue(varName).trim(); }

  function drawTrendChart(forceRedraw) {
    var canvas = document.getElementById('trendChart');
    var wrap = document.getElementById('trendWrap');
    if (!canvas || !wrap) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.round(wrap.clientWidth), h = Math.round(wrap.clientHeight);
    if (w <= 0 || h <= 0) return;
    var sizeChanged = !(canvas._lastW === w && canvas._lastH === h && canvas._lastDpr === dpr && canvas._hasDrawn);
    if (!sizeChanged && !forceRedraw) return;
    if (sizeChanged) {
      canvas._lastW = w; canvas._lastH = h; canvas._lastDpr = dpr; canvas._hasDrawn = true;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var data = TREND_DATA;
    var n = data.length;
    if (n === 0) return;
    var padL = 8, padR = 8, padT = 14, padB = 22;
    var plotW = w - padL - padR, plotH = h - padT - padB;
    var maxVal = Math.max.apply(null, [1].concat(data.map(function (d) { return d.views; })));
    var stepX = n > 1 ? plotW / (n - 1) : 0;

    var acColor = themeColor('--ac'), acRgb = themeColor('--ac-rgb');
    var cyanColor = themeColor('--cyan'), cyanRgb = themeColor('--cyan-rgb');
    var gridColor = themeColor('--glass-brd'), txColor = themeColor('--tx-3');

    function xy(i, val) {
      var x = padL + i * stepX;
      var y = padT + plotH - (val / maxVal) * plotH;
      return [x, y];
    }

    ctx.strokeStyle = gridColor; ctx.lineWidth = 1;
    for (var g = 0; g <= 3; g++) {
      var gy = padT + (plotH / 3) * g;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
    }

    function drawSeries(key, color, rgb, fill) {
      var pts = data.map(function (d, i) { return xy(i, d[key]); });
      if (fill) {
        var grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        grad.addColorStop(0, 'rgba(' + rgb + ',.28)');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.beginPath();
        ctx.moveTo(pts[0][0], padT + plotH);
        pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
        ctx.lineTo(pts[pts.length - 1][0], padT + plotH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.25;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke();
      return pts;
    }

    var viewPts = drawSeries('views', acColor, acRgb, true);
    var uniqPts = drawSeries('uniques', cyanColor, cyanRgb, false);

    ctx.fillStyle = txColor; ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'left';
    [0, Math.floor(n / 2), n - 1].forEach(function (i) {
      var d = new Date(data[i].d);
      var lbl = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      var x = xy(i, 0)[0];
      ctx.textAlign = i === 0 ? 'left' : (i === n - 1 ? 'right' : 'center');
      ctx.fillText(lbl, x, h - 6);
    });

    canvas._pts = { views: viewPts, uniques: uniqPts };
    canvas._data = data;
    canvas._plot = { padL: padL, padR: padR, padT: padT, padB: padB, plotW: plotW, plotH: plotH, stepX: stepX, w: w, h: h };
    canvas._colors = { ac: acColor, acRgb: acRgb, cyan: cyanColor, cyanRgb: cyanRgb };
  }

  function bindTrendInteraction() {
    var canvas = document.getElementById('trendChart');
    var wrap = document.getElementById('trendWrap');
    var tip = document.getElementById('trendTip');
    if (!canvas || !wrap || !tip) return;

    function handleMove(clientX, clientY) {
      if (!canvas._pts) return;
      var rect = wrap.getBoundingClientRect();
      var x = clientX - rect.left;
      var plot = canvas._plot;
      var n = canvas._data.length;
      var idx = Math.round((x - plot.padL) / (plot.stepX || 1));
      idx = Math.max(0, Math.min(n - 1, idx));
      var d = canvas._data[idx];
      var pv = canvas._pts.views[idx];

      redrawTrendWithCursor(idx);

      var dateLbl = new Date(d.d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      tip.innerHTML =
        '<div class="tt-date">' + dateLbl + '</div>' +
        '<div class="tt-row"><span class="tt-dot" style="background:' + canvas._colors.ac + '"></span>' + d.views.toLocaleString() + ' views</div>' +
        '<div class="tt-row" style="margin-top:2px"><span class="tt-dot" style="background:' + canvas._colors.cyan + '"></span>' + d.uniques.toLocaleString() + ' unique</div>';

      positionFixedTooltip(tip, rect.left + pv[0], rect.top + pv[1]);
    }
    function handleLeave() {
      tip.classList.remove('show');
      drawTrendChart(true);
    }
    wrap.addEventListener('mousemove', function (e) { handleMove(e.clientX, e.clientY); });
    wrap.addEventListener('mouseleave', handleLeave);
    wrap.addEventListener('touchstart', function (e) { if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    wrap.addEventListener('touchmove', function (e) { if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    wrap.addEventListener('touchend', handleLeave);
  }

  // Fixes tooltip clipping/overlay by using position:fixed against real
  // viewport coordinates, then clamping so the tooltip can never render
  // partially off-screen or hidden behind a neighboring card.
  function positionFixedTooltip(tip, px, py) {
    tip.style.left = px + 'px';
    tip.style.top = py + 'px';
    tip.classList.add('show');
    requestAnimationFrame(function () {
      var r = tip.getBoundingClientRect();
      var margin = 8;
      var newLeft = px, newTop = py;
      if (r.left < margin) newLeft = px + (margin - r.left);
      if (r.right > window.innerWidth - margin) newLeft = px - (r.right - (window.innerWidth - margin));
      if (r.top < margin) newTop = py + (margin - r.top) + r.height * 1.15;
      tip.style.left = newLeft + 'px';
      tip.style.top = newTop + 'px';
    });
  }

  function redrawTrendWithCursor(idx) {
    drawTrendChart(true);
    var canvas = document.getElementById('trendChart');
    if (!canvas._pts) return;
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var plot = canvas._plot;
    var pv = canvas._pts.views[idx], pu = canvas._pts.uniques[idx];

    ctx.beginPath();
    ctx.moveTo(pv[0], plot.padT);
    ctx.lineTo(pv[0], plot.padT + plot.plotH);
    ctx.strokeStyle = themeColor('--glass-brd-hi');
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    [pv, pu].forEach(function (p, i) {
      var col = i === 0 ? canvas._colors.ac : canvas._colors.cyan;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.globalAlpha = .9; ctx.stroke(); ctx.globalAlpha = 1;
    });
  }

  /* ══════════════════════════════════════════════════════════
     Hourly activity bars
  ══════════════════════════════════════════════════════════ */
  function drawHourlyChart() {
    var chartEl = document.getElementById('hourlyChart');
    var labelsEl = document.getElementById('hourlyLabels');
    var tip = document.getElementById('hourlyTip');
    if (!chartEl || !labelsEl) return;
    var maxC = Math.max.apply(null, [1].concat(HOURLY_DATA.map(function (h) { return h.c; })));
    chartEl.innerHTML = '';
    labelsEl.innerHTML = '';
    HOURLY_DATA.forEach(function (hd) {
      var bar = document.createElement('div');
      bar.className = 'hourly-bar';
      var pct = Math.max(2, Math.round((hd.c / maxC) * 100));
      bar.style.height = pct + '%';
      bar.dataset.hr = hd.hr; bar.dataset.c = hd.c;
      bar.addEventListener('mouseenter', function () { showHourlyTip(bar, tip); });
      bar.addEventListener('mousemove', function () { showHourlyTip(bar, tip); });
      bar.addEventListener('mouseleave', function () { tip.classList.remove('show'); });
      bar.addEventListener('touchstart', function () { showHourlyTip(bar, tip); }, { passive: true });
      chartEl.appendChild(bar);

      var lbl = document.createElement('span');
      lbl.textContent = (hd.hr % 3 === 0) ? String(hd.hr).padStart(2, '0') : '';
      labelsEl.appendChild(lbl);
    });
  }
  function showHourlyTip(bar, tip) {
    if (!tip) return;
    var barRect = bar.getBoundingClientRect();
    var hr = +bar.dataset.hr, c = +bar.dataset.c;
    var hrLbl = String(hr).padStart(2, '0') + ':00–' + String((hr + 1) % 24).padStart(2, '0') + ':00';
    tip.innerHTML = '<div class="tt-date">' + hrLbl + ' (BD time)</div><div class="tt-row"><span class="tt-dot" style="background:var(--ac)"></span>' + c.toLocaleString() + ' views</div>';
    positionFixedTooltip(tip, barRect.left + barRect.width / 2, barRect.top);
  }

  /* ══════════════════════════════════════════════════════════
     Donut charts (device split, continent share)
  ══════════════════════════════════════════════════════════ */
  var DONUT_PALETTE_VARS = ['--ac', '--cyan', '--grn', '--purp', '--amb', '--pink', '--red', '--tx-2'];
  function resolvePalette() { return DONUT_PALETTE_VARS.map(themeColor); }

  function drawDonut(canvasId, tipId, legendId, dataArr) {
    var canvas = document.getElementById(canvasId);
    var tip = document.getElementById(tipId);
    var legend = document.getElementById(legendId);
    if (!canvas || !dataArr || !dataArr.length) return;
    var wrap = canvas.parentElement;
    var dpr = window.devicePixelRatio || 1;
    var intrinsic = canvas.getAttribute('width') ? +canvas.getAttribute('width') : 170;
    var cssSize = Math.round(Math.min(wrap.clientWidth || intrinsic, intrinsic));
    if (cssSize <= 0) return;
    if (canvas._lastSize === cssSize && canvas._lastDpr === dpr && canvas._hasDrawn) {
      // size unchanged, skip resize, still redraw segments below
    } else {
      canvas._lastSize = cssSize; canvas._lastDpr = dpr; canvas._hasDrawn = true;
      canvas.width = cssSize * dpr; canvas.height = cssSize * dpr;
      canvas.style.width = cssSize + 'px'; canvas.style.height = cssSize + 'px';
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    var total = dataArr.reduce(function (s, d) { return s + d.c; }, 0) || 1;
    var cx = cssSize / 2, cy = cssSize / 2, rOuter = cssSize / 2 - 6, rInner = rOuter * 0.6;
    var palette = resolvePalette();
    var start = -Math.PI / 2;
    var segs = [];

    dataArr.forEach(function (d, i) {
      var frac = d.c / total;
      var end = start + frac * Math.PI * 2;
      var color = palette[i % palette.length];
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, start, end);
      ctx.arc(cx, cy, rInner, end, start, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      segs.push({ start: start, end: end, color: color, label: d.label, c: d.c, pct: Math.round(frac * 1000) / 10 });
      start = end;
    });

    canvas._segs = segs; canvas._center = [cx, cy]; canvas._rInner = rInner; canvas._rOuter = rOuter;

    if (legend) {
      legend.innerHTML = segs.map(function (s) {
        return '<span><span class="dot" style="background:' + s.color + '"></span>' + esc(s.label) + ' <strong style="color:var(--tx-0)">' + s.pct + '%</strong></span>';
      }).join('');
    }

    if (tip && !canvas._bound) {
      canvas._bound = true;
      function pointToSeg(clientX, clientY) {
        var rect = canvas.getBoundingClientRect();
        var x = clientX - rect.left, y = clientY - rect.top;
        var dx = x - canvas._center[0], dy = y - canvas._center[1];
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < canvas._rInner || dist > canvas._rOuter) return null;
        var ang = Math.atan2(dy, dx);
        if (ang < -Math.PI / 2) ang += Math.PI * 2;
        return canvas._segs.find(function (s) { return ang >= s.start && ang <= s.end; });
      }
      function onMove(clientX, clientY) {
        var seg = pointToSeg(clientX, clientY);
        if (!seg) { tip.classList.remove('show'); return; }
        tip.innerHTML = '<div class="tt-date">' + esc(seg.label) + '</div><div class="tt-row"><span class="tt-dot" style="background:' + seg.color + '"></span>' + seg.c.toLocaleString() + ' (' + seg.pct + '%)</div>';
        positionFixedTooltip(tip, clientX, clientY);
      }
      canvas.addEventListener('mousemove', function (e) { onMove(e.clientX, e.clientY); });
      canvas.addEventListener('mouseleave', function () { tip.classList.remove('show'); });
      canvas.addEventListener('touchstart', function (e) { if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
      canvas.addEventListener('touchmove', function (e) { if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    }
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s || ''); return d.innerHTML; }

  function drawAllCharts() {
    drawTrendChart();
    drawHourlyChart();
    if (DEVICE_DATA.length) drawDonut('deviceDonut', 'deviceTip', 'deviceLegend', DEVICE_DATA);
    if (CONTINENT_DATA.length) drawDonut('continentDonut', 'continentTip', 'continentLegend', CONTINENT_DATA);
  }

  var _chartRedrawRaf = null;
  function scheduleChartRedraw() {
    if (_chartRedrawRaf) cancelAnimationFrame(_chartRedrawRaf);
    _chartRedrawRaf = requestAnimationFrame(function () { _chartRedrawRaf = null; drawAllCharts(); });
  }
  function observeChartResize() {
    if (!('ResizeObserver' in window)) { window.addEventListener('resize', scheduleChartRedraw); return; }
    var ro = new ResizeObserver(function () { scheduleChartRedraw(); });
    ['trendWrap', 'hourlyWrap'].forEach(function (id) { var el = document.getElementById(id); if (el) ro.observe(el); });
    document.querySelectorAll('.donut-chart').forEach(function (el) { ro.observe(el); });
    document.querySelectorAll('.dash-block').forEach(function (el) { ro.observe(el); });
  }

  /* ══════════════════════════════════════════════════════════
     Draggable dashboard grid
  ══════════════════════════════════════════════════════════ */
  var DASH_LAYOUT_KEY = 'pzg_admin_dash_layout_v1';
  var dragSrc = null;

  function saveDashLayout() {
    var grid = document.getElementById('dashGrid');
    if (!grid) return;
    var order = Array.from(grid.children).map(function (el) { return el.dataset.block; }).filter(Boolean);
    var spans = {};
    Array.from(grid.children).forEach(function (el) {
      if (el.dataset.block) {
        spans[el.dataset.block] = el.classList.contains('span-full') ? 'full' : (el.classList.contains('span-2') ? '2' : '1');
      }
    });
    localStorage.setItem(DASH_LAYOUT_KEY, JSON.stringify({ order: order, spans: spans }));
  }

  function loadDashLayout() {
    try {
      var raw = localStorage.getItem(DASH_LAYOUT_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      var grid = document.getElementById('dashGrid');
      if (!grid) return;
      var blocks = {};
      Array.from(grid.children).forEach(function (el) { if (el.dataset.block) blocks[el.dataset.block] = el; });
      (parsed.order || []).forEach(function (id) { if (blocks[id]) grid.appendChild(blocks[id]); });
      Object.keys(parsed.spans || {}).forEach(function (id) {
        var el = blocks[id]; if (!el) return;
        el.classList.remove('span-2', 'span-full');
        if (parsed.spans[id] === '2') el.classList.add('span-2');
        else if (parsed.spans[id] === 'full') el.classList.add('span-full');
      });
    } catch (e) { }
  }
  window.resetDashLayout = function () { localStorage.removeItem(DASH_LAYOUT_KEY); location.reload(); };

  window.cycleSpan = function (el) {
    if (el.classList.contains('span-full')) el.classList.remove('span-full');
    else if (el.classList.contains('span-2')) { el.classList.remove('span-2'); el.classList.add('span-full'); }
    else el.classList.add('span-2');
    saveDashLayout();
  };

  function initDragDrop() {
    var grid = document.getElementById('dashGrid');
    if (!grid) return;
    var isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    grid.addEventListener('dragstart', function (e) {
      var block = e.target.closest('.dash-block');
      if (!block) return;
      dragSrc = block;
      block.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    grid.addEventListener('dragend', function (e) {
      var block = e.target.closest('.dash-block');
      if (block) block.classList.remove('dragging');
      document.querySelectorAll('.dash-block').forEach(function (b) { b.classList.remove('drag-over', 'drag-over-left', 'drag-over-right'); });
      dragSrc = null;
      saveDashLayout();
    });
    grid.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      var block = e.target.closest('.dash-block');
      if (block && block !== dragSrc) {
        document.querySelectorAll('.dash-block').forEach(function (b) { b.classList.remove('drag-over', 'drag-over-left', 'drag-over-right'); });
        var rect = block.getBoundingClientRect();
        var isRight = (e.clientX - rect.left) > (rect.width / 2);
        block.classList.add('drag-over', isRight ? 'drag-over-right' : 'drag-over-left');
      }
    });
    grid.addEventListener('drop', function (e) {
      e.preventDefault();
      var target = e.target.closest('.dash-block');
      if (!target || !dragSrc || target === dragSrc) return;
      target.classList.remove('drag-over', 'drag-over-left', 'drag-over-right');
      var rect = target.getBoundingClientRect();
      var insertAfter = (e.clientX - rect.left) > (rect.width / 2);
      if (insertAfter) target.after(dragSrc); else target.before(dragSrc);
      saveDashLayout();
    });
    document.querySelectorAll('.block-drag-handle').forEach(function (h) {
      h.addEventListener('mousedown', function (e) {
        e.stopPropagation();
        var block = h.closest('.dash-block');
        if (block) block.draggable = true;
      });
    });
    document.addEventListener('mouseup', function () {
      document.querySelectorAll('.dash-block[draggable="true"]').forEach(function (b) { b.draggable = false; });
    });
  }

  /* ══════════════════════════════════════════════════════════
     Animated counters + bar fill-ins on scroll into view
  ══════════════════════════════════════════════════════════ */
  function initCountUp() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-cu]').forEach(function (el) { el.textContent = (parseFloat(el.dataset.target) || 0).toLocaleString(); });
      return;
    }
    var cuObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, tgt = parseFloat(el.dataset.target) || 0;
        var dur = 1000, t0 = performance.now();
        function tick(now) {
          var p = Math.min((now - t0) / dur, 1), ease = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.floor(tgt * ease).toLocaleString();
          if (p < 1) requestAnimationFrame(tick); else el.textContent = tgt.toLocaleString();
        }
        requestAnimationFrame(tick);
        cuObs.unobserve(el);
      });
    }, { threshold: .3 });
    document.querySelectorAll('[data-cu]').forEach(function (el) { cuObs.observe(el); });
  }
  function initBarFill() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.hbar-fill[data-pct]').forEach(function (el) { el.style.width = el.dataset.pct + '%'; });
      return;
    }
    var barObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.style.width = e.target.dataset.pct + '%'; barObs.unobserve(e.target); }
      });
    }, { threshold: .2 });
    document.querySelectorAll('.hbar-fill[data-pct]').forEach(function (el) { barObs.observe(el); });
  }

  /* ══════════════════════════════════════════════════════════
     Incremental new-rows checking
  ══════════════════════════════════════════════════════════ */
  function readCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function writeCookie(name, value) {
    var d = new Date();
    d.setTime(d.getTime() + 365 * 24 * 60 * 60 * 1000);
    document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + d.toUTCString() + '; path=/; SameSite=Lax';
  }
  function initNewRowsCheck() {
    var lastSeen = parseInt(readCookie(COOKIE_NAME) || '0', 10);
    var toast = document.getElementById('newRowsToast');
    var msgEl = document.getElementById('newRowsMsg');
    if (lastSeen > 0 && LATEST_VISIT_ID > lastSeen && toast && msgEl) {
      var diff = LATEST_VISIT_ID - lastSeen;
      msgEl.textContent = diff + ' new visit' + (diff === 1 ? '' : 's') + ' since your last check — click to refresh';
      toast.classList.add('show');
    }
    writeCookie(COOKIE_NAME, LATEST_VISIT_ID);

    setInterval(function () {
      fetch('?ajax=new_rows&since_id=' + LATEST_VISIT_ID)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.rows && d.rows.length > 0 && toast && msgEl) {
            msgEl.textContent = d.rows.length + ' new visit' + (d.rows.length === 1 ? '' : 's') + ' — click to refresh';
            toast.classList.add('show');
          }
        })
        .catch(function () { });
    }, 30000);
  }

  /* ══════════════════════════════════════════════════════════
     Visitor sessions — "Load more" pagination
  ══════════════════════════════════════════════════════════ */
  var sessNextOffset = DATA.sessCount || 0;
  var sessTotal = DATA.sessTotal || 0;
  var sessLoading = false;

  window.loadMoreSessions = function () {
    if (sessLoading) return;
    var btn = document.getElementById('sessLoadMoreBtn');
    var spin = document.getElementById('sessLoadMoreSpin');
    var wrap = document.getElementById('sessLoadMoreWrap');
    var tbody = document.getElementById('sessTbody');
    var note = document.getElementById('sessCountNote');
    if (!tbody) return;
    sessLoading = true;
    if (btn) { btn.disabled = true; btn.style.display = 'none'; }
    if (spin) spin.style.display = 'inline-flex';

    fetch('?ajax=sessions_page&offset=' + sessNextOffset + '&range=' + encodeURIComponent(CURRENT_RANGE))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success) throw new Error('Request failed');
        if (d.html) {
          var tmp = document.createElement('tbody');
          tmp.innerHTML = d.html;
          Array.from(tmp.children).forEach(function (row) {
            if (row.classList.contains('sess-row')) row.classList.add('sess-row-new');
            tbody.appendChild(row);
          });
        }
        sessNextOffset = d.next_offset;
        sessTotal = d.total;
        if (note) {
          var shown = tbody.querySelectorAll('.sess-row').length;
          note.textContent = shown.toLocaleString() + ' of ' + sessTotal.toLocaleString() + ' shown · tap a row for details';
        }
        if (d.has_more) { if (btn) { btn.disabled = false; btn.style.display = 'inline-flex'; } }
        else if (wrap) { wrap.style.display = 'none'; }
      })
      .catch(function () {
        if (btn) { btn.disabled = false; btn.style.display = 'inline-flex'; btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Could not load — retry'; }
      })
      .finally(function () {
        sessLoading = false;
        if (spin) spin.style.display = 'none';
      });
  };

  /* ══════════════════════════════════════════════════════════
     Session detail dropdown — paginated ("Load more activity")
  ══════════════════════════════════════════════════════════ */
  var openSession = null;

  window.toggleSession = function (row) {
    var sid = row.getAttribute('data-sid');
    var detailRow = document.getElementById('detail-' + sid);
    if (!detailRow) return;
    var inner = detailRow.querySelector('.sess-detail-inner');

    if (openSession && openSession !== row) {
      openSession.classList.remove('expanded');
      var prevSid = openSession.getAttribute('data-sid');
      var prevDetail = document.getElementById('detail-' + prevSid);
      if (prevDetail) prevDetail.classList.remove('show');
    }

    var willOpen = !row.classList.contains('expanded');
    row.classList.toggle('expanded');
    detailRow.classList.toggle('show');
    openSession = willOpen ? row : null;

    if (willOpen && !inner.dataset.loaded) {
      inner.innerHTML = '<div class="sess-loading">Loading activity…</div>';
      loadSessionDetailPage(sid, inner, 0, []);
    }
  };

  function loadSessionDetailPage(sid, inner, offset, accumulated) {
    fetch('?ajax=session_detail&sid=' + encodeURIComponent(sid) + '&offset=' + offset)
      .then(function (r) { return r.json(); })
      .then(function (d) {
        inner.dataset.loaded = '1';
        var items = accumulated.concat(d.items || []);
        renderSessionDetail(inner, items, d.has_more ? d.next_offset : null, sid);
      })
      .catch(function () {
        inner.innerHTML = '<div class="sess-loading">Could not load activity.</div>';
      });
  }

  function renderSessionDetail(inner, items, nextOffset, sid) {
    if (items.length === 0) {
      inner.innerHTML = '<div class="sess-loading">No detailed activity recorded for this session.</div>';
      return;
    }
    var html = '<ul class="sess-timeline">';
    items.forEach(function (it) {
      if (it.kind === 'page') {
        html += '<li class="page"><span class="tl-time">' + fmtTime(it.ts) + '</span> Viewed <strong>' + escHtml(it.page_path) + '</strong>' + (it.page_title ? ' — ' + escHtml(it.page_title) : '') + '</li>';
      } else if (it.event_type === 'scroll_depth') {
        html += '<li class="event"><span class="tl-time">' + fmtTime(it.ts) + '</span> Scrolled to ' + it.scroll_percent + '% on <strong>' + escHtml(it.page_path) + '</strong></li>';
      } else {
        html += '<li class="event"><span class="tl-time">' + fmtTime(it.ts) + '</span> Clicked ' + (it.element_tag ? '&lt;' + escHtml(it.element_tag) + '&gt;' : 'element') + (it.element_label ? ' "' + escHtml(it.element_label) + '"' : '') + ' on <strong>' + escHtml(it.page_path) + '</strong></li>';
      }
    });
    html += '</ul>';
    if (nextOffset !== null) {
      html += '<div class="sess-detail-load-more"><button type="button" class="btn-load" data-sess-more-sid="' + escHtml(sid) + '" data-sess-more-offset="' + nextOffset + '"><i class="fa-solid fa-arrow-down"></i> Load more activity</button></div>';
    }
    inner.innerHTML = html;

    var moreBtn = inner.querySelector('[data-sess-more-sid]');
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        var offset = parseInt(moreBtn.getAttribute('data-sess-more-offset'), 10);
        moreBtn.disabled = true;
        moreBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Loading…';
        loadSessionDetailPage(sid, inner, offset, items);
      });
    }
  }

  function fmtTime(dtStr) {
    var d = new Date(String(dtStr).replace(' ', 'T'));
    if (isNaN(d.getTime())) return dtStr;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function escHtml(s) { var div = document.createElement('div'); div.textContent = s || ''; return div.innerHTML; }

  /* ══════════════════════════════════════════════════════════
     Global search (username / city / country / page / click label)
  ══════════════════════════════════════════════════════════ */
  function initGlobalSearch() {
    var input = document.getElementById('globalSearch');
    var results = document.getElementById('tbSearchResults');
    var resultsBody = document.getElementById('tbSearchResultsBody');
    var clearBtn = document.getElementById('tbSearchClear');
    if (!input || !results || !resultsBody) return;

    var debounceTimer = null;
    var reqId = 0;

    function showResults() { results.classList.add('show'); }
    function hideResults() { results.classList.remove('show'); }

    function runSearch(q) {
      var myReq = ++reqId;
      resultsBody.innerHTML = '<tr><td class="tb-search-status">Searching…</td></tr>';
      showResults();
      fetch('?ajax=search&q=' + encodeURIComponent(q))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (myReq !== reqId) return;
          if (!d.html || d.count === 0) {
            resultsBody.innerHTML = '<tr><td class="tb-search-status">No matches for "' + escHtml(q) + '"</td></tr>';
            return;
          }
          resultsBody.innerHTML = d.html;
        })
        .catch(function () {
          if (myReq !== reqId) return;
          resultsBody.innerHTML = '<tr><td class="tb-search-status">Search failed — try again.</td></tr>';
        });
    }

    input.addEventListener('input', function () {
      var q = input.value.trim();
      clearBtn.classList.toggle('show', q.length > 0);
      clearTimeout(debounceTimer);
      if (q.length < 2) { hideResults(); return; }
      debounceTimer = setTimeout(function () { runSearch(q); }, 250);
    });
    input.addEventListener('focus', function () { if (input.value.trim().length >= 2) showResults(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.tb-search-wrap')) hideResults();
    });

    window.clearGlobalSearch = function () {
      input.value = '';
      clearBtn.classList.remove('show');
      hideResults();
      input.focus();
    };
  }

  /* ══════════════════════════════════════════════════════════
     Certificate generation modal
  ══════════════════════════════════════════════════════════ */
  var CERT_PERIOD_LABELS = { daily: 'Date', weekly: 'Week starting', monthly: 'Month' };
  var CERT_SAFE_DEFAULTS = ['total_views', 'unique_visitors', 'total_clicks', 'top_country', 'top_device', 'top_continent'];

  window.openCertModal = function () {
    var ov = document.getElementById('certModalOv');
    if (ov) ov.classList.add('open');
    var dateInput = document.getElementById('certPeriodDate');
    if (dateInput && !dateInput.value) {
      var today = new Date();
      dateInput.value = today.toISOString().slice(0, 10);
    }
  };
  window.closeCertModal = function () {
    var ov = document.getElementById('certModalOv');
    if (ov) ov.classList.remove('open');
  };
  window.setCertPeriod = function (period) {
    document.querySelectorAll('.period-tsw').forEach(function (btn) {
      btn.classList.toggle('on', btn.dataset.period === period);
    });
    var hidden = document.getElementById('certPeriodType');
    if (hidden) hidden.value = period;
    var lbl = document.getElementById('certDateLbl');
    if (lbl) lbl.textContent = CERT_PERIOD_LABELS[period] || 'Date';
  };
  window.certCheckAll = function (checked) {
    document.querySelectorAll('#certForm input[name="metrics[]"]').forEach(function (cb) { cb.checked = !!checked; });
  };
  window.certCheckDefault = function () {
    document.querySelectorAll('#certForm input[name="metrics[]"]').forEach(function (cb) {
      cb.checked = CERT_SAFE_DEFAULTS.indexOf(cb.value) !== -1;
    });
  };
  (function bindCertModalOverlayClose() {
    document.addEventListener('click', function (e) {
      var ov = document.getElementById('certModalOv');
      if (ov && e.target === ov) ov.classList.remove('open');
    });
  })();

  /* ══════════════════════════════════════════════════════════
     Init
  ══════════════════════════════════════════════════════════ */
  document.addEventListener('DOMContentLoaded', function () {
    var s = getSettings();
    applyAllSettings(s);
    loadDashLayout();
    initDragDrop();
    drawAllCharts();
    bindTrendInteraction();
    observeChartResize();
    initCountUp();
    initBarFill();
    initNewRowsCheck();
    initGlobalSearch();
    window.addEventListener('resize', scheduleChartRedraw);
  });
})();
