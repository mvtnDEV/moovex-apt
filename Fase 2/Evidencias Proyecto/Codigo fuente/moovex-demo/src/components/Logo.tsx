/**
 * Marca Moovex: la "M" dibujada como una línea de ruta con dos paradas.
 */
export function LogoMark({ size = 28, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const plate = tone === "dark" ? "#0e1622" : "#ffffff";
  const stroke = tone === "dark" ? "#a3e635" : "#0e1622";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill={plate} />
      <path
        d="M7 21.5 12 11l4 6.4 4-6.4 5 10.5"
        fill="none"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="21.5" r="2" fill={stroke} />
      <circle cx="25" cy="21.5" r="2" fill={stroke} />
    </svg>
  );
}

export function Wordmark({ tone = "light" }: { tone?: "dark" | "light" }) {
  return (
    <span
      className="text-[15px] font-semibold uppercase"
      style={{ letterSpacing: "0.14em", color: tone === "light" ? "#ffffff" : "#0e1622" }}
    >
      Moovex
    </span>
  );
}

export function Logo({ tone = "light", size = 28 }: { tone?: "dark" | "light"; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} tone={tone === "light" ? "dark" : "light"} />
      <Wordmark tone={tone} />
    </span>
  );
}
