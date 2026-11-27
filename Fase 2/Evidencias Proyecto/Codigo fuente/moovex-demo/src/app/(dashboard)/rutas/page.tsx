"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { KpiBar } from "@/components/KpiBar";
import { RutaMap } from "@/components/RutaMap";
import { COLOR_ZONA, RutasZonasMap } from "@/components/RutasZonasMap";
import { EmptyState, PageHeader, Panel, PanelTitle } from "@/components/ui";
import { TABLE_CARD, TH, THR } from "@/components/tableStyles";
import { rutaDelDia, type EstadoParada } from "@/lib/rutas";
import { pedidoLatLng } from "@/lib/geo";
import { construirPlan, planificarDia, type PlanZona } from "@/lib/planificador";
import { trazadoEstimado, trazadoZona, type Trazado } from "@/lib/trazado";
import { DRIVERS, routesByZone, type Zone } from "@/lib/zonas";

const ESTADO: Record<EstadoParada, { texto: string; dot: string }> = {
  delivered: { texto: "Entregada", dot: "#3e8e5a" },
  incident: { texto: "No entregada", dot: "#c0503f" },
  pending: { texto: "Pendiente", dot: "#9aa6b2" },
};

export default function RutasPage() {
  const { currentUser } = useAuth();
  const router = useRouter();
  const { orders, planes } = useData();

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") router.replace("/recepciones");
  }, [currentUser, router]);

  const zonas = useMemo(() => routesByZone(orders), [orders]);
  const [zona, setZona] = useState<Zone | null>(null);
  // Plan publicado al despachar; si aún no hay, el que saldría de los pedidos en camino
  const planDe = (z: Zone) => (planes[z]?.length ? planes[z] : construirPlan(orders, z, []));
  const zonaActiva: Zone = zona ?? (Object.keys(DRIVERS) as Zone[]).find((z) => planDe(z).length > 0) ?? "Oriente";
  const planIds = planDe(zonaActiva);
  const paradasGeo = useMemo(
    () => planIds.flatMap((id) => orders.find((o) => o.id === id) ?? []).map((o) => ({ id: o.id, ...pedidoLatLng(o) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders, planIds.join()]
  );
  const claveTrazado = paradasGeo.map((p) => p.id).join();
  const [mapbox, setMapbox] = useState<{ clave: string; trazado: Trazado } | null>(null);
  useEffect(() => {
    let vigente = true;
    if (paradasGeo.length === 0) return;
    trazadoZona(zonaActiva, paradasGeo).then((t) => vigente && setMapbox({ clave: zonaActiva + claveTrazado, trazado: t }));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zonaActiva, claveTrazado]);
  const trazado = mapbox?.clave === zonaActiva + claveTrazado ? mapbox.trazado : trazadoEstimado(paradasGeo);
  // Las rutas de todas las zonas, trazadas por calles con Mapbox (una consulta por zona, o varias encadenadas si es larga)
  const zonasLista = Object.keys(DRIVERS) as Zone[];
  const geoZona = (z: Zone) => planDe(z).flatMap((id) => orders.find((o) => o.id === id) ?? []).map((o) => ({ id: o.id, ...pedidoLatLng(o) }));
  const claveTodas = zonasLista.map((z) => `${z}:${planDe(z).join(",")}`).join("|");
  const [todas, setTodas] = useState<{ clave: string; porZona: Partial<Record<Zone, Trazado>> } | null>(null);
  useEffect(() => {
    let vigente = true;
    const conParadas = zonasLista.filter((z) => planDe(z).length > 0);
    if (conParadas.length === 0) return;
    Promise.all(conParadas.map(async (z) => [z, await trazadoZona(z, geoZona(z))] as const)).then((pares) => {
      if (vigente) setTodas({ clave: claveTodas, porZona: Object.fromEntries(pares) });
    });
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveTodas]);
  const rutasTodas = todas?.clave === claveTodas ? zonasLista.flatMap((z) => (todas.porZona[z] ? [{ zone: z, trazado: todas.porZona[z] as Trazado }] : [])) : [];
  const resumenTodas = rutasTodas.map((r) => ({
    zone: r.zone,
    conductor: DRIVERS[r.zone].name,
    paradas: r.trazado.legs.length - 1,
    km: r.trazado.legs.reduce((n, l) => n + l.km, 0),
    min: Math.round(r.trazado.legs.reduce((n, l) => n + l.min, 0)),
    fuente: r.trazado.fuente,
  }));
  const ruta = useMemo(() => rutaDelDia(orders, zonaActiva, planIds, trazado), [orders, zonaActiva, planIds.join(), trazado]); // eslint-disable-line react-hooks/exhaustive-deps
  const siguiente = ruta?.stops.find((s) => s.estado === "pending");
  const [plan, setPlan] = useState<PlanZona[] | null>(null);
  const [zonaSel, setZonaSel] = useState<string | null>(null);
  const totalPlan = plan && {
    paradas: plan.reduce((n, p) => n + p.stops.length, 0),
    km: plan.reduce((n, p) => n + p.kmOptimo, 0),
    ahorroKm: plan.reduce((n, p) => n + p.ahorroKm, 0),
    ahorroMin: plan.reduce((n, p) => n + p.ahorroMin, 0),
  };
  const detalle = plan?.find((p) => p.zone === zonaSel) ?? plan?.find((p) => p.stops.length) ?? null;

  const lista = ruta && (
    <ol className="max-h-[560px] divide-y divide-ink-100 overflow-y-auto">
      {ruta.stops.map((s) => (
        <li key={s.order.id}>
          <Link href={`/pedidos/${s.order.id}`} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5 transition-colors hover:bg-ink-50/70">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                s.estado === "delivered" ? "bg-accent text-ink-950" : s.estado === "incident" ? "bg-[#e0594c] text-white" : "bg-ink-900 text-white"
              } ${siguiente?.n === s.n ? "ring-2 ring-ink-900 ring-offset-2" : ""}`}
            >
              {s.n}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium text-ink-900">{s.order.addressStreet}</span>
              <span className="block truncate text-xs text-ink-500">
                {s.order.addressComuna} · <span className="font-mono">{s.order.orderNumber}</span>
              </span>
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-500">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ESTADO[s.estado].dot }} />
              {siguiente?.n === s.n ? "Siguiente" : ESTADO[s.estado].texto}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rutas"
        meta="El orden de visita se calcula al despachar. Avanza a medida que se registran las entregas."
      />

      <div className="flex flex-wrap gap-2">
        {zonas.map((z) => {
          const n = planDe(z.zone).length;
          const activa = z.zone === zonaActiva;
          return (
            <button
              key={z.zone}
              type="button"
              onClick={() => setZona(z.zone)}
              aria-pressed={activa}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${activa ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-surface text-ink-700 hover:border-ink-300"}`}
            >
              {z.zone} <span className={activa ? "text-white/70" : "text-ink-400"}>· {n}</span>
            </button>
          );
        })}
      </div>

      {ruta ? (
        <>
          <p className="text-[13px] text-ink-500">
            Conductor: <span className="font-medium text-ink-800">{ruta.name}</span> · Patente {ruta.plate} ·{" "}
            {ruta.fuente === "mapbox" ? "trazado real por calles (Mapbox)" : "km estimados, trazado en línea recta (sin conexión a Mapbox)"}
          </p>
          <KpiBar
            items={[
              {
                label: "Paradas hechas",
                value: `${ruta.hechas} / ${ruta.stops.length}`,
                ring: Math.round((ruta.hechas / ruta.stops.length) * 100),
                tone: "#a3e635",
              },
              { label: "Km recorridos", value: Math.round(ruta.kmHechos), sub: `de ${ruta.kmTotal.toFixed(1)} km ${ruta.fuente === "mapbox" ? "por calles" : "estimados"}` },
              { label: "Tiempo de ruta", value: `${Math.floor(ruta.minTotal / 60)} h ${ruta.minTotal % 60} min`, sub: "manejo, sin contar entregas" },
              { label: "Ahorro vs. orden simple", value: `−${Math.round(ruta.ahorroKm)} km`, sub: `y −${ruta.ahorroMin} min de manejo`, tone: "#3e8e5a" },
              { label: "No entregadas", value: ruta.incidencias, tone: ruta.incidencias ? "#d9534f" : "#3e8e5a" },
            ]}
          />

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
            <Panel className="flex flex-col overflow-hidden">
              <RutaMap
                key={zonaActiva + claveTrazado + ruta.fuente}
                stops={ruta.stops}
                legs={ruta.legs}
                className="relative min-h-[460px] flex-1 bg-ink-950"
                fallback={
                  <div className="p-5">
                    <p className="mb-3 text-xs text-ink-500">El mapa no está disponible sin conexión; esta es la ruta en orden.</p>
                    {lista}
                  </div>
                }
              />
            </Panel>
            <Panel>
              <PanelTitle aside={`${ruta.stops.length} paradas`}>Paradas en orden</PanelTitle>
              {lista}
            </Panel>
          </div>
        </>
      ) : (
        <EmptyState title={`Sin ruta para la zona ${zonaActiva}`} hint="La ruta aparece cuando hay pedidos en camino de esa zona. Recepciónalos y ponlos en camino desde Pedidos." />
      )}

      {rutasTodas.length > 0 && (
        <Panel className="overflow-hidden">
          <PanelTitle aside={`${rutasTodas.length} ${rutasTodas.length === 1 ? "zona" : "zonas"} · ${resumenTodas.reduce((n, r) => n + r.paradas, 0)} paradas`}>Las rutas del día por zona</PanelTitle>
          <div className="grid xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <RutasZonasMap
              key={claveTodas + rutasTodas.map((r) => r.trazado.fuente).join()}
              rutas={rutasTodas}
              className="relative min-h-[420px] bg-ink-950"
              fallback={<p className="p-5 text-xs text-ink-500">El mapa no está disponible sin conexión; el resumen de cada ruta está en la tabla.</p>}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-[13px]">
                <thead>
                  <tr>
                    <th className={TH}>Zona</th>
                    <th className={THR}>Paradas</th>
                    <th className={THR}>Km por calles</th>
                    <th className={THR}>Manejo</th>
                  </tr>
                </thead>
                <tbody>
                  {resumenTodas.map((r) => (
                    <tr key={r.zone} className="border-t border-ink-100">
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLOR_ZONA[r.zone] }} />
                          <span className="font-medium text-ink-900">{r.zone}</span>
                        </span>
                        <span className="block pl-[18px] text-xs text-ink-500">
                          {r.conductor}
                          {r.fuente === "estimado" ? " · km estimados" : ""}
                        </span>
                      </td>
                      <td className="tnum px-3 py-2.5 text-right">{r.paradas}</td>
                      <td className="tnum px-3 py-2.5 text-right">{r.km.toFixed(1)}</td>
                      <td className="tnum px-3 py-2.5 text-right">{Math.floor(r.min / 60)} h {r.min % 60} min</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-200 bg-ink-50/70 font-medium text-ink-900">
                    <td className="px-3 py-2.5">Total</td>
                    <td className="tnum px-3 py-2.5 text-right">{resumenTodas.reduce((n, r) => n + r.paradas, 0)}</td>
                    <td className="tnum px-3 py-2.5 text-right">{resumenTodas.reduce((n, r) => n + r.km, 0).toFixed(1)}</td>
                    <td className="px-3 py-2.5" />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelTitle aside="Orden de visita de las 5 rutas">Planificación del día</PanelTitle>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPlan(planificarDia(orders))}
              className="rounded-lg bg-ink-900 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-ink-800"
            >
              {plan ? "Volver a optimizar" : "Optimizar rutas del día"}
            </button>
            <p className="text-xs text-ink-500">
              Ordena las paradas de cada conductor para recorrer menos km. Se calcula en el momento, sin internet. Los km de esta tabla son estimados por calle; el trazado real por calles de las 5 rutas está en el mapa de arriba.
            </p>
          </div>
          {plan && totalPlan && (
            <>
              <p className="text-[13px] text-ink-700">
                {totalPlan.paradas} paradas · {Math.round(totalPlan.km)} km en total ·{" "}
                <span className="font-medium text-[#3e8e5a]">
                  ahorro de {Math.round(totalPlan.ahorroKm)} km y {totalPlan.ahorroMin} min frente al orden simple
                </span>
              </p>
              <div className={`${TABLE_CARD} rounded-lg`}>
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead>
                    <tr>
                      <th className={TH}>Ruta</th>
                      <th className={TH}>Conductor</th>
                      <th className={THR}>Paradas</th>
                      <th className={THR}>Km orden simple</th>
                      <th className={THR}>Km optimizado</th>
                      <th className={THR}>Ahorro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.map((p) => (
                      <tr
                        key={p.zone}
                        onClick={() => p.stops.length && setZonaSel(p.zone)}
                        className={`border-t border-ink-100 ${p.stops.length ? "cursor-pointer hover:bg-ink-50/70" : "text-ink-400"} ${detalle?.zone === p.zone ? "bg-ink-50" : ""}`}
                      >
                        <td className="px-3 py-2.5 font-medium text-ink-900">Ruta {p.zone}</td>
                        <td className="px-3 py-2.5 text-ink-700">{p.name}</td>
                        <td className="tnum px-3 py-2.5 text-right">{p.stops.length}</td>
                        <td className="tnum px-3 py-2.5 text-right">{p.kmSimple.toFixed(1)}</td>
                        <td className="tnum px-3 py-2.5 text-right">{p.kmOptimo.toFixed(1)}</td>
                        <td className="tnum px-3 py-2.5 text-right text-[#3e8e5a]">{p.ahorroKm > 0.05 ? `−${p.ahorroKm.toFixed(1)} km (${p.ahorroPct}%)` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {detalle && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-500">
                    Ruta {detalle.zone} · {detalle.name} · {detalle.minOptimo} min de manejo
                  </p>
                  <ol className="grid gap-x-6 sm:grid-cols-2">
                    {detalle.stops.map((s) => (
                      <li key={s.order.id}>
                        <Link href={`/pedidos/${s.order.id}`} className="flex items-center gap-3 border-t border-ink-100 py-2 hover:bg-ink-50/70">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[11px] font-bold text-white">{s.n}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-ink-900">{s.order.addressStreet}</span>
                            <span className="block truncate text-xs text-ink-500">{s.order.addressComuna}</span>
                          </span>
                          <span className="tnum text-xs text-ink-500">{s.tramoKm.toFixed(1)} km</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          )}
        </div>
      </Panel>

      <Panel>
        <PanelTitle aside="Entregas de hoy por zona">Resumen por zona</PanelTitle>
        <div className={`${TABLE_CARD} rounded-none border-0 border-t`}>
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr>
                <th className={TH}>Ruta</th>
                <th className={TH}>Conductor</th>
                <th className={`${TH} hidden md:table-cell`}>Patente</th>
                <th className={THR}>Por entregar</th>
                <th className={THR}>Entregadas</th>
                <th className={THR}>Incidencias</th>
                <th className={`${TH} w-40`}>Avance</th>
              </tr>
            </thead>
            <tbody>
              {zonas.map((z) => (
                <tr key={z.zone} className="border-t border-ink-100 hover:bg-ink-50/70">
                  <td className="px-3 py-2.5 font-medium text-ink-900">Ruta {z.zone}</td>
                  <td className="px-3 py-2.5 text-ink-700">{z.name}</td>
                  <td className="hidden px-3 py-2.5 font-mono text-xs text-ink-500 md:table-cell">{z.plate}</td>
                  <td className="tnum px-3 py-2.5 text-right">{z.transit}</td>
                  <td className="tnum px-3 py-2.5 text-right">{z.done}</td>
                  <td className={`tnum px-3 py-2.5 text-right ${z.fail ? "font-medium text-[#8d3729]" : "text-ink-400"}`}>{z.fail}</td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                        <span className="block h-full rounded-full bg-state-delivered" style={{ width: `${z.pct}%` }} />
                      </span>
                      <span className="tnum w-9 text-right text-xs font-medium text-ink-900">{z.pct}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
