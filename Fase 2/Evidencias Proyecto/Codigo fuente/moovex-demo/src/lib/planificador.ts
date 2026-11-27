import { HUB_LATLNG, pedidoLatLng } from "./geo";
import { kmCalle, optimizeRoute, tourKm, vecinoMasCercano } from "./optimizador";
import { minutosDeManejo } from "./trazado";
import type { Order } from "./types";
import { DRIVERS, ZONE_OF, type Zone } from "./zonas";

export interface ParadaPlan {
  n: number;
  order: Order;
  lat: number;
  lng: number;
  /** Km por calle desde la parada anterior (o la bodega) */
  tramoKm: number;
}

export interface PlanZona {
  zone: Zone;
  name: string;
  plate: string;
  stops: ParadaPlan[];
  kmSimple: number;
  kmOptimo: number;
  minSimple: number;
  minOptimo: number;
  ahorroKm: number;
  ahorroMin: number;
  ahorroPct: number;
}


/** Pedidos que el conductor de una zona debe visitar: los que están en camino. */
export const pedidosARutear = (orders: Order[], zone: Zone) =>
  orders.filter((o) => o.status === "IN_TRANSIT" && ZONE_OF[o.addressComuna] === zone);

/** Plan de una zona: orden de visita optimizado y cuánto se ahorra frente al orden simple. */
export function planificarZona(orders: Order[], zone: Zone): PlanZona {
  const puntos = pedidosARutear(orders, zone).map((order) => ({ order, ...pedidoLatLng(order) }));
  const simple = vecinoMasCercano(HUB_LATLNG, puntos);
  const optimo = optimizeRoute(HUB_LATLNG, puntos);
  const kmSimple = tourKm(HUB_LATLNG, simple);
  // Si por algún motivo el optimizado no mejora al simple, se usa el simple.
  const usar = tourKm(HUB_LATLNG, optimo) <= kmSimple ? optimo : simple;
  const kmOptimo = tourKm(HUB_LATLNG, usar);
  const stops: ParadaPlan[] = usar.map((p, i) => ({
    n: i + 1,
    order: p.order,
    lat: p.lat,
    lng: p.lng,
    tramoKm: kmCalle(i === 0 ? HUB_LATLNG : usar[i - 1], p),
  }));
  const ahorroKm = kmSimple - kmOptimo;
  return {
    zone,
    ...DRIVERS[zone],
    stops,
    kmSimple,
    kmOptimo,
    minSimple: minutosDeManejo(kmSimple),
    minOptimo: minutosDeManejo(kmOptimo),
    ahorroKm,
    ahorroMin: minutosDeManejo(kmSimple) - minutosDeManejo(kmOptimo),
    ahorroPct: kmSimple ? Math.round((ahorroKm / kmSimple) * 100) : 0,
  };
}

/** Plan de las 5 zonas. */
export function planificarDia(orders: Order[]): PlanZona[] {
  return (Object.keys(DRIVERS) as Zone[]).map((z) => planificarZona(orders, z));
}

/**
 * Orden de visita de una zona para publicar al despachar: primero, en su orden de antes, los pedidos que ya se
 * entregaron o fallaron (la ruta del día no se reordena hacia atrás) y después los pendientes optimizados.
 */
export function construirPlan(orders: Order[], zone: Zone, previo: string[]): string[] {
  const porId = new Map(orders.map((o) => [o.id, o]));
  const hechos = previo.filter((id) => {
    const o = porId.get(id);
    return o && (o.status === "DELIVERED" || o.status === "INCIDENT");
  });
  return [...hechos, ...planificarZona(orders, zone).stops.map((s) => s.order.id)];
}
