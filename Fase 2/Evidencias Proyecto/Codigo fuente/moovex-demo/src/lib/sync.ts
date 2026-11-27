// Estado compartido entre el panel, el tracking y moovex-app (servida en /app).
// Todo vive en el mismo origen, así que se comunican por localStorage: cada pieza
// agrega "acciones" a un registro común y las demás las reproducen sobre la misma
// semilla de pedidos. Este archivo se copia a moovex-app/src/lib/sync.ts.

import type { Order } from "./types";

export const ACTIONS_KEY = "moovex-demo-actions-v2";
/** Estado propio de moovex-app (AsyncStorage en web = localStorage con esta clave). */
export const APP_STATE_KEY = "moovex-demo-v2";

export type SyncAction =
  | { id: string; type: "create"; orders: Order[]; at: string; actor: string }
  | { id: string; type: "plan"; zone: string; orderIds: string[]; at: string; actor: string }
  | { id: string; type: "receive"; orderIds: string[]; at: string; actor: string }
  | { id: string; type: "dispatch"; orderIds: string[]; at: string; actor: string }
  | {
      id: string;
      type: "deliver";
      orderId: string;
      at: string;
      actor: string;
      receptorName: string;
      receptorRut: string;
      note: string;
      /** Foto de la entrega como data URL comprimida */
      foto?: string;
      /** Firma de quien recibe: trazo SVG sobre un lienzo de 320 x 140 */
      firma?: string;
    }
  | {
      id: string;
      type: "incident";
      orderId: string;
      at: string;
      actor: string;
      reason: string;
      note: string;
    };

export type NewSyncAction =
  | Omit<Extract<SyncAction, { type: "create" }>, "id" | "at">
  | Omit<Extract<SyncAction, { type: "plan" }>, "id" | "at">
  | Omit<Extract<SyncAction, { type: "receive" }>, "id" | "at">
  | Omit<Extract<SyncAction, { type: "dispatch" }>, "id" | "at">
  | Omit<Extract<SyncAction, { type: "deliver" }>, "id" | "at">
  | Omit<Extract<SyncAction, { type: "incident" }>, "id" | "at">;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function newActionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function readActions(): SyncAction[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(ACTIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Agrega una acción al registro común y la devuelve con su id y hora. */
export function appendAction(action: NewSyncAction): SyncAction {
  const full = { ...action, id: newActionId(), at: new Date().toISOString() } as SyncAction;
  const s = storage();
  if (s) {
    const previas = readActions();
    try {
      s.setItem(ACTIONS_KEY, JSON.stringify([...previas, full]));
    } catch {
      // Sin espacio: la entrega se registra sin foto ni firma antes que perderse.
      // Sin localStorage la demo sigue funcionando, solo que sin sincronizar.
      if (full.type === "deliver" && (full.foto || full.firma)) {
        try {
          s.setItem(ACTIONS_KEY, JSON.stringify([...previas, { ...full, foto: undefined, firma: undefined }]));
        } catch {
          // tampoco cabe: queda solo en memoria
        }
      }
    }
  }
  return full;
}

/** Avisa cuando OTRA pestaña, iframe o la app cambia el registro (o lo reinicia). */
export function subscribe(cb: (actions: SyncAction[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  function onStorage(e: StorageEvent) {
    if (e.key === ACTIONS_KEY || e.key === null) cb(readActions());
  }
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

/** Deja la demo como al principio: borra el registro y el estado de la app. */
export function resetDemo(): void {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(APP_STATE_KEY);
    s.removeItem(ACTIONS_KEY);
    // Trazados de ruta guardados por el panel (moovex-trazado:<zona>:<ids>)
    for (let i = s.length - 1; i >= 0; i--) {
      const k = s.key(i);
      if (k && k.startsWith("moovex-trazado:")) s.removeItem(k);
    }
  } catch {
    // nada que hacer
  }
}
