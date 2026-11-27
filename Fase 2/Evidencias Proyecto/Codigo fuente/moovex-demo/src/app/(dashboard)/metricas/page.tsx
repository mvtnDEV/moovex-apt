"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";

import { useMemo, useState, useEffect } from "react";
import { useData } from "@/contexts/DataContext";
import { STATUS_META } from "@/lib/statusMeta";
import { OrderStatus } from "@/lib/types";
import { isToday } from "@/lib/utils";
import { Panel, PanelTitle } from "@/components/ui";
import { AreaChart, Donut, Ring, Sparkline } from "@/components/charts";

const DAY_LABELS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 08:00–20:00

type SortKey = "name" | "total" | "delivered" | "incidents" | "rate" | "avgHours";

export default function MetricasPage() {
  const { currentUser } = useAuth();
  const guardRouter = useRouter();
  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") guardRouter.replace("/recepciones");
  }, [currentUser, guardRouter]);
  const { orders, stores } = useData();
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const todayOrders = orders.filter((o) => isToday(o.createdAt));
  const yesterdayOrders = orders.filter((o) => {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return new Date(o.createdAt).toDateString() === y.toDateString();
  });
  const variation =
    yesterdayOrders.length > 0
      ? Math.round(((todayOrders.length - yesterdayOrders.length) / yesterdayOrders.length) * 100)
      : 0;

  const delivered = orders.filter((o) => o.status === "DELIVERED");
  const incidents = orders.filter((o) => o.status === "INCIDENT");
  const finished = delivered.length + incidents.length;
  const deliveryRate = finished > 0 ? Math.round((delivered.length / finished) * 100) : 0;

  const avgHours = useMemo(() => {
    const withTimes = delivered.filter((o) => o.deliveredAt);
    if (withTimes.length === 0) return 0;
    return (
      withTimes.reduce(
        (sum, o) => sum + (new Date(o.deliveredAt!).getTime() - new Date(o.createdAt).getTime()) / 3600000,
        0
      ) / withTimes.length
    );
  }, [delivered]);

  const incidentPct = orders.length > 0 ? Math.round((incidents.length / orders.length) * 100) : 0;

  const last7Days = useMemo(() => {
    const days: { label: string; created: number; delivered: number; date: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toDateString();
      days.push({
        label: `${DAY_LABELS[d.getDay()]} ${d.getDate()}`,
        date: ds,
        created: orders.filter((o) => new Date(o.createdAt).toDateString() === ds).length,
        delivered: orders.filter((o) => o.deliveredAt && new Date(o.deliveredAt).toDateString() === ds).length,
      });
    }
    return days;
  }, [orders]);

  const heat = useMemo(() => {
    const grid = last7Days.map((d) =>
      HOURS.map(
        (h) =>
          orders.filter((o) => {
            const c = new Date(o.createdAt);
            return c.toDateString() === d.date && c.getHours() === h;
          }).length
      )
    );
    return { grid, max: Math.max(1, ...grid.flat()) };
  }, [orders, last7Days]);

  const statusDistribution = useMemo(() => {
    const statuses: OrderStatus[] = ["PENDING", "RECEIVED", "IN_TRANSIT", "DELIVERED", "INCIDENT", "CANCELLED"];
    const total = orders.length || 1;
    return statuses.map((s) => {
      const count = orders.filter((o) => o.status === s).length;
      return { status: s, count, pct: Math.round((count / total) * 100) };
    });
  }, [orders]);

  const topComunas = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.addressComuna] = (counts[o.addressComuna] ?? 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [orders]);
  const maxComuna = Math.max(1, ...topComunas.map(([, c]) => c));

  const storeRows = useMemo(
    () =>
      stores.map((store) => {
        const mine = orders.filter((o) => o.storeId === store.id);
        const del = mine.filter((o) => o.status === "DELIVERED");
        const inc = mine.filter((o) => o.status === "INCIDENT").length;
        const fin = del.length + inc;
        const withTimes = del.filter((o) => o.deliveredAt);
        const avg = withTimes.length
          ? withTimes.reduce(
              (sum, o) => sum + (new Date(o.deliveredAt!).getTime() - new Date(o.createdAt).getTime()) / 3600000,
              0
            ) / withTimes.length
          : 0;
        return {
          name: store.name,
          total: mine.length,
          delivered: del.length,
          incidents: inc,
          rate: fin ? Math.round((del.length / fin) * 100) : 0,
          avgHours: avg,
        };
      }),
    [orders, stores]
  );

  const sortedStoreRows = useMemo(
    () =>
      [...storeRows].sort((a, b) => {
        const va = a[sortKey];
        const vb = b[sortKey];
        if (typeof va === "string" || typeof vb === "string") return sortDir * String(va).localeCompare(String(vb));
        return sortDir * ((va as number) - (vb as number));
      }),
    [storeRows, sortKey, sortDir]
  );

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === 1 ? -1 : 1) as 1 | -1);
    else {
      setSortKey(key);
      setSortDir(-1);
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[27px] font-semibold leading-none tracking-tightest text-ink-900">Métricas</h1>
        <p className="mt-2.5 text-sm text-ink-500">
          Rendimiento de la red sobre <span className="tnum font-medium text-ink-700">{orders.length}</span> pedidos
          de los últimos días.
        </p>
      </header>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="grain relative overflow-hidden rounded-2xl bg-ink-950 p-5 on-ink">
          <p className="text-xs text-ink-400">Pedidos hoy</p>
          <p className="tnum mt-3 text-[40px] font-semibold leading-none tracking-tightest text-white">
            {todayOrders.length}
          </p>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-xs" style={{ color: variation >= 0 ? "#a3e635" : "#e58a7b" }}>
              {variation >= 0 ? "▲ +" : "▼ "}
              {variation}% <span className="text-ink-500">vs. ayer</span>
            </span>
            <Sparkline data={last7Days.map((d) => d.created)} color="#a3e635" fill={false} />
          </div>
        </div>

        <Kpi label="Tasa de entrega" value={`${deliveryRate}%`} side={<Ring value={deliveryRate} size={54} stroke={5} label=" " />}>
          {delivered.length} de {finished} intentos exitosos
        </Kpi>
        <Kpi label="Tiempo promedio" value={`${avgHours.toFixed(1)} h`} side={<Sparkline data={last7Days.map((d) => d.delivered)} color="#3e8e5a" />}>
          Desde el ingreso hasta la entrega
        </Kpi>
        <Kpi label="Incidencias" value={incidents.length.toString()} side={<Ring value={incidentPct} size={54} stroke={5} color="#c0503f" />}>
          {incidentPct}% del total de pedidos
        </Kpi>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col">
          <PanelTitle
            aside={
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink-900" /> Creados</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-state-delivered" /> Entregados</span>
              </span>
            }
          >
            Pedidos por día
          </PanelTitle>
          <div className="flex flex-1 items-center px-4 py-5 md:px-6">
            <div className="w-full">
            <AreaChart
              labels={last7Days.map((d) => d.label)}
              series={[
                { key: "created", label: "Creados", color: "#0e1622", values: last7Days.map((d) => d.created) },
                { key: "delivered", label: "Entregados", color: "#3e8e5a", values: last7Days.map((d) => d.delivered) },
              ]}
            />
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelTitle>Distribución por estado</PanelTitle>
          <div className="flex flex-col items-center gap-6 px-5 py-6 sm:flex-row xl:flex-col 2xl:flex-row">
            <Donut
              centerLabel="pedidos"
              centerValue={orders.length.toString()}
              slices={statusDistribution.map((s) => ({
                label: s.status,
                value: s.count,
                color: STATUS_META[s.status].dot,
              }))}
            />
            <ul className="w-full space-y-2.5">
              {statusDistribution.map((s) => (
                <li key={s.status} className="flex items-center gap-3 text-[13px]">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS_META[s.status].dot }} />
                  <span className="flex-1 text-ink-600">{STATUS_META[s.status].label}</span>
                  <span className="tnum text-ink-400">{s.count}</span>
                  <span className="tnum w-10 text-right font-medium text-ink-900">{s.pct}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel>
          <PanelTitle aside="Ingresos por hora, últimos 7 días">Pulso de la operación</PanelTitle>
          <div className="scroll-slim overflow-x-auto px-5 py-5">
            <div className="min-w-[440px]">
              <div className="mb-1.5 ml-14 grid gap-1" style={{ gridTemplateColumns: `repeat(${HOURS.length}, minmax(0, 1fr))` }}>
                {HOURS.map((h) => (
                  <span key={h} className="text-center text-[10px] text-ink-400">
                    {h}
                  </span>
                ))}
              </div>
              {last7Days.map((d, r) => (
                <div key={d.date} className="mb-1 flex items-center gap-2">
                  <span className="w-12 shrink-0 text-xs text-ink-500">{d.label}</span>
                  <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${HOURS.length}, minmax(0, 1fr))` }}>
                    {heat.grid[r].map((v, c) => (
                      <span
                        key={c}
                        title={`${d.label} · ${HOURS[c]}:00 — ${v} pedidos`}
                        className="h-6 rounded-[3px]"
                        style={{
                          backgroundColor: v === 0 ? "var(--ink-50)" : "#0e1622",
                          opacity: v === 0 ? 1 : 0.18 + (v / heat.max) * 0.82,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelTitle aside="Por volumen de pedidos">Comunas con más despachos</PanelTitle>
          <div className="space-y-3 px-5 py-5">
            {topComunas.map(([comuna, count], i) => (
              <div key={comuna} className="flex items-center gap-4">
                <span className="tnum w-4 shrink-0 text-xs text-ink-300">{i + 1}</span>
                <span className="w-32 shrink-0 truncate text-[13px] text-ink-700">{comuna}</span>
                <div className="h-2 flex-1 rounded-full bg-ink-50">
                  <div
                    className="h-2 rounded-full transition-all duration-700 ease-spring"
                    style={{ width: `${(count / maxComuna) * 100}%`, backgroundColor: i === 0 ? "#8fd11f" : "#0e1622" }}
                  />
                </div>
                <span className="tnum w-8 shrink-0 text-right text-[13px] font-medium text-ink-900">{count}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <PanelTitle>Rendimiento por tienda</PanelTitle>
        <div className="scroll-slim overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="border-b border-ink-100">
              <tr>
                <SortableHeader label="Cliente" active={sortKey === "name"} dir={sortDir} onClick={() => toggleSort("name")} />
                <SortableHeader label="Pedidos" numeric active={sortKey === "total"} dir={sortDir} onClick={() => toggleSort("total")} />
                <SortableHeader label="Entregados" numeric active={sortKey === "delivered"} dir={sortDir} onClick={() => toggleSort("delivered")} />
                <SortableHeader label="Incidencias" numeric active={sortKey === "incidents"} dir={sortDir} onClick={() => toggleSort("incidents")} />
                <SortableHeader label="Tasa" active={sortKey === "rate"} dir={sortDir} onClick={() => toggleSort("rate")} />
                <SortableHeader label="Tiempo prom." numeric active={sortKey === "avgHours"} dir={sortDir} onClick={() => toggleSort("avgHours")} />
              </tr>
            </thead>
            <tbody>
              {sortedStoreRows.map((row) => (
                <tr key={row.name} className="border-t border-ink-100 transition-colors hover:bg-ink-50/70">
                  <td className="px-4 py-3 font-medium text-ink-900">{row.name}</td>
                  <td className="tnum px-4 py-3 text-right text-ink-600">{row.total}</td>
                  <td className="tnum px-4 py-3 text-right text-ink-600">{row.delivered}</td>
                  <td className="tnum px-4 py-3 text-right text-ink-600">{row.incidents}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-100">
                        <span
                          className="block h-1.5 rounded-full"
                          style={{
                            width: `${row.rate}%`,
                            backgroundColor: row.rate >= 80 ? "#3e8e5a" : row.rate >= 60 ? "#c08a2e" : "#c0503f",
                          }}
                        />
                      </span>
                      <span className="tnum w-9 font-medium text-ink-900">{row.rate}%</span>
                    </span>
                  </td>
                  <td className="tnum px-4 py-3 text-right text-ink-600">{row.avgHours.toFixed(1)} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Kpi({
  label,
  value,
  side,
  children,
}: {
  label: string;
  value: string;
  side?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-surface p-5">
      <p className="text-xs text-ink-500">{label}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="tnum text-[36px] font-semibold leading-none tracking-tightest text-ink-900">{value}</p>
        {side}
      </div>
      <p className="mt-3 text-xs text-ink-400">{children}</p>
    </div>
  );
}

function SortableHeader({
  label,
  active,
  dir,
  onClick,
  numeric,
}: {
  label: string;
  active: boolean;
  dir: 1 | -1;
  onClick: () => void;
  numeric?: boolean;
}) {
  return (
    <th className={`px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.08em] ${numeric ? "text-right" : "text-left"}`}>
      <button
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 transition-colors ${active ? "text-ink-900" : "text-ink-400 hover:text-ink-700"}`}
      >
        {label}
        <svg width="8" height="10" viewBox="0 0 8 10" aria-hidden>
          <path d="M4 0.5 7 4H1z" fill="currentColor" opacity={active && dir === 1 ? 1 : 0.25} />
          <path d="M4 9.5 1 6h6z" fill="currentColor" opacity={active && dir === -1 ? 1 : 0.25} />
        </svg>
      </button>
    </th>
  );
}
