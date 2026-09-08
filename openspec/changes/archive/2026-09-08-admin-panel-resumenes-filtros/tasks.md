## 1. Módulo `admin` — tipos y API

- [x] 1.1 Crear `src/admin/api/types.ts`: `AdminPlayersSummary`, `AdminCourtsSummary`,
      `AdminTeamItem`/`AdminTeamsPage`, `AdminMatchItem`/`AdminMatchesPage`,
      `AdminTournamentItem`/`AdminTournamentsPage` (campos exactos del contrato de `proposal.md`).
- [x] 1.2 Crear `src/admin/api/adminApi.ts`: `obtenerResumenJugadores`, `obtenerResumenCanchas`,
      `buscarEquiposAdmin`, `buscarEncuentrosAdmin`, `buscarTorneosAdmin` (todas vía `apiFetch`,
      mismo patrón que `courtsApi.ts`).

## 2. Módulo `admin` — hooks

- [x] 2.1 `useAdminPlayersSummary`/`useAdminCourtsSummary` (`useQuery`, sin parámetros).
- [x] 2.2 `useAdminTeamsSearch(filtros)`, `useAdminMatchesSearch(filtros)`,
      `useAdminTournamentsSearch(filtros)` (`useInfiniteQuery`, mismo patrón que
      `useTeamsSearch.ts`).

## 3. Pantallas

- [x] 3.1 `AdminTeamsScreen.tsx`: filtros nombre/integrantesMin/integrantesMax/capitanEstado,
      listado paginado con "Cargar más", estados de carga/error/vacío.
- [x] 3.2 `AdminMatchesScreen.tsx`: filtros fecha/horaDesde/horaHasta, listado paginado, estados de
      carga/error/vacío.
- [x] 3.3 `AdminTournamentsScreen.tsx`: filtros nombre/organizador/estado, listado paginado, estados
      de carga/error/vacío.

## 4. Integración en perfil y navegación

- [x] 4.1 `MyProfileScreen.tsx`: agregar, solo para `rol === 'ADMIN'`, los dos paneles de resumen en
      línea (jugadores y canchas) con sus propios estados de carga/error.
- [x] 4.2 `MyProfileScreen.tsx`: agregar, solo para `rol === 'ADMIN'`, tres botones nuevos que
      naveguen a `AdminTeams`/`AdminMatches`/`AdminTournaments`.
- [x] 4.3 `ProfileStack.tsx`: registrar las tres rutas nuevas (`headerShown: true`, título acorde).

## 5. Pruebas

- [x] 5.1 Test de `MyProfileScreen`: con rol `ADMIN`, se muestran los resúmenes y los tres botones
      nuevos; con otro rol, no se muestran.
- [x] 5.2 Test de cada pantalla de listado: sin filtros muestra resultados; con un filtro aplicado
      filtra correctamente (mock de la respuesta); estado de error con reintento; "Cargar más" pide
      la siguiente página.
- [x] 5.3 Correr la suite completa (`npm test`) y confirmar que no hay regresiones.

## 6. Documentación

- [ ] 6.1 Confirmar que `docs/casosdeuso.md` (repo backend) queda marcable como cubierto para
      CU-03, CU-04, CU-05 y CU-06 una vez este change quede archivado.
