# matches Specification

## Purpose

Encuentros deportivos: convocar un partido (con o sin reserva de cancha vinculada), unirse/salirse
respetando el cupo, buscar por fecha/nivel, y cancelar con opción de arrastrar la cancelación de la
reserva — el componente social que cierra el ciclo core del producto (perfil → cancha → reserva →
partido).

## Requirements

### Requirement: Creación de encuentro
**Repos afectados:** Frontend

El sistema SHALL ofrecer la creación de un encuentro (`POST /matches`) con título, nivel
(`PRINCIPIANTE`/`INTERMEDIO`/`AVANZADO`) y cupo máximo (mínimo 2, validado en cliente antes de
enviar), en dos modos: **desde una reserva propia** `ACTIVA`/`CONFIRMADA` (hereda cancha y horario,
sin pedir fecha/hora) o **libre** (franja futura ingresada a mano). Ambos modos crean al organizador
como participante desde la creación. Una reserva que ya originó un encuentro (`409`) o ajena/no
vigente (`403`/`409`) MUST mostrarse como estados distintos del error de red.

#### Scenario: Encuentro creado desde una reserva propia
- **GIVEN** una reserva propia `CONFIRMADA` sin encuentro asociado
- **WHEN** el jugador crea un encuentro indicando esa reserva, título, nivel y cupo
- **THEN** el sistema llama `POST /matches` sin `inicio`/`fin` y, al éxito, navega al detalle del nuevo encuentro con la cancha y franja heredadas

#### Scenario: Encuentro libre sin reserva
- **GIVEN** un jugador autenticado en la pantalla de creación sin reserva
- **WHEN** completa título, nivel, cupo y una franja futura, y envía
- **THEN** el sistema llama `POST /matches` con `inicio`/`fin` y, al éxito, navega al detalle del nuevo encuentro sin cancha asociada

#### Scenario: Cupo menor a 2 bloqueado en cliente
- **WHEN** el jugador intenta enviar con un cupo máximo menor a 2
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: Reserva ya usada por otro encuentro
- **WHEN** `POST /matches` responde `409` porque la reserva indicada ya originó un encuentro
- **THEN** se muestra un mensaje explicando que esa reserva ya tiene un encuentro, distinto del error de red

#### Scenario: Reserva ajena o no vigente
- **WHEN** `POST /matches` responde `403` (reserva ajena) o `409` (no vigente)
- **THEN** se muestra un mensaje específico para ese caso

#### Scenario: Error de red al crear
- **WHEN** `POST /matches` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

### Requirement: Búsqueda de encuentros
**Repos afectados:** Frontend

El sistema SHALL ofrecer una búsqueda de encuentros `ABIERTO` con franja futura
(`GET /matches?fecha=&nivel=`), con filtros opcionales de fecha y nivel, paginada por cursor con una
acción explícita "cargar más" (mismo patrón que `courts`/`bookings`).

#### Scenario: Búsqueda con filtros
- **GIVEN** encuentros `ABIERTO` futuros de distintos niveles y fechas
- **WHEN** el jugador filtra por fecha y nivel
- **THEN** el sistema consulta `GET /matches` con esos parámetros y muestra solo los encuentros que coinciden

#### Scenario: Búsqueda sin filtros
- **WHEN** el jugador abre la búsqueda sin elegir filtros
- **THEN** el sistema consulta `GET /matches` sin `fecha`/`nivel` y muestra todos los encuentros `ABIERTO` futuros

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el jugador presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Búsqueda sin resultados
- **WHEN** no hay encuentros que coincidan con los filtros
- **THEN** se muestra un estado vacío explícito, no una lista en blanco indistinguible de un error

#### Scenario: Error de red al buscar
- **WHEN** `GET /matches` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Detalle de encuentro con unirse y salir
**Repos afectados:** Frontend

El sistema SHALL mostrar el detalle de un encuentro (`GET /matches/{id}`): datos del encuentro,
organizador (`organizadorNombre`/`organizadorFotoUrl`, con estado por defecto si `null`, navegable a
su perfil de `players`), lista de participantes (`nombre`/`fotoUrl` por cada uno, mismo tratamiento
de `null`, navegables), y cupos restantes. SHALL ofrecer "Unirse" (`POST /matches/{id}/join`) solo
si el encuentro está `ABIERTO`, el usuario no participa y hay cupo; "Salir" (`POST
/matches/{id}/leave`) solo si participa y no es el organizador. Un `409` de cupo lleno, ya
participa, o encuentro no operable MUST refrescar el detalle y mostrar un mensaje específico, no un
error genérico.

#### Scenario: Unirse con cupo disponible
- **GIVEN** un encuentro `ABIERTO` futuro con cupo restante, donde el usuario no participa
- **WHEN** presiona "Unirse"
- **THEN** el sistema llama `POST /matches/{id}/join` y, al éxito, el usuario aparece en la lista de participantes con el cupo actualizado

#### Scenario: Cupo lleno al unirse (409)
- **WHEN** `POST /matches/{id}/join` responde `409` porque el cupo se llenó
- **THEN** el detalle se refresca y se muestra un mensaje explicando que ya no hay cupo

#### Scenario: Participante se sale
- **GIVEN** un encuentro `ABIERTO` donde el usuario participa y no es el organizador
- **WHEN** presiona "Salir"
- **THEN** el sistema llama `POST /matches/{id}/leave` y, al éxito, el cupo restante aumenta y desaparece la opción "Salir"

#### Scenario: El organizador no ve la opción de salir
- **GIVEN** el detalle de un encuentro visto por su propio organizador
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece la acción "Salir" (debe cancelar en su lugar)

#### Scenario: Error de red al consultar el detalle
- **WHEN** `GET /matches/{id}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Mis encuentros
**Repos afectados:** Frontend

El sistema SHALL mostrar el listado propio de encuentros (`GET /matches/mine`, sin paginar), tanto
los organizados como los que el usuario integra como participante, en cualquier estado, indicando el
rol propio en cada uno.

#### Scenario: Encuentros propios con rol distinto
- **GIVEN** un jugador que organiza un encuentro y participa en otro
- **WHEN** abre "Mis encuentros"
- **THEN** ve ambos, cada uno indicando si es organizador o participante

#### Scenario: Sin encuentros propios
- **WHEN** el jugador no organiza ni participa en ningún encuentro
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red en mis encuentros
- **WHEN** `GET /matches/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Cancelación de encuentro por el organizador
**Repos afectados:** Frontend

Solo el organizador SHALL poder cancelar un encuentro `ABIERTO` (`POST /matches/{id}/cancel`),
mediante un diálogo de confirmación que pregunte explícitamente si también se cancela la reserva de
cancha vinculada (`cancelarReserva`), cuando exista una; si esa cancelación sería tardía (misma
regla de 2 horas de `bookings`), el diálogo MUST advertirlo antes de confirmar. Un no-organizador
MUST NOT ver la acción de cancelar.

#### Scenario: Cancelar sin tocar la reserva vinculada
- **GIVEN** un encuentro `ABIERTO` del organizador con reserva vinculada
- **WHEN** cancela sin marcar "cancelar también la reserva"
- **THEN** el sistema llama `POST /matches/{id}/cancel` con `cancelarReserva: false` y el detalle refleja `CANCELADO`, sin afectar la reserva

#### Scenario: Cancelar arrastrando la reserva
- **GIVEN** un encuentro `ABIERTO` del organizador con reserva vinculada
- **WHEN** cancela marcando "cancelar también la reserva"
- **THEN** el sistema llama `POST /matches/{id}/cancel` con `cancelarReserva: true` y el detalle refleja `CANCELADO` con `reservaCancelada: true`

#### Scenario: Advertencia de cancelación tardía de la reserva
- **GIVEN** un encuentro cuya reserva vinculada empieza en menos de 2 horas
- **WHEN** el organizador marca "cancelar también la reserva" antes de confirmar
- **THEN** el diálogo advierte que esa cancelación se marcará como tardía

#### Scenario: Un participante no ve la acción de cancelar
- **GIVEN** el detalle de un encuentro visto por un participante que no es el organizador
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece la acción de cancelar

### Requirement: Estados del ciclo de vida
**Repos afectados:** Frontend

El sistema SHALL reflejar explícitamente los cuatro estados de un encuentro en su detalle:
`ABIERTO` (operable: unirse/salir/cancelar disponibles según rol), `CANCELADO` (solo lectura),
`REALIZADO` (solo lectura, sin ofrecer unirse/salir/cancelar), y `SUSPENDIDO` (solo lectura, con un
mensaje explicando que el organizador perdió su condición Premium y que el encuentro se reactivará
automáticamente si la recupera). Un `409` de unirse/salir/cancelar sobre un encuentro no `ABIERTO`
MUST reflejar el estado real tras refrescar, no quedarse en un estado desactualizado.

#### Scenario: Encuentro realizado es de solo lectura
- **GIVEN** un encuentro `REALIZADO`
- **WHEN** se consulta su detalle
- **THEN** no se ofrecen las acciones de unirse, salir ni cancelar

#### Scenario: Encuentro suspendido explica el motivo
- **GIVEN** un encuentro `SUSPENDIDO`
- **WHEN** se consulta su detalle
- **THEN** se muestra un mensaje explicando que el organizador perdió su Premium y que se reactivará automáticamente si lo recupera, sin ofrecer unirse/salir/cancelar

#### Scenario: 409 por estado no operable refresca el detalle
- **GIVEN** un encuentro que pasó a `REALIZADO`/`CANCELADO`/`SUSPENDIDO` entre que se cargó el detalle y una acción
- **WHEN** el usuario intenta unirse, salir o cancelar y el backend responde `409`
- **THEN** el detalle se refresca y refleja el estado real, con un mensaje explicando que la acción ya no es posible
