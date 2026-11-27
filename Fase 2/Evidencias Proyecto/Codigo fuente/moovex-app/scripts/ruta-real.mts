// Pide a Mapbox los tiempos y distancias reales de manejo entre la bodega y las paradas,
// calcula el mejor orden con esos tiempos y guarda el trazado por calles en
// src/data/fixtures-ruta.json. Se corre UNA vez (o cuando cambien los pedidos de la demo):
//   npx tsx scripts/ruta-real.mts
// Después la app usa el archivo sin internet.
import { readFileSync, writeFileSync } from "node:fs";
import { PARADAS } from "../src/data/fixtures";
import { HUB, HUB_LATLNG } from "../src/data/geo";
import { optimizeOrder, orderStops } from "../src/lib/route";

function leerToken(): string {
  if (process.env.EXPO_PUBLIC_MAPBOX_TOKEN) return process.env.EXPO_PUBLIC_MAPBOX_TOKEN;
  const env = readFileSync(".env.local", "utf8");
  const m = env.match(/^EXPO_PUBLIC_MAPBOX_TOKEN=(.+)$/m);
  if (!m) throw new Error("Falta EXPO_PUBLIC_MAPBOX_TOKEN en .env.local");
  return m[1].trim();
}
const TOKEN = leerToken();

const puntos = [HUB_LATLNG, ...PARADAS];
const coords = (pts: { lat: number; lng: number }[]) => pts.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");

async function pedir(url: string) {
  const res = await fetch(url);
  const json: any = await res.json();
  if (!res.ok || (json.code && json.code !== "Ok")) throw new Error(`Mapbox ${res.status}: ${json.message ?? json.code}`);
  return json;
}

// 1) Matriz de tiempos y distancias reales de manejo (todas contra todas)
const matriz = await pedir(
  `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${coords(puntos)}?annotations=duration,distance&access_token=${TOKEN}`,
);
const dur: number[][] = matriz.durations;
const dis: number[][] = matriz.distances;
const t = (i: number, j: number) => dur[i][j] ?? 1e9;
const km = (i: number, j: number) => (dis[i][j] ?? 0) / 1000;

const tour = (orden: number[]) => [0, ...orden, 0];
const suma = (orden: number[], f: (i: number, j: number) => number) =>
  tour(orden).reduce((s, x, k, a) => (k ? s + f(a[k - 1], x) : 0), 0);

// 2) Orden: el simple (vecino más cercano en el mapa) vs el mejor según tiempos reales
const simple = orderStops(HUB, PARADAS).map((s) => PARADAS.indexOf(s) + 1);
const mejor = optimizeOrder(PARADAS.length, t);

// 3) Trazado por calles (bodega → paradas → bodega). Se piden los DOS órdenes a Directions
// para compararlos con la misma medida.
const trazar = async (orden: number[]) =>
  (
    await pedir(
      `https://api.mapbox.com/directions/v5/mapbox/driving/${coords([HUB_LATLNG, ...orden.map((i) => PARADAS[i - 1]), HUB_LATLNG])}?geometries=geojson&overview=full&steps=true&access_token=${TOKEN}`,
    )
  ).routes[0];
const ordenados = mejor.map((i) => PARADAS[i - 1]);
const ruta = await trazar(mejor);
const rutaSimple = await trazar(simple);

const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
const salida = {
  generado: new Date().toISOString().slice(0, 10),
  fuente: "Mapbox Matrix + Directions (driving)",
  orden: ordenados.map((s) => s.order.id),
  simple: { km: +(rutaSimple.distance / 1000).toFixed(1), min: Math.round(rutaSimple.duration / 60) },
  optimizada: { km: +(ruta.distance / 1000).toFixed(1), min: Math.round(ruta.duration / 60) },
  legs: ruta.legs.map((leg: any) => ({
    km: +(leg.distance / 1000).toFixed(2),
    min: +(leg.duration / 60).toFixed(1),
    geo: leg.steps.flatMap((st: any) => st.geometry.coordinates).map(([x, y]: number[]) => [r5(x), r5(y)]),
  })),
};
writeFileSync("src/data/fixtures-ruta.json", JSON.stringify(salida));
console.log(`Orden simple:     ${salida.simple.km} km · ${salida.simple.min} min`);
console.log(`(matriz: simple ${suma(simple, t) / 60 | 0} min, optimizado ${suma(mejor, t) / 60 | 0} min)`);
console.log(`Orden optimizado: ${salida.optimizada.km} km · ${salida.optimizada.min} min`);
console.log(`Paradas: ${salida.orden.length} · tramos: ${salida.legs.length} · puntos de trazado: ${salida.legs.reduce((n: number, l: any) => n + l.geo.length, 0)}`);
