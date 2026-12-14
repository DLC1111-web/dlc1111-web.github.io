const CACHE = 'dlc1111-v10.7';
const INDEX = new URL('index.html', self.registration.scope).href;
const ROOT = self.registration.scope;
let pending;

async function refresh() {
  if (pending) return pending;

  pending = (async () => {
    const cache = await caches.open(CACHE);
    const old = await cache.match(INDEX);
    const headers = new Headers();

    if (old?.headers.get('ETag')) {
      headers.set('If-None-Match', old.headers.get('ETag'));
    } else if (old?.headers.get('Last-Modified')) {
      headers.set('If-Modified-Since', old.headers.get('Last-Modified'));
    }

    const r = await fetch(INDEX, {
      cache: 'no-store',
      headers
    });

    if (r.status === 304) return false;

    if (!r.ok || !r.headers.get('content-type')?.includes('text/html')) {
      throw Error('Update unavailable');
    }

    const body = await r.clone().text();

    if (old && body === await old.text()) return false;

    await cache.put(INDEX, r);
    return true;
  })().finally(() => {
    pending = null;
  });

  return pending;
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const old = await caches.match(INDEX) ||
                await caches.match(ROOT);

    if (old) await cache.put(INDEX, old);
    else await refresh();

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('message', e => {
  if (e.data?.type === 'DLC_CHECK') {
    e.waitUntil(refresh().then(() =>
      e.source?.postMessage({
        type: 'DLC_VERSION',
        version: '10.7'
      })
    ).catch(() => {}));
  }
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);

  if (e.request.method !== 'GET' ||
      e.request.mode !== 'navigate' ||
      u.origin !== self.location.origin ||
      ![new URL(ROOT).pathname,
        new URL(INDEX).pathname].includes(u.pathname)) return;

  const work = refresh();

  e.waitUntil(work.catch(() => {}));

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(INDEX);

    if (hit) return hit;

    await work;
    return await cache.match(INDEX) || Response.error();
  })());
});
