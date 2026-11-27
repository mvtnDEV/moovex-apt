"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { useData } from "@/contexts/DataContext";
import { AlertType } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { Button, EmptyState } from "@/components/ui";
import { IconCheck, IconClock, IconPulse, IconRoute, IconWarning } from "@/components/icons";

const TYPE: Record<AlertType, { label: string; action: string }> = {
  STALLED_IN_TRANSIT: { label: "Detenido en ruta", action: "Contactar al conductor y confirmar la posición." },
  NOT_SENT: { label: "Sin despachar", action: "Asignar a la próxima ruta disponible." },
  DELIVERY_FAILED: { label: "Entrega fallida", action: "Coordinar reintento con el destinatario." },
  MULTIPLE_INCIDENTS: { label: "Incidencias repetidas", action: "Revisar la calidad de direcciones con la tienda." },
};

const TYPE_ICON: Record<AlertType, (p: { size?: number }) => JSX.Element> = {
  STALLED_IN_TRANSIT: IconRoute,
  NOT_SENT: IconClock,
  DELIVERY_FAILED: IconWarning,
  MULTIPLE_INCIDENTS: IconPulse,
};

type Filter = "ALL" | "critical" | "warning";

export default function AlertasPage() {
  const { currentUser } = useAuth();
  const guardRouter = useRouter();
  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") guardRouter.replace("/recepciones");
  }, [currentUser, guardRouter]);
  const { alerts, stores, resolveAlert } = useData();
  const [filter, setFilter] = useState<Filter>("ALL");
  const storeNames = useMemo(() => Object.fromEntries(stores.map((s) => [s.id, s.name])), [stores]);

  const active = alerts.filter((a) => !a.resolved);
  const critical = active.filter((a) => a.severity === "critical");
  const warning = active.filter((a) => a.severity === "warning");
  const resolved = alerts.filter((a) => a.resolved).length;
  const visible = filter === "ALL" ? active : active.filter((a) => a.severity === filter);
  // Críticas primero, luego por antigüedad
  const ordered = [...visible].sort(
    (a, b) =>
      Number(b.severity === "critical") - Number(a.severity === "critical") ||
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "ALL", label: "Todas", n: active.length },
    { key: "critical", label: "Críticas", n: critical.length },
    { key: "warning", label: "Advertencias", n: warning.length },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px] font-semibold leading-none tracking-tightest text-ink-900">Alertas</h1>
          <p className="mt-2.5 text-sm text-ink-500">
            Pedidos que se salieron del flujo esperado. Se recalculan con cada movimiento.
          </p>
        </div>
        {active.length > 0 && (
          <Button variant="secondary" icon={<IconCheck size={15} />} onClick={() => active.forEach((a) => resolveAlert(a.id))}>
            Resolver todas
          </Button>
        )}
      </header>

      {/* Resumen: la parte crítica manda */}
      <div className="grid gap-px overflow-hidden rounded-xl border border-ink-100 bg-ink-100 sm:grid-cols-[1.3fr_1fr_1fr]">
        <div className="grain relative bg-ink-950 px-6 py-5 on-ink">
          <p className="text-xs text-ink-400">Requieren acción ahora</p>
          <p className="tnum mt-2 text-[44px] font-semibold leading-none tracking-tightest text-white">
            {critical.length}
            <span className="ml-2 align-middle text-sm font-normal text-ink-500">críticas</span>
          </p>
          <span className="absolute right-5 top-5 h-2.5 w-2.5 rounded-full bg-state-incident live-dot" />
        </div>
        <div className="bg-surface px-6 py-5">
          <p className="text-xs text-ink-500">Advertencias</p>
          <p className="tnum mt-2 text-[30px] font-semibold leading-none tracking-tightest text-ink-900">{warning.length}</p>
          <p className="mt-2 text-xs text-ink-400">Pueden esperar unas horas</p>
        </div>
        <div className="bg-surface px-6 py-5">
          <p className="text-xs text-ink-500">Resueltas en el turno</p>
          <p className="tnum mt-2 text-[30px] font-semibold leading-none tracking-tightest text-state-delivered">{resolved}</p>
          <p className="mt-2 text-xs text-ink-400">Bitácora al día</p>
        </div>
      </div>

      <div className="inline-flex rounded-lg border border-ink-200 bg-surface p-0.5" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={filter === t.key}
            onClick={() => setFilter(t.key)}
            className={`flex items-center gap-2 rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              filter === t.key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
            }`}
          >
            {t.label}
            <span className={`tnum text-xs ${filter === t.key ? "text-ink-300" : "text-ink-400"}`}>{t.n}</span>
          </button>
        ))}
      </div>

      {ordered.length === 0 ? (
        <div className="rounded-xl border border-ink-100 bg-surface">
          <EmptyState title="Sin alertas activas" hint="Todos los pedidos avanzan dentro de los tiempos esperados." />
        </div>
      ) : (
        <ul className="stagger space-y-3">
          {ordered.map((alert) => {
            const isCritical = alert.severity === "critical";
            const Icon = TYPE_ICON[alert.type];
            return (
              <li
                key={alert.id}
                className="group relative flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden rounded-xl border border-ink-100 bg-surface py-4 pl-6 pr-4 transition-shadow hover:shadow-raised"
              >
                <span
                  className="absolute inset-y-0 left-0 w-1"
                  style={{ backgroundColor: isCritical ? "#c0503f" : "#c08a2e" }}
                />
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: isCritical ? "#fbeeec" : "#fbf4e6",
                    color: isCritical ? "#8d3729" : "#7a5512",
                  }}
                >
                  <Icon size={19} />
                </span>

                <div className="min-w-[220px] flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-semibold text-ink-900">{TYPE[alert.type].label}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: isCritical ? "#c0503f" : "#f3e6c8",
                        color: isCritical ? "#fff" : "#7a5512",
                      }}
                    >
                      {isCritical ? "Crítica" : "Advertencia"}
                    </span>
                    <span className="text-ink-400">· {timeAgo(alert.createdAt)}</span>
                  </p>
                  <p className="mt-1 text-sm text-ink-700">{alert.message}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {alert.storeId ? storeNames[alert.storeId] : "Red"} · Sugerido: {TYPE[alert.type].action}
                  </p>
                </div>

                <div className="ml-auto flex items-center gap-2">
                  {alert.orderId && (
                    <Link
                      href={`/pedidos/${alert.orderId}`}
                      className="rounded-md border border-ink-200 px-3 py-2 font-mono text-[13px] text-ink-700 transition-colors hover:border-ink-300 hover:bg-ink-50"
                    >
                      {alert.orderNumber}
                    </Link>
                  )}
                  <Button variant="primary" icon={<IconCheck size={15} />} onClick={() => resolveAlert(alert.id)}>
                    Resolver
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
