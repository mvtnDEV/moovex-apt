/** Lado mayor de la foto de evidencia, en píxeles. */
export const LADO_MAXIMO = 480;

/** Medidas de la foto reducida: conserva la proporción y nunca agranda. */
export function medidaReducida(ancho: number, alto: number, maximo = LADO_MAXIMO): { ancho: number; alto: number } {
  const factor = Math.min(1, maximo / Math.max(ancho, alto, 1));
  return { ancho: Math.max(1, Math.round(ancho * factor)), alto: Math.max(1, Math.round(alto * factor)) };
}
