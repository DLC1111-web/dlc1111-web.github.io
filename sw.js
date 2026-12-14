const CACHE = 'dlc1111-v10.6';
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;
const FILES = [
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

async function timedFetch(request, ms = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);

  try {
    const response = await fetch(request, {
      cache: 'no-store',
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }

    const copy = response.clone();
    await copy.arrayBuffer();
    return response;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await Promise.all(FILES.map(async file => {
      const url = new URL(file, ROOT).href;

      try {
        const response = await timedFetch(url, 15000);
        await cache.put(url, response);
      } catch (error) {
        const old = await caches.match(url);

        if (old) {
          await cache.put(url, old);
        } else if (url === INDEX) {
          throw error;
        }
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(keys.filter(key =>
      key.startsWith('dlc1111-') && key !== CACHE
    ).map(key => caches.delete(key)));

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' ||
      url.origin !== self.location.origin ||
      request.headers.has('range')) return;

  const home = request.mode === 'navigate' &&
    (url.pathname === new URL(ROOT).pathname ||
     url.pathname === new URL(INDEX).pathname);

  const key = home ? INDEX : request.url;

  if (!home && !FILES.some(file =>
    new URL(file, ROOT).href === key)) return;

  const cachePromise = caches.open(CACHE);

  const fresh = timedFetch(request, 15000);

  event.waitUntil(fresh.then(async response => {
    const cache = await cachePromise;
    await cache.put(key, response.clone());
  }).catch(() => {}));

  event.respondWith((async () => {
    const cache = await cachePromise;
    const cached = await cache.match(key);

    if (!cached) {
      try {
        return await fresh;
      } catch {
        return Response.error();
      }
    }

    try {
      return await Promise.race([
        fresh,
        new Promise(resolve =>
          setTimeout(() => resolve(cached), 3000)
        )
      ]);
    } catch {
      return cached;
    }
  })());
});
