## Context

Ver `proposal.md - Why` y `- Contrato de Backend consumido`. Estado actual relevante:
- `useCourtsAdminSearch(nombre)` (`useQuery`, no `useInfiniteQuery`) solo llama
  `GET /courts?nombre=`, `enabled: nombre.trim().length > 0` — no hay listado sin nombre, ni
  paginación en la UI.
- `useUpdateCourtStatus(id)` invalida `['courts', 'mine']` únicamente — por eso el toggle
  activar/desactivar del panel admin no refresca ninguna lista admin (bug real, confirmado
  leyendo el hook).
- `useCourtsSearch(municipioId)` ya es el precedente de `useInfiniteQuery` + "Cargar más" a seguir.

## Goals / Non-Goals

**Goals:**
- Dos secciones independientes (activas/inactivas), cada una con su propio filtro de nombre,
  paginación por cursor y "Cargar más" — mismo patrón que `useCourtsSearch`/`CourtsSearchScreen`.
- Activar/desactivar refresca la lista correcta (arregla el bug de invalidación).

**Non-Goals:**
- No se agrega un buscador unificado (una sola lista con toggle de estado como filtro) — el
  usuario pidió explícitamente dos secciones separadas.
- No se cambia nada del flujo de creación de canchas ni del modal "pendiente de activación" — ya
  correcto (ver proposal.md).

## Decisions

**1. Un solo hook parametrizado `useCourtsByStatus(estado, nombre)` en vez de dos hooks separados
(`useActiveCourtsAdmin`/`useInactiveCourtsAdmin`).** Misma lógica de query, distinto `estado` fijo
por sección — un hook parametrizado evita duplicar la definición de `useInfiniteQuery` dos veces;
la pantalla lo invoca dos veces con `estado` distinto (`'ACTIVA'`/`'INACTIVA'`), cada invocación
mantiene su propio estado de React Query por tener un `queryKey` distinto (`['courts', 'admin',
estado, nombre]`).

**2. `useUpdateCourtStatus` invalida `['courts']` (prefijo) en vez de `['courts', 'mine']`.**
TanStack Query invalida por coincidencia de prefijo — `['courts']` alcanza tanto a `['courts',
'mine']` como a `['courts', 'admin', 'ACTIVA', ...]`/`['courts', 'admin', 'INACTIVA', ...]` sin
necesidad de listar cada combinación de query key a mano ni de acoplar el hook a saber qué pantallas
lo consumen.

**3. Cada card conoce su propia acción por la sección en la que está, no por leer `court.estado`.**
`CourtsAdminSection` recibe una prop `accion: 'activar' | 'desactivar'` en vez de que cada card
decida el label mirando `court.estado === 'ACTIVA'` — dentro de la sección de activas todas las
cards son `ACTIVA` por construcción de la query, así que es redundante repetir ese chequeo por card
y más simple pasar la acción una sola vez desde la pantalla.

## Risks / Trade-offs

- **[Riesgo] Invalidar `['courts']` completo refresca más queries de las estrictamente necesarias
  (por ejemplo la búsqueda pública de jugador, si estuviera montada).** → Aceptado: el volumen de
  canchas es bajo, un refetch de más no es perceptible, y es el único cambio que arregla el bug real
  sin tener que enumerar cada query key consumidora del estado de una cancha.
