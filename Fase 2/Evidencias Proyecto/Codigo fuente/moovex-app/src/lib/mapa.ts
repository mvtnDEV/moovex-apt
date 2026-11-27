// Proyección Web Mercator para dibujar la ruta real encima de una imagen de Mapbox
// (Static Images API usa teselas de 512 px). Funciones puras, sin red.

export interface LatLng {
  lat: number;
  lng: number;
}

const TILE = 512;
const MAX_ZOOM = 15;

/** Posición del punto en el "mundo" a ese zoom, en píxeles (x hacia el este, y hacia el sur). */
export function mundoPx(p: LatLng, zoom: number) {
  const s = TILE * 2 ** zoom;
  const sin = Math.sin((p.lat * Math.PI) / 180);
  return {
    x: ((p.lng + 180) / 360) * s,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s,
  };
}

function desdeMundoPx(x: number, y: number, zoom: number): LatLng {
  const s = TILE * 2 ** zoom;
  const lng = (x / s) * 360 - 180;
  const n = Math.PI - 2 * Math.PI * (y / s);
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng };
}

export interface Vista {
  center: LatLng;
  zoom: number;
  width: number;
  height: number;
  /** Pixel (en la pantalla de width×height) donde cae un punto */
  project: (p: LatLng) => { x: number; y: number };
}

/**
 * Elige centro y zoom para que todos los puntos queden dentro del área visible
 * (la pantalla menos los márgenes superior e inferior, que tapan botones y hojas).
 */
export function ajustarVista(
  puntos: LatLng[],
  width: number,
  height: number,
  { insetTop = 0, insetBottom = 0, pad = 34 }: { insetTop?: number; insetBottom?: number; pad?: number } = {},
): Vista {
  const w0 = puntos.map((p) => mundoPx(p, 0));
  const xs = w0.map((p) => p.x);
  const ys = w0.map((p) => p.y);
  const ancho0 = Math.max(Math.max(...xs) - Math.min(...xs), 1e-6);
  const alto0 = Math.max(Math.max(...ys) - Math.min(...ys), 1e-6);
  const areaW = Math.max(width - pad * 2, 40);
  const areaH = Math.max(height - insetTop - insetBottom - pad * 2, 40);
  // zoom fraccionario que hace caber el recuadro de puntos en el área
  const zoom = Math.min(MAX_ZOOM, Math.log2(Math.min(areaW / ancho0, areaH / alto0)));
  const k = 2 ** zoom;
  const cx = ((Math.min(...xs) + Math.max(...xs)) / 2) * k;
  const cy = ((Math.min(...ys) + Math.max(...ys)) / 2) * k;
  // El centro de la imagen es el centro de la pantalla; el de los puntos va al centro del área visible
  const yArea = insetTop + pad + areaH / 2;
  const imgCx = cx;
  const imgCy = cy + (height / 2 - yArea);
  const center = desdeMundoPx(imgCx, imgCy, zoom);
  return {
    center,
    zoom,
    width,
    height,
    project: (p) => {
      const m = mundoPx(p, zoom);
      return { x: m.x - imgCx + width / 2, y: m.y - imgCy + height / 2 };
    },
  };
}

/** URL de la imagen de fondo (estilo oscuro) para esa vista. Máximo 1280×1280 px lógicos. */
export function urlMapaEstatico(v: Vista, token: string): string {
  const { lng, lat } = v.center;
  return (
    `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/${lng.toFixed(5)},${lat.toFixed(5)},${v.zoom.toFixed(3)},0/` +
    `${Math.round(v.width)}x${Math.round(v.height)}@2x?access_token=${token}`
  );
}
