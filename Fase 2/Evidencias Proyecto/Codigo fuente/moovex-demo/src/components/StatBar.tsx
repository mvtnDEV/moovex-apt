"use client";

import { OrderStatus } from "@/lib/types";
import { STATUS_META } from "@/lib/statusMeta";

export type StatKey = OrderStatus | "ALL";

const STATS: { key: StatKey; label: string }[] = [
  { key: "PENDING", label: "Creados" },
  { key: "RECEIVED", label: "Recepcionados" },
  { key: "IN_TRANSIT", label: "En camino" },
  { key: "DELIVERED", label: "Entregados" },
  { key: "INCIDENT", label: "No entregados" },
  { key: "ALL", label: "Total" },
];

/**
 * Pipeline: una barra proporcional del flujo completo y, debajo, los contadores que filtran.
 * El total se lee de un vistazo; cada tramo de la barra es también un filtro.
 */
export function StatBar({
  counts,
  active,
  onSelect,
}: {
  counts: Record<StatKey, number>;
  active: StatKey;
  onSelect: (key: StatKey) => void;
}) {
  const flow = STATS.filter((s) => s.key !== "ALL");
  const total = Math.max(1, flow.reduce((sum, s) => sum + (counts[s.key] ?? 0), 0));

  return (
    <div className="overflow-hidden rounded-xl border border-ink-100 bg-surface" role="group" aria-label="Filtrar por estado">
      <div className="flex h-1.5 gap-px bg-ink-100">
        {flow.map((s) => {
          const n = counts[s.key] ?? 0;
          if (!n) return null;
          const dim = active !== "ALL" && active !== s.key;
          return (
            <button
              key={s.key}
              tabIndex={-1}
              aria-hidden
              onClick={() => onSelect(active === s.key ? "ALL" : s.key)}
              className="h-full transition-all duration-500 ease-spring"
              style={{
                width: `${(n / total) * 100}%`,
                backgroundColor: STATUS_META[s.key as OrderStatus].dot,
                opacity: dim ? 0.25 : 1,
              }}
            />
          );
        })}
      </div>
      <div className="scroll-slim flex overflow-x-auto">
        {STATS.map((s) => {
          const isActive = active === s.key;
          const dot = s.key === "ALL" ? null : STATUS_META[s.key as OrderStatus].dot;
          const n = counts[s.key] ?? 0;
          const share = s.key === "ALL" ? null : Math.round((n / total) * 100);
          return (
            <button
              key={s.key}
              onClick={() => onSelect(isActive ? "ALL" : s.key)}
              aria-pressed={isActive}
              className="group relative min-w-[104px] flex-1 border-r border-ink-100 px-3.5 py-3.5 xl:min-w-[136px] xl:px-4 text-left transition-colors duration-200 last:border-r-0 hover:bg-ink-50"
              style={{ backgroundColor: isActive ? "var(--ink-50)" : undefined }}
            >
              <span className="flex items-center gap-1.5">
                {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />}
                <span className="text-xs font-medium text-ink-500">{s.label}</span>
              </span>
              <span className="mt-1.5 flex items-baseline gap-2">
                <span className="tnum text-[26px] font-semibold leading-none tracking-tightest text-ink-900">
                  {n}
                </span>
                {share !== null && (
                  <span className="tnum text-xs text-ink-400">{share}%</span>
                )}
              </span>
              {isActive && (
                <span
                  className="absolute inset-x-0 bottom-0 h-[2px]"
                  style={{ backgroundColor: dot ?? "var(--ink-900)" }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
