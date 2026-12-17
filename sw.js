const root = new URL("./", self.location.href);
const cachePrefix = `nextmove:${root.pathname}:`;
const cacheName = `${cachePrefix}v2`;
const index = new URL("index.html", root);
const assets = [
  root.href,
  new URL("manifest.webmanifest", root).href,
  new URL("assets/icons/nextmove-192.png", root).href,
  new URL("assets/icons/nextmove-512.png", root).href
];

self.addEventListener("install", (event) => {
  const requests = assets.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(requests)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const appPage = request.mode === "navigate" &&
    url.origin === root.origin &&
    (url.pathname === root.pathname || url.pathname === index.pathname);
  if (!appPage && !assets.includes(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(appPage ? root.href : request);
    return cached || fetch(request);
  })());
});
