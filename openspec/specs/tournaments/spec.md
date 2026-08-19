# tournaments Specification

## Purpose

Torneos por equipos: jugadores Premium organizan un torneo con cupo de equipos, equipos se
inscriben por invitación aceptada por su capitán, el organizador puede cancelarlo, y el torneo se
suspende automáticamente si la suscripción Premium del organizador vence — cierra la 2ª ola del
roadmap. Cuadros, resultados y tabla de posiciones pertenecen a una capability futura
(`add-tournament-brackets`).

## Requirements

### Requirement: Creación de torneo por jugador Premium
**Repos afectados:** Frontend

El sistema SHALL ofrecer "crear torneo" (`POST /tournaments`: nombre, descripción opcional,
ciudad/departamento estructurados, fecha de inicio futura, cupo máximo de equipos mínimo 2) solo a
usuarios con Premium activo (`GET /subscriptions/me`, mismo criterio que `teams`) — el botón no se
muestra a quien no lo tiene. `nombre`, `ciudad`/`departamento`, `fechaInicio` (futura) y `cupoMaximoEquipos`
(>=2) MUST validarse en cliente antes de enviar. Un `403` del backend MUST mostrarse como red de
seguridad con un mensaje claro.

#### Scenario: Creación exitosa
- **GIVEN** un usuario con Premium activo en el formulario de creación
- **WHEN** completa nombre, ciudad, fecha futura y cupo válidos y envía
- **THEN** el sistema llama `POST /tournaments` y, al éxito, navega al detalle del nuevo torneo

#### Scenario: Sin Premium no ve la opción de crear
- **GIVEN** un usuario sin Premium
- **WHEN** abre la búsqueda de torneos
- **THEN** no ve la acción "Crear torneo"

#### Scenario: Fecha de inicio pasada bloqueada en cliente
- **WHEN** el usuario intenta enviar con una fecha de inicio pasada
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: Cupo menor a 2 bloqueado en cliente
- **WHEN** el usuario intenta enviar con un cupo máximo de equipos menor a 2
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: 403 del backend como red de seguridad
- **WHEN** `POST /tournaments` responde `403`
- **THEN** se muestra un mensaje explicando que se necesita Premium para crear torneos

#### Scenario: Error de red al crear
- **WHEN** `POST /tournaments` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

### Requirement: Edición del torneo por el organizador
**Repos afectados:** Frontend

El sistema SHALL ofrecer edición (`PUT /tournaments/{id}`) solo al organizador de un torneo
`ABIERTO`, con el mismo formulario y validaciones que la creación, precargado con los datos
actuales. Un `409` porque el cupo editado quedaría por debajo de los equipos ya inscritos MUST
mostrarse como mensaje específico. Un torneo `CANCELADO`, `SUSPENDIDO`, `EN_CURSO` o `FINALIZADO`
MUST NOT mostrar la acción de editar.

#### Scenario: Edición exitosa
- **GIVEN** el formulario de edición precargado con los datos actuales de un torneo `ABIERTO` propio
- **WHEN** el organizador cambia un campo y guarda
- **THEN** el sistema llama `PUT /tournaments/{id}` y, al éxito, el detalle refleja los datos actualizados

#### Scenario: Reducir el cupo por debajo de los inscritos
- **WHEN** `PUT /tournaments/{id}` responde `409` porque el nuevo cupo es menor a los equipos ya inscritos
- **THEN** se muestra un mensaje explicando que el cupo no puede ser menor a los equipos ya inscritos

#### Scenario: Torneo no editable fuera de ABIERTO
- **GIVEN** un torneo `CANCELADO`, `SUSPENDIDO`, `EN_CURSO` o `FINALIZADO`
- **WHEN** su organizador consulta el detalle
- **THEN** no se ofrece la acción de editar

### Requirement: Búsqueda de torneos
**Repos afectados:** Frontend

El sistema SHALL ofrecer una búsqueda de torneos `ABIERTO` con fecha de inicio futura (`GET
/tournaments?ciudad=&cursor=`), con filtro opcional por ciudad, paginada por cursor con una acción
explícita "cargar más" (mismo patrón que `courts`/`bookings`/`matches`/`invitations`/`teams`).

#### Scenario: Búsqueda con filtro de ciudad
- **GIVEN** torneos `ABIERTO` futuros en varias ciudades
- **WHEN** el usuario filtra por una ciudad
- **THEN** el sistema consulta `GET /tournaments?ciudad=...` y muestra solo los torneos de esa ciudad

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Búsqueda sin resultados
- **WHEN** no hay torneos que coincidan con el filtro
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red al buscar
- **WHEN** `GET /tournaments` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Detalle de torneo con equipos inscritos
**Repos afectados:** Frontend

El sistema SHALL mostrar el detalle de un torneo (`GET /tournaments/{id}`): datos del torneo,
organizador (`organizadorNombre`/`organizadorFotoUrl`, con estado por defecto si `null`, navegable
a su perfil de `players`), y la lista de equipos inscritos con el capitán de cada uno
(`capitanNombre`/`capitanFotoUrl`, mismo tratamiento, navegable), cada equipo navegable a su propio
detalle en `teams`. El detalle SHALL ser consultable en cualquier estado. `SUSPENDIDO` MUST mostrar
un mensaje explicando que el organizador perdió su Premium y que se reactivará automáticamente si
la recupera. Un `404` MUST mostrarse como "torneo no disponible".

#### Scenario: Ver el detalle con equipos inscritos
- **GIVEN** un torneo con dos equipos inscritos, cada uno con capitán con perfil completado
- **WHEN** se consulta su detalle
- **THEN** se muestran ambos equipos con el nombre y foto de su capitán, navegables

#### Scenario: Torneo suspendido explica el motivo
- **GIVEN** un torneo `SUSPENDIDO`
- **WHEN** se consulta su detalle
- **THEN** se muestra un mensaje explicando que el organizador perdió su Premium y que se reactivará automáticamente si lo recupera

#### Scenario: Torneo inexistente
- **WHEN** `GET /tournaments/{id}` responde `404`
- **THEN** se muestra un estado "torneo no disponible"

#### Scenario: Error de red al consultar el detalle
- **WHEN** `GET /tournaments/{id}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Mis torneos
**Repos afectados:** Frontend

El sistema SHALL mostrar el listado de torneos organizados por el usuario autenticado (`GET
/tournaments/mine`, sin paginar), en cualquier estado.

#### Scenario: Torneos propios
- **GIVEN** un usuario que organiza dos torneos
- **WHEN** abre "Mis torneos"
- **THEN** ve ambos torneos

#### Scenario: Sin torneos propios
- **WHEN** el usuario no organiza ningún torneo
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red en mis torneos
- **WHEN** `GET /tournaments/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Cancelación del torneo por el organizador
**Repos afectados:** Frontend

El sistema SHALL ofrecer "cancelar torneo" (`POST /tournaments/{id}/cancel`) al organizador de un
torneo `ABIERTO`, `SUSPENDIDO` o `EN_CURSO`, con un diálogo de confirmación previo explícito. Un
`409` (ya `CANCELADO` o `FINALIZADO`) MUST reflejar el estado real, no como error genérico.

#### Scenario: Cancelación exitosa
- **GIVEN** el organizador de un torneo `ABIERTO` en su detalle
- **WHEN** confirma la cancelación
- **THEN** el sistema llama `POST /tournaments/{id}/cancel` y, al éxito, el detalle refleja `CANCELADO`

#### Scenario: Confirmación previa a cancelar
- **GIVEN** el organizador de un torneo cancelable
- **WHEN** presiona "Cancelar torneo"
- **THEN** se le pide confirmación explícita antes de llamar al backend

#### Scenario: Cancelación de un torneo en curso
- **GIVEN** un torneo `EN_CURSO`
- **WHEN** su organizador lo cancela
- **THEN** el sistema llama `POST /tournaments/{id}/cancel` y, al éxito, el detalle refleja `CANCELADO`

#### Scenario: Cancelación sobre un torneo ya finalizado
- **WHEN** `POST /tournaments/{id}/cancel` responde `409`
- **THEN** se muestra un mensaje explicando que el torneo ya no se puede cancelar, y el detalle refleja su estado real

### Requirement: Retiro de un equipo inscrito
**Repos afectados:** Frontend

El sistema SHALL ofrecer "retirar mi equipo" (`DELETE /tournaments/{id}/teams/{equipoId}`) al
capitán de un equipo inscrito en un torneo `ABIERTO`, visible solo si el usuario capitanea alguno
de los equipos inscritos. Un torneo no `ABIERTO` MUST NOT mostrar esta acción.

#### Scenario: Retiro exitoso
- **GIVEN** un torneo `ABIERTO` con un equipo inscrito capitaneado por el usuario
- **WHEN** presiona "Retirar mi equipo"
- **THEN** el sistema llama `DELETE /tournaments/{id}/teams/{equipoId}` y, al éxito, el equipo desaparece de la lista de inscritos

#### Scenario: Torneo no ABIERTO no ofrece retirar
- **GIVEN** un torneo `SUSPENDIDO`, `EN_CURSO`, `CANCELADO` o `FINALIZADO` con un equipo propio inscrito
- **WHEN** se consulta su detalle
- **THEN** no se ofrece la acción de retirar

#### Scenario: Error de red al retirar
- **WHEN** `DELETE /tournaments/{id}/teams/{equipoId}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
