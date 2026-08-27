## MODIFIED Requirements

### Requirement: Registro de cuenta
**Repos afectados:** Frontend

La app SHALL ofrecer un formulario de registro con email, contraseña, fecha de nacimiento, rol
(únicamente `JUGADOR_BASICO` o `DUENO_CANCHA` como opciones — sin mostrar `JUGADOR_PREMIUM` ni
`ADMIN`), **nombre** (obligatorio), **género de juego** (dos checkboxes independientes
"Masculino"/"Femenino" con exclusión mutua entre sí — seleccionar uno deselecciona el otro — más un
checkbox independiente "Mixto" que puede combinarse con cualquiera de los dos o marcarse solo) y
**ubicación** (select de departamento y, encadenado, select de municipio — cambiar el departamento
SHALL vaciar el municipio ya seleccionado). El formulario **NO** SHALL incluir un campo de nivel de
jugador — ese campo solo se pide después desde "Mi perfil". Género de juego y ubicación son
opcionales; el usuario puede enviar el formulario sin seleccionarlos.

La app SHALL validar en cliente antes de enviar (email con formato válido, contraseña de 8 a 72
caracteres, fecha de nacimiento pasada, nombre no vacío), sin que esa validación reemplace la
respuesta del servidor.

Al registrar con éxito, la app SHALL iniciar sesión automáticamente con las mismas credenciales
(sin pedirlas de nuevo) y, con la sesión ya iniciada, SHALL enviar el nombre/género de
juego/ubicación capturados al perfil de jugador. Tras esto, SHALL mostrar un modal de bienvenida
una única vez y, al cerrarlo, SHALL navegar forzosamente a la tab "Perfil" del shell principal,
incluso cuando la tab inicial por defecto sea otra. Esta bienvenida y redirección forzada SHALL
ocurrir solo como consecuencia directa de un registro recién completado — nunca al restaurar una
sesión ya existente (apertura de la app) ni al iniciar sesión manualmente desde el login.

#### Scenario: Registro exitoso completa el perfil y muestra bienvenida
- **GIVEN** un usuario en la pantalla de registro que completó email, contraseña, fecha de
  nacimiento, rol, nombre, género de juego y ubicación válidos
- **WHEN** envía el formulario
- **THEN** la app crea la cuenta, inicia sesión, guarda nombre/género de juego/ubicación en el
  perfil de jugador, muestra el modal de bienvenida y, al cerrarlo, navega a la tab "Perfil" con
  esos datos ya visibles

#### Scenario: Selección de género de juego con exclusión mutua
- **GIVEN** un usuario en el formulario de registro con el checkbox "Masculino" ya marcado
- **WHEN** marca el checkbox "Femenino"
- **THEN** "Masculino" se desmarca automáticamente y solo "Femenino" queda seleccionado

#### Scenario: "Mixto" es independiente de la categoría base
- **GIVEN** un usuario con "Masculino" o "Femenino" seleccionado
- **WHEN** también marca "Mixto"
- **THEN** ambos quedan marcados a la vez, sin afectarse entre sí; desmarcar "Mixto" no afecta la
  categoría base seleccionada

#### Scenario: Cambiar el departamento reinicia el municipio
- **GIVEN** un usuario que ya seleccionó un departamento y un municipio dentro de él
- **WHEN** cambia la selección de departamento por uno distinto
- **THEN** el municipio seleccionado se limpia y el select de municipio vuelve a un estado sin
  selección hasta que el usuario elija uno del nuevo departamento

#### Scenario: Registro exitoso sin género ni ubicación
- **GIVEN** un usuario que completó email, contraseña, fecha de nacimiento, rol y nombre, sin
  marcar ningún checkbox de género ni seleccionar departamento/municipio
- **WHEN** envía el formulario
- **THEN** la app completa el registro, inicia sesión y guarda el perfil solo con el nombre, sin
  que la ausencia de género/ubicación bloquee el envío

#### Scenario: Falla el guardado del perfil tras registro e inicio de sesión exitosos
- **GIVEN** un registro y login que se completaron con éxito
- **WHEN** la llamada para guardar nombre/género/ubicación en el perfil de jugador falla (error de
  red o del servidor)
- **THEN** la app no revierte el registro ni el login ya exitosos, muestra un aviso de que el
  perfil quedó incompleto, y navega igualmente al shell principal permitiendo completar el perfil
  después desde "Mi perfil"

#### Scenario: La bienvenida no se repite en una sesión restaurada
- **GIVEN** un usuario que completó el registro combinado y ya vio el modal de bienvenida
- **WHEN** cierra y vuelve a abrir la app con la sesión todavía vigente
- **THEN** la app no vuelve a mostrar el modal de bienvenida ni fuerza la tab "Perfil" como inicial

#### Scenario: La bienvenida no aparece en un login manual
- **GIVEN** un usuario existente que inicia sesión desde la pantalla de login (no desde registro)
- **WHEN** el login se completa con éxito
- **THEN** la app navega al shell principal con su tab inicial normal, sin mostrar el modal de
  bienvenida

#### Scenario: Validación de cliente antes de enviar
- **GIVEN** un usuario en la pantalla de registro
- **WHEN** intenta enviar con un email mal formado, una contraseña de menos de 8 caracteres, una
  fecha de nacimiento futura, o el nombre vacío
- **THEN** la app muestra el error correspondiente junto al campo sin llamar al backend

#### Scenario: Email ya registrado
- **GIVEN** un usuario en la pantalla de registro
- **WHEN** envía un email que el backend responde como ya registrado (`409`)
- **THEN** la app muestra un mensaje de "este email ya está registrado" sin perder los demás datos
  ya escritos (incluyendo nombre, género y ubicación), y el usuario puede corregir el email y
  reintentar

#### Scenario: Error de red durante el registro
- **GIVEN** un usuario que envía el formulario de registro
- **WHEN** la petición inicial (`POST /auth/register`) falla por un problema de red (sin respuesta
  del servidor)
- **THEN** la app muestra un mensaje de error de conexión, mantiene los datos ya escritos y permite
  reintentar sin perder el formulario

#### Scenario: Estado de carga durante el registro
- **GIVEN** un usuario que envía el formulario de registro
- **WHEN** cualquiera de los tres pasos encadenados (registro, login, guardado de perfil) está en
  curso
- **THEN** el botón de enviar se deshabilita y muestra un indicador de carga hasta que el flujo
  completo resuelve (éxito, o error de un paso que no sea el de guardado de perfil)
