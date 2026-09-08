## MODIFIED Requirements

### Requirement: Registro de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** manejar los `403` de `POST /courts` (sin solicitud / pendiente / rechazada, contrato ya archivado en el backend, change-id `add-court-owner-approval`) y los `400` de ubicación inválida (departamento inexistente / municipio inexistente / municipio que no pertenece al departamento, contrato ya archivado en el backend, change-id `integrate-courts-locations-catalog`) con un mensaje específico por caso; agregar el editor de horario de atención por día de la semana; mostrar "cancha creada, pendiente de activación" tras un registro exitoso en vez de darla por operativa de inmediato.

El panel del dueño SHALL ofrecer un formulario para registrar una cancha (`POST /courts`), visible
únicamente cuando su solicitud de dueño está `APROBADO`, con nombre, descripción opcional,
dirección, ubicación seleccionada con `UbicacionSelect` (departamento→municipio, catálogo real de
`locations`, nunca texto libre), y un horario de atención opcional por día de la semana (`diaSemana`,
`horaInicio`, `horaFin`). `nombre`, `dirección`, `departamentoId` y `municipioId` MUST ser
obligatorios en el cliente antes de enviar, espejando la validación `400` del servidor. Cualquier
rango horario activo con `horaInicio >= horaFin` MUST bloquear el envío en el cliente con un mensaje
claro, antes de llamar al backend. Al éxito, la cancha SHALL crearse en estado `INACTIVA` y el
sistema SHALL mostrar un mensaje indicando que quedó pendiente de activación, en vez de darla por
operativa de inmediato.

#### Scenario: Registro exitoso queda pendiente de activación
- **GIVEN** un dueño `APROBADO` con el formulario de registro completo (incluida ubicación)
- **WHEN** lo envía
- **THEN** el sistema llama `POST /courts` con `departamentoId`/`municipioId` y, al éxito, muestra un mensaje de "cancha creada, pendiente de activación"

#### Scenario: Registro con horario de atención válido
- **GIVEN** un dueño `APROBADO` completando el formulario de registro
- **WHEN** activa uno o más días con un rango horario válido y envía
- **THEN** el sistema incluye `horarioAtencion` en `POST /courts` con esos rangos

#### Scenario: Rango horario inválido bloquea el envío
- **GIVEN** un dueño completando el formulario de registro
- **WHEN** activa un día con `horaInicio` igual o posterior a `horaFin` e intenta enviar
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: Envío sin campos obligatorios
- **WHEN** el dueño intenta enviar sin `nombre`, sin `dirección`, o sin completar departamento/municipio
- **THEN** el cliente bloquea el envío y muestra el error de validación correspondiente, sin llamar al backend

#### Scenario: Error de red al registrar
- **WHEN** `POST /courts` falla por error de red
- **THEN** se muestra un mensaje de error visible, se conservan los datos ya ingresados, y se permite reintentar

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

## ADDED Requirements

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

### Requirement: Horario de atención en el detalle de cancha
**Repos afectados:** Frontend + Backend
**Frontend debe:** mostrar el horario de atención resuelto por el backend en el detalle de cancha (`GET /courts/{id}`), sin asumir que limita las franjas reservables.

El detalle de una cancha SHALL mostrar su horario de atención por día de la semana cuando esté
definido. Una cancha sin horario de atención definido MUST mostrar el detalle normalmente, sin esa
sección.

#### Scenario: Detalle con horario de atención definido
- **GIVEN** una cancha con horario de atención definido para uno o más días
- **WHEN** se consulta su detalle
- **THEN** el sistema muestra cada día con su rango horario

#### Scenario: Detalle sin horario de atención definido
- **GIVEN** una cancha sin horario de atención definido
- **WHEN** se consulta su detalle
- **THEN** el sistema no muestra la sección de horario de atención, sin error

### Requirement: Búsqueda administrativa de canchas por nombre
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `GET /courts?nombre=` (rol `ADMIN`) según el contrato ya archivado en el backend.

Una pantalla accesible solo para `ADMIN` SHALL ofrecer un campo de búsqueda por nombre de cancha,
mostrando canchas de cualquier estado (incluidas `INACTIVA`), con una acción para activar o
desactivar cada resultado directamente (`PATCH /courts/{id}/estado`), sin pasar por la solicitud de
activación.

#### Scenario: Admin busca canchas por nombre
- **GIVEN** un `ADMIN` autenticado en la pantalla de búsqueda administrativa
- **WHEN** escribe un nombre parcial
- **THEN** el sistema llama `GET /courts?nombre=<texto>` y muestra canchas de cualquier estado que coincidan

#### Scenario: Admin cambia el estado directamente desde el buscador
- **GIVEN** un resultado de búsqueda con una cancha `INACTIVA`
- **WHEN** el `ADMIN` presiona "Activar"
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `ACTIVA` directamente, sin crear una solicitud

#### Scenario: Búsqueda sin resultados
- **GIVEN** un `ADMIN` que busca un nombre que no coincide con ninguna cancha
- **THEN** el sistema muestra un estado vacío
