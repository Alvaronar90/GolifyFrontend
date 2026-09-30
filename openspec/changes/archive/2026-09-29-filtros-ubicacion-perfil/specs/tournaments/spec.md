## MODIFIED Requirements

### Requirement: Creación de torneo por jugador Premium
**Repos afectados:** Frontend

El sistema SHALL ofrecer "crear torneo" (`POST /tournaments`: nombre, descripción opcional,
ciudad/departamento, fecha de inicio futura, cupo máximo de equipos mínimo 2) solo a usuarios con
Premium activo (`GET /subscriptions/me`, mismo criterio que `teams`) — el botón no se muestra a
quien no lo tiene. La ubicación SHALL elegirse con `UbicacionSelect` (departamento → municipio,
catálogo de `locations`), arrancando con la ubicación del perfil del usuario al crear y con el
`departamento`/`ciudad` guardados (resueltos contra el catálogo) al editar; se envía como el
`descripcion` del catálogo. `nombre`, departamento/municipio, `fechaInicio` (futura) y
`cupoMaximoEquipos` (>=2) MUST validarse en cliente antes de enviar. Un `403` del backend MUST
mostrarse como red de seguridad con un mensaje claro.

#### Scenario: Creación exitosa
- **GIVEN** un usuario con Premium activo en el formulario de creación
- **WHEN** completa nombre, departamento/municipio, fecha futura y cupo válidos y envía
- **THEN** el sistema llama `POST /tournaments` y, al éxito, navega al detalle del nuevo torneo

#### Scenario: Ubicación preseleccionada desde el perfil
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre el formulario de creación de torneo
- **THEN** `UbicacionSelect` muestra Nariño / Pasto ya elegidos

#### Scenario: Sin ubicación bloqueado en cliente
- **WHEN** el usuario intenta enviar sin departamento o sin municipio
- **THEN** el cliente muestra "Elegí el departamento y el municipio." y no llama al backend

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

### Requirement: Búsqueda de torneos
**Repos afectados:** Frontend

El sistema SHALL ofrecer una búsqueda de torneos `ABIERTO` con fecha de inicio futura (`GET
/tournaments?ciudad=&categoria=&nombre=&cursor=`), con filtro opcional de ubicación
(`UbicacionSelect` con opción "Todos"), categoría y nombre, paginada por cursor con una acción
explícita "cargar más" (mismo patrón que `courts`/`bookings`/`matches`/`invitations`/`teams`). El
filtro de ubicación SHALL arrancar con el departamento/municipio del perfil del usuario, y la
primera consulta MUST esperar a que el perfil se resuelva. Como `GET /tournaments` solo filtra por
`ciudad`, se envía el nombre del municipio elegido; elegir solo departamento (municipio "Todos") no
restringe resultados.

#### Scenario: Ubicación del perfil preseleccionada
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la búsqueda de torneos
- **THEN** el selector muestra Nariño / Pasto y la primera consulta es `GET /tournaments?ciudad=Pasto`, sin una consulta previa sin filtro

#### Scenario: Búsqueda con filtro de ciudad
- **GIVEN** torneos `ABIERTO` futuros en varias ciudades
- **WHEN** el usuario elige un departamento y un municipio
- **THEN** el sistema consulta `GET /tournaments?ciudad=...` con el nombre del municipio y muestra solo los torneos de esa ciudad

#### Scenario: Quitar el filtro de ubicación
- **WHEN** el usuario elige "Todos" en departamento o en municipio
- **THEN** el sistema consulta `GET /tournaments` sin `ciudad`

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
