## 1. Tipos y API

- [x] 1.1 Agregar `CategoriaEquipo`, `categoria`/`escudoUrl` en `Team`, `categoria` obligatoria en `TeamFormRequest` a `src/teams/api/types.ts`.
- [x] 1.2 Extender `src/teams/api/teamsApi.ts`: `buscarEquipos` gana `departamento`/`categoria`/`nombre`; nueva `subirEscudoEquipo(id, archivo)` (multipart, mismo patrón que `subirFotoPerfil` de `players`).

## 2. Hooks

- [x] 2.1 `useTeamsSearch` pasa a recibir un objeto de filtros (`ciudad`, `departamento`, `categoria`, `nombre`) en vez de solo `ciudad`.
- [x] 2.2 Nuevo `useUploadTeamCrest(id)` — `useMutation` sobre `subirEscudoEquipo`, invalida `['teams', id]` y `['teams','mine']`.

## 3. Creación y edición de equipo

- [x] 3.1 `TeamFormScreen.tsx`: agregar `SegmentedButtons` de `categoria` (D3 de design.md, mismo patrón que ciudad), incluirla en el payload de crear/editar, precargarla al editar.

## 4. Búsqueda y bifurcación por rol

- [x] 4.1 `TeamsSearchScreen.tsx`: agregar filtro de `categoria` (`SegmentedButtons`) y campo de búsqueda por `nombre`; mostrar el escudo de cada resultado.
- [x] 4.2 Nueva `TeamsHomeScreen.tsx` (D1 de design.md): bifurca por rol, `JUGADOR_BASICO` → `MyTeamsScreen`, cualquier otro rol → `TeamsSearchScreen`.
- [x] 4.3 `TeamsStack.tsx`: la ruta `TeamsHome` pasa a apuntar a `TeamsHomeScreen` en vez de `TeamsSearchScreen` directo.

## 5. Escudo del equipo

- [x] 5.1 `TeamDetailScreen.tsx`: mostrar el escudo (o ícono por defecto) junto al nombre; mostrar la categoría; acción "Cambiar escudo" solo para el capitán de un equipo `ACTIVO` (D2 de design.md, mismo flujo que `elegirYSubirFoto` de `MyProfileScreen`).
- [x] 5.2 `MyTeamsScreen.tsx`: mostrar el escudo de cada equipo propio (o ícono por defecto) en la tarjeta.

## 6. Tests

- [x] 6.1 `TeamFormScreen.test.tsx`: incluir `categoria` en los payloads esperados existentes; nuevo caso eligiendo una categoría distinta a la de por defecto.
- [x] 6.2 `TeamsSearchScreen.test.tsx`: nuevos casos para el filtro de categoría y la búsqueda por nombre.
- [x] 6.3 `TeamDetailScreen.test.tsx`: categoría visible; el capitán ve "Cambiar escudo" y un miembro no; subida exitosa; formato no soportado.
- [x] 6.4 `MyTeamsScreen.test.tsx`: fixture actualizado con `categoria`/`escudoUrl`.

## 7. Verificación y housekeeping

- [x] 7.1 Correr `npx tsc --noEmit`, `npm run lint`, `npm test` — todos verdes.
- [ ] 7.2 Registrar en la memoria del proyecto el resumen de este change una vez implementado.
