"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { STATUS_META } from "@/lib/statusMeta";
import { OrderStatus } from "@/lib/types";
import { initials } from "@/lib/utils";
import { Ring, Sparkline } from "@/components/charts";
import { PageHeader } from "@/components/ui";
import { IconArrowRight, IconPin } from "@/components/icons";

const FLOW: OrderStatus[] = ["PENDING", "RECEIVED", "IN_TRANSIT", "DELIVERED", "INCIDENT"];

export default function ClientesPage() {
  const { stores, orders } = useData();
  const { currentUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") router.replace("/recepciones");
  }, [currentUser, router]);

  const cards = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toDateString();
    });
    return stores.map((store) => {
      const mine = orders.filter((o) => o.storeId === store.id);
      const delivered = mine.filter((o) => o.status === "DELIVERED").length;
      const incidents = mine.filter((o) => o.status === "INCIDENT").length;
      const finished = delivered + incidents;
      const counts = Object.fromEntries(FLOW.map((s) => [s, mine.filter((o) => o.status === s).length])) as Record<
        OrderStatus,
        number
      >;
      return {
        store,
        total: mine.length,
        rate: finished ? Math.round((delivered / finished) * 100) : 0,
        open: counts.PENDING + counts.RECEIVED + counts.IN_TRANSIT,
        counts,
        trend: days.map((d) => mine.filter((o) => new Date(o.createdAt).toDateString() === d).length),
      };
    });
  }, [stores, orders]);

  const best = [...cards].sort((a, b) => b.rate - a.rate)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        meta={
          <>
            <span className="tnum font-medium text-ink-700">{stores.length}</span> cuentas conectadas con retiro programado en la
            Región Metropolitana.
            {best && best.rate > 0 && (
              <>
                {" "}
                Mejor tasa de entrega: <span className="font-medium text-ink-700">{best.store.name}</span> ({best.rate}%).
              </>
            )}
          </>
        }
      />

      <ul className="stagger grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {cards.map(({ store, total, rate, open, counts, trend }) => (
          <li
            key={store.id}
            className="group flex flex-col rounded-2xl border border-ink-100 bg-surface p-5 transition-all duration-300 ease-spring hover:-translate-y-0.5 hover:shadow-raised"
          >
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-[13px] font-semibold text-accent">
                {initials(store.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink-900">{store.name}</h2>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-state-delivered" />
                    Activa
                  </span>
                </div>
                <p className="mt-1 flex items-start gap-1.5 text-[13px] text-ink-500">
                  <IconPin size={14} className="mt-0.5 shrink-0 text-ink-300" />
                  <span className="truncate">{store.pickupAddress}</span>
                </p>
              </div>
              <Ring value={rate} size={58} stroke={5} color={rate >= 80 ? "#3e8e5a" : rate >= 60 ? "#c08a2e" : "#c0503f"} />
            </div>

            <div className="mt-5 grid grid-cols-[1fr_auto] items-end gap-4">
              <div>
                <p className="text-xs text-ink-400">Pedidos últimos 7 días</p>
                <p className="tnum mt-1 text-[28px] font-semibold leading-none tracking-tightest text-ink-900">
                  {total}
                  <span className="ml-2 text-xs font-normal text-ink-400">{open} abiertos</span>
                </p>
              </div>
              <Sparkline data={trend} width={110} height={34} color="#0e1622" />
            </div>

            <div className="mt-5">
              <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-ink-100">
                {FLOW.map(
                  (s) =>
                    counts[s] > 0 && (
                      <span
                        key={s}
                        title={`${STATUS_META[s].label}: ${counts[s]}`}
                        style={{ width: `${(counts[s] / Math.max(1, total)) * 100}%`, backgroundColor: STATUS_META[s].dot }}
                      />
                    )
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-ink-400">
                {FLOW.filter((s) => counts[s] > 0).map((s) => (
                  <span key={s} className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_META[s].dot }} />
                    <span className="tnum">{counts[s]}</span> {STATUS_META[s].label.toLowerCase()}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink-100 pt-4">
              <Link
                href={`/clientes/${store.id}`}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink-700 transition-colors hover:text-ink-900"
              >
                Ver ficha
                <IconArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
