## ADDED Requirements

### Requirement: Solicitud de aprobación como dueño de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /courts/owner-applications` y `GET /courts/owner-applications/me` (contrato ya archivado en el backend, change-id `add-court-owner-approval`).

Al registrarse con rol `DUENO_CANCHA`, la app SHALL disparar automáticamente el envío de la solicitud de aprobación como dueño, de forma best-effort (un fallo no bloquea el registro ya completado). El panel de canchas propias SHALL consultar el estado de la solicitud del usuario y, si no existe ninguna (por ejemplo porque el envío automático falló), SHALL ofrecer un botón para enviarla manualmente. Si la solicitud existe y está `RECHAZADO`, la app SHALL ofrecer un botón para reenviarla (mismo endpoint).

#### Scenario: Envío automático al registrarse como dueño de cancha
- **GIVEN** un usuario que completa el registro combinado eligiendo rol `DUENO_CANCHA`
- **WHEN** el registro y login se completan exitosamente
- **THEN** la app envía automáticamente `POST /courts/owner-applications`, sin bloquear la navegación si falla

#### Scenario: Envío manual cuando no hay ninguna solicitud
- **GIVEN** un `DUENO_CANCHA` cuyo `GET /courts/owner-applications/me` responde `404`
- **WHEN** abre el panel de canchas propias
- **THEN** ve un botón para enviar su solicitud manualmente

#### Scenario: Reenvío tras rechazo
- **GIVEN** un `DUENO_CANCHA` cuya solicitud está `RECHAZADO`
- **WHEN** toca el botón de reenviar
- **THEN** la app llama `POST /courts/owner-applications` de nuevo y la solicitud vuelve a `PENDIENTE`

### Requirement: Administración de solicitudes de dueño de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `GET /courts/owner-applications?estado=`, `POST /courts/owner-applications/{usuarioId}/approve` y `.../reject` (contrato ya archivado en el backend, change-id `add-court-owner-approval`).

Un `ADMIN` SHALL poder ver, desde su perfil, una pantalla que lista las solicitudes pendientes (nombre y foto del solicitante cuando su perfil esté completado) y aprobar o rechazar cada una individualmente, reflejando el resultado en la lista sin recargar manualmente.

#### Scenario: Admin ve el listado de solicitudes pendientes
- **GIVEN** un `ADMIN` autenticado
- **WHEN** abre la pantalla de administración de solicitudes de dueño de cancha
- **THEN** ve la lista de solicitudes `PENDIENTE` con nombre/foto de cada solicitante cuando estén disponibles

#### Scenario: Admin aprueba una solicitud
- **GIVEN** una solicitud `PENDIENTE` en la lista
- **WHEN** el admin toca "Aprobar"
- **THEN** la app llama `POST /courts/owner-applications/{usuarioId}/approve` y la solicitud desaparece de la lista de pendientes

#### Scenario: Admin rechaza una solicitud
- **GIVEN** una solicitud `PENDIENTE` en la lista
- **WHEN** el admin toca "Rechazar"
- **THEN** la app llama `POST /courts/owner-applications/{usuarioId}/reject` y la solicitud desaparece de la lista de pendientes

## MODIFIED Requirements

### Requirement: Panel de canchas propias del dueño
**Repos afectados:** Frontend + Backend
**Frontend debe:** consultar `GET /courts/owner-applications/me` (contrato ya archivado en el backend, change-id `add-court-owner-approval`) antes de mostrar el contenido de gestión de canchas.

Para un usuario con rol `DUENO_CANCHA`, la tab "Canchas" SHALL mostrar su panel de gestión en vez de
la búsqueda de jugador. El panel SHALL bifurcar según el estado de su solicitud de aprobación como
dueño: sin ninguna solicitud enviada, muestra la acción de enviarla; `PENDIENTE`, muestra un mensaje
de espera sin acceso al listado de canchas; `RECHAZADO`, muestra el motivo y una acción para
reenviarla; `APROBADO`, muestra la lista de todas sus canchas (`GET /courts/mine`, incluidas las
`INACTIVA`, con su estado visible) y accesos a registrar una nueva cancha y editar/activar cada una
existente. Un dueño `APROBADO` sin canchas registradas SHALL ver un estado vacío que invita a
registrar la primera, no un error.

#### Scenario: Dueño con canchas propias
- **GIVEN** un usuario `DUENO_CANCHA` `APROBADO` con canchas `ACTIVA` e `INACTIVA`
- **WHEN** abre la tab "Canchas"
- **THEN** ve su panel con ambas canchas y su estado, no la búsqueda de jugador

#### Scenario: Dueño aprobado sin canchas todavía
- **GIVEN** un usuario `DUENO_CANCHA` `APROBADO` sin canchas registradas
- **WHEN** abre la tab "Canchas"
- **THEN** ve un estado vacío con una acción para registrar su primera cancha

#### Scenario: Dueño con solicitud pendiente
- **GIVEN** un usuario `DUENO_CANCHA` con solicitud `PENDIENTE`
- **WHEN** abre la tab "Canchas"
- **THEN** ve un mensaje de espera, sin acceso al listado ni al registro de canchas

#### Scenario: Usuario que no es dueño ve la búsqueda, no el panel
- **GIVEN** un usuario autenticado con rol distinto de `DUENO_CANCHA`
- **WHEN** abre la tab "Canchas"
- **THEN** ve la pantalla de búsqueda de canchas, nunca el panel de gestión

#### Scenario: Error de red al listar canchas propias
- **WHEN** `GET /courts/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Registro de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** manejar los nuevos `403` de `POST /courts` (sin solicitud / pendiente / rechazada) con un mensaje específico por caso (contrato ya archivado en el backend, change-id `add-court-owner-approval`).

El panel del dueño SHALL ofrecer un formulario para registrar una cancha (`POST /courts`), visible
únicamente cuando su solicitud de dueño está `APROBADO`, con nombre, descripción opcional,
dirección, y ciudad/departamento seleccionados del mismo catálogo estructurado de la búsqueda (no
texto libre). `nombre` y `dirección` MUST ser obligatorios en el cliente antes de enviar, espejando
la validación `400` del servidor. Al éxito, la nueva cancha SHALL aparecer en el panel sin recargar
manualmente.

#### Scenario: Registro exitoso
- **GIVEN** un dueño `APROBADO` con el formulario de registro completo
- **WHEN** lo envía
- **THEN** el sistema llama `POST /courts` y, al éxito, la nueva cancha aparece en el panel de canchas propias

#### Scenario: Envío sin campos obligatorios
- **WHEN** el dueño intenta enviar sin `nombre` o sin `dirección`
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: Error de red al registrar
- **WHEN** `POST /courts` falla por error de red
- **THEN** se muestra un mensaje de error visible, se conservan los datos ya ingresados, y se permite reintentar
