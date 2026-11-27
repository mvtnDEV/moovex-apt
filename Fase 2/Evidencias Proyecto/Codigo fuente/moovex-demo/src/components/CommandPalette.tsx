"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { STATUS_META } from "@/lib/statusMeta";
import { IconBars, IconInbox, IconMap, IconPulse, IconReceipt, IconRoute, IconSearch, IconStore } from "./icons";

interface Item {
  id: string;
  label: string;
  hint: string;
  href: string;
  icon?: JSX.Element;
  dot?: string;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { currentUser } = useAuth();
  const { orders } = useData();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isAdmin = currentUser?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (open) {
      setQuery("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const pages: Item[] = [
      { id: "p-recepciones", label: "Recepciones", hint: "Ir a", href: "/recepciones", icon: <IconInbox size={16} /> },
      { id: "p-pedidos", label: "Pedidos", hint: "Ir a", href: "/pedidos", icon: <IconReceipt size={16} /> },
      ...(isAdmin
        ? [
            { id: "p-torre", label: "Inicio (Torre de control)", hint: "Ir a", href: "/torre", icon: <IconMap size={16} /> },
            { id: "p-rutas", label: "Rutas", hint: "Ir a", href: "/rutas", icon: <IconRoute size={16} /> },
            { id: "p-alertas", label: "Alertas", hint: "Ir a", href: "/alertas", icon: <IconPulse size={16} /> },
            { id: "p-clientes", label: "Clientes", hint: "Ir a", href: "/clientes", icon: <IconStore size={16} /> },
            { id: "p-metricas", label: "Métricas", hint: "Ir a", href: "/metricas", icon: <IconBars size={16} /> },
            { id: "p-facturacion", label: "Facturación", hint: "Ir a", href: "/facturacion", icon: <IconReceipt size={16} /> },
          ]
        : []),
    ];
    const term = query.trim().toLowerCase();
    const scope = isAdmin ? orders : orders.filter((o) => o.storeId === currentUser?.storeId);
    const found: Item[] = term
      ? scope
          .filter((o) =>
            `${o.orderNumber} ${o.customerName} ${o.addressComuna} ${o.customerPhone ?? ""}`
              .toLowerCase()
              .includes(term)
          )
          .slice(0, 7)
          .map((o) => ({
            id: o.id,
            label: `${o.orderNumber} · ${o.customerName}`,
            hint: `${STATUS_META[o.status].label} · ${o.addressComuna}`,
            href: `/pedidos/${o.id}`,
            dot: STATUS_META[o.status].dot,
          }))
      : [];
    const filteredPages = term ? pages.filter((p) => p.label.toLowerCase().includes(term)) : pages;
    return [...filteredPages, ...found];
  }, [query, orders, isAdmin, currentUser]);

  useEffect(() => setCursor(0), [query]);

  if (!open) return null;

  function go(item: Item) {
    onClose();
    router.push(item.href);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]" role="dialog" aria-modal="true" aria-label="Buscar">
      <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-[3px]" onClick={onClose} />
      <div className="relative w-full max-w-[560px] animate-fade-in overflow-hidden rounded-2xl bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-ink-100 px-4">
          <IconSearch size={17} className="text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(items.length - 1, c + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              }
              if (e.key === "Enter" && items[cursor]) go(items[cursor]);
            }}
            placeholder="Buscar pedido, cliente, comuna o ir a una sección…"
            className="w-full bg-transparent py-4 text-[15px] text-ink-900 outline-none placeholder:text-ink-400"
          />
          <kbd className="rounded border border-ink-200 px-1.5 py-0.5 font-mono text-[10px] text-ink-400">ESC</kbd>
        </div>
        <ul className="scroll-slim max-h-[360px] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-400">Sin resultados para “{query}”.</li>}
          {items.map((item, i) => (
            <li key={item.id}>
              <button
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(item)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  i === cursor ? "bg-ink-50" : ""
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-ink-100 bg-surface text-ink-500">
                  {item.icon ?? <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.dot }} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900">{item.label}</span>
                <span className="shrink-0 text-xs text-ink-400">{item.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t border-ink-100 bg-ink-50/60 px-4 py-2.5 text-[11px] text-ink-400">
          <span>↑↓ navegar</span>
          <span>↵ abrir</span>
          <span className="ml-auto">Moovex · búsqueda global</span>
        </div>
      </div>
    </div>
  );
}
