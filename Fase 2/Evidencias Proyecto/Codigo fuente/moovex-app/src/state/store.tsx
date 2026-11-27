import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
// Los datos de ejemplo solo se usan en las escenas de captura (?escena=); en uso normal todo sale del registro.
import { BODEGA_ORDERS, ROUTE } from "../data/fixtures";
import { processScan, type ScanItem, type ScanResult } from "../lib/scan";
import { appendAction, readActions, subscribe, type SyncAction } from "../lib/sync";
import { escenaDeUrl } from "./escena";
import { pedidosAhora, refrescarPedidos } from "./pedidos";

export type StopStatus = "pending" | "delivered" | "incident";
export interface StopState {
  status: StopStatus;
  at?: number;
  receptor?: string;
  rut?: string;
  /** Evidencia de la entrega: viaja al registro compartido y no se guarda en el estado de la app */
  foto?: string;
  firma?: string;
  reason?: string;
  note?: string;
}
export interface ClosedLot {
  bultos: number;
  pedidos: number;
  at: number;
}

export interface DemoState {
  scanned: ScanItem[];
  last: ScanResult | null;
  lots: ClosedLot[];
  stops: Record<string, StopState>;
  dayClosedAt: number | null;
}

const KEY = "moovex-demo-v2";

// Hora fija para que las capturas siempre digan lo mismo
function at(h: number, m: number) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/** Paradas sin avance: una parada que no está en el registro cuenta como pendiente. */
function emptyStops(): Record<string, StopState> {
  return {};
}

/** Lotes ya cerrados que muestran las escenas de captura; en uso normal el día parte sin lotes. */
const LOTES_EJEMPLO: ClosedLot[] = [
  { bultos: 31, pedidos: 26, at: at(8, 52) },
  { bultos: 28, pedidos: 23, at: at(10, 14) },
];

export function initialState(): DemoState {
  return {
    scanned: [],
    last: null,
    lots: [],
    stops: emptyStops(),
    dayClosedAt: null,
  };
}

// Escanea en orden hasta `n` bultos, dejando el pack indicado a medias si se pide
function scanUntil(n: number, opts: { dejarPackIncompleto?: boolean } = {}): DemoState {
  const s = initialState();
  let scanned: ScanItem[] = [];
  let last: ScanResult | null = null;
  let t = at(11, 2);
  const pack = BODEGA_ORDERS.find((o) => o.packageCount === 3) ?? BODEGA_ORDERS.find((o) => o.packageCount > 1);
  for (const o of BODEGA_ORDERS) {
    for (let b = 1; b <= o.packageCount; b++) {
      if (scanned.length >= n) break;
      if (opts.dejarPackIncompleto && o === pack && b > 1) continue;
      const r = processScan(BODEGA_ORDERS, scanned, `${o.qrCode}-${b}`, (t += 23_000));
      scanned = r.scanned;
      last = r.result;
    }
  }
  return { ...s, scanned, last };
}

function routeProgress(delivered: number, incidents: number): Record<string, StopState> {
  const stops: Record<string, StopState> = {};
  let t = at(9, 12);
  ROUTE.forEach((s, i) => {
    t += (21 + ((i * 7) % 11)) * 60_000;
    if (i < delivered) stops[s.order.id] = { status: "delivered", at: t, receptor: s.order.customerName.split(" ").slice(0, 2).join(" ") };
    else if (i < delivered + incidents) stops[s.order.id] = { status: "incident", at: t, reason: "Destinatario ausente" };
  });
  return stops;
}

// Estados exactos para cada captura: ?escena=<nombre>
export function presetState(escena: string): DemoState {
  const base = { ...initialState(), lots: LOTES_EJEMPLO };
  const pack = BODEGA_ORDERS.find((o) => o.packageCount === 3) ?? BODEGA_ORDERS.find((o) => o.packageCount > 1)!;
  switch (escena) {
    case "inicio":
      return scanUntil(12);
    case "escaner":
      return scanUntil(24);
    case "pack": {
      const s = scanUntil(17, { dejarPackIncompleto: true });
      const r = processScan(BODEGA_ORDERS, s.scanned.filter((x) => x.orderId !== pack.id), `${pack.qrCode}-1`, at(11, 19));
      const r2 = processScan(BODEGA_ORDERS, r.scanned, `${pack.qrCode}-2`, at(11, 19) + 9000);
      return { ...s, scanned: r2.scanned, last: r2.result };
    }
    case "alerta": {
      const s = scanUntil(19);
      const repetido = BODEGA_ORDERS[3];
      const r = processScan(BODEGA_ORDERS, s.scanned, `${repetido.qrCode}-1`, at(11, 21));
      return { ...s, last: r.result };
    }
    case "lote":
      return { ...scanUntil(31, { dejarPackIncompleto: true }), last: null };
    case "listo": {
      const s = scanUntil(31, { dejarPackIncompleto: true });
      return { ...base, lots: [...base.lots, { bultos: s.scanned.length, pedidos: new Set(s.scanned.map((x) => x.orderId)).size, at: at(11, 34) }] };
    }
    case "ruta":
    case "mapa":
    case "parada":
    case "entregar":
    case "incidencia":
      return { ...base, stops: routeProgress(11, 1) };
    case "cierre":
      return { ...base, stops: routeProgress(17, 1), dayClosedAt: at(17, 42) };
    default:
      return base;
  }
}

export { escenaDeUrl };

interface Ctx {
  state: DemoState;
  ready: boolean;
  scan: (raw: string) => ScanResult;
  clearLast: () => void;
  closeLot: () => void;
  setStop: (orderId: string, s: StopState) => void;
  closeDay: () => void;
  reset: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const escena = useRef(escenaDeUrl()).current;
  const [state, setState] = useState<DemoState>(() => (escena ? presetState(escena) : initialState()));
  const [ready, setReady] = useState(!!escena);

  // Persistencia solo fuera del modo captura
  useEffect(() => {
    if (escena) return;
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...initialState(), ...JSON.parse(raw), last: null }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, [escena]);

  useEffect(() => {
    if (!ready || escena) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready, escena]);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Sincronización con el panel (solo web y fuera del modo captura): si el panel reinicia la demo, la app también.
  const hayRegistro = useRef(false);
  useEffect(() => {
    if (escena || Platform.OS !== "web") return;
    const cargar = (actions: SyncAction[]) => {
      if (actions.length === 0 && hayRegistro.current) {
        // El panel reinició la demo
        setState(initialState());
      }
      hayRegistro.current = actions.length > 0;
    };
    cargar(readActions());
    return subscribe(cargar);
  }, [escena]);

  const scan = useCallback((raw: string) => {
    // Todos los pedidos con su estado al día: los ya recepcionados responden "ya recepcionado"
    const { result, scanned } = processScan(pedidosAhora().panel, stateRef.current.scanned, raw, Date.now());
    setState((s) => ({ ...s, scanned, last: result }));
    return result;
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      ready,
      scan,
      clearLast: () => setState((s) => ({ ...s, last: null })),
      closeLot: () => {
        // Recepciona en el panel los pedidos del panel cuyos bultos se escanearon completos
        if (!escena && Platform.OS === "web") {
          const porPedido = new Map<string, number>();
          for (const it of stateRef.current.scanned) porPedido.set(it.orderId, (porPedido.get(it.orderId) ?? 0) + 1);
          const completos = pedidosAhora()
            .bodega.filter((o) => porPedido.get(o.id) === o.packageCount)
            .map((o) => o.id);
          if (completos.length) {
            appendAction({ type: "receive", orderIds: completos, actor: "Bodega · app" });
            hayRegistro.current = true;
            refrescarPedidos();
          }
        }
        setState((s) => ({
          ...s,
          scanned: [],
          last: null,
          lots: [...s.lots, { bultos: s.scanned.length, pedidos: new Set(s.scanned.map((x) => x.orderId)).size, at: Date.now() }],
        }));
      },
      setStop: (orderId, st) => {
        if (!escena && Platform.OS === "web") {
          if (st.status === "delivered") {
            appendAction({ type: "deliver", orderId, receptorName: st.receptor ?? "", receptorRut: st.rut ?? "", note: st.note ?? "", foto: st.foto, firma: st.firma, actor: "Conductor · app" });
            hayRegistro.current = true;
            refrescarPedidos();
          } else if (st.status === "incident") {
            appendAction({ type: "incident", orderId, reason: st.reason ?? "Sin motivo", note: st.note ?? "", actor: "Conductor · app" });
            hayRegistro.current = true;
            refrescarPedidos();
          }
        }
        const liviano: StopState = { ...st, foto: undefined, firma: undefined };
        setState((s) => ({ ...s, stops: { ...s.stops, [orderId]: liviano } }));
      },
      closeDay: () => setState((s) => ({ ...s, dayClosedAt: Date.now() })),
      reset: () => setState(initialState()),
    }),
    [state, ready, scan, escena],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore fuera de StoreProvider");
  return ctx;
}
