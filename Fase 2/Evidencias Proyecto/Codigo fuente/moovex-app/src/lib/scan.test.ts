import { describe, expect, it } from "vitest";
import type { Order } from "../data/types";
import { parseCode, processScan, summarizeLot, type ScanItem } from "./scan";

function order(p: Partial<Order> & { id: string }): Order {
  return {
    orderNumber: "#100000",
    qrCode: "mn_00000000",
    sourceId: null,
    externalId: null,
    storeId: "aurora",
    platform: "MANUAL",
    customerName: "Ana Soto",
    customerPhone: null,
    customerEmail: null,
    addressStreet: "Av. Providencia 100",
    addressComuna: "Providencia",
    packageCount: 1,
    status: "PENDING",
    createdAt: "2026-10-05T10:00:00.000Z",
    events: [],
    ...p,
  };
}

const solo = order({ id: "a", orderNumber: "#958537", qrCode: "mn_aaaa1111" });
const pack = order({ id: "b", orderNumber: "#689914", qrCode: "mn_bbbb2222", packageCount: 3, storeId: "central" });
const entregado = order({ id: "c", orderNumber: "#505487", qrCode: "mn_cccc3333", status: "DELIVERED" });
const ORDERS = [solo, pack, entregado];

describe("parseCode", () => {
  it("separa el sufijo de bulto", () => {
    expect(parseCode("mn_bbbb2222-2")).toEqual({ key: "mn_bbbb2222", bulto: 2 });
  });
  it("acepta número de pedido con o sin #, y espacios", () => {
    expect(parseCode("  #958537 ")).toEqual({ key: "958537", bulto: null });
    expect(parseCode("958537-1")).toEqual({ key: "958537", bulto: 1 });
  });
});

describe("processScan", () => {
  it("pedido de un bulto queda ok", () => {
    const { result, scanned } = processScan(ORDERS, [], "mn_aaaa1111", 1);
    expect(result.kind).toBe("ok");
    expect(scanned).toEqual([{ orderId: "a", bulto: 1, at: 1 }]);
  });

  it("encuentra por número de pedido", () => {
    expect(processScan(ORDERS, [], "#958537", 1).result.kind).toBe("ok");
  });

  it("pack incompleto informa cuántos faltan", () => {
    const { result } = processScan(ORDERS, [], "mn_bbbb2222-1", 1);
    expect(result).toMatchObject({ kind: "pack", scanned: 1, total: 3 });
  });

  it("el último bulto del pack lo completa", () => {
    const prev: ScanItem[] = [
      { orderId: "b", bulto: 1, at: 1 },
      { orderId: "b", bulto: 3, at: 2 },
    ];
    const { result, scanned } = processScan(ORDERS, prev, "mn_bbbb2222-2", 3);
    expect(result).toMatchObject({ kind: "ok", packTotal: 3 });
    expect(scanned).toHaveLength(3);
  });

  it("sin sufijo en un pack toma el siguiente bulto que falta", () => {
    const prev: ScanItem[] = [{ orderId: "b", bulto: 1, at: 1 }];
    const { result } = processScan(ORDERS, prev, "#689914", 2);
    expect(result).toMatchObject({ kind: "pack", bulto: 2, scanned: 2 });
  });

  it("mismo bulto dos veces es duplicado y no cuenta", () => {
    const prev: ScanItem[] = [{ orderId: "a", bulto: 1, at: 1 }];
    const { result, scanned } = processScan(ORDERS, prev, "mn_aaaa1111", 2);
    expect(result.kind).toBe("duplicate");
    expect(scanned).toBe(prev);
  });

  it("bulto fuera de rango es no encontrado", () => {
    expect(processScan(ORDERS, [], "mn_bbbb2222-9", 1).result.kind).toBe("not_found");
  });

  it("código desconocido es no encontrado", () => {
    expect(processScan(ORDERS, [], "XYZ", 1).result).toEqual({ kind: "not_found", code: "XYZ" });
  });

  it("pedido que no está por recibir es wrong_status", () => {
    const { result, scanned } = processScan(ORDERS, [], "mn_cccc3333", 1);
    expect(result.kind).toBe("wrong_status");
    expect(scanned).toEqual([]);
  });
});

describe("summarizeLot", () => {
  it("agrupa por tienda y marca packs incompletos", () => {
    const scanned: ScanItem[] = [
      { orderId: "a", bulto: 1, at: 1 },
      { orderId: "b", bulto: 1, at: 2 },
    ];
    const s = summarizeLot(ORDERS, scanned);
    expect(s.bultos).toBe(2);
    expect(s.pedidos).toBe(2);
    expect(s.porTienda.map((t) => [t.storeId, t.bultos])).toEqual([
      ["aurora", 1],
      ["central", 1],
    ]);
    expect(s.incompletos).toEqual([{ order: pack, scanned: 1, total: 3 }]);
  });
});
