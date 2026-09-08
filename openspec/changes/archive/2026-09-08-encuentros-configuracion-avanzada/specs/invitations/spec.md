## MODIFIED Requirements

### Requirement: Convocar jugadores a un encuentro propio
**Repos afectados:** Frontend

Desde el detalle de un encuentro `ABIERTO` y futuro del que el usuario es organizador
(`matches`), el sistema SHALL ofrecer un botón "Convocar jugadores" que abre el panel de
invitaciones enviadas de ese encuentro (`GET
/invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=`, sin paginar) con un formulario para enviar
una nueva invitación (`POST /invitations`, pidiendo el `usuarioId` del receptor directamente — no
existe búsqueda de jugadores por nombre en el backend), **o**, alternativamente, el `equipoId` de un
equipo completo — exactamente uno de los dos por envío. Al enviar por equipo, la respuesta SHALL
mostrarse como un resultado de lote: la cantidad de invitaciones creadas y, si hubo miembros
omitidos, cada uno con su motivo (ya participaba, ya tenía invitación pendiente, o cuenta
inactiva). Un `409` de receptor-ya-participa o invitación-duplicada, un `422` de autoinvitación, un
`409` de ningún miembro elegible (envío por equipo), y un `404`/`409` de equipo inexistente/disuelto
(envío por equipo) MUST mostrarse como estados distintos entre sí y del error de red.

#### Scenario: Envío exitoso por jugador
- **GIVEN** el organizador de un encuentro `ABIERTO` futuro en el panel de convocatoria
- **WHEN** ingresa el `usuarioId` de un jugador y envía
- **THEN** el sistema llama `POST /invitations` con `tipoObjetivo: "ENCUENTRO"` y, al éxito, la nueva invitación aparece en el panel como `PENDIENTE`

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

#### Scenario: Envío exitoso a un equipo completo
- **GIVEN** el organizador de un encuentro `ABIERTO` futuro, y un equipo `ACTIVO` con miembros elegibles
- **WHEN** ingresa el `equipoId` de ese equipo (en vez del `usuarioId` de un jugador) y envía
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
