"use client";

import Link from "next/link";
import { Order } from "@/lib/types";
import { StatusBadge, StoreBadge, SubStoreBadge } from "./Badge";
import { formatDate, formatTime } from "@/lib/utils";
import { IconCamera, IconChevronRight, IconPrinter } from "./icons";
import { EmptyState } from "./ui";

const TH = "px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-ink-400";

export function OrderTable({
  orders,
  storeNames,
  showStore,
  showDate,
  selectedIds,
  onToggle,
  onToggleAll,
  allSelected,
  onPreview,
}: {
  orders: Order[];
  storeNames: Record<string, string>;
  showStore: boolean;
  showDate: boolean;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  allSelected: boolean;
  onPreview?: (order: Order) => void;
}) {
  if (orders.length === 0) {
    return (
      <div className="hidden rounded-xl border border-ink-100 bg-surface md:block">
        <EmptyState
          title="Ningún pedido coincide con los filtros"
          hint="Prueba con el historial completo o limpia la búsqueda para ver el resto del día."
        />
      </div>
    );
  }

  return (
    <div className="scroll-slim hidden overflow-x-auto rounded-xl border border-ink-100 bg-surface md:block">
      <table className="w-full min-w-[520px] text-[13px]">
        <thead className="border-b border-ink-100 bg-surface">
          <tr>
            <th className="w-10 px-3 py-2.5 text-left">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleAll}
                aria-label="Seleccionar todos los pedidos de la página"
              />
            </th>
            <th className={TH}>Pedido</th>
            <th className={`${TH} hidden 2xl:table-cell`}>ID origen</th>
            <th className={`${TH} hidden 2xl:table-cell whitespace-nowrap`}>Sub-tienda</th>
            {showStore && <th className={`${TH} hidden lg:table-cell`}>Cliente</th>}
            <th className={TH}>Cliente</th>
            <th className={`${TH} hidden 2xl:table-cell`}>Teléfono</th>
            <th className={`${TH} hidden xl:table-cell`}>Dirección</th>
            <th className={`${TH} text-right hidden lg:table-cell`}>Bultos</th>
            <th className={TH}>Estado</th>
            <th className={`${TH} hidden 2xl:table-cell`}>Adjuntos</th>
            <th className={`${TH} hidden xl:table-cell`}>Hora</th>
            <th className="sticky right-0 bg-surface px-3 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const selected = selectedIds.has(order.id);
            return (
              <tr
                key={order.id}
                onClick={(e) => {
                  const t = e.target as HTMLElement;
                  if (t.closest("a,input,button")) return;
                  onPreview?.(order);
                }}
                className={`group border-t border-ink-100 transition-colors duration-150 ${
                  onPreview ? "cursor-pointer" : ""
                } ${selected ? "bg-accent/[0.09]" : "hover:bg-ink-50/70"}`}
              >
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggle(order.id)}
                    aria-label={`Seleccionar pedido ${order.orderNumber}`}
                  />
                </td>
                <td className="px-3 py-2.5">
                  <Link
                    href={`/pedidos/${order.id}`}
                    className="font-mono text-[13px] font-medium text-ink-900 underline-offset-4 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-ink-400 hidden 2xl:table-cell">
                  {order.sourceId ?? "—"}
                </td>
                <td className="px-3 py-2.5 hidden 2xl:table-cell">
                  {order.subStoreName ? (
                    <SubStoreBadge name={order.subStoreName} />
                  ) : (
                    <span className="text-ink-300">—</span>
                  )}
                </td>
                {showStore && (
                  <td className="px-3 py-2.5 hidden lg:table-cell">
                    <StoreBadge name={storeNames[order.storeId] ?? order.storeId} />
                  </td>
                )}
                <td className="max-w-[200px] truncate whitespace-nowrap px-3 py-2.5 font-medium text-ink-900" title={order.customerName}>
                  {order.customerName}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-ink-600 hidden 2xl:table-cell">
                  {order.customerPhone ?? "—"}
                </td>
                <td
                  className="max-w-[230px] truncate px-3 py-2.5 text-ink-600 hidden xl:table-cell"
                  title={`${order.addressStreet}, ${order.addressComuna}`}
                >
                  {order.addressStreet}
                  <span className="text-ink-400"> · {order.addressComuna}</span>
                </td>
                <td className="tnum px-3 py-2.5 text-right text-ink-600 hidden lg:table-cell">{order.packageCount}</td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={order.status} />
                </td>
                <td className="px-3 py-2.5 hidden 2xl:table-cell">
                  <span className="flex items-center gap-2 text-ink-400">
                    {order.evidence && <IconCamera size={15} />}
                    {order.labelPrinted && <IconPrinter size={15} />}
                    {!order.evidence && !order.labelPrinted && (
                      <span className="text-ink-300">—</span>
                    )}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-ink-600 hidden xl:table-cell">
                  {formatTime(order.createdAt)}
                  {showDate && (
                    <span className="block text-ink-400">{formatDate(order.createdAt)}</span>
                  )}
                </td>
                <td
                  className={`sticky right-0 px-3 py-2.5 text-right ${
                    selected ? "bg-[#f6fbec]" : "bg-surface group-hover:bg-[#f7f8f9]"
                  }`}
                >
                  <Link
                    href={`/pedidos/${order.id}`}
                    className="inline-flex rounded p-1 text-ink-300 transition-colors hover:text-ink-900"
                    aria-label={`Abrir pedido ${order.orderNumber}`}
                  >
                    <IconChevronRight size={16} />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
