import { describe, expect, it } from "vitest";
import type { SyncAction } from "../lib/sync";
import type { Order } from "../data/types";
import { derivePedidos } from "./pedidos";

let seq = 0;
function pedido(id: string, comuna: string, extra: Partial<Order> = {}): Order {
  return {
    id,
    orderNumber: `#${id}`,
    qrCode: `mn_${id}`,
    sourceId: null,
    externalId: null,
    storeId: "aurora",
    platform: "MANUAL",
    customerName: "Ana Pérez",
    customerPhone: null,
    customerEmail: null,
    addressStreet: "Calle 1",
    addressComuna: comuna,
    packageCount: 1,
    status: "PENDING",
    createdAt: "2026-10-20T10:00:00.000Z",
    events: [{ id: `e${id}`, status: "PENDING", note: "Pedido creado", createdBy: "Panel", createdAt: "2026-10-20T10:00:00.000Z" }],
    ...extra,
  };
}
const at = () => `2026-10-20T1${seq % 10}:00:00.000Z`;
const crear = (...orders: Order[]): SyncAction => ({ id: `c${++seq}`, type: "create", orders, at: at(), actor: "Panel" });
const recibir = (...ids: string[]): SyncAction => ({ id: `r${++seq}`, type: "receive", orderIds: ids, at: at(), actor: "Bodega" });
const despachar = (...ids: string[]): SyncAction => ({ id: `d${++seq}`, type: "dispatch", orderIds: ids, at: at(), actor: "Panel" });
const plan = (zone: string, ...ids: string[]): SyncAction => ({ id: `p${++seq}`, type: "plan", zone, orderIds: ids, at: at(), actor: "Panel" });
const entregar = (id: string): SyncAction => ({ id: `e${++seq}`, type: "deliver", orderId: id, at: at(), actor: "Conductor", receptorName: "Portería", receptorRut: "1-9", note: "" });

const ORIENTE = ["Providencia", "Las Condes", "Ñuñoa"];

describe("derivePedidos", () => {
  it("sin acciones no hay nada", () => {
    expect(derivePedidos([])).toEqual({ panel: [], bodega: [], ruta: [], legs: null });
  });

  it("los pedidos creados quedan por recibir en bodega", () => {
    const r = derivePedidos([crear(pedido("a", "Maipú"), pedido("b", "Providencia"))]);
    expect(r.panel).toHaveLength(2);
    expect(r.bodega).toHaveLength(2);
    expect(r.ruta).toEqual([]);
  });

  it("un pedido recepcionado sale de la lista de bodega pero sigue en el panel", () => {
    const r = derivePedidos([crear(pedido("a", "Maipú"), pedido("b", "Providencia")), recibir("a")]);
    expect(r.bodega.map((o) => o.id)).toEqual(["b"]);
    expect(r.panel).toHaveLength(2);
  });

  it("la ruta del conductor son los pedidos en camino de su zona, numerados desde 1 con coordenadas", () => {
    const a = pedido("a", ORIENTE[0]);
    const b = pedido("b", ORIENTE[1]);
    const otra = pedido("c", "Maipú");
    const r = derivePedidos([crear(a, b, otra), recibir("a", "b", "c"), despachar("a", "b", "c")]);
    expect(r.ruta.map((s) => s.order.id).sort()).toEqual(["a", "b"]);
    expect(r.ruta.map((s) => s.n)).toEqual([1, 2]);
    expect(Number.isFinite(r.ruta[0].lat) && Number.isFinite(r.ruta[0].x)).toBe(true);
  });

  it("respeta el orden del último plan de la zona", () => {
    const acc = [crear(pedido("a", ORIENTE[0]), pedido("b", ORIENTE[1]), pedido("c", ORIENTE[2])), recibir("a", "b", "c"), despachar("a", "b", "c")];
    expect(derivePedidos([...acc, plan("Oriente", "a", "b", "c")]).ruta.map((s) => s.order.id)).toEqual(["a", "b", "c"]);
    expect(derivePedidos([...acc, plan("Oriente", "a", "b", "c"), plan("Oriente", "c", "a", "b")]).ruta.map((s) => s.order.id)).toEqual(["c", "a", "b"]);
  });

  it("ignora ids desconocidos del plan y agrega al final los en camino que el plan no nombra", () => {
    const acc = [crear(pedido("a", ORIENTE[0]), pedido("b", ORIENTE[1])), recibir("a", "b"), despachar("a", "b")];
    const r = derivePedidos([...acc, plan("Oriente", "fantasma", "b")]);
    expect(r.ruta.map((s) => s.order.id)).toEqual(["b", "a"]);
  });

  it("un pedido entregado sigue en la ruta, en su lugar, marcado como entregado", () => {
    const acc = [crear(pedido("a", ORIENTE[0]), pedido("b", ORIENTE[1])), recibir("a", "b"), despachar("a", "b"), plan("Oriente", "a", "b"), entregar("a")];
    const r = derivePedidos(acc);
    expect(r.ruta.map((s) => [s.order.id, s.order.status])).toEqual([["a", "DELIVERED"], ["b", "IN_TRANSIT"]]);
  });

  it("usa el trazado guardado por el panel solo si coincide con las paradas", () => {
    const acc = [crear(pedido("a", ORIENTE[0]), pedido("b", ORIENTE[1])), recibir("a", "b"), despachar("a", "b"), plan("Oriente", "a", "b")];
    const leg = { km: 3, min: 5, geo: [[-70.6, -33.4]] as [number, number][] };
    const bien = derivePedidos(acc, () => ({ fuente: "mapbox", legs: [leg, leg, leg] }));
    const mal = derivePedidos(acc, () => ({ fuente: "mapbox", legs: [leg] }));
    expect(bien.legs).toHaveLength(3);
    expect(mal.legs).toBeNull();
    expect(derivePedidos(acc, () => null).legs).toBeNull();
  });

  it("un registro vacío tras un reinicio vuelve a no tener nada", () => {
    expect(derivePedidos([crear(pedido("a", "Maipú"))]).panel).toHaveLength(1);
    expect(derivePedidos([]).panel).toEqual([]);
  });
});
