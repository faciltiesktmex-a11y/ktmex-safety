/* ============================================================
   KTMEX Safety — Service Worker
   Versión de interfaz: 0.15.8

   - Navegación: red primero; la copia guardada solo sirve sin conexión.
   - Archivos de la app: se responde desde caché y se actualiza en segundo plano.
   - El servidor de Apps Script NUNCA se guarda en caché.
   - Al activarse solo borra SUS cachés viejos (prefijo "ktmex-safety-"):
     si este sitio comparte dominio con Facilities en GitHub Pages,
     así no borra la caché de Facilities.
   Cada versión nueva de index.html debe subir el número de CACHE.
   ============================================================ */
const PREFIJO = 'ktmex-safety-';
const CACHE = PREFIJO + 'v27-0.16.0-20261217';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './xlsx-fill.js', './fo015-map.js', './formatos.js', './layout-zonas.js', './tablero.js', './matriz.html', './ejercicios.js', './board.js', './reporte-mensual.js', './auditorias.js', './hiyari.html', './reporte-fondo.jpg', './reporte-ktmex.png', './reporte-ktmex-grande.png', './reporte-safety.png', './layout.png', './cuerpo.jpg',
  './forms/F-SGA-8.1-7.xlsx', './forms/FO-015.xlsx', './forms/FO-014.xlsx', './forms/FO-005.xlsx'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(APP_SHELL.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok ? c.put(u, r) : null).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.indexOf(PREFIJO) === 0 && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.indexOf('script.google.com') >= 0 || url.hostname.indexOf('googleusercontent.com') >= 0) return;
  if (url.origin !== self.location.origin) return;

  // consulta de versión: siempre a la red y sin guardar copia
  if (url.searchParams.has('vcheck')) { event.respondWith(fetch(req, { cache: 'no-store' })); return; }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(r => { if (r && r.ok && !/matriz\.html$/.test(url.pathname)) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); } return r; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // v0.6: los archivos de la app van primero a la red (sin la memoria del navegador) y la copia
  // guardada solo se usa sin conexión. Así una versión nueva nunca queda mezclada con archivos viejos.
  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
