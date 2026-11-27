import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon } from "../../components/icons";
import { SinRuta } from "../../components/SinRuta";
import { Button, Card, IconButton, Screen, SectionLabel, T } from "../../components/ui";
import { DRIVER, storeName, type Stop } from "../../data/dataset";
import { ZONA_CONDUCTOR } from "../../data/zonas";
import { hhmm, useRouteStats } from "../../state/route";
import { C, R } from "../../theme";

function StopRow({ s, next }: { s: Stop; next: boolean }) {
  const { st } = useRouteStats();
  const state = st(s);
  const color = state.status === "delivered" ? C.accent : state.status === "incident" ? C.incident : next ? C.text : C.raised;
  const done = state.status !== "pending";
  return (
    <Card onPress={() => router.push(`/conductor/parada/${s.order.id}`)} style={[st2.stop, next && { borderColor: C.line2, backgroundColor: C.surface2 }]}>
      <View style={[st2.num, { backgroundColor: done || next ? color : "transparent", borderColor: done || next ? color : C.line2 }]}>
        {state.status === "delivered" ? (
          <Icon name="check" size={14} color={C.accentInk} strokeWidth={2.6} />
        ) : state.status === "incident" ? (
          <Icon name="x" size={13} color={C.bg} strokeWidth={2.6} />
        ) : (
          <T v="mono" style={{ fontSize: 12, color: next ? C.bg : C.text2 }}>{s.n}</T>
        )}
      </View>
      <View style={{ flex: 1, gap: 2, opacity: done ? 0.55 : 1 }}>
        <T v="body" style={{ color: C.text, fontSize: 15 }} numberOfLines={1}>{s.order.customerName}</T>
        <T v="small" numberOfLines={1}>{s.order.addressStreet}</T>
        <T v="small" style={{ fontSize: 12, color: C.faint }}>{s.order.addressComuna} · {s.order.packageCount} bto{s.order.packageCount > 1 ? "s" : ""} · {storeName(s.order.storeId)}</T>
      </View>
      <View style={{ alignItems: "flex-end", gap: 4 }}>
        {done ? (
          <T v="mono" style={{ fontSize: 12, color: state.status === "incident" ? C.incident : C.faint }}>{state.status === "incident" ? "NO ENTR." : hhmm(state.at)}</T>
        ) : next ? (
          <T v="mono" style={{ fontSize: 11, color: C.accent }}>SIGUIENTE</T>
        ) : null}
        <Icon name="chevronRight" size={16} color={C.faint} />
      </View>
    </Card>
  );
}

export default function Ruta() {
  const r = useRouteStats();
  const hechos = r.entregados.length + r.incidencias.length;
  const sig = r.siguiente;
  if (r.total === 0) return <SinRuta />;

  return (
    <Screen
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button kind="secondary" label="Mapa" icon="map" onPress={() => router.push("/conductor/mapa")} style={{ flex: 1 }} />
          {sig ? (
            <Button label={`Ir a parada ${sig.n}`} icon="navigate" onPress={() => router.push(`/conductor/parada/${sig.order.id}`)} style={{ flex: 1.6 }} />
          ) : (
            <Button label="Cerrar el día" icon="flag" onPress={() => router.push("/conductor/cierre")} style={{ flex: 1.6 }} />
          )}
        </View>
      }
    >
      <View style={st2.head}>
        <View style={{ flex: 1 }}>
          <T v="small">{DRIVER.vehicle}</T>
          <T v="title" style={{ marginTop: 4 }}>{`Ruta ${ZONA_CONDUCTOR}`}</T>
        </View>
        <IconButton name="logout" onPress={() => router.replace("/")} color={C.muted} />
      </View>

      <Card style={{ marginTop: 18, padding: 20 }}>
        <T v="label">Paradas hechas</T>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 4 }}>
          <T v="counter" style={{ fontSize: 68, lineHeight: 74 }}>{hechos}</T>
          <T v="title" style={{ color: C.faint, fontFamily: "IBMPlexMono_400Regular", fontSize: 26 }}>/ {r.total}</T>
        </View>
        <View style={st2.segs}>
          {r.ruta.map((s) => {
            const x = r.st(s).status;
            return <View key={s.order.id} style={[st2.seg, { backgroundColor: x === "delivered" ? C.accent : x === "incident" ? C.incident : C.raised }]} />;
          })}
        </View>
        <View style={st2.legend}>
          <Leg color={C.accent} label={`${r.entregados.length} entregados`} />
          <Leg color={C.incident} label={`${r.incidencias.length} no entregado`} />
          <Leg color={C.raised} label={`${r.pendientes.length} por hacer`} />
        </View>
      </Card>

      <View style={st2.kpis}>
        <Mini icon="box" label="Por entregar" value={`${r.bultosPendientes} btos`} />
        <Mini icon="route" label={`de ${r.kmTotal} km`} value={`${r.km} km`} />
        <Mini icon="clock" label="Término est." value={hhmm(r.eta)} />
      </View>

      <SectionLabel right={<T v="mono" style={{ fontSize: 11.5, color: C.faint }}>{r.ahorroKm > 0 ? `ORDEN OPTIMIZADO · −${r.ahorroKm} KM${r.ahorroMin > 0 ? ` · −${r.ahorroMin} MIN` : ""}` : "ORDEN OPTIMIZADO"}</T>}>Paradas</SectionLabel>
      <View style={{ gap: 8 }}>
        {r.ruta.map((s) => (
          <StopRow key={s.order.id} s={s} next={sig?.order.id === s.order.id} />
        ))}
      </View>
    </Screen>
  );
}

function Leg({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }} />
      <T v="small" style={{ fontSize: 12 }}>{label}</T>
    </View>
  );
}

function Mini({ icon, label, value }: { icon: "box" | "route" | "clock"; label: string; value: string }) {
  return (
    <View style={st2.mini}>
      <Icon name={icon} size={17} color={C.muted} />
      <T v="mono" style={{ color: C.text, fontSize: 14.5, marginTop: 10 }}>{value}</T>
      <T v="small" style={{ fontSize: 11.5, marginTop: 2 }}>{label}</T>
    </View>
  );
}

const st2 = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", marginTop: 14 },
  segs: { flexDirection: "row", gap: 3, marginTop: 16 },
  seg: { flex: 1, height: 8, borderRadius: 2 },
  legend: { flexDirection: "row", gap: 14, marginTop: 12, flexWrap: "wrap" },
  kpis: { flexDirection: "row", gap: 8, marginTop: 10 },
  mini: { flex: 1, padding: 13, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  stop: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13, paddingHorizontal: 14, borderColor: C.line },
  num: { width: 30, height: 30, borderRadius: 30, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
