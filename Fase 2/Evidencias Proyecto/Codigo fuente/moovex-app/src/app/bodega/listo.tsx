import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Button, Card, Hairline, Screen, T } from "../../components/ui";
import { hhmm } from "../../lib/time";
import { useStore } from "../../state/store";
import { C } from "../../theme";

export default function Listo() {
  const { state } = useStore();
  const lote = state.lots[state.lots.length - 1];
  const totalDia = state.lots.reduce((n, l) => n + l.bultos, 0);
  if (!lote) return null;

  const filas: [string, string][] = [
    ["Hora de cierre", hhmm(lote.at)],
    ["Pedidos", String(lote.pedidos)],
    ["Estado", "Recepcionado · en ruta"],
    ["Recepcionado por", "Camila Rivas"],
    ["Bultos hoy", `${totalDia} en ${state.lots.length} lotes`],
  ];

  return (
    <Screen
      footer={
        <>
          <Button label="Escanear otro lote" icon="scan" onPress={() => router.replace("/bodega/escanear")} />
          <Button kind="secondary" label="Volver al inicio" onPress={() => router.replace("/bodega")} />
        </>
      }
    >
      <View style={{ alignItems: "center", marginTop: 70 }}>
        <Svg width={112} height={112} viewBox="0 0 112 112">
          <Circle cx={56} cy={56} r={55} fill={C.accent} opacity={0.06} />
          <Circle cx={56} cy={56} r={42} fill={C.accent} opacity={0.1} />
          <Circle cx={56} cy={56} r={30} fill={C.accent} />
          <Path d="m43 57 9 9 18-19" stroke={C.accentInk} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <T v="label" style={{ marginTop: 26, color: C.accent }}>Lote {state.lots.length} cerrado</T>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 10 }}>
          <T v="counter" style={{ fontSize: 80, lineHeight: 86 }}>{lote.bultos}</T>
          <T v="title" style={{ color: C.text2 }}>bultos</T>
        </View>
        <T v="body" style={{ textAlign: "center", marginTop: 6, maxWidth: 290 }}>
          Recepcionados y enviados a ruta. Las tiendas ya ven el cambio de estado.
        </T>
      </View>

      <Card style={{ marginTop: 34, paddingVertical: 4 }}>
        {filas.map(([k, v], i) => (
          <View key={k}>
            <View style={st.row}>
              <T v="small">{k}</T>
              <T v="mono" style={{ color: C.text, fontSize: 13.5 }}>{v}</T>
            </View>
            {i < filas.length - 1 ? <Hairline /> : null}
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13 },
});
