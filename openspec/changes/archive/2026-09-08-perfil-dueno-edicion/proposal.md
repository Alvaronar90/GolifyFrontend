## Why

QA/producto pidió (CU-11 Dueño de cancha de `docs/casosdeuso.md`) que el perfil del dueño de cancha
permita editar sus datos, cambiar contraseña exigiendo la actual, y no muestre las opciones "Mis
invitaciones" ni "Mi plan" (no le aplican a ese rol). El backend ya resolvió los tres puntos con
endpoints genéricos (change hermano `perfil-dueno-edicion`, archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-09-08-perfil-dueno-edicion\`, sin cambios de
contrato) — este change es puramente de navegación/UI en `MyProfileScreen`, la pantalla de perfil
compartida por todos los roles.

## What Changes

- `MyProfileScreen`: el campo `nivelPreferido` (segmented buttons) deja de mostrarse cuando
  `rol === 'DUENO_CANCHA'` — es un dato de jugador sin sentido para ese rol.
- `MyProfileScreen`: los botones "Mis invitaciones" y "Mi plan" dejan de mostrarse cuando
  `rol === 'DUENO_CANCHA'`.
- "Cambiar contraseña" y la subida de foto de perfil ya son genéricos (sin condición de rol) —
  sin cambios ahí, un dueño de cancha ya los tiene disponibles hoy.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `players`: la pantalla "Mi perfil" pasa a variar su contenido según el rol del usuario
  autenticado (antes era idéntica para todos los roles).

## Impact

- **Frontend:** `src/players/MyProfileScreen.tsx` (condicionales por rol), `MyProfileScreen.test.tsx`
  (casos nuevos para `DUENO_CANCHA`).
- **Backend:** ninguno — ver el change hermano ya archivado.

## Contrato de Backend consumido

Ninguno nuevo. Reutiliza `PUT /players/me`, `POST /auth/change-password` (o equivalente),
`GET /invitations`, `GET /subscriptions/me` — los cuatro ya genéricos sin restricción de rol,
confirmado en el change hermano de backend.
