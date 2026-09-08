## MODIFIED Requirements

### Requirement: Creación de equipo por jugador Premium
**Repos afectados:** Frontend + Backend
**Frontend debe:** agregar un selector de `categoria` (`ENTRENAMIENTO`/`RECREATIVO`/`COMPETITIVO`)
obligatorio, según el contrato ya archivado en el backend (change-id `equipos-invitacion-escudo`).

El sistema SHALL ofrecer "crear equipo" (`POST /teams`: nombre, descripción opcional,
ciudad/departamento estructurados, `categoria` obligatoria) solo a usuarios con Premium activo
(`GET /subscriptions/me`) — el botón no se muestra a quien no lo tiene. `nombre`,
`ciudad`/`departamento` y `categoria` MUST ser obligatorios en el cliente antes de enviar. Un `403`
del backend (rol sin permiso, red de seguridad ante una verificación de cliente desactualizada)
MUST mostrarse con un mensaje claro. Al éxito, el creador SHALL verse como capitán en el nuevo
equipo.

#### Scenario: Creación exitosa
- **GIVEN** un usuario con Premium activo en el formulario de creación
- **WHEN** completa nombre, ciudad/departamento y `categoria` válidos y envía
- **THEN** el sistema llama `POST /teams` y, al éxito, navega al detalle del nuevo equipo con el creador como capitán

#### Scenario: Sin Premium no ve la opción de crear
- **GIVEN** un usuario sin Premium
- **WHEN** abre la búsqueda de equipos
- **THEN** no ve la acción "Crear equipo"

#### Scenario: Datos incompletos bloqueados en cliente
- **WHEN** el usuario intenta enviar sin nombre, sin ciudad o sin `categoria`
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: 403 del backend como red de seguridad
- **WHEN** `POST /teams` responde `403`
- **THEN** se muestra un mensaje explicando que se necesita Premium para crear equipos

#### Scenario: Error de red al crear
- **WHEN** `POST /teams` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

### Requirement: Búsqueda de equipos visibles
**Repos afectados:** Frontend + Backend
**Frontend debe:** agregar filtros de `categoria` y `nombre` a la búsqueda; ocultar esta pantalla
por completo para `JUGADOR_BASICO` (mostrándole "mis equipos" en su lugar), según el contrato ya
archivado en el backend.

El sistema SHALL ofrecer una búsqueda de equipos (`GET /teams?ciudad=&categoria=&nombre=&cursor=`),
con filtros opcionales combinables por ciudad, categoría y nombre (coincidencia parcial), paginada
por cursor con una acción explícita "cargar más". Esta pantalla MUST NOT mostrarse a un usuario con
rol `JUGADOR_BASICO` — ese rol ve "mis equipos" en su lugar (ver "Mis equipos").

#### Scenario: Búsqueda con filtro de ciudad
- **GIVEN** equipos visibles en varias ciudades
- **WHEN** el usuario filtra por una ciudad
- **THEN** el sistema consulta `GET /teams?ciudad=...` y muestra solo los equipos de esa ciudad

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
- **THEN** se muestra un mensaje de error con opción de reintentar

## ADDED Requirements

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
