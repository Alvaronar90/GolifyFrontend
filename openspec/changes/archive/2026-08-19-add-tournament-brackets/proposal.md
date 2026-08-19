## Why

`add-tournaments-core` cubrió organización e inscripción de torneos, pero dejó explícitamente fuera
la ejecución: hoy un torneo se puede crear, inscribir equipos y cancelar, pero nunca se juega dentro
de la app — no hay cuadro, no hay partidos, no hay marcador. El backend ya cerró esa brecha
(`add-tournament-brackets`, archivado); este change cierra el mismo alcance en el frontend.

## What Changes

- Selector de `formato` (`ELIMINACION_SIMPLE` | `TODOS_CONTRA_TODOS`) obligatorio en el formulario de
  creación de torneo, mostrado en toda pantalla de torneo, sin forma de editarlo después.
- Acción "Iniciar torneo" (`POST /tournaments/{id}/start`), visible solo al organizador sobre un
  torneo `ABIERTO` con al menos 2 equipos inscritos, con una advertencia explícita de que tras
  iniciar ya no se puede inscribir ni retirar equipos.
- Nueva vista de cuadro/calendario (`GET /tournaments/{id}/matches`): árbol de eliminación por ronda
  para `ELIMINACION_SIMPLE`, lista de partidos para `TODOS_CONTRA_TODOS`, mostrando nombres de equipo
  y marcador cuando exista. Vacía si el torneo aún no inició.
- Carga de resultado por partido (`POST /tournaments/{id}/matches/{partidoId}/result`), visible solo
  al organizador con el torneo `EN_CURSO`: en `ELIMINACION_SIMPLE` un empate exige elegir
  explícitamente el equipo ganador; en `TODOS_CONTRA_TODOS` el empate se registra tal cual.
- Tabla de posiciones (`GET /tournaments/{id}/standings`) para torneos `TODOS_CONTRA_TODOS`.
- `EstadoTorneo` gana `EN_CURSO`/`FINALIZADO` en las pantallas existentes (búsqueda, detalle, mis
  torneos): un torneo `EN_CURSO` no ofrece "retirar equipo" ni aceptar invitaciones `TORNEO` (mismo
  bloqueo que `SUSPENDIDO`/`CANCELADO`); la cancelación se extiende para admitir `EN_CURSO` como
  estado de origen válido.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `tournaments`: agrega `formato` a la creación, inicio con generación de cuadro/calendario, listado
  de partidos, registro de resultado, tabla de posiciones, nuevos estados `EN_CURSO`/`FINALIZADO`, y
  extiende la cancelación a `EN_CURSO`.

## Impact

- `src/tournaments/api/types.ts`: `Tournament`/`TournamentDetail` ganan `formato`; `EstadoTorneo`
  gana `EN_CURSO`/`FINALIZADO`; nuevos tipos `Match`/`MatchResultRequest`/`StandingsEntry`.
- `src/tournaments/api/tournamentsApi.ts`: nuevas funciones `iniciarTorneo`, `obtenerPartidos`,
  `registrarResultado`, `obtenerTabla`.
- Nuevas pantallas: `TournamentBracketScreen` (cuadro/calendario), `MatchResultFormScreen` (carga de
  resultado), `TournamentStandingsScreen` (tabla de posiciones). Nested en `TournamentsStack`
  existente, sin tab nueva.
- `TournamentFormScreen` (selector de formato), `TournamentDetailScreen` (acción "Iniciar torneo",
  enlaces a cuadro/tabla, estados `EN_CURSO`/`FINALIZADO`, retiro/cancelación actualizados) se
  modifican, no se reescriben.
- No afecta `invitations` (la invitación `TORNEO` y su aceptación ya existen sin cambios) ni `teams`.

## Contrato de Backend consumido

Change-id de origen: `add-tournament-brackets` (backend, archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-08-18-add-tournament-brackets`), design.md
`## Contrato de API`:

- `POST /tournaments` — agrega `formato` (`ELIMINACION_SIMPLE`|`TODOS_CONTRA_TODOS`) al body,
  requerido. Resto sin cambios.
- `POST /tournaments/{id}/start` (nuevo) — sin body. Organizador o `ADMIN`. 200 con
  `TournamentResponse` actualizado (`estado = EN_CURSO`). Errores: 403 (no organizador), 409 (no
  `ABIERTO`, o menos de 2 equipos inscritos), 404.
- `GET /tournaments/{id}/matches` (nuevo) — público (cualquier autenticado). 200 con lista de
  `PartidoResponse`: `id, ronda, posicion, equipoAId, equipoANombre, equipoBId, equipoBNombre,
  estado (PENDIENTE|JUGADO|BYE), golesEquipoA, golesEquipoB, ganadorEquipoId, ganadorEquipoNombre`,
  ordenada por ronda y posición. Torneo `ABIERTO` devuelve lista vacía.
- `POST /tournaments/{id}/matches/{partidoId}/result` (nuevo) — body `{golesEquipoA: int,
  golesEquipoB: int, ganadorEquipoId: UUID?}`. Organizador o `ADMIN`, torneo `EN_CURSO`. 200 con
  `PartidoResponse` actualizado. Errores: 403, 404, 409 (torneo no `EN_CURSO`, partido ya
  `JUGADO`/`BYE`, o partido con un equipo aún indefinido), 400 (empate sin `ganadorEquipoId` en
  `ELIMINACION_SIMPLE`, o `ganadorEquipoId` que no es ninguno de los dos equipos).
- `GET /tournaments/{id}/standings` (nuevo) — solo `TODOS_CONTRA_TODOS`. 200 con lista ordenada de
  `{equipoId, equipoNombre, partidosJugados, ganados, empatados, perdidos, golesFavor, golesContra,
  diferencia, puntos}`. 400 si el torneo es `ELIMINACION_SIMPLE`.
- `POST /tournaments/{id}/cancel` — sin cambio de forma; ahora también acepta `EN_CURSO` como estado
  de origen válido (antes solo `ABIERTO`/`SUSPENDIDO`). `FINALIZADO` sigue sin poder cancelarse.
- Sin cambios en `PUT /tournaments/{id}`, `DELETE /tournaments/{id}/teams/{equipoId}` ni
  búsqueda/detalle (ganan el campo `formato` en la respuesta, no un cambio de forma).
- Un torneo `EN_CURSO` no admite nuevas inscripciones ni retiros de equipo (409).
- Downgrade de Premium del organizador no afecta un torneo `EN_CURSO`; solo suspende `ABIERTO`.

Fuera de alcance explícito (igual que el backend): formato "grupos + eliminación", seeding
manual/cabezas de serie, estadísticas cross-torneo más allá de standings, paginación de `GET
matches` (la lista se devuelve completa).
