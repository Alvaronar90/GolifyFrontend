## Why

El frontend de Golify ya cubre el roadmap funcional completo (13 capabilities archivadas, 247 tests
verdes), pero nunca tuvo una pasada de diseño visual dedicada: `theme.ts` es un spread sin modificar
de `MD3LightTheme`/`MD3DarkTheme` de React Native Paper, solo existe un token (`spacing`), no hay
componentes compartidos de Button/Input/Card/EmptyState/LoadingState, y cada una de las ~37 pantallas
reimplementa a mano los mismos patrones de loading/error/vacío. El resultado funciona pero no
transmite un lenguaje visual propio ni permite cambiar la identidad de marca (color, tipografía,
spacing) desde un solo lugar. Esta propuesta moderniza la capa visual sin tocar lógica de negocio,
siguiendo la especificación en `openspec/docs/especificacionvisual.md`.

## What Changes

- Introducir un Design System centralizado (`src/shared/theme/`): tokens de color, tipografía
  (familia, escala H1–Caption/Label/Button), spacing (extendiendo el `spacing` ya existente con
  `xxl`), radios de borde y elevación/sombra — única fuente de verdad para la identidad visual.
- Crear componentes visuales compartidos en `src/shared/components/` que envuelven los primitivos de
  React Native Paper ya usados en toda la app (`Button`, `Card`, `TextInput`) para estandarizar
  variantes (Primary/Secondary/Outline/Ghost/Danger de botón; estados de input incl. error/disabled/
  focus) y los tres estados repetidos hoy en ~30 pantallas: `LoadingState`, `EmptyState`, `ErrorState`.
- Personalizar `MainTabs`/cabeceras de navegación (colores de tab activa/inactiva, iconografía,
  back button) usando los nuevos tokens en vez de los valores por defecto de React Navigation.
  Sin cambiar rutas, nombres de pantalla ni estructura de navegación.
- Aplicar progresivamente el Design System a las ~37 pantallas existentes (orden: identity → players
  → courts → bookings → matches → teams/invitations → subscriptions → tournaments →
  notifications/attendance), reemplazando estilos ad hoc por los tokens/componentes nuevos, sin tocar
  hooks, llamadas a API, validaciones ni navegación funcional.
- Corregir el único hex hardcodeado detectado (`src/notifications/NotificationsInboxScreen.tsx:115`,
  `borderLeftColor: '#6750A4'`) para que use un token de color en vez de un valor literal.
- Microinteracciones ligeras donde ya existan huecos visuales (press feedback en botones, transición
  entre loading/contenido) — sin animaciones excesivas ni cambios de comportamiento.
- **BREAKING**: ninguno a nivel de comportamiento/API. El único riesgo de regresión es visual
  (snapshots/testIDs de pantallas modificadas deben seguir resolviendo los mismos elementos).

## Capabilities

### New Capabilities
- `design-system`: tokens centralizados (color, tipografía, spacing, radios, sombras/elevación),
  componentes visuales compartidos (Button/Input/Card/LoadingState/EmptyState/ErrorState) y sus
  reglas de aplicación consistente (variantes, estados, contraste, tamaños táctiles) en toda la app.

### Modified Capabilities
_(ninguna — esta propuesta es exclusivamente de presentación; no cambia requisitos funcionales de
ninguna capability existente. Ver regla fundamental de `openspec/docs/especificacionvisual.md`:
"NO debes modificar la funcionalidad existente")._

## Impact

- **Código afectado**: `src/shared/theme/theme.ts` (extendido), nuevos archivos en
  `src/shared/theme/` (colors, typography, radius, shadows) y `src/shared/components/` (Button,
  Card, LoadingState, EmptyState, ErrorState, e Input si se separa de Paper), `App.tsx` (wiring de
  tema si cambia de forma), `MainTabs.tsx`/`RootNavigator.tsx` (estilos de navegación), y los
  archivos de estilos (`StyleSheet.create`) de las ~37 pantallas existentes.
- **No afectado**: hooks de `api/`/`hooks/` de cada módulo, stores (`sessionStore`, `tokenStorage`),
  `httpClient`, rutas/nombres de stacks y tabs, DTOs/tipos, validaciones de formularios,
  `queryClient`.
- **Tests**: los `testID` existentes deben preservarse; suite de 247 tests (`npm test`) debe seguir
  en verde. Puede requerir actualizar snapshots/queries de tests que dependan de texto o estructura
  visual incidental (no de comportamiento).
- **Dependencias**: ninguna dependencia nueva prevista salvo, opcionalmente, una fuente tipográfica
  vía `expo-font`/`@expo-google-fonts` (ya está `expo-font` instalado como peer dep) — a confirmar en
  design.md.

## Contrato de Backend consumido

No aplica. Este change es exclusivamente de presentación (Design System + estilos de pantallas
existentes) y no introduce, modifica ni consume ningún endpoint, DTO o contrato del backend. No
depende de ningún change-id del backend.
