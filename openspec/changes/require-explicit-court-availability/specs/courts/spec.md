## MODIFIED Requirements

### Requirement: Disponibilidad configurable de la cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /courts/{id}/availability/base-config`,
`GET /courts/{id}/availability?anio=&mes=`, `GET /courts/{id}/availability/{fecha}`,
`PATCH /courts/{id}/availability/{fecha}` y `PUT /courts/{id}/availability/{fecha}/slots/{horaInicio}`
según el contrato ya archivado en el backend (change-id `cancha-disponibilidad-configurable`, con el
default invertido por `require-explicit-court-availability`: sin configuración, `estadoDia` es
`NO_DISPONIBLE`).

Desde el panel del dueño (`MyCourtsScreen`), cada cancha propia SHALL ofrecer un botón
"Disponibilidad" que navega a una pantalla dedicada con: un formulario de configuración base (año
— actual y los dos siguientes —, meses, días de la semana y horas, todos de selección múltiple
salvo el año) que al enviarse genera el calendario de esa cancha; un calendario mensual (filtro
año/mes) con una fila de encabezado fija con los 7 días de la semana (Lunes a Domingo) sobre las
columnas de la grilla, que colorea cada día según su `estadoDia` (verde `DISPONIBLE`, amarillo
`NO_DISPONIBLE`) — una cancha recién creada, o cualquier mes sin ninguna configuración, SHALL
mostrar todos los días en `NO_DISPONIBLE`, nunca "todo verde" sin que el dueño haya configurado
nada; y, al tocar un día, un modal que permite cambiar el estado del día completo y editar franjas
horarias individuales de ese día, incluida la opción de marcarlas `OCUPADA` manualmente sin crear
una reserva. El envío del formulario base y cualquier edición del modal SHALL reflejarse en el
calendario sin recargar manualmente. El backend sigue siendo la única fuente de verdad: el cliente
NUNCA decide por sí solo si una franja es finalmente reservable.

#### Scenario: El calendario mensual muestra el encabezado de días de la semana
- **GIVEN** el calendario de disponibilidad de una cancha, para cualquier mes
- **WHEN** se renderiza la grilla mensual
- **THEN** una fila de encabezado fija muestra los 7 días de la semana (Lunes a Domingo) alineados
  con las columnas de los días del mes, encima de cualquier fila de fechas

#### Scenario: Cancha recién creada muestra el calendario todo no disponible
- **GIVEN** una cancha recién registrada por el dueño, sin ninguna configuración de disponibilidad
- **WHEN** el dueño abre la pantalla de "Disponibilidad" para el mes actual
- **THEN** el sistema llama `GET /courts/{id}/availability?anio=&mes=` y colorea todos los días del
  mes en amarillo (`NO_DISPONIBLE`) — nunca en verde por ausencia de configuración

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
