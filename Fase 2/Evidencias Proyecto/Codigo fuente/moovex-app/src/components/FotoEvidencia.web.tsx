import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { medidaReducida } from "../lib/imagen";
import { C } from "../theme";
import { estiloFoto } from "./fotoEstilos";
import { Icon } from "./icons";
import { T } from "./ui";

/** Reduce la imagen y la convierte a JPEG: la evidencia viaja por el registro compartido, que tiene poco espacio. */
function comprimir(archivo: File): Promise<string> {
  return new Promise((resolver, fallar) => {
    const url = URL.createObjectURL(archivo);
    const img = new window.Image();
    img.onload = () => {
      const { ancho, alto } = medidaReducida(img.width, img.height);
      const lienzo = document.createElement("canvas");
      lienzo.width = ancho;
      lienzo.height = alto;
      lienzo.getContext("2d")?.drawImage(img, 0, 0, ancho, alto);
      URL.revokeObjectURL(url);
      resolver(lienzo.toDataURL("image/jpeg", 0.6));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fallar(new Error("imagen no válida"));
    };
    img.src = url;
  });
}

/** Foto de la entrega en el navegador: en el celular abre la cámara; en el computador permite elegir una imagen. */
export function FotoEvidencia({ foto, onFoto }: { foto: string | null; onFoto: (dataUrl: string) => void }) {
  const [aviso, setAviso] = useState("");

  function abrir() {
    const entrada = document.createElement("input");
    entrada.type = "file";
    entrada.accept = "image/*";
    entrada.setAttribute("capture", "environment");
    entrada.onchange = () => {
      const archivo = entrada.files?.[0];
      if (!archivo) return;
      setAviso("");
      comprimir(archivo)
        .then(onFoto)
        .catch(() => setAviso("No se pudo leer la imagen. Elige otra."));
    };
    entrada.click();
  }

  return (
    <Pressable onPress={abrir} testID="foto" style={[estiloFoto.marco, !foto && estiloFoto.vacio]}>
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
