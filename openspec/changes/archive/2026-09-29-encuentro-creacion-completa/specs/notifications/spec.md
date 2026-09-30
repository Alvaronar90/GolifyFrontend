## ADDED Requirements

### Requirement: Notificación de encuentro disponible con acceso al detalle
**Repos afectados:** Frontend

La bandeja de notificaciones SHALL mostrar cada notificación con un ícono según su tipo y, cuando
tiene objetivo navegable, un botón para ir a él. Una notificación `ENCUENTRO_DISPONIBLE` SHALL
mostrarse con un ícono de encuentro y llevar (al tocarla o con su botón) al detalle del encuentro de
su `referenciaId`, donde el jugador puede unirse si quedan cupos; también la marca como leída.

#### Scenario: Ir al encuentro desde la notificación
- **GIVEN** una notificación `ENCUENTRO_DISPONIBLE` con `referenciaId` e1
- **WHEN** el usuario toca su botón de ir
- **THEN** navega al detalle del encuentro e1 en la tab "Encuentros" y la notificación queda leída
