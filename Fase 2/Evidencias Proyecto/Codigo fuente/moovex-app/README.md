# Moovex: aplicación de bodega y conductor

Aplicación móvil hecha con Expo y React Native. También se exporta como aplicación web instalable (PWA).

## Funciones

**Bodega:** escaneo de bultos en lote con la cámara, aviso de bultos repetidos, desconocidos o paquetes incompletos, revisión y recepción del lote.

**Conductor:** ruta del día en orden de visita, mapa, detalle de cada parada, entrega con foto, firma, nombre y RUT de quien recibe, registro de incidencias y cierre del día.

La aplicación comparte los pedidos con el panel (`moovex-demo`) cuando ambos se sirven desde la misma dirección.

## Puesta en marcha

Requiere Node 24 o superior.

```bash
npm ci
npm start                # Expo: abrir en el celular o en el navegador
```

Para usarla junto al panel, desde `moovex-demo` ejecutar `npm run demo`.

Mapas: copiar `.env.example` como `.env.local` y completar el token público de Mapbox.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app` | Pantallas (expo-router) |
| `src/components` | Componentes, cámara y firma |
| `src/lib` | Reglas de escaneo, ruta, RUT, firma y sincronización, con sus pruebas |
| `src/state` | Estado de la sesión y de la ruta |
| `public` | Manifiesto, iconos y service worker de la PWA |

## Pruebas

```bash
npm test
npm run typecheck
```
