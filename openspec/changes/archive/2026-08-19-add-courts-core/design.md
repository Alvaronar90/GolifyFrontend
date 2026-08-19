## Context

`src/courts/index.ts` es un stub vacío. La tab "Canchas" de `MainTabs` hoy renderiza un
`PlaceholderScreen`. `players` ya resolvió el patrón de "stack anidado bajo una tab"
(`ProfileStack`) y "perfil ajeno reutilizable" (`PlayerProfileScreen`, navegable por `usuarioId`) —
este change los reutiliza en vez de reinventarlos. Ver proposal.md para el contrato de API completo
y el motivo de diferir medios de pago a `bookings`.

## Goals / Non-Goals

**Goals:**
- Un único punto de entrada por tab ("Canchas") que se bifurca por rol en vez de navegación
  separada por persona — igual de descubrible para ambos roles sin agregar una tab extra.
- Reutilizar el patrón de paginación por cursor de forma que `bookings` (que también pagina, p. ej.
  historial de reservas) pueda copiarlo sin reinventar.

**Non-Goals:**
- Medios de pago de cancha (ver proposal.md, diferido a `bookings`).
- Búsqueda por texto libre de nombre de cancha, mapa/geolocalización — no hay endpoint para eso.
- Optimistic UI en activar/desactivar — el estado mostrado solo cambia tras la confirmación `200`
  del servidor (ver Risks).

## Decisions

**D1 — Un solo `CourtsHomeScreen` que bifurca por rol, no dos rutas de tab distintas.**
`MainTabs` sigue teniendo una única tab "Canchas" apuntando a `CourtsStack`; su pantalla inicial
(`CourtsHomeScreen`) lee `useSessionStore((s) => s.sesion?.rol)` y renderiza `MyCourtsScreen` si es
`DUENO_CANCHA`, o `CourtsSearchScreen` en cualquier otro caso. Alternativa descartada: dos tabs
distintas condicionadas por rol — la tab "Canchas" ya existe en el scaffold con esa etiqueta única,
y bifurcar adentro evita reestructurar `MainTabs` por rol (que además complica los tests de
`RootNavigator`, que hoy no varían por rol).

**D2 — `CourtsStack` (native stack) anidado bajo la tab, mismo patrón que `ProfileStack`.**
Rutas: `CourtsHome` (bifurca por rol, D1), `CourtDetail` (`canchaId`, usada desde la búsqueda),
`CourtForm` (`canchaId?` — `undefined` = registrar, presente = editar, usada desde el panel del
dueño). Un único `CourtForm` parametrizado en vez de dos pantallas (`RegisterCourt`/`EditCourt`)
porque el formulario y sus validaciones son idénticos entre registrar y editar (mismo contrato de
`POST`/`PUT`); solo cambia el estado inicial y el endpoint invocado.

**D3 — Paginación por cursor con `useInfiniteQuery`, expuesta como "cargar más" explícito.**
`useCourtsSearch(ciudad)` usa `useInfiniteQuery` de TanStack Query (`getNextPageParam` lee
`nextCursor`); el componente decide cuándo pedir la próxima página con un botón, no con un listener
de scroll — más simple de testear y evita cargas accidentales en listas cortas. `usePlayerById` de
`players` no necesitó este patrón (no pagina); este es el primer hook de la app que sí, y queda como
referencia para `bookings`/`matches` cuando paginen historial.

**D4 — Catálogo de ciudad/departamento como constante local, no un endpoint.**
El backend no expone un endpoint de catálogo (confirmado en el design.md de `add-courts-core`: es
una constante de código del lado servidor). El frontend espeja eso con una constante
`CIUDADES_DISPONIBLES = [{ ciudad: 'Pasto', departamento: 'Nariño' }]` en `src/courts/`, usada tanto
por el selector de búsqueda como por el de registro/edición. Cuando el backend promueva el catálogo
a un endpoint (riesgo documentado en su propio design.md), este único archivo es el que cambia.

**D5 — Activar/desactivar invalida la query de `['courts', 'mine']`, no actualiza la cache a mano.**
Mismo criterio que D3 de `add-players-core` (la subida de foto): una sola pantalla consume ese dato
hoy, así que el round-trip de un refetch tras `onSuccess` es preferible a mantener dos lugares
sincronizados. El estado mostrado no cambia hasta que ese refetch confirma el nuevo valor (Non-Goal:
sin optimistic UI), evitando mostrar un estado que después el servidor contradiga.

**Manejo de estado:** TanStack Query para todo el estado de servidor (búsqueda paginada, detalle,
canchas propias, mutaciones de registro/edición/estado), sin agregar nada a `sessionStore` — el
único dato de sesión que este change lee es `sesion?.rol` (D1), ya existente. El punto de
integración con el backend es exclusivamente `apiFetch`, sin extenderlo (a diferencia de
`add-players-core`, este change no sube archivos).

## Risks / Trade-offs

- [Sin optimistic UI en activar/desactivar (D5) se siente con un delay perceptible en redes lentas]
  → aceptable para un MVP: el botón muestra su propio estado de carga (`isPending`) mientras
  espera, así el usuario ve que la acción está en curso sin necesidad de que el estado cambie de
  inmediato.
- [D1 acopla `CourtsHomeScreen` a `sessionStore` en vez de recibir el rol por prop] → coherente con
  cómo `RootNavigator` ya lee `sessionStore` directamente para decidir qué shell mostrar; no es un
  patrón nuevo en la app.
- [El catálogo de ciudad/departamento (D4) queda hardcodeado en dos selectores] → mismo archivo
  fuente (`CIUDADES_DISPONIBLES`) importado por ambos, no duplicado; alcance documentado en
  proposal.md como limitación conocida del backend, no del frontend.
