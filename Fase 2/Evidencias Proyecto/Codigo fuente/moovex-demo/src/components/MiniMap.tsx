"use client";

import { MapView } from "@/components/MapView";
import { HUB_LATLNG, pedidoLatLng } from "@/lib/geo";
import { STATUS_META } from "@/lib/statusMeta";
import type { Order } from "@/lib/types";

/**
 * Mapa pequeño con el punto de entrega de un pedido y la bodega unidos por una línea punteada.
 * Si Mapbox no está disponible no muestra nada (no deja un recuadro vacío).
 */
export function MiniMap({ order, className }: { order: Order; className?: string }) {
  const destino = pedidoLatLng(order);
  return (
    <MapView
      center={[destino.lng, destino.lat]}
      zoom={10}
      interactive={false}
      className={className ?? "relative h-48 overflow-hidden rounded-xl bg-ink-950"}
      fallback={null}
      onReady={(map, mapboxgl) => {
        map.addSource("trayecto", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: [[HUB_LATLNG.lng, HUB_LATLNG.lat], [destino.lng, destino.lat]] },
          },
        });
        map.addLayer({
          id: "trayecto",
          type: "line",
          source: "trayecto",
          paint: { "line-color": "#ffffff", "line-width": 2, "line-opacity": 0.6, "line-dasharray": [2, 2] },
        });

        const punto = (color: string, tam: number, titulo: string) => {
          const el = document.createElement("div");
          el.style.cssText = `width:${tam}px;height:${tam}px;border-radius:50%;background:${color};border:2px solid #0b1220;box-shadow:0 0 0 4px ${color}33`;
          el.title = titulo;
          return el;
        };
        const mBodega = new mapboxgl.Marker({ element: punto("#a3e635", 12, "Bodega Moovex") })
          .setLngLat([HUB_LATLNG.lng, HUB_LATLNG.lat])
          .addTo(map);
        const mDestino = new mapboxgl.Marker({ element: punto(STATUS_META[order.status].dot, 16, `${order.addressStreet}, ${order.addressComuna}`) })
          .setLngLat([destino.lng, destino.lat])
          .addTo(map);

        map.fitBounds(
          [
            [Math.min(HUB_LATLNG.lng, destino.lng), Math.min(HUB_LATLNG.lat, destino.lat)],
            [Math.max(HUB_LATLNG.lng, destino.lng), Math.max(HUB_LATLNG.lat, destino.lat)],
          ],
          { padding: 40, animate: false, maxZoom: 13 }
        );
        return () => {
          mBodega.remove();
          mDestino.remove();
        };
      }}
    />
  );
}
