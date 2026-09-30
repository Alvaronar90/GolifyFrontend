## MODIFIED Requirements

### Requirement: Convocar jugadores a un encuentro propio
**Repos afectados:** Frontend

Desde el detalle de un encuentro `ABIERTO` y futuro del que el usuario es organizador
(`matches`), el sistema SHALL ofrecer un botón "Convocar jugadores" que abre el panel de
invitaciones enviadas de ese encuentro (`GET
/invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=`, sin paginar) con un formulario para enviar
invitaciones a uno o más jugadores elegidos con el buscador por nombre (`GET /players/search`, sin
ofrecer a quienes ya tienen una invitación pendiente o aceptada; una invitación `POST /invitations`
por jugador, y los que fallan quedan elegidos para reintentar), **o**, alternativamente, el
`equipoId` de un equipo completo. Al enviar por equipo, la respuesta SHALL
mostrarse como un resultado de lote: la cantidad de invitaciones creadas y, si hubo miembros
omitidos, cada uno con su motivo (ya participaba, ya tenía invitación pendiente, o cuenta
inactiva). Un `409` de receptor-ya-participa o invitación-duplicada, un `422` de autoinvitación, un
`409` de ningún miembro elegible (envío por equipo), y un `404`/`409` de equipo inexistente/disuelto
(envío por equipo) MUST mostrarse como estados distintos entre sí y del error de red.

#### Scenario: Envío exitoso por jugador
- **GIVEN** el organizador de un encuentro `ABIERTO` futuro en el panel de convocatoria
- **WHEN** busca un jugador por nombre, lo elige y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "ENCUENTRO"` y el `usuarioId` del elegido y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

#### Scenario: Receptor ya participa
- **WHEN** `POST /invitations` responde `409` porque el receptor ya participa en el encuentro
- **THEN** se muestra un mensaje explicando que ese jugador ya está en el encuentro

#### Scenario: Invitación pendiente duplicada
- **WHEN** `POST /invitations` responde `409` porque ya existe una invitación pendiente para ese receptor y ese encuentro
- **THEN** se muestra un mensaje explicando que ya se le envió una invitación pendiente

#### Scenario: Autoinvitación
- **WHEN** `POST /invitations` responde `422` porque el organizador se invitó a sí mismo
- **THEN** se muestra un mensaje explicando que no puede invitarse a sí mismo

#### Scenario: Cancelar una invitación enviada
- **GIVEN** una invitación `PENDIENTE` enviada por el organizador, visible en el panel
- **WHEN** la cancela
- **THEN** el sistema llama `POST /invitations/{id}/cancel` y, al éxito, la invitación refleja `CANCELADA`

#### Scenario: Error de red al convocar
- **WHEN** `POST /invitations` o `GET /invitations/sent` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

#### Scenario: Buscador sin resultados o con error
- **WHEN** `GET /players/search` no encuentra jugadores, o falla por error de red
- **THEN** el buscador lo indica con un mensaje propio, sin bloquear el resto del panel

#### Scenario: Envío exitoso a un equipo completo
- **GIVEN** el organizador de un encuentro `ABIERTO` futuro, y un equipo `ACTIVO` con miembros elegibles
- **WHEN** ingresa el `equipoId` de ese equipo (en vez de elegir jugadores) y envía
- **THEN** el sistema llama `POST /invitations` con `equipoId` y muestra la cantidad de invitaciones creadas, sin miembros omitidos

#### Scenario: Miembros omitidos en un envío por equipo
- **WHEN** el envío por equipo responde con `miembrosOmitidos` no vacío
- **THEN** se muestra, para cada miembro omitido, el motivo (ya participa, invitación pendiente existente, o cuenta inactiva)

#### Scenario: Ningún miembro elegible
- **WHEN** el envío por equipo responde `409` porque ningún miembro es elegible
- **THEN** se muestra un mensaje explicando que ningún miembro del equipo puede ser invitado, sin agregar ninguna fila al panel

#### Scenario: Equipo inexistente o disuelto
- **WHEN** el envío por equipo responde `404` (equipo inexistente) o `409` (equipo disuelto)
- **THEN** se muestra un mensaje específico para ese caso, distinto del de "ningún miembro elegible"

### Requirement: Convocar miembros a un equipo propio
**Repos afectados:** Frontend

Desde el detalle de un equipo `ACTIVO` del que el usuario es capitán (`teams`), el sistema SHALL
ofrecer un botón "Invitar miembros" que abre el panel de invitaciones enviadas de ese equipo (`GET
/invitations/sent?tipoObjetivo=EQUIPO&objetivoId=`, sin paginar) con un formulario para enviar una
nueva invitación (`POST /invitations` con `tipoObjetivo: "EQUIPO"`) a jugadores elegidos con el buscador
por nombre, mismo criterio que la convocatoria de encuentros. Un `409` de receptor-ya-miembro o invitación-duplicada, y un
`409` de equipo no vigente (disuelto), MUST mostrarse como estados distintos entre sí y del error de
red.

#### Scenario: Envío exitoso a un miembro
- **GIVEN** el capitán de un equipo `ACTIVO` en el panel de invitación
- **WHEN** busca un jugador por nombre, lo elige y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "EQUIPO"` y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

#### Scenario: Receptor ya es miembro
- **WHEN** `POST /invitations` responde `409` porque el receptor ya es miembro del equipo
- **THEN** se muestra un mensaje explicando que ese jugador ya es miembro

#### Scenario: Invitación pendiente duplicada al equipo
- **WHEN** `POST /invitations` responde `409` porque ya existe una invitación pendiente para ese receptor y ese equipo
- **THEN** se muestra un mensaje explicando que ya se le envió una invitación pendiente

#### Scenario: Equipo disuelto no admite convocatoria
- **WHEN** `POST /invitations` responde `409` porque el equipo ya está `DISUELTO`
- **THEN** se muestra un mensaje explicando que el equipo ya no está activo

#### Scenario: Cancelar una invitación de equipo enviada
- **GIVEN** una invitación `PENDIENTE` de tipo `EQUIPO` enviada por el capitán, visible en el panel
- **WHEN** la cancela
- **THEN** el sistema llama `POST /invitations/{id}/cancel` y, al éxito, la invitación refleja `CANCELADA`

#### Scenario: Error de red al convocar miembros
- **WHEN** `POST /invitations` o `GET /invitations/sent` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Convocar equipos a un torneo propio
**Repos afectados:** Frontend

Desde el detalle de un torneo `ABIERTO` del que el usuario es organizador (`tournaments`), el
sistema SHALL ofrecer un botón "Convocar equipos" que abre el panel de invitaciones enviadas de ese
torneo (`GET /invitations/sent?tipoObjetivo=TORNEO&objetivoId=`, sin paginar) con un formulario
para enviar una nueva invitación (`POST /invitations` con `tipoObjetivo: "TORNEO"`) a jugadores elegidos
con el buscador por nombre, mismo criterio que la convocatoria de encuentros y equipos. A diferencia de `ENCUENTRO`/`EQUIPO`,
el envío MUST NOT pedir el equipo del receptor — el receptor lo elige recién al aceptar. Un `409`
de invitación pendiente duplicada o torneo no vigente MUST mostrarse como estados distintos entre
sí y del error de red.

#### Scenario: Envío exitoso a un torneo
- **GIVEN** el organizador de un torneo `ABIERTO` en el panel de convocatoria
- **WHEN** busca un jugador por nombre, lo elige y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "TORNEO"` y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

#### Scenario: Invitación pendiente duplicada al torneo
- **WHEN** `POST /invitations` responde `409` porque ya existe una invitación pendiente para ese receptor y ese torneo
- **THEN** se muestra un mensaje explicando que ya se le envió una invitación pendiente

#### Scenario: Torneo no vigente
- **WHEN** `POST /invitations` responde `409` porque el torneo ya no está `ABIERTO`
- **THEN** se muestra un mensaje explicando que el torneo ya no admite convocatorias

#### Scenario: Cancelar una invitación de torneo enviada
- **GIVEN** una invitación `PENDIENTE` de tipo `TORNEO` enviada por el organizador, visible en el panel
- **WHEN** la cancela
- **THEN** el sistema llama `POST /invitations/{id}/cancel` y, al éxito, la invitación refleja `CANCELADA`

#### Scenario: Error de red al convocar equipos
- **WHEN** `POST /invitations` o `GET /invitations/sent` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
