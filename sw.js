// 오프라인에서도 열리도록: 먼저 네트워크, 실패하면 저장해 둔 파일
const CACHE = 'ona-v12';
const FILES = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icon.svg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'data/my-batchim.json', 'data/my-batchim.txt',
  'js/store.js', 'js/sound.js', 'js/art.js', 'js/hangul.js', 'js/recognize.js', 'js/math.js', 'js/korean.js', 'js/blocks.js', 'js/friends.js', 'js/easy.js', 'js/pokemon.js', 'js/app.js',
  'data/batchim.json', 'data/pokemon-quiz.json',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // 글꼴(Google Fonts)은 한 번 받으면 저장해 두고 오프라인에서도 쓴다
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    })));
    return;
  }
  // 기록 저장 주소는 저장해 두지 않는다 (늘 서버에 직접)
  if (url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(
    // 늘 서버에 새 파일이 있는지 확인한다 (GitHub Pages가 주는 10분 캐시를 쓰지 않음)
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      // 오프라인: 저장한 파일, 화면 이동이면 첫 화면. 없는 데이터 파일은 그냥 실패로 둔다
      .catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
