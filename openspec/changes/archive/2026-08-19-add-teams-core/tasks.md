## 1. API y tipos de `teams`

- [x] 1.1 Crear `src/teams/api/types.ts`: `Team { id, capitanId, capitanNombre, capitanFotoUrl, nombre, descripcion, ciudad, departamento, estado: 'ACTIVO'|'DISUELTO', visibleEnBusqueda, creadoEn, actualizadoEn }`, `TeamMember { usuarioId, nombre, fotoUrl, rol: 'CAPITAN'|'MIEMBRO' }`, `TeamDetail { equipo: Team, miembros: TeamMember[] }`, `MyTeam { equipo: Team, relacion: 'CAPITAN'|'MIEMBRO' }`, `TeamFormRequest`, `TeamsPage`
- [x] 1.2 Crear `src/teams/api/teamsApi.ts`: `crearEquipo(datos)` (`POST /teams`), `buscarEquipos({ciudad?, cursor?, limit?})` (`GET /teams`), `obtenerEquipo(id)` (`GET /teams/{id}`), `obtenerMisEquipos()` (`GET /teams/mine`), `editarEquipo(id, datos)` (`PUT /teams/{id}`), `salirDeEquipo(id)` (`POST /teams/{id}/leave`), `expulsarMiembro(id, usuarioId)` (`DELETE /teams/{id}/members/{usuarioId}`), `disolverEquipo(id)` (`POST /teams/{id}/disband`)

## 2. Extensión de `invitations` (Modified Capability)

- [x] 2.1 Ampliar `src/invitations/api/types.ts`: `Invitation.tipoObjetivo` de `'ENCUENTRO'` a `'ENCUENTRO' | 'EQUIPO'`
- [x] 2.2 `InvitationsInboxScreen`: agregar el caso `EQUIPO` al switch de `irAlObjetivo` (D1 de add-invitations-core), navegando al detalle del equipo
- [x] 2.3 Crear `src/teams/TeamInvitationsScreen.tsx` (D3 de design.md, análogo a `SentInvitationsScreen` de `matches` pero para equipos): lista de invitaciones enviadas de un equipo (`tipoObjetivo: "EQUIPO"`), formulario para enviar una nueva, cancelar pendientes; maneja `409` de receptor-ya-miembro, duplicada, y equipo disuelto como mensajes distintos

## 3. Hooks

- [x] 3.1 `useTeamsSearch(ciudad?)` — `useInfiniteQuery`, key `['teams', 'search', ciudad]`, mismo patrón de cursor que `useCourtsSearch`
- [x] 3.2 `useTeam(id)` — `useQuery`, key `['teams', id]`, 404 como estado de dato `{ disponible, equipo }` (mismo patrón que `useCourt`/`useBooking`/`useMatch`)
- [x] 3.3 `useMyTeams()` — `useQuery` simple (no pagina), key `['teams', 'mine']`
- [x] 3.4 `useCreateTeam()` — `useMutation`, invalida `['teams', 'mine']` al éxito
- [x] 3.5 `useUpdateTeam(id)` — `useMutation`, invalida `['teams', id]` y `['teams', 'mine']` al éxito
- [x] 3.6 `useLeaveTeam(id)` / `useExpelMember(id)` / `useDisbandTeam(id)` — `useMutation`, invalidan `['teams', id]` y `['teams', 'mine']` al éxito (D4: sin optimistic update)

## 4. Búsqueda, creación y detalle

- [x] 4.1 Crear `src/teams/TeamsSearchScreen.tsx`: filtro opcional de ciudad (reutiliza `CIUDADES_DISPONIBLES` de `courts`), lista paginada con "cargar más", estado vacío, error de red con reintento; botón "Crear equipo" visible solo si `useMySubscription()` indica Premium activo (D1)
- [x] 4.2 Crear `src/teams/TeamFormScreen.tsx` (recibe `teamId?` por route param, D2, mismo patrón que `CourtFormScreen`): nombre/ciudad/departamento obligatorios validados en cliente, descripción opcional, precarga en modo edición
- [x] 4.3 Conectar `TeamFormScreen` a `useCreateTeam`/`useUpdateTeam` según haya o no `teamId`; `403` del backend como red de seguridad con mensaje explicando que se necesita Premium
- [x] 4.4 Crear `src/teams/TeamDetailScreen.tsx`: datos del equipo, capitán (nombre/foto con estado por defecto, navegable a `PlayerProfileScreen`), roster completo con rol de cada miembro (mismo tratamiento, navegables), estado "equipo no disponible" para 404, error de red con reintento

## 5. Roster y disolución

- [x] 5.1 Acción "Salir" en `TeamDetailScreen` (miembro no capitán, equipo `ACTIVO`) conectada a `useLeaveTeam`
- [x] 5.2 Acción "Expulsar" por miembro (capitán, no puede expulsarse a sí mismo) conectada a `useExpelMember`
- [x] 5.3 Acción "Editar" (capitán, equipo `ACTIVO`) navegando a `TeamFormScreen` con `teamId`
- [x] 5.4 Acción "Disolver equipo" (capitán) con confirmación inline previa (mismo patrón que `BookingDetailScreen`/`MatchDetailScreen` — sin Dialog/Portal), conectada a `useDisbandTeam`; `409` (ya disuelto) refleja el estado real
- [x] 5.5 Acción "Invitar miembros" (capitán, equipo `ACTIVO`) navegando a `TeamInvitationsScreen`

## 6. Mis equipos

- [x] 6.1 Crear `src/teams/MyTeamsScreen.tsx`: lista de `useMyTeams`, indicando la relación propia (`relacion`) en cada ítem, estado vacío, error de red con reintento, cada ítem navega a `TeamDetailScreen`

## 7. Navegación e integración

- [x] 7.1 Crear `src/teams/TeamsStack.tsx` (native stack): rutas `TeamsHome` (→ `TeamsSearchScreen`), `TeamDetail`, `TeamForm`, `MyTeams`, `TeamInvitations`
- [x] 7.2 Actualizar `MainTabs.tsx` para que la tab "Equipos" renderice `TeamsStack` en vez de `PlaceholderScreen`
- [x] 7.3 Actualizar `src/teams/index.ts` para exportar lo que corresponda del módulo

## 8. Tests

- [x] 8.1 Tests de `TeamsSearchScreen`: con filtro, cargar más, estado vacío, error de red, botón "Crear equipo" visible solo con Premium
- [x] 8.2 Tests de `TeamFormScreen`: creación exitosa, validación sin nombre/ciudad, edición precargada, 403 como red de seguridad, error de red
- [x] 8.3 Tests de `TeamDetailScreen`: roster completo, miembro sin perfil completado, equipo disuelto sin acciones de gestión, 404, error de red; salir (miembro), capitán sin opción de salir; expulsar (capitán), miembro sin opción de expulsar
- [x] 8.4 Tests de disolución: confirmación previa, éxito, 409 ya disuelto
- [x] 8.5 Tests de `MyTeamsScreen`: con equipos de ambas relaciones, estado vacío, error de red
- [x] 8.6 Tests de `TeamInvitationsScreen`: envío exitoso, 409 receptor ya miembro, 409 duplicada, 409 equipo disuelto, cancelar, error de red
- [x] 8.7 Test de `InvitationsInboxScreen`: una invitación `EQUIPO` navega al detalle del equipo, no al de un encuentro
- [x] 8.8 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
