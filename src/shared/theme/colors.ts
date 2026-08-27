/**
 * Paleta de color única del Design System — Fase 2 de la especificación visual
 * (openspec/docs/especificacionvisual.md). Seed: verde esmeralda deportivo (#0F7D4E),
 * complementado con un azul tecnológico (#1E56E5) para acentos secundarios/info.
 *
 * Los tonos de contenedor (`primaryContainer`, `onPrimaryContainer`, etc.) siguen la
 * convención de tonal palette de Material Design 3 para el mismo seed, de forma que
 * `theme.ts` pueda combinarlos con `MD3LightTheme`/`MD3DarkTheme` sin romper contraste.
 * Para regenerar esta paleta con otro color de marca: llevar el nuevo seed a
 * https://m3.material.io/theme-builder, exportar el JSON claro/oscuro y reemplazar los
 * valores de este archivo — es el único archivo que debe cambiar.
 */

export type ColorTokens = {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  background: string;
  surface: string;
  surfaceSecondary: string;
  text: string;
  textSecondary: string;
  textDisabled: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  info: string;
  disabled: string;
};

export const lightColors: ColorTokens = {
  primary: '#0F7D4E',
  primaryDark: '#0A5C39',
  primaryLight: '#4CAF7E',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B7F2CB',
  onPrimaryContainer: '#002112',
  secondary: '#1E56E5',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#DBE1FF',
  onSecondaryContainer: '#00174A',
  background: '#F7FAF9',
  surface: '#FFFFFF',
  surfaceSecondary: '#EFF3F1',
  text: '#121712',
  textSecondary: '#47504B',
  textDisabled: '#9AA39D',
  border: '#D8E0DC',
  success: '#2E7D32',
  warning: '#C77700',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  info: '#1E56E5',
  disabled: '#C7CCC9',
};

export const darkColors: ColorTokens = {
  primary: '#7FDBA8',
  primaryDark: '#4CAF7E',
  primaryLight: '#A8F0C6',
  onPrimary: '#00391F',
  primaryContainer: '#00522E',
  onPrimaryContainer: '#B7F2CB',
  secondary: '#AEC6FF',
  onSecondary: '#00297A',
  secondaryContainer: '#003FAD',
  onSecondaryContainer: '#DBE1FF',
  background: '#12140F',
  surface: '#1A1D19',
  surfaceSecondary: '#22261F',
  text: '#E2E6E0',
  textSecondary: '#B9C2BB',
  textDisabled: '#6F776F',
  border: '#3A413B',
  success: '#8FD39B',
  warning: '#FFB870',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  info: '#A8C7FF',
  disabled: '#4A4F49',
};
