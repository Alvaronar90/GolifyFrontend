## Context

`src/teams/` ya tiene el patrón completo a replicar (`api/types.ts`/`api/teamsApi.ts`, un hook por
operación, `TeamFormScreen`/`TeamsSearchScreen`/`TeamDetailScreen`/`MyTeamsScreen`). `players` ya
resolvió exactamente el mismo problema de subida de imagen (`usePlayerPhotoUpload`,
`subirFotoPerfil`, `expo-image-picker`) — se replica ese flujo para el escudo, sin componente
compartido nuevo (el `FormData` de un archivo es una línea, no vale la pena una abstracción).
`CourtsHomeScreen` ya resolvió el mismo problema de "bifurcar una tab por rol" que ahora necesita
`teams`.

Ver proposal.md — Why y "Contrato de Backend consumido" para la motivación de negocio y el
contrato exacto.

## Goals / Non-Goals

**Goals:**
- `JUGADOR_BASICO` nunca ve la búsqueda pública de equipos ni el 403 correspondiente — la pantalla
  se oculta antes de llamar al backend.
- El escudo se sube con el mismo flujo ya validado para la foto de perfil (menor riesgo, cero
  componentes nuevos de selección de imagen).

**Non-Goals:**
- Control propio de filtro por `departamento` — el catálogo de ciudades de este repo
  (`CIUDADES_DISPONIBLES`) tiene una sola ciudad/departamento hoy, así que un control aparte sería
  redundante con el de ciudad. Se puede agregar cuando el catálogo crezca.
- Cualquier cambio a la invitación nominal a jugadores (`TeamInvitationsScreen`) — no forma parte
  de este change, igual que en el backend.

## Decisions

### D1 — `TeamsHomeScreen` nueva, mismo patrón que `CourtsHomeScreen`
`TeamsStack`'s ruta `TeamsHome` apuntaba directo a `TeamsSearchScreen` — ahora apunta a
`TeamsHomeScreen`, que bifurca por `rol` (`JUGADOR_BASICO` → `MyTeamsScreen`, cualquier otro →
`TeamsSearchScreen`), calco exacto de `CourtsHomeScreen`.

### D2 — Subida de escudo: mismo flujo que `usePlayerPhotoUpload`, sin componente compartido
`elegirYSubirEscudo` en `TeamDetailScreen` repite el flujo de `elegirYSubirFoto` de
`MyProfileScreen` (permiso → `launchImageLibraryAsync` → `mutateAsync`) — no se extrajo un hook o
componente compartido porque son ~15 líneas y los dos flujos difieren en dónde se muestra el error
y qué invalidan las queries; extraerlo ahora sería una abstracción prematura por dos usos.

### D3 — Filtro de categoría con "Todas" + 3 valores, mismo patrón que el selector de ciudad
`TeamsSearchScreen` ya tenía un `SegmentedButtons` con una opción "Todas" sintética para ciudad
(`ciudad ?? 'TODAS'`) — se replica el mismo patrón para `categoria`, sin introducir un tipo de
control distinto.

## Risks / Trade-offs

- **[Riesgo] Un `JUGADOR_BASICO` con la app vieja en caché seguiría viendo la búsqueda pública y
  recibiría 403 sin explicación.** → Mitigado por el propio cambio: la pantalla ya no se renderiza
  para ese rol; el 403 solo ocurriría si alguien llama al endpoint fuera de la UI.
- **[Trade-off] Sin filtro de `departamento` en la UI.** → Aceptado (Non-Goals); el contrato de
  backend ya lo permite si el catálogo de ciudades crece.
