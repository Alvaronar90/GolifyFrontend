## Context

`src/courts/` ya tiene el patrón completo a replicar: `api/types.ts`/`api/courtsApi.ts` (DTOs + funciones planas sobre `apiFetch`), `hooks/` (un hook `useQuery`/`useMutation` por operación), y las pantallas ya usan `AppCard`/`AppButton`/`LoadingState`/`ErrorState` de `src/shared/components/`. `MyCourtsScreen.tsx` hoy asume que un `DUENO_CANCHA` siempre puede crear canchas — este change le agrega una bifurcación previa por estado de solicitud.

`RegistroScreen.tsx` ya tiene un paso 3 best-effort (`PUT /players/me`, con su propio try/catch que no bloquea el registro/login ya completados) — este change agrega un paso 4 con el mismo criterio.

Ver proposal.md — Why para la motivación de negocio y el contrato exacto de los cinco endpoints nuevos.

## Goals / Non-Goals

**Goals:**
- Un `DUENO_CANCHA` nunca ve el formulario de "crear cancha" salvo que su solicitud esté `APROBADO`.
- El flujo automático (registro → solicitud) y el manual (botón en el panel) usan el mismo endpoint, sin duplicar lógica de negocio en el cliente.

**Non-Goals:**
- Cualquier integración de pago — diferido, ya declarado Non-Goal en el backend.
- Revocar una aprobación ya otorgada, o cualquier acción sobre canchas ya creadas por un dueño aprobado.
- Notificar (push/email) al aprobar/rechazar.
- Paginación de la lista de solicitudes admin — el backend tampoco la implementa (volumen bajo esperado).

## Decisions

### D1 — Cuarto paso best-effort en `RegistroScreen`, mismo criterio que el paso 3
Tras `actualizarPerfil.mutateAsync(...)` (paso 3, `PUT /players/me`), si `valores.rol === 'DUENO_CANCHA'`, la app llama `enviarSolicitudDueno()` en su propio try/catch que no relanza — un fallo acá no debe bloquear un registro/login ya completados. `MyCourtsScreen` (D2) es la red de seguridad: si este paso falló, el panel simplemente muestra el botón de envío manual en vez de romper el flujo de registro.

### D2 — `MyCourtsScreen` consulta el estado antes de decidir qué mostrar
Nuevo hook `useOwnerApplication()` (`useQuery` sobre `GET /courts/owner-applications/me`, `enabled: rol === 'DUENO_CANCHA'`) — se trata el `404` como un resultado válido ("sin solicitud"), no como error de la query (mismo patrón ya usado en otros hooks de este repo para distinguir "recurso ausente" de "fallo de red": la función de `api/courtsApi.ts` deja que `ApiError` con `status === 404` se capture explícitamente en el componente, no en `retry`/`onError` del hook). `MyCourtsScreen` bifurca en cuatro ramas según `estado` (ausente/`PENDIENTE`/`RECHAZADO`/`APROBADO`) — la rama `APROBADO` es el contenido ya existente del panel, sin cambios.

### D3 — Pantalla de administración: `FlatList` + `AppCard.Actions`, no el patrón de búsqueda por id de `SubscriptionsAdminScreen`
`SubscriptionsAdminScreen` busca un usuario puntual por id porque las suscripciones son 1:1 y esporádicas de revisar; acá el caso de uso real es "revisar la cola de solicitudes pendientes", así que el patrón correcto es un listado con acción por fila — mismo patrón que `MyCourtsScreen` ya usa para sus propias canchas (`FlatList` + `AppCard`/`AppCard.Actions` por ítem). Aprobar/rechazar invalida la query de la lista (`queryClient.invalidateQueries(['courts', 'owner-applications', 'PENDIENTE'])`) para que el ítem desaparezca sin recarga manual.

### D4 — Nuevo botón/ruta ADMIN, mismo lugar condicional que "Administrar suscripciones"
`MyProfileScreen.tsx` ya tiene `{rol === 'ADMIN' ? <AppButton ... perfil-admin-suscripciones ...> : null}` — se agrega un segundo botón con el mismo patrón (`perfil-admin-solicitudes-dueno`) justo al lado, navegando a la nueva ruta `CourtOwnerApplicationsAdmin` en `ProfileStack`.

## Risks / Trade-offs

- **[Riesgo] El envío automático del paso 4 puede fallar silenciosamente sin que el usuario se entere de inmediato.** → Mitigado por D2: el panel de canchas siempre puede reintentar manualmente, no depende de que el paso 4 haya funcionado.
- **[Trade-off] Sin paginación en la lista de solicitudes admin.** → Aceptado, mismo criterio que el backend (volumen bajo esperado para esta plataforma en esta fase).
