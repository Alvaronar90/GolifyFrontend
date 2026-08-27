## 1. Tipos y API

- [x] 1.1 Agregar `EstadoSolicitudDuenoCancha`, `OwnerApplication{estado,creadoEn}`, `OwnerApplicationListItem{usuarioId,estado,creadoEn,nombre,fotoUrl}` a `src/courts/api/types.ts`.
- [x] 1.2 Agregar a `src/courts/api/courtsApi.ts`: `enviarSolicitudDueno()`, `obtenerMiSolicitudDueno()`, `listarSolicitudesDueno(estado)`, `aprobarSolicitudDueno(usuarioId)`, `rechazarSolicitudDueno(usuarioId)` (mismo patrón plano que `registrarCancha`/`obtenerMisCanchas`).

## 2. Hooks

- [x] 2.1 `src/courts/hooks/useOwnerApplication.ts` — `useQuery` sobre `obtenerMiSolicitudDueno`, `enabled: rol === 'DUENO_CANCHA'` (D2 de design.md).
- [x] 2.2 `src/courts/hooks/useSubmitOwnerApplication.ts` — `useMutation` sobre `enviarSolicitudDueno`, invalida `useOwnerApplication` en éxito.
- [x] 2.3 `src/courts/hooks/useOwnerApplicationsAdmin.ts` — `useQuery` sobre `listarSolicitudesDueno(estado)`.
- [x] 2.4 `src/courts/hooks/useApproveOwnerApplication.ts`/`useRejectOwnerApplication.ts` — `useMutation`, invalidan la query de la lista admin en éxito (D3 de design.md).

## 3. Registro: paso 4 best-effort

- [x] 3.1 En `RegistroScreen.tsx`, tras el paso 3 (`actualizarPerfil.mutateAsync`), si `valores.rol === 'DUENO_CANCHA'`, llamar `enviarSolicitudDueno()` en su propio try/catch (D1 de design.md), sin usar el hook de mutación (no hay estado de UI que mostrar acá, mismo criterio que el paso 3 ya existente).

## 4. Panel del dueño

- [x] 4.1 Reescribir `MyCourtsScreen.tsx`: consultar `useOwnerApplication()` primero; bifurcar en 4 ramas (sin solicitud/`PENDIENTE`/`RECHAZADO`/`APROBADO`) según D2 de design.md; la rama `APROBADO` es el contenido actual sin cambios.
- [x] 4.2 Rama "sin solicitud": mensaje + botón que llama `useSubmitOwnerApplication`.
- [x] 4.3 Rama `PENDIENTE`: mensaje de espera, sin acceso al listado/registro.
- [x] 4.4 Rama `RECHAZADO`: mensaje + botón "Reenviar solicitud" (mismo `useSubmitOwnerApplication`).

## 5. Administración (ADMIN)

- [x] 5.1 Nueva pantalla `src/courts/CourtOwnerApplicationsAdminScreen.tsx`: `FlatList` sobre `useOwnerApplicationsAdmin('PENDIENTE')`, cada ítem con nombre/foto (`AppCard`) y botones Aprobar/Rechazar (D3 de design.md).
- [x] 5.2 Agregar `CourtOwnerApplicationsAdmin` a `ProfileStackParamList`/`ProfileStack.tsx`.
- [x] 5.3 Botón nuevo en `MyProfileScreen.tsx`, condicionado a `rol === 'ADMIN'`, mismo patrón que "Administrar suscripciones" (D4 de design.md).

## 6. Tests

- [x] 6.1 `RegistroScreen.test.tsx`: agregar caso donde `rol === 'DUENO_CANCHA'` dispara `enviarSolicitudDueno` tras el registro (extender el archivo existente).
- [x] 6.2 `MyCourtsScreen.test.tsx`: casos para las 4 ramas (sin solicitud, `PENDIENTE`, `RECHAZADO`, `APROBADO` — este último ya cubierto por los tests existentes, verificar que sigan pasando).
- [x] 6.3 Nuevo `CourtOwnerApplicationsAdminScreen.test.tsx`: lista solicitudes pendientes; aprobar/rechazar quita el ítem de la lista.

## 7. Verificación y housekeeping

- [x] 7.1 Correr `npx tsc --noEmit`, `npm run lint`, `npm test` — todos verdes. 307/307 tests.
- [x] 7.2 Registrar en la memoria del proyecto (`frontend_progress.md`) el resumen de este change una vez implementado.
