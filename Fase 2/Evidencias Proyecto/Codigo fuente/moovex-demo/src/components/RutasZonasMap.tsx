"use client";

import { MapView } from "@/components/MapView";
import { HUB_LATLNG } from "@/lib/geo";
import type { Trazado } from "@/lib/trazado";

/** Un color por zona, legibles sobre el mapa oscuro y distintos entre sí. */
export const COLOR_ZONA: Record<string, string> = {
  Norte: "#38bdf8",
  Oriente: "#a3e635",
  Centro: "#f59e0b",
  Sur: "#f472b6",
  Poniente: "#a78bfa",
};

export interface RutaZonaMapa {
  zone: string;
  trazado: Trazado;
}

function datos(rutas: RutaZonaMapa[]) {
  const lineas = rutas.flatMap((r) =>
    r.trazado.legs.map((leg) => ({
      type: "Feature" as const,
      properties: { color: COLOR_ZONA[r.zone] ?? "#ffffff" },
      geometry: { type: "LineString" as const, coordinates: leg.geo },
    }))
  );
  // Cada parada es el último punto del tramo que llega a ella (el último tramo vuelve a la bodega y no cuenta).
  const paradas = rutas.flatMap((r) =>
    r.trazado.legs.slice(0, -1).map((leg) => ({
      type: "Feature" as const,
      properties: { color: COLOR_ZONA[r.zone] ?? "#ffffff" },
      geometry: { type: "Point" as const, coordinates: leg.geo[leg.geo.length - 1] },
    }))
  );
  return {
    lineas: { type: "FeatureCollection" as const, features: lineas },
    paradas: { type: "FeatureCollection" as const, features: paradas },
  };
}

/** Las rutas de todas las zonas en un solo mapa, cada una con su color. Se remonta (key) cuando cambia algún plan. */
export function RutasZonasMap({ rutas, fallback, className }: { rutas: RutaZonaMapa[]; fallback: React.ReactNode; className?: string }) {
  return (
    <MapView
      center={[HUB_LATLNG.lng, HUB_LATLNG.lat]}
      zoom={9.5}
      className={className}
      fallback={fallback}
      onReady={(map, mapboxgl) => {
        const { lineas, paradas } = datos(rutas);
        map.addSource("zonas-lineas", { type: "geojson", data: lineas });
        map.addSource("zonas-paradas", { type: "geojson", data: paradas });
        map.addLayer({
          id: "zonas-lineas",
          type: "line",
          source: "zonas-lineas",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": ["get", "color"], "line-width": 3.5, "line-opacity": 0.9 },
        });
        map.addLayer({
          id: "zonas-paradas",
          type: "circle",
          source: "zonas-paradas",
          paint: { "circle-radius": 4.5, "circle-color": ["get", "color"], "circle-stroke-color": "#0b1220", "circle-stroke-width": 1.5 },
        });

        const bodega = document.createElement("div");
        bodega.style.cssText = "width:16px;height:16px;border-radius:4px;background:#0b1220;border:2px solid #fff";
        bodega.title = "Bodega Moovex";
        const mBodega = new mapboxgl.Marker({ element: bodega }).setLngLat([HUB_LATLNG.lng, HUB_LATLNG.lat]).addTo(map);

        const lng = rutas.flatMap((r) => r.trazado.legs.flatMap((l) => l.geo.map((p) => p[0])));
        const lat = rutas.flatMap((r) => r.trazado.legs.flatMap((l) => l.geo.map((p) => p[1])));
        if (lng.length > 0) map.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: 40, animate: false });

        return () => mBodega.remove();
      }}
    />
  );
}
