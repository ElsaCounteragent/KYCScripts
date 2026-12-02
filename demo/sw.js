/* Latency service worker: delays /api/* responses so waitForNetworkIdle has real in-flight work.
 * Works on localhost and on GitHub Pages. Delay is carried in the request's ?delay= param. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (event) {
  var url;
  try { url = new URL(event.request.url); } catch (e) { return; }
  if (url.pathname.indexOf('/api/') === -1) { return; }
  var delay = parseInt(url.searchParams.get('delay') || '0', 10);
  if (!delay || delay < 1) { return; }
  if (delay > 8000) { delay = 8000; }
  event.respondWith((async function () {
    await new Promise(function (r) { setTimeout(r, delay); });
    return fetch(event.request);
  })());
});