import { describe, expect, it } from "vitest";
import { alLienzo, FIRMA_ALTO, FIRMA_ANCHO, firmaValida, PUNTOS_MINIMOS, trazosAPath } from "./firma";

const linea = (n: number) => Array.from({ length: n }, (_, i) => ({ x: i, y: i }));

describe("alLienzo", () => {
  it("escala del recuadro en pantalla al lienzo fijo", () => {
    expect(alLienzo({ x: 175, y: 70 }, 350, 140)).toEqual({ x: FIRMA_ANCHO / 2, y: FIRMA_ALTO / 2 });
  });

  it("no deja puntos fuera del lienzo", () => {
    expect(alLienzo({ x: -20, y: 999 }, 320, 140)).toEqual({ x: 0, y: FIRMA_ALTO });
  });
});

describe("trazosAPath", () => {
  it("cada trazo empieza con M y sigue con L", () => {
    expect(trazosAPath([[{ x: 1, y: 2 }, { x: 3, y: 4 }], [{ x: 5, y: 6 }, { x: 7, y: 8 }]])).toBe("M1 2 L3 4 M5 6 L7 8");
  });

  it("descarta los toques de un solo punto", () => {
    expect(trazosAPath([[{ x: 1, y: 1 }]])).toBe("");
  });
});

describe("firmaValida", () => {
  it("exige un mínimo de puntos dibujados", () => {
    expect(firmaValida([linea(PUNTOS_MINIMOS - 1)])).toBe(false);
    expect(firmaValida([linea(PUNTOS_MINIMOS)])).toBe(true);
  });

  it("muchos toques sueltos no son una firma", () => {
    expect(firmaValida(Array.from({ length: 30 }, () => [{ x: 1, y: 1 }]))).toBe(false);
  });
});
