## Purpose

Invitar jugadores registrados a un encuentro propio, y gestionar las invitaciones recibidas
(bandeja, aceptar, rechazar) — el primer paso social de la 2ª ola del roadmap, limitado a
`ENCUENTRO` (el único tipo de objetivo habilitado por el backend hoy).

## ADDED Requirements

### Requirement: Bandeja de invitaciones recibidas
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla "Mis invitaciones" con las invitaciones recibidas por el
usuario autenticado (`GET /invitations?estado=&cursor=`), con filtro opcional por estado y
paginación por cursor con una acción explícita "cargar más" (mismo patrón que `courts`/
`bookings`/`matches`), mostrando el objetivo, el emisor (`emisorNombre`/`emisorFotoUrl`, con estado
por defecto si `null`, navegable a su perfil de `players`), el estado y la fecha de creación.

#### Scenario: Bandeja con invitaciones
- **GIVEN** un usuario con invitaciones recibidas
- **WHEN** abre "Mis invitaciones"
- **THEN** ve la lista ordenada de la más reciente a la más antigua, con emisor, estado y fecha

#### Scenario: Filtro por estado
- **GIVEN** un usuario con invitaciones en varios estados
- **WHEN** filtra por `PENDIENTE`
- **THEN** el sistema consulta `GET /invitations?estado=PENDIENTE` y muestra solo esas

#### Scenario: Cargar más
- **GIVEN** una bandeja cuya respuesta incluye `siguienteCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Bandeja vacía
- **WHEN** el usuario no tiene invitaciones recibidas
- **THEN** se muestra un estado vacío explícito

#### Scenario: Emisor sin perfil completado
- **GIVEN** una invitación cuyo emisor nunca completó su perfil
- **WHEN** se muestra en la bandeja
- **THEN** se ve un estado por defecto para el emisor (nombre genérico, avatar por defecto), sin error

#### Scenario: Error de red en la bandeja
- **WHEN** `GET /invitations` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Aceptar y rechazar invitación
**Repos afectados:** Frontend

Desde la bandeja, el receptor SHALL poder aceptar (`POST /invitations/{id}/accept`) o rechazar
(`POST /invitations/{id}/reject`) una invitación `PENDIENTE`. Un `409` de cupo lleno o encuentro no
vigente al aceptar MUST informar que la invitación sigue pendiente y puede reintentarse, sin
tratarse como error final.

#### Scenario: Aceptación exitosa
- **GIVEN** una invitación `PENDIENTE` en la bandeja
- **WHEN** el usuario la acepta
- **THEN** el sistema llama `POST /invitations/{id}/accept` y, al éxito, la invitación refleja `ACEPTADA`

#### Scenario: Rechazo exitoso
- **GIVEN** una invitación `PENDIENTE` en la bandeja
- **WHEN** el usuario la rechaza
- **THEN** el sistema llama `POST /invitations/{id}/reject` y, al éxito, la invitación refleja `RECHAZADA`

#### Scenario: Cupo lleno al aceptar
- **WHEN** `POST /invitations/{id}/accept` responde `409` (cupo lleno o encuentro no vigente)
- **THEN** se muestra un mensaje explicando que la invitación sigue pendiente y puede reintentarse, y la invitación permanece visible como `PENDIENTE`

#### Scenario: Error de red al aceptar o rechazar
- **WHEN** `POST /invitations/{id}/accept` o `/reject` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Convocar jugadores a un encuentro propio
**Repos afectados:** Frontend

Desde el detalle de un encuentro `ABIERTO` y futuro del que el usuario es organizador
(`matches`), el sistema SHALL ofrecer un botón "Convocar jugadores" que abre el panel de
invitaciones enviadas de ese encuentro (`GET
/invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=`, sin paginar) con un formulario para enviar
una nueva invitación (`POST /invitations`, pidiendo el `usuarioId` del receptor directamente — no
existe búsqueda de jugadores por nombre en el backend). Un `409` de receptor-ya-participa o
invitación-duplicada, y un `422` de autoinvitación, MUST mostrarse como estados distintos entre sí
y del error de red.

#### Scenario: Envío exitoso
- **GIVEN** el organizador de un encuentro `ABIERTO` futuro en el panel de convocatoria
- **WHEN** ingresa el `usuarioId` de un jugador y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "ENCUENTRO"` y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

#### Scenario: Receptor ya participa
- **WHEN** `POST /invitations` responde `409` porque el receptor ya participa en el encuentro
- **THEN** se muestra un mensaje explicando que ese jugador ya está en el encuentro

#### Scenario: Invitación pendiente duplicada
- **WHEN** `POST /invitations` responde `409` porque ya existe una invitación pendiente para ese receptor y ese encuentro
- **THEN** se muestra un mensaje explicando que ya se le envió una invitación pendiente

#### Scenario: Autoinvitación
- **WHEN** `POST /invitations` responde `422` porque el organizador se invitó a sí mismo
- **THEN** se muestra un mensaje explicando que no puede invitarse a sí mismo

#### Scenario: Cancelar una invitación enviada
- **GIVEN** una invitación `PENDIENTE` enviada por el organizador, visible en el panel
- **WHEN** la cancela
- **THEN** el sistema llama `POST /invitations/{id}/cancel` y, al éxito, la invitación refleja `CANCELADA`

#### Scenario: Error de red al convocar
- **WHEN** `POST /invitations` o `GET /invitations/sent` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
