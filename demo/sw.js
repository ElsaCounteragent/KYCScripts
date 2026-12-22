'use strict';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.pathname.indexOf('/api/') === -1) return;   // passthrough — no respondWith, no cache
  var delay = parseInt(url.searchParams.get('delay') || '600', 10);
  if (!isFinite(delay) || delay < 0) delay = 0;
  event.respondWith(new Promise(function (resolve) {
    setTimeout(function () { resolve(fetch(event.request)); }, delay);
  }));
});