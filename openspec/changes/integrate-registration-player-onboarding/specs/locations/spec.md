## Purpose

Componente/hook reutilizable de selección encadenada de ubicación (departamento → municipio) que
cualquier formulario de la app puede montar para ofrecer selección estructurada en vez de texto
libre, consumiendo el catálogo de solo lectura que expone el backend.

## ADDED Requirements

### Requirement: Selección encadenada de departamento y municipio
**Repos afectados:** Frontend

El sistema SHALL ofrecer un componente/hook reutilizable que, al montarse, consulta
`GET /locations/departments` y muestra un select de departamento con las opciones recibidas. Al
seleccionar un departamento, el componente SHALL consultar
`GET /locations/departments/{departamentoId}/municipalities` y habilitar un segundo select con los
municipios de ese departamento. El select de municipio MUST estar deshabilitado o vacío hasta que
se haya elegido un departamento. Cambiar la selección de departamento SHALL limpiar cualquier
municipio ya seleccionado y volver a consultar la lista de municipios del nuevo departamento.

#### Scenario: Carga inicial de departamentos
- **WHEN** el componente se monta
- **THEN** consulta `GET /locations/departments` y muestra un indicador de carga hasta que la
  lista de departamentos está disponible

#### Scenario: Selección de departamento carga sus municipios
- **GIVEN** la lista de departamentos ya cargada
- **WHEN** el usuario selecciona un departamento
- **THEN** el componente consulta `GET /locations/departments/{departamentoId}/municipalities`,
  muestra un indicador de carga en el select de municipio mientras responde, y luego habilita ese
  select con los municipios recibidos

#### Scenario: Cambiar de departamento limpia el municipio seleccionado
- **GIVEN** un departamento y un municipio ya seleccionados
- **WHEN** el usuario elige un departamento distinto
- **THEN** la selección de municipio se limpia inmediatamente y el select de municipio queda
  deshabilitado hasta que responda la nueva consulta de municipios

#### Scenario: Municipio deshabilitado sin departamento
- **GIVEN** el componente recién montado, sin departamento seleccionado
- **WHEN** el usuario intenta interactuar con el select de municipio
- **THEN** el select de municipio está deshabilitado o vacío, sin opciones que elegir

#### Scenario: Error de red al cargar departamentos
- **WHEN** `GET /locations/departments` falla por error de red
- **THEN** el componente muestra un mensaje de error con opción de reintentar, sin bloquear el
  resto del formulario que lo contiene

#### Scenario: Error de red al cargar municipios
- **GIVEN** un departamento ya seleccionado
- **WHEN** `GET /locations/departments/{departamentoId}/municipalities` falla por error de red
- **THEN** el componente muestra un mensaje de error con opción de reintentar junto al select de
  municipio, sin descartar el departamento ya seleccionado
