## Why

`add-players-core` cerró la "base social" del frontend (players es dependencia de casi todo lo
demás). `courts` es el siguiente eslabón de la 1ª ola del roadmap (`players` → `courts` →
`bookings` → `matches`): es la entrada al flujo de reserva — sin poder buscar/ver canchas, no hay
nada que reservar. También habilita la primera pantalla real para el rol `DUENO_CANCHA`, que hasta
ahora solo puede loguearse y ver su perfil.

## What Changes

- **Búsqueda de canchas** (jugadores, cualquier rol): pantalla con selector de ciudad estructurado
  (catálogo fijo — hoy solo "Pasto/Nariño", ver Contrato) y lista paginada por cursor de canchas
  `ACTIVA` (`GET /courts?ciudad=...`), con botón "cargar más" en vez de scroll infinito.
- **Detalle de cancha** (jugadores): `GET /courts/{id}` — nombre, descripción, dirección,
  ciudad/departamento, y el dueño (`duenoNombre`/`duenoFotoUrl`, enlazando a
  `PlayerProfileScreen` de `players` vía `duenoUsuarioId`, con estado por defecto si el dueño no
  completó su perfil). Una cancha inexistente o `INACTIVA` (`404`) se muestra como "cancha no
  disponible".
- **Panel del dueño** (solo rol `DUENO_CANCHA`): la tab "Canchas" se bifurca por rol — un dueño ve
  su panel (`GET /courts/mine`, incluye `INACTIVA`) en vez de la búsqueda de jugador.
- **Registrar cancha** (dueño): formulario (`POST /courts`) con nombre, descripción, dirección, y el
  mismo selector de ciudad/departamento estructurado que la búsqueda (no texto libre). Un `403` (rol
  incorrecto) no debería ocurrir desde la UI (el panel ya está gateado por rol), pero se maneja como
  red de seguridad con un mensaje genérico.
- **Editar cancha** (dueño): mismo formulario que registrar, precargado, contra `PUT /courts/{id}`.
  `403` (cancha ajena) y `404` (no existe) se muestran como estados distintos.
- **Activar/desactivar cancha** (dueño): acción en el panel (`PATCH /courts/{id}/estado`),
  idempotente, sin confirmación adicional (la operación es reversible con la misma acción).
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`).

**Fuera de alcance (explícito):**
- **Medios de pago de cancha** (`POST/DELETE/GET /courts/{id}/payment-methods`) — aunque el spec
  principal de backend los incluye bajo la capability `courts`, su origen real es el change de
  backend `add-bookings-core` (verificado en el `design.md` de ese change, no en el de
  `add-courts-core`; ver "Contrato de Backend consumido"): solo tienen sentido en el contexto del
  pago de una reserva Protegida. Se implementan junto con la capability `bookings` del frontend, no
  acá — evita construir gestión de medios de pago antes de que exista ningún flujo que los consuma.
- Fotos de cancha, mapa/geolocalización, filtros más allá de ciudad (nivel de cancha, precio — no
  existen en el backend todavía).

## Capabilities

### New Capabilities
- `courts`: pantallas de búsqueda/detalle (jugador) y panel de gestión (dueño) — consumiendo el
  contrato ya sincronizado en el backend para la capability `courts`, con la excepción explícita de
  medios de pago (diferido a `bookings`).

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-ids de origen en backend:
- **`add-courts-core`** (archivado 2026-08-13): registro, edición, activar/desactivar, listado
  propio, búsqueda y detalle.
- **`extend-players-facade-courts-bookings`** (archivado 2026-08-18): agrega `duenoUsuarioId`,
  `duenoNombre`, `duenoFotoUrl` a `CanchaResponse` en las seis operaciones anteriores (cambio
  aditivo, verificado en su `design.md` — no en el de `add-courts-core`, mismo patrón de deriva ya
  visto en `add-players-core`).

Fuente citada: la spec principal sincronizada (`F:\Golify\BackendGolify\openspec\specs\courts\spec.md`),
no los `design.md` archivados por separado. Esa spec principal también documenta medios de pago de
cancha, pero verificado contra el `design.md` real de cada change archivado, ese requirement
proviene de `add-bookings-core` (no de ningún change de `courts`) — motivo del "Fuera de alcance"
de arriba.

### `POST /courts` — rol `DUENO_CANCHA`
Request: `{ nombre: string(1-120), descripcion?: string(0-1000), direccion: string(1-255), ciudad: string, departamento: string }`
Respuesta `201`: `{ id, nombre, descripcion, direccion, ciudad, departamento, estado: "ACTIVA", creadoEn, duenoUsuarioId, duenoNombre: string|null, duenoFotoUrl: string|null }`
`400` validación (incluye ciudad/departamento fuera de catálogo) · `403` rol distinto de `DUENO_CANCHA`.

### `PUT /courts/{id}` — dueño de esa cancha o `ADMIN`
Request: mismo cuerpo que `POST /courts`.
Respuesta `200`: mismo shape que `201` de `POST`, con `actualizadoEn`.
`400` validación · `403` no es el dueño · `404` no existe.

### `PATCH /courts/{id}/estado` — dueño de esa cancha o `ADMIN`
Request: `{ estado: "ACTIVA" | "INACTIVA" }`
Respuesta `200`: cancha con el estado resultante (idempotente).
`400` estado inválido · `403` no es el dueño · `404` no existe.

### `GET /courts/mine` — rol `DUENO_CANCHA`
Respuesta `200`: `{ items: Cancha[] }` — todas sus canchas, cualquier estado; lista vacía si no tiene.

### `GET /courts/{id}` — cualquier usuario autenticado
Respuesta `200`: cancha (si `INACTIVA`, solo visible para su dueño o `ADMIN`).
`404`: no existe, o está `INACTIVA` y el solicitante no es dueño/`ADMIN`.

### `GET /courts` — búsqueda pública (cualquier usuario autenticado)
Query: `ciudad` (obligatorio) · `cursor` (opaco, opcional) · `limit` (opcional, default 20, máx 50).
Respuesta `200`: `{ items: Cancha[], nextCursor: string | null }` — solo `ACTIVA` de esa ciudad,
orden `creadoEn DESC`.
`400`: falta `ciudad`, o `cursor`/`limit` inválidos.

**Catálogo de ciudad/departamento (hoy):** único valor válido `ciudad: "Pasto"`,
`departamento: "Nariño"` — catálogo fijo en código del lado backend (normaliza mayúsculas/tildes),
ampliable en el futuro sin cambio de contrato. La UI lo trata como un selector, no texto libre, con
esa única opción hoy.

## Impact

- `src/courts/`: pantallas nuevas (`CourtsHomeScreen` — bifurca por rol, `CourtsSearchScreen`,
  `CourtDetailScreen`, `MyCourtsScreen`, `CourtFormScreen`), hooks TanStack Query, API client, un
  `CourtsStack` (native stack) anidado bajo la tab "Canchas" (mismo patrón que `ProfileStack` de
  `players`).
- `MainTabs.tsx`: la tab "Canchas" pasa de `PlaceholderScreen` a `CourtsStack`.
- `src/players/`: sin cambios de código, pero `CourtDetailScreen` navega a su `PlayerProfileScreen`
  (`usuarioId` = `duenoUsuarioId`) — dependencia de navegación, no de datos.
- Sin cambios en backend.
