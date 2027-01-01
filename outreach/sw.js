/* Keeps the outreach screens on the device so they open without internet. Data always comes from Supabase. */
const CACHE = 'hotel-outreach-v21-gh2';
const SHELL = ['./', './index.html', './admin.html', './review.html', './rules.html', '../shared/brick.js', './linen.html', '../shared/linen.js', '../shared/rules.js', './common.js', './lobby-plus.js', './admin-plus.js', './videos.js', '../shared/sitecfg.js', '../shared/qr.js', './style.css', './manifest.webmanifest', './icon-192.png', './icon-512.png', '../shared/i18n.js', '../shared/am.js', '../shared/am-easy.js', '../shared/motion.js', '../shared/guard.js', '../shared/fonts.css', '../shared/fonts/barlow-latin-400-normal.woff2', '../shared/fonts/barlow-latin-500-normal.woff2', '../shared/fonts/barlow-latin-600-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-500-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-600-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-700-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-400-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-600-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('hotel-outreach-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (/\.mp4$/.test(u.pathname)) return; /* videos are streamed, never kept */
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
