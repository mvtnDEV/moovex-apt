import type { Order } from "./types";

/** Posición esquemática de cada comuna en un mapa 1000×620 (no es cartografía real). */
export const HUB = { x: 470, y: 292, name: "Bodega Moovex · Santiago" };

export const COMUNA_XY: Record<string, { x: number; y: number }> = {
  Santiago: { x: 470, y: 292 },
  Providencia: { x: 560, y: 268 },
  "Las Condes": { x: 690, y: 236 },
  Vitacura: { x: 655, y: 176 },
  "Lo Barnechea": { x: 790, y: 150 },
  "La Reina": { x: 700, y: 312 },
  Ñuñoa: { x: 590, y: 322 },
  Peñalolén: { x: 720, y: 388 },
  Macul: { x: 620, y: 384 },
  "San Miguel": { x: 500, y: 388 },
  "La Florida": { x: 690, y: 468 },
  "Puente Alto": { x: 760, y: 548 },
  "La Pintana": { x: 610, y: 552 },
  "La Granja": { x: 560, y: 470 },
  "El Bosque": { x: 480, y: 500 },
  "San Bernardo": { x: 420, y: 582 },
  "La Cisterna": { x: 452, y: 448 },
  "Pedro Aguirre Cerda": { x: 400, y: 396 },
  Cerrillos: { x: 330, y: 400 },
  Maipú: { x: 250, y: 420 },
  "Estación Central": { x: 380, y: 300 },
  "Quinta Normal": { x: 350, y: 240 },
  Pudahuel: { x: 230, y: 250 },
  Renca: { x: 340, y: 170 },
  Quilicura: { x: 370, y: 90 },
  Conchalí: { x: 430, y: 150 },
  Huechuraba: { x: 500, y: 110 },
  Recoleta: { x: 480, y: 210 },
  Independencia: { x: 440, y: 240 },
  Colina: { x: 470, y: 30 },
};

export function comunaPos(comuna: string) {
  return COMUNA_XY[comuna] ?? HUB;
}

/**
 * Centro aproximado de cada comuna (latitud, longitud). El mapa dibuja con COMUNA_XY
 * (esquemático), pero las distancias y el orden de la ruta se calculan con estas
 * coordenadas reales para que los kilómetros sean creíbles.
 */
export const COMUNA_LATLNG: Record<string, { lat: number; lng: number }> = {
  Santiago: { lat: -33.4569, lng: -70.6483 },
  Providencia: { lat: -33.4314, lng: -70.6093 },
  "Las Condes": { lat: -33.4084, lng: -70.567 },
  Vitacura: { lat: -33.386, lng: -70.574 },
  "Lo Barnechea": { lat: -33.35, lng: -70.52 },
  "La Reina": { lat: -33.445, lng: -70.54 },
  Ñuñoa: { lat: -33.457, lng: -70.599 },
  Peñalolén: { lat: -33.485, lng: -70.53 },
  Macul: { lat: -33.49, lng: -70.599 },
  "San Miguel": { lat: -33.497, lng: -70.65 },
  "La Florida": { lat: -33.523, lng: -70.585 },
  "Puente Alto": { lat: -33.61, lng: -70.575 },
  "La Pintana": { lat: -33.585, lng: -70.635 },
  "La Granja": { lat: -33.538, lng: -70.62 },
  "El Bosque": { lat: -33.562, lng: -70.676 },
  "San Bernardo": { lat: -33.592, lng: -70.7 },
  "La Cisterna": { lat: -33.53, lng: -70.664 },
  "Pedro Aguirre Cerda": { lat: -33.493, lng: -70.67 },
  Cerrillos: { lat: -33.495, lng: -70.716 },
  Maipú: { lat: -33.51, lng: -70.758 },
  "Estación Central": { lat: -33.451, lng: -70.682 },
  "Quinta Normal": { lat: -33.435, lng: -70.697 },
  Pudahuel: { lat: -33.44, lng: -70.76 },
  Renca: { lat: -33.404, lng: -70.718 },
  Quilicura: { lat: -33.36, lng: -70.73 },
  Conchalí: { lat: -33.385, lng: -70.675 },
  Huechuraba: { lat: -33.365, lng: -70.637 },
  Recoleta: { lat: -33.4, lng: -70.64 },
  Independencia: { lat: -33.417, lng: -70.66 },
  Colina: { lat: -33.2, lng: -70.67 },
};

export const HUB_LATLNG = COMUNA_LATLNG.Santiago;

export function comunaLatLng(comuna: string) {
  return COMUNA_LATLNG[comuna] ?? HUB_LATLNG;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Posición del pedido en el mapa real: centro de su comuna más un desvío fijo. Igual que moovex-demo/src/lib/geo.ts. */
export function pedidoLatLng(o: Order): { lat: number; lng: number } {
  const c = COMUNA_LATLNG[o.addressComuna] ?? HUB_LATLNG;
  const dx = ((hash(o.id + "x") % 1000) / 1000 - 0.5) * 0.024;
  const dy = ((hash(o.id + "y") % 1000) / 1000 - 0.5) * 0.024;
  return { lat: c.lat + dy, lng: c.lng + dx };
}
