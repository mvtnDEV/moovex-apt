// Sistema "Instrumento": negro azulado, líneas finas, un solo acento lima que
// aparece solo para confirmar o para la acción principal.
export const C = {
  bg: "#080c14",
  bg2: "#0b111b",
  surface: "#0e1622",
  surface2: "#141e2c",
  raised: "#18222f",
  line: "rgba(255,255,255,0.07)",
  line2: "rgba(255,255,255,0.12)",
  text: "#f1f3f5",
  text2: "#b6bdc7",
  muted: "#8a93a1",
  faint: "#646e7d",
  accent: "#a3e635",
  accentInk: "#1b2a05",
  accentSoft: "rgba(163,230,53,0.10)",
  accentLine: "rgba(163,230,53,0.35)",
  // Estados (misma familia que moovex-demo, un poco más claros para fondo oscuro)
  pending: "#d9a441",
  received: "#6b9ad6",
  transit: "#3fa898",
  delivered: "#5cb47a",
  incident: "#e0685a",
  incidentSoft: "rgba(224,104,90,0.10)",
  warn: "#d9a441",
  warnSoft: "rgba(217,164,65,0.10)",
} as const;

export const F = {
  regular: "InstrumentSans_400Regular",
  medium: "InstrumentSans_500Medium",
  semibold: "InstrumentSans_600SemiBold",
  bold: "InstrumentSans_700Bold",
  mono: "IBMPlexMono_400Regular",
  monoMedium: "IBMPlexMono_500Medium",
  monoSemibold: "IBMPlexMono_600SemiBold",
} as const;

export const R = { sm: 6, md: 10, lg: 14, xl: 20, pill: 999 } as const;

export const PAD = 20;
