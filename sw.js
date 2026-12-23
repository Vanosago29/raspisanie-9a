// Service worker виджета расписания 9А.
// Нужен, чтобы виджет открывался как приложение с домашнего экрана и работал
// без интернета. index.html и changes.js всегда сначала берутся из сети
// (свежие данные), а при отсутствии сети — из кэша.
const CACHE = "raspisanie-9a-v1";
const SHELL = [
  "./",
  "./index.html",
  "./changes.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isFresh = req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/changes.js") ||
    url.pathname.endsWith("/manifest.webmanifest");

  if (isFresh) {
    // network-first: обновления с сайта видны сразу, офлайн — берём кэш
    const cacheKey = url.pathname.endsWith("/changes.js") ? "./changes.js" : req;
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE).then((c) => c.put(cacheKey, copy));
          }
          return resp;
        })
        .catch(() =>
          caches.match(cacheKey, { ignoreSearch: true })
            .then((r) => r || caches.match("./index.html"))
        )
    );
    return;
  }

  // остальное (иконки и т. п.) — из кэша, при промахе из сети
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req))
  );
});
