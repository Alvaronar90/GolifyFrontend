## 1. API y hook

- [x] 1.1 `listarCanchasPorEstado`: parámetros opcionales `departamentoId`/`municipioId`.
- [x] 1.2 `useCourtsByStatus(estado, nombre, ubicacion, { enabled })`: la ubicación entra en la
      `queryKey` (prefijo `['courts', 'admin']` intacto para las invalidaciones existentes).

## 2. Pantalla

- [x] 2.1 `CourtsAdminSearchScreen`: sección "Ubicación" con `UbicacionSelect permitirTodos` +
      `useUbicacionFiltro`, compartida por ambas secciones; estado de carga hasta resolver el perfil.
- [x] 2.2 Botón `IconButton` junto al título de cada sección (`<prefijo>-contraer`, chevron
      arriba/abajo, `accessibilityLabel` y `accessibilityState.expanded`) que oculta/muestra el
      filtro de nombre y la lista.

## 3. Tests

- [x] 3.1 Preselección desde el perfil en ambas secciones, sin consulta previa sin ubicación.
- [x] 3.2 Cambiar el departamento vuelve a consultar ambas secciones.
- [x] 3.3 Contraer/expandir una sección sin afectar la otra.
- [x] 3.4 `src/courts` en verde (58 tests).
