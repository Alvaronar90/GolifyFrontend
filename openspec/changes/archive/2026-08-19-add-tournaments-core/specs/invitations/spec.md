## MODIFIED Requirements

### Requirement: Aceptar y rechazar invitación
**Repos afectados:** Frontend

Desde la bandeja, el receptor SHALL poder aceptar (`POST /invitations/{id}/accept`) o rechazar
(`POST /invitations/{id}/reject`) una invitación `PENDIENTE`. Para una invitación `tipoObjetivo:
"TORNEO"`, aceptar SHALL exigir elegir uno de los equipos propios `ACTIVO` del que el usuario es
capitán antes de confirmar, enviando `{equipoId}` en la aceptación; para `ENCUENTRO`/`EQUIPO` la
aceptación sigue sin pedir ningún dato adicional. Un `409` de cupo lleno, encuentro/torneo no
vigente, o equipo no `ACTIVO` al aceptar MUST informar que la invitación sigue pendiente y puede
reintentarse, sin tratarse como error final. Un `400` (falta `equipoId` en una invitación `TORNEO`)
o `403` (el receptor no es capitán del equipo indicado) MUST mostrarse como estados distintos.

#### Scenario: Aceptación exitosa (encuentro o equipo)
- **GIVEN** una invitación `PENDIENTE` de tipo `ENCUENTRO` o `EQUIPO` en la bandeja
- **WHEN** el usuario la acepta
- **THEN** el sistema llama `POST /invitations/{id}/accept` sin cuerpo adicional y, al éxito, la invitación refleja `ACEPTADA`

#### Scenario: Aceptación de invitación a torneo exige elegir equipo
- **GIVEN** una invitación `PENDIENTE` de tipo `TORNEO` en la bandeja
- **WHEN** el usuario intenta aceptarla
- **THEN** se le pide elegir uno de sus equipos `ACTIVO` como capitán antes de confirmar

#### Scenario: Aceptación de torneo exitosa con equipo elegido
- **GIVEN** una invitación `PENDIENTE` de tipo `TORNEO` y el selector de equipo propio
- **WHEN** el usuario elige un equipo y confirma
- **THEN** el sistema llama `POST /invitations/{id}/accept` con `{equipoId}` y, al éxito, la invitación refleja `ACEPTADA`

#### Scenario: Rechazo exitoso
- **GIVEN** una invitación `PENDIENTE` en la bandeja
- **WHEN** el usuario la rechaza
- **THEN** el sistema llama `POST /invitations/{id}/reject` y, al éxito, la invitación refleja `RECHAZADA`

#### Scenario: Cupo lleno al aceptar
- **WHEN** `POST /invitations/{id}/accept` responde `409` (cupo lleno, objetivo no vigente, o equipo no activo)
- **THEN** se muestra un mensaje explicando que la invitación sigue pendiente y puede reintentarse, y la invitación permanece visible como `PENDIENTE`

#### Scenario: Falta el equipo al aceptar una invitación de torneo
- **WHEN** `POST /invitations/{id}/accept` responde `400` porque falta `equipoId` en una invitación `TORNEO`
- **THEN** se muestra un mensaje pidiendo elegir un equipo antes de continuar

#### Scenario: El receptor no es capitán del equipo elegido
- **WHEN** `POST /invitations/{id}/accept` responde `403` porque el receptor no es capitán del equipo indicado
- **THEN** se muestra un mensaje explicando que debe elegir un equipo que capitanee

#### Scenario: Error de red al aceptar o rechazar
- **WHEN** `POST /invitations/{id}/accept` o `/reject` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

## ADDED Requirements

### Requirement: Convocar equipos a un torneo propio
**Repos afectados:** Frontend

Desde el detalle de un torneo `ABIERTO` del que el usuario es organizador (`tournaments`), el
sistema SHALL ofrecer un botón "Convocar equipos" que abre el panel de invitaciones enviadas de ese
torneo (`GET /invitations/sent?tipoObjetivo=TORNEO&objetivoId=`, sin paginar) con un formulario
para enviar una nueva invitación (`POST /invitations` con `tipoObjetivo: "TORNEO"`, pidiendo el
`usuarioId` del receptor directamente — no existe búsqueda de jugadores por nombre en el backend,
mismo criterio que la convocatoria de encuentros y equipos). A diferencia de `ENCUENTRO`/`EQUIPO`,
el envío MUST NOT pedir el equipo del receptor — el receptor lo elige recién al aceptar. Un `409`
de invitación pendiente duplicada o torneo no vigente MUST mostrarse como estados distintos entre
sí y del error de red.

#### Scenario: Envío exitoso a un torneo
- **GIVEN** el organizador de un torneo `ABIERTO` en el panel de convocatoria
- **WHEN** ingresa el `usuarioId` de un jugador y envía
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
