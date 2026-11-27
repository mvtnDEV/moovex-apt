import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon, LogoMark, type IconName } from "../components/icons";
import { Screen, T } from "../components/ui";
import { BODEGA_USER, DRIVER } from "../data/dataset";
import { C, R } from "../theme";

function RoleCard({ icon, title, sub, who, onPress }: { icon: IconName; title: string; sub: string; who: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.role, pressed && { backgroundColor: C.surface2, borderColor: C.accentLine }]}>
      <View style={st.roleIcon}>
        <Icon name={icon} size={24} color={C.accent} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T v="h2" style={{ fontSize: 19 }}>{title}</T>
        <T v="small">{sub}</T>
        <T v="mono" style={{ fontSize: 11.5, color: C.faint, marginTop: 6 }}>{who}</T>
      </View>
      <Icon name="chevronRight" size={20} color={C.muted} />
    </Pressable>
  );
}

export default function Login() {
  return (
    <Screen
      footer={
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T v="mono" style={{ fontSize: 11, color: C.faint }}>MOOVEX OPERACIONES · v2.0</T>
          <T v="mono" style={{ fontSize: 11, color: C.faint }}>DATOS DEMO</T>
        </View>
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 }}>
        <LogoMark size={30} />
        <T v="h2" style={{ letterSpacing: 2.4, fontSize: 15 }}>MOOVEX</T>
      </View>

      <View style={{ marginTop: 64 }}>
        <T v="label" style={{ color: C.accent }}>Operación en terreno</T>
        <T v="display" style={{ fontSize: 40, lineHeight: 44, marginTop: 14 }}>
          Cada bulto,{"\n"}escaneado{"\n"}a la primera.
        </T>
        <T v="body" style={{ marginTop: 16, maxWidth: 300 }}>
          Recepción en lote para bodega y ruta con evidencia para conductores. En una sola app.
        </T>
      </View>

      <View style={st.stats}>
        {[
          ["+1.500", "entregas/día"],
          ["36", "comunas RM"],
          ["98%", "a tiempo"],
        ].map(([v, l]) => (
          <View key={l} style={{ gap: 4 }}>
            <T v="monoBig" style={{ fontSize: 22, lineHeight: 26, color: C.accent }}>{v}</T>
            <T v="small" style={{ fontSize: 12 }}>{l}</T>
          </View>
        ))}
      </View>

      <T v="label" style={{ marginTop: 34, marginBottom: 12 }}>Entrar como</T>
      <View style={{ gap: 10 }}>
        <RoleCard icon="warehouse" title="Bodega" sub="Recepción y escaneo en lote" who={BODEGA_USER.name.toUpperCase()} onPress={() => router.push("/bodega")} />
        <RoleCard icon="truck" title="Conductor" sub="Ruta del día, entregas y evidencia" who={`${DRIVER.name.toUpperCase()} · ${DRIVER.vehicle.split(" · ")[1]}`} onPress={() => router.push("/conductor")} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: "row", gap: 30, marginTop: 30, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line2 },
  role: { flexDirection: "row", alignItems: "center", gap: 16, padding: 18, borderRadius: R.lg, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  roleIcon: { width: 52, height: 52, borderRadius: R.md, backgroundColor: C.accentSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: C.accentLine, alignItems: "center", justifyContent: "center" },
});
