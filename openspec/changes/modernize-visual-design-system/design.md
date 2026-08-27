## Context

Auditoría del estado actual (ver proposal.md para motivación completa):

- `src/shared/theme/theme.ts` solo exporta `spacing` (`xs/sm/md/lg/xl`) y un spread sin modificar de
  `MD3LightTheme`/`MD3DarkTheme`. Es el único token existente hoy.
- El código ya es disciplinado con `spacing`: 35 de 49 archivos con `StyleSheet.create` lo usan, casi
  sin números arbitrarios. Solo dos outliers de estilo hardcodeado en todo `src/`:
  `NotificationsInboxScreen.tsx:115` (`borderLeftColor: '#6750A4'`) y `CampoFecha.web.tsx` (radius/
  fontSize/gap crudos, es un `<input>` DOM nativo, no un componente Paper).
- No existe ningún componente compartido de Button/Input/Card/EmptyState/LoadingState/ErrorState —
  cada una de las ~37 pantallas usa `Button`/`Card`/`TextInput`/`ActivityIndicator` de
  `react-native-paper` directamente, con el mismo patrón de loading/error/vacío copiado y pegado
  (`styles.centro` redefinido por archivo).
  `App.tsx` ya resuelve tema claro/oscuro vía `useColorScheme()` + `PaperProvider theme={tema}` — el
  wiring de light/dark ya existe y no necesita cambiar.
- `MainTabs.tsx` usa 5 tabs con iconos de `@expo/vector-icons` (`MaterialCommunityIcons`) por tab,
  pero sin `screenOptions` de color/tipografía personalizados — estilos por defecto de React
  Navigation.
- `expo-font` ya está instalado (peer dep de `@expo/vector-icons`); no hay ninguna fuente custom
  cargada todavía.

## Goals / Non-Goals

**Goals:**
- Una única fuente de verdad por categoría de token (color, tipografía, spacing, radios, sombras),
  cada una en su propio archivo bajo `src/shared/theme/`, importable desde cualquier pantalla.
- Componentes visuales compartidos en `src/shared/components/` que envuelven los primitivos de Paper
  ya usados (no se reemplaza React Native Paper como librería de UI — se estandariza su uso).
- Migración pantalla por pantalla que no toque hooks, `api/`, stores, ni `testID`s existentes.

**Non-Goals:**
- No se reemplaza React Native Paper ni ninguna otra librería de UI/navegación.
- No se rediseña la arquitectura de navegación (stacks/tabs/rutas se mantienen intactos).
- No se implementa un theme switcher manual (light/dark ya sigue el SO vía `useColorScheme()`); esta
  propuesta solo enriquece los valores de esos temas, no el mecanismo de selección.
- No se persigue una paleta de marca "final" definitiva — se define una paleta profesional coherente
  ahora (ver Decisión D2); si el usuario define colores de marca oficiales después, el cambio queda
  acotado a los archivos de tokens (ya es el objetivo del Design System).

## Decisions

**D1 — Ubicación y forma de los tokens: archivos planos en `src/shared/theme/`, no un objeto
"theme" único gigante.**
Se crean `colors.ts`, `typography.ts`, `radius.ts`, `shadows.ts` junto al `theme.ts`/`spacing`
existente (extendido con `xxl`), cada uno exportando constantes `as const`. `theme.ts` combina estos
tokens con `MD3LightTheme`/`MD3DarkTheme` de Paper (mapeando `colors.primary` → `theme.colors.primary`
de MD3, etc., generando la familia tonal correspondiente) para que Paper siga resolviendo contraste
internamente en sus propios componentes. Alternativa descartada: un solo archivo `theme.ts` con todo
inline — se descarta porque la especificación pide explícitamente poder señalar "cambiar el color
principal: `theme/colors.ts`" como un archivo identificable, y porque mezclar todo dificulta el diff
cuando solo cambia una categoría.

**D2 — Paleta de color: seed profesional para app deportiva, generada vía Material Theme Builder.**
Se define un color primario (azul-verde deportivo, alto contraste, transmite tecnología/confianza)
como seed y se genera la familia tonal completa MD3 (light + dark) con la herramienta oficial
(m3.material.io/theme-builder), pegando el JSON resultante en `colors.ts`/`theme.ts` — mismo enfoque
que ya dejó documentado el `theme.ts` original para "cuando la paleta de marca esté definida". Evita
el riesgo de contraste que señalaba el comentario original (sobrescribir un solo hex sin regenerar
`onPrimary`/`primaryContainer`/etc.). Los 15 tokens semánticos pedidos por la especificación
(`primary`, `primaryDark`, `primaryLight`, `secondary`, `background`, `surface`,
`surfaceSecondary`, `text`, `textSecondary`, `textDisabled`, `border`, `success`, `warning`,
`error`, `info`, `disabled`) se mapean sobre esa familia tonal (ej. `primaryDark` = tono 30,
`primaryLight` = tono 90 del mismo seed) para no introducir colores desconectados entre sí.

**D3 — Componentes compartidos envuelven Paper, no lo reemplazan.**
`Button`, `Card`, `TextInput`/`Select`/`SearchInput`, `LoadingState`, `EmptyState`, `ErrorState` se
implementan como wrappers delgados sobre los componentes de `react-native-paper` ya usados (ej.
`AppButton` internamente renderiza `<Button mode={variantToMode[variant]} ...props>` con estilos de
los tokens ya aplicados), no reimplementaciones desde cero. Razón: `react-native-paper` ya maneja
accesibilidad (roles, estados) y está probado en 247 tests existentes; reimplementar sería
complejidad innecesaria (regla de arquitectura de la especificación) y arriesgaría comportamiento.
`LoadingState`/`EmptyState`/`ErrorState` son nuevos (no envuelven un único primitivo de Paper) porque
hoy no existe ningún componente Paper equivalente — son composición de `ActivityIndicator`/`Text`/
`Button` ya usados de forma idéntica en cada pantalla.

**D4 — Migración de pantallas: por módulo, preservando `testID`s, sin tocar `StyleSheet.create`
más allá de reemplazar valores por tokens.**
Orden: `identity` → `players` → `courts` → `bookings` → `matches` → `teams`/`invitations` →
`subscriptions` → `tournaments` → `notifications` (mismo orden que el roadmap funcional original, ya
familiar). Cada pantalla migrada: (a) reemplaza imports directos de `Button`/`Card`/`TextInput` de
Paper por los wrappers compartidos donde aplique, (b) reemplaza su bloque `styles.centro` +
loading/error/vacío manual por `LoadingState`/`EmptyState`/`ErrorState`, (c) reemplaza números
crudos de spacing/radius/color (si los hubiera) por tokens. Los `testID`s existentes se preservan
literalmente (los wrappers aceptan y reenvían `testID` como prop) para no romper los 247 tests
existentes.

**D5 — El único hex hardcodeado (`NotificationsInboxScreen.tsx:115`) se corrige apuntando a
`colors.secondary` o el token semántico más cercano al morado MD3 actual**, en vez de introducir un
color nuevo — mantiene continuidad visual mínima con lo ya construido.

## Risks / Trade-offs

- [Migrar 37 pantallas es superficie grande de regresión visual/testID] → Mitigación: migración
  incremental por módulo (D4), correr `npm test` + `tsc --noEmit` + `lint` después de cada módulo
  migrado, no al final; wrappers reenvían `testID` sin transformarlo.
- [Cambiar la familia tipográfica global implica cargar una fuente nueva vía `expo-font`, que puede
  fallar en runtime si no se maneja el estado de carga] → Mitigación: usar `useFonts` de
  `expo-font`/`@expo-google-fonts` con un `SplashScreen.preventAutoHideAsync()` ya soportado por
  Expo, y hacer fallback a la fuente del sistema si la carga falla (nunca bloquear el arranque de la
  app por una fuente).
- [Regenerar la familia tonal MD3 completa (D2) es trabajo manual vía herramienta externa, no
  código] → Mitigación: el JSON exportado se pega una sola vez en `colors.ts`; queda documentado el
  proceso en un comentario para la próxima vez que cambie el color de marca.
- [Wrappers delgados (D3) podrían no cubrir alguna prop de Paper que una pantalla específica ya usa
  hoy] → Mitigación: los wrappers reenvían props no reconocidas al componente Paper subyacente
  (`{...rest}`) en vez de una lista cerrada de props, evitando romper usos existentes no anticipados.

## Migration Plan

1. Crear tokens (`colors.ts`, `typography.ts`, `radius.ts`, `shadows.ts`, extender `spacing`) y
   actualizar `theme.ts` para combinarlos con MD3 — sin tocar ninguna pantalla todavía. Verificar que
   `npm test`/`tsc`/`lint` siguen en verde (cambio no debería afectar nada visualmente todavía si el
   seed elegido no altera el resultado visual de forma disruptiva; si sí lo hace, es esperado y se
   valida manualmente con `expo start`).
2. Crear componentes compartidos (`Button`, `Card`, `LoadingState`, `EmptyState`, `ErrorState`,
   inputs) en `src/shared/components/`, con sus propios tests unitarios.
3. Migrar `MainTabs`/`RootNavigator`/headers a los nuevos tokens.
4. Migrar pantallas módulo por módulo en el orden de D4, corriendo la suite completa tras cada
   módulo.
5. Fase de consistencia (barrido final por `#[0-9a-fA-F]{3,8}` y números crudos de padding/margin/
   borderRadius/fontSize en `src/**/*.tsx` fuera de los archivos de tokens) y validación final
   (`tsc --noEmit`, `lint`, `npm test`, `expo export --platform web` para confirmar que compila).
- **Rollback**: cada paso es un commit independiente (o un grupo pequeño); si un módulo migrado
  introduce una regresión, revertir el commit de ese módulo no afecta a los módulos ya migrados
  antes ni bloquea seguir migrando otros después, porque los tokens/componentes compartidos no
  dependen de que todas las pantallas ya los usen.
