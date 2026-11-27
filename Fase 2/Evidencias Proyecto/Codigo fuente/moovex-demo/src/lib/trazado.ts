import { HUB_LATLNG } from "./geo";
import { kmCalle } from "./optimizador";

export interface Tramo {
  km: number;
  min: number;
  /** Puntos del trazado, [lng, lat] */
  geo: [number, number][];
}

export interface Trazado {
  /** Un tramo por parada (bodega → 1, 1 → 2, …) más el regreso a la bodega */
  legs: Tramo[];
  /** "mapbox": por calles reales; "estimado": líneas rectas con km estimados */
  fuente: "mapbox" | "estimado";
}

export interface ParadaGeo {
  id: string;
  lat: number;
  lng: number;
}

/** Manejo urbano en Santiago: ~28 km/h de promedio. */
export const KM_POR_HORA = 28;
export const minutosDeManejo = (km: number) => Math.round((km / KM_POR_HORA) * 60);

/** Directions admite hasta 25 puntos por consulta: las rutas más largas se piden por tramos encadenados. */
const MAX_PUNTOS_MAPBOX = 25;

type LegMapbox = { distance: number; duration: number; steps: { geometry: { coordinates: number[][] } }[] };

/** Consultas en curso por clave: dos pantallas que piden la misma ruta a la vez comparten una sola llamada. */
const enCurso = new Map<string, Promise<Trazado>>();

/** Trazado sin internet: línea recta entre paradas y km estimados por calle. */
export function trazadoEstimado(paradas: ParadaGeo[]): Trazado {
  if (paradas.length === 0) return { legs: [], fuente: "estimado" };
  const puntos = [HUB_LATLNG, ...paradas, HUB_LATLNG];
  const legs: Tramo[] = [];
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1];
    const b = puntos[i];
    const km = kmCalle(a, b);
    legs.push({ km, min: minutosDeManejo(km), geo: [[a.lng, a.lat], [b.lng, b.lat]] });
  }
  return { legs, fuente: "estimado" };
}

function leerCache(clave: string): Trazado | null {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? (JSON.parse(raw) as Trazado) : null;
  } catch {
    return null;
  }
}

/** Deja solo el último trazado de cada zona: cada plan nuevo trae geometría pesada y localStorage es chico. */
function guardarCache(zone: string, clave: string, t: Trazado) {
  try {
    const prefijo = `moovex-trazado:${zone}:`;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefijo) && k !== clave) localStorage.removeItem(k);
    }
    localStorage.setItem(clave, JSON.stringify(t));
  } catch {
    // sin localStorage o sin espacio: se pide de nuevo la próxima vez
  }
}

const r5 = (n: number) => Math.round(n * 1e5) / 1e5;

/**
 * Ventanas [desde, hasta] (índices inclusivos) sobre la lista de puntos de la ruta, de a lo más 25 puntos cada una.
 * Cada ventana empieza donde terminó la anterior, así los tramos quedan encadenados sin huecos.
 */
export function ventanasRuta(puntos: number): [number, number][] {
  const v: [number, number][] = [];
  for (let desde = 0; desde < puntos - 1; ) {
    const hasta = Math.min(desde + MAX_PUNTOS_MAPBOX - 1, puntos - 1);
    v.push([desde, hasta]);
    desde = hasta;
  }
  return v;
}

async function pedirTramos(puntos: { lat: number; lng: number }[], token: string, fetchFn: typeof fetch): Promise<LegMapbox[]> {
  const coords = puntos.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
  const res = await fetchFn(`https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?geometries=geojson&overview=full&steps=true&access_token=${token}`);
  const json = await res.json();
  const legs = json?.routes?.[0]?.legs;
  if (!res.ok || json.code !== "Ok" || !Array.isArray(legs) || legs.length !== puntos.length - 1) throw new Error("Respuesta de Mapbox no válida");
  return legs as LegMapbox[];
}

/**
 * Trazado por calles de la ruta de una zona (bodega → paradas en orden → bodega) con Mapbox Directions.
 * Las rutas de más de 23 paradas se piden en varias consultas encadenadas, así ninguna zona queda sin trazado real.
 * El resultado se guarda en caché por zona y orden de paradas. Sin token o sin red devuelve el trazado estimado,
 * así la pantalla nunca queda sin ruta.
 */
export function trazadoZona(zone: string, paradas: ParadaGeo[], fetchFn: typeof fetch = fetch): Promise<Trazado> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (paradas.length === 0 || !token) return Promise.resolve(trazadoEstimado(paradas));

  const clave = `moovex-trazado:${zone}:${paradas.map((p) => p.id).join(",")}`;
  const guardado = leerCache(clave);
  if (guardado && guardado.legs.length === paradas.length + 1) return Promise.resolve(guardado);

  const previa = enCurso.get(clave);
  if (previa) return previa;
  const nueva = (async (): Promise<Trazado> => {
    try {
      const puntos = [HUB_LATLNG, ...paradas, HUB_LATLNG];
      const tandas = await Promise.all(ventanasRuta(puntos.length).map(([a, b]) => pedirTramos(puntos.slice(a, b + 1), token, fetchFn)));
      const legs = tandas.flat();
      if (legs.length !== paradas.length + 1) throw new Error("Tramos incompletos");
      const trazado: Trazado = {
        fuente: "mapbox",
        legs: legs.map((leg) => ({
          km: +(leg.distance / 1000).toFixed(2),
          min: +(leg.duration / 60).toFixed(1),
          geo: leg.steps.flatMap((s) => s.geometry.coordinates).map(([x, y]) => [r5(x), r5(y)] as [number, number]),
        })),
      };
      guardarCache(zone, clave, trazado);
      return trazado;
    } catch {
      return trazadoEstimado(paradas);
    } finally {
      enCurso.delete(clave);
    }
  })();
  enCurso.set(clave, nueva);
  return nueva;
}
