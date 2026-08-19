## 1. Catálogo y tipos

- [x] 1.1 Crear `src/courts/catalog.ts`: `CIUDADES_DISPONIBLES = [{ ciudad: 'Pasto', departamento: 'Nariño' }]` (D4)
- [x] 1.2 Crear `src/courts/api/types.ts`: `Court { id, nombre, descripcion, direccion, ciudad, departamento, estado: 'ACTIVA'|'INACTIVA', creadoEn, actualizadoEn?, duenoUsuarioId, duenoNombre, duenoFotoUrl }`, `CourtFormRequest`, `CourtsPage { items: Court[], nextCursor: string | null }`

## 2. API de `courts`

- [x] 2.1 Crear `src/courts/api/courtsApi.ts`: `buscarCanchas({ciudad, cursor?, limit?})` (`GET /courts`), `obtenerCancha(id)` (`GET /courts/{id}`), `obtenerMisCanchas()` (`GET /courts/mine`), `registrarCancha(datos)` (`POST /courts`), `editarCancha(id, datos)` (`PUT /courts/{id}`), `cambiarEstadoCancha(id, estado)` (`PATCH /courts/{id}/estado`)

## 3. Hooks TanStack Query

- [x] 3.1 `useCourtsSearch(ciudad)` — `useInfiniteQuery`, key `['courts', 'search', ciudad]`, `getNextPageParam` lee `nextCursor` (D3)
- [x] 3.2 `useCourt(id)` — `useQuery`, key `['courts', id]`, trata `404` como estado de dato ("no disponible") igual que `usePlayerById` (no como error genérico)
- [x] 3.3 `useMyCourts()` — `useQuery`, key `['courts', 'mine']`, habilitado solo con sesión y rol `DUENO_CANCHA`
- [x] 3.4 `useRegisterCourt()` — `useMutation`, invalida `['courts', 'mine']` al éxito
- [x] 3.5 `useUpdateCourt(id)` — `useMutation`, invalida `['courts', 'mine']` y `['courts', id]` al éxito
- [x] 3.6 `useUpdateCourtStatus(id)` — `useMutation`, invalida `['courts', 'mine']` al éxito (D5)

## 4. Búsqueda y detalle (jugador)

- [x] 4.1 Crear `src/courts/CourtsSearchScreen.tsx`: selector de ciudad (`CIUDADES_DISPONIBLES`), lista de resultados, botón "cargar más" cuando hay `nextCursor`, estado vacío explícito, carga inicial, error de red con reintento
- [x] 4.2 Crear `src/courts/CourtDetailScreen.tsx` (recibe `canchaId` por route param): datos de la cancha, dueño (`duenoNombre`/`duenoFotoUrl` con estado por defecto si son `null`) navegable a `PlayerProfileScreen` de `players`, estado "cancha no disponible" para `404`, error de red con reintento

## 5. Panel del dueño

- [x] 5.1 Crear `src/courts/MyCourtsScreen.tsx`: lista de canchas propias con estado visible, estado vacío con acción "registrar cancha", error de red con reintento, acción de activar/desactivar por ítem
- [x] 5.2 Crear `src/courts/CourtFormScreen.tsx` (recibe `canchaId?` por route param): formulario compartido registrar/editar, `nombre`/`direccion` obligatorios validados en cliente, selector de ciudad/departamento (`CIUDADES_DISPONIBLES`), estado de error de red conservando lo tipeado
- [x] 5.3 Conectar `CourtFormScreen` a `useRegisterCourt`/`useUpdateCourt` según haya o no `canchaId`; distinguir `403`/`404` de edición como estados propios

## 6. Navegación

- [x] 6.1 Crear `src/courts/CourtsHomeScreen.tsx`: bifurca por `sesion?.rol` entre `MyCourtsScreen` y `CourtsSearchScreen` (D1)
- [x] 6.2 Crear `src/courts/CourtsStack.tsx` (native stack): rutas `CourtsHome`, `CourtDetail`, `CourtForm` (D2)
- [x] 6.3 Actualizar `MainTabs.tsx` para que la tab "Canchas" renderice `CourtsStack` en vez de `PlaceholderScreen`
- [x] 6.4 Actualizar `src/courts/index.ts` para exportar lo que corresponda del módulo

## 7. Tests

- [x] 7.1 Tests de `CourtsSearchScreen`: resultados iniciales, cargar más, estado vacío, error de red con reintento
- [x] 7.2 Tests de `CourtDetailScreen`: dueño con perfil completado, dueño sin perfil, cancha no disponible (404), error de red
- [x] 7.3 Tests de `MyCourtsScreen`: con canchas, estado vacío, activar/desactivar actualiza el estado mostrado, error de red
- [x] 7.4 Tests de `CourtFormScreen`: registro exitoso, validación sin nombre/dirección, edición precargada, error de red conserva lo tipeado
- [x] 7.5 Test de `CourtsHomeScreen`: bifurcación por rol (`DUENO_CANCHA` vs. otro rol)
- [x] 7.6 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
