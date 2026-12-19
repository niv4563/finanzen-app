/* Offline-Teil der installierbaren PC-/Windows-Version («Finanzen»). Wird von tools/build_www.py erzeugt.
   - speichert NUR die App-Dateien dieser Adresse (Programm, Darstellung, Symbole) – nie deine Daten.
     Deine Finanzdaten liegen wie bisher verschlüsselt im Speicher der App, nicht hier.
   - Anfragen an andere Adressen (Wallet, GitHub, Google, Kurse …) werden nie angefasst oder gespeichert.
   - immer zuerst das Netz: eine neue Version gilt sofort; ohne Internet startet die zuletzt geladene Version. */
const CACHE = __CACHE__;
const SHELL = __SHELL__;
// Zusatzteile (QR-Code, PDF lesen, Texterkennung): werden gleich mitgespeichert, damit sie auch ganz ohne Internet gehen; Fehlen eines Teils stört die Installation nicht
const OPTIONAL = __OPTIONAL__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).then(() => Promise.all(OPTIONAL.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('finanzen-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic' && !/no-store/i.test(res.headers.get('cache-control') || '')) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
