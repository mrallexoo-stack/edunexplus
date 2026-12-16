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
  var frame = null, probeT = 0;
  function show() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.id = 'erpOfflineOverlay';
    frame.src = '/offline.html?embedded=1';
    frame.setAttribute('aria-label', 'No internet connection');
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483600;background:#eaf2ff';
    document.body.appendChild(frame);
  }
  function hide() { if (frame) { frame.remove(); frame = null; } }
  function probe() { /* real check: the browser can say "online" while there is no actual internet */
    return fetch('/?_=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok || r.status < 500; }).catch(function () { return false; });
  }
  function recheck() { clearTimeout(probeT); probe().then(function (ok) { if (ok) hide(); else probeT = setTimeout(recheck, 4000); }); }
  window.addEventListener('offline', show);
  window.addEventListener('online', recheck);
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'erp-online') hide(); });
  document.addEventListener('DOMContentLoaded', function () { if (navigator.onLine === false) show(); });
})();
