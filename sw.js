const CACHE_NAME = 'litera-gacha-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/app.js',
  '/tear.js',
  '/manifest.json',
  
  // 必須画像
  '/被写体.png',
  '/D8A01BF8-3749-401D-B9E8-57EA44EDFF6A.png',
  
  // BGM
  '/うどんスープジャズ.mp3',
  '/うどんスープw.mp3',
  '/うどんスープ 2.mp3',
  
  // SE (タップ音)
  '/決定ボタンを押す9.mp3',
  '/決定ボタンを押す19.mp3',
  '/決定ボタンを押す23.mp3',
  '/決定ボタンを押す35.mp3',
  '/決定ボタンを押す41.mp3',
  '/決定ボタンを押す44.mp3',
  
  // SE (演出音)
  '/レアアイテムゲット.mp3',
  '/不気味な出現③.mp3',
  '/Horror_Accent14-1.mp3',
  '/Onoma-Impact20-1(Light).mp3',
  '/Onoma-Impact20-2(Heavy).mp3',
  '/Onoma-Impact20-3(Light).mp3',
  '/Onoma-Impact20-4(Heavy).mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // 必須ではないアセットもあるため、個別にキャッシュして失敗を許容する
      return Promise.all(
        ASSETS.map(url => {
          return cache.add(encodeURI(url)).catch(err => console.warn('Cache fail:', url));
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    caches.match(event.request).then(cached => {
      // キャッシュがあれば返す、なければネットワークへ（取得できたらキャッシュに追加）
      return cached || fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });
        return response;
      }).catch(() => {
        // オフラインでキャッシュもない場合のフォールバック（無視）
      });
    })
  );
});
