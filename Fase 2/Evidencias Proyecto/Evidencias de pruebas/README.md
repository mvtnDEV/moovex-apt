# Evidencias de pruebas y calidad

Corresponden al panel (`moovex-demo`) y a la aplicación (`moovex-app`) de la carpeta [Código fuente](../Codigo%20fuente), con datos de prueba.

| Carpeta | Qué contiene |
|---|---|
| [`1-pruebas-automaticas`](1-pruebas-automaticas) | Salida de Vitest del panel (109 pruebas) y de la aplicación (52 pruebas), con el [detalle por módulo](1-pruebas-automaticas/pruebas-por-modulo.md) |
| [`2-recorrido-e2e`](2-recorrido-e2e) | [Recorrido de punta a punta](2-recorrido-e2e/recorrido.md): capturas y resultado de la prueba automatizada |
| [`3-seguridad`](3-seguridad) | Resumen de la auditoría de seguridad de la plataforma |
| [`4-datos-de-prueba`](4-datos-de-prueba) | Archivo CSV con 100 pedidos inventados |
| [`5-qa`](5-qa) | [Lista de control de calidad](5-qa/lista-de-control.md) y [entorno de pruebas](5-qa/entorno-de-pruebas.md) |

## Cómo repetir las pruebas

```bash
cd "../Codigo fuente/moovex-app"
npm ci
npm run typecheck
npm test

cd ../moovex-demo
npm ci
npm run lint
npx tsc --noEmit
npm test
npm run demo:rebuild     # compila y levanta la demo; detener con Ctrl+C
npm run e2e              # prueba de punta a punta en Chrome
```

El plan de pruebas de la plataforma (59 pruebas de facturación, pedidos, seguridad y rendimiento) está en [Anexos/Pruebas](../Evidencias%20de%20documentacion/Anexos/Pruebas).
