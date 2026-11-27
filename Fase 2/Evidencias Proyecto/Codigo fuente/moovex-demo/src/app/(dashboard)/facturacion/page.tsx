"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { Modal } from "@/components/Modal";
import Link from "next/link";
import { buildBilling, DEFAULT_TARIFFS, monthOptions, ZONE_COLOR, ZONES, type Zone } from "@/lib/billing";
import { formatCLP } from "@/lib/utils";
import { Button, EmptyState, Notice, Panel, PanelTitle, inputClass } from "@/components/ui";
import { IconCheck, IconDownload, IconSliders } from "@/components/icons";
import { exportarFacturacion } from "@/lib/exportar";

const TH = "px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-400";
const selectClass =
  "rounded-md border border-ink-200 bg-surface px-3 py-2 text-[13px] text-ink-700 outline-none transition-colors hover:border-ink-300 focus:border-ink-900";

export default function FacturacionPage() {
  const { orders, stores } = useData();
  const { currentUser } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") router.replace("/recepciones");
  }, [currentUser, router]);
  const months = useMemo(monthOptions, []);
  const [month, setMonth] = useState(months[0].value);
  const [storeFilter, setStoreFilter] = useState("ALL");
  const [tariffs, setTariffs] = useState<Record<Zone, number>>(DEFAULT_TARIFFS);
  const [showConfig, setShowConfig] = useState(false);
  const [notice, setNotice] = useState("");
  const [issued, setIssued] = useState(false);

  const { billable, rows, subtotalNeto, iva, totalConIva, byZone } = useMemo(
    () => buildBilling(orders, stores, month, storeFilter, tariffs),
    [orders, stores, month, storeFilter, tariffs]
  );
  // Resumen por cliente (cada fila lleva a su ficha, pestaña Facturación)
  const porCliente = useMemo(() => {
    const m = new Map<string, { id: string; name: string; count: number; neto: number }>();
    for (const r of rows) {
      const c = m.get(r.storeId) ?? { id: r.storeId, name: r.storeName, count: 0, neto: 0 };
      c.count += r.count;
      c.neto += r.subtotal;
      m.set(r.storeId, c);
    }
    return [...m.values()].sort((a, b) => b.neto - a.neto);
  }, [rows]);
  const monthLabel = months.find((m) => m.value === month)?.label ?? "";

  const storeLabel = storeFilter === "ALL" ? "Todos los clientes" : stores.find((s) => s.id === storeFilter)?.name;
  const folio = `F-${month.replace("-", "")}-${storeFilter === "ALL" ? "000" : storeFilter.slice(0, 3).toUpperCase()}`;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px] font-semibold leading-none tracking-tightest text-ink-900">Facturación</h1>
          <p className="mt-2.5 text-sm text-ink-500">
            Despachos entregados en {monthLabel.toLowerCase()}, valorizados por zona.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setIssued(false);
            }}
            aria-label="Período"
            className={selectClass}
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={storeFilter}
            onChange={(e) => {
              setStoreFilter(e.target.value);
              setIssued(false);
            }}
            aria-label="Cliente"
            className={selectClass}
          >
            <option value="ALL">Todos los clientes</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button variant="quiet" icon={<IconSliders size={16} />} onClick={() => setShowConfig(true)}>
            Tarifas
          </Button>
        </div>
      </header>

      {notice && <Notice onDismiss={() => setNotice("")}>{notice}</Notice>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* Composición por zona */}
          <Panel>
            <PanelTitle aside={`${billable.length} despachos`}>Ingresos por zona</PanelTitle>
            <div className="px-5 py-5">
              <div className="flex h-3 gap-px overflow-hidden rounded-full bg-ink-100">
                {byZone.map(
                  (z) =>
                    z.amount > 0 && (
                      <span
                        key={z.zone}
                        className="transition-all duration-700 ease-spring"
                        style={{ width: `${(z.amount / Math.max(1, subtotalNeto)) * 100}%`, backgroundColor: ZONE_COLOR[z.zone] }}
                      />
                    )
                )}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {byZone.map((z) => (
                  <div key={z.zone}>
                    <p className="flex items-center gap-2 text-xs text-ink-500">
                      <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: ZONE_COLOR[z.zone] }} />
                      {z.zone}
                    </p>
                    <p className="tnum mt-1.5 text-[20px] font-semibold leading-none tracking-tightest text-ink-900">
                      {formatCLP(z.amount)}
                    </p>
                    <p className="mt-1 text-xs text-ink-400">
                      {z.count} despachos · {formatCLP(tariffs[z.zone])} c/u
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelTitle aside={`${porCliente.length} clientes`}>Por cliente</PanelTitle>
            {porCliente.length === 0 ? (
              <p className="px-5 py-6 text-sm text-ink-400">No hay despachos entregados en este periodo.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {porCliente.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/clientes/${c.id}?tab=facturacion`}
                      className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-5 py-3 transition-colors hover:bg-ink-50/70"
                    >
                      <span className="truncate text-[13px] font-medium text-ink-900">{c.name}</span>
                      <span className="tnum text-xs text-ink-500">{c.count} despachos</span>
                      <span className="tnum text-[13px] font-semibold text-ink-900">{formatCLP(c.neto)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel className="overflow-hidden">
            <PanelTitle aside={`${rows.length} líneas`}>Detalle por cliente y zona</PanelTitle>
            {rows.length === 0 ? (
              <EmptyState
                title="Sin despachos facturables en este período"
                hint="Cambia de mes o quita el filtro de tienda para ver otros cierres."
              />
            ) : (
              <div className="scroll-slim overflow-x-auto">
                <table className="w-full min-w-[620px] text-[13px]">
                  <thead className="border-b border-ink-100">
                    <tr>
                      <th className={`${TH} text-left`}>Cliente</th>
                      <th className={`${TH} text-left`}>Zona</th>
                      <th className={`${TH} text-right`}>Despachos</th>
                      <th className={`${TH} text-right`}>Tarifa</th>
                      <th className={`${TH} text-right`}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, idx) => (
                      <tr key={idx} className="border-t border-ink-100 transition-colors hover:bg-ink-50/70">
                        <td className="px-4 py-3 font-medium text-ink-900">{r.storeName}</td>
                        <td className="px-4 py-3 text-ink-600">
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: ZONE_COLOR[r.zone] }} />
                            {r.zone}
                          </span>
                        </td>
                        <td className="tnum px-4 py-3 text-right text-ink-600">{r.count}</td>
                        <td className="tnum px-4 py-3 text-right text-ink-500">{formatCLP(r.tariff)}</td>
                        <td className="tnum px-4 py-3 text-right font-medium text-ink-900">{formatCLP(r.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        {/* Documento */}
        <aside className="xl:sticky xl:top-20 xl:self-start">
          <div className="grain relative overflow-hidden rounded-2xl bg-ink-950 p-6 on-ink">
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink-500">Factura electrónica</p>
                <p className="mt-1.5 font-mono text-sm text-white">{folio}</p>
              </div>
              <span
                className={`rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                  issued ? "bg-accent text-accent-ink" : "bg-white/10 text-ink-300"
                }`}
              >
                {issued ? "Emitida" : "Borrador"}
              </span>
            </div>

            <div className="relative mt-6 border-t border-dashed border-white/15 pt-5 text-[13px]">
              <p className="text-ink-500">Cliente</p>
              <p className="mt-1 text-white">{storeLabel}</p>
              <p className="mt-4 text-ink-500">Período</p>
              <p className="mt-1 text-white">{monthLabel}</p>
            </div>

            <dl className="relative mt-6 space-y-2.5 border-t border-dashed border-white/15 pt-5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ink-400">Neto</dt>
                <dd className="tnum text-ink-200">{formatCLP(subtotalNeto)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-400">IVA 19%</dt>
                <dd className="tnum text-ink-200">{formatCLP(iva)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-white/10 pt-3.5">
                <dt className="text-ink-300">Total a facturar</dt>
                <dd className="tnum text-[26px] font-semibold leading-none tracking-tightest text-accent">
                  {formatCLP(totalConIva)}
                </dd>
              </div>
            </dl>

            <div className="relative mt-6 flex gap-2">
              <button
                disabled={rows.length === 0 || issued}
                onClick={() => {
                  setIssued(true);
                  setNotice(`Factura ${folio} emitida por ${formatCLP(totalConIva)} (demostración).`);
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-md bg-accent px-3 py-2.5 text-sm font-semibold text-accent-ink transition-all hover:bg-accent-strong active:translate-y-px disabled:bg-white/10 disabled:text-ink-500"
              >
                {issued && <IconCheck size={16} />}
                {issued ? "Factura emitida" : "Emitir factura"}
              </button>
              <button
                onClick={async () => {
                  const n = await exportarFacturacion({ rows, subtotalNeto, iva, totalConIva }, month, storeLabel ?? "Todos los clientes");
                  setNotice(n > 0 ? `Detalle de ${monthLabel.toLowerCase()} descargado en Excel.` : "No hay despachos para exportar en este periodo.");
                }}
                disabled={rows.length === 0}
                className="rounded-md border border-white/15 p-2.5 text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:text-ink-600"
                aria-label="Exportar detalle"
                title="Exportar detalle"
              >
                <IconDownload size={17} />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {showConfig && (
        <Modal title="Tarifas por zona" description="Valores netos por despacho entregado." onClose={() => setShowConfig(false)}>
          <div className="space-y-4">
            {ZONES.map((zone) => (
              <div key={zone} className="flex items-center justify-between gap-4">
                <label htmlFor={`tarifa-${zone}`} className="text-[13px] text-ink-700">
                  {zone}
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-ink-400">$</span>
                  <input
                    id={`tarifa-${zone}`}
                    type="number"
                    value={tariffs[zone]}
                    onChange={(e) => setTariffs((prev) => ({ ...prev, [zone]: Number(e.target.value) || 0 }))}
                    className={`${inputClass} w-32 text-right font-mono`}
                  />
                </div>
              </div>
            ))}
            <Button variant="primary" onClick={() => setShowConfig(false)} className="w-full justify-center">
              Aplicar
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
