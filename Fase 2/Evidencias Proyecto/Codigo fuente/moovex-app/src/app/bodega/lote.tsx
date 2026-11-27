import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon } from "../../components/icons";
import { Button, Card, Hairline, Screen, SectionLabel, T, TopBar } from "../../components/ui";
import { storeName } from "../../data/dataset";
import { usePedidos } from "../../state/pedidos";
import { summarizeLot } from "../../lib/scan";
import { useStore } from "../../state/store";
import { C, R } from "../../theme";

export default function Lote() {
  const { state, closeLot } = useStore();
  const { panel } = usePedidos();
  const s = summarizeLot(panel, state.scanned);
  const porTiendaPedidos = (storeId: string) => {
    const ids = [...new Set(state.scanned.map((x) => x.orderId))];
    return panel.filter((o) => o.storeId === storeId && ids.includes(o.id));
  };
  const leidos = (orderId: string) => state.scanned.filter((x) => x.orderId === orderId).length;

  return (
    <Screen
      footer={
        <>
          {s.incompletos.length ? (
            <T v="small" style={{ textAlign: "center", color: C.warn }}>
              Hay {s.incompletos.length} pack incompleto. Se recepciona lo leído y queda una alerta.
            </T>
          ) : null}
          <Button
            label={s.incompletos.length ? "Recepcionar igual" : "Recepcionar y enviar a ruta"}
            right={String(s.bultos)}
            icon="check"
            onPress={() => {
              closeLot();
              router.replace("/bodega/listo");
            }}
          />
          <Button kind="secondary" label="Seguir escaneando" icon="scan" onPress={() => router.back()} />
        </>
      }
    >
      <TopBar title={`Lote ${state.lots.length + 1}`} sub="Revisa antes de recepcionar" />

      <View style={st.totals}>
        <View style={{ flex: 1 }}>
          <T v="label">Bultos</T>
          <T v="counter" style={{ fontSize: 64, lineHeight: 70, marginTop: 4 }}>{s.bultos}</T>
        </View>
        <View style={st.vsep} />
        <View style={{ flex: 1, paddingLeft: 18 }}>
          <T v="label">Pedidos</T>
          <T v="counter" style={{ fontSize: 64, lineHeight: 70, marginTop: 4, color: C.text2 }}>{s.pedidos}</T>
        </View>
      </View>

      {s.incompletos.length ? (
        <View style={st.warn}>
          <Icon name="layers" size={20} color={C.warn} />
          <View style={{ flex: 1, gap: 4 }}>
            <T v="h2" style={{ fontSize: 15 }}>Packs incompletos</T>
            {s.incompletos.map((p) => (
              <View key={p.order.id} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <T v="small" style={{ color: C.text2 }}>{p.order.orderNumber} · {storeName(p.order.storeId)}</T>
                <T v="mono" style={{ fontSize: 12.5, color: C.warn }}>{p.scanned}/{p.total} btos</T>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <SectionLabel right={<T v="mono" style={{ fontSize: 11.5, color: C.faint }}>{s.porTienda.length} TIENDAS</T>}>Por tienda</SectionLabel>
      <View style={{ gap: 10 }}>
        {s.porTienda.map((t) => {
          const pedidos = porTiendaPedidos(t.storeId);
          const visibles = pedidos.slice(0, 3);
          return (
            <Card key={t.storeId} style={{ paddingVertical: 6 }}>
              <View style={st.storeHead}>
                <T v="h2" style={{ fontSize: 15.5, flex: 1 }}>{storeName(t.storeId)}</T>
                <T v="mono" style={{ fontSize: 13, color: C.text }}>{t.bultos} btos</T>
              </View>
              <Hairline />
              {visibles.map((o) => {
                const n = leidos(o.id);
                const completo = n === o.packageCount;
                return (
                  <View key={o.id} style={st.orderRow}>
                    <View style={[st.miniDot, { backgroundColor: completo ? C.accent : C.warn }]} />
                    <T v="mono" style={{ fontSize: 13, color: C.text, width: 72 }}>{o.orderNumber}</T>
                    <T v="small" style={{ flex: 1 }} numberOfLines={1}>{o.addressComuna}</T>
                    <T v="mono" style={{ fontSize: 12, color: completo ? C.faint : C.warn }}>{n}/{o.packageCount}</T>
                  </View>
                );
              })}
              {pedidos.length > visibles.length ? (
                <T v="small" style={{ paddingVertical: 10, color: C.faint }}>y {pedidos.length - visibles.length} pedidos más</T>
              ) : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  totals: { flexDirection: "row", marginTop: 14, paddingVertical: 18, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  vsep: { width: StyleSheet.hairlineWidth, backgroundColor: C.line2 },
  warn: { flexDirection: "row", gap: 12, marginTop: 16, padding: 14, borderRadius: R.md, backgroundColor: C.warnSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(217,164,65,0.4)" },
  storeHead: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  orderRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9 },
  miniDot: { width: 6, height: 6, borderRadius: 6 },
});
