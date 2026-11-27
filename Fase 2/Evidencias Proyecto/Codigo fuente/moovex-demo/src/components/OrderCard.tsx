"use client";

import Link from "next/link";
import { Order } from "@/lib/types";
import { StatusBadge, StoreBadge, SubStoreBadge } from "./Badge";
import { formatTime } from "@/lib/utils";
import { IconCamera, IconChevronRight, IconPrinter } from "./icons";

export function OrderCard({
  order,
  storeNames,
  showStore,
  selected,
  onToggle,
}: {
  order: Order;
  storeNames: Record<string, string>;
  showStore: boolean;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <article
      className={`rounded-xl border bg-surface p-4 transition-colors ${
        selected ? "border-accent-strong bg-accent/[0.07]" : "border-ink-100"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            aria-label={`Seleccionar pedido ${order.orderNumber}`}
          />
          <Link
            href={`/pedidos/${order.id}`}
            className="font-mono text-sm font-medium text-ink-900"
          >
            {order.orderNumber}
          </Link>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <p className="mt-3 text-sm font-medium text-ink-900">{order.customerName}</p>
      <p className="text-sm text-ink-600">
        {order.addressStreet}, {order.addressComuna}
      </p>
      {order.customerPhone && (
        <p className="mt-0.5 font-mono text-xs text-ink-500">{order.customerPhone}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-400">
        {showStore && <StoreBadge name={storeNames[order.storeId] ?? order.storeId} />}
        {order.subStoreName && <SubStoreBadge name={order.subStoreName} />}
        <span className="font-mono">{formatTime(order.createdAt)}</span>
        {order.evidence && <IconCamera size={14} />}
        {order.labelPrinted && <IconPrinter size={14} />}
      </div>

      <Link
        href={`/pedidos/${order.id}`}
        className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3 text-sm font-medium text-ink-700"
      >
        Ver detalle
        <IconChevronRight size={16} />
      </Link>
    </article>
  );
}
