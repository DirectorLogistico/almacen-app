/* Latamks Almacén · guarda la app en el celular para poder abrirla sin señal (v4.28.0).
   - La app (index.html) se pide siempre primero a internet: así cada actualización llega normal.
     Solo si no hay señal se abre la copia guardada.
   - Las librerías (cdnjs, jsdelivr, fuentes) se guardan la primera vez que se usan.
   - Los datos de Supabase NUNCA se guardan aquí: siempre van directo a la base. */
const CACHE = 'latamks-almacen-v4.28.0';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html'])).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x.startsWith('latamks-almacen-') && x !== CACHE).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/supabase\.(co|in|net)$/.test(u.hostname)) return;           // datos: nunca se guardan
  if (r.mode === 'navigate' || u.origin === self.location.origin) {  // la app: internet primero
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
    return;
  }
  if (/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
