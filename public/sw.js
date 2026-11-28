// 서비스워커. 수정할 때마다 CACHE 이름의 버전을 version.js와 함께 올린다.
const CACHE = 'dino-hunter-v0.1.10';

// 앱 실행에 필요한 전체 파일(쿼리 없는 상대경로). 실제 파일과 일치해야 한다.
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/main.js',
  './js/config.js',
  './js/core/version.js',
  './js/core/pwa.js',
  './js/core/loop.js',
  './js/core/input.js',
  './js/core/screen.js',
  './js/core/camera.js',
  './js/core/storage.js',
  './js/core/audio.js',
  './js/logic/player.js',
  './js/logic/level.js',
  './js/logic/collision.js',
  './js/logic/game.js',
  './js/logic/enemy.js',
  './js/logic/score.js',
  './js/logic/item.js',
  './js/logic/trap.js',
  './js/logic/boss.js',
  './js/logic/screens.js',
  './js/levels/index.js',
  './js/levels/stage1.js',
  './js/levels/stage2.js',
  './js/levels/stage3.js',
  './js/render/draw.js',
  './js/render/background.js',
  './js/render/world.js',
  './js/render/entities.js',
  './js/render/sprites.js',
  './js/render/sprite-data.js',
  './js/render/animation.js',
  './js/render/boss.js',
  './js/render/screens.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

const isStatic = (url) => /\/icons\/|\/manifest\.webmanifest$/.test(url.pathname);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isStatic(url)) {
    // 아이콘·manifest: cache-first
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req))
    );
    return;
  }

  // 코드 자산(HTML/CSS/JS): network-first, 실패 시 캐시(?v= 쿼리는 무시하고 매칭)
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
