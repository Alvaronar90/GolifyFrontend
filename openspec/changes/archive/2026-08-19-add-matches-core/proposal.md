## Why

`bookings` cerró el ciclo transaccional (reservar una cancha); `matches` es el componente social que
completa la 1ª ola del roadmap (`players` → `courts` → `bookings` → `matches`): convocar y unirse a
un partido, opcionalmente sobre una reserva ya hecha. Con esto, el ciclo core del producto queda
completo — perfil, buscar cancha, reservar, jugar con otros.

## What Changes

- **Crear encuentro** (jugador): título, nivel (`PRINCIPIANTE`/`INTERMEDIO`/`AVANZADO`), cupo máximo
  (mínimo 2), y **o bien** una reserva propia vigente (hereda cancha y horario, sin pedir
  fecha/hora) **o bien** una franja libre indicada a mano. Alcanzable desde dos puntos: un botón
  "Crear encuentro" en la búsqueda de encuentros (sin reserva) y un botón "Crear encuentro con esta
  reserva" en el detalle de una reserva propia `ACTIVA`/`CONFIRMADA` de `bookings` (con reserva,
  navegación cruzada entre tabs igual que `courts` → `players`). El organizador queda como
  participante desde la creación.
- **Búsqueda de encuentros** (cualquier usuario): filtros opcionales de fecha y nivel, paginada por
  cursor (mismo patrón que `useCourtsSearch`/`useMyBookings`), solo `ABIERTO` con franja futura.
- **Detalle de encuentro**: datos del encuentro, organizador (nombre/foto, navegable a su perfil),
  lista de participantes (nombre/foto, navegable), cupos restantes. Acciones condicionadas por rol y
  estado: "Unirse" (si hay cupo, no participa, y está `ABIERTO`), "Salir" (si participa y no es el
  organizador), "Cancelar" (solo el organizador, con diálogo preguntando explícitamente si también
  cancela la reserva vinculada, avisando si esa cancelación sería tardía — reutiliza la misma regla
  de 2 horas ya usada en `bookings`).
- **Mis encuentros**: lista propia (organizador o participante, cualquier estado) — `GET
  /matches/mine` no pagina (a diferencia de la búsqueda), un solo `useQuery`.
- **Estados del ciclo de vida** reflejados explícitamente en la UI: `ABIERTO` (operable),
  `CANCELADO` (solo lectura), `REALIZADO` (solo lectura; la confirmación de asistencia es la
  capability `attendance`, todavía no construida — no se ofrece esa acción, ver Fuera de alcance),
  `SUSPENDIDO` (solo lectura, con un mensaje explicando que el organizador perdió su Premium y que
  se reactivará solo si lo recupera — el frontend no dispara ni escucha esa transición, solo la
  muestra).
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`); `409` de
  cupo-lleno/ya-participa/estado-no-operable se maneja refrescando el detalle, no como error
  genérico.

**Fuera de alcance (explícito):**
- **Pantalla de confirmación de asistencia** para encuentros `REALIZADO` — pertenece a la capability
  `attendance`, que no existe todavía en el frontend (ni el backend la expone como parte de este
  contrato). `REALIZADO` se muestra como estado de solo lectura, sin esa acción.
- **Reaccionar a los eventos de dominio** (`EncuentroCancelado`, `SuscripcionVencida`/
  `SuscripcionActivada` del lado `subscriptions`) — el backend los publica "sin listeners aún"
  (`EncuentroCancelado`) o los consume él mismo (la transición a `SUSPENDIDO`/`ABIERTO` es
  server-side); el frontend solo lee el `estado` resultante en cada consulta.
- **Invitar jugadores específicos a un encuentro** — pertenece a la capability `invitations` (2ª
  ola del roadmap), no a `matches`.

## Capabilities

### New Capabilities
- `matches`: creación (con/sin reserva), búsqueda, detalle con unirse/salir, mis encuentros,
  cancelación con cascada opcional sobre la reserva vinculada — consumiendo el contrato ya
  sincronizado en el backend para la capability `matches`.

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-matches-core`** (archivado 2026-08-14): creación, búsqueda, detalle, unirse/salir,
  cancelación, ciclo de vida.
- **`integrate-players-profiles`** (archivado 2026-08-17): agrega `organizadorNombre`/
  `organizadorFotoUrl` al encuentro y `nombre`/`fotoUrl` a cada participante del detalle (cambio
  aditivo, verificado en su propio `design.md` — no en el de `add-matches-core`, mismo patrón de
  deriva ya visto en `add-players-core` y `add-courts-core`).

Fuente citada: la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\matches\spec.md`).

**Shape `Encuentro`:** `{ id, organizadorId, organizadorNombre: string | null, organizadorFotoUrl:
string | null, reservaId: uuid | null, canchaId: uuid | null, titulo, descripcion: string | null,
nivel: "PRINCIPIANTE"|"INTERMEDIO"|"AVANZADO", cupoMaximo: int, cuposRestantes: int, inicio:
iso-8601, fin: iso-8601, estado: string, creadoEn: iso-8601 }`

### `POST /matches` — rol jugador
Request: `{ titulo: string(1-120), descripcion?: string(0-1000), nivel: enum, cupoMaximo: int(>=2),
reservaId?: uuid, inicio?: iso-8601, fin?: iso-8601 }` — con `reservaId`, no enviar `inicio`/`fin`
(se heredan); sin `reservaId`, `inicio`/`fin` obligatorios y futuros.
Respuesta `201`: `Encuentro` (organizador ya participante).
`400` validación (cupo <2, franja inválida/pasada, mezcla reserva+franja) · `403` reserva ajena ·
`404` reserva inexistente · `409` reserva no vigente o ya con encuentro.

### `GET /matches` — búsqueda
Query: `fecha` (opcional, `YYYY-MM-DD`) · `nivel` (opcional) · `cursor` (opaco, opcional) · `limit`
(default 20, máx 50).
Respuesta `200`: `{ items: Encuentro[], nextCursor: string | null }` — solo `ABIERTO` con
`inicio > now()`, orden `inicio ASC`.
`400` fecha/nivel/cursor/limit inválidos.

### `GET /matches/{id}` — detalle
Respuesta `200`: `Encuentro` + `participantes: [{ usuarioId, nombre, fotoUrl, esOrganizador }]`.
`404` no existe.

### `GET /matches/mine` — mis encuentros (no pagina)
Respuesta `200`: `{ items: [Encuentro + miRol: "ORGANIZADOR"|"PARTICIPANTE"] }` — cualquier estado,
orden `inicio DESC`.

### `POST /matches/{id}/join`
Respuesta `200`: `Encuentro` actualizado. `404` no existe · `409` sin cupo, ya participa, no está
`ABIERTO`, o ya inició.

### `POST /matches/{id}/leave`
Respuesta `200`: `Encuentro` actualizado. `404` no existe o no participa · `409` es el organizador,
no está `ABIERTO`, o ya inició.

### `POST /matches/{id}/cancel` — solo organizador o `ADMIN`
Request: `{ cancelarReserva: boolean }` (default `false`).
Respuesta `200`: `{ encuentro: Encuentro, reservaCancelada: boolean, reservaTardia: boolean | null
}`.
`403` no es el organizador · `404` no existe · `409` no está `ABIERTO`.

## Impact

- `src/matches/` (nuevo módulo): pantallas (`MatchesSearchScreen`, `MatchDetailScreen`,
  `MatchCreateScreen`, `MyMatchesScreen`), un `MatchesStack` (native stack) nested bajo la tab
  "Encuentros" (mismo patrón que `CourtsStack`/`ProfileStack`), hooks TanStack Query, API client.
- `MainTabs.tsx`: la tab "Encuentros" pasa de `PlaceholderScreen` a `MatchesStack`.
- `src/bookings/BookingDetailScreen.tsx`: gana un botón "Crear encuentro con esta reserva" (solo si
  `ACTIVA`/`CONFIRMADA`), navegación cruzada a la tab "Encuentros" con `reservaId` — mismo patrón
  documentado que `CourtDetailScreen` → tab "Perfil".
- `src/matches/MatchDetailScreen.tsx`, al cancelar con `cancelarReserva: true`, invalida también la
  query `['bookings', reservaId]` de `bookings` si el encuentro tiene reserva vinculada, para que su
  detalle refleje la cancelación si se vuelve a visitar.
- Sin cambios en backend.
