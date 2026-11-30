const CACHE_NAME = 'alkawthar-materials-v17';
const CORE_ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  var url = event.request.url;
  var isExternal = url.indexOf('firebaseio.com') !== -1 ||
                    url.indexOf('googleapis.com') !== -1 ||
                    url.indexOf('gstatic.com') !== -1 ||
                    url.indexOf('cloudflare.com') !== -1 ||
                    url.indexOf('googleapis.com/css') !== -1 ||
                    url.indexOf('fonts.g') !== -1;

  if (isExternal) {
    event.respondWith(
      fetch(event.request).catch(function () {
        return caches.match(event.request);
      })
    );
    return;
  }

  // Network-first for the app shell (HTML/manifest) so updates show up immediately.
  var isAppShell = event.request.mode === 'navigate' ||
                    url.indexOf('index.html') !== -1 ||
                    url.indexOf('manifest.json') !== -1 ||
                    url.endsWith('/');

  if (isAppShell) {
    event.respondWith(
      fetch(event.request).then(function (response) {
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, response.clone());
        });
        return response;
      }).catch(function () {
        return caches.match(event.request).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // Cache-first for static assets (icons) that rarely change.
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (response) {
        return caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, response.clone());
          return response;
        });
      });
    })
  );
});
