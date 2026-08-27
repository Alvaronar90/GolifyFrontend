## Why

El backend (change hermano `integrate-courts-locations-catalog`, ya archivado en `F:\Golify\BackendGolify\openspec\changes\archive\2026-08-26-integrate-courts-locations-catalog\`) reemplazó la ubicación de una cancha de `ciudad`/`departamento` texto libre (limitada a un único par hardcodeado, Pasto/Nariño) por `departamentoId`/`municipioId` del catálogo real de `locations`. El frontend sigue mandando el contrato viejo (`src/courts/catalog.ts`), así que registrar/editar/buscar canchas está roto contra el backend actual.

## Contrato de Backend consumido

Change-id backend: `integrate-courts-locations-catalog` (archivado 2026-08-26). Del `## Contrato de API` de su `design.md`:

- `POST /courts` y `PUT /courts/{id}` reciben `{ nombre, descripcion?, direccion, departamentoId: number, municipioId: number }` en vez de `ciudad`/`departamento` (String). `400` si faltan, si el departamento no existe, si el municipio no existe, o si el municipio no pertenece a ese departamento (mensaje distinto por causa, una sola excepción parametrizada).
- `CanchaResponse` trae `departamentoId` (Integer), `departamentoNombre` (String), `municipioId` (Integer), `municipioNombre` (String) en vez de `ciudad`/`departamento` (String). Resto de campos sin cambios (`duenoUsuarioId`/`duenoNombre`/`duenoFotoUrl` intactos).
- `GET /courts` filtra por `?municipioId=2874` (Integer, obligatorio) en vez de `?ciudad=Pasto` (String, obligatorio). `400` si falta.
- BREAKING aceptado por el backend (plataforma no lanzada a producción).

## What Changes

- `src/courts/catalog.ts` (`CIUDADES_DISPONIBLES`, mapa estático de un único par ciudad/departamento) se elimina por completo.
- `src/courts/api/types.ts`: `Court`/`CourtFormRequest` reemplazan `ciudad`/`departamento` (string) por `departamentoId`/`municipioId` (number) en el request, y `departamentoId`/`departamentoNombre`/`municipioId`/`municipioNombre` en la respuesta. **BREAKING** (espejo del contrato de backend).
- `src/courts/api/courtsApi.ts`: `buscarCanchas` cambia su parámetro de `ciudad: string` a `municipioId: number`.
- `src/courts/hooks/useCourtsSearch.ts`: parámetro y `queryKey` cambian de `ciudad` a `municipioId`.
- `src/courts/CourtFormScreen.tsx`: el selector de ciudad (`SegmentedButtons` sobre `CIUDADES_DISPONIBLES`) se reemplaza por el componente ya existente `UbicacionSelect` (mismo patrón de integración ya usado en `RegistroScreen`), tanto para registrar como para editar.
- `src/courts/CourtsSearchScreen.tsx`: mismo reemplazo, para filtrar la búsqueda por `municipioId`.
- `src/courts/CourtDetailScreen.tsx`: muestra `municipioNombre`/`departamentoNombre` en vez de `ciudad`/`departamento`.
- Tests de los cuatro archivos anteriores (y `MyCourtsScreen.test.tsx` si construye fixtures de `Court`) actualizados a los nuevos campos y mocks de `useDepartamentos`/`useMunicipios`.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `courts`: los requirements de registro, edición y búsqueda de cancha pasan de ubicación texto libre (`ciudad`/`departamento`) a ubicación estructurada (`departamentoId`/`municipioId` del catálogo real de `locations`).

## Impact

- Afecta solo el módulo `courts` del frontend (formulario de registro/edición, búsqueda, detalle). No afecta `teams`/`tournaments` (siguen con `ciudad`/`departamento` texto libre en su propio contrato de backend, sin cambios).
- Reutiliza `src/locations/components/UbicacionSelect.tsx` y sus hooks (`useDepartamentos`/`useMunicipios`) tal cual, sin modificarlos — ya existen y funcionan (usados hoy en `RegistroScreen`/`MyProfileScreen`).
