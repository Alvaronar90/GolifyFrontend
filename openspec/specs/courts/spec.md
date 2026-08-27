# courts Specification

## Purpose

Búsqueda y detalle de canchas para jugadores, y panel de gestión (registro, edición,
activar/desactivar, listado propio) para dueños de cancha — la entrada al flujo de reserva y la
primera capability real para el rol `DUENO_CANCHA`.

## Requirements

### Requirement: Búsqueda de canchas por municipio
**Repos afectados:** Frontend

El sistema SHALL mostrar, para cualquier usuario autenticado, una pantalla de búsqueda de canchas
con el selector `UbicacionSelect` (departamento→municipio, catálogo real de `locations`, nunca
texto libre) que consulta `GET /courts?municipioId=...` y muestra únicamente canchas `ACTIVA` en
una lista paginada por cursor, con una acción explícita "cargar más" en vez de scroll infinito.

#### Scenario: Búsqueda con resultados
- **GIVEN** un usuario autenticado en la pantalla de búsqueda
- **WHEN** selecciona un departamento y un municipio
- **THEN** el sistema consulta `GET /courts?municipioId=...` y muestra la lista de canchas `ACTIVA` de ese municipio

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página con ese cursor y la agrega al final de la lista existente, sin reemplazarla

#### Scenario: Búsqueda sin resultados
- **GIVEN** un municipio sin canchas activas registradas
- **WHEN** se busca ese municipio
- **THEN** se muestra un estado vacío explícito con el nombre del municipio, no una lista en blanco indistinguible de un error

#### Scenario: Sin municipio seleccionado todavía
- **WHEN** la pantalla de búsqueda se abre por primera vez y el usuario no eligió ningún departamento/municipio
- **THEN** no se ejecuta ninguna búsqueda (`GET /courts` requiere `municipioId`), y se muestra el selector de ubicación vacío en vez de un estado de carga o de error

#### Scenario: Error de red al buscar
- **WHEN** `GET /courts` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin descartar el departamento/municipio ya seleccionado

#### Scenario: Error al cargar el catálogo de ubicación
- **WHEN** `UbicacionSelect` no puede cargar departamentos o municipios por error de red
- **THEN** el propio selector muestra su error con opción de reintentar (comportamiento ya existente del componente, reutilizado tal cual)

### Requirement: Detalle de cancha
**Repos afectados:** Frontend

El sistema SHALL mostrar, para cualquier usuario autenticado, el detalle de una cancha
(`GET /courts/{id}`): nombre, descripción, dirección, municipio/departamento (`municipioNombre`,
`departamentoNombre`), y los datos visibles de su dueño (`duenoNombre`, `duenoFotoUrl`), navegable
al perfil de ese dueño (`duenoUsuarioId`) usando la pantalla de perfil ajeno ya existente de
`players`. Si el dueño no completó su perfil (`duenoNombre`/`duenoFotoUrl` en `null`), la pantalla
SHALL mostrar un estado por defecto (nombre genérico, avatar por defecto) en vez de un espacio vacío
o un error. Una cancha inexistente o `INACTIVA` para quien no es su dueño (`404`) MUST mostrarse
como "cancha no disponible".

#### Scenario: Detalle de una cancha con dueño identificado
- **GIVEN** una cancha activa cuyo dueño completó su perfil
- **WHEN** se consulta su detalle
- **THEN** se muestran `municipioNombre`/`departamentoNombre` y el nombre/foto del dueño, navegable a su perfil

#### Scenario: Detalle con dueño sin perfil completado
- **GIVEN** una cancha activa cuyo dueño nunca completó su perfil
- **WHEN** se consulta su detalle
- **THEN** se muestra un estado por defecto para el dueño (nombre genérico, avatar por defecto), sin error

#### Scenario: Cancha no disponible
- **GIVEN** un id de cancha inexistente, o de una cancha `INACTIVA` cuyo solicitante no es su dueño
- **WHEN** se consulta su detalle
- **THEN** se muestra un estado "cancha no disponible" en vez del detalle

#### Scenario: Error de red al consultar el detalle
- **WHEN** `GET /courts/{id}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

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
**Frontend debe:** manejar los `403` de `POST /courts` (sin solicitud / pendiente / rechazada, contrato ya archivado en el backend, change-id `add-court-owner-approval`) y los `400` de ubicación inválida (departamento inexistente / municipio inexistente / municipio que no pertenece al departamento, contrato ya archivado en el backend, change-id `integrate-courts-locations-catalog`) con un mensaje específico por caso.

El panel del dueño SHALL ofrecer un formulario para registrar una cancha (`POST /courts`), visible
únicamente cuando su solicitud de dueño está `APROBADO`, con nombre, descripción opcional,
dirección, y ubicación seleccionada con `UbicacionSelect` (departamento→municipio, catálogo real de
`locations`, nunca texto libre). `nombre`, `dirección`, `departamentoId` y `municipioId` MUST ser
obligatorios en el cliente antes de enviar, espejando la validación `400` del servidor. Al éxito, la
nueva cancha SHALL aparecer en el panel sin recargar manualmente.

#### Scenario: Registro exitoso
- **GIVEN** un dueño `APROBADO` con el formulario de registro completo (incluida ubicación)
- **WHEN** lo envía
- **THEN** el sistema llama `POST /courts` con `departamentoId`/`municipioId` y, al éxito, la nueva cancha aparece en el panel de canchas propias

#### Scenario: Envío sin campos obligatorios
- **WHEN** el dueño intenta enviar sin `nombre`, sin `dirección`, o sin completar departamento/municipio
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: Error de red al registrar
- **WHEN** `POST /courts` falla por error de red
- **THEN** se muestra un mensaje de error visible, se conservan los datos ya ingresados, y se permite reintentar

### Requirement: Edición de cancha propia
**Repos afectados:** Frontend

El panel del dueño SHALL ofrecer edición de cada cancha propia (`PUT /courts/{id}`), con el mismo
formulario y validaciones que el registro (incluida la ubicación vía `UbicacionSelect`), precargado
con los datos actuales (`departamentoId`/`municipioId` de la cancha existente). Un `403` (cancha
ajena) o `404` (no existe) MUST mostrarse como estados distintos entre sí y del error de red.

#### Scenario: Edición exitosa
- **GIVEN** el formulario de edición precargado con los datos actuales de una cancha propia, incluida su ubicación
- **WHEN** el dueño cambia un campo y guarda
- **THEN** el sistema llama `PUT /courts/{id}` y, al éxito, el panel refleja los datos actualizados

#### Scenario: Edición de una cancha que ya no existe
- **GIVEN** un intento de editar una cancha que el backend responde con `404`
- **THEN** se muestra un estado "esta cancha ya no existe", distinto del error de red

### Requirement: Activar y desactivar cancha propia
**Repos afectados:** Frontend

El panel del dueño SHALL ofrecer una acción para cambiar el estado de cada cancha propia entre
`ACTIVA` e `INACTIVA` (`PATCH /courts/{id}/estado`), reflejando el nuevo estado en el panel sin
recargar manualmente, sin pantalla de confirmación adicional (la acción es reversible con el mismo
control).

#### Scenario: Desactivar una cancha activa
- **GIVEN** una cancha `ACTIVA` en el panel del dueño
- **WHEN** el dueño la desactiva
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `INACTIVA` y el panel refleja el nuevo estado

#### Scenario: Reactivar una cancha inactiva
- **GIVEN** una cancha `INACTIVA` en el panel del dueño
- **WHEN** el dueño la reactiva
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `ACTIVA` y el panel refleja el nuevo estado

#### Scenario: Error de red al cambiar el estado
- **WHEN** `PATCH /courts/{id}/estado` falla por error de red
- **THEN** se muestra un mensaje de error y el estado mostrado en el panel no cambia hasta que la operación tenga éxito
