## 1. Infraestructura compartida

- [x] 1.1 Instalar `expo-image-picker` y sus peer deps si aplica
- [x] 1.2 Extender `apiFetch` (`src/shared/api/httpClient.ts`) para detectar `init.body instanceof FormData`: omitir `Content-Type` fijo y `JSON.stringify` en ese caso (D1); mantener sin cambios el camino JSON existente
- [x] 1.3 Confirmar que los tests existentes de `httpClient`/auth siguen en verde tras 1.2

## 2. API y tipos de `players`

- [x] 2.1 Crear `src/players/api/types.ts`: `PlayerProfile { usuarioId, nombre, ciudad, departamento, nivelPreferido, fotoUrl, edad }` (campos opcionales `string | null`), `UpdatePlayerRequest`
- [x] 2.2 Crear `src/players/api/playersApi.ts`: `obtenerMiPerfil()` (`GET /players/me`), `actualizarMiPerfil(datos)` (`PUT /players/me`), `obtenerPerfil(usuarioId)` (`GET /players/{usuarioId}`), `subirFotoPerfil(archivo)` (`POST /players/me/photo`, arma el `FormData` con campo `archivo`)

## 3. Hooks TanStack Query

- [x] 3.1 `usePlayerMe()` — `useQuery`, key `['players', 'me']`, habilitado solo con sesión (mismo patrón que `useMe` de identity)
- [x] 3.2 `useUpdatePlayerMe()` — `useMutation`, invalida `['players', 'me']` al éxito
- [x] 3.3 `usePlayerById(usuarioId)` — `useQuery`, key `['players', usuarioId]`, maneja `404` como estado de dato ("no encontrado"), no como error genérico
- [x] 3.4 `usePlayerPhotoUpload()` — `useMutation`, invalida `['players', 'me']` al éxito (D3)

## 4. Pantalla "Mi perfil"

- [x] 4.1 Crear `src/players/MyProfileScreen.tsx`: estado de carga, estado "completa tu perfil" (campos en blanco), formulario controlado (`nombre`, `ciudad`, `departamento`, `SegmentedButtons` para `nivelPreferido` — D4), edad de solo lectura
- [x] 4.2 Validación de cliente: bloquear guardar sin `nombre`, mensaje visible
- [x] 4.3 Estado de error de red al guardar: mensaje visible, conserva lo tipeado, permite reintentar
- [x] 4.4 Sección de foto: mostrar `fotoUrl` actual o placeholder; botón "cambiar foto" deshabilitado/oculto si el perfil no está completado, con mensaje explicando por qué
- [x] 4.5 Selector de imagen vía `expo-image-picker`: manejar permiso de galería denegado con mensaje claro (no dejar la excepción sin capturar)
- [x] 4.6 Conectar la subida: al elegir imagen válida, llamar `usePlayerPhotoUpload`; mostrar error inline en `400` (formato/tamaño) y en error de red, sin perder la foto anterior visible

## 5. Pantalla "Perfil de otro jugador"

- [x] 5.1 Crear `src/players/PlayerProfileScreen.tsx` (recibe `usuarioId` por route param), solo lectura: nombre, ciudad, departamento, nivel, edad, foto
- [x] 5.2 Estado "jugador no encontrado" para `404`
- [x] 5.3 Estado de error de red con reintento
- [x] 5.4 Registrar la ruta en el navigator (accesible por `usuarioId`, aunque hoy no haya ningún listado real que enlace a ella todavía — la usarán módulos futuros)

## 6. Integración y limpieza

- [x] 6.1 Mover la pantalla real de perfil de `src/identity/ProfileScreen.tsx` a `src/players/MyProfileScreen.tsx` (incorporar el botón de logout existente en la nueva pantalla en vez de duplicar lógica)
- [x] 6.2 Actualizar `MainTabs.tsx` para que la tab "Perfil" renderice la nueva pantalla de `src/players`
- [x] 6.3 Eliminar `src/identity/ProfileScreen.tsx` y cualquier import huérfano
- [x] 6.4 Actualizar `src/players/index.ts` para exportar lo que corresponda del módulo

## 7. Tests

- [x] 7.1 Tests de `MyProfileScreen`: estado "completa tu perfil", guardar exitoso, validación sin nombre, error de red al guardar
- [x] 7.2 Tests de `PlayerProfileScreen`: perfil encontrado, perfil sin completar, `404` no encontrado, error de red
- [x] 7.3 Tests de subida de foto: éxito actualiza la foto mostrada, `400` muestra error sin perder la foto anterior, deshabilitado cuando el perfil no está completado
- [x] 7.4 Mockear `expo-image-picker` en `jest.setup.js` si su import rompe Jest (mismo patrón que el mock de `@expo/vector-icons` de `add-identity-auth`) — el import de `expo-image-picker` en sí no rompía Jest (se mockeó por-test como `authApi`); lo que sí rompía fue el subpath `@expo/vector-icons/MaterialCommunityIcons` que usa `Avatar.Icon` de Paper (no cubierto por el mock existente del barrel) — agregado a `jest.setup.js`
- [x] 7.5 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
