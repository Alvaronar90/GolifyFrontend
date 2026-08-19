## Why

El scaffold (`scaffold-frontend-project`) dejó el stack de auth con dos pantallas placeholder
(Login, Registro) y toda la infraestructura de sesión (store de Zustand, cliente HTTP con refresh
automático) ya resuelta, pero sin ningún formulario real ni llamada al backend. Ninguna otra
capability de frontend puede construirse sin esto: cada pantalla futura necesita saber quién es el
usuario autenticado y qué rol tiene, exactamente igual que en backend `identity` fue la primera
capability de negocio por la misma razón.

## What Changes

- **Registro** (`RegistroScreen`): formulario con email, contraseña, fecha de nacimiento (selector
  de fecha nativo) y rol (`JUGADOR_BASICO` | `DUENO_CANCHA` — únicos roles permitidos en el
  registro; `JUGADOR_PREMIUM`/`ADMIN` ni se muestran como opción). Validación de cliente espejo de
  la del backend (email válido, contraseña 8-72 caracteres, fecha de nacimiento pasada) para dar
  feedback inmediato, sin reemplazar la validación del servidor. Éxito → inicia sesión
  automáticamente (login inmediato tras registrar, para no pedir las credenciales dos veces).
- **Login** (`LoginScreen`): formulario con email y contraseña. Éxito → guarda el par de tokens
  (`sessionStore.setSesion`) y navega al shell principal. Error `401` → mensaje genérico único (el
  backend no distingue email inexistente de contraseña incorrecta, la UI tampoco debe hacerlo).
  Error `403` (cuenta `DESACTIVADA`) → mensaje distinto y específico.
- **Hidratación de sesión al abrir la app**: además de leer los tokens de `expo-secure-store` (ya
  resuelto en el scaffold), `RootNavigator` ahora llama a `GET /me` para confirmar que el access
  token sigue siendo válido y obtener `email`/`estado` actualizados — si el `accessToken` ya venció,
  el `401` dispara el flujo de refresh que el cliente HTTP ya tiene; si el refresh también falla, la
  sesión se limpia y la app cae al stack de auth (comportamiento ya cableado en el scaffold, este
  change solo agrega la llamada que lo dispara al abrir la app).
- **Logout**: acción visible en la pantalla de Perfil (todavía placeholder, gana un botón) que llama
  `POST /auth/logout` con el refresh token vigente y limpia la sesión localmente **aunque la llamada
  falle** (mismo criterio que la spec de backend: logout es idempotente del lado servidor, y del
  lado cliente no tiene sentido dejar a alguien "atrapado" en sesión por un error de red).
- Todos los formularios cubren los tres estados que exige `config.yaml` de este repo: carga
  (deshabilitar el botón de submit + indicador), error (mensaje visible, sin perder lo ya tipeado) y
  reintento (el usuario puede reintentar sin recargar la pantalla).

**Fuera de alcance (explícito, ya diferido también en el backend):** recuperación/cambio de
contraseña, verificación de email, login social — no existen en el backend todavía.

## Capabilities

### New Capabilities
- `identity`: pantallas y flujo de registro, login, hidratación de sesión y logout — consumiendo el
  contrato ya archivado en backend para el mismo change-id.

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-id de origen: **`add-identity-auth`** (backend, archivado 2026-08-06 en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-08-06-add-identity-auth`). El `design.md`
original de ese change quedó parcialmente desactualizado por un change posterior
(`add-players-core`, 2026-08-17) que agregó `fechaNacimiento` como campo obligatorio de registro —
el contrato citado abajo es el **actual**, verificado contra el código fuente del backend
(`identity.infrastructure.web.*`) y contra `openspec/specs/identity/spec.md` (la spec principal ya
sincronizada), no contra el `design.md` archivado sin más.

### `POST /auth/register` — público
Request: `{ email: string, password: string (8-72), rol: "JUGADOR_BASICO" | "DUENO_CANCHA", fechaNacimiento: string (fecha ISO, pasada) }`
Respuestas: `201 { id: uuid, email: string, rol: string, estado: "ACTIVA" }` · `400` validación ·
`409` email ya registrado.

### `POST /auth/login` — público
Request: `{ email: string, password: string }`
Respuestas: `200 { accessToken: string, refreshToken: string, expiresInSeconds: number }` ·
`401` credenciales inválidas (mensaje genérico) · `403` cuenta `DESACTIVADA`.

### `POST /auth/refresh` — público
Request: `{ refreshToken: string }` → mismo `200` que login (rotación: el refresh anterior queda
inválido). `401` token inexistente/expirado/revocado/reusado. **Ya implementado en el scaffold**
(`httpClient.ts`), este change no lo toca.

### `POST /auth/logout` — autenticado (Bearer)
Request: `{ refreshToken: string }` → `204` siempre (idempotente).

### `GET /me` — autenticado (Bearer)
Respuestas: `200 { id: uuid, email: string, rol: string, estado: string }` · `401` token
ausente/inválido/expirado.

## Impact

- `src/identity/`: `RegistroScreen.tsx`/`LoginScreen.tsx` dejan de ser placeholders; ganan
  `useMutation` (TanStack Query) contra `httpClient`, formularios controlados, validación de
  cliente.
- `src/shared/session/sessionStore.ts`: gana `email`/`estado` en el objeto `sesion` (hoy solo
  `accessToken/refreshToken/usuarioId/rol`), poblados por la respuesta de `GET /me`.
- `src/shared/navigation/RootNavigator.tsx`: la hidratación pasa de "leer tokens + decodificar JWT"
  a "leer tokens + decodificar JWT + `GET /me`" para confirmar validez y completar el perfil básico.
- Pantalla de Perfil (`MainTabs`, hoy placeholder): gana un botón de logout — mínimo indispensable
  para poder probar el flujo completo, no una pantalla de perfil real (eso es `players`).
- Sin cambios en backend.
