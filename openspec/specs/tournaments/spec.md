# tournaments Specification

## Purpose

Torneos por equipos: jugadores Premium organizan un torneo con cupo de equipos y formato elegido al
crearlo, equipos se inscriben por invitación aceptada por su capitán, el organizador puede
iniciarlo (sorteo automático del cuadro o calendario), cargar resultados partido a partido y
cancelarlo, y el torneo se suspende automáticamente si la suscripción Premium del organizador
vence.
## Requirements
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

### Requirement: Selección de formato al crear un torneo
**Repos afectados:** Frontend

El formulario de creación de torneo SHALL incluir un selector obligatorio de `formato`
(`ELIMINACION_SIMPLE` | `TODOS_CONTRA_TODOS`) enviado en `POST /tournaments`. Toda pantalla de
torneo (búsqueda, detalle, mis torneos) SHALL mostrar el `formato`. El formulario de edición MUST NOT
ofrecer forma de cambiar el `formato` de un torneo ya creado.

#### Scenario: Creación exitosa con formato elegido
- **GIVEN** un usuario Premium en el formulario de creación
- **WHEN** completa los datos, elige `ELIMINACION_SIMPLE` y envía
- **THEN** el sistema llama `POST /tournaments` con `formato: "ELIMINACION_SIMPLE"` y, al éxito, navega al detalle del torneo mostrando ese formato

#### Scenario: Sin elegir formato bloquea el envío en cliente
- **WHEN** el usuario intenta enviar el formulario de creación sin elegir un formato
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: El formato no es editable
- **GIVEN** el formulario de edición de un torneo `ABIERTO` propio
- **WHEN** se muestra el formulario
- **THEN** el formato aparece como dato de solo lectura, sin control para cambiarlo

### Requirement: Inicio del torneo y generación del cuadro
**Repos afectados:** Frontend

El detalle de un torneo `ABIERTO` con al menos 2 equipos inscritos SHALL ofrecer, solo a su
organizador, una acción "Iniciar torneo" (`POST /tournaments/{id}/start`) con una advertencia previa
explícita de que tras iniciar ya no se admiten nuevas inscripciones ni retiros de equipo. Al éxito,
el detalle SHALL reflejar el torneo `EN_CURSO` y ofrecer un enlace al cuadro/calendario. Un torneo
con menos de 2 equipos inscritos, o que no está `ABIERTO`, MUST NOT mostrar la acción.

#### Scenario: Inicio exitoso
- **GIVEN** el organizador de un torneo `ABIERTO` con 3 equipos inscritos en su detalle
- **WHEN** confirma "Iniciar torneo"
- **THEN** el sistema llama `POST /tournaments/{id}/start` y, al éxito, el detalle refleja `EN_CURSO` con un enlace al cuadro

#### Scenario: Advertencia previa a iniciar
- **GIVEN** el organizador de un torneo iniciable
- **WHEN** presiona "Iniciar torneo"
- **THEN** se le advierte explícitamente que ya no podrá recibir ni perder equipos inscritos, antes de llamar al backend

#### Scenario: Menos de 2 equipos no ofrece iniciar
- **GIVEN** un torneo `ABIERTO` con 1 equipo inscrito
- **WHEN** su organizador consulta el detalle
- **THEN** no se ofrece la acción "Iniciar torneo"

#### Scenario: 409 al iniciar con menos de 2 equipos
- **WHEN** `POST /tournaments/{id}/start` responde `409`
- **THEN** se muestra un mensaje explicando que se necesitan al menos 2 equipos inscritos, y el detalle refleja el estado real

#### Scenario: Error de red al iniciar
- **WHEN** `POST /tournaments/{id}/start` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Consulta del cuadro o calendario de un torneo
**Repos afectados:** Frontend

El sistema SHALL mostrar los partidos de un torneo (`GET /tournaments/{id}/matches`), accesible
desde su detalle en cualquier estado. Para `ELIMINACION_SIMPLE` SHALL renderizarse como un árbol de
eliminación agrupado por ronda, mostrando el ganador de cada partido y avanzándolo visualmente al
siguiente cruce; para `TODOS_CONTRA_TODOS` SHALL renderizarse como una lista plana de partidos. Cada
partido SHALL mostrar el nombre de ambos equipos (o "por definir" si un lado del cuadro aún no está
resuelto) y el marcador cuando exista. Un torneo `ABIERTO` (aún no iniciado) SHALL mostrar un estado
vacío explícito en vez de la lista.

#### Scenario: Cuadro de eliminación con partidos generados
- **GIVEN** un torneo `EN_CURSO` `ELIMINACION_SIMPLE` con partidos de primera y segunda ronda
- **WHEN** se consulta su cuadro
- **THEN** se muestran los partidos agrupados por ronda, con los nombres de equipo y el marcador de los ya jugados

#### Scenario: Lado del cuadro aún no definido
- **GIVEN** un partido de segunda ronda cuyos dos equipos alimentadores todavía no jugaron
- **WHEN** se muestra el cuadro
- **THEN** ese partido se ve con ambos lados como "por definir", sin error

#### Scenario: Calendario de todos contra todos
- **GIVEN** un torneo `EN_CURSO` `TODOS_CONTRA_TODOS` con varios partidos generados
- **WHEN** se consulta su calendario
- **THEN** se muestra la lista completa de enfrentamientos con su estado y marcador

#### Scenario: Torneo aún no iniciado
- **GIVEN** un torneo `ABIERTO` con equipos inscritos pero sin iniciar
- **WHEN** se consulta su cuadro/calendario
- **THEN** se muestra un estado vacío explicando que el torneo todavía no inició

#### Scenario: Error de red al consultar el cuadro
- **WHEN** `GET /tournaments/{id}/matches` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Registro de resultado de un partido por el organizador
**Repos afectados:** Frontend

Desde el cuadro/calendario de un torneo `EN_CURSO`, su organizador SHALL poder cargar el resultado de
un partido con ambos equipos ya definidos (`POST /tournaments/{id}/matches/{partidoId}/result`,
`{golesEquipoA, golesEquipoB, ganadorEquipoId?}`). Para `ELIMINACION_SIMPLE`, si el marcador ingresado
es un empate, el formulario SHALL exigir elegir explícitamente el equipo ganador antes de permitir el
envío; para `TODOS_CONTRA_TODOS` un marcador empatado se envía tal cual, sin pedir ganador. Un partido
ya `JUGADO`/`BYE`, o con un equipo aún indefinido, MUST NOT mostrar la acción de cargar resultado.

#### Scenario: Registro exitoso sin empate
- **GIVEN** el organizador de un torneo `EN_CURSO` frente a un partido `PENDIENTE` con ambos equipos definidos
- **WHEN** ingresa 3 goles para un equipo y 1 para el otro y envía
- **THEN** el sistema llama `POST .../result` con esos goles y, al éxito, el cuadro refleja el partido `JUGADO` con el ganador correcto

#### Scenario: Empate en eliminación simple exige elegir ganador
- **GIVEN** un torneo `ELIMINACION_SIMPLE` `EN_CURSO` y un formulario de resultado con un marcador empatado
- **WHEN** el organizador intenta enviar sin elegir un ganador
- **THEN** el cliente bloquea el envío y pide elegir uno de los dos equipos como ganador, sin llamar al backend

#### Scenario: Empate en todos contra todos se registra tal cual
- **GIVEN** un torneo `TODOS_CONTRA_TODOS` `EN_CURSO` y un marcador empatado
- **WHEN** el organizador lo envía
- **THEN** el sistema llama `POST .../result` sin `ganadorEquipoId` y, al éxito, el partido queda `JUGADO` como empate

#### Scenario: El ganador avanza visualmente a la siguiente ronda
- **GIVEN** un torneo `ELIMINACION_SIMPLE` `EN_CURSO` con ambos partidos de primera ronda recién registrados
- **WHEN** se consulta el cuadro
- **THEN** el partido de la siguiente ronda muestra ya definidos ambos equipos ganadores

#### Scenario: Partido con un equipo aún indefinido no ofrece cargar resultado
- **GIVEN** un partido de segunda ronda que todavía espera el resultado de una ronda anterior
- **WHEN** se consulta el cuadro
- **THEN** no se ofrece la acción de cargar resultado sobre ese partido

#### Scenario: El torneo finaliza automáticamente
- **GIVEN** un torneo `EN_CURSO` con un único partido `PENDIENTE` restante
- **WHEN** el organizador registra su resultado
- **THEN** el detalle del torneo refleja `FINALIZADO` sin acción adicional

#### Scenario: 409 sobre un partido no operable
- **WHEN** `POST .../result` responde `409` porque el partido ya fue jugado o un equipo sigue indefinido
- **THEN** se muestra un mensaje explicando que ese partido no se puede cargar todavía, y el cuadro refleja el estado real

#### Scenario: Error de red al registrar un resultado
- **WHEN** `POST .../result` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los goles ya ingresados

### Requirement: Tabla de posiciones para torneos de todos contra todos
**Repos afectados:** Frontend

Para un torneo `TODOS_CONTRA_TODOS`, el detalle SHALL ofrecer un enlace a su tabla de posiciones
(`GET /tournaments/{id}/standings`): equipo, partidos jugados, ganados, empatados, perdidos, goles a
favor/contra, diferencia y puntos, ordenada de mayor a menor puntaje. Un torneo `ELIMINACION_SIMPLE`
MUST NOT mostrar este enlace.

#### Scenario: Tabla de posiciones con partidos jugados
- **GIVEN** un torneo `TODOS_CONTRA_TODOS` `EN_CURSO` con algunos partidos ya jugados
- **WHEN** se consulta su tabla de posiciones
- **THEN** se muestran todos los equipos inscritos ordenados de mayor a menor puntaje, con sus estadísticas

#### Scenario: Eliminación simple no ofrece tabla de posiciones
- **GIVEN** un torneo `ELIMINACION_SIMPLE`
- **WHEN** se consulta su detalle
- **THEN** no se muestra un enlace a la tabla de posiciones

#### Scenario: Error de red al consultar la tabla de posiciones
- **WHEN** `GET /tournaments/{id}/standings` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

