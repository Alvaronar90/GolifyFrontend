# teams Specification

## Purpose

Equipos: jugadores Premium crean equipos con capitán y roster curado por invitación, con búsqueda,
edición, salida/expulsión de miembros y disolución — prerrequisito directo de `tournaments`
(unidad de inscripción).

## Requirements

### Requirement: Creación de equipo por jugador Premium
**Repos afectados:** Frontend

El sistema SHALL ofrecer "crear equipo" (`POST /teams`: nombre, descripción opcional,
ciudad/departamento estructurados) solo a usuarios con Premium activo (`GET /subscriptions/me`) —
el botón no se muestra a quien no lo tiene. `nombre` y `ciudad`/`departamento` MUST ser
obligatorios en el cliente antes de enviar. Un `403` del backend (rol sin permiso, red de
seguridad ante una verificación de cliente desactualizada) MUST mostrarse con un mensaje claro. Al
éxito, el creador SHALL verse como capitán en el nuevo equipo.

#### Scenario: Creación exitosa
- **GIVEN** un usuario con Premium activo en el formulario de creación
- **WHEN** completa nombre y ciudad/departamento válidos y envía
- **THEN** el sistema llama `POST /teams` y, al éxito, navega al detalle del nuevo equipo con el creador como capitán

#### Scenario: Sin Premium no ve la opción de crear
- **GIVEN** un usuario sin Premium
- **WHEN** abre la búsqueda de equipos
- **THEN** no ve la acción "Crear equipo"

#### Scenario: Datos incompletos bloqueados en cliente
- **WHEN** el usuario intenta enviar sin nombre o sin ciudad
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: 403 del backend como red de seguridad
- **WHEN** `POST /teams` responde `403`
- **THEN** se muestra un mensaje explicando que se necesita Premium para crear equipos

#### Scenario: Error de red al crear
- **WHEN** `POST /teams` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

### Requirement: Búsqueda de equipos visibles
**Repos afectados:** Frontend

El sistema SHALL ofrecer una búsqueda de equipos (`GET /teams?ciudad=&cursor=`), con filtro
opcional por ciudad, paginada por cursor con una acción explícita "cargar más" (mismo patrón que
`courts`/`bookings`/`matches`/`invitations`).

#### Scenario: Búsqueda con filtro de ciudad
- **GIVEN** equipos visibles en varias ciudades
- **WHEN** el usuario filtra por una ciudad
- **THEN** el sistema consulta `GET /teams?ciudad=...` y muestra solo los equipos de esa ciudad

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `siguienteCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Búsqueda sin resultados
- **WHEN** no hay equipos que coincidan con el filtro
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red al buscar
- **WHEN** `GET /teams` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Detalle de equipo con roster
**Repos afectados:** Frontend

El sistema SHALL mostrar el detalle de un equipo (`GET /teams/{id}`): datos del equipo, capitán
(`capitanNombre`/`capitanFotoUrl`, con estado por defecto si `null`, navegable a su perfil de
`players`), y el roster completo con el rol de cada miembro (`nombre`/`fotoUrl` por cada uno, mismo
tratamiento de `null`, navegables). El detalle SHALL ser consultable aunque el equipo esté
`DISUELTO` o no visible en búsqueda. Un `404` MUST mostrarse como "equipo no disponible".

#### Scenario: Ver el detalle con roster completo
- **GIVEN** un equipo con capitán y dos miembros, todos con perfil completado
- **WHEN** se consulta su detalle
- **THEN** se muestran los tres integrantes con su rol, nombre y foto

#### Scenario: Miembro sin perfil completado
- **GIVEN** un miembro del roster que nunca completó su perfil
- **WHEN** se muestra en el detalle
- **THEN** se ve un estado por defecto para ese miembro (nombre genérico, avatar por defecto), sin error

#### Scenario: Equipo disuelto sigue siendo consultable
- **GIVEN** un equipo `DISUELTO`
- **WHEN** uno de sus ex miembros consulta su detalle
- **THEN** el detalle se muestra normalmente, sin acciones de edición/salida/expulsión disponibles

#### Scenario: Equipo inexistente
- **WHEN** `GET /teams/{id}` responde `404`
- **THEN** se muestra un estado "equipo no disponible"

#### Scenario: Error de red al consultar el detalle
- **WHEN** `GET /teams/{id}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Mis equipos
**Repos afectados:** Frontend

El sistema SHALL mostrar el listado propio de equipos (`GET /teams/mine`, sin paginar), tanto los
que el usuario capitanea como aquellos donde es miembro, indicando su relación en cada uno.

#### Scenario: Equipos propios con relación distinta
- **GIVEN** un usuario que capitanea un equipo y es miembro de otro
- **WHEN** abre "Mis equipos"
- **THEN** ve ambos, cada uno indicando si es capitán o miembro

#### Scenario: Sin equipos propios
- **WHEN** el usuario no capitanea ni integra ningún equipo
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red en mis equipos
- **WHEN** `GET /teams/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Edición del equipo por el capitán
**Repos afectados:** Frontend

El sistema SHALL ofrecer edición (`PUT /teams/{id}`) solo al capitán de un equipo `ACTIVO`, con el
mismo formulario y validaciones que la creación, precargado con los datos actuales. Un equipo
`DISUELTO` MUST NOT mostrar la acción de editar.

#### Scenario: Edición exitosa
- **GIVEN** el formulario de edición precargado con los datos actuales de un equipo propio
- **WHEN** el capitán cambia un campo y guarda
- **THEN** el sistema llama `PUT /teams/{id}` y, al éxito, el detalle refleja los datos actualizados

#### Scenario: Equipo disuelto no ofrece editar
- **GIVEN** un equipo `DISUELTO`
- **WHEN** su ex capitán consulta el detalle
- **THEN** no se ofrece la acción de editar

### Requirement: Salida y expulsión de miembros
**Repos afectados:** Frontend

El sistema SHALL ofrecer "salir del equipo" (`POST /teams/{id}/leave`) a un miembro no capitán de
un equipo `ACTIVO`, y "expulsar" (`DELETE /teams/{id}/members/{usuarioId}`) solo al capitán, para
cualquier miembro salvo a sí mismo. El capitán MUST NOT ver la opción de salirse (debe disolver el
equipo en su lugar).

#### Scenario: Miembro sale del equipo
- **GIVEN** un equipo `ACTIVO` donde el usuario es miembro no capitán
- **WHEN** presiona "Salir"
- **THEN** el sistema llama `POST /teams/{id}/leave` y, al éxito, deja de aparecer en el roster

#### Scenario: El capitán no ve la opción de salir
- **GIVEN** el detalle de un equipo visto por su propio capitán
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece la acción "Salir"

#### Scenario: Capitán expulsa a un miembro
- **GIVEN** un equipo `ACTIVO` con un miembro, visto por el capitán
- **WHEN** el capitán lo expulsa
- **THEN** el sistema llama `DELETE /teams/{id}/members/{usuarioId}` y, al éxito, ese usuario deja de aparecer en el roster

#### Scenario: Un miembro no capitán no ve la opción de expulsar
- **GIVEN** el detalle de un equipo visto por un miembro que no es el capitán
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece ninguna acción de expulsar a otros miembros

#### Scenario: Error de red al salir o expulsar
- **WHEN** `POST /teams/{id}/leave` o `DELETE /teams/{id}/members/{usuarioId}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Disolución del equipo
**Repos afectados:** Frontend

El sistema SHALL ofrecer "disolver equipo" (`POST /teams/{id}/disband`) solo al capitán de un
equipo `ACTIVO`, con un diálogo de confirmación previo explícito. Un `409` (ya disuelto) MUST
mostrarse reflejando el estado real, no como error genérico.

#### Scenario: Disolución exitosa
- **GIVEN** el capitán de un equipo `ACTIVO` en su detalle
- **WHEN** confirma la disolución
- **THEN** el sistema llama `POST /teams/{id}/disband` y, al éxito, el detalle refleja `DISUELTO` sin acciones de gestión disponibles

#### Scenario: Confirmación previa a disolver
- **GIVEN** el capitán de un equipo `ACTIVO`
- **WHEN** presiona "Disolver equipo"
- **THEN** se le pide confirmación explícita antes de llamar al backend

#### Scenario: Disolución sobre un equipo ya disuelto
- **WHEN** `POST /teams/{id}/disband` responde `409`
- **THEN** se muestra un mensaje explicando que el equipo ya estaba disuelto, y el detalle refleja `DISUELTO`
