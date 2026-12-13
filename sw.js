const CACHE = 'dlc1111-v3.5';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(url =>
      new Request(url, { cache: 'reload' })
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key =>
        key.startsWith('dlc1111-') && key !== CACHE
      ).map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET' ||
      new URL(request.url).origin !== self.location.origin) return;

  if (request.headers.has('range')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request, {
        cache: 'no-cache'
      });

      if (response.ok && response.status === 200) {
        if (request.mode === 'navigate') {
          await cache.put('./index.html', response.clone());
        } else if (FILES.some(file =>
          new URL(file, self.registration.scope).href === request.url
        )) {
          await cache.put(request, response.clone());
        }
      }

      return response;
    } catch {
      return await cache.match(request) ||
        (request.mode === 'navigate'
          ? await cache.match('./index.html')
          : null) ||
        Response.error();
    }
  })());
});
