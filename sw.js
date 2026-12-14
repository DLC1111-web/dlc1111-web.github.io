const CACHE = 'dlc1111-v10.5';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const INDEX = new URL('./index.html', self.registration.scope).href;
const ROOT = self.registration.scope;

async function timedFetch(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    return await fetch(request, {
      cache: 'reload',
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.slice(1).map(async file => {
      const url = new URL(file, ROOT).href;
      try {
        const response = await timedFetch(url);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await cache.put(url, response);
      } catch (error) {
        const old = await caches.match(url);
        if (old) await cache.put(url, old);
        else if (url === INDEX) throw error;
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

  if (!home && !FILES.slice(1).some(file =>
    new URL(file, ROOT).href === key)) return;

  const cached = caches.open(CACHE)
    .then(cache => cache.match(key))
    .catch(() => undefined);

  const fresh = timedFetch(request).then(response => {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response;
  });

  const update = fresh.then(response =>
    caches.open(CACHE).then(cache =>
      cache.put(key, response.clone())
    )
  ).catch(() => {});

  event.waitUntil(update);

  event.respondWith((async () => {
    const hit = await cached;
    if (hit) return hit;
    try {
      return await fresh;
    } catch {
      return Response.error();
    }
  })());
});
