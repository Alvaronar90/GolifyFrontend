## Context

`src/identity/` ya tiene el patrón completo a replicar: `api/authApi.ts` (funciones planas que llaman `apiFetch`), `api/types.ts` (DTOs), `hooks/useLogin.ts`/`useRegistro.ts`/`useLogout.ts` (un `useMutation` de TanStack Query por operación), `LoginScreen.tsx`/`RegistroScreen.tsx` (react-hook-form + `AppTextField`/`AppButton` de `src/shared/components/`), y `AuthStack.tsx` (stack sin sesión). `apiFetch` (`src/shared/api/httpClient.ts`) ya agrega `Authorization: Bearer` automáticamente cuando hay sesión y maneja refresh-on-401 — no necesita ningún cambio para este change (`forgot-password`/`reset-password` son públicos y no requieren token; `change-password` sí lo requiere y ya lo obtiene solo).

`RootNavigator.tsx` monta hoy un `<NavigationContainer>` sin prop `linking` — este change es el primero que necesita deep linking real en la app.

Ver proposal.md — Why para la motivación de negocio y el contrato exacto de los tres endpoints nuevos.

## Goals / Non-Goals

**Goals:**
- Reusar exactamente el mismo patrón arquitectónico ya establecido (api plana + hook de mutación + pantalla con react-hook-form) para las tres pantallas nuevas — cero librerías nuevas.
- Deep linking funcional en Expo Go y en un build standalone vía custom scheme (`golify://`), sin requerir universal links.

**Non-Goals:**
- Universal links / App Links reales (verificación de dominio, Apple App Site Association) — fuera de alcance, ya declarado Non-Goal en el backend.
- Cualquier cambio a los flujos ya implementados de login/registro que ya cumplen la historia de QA (redirección a Canchas/Perfil).
- Notificación push ni entrada en el inbox de `notifications` por estos eventos — son flujos de pantalla + email, no pasan por ese módulo.

## Decisions

### D1 — Manejo de estado: TanStack Query (mutations) + react-hook-form (formularios), sin estado nuevo en `sessionStore`
Mismo patrón que `useLogin`/`useRegistro`/`useLogout`: un hook por operación (`useForgotPassword`, `useResetPassword`, `useChangePassword`), cada uno un `useMutation` fino sobre una función de `api/authApi.ts`. El punto de integración con el backend es siempre `apiFetch` — ninguna pantalla llama a `fetch` directo (regla ya establecida en `httpClient.ts`). Nuevos tipos en `identity/api/types.ts`: `ForgotPasswordRequest{email}`, `ResetPasswordRequest{token,newPassword}`, `ChangePasswordRequest{currentPassword,newPassword}` — sin tipo de response explícito porque los tres endpoints devuelven `204` sin cuerpo (`apiFetch` ya maneja `204` devolviendo `undefined`, ver `httpClient.ts`).

`useChangePassword.onSuccess` llama directo a `useSessionStore.getState().limpiarSesion()` — no a `logout()` de `authApi.ts` (ese hace `POST /auth/logout` con el refresh token viejo, que el backend YA revocó como efecto del cambio de contraseña; llamarlo sería una request redundante que además fallaría con 204 igual de todas formas porque logout es idempotente, pero es ruido innecesario). `RootNavigator` ya reacciona a `sesion` pasando a `null` y muestra `AuthStack` automáticamente — no hace falta navegación manual a Login, solo limpiar el estado.

### D2 — Deep linking: `expo-linking` + prop `linking` de React Navigation, scheme `golify`
`app.json` gana `"scheme": "golify"` bajo la clave `expo` (hoy no tiene ninguno). `RootNavigator.tsx` pasa una prop `linking` a `NavigationContainer`:
```ts
const linking = {
  prefixes: [Linking.createURL('/')],
  config: {
    screens: {
      // AuthStack solo existe cuando sesion es null — el deep link solo tiene sentido sin sesión
      Login: 'login',
      Registro: 'registro',
      ForgotPassword: 'forgot-password',
      ResetPassword: 'reset-password',
    },
  },
};
```
`Linking.createURL('/')` (de `expo-linking`, ya incluido por el paquete `expo` sin instalación adicional) resuelve al scheme correcto tanto en Expo Go (`exp://...`) como en un build standalone (`golify://...`) — no hace falta lógica condicional por entorno. `ResetPasswordScreen` lee el parámetro `token` de la ruta (`route.params?.token`) para prellenar el campo; si se navega normalmente (ej. desde un botón "ya tengo un código"), `token` es `undefined` y el campo queda vacío para pegado manual.

**Alternativa considerada:** un componente de captura de deep link centralizado fuera de React Navigation (`Linking.addEventListener`) — descartada porque React Navigation ya resuelve esto de forma declarativa con la prop `linking`, sin necesitar un listener manual ni lógica de navegación imperativa.

### D3 — Confirmación de contraseña: validación 100% cliente, sin tocar `RegistroRequest`
El segundo campo de `RegistroScreen` (y los de `ResetPasswordScreen`/`ChangePasswordScreen`) usa la regla de `react-hook-form` `validate: (valor, valores) => valor === valores.password` (o el nombre de campo equivalente) — mismo mecanismo ya usado para otras validaciones cruzadas en el repo (ver `fechaNacimiento` en `RegistroScreen`). Nunca se envía el campo de confirmación al backend.

### D4 — Botón "Cambiar contraseña" en `MyProfileScreen`, nueva pantalla en `ProfileStack`
Mismo patrón que "Mi plan"/"Mis invitaciones": un `AppButton variant="outline"` con `onPress={() => navigation.navigate('ChangePassword')}`. `ChangePasswordScreen` se agrega a `ProfileStackParamList`/`ProfileStack.tsx` (con sesión) — a diferencia de `ForgotPassword`/`ResetPassword`, que van en `AuthStackParamList`/`AuthStack.tsx` (sin sesión), porque cambiar contraseña requiere estar autenticado.

## Risks / Trade-offs

- **[Riesgo] El deep link `golify://reset-password?token=...` no abre la app automáticamente desde todos los clientes de email** (algunos bloquean esquemas no-http en el link renderizado). → Mitigación ya prevista en el backend: el email también incluye el token como texto plano copiable; `ResetPasswordScreen` acepta pegado manual como camino igualmente válido (Scenario "Pegado manual del token").
- **[Riesgo] Probar el deep link en desarrollo requiere Expo Go o un build de desarrollo — no funciona simplemente abriendo la URL en un navegador de escritorio.** → Aceptado; se prueba con `npx uri-scheme open golify://reset-password?token=test --ios|--android` o pegando la URL en el propio dispositivo/emulador durante desarrollo.
- **[Trade-off] `ChangePasswordScreen` no reintenta ni ofrece "deshacer" tras el cambio exitoso** — coherente con que el backend ya revocó todo del lado servidor; no hay nada que deshacer sin otro cambio de contraseña.
