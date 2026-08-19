## 1. API y tipos de `invitations`

- [x] 1.1 Crear `src/invitations/api/types.ts`: `Invitation { id, tipoObjetivo: 'ENCUENTRO', objetivoId, emisorId, emisorNombre, emisorFotoUrl, receptorId, receptorNombre, receptorFotoUrl, estado: 'PENDIENTE'|'ACEPTADA'|'RECHAZADA'|'CANCELADA', creadoEn, actualizadoEn }`, `SendInvitationRequest`, `InvitationsPage`, `InvitationApiError { codigo, mensaje }` (shape distinto del resto de la API)
- [x] 1.2 Crear `src/invitations/api/invitationsApi.ts`: `enviarInvitacion(datos)` (`POST /invitations`), `obtenerBandeja({estado?, cursor?, limite?})` (`GET /invitations`), `obtenerEnviadas(objetivoId)` (`GET /invitations/sent?tipoObjetivo=ENCUENTRO&objetivoId=`), `aceptarInvitacion(id)` (`POST /invitations/{id}/accept`), `rechazarInvitacion(id)` (`POST /invitations/{id}/reject`), `cancelarInvitacion(id)` (`POST /invitations/{id}/cancel`)
- [x] 1.3 Manejar el shape de error distinto (`{codigo, mensaje}` en vez de `{error}`) — confirmar cómo lo parsea `apiFetch`/`ApiError` hoy y ajustar si es necesario para que `codigo` (p. ej. `CUPO_LLENO`, `RECEPTOR_YA_PARTICIPA`, `AUTOINVITACION`) quede accesible a las pantallas

## 2. Hooks

- [x] 2.1 `useInvitationsInbox(estado?)` — `useInfiniteQuery`, key `['invitations', 'inbox', estado]`, mismo patrón de cursor que `useCourtsSearch`
- [x] 2.2 `useSentInvitations(objetivoId)` — `useQuery` simple (no pagina), key `['invitations', 'sent', objetivoId]`
- [x] 2.3 `useSendInvitation()` — `useMutation`, invalida `['invitations', 'sent', objetivoId]` al éxito
- [x] 2.4 `useAcceptInvitation()` / `useRejectInvitation()` — `useMutation`, invalidan `['invitations', 'inbox']` al éxito; aceptar también invalida `['matches', objetivoId]` (D4)
- [x] 2.5 `useCancelInvitation(objetivoId)` — `useMutation`, invalida `['invitations', 'sent', objetivoId]` al éxito

## 3. Bandeja de invitaciones

- [x] 3.1 Crear `src/invitations/InvitationsInboxScreen.tsx`: filtro opcional por estado, lista paginada con "cargar más", estado vacío, error de red con reintento; cada ítem muestra emisor (nombre/foto con estado por defecto, navegable a `PlayerProfileScreen`) y un link "Ir al encuentro" (D1, switch por `tipoObjetivo` con un solo caso hoy)
- [x] 3.2 Acciones aceptar/rechazar por ítem conectadas a `useAcceptInvitation`/`useRejectInvitation`; `409` de cupo lleno/no vigente muestra mensaje específico sin quitar la invitación de la bandeja

## 4. Convocar jugadores

- [x] 4.1 Crear `src/invitations/SentInvitationsScreen.tsx` (recibe `objetivoId`/encuentroId por route param): lista de invitaciones enviadas de ese encuentro con su estado, formulario para enviar una nueva (`receptorId` como campo de texto validado como UUID — D3), acción de cancelar por ítem pendiente
- [x] 4.2 Manejar `409` (receptor ya participa, invitación duplicada) y `422` (autoinvitación) como mensajes distintos entre sí y del error de red

## 5. Integración de navegación

- [x] 5.1 Agregar la ruta `InvitationsInbox` a `ProfileStackParamList`/`ProfileStack.tsx` (players); botón "Mis invitaciones" en `MyProfileScreen`
- [x] 5.2 Agregar la ruta `SentInvitations` (`{ encuentroId: string }`) a `MatchesStackParamList`/`MatchesStack.tsx`; botón "Convocar jugadores" en `MatchDetailScreen` (solo organizador, `ABIERTO` y futuro)
- [x] 5.3 Actualizar `src/invitations/index.ts` para exportar lo que corresponda del módulo

## 6. Tests

- [x] 6.1 Tests de `InvitationsInboxScreen`: con invitaciones, filtro por estado, cargar más, aceptar exitoso, rechazar exitoso, 409 cupo lleno, emisor sin perfil completado, estado vacío, error de red
- [x] 6.2 Tests de `SentInvitationsScreen`: envío exitoso, 409 receptor ya participa, 409 duplicada, 422 autoinvitación, cancelar exitoso, error de red
- [x] 6.3 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
