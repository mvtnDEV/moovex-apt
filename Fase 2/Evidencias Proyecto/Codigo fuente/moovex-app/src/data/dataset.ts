import { STORES } from "./mock";
import type { Order } from "./types";
import { DRIVERS, ZONA_CONDUCTOR } from "./zonas";

// Los pedidos ya no se generan aquí: salen del registro compartido con el panel (state/pedidos.ts).
// Los datos de ejemplo para capturas y pruebas están en ./fixtures.

/** Parada del conductor: un pedido con su posición en el mapa esquemático y en el real. */
export interface Stop {
  order: Order;
  /** Posición en el mapa esquemático */
  x: number;
  y: number;
  /** Posición real aproximada (centro de la comuna + desvío), para km y orden de ruta */
  lat: number;
  lng: number;
  n: number;
}

export { HUB } from "./geo";
export { STORES };

export const storeName = (id: string) => STORES.find((s) => s.id === id)?.name ?? id;

export const DRIVER = { name: DRIVERS[ZONA_CONDUCTOR].name, vehicle: `Partner · ${DRIVERS[ZONA_CONDUCTOR].plate}`, id: "u-driver" };
export const BODEGA_USER = { name: "Camila Rivas", turno: "Turno mañana · Bodega Santiago" };
