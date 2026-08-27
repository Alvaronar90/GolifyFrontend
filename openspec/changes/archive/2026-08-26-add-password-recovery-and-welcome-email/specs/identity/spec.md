## ADDED Requirements

### Requirement: Confirmación de contraseña por duplicado en el registro
**Repos afectados:** Frontend
El formulario de registro SHALL exigir que el usuario escriba la contraseña dos veces (contraseña + confirmación) antes de habilitar el envío. El sistema MUST validar localmente que ambos campos coincidan; esta validación es puramente de formulario y no cambia el cuerpo enviado a `POST /auth/register` (sigue enviando una sola `password`).

#### Scenario: Confirmación coincide
- **GIVEN** el usuario completó el resto del formulario de registro válidamente
- **WHEN** escribe la misma contraseña en ambos campos
- **THEN** el formulario permite enviar el registro

#### Scenario: Confirmación no coincide
- **WHEN** el usuario escribe una contraseña distinta en el campo de confirmación
- **THEN** el formulario muestra un error de validación y no permite enviar

### Requirement: Solicitud de recuperación de contraseña
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /auth/forgot-password` (contrato ya archivado en el backend, change-id `add-password-recovery-and-welcome-email`).

La app SHALL ofrecer una pantalla "Olvidé mi contraseña" accesible desde la pantalla de login, con un único campo de email. Al enviarse, la app SHALL mostrar siempre el mismo mensaje genérico de éxito tras una respuesta `200`/`204`, sin distinguir si el backend encontró o no una cuenta con ese email — el backend responde igual en ambos casos por diseño, y la UI MUST NOT intentar inferir la diferencia.

#### Scenario: Acceso desde login
- **GIVEN** el usuario está en la pantalla de login
- **WHEN** toca "¿Olvidaste tu contraseña?"
- **THEN** navega a la pantalla de solicitud de recuperación

#### Scenario: Envío exitoso (con o sin cuenta existente)
- **GIVEN** el usuario completó el campo de email con un formato válido
- **WHEN** envía la solicitud y el backend responde `200`/`204`
- **THEN** la app muestra el mismo mensaje genérico de éxito, sin importar si la cuenta existe

#### Scenario: Error de red
- **WHEN** la solicitud falla por un problema de red (sin respuesta del servidor)
- **THEN** la app muestra un error de conexión y permite reintentar

### Requirement: Confirmación de recuperación de contraseña con deep link
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /auth/reset-password` (contrato ya archivado en el backend, change-id `add-password-recovery-and-welcome-email`); registrar el custom scheme `golify://` de la app y mapear `golify://reset-password?token=...` a esta pantalla con el token prellenado.

La app SHALL ofrecer una pantalla de "Nueva contraseña" con tres campos: token de recuperación (editable, para pegarlo manualmente si el enlace no abrió la app), nueva contraseña, y confirmación por duplicado (validación local, mismo criterio que el registro). Si la app se abre mediante el deep link de recuperación, el campo de token SHALL prellenarse con el valor recibido en la URL. Al confirmarse exitosamente, la app SHALL informar al usuario y navegar a login.

#### Scenario: Apertura vía deep link prellenar el token
- **GIVEN** el usuario toca el enlace de recuperación recibido por email en su dispositivo
- **WHEN** el sistema operativo abre la app con `golify://reset-password?token=XYZ`
- **THEN** la app navega a la pantalla de nueva contraseña con el campo de token ya completado con `XYZ`

#### Scenario: Pegado manual del token
- **GIVEN** el usuario copió el token en texto plano del email (fallback cuando el enlace no abre la app)
- **WHEN** lo pega manualmente en el campo de token y completa una nueva contraseña válida con su confirmación
- **THEN** el formulario permite enviar la confirmación

#### Scenario: Confirmación exitosa
- **GIVEN** un token vigente y una nueva contraseña válida y confirmada
- **WHEN** el backend responde `200`/`204`
- **THEN** la app informa el éxito y navega a la pantalla de login

#### Scenario: Token inválido o expirado
- **WHEN** el backend responde `401` (token expirado, ya usado, o inexistente)
- **THEN** la app muestra un mensaje de error genérico sin distinguir la causa exacta, y permite reintentar con otro token

#### Scenario: Nueva contraseña débil
- **WHEN** el backend responde `400` por una contraseña que no cumple la política mínima
- **THEN** la app muestra el error de validación correspondiente

### Requirement: Cambio de contraseña autenticado
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `POST /auth/change-password` (contrato ya archivado en el backend, change-id `add-password-recovery-and-welcome-email`), autenticado vía el cliente HTTP existente.

La app SHALL ofrecer una pantalla "Cambiar contraseña" accesible desde el perfil del usuario autenticado, con tres campos: contraseña actual, nueva contraseña, y confirmación por duplicado (validación local). Al confirmarse exitosamente (`200`/`204`), dado que el backend revoca todas las sesiones activas del usuario incluida la actual, la app SHALL limpiar la sesión local inmediatamente y mostrar un mensaje indicando que debe iniciar sesión de nuevo, dejando que la navegación vuelva a la pantalla de login.

#### Scenario: Acceso desde el perfil
- **GIVEN** un usuario autenticado en la pantalla de perfil
- **WHEN** toca "Cambiar contraseña"
- **THEN** navega a la pantalla de cambio de contraseña

#### Scenario: Cambio exitoso cierra la sesión local
- **GIVEN** el usuario envía su contraseña actual correcta y una nueva contraseña válida y confirmada
- **WHEN** el backend responde `200`/`204`
- **THEN** la app limpia la sesión local, muestra un mensaje de éxito indicando que debe volver a iniciar sesión, y la navegación vuelve a la pantalla de login

#### Scenario: Contraseña actual incorrecta
- **WHEN** el backend responde `401` por contraseña actual incorrecta
- **THEN** la app muestra el error correspondiente sin cerrar la sesión

#### Scenario: Nueva contraseña débil
- **WHEN** el backend responde `400` por una contraseña que no cumple la política mínima
- **THEN** la app muestra el error de validación correspondiente sin cerrar la sesión
