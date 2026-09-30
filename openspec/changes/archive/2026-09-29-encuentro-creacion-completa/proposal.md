## Why

La pantalla "Crear encuentro" (`/Encuentros/MatchCreate`) mostraba nivel, rango de edad, género y tipo
de invitación como barras de botones, no pedía ubicación ni cancha, y el tipo de invitación no tenía
efecto real: un encuentro abierto no avisaba a nadie y uno cerrado solo se podía convocar tipeando
el id del jugador. Se pide:

- Nivel, rango de edad (con la edad de cada categoría), género y tipo de invitación como selects.
- Ubicación (departamento y ciudad, como en el perfil) y una cancha elegida entre las disponibles en
  esa ubicación, fecha y horario.
- Abierta: los jugadores compatibles reciben una notificación con acceso al detalle para unirse.
- Cerrada: buscador de jugadores por nombre para invitar; el invitado acepta o rechaza desde el
  detalle del encuentro.
- Al crear, ir a la lista de encuentros con su estado.

## Contrato de Backend consumido

Change-id de origen: `encuentro-creacion-completa` (`F:\Golify\BackendGolify`). De su
`## Contrato de API`:
- `POST /matches`: nuevos `canchaId` (reserva INFORMAL a nombre del organizador), `departamentoId`,
  `municipioId`; `409` cancha no reservable, `400` ubicación inválida.
- `GET /matches/{id}` → `{ match, participantes, cancha }`; `GET /matches/mine` → `{ items: [{ match, miRol }] }`.
- `GET /courts/available?municipioId=&inicio=&fin=` → `{ items: [{ id, nombre, direccion, departamentoId, municipioId }] }`.
- `GET /matches`: nuevos filtros `rangoEdad`, `departamentoId`, `municipioId`.
- `POST /bookings/{id}/formalize` → reserva `PROTEGIDA` con `ventanaPagoHasta`.
- `GET /players/search?nombre=` → `{ items: [{ usuarioId, nombre, fotoUrl }] }`.
- `GET /invitations/received?tipoObjetivo=&objetivoId=` → `{ items: Invitation[] }`.
- Notificación `ENCUENTRO_DISPONIBLE` con `referenciaId` = encuentro.

## What Changes

- `MatchCreateScreen` rediseñada: selects (`AppSelect`), `UbicacionSelect` preseleccionado con el
  perfil, lista de canchas disponibles (`useAvailableCourts`), buscador de invitados si es cerrado;
  al crear envía las invitaciones y navega a "Mis encuentros".
- `BuscadorJugadores` (players): búsqueda por nombre con selección múltiple; reemplaza el campo de id
  en el panel de convocatoria compartido por encuentros, equipos y torneos.
- `MatchDetailScreen`: cancha del encuentro, tarjeta "Te invitaron" con Aceptar/Rechazar
  (`useReceivedInvitation`), acceso del organizador a la reserva para pagarla, etiquetas de nivel y
  rango con edades.
- `MatchesSearchScreen`: filtros de ubicación (preseleccionada con el perfil) y categoría de edad.
- Alerta de reserva informal (`AvisoReservaInformal`): en el formulario al elegir la cancha y en el
  detalle del encuentro para el organizador, hasta que haga el pago formal.
- `BookingDetailScreen`: "Hacer pago formal" para el titular de una reserva informal.
- Bandeja de notificaciones: ícono por tipo y botón para ir al objetivo; `ENCUENTRO_DISPONIBLE` lleva
  al detalle del encuentro.
- **Corrección de un bug existente**: `GET /matches/{id}` y `GET /matches/mine` responden con el
  encuentro anidado en `match`, pero el frontend los leía planos (el detalle y "Mis encuentros" no
  mostraban datos contra el backend real; los tests no lo detectaban porque mockean la capa de API).
  `matchesApi` ahora los aplana.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `matches`: "Creación de encuentro" y "Búsqueda de encuentros"; nuevo requirement de invitación,
  cancha y alerta de reserva informal en el detalle.
- `invitations`: las tres convocatorias usan el buscador por nombre.
- `notifications`: nuevo requirement de la notificación de encuentro disponible.
- `bookings`: nuevo requirement de pago formal de reserva informal.

## Impact

- Nuevos: `src/players/components/BuscadorJugadores.tsx`, `src/players/hooks/usePlayerSearch.ts`,
  `src/matches/hooks/useAvailableCourts.ts`, `src/invitations/hooks/useReceivedInvitation.ts`,
  `src/bookings/hooks/useFormalizeBooking.ts`, `src/matches/api/matchesApi.test.ts`.
- Modificados: `MatchCreateScreen`, `MatchDetailScreen`, `matchesApi`/`types`, `SentInvitationsPanel`,
  `NotificationsInboxScreen`, `notificationTarget`, `BookingDetailScreen`, APIs de players/invitations/
  bookings, hooks de aceptar/rechazar invitación, y sus tests.
- Depende del backend con `encuentro-creacion-completa` desplegado (migración V26).
