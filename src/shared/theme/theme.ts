import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

/**
 * Tema base (Material Design 3) — decisión de diseño D4 de scaffold-frontend-project.
 *
 * Se parte de los temas MD3 por defecto de Paper (ya vetados por Google para contraste AA)
 * en vez de sobrescribir a mano `colors.primary`: en Material 3 cada color "base" (primary,
 * secondary, error, ...) viene acompañado de un set de tonos derivados (`onPrimary`,
 * `primaryContainer`, `onPrimaryContainer`, ...) que deben generarse juntos para no romper el
 * contraste en botones/chips/etc. Cambiar un solo hex sin regenerar esos tonos es la forma más
 * común de introducir un problema de accesibilidad sin darse cuenta.
 *
 * Para aplicar la paleta de marca de Golify cuando esté definida: llevar el color semilla al
 * Material Theme Builder (https://m3.material.io/theme-builder), exportar el JSON de temas
 * claro/oscuro, y pegar esos objetos de colores acá — sigue siendo un cambio de un solo archivo.
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
};
