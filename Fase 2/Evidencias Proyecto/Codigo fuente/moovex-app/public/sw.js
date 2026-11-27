// Service worker de Moovex: primero la red (para no servir versiones antiguas) y, sin conexión, la copia guardada.
const CACHE = "moovex-app-v1";

self.addEventListener("install", () => self.skipWaiting());

// La primera visita se carga antes de que exista el service worker: la página avisa qué usó y aquí se guarda.
self.addEventListener("message", (event) => {
  if (event.data?.tipo !== "guardar") return;
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(event.data.urls.map((url) => c.add(url).catch(() => {})))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const peticion = event.request;
  if (peticion.method !== "GET" || new URL(peticion.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(peticion)
      .then((respuesta) => {
        if (respuesta.ok) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((c) => c.put(peticion, copia));
        }
        return respuesta;
      })
      .catch(async () => {
        const guardada = await caches.match(peticion);
        if (guardada) return guardada;
        if (peticion.mode === "navigate") {
          const inicio = await caches.match(self.registration.scope);
          if (inicio) return inicio;
        }
        return Response.error();
      })
  );
});
