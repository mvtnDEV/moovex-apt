import { describe, expect, it } from "vitest";
import { ajustarVista, mundoPx } from "./mapa";

const hub = { lat: -33.4569, lng: -70.6483 };
const pa = { lat: -33.61, lng: -70.575 };
const colina = { lat: -33.2, lng: -70.67 };

describe("ajustarVista", () => {
  it("deja todos los puntos dentro del área visible", () => {
    const v = ajustarVista([hub, pa, colina], 390, 844, { insetTop: 180, insetBottom: 235 });
    for (const p of [hub, pa, colina]) {
      const { x, y } = v.project(p);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(390);
      expect(y).toBeGreaterThanOrEqual(180);
      expect(y).toBeLessThanOrEqual(844 - 235);
    }
  });
  it("el norte queda arriba y el este a la derecha", () => {
    const v = ajustarVista([hub, pa, colina], 390, 844);
    expect(v.project(colina).y).toBeLessThan(v.project(pa).y);
    expect(v.project({ lat: hub.lat, lng: -70.5 }).x).toBeGreaterThan(v.project(hub).x);
  });
  it("con un solo punto no revienta y lo deja centrado", () => {
    const v = ajustarVista([hub], 300, 300);
    const { x, y } = v.project(hub);
    expect(Math.abs(x - 150)).toBeLessThan(1);
    expect(Math.abs(y - 150)).toBeLessThan(1);
  });
  it("mundoPx crece hacia el este y hacia el sur", () => {
    expect(mundoPx({ lat: 0, lng: 10 }, 3).x).toBeGreaterThan(mundoPx({ lat: 0, lng: 0 }, 3).x);
    expect(mundoPx({ lat: -10, lng: 0 }, 3).y).toBeGreaterThan(mundoPx({ lat: 10, lng: 0 }, 3).y);
  });
});
