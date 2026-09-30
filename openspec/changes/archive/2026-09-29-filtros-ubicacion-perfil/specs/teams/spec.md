## MODIFIED Requirements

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
