// Service worker: lets the app open instantly and work without a signal.
// Your data is stored on the phone, not here. This file only stores the app's own files.
const CACHE = 'mahmood-app-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './lib/three.module.min.js', './lib/three-mesh-bvh.module.js', './lib/three-gpu-pathtracer.module.js', './lib/Pass.js'];
const PDF_TOOL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)
    // The PDF tool comes from another site. Keep a copy so PDFs can be made without a signal,
    // but do not hold up the update if that site cannot be reached.
    .then(() => fetch(PDF_TOOL, { mode: 'no-cors' }).then((res) => c.put(PDF_TOOL, res)).catch(() => {}))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Show the saved copy straight away, and fetch a fresh copy in the background for next time.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true }) ||
                     (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
      const fresh = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
