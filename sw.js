// Book Maker v2 - offline shell.
// Cache Storage is the offline fallback. Online requests prefer the deployed release.
// Books live in IndexedDB and are never stored in or deleted with this cache.
const CACHE = 'book-maker-v3-68';
const FILES = ['./', 'index.html',
  'styles-base.css', 'styles-editor.css', 'styles-reader.css','prototype/fonts/inter.woff2','prototype/fonts/cairo.woff2','prototype/fonts/adlam.woff2',
  'data.js', 'app-core.js', 'app-library.js', 'diagram-flow.js', 'app-editor.js', 'app-reader.js', 'app-io.js', 'app-backup.js',
  'manifest.webmanifest', 'Icon/favicon-32.png', 'Icon/apple-touch-icon.png', 'Icon/icon-192.png', 'Icon/icon-512.png', 'Icon/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Pre-cache the complete app shell for offline use. A missing optional asset
    // must not prevent the new worker from installing.
    await Promise.all(FILES.map(f => cache.add(new Request(f, { cache: 'reload' })).catch(() => {})));
    // Keep the existing one-time bootstrap behavior. Normal releases wait for
    // the page to confirm that it is safe to activate and reload.
    const previousCaches = await caches.keys();
    if (previousCaches.includes('book-maker-v3-23')) await self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // HTML: use the live deployment whenever online; use the cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res.ok) await cache.put('index.html', res.clone()).catch(() => {});
        return res;
      } catch {
        return (await cache.match(req, { ignoreSearch: true }))
          || (await cache.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  // Network First prevents stale JS/CSS from winning after a deployment.
  // no-store bypasses the browser HTTP cache; Cache Storage remains the
  // explicit offline fallback. This also keeps diagram-flow.js and
  // app-editor.js on the same deployed release during an online page load.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res.ok) await cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch {
      return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
  })());
});
