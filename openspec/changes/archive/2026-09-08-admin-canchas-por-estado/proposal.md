## Why

El panel de administración de canchas (`CourtsAdminSearchScreen`, ya movida a la tab "Canchas" para
rol `ADMIN`) exige escribir un nombre antes de mostrar cualquier resultado, y sus botones
activar/desactivar no reflejan el cambio en la lista (el hook que invalida cachés solo invalida la
lista de "mis canchas" del dueño, no la búsqueda administrativa). El backend ya archivó
`admin-canchas-por-estado`, que agrega un filtro `estado` a `GET /courts` para admin. El panel se
reestructura en dos secciones (activas/inactivas) con nombre como filtro opcional dentro de cada
una, y se corrige la invalidación de caché para que los botones reflejen el cambio real.

## Contrato de Backend consumido

Cita textual de `## Contrato de API` en el `design.md` archivado del backend
(`openspec/changes/archive/2026-09-08-admin-canchas-por-estado/design.md`, mismo change-id):

> `GET /courts` gana un parámetro opcional adicional:
> - `estado` (`ACTIVA`|`INACTIVA`, opcional) — solo tiene efecto para `ADMIN`; para cualquier otro
>   rol se ignora silenciosamente (mismo criterio que `nombre` hoy).
>
> Combinaciones para `ADMIN`:
> - `estado` solo → todas las canchas de ese estado, cualquier nombre.
> - `nombre` solo → sin cambios (ya existía).
> - `estado` + `nombre` → intersección (AND).
> - ninguno de los dos, sin `municipioId` → `400` (sin cambios).
>
> Respuesta sin cambios de forma: `PaginaCanchas`/`CanchaPageResponse` (`items`, `nextCursor`).

## What Changes

- `CourtsAdminSearchScreen.tsx` se reestructura en dos secciones: "Canchas activas"
  (`GET /courts?estado=ACTIVA`) y "Canchas inactivas" (`GET /courts?estado=INACTIVA`), cada una con
  un campo de nombre opcional que agrega `&nombre=` a su propia consulta, paginación por cursor con
  "Cargar más" (mismo patrón que el resto del repo).
- Cada card muestra la acción correspondiente a su sección: "Desactivar" en activas, "Activar" en
  inactivas — no ambos botones condicionales en la misma card.
- **Corrección de bug**: `useUpdateCourtStatus` solo invalidaba `['courts', 'mine']` — por eso
  activar/desactivar desde el panel admin no reflejaba el cambio (el PATCH sí llegaba al backend,
  pero ninguna lista admin se refrescaba). Pasa a invalidar el prefijo `['courts']` completo, que
  cubre `mine` y las dos nuevas queries de sección.
- Sin cambios en el flujo de creación de canchas: el backend ya crea toda cancha nueva como
  `INACTIVA` por defecto (verificado en `Cancha.java`, `estado = EstadoCancha.INACTIVA`); el
  frontend ya refleja esto correctamente desde `cancha-activacion-aprobacion` (modal "pendiente de
  activación" tras registrar) — sin trabajo pendiente de este lado, se deja documentado acá para
  cerrar la duda planteada por el usuario.

## Capabilities

### Modified Capabilities
- `courts`: la búsqueda administrativa por nombre se reestructura en dos secciones por estado, con
  nombre como filtro opcional dentro de cada una.

## Impact

- `src/courts/api/courtsApi.ts`: nueva `listarCanchasPorEstado({estado, nombre, cursor, limit})`.
- `src/courts/hooks/useCourtsAdminSearch.ts`: reemplazado por un hook parametrizado por `estado`
  (o dos hooks, uno por sección — ver design.md).
- `src/courts/hooks/useUpdateCourtStatus.ts`: invalidación corregida.
- `src/courts/CourtsAdminSearchScreen.tsx`: reestructurada en dos secciones.
- Tests de los archivos de arriba, más `CourtsHomeScreen.test.tsx` (testIDs de la nueva pantalla).
