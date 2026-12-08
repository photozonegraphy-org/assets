/*! pzg-env.js - device details sent with sign-in and sign-up forms (disclosed in the Privacy Policy).
 *  Fills <input type="hidden" name="pzg_env"> just before a form is sent and exposes window.PZGEnv.json()
 *  for scripts that build their own request (the sign-in popup). Nothing here is stored in the browser.
 *  Battery details only exist in Chromium browsers; other browsers simply leave them out. */
(function () {
  'use strict';
  if (window.PZGEnv) return;

  var bat = { bat: -1, chg: -1 };

  function readBattery(b) {
    try {
      bat.bat = Math.round(b.level * 100);
      bat.chg = b.charging ? 1 : 0;
    } catch (e) {}
  }
  try {
    if (navigator.getBattery) {
      navigator.getBattery().then(function (b) {
        readBattery(b);
        b.addEventListener('levelchange', function () { readBattery(b); });
        b.addEventListener('chargingchange', function () { readBattery(b); });
      }).catch(function () {});
    }
  } catch (e) {}

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function localTime() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function get() {
    var n = navigator, s = window.screen || {}, c = n.connection || n.mozConnection || n.webkitConnection || {};
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var dark = 0;
    try { dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0; } catch (e) {}
    return {
      sw: s.width || 0, sh: s.height || 0, dpr: window.devicePixelRatio || 1,
      lang: n.language || '', tz: tz, tzo: new Date().getTimezoneOffset(), lt: localTime(),
      plat: (n.userAgentData && n.userAgentData.platform) || n.platform || '',
      mem: n.deviceMemory || 0, cores: n.hardwareConcurrency || 0,
      touch: n.maxTouchPoints || 0,
      cnet: c.effectiveType || '', dl: c.downlink || '', rtt: c.rtt || '', sd: c.saveData ? 1 : 0, ctype: c.type || '',
      bat: bat.bat, chg: bat.chg,
      ref: (document.referrer || '').slice(0, 120),
      dark: dark, wd: n.webdriver ? 1 : 0, ck: n.cookieEnabled ? 1 : 0
    };
  }

  function json() { try { return JSON.stringify(get()); } catch (e) { return ''; } }

  function fill(form) {
    var f = (form || document).querySelectorAll ? (form || document).querySelectorAll('input[name="pzg_env"]') : [];
    for (var i = 0; i < f.length; i++) f[i].value = json();
  }

  document.addEventListener('submit', function (e) { fill(e.target && e.target.querySelectorAll ? e.target : null); }, true);
  document.addEventListener('DOMContentLoaded', function () { fill(null); });

  window.PZGEnv = { get: get, json: json, fill: fill };
})();
