## Why

`matches` cerró la 1ª ola del roadmap; `invitations` abre la 2ª ola (`invitations` + `teams` →
`subscriptions` → `teams` → `tournaments`, ver Impact para el reordenamiento). Convocar jugadores
específicos a un encuentro (en vez de depender solo de que alguien lo encuentre por búsqueda) es la
mejora social más directa disponible ahora mismo, y no depende de ningún módulo que todavía no
exista.

## What Changes

- **Bandeja de invitaciones** (receptor): pantalla "Mis invitaciones" (`GET
  /invitations?estado=&cursor=`), filtro opcional por estado, paginada por cursor (mismo patrón que
  `courts`/`bookings`/`matches`), mostrando objetivo, emisor (nombre/foto, navegable a su perfil),
  estado y fecha. Reachable desde `MyProfileScreen` de `players` (no hay tab propia — mismo criterio
  de IA ya acordado: sin tab dedicada para invitaciones).
- **Aceptar / rechazar** desde la bandeja (`POST /invitations/{id}/accept|reject`). Un `409` de
  aceptar por cupo lleno o encuentro no vigente SHALL informar que la invitación sigue pendiente y
  puede reintentarse, no tratarse como error final.
- **Convocar jugadores a un encuentro propio** (organizador, desde `MatchDetailScreen` de
  `matches`): un botón "Convocar jugadores" (solo si `ABIERTO` y futuro) abre el panel de
  invitaciones enviadas de ese encuentro (`GET
  /invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=`, sin paginar — acotado por el cupo) con un
  formulario para enviar una nueva (`POST /invitations` con `tipoObjetivo: "ENCUENTRO"`) y cancelar
  las pendientes (`POST /invitations/{id}/cancel`).
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`); `409` de
  duplicado/receptor-ya-participa/encuentro-no-vigente se muestra como mensaje específico, no
  genérico.

**Fuera de alcance (explícito):**
- **Invitar a equipos o torneos** (`tipoObjetivo: "EQUIPO"`/`"TORNEO"`) — el backend actual
  (`add-invitations-core`) los rechaza con `400 TIPO_OBJETIVO_NO_HABILITADO`; según su propio
  `design.md`, ese soporte lo agregan los changes de backend `add-teams-core` y
  `add-tournaments-core` respectivamente (ninguno de los dos existe todavía en el frontend). Este
  change se limita a `ENCUENTRO`, y `teams`/`tournaments` extenderán esta misma pantalla de bandeja
  cuando llegue su turno (mismo criterio que el aplicado a `courts` con los medios de pago).
- **Selector de jugadores por nombre al convocar** — no existe ningún endpoint de búsqueda de
  jugadores por nombre en el backend (`players` solo expone `GET /players/{usuarioId}` por id ya
  conocido). El formulario de convocatoria pide el `usuarioId` del receptor directamente, con una
  ayuda visual explicando qué es. Limitación conocida del backend, no una decisión de diseño del
  frontend — se resuelve sola si el backend agrega búsqueda de jugadores en el futuro.

## Capabilities

### New Capabilities
- `invitations`: bandeja del receptor, aceptar/rechazar, convocar/cancelar desde un encuentro
  propio — consumiendo el contrato ya sincronizado en el backend para la capability
  `invitations`, con la excepción explícita de `EQUIPO`/`TORNEO` (diferidos).

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-invitations-core`** (archivado 2026-08-16): envío/bandeja/aceptar/rechazar/cancelar para
  `ENCUENTRO` — el único tipo habilitado en este change (`EQUIPO`/`TORNEO` responden `400`, agregados
  por changes de backend posteriores).
- **`integrate-players-profiles`** (archivado 2026-08-17): agrega `emisorNombre`/`emisorFotoUrl` y
  `receptorNombre`/`receptorFotoUrl` a `InvitationResponse` (cambio aditivo, verificado en su propio
  `design.md`).

Fuente citada: la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\invitations\spec.md`).

**Shape `InvitationResponse`:** `{ id, tipoObjetivo: "ENCUENTRO", objetivoId, emisorId,
emisorNombre: string | null, emisorFotoUrl: string | null, receptorId, receptorNombre: string |
null, receptorFotoUrl: string | null, estado: "PENDIENTE"|"ACEPTADA"|"RECHAZADA"|"CANCELADA",
creadoEn, actualizadoEn }`

Errores con formato `{codigo, mensaje}` (distinto del `{error}` del resto de la API — verificado en
el `design.md` original, no asumido).

### `POST /invitations` — enviar
Request: `{ tipoObjetivo: "ENCUENTRO", objetivoId: uuid, receptorId: uuid }`
Respuesta `201`: `InvitationResponse`.
`400 VALIDACION` · `403 NO_ES_ORGANIZADOR` · `404 ENCUENTRO_NO_ENCONTRADO` / `404
RECEPTOR_NO_ENCONTRADO` · `409 ENCUENTRO_NO_VIGENTE` / `409 RECEPTOR_YA_PARTICIPA` / `409
INVITACION_PENDIENTE_DUPLICADA` · `422 AUTOINVITACION`.

### `GET /invitations?estado=&cursor=&limite=` — bandeja del receptor
`estado` opcional, `limite` default 20 máx 50.
Respuesta `200`: `{ items: InvitationResponse[], siguienteCursor: string | null }`.

### `GET /invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=` — enviadas (solo el organizador)
Respuesta `200`: `{ items: InvitationResponse[] }` (sin paginar).
`403 NO_ES_ORGANIZADOR` · `404 ENCUENTRO_NO_ENCONTRADO`.

### `POST /invitations/{id}/accept` — receptor
Respuesta `200`: `InvitationResponse` con `estado: "ACEPTADA"`.
`403 NO_ES_RECEPTOR` · `404` · `409 INVITACION_NO_PENDIENTE` · `409 CUPO_LLENO` / `409
ENCUENTRO_NO_VIGENTE` (queda `PENDIENTE`, reintentable).

### `POST /invitations/{id}/reject` — receptor
Respuesta `200`: `InvitationResponse` con `estado: "RECHAZADA"`. `403` · `404` · `409
INVITACION_NO_PENDIENTE`.

### `POST /invitations/{id}/cancel` — emisor
Respuesta `200`: `InvitationResponse` con `estado: "CANCELADA"`. `403` · `404` · `409
INVITACION_NO_PENDIENTE`.

## Impact

- `src/invitations/` (nuevo módulo): `InvitationsInboxScreen`, `SentInvitationsScreen`, hooks
  TanStack Query, API client.
- `src/players/ProfileStack.tsx`: gana la ruta `InvitationsInbox`; `MyProfileScreen` gana un botón
  "Mis invitaciones".
- `src/matches/MatchesStack.tsx`: gana la ruta `SentInvitations` (`encuentroId`);
  `MatchDetailScreen` gana un botón "Convocar jugadores" (organizador, solo `ABIERTO` y futuro).
- **Reordenamiento del roadmap de 2ª ola** (nota de coordinación, no un cambio de alcance de este
  change): al escribir este proposal se detectó que `teams` necesita `GET /subscriptions/me` para
  gatear "crear equipo" (solo Premium) — por eso `subscriptions` debe construirse antes que `teams`,
  no después como decía el roadmap previo. Orden corregido: `invitations` (este change) →
  `subscriptions` → `teams` (extiende esta bandeja con `EQUIPO`) → `tournaments` (extiende esta
  bandeja con `TORNEO`).
- Sin cambios en backend.
