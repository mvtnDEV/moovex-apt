import type { Order } from "../data/types";

// Lógica del escáner de bodega, sin UI: recibe lo que leyó la cámara y decide
// qué pasó. Cada bulto se etiqueta como `<qrCode>-<n>`; también se acepta el
// número de pedido (#958537) porque es lo que trae impreso la etiqueta.

export interface ScanItem {
  orderId: string;
  bulto: number;
  at: number;
}

export type ScanResult =
  | { kind: "ok"; order: Order; bulto: number; packTotal: number }
  | { kind: "pack"; order: Order; bulto: number; scanned: number; total: number }
  | { kind: "duplicate"; order: Order; bulto: number }
  | { kind: "wrong_status"; order: Order }
  | { kind: "not_found"; code: string };

export function parseCode(raw: string): { key: string; bulto: number | null } {
  const code = raw.trim().replace(/^#/, "");
  const m = code.match(/^(.+)-(\d{1,2})$/);
  return m ? { key: m[1], bulto: Number(m[2]) } : { key: code, bulto: null };
}

function findOrder(orders: Order[], key: string): Order | undefined {
  const k = key.toLowerCase();
  return orders.find(
    (o) => o.qrCode.toLowerCase() === k || o.orderNumber.replace(/^#/, "") === key,
  );
}

const bultosDe = (scanned: ScanItem[], orderId: string) =>
  scanned.filter((s) => s.orderId === orderId).map((s) => s.bulto);

export function processScan(
  orders: Order[],
  scanned: ScanItem[],
  raw: string,
  at: number,
): { result: ScanResult; scanned: ScanItem[] } {
  const { key, bulto: pedido } = parseCode(raw);
  const order = findOrder(orders, key);
  const code = raw.trim();
  if (!order) return { result: { kind: "not_found", code }, scanned };
  if (order.status !== "PENDING") return { result: { kind: "wrong_status", order }, scanned };

  const total = order.packageCount;
  const ya = bultosDe(scanned, order.id);
  let bulto = pedido;
  if (bulto === null) {
    // Etiqueta sin número de bulto: se asigna el primero que falte
    bulto = Array.from({ length: total }, (_, i) => i + 1).find((n) => !ya.includes(n)) ?? 1;
  }
  if (bulto < 1 || bulto > total) return { result: { kind: "not_found", code }, scanned };
  if (ya.includes(bulto)) return { result: { kind: "duplicate", order, bulto }, scanned };

  const next = [...scanned, { orderId: order.id, bulto, at }];
  const count = ya.length + 1;
  const result: ScanResult =
    count < total
      ? { kind: "pack", order, bulto, scanned: count, total }
      : { kind: "ok", order, bulto, packTotal: total };
  return { result, scanned: next };
}

export interface LotSummary {
  bultos: number;
  pedidos: number;
  porTienda: { storeId: string; bultos: number; pedidos: number }[];
  incompletos: { order: Order; scanned: number; total: number }[];
}

export function summarizeLot(orders: Order[], scanned: ScanItem[]): LotSummary {
  const porPedido = new Map<string, number>();
  for (const s of scanned) porPedido.set(s.orderId, (porPedido.get(s.orderId) ?? 0) + 1);

  const tiendas = new Map<string, { storeId: string; bultos: number; pedidos: number }>();
  const incompletos: LotSummary["incompletos"] = [];
  for (const [orderId, n] of porPedido) {
    const order = orders.find((o) => o.id === orderId);
    if (!order) continue;
    const t = tiendas.get(order.storeId) ?? { storeId: order.storeId, bultos: 0, pedidos: 0 };
    t.bultos += n;
    t.pedidos += 1;
    tiendas.set(order.storeId, t);
    if (n < order.packageCount) incompletos.push({ order, scanned: n, total: order.packageCount });
  }

  return {
    bultos: scanned.length,
    pedidos: porPedido.size,
    porTienda: [...tiendas.values()].sort((a, b) => b.bultos - a.bultos || a.storeId.localeCompare(b.storeId)),
    incompletos,
  };
}
