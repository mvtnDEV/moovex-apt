// Orden de visita de las paradas de un conductor. Copia de moovex-app/src/lib/route.ts (mantenerlas iguales).
// Vecino más cercano mejorado con 2-opt y Or-opt; no necesita internet.
export function orderStops<T extends { x: number; y: number }>(hub: { x: number; y: number }, stops: T[]): T[] {
  const pendientes = [...stops];
  const out: T[] = [];
  let actual = hub;
  while (pendientes.length) {
    let mejor = 0;
    for (let i = 1; i < pendientes.length; i++) {
      if (dist(actual, pendientes[i]) < dist(actual, pendientes[mejor])) mejor = i;
    }
    actual = pendientes.splice(mejor, 1)[0];
    out.push(actual as T);
  }
  return out;
}

export function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// El mapa esquemático mide ~1000 unidades para ~40 km de Santiago
export const KM_POR_UNIDAD = 0.04;

// ── Distancias reales y optimización de la ruta ──

export interface LatLng {
  lat: number;
  lng: number;
}

/** Las calles no son línea recta: se estima ~35% más que la distancia aérea. */
export const FACTOR_CALLES = 1.35;

/** Distancia aérea en km entre dos puntos (fórmula de Haversine). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Km estimados por calle entre dos puntos. */
export const kmCalle = (a: LatLng, b: LatLng) => haversineKm(a, b) * FACTOR_CALLES;

/** Largo del recorrido bodega → paradas en orden → (opcional) vuelta a la bodega. */
export function tourKm(hub: LatLng, stops: LatLng[], volver = true): number {
  let km = 0;
  let prev = hub;
  for (const s of stops) {
    km += kmCalle(prev, s);
    prev = s;
  }
  return volver ? km + kmCalle(prev, hub) : km;
}

/**
 * Mejor orden de visita para n paradas (índices 1..n) saliendo y volviendo a la bodega
 * (índice 0), dada cualquier medida de distancia o tiempo d(i, j). Parte del vecino más
 * cercano y lo mejora con 2-opt (invierte tramos que se cruzan) y Or-opt (mueve paradas
 * sueltas a mejor lugar) hasta que ya no hay mejoras. Con ~20 paradas da el óptimo o muy
 * cerca, al instante y sin internet.
 */
export function optimizeOrder(n: number, d: (i: number, j: number) => number): number[] {
  const idx = Array.from({ length: n }, (_, k) => k + 1);
  if (n < 3) return idx;
  const largo = (t: number[]) => {
    let sum = 0;
    let prev = 0;
    for (const x of t) {
      sum += d(prev, x);
      prev = x;
    }
    return sum + d(prev, 0);
  };
  // 1) Vecino más cercano
  const pend = [...idx];
  let tour: number[] = [];
  let cur = 0;
  while (pend.length) {
    let b = 0;
    for (let i = 1; i < pend.length; i++) if (d(cur, pend[i]) < d(cur, pend[b])) b = i;
    cur = pend.splice(b, 1)[0];
    tour.push(cur);
  }
  let mejor = largo(tour);
  let mejoro = true;
  while (mejoro) {
    mejoro = false;
    // 2) 2-opt: invertir el tramo [i..j]
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 1; j < tour.length; j++) {
        const cand = [...tour.slice(0, i), ...tour.slice(i, j + 1).reverse(), ...tour.slice(j + 1)];
        const l = largo(cand);
        if (l < mejor - 1e-9) {
          tour = cand;
          mejor = l;
          mejoro = true;
        }
      }
    }
    // 3) Or-opt: mover tramos de 1 a 3 paradas a otro lugar (también invertidos)
    for (let len = 1; len <= 3; len++) {
      for (let i = 0; i + len <= tour.length; i++) {
        const tramo = tour.slice(i, i + len);
        const resto = [...tour.slice(0, i), ...tour.slice(i + len)];
        for (let k = 0; k <= resto.length; k++) {
          if (k === i) continue;
          for (const t of [tramo, [...tramo].reverse()]) {
            const cand = [...resto.slice(0, k), ...t, ...resto.slice(k)];
            const l = largo(cand);
            if (l < mejor - 1e-9) {
              tour = cand;
              mejor = l;
              mejoro = true;
            }
          }
        }
      }
    }
  }
  return tour;
}

/** Igual que optimizeOrder, pero para puntos con latitud y longitud (distancia por calle estimada). */
export function optimizeRoute<T extends LatLng>(hub: LatLng, stops: T[]): T[] {
  const pt = (i: number) => (i === 0 ? hub : stops[i - 1]);
  return optimizeOrder(stops.length, (i, j) => kmCalle(pt(i), pt(j))).map((i) => stops[i - 1]);
}

/** Orden "simple" por calles estimadas: siempre la parada más cercana a la anterior. Sirve de referencia para medir el ahorro. */
export function vecinoMasCercano<T extends LatLng>(hub: LatLng, stops: T[]): T[] {
  const pend = [...stops];
  const out: T[] = [];
  let cur: LatLng = hub;
  while (pend.length) {
    let b = 0;
    for (let i = 1; i < pend.length; i++) if (kmCalle(cur, pend[i]) < kmCalle(cur, pend[b])) b = i;
    cur = pend.splice(b, 1)[0];
    out.push(cur as T);
  }
  return out;
}
