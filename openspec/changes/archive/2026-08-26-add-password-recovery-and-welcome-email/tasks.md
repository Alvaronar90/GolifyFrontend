## 1. Tipos y API

- [x] 1.1 Agregar `ForgotPasswordRequest{email}`, `ResetPasswordRequest{token,newPassword}`, `ChangePasswordRequest{currentPassword,newPassword}` a `src/identity/api/types.ts`.
- [x] 1.2 Agregar `forgotPassword`, `resetPassword`, `changePassword` a `src/identity/api/authApi.ts` (mismo patrón plano que `registrar`/`login`, `apiFetch<void>` con `method: 'POST'`).

## 2. Hooks

- [x] 2.1 `src/identity/hooks/useForgotPassword.ts` — `useMutation` fino sobre `forgotPassword`.
- [x] 2.2 `src/identity/hooks/useResetPassword.ts` — `useMutation` fino sobre `resetPassword`.
- [x] 2.3 `src/identity/hooks/useChangePassword.ts` — `useMutation` sobre `changePassword`, `onSuccess` llama `useSessionStore.getState().limpiarSesion()` (D1 de design.md, no `logout()`).

## 3. Registro: confirmación de contraseña

- [x] 3.1 Agregar campo `passwordConfirmacion` a `RegistroScreen.tsx` con validación `=== password` (react-hook-form `validate`), sin tocar el payload enviado a `useRegistro`.

## 4. Deep linking

- [x] 4.1 Agregar `"scheme": "golify"` a `app.json` (clave `expo`).
- [x] 4.2 Agregar prop `linking` a `NavigationContainer` en `RootNavigator.tsx` (D2 de design.md: `Linking.createURL('/')` de `expo-linking` + mapeo de rutas `AuthStack`).

## 5. Pantallas nuevas (sin sesión)

- [x] 5.1 `src/identity/ForgotPasswordScreen.tsx` — campo email, botón enviar, mensaje genérico de éxito tras `200`/`204`, manejo de error de red con reintento.
- [x] 5.2 `src/identity/ResetPasswordScreen.tsx` — campo token (prellenado desde `route.params?.token` si viene del deep link, editable igual), nueva contraseña + confirmación, manejo de `401` (token inválido/expirado) y `400` (contraseña débil).
- [x] 5.3 Agregar `ForgotPassword`/`ResetPassword` a `AuthStackParamList`/`AuthStack.tsx`.
- [x] 5.4 Link "¿Olvidaste tu contraseña?" en `LoginScreen.tsx` que navega a `ForgotPassword`.

## 6. Pantalla nueva (con sesión)

- [x] 6.1 `src/identity/ChangePasswordScreen.tsx` — contraseña actual, nueva + confirmación, manejo de `401` (contraseña actual incorrecta) y `400` (contraseña débil); en éxito, mensaje "Contraseña actualizada, iniciá sesión de nuevo" (la limpieza de sesión ya la hace el hook, `RootNavigator` reacciona solo).
- [x] 6.2 Agregar `ChangePassword` a `ProfileStackParamList`/`ProfileStack.tsx`.
- [x] 6.3 Botón "Cambiar contraseña" en `MyProfileScreen.tsx` (mismo patrón que "Mi plan"), navega a `ChangePassword`.

## 7. Tests

- [x] 7.1 `RegistroScreen.test.tsx`: agregar caso de confirmación no coincidente bloqueando el envío (extender el archivo existente).
- [x] 7.2 `ForgotPasswordScreen.test.tsx`: envío exitoso muestra mensaje genérico; error de red muestra estado de reintento.
- [x] 7.3 `ResetPasswordScreen.test.tsx`: token prellenado desde params; confirmación exitosa navega a login; 401 muestra error; 400 muestra error de validación.
- [x] 7.4 `ChangePasswordScreen.test.tsx`: éxito limpia la sesión (mock de `useSessionStore`); 401 no limpia sesión; 400 no limpia sesión.
- [x] 7.5 `LoginScreen.test.tsx`: agregar caso del link "¿Olvidaste tu contraseña?" navegando a `ForgotPassword` (extender el archivo existente).

## 8. Verificación y housekeeping

- [x] 8.1 Correr `npx tsc --noEmit`, `npm run lint`, `npm test` — todos verdes. (Descubierto en el camino: `expo-linking.createURL()` necesita el manifest de `expo-constants`, inexistente bajo Jest — `RootNavigator.tsx` lo llama a nivel de módulo y explotaba al importarse en cualquier test que tocara `RootNavigator`. Mockeado en `jest.setup.js`, mismo patrón que los mocks de íconos ya existentes.) 297/297 tests, `tsc`/`lint` limpios.
- [ ] 8.2 Registrar en la memoria del proyecto (`frontend_progress.md`, vive en el store de memoria del repo backend) el resumen de este change una vez implementado — mismo patrón que `add-identity-auth`.
