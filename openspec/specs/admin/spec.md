# admin Specification

## Purpose

Pantallas de solo lectura para el rol `ADMIN`: resúmenes del estado general de la plataforma y
listados administrativos de equipos, encuentros y torneos con filtros y paginación por cursor.

## Requirements

### Requirement: Resúmenes de jugadores y canchas en el perfil de administrador
**Repos afectados:** Frontend

La pantalla de perfil del rol `ADMIN` SHALL mostrar, en línea (sin navegar a otra pantalla), un
panel con el resumen de jugadores (`GET /admin/summary/players`: total, básicos, premium) y un
panel con el resumen de canchas (`GET /admin/summary/courts`: total, activas, inactivas). Mientras
cualquiera de las dos llamadas está en curso SHALL mostrarse un indicador de carga propio de ese
panel; si falla, ese panel MUST mostrar un estado de error con opción de reintentar, sin bloquear el
resto de la pantalla de perfil.

#### Scenario: Resúmenes cargados correctamente
- **WHEN** un usuario con rol `ADMIN` abre la pantalla de perfil
- **THEN** se muestran el total y el desglose de jugadores (básicos/premium) y de canchas
  (activas/inactivas)

#### Scenario: Falla la carga de un resumen
- **GIVEN** la llamada a `GET /admin/summary/courts` falla por un error de red
- **WHEN** se abre la pantalla de perfil de `ADMIN`
- **THEN** el panel de canchas muestra un estado de error con opción de reintentar, y el panel de
  jugadores sigue mostrándose normalmente si su propia llamada tuvo éxito

### Requirement: Listado administrativo de equipos
**Repos afectados:** Frontend

Un `ADMIN` SHALL poder acceder, desde su perfil, a un listado de equipos (`GET /admin/teams`)
distinto de la búsqueda pública de equipos, con filtros opcionales combinables por nombre, rango de
integrantes (mínimo/máximo) y estado de la cuenta del capitán (activa/desactivada), paginado con un
control "Cargar más". Cada elemento del listado SHALL mostrar el nombre del equipo, su estado
(activo/disuelto), la cantidad de integrantes y el nombre del capitán con el estado de su cuenta.

#### Scenario: Listado sin filtros
- **WHEN** un `ADMIN` abre el listado administrativo de equipos sin aplicar ningún filtro
- **THEN** se muestran equipos en cualquier estado (incluidos los disueltos), con "Cargar más"
  disponible si hay más páginas

#### Scenario: Filtro combinado
- **WHEN** un `ADMIN` aplica a la vez un filtro de nombre y un filtro de estado de cuenta del
  capitán
- **THEN** el listado se actualiza mostrando solo los equipos que cumplen ambos filtros

#### Scenario: Error de red al buscar
- **GIVEN** el listado administrativo de equipos
- **WHEN** la llamada a `GET /admin/teams` falla por un error de red
- **THEN** se muestra un estado de error con opción de reintentar

### Requirement: Listado administrativo de encuentros
**Repos afectados:** Frontend

Un `ADMIN` SHALL poder acceder, desde su perfil, a un listado de encuentros (`GET /admin/matches`)
distinto de la búsqueda pública, con filtros opcionales por fecha y rango horario, paginado con un
control "Cargar más". Cada elemento del listado SHALL mostrar el título del encuentro, su estado
actual y su franja horaria, sin filtrar por estado (incluye cancelados, realizados y suspendidos).

#### Scenario: Listado sin filtros incluye cualquier estado
- **WHEN** un `ADMIN` abre el listado administrativo de encuentros sin aplicar filtros
- **THEN** se muestran encuentros en cualquier estado, indicando el estado de cada uno

#### Scenario: Filtro por fecha y rango horario
- **WHEN** un `ADMIN` filtra por una fecha y un rango horario dentro de ese día
- **THEN** el listado muestra solo los encuentros cuya franja cae dentro de ese rango

#### Scenario: Error de red al buscar
- **GIVEN** el listado administrativo de encuentros
- **WHEN** la llamada a `GET /admin/matches` falla por un error de red
- **THEN** se muestra un estado de error con opción de reintentar

### Requirement: Listado administrativo de torneos
**Repos afectados:** Frontend

Un `ADMIN` SHALL poder acceder, desde su perfil, a un listado de torneos (`GET /admin/tournaments`)
distinto de la búsqueda pública, con filtros opcionales por nombre, organizador y estado, paginado
con un control "Cargar más". Cada elemento del listado SHALL mostrar el nombre del torneo, su
estado y el nombre del organizador, sin filtrar por estado (incluye cancelados y finalizados).

#### Scenario: Listado sin filtros incluye cualquier estado
- **WHEN** un `ADMIN` abre el listado administrativo de torneos sin aplicar filtros
- **THEN** se muestran torneos en cualquier estado, indicando el estado de cada uno

#### Scenario: Filtro por organizador
- **WHEN** un `ADMIN` filtra por el nombre de un organizador
- **THEN** el listado muestra solo los torneos organizados por esa persona

#### Scenario: Error de red al buscar
- **GIVEN** el listado administrativo de torneos
- **WHEN** la llamada a `GET /admin/tournaments` falla por un error de red
- **THEN** se muestra un estado de error con opción de reintentar
