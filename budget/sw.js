/* 예본 가계부 — 오프라인 캐시 (stale-while-revalidate)
   앱을 수정해 새로 올릴 때는 아래 CACHE 이름의 v2를 v3, v4…로 올리면 확실히 새 버전으로 바뀝니다. */
const CACHE = 'yebon-budget-v3';
const CORE = ['./', './index.html', './manifest.json', './icon.svg',
              './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(CORE.map((url) => cache.add(url).catch(() => {})));
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;   /* Google 글꼴 등 외부 요청은 건드리지 않음 */
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      const network = fetch(event.request).then((res) => {
        if (res && res.ok) cache.put(event.request, res.clone());
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
