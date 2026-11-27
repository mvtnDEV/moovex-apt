"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { StatusBadge } from "@/components/Badge";
import { KpiBar } from "@/components/KpiBar";
import { LoteEstado } from "@/components/LoteEstado";
import { EmptyState, PageHeader } from "@/components/ui";
import { TABLE_CARD, TH, THR } from "@/components/tableStyles";
import { deriveEsperados, deriveLotes, pedidoSinCodigo } from "@/lib/lotes";
import { formatDate, formatDateTime } from "@/lib/utils";

export default function LotePage() {
  const params = useParams<{ lote: string }>();
  const router = useRouter();
  const { orders, stores } = useData();
  const { currentUser } = useAuth();
  const id = decodeURIComponent(params.lote ?? "");
  const isAdmin = currentUser?.role === "SUPER_ADMIN";

  // Enlaces viejos: /recepciones/<id de pedido> ahora vive en /pedidos/<id>
  const esPedido = orders.some((o) => o.id === id);
  useEffect(() => {
    if (esPedido) router.replace(`/pedidos/${id}`);
  }, [esPedido, id, router]);

  const scope = useMemo(
    () => (isAdmin ? orders : orders.filter((o) => o.storeId === currentUser?.storeId)),
    [orders, isAdmin, currentUser]
  );
  const esperado = id.endsWith("_pendiente");
  const lote = useMemo(
    () => (esperado ? deriveEsperados(scope) : deriveLotes(scope)).find((l) => l.id === id),
    [scope, id, esperado]
  );

  if (esPedido) return null;
  if (!lote) {
    return (
      <div className="space-y-6">
        <PageHeader title="Lote no encontrado" back="/recepciones" />
        <EmptyState title="No encontramos este lote" hint="Puede que no exista o que pertenezca a otro cliente." />
      </div>
    );
  }

  const nombre = stores.find((s) => s.id === lote.storeId)?.name ?? lote.storeId;
  const pedidos = lote.orderIds.map((oid) => orders.find((o) => o.id === oid)).filter((o) => !!o);

  return (
    <div className="space-y-6">
      <PageHeader
        back="/recepciones"
        title={nombre}
        meta={esperado ? "Envíos declarados que aún no llegan a bodega" : `Recepción del ${formatDate(lote.at)}`}
        actions={<LoteEstado lote={lote} esperado={esperado} />}
      />

      <KpiBar
        items={[
          { label: "Declarado", value: lote.declarado, sub: "bultos anunciados por el cliente" },
          {
            label: "Escaneados",
            value: lote.scan,
            ring: lote.declarado ? Math.round((lote.scan / lote.declarado) * 100) : 0,
            tone: "#a3e635",
          },
          { label: "Sin código", value: lote.sinCodigo, tone: "#c9922a", sub: "recibidos sin etiqueta" },
          { label: "Total recibido", value: lote.total },
          { label: "Faltan", value: lote.faltan, tone: lote.faltan ? "#d9534f" : "#3e8e5a" },
        ]}
      />

      <div className="rounded-xl border border-ink-100 bg-surface">
        <p className="px-5 py-3.5 text-[13px] font-semibold text-ink-900">
          Pedidos del lote <span className="ml-1 font-normal text-ink-400">{pedidos.length}</span>
        </p>
        <div className={`${TABLE_CARD} rounded-none border-0 border-t`}>
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr>
                <th className={TH}>Pedido</th>
                <th className={TH}>Destinatario</th>
                <th className={`${TH} hidden md:table-cell`}>Comuna</th>
                <th className={THR}>Bultos</th>
                <th className={`${THR} hidden lg:table-cell`}>Scan / sin código</th>
                <th className={TH}>Estado actual</th>
                <th className={`${TH} hidden xl:table-cell`}>Creado</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((o) => {
                if (!o) return null;
                const sin = esperado ? 0 : pedidoSinCodigo(o);
                return (
                  <tr key={o.id} className="border-t border-ink-100 transition-colors hover:bg-ink-50/70">
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/pedidos/${o.id}`}
                        className="font-mono text-[13px] font-medium text-ink-900 underline-offset-4 hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-2.5 text-ink-900" title={o.customerName}>
                      {o.customerName}
                    </td>
                    <td className="hidden px-3 py-2.5 text-ink-600 md:table-cell">{o.addressComuna}</td>
                    <td className="tnum px-3 py-2.5 text-right text-ink-700">{o.packageCount}</td>
                    <td className="tnum hidden px-3 py-2.5 text-right text-ink-600 lg:table-cell">
                      {esperado ? "—" : `${o.packageCount - sin} / ${sin}`}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-2.5 text-ink-500 xl:table-cell">
                      {formatDateTime(o.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
