## MODIFIED Requirements

### Requirement: Búsqueda administrativa de canchas por nombre
**Repos afectados:** Frontend + Backend
**Frontend debe:** consumir `GET /courts?estado=ACTIVA`, `GET /courts?estado=INACTIVA`, y
`GET /courts?estado=&nombre=&departamentoId=&municipioId=` (rol `ADMIN`) según los contratos ya
archivados en el backend (change-ids `admin-canchas-por-estado` y `admin-canchas-filtro-ubicacion`).

Para un usuario con rol `ADMIN`, la tab "Canchas" SHALL mostrar esta pantalla administrativa en vez
de la búsqueda de jugador o el panel de dueño (mismo criterio de bifurcación por rol de "Panel de
canchas propias del dueño") — NOT accesible desde la tab "Perfil". La pantalla SHALL empezar con un
filtro principal "Ubicación" (`UbicacionSelect` departamento → municipio, con opción "Todos" en cada
nivel) preseleccionado con la ubicación del perfil del usuario, que agrega `departamentoId` y/o
`municipioId` a las consultas de ambas secciones; ninguna sección MUST consultar antes de que el
perfil se resuelva. Debajo, SHALL mostrar dos secciones independientes, cada una paginada por cursor
con "Cargar más": "Canchas activas" (`GET /courts?estado=ACTIVA`) y "Canchas inactivas"
(`GET /courts?estado=INACTIVA`), cada una con un campo de nombre opcional que agrega `&nombre=` a esa
misma consulta sin afectar la otra sección, y con un control junto a su título para contraer o
expandir su filtro de nombre y su lista sin afectar la otra sección. Una card de la sección de
activas SHALL ofrecer únicamente la acción "Desactivar"; una de inactivas, únicamente "Activar" —
ambas vía `PATCH /courts/{id}/estado`, sin pasar por la solicitud de activación. Al activar o
desactivar, la cancha SHALL desaparecer de su sección actual y (si está cargada) aparecer en la otra,
sin recargar manualmente.

#### Scenario: Admin ve las dos secciones en la tab Canchas
- **GIVEN** un usuario autenticado con rol `ADMIN`
- **WHEN** abre la tab "Canchas"
- **THEN** ve el filtro "Ubicación" y las secciones "Canchas activas" y "Canchas inactivas", no la búsqueda de jugador ni el panel de dueño

#### Scenario: Filtro principal preseleccionado con el perfil
- **GIVEN** un `ADMIN` cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la tab "Canchas"
- **THEN** el filtro muestra Nariño / Pasto y ambas secciones consultan con `departamentoId` y `municipioId` de esa ubicación, sin una consulta previa sin ubicación

#### Scenario: Cambiar la ubicación actualiza ambas secciones
- **WHEN** el `ADMIN` elige otro departamento (municipio "Todos")
- **THEN** ambas secciones vuelven a consultar con el nuevo `departamentoId` y sin `municipioId`

#### Scenario: Quitar el filtro de ubicación
- **WHEN** el `ADMIN` elige "Todos" en departamento
- **THEN** ambas secciones consultan sin `departamentoId` ni `municipioId`

#### Scenario: Contraer una sección
- **GIVEN** la sección "Canchas activas" expandida con resultados
- **WHEN** el `ADMIN` toca el control de contraer junto a su título
- **THEN** se ocultan su filtro de nombre y su lista, la sección "Canchas inactivas" no cambia, y al tocarlo de nuevo la lista vuelve a mostrarse con los mismos filtros

#### Scenario: Sección de activas lista sin nombre
- **GIVEN** canchas `ACTIVA` e `INACTIVA` existentes
- **WHEN** el `ADMIN` abre la pantalla sin escribir ningún nombre
- **THEN** la sección "Canchas activas" llama `GET /courts?estado=ACTIVA` (con la ubicación vigente) y muestra solo canchas `ACTIVA`

#### Scenario: Sección de inactivas lista sin nombre
- **GIVEN** canchas `ACTIVA` e `INACTIVA` existentes
- **WHEN** el `ADMIN` abre la pantalla sin escribir ningún nombre
- **THEN** la sección "Canchas inactivas" llama `GET /courts?estado=INACTIVA` (con la ubicación vigente) y muestra solo canchas `INACTIVA`

#### Scenario: Filtro de nombre dentro de una sección
- **GIVEN** la sección "Canchas activas" con varios resultados
- **WHEN** el `ADMIN` escribe un nombre parcial en el campo de esa sección
- **THEN** el sistema llama `GET /courts?estado=ACTIVA&nombre=<texto>` y solo esa sección se acota, sin afectar "Canchas inactivas"

#### Scenario: Desactivar una cancha activa
- **GIVEN** una cancha `ACTIVA` en la sección de activas
- **WHEN** el `ADMIN` presiona "Desactivar"
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `INACTIVA` y, al éxito, la cancha desaparece de "Canchas activas"

#### Scenario: Activar una cancha inactiva
- **GIVEN** una cancha `INACTIVA` en la sección de inactivas
- **WHEN** el `ADMIN` presiona "Activar"
- **THEN** el sistema llama `PATCH /courts/{id}/estado` con `ACTIVA` y, al éxito, la cancha desaparece de "Canchas inactivas"

#### Scenario: Cargar más resultados en una sección
- **GIVEN** una sección cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el `ADMIN` presiona "Cargar más" en esa sección
- **THEN** el sistema consulta la siguiente página de esa sección y la agrega al final de su lista, sin afectar la otra sección

#### Scenario: Sección sin resultados
- **GIVEN** una sección cuyos filtros no coinciden con ninguna cancha
- **THEN** esa sección muestra un estado vacío explícito, la otra sección no se ve afectada

#### Scenario: Error de red en una sección
- **WHEN** la consulta de una sección falla por error de red
- **THEN** esa sección muestra un mensaje de error con opción de reintentar, sin descartar la ubicación ni el nombre elegidos

#### Scenario: Error al cargar el catálogo de ubicación
- **WHEN** `UbicacionSelect` no puede cargar departamentos o municipios por error de red
- **THEN** el propio selector muestra su error con opción de reintentar
