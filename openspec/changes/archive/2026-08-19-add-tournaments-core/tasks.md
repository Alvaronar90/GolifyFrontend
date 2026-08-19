## 1. API y tipos de `tournaments`

- [x] 1.1 Crear `src/tournaments/api/types.ts`: `Tournament { id, organizadorId, organizadorNombre, organizadorFotoUrl, nombre, descripcion, ciudad, departamento, fechaInicio, cupoMaximoEquipos, estado: 'ABIERTO'|'SUSPENDIDO'|'CANCELADO'|'EN_CURSO'|'FINALIZADO', equiposInscritos }`, `InscribedTeam { equipoId, nombre, capitanId, capitanNombre, capitanFotoUrl, inscritoEn }`, `TournamentDetail extends Tournament { equipos: InscribedTeam[] }`, `TournamentFormRequest`, `TournamentsPage`
- [x] 1.2 Crear `src/tournaments/api/tournamentsApi.ts`: `crearTorneo(datos)` (`POST /tournaments`), `buscarTorneos({ciudad?, cursor?, limit?})` (`GET /tournaments`), `obtenerTorneo(id)` (`GET /tournaments/{id}`), `obtenerMisTorneos()` (`GET /tournaments/mine`), `editarTorneo(id, datos)` (`PUT /tournaments/{id}`), `cancelarTorneo(id)` (`POST /tournaments/{id}/cancel`), `retirarEquipo(id, equipoId)` (`DELETE /tournaments/{id}/teams/{equipoId}`)

## 2. Extensión de `invitations` (Modified Capability)

- [x] 2.1 Ampliar `src/invitations/api/types.ts`: `Invitation.tipoObjetivo` a `'ENCUENTRO' | 'EQUIPO' | 'TORNEO'`; `AcceptInvitationRequest { equipoId?: string }`
- [x] 2.2 Ampliar `src/invitations/api/invitationsApi.ts`: `aceptarInvitacion(id, datos?)` acepta un body opcional `{equipoId}`
- [x] 2.3 Ampliar `src/invitations/hooks/useAcceptInvitation.ts` para recibir `{id, equipoId?}` en `mutate`
- [x] 2.4 Crear `src/invitations/SentInvitationsPanel.tsx` (D1 de design.md): componente presentacional `{tipoObjetivo, objetivoId, tituloForm, textoVacio, mensajeError}` con la lista+formulario+cancelar ya existente
- [x] 2.5 Refactorizar `src/matches/SentInvitationsScreen.tsx` para renderizar `SentInvitationsPanel` con `tipoObjetivo="ENCUENTRO"` — mismos testIDs, sin cambio de comportamiento
- [x] 2.6 Refactorizar `src/teams/TeamInvitationsScreen.tsx` para renderizar `SentInvitationsPanel` con `tipoObjetivo="EQUIPO"` — mismos testIDs, sin cambio de comportamiento
- [x] 2.7 `InvitationsInboxScreen`: al aceptar una invitación `TORNEO`, mostrar un selector de equipos propios `ACTIVO` (`GET /teams/mine`, filtrado por `relacion === 'CAPITAN'` y `estado === 'ACTIVO'`, D2) antes de confirmar; enviar `{equipoId}` en la aceptación
- [x] 2.8 Manejar `400` (falta equipoId), `403` (no es capitán del equipo elegido) y `409` (cupo lleno/no vigente/equipo no activo) como mensajes distintos al aceptar una invitación `TORNEO`
- [x] 2.9 Agregar el caso `TORNEO` al switch `irAlObjetivo`/`etiquetaObjetivo` de `InvitationsInboxScreen` (navega al detalle del torneo)

## 3. Hooks de `tournaments`

- [x] 3.1 `useTournamentsSearch(ciudad?)` — `useInfiniteQuery`, key `['tournaments', 'search', ciudad]`, mismo patrón de cursor que `useTeamsSearch`
- [x] 3.2 `useTournament(id)` — `useQuery`, key `['tournaments', id]`, 404 como estado de dato `{disponible, torneo}` (mismo patrón que `useTeam`)
- [x] 3.3 `useMyTournaments()` — `useQuery` simple (no pagina), key `['tournaments', 'mine']`
- [x] 3.4 `useCreateTournament()` — `useMutation`, invalida `['tournaments', 'mine']` al éxito
- [x] 3.5 `useUpdateTournament(id)` — `useMutation`, invalida `['tournaments', id]` y `['tournaments', 'mine']` al éxito
- [x] 3.6 `useCancelTournament(id)` — `useMutation`, invalida `['tournaments', id]` y `['tournaments', 'mine']` al éxito
- [x] 3.7 `useWithdrawTeam(id)` — `useMutation`, invalida `['tournaments', id]` al éxito

## 4. Búsqueda, creación y detalle

- [x] 4.1 Crear `src/tournaments/TournamentsSearchScreen.tsx`: filtro opcional de ciudad, lista paginada con "cargar más", estado vacío, error de red con reintento; botón "Crear torneo" visible solo con Premium activo (mismo criterio que `TeamsSearchScreen`); acceso a "Mis torneos"
- [x] 4.2 Crear `src/tournaments/TournamentFormScreen.tsx` (recibe `tournamentId?` por route param, D3, mismo patrón que `TeamFormScreen`): nombre/ciudad/departamento/fecha de inicio/cupo máximo obligatorios validados en cliente, descripción opcional, precarga en modo edición
- [x] 4.3 Conectar `TournamentFormScreen` a `useCreateTournament`/`useUpdateTournament`; `403` como red de seguridad, `409` de cupo menor a inscritos como mensaje específico en edición
- [x] 4.4 Crear `src/tournaments/TournamentDetailScreen.tsx`: datos del torneo, organizador (nombre/foto, navegable), lista de equipos inscritos con su capitán (nombre/foto, navegables a `teams`/`players`), estado `SUSPENDIDO` con mensaje explicativo, estado "torneo no disponible" para 404, error de red con reintento

## 5. Cancelación, retiro y convocatoria

- [x] 5.1 Acción "Cancelar torneo" (organizador, estados cancelables) con confirmación inline previa (mismo patrón que `TeamDetailScreen`/`BookingDetailScreen`), conectada a `useCancelTournament`; `409` refleja el estado real
- [x] 5.2 Acción "Retirar mi equipo" (capitán de un equipo inscrito, torneo `ABIERTO`, D4: derivado de `equipos` del propio detalle) conectada a `useWithdrawTeam`
- [x] 5.3 Acción "Editar" (organizador, torneo `ABIERTO`) navegando a `TournamentFormScreen` con `tournamentId`
- [x] 5.4 Acción "Convocar equipos" (organizador, torneo `ABIERTO`) navegando a `TournamentInvitationsScreen`
- [x] 5.5 Crear `src/tournaments/TournamentInvitationsScreen.tsx`: wrapper fino sobre `SentInvitationsPanel` con `tipoObjetivo="TORNEO"` (D1)

## 6. Mis torneos y navegación

- [x] 6.1 Crear `src/tournaments/MyTournamentsScreen.tsx`: lista de `useMyTournaments`, estado vacío, error de red con reintento, cada ítem navega a `TournamentDetailScreen`
- [x] 6.2 Crear `src/tournaments/TournamentsStack.tsx` (native stack): rutas `TournamentsHome` (→ `TournamentsSearchScreen`), `TournamentDetail`, `TournamentForm`, `MyTournaments`, `TournamentInvitations`
- [x] 6.3 Actualizar `MainTabs.tsx` para que la tab "Torneos" renderice `TournamentsStack` en vez de `PlaceholderScreen`
- [x] 6.4 Actualizar `src/tournaments/index.ts` para exportar lo que corresponda del módulo

## 7. Tests

- [x] 7.1 Tests de `TournamentsSearchScreen`: con filtro, cargar más, estado vacío, error de red, botón "Crear torneo" visible solo con Premium
- [x] 7.2 Tests de `TournamentFormScreen`: creación exitosa, validación de fecha pasada/cupo<2, edición precargada, 403 como red de seguridad, 409 cupo menor a inscritos, error de red
- [x] 7.3 Tests de `TournamentDetailScreen`: equipos inscritos con capitán, estado suspendido, torneo no disponible (404), error de red; cancelar con confirmación, 409 ya finalizado; retirar equipo propio, sin la acción si no capitanea ningún inscrito
- [x] 7.4 Tests de `TournamentInvitationsScreen`: envío exitoso, 409 duplicada, 409 no vigente, cancelar, error de red
- [x] 7.5 Tests de `MyTournamentsScreen`: con torneos, estado vacío, error de red
- [x] 7.6 Tests de `InvitationsInboxScreen`: invitación `TORNEO` pide elegir equipo antes de aceptar, envía `equipoId`, 400 sin equipo, 403 no es capitán del equipo elegido, navega al detalle del torneo
- [x] 7.7 Re-ejecutar los tests existentes de `matches/SentInvitationsScreen` y `teams/TeamInvitationsScreen` tras el refactor a `SentInvitationsPanel` — deben seguir en verde sin modificación
- [x] 7.8 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
