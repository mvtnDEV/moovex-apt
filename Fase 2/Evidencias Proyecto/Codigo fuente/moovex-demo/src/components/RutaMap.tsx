"use client";

import type { GeoJSONSource, Map as MapboxMap, Marker } from "mapbox-gl";
import { useEffect, useRef } from "react";
import { MapView } from "@/components/MapView";
import { HUB_LATLNG } from "@/lib/geo";
import type { EstadoParada, ParadaRuta } from "@/lib/rutas";
import type { Tramo } from "@/lib/trazado";

const FUENTE = "tramos";
const COLOR: Record<EstadoParada, { fondo: string; texto: string }> = {
  delivered: { fondo: "#a3e635", texto: "#0b1204" },
  incident: { fondo: "#e0594c", texto: "#ffffff" },
  pending: { fondo: "#18222f", texto: "#e6edf5" },
};

/** Tramos por calles: los de paradas ya hechas van en lima, los pendientes punteados y el regreso tenue. */
function tramos(stops: ParadaRuta[], legs: Tramo[]) {
  const features = legs.map((leg, i) => {
    const estado = i >= stops.length ? "regreso" : stops[i].estado !== "pending" ? "hecho" : "pendiente";
    return { type: "Feature" as const, properties: { estado }, geometry: { type: "LineString" as const, coordinates: leg.geo } };
  });
  return { type: "FeatureCollection" as const, features };
}

function pintarMarcador(el: HTMLElement, s: ParadaRuta, siguiente: boolean) {
  const c = COLOR[s.estado];
  el.style.cssText = [
    "width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center",
    "font:700 11px ui-sans-serif,system-ui;cursor:default",
    `background:${c.fondo};color:${c.texto}`,
    `border:2px solid ${siguiente ? "#ffffff" : "#0b1220"}`,
    siguiente ? "box-shadow:0 0 0 6px rgba(255,255,255,.25)" : "box-shadow:0 1px 4px rgba(0,0,0,.5)",
  ].join(";");
}

/**
 * Mapa de la ruta del conductor (trazado por calles de Mapbox, o líneas rectas si no hay conexión).
 * Se remonta cuando cambia el plan (key en quien lo usa). Los colores cambian cuando se registran las entregas.
 * Sin Mapbox muestra `fallback`.
 */
export function RutaMap({ stops, legs, fallback, className }: { stops: ParadaRuta[]; legs: Tramo[]; fallback: React.ReactNode; className?: string }) {
  const mapaRef = useRef<MapboxMap | null>(null);
  const marcadores = useRef<{ marker: Marker; el: HTMLElement }[]>([]);
  const paradas = useRef(stops);
  paradas.current = stops;
  const tramosRef = useRef(legs);
  tramosRef.current = legs;

  useEffect(() => {
    const src = mapaRef.current?.getSource(FUENTE) as GeoJSONSource | undefined;
    src?.setData(tramos(stops, legs));
    const siguiente = stops.find((s) => s.estado === "pending")?.n;
    marcadores.current.forEach(({ el }, i) => stops[i] && pintarMarcador(el, stops[i], stops[i].n === siguiente));
  }, [stops, legs]);

  return (
    <MapView
      center={[HUB_LATLNG.lng, HUB_LATLNG.lat]}
      zoom={9.5}
      className={className}
      fallback={fallback}
      onReady={(map, mapboxgl) => {
        mapaRef.current = map;
        map.addSource(FUENTE, { type: "geojson", data: tramos(paradas.current, tramosRef.current) });
        const base = { type: "line" as const, source: FUENTE, layout: { "line-cap": "round" as const, "line-join": "round" as const } };
        map.addLayer({ ...base, id: "regreso", filter: ["==", ["get", "estado"], "regreso"], paint: { "line-color": "#8a99ad", "line-width": 2, "line-opacity": 0.5, "line-dasharray": [1, 3] } });
        map.addLayer({ ...base, id: "pendiente", filter: ["==", ["get", "estado"], "pendiente"], paint: { "line-color": "#ffffff", "line-width": 3, "line-opacity": 0.7, "line-dasharray": [2, 2] } });
        map.addLayer({ ...base, id: "hecho", filter: ["==", ["get", "estado"], "hecho"], paint: { "line-color": "#a3e635", "line-width": 4.5 } });

        const bodega = document.createElement("div");
        bodega.style.cssText = "width:16px;height:16px;border-radius:4px;background:#0b1220;border:2px solid #fff";
        bodega.title = "Bodega Moovex";
        const mBodega = new mapboxgl.Marker({ element: bodega }).setLngLat([HUB_LATLNG.lng, HUB_LATLNG.lat]).addTo(map);

        const siguiente = paradas.current.find((s) => s.estado === "pending")?.n;
        marcadores.current = paradas.current.map((s) => {
          const el = document.createElement("div");
          el.textContent = String(s.n);
          el.title = `${s.order.orderNumber} · ${s.order.addressComuna}`;
          pintarMarcador(el, s, s.n === siguiente);
          return { el, marker: new mapboxgl.Marker({ element: el }).setLngLat(s.at).addTo(map) };
        });

        const lng = tramosRef.current.flatMap((l) => l.geo.map((p) => p[0]));
        const lat = tramosRef.current.flatMap((l) => l.geo.map((p) => p[1]));
        map.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: 50, animate: false });

        return () => {
          mBodega.remove();
          marcadores.current.forEach(({ marker }) => marker.remove());
          marcadores.current = [];
          mapaRef.current = null;
        };
      }}
    />
  );
}
