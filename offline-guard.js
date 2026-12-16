/* EduNex Plus ERP - offline guard
   Add once to the ERP page:  <script src="/offline-guard.js" defer></script>
   1) registers /sw.js (offline page when the ERP is opened/refreshed without internet)
   2) shows the same offline screen instantly, on top of the ERP, if the internet drops while it is open.
      The ERP stays loaded underneath, so no work is lost; the screen hides itself when internet returns. */
(function () {
  'use strict';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
  var frame = null, ready = false, wantShow = false, visible = false, probeT = 0, FADE = 450;
  function build() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.id = 'erpOfflineOverlay';
    frame.src = '/offline.html?embedded=1';
    frame.setAttribute('aria-label', 'No internet connection');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:transparent;z-index:2147483600;' +
      'opacity:0;visibility:hidden;pointer-events:none;transition:opacity ' + FADE + 'ms ease';
    frame.addEventListener('load', function () { ready = true; if (wantShow) reveal(); });
    document.body.appendChild(frame);
  }
  function reveal() {
    if (!frame || visible) return;
    visible = true;
    frame.style.visibility = 'visible'; frame.style.pointerEvents = 'auto'; frame.removeAttribute('aria-hidden');
    try { frame.contentWindow.postMessage('erp-shown', location.origin); } catch (e) {}
    void frame.offsetWidth; /* start from opacity 0, then fade in */
    requestAnimationFrame(function () { frame.style.opacity = '1'; });
  }
  function show() { wantShow = true; build(); if (ready) reveal(); }
  function hide() {
    wantShow = false;
    if (!frame || !visible) return;
    visible = false;
    try { frame.contentWindow.postMessage('erp-hidden', location.origin); } catch (e) {}
    frame.style.opacity = '0';
    setTimeout(function () { toastOnline(); }, 150);
    setTimeout(function () { if (!visible && frame) { frame.style.visibility = 'hidden'; frame.style.pointerEvents = 'none'; frame.setAttribute('aria-hidden', 'true'); } }, FADE);
  }
  function toastOnline() { /* ERP's own toast; 'info' type so it is never turned into an action card */
    var tries = 0;
    (function t() { if (typeof window.showToast === 'function') { try { window.showToast('Internet connected.', 'info'); } catch (e) {} } else if (tries++ < 50) setTimeout(t, 200); })();
  }
  if (window.__erpBackOnline) toastOnline(); /* page was refreshed/reopened while offline and has just come back */
  function probe() { /* real check: the browser can say "online" while there is no actual internet */
    return fetch('/?_=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok || r.status < 500; }).catch(function () { return false; });
  }
  function recheck() { clearTimeout(probeT); probe().then(function (ok) { if (ok) hide(); else probeT = setTimeout(recheck, 4000); }); }
  /* Preload the offline screen while online (hidden), so it can fade in instantly with no blank flash when the internet drops. */
  window.addEventListener('load', function () { setTimeout(build, 1500); });
  window.addEventListener('offline', show);
  window.addEventListener('online', recheck);
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'erp-online') hide(); });
  document.addEventListener('DOMContentLoaded', function () { if (navigator.onLine === false) show(); });
})();
