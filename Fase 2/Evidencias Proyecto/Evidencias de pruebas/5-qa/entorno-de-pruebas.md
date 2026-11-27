# Entorno de pruebas

Las pruebas se ejecutan en un entorno separado de producción, con datos inventados que viven en el navegador. No usa base de datos ni credenciales reales.

## Preparación

| Elemento | Valor |
|---|---|
| Node | 24 o superior |
| Navegador | Google Chrome |
| Datos | `4-datos-de-prueba/pedidos-100-demo.csv` |
| Dirección | `http://localhost:3000/demo` (panel y aplicación) |
| Mapas | Token público de Mapbox en `.env.local` (opcional) |

```bash
cd "Fase 2/Evidencias Proyecto/Codigo fuente/moovex-demo"
npm ci
npm ci --prefix ../moovex-app
npm run demo
```

## Antes de cada ronda

1. Abrir `/reiniciar` para dejar el sistema vacío.
2. Importar el CSV de prueba desde Recepciones.

## Criterios para dar una versión por buena

- Pruebas unitarias del panel y de la aplicación aprobadas.
- Verificación de tipos y linter sin errores.
- Prueba de punta a punta (`npm run e2e`) aprobada.
- Los puntos de la [lista de control](lista-de-control.md) que apliquen al cambio, revisados.

## Pruebas en un teléfono

La cámara, la instalación como aplicación y el uso sin conexión requieren HTTPS fuera de `localhost`. Para probar en un teléfono se necesita publicar la aplicación en una dirección con HTTPS o usar la aplicación de Expo (`npm start` en `moovex-app`).
