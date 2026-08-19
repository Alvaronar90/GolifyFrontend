## Context

`src/players/index.ts` ya existe como stub vacío (creado por el scaffold junto con el resto de
carpetas de módulo). La tab "Perfil" de `MainTabs` hoy renderiza `src/identity/ProfileScreen.tsx`
(solo email + logout, ver comentario "responsabilidad de la capability players" en ese archivo). El
`httpClient.ts` compartido (`src/shared/api/httpClient.ts`) fuerza `Content-Type: application/json`
y hace `JSON.stringify(body)` incondicionalmente en `apiFetch` — no sirve tal cual para el multipart
de la subida de foto. Ver proposal.md para el contrato de API completo.

## Goals / Non-Goals

**Goals:**
- Mover la pantalla de perfil real de `src/identity/` a `src/players/`, dejando `identity` con solo
  lo que le corresponde (auth).
- Un único punto de subida multipart reutilizable por futuros módulos (courts, teams, tournaments
  también suben imágenes eventualmente).

**Non-Goals:**
- Cámara nativa o recorte/edición de imagen — solo selección desde galería.
- Listado o búsqueda de jugadores — no hay endpoint para eso todavía.
- Cache de imágenes o CDN del lado cliente — se confía en la URL que devuelve el backend.

## Decisions

**D1 — `apiFetch` gana soporte opcional para `FormData`, no un cliente separado.**
En vez de crear un segundo helper HTTP para multipart, `apiFetch` detecta si `init.body instanceof
FormData` y, en ese caso, omite el `Content-Type: application/json` fijo (deja que `fetch` ponga el
`multipart/form-data; boundary=...` automáticamente — fijarlo a mano rompe el boundary) y no aplica
`JSON.stringify`. El resto del comportamiento (Bearer token, refresh-on-401, parseo de error) se
reutiliza sin cambios. Alternativa descartada: un `apiUpload` separado — hubiera duplicado toda la
lógica de refresh/reintento que ya vive en `apiFetch`.

**D2 — Un hook por perfil (propio vs. ajeno), no un hook parametrizado con "es mío".**
`usePlayerMe` (siempre `/players/me`, key `['players', 'me']`) y `usePlayerById(usuarioId)` (key
`['players', usuarioId]`) son dos hooks TanStack Query separados en vez de uno con una rama
condicional — los estados de error son distintos (el propio nunca da `404`, el ajeno sí) y mezclarlos
en un solo hook obliga a los componentes a filtrar casos que no les aplican.

**D3 — La subida de foto invalida `['players', 'me']` en vez de actualizar la cache a mano.**
`usePlayerPhotoUpload` es un `useMutation` cuyo `onSuccess` llama
`queryClient.invalidateQueries({queryKey: ['players', 'me']})` en lugar de escribir el nuevo
`fotoUrl` directamente en la cache con `setQueryData`. Es una sola pantalla la que consume ese dato
hoy, así que el round-trip extra de un refetch es imperceptible, y evita mantener dos lugares
sincronizados a mano.

**D4 — `nivelPreferido` como `SegmentedButtons` de Paper, no un picker nativo separado.**
Solo tres valores fijos (`PRINCIPIANTE`/`INTERMEDIO`/`AVANZADO`) — un picker nativo (como el
selector de fecha usado en `add-identity-auth`) sería sobreingeniería para tres opciones; Paper ya
trae `SegmentedButtons` con soporte de accesibilidad incluido.

**Manejo de estado:** mismo patrón que `add-identity-auth` — TanStack Query para todo el estado de
servidor (perfil propio, perfil ajeno, mutaciones de edición/foto), sin agregar nada a
`sessionStore` (Zustand). El punto de integración con el backend es exclusivamente `apiFetch` en
`src/shared/api/httpClient.ts` (extendido por D1); ningún hook llama a `fetch` directo.

## Risks / Trade-offs

- [`expo-image-picker` requiere permiso de galería en tiempo de ejecución (iOS/Android)] → la
  pantalla debe manejar el caso "permiso denegado" con un mensaje claro, no solo lanzar la excepción
  del picker sin capturar.
- [Mover `ProfileScreen` de `src/identity/` a `src/players/` rompe el import en `MainTabs.tsx`] →
  parte explícita de `tasks.md`, se actualiza en el mismo change, no queda como TODO suelto.
- [D1 amplía una función ya compartida por todos los módulos (`apiFetch`)] → el cambio es aditivo
  (una rama nueva solo para `FormData`, el camino JSON existente no se toca) y ya hay tests de
  `httpClient` en `add-identity-auth` que deben seguir en verde sin modificación.
