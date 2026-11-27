import { StyleSheet } from "react-native";
import { C, R } from "../theme";

export const estiloFoto = StyleSheet.create({
  marco: { height: 200, borderRadius: R.lg, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, alignItems: "center", justifyContent: "center" },
  vacio: { borderStyle: "dashed", borderWidth: 1, borderColor: C.accentLine, backgroundColor: C.surface },
  llena: { width: "100%", height: "100%" },
  centro: { alignItems: "center", gap: 10 },
  pie: { position: "absolute", left: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.sm, backgroundColor: "rgba(8,12,20,0.72)" },
  repetir: { position: "absolute", right: 10, top: 10, width: 36, height: 36, borderRadius: 36, backgroundColor: "rgba(8,12,20,0.72)", alignItems: "center", justifyContent: "center" },
});
