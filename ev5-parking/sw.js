/* EV5 주차 앱 전용 서비스 워커 — 지하 주차장처럼 신호가 약한 곳에서도 바로 열리게 */
// v4 (2026-12-10) — GitHub Pages(/yebon-apps/ev5-parking/) 하위 경로에서도 동작하도록 범위 기준으로 바꿈
const CACHE = 'ev5-parking-v4';
// 이 워커가 맡는 폴더(예: /yebon-apps/ev5-parking/) — 절대 경로를 박지 않고 스스로 계산한다
const SCOPE = new URL(self.registration.scope).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './room_1f.webp',
  './room_b1.webp',
  './room_b2.webp',
  './room_side.webp',
  './thumb_room_1f.webp',
  './thumb_room_b1.webp',
  './thumb_room_b2.webp',
  './thumb_room_side.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k.indexOf('ev5-parking') === 0).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0) return;

  // 페이지(HTML)는 네트워크 우선 → 새 버전이 바로 보이고, 오프라인이면 캐시
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // 이미지·아이콘은 캐시를 먼저 보여 주고, 뒤에서 최신 파일로 조용히 갱신 (stale-while-revalidate)
  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req).then(hit => {
        const network = fetch(req)
          .then(res => {
            if (res && res.status === 200) cache.put(req, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => hit);
        return hit || network;
      })
    )
  );
});
