## Why

El backend ya implementó y archivó `admin-panel-resumenes-filtros` (mismo change-id): un módulo de
solo lectura para `ADMIN` con resúmenes de jugadores/canchas y listados administrativos de
equipos/encuentros/torneos con filtros y paginación por cursor. Hoy el rol `ADMIN` en este repo solo
tiene, dentro de "Mi perfil", accesos a suscripciones y a los flujos de aprobación de dueños/canchas
— no tiene ninguna vista agregada del estado de la plataforma ni forma de buscar equipos, encuentros
o torneos con los filtros operativos que sí tienen los demás roles (CU-03, CU-04, CU-05, CU-06 de
`docs/casosdeuso.md`).

## Contrato de Backend consumido

Change-id del backend: `admin-panel-resumenes-filtros` (archivado en
`F:\Golify\BackendGolify\openspec\changes\archive\2026-09-08-admin-panel-resumenes-filtros`).

- `GET /admin/summary/players` → `{ total, basicos, premium }` (rol `ADMIN`, 403 para el resto).
- `GET /admin/summary/courts` → `{ total, activas, inactivas }`.
- `GET /admin/teams?nombre=&integrantesMin=&integrantesMax=&capitanEstado=&cursor=&limit=` →
  `{ items: [{ id, nombre, estado, integrantes, capitanUsuarioId, capitanNombre,
  capitanEstadoCuenta }], nextCursor }`. `capitanEstado` ∈ `ACTIVA|DESACTIVADA`.
- `GET /admin/matches?fecha=&horaDesde=&horaHasta=&cursor=&limit=` →
  `{ items: [{ id, titulo, estado, inicio, fin }], nextCursor }`.
- `GET /admin/tournaments?nombre=&organizador=&estado=&cursor=&limit=` →
  `{ items: [{ id, nombre, estado, organizadorUsuarioId, organizadorNombre }], nextCursor }`.
  `estado` ∈ `ABIERTO|EN_CURSO|CANCELADO|SUSPENDIDO|FINALIZADO`.

## What Changes

- Nuevo módulo `src/admin/` (api + hooks + pantallas), consumido solo por el rol `ADMIN`.
- La pantalla "Mi perfil" del `ADMIN` gana, además de los botones ya existentes (suscripciones,
  solicitudes de dueño, solicitudes de activación, buscar canchas), los dos paneles de resumen
  (jugadores y canchas) mostrados en línea — no como navegación a otra pantalla — más tres botones
  nuevos para navegar a los listados administrativos (equipos, encuentros, torneos).
- Tres pantallas nuevas de listado (`AdminTeamsScreen`, `AdminMatchesScreen`,
  `AdminTournamentsScreen`), cada una con sus filtros propios y paginación por cursor ("Cargar
  más"), navegadas desde `ProfileStack`. Son pantallas nuevas, no reemplazan ninguna búsqueda
  pública existente de jugador/dueño.

## Capabilities

### New Capabilities
- `admin`: pantallas y llamadas de solo lectura para el rol `ADMIN` que consumen los 5 endpoints ya
  implementados en el backend.

### Modified Capabilities
(ninguna — no se altera ningún contrato ni pantalla existente de otros roles)

## Impact

- **Frontend:** nuevo directorio `src/admin/` (`api/types.ts`, `api/adminApi.ts`, `hooks/*`,
  `AdminTeamsScreen.tsx`, `AdminMatchesScreen.tsx`, `AdminTournamentsScreen.tsx`); modifica
  `src/players/MyProfileScreen.tsx` (paneles de resumen + botones nuevos) y
  `src/players/ProfileStack.tsx` (rutas nuevas).
- Sin cambios de backend (ya implementado y archivado).
