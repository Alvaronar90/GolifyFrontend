## Context

Ver `proposal.md - Why` y `- Contrato de Backend consumido`. Estado actual relevante:
- `MyProfileScreen.tsx` ya bifurca contenido por rol con `rol === 'ADMIN'` (botones de
  suscripciones, solicitudes de dueño, solicitudes de activación, buscar canchas). Este change
  extiende ese mismo patrón, no lo reemplaza.
- `ProfileStack.tsx` ya registra pantallas admin-only (`SubscriptionsAdmin`,
  `CourtOwnerApplicationsAdmin`, `CourtActivationRequestsAdmin`, `CourtsAdminSearch`) navegadas
  desde botones condicionados por rol en `MyProfileScreen`.
- El manejo de estado de servidor en todo el repo es TanStack Query (`useQuery`/`useInfiniteQuery`),
  con `apiFetch` (`shared/api/httpClient.ts`) como único punto de integración HTTP — ver
  `src/courts/api/courtsApi.ts`/`src/teams/hooks/useTeamsSearch.ts` como plantilla exacta ya usada
  para paginación por cursor con "Cargar más".

## Goals / Non-Goals

**Goals:**
- Reusar exactamente los mismos patrones ya establecidos (hook `useQuery` para los dos resúmenes,
  `useInfiniteQuery` + `apiFetch` para los tres listados) — cero abstracciones nuevas de manejo de
  estado ni de red.
- Los tres listados son pantallas nuevas dentro de `ProfileStack`, navegadas únicamente desde
  botones condicionados a `rol === 'ADMIN'` en `MyProfileScreen`.

**Non-Goals:**
- No se toca ninguna pantalla de búsqueda pública existente (`TeamsSearchScreen`,
  `MatchesSearchScreen`, `TournamentsSearchScreen`) — los admin-only son módulos y pantallas
  separados.
- No se implementa exportación de reportes ni gráficos — los resúmenes son texto simple (total +
  desglose), igual que pide el CU.
- No se agrega un layout de "perfil de administrador" visualmente distinto al de los demás roles
  más allá de lo que ya hace `MyProfileScreen` (bifurcación condicional) — separar en un componente
  de perfil completamente distinto sería una reestructuración de navegación no pedida por ningún
  otro requirement ni por el CU, que solo exige que el *contenido* sea distinto.

## Decisions

**1. Módulo nuevo `src/admin/` en vez de repartir las pantallas en `teams`/`matches`/`tournaments`.**
Aunque cada listado consume un endpoint "hermano" de un módulo existente, la data shape
(`AdminTeamItem`, `AdminMatchItem`, `AdminTournamentItem`) y las reglas de acceso (`ADMIN`
únicamente) son suficientemente distintas de los tipos ya existentes en esos módulos (`Team`,
`Encuentro`, `Tournament`) como para no forzarlas al mismo archivo de tipos — mismo criterio que ya
separó `admin` como módulo propio en el backend. Alternativa descartada: agregar
`AdminTeamsScreen.tsx` dentro de `src/teams/` — mezclaría dos audiencias (jugador/dueño vs. admin)
en el mismo directorio sin necesidad.

**2. Resúmenes en línea dentro de `MyProfileScreen`, listados como pantallas separadas.**
El CU-06 pide explícitamente que el resumen aparezca *en* la sección de perfil del admin, no
detrás de una navegación — por eso los dos `useQuery` de resumen se llaman directo desde
`MyProfileScreen`. Los listados sí ameritan pantalla propia porque tienen filtros y paginación
(controles interactivos que no caben bien en un scroll de perfil ya largo).

**3. Filtro `capitanEstado` con `SegmentedButtons` de 3 valores (Todas/Activa/Desactivada), igual
que el resto de filtros de enum ya en el repo (`categoria` en `TeamsSearchScreen`).**
Consistencia visual; no se introduce un componente de filtro nuevo.

**4. `integrantesMin`/`integrantesMax` como dos `AppTextField` numéricos simples, sin slider.**
No hay precedente de slider en el repo y el rango esperado de valores es pequeño (equipos de
pocos jugadores) — un slider sería una pieza de UI nueva para un caso de uso marginal.

## Risks / Trade-offs

- **[Riesgo] Tres pantallas nuevas con filtros parecidos a los ya existentes duplican algo de
  código de UI (inputs, `SegmentedButtons`, footer de "Cargar más").** → Aceptado: cada pantalla
  de búsqueda ya existente en el repo (`TeamsSearchScreen`, `MatchesSearchScreen`,
  `TournamentsSearchScreen`) repite el mismo patrón sin una abstracción compartida — extraer una
  ahora, solo para estas tres, sería la primera abstracción de este tipo en el repo sin un tercer
  caso de uso que la justifique (regla ya aplicada en `equipos-invitacion-escudo`: "2 usos no
  justifica la abstracción").
