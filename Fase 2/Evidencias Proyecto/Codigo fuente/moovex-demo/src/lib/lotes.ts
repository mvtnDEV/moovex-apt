import type { Order } from "./types";

// Un lote es lo recepcionado de UN cliente en UN día. No se guarda: se calcula a partir de
// los pedidos, así lo que llega desde la app móvil (acciones de sync) aparece solo.

export interface Lote {
  /** "<storeId>_<YYYY-MM-DD>" (fecha local de la recepción) o "<storeId>_pendiente" */
  id: string;
  storeId: string;
  date: string;
  /** ISO de la última recepción del lote (para ordenar) */
  at: string;
  orderIds: string[];
  /** Bultos que el cliente anunció */
  declarado: number;
  /** Bultos recibidos sin etiqueta legible */
  sinCodigo: number;
  /** Bultos escaneados */
  scan: number;
  /** Bultos que realmente llegaron: scan + sinCodigo */
  total: number;
  faltan: number;
  estado: "COMPLETO" | "FALTAN";
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Fecha local "YYYY-MM-DD" de un instante ISO. */
export function localDate(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Bultos sin código del pedido: dato de demostración, 1 de cada 12 pedidos, determinista. */
export function pedidoSinCodigo(o: Order): number {
  return hash(o.id) % 12 === 0 ? Math.min(1, o.packageCount) : 0;
}

/** Bultos que el cliente declaró de más y no llegaron: 0 en 4 de cada 5 lotes, si no 1 o 2. */
export function faltanDelLote(storeId: string, date: string): number {
  const h = hash(`${storeId}|${date}`);
  return h % 5 === 0 ? 1 + ((h >>> 3) % 2) : 0;
}

function armar(storeId: string, date: string, at: string, id: string, orders: Order[], scan: number, sinCodigo: number, faltan: number): Lote {
  const total = scan + sinCodigo;
  return {
    id, storeId, date, at, orderIds: orders.map((o) => o.id),
    declarado: total + faltan, sinCodigo, scan, total, faltan,
    estado: faltan > 0 ? "FALTAN" : "COMPLETO",
  };
}

/** Lotes ya recepcionados: un lote por (cliente, fecha local de receivedAt), el más reciente primero. */
export function deriveLotes(orders: Order[]): Lote[] {
  const grupos = new Map<string, Order[]>();
  for (const o of orders) {
    if (!o.receivedAt) continue;
    const key = `${o.storeId}_${localDate(o.receivedAt)}`;
    grupos.set(key, [...(grupos.get(key) ?? []), o]);
  }
  const lotes = [...grupos.entries()].map(([id, list]) => {
    const storeId = list[0].storeId;
    const date = id.slice(storeId.length + 1);
    const bultos = list.reduce((n, o) => n + o.packageCount, 0);
    const sinCodigo = list.reduce((n, o) => n + pedidoSinCodigo(o), 0);
    const at = list.map((o) => o.receivedAt!).sort().at(-1)!;
    return armar(storeId, date, at, id, list, bultos - sinCodigo, sinCodigo, faltanDelLote(storeId, date));
  });
  return lotes.sort((a, b) => b.at.localeCompare(a.at));
}

/** Lo que cada cliente tiene declarado y aún no llega: pedidos PENDING agrupados por cliente. */
export function deriveEsperados(orders: Order[]): Lote[] {
  const grupos = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.status !== "PENDING") continue;
    grupos.set(o.storeId, [...(grupos.get(o.storeId) ?? []), o]);
  }
  return [...grupos.entries()]
    .map(([storeId, list]) => {
      const declarado = list.reduce((n, o) => n + o.packageCount, 0);
      const at = list.map((o) => o.createdAt).sort().at(-1)!;
      return { ...armar(storeId, localDate(at), at, `${storeId}_pendiente`, list, 0, 0, declarado), declarado, estado: "FALTAN" as const };
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}
