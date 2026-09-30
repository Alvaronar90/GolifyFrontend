# teams Specification

## Purpose

Equipos: jugadores Premium crean equipos con capitán y roster curado por invitación, con búsqueda,
edición, salida/expulsión de miembros y disolución — prerrequisito directo de `tournaments`
(unidad de inscripción).
## Requirements
### Requirement: Creación de equipo por jugador Premium
**Repos afectados:** Frontend
**Frontend debe:** reemplazar el selector local de ciudad por `UbicacionSelect` (departamento →
municipio, catálogo de `locations`), preseleccionado con la ubicación del perfil
(`GET /players/me`), y enviar `ciudad`/`departamento` como el `descripcion` del catálogo — el
contrato de `POST /teams` (change-id `equipos-invitacion-escudo`) no cambia.

El sistema SHALL ofrecer "crear equipo" (`POST /teams`: nombre, descripción opcional,
ciudad/departamento, `categoria` obligatoria) solo a usuarios con Premium activo
(`GET /subscriptions/me`) — el botón no se muestra a quien no lo tiene. La ubicación SHALL elegirse
con `UbicacionSelect` (nunca texto libre ni lista local), arrancando con el departamento/municipio
del perfil del usuario si lo tiene; al editar, SHALL precargarse buscando en el catálogo el
`departamento`/`ciudad` guardados en el equipo. `nombre`, departamento/municipio y `categoria` MUST
ser obligatorios en el cliente antes de enviar. Un `403` del backend (rol sin permiso, red de
seguridad ante una verificación de cliente desactualizada) MUST mostrarse con un mensaje claro. Al
éxito, el creador SHALL verse como capitán en el nuevo equipo.

#### Scenario: Creación exitosa
- **GIVEN** un usuario con Premium activo en el formulario de creación
- **WHEN** completa nombre, departamento/municipio y `categoria` válidos y envía
- **THEN** el sistema llama `POST /teams` con `ciudad`/`departamento` iguales a los nombres del catálogo y, al éxito, navega al detalle del nuevo equipo con el creador como capitán

#### Scenario: Ubicación preseleccionada desde el perfil
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre el formulario de creación de equipo
- **THEN** `UbicacionSelect` muestra Nariño / Pasto ya elegidos, y el usuario puede cambiarlos antes de enviar

#### Scenario: Edición precarga la ubicación guardada
- **GIVEN** un equipo guardado con `departamento` "Nariño" y `ciudad` "Pasto"
- **WHEN** el capitán abre el formulario de edición
- **THEN** `UbicacionSelect` muestra Nariño / Pasto, resueltos contra el catálogo de `locations`

#### Scenario: Sin Premium no ve la opción de crear
- **GIVEN** un usuario sin Premium
- **WHEN** abre la búsqueda de equipos
- **THEN** no ve la acción "Crear equipo"

#### Scenario: Datos incompletos bloqueados en cliente
- **WHEN** el usuario intenta enviar sin nombre, sin departamento/municipio o sin `categoria`
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente (para la ubicación: "Elegí el departamento y el municipio."), sin llamar al backend

#### Scenario: 403 del backend como red de seguridad
- **WHEN** `POST /teams` responde `403`
- **THEN** se muestra un mensaje explicando que se necesita Premium para crear equipos

#### Scenario: Error de red al crear
- **WHEN** `POST /teams` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

#### Scenario: Error al cargar el catálogo de ubicación
- **WHEN** `UbicacionSelect` no puede cargar departamentos o municipios por error de red
- **THEN** el propio selector muestra su error con opción de reintentar, y el envío sigue bloqueado mientras falte la ubicación

### Requirement: Búsqueda de equipos visibles
**Repos afectados:** Frontend
**Frontend debe:** reemplazar el filtro local de ciudad por `UbicacionSelect` con opción "Todos",
preseleccionado con la ubicación del perfil, y enviar `ciudad`/`departamento` como el `descripcion`
del catálogo — el contrato de `GET /teams` no cambia.

El sistema SHALL ofrecer una búsqueda de equipos
(`GET /teams?ciudad=&departamento=&categoria=&nombre=&cursor=`), con filtros opcionales combinables
por ubicación (departamento y municipio con `UbicacionSelect`, incluida la opción "Todos" en cada
nivel), categoría y nombre (coincidencia parcial), paginada por cursor con una acción explícita
"cargar más" (mismo patrón que `courts`/`bookings`/`matches`/`invitations`). El filtro de ubicación
SHALL arrancar con el departamento/municipio del perfil del usuario, y la primera consulta MUST
esperar a que el perfil se resuelva (mostrando estado de carga) para no mostrar resultados sin
filtrar que luego se reemplazan. Esta pantalla MUST NOT mostrarse a un usuario con rol
`JUGADOR_BASICO` — ese rol ve "mis equipos" en su lugar (ver "Mis equipos").

#### Scenario: Ubicación del perfil preseleccionada
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la búsqueda de equipos
- **THEN** el selector muestra Nariño / Pasto y la primera consulta es `GET /teams?ciudad=Pasto&departamento=Nariño`, sin una consulta previa sin filtro

#### Scenario: Perfil sin ubicación
- **GIVEN** un usuario cuyo perfil no tiene departamento ni municipio
- **WHEN** abre la búsqueda de equipos
- **THEN** el selector muestra "Todos" y la consulta no incluye `ciudad` ni `departamento`

#### Scenario: Búsqueda con filtro de ciudad
- **GIVEN** equipos visibles en varias ciudades
- **WHEN** el usuario elige un departamento y un municipio
- **THEN** el sistema consulta `GET /teams?ciudad=...&departamento=...` y muestra solo los equipos de esa ubicación

#### Scenario: Quitar el filtro de ubicación
- **WHEN** el usuario elige "Todos" en departamento
- **THEN** el municipio también queda en "Todos" y el sistema consulta `GET /teams` sin `ciudad` ni `departamento`

#### Scenario: Búsqueda con filtro de categoría
- **GIVEN** equipos de distintas categorías
- **WHEN** el usuario filtra por una categoría
- **THEN** el sistema consulta `GET /teams?categoria=...` y muestra solo los equipos de esa categoría

#### Scenario: Búsqueda por nombre
- **GIVEN** equipos con nombres distintos
- **WHEN** el usuario escribe un nombre parcial
- **THEN** el sistema consulta `GET /teams?nombre=...` y muestra solo los equipos que coinciden

#### Scenario: Un jugador básico no ve esta pantalla
- **GIVEN** un usuario autenticado con rol `JUGADOR_BASICO`
- **WHEN** abre la tab "Equipos"
- **THEN** ve "mis equipos" directamente, nunca la búsqueda pública

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `siguienteCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Búsqueda sin resultados
- **WHEN** no hay equipos que coincidan con el filtro
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red al buscar
- **WHEN** `GET /teams` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin descartar la ubicación elegida

### Requirement: Subida de escudo del equipo
**Repos afectados:** Frontend + Backend
**Frontend debe:** implementar la subida de escudo (`POST /teams/{id}/escudo`,
`multipart/form-data`, campo `archivo`) en el detalle del equipo, visible solo para su capitán con
el equipo `ACTIVO`; mostrar el escudo donde el equipo ya se muestra (detalle, "mis equipos",
búsqueda); manejar 400 explicando formato o tamaño no soportado.

El capitán de un equipo `ACTIVO` SHALL poder elegir una imagen de su galería y subirla como escudo
del equipo. Mientras no haya escudo subido, el equipo SHALL mostrar un ícono por defecto en vez de
un espacio vacío. Un formato no soportado o un archivo demasiado grande MUST mostrarse con un
mensaje específico, sin perder el escudo ya vigente.

#### Scenario: Capitán sube un escudo nuevo
- **GIVEN** el capitán de un equipo `ACTIVO` sin escudo subido, en su detalle
- **WHEN** elige una imagen válida desde la acción "Cambiar escudo"
- **THEN** el sistema llama `POST /teams/{id}/escudo` y el detalle refleja el nuevo escudo

#### Scenario: Formato no soportado
- **GIVEN** el capitán intentando subir un escudo
- **WHEN** el backend responde `400`
- **THEN** se muestra un mensaje indicando que el archivo no es una imagen soportada o excede el tamaño máximo

#### Scenario: Un miembro no capitán no ve la acción
- **GIVEN** el detalle de un equipo visto por un miembro que no es el capitán
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece la acción "Cambiar escudo"

#### Scenario: Equipo sin escudo muestra un ícono por defecto
- **GIVEN** un equipo que nunca subió un escudo
- **WHEN** se muestra en el detalle, en "mis equipos" o en la búsqueda
- **THEN** se muestra un ícono por defecto en vez de un espacio vacío o un error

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

