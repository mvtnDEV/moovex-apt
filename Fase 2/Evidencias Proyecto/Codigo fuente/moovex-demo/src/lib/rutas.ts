import { HUB_LATLNG, pedidoLatLng } from "./geo";
import { tourKm, vecinoMasCercano } from "./optimizador";
import { minutosDeManejo, type Tramo, type Trazado } from "./trazado";
import type { Order } from "./types";
import { DRIVERS, type Zone } from "./zonas";

export type EstadoParada = "pending" | "delivered" | "incident";

export interface ParadaRuta {
  n: number;
  order: Order;
  /** Punto de la parada sobre la calle: último punto del tramo que llega a ella, [lng, lat] */
  at: [number, number];
  estado: EstadoParada;
}

export interface RutaDelDia {
  zone: Zone;
  name: string;
  plate: string;
  stops: ParadaRuta[];
  legs: Tramo[];
  fuente: Trazado["fuente"];
  kmTotal: number;
  minTotal: number;
  /** Frente al orden "vecino más cercano" (estimado por calle, nunca negativo) */
  ahorroKm: number;
  ahorroMin: number;
  /** Km por calle de los tramos ya hechos (más el regreso a la bodega si todas terminaron) */
  kmHechos: number;
  hechas: number;
  incidencias: number;
}

/**
 * La ruta de una zona con el avance real de cada parada. `planIds` es el orden publicado al despachar;
 * los pedidos que ya no existen se omiten. `trazado` debe tener un tramo por parada más el regreso:
 * si no coincide devuelve null en vez de dibujar una ruta incompleta.
 */
export function rutaDelDia(orders: Order[], zone: Zone, planIds: string[], trazado: Trazado): RutaDelDia | null {
  const porId = new Map(orders.map((o) => [o.id, o]));
  const pedidos = planIds.map((id) => porId.get(id)).filter((o): o is Order => !!o);
  if (pedidos.length === 0 || trazado.legs.length !== pedidos.length + 1) return null;

  const stops: ParadaRuta[] = pedidos.map((order, i) => {
    const geo = trazado.legs[i].geo;
    const estado: EstadoParada = order.status === "DELIVERED" ? "delivered" : order.status === "INCIDENT" ? "incident" : "pending";
    return { n: i + 1, order, at: geo[geo.length - 1], estado };
  });
  const hechas = stops.filter((s) => s.estado !== "pending").length;
  let kmHechos = stops.reduce((n, s, i) => (s.estado !== "pending" ? n + trazado.legs[i].km : n), 0);
  if (hechas === stops.length) kmHechos += trazado.legs[stops.length].km;

  const puntos = pedidos.map((o) => pedidoLatLng(o));
  const kmSimple = tourKm(HUB_LATLNG, vecinoMasCercano(HUB_LATLNG, puntos));
  const kmPlan = tourKm(HUB_LATLNG, puntos);

  return {
    zone,
    ...DRIVERS[zone],
    stops,
    legs: trazado.legs,
    fuente: trazado.fuente,
    kmTotal: trazado.legs.reduce((n, l) => n + l.km, 0),
    minTotal: Math.round(trazado.legs.reduce((n, l) => n + l.min, 0)),
    ahorroKm: Math.max(0, kmSimple - kmPlan),
    ahorroMin: Math.max(0, minutosDeManejo(kmSimple) - minutosDeManejo(kmPlan)),
    kmHechos,
    hechas,
    incidencias: stops.filter((s) => s.estado === "incident").length,
  };
}
