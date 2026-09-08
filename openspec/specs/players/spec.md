# players Specification

## Purpose

Pantallas de perfil de jugador (propio y ajeno) y subida de foto, consumiendo el contrato ya
sincronizado en el backend para la capability `players` — primer módulo de negocio del frontend más
allá de autenticación.

## Requirements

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

### Requirement: Consulta del perfil de otro jugador
**Repos afectados:** Frontend

El sistema SHALL exponer una pantalla de solo lectura para ver el perfil de otro jugador dado su
`usuarioId`, vía `GET /players/{usuarioId}`, reutilizable como destino de navegación desde
cualquier lista de jugadores de módulos futuros (equipos, encuentros, invitaciones). Un `usuarioId`
inexistente MUST mostrarse como un estado "jugador no encontrado", nunca como una pantalla en blanco
o un error genérico.

#### Scenario: Ver el perfil de otro jugador con datos completos
- **GIVEN** un `usuarioId` de un jugador activo con perfil completado
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestran sus datos de solo lectura (nombre, ciudad, departamento, nivel, edad, foto)

#### Scenario: Ver el perfil de otro jugador sin completar
- **GIVEN** un `usuarioId` de un jugador activo que nunca completó su perfil
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestran los campos opcionales vacíos, sin tratarlo como error

#### Scenario: Jugador inexistente
- **GIVEN** un `usuarioId` que no corresponde a ningún usuario activo
- **WHEN** se navega a su pantalla de perfil
- **THEN** se muestra un estado "jugador no encontrado" en lugar de la pantalla de perfil

#### Scenario: Error de red al consultar
- **WHEN** `GET /players/{usuarioId}` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar

### Requirement: Subida de foto de perfil
**Repos afectados:** Frontend

El sistema SHALL permitir, solo desde la pantalla "Mi perfil" y solo cuando el perfil ya fue
completado al menos una vez, seleccionar una imagen (`image/jpeg`, `image/png` o `image/webp`) desde
la galería del dispositivo y subirla vía `POST /players/me/photo`. Al éxito, la foto mostrada SHALL
actualizarse con el `fotoUrl` de la respuesta sin requerir recargar la pantalla. Si el perfil todavía
no fue completado, la opción de subir foto MUST estar deshabilitada u oculta, con un mensaje que
indique guardar nombre/ciudad primero, en vez de permitir un intento que el backend rechazaría con
`404`.

#### Scenario: Subida exitosa
- **GIVEN** un perfil ya completado, sin foto o con una foto anterior
- **WHEN** el usuario selecciona una imagen válida y confirma la subida
- **THEN** el sistema llama `POST /players/me/photo` y, al éxito, la pantalla muestra la nueva foto sin recargar

#### Scenario: Formato no soportado
- **GIVEN** un perfil ya completado
- **WHEN** el usuario selecciona un archivo que el backend rechaza con `400`
- **THEN** se muestra un mensaje de error explicando el formato/tamaño no soportado, y la foto anterior sigue visible sin cambios

#### Scenario: Intento de subir foto sin perfil completado
- **GIVEN** un perfil todavía sin completar (`GET /players/me` con campos en blanco)
- **WHEN** el usuario abre la pantalla "Mi perfil"
- **THEN** la opción de subir foto está deshabilitada u oculta, con un mensaje indicando completar el perfil primero

#### Scenario: Error de red durante la subida
- **WHEN** `POST /players/me/photo` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin descartar la selección de imagen ya hecha
