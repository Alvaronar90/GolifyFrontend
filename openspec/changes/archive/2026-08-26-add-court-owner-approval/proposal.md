## Why

El backend ya implementó y archivó `add-court-owner-approval` (2026-08-26): registrarse como `DUENO_CANCHA` ya no habilita crear canchas de inmediato — requiere una solicitud aprobada por un `ADMIN`. El frontend hoy asume el comportamiento viejo (cualquier `DUENO_CANCHA` puede crear canchas apenas se registra) y necesita reflejar el nuevo flujo de solicitud/aprobación.

## What Changes

- `RegistroScreen` dispara automáticamente `POST /courts/owner-applications` (best-effort, mismo criterio que el paso de completar perfil) cuando el rol elegido es `DUENO_CANCHA`.
- `MyCourtsScreen` consulta primero el estado de la solicitud propia y bifurca: sin solicitud → botón de envío manual; `PENDIENTE` → mensaje de espera; `RECHAZADO` → mensaje + botón de reenvío; `APROBADO` → el panel de gestión de canchas de siempre, sin cambios.
- Nueva pantalla de administración `CourtOwnerApplicationsAdminScreen`: lista solicitudes pendientes con nombre/foto del solicitante y botones Aprobar/Rechazar, accesible solo para `ADMIN` desde el perfil (mismo patrón que "Administrar suscripciones").

## Capabilities

### New Capabilities
(ninguna — extiende la capability `courts` ya existente)

### Modified Capabilities
- `courts`: nuevos requirements de frontend — solicitud de aprobación como dueño de cancha (envío, consulta propia) y administración de solicitudes (listado, aprobar, rechazar); el requirement existente de registro de cancha pasa a depender del nuevo estado de aprobación.

## Impact

- **Frontend:** `src/courts/` (`api/types.ts`, `api/courtsApi.ts`, `hooks/`, `MyCourtsScreen.tsx`, nueva `CourtOwnerApplicationsAdminScreen.tsx`), `src/identity/RegistroScreen.tsx` (paso 4 best-effort), `src/players/ProfileStack.tsx` + `MyProfileScreen.tsx` (nuevo botón/ruta ADMIN).

## Contrato de Backend consumido

Change-id del backend: `add-court-owner-approval` (archivado 2026-08-26, `F:\Golify\BackendGolify\openspec\changes\archive\2026-08-26-add-court-owner-approval\design.md`, sección `## Contrato de API`).

### `POST /courts/owner-applications` — rol `DUENO_CANCHA`
Sin body. Response `201` con `{ estado: 'PENDIENTE', creadoEn: string }`. `409` si ya existe una solicitud `PENDIENTE`/`APROBADO`.

### `GET /courts/owner-applications/me` — rol `DUENO_CANCHA`
Response `200` con `{ estado, creadoEn }`. `404` si nunca envió una solicitud.

### `GET /courts/owner-applications?estado=` — rol `ADMIN`
`estado` obligatorio. Response `200` con una lista de `{ usuarioId, estado, creadoEn, nombre, fotoUrl }`.

### `POST /courts/owner-applications/{usuarioId}/approve` y `.../reject` — rol `ADMIN`
Response `204`, idempotentes. `404` si no existe solicitud para ese `usuarioId`.

### `POST /courts` — contrato existente, nuevos `403` posibles
Sin solicitud enviada / `PENDIENTE` / `RECHAZADO`, cada uno con mensaje distinto.
