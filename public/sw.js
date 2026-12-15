const CACHE_NAME = "videa-shell-v10";
const OFFLINE_URL = "/offline.html";
const APP_ASSETS = ["/favicon.png", "/videa-icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.add(OFFLINE_URL);
      await Promise.allSettled(APP_ASSETS.map((url) => cache.add(url)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("videa-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Always fetch pages from the network so sign-in, creator tools and catalogues
  // stay current. The offline document is only a fallback when disconnected.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match(OFFLINE_URL);
        return offline || new Response(
          "You're offline. Reconnect to the internet and reload Videa.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      })
    );
    return;
  }

  // Cache only immutable Next.js build assets and the small app icon set.
  // Never cache API responses, user data, YouTube streams or movie pages.
  const isBuildAsset = url.pathname.startsWith("/_next/static/");
  const isAppAsset = APP_ASSETS.includes(url.pathname);
  if (!isBuildAsset && !isAppAsset) return;

  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
  );
});
