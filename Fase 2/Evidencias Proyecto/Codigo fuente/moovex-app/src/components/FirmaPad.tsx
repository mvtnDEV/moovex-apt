import { useMemo, useRef, useState } from "react";
import { PanResponder, Platform, Pressable, StyleSheet, View, type GestureResponderEvent, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { alLienzo, FIRMA_ALTO, FIRMA_ANCHO, firmaValida, trazosAPath, type Punto } from "../lib/firma";
import { C, R } from "../theme";
import { T } from "./ui";

const ALTO = 140;
// En el navegador del celular, sin esto el dedo desplaza la página en vez de dibujar.
const SIN_DESPLAZAMIENTO = (Platform.OS === "web" ? { touchAction: "none", userSelect: "none" } : {}) as ViewStyle;

/** Recuadro donde quien recibe firma con el dedo. `onFirma` entrega el trazo cuando es válido, o null. */
export function FirmaPad({ ancho, inicial = null, onFirma }: { ancho: number; inicial?: string | null; onFirma: (path: string | null) => void }) {
  const trazos = useRef<Punto[][]>([]);
  const [path, setPath] = useState(inicial ?? "");
  const avisar = useRef(onFirma);
  avisar.current = onFirma;

  const responder = useMemo(() => {
    const punto = (e: GestureResponderEvent) => alLienzo({ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }, ancho, ALTO);
    const terminar = () => avisar.current(firmaValida(trazos.current) ? trazosAPath(trazos.current) : null);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        trazos.current.push([punto(e)]);
      },
      onPanResponderMove: (e) => {
        trazos.current[trazos.current.length - 1]?.push(punto(e));
        setPath(trazosAPath(trazos.current));
      },
      onPanResponderRelease: terminar,
      onPanResponderTerminate: terminar,
    });
  }, [ancho]);

  function borrar() {
    trazos.current = [];
    setPath("");
    onFirma(null);
  }

  return (
    <View>
      <View {...responder.panHandlers} testID="firma" style={[st.pad, { width: ancho, height: ALTO }, SIN_DESPLAZAMIENTO]}>
        <View pointerEvents="none">
          <Svg width={ancho} height={ALTO} viewBox={`0 0 ${FIRMA_ANCHO} ${FIRMA_ALTO}`} preserveAspectRatio="none">
            {path ? <Path d={path} fill="none" stroke={C.text} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /> : null}
          </Svg>
        </View>
        {!path ? (
          <View pointerEvents="none" style={st.ayuda}>
            <T v="small">Firmar aquí con el dedo</T>
          </View>
        ) : null}
      </View>
      {path ? (
        <Pressable onPress={borrar} hitSlop={10} style={st.borrar}>
          <T v="small" style={{ color: C.text2 }}>Borrar firma</T>
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  pad: { borderRadius: R.md, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, overflow: "hidden" },
  ayuda: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  borrar: { alignSelf: "flex-end", paddingVertical: 6 },
});
