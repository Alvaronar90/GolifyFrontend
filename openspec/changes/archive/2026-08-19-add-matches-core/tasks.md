## 1. API y tipos de `matches`

- [x] 1.1 Crear `src/matches/api/types.ts`: `Match { id, organizadorId, organizadorNombre, organizadorFotoUrl, reservaId, canchaId, titulo, descripcion, nivel: 'PRINCIPIANTE'|'INTERMEDIO'|'AVANZADO', cupoMaximo, cuposRestantes, inicio, fin, estado, creadoEn }`, `Participant { usuarioId, nombre, fotoUrl, esOrganizador }`, `MatchDetail extends Match { participantes: Participant[] }`, `MyMatch extends Match { miRol: 'ORGANIZADOR'|'PARTICIPANTE' }`, `CreateMatchRequest`, `CancelMatchRequest`, `CancelMatchResponse`, `MatchesPage`
- [x] 1.2 Crear `src/matches/api/matchesApi.ts`: `crearEncuentro(datos)` (`POST /matches`), `buscarEncuentros({fecha?, nivel?, cursor?, limit?})` (`GET /matches`), `obtenerEncuentro(id)` (`GET /matches/{id}`), `obtenerMisEncuentros()` (`GET /matches/mine`), `unirseAEncuentro(id)` (`POST /matches/{id}/join`), `salirDeEncuentro(id)` (`POST /matches/{id}/leave`), `cancelarEncuentro(id, cancelarReserva)` (`POST /matches/{id}/cancel`)

## 2. Hooks

- [x] 2.1 `useMatchesSearch({fecha?, nivel?})` — `useInfiniteQuery`, key `['matches', 'search', fecha, nivel]`, mismo patrón de cursor que `useCourtsSearch`
- [x] 2.2 `useMatch(id)` — `useQuery`, key `['matches', id]`, 404 como estado de dato `{ disponible, encuentro }` (mismo patrón que `useCourt`/`useBooking`)
- [x] 2.3 `useMyMatches()` — `useQuery` simple, key `['matches', 'mine']` (D2: no pagina, a diferencia de `useMyBookings`)
- [x] 2.4 `useCreateMatch()` — `useMutation`
- [x] 2.5 `useJoinMatch(id)` / `useLeaveMatch(id)` — `useMutation`, invalidan `['matches', id]` al éxito (D4: sin optimistic update)
- [x] 2.6 `useCancelMatch(id)` — `useMutation` recibe `cancelarReserva: boolean`; invalida `['matches', id]` y, si la respuesta trae `reservaCancelada: true` y el encuentro tiene `reservaId`, también `['bookings', reservaId]` (D3)

## 3. Búsqueda y creación

- [x] 3.1 Crear `src/matches/MatchesSearchScreen.tsx`: filtros opcionales de fecha y nivel, lista paginada con "cargar más", estado vacío, error de red con reintento, botón "Crear encuentro" (sin reserva) navegando a `MatchCreate`
- [x] 3.2 Crear `src/matches/MatchCreateScreen.tsx` (recibe `reservaId?` por route param, D1): con `reservaId` — cancha/horario mostrados como heredados, sin pedir fecha/hora; sin `reservaId` — selectores de fecha/hora futuros obligatorios. Campos comunes: título, nivel (`SegmentedButtons`), cupo máximo (validado >=2 en cliente)
- [x] 3.3 Conectar `MatchCreateScreen` a `useCreateMatch`; manejar `400` (validación), `403`/`409` (reserva ajena/no vigente/ya usada) como estados distintos del error de red; éxito navega al detalle del nuevo encuentro

## 4. Detalle, unirse, salir

- [x] 4.1 Crear `src/matches/MatchDetailScreen.tsx` (recibe `encuentroId` por route param): datos del encuentro, organizador (nombre/foto con estado por defecto, navegable a `PlayerProfileScreen` de `players`), lista de participantes (mismo tratamiento, navegables), cupos restantes, estado "no disponible" para 404, error de red con reintento
- [x] 4.2 Acción "Unirse" (solo si `ABIERTO`, no participa, hay cupo) conectada a `useJoinMatch`; `409` refresca el detalle con mensaje específico (cupo lleno / ya participa)
- [x] 4.3 Acción "Salir" (solo si participa y no es organizador) conectada a `useLeaveMatch`; `409` refresca el detalle con mensaje específico
- [x] 4.4 Estados `CANCELADO`/`REALIZADO`/`SUSPENDIDO`: solo lectura, sin ofrecer unirse/salir/cancelar; `SUSPENDIDO` muestra el mensaje explicando la causa (D5)

## 5. Cancelación

- [x] 5.1 Acción "Cancelar" (solo organizador) con diálogo de confirmación inline (mismo patrón que `BookingDetailScreen` de `bookings` — sin Dialog/Portal): pregunta explícitamente si también cancela la reserva vinculada cuando exista
- [x] 5.2 Si la reserva vinculada empieza en menos de 2 horas y el organizador marca cancelarla, el diálogo advierte que se marcará como tardía (calculado en el evento, no en el render — misma técnica de `bookings`)
- [x] 5.3 Conectar a `useCancelMatch`; `403`/`409` como estados distintos del error de red

## 6. Mis encuentros

- [x] 6.1 Crear `src/matches/MyMatchesScreen.tsx`: lista de `useMyMatches`, indicando el rol propio (`miRol`) en cada ítem, estado vacío, error de red con reintento, cada ítem navega a `MatchDetailScreen`

## 7. Navegación e integración

- [x] 7.1 Crear `src/matches/MatchesStack.tsx` (native stack): rutas `MatchesHome` (→ `MatchesSearchScreen`), `MatchDetail`, `MatchCreate`, `MyMatches`
- [x] 7.2 Actualizar `MainTabs.tsx` para que la tab "Encuentros" renderice `MatchesStack` en vez de `PlaceholderScreen`
- [x] 7.3 `BookingDetailScreen` (bookings): botón "Crear encuentro con esta reserva" (solo si `ACTIVA`/`CONFIRMADA`), navegación cruzada a la tab "Encuentros" → `MatchCreate` con `reservaId` (mismo patrón que `CourtDetailScreen` → tab "Perfil")
- [x] 7.4 Actualizar `src/matches/index.ts` para exportar lo que corresponda del módulo

## 8. Tests

- [x] 8.1 Tests de `MatchesSearchScreen`: con filtros, sin filtros, cargar más, estado vacío, error de red
- [x] 8.2 Tests de `MatchCreateScreen`: creación con reserva, creación libre, cupo <2 bloqueado en cliente, 409 reserva ya usada, 403/409 reserva ajena/no vigente, error de red
- [x] 8.3 Tests de `MatchDetailScreen`: unirse con cupo, 409 cupo lleno, salir, organizador sin opción de salir, participante sin opción de cancelar, estados `REALIZADO`/`SUSPENDIDO` de solo lectura, 404, error de red
- [x] 8.4 Tests de cancelación: sin tocar la reserva, arrastrando la reserva, advertencia de tardía antes de confirmar, 403 no-organizador
- [x] 8.5 Tests de `MyMatchesScreen`: con encuentros de ambos roles, estado vacío, error de red
- [x] 8.6 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
