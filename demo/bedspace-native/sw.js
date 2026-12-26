/* Bed-space manager — app-shell service worker.
   Makes the page installable: «Add to Home Screen» opens it standalone,
   full-screen, with no browser chrome. The page itself is always fetched
   network-first, so the owner never runs a stale build; static assets
   (self-hosted fonts, the logo, the app icons) are cache-first because
   their file names are content-hashed and never change. Demo data lives
   in page memory only and is never cached. */
var CACHE = 'bedspace-native-v1';
var SCOPE = self.registration.scope;
var SHELL = [
  SCOPE,
  SCOPE + 'manifest.webmanifest',
  SCOPE + 'assets/icon-192.png',
  SCOPE + 'assets/icon-512.png',
  SCOPE + 'assets/icon-maskable-512.png',
  SCOPE + 'assets/apple-touch-icon.png',
  SCOPE + 'assets/img-294ae2ff50.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  /* Page loads: network first, cache as offline fallback. */
  if (e.request.mode === 'navigate' || url.pathname === new URL(SCOPE).pathname) {
    e.respondWith(
      fetch(e.request)
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(SCOPE, copy); });
          return res;
        })
        .catch(function () { return caches.match(SCOPE); })
    );
    return;
  }

  /* Everything else (fonts, images, manifest): cache first. */
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      });
    })
  );
});
