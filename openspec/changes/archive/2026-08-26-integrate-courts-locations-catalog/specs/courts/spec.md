## RENAMED Requirements

- FROM: `### Requirement: Búsqueda de canchas por ciudad`
- TO: `### Requirement: Búsqueda de canchas por municipio`

## MODIFIED Requirements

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
