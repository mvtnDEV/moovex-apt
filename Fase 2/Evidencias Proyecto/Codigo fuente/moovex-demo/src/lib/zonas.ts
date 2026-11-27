import type { Order } from "./types";
import { isToday } from "./utils";

export type Zone = "Norte" | "Oriente" | "Centro" | "Sur" | "Poniente";

export const ZONE_OF: Record<string, Zone> = {
  Colina: "Norte", Quilicura: "Norte", Huechuraba: "Norte", Conchalí: "Norte", Renca: "Norte", Recoleta: "Norte", Independencia: "Norte",
  Providencia: "Oriente", "Las Condes": "Oriente", Vitacura: "Oriente", "Lo Barnechea": "Oriente", "La Reina": "Oriente", Ñuñoa: "Oriente", Peñalolén: "Oriente", Macul: "Oriente",
  Santiago: "Centro", "San Miguel": "Centro", "Estación Central": "Centro", "Quinta Normal": "Centro",
  "La Florida": "Sur", "Puente Alto": "Sur", "La Pintana": "Sur", "La Granja": "Sur", "El Bosque": "Sur", "San Bernardo": "Sur", "La Cisterna": "Sur", "Pedro Aguirre Cerda": "Sur",
  Maipú: "Poniente", Pudahuel: "Poniente", Cerrillos: "Poniente",
};

export const DRIVERS: Record<Zone, { name: string; plate: string }> = {
  Norte: { name: "Jorge Tapia", plate: "KFLR-42" },
  Oriente: { name: "Camila Rojas", plate: "PXTV-18" },
  Centro: { name: "Luis Maldonado", plate: "HGZS-77" },
  Sur: { name: "Marcelo Vera", plate: "RWNB-05" },
  Poniente: { name: "Daniela Fuentes", plate: "LTCD-31" },
};

export interface RutaZona {
  zone: Zone;
  name: string;
  plate: string;
  transit: number;
  done: number;
  fail: number;
  pct: number;
}

/** Una ruta por zona: conductor, pedidos en camino, entregados hoy, incidencias y avance. */
export function routesByZone(orders: Order[]): RutaZona[] {
  return (Object.keys(DRIVERS) as Zone[]).map((zone) => {
    const delZona = orders.filter((o) => ZONE_OF[o.addressComuna] === zone);
    const transit = delZona.filter((o) => o.status === "IN_TRANSIT").length;
    const done = delZona.filter((o) => o.status === "DELIVERED" && o.deliveredAt && isToday(o.deliveredAt)).length;
    const fail = delZona.filter((o) => o.status === "INCIDENT").length;
    const total = transit + done;
    return { zone, ...DRIVERS[zone], transit, done, fail, pct: total ? Math.round((done / total) * 100) : 0 };
  });
}

/** Las n comunas con más pedidos, de mayor a menor (empate: por nombre). */
export function comunasTop(orders: Order[], n: number): { comuna: string; count: number }[] {
  const cuenta = new Map<string, number>();
  for (const o of orders) cuenta.set(o.addressComuna, (cuenta.get(o.addressComuna) ?? 0) + 1);
  return [...cuenta.entries()]
    .map(([comuna, count]) => ({ comuna, count }))
    .sort((a, b) => b.count - a.count || a.comuna.localeCompare(b.comuna, "es"))
    .slice(0, n);
}
