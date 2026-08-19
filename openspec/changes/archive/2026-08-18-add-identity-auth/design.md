## Context

El scaffold ya deja resuelto: `sessionStore` (Zustand, tokens en `expo-secure-store`,
`usuarioId`/`rol` decodificados del JWT), `httpClient.apiFetch` (agrega `Authorization`, refresh
compartido en `401`), `queryClient` (TanStack Query) y `RootNavigator` (decide `AuthStack`/`MainTabs`
según `sessionStore.sesion`, con hidratación async al montar). `AuthStack`/`LoginScreen`/
`RegistroScreen` son placeholders sin formulario. Ver `proposal.md` para el contrato de backend
citado (verificado contra el código fuente actual, no solo el `design.md` archivado).

## Goals / Non-Goals

**Goals:**
- Formularios de registro/login con validación de cliente que espeja las constraints del backend
  (no las reemplaza), y los tres estados que exige `config.yaml`: carga, error de red, reintento.
- `sessionStore` pasa a tener `email`/`estado`, poblados por `GET /me`, no solo lo derivable del JWT.
- Reutilizar el mecanismo de refresh que el scaffold ya construyó — este change no lo toca.

**Non-Goals:**
- Recuperación/cambio de contraseña, verificación de email, login social (no existen en backend).
- Pantalla de perfil real — el botón de logout en `Perfil` es el mínimo para poder probar el flujo
  completo, no una implementación de la capability `players`.
- Persistir `email`/`estado` en `expo-secure-store` — son datos no sensibles derivables de una
  llamada a `GET /me`, se mantienen solo en memoria (Zustand) y se re-consultan al abrir la app; no
  hace falta persistirlos (ver D2).

## Decisions

### D1 — React Hook Form para los dos formularios
Se agrega `react-hook-form` (nueva dependencia) en vez de `useState` por campo: dos formularios con
5 campos entre ambos, validación por campo, y estados de error/carga — `react-hook-form` evita
re-renders por tecla, centraliza la validación (con reglas que espejan las constraints del backend:
email regex simple, `password` longitud 8-72, `fechaNacimiento` pasada) y es el estándar de facto en
React Native para esto. Alternativa considerada: Formik — más pesado, sin ventaja real aquí.

### D2 — `sessionStore.sesion` gana `email`/`estado`, sin persistirlos aparte
`email`/`estado` no vienen del JWT (que solo lleva `sub`/`rol`) — se completan con `GET /me` después
de hidratar los tokens. No se guardan en `expo-secure-store`: no son secretos, y persistirlos
correría el riesgo de quedar desactualizados (p. ej. una cuenta desactivada por un admin) frente a
simplemente volver a pedirlos cada vez que la app hidrata. `RootNavigator` pasa de "hidratar tokens
→ listo" a "hidratar tokens → si hay tokens, `GET /me` → completar `sesion` con email/estado (o
limpiar sesión si falla incluso tras el refresh automático)".

### D3 — Registro exitoso inicia sesión automáticamente, sin una segunda pantalla
`POST /auth/register` no devuelve tokens (solo los datos públicos del usuario creado, ver contrato).
Tras un 201 exitoso, la pantalla de registro dispara internamente el mismo flujo de login con las
credenciales recién usadas (siguen en el formulario) — evita pedirle al usuario que las vuelva a
escribir. Esto es una decisión de UX de este repo, no algo que el backend exija ni prohíba.

### D4 — Errores mapeados por código HTTP, no por texto del backend
`ApiError.status` (ya expuesto por `httpClient`) decide el mensaje mostrado:
`401` en login → mensaje genérico único (nunca el `error` que venga en el cuerpo, que además el
backend deja intencionalmente genérico); `403` en login → mensaje específico de cuenta desactivada;
`409` en registro → mensaje específico de email duplicado; cualquier otro código o una excepción sin
`status` (fallo de red, `fetch` que ni siquiera llegó a responder) → mensaje de error de conexión con
opción de reintentar. Se mapea por código, no por el string de `error`, para no acoplar la UI al
texto exacto que el backend decida devolver.

### D5 — Logout limpia la sesión local sin esperar (ni depender de) la respuesta del servidor
`POST /auth/logout` se dispara, pero `limpiarSesion()` + navegación al stack de auth ocurren
inmediatamente después de iniciar la llamada, sin bloquear en su resultado ni revertir si falla
(`.catch(() => {})` sobre la mutación) — el backend ya trata el logout como idempotente y sin lista
de revocación de access tokens (expiran solos en ≤15 min), así que no hay ninguna garantía de
seguridad real que dependa de que esa llamada específica llegue antes de limpiar el lado cliente.

### D6 — Selector de fecha: `@react-native-community/datetimepicker`
Único selector de fecha nativo mantenido y compatible con Expo managed sin config adicional
(`expo install` lo resuelve). Se usa en modo `date` con `maximumDate = hoy` para reforzar en la UI
la constraint `@Past` del backend antes de intentar enviar un valor inválido.

## Risks / Trade-offs

- **[Riesgo] `GET /me` agrega una llamada de red más al abrir la app** (antes bastaba con
  decodificar el JWT) → aceptado: es exactamente lo que la spec de backend espera del frontend
  ("Frontend debe: llamar `GET /me` al abrir la app"), y el costo es una sola llamada, no una por
  pantalla.
- **[Trade-off] `email`/`estado` no persisten** (D2) → aceptado: mientras haya tokens válidos, `GET
  /me` los repone en cada apertura de la app; el costo es un estado de carga breve adicional al
  abrir, ya cubierto por el requirement de hidratación.
