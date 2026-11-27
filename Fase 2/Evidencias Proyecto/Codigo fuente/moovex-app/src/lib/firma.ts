// Firma de quien recibe: los trazos se guardan como un path SVG sobre un lienzo fijo,
// así se dibuja igual en el celular y en el panel sin importar el tamaño de la pantalla.

export const FIRMA_ANCHO = 320;
export const FIRMA_ALTO = 140;
/** Con menos puntos es un toque accidental, no una firma. */
export const PUNTOS_MINIMOS = 12;

export interface Punto {
  x: number;
  y: number;
}

/** Trazo fijo para las capturas de pantalla (?escena=entregar). */
export const FIRMA_EJEMPLO = "M40 92 L58 54 L70 96 L88 62 L102 90 L126 70 L150 86 L176 52 L184 94 L214 74 L246 82 L282 60";

const acotar = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;

/** Lleva un punto de un recuadro de `ancho` x `alto` píxeles al lienzo fijo de la firma. */
export function alLienzo(p: Punto, ancho: number, alto: number): Punto {
  return { x: acotar((p.x * FIRMA_ANCHO) / ancho, FIRMA_ANCHO), y: acotar((p.y * FIRMA_ALTO) / alto, FIRMA_ALTO) };
}

export function trazosAPath(trazos: Punto[][]): string {
  return trazos
    .filter((t) => t.length > 1)
    .map((t) => t.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" "))
    .join(" ");
}

export function firmaValida(trazos: Punto[][]): boolean {
  return trazos.filter((t) => t.length > 1).reduce((n, t) => n + t.length, 0) >= PUNTOS_MINIMOS;
}
