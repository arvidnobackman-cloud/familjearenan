// sw.js – sparar appens filer i mobilen (bara när den ligger på en https-adress).
// Själva spelandet kräver internet, eftersom mobilerna pratar med varandra.
const NAMN = 'arenan-1';
const FILER = ['./', 'index.html', 'natet.js', 'grenar.js', 'snobollar.js', 'manifest.json', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAMN).then(c => c.addAll(FILER))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NAMN).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(svar => { const kopia = svar.clone(); caches.open(NAMN).then(c => c.put(e.request, kopia)); return svar; })
      .catch(() => caches.match(e.request))
  );
});
