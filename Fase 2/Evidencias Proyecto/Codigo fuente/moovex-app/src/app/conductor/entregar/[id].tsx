import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { EvidencePhoto } from "../../../components/art";
import { FirmaPad } from "../../../components/FirmaPad";
import { FotoEvidencia } from "../../../components/FotoEvidencia";
import { Icon } from "../../../components/icons";
import { Button, Screen, SectionLabel, T, TopBar } from "../../../components/ui";
import type { Stop } from "../../../data/dataset";
import { FIRMA_EJEMPLO } from "../../../lib/firma";
import { formatRut, rutValido } from "../../../lib/rut";
import { SinRuta } from "../../../components/SinRuta";
import { useRouteStats } from "../../../state/route";
import { escenaDeUrl, useStore } from "../../../state/store";
import { C, F, R } from "../../../theme";

const QUIEN = ["Titular", "Conserje", "Familiar", "Otro"] as const;

export default function Entregar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRouteStats();
  const s = r.parada(String(id)) ?? r.siguiente ?? r.ruta[0];
  if (!s) return <SinRuta />;
  return <EntregarDetalle s={s} />;
}

function EntregarDetalle({ s }: { s: Stop }) {
  const { setStop } = useStore();
  const r = useRouteStats();
  const { width } = useWindowDimensions();
  const o = s.order;
  const demo = escenaDeUrl() === "entregar";

  const [foto, setFoto] = useState<string | null>(null);
  const [firma, setFirma] = useState<string | null>(demo ? FIRMA_EJEMPLO : null);
  const hayFoto = demo || !!foto;
  const [nombre, setNombre] = useState(demo ? o.customerName.split(" ").slice(0, 3).join(" ") : "");
  const [rut, setRut] = useState(demo ? "16.482.913-8" : "");
  const [quien, setQuien] = useState<(typeof QUIEN)[number]>("Titular");
  const okRut = rutValido(rut);
  const listo = hayFoto && nombre.trim().length > 3 && okRut && !!firma;

  return (
    <Screen
      footer={
        <Button
          label="Confirmar entrega"
          icon="check"
          disabled={!listo}
          onPress={() => {
            setStop(o.id, { status: "delivered", at: Date.now(), receptor: nombre.trim(), rut, note: `Recibe: ${quien}`, foto: foto ?? undefined, firma: firma ?? undefined });
            router.replace("/conductor");
          }}
        />
      }
    >
      <TopBar title="Entregar" sub={`${o.orderNumber} · parada ${s.n}`} />

      <SectionLabel right={<T v="mono" style={{ fontSize: 11.5, color: hayFoto ? C.accent : C.faint }}>{hayFoto ? "1 FOTO" : "OBLIGATORIA"}</T>}>Foto de evidencia</SectionLabel>
      {demo ? (
        <View style={st.photo}>
          <EvidencePhoto width={width - 40} height={200} />
          <View style={st.photoMeta}>
            <Icon name="pin" size={13} color={C.text} />
            <T v="mono" style={{ fontSize: 11, color: C.text }}>{o.addressComuna.toUpperCase()} · 14:52 · GPS OK</T>
          </View>
        </View>
      ) : (
        <FotoEvidencia foto={foto} onFoto={setFoto} />
      )}

      <SectionLabel>Quién recibe</SectionLabel>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {QUIEN.map((q) => (
          <Pressable key={q} onPress={() => setQuien(q)} style={[st.chip, quien === q && st.chipOn]}>
            <T v="body" style={{ fontSize: 13.5, color: quien === q ? C.text : C.muted }}>{q}</T>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 10, marginTop: 14 }}>
        <Field label="Nombre" value={nombre} onChange={setNombre} placeholder="Nombre y apellido" />
        <Field
          label="RUT"
          value={rut}
          onChange={(v) => setRut(formatRut(v))}
          placeholder="12.345.678-9"
          mono
          state={rut.length < 9 ? undefined : okRut ? "ok" : "error"}
        />
      </View>

      <SectionLabel right={<T v="mono" style={{ fontSize: 11.5, color: firma ? C.accent : C.faint }}>{firma ? "FIRMADO" : "OBLIGATORIA"}</T>}>Firma de quien recibe</SectionLabel>
      <FirmaPad ancho={width - 40} inicial={demo ? FIRMA_EJEMPLO : null} onFirma={setFirma} />

      <View style={st.bultos}>
        <Icon name="box" size={18} color={C.accent} />
        <T v="body" style={{ flex: 1, color: C.text, fontSize: 14 }}>
          {o.packageCount} de {o.packageCount} bulto{o.packageCount > 1 ? "s" : ""} entregado{o.packageCount > 1 ? "s" : ""}
        </T>
        <Icon name="check" size={18} color={C.accent} strokeWidth={2.2} />
      </View>
    </Screen>
  );
}

function Field({ label, value, onChange, placeholder, mono, state }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; mono?: boolean; state?: "ok" | "error" }) {
  return (
    <View style={[st.field, state === "error" && { borderColor: C.incident }]}>
      <T v="label" style={{ fontSize: 10 }}>{label}</T>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={C.faint}
          style={[st.input, { fontFamily: mono ? F.mono : F.medium }]}
        />
        {state === "ok" ? <Icon name="check" size={18} color={C.accent} strokeWidth={2.2} /> : null}
        {state === "error" ? <T v="small" style={{ color: C.incident }}>RUT inválido</T> : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  photo: { height: 200, borderRadius: R.lg, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, alignItems: "center", justifyContent: "center" },
  photoMeta: { position: "absolute", left: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 9, paddingVertical: 5, borderRadius: R.sm, backgroundColor: "rgba(8,12,20,0.72)" },
  chip: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: R.md, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, backgroundColor: C.surface },
  chipOn: { borderColor: C.text, backgroundColor: C.raised, borderWidth: 1 },
  field: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, borderRadius: R.md, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface },
  input: { flex: 1, height: 36, color: C.text, fontSize: 16 },
  bultos: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14, padding: 14, borderRadius: R.md, backgroundColor: C.accentSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: C.accentLine },
});
