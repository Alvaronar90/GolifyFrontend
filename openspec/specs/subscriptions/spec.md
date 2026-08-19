# subscriptions Specification

## Purpose

Consulta del propio estado de suscripción Premium, y panel de administración manual para
activar/revocar el Premium de otro usuario — la capability más liviana del roadmap, prerrequisito de
`teams` (gatea "crear equipo") y `tournaments`.

## Requirements

### Requirement: Consulta del propio estado de Premium
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla "Mi plan" con el estado de suscripción del usuario autenticado
(`GET /subscriptions/me`): si tiene Premium, y desde cuándo. Si no tiene Premium, la pantalla MUST
explicar que la activación es manual (solo un administrador puede activarla) en vez de ofrecer un
botón de autoservicio que no existe en el backend.

#### Scenario: Usuario con Premium activo
- **GIVEN** un usuario con Premium activo
- **WHEN** abre "Mi plan"
- **THEN** ve que tiene Premium y la fecha desde la que está activo

#### Scenario: Usuario sin Premium
- **GIVEN** un usuario sin Premium
- **WHEN** abre "Mi plan"
- **THEN** ve que no tiene Premium y un texto explicando que la activación es manual por un administrador

#### Scenario: Error de red al consultar el propio estado
- **WHEN** `GET /subscriptions/me` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Panel de administración de suscripciones
**Repos afectados:** Frontend

Para un usuario con rol `ADMIN`, el sistema SHALL ofrecer un panel para consultar el estado de
Premium de otro usuario dado su `usuarioId` (`GET /subscriptions/{usuarioId}`) y
activar (`POST /subscriptions/{usuarioId}/premium`) o revocar (`DELETE
/subscriptions/{usuarioId}/premium`) su Premium. Un usuario que no es `ADMIN` MUST NOT ver este
panel. Los `409` de causa específica (rol no elegible, usuario inactivo, sin suscripción activa)
MUST mostrarse como mensajes distintos entre sí y del error de red.

#### Scenario: Activar Premium exitosamente
- **GIVEN** un administrador consultando el estado de un usuario `JUGADOR_BASICO` sin Premium
- **WHEN** presiona "Activar Premium"
- **THEN** el sistema llama `POST /subscriptions/{usuarioId}/premium` y, al éxito, el panel refleja que el usuario ya tiene Premium

#### Scenario: Revocar Premium exitosamente
- **GIVEN** un administrador consultando el estado de un usuario con Premium activo
- **WHEN** presiona "Revocar Premium"
- **THEN** el sistema llama `DELETE /subscriptions/{usuarioId}/premium` y, al éxito, el panel refleja que el usuario ya no tiene Premium

#### Scenario: Activar sobre un rol no elegible
- **WHEN** `POST /subscriptions/{usuarioId}/premium` responde `409` porque el usuario es `DUENO_CANCHA` o `ADMIN`
- **THEN** se muestra un mensaje explicando que ese rol no puede tener Premium

#### Scenario: Revocar sin suscripción activa
- **WHEN** `DELETE /subscriptions/{usuarioId}/premium` responde `409` porque el usuario no tiene una suscripción activa
- **THEN** se muestra un mensaje explicando que ese usuario no tiene Premium para revocar

#### Scenario: Usuario inexistente
- **WHEN** `GET /subscriptions/{usuarioId}` responde `404`
- **THEN** se muestra un mensaje explicando que no se encontró ese usuario

#### Scenario: Un usuario que no es administrador no ve el panel
- **GIVEN** un usuario autenticado con rol distinto de `ADMIN`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** no ve ninguna opción para administrar suscripciones de otros usuarios

#### Scenario: Error de red en el panel de administración
- **WHEN** cualquiera de las llamadas del panel falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar
