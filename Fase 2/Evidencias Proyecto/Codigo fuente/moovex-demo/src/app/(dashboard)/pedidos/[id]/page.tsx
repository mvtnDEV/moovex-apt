"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { StatusBadge, StoreBadge, SubStoreBadge } from "@/components/Badge";
import { Timeline } from "@/components/Timeline";
import { Modal } from "@/components/Modal";
import { formatDateTime } from "@/lib/utils";
import { Button, Field, Panel, PanelTitle, inputClass } from "@/components/ui";
import { MiniMap } from "@/components/MiniMap";
import { imprimirEtiquetas } from "@/lib/imprimir";
import {
  IconArrowIntoBox,
  IconArrowLeft,
  IconCamera,
  IconCheck,
  IconCopy,
  IconPrinter,
  IconRoute,
  IconWarning,
} from "@/components/icons";

const INCIDENT_REASONS = [
  "Dirección no encontrada",
  "Destinatario ausente",
  "Rechazado por cliente",
  "Dirección incorrecta",
  "Local cerrado",
  "Otro",
];

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { currentUser } = useAuth();
  const { getOrderById, stores, receiveOrders, dispatchOrders, markDelivered, markIncident, printLabels } =
    useData();

  const order = getOrderById(params.id);
  const [modal, setModal] = useState<"delivered" | "incident" | null>(null);
  const [avisoImpresion, setAvisoImpresion] = useState("");
  const [receptorName, setReceptorName] = useState("");
  const [receptorRut, setReceptorRut] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [incidentReason, setIncidentReason] = useState(INCIDENT_REASONS[0]);
  const [incidentNote, setIncidentNote] = useState("");
  const [copied, setCopied] = useState(false);

  if (!order) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Panel className="px-5 py-10 text-center">
          <p className="text-sm font-medium text-ink-700">Ese pedido ya no está en la lista</p>
          <p className="mt-1 text-sm text-ink-400">
            Puede haber cambiado de estado o pertenecer a otra tienda.
          </p>
        </Panel>
      </div>
    );
  }

  const store = stores.find((s) => s.id === order.storeId);
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const trackLink = `moovex.cl/track/${order.orderNumber.replace("#", "")}`;

  async function handleImprimir() {
    setAvisoImpresion("");
    const ok = await imprimirEtiquetas([order!], { [order!.storeId]: store?.name ?? order!.storeId });
    if (ok) printLabels([order!.id]);
    else setAvisoImpresion("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo de nuevo.");
  }

  function handleReceive() {
    receiveOrders([order!.id], currentUser?.name ?? "Moovex");
  }

  function handleDispatch() {
    dispatchOrders([order!.id], currentUser?.name ?? "Moovex");
  }

  function confirmDelivered() {
    if (!receptorName.trim()) return;
    markDelivered(
      order!.id,
      receptorName.trim(),
      receptorRut.trim(),
      deliveryNote.trim(),
      currentUser?.name ?? "Moovex"
    );
    setModal(null);
    router.push("/pedidos");
  }

  function confirmIncident() {
    markIncident(order!.id, incidentReason, incidentNote.trim(), currentUser?.name ?? "Moovex");
    setModal(null);
    router.push("/pedidos");
  }

  function copyLink() {
    navigator.clipboard?.writeText(`https://${trackLink}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <BackLink />
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="font-mono text-[26px] font-semibold leading-none tracking-tight text-ink-900">
            {order.orderNumber}
          </h1>
          <StatusBadge status={order.status} />
          {store && <StoreBadge name={store.name} />}
          {order.subStoreName && <SubStoreBadge name={order.subStoreName} />}
          <Button variant="secondary" icon={<IconPrinter size={16} />} onClick={handleImprimir} className="ml-auto">
            Imprimir etiqueta
          </Button>
        </div>
        {avisoImpresion && <p className="mt-2 text-[13px] text-state-incident">{avisoImpresion}</p>}
      </div>

      {(order.status === "PENDING" ||
        order.status === "RECEIVED" ||
        order.status === "IN_TRANSIT") && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-surface px-4 py-3">
          <span className="mr-1 text-[13px] text-ink-500">Siguiente paso</span>
          {order.status === "PENDING" && (
            <Button variant="primary" icon={<IconArrowIntoBox size={16} />} onClick={handleReceive}>
              Recepcionar en bodega
            </Button>
          )}
          {order.status === "RECEIVED" && (
            <Button variant="primary" icon={<IconRoute size={16} />} onClick={handleDispatch}>
              Poner en camino
            </Button>
          )}
          {order.status === "IN_TRANSIT" && (
            <>
              <Button
                variant="primary"
                icon={<IconCheck size={16} />}
                onClick={() => setModal("delivered")}
              >
                Registrar entrega
              </Button>
              <Button
                variant="danger"
                icon={<IconWarning size={16} />}
                onClick={() => setModal("incident")}
              >
                Registrar incidencia
              </Button>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel>
            <PanelTitle>Destinatario</PanelTitle>
            <dl className="divide-y divide-ink-100">
              <Row label="Nombre">{order.customerName}</Row>
              <Row label="Teléfono" mono>
                {order.customerPhone ? (
                  <a href={`tel:${order.customerPhone}`} className="underline-offset-4 hover:underline">
                    {order.customerPhone}
                  </a>
                ) : (
                  "—"
                )}
              </Row>
              {order.customerEmail && <Row label="Correo">{order.customerEmail}</Row>}
              <Row label="Dirección">{order.addressStreet}</Row>
              <Row label="Comuna">{order.addressComuna}</Row>
              {order.addressNotes && <Row label="Referencia">{order.addressNotes}</Row>}
            </dl>
            <div className="border-t border-ink-100 p-3">
              <MiniMap order={order} />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Pedido</PanelTitle>
            <dl className="divide-y divide-ink-100">
              <Row label="N° de pedido" mono>
                {order.orderNumber}
              </Row>
              <Row label="ID de origen" mono>
                {order.sourceId ?? "—"}
              </Row>
              <Row label="Código QR" mono>
                {order.qrCode}
              </Row>
              {isSuperAdmin && (
                <Row label="Código de seguimiento" mono>
                  {order.externalId ?? "—"}
                </Row>
              )}
              <Row label="Bultos">{order.packageCount}</Row>
              <Row label="Ingresado" mono>
                {formatDateTime(order.createdAt)}
              </Row>
              <Row label="Cliente">{store?.name ?? "—"}</Row>
              {order.subStoreName && <Row label="Sub-tienda">{order.subStoreName}</Row>}
            </dl>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel>
            <PanelTitle aside={`${order.events.length} registros`}>Bitácora</PanelTitle>
            <div className="px-5 py-5">
              <Timeline events={order.events} showActor={isSuperAdmin} />
            </div>
          </Panel>

          {order.status === "DELIVERED" && order.evidence && (
            <Panel>
              <PanelTitle>Evidencia de entrega</PanelTitle>
              <div className="px-5 py-5">
                {order.evidence.photoUrl.startsWith("data:image") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={order.evidence.photoUrl} alt="Foto de la entrega" className="max-h-72 w-full rounded-lg border border-ink-100 object-contain" />
                ) : (
                  <div className="flex h-36 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-200 bg-ink-50 text-ink-400">
                    <IconCamera size={22} />
                    <span className="text-xs">Entrega registrada sin foto</span>
                  </div>
                )}
                {order.evidence.signature && (
                  <figure className="mt-3 rounded-lg border border-ink-100 bg-surface p-2">
                    <svg viewBox="0 0 320 140" role="img" aria-label="Firma de quien recibe" className="h-24 w-full text-ink-900">
                      <path d={order.evidence.signature} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <figcaption className="text-center text-xs text-ink-400">Firma de quien recibe</figcaption>
                  </figure>
                )}
                <dl className="mt-4 divide-y divide-ink-100 border-t border-ink-100">
                  <Row label="Recibió">{order.evidence.receptorName}</Row>
                  <Row label="RUT" mono>
                    {order.evidence.receptorRut || "—"}
                  </Row>
                  {order.evidence.note && <Row label="Observación">{order.evidence.note}</Row>}
                  {order.deliveredAt && (
                    <Row label="Fecha" mono>
                      {formatDateTime(order.deliveredAt)}
                    </Row>
                  )}
                </dl>
              </div>
            </Panel>
          )}

          <Panel>
            <PanelTitle>Seguimiento del cliente</PanelTitle>
            <div className="flex items-start gap-4 px-5 py-5">
              <QrGlyph value={order.qrCode} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-ink-500">
                  Link público que ve el destinatario. No expone teléfono ni dirección exacta.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    readOnly
                    value={trackLink}
                    aria-label="Link de seguimiento"
                    className="w-full rounded-md border border-ink-200 bg-ink-50 px-3 py-2 font-mono text-xs text-ink-600"
                  />
                  <Button
                    variant="secondary"
                    onClick={copyLink}
                    icon={copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
                    className="whitespace-nowrap"
                  >
                    {copied ? "Copiado" : "Copiar"}
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      {modal === "delivered" && (
        <Modal
          title="Registrar entrega"
          description={`Pedido ${order.orderNumber} · ${order.addressComuna}`}
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <Field label="Quién recibe" required htmlFor="receptor">
              <input
                id="receptor"
                value={receptorName}
                onChange={(e) => setReceptorName(e.target.value)}
                placeholder="Nombre y apellido"
                className={inputClass}
              />
            </Field>
            <Field label="RUT" htmlFor="rut" hint="Opcional, se imprime en el comprobante.">
              <input
                id="rut"
                value={receptorRut}
                onChange={(e) => setReceptorRut(e.target.value)}
                placeholder="12.345.678-9"
                className={`${inputClass} font-mono`}
              />
            </Field>
            <Field label="Observaciones" htmlFor="nota">
              <textarea
                id="nota"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                rows={3}
                placeholder="Dejado en conserjería, torre B"
                className={inputClass}
              />
            </Field>
            <Button
              variant="primary"
              onClick={confirmDelivered}
              disabled={!receptorName.trim()}
              className="w-full justify-center"
            >
              Confirmar entrega
            </Button>
          </div>
        </Modal>
      )}

      {modal === "incident" && (
        <Modal
          title="Registrar incidencia"
          description={`Pedido ${order.orderNumber} · ${order.addressComuna}`}
          onClose={() => setModal(null)}
        >
          <div className="space-y-4">
            <Field label="Motivo" htmlFor="motivo">
              <select
                id="motivo"
                value={incidentReason}
                onChange={(e) => setIncidentReason(e.target.value)}
                className={inputClass}
              >
                {INCIDENT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Detalle" htmlFor="detalle" hint="Lo lee la tienda al revisar el caso.">
              <textarea
                id="detalle"
                value={incidentNote}
                onChange={(e) => setIncidentNote(e.target.value)}
                rows={3}
                placeholder="Timbre sin respuesta a las 14:20, se reagenda"
                className={inputClass}
              />
            </Field>
            <Button variant="danger" onClick={confirmIncident} className="w-full justify-center">
              Guardar incidencia
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/pedidos"
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:text-ink-900"
    >
      <IconArrowLeft size={15} />
      Pedidos
    </Link>
  );
}

function Row({
  label,
  children,
  mono,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-6 px-5 py-2.5">
      <dt className="shrink-0 text-[13px] text-ink-400">{label}</dt>
      <dd className={`text-right text-[13px] text-ink-900 ${mono ? "font-mono" : ""}`}>
        {children}
      </dd>
    </div>
  );
}

/** QR decorativo derivado del código del pedido: mismo patrón para el mismo pedido. */
function QrGlyph({ value }: { value: string }) {
  const cells: boolean[] = [];
  for (let i = 0; i < 49; i++) {
    const code = value.charCodeAt(i % value.length) + i * 7;
    cells.push(code % 3 !== 0);
  }
  return (
    <div className="grid shrink-0 grid-cols-7 gap-[2px] rounded-lg border border-ink-100 bg-surface p-2.5">
      {cells.map((on, i) => (
        <span
          key={i}
          className="h-[7px] w-[7px] rounded-[1px]"
          style={{ backgroundColor: on ? "var(--ink-900)" : "var(--ink-100)" }}
        />
      ))}
    </div>
  );
}
