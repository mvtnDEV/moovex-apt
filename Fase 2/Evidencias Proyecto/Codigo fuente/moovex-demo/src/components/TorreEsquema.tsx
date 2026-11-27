"use client";

import { COMUNA_XY, HUB, comunaPos } from "@/lib/geo";

export type PorComuna = Record<string, { transit: number; delivered: number; incident: number }>;

/** Mapa esquemático de Santiago: respaldo cuando no hay Mapbox (sin internet, sin token o sin WebGL). */
export function TorreEsquema({ byComuna }: { byComuna: PorComuna }) {
  return (
    <div className="grain relative h-full overflow-hidden bg-ink-950 on-ink">
      <div className="map-grid absolute inset-0" />
      <svg viewBox="0 0 1000 620" className="relative block h-full w-full" role="img" aria-label="Mapa esquemático de rutas activas en Santiago">
        <defs>
          <radialGradient id="hubGlow">
            <stop offset="0%" stopColor="#a3e635" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#a3e635" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Río Mapocho */}
        <path d="M0 232 C 120 250, 210 214, 320 262 S 520 300, 640 250 S 860 200, 1000 230" fill="none" stroke="#14233a" strokeWidth="14" strokeLinecap="round" />
        {/* Ejes principales */}
        <path d="M60 470 C 250 400, 380 330, 470 292 S 700 210, 940 120" fill="none" stroke="#182233" strokeWidth="3" />
        <path d="M470 20 L 470 292 L 500 600" fill="none" stroke="#182233" strokeWidth="3" />

        <circle cx={HUB.x} cy={HUB.y} r="70" fill="url(#hubGlow)" />

        {/* Rutas activas */}
        {Object.entries(byComuna)
          .filter(([, v]) => v.transit > 0)
          .map(([name, v], idx) => {
            const p = comunaPos(name);
            if (p.x === HUB.x && p.y === HUB.y) return null;
            const cx = (HUB.x + p.x) / 2 + (p.y - HUB.y) * 0.12;
            const cy = (HUB.y + p.y) / 2 - (p.x - HUB.x) * 0.12;
            const d = `M${HUB.x} ${HUB.y} Q ${cx} ${cy} ${p.x} ${p.y}`;
            return (
              <g key={name}>
                <path d={d} fill="none" stroke="#a3e635" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="4 6" />
                {Array.from({ length: Math.min(2, v.transit) }).map((_, k) => (
                  <circle key={k} r="3.5" fill="#a3e635">
                    <animateMotion dur={`${7 + (idx % 5)}s`} begin={`${-k * 3.4}s`} repeatCount="indefinite" path={d} />
                  </circle>
                ))}
              </g>
            );
          })}

        {/* Comunas */}
        {Object.keys(COMUNA_XY).map((name) => {
          const p = COMUNA_XY[name];
          if (p.x === HUB.x && p.y === HUB.y) return null;
          const v = byComuna[name];
          const active = !!v && (v.transit > 0 || v.delivered > 0 || v.incident > 0);
          const r = active ? 5 + Math.min(9, (v.transit + v.delivered) * 1.1) : 3.5;
          const ring = v?.incident ? "#c0503f" : v?.transit ? "#a3e635" : v?.delivered ? "#3e8e5a" : "#3b4658";
          return (
            <g key={name}>
              {active && <circle cx={p.x} cy={p.y} r={r + 6} fill={ring} opacity="0.10" />}
              <circle cx={p.x} cy={p.y} r={r} fill={active ? "#0e1622" : "#1a2433"} stroke={ring} strokeWidth={active ? 1.8 : 1} />
              {active && v.transit > 0 && (
                <text x={p.x} y={p.y + 3.6} textAnchor="middle" fontSize="10" fontWeight="600" fill="#a3e635" className="tnum">
                  {v.transit}
                </text>
              )}
              <text x={p.x} y={p.y - r - 6} textAnchor="middle" fontSize="11" fill={active ? "#b6bdc7" : "#4a5361"}>
                {name}
              </text>
            </g>
          );
        })}

        {/* Bodega */}
        <circle cx={HUB.x} cy={HUB.y} r="9" fill="#a3e635" />
        <circle cx={HUB.x} cy={HUB.y} r="16" fill="none" stroke="#a3e635" strokeOpacity="0.5">
          <animate attributeName="r" values="12;30" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="stroke-opacity" values="0.6;0" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <text x={HUB.x} y={HUB.y + 32} textAnchor="middle" fontSize="11" fontWeight="600" fill="#a3e635">
          Bodega Moovex
        </text>
      </svg>
    </div>
  );
}
