## MODIFIED Requirements

### Requirement: Bandeja de invitaciones recibidas
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla "Mis invitaciones" con las invitaciones recibidas por el
usuario autenticado (`GET /invitations?estado=&cursor=`), con filtro opcional por estado y
paginación por cursor con una acción explícita "cargar más" (mismo patrón que `courts`/
`bookings`/`matches`), mostrando el objetivo, el emisor (`emisorNombre`/`emisorFotoUrl`, con estado
por defecto si `null`, navegable a su perfil de `players`), el estado y la fecha de creación. Para
una invitación con `tipoObjetivo: "EQUIPO"`, el link al objetivo SHALL apuntar al detalle de ese
equipo (`teams`) en vez de al de un encuentro.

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

#### Scenario: Invitación a un equipo enlaza al equipo
- **GIVEN** una invitación `PENDIENTE` con `tipoObjetivo: "EQUIPO"` en la bandeja
- **WHEN** el usuario presiona el link del objetivo
- **THEN** navega al detalle de ese equipo, no al de un encuentro

#### Scenario: Error de red en la bandeja
- **WHEN** `GET /invitations` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

## ADDED Requirements

### Requirement: Convocar miembros a un equipo propio
**Repos afectados:** Frontend

Desde el detalle de un equipo `ACTIVO` del que el usuario es capitán (`teams`), el sistema SHALL
ofrecer un botón "Invitar miembros" que abre el panel de invitaciones enviadas de ese equipo (`GET
/invitations/sent?tipoObjetivo=EQUIPO&objetivoId=`, sin paginar) con un formulario para enviar una
nueva invitación (`POST /invitations` con `tipoObjetivo: "EQUIPO"`, pidiendo el `usuarioId` del
receptor directamente — no existe búsqueda de jugadores por nombre en el backend, mismo criterio
que la convocatoria de encuentros). Un `409` de receptor-ya-miembro o invitación-duplicada, y un
`409` de equipo no vigente (disuelto), MUST mostrarse como estados distintos entre sí y del error de
red.

#### Scenario: Envío exitoso a un miembro
- **GIVEN** el capitán de un equipo `ACTIVO` en el panel de invitación
- **WHEN** ingresa el `usuarioId` de un jugador y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "EQUIPO"` y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

#### Scenario: Receptor ya es miembro
- **WHEN** `POST /invitations` responde `409` porque el receptor ya es miembro del equipo
- **THEN** se muestra un mensaje explicando que ese jugador ya es miembro

#### Scenario: Invitación pendiente duplicada al equipo
- **WHEN** `POST /invitations` responde `409` porque ya existe una invitación pendiente para ese receptor y ese equipo
- **THEN** se muestra un mensaje explicando que ya se le envió una invitación pendiente

#### Scenario: Equipo disuelto no admite convocatoria
- **WHEN** `POST /invitations` responde `409` porque el equipo ya está `DISUELTO`
- **THEN** se muestra un mensaje explicando que el equipo ya no está activo

#### Scenario: Cancelar una invitación de equipo enviada
- **GIVEN** una invitación `PENDIENTE` de tipo `EQUIPO` enviada por el capitán, visible en el panel
- **WHEN** la cancela
- **THEN** el sistema llama `POST /invitations/{id}/cancel` y, al éxito, la invitación refleja `CANCELADA`

#### Scenario: Error de red al convocar miembros
- **WHEN** `POST /invitations` o `GET /invitations/sent` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
