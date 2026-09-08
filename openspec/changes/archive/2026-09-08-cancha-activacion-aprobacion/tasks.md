## 1. Tipos y API

- [x] 1.1 Agregar `DiaSemana`, `HorarioAtencion`, `horarioAtencion` en `Court`/`CourtFormRequest`, `EstadoSolicitudActivacion`, `ActivationRequest`, `ActivationRequestListItem`, `ActivationRequestsPage` a `src/courts/api/types.ts`.
- [x] 1.2 Agregar a `src/courts/api/courtsApi.ts`: `enviarSolicitudActivacion(canchaId)`, `obtenerMiSolicitudActivacion(canchaId)`, `listarSolicitudesActivacion({estado,cursor,limit})`, `aprobarSolicitudActivacion(id)`, `rechazarSolicitudActivacion(id)`, `buscarCanchasPorNombre({nombre,cursor,limit})`.

## 2. Hooks

- [x] 2.1 `src/courts/hooks/useActivationRequest.ts` — `useQuery` sobre `obtenerMiSolicitudActivacion(canchaId)`, mismo criterio de 404-como-resultado-válido que `useOwnerApplication`.
- [x] 2.2 `src/courts/hooks/useSubmitActivationRequest.ts` — `useMutation` sobre `enviarSolicitudActivacion(canchaId)`, invalida la query de esa cancha en éxito.
- [x] 2.3 `src/courts/hooks/useActivationRequestsAdmin.ts` — `useQuery` sobre `listarSolicitudesActivacion({estado})`.
- [x] 2.4 `src/courts/hooks/useApproveActivationRequest.ts`/`useRejectActivationRequest.ts` — `useMutation`, invalidan la lista admin en éxito.
- [x] 2.5 `src/courts/hooks/useCourtsAdminSearch.ts` — `useQuery` sobre `buscarCanchasPorNombre({nombre})`, `enabled: nombre.trim().length > 0`.

## 3. Editor de horario de atención

- [x] 3.1 Nuevo `src/courts/components/HorarioAtencionEditor.tsx` (D2 de design.md): estado local por día de la semana (un rango por día), utilidades `horarioVacio`/`horarioDesdeLista`/`listaDesdeHorario`/`horarioTieneRangoInvalido`, y `ETIQUETAS_DIA_SEMANA` reutilizable para el detalle.
- [x] 3.2 Integrar el editor en `CourtFormScreen.tsx` (registro y edición), precargando desde `cancha.horarioAtencion` al editar, validando en `onSubmit` antes de llamar al backend.

## 4. Registro: mensaje de pendiente de activación

- [x] 4.1 `CourtFormScreen.tsx`: tras un registro exitoso (no edición), mostrar `AppModal` con "cancha creada, pendiente de activación" (D3 de design.md); `navigation.goBack()` ocurre al cerrar el modal. La edición conserva el `goBack()` inmediato.

## 5. Panel del dueño: solicitar activación

- [x] 5.1 `MyCourtsScreen.tsx`: subcomponente `AccionActivacion({canchaId})` (D1 de design.md) que reemplaza el botón directo de "activar" para canchas `INACTIVA` — bifurca en sin solicitud/`PENDIENTE`/`RECHAZADO` usando `useActivationRequest`/`useSubmitActivationRequest`. El botón "Desactivar" para canchas `ACTIVA` no cambia.

## 6. Detalle de cancha

- [x] 6.1 `CourtDetailScreen.tsx`: mostrar el horario de atención resuelto cuando `cancha.horarioAtencion` no está vacío.

## 7. Administración (ADMIN)

- [x] 7.1 Nueva pantalla `src/courts/CourtActivationRequestsAdminScreen.tsx` (D4 de design.md): calco de `CourtOwnerApplicationsAdminScreen` sobre `ActivationRequestListItem`.
- [x] 7.2 Nueva pantalla `src/courts/CourtsAdminSearchScreen.tsx` (D4 de design.md): campo de búsqueda por nombre + lista con activar/desactivar directo por `PATCH /courts/{id}/estado`.
- [x] 7.3 Agregar `CourtActivationRequestsAdmin`/`CourtsAdminSearch` a `ProfileStackParamList`/`ProfileStack.tsx`.
- [x] 7.4 Dos botones nuevos en `MyProfileScreen.tsx`, condicionados a `rol === 'ADMIN'` (D5 de design.md).

## 8. Tests

- [x] 8.1 `CourtFormScreen.test.tsx`: horario de atención (definir uno válido, rango inválido bloquea el envío), mensaje de "pendiente de activación" tras registrar; actualizar los payloads esperados existentes con `horarioAtencion: []`.
- [x] 8.2 `CourtDetailScreen.test.tsx`: horario de atención visible cuando está definido; fixture existente actualizado con `horarioAtencion: []`.
- [x] 8.3 `MyCourtsScreen.test.tsx`: cancha inactiva sin solicitud (botón "Solicitar activación"), con `PENDIENTE` ("En revisión" sin acción), con `RECHAZADO` ("Reenviar solicitud").
- [x] 8.4 Nuevo `CourtActivationRequestsAdminScreen.test.tsx`: lista solicitudes pendientes; aprobar/rechazar llama al endpoint correcto; error de red.
- [x] 8.5 Nuevo `CourtsAdminSearchScreen.test.tsx`: sin texto no consulta el backend; busca y muestra canchas de cualquier estado; activar/desactivar directo; sin resultados.
- [x] 8.6 `MyProfileScreen.test.tsx`: los dos botones nuevos aparecen solo con rol `ADMIN`.

## 9. Verificación y housekeeping

- [x] 9.1 Correr `npx tsc --noEmit`, `npm run lint`, `npm test` — todos verdes.
- [ ] 9.2 Registrar en la memoria del proyecto (`frontend_progress.md`) el resumen de este change una vez implementado.
