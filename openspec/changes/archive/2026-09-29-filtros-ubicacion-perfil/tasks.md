## 1. Filtros como select

- [x] 1.1 Crear `AppSelect` (`src/shared/components/Select.tsx`): campo de solo lectura con la
      opción elegida completa + diálogo (`AppModal`) con `RadioButton.Item` por opción; testIDs
      `<testID>` y `<testID>-opcion-<value>`.
- [x] 1.2 Reemplazar `SegmentedButtons` por `AppSelect` en los filtros de `MatchesSearchScreen`,
      `AdminTeamsScreen`, `AdminTournamentsScreen`, `InvitationsInboxScreen`,
      `NotificationsInboxScreen` y `CalendarioDisponibilidad` (mes con nombre completo + año).
- [x] 1.3 Ajustar los tests de esas pantallas para abrir el select antes de elegir la opción.

## 2. Ubicación en buscadores

- [x] 2.1 `UbicacionSelect`: prop opcional `permitirTodos` (opción "Todos" en cada menú, valor
      `null`; muestra "Todos" sin selección).
- [x] 2.2 Hook `useUbicacionFiltro` (`src/players/hooks`): ubicación vigente = elegida por el
      usuario o, si no eligió, la del perfil; nombres de catálogo para los filtros de texto; `listo`
      mientras el perfil se resuelve (sin `useEffect`).
- [x] 2.3 `useTeamsSearch`/`useTournamentsSearch`: opción `enabled`.
- [x] 2.4 `TeamsSearchScreen` y `TournamentsSearchScreen`: reemplazar el filtro "Ciudad" por
      `UbicacionSelect permitirTodos`; `TeamsSearchScreen` envía `ciudad` + `departamento`,
      `TournamentsSearchScreen` solo `ciudad`.
- [x] 2.5 `CourtsSearchScreen`: preselección desde el perfil.

## 3. Ubicación en formularios

- [x] 3.1 Hook `useUbicacionFormulario`: al crear, ubicación del perfil; al editar, ids deducidos
      del catálogo a partir del texto guardado; `texto` con los nombres del catálogo o `null`.
- [x] 3.2 `TeamFormScreen` y `TournamentFormScreen`: `UbicacionSelect` en lugar del selector de
      ciudad, validación "Elegí el departamento y el municipio.".
- [x] 3.3 Eliminar `src/shared/catalog.ts` (`CIUDADES_DISPONIBLES`), que quedó sin uso.

## 4. Tests

- [x] 4.1 `UbicacionSelect.test.tsx`: sin `permitirTodos` no hay "Todos"; "Todos" en departamento
      limpia ambos niveles; "Todos" en municipio conserva el departamento.
- [x] 4.2 Búsquedas de equipos/torneos: primera consulta ya filtrada por la ubicación del perfil
      (una sola llamada), perfil sin ubicación busca sin filtro, "Todos" quita el filtro.
- [x] 4.3 Búsqueda de canchas: con sesión y perfil, busca el municipio del perfil sin interacción.
- [x] 4.4 Formularios de equipo/torneo: preselección del perfil, cambio de ubicación, edición
      precarga la ubicación guardada, envío bloqueado sin ubicación.
- [x] 4.5 Suite completa: 406/407 — la única falla (`RootNavigator.test.tsx`, campana de
      notificaciones) ya fallaba antes de este change.
