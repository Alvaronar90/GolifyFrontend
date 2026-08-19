# courts Specification

## Purpose

Búsqueda y detalle de canchas para jugadores, y panel de gestión (registro, edición,
activar/desactivar, listado propio) para dueños de cancha — la entrada al flujo de reserva y la
primera capability real para el rol `DUENO_CANCHA`.

## Requirements

### Requirement: Búsqueda de canchas por ciudad
**Repos afectados:** Frontend

El sistema SHALL mostrar, para cualquier usuario autenticado, una pantalla de búsqueda de canchas
con un selector de ciudad estructurado (catálogo fijo, hoy solo "Pasto") — nunca un campo de texto
libre — que consulta `GET /courts?ciudad=...` y muestra únicamente canchas `ACTIVA` en una lista
paginada por cursor, con una acción explícita "cargar más" en vez de scroll infinito.

#### Scenario: Búsqueda con resultados
- **GIVEN** un usuario autenticado en la pantalla de búsqueda
- **WHEN** selecciona una ciudad del catálogo
- **THEN** el sistema consulta `GET /courts?ciudad=...` y muestra la lista de canchas `ACTIVA` de esa ciudad

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página con ese cursor y la agrega al final de la lista existente, sin reemplazarla

#### Scenario: Búsqueda sin resultados
- **GIVEN** una ciudad del catálogo sin canchas activas registradas
- **WHEN** se busca esa ciudad
- **THEN** se muestra un estado vacío explícito, no una lista en blanco indistinguible de un error

#### Scenario: Carga inicial
- **WHEN** la pantalla de búsqueda se abre por primera vez
- **THEN** se ejecuta la búsqueda con la ciudad por defecto del catálogo, mostrando un indicador de carga mientras responde

#### Scenario: Error de red al buscar
- **WHEN** `GET /courts` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin descartar la ciudad ya seleccionada

### Requirement: Detalle de cancha
**Repos afectados:** Frontend

El sistema SHALL mostrar, para cualquier usuario autenticado, el detalle de una cancha
(`GET /courts/{id}`): nombre, descripción, dirección, ciudad/departamento, y los datos visibles de
su dueño (`duenoNombre`, `duenoFotoUrl`), navegable al perfil de ese dueño
(`duenoUsuarioId`) usando la pantalla de perfil ajeno ya existente de `players`. Si el dueño no
completó su perfil (`duenoNombre`/`duenoFotoUrl` en `null`), la pantalla SHALL mostrar un estado por
defecto (nombre genérico, avatar por defecto) en vez de un espacio vacío o un error. Una cancha
inexistente o `INACTIVA` para quien no es su dueño (`404`) MUST mostrarse como "cancha no
disponible".

#### Scenario: Detalle de una cancha con dueño identificado
- **GIVEN** una cancha activa cuyo dueño completó su perfil
- **WHEN** se consulta su detalle
- **THEN** se muestran sus datos y el nombre/foto del dueño, navegable a su perfil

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

### Requirement: Panel de canchas propias del dueño
**Repos afectados:** Frontend

Para un usuario con rol `DUENO_CANCHA`, la tab "Canchas" SHALL mostrar su panel de gestión en vez de
la búsqueda de jugador: la lista de todas sus canchas (`GET /courts/mine`, incluidas las
`INACTIVA`, con su estado visible) y accesos a registrar una nueva cancha y editar/activar cada una
existente. Un dueño sin canchas registradas SHALL ver un estado vacío que invita a registrar la
primera, no un error.

#### Scenario: Dueño con canchas propias
- **GIVEN** un usuario `DUENO_CANCHA` autenticado con canchas `ACTIVA` e `INACTIVA`
- **WHEN** abre la tab "Canchas"
- **THEN** ve su panel con ambas canchas y su estado, no la búsqueda de jugador

#### Scenario: Dueño sin canchas todavía
- **GIVEN** un usuario `DUENO_CANCHA` autenticado sin canchas registradas
- **WHEN** abre la tab "Canchas"
- **THEN** ve un estado vacío con una acción para registrar su primera cancha

#### Scenario: Usuario que no es dueño ve la búsqueda, no el panel
- **GIVEN** un usuario autenticado con rol distinto de `DUENO_CANCHA`
- **WHEN** abre la tab "Canchas"
- **THEN** ve la pantalla de búsqueda de canchas, nunca el panel de gestión

#### Scenario: Error de red al listar canchas propias
- **WHEN** `GET /courts/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Registro de cancha
**Repos afectados:** Frontend

El panel del dueño SHALL ofrecer un formulario para registrar una cancha (`POST /courts`) con
nombre, descripción opcional, dirección, y ciudad/departamento seleccionados del mismo catálogo
estructurado de la búsqueda (no texto libre). `nombre` y `dirección` MUST ser obligatorios en el
cliente antes de enviar, espejando la validación `400` del servidor. Al éxito, la nueva cancha
SHALL aparecer en el panel sin recargar manualmente.

#### Scenario: Registro exitoso
- **GIVEN** el formulario de registro con todos los campos obligatorios completos
- **WHEN** el dueño lo envía
- **THEN** el sistema llama `POST /courts` y, al éxito, la nueva cancha aparece en el panel de canchas propias

#### Scenario: Envío sin campos obligatorios
- **WHEN** el dueño intenta enviar sin `nombre` o sin `dirección`
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: Error de red al registrar
- **WHEN** `POST /courts` falla por error de red
- **THEN** se muestra un mensaje de error visible, se conservan los datos ya ingresados, y se permite reintentar

### Requirement: Edición de cancha propia
**Repos afectados:** Frontend

El panel del dueño SHALL ofrecer edición de cada cancha propia (`PUT /courts/{id}`), con el mismo
formulario y validaciones que el registro, precargado con los datos actuales. Un `403` (cancha
ajena) o `404` (no existe) MUST mostrarse como estados distintos entre sí y del error de red.

#### Scenario: Edición exitosa
- **GIVEN** el formulario de edición precargado con los datos actuales de una cancha propia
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
