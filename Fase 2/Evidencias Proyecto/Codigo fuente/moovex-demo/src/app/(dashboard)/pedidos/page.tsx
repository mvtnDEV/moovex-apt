"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { StatBar, StatKey } from "@/components/StatBar";
import { OrderTable } from "@/components/OrderTable";
import { OrderCard } from "@/components/OrderCard";
import { OrderDrawer } from "@/components/OrderDrawer";
import { Pagination } from "@/components/Pagination";
import { OrderStatus } from "@/lib/types";
import { isToday } from "@/lib/utils";
import { Button, EmptyState, Notice, Panel } from "@/components/ui";
import { exportarExcel } from "@/lib/exportar";
import { imprimirEtiquetas } from "@/lib/imprimir";
import { IconArrowIntoBox, IconDownload, IconPrinter, IconRoute, IconSearch } from "@/components/icons";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: { value: OrderStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "Todos los estados" },
  { value: "PENDING", label: "Creado" },
  { value: "RECEIVED", label: "Recepcionado" },
  { value: "IN_TRANSIT", label: "En camino" },
  { value: "DELIVERED", label: "Entregado" },
  { value: "INCIDENT", label: "No entregado" },
];

const selectClass =
  "rounded-md border border-ink-200 bg-surface px-3 py-2 text-[13px] text-ink-700 outline-none transition-colors hover:border-ink-300 focus:border-ink-900";

type PendingAction = { kind: "receive" | "dispatch"; ids: string[] } | null;

export default function PedidosPage() {
  return (
    <Suspense fallback={null}>
      <PedidosContent />
    </Suspense>
  );
}

function PedidosContent() {
  const { currentUser } = useAuth();
  const { orders, stores, receiveOrders, dispatchOrders, printLabels } = useData();
  const searchParams = useSearchParams();

  const [storeFilter, setStoreFilter] = useState(() => searchParams.get("tienda") ?? "ALL");
  const [statusFilter, setStatusFilter] = useState<StatKey>("ALL");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<"hoy" | "historial">("hoy");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const previewOrder = orders.find((o) => o.id === previewId);

  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const storeNames = useMemo(
    () => Object.fromEntries(stores.map((s) => [s.id, s.name])),
    [stores]
  );

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    setPage(1);
  }, [storeFilter, statusFilter, search, period]);

  const baseOrders = useMemo(() => {
    if (!currentUser) return [];
    return isSuperAdmin ? orders : orders.filter((o) => o.storeId === currentUser.storeId);
  }, [orders, currentUser, isSuperAdmin]);

  const periodOrders = useMemo(
    () => (period === "hoy" ? baseOrders.filter((o) => isToday(o.createdAt)) : baseOrders),
    [baseOrders, period]
  );

  const scoped = useMemo(() => {
    const term = search.trim().toLowerCase();
    return periodOrders.filter((o) => {
      if (isSuperAdmin && storeFilter !== "ALL" && o.storeId !== storeFilter) return false;
      if (term) {
        const haystack = `${o.customerName} ${o.addressStreet} ${o.addressComuna} ${o.orderNumber} ${o.customerPhone ?? ""}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [periodOrders, storeFilter, search, isSuperAdmin]);

  const counts = useMemo(() => {
    const c: Record<StatKey, number> = {
      PENDING: 0,
      RECEIVED: 0,
      IN_TRANSIT: 0,
      DELIVERED: 0,
      INCIDENT: 0,
      CANCELLED: 0,
      ALL: scoped.length,
    };
    scoped.forEach((o) => {
      c[o.status] += 1;
    });
    return c;
  }, [scoped]);

  const filtered = useMemo(
    () => (statusFilter === "ALL" ? scoped : scoped.filter((o) => o.status === statusFilter)),
    [scoped, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pendingInScope = scoped.filter((o) => o.status === "PENDING");
  const receivedInScope = scoped.filter((o) => o.status === "RECEIVED");

  const selectedPending = [...selectedIds].filter(
    (id) => orders.find((o) => o.id === id)?.status === "PENDING"
  );
  const selectedReceived = [...selectedIds].filter(
    (id) => orders.find((o) => o.id === id)?.status === "RECEIVED"
  );

  const receiveTargets = selectedIds.size > 0 ? selectedPending : pendingInScope.map((o) => o.id);
  const dispatchTargets = selectedIds.size > 0 ? selectedReceived : receivedInScope.map((o) => o.id);

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllOnPage() {
    const pageIds = paginated.map((o) => o.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function confirmPending() {
    if (!pendingAction) return;
    const actor = currentUser?.name ?? "Moovex";
    if (pendingAction.kind === "receive") {
      const count = receiveOrders(pendingAction.ids, actor);
      setNotice(`${count} pedidos quedaron recepcionados en bodega.`);
    } else {
      const count = dispatchOrders(pendingAction.ids, actor);
      setNotice(`${count} pedidos salieron a ruta.`);
    }
    setSelectedIds(new Set());
    setPendingAction(null);
  }

  // Etiquetas de los pedidos marcados; sin selección, de todo lo que muestra el filtro (como en SendFlow)
  async function handlePrintLabels() {
    const targets = selectedIds.size > 0 ? filtered.filter((o) => selectedIds.has(o.id)) : filtered;
    if (targets.length === 0) return;
    const ok = await imprimirEtiquetas(targets, storeNames);
    if (!ok) {
      setNotice("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.");
      return;
    }
    printLabels(targets.map((o) => o.id));
    setNotice(`${targets.length} etiqueta${targets.length !== 1 ? "s" : ""} lista${targets.length !== 1 ? "s" : ""} para imprimir.`);
  }

  // Planilla Excel con lo que muestra el filtro (todas las páginas), igual que la de SendFlow
  async function handleExport() {
    const n = await exportarExcel(filtered, storeNames, period === "hoy" ? "hoy" : "historial");
    setNotice(n > 0 ? `Planilla descargada con ${n} pedido${n !== 1 ? "s" : ""}.` : "No hay pedidos para exportar con este filtro.");
  }

  const pageIds = paginated.map((o) => o.id);
  const allSelectedOnPage = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));

  const scopeLabel = period === "hoy" ? "movimientos de hoy" : "historial completo";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px] font-semibold leading-none tracking-tightest text-ink-900">
            Pedidos
          </h1>
          <p className="mt-2.5 text-sm text-ink-500">
            <span className="tnum font-medium text-ink-700">{counts.PENDING}</span> por recepcionar
            {" · "}
            <span className="tnum font-medium text-ink-700">{counts.IN_TRANSIT}</span> en ruta
            {" · "}
            {scopeLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="quiet" icon={<IconPrinter size={16} />} onClick={handlePrintLabels}>
            Etiquetas ({selectedIds.size > 0 ? selectedIds.size : filtered.length})
          </Button>
          <Button variant="quiet" icon={<IconDownload size={16} />} onClick={handleExport}>
            Exportar
          </Button>
        </div>
      </header>

      <StatBar counts={counts} active={statusFilter} onSelect={setStatusFilter} />

      {notice && <Notice onDismiss={() => setNotice(null)}>{notice}</Notice>}

      <Panel>
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
          <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-md border border-ink-200 bg-surface px-3 py-2 transition-colors focus-within:border-ink-900">
            <IconSearch size={16} className="shrink-0 text-ink-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cliente, dirección, N° de pedido o teléfono"
              aria-label="Buscar pedidos"
              className="w-full bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-400"
            />
          </div>

          {isSuperAdmin && (
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              aria-label="Filtrar por cliente"
              className={selectClass}
            >
              <option value="ALL">Todos los clientes</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatKey)}
            aria-label="Filtrar por estado"
            className={selectClass}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-md border border-ink-200 p-0.5">
            {(["hoy", "historial"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                aria-pressed={period === p}
                className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                  period === p
                    ? "bg-ink-900 text-white"
                    : "text-ink-500 hover:text-ink-900"
                }`}
              >
                {p === "hoy" ? "Hoy" : "Historial"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-ink-100 px-4 py-3">
          <Button
            variant="primary"
            icon={<IconArrowIntoBox size={16} />}
            disabled={receiveTargets.length === 0}
            onClick={() => setPendingAction({ kind: "receive", ids: receiveTargets })}
          >
            Recepcionar
            <span className="tnum opacity-60">{receiveTargets.length}</span>
          </Button>
          <Button
            variant="secondary"
            icon={<IconRoute size={16} />}
            disabled={dispatchTargets.length === 0}
            onClick={() => setPendingAction({ kind: "dispatch", ids: dispatchTargets })}
          >
            Poner en camino
            <span className="tnum text-ink-400">{dispatchTargets.length}</span>
          </Button>

          <span className="ml-auto text-[13px] text-ink-400">
            {selectedIds.size > 0 ? (
              <span className="flex items-center gap-2">
                <span className="tnum text-ink-700">{selectedIds.size} seleccionados</span>
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="font-medium text-ink-500 underline underline-offset-2 hover:text-ink-900"
                >
                  limpiar
                </button>
              </span>
            ) : (
              "Sin selección: las acciones aplican a todo lo filtrado"
            )}
          </span>
        </div>

        {pendingAction && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 bg-ink-50 px-4 py-3">
            <p className="text-[13px] text-ink-700">
              {pendingAction.kind === "receive"
                ? `Vas a marcar ${pendingAction.ids.length} pedidos como recepcionados.`
                : `Vas a poner ${pendingAction.ids.length} pedidos en ruta.`}{" "}
              <span className="text-ink-400">Esta acción queda en la bitácora del pedido.</span>
            </p>
            <div className="flex items-center gap-2">
              <Button variant="quiet" onClick={() => setPendingAction(null)}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={confirmPending}>
                Confirmar
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <OrderTable
        orders={paginated}
        storeNames={storeNames}
        showStore={isSuperAdmin}
        showDate={period === "historial"}
        selectedIds={selectedIds}
        onToggle={toggleOne}
        onToggleAll={toggleAllOnPage}
        allSelected={allSelectedOnPage}
        onPreview={(o) => setPreviewId(o.id)}
      />

      <OrderDrawer
        order={orders.find((o) => o.id === previewId) ?? null}
        storeName={previewOrder ? storeNames[previewOrder.storeId] : undefined}
        onClose={() => setPreviewId(null)}
        onReceive={(id) => {
          const n = receiveOrders([id], currentUser?.name ?? "Moovex");
          if (n) setNotice("1 pedido quedó recepcionado en bodega.");
        }}
        onDispatch={(id) => {
          const n = dispatchOrders([id], currentUser?.name ?? "Moovex");
          if (n) setNotice("1 pedido salió a ruta.");
        }}
        onPrint={async (o) => {
          const ok = await imprimirEtiquetas([o], storeNames);
          if (ok) printLabels([o.id]);
          else setNotice("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo de nuevo.");
        }}
      />

      <div className="space-y-3 md:hidden">
        {paginated.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            storeNames={storeNames}
            showStore={isSuperAdmin}
            selected={selectedIds.has(order.id)}
            onToggle={() => toggleOne(order.id)}
          />
        ))}
        {paginated.length === 0 && (
          <Panel>
            <EmptyState
              title="Ningún pedido coincide con los filtros"
              hint="Prueba con el historial completo o limpia la búsqueda."
            />
          </Panel>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="tnum text-[13px] text-ink-400">
          {paginated.length} de {filtered.length} pedidos
        </p>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
