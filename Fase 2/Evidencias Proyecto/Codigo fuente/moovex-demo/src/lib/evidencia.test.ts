import { describe, expect, it } from "vitest";
import { applyAction } from "./apply";
import { hojasFacturacion, periodoFacturacion } from "./exportar";
import type { Order } from "./types";

const pedido = { id: "p1", status: "IN_TRANSIT", events: [] } as unknown as Order;
const entrega = { id: "a1", at: new Date().toISOString(), type: "deliver", orderId: "p1", receptorName: "Ana Soto", receptorRut: "12.345.678-5", note: "", actor: "Conductor" } as const;

describe("evidencia de entrega en el panel", () => {
  it("guarda la foto y la firma que envía la app", () => {
    const [o] = applyAction([pedido], { ...entrega, foto: "data:image/jpeg;base64,AAAA", firma: "M1 1 L2 2" });
    expect(o.evidence?.photoUrl).toBe("data:image/jpeg;base64,AAAA");
    expect(o.evidence?.signature).toBe("M1 1 L2 2");
  });

  it("una entrega registrada en el panel queda sin foto ni firma", () => {
    const [o] = applyAction([pedido], entrega);
    expect(o.evidence?.photoUrl.startsWith("data:image")).toBe(false);
    expect(o.evidence?.signature).toBeUndefined();
  });
});

describe("exportación de la facturación", () => {
  const factura = {
    rows: [
      { storeId: "A", storeName: "Cliente A", zone: "Urbana" as const, count: 2, tariff: 1800, subtotal: 3600 },
      { storeId: "A", storeName: "Cliente A", zone: "Extra Urbana" as const, count: 1, tariff: 2800, subtotal: 2800 },
    ],
    subtotalNeto: 6400,
    iva: 1216,
    totalConIva: 7616,
  };

  it("arma el resumen con despachos, neto, IVA y total", () => {
    const { resumen } = hojasFacturacion(factura, "Cliente A", "11-2026");
    expect(resumen).toEqual([["Periodo", "11-2026"], ["Cliente", "Cliente A"], ["Despachos", 3], ["Neto", 6400], ["IVA 19%", 1216], ["Total", 7616]]);
  });

  it("el detalle tiene una línea por cliente y zona", () => {
    const { detalle } = hojasFacturacion(factura, "Cliente A", "11-2026");
    expect(detalle).toHaveLength(2);
    expect(detalle[1]).toEqual({ Cliente: "Cliente A", Zona: "Extra Urbana", Despachos: 1, Tarifa: 2800, Subtotal: 2800 });
  });

  it("el periodo usa el mes natural, no el índice", () => {
    expect(periodoFacturacion("2026-10")).toBe("11-2026");
    expect(periodoFacturacion("2027-0")).toBe("01-2027");
  });
});
