## 1. Dependencias nuevas

- [x] 1.1 Instalar `react-hook-form` (D1 de design.md).
- [x] 1.2 Instalar `@react-native-community/datetimepicker` vía `expo install` (D6 de design.md).

## 2. `sessionStore` y tipos de API

- [x] 2.1 `src/identity/api/types.ts`: tipos TypeScript de los DTOs del contrato (`RegistroRequest`, `LoginRequest`, `TokensResponse`, `UsuarioResponse`), con los mismos nombres de campo que el backend.
- [x] 2.2 `src/shared/session/sessionStore.ts`: extender `Sesion` con `email: string | null` y `estado: string | null` (D2 de design.md: `null` hasta que `GET /me` resuelve). `setSesion` cambió de firma — ahora solo recibe `{accessToken, refreshToken}` y decodifica `usuarioId`/`rol` del propio JWT internamente (antes el llamador decodificaba y pasaba los cuatro campos); preserva `email`/`estado` previos si el refresh es del mismo `usuarioId`, para que un refresh mid-sesión no borre el perfil ya cargado. `httpClient.ts` se ajustó al nuevo `setSesion(tokens)`.

## 3. Cliente de API de `identity`

- [x] 3.1 `src/identity/api/authApi.ts`: `registrar`, `login`, `logout` (no-op si no hay sesión), `obtenerMe`.
- [x] 3.2 `src/identity/hooks/useRegistro.ts` / `useLogin.ts` (puebla `sessionStore` en `onSuccess`) / `useLogout.ts` (limpia la sesión en `onSettled`, no `onSuccess` — D5 de design.md).
- [x] 3.3 `src/identity/hooks/useMe.ts`: `enabled: !!sesion`.

## 4. Pantallas

- [x] 4.1 `RegistroScreen.tsx`: formulario (`react-hook-form`) con email, contraseña, fecha de nacimiento (`DateTimePicker` detrás de un botón), `SegmentedButtons` para el rol. Al enviar: `registro.mutateAsync` → `login.mutateAsync` con las mismas credenciales, envueltos en `try/catch` (ver hallazgo abajo). Mensaje de error mapeado por código HTTP (`mensajeDeError`).
- [x] 4.2 `LoginScreen.tsx`: formulario con email/contraseña; `useLogin` puebla `sessionStore` automáticamente vía su `onSuccess`; mensajes diferenciados 401/403/red.
- [x] 4.3 `RootNavigator.tsx`: `useMe()` se dispara cuando hay `sesion`; mientras carga muestra un `ActivityIndicator`; si `meQuery.isError` con `sesion` todavía presente (error de red, no 401 — un 401 con refresh fallido ya limpió `sesion` dentro de `httpClient` antes de llegar acá) muestra mensaje + botón "Reintentar"; en éxito, `actualizarPerfil` completa `email`/`estado`.
- [x] 4.4 `ProfileScreen.tsx` (nuevo, reemplaza el placeholder de "Perfil" en `MainTabs`): muestra el email de sesión y un botón "Cerrar sesión" (`useLogout().mutate()`, fire-and-forget).

**Hallazgo real durante la implementación (no solo de test):** el `onSubmit` original de `RegistroScreen` no capturaba el rechazo de `registro.mutateAsync`/`login.mutateAsync` — como ese `onSubmit` se pasa directo a `onPress` de un botón (nadie más lo `await`ea), un registro fallido (p. ej. 409) quedaba como una **promesa no manejada** real en la app, no solo un artefacto de test. Se corrigió envolviendo ambos `mutateAsync` en `try/catch` (el estado de error ya lo reflejan `registro.error`/`login.error` vía React Query, mostrado en pantalla igual). Se encontró exactamente por el test 5.1 de email duplicado, que fallaba con un "unhandled rejection" apuntando a la línea donde se construía el `ApiError` mockeado.

## 5. Tests

- [x] 5.1 `RegistroScreen.test.tsx` (3 tests): registro exitoso dispara login automático; validación de cliente bloquea el envío sin llamar a la API; email duplicado (409) muestra el mensaje específico sin perder los datos escritos.
- [x] 5.2 `LoginScreen.test.tsx` (4 tests): éxito puebla la sesión; 401 mensaje genérico; 403 mensaje de cuenta desactivada; error de red con datos preservados.
- [x] 5.3 `RootNavigator.test.tsx` (4 tests, reescrito desde el smoke test del scaffold): sin sesión no llama a `/me`; con sesión y `/me` 200 muestra el shell; con sesión y error de red en `/me` muestra error+reintento sin limpiar sesión; con sesión y `/me` 401 + refresh 401 cae al stack de auth (verificado con `SecureStore.deleteItemAsync` llamado).
- [x] 5.4 `ProfileScreen.test.tsx` (2 tests): logout exitoso limpia la sesión; logout con error de red también limpia la sesión (D5).
- [x] 5.5 `npx tsc --noEmit`, `npm run lint`, `npm test` (13/13) todos en verde.

**Tres gotchas de testing encontrados y corregidos (dejar registrados para futuros tests de este repo):**
1. `render()` y `fireEvent.*` de `@testing-library/react-native` en esta versión (v14) son **asíncronos** (devuelven `Promise`) — hay que `await` cada uno. Sin el `await`, `render()` no falla pero deja el árbol a medio montar (síntomas: "render function has not been called", o queries que no encuentran nada en un componente que sí se está renderizando); sin `await` en `fireEvent`, aparece "You seem to have overlapping act() calls".
2. `@expo/vector-icons` intenta resolver el registro de assets de Metro (ids numéricos) en el entorno de Jest, que no existe ahí — cualquier pantalla que toque `MainTabs` (íconos de tabs) crashea con `Module '1' is missing from the asset registry`. Se mockeó globalmente en `jest.setup.js` (`setupFilesAfterEnv`, no `setupFiles`).
3. Cuando un texto aparece dos veces en pantalla a la vez (p. ej. el título "Iniciar sesión" y el botón con el mismo texto), `getByText` falla con "Found multiple elements" — se resolvió agregando `testID` explícitos a los inputs/botones en vez de depender de queries por texto para las interacciones, y usando `getAllByText(...).length > 0` solo para las aserciones que sí necesitan verificar contenido visible.

## 6. Documentación

- [x] 6.1 Este mismo registro — memoria de progreso actualizada al archivar el change.
