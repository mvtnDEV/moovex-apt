"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { KpiBar } from "@/components/KpiBar";
import { LoteEstado } from "@/components/LoteEstado";
import { Tabs } from "@/components/Tabs";
import { Button, EmptyState, PageHeader } from "@/components/ui";
import { NuevoPedido } from "@/components/NuevoPedido";
import { IconChevronRight, IconSearch } from "@/components/icons";
import { TABLE_CARD, TH, THR } from "@/components/tableStyles";
import { deriveEsperados, deriveLotes, localDate, type Lote } from "@/lib/lotes";
import { formatDateTime } from "@/lib/utils";

type Periodo = "hoy" | "7d" | "todo";
const PERIODOS: { key: Periodo; label: string }[] = [
  { key: "hoy", label: "Hoy" },
  { key: "7d", label: "7 días" },
  { key: "todo", label: "Todo" },
];

function enPeriodo(l: Lote, p: Periodo): boolean {
  if (p === "todo") return true;
  if (p === "hoy") return l.date === localDate(new Date().toISOString());
  return Date.now() - new Date(l.at).getTime() <= 7 * 24 * 3600 * 1000;
}

export default function RecepcionesPage() {
  const { orders, stores } = useData();
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === "SUPER_ADMIN";
  const [tab, setTab] = useState<"recibidos" | "esperados">("recibidos");
  const [periodo, setPeriodo] = useState<Periodo>("7d");
  const [query, setQuery] = useState("");
  const [nuevo, setNuevo] = useState(false);

  const storeNames = useMemo(() => Object.fromEntries(stores.map((s) => [s.id, s.name])), [stores]);
  const scope = useMemo(
    () => (isAdmin ? orders : orders.filter((o) => o.storeId === currentUser?.storeId)),
    [orders, isAdmin, currentUser]
  );
  const recibidos = useMemo(() => deriveLotes(scope), [scope]);
  const esperados = useMemo(() => deriveEsperados(scope), [scope]);

  const term = query.trim().toLowerCase();
  const lista = (tab === "recibidos" ? recibidos.filter((l) => enPeriodo(l, periodo)) : esperados).filter(
    (l) => !term || (storeNames[l.storeId] ?? l.storeId).toLowerCase().includes(term)
  );

  const sum = (f: (l: Lote) => number) => lista.reduce((n, l) => n + f(l), 0);
  const declarado = sum((l) => l.declarado);
  const scan = sum((l) => l.scan);
  const faltan = sum((l) => l.faltan);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recepciones"
        meta="Lo que ingresó a bodega, por cliente, frente a lo que cada cliente declaró."
        actions={<Button variant="primary" onClick={() => setNuevo(true)}>Nuevo pedido</Button>}
      />
      {nuevo && <NuevoPedido onClose={() => setNuevo(false)} />}

      <KpiBar
        items={[
          { label: tab === "recibidos" ? "Lotes" : "Clientes con envíos por llegar", value: lista.length },
          { label: "Bultos declarados", value: declarado },
          {
            label: "Escaneados",
            value: scan,
            ring: declarado ? Math.round((scan / declarado) * 100) : 0,
            tone: "#a3e635",
          },
          { label: "Sin código", value: sum((l) => l.sinCodigo), tone: "#c9922a" },
          { label: "Faltantes", value: faltan, tone: faltan ? "#d9534f" : "#3e8e5a" },
        ]}
      />

      <div className="rounded-xl border border-ink-100 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-1">
          <Tabs
            tabs={[
              { key: "recibidos", label: "Recibidos", count: recibidos.filter((l) => enPeriodo(l, periodo)).length },
              { key: "esperados", label: "Por recibir", count: esperados.length },
            ]}
            value={tab}
            onChange={(k) => setTab(k as "recibidos" | "esperados")}
          />
          <div className="flex flex-wrap items-center gap-2 pb-2">
            {tab === "recibidos" && (
              <div className="flex rounded-lg border border-ink-200 p-0.5">
                {PERIODOS.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => setPeriodo(p.key)}
                    aria-pressed={periodo === p.key}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      periodo === p.key ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <label className="flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-1.5 text-[13px] text-ink-500">
              <IconSearch size={14} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar por cliente"
                className="w-44 bg-transparent outline-none placeholder:text-ink-400"
              />
            </label>
          </div>
        </div>

        {lista.length === 0 ? (
          <EmptyState
            title={tab === "recibidos" ? "No hay recepciones en este periodo" : "No hay envíos por recibir"}
            hint={
              tab === "recibidos"
                ? "Prueba con otro periodo o revisa la pestaña Por recibir."
                : "Todo lo declarado ya llegó a bodega."
            }
          />
        ) : (
          <div className={`${TABLE_CARD} rounded-none border-0 border-t`}>
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr>
                  <th className={TH}>Cliente</th>
                  <th className={THR}>Declarado</th>
                  <th className={`${THR} hidden md:table-cell`}>Sin código</th>
                  <th className={THR}>Scan</th>
                  <th className={THR}>Total</th>
                  <th className={TH}>Estado</th>
                  <th className={`${TH} hidden lg:table-cell`}>
                    {tab === "recibidos" ? "Fecha de recepción" : "Último pedido"}
                  </th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {lista.map((l) => (
                  <tr key={l.id} className="group border-t border-ink-100 transition-colors hover:bg-ink-50/70">
                    <td className="px-3 py-3">
                      <Link
                        href={`/recepciones/${l.id}`}
                        className="font-medium text-ink-900 underline-offset-4 hover:underline"
                      >
                        {storeNames[l.storeId] ?? l.storeId}
                      </Link>
                      <span className="block text-xs text-ink-400">{l.orderIds.length} pedidos</span>
                    </td>
                    <td className="tnum px-3 py-3 text-right text-ink-700">{l.declarado}</td>
                    <td
                      className={`tnum hidden px-3 py-3 text-right md:table-cell ${
                        l.sinCodigo ? "font-medium text-[#8a5f12]" : "text-ink-400"
                      }`}
                    >
                      {l.sinCodigo}
                    </td>
                    <td className="tnum px-3 py-3 text-right text-ink-700">{l.scan}</td>
                    <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{l.total}</td>
                    <td className="px-3 py-3">
                      <LoteEstado lote={l} esperado={tab === "esperados"} />
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-3 text-ink-500 lg:table-cell">
                      {formatDateTime(l.at)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Link
                        href={`/recepciones/${l.id}`}
                        className="inline-flex rounded p-1 text-ink-300 hover:text-ink-900"
                        aria-label="Abrir lote"
                      >
                        <IconChevronRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
