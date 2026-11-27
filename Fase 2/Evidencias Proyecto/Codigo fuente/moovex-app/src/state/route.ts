import type { Stop } from "../data/dataset";
import { HUB_LATLNG } from "../data/geo";
import { kmCalle, tourKm, vecinoMasCercano } from "../lib/route";
import { escenaDeUrl } from "./escena";
import { usePedidos } from "./pedidos";
import { useStore, type StopState } from "./store";

/** Manejo urbano en Santiago: ~28 km/h de promedio (igual que el panel). */
const KM_POR_HORA = 28;
/** Minutos que toma cada entrega, además del manejo. */
const MIN_POR_ENTREGA = 6;
/** Manejo estimado por tramo cuando no hay trazado de Mapbox guardado. */
const MIN_TRAMO_ESTIMADO = 16;

export function useRouteStats() {
  const { state } = useStore();
  const { ruta, legs } = usePedidos();
  // El estado lo dice el registro compartido (panel y otras pestañas incluidos); el avance local solo aporta
  // los datos extra (receptor, motivo, hora). En las escenas de captura manda el estado local de ejemplo.
  const escena = escenaDeUrl();
  const st = (s: Stop): StopState => {
    const local = state.stops[s.order.id];
    if (escena && local) return local;
    const status: StopState["status"] = s.order.status === "DELIVERED" ? "delivered" : s.order.status === "INCIDENT" ? "incident" : "pending";
    return local && local.status === status ? local : { status };
  };
  const entregados = ruta.filter((s) => st(s).status === "delivered");
  const incidencias = ruta.filter((s) => st(s).status === "incident");
  const pendientes = ruta.filter((s) => st(s).status === "pending");
  const hechos = ruta.filter((s) => st(s).status !== "pending");

  // Km por calle recorridos hasta la última parada hecha; al terminar suma la vuelta a la bodega
  let km = 0;
  let prev: { lat: number; lng: number } = HUB_LATLNG;
  for (const s of hechos) {
    // Con el trazado real del panel se suma el tramo exacto; si no, una estimación por calle
    km += legs ? legs[s.n - 1].km : kmCalle(prev, s);
    prev = s;
  }
  if (ruta.length > 0 && pendientes.length === 0) km += legs ? legs[ruta.length].km : kmCalle(prev, HUB_LATLNG);
  const kmTotal = legs ? legs.reduce((n, l) => n + l.km, 0) : tourKm(HUB_LATLNG, ruta);
  // Ahorro frente al orden "vecino más cercano" (estimado por calle, nunca negativo)
  const ahorroKm = Math.max(0, tourKm(HUB_LATLNG, vecinoMasCercano(HUB_LATLNG, ruta)) - tourKm(HUB_LATLNG, ruta));

  // Tiempo que falta: manejo de cada tramo pendiente (real si hay) + ~6 min de entrega por parada
  const faltaMs = pendientes.reduce((t, s) => t + ((legs ? legs[s.n - 1].min : MIN_TRAMO_ESTIMADO) + MIN_POR_ENTREGA) * 60_000, 0);

  const bultos = (xs: Stop[]) => xs.reduce((n, s) => n + s.order.packageCount, 0);
  // Término estimado: última parada hecha + lo que falta
  const ultima = Math.max(0, ...hechos.map((s) => st(s).at ?? 0)) || Date.now();
  return {
    eta: ultima + faltaMs,
    st,
    ruta,
    legs,
    total: ruta.length,
    entregados,
    incidencias,
    pendientes,
    siguiente: pendientes[0] ?? null,
    parada: (id: string) => ruta.find((s) => s.order.id === id),
    km: Math.round(km),
    kmTotal: Math.round(kmTotal),
    /** Km que se ahorran con la ruta optimizada frente al orden simple */
    ahorroKm: Math.round(ahorroKm),
    ahorroMin: Math.round((ahorroKm / KM_POR_HORA) * 60),
    bultosPendientes: bultos(pendientes),
    bultosEntregados: bultos(entregados),
  };
}

export { hhmm } from "../lib/time";
