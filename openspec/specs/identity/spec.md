# identity Specification

## Purpose

Pantallas y flujo de registro, login, hidratación de sesión y logout de la app — el prerrequisito
de toda otra capability de frontend, que necesita saber quién es el usuario autenticado y su rol.

## Requirements

### Requirement: Registro de cuenta
**Repos afectados:** Frontend

La app SHALL ofrecer un formulario de registro con email, contraseña, fecha de nacimiento y rol
(únicamente `JUGADOR_BASICO` o `DUENO_CANCHA` como opciones — sin mostrar `JUGADOR_PREMIUM` ni
`ADMIN`). La app SHALL validar en cliente antes de enviar (email con formato válido, contraseña de
8 a 72 caracteres, fecha de nacimiento pasada), sin que esa validación reemplace la respuesta del
servidor. Al registrar con éxito, la app SHALL iniciar sesión automáticamente con las mismas
credenciales, sin pedirlas de nuevo.

#### Scenario: Registro exitoso inicia sesión automáticamente
- **GIVEN** un usuario en la pantalla de registro
- **WHEN** completa el formulario con datos válidos y un email no registrado, y lo envía
- **THEN** la app crea la cuenta, inicia sesión con esas credenciales y navega al shell principal
  sin pedir el login por separado

#### Scenario: Validación de cliente antes de enviar
- **GIVEN** un usuario en la pantalla de registro
- **WHEN** intenta enviar con un email mal formado, una contraseña de menos de 8 caracteres, o una
  fecha de nacimiento futura
- **THEN** la app muestra el error correspondiente junto al campo sin llamar al backend

#### Scenario: Email ya registrado
- **GIVEN** un usuario en la pantalla de registro
- **WHEN** envía un email que el backend responde como ya registrado (`409`)
- **THEN** la app muestra un mensaje de "este email ya está registrado" sin perder los demás datos
  ya escritos, y el usuario puede corregir el email y reintentar

#### Scenario: Error de red durante el registro
- **GIVEN** un usuario que envía el formulario de registro
- **WHEN** la petición falla por un problema de red (sin respuesta del servidor)
- **THEN** la app muestra un mensaje de error de conexión, mantiene los datos ya escritos y permite
  reintentar sin perder el formulario

#### Scenario: Estado de carga durante el registro
- **GIVEN** un usuario que envía el formulario de registro
- **WHEN** la petición está en curso
- **THEN** el botón de enviar se deshabilita y muestra un indicador de carga hasta que la petición
  resuelve (éxito o error)

### Requirement: Login con email y contraseña
**Repos afectados:** Frontend

La app SHALL ofrecer un formulario de login con email y contraseña. Ante credenciales inválidas
(`401`), la app SHALL mostrar un único mensaje genérico, sin distinguir si el email no existe o la
contraseña es incorrecta. Ante una cuenta desactivada (`403`), la app SHALL mostrar un mensaje
distinto y específico. Al iniciar sesión con éxito, la app SHALL persistir los tokens y navegar al
shell principal.

#### Scenario: Login exitoso
- **GIVEN** un usuario con cuenta `ACTIVA` en la pantalla de login
- **WHEN** envía email y contraseña correctos
- **THEN** la app guarda los tokens, hidrata la sesión y navega al shell principal

#### Scenario: Credenciales inválidas
- **GIVEN** un usuario en la pantalla de login
- **WHEN** envía un email inexistente o una contraseña incorrecta
- **THEN** la app muestra el mismo mensaje genérico en ambos casos, sin distinguir la causa

#### Scenario: Cuenta desactivada
- **GIVEN** una cuenta `DESACTIVADA`
- **WHEN** su usuario intenta iniciar sesión con credenciales correctas
- **THEN** la app muestra un mensaje específico distinto al de credenciales inválidas

#### Scenario: Error de red durante el login
- **GIVEN** un usuario que envía el formulario de login
- **WHEN** la petición falla por un problema de red
- **THEN** la app muestra un mensaje de error de conexión y permite reintentar sin volver a escribir
  las credenciales

#### Scenario: Estado de carga durante el login
- **GIVEN** un usuario que envía el formulario de login
- **WHEN** la petición está en curso
- **THEN** el botón de enviar se deshabilita y muestra un indicador de carga hasta que resuelve

### Requirement: Hidratación de sesión al abrir la app
**Repos afectados:** Frontend

Al abrir la app con tokens ya guardados, la app SHALL consultar `GET /me` para confirmar que la
sesión sigue siendo válida y completar los datos del usuario (`email`, `estado`) antes de mostrar el
shell principal. Si el access token venció, la app SHALL dejar que el mecanismo de refresh ya
existente (interceptor del cliente HTTP) intente renovarlo antes de decidir que la sesión no es
válida. Mientras se resuelve esta consulta, la app SHALL mostrar un estado de carga, nunca una
pantalla en blanco ni el shell principal a medio hidratar.

#### Scenario: Sesión válida al abrir la app
- **GIVEN** tokens guardados de una sesión vigente
- **WHEN** el usuario abre la app
- **THEN** la app muestra un estado de carga breve y luego el shell principal con los datos del
  usuario ya disponibles

#### Scenario: Access token vencido pero refresh token vigente
- **GIVEN** un access token vencido y un refresh token todavía vigente
- **WHEN** el usuario abre la app
- **THEN** la app renueva la sesión automáticamente (sin pedir login) y muestra el shell principal

#### Scenario: Ambos tokens inválidos
- **GIVEN** tokens guardados que ya no son válidos (refresh también vencido o revocado)
- **WHEN** el usuario abre la app
- **THEN** la app limpia la sesión localmente y muestra el stack de auth, sin mensaje de error (es
  el comportamiento esperado, no una falla)

#### Scenario: Error de red al hidratar
- **GIVEN** tokens guardados válidos
- **WHEN** `GET /me` falla por un problema de red al abrir la app (no por `401`)
- **THEN** la app muestra un estado de error con opción de reintentar la consulta, sin cerrar la
  sesión ni descartar los tokens guardados

### Requirement: Cierre de sesión
**Repos afectados:** Frontend

La app SHALL ofrecer una acción de cerrar sesión que invoca `POST /auth/logout` con el refresh
token vigente y, independientemente del resultado de esa llamada (éxito, error de red, o el token
ya inválido), SHALL limpiar la sesión local y navegar al stack de auth.

#### Scenario: Logout exitoso
- **GIVEN** un usuario autenticado
- **WHEN** cierra sesión
- **THEN** la app invoca el logout en el backend, limpia los tokens locales y navega al stack de
  auth

#### Scenario: Logout con error de red no bloquea el cierre local
- **GIVEN** un usuario autenticado sin conexión
- **WHEN** intenta cerrar sesión
- **THEN** la app limpia la sesión local y navega al stack de auth de todas formas, sin dejar al
  usuario "atrapado" en una sesión que ya no quiere mantener
