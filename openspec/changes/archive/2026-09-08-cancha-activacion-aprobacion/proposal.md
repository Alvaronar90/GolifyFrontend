## Why

El backend ya implementó y archivó `cancha-activacion-aprobacion` (2026-09-08): una cancha nace
`INACTIVA`, el dueño ya no puede activarla directamente (`PATCH /courts/{id}/estado` con `ACTIVA`
responde `409` para el dueño), y activarla exige una solicitud aprobada por un `ADMIN`. También se
agregó horario de atención opcional por día de la semana al registrar/editar, y un buscador
administrativo de canchas por nombre. El frontend hoy asume el comportamiento viejo (botón directo
de "activar", sin horario, sin buscador admin) y necesita reflejar el nuevo contrato.

Esta es una segunda vuelta de aprobación distinta a la ya existente: `add-court-owner-approval`
(archivado) aprueba **al dueño** para poder registrar canchas. Este change aprueba **cada cancha
individual** antes de que sea reservable.

## What Changes

- `CourtFormScreen` (registro/edición) agrega un editor de horario de atención por día de la
  semana; tras registrar, muestra "cancha creada, pendiente de activación" en vez de darla por
  operativa de inmediato.
- `MyCourtsScreen` reemplaza el botón directo de "activar" (para canchas `INACTIVA`) por
  "solicitar activación" (`POST /courts/{id}/activation-requests`), mostrando el estado de la
  solicitud más reciente (`GET /courts/{id}/activation-requests/me`): sin solicitud → botón de
  envío; `PENDIENTE` → "en revisión"; `RECHAZADO` → "reenviar solicitud". El botón de "desactivar"
  para canchas `ACTIVA` no cambia.
- `CourtDetailScreen` muestra el horario de atención cuando está definido.
- Nueva pantalla de administración `CourtActivationRequestsAdminScreen`: lista solicitudes de
  activación pendientes con el nombre de la cancha y de su dueño, con botones Aprobar/Rechazar —
  mismo patrón que `CourtOwnerApplicationsAdminScreen`.
- Nueva pantalla de administración `CourtsAdminSearchScreen`: busca canchas por nombre
  (`GET /courts?nombre=`), muestra canchas en cualquier estado, y permite activar/desactivar
  directamente (el `ADMIN` no pasa por la solicitud).

## Capabilities

### New Capabilities
(ninguna — extiende la capability `courts` ya existente)

### Modified Capabilities
- `courts`: nuevos requirements de frontend — solicitud de activación de cancha (envío, consulta
  propia), administración de solicitudes de activación (listado, aprobar, rechazar), horario de
  atención (registro/edición/detalle), y búsqueda administrativa por nombre; los requirements
  existentes de registro y de activar/desactivar cancha propia cambian de comportamiento.

## Impact

- **Frontend:** `src/courts/` (`api/types.ts`, `api/courtsApi.ts`, `hooks/`, `CourtFormScreen.tsx`,
  `MyCourtsScreen.tsx`, `CourtDetailScreen.tsx`, nuevas `CourtActivationRequestsAdminScreen.tsx` y
  `CourtsAdminSearchScreen.tsx`, nuevo `components/HorarioAtencionEditor.tsx`),
  `src/players/ProfileStack.tsx` + `MyProfileScreen.tsx` (dos botones/rutas `ADMIN` nuevos).

## Contrato de Backend consumido

Change-id del backend: `cancha-activacion-aprobacion` (archivado 2026-09-08,
`F:\Golify\BackendGolify\openspec\changes\archive\2026-09-08-cancha-activacion-aprobacion\design.md`,
sección `## Contrato de API`).

### `POST /courts` (MODIFICADO) — agrega `horarioAtencion` opcional
Request agrega `horarioAtencion: [{ diaSemana, horaInicio, horaFin }]` (opcional, lista vacía u
omitida = sin horario). Response agrega el mismo array resuelto y `estado` ahora nace `"INACTIVA"`.
`400` nuevo si algún rango tiene `horaInicio >= horaFin`.

### `PATCH /courts/{id}/estado` (MODIFICADO) — nuevo `409` para el dueño
Mismo contrato; `409` nuevo si el llamante es el dueño (no `ADMIN`) y pide `ACTIVA` sobre una cancha
`INACTIVA`.

### `POST /courts/{id}/activation-requests` (NUEVO) — rol `DUENO_CANCHA`, dueño de la cancha
Sin body. `201` → `{ id, canchaId, estado: "PENDIENTE", creadoEn }`. `403` si no es el dueño. `409`
si la cancha ya está `ACTIVA` o ya existe una `PENDIENTE`. `404` si la cancha no existe.

### `GET /courts/{id}/activation-requests/me` (NUEVO) — rol `DUENO_CANCHA`, dueño de la cancha
`200` → la solicitud más reciente `{ id, canchaId, estado, creadoEn, actualizadoEn }`. `404` si
nunca se envió una solicitud para esa cancha. `403` si no es el dueño.

### `GET /courts/activation-requests?estado=` (NUEVO) — rol `ADMIN`
`estado` obligatorio. `200` → página de `{ id, canchaId, canchaNombre, duenoUsuarioId, duenoNombre,
estado, creadoEn }`.

### `POST /courts/activation-requests/{id}/approve` y `.../reject` (NUEVO) — rol `ADMIN`
Sin body. `204` en ambos casos, idempotentes. `404` si la solicitud no existe.

### `GET /courts?nombre=` (NUEVO, extiende `GET /courts`) — rol `ADMIN`
Con `nombre` y rol `ADMIN`, `municipioId` deja de ser obligatorio y devuelve canchas de cualquier
estado cuyo nombre coincida parcialmente. Mismo shape de `CourtsPage` ya existente.
