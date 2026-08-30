const CACHE_NAME = "gsar-sounds-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/catalog.js",
  "./assets/img/logo-gsar.jpg",
  "./assets/img/gsar-sounds-qr.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  const shouldPreferNetwork = (
    event.request.mode === "navigate"
    || url.pathname.endsWith("/index.html")
    || url.pathname.endsWith("/assets/catalog.js")
    || url.pathname.endsWith("/manifest.webmanifest")
    || url.pathname.endsWith("/sw.js")
  );

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      if (shouldPreferNetwork) {
        try {
          const response = await fetch(event.request);
          if (response.ok && url.origin === self.location.origin) {
            cache.put(event.request, response.clone());
          }
          return response;
        } catch {
          return (await caches.match(event.request)) || Response.error();
        }
      }

      const cached = await caches.match(event.request);
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (response.ok && new URL(event.request.url).origin === self.location.origin) {
          cache.put(event.request, response.clone());
        }
        return response;
      });
    })
  );
});
