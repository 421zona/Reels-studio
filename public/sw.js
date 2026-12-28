/* Reel Studio Service Worker — safe app-shell caching with relative paths for GitHub Pages */
var CACHE_VERSION = 'reel-studio-v4';
var SHELL_CACHE = CACHE_VERSION + '-shell';
var STATIC_CACHE = CACHE_VERSION + '-static';

var APP_SHELL_URLS = [
  './',
  './index.html',
  './manifest.json',
  './offline.html',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon.svg'
];

function isSensitiveOrUncacheable(request) {
  if (!request || request.method !== 'GET') return true;
  if (request.headers && (request.headers.get('authorization') || request.headers.get('Authorization'))) {
    return true;
  }

  var url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return true;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  var host = (url.hostname || '').toLowerCase();
  // Never cache GoatCounter analytics scripts or count pings
  if (
    host === 'gc.zgo.at' ||
    host.indexOf('goatcounter.com') !== -1 ||
    host.indexOf('zgo.at') !== -1
  ) {
    return true;
  }

  if (url.origin !== self.location.origin) return true;

  var pathname = url.pathname.toLowerCase();
  // Never cache sensitive API, auth, token, or dynamic server endpoints
  if (
    pathname.indexOf('/api/') !== -1 ||
    pathname.indexOf('/auth/') !== -1 ||
    pathname.indexOf('/oauth/') !== -1 ||
    pathname.indexOf('/token') !== -1 ||
    pathname.indexOf('/webhook') !== -1
  ) {
    return true;
  }

  var search = url.search.toLowerCase();
  if (
    search.indexOf('token=') !== -1 ||
    search.indexOf('key=') !== -1 ||
    search.indexOf('secret=') !== -1 ||
    search.indexOf('auth=') !== -1
  ) {
    return true;
  }

  return false;
}

function isStaticAssetRequest(request) {
  var dest = request.destination || '';
  if (
    dest === 'script' ||
    dest === 'style' ||
    dest === 'image' ||
    dest === 'font' ||
    dest === 'manifest'
  ) {
    return true;
  }
  try {
    var url = new URL(request.url);
    return /\.(js|mjs|css|png|jpg|jpeg|webp|svg|ico|woff2?|json)$/i.test(url.pathname);
  } catch (_) {
    return false;
  }
}

// Nama bundle ber-hash: /assets/index-BlfqNs46.js -> keluarga /assets/index.js.
// Dipakai untuk membuang bundle lama dari STATIC_CACHE saat bundle baru masuk,
// supaya tiap deploy tidak menumpuk ~650 kB di perangkat pengguna.
function assetFamilyKey(pathname) {
  var match = pathname.match(/^(.*\/)([^\/]*?)-[A-Za-z0-9_-]{8,}(\.[a-z0-9]+)$/i);
  if (!match) return null;
  return match[1] + match[2] + match[3];
}

function pruneOldAssetFamily(cache, requestUrl) {
  var current;
  try {
    current = new URL(requestUrl, self.location.href);
  } catch (_) {
    return Promise.resolve();
  }
  if (current.pathname.indexOf('/assets/') === -1) return Promise.resolve();
  var family = assetFamilyKey(current.pathname);
  if (!family) return Promise.resolve();
  return cache.keys().then(function (keys) {
    return Promise.all(keys.map(function (key) {
      var keyPath;
      try {
        keyPath = new URL(key.url, self.location.href).pathname;
      } catch (_) {
        return null;
      }
      if (keyPath === current.pathname) return null;
      if (assetFamilyKey(keyPath) === family) return cache.delete(key);
      return null;
    }));
  }).catch(function () {});
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(
        APP_SHELL_URLS.map(function (assetUrl) {
          return cache.add(new Request(assetUrl, { cache: 'reload' })).catch(function () {
            return null;
          });
        })
      );
    }).catch(function () {
      return null;
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          // Aplikasi lain di alamat yang sama berbagi Cache Storage: hapus milik sendiri saja.
          if (key.indexOf('reel-studio-') === 0 && key !== SHELL_CACHE && key !== STATIC_CACHE) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (isSensitiveOrUncacheable(request)) return;

  // Navigation requests: network-first so updates arrive immediately, with safe cached/offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            var copy = networkResponse.clone();
            caches.open(SHELL_CACHE).then(function (cache) {
              cache.put('./index.html', copy);
            }).catch(function () {});
          }
          return networkResponse;
        })
        .catch(function () {
          return caches.match('./index.html').then(function (cachedIndex) {
            if (cachedIndex) return cachedIndex;
            return caches.match('./offline.html');
          });
        })
    );
    return;
  }

  // Same-origin static assets: stale-while-revalidate for fast loads + seamless updates
  if (isStaticAssetRequest(request)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(function (cache) {
        return cache.match(request).then(function (cachedResponse) {
          var fetchPromise = fetch(request)
            .then(function (networkResponse) {
              if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
                cache.put(request, networkResponse.clone())
                  .then(function () { return pruneOldAssetFamily(cache, request.url); })
                  .catch(function () {});
              }
              return networkResponse;
            })
            .catch(function () {
              return cachedResponse;
            });

          return cachedResponse || fetchPromise;
        });
      })
    );
  }
});
