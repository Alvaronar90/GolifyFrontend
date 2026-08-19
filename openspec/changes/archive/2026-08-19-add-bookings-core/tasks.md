## 1. Infraestructura compartida

- [x] 1.1 Instalar `expo-crypto` (`Crypto.randomUUID()` para `Idempotency-Key`, D1)

## 2. API y tipos de `bookings`

- [x] 2.1 Crear `src/bookings/api/types.ts`: `Booking { id, canchaId, inicio, fin, modalidad: 'INFORMAL'|'PROTEGIDA', estado, ventanaPagoHasta, tardia, creadoEn, titularId, titularNombre, titularFotoUrl }`, `OccupiedSlot { inicio, fin, estado, reservaId?, modalidad?, titularId?, titularNombre?, titularFotoUrl? }`, `PaymentProof { id, reservaId, medioPago, referencia, estado, creadoEn, inicio?, fin?, titularId?, titularNombre?, titularFotoUrl? }`, `PaymentMethod { id, tipo, dato, alias }`, `BookingsPage`
- [x] 2.2 Crear `src/bookings/api/bookingsApi.ts`: `crearReserva(datos, idempotencyKey)` (`POST /bookings`), `cancelarReserva(id)` (`POST /bookings/{id}/cancel`), `obtenerMisReservas({cursor?, limit?})` (`GET /bookings/mine`), `obtenerReserva(id)` (`GET /bookings/{id}`), `obtenerOcupacion(canchaId, fecha)` (`GET /courts/{id}/bookings?fecha=`)
- [x] 2.3 Crear `src/bookings/api/paymentProofsApi.ts`: `declararPago(reservaId, datos)` (`POST /bookings/{id}/payment-proof`), `obtenerComprobantes(canchaId, estado?)` (`GET /courts/{id}/payment-proofs`), `confirmarComprobante(id)` / `rechazarComprobante(id)` (`POST /payment-proofs/{id}/confirm|reject`)
- [x] 2.4 Crear `src/bookings/api/paymentMethodsApi.ts`: `obtenerMediosPago(canchaId)` (`GET /courts/{id}/payment-methods`), `publicarMedioPago(canchaId, datos)` (`POST /courts/{id}/payment-methods`), `eliminarMedioPago(canchaId, id)` (`DELETE /courts/{id}/payment-methods/{pmId}`)

## 3. Hooks — creación y ocupación

- [x] 3.1 `useIdempotencyKey()` — genera una clave con `Crypto.randomUUID()`, expone `{ key, regenerate }` (D1)
- [x] 3.2 `useCourtOccupancy(canchaId, fecha)` — `useQuery`, key `['bookings', 'occupancy', canchaId, fecha]`
- [x] 3.3 `useCreateBooking()` — `useMutation`, recibe la `Idempotency-Key` como argumento (no la genera internamente, D1); invalida `['bookings', 'occupancy', canchaId, fecha]` al éxito

## 4. Hooks — detalle, cancelación, historial

- [x] 4.1 `useBooking(id)` — `useQuery`, key `['bookings', id]`, 404 como estado de dato `{ disponible, reserva }` (D5, mismo patrón que `useCourt`); `refetchInterval` de 60s solo mientras `PROTEGIDA`+`ACTIVA` con `ventanaPagoHasta` futura (D3)
- [x] 4.2 `useCancelBooking(id)` — `useMutation`, invalida `['bookings', id]` y `['bookings', 'mine']` al éxito
- [x] 4.3 `useMyBookings()` — `useInfiniteQuery`, key `['bookings', 'mine']`, mismo patrón de cursor que `useCourtsSearch`

## 5. Hooks — pago (jugador)

- [x] 5.1 `usePaymentMethods(canchaId)` — `useQuery`, key `['courts', canchaId, 'payment-methods']` (vista de solo lectura para el jugador)
- [x] 5.2 `useDeclarePaymentProof(reservaId)` — `useMutation`, invalida `['bookings', reservaId]` al éxito

## 6. Hooks — panel del dueño

- [x] 6.1 `usePaymentProofs(canchaId, estado?)` — `useQuery`, key `['courts', canchaId, 'payment-proofs', estado]`
- [x] 6.2 `useConfirmPaymentProof(canchaId)` / `useRejectPaymentProof(canchaId)` — `useMutation`, invalidan `['courts', canchaId, 'payment-proofs']` al éxito
- [x] 6.3 `useManagePaymentMethods(canchaId)` — hooks `usePublishPaymentMethod`/`useDeletePaymentMethod`, invalidan `['courts', canchaId, 'payment-methods']` al éxito

## 7. Pantalla de creación de reserva

- [x] 7.1 Crear `src/bookings/BookingCreateScreen.tsx` (recibe `canchaId` por route param): selector de fecha, lista de franjas ocupadas de solo lectura (D2), selectores de hora inicio/fin (`@react-native-community/datetimepicker`, `mode="time"`), selector de modalidad con texto explicando el riesgo de cada una
- [x] 7.2 Regenerar el `Idempotency-Key` cuando cambian fecha/horario/modalidad (D1); conectar a `useCreateBooking`
- [x] 7.3 Manejar `409`: refrescar `useCourtOccupancy` y mostrar mensaje "horario ya no disponible", conservando el resto del formulario
- [x] 7.4 Manejar `400`/`404` como estados distintos entre sí y del error de red; éxito navega al detalle de la nueva reserva

## 8. Pantalla de detalle y cancelación

- [x] 8.1 Crear `src/bookings/BookingDetailScreen.tsx` (recibe `reservaId` por route param): cancha, horario, modalidad, estado; estado "reserva no disponible" para `disponible: false`; error de red con reintento
- [x] 8.2 Sección de pago (solo si `PROTEGIDA`+`ACTIVA` con ventana vigente): tiempo restante calculado al render (D3), medios de pago de la cancha (`usePaymentMethods`), formulario de comprobante (medio + referencia) conectado a `useDeclarePaymentProof`; oculta la opción si la ventana ya venció
- [x] 8.3 Acción de cancelar con diálogo de confirmación previo; el diálogo advierte explícitamente si faltan menos de 2 horas para el inicio antes de confirmar
- [x] 8.4 Manejar `409` de cancelación (ya finalizada/cancelada/expirada) como estado distinto, reflejando el estado real de la reserva

## 9. Historial de reservas

- [x] 9.1 Crear `src/bookings/MyBookingsScreen.tsx`: lista paginada (`useMyBookings`, botón "cargar más"), estado vacío explícito, error de red con reintento, cada ítem navega a `BookingDetailScreen`

## 10. Panel del dueño — comprobantes y medios de pago

- [x] 10.1 Crear `src/bookings/PaymentProofsScreen.tsx` (recibe `canchaId` por route param): lista de comprobantes pendientes con titular identificado (`titularNombre`/`titularFotoUrl`, estado por defecto si `null`), acciones confirmar/rechazar, error de red con reintento
- [x] 10.2 Manejar `409` de confirmar/rechazar (reserva ya no vigente) refrescando la lista con un mensaje explicativo
- [x] 10.3 Crear `src/bookings/PaymentMethodsScreen.tsx` (recibe `canchaId` por route param): lista de medios de pago propios, formulario para publicar uno nuevo (tipo, dato, alias opcional), acción de eliminar, error de red con reintento sin quitar el ítem hasta confirmar éxito

## 11. Integración de navegación

- [x] 11.1 Agregar rutas `BookingCreate`, `BookingDetail`, `MyBookings`, `PaymentProofs`, `PaymentMethods` a `CourtsStackParamList`/`CourtsStack.tsx`
- [x] 11.2 `CourtDetailScreen` (courts): botón "Reservar" (solo si la cancha está `ACTIVA`) navegando a `BookingCreate`, y un acceso a "Mis reservas" navegando a `MyBookings`
- [x] 11.3 `MyCourtsScreen` (courts): cada ítem de cancha propia gana accesos a "Medios de pago" y "Comprobantes pendientes"
- [x] 11.4 Actualizar `src/bookings/index.ts` para exportar lo que corresponda del módulo

## 12. Tests

- [x] 12.1 Tests de `BookingCreateScreen`: reserva Informal exitosa, reserva Protegida exitosa, 409 refresca ocupación, 400/404 como estados propios, error de red
- [x] 12.2 Tests de `BookingDetailScreen`: detalle propio, reserva no disponible (404), declarar comprobante, ventana vencida oculta el pago, cancelación con y sin advertencia de tardía, 409 al cancelar, error de red
- [x] 12.3 Tests de `MyBookingsScreen`: con reservas, cargar más, estado vacío, error de red
- [x] 12.4 Tests de `PaymentProofsScreen`: confirmar, rechazar, titular sin perfil completado, 409, error de red
- [x] 12.5 Tests de `PaymentMethodsScreen`: publicar, eliminar, error de red
- [x] 12.6 Test del `Idempotency-Key`: mismo valor en un reintento del mismo intento, valor distinto tras cambiar fecha/horario/modalidad
- [x] 12.7 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
