"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import type { Map as MapboxMap } from "mapbox-gl";
import { ReactNode, useEffect, useRef, useState } from "react";

type MapboxGl = typeof import("mapbox-gl");

/** Token público de Mapbox (se define en .env.local como NEXT_PUBLIC_MAPBOX_TOKEN). */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

const ESTILO = "mapbox://styles/mapbox/dark-v11";
const ESPERA_MAX_MS = 8000;

/**
 * Mapa de Mapbox con carga diferida. Si no hay token, no hay internet, falla el WebGL
 * o el estilo no carga a tiempo, muestra `fallback` en su lugar: la pantalla nunca queda en blanco.
 *
 * `onReady` se llama una vez con el mapa ya cargado; puede devolver una función de limpieza.
 * El centro y el zoom iniciales no se reaplican: para cambiarlos hay que remontar el componente (key).
 * `className` debe dar posición (relative/absolute) y tamaño al recuadro donde se dibuja el mapa.
 */
export function MapView({
  center,
  zoom,
  className,
  fallback,
  onReady,
  interactive = true,
}: {
  center: [number, number];
  zoom: number;
  className?: string;
  fallback: ReactNode;
  onReady: (map: MapboxMap, mapboxgl: MapboxGl) => void | (() => void);
  interactive?: boolean;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [fallo, setFallo] = useState(!MAPBOX_TOKEN);
  // El último onReady sin volver a crear el mapa en cada render
  const listo = useRef(onReady);
  listo.current = onReady;

  useEffect(() => {
    if (!MAPBOX_TOKEN || !contenedor.current) return;
    let mapa: MapboxMap | undefined;
    let limpiar: void | (() => void);
    let cancelado = false;
    let cargado = false;
    const plazo = setTimeout(() => {
      if (!cargado) setFallo(true);
    }, ESPERA_MAX_MS);

    import("mapbox-gl")
      .then((mod) => {
        if (cancelado || !contenedor.current) return;
        const mapboxgl = ((mod as unknown as { default?: MapboxGl }).default ?? mod) as MapboxGl;
        // El módulo trae el token como propiedad escribible, pero sus tipos no la declaran
        (mapboxgl as unknown as { accessToken: string }).accessToken = MAPBOX_TOKEN;
        try {
          mapa = new mapboxgl.Map({
            container: contenedor.current,
            style: ESTILO,
            center,
            zoom,
            interactive,
            attributionControl: true,
          });
        } catch {
          setFallo(true);
          return;
        }
        // Un error antes de cargar el estilo (sin internet, token inválido) activa el respaldo;
        // un error de una tesela suelta ya con el mapa cargado se ignora.
        mapa.on("error", () => {
          if (!cargado) setFallo(true);
        });
        mapa.on("load", () => {
          cargado = true;
          clearTimeout(plazo);
          limpiar = listo.current(mapa as MapboxMap, mapboxgl);
        });
      })
      .catch(() => setFallo(true));

    return () => {
      cancelado = true;
      clearTimeout(plazo);
      if (typeof limpiar === "function") limpiar();
      mapa?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (fallo) return <>{fallback}</>;
  // Mapbox le agrega position: relative a su contenedor, que anularía un "absolute inset-0" por clase;
  // por eso el mapa vive en un hijo con el estilo en línea y `className` (posicionado y con tamaño) va afuera.
  return (
    <div className={className}>
      <div ref={contenedor} style={{ position: "absolute", inset: 0 }} />
    </div>
  );
}
