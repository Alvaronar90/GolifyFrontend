# attendance Specification

## Purpose

Registro de asistencia post-encuentro con doble confirmación (jugador + organizador) y conciliación
de discrepancias, más una calificación de asistencia agregada por jugador que sirve de señal de
confianza al resto de la plataforma.

## Requirements

### Requirement: Confirmación de asistencia por el participante
**Repos afectados:** Frontend

En el detalle de un encuentro `REALIZADO`, cada participante SHALL poder confirmar, una sola vez,
si asistió (`POST /matches/{encuentroId}/attendance/self`), dentro de las primeras 24 horas desde
que el encuentro pasó a `REALIZADO`. Un participante que ya confirmó, o cuya ventana ya venció,
MUST NOT ver la acción de confirmar — su estado se muestra de solo lectura.

#### Scenario: Confirmación exitosa
- **GIVEN** un participante de un encuentro `REALIZADO` que todavía no confirmó, dentro de la ventana de 24h
- **WHEN** confirma que asistió
- **THEN** el sistema llama `POST /matches/{encuentroId}/attendance/self` con `{asistio: true}` y, al éxito, su estado deja de mostrar la acción de confirmar

#### Scenario: Ya confirmado no vuelve a mostrar la acción
- **GIVEN** un participante que ya confirmó su asistencia
- **WHEN** vuelve a ver el detalle del encuentro
- **THEN** ve su confirmación reflejada, sin la acción de confirmar disponible

#### Scenario: 409 al confirmar dos veces o fuera de ventana
- **WHEN** `POST /matches/{encuentroId}/attendance/self` responde `409`
- **THEN** se muestra un mensaje explicando que ya no se puede confirmar, y el estado se refleja tal cual está

#### Scenario: Error de red al confirmar
- **WHEN** `POST /matches/{encuentroId}/attendance/self` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Checklist de asistencia por el organizador
**Repos afectados:** Frontend

En el detalle de un encuentro `REALIZADO` del que el usuario es organizador, el sistema SHALL
ofrecer un checklist para confirmar la asistencia de cada participante (incluido él mismo, ya que
es participante de su propio encuentro), dentro de la ventana de 24 horas
(`POST /matches/{encuentroId}/attendance/organizer` con una lista de `{usuarioId, asistio}`). La
respuesta best-effort parcial (`conflictos`) SHALL mostrarse: los participantes reportados en
`conflictos` MUST reflejar que su confirmación no se aplicó, sin bloquear el resto de la petición.
Un participante ya confirmado por el organizador, o fuera de ventana, MUST NOT mostrar la acción de
volver a marcarlo.

#### Scenario: Organizador confirma a todos los participantes
- **GIVEN** el organizador de un encuentro `REALIZADO` con tres participantes sin confirmar
- **WHEN** marca a los tres como asistieron y envía el checklist
- **THEN** el sistema llama `POST /matches/{encuentroId}/attendance/organizer` con los tres y, al éxito, los tres reflejan `confirmadoOrganizador`

#### Scenario: Reenvío parcial reporta conflictos sin perder el resto
- **GIVEN** un checklist donde uno de los participantes ya fue confirmado antes por el organizador
- **WHEN** el organizador reenvía el checklist completo
- **THEN** los pendientes quedan confirmados, y el ya confirmado se muestra como un conflicto sin cambiar su valor original

#### Scenario: Error de red al enviar el checklist
- **WHEN** `POST /matches/{encuentroId}/attendance/organizer` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin perder las marcas ya seleccionadas

### Requirement: Estado de asistencia visible en el detalle del encuentro
**Repos afectados:** Frontend

El detalle de un encuentro `REALIZADO` SHALL mostrar, para cada participante
(`GET /matches/{encuentroId}/attendance`), su estado de asistencia: `PENDIENTE` mientras la ventana
de 24h sigue abierta y falta alguna confirmación, o el resultado final (`ASISTIO`, `NO_ASISTIO`,
`DISCREPANCIA_NO_CONFIRMADO`) una vez cerrado, de forma clara y distinguible entre los tres estados
finales. Un usuario que no participó en el encuentro MUST NOT ver esta sección.

#### Scenario: Estados mixtos visibles
- **GIVEN** un encuentro `REALIZADO` con un participante `PENDIENTE`, otro `ASISTIO` y otro `DISCREPANCIA_NO_CONFIRMADO`
- **WHEN** un participante consulta el detalle
- **THEN** ve el estado correcto de cada uno, distinguible entre sí

#### Scenario: 403 no muestra la sección
- **GIVEN** un encuentro `REALIZADO` y un usuario que no participó
- **WHEN** consulta el detalle
- **THEN** no se muestra la sección de asistencia (el backend respondería 403 si se consultara)

#### Scenario: Error de red al consultar la asistencia
- **WHEN** `GET /matches/{encuentroId}/attendance` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Calificación de asistencia en el perfil público
**Repos afectados:** Frontend

El perfil público de un jugador (`PlayerProfileScreen`) SHALL mostrar su calificación de asistencia
(`GET /attendance/players/{usuarioId}`): `porcentajeAsistencia` junto a `totalConvocatorias`,
`totalAsistencias` y `totalDiscrepancias`. Un jugador sin ningún registro cerrado SHALL mostrarse
con 0% y contadores en 0, no como una sección vacía o un error.

#### Scenario: Jugador con historial
- **GIVEN** un jugador con convocatorias y asistencias registradas
- **WHEN** se consulta su perfil público
- **THEN** se muestra su `porcentajeAsistencia` junto a sus contadores

#### Scenario: Jugador sin historial
- **GIVEN** un jugador que nunca participó en un encuentro `REALIZADO`
- **WHEN** se consulta su perfil público
- **THEN** se muestra 0% de asistencia con contadores en 0, no un estado de error

#### Scenario: Error de red al consultar la calificación
- **WHEN** `GET /attendance/players/{usuarioId}` falla por error de red
- **THEN** la sección de asistencia del perfil muestra un mensaje de error con opción de reintentar, sin bloquear el resto del perfil
