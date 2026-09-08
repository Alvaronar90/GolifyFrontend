## MODIFIED Requirements

### Requirement: Consulta y edición del propio perfil
**Repos afectados:** Frontend

El sistema SHALL mostrar una pantalla "Mi perfil" que consulta `GET /players/me` al entrar y permite
editar `nombre` (obligatorio), `ciudad`, `departamento` y `nivelPreferido` (opcionales) vía
`PUT /players/me`. Si el perfil todavía no fue creado (todos los campos opcionales vienen `null`),
la pantalla SHALL mostrar un estado "completa tu perfil" en lugar de tratarlo como un error. La edad
(`edad`) SHALL mostrarse de solo lectura, sin campo editable. Un intento de guardar sin `nombre`
MUST bloquearse en el cliente antes de llamar al backend (validación espejo del `400` del servidor).
Para un usuario con rol `DUENO_CANCHA`, el campo `nivelPreferido` MUST NOT mostrarse — es un dato de
jugador sin sentido para ese rol.

#### Scenario: Primera visita sin perfil creado
- **GIVEN** un usuario autenticado cuyo `GET /players/me` devuelve todos los campos opcionales en `null`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** ve un estado "completa tu perfil" con el formulario vacío, no un error

#### Scenario: Guardar el perfil por primera vez
- **GIVEN** la pantalla "Mi perfil" en estado "completa tu perfil"
- **WHEN** el usuario ingresa un `nombre` y guarda
- **THEN** el sistema llama `PUT /players/me`, y al éxito la pantalla refleja los datos guardados y la edad calculada

#### Scenario: Editar un perfil ya completado
- **GIVEN** un perfil con datos ya guardados
- **WHEN** el usuario cambia `ciudad` y guarda
- **THEN** el sistema llama `PUT /players/me` con el `nombre` existente incluido y el nuevo valor de `ciudad`, y la pantalla refleja el cambio sin duplicar el perfil

#### Scenario: Intento de guardar sin nombre
- **WHEN** el usuario deja `nombre` vacío y presiona guardar
- **THEN** el cliente bloquea el envío y muestra un mensaje de validación, sin llamar a `PUT /players/me`

#### Scenario: Error de red al guardar
- **GIVEN** el usuario completó el formulario y presiona guardar
- **WHEN** la llamada a `PUT /players/me` falla por error de red
- **THEN** la pantalla muestra un mensaje de error visible, conserva lo ya tipeado, y permite reintentar sin recargar

#### Scenario: Carga inicial del perfil
- **WHEN** la pantalla "Mi perfil" se abre y `GET /players/me` todavía no respondió
- **THEN** se muestra un indicador de carga en lugar de un formulario vacío o con datos parciales

#### Scenario: Dueño de cancha no ve el campo de nivel preferido
- **GIVEN** un usuario autenticado con rol `DUENO_CANCHA`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** no ve el campo `nivelPreferido`, el resto del formulario se comporta igual que para cualquier otro rol

## ADDED Requirements

### Requirement: Menú de perfil ajustado por rol
**Repos afectados:** Frontend

La pantalla "Mi perfil" SHALL ocultar las opciones "Mis invitaciones" y "Mi plan" para un usuario
con rol `DUENO_CANCHA` — ninguna de las dos le aplica a ese rol. "Cambiar contraseña" y la subida de
foto de perfil SHALL permanecer visibles para todos los roles, sin cambios.

#### Scenario: Dueño de cancha no ve "Mis invitaciones" ni "Mi plan"
- **GIVEN** un usuario autenticado con rol `DUENO_CANCHA`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** no ve los botones "Mis invitaciones" ni "Mi plan", pero sí ve "Cambiar contraseña"

#### Scenario: Otros roles siguen viendo el menú completo
- **GIVEN** un usuario autenticado con un rol distinto de `DUENO_CANCHA`
- **WHEN** abre la pantalla "Mi perfil"
- **THEN** ve "Mis invitaciones" y "Mi plan" como hoy
