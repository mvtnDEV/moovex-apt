import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon } from "../../components/icons";
import { Button, Card, Hairline, IconButton, Kpi, Progress, Screen, SectionLabel, T } from "../../components/ui";
import { BODEGA_USER, storeName } from "../../data/dataset";
import { usePedidos } from "../../state/pedidos";
import { summarizeLot } from "../../lib/scan";
import { hhmm } from "../../lib/time";
import { useStore } from "../../state/store";
import { C, R } from "../../theme";


export default function BodegaHome() {
  const { state } = useStore();
  const { panel, bodega } = usePedidos();
  const bultosEsperados = bodega.reduce((n, o) => n + o.packageCount, 0);
  const lote = summarizeLot(panel, state.scanned);
  const recibidosHoy = state.lots.reduce((n, l) => n + l.bultos, 0);
  const porRecibir = Math.max(0, bultosEsperados - state.scanned.length);
  const totalDia = recibidosHoy + bultosEsperados;

  // Esperado vs escaneado por tienda
  const tiendas = new Map<string, { esperado: number; leido: number }>();
  for (const o of bodega) {
    const t = tiendas.get(o.storeId) ?? { esperado: 0, leido: 0 };
    t.esperado += o.packageCount;
    tiendas.set(o.storeId, t);
  }
  for (const sc of state.scanned) {
    const o = panel.find((x) => x.id === sc.orderId);
    if (o) tiendas.get(o.storeId)!.leido += 1;
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Escanear bultos" icon="scan" onPress={() => router.push("/bodega/escanear")} />
          {state.scanned.length > 0 ? (
            <Button kind="secondary" label="Revisar lote en curso" right={String(state.scanned.length)} onPress={() => router.push("/bodega/lote")} />
          ) : null}
        </>
      }
    >
      <View style={st.head}>
        <View style={{ flex: 1 }}>
          <T v="small">{BODEGA_USER.turno}</T>
          <T v="title" style={{ marginTop: 4 }}>Hola, {BODEGA_USER.name.split(" ")[0]}</T>
        </View>
        <IconButton name="logout" onPress={() => router.replace("/")} color={C.muted} />
      </View>

      <Card style={{ marginTop: 18, padding: 20 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <T v="label">Por recibir hoy</T>
          <View style={st.live}>
            <View style={st.liveDot} />
            <T v="mono" style={{ fontSize: 11, color: C.text2 }}>EN VIVO</T>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 6 }}>
          <T v="counter" style={{ fontSize: 76, lineHeight: 82 }}>{String(porRecibir).padStart(2, "0")}</T>
          <T v="body">bultos</T>
        </View>
        <View style={{ marginTop: 14, gap: 8 }}>
          <Progress value={(recibidosHoy + state.scanned.length) / totalDia} />
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T v="mono" style={{ fontSize: 12 }}>{recibidosHoy + state.scanned.length} recibidos</T>
            <T v="mono" style={{ fontSize: 12, color: C.faint }}>{totalDia} del día</T>
          </View>
        </View>
      </Card>

      <View style={st.kpis}>
        <Kpi mini label="En lote" value={state.scanned.length} unit="btos" tone={state.scanned.length ? C.accent : C.text} />
        <View style={st.vsep} />
        <Kpi mini label="Packs" value={lote.incompletos.length} tone={lote.incompletos.length ? C.warn : C.text} />
        <View style={st.vsep} />
        <Kpi mini label="Lotes hoy" value={state.lots.length} />
      </View>

      <SectionLabel>Llegando por tienda</SectionLabel>
      <Card style={{ paddingVertical: 4 }}>
        {[...tiendas.entries()]
          .sort((a, b) => b[1].esperado - a[1].esperado)
          .map(([id, t], i, arr) => (
            <View key={id}>
              <View style={st.row}>
                <View style={{ flex: 1, gap: 7 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <T v="body" style={{ color: C.text, fontSize: 14.5 }}>{storeName(id)}</T>
                    <T v="mono" style={{ fontSize: 12.5 }}>
                      <T v="mono" style={{ fontSize: 12.5, color: t.leido === t.esperado ? C.accent : C.text }}>{t.leido}</T>/{t.esperado}
                    </T>
                  </View>
                  <Progress value={t.leido / t.esperado} height={3} color={t.leido === t.esperado ? C.accent : C.text2} />
                </View>
              </View>
              {i < arr.length - 1 ? <Hairline /> : null}
            </View>
          ))}
      </Card>

      <SectionLabel>Lotes cerrados hoy</SectionLabel>
      <View style={{ gap: 8 }}>
        {[...state.lots].reverse().map((l, i) => (
          <Card key={l.at} style={st.lot}>
            <View style={st.lotIcon}>
              <Icon name="check" size={18} color={C.accent} strokeWidth={2} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="body" style={{ color: C.text, fontSize: 14.5 }}>Lote {state.lots.length - i} · enviado a ruta</T>
              <T v="small">{l.pedidos} pedidos</T>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <T v="mono" style={{ color: C.text, fontSize: 15 }}>{l.bultos} btos</T>
              <T v="mono" style={{ fontSize: 11.5, color: C.faint }}>{hhmm(l.at)}</T>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", marginTop: 14 },
  live: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 6, backgroundColor: C.accent },
  kpis: { flexDirection: "row", marginTop: 10, padding: 16, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, gap: 14 },
  vsep: { width: StyleSheet.hairlineWidth, backgroundColor: C.line2 },
  row: { paddingVertical: 13 },
  lot: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14 },
  lotIcon: { width: 36, height: 36, borderRadius: R.md, backgroundColor: C.accentSoft, alignItems: "center", justifyContent: "center" },
});
