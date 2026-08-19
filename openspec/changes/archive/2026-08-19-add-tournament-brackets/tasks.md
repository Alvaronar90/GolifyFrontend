## 1. Tipos y API de `tournaments` (extensión)

- [x] 1.1 Ampliar `src/tournaments/api/types.ts`: `EstadoTorneo` ya incluye `EN_CURSO`/`FINALIZADO` (sin cambio); agregar `FormatoTorneo = 'ELIMINACION_SIMPLE' | 'TODOS_CONTRA_TODOS'`; `Tournament`/`TournamentDetail`/`TournamentFormRequest` ganan `formato: FormatoTorneo`; nuevos tipos `EstadoPartido = 'PENDIENTE' | 'JUGADO' | 'BYE'`, `Match { id, ronda, posicion, equipoAId, equipoANombre, equipoBId, equipoBNombre, estado, golesEquipoA, golesEquipoB, ganadorEquipoId, ganadorEquipoNombre }`, `MatchResultRequest { golesEquipoA, golesEquipoB, ganadorEquipoId? }`, `StandingsEntry { equipoId, equipoNombre, partidosJugados, ganados, empatados, perdidos, golesFavor, golesContra, diferencia, puntos }`
- [x] 1.2 Ampliar `src/tournaments/api/tournamentsApi.ts`: `iniciarTorneo(id)` (`POST /tournaments/{id}/start`), `obtenerPartidos(id)` (`GET /tournaments/{id}/matches`), `registrarResultado(id, partidoId, datos)` (`POST /tournaments/{id}/matches/{partidoId}/result`), `obtenerTabla(id)` (`GET /tournaments/{id}/standings`)

## 2. Selector de formato en creación/edición

- [x] 2.1 `TournamentFormScreen`: agregar selector obligatorio de `formato` (`ELIMINACION_SIMPLE` | `TODOS_CONTRA_TODOS`) en modo creación, bloqueando el envío en cliente si no se elige ninguno
- [x] 2.2 En modo edición, mostrar el `formato` precargado como dato de solo lectura, sin control para cambiarlo
- [x] 2.3 Mostrar `formato` en `TournamentsSearchScreen`, `TournamentDetailScreen` y `MyTournamentsScreen`

## 3. Hooks nuevos

- [x] 3.1 `useTournamentMatches(id)` — `useQuery`, key `['tournaments', id, 'matches']`
- [x] 3.2 `useStartTournament(id)` — `useMutation`, invalida `['tournaments', id]` y `['tournaments', id, 'matches']` al éxito
- [x] 3.3 `useRegisterMatchResult(id)` — `useMutation`, invalida `['tournaments', id]`, `['tournaments', id, 'matches']` y `['tournaments', id, 'standings']` al éxito
- [x] 3.4 `useTournamentStandings(id)` — `useQuery`, key `['tournaments', id, 'standings']`

## 4. Iniciar torneo (inline en el detalle)

- [x] 4.1 Acción "Iniciar torneo" en `TournamentDetailScreen` (organizador, torneo `ABIERTO` con >= 2 equipos inscritos), con confirmación inline previa explicando que ya no se admitirán inscripciones ni retiros (mismo patrón que "Cancelar torneo")
- [x] 4.2 Conectar a `useStartTournament`; `409` (menos de 2 equipos, o torneo no `ABIERTO`) como mensaje específico; error de red con reintento
- [x] 4.3 Al torneo estar `EN_CURSO` o `FINALIZADO`, mostrar en el detalle un enlace al cuadro/calendario (`TournamentBracketScreen`) y, si `formato === 'TODOS_CONTRA_TODOS'`, un enlace a la tabla de posiciones (`TournamentStandingsScreen`)

## 5. Cuadro / calendario

- [x] 5.1 Crear `src/tournaments/TournamentBracketScreen.tsx` (route param `tournamentId`): usa `useTournament` (para leer `formato`) + `useTournamentMatches`
- [x] 5.2 Para `ELIMINACION_SIMPLE`: agrupar partidos por `ronda` y renderizar secciones verticales encabezadas ("Ronda N"), cada partido como `Card` con ambos equipos (o "por definir") y marcador si existe (D1 de design.md)
- [x] 5.3 Para `TODOS_CONTRA_TODOS`: renderizar lista plana de partidos con ambos equipos y marcador si existe
- [x] 5.4 Torneo sin iniciar (`GET /matches` devuelve lista vacía): estado vacío explicando que el torneo todavía no inició
- [x] 5.5 Error de red con reintento
- [x] 5.6 Cada partido operable (`PENDIENTE`, ambos equipos definidos, torneo `EN_CURSO`, usuario organizador) navega a `MatchResultFormScreen`

## 6. Formulario de resultado

- [x] 6.1 Crear `src/tournaments/MatchResultFormScreen.tsx` (route params `tournamentId`, `partidoId`): campos de goles para ambos equipos
- [x] 6.2 Si `torneo.formato === 'ELIMINACION_SIMPLE'` y los goles ingresados empatan, exigir elegir el equipo ganador en cliente antes de habilitar "Guardar" (D3 de design.md); si no empatan, no pedir ganador
- [x] 6.3 Conectar a `useRegisterMatchResult`; al éxito, volver al cuadro reflejando el resultado
- [x] 6.4 `409` (partido ya jugado / equipo indefinido) como mensaje específico; `400` (empate sin ganador) no debería ocurrir por la validación de cliente pero igual manejarlo como mensaje específico por si el estado quedó desactualizado; error de red con reintento sin perder los goles ingresados

## 7. Tabla de posiciones

- [x] 7.1 Crear `src/tournaments/TournamentStandingsScreen.tsx` (route param `tournamentId`): tabla con equipo, PJ, G, E, P, GF, GC, DIF, PTS, ordenada de mayor a menor puntaje
- [x] 7.2 Error de red con reintento

## 8. Navegación

- [x] 8.1 Agregar rutas `TournamentBracket`, `MatchResult`, `TournamentStandings` a `TournamentsStack.tsx`
- [x] 8.2 Actualizar `src/tournaments/index.ts` para exportar lo que corresponda del módulo

## 9. Tests

- [x] 9.1 Tests de `TournamentFormScreen`: selector de formato obligatorio en creación, bloqueo sin elegir, formato de solo lectura en edición
- [x] 9.2 Tests de `TournamentDetailScreen`: acción "Iniciar torneo" visible solo con >= 2 equipos y `ABIERTO`, confirmación previa, éxito, 409 menos de 2 equipos, enlaces a cuadro/tabla según estado y formato
- [x] 9.3 Tests de `TournamentBracketScreen`: cuadro de eliminación agrupado por ronda con "por definir", calendario de todos contra todos, estado vacío sin iniciar, error de red
- [x] 9.4 Tests de `MatchResultFormScreen`: registro exitoso sin empate, empate en eliminación exige ganador, empate en todos-contra-todos se envía sin ganador, 409, error de red
- [x] 9.5 Tests de `TournamentStandingsScreen`: tabla con datos, error de red
- [x] 9.6 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
