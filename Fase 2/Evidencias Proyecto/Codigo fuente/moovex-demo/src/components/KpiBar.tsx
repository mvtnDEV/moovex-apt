import { ReactNode } from "react";
import { Ring } from "@/components/charts";

export interface KpiItem {
  label: string;
  value: ReactNode;
  /** Texto pequeño bajo el valor (ej. "de 168 km") */
  sub?: string;
  /** Porcentaje 0-100: dibuja un anillo a la derecha */
  ring?: number;
  /** Color del puntito junto a la etiqueta y del anillo */
  tone?: string;
}

/**
 * Barra oscura de indicadores que abre cada pantalla. En pantallas angostas se
 * reparte en varias filas en vez de desplazarse.
 */
export function KpiBar({ items }: { items: KpiItem[] }) {
  return (
    <div className="grain relative overflow-hidden rounded-xl bg-ink-950 on-ink" role="group" aria-label="Indicadores">
      <div className="relative grid grid-cols-2 gap-px bg-white/[0.08] sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr">
        {items.map((k) => (
          <div key={k.label} className="flex items-center justify-between gap-3 bg-ink-950 px-5 py-4">
            <div className="min-w-0">
              <p className="flex items-center gap-2 whitespace-nowrap text-xs text-ink-400">
                {k.tone && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: k.tone }} />}
                {k.label}
              </p>
              <p className="tnum mt-1.5 text-[26px] font-semibold leading-none tracking-tightest text-white">{k.value}</p>
              {k.sub && <p className="mt-1.5 truncate text-xs text-ink-500">{k.sub}</p>}
            </div>
            {k.ring !== undefined && <Ring value={k.ring} size={46} stroke={4} color={k.tone ?? "#a3e635"} onDark />}
          </div>
        ))}
      </div>
    </div>
  );
}
