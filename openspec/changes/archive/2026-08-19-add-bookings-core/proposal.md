## Why

`courts` cerró la entrada al flujo ("ver una cancha"); `bookings` es el paso que la convierte en
producto real — reservar. Es el tercer eslabón de la 1ª ola del roadmap (`players` → `courts` →
`bookings` → `matches`) y la transacción central de Golify: sin esto, `matches` (que puede nacer de
una reserva) no tiene nada de qué partir.

## What Changes

- **Crear reserva** (jugador, desde el detalle de una cancha en `courts`): elegir fecha, ver las
  franjas ya ocupadas ese día (`GET /courts/{id}/bookings?fecha=`) como referencia de solo lectura,
  elegir horario propio e ir/venido en modalidad `INFORMAL` o `PROTEGIDA` — con la UI explicando
  claramente el riesgo de Informal (puede perder el cupo si alguien reserva Protegida sobre la misma
  franja) frente a Protegida (requiere comprobante de pago dentro de una ventana de tiempo), tal
  como ya lo exige `openspec/project.md`. `409` (horario ocupado, o Protegida no desplazable) se
  maneja refrescando la ocupación, no como error genérico. Cada intento de reserva SHALL llevar un
  `Idempotency-Key` (UUID nuevo por intento, **reutilizado** en reintentos automáticos del mismo
  intento — doble tap accidental — para no duplicar la reserva).
- **Pago de una reserva Protegida** (jugador, titular): ver la cuenta regresiva de `ventanaPagoHasta`
  (calculada al render + refetch periódico, sin un timer que tickee cada segundo — ver design.md),
  los medios de pago publicados por el dueño de esa cancha (`GET /courts/{id}/payment-methods`), y
  declarar un comprobante (`POST /bookings/{id}/payment-proof`: medio + referencia). Un rechazo del
  dueño SHALL permitir declarar un nuevo comprobante mientras la ventana siga abierta.
- **Detalle y cancelación** (jugador, titular): `GET /bookings/{id}` con el estado actual, y
  `POST /bookings/{id}/cancel` con confirmación previa — avisando explícitamente cuando falten menos
  de 2 horas para el inicio (cancelación "tardía", gratuita igual en esta fase, pero marcada) — regla
  de negocio ya confirmada en `project.md`.
- **Historial de reservas** (jugador): `GET /bookings/mine` paginado por cursor, mismo patrón de
  "cargar más" que `useCourtsSearch` de `courts`.
- **Panel de comprobantes del dueño** (dueño de cancha, por cancha): `GET
  /courts/{id}/payment-proofs?estado=PENDIENTE` y confirmar/rechazar
  (`POST /payment-proofs/{id}/confirm|reject`).
- **Medios de pago de cancha** (dueño de cancha, por cancha) — la funcionalidad diferida
  explícitamente de `add-courts-core`: publicar y eliminar (`POST`/`DELETE
  /courts/{id}/payment-methods`), reutilizados por el flujo de pago del jugador arriba.
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`).

**Fuera de alcance (explícito):**
- Cualquier integración real de pasarela de pago — el comprobante es una referencia manual
  (medio + texto), tal como lo modela el backend; no hay cobro automático.
- Un selector visual de horario tipo calendario/grilla — se muestra la lista de franjas ocupadas
  como referencia de solo lectura y el jugador ingresa su horario deseado con selectores de hora; el
  backend sigue siendo el árbitro final (`409`) contra condiciones de carrera, así que un selector
  más sofisticado no cambia la corrección, solo la conveniencia (mejora futura, no bloqueante).
- Cuenta regresiva que tickea en vivo segundo a segundo — se calcula el tiempo restante en cada
  render + refetch periódico (ver design.md), evitando un timer dedicado para un dato que de todas
  formas el servidor puede invalidar en cualquier momento (expiración por proceso periódico).
- Eventos de dominio (`ReservaDesplazada`, `ReservaCancelada`, `ComprobanteConfirmado`,
  `ComprobanteRechazado`) — el backend los publica "sin listeners aún"; no hay nada que el frontend
  deba reaccionar todavía (llega con `notifications`).

## Capabilities

### New Capabilities
- `bookings`: creación de reserva, pago de reserva Protegida (comprobante + medios de pago de
  cancha), cancelación, historial, y panel de comprobantes del dueño — consumiendo el contrato ya
  sincronizado en el backend para la capability `bookings`.

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-bookings-core`** (archivado 2026-08-13): todo el flujo de reservas, incluidos los medios de
  pago de cancha (`POST`/`DELETE`/`GET /courts/{id}/payment-methods`) — confirmado en su propio
  `design.md`, no en el de `add-courts-core`; es el origen real diferido en el "Fuera de alcance" de
  `add-courts-core`.
- **`extend-players-facade-courts-bookings`** (archivado 2026-08-18): agrega `titularId`,
  `titularNombre`, `titularFotoUrl` a `ReservaResponse`, al panel de comprobantes, y a la variante
  detallada de ocupación que solo ve el dueño (cambio aditivo, verificado en su `design.md`).

Fuente citada: la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\bookings\spec.md`).

**Shape `Reserva`:** `{ id, canchaId, inicio: iso-8601, fin: iso-8601, modalidad: "INFORMAL" |
"PROTEGIDA", estado: string, ventanaPagoHasta: iso-8601 | null, tardia: boolean | null, creadoEn:
iso-8601, titularId: uuid, titularNombre: string | null, titularFotoUrl: string | null }`

### `POST /bookings` — rol jugador (`JUGADOR_BASICO` | `JUGADOR_PREMIUM`)
Headers: `Idempotency-Key: <uuid>` (recomendado, este change lo hace obligatorio del lado cliente).
Request: `{ canchaId, inicio, fin, modalidad }`
Respuesta `201`: `Reserva` (con `ventanaPagoHasta` si `PROTEGIDA`). Repetición con la misma clave →
`201` con la misma reserva.
`400` franja inválida/pasada · `404` cancha inexistente/`INACTIVA` · `409` horario ocupado o
Protegida no desplazable.

### `POST /bookings/{id}/cancel` — titular
Respuesta `200`: `Reserva` con `estado: "CANCELADA_POR_JUGADOR"` y `tardia` calculada.
`403` no es el titular · `404` no existe · `409` ya finalizada/cancelada/expirada.

### `GET /bookings/mine` — jugador autenticado
Query: `cursor` (opaco, opcional) · `limit` (default 20, máx 50).
Respuesta `200`: `{ items: Reserva[], nextCursor: string | null }` — todas sus reservas, cualquier
estado, orden `creadoEn DESC`.

### `GET /bookings/{id}` — titular, dueño de la cancha, o `ADMIN`
Respuesta `200`: `Reserva`. `404` para cualquier otro usuario o si no existe.

### `GET /courts/{id}/bookings` — ocupación de la cancha
Query: `fecha` (obligatoria, `YYYY-MM-DD`).
Respuesta `200`: `{ items: [{ inicio, fin, estado }] }` — solo `ACTIVA`/`CONFIRMADA` de ese día, sin
titular; variante del dueño/`ADMIN` agrega `reservaId`, `modalidad`, `titularId`, `titularNombre`,
`titularFotoUrl`.
`400` falta `fecha` o formato inválido · `404` cancha inexistente/`INACTIVA` para quien no es dueño.

### `POST /bookings/{id}/payment-proof` — titular de una `PROTEGIDA` `ACTIVA`
Request: `{ medioPago: "NEQUI" | "TRANSFERENCIA" | "OTRO", referencia: string(1-120) }`
Respuesta `201`: `{ id, reservaId, medioPago, referencia, estado: "PENDIENTE", creadoEn }`
`400` validación · `403` no es el titular · `404` reserva no existe · `409` reserva no
`ACTIVA`/`PROTEGIDA`, ventana vencida, o ya hay un comprobante `PENDIENTE`.

### `GET /courts/{id}/payment-proofs` — dueño de esa cancha o `ADMIN`
Query: `estado` (opcional: `PENDIENTE` | `CONFIRMADO` | `RECHAZADO`).
Respuesta `200`: `{ items: [Comprobante con reservaId, inicio, fin, titularId, titularNombre,
titularFotoUrl] }`

### `POST /payment-proofs/{id}/confirm` · `POST /payment-proofs/{id}/reject` — dueño de la cancha o `ADMIN`
`confirm 200`: comprobante `CONFIRMADO`, reserva → `CONFIRMADA`.
`reject 200`: comprobante `RECHAZADO`, reserva sigue `ACTIVA`.
`403` no es el dueño · `404` no existe · `409` comprobante no `PENDIENTE`, o reserva ya no `ACTIVA`.

### `POST /courts/{id}/payment-methods` — dueño de esa cancha o `ADMIN`
Request: `{ tipo: "NEQUI" | "CUENTA_BANCARIA" | "OTRO", dato: string(1-120), alias?: string(0-80) }`
Respuesta `201`: medio de pago creado. `400` validación · `403` · `404`.

### `DELETE /courts/{id}/payment-methods/{pmId}` — dueño de esa cancha o `ADMIN`
Respuesta `204`. `403` · `404` (cancha o medio inexistente/de otra cancha).

### `GET /courts/{id}/payment-methods` — cualquier usuario autenticado (cancha visible)
Respuesta `200`: `{ items: MedioPago[] }`. `404` cancha inexistente/inactiva para terceros.

## Impact

- `src/bookings/` (nuevo módulo): pantallas (`BookingCreateScreen`, `BookingDetailScreen`,
  `MyBookingsScreen`, `PaymentProofsScreen` [panel del dueño], `PaymentMethodsScreen` [gestión del
  dueño]), hooks TanStack Query, API client.
- `src/courts/CourtsStack.tsx`: gana rutas nuevas (`BookingCreate`, `BookingDetail`, `MyBookings`,
  `PaymentProofs`, `PaymentMethods`) — el flujo de reserva nace desde `CourtDetailScreen` de
  `courts` ("Reservar"), y la gestión de medios de pago/comprobantes nace desde `MyCourtsScreen`
  (por cancha propia), mismo stack que ya existe, sin tab nueva.
- `src/courts/CourtDetailScreen.tsx`: gana un botón "Reservar" (solo si la cancha está `ACTIVA`) y
  un acceso a "Mis reservas".
- `src/courts/MyCourtsScreen.tsx`: cada cancha propia gana accesos a "Medios de pago" y
  "Comprobantes pendientes".
- `expo-crypto` se agrega como dependencia nueva (`Crypto.randomUUID()` para `Idempotency-Key`).
- Sin cambios en backend.
