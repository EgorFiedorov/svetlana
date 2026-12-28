/* Service worker: офлайн-режим и установка подарка на телефон.
   При обновлении файлов увеличьте VERSION. */
const VERSION = 'svetlana-gift-2027-v4';
const INDEX_URL = new URL('./index.html', self.registration.scope).href;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/js/content.js',
  './assets/js/music.js',
  './assets/js/app.js',
  './assets/globe-scene.svg',
  './assets/fonts/cormorant-500-700-cyr.woff2',
  './assets/fonts/cormorant-500-700-lat.woff2',
  './assets/fonts/cormorant-italic-500-600-cyr.woff2',
  './assets/fonts/cormorant-italic-500-600-lat.woff2',
  './assets/fonts/manrope-400-700-cyr.woff2',
  './assets/fonts/manrope-400-700-lat.woff2',
  './assets/fonts/marck-script-cyr.woff2',
  './assets/fonts/marck-script-lat.woff2',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) { return key !== VERSION; }).map(function (key) {
          return caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Навигация: всегда отдаём сохранённую обложку, даже без сети
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(VERSION).then(function (cache) { cache.put(INDEX_URL, copy); });
          return response;
        })
        .catch(function () { return caches.match(INDEX_URL); })
    );
    return;
  }

  // Статика: сначала кэш, затем сеть (и кладём ответ в кэш)
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(VERSION).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
