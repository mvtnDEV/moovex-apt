import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LabelArt, ScanFrame, ViewfinderBackdrop } from "../../components/art";
import { Icon } from "../../components/icons";
import { Button, FakeStatusBar, Hairline, Screen, T } from "../../components/ui";
import { storeName } from "../../data/dataset";
import type { Order } from "../../data/types";
import { summarizeLot, type ScanResult } from "../../lib/scan";
import { hhmm } from "../../lib/time";
import { usePedidos } from "../../state/pedidos";
import { useStore } from "../../state/store";
import { C, F, PAD, R } from "../../theme";

const IS_WEB = Platform.OS === "web";

function feedback(r: ScanResult) {
  if (IS_WEB) return;
  const T = Haptics.NotificationFeedbackType;
  Haptics.notificationAsync(r.kind === "ok" ? T.Success : r.kind === "pack" ? T.Warning : T.Error).catch(() => {});
}

// ── Hoja de alerta: duplicado, no encontrado o estado incorrecto ──
function AlertSheet({ r, onClose }: { r: Exclude<ScanResult, { kind: "ok" } | { kind: "pack" }>; onClose: () => void }) {
  const { state } = useStore();
  const info = (() => {
    switch (r.kind) {
      case "duplicate": {
        const prev = state.scanned.find((s) => s.orderId === r.order.id && s.bulto === r.bulto);
        return {
          tone: C.warn,
          soft: C.warnSoft,
          title: "Este bulto ya está en el lote",
          body: `${r.order.orderNumber} · bulto ${r.bulto} de ${r.order.packageCount} se leyó a las ${prev ? hhmm(prev.at) : "—"}. No se contó dos veces.`,
          order: r.order,
        };
      }
      case "wrong_status":
        return {
          tone: C.incident,
          soft: C.incidentSoft,
          title: "Este pedido no está por recibir",
          body: `${r.order.orderNumber} figura como ${r.order.status === "DELIVERED" ? "entregado" : r.order.status === "CANCELLED" ? "cancelado" : "ya recepcionado"}. Sepáralo y avisa a coordinación.`,
          order: r.order,
        };
      default:
        return {
          tone: C.incident,
          soft: C.incidentSoft,
          title: "Etiqueta no reconocida",
          body: `No hay pedidos con el código “${r.code.slice(0, 28)}”. Revisa que sea una etiqueta Moovex o ingresa el número a mano.`,
          order: null as Order | null,
        };
    }
  })();
  return (
    <View style={st.sheetWrap}>
      <View style={st.sheet}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <View style={[st.sheetIcon, { backgroundColor: info.soft, borderColor: info.tone }]}>
            <Icon name="alert" size={22} color={info.tone} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <T v="h2" style={{ fontSize: 18 }}>{info.title}</T>
            <T v="body" style={{ fontSize: 14 }}>{info.body}</T>
          </View>
        </View>
        {info.order ? (
          <View style={st.sheetOrder}>
            <T v="mono" style={{ color: C.text, fontSize: 14 }}>{info.order.orderNumber}</T>
            <T v="small">{storeName(info.order.storeId)} · {info.order.addressComuna}</T>
          </View>
        ) : null}
        <View style={{ gap: 10, marginTop: 18 }}>
          <Button kind="secondary" label="Seguir escaneando" icon="scan" onPress={onClose} />
          {info.order ? null : <Button kind="ghost" label="Ingresar código a mano" icon="keyboard" onPress={onClose} />}
        </View>
      </View>
    </View>
  );
}

// ── Fila de un bulto leído ──
function ScanRow({ order, bulto, at, dim }: { order: Order; bulto: number; at: number; dim?: boolean }) {
  return (
    <View style={[st.scanRow, dim && { opacity: 0.55 }]}>
      <Icon name="check" size={16} color={dim ? C.muted : C.accent} strokeWidth={2.2} />
      <T v="mono" style={{ color: C.text, fontSize: 14, width: 74 }}>{order.orderNumber}</T>
      <T v="small" style={{ flex: 1, color: C.text2 }} numberOfLines={1}>{storeName(order.storeId)} · {order.addressComuna}</T>
      <T v="mono" style={{ fontSize: 12, color: C.faint }}>{order.packageCount > 1 ? `${bulto}/${order.packageCount}` : hhmm(at)}</T>
    </View>
  );
}

export default function Escanear() {
  const { state, scan, clearLast } = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState("");
  const lastRead = useRef<{ code: string; t: number }>({ code: "", t: 0 });

  const camH = Math.round(height * 0.5);
  const frameW = Math.min(width - 64, 300);
  const last = state.last;
  const { panel, bodega } = usePedidos();
  const lote = summarizeLot(panel, state.scanned);
  const recientes = [...state.scanned].reverse().slice(0, last?.kind === "pack" ? 2 : 4);
  const ordenDe = (id: string) => panel.find((o) => o.id === id)!;

  const onCode = (data: string) => {
    const now = Date.now();
    // Misma etiqueta frente a la cámara: no la cuentes de nuevo por 1,5 s
    if (data === lastRead.current.code && now - lastRead.current.t < 1500) return;
    lastRead.current = { code: data, t: now };
    if (state.last && state.last.kind !== "ok" && state.last.kind !== "pack") return; // hay una alerta abierta
    feedback(scan(data));
  };

  // En web no hay cámara: tocar el visor simula leer el siguiente bulto
  const simular = () => {
    for (const o of bodega)
      for (let b = 1; b <= o.packageCount; b++)
        if (!state.scanned.some((x) => x.orderId === o.id && x.bulto === b)) return onCode(`${o.qrCode}-${b}`);
  };

  // Etiqueta que se ve en el visor simulado
  const enVisor = (() => {
    const it = state.scanned[state.scanned.length - 1];
    if (it) return { o: ordenDe(it.orderId), b: it.bulto };
    const o = bodega[0];
    return o ? { o, b: 1 } : null;
  })();

  const frameColor = !last || last.kind === "ok" || last.kind === "pack" ? C.accent : last.kind === "duplicate" ? C.warn : C.incident;

  if (!IS_WEB && permission && !permission.granted) {
    return (
      <Screen footer={<Button label="Permitir cámara" icon="camera" onPress={requestPermission} />}>
        <View style={{ marginTop: 120, gap: 12 }}>
          <Icon name="camera" size={34} color={C.accent} />
          <T v="title">La cámara es el escáner</T>
          <T v="body">Moovex la usa solo para leer las etiquetas de los bultos. Nada se graba ni se guarda.</T>
        </View>
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* ── Visor ── */}
      <Pressable onPress={IS_WEB ? simular : undefined} style={{ height: camH, overflow: "hidden", backgroundColor: "#000" }}>
        {IS_WEB ? (
          <>
            <ViewfinderBackdrop width={width} height={camH} />
            <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", paddingTop: 40 }]}>
              {enVisor ? (
              <View style={{ transform: [{ rotate: "-4deg" }], shadowColor: "#000", shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }}>
                <LabelArt
                  width={frameW - 44}
                  orderNumber={enVisor.o.orderNumber}
                  qr={enVisor.o.qrCode}
                  comuna={enVisor.o.addressComuna}
                  store={storeName(enVisor.o.storeId)}
                  bulto={enVisor.b}
                  total={enVisor.o.packageCount}
                />
              </View>
              ) : (
                <T v="small" style={{ color: C.faint }}>No hay pedidos por recibir</T>
              )}
            </View>
          </>
        ) : (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "datamatrix"] }}
            onBarcodeScanned={({ data }) => onCode(data)}
          />
        )}
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", paddingTop: 40 }]} pointerEvents="none">
          <View style={{ width: frameW, height: frameW * 0.72 }}>
            <ScanFrame size={frameW} color={frameColor} />
          </View>
        </View>

        <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <FakeStatusBar />
        </View>
        {/* Barra superior sobre la cámara */}
        <View style={[st.camTop, { paddingTop: IS_WEB ? 54 : insets.top + 6 }]}>
          <Pressable onPress={() => router.back()} style={st.camBtn} hitSlop={10}>
            <Icon name="chevronLeft" size={22} />
          </Pressable>
          <View style={{ flex: 1, alignItems: "center" }}>
            <T v="h2" style={{ fontSize: 15 }}>Recepción · Lote {state.lots.length + 1}</T>
            <T v="mono" style={{ fontSize: 11, color: C.text2 }}>BODEGA SANTIAGO</T>
          </View>
          <Pressable onPress={() => setManual((m) => !m)} style={st.camBtn} hitSlop={10}>
            <Icon name="keyboard" size={20} />
          </Pressable>
        </View>

        {last && (last.kind === "ok" || last.kind === "pack") ? (
          <View style={st.toastWrap} pointerEvents="none">
            <View style={[st.toast, last.kind === "pack" && { borderColor: C.warn }]}>
              <Icon name={last.kind === "ok" ? "check" : "layers"} size={15} color={last.kind === "ok" ? C.accent : C.warn} strokeWidth={2.2} />
              <T v="mono" style={{ color: C.text, fontSize: 12.5 }}>
                {last.kind === "ok" ? `LEÍDO · ${last.order.orderNumber}` : `PACK ${last.scanned}/${last.total} · ${last.order.orderNumber}`}
              </T>
            </View>
          </View>
        ) : null}
      </Pressable>

      {/* ── Panel ── */}
      <View style={st.panel}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <View>
            <T v="label">Bultos en el lote</T>
            <T v="counter" style={{ marginTop: 4 }}>{String(state.scanned.length).padStart(3, "0")}</T>
          </View>
          <View style={{ alignItems: "flex-end", gap: 8, paddingBottom: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={[st.dot, { backgroundColor: C.accent }]} />
              <T v="mono" style={{ fontSize: 11.5, color: C.text2 }}>ESCANEANDO</T>
            </View>
            <T v="mono" style={{ fontSize: 12, color: C.muted }}>{lote.pedidos} pedidos</T>
            {lote.incompletos.length ? <T v="mono" style={{ fontSize: 12, color: C.warn }}>{lote.incompletos.length} pack a medias</T> : null}
          </View>
        </View>

        {manual ? (
          <View style={st.manual}>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="N° de pedido o código"
              placeholderTextColor={C.faint}
              style={st.input}
              autoFocus
              autoCapitalize="none"
              onSubmitEditing={() => {
                if (code.trim()) feedback(scan(code));
                setCode("");
              }}
            />
          </View>
        ) : null}

        {last?.kind === "pack" ? (
          <View style={st.packCard}>
            <View style={{ flex: 1, gap: 4 }}>
              <T v="h2" style={{ fontSize: 15.5 }}>Pack incompleto · falta {last.total - last.scanned} bulto{last.total - last.scanned > 1 ? "s" : ""}</T>
              <T v="small">{last.order.orderNumber} · {storeName(last.order.storeId)} · {last.order.addressComuna}</T>
            </View>
            <View style={{ flexDirection: "row", gap: 4 }}>
              {Array.from({ length: last.total }, (_, i) => {
                const leido = state.scanned.some((x) => x.orderId === last.order.id && x.bulto === i + 1);
                return <View key={i} style={[st.seg, leido ? { backgroundColor: C.warn, borderColor: C.warn } : null]} />;
              })}
            </View>
          </View>
        ) : null}

        <Hairline style={{ marginTop: 12 }} />
        <View style={{ flex: 1, overflow: "hidden" }}>
          {recientes.length === 0 ? (
            <T v="small" style={{ paddingVertical: 16 }}>Apunta a la etiqueta. Se lee sola, sin tocar la pantalla.</T>
          ) : (
            recientes.map((x, i) => <ScanRow key={`${x.orderId}-${x.bulto}`} order={ordenDe(x.orderId)} bulto={x.bulto} at={x.at} dim={i > 0} />)
          )}
        </View>

        <View style={{ paddingTop: 10, paddingBottom: IS_WEB ? 26 : Math.max(insets.bottom, 16) }}>
          <Button label="Cerrar lote" right={String(state.scanned.length)} icon="check" disabled={!state.scanned.length} onPress={() => router.push("/bodega/lote")} />
        </View>
      </View>

      {last && last.kind !== "ok" && last.kind !== "pack" ? <AlertSheet r={last} onClose={clearLast} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  camTop: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10 },
  camBtn: { width: 42, height: 42, borderRadius: R.pill, backgroundColor: "rgba(8,12,20,0.6)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  toastWrap: { position: "absolute", bottom: 16, left: 0, right: 0, alignItems: "center" },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, backgroundColor: "rgba(8,12,20,0.82)", borderWidth: 1, borderColor: C.accentLine },
  panel: { flex: 1, marginTop: -18, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: C.bg, paddingHorizontal: PAD, paddingTop: 20, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  dot: { width: 7, height: 7, borderRadius: 7 },
  scanRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  packCard: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10, padding: 14, borderRadius: R.md, backgroundColor: C.warnSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(217,164,65,0.4)" },
  seg: { width: 14, height: 22, borderRadius: 3, borderWidth: 1, borderColor: "rgba(217,164,65,0.5)" },
  manual: { marginTop: 10 },
  input: { height: 50, borderRadius: R.md, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, color: C.text, paddingHorizontal: 14, fontFamily: F.mono, fontSize: 15 },
  sheetWrap: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(4,6,10,0.62)", justifyContent: "flex-end" },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: PAD, paddingBottom: 34, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
  sheetIcon: { width: 46, height: 46, borderRadius: R.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  sheetOrder: { marginTop: 16, padding: 14, borderRadius: R.md, backgroundColor: C.bg2, gap: 3, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2 },
});
