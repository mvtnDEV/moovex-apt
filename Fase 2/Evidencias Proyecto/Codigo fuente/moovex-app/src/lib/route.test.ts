import { describe, expect, it } from "vitest";
import { orderStops } from "./route";

const p = (id: string, x: number, y: number) => ({ id, x, y });

describe("orderStops", () => {
  it("parte por la parada más cercana a la bodega y sigue por la más cercana", () => {
    const hub = { x: 0, y: 0 };
    const out = orderStops(hub, [p("lejos", 100, 0), p("cerca", 10, 0), p("medio", 50, 0)]);
    expect(out.map((s) => s.id)).toEqual(["cerca", "medio", "lejos"]);
  });

  it("no pierde ni duplica paradas", () => {
    const hub = { x: 5, y: 5 };
    const pts = [p("a", 1, 9), p("b", 9, 1), p("c", 5, 6), p("d", 0, 0)];
    const out = orderStops(hub, pts);
    expect(out.map((s) => s.id).sort()).toEqual(["a", "b", "c", "d"]);
  });
});

import { haversineKm, kmCalle, optimizeRoute, tourKm } from "./route";

const hub = { lat: -33.4569, lng: -70.6483 };
const ll = (id: string, lat: number, lng: number) => ({ id, lat, lng });

describe("haversineKm", () => {
  it("Santiago centro → Puente Alto ronda los 18 km en línea recta", () => {
    const d = haversineKm(hub, { lat: -33.61, lng: -70.575 });
    expect(d).toBeGreaterThan(16);
    expect(d).toBeLessThan(21);
  });
  it("misma posición = 0 km", () => {
    expect(haversineKm(hub, hub)).toBe(0);
  });
});

describe("optimizeRoute", () => {
  const paradas = [
    ll("pa", -33.61, -70.575),
    ll("maipu", -33.51, -70.758),
    ll("lascondes", -33.4084, -70.567),
    ll("quilicura", -33.36, -70.73),
    ll("laflorida", -33.523, -70.585),
    ll("providencia", -33.4314, -70.6093),
    ll("pudahuel", -33.44, -70.76),
    ll("sanbernardo", -33.592, -70.7),
  ];

  it("no pierde ni duplica paradas", () => {
    const out = optimizeRoute(hub, paradas);
    expect(out.map((s) => s.id).sort()).toEqual(paradas.map((s) => s.id).sort());
  });

  it("nunca es peor que el vecino más cercano", () => {
    const opt = tourKm(hub, optimizeRoute(hub, paradas));
    // vecino más cercano (referencia)
    const pend = [...paradas];
    const nn: typeof paradas = [];
    let cur: { lat: number; lng: number } = hub;
    while (pend.length) {
      let b = 0;
      for (let i = 1; i < pend.length; i++) if (kmCalle(cur, pend[i]) < kmCalle(cur, pend[b])) b = i;
      cur = pend.splice(b, 1)[0];
      nn.push(cur as (typeof paradas)[number]);
    }
    expect(opt).toBeLessThanOrEqual(tourKm(hub, nn) + 1e-9);
  });

  it("es igual de bueno que probar todos los órdenes (óptimo) con pocas paradas", () => {
    const pocas = paradas.slice(0, 6);
    const permutaciones = <T,>(xs: T[]): T[][] =>
      xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutaciones([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
    const optimo = Math.min(...permutaciones(pocas).map((p) => tourKm(hub, p)));
    expect(tourKm(hub, optimizeRoute(hub, pocas))).toBeCloseTo(optimo, 6);
  });

  it("con menos de 3 paradas devuelve lo mismo", () => {
    expect(optimizeRoute(hub, paradas.slice(0, 2)).map((s) => s.id)).toEqual(["pa", "maipu"]);
  });
});

import { optimizeOrder } from "./route";

describe("optimizeOrder (con cualquier distancia)", () => {
  it("encuentra el óptimo en una línea: ida y vuelta por el orden natural", () => {
    // bodega en 0, paradas en posiciones 5, 1, 3 sobre una recta
    const pos = [0, 5, 1, 3];
    const d = (i: number, j: number) => Math.abs(pos[i] - pos[j]);
    const orden = optimizeOrder(3, d);
    const largo = [0, ...orden, 0].reduce((s, x, k, a) => (k ? s + d(a[k - 1], x) : 0), 0);
    expect(largo).toBe(10); // 0→1→3→5→0
  });
  it("respeta una matriz asimétrica (tiempos reales no son simétricos)", () => {
    const m = [
      [0, 1, 9, 9],
      [9, 0, 1, 9],
      [9, 9, 0, 1],
      [1, 9, 9, 0],
    ];
    expect(optimizeOrder(3, (i, j) => m[i][j])).toEqual([1, 2, 3]);
  });
});
