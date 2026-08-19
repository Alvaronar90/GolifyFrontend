## Why

`add-identity-auth` dejó autenticación resuelta, pero la pantalla de Perfil sigue siendo un
placeholder con solo un botón de logout. Ningún otro módulo puede mostrarse de forma coherente sin
esto: `courts` necesita el nombre del dueño, `bookings` el nombre del titular, y cada módulo social
futuro (matches, teams, invitations, tournaments) embebe nombre/foto de jugador en sus respuestas.
`players` es la capability más liviana con menos dependencias (solo `identity`), por eso abre la
"1ª ola" del roadmap (`players` → `courts` → `bookings` → `matches`) que da el ciclo core del
producto.

## What Changes

- **Pantalla "Mi perfil"** (reemplaza el placeholder de `ProfileScreen`): lectura vía `GET
  /players/me` y edición vía `PUT /players/me` (`nombre` obligatorio; `ciudad`, `departamento`,
  `nivelPreferido` opcionales). El perfil no existe hasta el primer `PUT` — `GET /players/me` antes
  de esa primera edición SHALL mostrarse como "completa tu perfil" con campos en blanco, nunca como
  error. Edad mostrada de solo lectura (`edad`, calculada por el backend).
- **Subida de foto de perfil**: selector de imagen (`expo-image-picker`, ya alineado con el resto
  del stack Expo) → `POST /players/me/photo` (`multipart/form-data`, campo `archivo`,
  `image/jpeg|png|webp`). Si el usuario aún no completó su perfil, el backend responde `404` — la UI
  debe explicar que hay que guardar nombre/ciudad primero, no ofrecer subir foto todavía. `400`
  (formato/tamaño no soportado) se muestra como error inline sin perder la foto actual.
- **Pantalla "Perfil de otro jugador"** (`GET /players/{usuarioId}`): vista de solo lectura,
  reutilizable desde rosters de equipo, listas de participantes e invitaciones cuando esos módulos
  existan — por ahora se navega a ella únicamente desde un caso de prueba manual (deep link/testID),
  ya que no hay todavía ninguna lista real de jugadores en la app. `404` (usuario inexistente) se
  muestra como estado "jugador no encontrado".
- Los tres estados ya exigidos por `config.yaml` (carga, error, reintento) aplican a los tres flujos
  (ver perfil propio, editar, subir foto).

**Fuera de alcance (explícito):** listar/buscar jugadores (no existe ese endpoint en el backend),
verificación o moderación de fotos, borrar la foto sin reemplazarla (el backend solo soporta
reemplazo).

## Capabilities

### New Capabilities
- `players`: pantallas de perfil propio (ver/editar), perfil ajeno de solo lectura, y subida de foto
  — consumiendo el contrato ya sincronizado en el backend para la capability `players`.

### Modified Capabilities
_Ninguna._

## Contrato de Backend consumido

Change-ids de origen en backend: **`add-players-core`** (archivado 2026-08-17) para perfil
propio/ajeno, extendido por **`add-players-photo-upload`** (archivado 2026-08-18) para la subida de
foto. Ambos ya están fusionados en la spec principal sincronizada
(`F:\Golify\BackendGolify\openspec\specs\players\spec.md`), que es la fuente citada abajo — no los
`design.md` archivados por separado, siguiendo la lección de `add-identity-auth` (un change posterior
puede extender el contrato de uno anterior sin que su `design.md` original se actualice).

### `GET /players/me` — autenticado (Bearer)
Respuesta `200`: `{ usuarioId, nombre, ciudad, departamento, nivelPreferido, fotoUrl, edad }` —
campos opcionales `null` si el perfil no se completó todavía; `edad` siempre presente (derivada de
`identity`). Nunca `404`, incluso sin perfil creado.

### `PUT /players/me` — autenticado (Bearer)
Request: `{ nombre: string, ciudad?: string, departamento?: string, nivelPreferido?:
"PRINCIPIANTE"|"INTERMEDIO"|"AVANZADO", fotoUrl?: string }`
Respuesta `200`: mismo shape que `GET /players/me`. `400` si falta `nombre`.

### `GET /players/{usuarioId}` — autenticado (Bearer)
Respuesta `200`: mismo shape que `GET /players/me` (perfil ajeno). `404` si el `usuarioId` no
corresponde a ningún usuario activo.

### `POST /players/me/photo` — autenticado (Bearer), `multipart/form-data`
Request: campo `archivo` (`image/jpeg`, `image/png` o `image/webp`, dentro del tamaño máximo
configurado en backend).
Respuesta `200`: perfil actualizado (mismo shape que `GET /players/me`) con el nuevo `fotoUrl`.
`400` formato no soportado o archivo demasiado grande (foto actual no cambia). `404` si el usuario
todavía no completó su perfil (`PUT /players/me` previo obligatorio).

## Impact

- `src/players/` (nuevo módulo): `ProfileScreen.tsx` (reemplaza el placeholder actual en
  `src/shared/navigation` o donde viva hoy), `PlayerProfileScreen.tsx` (perfil ajeno de solo
  lectura), hooks TanStack Query (`usePlayerMe`, `useUpdatePlayerMe`, `usePlayerPhotoUpload`,
  `usePlayerById`).
- `src/shared/api/httpClient.ts`: puede necesitar soporte explícito para `multipart/form-data` si
  hoy solo maneja JSON.
- Navegación: la tab "Perfil" pasa de placeholder a pantalla real; se agrega una ruta anidada para
  ver perfil ajeno por `usuarioId` (usada por futuros módulos sociales).
- `expo-image-picker` se agrega como dependencia nueva (selector de imagen, no cámara nativa
  custom).
- Sin cambios en backend.
