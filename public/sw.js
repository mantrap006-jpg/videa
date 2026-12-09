const CACHE_NAME = "videa-shell-v8";
const OFFLINE_URL = "/offline.html";
const OFFLINE_DOWNLOADS_URL = "/offline-downloads.html";
const APP_ASSETS = ["/favicon.png", "/videa-icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // The offline page is required; app icons are best-effort assets.
      await cache.add(OFFLINE_URL);
      await cache.add(OFFLINE_DOWNLOADS_URL);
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

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        if (url.pathname === "/downloads" || url.pathname === "/downloads/") {
          const downloads = await caches.match(OFFLINE_DOWNLOADS_URL);
          if (downloads) return downloads;
        }
        const offline = await caches.match(OFFLINE_URL);
        return (
          offline ||
          new Response("You are offline. Reconnect to the internet and reload Videa.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          })
        );
      })
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || APP_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      })
    );
  }
});
