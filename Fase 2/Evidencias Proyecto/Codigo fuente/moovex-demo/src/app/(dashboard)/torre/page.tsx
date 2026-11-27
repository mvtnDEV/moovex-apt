"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { HeatMap, type HeatFilter } from "@/components/HeatMap";
import { KpiBar } from "@/components/KpiBar";
import { TorreEsquema, type PorComuna } from "@/components/TorreEsquema";
import { PageHeader, Panel, PanelTitle } from "@/components/ui";
import { STATUS_META } from "@/lib/statusMeta";
import { comunasTop, routesByZone } from "@/lib/zonas";
import { formatTime, isToday } from "@/lib/utils";

const CAPAS: { key: HeatFilter; label: string }[] = [
  { key: "ALL", label: "Todos" },
  { key: "PENDING", label: "Por recibir" },
  { key: "IN_TRANSIT", label: "En camino" },
  { key: "DELIVERED", label: "Entregados" },
  { key: "INCIDENT", label: "No entregados" },
];

export default function TorrePage() {
  const { currentUser } = useAuth();
  const router = useRouter();
  const { orders, alerts, stores } = useData();
  const [capa, setCapa] = useState<HeatFilter>("ALL");
  const [resaltar, setResaltar] = useState<string | null>(null);
  const storeNames = useMemo(() => Object.fromEntries(stores.map((s) => [s.id, s.name])), [stores]);

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") router.replace("/recepciones");
  }, [currentUser, router]);

  const inTransit = orders.filter((o) => o.status === "IN_TRANSIT");
  const deliveredToday = orders.filter((o) => o.status === "DELIVERED" && o.deliveredAt && isToday(o.deliveredAt));
  const toReceive = orders.filter((o) => o.status === "PENDING");
  const critical = alerts.filter((a) => !a.resolved && a.severity === "critical").length;

  const visibles = useMemo(() => (capa === "ALL" ? orders : orders.filter((o) => o.status === capa)), [orders, capa]);
  const zonas = useMemo(() => comunasTop(visibles, 8), [visibles]);
  const maxZona = Math.max(1, ...zonas.map((z) => z.count));
  const rutas = useMemo(() => routesByZone(orders), [orders]);

  // Agregado por comuna para el mapa esquemático de respaldo
  const byComuna = useMemo(() => {
    const m: PorComuna = {};
    orders.forEach((o) => {
      const c = (m[o.addressComuna] ??= { transit: 0, delivered: 0, incident: 0 });
      if (o.status === "IN_TRANSIT") c.transit++;
      else if (o.status === "DELIVERED" && o.deliveredAt && isToday(o.deliveredAt)) c.delivered++;
      else if (o.status === "INCIDENT") c.incident++;
    });
    return m;
  }, [orders]);

  // Últimos eventos reales, más recientes primero
  const feed = useMemo(
    () =>
      orders
        .flatMap((o) => o.events.map((e) => ({ ...e, order: o })))
        .filter((e) => e.status !== "CANCELLED")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [orders]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inicio"
        meta="Cómo va la operación hoy y dónde se concentran los pedidos."
      />

      <KpiBar
        items={[
          { label: "En ruta ahora", value: inTransit.length, tone: "#2f8577" },
          { label: "Entregados hoy", value: deliveredToday.length, tone: "#3e8e5a" },
          { label: "Por recepcionar", value: toReceive.length, tone: "#c08a2e" },
          { label: "Alertas críticas", value: critical, tone: "#c0503f" },
        ]}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3">
            <div>
              <h2 className="text-[13px] font-semibold tracking-tight text-ink-900">Concentración de pedidos</h2>
              <p className="text-xs text-ink-400">Más intenso = más pedidos en la zona. Acércate para ver cada pedido.</p>
            </div>
            <div className="flex rounded-lg border border-ink-200 p-0.5" role="group" aria-label="Filtrar el mapa por estado">
              {CAPAS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCapa(c.key)}
                  aria-pressed={capa === c.key}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    capa === c.key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <HeatMap
            orders={orders}
            filter={capa}
            resaltar={resaltar}
            className="min-h-[460px] flex-1 overflow-hidden bg-ink-950"
            fallback={<TorreEsquema byComuna={byComuna} />}
          />
        </Panel>

        <div className="space-y-5">
          <Panel>
            <PanelTitle aside={`${visibles.length} pedidos`}>Zonas con más pedidos</PanelTitle>
            {zonas.length === 0 ? (
              <p className="px-5 py-6 text-sm text-ink-400">Sin pedidos para este estado.</p>
            ) : (
              <ol className="divide-y divide-ink-100">
                {zonas.map((z, i) => (
                  <li
                    key={z.comuna}
                    onMouseEnter={() => setResaltar(z.comuna)}
                    onMouseLeave={() => setResaltar(null)}
                    className="grid grid-cols-[18px_minmax(0,1fr)_minmax(0,1.2fr)_28px] items-center gap-3 px-5 py-2.5 transition-colors hover:bg-ink-50/70"
                  >
                    <span className="tnum text-xs text-ink-300">{i + 1}</span>
                    <span className="truncate text-[13px] text-ink-900">{z.comuna}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <span
                        className="block h-full rounded-full bg-accent-strong"
                        style={{ width: `${(z.count / maxZona) * 100}%` }}
                      />
                    </span>
                    <span className="tnum text-right text-[13px] font-medium text-ink-900">{z.count}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel>
            <PanelTitle>Última actividad</PanelTitle>
            <ul className="divide-y divide-ink-100">
              {feed.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/pedidos/${f.order.id}`}
                    className="flex items-start gap-3 px-5 py-2.5 transition-colors hover:bg-ink-50/70"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS_META[f.status].dot }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink-900">
                        <span className="font-mono">{f.order.orderNumber}</span> · {STATUS_META[f.status].label}
                      </span>
                      <span className="block truncate text-xs text-ink-500">
                        {f.order.addressComuna} · {storeNames[f.order.storeId]}
                      </span>
                    </span>
                    <span className="tnum shrink-0 font-mono text-xs text-ink-400">{formatTime(f.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Panel>
        <PanelTitle
          aside={
            <Link href="/rutas" className="font-medium text-ink-700 underline-offset-4 hover:underline">
              Ver rutas
            </Link>
          }
        >
          Rutas del día
        </PanelTitle>
        <ul className="divide-y divide-ink-100">
          {rutas.map((r) => (
            <li
              key={r.zone}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_56px] items-center gap-4 px-5 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_72px]"
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink-900">Ruta {r.zone}</span>
                <span className="block truncate text-xs text-ink-500">{r.name}</span>
              </span>
              <span className="min-w-0">
                <span className="block h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <span className="block h-full rounded-full bg-state-delivered" style={{ width: `${r.pct}%` }} />
                </span>
                <span className="mt-1 block truncate text-xs text-ink-500">
                  {r.done} entregados · {r.transit} por entregar{r.fail ? ` · ${r.fail} incidencias` : ""}
                </span>
              </span>
              <span className="tnum text-right text-lg font-semibold text-ink-900">{r.pct}%</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
