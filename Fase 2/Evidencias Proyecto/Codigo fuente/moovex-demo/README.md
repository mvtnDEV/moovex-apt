# Moovex: panel de operación

Panel web de logística de última milla: recepción de pedidos, etiquetas con QR, rutas por zona, evidencia de entrega, facturación y seguimiento público. Funciona con datos de prueba guardados en el navegador; no necesita base de datos.

## Requisitos

- Node 24 o superior.
- Google Chrome, solo para la prueba de punta a punta.

## Puesta en marcha

```bash
npm ci
npm run panel            # solo el panel: http://localhost:3000/login
```

Para ver el panel junto a la aplicación de bodega y conductor, la carpeta `moovex-app` debe estar al lado de esta:

```bash
npm ci --prefix ../moovex-app
npm run demo             # panel y app: http://localhost:3000/demo
npm run demo:rebuild     # vuelve a compilar después de cambiar código
```

La aplicación queda en `http://localhost:3000/app/` y se puede instalar en el celular como aplicación web (PWA). La instalación y el uso sin conexión requieren HTTPS o `localhost`.

Mapas: copiar `.env.example` como `.env.local` y completar el token público de Mapbox. Sin token o sin conexión se muestran mapas esquemáticos.

## Cuentas de demostración

| Rol | Correo | Clave |
|---|---|---|
| Administrador | admin@moovex.cl | admin123 |
| Tienda Aurora | tienda@aurora.cl | tienda123 |
| Distribuidora Central | tienda@central.cl | tienda123 |

`/reiniciar` deja el sistema vacío. Los pedidos se cargan por formulario o por CSV (Recepciones, Nuevo pedido, Importar CSV). Hay un archivo con 100 pedidos en `scripts/pedidos-100-demo.csv`.

## Recorrido

1. Recepciones: importar pedidos.
2. Pedidos: recepcionar, imprimir etiquetas y poner en camino.
3. Rutas: orden de visita por zona, trazado por calles y resumen de las cinco zonas.
4. Aplicación del conductor: entregar con foto, firma, nombre y RUT de quien recibe, o registrar una incidencia.
5. Ficha del pedido: evidencia de entrega y seguimiento público.
6. Facturación por tienda y zona, con IVA y exportación a Excel.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app` | Páginas del panel y seguimiento público |
| `src/components` | Componentes de interfaz y mapas |
| `src/contexts` | Sesión y estado de los pedidos |
| `src/lib` | Reglas de negocio y sus pruebas (`*.test.ts`) |
| `scripts` | Arranque de la demo y prueba de punta a punta |

La zona de cobro se calcula por la comuna de entrega: Colina y Padre Hurtado son Extra Urbana; Paine, Pirque, Til Til, Melipilla, Peñaflor, Isla de Maipo y Lampa son Rural; el resto es Urbana.

## Pruebas

```bash
npm test                 # pruebas unitarias (Vitest)
npx tsc --noEmit         # verificación de tipos
npm run lint
npm run demo:rebuild     # compilar, y en otra terminal:
npm run e2e              # prueba de punta a punta en Chrome
```
