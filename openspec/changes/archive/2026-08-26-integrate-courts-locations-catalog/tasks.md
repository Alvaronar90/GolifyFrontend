## 1. Tipos y API

- [x] 1.1 `src/courts/api/types.ts`: `CourtFormRequest` reemplaza `ciudad`/`departamento` (string) por `departamentoId`/`municipioId` (number); `Court` reemplaza `ciudad`/`departamento` por `departamentoId`, `departamentoNombre`, `municipioId`, `municipioNombre`.
- [x] 1.2 `src/courts/api/courtsApi.ts`: `buscarCanchas` cambia su parámetro de `ciudad: string` a `municipioId: number`, serializado en `URLSearchParams`.
- [x] 1.3 Eliminar `src/courts/catalog.ts` por completo.
- [x] 1.4 (Hallazgo durante implementación, no previsto en el diseño original) `TeamFormScreen.tsx`/`TeamsSearchScreen.tsx`/`TournamentFormScreen.tsx`/`TournamentsSearchScreen.tsx` importaban `CIUDADES_DISPONIBLES` desde `../courts/catalog` para su propio selector de ciudad de texto libre (contrato de backend de `teams`/`tournaments` sin cambios, fuera de alcance) — reubicado el mismo contenido a `src/shared/catalog.ts` (solo relocación de import, sin cambio de comportamiento) y actualizados los 4 imports.

## 2. Hooks

- [x] 2.1 `src/courts/hooks/useCourtsSearch.ts`: parámetro y `queryKey` cambian de `ciudad: string` a `municipioId: number | null`, `enabled: municipioId != null`.

## 3. Pantallas

- [x] 3.1 `CourtFormScreen.tsx`: reemplazar el campo `ciudad`/`SegmentedButtons` sobre `CIUDADES_DISPONIBLES` por `departamentoId`/`municipioId` integrados vía `UbicacionSelect` con `useWatch`+`setValue` (mismo patrón que `RegistroScreen.tsx`); el `reset()` de precarga al editar puebla `departamentoId`/`municipioId` desde la cancha existente; el `onSubmit` envía `departamentoId`/`municipioId` directamente (sin buscar una "opción" en un catálogo local).
- [x] 3.2 `CourtsSearchScreen.tsx`: reemplazar el `useState(ciudad)`/`SegmentedButtons` por `UbicacionSelect` con estado `{ departamentoId, municipioId }`; pasar `municipioId` a `useCourtsSearch`; resolver el nombre del municipio para el mensaje de estado vacío vía `useMunicipios(departamentoId)` (D2 de design.md); no disparar la búsqueda hasta tener `municipioId`.
- [x] 3.3 `CourtDetailScreen.tsx`: reemplazar `{cancha.ciudad}, {cancha.departamento}` por `{cancha.municipioNombre}, {cancha.departamentoNombre}`.

## 4. Tests

- [x] 4.1 `CourtFormScreen.test.tsx`: actualizar fixtures de `Court`/`CourtFormRequest` a los nuevos campos; mockear `useDepartamentos`/`useMunicipios` (mismo patrón que `RegistroScreen.test.tsx`); actualizar aserciones sobre el payload enviado y sobre la precarga al editar.
- [x] 4.2 `CourtsSearchScreen.test.tsx`: mismo ajuste de mocks; actualizar aserciones sobre el query string (`municipioId` en vez de `ciudad`) y el mensaje de estado vacío.
- [x] 4.3 `CourtDetailScreen.test.tsx`: actualizar fixture de `Court` y la aserción del texto de ubicación mostrado.
- [x] 4.4 Revisar `MyCourtsScreen.test.tsx` y cualquier otro fixture de `Court` en el árbol de tests de `courts` (`CourtOwnerApplicationsAdminScreen.test.tsx`, `CourtsHomeScreen.test.tsx`) por si construyen un `Court` con `ciudad`/`departamento`; corregir los que lo hagan. (Grep confirmado: solo `MyCourtsScreen.test.tsx` lo tenía, corregido; ningún fixture de `Court` fuera de `courts` en todo el repo, verificado por `duenoUsuarioId` como marcador.)

## 5. Verificación y housekeeping

- [x] 5.1 Correr `tsc --noEmit`, lint, y la suite completa de tests — verde. `tsc`/lint limpios; suite completa 307/308 verde. El único fallo (`RootNavigator.test.tsx` › "la campana de notificaciones..." ) es preexistente y no relacionado (confirmado en aislamiento, y su diff pertenece enteramente al change ya archivado `add-password-recovery-and-welcome-email` — nada de `courts`/`locations` en su causa), fuera de alcance de este change.
- [x] 5.2 Sincronizar specs: `openspec/specs/courts/spec.md` recibe el rename + los requirements `MODIFIED` de este change tras archivar.
- [x] 5.3 Registrar en la memoria del proyecto (`frontend_progress.md`) el resumen de este change una vez implementado.
