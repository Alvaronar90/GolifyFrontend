## 1. Dependencia y tipos

- [x] 1.1 Instalar `expo-notifications` (`npx expo install expo-notifications`)
- [x] 1.2 Crear `src/notifications/api/types.ts`: `TipoNotificacion` (los 12 valores del contrato), `Notification { id, usuarioId, tipo, mensaje, referenciaId, leida, creadoEn }`, `NotificationsPage { items, nextCursor }`, `RegisterDeviceRequest { token, plataforma: 'IOS' | 'ANDROID' }`
- [x] 1.3 Crear `src/notifications/api/notificationsApi.ts`: `obtenerNotificaciones({leida?, cursor?, limit?})` (`GET /notifications`), `marcarLeida(id)` (`POST /notifications/{id}/read`), `registrarDispositivo(datos)` (`POST /notifications/devices`), `darDeBajaDispositivo(token)` (`DELETE /notifications/devices/{token}`)

## 2. Hooks

- [x] 2.1 `useNotificationsInbox(leida?)` — `useInfiniteQuery`, key `['notifications', 'inbox', leida]`, mismo patrón de cursor que `useInvitationsInbox`
- [x] 2.2 `useUnreadCount()` — `useQuery`, key `['notifications', 'unread-count']`, consulta `leida=false&limit=1`, expone `hayNoLeidas: boolean` (D3 de design.md)
- [x] 2.3 `useMarkAsRead()` — `useMutation`, invalida `['notifications', 'inbox']` y `['notifications', 'unread-count']` al éxito
- [x] 2.4 `useNotificationTarget(tipo, referenciaId)`: función pura (no hook de red) que devuelve `{tab, screen, params} | null` según la tabla D1 de design.md

## 3. Registro de dispositivo

- [x] 3.1 Crear `src/notifications/deviceRegistration.ts`: `obtenerTokenDispositivo()` best-effort (D2 de design.md) — chequea/pide permiso con `expo-notifications`, intenta `getExpoPushTokenAsync()`, atrapa cualquier excepción y devuelve `null` en vez de propagar
- [x] 3.2 Ampliar `sessionStore`: campo `dispositivoToken: string | null` y una acción para setearlo, sin persistir a SecureStore (D2)
- [x] 3.3 En `useLogin`'s `onSuccess`, intentar `obtenerTokenDispositivo()` y, si hay token, llamar `registrarDispositivo({token, plataforma})` (plataforma vía `Platform.OS`) y guardarlo en `sessionStore`; cualquier fallo se ignora en silencio, no bloquea el login
- [x] 3.4 En `sessionStore.hidratar()`, si hidrata con una sesión existente, repetir el mismo intento best-effort (usuario que reabre la app sin volver a loguearse)
- [x] 3.5 En `useLogout`, si `sessionStore.dispositivoToken` no es null, llamar `darDeBajaDispositivo(token)` antes de limpiar la sesión; cualquier fallo se ignora, el logout local sigue su curso igual (mismo criterio `onSettled` ya usado)

## 4. Bandeja de notificaciones

- [x] 4.1 Crear `src/notifications/NotificationsInboxScreen.tsx`: filtro opcional por no leídas, lista paginada con "cargar más", estado vacío, error de red con reintento (mismo patrón que `InvitationsInboxScreen`)
- [x] 4.2 Cada ítem muestra mensaje, fecha, y un indicador visual de leída/no leída
- [x] 4.3 Al tocar un ítem no leído: llamar `useMarkAsRead()`, luego resolver `useNotificationTarget(item.tipo, item.referenciaId)` y navegar si no es `null` (cross-tab, mismo patrón `useNavigation<NavigationProp<ParamListBase>>()` ya usado en `courts`/`bookings`/`matches`/`tournaments`)
- [x] 4.4 Al tocar un ítem ya leído: solo resolver el target y navegar, sin volver a llamar `POST /notifications/{id}/read`

## 5. Ícono de campana y navegación

- [x] 5.1 Agregar ruta `Notifications` a `ProfileStackParamList` (`src/players/ProfileStack.tsx`), con `NotificationsInboxScreen`, `headerShown: true`, título "Notificaciones"
- [x] 5.2 En `MainTabs.tsx`, agregar `headerRight` en `screenOptions` del `Tab.Navigator`: ícono de campana (`useUnreadCount` para el indicador) que navega a `Perfil` → `Notifications`
- [x] 5.3 Crear `src/notifications/index.ts` exportando lo que corresponda del módulo

## 6. Tests

- [x] 6.1 Tests de `NotificationsInboxScreen`: con notificaciones, filtro no leídas, cargar más, estado vacío, error de red, marcar como leída al tocar, navegación por tipo (al menos `ENCUENTRO_CANCELADO` y un tipo sin target como `SUSCRIPCION_VENCIDA`), no vuelve a llamar `read` sobre un ítem ya leído
- [x] 6.2 Tests de `useNotificationTarget`: un caso por cada entrada de la tabla D1, incluidos los `null`
- [x] 6.3 Tests de `useLogin`/`sessionStore.hidratar`: registro de dispositivo cuando hay token, y que un fallo/ausencia de token no bloquea el login/hidratación
- [x] 6.4 Tests de `useLogout`: baja de dispositivo cuando hay token registrado, logout completa igual si la baja falla
- [x] 6.5 Tests de `MainTabs`: la campana muestra el indicador cuando hay no leídas, navega a la bandeja
- [x] 6.6 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
