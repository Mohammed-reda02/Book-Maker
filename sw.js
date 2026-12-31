// Book Maker v2 - offline shell.
// The cache name carries the version: a new release gets a new name, and every older cache is deleted
// on activate so a stale file can never be served after an update. Books live in IndexedDB, never here.
const CACHE = 'book-maker-v3-62';
const FILES = ['./', 'index.html',
  'styles-base.css', 'styles-editor.css', 'styles-reader.css','prototype/fonts/inter.woff2','prototype/fonts/cairo.woff2','prototype/fonts/adlam.woff2',
  'data.js', 'app-core.js', 'app-library.js', 'diagram-flow.js', 'app-editor.js', 'app-reader.js', 'app-io.js', 'app-backup.js',
  'manifest.webmanifest', 'Icon/favicon-32.png', 'Icon/apple-touch-icon.png', 'Icon/icon-192.png', 'Icon/icon-512.png', 'Icon/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // add one by one: one missing file must not fail the whole install
    await Promise.all(FILES.map(f => cache.add(new Request(f, { cache: 'reload' })).catch(() => {})));
    // One-time bootstrap from the currently deployed worker. Later releases wait
    // until the page activates them, as soon as it is safe to reload.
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
  // a page load goes to the network first, so a new version is picked up as soon as the device is online
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put('index.html', res.clone()).catch(() => {});
        return res;
      } catch {
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('index.html')) || Response.error();
      }
    })());
    return;
  }
  // app files come from the cache and are refreshed in the background
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});