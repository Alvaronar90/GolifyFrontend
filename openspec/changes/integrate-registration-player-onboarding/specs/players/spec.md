## MODIFIED Requirements

### Requirement: Consulta y edición del propio perfil
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla "Mi perfil" que consulta `GET /players/me` al entrar y
permite editar, vía `PUT /players/me`: `nombre` (obligatorio), **género de juego** (dos checkboxes
independientes "Masculino"/"Femenino" con exclusión mutua entre sí, más un checkbox independiente
"Mixto"), **ubicación** (select de departamento y, encadenado, select de municipio — cambiar el
departamento SHALL vaciar el municipio ya seleccionado) y `nivelPreferido` (opcional, sin cambios).
Los selects de ubicación y los checkboxes de género SHALL ser los mismos componentes reutilizables
que usa la pantalla de registro. Si el perfil todavía no fue creado (todos los campos opcionales
vienen `null`), la pantalla SHALL mostrar un estado "completa tu perfil" en lugar de tratarlo como
un error. La edad (`edad`) SHALL mostrarse de solo lectura, sin campo editable. Un intento de
guardar sin `nombre` MUST bloquearse en el cliente antes de llamar al backend (validación espejo
del `400` del servidor).

#### Scenario: Primera visita sin perfil creado
- **GIVEN** un usuario autenticado cuyo `GET /players/me` devuelve todos los campos opcionales en
  `null`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** ve un estado "completa tu perfil" con el formulario vacío (incluyendo género y ubicación
  sin selección), no un error

#### Scenario: Guardar el perfil por primera vez
- **GIVEN** la pantalla "Mi perfil" en estado "completa tu perfil"
- **WHEN** el usuario ingresa un `nombre` y guarda
- **THEN** el sistema llama `PUT /players/me`, y al éxito la pantalla refleja los datos guardados y
  la edad calculada

#### Scenario: Editar la ubicación de un perfil ya completado
- **GIVEN** un perfil con departamento y municipio ya guardados
- **WHEN** el usuario cambia el departamento, elige un nuevo municipio dentro de él, y guarda
- **THEN** el sistema llama `PUT /players/me` con `departamentoId`/`municipioId` actualizados junto
  con el `nombre` existente, y la pantalla refleja el cambio sin duplicar el perfil

#### Scenario: Editar el género de juego de un perfil ya completado
- **GIVEN** un perfil con `generoBase` "MASCULINO" ya guardado
- **WHEN** el usuario marca "Femenino" (desmarcando "Masculino" automáticamente) y guarda
- **THEN** el sistema llama `PUT /players/me` con `generoBase` "FEMENINO", y la pantalla refleja el
  cambio

#### Scenario: Editar solo el nivel sin tocar género ni ubicación
- **GIVEN** un perfil ya completado con género y ubicación guardados
- **WHEN** el usuario solo cambia `nivelPreferido` y guarda
- **THEN** el sistema llama `PUT /players/me` incluyendo los valores de género y ubicación ya
  existentes sin alterarlos, junto con el nuevo `nivelPreferido`

#### Scenario: Intento de guardar sin nombre
- **WHEN** el usuario deja `nombre` vacío y presiona guardar
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar a
  `PUT /players/me`

#### Scenario: Error de red al guardar
- **GIVEN** el usuario completó el formulario y presiona guardar
- **WHEN** la llamada a `PUT /players/me` falla por error de red
- **THEN** la pantalla muestra un mensaje de error visible, conserva lo ya seleccionado (incluyendo
  género y ubicación), y permite reintentar sin recargar

#### Scenario: Carga inicial del perfil
- **WHEN** la pantalla "Mi perfil" se abre y `GET /players/me` todavía no respondió
- **THEN** se muestra un indicador de carga en lugar de un formulario vacío o con datos parciales

### Requirement: Consulta del perfil de otro jugador
**Repos afectados:** Frontend

El sistema SHALL exponer una pantalla de solo lectura para ver el perfil de otro jugador dado su
`usuarioId`, vía `GET /players/{usuarioId}`, reutilizable como destino de navegación desde
cualquier lista de jugadores de módulos futuros (equipos, encuentros, invitaciones), mostrando
nombre, género de juego, departamento/municipio, nivel, edad y foto. Un `usuarioId` inexistente
MUST mostrarse como un estado "jugador no encontrado", nunca como una pantalla en blanco o un error
genérico.

#### Scenario: Ver el perfil de otro jugador con datos completos
- **GIVEN** un `usuarioId` de un jugador activo con perfil completado
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestran sus datos de solo lectura (nombre, género de juego, departamento, municipio,
  nivel, edad, foto)

#### Scenario: Ver el perfil de otro jugador sin completar
- **GIVEN** un `usuarioId` de un jugador activo que nunca completó su perfil
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestran los campos opcionales vacíos, sin tratarlo como error

#### Scenario: Jugador inexistente
- **GIVEN** un `usuarioId` que no corresponde a ningún usuario activo
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestra un estado "jugador no encontrado" en lugar de la pantalla de perfil

#### Scenario: Error de red al consultar
- **WHEN** `GET /players/{usuarioId}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
