# matches Specification

## Purpose

Encuentros deportivos: convocar un partido (con o sin reserva de cancha vinculada), unirse/salirse
respetando el cupo, buscar por fecha/nivel, y cancelar con opción de arrastrar la cancelación de la
reserva — el componente social que cierra el ciclo core del producto (perfil → cancha → reserva →
partido).
## Requirements
### Requirement: Creación de encuentro
**Repos afectados:** Frontend

El sistema SHALL ofrecer la creación de un encuentro (`POST /matches`) solo a roles `DUENO_CANCHA`
o `JUGADOR_PREMIUM` — `JUGADOR_BASICO` MUST NOT ver el acceso a esta pantalla. El formulario captura,
en este orden: título, descripción opcional, nivel (select: Entrenamiento/Recreativo/Competitivo),
cupo máximo (mínimo 2, validado en cliente), ubicación (departamento y municipio con
`UbicacionSelect`, preseleccionados con los del perfil), rango de edad (select que muestra la edad de
cada categoría: Infantil (0 a 13 años), Juvenil (14 a 18 años), Libre (cualquier edad), Senior (50
años en adelante), Personalizada — que habilita los campos "Desde" y "Hasta", obligatorios y con
desde < hasta), género (select: Masculino/Femenino/Mixto), tipo de invitación (select: Abierta por
defecto, o Cerrada, con una ayuda que explica cada una), fecha, horario (desde/hasta) y cancha.

La cancha SHALL elegirse de la lista de `GET /courts/available` para la ubicación, fecha y horario
elegidos, que se recalcula al cambiar cualquiera de ellos; sin ubicación o con una franja inválida
MUST NOT consultarse, y una lista vacía SHALL indicarlo. El backend reserva la cancha en modalidad
informal a nombre del organizador: al elegir una cancha, el formulario SHALL avisar que la reserva
queda informal y puede ser desplazada por una reserva protegida hasta hacer el pago formal. Sin ubicación completa, con fin ≤ inicio o sin cancha elegida, el
cliente MUST bloquear el envío con un mensaje, sin llamar al backend.

Si el tipo es Cerrada, el formulario SHALL mostrar el buscador de jugadores por nombre para elegir
invitados; al crear el encuentro se envía una invitación (`POST /invitations`) por cada invitado, de
forma independiente (una que falle no frena las demás).

Desde una reserva propia `ACTIVA`/`CONFIRMADA` (`reservaId`) el encuentro hereda cancha, horario y
ubicación: esos campos no se piden. Al crear, en ambos modos, el sistema SHALL navegar a "Mis
encuentros", donde el encuentro aparece con su estado. Un `409` (cancha tomada mientras tanto, o
reserva ya usada/no vigente) o `403` MUST mostrarse con un mensaje específico, distinto del error de
red.

#### Scenario: Encuentro creado desde una reserva propia
- **GIVEN** un `DUENO_CANCHA`/`JUGADOR_PREMIUM` con una reserva propia `CONFIRMADA` sin encuentro asociado
- **WHEN** crea un encuentro indicando esa reserva, título, nivel y cupo
- **THEN** el formulario no pide ubicación, fecha ni cancha; el sistema llama `POST /matches` con `reservaId` y, al éxito, navega a "Mis encuentros"

#### Scenario: Ubicación preseleccionada y canchas disponibles
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre el formulario sin reserva
- **THEN** la ubicación muestra Nariño / Pasto y se listan las canchas de `GET /courts/available` para Pasto y la franja por defecto

#### Scenario: Encuentro libre sin reserva
- **WHEN** completa los campos, elige una cancha disponible y envía
- **THEN** el sistema llama `POST /matches` con `canchaId`, `inicio`, `fin`, `departamentoId`, `municipioId`, nivel, rango de edad, género y tipo de invitación, y al éxito navega a "Mis encuentros"

#### Scenario: Aviso de reserva informal al elegir cancha
- **WHEN** el organizador elige una cancha disponible
- **THEN** el formulario muestra un aviso de que la reserva queda informal y puede ser desplazada hasta el pago formal

#### Scenario: Sin canchas disponibles
- **WHEN** `GET /courts/available` devuelve una lista vacía
- **THEN** se indica que no hay canchas disponibles en esa ubicación para esa fecha y horario

#### Scenario: Sin cancha o sin ubicación bloqueado en cliente
- **WHEN** se intenta enviar sin cancha elegida, o sin departamento/municipio
- **THEN** el cliente bloquea el envío con un mensaje, sin llamar a `POST /matches`

#### Scenario: Rango de edad con edades por categoría
- **WHEN** el usuario abre el select de rango de edad
- **THEN** cada opción muestra la edad que comprende (ej. "Juvenil (14 a 18 años)")

#### Scenario: Rango de edad personalizado incompleto bloqueado en cliente
- **WHEN** elige Personalizada
- **THEN** aparecen "Desde" y "Hasta"; si falta alguno o desde ≥ hasta, el cliente bloquea el envío con un mensaje

#### Scenario: Encuentro cerrado con invitados
- **GIVEN** el tipo de invitación Cerrada
- **WHEN** el organizador busca jugadores por nombre, elige uno o más y crea el encuentro
- **THEN** el sistema crea el encuentro, envía `POST /invitations` a cada invitado y navega a "Mis encuentros"

#### Scenario: Jugador básico no ve la creación de encuentros
- **GIVEN** un usuario autenticado con rol `JUGADOR_BASICO`
- **WHEN** navega a la pantalla de encuentros
- **THEN** no se ofrece ningún acceso al formulario de creación

#### Scenario: Cupo menor a 2 bloqueado en cliente
- **WHEN** se intenta enviar con un cupo máximo menor a 2
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar al backend

#### Scenario: Encuentro sin rango de edad
- **WHEN** se envía el formulario sin cambiar el rango de edad
- **THEN** el sistema envía la categoría por defecto, Libre (cualquier edad), sin exigir edades

#### Scenario: Reserva ya usada por otro encuentro
- **WHEN** `POST /matches` con `reservaId` responde `409` porque la reserva ya originó un encuentro
- **THEN** se muestra un mensaje específico, distinto del error de red, sin navegar

#### Scenario: Reserva ajena o no vigente
- **WHEN** `POST /matches` con `reservaId` responde `403` (reserva ajena) o `409` (no vigente)
- **THEN** se muestra un mensaje específico para ese caso

#### Scenario: Cancha tomada mientras tanto
- **WHEN** `POST /matches` responde `409`
- **THEN** se muestra un mensaje pidiendo elegir otra opción, sin navegar

#### Scenario: Error de red al crear
- **WHEN** `POST /matches` falla por error de red
- **THEN** se muestra un mensaje de error genérico, sin perder los datos ya ingresados

### Requirement: Búsqueda de encuentros
**Repos afectados:** Frontend

El sistema SHALL ofrecer una búsqueda de encuentros `ABIERTO` con `tipoInvitacion = ABIERTA` y
franja futura (`GET /matches`), con filtros opcionales de ubicación (`UbicacionSelect` con opción
"Todos", preseleccionado con el departamento/municipio del perfil), categoría (select con "Todas" y
las categorías de edad con la edad que comprende cada una), nivel, género y fecha, paginada por
cursor con una acción explícita "cargar más" (mismo patrón que `courts`/`bookings`). La primera
consulta MUST esperar a que se resuelva el perfil para no mostrar resultados sin filtrar. Un
encuentro `CERRADA` MUST NOT aparecer en estos resultados. El botón de crear encuentro SHALL
mostrarse solo con rol `DUENO_CANCHA` o Premium activo.

#### Scenario: Ubicación del perfil preseleccionada
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la búsqueda de encuentros
- **THEN** la ubicación muestra Nariño / Pasto y la primera (y única) consulta envía `departamentoId` y `municipioId` de Pasto

#### Scenario: Filtro por categoría
- **WHEN** elige la categoría "Juvenil (14 a 18 años)"
- **THEN** el sistema consulta `GET /matches` con `rangoEdad=JUVENIL`

#### Scenario: Búsqueda con filtros
- **GIVEN** encuentros `ABIERTO` futuros de distintos niveles, géneros y fechas
- **WHEN** se filtra por fecha, nivel y género
- **THEN** el sistema consulta `GET /matches` con esos parámetros y muestra solo los encuentros que coinciden

#### Scenario: Búsqueda sin filtros
- **WHEN** el perfil no tiene ubicación y no se elige ningún filtro
- **THEN** el sistema consulta `GET /matches` sin filtros y muestra todos los encuentros `ABIERTO` futuros con `tipoInvitacion = ABIERTA`

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** se presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Búsqueda sin resultados
- **WHEN** no hay encuentros que coincidan con los filtros
- **THEN** se muestra un estado vacío explícito, no una lista en blanco indistinguible de un error

#### Scenario: Error de red al buscar
- **WHEN** `GET /matches` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

#### Scenario: Botón de crear encuentro solo para roles habilitados
- **GIVEN** un usuario con rol `DUENO_CANCHA`, o `JUGADOR_PREMIUM` con Premium activo
- **WHEN** abre la búsqueda de encuentros
- **THEN** ve el botón "Crear encuentro"; un `JUGADOR_PREMIUM` sin Premium activo no lo ve

### Requirement: Detalle de encuentro con unirse y salir
**Repos afectados:** Frontend

El sistema SHALL mostrar el detalle de un encuentro (`GET /matches/{id}`): datos del encuentro
(incluido rango de edad, género y tipo de invitación cuando apliquen), organizador
(`organizadorNombre`/`organizadorFotoUrl`, con estado por defecto si `null`, navegable a su perfil
de `players`), lista de participantes (`nombre`/`fotoUrl` por cada uno, mismo tratamiento de `null`,
navegables), y cupos restantes. SHALL ofrecer "Unirse" (`POST /matches/{id}/join`) solo si el
encuentro está `ABIERTO` con `tipoInvitacion = ABIERTA`, el usuario no participa y hay cupo; sobre
un encuentro `CERRADA` MUST NOT ofrecerse "Unirse" — la única vía es aceptar una invitación (ya
soportada, sin cambios). "Salir" (`POST /matches/{id}/leave`) solo si participa y no es el
organizador. Un `409` de cupo lleno, ya participa, encuentro cerrado, o encuentro no operable MUST
refrescar el detalle y mostrar un mensaje específico, no un error genérico.

#### Scenario: Unirse con cupo disponible en encuentro abierto
- **GIVEN** un encuentro `ABIERTO` futuro con `tipoInvitacion = ABIERTA` y cupo restante, donde el usuario no participa
- **WHEN** presiona "Unirse"
- **THEN** el sistema llama `POST /matches/{id}/join` y, al éxito, el usuario aparece en la lista de participantes con el cupo actualizado

#### Scenario: Encuentro cerrado no ofrece "Unirse"
- **GIVEN** el detalle de un encuentro `CERRADA` donde el usuario no participa
- **WHEN** se renderiza la pantalla
- **THEN** no se ofrece la acción "Unirse"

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
rol propio, el nivel y el estado de cada uno. SHALL admitir un filtro opcional por fecha, aplicado
en cliente sobre la lista ya obtenida. Para `JUGADOR_BASICO`, esta pantalla SHALL ser la vista
principal de la tab de encuentros (sin acceso a la búsqueda pública ni a la creación).

#### Scenario: Encuentros propios con rol distinto
- **GIVEN** un usuario que organiza un encuentro y participa en otro
- **WHEN** abre "Mis encuentros"
- **THEN** ve ambos, cada uno indicando si es organizador o participante, su nivel y su estado

#### Scenario: Filtro por fecha
- **GIVEN** encuentros propios en distintas fechas
- **WHEN** se filtra por una fecha
- **THEN** solo se muestran los encuentros cuya franja cae en esa fecha

#### Scenario: Sin encuentros propios
- **WHEN** no se organiza ni se participa en ningún encuentro
- **THEN** se muestra un estado vacío explícito

#### Scenario: Error de red en mis encuentros
- **WHEN** `GET /matches/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

#### Scenario: Jugador básico ve "Mis encuentros" como pantalla principal
- **GIVEN** un usuario autenticado con rol `JUGADOR_BASICO`
- **WHEN** abre la tab de encuentros
- **THEN** ve directamente "Mis encuentros", sin acceso a la búsqueda pública ni al botón de crear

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

### Requirement: Invitación y cancha en el detalle del encuentro
**Repos afectados:** Frontend

El detalle del encuentro SHALL mostrar el nombre y la dirección de su cancha cuando la tenga. Para un
usuario que no es el organizador ni participa, en un encuentro `ABIERTO`, el sistema SHALL consultar
`GET /invitations/received?tipoObjetivo=ENCUENTRO&objetivoId=` y, si tiene una invitación `PENDIENTE`,
mostrar una tarjeta "Te invitaron a este encuentro" con quién lo invitó y las acciones Aceptar
(`POST /invitations/{id}/accept`, que lo une al encuentro) y Rechazar (`POST /invitations/{id}/reject`).
Una invitación ya respondida MUST NOT ofrecerse. Al organizador de un encuentro `ABIERTO` con reserva
vinculada, el detalle SHALL consultar esa reserva (`GET /bookings/{id}`): mientras sea `INFORMAL` y
`ACTIVA`, SHALL mostrar una alerta de que puede ser desplazada por una reserva protegida hasta que haga
el pago formal, con la acción "Hacer pago formal" que lleva al detalle de la reserva; una vez
protegida, SHALL ofrecer "Ver reserva y pago". Otros usuarios MUST NOT ver la alerta.

#### Scenario: Invitado acepta desde el detalle
- **GIVEN** un jugador con una invitación `PENDIENTE` a un encuentro cerrado
- **WHEN** abre el detalle del encuentro y toca Aceptar
- **THEN** el sistema llama `POST /invitations/{id}/accept` y el detalle se actualiza

#### Scenario: Invitado rechaza desde el detalle
- **WHEN** toca Rechazar en la tarjeta de invitación
- **THEN** el sistema llama `POST /invitations/{id}/reject`

#### Scenario: Invitación ya respondida
- **GIVEN** la única invitación del usuario a ese encuentro está `RECHAZADA`
- **THEN** no se muestra la tarjeta de invitación

#### Scenario: Alerta de reserva informal al organizador
- **GIVEN** el organizador de un encuentro cuya reserva vinculada sigue `INFORMAL` y `ACTIVA`
- **WHEN** abre el detalle del encuentro
- **THEN** ve la alerta de que la reserva puede ser desplazada hasta el pago formal, y "Hacer pago formal" lo lleva al detalle de la reserva

#### Scenario: Reserva ya formalizada
- **GIVEN** la reserva vinculada ya es `PROTEGIDA`
- **THEN** el organizador ve "Ver reserva y pago" en vez de la alerta

#### Scenario: Participante no ve la alerta
- **GIVEN** un participante que no es el organizador
- **THEN** no ve la alerta ni se consulta la reserva

