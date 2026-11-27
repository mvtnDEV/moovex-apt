import { describe, expect, it } from "vitest";
import { formatRut, rutValido } from "./rut";

describe("rut", () => {
  it("valida el dígito verificador", () => {
    expect(rutValido("11.111.111-1")).toBe(true);
    expect(rutValido("12.345.678-5")).toBe(true);
    expect(rutValido("12.345.678-4")).toBe(false);
    expect(rutValido("abc")).toBe(false);
  });
  it("acepta K mayúscula o minúscula", () => {
    expect(rutValido("10.000.013-k")).toBe(true);
  });
  it("formatea con puntos y guion", () => {
    expect(formatRut("123456785")).toBe("12.345.678-5");
  });
});
