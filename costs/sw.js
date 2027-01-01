/* Keeps the app's own files on the phone so it opens without internet. Data always comes from Supabase. */
const CACHE = 'hotel-costs-v28-gh2';
const SHELL = ['./', './index.html', './plus.js', './plus2.js', './manage.js', './more.js', './check.js', './tabs.js', '../shared/account.js', './train.js', '../shared/train-data.js', '../shared/training.js', '../shared/brick.js', '../shared/linen.js', '../shared/bar.js', '../shared/htheme.js', '../shared/easy.js', '../shared/guard.js', '../shared/am-easy.js', './books.js', './analysis.js', './site-admin.js', '../shared/sitecfg.js', '../shared/delegate.js', '../shared/scan.js', '../shared/datestep.js', '../shared/help.js', '../shared/xlsx.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', '../shared/i18n.js', '../shared/update.js', '../shared/backup.js', '../shared/am.js', '../shared/motion.js', '../shared/fonts.css', '../shared/fonts/barlow-latin-400-normal.woff2', '../shared/fonts/barlow-latin-500-normal.woff2', '../shared/fonts/barlow-latin-600-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-500-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-600-normal.woff2', '../shared/fonts/barlow-semi-condensed-latin-700-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-400-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-600-normal.woff2', '../shared/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2', '../shared/drills.js', '../shared/qr.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('hotel-costs-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (/\.mp4$/.test(u.pathname)) return; /* videos are streamed, never kept */
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
