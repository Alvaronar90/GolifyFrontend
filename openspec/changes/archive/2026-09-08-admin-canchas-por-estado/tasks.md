## 1. API y hooks

- [x] 1.1 `courts/api/courtsApi.ts`: nueva `listarCanchasPorEstado({ estado, nombre, cursor, limit })`
      → `GET /courts?estado=&nombre=&cursor=&limit=`.
- [x] 1.2 Nuevo `courts/hooks/useCourtsByStatus.ts`: `useInfiniteQuery` parametrizado por
      `(estado, nombre)`, mismo patrón que `useCourtsSearch`.
- [x] 1.3 `courts/hooks/useUpdateCourtStatus.ts`: invalidar `['courts']` (prefijo) en vez de
      `['courts', 'mine']`.
- [x] 1.4 Eliminar `courts/hooks/useCourtsAdminSearch.ts` (reemplazado por 1.2) y
      `courtsApi.buscarCanchasPorNombre` si queda sin otros usos.

## 2. Pantalla

- [x] 2.1 `CourtsAdminSearchScreen.tsx`: reestructurar en dos secciones ("Canchas activas" /
      "Canchas inactivas"), cada una con campo de nombre opcional, lista paginada con "Cargar más",
      y la acción correspondiente (desactivar/activar) por sección (design.md Decision #3).

## 3. Pruebas

- [x] 3.1 `CourtsAdminSearchScreen.test.tsx`: reescribir para las dos secciones — listado sin
      nombre, filtro de nombre por sección (no cruza a la otra), activar/desactivar refresca la
      lista correcta, "Cargar más" por sección, estado vacío por sección.
- [x] 3.2 `CourtsHomeScreen.test.tsx`: actualizar el testID esperado para rol `ADMIN` (la pantalla
      ya no exige nombre para mostrar contenido).
- [x] 3.3 Correr `npx tsc --noEmit` y la suite completa (`npm test`); confirmar cero regresiones.
      (`tsc` limpio; 386/387 — único fallo el flake preexistente de `RootNavigator.test.tsx`.)

## 4. Documentación

- [ ] 4.1 Confirmar que `docs/casosdeuso.md` (repo backend) CU-02 queda cubierto una vez este change
      quede archivado.
