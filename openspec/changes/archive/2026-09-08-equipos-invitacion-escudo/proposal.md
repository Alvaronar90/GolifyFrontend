## Why

El backend ya implementó y archivó `equipos-invitacion-escudo` (2026-09-08): los equipos ganan una
`categoria` obligatoria al crearse, la búsqueda pública gana filtros de `departamento`/`categoria`/
`nombre`, `JUGADOR_BASICO` pierde acceso a esa búsqueda pública (403, conserva "mis equipos" y el
detalle por id), y el capitán puede subir un escudo (`POST /teams/{id}/escudo`). El frontend hoy
asume el contrato viejo (sin categoría, sin escudo, búsqueda visible para todos los roles) y
necesita reflejar el nuevo comportamiento.

## What Changes

- `TeamFormScreen` (crear/editar) agrega un selector de `categoria` (`ENTRENAMIENTO`/`RECREATIVO`/
  `COMPETITIVO`), obligatorio.
- `TeamsSearchScreen` agrega filtros de `categoria` y búsqueda por `nombre` (el filtro de
  `departamento` no gana un control propio: el catálogo de ciudades de este repo,
  `CIUDADES_DISPONIBLES`, todavía mapea una ciudad a un único departamento, así que el filtro de
  ciudad ya lo determina).
- Nueva `TeamsHomeScreen` bifurca la tab "Equipos" por rol (mismo patrón que `CourtsHomeScreen`):
  `JUGADOR_BASICO` ve directamente "mis equipos"; cualquier otro rol ve la búsqueda pública.
- `TeamDetailScreen` muestra la categoría del equipo, el escudo (o un ícono por defecto), y — solo
  para el capitán de un equipo `ACTIVO` — la acción "Cambiar escudo" (mismo flujo de
  `expo-image-picker` que la foto de perfil de `players`).
- `MyTeamsScreen` y `TeamsSearchScreen` muestran el escudo del equipo donde ya mostraban su nombre.

## Capabilities

### New Capabilities
(ninguna — extiende la capability `teams` ya existente)

### Modified Capabilities
- `teams`: la creación exige `categoria`; la búsqueda gana filtros nuevos y deja de estar
  disponible para `JUGADOR_BASICO`; nuevo requirement de subida de escudo.

## Impact

- **Frontend:** `src/teams/` (`api/types.ts`, `api/teamsApi.ts`, `hooks/`, `TeamFormScreen.tsx`,
  `TeamsSearchScreen.tsx`, `TeamDetailScreen.tsx`, `MyTeamsScreen.tsx`, nueva `TeamsHomeScreen.tsx`,
  `TeamsStack.tsx`).
- **Backend:** ninguno — ver el change hermano ya archivado.

## Contrato de Backend consumido

Change-id del backend: `equipos-invitacion-escudo` (archivado 2026-09-08,
`F:\Golify\BackendGolify\openspec\changes\archive\2026-09-08-equipos-invitacion-escudo\design.md`,
sección `## Contrato de API`).

### `POST /teams` (MODIFICADO) — agrega `categoria` obligatoria
Request agrega `categoria` ∈ `ENTRENAMIENTO|RECREATIVO|COMPETITIVO`. Response agrega `categoria` y
`escudoUrl` (`null` inicialmente). `400` si falta `categoria`.

### `GET /teams?ciudad=&departamento=&categoria=&nombre=` (MODIFICADO)
Todos los parámetros opcionales y combinables. Rol: cualquiera **excepto** `JUGADOR_BASICO`
(`403`). `GET /teams/mine` y `GET /teams/{id}` siguen disponibles para ese rol sin cambios.

### `POST /teams/{id}/escudo` (NUEVO)
- Rol: capitán del equipo `{id}`.
- Request: `multipart/form-data`, campo `archivo` (`image/jpeg|png|webp`, mismo límite de tamaño
  que la foto de perfil).
- `200` → equipo actualizado con el nuevo `escudoUrl`.
- `400` — formato o tamaño inválido. `403` — no es el capitán. `404` — equipo inexistente.
  `409` — equipo `DISUELTO`.
