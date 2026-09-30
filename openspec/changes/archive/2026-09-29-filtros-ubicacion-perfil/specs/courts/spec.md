## MODIFIED Requirements

### Requirement: Búsqueda de canchas por municipio
**Repos afectados:** Frontend

El sistema SHALL mostrar, para cualquier usuario autenticado, una pantalla de búsqueda de canchas
con el selector `UbicacionSelect` (departamento→municipio, catálogo real de `locations`, nunca
texto libre) que consulta `GET /courts?municipioId=...` y muestra únicamente canchas `ACTIVA` en
una lista paginada por cursor, con una acción explícita "cargar más" en vez de scroll infinito. El
selector SHALL arrancar con el departamento/municipio del perfil del usuario (`GET /players/me`),
de modo que la búsqueda se ejecuta sin que el usuario elija nada si su perfil tiene municipio;
mientras el perfil se resuelve se muestra estado de carga.

#### Scenario: Ubicación del perfil preseleccionada
- **GIVEN** un usuario cuyo perfil tiene departamento Nariño y municipio Pasto
- **WHEN** abre la búsqueda de canchas
- **THEN** el selector muestra Nariño / Pasto y el sistema consulta `GET /courts?municipioId=<id de Pasto>` sin interacción del usuario

#### Scenario: Búsqueda con resultados
- **GIVEN** un usuario autenticado en la pantalla de búsqueda
- **WHEN** selecciona un departamento y un municipio
- **THEN** el sistema consulta `GET /courts?municipioId=...` y muestra la lista de canchas `ACTIVA` de ese municipio

#### Scenario: Cargar más resultados
- **GIVEN** una búsqueda cuya respuesta incluye `nextCursor` distinto de `null`
- **WHEN** el usuario presiona "cargar más"
- **THEN** el sistema consulta la siguiente página con ese cursor y la agrega al final de la lista existente, sin reemplazarla

#### Scenario: Búsqueda sin resultados
- **GIVEN** un municipio sin canchas activas registradas
- **WHEN** se busca ese municipio
- **THEN** se muestra un estado vacío explícito con el nombre del municipio, no una lista en blanco indistinguible de un error

#### Scenario: Sin municipio seleccionado todavía
- **WHEN** la pantalla se abre y el perfil del usuario no tiene municipio, y el usuario todavía no eligió ninguno
- **THEN** no se ejecuta ninguna búsqueda (`GET /courts` requiere `municipioId`), y se muestra el selector de ubicación (con el departamento del perfil si lo tiene) junto a un estado vacío explicativo, en vez de un estado de error

#### Scenario: Error de red al buscar
- **WHEN** `GET /courts` falla por error de red
- **THEN** se muestra un mensaje de error con opción de reintentar, sin descartar el departamento/municipio ya seleccionado

#### Scenario: Error al cargar el catálogo de ubicación
- **WHEN** `UbicacionSelect` no puede cargar departamentos o municipios por error de red
- **THEN** el propio selector muestra su error con opción de reintentar (comportamiento ya existente del componente, reutilizado tal cual)
