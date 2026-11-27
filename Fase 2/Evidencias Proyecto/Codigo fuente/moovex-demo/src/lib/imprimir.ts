import { armarDocumento, etiquetaHTML, trackingUrl } from "./etiqueta";
import type { Order } from "./types";

/**
 * Abre una ventana con las etiquetas de 10×15 cm (una por pedido, con su QR de seguimiento) y lanza la impresión,
 * igual que SendFlow. Devuelve false si el navegador bloqueó la ventana emergente.
 */
export async function imprimirEtiquetas(orders: Order[], nombresTienda: Record<string, string>): Promise<boolean> {
  // La ventana se abre YA (dentro del clic) para que el navegador no la bloquee; el contenido se escribe después.
  const ventana = window.open("", "_blank");
  if (!ventana) return false;
  ventana.document.write('<p style="font:14px Arial;padding:24px;color:#475569">Preparando etiquetas…</p>');

  const QRCode = (await import("qrcode")).default;
  const origen = window.location.origin;
  const etiquetas = await Promise.all(
    orders.map(async (o) => {
      const qr = await QRCode.toDataURL(trackingUrl(origen, o), {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 240,
        color: { dark: "#0B1628", light: "#FFFFFF" },
      });
      return etiquetaHTML(o, nombresTienda[o.storeId] ?? o.storeId, qr);
    })
  );

  ventana.document.open();
  ventana.document.write(armarDocumento(etiquetas));
  ventana.document.close();
  return true;
}
