## ADDED Requirements

### Requirement: Pago formal de una reserva informal
**Repos afectados:** Frontend

En el detalle de una reserva `INFORMAL` en estado `ACTIVA`, el titular SHALL ver una explicación de
que una reserva informal puede ser desplazada y la acción "Hacer pago formal"
(`POST /bookings/{id}/formalize`). Al éxito la reserva pasa a protegida y aplica el flujo de pago con
comprobante existente. Otro usuario, o una reserva protegida, MUST NOT ver la acción. Un `409` MUST
mostrarse como "ya no se puede formalizar", distinto del error de red.

#### Scenario: Titular formaliza su reserva
- **GIVEN** el titular en el detalle de su reserva informal activa (ej. la del encuentro que creó)
- **WHEN** toca "Hacer pago formal"
- **THEN** el sistema llama `POST /bookings/{id}/formalize` y el detalle pasa a mostrar la sección de pago

#### Scenario: Reserva ajena
- **GIVEN** un usuario que no es el titular viendo una reserva informal
- **THEN** no se ofrece "Hacer pago formal"
