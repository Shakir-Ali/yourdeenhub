// Your Deen Hub service worker: lets the site open offline and be installed.
// Pages: network first (so updates show up), falling back to the saved copy.
// Icons, fonts and other files: served from the saved copy and refreshed in the background.
const CACHE = "dh-v3";
const PRECACHE = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/favicon.svg", "/guides/"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function save(req, res) {
  if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => save(req, res)).catch(() => caches.match(req).then((m) => m || caches.match("/index.html"))));
    return;
  }
  if (url.origin === location.origin || FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => save(req, res)).catch(() => cached);
      return cached || net;
    }));
  }
});
