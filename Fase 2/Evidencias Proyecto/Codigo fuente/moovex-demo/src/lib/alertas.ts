import type { Alert, Order, Store } from "./types";

const HORA = 3_600_000;
const horasDesde = (iso: string, now: Date) => Math.max(0, (now.getTime() - new Date(iso).getTime()) / HORA);

/** Alertas calculadas de los pedidos reales (no se guardan: se recalculan y sus ids son estables). */
export function deriveAlerts(orders: Order[], stores: Store[], now: Date): Alert[] {
  const alerts: Alert[] = [];
  const base = (o: Order) => ({ orderId: o.id, orderNumber: o.orderNumber, storeId: o.storeId, resolved: false });

  for (const o of orders) {
    if (o.status === "IN_TRANSIT" && o.inTransitAt) {
      const h = horasDesde(o.inTransitAt, now);
      if (h > 4) {
        alerts.push({
          id: `STALLED_IN_TRANSIT:${o.id}`,
          type: "STALLED_IN_TRANSIT",
          severity: h > 24 ? "critical" : "warning",
          message: `Pedido ${o.orderNumber} lleva ${Math.round(h)}h en camino`,
          createdAt: now.toISOString(),
          ...base(o),
        });
      }
    } else if (o.status === "RECEIVED" && o.receivedAt) {
      const h = horasDesde(o.receivedAt, now);
      if (h > 1) {
        alerts.push({
          id: `NOT_SENT:${o.id}`,
          type: "NOT_SENT",
          severity: "warning",
          message: `Pedido ${o.orderNumber} lleva ${Math.round(h)}h sin despachar`,
          createdAt: now.toISOString(),
          ...base(o),
        });
      }
    } else if (o.status === "INCIDENT") {
      alerts.push({
        id: `DELIVERY_FAILED:${o.id}`,
        type: "DELIVERY_FAILED",
        severity: "critical",
        message: `Pedido ${o.orderNumber} — intento de entrega fallido (${o.incidentReason ?? "sin motivo"})`,
        createdAt: now.toISOString(),
        ...base(o),
      });
    }
  }

  const porTienda = new Map<string, number>();
  for (const o of orders) if (o.status === "INCIDENT") porTienda.set(o.storeId, (porTienda.get(o.storeId) ?? 0) + 1);
  for (const [storeId, count] of porTienda) {
    const tienda = stores.find((s) => s.id === storeId);
    if (count >= 2 && tienda) {
      alerts.push({
        id: `MULTIPLE_INCIDENTS:${storeId}`,
        type: "MULTIPLE_INCIDENTS",
        severity: "critical",
        message: `${tienda.name} tiene ${count} incidentes hoy`,
        storeId,
        createdAt: now.toISOString(),
        resolved: false,
      });
    }
  }

  return alerts.slice(0, 12);
}
