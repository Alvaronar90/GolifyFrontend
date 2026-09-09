## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Horario de atención en el detalle de cancha
**Reason**: `cancha-disponibilidad-configurable` elimina por completo el campo `horarioAtencion` del
contrato de `Court` (reemplazado por el modelo de disponibilidad de dos niveles, expuesto por
endpoints separados y visible solo al dueño/`ADMIN`, no en el detalle público de la cancha).
**Migration**: El detalle de cancha (`CourtDetailScreen`) deja de mostrar cualquier sección de
horario — sin reemplazo en la vista pública; la disponibilidad real de una fecha/franja se refleja
implícitamente en qué franjas ofrece el flujo de reserva.
