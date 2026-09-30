## Why

En la tab "Canchas" del `ADMIN` (`CourtsHomeScreen` → `CourtsAdminSearchScreen`) no hay forma de
acotar los listados por ubicación, y con ambas secciones abiertas la pantalla se vuelve larga. Se
pide un filtro principal inicial de departamento/ciudad que aplique a las dos secciones, y poder
contraer cada lista desde su título.

## Contrato de Backend consumido

Change-id de origen: `admin-canchas-filtro-ubicacion` (`F:\Golify\BackendGolify`). De su
`## Contrato de API`:
- `GET /courts?estado=ACTIVA|INACTIVA[&nombre=][&departamentoId=][&municipioId=][&cursor=]` (rol
  `ADMIN`): `departamentoId` es nuevo; `municipioId` ahora aplica en modo admin. Ambos opcionales,
  AND con `estado`/`nombre`. Respuesta `CanchaPageResponse` sin cambios de forma.

Reutilizados sin cambios: `GET /players/me` (preselección) y el catálogo de `locations`.

## What Changes

- `CourtsAdminSearchScreen`: sección "Ubicación" al inicio con `UbicacionSelect permitirTodos`,
  preseleccionada con la ubicación del perfil (`useUbicacionFiltro`, igual que los demás buscadores).
  Aplica a "Canchas activas" y "Canchas inactivas"; ninguna sección consulta hasta resolver el perfil.
- Cada sección tiene un botón junto a su título para contraer/expandir su filtro de nombre y su
  lista (estado local; la consulta y los filtros se conservan al volver a expandir).
- `listarCanchasPorEstado` envía `departamentoId`/`municipioId`; `useCourtsByStatus` recibe la
  ubicación y la opción `enabled`.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `courts`: "Búsqueda administrativa de canchas por nombre".

## Impact

- `src/courts/CourtsAdminSearchScreen.tsx`, `src/courts/hooks/useCourtsByStatus.ts`,
  `src/courts/api/courtsApi.ts`, `src/courts/CourtsAdminSearchScreen.test.tsx`.
- Depende de que el backend con `admin-canchas-filtro-ubicacion` esté desplegado: contra un backend
  anterior, el filtro de ubicación se ignora en silencio (el backend no rechaza parámetros extra).
