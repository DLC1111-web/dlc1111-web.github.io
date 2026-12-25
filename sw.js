const VERSION = '11.0';
const CACHE = 'dlc1111-v' + VERSION;
const ROOT = self.registration.scope;
const INDEX = new URL('index.html', ROOT).href;
const BUILD_URL = new URL('version.json', ROOT).href;
const WARDROBE = new URL('anime-wardrobe-v4.webp', ROOT).href;
let pending;

async function refresh() {
  if (!pending) {
    pending = (async () => {
      const cache = await caches.open(CACHE);
      const old = await cache.match(INDEX);
      let buildResponse, newBuild;

      try {
        const versionURL = new URL(BUILD_URL);
        versionURL.searchParams.set('dlc-cache', Date.now());

        buildResponse = await fetch(versionURL.href, {
          cache: 'no-store'
        });

        if (buildResponse.ok) {
          newBuild = (await buildResponse.clone().json()).build;
        }
      } catch (_) {}

      if (old && newBuild) {
        const marker = await cache.match(BUILD_URL);

        if (marker && (await marker.json()).build === newBuild) {
          return old;
        }
      }

      if (old && !newBuild) return old;

      const url = new URL(INDEX);
      url.searchParams.set('dlc-cache', VERSION + '-' + Date.now());

      const response = await fetch(url.href, {
        cache: 'no-store'
      });

      if (!response.ok ||
          !response.headers.get('content-type')?.includes('text/html')) {
        throw new Error('Update unavailable');
      }

      try {
        await cache.put(INDEX, response.clone());

        if (newBuild) {
          await cache.put(BUILD_URL, buildResponse.clone());
        }
      } catch (_) {}

      return response;

    })().finally(() => {
      pending = null;
    });
  }

  return (await pending).clone();
}

async function cachedIndex() {
  const cache = await caches.open(CACHE);

  return await cache.match(INDEX) ||
         await caches.match(INDEX) ||
         await caches.match(ROOT);
}

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'DLC_CHECK') {
    event.waitUntil(
      refresh().then(() => {
        event.source?.postMessage({
          type: 'DLC_VERSION',
          version: VERSION
        });
      }).catch(() => {})
    );
  }
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (event.request.method !== 'GET' ||
      url.origin !== self.location.origin) return;

  if (
    event.request.mode === 'navigate' &&
    [
      new URL(ROOT).pathname,
      new URL(INDEX).pathname
    ].includes(url.pathname)
  ) {
    event.respondWith((async () => {
      try {
        return await refresh();
      } catch (_) {
        return await cachedIndex() || Response.error();
      }
    })());

  } else if (
    url.pathname === new URL(WARDROBE).pathname
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);

      try {
        const r = await fetch(event.request, {
          cache: 'no-store'
        });

        if (r.ok) {
          try {
            await cache.put(WARDROBE, r.clone());
          } catch (_) {}

          return r;
        }
      } catch (_) {}

      return await cache.match(WARDROBE) ||
             Response.error();
    })());
  }
});
