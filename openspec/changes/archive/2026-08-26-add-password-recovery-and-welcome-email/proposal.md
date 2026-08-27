## Why

El backend ya implementó y archivó `add-password-recovery-and-welcome-email` (2026-08-26): tres endpoints nuevos en `identity` para recuperación y cambio de contraseña, más un email de bienvenida automático en el registro (sin cambio de contrato). El frontend aún no consume ninguno de los tres — no hay pantalla de "olvidé mi contraseña", no hay confirmación de contraseña por duplicado en el registro, y no hay forma de cambiar la contraseña desde el perfil. Esto cierra el resto de la historia de usuario de QA sobre registro/login/perfil (el resto — login exitoso → tab Canchas, registro → tab Perfil con bienvenida — ya estaba implementado en un change anterior).

## What Changes

- `RegistroScreen` gana un segundo campo "confirmar contraseña" (validación local, sin cambio al DTO que ya envía `POST /auth/register`).
- Nueva pantalla `ForgotPasswordScreen` (solo email) que consume `POST /auth/forgot-password`, con link de acceso nuevo "¿Olvidaste tu contraseña?" en `LoginScreen`.
- Nueva pantalla `ResetPasswordScreen` (token + nueva contraseña + confirmación) que consume `POST /auth/reset-password`.
- **Deep linking nuevo en la app**: `app.json` gana `"scheme": "golify"` (hoy no tiene ninguno) y `RootNavigator` gana la prop `linking` de React Navigation, mapeando `golify://reset-password?token=...` a `ResetPasswordScreen` con el token prellenado.
- Nueva pantalla `ChangePasswordScreen` (contraseña actual + nueva + confirmación) que consume `POST /auth/change-password`, accesible desde un botón nuevo en `MyProfileScreen`. Al tener éxito, limpia la sesión local (el backend ya revocó todas las sesiones del lado servidor) y deja que `RootNavigator` vuelva a `AuthStack > Login`.

## Capabilities

### New Capabilities
(ninguna — extiende la capability `identity` ya existente)

### Modified Capabilities
- `identity`: nuevos requirements de frontend — confirmación de contraseña en el registro, solicitud y confirmación de recuperación de contraseña (incluido el deep link), y cambio de contraseña autenticado.

## Impact

- **Frontend:** `src/identity/` (`RegistroScreen.tsx`, `LoginScreen.tsx`, `AuthStack.tsx`, nuevas `ForgotPasswordScreen.tsx`/`ResetPasswordScreen.tsx`/`ChangePasswordScreen.tsx`, `api/authApi.ts`, nuevos hooks en `hooks/`), `src/players/MyProfileScreen.tsx` (botón nuevo + navegación), `src/shared/navigation/RootNavigator.tsx` (prop `linking`), `app.json` (`scheme`).
- **Sin cambios en `sessionStore`** — ya expone `limpiarSesion()`, suficiente para el flujo de cambio de contraseña.

## Contrato de Backend consumido

Change-id del backend: `add-password-recovery-and-welcome-email` (archivado 2026-08-26, `F:\Golify\BackendGolify\openspec\changes\archive\2026-08-26-add-password-recovery-and-welcome-email\design.md`, sección `## Contrato de API`).

### `POST /auth/forgot-password` — público
Request: `{ "email": string }`. Response `200`/`204`, idéntica exista o no el email — nunca revela existencia.

### `POST /auth/reset-password` — público
Request: `{ "token": string, "newPassword": string }`.
- `200`/`204` en éxito.
- `401` — token expirado, ya usado, o inexistente (mensaje genérico).
- `400` — `newPassword` no cumple longitud 8-72.

### `POST /auth/change-password` — requiere `Authorization: Bearer <accessToken>`
Request: `{ "currentPassword": string, "newPassword": string }`.
- `200`/`204` en éxito — **todas** las sesiones del usuario quedan revocadas del lado servidor, incluida la que hizo esta request.
- `401` — `currentPassword` no coincide, o sin token de acceso válido.
- `400` — `newPassword` no cumple longitud 8-72.

### `POST /auth/register` — sin cambio de contrato
Sigue devolviendo `201` con `UsuarioResponse` igual que hoy; el email de bienvenida es un efecto secundario del backend, invisible para el frontend.
