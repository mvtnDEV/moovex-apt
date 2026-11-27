import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon } from "../../components/icons";
import { Button, Card, Hairline, Kpi, Screen, SectionLabel, T } from "../../components/ui";
import { DRIVER } from "../../data/dataset";
import { hhmm, useRouteStats } from "../../state/route";
import { useStore } from "../../state/store";
import { C, R } from "../../theme";

export default function Cierre() {
  const { state, closeDay } = useStore();
  const r = useRouteStats();
  const hechos = r.entregados.length + r.incidencias.length;
  const efectividad = hechos ? Math.round((r.entregados.length / hechos) * 100) : 0;
  const tiempos = r.ruta.map((s) => r.st(s).at).filter((t): t is number => !!t);
  const inicio = tiempos.length ? Math.min(...tiempos) - 22 * 60_000 : Date.now();
  const fin = state.dayClosedAt ?? Date.now();
  const horas = (fin - inicio) / 3_600_000;

  return (
    <Screen
      footer={
        state.dayClosedAt ? (
          <Button kind="secondary" label="Salir" icon="logout" onPress={() => router.replace("/")} />
        ) : (
          <Button label="Cerrar el día" icon="flag" onPress={closeDay} />
        )
      }
    >
      <View style={{ marginTop: 30 }}>
        <T v="label" style={{ color: C.accent }}>{state.dayClosedAt ? `Ruta cerrada · ${hhmm(state.dayClosedAt)}` : "Resumen del día"}</T>
        <T v="display" style={{ marginTop: 12 }}>Buen trabajo,{"\n"}{DRIVER.name.split(" ")[0]}.</T>
      </View>

      <Card style={{ marginTop: 26, padding: 20 }}>
        <T v="label">Efectividad</T>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 4 }}>
          <T v="counter" style={{ fontSize: 76, lineHeight: 82, color: C.accent }}>{efectividad}</T>
          <T v="title" style={{ color: C.accent }}>%</T>
        </View>
        <View style={st.bar}>
          <View style={{ flex: r.entregados.length, backgroundColor: C.accent }} />
          <View style={{ flex: r.incidencias.length, backgroundColor: C.incident }} />
          <View style={{ flex: r.pendientes.length, backgroundColor: C.raised }} />
        </View>
        <View style={{ flexDirection: "row", marginTop: 18, gap: 14 }}>
          <Kpi mini label="Entregados" value={r.entregados.length} />
          <Kpi mini label="No entreg." value={r.incidencias.length} tone={r.incidencias.length ? C.incident : C.text} />
          <Kpi mini label="Bultos" value={r.bultosEntregados} />
        </View>
      </Card>

      <View style={st.grid}>
        <Cell icon="route" label="Recorrido" value={`${r.km} km`} />
        <Cell icon="clock" label="En ruta" value={`${Math.floor(horas)} h ${Math.round((horas % 1) * 60)} min`} />
      </View>

      {r.incidencias.length ? (
        <>
          <SectionLabel>Vuelve a bodega</SectionLabel>
          <Card style={{ paddingVertical: 4 }}>
            {r.incidencias.map((s, i) => (
              <View key={s.order.id}>
                <View style={st.row}>
                  <View style={st.dot} />
                  <T v="mono" style={{ fontSize: 13, color: C.text, width: 72 }}>{s.order.orderNumber}</T>
                  <T v="small" style={{ flex: 1 }} numberOfLines={1}>{r.st(s).reason}</T>
                  <T v="mono" style={{ fontSize: 12, color: C.faint }}>{s.order.packageCount} bto</T>
                </View>
                {i < r.incidencias.length - 1 ? <Hairline /> : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function Cell({ icon, label, value }: { icon: "route" | "clock"; label: string; value: string }) {
  return (
    <View style={st.cell}>
      <Icon name={icon} size={18} color={C.muted} />
      <T v="mono" style={{ color: C.text, fontSize: 18, marginTop: 12 }}>{value}</T>
      <T v="small" style={{ fontSize: 12, marginTop: 2 }}>{label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: "row", height: 8, borderRadius: 3, overflow: "hidden", gap: 2, marginTop: 14 },
  grid: { flexDirection: "row", gap: 8, marginTop: 10 },
  cell: { flex: 1, padding: 16, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  dot: { width: 6, height: 6, borderRadius: 6, backgroundColor: C.incident },
});
