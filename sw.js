/* Offline shell for the ALT hunt club app. Bump CACHE when you change index.html. */
const CACHE = "althc-v3";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // The app page itself: try the network first so fixes reach phones right away; fall back to the saved copy when offline
  if (u.origin === location.origin && (e.request.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith("/index.html"))) {
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html"))));
    return;
  }
  // Firebase SDK from gstatic and our other files: cache first, then network
  if (u.origin === location.origin || u.hostname === "www.gstatic.com") {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; })));
    return;
  }
  // Weather and Firestore traffic: network only (the app caches weather itself; Firestore has its own offline store)
});
