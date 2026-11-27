# Recorrido de punta a punta

## Prueba automatizada (27 de noviembre de 2026)

Se ejecuta con `npm run e2e` desde `moovex-demo`, en Google Chrome, sobre el panel compilado y la aplicación web. Usa 100 pedidos de prueba. El resultado completo está en [`automatizado/resumen.txt`](automatizado/resumen.txt).

| Captura | Paso verificado |
|---|---|
| [`01-app-ruta-del-conductor.png`](automatizado/01-app-ruta-del-conductor.png) | Tras importar y despachar 100 pedidos, el conductor ve su ruta en la aplicación |
| [`02-app-entrega-con-foto-y-firma.png`](automatizado/02-app-entrega-con-foto-y-firma.png) | Entrega con foto, nombre, RUT y firma. Sin firma no se puede confirmar |
| [`03-panel-evidencia-de-entrega.png`](automatizado/03-panel-evidencia-de-entrega.png) | El panel muestra la foto, la firma, quién recibió y su RUT |
| [`04-panel-facturacion.png`](automatizado/04-panel-facturacion.png) | Facturación y descarga de la [planilla Excel](automatizado/moovex_facturacion_11-2026.xlsx) con neto, IVA y total |
| [`05-app-sin-conexion.png`](automatizado/05-app-sin-conexion.png) | Con el servidor apagado, la aplicación abre desde la copia guardada |

La prueba también comprueba que una cuenta de tienda no tiene acceso a Facturación.

La foto de la entrega es una imagen de prueba; la captura con la cámara de un teléfono está pendiente en la [lista de control](../5-qa/lista-de-control.md).

## Recorrido del panel (12 de noviembre de 2026)

| Captura | Paso | Resultado verificado |
|---|---|---|
| `01-login.png` | Pantalla de acceso | Cuentas de demostración visibles |
| `02-inicio-vacio.png` | Entrada como administrador | El sistema parte vacío |
| `03-importar-csv-100.png` | Recepciones, Importar CSV | 100 aceptadas, 0 rechazadas |
| `04-inicio-mapa-de-calor.png` | Inicio | Mapa de calor y zonas con más pedidos |
| `05-pedidos-en-camino.png` | Recepcionar y poner en camino | Los 100 pedidos en camino |
| `06-ruta-de-una-zona.png` | Rutas | Ruta de una zona trazada por calles |
| `07-rutas-5-zonas.png` | Rutas por zona | Las cinco rutas por calles con Mapbox, 430 km en total |
| `08-registrar-entrega.png` | Ficha del pedido | Nombre de quien recibe y RUT |
| `09-facturacion-por-zona.png` | Facturación | Pedido de Colina facturado como Extra Urbana, con neto, IVA y total |
