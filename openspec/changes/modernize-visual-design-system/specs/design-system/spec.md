## Purpose

Provee una única fuente de verdad visual (colores, tipografía, spacing, radios, sombras) y un
conjunto de componentes compartidos (botones, inputs, cards, estados de carga/vacío/error) que toda
pantalla de la app debe usar en lugar de valores o estilos ad hoc, de modo que la identidad visual
completa pueda cambiarse editando un número reducido de archivos centrales.

## ADDED Requirements

### Requirement: Tokens de color centralizados
**Repos afectados:** Frontend

El sistema SHALL exponer una única fuente de verdad de color (`primary`, `primaryDark`,
`primaryLight`, `secondary`, `background`, `surface`, `surfaceSecondary`, `text`, `textSecondary`,
`textDisabled`, `border`, `success`, `warning`, `error`, `info`, `disabled`) consumible por todas las
pantallas, con variantes claro y oscuro, y SHALL prohibir valores hexadecimales literales fuera de
ese archivo central.

#### Scenario: Cambiar el color principal desde un único archivo
- **GIVEN** el token `colors.primary` está definido en el archivo central de colores
- **WHEN** se modifica únicamente ese valor
- **THEN** todos los botones, links y elementos que usan `colors.primary` reflejan el nuevo color sin
  requerir cambios en ninguna pantalla individual

#### Scenario: Contraste suficiente en ambos temas
- **GIVEN** el usuario tiene activado el modo claro o el modo oscuro del sistema operativo
- **WHEN** se renderiza cualquier combinación texto/fondo definida por los tokens
- **THEN** el contraste cumple como mínimo el nivel AA (relación ≥ 4.5:1 para texto normal)

### Requirement: Tipografía centralizada
**Repos afectados:** Frontend

El sistema SHALL exponer una escala tipográfica única (familia, H1, H2, H3, Title, Subtitle, Body,
BodySmall, Caption, Label, Button) consumible por todas las pantallas, de modo que cambiar la familia
tipográfica global sea un cambio en un único archivo de configuración.

#### Scenario: Cambiar la familia tipográfica global
- **GIVEN** el token de familia tipográfica está definido en el archivo central de tipografía
- **WHEN** se modifica únicamente ese valor
- **THEN** todo el texto de la app (todas las pantallas) se renderiza con la nueva familia sin
  requerir cambios en ninguna pantalla individual

### Requirement: Spacing, radios y elevación centralizados
**Repos afectados:** Frontend

El sistema SHALL exponer una escala de spacing (`xs`, `sm`, `md`, `lg`, `xl`, `xxl`), una escala de
border radius, y niveles de sombra/elevación como tokens únicos, y las pantallas SHALL usar esos
tokens en vez de números arbitrarios en `padding`, `margin`, `borderRadius` y sombras.

#### Scenario: Aumentar el spacing general desde el Design System
- **GIVEN** los tokens de spacing están definidos en el archivo central
- **WHEN** se ajusta la escala de spacing
- **THEN** el espaciado visual de las pantallas que usan esos tokens cambia de forma consistente sin
  edición pantalla por pantalla

### Requirement: Botones estandarizados
**Repos afectados:** Frontend

El sistema SHALL proveer un componente de botón compartido con variantes Primary, Secondary,
Outline, Ghost y Danger, y SHALL soportar de forma consistente los estados default, pressed,
disabled y loading, usando exclusivamente los tokens de color/tipografía/spacing/radios.

#### Scenario: Botón en estado de carga
- **GIVEN** una pantalla dispara una acción asíncrona (ej. enviar un formulario) mediante el botón
  compartido
- **WHEN** la acción está en curso
- **THEN** el botón muestra un indicador de carga, queda deshabilitado para nuevas pulsaciones, y
  usa el mismo lenguaje visual (color, tipografía, radio) que el resto de los botones de la app

#### Scenario: Misma función, mismo componente
- **GIVEN** dos pantallas distintas usan una acción primaria (ej. "Confirmar reserva" y "Crear
  encuentro")
- **WHEN** se renderizan
- **THEN** ambas usan la variante Primary del componente de botón compartido con idéntica altura,
  padding, radio y tipografía

### Requirement: Inputs estandarizados
**Repos afectados:** Frontend

El sistema SHALL proveer componentes de campo de formulario (input de texto, select, date picker,
búsqueda) con presentación consistente de label, placeholder, borde, radio, e indicación visual de
foco, error y disabled, sin modificar las reglas de validación existentes.

#### Scenario: Campo con error de validación
- **GIVEN** un campo de formulario compartido recibe un mensaje de error de la validación existente
- **WHEN** el campo se renderiza con ese error
- **THEN** el borde y el texto de ayuda usan el token de color `error`, y el mensaje de error
  proviene sin modificación de la lógica de validación ya existente (no se altera cuándo o por qué
  se considera inválido)

### Requirement: Cards estandarizadas
**Repos afectados:** Frontend

El sistema SHALL proveer un componente de card compartido con padding, border radius, borde,
background y sombra/elevación consistentes, usado por toda pantalla que hoy presenta contenido en
formato de tarjeta (listados de canchas, reservas, encuentros, equipos, torneos, notificaciones).

#### Scenario: Listados visualmente consistentes
- **GIVEN** dos pantallas de listado distintas (ej. búsqueda de canchas y bandeja de notificaciones)
- **WHEN** ambas renderizan sus items como cards
- **THEN** ambas usan el mismo componente de card compartido con el mismo padding, radio y sombra

### Requirement: Estados de carga, vacío y error unificados
**Repos afectados:** Frontend

El sistema SHALL proveer componentes compartidos `LoadingState`, `EmptyState` y `ErrorState`
consumidos por toda pantalla que dependa de una llamada a la API, reemplazando las implementaciones
ad hoc repetidas hoy en cada pantalla, sin alterar la lógica de fetching, reintento o invalidación de
caché ya existente.

#### Scenario: Carga de datos
- **GIVEN** una pantalla dispara una consulta a la API al montar
- **WHEN** la consulta está en curso
- **THEN** la pantalla muestra el componente compartido `LoadingState` con indicador visual
  consistente en toda la app

#### Scenario: Error de red con reintento
- **GIVEN** una pantalla dispara una consulta a la API que falla por error de red
- **WHEN** la consulta entra en estado de error
- **THEN** la pantalla muestra el componente compartido `ErrorState` con un mensaje claro y una
  acción de "Reintentar" que vuelve a disparar exactamente la misma consulta ya existente, sin
  introducir una nueva lógica de reintento

#### Scenario: Resultado vacío
- **GIVEN** una consulta a la API se completa exitosamente sin resultados
- **WHEN** la pantalla renderiza la lista vacía
- **THEN** la pantalla muestra el componente compartido `EmptyState` con un mensaje contextual, en
  vez de una lista en blanco o un mensaje redactado individualmente por pantalla

### Requirement: Navegación visualmente consistente
**Repos afectados:** Frontend

El header, la barra de tabs inferior, el botón de retroceso y los iconos de navegación SHALL usar
los tokens centrales de color/tipografía para distinguir claramente el estado seleccionado del no
seleccionado, sin modificar las rutas, nombres de pantalla, ni la estructura de stacks/tabs
existente.

#### Scenario: Tab activa distinguible sin depender solo del color
- **GIVEN** el usuario navega entre las tabs inferiores de la app
- **WHEN** una tab está activa
- **THEN** se distingue de las tabs inactivas mediante color Y un segundo indicador visual (ej.
  variación de icono relleno/outline o peso de tipografía), no solo mediante el color

### Requirement: Tamaños táctiles y accesibilidad mínima
**Repos afectados:** Frontend

Todo elemento interactivo estandarizado (botón, input, item de lista, ítem de tab) SHALL tener un
área táctil mínima de 44x44dp y SHALL exponer un label accesible, independientemente de su tamaño
visual.

#### Scenario: Botón visualmente compacto sigue siendo táctil
- **GIVEN** un botón compartido se usa en una variante visualmente pequeña (ej. icon button en un
  header)
- **WHEN** se renderiza en pantalla
- **THEN** su área táctil efectiva es de al menos 44x44dp aunque su tamaño visual sea menor
