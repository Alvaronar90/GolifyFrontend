## 1. MyProfileScreen

- [x] 1.1 Ocultar el campo `nivelPreferido` (segmented buttons) cuando `rol === 'DUENO_CANCHA'`.
- [x] 1.2 Ocultar los botones "Mis invitaciones" y "Mi plan" cuando `rol === 'DUENO_CANCHA'`.
- [x] 1.3 Confirmar que "Cambiar contraseña" y la subida de foto de perfil siguen visibles para todos los roles (sin cambios de código, solo verificación).

## 2. Tests

- [x] 2.1 `MyProfileScreen.test.tsx`: nuevo caso para `rol === 'DUENO_CANCHA'` — no ve nivel preferido ni "Mis invitaciones"/"Mi plan", sí ve "Cambiar contraseña".

## 3. Verificación y housekeeping

- [x] 3.1 Correr `npx tsc --noEmit`, `npm run lint`, `npm test` — todos verdes.
- [ ] 3.2 Registrar en la memoria del proyecto el resumen de este change una vez implementado.
