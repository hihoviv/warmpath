// WarmPath service worker. Generated at build time by vite.config.ts; edit sw-template.js, not dist/sw.js.
// App files are saved on install so the app opens with no connection. Weather responses are
// network-first and fall back to the last saved copy.
const VERSION = __VERSION__;
const FILES = __FILES__;
const APP = `warmpath-app-${VERSION}`;
const WEATHER = 'warmpath-weather';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('warmpath-app-') && k !== APP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req, cacheName, fallbackUrl) {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(cacheName)).put(fallbackUrl ?? req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(fallbackUrl ?? req, { ignoreVary: true });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('open-meteo.com')) { e.respondWith(networkFirst(req, WEATHER)); return; }
  if (url.origin !== self.location.origin) return;
  // Pages: try the network so updates arrive, else the saved app shell.
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, APP, new URL('./', self.location).href)); return; }
  // Built files have content hashes in their names, so a saved copy is always correct.
  // ignoreVary: module requests carry an Origin header that a `Vary: Origin` response would otherwise mismatch.
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit ?? fetch(req)));
});
