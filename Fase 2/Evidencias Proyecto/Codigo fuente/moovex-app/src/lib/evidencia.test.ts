import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyAction } from "./apply";
import { medidaReducida } from "./imagen";
import { appendAction, readActions } from "./sync";
import type { Order } from "./types";

const pedido = { id: "p1", status: "IN_TRANSIT", events: [] } as unknown as Order;
const entrega = { type: "deliver", orderId: "p1", receptorName: "Ana Soto", receptorRut: "12.345.678-5", note: "Recibe: Titular", foto: "data:image/jpeg;base64,AAAA", firma: "M1 1 L2 2", actor: "Conductor" } as const;

function almacen(limite = Infinity) {
  const datos = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (v.length > limite) throw new Error("QuotaExceededError");
        datos.set(k, v);
      },
    },
  });
}

describe("medidaReducida", () => {
  it("reduce el lado mayor y conserva la proporción", () => {
    expect(medidaReducida(4000, 3000)).toEqual({ ancho: 480, alto: 360 });
  });

  it("no agranda una imagen pequeña", () => {
    expect(medidaReducida(200, 100)).toEqual({ ancho: 200, alto: 100 });
  });
});

describe("evidencia de entrega", () => {
  beforeEach(() => almacen());

  it("la foto y la firma quedan en el pedido entregado", () => {
    const [o] = applyAction([pedido], { ...entrega, id: "a1", at: new Date().toISOString() });
    expect(o.status).toBe("DELIVERED");
    expect(o.evidence?.photoUrl).toBe(entrega.foto);
    expect(o.evidence?.signature).toBe(entrega.firma);
    expect(o.evidence?.receptorRut).toBe(entrega.receptorRut);
  });

  it("viajan por el registro compartido", () => {
    appendAction(entrega);
    expect(readActions()[0]).toMatchObject({ foto: entrega.foto, firma: entrega.firma });
  });

  it("sin espacio, la entrega se registra igual sin foto ni firma", () => {
    almacen(260);
    appendAction({ ...entrega, foto: "data:image/jpeg;base64," + "A".repeat(500) });
    const [a] = readActions();
    expect(a).toMatchObject({ type: "deliver", receptorName: "Ana Soto" });
    expect(a).not.toHaveProperty("foto");
  });
});
