## Context

`src/courts/catalog.ts` exporta `CIUDADES_DISPONIBLES: OpcionCiudad[]` (un único par `{ ciudad: 'Pasto', departamento: 'Nariño' }`), consumido por `CourtFormScreen.tsx` (`SegmentedButtons` sobre ese catálogo, campo `ciudad: string` del form) y `CourtsSearchScreen.tsx` (mismo patrón, estado local `ciudad`). `Court`/`CourtFormRequest` (`src/courts/api/types.ts`) tienen `ciudad`/`departamento` como `string`. `useCourtsSearch(ciudad: string)` filtra por ese string. Ver proposal.md - Contrato de Backend consumido para la forma nueva exacta.

`src/locations/components/UbicacionSelect.tsx` ya existe y resuelve exactamente este problema para `players` (usado en `RegistroScreen.tsx`/`MyProfileScreen.tsx`): un `value: { departamentoId: number | null; municipioId: number | null }` + `onChange`, con sus propios estados de carga/error/reintentar ya resueltos internamente vía `useDepartamentos()`/`useMunicipios(departamentoId)` (TanStack Query). No es un `Controller` de react-hook-form directo — `RegistroScreen.tsx` lo integra con `useWatch` (leer) + `setValue` (escribir), patrón a replicar aquí.

## Goals / Non-Goals

**Goals:**
- `courts` deja de depender de `catalog.ts` y usa el mismo componente/hooks de ubicación que `players` ya usa en producción.
- Mismo patrón de integración exacto que `RegistroScreen.tsx` (`useWatch`+`setValue`), para no introducir un segundo criterio de "cómo se integra `UbicacionSelect` con un formulario" en el mismo repo.

**Non-Goals:**
- Modificar `UbicacionSelect`/`useDepartamentos`/`useMunicipios` — ya existen completos y no necesitan cambios para este caso de uso.
- Cualquier ajuste a `teams`/`tournaments` (su contrato de backend de ubicación no cambió).

## Decisions

### D1 — Estado de manejo: TanStack Query (ya establecido) + react-hook-form con `useWatch`/`setValue` para `UbicacionSelect`
Mismo patrón que `RegistroScreen.tsx`: `departamentoId`/`municipioId` viven como campos del form de `useForm<FormValues>`, leídos con `useWatch({ control, name: ... })` y escritos con `setValue(...)` dentro del `onChange` de `UbicacionSelect` — no un `Controller`, porque el componente no expone `onBlur`/`ref` compatibles con esa API. El punto de integración con el cliente HTTP es el ya existente `apiFetch` vía `courtsApi.ts` — sin cambios en esa capa, solo en la forma del payload/query string que arma cada función.

### D2 — `CourtsSearchScreen` resuelve el nombre del municipio para el mensaje de "sin resultados" con un lookup local, no un campo nuevo del backend
`GET /courts` no devuelve el nombre del municipio buscado (solo filtra). El mensaje "No hay canchas activas en {municipio} todavía" ya existía con `ciudad` (un string que la propia pantalla tenía en su estado). Con `municipioId` (solo un número), se resuelve el nombre reusando `useMunicipios(departamentoId)` en la propia pantalla (mismo hook que usa `UbicacionSelect` internamente — TanStack Query cachea por `queryKey`, así que no duplica la petición de red) y buscando `.find(m => m.id === municipioId)?.descripcion`. Alternativa descartada: pedirle a `UbicacionSelect` que exponga el nombre resuelto vía una prop nueva (`onChange` con nombre además de id) — se descarta porque ensuciaría el contrato del componente reutilizado por `players` para un caso de uso que solo `courts` necesita.

### D3 — `Court`/`CourtFormRequest`: espejo directo del contrato HTTP, sin capa de traducción
`departamentoId`/`municipioId` (`CourtFormRequest`) y `departamentoId`/`departamentoNombre`/`municipioId`/`municipioNombre` (`Court`) — mismo criterio que el resto de DTOs del repo (p. ej. `src/players/api/types.ts`).

### D4 — (Hallazgo real durante `/opsx:apply`, no previsto al proponer) `CIUDADES_DISPONIBLES` se reubica a `src/shared/catalog.ts`, no se elimina
`teams`/`tournaments` también importaban `CIUDADES_DISPONIBLES` desde `courts/catalog.ts` para su propio selector de ciudad de texto libre — su contrato de backend no cambió (siguen con `ciudad`/`departamento` string), así que perder ese catálogo habría roto la compilación de dos módulos fuera de alcance. Se movió el mismo contenido, sin cambios, a `src/shared/catalog.ts` (ubicación neutral, ya no bajo `courts/`) y se actualizaron sus 4 imports. Es una relocación de import, no un cambio de comportamiento — no afecta ningún requirement de `teams`/`tournaments`.

## Risks / Trade-offs

- **[Riesgo] `CourtFormScreen.test.tsx`/`CourtsSearchScreen.test.tsx` que mockean `CIUDADES_DISPONIBLES` quedan rotos.** → Se actualizan como parte de este change (mismo patrón ya usado en `RegistroScreen.test.tsx` para mockear `useDepartamentos`/`useMunicipios`).
- **[Trade-off] La búsqueda ya no tiene una ciudad "por defecto" preseleccionada** (antes `CIUDADES_DISPONIBLES[0]`, hoy no hay ningún municipio válido hasta que el usuario elige departamento). → Aceptado: mismo comportamiento inicial ya validado en `UbicacionSelect` dentro de `RegistroScreen` (ambos selects vacíos hasta que el usuario interactúa); la pantalla de búsqueda simplemente no dispara `GET /courts` hasta tener `municipioId`.
