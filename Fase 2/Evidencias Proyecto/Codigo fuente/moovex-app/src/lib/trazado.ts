// Trazado por calles de la ruta de una zona. Lo calcula el panel (moovex-demo/src/lib/trazado.ts) con Mapbox
// y lo guarda en localStorage; como panel y app comparten origen, aquí solo se lee. Sin trazado guardado
// la app muestra el mapa esquemático.

export interface Tramo {
  km: number;
  min: number;
  /** Puntos del trazado, [lng, lat] */
  geo: [number, number][];
}

export interface Trazado {
  /** Un tramo por parada más el regreso a la bodega */
  legs: Tramo[];
  fuente: "mapbox" | "estimado";
}

/** Misma clave que usa el panel al guardar. */
export const claveTrazado = (zone: string, ids: string[]) => `moovex-trazado:${zone}:${ids.join(",")}`;

export function leerTrazadoGuardado(zone: string, ids: string[]): Trazado | null {
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(claveTrazado(zone, ids));
    return raw ? (JSON.parse(raw) as Trazado) : null;
  } catch {
    return null;
  }
}
