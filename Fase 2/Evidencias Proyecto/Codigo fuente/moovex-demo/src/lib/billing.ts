import type { Order, Store } from "./types";

export type Zone = "Urbana" | "Extra Urbana" | "Rural";
export const ZONES: Zone[] = ["Urbana", "Extra Urbana", "Rural"];
export const DEFAULT_TARIFFS: Record<Zone, number> = { Urbana: 1800, "Extra Urbana": 2800, Rural: 4200 };
export const ZONE_COLOR: Record<Zone, string> = { Urbana: "#0e1622", "Extra Urbana": "#2f8577", Rural: "#c08a2e" };

const COMUNAS_EXTRA_URBANAS = ["colina", "padre hurtado"];
const COMUNAS_RURALES = ["paine", "pirque", "til til", "tiltil", "melipilla", "peñaflor", "penaflor", "isla de maipo", "lampa"];

const normalizar = (t: string) => t.toLowerCase().trim().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Zona de cobro según la comuna de entrega. Misma regla que SendFlow: rural y extra urbana por lista, el resto urbana. */
export function zoneForComuna(comuna: string): Zone {
  const c = normalizar(comuna);
  if (COMUNAS_RURALES.some((r) => c.includes(r) || r.includes(c))) return "Rural";
  if (COMUNAS_EXTRA_URBANAS.some((e) => c.includes(e) || e.includes(c))) return "Extra Urbana";
  return "Urbana";
}

/** Los últimos 6 meses con el actual primero. `value` es "año-índice de mes" (octubre = 9). */
export function monthOptions(now: Date = new Date()): { value: string; label: string }[] {
  const opts = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(d);
    opts.push({ value: `${d.getFullYear()}-${d.getMonth()}`, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return opts;
}

export interface BillingRow {
  storeId: string;
  storeName: string;
  zone: Zone;
  count: number;
  tariff: number;
  subtotal: number;
}

export interface Billing {
  /** Pedidos entregados en el mes (y del cliente filtrado) que se cobran */
  billable: Order[];
  rows: BillingRow[];
  subtotalNeto: number;
  iva: number;
  totalConIva: number;
  byZone: { zone: Zone; amount: number; count: number }[];
}

/** Cobro del mes: despachos entregados valorizados por cliente y zona, más IVA 19%. `storeFilter` es un id de cliente o "ALL". */
export function buildBilling(
  orders: Order[],
  stores: Pick<Store, "id" | "name">[],
  month: string,
  storeFilter: string,
  tariffs: Record<Zone, number> = DEFAULT_TARIFFS
): Billing {
  const [year, monthIdx] = month.split("-").map(Number);
  const billable = orders.filter((o) => {
    if (o.status !== "DELIVERED" || !o.deliveredAt) return false;
    const d = new Date(o.deliveredAt);
    if (d.getFullYear() !== year || d.getMonth() !== monthIdx) return false;
    return storeFilter === "ALL" || o.storeId === storeFilter;
  });

  const rows: BillingRow[] = [];
  const relevantes = storeFilter === "ALL" ? stores : stores.filter((s) => s.id === storeFilter);
  for (const store of relevantes) {
    for (const zone of ZONES) {
      const count = billable.filter((o) => o.storeId === store.id && zoneForComuna(o.addressComuna) === zone).length;
      if (count === 0) continue;
      rows.push({ storeId: store.id, storeName: store.name, zone, count, tariff: tariffs[zone], subtotal: count * tariffs[zone] });
    }
  }

  const subtotalNeto = rows.reduce((sum, r) => sum + r.subtotal, 0);
  const iva = Math.round(subtotalNeto * 0.19);
  const byZone = ZONES.map((zone) => ({
    zone,
    amount: rows.filter((r) => r.zone === zone).reduce((s, r) => s + r.subtotal, 0),
    count: rows.filter((r) => r.zone === zone).reduce((s, r) => s + r.count, 0),
  }));
  return { billable, rows, subtotalNeto, iva, totalConIva: subtotalNeto + iva, byZone };
}
