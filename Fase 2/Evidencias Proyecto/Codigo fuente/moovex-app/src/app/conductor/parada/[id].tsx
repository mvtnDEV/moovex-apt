import { router, useLocalSearchParams } from "expo-router";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { RouteMap } from "../../../components/art";
import { Icon, type IconName } from "../../../components/icons";
import { Button, Card, Hairline, Screen, SectionLabel, T, TopBar } from "../../../components/ui";
import { storeName, type Stop } from "../../../data/dataset";
import { SinRuta } from "../../../components/SinRuta";
import { hhmm, useRouteStats } from "../../../state/route";
import { useStore } from "../../../state/store";
import { C, R } from "../../../theme";

const PLATFORM: Record<string, string> = { MERCADOLIBRE: "Mercado Libre", WOOCOMMERCE: "WooCommerce", SHOPIFY: "Shopify", MANUAL: "Manual" };

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  return (
    <Card onPress={onPress} style={st.action}>
      <Icon name={icon} size={20} color={C.text} />
      <T v="small" style={{ color: C.text2, fontSize: 12.5 }}>{label}</T>
    </Card>
  );
}

export default function Parada() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRouteStats();
  const s = r.parada(String(id)) ?? r.siguiente ?? r.ruta[0];
  if (!s) return <SinRuta />;
  return <ParadaDetalle s={s} />;
}

function ParadaDetalle({ s }: { s: Stop }) {
  const { state } = useStore();
  const { width } = useWindowDimensions();
  const r = useRouteStats();
  const o = s.order;
  const est = r.st(s);

  return (
    <Screen
      footer={
        est.status === "pending" ? (
          <>
            <Button label="Entregar" icon="check" right={`${o.packageCount} bto`} onPress={() => router.push(`/conductor/entregar/${o.id}`)} />
            <Button kind="danger" label="No se pudo entregar" onPress={() => router.push(`/conductor/incidencia/${o.id}`)} />
          </>
        ) : (
          <Button kind="secondary" label="Volver a la ruta" onPress={() => router.replace("/conductor")} />
        )
      }
    >
      <TopBar title={`Parada ${s.n} de ${r.total}`} sub={o.orderNumber} />

      <View style={{ marginTop: 14 }}>
        {est.status !== "pending" ? (
          <View style={[st.badge, { borderColor: est.status === "delivered" ? C.accentLine : "rgba(224,104,90,0.4)" }]}>
            <View style={{ width: 7, height: 7, borderRadius: 7, backgroundColor: est.status === "delivered" ? C.accent : C.incident }} />
            <T v="mono" style={{ fontSize: 11.5, color: C.text2 }}>{est.status === "delivered" ? `ENTREGADO ${hhmm(est.at)}` : `NO ENTREGADO · ${est.reason ?? ""}`.toUpperCase()}</T>
          </View>
        ) : null}
        <T v="display" style={{ fontSize: 30, lineHeight: 34 }}>{o.addressStreet}</T>
        <T v="body" style={{ marginTop: 6 }}>{o.addressComuna}, Región Metropolitana</T>
      </View>

      <View style={st.mapBox}>
        <RouteMap stops={r.ruta} legs={r.legs} states={state.stops} width={width - 40} height={150} focus={o.id} fit={r.ruta.filter((x) => Math.abs(x.n - s.n) <= 2)} />
      </View>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
        <Action icon="phone" label="Llamar" onPress={() => o.customerPhone && Linking.openURL(`tel:${o.customerPhone}`)} />
        <Action icon="navigate" label="Navegar" onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(`${o.addressStreet}, ${o.addressComuna}`)}`)} />
        <Action icon="map" label="Ver ruta" onPress={() => router.push("/conductor/mapa")} />
      </View>

      <SectionLabel>Destinatario</SectionLabel>
      <Card style={{ paddingVertical: 4 }}>
        <Row k="Nombre" v={o.customerName} />
        <Hairline />
        <Row k="Teléfono" v={o.customerPhone ?? "Sin teléfono"} mono />
        <Hairline />
        <Row k="Indicaciones" v={o.addressNotes || "Sin indicaciones"} />
      </Card>

      <SectionLabel>Pedido</SectionLabel>
      <Card style={{ paddingVertical: 4 }}>
        <Row k="Tienda" v={storeName(o.storeId)} />
        <Hairline />
        <Row k="Canal" v={PLATFORM[o.platform]} />
        <Hairline />
        <Row k="Bultos" v={Array.from({ length: o.packageCount }, (_, i) => `${o.qrCode}-${i + 1}`).join("  ")} mono />
      </Card>
    </Screen>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <View style={st.row}>
      <T v="small" style={{ width: 96 }}>{k}</T>
      <T v={mono ? "mono" : "body"} style={{ flex: 1, color: C.text, fontSize: mono ? 13 : 14.5, textAlign: "right" }}>{v}</T>
    </View>
  );
}

const st = StyleSheet.create({
  badge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.pill, borderWidth: 1, marginBottom: 12 },
  mapBox: { marginTop: 18, height: 150, borderRadius: R.lg, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, alignItems: "center" },
  action: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 13 },
});
