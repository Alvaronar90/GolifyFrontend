import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

import { darkColors, lightColors, type ColorTokens } from './colors';

export { lightColors, darkColors } from './colors';
export type { ColorTokens } from './colors';
export { radius } from './radius';
export { shadows } from './shadows';
export { typography, fontFamily } from './typography';

/**
 * Tema base (Material Design 3) — decisión D1/D2 de `modernize-visual-design-system`.
 *
 * Los tokens semánticos (`colors.ts`) son la única fuente de verdad de color de la app.
 * Se mapean sobre los roles de `MD3LightTheme`/`MD3DarkTheme` que Paper usa para calcular
 * contraste en sus propios componentes (botones, chips, inputs, ...), en vez de reemplazar
 * el tema entero: los roles sin token explícito (terciario, superficies inversas, scrim,
 * niveles de elevación, ...) quedan en los valores por defecto de Paper, que ya están
 * validados para AA.
 *
 * Para aplicar una paleta de marca nueva: llevar el color semilla al Material Theme Builder
 * (https://m3.material.io/theme-builder), exportar el JSON de temas claro/oscuro, y
 * reemplazar los valores de `colors.ts` — sigue siendo un cambio de un solo archivo.
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

function toPaperColors(tokens: ColorTokens, base: MD3Theme['colors']): MD3Theme['colors'] {
  return {
    ...base,
    primary: tokens.primary,
    onPrimary: tokens.onPrimary,
    primaryContainer: tokens.primaryContainer,
    onPrimaryContainer: tokens.onPrimaryContainer,
    secondary: tokens.secondary,
    onSecondary: tokens.onSecondary,
    secondaryContainer: tokens.secondaryContainer,
    onSecondaryContainer: tokens.onSecondaryContainer,
    background: tokens.background,
    onBackground: tokens.text,
    surface: tokens.surface,
    onSurface: tokens.text,
    surfaceVariant: tokens.surfaceSecondary,
    onSurfaceVariant: tokens.textSecondary,
    outline: tokens.border,
    error: tokens.error,
    onError: tokens.onError,
    errorContainer: tokens.errorContainer,
    onErrorContainer: tokens.onErrorContainer,
  };
}

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: toPaperColors(lightColors, MD3LightTheme.colors),
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: toPaperColors(darkColors, MD3DarkTheme.colors),
};
