## Why

Detectado al proponer `invitations`: `teams` va a gatear "crear equipo" a jugadores Premium
(`GET /subscriptions/me`), así que `subscriptions` tiene que existir antes que `teams`, no después
como decía el roadmap original. Es también la capability más liviana disponible — sin autoservicio,
solo un panel de administración manual — por lo que conviene resolverla ahora y no bloquear `teams`
después.

## What Changes

- **Mi plan** (cualquier jugador autenticado): pantalla de solo lectura sobre `GET
  /subscriptions/me` mostrando si tiene Premium y, si lo tiene, desde cuándo. Sin autoservicio de
  activación (el backend no lo ofrece en esta fase — activación manual por `ADMIN` únicamente); el
  texto explica eso en vez de mostrar un botón que no puede hacer nada.
- **Panel de administración** (solo rol `ADMIN`, entrada condicional en `MyProfileScreen` de
  `players`, igual que el panel del dueño de cancha ya se bifurca por rol en `courts`): buscar el
  estado de un usuario por su `usuarioId` (`GET /subscriptions/{usuarioId}`, también accesible al
  propio usuario pero este panel es exclusivamente para consultar terceros) y
  activar/revocar (`POST`/`DELETE /subscriptions/{usuarioId}/premium`).
- Todos los flujos de red cubren carga, error y reintento (regla de `config.yaml`); `409` con causa
  específica (`ROL_NO_ELEGIBLE`, `USUARIO_INACTIVO`, `SIN_SUSCRIPCION_ACTIVA`) se muestra como
  mensaje distinto del error de red, reutilizando el campo `codigo` que `ApiError` ya expone desde
  `add-invitations-core` (aunque `subscriptions` usa el shape `{error}` estándar, no `{codigo,
  mensaje}` — verificado en su `design.md` — así que acá se distingue por el texto de `error`, no
  por `codigo`).

**Fuera de alcance (explícito):**
- **Autoservicio de activación** (comprobante de pago del propio jugador) — el backend lo modela
  explícitamente como mejora futura reutilizando el patrón `ComprobantePago` ya construido en
  `bookings`; no existe endpoint para eso hoy.
- **Búsqueda de usuarios por nombre en el panel admin** — mismo motivo que en `invitations`: no
  existe ningún endpoint de búsqueda de jugadores por nombre. El panel admin pide el `usuarioId`
  directamente, igual que el formulario de convocatoria de `invitations`.
- **Refrescar la sesión automáticamente tras un cambio de rol propio** — el backend documenta
  explícitamente que el rol viaja en el JWT y no se relee hasta el próximo refresh (TTL 15 min); no
  hay nada que el frontend deba hacer distinto (el ciclo de refresh ya existente lo resuelve solo).

## Capabilities

### New Capabilities
- `subscriptions`: consulta del propio estado de Premium, y panel de administración para
  activar/revocar el Premium de otro usuario — consumiendo el contrato ya sincronizado en el
  backend para la capability `subscriptions`.

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-id de origen en backend: **`add-subscriptions-core`** (archivado 2026-08-16) — capability
autocontenida, sin extensiones posteriores (verificado: ningún otro change de backend agrega una
delta spec a `subscriptions`).

**Shape `SubscriptionResponse`:** `{ usuarioId: uuid, tienePremium: boolean, activadaEn: iso-8601 |
null }` — `activadaEn` es `null` cuando `tienePremium` es `false`.

### `GET /subscriptions/me` — cualquier usuario autenticado
Respuesta `200`: `SubscriptionResponse` del usuario autenticado.

### `GET /subscriptions/{usuarioId}` — el propio usuario o `ADMIN`
Respuesta `200`: `SubscriptionResponse`. `403` no es el propio usuario ni `ADMIN` · `404
USUARIO_NO_ENCONTRADO`.

### `POST /subscriptions/{usuarioId}/premium` — solo `ADMIN`
Respuesta `200`: `SubscriptionResponse`. `403` no es `ADMIN` · `404 USUARIO_NO_ENCONTRADO` · `409
ROL_NO_ELEGIBLE` (usuario `DUENO_CANCHA`/`ADMIN`) · `409 USUARIO_INACTIVO`.

### `DELETE /subscriptions/{usuarioId}/premium` — solo `ADMIN`
Respuesta `200`: `SubscriptionResponse`. `403` no es `ADMIN` · `404 USUARIO_NO_ENCONTRADO` · `409
SIN_SUSCRIPCION_ACTIVA`.

## Impact

- `src/subscriptions/` (nuevo módulo): `MySubscriptionScreen`, `SubscriptionsAdminScreen`, hooks
  TanStack Query, API client.
- `src/players/ProfileStack.tsx`: gana las rutas `MySubscription` y `SubscriptionsAdmin`;
  `MyProfileScreen` gana un botón "Mi plan" (cualquier usuario) y, solo si `rol === 'ADMIN'`, un
  botón "Administrar suscripciones" — mismo criterio de bifurcación por rol ya usado en
  `CourtsHomeScreen` de `courts`.
- Sin cambios en backend.
