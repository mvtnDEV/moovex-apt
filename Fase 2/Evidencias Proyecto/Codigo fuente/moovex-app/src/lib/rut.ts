const limpio = (rut: string) => rut.replace(/[^0-9kK]/g, "").toUpperCase();

function dv(cuerpo: string): string {
  let suma = 0;
  let m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * m;
    m = m < 7 ? m + 1 : 2;
  }
  const r = 11 - (suma % 11);
  return r === 11 ? "0" : r === 10 ? "K" : String(r);
}

export function rutValido(rut: string): boolean {
  const c = limpio(rut);
  if (!/^\d{7,8}[0-9K]$/.test(c)) return false;
  return dv(c.slice(0, -1)) === c.slice(-1);
}

export function formatRut(rut: string): string {
  const c = limpio(rut);
  if (c.length < 2) return c;
  const cuerpo = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cuerpo}-${c.slice(-1)}`;
}
