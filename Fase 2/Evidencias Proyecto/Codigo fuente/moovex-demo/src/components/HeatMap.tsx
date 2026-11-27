"use client";

import type { GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { ReactNode, useEffect, useMemo, useRef } from "react";
import { MapView } from "@/components/MapView";
import { HUB_LATLNG, pedidoLatLng } from "@/lib/geo";
import { STATUS_META } from "@/lib/statusMeta";
import type { Order, OrderStatus } from "@/lib/types";

export type HeatFilter = OrderStatus | "ALL";

const FUENTE = "pedidos";

/** Puntos del mapa: un punto por pedido, con su peso (bultos) y el color de su estado. */
function aGeoJson(orders: Order[]) {
  return {
    type: "FeatureCollection" as const,
    features: orders.map((o) => {
      const p = pedidoLatLng(o);
      return {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
        properties: {
          w: o.packageCount,
          color: STATUS_META[o.status].dot,
          numero: o.orderNumber,
          estado: STATUS_META[o.status].label,
          comuna: o.addressComuna,
        },
      };
    }),
  };
}

/**
 * Mapa de calor de concentración de pedidos sobre Mapbox. Con zoom bajo se ve el calor; al acercarse
 * pasa a puntos por pedido. `resaltar` marca una comuna (se usa desde el ranking lateral).
 * Si Mapbox no está disponible muestra `fallback`.
 */
export function HeatMap({
  orders,
  filter,
  resaltar,
  fallback,
  className,
  vacio = "Sin pedidos para este estado",
}: {
  orders: Order[];
  filter: HeatFilter;
  resaltar?: string | null;
  fallback: ReactNode;
  className?: string;
  vacio?: string;
}) {
  const visibles = useMemo(() => (filter === "ALL" ? orders : orders.filter((o) => o.status === filter)), [orders, filter]);
  const mapaRef = useRef<MapboxMap | null>(null);
  const datos = useRef(aGeoJson(visibles));
  datos.current = aGeoJson(visibles);
  const resaltarRef = useRef(resaltar ?? null);
  resaltarRef.current = resaltar ?? null;

  // Los cambios de pedidos o de filtro (también los que llegan desde la app móvil) solo actualizan los datos
  useEffect(() => {
    const src = mapaRef.current?.getSource(FUENTE) as GeoJSONSource | undefined;
    src?.setData(datos.current);
  }, [visibles]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (mapa?.getLayer("resaltar")) mapa.setFilter("resaltar", ["==", ["get", "comuna"], resaltar ?? ""]);
  }, [resaltar]);

  return (
    <div className={`relative ${className ?? ""}`}>
      <MapView
        center={[-70.63, -33.45]}
        zoom={9.3}
        className="absolute inset-0"
        fallback={fallback}
        onReady={(map, mapboxgl) => {
          mapaRef.current = map;
          map.addSource(FUENTE, { type: "geojson", data: datos.current });
          map.addLayer({
            id: "calor",
            type: "heatmap",
            source: FUENTE,
            maxzoom: 15,
            paint: {
              "heatmap-weight": ["interpolate", ["linear"], ["get", "w"], 1, 0.7, 4, 1.5],
              "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 9, 1, 13, 2.6],
              "heatmap-color": [
                "interpolate", ["linear"], ["heatmap-density"],
                0, "rgba(163,230,53,0)",
                0.2, "rgba(163,230,53,0.4)",
                0.45, "rgba(224,232,64,0.7)",
                0.7, "rgba(247,170,52,0.88)",
                1, "rgba(237,72,62,0.96)",
              ],
              "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 9, 20, 13, 48],
              "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.95, 14, 0.3],
            },
          });
          map.addLayer({
            id: "puntos",
            type: "circle",
            source: FUENTE,
            minzoom: 11,
            paint: {
              "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 15, 8],
              "circle-color": ["get", "color"],
              "circle-stroke-color": "#0b1220",
              "circle-stroke-width": 1,
              "circle-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 12, 0.95],
            },
          });
          map.addLayer({
            id: "resaltar",
            type: "circle",
            source: FUENTE,
            filter: ["==", ["get", "comuna"], resaltarRef.current ?? ""],
            paint: { "circle-radius": 14, "circle-color": "rgba(255,255,255,0)", "circle-stroke-color": "#a3e635", "circle-stroke-width": 2 },
          });

          // Bodega
          const el = document.createElement("div");
          el.style.cssText =
            "width:16px;height:16px;border-radius:50%;background:#a3e635;border:3px solid #0b1220;box-shadow:0 0 0 6px rgba(163,230,53,.25)";
          el.title = "Bodega Moovex";
          const bodega = new mapboxgl.Marker({ element: el }).setLngLat([HUB_LATLNG.lng, HUB_LATLNG.lat]).addTo(map);

          // Al tocar un punto: número, estado y comuna
          const mostrar = (e: mapboxgl.MapMouseEvent & { features?: mapboxgl.GeoJSONFeature[] }) => {
            const f = e.features?.[0];
            if (!f || f.geometry.type !== "Point") return;
            const p = f.properties as { numero: string; estado: string; comuna: string };
            new mapboxgl.Popup({ closeButton: false, offset: 10 })
              .setLngLat(f.geometry.coordinates as [number, number])
              .setHTML(`<strong style="font-family:monospace">${p.numero}</strong><br/><span style="font-size:12px">${p.estado} · ${p.comuna}</span>`)
              .addTo(map);
          };
          map.on("click", "puntos", mostrar);
          map.on("mouseenter", "puntos", () => (map.getCanvas().style.cursor = "pointer"));
          map.on("mouseleave", "puntos", () => (map.getCanvas().style.cursor = ""));

          return () => {
            bodega.remove();
            mapaRef.current = null;
          };
        }}
      />
      {visibles.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
          <span className="rounded-lg bg-ink-950/85 px-3 py-1.5 text-xs text-ink-200">{vacio}</span>
        </div>
      )}
    </div>
  );
}
