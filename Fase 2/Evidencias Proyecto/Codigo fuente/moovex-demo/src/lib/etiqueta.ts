import type { Order } from "./types";

// Etiquetas de envío de 10×15 cm con el mismo diseño que usa SendFlow: entrega, retiro y cambio.
// Funciones puras que arman HTML; la parte que abre la ventana de impresión está en imprimir.ts.

export type TipoServicio = "ENTREGA" | "RETIRO" | "CAMBIO";

export interface Servicio {
  tipo: TipoServicio;
  /** Dirección donde se retira el producto (cambio) */
  retirarEn?: { calle: string; comuna?: string };
  /** Referencias sin los textos técnicos [RETIRO] / [CAMBIO] */
  notas?: string;
}

function separarCalleComuna(texto: string): { calle: string; comuna?: string } {
  const i = texto.lastIndexOf(", ");
  return i > 0 ? { calle: texto.slice(0, i).trim(), comuna: texto.slice(i + 2).trim() } : { calle: texto.trim() };
}

/**
 * Los pedidos de retiro y cambio guardan sus direcciones dentro de addressNotes así:
 *   [RETIRO] Retirar en: <calle>, <comuna> — <notas>
 *   [CAMBIO] Entregar en: <calle>, <comuna> — Retirar en: <calle>, <comuna> — <notas>
 * y marcan la sub-tienda como RETIRO / CAMBIO. Cualquier otro pedido es una entrega normal.
 */
export function parseServicio(o: Pick<Order, "addressNotes" | "subStoreName">): Servicio {
  const notas = (o.addressNotes ?? "").trim();
  const sub = (o.subStoreName ?? "").trim().toUpperCase();
  const marca = /^\[(RETIRO|CAMBIO)\]\s*/i.exec(notas);
  const tipo = marca ? marca[1].toUpperCase() : sub;

  if (tipo !== "RETIRO" && tipo !== "CAMBIO") return { tipo: "ENTREGA", notas: notas || undefined };
  if (!marca) return { tipo, notas: notas || undefined };

  const partes = notas
    .slice(marca[0].length)
    .split(" — ")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tipo === "RETIRO") return { tipo, notas: partes.slice(1).join(" — ") || undefined };

  const iRetiro = partes.findIndex((t) => /^Retirar en:/i.test(t));
  if (iRetiro === -1) return { tipo, notas: partes.slice(1).join(" — ") || undefined };
  return {
    tipo,
    retirarEn: separarCalleComuna(partes[iRetiro].replace(/^Retirar en:\s*/i, "")),
    notas: partes.filter((_, i) => i !== 0 && i !== iRetiro).join(" — ") || undefined,
  };
}

function esc(t: string | null | undefined): string {
  return (t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Enlace de seguimiento que lleva el QR. */
export function trackingUrl(origin: string, o: Pick<Order, "orderNumber">): string {
  return `${origin}/track/${encodeURIComponent(o.orderNumber.replace(/^#/, ""))}`;
}

const REGION = "Región Metropolitana";

function bloque(titulo: string, calle: string, comuna: string | undefined, numero?: number): string {
  return `
        <div class="dir-bloque">
          <div class="dir-titulo">${numero ? `<span class="dir-num">${numero}</span>` : ""}${titulo}</div>
          <div class="dir-calle">${esc(calle)}</div>
          ${comuna ? `<div class="dir-comuna">${esc(comuna)}</div>` : ""}
        </div>`;
}

/** Una etiqueta (HTML). `qrDataUrl` es la imagen del QR ya generada. */
export function etiquetaHTML(o: Order, storeName: string, qrDataUrl: string): string {
  const servicio = parseServicio(o);
  const fecha = new Date(o.createdAt).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
  const esEntrega = servicio.tipo === "ENTREGA";
  const esCambio = servicio.tipo === "CAMBIO";

  const tienda = `
        <div class="lbl">Tienda</div>
        <div class="tienda-row">
          <span class="tienda-nombre">${esc(storeName)}</span>
          ${o.sourceId ? `<span class="tienda-source">${esc(o.sourceId)}</span>` : ""}
        </div>`;
  const telefono = o.customerPhone ? `<div class="lbl">Teléfono</div><div class="val">${esc(o.customerPhone)}</div>` : "";
  const referencias = servicio.notas ? `<div class="lbl">Referencias</div><div class="val notes">${esc(servicio.notas)}</div>` : "";
  const comunaRegion = `${o.addressComuna} · ${REGION}`;

  const cuerpo = esEntrega
    ? `
        <div class="lbl">Destinatario</div>
        <div class="val">${esc(o.customerName)}</div>
        ${telefono}
        <div class="lbl">Dirección de entrega</div>
        <div class="val">${esc(o.addressStreet)}<br>${esc(o.addressComuna)}, ${REGION}</div>
        ${referencias}
        ${tienda}`
    : `
        ${
          esCambio
            ? bloque("ENTREGAR EN", o.addressStreet, comunaRegion, 1) +
              (servicio.retirarEn
                ? bloque("RETIRAR EN", servicio.retirarEn.calle, servicio.retirarEn.comuna, 2)
                : `<div class="dir-bloque"><div class="dir-titulo"><span class="dir-num">2</span>RETIRAR EN</div><div class="dir-comuna">Ver referencias</div></div>`)
            : bloque("RETIRAR EN", o.addressStreet, comunaRegion)
        }
        <div class="lbl">Cliente</div>
        <div class="val">${esc(o.customerName)}</div>
        ${telefono}
        ${referencias}
        ${tienda}`;

  return `
  <div class="label">
    <div class="accent"></div>
    <div class="header">
      <div class="logo">Moov<span>ex</span></div>
      <div class="order-num">${esc(o.orderNumber)}</div>
    </div>
    ${
      esEntrega
        ? ""
        : `<div class="tipo">
      <span class="tipo-grande">${servicio.tipo}</span>
      <span class="tipo-chico">${esCambio ? "Entregar y<br>retirar" : "Retirar<br>producto"}</span>
    </div>`
    }
    <div class="body">
      <div class="info">${cuerpo}
      </div>
      <div class="qr-col">
        <img src="${qrDataUrl}" alt="QR de seguimiento">
        <div class="qr-hint">Escanea para<br>rastrear${esEntrega ? " tu pedido" : ""}</div>
      </div>
    </div>
    <div class="footer">
      <span>${fecha}</span>
      <span>moovex.cl</span>
    </div>
  </div>`;
}

/** Documento completo para imprimir: una etiqueta por hoja de 10×15 cm; abre el diálogo de impresión al cargar. */
export function armarDocumento(etiquetas: string[]): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Etiquetas Moovex</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { margin: 0; size: 10cm 15cm; }
  html, body { width: 10cm; margin: 0; padding: 0; font-family: Arial, sans-serif; background: white; color: #0B1628; }
  .label { width: 10cm; max-width: 10cm; background: white; page-break-after: always; break-after: page; page-break-inside: avoid; }
  .label:last-child { page-break-after: avoid; break-after: avoid; }
  .accent { height: 6px; background: #a3e635; }
  .header { padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #F1F5F9; border-left: 1px solid #E2E8F0; border-right: 1px solid #E2E8F0; }
  .logo { font-size: 18px; font-weight: bold; color: #0B1628; letter-spacing: 0.04em; }
  .logo span { color: #4d7c0f; }
  .order-num { font-size: 22px; font-weight: bold; color: #0B1628; letter-spacing: 0.5px; font-family: monospace; }
  .body { padding: 16px; display: flex; gap: 14px; border-left: 1px solid #E2E8F0; border-right: 1px solid #E2E8F0; }
  .info { flex: 1; min-width: 0; }
  .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #9CA3AF; margin-bottom: 3px; }
  .val { font-size: 15px; font-weight: bold; color: #0B1628; margin-bottom: 12px; line-height: 1.4; }
  .val.notes { font-size: 12px; font-weight: normal; color: #374151; background: #FFFBEB; border-left: 3px solid #F59E0B; padding: 4px 8px; border-radius: 0 4px 4px 0; }
  .tienda-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .tienda-nombre { font-size: 13px; color: #0B1628; }
  .tienda-source { font-size: 15px; font-weight: bold; color: #166534; background: #F0FDF4; padding: 2px 10px; border-radius: 6px; border: 1px solid #BBF7D0; font-family: monospace; }
  .qr-col { display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 100px; }
  .qr-col img { width: 95px; height: 95px; border: 1px solid #E2E8F0; border-radius: 4px; }
  .qr-hint { font-size: 9px; color: #9CA3AF; text-align: center; line-height: 1.4; }
  .footer { padding: 8px 16px; background: #F8FAFC; border: 1px solid #E2E8F0; border-top: 1px solid #F1F5F9; display: flex; justify-content: space-between; font-size: 10px; color: #9CA3AF; }

  /* Retiro y cambio */
  .tipo { display: flex; justify-content: space-between; align-items: baseline; padding: 8px 16px; background: #0B1628; color: #FFFFFF; }
  .tipo-grande { font-size: 30px; font-weight: 900; letter-spacing: 0.04em; line-height: 1; }
  .tipo-chico { font-size: 12px; font-weight: bold; text-align: right; line-height: 1.25; }
  .dir-bloque { margin-bottom: 10px; }
  .dir-bloque + .dir-bloque { border-top: 1px solid #CBD5E1; padding-top: 10px; }
  .dir-titulo { display: flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 900; letter-spacing: 0.08em; margin-bottom: 4px; }
  .dir-num { width: 20px; height: 20px; border-radius: 50%; background: #0B1628; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; }
  .dir-calle { font-size: 17px; font-weight: bold; line-height: 1.2; color: #0B1628; }
  .dir-comuna { font-size: 13px; font-weight: bold; color: #475569; margin-top: 2px; }
</style>
</head>
<body>
  ${etiquetas.join("\n")}
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`;
}
