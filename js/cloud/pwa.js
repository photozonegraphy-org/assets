/* PhotoZone Cloud — install as an app. */
(function () {
'use strict';
let prompt = null;
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
window.addEventListener('appinstalled', () => { prompt = null; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/cloud/sw.php', { scope: '/cloud' }).catch(() => {});

async function install() {
  if (prompt) { const p = prompt; prompt = null; p.prompt(); await p.userChoice; return; }
  const how = isIos()
    ? 'In Safari, tap the Share button, then choose "Add to Home Screen".'
    : 'Open your browser menu and choose "Install app" or "Add to Home screen". If you do not see it, the app may already be installed, or this browser does not support installing.';
  await window.PZC.confirm(how, { title: 'Install PhotoZone Cloud', ok: 'OK' });
}
window.PZCPwa = { install, installed };
})();
