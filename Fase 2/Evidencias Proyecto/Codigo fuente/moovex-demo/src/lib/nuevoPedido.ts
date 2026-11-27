import { COMUNA_LATLNG } from "./geo";
import type { Order } from "./types";

const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const POR_NORMALIZADA = new Map(Object.keys(COMUNA_LATLNG).map((c) => [sinTildes(c), c]));

/** Devuelve el nombre oficial de la comuna (ignorando mayúsculas y tildes) o null si no se conoce. */
export function normalizarComuna(texto: string): string | null {
  return POR_NORMALIZADA.get(sinTildes(texto)) ?? null;
}

export interface NuevoPedidoInput {
  storeId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  addressStreet: string;
  addressComuna: string;
  addressNotes?: string;
  packageCount: number;
  externalId?: string;
}

const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");

/** Pedido manual nuevo (PENDING). `seq` distingue pedidos creados en el mismo instante. */
export function buildOrder(input: NuevoPedidoInput, now: Date, seq: number): Order {
  const createdAt = now.toISOString();
  return {
    id: `c${now.getTime().toString(36)}${seq.toString(36)}${hex(8)}`,
    orderNumber: `#${100000 + ((now.getTime() + seq) % 900000)}`,
    qrCode: `mn_${hex(8)}`,
    sourceId: null,
    externalId: input.externalId || null,
    storeId: input.storeId,
    platform: "MANUAL",
    customerName: input.customerName,
    customerPhone: input.customerPhone || null,
    customerEmail: input.customerEmail || null,
    addressStreet: input.addressStreet,
    addressComuna: input.addressComuna,
    addressNotes: input.addressNotes || undefined,
    packageCount: input.packageCount,
    status: "PENDING",
    createdAt,
    events: [{ id: `e${hex(10)}`, status: "PENDING", note: "Pedido creado", createdBy: "Panel", createdAt }],
  };
}

/** Parte un CSV en filas de campos: soporta comillas, comillas dobles escapadas, BOM, \r\n y separador , o ;. */
function leerFilas(texto: string): string[][] {
  const limpio = texto.replace(/^﻿/, "");
  const primera = limpio.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let entre = false;
  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (entre) {
      if (c === '"' && limpio[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') entre = false;
      else campo += c;
    } else if (c === '"') entre = true;
    else if (c === sep) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && limpio[i + 1] === "\n") i++;
      fila.push(campo);
      campo = "";
      if (fila.some((x) => x.trim() !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((x) => x.trim() !== "")) filas.push(fila);
  return filas;
}

/** Texto del archivo: UTF-8 y, si no lo es (CSV de Excel en español), Windows-1252. */
export function decodificarCsv(datos: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(datos);
  } catch {
    return new TextDecoder("windows-1252").decode(datos);
  }
}

/** Referencia automática estable para filas sin referencia: el mismo contenido da siempre la misma, así reimportar no duplica. */
function referenciaAuto(...campos: (string | number)[]): string {
  let h = 5381;
  for (const c of campos.join("|").toLowerCase()) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return `auto-${(h >>> 0).toString(36)}`;
}

export interface ResultadoCsv {
  accepted: Order[];
  rejected: { fila: number; motivo: string }[];
}

/** Columnas: cliente, telefono, email, direccion, comuna, bultos, referencia. La fila 1 es el encabezado. */
export function parseCsv(texto: string, storeId: string, now: Date): ResultadoCsv {
  const [, ...datos] = leerFilas(texto);
  const accepted: Order[] = [];
  const rejected: ResultadoCsv["rejected"] = [];
  const referencias = new Set<string>();
  datos.forEach((c, i) => {
    const fila = i + 2;
    const [cliente = "", telefono = "", email = "", direccion = "", comunaTxt = "", bultosTxt = "", referencia = ""] = c.map((x) => x.trim());
    const rechazar = (motivo: string) => rejected.push({ fila, motivo });
    if (!cliente) return rechazar("Falta el cliente");
    if (!direccion) return rechazar("Falta la dirección");
    const comuna = normalizarComuna(comunaTxt);
    if (!comuna) return rechazar(`Comuna desconocida: "${comunaTxt}"`);
    const bultos = Number(bultosTxt);
    if (!Number.isInteger(bultos) || bultos < 1) return rechazar(`Bultos inválidos: "${bultosTxt}"`);
    const ref = referencia || referenciaAuto(cliente, direccion, comuna, bultos);
    if (referencias.has(ref)) return rechazar(referencia ? `Referencia repetida: ${referencia}` : "Fila repetida en el archivo");
    referencias.add(ref);
    accepted.push(
      buildOrder(
        { storeId, customerName: cliente, customerPhone: telefono, customerEmail: email, addressStreet: direccion, addressComuna: comuna, packageCount: bultos, externalId: ref },
        now,
        accepted.length,
      ),
    );
  });
  return { accepted, rejected };
}

export const CSV_EJEMPLO = [
  "cliente,telefono,email,direccion,comuna,bultos,referencia",
  "Camila Soto,+56911110001,camila@mail.cl,Av. Apoquindo 4500,Las Condes,1,EJ-001",
  "Pedro Muñoz,+56911110002,,Av. Providencia 1234,Providencia,2,EJ-002",
  "Valentina Rojas,+56911110003,vale@mail.cl,Irarrázaval 2800,Ñuñoa,1,EJ-003",
  "Diego Fuentes,+56911110004,,Av. Vitacura 5600,Vitacura,3,EJ-004",
  "Javiera Araya,+56911110005,,Av. Departamental 900,La Florida,1,EJ-005",
  "Nicolás Vera,+56911110006,,Camino a Melipilla 8700,Maipú,2,EJ-006",
  "Sofía Castro,+56911110007,,Camino Chacabuco 300,Colina,1,EJ-007",
  "Matías León,+56911110008,,Gran Avenida 6000,San Miguel,1,EJ-008",
].join("\n");
