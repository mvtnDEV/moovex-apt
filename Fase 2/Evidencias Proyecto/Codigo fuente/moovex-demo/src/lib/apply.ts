import type { Order, OrderEvent } from "./types";
import type { SyncAction } from "./sync";

function withEvent(order: Order, event: OrderEvent): Order {
  return { ...order, events: [...order.events, event] };
}

/** Aplica una acción a la lista de pedidos. Pura: mismas entradas, mismo resultado. */
export function applyAction(orders: Order[], a: SyncAction): Order[] {
  switch (a.type) {
    case "create": {
      const vistos = new Set(orders.map((o) => o.id));
      const refs = new Set(orders.filter((o) => o.externalId).map((o) => `${o.storeId}|${o.externalId}`));
      const nuevos: Order[] = [];
      for (const o of a.orders) {
        const ref = o.externalId ? `${o.storeId}|${o.externalId}` : null;
        if (vistos.has(o.id) || (ref && refs.has(ref))) continue;
        vistos.add(o.id);
        if (ref) refs.add(ref);
        nuevos.push(o);
      }
      return nuevos.length ? [...nuevos, ...orders] : orders;
    }
    case "plan":
      return orders;
    case "receive":
      return orders.map((o) => {
        if (!a.orderIds.includes(o.id) || o.status !== "PENDING") return o;
        return withEvent(
          { ...o, status: "RECEIVED", receivedAt: a.at },
          {
            id: `${a.id}:${o.id}`,
            status: "RECEIVED",
            note: "Recepcionado por Moovex",
            createdBy: a.actor,
            createdAt: a.at,
          }
        );
      });
    case "dispatch":
      return orders.map((o) => {
        if (!a.orderIds.includes(o.id) || o.status !== "RECEIVED") return o;
        return withEvent(
          { ...o, status: "IN_TRANSIT", inTransitAt: a.at },
          {
            id: `${a.id}:${o.id}`,
            status: "IN_TRANSIT",
            note: "En camino · Ruta asignada",
            createdBy: a.actor,
            createdAt: a.at,
          }
        );
      });
    case "deliver":
      return orders.map((o) => {
        if (o.id !== a.orderId || o.status !== "IN_TRANSIT") return o;
        return withEvent(
          {
            ...o,
            status: "DELIVERED",
            deliveredAt: a.at,
            evidence: {
              photoUrl: a.foto ?? "/evidence-placeholder.jpg",
              signature: a.firma,
              receptorName: a.receptorName,
              receptorRut: a.receptorRut,
              note: a.note || undefined,
            },
          },
          {
            id: `${a.id}:${o.id}`,
            status: "DELIVERED",
            note: `Entregado · Recibió: ${a.receptorName}`,
            createdBy: a.actor,
            createdAt: a.at,
          }
        );
      });
    case "incident":
      return orders.map((o) => {
        if (o.id !== a.orderId || o.status !== "IN_TRANSIT") return o;
        return withEvent(
          { ...o, status: "INCIDENT", incidentReason: a.reason },
          {
            id: `${a.id}:${o.id}`,
            status: "INCIDENT",
            note: `No entregado · ${a.reason}${a.note ? ` — ${a.note}` : ""}`,
            createdBy: a.actor,
            createdAt: a.at,
          }
        );
      });
  }
}

/** Último plan publicado de cada zona (ids de pedido en orden de visita). Pura. */
export function applyPlan(planes: Record<string, string[]>, a: SyncAction): Record<string, string[]> {
  return a.type === "plan" ? { ...planes, [a.zone]: a.orderIds } : planes;
}
