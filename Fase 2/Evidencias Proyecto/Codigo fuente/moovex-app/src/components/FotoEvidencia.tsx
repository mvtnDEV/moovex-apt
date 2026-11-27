import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { C } from "../theme";
import { estiloFoto } from "./fotoEstilos";
import { Icon } from "./icons";
import { T } from "./ui";

/** Foto de la entrega en el celular: abre la cámara dentro del recuadro y entrega la imagen comprimida. */
export function FotoEvidencia({ foto, onFoto }: { foto: string | null; onFoto: (dataUrl: string) => void }) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [abierta, setAbierta] = useState(false);
  const [aviso, setAviso] = useState("");
  const camara = useRef<CameraView>(null);

  async function abrir() {
    setAviso("");
    const p = permiso?.granted ? permiso : await pedirPermiso();
    if (!p.granted) return setAviso("Se necesita permiso de cámara para la evidencia.");
    setAbierta(true);
  }

  async function capturar() {
    const toma = await camara.current?.takePictureAsync({ base64: true, quality: 0.25 });
    if (!toma?.base64) return setAviso("No se pudo tomar la foto. Intenta de nuevo.");
    onFoto(`data:image/jpeg;base64,${toma.base64}`);
    setAbierta(false);
  }

  if (abierta) {
    return (
      <Pressable onPress={capturar} style={estiloFoto.marco}>
        <CameraView ref={camara} style={estiloFoto.llena} facing="back" />
        <View style={estiloFoto.pie}>
          <Icon name="camera" size={16} color={C.accent} />
          <T v="body" style={{ color: C.text, fontSize: 14 }}>Tocar para capturar</T>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={abrir} style={[estiloFoto.marco, !foto && estiloFoto.vacio]}>
      {foto ? (
        <>
          <Image source={{ uri: foto }} style={estiloFoto.llena} resizeMode="cover" />
          <View style={estiloFoto.repetir}>
            <Icon name="refresh" size={16} color={C.text} />
          </View>
        </>
      ) : (
        <View style={estiloFoto.centro}>
          <Icon name="camera" size={30} color={C.accent} />
          <T v="body" style={{ color: C.text }}>Tomar foto del bulto entregado</T>
          <T v="small">{aviso || "Que se vea el paquete y la puerta o número"}</T>
        </View>
      )}
    </Pressable>
  );
}
