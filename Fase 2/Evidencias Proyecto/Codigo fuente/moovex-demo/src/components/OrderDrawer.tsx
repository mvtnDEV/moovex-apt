"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Order } from "@/lib/types";
import { StatusBadge } from "./Badge";
import { Timeline } from "./Timeline";
import { Button } from "./ui";
import { IconArrowRight, IconClose, IconPhone, IconPin, IconPrinter } from "./icons";

/** Vista rápida lateral: revisar un pedido sin salir de la lista. */
export function OrderDrawer({
  order,
  storeName,
  onClose,
  onReceive,
  onDispatch,
  onPrint,
}: {
  order: Order | null;
  storeName?: string;
  onClose: () => void;
  onReceive: (id: string) => void;
  onDispatch: (id: string) => void;
  onPrint?: (order: Order) => void;
}) {
  useEffect(() => {
    if (!order) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Pedido ${order.orderNumber}`}>
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[440px] animate-fade-in flex-col bg-surface shadow-pop">
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
          <div className="min-w-0">
            <p className="font-mono text-[19px] font-semibold tracking-tight text-ink-900">{order.orderNumber}</p>
            <p className="mt-1 truncate text-[13px] text-ink-500">
              {storeName ?? order.storeId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <button onClick={onClose} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-900" aria-label="Cerrar">
              <IconClose size={18} />
            </button>
          </div>
        </div>

        <div className="scroll-slim flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-400">Destinatario</p>
            <p className="mt-2 text-[15px] font-medium text-ink-900">{order.customerName}</p>
            <p className="mt-2 flex items-start gap-2 text-[13px] text-ink-600">
              <IconPin size={15} className="mt-px shrink-0 text-ink-300" />
              {order.addressStreet}, {order.addressComuna}
            </p>
            {order.customerPhone && (
              <p className="mt-1.5 flex items-center gap-2 font-mono text-[13px] text-ink-600">
                <IconPhone size={15} className="text-ink-300" />
                {order.customerPhone}
              </p>
            )}
            <p className="mt-3 text-xs text-ink-400">
              {order.packageCount} {order.packageCount === 1 ? "bulto" : "bultos"}
              {order.addressNotes ? ` · ${order.addressNotes}` : ""}
            </p>
          </section>

          {order.incidentReason && (
            <p className="rounded-lg border border-[#e3c2bc] bg-[#fbeeec] px-3.5 py-3 text-[13px] text-[#8d3729]">
              No entregado: {order.incidentReason}
            </p>
          )}

          <section>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-400">Trazabilidad</p>
            <Timeline events={order.events} showActor />
          </section>
        </div>

        <div className="flex items-center gap-2 border-t border-ink-100 px-6 py-4">
          {order.status === "PENDING" && (
            <Button variant="primary" onClick={() => onReceive(order.id)}>
              Recepcionar
            </Button>
          )}
          {order.status === "RECEIVED" && (
            <Button variant="primary" onClick={() => onDispatch(order.id)}>
              Poner en camino
            </Button>
          )}
          {onPrint && (
            <Button variant="quiet" icon={<IconPrinter size={16} />} onClick={() => onPrint(order)}>
              Etiqueta
            </Button>
          )}
          <Link
            href={`/pedidos/${order.id}`}
            className="ml-auto inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
          >
            Ficha completa
            <IconArrowRight size={15} />
          </Link>
        </div>
      </aside>
    </div>
  );
}
