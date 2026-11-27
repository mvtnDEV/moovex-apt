import { comunaLatLng, comunaPos, HUB, HUB_LATLNG } from "./geo";
import { generateIntake, generateOrders, STORES } from "./mock";
import type { Order } from "./types";
import { optimizeRoute, orderStops, tourKm } from "../lib/route";
import rutaRealJson from "./fixtures-ruta.json";
import { ZONA_CONDUCTOR, ZONE_OF } from "./zonas";
import type { Stop } from "./dataset";

// DATOS DE EJEMPLO: solo para capturas (?escena=) y pruebas. La app real arranca vacía (state/pedidos.ts).
// Pedidos del panel (misma semilla que moovex-demo: #958537, #689914, …)
export const PANEL_ORDERS: Order[] = generateOrders();

// Bodega: lo que está por recibir hoy = pendientes del panel + lote de ingreso
export const BODEGA_ORDERS: Order[] = [
  ...PANEL_ORDERS.filter((o) => o.status === "PENDING"),
  ...generateIntake(18),
];

export const BULTOS_ESPERADOS = BODEGA_ORDERS.reduce((n, o) => n + o.packageCount, 0);

// Conductor: pedidos en camino de hoy de su zona, ordenados como ruta desde la bodega

function jitter(id: string, eje: number) {
  let h = eje * 7919;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * 46;
}

const enCamino = PANEL_ORDERS.filter((o) => o.status === "IN_TRANSIT" && ZONE_OF[o.addressComuna] === ZONA_CONDUCTOR);

// Las paradas se ubican por la comuna del pedido, con un desvío fijo para que no se encimen.
// El mapa esquemático mide ~0,04 km por unidad: el mismo desvío se pasa a grados.
const GRADOS_LAT_POR_UNIDAD = 0.04 / 111;
const GRADOS_LNG_POR_UNIDAD = 0.04 / 92.7;
/** Paradas sin ordenar (las usa también scripts/ruta-real.ts para pedir la ruta a Mapbox) */
export const PARADAS: Stop[] = enCamino.map((order) => {
  const p = comunaPos(order.addressComuna);
  const c = comunaLatLng(order.addressComuna);
  const dx = jitter(order.id, 1);
  const dy = jitter(order.id, 2);
  return {
    order,
    x: p.x + dx,
    y: p.y + dy,
    lat: c.lat - dy * GRADOS_LAT_POR_UNIDAD, // el eje y del mapa crece hacia el sur
    lng: c.lng + dx * GRADOS_LNG_POR_UNIDAD,
    n: 0,
  };
});

/** Ruta pedida a Mapbox con tiempos reales de manejo (scripts/ruta-real.mts). Se guarda en un archivo para no necesitar internet. */
export interface RutaReal {
  generado: string;
  fuente: string;
  /** ids de pedido en el orden de visita */
  orden: string[];
  simple: { km: number; min: number };
  optimizada: { km: number; min: number };
  /** Un tramo por parada (bodega → 1, 1 → 2, …) más el regreso a la bodega */
  legs: { km: number; min: number; geo: [number, number][] }[];
}

// El archivo solo sirve si corresponde a las mismas paradas de hoy; si no, se ignora.
const ids = new Set(PARADAS.map((s) => s.order.id));
const rr = rutaRealJson as RutaReal;
export const RUTA_REAL: RutaReal | null =
  rr.orden.length === PARADAS.length && rr.orden.every((id) => ids.has(id)) && rr.legs.length === PARADAS.length + 1 ? rr : null;

// Orden "simple" (vecino más cercano en el mapa) solo para comparar; el que se usa es el optimizado.
const simple = orderStops(HUB, PARADAS);
export const ROUTE: Stop[] = (
  RUTA_REAL
    ? RUTA_REAL.orden.map((id) => PARADAS.find((s) => s.order.id === id)!)
    : optimizeRoute(HUB_LATLNG, PARADAS)
).map((s, i) => ({ ...s, n: i + 1 }));

/** Km y minutos del recorrido completo (con vuelta a la bodega): orden simple vs optimizado. */
export const RUTA_KM = RUTA_REAL
  ? { simple: RUTA_REAL.simple.km, optimizada: RUTA_REAL.optimizada.km }
  : { simple: tourKm(HUB_LATLNG, simple), optimizada: tourKm(HUB_LATLNG, ROUTE) };
export const RUTA_MIN = RUTA_REAL ? { simple: RUTA_REAL.simple.min, optimizada: RUTA_REAL.optimizada.min } : null;

