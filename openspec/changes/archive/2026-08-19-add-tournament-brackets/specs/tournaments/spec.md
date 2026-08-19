## ADDED Requirements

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
