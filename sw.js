const CACHE = 'dlc1111-v3.6';
const ROOT = new URL('./', self.registration.scope).href;
const INDEX = new URL('index.html', ROOT).href;
const ASSETS = ['manifest.json','icon-192.png','icon-512.png'].map(x => new URL(x, ROOT).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(INDEX, {cache:'reload'}));
    await Promise.allSettled(ASSETS.map(url => cache.add(new Request(url, {cache:'reload'}))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    await Promise.all((await caches.keys()).filter(k => k.startsWith('dlc1111-') && k !== CACHE).map(k => caches.delete(k)));
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin || request.headers.has('range')) return;
  const home = request.mode === 'navigate' && (request.url === ROOT || request.url === INDEX);
  if (!home && !ASSETS.includes(request.url)) return;
  const key = home ? INDEX : request.url;
  const cached = caches.open(CACHE).then(cache => cache.match(key)).catch(() => undefined);
  const refresh = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      return await fetch(request, {cache:'no-cache', signal:controller.signal});
    } finally { clearTimeout(timer); }
  })();
  const update = refresh.then(async response => {
    if (response.ok && response.status === 200) {
      const copy = response.clone();
      const cache = await caches.open(CACHE);
      await cache.put(key, copy);
    }
  }).catch(() => {});
  event.waitUntil(update);
  event.respondWith(cached.then(hit => hit || refresh.catch(() => new Response('App tijdelijk offline. Probeer opnieuw.', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}}))));
});
