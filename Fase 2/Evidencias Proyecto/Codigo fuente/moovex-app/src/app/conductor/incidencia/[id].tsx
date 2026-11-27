import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Icon, type IconName } from "../../../components/icons";
import { Button, Screen, SectionLabel, T, TopBar } from "../../../components/ui";
import type { Stop } from "../../../data/dataset";
import { SinRuta } from "../../../components/SinRuta";
import { useRouteStats } from "../../../state/route";
import { escenaDeUrl, useStore } from "../../../state/store";
import { C, F, R } from "../../../theme";

const MOTIVOS: { id: string; label: string; sub: string; icon: IconName }[] = [
  { id: "ausente", label: "Destinatario ausente", sub: "Nadie respondió al timbre ni al teléfono", icon: "user" },
  { id: "direccion", label: "Dirección no encontrada", sub: "El número o depto no existe", icon: "pin" },
  { id: "rechazo", label: "Rechazado por el cliente", sub: "No quiso recibir el pedido", icon: "x" },
  { id: "acceso", label: "Sin acceso", sub: "Condominio cerrado, sin conserje", icon: "warehouse" },
];

export default function Incidencia() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRouteStats();
  const s = r.parada(String(id)) ?? r.siguiente ?? r.ruta[0];
  if (!s) return <SinRuta />;
  return <IncidenciaDetalle s={s} />;
}

function IncidenciaDetalle({ s }: { s: Stop }) {
  const { setStop } = useStore();
  const r = useRouteStats();
  const demo = escenaDeUrl() === "incidencia";
  const [motivo, setMotivo] = useState<string | null>(demo ? "ausente" : null);
  const [nota, setNota] = useState(demo ? "Llamé 2 veces, sin respuesta. Dejé aviso en conserjería." : "");
  const [reintentar, setReintentar] = useState(true);

  return (
    <Screen
      footer={
        <Button
          kind={motivo ? "dangerSolid" : "danger"}
          label="Registrar no entrega"
          icon="alert"
          disabled={!motivo}
          onPress={() => {
            const m = MOTIVOS.find((x) => x.id === motivo)!;
            setStop(s.order.id, { status: "incident", at: Date.now(), reason: m.label, note: nota });
            router.replace("/conductor");
          }}
        />
      }
    >
      <TopBar title="No se pudo entregar" sub={`${s.order.orderNumber} · ${s.order.addressStreet}`} />

      <SectionLabel>Motivo</SectionLabel>
      <View style={{ gap: 8 }}>
        {MOTIVOS.map((m) => {
          const on = motivo === m.id;
          return (
            <Pressable key={m.id} onPress={() => setMotivo(m.id)} style={[st.opt, on && st.optOn]}>
              <Icon name={m.icon} size={20} color={on ? C.incident : C.muted} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="body" style={{ color: C.text, fontSize: 15 }}>{m.label}</T>
                <T v="small" style={{ fontSize: 12.5 }}>{m.sub}</T>
              </View>
              <View style={[st.radio, on && { borderColor: C.incident }]}>{on ? <View style={st.radioIn} /> : null}</View>
            </Pressable>
          );
        })}
      </View>

      <SectionLabel>Nota para coordinación</SectionLabel>
      <TextInput
        value={nota}
        onChangeText={setNota}
        multiline
        placeholder="Qué pasó, con quién hablaste…"
        placeholderTextColor={C.faint}
        style={st.note}
      />

      <Pressable onPress={() => setReintentar((v) => !v)} style={st.toggleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="body" style={{ color: C.text, fontSize: 14.5 }}>Reintentar hoy al final de la ruta</T>
          <T v="small" style={{ fontSize: 12.5 }}>Si no, vuelve a bodega y la tienda recibe aviso</T>
        </View>
        <View style={[st.toggle, reintentar && { backgroundColor: C.text }]}>
          <View style={[st.knob, reintentar && { transform: [{ translateX: 18 }], backgroundColor: C.bg }]} />
        </View>
      </Pressable>
    </Screen>
  );
}

const st = StyleSheet.create({
  opt: { flexDirection: "row", alignItems: "center", gap: 14, padding: 15, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, backgroundColor: C.surface },
  optOn: { borderColor: "rgba(224,104,90,0.55)", backgroundColor: C.incidentSoft, borderWidth: 1 },
  radio: { width: 22, height: 22, borderRadius: 22, borderWidth: 1.5, borderColor: C.line2, alignItems: "center", justifyContent: "center" },
  radioIn: { width: 10, height: 10, borderRadius: 10, backgroundColor: C.incident },
  note: { minHeight: 88, padding: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, color: C.text, fontFamily: F.regular, fontSize: 15, textAlignVertical: "top" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 14, padding: 15, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  toggle: { width: 44, height: 26, borderRadius: 26, backgroundColor: C.raised, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 20, backgroundColor: C.muted },
});
