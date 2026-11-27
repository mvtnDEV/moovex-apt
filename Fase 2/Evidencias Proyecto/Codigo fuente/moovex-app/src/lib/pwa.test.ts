/// <reference types="node" />
import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rutaPublica } from "./pwa";

const publico = (archivo: string) => new URL(`../../public/${archivo}`, import.meta.url);

describe("PWA", () => {
  it("arma las rutas con o sin carpeta base", () => {
    expect(rutaPublica("", "sw.js")).toBe("/sw.js");
    expect(rutaPublica("/app", "sw.js")).toBe("/app/sw.js");
    expect(rutaPublica("/app/", "")).toBe("/app/");
  });

  it("el manifiesto es instalable y sus iconos existen", () => {
    const m = JSON.parse(readFileSync(publico("manifest.webmanifest"), "utf8"));
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("./");
    expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    for (const i of m.icons) expect(existsSync(publico(i.src))).toBe(true);
  });

  it("hay un service worker que atiende las peticiones", () => {
    expect(readFileSync(publico("sw.js"), "utf8")).toContain('addEventListener("fetch"');
  });
});
