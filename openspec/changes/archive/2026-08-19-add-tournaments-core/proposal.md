## Why

`teams` cerró el prerrequisito directo de `tournaments` (equipos como unidad de inscripción).
`tournaments` cierra la 2ª ola del roadmap (`invitations` → `subscriptions` → `teams` →
`tournaments`). Este change cubre el CRUD del torneo, la inscripción de equipos vía invitaciones y
la cancelación — el backend lo dividió en dos changes propios (`add-tournaments-core` y
`add-tournament-brackets`); este change frontend sigue esa misma división: cuadros/resultados/tabla
de posiciones quedan para un change `add-tournament-brackets` posterior.

## What Changes

- **Crear torneo** (solo `JUGADOR_PREMIUM`, mismo criterio que `teams`): nombre, descripción
  opcional, ciudad/departamento estructurados, fecha de inicio futura, cupo máximo de equipos
  (mínimo 2).
- **Editar torneo** (organizador, torneo `ABIERTO`): mismo formulario que la creación. El cupo no
  puede bajar de la cantidad de equipos ya inscritos (`409` del backend mostrado como mensaje
  específico).
- **Búsqueda de torneos**: filtro opcional de ciudad, paginada por cursor (mismo patrón que
  `courts`/`bookings`/`matches`/`invitations`/`teams`), solo `ABIERTO` y futuros.
- **Detalle de torneo con equipos inscritos**: datos del torneo, organizador (nombre/foto,
  navegable), lista de equipos inscritos (navegable a cada equipo). Consultable en cualquier
  estado. Refleja `SUSPENDIDO` (organizador perdió Premium, se reactiva solo) igual que ya se hizo
  para encuentros suspendidos en `matches`.
- **Mis torneos**: `GET /tournaments/mine` — no pagina.
- **Cancelar torneo** (organizador, con confirmación previa) — admite cancelar incluso
  `EN_CURSO`/`SUSPENDIDO`, no solo `ABIERTO`.
- **Retirar mi equipo de un torneo** (capitán del equipo inscrito, torneo `ABIERTO`).
- **Extensión de `invitations`** (capability existente, modificada): aceptar una invitación
  `TORNEO` ahora exige elegir un equipo propio (`ACTIVO`, del que el usuario es capitán) — la
  bandeja muestra un selector antes de confirmar; `400` sin `equipoId`, `403` si no es capitán de
  ese equipo, `409` de cupo lleno/torneo no vigente se muestran como mensajes distintos. Se agrega
  "Convocar equipos a un torneo propio" (organizador, mismo patrón que convocar jugadores/miembros).
- **Refactor: un solo panel de invitaciones enviadas compartido.** `matches`' y `teams`' pantallas
  de convocatoria eran ya casi idénticas (D3 de `add-teams-core` documentó explícitamente diferir
  la extracción hasta un tercer caso real). `tournaments` es ese tercer caso: se extrae
  `SentInvitationsPanel` a `invitations`, y las tres pantallas de convocatoria (`matches`, `teams`,
  `tournaments`) quedan como wrappers finos que le pasan `tipoObjetivo`/`objetivoId`.
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`).

**Fuera de alcance (explícito, diferido a `add-tournament-brackets`):**
- Selector de formato (`ELIMINACION_SIMPLE`/`TODOS_CONTRA_TODOS`) en la creación.
- Iniciar torneo y generación del cuadro/calendario.
- Consulta de partidos del torneo (árbol de eliminación o lista).
- Registro de resultados por el organizador.
- Tabla de posiciones (`TODOS_CONTRA_TODOS`).

Estos requirements pertenecen al change de backend `add-tournament-brackets` (archivado
2026-08-18), no a `add-tournaments-core` — verificado en el `design.md` de cada uno por separado,
misma disciplina aplicada a `courts`/`bookings` y a `add-teams-core`.

## Capabilities

### New Capabilities
- `tournaments`: creación (gateada por Premium), edición, búsqueda, detalle con equipos inscritos,
  mis torneos, cancelación, retiro de equipo — consumiendo el contrato ya sincronizado en el
  backend para la capability `tournaments`, con la excepción explícita de cuadros/resultados/tabla
  de posiciones (diferidos a `add-tournament-brackets`).

### Modified Capabilities
- `invitations`: la aceptación de una invitación `TORNEO` exige `equipoId`; se agrega "Convocar
  equipos a un torneo propio"; se extrae `SentInvitationsPanel` compartido (refactor interno, sin
  cambio de comportamiento observable para `ENCUENTRO`/`EQUIPO`).

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-tournaments-core`** (archivado 2026-08-17): CRUD de torneo, inscripción vía invitaciones,
  retiro, cancelación — todo lo que cubre este change.
- **`integrate-players-profiles`** (archivado 2026-08-17): agrega `organizadorNombre`/
  `organizadorFotoUrl` y `capitanNombre`/`capitanFotoUrl` por equipo inscrito (cambio aditivo).

Fuente citada: la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\tournaments\spec.md`), filtrando los requirements que
pertenecen a `add-tournament-brackets` (verificados por separado, diferidos — ver Fuera de
alcance).

**Shape `Torneo`:** `{ id, organizadorId, organizadorNombre: string | null, organizadorFotoUrl:
string | null, nombre, descripcion: string | null, ciudad, departamento, fechaInicio: iso-8601,
cupoMaximoEquipos: int, estado: "ABIERTO"|"SUSPENDIDO"|"CANCELADO"|"EN_CURSO"|"FINALIZADO",
equiposInscritos: int }`

### `POST /tournaments` — rol `JUGADOR_PREMIUM`
Request: `{ nombre, descripcion?, ciudad, departamento, fechaInicio: iso-8601, cupoMaximoEquipos:
int(>=2) }`
Respuesta `201`: `Torneo`. `400` datos inválidos · `403` no es Premium.

### `PUT /tournaments/{id}` — organizador
Mismo request que la creación. Respuesta `200`: `Torneo`. `403` no es organizador · `404` · `409`
no `ABIERTO`, o cupo menor a inscritos.

### `GET /tournaments?ciudad=&cursor=&limit=`
Respuesta `200`: `{ items: Torneo[], nextCursor: string | null }` — solo `ABIERTO` y futuros.

### `GET /tournaments/{id}`
Respuesta `200`: `{ ...Torneo, equipos: [{ equipoId, nombre, capitanId, capitanNombre: string |
null, capitanFotoUrl: string | null, inscritoEn: iso-8601 }] }`. `404` no existe.

### `GET /tournaments/mine` — organizados por el usuario autenticado (no pagina)
Respuesta `200`: `{ items: Torneo[] }`.

### `POST /tournaments/{id}/cancel` — organizador o `ADMIN`
Respuesta `200`: `Torneo` con `estado: "CANCELADO"`. `403` no organizador/`ADMIN` · `409` ya
`CANCELADO`/`FINALIZADO`.

### `DELETE /tournaments/{id}/teams/{equipoId}` — capitán del equipo inscrito
Respuesta `200`: `{ ok: true }`. `403` no es capitán de ese equipo · `404` equipo no inscrito ·
`409` torneo no `ABIERTO`.

### `POST /invitations/{id}/accept` — extendido (mismo endpoint de `invitations`)
Request (nuevo, opcional): `{ equipoId?: uuid }` — obligatorio solo si la invitación es
`tipoObjetivo: "TORNEO"`; ignorado para `ENCUENTRO`/`EQUIPO`.
Errores nuevos: `400` falta `equipoId` en una invitación `TORNEO` · `403` receptor no es capitán
del equipo indicado · `409` equipo no `ACTIVO`, torneo no `ABIERTO`, o cupo lleno.

## Impact

- `src/tournaments/` (nuevo módulo): `TournamentsSearchScreen`, `TournamentDetailScreen`,
  `TournamentFormScreen` (crear/editar, mismo patrón que `TeamFormScreen`/`CourtFormScreen`),
  `MyTournamentsScreen`, `TournamentInvitationsScreen` (usa `SentInvitationsPanel` compartido), un
  `TournamentsStack` (native stack) nested bajo la tab "Torneos", hooks TanStack Query, API client.
- `MainTabs.tsx`: la tab "Torneos" pasa de `PlaceholderScreen` a `TournamentsStack`.
- `src/invitations/`: nuevo `SentInvitationsPanel.tsx` compartido (extraído del código hoy
  duplicado en `matches`/`teams`); `InvitationsInboxScreen` gana el flujo de selección de equipo al
  aceptar una invitación `TORNEO`; `Invitation.tipoObjetivo` se amplía a `'ENCUENTRO' | 'EQUIPO' |
  'TORNEO'`.
- `src/matches/SentInvitationsScreen.tsx`, `src/teams/TeamInvitationsScreen.tsx`: se simplifican a
  wrappers finos sobre `SentInvitationsPanel`, sin cambio de comportamiento observable.
- Sin cambios en backend.
