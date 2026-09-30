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
una lista paginada por cursor, con una acción explícita "cargar más" en vez de scroll infinito. El
selector SHALL arrancar con el departamento/municipio del perfil del usuario (`GET /players/me`),
de modo que la búsqueda se ejecuta sin que el usuario elija nada si su perfil tiene municipio;
mientras el perfil se resuelve se muestra estado de carga.

#### Scenario: Ubicación del perfil preseleccionada
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la búsqueda de canchas
- **THEN** el selector muestra Nariño / Pasto y el sistema consulta `GET /courts?municipioId=<id de Pasto>` sin interacción del usuario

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
- **WHEN** la pantalla se abre y el perfil del usuario no tiene municipio, y el usuario todavía no eligió ninguno
- **THEN** no se ejecuta ninguna búsqueda (`GET /courts` requiere `municipioId`), y se muestra el selector de ubicación (con el departamento del perfil si lo tiene) junto a un estado vacío explicativo, en vez de un estado de error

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
**Frontend debe:** manejar los `403` de `POST /courts` (sin solicitud / pendiente / rechazada, contrato ya archivado en el backend, change-id `add-court-owner-approval`) y los `400` de ubicación inválida (departamento inexistente / municipio inexistente / municipio que no pertenece al departamento, contrato ya archivado en el backend, change-id `integrate-courts-locations-catalog`) con un mensaje específico por caso; mostrar "cancha creada, pendiente de activación" tras un registro exitoso en vez de darla por operativa de inmediato. La configuración de disponibilidad (ver "Disponibilidad configurable de la cancha") se hace después de creada la cancha, desde una pantalla separada — no forma parte de este formulario.

El panel del dueño SHALL ofrecer un formulario para registrar una cancha (`POST /courts`), visible
únicamente cuando su solicitud de dueño está `APROBADO`, con nombre, descripción opcional,
dirección, y ubicación seleccionada con `UbicacionSelect` (departamento→municipio, catálogo real de
`locations`, nunca texto libre). `nombre`, `dirección`, `departamentoId` y `municipioId` MUST ser
obligatorios en el cliente antes de enviar, espejando la validación `400` del servidor. Al éxito, la
cancha SHALL crearse en estado `INACTIVA` y el sistema SHALL mostrar un mensaje indicando que quedó
pendiente de activación, en vez de darla por operativa de inmediato.

#### Scenario: Registro exitoso queda pendiente de activación
- **GIVEN** un dueño `APROBADO` con el formulario de registro completo (incluida ubicación)
- **WHEN** lo envía
- **THEN** el sistema llama `POST /courts` con `departamentoId`/`municipioId` y, al éxito, muestra un mensaje de "cancha creada, pendiente de activación"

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
**Repos afectados:** Frontend + Backend
**Frontend debe:** reemplazar la reactivación directa por la acción "solicitar activación" para canchas `INACTIVA`, según el contrato ya archivado en el backend (change-id `cancha-activacion-aprobacion`).

El panel del dueño SHALL ofrecer una acción para desactivar cada cancha propia `ACTIVA`
(`PATCH /courts/{id}/estado` con `INACTIVA`), reflejando el nuevo estado en el panel sin recargar
manualmente. El dueño MUST NOT poder reactivar una cancha directamente: para una cancha `INACTIVA`,
el panel SHALL ofrecer en su lugar la acción de solicitar activación (ver "Solicitud de activación
de cancha").

#### Scenario: Desactivar una cancha activa
- **GIVEN** una cancha `ACTIVA` en el panel del dueño
- **WHEN** el dueño la desactiva
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `INACTIVA` y el panel refleja el nuevo estado

#### Scenario: Cancha inactiva no ofrece reactivación directa
- **GIVEN** una cancha `INACTIVA` en el panel del dueño
- **THEN** el panel no ofrece un botón que llame `PATCH /courts/{id}/estado` con `ACTIVA`; en su lugar ofrece "solicitar activación"

#### Scenario: Error de red al cambiar el estado
- **WHEN** `PATCH /courts/{id}/estado` falla por error de red
- **THEN** se muestra un mensaje de error y el estado mostrado en el panel no cambia hasta que la operación tenga éxito

### Requirement: Solicitud de activación de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /courts/{id}/activation-requests` y `GET /courts/{id}/activation-requests/me` según el contrato ya archivado en el backend.

Para cada cancha `INACTIVA` en el panel del dueño, el sistema SHALL consultar el estado de la
solicitud de activación más reciente y bifurcar: sin solicitud (`404`) → botón "Solicitar
activación"; `PENDIENTE` → texto "En revisión" sin acción; `RECHAZADO` → botón "Reenviar solicitud"
(mismo endpoint). Al enviar, el sistema SHALL reflejar el nuevo estado sin recargar manualmente.

#### Scenario: Cancha inactiva sin solicitud previa
- **GIVEN** una cancha `INACTIVA` del dueño sin ninguna solicitud de activación enviada
- **WHEN** se muestra en el panel del dueño
- **THEN** el sistema ofrece el botón "Solicitar activación"

#### Scenario: Envío de la solicitud
- **GIVEN** una cancha `INACTIVA` sin solicitud pendiente
- **WHEN** el dueño presiona "Solicitar activación"
- **THEN** el sistema llama `POST /courts/{id}/activation-requests` y el panel refleja el nuevo estado "En revisión"

#### Scenario: Solicitud pendiente bloquea un nuevo envío
- **GIVEN** una cancha `INACTIVA` con una solicitud `PENDIENTE`
- **WHEN** se muestra en el panel del dueño
- **THEN** el sistema muestra "En revisión" sin ofrecer una acción de envío

#### Scenario: Solicitud rechazada permite reenviar
- **GIVEN** una cancha `INACTIVA` cuya última solicitud quedó `RECHAZADO`
- **WHEN** se muestra en el panel del dueño
- **THEN** el sistema ofrece el botón "Reenviar solicitud", que llama al mismo endpoint de envío

### Requirement: Administración de solicitudes de activación de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `GET /courts/activation-requests?estado=`, `POST /courts/activation-requests/{id}/approve` y `.../reject` según el contrato ya archivado en el backend.

Una pantalla accesible solo para `ADMIN` SHALL listar las solicitudes de activación `PENDIENTE`
mostrando el nombre de la cancha y el de su dueño, con acciones para aprobar o rechazar cada una.
Al aprobar o rechazar, la solicitud SHALL desaparecer de la lista sin recargar manualmente.

#### Scenario: Admin ve el listado de solicitudes de activación pendientes
- **GIVEN** un `ADMIN` autenticado
- **WHEN** abre la pantalla de solicitudes de activación
- **THEN** el sistema llama `GET /courts/activation-requests?estado=PENDIENTE` y muestra cada solicitud con el nombre de la cancha y de su dueño

#### Scenario: Admin aprueba una solicitud de activación
- **GIVEN** una solicitud `PENDIENTE` en la lista
- **WHEN** el `ADMIN` la aprueba
- **THEN** el sistema llama `POST /courts/activation-requests/{id}/approve` y la solicitud desaparece de la lista

#### Scenario: Admin rechaza una solicitud de activación
- **GIVEN** una solicitud `PENDIENTE` en la lista
- **WHEN** el `ADMIN` la rechaza
- **THEN** el sistema llama `POST /courts/activation-requests/{id}/reject` y la solicitud desaparece de la lista

### Requirement: Disponibilidad configurable de la cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /courts/{id}/availability/base-config`,
`GET /courts/{id}/availability?anio=&mes=`, `GET /courts/{id}/availability/{fecha}`,
`PATCH /courts/{id}/availability/{fecha}` y `PUT /courts/{id}/availability/{fecha}/slots/{horaInicio}`
según el contrato ya archivado en el backend (change-id `cancha-disponibilidad-configurable`).

Desde el panel del dueño (`MyCourtsScreen`), cada cancha propia SHALL ofrecer un botón
"Disponibilidad" que navega a una pantalla dedicada con: un formulario de configuración base (año
— actual y los dos siguientes —, meses, días de la semana y horas, todos de selección múltiple
salvo el año) que al enviarse genera el calendario de esa cancha; un calendario mensual (filtro
año/mes) que colorea cada día según su `estadoDia` (verde `DISPONIBLE`, amarillo `NO_DISPONIBLE`);
y, al tocar un día, un modal que permite cambiar el estado del día completo y editar franjas
horarias individuales de ese día, incluida la opción de marcarlas `OCUPADA` manualmente sin crear
una reserva. El envío del formulario base y cualquier edición del modal SHALL reflejarse en el
calendario sin recargar manualmente. El backend sigue siendo la única fuente de verdad: el cliente
NUNCA decide por sí solo si una franja es finalmente reservable.

#### Scenario: Aplicar una configuración base actualiza el calendario
- **GIVEN** el formulario de configuración base con año, al menos un mes, al menos un día de la
  semana y al menos una hora seleccionados
- **WHEN** el dueño lo envía
- **THEN** el sistema llama `POST /courts/{id}/availability/base-config` y, al éxito, el calendario
  del mes visible refleja el nuevo `estadoDia` de cada fecha afectada

#### Scenario: Envío del formulario base incompleto se bloquea en cliente
- **WHEN** el dueño intenta enviar el formulario base sin ningún mes, día de la semana, u hora
  seleccionados
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: El calendario permite navegar por año y mes
- **GIVEN** el calendario de disponibilidad de una cancha
- **WHEN** el dueño cambia el filtro de año o de mes
- **THEN** el sistema llama `GET /courts/{id}/availability?anio=&mes=` con los nuevos valores y
  muestra el calendario correspondiente

#### Scenario: Tocar un día abre el detalle con sus franjas
- **GIVEN** el calendario de disponibilidad
- **WHEN** el dueño toca un día
- **THEN** el sistema llama `GET /courts/{id}/availability/{fecha}` y muestra un modal con el
  estado del día y sus 24 franjas horarias (vacío si la fecha nunca se configuró)

#### Scenario: Cambiar el estado de un día desde el modal
- **GIVEN** el modal de detalle de un día abierto
- **WHEN** el dueño cambia el estado del día completo
- **THEN** el sistema llama `PATCH /courts/{id}/availability/{fecha}` y, al éxito, el modal y el
  calendario reflejan el nuevo estado sin recargar manualmente

#### Scenario: Editar una franja individual, incluida marcarla ocupada manualmente
- **GIVEN** el modal de detalle de un día abierto, mostrando sus franjas horarias
- **WHEN** el dueño cambia el estado de una franja puntual (incluida la opción `OCUPADA`)
- **THEN** el sistema llama `PUT /courts/{id}/availability/{fecha}/slots/{horaInicio}` y, al éxito,
  solo esa franja refleja el nuevo estado, sin crear ninguna reserva

#### Scenario: Año fuera de rango bloquea el envío en cliente
- **WHEN** el dueño intenta seleccionar un año distinto del actual o de los dos siguientes
- **THEN** el selector de año no ofrece esa opción — no hay forma de enviar un año inválido desde
  la UI

#### Scenario: Error de red en cualquier operación de disponibilidad
- **WHEN** cualquiera de las llamadas anteriores falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder la selección ya hecha
  en el formulario o el modal

### Requirement: Búsqueda administrativa de canchas por nombre
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `GET /courts?estado=ACTIVA`, `GET /courts?estado=INACTIVA`, y
`GET /courts?estado=&nombre=&departamentoId=&municipioId=` (rol `ADMIN`) según los contratos ya
archivados en el backend (change-ids `admin-canchas-por-estado` y `admin-canchas-filtro-ubicacion`).

Para un usuario con rol `ADMIN`, la tab "Canchas" SHALL mostrar esta pantalla administrativa en vez
de la búsqueda de jugador o el panel de dueño (mismo criterio de bifurcación por rol de "Panel de
canchas propias del dueño") — NOT accesible desde la tab "Perfil". La pantalla SHALL empezar con un
filtro principal "Ubicación" (`UbicacionSelect` departamento → municipio, con opción "Todos" en cada
nivel) preseleccionado con la ubicación del perfil del usuario, que agrega `departamentoId` y/o
`municipioId` a las consultas de ambas secciones; ninguna sección MUST consultar antes de que el
perfil se resuelva. Debajo, SHALL mostrar dos secciones independientes, cada una paginada por cursor
con "Cargar más": "Canchas activas" (`GET /courts?estado=ACTIVA`) y "Canchas inactivas"
(`GET /courts?estado=INACTIVA`), cada una con un campo de nombre opcional que agrega `&nombre=` a esa
misma consulta sin afectar la otra sección, y con un control junto a su título para contraer o
expandir su filtro de nombre y su lista sin afectar la otra sección. Una card de la sección de
activas SHALL ofrecer únicamente la acción "Desactivar"; una de inactivas, únicamente "Activar" —
ambas vía `PATCH /courts/{id}/estado`, sin pasar por la solicitud de activación. Al activar o
desactivar, la cancha SHALL desaparecer de su sección actual y (si está cargada) aparecer en la otra,
sin recargar manualmente.

#### Scenario: Admin ve las dos secciones en la tab Canchas
- **GIVEN** un usuario autenticado con rol `ADMIN`
- **WHEN** abre la tab "Canchas"
- **THEN** ve el filtro "Ubicación" y las secciones "Canchas activas" y "Canchas inactivas", no la búsqueda de jugador ni el panel de dueño

#### Scenario: Filtro principal preseleccionado con el perfil
- **GIVEN** un `ADMIN` cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la tab "Canchas"
- **THEN** el filtro muestra Nariño / Pasto y ambas secciones consultan con `departamentoId` y `municipioId` de esa ubicación, sin una consulta previa sin ubicación

#### Scenario: Cambiar la ubicación actualiza ambas secciones
- **WHEN** el `ADMIN` elige otro departamento (municipio "Todos")
- **THEN** ambas secciones vuelven a consultar con el nuevo `departamentoId` y sin `municipioId`

#### Scenario: Quitar el filtro de ubicación
- **WHEN** el `ADMIN` elige "Todos" en departamento
- **THEN** ambas secciones consultan sin `departamentoId` ni `municipioId`

#### Scenario: Contraer una sección
- **GIVEN** la sección "Canchas activas" expandida con resultados
- **WHEN** el `ADMIN` toca el control de contraer junto a su título
- **THEN** se ocultan su filtro de nombre y su lista, la sección "Canchas inactivas" no cambia, y al tocarlo de nuevo la lista vuelve a mostrarse con los mismos filtros

#### Scenario: Sección de activas lista sin nombre
- **GIVEN** canchas `ACTIVA` e `INACTIVA` existentes
- **WHEN** el `ADMIN` abre la pantalla sin escribir ningún nombre
- **THEN** la sección "Canchas activas" llama `GET /courts?estado=ACTIVA` (con la ubicación vigente) y muestra solo canchas `ACTIVA`

#### Scenario: Sección de inactivas lista sin nombre
- **GIVEN** canchas `ACTIVA` e `INACTIVA` existentes
- **WHEN** el `ADMIN` abre la pantalla sin escribir ningún nombre
- **THEN** la sección "Canchas inactivas" llama `GET /courts?estado=INACTIVA` (con la ubicación vigente) y muestra solo canchas `INACTIVA`

#### Scenario: Filtro de nombre dentro de una sección
- **GIVEN** la sección "Canchas activas" con varios resultados
- **WHEN** el `ADMIN` escribe un nombre parcial en el campo de esa sección
- **THEN** el sistema llama `GET /courts?estado=ACTIVA&nombre=<texto>` y solo esa sección se acota, sin afectar "Canchas inactivas"

#### Scenario: Desactivar una cancha activa
- **GIVEN** una cancha `ACTIVA` en la sección de activas
- **WHEN** el `ADMIN` presiona "Desactivar"
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `INACTIVA` y, al éxito, la cancha desaparece de "Canchas activas"

#### Scenario: Activar una cancha inactiva
- **GIVEN** una cancha `INACTIVA` en la sección de inactivas
- **WHEN** el `ADMIN` presiona "Activar"
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `ACTIVA` y, al éxito, la cancha desaparece de "Canchas inactivas"

#### Scenario: Cargar más resultados en una sección
- **GIVEN** una sección cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el `ADMIN` presiona "Cargar más" en esa sección
- **THEN** el sistema consulta la siguiente página de esa sección y la agrega al final de su lista, sin afectar la otra sección

#### Scenario: Sección sin resultados
- **GIVEN** una sección cuyos filtros no coinciden con ninguna cancha
- **THEN** esa sección muestra un estado vacío explícito, la otra sección no se ve afectada

#### Scenario: Error de red en una sección
- **WHEN** la consulta de una sección falla por error de red
- **THEN** esa sección muestra un mensaje de error con opción de reintentar, sin descartar la ubicación ni el nombre elegidos

#### Scenario: Error al cargar el catálogo de ubicación
- **WHEN** `UbicacionSelect` no puede cargar departamentos o municipios por error de red
- **THEN** el propio selector muestra su error con opción de reintentar

