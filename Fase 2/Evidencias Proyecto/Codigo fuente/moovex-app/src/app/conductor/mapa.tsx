import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RouteMap } from "../../components/art";
import { Icon } from "../../components/icons";
import { Button, FakeStatusBar, T } from "../../components/ui";
import { useRouteStats } from "../../state/route";
import { useStore } from "../../state/store";
import { C, PAD, R } from "../../theme";

export default function Mapa() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const r = useRouteStats();
  const sig = r.siguiente;
  const top = Platform.OS === "web" ? 54 : insets.top + 6;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <RouteMap stops={r.ruta} legs={r.legs} states={state.stops} width={width} height={height} insetTop={180} insetBottom={235} />

      <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
        <FakeStatusBar />
      </View>
      <View style={[st.top, { paddingTop: top }]}>
        <Pressable onPress={() => router.back()} style={st.round} hitSlop={10}>
          <Icon name="chevronLeft" size={22} />
        </Pressable>
        <View style={st.chip}>
          <View style={{ width: 7, height: 7, borderRadius: 7, backgroundColor: C.accent }} />
          <T v="mono" style={{ fontSize: 12, color: C.text }}>
            {r.entregados.length + r.incidencias.length}/{r.total} · {r.km} KM
          </T>
        </View>
        <Pressable onPress={() => router.back()} style={st.round} hitSlop={10}>
          <Icon name="list" size={20} />
        </Pressable>
      </View>

      <View style={st.legend}>
        {[
          [C.accent, "Entregado"],
          [C.incident, "No entregado"],
          [C.text, "Siguiente"],
        ].map(([c, l]) => (
          <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: c }} />
            <T v="small" style={{ fontSize: 11.5 }}>{l}</T>
          </View>
        ))}
      </View>

      {sig ? (
        <View style={[st.sheet, { paddingBottom: Platform.OS === "web" ? 26 : Math.max(insets.bottom, 16) }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <View style={st.num}>
              <T v="mono" style={{ color: C.bg, fontSize: 15 }}>{sig.n}</T>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="label" style={{ color: C.accent }}>Siguiente parada · 6 min</T>
              <T v="h2" numberOfLines={1}>{sig.order.addressStreet}</T>
              <T v="small">{sig.order.addressComuna} · {sig.order.customerName.split(" ").slice(0, 2).join(" ")} · {sig.order.packageCount} bto</T>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            <Button kind="secondary" label="Detalle" onPress={() => router.push(`/conductor/parada/${sig.order.id}`)} style={{ flex: 1 }} />
            <Button label="Navegar" icon="navigate" onPress={() => router.push(`/conductor/parada/${sig.order.id}`)} style={{ flex: 1.5 }} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  top: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  round: { width: 44, height: 44, borderRadius: 44, backgroundColor: "rgba(14,22,34,0.88)", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, alignItems: "center", justifyContent: "center" },
  chip: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, height: 36, borderRadius: R.pill, backgroundColor: "rgba(14,22,34,0.88)", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  legend: { position: "absolute", left: 16, top: 116, gap: 7, padding: 12, borderRadius: R.md, backgroundColor: "rgba(14,22,34,0.82)", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: PAD, paddingTop: 20, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  num: { width: 44, height: 44, borderRadius: 44, backgroundColor: C.text, alignItems: "center", justifyContent: "center" },
});
