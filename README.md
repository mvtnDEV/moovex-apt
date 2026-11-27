# Moovex (SendFlow)

## Proyecto

Plataforma SaaS de gestión logística de última milla para PyMEs chilenas.

Proyecto APT de la asignatura Capstone, Ingeniería en Informática, Duoc UC, Sede San Joaquín.

## Equipo

| Integrante | Rol |
|---|---|
| Luis Lagos | Desarrollo |
| Marcelo Boetto | Calidad y pruebas |
| Gonzalo Díaz | Documentación y auditoría |

## Problema

Las pequeñas y medianas empresas que venden por Mercado Libre, Shopify y WooCommerce en la Región Metropolitana no tienen un punto único de control sobre sus despachos. No saben en qué estado está cada pedido, no cuentan con evidencia formal de entrega y facturan de forma manual. Esto provoca pedidos extraviados, reclamos de clientes y cobros lentos y propensos a error.

## Solución

Moovex reúne la operación en un solo panel y sigue cada pedido desde que ingresa hasta que se factura:

- Acceso por roles, donde cada tienda ve únicamente sus pedidos.
- Recepción de pedidos desde canales de venta, archivo CSV o formulario.
- Recepción en bodega con etiquetas y códigos QR.
- Aplicación móvil de bodega y conductor, con escaneo y evidencia de entrega con foto y firma.
- Seguimiento público para el cliente final.
- Facturación por tienda y zona geográfica, con cálculo de IVA y exportación.

## Objetivo

Desarrollar una plataforma SaaS de gestión logística de última milla que centralice el control de pedidos, las integraciones con comercio electrónico, la facturación y la evidencia de entrega para PyMEs chilenas de la Región Metropolitana.

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Aplicación web y API | Next.js 14, React 18, TypeScript, Tailwind CSS |
| Aplicación de bodega y conductor | Expo y React Native, instalable como aplicación web progresiva (PWA) |
| Mapas y rutas | Mapbox GL y Mapbox Directions |
| Base de datos | PostgreSQL en Supabase, Prisma ORM |
| Almacenamiento | Supabase Storage para las fotos de evidencia |
| Autenticación y seguridad | NextAuth 5, bcrypt, cifrado AES-256, firmas HMAC-SHA256 |
| Infraestructura | Vercel, con tareas programadas |

## Metodología

Desarrollo ágil e iterativo, basado en Scrum y Kanban, organizado en sprints semanales. Cada sprint recorre cinco etapas:

1. **Planificación:** priorización de requerimientos a partir de las necesidades de las tiendas y de la operación.
2. **Desarrollo:** implementación sobre el stack definido.
3. **Despliegue:** entrega continua desde GitHub hacia Vercel.
4. **Validación:** pruebas funcionales y automatizadas, y revisión de registros.
5. **Iteración:** corrección de errores y ajustes para el siguiente sprint.

El plan cubre 18 semanas: Fase 1 (semanas 1 a 4), Fase 2 (semanas 5 a 15) y Fase 3 (semanas 16 a 18).
