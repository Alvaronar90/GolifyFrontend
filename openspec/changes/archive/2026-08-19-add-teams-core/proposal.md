## Why

`subscriptions` desbloqueó el gate Premium que `teams` necesita para "crear equipo"
(`GET /subscriptions/me`). `teams` es el siguiente eslabón de la 2ª ola del roadmap (`invitations` →
`subscriptions` → `teams` → `tournaments`) y el prerrequisito directo de `tournaments` (necesita
equipos como unidad de inscripción).

## What Changes

- **Crear equipo** (solo `JUGADOR_PREMIUM`, verificado en cliente contra `GET /subscriptions/me`
  antes de mostrar el botón — la verificación real la sigue haciendo el backend con `403`): nombre,
  descripción opcional, ciudad/departamento estructurados (mismo catálogo que `courts`). El creador
  queda como capitán y primer miembro.
- **Búsqueda de equipos**: filtro opcional por ciudad, paginada por cursor (mismo patrón que
  `courts`/`bookings`/`matches`/`invitations`), solo equipos `ACTIVO` y visibles.
- **Detalle de equipo con roster**: datos del equipo, capitán (nombre/foto, navegable a su perfil),
  lista de miembros con su rol (nombre/foto, navegables). Acciones condicionadas por rol y estado:
  "Editar" (capitán, equipo `ACTIVO`), "Invitar miembros" (capitán, reutiliza la infraestructura de
  `invitations` con `tipoObjetivo: "EQUIPO"`), "Expulsar" por miembro (capitán, no puede expulsarse
  a sí mismo), "Salir" (miembro no capitán), "Disolver" (capitán, con diálogo de confirmación).
- **Mis equipos**: `GET /teams/mine` — no pagina (mismo patrón que `useMyCourts`/`useMyMatches`),
  indicando la relación propia (capitán o miembro) en cada uno.
- **Extensión de `invitations`** (capability existente, modificada — ver `## Modified Capabilities`
  abajo): la bandeja ya estaba preparada para esto (D1 de `add-invitations-core`: switch por
  `tipoObjetivo` con un único caso hasta ahora); este change agrega el caso `EQUIPO` (link "Ir al
  equipo" en vez de "Ir al encuentro") y un panel de invitaciones enviadas específico de equipo
  (mismo patrón que `SentInvitationsScreen` de `matches`, pero para `tipoObjetivo: "EQUIPO"`).
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`); `409`
  específico (equipo no vigente, capitán no puede salirse, etc.) se muestra como mensaje distinto
  del error de red.

**Fuera de alcance (explícito):**
- **Transferencia de capitanía** — el backend no la modela (documentado como fuera de alcance en su
  propio design.md, riesgo aceptado explícitamente).
- **Cualquier UI para el flag `visible_en_busqueda`** — su requirement en la spec de backend está
  marcado `Repos afectados: Backend` únicamente (lo gobierna `subscriptions` vía eventos de
  dominio); no hay ninguna nota "Frontend debe" para él, así que no se inventa una pantalla o
  indicador que el backend no pidió.

## Capabilities

### New Capabilities
- `teams`: creación (gateada por Premium), búsqueda, detalle con roster, editar, expulsar, salir,
  disolver, mis equipos — consumiendo el contrato ya sincronizado en el backend para la capability
  `teams`.

### Modified Capabilities
- `invitations`: agrega el caso `EQUIPO` al switch por `tipoObjetivo` de la bandeja (ya preparado
  para esto por D1 de `add-invitations-core`), y un panel de invitaciones enviadas específico de
  equipo (capitán, reutilizando `enviarInvitacion`/`obtenerEnviadas`/`cancelarInvitacion` con
  `tipoObjetivo: "EQUIPO"`).

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-teams-core`** (archivado 2026-08-16): CRUD de equipos, roster, y el cambio que habilita
  `tipoObjetivo: "EQUIPO"` en `invitations` (antes `400 TIPO_OBJETIVO_NO_HABILITADO` — verificado en
  su propio `design.md`, sección "Invitaciones a equipo", no en el de `add-invitations-core`).
- **`integrate-players-profiles`** (archivado 2026-08-17): agrega `capitanNombre`/`capitanFotoUrl` y
  `nombre`/`fotoUrl` por miembro del roster (cambio aditivo).

Fuente citada: la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\teams\spec.md`).

**Shape `TeamResponse`:** `{ id, capitanId, capitanNombre: string | null, capitanFotoUrl: string |
null, nombre, descripcion: string | null, ciudad, departamento, estado: "ACTIVO"|"DISUELTO",
visibleEnBusqueda: boolean, creadoEn, actualizadoEn }`

### `POST /teams` — rol `JUGADOR_PREMIUM`
Request: `{ nombre: string(≤120), descripcion?: string(≤1000), ciudad: string(≤100), departamento:
string(≤100) }`
Respuesta `201`: `TeamResponse`. `400` validación · `403` rol sin permiso.

### `GET /teams?ciudad=&cursor=&limit=` — búsqueda
`ciudad` opcional, `limit` default 20 máx 50.
Respuesta `200`: `{ items: TeamResponse[], siguienteCursor: string | null }`.
`400 PARAMETRO_INVALIDO`.

### `GET /teams/{id}` — detalle con roster
Respuesta `200`: `{ equipo: TeamResponse, miembros: [{ usuarioId, nombre, fotoUrl, rol:
"CAPITAN"|"MIEMBRO" }] }`. `404` no existe.

### `GET /teams/mine` — mis equipos (no pagina)
Respuesta `200`: `{ items: [{ equipo: TeamResponse, relacion: "CAPITAN"|"MIEMBRO" }] }`.

### `PUT /teams/{id}` — capitán
Mismo request que creación. Respuesta `200`: `TeamResponse`. `403 NO_ES_CAPITAN` · `404` · `409
EQUIPO_NO_VIGENTE`.

### `POST /teams/{id}/leave` — miembro no capitán
Respuesta `200`: `TeamResponse`. `403` · `404 NO_ES_MIEMBRO` · `409 CAPITAN_NO_PUEDE_SALIR` · `409
EQUIPO_NO_VIGENTE`.

### `DELETE /teams/{id}/members/{usuarioId}` — capitán
Respuesta `200`: `TeamResponse`. `403 NO_ES_CAPITAN` · `404` · `409` (autoexpulsión o equipo
disuelto).

### `POST /teams/{id}/disband` — capitán
Respuesta `200`: `TeamResponse` con `estado: "DISUELTO"`. `403 NO_ES_CAPITAN` · `404` · `409
EQUIPO_NO_VIGENTE` (ya disuelto).

### Invitaciones a equipo — extensión de `invitations` (mismos endpoints, sin cambio de forma)
`POST /invitations` acepta `tipoObjetivo: "EQUIPO"`. Errores nuevos posibles: `403 NO_ES_CAPITAN` al
enviar · `409 EQUIPO_NO_VIGENTE` al enviar/aceptar sobre equipo disuelto · `409
RECEPTOR_YA_PARTICIPA` si ya es miembro. `TORNEO` sigue respondiendo `400` (diferido a
`tournaments`).

## Impact

- `src/teams/` (nuevo módulo): `TeamsSearchScreen`, `TeamDetailScreen`, `TeamFormScreen`,
  `MyTeamsScreen`, `TeamInvitationsScreen` (invitar miembros — análogo a `SentInvitationsScreen` de
  `matches` pero para `tipoObjetivo: "EQUIPO"`), un `TeamsStack` (native stack) nested bajo la tab
  "Equipos" (mismo patrón que `CourtsStack`/`MatchesStack`), hooks TanStack Query, API client.
- `MainTabs.tsx`: la tab "Equipos" pasa de `PlaceholderScreen` a `TeamsStack`.
- `src/invitations/InvitationsInboxScreen.tsx`: el switch por `tipoObjetivo` (D1 de
  `add-invitations-core`) gana el caso `EQUIPO`.
- `src/invitations/api/types.ts`: `Invitation.tipoObjetivo` se amplía de `'ENCUENTRO'` a
  `'ENCUENTRO' | 'EQUIPO'`.
- Sin cambios en backend.
