## 1. API y tipos de `subscriptions`

- [x] 1.1 Crear `src/subscriptions/api/types.ts`: `Subscription { usuarioId, tienePremium, activadaEn }`
- [x] 1.2 Crear `src/subscriptions/api/subscriptionsApi.ts`: `obtenerMiSuscripcion()` (`GET /subscriptions/me`), `obtenerSuscripcion(usuarioId)` (`GET /subscriptions/{usuarioId}`), `activarPremium(usuarioId)` (`POST /subscriptions/{usuarioId}/premium`), `revocarPremium(usuarioId)` (`DELETE /subscriptions/{usuarioId}/premium`)

## 2. Hooks

- [x] 2.1 `useMySubscription()` — `useQuery`, key `['subscriptions', 'me']`
- [x] 2.2 `useSubscriptionByUserId(usuarioId)` — `useQuery`, key `['subscriptions', usuarioId]`, habilitado solo con `usuarioId` no vacío (D3)
- [x] 2.3 `useActivatePremium(usuarioId)` / `useRevokePremium(usuarioId)` — `useMutation`, invalidan `['subscriptions', usuarioId]` al éxito

## 3. Mi plan

- [x] 3.1 Crear `src/subscriptions/MySubscriptionScreen.tsx`: estado de carga, con Premium (fecha de activación), sin Premium (texto explicando activación manual, sin botón de autoservicio), error de red con reintento

## 4. Panel de administración

- [x] 4.1 Crear `src/subscriptions/SubscriptionsAdminScreen.tsx`: campo de texto para `usuarioId`, botón "Buscar" que dispara `useSubscriptionByUserId`, muestra el estado encontrado con acciones "Activar Premium"/"Revocar Premium" según corresponda (D2)
- [x] 4.2 Manejar `404` (usuario no encontrado) como estado propio, distinto del error de red
- [x] 4.3 Manejar `409` de activar (rol no elegible / usuario inactivo) y de revocar (sin suscripción activa) como mensajes distintos entre sí y del error de red

## 5. Integración de navegación

- [x] 5.1 Agregar las rutas `MySubscription` y `SubscriptionsAdmin` a `ProfileStackParamList`/`ProfileStack.tsx` (players)
- [x] 5.2 `MyProfileScreen`: botón "Mi plan" (cualquier usuario); botón "Administrar suscripciones" visible solo si `sesion?.rol === 'ADMIN'` (D1, mismo criterio de bifurcación por rol que `CourtsHomeScreen`)
- [x] 5.3 Actualizar `src/subscriptions/index.ts` para exportar lo que corresponda del módulo

## 6. Tests

- [x] 6.1 Tests de `MySubscriptionScreen`: con Premium, sin Premium, error de red
- [x] 6.2 Tests de `SubscriptionsAdminScreen`: buscar y encontrar, activar exitoso, revocar exitoso, 409 rol no elegible, 409 sin suscripción activa, 404 usuario no encontrado, error de red
- [x] 6.3 Test de `MyProfileScreen`: el botón "Administrar suscripciones" solo aparece con rol `ADMIN`
- [x] 6.4 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
