// Keeps a good copy of the app on the phone. GitHub Pages sometimes serves a file
// with 0 bytes, and signal on the course is weak: never accept an empty file,
// retry it, and fall back to the last good copy.
const CACHE = 'prietorneo-v1';
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/';
const FILES = [
  './', 'css/style.css',
  'js/app.js', 'js/store.js', 'js/scoring.js', 'js/config.js', 'js/course.js',
  'img/antonio.jpg', 'img/antonio-avatar.jpg', 'img/icon.svg',
  `${SDK}firebase-app.js`, `${SDK}firebase-firestore.js`,
];

async function fetchGood(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const target = new URL(url);
    // A different address skips the broken copy held by the CDN.
    if (i) target.searchParams.set('r', Date.now() + '-' + i);
    const res = await fetch(target, { cache: i ? 'reload' : 'no-cache' });
    if (res.ok && (await res.clone().arrayBuffer()).byteLength) return res;
  }
  throw new Error('No good copy of ' + url);
}

const keyOf = (url) => url.split('?')[0].replace(/index\.html$/, '');

self.addEventListener('install', (ev) => {
  self.skipWaiting();
  ev.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(FILES.map(async (f) => {
    const url = new URL(f, self.location).href;
    await cache.put(url, await fetchGood(url));
  }))));
});

self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (ev) => {
  const url = ev.request.url;
  if (ev.request.method !== 'GET') return;
  if (!url.startsWith(self.registration.scope) && !url.startsWith(SDK)) return;
  const key = keyOf(url);
  const fresh = caches.open(CACHE).then(async (cache) => {
    const res = await fetchGood(url);
    await cache.put(key, res.clone());
    return res;
  });
  ev.waitUntil(fresh.catch(() => {}));
  ev.respondWith((async () => {
    const cached = await caches.match(key);
    if (!cached) return fresh;
    // Network first, but do not wait more than 4 s when there is a copy.
    const slow = new Promise((resolve) => setTimeout(resolve, 4000, cached));
    return Promise.race([fresh.catch(() => cached), slow]);
  })());
});
