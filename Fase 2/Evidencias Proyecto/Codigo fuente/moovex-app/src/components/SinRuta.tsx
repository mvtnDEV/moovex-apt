import { router } from "expo-router";
import { View } from "react-native";
import { Button, Screen, T } from "./ui";

/** Se muestra cuando el conductor no tiene paradas: aún no hay pedidos en camino de su zona. */
export function SinRuta() {
  return (
    <Screen footer={<Button label="Volver al inicio" kind="secondary" onPress={() => router.replace("/")} />}>
      <View style={{ marginTop: 40 }}>
        <T v="title">Sin ruta asignada hoy</T>
        <T v="small" style={{ marginTop: 8 }}>
          La ruta aparece cuando el panel pone pedidos de tu zona en camino.
        </T>
      </View>
    </Screen>
  );
}
