/* EduNex Plus ERP - offline service worker
   Job: show the offline page instantly when the internet is not available.
   It never caches the ERP itself, so users always get the latest ERP version
   and Google Drive data handling is not touched.
   Change VERSION whenever offline.html changes. */
const VERSION = 'v6';
const CACHE = 'edunex-offline-' + VERSION;
const OFFLINE_URL = '/offline.html';
const NAV_TIMEOUT_MS = 5000; /* waiting for server reply on a very bad network */

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function offlinePage() {
  const cached = await caches.match(OFFLINE_URL);
  return cached || new Response('No internet connection', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

async function handleNavigation(request) {
  /* 1. Browser already knows it is offline: answer immediately, no waiting. */
  if (self.navigator && self.navigator.onLine === false) return offlinePage();
  /* 2. Otherwise try the network, but never wait longer than NAV_TIMEOUT_MS for the reply. */
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NAV_TIMEOUT_MS);
  try {
    const res = await fetch(request, { signal: ctrl.signal });
    clearTimeout(timer);
    return res;
  } catch (e) {
    clearTimeout(timer);
    return offlinePage();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return; /* API / Google Drive / images go straight to the network */
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === OFFLINE_URL) { event.respondWith(offlinePage()); return; }
  event.respondWith(handleNavigation(req));
});
