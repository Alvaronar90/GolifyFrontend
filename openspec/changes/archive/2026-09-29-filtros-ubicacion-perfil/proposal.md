## Why

Los buscadores y formularios de equipos y torneos elegían la ciudad desde una lista fija local
(`CIUDADES_DISPONIBLES`, una sola opción: Pasto/Nariño) mostrada como barra de botones, distinta del
selector departamento → municipio que ya usan el perfil, el registro y las canchas. Además, cada
buscador arrancaba sin ubicación, obligando al usuario a elegir cada vez la misma ubicación que ya
tiene guardada en su perfil.

Aparte, las barras de filtros (`SegmentedButtons`) recortaban las etiquetas en pantallas angostas
(ej. "Capitán desactivado", estados de torneo, meses abreviados del calendario de disponibilidad).

## Contrato de Backend consumido

Sin endpoints ni DTOs nuevos: el change solo reutiliza contratos ya archivados en el backend.
- `GET /players/me` (change-id `integrate-registration-player-onboarding`): `departamentoId`,
  `departamentoNombre`, `municipioId`, `municipioNombre` del perfil — fuente de la preselección.
- `GET /locations/departments` y `GET /locations/departments/{id}/municipalities` (change-id
  `integrate-courts-locations-catalog`): catálogo de `UbicacionSelect`.
- `GET /teams?ciudad=&departamento=&categoria=&nombre=` y `POST`/`PUT /teams` (change-id
  `equipos-invitacion-escudo`): `ciudad`/`departamento` siguen siendo texto; el backend filtra por
  igualdad exacta (`e.ciudad = :ciudad`). Se envía el `descripcion` del catálogo, que coincide en
  mayúsculas/tildes con los valores ya guardados ("Pasto", "Nariño" — seed `V15__locations_init.sql`).
- `GET /tournaments?ciudad=&categoria=&nombre=` y `POST`/`PUT /tournaments`: mismo criterio, pero la
  búsqueda **solo** acepta `ciudad` (no `departamento`).
- `GET /courts?municipioId=`: sin cambios.

## What Changes

- Nuevo componente `AppSelect` (`src/shared/components/Select.tsx`): campo de solo lectura con la
  opción elegida completa + diálogo con la lista de opciones. Reemplaza a `SegmentedButtons` en
  todos los filtros (búsqueda de encuentros, equipos y torneos; listados admin de equipos y torneos;
  bandejas de invitaciones y notificaciones; mes/año del calendario de disponibilidad, ahora con
  nombres de mes completos).
- `UbicacionSelect` gana la prop opcional `permitirTodos`: agrega "Todos" al inicio de cada menú
  (deja el nivel en `null`) y muestra "Todos" cuando no hay selección. Los formularios no la usan.
- El filtro "Ciudad" de las búsquedas de equipos y torneos se reemplaza por `UbicacionSelect`
  (departamento + municipio), igual que en el perfil.
- Las búsquedas de equipos, torneos y canchas arrancan con la ubicación del perfil
  preseleccionada (hook `useUbicacionFiltro`). La primera consulta espera a que se resuelva el
  perfil, para no mostrar un resultado sin filtrar que enseguida se reemplaza.
- Los formularios de crear/editar equipo y torneo reemplazan el selector de ciudad por
  `UbicacionSelect` (hook `useUbicacionFormulario`): al crear se preselecciona la ubicación del
  perfil; al editar se deduce del catálogo a partir del texto guardado. Departamento y municipio
  pasan a ser obligatorios con mensaje propio.
- `src/shared/catalog.ts` (`CIUDADES_DISPONIBLES`) queda sin uso.

## Fuera de alcance

- **Búsqueda de encuentros**: `GET /matches` no acepta ningún filtro de ubicación (solo `fecha`,
  `nivel`, `genero`). Preseleccionar la ubicación ahí requiere un change previo en backend
  (BLOQUEANTE); hoy la pantalla no tiene selector de ubicación.
- **Torneos por departamento**: elegir solo departamento (municipio "Todos") no restringe la
  búsqueda de torneos, porque `GET /tournaments` no filtra por `departamento`.
- Listados admin: no tienen filtro de ubicación.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `teams`: "Creación de equipo por jugador Premium" y "Búsqueda de equipos visibles".
- `tournaments`: "Creación de torneo por jugador Premium" y "Búsqueda de torneos".
- `courts`: "Búsqueda de canchas por municipio".

## Impact

- Nuevos: `src/shared/components/Select.tsx`, `src/players/hooks/useUbicacionFiltro.ts`,
  `src/players/hooks/useUbicacionFormulario.ts`.
- Modificados: `src/locations/components/UbicacionSelect.tsx`; `TeamsSearchScreen`,
  `TournamentsSearchScreen`, `CourtsSearchScreen`, `TeamFormScreen`, `TournamentFormScreen`;
  `useTeamsSearch`/`useTournamentsSearch` (opción `enabled`); filtros de `MatchesSearchScreen`,
  `AdminTeamsScreen`, `AdminTournamentsScreen`, `InvitationsInboxScreen`,
  `NotificationsInboxScreen`, `CalendarioDisponibilidad`, y sus tests.
