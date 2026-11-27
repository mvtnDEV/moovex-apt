// Hora 24 h (la de Intl en es-CL sale "11:34 a. m." según el motor)
export function hhmm(t?: number | null): string {
  if (!t) return "—";
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
