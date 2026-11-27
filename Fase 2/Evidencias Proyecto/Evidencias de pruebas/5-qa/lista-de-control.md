# Lista de control de calidad

Última revisión: 27 de noviembre de 2026, sobre el panel y la aplicación web compilados.

Estados: **Aprobado** (verificado), **Pendiente** (aún no ejecutado).

| N.º | Verificación | Cómo se comprueba | Estado |
|---|---|---|---|
| 1 | Acceso por rol: una tienda no entra a Facturación | `npm run e2e` | Aprobado |
| 2 | Importar 100 pedidos por CSV sin rechazos | `npm run e2e` | Aprobado |
| 3 | Recepcionar y poner en camino | `npm run e2e` | Aprobado |
| 4 | Escaneo en lote: repetidos, desconocidos y paquetes incompletos | `scan.test.ts` | Aprobado |
| 5 | Orden de visita y rutas por zona | `rutas.test.ts`, `planificador.test.ts` | Aprobado |
| 6 | Rutas por calles con Mapbox en las cinco zonas | `trazado.test.ts` y recorrido manual | Aprobado |
| 7 | No se puede confirmar una entrega sin firma | `npm run e2e` | Aprobado |
| 8 | La entrega envía foto, firma, nombre y RUT | `npm run e2e`, `evidencia.test.ts` | Aprobado |
| 9 | Validación del RUT | `rut.test.ts` | Aprobado |
| 10 | El panel muestra la evidencia de entrega | `npm run e2e` | Aprobado |
| 11 | Facturación: zona por comuna e IVA 19 % | `billing.test.ts` | Aprobado |
| 12 | Exportar la facturación a Excel | `npm run e2e` | Aprobado |
| 13 | Aplicación instalable y disponible sin conexión | `npm run e2e`, `pwa.test.ts` | Aprobado |
| 14 | Verificación de tipos y linter sin errores | `tsc` y `npm run lint` | Aprobado |
| 15 | Cámara en un teléfono físico (Android y iOS) | Manual en dispositivo | Pendiente |
| 16 | Firma con el dedo en un teléfono físico | Manual en dispositivo | Pendiente |
| 17 | Instalar la PWA en un teléfono mediante HTTPS | Manual en dispositivo | Pendiente |
| 18 | Pruebas de integración con base de datos real | Plan de pruebas, casos PI-01 a PI-05 | Pendiente |
| 19 | Prueba de carga HTTP | Plan de pruebas, caso PR-02 | Pendiente |
| 20 | Escaneo de seguridad dinámico | Plan de pruebas, caso PS-09 | Pendiente |
| 21 | Dependencias sin vulnerabilidades altas ni críticas | `npm audit --omit=dev` | Pendiente: hay avisos abiertos |
