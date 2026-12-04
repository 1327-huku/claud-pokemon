const CACHE_NAME = 'litera-gacha-v4';
const APP_ASSETS = [
  './',
  './index.html',
  './app.js',
  './tear.js',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(APP_ASSETS.map(url => cache.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // iOS Safariの<audio>はHTTP Rangeリクエストを使うため、音声ファイルはSWを通さず直接通信させる
  if (url.pathname.toLowerCase().endsWith('.mp3') || event.request.headers.has('range')) {
    return;
  }
  // HTML/JSはネットワーク優先（更新を即座に反映し、オフライン時のみキャッシュ使用）
  event.respondWith(
    fetch(event.request).then(response => {
      if (response && response.status === 200 && response.type === 'basic') {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
