# Moovex App: diseño

**Qué es:** app móvil de demostración (Expo / React Native) para bodega y conductores de Moovex. Usa datos de prueba y no se conecta a SendFlow ni a producción. El entregable principal son capturas de pantalla: 13 PNG sueltos más la misma versión dentro de un marco de iPhone.

**Tiene que superar a la app de SendFlow en:** un escaneo rápido y claro, y un diseño que se vea Moovex.

## Usuarios y pantallas

- Entrada: 1 Login (elegir Bodega o Conductor).
- Bodega: 2 Inicio del turno · 3 Escáner en lote · 4 Escáner con pack incompleto · 5 Escáner con alerta (duplicado o no encontrado) · 6 Revisar lote · 7 Lote recepcionado.
- Conductor: 8 Mi ruta · 9 Mapa de ruta · 10 Detalle de parada · 11 Entrega (foto, firma, nombre y RUT) · 12 Incidencia · 13 Cierre del día.

## Estilo: "Instrumento"

Fondo `#080c14` con grano, superficies `#0e1622` y `#18222f`, líneas finas. Un solo acento, lima `#a3e635`, que se usa solo para confirmar o para la acción principal. Los estados son puntos de color, con la misma paleta que moovex-demo. Instrument Sans para el texto e IBM Plex Mono para números y contadores. Botones grandes abajo, al alcance del pulgar. Sin emojis.

## Datos

`src/data/{types,mock,utils,geo}.ts` se copian de moovex-demo (semilla 42), así los pedidos y los códigos son idénticos a los del panel. La bodega suma un lote de ingreso generado con otra semilla, para no alterar los datos del panel. Cada bulto se etiqueta como `<qrCode>-<n>`.

## Escáner

`src/lib/scan.ts` es una función pura y testeada. Recibe un código y devuelve `ok | pack | duplicate | not_found | wrong_status`. En el celular usa `expo-camera` (`CameraView` con `onBarcodeScanned`), vibra al confirmar y deja 1,5 s de pausa con el mismo código. En el navegador muestra un visor simulado, y tocarlo simula el escaneo del siguiente bulto.

## Capturas

`expo export --platform web`, luego un servidor estático y después Playwright a 390×844 con @3x. Cada pantalla se abre con `?escena=<preset>`, que deja la app en el estado exacto. La salida va a `capturas/sueltas/*.png` y `capturas/marco/*.png`.

## Verificación

`tsc` sin errores, los tests de scan y route en verde, y las 13 capturas revisadas una por una.
