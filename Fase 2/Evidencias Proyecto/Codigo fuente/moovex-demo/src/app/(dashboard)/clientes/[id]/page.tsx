"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { StatusBadge } from "@/components/Badge";
import { HeatMap } from "@/components/HeatMap";
import { KpiBar } from "@/components/KpiBar";
import { LoteEstado } from "@/components/LoteEstado";
import { Tabs } from "@/components/Tabs";
import { TorreEsquema, type PorComuna } from "@/components/TorreEsquema";
import { Button, EmptyState, Notice, PageHeader } from "@/components/ui";
import { TABLE_CARD, TH, THR } from "@/components/tableStyles";
import { buildBilling, DEFAULT_TARIFFS, monthOptions, ZONE_COLOR } from "@/lib/billing";
import { deriveLotes } from "@/lib/lotes";
import { comunasTop } from "@/lib/zonas";
import { formatCLP, formatDate, formatDateTime } from "@/lib/utils";

type TabKey = "pedidos" | "recepciones" | "facturacion" | "zonas";
const TABS: TabKey[] = ["pedidos", "recepciones", "facturacion", "zonas"];

export default function ClientePage() {
  return (
    <Suspense fallback={null}>
      <ClienteContent />
    </Suspense>
  );
}

function ClienteContent() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const { currentUser } = useAuth();
  const { orders, stores } = useData();
  const id = decodeURIComponent(params.id ?? "");
  const store = stores.find((s) => s.id === id);

  const inicial = search.get("tab") as TabKey | null;
  const [tab, setTab] = useState<TabKey>(inicial && TABS.includes(inicial) ? inicial : "pedidos");
  const months = useMemo(() => monthOptions(), []);
  const [month, setMonth] = useState(months[0].value);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") router.replace("/recepciones");
  }, [currentUser, router]);

  const mine = useMemo(() => orders.filter((o) => o.storeId === id), [orders, id]);
  const lotes = useMemo(() => deriveLotes(mine), [mine]);
  const billing = useMemo(() => buildBilling(orders, stores, month, id), [orders, stores, month, id]);
  const zonas = useMemo(() => comunasTop(mine, 6), [mine]);
  const byComuna = useMemo(() => {
    const m: PorComuna = {};
    mine.forEach((o) => {
      const c = (m[o.addressComuna] ??= { transit: 0, delivered: 0, incident: 0 });
      if (o.status === "IN_TRANSIT") c.transit++;
      else if (o.status === "DELIVERED") c.delivered++;
      else if (o.status === "INCIDENT") c.incident++;
    });
    return m;
  }, [mine]);

  if (!store) {
    return (
      <div className="space-y-6">
        <PageHeader title="Cliente no encontrado" back="/clientes" />
        <EmptyState title="No encontramos este cliente" hint="Revisa el enlace o vuelve a la lista de clientes." />
      </div>
    );
  }

  const entregados = mine.filter((o) => o.status === "DELIVERED").length;
  const noEntregados = mine.filter((o) => o.status === "INCIDENT").length;
  const abiertos = mine.filter((o) => ["PENDING", "RECEIVED", "IN_TRANSIT"].includes(o.status)).length;
  const terminados = entregados + noEntregados;
  const tasa = terminados ? Math.round((entregados / terminados) * 100) : 0;
  const monthLabel = months.find((m) => m.value === month)?.label ?? "";
  const folio = `F-${month.replace("-", "")}-${id.slice(0, 3).toUpperCase()}`;

  return (
    <div className="space-y-6">
      <PageHeader
        back="/clientes"
        title={store.name}
        meta={store.pickupAddress}
      />

      <KpiBar
        items={[
          { label: "Pedidos", value: mine.length },
          { label: "Abiertos", value: abiertos, tone: "#c08a2e" },
          { label: "Entregados", value: entregados, ring: tasa, tone: tasa >= 80 ? "#3e8e5a" : "#c08a2e", sub: "tasa de entrega" },
          { label: "No entregados", value: noEntregados, tone: noEntregados ? "#d9534f" : "#3e8e5a" },
          { label: "Última recepción", value: lotes[0] ? formatDate(lotes[0].at) : "—" },
        ]}
      />

      <div className="rounded-xl border border-ink-100 bg-surface">
        <div className="px-4 pt-1">
          <Tabs
            tabs={[
              { key: "pedidos", label: "Pedidos", count: mine.length },
              { key: "recepciones", label: "Recepciones", count: lotes.length },
              { key: "facturacion", label: "Facturación" },
              { key: "zonas", label: "Zonas" },
            ]}
            value={tab}
            onChange={(k) => setTab(k as TabKey)}
          />
        </div>

        {tab === "pedidos" && (
          mine.length === 0 ? (
            <EmptyState title="Este cliente aún no tiene pedidos" hint="Aparecerán aquí apenas lleguen desde su tienda." />
          ) : (
            <div className={`${TABLE_CARD} rounded-none border-0`}>
              <table className="w-full min-w-[520px] text-[13px]">
                <thead>
                  <tr>
                    <th className={TH}>Pedido</th>
                    <th className={TH}>Destinatario</th>
                    <th className={`${TH} hidden md:table-cell`}>Comuna</th>
                    <th className={THR}>Bultos</th>
                    <th className={TH}>Estado</th>
                    <th className={`${TH} hidden lg:table-cell`}>Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.slice(0, 50).map((o) => (
                    <tr key={o.id} className="border-t border-ink-100 hover:bg-ink-50/70">
                      <td className="px-3 py-2.5">
                        <Link href={`/pedidos/${o.id}`} className="font-mono font-medium text-ink-900 underline-offset-4 hover:underline">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-2.5 text-ink-900">{o.customerName}</td>
                      <td className="hidden px-3 py-2.5 text-ink-600 md:table-cell">{o.addressComuna}</td>
                      <td className="tnum px-3 py-2.5 text-right text-ink-700">{o.packageCount}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-2.5 text-ink-500 lg:table-cell">{formatDateTime(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {mine.length > 50 && (
                <p className="border-t border-ink-100 px-4 py-2.5 text-xs text-ink-400">
                  Mostrando 50 de {mine.length}.{" "}
                  <Link href={`/pedidos?tienda=${id}`} className="font-medium text-ink-700 underline-offset-4 hover:underline">
                    Ver todos en Pedidos
                  </Link>
                </p>
              )}
            </div>
          )
        )}

        {tab === "recepciones" && (
          lotes.length === 0 ? (
            <EmptyState title="Sin recepciones todavía" hint="Cada ingreso a bodega de este cliente aparecerá como un lote." />
          ) : (
            <div className={`${TABLE_CARD} rounded-none border-0`}>
              <table className="w-full min-w-[560px] text-[13px]">
                <thead>
                  <tr>
                    <th className={TH}>Fecha</th>
                    <th className={THR}>Declarado</th>
                    <th className={`${THR} hidden md:table-cell`}>Sin código</th>
                    <th className={THR}>Scan</th>
                    <th className={THR}>Total</th>
                    <th className={TH}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {lotes.map((l) => (
                    <tr key={l.id} className="border-t border-ink-100 hover:bg-ink-50/70">
                      <td className="px-3 py-2.5">
                        <Link href={`/recepciones/${l.id}`} className="font-medium text-ink-900 underline-offset-4 hover:underline">
                          {formatDate(l.at)}
                        </Link>
                        <span className="block text-xs text-ink-400">{l.orderIds.length} pedidos</span>
                      </td>
                      <td className="tnum px-3 py-2.5 text-right text-ink-700">{l.declarado}</td>
                      <td className="tnum hidden px-3 py-2.5 text-right text-ink-600 md:table-cell">{l.sinCodigo}</td>
                      <td className="tnum px-3 py-2.5 text-right text-ink-700">{l.scan}</td>
                      <td className="tnum px-3 py-2.5 text-right font-semibold text-ink-900">{l.total}</td>
                      <td className="px-3 py-2.5">
                        <LoteEstado lote={l} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === "facturacion" && (
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-500">Despachos entregados en {monthLabel.toLowerCase()}, valorizados por zona.</p>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                aria-label="Período"
                className="rounded-md border border-ink-200 bg-surface px-3 py-2 text-[13px] text-ink-700 outline-none focus:border-ink-900"
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            {notice && <Notice onDismiss={() => setNotice("")}>{notice}</Notice>}
            {billing.rows.length === 0 ? (
              <EmptyState title="Sin despachos entregados en este periodo" hint="Prueba con otro mes." />
            ) : (
              <>
                <div className={`${TABLE_CARD}`}>
                  <table className="w-full min-w-[420px] text-[13px]">
                    <thead>
                      <tr>
                        <th className={TH}>Zona</th>
                        <th className={THR}>Despachos</th>
                        <th className={THR}>Tarifa</th>
                        <th className={THR}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billing.rows.map((r) => (
                        <tr key={r.zone} className="border-t border-ink-100">
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-2">
                              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: ZONE_COLOR[r.zone] }} />
                              {r.zone}
                            </span>
                          </td>
                          <td className="tnum px-3 py-2.5 text-right">{r.count}</td>
                          <td className="tnum px-3 py-2.5 text-right text-ink-500">{formatCLP(DEFAULT_TARIFFS[r.zone])}</td>
                          <td className="tnum px-3 py-2.5 text-right font-medium text-ink-900">{formatCLP(r.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-ink-950 px-5 py-4 text-white">
                  <dl className="grid grid-cols-3 gap-6 text-sm">
                    <div>
                      <dt className="text-xs text-ink-400">Neto</dt>
                      <dd className="tnum mt-1">{formatCLP(billing.subtotalNeto)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-400">IVA 19%</dt>
                      <dd className="tnum mt-1">{formatCLP(billing.iva)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-400">Total a facturar</dt>
                      <dd className="tnum mt-1 text-lg font-semibold text-accent">{formatCLP(billing.totalConIva)}</dd>
                    </div>
                  </dl>
                  <Button onClick={() => setNotice(`Factura ${folio} emitida por ${formatCLP(billing.totalConIva)} (demostración).`)}>
                    Emitir factura
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === "zonas" && (
          <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <HeatMap
              orders={mine}
              filter="ALL"
              className="relative min-h-[380px] overflow-hidden rounded-lg bg-ink-950"
              fallback={<TorreEsquema byComuna={byComuna} />}
            />
            <div>
              <h3 className="text-[13px] font-semibold text-ink-900">Comunas con más pedidos</h3>
              {zonas.length === 0 ? (
                <p className="mt-3 text-sm text-ink-400">Sin pedidos para mostrar.</p>
              ) : (
                <ol className="mt-3 divide-y divide-ink-100">
                  {zonas.map((z, i) => (
                    <li key={z.comuna} className="flex items-center gap-3 py-2 text-[13px]">
                      <span className="tnum w-4 text-xs text-ink-300">{i + 1}</span>
                      <span className="flex-1 truncate text-ink-900">{z.comuna}</span>
                      <span className="tnum font-medium text-ink-900">{z.count}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
