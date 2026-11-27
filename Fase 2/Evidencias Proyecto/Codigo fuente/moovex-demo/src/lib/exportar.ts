import type { Billing } from "./billing";
import { STATUS_META } from "./statusMeta";
import type { Order } from "./types";

/** Columnas de la planilla, en el mismo orden que la de SendFlow. */
export const COLUMNAS = [
  "N° Pedido", "ID Origen", "Sub-tienda", "Tienda", "Cliente", "Teléfono", "Email", "Dirección", "Comuna",
  "Región", "Bultos", "Estado", "Creado", "Entregado",
] as const;

export type FilaExcel = Record<(typeof COLUMNAS)[number], string | number>;

/** Una fila por pedido. `nombresTienda` traduce el id de la tienda a su nombre. */
export function filasExcel(orders: Order[], nombresTienda: Record<string, string>): FilaExcel[] {
  return orders.map((o) => ({
    "N° Pedido": o.orderNumber,
    "ID Origen": o.sourceId ?? "—",
    "Sub-tienda": o.subStoreName || "—",
    Tienda: nombresTienda[o.storeId] ?? o.storeId,
    Cliente: o.customerName,
    Teléfono: o.customerPhone ?? "",
    Email: o.customerEmail ?? "",
    Dirección: o.addressStreet,
    Comuna: o.addressComuna,
    Región: "Región Metropolitana",
    Bultos: o.packageCount,
    Estado: STATUS_META[o.status]?.label ?? o.status,
    Creado: new Date(o.createdAt).toLocaleString("es-CL"),
    Entregado: o.deliveredAt ? new Date(o.deliveredAt).toLocaleString("es-CL") : "",
  }));
}

export function nombreArchivo(periodo: "hoy" | "historial", fecha: Date = new Date()): string {
  const dd = String(fecha.getDate()).padStart(2, "0");
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  return `moovex_pedidos_${periodo}_${dd}-${mm}-${fecha.getFullYear()}.xlsx`;
}

/** Descarga la planilla .xlsx con los pedidos recibidos. Devuelve cuántas filas escribió. */
export async function exportarExcel(
  orders: Order[],
  nombresTienda: Record<string, string>,
  periodo: "hoy" | "historial"
): Promise<number> {
  const filas = filasExcel(orders, nombresTienda);
  if (filas.length === 0) return 0;
  const XLSX = await import("xlsx");
  const hoja = XLSX.utils.json_to_sheet(filas, { header: [...COLUMNAS] });
  hoja["!cols"] = [12, 14, 16, 20, 22, 14, 24, 28, 16, 20, 14, 8, 14, 20, 20].map((wch) => ({ wch }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "Pedidos");
  XLSX.writeFile(libro, nombreArchivo(periodo));
  return filas.length;
}

export type ResumenFactura = Pick<Billing, "rows" | "subtotalNeto" | "iva" | "totalConIva">;

/** Hojas de la planilla de facturación: resumen con neto, IVA y total, y detalle por cliente y zona. */
export function hojasFacturacion(f: ResumenFactura, cliente: string, periodo: string) {
  const detalle = f.rows.map((r) => ({ Cliente: r.storeName, Zona: r.zone, Despachos: r.count, Tarifa: r.tariff, Subtotal: r.subtotal }));
  const resumen: (string | number)[][] = [
    ["Periodo", periodo],
    ["Cliente", cliente],
    ["Despachos", f.rows.reduce((n, r) => n + r.count, 0)],
    ["Neto", f.subtotalNeto],
    ["IVA 19%", f.iva],
    ["Total", f.totalConIva],
  ];
  return { detalle, resumen };
}

/** Periodo "MM-AAAA" a partir del valor de monthOptions ("año-índice de mes"). */
export function periodoFacturacion(mes: string): string {
  const [anio, indice] = mes.split("-").map(Number);
  return `${String(indice + 1).padStart(2, "0")}-${anio}`;
}

/** Descarga la facturación del periodo en Excel. Devuelve cuántas líneas de detalle escribió. */
export async function exportarFacturacion(f: ResumenFactura, mes: string, cliente: string): Promise<number> {
  if (f.rows.length === 0) return 0;
  const periodo = periodoFacturacion(mes);
  const { detalle, resumen } = hojasFacturacion(f, cliente, periodo);
  const XLSX = await import("xlsx");
  const libro = XLSX.utils.book_new();
  const hojaResumen = XLSX.utils.aoa_to_sheet(resumen);
  hojaResumen["!cols"] = [{ wch: 14 }, { wch: 26 }];
  const hojaDetalle = XLSX.utils.json_to_sheet(detalle);
  hojaDetalle["!cols"] = [{ wch: 24 }, { wch: 14 }, { wch: 11 }, { wch: 10 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(libro, hojaResumen, "Resumen");
  XLSX.utils.book_append_sheet(libro, hojaDetalle, "Detalle");
  XLSX.writeFile(libro, `moovex_facturacion_${periodo}.xlsx`);
  return detalle.length;
}
