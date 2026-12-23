/* Keryx Assist · service worker. GPL-3.0-or-later.
   Desa l'app sencera la primera vegada que s'obre: després funciona sense connexió i s'obre a l'instant.
   Una versió nova es baixa al fons i no entra fins que es demana o fins que es tanca l'app: mai enmig d'un missatge.
   Les veus descarregades són a IndexedDB i no passen per aquí. El nom de la memòria l'escriu vite.config.ts. */
const MEMORIA = 'assist-0.7.0-3918ea14c9', INICI = './index.html';
const FITXERS = [INICI, './manifest.webmanifest', './icones/icona-192.png', './icones/icona-512.png', './icones/adaptable-192.png', './icones/adaptable-512.png', './icones/apple-touch-icon.png'];

const desada = u => caches.open(MEMORIA).then(m => m.match(u, { ignoreSearch: true }));

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(MEMORIA).then(m => m.addAll(FITXERS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', ev => {
  // El domini és compartit amb altres apps: només s'esborren les memòries d'aquesta.
  ev.waitUntil(caches.keys().then(n => Promise.all(n.filter(k => k.startsWith('assist-') && k !== MEMORIA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', ev => { if (ev.data === 'actualitza') self.skipWaiting(); });

self.addEventListener('fetch', ev => {
  const r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  const inici = r.mode === 'navigate' && [self.registration.scope, new URL(INICI, self.registration.scope).href].includes(u.origin + u.pathname);
  ev.respondWith(desada(inici ? INICI : r).then(x => x ?? fetch(r)));
});
