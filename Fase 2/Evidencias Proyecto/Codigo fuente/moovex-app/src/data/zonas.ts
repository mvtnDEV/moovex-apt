// Zonas de reparto y conductores. Copia de las constantes de moovex-demo/src/lib/zonas.ts (mantenerlas iguales).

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

/** Zona del conductor de esta app: su ruta del día son los pedidos en camino de esa zona. */
export const ZONA_CONDUCTOR: Zone = "Oriente";
