import { useSyncExternalStore } from "react";
import { comunaPos, pedidoLatLng } from "../data/geo";
import type { Stop } from "../data/dataset";
import type { Order } from "../data/types";
import { ZONA_CONDUCTOR, ZONE_OF } from "../data/zonas";
import { applyAction, applyPlan } from "../lib/apply";
import { readActions, subscribe, type SyncAction } from "../lib/sync";
import { leerTrazadoGuardado, type Tramo, type Trazado } from "../lib/trazado";
import { escenaDeUrl } from "./escena";

export interface Pedidos {
  /** Todos los pedidos con su estado actual */
  panel: Order[];
  /** Pedidos que aún no se recepcionan: lo que bodega espera recibir */
  bodega: Order[];
  /** Paradas del conductor en el orden del último plan de su zona */
  ruta: Stop[];
  /** Trazado por calles guardado por el panel, si coincide con la ruta; null si no */
  legs: Tramo[] | null;
}

const VACIO: Pedidos = { panel: [], bodega: [], ruta: [], legs: null };

/** Desvío fijo para que las paradas de una misma comuna no se encimen en el mapa esquemático. */
function jitter(id: string, eje: number) {
  let h = eje * 7919;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * 46;
}

function parada(order: Order, n: number): Stop {
  const p = comunaPos(order.addressComuna);
  return { order, x: p.x + jitter(order.id, 1), y: p.y + jitter(order.id, 2), ...pedidoLatLng(order), n };
}

const EN_RUTA = new Set<Order["status"]>(["IN_TRANSIT", "DELIVERED", "INCIDENT"]);

/**
 * Reconstruye todo lo que muestra la app reproduciendo el registro compartido desde cero. Pura: mismo registro, mismo resultado.
 * `leerTrazado` entrega el trazado que guardó el panel para (zona, ids de la ruta).
 */
export function derivePedidos(
  actions: SyncAction[],
  leerTrazado: (zone: string, ids: string[]) => Trazado | null = leerTrazadoGuardado,
): Pedidos {
  if (actions.length === 0) return VACIO;
  let panel: Order[] = [];
  let planes: Record<string, string[]> = {};
  for (const a of actions) {
    panel = applyAction(panel, a);
    planes = applyPlan(planes, a);
  }

  const deLaZona = (o: Order) => ZONE_OF[o.addressComuna] === ZONA_CONDUCTOR && EN_RUTA.has(o.status);
  const porId = new Map(panel.filter(deLaZona).map((o) => [o.id, o]));
  const ordenados: Order[] = [];
  for (const id of planes[ZONA_CONDUCTOR] ?? []) {
    const o = porId.get(id);
    if (o) {
      ordenados.push(o);
      porId.delete(id);
    }
  }
  // Los en camino que el plan aún no nombra van al final, en el orden en que llegaron
  for (const o of [...porId.values()].reverse()) if (o.status === "IN_TRANSIT") ordenados.push(o);

  const ruta = ordenados.map((o, i) => parada(o, i + 1));
  const guardado = ruta.length ? leerTrazado(ZONA_CONDUCTOR, ruta.map((s) => s.order.id)) : null;
  const legs = guardado && guardado.legs.length === ruta.length + 1 ? guardado.legs : null;

  return { panel, bodega: panel.filter((o) => o.status === "PENDING"), ruta, legs };
}

// ── Almacén externo: una sola copia calculada, que se invalida cuando cambia el registro ──
let cache: Pedidos | null = null;
const oyentes = new Set<() => void>();
let conectado = false;

function invalidar() {
  cache = null;
  oyentes.forEach((f) => f());
}

/** Avisa que esta misma app escribió en el registro (el evento "storage" solo llega a las otras ventanas). */
export const refrescarPedidos = invalidar;

function snapshot(): Pedidos {
  if (!cache) {
    const escena = escenaDeUrl();
    if (escena) {
      // Capturas: datos de ejemplo fijos, cargados solo cuando hacen falta
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const f = require("../data/fixtures") as typeof import("../data/fixtures");
      cache = { panel: f.PANEL_ORDERS, bodega: f.BODEGA_ORDERS, ruta: f.ROUTE, legs: f.RUTA_REAL?.legs ?? null };
    } else cache = derivePedidos(readActions());
  }
  return cache;
}

function suscribir(cb: () => void) {
  oyentes.add(cb);
  if (!conectado) {
    conectado = true;
    subscribe(invalidar);
  }
  return () => {
    oyentes.delete(cb);
  };
}

/** Pedidos, bodega y ruta del conductor, siempre al día con el registro compartido. */
export function usePedidos(): Pedidos {
  return useSyncExternalStore(suscribir, snapshot, () => VACIO);
}

/** Lectura puntual (fuera de componentes): el mismo resultado que usePedidos. */
export const pedidosAhora = snapshot;
