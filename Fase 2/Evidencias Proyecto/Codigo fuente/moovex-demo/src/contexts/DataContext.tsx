"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { STORES } from "@/lib/mock";
import { deriveAlerts } from "@/lib/alertas";
import { Alert, Order } from "@/lib/types";
import { applyAction, applyPlan } from "@/lib/apply";
import { construirPlan } from "@/lib/planificador";
import { DRIVERS, type Zone } from "@/lib/zonas";
import { appendAction, NewSyncAction, readActions, subscribe, SyncAction } from "@/lib/sync";

interface DataContextValue {
  stores: typeof STORES;
  orders: Order[];
  /** Último plan publicado de cada zona: ids de pedido en orden de visita */
  planes: Record<string, string[]>;
  alerts: Alert[];
  /** Agrega pedidos nuevos (quedan PENDING). Devuelve cuántos se agregaron de verdad. */
  createOrders: (orders: Order[], actor: string) => number;
  receiveOrders: (orderIds: string[], actor: string) => number;
  dispatchOrders: (orderIds: string[], actor: string) => number;
  markDelivered: (
    orderId: string,
    receptorName: string,
    receptorRut: string,
    note: string,
    actor: string
  ) => void;
  markIncident: (orderId: string, reason: string, note: string, actor: string) => void;
  printLabels: (orderIds: string[]) => void;
  resolveAlert: (alertId: string) => void;
  getOrderById: (id: string) => Order | undefined;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [planes, setPlanes] = useState<Record<string, string[]>>({});
  const [resueltas, setResueltas] = useState<Set<string>>(new Set());
  const [minuto, setMinuto] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setMinuto(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const alerts = useMemo<Alert[]>(
    () => deriveAlerts(orders, STORES, new Date(minuto)).map((a) => (resueltas.has(a.id) ? { ...a, resolved: true } : a)),
    [orders, minuto, resueltas]
  );
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const planesRef = useRef(planes);
  planesRef.current = planes;
  // Acciones ya reflejadas en pantalla (propias o llegadas de la app / otra pestaña)
  const appliedRef = useRef<Set<string>>(new Set());

  // Reproduce las acciones del registro compartido y escucha las que lleguen después.
  useEffect(() => {
    function sync(actions: SyncAction[]) {
      if (actions.length === 0 && appliedRef.current.size > 0) {
        // Reinicio de la demo: vuelve a estar vacía
        appliedRef.current = new Set();
        setOrders([]);
        setPlanes({});
        setResueltas(new Set());
        return;
      }
      const fresh = actions.filter((a) => !appliedRef.current.has(a.id));
      if (fresh.length === 0) return;
      fresh.forEach((a) => appliedRef.current.add(a.id));
      setOrders((prev) => fresh.reduce((acc, a) => applyAction(acc, a), prev));
      setPlanes((prev) => fresh.reduce((acc, a) => applyPlan(acc, a), prev));
    }
    sync(readActions());
    return subscribe(sync);
  }, []);

  /** Aplica la acción aquí y la deja en el registro para la app y las demás pestañas. */
  function commit(action: NewSyncAction): Order[] {
    const full = appendAction(action);
    appliedRef.current.add(full.id);
    const siguiente = applyAction(ordersRef.current, full);
    ordersRef.current = siguiente;
    setOrders(siguiente);
    if (full.type === "plan") {
      planesRef.current = applyPlan(planesRef.current, full);
      setPlanes(planesRef.current);
    }
    return siguiente;
  }

  /** Publica el orden de visita de cada zona que tenga pedidos en camino (o cambió respecto del plan anterior). */
  function publicarPlanes(lista: Order[], actor: string) {
    for (const zone of Object.keys(DRIVERS) as Zone[]) {
      const previo = planesRef.current[zone] ?? [];
      const nuevo = construirPlan(lista, zone, previo);
      if (nuevo.length > 0 && nuevo.join() !== previo.join()) commit({ type: "plan", zone, orderIds: nuevo, actor });
    }
  }

  function createOrders(nuevos: Order[], actor: string): number {
    const antes = ordersRef.current.length;
    const agregados =
      applyAction(ordersRef.current, { id: "prueba", type: "create", orders: nuevos, at: "", actor }).length - antes;
    if (agregados > 0) commit({ type: "create", orders: nuevos, actor });
    return agregados;
  }

  function receiveOrders(orderIds: string[], actor: string): number {
    const count = ordersRef.current.filter(
      (o) => orderIds.includes(o.id) && o.status === "PENDING"
    ).length;
    if (count > 0) commit({ type: "receive", orderIds, actor });
    return count;
  }

  function dispatchOrders(orderIds: string[], actor: string): number {
    const count = ordersRef.current.filter(
      (o) => orderIds.includes(o.id) && o.status === "RECEIVED"
    ).length;
    if (count > 0) publicarPlanes(commit({ type: "dispatch", orderIds, actor }), actor);
    return count;
  }

  function markDelivered(
    orderId: string,
    receptorName: string,
    receptorRut: string,
    note: string,
    actor: string
  ) {
    commit({ type: "deliver", orderId, receptorName, receptorRut, note, actor });
  }

  function markIncident(orderId: string, reason: string, note: string, actor: string) {
    commit({ type: "incident", orderId, reason, note, actor });
  }

  function printLabels(orderIds: string[]) {
    setOrders((prev) =>
      prev.map((o) => (orderIds.includes(o.id) ? { ...o, labelPrinted: true } : o))
    );
  }

  function resolveAlert(alertId: string) {
    setResueltas((prev) => new Set(prev).add(alertId));
  }

  function getOrderById(id: string) {
    return orders.find((o) => o.id === id);
  }

  return (
    <DataContext.Provider
      value={{
        stores: STORES,
        orders,
        planes,
        alerts,
        createOrders,
        receiveOrders,
        dispatchOrders,
        markDelivered,
        markIncident,
        printLabels,
        resolveAlert,
        getOrderById,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData debe usarse dentro de DataProvider");
  return ctx;
}
