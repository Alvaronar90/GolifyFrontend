## Why

Sin un sistema de asistencia, el organizador de un encuentro no tiene forma de saber si un jugador
con historial de no-shows va a presentarse — el problema central de confianza entre desconocidos que
`matches` intenta resolver. El backend ya cerró `add-attendance-core`: encuentros `REALIZADO`
generan automáticamente un registro de asistencia por participante, con doble confirmación
(jugador + organizador) y una calificación agregada. Este change conecta esa bandeja al frontend.

## What Changes

- En el detalle de un encuentro `REALIZADO`, cada participante (incluido el organizador, que
  también es participante) SHALL poder confirmar si asistió dentro de las primeras 24 horas desde
  que el encuentro se marcó `REALIZADO`, una sola vez.
- El organizador, además de su propia confirmación como participante, SHALL tener un checklist para
  confirmar la asistencia de cada uno de los demás participantes, dentro de la misma ventana de 24h.
- El detalle del encuentro SHALL mostrar el estado de asistencia de cada participante: `PENDIENTE`
  mientras la ventana sigue abierta, o el resultado final (`ASISTIO`/`NO_ASISTIO`/
  `DISCREPANCIA_NO_CONFIRMADO`) una vez cerrado.
- El perfil público de un jugador (`PlayerProfileScreen`) SHALL mostrar su `porcentajeAsistencia`
  como señal de confianza, junto a sus contadores (`totalConvocatorias`, `totalAsistencias`,
  `totalDiscrepancias`). Un jugador sin historial SHALL mostrarse con 0% en vez de una sección
  vacía o un error — la ausencia de historial es un estado normal, no un fallo.

## Capabilities

### New Capabilities
- `attendance`: confirmación de asistencia post-encuentro con doble confirmación y conciliación, y
  calificación de asistencia agregada por jugador.

### Modified Capabilities
(ninguna)

## Impact

- Nuevo módulo `src/attendance/` (api, hooks).
- `src/matches/MatchDetailScreen.tsx`: sección de asistencia visible solo cuando `estado ===
  'REALIZADO'` — confirmación propia para cualquier participante, checklist adicional para el
  organizador.
- `src/players/PlayerProfileScreen.tsx`: nueva sección con la calificación de asistencia del
  jugador consultado.
- No afecta `matches` (la transición a `REALIZADO` y la publicación del evento que dispara la
  creación de registros ya ocurre enteramente en el backend, sin acción del frontend) ni ningún
  otro módulo existente.

## Contrato de Backend consumido

Change-id de origen: `add-attendance-core` (backend, archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-08-17-add-attendance-core`), design.md
`## Contrato de API`:

- `GET /matches/{encuentroId}/attendance` — autenticado, requiere ser organizador o participante
  (403 si no, 404 si el encuentro no existe). 200: `{encuentroId, registros: [{usuarioId,
  confirmadoJugador: boolean|null, confirmadoOrganizador: boolean|null, estadoFinal:
  "PENDIENTE"|"ASISTIO"|"NO_ASISTIO"|"DISCREPANCIA_NO_CONFIRMADO"}]}`.
- `POST /matches/{encuentroId}/attendance/self` — autenticado, debe ser participante con registro.
  Body `{asistio: boolean}`. 200 con el registro actualizado. 404 si no existe registro para
  (encuentroId, usuario autenticado). 409 si ya confirmó antes, o si la ventana de 24h venció.
- `POST /matches/{encuentroId}/attendance/organizer` — autenticado, debe ser el organizador. Body
  `{registros: [{usuarioId, asistio}]}`. 200: `{actualizados: [usuarioId], conflictos:
  [usuarioId]}` — best-effort parcial, no todo-o-nada; `conflictos` son los que ya tenían
  `confirmadoOrganizador` o cuya ventana venció, no se tocan, el resto sí se procesa. 403 si no es
  el organizador. 404 si el encuentro no existe.
- `GET /attendance/players/{usuarioId}` — cualquier autenticado. 200 siempre (nunca 404, un usuario
  sin historial responde con contadores en 0): `{usuarioId, totalConvocatorias, totalAsistencias,
  totalDiscrepancias, porcentajeAsistencia}`.
- Los registros de asistencia se crean automáticamente en el backend cuando un encuentro pasa a
  `REALIZADO` — sin acción del frontend; el frontend solo consume los cuatro endpoints de arriba.

Fuera de alcance explícito (igual que el backend): calificación de asistencia por equipo (`matches`
no asocia participante↔equipo dentro de un encuentro), notificaciones push del flujo de asistencia
(el mecanismo ya existe en `notifications`, pero conectar un listener nuevo es un change aparte),
penalización monetaria por cancelación tardía.
