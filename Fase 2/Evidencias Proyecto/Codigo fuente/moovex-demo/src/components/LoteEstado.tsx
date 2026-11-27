import type { Lote } from "@/lib/lotes";

/** Insignia del estado de un lote: Completo / Faltan N / Por recibir. */
export function LoteEstado({ lote, esperado = false }: { lote: Lote; esperado?: boolean }) {
  const cfg = esperado
    ? { text: "Por recibir", cls: "bg-ink-50 text-ink-600", dot: "#9aa6b2" }
    : lote.estado === "COMPLETO"
      ? { text: "Completo", cls: "bg-[#eaf4ee] text-[#2f6d46]", dot: "#3e8e5a" }
      : { text: `Faltan ${lote.faltan}`, cls: "bg-[#fbf2de] text-[#8a5f12]", dot: "#c9922a" };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${cfg.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
      {cfg.text}
    </span>
  );
}
