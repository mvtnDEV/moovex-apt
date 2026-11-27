import { useEffect, useMemo, useState } from "react";
import { Image, View } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polyline, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import { COMUNA_XY, HUB, HUB_LATLNG } from "../data/geo";
import type { Stop as RouteStop } from "../data/dataset";
import type { Tramo } from "../lib/trazado";
import { ajustarVista, urlMapaEstatico } from "../lib/mapa";
import type { StopState } from "../state/store";
import { C, F } from "../theme";

// QR determinístico a partir de un texto (decorativo, no decodificable)
function qrCells(seed: string, n = 21): boolean[][] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296;
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) {
        const ring = Math.min(dx, dy, 6 - dx, 6 - dy);
        return ring !== 1;
      }
    }
    return null;
  };
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => finder(x, y) ?? rnd() > 0.52));
}

function QR({ x, y, size, seed, color = "#0e1622" }: { x: number; y: number; size: number; seed: string; color?: string }) {
  const cells = qrCells(seed);
  const c = size / cells.length;
  return (
    <G>
      {cells.flatMap((row, j) => row.map((on, i) => (on ? <Rect key={`${i}-${j}`} x={x + i * c} y={y + j * c} width={c + 0.15} height={c + 0.15} fill={color} /> : null)))}
    </G>
  );
}

// ── Etiqueta de despacho Moovex (la que se escanea) ──
export function LabelArt({ orderNumber, qr, comuna, store, bulto, total, width = 240 }: { orderNumber: string; qr: string; comuna: string; store: string; bulto: number; total: number; width?: number }) {
  const h = width * 0.66;
  return (
    <Svg width={width} height={h} viewBox="0 0 240 158">
      <Rect x={0} y={0} width={240} height={158} rx={4} fill="#eef0ea" />
      <Rect x={0} y={0} width={240} height={26} rx={4} fill="#0e1622" />
      <Rect x={0} y={20} width={240} height={6} fill="#0e1622" />
      <SvgText x={10} y={17} fill="#a3e635" fontSize={10} fontWeight="700" letterSpacing={2}>MOOVEX</SvgText>
      <SvgText x={230} y={17} fill="#eef0ea" fontSize={9} textAnchor="end">ÚLTIMA MILLA · RM</SvgText>
      <QR x={10} y={34} size={84} seed={qr} />
      <SvgText x={104} y={46} fill="#646e7d" fontSize={7} letterSpacing={1}>PEDIDO</SvgText>
      <SvgText x={104} y={64} fill="#0e1622" fontSize={18} fontWeight="700">{orderNumber}</SvgText>
      <SvgText x={104} y={82} fill="#646e7d" fontSize={7} letterSpacing={1}>COMUNA</SvgText>
      <SvgText x={104} y={95} fill="#0e1622" fontSize={11} fontWeight="600">{comuna}</SvgText>
      <SvgText x={104} y={111} fill="#646e7d" fontSize={8}>{store}</SvgText>
      <Rect x={10} y={126} width={220} height={22} rx={3} fill="#0e1622" />
      <SvgText x={18} y={141} fill="#eef0ea" fontSize={10} fontWeight="600">{`BULTO ${bulto} / ${total}`}</SvgText>
      <SvgText x={222} y={141} fill="#a3e635" fontSize={9} textAnchor="end">{`${qr}-${bulto}`}</SvgText>
    </Svg>
  );
}

// ── Fondo del visor simulado: caja de cartón bajo luz de bodega ──
export function ViewfinderBackdrop({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} style={{ position: "absolute" }}>
      <Defs>
        <RadialGradient id="luz" cx="50%" cy="42%" r="75%">
          <Stop offset="0" stopColor="#3b3226" />
          <Stop offset="0.55" stopColor="#1f1a14" />
          <Stop offset="1" stopColor="#07080b" />
        </RadialGradient>
        <LinearGradient id="caja" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5a4632" />
          <Stop offset="1" stopColor="#3a2c1f" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#luz)" />
      <Path d={`M${-width * 0.1} ${height * 0.16} L${width * 1.05} ${height * 0.1} L${width * 1.1} ${height * 0.92} L${-width * 0.05} ${height * 0.98} Z`} fill="url(#caja)" opacity={0.75} />
      <Line x1={-10} y1={height * 0.55} x2={width + 10} y2={height * 0.5} stroke="#2a2016" strokeWidth={14} opacity={0.5} />
      <Rect width={width} height={height} fill="#000" opacity={0.18} />
    </Svg>
  );
}

// Esquinas del marco de escaneo
export function ScanFrame({ size, color = C.accent }: { size: number; color?: string }) {
  const l = size * 0.16;
  const sw = 3;
  const r = 14;
  return (
    <Svg width={size} height={size * 0.72} viewBox={`0 0 ${size} ${size * 0.72}`} style={{ position: "absolute" }}>
      {[
        `M${sw} ${l} V${r} Q${sw} ${sw} ${r} ${sw} H${l}`,
        `M${size - l} ${sw} H${size - r} Q${size - sw} ${sw} ${size - sw} ${r} V${l}`,
        `M${size - sw} ${size * 0.72 - l} V${size * 0.72 - r} Q${size - sw} ${size * 0.72 - sw} ${size - r} ${size * 0.72 - sw} H${size - l}`,
        `M${l} ${size * 0.72 - sw} H${r} Q${sw} ${size * 0.72 - sw} ${sw} ${size * 0.72 - r} V${size * 0.72 - l}`,
      ].map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" />
      ))}
    </Svg>
  );
}

// ── Mapa esquemático de Santiago con la ruta ──
interface RouteMapProps {
  stops: RouteStop[];
  /** Trazado por calles guardado por el panel; sin él se dibuja el mapa esquemático */
  legs?: Tramo[] | null;
  states: Record<string, StopState>;
  width: number;
  height: number;
  focus?: string;
  insetTop?: number;
  insetBottom?: number;
  fit?: RouteStop[];
}

function RouteMapEsquematico({ stops, states, width, height, focus, insetTop = 0, insetBottom = 0, fit }: RouteMapProps) {
  // Encuadre: las paradas (o las de `fit`) + la bodega, con margen, dentro del área visible
  const marco = [...(fit ?? stops), ...(fit ? [] : [HUB])];
  const xs = marco.map((p) => p.x);
  const ys = marco.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 34;
  const areaW = width - pad * 2;
  const areaH = height - insetTop - insetBottom - pad * 2;
  const k = Math.min(areaW / Math.max(maxX - minX, 60), areaH / Math.max(maxY - minY, 60));
  const ox = pad + (areaW - (maxX - minX) * k) / 2 - minX * k;
  const oy = insetTop + pad + (areaH - (maxY - minY) * k) / 2 - minY * k;
  const P = (p: { x: number; y: number }) => ({ x: ox + p.x * k, y: oy + p.y * k });
  const hub = P(HUB);
  const pts = stops.map((st) => ({ ...P(st), st }));
  const hechos = pts.filter((p) => states[p.st.order.id]?.status !== "pending");
  const puestos: { x: number; y: number }[] = [];
  const siguiente = pts.find((p) => states[p.st.order.id]?.status === "pending");

  return (
    <Svg width={width} height={height}>
      <Defs>
        <RadialGradient id="vig" cx="50%" cy="45%" r="70%">
          <Stop offset="0" stopColor="#0f1825" />
          <Stop offset="1" stopColor="#080c14" />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#vig)" />
      {/* Grilla de calles */}
      {Array.from({ length: 22 }, (_, i) => (
        <Line key={`v${i}`} x1={(i * width) / 21} y1={0} x2={(i * width) / 21 + 30} y2={height} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={1} />
      ))}
      {Array.from({ length: 26 }, (_, i) => (
        <Line key={`h${i}`} x1={0} y1={(i * height) / 25} x2={width} y2={(i * height) / 25 - 18} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={1} />
      ))}
      {/* Autopistas */}
      <Path d={`M${P({ x: 170, y: 120 }).x} ${P({ x: 170, y: 120 }).y} Q ${P({ x: 470, y: 330 }).x} ${P({ x: 470, y: 330 }).y} ${P({ x: 820, y: 230 }).x} ${P({ x: 820, y: 230 }).y}`} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={5} fill="none" />
      <Path d={`M${P({ x: 470, y: 0 }).x} ${P({ x: 470, y: 0 }).y} L${P({ x: 480, y: 620 }).x} ${P({ x: 480, y: 620 }).y}`} stroke="#ffffff" strokeOpacity={0.07} strokeWidth={4} fill="none" />
      <Path d={`M${P({ x: 190, y: 300 }).x} ${P({ x: 190, y: 300 }).y} C ${P({ x: 400, y: 200 }).x} ${P({ x: 400, y: 200 }).y} ${P({ x: 600, y: 520 }).x} ${P({ x: 600, y: 520 }).y} ${P({ x: 830, y: 470 }).x} ${P({ x: 830, y: 470 }).y}`} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={4} fill="none" />
      {/* Río Mapocho */}
      <Path d={`M${P({ x: 180, y: 230 }).x} ${P({ x: 180, y: 230 }).y} C ${P({ x: 380, y: 250 }).x} ${P({ x: 380, y: 250 }).y} ${P({ x: 520, y: 220 }).x} ${P({ x: 520, y: 220 }).y} ${P({ x: 800, y: 160 }).x} ${P({ x: 800, y: 160 }).y}`} stroke="#4c7bb5" strokeOpacity={0.28} strokeWidth={3} fill="none" />
      {/* Comunas */}
      {Object.entries(COMUNA_XY).map(([name, p]) => {
        const q = P(p);
        // Sin nombres encima de otros nombres
        if (puestos.some((o) => Math.abs(o.x - q.x) < 70 && Math.abs(o.y - q.y) < 14)) return null;
        if (q.x < -40 || q.x > width + 40 || q.y < 0 || q.y > height) return null;
        if (pts.some((s2) => Math.hypot(s2.x - q.x, s2.y - q.y) < 30) || Math.hypot(hub.x - q.x, hub.y - q.y) < 30) return null;
        puestos.push(q);
        return (
          <SvgText key={name} x={q.x} y={q.y + 3} fill="#ffffff" fillOpacity={0.2} fontSize={9} textAnchor="middle" fontFamily={F.medium}>
            {name.toUpperCase()}
          </SvgText>
        );
      })}
      {/* Recorrido: hecho en lima, pendiente punteado */}
      <Polyline points={[hub, ...hechos].map((p) => `${p.x},${p.y}`).join(" ")} stroke={C.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      <Polyline
        points={[hechos[hechos.length - 1] ?? hub, ...pts.filter((p) => states[p.st.order.id]?.status === "pending")].map((p) => `${p.x},${p.y}`).join(" ")}
        stroke="#ffffff"
        strokeOpacity={0.35}
        strokeWidth={1.5}
        strokeDasharray="4 5"
        fill="none"
      />
      {/* Bodega */}
      <Rect x={hub.x - 9} y={hub.y - 9} width={18} height={18} rx={4} fill={C.bg} stroke={C.text} strokeWidth={1.5} />
      <Rect x={hub.x - 3.5} y={hub.y - 3.5} width={7} height={7} rx={1.5} fill={C.text} />
      {/* Paradas */}
      {pts.map((p) => {
        const st = states[p.st.order.id]?.status ?? "pending";
        const isNext = siguiente?.st.order.id === p.st.order.id;
        const isFocus = focus === p.st.order.id;
        const fill = st === "delivered" ? C.accent : st === "incident" ? C.incident : isNext || isFocus ? C.text : C.raised;
        const fg = st === "pending" && !(isNext || isFocus) ? C.text2 : C.bg;
        const r = isNext || isFocus ? 12 : 9;
        return (
          <G key={p.st.order.id}>
            {isNext || isFocus ? <Circle cx={p.x} cy={p.y} r={r + 7} fill={C.text} opacity={0.12} /> : null}
            <Circle cx={p.x} cy={p.y} r={r} fill={fill} stroke={st === "pending" && !(isNext || isFocus) ? C.line2 : "none"} strokeWidth={1} />
            <SvgText x={p.x} y={p.y + 3.4} fill={fg} fontSize={isNext || isFocus ? 10.5 : 9} fontWeight="700" textAnchor="middle">
              {p.st.n}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

// ── Mapa real (Mapbox) con la ruta por calles; si no hay token, internet o ruta guardada, el esquemático ──
const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

export function RouteMap(props: RouteMapProps) {
  const { stops, legs, width, height, insetTop = 0, insetBottom = 0, fit } = props;
  const [estado, setEstado] = useState<"cargando" | "ok" | "fallo">("cargando");

  // La imagen de Mapbox admite hasta 1280×1280; en pantallas más grandes se usa el esquemático
  const habilitado = !!MAPBOX_TOKEN && legs?.length === stops.length + 1 && width <= 1280 && height <= 1280;
  const vista = useMemo(
    () => (habilitado ? ajustarVista(fit ?? [HUB_LATLNG, ...stops], width, height, { insetTop, insetBottom }) : null),
    [habilitado, fit, stops, width, height, insetTop, insetBottom],
  );
  const url = vista && MAPBOX_TOKEN ? urlMapaEstatico(vista, MAPBOX_TOKEN) : null;

  useEffect(() => {
    if (!url) return;
    let vivo = true;
    setEstado("cargando");
    Image.prefetch(url)
      .then((ok) => vivo && setEstado(ok === false ? "fallo" : "ok"))
      .catch(() => vivo && setEstado("fallo"));
    return () => {
      vivo = false;
    };
  }, [url]);

  if (!vista || !url || estado !== "ok" || !legs) return <RouteMapEsquematico {...props} />;
  return <RouteMapReal {...props} legs={legs} vista={vista} url={url} />;
}

function RouteMapReal({ stops, legs, states, width, height, focus, insetBottom = 0, fit, vista, url }: RouteMapProps & { legs: Tramo[]; vista: ReturnType<typeof ajustarVista>; url: string }) {
  const pt = (lat: number, lng: number) => vista.project({ lat, lng });
  const hub = pt(HUB_LATLNG.lat, HUB_LATLNG.lng);
  const enFoco = new Set((fit ?? stops).map((s) => s.order.id));
  const estadoDe = (s: RouteStop) => states[s.order.id]?.status ?? "pending";
  const siguiente = stops.find((s) => estadoDe(s) === "pending");
  const trazo = (geo: [number, number][]) => geo.map(([lng, lat]) => { const p = pt(lat, lng); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");

  return (
    <View style={{ width, height, overflow: "hidden", backgroundColor: "#080c14" }}>
      <Image source={{ uri: url }} style={{ position: "absolute", left: 0, top: 0, width, height }} />
      <Svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* Tramos por calles: hechos en lima, pendientes punteados, regreso a la bodega tenue */}
        {stops.map((s, i) => {
          if (!enFoco.has(s.order.id)) return null;
          const hecho = estadoDe(s) !== "pending";
          return (
            <Polyline
              key={`leg${s.order.id}`}
              points={trazo(legs[i].geo)}
              stroke={hecho ? C.accent : "#ffffff"}
              strokeOpacity={hecho ? 1 : 0.6}
              strokeWidth={hecho ? 3.5 : 2.5}
              strokeDasharray={hecho ? undefined : "5 5"}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
        {!fit && legs[stops.length] && (
          <Polyline points={trazo(legs[stops.length].geo)} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} strokeDasharray="2 6" fill="none" strokeLinecap="round" />
        )}
        {/* Bodega */}
        <Rect x={hub.x - 9} y={hub.y - 9} width={18} height={18} rx={4} fill={C.bg} stroke={C.text} strokeWidth={1.5} />
        <Rect x={hub.x - 3.5} y={hub.y - 3.5} width={7} height={7} rx={1.5} fill={C.text} />
        {/* Paradas */}
        {stops.map((s) => {
          if (!enFoco.has(s.order.id)) return null;
          const p = pt(s.lat, s.lng);
          const st = estadoDe(s);
          const isNext = siguiente?.order.id === s.order.id;
          const isFocus = focus === s.order.id;
          const fill = st === "delivered" ? C.accent : st === "incident" ? C.incident : isNext || isFocus ? C.text : C.raised;
          const fg = st === "pending" && !(isNext || isFocus) ? C.text2 : C.bg;
          const r = isNext || isFocus ? 12 : 9;
          return (
            <G key={s.order.id}>
              {isNext || isFocus ? <Circle cx={p.x} cy={p.y} r={r + 7} fill={C.text} opacity={0.15} /> : null}
              <Circle cx={p.x} cy={p.y} r={r} fill={fill} stroke={st === "pending" && !(isNext || isFocus) ? C.line2 : C.bg} strokeWidth={st === "pending" && !(isNext || isFocus) ? 1 : 2} />
              <SvgText x={p.x} y={p.y + 3.4} fill={fg} fontSize={isNext || isFocus ? 10.5 : 9} fontWeight="700" textAnchor="middle">
                {s.n}
              </SvgText>
            </G>
          );
        })}
        {/* En el mapa grande la hoja inferior tapa la atribución de la imagen: se repite aquí */}
        {insetBottom > 0 && (
          <SvgText x={width - 8} y={height - insetBottom - 6} fill="#ffffff" fillOpacity={0.55} fontSize={8} textAnchor="end">
            © Mapbox © OpenStreetMap
          </SvgText>
        )}
      </Svg>
    </View>
  );
}

// ── Foto de evidencia: caja frente a una puerta ──
export function EvidencePhoto({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="pared" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#c9c1b3" />
          <Stop offset="1" stopColor="#a39a8a" />
        </LinearGradient>
        <LinearGradient id="piso" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7b6f60" />
          <Stop offset="1" stopColor="#4f463c" />
        </LinearGradient>
        <LinearGradient id="carton" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#c89a62" />
          <Stop offset="1" stopColor="#9a7144" />
        </LinearGradient>
      </Defs>
      <Rect width={300} height={140} fill="url(#pared)" />
      <Rect x={150} y={18} width={92} height={124} fill="#5b3f2c" />
      <Rect x={156} y={24} width={80} height={118} fill="#6e4c35" />
      <Circle cx={226} cy={86} r={3.5} fill="#d9c8a0" />
      <Rect x={40} y={36} width={34} height={22} rx={2} fill="#e6dfd2" />
      <SvgText x={57} y={52} fontSize={12} fill="#5b5146" textAnchor="middle" fontWeight="700">1204</SvgText>
      <Rect y={138} width={300} height={62} fill="url(#piso)" />
      <Rect x={140} y={140} width={112} height={8} fill="#3f362d" opacity={0.6} />
      <Path d="M86 132 L150 122 L186 136 L122 148 Z" fill="#d9b07a" />
      <Path d="M86 132 L122 148 L122 186 L86 170 Z" fill="url(#carton)" />
      <Path d="M122 148 L186 136 L186 172 L122 186 Z" fill="#a57a4a" />
      <Path d="M104 127 L168 129" stroke="#e8cf9e" strokeWidth={6} />
      <Rect x={136} y={152} width={34} height={22} rx={1} fill="#eef0ea" transform="skewY(-10)" />
      <Rect x={0} y={0} width={300} height={200} fill="#000" opacity={0.08} />
    </Svg>
  );
}
