# notifications Specification

## Purpose

Bandeja in-app de notificaciones generadas a partir de eventos de otras capabilities (invitaciones,
cancelaciones, cambios de suscripción, comprobantes), con marcado de lectura y registro de
dispositivo para push — el push real queda diferido hasta que exista un proveedor conectado.
## Requirements
### Requirement: Bandeja de notificaciones
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla de notificaciones accesible desde un ícono de campana en el
header (`GET /notifications?leida=&cursor=`), con filtro opcional por no leídas, paginada por
cursor con una acción explícita "cargar más" (mismo patrón que `courts`/`bookings`/`matches`/
`invitations`/`teams`/`tournaments`). Cada ítem SHALL mostrar el mensaje ya renderizado por el
backend, la fecha, y un indicador visual de leída/no leída. El ícono de campana SHALL mostrar un
indicador cuando existan notificaciones no leídas.

#### Scenario: Bandeja con notificaciones
- **GIVEN** un usuario con notificaciones recibidas
- **WHEN** abre la campana de notificaciones
- **THEN** ve la lista ordenada de la más reciente a la más antigua, con mensaje, fecha y estado de lectura

#### Scenario: Filtro por no leídas
- **GIVEN** un usuario con notificaciones leídas y no leídas
- **WHEN** filtra por no leídas
- **THEN** el sistema consulta `GET /notifications?leida=false` y muestra solo esas

#### Scenario: Cargar más
- **GIVEN** una bandeja cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página y la agrega al final de la lista existente

#### Scenario: Bandeja vacía
- **WHEN** el usuario no tiene notificaciones
- **THEN** se muestra un estado vacío explícito

#### Scenario: Indicador de no leídas en la campana
- **GIVEN** un usuario con al menos una notificación no leída
- **WHEN** se muestra el header
- **THEN** el ícono de campana muestra un indicador visual de pendientes

#### Scenario: Error de red en la bandeja
- **WHEN** `GET /notifications` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Marcar notificación como leída y navegar a su objetivo
**Repos afectados:** Frontend

Al abrir (tocar) una notificación no leída, el sistema SHALL marcarla como leída
(`POST /notifications/{id}/read`) y, si su `tipo` tiene un objetivo navegable con `referenciaId` no
nulo, navegar a la pantalla existente correspondiente a ese tipo. Los tipos sin objetivo navegable
(`SUSCRIPCION_ACTIVADA`, `SUSCRIPCION_VENCIDA`) o con `referenciaId` nulo SHALL marcarse como leídos
sin intentar navegar. Marcar una notificación ya leída SHALL ser un no-op silencioso en cliente (sin
llamar de nuevo al backend).

#### Scenario: Abrir una notificación de invitación recibida navega a la bandeja de invitaciones
- **GIVEN** una notificación no leída de tipo `INVITACION_RECIBIDA`
- **WHEN** el usuario la toca
- **THEN** el sistema llama `POST /notifications/{id}/read` y navega a la bandeja de invitaciones

#### Scenario: Abrir una notificación de encuentro cancelado navega a su detalle
- **GIVEN** una notificación no leída de tipo `ENCUENTRO_CANCELADO` con `referenciaId` de un encuentro
- **WHEN** el usuario la toca
- **THEN** el sistema navega al detalle de ese encuentro

#### Scenario: Notificación sin objetivo navegable solo se marca como leída
- **GIVEN** una notificación no leída de tipo `SUSCRIPCION_VENCIDA`
- **WHEN** el usuario la toca
- **THEN** el sistema llama `POST /notifications/{id}/read` y no intenta navegar a ninguna pantalla

#### Scenario: Tocar una notificación ya leída no vuelve a llamar al backend
- **GIVEN** una notificación ya marcada como leída
- **WHEN** el usuario la toca de nuevo
- **THEN** el sistema navega a su objetivo (si tiene) sin llamar de nuevo a `POST /notifications/{id}/read`

#### Scenario: Error de red al marcar como leída
- **WHEN** `POST /notifications/{id}/read` falla por error de red
- **THEN** la notificación permanece visible como no leída y no se interrumpe la navegación a su objetivo

### Requirement: Registro y baja del token de dispositivo
**Repos afectados:** Frontend

Al iniciar sesión, y al arrancar la app con una sesión ya activa, el sistema SHALL intentar registrar
el token de push del dispositivo (`POST /notifications/devices`, `{token, plataforma}`) de forma
best-effort: si no se puede obtener un token (sin permiso de notificaciones concedido, o sin
proyecto de push configurado), el intento SHALL fallar en silencio sin bloquear el login ni mostrar
un error al usuario. Al cerrar sesión, si se registró un token durante la sesión, el sistema SHALL
darlo de baja (`DELETE /notifications/devices/{token}`) de forma igualmente best-effort, sin
bloquear el cierre de sesión si la baja falla.

#### Scenario: Registro exitoso al iniciar sesión
- **GIVEN** un dispositivo con permiso de notificaciones concedido y un token disponible
- **WHEN** el usuario inicia sesión
- **THEN** el sistema llama `POST /notifications/devices` con ese token

#### Scenario: Sin token disponible no bloquea el login
- **GIVEN** un dispositivo sin permiso de notificaciones o sin proyecto de push configurado
- **WHEN** el usuario inicia sesión
- **THEN** el login se completa con normalidad, sin intentar registrar ningún dispositivo

#### Scenario: Baja del token al cerrar sesión
- **GIVEN** una sesión con un token de dispositivo ya registrado
- **WHEN** el usuario cierra sesión
- **THEN** el sistema llama `DELETE /notifications/devices/{token}` y la sesión se cierra igual si la baja falla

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

