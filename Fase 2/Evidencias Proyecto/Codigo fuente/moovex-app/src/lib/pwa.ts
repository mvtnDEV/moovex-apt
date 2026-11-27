// Convierte la versión web en una aplicación instalable (PWA): manifiesto, iconos y service worker.
// Los archivos viven en public/ y Expo los copia a la raíz de la exportación.

/** Ruta de un archivo público respetando la carpeta base desde la que se sirve la app (p. ej. "/app"). */
export function rutaPublica(base: string, archivo: string): string {
  return `${base.replace(/\/+$/, "")}/${archivo}`;
}

export function registrarPwa(base: string): void {
  if (typeof document === "undefined" || typeof navigator === "undefined") return;
  const enlazar = (rel: string, archivo: string) => {
    if (document.querySelector(`link[rel="${rel}"]`)) return;
    const link = document.createElement("link");
    link.rel = rel;
    link.href = rutaPublica(base, archivo);
    document.head.appendChild(link);
  };
  enlazar("manifest", "manifest.webmanifest");
  enlazar("apple-touch-icon", "icon-192.png");
  if (!document.querySelector('meta[name="theme-color"]')) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#080c14";
    document.head.appendChild(meta);
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register(rutaPublica(base, "sw.js"), { scope: rutaPublica(base, "") })
      .then(() => navigator.serviceWorker.ready)
      .then((registro) => {
        // Pasados unos segundos ya se cargaron el código y las fuentes: se guardan para abrir sin conexión.
        setTimeout(() => {
          const propios = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(location.origin));
          registro.active?.postMessage({ tipo: "guardar", urls: [location.href, ...propios] });
        }, 4000);
      })
      .catch(() => {
        // Sin service worker (http sin cifrar) la app funciona igual, solo que no queda disponible sin conexión.
      });
  }
}
