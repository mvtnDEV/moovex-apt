/** Escena de captura (?escena=<nombre>): la app muestra datos de ejemplo fijos en vez del registro compartido. Solo en web. */
export function escenaDeUrl(): string | null {
  // En React Native no existe `document`; así no hace falta importar react-native (y las pruebas pueden cargar este archivo).
  if (typeof window === "undefined" || typeof document === "undefined" || !window.location) return null;
  return new URLSearchParams(window.location.search).get("escena");
}
