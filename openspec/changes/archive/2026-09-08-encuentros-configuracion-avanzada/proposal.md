## Why

El backend ya implementó y archivó `encuentros-configuracion-avanzada` (mismo change-id): nuevas
categorías de nivel, rango de edad, género y tipo de invitación (abierta/cerrada) por encuentro, más
la restricción de que solo `DUENO_CANCHA`/`JUGADOR_PREMIUM` pueden crear encuentros. Hoy este repo
sigue usando el vocabulario viejo de nivel, no tiene ningún campo de edad/género/tipo de invitación
en el formulario de creación, y sigue mostrando el botón "Crear encuentro" a `JUGADOR_BASICO`, que
el backend ya rechaza con 403 (CU-08, CU-13, CU-17 de `docs/casosdeuso.md`).

## Contrato de Backend consumido

Change-id del backend: `encuentros-configuracion-avanzada` (archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-09-08-encuentros-configuracion-avanzada`).

- **BREAKING**: `nivel` del encuentro pasa de `PRINCIPIANTE|INTERMEDIO|AVANZADO` a
  `ENTRENAMIENTO|RECREATIVO|COMPETITIVO`.
- **BREAKING**: `POST /matches` responde `403` para `JUGADOR_BASICO` (antes lo permitía). Solo
  `DUENO_CANCHA`/`JUGADOR_PREMIUM`.
- `POST /matches` acepta, opcionalmente: `rangoEdad` (`INFANTIL|JUVENIL|LIBRE|SENIOR|PERSONALIZADO`;
  con `PERSONALIZADO`, `edadMinima`/`edadMaxima` obligatorias y `edadMinima < edadMaxima`, o `400`),
  `genero` (`MASCULINO|FEMENINO|MIXTO`, si se omite el backend asume `MIXTO`, nunca `400`),
  `tipoInvitacion` (`ABIERTA|CERRADA`, default `ABIERTA`).
- `GET /matches` gana el filtro opcional `genero`; deja de incluir encuentros `CERRADA` (esos
  encuentros no aparecen en la búsqueda pública, pero `GET /matches/{id}` sí los resuelve por id).
  Cada elemento de la respuesta (búsqueda, detalle, mine, join, leave, cancel) agrega:
  `rangoEdad`, `edadMinima`, `edadMaxima`, `genero`, `tipoInvitacion`, `municipioId` (de la cancha
  vinculada, `null` si no tiene).
- `POST /matches/{id}/join` responde `403` si el encuentro es `CERRADA` (mensaje "Este encuentro es
  por invitación") — la aceptación de una invitación sigue funcionando igual, no pasa por esta
  restricción.
- `POST /invitations` (ya usado por `SentInvitationsPanel`) acepta, solo para
  `tipoObjetivo: "ENCUENTRO"`, `equipoId` como alternativa a `receptorId` (exactamente uno de los
  dos, `400` si ambos o ninguno). Con `equipoId`, la respuesta cambia de forma:
  `{ invitacionesCreadas: Invitation[], miembrosOmitidos: [{ usuarioId, motivo }] }`
  (`motivo` ∈ `YA_PARTICIPA|INVITACION_PENDIENTE_EXISTENTE|USUARIO_INACTIVO`). `409` si ningún
  miembro es elegible; `404`/`409` si el equipo no existe o está disuelto.

## What Changes

- **BREAKING**: renombrar las etiquetas de nivel en toda la UI a Entrenamiento/Recreativo/
  Competitivo.
- Ocultar el acceso a "Crear encuentro" para `JUGADOR_BASICO`: nueva `MatchesHomeScreen` que
  bifurca la tab "Encuentros" por rol (mismo patrón que `TeamsHomeScreen`/`CourtsHomeScreen`) —
  `JUGADOR_BASICO` ve directamente "Mis encuentros" (ampliada con filtro por fecha y las columnas
  de nivel/estado que pide el CU), cualquier otro rol ve la búsqueda pública de siempre.
- Formulario de creación (`MatchCreateScreen`) gana: selector de rango de edad (con los campos
  numéricos de edad mínima/máxima cuando es Personalizado), selector de género, selector de tipo de
  invitación.
- Búsqueda pública (`MatchesSearchScreen`) gana el filtro de género; el botón "Crear encuentro"
  pasa a mostrarse solo con rol `DUENO_CANCHA` o Premium activo (igual que ya hace
  `TournamentsSearchScreen`/`TeamsSearchScreen`).
- Detalle (`MatchDetailScreen`) muestra rango de edad/género/tipo de invitación; el botón "Unirse"
  deja de ofrecerse en un encuentro `CERRADA` (la única vía es aceptar una invitación, ya
  soportada).
- `SentInvitationsPanel`/`SentInvitationsScreen` (matches) ganan un selector de equipo completo
  como alternativa al ID de jugador — envía `equipoId` en vez de `receptorId` y muestra el
  resultado por lote (creadas + omitidas con motivo), sin afectar el uso ya existente de este panel
  para equipos/torneos (que sigue siendo solo por jugador).

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `matches`: nuevo vocabulario de nivel; nuevos campos rango de edad/género/tipo de invitación;
  creación restringida por rol; búsqueda excluye `CERRADA`; `join` bloqueado en `CERRADA`.
- `invitations`: el envío a `tipoObjetivo: "ENCUENTRO"` gana la alternativa de invitar a un equipo
  completo.

## Impact

- **Frontend:** `src/matches/` (types, api, hooks, `MatchesSearchScreen`, `MatchCreateScreen`,
  `MatchDetailScreen`, `MyMatchesScreen`, nueva `MatchesHomeScreen`, `MatchesStack`),
  `src/invitations/` (types, api, hook nuevo, `SentInvitationsPanel`, `SentInvitationsScreen`).
- Sin cambios de backend (ya implementado y archivado).
