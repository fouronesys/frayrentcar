# Fray Rent Car

Aplicación móvil nativa (iOS/Android), panel de administración web y backend API para Fray Rent Car (@fray_rentcar) en República Dominicana, con catálogo en USD, calendario de disponibilidad por vehículo, reservas prellenadas por WhatsApp y notificaciones push.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — ejecuta el servidor API
- `pnpm run typecheck` — validación completa de TypeScript en todo el monorepo
- `pnpm run build` — typecheck + compilación de todos los paquetes
- `pnpm --filter @workspace/api-spec run codegen` — regenera hooks de React Query y esquemas Zod desde OpenAPI
- `pnpm --filter @workspace/db run push` — sincroniza el esquema Drizzle con PostgreSQL (dev)
- `cd artifacts/api-server && ../../scripts/node_modules/.bin/tsx ./src/scripts/seed.ts` — precarga configuración de Fray Rent Car y fotos reales de la Honda CR-V en App Storage

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + pino structured logging
- Auth: Clerk (`@clerk/express`) con proxy `/api/__clerk` para rutas administrativas
- Storage: Replit App Storage (GCS) con URLs prefirmadas para fotos de flota y logo
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (desde `lib/api-spec/openapi.yaml`)
- Push notifications: Expo Push API (`https://exp.host/--/api/v2/push/send`)

## Where things live

- `lib/api-spec/openapi.yaml` — contrato único de la API (vehículos, disponibilidad, bloqueos, reservas, push, configuración y storage)
- `lib/db/src/schema/` — tablas Drizzle (`vehicles.ts`, `bookings.ts`, `push.ts`, `settings.ts`)
- `artifacts/api-server/src/routes/` — rutas Express por dominio (`vehicles.ts`, `bookings.ts`, `push.ts`, `settings.ts`, `admin.ts`, `storage.ts`)
- `artifacts/api-server/src/lib/` — utilidades de fechas, disponibilidad, WhatsApp, Expo Push, configuración y App Storage
- `artifacts/api-server/src/middlewares/auth.ts` — guard `requireAdminAuth` respaldado por Clerk
- `artifacts/api-server/src/scripts/seed.ts` — seed idempotente de Fray Rent Car y la Honda CR-V

## Architecture decisions

- **Reservas vía WhatsApp + control de disponibilidad en DB**: Las solicitudes crean un registro `pending` y devuelven un enlace `https://wa.me/...` prellenado; solo las reservas `confirmed`/`active` y los `vehicle_blocks` manuales bloquean fechas en el calendario.
- **Sin documentos de identidad en la app**: Licencia, pasaporte y pago se coordinan directamente por WhatsApp con el dueño, evitando almacenar PII sensible en servidores.
- **Precios exclusivamente en USD**: Todas las tarifas y totales estimados se almacenan y devuelven en USD.
- **Fotos en App Storage**: Todas las imágenes de vehículos y logo se persisten en GCS mediante URLs prefirmadas (protegidas con Clerk para subir, públicas para servir en `/api/storage/objects/*`).
- **Notificaciones push automáticas y masivas**: Al cambiar el estado de una reserva en el panel admin se envía automáticamente un push vía Expo Push API si el cliente registró token, y el historial queda guardado en `push_notifications`.

## Product

- Catálogo público de vehículos en USD con fotos reales y disponibilidad por calendario.
- Solicitud de reserva que genera código único (`FRAY-XXXX`) y abre WhatsApp del administrador con todos los datos prellenados.
- Panel administrativo protegido con Clerk para gestionar flota, bloqueos de fechas, estados de reservas, campañas push y configuración del negocio.

## User preferences

- Planificar y revisar cambios con calma antes de ejecutarlos.
- Validar compilación, registros y revisión visual tras cambios relevantes.
- Comentar commits de forma divertida y en español.

## Gotchas

- Regenerar `@workspace/api-zod` y `@workspace/api-client-react` (`pnpm --filter @workspace/api-spec run codegen`) después de cualquier cambio en `lib/api-spec/openapi.yaml`.
- En OpenAPI con Orval v8, evitar combinar parámetros de path y de query en la misma operación si provoca colisión de nombre `*Params` en `lib/api-zod`.
