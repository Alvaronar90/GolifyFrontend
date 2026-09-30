## 1. API y hooks

- [x] 1.1 `matchesApi`: aplanar `GET /matches/{id}` (`{ match, participantes, cancha }`) y
      `GET /matches/mine` (`{ match, miRol }`) — corrige el desajuste existente con el backend;
      `obtenerCanchasDisponibles`; tipos `canchaId`/`departamentoId`/`municipioId`/`cancha`.
- [x] 1.2 `useAvailableCourts`, `usePlayerSearch` (espera de 300 ms entre teclas), `useReceivedInvitation`,
      `useFormalizeBooking`; aceptar/rechazar invalidan `['invitations', 'received']` (aceptar también
      `['matches', 'mine']`).
- [x] 1.3 `buscarJugadores`, `obtenerRecibidas`, `formalizarReserva`; `ENCUENTRO_DISPONIBLE` en tipos y en
      `resolveNotificationTarget`.

## 2. Pantallas

- [x] 2.1 `MatchCreateScreen`: selects de nivel/rango (con edades)/género/tipo, ubicación del perfil,
      fecha y horario, lista de canchas disponibles, buscador de invitados si es cerrado, invitaciones
      tras crear, navegación a "Mis encuentros".
- [x] 2.2 `BuscadorJugadores` (selección múltiple con chips) y `SentInvitationsPanel` usándolo en vez del id.
- [x] 2.3 `MatchDetailScreen`: cancha, tarjeta de invitación con Aceptar/Rechazar, "Ver reserva y pago"
      para el organizador, etiquetas de nivel y rango de edad.
- [x] 2.4 `BookingDetailScreen`: "Hacer pago formal" para el titular de una reserva informal activa.
- [x] 2.5 Bandeja de notificaciones: ícono por tipo y botón para ir al objetivo.

## 2b. Búsqueda y alerta de reserva informal

- [x] 2b.1 `useMatchesSearch` con filtros `rangoEdad`/`departamentoId`/`municipioId` y `enabled`;
      `MatchesSearchScreen` con `UbicacionSelect` (perfil) y select de categoría (`rangosEdad.ts` compartido).
- [x] 2b.2 `AvisoReservaInformal` (bookings): en el formulario al elegir cancha y en el detalle del
      organizador mientras la reserva siga informal (consulta `useBooking` solo para el organizador).

## 3. Tests

- [x] 3.1 `MatchCreateScreen.test` reescrito (12): reserva, ubicación del perfil + canchas + payload
      completo, sin cancha, sin canchas, sin ubicación, selects, personalizada válida/ inválida, cerrado con
      invitados, cupo, 409, error de red.
- [x] 3.2 `MatchDetailScreen.test`: invitación aceptar/rechazar/ya respondida, cancha y reserva.
- [x] 3.3 Paneles de convocatoria (encuentros, equipos, torneos) eligiendo al receptor con el buscador.
- [x] 3.4 `BookingDetailScreen.test` (pago formal), `notificationTarget.test`, `matchesApi.test`.
- [x] 3.4b Búsqueda: preselección de ubicación (una sola consulta) y filtro de categoría; detalle: alerta
      informal para el organizador, no para participantes, y "Ver reserva y pago" con reserva protegida;
      formulario: aviso al elegir cancha.
- [x] 3.5 Suite completa: 423/424 — la única falla (`RootNavigator.test.tsx`) ya fallaba antes.
