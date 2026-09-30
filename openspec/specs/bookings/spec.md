# bookings Specification

## Purpose

Reserva de cancha (creación, pago Protegida, cancelación, historial) para jugadores, y gestión de
medios de pago y confirmación de comprobantes para dueños de cancha — la transacción central de
Golify, sobre la que `matches` puede montarse.
## Requirements
### Requirement: Creación de reserva
**Repos afectados:** Frontend

Desde el detalle de una cancha `ACTIVA` (`courts`), el sistema SHALL ofrecer una pantalla de
creación de reserva: elegir fecha, ver las franjas ya ocupadas de ese día
(`GET /courts/{id}/bookings?fecha=`) como referencia de solo lectura, ingresar horario propio
(inicio/fin) y elegir modalidad `INFORMAL` o `PROTEGIDA`, con un texto explícito del riesgo de cada
una (Informal puede perder el cupo; Protegida requiere comprobante dentro de una ventana). Cada
intento SHALL enviar un `Idempotency-Key` (UUID nuevo por intento; el mismo valor SHALL reutilizarse
si el cliente reintenta automáticamente ese mismo intento — p. ej. tras un timeout — y SHALL
renovarse para un intento distinto del usuario, p. ej. tras cambiar el horario). Un `409` (horario
ocupado, o Protegida no desplazable) SHALL refrescar la ocupación mostrada, no tratarse como error
genérico. Un `404` (cancha inexistente/`INACTIVA`) o `400` (franja inválida/pasada) MUST mostrarse
como estados distintos del error de red.

#### Scenario: Reserva Informal exitosa
- **GIVEN** una cancha `ACTIVA` y una franja futura libre
- **WHEN** el jugador la reserva en modalidad `INFORMAL`
- **THEN** el sistema llama `POST /bookings` con un `Idempotency-Key` y, al éxito, navega al detalle de la nueva reserva

#### Scenario: Reserva Protegida exitosa
- **GIVEN** una cancha `ACTIVA` y una franja futura libre
- **WHEN** el jugador la reserva en modalidad `PROTEGIDA`
- **THEN** al éxito, el detalle de la reserva muestra la ventana de pago (`ventanaPagoHasta`)

#### Scenario: Horario ocupado (409) refresca la disponibilidad
- **GIVEN** el jugador intenta reservar una franja que otro usuario acaba de ocupar
- **WHEN** `POST /bookings` responde `409`
- **THEN** la pantalla refresca la lista de franjas ocupadas y muestra un mensaje explicando que el horario ya no está disponible, sin perder el resto del formulario

#### Scenario: Reintento automático reutiliza la misma clave
- **GIVEN** un intento de reserva cuya petición inicial no obtuvo respuesta (timeout)
- **WHEN** el cliente reintenta automáticamente ese mismo intento
- **THEN** reutiliza el mismo `Idempotency-Key` de la petición original

#### Scenario: Un nuevo intento usa una clave nueva
- **GIVEN** un jugador que cambia el horario elegido tras un intento anterior
- **WHEN** envía la reserva con el nuevo horario
- **THEN** el sistema genera un `Idempotency-Key` distinto al del intento anterior

#### Scenario: Franja inválida o cancha no disponible
- **WHEN** `POST /bookings` responde `400` o `404`
- **THEN** se muestra un mensaje específico para ese caso, distinto del de horario ocupado o del error de red

#### Scenario: Error de red al crear la reserva
- **WHEN** `POST /bookings` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder los datos ya ingresados

### Requirement: Pago de una reserva Protegida
**Repos afectados:** Frontend

Para una reserva `PROTEGIDA` en `ACTIVA`, la pantalla de detalle SHALL mostrar el tiempo restante de
la ventana de pago (calculado a partir de `ventanaPagoHasta` en cada render, refrescado
periódicamente — sin un timer que actualice cada segundo), los medios de pago publicados por el
dueño de esa cancha (`GET /courts/{id}/payment-methods`), y un formulario para declarar un
comprobante (`POST /bookings/{id}/payment-proof`: medio de pago y referencia). Si el dueño rechaza
un comprobante, el sistema SHALL permitir declarar uno nuevo mientras la ventana siga abierta. Una
reserva cuya ventana ya venció (`EXPIRADA` al refrescar) MUST dejar de ofrecer la opción de declarar
pago.

#### Scenario: Declarar un comprobante de pago
- **GIVEN** una reserva `PROTEGIDA` `ACTIVA` dentro de su ventana de pago
- **WHEN** el titular completa medio de pago y referencia, y envía
- **THEN** el sistema llama `POST /bookings/{id}/payment-proof` y, al éxito, muestra el comprobante en estado `PENDIENTE`

#### Scenario: Comprobante rechazado permite reintentar
- **GIVEN** un comprobante `RECHAZADO` de una reserva cuya ventana sigue vigente
- **WHEN** el titular abre el detalle de la reserva
- **THEN** puede declarar un nuevo comprobante

#### Scenario: Ventana vencida oculta la opción de pago
- **GIVEN** una reserva `PROTEGIDA` cuya `ventanaPagoHasta` ya pasó
- **WHEN** el titular consulta su detalle y el estado se refresca a `EXPIRADA`
- **THEN** ya no se ofrece declarar un comprobante de pago

#### Scenario: Error de red al declarar el pago
- **WHEN** `POST /bookings/{id}/payment-proof` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder lo ya ingresado

### Requirement: Cancelación de reserva
**Repos afectados:** Frontend

El titular de una reserva `ACTIVA` o `CONFIRMADA` SHALL poder cancelarla desde su detalle
(`POST /bookings/{id}/cancel`), con una confirmación previa explícita. Si faltan menos de 2 horas
para el inicio, la confirmación MUST advertir que la cancelación se marcará como tardía antes de
que el jugador confirme (regla de negocio: gratuita en esta fase, mostrada igual como distinta de
una cancelación con anticipación).

#### Scenario: Cancelación con anticipación
- **GIVEN** una reserva cuyo inicio es en más de 2 horas
- **WHEN** el titular la cancela y confirma
- **THEN** el sistema llama `POST /bookings/{id}/cancel` y el detalle refleja `CANCELADA_POR_JUGADOR` sin advertencia de tardía

#### Scenario: Cancelación tardía advierte antes de confirmar
- **GIVEN** una reserva cuyo inicio es en menos de 2 horas
- **WHEN** el titular intenta cancelarla
- **THEN** el diálogo de confirmación advierte explícitamente que se marcará como tardía, antes de llamar al backend

#### Scenario: Cancelar una reserva ya finalizada
- **WHEN** `POST /bookings/{id}/cancel` responde `409` (ya finalizada/cancelada/expirada)
- **THEN** se muestra un mensaje explicando que la reserva ya no se puede cancelar, y el detalle refleja su estado real

#### Scenario: Error de red al cancelar
- **WHEN** `POST /bookings/{id}/cancel` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, y el estado mostrado no cambia hasta que la cancelación tenga éxito

### Requirement: Historial de reservas propias
**Repos afectados:** Frontend

El sistema SHALL mostrar el historial de reservas del jugador autenticado (`GET /bookings/mine`),
paginado por cursor con una acción explícita "cargar más" (mismo patrón que la búsqueda de canchas
de `courts`), incluyendo reservas de cualquier estado.

#### Scenario: Historial con reservas
- **GIVEN** un jugador con reservas de distintos estados
- **WHEN** abre "Mis reservas"
- **THEN** ve todas sus reservas ordenadas por fecha de creación descendente, con su estado visible

#### Scenario: Cargar más del historial
- **GIVEN** un historial cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el jugador presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Historial vacío
- **GIVEN** un jugador sin reservas todavía
- **WHEN** abre "Mis reservas"
- **THEN** ve un estado vacío explícito, no una lista en blanco indistinguible de un error

#### Scenario: Error de red al consultar el historial
- **WHEN** `GET /bookings/mine` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Detalle de una reserva propia
**Repos afectados:** Frontend

El sistema SHALL mostrar el detalle de una reserva (`GET /bookings/{id}`) al titular, incluyendo
cancha, horario, modalidad, estado, y — si es `PROTEGIDA` — el estado de su comprobante de pago si
existe. Un `404` (reserva ajena o inexistente) MUST mostrarse como "reserva no disponible".

#### Scenario: Ver el detalle de una reserva propia
- **GIVEN** una reserva del jugador autenticado
- **WHEN** consulta su detalle
- **THEN** ve la cancha, horario, modalidad y estado actuales

#### Scenario: Reserva no disponible
- **GIVEN** un id de reserva ajena o inexistente
- **WHEN** se consulta su detalle
- **THEN** se muestra un estado "reserva no disponible" en vez de un error genérico

#### Scenario: Error de red al consultar el detalle
- **WHEN** `GET /bookings/{id}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Panel de comprobantes de pago del dueño
**Repos afectados:** Frontend

Para cada cancha propia, el dueño SHALL poder ver los comprobantes de pago pendientes
(`GET /courts/{id}/payment-proofs?estado=PENDIENTE`), con el titular identificado
(`titularNombre`/`titularFotoUrl`, con estado por defecto si el titular no completó su perfil), y
confirmar o rechazar cada uno (`POST /payment-proofs/{id}/confirm|reject`). La lista SHALL
actualizarse sin recargar manualmente tras confirmar o rechazar.

#### Scenario: Confirmar un comprobante pendiente
- **GIVEN** un comprobante `PENDIENTE` de una cancha propia
- **WHEN** el dueño lo confirma
- **THEN** el sistema llama `POST /payment-proofs/{id}/confirm` y el comprobante desaparece de la lista de pendientes

#### Scenario: Rechazar un comprobante pendiente
- **GIVEN** un comprobante `PENDIENTE` de una cancha propia
- **WHEN** el dueño lo rechaza
- **THEN** el sistema llama `POST /payment-proofs/{id}/reject` y el comprobante desaparece de la lista de pendientes

#### Scenario: Comprobante de titular sin perfil completado
- **GIVEN** un comprobante pendiente cuyo titular nunca completó su perfil
- **WHEN** el dueño abre el panel
- **THEN** ve un estado por defecto para ese titular (nombre genérico, avatar por defecto), sin error

#### Scenario: Confirmación sobre una reserva ya no vigente
- **WHEN** `POST /payment-proofs/{id}/confirm` responde `409` (reserva ya no `ACTIVA`)
- **THEN** se muestra un mensaje explicando que la reserva ya cambió de estado, y la lista se refresca

#### Scenario: Error de red en el panel de comprobantes
- **WHEN** `GET /courts/{id}/payment-proofs` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Medios de pago de cancha
**Repos afectados:** Frontend

Para cada cancha propia, el dueño SHALL poder publicar (`POST /courts/{id}/payment-methods`: tipo,
dato, alias opcional) y eliminar (`DELETE /courts/{id}/payment-methods/{pmId}`) medios de pago. Un
jugador con acceso a una cancha SHALL poder consultarlos (`GET /courts/{id}/payment-methods`) al
declarar el pago de una reserva Protegida sobre esa cancha.

#### Scenario: Dueño publica un medio de pago
- **GIVEN** una cancha propia
- **WHEN** el dueño completa tipo y dato, y lo publica
- **THEN** el sistema llama `POST /courts/{id}/payment-methods` y el nuevo medio aparece en la lista sin recargar manualmente

#### Scenario: Dueño elimina un medio de pago
- **GIVEN** un medio de pago publicado de una cancha propia
- **WHEN** el dueño lo elimina
- **THEN** el sistema llama `DELETE /courts/{id}/payment-methods/{pmId}` y el medio desaparece de la lista

#### Scenario: Jugador consulta los medios de pago al declarar un comprobante
- **GIVEN** una cancha con medios de pago publicados
- **WHEN** un jugador con una reserva `PROTEGIDA` sobre esa cancha abre el formulario de pago
- **THEN** ve la lista de medios de pago disponibles

#### Scenario: Error de red al gestionar medios de pago
- **WHEN** `POST` o `DELETE /courts/{id}/payment-methods` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin quitar el medio de pago de la lista hasta que la operación tenga éxito

### Requirement: Pago formal de una reserva informal
**Repos afectados:** Frontend

En el detalle de una reserva `INFORMAL` en estado `ACTIVA`, el titular SHALL ver una explicación de
que una reserva informal puede ser desplazada y la acción "Hacer pago formal"
(`POST /bookings/{id}/formalize`). Al éxito la reserva pasa a protegida y aplica el flujo de pago con
comprobante existente. Otro usuario, o una reserva protegida, MUST NOT ver la acción. Un `409` MUST
mostrarse como "ya no se puede formalizar", distinto del error de red.

#### Scenario: Titular formaliza su reserva
- **GIVEN** el titular en el detalle de su reserva informal activa (ej. la del encuentro que creó)
- **WHEN** toca "Hacer pago formal"
- **THEN** el sistema llama `POST /bookings/{id}/formalize` y el detalle pasa a mostrar la sección de pago

#### Scenario: Reserva ajena
- **GIVEN** un usuario que no es el titular viendo una reserva informal
- **THEN** no se ofrece "Hacer pago formal"

